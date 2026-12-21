/* B-Master TankMan - sprites.js
   All art is made in code. This file holds the pixel-buffer library (Pix), the shared palette,
   the bitmap font, the tile and background generators and the sprite atlas builder.
   Terrain and backdrops are in tiles.js, the character art in sprites2.js. Pix has no page dependencies, so Node can render it. */
(function () {
'use strict';
var BM = window.BM = window.BM || {};

/* ---------- colours ---------- */
function hex(s) { // '#rrggbb' or '#rrggbbaa' -> packed ABGR (little-endian RGBA bytes)
  var r = parseInt(s.substr(1, 2), 16), g = parseInt(s.substr(3, 2), 16), b = parseInt(s.substr(5, 2), 16);
  var a = s.length >= 9 ? parseInt(s.substr(7, 2), 16) : 255;
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
function rgba(r, g, b, a) { return (((a === undefined ? 255 : a) << 24) | (b << 16) | (g << 8) | r) >>> 0; }
function mix(c1, c2, t) {
  var r = (c1 & 255) + (((c2 & 255) - (c1 & 255)) * t), g = ((c1 >> 8) & 255) + ((((c2 >> 8) & 255) - ((c1 >> 8) & 255)) * t),
    b = ((c1 >> 16) & 255) + ((((c2 >> 16) & 255) - ((c1 >> 16) & 255)) * t), a = (c1 >>> 24) + (((c2 >>> 24) - (c1 >>> 24)) * t);
  return rgba(r | 0, g | 0, b | 0, a | 0);
}
function shade(c, f) { return rgba(Math.min(255, (c & 255) * f) | 0, Math.min(255, ((c >> 8) & 255) * f) | 0, Math.min(255, ((c >> 16) & 255) * f) | 0, c >>> 24); }
function withA(c, a) { return ((c & 0xffffff) | (a << 24)) >>> 0; }
function rnd(seed) { var s = seed >>> 0 || 7; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
BM.hex = hex; BM.rgba = rgba; BM.mix = mix; BM.shade = shade; BM.withA = withA; BM.rnd = rnd;

/* The console palette: the 54 colours an 8-bit NES-class machine can show. Every pixel the game draws is one of these. */
BM.NES_HEX = ['#666666', '#002A88', '#1412A7', '#3B00A4', '#5C007E', '#6E0040', '#6C0600', '#561D00', '#333500', '#0B4800', '#005200', '#004F08', '#00404D', '#000000',
  '#ADADAD', '#155FD9', '#4240FF', '#7527FE', '#A01ACC', '#B71E7B', '#B53120', '#994E00', '#6B6D00', '#388700', '#0C9300', '#008F32', '#007C8D',
  '#FFFEFF', '#64B0FF', '#9290FF', '#C676FF', '#F36AFF', '#FE6ECC', '#FE8170', '#EA9E22', '#BCBE00', '#88D800', '#5CE430', '#45E082', '#48CDDE', '#4F4F4F',
  '#C0DFFF', '#D3D2FF', '#E8C8FF', '#FBC2FF', '#FEC4EA', '#FECCC5', '#F7D8A5', '#E4E594', '#CFEF96', '#BDF4AB', '#B3F3CC', '#B5EBF2', '#B8B8B8'];
BM.NES = BM.NES_HEX.map(hex);
function cdist(a, b) { var dr = (a & 255) - (b & 255), dg = ((a >> 8) & 255) - ((b >> 8) & 255), db = ((a >> 16) & 255) - ((b >> 16) & 255); return dr * dr * 3 + dg * dg * 4 + db * db * 2; }
function nearestOf(v, list) { var best = list[0], bd = 1e12; for (var i = 0; i < list.length; i++) { var d = cdist(v, list[i]); if (d < bd) { bd = d; best = list[i]; } } return best; }
var nesCache = {};
BM.nes = function (v) { var k = v & 0xffffff, c = nesCache[k]; if (c === undefined) c = nesCache[k] = nearestOf(k, BM.NES) & 0xffffff; return (c | 0xff000000) >>> 0; };
BM.nesHex = function (s) { var v = BM.nes(hex(s)); return '#' + [v & 255, (v >> 8) & 255, (v >> 16) & 255].map(function (n) { return (n < 16 ? '0' : '') + n.toString(16); }).join('').toUpperCase(); };
BM.cdist = cdist; BM.nearestOf = nearestOf;

/* shared 32-colour sprite palette, picked from the console palette. Sprite strings index it with 0-9 then a-v. */
BM.PAL_HEX = ['#000000', '#002A88', '#4F4F4F', '#666666', '#ADADAD', '#FFFEFF', '#561D00', '#994E00', '#F7D8A5', '#FECCC5',
  '#6C0600', '#B53120', '#EA9E22', '#BCBE00', '#E4E594', '#005200', '#0C9300', '#5CE430', '#007C8D', '#48CDDE',
  '#B5EBF2', '#155FD9', '#64B0FF', '#C0DFFF', '#5C007E', '#A01ACC', '#C676FF', '#FE6ECC', '#FEC4EA', '#6B6D00',
  '#BCBE00', '#4F4F4F'];
BM.PAL = BM.PAL_HEX.map(hex);
var PCH = '0123456789abcdefghijklmnopqrstuv';

/* ---------- Pix: a tiny RGBA pixel buffer ---------- */
function Pix(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
var PP = Pix.prototype;
PP.set = function (x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; };
PP.get = function (x, y) { return (x >= 0 && y >= 0 && x < this.w && y < this.h) ? this.d[y * this.w + x] : 0; };
PP.rect = function (x, y, w, h, c) { for (var yy = y; yy < y + h; yy++) for (var xx = x; xx < x + w; xx++) this.set(xx, yy, c); return this; };
PP.ell = function (cx, cy, rx, ry, c) { // filled ellipse; centre may sit on a half pixel
  for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(x, y, c);
  }
  return this;
};
PP.line = function (x0, y0, x1, y1, c) {
  x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
  var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
  for (;;) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; var e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return this;
};
PP.blit = function (s, dx, dy) { // copies every pixel that is not fully transparent
  for (var y = 0; y < s.h; y++) for (var x = 0; x < s.w; x++) { var c = s.d[y * s.w + x]; if (c >>> 24) this.set(dx + x, dy + y, c); }
  return this;
};
PP.clone = function () { var p = new Pix(this.w, this.h); p.d.set(this.d); return p; };
PP.flipH = function () { var p = new Pix(this.w, this.h); for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) p.d[y * this.w + (this.w - 1 - x)] = this.d[y * this.w + x]; return p; };
PP.flipV = function () { var p = new Pix(this.w, this.h); for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) p.d[(this.h - 1 - y) * this.w + x] = this.d[y * this.w + x]; return p; };
PP.rot = function () { // quarter turn clockwise
  var p = new Pix(this.h, this.w); for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) p.d[x * p.w + (this.h - 1 - y)] = this.d[y * this.w + x]; return p;
};
PP.map = function (fn) { var p = new Pix(this.w, this.h); for (var i = 0; i < this.d.length; i++) p.d[i] = this.d[i] >>> 24 ? fn(this.d[i], i % this.w, (i / this.w) | 0) : 0; return p; };
PP.tint = function (c) { return this.map(function (o) { return withA(c, o >>> 24); }); };
PP.outline = function (c) { // new buffer 2 px bigger each way with a 1 px outline
  var p = new Pix(this.w + 2, this.h + 2), x, y;
  for (y = 0; y < p.h; y++) for (x = 0; x < p.w; x++) {
    if (this.get(x - 1, y - 1) >>> 24) continue;
    if ((this.get(x - 2, y - 1) | this.get(x, y - 1) | this.get(x - 1, y - 2) | this.get(x - 1, y)) >>> 24) p.d[y * p.w + x] = c;
  }
  return p.blit(this, 1, 1);
};
/* Scale2x: doubles a picture and smooths its stair-steps without adding a colour.
   clamp = treat the outside as more of the edge pixel (tiles); otherwise the outside is empty (sprites) */
PP.x2 = function (clamp) {
  var w = this.w, h = this.h, s = this.d, p = new Pix(w * 2, h * 2), x, y;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    var E = s[y * w + x], B = y > 0 ? s[(y - 1) * w + x] : clamp ? E : 0, H = y < h - 1 ? s[(y + 1) * w + x] : clamp ? E : 0,
      D = x > 0 ? s[y * w + x - 1] : clamp ? E : 0, F = x < w - 1 ? s[y * w + x + 1] : clamp ? E : 0, i = y * 2 * w * 2 + x * 2;
    p.d[i] = D === B && B !== F && D !== H ? D : E; p.d[i + 1] = B === F && B !== D && F !== H ? F : E;
    p.d[i + w * 2] = D === H && D !== B && H !== F ? D : E; p.d[i + w * 2 + 1] = H === F && D !== H && B !== F ? F : E;
  }
  return p;
};
PP.scale = function (n) { var p = new Pix(this.w * n, this.h * n); for (var y = 0; y < p.h; y++) for (var x = 0; x < p.w; x++) p.d[y * p.w + x] = this.d[((y / n) | 0) * this.w + ((x / n) | 0)]; return p; };
PP.sub = function (x, y, w, h) { var p = new Pix(w, h); for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) p.d[yy * w + xx] = this.get(x + xx, y + yy); return p; };
PP.shift = function (dx, dy) { var p = new Pix(this.w, this.h); for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) { var c = this.d[y * this.w + x]; if (c >>> 24) p.set(x + dx, y + dy, c); } return p; };
/* snap every pixel to the console palette. there is no blending on such hardware, so half-transparent pixels become a dither of solid ones */
PP.nes = function () {
  var p = new Pix(this.w, this.h), x, y, i, v, a;
  for (y = 0; y < this.h; y++) for (x = 0; x < this.w; x++) {
    i = y * this.w + x; v = this.d[i]; a = v >>> 24; if (a < 40) continue;
    if (a < 110 ? ((x & 1) || (y & 1)) : a < 200 ? ((x + y) & 1) : false) continue;
    p.d[i] = BM.nes(v);
  }
  return p;
};
PP.colors = function () { var m = {}, out = [], i, v; for (i = 0; i < this.d.length; i++) { v = this.d[i]; if (v >>> 24) m[v] = (m[v] || 0) + 1; } for (var k in m) out.push([+k, m[k]]); return out; };
/* keep at most n colours: black if present (free = it does not count), the most common one, then whichever differ most from those kept.
   every other pixel moves to its nearest kept colour. this is how a 3-colour sprite or tile palette is enforced. */
