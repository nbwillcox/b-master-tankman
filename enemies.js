/* B-Master TankMan - enemies.js
   Creature pool, waking and sleeping, damage, drops and one small AI function per behaviour.
   Side-view creatures take x, y as the bottom centre when spawned; overhead ones take their centre. No drawing here. */
(function () {
'use strict';
var BM = window.BM, T = BM.T, TF = BM.TFLAG, F = BM.F, EF = BM.EF, BK = BM.BK, P = BM.PART, DT = BM.DT;
function fl(v) { return Math.floor(v / 16); }
var sfx = function (n) { BM.sfx(n); };
var MAXE = 40, nextId = 1;

BM.enemyInit = function (G) {
  G.en = [];
  for (var i = 0; i < MAXE; i++) G.en.push({ act: false, def: null, type: '', x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, hp: 0, face: -1, st: 0, tm: 0, t2: 0, ox: 0, oy: 0,
    flash: 0, ref: null, grd: false, a: 0, id: 0, hide: false, inv: false, shut: false, hitwall: 0, anim: 0, bx: 0, by: 0, key: null, tx: 0, ty: 0, aura: 0 });
};
BM.enemyReset = function (G) { for (var i = 0; i < G.en.length; i++) { var e = G.en[i]; if (e.act && e.ref && e.ref.st === 1) e.ref.st = 0; e.act = false; } };
BM.spawnEnemy = function (G, type, x, y, ref) {
  var def = BM.ENEMY[type]; if (!def) return null;
  for (var i = 0; i < G.en.length; i++) {
    var e = G.en[i]; if (e.act) continue;
    e.act = true; e.def = def; e.type = type; e.w = def.w; e.h = def.h;
    if (def.view === 'S') { e.x = x - def.w / 2; e.y = y - def.h; } else { e.x = x - def.w / 2; e.y = y - def.h / 2; }
    e.ox = x; e.oy = y; e.vx = e.vy = 0; e.hp = def.hp; e.face = -1; e.st = 0; e.tm = ((x * 7 + y * 13) | 0) % 97; e.t2 = 0; e.flash = 0; e.ref = ref || null;
    e.grd = false; e.a = 0; e.id = nextId++; e.hide = false; e.inv = false; e.shut = false; e.hitwall = 0; e.anim = 0; e.key = null; e.aura = 0; e.bx = e.by = -999;
    var init = INIT[def.ai]; if (init) init(G, e);
    return e;
  }
  return null;
};
function countActive(G) { var n = 0; for (var i = 0; i < G.en.length; i++) if (G.en[i].act) n++; return n; }
BM.countEnemies = function (G, type) { var n = 0; for (var i = 0; i < G.en.length; i++) if (G.en[i].act && (!type || G.en[i].type === type)) n++; return n; };

/* region: wake creatures near the camera, put far ones back to sleep (they return to their post) */
function spawnScan(G) {
  var R = G.R, c = G.cam, x0 = c.x - 230, x1 = c.x + 384 + 230, y0 = c.y - 150, y1 = c.y + 216 + 150, i, e;
  for (i = 0; i < G.en.length; i++) { e = G.en[i]; if (e.act && e.ref && (e.x < c.x - 420 || e.x > c.x + 804 || e.y < c.y - 300 || e.y > c.y + 516)) { e.act = false; e.ref.st = 0; } }
  var n = countActive(G);
  for (i = 0; i < R.spawns.length && n < 30; i++) {
    var s = R.spawns[i]; if (s.k !== 'e' || s.st !== 0 || s.x < x0 || s.x > x1 || s.y < y0 || s.y > y1) continue;
    if (!s.haz && n >= 24) continue;
    e = BM.spawnEnemy(G, R.id === 8 && BM.ENEMY['b_' + s.type] && !s.haz ? 'b_' + s.type : s.type, s.x, s.y, s); if (e) { s.st = 1; n++; }
  }
}
/* dungeon: the room just entered gets its creatures and pickups; the room left behind freezes (it is simply cleared) */
BM.enterDungeonRoom = function (G) {
  var D = G.D, rm = D.rooms[G.dRoom], s = G.save, i;
  for (i = 0; i < G.en.length; i++) G.en[i].act = false;
  BM.pickClear(G); G.dSeen[G.dRoom] = 1; G.dWait = 30; G.pilot.inv = Math.max(G.pilot.inv, 50);   // half a second to look round before anything moves
  rm.spawns.forEach(function (sp) {
    if (sp.k === 'p') { if (!s.items[sp.key]) BM.pickAdd(G, sp.type, sp.x, sp.y, sp.key, 0); return; }
    var key = G.dRoom + ':' + sp.n; if (G.dKilled[key]) return;
    var e = BM.spawnEnemy(G, D.def.region === 8 && BM.ENEMY['b_' + sp.type] ? 'b_' + sp.type : sp.type, sp.x, sp.y, null); if (e) e.key = key;
  });
  if (rm.def.boss && !s.bosses[rm.def.boss]) BM.bossStart(G, rm.def.boss, D.boss.x, D.boss.y);
  else if (rm.def.boss && s.bosses[rm.def.boss] && !s.items['part:' + rm.def.boss]) { var bd = BM.BOSS[rm.def.boss]; if (bd.part) BM.PARTS.forEach(function (p, pi) { if (p.id === bd.part) BM.pickAdd(G, 'part' + pi, D.boss.x, D.boss.y, 'part:' + rm.def.boss, 0); }); }
};

/* ---------- damage ---------- */
function kill(G, e, quiet) {
  var cx = e.x + e.w / 2, cy = e.y + e.h / 2, i;
  e.act = false;
  if (e.ref) e.ref.st = 2; if (e.key) G.dKilled[e.key] = 1;
  if (quiet) return;
  G.save.score += e.def.score; BM.boom(G, cx, cy, e.def.hp >= 6); BM.dropFor(G, e);
  var ai = e.def.ai, pre = e.def.bloom ? 'b_' : '';
  if (ai === 'larva') for (i = 0; i < 2; i++) BM.spawnEnemy(G, pre + 'larvita', cx + (i ? 8 : -8), cy, null);
  else if (ai === 'pod') for (i = 0; i < 3; i++) BM.spawnEnemy(G, pre + 'larva', cx + Math.cos(i * 2.1) * 14, cy + Math.sin(i * 2.1) * 14, null);
  else if (ai === 'wisp' || ai === 'mine') { var p = BM.player(G), dx = p.x + p.w / 2 - cx, dy = p.y + p.h / 2 - cy; if (dx * dx + dy * dy < 24 * 24) BM.hurtPlayer(G, 2, cx, cy); }
}
/* the first time shots bounce off something, say what works instead (once per save) */
function hint(G, key, text) { var fl2 = G.save.flags; if (!G.set.hints || fl2['h:' + key]) return; fl2['h:' + key] = 1; BM.note(G, text); G.note.t = 200; }
/* returns 0 missed/ignored, 1 blocked, 2 hurt */
BM.damageEnemy = function (G, e, dmg, b) {
  if (!e.act || e.hide) return 0;
  var f = e.def.flags, heavy = b && (b.boom > 0 || b.k === BK.SHELL);
  if ((f & EF.INVULN) || e.inv || e.shut) {
    if (e.def.ai === 'iceblock' && b && e.st === 0) { e.st = 1; e.vx = Math.abs(b.vx) > Math.abs(b.vy) ? (b.vx > 0 ? 2.5 : -2.5) : 0; e.vy = e.vx ? 0 : (b.vy > 0 ? 2.5 : -2.5); }
    if (e.shut && b) hint(G, 'shut', 'Closed tight. Wait until it opens');
    sfx('clink'); return 1;
  }
  if ((f & EF.GREN) && !(b && b.boom > 0) && b) { hint(G, 'gren', 'Only grenades can hurt this one'); sfx('clink'); return 1; }
  if ((f & EF.SHIELD) && b && !heavy && Math.abs(b.vx) > Math.abs(b.vy) && b.vx * e.face < 0) { hint(G, G.mode === 2 ? 'shieldO' : 'shield', G.mode === 2 ? 'Armoured front. Go round it or throw a grenade' : G.save.parts & P.breaker && G.mode === 0 ? 'Armoured front. Shells break it' : 'Armoured front. Hit it from behind'); sfx('clink'); BM.burst(G, b.x, b.y, 3, '#B8B8B8', 1.5); return 1; }
  e.hp -= dmg; e.flash = 4; sfx('ehit');
  if (e.def.ai === 'pod') e.hp = 0;
  if (e.hp <= 0) kill(G, e);
  return 2;
};
BM.killEnemy = kill;
BM.blastEnemies = function (G, x, y, r, dmg) {
  for (var i = 0; i < G.en.length; i++) { var e = G.en[i]; if (!e.act || e.hide) continue; var dx = e.x + e.w / 2 - x, dy = e.y + e.h / 2 - y, rr = r + e.w / 2; if (dx * dx + dy * dy < rr * rr) { if (e.def.flags & EF.INVULN) continue; var keep = e.shut; e.shut = false; BM.damageEnemy(G, e, dmg, BLAST); if (e.act) e.shut = keep; } }
  if (G.boss) BM.bossBlast(G, x, y, r, dmg);
};
var BLAST = { boom: 1, k: 0, vx: 0, vy: 0, x: 0, y: 0 };
BM.columnHit = function (G, x, y, w, h, dmg) {
  for (var i = 0; i < G.en.length; i++) { var e = G.en[i]; if (e.act && !e.hide && e.x + e.w > x && e.x < x + w && e.y + e.h > y && e.y < y + h) BM.damageEnemy(G, e, dmg, BLAST); }
  if (G.boss) BM.bossBox(G, x, y, w, h, dmg);
};
BM.visibleEnemies = function (G, max) {
  var out = [], c = G.cam;
  for (var i = 0; i < G.en.length && out.length < max; i++) { var e = G.en[i]; if (e.act && !e.hide && !(e.def.flags & (EF.HAZ | EF.INVULN)) && e.x + e.w > c.x && e.x < c.x + 384 && e.y + e.h > c.y && e.y < c.y + 216) out.push(e); }
  if (G.boss && out.length < max && !G.boss.dying) out.push(G.boss.tgt);
  return out;
};
BM.shotsVsEnemies = function (G) {
  for (var i = 0; i < G.bul.length; i++) {
    var b = G.bul[i]; if (!b.act || b.own) continue;
    if (b.k === BK.GREN) { if (b.life > 1) continue; }
    for (var j = 0; j < G.en.length; j++) {
      var e = G.en[j]; if (!e.act || e.hide || (e.def.flags & EF.NOHIT) || e === b.h1 || e === b.h2) continue;
      var pd = e.def.flags & EF.INVULN ? 0 : 2, top = e.def.flags & EF.INVULN ? 0 : e.def.view === 'S' ? 4 : 3;   // a shot counts where the creature is seen, which is a little more than the body that hurts you
      if (b.x + b.r < e.x - pd || b.x - b.r > e.x + e.w + pd || b.y + b.r + (b.k === BK.PISTOL && G.mode === 1 ? BM.PISTOL_LOW : 0) < e.y - top || b.y - b.r > e.y + e.h + 1) continue;
      if (b.boom) { BM.killShot(G, b, false); break; }
      var r = BM.damageEnemy(G, e, b.dmg, b);
      if (r === 2 && b.pierce > 0) { b.pierce--; if (b.h1) b.h2 = e; else b.h1 = e; if (b.k === BK.SHELL) b.dmg = Math.max(1, b.dmg / 2); }
      else if (r) { BM.killShot(G, b, true); break; }
    }
    if (b.act && G.boss && b.k !== BK.GREN) BM.bossShot(G, b);
  }
};

/* ---------- movement helpers ---------- */
function sideMove(G, e) { // gravity and tile collision for walkers
  var R = G.R, prevB = e.y + e.h;
  e.vy = Math.min(4, e.vy + 0.22); e.hitwall = 0;
  if (e.vx) { e.x += e.vx; if (BM.boxSolid(R, e.x, e.y, e.w, e.h, 1)) { e.x = e.vx > 0 ? fl(e.x + e.w - 0.001) * 16 - e.w : (fl(e.x) + 1) * 16; e.hitwall = e.vx > 0 ? 1 : -1; } }
  e.y += e.vy; e.grd = false;
  if (BM.boxSolid(R, e.x, e.y, e.w, e.h, 1)) { if (e.vy > 0) { e.y = fl(e.y + e.h - 0.001) * 16 - e.h; e.grd = true; } else e.y = (fl(e.y) + 1) * 16; e.vy = 0; }
  else if (e.vy >= 0) { var r = fl(e.y + e.h - 0.001); if (prevB <= r * 16 + 0.01 && ((TF[BM.tileAt(R, fl(e.x + 2), r)] | TF[BM.tileAt(R, fl(e.x + e.w - 2), r)]) & F.ONEWAY)) { e.y = r * 16 - e.h; e.vy = 0; e.grd = true; } }
}
function ledgeAhead(G, e) { var fx = e.face > 0 ? e.x + e.w + 1 : e.x - 1; return !(TF[BM.tileAt(G.R, fl(fx), fl(e.y + e.h + 2))] & (F.SOLID | F.ONEWAY)); }
function flyMove(G, e, dx, dy) { // flyers stop at rock; returns true if blocked
  var R = G.R, hit = false;
  e.x += dx; if (BM.boxSolid(R, e.x, e.y, e.w, e.h, 0)) { e.x -= dx; hit = true; }
  e.y += dy; if (BM.boxSolid(R, e.x, e.y, e.w, e.h, 0)) { e.y -= dy; hit = true; }
  return hit;
}
function inWater(G, x, y) { return (TF[BM.tileAt(G.R, fl(x), fl(y))] & F.WATER) !== 0; }
function toward(e, tx, ty, sp) { var dx = tx - (e.x + e.w / 2), dy = ty - (e.y + e.h / 2), l = Math.sqrt(dx * dx + dy * dy) || 1; e.vx = dx / l * sp; e.vy = dy / l * sp; return l; }
function pdx(e, p) { return p.x + p.w / 2 - (e.x + e.w / 2); }
function pdy(e, p) { return p.y + p.h / 2 - (e.y + e.h / 2); }
function eshot(G, e, k, vx, vy, dmg, life) { var b = BM.shoot(G, k, e.x + e.w / 2, e.y + e.h / 2, vx, vy, 1, dmg || 1, life || 200); if (b) { b.r = 3; sfx('eshot'); } return b; }
function aim(G, e, k, sp, dmg, spread) { var b = BM.aimShot(G, k, e.x + e.w / 2, e.y + e.h / 2, sp, dmg || 1, 220, spread); if (b) b.r = 3; return b; }
function four(G, e, sp, diag) { for (var i = 0; i < 4; i++) { var a = i * 1.5708 + (diag ? 0.7854 : 0); eshot(G, e, BK.EORB, Math.cos(a) * sp, Math.sin(a) * sp, 1, 200); } }
function oMove(G, e, dx, dy) { // creatures stay in the room they belong to: they do not follow through a doorway or wait inside one
  var hit = BM.dMove(G.D, e, dx, dy), rm = G.D.rooms[G.dRoom], x0 = rm.ox + 16, y0 = rm.oy + 16, x1 = rm.ox + 368 - e.w, y1 = rm.oy + 192 - e.h;
  if (e.x < x0) { e.x = x0; hit |= 1; } else if (e.x > x1) { e.x = x1; hit |= 1; }
  if (e.y < y0) { e.y = y0; hit |= 2; } else if (e.y > y1) { e.y = y1; hit |= 2; }
  return hit;
}

var INIT = {
  bat: function (G, e) { e.st = 0; }, hopper: function (G, e) { e.hide = true; e.y += 10; }, mole: function (G, e) { e.hide = true; },
  clam: function (G, e) { e.shut = true; }, labturret: function (G, e) { e.shut = true; }, oturret: function (G, e) { e.shut = true; },
  geyser: function (G, e) { e.hide = true; e.tm = (fl(e.ox) * 37) % 180; }, vent: function (G, e) { e.hide = true; e.tm = (fl(e.ox) * 53) % 150; },
  drip: function (G, e) { e.hide = true; e.tm = (fl(e.ox) * 29) % 110; e.y = e.oy - 16; },
  press: function (G, e) { e.y = e.oy - 16; e.x = e.ox - 15; var d = 0; while (d < 96 && !BM.boxSolid(G.R, e.x + 4, e.y + 16 + d, 22, 4, 1)) d += 4; e.t2 = d; },
  axe: function (G, e) { e.oy -= 12; }, mine: function (G, e) { e.y = e.oy - 5; },
  mover: function (G, e) { e.y = e.oy - 12; e.vx = 0.5; }, moverv: function (G, e) { e.y = e.oy - 12; e.vy = 0.5; },
  ocrusher: function (G, e) { e.tm = (fl(e.ox) * 41) % 160; }, mage: function (G, e) { e.tm = 0; }, spinner: function (G, e) { e.vx = 1; e.vy = 1; }
};

/* ---------- side-view behaviours ---------- */
var AI = {
  walk: function (G, e) { if (e.grd) { if (e.hitwall || ledgeAhead(G, e)) e.face = -e.face; e.vx = e.face * e.def.speed; } sideMove(G, e); },
  puffer: function (G, e, p) {
    e.y = e.oy - e.h + Math.sin(e.tm / 30) * 10; var dx = pdx(e, p); e.face = dx > 0 ? 1 : -1;
    if (Math.abs(dx) < 130 && Math.abs(e.x + e.w / 2 + e.face * 0.3 - e.ox) < 40) flyMove(G, e, e.face * e.def.speed, 0);
    if (e.tm % 150 === 0 && Math.abs(dx) < 120 && Math.abs(pdy(e, p)) < 90) { var b = aim(G, e, BK.ECLOUD, 0.5, 1); if (b) { b.life = 170; b.r = 5; } }
  },
  bat: function (G, e, p) {
    var dx = pdx(e, p), dy = pdy(e, p);
    if (e.st === 0) { if (e.t2 > 0) e.t2--; else if (Math.abs(dx) < 100 && dy > 0 && dy < 120) { e.st = 1; e.t2 = 0; e.face = dx > 0 ? 1 : -1; } }
    else if (e.st === 1) { e.t2++; if (flyMove(G, e, e.face * e.def.speed, e.t2 < 40 ? 1.5 : -1) && e.t2 < 40) e.t2 = 40; if (e.t2 >= 40 && e.y <= e.oy - e.h) { e.st = 0; e.t2 = 60; } if (e.t2 > 160) { e.st = 0; e.t2 = 30; } }
  },
  knight: function (G, e, p) { var dx = pdx(e, p); if (Math.abs(dx) < 180) e.face = dx > 0 ? 1 : -1; if (e.grd) e.vx = (Math.abs(dx) < 180 && !ledgeAhead(G, e)) ? e.face * e.def.speed : 0; sideMove(G, e); },
  gargoyle: function (G, e, p) {
    if (e.st === 0) { if (e.t2 > 0) e.t2--; else if (Math.abs(pdx(e, p)) < 120 && pdy(e, p) > 8 && pdy(e, p) < 130) { e.st = 1; e.t2 = 22; e.face = pdx(e, p) > 0 ? 1 : -1; } }
    else if (e.st === 1) { if (--e.t2 <= 0) { toward(e, p.x + p.w / 2, p.y + p.h / 2, e.def.speed); e.st = 2; e.t2 = 70; } }
    else if (e.st === 2) { if (flyMove(G, e, e.vx, e.vy) || --e.t2 <= 0) e.st = 3; }
    else { var l = toward(e, e.ox, e.oy - e.h / 2, 1); e.x += e.vx; e.y += e.vy; if (l < 2) { e.st = 0; e.t2 = 60; } }
  },
  barrel: function (G, e) {
    if (e.hide) { if (--e.t2 <= 0) { e.hide = false; e.x = e.ox - e.w / 2; e.y = e.oy - e.h; e.st = 0; e.vy = 0; } return; }
    e.vx = e.face * e.def.speed; sideMove(G, e); e.a += e.face * 0.2;
    if (e.hitwall) { e.face = -e.face; if (++e.st >= 2) { e.hide = true; e.t2 = 120; BM.burst(G, e.x + 7, e.y + 7, 6, '#994E00', 2); } }
  },
  hopper: function (G, e, p) {
    if (e.st === 0) { if (++e.t2 > 90 && Math.abs(pdx(e, p)) < 150) { e.st = 1; e.hide = false; e.vy = -5; e.face = pdx(e, p) > 0 ? 1 : -1; e.vx = e.face * 0.9; e.t2 = 0; BM.burst(G, e.x + 6, e.y, 5, '#EA9E22', 2); } }
    else { e.vy += 0.2; e.x += e.vx; e.y += e.vy; if (e.vy > 0 && e.y + e.h >= e.oy + 10) { e.st = 0; e.hide = true; e.x = e.ox - e.w / 2; e.y = e.oy - e.h + 10; e.t2 = 0; } }
  },
  wisp: function (G, e, p) { var dx = pdx(e, p), dy = pdy(e, p), l = Math.sqrt(dx * dx + dy * dy) || 1; if (l < 170) { e.vx += (dx / l * e.def.speed - e.vx) * 0.05; e.vy += (dy / l * e.def.speed - e.vy) * 0.05; flyMove(G, e, e.vx, e.vy); if (l < 9) kill(G, e); } },
  golem: function (G, e, p) {
    var dx = pdx(e, p); e.face = dx > 0 ? 1 : -1; if (e.grd) e.vx = Math.abs(dx) < 170 && Math.abs(dx) > 30 && !ledgeAhead(G, e) ? e.face * e.def.speed : 0; sideMove(G, e);
    if (e.tm % 140 === 110 && Math.abs(dx) < 170) e.st = 20;
    if (e.st > 0 && --e.st === 0) { var b = eshot(G, e, BK.EROCK, e.face * Math.min(2.4, Math.abs(dx) / 55), -3.2, 2, 160); if (b) { b.g = 0.12; b.boom = 8; b.r = 4; } }
  },
  icesprite: function (G, e, p) {
    var ph = (e.tm % 80) / 80, tri = ph < 0.5 ? ph * 4 - 1 : 3 - ph * 4, ny = e.oy - e.h - 4 + tri * 20;
    if (flyMove(G, e, e.face * e.def.speed, ny - e.y) || Math.abs(e.x + e.w / 2 - e.ox) > 70) e.face = -e.face;
    if (e.tm % 100 === 50 && Math.abs(pdx(e, p)) < 140 && Math.abs(pdy(e, p)) < 110) aim(G, e, BK.EICE, 2, 1);
  },
  penguin: function (G, e, p) {
    if (e.grd) { if (e.hitwall || ledgeAhead(G, e)) e.face = -e.face; e.vx = e.face * e.def.speed; } sideMove(G, e);
    var dx = pdx(e, p); if (e.tm % 120 === 60 && Math.abs(dx) < 130 && Math.abs(pdy(e, p)) < 80) { var b = eshot(G, e, BK.EBOMB, (dx > 0 ? 1 : -1) * Math.min(2, Math.abs(dx) / 45), -3, 1, 130); if (b) { b.g = 0.13; b.boom = 14; b.r = 3; } }
  },
  snowroll: function (G, e, p) {
    var dx = pdx(e, p);
    if (e.st === 0) { e.inv = false; if (e.t2 > 0) e.t2--; e.face = dx > 0 ? 1 : -1; if (e.grd) e.vx = Math.abs(dx) < 150 && !ledgeAhead(G, e) ? e.face * e.def.speed : 0; if (e.t2 <= 0 && Math.abs(dx) < 80 && Math.abs(pdy(e, p)) < 24) { e.st = 1; e.t2 = 22; e.vx = 0; } }
    else if (e.st === 1) { e.vx = 0; if (--e.t2 <= 0) { e.st = 2; e.t2 = 90; e.inv = true; } }
    else { e.vx = e.face * 2.2; e.a += e.face * 0.3; if (e.hitwall) e.face = -e.face; if (--e.t2 <= 0) { e.st = 0; e.t2 = 80; } }
    sideMove(G, e);
  },
  jelly: function (G, e) { var ny = e.oy - e.h + Math.sin(e.tm / 40) * 18; if (inWater(G, e.x + 6, ny)) e.y = ny; },
  piranha: function (G, e, p) {
    var dx = pdx(e, p), sp = e.def.speed;
    if (e.st > 0) { e.st--; sp = 2.2; } else if (Math.abs(dx) < 100 && Math.abs(pdy(e, p)) < 20 && e.t2 <= 0) { e.st = 40; e.t2 = 100; e.face = dx > 0 ? 1 : -1; }
    if (e.t2 > 0) e.t2--;
    var nx = e.x + e.face * sp; if (!inWater(G, nx + (e.face > 0 ? e.w : 0), e.y + 5) || BM.boxSolid(G.R, nx, e.y, e.w, e.h, 0)) { e.face = -e.face; e.st = 0; } else e.x = nx;
  },
  clam: function (G, e, p) {
    var c = e.tm % 190; e.shut = c < 120; e.st = c < 100 ? 0 : c < 120 ? 1 : 2;
    if (c === 125 && Math.abs(pdx(e, p)) < 180) aim(G, e, BK.EPEARL, 1.8, 1);
    if (!BM.boxSolid(G.R, e.x, e.y + 1, e.w, e.h, 1)) e.y += 1;
  },
  eel: function (G, e, p) {
    var nx = e.x + e.face * e.def.speed, ny = e.oy - e.h + Math.sin(e.tm / 25) * 12;
    if (!inWater(G, nx + (e.face > 0 ? e.w : 0), e.y + 4) || BM.boxSolid(G.R, nx, e.y, e.w, e.h, 0)) e.face = -e.face; else e.x = nx;
    if (inWater(G, e.x + 11, ny + 4)) e.y = ny;
    var c = e.tm % 180; e.aura = c > 110 && c < 140 ? 1 : c >= 140 ? 2 : 0;
    if (c === 140) sfx('zap');
    if (e.aura === 2 && Math.abs(pdx(e, p)) < 26 + p.w / 2 && Math.abs(pdy(e, p)) < 22 + p.h / 2) BM.hurtPlayer(G, 2, e.x + 11, e.y + 4);
  },
  drone: function (G, e, p) {
    if (flyMove(G, e, e.face * e.def.speed, 0) || Math.abs(e.x + e.w / 2 - e.ox) > 80) e.face = -e.face;
    if (e.tm % 110 === 30 && Math.abs(pdx(e, p)) < 50 && pdy(e, p) > 0) eshot(G, e, BK.ESPARK, 0, 2, 1, 120);
  },
  welder: function (G, e, p) {
    var dx = pdx(e, p); e.face = dx > 0 ? 1 : -1;
    if (e.st > 0) { e.vx = 0; if (--e.st === 0) for (var i = 0; i < 3; i++) { var b = eshot(G, e, BK.ESPARK, e.face * (1 + i * 0.6), -2.6, 1, 120); if (b) b.g = 0.12; } }
    else { if (e.grd) e.vx = Math.abs(dx) < 160 && Math.abs(dx) > 40 && !ledgeAhead(G, e) ? e.face * e.def.speed : 0; if (e.tm % 130 === 100 && Math.abs(dx) < 150) e.st = 24; }
    sideMove(G, e);
  },
  sentry: function (G, e, p) {
    var dx = pdx(e, p), dy = pdy(e, p), c = e.tm % 100; e.face = dx > 0 ? 1 : -1; e.st = c > 60 ? 1 : 0;
    if ((c === 76 || c === 84 || c === 92) && dx * dx + dy * dy < 180 * 180) aim(G, e, BK.EORB, 2.2, 1);
  },
  wasp: function (G, e, p) {
    if (e.st === 0) { e.a += 0.12; e.x = e.ox - e.w / 2 + Math.cos(e.a) * 12; e.y = e.oy - e.h - 4 + Math.sin(e.a * 1.3) * 6; if (e.t2 > 0) e.t2--; else if (Math.abs(pdx(e, p)) < 110 && Math.abs(pdy(e, p)) < 110) { e.st = 1; e.t2 = 14; } }
    else if (e.st === 1) { if (--e.t2 <= 0) { toward(e, p.x + p.w / 2, p.y + p.h / 2, e.def.speed + 0.3); e.face = e.vx > 0 ? 1 : -1; e.st = 2; e.t2 = 55; } }
    else if (e.st === 2) { if (flyMove(G, e, e.vx, e.vy) || --e.t2 <= 0) e.st = 3; }
    else { var l = toward(e, e.ox, e.oy - e.h, 1.2); e.x += e.vx; e.y += e.vy; if (l < 3) { e.st = 0; e.t2 = 70; } }
  },
  bee: function (G, e, p) {
    var dx = pdx(e, p), side = dx > 0 ? -1 : 1, l = toward(e, p.x + p.w / 2 + side * 70, p.y - 34, e.def.speed); e.face = dx > 0 ? 1 : -1;
    if (Math.abs(dx) < 200 && l > 4) flyMove(G, e, e.vx, e.vy);
    if (e.tm % 100 === 70 && Math.abs(dx) < 170 && Math.abs(pdy(e, p)) < 120) aim(G, e, BK.ESTING, 2.3, 1);
  },
  beetle: function (G, e, p) {
    var dx = pdx(e, p);
    if (e.st === 0) { e.face = dx > 0 ? 1 : -1; if (e.grd) e.vx = Math.abs(dx) < 170 && !ledgeAhead(G, e) ? e.face * e.def.speed : 0; if (e.tm % 200 === 150 && Math.abs(dx) < 140) { e.st = 1; e.t2 = 24; } }
    else if (e.st === 1) { e.vx = 0; if (--e.t2 <= 0) { e.st = 2; e.t2 = 50; } }
    else { e.vx = ledgeAhead(G, e) ? 0 : e.face * 1.4; if (--e.t2 <= 0 || e.hitwall) e.st = 0; }
    sideMove(G, e);
  },
  labturret: function (G, e) { var c = e.tm % 180; e.shut = c < 110; e.st = c < 90 ? 0 : c < 110 ? 1 : 2; if (c === 120) four(G, e, 2, false); if (c === 150) four(G, e, 2, true); },
  snapper: function (G, e, p) {
    var dx = pdx(e, p);
    if (e.st === 0) { e.face = dx > 0 ? 1 : -1; if (e.t2 > 0) e.t2--; if (e.grd) e.vx = Math.abs(dx) < 170 && !ledgeAhead(G, e) ? e.face * 0.5 : 0; if (e.t2 <= 0 && e.grd && Math.abs(dx) < 95 && Math.abs(pdy(e, p)) < 60) { e.st = 1; e.t2 = 20; e.vx = 0; } }
    else if (e.st === 1) { if (--e.t2 <= 0) { e.st = 2; e.vy = -4; e.vx = e.face * 1.8; e.grd = false; } }
    else if (e.grd) { e.st = 0; e.t2 = 50; e.vx = 0; }
    sideMove(G, e);
  },
  /* hazards */
  geyser: function (G, e) { var c = e.tm % 180; e.st = c < 100 ? 0 : c < 130 ? 1 : 2; e.hide = e.st !== 2 || !!(G.save.parts & P.heat); e.x = e.ox - 5; e.y = e.oy - 44; if (c === 130) sfx('roar'); },
  vent: function (G, e) { var c = e.tm % 150; e.st = c < 80 ? 0 : c < 100 ? 1 : 2; e.hide = e.st !== 2 || !!(G.save.parts & P.heat); e.x = e.ox - 5; e.y = e.oy - 40; },
  drip: function (G, e, p) {
    var kind = G.R.def.drip || 'acid', b;
    if (kind === 'acid') { if (e.tm % 110 === 0) { b = BM.shoot(G, BK.EDRIP, e.ox, e.oy - 10, 0, 0.4, 1, 1, 200); if (b) { b.g = 0.1; b.r = 2; } } e.st = e.tm % 110 > 90 ? 1 : 0; return; }
    if (e.st === 0) { if (e.t2 > 0) e.t2--; else if (Math.abs(p.x + p.w / 2 - e.ox) < 22 && p.y > e.oy - 8 && p.y < e.oy + 130) { e.st = 1; e.t2 = 22; } }
    else if (--e.t2 <= 0) { b = BM.shoot(G, BK.EICE, e.ox, e.oy - 6, 0, 1, 1, 1, 200); if (b) { b.g = 0.18; b.r = 3; } e.st = 0; e.t2 = 150; }
  },
  press: function (G, e) {
    var c = e.tm % 190, top = e.oy - 16, d = e.t2;
    if (c < 70) { e.y = top; e.st = 0; } else if (c < 90) { e.y = top + ((c & 2) ? 1 : 0); e.st = 1; }
    else if (c < 90 + d / 4) { e.y = top + (c - 90) * 4; e.st = 2; if (c + 1 >= 90 + d / 4) { sfx('stomp'); BM.shake(G, 2); } }
    else if (c < 110 + d / 4) { e.y = top + d; e.st = 2; } else { e.y = Math.max(top, top + d - (c - 110 - d / 4) * 1.2); e.st = 0; }
    e.hide = e.st !== 2;
  },
  saw: function (G, e) { e.a += 0.4; if (BM.boxSolid(G.R, e.x + e.face * e.def.speed, e.y, e.w, e.h, 0) || Math.abs(e.x + 7 - e.ox) > 44) e.face = -e.face; e.x += e.face * e.def.speed; },
  axe: function (G, e) { e.a = Math.sin(e.tm / 38) * 1.25; e.x = e.ox + Math.sin(e.a) * 44 - 6; e.y = e.oy + Math.cos(e.a) * 44 - 6; },
  mine: function (G, e, p) { e.st = (e.tm >> 4) & 1; if (p.x + p.w > e.x && p.x < e.x + e.w && p.y + p.h > e.y - 1 && p.y < e.y + e.h) { BM.boom(G, e.x + 5, e.y, true); kill(G, e, false); } },
  mover: function (G, e) { if (Math.abs(e.x + 16 + e.vx - e.ox) > 48 || BM.boxSolid(G.R, e.x + e.vx, e.y, e.w, e.h, 1)) e.vx = -e.vx; e.x += e.vx; e.vy = 0; },
  moverv: function (G, e) { if (Math.abs(e.y + 12 + e.vy - e.oy) > 40 || BM.boxSolid(G.R, e.x, e.y + e.vy, e.w, e.h, 1)) e.vy = -e.vy; e.y += e.vy; e.vx = 0; },
  sentinel: function () {},

  /* ---------- overhead behaviours ---------- */
  thorn: function (G, e) { var c = e.tm % 110; e.st = c > 85 ? 1 : 0; if (c === 109) four(G, e, 1.6, (e.tm % 220) > 110); },
  mole: function (G, e, p) {
    e.t2++;
    if (e.st === 0) { e.hide = true; var l = toward(e, p.x + 4, p.y + 4, e.def.speed); if (l > 36) oMove(G, e, e.vx, e.vy); if (e.t2 > 80) { e.st = 1; e.t2 = 0; } }
    else if (e.st === 1) { if (e.t2 > 22) { e.st = 2; e.t2 = 0; e.hide = false; } }
    else { if (e.t2 === 30) aim(G, e, BK.EORB, 1.7, 1); if (e.t2 > 90) { e.st = 0; e.t2 = 0; } }
  },
  charge: function (G, e, p) {
    var dx = pdx(e, p), dy = pdy(e, p);
    if (e.st === 0) { if (e.t2 > 0) e.t2--; else if (Math.abs(dy) < 10 && Math.abs(dx) < 160) { e.st = 1; e.t2 = 18; e.vx = dx > 0 ? 1 : -1; e.vy = 0; } else if (Math.abs(dx) < 10 && Math.abs(dy) < 160) { e.st = 1; e.t2 = 18; e.vx = 0; e.vy = dy > 0 ? 1 : -1; } else { toward(e, p.x + 4, p.y + 4, 0.35); oMove(G, e, Math.abs(dx) > Math.abs(dy) ? 0 : e.vx, Math.abs(dx) > Math.abs(dy) ? e.vy : 0); } }
    else if (e.st === 1) { if (--e.t2 <= 0) e.st = 2; }
    else if (oMove(G, e, e.vx * e.def.speed, e.vy * e.def.speed)) { e.st = 0; e.t2 = 45; BM.shake(G, 1); }
    if (e.vx) e.face = e.vx > 0 ? 1 : -1;
  },
  oaxe: function (G, e, p) { e.a += 0.05; e.bx = e.x + 7 + Math.cos(e.a) * 26; e.by = e.y + 7 + Math.sin(e.a) * 26; var dx = p.x + 4 - e.bx, dy = p.y + 4 - e.by; if (dx * dx + dy * dy < 81) BM.hurtPlayer(G, 2, e.bx, e.by); },
  imp: function (G, e, p) {
    if (e.tm % 60 === 0) { var a = G.rand() * 6.283; e.vx = Math.cos(a) * e.def.speed; e.vy = Math.sin(a) * e.def.speed; }
    if (oMove(G, e, e.vx, e.vy)) { e.vx = -e.vx; e.vy = -e.vy; }
    var c = e.tm % 130; e.st = c > 100 ? 1 : 0; if (c === 129) for (var i = -1; i <= 1; i++) aim(G, e, BK.EFIRE, 1.8, 1, i * 0.35);
  },
  slug: function (G, e, p) { var l = toward(e, p.x + 4, p.y + 4, e.def.speed); if (l < 200) oMove(G, e, e.vx, e.vy); e.face = e.vx > 0 ? 1 : -1; if (e.tm % 22 === 0) { var b = BM.shoot(G, BK.ETRAIL, e.x + 7, e.y + 6, 0, 0, 1, 1, 180); if (b) b.r = 4; } },
  mage: function (G, e, p) {
    e.t2++;
    if (e.st === 0) { e.inv = false; if (e.t2 === 40 || e.t2 === 75) { var b = aim(G, e, BK.EBIG, 1, 1); if (b) b.r = 4; } if (e.t2 > 110) { e.st = 1; e.t2 = 0; } }
    else if (e.st === 1) { e.inv = true; if (e.t2 > 20) { var rm = G.D.rooms[G.dRoom]; for (var n = 0; n < 12; n++) { var nx = rm.ox + 32 + G.rand() * 320, ny = rm.oy + 32 + G.rand() * 144, dx = nx - p.x, dy = ny - p.y; if (dx * dx + dy * dy > 3600 && !BM.dBox(G.D, nx, ny, e.w, e.h)) { e.x = nx; e.y = ny; break; } } e.st = 2; e.t2 = 0; } }
    else if (e.t2 > 20) { e.st = 0; e.t2 = 0; }
  },
  iceblock: function (G, e, p) {
    if (e.st === 1) {
      if (oMove(G, e, e.vx, e.vy)) { e.st = 0; e.vx = e.vy = 0; sfx('land'); }
      for (var i = 0; i < G.en.length; i++) { var o = G.en[i]; if (o.act && o !== e && !o.hide && !(o.def.flags & EF.INVULN) && o.x + o.w > e.x && o.x < e.x + e.w && o.y + o.h > e.y && o.y < e.y + e.h) BM.damageEnemy(G, o, 10, BLAST); }
    } else if (p.x + 8 > e.x && p.x < e.x + e.w && p.y + 8 > e.y && p.y < e.y + e.h) { p.x = p.px; p.y = p.py; }
  },
  diver: function (G, e, p) { var l = toward(e, p.x + 4, p.y + 4, e.def.speed); if (l > 70) oMove(G, e, e.vx, e.vy); else if (l < 50) oMove(G, e, -e.vx, -e.vy); e.face = e.vx > 0 ? 1 : -1; if (e.tm % 90 === 60 && l < 170) aim(G, e, BK.EORB, 2, 1); },
  spinner: function (G, e) { e.a += 0.3; var h = oMove(G, e, e.vx * e.def.speed * 0.7, e.vy * e.def.speed * 0.7); if (h & 1) e.vx = -e.vx; if (h & 2) e.vy = -e.vy; },
  ocrusher: function (G, e) { var c = e.tm % 160; e.st = c < 90 ? 0 : c < 120 ? 1 : 2; e.hide = e.st !== 2; if (c === 120) { sfx('stomp'); BM.shake(G, 2); } },
  larva: function (G, e, p) { var l = toward(e, p.x + 4 + Math.sin(e.tm / 9) * 14, p.y + 4, e.def.speed); if (l < 220) oMove(G, e, e.vx, e.vy); e.face = e.vx > 0 ? 1 : -1; },
  larvita: function (G, e, p) { toward(e, p.x + 4, p.y + 4, e.def.speed); oMove(G, e, e.vx, e.vy); e.face = e.vx > 0 ? 1 : -1; },
  chase: function (G, e, p) { toward(e, p.x + 4, p.y + 4, e.def.speed); oMove(G, e, e.vx, e.vy); e.face = e.vx > 0 ? 1 : -1; },
  blob: function (G, e, p) {
    var l = toward(e, p.x + 4, p.y + 4, e.def.speed); if (l < 220) oMove(G, e, e.vx, e.vy);
    if (e.tm % 50 === 0) { var D = G.D, i = fl(e.y + 6) * D.cols + fl(e.x + 7); if (D.t[i] === DT.FLOOR) D.t[i] = DT.HONEY; }
    if (l < 12) p.slow = 90;
  },
  oturret: function (G, e) { var c = e.tm % 180; e.shut = c < 110; e.st = c < 90 ? 0 : c < 110 ? 1 : 2; if (c === 120) four(G, e, 1.8, false); if (c === 150) four(G, e, 1.8, true); },
  pod: function (G, e, p) { var dx = pdx(e, p), dy = pdy(e, p); e.st = dx * dx + dy * dy < 70 * 70 ? 1 : 0; if (dx * dx + dy * dy < 46 * 46) kill(G, e); },
  cannon4: function (G, e) { var c = e.tm % 90; e.st = c > 68 ? 1 : 0; if (c === 89) four(G, e, 2, false); },
  wallmachine: function (G, e, p) {
    var dx = pdx(e, p), dy = pdy(e, p);
    if (e.st === 0) { if (e.t2 > 0) e.t2--; else if (Math.abs(dy) < 9) { e.st = 1; e.t2 = 16; e.vx = dx > 0 ? 1 : -1; e.vy = 0; } else if (Math.abs(dx) < 9) { e.st = 1; e.t2 = 16; e.vx = 0; e.vy = dy > 0 ? 1 : -1; } }
    else if (e.st === 1) { if (--e.t2 <= 0) e.st = 2; }
    else if (oMove(G, e, e.vx * e.def.speed, e.vy * e.def.speed)) { e.st = 0; e.t2 = 60; sfx('stomp'); BM.shake(G, 2); }
  },
  sensor: function (G, e, p) {
    if (oMove(G, e, e.face * e.def.speed, 0)) e.face = -e.face;
    if (e.t2 > 0) e.t2--; var dx = pdx(e, p), dy = pdy(e, p);
    e.st = Math.abs(dx) < 24 ? 1 : 0;
    if (e.t2 <= 0 && Math.abs(dx) < 9 && Math.abs(dy) < 190) { eshot(G, e, BK.EORB, 0, dy > 0 ? 2.4 : -2.4, 1, 120); e.t2 = 40; }
  },
  sensorbot: function (G, e, p) { e.a += 0.04; var nx = e.ox - 6 + Math.cos(e.a) * 14, ny = e.oy - 6 + Math.sin(e.a) * 14; oMove(G, e, nx - e.x, ny - e.y); if (e.tm % 110 === 80) aim(G, e, BK.EORB, 1.8, 1); }
};
BM.AI = AI;

BM.enemiesStep = function (G) {
  if (G.mode === 2) { if (G.cam.slide) return; if (G.dWait > 0) { G.dWait--; return; } } else if (G.frame % 10 === 0) spawnScan(G);
  var p = BM.player(G), heat = (G.save.parts & P.heat) !== 0;
  for (var i = 0; i < G.en.length; i++) {
    var e = G.en[i]; if (!e.act) continue;
    e.tm++; e.anim++; if (e.flash > 0) e.flash--;
    var fn = AI[e.def.ai]; if (fn) fn(G, e, p);
    if (!e.act || e.hide || !e.def.contactDamage || p.inv > 0) continue;
    if (e.x + e.w > p.x + 1 && e.x < p.x + p.w - 1 && e.y + e.h > p.y + 1 && e.y < p.y + p.h - 1) {
      if (heat && (e.def.ai === 'geyser' || e.def.ai === 'vent')) continue;
      BM.hurtPlayer(G, e.def.contactDamage, e.x + e.w / 2, e.y + e.h / 2);
      if (e.def.ai === 'blob') p.slow = 90;
    }
  }
};
})();
