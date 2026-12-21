/* B-Master TankMan - game.js
   The shell around the simulation: canvas fitting, the fixed-step loop, keyboard and gamepad input,
   saving, and the scene stack. Scenes themselves (title, menus, map, ending) are in ui.js.
   The backquote key is never read here: it belongs to the arcade menu. */
(function () {
'use strict';
var BM = window.BM, W = 384, H = 216, STEP = 1000 / 60;
var scan = null, canvas = null, ctx = null, running = false, rafId = 0, last = 0, acc = 0, errRun = 0, errNote = false, booted = false;
var SAVE_KEY = 'bmaster.save.v1', SET_KEY = 'bmaster.settings.v1';

/* ---------- storage: every access guarded; a broken or hand-edited save can never stop the game ---------- */
var store = BM.store = { ok: true, warned: false, corrupt: false };
function readKey(key) {
  var raw = null;
  try { raw = localStorage.getItem(key); } catch (e) { store.ok = false; return null; }
  if (raw === null || raw === undefined) return null;
  try { var o = JSON.parse(raw); if (!o || typeof o !== 'object') throw new Error('not an object'); return o; }
  catch (e2) { store.corrupt = true; try { localStorage.removeItem(key); } catch (e3) { store.ok = false; } return null; }
}
function writeKey(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); store.ok = true; return true; } catch (e) { store.ok = false; return false; } }
store.loadSave = function () { var o = readKey(SAVE_KEY); return o ? BM.sanitizeSave(o) : null; };
store.writeSave = function (s) { return writeKey(SAVE_KEY, s); };
store.resetSave = function () { try { localStorage.removeItem(SAVE_KEY); return true; } catch (e) { store.ok = false; return false; } };
store.loadSettings = function () { return BM.sanitizeSettings(readKey(SET_KEY)); };
store.writeSettings = function (s) { return writeKey(SET_KEY, s); };
BM.settings = BM.newSettings();
BM.applySettings = function () { var s = BM.settings; if (BM.audio) { BM.audio.setVolumes(s.music, s.sfx); BM.audio.setMuted(!!s.mute); } bindKeys(); };
BM.io.autosave = function (G) { store.writeSave(G.save); };

/* ---------- input ---------- */
/* key code -> action, built from the player's key map in the settings (the controls screen edits it).
   Esc and Backspace are fixed, so there is always a way to pause and to back out of a menu. */
var KEYS = {}, capFn = null;
function bindKeys() {
  var k = BM.settings.keys || BM.defaultKeys(); KEYS = Object.create(null);
  BM.KEY_ACTIONS.forEach(function (a) { (k[a] || []).forEach(function (c) { KEYS[c] = a; }); });
  KEYS.Escape = 'pause'; KEYS.Backspace = 'back';
}
bindKeys();
/* capture(fn): the next key pressed goes to fn(code) and not to the game. capturePad(fn): the same for the next
   gamepad button, fn(number). cancel() stops both. pads(): how many gamepads the browser shows. */
var padCap = null, padWas = [], padHold = [], padN = 0;
BM.bind = { capture: function (fn) { capFn = fn; }, capturePad: function (fn) { padCap = fn; }, cancel: function () { capFn = null; padCap = null; },
  waiting: function () { return !!(capFn || padCap); }, pads: function () { return padN; } };
