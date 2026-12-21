/* B-Master TankMan - sim.js
   The simulation core: save data, tile queries and the physics of the tank and the pilot.
   Nothing here draws or plays sound, so tools/*.js can run it in Node. Game rules are in play.js. */
(function () {
'use strict';
var BM = window.BM = window.BM || {};
var T = BM.T, TF = BM.TFLAG, F = BM.F, K = BM.TANK, PK = BM.PILOT, P = BM.PART;
BM.MODE = { TANK: 0, FOOT: 1, DUNGEON: 2 };
/* events a physics step reports back (bit flags in body.ev) */
var EV = BM.EV = { JUMP: 1, LAND: 2, ATTACH: 4, SPLASH: 8, STEP: 16, BONK: 32, DETACH: 64 };

/* ---------- save data ---------- */
BM.newSave = function () {
  return { version: BM.VERSION, parts: 1, subs: 0, ammo: [0, 0, 0], sub: 0, hpMax: K.hp, pilotMax: PK.hp, gun: 1,
    items: {}, broken: {}, relays: {}, opened: {}, bosses: {}, flags: {}, seen: {}, cps: {}, cp: null,
    chips: 0, gears: 0, score: 0, time: 0, deaths: 0, lives: 3, region: 1, done: 0 };
};
/* ---------- key bindings: up to three keyboard keys per action, named by event.code ----------
   Esc (pause / back), Backspace (back) and the arcade's backquote key are fixed and can never be bound. */
BM.KEY_ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'fire', 'sub', 'subPrev', 'subNext', 'enter', 'map', 'pause', 'mute'];
BM.KEY_SLOTS = 3;
BM.defaultKeys = function () {
  return { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], jump: ['Space', 'KeyK', 'KeyZ'],
    fire: ['KeyJ', 'KeyX'], sub: ['KeyL', 'KeyC'], subPrev: ['KeyQ'], subNext: ['KeyE', 'Tab'], enter: ['Enter', 'NumpadEnter'], map: ['KeyM'], pause: ['KeyP'], mute: ['KeyN'] };
};
/* a key the player may bind: not a fixed key, and not one the browser or Windows acts on */
var KEY_NO = /^(Backquote|Escape|Backspace|Delete|Unidentified|F\d|Meta|OS|Control|Alt|ContextMenu|PrintScreen|Pause|ScrollLock|NumLock|CapsLock|Browser|Launch|Media|Audio|Volume|Power|Sleep|WakeUp|Lang|Convert|NonConvert|Kana|Eject|Help)/;
BM.keyOk = function (c) { return typeof c === 'string' && /^[A-Z][A-Za-z0-9]{0,23}$/.test(c) && !KEY_NO.test(c); };
/* a stored key map is used only if every action has a key and no key is used twice; otherwise the defaults */
BM.sanitizeKeys = function (o) {
  var r = {}, used = Object.create(null), i, j;
  if (!o || typeof o !== 'object' || Array.isArray(o)) return BM.defaultKeys();
  for (i = 0; i < BM.KEY_ACTIONS.length; i++) {
    var a = BM.KEY_ACTIONS[i], src = o[a], list = [];
    if (!Array.isArray(src)) return BM.defaultKeys();
    for (j = 0; j < src.length && j < 12 && list.length < BM.KEY_SLOTS; j++) if (BM.keyOk(src[j]) && !used[src[j]]) { used[src[j]] = 1; list.push(src[j]); }
    if (!list.length) return BM.defaultKeys();
    r[a] = list;
  }
  return r;
};
var KEY_NAMES = { ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', NumpadEnter: 'Num Enter', Escape: 'Esc', ShiftLeft: 'L Shift', ShiftRight: 'R Shift',
  PageUp: 'Page Up', PageDown: 'Page Down', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: '\'', BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlBackslash: '\\',
  Minus: '-', Equal: '=', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEqual: 'Num =' };
BM.keyName = function (c) {
  var m; c = String(c);
  if (KEY_NAMES[c]) return KEY_NAMES[c];
  if ((m = /^Key([A-Z])$/.exec(c)) || (m = /^Digit(\d)$/.exec(c))) return m[1];
  if ((m = /^Numpad(\d)$/.exec(c))) return 'Num ' + m[1];
  return c.substr(0, 9);
};
/* ---------- gamepad buttons: one per action, numbered as in the standard gamepad layout ----------
   Buttons 0-11 can be bound. The stick and D-pad (12-15) always steer. Only the actions in PAD_OPTIONAL may have no button. */
