/* B-Master TankMan - render.js
   Draws the play field and the HUD from the game state. Only fillRect and drawImage are used
   (no text API, no transforms), so the same code can paint into the software canvas the tests use. */
(function () {
'use strict';
var BM = window.BM, T = BM.T, TF = BM.TFLAG, F = BM.F, DT = BM.DT, BK = BM.BK, SPR = BM.SPR, TX = BM.TEXT, TC = BM.TILE_CELL, DC = BM.DCELL;
var gfx = BM.gfx = { region: 0, tiles: null, far: null, near: null, dtiles: null, dregion: 0, dark: null, fonts: {}, logo: null, tank: null, ready: false };
var COL = BM.COL = { white: '#FFFEFF', green: '#5CE430', yellow: '#E4E594', red: '#EA9E22', cyan: '#B3F3CC', grey: '#ADADAD', dark: '#4F4F4F', pink: '#FBC2FF', gold: '#EA9E22' };
function fl(v) { return Math.floor(v / 16); }

/* ---------- set-up ---------- */
/* pictures made ahead of time (art/atlas.js lists them) replace the code-drawn ones as each sheet arrives.
   a sprite keeps its place and size, so nothing else has to know which kind of picture it is showing. */
BM.loadArt = function () {
  var A = window.BM_ART, S = BM.S; if (!A || !A.pages || A.S !== S || typeof Image === 'undefined') return;
  A.pages.forEach(function (src, pi) {
    var im = new Image();
    im.onload = function () { for (var n in A.spr) { var e = A.spr[n], s = SPR[n]; if (e[0] !== pi) continue; if (!s) s = SPR[n] = { w: e[3] / S, h: e[4] / S }; s.c = im; s.x = e[1] / S; s.y = e[2] / S; s.art = true; } BM.artPages = (BM.artPages || 0) + 1; };
    im.onerror = function () { BM.artMissing = (BM.artMissing || 0) + 1; if (!BM.artFellBack) { BM.artFellBack = true; BM.buildAtlas(true); } };   // no picture: the code-drawn sprites after all
    im.src = src;
  });
};
BM.gfxInit = function () {
  BM.buildAtlas(); BM.loadArt(); BM.loadFont();
  gfx.logo = BM.sheet(BM.makeLogo(), 'epx');
  gfx.tank = [];
  for (var f = 0; f < 6; f++) { gfx.tank[f] = []; for (var t = 0; t < 2; t++) { gfx.tank[f][t] = []; for (var o = 0; o < 4; o++) gfx.tank[f][t][o] = [SPR['tank_' + f + t + o + 0], SPR['tank_' + f + t + o + 1]]; } }
  Object.keys(BM.ENEMY).forEach(function (id) {
    var d = BM.ENEMY[id], pre = d.bloom && SPR['b_' + d.sprite + '_0'] ? 'b_' : '', base = pre + d.sprite, g = { n: 0, L: [], R: [], LW: [], RW: [] };
    while (SPR[base + '_' + g.n]) { var s = base + '_' + g.n, w = d.sprite + '_' + g.n; g.L.push(SPR[s]); g.R.push(SPR[s + 'f'] || SPR[s]); g.LW.push(SPR[w + 'w'] || SPR[s]); g.RW.push(SPR[w + 'fw'] || SPR[w + 'w'] || SPR[s]); g.n++; }
    d.gfx = g;
  });
  gfx.shot = {}; var m = {}; m[BK.EORB] = ['e_orb']; m[BK.EFIRE] = ['e_fire_0', 'e_fire_1']; m[BK.EICE] = ['e_icicle']; m[BK.EPEARL] = ['e_pearl']; m[BK.EROCK] = ['e_rock']; m[BK.EBOMB] = ['e_bomb'];
  m[BK.EDRIP] = ['e_drip']; m[BK.ECLOUD] = ['e_cloud']; m[BK.ESPARK] = ['e_spark']; m[BK.EBIG] = ['e_big']; m[BK.ETRAIL] = ['e_trail']; m[BK.EWRENCH] = ['e_wrench_0', 'e_wrench_1']; m[BK.ESTING] = ['e_sting']; m[BK.PISTOL] = ['pistol'];
  for (var k in m) gfx.shot[k] = m[k].map(function (n) { return SPR[n]; });
  gfx.boom = [SPR.boom_0, SPR.boom_1, SPR.boom_2, SPR.boom_3, SPR.boom_4, SPR.boom_5]; gfx.dust = [SPR.dust_0, SPR.dust_1, SPR.dust_2]; gfx.gb = [SPR.gb_0, SPR.gb_1, SPR.gb_2, SPR.gb_3];
  gfx.missile = []; for (var mi = 0; mi < 8; mi++) gfx.missile.push(SPR['missile_' + mi]);
  gfx.pilot = []; for (var pd = 0; pd < 4; pd++) { gfx.pilot[pd] = []; for (var pf = 0; pf < 4; pf++) gfx.pilot[pd].push(SPR['pilot_' + pd + pf]); }
  gfx.ready = true;
};
/* text. when art/font.png is there it is used: white glyphs (top half) and their dark outline (bottom half), in the same
   16 x 6 cell layout as the code-made font. a copy tinted to the asked colour is made once per colour. big = the double-size sheet. */
var hdFont = [null, null];
BM.loadFont = function () {
  var A = window.BM_ART; if (!A || A.S !== BM.S || typeof Image === 'undefined') return;
  [A.font, A.font2].forEach(function (src, i) { if (!src) return; var im = new Image(); im.onload = function () { hdFont[i] = im; gfx.fonts = {}; }; im.src = src; });
};
BM.font = function (col, outline, big) {
  col = BM.nesHex(col || '#FFFEFF'); var src = hdFont[big ? 1 : 0] || (big ? null : null), key = col + (outline ? 'o' : '') + (src ? (big ? 'B' : 'H') : '');
  if (gfx.fonts[key]) return gfx.fonts[key];
  if (src) {
    var W = src.width, H = src.height / 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    x.drawImage(src, 0, 0, W, H, 0, 0, W, H); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, W, H);   // glyphs in the asked colour
    if (outline) { x.globalCompositeOperation = 'destination-over'; x.drawImage(src, 0, H, W, H, 0, 0, W, H); }                       // their outline goes underneath
    x.globalCompositeOperation = 'source-over';
    return (gfx.fonts[key] = { c: cv, hd: big ? 2 : 1 });
  }
  return (gfx.fonts[key] = BM.sheet(BM.fontPix(BM.hex(col), outline), 'epx'));
};
/* scale and outline are optional. Text is drawn glyph by glyph from the code-made font sheet. */
BM.drawText = function (ctx, str, x, y, col, scale, outline) {
  var s = scale || 1, f = BM.font(col || '#FFFEFF', outline, s >= 2), hd = f.hd, cw = hd || outline ? 8 : 6, ch = hd || outline ? 10 : 8, o = hd || outline ? s : 0, k = hd || 1;   // k: the double sheet has cells twice as big
  x = Math.round(x) - o; y = Math.round(y) - o; str = String(str);
  for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i) - 32; if (c > 0 && c < 96) ctx.drawImage(f.c, (c % 16) * cw * k, ((c / 16) | 0) * ch * k, cw * k, ch * k, x + i * 6 * s, y, cw * s, ch * s); }
};
BM.textW = function (str, scale) { return String(str).length * 6 * (scale || 1) - (scale || 1); };
BM.drawTextC = function (ctx, str, cx, y, col, scale, outline) { BM.drawText(ctx, str, cx - BM.textW(str, scale) / 2, y, col, scale, outline); };
function blit(ctx, s, x, y) { if (s) ctx.drawImage(s.c, s.x, s.y, s.w, s.h, Math.round(x * 2) / 2, Math.round(y * 2) / 2, s.w, s.h); } // to the half unit = one real pixel
BM.blit = blit;
BM.blitName = function (ctx, name, x, y) { blit(ctx, SPR[name], x, y); };
BM.panel = function (ctx, x, y, w, h, border, fill) {   // a dark glass panel with a two-line frame
  ctx.globalAlpha = 0.5; ctx.fillStyle = '#000000'; ctx.fillRect(x + 1, y + 1, w, h); ctx.globalAlpha = 1;                    // soft shadow
  ctx.globalAlpha = fill && fill !== '#000000' ? 1 : 0.88; ctx.fillStyle = fill && fill !== '#000000' ? fill : '#06080e'; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
  ctx.fillStyle = '#000000'; ctx.fillRect(x - 0.5, y - 0.5, w + 1, 0.5); ctx.fillRect(x - 0.5, y + h, w + 1, 0.5); ctx.fillRect(x - 0.5, y, 0.5, h); ctx.fillRect(x + w, y, 0.5, h);
  ctx.fillStyle = border || '#7e8aa2'; ctx.fillRect(x, y, w, 0.75); ctx.fillRect(x, y + h - 0.75, w, 0.75); ctx.fillRect(x, y, 0.75, h); ctx.fillRect(x + w - 0.75, y, 0.75, h);
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#FFFEFF'; ctx.fillRect(x + 0.75, y + 0.75, w - 1.5, 0.25); ctx.globalAlpha = 1;      // a line of light under the top edge
};
gfx.pat = {};
BM.dither = function (ctx, level, col) {   // darken (or tint) the whole screen: level 0 nothing .. 4 solid
  if (level <= 0) return;
  ctx.globalAlpha = Math.min(1, level / 4); ctx.fillStyle = col || '#000000'; ctx.fillRect(0, 0, 384, 216); ctx.globalAlpha = 1;
};
BM.fadeLevel = function (a) { return Math.max(0, Math.min(4, a * 4)); };
/* generated surfaces for a region, when they have been made (art/atlas.js lists them): the rock sheet, the inner rock,
   the dungeon sheet and the backdrop. each arrives on its own; until then the code-drawn tiles show. */
