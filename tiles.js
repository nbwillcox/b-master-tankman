/* B-Master TankMan - tiles.js
   Terrain, dungeon tiles and backdrops, drawn by code under 8-bit console rules:
   - every colour comes from the 54-colour console palette (BM.NES);
   - a 16 x 16 tile uses at most three colours plus black;
   - nothing is blended: darker rock is the same colour dithered against black, liquids are solid;
   - bevelled blocks with black seams, a bright cap on every exposed top, rock that darkens away from the surface,
     small props hanging from ceilings and standing on floors, and black backdrops with sparse silhouettes.
   Everything here is original pattern work; no tile is traced from any other game. */
(function () {
'use strict';
var BM = window.BM, Pix = BM.Pix, hex = BM.hex, rnd = BM.rnd, BLACK = hex('#000000'), WHITE = hex('#FFFEFF');

/* one look per region. base / hi / lo are the block colours; cap / capHi sit on open tops; mid and deep are the colours of rock
   one and two tiles inside (md = 1: the inner rock is drawn as outlines only); far / near are the backdrop tones; w1 / w2 / w3 water; floor / fh the dungeon floor slab and its corner light. */
var TH = [null,
  { key: 'root', floor: '#561D00', fh: '#994E00', organic: 1, base: '#994E00', hi: '#EA9E22', lo: '#561D00', cap: '#388700', capHi: '#88D800', acc: '#BCBE00', mid: '#561D00', md: 0, deep: '#561D00', far: '#561D00', near: '#561D00', w1: '#002A88', w2: '#155FD9', w3: '#C0DFFF' },
  { key: 'rust', floor: '#333500', fh: '#6B6D00', organic: 0, base: '#6B6D00', hi: '#BCBE00', lo: '#333500', cap: '#994E00', capHi: '#EA9E22', acc: '#B53120', mid: '#333500', md: 0, deep: '#333500', far: '#333500', near: '#4F4F4F', w1: '#002A88', w2: '#155FD9', w3: '#C0DFFF' },
  { key: 'ember', floor: '#561D00', fh: '#994E00', organic: 1, base: '#4F4F4F', hi: '#ADADAD', lo: '#000000', cap: '#B53120', capHi: '#FE8170', acc: '#EA9E22', mid: '#4F4F4F', md: 1, deep: '#4F4F4F', far: '#6C0600', near: '#6C0600', w1: '#002A88', w2: '#155FD9', w3: '#C0DFFF' },
  { key: 'frost', floor: '#002A88', fh: '#155FD9', organic: 1, base: '#64B0FF', hi: '#FFFEFF', lo: '#155FD9', cap: '#FFFEFF', capHi: '#C0DFFF', acc: '#48CDDE', mid: '#155FD9', md: 0, deep: '#002A88', far: '#002A88', near: '#002A88', w1: '#002A88', w2: '#155FD9', w3: '#C0DFFF' },
  { key: 'drown', floor: '#00404D', fh: '#007C8D', organic: 1, base: '#007C8D', hi: '#48CDDE', lo: '#00404D', cap: '#FE6ECC', capHi: '#FEC4EA', acc: '#F7D8A5', mid: '#00404D', md: 0, deep: '#00404D', far: '#00404D', near: '#00404D', w1: '#002A88', w2: '#155FD9', w3: '#B5EBF2' },
  { key: 'gloom', floor: '#4F4F4F', fh: '#666666', organic: 0, base: '#666666', hi: '#ADADAD', lo: '#4F4F4F', cap: '#BCBE00', capHi: '#E4E594', acc: '#EA9E22', mid: '#4F4F4F', md: 0, deep: '#4F4F4F', far: '#4F4F4F', near: '#4F4F4F', w1: '#002A88', w2: '#155FD9', w3: '#C0DFFF' },
  { key: 'hive', floor: '#5C007E', fh: '#A01ACC', organic: 1, base: '#EA9E22', hi: '#F7D8A5', lo: '#994E00', cap: '#F7D8A5', capHi: '#FFFEFF', acc: '#7527FE', mid: '#994E00', md: 0, deep: '#561D00', far: '#3B00A4', near: '#5C007E', w1: '#002A88', w2: '#155FD9', w3: '#C0DFFF' },
  { key: 'core', floor: '#4F4F4F', fh: '#666666', organic: 0, base: '#B8B8B8', hi: '#FFFEFF', lo: '#666666', cap: '#48CDDE', capHi: '#B5EBF2', acc: '#5CE430', mid: '#666666', md: 0, deep: '#4F4F4F', far: '#00404D', near: '#4F4F4F', w1: '#002A88', w2: '#155FD9', w3: '#C0DFFF' }];
TH.forEach(function (t) { if (t) t.pal = ['#000000', t.far, t.near, t.lo, t.base, t.hi, t.cap, t.capHi, t.acc, t.hi, t.capHi, t.mid]; });
BM.THEME = TH;
function cols(t) { var C = {}; ['base', 'hi', 'lo', 'cap', 'capHi', 'acc', 'mid', 'deep', 'far', 'near', 'w1', 'w2', 'w3'].forEach(function (k) { C[k] = hex(t[k]); }); C.gap = BLACK; C.capLo = C.base; return C; }
function T16() { return new Pix(16, 16); }
/* place a finished tile on the sheet. list = its three colours; without one, the three that matter most are kept */
function put(sheet, n, t, list) { sheet.blit(list ? t.nes().fit(list) : t.nes().limit(3, true), (n % 16) * 16, ((n / 16) | 0) * 16); }
/* dither a tile against black: level 1 keeps half the pixels, level 2 a quarter */
function dith(t, level) { if (!level) return t; for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) if (t.d[y * 16 + x] >>> 24 && (level === 1 ? ((x + y) & 1) : ((x & 1) || (y & 1)))) t.d[y * 16 + x] = BLACK; return t; }

/* a bevelled block: light top and left, dark bottom and right, one pixel of seam on the right and bottom */
function stone(t, x, y, w, h, C, round) {
  t.rect(x, y, w, h, C.gap); w--; h--;
  t.rect(x, y, w, h, C.base); t.rect(x, y, w, 1, C.hi); t.rect(x, y, 1, h, C.hi); t.rect(x, y + h - 1, w, 1, C.lo); t.rect(x + w - 1, y, 1, h, C.lo);
  if (round) { t.set(x, y, C.gap); t.set(x + w - 1, y, C.gap); t.set(x, y + h - 1, C.gap); t.set(x + w - 1, y + h - 1, C.gap); t.set(x + 1, y + 1, C.hi); }
}
var LAY = {
  root: [[[0, 0, 10, 8], [10, 0, 6, 8], [0, 8, 6, 8], [6, 8, 10, 8]], [[0, 0, 6, 8], [6, 0, 10, 8], [0, 8, 10, 8], [10, 8, 6, 8]]],
  rust: [[[0, 0, 16, 8], [0, 8, 8, 8], [8, 8, 8, 8]], [[0, 0, 8, 8], [8, 0, 8, 8], [0, 8, 16, 8]]],
  ember: [[[0, 0, 5, 16], [5, 0, 6, 16], [11, 0, 5, 16]], [[0, 0, 6, 16], [6, 0, 4, 16], [10, 0, 6, 16]]],
  frost: [[[0, 0, 16, 16]], [[0, 0, 16, 9], [0, 9, 16, 7]]],
  drown: [[[0, 0, 16, 16]], [[0, 0, 8, 16], [8, 0, 8, 16]]],
  gloom: [[[0, 0, 16, 16]], [[0, 0, 16, 16]]],
  hive: [[[0, 0, 8, 8], [8, 0, 8, 8], [-4, 8, 8, 8], [4, 8, 8, 8], [12, 8, 8, 8]], [[-4, 0, 8, 8], [4, 0, 8, 8], [12, 0, 8, 8], [0, 8, 8, 8], [8, 8, 8, 8]]],
  core: [[[0, 0, 16, 16]], [[0, 0, 16, 8], [0, 8, 16, 8]]]
};
/* the body of a terrain tile. quiet = no accent details (used for rock away from the surface) */
function pattern(t, key, C, v, quiet) {
  var L = LAY[key][v], i, round = key === 'root' || key === 'hive' || key === 'drown';
  for (i = 0; i < L.length; i++) stone(t, L[i][0], L[i][1], L[i][2], L[i][3], C, round);
  if (key === 'root') { t.set(v ? 9 : 4, 4, C.lo); t.set(v ? 3 : 11, 12, C.lo); t.set(v ? 12 : 13, 3, C.hi); }
  else if (key === 'rust') { t.set(12, 4, C.lo); if (v) { t.set(3, 3, C.lo); t.set(4, 4, C.lo); t.set(11, 11, C.lo); } }
  else if (key === 'ember') { t.rect(2, 5, 2, 1, C.lo); t.rect(7, 11, 2, 1, C.lo); t.rect(13, 3, 1, 2, C.lo); if (v && !quiet) { t.line(7, 2, 9, 6, C.acc); t.line(9, 6, 7, 10, C.acc); } }
  else if (key === 'frost') { t.line(3, 10, 9, 4, C.hi); t.line(4, 10, 10, 4, C.hi); t.line(8, 13, 12, 9, C.hi); t.set(12, 3, C.hi); t.set(3, 3, C.hi); }
  else if (key === 'drown') { if (!v) { t.rect(4, 4, 8, 1, C.lo); t.rect(4, 4, 1, 8, C.lo); t.rect(4, 11, 8, 1, C.hi); t.rect(11, 4, 1, 8, C.hi); t.rect(7, 7, 2, 2, C.lo); } else { t.set(3, 4, C.lo); t.set(4, 11, C.lo); t.set(11, 6, C.lo); t.set(12, 12, C.lo); } }
  else if (key === 'gloom') { t.set(2, 2, C.lo); t.set(12, 2, C.lo); t.set(2, 12, C.lo); t.set(12, 12, C.lo); t.set(3, 3, C.hi); t.set(13, 3, C.hi); t.set(3, 13, C.hi); t.set(13, 13, C.hi); if (v) { t.rect(5, 6, 6, 1, C.lo); t.rect(5, 8, 6, 1, C.lo); t.rect(5, 10, 6, 1, C.lo); } }
  else if (key === 'hive') { t.set(3, 3, C.hi); t.set(11, 3, C.hi); t.set(7, 11, C.hi); }
  else { if (!v) t.rect(3, 12, 10, 1, C.lo); else { t.rect(4, 3, 8, 1, C.lo); t.rect(4, 5, 8, 1, C.lo); t.rect(4, 11, 3, 1, C.lo); } }
}
/* the bright strip on an exposed top: two cap colours over the block colour */
function cap(t, key, C) {
  var x, k;
  if (key === 'root') { t.rect(0, 0, 16, 3, C.cap); t.rect(0, 0, 16, 1, C.capHi); for (x = 0; x < 16; x++) { if ((x * 7) % 5 < 2) t.set(x, 3, C.cap); if ((x * 3) % 7 === 0) { t.set(x, 3, C.cap); t.set(x, 4, C.cap); } } t.set(3, 1, C.capHi); t.set(10, 1, C.capHi); t.set(6, 2, BLACK); t.set(13, 2, BLACK); }
  else if (key === 'rust') { t.rect(0, 0, 16, 1, C.capHi); t.rect(0, 1, 16, 2, C.cap); t.rect(0, 3, 16, 1, BLACK); t.set(3, 1, C.capHi); t.set(11, 1, C.capHi); t.set(4, 2, BLACK); t.set(12, 2, BLACK); }
  else if (key === 'ember') { t.rect(0, 0, 16, 1, C.capHi); t.rect(0, 1, 16, 1, C.cap); for (x = 0; x < 16; x += 3) t.set(x, 2, C.cap); }
  else if (key === 'frost') { t.rect(0, 0, 16, 3, C.cap); for (x = 0; x < 16; x++) { if ((x % 5) < 3) t.set(x, 3, C.cap); if ((x % 5) === 1) t.set(x, 4, C.cap); } t.rect(0, 2, 16, 1, C.capHi); t.set(1, 2, C.cap); t.set(6, 2, C.cap); t.set(11, 2, C.cap); }
  else if (key === 'drown') { t.rect(0, 0, 16, 2, C.cap); for (x = 0; x < 16; x++) { if ((x * 5) % 7 < 3) t.set(x, 2, C.cap); if ((x * 3) % 5 === 0) t.set(x, 0, C.capHi); } }
  else if (key === 'gloom') { for (x = 0; x < 16; x++) for (k = 0; k < 4; k++) t.set(x, k, ((x + k) >> 2) % 2 ? C.cap : BLACK); for (x = 0; x < 16; x++) if (((x) >> 2) % 2) t.set(x, 0, C.capHi); t.rect(0, 4, 16, 1, BLACK); }
  else if (key === 'hive') { t.rect(0, 0, 16, 2, C.cap); t.rect(0, 0, 16, 1, C.capHi); t.rect(3, 2, 2, 3, C.cap); t.set(3, 5, C.cap); t.rect(9, 2, 2, 2, C.cap); t.rect(13, 2, 1, 4, C.cap); t.set(4, 3, C.capHi); }
  else { t.rect(0, 0, 16, 1, C.capHi); t.rect(0, 1, 16, 2, C.cap); t.rect(0, 3, 16, 1, BLACK); t.set(2, 1, C.capHi); t.set(8, 1, C.capHi); t.set(13, 1, C.capHi); }
}
/* finish the open sides of a surface tile. mask bit set = that neighbour is solid (0 up, 1 right, 2 down, 3 left) */
function edge(t, m, th, C) {
  var top = !(m & 1), right = !(m & 2), bot = !(m & 4), left = !(m & 8), x, o = th.organic;
  if (left) t.rect(0, 0, 1, 16, C.hi);
  if (right) { t.rect(15, 0, 1, 16, BLACK); t.rect(14, 0, 1, 16, C.lo); }
  if (bot) { t.rect(0, 14, 16, 1, C.lo); t.rect(0, 15, 16, 1, BLACK); if (o) for (x = 1; x < 16; x += 5) { t.set(x, 15, 0); t.set(x + 1, 15, 0); t.set(x + 1, 14, 0); t.set(x, 14, BLACK); t.set(x + 2, 14, BLACK); } }
  if (top) cap(t, th.key, C);
  if (o) {
    if (top && left) { t.set(0, 0, 0); t.set(1, 0, 0); t.set(0, 1, 0); }
    if (top && right) { t.set(15, 0, 0); t.set(14, 0, 0); t.set(15, 1, 0); }
    if (bot && left) { t.set(0, 15, 0); t.set(0, 14, 0); t.set(1, 15, 0); }
    if (bot && right) { t.set(15, 15, 0); t.set(15, 14, 0); t.set(14, 15, 0); }
  }
}
/* small props: two for ceilings (hang down), two for floors (stand up). drawn only in empty tiles */
function decor(t, key, n, C) {
  var y, b = hex('#561D00'), g = hex('#388700'), gl = hex('#88D800'), gy = hex('#666666'), lg = hex('#ADADAD'), dg = hex('#4F4F4F'), yl = hex('#F7D8A5'), or = hex('#EA9E22'), rd = hex('#B53120');
  if (key === 'root') {
    if (n === 0) { for (y = 0; y < 13; y++) t.set(7 + Math.round(Math.sin(y / 2.2) * 1.6), y, b); t.set(5, 4, g); t.set(10, 7, g); t.set(6, 10, g); t.set(8, 13, gl); }
    else if (n === 1) { t.rect(8, 0, 1, 6, g); t.rect(7, 6, 3, 3, yl); t.set(8, 9, or); t.set(7, 2, g); }
    else if (n === 2) { t.rect(3, 13, 1, 3, g); t.rect(5, 11, 1, 5, gl); t.rect(7, 13, 1, 3, g); t.rect(11, 12, 3, 2, rd); t.rect(12, 14, 1, 2, gl); t.set(11, 12, gl); }
    else { t.rect(2, 14, 3, 2, hex('#994E00')); t.rect(9, 15, 2, 1, hex('#994E00')); t.rect(12, 10, 1, 6, g); t.set(11, 11, gl); t.set(13, 12, gl); t.set(11, 13, g); }
  } else if (key === 'rust') {
    if (n === 0) { for (y = 0; y < 14; y += 2) { t.rect(7, y, 2, 1, gy); t.rect(7 + ((y >> 1) & 1), y + 1, 1, 1, lg); } }
    else if (n === 1) { for (y = 0; y < 6; y += 2) t.rect(8, y, 1, 2, gy); t.rect(6, 6, 5, 1, gy); t.rect(6, 7, 1, 3, gy); t.rect(10, 7, 1, 2, gy); t.set(7, 10, gy); }
    else if (n === 2) { t.rect(7, 9, 2, 7, hex('#994E00')); t.rect(5, 15, 6, 1, hex('#994E00')); t.rect(6, 8, 4, 1, or); t.rect(7, 4, 2, 4, yl); t.set(7, 3, or); t.set(8, 2, or); }
    else { t.rect(2, 13, 5, 3, C.base); t.rect(2, 13, 5, 1, C.hi); t.rect(8, 14, 4, 2, C.lo); t.rect(8, 14, 4, 1, C.base); t.set(13, 15, C.base); }
  } else if (key === 'ember') {
    if (n === 0) { for (y = 0; y < 11; y++) t.rect(8 - Math.max(0, 3 - (y >> 1)), y, Math.max(1, 6 - y), 1, C.base); t.rect(8, 9, 1, 3, C.cap); t.set(8, 12, C.capHi); t.rect(5, 0, 6, 1, C.hi); }
    else if (n === 1) { t.rect(4, 0, 3, 3, C.base); t.rect(5, 3, 1, 3, C.base); t.rect(10, 0, 3, 2, C.base); t.rect(11, 2, 1, 2, C.base); t.set(5, 6, C.cap); }
    else if (n === 2) { t.rect(4, 14, 8, 2, C.cap); t.rect(5, 13, 3, 1, C.cap); t.rect(9, 14, 2, 1, C.capHi); t.set(6, 12, C.acc); t.set(10, 13, C.acc); }
    else { for (y = 0; y < 9; y++) t.rect(8 - (y >> 1), 15 - (8 - y), 1 + y, 1, C.base); t.rect(7, 8, 1, 7, C.hi); }
  } else if (key === 'frost') {
    if (n === 0) { for (y = 0; y < 13; y++) { t.rect(8 - Math.max(0, 2 - (y >> 2)), y, Math.max(1, 5 - (y >> 1)), 1, C.base); } t.rect(7, 0, 1, 9, WHITE); }
    else if (n === 1) { t.rect(3, 0, 2, 5, C.base); t.set(3, 5, C.base); t.rect(8, 0, 2, 7, C.base); t.set(8, 7, WHITE); t.rect(13, 0, 1, 4, C.base); t.set(3, 0, WHITE); t.set(8, 0, WHITE); }
    else if (n === 2) { t.ell(8, 16, 7, 4, WHITE); t.ell(6, 15, 3, 2, C.capHi); }
    else { t.line(5, 15, 7, 8, C.base); t.line(8, 15, 8, 6, WHITE); t.line(11, 15, 10, 10, C.base); t.rect(4, 14, 9, 2, C.lo); t.rect(5, 14, 6, 1, C.base); }
  } else if (key === 'drown') {
    if (n === 0) { t.ell(8, 1, 4, 2.5, C.base); t.ell(5, 1, 2, 1.5, C.hi); t.set(9, 3, C.hi); t.set(11, 2, C.hi); }
    else if (n === 1) { t.rect(7, 0, 2, 3, C.cap); t.rect(5, 3, 2, 2, C.cap); t.rect(9, 3, 2, 3, C.cap); t.set(5, 5, C.capHi); t.set(10, 6, C.capHi); }
    else if (n === 2) { t.rect(8, 9, 2, 7, C.cap); t.rect(5, 6, 2, 5, C.cap); t.rect(11, 7, 2, 4, C.cap); t.rect(6, 10, 2, 1, C.cap); t.rect(10, 10, 2, 1, C.cap); t.set(5, 5, C.capHi); t.set(11, 6, C.capHi); t.set(8, 8, C.capHi); }
    else { for (y = 4; y < 16; y++) { t.set(5 + Math.round(Math.sin(y / 1.8) * 1.4), y, g); t.set(11 + Math.round(Math.cos(y / 2) * 1.4), y, gl); } t.ell(8, 15, 2.5, 1.5, yl); }
  } else if (key === 'gloom') {
    if (n === 0) { t.rect(6, 0, 4, 8, gy); t.rect(6, 0, 1, 8, lg); t.rect(5, 8, 6, 2, dg); t.rect(10, 4, 4, 2, gy); t.rect(13, 3, 2, 4, rd); }
    else if (n === 1) { t.rect(8, 0, 1, 5, gy); t.rect(5, 5, 7, 1, gy); t.rect(4, 6, 9, 2, dg); t.rect(6, 8, 5, 1, yl); t.rect(7, 9, 3, 1, yl); }
    else if (n === 2) { t.rect(3, 9, 9, 7, hex('#994E00')); t.rect(3, 9, 9, 1, or); t.rect(3, 12, 9, 1, b); t.rect(7, 9, 1, 7, b); }
    else { t.ell(8, 12, 4, 4, gy); t.ell(8, 12, 2, 2, dg); t.rect(7, 7, 2, 2, gy); t.rect(7, 15, 2, 1, gy); t.rect(3, 11, 2, 2, gy); t.rect(12, 11, 2, 2, gy); }
  } else if (key === 'hive') {
    if (n === 0) { t.rect(7, 0, 2, 7, C.base); t.rect(7, 0, 1, 6, C.hi); t.ell(8, 9, 2.2, 3, C.base); t.set(7, 8, C.hi); }
    else if (n === 1) { for (y = 0; y < 8; y++) t.rect(8 - Math.max(0, 3 - (y >> 1)), y, Math.max(1, 6 - y), 1, C.lo); t.rect(6, 0, 5, 1, C.base); }
    else if (n === 2) { t.line(6, 15, 8, 8, C.acc); t.line(8, 8, 10, 15, C.acc); t.line(8, 15, 8, 9, hex('#C676FF')); t.rect(4, 12, 2, 4, C.acc); t.set(4, 11, hex('#C676FF')); }
    else { t.ell(8, 15, 6, 2, C.base); t.ell(6, 14, 2, 1, C.hi); }
  } else {
    if (n === 0) { for (y = 0; y < 8; y++) { t.set(4 + Math.round(y * 0.6), y, gy); t.set(12 - Math.round(y * 0.6), y, gy); } t.rect(7, 8, 3, 1, gy); }
    else if (n === 1) { t.rect(4, 0, 8, 2, dg); t.rect(5, 2, 6, 1, C.cap); t.rect(6, 3, 4, 1, C.capHi); }
    else if (n === 2) { t.rect(8, 10, 1, 6, C.acc); t.ell(8, 9, 2.5, 2.5, C.acc); t.set(7, 8, hex('#BDF4AB')); t.set(6, 13, C.acc); t.set(10, 12, C.acc); }
    else { t.rect(4, 10, 8, 6, dg); t.rect(4, 10, 8, 1, lg); t.rect(5, 12, 3, 2, C.cap); t.set(10, 12, rd); t.set(10, 14, rd); }
  }
}

/* now and then a block of inner rock carries a small feature, so a large wall is never one repeated tile */
function feature(t, key, v, C) {
  if (key === 'root') { if (!v) { t.rect(5, 5, 6, 1, C.base); t.rect(5, 5, 1, 6, C.base); t.rect(5, 10, 5, 1, C.base); t.rect(9, 7, 1, 4, C.base); t.rect(7, 7, 2, 1, C.base); t.set(7, 8, C.hi); } else { t.line(2, 13, 8, 8, C.base); t.line(8, 8, 13, 3, C.base); t.line(8, 8, 12, 10, C.base); t.set(13, 3, C.hi); } }
  else if (key === 'rust') { if (!v) { t.rect(6, 3, 4, 10, C.base); t.rect(7, 4, 2, 8, BLACK); t.rect(6, 3, 4, 1, C.hi); } else { t.rect(7, 2, 2, 4, C.base); t.ell(8, 9, 3.4, 3.4, C.base); t.ell(8, 9, 1.9, 1.9, BLACK); t.set(6, 7, C.hi); } }
  else if (key === 'ember') { if (!v) { t.line(4, 2, 8, 6, C.acc); t.line(8, 6, 6, 10, C.acc); t.line(6, 10, 10, 14, C.acc); t.set(8, 6, C.cap); } else { t.rect(4, 5, 2, 2, C.cap); t.rect(10, 9, 3, 2, C.cap); t.set(10, 9, C.acc); t.set(7, 12, C.cap); } }
  else if (key === 'frost') { if (!v) { t.ell(6, 6, 2.2, 2.2, C.hi); t.ell(10.5, 10.5, 3, 3, C.hi); t.ell(10.5, 10.5, 1.6, 1.6, C.mid); } else { t.line(3, 3, 7, 8, C.hi); t.line(7, 8, 6, 13, C.hi); t.line(7, 8, 12, 9, C.hi); } }
  else if (key === 'drown') { if (!v) { t.ell(8, 8, 4.5, 4.5, C.base); t.ell(8, 8, 2.8, 2.8, BLACK); t.set(6, 6, C.hi); t.set(7, 5, C.hi); } else { t.rect(5, 5, 6, 1, C.base); t.rect(5, 5, 1, 6, C.base); t.rect(5, 10, 5, 1, C.base); t.rect(9, 7, 1, 4, C.base); t.set(7, 8, C.hi); } }
  else if (key === 'gloom') { if (!v) { t.rect(4, 4, 8, 8, C.base); t.rect(5, 5, 6, 1, BLACK); t.rect(5, 7, 6, 1, BLACK); t.rect(5, 9, 6, 1, BLACK); } else { t.rect(5, 5, 6, 6, BLACK); t.rect(6, 6, 4, 4, C.cap); t.set(7, 7, C.capHi); } }
  else if (key === 'hive') { if (!v) { t.ell(8, 8, 4.5, 4.5, C.base); t.ell(8, 8, 2.8, 2.8, C.hi); } else { t.ell(8, 8, 4.2, 4.2, BLACK); t.ell(8, 9, 2.2, 2.2, C.acc); } }
  else { if (!v) { t.rect(5, 5, 6, 6, BLACK); t.rect(7, 7, 2, 2, C.acc); } else { t.rect(4, 5, 8, 1, BLACK); t.rect(4, 8, 8, 1, BLACK); t.rect(4, 11, 8, 1, BLACK); t.set(12, 3, C.cap); } }
}
BM.TILE_CELL = { ONEWAY: 80, SPIKE: 81, CRACKED: 82, SOFT: 83, CRYSTAL: 84, BUD: 85, THINICE: 86, CRAWL: 87, PDOOR: 88, LADDER: 89,
  SIGN: 90, LGATE: 91, BGATE: 92, KEYDOOR: 93, WIND: 94, WATER: 96, WATER_TOP: 97, MAGMA: 99, MAGMA_TOP: 101, HONEY: 103, CUR: 104,
  CONV_R: 112, CONV_L: 116, DOOR: 120, GATEWAY: 121, CHECK: 123, RELAY: 125, LEVER: 127, MID: 128, DEEP: 130, DECOR_C: 132, DECOR_F: 134, GLOW: 136, DOORTOP: 137, FEAT: 138 };

BM.makeTileset = function (region) {
  var th = TH[region], C = cols(th), key = th.key, p = new Pix(256, 144), m, v, t, f, i, x, y;
  var P1 = key === 'ember' ? [C.base, C.hi, C.acc] : [C.base, C.hi, C.lo], P2 = [C.cap, C.hi, C.base]; // a capped tile keeps the block highlight, so its body matches the tiles below it
  var ICE = { base: hex('#C0DFFF'), hi: WHITE, lo: hex('#64B0FF'), gap: hex('#64B0FF'), cap: WHITE, capHi: hex('#C0DFFF') }, PI = [ICE.base, ICE.hi, ICE.lo];
  var STEEL = { base: hex('#4F4F4F'), hi: hex('#666666'), lo: BLACK, gap: BLACK }, CY = hex('#48CDDE'), CYH = hex('#B5EBF2'), CYD = hex('#007C8D'), GYD = hex('#4F4F4F'), GY = hex('#666666'), LG = hex('#ADADAD');
  for (m = 0; m < 16; m++) {
    for (v = 0; v < 2; v++) { t = T16(); pattern(t, key, C, v); edge(t, m, th, C); put(p, v * 16 + m, t, (m & 1) ? P1 : P2); }
    /* tread: dark steel with cyan teeth on every open side */
    t = T16(); stone(t, 0, 0, 16, 16, STEEL); t.rect(3, 7, 10, 1, BLACK); t.rect(3, 9, 10, 1, STEEL.hi);
    if (!(m & 1)) for (x = 0; x < 16; x += 4) { t.rect(x, 0, 3, 2, CY); t.set(x + 3, 0, 0); }
    if (!(m & 4)) for (x = 0; x < 16; x += 4) { t.rect(x, 14, 3, 2, CY); t.set(x + 3, 15, 0); }
    if (!(m & 8)) for (y = 0; y < 16; y += 4) { t.rect(0, y, 2, 3, CY); t.set(0, y + 3, 0); }
    if (!(m & 2)) for (y = 0; y < 16; y += 4) { t.rect(14, y, 2, 3, CY); t.set(15, y + 3, 0); }
    put(p, 32 + m, t, [STEEL.base, STEEL.hi, CY]);
    /* slippery ice, the same in every region */
    t = T16(); pattern(t, 'frost', ICE, m % 2); edge(t, m, { key: 'frost', floor: '#002A88', fh: '#155FD9', organic: 0 }, ICE); put(p, 48 + m, t, PI);
    /* glowing grass that drains tank power */
    t = T16(); pattern(t, key, C, 0); edge(t, m | 1, th, C);
    if (!(m & 1)) { t.rect(0, 0, 16, 4, hex('#0C9300')); t.rect(0, 0, 16, 1, hex('#BDF4AB')); for (x = 0; x < 16; x += 2) { t.set(x, 1, hex('#BDF4AB')); t.set(x + 1, 4, hex('#0C9300')); t.set(x + (x % 4 ? 0 : 1), 2, hex('#BDF4AB')); } }
    put(p, 64 + m, t, (m & 1) ? P1 : [hex('#0C9300'), hex('#BDF4AB'), C.base]);
  }
  /* rock away from the surface: one tile in, the darker block colour (or just the block outlines); deeper, black */
  for (v = 0; v < 2; v++) {
    t = T16(); pattern(t, key, th.md ? { base: BLACK, hi: C.mid, lo: BLACK, gap: BLACK } : { base: C.mid, hi: C.mid, lo: key === 'frost' ? hex('#002A88') : BLACK, gap: key === 'frost' ? hex('#002A88') : BLACK }, v, true); put(p, 128 + v, t);
    t = T16(); t.rect(0, 0, 16, 16, BLACK); // deep rock is black with a few marks, so big masses read as one dark shape
    if (v) { t.rect(3, 4, 3, 1, C.deep); t.set(3, 5, C.deep); t.rect(10, 11, 2, 1, C.deep); } else { t.rect(9, 3, 2, 1, C.deep); t.set(4, 10, C.deep); t.set(5, 11, C.deep); t.set(12, 13, C.deep); }
    put(p, 130 + v, t);
  }
  for (i = 0; i < 4; i++) { t = T16(); decor(t, key, i, C); put(p, 132 + i, t); }
  for (v = 0; v < 2; v++) { t = T16(); pattern(t, key, th.md ? { base: BLACK, hi: C.mid, lo: BLACK, gap: BLACK } : { base: C.mid, hi: C.mid, lo: key === 'frost' ? hex('#002A88') : BLACK, gap: key === 'frost' ? hex('#002A88') : BLACK }, v, true); feature(t, key, v, C); put(p, 138 + v, t); }
  t = T16(); for (y = 4; y < 16; y++) for (x = 0; x < 16; x++) if (y > 9 ? (!(x & 1) && !(y & 1)) : (!(x & 3) && !(y & 3))) t.set(x, y, hex('#B53120')); put(p, 136, t); // sparks of heat above magma
  /* one-way platform in the region's material */
  t = T16(); t.rect(0, 0, 16, 1, C.capHi); t.rect(0, 1, 16, 1, C.cap); t.rect(0, 2, 16, 2, C.base); t.rect(0, 4, 16, 1, BLACK); t.rect(2, 5, 2, 3, C.base); t.rect(12, 5, 2, 3, C.base); t.set(7, 3, BLACK); t.set(14, 3, BLACK); put(p, 80, t, P2);
  t = T16(); for (i = 0; i < 4; i++) for (y = 0; y < 8; y++) { var w2 = 1 + (y >> 1); t.rect(i * 4 + 2 - (w2 >> 1), 8 + y, w2, 1, y < 2 ? WHITE : y < 5 ? hex('#EA9E22') : hex('#B53120')); } t.rect(0, 15, 16, 1, hex('#B53120')); put(p, 81, t);
  t = T16(); pattern(t, key, C, 0); edge(t, 0, { key: key, organic: 0 }, C); t.rect(0, 0, 16, 4, C.base); t.rect(0, 0, 16, 1, C.hi); t.line(9, 1, 6, 6, BLACK); t.line(6, 6, 10, 8, BLACK); t.line(10, 8, 6, 14, BLACK); t.line(3, 4, 5, 6, BLACK); t.line(12, 10, 13, 13, BLACK); t.line(10, 1, 7, 6, BLACK); put(p, 82, t, P1);
  var WAX = [hex('#E4E594'), WHITE, hex('#BCBE00')];
  t = T16(); t.rect(0, 0, 16, 16, WAX[0]); for (y = 0; y < 16; y += 4) for (x = (y % 8 ? 2 : 0); x < 16; x += 4) { t.rect(x, y, 2, 2, WAX[1]); t.set(x + 2, y + 2, WAX[2]); } t.rect(0, 15, 16, 1, WAX[2]); t.rect(15, 0, 1, 16, WAX[2]); put(p, 83, t, WAX);
  t = T16(); stone(t, 0, 0, 16, 16, { base: CY, hi: WHITE, lo: CYD, gap: CYD }); t.line(3, 12, 12, 3, WHITE); t.line(6, 13, 13, 6, WHITE); put(p, 84, t, [CY, WHITE, CYD]);
  t = T16(); for (i = 0; i < 16; i += 3) { t.set(i, 0, CYD); t.set(i, 15, CYD); t.set(0, i, CYD); t.set(15, i, CYD); } t.rect(7, 5, 2, 6, CY); t.rect(5, 7, 6, 2, CY); t.set(7, 7, WHITE); put(p, 85, t);
  t = T16(); t.rect(0, 0, 16, 5, hex('#C0DFFF')); t.rect(0, 0, 16, 1, WHITE); t.rect(0, 5, 16, 1, hex('#64B0FF')); t.line(4, 1, 7, 4, hex('#64B0FF')); t.line(11, 1, 9, 4, hex('#64B0FF')); t.set(2, 6, hex('#C0DFFF')); t.set(9, 6, hex('#C0DFFF')); t.set(13, 7, hex('#C0DFFF')); put(p, 86, t);
  t = T16(); pattern(t, key, C, 1); t.rect(1, 5, 14, 11, BLACK); t.rect(0, 4, 16, 1, C.lo); for (x = 2; x < 16; x += 4) t.rect(x, 5, 1, 4, C.lo); put(p, 87, t, P1);
  t = T16(); t.rect(0, 0, 16, 16, hex('#002A88')); for (y = -16; y < 16; y += 8) for (i = 0; i < 3; i++) t.line(0, y + i + 8, 15, y + i - 7 + 8, hex('#64B0FF')); t.rect(0, 0, 2, 16, LG); t.rect(14, 0, 2, 16, LG); put(p, 88, t);
  t = T16(); t.rect(3, 0, 2, 16, C.base); t.rect(11, 0, 2, 16, C.base); t.rect(3, 0, 1, 16, C.hi); t.rect(11, 0, 1, 16, C.hi); for (y = 2; y < 16; y += 4) { t.rect(5, y, 6, 1, C.hi); t.rect(5, y + 1, 6, 1, C.lo); } put(p, 89, t, P1);
  t = T16(); t.rect(7, 9, 2, 7, hex('#561D00')); t.rect(2, 2, 12, 8, hex('#994E00')); t.rect(2, 2, 12, 1, hex('#EA9E22')); t.rect(2, 2, 1, 8, hex('#EA9E22')); t.rect(2, 9, 12, 1, hex('#561D00')); t.rect(13, 2, 1, 8, hex('#561D00')); t.rect(4, 4, 8, 1, hex('#EA9E22')); t.rect(4, 6, 6, 1, hex('#EA9E22')); put(p, 90, t);
  t = T16(); for (x = 1; x < 16; x += 5) { t.rect(x, 0, 3, 16, GY); t.rect(x, 0, 1, 16, LG); t.rect(x + 2, 0, 1, 16, GYD); } t.rect(0, 7, 16, 2, GYD); t.rect(0, 7, 16, 1, GY); put(p, 91, t);
  t = T16(); stone(t, 0, 0, 16, 16, { base: hex('#6C0600'), hi: hex('#B53120'), lo: BLACK, gap: BLACK }); for (y = 3; y < 14; y += 4) { t.rect(1, y, 13, 1, BLACK); t.rect(1, y + 1, 13, 1, hex('#B53120')); } t.rect(6, 6, 4, 4, hex('#F7D8A5')); put(p, 92, t);
  t = T16(); stone(t, 0, 0, 16, 16, { base: GYD, hi: LG, lo: BLACK, gap: BLACK }); t.ell(8, 6, 3, 3, hex('#5CE430')); t.rect(7, 8, 2, 5, hex('#5CE430')); t.set(8, 6, BLACK); t.rect(9, 11, 2, 1, hex('#5CE430')); put(p, 93, t);
  t = T16(); t.rect(2, 4, 6, 1, LG); t.rect(9, 11, 5, 1, GY); put(p, 94, t);
  /* liquids are solid colour with a few ripple marks, drawn behind the tank and the pilot */
  t = T16(); t.rect(0, 0, 16, 16, C.w1); t.rect(3, 5, 3, 1, C.w2); t.rect(10, 12, 3, 1, C.w2); put(p, 96, t);
  for (f = 0; f < 2; f++) { t = T16(); t.rect(0, 3, 16, 13, C.w1); for (x = 0; x < 16; x++) { y = ((x + f * 4) % 8) < 4 ? 0 : 1; t.set(x, 2 + y, C.w3); t.set(x, 3 + y, C.w2); } t.rect(4 + f * 5, 9, 3, 1, C.w2); put(p, 97 + f, t); }
  var MG = hex('#B53120'), MG2 = hex('#EA9E22'), MG3 = hex('#F7D8A5');
  for (f = 0; f < 2; f++) {
    t = T16(); t.rect(0, 0, 16, 16, MG); for (i = 0; i < 4; i++) { x = (i * 7 + f * 3) % 13; y = (i * 5 + f * 2) % 13; t.rect(x, y, 3, 1, MG2); } t.set(4 + f * 6, 9, MG3); put(p, 99 + f, t);
    t = T16(); t.rect(0, 3, 16, 13, MG); for (x = 0; x < 16; x++) { y = ((x + f * 4) % 8) < 4 ? 0 : 1; t.set(x, 1 + y, MG3); t.set(x, 2 + y, MG2); t.set(x, 3 + y, MG2); } t.rect(3 + f * 5, 8, 3, 1, MG2); put(p, 101 + f, t);
  }
  t = T16(); t.rect(0, 0, 16, 16, hex('#EA9E22')); t.rect(2, 2, 3, 1, hex('#F7D8A5')); t.rect(2, 3, 1, 2, hex('#F7D8A5')); t.rect(9, 8, 4, 1, hex('#F7D8A5')); t.rect(0, 15, 16, 1, hex('#994E00')); t.rect(15, 0, 1, 16, hex('#994E00')); put(p, 103, t);
  for (i = 0; i < 4; i++) for (f = 0; f < 2; f++) { // currents: left, right, up, down
    t = T16(); t.rect(0, 0, 16, 16, C.w1); var d = [[-1, 0], [1, 0], [0, -1], [0, 1]][i], cx = 8 + d[0] * (f ? 3 : -2), cy = 8 + d[1] * (f ? 3 : -2);
    t.set(cx, cy, C.w3); t.set(cx - d[0] + d[1], cy - d[1] + d[0], C.w3); t.set(cx - d[0] - d[1], cy - d[1] - d[0], C.w3); t.set(cx - d[0] * 2 + d[1] * 2, cy - d[1] * 2 + d[0] * 2, C.w2); t.set(cx - d[0] * 2 - d[1] * 2, cy - d[1] * 2 - d[0] * 2, C.w2); put(p, 104 + i * 2 + f, t);
  }
  /* conveyors: right then left, four frames each */
  for (i = 0; i < 2; i++) for (f = 0; f < 4; f++) {
    t = T16(); t.rect(0, 0, 16, 5, GYD); t.rect(0, 0, 16, 1, hex('#BCBE00')); t.rect(0, 5, 16, 11, BLACK);
    for (x = 0; x < 16; x += 4) { var sx = (x + (i ? -f : f) + 16) % 16; t.set(sx, 2, hex('#BCBE00')); t.set((sx + (i ? -1 : 1) + 16) % 16, 3, hex('#BCBE00')); t.set((sx + (i ? -1 : 1) + 16) % 16, 1, hex('#BCBE00')); }
    t.ell(4, 10.5, 3.2, 3.2, GY); t.ell(12, 10.5, 3.2, 3.2, GY); t.ell(4, 10.5, 1.4, 1.4, BLACK); t.ell(12, 10.5, 1.4, 1.4, BLACK); t.set(3 + ((f + i) % 2) * 2, 8, GYD); t.set(11 + ((f + i) % 2) * 2, 8, GYD); put(p, 112 + i * 4 + f, t);
  }
  /* dungeon door: a small dark doorway with a lit lintel; the tile above gets a matching arch */
  t = T16(); t.rect(1, 0, 14, 16, C.base); t.rect(1, 0, 1, 16, C.hi); t.rect(14, 0, 1, 16, C.lo); t.rect(3, 1, 10, 15, BLACK); t.rect(3, 1, 10, 1, CY); t.rect(11, 9, 1, 2, CY); put(p, 120, t, [C.base, C.hi, CY]);
  t = T16(); t.rect(1, 9, 14, 7, C.base); t.rect(1, 9, 14, 1, C.hi); t.rect(1, 9, 1, 7, C.hi); t.rect(14, 9, 1, 7, C.lo); t.rect(5, 11, 6, 3, BLACK); t.rect(6, 12, 4, 1, CY); t.set(3, 12, CY); t.set(12, 12, CY); put(p, 137, t, [C.base, C.hi, CY]);
  for (f = 0; f < 2; f++) { t = T16(); t.rect(0, 0, 16, 16, BLACK); for (y = 0; y < 16; y += 4) t.rect(0, (y + f * 2) % 16, 16, 1, CYD); for (i = 0; i < 3; i++) { t.set(3 + i * 5, (5 + i * 4 + f * 6) % 16, CYH); t.set(4 + i * 5, (6 + i * 4 + f * 6) % 16, CY); } put(p, 121 + f, t); }
  for (f = 0; f < 2; f++) { t = T16(); t.rect(7, 7, 2, 9, GY); t.rect(7, 7, 1, 9, LG); t.rect(4, 14, 8, 2, GY); t.rect(4, 14, 8, 1, LG); t.ell(8, 4.5, 3.5, 3.5, f ? hex('#5CE430') : GY); t.ell(8, 4.5, 2, 2, f ? hex('#BDF4AB') : GYD); t.set(7, 3, f ? WHITE : LG); put(p, 123 + f, t, f ? [GY, hex('#5CE430'), hex('#BDF4AB')] : [GY, LG, GYD]); }
  for (f = 0; f < 2; f++) { t = T16(); stone(t, 0, 0, 16, 16, STEEL); t.rect(3, 3, 10, 10, BLACK); t.ell(8, 8, 3.5, 3.5, f ? CY : hex('#002A88')); t.rect(7, 6, 2, 4, f ? WHITE : hex('#155FD9')); put(p, 125 + f, t, f ? [STEEL.base, CY, WHITE] : [STEEL.base, hex('#002A88'), hex('#155FD9')]); }
  t = T16(); t.rect(5, 12, 6, 4, GY); t.rect(5, 12, 6, 1, LG); t.line(8, 12, 4, 4, LG); t.line(9, 12, 5, 4, GY); t.ell(4, 3.5, 2, 2, hex('#B53120')); put(p, 127, t);
  return p;
};

/* ---------- overhead (dungeon) tileset: dark slab floors in one colour per region, bright walls with a front face ---------- */
BM.DCELL = { FLOOR: 0, WALL: 2, WALLFACE: 3, PIT: 4, PITTOP: 5, SPIKE: 6, CRACK: 8, BLOCK: 9, CAPG: 10, CAPP: 11, ICE: 12, HONEY: 13, WATER: 14,
  BRIDGE: 15, CONV: 16, LAVA: 24, EXIT: 26, LOCK: 27, BDOOR: 28, SWITCH: 29, GATE: 31, LEVER: 32, SIGN: 34 };
BM.makeDungeonTileset = function (region) {
  var th = TH[region], C = cols(th), key = th.key, p = new Pix(256, 48), f, i, x, y, t, FL = hex(th.floor), FH = hex(th.fh), FD = FL;
  var P1 = key === 'ember' ? [C.base, C.hi, C.acc] : [C.base, C.hi, C.lo], GY = hex('#666666'), LG = hex('#ADADAD'), GYD = hex('#4F4F4F');
  /* the floor is a dark slab with a black seam and a lit corner; one slab in four carries a small cross mark */
  function floor(v) { var q = T16(); q.rect(0, 0, 16, 16, FL); q.rect(0, 15, 16, 1, BLACK); q.rect(15, 0, 1, 16, BLACK); q.set(0, 0, FH); q.set(1, 0, FH); q.set(0, 1, FH); if (v) { q.rect(6, 7, 3, 1, BLACK); q.rect(7, 6, 1, 3, BLACK); } return q; }
  put(p, 0, floor(0)); put(p, 1, floor(1));
  t = T16(); pattern(t, key, C, 0); t.rect(0, 0, 16, 1, C.hi); t.rect(0, 0, 1, 16, C.hi); put(p, 2, t, P1);
  t = T16(); pattern(t, key, C, 1); t.rect(0, 0, 16, 1, C.hi); t.rect(0, 9, 16, 1, C.lo); t.rect(0, 10, 16, 5, C.lo); for (x = 3; x < 16; x += 4) t.rect(x, 10, 1, 5, BLACK); t.rect(0, 15, 16, 1, BLACK); if (key === 'ember') { t.rect(0, 10, 16, 5, C.base); for (y = 10; y < 15; y++) for (x = 0; x < 16; x++) if ((x + y) & 1) t.set(x, y, BLACK); } put(p, 3, t, P1);
  t = T16(); t.rect(0, 0, 16, 16, BLACK); put(p, 4, t);
  t = T16(); t.rect(0, 0, 16, 16, BLACK); t.rect(0, 0, 16, 2, FD); for (x = 0; x < 16; x += 2) t.set(x, 2, FD); for (x = 1; x < 16; x += 4) t.set(x, 4, FD); put(p, 5, t);
  for (f = 0; f < 2; f++) { t = floor(0); for (i = 0; i < 4; i++) { x = 2 + (i % 2) * 8; y = 3 + (i >> 1) * 8; t.rect(x, y + 2, 4, 2, BLACK); if (f) { t.rect(x + 1, y - 2, 2, 5, WHITE); t.rect(x, y + 1, 4, 2, hex('#EA9E22')); } } put(p, 6 + f, t, f ? [FL, WHITE, hex('#EA9E22')] : [FL, FH, GY]); }
  t = T16(); pattern(t, key, { base: C.mid, hi: C.base, lo: BLACK, gap: BLACK }, 1); t.rect(0, 0, 16, 1, C.base); t.line(9, 1, 6, 6, BLACK); t.line(6, 6, 10, 8, BLACK); t.line(10, 8, 6, 14, BLACK); t.line(3, 4, 5, 6, BLACK); t.line(12, 9, 13, 13, BLACK); put(p, 8, t);
  var WOOD = { base: hex('#994E00'), hi: hex('#EA9E22'), lo: hex('#561D00'), gap: BLACK };
  t = T16(); stone(t, 0, 0, 16, 16, WOOD); t.rect(2, 2, 11, 1, WOOD.lo); t.rect(2, 12, 11, 1, WOOD.hi); t.line(3, 3, 11, 11, WOOD.lo); t.line(11, 3, 3, 11, WOOD.lo); t.line(4, 3, 12, 11, WOOD.hi); put(p, 9, t);
  for (f = 0; f < 2; f++) { t = T16(); stone(t, 0, 0, 16, 16, { base: GY, hi: LG, lo: GYD, gap: BLACK }); t.rect(3, 3, 9, 9, BLACK); if (f) { t.rect(6, 4, 3, 7, hex('#5CE430')); t.rect(4, 6, 7, 3, hex('#5CE430')); } else { t.rect(4, 4, 7, 7, hex('#E4E594')); t.rect(6, 6, 3, 1, BLACK); t.rect(6, 6, 1, 3, BLACK); t.rect(6, 8, 3, 1, BLACK); t.rect(8, 7, 1, 2, BLACK); } put(p, 10 + f, t, [GY, LG, f ? hex('#5CE430') : hex('#E4E594')]); }
  t = T16(); t.rect(0, 0, 16, 16, hex('#64B0FF')); t.line(2, 12, 12, 2, WHITE); t.line(3, 12, 13, 2, WHITE); t.line(8, 14, 14, 8, WHITE); t.rect(0, 15, 16, 1, hex('#155FD9')); t.rect(15, 0, 1, 16, hex('#155FD9')); put(p, 12, t);
  t = floor(0); t.ell(8, 8, 7, 6, hex('#EA9E22')); t.ell(8, 8, 5.5, 4.5, hex('#F7D8A5')); t.ell(9, 9, 4.5, 3.5, hex('#EA9E22')); put(p, 13, t, [hex('#EA9E22'), hex('#F7D8A5'), FD]);
  t = T16(); t.rect(0, 0, 16, 16, hex('#155FD9')); t.rect(2, 4, 5, 1, hex('#64B0FF')); t.rect(9, 11, 5, 1, hex('#64B0FF')); t.rect(0, 15, 16, 1, hex('#002A88')); put(p, 14, t);
  t = T16(); t.rect(0, 0, 16, 16, BLACK); t.rect(0, 1, 16, 14, WOOD.base); for (x = 0; x < 16; x += 4) t.rect(x + 3, 1, 1, 14, WOOD.lo); t.rect(0, 1, 16, 1, WOOD.hi); t.rect(0, 14, 16, 1, WOOD.lo); put(p, 15, t);
  for (i = 0; i < 4; i++) for (f = 0; f < 2; f++) { // conveyor floors: left, right, up, down
    t = T16(); t.rect(0, 0, 16, 16, GYD); t.rect(0, 0, 16, 1, GY); t.rect(0, 15, 16, 1, BLACK);
    var d = [[-1, 0], [1, 0], [0, -1], [0, 1]][i];
    for (var k = 0; k < 2; k++) { var px = 8 + d[0] * ((k * 8 + f * 4) % 16 - 8) + (d[0] ? 0 : (k ? 3 : -4)), py = 8 + d[1] * ((k * 8 + f * 4) % 16 - 8) + (d[1] ? 0 : (k ? 3 : -4)); t.set(px, py, hex('#BCBE00')); t.set(px - d[0] + d[1], py - d[1] + d[0], hex('#BCBE00')); t.set(px - d[0] - d[1], py - d[1] - d[0], hex('#BCBE00')); }
    put(p, 16 + i * 2 + f, t);
  }
  for (f = 0; f < 2; f++) { t = T16(); t.rect(0, 0, 16, 16, hex('#B53120')); for (i = 0; i < 4; i++) { x = (i * 7 + f * 3) % 13; y = (i * 5 + f * 2) % 13; t.rect(x, y, 3, 1, hex('#EA9E22')); } t.set(4 + f * 6, 9, hex('#F7D8A5')); put(p, 24 + f, t); }
  t = T16(); t.rect(0, 0, 16, 16, BLACK); t.rect(1, 1, 14, 14, hex('#00404D')); for (y = 3; y < 14; y += 3) t.rect(3, y, 10, 1, hex('#007C8D')); t.rect(7, 2, 2, 12, hex('#48CDDE')); t.rect(5, 10, 6, 1, hex('#48CDDE')); t.rect(6, 11, 4, 1, hex('#48CDDE')); put(p, 26, t);
  t = T16(); stone(t, 0, 0, 16, 16, { base: hex('#155FD9'), hi: hex('#64B0FF'), lo: hex('#002A88'), gap: BLACK }); t.ell(8, 6.5, 2.5, 2.5, hex('#64B0FF')); t.rect(7, 8, 2, 4, hex('#64B0FF')); t.set(8, 6, hex('#002A88')); put(p, 27, t);
  t = T16(); stone(t, 0, 0, 16, 16, { base: hex('#6C0600'), hi: hex('#B53120'), lo: BLACK, gap: BLACK }); for (y = 3; y < 14; y += 4) t.rect(1, y, 13, 1, BLACK); t.rect(6, 5, 4, 6, hex('#F7D8A5')); put(p, 28, t);
  for (f = 0; f < 2; f++) { t = floor(0); t.rect(3, 3, 10, 10, GY); t.rect(3, 3, 10, 1, LG); t.rect(3, 12, 10, 1, BLACK); t.rect(5, 5, 6, 6, f ? hex('#5CE430') : hex('#B53120')); put(p, 29 + f, t, [FL, LG, f ? hex('#5CE430') : hex('#B53120')]); }
  t = T16(); for (x = 1; x < 16; x += 5) { t.rect(x, 0, 3, 16, GY); t.rect(x, 0, 1, 16, LG); t.rect(x + 2, 0, 1, 16, GYD); } t.rect(0, 7, 16, 2, GYD); put(p, 31, t);
  for (f = 0; f < 2; f++) { t = floor(0); t.rect(4, 11, 8, 4, GY); t.rect(4, 11, 8, 1, LG); t.line(8, 11, f ? 12 : 4, 4, LG); t.ell(f ? 12 : 4, 3.5, 2, 2, f ? hex('#5CE430') : hex('#B53120')); put(p, 32 + f, t, [FL, LG, f ? hex('#5CE430') : hex('#B53120')]); }
  t = floor(0); t.rect(7, 9, 2, 6, hex('#561D00')); t.rect(2, 2, 12, 8, hex('#994E00')); t.rect(2, 2, 12, 1, hex('#EA9E22')); t.rect(2, 9, 12, 1, hex('#561D00')); t.rect(4, 4, 8, 1, hex('#EA9E22')); t.rect(4, 6, 6, 1, hex('#EA9E22')); put(p, 34, t, [hex('#994E00'), hex('#EA9E22'), FL]);
  return p;
};

/* full-screen dither patterns in one colour, used instead of fades and tints: level 1 = a quarter of the pixels, 2 = half, 3 = three quarters */
BM.makePattern = function (level, colour) {
  var p = new Pix(768, 432), c = hex(colour || '#000000'), x, y; p.hr = true;   // drawn at real-pixel size, so the dither is fine
  for (y = 0; y < 432; y++) for (x = 0; x < 768; x++) if (level === 1 ? (!(x & 1) && !(y & 1)) : level === 2 ? !((x + y) & 1) : ((x & 1) || (y & 1))) p.d[y * 768 + x] = c;
  return p;
};
/* thin scanlines for those who like them (an option, off by default; the one effect that is not a palette colour) */
BM.makeScanlines = function () { var p = new Pix(768, 432), y; p.hr = true; for (y = 2; y < 432; y += 4) p.rect(0, y, 768, 2, BM.withA(BLACK, 46)); return p; };

/* a backdrop is made of 16 x 16 tiles too: each one is held to three colours plus black */
function cellLimit(p, n) {
  for (var cy = 0; cy < p.h; cy += 16) for (var cx = 0; cx < p.w; cx += 16) {
    var h = Math.min(16, p.h - cy), c = p.sub(cx, cy, 16, h).limit(n || 3, true);
    for (var y = 0; y < h; y++) for (var x = 0; x < 16; x++) p.d[(cy + y) * p.w + cx + x] = c.d[y * 16 + x];
  }
  return p;
}
/* ---------- backdrops: far (opaque, its shapes dithered so they sit back) and near (solid shapes), 256 x 216 each, on black ---------- */
BM.makeBackground = function (region) {
  var th = TH[region], C = cols(th), far = new Pix(256, 216), near = new Pix(256, 216), r = rnd(region * 7919 + 5), i, x, y, h, w, k = th.key, A = C.far, B = C.near, MARK = 0xff030201;
  far.rect(0, 0, 256, 216, BLACK);
  function tooth(p, col, n, hmax, top) { for (var j = 0; j < n; j++) { var sx = (r() * 256) | 0, sh = 10 + (r() * hmax) | 0, sw = 4 + (r() * 10) | 0; for (var yy = 0; yy < sh; yy++) { var ww = Math.max(1, (sw * (1 - yy / sh)) | 0); for (var xx = -ww; xx <= ww; xx++) p.set((sx + xx + 256) % 256, top ? yy : 215 - yy, col); } } }
  /* far shapes are drawn in a marker colour first, then turned into a half dither of the far tone */
  if (k === 'root') {
    tooth(far, MARK, 10, 56, true); tooth(far, MARK, 7, 40, false);
    for (i = 0; i < 7; i++) { x = (r() * 256) | 0; h = 60 + (r() * 110) | 0; for (y = 0; y < h; y++) near.set((x + Math.round(Math.sin(y / 9 + i) * 3) + 256) % 256, y, B); if (i % 2) { near.ell(x, h, 2.5, 2.5, hex('#0B4800')); near.set(x, h - 1, hex('#388700')); } }
    for (i = 0; i < 5; i++) { x = (r() * 256) | 0; y = 40 + (r() * 120) | 0; near.ell(x, y, 1.6, 1.6, hex('#EA9E22')); near.set(x, y, hex('#F7D8A5')); }
  } else if (k === 'rust') {
    for (x = 0; x < 256; x += 64) { far.rect(x + 4, 62, 10, 154, MARK); far.rect(x + 50, 62, 10, 154, MARK); for (i = 0; i < 24; i++) { h = Math.round(Math.sqrt(1 - Math.pow((i - 11.5) / 12, 2)) * 26); far.rect(x + 14 + i * 1.5, 62 - h + 26, 2, 3, MARK); } far.rect(x, 52, 64, 4, MARK); }
    for (i = 0; i < 4; i++) { x = 20 + i * 61; h = 50 + (r() * 80) | 0; for (y = 0; y < h; y += 3) near.rect(x + (y % 2), y, 2, 2, B); near.rect(x - 2, h, 6, 5, B); }
  } else if (k === 'ember') {
    tooth(far, MARK, 10, 60, true); tooth(far, MARK, 10, 70, false); tooth(near, B, 5, 80, false); tooth(near, B, 4, 40, true);
    for (y = 186; y < 216; y++) for (x = 0; x < 256; x++) if (!(x & 3) && !(y & 3) && ((x + y) & 4)) near.set(x, y, hex('#B53120'));
    for (i = 0; i < 20; i++) near.set((r() * 256) | 0, (r() * 216) | 0, i % 3 ? hex('#B53120') : hex('#EA9E22'));
  } else if (k === 'frost') {
    tooth(far, MARK, 14, 70, true); tooth(far, MARK, 8, 90, false); tooth(near, B, 6, 40, true);
    for (i = 0; i < 46; i++) near.set((r() * 256) | 0, (r() * 216) | 0, i % 4 ? hex('#155FD9') : WHITE);
    for (i = 0; i < 4; i++) { x = (r() * 240) | 0; y = 60 + (r() * 100) | 0; near.line(x, y + 30, x + 6, y, B); near.line(x + 6, y, x + 12, y + 30, B); near.line(x + 6, y, x + 6, y + 30, hex('#155FD9')); near.line(x + 3, y + 15, x + 6, y + 8, hex('#155FD9')); }
  } else if (k === 'drown') {
    for (i = 0; i < 5; i++) { x = i * 52 + 8; w = 12 + (r() * 8) | 0; h = 70 + (r() * 90) | 0; far.rect(x, 216 - h, w, h, MARK); far.rect(x - 2, 216 - h, w + 4, 5, MARK); }
    for (i = 0; i < 24; i++) { x = (r() * 256) | 0; y = (r() * 216) | 0; near.set(x, y, hex('#48CDDE')); if (i % 4 === 0) { near.set(x + 1, y, hex('#007C8D')); near.set(x, y + 1, hex('#007C8D')); } }
    for (i = 0; i < 6; i++) { x = (r() * 256) | 0; near.ell(x, 214, 5, 8 + r() * 10, B); near.ell(x + 4, 212, 3, 6, hex('#B71E7B')); }
  } else if (k === 'gloom') {
    for (i = 0; i < 5; i++) { y = 20 + i * 42; far.rect(0, y, 256, 6, MARK); for (x = 10 + i * 13; x < 256; x += 60) far.rect(x, y - 2, 4, 10, MARK); }
    for (i = 0; i < 4; i++) { x = 30 + i * 62; far.rect(x, 0, 7, 216, MARK); }
    for (i = 0; i < 3; i++) { x = 40 + i * 85; y = 60 + (r() * 100) | 0; var rr = 14 + (r() * 10) | 0; for (var an = 0; an < 64; an++) { var ca = Math.cos(an / 64 * 6.283), sa = Math.sin(an / 64 * 6.283); near.set(x + ca * rr, y + sa * rr, B); near.set(x + ca * (rr - 1), y + sa * (rr - 1), B); if (an % 8 === 0) near.rect(x + ca * (rr + 2) - 1, y + sa * (rr + 2) - 1, 3, 3, B); } near.ell(x, y, 3, 3, B); }
    for (x = 0; x < 256; x += 16) near.rect(x, 208, 8, 3, hex('#6B6D00'));
  } else if (k === 'hive') {
    for (y = 0; y < 216; y += 18) for (x = (y / 18 % 2) * 10; x < 256; x += 20) { far.line(x, y + 4, x + 5, y, MARK); far.line(x + 5, y, x + 14, y, MARK); far.line(x + 14, y, x + 19, y + 4, MARK); far.line(x, y + 4, x, y + 13, MARK); }
    for (i = 0; i < 9; i++) { x = (r() * 256) | 0; y = (r() * 216) | 0; near.ell(x, y, 2, 1.5, hex('#7527FE')); }
    tooth(near, B, 6, 50, true); tooth(near, B, 4, 30, false);
  } else {
    for (y = 0; y < 216; y += 24) far.rect(0, y, 256, 1, MARK); for (x = 0; x < 256; x += 32) far.rect(x, 0, 1, 216, MARK);
    for (i = 0; i < 12; i++) { x = ((r() * 8) | 0) * 32 + 12; y = ((r() * 9) | 0) * 24 + 8; near.rect(x, y, 8, 3, i % 3 ? hex('#007C8D') : hex('#6C0600')); near.rect(x, y, 3, 1, i % 3 ? hex('#48CDDE') : hex('#B53120')); }
    for (i = 0; i < 6; i++) { x = (r() * 256) | 0; h = 50 + (r() * 120) | 0; for (y = 0; y < h; y++) { near.set((x + Math.round(Math.sin(y / 7 + i) * 4) + 256) % 256, 215 - y, hex('#005200')); near.set((x + 1 + Math.round(Math.sin(y / 7 + i) * 4) + 256) % 256, 215 - y, hex('#0C9300')); } near.ell(x, 215 - h, 3, 3, hex('#5CE430')); }
  }
  return { far: far, near: near, A: A, MARK: MARK, thin: k === 'hive' || k === 'core' };   // the far shapes are still in the marker colour; they are dithered at double size below
};

/* ================= double resolution =================
   Everything above draws at 16 px. Object tiles (doors, spikes, liquids...) are those drawings doubled with Scale2x.
   Terrain, the part of the screen you look at most, is drawn again here natively at 32 x 32: more courses of smaller
   blocks, two-step bevels, wear that differs block to block, proper caps and broken undersides.
   Colour rule at this size: every 16 x 16 quarter of a tile keeps to four console colours plus black. */
var loSide = BM.makeTileset, loDun = BM.makeDungeonTileset, loBack = BM.makeBackground;
function up(lo) {
  var p = new Pix(lo.w * 2, lo.h * 2), cx, cy, x, y; p.hr = true;
  for (cy = 0; cy + 16 <= lo.h; cy += 16) for (cx = 0; cx < lo.w; cx += 16) { var c = lo.sub(cx, cy, 16, 16).x2(true); for (y = 0; y < 32; y++) for (x = 0; x < 32; x++) p.d[(cy * 2 + y) * p.w + cx * 2 + x] = c.d[y * 32 + x]; }
  return p;
}
function T32() { return new Pix(32, 32); }
function putHi(sheet, n, t, top, bot) {
  t = t.nes(); var a = t.sub(0, 0, 32, 16), b = t.sub(0, 16, 32, 16), ox = (n % 16) * 32, oy = ((n / 16) | 0) * 32, x, y;
  a = top ? a.fit(top) : a.limit(4, true); b = (bot || top) ? b.fit(bot || top) : b.limit(4, true);
  for (y = 0; y < 16; y++) for (x = 0; x < 32; x++) { sheet.d[(oy + y) * sheet.w + ox + x] = a.d[y * 32 + x]; sheet.d[(oy + 16 + y) * sheet.w + ox + x] = b.d[y * 32 + x]; }
}
/* one block: a two-step bevel, a black seam, and a little wear that differs from block to block */
function block(t, x, y, w, h, C, o, r) {
  var i, n, sx, sy;
  t.rect(x, y, w, h, BLACK); w--; h--;
  t.rect(x, y, w, h, C.base);
  t.rect(x, y, w, 1, C.hi); t.rect(x, y, 1, h, C.hi);
  t.rect(x + 1, y + 1, Math.max(1, (w * 0.55) | 0), 1, C.hi); t.rect(x + 1, y + 1, 1, Math.max(1, (h * 0.5) | 0), C.hi);
  t.rect(x, y + h - 1, w, 1, C.lo); t.rect(x + w - 1, y, 1, h, C.lo);
  t.rect(x + ((w * 0.4) | 0), y + h - 2, w - ((w * 0.4) | 0), 1, C.lo); t.rect(x + w - 2, y + ((h * 0.45) | 0), 1, h - ((h * 0.45) | 0), C.lo);
  if (o.round) { t.set(x, y, BLACK); t.set(x + w - 1, y, BLACK); t.set(x, y + h - 1, BLACK); t.set(x + w - 1, y + h - 1, BLACK); t.set(x + 1, y + 1, C.hi); t.set(x + w - 2, y + h - 2, C.lo); }
  if (w < 6 || h < 6) return;
  n = ((w * h) / 30) | 0;
  for (i = 0; i < n; i++) { sx = x + 2 + ((r() * (w - 4)) | 0); sy = y + 2 + ((r() * (h - 4)) | 0); t.set(sx, sy, (sx - x) + (sy - y) > (w + h) / 2 || r() > 0.4 ? C.lo : C.hi); }
  if (r() < (o.crack || 0) && w > 8) { sx = x + 3 + ((r() * (w - 7)) | 0); for (i = 2; i < h - 2; i++) { t.set(sx, y + i, C.lo); if (r() < 0.5) sx = Math.max(x + 2, Math.min(x + w - 3, sx + (r() < 0.5 ? 1 : -1))); } }
}
var HLAY = {
  root: [[[0, 0, 13, 10], [13, 0, 10, 10], [23, 0, 9, 10], [0, 10, 8, 11], [8, 10, 13, 11], [21, 10, 11, 11], [0, 21, 12, 11], [12, 21, 9, 11], [21, 21, 11, 11]],
    [[0, 0, 9, 10], [9, 0, 12, 10], [21, 0, 11, 10], [0, 10, 12, 11], [12, 10, 9, 11], [21, 10, 11, 11], [0, 21, 7, 11], [7, 21, 14, 11], [21, 21, 11, 11]]],
  rust: [[[0, 0, 16, 8], [16, 0, 16, 8], [-8, 8, 16, 8], [8, 8, 16, 8], [24, 8, 16, 8], [0, 16, 16, 8], [16, 16, 16, 8], [-8, 24, 16, 8], [8, 24, 16, 8], [24, 24, 16, 8]],
    [[-8, 0, 16, 8], [8, 0, 16, 8], [24, 0, 16, 8], [0, 8, 16, 8], [16, 8, 16, 8], [-8, 16, 16, 8], [8, 16, 16, 8], [24, 16, 16, 8], [0, 24, 16, 8], [16, 24, 16, 8]]],
  ember: [[[0, 0, 7, 32], [7, 0, 9, 18], [7, 18, 9, 14], [16, 0, 8, 11], [16, 11, 8, 21], [24, 0, 8, 24], [24, 24, 8, 8]],
    [[0, 0, 9, 14], [0, 14, 9, 18], [9, 0, 7, 32], [16, 0, 9, 22], [16, 22, 9, 10], [25, 0, 7, 32]]],
  frost: [[[0, 0, 32, 16], [0, 16, 18, 16], [18, 16, 14, 16]], [[0, 0, 14, 16], [14, 0, 18, 16], [0, 16, 32, 16]]],
  drown: [[[0, 0, 16, 16], [16, 0, 16, 16], [0, 16, 16, 16], [16, 16, 16, 16]], [[0, 0, 32, 10], [0, 10, 16, 22], [16, 10, 16, 22]]],
  gloom: [[[0, 0, 32, 32]], [[0, 0, 32, 16], [0, 16, 32, 16]]],
  hive: [[[0, 0, 11, 11], [11, 0, 11, 11], [22, 0, 10, 11], [-5, 11, 11, 11], [6, 11, 11, 11], [17, 11, 11, 11], [28, 11, 11, 11], [0, 22, 11, 10], [11, 22, 11, 10], [22, 22, 10, 10]],
    [[-5, 0, 11, 11], [6, 0, 11, 11], [17, 0, 11, 11], [28, 0, 11, 11], [0, 11, 11, 11], [11, 11, 11, 11], [22, 11, 10, 11], [-5, 22, 11, 10], [6, 22, 11, 10], [17, 22, 11, 10], [28, 22, 11, 10]]],
  core: [[[0, 0, 32, 12], [0, 12, 20, 20], [20, 12, 12, 20]], [[0, 0, 16, 32], [16, 0, 16, 16], [16, 16, 16, 16]]]
};
/* a whole terrain tile: its blocks, then what makes the region's stone its own. quiet = inner rock, no extras */
function terrain(t, key, C, v, r, quiet) {
  var L = HLAY[key][v], i, x, y, o = { round: key === 'root' || key === 'hive' || key === 'drown', crack: key === 'ember' ? 0.45 : key === 'frost' ? 0.3 : key === 'gloom' || key === 'core' ? 0 : 0.18 };
  for (i = 0; i < L.length; i++) block(t, L[i][0], L[i][1], L[i][2], L[i][3], C, o, r);
  if (quiet) return;
  if (key === 'root') { for (i = 0; i < 3; i++) if (r() < 0.6) { x = 3 + ((r() * 25) | 0); y = 8 + ((r() * 20) | 0); t.set(x, y, C.acc); t.set(x + 1, y, C.acc); t.set(x, y + 1, C.acc); } }
  else if (key === 'rust') { for (i = 0; i < 2; i++) if (r() < 0.55) { x = 2 + ((r() * 28) | 0); y = ((r() * 4) | 0) * 8 + 2; t.rect(x, y, 1, 4, C.acc); t.set(x + 1, y + 1, C.acc); } }
  else if (key === 'ember') { if (v) { x = 10 + ((r() * 12) | 0); for (y = 2; y < 30; y++) { t.set(x, y, C.acc); if (r() < 0.4) x += r() < 0.5 ? 1 : -1; } } }
  else if (key === 'frost') { t.line(5, 12, 11, 6, C.hi); t.line(6, 12, 12, 6, C.hi); t.line(21, 27, 26, 22, C.hi); t.set(26, 5, C.hi); t.set(25, 5, C.hi); t.set(27, 5, C.hi); t.set(26, 4, C.hi); t.set(26, 6, C.hi); t.set(9, 23, C.acc); }
  else if (key === 'drown') {
    if (!v) for (i = 0; i < 2; i++) { x = i * 16; y = i * 16; t.rect(x + 4, y + 4, 8, 1, C.lo); t.rect(x + 4, y + 4, 1, 8, C.lo); t.rect(x + 4, y + 11, 7, 1, C.lo); t.rect(x + 10, y + 7, 1, 5, C.lo); t.rect(x + 7, y + 7, 4, 1, C.lo); t.set(x + 7, y + 8, C.lo); }
    else for (x = 3; x < 28; x += 6) { t.rect(x, 3, 3, 1, C.lo); t.rect(x, 3, 1, 4, C.lo); t.rect(x, 6, 5, 1, C.lo); }
  }
  else if (key === 'gloom') {
    if (!v) { for (i = 0; i < 4; i++) { x = i & 1 ? 27 : 3; y = i & 2 ? 27 : 3; t.rect(x, y, 2, 2, C.hi); t.set(x + 1, y + 1, C.lo); t.set(x + 2, y + 2, BLACK); } t.rect(8, 8, 17, 1, C.lo); t.rect(8, 8, 1, 17, C.lo); t.rect(8, 24, 17, 1, C.hi); t.rect(24, 8, 1, 17, C.hi); t.rect(11, 12, 6, 3, C.acc); t.rect(11, 12, 6, 1, C.hi); }
    else { for (x = 5; x < 28; x += 5) { t.rect(x, 20, 2, 8, BLACK); t.rect(x + 2, 20, 1, 8, C.hi); } t.rect(4, 4, 2, 2, C.hi); t.rect(26, 4, 2, 2, C.hi); t.rect(10, 5, 12, 1, C.lo); t.rect(10, 8, 12, 1, C.lo); }
  }
  else if (key === 'hive') { for (i = 0; i < L.length; i++) { x = L[i][0] + 4; y = L[i][1] + 4; t.rect(x, y, 3, 3, C.lo); t.set(x, y, C.base); t.set(x + 2, y + 2, BLACK); } }
  else {
    if (!v) { t.rect(21, 3, 8, 4, BLACK); t.rect(22, 4, 2, 2, C.acc); t.rect(25, 4, 3, 2, C.lo); t.rect(3, 15, 2, 2, C.lo); t.rect(3, 27, 2, 2, C.lo); t.rect(23, 16, 6, 1, C.lo); t.rect(23, 19, 6, 1, C.lo); t.rect(23, 22, 6, 1, C.lo); }
    else { t.rect(3, 4, 9, 3, BLACK); t.rect(4, 5, 3, 1, C.acc); t.rect(8, 5, 3, 1, C.lo); t.rect(19, 3, 2, 2, C.lo); t.rect(27, 3, 2, 2, C.lo); t.rect(19, 27, 2, 2, C.lo); t.rect(27, 27, 2, 2, C.lo); t.rect(4, 14, 8, 1, C.lo); t.rect(4, 24, 8, 1, C.lo); }
  }
}
/* what sits on an open top */
function capH(t, key, C, r) {
  var x, y, k, g;
  if (key === 'root') for (x = 0; x < 32; x++) { g = 4 + ((x * 7) % 5 < 2 ? 1 : 0) + (r() < 0.25 ? 2 : 0) + (r() < 0.08 ? 2 : 0); t.rect(x, 0, 1, g, C.cap); t.set(x, g, BLACK); t.set(x, 0, C.capHi); if ((x * 5) % 3) t.set(x, 1, C.capHi); if (r() < 0.14) t.set(x, 2, C.capHi); }
  else if (key === 'rust') { t.rect(0, 0, 32, 1, C.capHi); t.rect(0, 1, 32, 4, C.cap); t.rect(0, 5, 32, 1, BLACK); for (x = 3; x < 32; x += 8) { t.rect(x, 2, 2, 2, C.capHi); t.set(x + 1, 3, BLACK); } for (x = 0; x < 32; x++) if (r() < 0.12) t.set(x, 4, BLACK); }
  else if (key === 'ember') { t.rect(0, 0, 32, 1, C.capHi); t.rect(0, 1, 32, 2, C.cap); for (x = 0; x < 32; x++) { if ((x + ((x >> 2) & 1)) & 1) t.set(x, 3, C.cap); if (r() < 0.14) { g = 2 + ((r() * 5) | 0); t.rect(x, 3, 1, g, C.cap); t.set(x, 3, C.capHi); } } }
  else if (key === 'frost') for (x = 0; x < 32; x++) { g = 5 + Math.round(Math.sin(x / 2.6) * 1.5 + r() * 0.8); t.rect(x, 0, 1, g, C.cap); t.set(x, g - 1, C.capHi); if (x % 4 === 1) t.set(x, g - 2, C.capHi); if (r() < 0.06) t.rect(x, g, 1, 3, C.capHi); }
  else if (key === 'drown') { t.rect(0, 0, 32, 3, C.cap); for (x = 0; x < 32; x++) { if ((x * 5) % 7 < 3) t.set(x, 3, C.cap); if ((x * 3) % 5 === 0) { t.set(x, 0, C.capHi); t.set(x, 1, C.capHi); } if (r() < 0.1) t.rect(x, 3, 1, 2 + ((r() * 4) | 0), C.cap); } }
  else if (key === 'gloom') { for (y = 0; y < 7; y++) for (x = 0; x < 32; x++) t.set(x, y, ((x + y) >> 2) & 1 ? C.cap : BLACK); for (x = 0; x < 32; x++) if ((x >> 2) & 1) t.set(x, 0, C.capHi); t.rect(0, 7, 32, 1, BLACK); }
  else if (key === 'hive') { t.rect(0, 0, 32, 4, C.cap); t.rect(0, 0, 32, 1, C.capHi); for (k = 0; k < 4; k++) { x = 2 + k * 8 + ((r() * 3) | 0); g = 3 + ((r() * 6) | 0); t.rect(x, 4, 3, g, C.cap); t.set(x + 1, 4 + g, C.cap); t.set(x, 4 + g - 1, C.capHi); } }
  else { t.rect(0, 0, 32, 1, C.capHi); t.rect(0, 1, 32, 3, C.cap); t.rect(0, 4, 32, 1, BLACK); for (x = 7; x < 32; x += 8) t.rect(x, 1, 1, 3, BLACK); for (x = 2; x < 32; x += 8) t.rect(x, 2, 3, 1, C.capHi); }
}
/* finish the open sides. mask bit set = that neighbour is solid (0 up, 1 right, 2 down, 3 left) */
function edgeH(t, m, th, C, r) {
  var top = !(m & 1), right = !(m & 2), bot = !(m & 4), left = !(m & 8), x, y, d, k, seg, o = th.organic;
  if (left) { t.rect(0, 0, 1, 32, C.hi); for (y = 0; y < 32; y += 2) t.set(1, y, C.hi); }
  if (right) { t.rect(31, 0, 1, 32, BLACK); t.rect(30, 0, 1, 32, C.lo); for (y = 1; y < 32; y += 2) t.set(29, y, C.lo); }
  if (bot) {
    t.rect(0, 30, 32, 1, C.lo); t.rect(0, 31, 32, 1, BLACK); for (x = 0; x < 32; x += 2) t.set(x, 29, C.lo);
    if (o) for (x = 2; x < 30;) { d = (r() * 4) | 0; seg = 3 + ((r() * 4) | 0); for (k = 0; k < seg && x < 30; k++, x++) { for (y = 0; y < d; y++) t.set(x, 31 - y, 0); if (d) { t.set(x, 31 - d, BLACK); t.set(x, 30 - d, C.lo); } } }
  }
  if (top) capH(t, th.key, C, r);
  if (o) {
    var cut = function (cx, cy, sx, sy) { t.set(cx, cy, 0); t.set(cx + sx, cy, 0); t.set(cx + 2 * sx, cy, 0); t.set(cx, cy + sy, 0); t.set(cx + sx, cy + sy, 0); t.set(cx, cy + 2 * sy, 0); };
    if (top && left) cut(0, 0, 1, 1); if (top && right) cut(31, 0, -1, 1); if (bot && left) cut(0, 31, 1, -1); if (bot && right) cut(31, 31, -1, -1);
  }
}
BM.makeTileset = function (region) {
  var th = TH[region], C = cols(th), key = th.key, p = up(loSide(region)), m, v, t, r, x, i, g, f;
  var P1 = [C.base, C.hi, C.lo, C.acc], P2 = [C.cap, C.capHi, C.base, C.hi], G1 = hex('#0C9300'), G2 = hex('#BDF4AB');
  var MC = th.md ? { base: BLACK, hi: C.mid, lo: BLACK } : { base: C.mid, hi: C.mid, lo: BLACK };
  for (m = 0; m < 16; m++) {
    for (v = 0; v < 2; v++) { r = rnd(region * 977 + m * 31 + v * 7 + 3); t = T32(); terrain(t, key, C, v, r); edgeH(t, m, th, C, r); putHi(p, v * 16 + m, t, (m & 1) ? P1 : P2, P1); }
    r = rnd(region * 613 + m * 17 + 5); t = T32(); terrain(t, key, C, 0, r); edgeH(t, m | 1, th, C, r);       // the grass that drains tank power
    if (!(m & 1)) for (x = 0; x < 32; x++) { g = 5 + (x % 4 === 0 ? 2 : 0) + (r() < 0.2 ? 1 : 0); t.rect(x, 0, 1, g, G1); t.set(x, g, BLACK); t.set(x, 0, G2); if (x & 1) { t.set(x, 1, G2); t.set(x, 3, G2); } }
    putHi(p, 64 + m, t, (m & 1) ? P1 : [G1, G2, C.base, C.hi], P1);
  }
  for (v = 0; v < 2; v++) {
    r = rnd(region * 389 + v * 53 + 9);
    t = T32(); terrain(t, key, MC, v, r, true); putHi(p, 128 + v, t, [C.mid]);                                 // one tile in: dark blocks
    t = T32(); t.rect(0, 0, 32, 32, BLACK);                                                                    // deeper: black, with a few stones
    for (i = 0; i < 6; i++) { x = 2 + ((r() * 27) | 0); g = 2 + ((r() * 27) | 0); t.set(x, g, C.deep); if (r() < 0.6) t.set(x + 1, g, C.deep); if (r() < 0.3) t.set(x, g + 1, C.deep); }
    putHi(p, 130 + v, t, [C.deep]);
    t = T32(); terrain(t, key, MC, v, r, true); f = T16(); feature(f, key, v, C); t.blit(f.x2(), 0, 0); putHi(p, 138 + v, t);   // inner rock with a feature
  }
  t = T32(); t.rect(0, 0, 32, 2, C.capHi); t.rect(0, 2, 32, 2, C.cap); t.rect(0, 4, 32, 4, C.base); t.rect(0, 4, 32, 1, C.hi); t.rect(0, 7, 32, 1, C.lo); t.rect(0, 8, 32, 1, BLACK);   // one-way platform: planks on brackets
  for (x = 7; x < 32; x += 8) t.rect(x, 4, 1, 4, BLACK);
  for (i = 0; i < 2; i++) { x = i ? 24 : 4; t.rect(x, 9, 4, 5, C.base); t.rect(x, 9, 1, 5, C.hi); t.rect(x + 3, 9, 1, 5, C.lo); t.rect(x + 1, 14, 2, 1, C.lo); }
  putHi(p, 80, t, [C.cap, C.capHi, C.base, C.hi]);
  r = rnd(region * 211 + 1); t = T32(); terrain(t, key, C, 0, r, true); t.rect(0, 0, 32, 1, C.hi);                // cracked wall the Breaker can open
  t.line(18, 2, 12, 12, BLACK); t.line(19, 2, 13, 12, BLACK); t.line(12, 12, 20, 16, BLACK); t.line(20, 16, 12, 28, BLACK); t.line(21, 16, 13, 28, BLACK); t.line(6, 8, 10, 12, BLACK); t.line(24, 20, 26, 27, BLACK);
  putHi(p, 82, t, P1);
  return p;
};
BM.makeDungeonTileset = function (region) {
  var th = TH[region], C = cols(th), key = th.key, p = up(loDun(region)), FL = hex(th.floor), FH = hex(th.fh), P1 = [C.base, C.hi, C.lo, C.acc], r, t, v, x, y, i;
  function slab(x0, y0, w, h) {
    t.rect(x0, y0, w, h, FL); t.rect(x0, y0 + h - 1, w, 1, BLACK); t.rect(x0 + w - 1, y0, 1, h, BLACK); t.rect(x0, y0, 3, 1, FH); t.rect(x0, y0, 1, 3, FH);
    for (var n = (w * h) >> 6, k = 0; k < n; k++) t.set(x0 + 2 + ((r() * (w - 5)) | 0), y0 + 2 + ((r() * (h - 5)) | 0), r() < 0.5 ? FH : BLACK);
  }
  for (v = 0; v < 2; v++) {                                                                // floors: four small slabs, or one big one with a mark
    r = rnd(region * 131 + v * 19 + 2); t = T32();
    if (!v) { slab(0, 0, 16, 16); slab(16, 0, 16, 16); slab(0, 16, 16, 16); slab(16, 16, 16, 16); }
    else { slab(0, 0, 32, 32); t.rect(11, 11, 9, 1, FH); t.rect(11, 11, 1, 9, FH); t.rect(11, 20, 10, 1, BLACK); t.rect(20, 11, 1, 10, BLACK); t.rect(14, 15, 3, 1, BLACK); t.rect(15, 14, 1, 3, BLACK); }
    putHi(p, v, t, [FL, FH]);
  }
  r = rnd(region * 733 + 4); t = T32(); terrain(t, key, C, 0, r); t.rect(0, 0, 32, 1, C.hi); t.rect(0, 0, 1, 32, C.hi); putHi(p, 2, t, P1);   // wall, seen from above
  t = T32(); terrain(t, key, C, 1, r); t.rect(0, 0, 32, 1, C.hi);                                                                              // wall with its front face showing
  t.rect(0, 17, 32, 1, BLACK); t.rect(0, 18, 32, 12, key === 'ember' ? C.base : C.lo); for (x = 0; x < 32; x += 2) t.set(x, 18, C.base);
  for (x = 6; x < 32; x += 8) t.rect(x, 19, 1, 11, BLACK); for (y = 21; y < 30; y += 4) for (x = 2; x < 32; x += 8) t.set(x, y, BLACK);
  if (key === 'ember') for (y = 19; y < 30; y++) for (x = 0; x < 32; x++) if ((x + y) & 1) t.set(x, y, BLACK);
  t.rect(0, 30, 32, 2, BLACK); putHi(p, 3, t, P1);
  t = T32(); t.rect(0, 0, 32, 32, BLACK); t.rect(0, 0, 32, 3, FL); for (x = 0; x < 32; x += 2) t.set(x, 3, FL); for (x = 1; x < 32; x += 4) t.set(x, 5, FL); for (x = 3; x < 32; x += 8) t.set(x, 8, FL); putHi(p, 5, t, [FL]);   // the lip of a pit
  return p;
};
/* backdrops at double size: the 16 px shapes are doubled smoothly, the far ones become a fine one-pixel dither, and dust is added */
BM.makeBackground = function (region) {
  var b = loBack(region), far = b.far.x2(true), near = b.near.x2(true), r = rnd(region * 4099 + 11), w = far.w, h = far.h, x, y, i;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (far.d[y * w + x] === b.MARK) far.d[y * w + x] = (b.thin || !((x + y) & 1)) ? b.A : BLACK;
  for (i = 0; i < 160; i++) { x = (r() * w) | 0; y = (r() * h) | 0; if (far.d[y * w + x] === BLACK) far.d[y * w + x] = b.A; }
  far = cellLimit(far.nes(), 4); near = cellLimit(near.nes(), 4); far.hr = near.hr = true;
  return { far: far, near: near };
};
})();