BM.PAD_ACTIONS = ['jump', 'fire', 'sub', 'subPrev', 'subNext', 'enter', 'map', 'pause', 'mute'];
BM.PAD_OPTIONAL = { mute: 1 };
BM.PAD_BUTTONS = 12;
var PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'LS click', 'RS click'];
BM.defaultPad = function () { return { jump: 0, fire: 2, sub: 1, subPrev: 4, subNext: 5, enter: 3, map: 8, pause: 9, mute: -1 }; };
BM.padName = function (n) { return PAD_NAMES[n] || '-'; };
BM.sanitizePad = function (o) {
  var r = {}, used = {}, i;
  if (!o || typeof o !== 'object' || Array.isArray(o)) return BM.defaultPad();
  for (i = 0; i < BM.PAD_ACTIONS.length; i++) {
    var a = BM.PAD_ACTIONS[i], v = o[a];
    if (v === -1 && BM.PAD_OPTIONAL[a]) { r[a] = -1; continue; }
    if (typeof v !== 'number' || v !== Math.floor(v) || v < 0 || v >= BM.PAD_BUTTONS || used[v]) return BM.defaultPad();
    used[v] = 1; r[a] = v;
  }
  return r;
};
/* text with {action} in it, shown with what is bound to that action: '{enter}: board tank'.
   The gamepad button is named while the pad is the device in use, otherwise the first keyboard key. */
var DIR_NAMES = { left: 'Left', right: 'Right', up: 'Up', down: 'Down' };
BM.keyText = function (str) {
  var s = BM.settings || {}, k = s.keys || BM.defaultKeys(), p = s.pad || BM.defaultPad(), pad = !!(BM.input && BM.input.usePad);
  return String(str).replace(/\{(\w+)\}/g, function (all, a) {
    if (pad && p[a] >= 0) return BM.padName(p[a]);
    if (pad && DIR_NAMES[a]) return DIR_NAMES[a];
    return k[a] && k[a].length ? BM.keyName(k[a][0]) : all;
  });
};
BM.newSettings = function () {
  return { version: BM.VERSION, diff: 1, hardcore: 0, music: 0.7, sfx: 0.8, shake: 1, flash: 0, hints: 1, autofire: 1, crt: 0, mute: 0, bestTime: 0, bestScore: 0,
    keys: BM.defaultKeys(), pad: BM.defaultPad() };
};
function num(v, lo, hi, d) { if (typeof v !== 'number' || v !== v) return d; return Math.max(lo, Math.min(hi, v)); }
/* an id or index: must be a whole number inside the range, otherwise the default (never 'the nearest valid one') */
function whole(v, lo, hi, d) { return typeof v === 'number' && v === Math.floor(v) && v >= lo && v <= hi ? v : d; }
var checkCounts = {};
function checkCount(r) { if (checkCounts[r] === undefined) { try { checkCounts[r] = BM.buildRegion(r).checks.length; } catch (e) { checkCounts[r] = 0; } } return checkCounts[r]; }
function dict(o) { var r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (var k in o) if (o[k] && typeof k === 'string' && k.length < 40) r[k] = 1; return r; }
/* older save layouts -> the current one. Version 0 (early builds) kept parts and sub-weapons as name lists. */
BM.migrateSave = function (o) {
  if (!o || typeof o !== 'object') return null;
  var v = +o.version || 0;
  if (v < 1) {
    if (Array.isArray(o.parts)) { var bits = 1; o.parts.forEach(function (n) { if (BM.PART[n]) bits |= BM.PART[n]; }); o.parts = bits; }
    if (Array.isArray(o.subs)) { var sb = 0; o.subs.forEach(function (n) { BM.SUBS.forEach(function (s, i) { if (s.id === n) sb |= 1 << i; }); }); o.subs = sb; }
    if (o.checkpoint && !o.cp) o.cp = o.checkpoint;
    o.version = 1;
  }
  return o;
};
/* never trust what was stored: every field is clamped or rebuilt */
BM.sanitizeSave = function (raw) {
  var o = BM.migrateSave(raw), s = BM.newSave(); if (!o) return s;
  s.parts = (whole(o.parts, 0, 255, 1) | 1) & 255; s.subs = whole(o.subs, 0, 7, 0); s.sub = whole(o.sub, 0, 2, 0);
  if (Array.isArray(o.ammo)) for (var i = 0; i < 3; i++) s.ammo[i] = num(o.ammo[i], 0, BM.AMMO_MAX, 0) | 0;
  s.hpMax = num(o.hpMax, K.hp, K.hp + 8, K.hp) & ~1; s.pilotMax = num(o.pilotMax, PK.hp, PK.hp + 6, PK.hp) & ~1; s.gun = whole(o.gun, 1, 8, 1);
  s.items = dict(o.items); s.broken = dict(o.broken); s.relays = dict(o.relays); s.opened = dict(o.opened); s.bosses = dict(o.bosses); s.flags = dict(o.flags); s.cps = dict(o.cps);
  if (o.seen && typeof o.seen === 'object') for (var r = 1; r <= 8; r++) if (typeof o.seen[r] === 'string') s.seen[r] = o.seen[r].replace(/[^01]/g, '').substr(0, 64);
  s.chips = num(o.chips, 0, 99, 0) | 0; s.gears = num(o.gears, 0, 999, 0) | 0; s.score = num(o.score, 0, 9999999, 0) | 0;
  s.time = num(o.time, 0, 1e9, 0) | 0; s.deaths = num(o.deaths, 0, 99999, 0) | 0; s.lives = num(o.lives, 0, 3, 3) | 0; s.done = o.done ? 1 : 0;
  s.region = whole(o.region, 1, 8, 1); if (!BM.REGIONS[s.region]) s.region = 1;
  if (o.cp && typeof o.cp === 'object') { var cr = whole(o.cp.r, 1, 8, 0), ci = whole(o.cp.i, 0, 99, -1); if (cr && BM.REGIONS[cr] && ci >= 0 && ci < checkCount(cr)) s.cp = { r: cr, i: ci }; else s.region = 1; }
  return s;
};
BM.sanitizeSettings = function (o) {
  var s = BM.newSettings(); if (!o || typeof o !== 'object') return s;
  s.diff = whole(o.diff, 0, 2, 1); s.hardcore = o.hardcore ? 1 : 0; s.music = num(o.music, 0, 1, 0.7); s.sfx = num(o.sfx, 0, 1, 0.8);
  s.shake = o.shake === 0 || o.shake === false ? 0 : 1; s.flash = o.flash ? 1 : 0; s.hints = o.hints === 0 || o.hints === false ? 0 : 1;
  s.autofire = o.autofire === 0 || o.autofire === false ? 0 : 1; s.crt = o.crt ? 1 : 0; s.mute = o.mute ? 1 : 0; s.bestTime = num(o.bestTime, 0, 1e9, 0) | 0; s.bestScore = num(o.bestScore, 0, 9999999, 0) | 0;
  s.keys = BM.sanitizeKeys(o.keys); s.pad = BM.sanitizePad(o.pad);
  return s;
};