PP.limit = function (n, free) {
  var cs = this.colors(), BLK = 0xff000000, kept = [], rest = [], i, k;
  if (cs.length <= n) return this;
  cs.sort(function (a, b) { return b[1] - a[1]; });
  for (i = 0; i < cs.length; i++) if (cs[i][0] === BLK) kept.push(BLK); else rest.push(cs[i]);
  var room = n - (free ? 0 : kept.length);
  if (rest.length <= room) return this;
  kept.push(rest.shift()[0]); room--;
  while (room-- > 0 && rest.length) {
    var bi = 0, bs = -1;
    for (i = 0; i < rest.length; i++) { var d = 1e12; for (k = 0; k < kept.length; k++) d = Math.min(d, cdist(rest[i][0], kept[k])); var sc = Math.pow(rest[i][1], 0.4) * Math.sqrt(d); if (sc > bs) { bs = sc; bi = i; } }
    kept.push(rest.splice(bi, 1)[0][0]);
  }
  var p = new Pix(this.w, this.h); for (i = 0; i < this.d.length; i++) if (this.d[i] >>> 24) p.d[i] = nearestOf(this.d[i], kept);
  return p;
};
/* every pixel becomes the nearest of the listed colours, or black */
PP.fit = function (list) { var l = list.concat([0xff000000]), p = new Pix(this.w, this.h); for (var i = 0; i < this.d.length; i++) if (this.d[i] >>> 24) p.d[i] = nearestOf(this.d[i], l); return p; };
BM.Pix = Pix;

