/* B-Master TankMan - audio.js
   Every sound is synthesised with the Web Audio API: a small instrument set, the sound effects,
   and a tiny tracker for the music. All melodies are original. If audio cannot start the game plays silently. */
(function () {
'use strict';
var BM = window.BM = window.BM || {};
var ctx = null, master, sfxGain, musGain, musFilter, noiseBuf, pulseWave, ok = false, muted = false, volM = 0.7, volS = 0.8;
var hoverOsc = null, hoverGain = null, lastSfx = {};
var NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function init() {
  if (ctx) return;
  try {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = volS; sfxGain.connect(master);
    musFilter = ctx.createBiquadFilter(); musFilter.type = 'lowpass'; musFilter.frequency.value = 18000; musFilter.connect(master);
    musGain = ctx.createGain(); musGain.gain.value = volM; musGain.connect(musFilter);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0), s = 12345; for (var i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
    var re = new Float32Array(24), im = new Float32Array(24); for (i = 1; i < 24; i++) re[i] = 2 * Math.sin(i * Math.PI * 0.25) / (i * Math.PI);
    pulseWave = ctx.createPeriodicWave(re, im);
    ok = true;
  } catch (e) { ctx = null; ok = false; }
}
function resume() { init(); if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } }
function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

/* one enveloped oscillator. f1 = end pitch for a sweep (or 0). */
function tone(type, f0, f1, dur, vol, t0, dest, attack) {
  if (!ok) return;
  var o = ctx.createOscillator(), g = ctx.createGain(), t = t0 || ctx.currentTime;
  if (type === 'pulse') o.setPeriodicWave(pulseWave); else o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (attack || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || sfxGain); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, fc, t0, dest, kind) {
  if (!ok) return;
  var n = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), t = t0 || ctx.currentTime;
  n.buffer = noiseBuf; n.loop = true; f.type = kind || 'lowpass'; f.frequency.setValueAtTime(fc || 4000, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f); f.connect(g); g.connect(dest || sfxGain); n.start(t, (t * 7.3) % 0.9); n.stop(t + dur + 0.02);
}
function arp(type, notes, step, dur, vol, t0) { for (var i = 0; i < notes.length; i++) tone(type, midiHz(notes[i]), 0, dur, vol, t0 + i * step); }