/* ---------- tile queries ---------- */
function tileAt(R, tx, ty) { return (tx < 0 || ty < 0 || tx >= R.cols || ty >= R.rows) ? 1 : R.t[ty * R.cols + tx]; }
function fl(v) { return Math.floor(v / 16); }
/* does the box overlap a solid tile? crawl = treat crawl gaps as solid (tank and creatures) */
function boxSolid(R, x, y, w, h, crawl) {
  var x0 = fl(x), x1 = fl(x + w - 0.001), y0 = fl(y), y1 = fl(y + h - 0.001);
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) { var id = tileAt(R, tx, ty); if ((TF[id] & F.SOLID) || (crawl && id === T.CRAWL)) return true; }
  return false;
}
function boxFlags(R, x, y, w, h) { // OR of the flags of every tile the box touches
  var x0 = fl(x), x1 = fl(x + w - 0.001), y0 = fl(y), y1 = fl(y + h - 0.001), f = 0;
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) f |= TF[tileAt(R, tx, ty)];
  return f;
}
BM.tileAt = tileAt; BM.boxSolid = boxSolid; BM.boxFlags = boxFlags;
/* push a box out of solid ground by the shortest whole-pixel move; returns false if nothing within 20 px is free */
function unstick(R, b, crawl) {
  if (!boxSolid(R, b.x, b.y, b.w, b.h, crawl)) return true;
  for (var d = 1; d <= 20; d++) {
    if (!boxSolid(R, b.x, b.y - d, b.w, b.h, crawl)) { b.y -= d; return true; }
    if (!boxSolid(R, b.x - d, b.y, b.w, b.h, crawl)) { b.x -= d; return true; }
    if (!boxSolid(R, b.x + d, b.y, b.w, b.h, crawl)) { b.x += d; return true; }
    if (!boxSolid(R, b.x, b.y + d, b.w, b.h, crawl)) { b.y += d; return true; }
  }
  return false;
}
BM.unstick = unstick;

/* ---------- bodies ---------- */
BM.newTank = function () {
  return { x: 0, y: 0, w: K.w, h: K.h, vx: 0, vy: 0, face: 1, vface: -1, ground: false, onOne: false, coy: 0, jbuf: 0, jumping: false, drop: 0,
    hover: false, fuel: K.fuelMax, att: 0, wall: 0, ceil: false, kb: 0, kbd: 0, inv: 0, hp: K.hp, cool: 0, scool: 0, flash: 0, squash: 0, stepVis: 0,
    hz: 0, ev: 0, safeX: 0, safeY: 0, safeT: 0, anim: 0, ride: null, thunder: 0, water: 0, liquid: 0, stun: 0, gt: 0, px: 0, py: 0 };
};
BM.newPilot = function () {
  return { x: 0, y: 0, w: PK.sw, h: PK.sh, vx: 0, vy: 0, face: 1, dir: 0, ground: false, onOne: false, coy: 0, jbuf: 0, drop: 0, swim: false, ladder: false,
    fallY: 0, kb: 0, kbx: 0, kby: 0, inv: 0, hp: PK.hp, cool: 0, gcool: 0, anim: 0, hz: 0, ev: 0, safeX: 0, safeY: 0, lock: false, moving: false,
    rex: 0, rey: 0, slow: 0, lava: 0, px: 0, py: 0, ride: null };
};