/* rows of palette characters -> Pix. '.' and ' ' are transparent. */
BM.fromRows = function (rows, pal) {
  pal = pal || BM.PAL; var w = 0, i; for (i = 0; i < rows.length; i++) w = Math.max(w, rows[i].length);
  var p = new Pix(w, rows.length);
  for (var y = 0; y < rows.length; y++) for (var x = 0; x < rows[y].length; x++) { var k = PCH.indexOf(rows[y][x]); if (k >= 0) p.d[y * w + x] = pal[k]; }
  return p;
};

/* ---------- bitmap font, 5 x 7, defined in code ---------- */
var GLYPH = {
  'A': '.XXX./X...X/X...X/XXXXX/X...X/X...X/X...X', 'B': 'XXXX./X...X/X...X/XXXX./X...X/X...X/XXXX.', 'C': '.XXX./X...X/X..../X..../X..../X...X/.XXX.',
  'D': 'XXXX./X...X/X...X/X...X/X...X/X...X/XXXX.', 'E': 'XXXXX/X..../X..../XXXX./X..../X..../XXXXX', 'F': 'XXXXX/X..../X..../XXXX./X..../X..../X....',
  'G': '.XXX./X...X/X..../X.XXX/X...X/X...X/.XXXX', 'H': 'X...X/X...X/X...X/XXXXX/X...X/X...X/X...X', 'I': '.XXX./..X../..X../..X../..X../..X../.XXX.',
  'J': '..XXX/...X./...X./...X./...X./X..X./.XX..', 'K': 'X...X/X..X./X.X../XX.../X.X../X..X./X...X', 'L': 'X..../X..../X..../X..../X..../X..../XXXXX',
  'M': 'X...X/XX.XX/X.X.X/X.X.X/X...X/X...X/X...X', 'N': 'X...X/XX..X/X.X.X/X..XX/X...X/X...X/X...X', 'O': '.XXX./X...X/X...X/X...X/X...X/X...X/.XXX.',
  'P': 'XXXX./X...X/X...X/XXXX./X..../X..../X....', 'Q': '.XXX./X...X/X...X/X...X/X.X.X/X..X./.XX.X', 'R': 'XXXX./X...X/X...X/XXXX./X.X../X..X./X...X',
  'S': '.XXXX/X..../X..../.XXX./....X/....X/XXXX.', 'T': 'XXXXX/..X../..X../..X../..X../..X../..X..', 'U': 'X...X/X...X/X...X/X...X/X...X/X...X/.XXX.',
  'V': 'X...X/X...X/X...X/X...X/X...X/.X.X./..X..', 'W': 'X...X/X...X/X...X/X.X.X/X.X.X/XX.XX/X...X', 'X': 'X...X/X...X/.X.X./..X../.X.X./X...X/X...X',
  'Y': 'X...X/X...X/.X.X./..X../..X../..X../..X..', 'Z': 'XXXXX/....X/...X./..X../.X.../X..../XXXXX',
  '0': '.XXX./X...X/X..XX/X.X.X/XX..X/X...X/.XXX.', '1': '..X../.XX../..X../..X../..X../..X../.XXX.', '2': '.XXX./X...X/....X/...X./..X../.X.../XXXXX',
  '3': 'XXXX./....X/....X/.XXX./....X/....X/XXXX.', '4': '...X./..XX./.X.X./X..X./XXXXX/...X./...X.', '5': 'XXXXX/X..../XXXX./....X/....X/X...X/.XXX.',
  '6': '.XXX./X..../X..../XXXX./X...X/X...X/.XXX.', '7': 'XXXXX/....X/...X./..X../.X.../.X.../.X...', '8': '.XXX./X...X/X...X/.XXX./X...X/X...X/.XXX.',
  '9': '.XXX./X...X/X...X/.XXXX/....X/....X/.XXX.',
  'a': '...../...../.XXX./....X/.XXXX/X...X/.XXXX', 'b': 'X..../X..../XXXX./X...X/X...X/X...X/XXXX.', 'c': '...../...../.XXX./X..../X..../X...X/.XXX.',
  'd': '....X/....X/.XXXX/X...X/X...X/X...X/.XXXX', 'e': '...../...../.XXX./X...X/XXXXX/X..../.XXX.', 'f': '..XX./.X..X/.X.../XXX../.X.../.X.../.X...',
  'g': '...../.XXXX/X...X/X...X/.XXXX/....X/.XXX.', 'h': 'X..../X..../X.XX./XX..X/X...X/X...X/X...X', 'i': '..X../...../.XX../..X../..X../..X../.XXX.',
  'j': '...X./...../..XX./...X./...X./X..X./.XX..', 'k': 'X..../X..../X..X./X.X../XX.../X.X../X..X.', 'l': '.XX../..X../..X../..X../..X../..X../.XXX.',
  'm': '...../...../XX.X./X.X.X/X.X.X/X...X/X...X', 'n': '...../...../X.XX./XX..X/X...X/X...X/X...X', 'o': '...../...../.XXX./X...X/X...X/X...X/.XXX.',
  'p': '...../XXXX./X...X/X...X/XXXX./X..../X....', 'q': '...../.XXXX/X...X/X...X/.XXXX/....X/....X', 'r': '...../...../X.XX./XX..X/X..../X..../X....',
  's': '...../...../.XXXX/X..../.XXX./....X/XXXX.', 't': '.X.../.X.../XXX../.X.../.X.../.X..X/..XX.', 'u': '...../...../X...X/X...X/X...X/X..XX/.XX.X',
  'v': '...../...../X...X/X...X/X...X/.X.X./..X..', 'w': '...../...../X...X/X...X/X.X.X/X.X.X/.X.X.', 'x': '...../...../X...X/.X.X./..X../.X.X./X...X',
  'y': '...../X...X/X...X/X...X/.XXXX/....X/.XXX.', 'z': '...../...../XXXXX/...X./..X../.X.../XXXXX',
  '.': '...../...../...../...../...../.XX../.XX..', ',': '...../...../...../...../.XX../..X../.X...', '!': '..X../..X../..X../..X../..X../...../..X..',
  '?': '.XXX./X...X/....X/...X./..X../...../..X..', '\'': '..X../..X../.X.../...../...../...../.....', '"': '.X.X./.X.X./...../...../...../...../.....',
  ':': '...../.XX../.XX../...../.XX../.XX../.....', '-': '...../...../...../XXXXX/...../...../.....', '+': '...../..X../..X../XXXXX/..X../..X../.....',
  '/': '....X/....X/...X./..X../.X.../X..../X....', '(': '...X./..X../.X.../.X.../.X.../..X../...X.', ')': '.X.../..X../...X./...X./...X./..X../.X...',
  '%': 'XX..X/XX..X/...X./..X../.X.../X..XX/X..XX', '*': '...../X.X.X/.XXX./XXXXX/.XXX./X.X.X/.....', '<': '...X./..X../.X.../X..../.X.../..X../...X.',
  '>': '.X.../..X../...X./....X/...X./..X../.X...', '=': '...../...../XXXXX/...../XXXXX/...../.....', '_': '...../...../...../...../...../...../XXXXX',
  '#': '.X.X./.X.X./XXXXX/.X.X./XXXXX/.X.X./.X.X.', '&': '.XX../X..X./X.X../.X.../X.X.X/X..X./.XX.X', '`': '.X.../..X../...X./...../...../...../.....',
  '^': '..X../.XXX./X.X.X/..X../..X../..X../..X..', '|': '..X../..X../..X../..X../X.X.X/.XXX./..X..',
  '{': '...../..X../.X.../XXXXX/.X.../..X../.....', '}': '...../..X../...X./XXXXX/...X./..X../.....', '$': '.XXX./X.X.X/X.X../.XXX./..X.X/X.X.X/.XXX.',
  '[': '.XXX./.X.../.X.../.X.../.X.../.X.../.XXX.', ']': '.XXX./...X./...X./...X./...X./...X./.XXX.', ';': '...../.XX../.XX../...../.XX../..X../.X...',
  '@': '.XXX./X...X/X.XXX/X.X.X/X.XXX/X..../.XXX.'
};
BM.GLYPH = GLYPH;
BM.FW = 6; BM.FH = 8;
/* plain sheet: 16 x 6 cells of 6 x 8 (ASCII 32..127). outlined sheet: cells of 8 x 10. */
BM.fontPix = function (col, outline) {
  var cw = outline ? 8 : 6, ch = outline ? 10 : 8, p = new Pix(16 * cw, 6 * ch), o = outline ? 1 : 0, dark = hex('#000000');
  for (var code = 32; code < 128; code++) {
    var g = GLYPH[String.fromCharCode(code)]; if (!g) continue;
    var rows = g.split('/'), cx = ((code - 32) % 16) * cw, cy = (((code - 32) / 16) | 0) * ch, x, y;
    if (outline) for (y = 0; y < 7; y++) for (x = 0; x < 5; x++) if (rows[y][x] === 'X') for (var k = 0; k < 9; k++) p.set(cx + x + (k % 3), cy + y + ((k / 3) | 0), dark);
    for (y = 0; y < 7; y++) for (x = 0; x < 5; x++) if (rows[y][x] === 'X') p.set(cx + x + o, cy + y + o, col);
  }
  return p;
};
/* text as a Pix (used for the logo and other pre-built pictures) */
BM.textPix = function (str, col, scale) {
  var p = new Pix(str.length * 6, 7);
  for (var i = 0; i < str.length; i++) { var g = GLYPH[str[i]]; if (!g) continue; var rows = g.split('/'); for (var y = 0; y < 7; y++) for (var x = 0; x < 5; x++) if (rows[y][x] === 'X') p.set(i * 6 + x, y, col); }
  return scale > 1 ? p.scale(scale) : p;
};
BM.makeLogo = function () {
  function word(str, top, mid, bot) {
    var s = 4, base = BM.textPix(str, hex('#FFFEFF'), s), p = new Pix(base.w + 4, base.h + 5), x, y, dk = hex('#000000');
    for (y = 0; y < base.h; y++) for (x = 0; x < base.w; x++) if (base.d[y * base.w + x]) { p.set(x + 3, y + 4, dk); p.set(x + 2, y + 3, dk); }
    p.blit(base.outline(dk), 0, 0);
    for (y = 0; y < base.h; y++) for (x = 0; x < base.w; x++) if (base.d[y * base.w + x]) {
      var c = y < 10 ? top : y < 19 ? mid : bot;
      if ((y === 9 || y === 18) && (x & 1)) c = y === 9 ? mid : bot;            // one dithered row where the bands meet
      if (y % s === 0 && !(base.get(x, y - 1))) c = hex('#FFFEFF');
      p.set(x + 1, y + 1, c);
    }
    return p;
  }
  var a = word('B-MASTER', hex('#F7D8A5'), hex('#EA9E22'), hex('#B53120')), b = word('TANKMAN', hex('#B5EBF2'), hex('#48CDDE'), hex('#155FD9'));
  var p = new Pix(Math.max(a.w, b.w), a.h + b.h + 2);
  p.blit(a, (p.w - a.w) >> 1, 0); p.blit(b, (p.w - b.w) >> 1, a.h + 2);
  return p.nes();
};

