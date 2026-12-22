/* B-Master TankMan - bosses3.js
   The Core's bosses: the Bloom Heart (overhead, four vines to cut before the heart opens),
   OVERGROWTH form 1 (Murk's walker, fought in the tank) and form 2 (its core on legs, fought on foot). */
(function () {
'use strict';
var BM = window.BM, BK = BM.BK, AI = BM.BOSSAI, H = BM.bossHelpers;
var go = H.go, mark = H.mark, ring = H.ring, hurtNear = H.hurtNear, roomBox = H.roomBox, pcx = H.pcx, pcy = H.pcy, bodyHit = H.bodyHit, damage = H.damage, clampIn = H.clampIn;
var sfx = function (n) { BM.sfx(n); };
function aimed(G, k, x, y, sp, dmg, spread, r) { var s = BM.aimShot(G, k, x, y, sp, dmg, 240, spread || 0); if (s) s.r = r || 3; return s; }

/* ---------- 8. The Bloom Heart. Shots at the heart bounce off until all four vines are cut. ---------- */
function vinesLeft(b) { var n = 0; for (var i = 0; i < b.parts.length; i++) if (!b.parts[i].dead) n++; return n; }
function hurtVine(G, b, v, dmg) { v.hp -= dmg; v.flash = 4; if (v.hp <= 0 && !v.dead) { v.dead = true; BM.boom(G, v.x, v.y, true); if (!vinesLeft(b)) { sfx('roar'); BM.shake(G, 4); } } }
AI.heart = {
  init: function (G, b) {
    var off = [[-70, -36], [70, -36], [-70, 40], [70, 40]];
    for (var i = 0; i < 4; i++) b.parts.push({ x: b.x + off[i][0], y: b.y + off[i][1], hp: b.max * 0.1, dead: false, flash: 0, t: i * 40 });
    b.st = 'idle'; b.v.rest = 60; b.v.n = 0; b.touch = 2; BM.note(G, 'Cut the four vines first');
  },
  hit: function (G, b, s) {
    for (var i = 0; i < b.parts.length; i++) { var v = b.parts[i]; if (!v.dead && Math.abs(s.x - v.x) < 10 + s.r && Math.abs(s.y - v.y) < 10 + s.r) { hurtVine(G, b, v, s.dmg); return 1; } }
    if (!bodyHit(b, s.x, s.y, s.r)) return -1;
    return vinesLeft(b) ? 0 : 1;
  },
  blast: function (G, b, x, y, r, dmg) {
    var any = false, i;
    for (i = 0; i < b.parts.length; i++) { var v = b.parts[i], dx = v.x - x, dy = v.y - y; if (!v.dead && dx * dx + dy * dy < (r + 10) * (r + 10)) { hurtVine(G, b, v, dmg); any = true; } }
    var bx = Math.max(Math.abs(x - b.x) - b.w / 2, 0), by = Math.max(Math.abs(y - b.y) - b.h / 2, 0);
    if (any || (!vinesLeft(b) && bx * bx + by * by < r * r)) damage(G, b, dmg, true);
  },
  step: function (G, b) {
    var i, v, px = pcx(G), py = pcy(G), left = vinesLeft(b);
    for (i = 0; i < b.parts.length; i++) { // each living vine whips the spot the pilot stands on, after a mark
      v = b.parts[i]; if (v.flash > 0) v.flash--; if (v.dead) continue; v.t++;
      if (v.t === 150) { var dx = px - v.x, dy = py - v.y; if (dx * dx + dy * dy < 100 * 100) { v.tx = px; v.ty = py; mark(b, px, py, 16, 42); } else v.t = 100; }
      if (v.t === 192) { hurtNear(G, v.tx, v.ty, 16, 2); BM.fxAdd(G, 1, v.tx, v.ty, 0, 0, 14); sfx('stomp'); v.t = (i * 17) % 40; }
    }
    switch (b.st) {
      case 'idle': if (b.stT > b.v.rest) go(b, left ? ['ringW', 'pods'][b.v.n++ % 2] : ['ringW', 'aimW', 'pods'][b.v.n++ % 3]); break;
      case 'ringW': if (b.stT === 1) { mark(b, b.x, b.y, 30, 30); sfx('warn'); } if (b.stT > 30) go(b, 'ring'); break;
      case 'ring':
        if (b.stT === 1 || (b.phase === 3 && b.stT === 18)) { ring(G, b.x, b.y, 10 + b.phase * 2, 1.4, BK.EORB, b.tm * 0.13); sfx('eshot'); }
        if (b.stT > 24) { b.v.rest = 70 - b.phase * 10; go(b, 'idle'); } break;
      case 'aimW': if (b.stT === 1) sfx('warn'); if (b.stT > 24) go(b, 'aim'); break;
      case 'aim': if (b.stT === 1) for (i = -1; i <= 1; i++) aimed(G, BK.EBIG, b.x, b.y, 1.5, 2, i * 0.4, 4); if (b.stT > 10) { b.v.rest = 50; go(b, 'idle'); } break;
      default: // pods: a pair of spore pods, never more than three alive
        if (b.stT === 1 && BM.countEnemies(G, 'b_pod') + BM.countEnemies(G, 'pod') < 3) { var r = roomBox(G); for (i = 0; i < 2; i++) BM.spawnEnemy(G, 'b_pod', r.x0 + 30 + G.rand() * (r.x1 - r.x0 - 60), r.y0 + 110 + G.rand() * 50, null); sfx('roar'); }
        if (b.stT > 14) { b.v.rest = 60; go(b, 'idle'); }
    }
  }
};

/* ---------- 9a. OVERGROWTH, form 1 (tank). Stomps, a low beam to jump, and wisps launched from its back to shoot down. ---------- */
AI.over1 = {
  init: function (G, b) { b.y -= b.h / 2; b.st = 'walk'; b.v.rest = 40; b.v.n = 0; b.face = -1; if (!G.save.flags.murk1) { G.save.flags.murk1 = 1; BM.say(G, 'murk', BM.TEXT.murk.over1); } },
  hit: function (G, b, s) { if (!bodyHit(b, s.x, s.y, s.r)) return -1; return s.y < b.y - 8 ? 1.5 : 1; },
  step: function (G, b) {
    var px = pcx(G), R = roomBox(G), fy = G.arena.y0 + 192, s, k;
    if (b.st === 'walk' || b.st === 'rest') b.face = px > b.x ? 1 : -1;
    switch (b.st) {
      case 'walk':
        b.x += b.face * (0.3 + b.phase * 0.12); b.x = Math.max(R.x0 + 40, Math.min(R.x1 - 44, b.x));
        if (b.stT > 90 - b.phase * 14) go(b, ['beamW', 'stompW', 'launch'][b.v.n++ % 3]);
        break;
      case 'beamW': if (b.stT === 1) { mark(b, R.x0, fy - 22, 0, 32, R.x1 - R.x0, 16); sfx('warn'); } if (b.stT > 32) go(b, 'beam'); break;
      case 'beam': // a low stream along the floor: be in the air or on a platform
        if (b.stT % 6 === 1 && b.stT < (b.phase === 3 ? 46 : 32)) { s = BM.shoot(G, BK.EORB, b.x + b.face * 30, fy - 14, b.face * 3.4, 0, 1, 1, 140); if (s) s.r = 4; sfx('eshot'); }
        if (b.stT > (b.phase === 3 ? 58 : 44)) { b.v.rest = 34; go(b, 'rest'); } break;
      case 'stompW': if (b.stT === 1) { mark(b, R.x0, fy - 8, 0, 30, R.x1 - R.x0, 8); sfx('warn'); } if (b.stT > 30) go(b, 'stomp'); break;
      case 'stomp':
        if (b.stT === 1 || (b.phase >= 2 && b.stT === 22)) { sfx('stomp'); BM.shake(G, 5); for (k = -1; k <= 1; k += 2) { s = BM.shoot(G, BK.EBIG, b.x + k * 30, fy - 6, k * 2.4, 0, 1, 2, 170); if (s) s.r = 4; } }
        if (b.stT > (b.phase >= 2 ? 44 : 22)) { b.v.rest = 34; go(b, 'rest'); } break;
      case 'launch':
        if ((b.stT === 6 || b.stT === 20 || (b.phase >= 2 && b.stT === 34)) && BM.countEnemies(G, 'b_wisp') < 3) { BM.spawnEnemy(G, 'b_wisp', b.x - b.face * 20, b.y - 30, null); sfx('seeker'); }
        if (b.stT > 44) { b.v.rest = 30; go(b, 'rest'); } break;
      default: if (b.stT > b.v.rest) go(b, 'walk');
    }
  }
};

/* ---------- 9b. OVERGROWTH, form 2 (on foot). Radial patterns with gaps to stand in; every one is marked first. ---------- */
AI.over2 = {
  init: function (G, b) { b.st = 'drift'; b.v.rest = 50; b.v.n = 0; b.v.a = 0; b.touch = 2; },
  onPhase: function (G, b) { if (b.phase === 2) BM.note(G, 'MURK: Stay DOWN!'); else BM.note(G, 'The core is cracking'); },
  step: function (G, b) {
    var px = pcx(G), py = pcy(G), dx = px - b.x, dy = py - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1, s;
    switch (b.st) {
      case 'drift': // circle the pilot at a distance
        var want = d > 90 ? 1 : d < 60 ? -1 : 0; b.x += (dx / d * want * 0.6) + (-dy / d) * 0.5; b.y += (dy / d * want * 0.6) + (dx / d) * 0.5; clampIn(G, b);
        if (b.stT > b.v.rest) go(b, ['ringW', 'spiralW', 'dashW'][b.v.n++ % 3]);
        break;
      case 'ringW': if (b.stT === 1) { mark(b, b.x, b.y, 28, 28); sfx('warn'); } if (b.stT > 28) go(b, 'ring'); break;
      case 'ring':
        if (b.stT === 1 || b.stT === 26 || (b.phase === 3 && b.stT === 50)) { ring(G, b.x, b.y, 12, 1.4, BK.EORB, (b.stT > 1 ? 0.26 : 0) + b.v.a); sfx('eshot'); }
        if (b.stT > (b.phase === 3 ? 60 : 36)) { b.v.a += 0.13; b.v.rest = 60 - b.phase * 10; go(b, 'drift'); } break;
      case 'spiralW': if (b.stT === 1) { mark(b, b.x, b.y, 22, 26); sfx('warn'); } if (b.stT > 26) go(b, 'spiral'); break;
      case 'spiral': // a turning stream: walk round with it
        if (b.stT % 4 === 0) { var a = b.v.a + b.stT * 0.09; s = BM.shoot(G, BK.EFIRE, b.x, b.y, Math.cos(a) * 1.6, Math.sin(a) * 1.6, 1, 1, 200); if (s) s.r = 3; if (b.phase >= 2) { s = BM.shoot(G, BK.EFIRE, b.x, b.y, -Math.cos(a) * 1.6, -Math.sin(a) * 1.6, 1, 1, 200); if (s) s.r = 3; } }
        if (b.stT > 96) { b.v.a += 1; b.v.rest = 56 - b.phase * 8; go(b, 'drift'); } break;
      case 'dashW':
        if (b.stT === 1) { b.v.tx = px; b.v.ty = py; b.v.fx = b.x; b.v.fy = b.y; mark(b, px, py, 28, 30); sfx('warn'); }
        if (b.stT > 30) go(b, 'dash'); break;
      default: // dash to the marked spot
        b.x = b.v.fx + (b.v.tx - b.v.fx) * Math.min(1, b.stT / 16); b.y = b.v.fy + (b.v.ty - b.v.fy) * Math.min(1, b.stT / 16); clampIn(G, b);
        if (b.stT === 16) { BM.shake(G, 3); sfx('stomp'); if (b.phase >= 2) ring(G, b.x, b.y, 8, 1.3, BK.EORB, 0.2); }
        if (b.stT > 30) { b.v.rest = 50 - b.phase * 8; go(b, 'drift'); }
    }
  }
};
})();