function groundFlags(R, b) { // flags of the tile the body stands on (centre first, then either end)
  var y = fl(b.y + b.h + 1), xs = [b.x + b.w / 2, b.x + 2, b.x + b.w - 2], best = 0;
  for (var i = 0; i < 3; i++) { var f = TF[tileAt(R, fl(xs[i]), y)]; if (f & (F.SOLID | F.ONEWAY)) { if (!best) best = f; if (i === 0) return f; } }
  return best;
}
BM.groundFlags = groundFlags;
function flowAt(R, x, y, out) { // push from currents and wind at a point
  var id = tileAt(R, fl(x), fl(y)); out.x = 0; out.y = 0;
  if (id === T.CUR_L) out.x = -0.7; else if (id === T.CUR_R) out.x = 0.7; else if (id === T.CUR_U) out.y = -0.7; else if (id === T.CUR_D) out.y = 0.7;
  else if (id === T.WIND_L) out.x = -K.wind; else if (id === T.WIND_R) out.x = K.wind;
}
var FLOW = { x: 0, y: 0 };

/* moving platforms: land on any platform creature whose top the body's feet cross this frame */
function landOnMover(G, b, prevBottom) {
  if (!G || !G.en || b.vy < 0) return false;
  for (var i = 0; i < G.en.length; i++) {
    var e = G.en[i]; if (!e.act || !(e.def.flags & BM.EF.PLATFORM)) continue;
    if (b.x + b.w > e.x && b.x < e.x + e.w && prevBottom <= e.y + 3 && b.y + b.h >= e.y) { b.y = e.y - b.h; b.vy = 0; b.ride = e; return true; }
  }
  return false;
}

/* ---------- the tank ---------- */
/* One frame of tank physics. I = { h: held buttons, p: pressed this frame }. G needs R (region), save.parts, fuelMax.
   Sets t.hz (1 spikes, 2 magma, 3 grass, 4 pressure) and t.ev (BM.EV flags) for the game rules to act on. */
