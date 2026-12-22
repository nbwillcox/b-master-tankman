/* B-Master TankMan - bosses2.js
   Bosses of areas 2 to 7: the Rust King and the Leviathan Eel (fought in the tank, side view),
   Slag Colossus, Glacier Wyrm, Foreman Gearhead and the Hive Queen (fought on foot, overhead).
   Same rules as bosses.js: a wind-up state with floor marks comes before every attack. */
(function () {
'use strict';
var BM = window.BM, BK = BM.BK, DT = BM.DT, AI = BM.BOSSAI, H = BM.bossHelpers;
var go = H.go, mark = H.mark, ring = H.ring, hurtNear = H.hurtNear, roomBox = H.roomBox, pcx = H.pcx, pcy = H.pcy, bodyHit = H.bodyHit, damage = H.damage;
var sfx = function (n) { BM.sfx(n); };
function aimed(G, k, x, y, sp, dmg, spread, r) { var s = BM.aimShot(G, k, x, y, sp, dmg, 240, spread || 0); if (s) s.r = r || 3; return s; }
/* tiles of the boss room (overhead): fn(index, column in room, row in room) */
function roomTiles(G, fn) { var D = G.D, rm = D.rooms[G.dRoom]; for (var y = 0; y < 13; y++) for (var x = 0; x < 24; x++) fn((rm.y * 13 + y) * D.cols + rm.x * 24 + x, x, y); }
function clearFloor(G, kinds) { roomTiles(G, function (i) { if (kinds.indexOf(G.D.t[i]) >= 0) G.D.t[i] = DT.FLOOR; }); }
/* a few floor spots: the first under the pilot, the rest scattered */
function spots(G, n, pad) { var r = roomBox(G), out = [{ x: pcx(G), y: pcy(G) }]; for (var i = 1; i < n; i++) out.push({ x: r.x0 + pad + G.rand() * (r.x1 - r.x0 - pad * 2), y: r.y0 + pad + G.rand() * (r.y1 - r.y0 - pad * 2) }); return out; }

/* ---------- 2. The Rust King (tank). Phase 3: the helmet is gone and only the glowing head takes real damage. ---------- */
AI.rustking = {
  init: function (G, b) { b.y -= b.h / 2; b.st = 'walk'; b.v.rest = 40; b.v.n = 0; b.face = -1; },
  onPhase: function (G, b) { if (b.phase === 3) BM.note(G, 'His helmet is off: hit the head'); },
  hit: function (G, b, s) { if (!bodyHit(b, s.x, s.y, s.r)) return -1; if (b.phase < 3) return 1; return s.y < b.y - b.h / 2 + 22 ? 2 : 0; },
  blast: function (G, b, x, y, r, dmg) { var dx = Math.max(Math.abs(x - b.x) - b.w / 2, 0), dy = Math.max(Math.abs(y - b.y) - b.h / 2, 0); if (dx * dx + dy * dy < r * r) damage(G, b, dmg * (b.phase < 3 ? 1 : y < b.y - 8 ? 1.5 : 0.25), true); },
  step: function (G, b) {
    var px = pcx(G), R = roomBox(G), fy = G.arena.y0 + 192, s, k;
    if (b.st !== 'stomp' && b.st !== 'mace') b.face = px > b.x ? 1 : -1;
    switch (b.st) {
      case 'walk':
        b.x += b.face * (0.3 + b.phase * 0.1); b.x = Math.max(R.x0 + 24, Math.min(R.x1 - 24, b.x));
        if (b.stT > 96 - b.phase * 16) go(b, (b.v.n++ % 2) ? 'maceW' : 'stompW');
        break;
      case 'stompW': if (b.stT === 1) { mark(b, R.x0, fy - 8, 0, 30, R.x1 - R.x0, 8); sfx('warn'); } if (b.stT > 30) go(b, 'stomp'); break;
      case 'stomp':
        if (b.stT === 1 || (b.phase >= 2 && b.stT === 22)) { sfx('stomp'); BM.shake(G, 4); for (k = -1; k <= 1; k += 2) { s = BM.shoot(G, BK.EBIG, b.x + k * 22, fy - 6, k * 2.2, 0, 1, 2, 170); if (s) s.r = 4; } }
        if (b.stT > (b.phase >= 2 ? 44 : 22)) { b.v.rest = 40; go(b, 'rest'); } break;
      case 'maceW': if (b.stT === 1) { b.v.tx = px; b.v.ty = pcy(G); mark(b, px, b.v.ty, 20, 34); sfx('warn'); } if (b.stT > 34) go(b, 'mace'); break;
      case 'mace':
        if (b.stT === 1 || (b.phase === 3 && b.stT === 14)) { // a lobbed iron ball that lands on the marked spot
          var x0 = b.x + b.face * 18, y0 = b.y - 20, T = 50, g = 0.12, tx = b.v.tx + (b.stT > 1 ? b.face * 40 : 0);
          s = BM.shoot(G, BK.EROCK, x0, y0, (tx - x0) / T, (b.v.ty - y0) / T - 0.5 * g * T, 1, 2, 120); if (s) { s.g = g; s.boom = 16; s.r = 5; } sfx('eshot');
        }
        if (b.stT > 32) { b.v.rest = 36; go(b, 'rest'); } break;
      default: if (b.stT > b.v.rest) go(b, 'walk');
    }
  }
};

/* ---------- 3. Slag Colossus (overhead). Stands in a lava pool; phase 3 floods the edges of the room. ---------- */
AI.slag = {
  init: function (G, b) { roomTiles(G, function (i, x, y) { if (x >= 9 && x <= 14 && y >= 4 && y <= 8 && G.D.t[i] === DT.FLOOR) G.D.t[i] = DT.LAVA; }); b.st = 'idle'; b.v.rest = 60; b.v.n = 0; b.v.ring = 0; b.v.spots = []; },
  onDeath: function (G) { clearFloor(G, [DT.LAVA]); },
  step: function (G, b) {
    var i, r, rm;
    switch (b.st) {
      case 'idle':
        if (b.stT > b.v.rest) { var opts = b.phase === 3 && b.v.ring < 2 ? ['geyW', 'throwW', 'floodW'] : ['geyW', 'throwW']; go(b, opts[b.v.n++ % opts.length]); }
        break;
      case 'geyW':
        if (b.stT === 1) { b.v.spots = spots(G, 2 + b.phase, 16); for (i = 0; i < b.v.spots.length; i++) mark(b, b.v.spots[i].x, b.v.spots[i].y, 17, 36); sfx('warn'); }
        if (b.stT > 36) go(b, 'gey'); break;
      case 'gey':
        if (b.stT === 1) { sfx('roar'); for (i = 0; i < b.v.spots.length; i++) { BM.boom(G, b.v.spots[i].x, b.v.spots[i].y, true); hurtNear(G, b.v.spots[i].x, b.v.spots[i].y, 17, 2); } }
        if (b.stT > 12) { b.v.rest = 52 - b.phase * 8; go(b, 'idle'); } break;
      case 'throwW': if (b.stT === 1) sfx('warn'); if (b.stT > 24) go(b, 'throw'); break;
      case 'throw':
        if (b.stT === 1) for (i = 0; i < b.phase; i++) aimed(G, BK.EROCK, b.x, b.y - 10, 1.8, 2, (i - (b.phase - 1) / 2) * 0.4, 4);
        if (b.stT > 10) { b.v.rest = 46; go(b, 'idle'); } break;
      case 'floodW':
        if (b.stT === 1) { r = roomBox(G); rm = G.D.rooms[G.dRoom]; var k = b.v.ring * 16, x0 = rm.ox + 16 + k, y0 = rm.oy + 16 + k, w = 352 - k * 2, h = 176 - k * 2; mark(b, x0, y0, 0, 46, w, 16); mark(b, x0, y0 + h - 16, 0, 46, w, 16); mark(b, x0, y0, 0, 46, 16, h); mark(b, x0 + w - 16, y0, 0, 46, 16, h); sfx('warn'); }
        if (b.stT > 46) go(b, 'flood'); break;
      default: // flood: the marked ring of floor turns to lava for the rest of the fight
        if (b.stT === 1) { var q = b.v.ring; roomTiles(G, function (ti, x, y) { if ((x === 1 + q || x === 22 - q || y === 1 + q || y === 11 - q) && x > q && x < 23 - q && y > q && y < 12 - q && G.D.t[ti] === DT.FLOOR) G.D.t[ti] = DT.LAVA; }); b.v.ring++; sfx('roar'); BM.shake(G, 3); }
        if (b.stT > 10) { b.v.rest = 60; go(b, 'idle'); }
    }
  }
};

/* ---------- 4. Glacier Wyrm (overhead). Only the head can be hurt; the body blocks shots. ---------- */
function trail(b, n, gap) { var h = b.v.hist, out = b.parts; out.length = 0; for (var i = 1; i <= n; i++) { var k = h.length - 1 - i * gap; if (k < 0) break; out.push(h[k]); } }
AI.wyrm = {
  init: function (G, b) { b.v.hist = []; b.v.t = 0; b.st = 'travel'; b.v.again = false; BM.note(G, 'Only the head can be hurt'); },
  hit: function (G, b, s) { if (b.hidden) return -1; if (bodyHit(b, s.x, s.y, s.r)) return 1; for (var i = 0; i < b.parts.length; i++) { var dx = s.x - b.parts[i].x, dy = s.y - b.parts[i].y; if (dx * dx + dy * dy < 100) return 0; } return -1; },
  blast: function (G, b, x, y, r, dmg) { var dx = x - b.x, dy = y - b.y; if (!b.hidden && dx * dx + dy * dy < (r + 10) * (r + 10)) damage(G, b, dmg, true); },
  step: function (G, b) {
    var r = roomBox(G), cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, sp = 1.1 + b.phase * 0.2, i, p;
    switch (b.st) {
      case 'travel':
        b.v.t += 0.018 * sp; var tx = cx + Math.cos(b.v.t) * 150, ty = cy + Math.sin(b.v.t * 2) * 62, dx = tx - b.x, dy = ty - b.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
        b.x += dx / l * Math.min(sp, l); b.y += dy / l * Math.min(sp, l); b.dir = Math.atan2(dy, dx);
        if (b.phase >= 2 && b.tm % 50 === 0 && b.parts.length > 3) aimed(G, BK.EICE, b.parts[3].x, b.parts[3].y, 1.4, 1);
        if (b.stT > 380 - b.phase * 50) go(b, 'dive');
        break;
      case 'dive': if (b.stT === 20) { b.hidden = true; b.v.hist.length = 0; b.parts.length = 0; } if (b.stT > 50) go(b, 'emergeW'); break;
      case 'emergeW':
        if (b.stT === 1) { b.v.tx = Math.max(r.x0 + 20, Math.min(r.x1 - 20, pcx(G))); b.v.ty = Math.max(r.y0 + 20, Math.min(r.y1 - 20, pcy(G))); mark(b, b.v.tx, b.v.ty, 22, 38); sfx('warn'); }
        if (b.stT > 38) go(b, 'emerge'); break;
      default: // emerge: burst out of the floor with a ring of ice, then lie there dazed for a moment: the time to hit the head
        if (b.stT === 1) { b.x = b.v.tx; b.y = b.v.ty; b.hidden = false; b.v.hist.length = 0; ring(G, b.x, b.y, 8 + b.phase * 2, 1.6, BK.EICE, b.tm * 0.2); hurtNear(G, b.x, b.y, 22, 2); BM.shake(G, 4); sfx('stomp'); b.v.t = Math.atan2((b.y - cy) / 62, (b.x - cx) / 150); }
        if (b.stT > 88 - b.phase * 14) { if (b.phase === 3 && (b.v.again = !b.v.again)) go(b, 'dive'); else go(b, 'travel'); }
    }
    if (!b.hidden) { b.v.hist.push({ x: b.x, y: b.y }); if (b.v.hist.length > 90) b.v.hist.shift(); trail(b, 7, 9); p = BM.player(G); for (i = 0; i < b.parts.length; i++) { var ex = p.x + 4 - b.parts[i].x, ey = p.y + 4 - b.parts[i].y; if (ex * ex + ey * ey < 110) { BM.hurtPlayer(G, 1, b.parts[i].x, b.parts[i].y); break; } } }
  }
};

/* ---------- 5. The Leviathan Eel (tank, under water). Its pulse electrifies all the water: get onto an island. ---------- */
AI.leviathan = {
  init: function (G, b) { b.y -= 44; b.w = 30; b.h = 22; b.v.hist = []; b.st = 'swim'; b.face = -1; b.v.n = 0; b.v.pulse = 0; b.v.mid = b.y; BM.note(G, 'When the water glows, get onto an island'); },
  hit: function (G, b, s) { if (bodyHit(b, s.x, s.y, s.r)) return 1; for (var i = 0; i < b.parts.length; i++) { var dx = s.x - b.parts[i].x, dy = s.y - b.parts[i].y; if (dx * dx + dy * dy < 121) return 0.5; } return -1; },
  step: function (G, b) {
    var a = G.arena, x0 = a.x0 + 34, x1 = a.x0 + 350, wy0 = a.y0 + 124, wy1 = a.y0 + 180, sp = 1 + b.phase * 0.3, t = G.tank, i;
    switch (b.st) {
      case 'swim':
        b.x += b.face * sp; b.y = b.v.mid + Math.sin(b.tm / 40) * 24; if (b.x < x0) b.face = 1; else if (b.x > x1) b.face = -1;
        if (b.stT > 160 - b.phase * 25) go(b, ['chargeW', 'spit', 'pulseW'][b.v.n++ % 3]);
        break;
      case 'chargeW':
        if (b.stT === 1) { b.v.cy = Math.max(wy0, Math.min(wy1, t.y + 8)); b.face = t.x + 14 > b.x ? 1 : -1; mark(b, a.x0 + 16, b.v.cy - 13, 0, 36, 352, 26); sfx('warn'); }
        b.y += (b.v.cy - b.y) * 0.15; if (b.stT > 36) go(b, 'charge'); break;
      case 'charge':
        if (b.stT === 1) sfx('roar'); b.x += b.face * 4.4;
        if (b.x < x0 || b.x > x1) { b.x = Math.max(x0, Math.min(x1, b.x)); b.face = -b.face; BM.shake(G, 3); b.v.mid = Math.max(wy0, Math.min(wy1, b.y)); go(b, 'rest'); }
        break;
      case 'spit':
        if (b.stT === 10 || (b.phase >= 2 && b.stT === 26) || (b.phase === 3 && b.stT === 42)) { var s = aimed(G, BK.EBIG, b.x + b.face * 14, b.y, 1.3, 1, 0, 4); if (s) sfx('eshot'); }
        if (b.stT > 56) go(b, 'swim'); break;
      case 'pulseW': // a long, loud warning: the islands above the water line are the only safe ground
        b.v.pulse = 1; if (b.stT % 20 === 1) sfx('warn'); b.x += b.face * sp * 0.5; if (b.x < x0) b.face = 1; else if (b.x > x1) b.face = -1;
        if (b.stT > 120 - b.phase * 10) go(b, 'pulse'); break;
      case 'pulse':
        b.v.pulse = 2; if (b.stT === 1) { sfx('zap'); BM.shake(G, 3); }
        if (BM.player(G).inv <= 0 && (G.mode === 0 ? t.liquid : G.pilot.swim)) BM.hurtPlayer(G, 2, b.x, b.y);
        if (b.stT > 34) { b.v.pulse = 0; go(b, 'swim'); } break;
      default: if (b.stT > 34) go(b, 'swim');
    }
    b.v.hist.push({ x: b.x, y: b.y }); if (b.v.hist.length > 70) b.v.hist.shift(); trail(b, 6, 8);
    var p = BM.player(G); for (i = 0; i < b.parts.length; i++) { var ex = p.x + p.w / 2 - b.parts[i].x, ey = p.y + p.h / 2 - b.parts[i].y; if (Math.abs(ex) < 10 + p.w / 2 && Math.abs(ey) < 9 + p.h / 2) { BM.hurtPlayer(G, 2, b.parts[i].x, b.parts[i].y); break; } }
  }
};

/* ---------- 6. Foreman Gearhead (overhead). Belts across the floor change direction; presses fall on marked squares. ---------- */
AI.gearhead = {
  init: function (G, b) { b.y -= 44; roomTiles(G, function (i, x, y) { if (y >= 7 && y <= 10 && x >= 1 && x <= 22 && G.D.t[i] === DT.FLOOR) G.D.t[i] = y % 2 ? DT.CONV_L : DT.CONV_R; }); b.st = 'idle'; b.v.rest = 50; b.v.n = 0; b.v.spots = []; },
  onDeath: function (G) { clearFloor(G, [DT.CONV_L, DT.CONV_R]); },
  step: function (G, b) {
    var i, rm = G.D.rooms[G.dRoom];
    switch (b.st) {
      case 'idle': if (b.stT > b.v.rest) go(b, ['wrenchW', 'pressW', 'flipW'][b.v.n++ % 3]); break;
      case 'wrenchW': if (b.stT === 1) sfx('warn'); if (b.stT > 24) go(b, 'wrench'); break;
      case 'wrench':
        if (b.stT === 1) { var n = b.phase * 2 - 1; for (i = 0; i < n; i++) aimed(G, BK.EWRENCH, b.x, b.y + 10, 2, 1, (i - (n - 1) / 2) * 0.3, 4); sfx('eshot'); }
        if (b.stT > 10) { b.v.rest = 44 - b.phase * 6; go(b, 'idle'); } break;
      case 'pressW':
        if (b.stT === 1) { b.v.spots = spots(G, 2 + b.phase, 20); for (i = 0; i < b.v.spots.length; i++) mark(b, b.v.spots[i].x - 17, b.v.spots[i].y - 17, 0, 38, 34, 34); sfx('warn'); }
        if (b.stT > 38) go(b, 'press'); break;
      case 'press':
        if (b.stT === 1) { sfx('stomp'); BM.shake(G, 4); var px = pcx(G), py = pcy(G); for (i = 0; i < b.v.spots.length; i++) { var s = b.v.spots[i]; BM.fxAdd(G, 5, s.x, s.y, 0, 0, 16); if (Math.abs(px - s.x) < 17 && Math.abs(py - s.y) < 17) BM.hurtPlayer(G, 2, s.x, s.y); } }
        if (b.stT > 12) { b.v.rest = 40; go(b, 'idle'); } break;
      case 'flipW': if (b.stT === 1) { mark(b, rm.ox + 16, rm.oy + 112, 0, 40, 352, 64); sfx('warn'); } if (b.stT > 40) go(b, 'flip'); break;
      default:
        if (b.stT === 1) { roomTiles(G, function (ti) { var v = G.D.t[ti]; if (v === DT.CONV_L) G.D.t[ti] = DT.CONV_R; else if (v === DT.CONV_R) G.D.t[ti] = DT.CONV_L; }); sfx('lever'); }
        if (b.stT > 8) { b.v.rest = 30; go(b, 'idle'); }
    }
  }
};

/* ---------- 7. The Hive Queen (overhead). Wasps first, then her: honey slows, the stinger sweeps the room. ---------- */
AI.queen = {
  init: function (G, b) { b.y -= 40; b.st = 'idle'; b.v.rest = 50; b.v.n = 0; b.v.spots = []; b.v.dir = 1; },
  onDeath: function (G) { clearFloor(G, [DT.HONEY]); },
  step: function (G, b) {
    var i, rm = G.D.rooms[G.dRoom];
    switch (b.st) {
      case 'idle': if (b.stT > b.v.rest) { var o = b.phase === 3 ? ['summon', 'honeyW', 'sweepW', 'ringW'] : ['summon', 'honeyW', 'sweepW']; go(b, o[b.v.n++ % o.length]); } break;
      case 'summon':
        if (b.stT === 1 && BM.countEnemies(G, 'owasp') < 3 + b.phase) { for (i = 0; i < (b.phase >= 2 ? 3 : 2); i++) BM.spawnEnemy(G, 'owasp', b.x + (i - 1) * 40, b.y + 34, null); sfx('roar'); }
        if (b.stT > 20) { b.v.rest = 60 - b.phase * 8; go(b, 'idle'); } break;
      case 'honeyW':
        if (b.stT === 1) { b.v.spots = spots(G, 2 + b.phase, 24); for (i = 0; i < b.v.spots.length; i++) mark(b, b.v.spots[i].x, b.v.spots[i].y, 18, 34); sfx('warn'); }
        if (b.stT > 34) go(b, 'honey'); break;
      case 'honey':
        if (b.stT === 1) { var sp = b.v.spots; roomTiles(G, function (ti, x, y) { if (G.D.t[ti] !== DT.FLOOR) return; var cx = rm.ox + x * 16 + 8, cy = rm.oy + y * 16 + 8; for (var k = 0; k < sp.length; k++) { var dx = cx - sp[k].x, dy = cy - sp[k].y; if (dx * dx + dy * dy < 400) { G.D.t[ti] = DT.HONEY; break; } } }); sfx('splash'); }
        if (b.stT > 10) { b.v.rest = 40; go(b, 'idle'); } break;
      case 'sweepW': if (b.stT === 1) { b.v.dir = -b.v.dir; mark(b, b.v.dir > 0 ? rm.ox + 16 : rm.ox + 304, rm.oy + 90, 0, 32, 64, 100); sfx('warn'); } if (b.stT > 32) go(b, 'sweep'); break;
      case 'sweep': // stingers fan across the room from one side to the other
        if (b.stT % 5 === 0) { var a = 1.5708 + b.v.dir * (1.15 - b.stT / 60 * 2.3), s = BM.shoot(G, BK.ESTING, b.x, b.y + 16, Math.cos(a) * 2.3, Math.sin(a) * 2.3, 1, 1, 200); if (s) s.r = 3; if (b.stT % 15 === 0) sfx('eshot'); }
        if (b.stT > 60) { b.v.rest = 44 - b.phase * 6; go(b, 'idle'); } break;
      case 'ringW': if (b.stT === 1) { mark(b, b.x, b.y, 34, 30); sfx('warn'); } if (b.stT > 30) go(b, 'ring'); break;
      default: if (b.stT === 1) { ring(G, b.x, b.y + 10, 14, 1.5, BK.EORB, b.tm * 0.1); sfx('eshot'); } if (b.stT > 10) { b.v.rest = 40; go(b, 'idle'); }
    }
  }
};
})();