var regionArt = {};
function loadRegionArt(n) {
  if (regionArt[n]) return regionArt[n];
  var o = regionArt[n] = {}, A = window.BM_ART, e = A && A.S === BM.S && A.regions && A.regions[n];
  if (!e || typeof Image === 'undefined') return o;
  ['terr', 'inner', 'dun', 'bg', 'tiles', 'dtiles'].forEach(function (k) { if (!e[k]) return; var im = new Image(); im.onload = function () { o[k] = im; }; im.onerror = function () { o.failed = true; }; im.src = e[k]; });
  return o;
}
gfx.rg = {}; gfx.drg = {};
function codeRegion(n) { gfx.tiles = BM.sheet(BM.makeTileset(n)); var b = BM.makeBackground(n); gfx.far = BM.sheet(b.far); gfx.near = BM.sheet(b.near); gfx.codeRegion = n; }
function useRegion(n) {
  gfx.rg = loadRegionArt(n);
  if (gfx.region === n) {
    if (gfx.rg.failed && gfx.codeRegion !== n) codeRegion(n);                                   // a picture did not arrive: draw this region by code after all
    if (gfx.rg.tiles && gfx.tiles.c !== gfx.rg.tiles) gfx.tiles.c = gfx.rg.tiles;                // the generated object sheet takes over when it arrives
    return;
  }
  gfx.region = n;
  var A = window.BM_ART, e = A && A.S === BM.S && A.regions && A.regions[n];
  if (e && e.terr && e.inner && e.tiles && e.bg && typeof Image !== 'undefined') {             // this region has pictures: no need to draw its tiles by code
    if (!BM.blankCv) BM.blankCv = BM.toCanvas(new BM.Pix(4, 4));
    gfx.tiles = { c: BM.blankCv, x: 0, y: 0, w: 256, h: 144 }; gfx.far = gfx.near = { c: BM.blankCv, x: 0, y: 0, w: 1, h: 1 }; gfx.codeRegion = 0;
  } else codeRegion(n);
  if (n === 6 && !gfx.dark) gfx.dark = { c: BM.toCanvas(BM.makeDarkMask()) };                 // kept small and drawn enlarged
}
function useDungeon(n) { gfx.drg = loadRegionArt(n); if (gfx.dregion === n && gfx.drg.dtiles && gfx.dtiles.c !== gfx.drg.dtiles) gfx.dtiles.c = gfx.drg.dtiles; if (gfx.dregion !== n) { gfx.dregion = n; gfx.dtiles = BM.sheet(BM.makeDungeonTileset(n)); } }
BM.useRegionGfx = useRegion;