BM.tankStep = function (G, t, I) {
  var R = G.R, parts = G.save.parts;
  t.hz = 0; t.ev = 0; t.px = t.x; t.py = t.y; t.anim++;
  if (t.squash > 0) t.squash--; if (t.stepVis > 0) t.stepVis = Math.max(0, t.stepVis - 4); if (t.inv > 0) t.inv--;
  if (t.stun > 0) { t.stun--; t.vx = t.vy = 0; return; }
  if (t.att) { treadStep(G, t, I); tankAfter(G, t); return; }
  var cx = t.x + 14, cy = t.y + 8, cf = TF[tileAt(R, fl(cx), fl(cy))];
  var heat = (parts & P.heat) !== 0, inW = (cf & F.WATER) !== 0, inM = (cf & F.MAGMA) !== 0 && heat;
  var liquid = inW || inM, swimOk = inM || (parts & P.dive) !== 0, sink = liquid && !swimOk;
  if (liquid && !t.liquid) t.ev |= EV.SPLASH;
  t.liquid = liquid ? 1 : 0; t.water = sink ? 1 : 0;
  var gf = t.ground ? groundFlags(R, t) : 0, dir = (I.h.right ? 1 : 0) - (I.h.left ? 1 : 0);
  var maxRun = K.maxRun, acc = K.acc, dec = K.dec, turn = K.turnDec;
  if (!t.ground) { acc *= K.airCtl; dec *= 0.5; }
  if (gf & F.ICE) { acc *= K.iceAcc; dec *= K.iceDec; turn = acc * 1.5; }
  if (t.hover) maxRun = K.hoverCap;
  if (cf & F.HONEY) maxRun *= K.honeyCap;
  if (liquid) maxRun *= sink ? K.sinkCap : K.waterCap;
  if (t.kb > 0) { t.kb--; t.vx = t.kbd * K.knock; }
  else if (dir) { t.face = dir; t.vx += dir * (t.vx * dir < 0 ? turn : acc); }
  else if (t.vx > 0) t.vx = Math.max(0, t.vx - dec); else if (t.vx < 0) t.vx = Math.min(0, t.vx + dec);
  if (t.vx > maxRun) t.vx = Math.max(maxRun, t.vx - 0.25); else if (t.vx < -maxRun) t.vx = Math.min(-maxRun, t.vx + 0.25);
  /* jump, with buffer and coyote time; down + jump drops through a one-way platform */
  if (I.p.jump) t.jbuf = K.buffer; else if (t.jbuf > 0) t.jbuf--;
  if (t.ground) t.coy = K.coyote; else if (t.coy > 0) t.coy--;
  if (t.jbuf > 0 && t.coy > 0 && t.kb <= 0) {
    if (I.h.down && t.onOne) { t.drop = 10; t.ground = false; }
    else { t.vy = sink ? K.sinkJump : liquid ? K.waterJump : K.jump; t.ground = false; t.jumping = true; t.ev |= EV.JUMP; }
    t.jbuf = 0; t.coy = 0;
  }
  if (t.jumping && !I.h.jump && t.vy < 0) { t.vy *= K.jumpCut; t.jumping = false; }
  if (t.vy >= 0) t.jumping = false;
  var g = K.grav, term = K.term, was = t.hover;
  if (liquid) { if (sink) { g *= 0.35; term = K.sinkTerm; } else { g *= K.waterGrav; term *= K.waterTerm; } }
  t.hover = false;
  if ((parts & P.hover) && !t.ground && I.h.jump && (t.vy >= 0 || was) && t.fuel > 0 && !sink && t.coy === 0) {
    t.hover = true; t.fuel = Math.max(0, t.fuel - K.hoverDrain); t.vy += (K.hoverVy - t.vy) * 0.2;
  } else { t.vy += g; if (t.vy > term) t.vy = Math.max(term, t.vy - 0.5); }
  if (t.ground && t.fuel < G.fuelMax) t.fuel = Math.min(G.fuelMax, t.fuel + K.fuelRefill);
  /* sideways */
  flowAt(R, cx, cy, FLOW);
  var ex = FLOW.x, ey = FLOW.y;
  if (t.ground) { if (gf & F.CONVEYOR_R) ex += K.conveyor; else if (gf & F.CONVEYOR_L) ex -= K.conveyor; }
  if (t.ride) { if (t.ride.act) { ex += t.ride.vx; t.y += t.ride.vy; } else t.ride = null; }
  var dx = t.vx + ex; t.wall = 0;
  if (dx) {
    var ox = t.x, sg = dx > 0 ? 1 : -1; t.x += dx;
    if (boxSolid(R, t.x, t.y, 28, 16, 1)) {
      /* wheel climb: a single-tile step is driven up without a jump */
      if (t.ground && (dir === sg || t.kb > 0 || Math.abs(ex) > 0.1) && !boxSolid(R, ox, t.y - 16, 28, 16, 1) && !boxSolid(R, t.x, t.y - 16, 28, 16, 1)) { t.y -= 16; t.stepVis = 16; t.ev |= EV.STEP; }
      else { t.x = sg > 0 ? fl(t.x + 28 - 0.001) * 16 - 28 : (fl(t.x) + 1) * 16; t.wall = sg; if (t.vx * sg > 0) t.vx = 0; }
    }
  }
  /* up and down */
  var prevBottom = t.y + 16, wasGround = t.ground, vyIn = t.vy;
  t.onOne = false; t.ground = false; t.ceil = false;
  t.y += t.vy + ey;
  if (t.vy + ey >= 0) {
    var r = fl(t.y + 16 - 0.001), x0 = fl(t.x), x1 = fl(t.x + 28 - 0.001), hitS = false, hitO = false;
    for (var tx = x0; tx <= x1; tx++) { var id = tileAt(R, tx, r), f = TF[id]; if ((f & F.SOLID) || id === T.CRAWL) hitS = true; else if ((f & F.ONEWAY) && prevBottom <= r * 16 + 0.01 && t.drop <= 0) hitO = true; }
    if (hitS || hitO) { t.y = r * 16 - 16; t.ground = true; t.onOne = !hitS; t.ride = null; if (!wasGround && vyIn > 2.2) { t.squash = 4; t.ev |= EV.LAND; } t.vy = 0; }
    else if (landOnMover(G, t, prevBottom)) { t.ground = true; t.onOne = true; }
    else if (t.ride) t.ride = null;
  } else if (boxSolid(R, t.x, t.y, 28, 16, 1)) { t.y = (fl(t.y) + 1) * 16; t.vy = 0; t.ceil = true; t.ev |= EV.BONK; t.ride = null; }
  if (t.drop > 0) t.drop--;
  /* wall treads: grab a ridged wall or ceiling */
  if ((parts & P.treads) && t.kb <= 0) {
    if (t.wall && (I.h.up || dir === t.wall)) {
      var wx = t.wall > 0 ? fl(t.x + 28 + 1) : fl(t.x - 1);
      if (TF[tileAt(R, wx, fl(t.y + 8))] & F.TREAD) { t.att = t.wall > 0 ? 2 : 1; t.vx = t.vy = 0; t.vface = -1; t.hover = false; t.ground = false; t.ev |= EV.ATTACH; }
    } else if (t.ceil && I.h.up && (TF[tileAt(R, fl(t.x + 14), fl(t.y - 1))] & F.TREAD)) { t.att = 3; t.vx = t.vy = 0; t.hover = false; t.ev |= EV.ATTACH; }
  }
  tankAfter(G, t);
};
/* driving along a ridged wall (att 1 = wall on the left, 2 = on the right) or ceiling (3) */
function treadStep(G, t, I) {
  var R = G.R, sp = K.treadSpeed, d, wx, wt;
  t.hover = false; t.ground = false; t.vx = t.vy = 0; t.coy = 0; t.ride = null; t.liquid = 0; t.water = 0;
  if (I.p.jump) { // let go, with a push away from the surface
    if (t.att === 3) t.vy = 0.5; else { var aw = t.att === 1 ? 1 : -1; t.kb = 6; t.kbd = aw * 1.3; t.vy = -2.8; t.face = aw; }
    t.att = 0; t.ev |= EV.DETACH; return;
  }
  if (t.att === 3) {
    d = (I.h.right ? 1 : 0) - (I.h.left ? 1 : 0);
    if (d) {
      t.face = d; t.x += d * sp;
      if (boxSolid(R, t.x, t.y, 28, 16, 1)) {
        t.x = d > 0 ? fl(t.x + 28 - 0.001) * 16 - 28 : (fl(t.x) + 1) * 16;
        wx = d > 0 ? fl(t.x + 28 + 1) : fl(t.x - 1);
        if (TF[tileAt(R, wx, fl(t.y + 8))] & F.TREAD) { t.att = d > 0 ? 2 : 1; t.vface = 1; return; }
      }
    }
    if (!(TF[tileAt(R, fl(t.x + 14), fl(t.y - 1))] & F.TREAD)) { t.att = 0; t.ev |= EV.DETACH; }
    return;
  }
  var side = t.att === 1 ? -1 : 1;
  d = (I.h.down ? 1 : 0) - (I.h.up ? 1 : 0);
  if (!d && (side < 0 ? I.h.right : I.h.left)) { t.att = 0; t.vx = -side * 0.6; t.face = -side; t.ev |= EV.DETACH; return; }
  if (d) {
    t.vface = d; t.y += d * sp;
    if (boxSolid(R, t.x, t.y, 28, 16, 1)) {
      if (d < 0) { t.y = (fl(t.y) + 1) * 16; if (TF[tileAt(R, fl(t.x + 14), fl(t.y - 1))] & F.TREAD) { t.att = 3; t.face = -side; return; } }
      else { t.y = fl(t.y + 16 - 0.001) * 16 - 16; t.att = 0; t.ground = true; t.face = -side; t.ev |= EV.DETACH; return; }
    }
  }
  wx = side < 0 ? fl(t.x - 1) : fl(t.x + 28 + 1); wt = tileAt(R, wx, fl(t.y + 8));
  if (!(TF[wt] & F.TREAD)) {
    t.att = 0; t.ev |= EV.DETACH;
    if (d < 0 && !(TF[wt] & F.SOLID) && wt !== T.CRAWL) { t.vy = -2.7; t.kb = 11; t.kbd = side * 1.1; t.face = side; } // top of the wall: hop onto the ledge
  }
}
/* shared end of a tank frame: never stay inside rock, then report what the tank is touching */
function tankAfter(G, t) {
  var R = G.R, parts = G.save.parts;
  if (boxSolid(R, t.x, t.y, 28, 16, 1) && !unstick(R, t, 1)) { t.x = t.px; t.y = t.py; t.vx = t.vy = 0; }
  var x0 = fl(t.x + 5), x1 = fl(t.x + 23 - 0.001), y0 = fl(t.y + 3), y1 = fl(t.y + 16 - 0.001), hz = 0;
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
    var id = tileAt(R, tx, ty);
    if (id === T.SPIKE) { if (t.y + 16 > ty * 16 + 9) hz = hz || 1; } // only the lower half of a spike tile bites, so a clean hop clears it
    else if (id === T.MAGMA && !(parts & P.heat)) hz = 2;
  }
  if (!hz && t.ground && (groundFlags(R, t) & F.GRASS)) hz = 3;
  if (!hz && t.water && (TF[tileAt(R, fl(t.x + 14), fl(t.y - 6))] & F.WATER)) hz = 4;
  t.hz = hz;
  if (t.ground && !hz && !t.water && !t.onOne) { var gf = groundFlags(R, t); if ((gf & F.SOLID) && !(gf & (F.ICE | F.CONVEYOR_L | F.CONVEYOR_R)) && ++t.safeT > 10) { t.safeX = t.x; t.safeY = t.y; } } else t.safeT = 0;
}

