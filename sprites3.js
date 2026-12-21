/* B-Master TankMan - sprites3.js
   Creatures, hazards and bosses, all drawn by code. Creatures are drawn facing left; the atlas adds
   mirrored, white (hit flash) and Bloom-green copies. Names: <sprite>_<frame>, then f / w / fw, and b_ in front for Bloom. */
(function () {
'use strict';
var BM = window.BM, Pix = BM.Pix, c = BM.pc, add = BM.addPix, K = c('0'), W = c('5'), RO = c('c');
/* every creature is drawn twice by the same code: small (its size in the game's units) and at double size, which is what is shown */
function hiDraw(w, h, fn, f, oc) { var hp = new BM.HiPix(w, h); fn(hp, f); var o = hp.p.outline(oc || K), q = new Pix(o.w + 2, o.h + 2); q.blit(o, 1, 1); return q; }
function E(name, w, h, frames, fn, flags, oc) { for (var f = 0; f < frames; f++) { var p = new Pix(w, h); fn(p, f); add(name + '_' + f, BM.rim(p).outline(oc || K), flags === undefined ? 'fwb' : flags, hiDraw(w, h, fn, f, oc)); } }
function spikes(p, cx, cy, r, n, col, off) { for (var i = 0; i < n; i++) { var a = i / n * 6.283 + (off || 0); p.rect(Math.round(cx + Math.cos(a) * r - 1), Math.round(cy + Math.sin(a) * r - 1), 2, 2, col); } }

/* ---------- area 1 ---------- */
E('crawler', 16, 10, 2, function (p, f) { p.ell(8.5, 5, 6.5, 4.5, c('f')); p.ell(8, 3.5, 4.5, 2.2, c('g')); p.set(6, 2, c('h')); p.ell(2.5, 6.5, 2.5, 2.5, c('t')); p.set(1, 6, W); p.set(0, 8, RO); for (var i = 0; i < 3; i++) p.rect(5 + i * 4 + (f && i % 2 ? 1 : 0), 8, 1, 2, c('6')); });
E('puffer', 14, 14, 2, function (p, f) { p.ell(7, 7, 5.5 + f, 5.5 + f, c('p')); p.ell(5, 5, 3, 2.5, c('q')); p.rect(3, 6, 2, 2, W); p.set(3, 7, K); p.rect(8, 6, 2, 2, W); p.set(8, 7, K); p.rect(5, 10, 3, 1, c('o')); if (f) spikes(p, 7, 7, 6.5, 8, c('q'), 0.4); });
E('bat', 14, 10, 2, function (p, f) { p.ell(7, 5, 2.5, 3.5, c('o')); p.set(5, 1, c('o')); p.set(8, 1, c('o')); p.set(6, 4, RO); p.set(8, 4, RO); for (var i = 0; i < 5; i++) { var y = f ? 5 + (i >> 1) : 4 - (i >> 1); p.rect(4 - i, y, 1, 3, c('p')); p.rect(9 + i, y, 1, 3, c('p')); } });
E('thornling', 14, 14, 2, function (p, f) { p.ell(7, 8, 6, 5.5, c('g')); p.ell(6, 6.5, 3, 2, c('h')); p.rect(5, 9, 4, 2 + f, c('a')); p.rect(5, 9, 4, 1, c('b')); p.rect(6, 0, 2, 3, RO); p.rect(0, 7, 2, 2, RO); p.rect(12, 7, 2, 2, RO); p.rect(6, 12, 2, 2, RO); p.set(4, 6, K); p.set(9, 6, K); p.set(2, 3, c('f')); p.set(11, 3, c('f')); });
E('mole', 12, 12, 2, function (p, f) { p.ell(6, 7, 5.5, 5, c('7')); p.ell(6, 5, 3.5, 2.5, c('8')); p.rect(5, 8, 2, 2, c('r')); p.set(3, 6, K); p.set(8, 6, K); p.rect(0, 9, 2, 1 + f, W); p.rect(10, 9, 2, 1 + f, W); });
E('mole_d', 12, 8, 2, function (p, f) { p.ell(6, 5, 5 + f * 0.5, 3, c('6')); p.ell(5, 4, 2, 1, c('7')); if (f) { p.set(3, 0, c('7')); p.set(8, 1, c('7')); } }, 'b');

/* ---------- area 2 ---------- */
E('knight', 16, 20, 2, function (p, f) { p.rect(5 + f, 15, 3, 5, c('2')); p.rect(9 - f, 15, 3, 5, c('2')); p.rect(4, 7, 9, 9, c('3')); p.rect(4, 7, 9, 2, c('4')); p.ell(8.5, 4, 4, 4, c('4')); p.rect(5, 4, 4, 1, K); p.rect(9, 0, 3, 2, c('b')); p.set(12, 1, c('b')); p.rect(0, 6, 4, 11, c('l')); p.rect(0, 6, 4, 1, c('m')); p.rect(1, 10, 2, 3, c('e')); });
E('gargoyle', 18, 14, 2, function (p, f) { p.ell(9, 8, 4, 5, c('2')); p.ell(5, 5, 3, 3, c('3')); p.set(3, 2, c('3')); p.set(6, 2, c('3')); p.set(4, 5, RO); if (f) for (var i = 0; i < 7; i++) p.rect(11 + i, 1 + (i >> 1), 1, 7 - (i >> 1), c('3')); else p.rect(11, 3, 5, 8, c('2')); p.rect(6, 12, 2, 2, c('4')); p.rect(10, 12, 2, 2, c('4')); });
E('barrel', 14, 14, 2, function (p, f) { p.ell(7, 7, 7, 7, c('7')); p.ell(7, 7, 5, 5, c('8')); p.rect(1, 4, 12, 1, c('6')); p.rect(1, 9, 12, 1, c('6')); p.set(f ? 4 : 9, 7, c('6')); p.rect(6, 6, 2, 2, RO); }, 'f', RO);
E('squire', 12, 12, 2, function (p, f) { p.ell(6, 6, 5, 5, c('4')); p.ell(5, 5, 2.5, 2, W); p.rect(5, 0, 2, 2, c('b')); p.rect(3, 7, 6, 1, K); p.rect(0, 5 + f, 3, 1, c('3')); p.rect(3, 10, 2, 2, c('2')); p.rect(7, 10, 2, 2, c('2')); });
E('axestatue', 14, 14, 1, function (p) { p.rect(2, 2, 10, 10, c('3')); p.rect(2, 2, 10, 2, c('4')); p.rect(4, 5, 2, 2, RO); p.rect(8, 5, 2, 2, RO); p.rect(5, 9, 4, 1, K); p.rect(1, 12, 12, 2, c('2')); }, '');
E('axeblade', 10, 10, 1, function (p) { p.ell(5, 5, 4.5, 4.5, c('4')); p.ell(5, 5, 2.5, 2.5, c('3')); p.rect(4, 0, 2, 10, W); p.rect(0, 4, 10, 2, W); }, '', RO);

/* ---------- area 3 ---------- */
E('hopper', 12, 12, 2, function (p, f) { p.ell(6, 7, 5.5, 4.5, c('b')); p.ell(6, 8.5, 3.5, 2, c('d')); p.rect(2, 3, 2, 2, c('e')); p.rect(8, 3, 2, 2, c('e')); p.set(2, 4, K); p.set(9, 4, K); p.rect(0, 10 - f, 2, 2, c('a')); p.rect(10, 10 - f, 2, 2, c('a')); });
E('wisp', 10, 10, 2, function (p, f) { p.ell(5, 6, 4, 4, RO); p.ell(5, 6.5, 2.5, 2.5, c('e')); p.rect(4 + f, 0, 2, 3, RO); p.set(3, 6, K); p.set(6, 6, K); });
E('golem', 18, 22, 2, function (p, f) { p.rect(3 + f, 16, 5, 6, c('2')); p.rect(10 - f, 16, 5, 6, c('2')); p.rect(2, 6, 14, 11, c('2')); p.rect(2, 6, 14, 2, c('3')); p.rect(5, 0, 8, 7, c('3')); p.rect(6, 3, 2, 2, RO); p.rect(10, 3, 2, 2, RO); p.line(4, 9, 8, 13, RO); p.set(11, 10, c('d')); p.rect(0, 7 + f, 3, 8, c('3')); p.rect(15, 7 - f, 3, 8, c('3')); });
E('imp', 12, 12, 2, function (p, f) { p.ell(6, 7, 5, 4.5, c('b')); p.rect(1, 1, 2, 3, c('a')); p.rect(9, 1, 2, 3, c('a')); p.rect(3, 6, 2, 2, c('e')); p.rect(7, 6, 2, 2, c('e')); p.rect(4, 9, 4, 1, K); p.set(11, 10 - f, c('a')); });
E('slug', 14, 12, 2, function (p, f) { p.ell(7, 7, 6.5, 4.5, c('6')); p.ell(6, 6, 3, 2, c('7')); p.set(4, 7, RO); p.set(9, 8, c('d')); p.set(7, 5, RO); p.set(1, 3 + f, RO); p.set(3, 2 + f, RO); p.set(2, 6, W); });

/* ---------- area 4 ---------- */
E('icesprite', 12, 12, 2, function (p, f) { for (var y = 0; y < 12; y++) { var w = y < 6 ? y + 1 : 12 - y; p.rect(6 - w, y, w * 2, 1, c('n')); if (w > 2) p.rect(6 - w + 2, y, w * 2 - 4, 1, W); } p.rect(0, 4 + f, 2, 3, c('m')); p.rect(10, 4 + f, 2, 3, c('m')); p.set(4, 5, c('l')); p.set(7, 5, c('l')); });
E('penguin', 12, 14, 2, function (p, f) { p.ell(6, 8, 5, 6, c('1')); p.ell(5, 9, 3, 4, W); p.rect(0, 5, 3, 2, c('d')); p.set(3, 4, W); p.rect(2 + f, 12, 3, 2, c('d')); p.rect(7 - f, 12, 3, 2, c('d')); });
E('snowroll', 14, 12, 2, function (p, f) { p.ell(7, 7, 6.5, 5, W); p.ell(8, 5, 3, 2, c('n')); p.ell(2.5, 7.5, 2.5, 2.5, c('2')); p.set(2, 7, c('k')); p.rect(4 + f, 10, 2, 2, c('3')); p.rect(9 - f, 10, 2, 2, c('3')); });
E('snowroll_r', 12, 12, 2, function (p, f) { p.ell(6, 6, 6, 6, W); if (f) { p.line(2, 6, 6, 2, c('n')); p.line(6, 10, 10, 6, c('n')); } else { p.line(2, 6, 6, 10, c('n')); p.line(6, 2, 10, 6, c('n')); } }, 'wb', RO);
E('mage', 12, 14, 2, function (p, f) { p.ell(6, 9, 5, 5, c('l')); p.rect(1, 9, 10, 5, c('l')); p.ell(6, 4, 4, 4, c('1')); p.rect(4, 4, 4, 2, c('k')); p.set(4, 4, K); p.set(7, 4, K); p.rect(11, 1, 1, 12, c('8')); p.set(11, f, c('e')); });
E('iceblock', 16, 16, 1, function (p) { p.rect(0, 0, 16, 16, c('n')); p.rect(0, 0, 16, 2, W); p.rect(0, 14, 16, 2, c('m')); p.rect(14, 0, 2, 16, c('m')); p.line(3, 12, 12, 3, W); p.line(6, 13, 13, 6, W); }, '');

/* ---------- area 5 ---------- */
E('jelly', 12, 14, 2, function (p, f) { p.ell(6, 5, 5.5, 5, c('r')); p.rect(0, 5, 12, 2, c('r')); p.ell(5, 3.5, 3, 2, c('s')); for (var i = 0; i < 4; i++) p.rect(1 + i * 3 + ((i + f) % 2), 7, 1, 6, c('s')); });
E('piranha', 14, 10, 2, function (p, f) { p.ell(8, 5, 6, 4.5, c('j')); p.ell(8, 6.5, 4.5, 2.5, c('b')); p.rect(0, 4, 4, 4, c('i')); p.set(1, 5, W); p.set(3, 5, W); p.set(2, 7 - f, W); p.rect(4, 2, 2, 2, W); p.set(4, 3, K); p.rect(12, 2 + f, 2, 6, c('i')); });
E('clam', 16, 12, 3, function (p, f) { if (f < 2) { p.ell(8, 7 - f, 8, 5, c('o')); p.ell(8, 6 - f, 6, 3, c('p')); p.rect(3, 8, 10, 1, c('o')); if (f) p.rect(2, 10, 12, 2, c('o')); } else { p.ell(8, 9.5, 8, 2.5, c('o')); p.ell(8, 2.5, 8, 2.5, c('p')); p.ell(8, 6.5, 2.5, 2.5, W); p.set(7, 6, c('s')); } });
E('eel', 22, 8, 2, function (p, f) { for (var x = 3; x < 22; x++) { var y = 3 + Math.round(Math.sin((x + f * 4) / 3.5) * 1.5); p.rect(x, y, 1, 3, c('l')); if (x % 3 === 0) p.set(x, y + 1, c('e')); } p.ell(2.5, 4, 2.5, 2.5, c('m')); p.set(1, 3, W); });
E('diver', 12, 12, 2, function (p, f) { p.ell(6, 6, 5.5, 5.5, c('d')); p.ell(6, 6, 3, 3, c('1')); p.ell(5, 5, 1.5, 1.2, c('k')); p.set(1, 2, c('7')); p.set(10, 2, c('7')); p.rect(0, 5 + f, 2, 2, c('7')); p.rect(10, 5 - f, 2, 2, c('7')); });

/* ---------- area 6 ---------- */
E('drone', 14, 10, 2, function (p, f) { p.ell(7, 6, 6.5, 3.5, c('3')); p.ell(7, 5, 4, 2, c('4')); p.rect(5, 6, 3, 2, c('b')); p.rect(f ? 1 : 4, 0, f ? 12 : 6, 1, W); p.rect(6, 1, 2, 2, c('2')); });
E('welder', 14, 16, 2, function (p, f) { p.rect(3, 5, 9, 8, c('d')); p.rect(3, 5, 9, 2, c('e')); p.rect(4, 7, 5, 2, K); p.set(5, 7, RO); p.rect(4 + f, 13, 2, 3, c('2')); p.rect(9 - f, 13, 2, 3, c('2')); p.rect(5, 1, 6, 4, c('3')); p.rect(0, 8, 4, 2, c('3')); p.set(0, 7 + f * 2, c('e')); });
E('sentry', 14, 14, 2, function (p, f) { p.rect(2, 10, 10, 4, c('2')); p.ell(7, 7, 6, 6, c('3')); p.ell(6, 5, 3, 2, c('4')); p.rect(5, 6, 4, 3, f ? RO : c('a')); p.rect(0, 7, 3, 2, c('2')); });
E('spinner', 14, 14, 2, function (p, f) { p.ell(7, 7, 5.5, 5.5, c('3')); p.ell(7, 7, 3, 3, c('4')); p.ell(7, 7, 1.2, 1.2, K); spikes(p, 7, 7, 6, 8, RO, f * 0.39); });
E('ocrusher', 30, 30, 3, function (p, f) {
  if (f < 2) { p.ell(15, 17, 10 + f * 4, 8 + f * 3, BM.withA(K, 90 + f * 50)); return; }
  p.rect(0, 0, 30, 30, c('3')); p.rect(0, 0, 30, 2, c('4')); p.rect(0, 0, 2, 30, c('4')); p.rect(0, 28, 30, 2, c('2')); p.rect(28, 0, 2, 30, c('2'));
  for (var x = 2; x < 28; x += 4) p.rect(x, 3, 2, 3, c('d')); p.rect(7, 11, 5, 5, RO); p.rect(18, 11, 5, 5, RO); p.rect(9, 21, 12, 2, K);
}, '', RO);

/* ---------- area 7 ---------- */
E('wasp', 10, 8, 2, function (p, f) { p.ell(5, 5, 4, 2.5, c('e')); p.rect(4, 3, 1, 5, K); p.rect(6, 3, 1, 5, K); p.ell(1.5, 4.5, 1.5, 1.5, c('d')); p.set(9, 5, RO); p.rect(3, f ? 1 : 0, 4, 2, c('n')); });
E('bee', 14, 12, 2, function (p, f) { p.ell(7, 7, 6, 4.5, c('e')); p.rect(5, 3, 2, 8, K); p.rect(9, 3, 2, 8, K); p.ell(2, 7, 2, 2.5, c('d')); p.set(1, 6, K); p.set(13, 7, RO); p.ell(6, 2 + f, 3, 2, c('n')); p.ell(10, 2 + f, 2.5, 1.8, c('n')); });
E('beetle', 20, 14, 2, function (p, f) { p.ell(11, 7, 8, 6, c('o')); p.ell(10, 5, 5, 3, c('p')); p.rect(11, 1, 1, 11, c('1')); p.rect(0, 4, 5, 8, c('4')); p.rect(0, 4, 5, 2, W); p.set(0, 3, W); p.set(4, 8, RO); for (var i = 0; i < 3; i++) p.rect(6 + i * 5 + (f && i % 2 ? 1 : 0), 12, 2, 2, c('1')); });
E('larva', 10, 10, 2, function (p, f) { p.ell(5, 5, 4.5, 3.5 + f * 0.5, c('9')); p.rect(3, 2, 1, 6, c('8')); p.rect(6, 2, 1, 6, c('8')); p.set(1, 5, K); p.set(0, 4, RO); });
E('larvita', 8, 8, 2, function (p, f) { p.ell(4, 4, 3.5, 2.5 + f * 0.5, c('9')); p.rect(3, 2, 1, 4, c('8')); p.set(1, 4, K); });
E('blob', 14, 12, 2, function (p, f) { p.ell(7, 7, 6.5, 4.5 + f * 0.5, c('d')); p.ell(5, 5, 3, 1.5, c('e')); p.rect(4, 7, 2, 2, K); p.rect(8, 7, 2, 2, K); });

/* ---------- area 8 ---------- */
E('labturret', 14, 14, 3, function (p, f) {
  p.rect(1, 1, 12, 12, c('4')); p.rect(1, 1, 12, 2, W); p.rect(1, 11, 12, 2, c('3')); p.rect(6, 0, 2, 2, c('2')); p.rect(6, 12, 2, 2, c('2')); p.rect(0, 6, 2, 2, c('2')); p.rect(12, 6, 2, 2, c('2'));
  if (f === 0) { p.rect(4, 4, 6, 6, c('3')); p.rect(4, 6, 6, 1, c('2')); } else if (f === 1) { p.rect(4, 4, 6, 6, K); p.rect(4, 4, 6, 2, c('3')); p.rect(4, 8, 6, 2, c('3')); p.rect(6, 6, 2, 2, c('a')); } else { p.rect(4, 4, 6, 6, K); p.ell(7, 7, 2.5, 2.5, c('b')); p.set(6, 6, c('e')); }
});
E('snapper', 16, 14, 2, function (p, f) { p.ell(9, 8, 6.5, 5, c('g')); p.ell(9, 6, 4, 2, c('h')); if (f) p.rect(0, 7, 6, 2, c('f')); else { p.rect(0, 5, 6, 6, c('b')); p.set(0, 5, W); p.set(2, 5, W); p.set(4, 5, W); p.set(1, 10, W); p.set(3, 10, W); } p.set(7, 5, c('e')); p.rect(6 + f, 12, 2, 2, c('f')); p.rect(11 - f, 12, 2, 2, c('f')); });
E('pod', 14, 14, 2, function (p, f) { p.ell(7, 7, 6 + f * 0.5, 6 + f * 0.5, c('f')); p.ell(7, 7, 4, 4, c('g')); p.line(7, 2, 7, 12, c('h')); p.line(2, 7, 12, 7, c('h')); p.ell(7, 7, 1.5, 1.5, c('e')); });

/* ---------- hazards (red-orange outline) ---------- */
E('press', 30, 16, 1, function (p) { p.rect(0, 0, 30, 16, c('3')); p.rect(0, 0, 30, 2, c('4')); for (var x = 0; x < 30; x += 2) p.rect(x, 12, 2, 4, (x >> 1) % 2 ? c('d') : K); p.rect(4, 5, 3, 3, c('2')); p.rect(23, 5, 3, 3, c('2')); }, '', RO);
E('saw', 14, 14, 2, function (p, f) { p.ell(7, 7, 6, 6, c('4')); p.ell(7, 7, 3.5, 3.5, c('3')); p.ell(7, 7, 1.2, 1.2, K); spikes(p, 7, 7, 6.2, 8, W, f * 0.39); }, '', RO);
E('axe', 12, 12, 1, function (p) { p.ell(6, 7, 6, 5, c('4')); p.ell(6, 4, 5, 3.5, 0); p.rect(5, 0, 2, 8, c('7')); p.rect(1, 9, 10, 1, W); }, '', RO);
E('mine', 10, 5, 2, function (p, f) { p.ell(5, 4.5, 5, 3.5, c('v')); p.rect(0, 4, 10, 1, c('2')); p.rect(4, 0, 2, 2, f ? c('b') : c('a')); }, '', RO);
E('mover', 32, 6, 1, function (p) { p.rect(0, 0, 32, 6, c('3')); p.rect(0, 0, 32, 1, c('d')); p.rect(0, 5, 32, 1, c('2')); p.set(2, 2, c('2')); p.set(29, 2, c('2')); p.rect(13, 2, 6, 2, c('2')); }, '');
E('sentinel', 32, 48, 1, function (p) { p.rect(4, 40, 24, 8, c('2')); p.rect(6, 14, 20, 28, c('3')); p.rect(6, 14, 20, 3, c('4')); p.rect(1, 16, 6, 12, c('2')); p.rect(25, 16, 6, 12, c('2')); p.rect(9, 2, 14, 13, c('3')); p.rect(9, 2, 14, 2, c('4')); p.rect(11, 7, 10, 2, c('k')); p.rect(13, 7, 2, 2, W); p.rect(13, 22, 6, 6, c('1')); p.rect(15, 24, 2, 2, c('k')); p.line(8, 30, 12, 38, c('2')); p.line(20, 18, 23, 26, c('2')); }, 'w');
E('cannon4', 14, 14, 2, function (p, f) { p.rect(2, 2, 10, 10, c('2')); p.rect(2, 2, 10, 2, c('3')); p.rect(6, 0, 2, 3, c('3')); p.rect(6, 11, 2, 3, c('3')); p.rect(0, 6, 3, 2, c('3')); p.rect(11, 6, 3, 2, c('3')); p.ell(7, 7, 2.5, 2.5, f ? RO : c('a')); }, '', RO);
E('wallmachine', 16, 16, 2, function (p, f) { p.rect(0, 0, 16, 16, c('2')); p.rect(0, 0, 16, 1, c('3')); for (var i = 1; i < 16; i += 3) { p.set(i, 0, RO); p.set(i, 15, RO); p.set(0, i, RO); p.set(15, i, RO); } p.rect(3, 5, 3, 3, f ? c('e') : c('b')); p.rect(10, 5, 3, 3, f ? c('e') : c('b')); p.rect(4, 11, 8, 2, K); }, '', RO);
E('sensor', 12, 10, 2, function (p, f) { p.rect(0, 0, 12, 6, c('3')); p.rect(0, 0, 12, 1, c('4')); p.ell(6, 7, 3, 2.5, f ? RO : c('a')); }, '', RO);
E('sensorbot', 12, 12, 2, function (p, f) { p.ell(6, 7, 5.5, 5, c('3')); p.ell(5, 5, 3, 2, c('4')); p.rect(4, 7, 4, 2, c('b')); p.rect(6, 0, 1, 3, c('4')); p.set(6, 0, f ? c('e') : RO); });

/* ---------- bosses: built from a few parts so they animate by moving parts ---------- */
function B(name, w, h, fn, flags, oc) { var p = new Pix(w, h); fn(p); add(name, BM.rim(p).outline(oc || K), flags === undefined ? 'w' : flags, hiDraw(w, h, fn, 0, oc)); }
BM.bossPix = B;
/* 1. Grandmother Mantis: front, back (the weak spot glows pink) and side, each resting and striking */
[0, 1].forEach(function (atk) {
  B('mantis_d' + atk, 48, 44, function (p) {
    p.ell(24, 31, 10, 12, c('f')); p.ell(22, 28, 5, 6, c('g')); p.ell(24, 18, 7, 8, c('g')); p.ell(24, 8, 7, 5.5, c('g')); p.ell(19, 7, 2.5, 3, c('e')); p.ell(29, 7, 2.5, 3, c('e')); p.set(19, 8, K); p.set(29, 8, K);
    var ay = atk ? 30 : 12; for (var s = -1; s <= 1; s += 2) { var x0 = 24 + s * 8, x1 = 24 + s * 19; p.line(x0, 17, x1, atk ? 14 : 8, c('h')); p.line(x0, 18, x1, atk ? 15 : 9, c('h')); p.line(x1, atk ? 14 : 8, x1 + s * 2, ay, W); p.line(x1 + s, atk ? 14 : 8, x1 + s * 3, ay, c('4')); p.line(24 + s * 8, 30, 24 + s * 18, 38, c('f')); p.line(24 + s * 6, 36, 24 + s * 14, 43, c('f')); }
  });
  B('mantis_u' + atk, 48, 44, function (p) {
    p.ell(24, 30, 11, 13, c('f')); p.ell(24, 30, 6, 8, c('r')); p.ell(24, 29, 3, 4, c('s')); p.ell(24, 16, 7, 7, c('g')); p.ell(24, 7, 6, 4.5, c('f'));
    for (var s = -1; s <= 1; s += 2) { var x1 = 24 + s * 19; p.line(24 + s * 7, 15, x1, atk ? 4 : 10, c('h')); p.line(x1, atk ? 4 : 10, x1 + s * 2, atk ? 0 : 20, W); p.line(24 + s * 8, 30, 24 + s * 18, 38, c('f')); p.line(24 + s * 6, 36, 24 + s * 14, 43, c('f')); }
  });
  B('mantis_s' + atk, 52, 40, function (p) {
    p.ell(36, 24, 13, 8, c('f')); p.ell(34, 21, 7, 3.5, c('g')); p.ell(46, 24, 3.5, 5, c('r')); p.ell(20, 20, 7, 6, c('g')); p.ell(10, 12, 5.5, 5, c('g')); p.ell(7, 11, 2.2, 2.8, c('e')); p.set(6, 12, K);
    p.line(16, 20, 6, atk ? 22 : 16, c('h')); p.line(16, 21, 6, atk ? 23 : 17, c('h')); p.line(6, atk ? 22 : 16, atk ? 0 : 4, atk ? 30 : 4, W); p.line(7, atk ? 22 : 16, atk ? 1 : 5, atk ? 30 : 4, c('4'));
    p.line(24, 26, 20, 38, c('f')); p.line(32, 30, 30, 39, c('f')); p.line(40, 30, 42, 39, c('f'));
  }, 'fw');
});
})();