/* ---------- tiles ---------- */
function tcell(ctx, sheet, cell, x, y) { ctx.drawImage(sheet.c, (cell & 15) * 16, (cell >> 4) * 16, 16, 16, x, y, 16, 16); }
function drawTiles(ctx, G, front) {
  var R = G.R, cx = G.cam.x + G.cam.shx, cy = G.cam.y + G.cam.shy, x0 = Math.max(0, fl(cx)), y0 = Math.max(0, fl(cy)), x1 = Math.min(R.cols - 1, fl(cx + 383)), y1 = Math.min(R.rows - 1, fl(cy + 215));
  var sh = gfx.tiles, fr = G.frame, f2 = (fr >> 4) & 1, f4 = (fr >> 3) & 3, cp = G.save.cp, ox = Math.round(cx * 2) / 2, oy = Math.round(cy * 2) / 2;
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
    var i = ty * R.cols + tx, id = R.t[i];
    if (id === T.EMPTY) { // small props under ceilings and on floors, chosen by position so they never move
      if (front || ty < 1 || ty >= R.rows - 1) continue;
      var hsh = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      if (R.t[i - R.cols] === T.SOLID && hsh % 6 === 0) tcell(ctx, sh, TC.DECOR_C + ((hsh >> 4) & 1), tx * 16 - ox, ty * 16 - oy);
      else if (R.t[i + R.cols] === T.SOLID && hsh % 5 === 1) tcell(ctx, sh, TC.DECOR_F + ((hsh >> 4) & 1), tx * 16 - ox, ty * 16 - oy);
      continue;
    }
    if (front) { // liquids are solid and sit behind everything; only their surface line is drawn again in front, so the tank sits in it
      if ((id === T.WATER && ty > 0 && !(TF[R.t[i - R.cols]] & F.WATER)) || (id === T.MAGMA && ty > 0 && !(TF[R.t[i - R.cols]] & F.MAGMA))) { var lc = (id === T.MAGMA ? TC.MAGMA_TOP : TC.WATER_TOP) + f2; ctx.drawImage(sh.c, (lc & 15) * 16, (lc >> 4) * 16 + 1, 16, 4, tx * 16 - ox, ty * 16 - oy + 1, 16, 4); }
      continue;
    }
    var px = tx * 16 - ox, py = ty * 16 - oy, cell = -1, m = R.mask[i];
    switch (id) {
      case T.SOLID: var dp = R.deep[i], vr = (tx * 7 + ty * 13) % 3 === 0 ? 1 : 0, rg = gfx.rg;
        if (rg.terr && !dp) { ctx.drawImage(rg.terr, ((tx & 3) + ((ty & 3) << 2)) * 16, m * 16, 16, 16, px, py, 16, 16); break; }   // generated rock: 16 places x 16 edge shapes
        if (rg.inner && dp) { ctx.drawImage(rg.inner, (dp === 2 ? 64 : 0) + (tx & 3) * 16, (ty & 3) * 16, 16, 16, px, py, 16, 16); break; } cell = dp === 2 ? TC.DEEP + vr : dp === 1 ? ((((tx * 73856093) ^ (ty * 19349663)) >>> 0) % 9 === 0 ? TC.FEAT + (tx & 1) : TC.MID + vr) : vr * 16 + m; break;
      case T.TREAD: cell = 32 + m; break; case T.ICE: cell = 48 + m; break; case T.GRASS: cell = 64 + m; break;
      case T.ONEWAY: cell = TC.ONEWAY; break; case T.SPIKE: cell = TC.SPIKE; break; case T.CRACKED: cell = TC.CRACKED; break; case T.SOFT: cell = TC.SOFT; break;
      case T.CRYSTAL: cell = TC.CRYSTAL; break; case T.BUD: cell = TC.BUD; break; case T.THINICE: cell = TC.THINICE; break; case T.CRAWL: cell = TC.CRAWL; break;
      case T.PDOOR: cell = TC.PDOOR; break; case T.LADDER: cell = TC.LADDER; break; case T.SIGN: cell = TC.SIGN; break; case T.LGATE: cell = TC.LGATE; break;
      case T.BGATE: cell = TC.BGATE; break; case T.KEYDOOR: cell = TC.KEYDOOR; break; case T.WIND_L: case T.WIND_R: cell = TC.WIND; px += id === T.WIND_L ? -((fr >> 1) & 7) : ((fr >> 1) & 7); break;
      case T.WATER: cell = (ty > 0 && !(TF[R.t[i - R.cols]] & F.WATER)) ? TC.WATER_TOP + f2 : TC.WATER; break;
      case T.CUR_L: case T.CUR_R: case T.CUR_U: case T.CUR_D: cell = TC.CUR + (id - T.CUR_L) * 2 + f2; break;
      case T.MAGMA: if (ty > 0 && !(TF[R.t[i - R.cols]] & F.MAGMA)) { cell = TC.MAGMA_TOP + f2; if (!(TF[R.t[i - R.cols]] & F.SOLID)) tcell(ctx, sh, TC.GLOW, px, py - 16); } else cell = TC.MAGMA + f2; break;
      case T.HONEY: cell = TC.HONEY; break; case T.CONV_R: cell = TC.CONV_R + f4; break; case T.CONV_L: cell = TC.CONV_L + f4; break;
      case T.DOOR: cell = TC.DOOR; if (ty > 0 && R.t[i - R.cols] === T.EMPTY) tcell(ctx, sh, TC.DOORTOP, px, py - 16); break; case T.GATEWAY: cell = TC.GATEWAY + f2; break;
      case T.CHECK: cell = TC.CHECK + (cp && cp.r === R.id && R.checks[cp.i] && R.checks[cp.i].tx === tx && R.checks[cp.i].ty === ty ? 1 : 0); break;
      case T.RELAY: cell = TC.RELAY; break; case T.RELAY_ON: cell = TC.RELAY + 1; break; case T.LEVER: cell = TC.LEVER; break;
    }
    if (cell >= 0) tcell(ctx, sh, cell, px, py);
  }
}
function drawBackground(ctx, G) {
  if (gfx.rg.bg) { var bx = -Math.floor(((G.cam.x * 0.25) % 512) * BM.S) / BM.S; ctx.drawImage(gfx.rg.bg, bx, 0, 512, 216); ctx.drawImage(gfx.rg.bg, bx + 512, 0, 512, 216); return; }   // generated backdrop, drawn doubled
  var cx = G.cam.x, fx = -Math.floor(((cx * 0.25) % 256) * 2) / 2, nx = -Math.floor(((cx * 0.5) % 256) * 2) / 2, i;
  for (i = 0; i < 3; i++) ctx.drawImage(gfx.far.c, fx + i * 256, 0);
  for (i = 0; i < 3; i++) ctx.drawImage(gfx.near.c, nx + i * 256, 0);
}