/* ---------- the pilot, side view ---------- */
/* One frame on foot. Sets p.hz (1 spikes, 2 magma) and p.fell (pixels fallen on landing). */
BM.footStep = function (G, p, I) {
  var R = G.R;
  p.hz = 0; p.ev = 0; p.fell = 0; p.px = p.x; p.py = p.y; p.anim++;
  if (p.inv > 0) p.inv--;
  var cx = p.x + 4, cy = p.y + 7, cid = tileAt(R, fl(cx), fl(cy)), cf = TF[cid], dir = (I.h.right ? 1 : 0) - (I.h.left ? 1 : 0), ud = (I.h.down ? 1 : 0) - (I.h.up ? 1 : 0);
  var inW = (cf & F.WATER) !== 0;
  if (inW && !p.swim) p.ev |= EV.SPLASH;
  p.swim = inW;
  if (dir) p.face = dir;
  p.moving = dir !== 0 || (p.swim && ud !== 0);
  flowAt(R, cx, cy, FLOW);
  if (p.kb > 0) { p.kb--; p.vx = p.kbx; }
  else p.vx = dir * (p.swim ? PK.swim : (cf & F.HONEY) ? PK.walk * 0.5 : PK.walk);
  if (I.p.jump) p.jbuf = 6; else if (p.jbuf > 0) p.jbuf--;
  if (p.swim) {
    p.ladder = false; p.ground = false; p.fallY = p.y;
    p.vy = ud * PK.swim + (ud ? 0 : 0.12);
    var headAir = !(TF[tileAt(R, fl(cx), fl(p.y - 2))] & F.WATER);
    if (p.jbuf > 0 && headAir) { p.vy = PK.jump; p.jbuf = 0; p.ev |= EV.JUMP; } // hop out at the surface
    else if (headAir && p.vy < 0) p.vy = 0;
  } else {
    if ((cf & F.LADDER) && ud && !p.ladder) { p.ladder = true; p.x = fl(cx) * 16 + 4; }
    if (p.ladder && !(cf & F.LADDER)) p.ladder = false;
    if (p.ground || p.ladder) p.coy = 5; else if (p.coy > 0) p.coy--;
    if (p.jbuf > 0 && p.coy > 0) {
      if (I.h.down && p.onOne && !p.ladder) { p.drop = 10; p.ground = false; }
      else { p.vy = PK.jump; p.ground = false; p.ladder = false; p.ev |= EV.JUMP; }
      p.jbuf = 0; p.coy = 0;
    }
    if (p.ladder) { p.vy = ud * PK.ladder; p.vx *= 0.5; p.fallY = p.y; }
    else { if (!I.h.jump && p.vy < -1) p.vy = -1; p.vy += PK.grav; if (p.vy > PK.term) p.vy = PK.term; }
  }
  var dx = p.vx + FLOW.x;
  if (p.ride) { if (p.ride.act) { dx += p.ride.vx; p.y += p.ride.vy; } else p.ride = null; }
  if (dx) { p.x += dx; if (boxSolid(R, p.x, p.y, 8, 14, 0)) p.x = dx > 0 ? fl(p.x + 8 - 0.001) * 16 - 8 : (fl(p.x) + 1) * 16; }
  var prevBottom = p.y + 14, wasGround = p.ground, dy = p.vy + FLOW.y;
  p.ground = false; p.onOne = false;
  p.y += dy;
  if (dy >= 0) {
    var r = fl(p.y + 14 - 0.001), x0 = fl(p.x), x1 = fl(p.x + 8 - 0.001), hitS = false, hitO = false;
    for (var tx = x0; tx <= x1; tx++) { var f = TF[tileAt(R, tx, r)]; if (f & F.SOLID) hitS = true; else if ((f & F.ONEWAY) && prevBottom <= r * 16 + 0.01 && p.drop <= 0 && !p.ladder) hitO = true; }
    if (hitS || hitO) {
      p.y = r * 16 - 14; p.ground = true; p.onOne = !hitS; p.ride = null;
      if (!wasGround && !p.swim) { p.fell = Math.max(0, p.y - p.fallY); p.ev |= EV.LAND; }
      p.vy = 0; p.ladder = false;
    } else if (landOnMover(G, p, prevBottom)) { p.ground = true; p.onOne = true; }
    else if (p.ride) p.ride = null;
  } else if (boxSolid(R, p.x, p.y, 8, 14, 0)) { p.y = (fl(p.y) + 1) * 16; p.vy = 0; }
  if (p.ground || p.ladder || p.swim || p.vy < 0) p.fallY = p.y;
  if (p.drop > 0) p.drop--;
  if (boxSolid(R, p.x, p.y, 8, 14, 0) && !unstick(R, p, 0)) { p.x = p.px; p.y = p.py; }
  var bf = boxFlags(R, p.x + 1, p.y + 2, 6, 12);
  if (bf & F.MAGMA) p.hz = 2; else if (tileAt(R, fl(p.x + 4), fl(p.y + 12)) === T.SPIKE && p.y + 14 > fl(p.y + 12) * 16 + 9) p.hz = 1;
  if (p.ground && !p.hz && !p.onOne && (groundFlags(R, p) & F.SOLID)) { p.safeX = p.x; p.safeY = p.y; }
};

