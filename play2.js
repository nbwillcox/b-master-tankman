/* B-Master TankMan - play2.js
   Shots, weapons, pickups, particles and everything that changes a tile (breaking, relays, crystal, wax).
   Pure game state: no drawing, no page access. Sound goes through BM.sfx, which is silent in Node. */
(function () {
'use strict';
var BM = window.BM, T = BM.T, TF = BM.TFLAG, F = BM.F, K = BM.TANK, PK = BM.PILOT, P = BM.PART, DT = BM.DT;
function fl(v) { return Math.floor(v / 16); }
BM.sfx = function (n) { if (BM.audio && BM.audio.sfx) BM.audio.sfx(n); };
var sfx = BM.sfx;
var BK = BM.BK = { BOLT: 1, SHELL: 2, SEEKER: 3, FAN: 4, PISTOL: 5, GUN: 6, GREN: 7, EORB: 10, EFIRE: 11, EICE: 12, EPEARL: 13, EROCK: 14,
  EBOMB: 15, EDRIP: 16, ECLOUD: 17, ESPARK: 18, EBIG: 19, ETRAIL: 20, EWRENCH: 21, ESTING: 22 };
BM.MAX_PB = 24; BM.MAX_EB = 64;

/* ---------- pools ---------- */
BM.makePools = function (G) {
  var i; G.bul = []; G.pk = []; G.fx = []; G.pb = 0; G.eb = 0; G.overflow = 0;
  for (i = 0; i < BM.MAX_PB + BM.MAX_EB; i++) G.bul.push({ act: false, k: 0, own: 0, x: 0, y: 0, vx: 0, vy: 0, dmg: 0, life: 0, age: 0, r: 2, pierce: 0, h1: null, h2: null, g: 0, tgt: null, ang: 0, wall: 0, z: 0, vz: 0, boom: 0, lv: 0 });
  for (i = 0; i < 64; i++) G.pk.push({ act: false, type: '', x: 0, y: 0, vy: 0, key: null, age: 0, life: 0, fall: false, home: null, wait: 0 });
  for (i = 0; i < 160; i++) G.fx.push({ act: false, k: 0, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 0, col: '#FFFEFF', g: 0, s: 1 });
};
BM.clearShots = function (G, enemyOnly) { for (var i = 0; i < G.bul.length; i++) if (!enemyOnly || G.bul[i].own) G.bul[i].act = false; };
function shoot(G, k, x, y, vx, vy, own, dmg, life) {
  var lim = own ? BM.MAX_EB : BM.MAX_PB, n = 0, free = null, i, b;
  for (i = 0; i < G.bul.length; i++) { b = G.bul[i]; if (b.act) { if (b.own === own) n++; } else if (!free) free = b; }
  if (n >= lim || !free) { if (own) G.overflow++; return null; }
  b = free; b.act = true; b.k = k; b.own = own; b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.dmg = dmg; b.life = life; b.age = 0;
  b.r = 2; b.pierce = 0; b.h1 = b.h2 = null; b.g = 0; b.tgt = null; b.ang = Math.atan2(vy, vx); b.wall = 0; b.z = 0; b.vz = 0; b.boom = 0; b.lv = 0; b.hboss = false;
  return b;
}
BM.shoot = shoot;
/* an enemy shot aimed from (x, y) toward the player at a given speed */
BM.aimShot = function (G, k, x, y, speed, dmg, life, spread) {
  var p = BM.player(G), a = Math.atan2(p.y + p.h / 2 - y, p.x + p.w / 2 - x) + (spread || 0);
  return shoot(G, k, x, y, Math.cos(a) * speed, Math.sin(a) * speed, 1, dmg, life || 180);
};
BM.player = function (G) { return G.mode === 0 ? G.tank : G.pilot; };

function fxAdd(G, k, x, y, vx, vy, life, col, g) {
  for (var i = 0; i < G.fx.length; i++) { var f = G.fx[i]; if (!f.act) { f.act = true; f.k = k; f.x = x; f.y = y; f.vx = vx; f.vy = vy; f.life = f.max = life; f.col = col || '#FFFEFF'; f.g = g || 0; return f; } }
  return null;
}
/* kinds: 0 square spark, 1 explosion, 2 dust, 3 bubble, 4 flash, 5 big explosion, 6 score ring */
BM.fxAdd = fxAdd;
BM.burst = function (G, x, y, n, col, sp) { for (var i = 0; i < n; i++) { var a = G.rand() * 6.283, s = (sp || 1.5) * (0.4 + G.rand() * 0.8); fxAdd(G, 0, x, y, Math.cos(a) * s, Math.sin(a) * s - 0.3, 14 + (G.rand() * 10 | 0), col, 0.06); } };
BM.boom = function (G, x, y, big) { fxAdd(G, big ? 5 : 1, x, y, 0, 0, big ? 24 : 16); sfx(big ? 'boom' : 'edie'); if (big) BM.shake(G, 4); };
BM.shake = function (G, n) { if (G.set.shake) G.cam.shake = Math.max(G.cam.shake, n); };
BM.fxStep = function (G) {
  for (var i = 0; i < G.fx.length; i++) { var f = G.fx[i]; if (!f.act) continue; f.x += f.vx; f.y += f.vy; f.vy += f.g; if (--f.life <= 0) f.act = false; }
  var c = G.cam; if (c.shake > 0) { c.shx = ((G.rand() * 2 - 1) * c.shake) | 0; c.shy = ((G.rand() * 2 - 1) * c.shake) | 0; c.shake = c.shake > 0.5 ? c.shake * 0.85 : 0; } else { c.shx = c.shy = 0; }
};

/* ---------- tile changes (side view) ---------- */
BM.breakTile = function (G, tx, ty, keep) {
  var R = G.R, id = BM.tileAt(R, tx, ty); if (!(TF[id] & F.CRACKED)) return false;
  BM.setTile(R, tx, ty, T.EMPTY); if (!keep) G.save.broken[R.id + ':' + (ty * R.cols + tx)] = 1;
  BM.burst(G, tx * 16 + 8, ty * 16 + 8, 8, '#ADADAD', 2); sfx('crack'); BM.shake(G, 2); return true;
};
BM.relayOn = function (G, rel, quiet) {
  var R = G.R; if (R.t[rel.i] !== T.RELAY) return;
  R.t[rel.i] = T.RELAY_ON; G.save.relays[R.id + ':' + rel.i] = 1;
  rel.doors.forEach(function (i) { BM.setTile(R, i % R.cols, (i / R.cols) | 0, T.EMPTY); if (!quiet) BM.burst(G, (i % R.cols) * 16 + 8, ((i / R.cols) | 0) * 16 + 8, 4, '#B3F3CC', 2); });
  if (!quiet) { sfx('relay'); BM.io.autosave(G); }
};
BM.growCrystal = function (G, tx, ty) { // every bud joined to this one becomes solid crystal
  var R = G.R, st = [[tx, ty]], n = 0;
  while (st.length && n < 64) { var c = st.pop(); if (BM.tileAt(R, c[0], c[1]) !== T.BUD) continue; BM.setTile(R, c[0], c[1], T.CRYSTAL); n++; BM.burst(G, c[0] * 16 + 8, c[1] * 16 + 8, 3, '#B3F3CC', 1.5); st.push([c[0] + 1, c[1]], [c[0] - 1, c[1]], [c[0], c[1] + 1], [c[0], c[1] - 1]); }
  if (n) sfx('relay'); return n;
};
BM.hitSentinel = function (G, b) {
  var R = G.R, heavy = b.k === BK.SHELL || b.k === BK.SEEKER || b.k === BK.FAN;
  if (!heavy || !(G.save.parts & P.breaker)) { sfx('clink'); if (!G.save.flags.sentHint) { G.save.flags.sentHint = 1; BM.say(G, 'beep', BM.TEXT.beep.sentinel); } return; }
  G.sentHp -= b.dmg; G.sentFlash = 6; sfx('bosshit');
  if (G.sentHp <= 0) BM.killSentinel(G, false);
};
BM.killSentinel = function (G, quiet) {
  var R = G.R; R.sentinel.forEach(function (i) { if (R.t[i] === T.SENT) { BM.setTile(R, i % R.cols, (i / R.cols) | 0, T.EMPTY); if (!quiet) BM.boom(G, (i % R.cols) * 16 + 8, ((i / R.cols) | 0) * 16 + 8, true); } });
  G.save.flags['sent' + R.id] = 1; G.sentHp = 0;
  if (!quiet) { G.save.score += 500; BM.io.autosave(G); }
};
BM.openKeyDoor = function (G, tx, ty, quiet) {
  var R = G.R, st = [[tx, ty]], n = 0;
  while (st.length && n < 40) { var c = st.pop(); if (BM.tileAt(R, c[0], c[1]) !== T.KEYDOOR) continue; BM.setTile(R, c[0], c[1], T.EMPTY); n++; st.push([c[0] + 1, c[1]], [c[0] - 1, c[1]], [c[0], c[1] + 1], [c[0], c[1] - 1]); }
  if (n && !quiet) { sfx('door'); BM.note(G, BM.TEXT.beep.keyOk); }
  return n;
};
/* a shot reaches tile (tx, ty) in a region. Returns true if the shot stops here. */
function shotTile(G, b, tx, ty) {
  var R = G.R, id = BM.tileAt(R, tx, ty), f = TF[id];
  if (b.own) return (f & F.SOLID) !== 0;
  if (id === T.HONEY) { BM.setTile(R, tx, ty, T.EMPTY); BM.burst(G, tx * 16 + 8, ty * 16 + 8, 5, '#EA9E22', 1.5); return true; }
  if (id === T.BUD) { if (G.save.parts & P.spark) { BM.growCrystal(G, tx, ty); return true; } return false; }
  if (!(f & F.SOLID)) { // a sparked shot also wakes a crystal bud just under its path (the cannon cannot aim down)
    if ((G.save.parts & P.spark) && BM.tileAt(R, tx, ty + 1) === T.BUD) { BM.growCrystal(G, tx, ty + 1); return true; }
    return false;
  }
  if (f & F.CRACKED) { if (b.k === BK.SHELL || b.k === BK.SEEKER || b.k === BK.FAN) BM.breakTile(G, tx, ty); else sfx('clink'); }
  else if (f & F.SOFT) { // wax: a shot digs a hole big enough for the tank (the tile below a level shot, both sides of a shot straight up)
    var dig = Math.abs(b.vx) > Math.abs(b.vy) ? [[0, 0], [0, 1]] : [[0, 0], [-1, 0], [1, 0]];
    for (var q = 0; q < dig.length; q++) if (TF[BM.tileAt(R, tx + dig[q][0], ty + dig[q][1])] & F.SOFT) { BM.setTile(R, tx + dig[q][0], ty + dig[q][1], T.EMPTY); BM.burst(G, (tx + dig[q][0]) * 16 + 8, (ty + dig[q][1]) * 16 + 8, 4, '#EA9E22', 1.5); }
    sfx('impact');
  }
  else if (id === T.RELAY) { if (G.save.parts & P.spark) { for (var i = 0; i < R.relays.length; i++) if (R.relays[i].tx === tx && R.relays[i].ty === ty) BM.relayOn(G, R.relays[i]); } else sfx('clink'); }
  else if (id === T.SENT) BM.hitSentinel(G, b);
  return true;
}

/* ---------- tile changes (dungeon) ---------- */
BM.dBreak = function (G, tx, ty, grenade) {
  var D = G.D; if (tx < 0 || ty < 0 || tx >= D.cols || ty >= D.rows) return false;
  var i = ty * D.cols + tx, id = D.t[i], x = tx * 16 + 8, y = ty * 16 + 8;
  if (id === DT.BLOCK || id === DT.CAPG || id === DT.CAPP || (id === DT.CRACK && grenade)) {
    D.t[i] = DT.FLOOR; BM.burst(G, x, y, 6, '#ADADAD', 2); sfx('crack');
    if (id === DT.CAPG) BM.pickAdd(G, 'gun', x, y, null, 0); else if (id === DT.CAPP) BM.pickAdd(G, 'cell', x, y, null, 0);
    return true;
  }
  return false;
};

/* ---------- shots ---------- */
function explode(G, b, radius, dmg) {
  BM.boom(G, b.x, b.y, radius > 20);
  if (b.own) { var p = BM.player(G), dx = p.x + p.w / 2 - b.x, dy = p.y + p.h / 2 - b.y; if (dx * dx + dy * dy < radius * radius) BM.hurtPlayer(G, dmg, b.x, b.y); return; }
  BM.blastEnemies(G, b.x, b.y, radius, dmg);
  if (G.mode === 2) { var r = Math.ceil(radius / 16); for (var ty = fl(b.y) - r; ty <= fl(b.y) + r; ty++) for (var tx = fl(b.x) - r; tx <= fl(b.x) + r; tx++) { var ex = tx * 16 + 8 - b.x, ey = ty * 16 + 8 - b.y; if (ex * ex + ey * ey < (radius + 4) * (radius + 4)) BM.dBreak(G, tx, ty, true); } }
}
BM.explode = explode;
/* overhead, the pilot's shots fly at the height of the gun in his hand: they are drawn this far above the spot on the floor that counts */
BM.GUN_LIFT = 7;
function killShot(G, b, hitWall) {
  b.act = false; var y = b.y - (b.k === BK.GUN && G.mode === 2 ? BM.GUN_LIFT : 0);
  if (b.boom) explode(G, b, b.boom, b.dmg);
  else if (hitWall) { fxAdd(G, 0, b.x, y, 0, 0, 6, b.own ? '#EA9E22' : '#B3F3CC'); if (!b.own && b.k !== BK.PISTOL) BM.burst(G, b.x, y, 4, '#E4E594', 1.2); }
}
BM.killShot = killShot;
BM.shotsStep = function (G) {
  var side = G.mode !== 2, R = G.R, D = G.D, i, b, tx, ty;
  G.pb = 0; G.eb = 0;
  for (i = 0; i < G.bul.length; i++) {
    b = G.bul[i]; if (!b.act) continue;
    if (b.own) G.eb++; else G.pb++;
    b.age++;
    if (b.k === BK.SEEKER && b.tgt) { // homing: turn up to 4 degrees a frame
      if (!b.tgt.act) b.tgt = null;
      else { var want = Math.atan2(b.tgt.y + b.tgt.h / 2 - b.y, b.tgt.x + b.tgt.w / 2 - b.x), da = want - b.ang; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; b.ang += Math.max(-0.07, Math.min(0.07, da)); b.vx = Math.cos(b.ang) * 2.8; b.vy = Math.sin(b.ang) * 2.8; }
    }
    if (b.k === BK.GREN) { b.z += b.vz; b.vz -= 0.16; if (b.z < 0) { b.z = 0; b.vz = 0; b.vx *= 0.6; b.vy *= 0.6; } }
    b.vy += b.g; b.x += b.vx; b.y += b.vy;
    if (b.k === BK.ETRAIL || b.k === BK.ECLOUD) { b.vx *= 0.97; b.vy *= 0.97; }
    if (--b.life <= 0) { killShot(G, b, false); continue; }
    tx = fl(b.x); ty = fl(b.y);
    if (side) {
      if (b.x < -16 || b.y < -16 || b.x > R.cols * 16 + 16 || b.y > R.rows * 16 + 16) { b.act = false; continue; }
      if (b.k !== BK.ECLOUD && b.k !== BK.ETRAIL && shotTile(G, b, tx, ty)) { killShot(G, b, true); continue; }
    } else {
      var id = BM.dTile(D, b.x, b.y);
      if (BM.DSOLID[id] && b.k !== BK.ETRAIL) {
        if (b.k === BK.GREN) { b.x -= b.vx; b.y -= b.vy; b.vx = b.vy = 0; }
        else { var broke = !b.own && BM.dBreak(G, tx, ty, false); if (!(b.wall && !broke && id !== DT.BDOOR && id !== DT.LOCK && tx > 0 && ty > 0)) { killShot(G, b, true); continue; } }
      }
      var rm = G.D.rooms[G.dRoom]; if (b.x < rm.ox - 8 || b.x > rm.ox + 392 || b.y < rm.oy - 8 || b.y > rm.oy + 216) { b.act = false; continue; }
    }
    if (b.own) { // enemy shot against the player
      var p = BM.player(G);
      if (b.x + b.r > p.x && b.x - b.r < p.x + p.w && b.y + b.r > p.y && b.y - b.r < p.y + p.h) {
        if (p.inv <= 0) { BM.hurtPlayer(G, b.dmg, b.x - b.vx * 4, b.y - b.vy * 4); if (b.k !== BK.ETRAIL && b.k !== BK.ECLOUD) killShot(G, b, false); }
      }
    }
  }
  BM.shotsVsEnemies(G);
};

/* ---------- tank weapons ---------- */
/* The cannon sits on the roof, higher than most ground creatures. So with something low ahead it dips by itself: this gives the
   angle below level (radians, 0 = level) that points at the nearest thing the level shot would pass over, if nothing solid is
   in the way. PIV / LEN are where the barrel turns and how long it is, the same as in the picture. */
var PIVX = -2, PIVY = -4, LEN = 18.6, DIPMAX = 1.05;
function sees(R, x0, y0, x1, y1) { var n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 6), i; for (i = 1; i < n; i++) if (TF[BM.tileAt(R, fl(x0 + (x1 - x0) * i / n), fl(y0 + (y1 - y0) * i / n))] & F.SOLID) return false; return true; }
BM.tankDip = function (G, t) {
  if (t.att) return 0; var px = t.x + 14 + PIVX * t.face, py = t.y + PIVY, best = 0, bd = 190, i, e, dx, dy, a;
  function look(x, y, w, h) {   // a box the shot should reach
    dx = (x + w / 2 - px) * t.face; if (dx + w / 2 < 12 || dx - w / 2 > bd) return;
    if (y + h < py + 1 || y - 3 <= py + 2) { if (y + h >= py - 2 && y - 3 <= py + 2 && dx < bd) { bd = dx; best = 0; } return; }   // already in the line of a level shot, or above it
    dy = y + h * 0.35 - py; a = Math.atan2(dy, Math.max(4, dx)); if (a > DIPMAX) { if (dx > 40) return; a = DIPMAX; }
    if (dx < bd && sees(G.R, px, py + 1, x + w / 2 - t.face * (w / 2 + 2), y + h * 0.35)) { bd = dx; best = a; }
  }
  for (i = 0; i < G.en.length; i++) { e = G.en[i]; if (!e.act || e.hide || (e.def.flags & (BM.EF.NOHIT | BM.EF.INVULN)) || e.def.ai === 'sentinel') continue; look(e.x, e.y, e.w, e.h); }
  if (G.boss && !G.boss.dying && !G.boss.hidden && G.boss.tgt.act) look(G.boss.tgt.x, G.boss.tgt.y, G.boss.tgt.w, G.boss.tgt.h);
  return best;
};
function countShots(G, k) { var n = 0; for (var i = 0; i < G.bul.length; i++) if (G.bul[i].act && G.bul[i].k === k) n++; return n; }
BM.countShots = countShots;
BM.tankWeapons = function (G, t, I) {
  if (t.cool > 0) t.cool--; if (t.scool > 0) t.scool--; if (t.flash > 0) t.flash--;
  t.dip = 0;
  t.aimUp = t.att ? (t.att === 3 ? !!I.h.down : (t.att === 1 ? !!I.h.right : !!I.h.left)) : !!I.h.up; // which way the turret points, for drawing
  if (!t.att && !t.aimUp) t.dip = BM.tankDip(G, t);
  var s = G.save, n, i;
  if (I.p.subNext || I.p.subPrev) { // pick the next unlocked sub-weapon
    for (n = 0, i = s.sub; n < 3; n++) { i = (i + (I.p.subNext ? 1 : 2)) % 3; if (s.subs & (1 << i)) { if (i !== s.sub) sfx('move'); s.sub = i; break; } }
  }
  if (t.thunder > 0) thunderTick(G, t);
  if ((I.p.sub || (I.h.down && I.p.fire && !t.att)) && t.scool <= 0) { fireSub(G, t); return; }
  var fire = G.set.autofire ? I.h.fire : I.p.fire;
  if (!fire || t.cool > 0 || (I.h.down && !t.att)) return;
  var breaker = (s.parts & P.breaker) !== 0, kind = breaker ? BK.SHELL : BK.BOLT;
  if (countShots(G, kind) >= K.boltMax) return;
  var dx = t.face, dy = 0, cx = t.x + 14, cy = t.y + 8, mx, my;
  if (!t.att) { if (I.h.up) { dx = 0; dy = -1; mx = cx - t.face * 2; my = t.y - 16; } else { dx = t.face * Math.cos(t.dip); dy = Math.sin(t.dip); mx = cx + PIVX * t.face + LEN * dx; my = t.y + PIVY + LEN * dy; if (TF[BM.tileAt(G.R, fl(mx), fl(my))] & F.SOLID) { var low = t.y + 6; if (!(TF[BM.tileAt(G.R, fl(cx + t.face * 15), fl(low))] & F.SOLID)) { mx = cx + t.face * 15; my = low; dx = t.face; dy = 0; } } } }   // under a low roof the shot leaves from the nose instead of hitting the rock over the tank
  else if (t.att === 3) { if (I.h.down) { dx = 0; dy = 1; mx = cx; my = t.y + 20; } else { mx = cx + t.face * 17; my = t.y + 19; if (TF[BM.tileAt(G.R, fl(mx), fl(my))] & F.SOLID) my = t.y + 12; } }
  else { var away = t.att === 1 ? 1 : -1; if (t.att === 1 ? I.h.right : I.h.left) { dx = away; dy = 0; mx = cx + away * 18; my = cy; } else { dx = 0; dy = t.vface; mx = cx + away * 4; my = cy + t.vface * 18; } }
  var b = shoot(G, kind, mx, my, dx * K.boltSpeed, dy * K.boltSpeed, 0, breaker ? 2 : 1, K.boltLife);
  if (b) { b.pierce = breaker ? 1 : 0; b.r = breaker ? 3 : 2; t.cool = K.fireRate; t.flash = 2; t.fx = mx; t.fy = my; sfx(breaker ? 'shell' : 'shot'); }
};
function fireSub(G, t) {
  var s = G.save, w = s.sub, cx = t.x + 14, cy = t.y + 4, b, i;
  if (!(s.subs & (1 << w))) return;
  if (s.ammo[w] < BM.SUBS[w].cost) { sfx('denied'); t.scool = 15; return; }
  if (w === 0) { // one seeker per visible enemy, up to 3; a single straight one if there is nothing to chase
    var tg = BM.visibleEnemies(G, 3), shots = Math.max(1, Math.min(tg.length, s.ammo[0]));
    for (i = 0; i < shots; i++) { b = shoot(G, BK.SEEKER, cx + t.face * 10, cy - 4 - i * 3, t.face * 2.8, -0.6 + i * 0.3, 0, 4, 150); if (b) { b.tgt = tg[i] || null; b.boom = 10; b.r = 3; s.ammo[0]--; } }
    sfx('seeker'); t.scool = 24;
  } else if (w === 1) {
    for (i = -1; i <= 1; i++) { var a = i * 0.5236, vx = Math.cos(a) * 3.2 * t.face, vy = Math.sin(a) * 3.2; b = shoot(G, BK.FAN, cx + t.face * 10, cy, vx, vy, 0, 3, 90); if (b) { b.boom = 10; b.r = 3; } }
    s.ammo[1] -= 2; sfx('fan'); t.scool = 24;
  } else { t.thunder = 24; s.ammo[2] -= 3; sfx('thunder'); t.scool = 40; BM.shake(G, 3); }
}
function thunderTick(G, t) { // a bolt straight down from the tank: hits every 6 frames, breaks cracked floor
  var R = G.R, cx = t.x + 14, y0 = t.y + 16, ty = fl(y0), txc = fl(cx), y1 = y0;
  for (var n = 0; n < 12; n++, ty++) {
    var id = BM.tileAt(R, txc, ty), f = TF[id];
    if (f & F.CRACKED) { BM.breakTile(G, txc, ty); BM.breakTile(G, fl(cx - 10), ty); BM.breakTile(G, fl(cx + 10), ty); }
    else if (f & F.SOLID) break;
    y1 = ty * 16 + 16;
  }
  t.thY0 = y0; t.thY1 = y1;
  if (t.thunder % 6 === 0) BM.columnHit(G, cx - 9, y0, 18, y1 - y0, 8);
  t.thunder--;
}

/* ---------- the pilot's weapons ---------- */
/* side view: a weak pistol, one shot at a time. it leaves from the pistol in his hand; its hits still reach down to the floor
   (BM.PISTOL_LOW, see shotsVsEnemies), and with a floor mine ahead he aims down at it */
BM.PISTOL_LOW = 7;
function mineAhead(G, x, y, face) {
  var best = null, bd = PK.pistolRange, i, e, d;
  for (i = 0; i < G.en.length; i++) { e = G.en[i]; if (!e.act || e.hide || !(e.def.flags & BM.EF.LOW)) continue; d = (e.x + e.w / 2 - x) * face; if (d > 4 && d < bd && e.y > y && e.y - y < 14) { bd = d; best = e; } }
  return best ? (best.y + best.h / 2 - y) / bd : 0;
}
BM.footWeapons = function (G, p, I) {
  if (p.cool > 0) p.cool--;
  if (!I.p.fire || p.cool > 0 || countShots(G, BK.PISTOL) >= 1) return;
  var up = I.h.up && !p.swim, gx = p.x + 4 + p.face * 6, gy = p.swim ? p.y + 8 : p.y + 2, b = shoot(G, BK.PISTOL, gx, up ? gy - 3 : gy, up ? 0 : p.face * PK.pistolSpeed, up ? -PK.pistolSpeed : p.swim ? 0 : mineAhead(G, gx, gy, p.face) * PK.pistolSpeed, 0, 1, (PK.pistolRange / PK.pistolSpeed) | 0);
  if (b) { p.cool = 10; sfx('pistol'); }
};
var DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0]];
BM.gunWeapons = function (G, p, I) { // overhead: the levelled gun, and unlimited grenades
  if (p.cool > 0) p.cool--; if (p.gcool > 0) p.gcool--;
  p.lock = !!I.h.fire;
  var L = BM.GUN[G.save.gun], d = DIRS[p.dir], cx = p.x + 4, cy = p.y + 2, per = L.pat === 0 ? 1 : L.pat === 3 ? 3 : 2, sp = PK.gunSpeed, life = (L.range / sp) | 0, b, i;
  if (I.h.fire && p.cool <= 0 && countShots(G, BK.GUN) + per <= L.max * per) {
    var px = -d[1], py = d[0], off = L.pat === 1 ? 3 : 6, lv = G.save.gun < 3 ? 0 : G.save.gun < 5 ? 1 : G.save.gun < 7 ? 2 : 3;
    for (i = 0; i < per; i++) {
      var ox = 0, oy = 0, vx = d[0] * sp, vy = d[1] * sp;
      if (L.pat === 1 || L.pat === 2) { ox = px * (i ? off : -off); oy = py * (i ? off : -off); }
      else if (L.pat === 3 && i) { vx += px * (i === 1 ? 1.1 : -1.1); vy += py * (i === 1 ? 1.1 : -1.1); }
      b = shoot(G, BK.GUN, cx + d[0] * 6 + ox, cy + d[1] * 6 + oy, vx, vy, 0, L.dmg, life);
      if (b) { b.pierce = L.pierce ? 3 : 0; b.wall = L.wall; b.lv = lv; b.r = 2 + (lv >> 1); }
    }
    p.cool = PK.gunRate; sfx('gun');
  }
  if (I.p.sub && p.gcool <= 0) {
    b = shoot(G, BK.GREN, cx, cy, d[0] * 1.5 + p.vx * 0.9, d[1] * 1.5 + p.vy * 0.9, 0, PK.grenadeDmg, PK.grenadeFuse);
    if (b) { b.boom = PK.grenadeRadius; b.vz = 2.6; b.z = 4; p.gcool = PK.grenadeCool; sfx('grenade'); }
  }
};