var SFX = {
  shot: function (t) { tone('square', 900, 300, 0.08, 0.16, t); },
  shell: function (t) { tone('square', 520, 120, 0.12, 0.18, t); noise(0.06, 0.12, 3000, t); },
  pistol: function (t) { tone('square', 1200, 600, 0.05, 0.1, t); },
  gun: function (t) { tone('pulse', 1000, 500, 0.06, 0.12, t); },
  impact: function (t) { noise(0.06, 0.14, 2400, t); },
  clink: function (t) { tone('square', 1800, 1500, 0.04, 0.08, t); },
  ehit: function (t) { tone('square', 320, 200, 0.05, 0.14, t); },
  edie: function (t) { noise(0.16, 0.18, 1800, t); tone('square', 420, 80, 0.16, 0.14, t); },
  jump: function (t) { tone('triangle', 200, 420, 0.1, 0.2, t); },
  land: function (t) { noise(0.07, 0.16, 420, t); },
  attach: function (t) { tone('square', 150, 300, 0.05, 0.12, t); tone('square', 200, 400, 0.05, 0.12, t + 0.06); },
  splash: function (t) { noise(0.28, 0.16, 1400, t, null, 'bandpass'); },
  pick: function (t) { tone('square', 880, 0, 0.06, 0.12, t); tone('square', 1320, 0, 0.09, 0.12, t + 0.06); },
  gunup: function (t) { arp('pulse', [76, 81, 85], 0.05, 0.08, 0.12, t); },
  gundown: function (t) { arp('pulse', [70, 64], 0.06, 0.08, 0.1, t); },
  gear: function (t) { tone('square', 1568, 0, 0.04, 0.08, t); tone('square', 2093, 0, 0.07, 0.08, t + 0.04); },
  fanfare: function (t) { arp('pulse', [60, 64, 67, 72, 76, 79], 0.11, 0.2, 0.14, t); arp('triangle', [48, 55, 60], 0.22, 0.4, 0.2, t); tone('pulse', midiHz(84), 0, 0.8, 0.14, t + 0.66); },
  door: function (t) { tone('square', 220, 110, 0.2, 0.12, t); },
  doorclose: function (t) { tone('square', 110, 60, 0.25, 0.14, t); noise(0.12, 0.12, 600, t + 0.2); },
  hatch: function (t) { noise(0.05, 0.1, 3000, t); tone('triangle', 300, 520, 0.12, 0.16, t + 0.03); },
  grenade: function (t) { tone('triangle', 520, 300, 0.1, 0.14, t); },
  boom: function (t) { noise(0.4, 0.26, 900, t); tone('triangle', 130, 40, 0.35, 0.3, t); },
  seeker: function (t) { tone('sawtooth', 300, 900, 0.25, 0.1, t); },
  fan: function (t) { tone('sawtooth', 400, 800, 0.1, 0.09, t); tone('sawtooth', 500, 1000, 0.1, 0.09, t + 0.05); tone('sawtooth', 300, 600, 0.1, 0.09, t + 0.1); },
  thunder: function (t) { noise(0.5, 0.26, 2600, t); tone('square', 90, 50, 0.4, 0.2, t); },
  bossintro: function (t) { tone('sawtooth', 110, 0, 1, 0.14, t); tone('sawtooth', 104, 0, 1, 0.14, t); tone('sawtooth', 220, 55, 1, 0.1, t + 0.1); },
  bosshit: function (t) { tone('triangle', 95, 50, 0.12, 0.3, t); noise(0.05, 0.12, 1500, t); },
  bossdie: function (t) { for (var i = 0; i < 10; i++) { noise(0.3, 0.22, 700 + (i % 3) * 400, t + i * 0.2); tone('triangle', 140 - i * 8, 40, 0.3, 0.24, t + i * 0.2); } },
  hurt: function (t) { tone('square', 400, 100, 0.2, 0.18, t); },
  die: function (t) { tone('square', 600, 60, 0.6, 0.2, t); noise(0.5, 0.2, 800, t + 0.1); },
  lowhp: function (t) { tone('square', 880, 0, 0.05, 0.05, t); },
  move: function (t) { tone('square', 660, 0, 0.03, 0.08, t); },
  select: function (t) { tone('square', 880, 1320, 0.09, 0.1, t); },
  back: function (t) { tone('square', 440, 330, 0.09, 0.1, t); },
  save: function (t) { tone('triangle', 1320, 0, 0.07, 0.14, t); tone('triangle', 1760, 0, 0.12, 0.14, t + 0.07); },
  checkpoint: function (t) { arp('triangle', [76, 81, 88], 0.09, 0.22, 0.2, t); },
  relay: function (t) { tone('square', 300, 1200, 0.2, 0.12, t); tone('square', 1200, 0, 0.2, 0.08, t + 0.2); },
  gateway: function (t) { noise(0.5, 0.14, 1800, t, null, 'bandpass'); tone('sawtooth', 200, 800, 0.5, 0.08, t); },
  pressure: function (t) { tone('square', 220, 0, 0.08, 0.1, t); tone('square', 220, 0, 0.08, 0.1, t + 0.14); },
  crack: function (t) { noise(0.2, 0.2, 1600, t); tone('square', 200, 90, 0.15, 0.12, t); },
  lever: function (t) { tone('square', 500, 0, 0.05, 0.12, t); tone('square', 700, 0, 0.08, 0.12, t + 0.08); },
  stomp: function (t) { noise(0.22, 0.24, 320, t); tone('triangle', 75, 40, 0.22, 0.3, t); },
  warn: function (t) { tone('square', 1000, 0, 0.06, 0.1, t); },
  eshot: function (t) { tone('square', 500, 350, 0.07, 0.07, t); },
  roar: function (t) { tone('sawtooth', 160, 70, 0.5, 0.16, t); noise(0.4, 0.1, 500, t); },
  zap: function (t) { tone('sawtooth', 1400, 200, 0.18, 0.1, t); },
  denied: function (t) { tone('square', 200, 0, 0.08, 0.12, t); tone('square', 150, 0, 0.12, 0.12, t + 0.09); },
  text: function (t) { tone('square', 1500, 0, 0.015, 0.04, t); }
};
function sfx(name) {
  if (!ok || muted) return;
  var f = SFX[name]; if (!f) return;
  var now = ctx.currentTime; if (lastSfx[name] && now - lastSfx[name] < 0.04) return;
  lastSfx[name] = now;
  try { f(now); } catch (e) {}
}
/* hover jets: one looping voice whose pitch rises as the fuel runs down */
function hover(on, frac) {
  if (!ok) return;
  try {
    if (!hoverOsc) {
      hoverOsc = ctx.createOscillator(); hoverOsc.type = 'sawtooth'; hoverGain = ctx.createGain(); hoverGain.gain.value = 0;
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      hoverOsc.connect(f); f.connect(hoverGain); hoverGain.connect(sfxGain); hoverOsc.start();
    }
    hoverGain.gain.setTargetAtTime(on && !muted ? 0.07 : 0, ctx.currentTime, 0.03);
    if (on) hoverOsc.frequency.setTargetAtTime(90 + (1 - frac) * 140, ctx.currentTime, 0.05);
  } catch (e) {}
}