/* ---------- the pilot, overhead ---------- */
function dSolidAt(D, tx, ty) { return tx < 0 || ty < 0 || tx >= D.cols || ty >= D.rows ? 1 : BM.DSOLID[D.t[ty * D.cols + tx]]; }
function dTile(D, x, y) { var tx = fl(x), ty = fl(y); return tx < 0 || ty < 0 || tx >= D.cols || ty >= D.rows ? 1 : D.t[ty * D.cols + tx]; }
function dBox(D, x, y, w, h) {
  var x0 = fl(x), x1 = fl(x + w - 0.001), y0 = fl(y), y1 = fl(y + h - 0.001);
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) if (dSolidAt(D, tx, ty)) return true;
  return false;
}
BM.dTile = dTile; BM.dBox = dBox; BM.dSolidAt = dSolidAt;
/* generic overhead move with wall sliding; returns 1 if x was blocked, 2 if y, 3 both */
BM.dMove = function (D, b, dx, dy) {
  var hit = 0;
  if (dx) { b.x += dx; if (dBox(D, b.x, b.y, b.w, b.h)) { b.x = dx > 0 ? fl(b.x + b.w - 0.001) * 16 - b.w : (fl(b.x) + 1) * 16; hit |= 1; } }
  if (dy) { b.y += dy; if (dBox(D, b.x, b.y, b.w, b.h)) { b.y = dy > 0 ? fl(b.y + b.h - 0.001) * 16 - b.h : (fl(b.y) + 1) * 16; hit |= 2; } }
  return hit;
};
/* One frame on foot in a dungeon. p.dir: 0 down, 1 up, 2 right, 3 left. Sets p.floor to the tile under the feet. */
BM.dungeonStep = function (G, p, I) {
  var D = G.D, DT = BM.DT;
  p.ev = 0; p.px = p.x; p.py = p.y; p.anim++;
  if (p.inv > 0) p.inv--;
  var ix = (I.h.right ? 1 : 0) - (I.h.left ? 1 : 0), iy = (I.h.down ? 1 : 0) - (I.h.up ? 1 : 0);
  var floor = dTile(D, p.x + 4, p.y + 4), sp = PK.run;
  if (floor === DT.HONEY || p.slow > 0) sp *= 0.5; else if (floor === DT.WATER) sp *= 0.7;
  if (p.slow > 0) p.slow--;
  if (ix && iy) { ix *= 0.7071; iy *= 0.7071; }
  p.moving = ix !== 0 || iy !== 0;
  if (!p.lock && p.moving) { // free facing; a held fire button locks it so the pilot can back away while shooting
    if (ix && !iy) p.dir = ix > 0 ? 2 : 3; else if (iy && !ix) p.dir = iy > 0 ? 0 : 1;
    else if (!((p.dir === 2 && ix > 0) || (p.dir === 3 && ix < 0) || (p.dir === 0 && iy > 0) || (p.dir === 1 && iy < 0))) p.dir = ix > 0 ? 2 : 3;
  }
  var tx = ix * sp, ty = iy * sp;
  if (p.kb > 0) { p.kb--; tx = p.kbx; ty = p.kby; }
  if (floor === DT.ICE) { p.vx += (tx - p.vx) * 0.06; p.vy += (ty - p.vy) * 0.06; } else { p.vx = tx; p.vy = ty; }
  var cx = 0, cy = 0;
  if (floor === DT.CONV_L) cx = -0.6; else if (floor === DT.CONV_R) cx = 0.6; else if (floor === DT.CONV_U) cy = -0.6; else if (floor === DT.CONV_D) cy = 0.6;
  p.hit = BM.dMove(D, p, p.vx + cx, p.vy + cy);
  if (dBox(D, p.x, p.y, 8, 8)) { // never stay in a wall: step back, or search outward
    p.x = p.px; p.y = p.py;
    if (dBox(D, p.x, p.y, 8, 8)) for (var d = 1; d <= 24; d++) { if (!dBox(D, p.x, p.y + d, 8, 8)) { p.y += d; break; } if (!dBox(D, p.x, p.y - d, 8, 8)) { p.y -= d; break; } if (!dBox(D, p.x + d, p.y, 8, 8)) { p.x += d; break; } if (!dBox(D, p.x - d, p.y, 8, 8)) { p.x -= d; break; } }
  }
  p.floor = dTile(D, p.x + 4, p.y + 4);
};

/* ---------- camera ---------- */
BM.cameraSide = function (G, b, snap) {
  var c = G.cam, R = G.R, tx = b.x + b.w / 2 + (b.face || 1) * 24 - 192, ty = b.y + b.h / 2 - 118 - (G.tank.hover && G.mode === 0 ? 10 : 0);
  if (snap) { c.x = tx; c.y = ty; }
  else {
    var dx = tx - c.x, dy = ty - c.y;
    if (Math.abs(dx) > 20) c.x += (dx - (dx > 0 ? 20 : -20)) * 0.12;
    if (Math.abs(dy) > 12) c.y += (dy - (dy > 0 ? 12 : -12)) * 0.12;
  }
  var x0 = 0, y0 = 0, x1 = R.cols * 16 - 384, y1 = R.rows * 16 - 216;
  if (G.lockRoom) { x0 = G.lockRoom.x0; x1 = x0; y0 = G.lockRoom.y0; y1 = y0 + 8; }
  c.x = Math.max(x0, Math.min(x1, c.x)); c.y = Math.max(y0, Math.min(y1, c.y));
};
})();