/* region themes, tile sets and backdrops are in tiles.js */

/* darkness with a soft lit hole in the middle, drawn centred on the tank in the "lights out" rooms */
BM.makeDarkMask = function () {
  var W = 768, H = 432, p = new Pix(W, H), x, y, K = 0xff000000;
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
    var d = Math.sqrt((x - W / 2) * (x - W / 2) + (y - H / 2) * (y - H / 2) * 1.3);
    if (d < 48) continue;
    if (d < 70 ? (!(x & 1) && !(y & 1)) : d < 92 ? !((x + y) & 1) : d < 112 ? ((x & 1) || (y & 1)) : true) p.d[y * W + x] = K;
  }
  return p;
};

/* ---------- atlas: sprite name -> { c: canvas, x, y, w, h } ---------- */
BM.SPR = {}; BM.PIXS = {};  // PIXS is filled by sprites2.js (name -> Pix) before the atlas is built
BM.toCanvas = function (pix) {
  var cv = document.createElement('canvas'); cv.width = pix.w; cv.height = pix.h;
  var x = cv.getContext('2d'), id = x.createImageData(pix.w, pix.h);
  id.data.set(new Uint8ClampedArray(pix.d.buffer)); x.putImageData(id, 0, 0);
  return cv;
};
BM.packAtlas = function (pixs) { // shelf packing into 512 x 512 pages; returns { pages: [Pix], map: name -> [page, x, y, w, h] }
  var names = Object.keys(pixs).sort(function (a, b) { return pixs[b].h - pixs[a].h; }), pages = [new Pix(512, 512)], map = {}, x = 0, y = 0, rowH = 0;
  names.forEach(function (n) {
    var p = pixs[n];
    if (p.w > 512 || p.h > 512) { pages.push(p); map[n] = [pages.length - 1, 0, 0, p.w, p.h]; pages.push(new Pix(512, 512)); x = y = rowH = 0; return; }
    if (x + p.w > 512) { x = 0; y += rowH + 1; rowH = 0; }
    if (y + p.h > 512) { pages.push(new Pix(512, 512)); x = y = rowH = 0; }
    pages[pages.length - 1].blit(p, x, y); map[n] = [pages.length - 1, x, y, p.w, p.h]; x += p.w + 1; rowH = Math.max(rowH, p.h);
  });
  return { pages: pages, map: map };
};
/* sprite palettes, as on the real hardware: each is black plus two colours, and every sprite in the game is fitted to them.
   small things use one palette; the tank, the pilot and mid-sized creatures two (two sprite layers); large bosses three. */
