/* B-Master TankMan - ui.js
   Every screen that is not the play field: title, story, options, controls, credits, pause, map,
   game over, ending and stats. Each scene has enter / update / draw. Menus work the same with keys or a pad. */
(function () {
'use strict';
var BM = window.BM, TX = BM.TEXT, COL = BM.COL, SPR = BM.SPR, S = BM.SCENES = {};
var sfx = function (n) { BM.sfx(n); };
function fmtTime(frames) { var s = Math.floor(frames / 60), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60; return h + ':' + (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss; }
function bits(n) { var c = 0; while (n) { c += n & 1; n >>= 1; } return c; }
BM.fmtTime = fmtTime;
/* how much of the game a save has found, 0-100 */
BM.percent = function (s) {
  var have = s.gears + (s.hpMax - BM.TANK.hp) / 2 + (s.pilotMax - BM.PILOT.hp) / 2 + bits(s.subs) + (bits(s.parts) - 1) + Object.keys(s.bosses).length;
  return Math.max(0, Math.min(100, Math.round(100 * have / (BM.TOTALS.gear + BM.TOTALS.pcore + BM.TOTALS.pilotcore + BM.TOTALS.sub + 7 + 10))));
};
/* a vertical list: up / down to move, confirm to pick. returns the picked index or -1 */
function menuStep(m, I, n) {
  if (I.p.down) { m.sel = (m.sel + 1) % n; sfx('move'); } else if (I.p.up) { m.sel = (m.sel + n - 1) % n; sfx('move'); }
  if (I.ok) { sfx('select'); return m.sel; }
  return -1;
}
function menuDraw(ctx, items, sel, cx, y, step, frame) {
  for (var i = 0; i < items.length; i++) {
    var on = i === sel, w = BM.textW(items[i]);
    if (on) { ctx.fillStyle = '#00404D'; ctx.fillRect(cx - w / 2 - 12, y + i * step - 2, w + 24, 11); BM.drawText(ctx, '}', cx - w / 2 - 10 + ((frame >> 3) & 1), y + i * step, COL.cyan); }
    BM.drawTextC(ctx, items[i], cx, y + i * step, on ? COL.white : COL.grey, 1, on);
  }
}
function backdrop(ctx, region, scroll) {
  BM.useRegionGfx(region); if (BM.HD && BM.HD.on && !BM.gfx.codeRegion) { if (BM.gfx.rg.bg) BM.HD.backdrop(ctx, BM.gfx.rg, scroll, region, Math.floor(scroll * 3)); return; } var g = BM.gfx, fx = -Math.floor((scroll * 0.25) % 256), nx = -Math.floor((scroll * 0.5) % 256), i;
  if (g.rg && g.rg.bg) { var bx = -Math.floor(((scroll * 0.25) % 512) * BM.S) / BM.S; ctx.drawImage(g.rg.bg, bx, 0, 512, 216); ctx.drawImage(g.rg.bg, bx + 512, 0, 512, 216); return; }   // the region's painted backdrop
  for (i = 0; i < 3; i++) ctx.drawImage(g.far.c, fx + i * 256, 0);
  for (i = 0; i < 3; i++) ctx.drawImage(g.near.c, nx + i * 256, 0);
}
function floorStrip(ctx, scroll, y) { var g = BM.gfx, o = -Math.floor(scroll % 16), i, t0 = Math.floor(scroll / 16);
  if (BM.HD && BM.HD.on && !g.codeRegion) { if (!g.rg.rock || !g.rg.edge) return; o = -(scroll % 16); for (i = 0; i < 26; i++) { ctx.drawImage(g.rg.rock, ((t0 + i) & 7) * 16, 0, 16, 32, o + i * 16, y, 16, 32); ctx.drawImage(g.rg.edge, ((t0 + i) & 7) * 24, 0, 24, 24, o + i * 16 - 4, y - 8, 24, 24); } return; }
  if (g.rg && g.rg.terr) { for (i = 0; i < 26; i++) { ctx.drawImage(g.rg.terr, ((t0 + i) & 3) * 16, 14 * 16, 16, 16, o + i * 16, y, 16, 16); ctx.drawImage(g.rg.terr, (((t0 + i) & 3) + 4) * 16, 15 * 16, 16, 16, o + i * 16, y + 16, 16, 16); } return; }
  for (i = 0; i < 26; i++) { ctx.drawImage(g.tiles.c, (4 + (((i + Math.floor(scroll / 16)) % 5 === 0) ? 0 : 0)) * 16, 0, 16, 16, o + i * 16, y, 16, 16); ctx.drawImage(g.tiles.c, 15 * 16, 0, 16, 16, o + i * 16, y + 16, 16, 16); } }
/* the tank as a picture, wheels turning: x, y = the middle of the ground it stands on */
function tankPic(ctx, x, y, roll, bob) { if (BM.HD && BM.HD.on) { BM.shadow(ctx, x, y, 18, 3, 0.7); BM.HD.tank(ctx, x, y, 0, 0, 0, roll, bob || 0, 0, 0); } else BM.blit(ctx, BM.gfx.tank[(roll / 4) & 3][0][0][0], x - 17, y - 25 - (bob || 0)); }
function dim(ctx, a) { BM.dither(ctx, a * 4); }   // a see-through sheet of black over the scene

/* ---------- title ---------- */
S.Title = {
  enter: function () { this.t = 0; this.sel = 0; this.sure = 0; this.backBtn = null; this.save = BM.store.loadSave(); if (this.save && this.save.cp === null && this.save.time < 60) this.save = null; this.sel = this.save ? 1 : 0; if (BM.audio) BM.audio.music('title'); },
  items: function () {
    var a = [[this.sure ? 'Erase the save and start over?' : TX.menu.newGame, 'new']];
    if (this.save) a.push([TX.menu.cont, 'cont']);
    a.push([TX.menu.options, 'opt'], [TX.menu.controls, 'ctl'], [TX.menu.credits, 'cred']);
    if (!this.backBtn && (this.t % 30) === 0) { try { this.backBtn = document.querySelector ? document.querySelector('#title .menu .arcadeBack') : null; } catch (e) {} } // the arcade adds this button a moment after loading
    if (this.backBtn) a.push([TX.menu.back, 'back']);
    return a;
  },
  update: function (I) {
    this.t++; var it = this.items(), was = this.sel, k = menuStep(this, I, it.length);
    if (this.sel !== was) this.sure = 0;
    if (k < 0) return;
    var id = it[k][1];
    if (id === 'new') { if (this.save && !this.sure) { this.sure = 1; return; } BM.scene.go(S.Intro); }
    else if (id === 'cont') BM.scene.go(S.Play, { save: this.save });
    else if (id === 'opt') BM.scene.push(S.Options); else if (id === 'ctl') BM.scene.push(S.Controls); else if (id === 'cred') BM.scene.push(S.Credits);
    else if (id === 'back' && this.backBtn) { try { this.backBtn.click(); } catch (e) {} }
  },
  draw: function (ctx) {
    var t = this.t, sc = t * 0.9, logo = (SPR.ui_logo && SPR.ui_logo.art) ? SPR.ui_logo : BM.gfx.logo, ly = t < 40 ? -70 + (t / 40) * (t / 40) * 86 : 16 + Math.max(0, Math.sin((t - 40) / 5) * 6 * Math.max(0, 1 - (t - 40) / 30));
    var art = BM.HD && BM.HD.on && BM.HD.im.title, zm = 1.07 + 0.012 * Math.sin(t / 420);
    if (art) {   // the painting, drifting slowly, with spores and headlight glow over it
      ctx.imageSmoothingEnabled = true; ctx.draw1x(art, 0, 0, art.width, art.height, 184 - 192 * zm + Math.sin(t / 510) * 2, 108 - 108 * zm, 384 * zm, 216 * zm); ctx.imageSmoothingEnabled = false;
      for (var mi = 0; mi < 26; mi++) BM.glow(ctx, mi % 3 ? 'y' : 'c', (mi * 61 + t * (0.05 + (mi % 5) * 0.03)) % 400 - 8, 216 - (mi * 37 + t * (0.08 + (mi % 4) * 0.04)) % 230, 1.2 + (mi % 4) * 0.7, 0.35 + 0.3 * Math.sin(t / 21 + mi));
      BM.HD.vignette(ctx, 0.9);
    } else {
      backdrop(ctx, 1, sc); floorStrip(ctx, sc * 2, 184); tankPic(ctx, 77 + Math.sin(t / 50) * 10, 184, sc * 2, (t >> 3) & 1);
      BM.blit(ctx, SPR.gordo_far, 300 + Math.sin(t / 90) * 8, 184 - SPR.gordo_far.h);
    }
    if (art) { BM.glow(ctx, 'o', 192, ly + 26, 150, 0.16, 50); BM.glow(ctx, 'c', 192, ly + 60, 150, 0.14, 50); } BM.blit(ctx, logo, 192 - logo.w / 2, art ? ly - 10 : Math.round(ly));
    if (t > 60) BM.drawTextC(ctx, 'A TANK AND PILOT ADVENTURE', 192, art ? 95 : 86, COL.yellow, 1, true); var my = art ? 108 : 96;
    var it = this.items(), names = it.map(function (x) { return x[0]; });
    var pw = art ? names.reduce(function (n, s) { return Math.max(n, BM.textW(s) + 36); }, 118) : 160; BM.panel(ctx, 192 - pw / 2, my, pw, 12 + names.length * 12, '#4F4F4F', '#000000');
    menuDraw(ctx, names, this.sel, 192, my + 7, 12, t);
    if (this.save && it[this.sel][1] === 'cont') BM.drawTextC(ctx, TX.areas[this.save.region] + '  ' + fmtTime(this.save.time) + '  ' + BM.percent(this.save) + '%', 192, my + 16 + names.length * 12, COL.yellow, 1, true);
    BM.drawTextC(ctx, TX.backHint, 192, 205, COL.grey, 1, true);
    if (BM.settings.mute) BM.drawText(ctx, BM.keyText('Sound off ({mute})'), 4, 4, COL.grey, 1, true);
  }
};

/* ---------- story panels ---------- */
/* a sprite k times its size, standing on the line y */
function big(ctx, s, x, y, k) { if (!s) return; ctx.imageSmoothingEnabled = true; if (s.flip) ctx.flipImage(s.c, s.x, s.y, s.w, s.h, x - s.w * k / 2, y - s.h * k, s.w * k, s.h * k); else ctx.drawImage(s.c, s.x, s.y, s.w, s.h, x - s.w * k / 2, y - s.h * k, s.w * k, s.h * k); ctx.imageSmoothingEnabled = false; }
function storyPic(ctx, n, t) {
  var b = (t >> 4) & 1;
  if (BM.HD && BM.HD.on) {   // the players of each scene stand large on the top edge of the text window
    backdrop(ctx, [2, 1, 1, 6, 1][n] || 1, [0, 40, 120, 30, t * 0.6][n] || 0); dim(ctx, [0.35, 0.25, 0.25, 0.3, 0.15][n] || 0.2);
    var gd = 127.5; if (n === 0) { BM.shadow(ctx, 192, gd, 22, 4, 0.7); BM.glow(ctx, 'w', 192, 95, 70, 0.2); big(ctx, SPR.pilot_00, 192, gd + Math.sin(t / 22) * 0.4, 2.7); big(ctx, SPR.gear, 238, gd, 2); }
    else if (n === 1) { BM.shadow(ctx, 176, gd, 34, 4, 0.7); big(ctx, SPR.gordof, 176, gd, 2.8); BM.glow(ctx, 'g', 226, 114, 40, 0.6 + 0.15 * Math.sin(t / 9)); big(ctx, SPR.cell, 226, gd - 1 - b * 0.5, 2.2); }
    else if (n === 2) { BM.shadow(ctx, 168 + (t % 400) * 0.12, gd, 60, 5, 0.7); big(ctx, SPR.gordof, 168 + (t % 400) * 0.12, gd + Math.sin(t / 7) * 0.5, 5.4); }
    else { if (n === 4) BM.glow(ctx, 'w', 250, 116, 70, 0.3, 22); tankPic(ctx, 192, gd, n === 4 ? t * 1.6 : 0, n === 4 ? b * 0.3 : 0); }
    return;
  }
  if (n === 0) { backdrop(ctx, 2, 0); dim(ctx, 0.35); BM.blitC(ctx, SPR['pilot_0' + (b ? 1 : 0)], 192, 78); BM.blitC(ctx, SPR.gear, 172, 84); }
  else if (n === 1) { backdrop(ctx, 1, 40); dim(ctx, 0.3); BM.blitC(ctx, SPR.gordo, 186, 80); BM.blitC(ctx, SPR.cell, 212 + b, 82); }
  else if (n === 2) { backdrop(ctx, 1, 120); dim(ctx, 0.3); BM.blit(ctx, SPR.gordo_far, 168 + (t % 200) * 0.2, 60); }
  else if (n === 3) { backdrop(ctx, 6, 30); dim(ctx, 0.3); tankPic(ctx, 192, 91, 0, 0); }
  else { backdrop(ctx, 1, t * 0.6); dim(ctx, 0.2); tankPic(ctx, 192, 91, t, b * 0.5); }
}
function storyText(ctx, lines, t) { var show = Math.floor(t * 0.8), n = 0; BM.panel(ctx, 62, 128, 260, 50, '#ADADAD'); for (var i = 0; i < lines.length; i++) { BM.drawText(ctx, lines[i].substr(0, Math.max(0, show - n)), 72, 138 + i * 12, COL.white); n += lines[i].length; } return show >= n; }
S.Intro = {
  enter: function () { this.n = 0; this.t = 0; if (BM.audio) BM.audio.music('dngB'); },
  update: function (I) {
    this.t++;
    if (I.p.pause) { BM.scene.go(S.Play, {}); return; }
    if (I.ok) { var len = 0; TX.intro[this.n].forEach(function (l) { len += l.length; }); if (this.t * 0.8 < len) this.t = 9999; else { this.n++; this.t = 0; sfx('select'); if (this.n >= TX.intro.length) { this.n = TX.intro.length - 1; BM.scene.go(S.Play, {}); } } }
  },
  draw: function (ctx) { storyPic(ctx, this.n, this.t); var done = storyText(ctx, TX.intro[this.n], this.t); if (done && (this.t & 16)) BM.drawText(ctx, '|', 308, 166, COL.white); BM.drawTextC(ctx, 'Fire: next   Esc: skip', 192, 205, COL.grey, 1, true); }
};

/* ---------- play ---------- */
S.Play = {
  enter: function (arg) {
    var fresh = !(arg && arg.save), save = fresh ? BM.newSave() : arg.save;
    this.G = BM.G = BM.newGame(save, BM.settings, (Date.now() & 0xffff) | 1);
    if (fresh) { BM.say(this.G, 'beep', TX.beep.start); BM.store.writeSave(save); } else this.G.ready = 30;
  },
  resume: function () { if (BM.audio && this.G) BM.audio.music(this.G.mode === 2 ? (this.G.boss ? 'boss' : this.G.D.def.music || 'dngA') : (this.G.boss ? 'boss' : this.G.R.def.music), { resume: true }); },
  onBlur: function () { if (this.G && !this.G.dialog && !this.G.trans) this.G.ready = 20; },
  update: function (I) {
    var G = this.G;
    if (G.over) { BM.store.writeSave(G.save); BM.scene.go(S.GameOver, { G: G }); return; }
    if (G.ending) { BM.scene.go(S.Ending, { G: G }); return; }
    if (!G.dialog && !G.trans && !G.banner && !G.dead) {
      if (I.p.pause) { sfx('select'); BM.scene.push(S.Pause, { G: G }); return; }
      if (I.p.map && G.mode !== 2) { sfx('select'); BM.scene.push(S.Map, { G: G }); return; }
    }
    BM.playStep(G, I);
  },
  draw: function (ctx) { BM.renderPlay(ctx, this.G); }
};

/* ---------- pause ---------- */
S.Pause = {
  overlay: true,
  enter: function (arg) { this.G = arg.G; this.sel = 0; this.t = 0; },
  update: function (I) {
    this.t++; if (I.cancel) { sfx('back'); BM.scene.pop(); return; }
    var k = menuStep(this, I, TX.pause.length), G = this.G; if (k < 0) return;
    if (k === 0) BM.scene.pop();
    else if (k === 1) { if (G.mode !== 2) { BM.scene.pop(); BM.scene.push(S.Map, { G: G }); } else sfx('denied'); }
    else if (k === 2) BM.scene.push(S.Options);
    else if (k === 3) { BM.scene.pop(); if (!G.dead) BM.transition(G, function () { if (G.mode === 2) { G.pilot.hp = G.save.pilotMax; BM.dungeonArrive(G); } else { var g = G.save.gun; BM.respawn(G); G.save.gun = g; } }); }
    else { BM.store.writeSave(G.save); BM.scene.go(S.Title); }
  },
  draw: function (ctx) { dim(ctx, 0.6); BM.panel(ctx, 102, 54, 180, 100, '#B3F3CC'); BM.drawTextC(ctx, TX.paused.toUpperCase(), 192, 62, COL.cyan, 2, true); menuDraw(ctx, TX.pause, this.sel, 192, 86, 12, this.t); }
};

/* ---------- options ---------- */
var OPT = ['diff', 'hardcore', 'music', 'sfx', 'shake', 'flash', 'hints', 'autofire', 'crt', 'controls', 'reset', 'back'];
S.Options = {
  overlay: true,
  enter: function () { this.sel = 0; this.t = 0; this.sure = 0; this.msg = ''; },
  change: function (id, d) {
    var s = BM.settings;
    if (id === 'diff') s.diff = (s.diff + d + 3) % 3; else if (id === 'music') s.music = Math.max(0, Math.min(1, Math.round((s.music + d * 0.1) * 10) / 10)); else if (id === 'sfx') s.sfx = Math.max(0, Math.min(1, Math.round((s.sfx + d * 0.1) * 10) / 10));
    else if (id === 'hardcore' || id === 'shake' || id === 'flash' || id === 'hints' || id === 'autofire' || id === 'crt') s[id] = s[id] ? 0 : 1; else return;
    BM.applySettings(); BM.store.writeSettings(s); sfx('move');
    if (BM.G) BM.G.fuelMax = BM.TANK.fuelMax * BM.DIFF[s.diff].fuel;
  },
  update: function (I) {
    this.t++; var id = OPT[this.sel];
    if (I.cancel) { sfx('back'); BM.scene.pop(); return; }
    if (I.p.down) { this.sel = (this.sel + 1) % OPT.length; this.sure = 0; sfx('move'); } else if (I.p.up) { this.sel = (this.sel + OPT.length - 1) % OPT.length; this.sure = 0; sfx('move'); }
    else if (I.p.left) this.change(id, -1); else if (I.p.right) this.change(id, 1);
    else if (I.ok) {
      if (id === 'back') { sfx('back'); BM.scene.pop(); }
      else if (id === 'controls') { sfx('select'); BM.scene.push(S.Controls); }
      else if (id === 'reset') { if (BM.scene.depth() > 2) { sfx('denied'); this.msg = 'Quit to the title to erase the save'; return; } this.sure++; sfx('select'); if (this.sure >= 3) { BM.store.resetSave(); this.sure = 0; this.msg = TX.options.erased; if (S.Title.save) { S.Title.save = null; S.Title.sel = 0; } } }
      else this.change(id, 1);
    }
  },
  draw: function (ctx) {
    var s = BM.settings, o = TX.options, y = 44, i;
    dim(ctx, 0.7); BM.panel(ctx, 62, 6, 260, 206, '#B3F3CC'); BM.drawTextC(ctx, o.title.toUpperCase(), 192, 11, COL.cyan, 2, true); y = 31;
    for (i = 0; i < OPT.length; i++) {
      var id = OPT[i], on = i === this.sel, label = o[id], val = '';
      if (id === 'diff') val = BM.DIFF[s.diff].name; else if (id === 'music' || id === 'sfx') val = Math.round(s[id] * 10) + ' / 10'; else if (id === 'reset') { label = this.sure === 1 ? o.sure : this.sure === 2 ? o.sure2 : o.reset; } else if (id !== 'back' && id !== 'controls') val = s[id] ? o.on : o.off;
      if (on) { ctx.fillStyle = '#00404D'; ctx.fillRect(68, y + i * 14 - 3, 248, 12); }
      BM.drawText(ctx, label, 76, y + i * 14, on ? COL.white : COL.grey); if (val) BM.drawText(ctx, (on ? '{ ' : '') + val + (on ? ' }' : ''), 310 - BM.textW((on ? '{ ' : '') + val + (on ? ' }' : '')), y + i * 14, on ? COL.yellow : COL.grey);
    }
    BM.drawTextC(ctx, this.msg || 'Left / right: change   Esc: back', 192, 201, this.msg ? COL.yellow : COL.grey);
  }
};

/* ---------- controls and credits ---------- */
/* The controls screen is also where keys and gamepad buttons are rebound. Each action has three key slots and one
   gamepad button: pick one, confirm, then press the new key or button. One already used elsewhere moves here (the two
   swap if it was that action's only one). Del empties a slot, but no action can be left without a key, and only Mute
   may have no button, so the menus can always be worked. */
var KA = BM.KEY_ACTIONS, KX = [128, 186, 244], PADX = 306, PADCOL = BM.KEY_SLOTS;
S.Controls = {
  overlay: true,
  enter: function () { this.sel = 0; this.col = 0; this.t = 0; this.cap = false; this.msg = ''; },
  exit: function () { this.cap = false; BM.bind.cancel(); },
  onBlur: function () { this.cap = false; BM.bind.cancel(); },
  commit: function (msg, snd) { BM.applySettings(); BM.store.writeSettings(BM.settings); this.msg = msg || ''; sfx(snd || 'select'); },
  /* the key pressed while a slot was waiting */
  take: function (c) {
    var K = TX.keys, keys = BM.settings.keys, a = KA[this.sel], list = keys[a], i = Math.min(this.col, list.length), old = list[i], msg = '', n, o, j;
    if (this.cap === 'pad') { if (c === 'Delete') this.takePad(-1); else { this.cap = false; BM.bind.cancel(); sfx('back'); } return; }   // a gamepad slot: the keyboard only clears or cancels
    this.cap = false;
    if (c === 'Escape') { sfx('back'); return; }
    if (c === 'Delete') {
      if (old === undefined) return;
      if (list.length < 2) { this.msg = K.last; sfx('denied'); return; }
      list.splice(i, 1); this.commit(K.cleared, 'move'); return;
    }
    if (!BM.keyOk(c)) { this.msg = K.bad; sfx('denied'); return; }
    if (c === old) return;
    for (n = 0; n < KA.length; n++) {                 // already in use: take it from there
      o = keys[KA[n]]; j = o.indexOf(c); if (j < 0) continue;
      if (o === list) { if (old === undefined) { this.col = j; return; } o[j] = old; }           // same action: the two slots trade places
      else if (o.length > 1) { o.splice(j, 1); msg = K.taken + K.names[KA[n]]; }
      else if (old !== undefined) { o[j] = old; msg = K.swapped + K.names[KA[n]]; }
      else { this.msg = K.only + K.names[KA[n]]; sfx('denied'); return; }
    }
    list[i] = c; this.col = i; this.commit(msg);
  },
  /* the gamepad button pressed while the gamepad slot was waiting (-1: empty the slot) */
  takePad: function (b) {
    var K = TX.keys, pad = BM.settings.pad, a = KA[this.sel], old = pad[a], msg = '', o;
    this.cap = false; BM.bind.cancel();
    if (b < 0) {
      if (old < 0) return;
      if (!BM.PAD_OPTIONAL[a]) { this.msg = K.lastPad; sfx('denied'); return; }
      pad[a] = -1; this.commit(K.clearedPad, 'move'); return;
    }
    if (b === old) return;
    for (o in pad) if (pad[o] === b) {                // already in use: the two actions trade buttons
      if (old < 0 && !BM.PAD_OPTIONAL[o]) { this.msg = K.onlyPad + K.names[o]; sfx('denied'); return; }
      pad[o] = old; msg = (old < 0 ? K.taken : K.swapped) + K.names[o];
    }
    pad[a] = b; this.commit(msg);
  },
  update: function (I) {
    this.t++; var n = KA.length + 1, cols = PADCOL + 1, me = this, K = TX.keys;
    if (this.cap) { if (!BM.bind.waiting() || (this.cap === 'key' && I.pad && I.any)) { this.cap = false; BM.bind.cancel(); } return; }   // waiting for a key: any gamepad button backs out
    if (I.cancel) { sfx('back'); BM.scene.pop(); return; }
    if (I.p.down) { this.sel = (this.sel + 1) % n; sfx('move'); } else if (I.p.up) { this.sel = (this.sel + n - 1) % n; sfx('move'); }
    else if (I.p.left) { this.col = (this.col + cols - 1) % cols; sfx('move'); } else if (I.p.right) { this.col = (this.col + 1) % cols; sfx('move'); }
    else if (I.ok) {
      if (this.sel === KA.length) { BM.settings.keys = BM.defaultKeys(); BM.settings.pad = BM.defaultPad(); this.commit(K.didReset); return; }
      if (this.col === PADCOL) {
        if (!(KA[this.sel] in BM.settings.pad)) { this.msg = K.padDir; sfx('denied'); return; }
        if (!BM.bind.pads()) { this.msg = K.noPad; sfx('denied'); return; }
        BM.bind.capturePad(function (b) { me.takePad(b); });
      }
      this.cap = this.col === PADCOL ? 'pad' : 'key'; this.msg = ''; sfx('select'); BM.bind.capture(function (c) { me.take(c); });
    }
  },
  draw: function (ctx) {
    var K = TX.keys, keys = BM.settings.keys, pad = BM.settings.pad, h = TX.controlsHead, blink = (this.t & 16), i, j;
    dim(ctx, 0.75); BM.panel(ctx, 6, 3, 372, 210, '#B3F3CC'); BM.drawTextC(ctx, TX.controlsTitle.toUpperCase(), 192, 7, COL.cyan, 2, true);
    BM.drawText(ctx, h[0], 14, 27, COL.yellow); BM.drawText(ctx, h[1], KX[0], 27, COL.yellow); BM.drawText(ctx, h[2], PADX, 27, COL.yellow);
    for (i = 0; i < KA.length; i++) {
      var a = KA[i], on = i === this.sel, y = 38 + i * 10, list = keys[a] || [], cur, wait;
      if (on) { ctx.fillStyle = '#00404D'; ctx.fillRect(10, y - 2, 364, 10); }
      BM.drawText(ctx, K.names[a], 14, y, on ? COL.white : COL.grey);
      for (j = 0; j < BM.KEY_SLOTS; j++) {
        cur = on && j === this.col; wait = cur && this.cap;
        if (cur) { ctx.fillStyle = wait ? '#B53120' : '#155FD9'; ctx.fillRect(KX[j] - 3, y - 2, 57, 10); }
        BM.drawText(ctx, wait ? (blink ? K.wait : '') : j < list.length ? BM.keyName(list[j]) : K.empty, KX[j], y, cur ? COL.white : j < list.length ? (on ? COL.yellow : COL.white) : COL.dark);
      }
      var has = a in pad, set = has && pad[a] >= 0;   // the gamepad slot; the four directions are the stick and D-pad, fixed
      cur = on && this.col === PADCOL; wait = cur && this.cap;
      if (cur) { ctx.fillStyle = wait ? '#B53120' : '#155FD9'; ctx.fillRect(PADX - 3, y - 2, 71, 10); }
      BM.drawText(ctx, wait ? (blink ? K.waitPad : '') : !has ? K.stick : set ? BM.padName(pad[a]) : K.empty, PADX, y, cur ? COL.white : !has ? COL.grey : set ? (on ? COL.yellow : COL.white) : COL.dark);
    }
    on = this.sel === KA.length; if (on) { ctx.fillStyle = '#00404D'; ctx.fillRect(10, 168, 364, 10); }
    BM.drawText(ctx, K.reset, 14, 170, on ? COL.white : COL.grey);
    BM.drawTextC(ctx, K.combo, 192, 182, COL.grey); BM.drawTextC(ctx, K.fixed, 192, 191, COL.grey);
    BM.drawTextC(ctx, this.cap ? (this.cap === 'pad' ? K.hintWaitPad : K.hintWait) : this.msg || BM.keyText(BM.input.usePad ? K.hintPad : K.hint), 192, 201, this.cap || this.msg ? COL.yellow : COL.grey);
  }
};
S.Credits = {
  overlay: true, enter: function () { this.t = 0; }, update: function (I) { this.t++; if (I.cancel || I.ok) { sfx('back'); BM.scene.pop(); } },
  draw: function (ctx) { dim(ctx, 0.8); BM.panel(ctx, 42, 14, 300, 190, '#B3F3CC'); TX.credits.forEach(function (l, i) { BM.drawTextC(ctx, l, 192, 26 + i * 12, i === 0 ? COL.yellow : COL.white, 1, i === 0); }); }
};

/* ---------- map ---------- */
var mapCv = null, mapPix = null, mapCache = {};
function regionFor(n) { return mapCache[n] || (mapCache[n] = BM.buildRegion(n)); }
function paintMap(R, save) {
  var T = BM.T, TF = BM.TFLAG, F = BM.F, th = BM.THEME[R.id].pal, hx = BM.hex, seen = save.seen[R.id] || '', p = mapPix, x, y;
  var cs = hx(th[4]), ce = hx(th[1]), un = hx('#000000'), cw = hx('#155FD9'), cm = hx('#B53120'), co = hx(th[9]), ct = hx('#48CDDE'), cc = hx('#ADADAD'), ch = hx('#EA9E22');
  p.d.fill(0);
  for (y = 0; y < R.rows; y++) for (x = 0; x < R.cols; x++) {
    var room = Math.floor(y / 14) * R.gw + Math.floor(x / 24), id = R.t[y * R.cols + x], f = TF[id], c;
    if (seen[room] !== '1') c = R.rooms[room].solid ? 0 : un;
    else if (f & F.TREAD) c = ct; else if (f & F.CRACKED) c = cc; else if (f & F.SOLID) c = cs; else if (f & F.WATER) c = cw; else if (f & F.MAGMA) c = cm; else if (id === T.SPIKE) c = ch; else if (f & F.ONEWAY) c = co; else c = ce;
    p.d[y * p.w + x] = c;
  }
  var id2 = mapCv.getContext('2d').createImageData(p.w, p.h); id2.data.set(new Uint8ClampedArray(p.d.buffer)); mapCv.getContext('2d').putImageData(id2, 0, 0);
}
S.Map = {
  overlay: true,
  enter: function (arg) {
    this.G = arg.G; this.t = 0; this.area = this.G.R.id; this.cp = -1;
    if (!mapCv) { mapCv = document.createElement('canvas'); mapCv.width = 264; mapCv.height = 64; mapPix = new BM.Pix(264, 64); }
    mapCache = {}; mapCache[this.G.R.id] = this.G.R; this.paint();
  },
  paint: function () { paintMap(regionFor(this.area), this.G.save); this.cps = []; var s = this.G.save, R = regionFor(this.area); for (var i = 0; i < R.checks.length; i++) if (s.cps[this.area + ':' + i]) this.cps.push(i); this.cp = -1; },
  update: function (I) {
    this.t++; var G = this.G, s = G.save, n = this.area, d = I.p.right ? 1 : I.p.left ? -1 : 0, k;
    if (I.cancel || I.p.map) { sfx('back'); BM.scene.pop(); return; }
    if (d) { for (k = 0; k < 8; k++) { n = ((n - 1 + d + 8) % 8) + 1; if (BM.REGIONS[n] && s.flags['v' + n]) break; } if (n !== this.area) { this.area = n; this.paint(); sfx('move'); } }
    var canWarp = !!s.flags.v4 && this.cps.length > 0;
    if (canWarp && (I.p.down || I.p.up)) { this.cp = (this.cp + (I.p.down ? 1 : this.cps.length - 1) + (this.cp < 0 && I.p.up ? 1 : 0)) % this.cps.length; sfx('move'); }
    if (canWarp && this.cp >= 0 && I.p.enter) { if (BM.warpTo(G, this.area, this.cps[this.cp])) BM.scene.pop(); else sfx('denied'); }
  },
  draw: function (ctx) {
    var G = this.G, s = G.save, R = regionFor(this.area), ox = Math.round(192 - R.cols / 2), oy = 42, i, blink = (this.t >> 3) & 1;
    dim(ctx, 0.82); BM.panel(ctx, 6, 6, 372, 204, '#B3F3CC');
    BM.drawTextC(ctx, TX.map.title.toUpperCase() + ': ' + this.area + ' ' + TX.areas[this.area], 192, 12, COL.cyan, 2, true);
    ctx.fillStyle = '#000000'; ctx.fillRect(ox - 2, oy - 2, R.cols + 4, R.rows + 4); (ctx.draw1x || ctx.drawImage).call(ctx, mapCv, 0, 0, R.cols, R.rows, ox, oy, R.cols, R.rows);
    var seen = s.seen[this.area] || '';
    R.doors.forEach(function (d) { if (seen[d.room] !== '1') return; ctx.fillStyle = s.flags['d:' + d.id] ? '#ADADAD' : '#B3F3CC'; ctx.fillRect(ox + d.tx - 1, oy + d.ty - 2, 3, 3); });
    R.gates.forEach(function (g) {
      if (seen[g.room] !== '1') return; var gx = ox + g.tx0, gy = oy + g.ty0; ctx.fillStyle = '#E4E594'; ctx.fillRect(gx - 1, gy - 1, 4, 4); BM.drawText(ctx, g.id[1], gx - 1, gy - 10, COL.yellow, 1, true);
      BM.GATES.forEach(function (ga) { if (ga.region === R.id && ga.gate === g.id && ga.needs && !(s.parts & BM.PART[ga.needs])) BM.PARTS.forEach(function (p, pi) { if (p.id === ga.needs) BM.blit(ctx, SPR['ic_part' + pi], gx + 6, gy - 10); }); });
    });
    for (i = 0; i < this.cps.length; i++) { var c = R.checks[this.cps[i]], on = i === this.cp; ctx.fillStyle = on ? '#FFFEFF' : '#5CE430'; ctx.fillRect(ox + c.tx - (on ? 2 : 1), oy + c.ty - (on ? 3 : 2), on ? 5 : 3, on ? 5 : 3); }
    if (this.area === G.R.id && blink) { var b = G.tank; ctx.fillStyle = '#FFFEFF'; ctx.fillRect(ox + Math.floor(b.x / 16) - 1, oy + Math.floor(b.y / 16) - 1, 4, 3); }
    /* the eight areas as a strip, visited ones lit */
    for (i = 1; i <= 8; i++) { var bx = 60 + (i - 1) * 34, v = s.flags['v' + i], cur = i === this.area; BM.panel(ctx, bx, 118, 28, 16, cur ? '#FFFEFF' : v ? '#B3F3CC' : '#00404D', v ? '#00404D' : '#000000'); BM.drawTextC(ctx, String(i), bx + 14, 123, v ? COL.white : COL.dark); if (s.bosses && Object.keys(s.bosses).length && v && bossOf(i) && s.bosses[bossOf(i)]) BM.drawText(ctx, '*', bx + 20, 120, COL.yellow); }
    BM.drawText(ctx, 'Parts', 20, 142, COL.grey); for (i = 0; i < 8; i++) { if (s.parts & (1 << i)) BM.blit(ctx, SPR['ic_part' + i], 56 + i * 12, 141); else { ctx.fillStyle = '#00404D'; ctx.fillRect(56 + i * 12, 141, 8, 8); } }
    BM.drawText(ctx, 'Gears ' + s.gears + '/' + BM.TOTALS.gear + '   Cores ' + ((s.hpMax - BM.TANK.hp) / 2) + '/4   Pilot ' + ((s.pilotMax - BM.PILOT.hp) / 2) + '/3   Chips ' + s.chips, 20, 156, COL.white);
    BM.drawText(ctx, 'Time ' + fmtTime(s.time) + '   Found ' + BM.percent(s) + '%   Deaths ' + s.deaths, 20, 168, COL.white);
    BM.drawText(ctx, 'Yellow gateway (icon: part needed)  Cyan door  Green save', 20, 182, COL.grey);
    BM.drawText(ctx, s.flags.v4 ? (this.cp >= 0 ? BM.keyText(TX.prompt.warp) + '   ' : '') + TX.map.hint : 'Left / right: area', 20, 194, COL.grey);
  }
};
function bossOf(n) { return [null, 'mantis', 'rustking', 'slag', 'wyrm', 'leviathan', 'gearhead', 'queen', 'over2'][n]; }

/* ---------- game over ---------- */
S.GameOver = {
  enter: function (arg) { this.G = arg.G; this.sel = 0; this.t = 0; if (BM.audio) BM.audio.music('gameover'); },
  update: function (I) { this.t++; var k = menuStep(this, I, 2); if (k === 0) BM.scene.go(S.Play, { save: BM.store.loadSave() || this.G.save }); else if (k === 1) BM.scene.go(S.Title); },
  draw: function (ctx) { backdrop(ctx, 3, this.t * 0.2); dim(ctx, 0.6); BM.drawTextC(ctx, TX.gameover.title.toUpperCase(), 192, 60, COL.red, 3, true); BM.blit(ctx, SPR.wreck_1, 175, 96); menuDraw(ctx, [TX.gameover.cont, TX.gameover.quit], this.sel, 192, 140, 14, this.t); }
};

/* ---------- ending: story, credits over the eight regions, then the stats ---------- */
S.Ending = {
  enter: function (arg) {
    var G = this.G = arg.G, s = G.save, st = BM.settings; this.phase = 0; this.n = 0; this.t = 0;
    s.done = 1; this.newTime = !st.bestTime || s.time < st.bestTime; this.newScore = s.score > st.bestScore;
    if (this.newTime) st.bestTime = s.time; if (this.newScore) st.bestScore = s.score;
    BM.store.writeSettings(st); BM.store.writeSave(s); if (BM.audio) BM.audio.music('credits');
  },
  update: function (I) {
    this.t++;
    if (this.phase === 0) { if (I.ok) { var len = 0; TX.ending[this.n].forEach(function (l) { len += l.length; }); if (this.t * 0.8 < len) this.t = 9999; else { this.n++; this.t = 0; if (this.n >= TX.ending.length) { this.phase = 1; this.n = 0; } } } }
    else if (this.phase === 1) { if (this.t > 60 * 28 || (this.t > 60 && I.ok)) { this.phase = 2; this.t = 0; if (BM.audio) BM.audio.music('victory'); } }
    else if (this.t > 60 && I.ok) BM.scene.go(S.Title);
  },
  draw: function (ctx) {
    var t = this.t, s = this.G.save, st = TX.stats, i;
    if (this.phase === 0) {
      backdrop(ctx, 8, t * 0.3); dim(ctx, 0.3);
      if (this.n === 0) tankPic(ctx, 192, 91, 0, 0); else if (this.n === 1) { BM.blit(ctx, SPR.gordo, 184, 78); BM.blit(ctx, SPR.lettuce, 174, 82); BM.blit(ctx, SPR.lettuce, 204, 83); }
      else if (this.n === 2) { BM.blit(ctx, SPR.pilot_20, 170, 72); BM.blit(ctx, SPR.lettuce, 184, 78 + ((t >> 4) & 1)); BM.blit(ctx, SPR.gordo, 196, 78); }
      else tankPic(ctx, 137 + (t % 300) * 0.5, 91 - (t % 300) * 0.08, t, 0);
      storyText(ctx, TX.ending[this.n], t);
    } else if (this.phase === 1) {
      var reg = 8 - (Math.floor(t / 210) % 8); backdrop(ctx, reg, t * 1.2); floorStrip(ctx, t * 2.4, 184); tankPic(ctx, 187, 184, t * 2.4, ((t >> 3) & 1) * 0.3);
      BM.drawText(ctx, TX.areas[reg], 8, 8, COL.grey, 1, true); dim(ctx, 0.25);
      for (i = 0; i < TX.credits.length; i++) { var y = 216 - t * 0.35 + i * 16; if (y > -10 && y < 216) BM.drawTextC(ctx, TX.credits[i], 192, y, i === 0 ? COL.yellow : COL.white, i === 0 ? 2 : 1, true); }
    } else {
      backdrop(ctx, 1, t * 0.3); dim(ctx, 0.65); BM.panel(ctx, 72, 18, 240, 180, '#E4E594'); BM.drawTextC(ctx, st.title.toUpperCase(), 192, 26, COL.yellow, 2, true);
      var rows = [[st.time, fmtTime(s.time) + (this.newTime ? '  New best' : '')], [st.best, fmtTime(BM.settings.bestTime)], [st.deaths, s.deaths], [st.gears, s.gears + ' / ' + BM.TOTALS.gear],
        [st.cores, ((s.hpMax - BM.TANK.hp) / 2) + ' / 4'], [st.pilot, ((s.pilotMax - BM.PILOT.hp) / 2) + ' / 3'], [st.percent, BM.percent(s) + '%'], [st.diff, BM.DIFF[BM.settings.diff].name + (BM.settings.hardcore ? ' hardcore' : '')],
        [st.score, s.score + (this.newScore ? '  New best' : '')], [st.hi, BM.settings.bestScore]];
      rows.forEach(function (r, k) { if (t > k * 8) { BM.drawText(ctx, r[0], 88, 50 + k * 13, COL.grey); BM.drawText(ctx, String(r[1]), 190, 50 + k * 13, COL.white); } });
      if (t > 90 && (t & 32)) BM.drawTextC(ctx, st.any, 192, 184, COL.cyan);
    }
  }
};
})();