/* ---------- things in the world ---------- */
function drawTank(ctx, G, ox, oy) {
  var t = G.tank, f, x, y, s, moving = Math.abs(t.vx) > 0.05 || t.att;
  if (G.dead && G.mode === 0) { blit(ctx, SPR['wreck_' + Math.min(2, (G.dead / 12) | 0)], t.x - 3 - ox, t.y - 9 - oy); return; }
  if (G.mode === 0 && t.inv > 0 && ((t.inv >> 2) & 1) && !G.set.flash) return;
  f = t.att ? ((t.x + t.y) / 4) & 3 : !t.ground ? 4 : t.squash > 0 ? 5 : moving ? ((t.x / 4) | 0) & 3 : 0;
  var o = t.att, d = o === 1 || o === 2 ? (t.vface > 0 ? 0 : 1) : (t.face > 0 ? 0 : 1), up = t.aimUp ? 1 : 0;
  s = gfx.tank[f][up][o][d];
  if (o === 0) { x = t.x - 3; y = t.y - 9 + t.stepVis; } else if (o === 1) { x = t.x - 1; y = t.y - 9; } else if (o === 2) { x = t.x + 3; y = t.y - 9; } else { x = t.x - 3; y = t.y - 1; }
  blit(ctx, s, x - ox, y - oy);
  if (G.mode === 0 && t.inv > 0 && G.set.flash) { // reduced flashing: steady corner marks instead of a blink
    var bx0 = Math.round(t.x - 5 - ox), by0 = Math.round(t.y - 11 - oy); ctx.fillStyle = '#FFFEFF';
    ctx.fillRect(bx0, by0, 4, 1); ctx.fillRect(bx0, by0, 1, 4); ctx.fillRect(bx0 + 32, by0, 4, 1); ctx.fillRect(bx0 + 35, by0, 1, 4);
    ctx.fillRect(bx0, by0 + 29, 4, 1); ctx.fillRect(bx0, by0 + 26, 1, 4); ctx.fillRect(bx0 + 32, by0 + 29, 4, 1); ctx.fillRect(bx0 + 35, by0 + 26, 1, 4);
  }
  if (t.hover) { var j = SPR['jet_' + ((G.frame >> 2) & 1)]; blit(ctx, j, t.x + 5 - ox, t.y + 16 - oy); blit(ctx, j, t.x + 17 - ox, t.y + 16 - oy); }
  if (t.flash > 0) blit(ctx, SPR.flash, t.fx - 5 - ox, t.fy - 5 - oy);
  if (t.thunder > 0) { var bc = SPR['bolt_col_' + ((G.frame >> 1) & 1)]; for (var yy = t.thY0; yy < t.thY1; yy += 16) blit(ctx, bc, t.x + 8 - ox, yy - oy); }
  if (G.mode === 1 && G.hatchT > 0) blit(ctx, SPR['hatch_' + Math.min(3, ((18 - G.hatchT) / 4.5) | 0)], t.x + 8 - ox, t.y - 12 - oy);
}
function drawPilotSide(ctx, G, ox, oy) {
  var p = G.pilot, s; if (G.hatchT > 0) return;
  if (G.dead) { blit(ctx, SPR['pdie_' + Math.min(2, (G.dead / 12) | 0)], p.x - 2 - ox, p.y - 2 - oy); return; }
  if (p.inv > 0 && ((p.inv >> 2) & 1) && !G.set.flash) return;
  if (p.swim) { s = SPR['swim_' + ((p.anim >> 3) & 1) + (p.face < 0 ? 'f' : '')]; blit(ctx, s, p.x - 4 - ox, p.y + 1 - oy); return; }
  s = gfx.pilot[p.face > 0 ? 2 : 3][p.moving ? (p.anim >> 3) & 3 : 0]; blit(ctx, s, p.x - 2 - ox, p.y - 2 - oy);
}
function enemySprite(G, e) {
  var g = e.def.gfx, ai = e.def.ai, f = (e.anim >> 3) % (g.n || 1), right = e.face > 0;
  if (ai === 'clam' || ai === 'labturret' || ai === 'oturret' || ai === 'ocrusher') f = Math.min(g.n - 1, e.st);
  else if (ai === 'thorn' || ai === 'cannon4' || ai === 'wallmachine' || ai === 'sensor' || ai === 'sentry' || ai === 'mine' || ai === 'imp') f = e.st ? 1 : 0;
  else if (ai === 'gargoyle') f = e.st >= 2 ? 1 : 0; else if (ai === 'snapper') f = e.st === 2 ? 0 : (e.anim >> 4) & 1;
  if (f >= g.n) f = 0;
  return (e.flash > 0 && !G.set.flash) ? (right ? g.RW[f] : g.LW[f]) : (right ? g.R[f] : g.L[f]);
}
function drawEnemy(ctx, G, e, ox, oy) {
  var ai = e.def.ai, side = e.def.view === 'S', s, x, y, k;
  if (ai === 'geyser' || ai === 'vent') {
    blit(ctx, SPR.nozzle, e.ox - 6 - ox, e.oy - 6 - oy);
    if (e.st === 2) blit(ctx, SPR[(ai === 'geyser' ? 'geyser_' : 'steam_') + ((G.frame >> 2) & 1)], e.ox - 5 - ox, e.oy - (ai === 'geyser' ? 48 : 44) - oy);
    else if (e.st === 1) blit(ctx, ai === 'geyser' ? SPR['e_fire_' + ((G.frame >> 2) & 1)] : SPR.dust_1, e.ox - 4 - ox, e.oy - 12 - oy);
    return;
  }
  if (ai === 'drip') { var kind = G.R.def.drip || 'acid'; if (kind === 'acid') { if (e.st) blit(ctx, SPR.e_drip, e.ox - 3 - ox, e.oy - 16 - oy); } else if (e.st === 1 || e.t2 <= 0) blit(ctx, SPR.e_icicle, e.ox - 3 + (e.st ? (G.frame & 2) - 1 : 0) - ox, e.oy - 17 - oy); return; }
  if (ai === 'mole' && e.st < 2) { blit(ctx, SPR[(e.def.bloom ? 'b_' : '') + 'mole_d_' + (e.st ? 1 : (e.anim >> 4) & 1)], e.x - ox, e.y + 4 - oy); return; }
  if (ai === 'ocrusher') { s = enemySprite(G, e); blit(ctx, s, e.x + 15 - s.w / 2 - ox, e.y + 15 - s.h / 2 - oy - (e.st === 1 ? 6 : 0)); return; }
  if (e.hide) return;
  if (ai === 'snowroll' && e.st === 2) { blit(ctx, SPR[(e.def.bloom ? 'b_' : '') + 'snowroll_r_' + ((e.anim >> 2) & 1)], e.x - ox, e.y - 1 - oy); return; }
  if (ai === 'press') { ctx.fillStyle = '#4F4F4F'; ctx.fillRect(Math.round(e.x + 11 - ox), Math.round(e.oy - 16 - oy), 8, Math.max(0, Math.round(e.y - (e.oy - 16)))); }
  if (ai === 'axe') { ctx.fillStyle = '#ADADAD'; for (k = 1; k < 6; k++) ctx.fillRect(Math.round(e.ox + Math.sin(e.a) * k * 7 - ox), Math.round(e.oy + Math.cos(e.a) * k * 7 - oy), 2, 2); }
  if (ai === 'mage' && e.st && !G.set.flash && (G.frame & 1)) return; // phased out: drawn every other frame, the way old consoles faked see-through
  s = enemySprite(G, e); if (!s) return;
  if (ai === 'mage' && e.st && G.set.flash) s = (e.face > 0 ? e.def.gfx.RW : e.def.gfx.LW)[0] || s;
  x = e.x + e.w / 2 - s.w / 2; y = side ? e.y + e.h - s.h + 1 : e.y + e.h / 2 - s.h / 2;
  blit(ctx, s, x - ox, y - oy);
  if (ai === 'oaxe') blit(ctx, SPR.axeblade_0, e.bx - 6 - ox, e.by - 6 - oy);
  if (e.aura) { ctx.fillStyle = e.aura === 2 ? '#E4E594' : '#EA9E22'; for (k = 0; k < 8; k++) { var a = k * 0.785 + G.frame * 0.3, r = e.aura === 2 ? 22 : 14; ctx.fillRect(Math.round(e.x + 11 + Math.cos(a) * r - ox), Math.round(e.y + 4 + Math.sin(a) * r * 0.8 - oy), 2, 2); } }
}
function drawShots(ctx, G, ox, oy) {
  for (var i = 0; i < G.bul.length; i++) {
    var b = G.bul[i]; if (!b.act) continue;
    var x = b.x - ox, y = b.y - oy, s = null;
    if (b.k === BK.BOLT) s = b.vy ? SPR.bolt_v : (b.vx > 0 ? SPR.bolt_h : SPR.bolt_hf);
    else if (b.k === BK.SHELL) s = b.vy < 0 ? SPR.shell_v : b.vy > 0 ? SPR.shell_d : (b.vx > 0 ? SPR.shell_h : SPR.shell_hf);
    else if (b.k === BK.SEEKER || b.k === BK.FAN) s = gfx.missile[(Math.round(Math.atan2(b.vy, b.vx) / 0.7854) + 8) & 7];
    else if (b.k === BK.GUN) s = gfx.gb[b.lv];
    else if (b.k === BK.GREN) { ctx.fillStyle = '#000000'; ctx.fillRect(Math.round(x - 2), Math.round(y + 1), 4, 2); s = SPR.grenade; y -= b.z; }
    else { var fr = gfx.shot[b.k]; if (fr) s = fr[(b.age >> 2) % fr.length]; }
    if ((b.k === BK.ETRAIL || b.k === BK.ECLOUD) && b.life < 24 && (b.life & 2) && !G.set.flash) continue; // thins out by flicker
    if (s) blit(ctx, s, x - s.w / 2, y - s.h / 2);
  }
}
var PKS = {};
function drawPickups(ctx, G, ox, oy) {
  for (var i = 0; i < G.pk.length; i++) {
    var k = G.pk[i]; if (!k.act || k.wait > 0) continue;
    if (k.life > 0 && k.life < 90 && (k.life & 4)) continue;
    var ty = k.type, s = PKS[ty];
    if (ty.substr(0, 4) === 'part') s = SPR['part' + ty[4] + '_' + ((k.age >> 3) & 3)];
    else if (!s) s = PKS[ty] = SPR[ty.substr(0, 3) === 'sub' ? 'subbox' + ty[3] : ty] || SPR.cell;
    var bob = k.fall ? 0 : Math.round(Math.sin(k.age / 12) * 2);
    blit(ctx, s, k.x - s.w / 2 - ox, k.y - s.h / 2 + bob - oy);
    if ((k.age & 63) < 6) { ctx.fillStyle = '#FFFEFF'; ctx.fillRect(Math.round(k.x - 3 - ox), Math.round(k.y - 4 + bob - oy), 2, 2); }
  }
}
function drawFx(ctx, G, ox, oy) {
  for (var i = 0; i < G.fx.length; i++) {
    var f = G.fx[i]; if (!f.act) continue;
    var x = Math.round(f.x - ox), y = Math.round(f.y - oy), t = 1 - f.life / f.max, s;
    if (f.k === 0) { ctx.fillStyle = f.col; var ps = f.life > 5 ? 1 : 0.5; ctx.fillRect(f.x - ox, f.y - oy, ps, ps); }   // sparks: small, placed to the real pixel
    else if (f.k === 1) blit(ctx, gfx.boom[Math.min(5, (t * 6) | 0)], x - 16, y - 16);
    else if (f.k === 5) { s = gfx.boom[Math.min(5, (t * 6) | 0)]; ctx.drawImage(s.c, s.x, s.y, s.w, s.h, x - 32, y - 32, 64, 64); }
    else if (f.k === 2) blit(ctx, gfx.dust[Math.min(2, (t * 3) | 0)], x - 4, y - 4);
    else if (f.k === 3) blit(ctx, SPR.bubble, x - 2, y - 2);
    else blit(ctx, SPR.flash, x - 5, y - 5);
  }
}
function drawMarks(ctx, G, ox, oy) {
  var b = G.boss; if (!b) return;
  for (var i = 0; i < b.marks.length; i++) {
    var m = b.marks[i], blink = G.set.flash ? 1 : ((m.t >> 2) & 1); ctx.fillStyle = blink ? '#EA9E22' : '#EA9E22';
    if (m.w) { var x = Math.round(m.x - ox), y = Math.round(m.y - oy); ctx.fillRect(x, y, m.w, 1); ctx.fillRect(x, y + m.h - 1, m.w, 1); ctx.fillRect(x, y, 1, m.h); ctx.fillRect(x + m.w - 1, y, 1, m.h); for (var my = y + 3; my < y + m.h - 1; my += 4) ctx.fillRect(x + 2, my, m.w - 4, 1); }
    else for (var k = 0; k < 20; k++) { var a = k * 0.314 + G.frame * 0.05; ctx.fillRect(Math.round(m.x + Math.cos(a) * m.r - ox), Math.round(m.y + Math.sin(a) * m.r - oy), 2, 2); }
  }
}
BM.BOSSDRAW = {
  mantis: function (ctx, G, b, ox, oy) {
    var a = b.dir, atk = b.st === 'slashW' || b.st === 'slash' || b.st === 'spin' || b.st === 'spinW' ? 1 : 0, cs = Math.cos(a), sn = Math.sin(a), n, lift = 0;
    if (b.st === 'spin') { cs = Math.cos(G.frame * 0.5); sn = Math.sin(G.frame * 0.5); }
    n = Math.abs(cs) > Math.abs(sn) ? (cs > 0 ? 'mantis_s' + atk + 'f' : 'mantis_s' + atk) : (sn > 0 ? 'mantis_d' + atk : 'mantis_u' + atk);
    if (b.air) { lift = Math.sin(b.stT / 24 * Math.PI) * 26; ctx.fillStyle = '#000000'; ctx.fillRect(Math.round(b.x - 11 - ox), Math.round(b.y + 13 - oy), 22, 4); ctx.fillRect(Math.round(b.x - 14 - ox), Math.round(b.y + 14 - oy), 28, 2); }
    var s = SPR[n + (b.flash > 0 && !G.set.flash ? 'w' : '')] || SPR[n]; blit(ctx, s, b.x - s.w / 2 - ox, b.y - s.h / 2 - lift - oy);
  }
};
function drawBoss(ctx, G, ox, oy) {
  var b = G.boss; if (!b || b.hidden) return;
  if (b.dying && ((b.dying >> 1) & 1) && !G.set.flash) return;
  var fn = BM.BOSSDRAW[b.id]; if (fn) fn(ctx, G, b, ox, oy);
}

