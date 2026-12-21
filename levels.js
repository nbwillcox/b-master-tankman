/* B-Master TankMan - levels.js
   The world as text. Regions are grids of hand-made rooms (24 x 14 tiles) stitched into one map.
   Dungeons are grids of overhead rooms (24 x 13 tiles) built from templates.
   This file: the legend, the shared room library, the dungeon templates, Area 1, and the two builders.
   levels2.js and levels3.js add the other areas. No drawing here, so Node tools can load it.

   SIDE-VIEW LEGEND (one character = one 16 x 16 tile)
   .  empty             #  solid               =  one-way platform    ^  spikes (1 damage, back to safe ground)
   c  cracked block     t  tread surface       ~  water               m  magma
   i  ice               j  thin ice            >  conveyor right      <  conveyor left
   h  honey             H  ladder              w  soft hive wax       v  glowing grass (drains power)
   x  crawl gap (pilot only)                   y  crystal bud (grows when sparked)
   l r u d  water currents                     ( )  wind left / right
   D  dungeon door      G  gateway             K  checkpoint          !  signpost
   R  dormant relay     P  power door          L  lever (pilot)       p  lever gate
   b  boss arena gate   Z  reactor key door    T  the Sentinel        S  start
   1-5  enemies from the region's list         g  gear                o O  small / large power cell
   f F  small / large hover fuel               a  ammo                *  special item (room's items list)
   V  fire geyser   Y  ceiling dripper   X  press   W  saw   A  swinging axe   E  steam vent
   M N  moving platform (sideways / up-down)   I  floor mine          Q  Gordo, far off      B  boss start point

   Room exits always sit in the same places so rooms fit together:
   left / right: rows 8-11 open at the room edge, floor on row 12.
   up: row 0 is  #########===...#########   down: row 12 is  #########...===#########  and row 13 is open at 9-14.
   Platforms climb two rows at a time (the tank jumps 36 px, a little over two tiles). */