var BTN = ['left', 'right', 'up', 'down', 'jump', 'fire', 'sub', 'subNext', 'subPrev', 'enter', 'map', 'pause', 'back', 'mute'];
var keyDown = {}, I = BM.input = { h: {}, p: {}, r: {}, any: false, pad: false, usePad: false }, prev = {}, padH = {};
BTN.forEach(function (b) { I.h[b] = false; I.p[b] = false; I.r[b] = false; prev[b] = false; padH[b] = false; });
function resetInput() { keyDown = {}; capFn = null; padCap = null; padHold = []; BTN.forEach(function (b) { I.h[b] = I.p[b] = I.r[b] = false; prev[b] = false; padH[b] = false; }); }
function onKey(e, down) {
  var c = e.code, mod = e.ctrlKey || e.metaKey || e.altKey;
  if (c === 'Backquote') return;                      // the arcade's key: not ours, not even to cancel
  if (!down) { delete keyDown[c]; if (KEYS[c] && e.preventDefault && !mod) e.preventDefault(); return; }   // a release always counts, even for a key just unbound
  if (capFn) {                                        // the controls screen is waiting for a key to bind
    if (mod) return;
    if (e.preventDefault && !/^F\d/.test(c || '')) e.preventDefault();
    if (!e.repeat) { var fn = capFn; capFn = null; fn(c || ''); }
    return;
  }
  if (!KEYS[c]) return;
  if (e.preventDefault && !mod) e.preventDefault();
  if (!e.repeat) keyDown[c] = true; if (BM.audio) BM.audio.resume(); if (!running) start();
}
function pollPad() {
  var pads, i, n, b, raw = [], NB = BM.PAD_BUTTONS, map; for (i = 0; i < BTN.length; i++) padH[BTN[i]] = false; I.pad = false; padN = 0;
  try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { pads = []; }
  for (i = 0; pads && i < pads.length; i++) {
    var g = pads[i]; if (!g || g.connected === false || !g.buttons) continue;
    var ax = g.axes || [], bt = g.buttons, on = function (n) { return !!(bt[n] && (bt[n].pressed || bt[n].value > 0.5)); };
    padN++;
    if (ax[0] < -0.3 || on(14)) padH.left = true; if (ax[0] > 0.3 || on(15)) padH.right = true;
    if (ax[1] < -0.3 || on(12)) padH.up = true; if (ax[1] > 0.3 || on(13)) padH.down = true;
    var chord = on(8) && on(9);                       // Select + Start is the arcade's chord: ignore both
    for (n = 0; n < NB; n++) if (on(n) && !(chord && (n === 8 || n === 9))) raw[n] = true;
  }
  for (n = 0; n < NB; n++) {
    if (!raw[n]) padHold[n] = false;
    else if (padCap && !padWas[n]) { var fn = padCap; padCap = null; padHold[n] = true; fn(n); }   // the controls screen was waiting for a button
    padWas[n] = !!raw[n];
  }
  map = BM.settings.pad || BM.defaultPad();           // which button does what; a button just captured counts for nothing until it is let go
  for (b in map) if (map[b] >= 0 && raw[map[b]] && !padHold[map[b]]) padH[b] = true;
  for (b in padH) if (padH[b]) { I.pad = true; if (BM.audio) BM.audio.resume(); break; }
}
function pollInput() {
  var held = {}, c, i, b, kb = false;
  for (c in keyDown) { held[KEYS[c]] = true; kb = true; }
  pollPad(); I.any = false;
  if (I.pad) I.usePad = true; else if (kb) I.usePad = false;   // the device last touched: prompts name its buttons
  for (i = 0; i < BTN.length; i++) { b = BTN[i]; var h = !!(held[b] || padH[b]); I.p[b] = h && !prev[b]; I.r[b] = !h && prev[b]; I.h[b] = h; prev[b] = h; if (I.p[b]) I.any = true; }
  /* menus: confirm and back, whichever device */
  I.ok = I.p.enter || I.p.jump || I.p.fire; I.cancel = I.p.back || I.p.pause || (I.pad && I.p.sub);
}