/* ---------- side view ---------- */
function renderSide(ctx, G) {
  var R = G.R, ox = Math.round((G.cam.x + G.cam.shx) * 2) / 2, oy = Math.round((G.cam.y + G.cam.shy) * 2) / 2, i, s = G.save;
  useRegion(R.id);
  drawBackground(ctx, G);
  if (R.gordo && G.gordoOff < 260 && (G.gordoOff < 170 || (G.frame & 2) || G.set.flash)) blit(ctx, SPR.gordo_far, R.gordo.x - 24 + G.gordoOff * 0.5 - ox, R.gordo.y - 30 - oy);
  drawTiles(ctx, G, false);
  if (R.sentinel.length && R.t[R.sentinel[0]] === T.SENT) { var st = R.sentinel[0]; blit(ctx, SPR[G.sentFlash > 0 && !G.set.flash ? 'sentinel_0w' : 'sentinel_0'], (st % R.cols) * 16 - 1 - ox, ((st / R.cols) | 0) * 16 - 2 - oy); }
  for (i = 0; i < R.gates.length; i++) {
    var g = R.gates[i]; if (g.x < ox - 40 || g.x > ox + 424) continue;
    var gx = g.tx0 * 16 - ox, gy = g.ty0 * 16 - oy, gw = (g.tx1 - g.tx0 + 1) * 16, gh = (g.ty1 - g.ty0 + 1) * 16, lit = (G.frame >> 4) & 1;
    if (SPR.gate_frame && SPR.gate_frame.art) {                                                 // the generated gateway, with a line of light moving down its field
      var gs = SPR.gate_frame; ctx.drawImage(gs.c, gs.x, gs.y, gs.w, gs.h, gx - 5, gy - 8, gw + 10, gh + 8);
      ctx.globalAlpha = 0.3; ctx.fillStyle = '#B5EBF2'; ctx.fillRect(gx + 2, gy + ((G.frame >> 1) % Math.max(1, gh - 4)), gw - 4, 1); ctx.globalAlpha = 1;
      BM.drawTextC(ctx, g.id[1], g.x, gy - 19, COL.cyan, 1, true); continue;
    }
    ctx.fillStyle = '#4F4F4F'; ctx.fillRect(gx - 4, gy - 5, 4, gh + 5); ctx.fillRect(gx + gw, gy - 5, 4, gh + 5); ctx.fillRect(gx - 4, gy - 7, gw + 8, 4);
    ctx.fillStyle = '#B8B8B8'; ctx.fillRect(gx - 4, gy - 7, gw + 8, 1); ctx.fillRect(gx - 4, gy - 6, 1, gh + 6); ctx.fillRect(gx + gw, gy - 3, 1, gh + 3);
    ctx.fillStyle = '#333500'; ctx.fillRect(gx - 1, gy - 3, 1, gh + 3); ctx.fillRect(gx + gw + 3, gy - 6, 1, gh + 6); ctx.fillRect(gx - 4, gy - 4, gw + 8, 1);
    ctx.fillStyle = lit ? '#B5EBF2' : '#48CDDE'; ctx.fillRect(gx - 3, gy + 4, 2, 2); ctx.fillRect(gx + gw + 1, gy + 4, 2, 2); ctx.fillRect(gx - 3, gy + gh - 8, 2, 2); ctx.fillRect(gx + gw + 1, gy + gh - 8, 2, 2);
    BM.drawTextC(ctx, g.id[1], g.x, gy - 17, COL.cyan, 1, true);
  }
  for (i = 0; i < R.levers.length; i++) if (R.levers[i].on) { ctx.fillStyle = '#5CE430'; ctx.fillRect(R.levers[i].tx * 16 + 6 - ox, R.levers[i].ty * 16 + 13 - oy, 4, 2); }
  drawPickups(ctx, G, ox, oy);
  for (i = 0; i < G.en.length; i++) if (G.en[i].act) drawEnemy(ctx, G, G.en[i], ox, oy);
  drawBoss(ctx, G, ox, oy);
  drawTank(ctx, G, ox, oy);
  if (G.mode === 1) drawPilotSide(ctx, G, ox, oy);
  drawShots(ctx, G, ox, oy);
  drawTiles(ctx, G, true);
  drawMarks(ctx, G, ox, oy); drawFx(ctx, G, ox, oy);
  if (R.id === 6 && gfx.dark && G.roomIdx >= 0 && R.rooms[G.roomIdx] && R.rooms[G.roomIdx].dark) { var b = BM.player(G); ctx.drawImage(gfx.dark.c, Math.round(b.x + b.w / 2 - ox - 384) & ~1, Math.round(b.y + b.h / 2 - oy - 216) & ~1, 768, 432); }
}

