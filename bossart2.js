/* B-Master TankMan - bossart2.js
   Pictures and draw routines for the Core's bosses: the Bloom Heart and its vines, OVERGROWTH's walker and its core. */
(function () {
'use strict';
var BM = window.BM, c = BM.pc, B = BM.bossPix, SPR = BM.SPR, K = c('0'), W = c('5'), RO = c('c'), DRAW = BM.BOSSDRAW;
function spr(G, on, name) { return (on && !G.set.flash && SPR[name + 'w']) || SPR[name]; }
var HD = BM.HD || { on: false };
function put(ctx, s, x, y) { if (s) BM.blit(ctx, s, x - s.w / 2, y - s.h / 2); }

/* ---- the Bloom Heart: shut (armoured petals) and open (the red core showing), plus a vine head ---- */
[0, 1].forEach(function (f) {
  B('heart_shut_' + f, 46, 46, function (p) {
    p.ell(23, 23, 20 + f, 20 + f, c('f')); p.ell(23, 23, 16, 16, c('g')); for (var i = 0; i < 8; i++) { var a = i * 0.785; p.line(23, 23, 23 + Math.cos(a) * 20, 23 + Math.sin(a) * 20, c('f')); }
    p.ell(23, 23, 7, 7, c('t')); p.ell(21, 21, 3, 2, c('h')); for (i = 0; i < 6; i++) p.set(10 + i * 5, 12 + (i % 3) * 9, c('h'));
  });
  B('heart_open_' + f, 46, 46, function (p) {
    p.ell(23, 23, 21, 21, c('f')); for (var i = 0; i < 8; i++) { var a = i * 0.785 + 0.39; p.ell(23 + Math.cos(a) * 15, 23 + Math.sin(a) * 15, 6, 6, c('g')); }
    p.ell(23, 23, 11 + f, 11 + f, c('a')); p.ell(23, 23, 8 + f, 8 + f, c('b')); p.ell(23, 23, 4, 4, RO); p.ell(21, 21, 2, 2, c('e')); p.line(14, 23, 18, 23, c('a')); p.line(28, 23, 32, 23, c('a'));
  });
});
B('vine', 22, 22, function (p) { p.ell(11, 11, 9, 9, c('f')); p.ell(11, 10, 6, 6, c('g')); p.ell(9, 8, 2.5, 2, c('h')); p.rect(10, 0, 2, 4, RO); p.rect(10, 18, 2, 4, RO); p.rect(0, 10, 4, 2, RO); p.rect(18, 10, 4, 2, RO); p.rect(9, 10, 4, 3, c('a')); });
DRAW.heart = function (ctx, G, b, ox, oy) {
  var i, v, left = 0, f = (b.tm >> 4) & 1, k;
  for (i = 0; i < b.parts.length; i++) {
    v = b.parts[i]; if (v.dead) continue; left++;
    if (HD.on) { var ax = b.x, ay = b.y, L = 26; for (k = 1; k < L; k++) { var q = k / L, wx = ax + (v.x - ax) * q + Math.sin(b.tm / 14 + k * 0.45) * 5 * Math.sin(q * 3.14) - ox, wy = ay + (v.y - ay) * q + Math.cos(b.tm / 17 + k * 0.4) * 4 * Math.sin(q * 3.14) - oy; put(ctx, SPR.vine_link, wx, wy); } }
    else { ctx.fillStyle = '#4F4F4F'; for (k = 1; k < 8; k++) ctx.fillRect(Math.round(b.x + (v.x - b.x) * k / 8 - 2 - ox + Math.sin(b.tm / 14 + k) * 2), Math.round(b.y + (v.y - b.y) * k / 8 - 2 - oy), 4, 4); }
  }
  put(ctx, spr(G, b.flash > 0, (left ? 'heart_shut_' : 'heart_open_') + f), b.x - ox, b.y - oy);
  for (i = 0; i < b.parts.length; i++) { v = b.parts[i]; if (!v.dead) put(ctx, spr(G, v.flash > 0, 'vine'), v.x - ox, v.y - oy + (v.t > 150 ? -3 : 0)); }
};

/* ---- OVERGROWTH form 1: a walker with Murk's dome, a gun arm and vines growing through it (drawn facing left) ---- */
[0, 1].forEach(function (f) {
  B('ovr_' + f, 60, 66, function (p) {
    p.rect(12 + f * 3, 40, 8, 20, c('2')); p.rect(8 + f * 3, 58, 16, 6, c('3')); p.rect(38 - f * 3, 40, 8, 20, c('2')); p.rect(34 - f * 3, 58, 16, 6, c('3'));
    p.rect(6, 16, 46, 26, c('4')); p.rect(6, 16, 46, 3, W); p.rect(6, 38, 46, 4, c('3')); p.rect(48, 20, 8, 14, c('3'));
    p.ell(22, 14, 12, 11, c('j')); p.ell(18, 10, 5, 3, c('k')); p.ell(23, 15, 4, 4, c('9')); p.rect(21, 13, 5, 2, K); p.rect(20, 19, 7, 5, c('o'));
    p.rect(0, 28, 14, 6, c('2')); p.rect(0, 29, 5, 4, RO); p.rect(40, 6, 14, 12, c('2')); p.rect(42, 8, 4, 4, RO); p.rect(48, 8, 4, 4, RO);
    p.line(10, 42, 4, 54, c('g')); p.line(30, 20, 44, 40, c('g')); p.line(44, 40, 54, 36, c('g')); p.ell(44, 40, 3, 3, c('h')); p.ell(8, 22, 3, 3, c('h')); p.rect(26, 26, 10, 8, K); p.rect(28, 28, 6, 4, c('h'));
  }, 'fw');
});
DRAW.over1 = function (ctx, G, b, ox, oy) {
  var f = b.st === 'walk' ? (HD.on ? (b.tm >> 3) & 3 : (b.tm >> 4) & 1) : 0, lift = b.st === 'stompW' ? -Math.min(8, b.stT / 3) : 0, n = 'ovr_' + f + (b.face > 0 ? 'f' : '');
  var s = (b.flash > 0 && !G.set.flash && SPR[n + 'w']) || SPR[n];
  if (HD.on) { var sink = BM.TFLAG[BM.tileAt(G.R, Math.floor(b.x / 16), Math.floor((b.y + 36) / 16))] & BM.F.MAGMA ? 8 : 0; if (!sink) BM.shadow(ctx, b.x - ox, b.y + 32 - oy, 30, 5, 0.7); BM.blit(ctx, s, b.x - s.w / 2 - ox, b.y + 32.5 + sink + lift - s.h - oy); BM.glow(ctx, 'g', b.x + (b.face > 0 ? 1 : -1) * 10 - ox, b.y - 24 - oy, 24, 0.45); return; }
  put(ctx, s, b.x - ox, b.y + lift - oy);
};

/* ---- OVERGROWTH form 2: the core on spider legs ---- */
[0, 1].forEach(function (f) {
  B('core_' + f, 46, 40, function (p) {
    for (var s = -1; s <= 1; s += 2) for (var i = 0; i < 3; i++) { var x0 = 23 + s * 10, y0 = 14 + i * 6, x1 = 23 + s * (20 + (i === 1 ? 2 : 0)), y1 = y0 - 6 + ((i + f) % 2) * 3; p.line(x0, y0, x1, y1, c('3')); p.line(x1, y1, x1 + s * 2, y1 + 14, c('4')); }
    p.ell(23, 20, 13, 12, c('3')); p.ell(23, 19, 10, 9, c('2')); p.ell(23, 20, 7, 7, c('f')); p.ell(23, 20, 5, 5, c('g')); p.ell(23, 20, 2.5 + f, 2.5 + f, c('e')); p.rect(14, 10, 4, 2, RO); p.rect(28, 10, 4, 2, RO); p.line(12, 26, 18, 30, c('g')); p.line(34, 26, 28, 30, c('g'));
  });
});
DRAW.over2 = function (ctx, G, b, ox, oy) { put(ctx, spr(G, b.flash > 0, 'core_' + ((b.tm >> 3) & 1)), b.x - ox, b.y - oy); };
})();
