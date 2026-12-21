/* B-Master TankMan - bossart.js
   Pictures for the bosses of areas 2 to 8 (drawn by code, like everything else) and the routines that
   put their parts on screen. Loaded after render.js and before the atlas is built. */
(function () {
'use strict';
var BM = window.BM, c = BM.pc, B = BM.bossPix, SPR = BM.SPR, K = c('0'), W = c('5'), RO = c('c'), DRAW = BM.BOSSDRAW;
function spikes(p, cx, cy, r, n, col, off, sz) { for (var i = 0; i < n; i++) { var a = i / n * 6.283 + (off || 0); p.rect(Math.round(cx + Math.cos(a) * r - 1), Math.round(cy + Math.sin(a) * r - 1), sz || 3, sz || 3, col); } }
function spr(G, b, name) { return (b.flash > 0 && !G.set.flash && SPR[name + 'w']) || SPR[name]; }
function put(ctx, s, x, y) { if (s) BM.blit(ctx, s, x - s.w / 2, y - s.h / 2); }
var HD = BM.HD || { on: false };
function ground(ctx, x, y, r) { if (HD.on) BM.shadow(ctx, x, y, r, r * 0.3, 0.75); }

/* ---- the Rust King: body (two walking frames), helmet, and the glowing head under it ---- */
[0, 1].forEach(function (f) {
  B('rk_body_' + f, 44, 50, function (p) {
    p.rect(9 + f * 2, 34, 10, 16, c('2')); p.rect(25 - f * 2, 34, 10, 16, c('2')); p.rect(8 + f * 2, 46, 12, 4, c('7')); p.rect(24 - f * 2, 46, 12, 4, c('7'));
    p.rect(8, 6, 28, 30, c('3')); p.rect(8, 6, 28, 3, c('4')); p.rect(8, 30, 28, 6, c('7')); p.rect(19, 10, 6, 18, c('2')); p.rect(20, 14, 4, 4, c('d'));
    p.ell(6, 10, 6, 7, c('7')); p.ell(38, 10, 6, 7, c('7')); p.ell(5, 8, 3, 3, c('8')); p.ell(37, 8, 3, 3, c('8'));
    p.rect(1, 14, 7, 20 - f * 3, c('2')); p.rect(36, 14, 7, 17 + f * 3, c('2')); p.rect(0, 32 - f * 3, 9, 6, c('3')); p.rect(35, 30 + f * 3, 9, 6, c('3'));
    for (var i = 0; i < 6; i++) p.set(10 + i * 5, 24 + (i % 2) * 3, c('a'));
  });
});
B('rk_helm', 24, 22, function (p) { p.ell(12, 12, 11, 10, c('3')); p.rect(1, 12, 22, 10, c('3')); p.ell(10, 8, 6, 3, c('4')); p.rect(4, 12, 16, 3, K); p.rect(6, 13, 4, 1, RO); p.rect(14, 13, 4, 1, RO); p.rect(11, 15, 2, 7, c('2')); p.rect(10, 0, 4, 5, c('b')); p.rect(0, 6, 3, 8, c('7')); p.rect(21, 6, 3, 8, c('7')); });
B('rk_core', 20, 20, function (p) { p.ell(10, 10, 9.5, 9.5, c('a')); p.ell(10, 10, 7, 7, RO); p.ell(10, 10, 4.5, 4.5, c('e')); p.ell(9, 9, 2, 2, W); p.line(3, 5, 8, 9, c('a')); p.line(16, 14, 12, 11, c('a')); });
DRAW.rustking = function (ctx, G, b, ox, oy) {
  var f = b.st === 'walk' ? (HD.on ? (b.tm >> 3) & 3 : (b.tm >> 4) & 1) : 0, lift = b.st === 'stompW' ? -Math.min(8, b.stT / 3) : 0, x = b.x - ox, y = b.y - oy; ground(ctx, x, y + 33, 26);
  if (HD.on) {   // he stands on the ground line and looks where he walks; the helmet sits on his neck
    var fr = b.face > 0 ? 'f' : '', fl = b.flash > 0 && !G.set.flash ? 'w' : '', sb = SPR['rk_body_' + f + fr + fl], hx = x + (fr ? 1 : -1) * sb.w * (f === 1 ? 0.12 : 0.13), hy = y + 32.5 + lift - sb.h + 9;
    BM.blit(ctx, sb, x - sb.w / 2, y + 32.5 + lift - sb.h); BM.glow(ctx, 'o', hx, hy, 18, 0.4);
    if (b.phase >= 3) { put(ctx, SPR['rk_core' + fl], hx, hy - 3 + Math.sin(b.tm / 9) * 0.6); BM.glow(ctx, 'o', hx, hy, 40, 0.75); }   // his helmet is gone: the fire inside stands free
    return;
  }
  put(ctx, spr(G, b, 'rk_body_' + f), x, y + 7 + lift);
  put(ctx, b.phase < 3 ? spr(G, b, 'rk_helm') : spr(G, b, 'rk_core'), x, y - 23 + lift + (b.phase === 3 ? ((b.tm >> 3) & 1) : 0));
};

/* ---- Slag Colossus: a molten torso standing in its pool ---- */
[0, 1].forEach(function (f) {
  B('slag_' + f, 56, 50, function (p) {
    p.ell(28, 34, 22, 16, c('v')); p.ell(28, 22, 15, 14, c('6')); p.ell(28, 12, 9, 8, c('v'));
    p.rect(22, 9, 4, 3, c('e')); p.rect(30, 9, 4, 3, c('e')); p.rect(24, 15, 8, 2, RO);
    p.line(14, 30, 24, 38, RO); p.line(24, 38, 20, 46, c('d')); p.line(34, 26, 42, 34, RO); p.line(28, 22, 28, 32, c('d')); p.line(40, 40, 46, 44, RO); p.set(28, 28, c('e')); p.set(18, 36, c('e'));
    var ay = f ? 4 : 18; p.ell(6, ay + 4, 6, 8, c('6')); p.ell(50, ay + 4, 6, 8, c('6')); p.ell(6, ay, 4, 4, RO); p.ell(50, ay, 4, 4, RO); p.line(10, ay + 10, 16, 26, c('6')); p.line(46, ay + 10, 40, 26, c('6'));
  }, 'w', RO);
});
DRAW.slag = function (ctx, G, b, ox, oy) { put(ctx, spr(G, b, 'slag_' + (b.st === 'throwW' || b.st === 'geyW' || b.st === 'floodW' ? 1 : 0)), b.x - ox, b.y - 2 - oy + ((b.tm >> 4) & 1)); };

/* ---- Glacier Wyrm: head and body segments ---- */
B('wyrm_head', 26, 26, function (p) { p.ell(13, 13, 12, 12, c('m')); p.ell(13, 12, 9, 9, c('n')); p.ell(11, 9, 4, 3, W); p.rect(6, 10, 4, 4, RO); p.rect(16, 10, 4, 4, RO); p.set(7, 11, c('e')); p.set(17, 11, c('e')); p.rect(8, 18, 10, 3, c('1')); p.set(9, 18, W); p.set(12, 18, W); p.set(15, 18, W); p.rect(2, 2, 3, 6, W); p.rect(21, 2, 3, 6, W); }, 'w');
B('wyrm_seg', 18, 18, function (p) { p.ell(9, 9, 8.5, 8.5, c('m')); p.ell(9, 8, 6, 6, c('n')); p.rect(8, 2, 2, 14, W); p.ell(6, 6, 2, 1.5, W); }, 'w');
DRAW.wyrm = function (ctx, G, b, ox, oy) {
  if (b.st === 'dive' && (b.stT >= 20 || ((b.stT & 2) && !G.set.flash))) return; // sinks away by flicker
  if (HD.on && SPR.wyrm_seg_0) {
    var la = (b.look === undefined ? 4 : b.look) * 0.3927, pt = [{ x: b.x - Math.cos(la) * 9 - ox, y: b.y - Math.sin(la) * 9 - oy }].concat(b.parts.map(function (p) { return { x: p.x - ox, y: p.y - oy }; })); pt.forEach(function (p, pi) { BM.shadow(ctx, p.x + 2, p.y + 9, 15 - pi, 10 - pi * 0.7, 0.5); });
    BM.serpent(ctx, pt, 'wyrm_seg', b.flash > 0 && !G.set.flash, 1.06, 0.16, false);
  } else for (var i = b.parts.length - 1; i >= 0; i--) put(ctx, spr(G, b, 'wyrm_seg'), b.parts[i].x - ox, b.parts[i].y - oy);
  var hn = 'wyrm_head', nk = b.parts[0];
  if (HD.on && nk && SPR.wyrm_head_0) { if (Math.abs(b.x - nk.x) + Math.abs(b.y - nk.y) > 3) b.look = ((Math.round(Math.atan2(b.y - nk.y, b.x - nk.x) / 0.3927) % 16) + 16) % 16; hn = 'wyrm_head_' + (b.look === undefined ? 4 : b.look); }
  put(ctx, spr(G, b, hn), b.x - ox, b.y - oy);
};

/* ---- the Leviathan Eel: head (drawn facing left) and body ---- */
B('lev_head', 36, 26, function (p) { p.ell(20, 13, 15, 12, c('l')); p.ell(22, 9, 9, 5, c('m')); p.rect(0, 12, 16, 9, c('1')); p.rect(0, 12, 16, 2, c('l')); for (var i = 0; i < 5; i++) { p.rect(1 + i * 3, 14, 2, 3, W); p.rect(2 + i * 3, 19, 2, 2, W); } p.ell(14, 7, 3.5, 3.5, c('e')); p.rect(13, 6, 2, 3, K); p.rect(24, 16, 10, 2, c('e')); p.rect(28, 2, 5, 3, RO); }, 'fw');
B('lev_seg', 20, 18, function (p) { p.ell(10, 9, 9.5, 8.5, c('l')); p.ell(10, 6, 7, 3.5, c('m')); p.rect(3, 11, 14, 2, c('e')); p.rect(8, 0, 4, 2, RO); }, 'w');
DRAW.leviathan = function (ctx, G, b, ox, oy) {
  var a = G.arena, i;
  if (b.v.pulse) { ctx.fillStyle = b.v.pulse === 2 ? '#E4E594' : '#EA9E22'; var pzs = b.v.pulse === 2 ? 4 : 8; for (var pzy = a.y0 + 112 + (pzs === 8 && ((b.stT >> 3) & 1) && !G.set.flash ? 4 : 0); pzy < a.y0 + 192; pzy += pzs) ctx.fillRect(a.x0 + 16 - ox, pzy - oy, 352, 1); }
  if (HD.on && SPR.lev_seg_0) BM.serpent(ctx, [{ x: b.x + (b.face > 0 ? -7 : 7) - ox, y: b.y - oy }].concat(b.parts.map(function (p) { return { x: p.x - ox, y: p.y - oy }; })), 'lev_seg', b.flash > 0 && !G.set.flash, 1.32, 0.22, true);
  else for (i = b.parts.length - 1; i >= 0; i--) put(ctx, spr(G, b, 'lev_seg'), b.parts[i].x - ox, b.parts[i].y - oy);
  put(ctx, spr(G, b, 'lev_head' + (b.face > 0 ? 'f' : '')) || SPR.lev_head, b.x - ox, b.y - oy);
};

/* ---- Foreman Gearhead ---- */
[0, 1].forEach(function (f) {
  B('gear_' + f, 54, 50, function (p) {
    p.rect(10, 20, 34, 26, c('3')); p.rect(10, 20, 34, 3, c('4')); p.rect(10, 42, 34, 4, c('2')); for (var x = 12; x < 42; x += 4) p.rect(x, 36, 2, 4, (x >> 2) % 2 ? c('d') : K);
    p.rect(16, 25, 22, 8, K); p.rect(18, 27, 4, 4, c('b')); p.rect(25, 27, 4, 4, c('e')); p.rect(32, 27, 4, 4, c('g'));
    p.ell(27, 11, 10, 10, c('4')); p.ell(27, 11, 6, 6, c('3')); p.rect(22, 9, 4, 3, RO); p.rect(29, 9, 4, 3, RO); spikes(p, 27, 11, 11.5, 8, c('4'), f * 0.39, 4);
    p.rect(1, 22, 9, 6, c('2')); p.rect(44, 22, 9, 6, c('2')); p.rect(0, 26, 6, 14 + f * 2, c('3')); p.rect(48, 26, 6, 16 - f * 2, c('3')); p.rect(46, 40 - f * 2, 8, 3, W);
    p.rect(14, 46, 8, 4, c('2')); p.rect(32, 46, 8, 4, c('2'));
  });
});
DRAW.gearhead = function (ctx, G, b, ox, oy) { ground(ctx, b.x - ox, b.y + 30 - oy, 30); put(ctx, spr(G, b, 'gear_' + (HD.on ? (b.st === 'idle' ? 0 : 1) : (b.tm >> 3) & 1)), b.x - ox, b.y - oy + (HD.on ? Math.sin(b.tm / 9) * 0.6 : 0)); };

/* ---- the Hive Queen on her throne ---- */
[0, 1].forEach(function (f) {
  B('queen_' + f, 64, 52, function (p) {
    p.rect(8, 40, 48, 12, c('7')); for (var x = 10; x < 54; x += 8) { p.rect(x, 42, 6, 4, c('d')); p.rect(x + 4, 47, 6, 4, c('d')); }
    p.ell(14, 14 + f * 4, 13, 8, BM.withA(c('n'), 170)); p.ell(50, 14 + f * 4, 13, 8, BM.withA(c('n'), 170)); p.ell(12, 26 - f * 2, 10, 6, BM.withA(c('n'), 140)); p.ell(52, 26 - f * 2, 10, 6, BM.withA(c('n'), 140));
    p.ell(32, 32, 14, 13, c('e')); for (var y = 24; y < 44; y += 5) p.rect(19, y, 26, 2, K); p.rect(31, 44, 2, 5, RO);
    p.ell(32, 18, 9, 8, c('d')); p.ell(32, 9, 7, 6, c('e')); p.rect(27, 7, 4, 4, K); p.rect(34, 7, 4, 4, K); p.set(28, 8, RO); p.set(35, 8, RO);
    p.rect(26, 0, 13, 3, c('d')); p.rect(26, 0, 2, 2, c('b')); p.rect(31, 0, 3, 1, c('b')); p.rect(37, 0, 2, 2, c('b')); p.line(24, 12, 16, 6, K); p.line(40, 12, 48, 6, K);
  });
});
DRAW.queen = function (ctx, G, b, ox, oy) { ground(ctx, b.x - ox, b.y + 30 - oy, 30); put(ctx, spr(G, b, 'queen_' + (HD.on ? (b.tm >> 1) & 3 : (b.tm >> 2) & 1)), b.x - ox, b.y - oy); };
})();