/* ---------- the tracker ---------- */
/* note text: "C4:2 E4:1 -:1" (name, octave, length in 16th steps). "~60:2" is a MIDI number. Drums: k s h t. */
function parseTrack(text) {
  var ev = [], step = 0;
  text.split(/\s+/).forEach(function (tok) {
    if (!tok) return;
    var p = tok.split(':'), n = p[0], len = +p[1] || 1, m = null;
    if (n === '-') m = null;
    else if (n[0] === '~') m = +n.substr(1);
    else if (n.length === 1) m = n; // a drum letter
    else { var acc = n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0; m = NOTE[n[0]] + acc + (parseInt(n.substr(acc ? 2 : 1), 10) + 1) * 12; }
    if (m !== null) ev.push({ s: step, len: len, n: m });
    step += len;
  });
  return { ev: ev, len: step };
}
function chord(tok) { var acc = tok[1] === '#' ? 1 : tok[1] === 'b' ? -1 : 0, minor = tok.indexOf('m') > 0; return { r: NOTE[tok[0]] + acc, t: minor ? 3 : 4 }; }
/* bass line from a chord list: pattern letters r root, f fifth, o octave, t third, - rest; each is an eighth note */
function bass(prog, pat, oct) {
  return prog.split(' ').map(function (ch) {
    var c = chord(ch), base = c.r + (oct || 2) * 12 + 12;
    return pat.split('').map(function (k) { return k === '-' ? '-:2' : '~' + (base + (k === 'f' ? 7 : k === 'o' ? 12 : k === 't' ? c.t : 0)) + ':2'; }).join(' ');
  }).join(' ');
}
/* sixteenth-note arpeggio over a chord list */
function arpLine(prog, oct, order) {
  order = order || [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3];
  return prog.split(' ').map(function (ch) { var c = chord(ch), base = c.r + oct * 12 + 12, set = [0, c.t, 7, 12]; return order.map(function (i) { return '~' + (base + set[i]) + ':1'; }).join(' '); }).join(' ');
}
function rep(s, n) { var a = []; for (var i = 0; i < n; i++) a.push(s); return a.join(' '); }

var P_ROCK = 'k:2 h:2 s:2 h:2 k:1 k:1 h:2 s:2 h:2', P_MARCH = 'k:2 s:1 s:1 k:2 s:2 k:2 s:1 s:1 s:2 s:2', P_SOFT = 'k:4 h:4 s:4 h:4',
  P_FAST = 'k:1 h:1 s:1 h:1 k:1 k:1 s:1 h:1 k:1 h:1 s:1 h:1 k:1 h:1 s:1 s:1', P_MECH = 'k:3 k:3 s:2 h:2 k:2 s:2 h:1 h:1', P_TICK = 'h:2 h:2 k:2 h:2 h:2 h:2 s:2 h:2';