(function () {
'use strict';
var BM = window.BM = window.BM || {};
var ROOMS = BM.ROOMS = {}, FULL = '########################';
function room(id, m, meta) { var r = meta || {}; r.m = m; r.id = id; ROOMS[id] = r; }
BM.defRoom = room;
var S4 = [FULL, FULL, FULL, FULL], S6 = [FULL, FULL, FULL, FULL, FULL, FULL];
BM.S4 = S4; BM.S6 = S6; BM.FULLROW = FULL;
/* the chimney used by every room with an "up" exit: rows 0 to 7 */
var CHIM = ['#########===...#########', '########........########', '########....===.########', '########........########',
  '########.===....########', '########........########', '########....===.########', '########........########'];
BM.CHIM = CHIM;
var FLOOR2 = [FULL, FULL], HOLE2 = ['#########...===#########', '#########......#########'];
BM.FLOOR2 = FLOOR2; BM.HOLE2 = HOLE2;

/* ---------- shared library (used by several regions, with that region's own creatures) ---------- */
room('HA', S4.concat(['######............######', '####................####', '###..................###', '##....................##',
  '.......g................', '......===...............', '.................##.....', '....1.....##...####..1..'], FLOOR2));
room('HB', S4.concat(['####................####', '###..................###', '##.........2..........##', '##....................##',
  '........................', '........................', '.......o................', '...1....................',
  '######...###...###..####', '######^^^###^^^###^^####']));
room('HC', S6.concat([FULL, FULL, '........g......g........', '........................', '.......===....===.......', '..1..........3........1.'], FLOOR2));
room('HD', [FULL, '####................####', '###..................###', '##.........2..........##', '##....................##',
  '##......g.....g.......##', '##.....===...===......##', '##....................##', '...===...........===....',
  '........................', '.......===...===........', '..1..................1..'].concat(FLOOR2));
room('TU', CHIM.concat(['.........===............', '........................', '............===.........', '....1...........g.......'], FLOOR2));
room('TD', S4.concat(['######............######', '####................####', '###..................###', '##....................##',
  '........................', '........................', '........................', '....1..............1....'], HOLE2));
room('XX', CHIM.concat(['.........===............', '........................', '............===.........', '..1..................1..'], HOLE2));
room('VS', CHIM.concat(['########.===....########', '########........########', '########....===.########', '########........########'], HOLE2));
room('EL', CHIM.concat(['.........===....########', '................########', '............===.########', '....1...........########'], FLOOR2));
room('DL', S6.concat([FULL, '####............########', '................########', '................########', '................########',
  '.....1..........########'], ['#########...===#########', '#########......#########']));
room('VL', CHIM.concat(['.........===....########', '................########', '............===.########', '................########'], HOLE2));
room('CL', S6.concat([FULL, '#######..........#######', '..................######', '..................######', '...........*......######',
  '......1...........######'], FLOOR2));

/* ---------- AREA 1: ROOTWORKS ----------
   sketch (each box is one room; arrows show the way through)

        [well top ]  [nook d3 ]              [cave  ]->[cracked]->[GATE 3]
         G5  ^hover   ^ cracked               ^
   [START ]->[ well ]->[ hall ]->[bridge]->[cross ]->[thorns]->[SENTINEL]->[GATE 2]
      v         v         v         v         v
   [door d1]->[well bot]->[grass ]->[grass d2]->[BOSS DOOR]

   promises: the Sentinel (Breaker), the cracked wall to Emberdeep (Breaker), the nook door (Breaker),
   the well climb to Drownwell (Hover). Shortcuts: the well bottom joins the start to the grass cave and the boss door. */
room('a1st', S4.concat([FULL, '##################..####', '#....................###', '#.....................##', '#.......................',
  '#.......................', '#.......................', '#.S.K..!................'], HOLE2), { sign: ['a1s1'] });
room('a1d1', CHIM.slice(0, 6).concat(['#####.......===...######', '#####.............######', '#####....===............', '#####...................',
  '#####.......===.........', '#####.D.!...........1...'], FLOOR2), { doors: ['a1d1'], sign: ['a1s2'] });
room('a1w2', ['#########==....#########', '########...f....########', '########........########', '########....2...########', '########.....==.########',
  '########....f...########', '########........########', '########........########', '.........==.............', '...........f............',
  '........................', '.....!..................'].concat(HOLE2), { sign: ['a1s4'] });
room('a1w3', [FULL, '###..........###########', '##.GG........###########', '##.GG.K..........#######', '########........########',
  '########.f......########', '########........########', '########....2...########', '########.==.....########', '########...f....########',
  '########........########', '########........########'].concat(HOLE2), { gate: '15' });
room('a1h1', ['#########===...#########', '########........########', '########....===.########', '####............########', '####.....===....########',
  '####..o.........########', '####=====...===.....####', '####................####', '.........===..........2.', '........................',
  '...##.......===.........', '..###..1........K..##...'].concat(HOLE2));
room('a1n3', S6.concat([FULL, '###......#......########', '###......c......########', '###.D....c..!...########', '###########.....########',
  '########........########'], HOLE2), { doors: ['a1d3'], sign: ['a1s5'] });
room('a1gr', ['#########===...#########', '########........########', '########....===.########', '####............########', '###......===.........###',
  '##....................##', '##..........===...o...##', '##................==..##', '.........===............', '........................',
  '....====....===...===...', '..........1.......g.....', '####vvvvvvvvvvvvvvvv####', FULL], { sign: [] });
room('a1gs', ['#########===...#########', '########........########', '########....===.########', '########........########', '####.....===........####',
  '###..................###', '###.........===......###', '###..................###', '.........===............', '........................',
  '....===.....===....==...', '..!....1.....D..........', '####vvvvvvvv####vvvv####', FULL], { doors: ['a1d2'], sign: ['a1s3'] });
room('a1br', S4.concat([FULL, '####Y######Y#####Y######', '###..................###', '##........3...........##', '........................',
  '........................', '......===.......===.....', '...1..g.......1..g......'], HOLE2));
room('a1x1', CHIM.slice(0, 7).concat(['##....................##', '.........===............', '........................', '............===.........',
  '..K..!..............1...'], HOLE2), { sign: ['a1s7'] });
room('a1cv', S6.concat(['#######.............####', '######................##', '######..................', '######..........2.......',
  '######.....g............', '######..................'], HOLE2));
room('a1pr', S6.concat([FULL, FULL, '...........cc...........', '...........cc...........', '...........cc...........', '......!....cc.......1...'], FLOOR2), { sign: ['a1s5'] });
room('a1g3', S6.concat([FULL, '######..........########', '................########', '.............GG.########', '.............GG.########',
  '..........K..GG.########'], FLOOR2), { gate: '13' });
room('a1bd', CHIM.concat(['.........===....########', '................########', '............===.########', '...K.D..........########'], FLOOR2), { doors: ['a1boss'] });
room('a1h2', S4.concat([FULL, '#####..............#####', '###..................###', '##.........2..........##', '.............#######....',
  '.............#.....#....', '...........==#.g.g.#==..', '..1....^.....x..g..x....'], FLOOR2));
room('a1sn', S6.concat([FULL, '####........############', '............######......', '..............TT........', '..............TT........',
  '.....!..K.....TT.....Q..'], FLOOR2), { sign: ['a1s6'] });
room('a1g2', S6.concat([FULL, FULL, '...............#########', '............GG.#########', '............GG.#########', '............GG.#########'], FLOOR2), { gate: '12' });

BM.REGIONS = [null,
  { name: 'Rootworks', music: 'rootworks', dmusic: 'dngB', enemies: ['crawler', 'bat', 'puffer', 'crawler', 'bat'], drip: 'acid', ammo: 0,
    grid: ['--   a1w3 a1n3 --   a1cv a1pr a1g3 --',
           'a1st a1w2 a1h1 a1br a1x1 a1h2 a1sn a1g2',
           'a1d1 TU   a1gr a1gs a1bd --   --   --'] }
];

/* ---------- overhead dungeon room templates (24 x 13) ----------
   .  floor    #  wall    o  pit    ^  timed floor spikes    c  cracked wall (grenade)    b  breakable block
   C  capsule block (gun)    Q  capsule block (power)    i  ice    < > A V  conveyor floors    h  honey    m  lava
   ~  shallow water    =  bridge    X  exit mat    s  switch    d  gate (opened by the switch)    L  lever    !  sign
   1-5  enemy slots (the room's e list)    $  prize slot (the room's item)    g  gear slot    B  boss start point
   Doorways are cut by the builder wherever two rooms touch: columns 11-12 top and bottom, rows 6-7 left and right. */
var DT = BM.DTPL = {};
var DW = '########################', DE = '#......................#';
BM.DW = DW; BM.DE = DE;
DT.ENT = [DW, DE, '#.##................##.#', '#.#..................#.#', DE, DE, '#..........!...........#', DE, DE, '#.#..................#.#', '#.##................##.#', DE, '###########XX###########'];
DT.ARENA = [DW, DE, '#....1............1....#', '#...##............##...#', '#...##............##...#', '#..........2...........#', '#.......3...$..3.......#',
  '#..........2...........#', '#...##............##...#', '#...##............##...#', '#....1............1....#', DE, DW];
DT.CAPS = [DW, DE, '#..CC..............QC..#', '#..CC......1.......CC..#', DE, DE, '#......2........2......#', DE, DE, '#..CC......1.......CC..#', '#..CQ..............CC..#', DE, DW];
DT.HALLH = [DW, DE, '#.####################.#', '#.####################.#', DE, '#....^^....1....^^.....#', '#..1......^^......1....#', '#....^^....2....^^.....#', DE,
  '#.####################.#', '#.####################.#', DE, DW];
DT.HALLV = [DW, DE, '#.########....########.#', '#.########....########.#', '#.########.1..########.#', '#.########....########.#', '#......2........2......#', DE,
  '#.########....########.#', '#.########..1.########.#', '#.########....########.#', DE, DW];
DT.PITS = [DW, DE, '#..oooooo......oooooo..#', '#..oooooo..1...oooooo..#', '#..oooooo......oooooo..#', DE, '#......oooo==oooo......#', '#......oooo==oooo..2...#', DE,
  '#..oooooo......oooooo..#', '#..oooooo...$..oooooo..#', DE, DW];
DT.BLOCKS = [DW, DE, '#.bbbbbbbb....bbbbbbbb.#', '#.b......b....b......b.#', '#.b..C...b.1..b...Q..b.#', '#.bbbbbbbb....bbbbbbbb.#', DE, DE, '#.bbbbbbbb....bbbbbbbb.#',
  '#.b..$...b.2..b...C..b.#', '#.b......b....b......b.#', '#.bbbbbbbb....bbbbbbbb.#', DW];
DT.CANNON = [DW, DE, DE, '#...1......##......1...#', '#..........##..........#', DE, '#...##.....2......##...#', '#...##............##...#', DE, '#..........##..........#',
  '#...1......##...$..1...#', DE, DW];
DT.VAULT = [DW, DE, DE, '#.......########.......#', '#.......#.g..g.#.......#', '#...1...#..$...#...1...#', '#.......#.g..g.#.......#', '#.......#......#.......#',
  '#.......###cc###.......#', DE, '#..........2...........#', DE, DW];
DT.SWITCH = [DW, DE, '#.....g...$....g.......#', DE, '#######dd###############', DE, '#......1.......2.......#', DE, '#...............^^.....#', '#..............^^s^....#',
  '#...............^^.....#', DE, DW];
DT.BOSS = [DW, DE, DE, DE, DE, '#...........B..........#', DE, DE, DE, DE, DE, DE, DW];
DT.LEVER = [DW, DE, DE, '#....##..........##....#', '#....#............#....#', '#...........L..........#', '#......1........1......#', DE, '#....#............#....#',
  '#....##..........##....#', DE, DE, DW];
DT.SENSOR = [DW, DE, '#.1....................#', DE, '#....####......####....#', '#.2..................2.#', DE, DE, '#....####......####....#', DE, '#....................1.#',
  '#..........$...........#', DW];
DT.GAUNT = [DW, DE, '#..1...2...1...2...1...#', DE, '#....##....##....##....#', DE, '#..3........$.......3..#', DE, '#....##....##....##....#', DE, '#..2...1...2...1...2...#', DE, DW];

/* ---------- dungeons. rooms: x, y on the dungeon's grid, t template, e enemy list, item prize, gears count ---------- */
var D = BM.DUNGEONS = {};
D.a1d1 = { region: 1, kind: 'item', music: 'dngB', farm: 1, rooms: [
  { x: 1, y: 1, t: 'ENT', sign: 'Hold fire to stand your ground. Grenades: sub-weapon key.' },
  { x: 1, y: 0, t: 'ARENA', e: ['thornling', 'mole'], item: 'cell' },
  { x: 0, y: 0, t: 'CAPS', e: ['sensorbot'] },
  { x: 2, y: 0, t: 'VAULT', e: ['mole'], item: 'gear', gears: 4 }] };
D.a1d2 = { region: 1, kind: 'item', music: 'dngA', rooms: [
  { x: 0, y: 1, t: 'ENT' },
  { x: 0, y: 0, t: 'HALLH', e: ['mole', 'thornling'] },
  { x: 1, y: 0, t: 'PITS', e: ['thornling', 'mole'], item: 'gear' },
  { x: 2, y: 0, t: 'CANNON', e: ['thornling', 'mole'], item: 'chip' },
  { x: 2, y: 1, t: 'VAULT', e: ['mole', 'thornling'], item: 'sub0', gears: 2 }] };
D.a1d3 = { region: 1, kind: 'item', music: 'dngA', rooms: [
  { x: 1, y: 1, t: 'ENT' },
  { x: 1, y: 0, t: 'BLOCKS', e: ['mole', 'thornling'], item: 'gear' },
  { x: 0, y: 0, t: 'CANNON', e: ['cannon4', 'mole'], item: 'gear' },
  { x: 2, y: 0, t: 'GAUNT', e: ['thornling', 'mole', 'sensorbot'], item: 'pcore' }] };
D.a1boss = { region: 1, kind: 'boss', music: 'dngA', rooms: [
  { x: 0, y: 2, t: 'ENT', sign: 'Big door ahead. Capsules to the right.' },
  { x: 1, y: 2, t: 'CAPS', e: ['sensorbot'] },
  { x: 0, y: 1, t: 'ARENA', e: ['thornling', 'mole'], item: 'cell' },
  { x: 1, y: 1, t: 'GAUNT', e: ['mole', 'thornling', 'mole'], item: 'chip' },
  { x: 0, y: 0, t: 'BOSS', boss: 'mantis', lock: 'S' }] };

/* ---------- builders ---------- */
function mirrorRow(s) {
  var o = '', sw = { '<': '>', '>': '<', 'l': 'r', 'r': 'l', '(': ')', ')': '(' };
  for (var i = s.length - 1; i >= 0; i--) o += sw[s[i]] || s[i];
  return o;
}
var HAZ = { V: 'geyser', Y: 'drip', X: 'press', W: 'saw', A: 'axe', E: 'vent', M: 'mover', N: 'moverv', I: 'mine' };
var PICK = { g: 'gear', o: 'cell', O: 'cellL', f: 'fuel', F: 'fuelL', a: 'ammo' };
BM.PERSIST = { gear: 1, pcore: 1, pilotcore: 1, chip: 1, sub0: 1, sub1: 1, sub2: 1 };

/* Region number -> the stitched map with everything found in it. Throws on a malformed room. */
BM.buildRegion = function (n) {
  var def = BM.REGIONS[n], T = BM.T, TF = BM.TFLAG, F = BM.F;
  var grid = def.grid.map(function (r) { return r.trim().split(/\s+/); }), gh = grid.length, gw = grid[0].length, cols = gw * 24, rows = gh * 14;
  var R = { id: n, def: def, cols: cols, rows: rows, gw: gw, gh: gh, t: new Uint8Array(cols * rows), t0: null, mask: new Uint8Array(cols * rows),
    spawns: [], doors: [], gates: [], checks: [], signs: [], relays: [], levers: [], arenas: [], rooms: [], start: null, sentinel: [], gordo: null, marks: [] };
  for (var gy = 0; gy < gh; gy++) for (var gx = 0; gx < gw; gx++) {
    var tok = grid[gy][gx], mir = tok.indexOf('~') > 0, flood = tok.indexOf('%') > 0, id = tok.replace(/[~%]/g, ''), rd = id === '--' ? null : ROOMS[id]; // ~ mirrored, % flooded
    if (!rd && id !== '--') throw new Error('region ' + n + ': unknown room ' + id);
    if (gx >= gw || grid[gy].length !== gw) throw new Error('region ' + n + ': grid row ' + gy + ' has the wrong number of rooms');
    var rm = { id: id, gx: gx, gy: gy, def: rd || {}, idx: gy * gw + gx, solid: !rd, dark: rd && rd.dark ? 1 : 0 };
    R.rooms.push(rm);
    if (!rd) { for (var yy = 0; yy < 14; yy++) for (var xx = 0; xx < 24; xx++) R.t[(gy * 14 + yy) * cols + gx * 24 + xx] = T.SOLID; continue; }
    if (rd.m.length !== 14) throw new Error('room ' + id + ' has ' + rd.m.length + ' rows');
    var cnt = { door: 0, item: 0, sign: 0 }, gate = null, relay = null, pd = [], lev = null, lg = [], arena = null;
    for (var y = 0; y < 14; y++) {
      var row = mir ? mirrorRow(rd.m[y]) : rd.m[y];
      if (flood) row = row.replace(/\./g, '~');
      if (row.length !== 24) throw new Error('room ' + id + ' row ' + y + ' is ' + row.length + ' wide');
      for (var x = 0; x < 24; x++) {
        var ch = row[x], tx = gx * 24 + x, ty = gy * 14 + y, i = ty * cols + tx, px = tx * 16 + 8, py = ty * 16 + 16, tid = BM.TCHAR[ch];
        if (tid !== undefined) {
          R.t[i] = tid;
          if (ch === 'D') R.doors.push({ tx: tx, ty: ty, x: px, y: py, id: (rd.doors || [])[cnt.door++], room: rm.idx });
          else if (ch === 'G') { if (!gate) { gate = { id: rd.gate, tiles: [], tx0: tx, ty0: ty, tx1: tx, ty1: ty, room: rm.idx }; R.gates.push(gate); } gate.tiles.push(i); gate.tx0 = Math.min(gate.tx0, tx); gate.tx1 = Math.max(gate.tx1, tx); gate.ty1 = Math.max(gate.ty1, ty); }
          else if (ch === 'K') R.checks.push({ tx: tx, ty: ty, x: px, y: py, idx: R.checks.length, room: rm.idx });
          else if (ch === '!') R.signs.push({ tx: tx, ty: ty, x: px, y: py, text: (rd.sign || [])[cnt.sign++] });
          else if (ch === 'R') { relay = { tx: tx, ty: ty, i: i, doors: pd, room: rm.idx }; R.relays.push(relay); }
          else if (ch === 'P') pd.push(i);
          else if (ch === 'L') { lev = { tx: tx, ty: ty, x: px, y: py, i: i, gates: lg, room: rm.idx }; R.levers.push(lev); }
          else if (ch === 'p') lg.push(i);
          else if (ch === 'b') { if (!arena) { arena = { boss: rd.arena, gates: [], room: rm.idx, x0: gx * 384, y0: gy * 224, bx: 0, by: 0 }; R.arenas.push(arena); } arena.gates.push(i); }
          else if (ch === 'T') R.sentinel.push(i);
          continue;
        }
        R.marks.push(i);
        if (ch >= '1' && ch <= '5') { var en = (rd.e || def.enemies)[+ch - 1]; if (!en) throw new Error('room ' + id + ': no enemy for marker ' + ch); R.spawns.push({ k: 'e', type: en, x: px, y: py, i: i, st: 0, room: rm.idx }); }
        else if (HAZ[ch]) R.spawns.push({ k: 'e', type: HAZ[ch], x: px, y: py, i: i, st: 0, room: rm.idx, haz: 1 });
        else if (PICK[ch]) R.spawns.push({ k: 'p', type: PICK[ch] === 'ammo' ? 'ammo' + (def.ammo || 0) : PICK[ch], x: px, y: py - 8, i: i, key: n + ':' + i, room: rm.idx });
        else if (ch === '*') { var it = (rd.items || [])[cnt.item++]; if (!it) throw new Error('room ' + id + ': no item for *'); R.spawns.push({ k: 'p', type: it, x: px, y: py - 8, i: i, key: n + ':' + i, room: rm.idx }); }
        else if (ch === 'S') R.start = { x: px, y: py };
        else if (ch === 'Q') R.gordo = { x: px, y: py };
        else if (ch === 'B') { if (!arena) { arena = { boss: rd.arena, gates: [], room: rm.idx, x0: gx * 384, y0: gy * 224, bx: 0, by: 0 }; R.arenas.push(arena); } arena.bx = px; arena.by = py; }
        else throw new Error('room ' + id + ': unknown character "' + ch + '" at ' + x + ',' + y);
      }
    }
    if (gate) { gate.x = (gate.tx0 + gate.tx1 + 1) * 8; gate.y = (gate.ty1 + 1) * 16; }
  }
  /* a marker that sits in water keeps the water under it */
  for (var pass = 0; pass < 3; pass++) R.marks.forEach(function (k) {
    var l = TF[R.t[k - 1]] & F.WATER, r = TF[R.t[k + 1]] & F.WATER, u = k >= cols ? TF[R.t[k - cols]] & F.WATER : 0;
    if (R.t[k] !== T.EMPTY) return;
    if ((l && r) || (u && (l || r))) R.t[k] = T.WATER;
    else if (R.t[k - 1] === T.MAGMA && R.t[k + 1] === T.MAGMA) R.t[k] = T.MAGMA; // lava hoppers wait in the magma
  });
  R.t0 = new Uint8Array(R.t); R.deep = new Uint8Array(R.t.length);
  for (var k2 = 0; k2 < R.t.length; k2++) { BM.fixMask(R, k2 % cols, (k2 / cols) | 0); R.deep[k2] = BM.depthAt(R, k2 % cols, (k2 / cols) | 0); }
  return R;
};
/* edge mask for one tile: bit 0 up, 1 right, 2 down, 3 left; set when that neighbour is a solid block */
BM.fixMask = function (R, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= R.cols || ty >= R.rows) return;
  var S = BM.F.SOLID, TF = BM.TFLAG, t = R.t, c = R.cols;
  function s(x, y) { return x < 0 || y < 0 || x >= R.cols || y >= R.rows || (TF[t[y * c + x]] & S) ? 1 : 0; }
  R.mask[ty * c + tx] = s(tx, ty - 1) | (s(tx + 1, ty) << 1) | (s(tx, ty + 1) << 2) | (s(tx - 1, ty) << 3);
};
/* 0 = touches open space (drawn bright, with edges), 1 = one tile in, 2 = deep rock (drawn dark) */
BM.depthAt = function (R, tx, ty) {
  var S = BM.F.SOLID, TF = BM.TFLAG, c = R.cols, x, y, d = 2;
  for (y = ty - 2; y <= ty + 2; y++) for (x = tx - 2; x <= tx + 2; x++) {
    if (x < 0 || y < 0 || x >= c || y >= R.rows || (TF[R.t[y * c + x]] & S)) continue;
    if (Math.abs(x - tx) < 2 && Math.abs(y - ty) < 2) return 0; d = 1;
  }
  return d;
};
BM.setTile = function (R, tx, ty, id) {
  if (tx < 0 || ty < 0 || tx >= R.cols || ty >= R.rows) return;
  R.t[ty * R.cols + tx] = id;
  if (R.deep) for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var x = tx + dx, y = ty + dy; if (x >= 0 && y >= 0 && x < R.cols && y < R.rows) R.deep[y * R.cols + x] = BM.depthAt(R, x, y); }
  BM.fixMask(R, tx, ty); BM.fixMask(R, tx - 1, ty); BM.fixMask(R, tx + 1, ty); BM.fixMask(R, tx, ty - 1); BM.fixMask(R, tx, ty + 1);
};

