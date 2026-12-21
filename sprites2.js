/* B-Master TankMan - sprites2.js
   The tank, the pilot, pickups, icons, shots and effects. All drawn by code into BM.PIXS.
   Enemies and bosses are in sprites3.js. */
(function () {
'use strict';
var BM = window.BM, Pix = BM.Pix, P = BM.PAL, CH = '0123456789abcdefghijklmnopqrstuv', PIXS = BM.PIXS;
function c(ch) { return P[CH.indexOf(ch)]; }
var K = c('0'), WHITE = c('5');
BM.pc = c;

/* register a picture. flags: f = also mirrored, w = also white (hit flash), b = also Bloom green */
function bloom(o) { var lum = ((o & 255) + ((o >> 8) & 255) + ((o >> 16) & 255)) / 765; return lum < 0.08 ? o : BM.mix(o, BM.rgba(70 + lum * 80, 190 + lum * 60, 80 + lum * 60, 255), 0.6); }
/* hi (optional) = the same picture drawn at double size; it gets the same mirrored, white and Bloom copies */
function add(name, pix, flags, hi) {
  flags = flags || '';
  PIXS[name] = pix;
  if (hi) {
    var HR = BM.HIRAW, fl = flags.indexOf('f') >= 0; HR[name] = hi; if (fl) HR[name + 'f'] = hi.flipH();
    if (flags.indexOf('w') >= 0) { var hw = hi.tint(WHITE); HR[name + 'w'] = hw; if (fl) HR[name + 'fw'] = hw.flipH(); }
    if (flags.indexOf('b') >= 0) { var hg = hi.map(bloom); HR['b_' + name] = hg; if (fl) HR['b_' + name + 'f'] = hg.flipH(); }
  }
  if (flags.indexOf('f') >= 0) PIXS[name + 'f'] = pix.flipH();
  if (flags.indexOf('w') >= 0) { var w = pix.tint(WHITE); PIXS[name + 'w'] = w; if (flags.indexOf('f') >= 0) PIXS[name + 'fw'] = w.flipH(); }
  if (flags.indexOf('b') >= 0) {
    var g = pix.map(function (o) { var lum = ((o & 255) + ((o >> 8) & 255) + ((o >> 16) & 255)) / 765; return lum < 0.08 ? o : BM.mix(o, BM.rgba(70 + lum * 80, 190 + lum * 60, 80 + lum * 60, 255), 0.6); });
    PIXS['b_' + name] = g; if (flags.indexOf('f') >= 0) PIXS['b_' + name + 'f'] = g.flipH();
  }
}
BM.addPix = add;
BM.rim = function (p) {
  var o = p.clone(), x, y, v;
  for (y = 0; y < p.h; y++) for (x = 0; x < p.w; x++) {
    v = p.d[y * p.w + x]; if ((v >>> 24) < 255) continue;
    var lum = (v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255); if (lum < 90 || lum > 740) continue;
    if (!(p.get(x, y - 1) >>> 24) || !(p.get(x - 1, y) >>> 24)) o.d[y * p.w + x] = BM.mix(v, WHITE, 0.3);
    else if (!(p.get(x, y + 1) >>> 24) || !(p.get(x + 1, y) >>> 24)) o.d[y * p.w + x] = BM.mix(v, K, 0.32);
  }
  return o;
};
function rows(name, r, flags, noOutline) { var p = BM.fromRows(r); add(name, noOutline ? p : p, flags); return p; }

/* ---------- the B-Master ---------- */
function tankPix(phase, up, bodyOff, wheelOff) {
  var p = new Pix(32, 24), by = bodyOff, i, k, Wt = WHITE, LG = c('4'), OR = c('c'), RD = c('b'), TL = c('j'), TLH = c('k');
  p.rect(4, 1 + by, 1, 6, LG); p.set(4, by, RD);                                                 // antenna with a red tip
  p.rect(1, 3 + by, 2, 4, LG); p.rect(1, 3 + by, 2, 1, Wt);                                      // exhaust stack
  p.ell(13.5, 7.5 + by, 6.6, 6.6, TL);                                                           // glass canopy
  p.rect(10, 3 + by, 3, 1, TLH); p.rect(9, 4 + by, 2, 2, TLH); p.set(10, 4 + by, Wt); p.set(9, 6 + by, TLH); p.rect(15, 3 + by, 2, 1, TLH);
  p.rect(13, 4 + by, 3, 3, OR); p.rect(15, 5 + by, 2, 1, K); p.set(13, 4 + by, Wt);                // the pilot's helmet shows through the glass
  p.rect(19, 3 + by, 5, 5, LG); p.rect(19, 3 + by, 5, 1, Wt); p.rect(19, 3 + by, 1, 5, Wt); p.set(21, 5 + by, K); p.set(22, 6 + by, K);  // turret
  if (up) { p.rect(20, by, 3, 4, LG); p.rect(20, by, 1, 4, Wt); p.rect(19, by, 5, 2, LG); p.rect(19, by, 5, 1, Wt); p.set(21, by, K); }
  else { p.rect(24, 4 + by, 6, 3, LG); p.rect(24, 4 + by, 6, 1, Wt); p.rect(24, 6 + by, 5, 1, K); p.rect(29, 3 + by, 3, 5, LG); p.rect(29, 3 + by, 3, 1, Wt); p.set(31, 5 + by, K); }
  p.rect(1, 7 + by, 28, 2, Wt); p.rect(29, 8 + by, 2, 1, Wt);                                    // hull: white deck
  p.rect(1, 9 + by, 30, 2, LG); p.rect(1, 11 + by, 30, 1, OR); p.rect(1, 11 + by, 6, 1, RD);     // grey flank, orange stripe with a red tail
  p.rect(1, 12 + by, 30, 1, LG); for (i = 2; i < 30; i += 4) p.rect(i, 13 + by, 2, 1, LG);       // skirt with teeth
  p.rect(1, 7 + by, 1, 5, LG); p.set(30, 9 + by, TLH); p.set(30, 10 + by, OR);                   // rear shade, headlight
  p.rect(3, 9 + by, 4, 1, K); p.set(10, 10 + by, K); p.set(18, 10 + by, K); p.set(26, 10 + by, K); p.rect(22, 7 + by, 5, 1, LG); // vent, rivets, hatch
  for (i = 0; i < 3; i++) {
    var cx = 5 + i * 10, cy = 19 + wheelOff, s = [[1, 0], [0, 1], [-1, 0], [0, -1]][phase];
    p.ell(cx + 0.5, cy + 0.5, 4.6, 4.6, LG);                                                     // light tyre, so it reads on black
    for (k = 0; k < 8; k++) { var a = k * 0.7854 + phase * 0.196; p.set(Math.round(cx + Math.cos(a) * 4), Math.round(cy + Math.sin(a) * 4), K); }
    p.ell(cx + 0.5, cy + 0.5, 2.9, 2.9, K); p.ell(cx + 0.5, cy + 0.5, 1.6, 1.6, OR); p.set(cx + s[0] * 2, cy + s[1] * 2, Wt);
  }
  return p.outline(K);
}
/* the same tank drawn natively at double size (64 x 48). this is the picture the game shows; the one above is its small original */
function tankPixHi(phase, up, bodyOff, wheelOff) {
  var p = new Pix(64, 48), by = bodyOff * 2, wo = wheelOff * 2, i, k, a, Wt = WHITE, LG = c('4'), DG = c('3'), OR = c('c'), RD = c('b'), DR = c('a'), TL = c('j'), TLH = c('k'), TLD = c('i');
  p.rect(8, 3 + by, 1, 11, LG); p.rect(9, 5 + by, 1, 9, DG); p.rect(8, 1 + by, 2, 2, RD); p.set(8, 1 + by, OR);                      // antenna, red beacon
  p.rect(2, 6 + by, 4, 8, LG); p.rect(2, 6 + by, 1, 8, Wt); p.rect(5, 6 + by, 1, 8, DG); p.rect(1, 5 + by, 6, 2, LG); p.rect(1, 5 + by, 6, 1, Wt); p.rect(3, 5 + by, 2, 1, K);   // exhaust stack
  p.ell(27, 15 + by, 13.2, 13.2, TLD); p.ell(27, 15 + by, 12, 12, TL);                                                             // glass canopy with a dark frame
  p.ell(22.5, 9.5 + by, 5.5, 3.6, TLH); p.rect(19, 7 + by, 4, 1, Wt); p.rect(18, 8 + by, 2, 3, Wt); p.rect(33, 6 + by, 3, 1, TLH); p.rect(35, 8 + by, 2, 1, TLH);
  p.rect(31, 3 + by, 1, 11, TLD);                                                                                                // canopy strut
  p.ell(25.5, 11 + by, 3.6, 3.6, OR); p.rect(23, 9 + by, 2, 1, Wt); p.rect(26, 10 + by, 4, 2, K); p.rect(23, 13 + by, 5, 1, RD);   // the pilot's helmet and visor behind the glass
  p.rect(38, 6 + by, 10, 9, LG); p.rect(38, 6 + by, 10, 1, Wt); p.rect(38, 6 + by, 1, 9, Wt); p.rect(47, 7 + by, 1, 8, DG); p.rect(43, 8 + by, 1, 6, DG); p.set(40, 9 + by, K); p.set(45, 9 + by, K);   // turret
  p.rect(40, 4 + by, 6, 2, LG); p.rect(40, 4 + by, 6, 1, Wt);
  if (up) { p.rect(41, by + 3, 4, 3, LG); p.rect(41, by + 3, 1, 3, Wt); p.rect(44, by + 3, 1, 3, DG); p.rect(39, by, 8, 3, LG); p.rect(39, by, 8, 1, Wt); p.rect(46, by + 1, 1, 2, DG); p.rect(42, by, 2, 1, K); }
  else { p.rect(48, 8 + by, 11, 5, LG); p.rect(48, 8 + by, 11, 1, Wt); p.rect(48, 12 + by, 11, 1, DG); p.rect(52, 8 + by, 1, 5, K); p.rect(53, 9 + by, 1, 3, Wt);
    p.rect(58, 6 + by, 6, 9, LG); p.rect(58, 6 + by, 6, 1, Wt); p.rect(58, 14 + by, 6, 1, DG); p.rect(60, 8 + by, 1, 5, K); p.rect(62, 10 + by, 2, 2, K); }
  p.rect(2, 14 + by, 56, 4, Wt); p.rect(58, 16 + by, 4, 2, Wt);                                                                    // hull: white deck
  p.rect(44, 14 + by, 10, 1, LG); p.rect(44, 15 + by, 1, 2, LG); p.rect(53, 15 + by, 1, 2, LG); p.rect(48, 15 + by, 2, 1, DG);     // deck hatch
  p.rect(2, 18 + by, 60, 4, LG); p.rect(2, 18 + by, 60, 1, DG);                                                                    // grey flank under the deck's shadow
  p.rect(20, 19 + by, 1, 3, DG); p.rect(40, 19 + by, 1, 3, DG); p.set(14, 20 + by, K); p.set(30, 20 + by, K); p.set(50, 20 + by, K);
  p.rect(5, 19 + by, 5, 1, K); p.rect(5, 21 + by, 5, 1, K);                                                                        // vent
  p.rect(2, 22 + by, 60, 1, OR); p.rect(2, 23 + by, 60, 1, RD); p.rect(2, 22 + by, 12, 1, RD); p.rect(2, 23 + by, 12, 1, DR);      // orange stripe, red tail
  p.rect(2, 24 + by, 60, 1, LG); p.rect(2, 25 + by, 60, 1, DG); for (i = 4; i < 60; i += 6) { p.rect(i, 26 + by, 3, 2, LG); p.rect(i, 27 + by, 3, 1, DG); }   // skirt with teeth
  p.rect(2, 14 + by, 1, 12, LG); p.rect(60, 18 + by, 2, 2, TLH); p.rect(60, 20 + by, 2, 1, OR);                                    // rear shade, headlight
  for (i = 0; i < 3; i++) {
    var cx = 11 + i * 20, cy = 38 + wo;
    p.ell(cx, cy, 9.3, 9.3, LG);                                                                                                  // tyre
    for (k = 0; k < 12; k++) { a = k * 0.5236 + phase * 0.131; p.set(Math.round(cx + Math.cos(a) * 9), Math.round(cy + Math.sin(a) * 9), K); p.set(Math.round(cx + Math.cos(a) * 8), Math.round(cy + Math.sin(a) * 8), K); }
    for (a = 3.5; a < 4.5; a += 0.1) p.set(Math.round(cx + Math.cos(a) * 7.4), Math.round(cy + Math.sin(a) * 7.4), Wt);          // light on the tyre
    p.ell(cx, cy, 6.4, 6.4, K); p.ell(cx, cy, 5.3, 5.3, DG);                                                                      // rim
    for (k = 0; k < 4; k++) { a = k * 1.5708 + phase * 0.3927; p.line(Math.round(cx + Math.cos(a) * 2), Math.round(cy + Math.sin(a) * 2), Math.round(cx + Math.cos(a) * 5), Math.round(cy + Math.sin(a) * 5), LG); }
    p.ell(cx, cy, 2.6, 2.6, OR); p.set(cx - 1, cy - 1, Wt); p.set(cx + 1, cy + 1, RD); p.set(cx + 2, cy, RD); p.set(cx, cy + 2, RD);  // hub
  }
  var o = p.outline(K), q = new Pix(68, 52); q.blit(o, 1, 1); return q;
}
/* tank frames: 0-3 driving, 4 in the air (wheels hang), 5 landing squash. t: 0 cannon forward, 1 cannon up.
   o: 0 floor, 1 wall on the left, 2 wall on the right, 3 ceiling. d: 0 facing right / down, 1 facing left / up */
(function () {
  for (var t = 0; t < 2; t++) for (var f = 0; f < 6; f++) {
    var base = f < 4 ? tankPix(f, t, 0, 0) : f === 4 ? tankPix(1, t, 0, 1) : tankPix(2, t, 2, 0), fl = base.flipH();
    var set = [[base, fl], [base.rot(), fl.rot()], [fl.rot().rot().rot(), base.rot().rot().rot()], [fl.rot().rot(), base.rot().rot()]];
    var hb = f < 4 ? tankPixHi(f, t, 0, 0) : f === 4 ? tankPixHi(1, t, 0, 1) : tankPixHi(2, t, 2, 0), hf = hb.flipH();
    var hset = [[hb, hf], [hb.rot(), hf.rot()], [hf.rot().rot().rot(), hb.rot().rot().rot()], [hf.rot().rot(), hb.rot().rot()]];
    for (var o = 0; o < 4; o++) for (var d = 0; d < 2; d++) {
      BM.HI['tank_' + f + t + o + d] = hset[o][d]; if (f === 0) BM.HI['tank_' + f + t + o + d + 'w'] = hset[o][d].tint(WHITE);
      PIXS['tank_' + f + t + o + d] = set[o][d];
      if (f === 0) PIXS['tank_' + f + t + o + d + 'w'] = set[o][d].tint(WHITE);
    }
  }
  var w0 = tankPix(0, 0, 3, 0).map(function (o) { return BM.shade(o, 0.55); });
  add('wreck_0', w0); add('wreck_1', w0.map(function (o, x, y) { return (x * 7 + y * 3) % 5 === 0 ? 0 : BM.shade(o, 0.7); }));
  add('wreck_2', w0.map(function (o, x, y) { return (x * 7 + y * 3) % 3 ? 0 : BM.shade(o, 0.5); }));
})();

/* ---------- Cal the pilot, 12 x 16 ---------- */
var PD = ['....0000....', '...088880...', '..08cccc80..', '..0cccccc0..', '..01n11n10..', '..09999990..', '...099990...',
  '..0lmllml0..', '.0llllllll0.', '.09llllll90.', '.00llllll00.', '..0llllll0..'];
var PU = ['....0000....', '...088880...', '..08cccc80..', '..0cccccc0..', '..0cccccc0..', '..0cccccc0..', '...0cccc0...',
  '..0llllll0..', '.0llllllll0.', '.0llmllmll0.', '.09llllll90.', '..0llllll0..'];
var LEG0 = ['..0ll0.0ll0.', '..0ll0.0ll0.', '..0cc0.0cc0.', '..000...000.'], LEG1 = ['..0ll0.0ll0.', '..0cc0.0ll0.', '..000..0cc0.', '.......000..'];
var PS = ['....0000....', '...088880...', '..08cccc10..', '..0ccc1nn0..', '..0ccc1110..', '..0c999990..', '...09990....',
  '..0lllm0....', '..0llllm000.', '..0ll999880.', '..0lllll000.'];
var SLEG0 = ['..0llll0....', '..0llll0....', '..0ll0ll0...', '..0cc0cc0...', '..000.000...'], SLEG1 = ['..0llll0....', '.0llllll0...', '.0ll0.0ll0..', '.0cc0.0cc0..', '.000..000...'];
(function () {
  var d0 = BM.fromRows(PD.concat(LEG0)), d1 = BM.fromRows(PD.concat(LEG1)), u0 = BM.fromRows(PU.concat(LEG0)), u1 = BM.fromRows(PU.concat(LEG1));
  var s0 = BM.fromRows(PS.concat(SLEG0)), s1 = BM.fromRows(PS.concat(SLEG1));
  /* pilot_{dir}{frame}: dir 0 down, 1 up, 2 right, 3 left. four frames each */
  var sets = [[d0, d1, d0, d1.flipH()], [u0, u1, u0, u1.flipH()], [s0, s1, s0, s1], [s0.flipH(), s1.flipH(), s0.flipH(), s1.flipH()]];
  for (var d = 0; d < 4; d++) for (var f = 0; f < 4; f++) { PIXS['pilot_' + d + f] = sets[d][f]; PIXS['pilot_' + d + f + 'w'] = sets[d][f].tint(WHITE); }
  add('swim_0', s0.rot(), 'f'); add('swim_1', s1.rot(), 'f'); add('swim_0w', s0.rot().tint(WHITE), 'f');
  for (f = 0; f < 4; f++) add('hatch_' + f, d0.sub(0, 0, 12, 4 + f * 4));
  add('pdie_0', d0.tint(WHITE)); add('pdie_1', d0.map(function (o, x, y) { return (x + y) % 2 ? 0 : o; })); add('pdie_2', d0.map(function (o, x, y) { return (x + y * 2) % 4 ? 0 : o; }));
})();

/* ---------- pickups ---------- */
rows('cell', ['..0000..', '.0ghhg0.', '0gh5hgg0', '0ghhggg0', '0gggggf0', '0ggggff0', '.0gfff0.', '..0000..']);
rows('cellL', ['...0000...', '..0hhhh0..', '.0hh55hh0.', '0hg5555gh0', '0gg5555gg0', '0ggg55ggg0', '0fggggggf0', '.0ffggff0.', '..0ffff0..', '...0000...']);
rows('fuel', ['..0000..', '.0k55k0.', '.0jjjj0.', '0jk55jj0', '0jkjjji0', '0jjjjii0', '.0jiii0.', '..0000..']);
rows('fuelL', ['...0000...', '..0k55k0..', '..0jjjj0..', '.0kk55kk0.', '0jk5555kj0', '0jkk55kjj0', '0jjkkjjii0', '.0jjjjii0.', '..0iiii0..', '...0000...']);
rows('gun', ['.000000.', '0eeeeee0', '0e0000e0', '0e0eeee0', '0e0e00e0', '0e0000e0', '0dddddd0', '.000000.']);
rows('gunL', ['..000000..', '.0eeeeee0.', '0ee5555ee0', '0e500005e0', '0e50eeeee0', '0e50e005e0', '0e500005e0', '0ee5555ee0', '.0dddddd0.', '..000000..']);
rows('gear', ['.0.00.0.', '0e0ee0e0', '.0eeee0.', '0ee00ee0', '0ed00de0', '.0dddd0.', '0d0dd0d0', '.0.00.0.']);
rows('chip', ['........', '.000000.', '0mmmmmm0', '0m0nn0m0', '0mmmmmm0', '0llllll0', '.0.00.0.', '........']);
rows('lettuce', ['..0000..', '.0hhgh0.', '0hghhgh0', '0ghhghg0', '0hgghhg0', '.0ghgg0.', '..0gg0..', '...00...']);
(function () {
  var icons = [['......5.', '.....545', '....545.', 'k..545..', '.k545...', '..b5....', '.c.k....', 'c.......'],
    ['.....445', '...44...', '.44.....', 'c4444445', '.44.....', '...44...', '.....445', '........'],
    ['..eeee..', '..eee...', '.eee....', '.eeeee..', '...ee...', '..ee....', '.ee.....', '.e......']];
  var parts = [['........', '......44', '333333v4', '3444444v', '333333v4', '..22....', '.2222...', '........'],
    ['...ee...', '..edde..', '..eddc..', '..ed0c..', '..e0dc..', '..ddcc..', '..3333..', '..2222..'],
    ['.555555.', '54444445', '.322223.', '..k..k..', '.kkk.kkk', '..k5.k5.', '..n..n..', '........'],
    ['k.k.k.k.', 'jjjjjjjj', 'j3v33v3j', 'jv3vv3vj', 'j3v33v3j', 'jjjjjjjj', '.k.k.k.k', '........'],
    ['...m....', '..mnm...', '.mnnmm..', '.mnmmml.', 'mmmmmmll', 'mmmmmlll', '.mmmlll.', '..llll..'],
    ['..c.....', '.cc..c..', '.cdc.cc.', 'cdecccdc', 'cdeedeec', 'cdeeeedc', '.cdeedc.', '..cccc..'],
    ['....ee..', '...ee...', '..ee....', '.eeeeee.', '....ee..', '...ee...', '..ee....', '.e......'],
    ['.hhh....', 'h.g.h...', 'h.g.h...', '.hhhhhhh', '...g.h.h', '......h.', '........', '........']];
  icons.forEach(function (r, i) {
    var ic = BM.fromRows(r); add('ic_sub' + i, ic);
    var pip = BM.fromRows(['..0000..', '.0bbbb0.', '0bbbbbb0', '0bbbbbb0', '0bbbbbb0', '0abbbba0', '.0aaaa0.', '..0000..']);
    var a = new Pix(10, 10); a.blit(pip, 1, 1); a.blit(ic.map(function () { return WHITE; }).sub(1, 1, 6, 6), 2, 2); add('ammo' + i, a);
    var box = new Pix(14, 14); box.rect(0, 0, 14, 14, K); box.rect(1, 1, 12, 12, c('1')); box.rect(1, 1, 12, 1, c('m')); box.rect(1, 12, 12, 1, c('l')); box.rect(1, 1, 1, 12, c('m')); box.rect(12, 1, 1, 12, c('l')); box.blit(ic, 3, 3); add('subbox' + i, box);
  });
  parts.forEach(function (r, i) {
    var ic = BM.fromRows(r); add('ic_part' + i, ic);
    for (var f = 0; f < 4; f++) { // the glowing part drop: an orb with the icon turning inside
      var o = new Pix(16, 16); o.ell(8, 8, 7.5, 7.5, BM.withA(c('k'), 90)); o.ell(8, 8, 6, 6, c('1')); o.ell(8, 8, 6, 6 - 0.01, c('1'));
      for (var a2 = 0; a2 < 16; a2++) { var an = a2 / 16 * 6.283 + f * 0.4; o.set(8 + Math.cos(an) * 6.4, 8 + Math.sin(an) * 6.4, a2 % 2 ? c('k') : WHITE); }
      var sq = f === 0 ? ic : f === 2 ? ic.flipH() : null;
      if (sq) o.blit(sq, 4, 4); else { for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) { var pc2 = ic.get(x, y); if (pc2) o.set(4 + 2 + (x >> 1), 4 + y, pc2); } }
      add('part' + i + '_' + f, o);
    }
  });
  function hexa(name, a, b, hi) { var p = new Pix(12, 12); for (var y = 0; y < 12; y++) { var ins = y < 3 ? 3 - y : y > 8 ? y - 8 : 0; p.rect(ins, y, 12 - ins * 2, 1, y < 6 ? a : b); } p.rect(4, 2, 3, 1, hi); p.rect(3, 3, 1, 3, hi); p.rect(5, 5, 2, 2, hi); add(name, p.outline(K)); }
  hexa('pcore', c('e'), c('d'), WHITE); hexa('pilotcore', c('4'), c('3'), WHITE);
  var t = new Pix(9, 7); t.rect(1, 1, 7, 3, WHITE); t.rect(1, 3, 7, 1, c('c')); t.rect(3, 0, 3, 1, c('j')); t.rect(6, 1, 3, 1, c('3')); t.ell(2, 5.5, 1.5, 1.5, c('3')); t.ell(4.5, 5.5, 1.5, 1.5, c('3')); t.ell(7, 5.5, 1.5, 1.5, c('3')); add('ic_tank', t);
  rows('ic_pilot', ['.ccccc.', 'cdddddc', 'c1nn11c', '.99999.', '.lllll.', 'l.lll.l', '..2.2..']);
})();

/* ---------- shots ---------- */
(function () {
  function orb(w, h, a, b, core) { var p = new Pix(w, h); p.ell(w / 2, h / 2, w / 2, h / 2, a); p.ell(w / 2, h / 2, w / 2 - 1, h / 2 - 1, b); if (core) p.ell(w / 2, h / 2, Math.max(0.8, w / 2 - 2.2), Math.max(0.8, h / 2 - 2.2), core); return p; }
  var b = new Pix(8, 3); b.rect(0, 1, 3, 1, c('j')); b.rect(2, 0, 6, 3, c('k')); b.rect(3, 1, 5, 1, WHITE); b.set(7, 0, 0); b.set(7, 2, 0); add('bolt_h', b, 'f'); add('bolt_v', b.rot().rot().rot());
  var s = new Pix(11, 5); s.rect(0, 2, 3, 1, c('c')); s.ell(6.5, 2.5, 4.5, 2.5, c('d')); s.rect(4, 1, 6, 3, c('e')); s.rect(6, 2, 4, 1, WHITE); s.set(1, 1, c('d')); s.set(1, 3, c('d')); add('shell_h', s, 'f'); add('shell_v', s.rot().rot().rot()); add('shell_d', s.rot());
  var pi = new Pix(4, 2); pi.rect(0, 0, 4, 2, c('n')); pi.rect(1, 0, 3, 1, WHITE); add('pistol', pi);
  add('gb_0', orb(4, 4, c('k'), WHITE)); add('gb_1', orb(5, 5, c('m'), c('k'), WHITE)); add('gb_2', orb(6, 6, c('g'), c('e'), WHITE)); add('gb_3', orb(7, 7, c('d'), c('e'), WHITE));
  var m = new Pix(8, 5); m.rect(1, 1, 6, 3, WHITE); m.rect(6, 2, 2, 1, c('k')); m.rect(5, 1, 1, 3, c('m')); m.rect(0, 1, 1, 3, c('k')); m.set(1, 0, c('3')); m.set(1, 4, c('3'));
  for (var a = 0; a < 8; a++) { // eight headings so missiles can turn
    var p = new Pix(9, 9), an = a / 8 * 6.283, cs = Math.cos(an), sn = Math.sin(an);
    for (var y = 0; y < 9; y++) for (var x = 0; x < 9; x++) { var u = (x - 4) * cs + (y - 4) * sn + 4, v = -(x - 4) * sn + (y - 4) * cs + 2; var col = m.get(Math.round(u), Math.round(v)); if (col) p.set(x, y, col); }
    add('missile_' + a, p);
  }
  var g = new Pix(5, 5); g.ell(2.5, 2.5, 2.5, 2.5, K); g.ell(2.5, 2.5, 1.6, 1.6, c('f')); g.set(1, 1, c('h')); add('grenade', g);
  var RO = c('c');
  add('e_orb', orb(6, 6, RO, c('e'), WHITE)); add('e_big', orb(9, 9, RO, c('d'), c('e')));
  add('e_fire_0', orb(7, 7, c('b'), RO, c('e'))); add('e_fire_1', orb(7, 7, RO, c('d'), WHITE));
  var ic = new Pix(4, 9); for (y = 0; y < 9; y++) { var w = y < 3 ? 4 : y < 6 ? 2 : 1; ic.rect((4 - w) >> 1, y, w, 1, y < 2 ? RO : c('n')); } ic.set(1, 3, WHITE); add('e_icicle', ic.outline(RO));
  add('e_pearl', orb(6, 6, RO, c('s'), WHITE)); add('e_rock', orb(9, 9, RO, c('7'), c('8')));
  var bm = new Pix(7, 8); bm.ell(3.5, 4.5, 3.5, 3.5, c('1')); bm.set(2, 3, c('3')); bm.rect(3, 0, 1, 2, c('8')); bm.set(4, 0, RO); add('e_bomb', bm.outline(RO));
  var dr = new Pix(4, 6); dr.ell(2, 3.5, 2, 2.5, c('h')); dr.set(1, 0, c('h')); dr.set(1, 3, WHITE); add('e_drip', dr.outline(RO));
  var cl = new Pix(12, 12); cl.ell(6, 6, 6, 6, BM.withA(RO, 150)); cl.ell(5, 5, 3.5, 3.5, BM.withA(c('d'), 170)); cl.ell(8, 8, 2, 2, BM.withA(c('p'), 170)); add('e_cloud', cl);
  var sp = new Pix(5, 5); sp.rect(2, 0, 1, 5, c('e')); sp.rect(0, 2, 5, 1, c('e')); sp.set(2, 2, WHITE); add('e_spark', sp.outline(RO));
  var tr = new Pix(8, 8); tr.ell(4, 4, 4, 4, BM.withA(RO, 170)); tr.ell(4, 4, 2, 2, BM.withA(c('e'), 200)); add('e_trail', tr);
  var wr = new Pix(10, 10); wr.rect(4, 1, 2, 8, c('3')); wr.rect(2, 0, 6, 3, c('4')); wr.rect(4, 0, 2, 2, 0); wr.rect(3, 8, 4, 2, c('4')); add('e_wrench_0', wr.outline(RO)); add('e_wrench_1', wr.rot().outline(RO));
  var st = new Pix(8, 8); st.line(1, 6, 6, 1, c('e')); st.line(2, 7, 7, 2, RO); add('e_sting', st);
})();

/* ---------- effects ---------- */
(function () {
  var f, p;
  for (f = 0; f < 6; f++) {
    p = new Pix(32, 32); var Y = c('e'), O = c('c'), R = c('b'), a, r;
    if (f === 0) { p.ell(16, 16, 4, 4, Y); p.ell(16, 16, 2.4, 2.4, WHITE); p.rect(15, 9, 2, 14, WHITE); p.rect(9, 15, 14, 2, WHITE); }
    else if (f === 1) { for (a = 0; a < 8; a++) p.line(16, 16, 16 + Math.cos(a * 0.7854) * (a % 2 ? 9 : 12), 16 + Math.sin(a * 0.7854) * (a % 2 ? 9 : 12), O); p.ell(16, 16, 7, 7, Y); p.ell(16, 16, 4, 4, WHITE); }
    else if (f === 2) { p.ell(16, 16, 11, 11, O); p.ell(16, 16, 8, 8, Y); p.ell(14, 14, 4, 4, WHITE); for (a = 0; a < 8; a++) p.rect(Math.round(16 + Math.cos(a * 0.7854 + 0.4) * 12) - 1, Math.round(16 + Math.sin(a * 0.7854 + 0.4) * 12) - 1, 2, 2, R); }
    else if (f === 3) { p.ell(16, 16, 13.5, 13.5, R); p.ell(16, 16, 12, 12, O); p.ell(16, 16, 8, 8, 0); p.ell(10, 10, 2, 2, Y); p.ell(22, 12, 1.5, 1.5, Y); p.ell(13, 23, 1.5, 1.5, Y); }
    else if (f === 4) { for (a = 0; a < 8; a++) { r = 13; p.ell(16 + Math.cos(a * 0.7854) * r, 16 + Math.sin(a * 0.7854) * r, 2.4, 2.4, a % 2 ? R : O); } for (a = 0; a < 5; a++) p.set(Math.round(16 + Math.cos(a * 1.3) * 7), Math.round(16 + Math.sin(a * 1.3) * 7), Y); }
    else { for (a = 0; a < 6; a++) p.ell(16 + Math.cos(a * 1.05 + 0.3) * 11, 15 + Math.sin(a * 1.05 + 0.3) * 10, 2.6 - (a % 2) * 0.8, 2.6 - (a % 2) * 0.8, a % 2 ? c('2') : c('3')); }
    add('boom_' + f, p);
  }
  for (f = 0; f < 3; f++) { p = new Pix(8, 8); p.ell(4, 5 - f, 2 + f, 1.5 + f * 0.7, BM.withA(c('4'), 200 - f * 60)); add('dust_' + f, p); }
  p = new Pix(4, 4); p.ell(2, 2, 2, 2, BM.withA(c('n'), 200)); p.set(2, 2, 0); p.set(1, 1, WHITE); add('bubble', p);
  for (f = 0; f < 2; f++) { p = new Pix(6, 8); p.rect(1, 0, 4, 3 + f * 2, c('k')); p.rect(2, 0, 2, 2 + f * 2, WHITE); p.rect(2, 3 + f * 2, 2, 2, c('m')); p.set(2 + f, 6 + f, c('l')); add('jet_' + f, p); }
  p = new Pix(10, 10); p.rect(4, 0, 2, 10, c('e')); p.rect(0, 4, 10, 2, c('e')); p.ell(5, 5, 3.2, 3.2, c('e')); p.ell(5, 5, 2, 2, WHITE); p.set(2, 2, c('d')); p.set(7, 2, c('d')); p.set(2, 7, c('d')); p.set(7, 7, c('d')); add('flash', p);
  for (f = 0; f < 2; f++) { p = new Pix(12, 16); var x = 6; for (var y = 0; y < 16; y++) { x += ((y * 7 + f * 5) % 5) - 2; x = Math.max(2, Math.min(9, x)); p.rect(x - 1, y, 3, 1, c('e')); p.set(x, y, WHITE); } add('bolt_col_' + f, p); }
  p = new Pix(10, 44); for (f = 0; f < 2; f++) { p = new Pix(10, 44); for (y = 0; y < 44; y++) { var w = 3 + ((y * 5 + f * 3) % 4) + (y > 34 ? 2 : 0); p.rect(5 - (w >> 1), y, w, 1, y < 6 ? c('e') : c('c')); p.rect(4, y, 2, 1, y % 3 === f ? WHITE : c('e')); } add('geyser_' + f, p); }
  for (f = 0; f < 2; f++) { p = new Pix(10, 40); for (y = 0; y < 40; y += 4) p.ell(5 + (((y >> 2) + f) % 2 ? 1 : -1), y + 2, 3 + (y % 8 ? 1 : 0), 2.5, BM.withA(WHITE, 150 - y * 2)); add('steam_' + f, p); }
  p = new Pix(12, 6); p.rect(0, 2, 12, 4, c('2')); p.rect(2, 0, 8, 3, c('3')); p.rect(3, 0, 6, 1, c('v')); add('nozzle', p);
  /* Gordo: small (the real one) and a big far-off silhouette */
  rows('gordo', ['......0000......', '....00ghhg00....', '...0ghghhghg0...', '..0ghhghhghhg0..', '..0hghhgghhgh0.0', '.00ggghhhhggg000', '0990fffffffff090', '0990.0990.0990..', '.00...00...00...']);
  p = new Pix(48, 30); p.ell(22, 16, 19, 12, c('1')); p.rect(3, 16, 38, 14, 0); p.ell(22, 17, 19, 3, c('1')); p.ell(42, 14, 5, 4, c('1')); p.rect(8, 18, 6, 8, c('1')); p.rect(30, 18, 6, 8, c('1'));
  for (f = 0; f < 5; f++) p.set(12 + f * 5, 8 + (f % 2) * 3, c('g')); p.set(44, 13, c('h')); for (y = 0; y < 30; y++) for (f = 0; f < 48; f++) if ((f + y) & 1) p.set(f, y, 0); // far away: a dithered shape
  add('gordo_far', p, 'f');
})();
})();