BM.SPAL_HEX = [['#FFFEFF', '#ADADAD', '#666666'], ['#ADADAD', '#666666', '#4F4F4F'], ['#FFFEFF', '#B53120', '#6C0600'], ['#EA9E22', '#B53120', '#6C0600'], ['#F7D8A5', '#EA9E22', '#994E00'], ['#EA9E22', '#994E00', '#561D00'],
  ['#5CE430', '#0C9300', '#005200'], ['#B5EBF2', '#48CDDE', '#007C8D'], ['#64B0FF', '#155FD9', '#002A88'], ['#C676FF', '#7527FE', '#3B00A4'], ['#FE6ECC', '#B71E7B', '#6E0040'], ['#E4E594', '#BCBE00', '#6B6D00']];
BM.SPAL = BM.SPAL_HEX.map(function (p) { return p.map(hex); });
BM.spriteLayers = function (name, p) {
  if (/^(tank_|wreck_)/.test(name)) return 3;                      // the hero vehicle gets three layers
  if (/^(pilot_|swim_|hatch_|pdie_)/.test(name)) return 2;
  var a = p.w * p.h; return a <= 400 ? 1 : a <= 1300 ? 2 : 3;
};
/* the tank (white hull, cyan canopy, orange stripe) and the pilot (blue suit, orange helmet) keep fixed palettes in every frame */
BM.SPAL_FORCE = [[/^tank_\d+$/, [0, 7, 3]], [/^(pilot_\d\d|swim_\df?|hatch_\d|pdie_[12])$/, [8, 4]]];
BM.fitSprite = function (p, layers, force) {
  var cs = p.colors(), SP = BM.SPAL, used = [], cols = [0xff000000], n, i, j, k;
  if (force) { used = force.slice(); used.forEach(function (u) { cols = cols.concat(SP[u].slice(0, 2)); }); layers = 0; }
  for (n = 0; n < layers; n++) {
    var best = -1, be = Infinity;
    for (i = 0; i < SP.length; i++) {
      if (used.indexOf(i) >= 0) continue;
      var trial = cols.concat(SP[i].slice(0, 2)), e = 0;
      for (k = 0; k < cs.length; k++) { var d = 1e12; for (j = 0; j < trial.length; j++) d = Math.min(d, cdist(cs[k][0], trial[j])); e += d * cs[k][1]; }
      if (e < be) { be = e; best = i; }
    }
    used.push(best); cols = cols.concat(SP[best].slice(0, 2)); if (be === 0) break;
  }
  var q = p.fit(cols.slice(1)); q.pals = used; return q;
};
BM.conformSprites = function () { BM.SPRPAL = {}; for (var n in BM.PIXS) { var fc = null; BM.SPAL_FORCE.forEach(function (e) { if (e[0].test(n)) fc = e[1]; }); var q = BM.fitSprite(BM.PIXS[n].nes(), BM.spriteLayers(n, BM.PIXS[n]), fc); BM.SPRPAL[n] = q.pals; BM.PIXS[n] = q; } BM.conformed = true; };
/* ---------- double resolution ----------
   The game is laid out in 384 x 216 units and drawn at twice that. Every sprite is doubled with Scale2x, then shaded:
   the doubled black outline is thinned to one pixel and its inner half becomes a light rim (top and left) or a dark rim
   (bottom and right) in the sprite's own palette. Art drawn natively at double size goes in BM.HI and is used as it is. */