/* ---------- scenes ---------- */
var stack = [], fade = null;
BM.scene = {
  top: function () { return stack[stack.length - 1] || null; },
  push: function (s, arg) { stack.push(s); if (s.enter) s.enter(arg); },
  pop: function () { var s = stack.pop(); if (s && s.exit) s.exit(); var t = stack[stack.length - 1]; if (t && t.resume) t.resume(); },
  /* swap the whole stack for one scene, behind a short fade */
  go: function (s, arg) { if (fade) return; fade = { t: 0, half: 12, fn: function () { while (stack.length) { var o = stack.pop(); if (o.exit) o.exit(); } stack.push(s); if (s.enter) s.enter(arg); } }; },
  set: function (s, arg) { while (stack.length) { var o = stack.pop(); if (o.exit) o.exit(); } stack.push(s); if (s.enter) s.enter(arg); },
  depth: function () { return stack.length; }, fading: function () { return !!fade; }
};
function update() {
  pollInput();
  if (I.p.mute) { BM.settings.mute = BM.settings.mute ? 0 : 1; BM.applySettings(); store.writeSettings(BM.settings); }
  if (errNote && I.p.pause) { errNote = false; errRun = 0; fade = null; BM.scene.set(BM.SCENES.Title); return; }
  if (fade) { fade.t++; if (fade.t === fade.half) fade.fn(); if (fade.t >= fade.half * 2) fade = null; }
  else { var s = BM.scene.top(); if (s && s.update) s.update(I); }
  if (BM.audio) BM.audio.update();
}
function render() {
  var i, s;
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, H);
  for (i = stack.length - 1; i > 0; i--) if (!stack[i].overlay) break;   // draw from the last full-screen scene up
  for (; i < stack.length; i++) { s = stack[i]; if (s && s.draw) s.draw(ctx); }
  if (fade) { BM.dither(ctx, BM.fadeLevel(fade.t < fade.half ? fade.t / fade.half : (fade.half * 2 - fade.t) / fade.half)); }
  if (BM.settings.crt) { if (!scan) scan = BM.sheet(BM.makeScanlines()); ctx.drawImage(scan.c, 0, 0); }
  if (!store.ok && !store.warned) { store.warnT = (store.warnT || 0) + 1; BM.drawText(ctx, BM.TEXT.noSave, 4, 206, '#EA9E22', 1, true); if (store.warnT > 300) store.warned = true; }
  if (errNote) { BM.panel(ctx, 52, 96, 280, 22, '#EA9E22'); BM.drawTextC(ctx, BM.TEXT.err, 192, 103, '#FFFEFF'); }
}
/* one bad frame is logged and skipped; two in a row put a note on screen. The loop itself never dies. */
function safe(fn) { try { fn(); return true; } catch (e) { try { console.error('B-Master frame error:', e && e.stack ? e.stack : e); } catch (e2) {} return false; } }
function frame(now) {
  rafId = 0; if (!running) return;
  var dt = now - last; last = now; if (!(dt >= 0)) dt = STEP; if (dt > 250) dt = 250;
  acc += dt; if (acc > 250) acc = 250;
  var ok = true;
  while (acc >= STEP) { acc -= STEP; if (!safe(update)) { ok = false; acc = 0; } }
  if (!safe(render)) ok = false;
  if (ok) errRun = 0; else if (++errRun >= 2) errNote = true;
  rafId = requestAnimationFrame(frame);
}
function start() { if (running || !booted) return; running = true; last = performance.now(); acc = 0; rafId = requestAnimationFrame(frame); }
function stop() {
  if (!running) return; running = false; if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
  resetInput(); if (BM.audio && BM.audio.hover) BM.audio.hover(false, 0);
  var s = BM.scene.top(); if (s && s.onBlur) s.onBlur();
  safe(function () { render(); BM.dither(ctx, 2); BM.drawTextC(ctx, BM.TEXT.paused.toUpperCase(), 192, 100, '#FFFEFF', 2, true); });
}
BM.loop = { start: start, stop: stop, isRunning: function () { return running; }, step: function () { safe(update); safe(render); } };

function fit() {
  if (!canvas || !canvas.style) return;
  var CW = W * BM.S, CH = H * BM.S, w = window.innerWidth || CW, h = window.innerHeight || CH, sc = Math.min(w / CW, h / CH);
  if (sc >= 2) sc = Math.floor(sc); if (!(sc > 0)) sc = 1;   // fills the window; the art is detailed enough to be scaled smoothly
  canvas.style.imageRendering = sc === Math.floor(sc) ? 'pixelated' : 'auto';
  canvas.style.width = Math.round(CW * sc) + 'px'; canvas.style.height = Math.round(CH * sc) + 'px';
}
function boot() {
  if (booted) return;
  canvas = document.getElementById('game'); if (!canvas) return;
  canvas.width = W * BM.S; canvas.height = H * BM.S; var real = canvas.getContext('2d'); if ('imageSmoothingEnabled' in real) real.imageSmoothingEnabled = false;
  ctx = new BM.HiCtx(real);   // the game draws in 384 x 216 units; the canvas is twice that
  BM.settings = store.loadSettings(); BM.applySettings();
  BM.gfxInit();
  window.addEventListener('keydown', function (e) { onKey(e, true); });
  window.addEventListener('keyup', function (e) { onKey(e, false); });
  window.addEventListener('blur', stop);
  window.addEventListener('focus', start);
  window.addEventListener('resize', fit);
  window.addEventListener('pointerdown', function () { if (BM.audio) BM.audio.resume(); if (!running) start(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  if (window.setInterval) window.setInterval(function () { // a gamepad press also wakes a stopped loop (the arcade hides pads while its menu is up)
    if (running || document.hidden) return; var pads; try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return; }
    for (var i = 0; pads && i < pads.length; i++) { var g = pads[i]; if (!g || !g.buttons) continue; for (var k = 0; k < g.buttons.length; k++) if (g.buttons[k] && g.buttons[k].pressed) { start(); return; } }
  }, 400);
  fit(); booted = true;
  BM.scene.set(BM.SCENES.Title);
  start();
}
BM.boot = boot;
if (document.readyState === 'loading' && document.addEventListener) document.addEventListener('DOMContentLoaded', boot); else boot();
})();