/* ---------- pickups ---------- */
BM.pickAdd = function (G, type, x, y, key, drop) {
  for (var i = 0; i < G.pk.length; i++) { var k = G.pk[i]; if (!k.act) { k.act = true; k.type = type; k.x = x; k.y = y; k.vy = drop ? -1.5 : 0; k.key = key || null; k.age = 0; k.life = drop ? 600 : 0; k.fall = !!drop; k.home = null; k.wait = 0; return k; } }
  return null;
};
BM.pickClear = function (G) { for (var i = 0; i < G.pk.length; i++) G.pk[i].act = false; };
/* what a killed enemy leaves behind */
BM.dropFor = function (G, e) {
  var rate = e.def.dropRate * BM.DIFF[G.set.diff].drop; if (G.rand() >= rate) return;
  var r = G.rand(), s = G.save, type = 'cell';
  if (G.mode === 2) type = r < 0.55 ? 'cell' : r < 0.9 ? 'gun' : 'cellL';
  else if (r > 0.95) type = 'cellL';
  else if (r > 0.75 && (s.parts & P.hover)) type = 'fuel';
  else if (r > 0.55 && s.subs) { var c = []; for (var i = 0; i < 3; i++) if (s.subs & (1 << i)) c.push(i); type = 'ammo' + c[(G.rand() * c.length) | 0]; }
  BM.pickAdd(G, type, e.x + e.w / 2, e.y + e.h / 2, null, 1);
};
function collect(G, k) {
  var s = G.save, t = G.tank, p = G.pilot, inTank = G.mode === 0, ty = k.type, TX = BM.TEXT.beep;
  if (ty === 'cell' || ty === 'cellL') {
    if (inTank) { if (t.hp >= s.hpMax && !k.key) return false; t.hp = ty === 'cell' ? Math.min(s.hpMax, t.hp + 2) : s.hpMax; }
    else { if (p.hp >= s.pilotMax && !k.key) return false; p.hp = ty === 'cell' ? Math.min(s.pilotMax, p.hp + 2) : s.pilotMax; }
    sfx('pick'); s.score += BM.SCORE.cell;
  } else if (ty === 'fuel' || ty === 'fuelL') { if (!(s.parts & P.hover) || t.fuel >= G.fuelMax) return false; t.fuel = ty === 'fuel' ? Math.min(G.fuelMax, t.fuel + 40) : G.fuelMax; sfx('pick'); }
  else if (ty === 'gun' || ty === 'gunL') { if (s.gun >= 8) return false; s.gun = Math.min(8, s.gun + (ty === 'gun' ? 1 : 4)); sfx('gunup'); }
  else if (ty.substr(0, 4) === 'ammo') { var w = +ty[4]; if (s.ammo[w] >= BM.AMMO_MAX) return false; s.ammo[w] = Math.min(BM.AMMO_MAX, s.ammo[w] + 10); sfx('pick'); }
  else if (ty === 'gear') { s.gears++; s.score += BM.SCORE.gear; sfx('gear'); BM.burst(G, k.x, k.y, 4, '#E4E594', 1.2); }
  else if (ty === 'chip') { s.chips++; s.score += BM.SCORE.chip; sfx('gunup'); BM.note(G, 'Key chip'); }
  else if (ty === 'pcore') { s.hpMax = Math.min(K.hp + 8, s.hpMax + 2); t.hp = s.hpMax; s.score += BM.SCORE.pcore; sfx('fanfare'); BM.say(G, 'beep', TX.pcore); }
  else if (ty === 'pilotcore') { s.pilotMax = Math.min(PK.hp + 6, s.pilotMax + 2); p.hp = s.pilotMax; s.score += BM.SCORE.pilotcore; sfx('fanfare'); BM.say(G, 'beep', TX.pilotcore); }
  else if (ty.substr(0, 3) === 'sub') { var n = +ty[3]; s.subs |= 1 << n; s.ammo[n] = Math.min(BM.AMMO_MAX, s.ammo[n] + 15); if (!(s.subs & (1 << s.sub))) s.sub = n; s.score += BM.SCORE.sub; sfx('fanfare'); BM.say(G, 'beep', TX[BM.SUBS[n].id]); }
  else if (ty.substr(0, 4) === 'part') { BM.givePart(G, +ty[4]); }
  if (k.key) {
    s.items[k.key] = 1;
    if (G.D && k.key.indexOf(':$') > 0) s.flags['d:' + G.D.id] = 1; // the room prize: this dungeon is done for the map
    if (BM.PERSIST[ty] || ty.substr(0, 4) === 'part') BM.io.autosave(G);
  }
  return true;
}
BM.givePart = function (G, n) {
  var s = G.save, part = BM.PARTS[n]; s.parts |= part.bit; G.tank.hp = s.hpMax; G.pilot.hp = s.pilotMax;
  G.banner = { part: n, t: 0 }; sfx('fanfare'); if (BM.audio) BM.audio.music('victory');
  BM.io.autosave(G);
};
BM.picksStep = function (G) {
  var side = G.mode !== 2, p = BM.player(G), R = G.R, i, k;
  for (i = 0; i < G.pk.length; i++) {
    k = G.pk[i]; if (!k.act) continue;
    if (k.wait > 0) { k.wait--; continue; } // a hover-fuel pickup waiting to come back
    k.age++;
    if (k.fall && side) { k.vy = Math.min(3, k.vy + 0.15); k.y += k.vy; if (BM.TFLAG[BM.tileAt(R, fl(k.x), fl(k.y + 5))] & (F.SOLID | F.ONEWAY)) { k.y = fl(k.y + 5) * 16 - 5; k.vy = 0; k.fall = false; } }
    if (k.life > 0 && --k.life <= 0) { k.act = false; continue; }
    if (k.x + 6 > p.x && k.x - 6 < p.x + p.w && k.y + 6 > p.y && k.y - 6 < p.y + p.h && collect(G, k)) {
      if (k.home) { k.wait = 600; } else k.act = false; // climbing fuel returns after ten seconds
    }
  }
};
})();