BM.S = window.BM_SCALE || 8;   // real pixels per game unit: 8 for play (3072 x 1728); the logic tests ask for 1
BM.HI = {}; BM.HIRAW = {};
/* a drawing surface that takes the same shape calls as Pix but makes them at double size. Creature and boss art is
   drawn through it a second time, so curves and slanted lines are truly finer, not just a doubled small picture. */
BM.HiPix = function (w, h) { this.p = new Pix(w * 2, h * 2); };
BM.HiPix.prototype.set = function (x, y, c) { x = (x | 0) * 2; y = (y | 0) * 2; var p = this.p; p.set(x, y, c); p.set(x + 1, y, c); p.set(x, y + 1, c); p.set(x + 1, y + 1, c); return this; };
BM.HiPix.prototype.rect = function (x, y, w, h, c) { this.p.rect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2), c); return this; };
BM.HiPix.prototype.ell = function (cx, cy, rx, ry, c) { this.p.ell(cx * 2, cy * 2, rx * 2, ry * 2, c); return this; };
BM.HiPix.prototype.line = function (x0, y0, x1, y1, c) {
  x0 = (x0 | 0) * 2; y0 = (y0 | 0) * 2; x1 = (x1 | 0) * 2; y1 = (y1 | 0) * 2;
  var p = this.p, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
  for (;;) { p.set(x0, y0, c); p.set(x0 + 1, y0, c); p.set(x0, y0 + 1, c); p.set(x0 + 1, y0 + 1, c); if (x0 === x1 && y0 === y1) break; var e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return this;
};
/* shading for art drawn at double size (its outline is already one pixel): a lit rim along the top and left, a shaded rim
   along the bottom and right, and a dithered second step inside each, all in the sprite's own three-tone palettes */
BM.shadeHi = function (q, pals) {
  var ramp = {}, w = q.w, h = q.h, s = q.d, o = q.clone(), K = 0xff000000, x, y, i, c, r, mark = new Uint8Array(w * h);
  (pals || []).forEach(function (pi) { var P = BM.SPAL[pi]; if (!ramp[P[0]]) ramp[P[0]] = { l: 0, d: P[1] }; if (!ramp[P[1]]) ramp[P[1]] = { l: P[0], d: P[2] }; if (!ramp[P[2]]) ramp[P[2]] = { l: P[1], d: 0 }; });
  function T(x, y) { return x < 0 || y < 0 || x >= w || y >= h || !(s[y * w + x] >>> 24); }
  function EK(x, y) { return x >= 0 && y >= 0 && x < w && y < h && s[y * w + x] === K && (T(x - 1, y) || T(x + 1, y) || T(x, y - 1) || T(x, y + 1)); }
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x; c = s[i]; if (!(c >>> 24) || c === K) continue; r = ramp[c]; if (!r) continue;
    if (EK(x - 1, y) || EK(x, y - 1)) { if (r.l) o.d[i] = r.l; mark[i] = 1; } else if (EK(x + 1, y) || EK(x, y + 1)) { if (r.d) o.d[i] = r.d; mark[i] = 2; }
  }
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x; c = s[i]; if (!(c >>> 24) || c === K || mark[i] || !((x + y) & 1)) continue; r = ramp[c]; if (!r) continue;
    if ((x > 0 && mark[i - 1] === 1) || (y > 0 && mark[i - w] === 1)) { if (r.l) o.d[i] = r.l; }
    else if ((x < w - 1 && mark[i + 1] === 2) || (y < h - 1 && mark[i + w] === 2)) { if (r.d) o.d[i] = r.d; }
  }
  return o;
};
BM.enrich = function (q, pals) {
  var ramp = {}, w = q.w, h = q.h, s = q.d, o = q.clone(), K = 0xff000000, x, y, mark = new Uint8Array(q.w * q.h);
  (pals || []).forEach(function (pi) { var P = BM.SPAL[pi]; if (!ramp[P[0]]) ramp[P[0]] = { l: 0, d: P[1] }; if (!ramp[P[1]]) ramp[P[1]] = { l: P[0], d: P[2] }; });
  function T(x, y) { return x < 0 || y < 0 || x >= w || y >= h || !(s[y * w + x] >>> 24); }
  function EK(x, y) { return x >= 0 && y >= 0 && x < w && y < h && s[y * w + x] === K && (T(x - 1, y) || T(x + 1, y) || T(x, y - 1) || T(x, y + 1)); }
  function body(x, y) { if (x < 0 || y < 0 || x >= w || y >= h) return 0; var v = s[y * w + x]; return (v >>> 24) && v !== K ? v : 0; }
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    if (s[y * w + x] !== K || EK(x, y)) continue;
    var lit = EK(x - 1, y) || EK(x, y - 1), dark = EK(x + 1, y) || EK(x, y + 1), c;
    if (lit === dark) continue;
    c = lit ? (body(x + 1, y) || body(x, y + 1)) : (body(x - 1, y) || body(x, y - 1)); if (!c) continue;
    var r = ramp[c]; o.d[y * w + x] = r ? (lit ? (r.l || c) : (r.d || c)) : c; mark[y * w + x] = lit ? 1 : 2;
  }
  /* a second, dithered step inside each rim, so a flat body reads as a rounded one */
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    c = body(x, y); if (!c || mark[y * w + x] || !((x + y) & 1)) continue;
    var rr = ramp[c]; if (!rr) continue;
    if ((x > 0 && mark[y * w + x - 1] === 1) || (y > 0 && mark[(y - 1) * w + x] === 1)) { if (rr.l) o.d[y * w + x] = rr.l; }
    else if ((x < w - 1 && mark[y * w + x + 1] === 2) || (y < h - 1 && mark[(y + 1) * w + x] === 2)) { if (rr.d) o.d[y * w + x] = rr.d; }
  }
  return o;
};
BM.hiPix = function (n) {
  if (BM.HI[n]) return BM.HI[n];
  var pals = BM.SPRPAL && BM.SPRPAL[n], raw = BM.HIRAW[n], list = [], q;
  if (raw) { (pals || []).forEach(function (pi) { list = list.concat(BM.SPAL[pi]); }); q = BM.shadeHi(raw.nes().fit(list), pals); }   // drawn at double size: fitted to all three tones
  else q = BM.enrich(BM.PIXS[n].x2(), pals);                                                                                      // a small drawing: doubled, then shaded
  return (BM.HI[n] = q);
};
/* sprites that have a generated picture (art/atlas.js) are not drawn by code at all: they get an empty place that the
   picture fills when it arrives. force = draw everything by code after all (a picture failed to load). */