var SONGS = {
  title: { bpm: 132, tracks: [
    ['pulse', 'E5:2 G5:2 C6:4 G5:2 E5:2 G5:4 D5:2 G5:2 B5:4 G5:2 D5:2 G5:4 C5:2 E5:2 A5:4 G5:2 E5:2 C5:4 F5:2 A5:2 C6:3 A5:1 G5:4 -:4 ' +
      'E5:2 G5:2 C6:4 E6:2 D6:2 C6:4 B5:2 D6:2 G6:4 D6:2 B5:2 G5:4 A5:2 C6:2 E6:4 D6:2 C6:2 A5:4 F5:2 A5:2 C6:2 F6:2 G6:6 -:2 ' +
      'A5:3 A5:1 C6:2 A5:2 F5:4 A5:4 B5:3 B5:1 D6:2 B5:2 G5:4 B5:4 G5:2 B5:2 E6:4 D6:2 B5:2 G5:4 A5:2 C6:2 E6:4 C6:4 A5:4 ' +
      'F5:2 A5:2 C6:2 A5:2 F6:4 E6:2 D6:2 D6:2 B5:2 G5:2 B5:2 D6:4 G6:4 C6:4 G5:2 E5:2 C6:4 E6:4 C6:8 -:8'],
    ['tri', bass('C G Am F C G Am F F G Em Am F G C C', 'rrfrrofr')], ['pluck', arpLine('C G Am F C G Am F F G Em Am F G C C', 3, [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2])], ['drum', P_ROCK]] },
  rootworks: { bpm: 104, tracks: [
    ['pulse', 'D4:2 F4:2 A4:2 D5:2 C5:2 A4:2 F4:2 A4:2 D5:4 -:2 C5:2 A4:4 -:4 G4:2 B4:2 D5:2 G5:2 F5:2 D5:2 B4:2 D5:2 G5:4 -:2 F5:2 D5:4 -:4 ' +
      'D4:2 F4:2 A4:2 D5:2 E5:2 F5:2 E5:2 D5:2 A4:6 F4:2 D4:4 -:4 E4:2 G4:2 C5:2 E5:2 D5:2 C5:2 G4:2 E4:2 A4:4 C5:4 E5:4 -:4 ' +
      'F4:2 A4:2 C5:4 F5:2 E5:2 C5:4 A4:2 C5:2 F5:4 E5:2 C5:2 A4:4 G4:2 C5:2 E5:4 G5:2 E5:2 C5:4 E5:2 D5:2 C5:2 G4:2 E4:4 -:4 ' +
      'D4:2 F4:2 A4:2 D5:2 F5:4 E5:4 D5:2 B4:2 G4:2 B4:2 D5:4 G5:4 F5:2 E5:2 D5:2 A4:2 F4:2 A4:2 D5:4 D5:8 -:8'],
    ['tri', bass('Dm Dm G G Dm Dm C Am F F C C Dm G Dm Dm', 'r-rfr-of')], ['drum', 'k:4 h:2 h:2 s:4 h:2 k:2']] },
  rustkeep: { bpm: 112, tracks: [
    ['pulse', 'A4:3 A4:1 A4:2 C5:2 E5:4 C5:4 A4:3 A4:1 C5:2 E5:2 A5:4 E5:4 F4:3 F4:1 A4:2 C5:2 F5:4 C5:4 G4:3 G4:1 B4:2 D5:2 G5:4 D5:4 ' +
      'A5:2 G5:2 E5:2 C5:2 A4:4 C5:4 E5:2 D5:2 C5:2 A4:2 E4:4 A4:4 D5:3 D5:1 F5:2 A5:2 D5:4 F5:4 E5:3 E5:1 G#5:2 B5:2 E5:6 -:2 ' +
      'C5:3 C5:1 E5:2 A5:2 C6:4 A5:4 E5:3 E5:1 A5:2 C6:2 E6:4 C6:4 A5:3 A5:1 C6:2 F5:2 A5:4 F5:4 B5:3 B5:1 D6:2 G5:2 B5:4 G5:4 ' +
      'A5:2 C6:2 E6:2 C6:2 A5:2 E5:2 C5:2 E5:2 A5:2 G5:2 E5:2 D5:2 C5:4 A4:4 D5:2 F5:2 A5:2 F5:2 D5:2 F5:2 A5:4 G#5:4 B5:4 E5:8'],
    ['tri', bass('Am Am F G Am Am Dm E Am Am F G Am Am Dm E', 'r-rrf-rr')], ['drum', P_MARCH]] },
  emberdeep: { bpm: 138, tracks: [
    ['pulse', 'E5:1 E5:1 G5:2 E5:1 E5:1 B5:2 E5:1 E5:1 G5:2 A5:2 G5:2 E5:1 E5:1 G5:2 E5:1 E5:1 B5:2 D6:4 B5:4 F5:1 F5:1 A5:2 F5:1 F5:1 C6:2 F5:1 F5:1 A5:2 G5:2 F5:2 E5:4 G5:4 B5:6 -:2 ' +
      'B5:2 A5:2 G5:2 E5:2 B5:2 A5:2 G5:2 E5:2 D6:2 B5:2 G5:2 D5:2 G5:4 B5:4 C6:2 A5:2 F5:2 C5:2 F5:4 A5:4 B5:2 F#5:2 D#5:2 F#5:2 B5:6 -:2 ' +
      'E6:4 B5:4 G5:4 B5:4 E6:4 D6:4 B5:8 F6:4 C6:4 A5:4 C6:4 E6:2 D6:2 B5:2 G5:2 E5:8 ' +
      'G5:2 B5:2 E6:2 B5:2 G5:2 B5:2 E6:2 B5:2 G5:2 B5:2 D6:2 B5:2 G5:2 B5:2 D6:4 A5:2 C6:2 F6:2 C6:2 A5:2 C6:2 F6:4 F#5:2 B5:2 D#6:4 B5:8'],
    ['saw', bass('Em Em F Em Em G F B Em Em F Em Em G F B', 'rrrorrfo')], ['drum', P_ROCK]] },
  frostvault: { bpm: 84, tracks: [
    ['bell', 'A5:4 C6:4 F6:6 -:2 G5:4 C6:4 E6:6 -:2 F5:4 A5:4 D6:6 -:2 D5:4 F5:4 Bb5:4 A5:4 A5:2 C6:2 F6:4 E6:2 C6:2 A5:4 A5:2 C6:2 E6:4 C6:4 A5:4 Bb5:2 D6:2 F6:4 D6:4 Bb5:4 C6:4 E6:4 G6:6 -:2'],
    ['pluck', arpLine('F C Dm Bb F Am Bb C', 4)], ['tri', bass('F C Dm Bb F Am Bb C', 'r---f---')], ['drum', 'h:4 h:4 k:4 h:4']] },
  drownwell: { bpm: 76, lowpass: 1500, tracks: [
    ['pad', 'F#5:6 A5:2 D6:8 D5:6 F#5:2 B5:8 B4:6 D5:2 G5:8 C#5:4 E5:4 A5:6 -:2 A5:4 F#5:4 D5:4 F#5:4 B5:4 F#5:4 D5:4 F#5:4 G5:4 D5:4 B4:4 D5:4 A5:6 G5:2 E5:8'],
    ['pluck', arpLine('D Bm G A D Bm G A', 3, [0, 2, 3, 2, 1, 2, 3, 2, 0, 2, 3, 2, 1, 2, 3, 2])], ['tri', bass('D Bm G A D Bm G A', 'r-----f-')], ['drum', 'k:8 h:4 h:4']] },
  gloomworks: { bpm: 118, tracks: [
    ['pulse', 'C5:3 Eb5:3 G5:2 -:2 C5:2 Eb5:2 G5:2 C5:3 Eb5:3 Bb5:2 -:2 G5:2 Eb5:2 C5:2 Ab4:3 C5:3 Eb5:2 -:2 Ab5:2 Eb5:2 C5:2 Bb4:3 D5:3 F5:2 -:2 Bb5:2 F5:2 D5:2 ' +
      'G5:2 -:1 G5:2 -:1 Eb5:2 C5:2 Eb5:2 G5:4 G5:2 -:1 G5:2 -:1 Bb5:2 Eb5:2 G5:2 Bb5:4 Ab5:2 -:1 Ab5:2 -:1 Eb5:2 C5:2 Eb5:2 Ab5:4 G5:3 B4:3 D5:2 G5:6 -:2'],
    ['saw', bass('Cm Cm Ab Bb Cm Eb Ab G', 'r-ro-rfr')], ['drum', P_MECH]] },
  hive: { bpm: 126, tracks: [
    ['pad', 'E5:8 F5:8 D5:8 Bb4:8 E5:8 A5:8 G5:8 D5:8 A5:6 G5:2 F5:8 Bb5:6 A5:2 F5:8 E5:4 A5:4 C6:8 Bb5:4 G5:4 D5:8'],
    ['pluck', arpLine('Am Bb Am Gm Am Bb Am Gm', 4, [0, 2, 1, 3, 0, 2, 1, 3, 0, 2, 1, 3, 0, 2, 1, 3])], ['tri', bass('Am Bb Am Gm Am Bb Am Gm', 'r-r-rr-f')], ['drum', P_TICK]] },
  core: { bpm: 144, tracks: [
    ['pulse', 'D5:2 D5:2 F5:2 D5:2 A5:2 D5:2 F5:2 D5:2 D5:2 D5:2 F5:2 D5:2 C6:2 A5:2 F5:2 D5:2 Bb4:2 Bb4:2 D5:2 Bb4:2 F5:2 Bb4:2 D5:2 F5:2 C5:2 C5:2 E5:2 C5:2 G5:2 E5:2 C5:2 E5:2 ' +
      'D6:4 A5:4 F5:4 A5:4 C6:4 A5:4 F5:4 C6:4 D6:4 Bb5:4 G5:4 Bb5:4 C#6:4 A5:4 E5:4 A5:2 C#6:2'],
    ['saw', bass('Dm Dm Bb C Dm F Gm A', 'rrorrrof')], ['drum', P_FAST]] },
  dngA: { bpm: 150, tracks: [
    ['pulse', 'B5:4 -:4 A5:4 -:4 G5:4 -:4 F#5:8 E5:4 -:4 G5:4 -:4 B5:8 D6:8 B5:2 A5:2 G5:2 E5:2 B5:4 E6:4 A5:2 G5:2 F#5:2 D5:2 A5:4 D6:4 G5:2 E5:2 C5:2 E5:2 G5:4 C6:4 F#5:2 B5:2 D#6:4 B5:8'],
    ['pluck', arpLine('Em D C B Em D C B', 3)], ['tri', bass('Em D C B Em D C B', 'r-rr-rfr')], ['drum', P_TICK]] },
  dngB: { bpm: 96, tracks: [
    ['pulse', 'B4:4 D5:4 G5:8 G4:4 B4:4 E5:8 E4:4 G4:4 C5:8 F#4:4 A4:4 D5:6 -:2 D5:2 G5:2 B5:4 A5:4 G5:4 E5:2 G5:2 B5:4 G5:8 C5:2 E5:2 G5:4 E5:8 D5:4 F#5:4 A5:8'],
    ['pluck', arpLine('G Em C D G Em C D', 3, [0, 2, 3, 2, 0, 2, 3, 2, 0, 2, 3, 2, 0, 2, 3, 2])], ['tri', bass('G Em C D G Em C D', 'r---f-r-')], ['drum', P_SOFT]] },
  boss: { bpm: 160, tracks: [
    ['pulse', 'A5:1 A5:1 E5:2 A5:1 A5:1 C6:2 B5:2 A5:2 E5:2 A5:2 A5:1 A5:1 E5:2 A5:1 A5:1 C6:2 E6:4 C6:4 F5:1 F5:1 C5:2 F5:1 F5:1 A5:2 G5:2 F5:2 C5:2 F5:2 G5:1 G5:1 D5:2 G5:1 G5:1 B5:2 D6:4 B5:4 ' +
      'C6:2 B5:2 A5:2 E5:2 C6:2 B5:2 A5:2 E5:2 E6:2 D6:2 C6:2 A5:2 E6:2 D6:2 C6:2 A5:2 F6:2 E6:2 C6:2 A5:2 F5:2 A5:2 C6:2 F6:2 E6:2 B5:2 G#5:2 B5:2 E6:4 G#6:4'],
    ['saw', bass('Am Am F G Am Am F E', 'rrorrofo')], ['drum', P_FAST]] },
  final: { bpm: 168, tracks: [
    ['pulse', 'D5:2 A5:2 D6:2 A5:2 F6:2 D6:2 A5:2 D6:2 D5:2 Bb5:2 D6:2 Bb5:2 F6:2 D6:2 Bb5:2 D6:2 D5:2 G5:2 Bb5:2 G5:2 D6:2 Bb5:2 G5:2 Bb5:2 C#5:2 E5:2 A5:2 E5:2 C#6:2 A5:2 E5:2 A5:2 ' +
      'F6:4 E6:2 D6:2 A5:4 D6:4 F6:4 E6:2 D6:2 Bb5:4 D6:4 G6:4 F6:2 E6:2 C6:4 E6:4 A6:2 G6:2 F6:2 E6:2 C#6:4 A5:4'],
    ['saw', bass('Dm Bb Gm A Dm Bb C A', 'rorfrorf')], ['pluck', arpLine('Dm Bb Gm A Dm Bb C A', 3)], ['drum', P_FAST]] },
  victory: { bpm: 140, once: true, tracks: [['pulse', 'G4:1 C5:1 E5:1 G5:2 E5:1 G5:6 -:1 F5:1 A5:1 C6:1 F6:2 E6:2 G6:8 -:4'], ['tri', 'C3:6 C3:6 F3:4 F3:4 C3:8 -:4'], ['drum', 'k:2 s:2 k:1 k:1 s:2 k:2 s:2 k:2 s:1 s:1 s:1 s:1 k:8']] },
  gameover: { bpm: 90, once: true, tracks: [['pulse', 'E5:3 D5:3 C5:2 B4:3 A4:3 G#4:2 A4:8 -:4'], ['tri', 'A2:8 E2:8 A2:8 -:4']] },
  credits: { bpm: 92, tracks: [
    ['pulse', 'B4:4 D5:4 G5:6 D5:2 A4:4 D5:4 F#5:6 D5:2 G4:4 B4:4 E5:6 B4:2 E4:4 G4:4 C5:8 D5:2 G5:2 B5:4 A5:4 G5:4 D5:2 F#5:2 A5:4 G5:4 F#5:4 E5:2 G5:2 C6:4 B5:4 A5:4 G5:8 -:8'],
    ['pluck', arpLine('G D Em C G D C G', 3)], ['tri', bass('G D Em C G D C G', 'r-f-r-o-')], ['drum', P_SOFT]] }
};
var INST = { pulse: ['pulse', 0.11, 0.9], sq: ['square', 0.09, 0.9], tri: ['triangle', 0.24, 0.95], saw: ['sawtooth', 0.085, 0.8], pluck: ['square', 0.05, 0.35], bell: ['sine', 0.16, 0.6], pad: ['triangle', 0.15, 1] };
var cur = null, memory = {};
function prep(name) {
  var s = SONGS[name]; if (!s || s.ready) return s;
  s.parsed = s.tracks.map(function (t) { var p = parseTrack(t[1]), by = {}; p.ev.forEach(function (e) { (by[e.s] = by[e.s] || []).push(e); }); return { inst: t[0], len: p.len, by: by }; });
  s.len = 0; s.parsed.forEach(function (t) { s.len = Math.max(s.len, t.len); });
  if (!s.once && s.len <= 128) { // short songs get a second pass: the lead moves an octave and a quiet echo follows it, so each loop runs 16 bars
    var L = s.len, lead = s.parsed[0], by2 = {}, echo = { inst: 'pluck', len: L * 2, by: {} }, k;
    for (k in lead.by) { by2[k] = lead.by[k]; by2[+k + L] = lead.by[k].map(function (e) { return { s: e.s + L, len: e.len, n: typeof e.n === 'number' ? e.n + (e.n > 76 ? -12 : 12) : e.n }; }); }
    for (k in lead.by) echo.by[+k + L + 2] = lead.by[k].map(function (e) { return { s: e.s + L + 2, len: Math.max(1, e.len - 1), n: typeof e.n === 'number' ? e.n - 12 : e.n }; });
    lead.by = by2; lead.len = L * 2; s.parsed.push(echo); s.len = L * 2;
  }
  s.ready = true; return s;
}
function playNote(inst, e, t, stepDur, dest) {
  if (inst === 'drum') {
    if (e.n === 'k') tone('sine', 150, 45, 0.12, 0.5, t, dest);
    else if (e.n === 's') { noise(0.1, 0.22, 2600, t, dest, 'highpass'); tone('triangle', 200, 120, 0.06, 0.12, t, dest); }
    else if (e.n === 't') tone('sine', 220, 110, 0.12, 0.3, t, dest);
    else noise(0.03, 0.1, 7000, t, dest, 'highpass');
    return;
  }
  var d = INST[inst] || INST.pulse, dur = Math.max(0.05, e.len * stepDur * d[2]);
  tone(d[0], midiHz(e.n), 0, dur, d[1], t, dest, inst === 'pad' ? 0.05 : 0.006);
  if (inst === 'bell') tone('sine', midiHz(e.n + 12), 0, dur * 0.5, d[1] * 0.4, t, dest);
}
function music(name, opts) {
  opts = opts || {};
  if (cur && cur.name === name) return;
  var prev = cur; cur = null;
  if (prev) { if (opts.remember) memory[prev.name] = prev.step; if (ok) { try { prev.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12); var pg = prev.g; setTimeout(function () { try { pg.disconnect(); } catch (e) {} }, 900); } catch (e) {} } }
  var s = name && prep(name); if (!s) return;
  cur = { name: name, song: s, step: opts.resume && memory[name] ? memory[name] % s.len : 0, next: 0, g: null, done: false };
  if (ok) {
    cur.g = ctx.createGain(); cur.g.gain.setValueAtTime(0.0001, ctx.currentTime); cur.g.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.4); cur.g.connect(musGain);
    cur.next = ctx.currentTime + 0.06;
    try { musFilter.frequency.setTargetAtTime(s.lowpass || 18000, ctx.currentTime, 0.2); } catch (e) {}
  }
}
/* call once a frame: schedules the notes that fall in the next tenth of a second */
function update() {
  if (!ok || !cur || cur.done || muted) return;
  if (!cur.g) { var n = cur.name, st = cur.step; cur = null; music(n); if (cur) cur.step = st; return; }
  var s = cur.song, stepDur = 60 / s.bpm / 4, guard = 0;
  if (cur.next < ctx.currentTime - 0.3) cur.next = ctx.currentTime + 0.03; // the loop was paused: start again from now
  while (cur.next < ctx.currentTime + 0.12 && guard++ < 32) {
    for (var i = 0; i < s.parsed.length; i++) { var tr = s.parsed[i], ev = tr.by[cur.step % tr.len]; if (ev) for (var k = 0; k < ev.length; k++) playNote(tr.inst, ev[k], cur.next, stepDur, cur.g); }
    cur.step++; cur.next += stepDur;
    if (cur.step >= s.len) { if (s.once) { cur.done = true; break; } cur.step = 0; }
  }
}
BM.audio = {
  init: init, resume: resume, sfx: sfx, hover: hover, music: music, update: update, SONGS: SONGS, SFX: SFX, parseTrack: parseTrack,
  prep: prep,
  setVolumes: function (m, s) { volM = m; volS = s; if (ok) { musGain.gain.value = m; sfxGain.gain.value = s; } },
  setMuted: function (b) { muted = !!b; if (ok) master.gain.value = muted ? 0 : 0.5; if (muted) hover(false, 0); },
  isMuted: function () { return muted; }, isOn: function () { return ok; },
  current: function () { return cur ? cur.name : null; }
};
})();
