/* B-Master TankMan - renderhd.js
   Draws the generated HD art set (art/, listed in art/atlas.js): layered terrain with ragged edges and turf, sliding
   liquids, soft shadows, coloured light, backdrops with two depths, the tank from its separate parts, and window frames.
   render.js calls in here when the HD pictures are present and falls back to the code-drawn art when they are not.
   Like the rest of the game it only uses fillRect and drawImage, so the browser-free checks can paint it too. */
(function () {
'use strict';
var BM = window.BM, T = BM.T, TF = BM.TFLAG, F = BM.F, DT = BM.DT, SPR = BM.SPR, TC = BM.TILE_CELL, DC = BM.DCELL, A = window.BM_ART || null;
var HD = BM.HD = { on: !!(A && A.hd && A.S === BM.S && typeof Image !== 'undefined'), im: {}, need: 0, got: 0, failed: false };
function fl(v) { return Math.floor(v / 16); }
function hash(x, y) { return ((x * 73856093) ^ (y * 19349663)) >>> 0; }
HD.load = function () {
  if (!HD.on || HD.need) return; var c = A.common || {}, k, list = {}; for (k in c) list[k] = c[k]; if (A.title) list.title = A.title;
  Object.keys(list).forEach(function (n) { var im = new Image(); HD.need++; im.onload = function () { HD.im[n] = im; HD.got++; }; im.onerror = function () { HD.failed = true; }; im.src = list[n]; });
};
HD.ready = function (rg) { return HD.on && !HD.failed && HD.im.tiles && HD.im.blk && HD.im.shade && HD.im.liq && HD.im.surf && rg && rg.rock && rg.edge && rg.rt; };
HD.dready = function (rg) { return HD.on && !HD.failed && HD.im.dtiles && HD.im.shade && HD.im.liq && rg && rg.rock && rg.dun && rg.rt; };
/* the names of mirrored and flashing copies are not separate pictures: they are the same picture drawn another way */
HD.base = function (n) {
  if (!HD.on) return null; var s = A.spr, m; n = n.replace(/^pilot_3/, 'pilot_2'); if (s[n]) return { n: n, f: false, w: false };
  m = /^(.*?)(fw|wf|f|w)$/.exec(n); return m && s[m[1]] ? { n: m[1], f: m[2].indexOf('f') >= 0, w: m[2].indexOf('w') >= 0 } : null;
};
HD.register = function () {
  var S = BM.S, n; function reg(name, e, f, w) { var s = SPR[name] || (SPR[name] = {}); s.pg = e[0]; s.x = e[1] / S; s.y = e[2] / S; s.w = e[3] / S; s.h = e[4] / S; s.flip = f; s.flash = w; s.art = false; if (!s.c) s.c = BM.blankCv; }
  for (n in A.spr) { var e = A.spr[n]; reg(n, e, false, false); reg(n + 'f', e, true, false); reg(n + 'w', e, false, true); reg(n + 'fw', e, true, true); reg(n + 'wf', e, true, true); }
  for (n = 0; n < 4; n++) if (A.spr['pilot_2' + n]) { reg('pilot_3' + n, A.spr['pilot_2' + n], true, false); reg('pilot_3' + n + 'w', A.spr['pilot_2' + n], true, true); }   // walking left = walking right, mirrored
};

/* ---------- light and shadow ---------- */
/* a round coloured light: k = one of w o y c b g r p, r = radius in units */
var glow = BM.glow = function (ctx, k, x, y, rx, al, ry) {
  var s = SPR['glow_' + k]; if (!s || !s.art || al <= 0) return; ry = ry || rx;
  ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true; ctx.globalAlpha = Math.min(1, al); ctx.drawImage(s.c, s.x, s.y, s.w, s.h, x - rx, y - ry, rx * 2, ry * 2);
  ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'source-over';
};
BM.shadow = function (ctx, x, y, rx, ry, al) { var s = SPR.shadow; if (!s || !s.art) return; ctx.imageSmoothingEnabled = true; ctx.globalAlpha = al || 0.6; ctx.drawImage(s.c, s.x, s.y, s.w, s.h, x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false; };
HD.vignette = function (ctx, al) { if (!HD.im.vig) return; ctx.imageSmoothingEnabled = true; ctx.globalAlpha = al; ctx.draw1x(HD.im.vig, 0, 0, 384, 216, 0, 0, 384, 216); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false; };
/* how deep in the rock each corner of a tile is: 0 at open space .. 3 */
function corner(R, x, y) {
  var c = R.cols, r = R.rows, l = 3, i, j; for (j = y - 1; j <= y; j++) for (i = x - 1; i <= x; i++) { if (i < 0 || j < 0 || i >= c || j >= r) continue; var k = j * c + i; if (!(TF[R.t[k]] & F.SOLID)) return 0; var d = R.deep[k] + 1; if (d < l) l = d; }
  return l;
}
function solidAt(R, x, y) { return x < 0 || y < 0 || x >= R.cols || y >= R.rows || (TF[R.t[y * R.cols + x]] & F.SOLID) ? 1 : 0; }
/* is there water in this tile: a water tile, or a ledge, sign or door standing under water */
function wetAt(R, x, y) { if (x < 0 || y < 0 || x >= R.cols || y >= R.rows) return false; var k = y * R.cols + x, id = R.t[k]; if (TF[id] & F.WATER) return true; return id !== T.EMPTY && !(TF[id] & (F.SOLID | F.MAGMA)) && y > 0 && !!(TF[R.t[k - R.cols]] & F.WATER); }
/* how a strip on the top (dy -1) or underside (dy 1) of a block ends at its left and right: 0 it runs on, 1 open air, 2 it meets a wall */
function ends(R, x, y, dy) { function e(d) { return !solidAt(R, x + d, y) ? 1 : solidAt(R, x + d, y + dy) ? 2 : 0; } return e(-1) + 3 * e(1); }
/* does lava show its surface here: open above, or beside a tile whose surface shows */
function lavaTop(R, x, y) { function o(i) { if (i < 0 || i >= R.cols || R.t[y * R.cols + i] !== T.MAGMA) return false; return y > 0 && !(TF[R.t[(y - 1) * R.cols + i]] & (F.MAGMA | F.SOLID)); } if (o(x)) return true; return y > 0 && !(TF[R.t[(y - 1) * R.cols + x]] & F.MAGMA) && (o(x - 1) || o(x + 1)); }
/* the same for a side face: how it ends above (dy -1) or below (dy 1). dx = which side */
function tip(R, x, y, dx, dy) { return !solidAt(R, x, y + dy) ? 1 : solidAt(R, x + dx, y + dy) ? 2 : 0; }
function rocky(id) { return id === T.SOLID || id === T.CRACKED || id === T.GRASS; }
function shadeTile(ctx, i, px, py) { if (i) ctx.draw1x(HD.im.shade, (i & 15) * 64, (i >> 4) * 64, 64, 64, px, py, 16, 16); }
function aoTile(ctx, i, px, py) { if (i) ctx.draw1x(HD.im.shade, i * 64, 1024, 64, 64, px, py, 16, 16); }

HD.wetAt = function (R, x, y) { return wetAt(R, Math.floor(x / 16), Math.floor(y / 16)); };
/* a body made of overlapping pieces that follows a line of points: pts from the head backward, name = sprites name_0..15,
   k0 / k1 = size at the neck and at the tail, flip = keep the back on top when it heads right */
BM.serpent = function (ctx, pts, name, flash, k0, k1, flip) {
  var i, j, N = 7, n = (pts.length - 1) * N; ctx.imageSmoothingEnabled = true;
  for (i = n; i >= 1; i--) {
    j = Math.min(pts.length - 2, Math.floor(i / N)); var q = i / N - j, a = pts[j], b = pts[j + 1], x = a.x + (b.x - a.x) * q, y = a.y + (b.y - a.y) * q, th = Math.atan2(a.y - b.y, a.x - b.x), m = flip && Math.cos(th) > 0;
    var idx = ((Math.round((m ? Math.PI - th : th) / 0.3927) % 16) + 16) % 16, s = SPR[name + '_' + idx], k = k0 + (k1 - k0) * i / n; if (!s) continue; var w = s.w * k, h = s.h * k;
    if (m) ctx.flipImage(s.c, s.x, s.y, s.w, s.h, x - w / 2, y - h / 2, w, h); else ctx.drawImage(s.c, s.x, s.y, s.w, s.h, x - w / 2, y - h / 2, w, h);
    if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; if (m) ctx.flipImage(s.c, s.x, s.y, s.w, s.h, x - w / 2, y - h / 2, w, h); else ctx.drawImage(s.c, s.x, s.y, s.w, s.h, x - w / 2, y - h / 2, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }
  ctx.imageSmoothingEnabled = false;
};

/* ---------- backdrops ---------- */
var MOTE = [null, ['y', -0.08, 0.05], ['y', 0.05, 0.12], ['o', -0.35, 0.1], ['w', 0.4, 0.12], ['c', -0.3, 0.04], ['y', -0.12, 0.15], ['p', -0.06, 0.1], ['g', -0.1, 0.12]];
HD.backdrop = function (ctx, rg, x, reg, frame) {
  if (!rg.bg) return false; var S = BM.S, bx = -Math.floor(((x * 0.2) % 512) * S) / S, nx = -Math.floor(((x * 0.45) % 512) * S) / S, i;
  ctx.imageSmoothingEnabled = true; for (i = 0; i < 2; i++) ctx.draw1x(rg.bg, 0, 0, rg.bg.width, rg.bg.height, bx + i * 512, 0, 512, 216);
  if (rg.near) for (i = 0; i < 2; i++) ctx.draw1x(rg.near, 0, 0, rg.near.width, rg.near.height, nx + i * 512, 0, 512, 216);
  ctx.imageSmoothingEnabled = false;
  var m = MOTE[reg]; if (m) for (i = 0; i < 22; i++) { var h = hash(i + 3, i * 7 + reg), sp = 0.6 + (h % 100) / 100, px = (((h % 397) + frame * m[2] * sp - x * (0.3 + (i % 3) * 0.12)) % 400 + 400) % 400 - 8, py = (((h >> 8) % 223 + frame * m[1] * sp) % 230 + 230) % 230 - 7, tw = 0.35 + 0.3 * Math.sin(frame / 23 + i); glow(ctx, m[0], px + Math.sin(frame / 40 + i) * 3, py, 1.4 + (i % 4) * 0.7, tw); }
  return true;
};

/* ---------- the side-view world ---------- */
function cell(ctx, im, n, px, py) { ctx.drawImage(im, (n & 15) * 16, (n >> 4) * 16, 16, 16, px, py, 16, 16); }
function liquid(ctx, kind, tx, ty, px, py, dx, dy, al, y0) {
  var S = BM.S, ox = ((((tx & 3) * 16 + dx) % 64) + 64) % 64, oy = ((((ty & 3) * 16 + dy) % 64) + 64) % 64; y0 = y0 || 0; if (al < 1) ctx.globalAlpha = al;
  ctx.draw1x(HD.im.liq, Math.round((kind * 80 + ox) * S), Math.round((oy + y0) * S), 16 * S, (16 - y0) * S, px, py + y0, 16, 16 - y0); if (al < 1) ctx.globalAlpha = 1;
}
function surface(ctx, kind, fr, px, py) { ctx.drawImage(HD.im.surf, ((fr >> 3) & 7) * 16, kind * 8, 16, 8, px, py, 16, 8); }
HD.tiles = function (ctx, G, front, ox, oy) {
  var R = G.R, rg = BM.gfx.rg, c = R.cols, im = HD.im.tiles, fr = G.frame, f2 = (fr >> 4) & 1, f4 = (fr >> 2) & 3, cp = G.save.cp, x0 = Math.max(0, fl(ox) - 1), y0 = Math.max(0, fl(oy) - 1), x1 = Math.min(c - 1, fl(ox + 383) + 1), y1 = Math.min(R.rows - 1, fl(oy + 215) + 1), tx, ty, i, id, px, py, m, h, up, v;
  if (front) return frontTiles(ctx, R, rg, fr, x0, y0, x1, y1, ox, oy);
  var gd = R.gordo && G.gordoOff < 260 ? R.gordo.x + G.gordoOff * 0.5 : -999;                  // where Gordo is showing himself: no props in front of him
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {      // big scenery first, behind everything
    i = ty * c + tx; if (Math.abs(tx * 16 + 16 - gd) < 56) continue; if (R.t[i] !== T.EMPTY || tx + 1 >= c || ty < 1 || ty + 1 >= R.rows) continue; h = hash(tx, ty); if (h % 7 > 1 || (tx & 1) || hash(tx - 2, ty) % 7 < 2) continue;
    if (R.t[i + 1] !== T.EMPTY || R.t[i - c] !== T.EMPTY || R.t[i - c + 1] !== T.EMPTY) continue;
    px = tx * 16 - ox; py = ty * 16 - oy; v = -1;
    if (R.t[i + c] === T.SOLID && R.t[i + c + 1] === T.SOLID) v = 1 + ((h >> 5) & 1); else if (ty > 1 && R.t[i - 2 * c] === T.SOLID && R.t[i - 2 * c + 1] === T.SOLID) v = 0;
    if (v >= 0) { if ((h >> 7) & 1) ctx.flipImage(rg.rt, v * 32, 16, 32, 32, px, py - 16, 32, 32); else ctx.drawImage(rg.rt, v * 32, 16, 32, 32, px, py - 16, 32, 32); }
  }
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {
    i = ty * c + tx; id = R.t[i]; px = tx * 16 - ox; py = ty * 16 - oy; m = R.mask[i];
    if (id === T.SOLID || id === T.GRASS || id === T.CRACKED || id === T.CRAWL) {
      if (id === T.CRACKED) ctx.drawImage(rg.rt, 0, 0, 16, 16, px, py, 16, 16); else if (id === T.CRAWL) ctx.drawImage(rg.rt, 16, 0, 16, 16, px, py, 16, 16);
      else ctx.drawImage(rg.rock, (tx & 7) * 16, (ty & 7) * 16, 16, 16, px, py, 16, 16);
      if (id === T.SOLID || id === T.GRASS) shadeTile(ctx, corner(R, tx, ty) | (corner(R, tx + 1, ty) << 2) | (corner(R, tx, ty + 1) << 4) | (corner(R, tx + 1, ty + 1) << 6), px, py);
      continue;
    }
    if (!(TF[id] & F.SOLID)) {
      if (id === T.EMPTY && ty > 0 && ty < R.rows - 1 && Math.abs(tx * 16 + 8 - gd) >= 44) {                  // small props under ceilings and on floors, chosen by position so they never move
        h = hash(tx, ty); v = -1; if (R.t[i - c] === T.SOLID && h % 6 === 0) v = 4 + ((h >> 4) & 1); else if (R.t[i + c] === T.SOLID && h % 5 === 1) v = 6 + ((h >> 4) & 1);
        if (v >= 0) { if ((h >> 9) & 1) ctx.flipImage(rg.rt, v * 16, 0, 16, 16, px, py, 16, 16); else ctx.drawImage(rg.rt, v * 16, 0, 16, 16, px, py, 16, 16); }
      }
      if (id !== T.WATER && id !== T.MAGMA && id !== T.HONEY) {           // the rock casts a soft shadow on the backdrop round it
        var u = solidAt(R, tx, ty - 1), d = solidAt(R, tx, ty + 1), l = solidAt(R, tx - 1, ty), r = solidAt(R, tx + 1, ty);
        aoTile(ctx, (u | l | solidAt(R, tx - 1, ty - 1)) | ((u | r | solidAt(R, tx + 1, ty - 1)) << 1) | ((d | l | solidAt(R, tx - 1, ty + 1)) << 2) | ((d | r | solidAt(R, tx + 1, ty + 1)) << 3), px, py);
      }
    }
    v = -1; up = ty > 0 ? TF[R.t[i - c]] | (wetAt(R, tx, ty - 1) ? F.WATER : 0) : F.SOLID;
    if (!(TF[id] & F.WATER) && id !== T.EMPTY && wetAt(R, tx, ty)) liquid(ctx, 0, tx, ty, px, py, fr * 0.09, Math.sin(fr / 50) * 3, 0.72, 0);
    switch (id) {
      case T.EMPTY: case T.SENT: case T.BGOPEN: continue;
      case T.SOFT: ctx.drawImage(rg.rock, (tx & 7) * 16, (ty & 7) * 16, 16, 16, px, py, 16, 16); v = 144 + m; break;
      case T.TREAD: case T.ICE: ctx.drawImage(HD.im.blk, (id === T.TREAD ? 0 : 64) + (tx & 3) * 16, (ty & 3) * 16, 16, 16, px, py, 16, 16); v = (id === T.TREAD ? 32 : 48) + m; break; case T.SPIKE: v = TC.SPIKE; break; case T.CRYSTAL: v = TC.CRYSTAL; break; case T.BUD: v = TC.BUD; break; case T.THINICE: v = TC.THINICE; break;
      case T.PDOOR: v = TC.PDOOR; break; case T.LADDER: v = TC.LADDER; break; case T.SIGN: v = TC.SIGN; break; case T.LGATE: v = TC.LGATE; break; case T.BGATE: v = TC.BGATE; break; case T.KEYDOOR: v = TC.KEYDOOR; break; case T.LEVER: v = TC.LEVER; break;
      case T.RELAY: v = TC.RELAY; break; case T.RELAY_ON: v = TC.RELAY + 1; break; case T.CONV_R: v = TC.CONV_R + f4; break; case T.CONV_L: v = TC.CONV_L + f4; break; case T.GATEWAY: if (SPR.gate_frame && SPR.gate_frame.art) continue; v = TC.GATEWAY + f2; break;
      case T.WIND_L: case T.WIND_R: v = TC.WIND; px += (id === T.WIND_L ? -1 : 1) * ((fr * 0.7) % 16) - (id === T.WIND_L ? 0 : 16); break;
      case T.CHECK: v = TC.CHECK + (cp && cp.r === R.id && R.checks[cp.i] && R.checks[cp.i].tx === tx && R.checks[cp.i].ty === ty ? 1 : 0); break;
      case T.DOOR: v = TC.DOOR; if (ty > 0 && R.t[i - c] === T.EMPTY) cell(ctx, im, TC.DOORTOP, px, py - 16); break;
      case T.ONEWAY: continue;                                              // ledges come after everything beside them: their ends reach over
      case T.HONEY: { var hs = function (x, y) { var q = x < 0 || y < 0 || x >= c || y >= R.rows ? T.SOLID : R.t[y * c + x]; return q === T.HONEY || (TF[q] & F.SOLID) ? 1 : 0; }, hq = SPR['hny_' + (hs(tx, ty - 1) + 2 * hs(tx + 1, ty) + 4 * hs(tx, ty + 1) + 8 * hs(tx - 1, ty))]; if (hq) ctx.drawImage(hq.c, hq.x, hq.y, hq.w, hq.h, px, py, 16, 16); else liquid(ctx, 2, tx, ty, px, py, fr * 0.02, 0, 0.92); continue; }
      case T.WATER: v = !(up & (F.WATER | F.SOLID)); liquid(ctx, 0, tx, ty, px, py, fr * 0.09, Math.sin(fr / 50) * 3, 0.72, v ? 3 : 0); if (v) surface(ctx, 0, fr, px, py); continue;
      case T.CUR_L: case T.CUR_R: case T.CUR_U: case T.CUR_D: liquid(ctx, 0, tx, ty, px, py, id === T.CUR_L ? fr * 0.8 : id === T.CUR_R ? -fr * 0.8 : 0, id === T.CUR_U ? fr * 0.8 : id === T.CUR_D ? -fr * 0.8 : 0, 0.72); v = TC.CUR + (id - T.CUR_L) * 2 + f2; break;
      case T.MAGMA: v = lavaTop(R, tx, ty); liquid(ctx, 1, tx, ty, px, py, fr * 0.05, 0, 1, v ? 3 : 0); if (v) surface(ctx, 1, fr, px, py);
        l = solidAt(R, tx - 1, ty); r = solidAt(R, tx + 1, ty); d = solidAt(R, tx, ty + 1); aoTile(ctx, (l | (solidAt(R, tx, ty - 1) && !v ? 1 : 0)) | ((r | (solidAt(R, tx, ty - 1) && !v ? 1 : 0)) << 1) | ((l | d) << 2) | ((r | d) << 3), px, py);   // darker toward its banks and its bed
        if (v) glow(ctx, 'o', px + 8, py + 5, 15, 0.4, 7); continue;
    }
    if (v >= 0) cell(ctx, im, v, px, py);
  }
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {
    i = ty * c + tx; if (R.t[i] !== T.ONEWAY) continue; h = (tx > 0 && (R.t[i - 1] === T.ONEWAY || (TF[R.t[i - 1]] & F.SOLID)) ? 0 : 1) | (tx < c - 1 && (R.t[i + 1] === T.ONEWAY || (TF[R.t[i + 1]] & F.SOLID)) ? 0 : 2);
    ctx.drawImage(rg.edge, (tx & 7) * 24, 486 + h * 20, 24, 20, tx * 16 - ox - 4, ty * 16 - oy - 6, 24, 20);
  }
  function side(late) {      // the rock's ragged faces. those that rise beside a floor come after its turf, so they cover its end
    for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {
      i = ty * c + tx; if (!rocky(R.t[i])) continue; m = R.mask[i]; if (m === 15 || !!(m & 1) !== late) continue; px = tx * 16 - ox; py = ty * 16 - oy;
      if (!(m & 8)) ctx.drawImage(rg.edge, (ty & 7) * 10, 342 + (tip(R, tx, ty, -1, -1) + 3 * tip(R, tx, ty, -1, 1)) * 16, 10, 16, px - 4, py, 10, 16);
      if (!(m & 2)) ctx.drawImage(rg.edge, 80 + (ty & 7) * 10, 342 + (tip(R, tx, ty, 1, -1) + 3 * tip(R, tx, ty, 1, 1)) * 16, 10, 16, px + 10, py, 10, 16);
    }
  }
  side(false);
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) { i = ty * c + tx; if (!rocky(R.t[i]) || R.mask[i] & 4) continue; ctx.drawImage(rg.edge, (tx & 7) * 24, 216 + ends(R, tx, ty, 1) * 14, 24, 14, tx * 16 - ox - 4, ty * 16 - oy + 11, 24, 14); }
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {
    i = ty * c + tx; if ((R.t[i] !== T.SOLID && R.t[i] !== T.GRASS) || R.mask[i] & 1) continue; px = tx * 16 - ox - 4; py = ty * 16 - oy - 8; v = ends(R, tx, ty, -1) * 24; ctx.drawImage(rg.edge, (tx & 7) * 24, v, 24, 24, px, py, 24, 24);
    if (R.t[i] === T.GRASS) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ((tx > 0 && R.t[i - 1] !== T.GRASS && R.t[i - 1] !== T.EMPTY) || (tx < c - 1 && R.t[i + 1] !== T.GRASS && R.t[i + 1] !== T.EMPTY) ? 0.22 : 0.5) + 0.12 * Math.sin(fr / 18 + tx * 0.4); ctx.drawImage(rg.edge, (tx & 7) * 24, v, 24, 16, px, py, 24, 16); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }   // the glowing grass that burns: the same turf, alight
  }
  side(true);
};
/* what lies in front of the tank and the creatures: blades of turf, the water they are in, and light */
function frontTiles(ctx, R, rg, fr, x0, y0, x1, y1, ox, oy) {
  var c = R.cols, tx, ty, i, id, px, py, m, up;
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {
    i = ty * c + tx; id = R.t[i]; px = tx * 16 - ox; py = ty * 16 - oy; up = ty > 0 ? TF[R.t[i - c]] | (wetAt(R, tx, ty - 1) ? F.WATER : 0) : F.SOLID;
    if (id === T.SOLID) { m = R.mask[i]; if (!(m & 1)) ctx.drawImage(rg.edge, (tx & 7) * 24, ends(R, tx, ty, -1) * 24, 24, 8.5, px - 4, py - 8, 24, 8.5); }
    else if (wetAt(R, tx, ty)) { var top = !(up & (F.WATER | F.SOLID)); liquid(ctx, 0, tx, ty, px, py, -fr * 0.06, fr * 0.02, 0.3, top ? 3 : 0); if (top) surface(ctx, 0, fr, px, py); }
    else if (id === T.MAGMA && lavaTop(R, tx, ty)) { liquid(ctx, 1, tx, ty, px, py, fr * 0.05, 0, 0.75, 4); surface(ctx, 1, fr, px, py); }
  }
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {
    id = R.t[ty * c + tx]; if (id === T.EMPTY || id === T.SOLID) continue; px = tx * 16 + 8 - ox; py = ty * 16 + 8 - oy;
    if (id === T.MAGMA) { if (!(tx & 1) && !(TF[R.t[(ty - 1) * c + tx]] & (F.MAGMA | F.SOLID))) glow(ctx, 'o', px, py - 6, 34, 0.34 + 0.05 * Math.sin(fr / 19 + tx), 30); }
    else if (id === T.CHECK) glow(ctx, 'g', px, py - 4, 16, 0.28 + 0.08 * Math.sin(fr / 14)); else if (id === T.CRYSTAL || id === T.BUD || id === T.PDOOR || id === T.RELAY_ON) glow(ctx, 'c', px, py, 16, 0.24);
    else if (id === T.DOOR) glow(ctx, 'c', px, py - 20, 20, 0.34 + 0.06 * Math.sin(fr / 17)); else if (id === T.GRASS && !(TF[R.t[(ty - 1) * c + tx]] & F.SOLID)) glow(ctx, 'g', px, py - 9, 17, 0.34 + 0.08 * Math.sin(fr / 18 + tx)); else if (id === T.KEYDOOR) glow(ctx, 'g', px, py, 12, 0.16); else if (id === T.BGATE) glow(ctx, 'r', px, py, 14, 0.14);
  }
}

/* ---------- the tank, put together from its parts ----------
   local axes: a = along the ground the way it faces, u = away from the ground. o = what it drives on: 0 floor, 1 left wall,
   2 right wall, 3 ceiling. d = 0 facing right (or down on a wall), 1 facing left (or up) */
var aimNow = 0;
HD.tank = function (ctx, x, y, o, d, aim, roll, lift, sag, kick) {
  var K = A.tank, f = d ? -1 : 1, i, n, g, up; if (!K || !K.w) return;
  function at(a, u) { a *= f; return o === 0 ? [x + a, y - u] : o === 1 ? [x + u, y + a] : o === 2 ? [x - u, y + a] : [x + a, y + u]; }
  function mid(s, p, flip) { if (!s) return; if (flip) ctx.flipImage(s.c, s.x, s.y, s.w, s.h, p[0] - s.w / 2, p[1] - s.h / 2, s.w, s.h); else ctx.drawImage(s.c, s.x, s.y, s.w, s.h, p[0] - s.w / 2, p[1] - s.h / 2, s.w, s.h); }
  n = Math.round(aim / 15);                                                        // the big gun, 24 angles
  g = o === 0 ? [n, d] : o === 1 ? (d ? [n + 6, 1] : [n - 6, 0]) : o === 2 ? (d ? [n + 6, 0] : [n - 6, 1]) : (d ? [n + 12, 0] : [n + 12, 1]);
  up = Math.max(0, Math.min(1, aim / 90)); var gun = SPR['tk_g' + (((g[0] % 24) + 24) % 24)], gp = at(-2 - (kick || 0) * (1 - up), K.roof + K.mount + (lift || 0) - (sag || 0) - (kick || 0) * up);
  mid(gun, gp, g[1]);
  // three layers: the dark of the wheel wells, the tyres, then the body, whose fenders stay still in front of the turning tyres
  var hull = o === 0 ? '0' : o === 3 ? '3' : d ? '2' : '1', hf = o === 0 ? d : o === 1 ? 0 : o === 2 ? 1 : d ? 1 : 0, hp = at(0, K.h / 2 - 0.25 + (lift || 0) - (sag || 0));
  var turn = ((Math.round(roll / K.r / (Math.PI / 24)) % 48) + 48) % 48, w = SPR['tk_w' + turn];
  mid(SPR['tk_k' + hull], hp, hf); for (i = 0; i < K.wheels.length; i++) mid(w, at(K.wheels[i], K.r - (lift > 0.5 ? 0.4 : 0)), d); mid(SPR['tk_b' + hull], hp, hf);
};
HD.drawTank = function (ctx, G, ox, oy) {
  var t = G.tank, o = t.att, d = o === 1 || o === 2 ? (t.vface > 0 ? 0 : 1) : (t.face > 0 ? 0 : 1), cx = t.x + 14 - ox, fr = G.frame, moving = Math.abs(t.vx) > 0.05, roll = o === 1 || o === 2 ? t.y * (d ? -1 : 1) : t.x * (d ? -1 : 1);
  var px = o === 1 ? t.x - ox : o === 2 ? t.x + 28 - ox : cx, py = o === 0 ? t.y + 16 + t.stepVis - oy : o === 3 ? t.y - oy : t.y + 8 - oy;
  var want = t.aimUp ? 90 : t.dip ? -Math.round(t.dip * 57.3) : 0; aimNow += (want - aimNow) * 0.4; if (Math.abs(want - aimNow) < 4) aimNow = want;
  var lift = o ? 0 : !t.ground ? 0.8 : moving ? Math.sin(fr * 0.9) * 0.16 : Math.sin(fr / 16) * 0.12, sag = t.squash > 0 ? 1.6 : 0, kick = t.cool > BM.TANK.fireRate - 5 ? 1.8 : 0;
  if (!o && t.ground) BM.shadow(ctx, cx, py - 0.5, 18, 3, 0.7);
  HD.tank(ctx, px, py, o, d, aimNow, roll, lift, sag, kick);
  if (!o) glow(ctx, 'y', cx + (d ? -1 : 1) * 15, py - 9, 5, 0.5); if (!o) glow(ctx, 'w', cx + (d ? -1 : 1) * 38, py - 9, 30, 0.13, 13);
  if (t.hover) { var j = SPR['jet_' + ((fr >> 1) & 1)]; BM.blit(ctx, j, cx - 8 - j.w / 2, py - 2); BM.blit(ctx, j, cx + 8 - j.w / 2, py - 2); glow(ctx, 'b', cx, py + 4, 20, 0.5, 11); }
  if (t.flash > 0) { BM.blitC(ctx, SPR.flash, t.fx - ox, t.fy - 1 - oy); glow(ctx, 'y', t.fx - ox, t.fy - oy, 24, 0.7); }
};

/* the floor of one tile with a hole for a pool in it: put together once and kept (mx, my = which piece of the floor picture,
   m = where the pool goes on, dg = inner corners) */
var shores = {}, shoreN = 0, shoreOf = null, holeCv = null;
function shore(rg, mx, my, m, dg) {
  if (shoreOf !== rg || shoreN > 240) { shores = {}; shoreN = 0; shoreOf = rg; }
  var key = mx + ',' + my + ',' + m + ',' + dg, S = BM.S, n = 16 * S, im = HD.im.dtiles, q, c, x, h; if (shores[key]) return shores[key];
  if (!holeCv) { holeCv = document.createElement('canvas'); holeCv.width = holeCv.height = n; } h = holeCv.getContext('2d'); h.clearRect(0, 0, n, n); h.globalCompositeOperation = 'source-over'; h.drawImage(im, (m & 15) * n, 3 * n, n, n, 0, 0, n, n);
  h.globalCompositeOperation = 'destination-out'; for (q = 0; q < 4; q++) if (dg >> q & 1) h.drawImage(im, q * n, 7 * n, n, n, 0, 0, n, n);
  c = document.createElement('canvas'); c.width = c.height = n; x = c.getContext('2d'); x.drawImage(rg.dun, mx * n, my * n, n, n, 0, 0, n, n); x.globalCompositeOperation = 'destination-out'; x.drawImage(holeCv, 0, 0, n, n, 0, 0, n, n); x.globalCompositeOperation = 'source-over';
  shoreN++; return (shores[key] = c);
}
/* something standing in dungeon water: the water once more over its legs */
HD.wade = function (ctx, G, x, foot, w, ox, oy) {
  var D = G.D, tx = fl(x), ty = fl(foot - 2); if (tx < 0 || ty < 0 || tx >= D.cols || ty >= D.rows || D.t[ty * D.cols + tx] !== DT.WATER) return; var S = BM.S, fr = G.frame, dx = fr * 0.06, dy = Math.sin(fr / 60) * 2, x0 = x - w / 2, h = 13, i, sx, sy = ((((foot - 7) + dy) % 64) + 64) % 64;
  ctx.globalAlpha = 0.62; for (i = 0; i < w; i += 8) { sx = (((x0 + i + dx) % 64) + 64) % 64; ctx.draw1x(HD.im.liq, Math.round(sx * S), Math.round(sy * S), Math.round(Math.min(8, w - i) * S), h * S, x0 + i - ox, foot - 7 - oy, Math.min(8, w - i), h); }
  ctx.globalAlpha = 1; glow(ctx, 'c', x - ox, foot - 7 - oy, w * 0.62, 0.3 + 0.1 * Math.sin(fr / 9 + x), 2.2);
};

/* ---------- the overhead world ---------- */
var LAMP = [null, 'y', 'o', 'o', 'c', 'c', 'y', 'y', 'c'];
HD.dungeon = function (ctx, G, ox, oy) {
  var D = G.D, rg = BM.gfx.drg, c = D.cols, im = HD.im.dtiles, fr = G.frame, f2 = (fr >> 3) & 1, up = BM.spikesUp(G), warn = (fr % 150) >= 60, x0 = Math.max(0, fl(ox)), y0 = Math.max(0, fl(oy)), x1 = Math.min(c - 1, fl(ox + 383)), y1 = Math.min(D.rows - 1, fl(oy + 215)), tx, ty, i, id, px, py, v, m;
  function wet(x, y, id) { if (x < 0 || y < 0 || x >= c || y >= D.rows) return 1; var q = D.t[y * c + x]; return q === id || q === DT.BRIDGE || q === DT.WALL ? 1 : 0; }   // a pool has no rim under a bridge or against a wall
  function face(x, y) { return wall(x, y) && !wall(x, y + 1) ? 1 : 0; }
  function wall(x, y) { return x < 0 || y < 0 || x >= c || y >= D.rows || D.t[y * c + x] === DT.WALL ? 1 : 0; }
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {
    i = ty * c + tx; id = D.t[i]; px = tx * 16 - ox; py = ty * 16 - oy;
    if (id === DT.WALL) {
      if (ty + 1 < D.rows && D.t[i + c] !== DT.WALL) {                    // its front, with a lit ledge
        ctx.drawImage(rg.dun, (tx & 7) * 16, 128, 16, 16, px, py, 16, 16);
        if (!wall(tx, ty - 1)) { ctx.drawImage(rg.rock, (tx & 7) * 16, (ty & 7) * 16, 16, 7, px, py - 6.5, 16, 7); ctx.globalAlpha = 0.3; ctx.fillStyle = '#05040a'; ctx.fillRect(px, py - 6.5, 16, 7); ctx.globalAlpha = 0.9; ctx.fillStyle = '#08060c'; ctx.fillRect(px, py - 7, 16, 0.5); if (!wall(tx - 1, ty)) ctx.fillRect(px, py - 6.5, 0.5, 6.5); if (!wall(tx + 1, ty)) ctx.fillRect(px + 15.5, py - 6.5, 0.5, 6.5); ctx.globalAlpha = 1; }   // a wall one tile thick shows its top as well
        ctx.globalAlpha = 0.8; ctx.fillStyle = '#08060c'; if (!wall(tx - 1, ty)) ctx.fillRect(px, py, 0.5, 16); if (!wall(tx + 1, ty)) ctx.fillRect(px + 15.5, py, 0.5, 16); ctx.globalAlpha = 1; continue;
      }
      ctx.drawImage(rg.rock, (tx & 7) * 16, (ty & 7) * 16, 16, 16, px, py, 16, 16); ctx.globalAlpha = 0.42; ctx.fillStyle = '#05040a'; ctx.fillRect(px, py, 16, 16); ctx.globalAlpha = 1;
      var U = wall(tx, ty - 1), L = wall(tx - 1, ty), Rr = wall(tx + 1, ty);
      if (!U || !L || !Rr) { ctx.fillStyle = '#08060c'; if (!U) ctx.fillRect(px, py, 16, 0.5); if (!L) ctx.fillRect(px, py, 0.5, 16); if (!Rr) ctx.fillRect(px + 15.5, py, 0.5, 16); ctx.globalAlpha = 0.13; ctx.fillStyle = '#ffffff'; if (!U) ctx.fillRect(px, py + 0.5, 16, 1); if (!L) ctx.fillRect(px + 0.5, py, 1, 16); ctx.globalAlpha = 1; }
      continue;
    }
    if (id === DT.PIT) { ctx.fillStyle = '#030208'; ctx.fillRect(px, py, 16, 16); if (ty > 0 && D.t[i - c] !== DT.PIT) ctx.drawImage(rg.rt, 48, 0, 16, 16, px, py, 16, 16); continue; }
    if (id === DT.WATER || id === DT.LAVA || id === DT.HONEY) {        // a pool: the liquid slides underneath, the floor lies over it with a hole in it
      var kd = id === DT.LAVA ? 1 : id === DT.HONEY ? 2 : 0, rk = kd === 1 ? 0 : kd === 0 ? 1 : 2, dg = 0; liquid(ctx, kd, tx, ty, px, py, kd === 2 ? 0 : fr * 0.06, kd === 2 ? 0 : Math.sin(fr / 60) * 2, 1);
      m = wet(tx, ty - 1, id) | (wet(tx + 1, ty, id) << 1) | (wet(tx, ty + 1, id) << 2) | (wet(tx - 1, ty, id) << 3);
      if ((m & 9) === 9 && !wet(tx - 1, ty - 1, id)) dg |= 1; if ((m & 3) === 3 && !wet(tx + 1, ty - 1, id)) dg |= 2; if ((m & 6) === 6 && !wet(tx + 1, ty + 1, id)) dg |= 4; if ((m & 12) === 12 && !wet(tx - 1, ty + 1, id)) dg |= 8;
      if (m !== 15 || dg) { ctx.drawImage(shore(rg, tx & 7, ty & 7, m, dg), 0, 0, 16, 16, px, py, 16, 16); cell(ctx, im, 64 + 16 * rk + m, px, py); for (v = 0; v < 4; v++) if (dg >> v & 1) cell(ctx, im, 116 + 4 * rk + v, px, py); }
    }
    else ctx.drawImage(rg.dun, (tx & 7) * 16, (ty & 7) * 16, 16, 16, px, py, 16, 16);
    v = -1;
    switch (id) {
      case DT.SPIKE: v = DC.SPIKE + (up || (warn && (fr & 8)) ? 1 : 0); break; case DT.CRACK: ctx.drawImage(rg.rt, 32, 0, 16, 16, px, py, 16, 16); break; case DT.BLOCK: v = DC.BLOCK; break; case DT.CAPG: v = DC.CAPG; break; case DT.CAPP: v = DC.CAPP; break;
      case DT.ICE: v = DC.ICE; break; case DT.BRIDGE: v = DC.BRIDGE; break; case DT.CONV_L: v = DC.CONV + f2; break; case DT.CONV_R: v = DC.CONV + 2 + f2; break; case DT.CONV_U: v = DC.CONV + 4 + f2; break; case DT.CONV_D: v = DC.CONV + 6 + f2; break;
      case DT.EXIT: v = DC.EXIT; break; case DT.LOCK: v = DC.LOCK; break; case DT.BDOOR: v = DC.BDOOR; break; case DT.SWITCH: v = DC.SWITCH; break; case DT.SWITCH_ON: v = DC.SWITCH + 1; break; case DT.GATE: v = DC.GATE; break; case DT.LEVER: v = DC.LEVER; break; case DT.LEVER_ON: v = DC.LEVER + 1; break; case DT.SIGN: v = DC.SIGN; break;
    }
    if (v >= 0) cell(ctx, im, v, px, py);
    var u = wall(tx, ty - 1), l = wall(tx - 1, ty), r = wall(tx + 1, ty), dn = wall(tx, ty + 1), ul = wall(tx - 1, ty - 1), ur = wall(tx + 1, ty - 1);   // soft shadow where walls stand round the floor, deepest under their fronts
    aoTile(ctx, (u | l | ul) | ((u | r | ur) << 1) | ((l | dn | wall(tx - 1, ty + 1)) << 2) | ((r | dn | wall(tx + 1, ty + 1)) << 3), px, py); aoTile(ctx, (face(tx, ty - 1) | face(tx - 1, ty - 1)) | ((face(tx, ty - 1) | face(tx + 1, ty - 1)) << 1), px, py);   // worked out per corner, so it runs smoothly from tile to tile
  }
  var lk = LAMP[G.D.def.region] || 'y', fk = 0.9 + 0.1 * Math.sin(fr / 5) * Math.sin(fr / 13);              // lamps on the wall fronts, and the pools of light they throw
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {
    i = ty * c + tx; if (D.t[i] !== DT.WALL || ty + 1 >= D.rows || D.t[i + c] !== DT.FLOOR || tx % 6 !== 3) continue; px = tx * 16 - ox; py = ty * 16 - oy;
    ctx.drawImage(rg.rt, 96, 16, 16, 16, px, py - 1, 16, 16); glow(ctx, lk, px + 8, py + 6, 20, 0.6 * fk); glow(ctx, lk, px + 8, py + 26, 58, 0.3 * fk, 44);
  }
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) { id = D.t[ty * c + tx]; px = tx * 16 + 8 - ox; py = ty * 16 + 8 - oy; if (id === DT.LAVA) { if ((tx + ty) % 2 === 0) glow(ctx, 'o', px, py, 26, 0.26); } else if (id === DT.EXIT) glow(ctx, 'c', px, py, 22, 0.4); else if (id === DT.CAPG) glow(ctx, 'g', px, py, 16, 0.3); else if (id === DT.CAPP) glow(ctx, 'y', px, py, 16, 0.3); else if (id === DT.BDOOR) glow(ctx, 'r', px, py, 18, 0.3); else if (id === DT.LOCK) glow(ctx, 'b', px, py, 16, 0.2); }
};

/* ---------- window frame, cut in nine so it fits any size ---------- */
HD.frame = function (ctx, x, y, w, h) {
  var s = SPR.ui_frame; if (!s || !s.art || w < 70 || h < 24) return false; var a = 15, c = Math.min(11, h / 3), n = s.w - 2 * a, i, j, sx = [0, a, s.w - a], sw = [a, n, a], dx = [x - 2, x - 2 + c, x + w + 2 - c], dw = [c, w + 4 - 2 * c, c], dy = [y - 2, y - 2 + c, y + h + 2 - c], dh = [c, h + 4 - 2 * c, c];
  ctx.imageSmoothingEnabled = true; for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) if (i !== 1 || j !== 1) ctx.drawImage(s.c, s.x + sx[i], s.y + sx[j], sw[i], sw[j], dx[i], dy[j], dw[i], dh[j]); ctx.imageSmoothingEnabled = false; return true;
};
})();