BM.buildAtlas = function (force) {
  if (!BM.conformed) BM.conformSprites();
  var A = window.BM_ART, S = BM.S, listed = (!force && A && A.S === S && A.spr && A.pages && A.pages.length && typeof Image !== 'undefined') ? A.spr : {}, todo = {}, n, any = false, hd = !force && BM.HD && BM.HD.on;
  for (n in BM.PIXS) if (!listed[n] && !(hd && (BM.HD.base(n) || /^tank_\d/.test(n)))) { todo[n] = BM.PIXS[n]; any = true; }
  var at = any ? BM.packAtlas(todo) : { pages: [], map: {} }, pages = at.pages.map(function (p) { return new Pix(p.w * S, p.h * S); });
  Object.keys(at.map).forEach(function (n) { var m = at.map[n]; pages[m[0]].blit(S === 1 ? BM.PIXS[n] : S === 2 ? BM.hiPix(n) : BM.hiPix(n).scale(S / 2), m[1] * S, m[2] * S); });
  var cvs = pages.map(BM.toCanvas);
  if (!BM.blankCv) BM.blankCv = BM.toCanvas(new Pix(4, 4));
  for (n in BM.PIXS) {
    var m = at.map[n], s = BM.SPR[n] || (BM.SPR[n] = {});
    if (m) { s.c = cvs[m[0]]; s.x = m[1]; s.y = m[2]; s.w = m[3]; s.h = m[4]; s.art = false; s.flip = s.flash = false; }
    else if (!s.c) { s.c = BM.blankCv; s.x = 0; s.y = 0; s.w = BM.PIXS[n].w; s.h = BM.PIXS[n].h; }
  }
  BM.atlasPages = at.pages.length;
};
/* a standalone picture (tileset sheet, background, font) as one sprite. pix.hr = already double size; 'epx' = double it smoothly; else plainly */
BM.sheet = function (pix, mode) {
  var have = pix.hr ? 2 : 1, q = pix, k;
  if (BM.S < have) { q = new Pix(pix.w >> 1, pix.h >> 1); for (var y = 0; y < q.h; y++) for (var x = 0; x < q.w; x++) q.d[y * q.w + x] = pix.d[y * 2 * pix.w + x * 2]; have = 1; }
  for (k = BM.S / have; k > 1 && mode === 'epx'; k /= 2) q = q.x2(true);
  if (k > 1) q = q.scale(k);
  return { c: BM.toCanvas(q), x: 0, y: 0, w: q.w / BM.S, h: q.h / BM.S };
};
/* the drawing surface the game sees: 384 x 216 units, each BM.S real pixels. half units are allowed, so motion is as fine as the real pixels */
BM.HiCtx = function (real) { this.r = real; };
Object.defineProperty(BM.HiCtx.prototype, 'fillStyle', { get: function () { return this.r.fillStyle; }, set: function (v) { this.r.fillStyle = v; } });
Object.defineProperty(BM.HiCtx.prototype, 'globalAlpha', { get: function () { return this.r.globalAlpha; }, set: function (v) { this.r.globalAlpha = v; } });
['globalCompositeOperation', 'imageSmoothingEnabled'].forEach(function (k) { Object.defineProperty(BM.HiCtx.prototype, k, { get: function () { return this.r[k]; }, set: function (v) { this.r[k] = v; } }); });
BM.HiCtx.prototype.fillRect = function (x, y, w, h) { this.r.fillRect(Math.round(x * BM.S), Math.round(y * BM.S), Math.round(w * BM.S), Math.round(h * BM.S)); };
BM.HiCtx.prototype.drawImage = function (img, a, b, c, d, e, f, g, h) {
  if (c === undefined) this.r.drawImage(img, Math.round(a * BM.S), Math.round(b * BM.S));
  else if (e === undefined) this.r.drawImage(img, Math.round(a * BM.S), Math.round(b * BM.S), Math.round(c * BM.S), Math.round(d * BM.S));
  else this.r.drawImage(img, Math.round(a * BM.S), Math.round(b * BM.S), Math.round(c * BM.S), Math.round(d * BM.S), Math.round(e * BM.S), Math.round(f * BM.S), Math.round(g * BM.S), Math.round(h * BM.S));
};
/* the same as the nine-number drawImage, mirrored left to right */
BM.HiCtx.prototype.flipImage = function (img, a, b, c, d, e, f, g, h) {
  var S = BM.S, x = Math.round(e * S), w = Math.round(g * S); this.r.setTransform(-1, 0, 0, 1, 2 * x + w, 0);
  this.r.drawImage(img, Math.round(a * S), Math.round(b * S), Math.round(c * S), Math.round(d * S), x, Math.round(f * S), w, Math.round(h * S)); this.r.setTransform(1, 0, 0, 1, 0, 0);
};
/* for a picture kept at single size (the map): source in its own pixels, target in units */
BM.HiCtx.prototype.draw1x = function (img, sx, sy, sw, sh, dx, dy, dw, dh) { this.r.drawImage(img, sx, sy, sw, sh, Math.round(dx * BM.S), Math.round(dy * BM.S), Math.round(dw * BM.S), Math.round(dh * BM.S)); };
})();