/* ---------- overhead view ---------- */
function drawDungeonTiles(ctx, G, ox, oy) {
  var D = G.D, x0 = Math.max(0, fl(ox)), y0 = Math.max(0, fl(oy)), x1 = Math.min(D.cols - 1, fl(ox + 383)), y1 = Math.min(D.rows - 1, fl(oy + 215)), sh = gfx.dtiles, f2 = (G.frame >> 4) & 1, up = BM.spikesUp(G), warn = (G.frame % 150) >= 60;
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
    var i = ty * D.cols + tx, id = D.t[i], cell = DC.FLOOR + ((tx * 5 + ty * 3) % 4 === 0 ? 1 : 0);
    switch (id) {
      case DT.WALL: cell = (ty + 1 < D.rows && D.t[i + D.cols] !== DT.WALL) ? DC.WALLFACE : DC.WALL; break;
      case DT.PIT: cell = (ty > 0 && D.t[i - D.cols] !== DT.PIT) ? DC.PITTOP : DC.PIT; break;
      case DT.SPIKE: cell = DC.SPIKE + (up || (warn && (G.frame & 8)) ? 1 : 0); break;
      case DT.CRACK: cell = DC.CRACK; break; case DT.BLOCK: cell = DC.BLOCK; break; case DT.CAPG: cell = DC.CAPG; break; case DT.CAPP: cell = DC.CAPP; break;
      case DT.ICE: cell = DC.ICE; break; case DT.HONEY: cell = DC.HONEY; break; case DT.WATER: cell = DC.WATER; break; case DT.BRIDGE: cell = DC.BRIDGE; break;
      case DT.CONV_L: cell = DC.CONV + f2; break; case DT.CONV_R: cell = DC.CONV + 2 + f2; break; case DT.CONV_U: cell = DC.CONV + 4 + f2; break; case DT.CONV_D: cell = DC.CONV + 6 + f2; break;
      case DT.LAVA: cell = DC.LAVA + f2; break; case DT.EXIT: cell = DC.EXIT; break; case DT.LOCK: cell = DC.LOCK; break; case DT.BDOOR: cell = DC.BDOOR; break;
      case DT.SWITCH: cell = DC.SWITCH; break; case DT.SWITCH_ON: cell = DC.SWITCH + 1; break; case DT.GATE: cell = DC.GATE; break;
      case DT.LEVER: cell = DC.LEVER; break; case DT.LEVER_ON: cell = DC.LEVER + 1; break; case DT.SIGN: cell = DC.SIGN; break;
    }
    var dg = gfx.drg.dun;
    if (dg && (cell === DC.FLOOR || cell === DC.FLOOR + 1)) ctx.drawImage(dg, (tx & 7) * 16, (ty & 7) * 16, 16, 16, tx * 16 - ox, ty * 16 - oy, 16, 16);
    else if (dg && cell === DC.WALL) ctx.drawImage(dg, (tx & 3) * 16, 128 + (ty & 3) * 16, 16, 16, tx * 16 - ox, ty * 16 - oy, 16, 16);
    else if (dg && cell === DC.WALLFACE) ctx.drawImage(dg, 64 + (tx & 3) * 16, 128, 16, 16, tx * 16 - ox, ty * 16 - oy, 16, 16);
    else { if (dg && gfx.drg.dtiles && cell !== DC.PIT && cell !== DC.PITTOP) ctx.drawImage(dg, (tx & 7) * 16, (ty & 7) * 16, 16, 16, tx * 16 - ox, ty * 16 - oy, 16, 16); tcell(ctx, sh, cell, tx * 16 - ox, ty * 16 - oy); }   // objects sit on the floor
    if (id !== DT.WALL && id !== DT.PIT && ty > 0 && D.t[i - D.cols] === DT.WALL) { ctx.fillStyle = '#000000'; ctx.fillRect(tx * 16 - ox, ty * 16 - oy, 16, 2); } // a wall's shadow on the floor: solid black, two pixels
  }
}
function renderDungeon(ctx, G) {
  var ox = Math.round((G.cam.x + G.cam.shx) * 2) / 2, oy = Math.round((G.cam.y + G.cam.shy) * 2) / 2, p = G.pilot, i;
  useDungeon(G.D.def.region);
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 384, 216);
  drawDungeonTiles(ctx, G, ox, oy);
  drawMarks(ctx, G, ox, oy);
  drawPickups(ctx, G, ox, oy);
  for (i = 0; i < G.en.length; i++) if (G.en[i].act) drawEnemy(ctx, G, G.en[i], ox, oy);
  drawBoss(ctx, G, ox, oy);
  if (G.dead) blit(ctx, SPR['pdie_' + Math.min(2, (G.dead / 12) | 0)], p.x - 2 - ox, p.y - 9 - oy);
  else if (!(p.inv > 0 && ((p.inv >> 2) & 1) && !G.set.flash)) blit(ctx, gfx.pilot[p.dir][p.moving ? (p.anim >> 3) & 3 : 0], p.x - 2 - ox, p.y - 9 - oy);
  drawShots(ctx, G, ox, oy); drawFx(ctx, G, ox, oy);
}