/* Dungeon id -> one tile grid holding all its rooms, plus each room's spawn list. */
BM.buildDungeon = function (id) {
  var def = BM.DUNGEONS[id]; if (!def) throw new Error('unknown dungeon ' + id);
  var DTT = BM.DT, W = 0, H = 0, i;
  def.rooms.forEach(function (r) { W = Math.max(W, r.x + 1); H = Math.max(H, r.y + 1); });
  var cols = W * 24, rows = H * 13, Dn = { id: id, def: def, gw: W, gh: H, cols: cols, rows: rows, t: new Uint8Array(cols * rows), rooms: [], grid: new Int8Array(W * H).fill(-1), exit: null, boss: null };
  Dn.t.fill(DTT.WALL);
  def.rooms.forEach(function (r, ri) {
    var tpl = DT[r.t]; if (!tpl) throw new Error('dungeon ' + id + ': unknown template ' + r.t);
    if (tpl.length !== 13) throw new Error('template ' + r.t + ' has ' + tpl.length + ' rows');
    if (Dn.grid[r.y * W + r.x] >= 0) throw new Error('dungeon ' + id + ': two rooms at ' + r.x + ',' + r.y);
    Dn.grid[r.y * W + r.x] = ri;
    var rm = { idx: ri, x: r.x, y: r.y, def: r, spawns: [], ox: r.x * 384, oy: r.y * 208, gearSlots: 0 }, gearN = 0;
    Dn.rooms.push(rm);
    for (var y = 0; y < 13; y++) {
      var row = tpl[y]; if (row.length !== 24) throw new Error('template ' + r.t + ' row ' + y + ' is ' + row.length + ' wide');
      for (var x = 0; x < 24; x++) {
        var ch = row[x], tx = r.x * 24 + x, ty = r.y * 13 + y, k = ty * cols + tx, px = tx * 16 + 8, py = ty * 16 + 8, tid = BM.DCHAR[ch];
        if (tid !== undefined) {
          if (ch === '!' && !r.sign) tid = DTT.FLOOR;
          if (ch === 'L' && !r.lever) tid = DTT.FLOOR;
          Dn.t[k] = tid;
          if (ch === 'X' && !Dn.exit) Dn.exit = { x: px + 8, y: py - 22, tx: tx, ty: ty, room: ri };
          if (ch === '!' && r.sign) rm.sign = { tx: tx, ty: ty, text: r.sign };
          continue;
        }
        var left = x > 0 ? Dn.t[k - 1] : DTT.FLOOR; Dn.t[k] = BM.DSOLID[left] || left === DTT.PIT ? DTT.FLOOR : left; // a marker keeps the floor kind beside it
        if (ch >= '1' && ch <= '5') { var en = (r.e || [])[+ch - 1]; if (en) rm.spawns.push({ k: 'e', type: en, x: px, y: py, n: rm.spawns.length }); }
        else if (ch === '$') { if (r.item) rm.spawns.push({ k: 'p', type: r.item, x: px, y: py, key: id + ':' + ri + ':$' }); }
        else if (ch === 'g') { if (gearN < (r.gears || 0)) { rm.spawns.push({ k: 'p', type: 'gear', x: px, y: py, key: id + ':' + ri + ':g' + gearN }); gearN++; } rm.gearSlots++; }
        else if (ch === 'B') { Dn.boss = { x: px, y: py, room: ri, id: r.boss }; }
        else throw new Error('template ' + r.t + ': unknown character "' + ch + '"');
      }
    }
    if ((r.gears || 0) > rm.gearSlots) throw new Error('dungeon ' + id + ' room ' + ri + ': wants ' + r.gears + ' gears, template has ' + rm.gearSlots + ' slots');
  });
  /* doorways between rooms that touch */
  function set(tx, ty, v) { Dn.t[ty * cols + tx] = v; }
  Dn.rooms.forEach(function (rm) {
    var r = rm.def, no = r.no || '', lock = r.lock || '', bx = rm.x * 24, by = rm.y * 13, isBoss = !!r.boss;
    function door(dir, a, b, c, d, nx, ny) {
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) return; var o = Dn.grid[ny * W + nx]; if (o < 0) return;
      var od = Dn.rooms[o].def, back = { N: 'S', S: 'N', E: 'W', W: 'E' }[dir];
      if (no.indexOf(dir) >= 0 || (od.no || '').indexOf(back) >= 0) return;
      var v = lock.indexOf(dir) >= 0 ? DTT.LOCK : isBoss ? DTT.BOPEN : DTT.FLOOR;
      set(a, b, v); set(c, d, v);
    }
    door('N', bx + 11, by, bx + 12, by, rm.x, rm.y - 1); door('S', bx + 11, by + 12, bx + 12, by + 12, rm.x, rm.y + 1);
    door('W', bx, by + 6, bx, by + 7, rm.x - 1, rm.y); door('E', bx + 23, by + 6, bx + 23, by + 7, rm.x + 1, rm.y);
  });
  if (!Dn.exit) throw new Error('dungeon ' + id + ' has no exit mat');
  Dn.t0 = new Uint8Array(Dn.t);
  return Dn;
};
})();
