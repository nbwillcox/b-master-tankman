/* B-Master TankMan - data.js
   Constants, tuning numbers, enemy/boss/part tables and every line of text.
   Nothing here draws or touches the page, so Node test scripts can load it. */
(function () {
'use strict';
var BM = window.BM = window.BM || {};
BM.VERSION = 1;
BM.W = 384; BM.H = 216; BM.TS = 16; BM.HUD = 14;
BM.ROOM_W = 24; BM.ROOM_H = 14;      // side-view rooms that regions are stitched from
BM.DROOM_W = 24; BM.DROOM_H = 13;    // overhead dungeon rooms (one screen each)

/* ---- tile flags (side view) ---- */
var F = BM.F = { SOLID: 1, ONEWAY: 2, HAZARD: 4, CRACKED: 8, TREAD: 16, WATER: 32, MAGMA: 64, ICE: 128,
  CONVEYOR_L: 256, CONVEYOR_R: 512, HONEY: 1024, LADDER: 2048, DOOR: 4096, GATEWAY: 8192, CHECKPOINT: 16384,
  RELAY: 32768, SOFT: 65536, GRASS: 131072, CRAWL: 262144 };

/* ---- side-view tiles: [name, map character, flags] ---- */
var TDEF = [
  ['EMPTY', '.', 0], ['SOLID', '#', F.SOLID], ['ONEWAY', '=', F.ONEWAY], ['SPIKE', '^', F.HAZARD],
  ['CRACKED', 'c', F.SOLID | F.CRACKED], ['TREAD', 't', F.SOLID | F.TREAD], ['WATER', '~', F.WATER],
  ['MAGMA', 'm', F.MAGMA | F.HAZARD], ['ICE', 'i', F.SOLID | F.ICE], ['CONV_R', '>', F.SOLID | F.CONVEYOR_R],
  ['CONV_L', '<', F.SOLID | F.CONVEYOR_L], ['HONEY', 'h', F.HONEY], ['LADDER', 'H', F.LADDER], ['DOOR', 'D', F.DOOR],
  ['GATEWAY', 'G', F.GATEWAY], ['CHECK', 'K', F.CHECKPOINT], ['RELAY', 'R', F.SOLID | F.RELAY], ['PDOOR', 'P', F.SOLID],
  ['SOFT', 'w', F.SOLID | F.SOFT], ['GRASS', 'v', F.SOLID | F.GRASS], ['CRAWL', 'x', F.CRAWL],
  ['THINICE', 'j', F.SOLID | F.ICE], ['BUD', 'y', 0], ['CRYSTAL', '', F.SOLID], ['CUR_L', 'l', F.WATER],
  ['CUR_R', 'r', F.WATER], ['CUR_U', 'u', F.WATER], ['CUR_D', 'd', F.WATER], ['WIND_L', '(', 0], ['WIND_R', ')', 0],
  ['RELAY_ON', '', F.SOLID], ['BGATE', '', F.SOLID], ['KEYDOOR', 'Z', F.SOLID], ['LEVER', 'L', 0],
  ['LGATE', 'p', F.SOLID], ['BGOPEN', 'b', 0], ['SIGN', '!', 0], ['SENT', 'T', F.SOLID]
];
BM.T = {}; BM.TFLAG = new Uint32Array(64); BM.TCHAR = {}; BM.TNAME = [];
TDEF.forEach(function (d, i) { BM.T[d[0]] = i; BM.TFLAG[i] = d[2]; BM.TNAME[i] = d[0]; if (d[1]) BM.TCHAR[d[1]] = i; });

/* ---- overhead (dungeon) tiles: [name, template character, solid] ---- */
var DDEF = [
  ['FLOOR', '.', 0], ['WALL', '#', 1], ['PIT', 'o', 0], ['SPIKE', '^', 0], ['CRACK', 'c', 1], ['BLOCK', 'b', 1],
  ['CAPG', 'C', 1], ['CAPP', 'Q', 1], ['ICE', 'i', 0], ['CONV_L', '<', 0], ['CONV_R', '>', 0], ['CONV_U', 'A', 0],
  ['CONV_D', 'V', 0], ['HONEY', 'h', 0], ['LAVA', 'm', 0], ['WATER', '~', 0], ['BRIDGE', '=', 0], ['EXIT', 'X', 0],
  ['LOCK', '', 1], ['BDOOR', '', 1], ['SWITCH', 's', 0], ['GATE', 'd', 1], ['LEVER', 'L', 0], ['SIGN', '!', 0],
  ['BOPEN', '', 0], ['SWITCH_ON', '', 0], ['LEVER_ON', '', 0]
];
BM.DT = {}; BM.DSOLID = new Uint8Array(40); BM.DCHAR = {}; BM.DNAME = [];
DDEF.forEach(function (d, i) { BM.DT[d[0]] = i; BM.DSOLID[i] = d[2]; BM.DNAME[i] = d[0]; if (d[1]) BM.DCHAR[d[1]] = i; });

/* ---- tank tuning (pixels per frame at 60 updates a second) ---- */
BM.TANK = { w: 28, h: 16, maxRun: 1.6, acc: 0.11, dec: 0.14, turnDec: 0.22, grav: 0.22, term: 4.2, jump: -4.0,
  jumpCut: 1 / 3, coyote: 5, buffer: 6, airCtl: 0.7, hoverVy: -0.35, hoverCap: 1.8, fuelMax: 100, hoverDrain: 1.2,
  fuelRefill: 1.8, iceAcc: 0.25, iceDec: 0.1, conveyor: 0.6, honeyCap: 0.5, waterGrav: 0.5, waterTerm: 0.5,
  waterCap: 0.85, waterJump: -3.2, sinkTerm: 0.6, sinkCap: 0.4, sinkJump: -1.4, treadSpeed: 1.2, wind: 0.45,
  boltSpeed: 4.5, boltLife: 50, boltMax: 3, fireRate: 9, hp: 8, hpMax: 20, inv: 60, knock: 1.2, knockFrames: 8,
  pressureEvery: 90, grassEvery: 30 };

/* ---- pilot tuning ---- */
BM.PILOT = { sw: 8, sh: 14, walk: 1.0, jump: -3.2, grav: 0.22, term: 4.2, swim: 0.9, ladder: 0.8,
  ow: 8, oh: 8, run: 1.3, hp: 8, hpMax: 14, inv: 45, pistolRange: 90, pistolSpeed: 4.0,
  gunSpeed: 3.5, gunRate: 10, grenadeFuse: 40, grenadeRadius: 28, grenadeDmg: 6, grenadeCool: 12,
  fallFree: 48, fallPer: 48 };

/* gun levels 1..8 (overhead): damage, range in pixels, shots alive at once, pattern, pierce, through walls */
BM.GUN = [null,
  { dmg: 1, range: 70, max: 1, pat: 0, pierce: 0, wall: 0 }, { dmg: 1, range: 110, max: 2, pat: 0, pierce: 0, wall: 0 },
  { dmg: 2, range: 130, max: 2, pat: 0, pierce: 0, wall: 0 }, { dmg: 2, range: 140, max: 2, pat: 1, pierce: 0, wall: 0 },
  { dmg: 3, range: 150, max: 2, pat: 1, pierce: 1, wall: 0 }, { dmg: 3, range: 160, max: 2, pat: 2, pierce: 1, wall: 0 },
  { dmg: 4, range: 170, max: 2, pat: 3, pierce: 0, wall: 0 }, { dmg: 5, range: 190, max: 2, pat: 3, pierce: 1, wall: 1 }];

/* ---- tank parts (bit = 1 << index) ---- */
BM.PARTS = [
  { id: 'cannon', name: 'Main cannon' }, { id: 'breaker', name: 'Breaker shells' }, { id: 'hover', name: 'Hover jets' },
  { id: 'treads', name: 'Wall treads' }, { id: 'dive', name: 'Dive gear' }, { id: 'heat', name: 'Heat plating' },
  { id: 'spark', name: 'Spark coil' }, { id: 'key', name: 'Reactor key' }];
BM.PART = {}; BM.PARTS.forEach(function (p, i) { BM.PART[p.id] = 1 << i; p.bit = 1 << i; });

BM.SUBS = [{ id: 'seeker', name: 'Seeker missiles', cost: 1, dmg: 4 }, { id: 'fan', name: 'Fan missiles', cost: 2, dmg: 3 },
  { id: 'thunder', name: 'Thunder drop', cost: 3, dmg: 8 }];
BM.AMMO_MAX = 30;

/* warn: how much longer than the written figure a boss's wind-ups last, so there is time to see the mark and step out of it */
BM.DIFF = [
  { name: 'Easy', dmg: 0.5, bossHp: 0.75, gunLoss: 0.5, fuel: 1.5, drop: 1.6, inv: 60, warn: 1.6 },
  { name: 'Normal', dmg: 1, bossHp: 1, gunLoss: 1, fuel: 1, drop: 1, inv: 60, warn: 1.3 },
  { name: 'Hard', dmg: 1.5, bossHp: 1.3, gunLoss: 1, fuel: 1, drop: 0.6, inv: 45, warn: 1 }];

/* ---- enemies. view S = side, O = overhead. flags below. ---- */
var EF = BM.EF = { FLY: 1, INVULN: 2, SHIELD: 4, HAZ: 8, PLATFORM: 16, WATER: 32, GREN: 64, LOW: 128, NOHIT: 256 };
BM.ENEMY = {};
function E(id, view, w, h, hp, speed, dmg, score, ai, drop, flags, sprite) {
  BM.ENEMY[id] = { id: id, view: view, w: w, h: h, hp: hp, speed: speed, contactDamage: dmg, score: score, ai: ai,
    dropRate: drop, flags: flags || 0, sprite: sprite || id };
}
/* area 1 */
E('crawler', 'S', 14, 10, 2, 0.5, 1, 10, 'walk', 0.2, 0);
E('puffer', 'S', 14, 14, 3, 0.3, 1, 20, 'puffer', 0.25, EF.FLY);
E('bat', 'S', 12, 10, 1, 1.2, 1, 15, 'bat', 0.15, EF.FLY);
E('thornling', 'O', 14, 14, 4, 0, 1, 25, 'thorn', 0.3, 0);
E('mole', 'O', 12, 12, 3, 0.8, 1, 25, 'mole', 0.3, 0);
/* area 2 */
E('knight', 'S', 14, 20, 5, 0.4, 2, 40, 'knight', 0.3, EF.SHIELD);
E('gargoyle', 'S', 16, 14, 3, 1.7, 2, 30, 'gargoyle', 0.25, EF.FLY);
E('barrel', 'S', 14, 14, 99, 1.1, 2, 0, 'barrel', 0, EF.INVULN | EF.HAZ);
E('squire', 'O', 12, 12, 3, 2.2, 1, 30, 'charge', 0.3, 0);
E('axestatue', 'O', 14, 14, 99, 0, 2, 0, 'oaxe', 0, EF.INVULN | EF.HAZ);
/* area 3 */
E('hopper', 'S', 12, 12, 2, 1, 1, 20, 'hopper', 0.2, EF.FLY);
E('wisp', 'S', 10, 10, 1, 0.7, 2, 20, 'wisp', 0.15, EF.FLY);
E('golem', 'S', 18, 22, 8, 0.25, 2, 60, 'golem', 0.4, 0);
E('imp', 'O', 12, 12, 3, 0.7, 1, 30, 'imp', 0.3, 0);
E('slug', 'O', 14, 12, 5, 0.35, 1, 35, 'slug', 0.3, 0);
/* area 4 */
E('icesprite', 'S', 12, 12, 2, 1, 1, 25, 'icesprite', 0.2, EF.FLY);
E('penguin', 'S', 12, 14, 3, 0.5, 1, 30, 'penguin', 0.25, 0);
E('snowroll', 'S', 14, 12, 4, 0.5, 2, 35, 'snowroll', 0.25, 0);
E('mage', 'O', 12, 14, 4, 0, 1, 40, 'mage', 0.35, 0);
E('iceblock', 'O', 16, 16, 99, 0, 0, 0, 'iceblock', 0, EF.INVULN | EF.HAZ);
/* area 5 */
E('jelly', 'S', 12, 14, 2, 0.4, 1, 20, 'jelly', 0.2, EF.FLY | EF.WATER);
E('piranha', 'S', 14, 10, 1, 0.8, 1, 15, 'piranha', 0.15, EF.FLY | EF.WATER);
E('clam', 'S', 16, 12, 5, 0, 1, 40, 'clam', 0.3, 0);
E('eel', 'S', 22, 8, 4, 0.9, 2, 40, 'eel', 0.25, EF.FLY | EF.WATER);
E('diver', 'O', 12, 12, 4, 0.6, 1, 40, 'diver', 0.3, 0);
/* area 6 */
E('drone', 'S', 14, 10, 3, 0.8, 1, 30, 'drone', 0.2, EF.FLY);
E('welder', 'S', 14, 16, 4, 0.4, 1, 35, 'welder', 0.25, 0);
E('sentry', 'S', 14, 14, 5, 0, 1, 45, 'sentry', 0.3, EF.FLY);
E('spinner', 'O', 14, 14, 6, 1.4, 2, 50, 'spinner', 0.3, EF.GREN);
E('ocrusher', 'O', 30, 30, 99, 0, 2, 0, 'ocrusher', 0, EF.INVULN | EF.HAZ | EF.NOHIT);
/* area 7 */
E('wasp', 'S', 10, 8, 1, 1.5, 1, 15, 'wasp', 0.1, EF.FLY);
E('bee', 'S', 14, 12, 3, 0.6, 1, 30, 'bee', 0.25, EF.FLY);
E('beetle', 'S', 20, 14, 8, 0.35, 2, 60, 'beetle', 0.4, EF.SHIELD);
E('larva', 'O', 10, 10, 2, 0.6, 1, 20, 'larva', 0.15, 0);
E('larvita', 'O', 8, 8, 1, 0.9, 1, 5, 'larvita', 0.05, 0);
E('blob', 'O', 14, 12, 4, 0.3, 1, 30, 'blob', 0.3, 0);
/* area 8 */
E('labturret', 'S', 14, 14, 6, 0, 1, 50, 'labturret', 0.3, EF.FLY);
E('snapper', 'S', 16, 14, 6, 1, 2, 60, 'snapper', 0.35, 0);
E('oturret', 'O', 14, 14, 6, 0, 1, 50, 'oturret', 0.3, 0, 'labturret');
E('pod', 'O', 14, 14, 3, 0, 1, 30, 'pod', 0.2, 0);
/* side-view hazards and helpers */
E('geyser', 'S', 10, 44, 99, 0, 2, 0, 'geyser', 0, EF.INVULN | EF.HAZ | EF.FLY | EF.NOHIT);
E('drip', 'S', 8, 8, 99, 0, 1, 0, 'drip', 0, EF.INVULN | EF.HAZ | EF.FLY | EF.NOHIT);
E('press', 'S', 30, 16, 99, 0, 2, 0, 'press', 0, EF.INVULN | EF.HAZ | EF.FLY | EF.NOHIT);
E('saw', 'S', 14, 14, 99, 0.8, 2, 0, 'saw', 0, EF.INVULN | EF.HAZ | EF.FLY | EF.NOHIT);
E('vent', 'S', 10, 40, 99, 0, 1, 0, 'vent', 0, EF.INVULN | EF.HAZ | EF.FLY | EF.NOHIT);
E('axe', 'S', 12, 12, 99, 0, 2, 0, 'axe', 0, EF.INVULN | EF.HAZ | EF.FLY | EF.NOHIT);
E('mine', 'S', 10, 5, 1, 0, 2, 5, 'mine', 0, EF.HAZ | EF.FLY | EF.LOW);
E('mover', 'S', 32, 6, 99, 0.5, 0, 0, 'mover', 0, EF.INVULN | EF.HAZ | EF.FLY | EF.PLATFORM | EF.NOHIT);
E('moverv', 'S', 32, 6, 99, 0.5, 0, 0, 'moverv', 0, EF.INVULN | EF.HAZ | EF.FLY | EF.PLATFORM | EF.NOHIT, 'mover');
E('sentinel', 'S', 30, 46, 6, 0, 2, 500, 'sentinel', 0, EF.FLY);
/* overhead hazards and helpers */
E('cannon4', 'O', 14, 14, 99, 0, 1, 0, 'cannon4', 0, EF.INVULN | EF.HAZ);
E('wallmachine', 'O', 16, 16, 99, 3, 2, 0, 'wallmachine', 0, EF.INVULN | EF.HAZ);
E('sensor', 'O', 12, 10, 99, 0.8, 1, 0, 'sensor', 0, EF.INVULN | EF.HAZ);
E('sensorbot', 'O', 12, 12, 4, 0.5, 1, 30, 'sensorbot', 0.4, 0);
E('ocrawler', 'O', 12, 12, 2, 0.8, 1, 10, 'chase', 0.3, 0, 'crawler');
E('owasp', 'O', 10, 8, 1, 1.3, 1, 10, 'chase', 0.15, 0, 'wasp');
/* Bloom variants for the Core: same creature, green flesh tint, one more hit point */
Object.keys(BM.ENEMY).forEach(function (k) {
  var d = BM.ENEMY[k], b = {}; if (d.flags & EF.HAZ) return;
  for (var p in d) b[p] = d[p];
  b.id = 'b_' + k; b.hp = d.hp + 1; b.bloom = 1; b.score = d.score + 10; BM.ENEMY[b.id] = b;
});

/* ---- bosses. hp is the brief's figure; hpScale stretches fights to 45-120 s (see BALANCE) ---- */
BM.BOSS = {
  mantis:   { name: 'Grandmother Mantis', hp: 60,  view: 'O', part: 'breaker', score: 1000, w: 40, h: 36, needs: null },
  rustking: { name: 'The Rust King',      hp: 90,  view: 'S', part: 'hover',   score: 1500, w: 40, h: 64, needs: 'breaker' },
  slag:     { name: 'Slag Colossus',      hp: 110, view: 'O', part: 'treads',  score: 2000, w: 48, h: 44, needs: 'hover' },
  wyrm:     { name: 'Glacier Wyrm',       hp: 100, view: 'O', part: 'dive',    score: 2500, w: 22, h: 22, needs: 'treads' },
  leviathan:{ name: 'The Leviathan Eel',  hp: 140, view: 'S', part: 'heat',    score: 3000, w: 72, h: 26, needs: 'dive' },
  gearhead: { name: 'Foreman Gearhead',   hp: 150, view: 'O', part: 'spark',   score: 3500, w: 48, h: 44, needs: 'heat' },
  queen:    { name: 'The Hive Queen',     hp: 170, view: 'O', part: 'key',     score: 4000, w: 56, h: 44, needs: 'treads' },
  heart:    { name: 'The Bloom Heart',    hp: 180, view: 'O', part: null,      score: 4000, w: 40, h: 40, needs: 'key' },
  over1:    { name: 'OVERGROWTH',         hp: 220, view: 'S', part: null,      score: 5000, w: 56, h: 64, needs: 'spark' },
  over2:    { name: 'OVERGROWTH core',    hp: 160, view: 'O', part: null,      score: 5000, w: 40, h: 36, needs: 'spark' }
};
BM.BOSS_ORDER = ['mantis', 'rustking', 'slag', 'wyrm', 'leviathan', 'gearhead', 'queen', 'heart', 'over1', 'over2'];
/* Damage model used by tools/sim_combat.js: gun level a competent player brings, and the share of time shots land. */
BM.BALANCE = { hpScale: { O: 2.5, S: 2 }, uptime: 0.35, shotsPerSec: 4, hitsPerShot: [1, 1.6, 1.6, 1.5],
  gunAt: { mantis: 3, slag: 4, wyrm: 5, gearhead: 6, queen: 6, heart: 7, over2: 6 }, uptimeFor: { wyrm: 0.25 },
  tankDps: { rustking: 2.8, leviathan: 3.2, over1: 4.3 } };
/* seconds a competent player needs for a boss on Normal (overhead: gun level from gunAt; tank fights: tankDps) */
BM.fightSeconds = function (id) {
  var d = BM.BOSS[id], B = BM.BALANCE, hp = Math.round(d.hp * B.hpScale[d.view]);
  if (d.view === 'S') return hp / B.tankDps[id];
  var g = BM.GUN[B.gunAt[id]]; return hp / (g.dmg * B.hitsPerShot[g.pat] * B.shotsPerSec * (B.uptimeFor[id] || B.uptime));
};

/* ---- gates: every obstacle between regions that needs a part. The validator checks these against the maps. ---- */
BM.GATES = [
  { id: 'a1-sentinel-to-a2', region: 1, gate: '12', needs: 'breaker' },
  { id: 'a1-cracked-to-a3', region: 1, gate: '13', needs: 'breaker' },
  { id: 'a1-well-to-a5', region: 1, gate: '15', needs: 'hover' },
  { id: 'a2-back-to-a1', region: 2, gate: '21', needs: null },
  { id: 'a2-hall-to-a4', region: 2, gate: '24', needs: null },
  { id: 'a2-ledge-to-a6', region: 2, gate: '26', needs: 'hover' },
  { id: 'a3-back-to-a1', region: 3, gate: '31', needs: null },
  { id: 'a3-magma-to-a7', region: 3, gate: '37', needs: 'heat' },
  { id: 'a4-back-to-a2', region: 4, gate: '42', needs: null },
  { id: 'a4-flood-to-a5', region: 4, gate: '45', needs: 'dive' },
  { id: 'a4-shaft-to-a8', region: 4, gate: '48', needs: 'treads' },
  { id: 'a5-well-to-a1', region: 5, gate: '51', needs: null },
  { id: 'a5-lock-to-a4', region: 5, gate: '54', needs: null },
  { id: 'a5-furnace-to-a6', region: 5, gate: '56', needs: 'heat' },
  { id: 'a6-ledge-to-a2', region: 6, gate: '62', needs: null },
  { id: 'a6-furnace-to-a5', region: 6, gate: '65', needs: null },
  { id: 'a6-power-to-a7', region: 6, gate: '67', needs: 'spark' },
  { id: 'a7-magma-to-a3', region: 7, gate: '73', needs: null },
  { id: 'a7-power-to-a6', region: 7, gate: '76', needs: null },
  { id: 'a7-reactor-to-a8', region: 7, gate: '78', needs: 'key' },
  { id: 'a8-shaft-to-a4', region: 8, gate: '84', needs: null },
  { id: 'a8-reactor-to-a7', region: 8, gate: '87', needs: null }
];

/* ---- item totals the stats screen expects (the validator counts the maps against these) ---- */
BM.TOTALS = { gear: 100, pcore: 4, pilotcore: 3, sub: 3, chip: 12 };
BM.SCORE = { gear: 50, pcore: 500, pilotcore: 500, sub: 300, chip: 100, cell: 5, area: 2000 };

/* ---- every line of text. Speech boxes: at most 3 lines of 40 characters. ---- */
BM.TEXT = {
  title: 'B-MASTER TANKMAN',
  menu: { newGame: 'New game', cont: 'Continue', options: 'Options', controls: 'Controls', credits: 'Credits', back: 'Back to arcade' },
  backHint: 'Back to arcade: press the ` key',
  pause: ['Resume', 'Map', 'Options', 'Restart from checkpoint', 'Quit to title'],
  paused: 'Paused', ready: 'Ready', noSave: 'Saving unavailable', saved: 'Saved',
  areas: ['', 'Rootworks', 'Rustkeep', 'Emberdeep', 'Frostvault', 'Drownwell', 'Gloomworks', 'The Hive', 'The Core'],
  intro: [
    ['Cal Okafor lives above a repair shop.', 'Everyone calls him TankMan.'],
    ['His tortoise Gordo found a glowing', 'green power cell in the cellar...', 'and ate it.'],
    ['Gordo grew as big as a boulder and', 'shuffled off into the old mines.'],
    ['Behind the cellar wall Cal found his', 'grandfather\'s workshop, a six-wheeled', 'tank called the B-Master, and a note.'],
    ['"If Gordo ever goes under,', 'bring him home."', 'Cal climbed in.']],
  beep: {
    start: ['B-MASTER ONLINE. HELLO, PILOT.', 'TORTOISE TRACKS LEAD DOWN.'],
    breaker: ['BREAKER SHELLS LOADED.', 'CRACKED ROCK WON\'T STOP US NOW.'],
    hover: ['HOVER JETS ONLINE.', 'DON\'T RUN OUT.'],
    treads: ['WALL TREADS FITTED.', 'UP IS A DIRECTION NOW. HOLD UP AT', 'A RIDGED WALL.'],
    dive: ['DIVE GEAR SEALED.', 'WATER IS JUST WET ROAD.'],
    heat: ['HEAT PLATING BOLTED ON.', 'MAGMA IS A WARM PUDDLE.'],
    spark: ['SPARK COIL CHARGED.', 'SHOOT THE DULL BLUE SOCKETS.'],
    key: ['REACTOR KEY ABOARD.', 'THE CORE DOOR IS WAITING.'],
    seeker: ['SEEKER MISSILES UNLOCKED.', 'ONE FOR EVERY TARGET IN VIEW.'],
    fan: ['FAN MISSILES UNLOCKED.', 'AT LAST, SOMETHING THAT SHOOTS DOWN.'],
    thunder: ['THUNDER DROP UNLOCKED.', 'LIGHTNING STRAIGHT BELOW US.'],
    pcore: ['POWER CORE FITTED.', 'TANK POWER UP BY TWO.'],
    pilotcore: ['PILOT CORE FITTED.', 'YOUR OWN POWER UP BY TWO.'],
    pressure: 'PRESSURE', locked: 'LOCKED: NEEDS REACTOR KEY', keyOk: 'REACTOR KEY ACCEPTED',
    needChip: 'LOCKED: NEEDS A KEY CHIP', arena: ['ARENA GATE OPEN.', 'BRING THE TANK.'],
    lever: ['GATE LEVER PULLED.', 'THE TANK CAN FOLLOW NOW.'],
    sentinel: ['OLD SENTINEL. PLAIN SHOTS BOUNCE OFF.', 'WE NEED SOMETHING HEAVIER.'],
    warp: 'CHECKPOINT WARP READY ON THE MAP', hardcoreOut: 'OUT OF LIVES'
  },
  murk: {
    a2: ['MURK: Well, well. Old Okafor\'s toy', 'still rolls. Go home, boy. The', 'tortoise is carrying MY power cell.'],
    a4: ['MURK: My Bloom is growing nicely.', 'Every creature down here works', 'for me now. You are late.'],
    a8: ['MURK: Welcome to the Core. I only', 'need the cell in that tortoise and', 'the Bloom will reach the surface.'],
    over1: ['MURK: Meet OVERGROWTH. Grown, not', 'built. Rather like your problems.'],
    over2: ['MURK: You broke it?! Fine. The core', 'still walks. So do I.'],
    end: ['MURK: Shut it down, then. See if', 'I care. I have... other cells.', '(He does not.)']
  },
  sign: {
    a1s1: 'Hold fire to keep shooting. Up aims the cannon at the sky.',
    a1s2: 'Small doors are for small people. Press up to climb out.',
    a1s3: 'Glowing grass drains tank power. Jump back up fast.',
    a1s4: 'The old well goes up a long way. Too far to jump.',
    a1s5: 'Cracked rock. Something stronger than a bolt would break it.',
    a1s6: 'Past the Sentinel: Rustkeep.',
    a1s7: 'A gun capsule room is close by. Fill up before the big door.',
    a2s1: 'Mines sit too low for the cannon. Walk in and shoot them.',
    a2s2: 'The ledge above is out of reach without something that flies.',
    a2s3: 'Pull the lever inside to open the arena gate.',
    a2s4: 'Knights block shots from the front. Get behind them.',
    a3s1: 'Magma burns through plain plating. Use the stone rafts.',
    a3s2: 'Geysers fire on a rhythm. Count it out.',
    a3s3: 'The far shore needs a long hover.',
    a4s1: 'Ice has no grip. Jump to take control back.',
    a4s2: 'Ridged walls. Treads could bite into those.',
    a4s3: 'Two locks. The tank passes one. The pilot must open the other.',
    a4s4: 'Thin ice cracks under weight. Keep moving.',
    a5s1: 'Without dive gear the tank sinks. The pilot can swim.',
    a5s2: 'Every pool has air above it somewhere. Look for the light.',
    a5s3: 'Fill your gun before the Leviathan gate lever.',
    a6s1: 'Belts carry you. Jump to fight them.',
    a6s2: 'Presses fall on a timer. Wait, then go.',
    a6s3: 'The furnace hall needs heat plating.',
    a7s1: 'Hive wax breaks under any shot. Dig your own way.',
    a7s2: 'Crystal buds grow when sparked.',
    a7s3: 'Honey slows you down. Shoot it away.',
    a8s1: 'Everything you have learned. All of it. Good luck.',
    a8s2: 'Gun capsules ahead. Take every one.',
    a8s3: 'Gordo is close. You can hear him munching.'
  },
  /* {action} is shown as the first key bound to it (BM.keyText) */
  prompt: { door: '{up}: enter door', exit: '{enter}: climb out', mount: '{enter}: board tank', lever: '{up}: pull lever',
    read: '{up}: read', warp: '{enter}: warp here', arenaFoot: 'Bring the tank' },
  banner: 'New part',
  boss: { warn: 'Warning' },
  options: { title: 'Options', diff: 'Difficulty', hardcore: 'Hardcore (3 lives)', music: 'Music volume', sfx: 'Sound volume',
    shake: 'Screen shake', flash: 'Reduce flashing', hints: 'Show hints', autofire: 'Auto-fire', crt: 'Scanlines', controls: 'Controls',
    reset: 'Reset save', back: 'Back', on: 'On', off: 'Off', sure: 'Erase the save? Press again', sure2: 'Really erase? Press once more',
    erased: 'Save erased' },
  controlsTitle: 'Controls', controlsHead: ['Action', 'Keyboard', 'Gamepad'],
  keys: {
    names: { left: 'Move left', right: 'Move right', up: 'Up / aim / doors', down: 'Down', jump: 'Jump / hover', fire: 'Fire', sub: 'Sub-weapon',
      subPrev: 'Previous sub', subNext: 'Next sub', enter: 'Leave/board tank', map: 'Map', pause: 'Pause', mute: 'Mute' },
    stick: 'Stick/D-pad', reset: 'Reset all to defaults', wait: 'Press key', waitPad: 'Press pad', empty: '-',
    hint: '{enter}: change   Esc: back', hintPad: '{enter}: change   {sub}: back',
    hintWait: 'Press a key   Del: clear   Esc: cancel', hintWaitPad: 'Press a gamepad button   Del: clear   Esc: cancel',
    combo: 'Down + fire: sub-weapon   Down + jump: leave tank', fixed: 'Esc always pauses. The ` key opens the arcade menu',
    bad: 'That key cannot be used', last: 'Every action needs at least one key', only: 'That is the only key for ',
    taken: 'Taken from ', swapped: 'Swapped with ', cleared: 'Key cleared', didReset: 'Controls reset to defaults',
    noPad: 'No gamepad found. Press a button on it first', padDir: 'The stick and D-pad cannot be changed',
    lastPad: 'That action needs a button', onlyPad: 'That is the only button for ', clearedPad: 'Button cleared' },
  credits: ['B-Master TankMan', '', 'An original homage to the tank-and-pilot', 'adventures of the late 1980s.', '',
    'Design, code, pixel art and music', 'made for Nic\'s Arcade.', '', 'Pictures drawn for it on this PC, every', 'note played by code. Nothing is copied.', '',
    'Thank you for playing.', '', 'Gordo says: munch.'],
  ending: [
    ['The Bloom core winds down. The green', 'glow fades out of the walls.'],
    ['On a pile of lettuce sits a small,', 'ordinary, very pleased tortoise.'],
    ['Cal holds out one more leaf.', '"Come on, Gordo. Home time."'],
    ['The B-Master rolls up the long ramp', 'toward daylight, one tortoise heavier.']],
  stats: { title: 'Adventure complete', time: 'Time', deaths: 'Deaths', gears: 'Gears', cores: 'Power cores', pilot: 'Pilot cores',
    percent: 'Complete', diff: 'Difficulty', best: 'Best time', score: 'Score', hi: 'Best score', any: 'Press fire' },
  gameover: { title: 'Tank wrecked', cont: 'Continue from checkpoint', quit: 'Quit to title' },
  map: { title: 'Map', hint: 'Left / right: area   Up / down: checkpoint', needs: 'Needs', unknown: 'Unexplored', cleared: 'cleared' },
  err: 'Something went wrong. Press Esc'
};
})();