/* ---------- HUD and overlays ---------- */
function bar(ctx, x, y, n, max, col, hi, lo, low) {
  var full = low ? SPR.hud_seg_r : col === '#0C9300' ? SPR.hud_seg_g : SPR.hud_seg_b, empty = SPR.hud_seg_e;
  for (var i = 0; i < max; i++) {
    var bx = x + i * 4;
    if (full && empty) { blit(ctx, i < n ? full : empty, bx, y); continue; }                  // drawn pieces when they are there
    if (i < n) { ctx.fillStyle = low ? '#B53120' : col; ctx.fillRect(bx, y, 3, 7); ctx.fillStyle = low ? '#FE8170' : hi; ctx.fillRect(bx, y, 3, 2); ctx.fillStyle = low ? '#6C0600' : lo; ctx.fillRect(bx, y + 6, 3, 1); }
    else { ctx.fillStyle = '#4F4F4F'; ctx.fillRect(bx, y, 3, 1); ctx.fillRect(bx, y + 6, 3, 1); ctx.fillRect(bx, y + 1, 1, 5); }
  }
}
var hud = { gears: -1, gearsT: '', ammo: -1, ammoT: '', chips: -1, chipsT: '', area: 0, areaT: '' }, LIVES = ['0', '1', '2', '3'], SUBIC = null;
function drawHud(ctx, G) {
  if (!SUBIC) SUBIC = [SPR.ic_sub0, SPR.ic_sub1, SPR.ic_sub2];
  var s = G.save, t = G.tank, p = G.pilot, inTank = G.mode === 0, i;
  if (SPR.hud_panel) blit(ctx, SPR.hud_panel, 0, 0);
  else { ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 384, 14); ctx.fillStyle = '#4F4F4F'; ctx.fillRect(0, 13, 384, 1); ctx.fillStyle = '#333500'; ctx.fillRect(0, 14, 384, 1); }
  blit(ctx, SPR.ic_tank, 2, 3); bar(ctx, 13, 2, t.hp, s.hpMax, '#0C9300', '#5CE430', '#005200', t.hp <= s.hpMax / 4);
  if (s.parts & BM.PART.hover) { ctx.fillStyle = '#333500'; ctx.fillRect(13, 10, s.hpMax * 4 - 1, 2); ctx.fillStyle = t.fuel < G.fuelMax * 0.25 ? '#FE8170' : '#48CDDE'; ctx.fillRect(13, 10, Math.round((s.hpMax * 4 - 1) * t.fuel / G.fuelMax), 2); }
  blit(ctx, SPR.ic_pilot, 98, 3); bar(ctx, 107, 2, p.hp, s.pilotMax, '#155FD9', '#64B0FF', '#002A88', p.hp <= s.pilotMax / 4);
  ctx.fillStyle = '#FFFEFF'; ctx.fillRect(inTank ? 2 : 98, 11, 8, 1); // marks which of the two you are driving
  if (!inTank) { BM.drawText(ctx, 'G', 168, 3, COL.yellow); for (i = 0; i < 8; i++) { ctx.fillStyle = i < s.gun ? (i < 2 ? '#B3F3CC' : i < 4 ? '#64B0FF' : i < 6 ? '#CFEF96' : '#E4E594') : '#00404D'; ctx.fillRect(176 + i * 3, 9 - i, 2, 3 + i); } }
  if (s.subs) { var am = s.ammo[s.sub]; if (hud.ammo !== am) { hud.ammo = am; hud.ammoT = (am < 10 ? '0' : '') + am; } blit(ctx, SUBIC[s.sub], 208, 3); BM.drawText(ctx, hud.ammoT, 219, 3, am >= BM.SUBS[s.sub].cost ? COL.white : COL.red); }
  if (s.chips) { if (hud.chips !== s.chips) { hud.chips = s.chips; hud.chipsT = String(s.chips); } blit(ctx, SPR.chip, 236, 3); BM.drawText(ctx, hud.chipsT, 246, 3, COL.white); }
  if (hud.gears !== s.gears) { hud.gears = s.gears; hud.gearsT = ('00' + s.gears).slice(-3); }
  blit(ctx, SPR.gear, 258, 3); BM.drawText(ctx, hud.gearsT, 268, 3, COL.yellow);
  if (G.set.hardcore) { blit(ctx, SPR.ic_tank, 290, 3); BM.drawText(ctx, LIVES[s.lives] || '0', 301, 3, COL.red); }
  if (G.mode === 2) { // which rooms of this dungeon have been seen
    var D = G.D, bx = 382 - D.gw * 5, by = 7 - ((D.gh * 5) >> 1) + 1;
    for (i = 0; i < D.rooms.length; i++) { var rm = D.rooms[i]; ctx.fillStyle = i === G.dRoom ? '#FFFEFF' : G.dSeen[i] ? '#ADADAD' : '#00404D'; ctx.fillRect(bx + rm.x * 5, by + rm.y * 5, 4, 4); }
  } else { if (hud.area !== G.R.id) { hud.area = G.R.id; hud.areaT = TX.areas[G.R.id].toUpperCase(); } BM.drawText(ctx, hud.areaT, 382 - hud.areaT.length * 6 + 1, 3, COL.grey); }
}
function drawBossBar(ctx, G) {
  var b = G.boss; if (!b) return;
  if (b.intro > 0) {
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 84, 384, 44); ctx.fillStyle = '#B53120'; ctx.fillRect(0, 84, 384, 1); ctx.fillRect(0, 127, 384, 1);
    BM.drawTextC(ctx, TX.boss.warn.toUpperCase(), 192, 90, COL.red, 1, true); BM.drawTextC(ctx, b.def.name, 192, 104, COL.white, 2, true); return;
  }
  var w = 180, x = 102, y = 17; ctx.fillStyle = '#000000'; ctx.fillRect(x - 1, y - 1, w + 2, 6); ctx.fillStyle = '#561D00'; ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = b.flash > 0 && !G.set.flash ? '#FFFEFF' : '#EA9E22'; ctx.fillRect(x, y, Math.round(w * b.hp / b.max), 4);
  ctx.fillStyle = '#000000'; ctx.fillRect(x + Math.round(w * 0.33), y, 1, 4); ctx.fillRect(x + Math.round(w * 0.66), y, 1, 4);
  BM.drawTextC(ctx, b.def.name, 192, 23, COL.white, 1, true);
}
function drawDialog(ctx, G) {
  var d = G.dialog, col = d.who === 'beep' ? COL.green : d.who === 'murk' ? COL.pink : COL.white, bc = d.who === 'beep' ? '#008F32' : d.who === 'murk' ? '#C676FF' : '#FE8170';
  var show = Math.floor(d.t * 1.5), y = 160, n = 0;
  BM.panel(ctx, 62, y, 260, 46, bc, '#000000');
  if (d.who !== 'sign') { ctx.fillStyle = bc; ctx.fillRect(62, y - 9, d.who === 'beep' ? 34 : 34, 10); BM.drawText(ctx, d.who === 'beep' ? 'BEEP' : 'RADIO', 65, y - 8, '#000000'); }
  for (var i = 0; i < d.lines.length; i++) { var line = d.lines[i], part = line.substr(0, Math.max(0, show - n)); n += line.length; BM.drawText(ctx, part, 70, y + 8 + i * 11, col); }
  if (show >= n && (G.frame & 16)) BM.drawText(ctx, '|', 310, y + 35, col);
}
function drawBanner(ctx, G) {
  var bn = G.banner, a = Math.min(1, bn.t / 15);
  BM.panel(ctx, 92, 70, 200, 64, '#B3F3CC', '#000000');
  BM.drawTextC(ctx, TX.banner.toUpperCase(), 192, 78, COL.cyan, 2, true);
  var s = SPR['part' + bn.part + '_' + ((bn.t >> 3) & 3)]; ctx.drawImage(s.c, s.x, s.y, s.w, s.h, 176, 96, 32, 32);
  BM.drawTextC(ctx, BM.PARTS[bn.part].name, 192, 122, COL.white, 1, true);
}
BM.renderPlay = function (ctx, G) {
  if (G.mode === 2) renderDungeon(ctx, G); else renderSide(ctx, G);
  if (G.flashT > 0) { G.flashT--; if (!G.set.flash) BM.dither(ctx, G.flashT > 6 ? 2 : 1, '#FFFEFF'); }
  drawHud(ctx, G); drawBossBar(ctx, G);
  if (G.note) BM.drawTextC(ctx, G.note.text, 192, 32, COL.yellow, 1, true);
  if (G.prompt && G.set.hints && !G.dialog) BM.drawTextC(ctx, BM.keyText(TX.prompt[G.prompt] || ''), 192, 200, COL.cyan, 1, true);
  if (G.banner) drawBanner(ctx, G);
  if (G.dialog) drawDialog(ctx, G);
  if (G.ready > 0) BM.drawTextC(ctx, TX.ready.toUpperCase(), 192, 100, COL.white, 2, true);
  if (G.trans) { var tr = G.trans, al = tr.t < tr.half ? tr.t / tr.half : (tr.half * 2 - tr.t) / tr.half; BM.dither(ctx, BM.fadeLevel(al)); }
};
})();
