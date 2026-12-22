/* B-Master TankMan - bosses.js
   Boss framework and the boss state machines. Every dangerous attack has a wind-up state of 20 to 40 frames
   that sets b.marks (floor indicators the renderer shows) before anything can hurt. No drawing here. */
(function () {
'use strict';
var BM = window.BM, BK = BM.BK, DT = BM.DT, T = BM.T;
var sfx = function (n) { BM.sfx(n); };
var AI = BM.BOSSAI = {};

function go(b, st) { b.st = st; b.stT = 0; b.trans++; }
function mark(b, x, y, r, t, w, h) { b.marks.push({ x: x, y: y, r: r, t: t, max: t, w: w || 0, h: h || 0 }); }
function ring(G, x, y, n, sp, k, off, dmg) { for (var i = 0; i < n; i++) { var a = i / n * 6.283 + (off || 0), s = BM.shoot(G, k || BK.EORB, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 1, dmg || 1, 240); if (s) s.r = 3; } }
function pl(G) { return BM.player(G); }
function pcx(G) { var p = pl(G); return p.x + p.w / 2; }
function pcy(G) { var p = pl(G); return p.y + p.h / 2; }
function dist(b, x, y) { var dx = x - b.x, dy = y - b.y; return Math.sqrt(dx * dx + dy * dy); }
function hurtNear(G, x, y, r, dmg) { var dx = pcx(G) - x, dy = pcy(G) - y; if (dx * dx + dy * dy < r * r) { BM.hurtPlayer(G, dmg, x, y); return true; } return false; }
function roomBox(G) { if (G.mode === 2) { var rm = G.D.rooms[G.dRoom]; return { x0: rm.ox + 20, y0: rm.oy + 20, x1: rm.ox + 364, y1: rm.oy + 188 }; } var a = G.arena; return { x0: a.x0 + 20, y0: a.y0 + 16, x1: a.x0 + 364, y1: a.y0 + 192 }; }
function clampIn(G, b) { var r = roomBox(G); b.x = Math.max(r.x0 + b.w / 2 - 4, Math.min(r.x1 - b.w / 2 + 4, b.x)); b.y = Math.max(r.y0 + b.h / 2 - 4, Math.min(r.y1 - b.h / 2 + 4, b.y)); }
BM.bossHelpers = { go: go, mark: mark, ring: ring, dist: dist, hurtNear: hurtNear, roomBox: roomBox, clampIn: clampIn, pcx: pcx, pcy: pcy };

BM.bossStart = function (G, id, x, y) {
  var def = BM.BOSS[id], ai = AI[id]; if (!def || !ai) return null;
  var hp = Math.round(def.hp * BM.BALANCE.hpScale[def.view] * BM.DIFF[G.set.diff].bossHp);
  var b = G.boss = { id: id, def: def, x: x, y: y, w: def.w, h: def.h, hp: hp, max: hp, intro: 90, st: 'idle', stT: 0, tm: 0, phase: 1, face: 1, dir: 0, flash: 0, dying: 0,
    vx: 0, vy: 0, trans: 0, marks: [], parts: [], air: false, hidden: false, touch: 2, v: {}, sx: x, sy: y, tgt: { act: true, x: x, y: y, w: def.w, h: def.h }, phaseT: 0 };
  if (G.mode === 2) { var D = G.D; for (var i = 0; i < D.t.length; i++) if (D.t[i] === DT.BOPEN) D.t[i] = DT.BDOOR; }
  sfx('bossintro'); if (BM.audio) BM.audio.music(id === 'over1' || id === 'over2' ? 'final' : 'boss');
  if (ai.init) ai.init(G, b);
  return b;
};
function damage(G, b, dmg, heavy) {
  if (b.dying || b.intro > 0 || dmg <= 0) return;
  b.hp -= dmg; b.flash = 4; sfx('bosshit');
  if (heavy || dmg >= 4) { G.hitstop = 2; BM.shake(G, 2); }
  if (b.hp <= 0) { b.hp = 0; b.dying = 1; b.marks.length = 0; BM.clearShots(G, true); sfx('bossdie'); if (AI[b.id].onDeath) AI[b.id].onDeath(G, b); for (var i = 0; i < G.en.length; i++) if (G.en[i].act && !G.en[i].ref && !(G.en[i].def.flags & BM.EF.HAZ)) BM.killEnemy(G, G.en[i], true); }
}
BM.bossDamage = damage;
function bodyHit(b, x, y, r) { return !b.air && !b.hidden && x + r > b.x - b.w / 2 && x - r < b.x + b.w / 2 && y + r > b.y - b.h / 2 && y - r < b.y + b.h / 2; }
BM.bossHelpers.bodyHit = bodyHit; BM.bossHelpers.damage = damage;
/* a player shot against the boss. ai.hit may return a multiplier: 0 = blocked, negative = missed */
BM.bossShot = function (G, s) {
  var b = G.boss; if (!b || b.dying || b.intro > 0 || s.hboss) return;
  var ai = AI[b.id], m = ai.hit ? ai.hit(G, b, s) : (bodyHit(b, s.x, s.y, s.r) ? 1 : -1);
  if (m < 0) return;
  if (s.boom) { BM.killShot(G, s, false); return; }
  if (m === 0) { sfx('clink'); BM.burst(G, s.x, s.y, 3, '#B8B8B8', 1.5); BM.killShot(G, s, true); return; }
  damage(G, b, s.dmg * m, false);
  if (s.pierce > 0 && s.k !== BK.SHELL) s.hboss = true; else BM.killShot(G, s, true); // a piercing shot passes through but only counts once
};
BM.bossBlast = function (G, x, y, r, dmg) { var b = G.boss; if (!b || b.dying || b.air || b.hidden) return; var ai = AI[b.id]; if (ai.blast) { ai.blast(G, b, x, y, r, dmg); return; } var dx = Math.max(Math.abs(x - b.x) - b.w / 2, 0), dy = Math.max(Math.abs(y - b.y) - b.h / 2, 0); if (dx * dx + dy * dy < r * r) damage(G, b, dmg, true); };
BM.bossBox = function (G, x, y, w, h, dmg) { var b = G.boss; if (!b || b.dying || b.air || b.hidden) return; if (b.x + b.w / 2 > x && b.x - b.w / 2 < x + w && b.y + b.h / 2 > y && b.y - b.h / 2 < y + h) damage(G, b, dmg, true); };

BM.bossStep = function (G) {
  var b = G.boss, ai = AI[b.id], i;
  b.tm++; if (b.flash > 0) b.flash--; if (b.phaseT > 0) b.phaseT--;
  var windup = !b.dying && b.intro <= 0 && /W$/.test(b.st), hold = false;                    // a wind-up runs slower than the rest of the fight, by BM.DIFF[].warn
  if (windup) { b.wu = (b.wu || 0) + 1 / BM.DIFF[G.set.diff].warn; if (b.wu < 1) hold = true; else b.wu -= 1; } else b.wu = 0;
  if (!hold) for (i = b.marks.length - 1; i >= 0; i--) if (--b.marks[i].t <= 0) b.marks.splice(i, 1);
  b.tgt.x = b.x - b.w / 2; b.tgt.y = b.y - b.h / 2; b.tgt.act = !b.dying && !b.hidden;
  if (b.intro > 0) { b.intro--; return; }
  if (b.dying) {
    b.dying++;
    if (b.dying % 7 === 0) BM.boom(G, b.x + (G.rand() - 0.5) * b.w, b.y + (G.rand() - 0.5) * b.h, b.dying % 14 === 0);
    if (b.dying >= 90) { BM.shake(G, 6); G.flashT = 8; BM.bossDefeated(G, b.id, b.x, b.y); }
    return;
  }
  var ph = b.hp > b.max * 0.66 ? 1 : b.hp > b.max * 0.33 ? 2 : 3;
  if (ph !== b.phase) { b.phase = ph; b.phaseT = 40; sfx('roar'); BM.shake(G, 3); if (ai.onPhase) ai.onPhase(G, b); }
  if (!hold) { b.stT++; ai.step(G, b); }
  if (!b.air && !b.hidden && b.touch) { var p = pl(G); if (p.inv <= 0 && p.x + p.w > b.x - b.w / 2 + 3 && p.x < b.x + b.w / 2 - 3 && p.y + p.h > b.y - b.h / 2 + 3 && p.y < b.y + b.h / 2 - 3) BM.hurtPlayer(G, b.touch, b.x, b.y); }
};

/* ---------- 1. Grandmother Mantis (overhead). Weak from behind. ---------- */
AI.mantis = {
  init: function (G, b) { b.st = 'walk'; b.dir = Math.PI / 2; b.v.rest = 30; b.v.sum = 200; },
  hit: function (G, b, s) { if (!bodyHit(b, s.x, s.y, s.r)) return -1; var a = Math.atan2(s.vy, s.vx); return Math.cos(a - b.dir) > 0.3 ? 2 : 1; },
  step: function (G, b) {
    var px = pcx(G), py = pcy(G), dx = px - b.x, dy = py - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1, want = Math.atan2(dy, dx), da, cx, cy;
    if (b.phase === 3 && --b.v.sum <= 0) { b.v.sum = 320; if (BM.countEnemies(G, 'ocrawler') < 2) { var r = roomBox(G); BM.spawnEnemy(G, 'ocrawler', r.x0 + 16, r.y0 + 16, null); BM.spawnEnemy(G, 'ocrawler', r.x1 - 16, r.y1 - 16, null); sfx('roar'); } }
    switch (b.st) {
      case 'walk':
        da = want - b.dir; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; b.dir += Math.max(-0.05, Math.min(0.05, da));
        b.x += Math.cos(b.dir) * (0.5 + b.phase * 0.12); b.y += Math.sin(b.dir) * (0.5 + b.phase * 0.12); clampIn(G, b);
        if (d < 56) go(b, 'slashW'); else if (b.phase >= 3 && b.stT > 110) go(b, 'spinW'); else if (b.phase >= 2 && b.stT > 150) go(b, 'leapW');
        break;
      case 'slashW':
        if (b.stT === 1) { mark(b, b.x + Math.cos(b.dir) * 30, b.y + Math.sin(b.dir) * 30, 36, 26); sfx('warn'); }
        if (b.stT > 26) go(b, 'slash'); break;
      case 'slash':
        cx = b.x + Math.cos(b.dir) * 30; cy = b.y + Math.sin(b.dir) * 30;
        if (b.stT === 1) sfx('stomp'); if (b.stT < 8) hurtNear(G, cx, cy, 36, 2);
        if (b.stT > 12) { b.v.rest = 34; go(b, 'rest'); } break;
      case 'leapW':
        if (b.stT === 1) { b.v.tx = px; b.v.ty = py; b.v.fx = b.x; b.v.fy = b.y; mark(b, px, py, 30, 32); sfx('warn'); }
        if (b.stT > 32) go(b, 'leap'); break;
      case 'leap':
        b.air = true; b.x = b.v.fx + (b.v.tx - b.v.fx) * b.stT / 24; b.y = b.v.fy + (b.v.ty - b.v.fy) * b.stT / 24; clampIn(G, b);
        if (b.stT >= 24) { b.air = false; ring(G, b.x, b.y, 12, 1.7, BK.EORB, b.tm * 0.1); hurtNear(G, b.x, b.y, 28, 2); BM.shake(G, 4); sfx('stomp'); b.v.rest = 44; go(b, 'rest'); }
        break;
      case 'spinW':
        if (b.stT === 1) { mark(b, b.x, b.y, 36, 30); sfx('warn'); }
        if (b.stT > 30) go(b, 'spin'); break;
      case 'spin':
        b.dir += 0.5; b.x += dx / d * 1.25; b.y += dy / d * 1.25; clampIn(G, b); hurtNear(G, b.x, b.y, 34, 2);
        if (b.stT > 70) { b.dir = want; b.v.rest = 50; go(b, 'rest'); } break;
      default: if (b.stT > b.v.rest) go(b, 'walk');
    }
  }
};
})();
