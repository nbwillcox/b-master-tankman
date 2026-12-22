/* B-Master TankMan - play.js
   The rules of play: starting and loading, regions and dungeons, the three control modes
   (tank, pilot side view, pilot overhead), damage, checkpoints, doors, gateways, levers and bosses' arenas.
   BM.playStep(G, I) advances the whole game by one frame. No drawing here. */
(function () {
'use strict';
var BM = window.BM, T = BM.T, TF = BM.TFLAG, F = BM.F, K = BM.TANK, PK = BM.PILOT, P = BM.PART, DT = BM.DT, EV = BM.EV, TX = BM.TEXT;
function fl(v) { return Math.floor(v / 16); }
var sfx = function (n) { BM.sfx(n); };
function mus(n, o) { if (BM.audio && BM.audio.music) BM.audio.music(n, o); }
BM.rng = function (seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
/* the shell (game.js) replaces these; in Node they do nothing */
BM.io = { autosave: function () {}, ending: function () {} };

/* ---------- messages ---------- */
BM.wrap = function (text, n) {
  var words = String(text).split(' '), lines = [], cur = '';
  words.forEach(function (w) { if ((cur + ' ' + w).trim().length > n) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
  if (cur) lines.push(cur); return lines.slice(0, 3);
};
BM.say = function (G, who, lines) {
  var d = { who: who, lines: typeof lines === 'string' ? BM.wrap(lines, 40) : lines, t: 0 };
  if (G.dialog) G.dq.push(d); else G.dialog = d;
};
BM.note = function (G, text) { G.note = { text: text, t: 110 }; };
function dialogStep(G, I) {
  var d = G.dialog, total = 0; d.lines.forEach(function (l) { total += l.length; });
  d.t++; if (d.t % 3 === 0 && d.t * 1.5 < total) sfx('text');
  if (I.p.fire || I.p.jump || I.p.enter || I.p.pause) { if (d.t * 1.5 < total) d.t = 9999; else { G.dialog = G.dq.shift() || null; sfx('select'); } }
}
BM.transition = function (G, fn, half) { if (!G.trans) G.trans = { t: 0, half: half || 20, fn: fn }; };

/* ---------- starting ---------- */
BM.newGame = function (save, set, seed) {
  var G = { save: save, set: set, mode: 0, R: null, D: null, dRoom: 0, tank: BM.newTank(), pilot: BM.newPilot(),
    cam: { x: 0, y: 0, shake: 0, shx: 0, shy: 0, slide: null }, en: [], boss: null, frame: 0, hitstop: 0, trans: null, dialog: null, dq: [],
    banner: null, prompt: null, note: null, lockRoom: null, dead: 0, ret: null, gateArmed: true, exitArmed: false, roomIdx: -1, sentHp: 0, sentFlash: 0,
    dKilled: {}, dSeen: {}, ice: [], ending: false, over: false, grassT: 0, pressT: 0, hatchT: 0, ready: 0, gordoOff: 0, lockT: 0, signT: 0,
    fuelMax: K.fuelMax * BM.DIFF[set.diff].fuel, rand: BM.rng(seed || 12345) };
  BM.makePools(G); BM.enemyInit(G);
  G.tank.hp = save.hpMax; G.tank.fuel = G.fuelMax; G.pilot.hp = save.pilotMax;
  var cp = save.cp;
  BM.loadRegion(G, cp ? cp.r : 1);
  var c = cp && G.R.checks[cp.i]; if (c) BM.placeTank(G, c.x, c.y); else BM.placeTank(G, G.R.start ? G.R.start.x : 40, G.R.start ? G.R.start.y : 64);
  return G;
};
function arenaOpen(G, a) {
  var need = G.R.rooms[a.room].def.open, s = G.save; if (!need) return true;
  return need.substr(0, 5) === 'boss:' ? !!s.bosses[need.substr(5)] : !!s.opened[need];
}
BM.arenaOpen = arenaOpen;
function setArena(G, a, shut) { var R = G.R; a.gates.forEach(function (i) { BM.setTile(R, i % R.cols, (i / R.cols) | 0, shut ? T.BGATE : T.BGOPEN); }); }
/* build a region and put back everything the save remembers */
BM.loadRegion = function (G, n) {
  var R = G.R = BM.buildRegion(n), s = G.save, k, i;
  G.D = null; G.boss = null; G.lockRoom = null; G.ice.length = 0; G.roomIdx = -1; G.gordoOff = 0; G.mode = 0;
  for (k in s.broken) { var pr = k.split(':'); if (+pr[0] === n) { i = +pr[1]; if (i >= 0 && i < R.t.length && (TF[R.t[i]] & F.CRACKED)) BM.setTile(R, i % R.cols, (i / R.cols) | 0, T.EMPTY); } }
  R.relays.forEach(function (rel) { if (s.relays[n + ':' + rel.i]) BM.relayOn(G, rel, true); });
  if (R.sentinel.length) { if (s.flags['sent' + n]) BM.killSentinel(G, true); else G.sentHp = 6; }
  R.levers.forEach(function (lev) { if (s.opened['L' + n + ':' + lev.i]) { lev.on = true; lev.gates.forEach(function (j) { BM.setTile(R, j % R.cols, (j / R.cols) | 0, T.EMPTY); }); } });
  if (s.opened['K' + n]) for (i = 0; i < R.t.length; i++) if (R.t[i] === T.KEYDOOR) BM.setTile(R, i % R.cols, (i / R.cols) | 0, T.EMPTY);
  R.arenas.forEach(function (a) { setArena(G, a, !arenaOpen(G, a)); });
  R.spawns.forEach(function (sp) { sp.st = 0; });
  BM.regionRefill(G);
  s.region = n; s.flags['v' + n] = 1;
  mus(R.def.music, { resume: true });
};
/* fill the pickup pool from the map and send every creature back to its post */
BM.regionRefill = function (G) {
  var R = G.R, s = G.save;
  BM.pickClear(G); BM.clearShots(G); BM.enemyReset(G);
  R.spawns.forEach(function (sp) {
    if (sp.k !== 'p' || (s.items[sp.key] && (BM.PERSIST[sp.type]))) return;
    var k = BM.pickAdd(G, sp.type, sp.x, sp.y, BM.PERSIST[sp.type] ? sp.key : null, 0);
    if (k && sp.type.substr(0, 4) === 'fuel') k.home = sp;
  });
};
BM.placeTank = function (G, x, y) {
  var t = G.tank; t.x = x - 14; t.y = y - 16; t.vx = t.vy = 0; t.att = 0; t.ground = true; t.kb = 0; t.hover = false; t.safeX = t.x; t.safeY = t.y; t.ride = null; t.thunder = 0;
  BM.unstick(G.R, t, 1);
  G.mode = 0; G.roomIdx = -1; BM.cameraSide(G, t, true);
};

/* ---------- damage, death, respawn ---------- */
BM.hurtPlayer = function (G, dmg, sx, sy, safe) {
  if (G.dead || G.trans || G.banner) return false;
  var d = BM.DIFF[G.set.diff], s = G.save; dmg = Math.max(1, Math.ceil(dmg * d.dmg));
  if (G.mode === 0) {
    var t = G.tank; if (t.inv > 0) return false;
    t.hp -= dmg; t.inv = d.inv; t.att = 0; t.thunder = 0;
    if (!safe) { t.kb = K.knockFrames; t.kbd = (t.x + 14 >= sx) ? 1 : -1; }
    sfx('hurt'); BM.shake(G, 3); BM.burst(G, t.x + 14, t.y + 8, 6, '#EA9E22', 2);
    if (t.hp <= 0) { t.hp = 0; BM.killPlayer(G); }
  } else {
    var p = G.pilot; if (p.inv > 0) return false;
    p.hp -= dmg; p.inv = PK.inv;
    if (d.gunLoss >= 1 || G.rand() < d.gunLoss) { if (s.gun > 1) sfx('gundown'); s.gun = Math.max(1, s.gun - (G.set.diff === 2 ? dmg : 1)); }   // one level a hit; Hard takes as many as the hit does damage
    if (!safe) { var dx = p.x + 4 - sx, dy = p.y + p.h / 2 - (sy === undefined ? p.y : sy), l = Math.sqrt(dx * dx + dy * dy) || 1; p.kb = 6; p.kbx = dx / l * 1.8; p.kby = dy / l * 1.8; if (G.mode === 1) { p.kbx = dx >= 0 ? 1.4 : -1.4; p.vy = -1.6; p.ladder = false; } }
    sfx('hurt'); BM.shake(G, 2); BM.burst(G, p.x + 4, p.y + 4, 5, '#EA9E22', 1.6);
    if (p.hp <= 0) { p.hp = 0; BM.killPlayer(G); }
  }
  return true;
};
/* spikes and magma: take the hit, then go back to the last safe ground instead of bouncing around in the hazard */
function hazardHit(G, dmg) {
  var b = BM.player(G); if (b.inv > 0 || !BM.hurtPlayer(G, dmg, b.x, b.y, true) || G.dead) return;
  b.x = b.safeX; b.y = b.safeY; b.vx = b.vy = 0; b.kb = 0; if (G.mode === 0) { b.stun = 12; b.att = 0; } else b.fallY = b.y;
}
BM.killPlayer = function (G) {
  if (G.dead) return; var b = BM.player(G);
  G.dead = 1; G.save.deaths++; sfx('die'); BM.boom(G, b.x + b.w / 2, b.y + b.h / 2, true);
  if (BM.audio && BM.audio.hover) BM.audio.hover(false, 0);
};
function deadStep(G) {
  var b = BM.player(G); G.dead++;
  if (G.dead % 8 === 0 && G.dead < 30) BM.boom(G, b.x + G.rand() * b.w, b.y + G.rand() * b.h, false);
  if (G.dead !== 40) return;
  if (G.mode === 2) { BM.transition(G, function () { G.dead = 0; G.save.gun = 1; G.pilot.hp = G.save.pilotMax; G.boss = null; BM.dungeonArrive(G); G.pilot.inv = 90; }); return; }
  if (G.set.hardcore) { G.save.lives--; if (G.save.lives <= 0) { G.save.lives = 3; G.save.gun = 1; G.over = true; return; } }
  BM.transition(G, function () { BM.respawn(G); });
}
BM.respawn = function (G) {
  var s = G.save, cp = s.cp;
  G.dead = 0; s.gun = 1;
  BM.loadRegion(G, cp ? cp.r : 1);
  var c = cp && G.R.checks[cp.i]; if (c) BM.placeTank(G, c.x, c.y); else BM.placeTank(G, G.R.start ? G.R.start.x : 40, G.R.start ? G.R.start.y : 64);
  G.tank.hp = s.hpMax; G.tank.fuel = G.fuelMax / 2; G.tank.inv = 90; G.pilot.hp = s.pilotMax; G.ready = 20;
};
BM.warpTo = function (G, r, i) {
  if (G.mode !== 0 || G.boss || G.dead || G.trans) return false;
  BM.transition(G, function () { BM.loadRegion(G, r); var c = G.R.checks[i]; if (c) { BM.placeTank(G, c.x, c.y); G.save.cp = { r: r, i: i }; } G.tank.inv = 60; BM.io.autosave(G); });
  sfx('gateway'); return true;
};

/* ---------- checkpoints, gateways, doors ---------- */
function checkpointAt(G, tx, ty) {
  var R = G.R, s = G.save;
  for (var i = 0; i < R.checks.length; i++) { var c = R.checks[i]; if (c.tx === tx && c.ty === ty) {
    if (s.cp && s.cp.r === R.id && s.cp.i === i) return;
    s.cp = { r: R.id, i: i }; s.cps[R.id + ':' + i] = 1; G.tank.hp = s.hpMax; sfx('checkpoint'); BM.note(G, TX.saved); BM.burst(G, c.x, c.y - 12, 8, '#5CE430', 1.5); BM.io.autosave(G); return;
  } }
}
function touchCheckpoints(G, b) {
  var x0 = fl(b.x), x1 = fl(b.x + b.w - 0.001), y0 = fl(b.y), y1 = fl(b.y + b.h - 0.001);
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) if (BM.tileAt(G.R, tx, ty) === T.CHECK) checkpointAt(G, tx, ty);
}
function findAt(list, tx, ty, slack) { for (var i = 0; i < list.length; i++) if (Math.abs(list[i].tx - tx) <= (slack || 0) && list[i].ty === ty) return list[i]; return null; }
function useGateway(G, gate) {
  var to = +gate.id[1], back = gate.id[1] + gate.id[0];
  if (!BM.REGIONS[to]) { BM.note(G, 'This road is not open yet'); G.gateArmed = false; return; }
  sfx('gateway');
  BM.transition(G, function () {
    var first = !G.save.flags['v' + to], hp = G.tank.hp, fuel = G.tank.fuel;
    BM.loadRegion(G, to);
    var g2 = null; G.R.gates.forEach(function (g) { if (g.id === back) g2 = g; });
    if (g2) BM.placeTank(G, g2.x, g2.y); else if (G.R.start) BM.placeTank(G, G.R.start.x, G.R.start.y);
    G.tank.hp = hp; G.tank.fuel = fuel; G.gateArmed = false; G.tank.inv = 60;
    BM.note(G, TX.areas[to]);
    if (first) { G.save.score += 200; if (TX.murk['a' + to]) BM.say(G, 'murk', TX.murk['a' + to]); if (to === 4) BM.say(G, 'beep', [TX.beep.warp + '.', 'OPEN THE MAP AND PICK A CHECKPOINT.']); }
    BM.io.autosave(G);
  });
}
BM.enterDungeon = function (G, door) {
  if (!BM.DUNGEONS[door.id]) { BM.note(G, 'Sealed'); return; }
  sfx('door');
  BM.transition(G, function () {
    G.ret = { x: door.x, y: door.y };
    G.D = BM.buildDungeon(door.id); G.dKilled = {}; G.dSeen = {};
    var D = G.D, s = G.save, i;
    for (i = 0; i < D.t.length; i++) if (D.t[i] === DT.LOCK && s.opened[D.id + ':L' + i]) D.t[i] = D.t0[i] = DT.FLOOR;
    if (s.opened['lever:' + D.id]) for (i = 0; i < D.t.length; i++) if (D.t[i] === DT.LEVER) D.t[i] = DT.LEVER_ON;
    G.mode = 2; BM.dungeonArrive(G);
    mus(D.def.music || G.R.def.dmusic || 'dngA', { remember: true });
  });
};
/* put the pilot on the exit mat and wake the first room (also used after dying in a dungeon) */
BM.dungeonArrive = function (G) {
  var D = G.D, p = G.pilot;
  D.t.set(D.t0); // blocks and capsules come back each visit, which is what makes capsule rooms a place to refill
  for (var i = 0; i < D.t.length; i++) if (D.t[i] === DT.LOCK && G.save.opened[D.id + ':L' + i]) D.t[i] = DT.FLOOR;
  if (G.save.opened['lever:' + D.id]) for (i = 0; i < D.t.length; i++) if (D.t[i] === DT.LEVER) D.t[i] = DT.LEVER_ON;
  p.w = 8; p.h = 8; p.x = D.exit.x - 4; p.y = D.exit.y; p.dir = 1; p.vx = p.vy = 0; p.kb = 0; p.slow = 0;
  G.dRoom = D.exit.room; G.exitArmed = false; G.dKilled = {}; G.boss = null; G.cam.slide = null;
  var rm = D.rooms[G.dRoom]; G.cam.x = rm.ox; G.cam.y = rm.oy - 8; p.rex = p.x; p.rey = p.y;
  BM.clearShots(G); BM.enterDungeonRoom(G);
};
BM.leaveDungeon = function (G) {
  sfx('door');
  BM.transition(G, function () {
    var p = G.pilot; G.D = null; G.boss = null; G.mode = 1; G.hatchT = 0;
    p.w = PK.sw; p.h = PK.sh; p.x = G.ret.x - 4; p.y = G.ret.y - 14; p.vx = p.vy = 0; p.kb = 0; p.ground = true; p.fallY = p.y; p.safeX = p.x; p.safeY = p.y; p.swim = false; p.ladder = false;
    BM.regionRefill(G); G.roomIdx = -1; BM.cameraSide(G, p, true);
    G.R.arenas.forEach(function (a) { if (!G.save.bosses[a.boss]) setArena(G, a, !arenaOpen(G, a)); });
    mus(G.R.def.music, { resume: true });
  });
};
function dismount(G) {
  var t = G.tank, p = G.pilot;
  G.mode = 1; G.hatchT = 18; sfx('hatch'); t.vx = 0; t.hover = false; if (BM.audio && BM.audio.hover) BM.audio.hover(false, 0);
  p.w = PK.sw; p.h = PK.sh; p.x = t.x + 10; p.y = t.y + 2; p.vx = p.vy = 0; p.face = t.face; p.ground = true; p.kb = 0; p.fallY = p.y; p.safeX = p.x; p.safeY = p.y; p.inv = 20; p.swim = false; p.ladder = false;
}
function mount(G) { var t = G.tank; G.mode = 0; G.pilot.hp = G.save.pilotMax; sfx('hatch'); t.inv = Math.max(t.inv, 20); G.hatchT = 0; }

/* ---------- the three modes ---------- */
function tankMode(G, I) {
  var t = G.tank, R = G.R, s = G.save, cx, cy, ctx, cty, id;
  BM.tankStep(G, t, I);
  if (t.ev & EV.JUMP) sfx('jump');
  if (t.ev & EV.LAND) { sfx('land'); BM.fxAdd(G, 2, t.x + 4, t.y + 12, -0.4, 0, 12); BM.fxAdd(G, 2, t.x + 24, t.y + 12, 0.4, 0, 12); }
  if (t.ev & EV.ATTACH) sfx('attach');
  if (t.ev & EV.SPLASH) { sfx('splash'); BM.burst(G, t.x + 14, t.y + 8, 8, '#B5EBF2', 2); }
  if (BM.audio && BM.audio.hover) BM.audio.hover(t.hover, t.fuel / G.fuelMax);
  if (t.hover && G.frame % 3 === 0) BM.fxAdd(G, 0, t.x + 6 + G.rand() * 16, t.y + 17, 0, 1.2, 8, '#B3F3CC');
  if (t.liquid && G.frame % 14 === 0) BM.fxAdd(G, 3, t.x + 14 - t.face * 12, t.y + 4, 0, -0.5, 40);
  else if (t.ground && I.h.left !== I.h.right && G.frame % 10 === 0) BM.fxAdd(G, 2, t.x + (t.face > 0 ? 0 : 27), t.y - 6, -t.face * 0.25, -0.35, 16);
  if (t.ground && Math.abs(t.vx) > 1.2 && I.h.left !== I.h.right && t.vx * ((I.h.right ? 1 : 0) - (I.h.left ? 1 : 0)) < 0 && G.frame % 4 === 0) BM.fxAdd(G, 2, t.x + 14, t.y + 12, 0, 0, 10);
  if (t.hz === 1) hazardHit(G, 1); else if (t.hz === 2) hazardHit(G, 2);
  else if (t.hz === 3) { if (++G.grassT >= K.grassEvery) { G.grassT = 0; if (t.hp > 1) { t.hp--; sfx('lowhp'); BM.burst(G, t.x + 14, t.y + 14, 4, '#5CE430', 1.2); } } }
  else if (t.hz === 4) { if (++G.pressT >= K.pressureEvery) { G.pressT = 0; BM.note(G, TX.beep.pressure); sfx('pressure'); t.hp--; if (t.hp <= 0) { t.hp = 0; BM.killPlayer(G); } } }
  if (G.dead) return;
  if (t.ground) for (var k = 0; k < 3; k++) { var ix = fl(t.x + 2 + k * 12), iy = fl(t.y + 17); if (BM.tileAt(R, ix, iy) === T.THINICE) iceCrack(G, iy * R.cols + ix); }
  BM.tankWeapons(G, t, I);
  touchCheckpoints(G, t);
  cx = t.x + 14; cy = t.y + 8; ctx = fl(cx); cty = fl(cy); id = BM.tileAt(R, ctx, cty);
  if (id === T.GATEWAY) { if (G.gateArmed && !G.boss) { for (var gi = 0; gi < R.gates.length; gi++) if (R.gates[gi].tiles.indexOf(cty * R.cols + ctx) >= 0) { useGateway(G, R.gates[gi]); return; } } }
  else G.gateArmed = true;
  if (t.wall && !t.att) { var wx = t.wall > 0 ? fl(t.x + 29) : fl(t.x - 1); if (BM.tileAt(R, wx, cty) === T.KEYDOOR) { if (s.parts & P.key) { BM.openKeyDoor(G, wx, cty); s.opened['K' + R.id] = 1; BM.io.autosave(G); } else if (--G.lockT <= 0) { G.lockT = 120; BM.note(G, TX.beep.locked); sfx('denied'); } } }
  if (G.lockT > 0) G.lockT--;
  if (t.ground && !t.att && !G.boss) {
    var door = findAt(R.doors, ctx, cty, 0) || findAt(R.doors, fl(cx - 8), cty, 0) || findAt(R.doors, fl(cx + 8), cty, 0), sign = findAt(R.signs, ctx, cty, 1);
    if (door) { G.prompt = 'door'; if (I.p.up) { dismount(G); G.pilot.x = door.x - 4; BM.enterDungeon(G, door); return; } }
    else if (sign && sign.text) { G.prompt = 'read'; if (I.p.up) { BM.say(G, 'sign', TX.sign[sign.text] || sign.text); return; } }
    if (I.p.enter) { dismount(G); return; }
  }
}
function iceCrack(G, i) { for (var k = 0; k < G.ice.length; k++) if (G.ice[k].i === i) return; G.ice.push({ i: i, t: 30, back: 0 }); }
function footMode(G, I) {
  var p = G.pilot, t = G.tank, R = G.R, s = G.save;
  if (G.hatchT > 0) { G.hatchT--; return; }
  var over = p.x + 8 > t.x && p.x < t.x + 28 && p.y + 14 > t.y - 6 && p.y < t.y + 16;
  if (over) { G.prompt = 'mount'; if (I.p.enter || (I.h.down && I.p.jump)) { mount(G); return; } }
  BM.footStep(G, p, I);
  if (p.ev & EV.JUMP) sfx('jump');
  if (p.ev & EV.SPLASH) { sfx('splash'); BM.burst(G, p.x + 4, p.y + 6, 5, '#B5EBF2', 1.5); }
  if (p.swim && G.frame % 20 === 0) BM.fxAdd(G, 3, p.x + 4, p.y, 0, -0.5, 40);
  if (p.fell > PK.fallFree + 8) { var dmg = Math.ceil((p.fell - PK.fallFree) / PK.fallPer); p.hp = Math.max(1, p.hp - dmg); p.inv = Math.max(p.inv, 30); sfx('hurt'); BM.fxAdd(G, 2, p.x + 4, p.y + 10, 0, 0, 12); }
  if (p.hz === 1) hazardHit(G, 1); else if (p.hz === 2) hazardHit(G, 2);
  if (G.dead) return;
  BM.footWeapons(G, p, I);
  touchCheckpoints(G, p);
  var ctx = fl(p.x + 4), cty = fl(p.y + 7), door = findAt(R.doors, ctx, cty, 0), lev = findAt(R.levers, ctx, cty, 0), sign = findAt(R.signs, ctx, cty, 0);
  if (door) { if (!over) G.prompt = 'door'; if (I.p.up) { BM.enterDungeon(G, door); return; } } // beside the tank the boarding hint wins
  else if (lev && !lev.on) {
    G.prompt = 'lever';
    if (I.p.up) { lev.on = true; s.opened['L' + R.id + ':' + lev.i] = 1; lev.gates.forEach(function (j) { BM.setTile(R, j % R.cols, (j / R.cols) | 0, T.EMPTY); BM.burst(G, (j % R.cols) * 16 + 8, ((j / R.cols) | 0) * 16 + 8, 4, '#B8B8B8', 1.5); }); sfx('lever'); BM.say(G, 'beep', TX.beep.lever); BM.io.autosave(G); }
  } else if (sign && sign.text && !over) { G.prompt = 'read'; if (I.p.up) BM.say(G, 'sign', TX.sign[sign.text] || sign.text); }
  for (var a = 0; a < R.arenas.length; a++) { var ar = R.arenas[a]; if (ar.boss && !s.bosses[ar.boss] && p.x > ar.x0 + 40 && p.x < ar.x0 + 344 && p.y > ar.y0 && p.y < ar.y0 + 224) G.prompt = 'arenaFoot'; }
}
function openLock(G, tx, ty) {
  var D = G.D, st = [[tx, ty]], n = 0;
  while (st.length && n < 8) { var c = st.pop(), i = c[1] * D.cols + c[0]; if (c[0] < 0 || c[1] < 0 || c[0] >= D.cols || c[1] >= D.rows || D.t[i] !== DT.LOCK) continue; var rm = D.rooms[D.grid[Math.floor(c[1] / 13) * D.gw + Math.floor(c[0] / 24)]]; D.t[i] = D.t0[i] = rm && rm.def.boss ? DT.BOPEN : DT.FLOOR; G.save.opened[D.id + ':L' + i] = 1; n++; st.push([c[0] + 1, c[1]], [c[0] - 1, c[1]], [c[0], c[1] + 1], [c[0], c[1] - 1]); }
  if (n) { sfx('door'); BM.io.autosave(G); }
}
function changeRoom(G, idx) {
  var D = G.D, p = G.pilot, a = D.rooms[G.dRoom], b = D.rooms[idx], dx = b.x - a.x, dy = b.y - a.y;
  p.x += dx * 20; p.y += dy * 20; p.vx = p.vy = 0; p.kb = 0;
  G.cam.slide = { fx: a.ox, fy: a.oy - 8, tx: b.ox, ty: b.oy - 8, t: 0 };
  G.dRoom = idx; p.rex = p.x; p.rey = p.y;
  BM.clearShots(G); BM.enterDungeonRoom(G);
}
BM.spikesUp = function (G) { return (G.frame % 150) >= 90; };
function dungeonMode(G, I) {
  var p = G.pilot, D = G.D, s = G.save, c = G.cam, i;
  if (c.slide) { var sl = c.slide; sl.t++; c.x = sl.fx + (sl.tx - sl.fx) * sl.t / 12; c.y = sl.fy + (sl.ty - sl.fy) * sl.t / 12; if (sl.t >= 12) c.slide = null; return; }
  BM.dungeonStep(G, p, I);
  if (p.hit) { // a locked door beside the pilot opens for one key chip
    var probes = [[p.x - 3, p.y + 4], [p.x + 11, p.y + 4], [p.x + 4, p.y - 3], [p.x + 4, p.y + 11]];
    for (i = 0; i < 4; i++) if (BM.dTile(D, probes[i][0], probes[i][1]) === DT.LOCK) {
      if (s.chips > 0) { s.chips--; openLock(G, fl(probes[i][0]), fl(probes[i][1])); }
      else if (G.lockT <= 0) { G.lockT = 120; BM.note(G, TX.beep.needChip); sfx('denied'); }
      break;
    }
  }
  if (G.lockT > 0) G.lockT--;
  var f = p.floor, tx = fl(p.x + 4), ty = fl(p.y + 4), rm = D.rooms[G.dRoom];
  if (f === DT.PIT) { if (BM.hurtPlayer(G, 1, p.x, p.y, true) || p.inv > 0) { p.x = p.rex; p.y = p.rey; p.vx = p.vy = 0; } }
  else if (f === DT.SPIKE && BM.spikesUp(G)) BM.hurtPlayer(G, 1, p.x + 4, p.y + 12);
  else if (f === DT.LAVA) { if (++p.lava >= 20) { p.lava = 0; BM.hurtPlayer(G, 1, p.x + 4, p.y + 12, true); } }
  else if (f === DT.EXIT) { if (G.exitArmed && !G.boss && D.id !== 'core') { BM.leaveDungeon(G); return; } }
  else if (f === DT.SWITCH) { D.t[ty * D.cols + tx] = DT.SWITCH_ON; for (var yy = rm.y * 13; yy < rm.y * 13 + 13; yy++) for (var xx = rm.x * 24; xx < rm.x * 24 + 24; xx++) if (D.t[yy * D.cols + xx] === DT.GATE) { D.t[yy * D.cols + xx] = DT.FLOOR; BM.burst(G, xx * 16 + 8, yy * 16 + 8, 4, '#B8B8B8', 1.5); } sfx('lever'); }
  else if (f === DT.LEVER) { D.t[ty * D.cols + tx] = DT.LEVER_ON; s.opened['lever:' + D.id] = 1; s.flags['d:' + D.id] = 1; sfx('lever'); BM.say(G, 'beep', TX.beep.arena); BM.io.autosave(G); }
  else if (f === DT.SIGN && rm.sign && G.signT <= 0) { G.signT = 240; BM.say(G, 'sign', rm.sign.text); }
  if (f !== DT.EXIT) G.exitArmed = true;
  if (f !== DT.LAVA) p.lava = 0;
  if (G.signT > 0) G.signT--;
  if (G.dead) return;
  BM.gunWeapons(G, p, I);
  var rx = Math.floor((p.x + 4) / 384), ry = Math.floor((p.y + 4) / 208);
  if (rx >= 0 && ry >= 0 && rx < D.gw && ry < D.gh) { var idx = D.grid[ry * D.gw + rx]; if (idx >= 0 && idx !== G.dRoom) changeRoom(G, idx); }
}

/* ---------- things that happen around the player in a region ---------- */
/* ambient specks per region: colour, vertical speed (negative rises), sideways drift, particle kind */
var AMBIENT = [null, ['#F7D8A5', 0.25, 0.3, 0], ['#666666', 0.35, 0.2, 0], ['#EA9E22', -0.5, 0.5, 0], ['#FFFEFF', 0.5, 0.6, 0], ['#B5EBF2', -0.45, 0.2, 3], ['#EA9E22', 0.9, 0.3, 0], ['#EA9E22', 0.2, 0.7, 0], ['#BDF4AB', -0.4, 0.4, 0]];
function regionTick(G) {
  var b = BM.player(G), R = G.R, s = G.save, gx = Math.max(0, Math.min(R.gw - 1, Math.floor((b.x + b.w / 2) / 384))), gy = Math.max(0, Math.min(R.gh - 1, Math.floor((b.y + b.h / 2) / 224))), idx = gy * R.gw + gx, i;
  if (idx !== G.roomIdx) {
    var prev = G.roomIdx; G.roomIdx = idx;
    var seen = s.seen[R.id] || ''; while (seen.length < R.gw * R.gh) seen += '0';
    if (seen[idx] !== '1') s.seen[R.id] = seen.substr(0, idx) + '1' + seen.substr(idx + 1);
    if (prev >= 0 && prev < R.rooms.length) { // wax and honey grow back in the room just left
      var rm = R.rooms[prev];
      for (var y = rm.gy * 14; y < rm.gy * 14 + 14; y++) for (var x = rm.gx * 24; x < rm.gx * 24 + 24; x++) { i = y * R.cols + x; if (R.t[i] === T.EMPTY && (R.t0[i] === T.SOFT || R.t0[i] === T.HONEY)) BM.setTile(R, x, y, R.t0[i]); }
    }
  }
  for (i = G.ice.length - 1; i >= 0; i--) { // thin ice: cracks half a second after weight, comes back later
    var c = G.ice[i], tx = c.i % R.cols, ty = (c.i / R.cols) | 0;
    if (!c.back) { if (--c.t <= 0) { BM.setTile(R, tx, ty, T.EMPTY); BM.burst(G, tx * 16 + 8, ty * 16 + 4, 5, '#C0DFFF', 1.5); sfx('crack'); c.back = 1; c.t = 300; } }
    else if (--c.t <= 0) { var t = G.tank, clear = !(t.x + 28 > tx * 16 && t.x < tx * 16 + 16 && t.y + 16 > ty * 16 && t.y < ty * 16 + 16); if (clear) { BM.setTile(R, tx, ty, T.THINICE); G.ice.splice(i, 1); } else c.t = 30; }
  }
  if (G.frame % 120 === 0 && R.rooms[idx] && R.rooms[idx].def.flip) { // this room's belts change direction every two seconds
    var fr = R.rooms[idx]; for (var fy = fr.gy * 14; fy < fr.gy * 14 + 14; fy++) for (var fx = fr.gx * 24; fx < fr.gx * 24 + 24; fx++) { i = fy * R.cols + fx; if (R.t[i] === T.CONV_L) R.t[i] = T.CONV_R; else if (R.t[i] === T.CONV_R) R.t[i] = T.CONV_L; }
    BM.sfx('lever');
  }
  if (R.gordo && !G.gordoOff) { if (Math.abs(b.x - R.gordo.x) < 150 && Math.abs(b.y - R.gordo.y) < 80) G.gordoOff = 1; } else if (G.gordoOff && G.gordoOff < 400) G.gordoOff++;
  if (G.sentFlash > 0) G.sentFlash--;
  if (G.frame % 14 === 0) { var am = AMBIENT[R.id], up = am[1] < 0; BM.fxAdd(G, am[3], G.cam.x + G.rand() * 384, G.cam.y + (up ? 216 : 14), (G.rand() - 0.5) * am[2], am[1], 150, am[0], 0); }
  if (G.boss || G.mode !== 0) return;
  var tk = G.tank, cx = tk.x + 14, cy = tk.y + 8;
  for (i = 0; i < R.arenas.length; i++) { // driving the tank into an open arena starts its boss
    var a = R.arenas[i]; if (!a.boss || !arenaOpen(G, a)) continue;
    if (a.boss === 'over1' && s.bosses.over1 && !s.bosses.over2 && !G.dialog && cx > a.x0 + 44 && cx < a.x0 + 340 && cy > a.y0 && cy < a.y0 + 224) { G.toCore = true; break; } // back to the last room
    if (s.bosses[a.boss]) continue;
    if (cx > a.x0 + 44 && cx < a.x0 + 340 && cy > a.y0 && cy < a.y0 + 224) { setArena(G, a, true); G.lockRoom = a; G.arena = a; BM.clearShots(G); BM.bossStart(G, a.boss, a.bx, a.by); break; }
  }
}
/* called by bosses.js when a boss's death sequence is over */
BM.bossDefeated = function (G, id, x, y) {
  var s = G.save, def = BM.BOSS[id], pi = -1;
  s.bosses[id] = 1; s.score += def.score; G.boss = null;
  if (def.part) BM.PARTS.forEach(function (p, i) { if (p.id === def.part) pi = i; });
  if (G.mode === 2) { var D = G.D; for (var i = 0; i < D.t.length; i++) if (D.t[i] === DT.BDOOR) D.t[i] = DT.BOPEN; s.flags['d:' + D.id] = 1; mus(D.def.music || 'dngA'); }
  else { if (G.arena) setArena(G, G.arena, false); G.lockRoom = null; G.arena = null; mus(G.R.def.music); }
  if (pi >= 0) BM.pickAdd(G, 'part' + pi, x, y, 'part:' + id, 0);
  else if (id === 'over1') { BM.say(G, 'murk', TX.murk.over2); G.toCore = true; }
  else if (id === 'over2') { G.ending = true; BM.io.ending(G); }
  BM.io.autosave(G);
};

/* ---------- one frame ---------- */
BM.playStep = function (G, I) {
  G.frame++;
  if (G.dialog) { dialogStep(G, I); return; }
  if (G.banner) {
    G.banner.t++;
    if (G.banner.t > 170 || (G.banner.t > 50 && (I.p.fire || I.p.jump || I.p.enter))) { var n = G.banner.part; G.banner = null; BM.say(G, 'beep', TX.beep[BM.PARTS[n].id]); mus(G.mode === 2 ? (G.D.def.music || 'dngA') : G.R.def.music); }
    return;
  }
  if (G.trans) { var tr = G.trans; tr.t++; if (tr.t === tr.half) tr.fn(); if (tr.t >= tr.half * 2) G.trans = null; return; }
  if (G.ready > 0) { G.ready--; return; }
  if (G.hitstop > 0) { G.hitstop--; return; }
  if (G.over || G.ending) return;
  G.save.time++;
  if (G.note && --G.note.t <= 0) G.note = null;
  if (G.dead) { deadStep(G); BM.fxStep(G); return; }
  G.prompt = null;
  if (G.toCore && !G.dialog) { G.toCore = false; BM.enterDungeon(G, { id: 'core', x: G.tank.x + 14, y: G.tank.y + 16 }); return; }
  if (G.mode === 0) tankMode(G, I); else if (G.mode === 1) footMode(G, I); else dungeonMode(G, I);
  if (G.trans) return;
  BM.enemiesStep(G);
  if (G.boss) BM.bossStep(G);
  BM.shotsStep(G); BM.picksStep(G); BM.fxStep(G);
  if (G.mode !== 2) { regionTick(G); BM.cameraSide(G, BM.player(G), false); }
  var b = BM.player(G), max = G.mode === 0 ? G.save.hpMax : G.save.pilotMax;
  if (b.hp > 0 && b.hp <= max / 4 && G.frame % 50 === 0) sfx('lowhp');
};
})();
