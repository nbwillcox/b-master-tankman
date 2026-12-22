/* B-Master TankMan - levels2.js
   Areas 2 to 4 (Rustkeep, Emberdeep, Frostvault) and their dungeons. Legend and builders are in levels.js. */
(function () {
'use strict';
var BM = window.BM, room = BM.defRoom, FULL = BM.FULLROW, S4 = BM.S4, S6 = BM.S6, CHIM = BM.CHIM, FLOOR2 = BM.FLOOR2, HOLE2 = BM.HOLE2;
var DT = BM.DTPL, DW = BM.DW, DE = BM.DE, D = BM.DUNGEONS;
/* a gateway alcove at the left end (way out to the right) or at the right end (way out to the left) */
BM.gwL = function (id, gate) { room(id, S6.concat([FULL, '########..........######', '####....................', '####.GG.................', '####.GG.................', '####.GG...K.............'], FLOOR2), { gate: gate }); };
BM.gwR = function (id, gate) { room(id, S6.concat([FULL, FULL, '...............#########', '............GG.#########', '............GG.#########', '..K.....Q...GG.#########'], FLOOR2), { gate: gate }); };
/* a ridged pillar hanging down a chimney: the way up for Wall Treads. TCH is the lower room's rows 0-7, TREAD_D the upper room's rows 12-13 */
var TROW = '########t......#########', TCH = [TROW, TROW, TROW, TROW, TROW, TROW, TROW, TROW], TREAD_D = ['########t...===#########', '########t......#########'];
BM.TCH = TCH; BM.TREAD_D = TREAD_D;
var DOORROOM = CHIM.slice(0, 6).concat(['#####.......===...######', '#####.............######', '#####....===......######', '#####.............######', '#####.......===...######', '#####.D.....o.....######'], FLOOR2);
BM.DOORROOM = DOORROOM;

/* ---------- AREA 2: RUSTKEEP ----------
          [GATE 6]          [stash ]          [door d2]->[ axes ]->[door d3]
            ^ hover           ^                   ^                    v
   [GATE 1]->[entry]->[mines]->[chandelier]->[spikes]->[cross]->[steam]->[tower]->[GATE 4]
               v                                          v                  v
            [door d1]                        [ARENA]<-[boss door]<-[cellar]<-[tower foot]

   promises: the ledge to Gloomworks (Hover), the arena gate (lever inside the boss dungeon).
   the mine corridor makes the pilot get out; the tower and cellar are the short way back to the boss door. */
BM.gwL('a2g1', '21'); BM.gwR('a2g4', '24');
room('a2en', CHIM.concat(['.........===............', '........................', '............===.........', '..!..!...........1......'], HOLE2), { sign: ['a2s4', 'a2s2'] });
room('a2g6', [FULL, FULL, FULL, FULL, FULL, '####............########', '###.............########', '##.GG...........########', '##.GG...........########', '#########.......########',
  '#########.......########', '#########.......########'].concat(HOLE2), { gate: '26' });
room('a2d1', DOORROOM, { doors: ['a2d1'] });
room('a2mn', S6.concat([FULL, FULL, '........##########......', '........##########......', '........................', '..!.......I.I.I.....g...'], FLOOR2), { sign: ['a2s1'] });
room('a2ch', ['#########===...#########', '###..........A.......###', '##..........===.......##', '##....................##', '##.......===..........##', '##..2.............2...##', '##====......===...====##',
  '##....................##', '.........===............', '........................', '....==......===.....==..', '..............1.........'].concat(FLOOR2));
room('a2ct', S4.concat([FULL, '####................####', '###..................###', '###..................###', '###...g...g....g.....###', '###..................###', '###..====.....====...###', '###.......O..........###'], HOLE2));
room('a2sp', S4.concat([FULL, '##Y###Y####Y###Y####Y###', '##....................##', '##....................##', '........................', '........................', '........................', '......^......1....^.....'], FLOOR2));
room('a2x', CHIM.slice(0, 7).concat(['##....................##', '.........===............', '........................', '............===.........', '..K.....................'], HOLE2));
room('a2st', S4.concat(['#####..............#####', '###..................###', '##.........2..........##', '##....................##', '........................', '........................', '.......===.....===......', '....E......E.......E.1..'], FLOOR2));
room('a2tt', S6.concat([FULL, '####............########', '................########', '................########', '................########', '..D....o........########'], HOLE2), { doors: ['a2d3'] });
room('a2n3', S6.concat([FULL, '########............####', '########................', '########................', '########................', '########.........D....1.'], HOLE2), { doors: ['a2d2'] });
room('a2ax', S6.concat([FULL, FULL, '....A.......A......A....', '........................', '........................', '.....g........g.....g...'], FLOOR2));
room('a2bd', CHIM.concat(['.........===............', '........................', '............===.........', '..!.K.D.................'], FLOOR2), { doors: ['a2boss'], sign: ['a2s3'] });
var AW = '#......................#';
room('a2ar', [FULL, AW, AW, AW, AW, AW, AW, AW, '#......................b', '#......................b', '#....===........===....b', '#..........B...........b', FULL, FULL], { arena: 'rustking', open: 'lever:a2boss' });
BM.REGIONS[2] = { name: 'Rustkeep', music: 'rustkeep', dmusic: 'dngA', enemies: ['knight', 'gargoyle', 'barrel', 'knight', 'gargoyle'], drip: 'spike', ammo: 1,
  grid: ['--   a2g6 --   a2ct --   a2n3 a2ax a2tt --',
         'a2g1 a2en a2mn a2ch a2sp a2x  a2st XX   a2g4',
         '--   a2d1 --   --   a2ar a2bd HC   EL   --'] };

/* ---------- AREA 3: EMBERDEEP ----------
                                [door d2]                 [stash] (ridged pillar: Wall Treads)
                                    ^                        ^
   [GATE 1]->[entry]->[geysers]->[cross]->[lava lake]->[hover gap]->[BOSS DOOR]->[magma road]->[GATE 7]
                v                   v                    (Hover)                   (Heat Plating)
             [door d1]->[spike pit]->[corner]

   promises: the wide magma gap before the boss door (Hover), the stash above it (Wall Treads, won right here),
   the magma road to the Hive (Heat Plating). the lower loop joins the first door to the crossroads. */
BM.gwL('a3g1', '31'); BM.gwR('a3g7', '37');
room('a3en', S4.concat(['######............######', '####................####', '###..................###', '##....................##', '........................', '........................', '.......====.............', '..!.K......2............'], HOLE2), { sign: ['a3s1'] });
room('a3gy', S6.concat([FULL, FULL, '........................', '........................', '........................', '..!...V......V......V...'], FLOOR2), { sign: ['a3s2'] });
room('a3lk', S4.concat(['######............######', '####................####', '###........2.........###', '##....................##', '........................', '........................', '........................', '........................',
  '####mm##m4m##m4m##mm####', '####mm##mmm##mmm##mm####']));
room('a3hv', S4.concat(['######............######', '####................####', '###..................###', '##....................##', '........................', '........................', '........................', '..!.K...................',
  '######mmmmmmmmmm########', '######mmmmmmmmmm########']), { sign: ['a3s3'] });
room('a3bd', TCH.concat(['........t...............', '........t...............', '........................', '..K.D...........!.......'], FLOOR2), { doors: ['a3boss'], sign: ['a1s7'] });
room('a3tp', S4.concat([FULL, '####................####', '###..................###', '###..................###', '###..................###', '###..................###', '###..................###', '###.g.g.........O....###'], TREAD_D));
room('a3mg', S6.concat([FULL, '####................####', '........................', '........................', '........................', '........................', '####mmmmmmmmmmmmmmmm####', FULL]));
room('a3n2', S6.concat([FULL, '####............########', '####............########', '####............########', '####............########', '####..D....o....########'], HOLE2), { doors: ['a3d2'] });
room('a3d1', CHIM.concat(['########.===............', '########................', '########....===.........', '########.D..........2...'], FLOOR2), { doors: ['a3d1'] });
BM.REGIONS[3] = { name: 'Emberdeep', music: 'emberdeep', dmusic: 'dngA', enemies: ['golem', 'wisp', 'golem', 'hopper', 'wisp'], drip: 'acid', ammo: 0,
  grid: ['--   --   --   a3n2 --   --   a3tp --   --',
         'a3g1 a3en a3gy XX   a3lk a3hv a3bd a3mg a3g7',
         '--   a3d1 HB   EL   --   --   --   --   --'] };

/* ---------- AREA 4: FROSTVAULT ----------
   [GATE 8]<-[shaft top]        [door d3]                    [BOSS DOOR]
                ^ treads            ^                            ^ treads
   [GATE 2]->[entry]->[wind]->[library]->[thin ice]->[cavern]->[shaft]->[two locks]->[GATE 5]
                v                            v                          (pilot lever)  (Dive Gear)
             [door d1]                   [ice cave d2]

   promises: both ridged pillars (Wall Treads: one to the boss door, one to the Core's gateway),
   the lever gate (the pilot must climb over and pull it) and the sunken passage beyond it (Dive Gear). */
BM.gwL('a4g2', '42');
room('a4en', TCH.concat(['........t...............', '........t...............', '........................', '..K.!......!............', 'iiiiiiiii...===iiiiiiiii', '#########......#########']), { sign: ['a4s1', 'a4s2'] });
room('a4sh', S6.concat([FULL, FULL, '................########', '................########', '................########', '................########'], TREAD_D));
room('a4g8', S6.concat([FULL, FULL, '#########...............', '#########.GG............', '#########.GG............', '#########.GG....K.......'], FLOOR2), { gate: '48' });
room('a4d1', DOORROOM, { doors: ['a4d1'] });
room('a4wd', S4.concat(['######............######', '####................####', '###..................###', '##.........2..........##', '......((((((((((((......', '......((((((((((((......', '......((((((((((((......', '......((((((((((((..3...',
  'iiiiiiiiiiiiiiiiiiiiiiii', FULL]));
room('a4lb', CHIM.concat(['.........===............', '........................', '............===.........', '....1..........g....3...', 'iiiiiiiiiiiiiiiiiiiiiiii', FULL]));
room('a4lt', S6.concat([FULL, '####............########', '####............########', '####............########', '####............########', '####..D....o....########'], HOLE2), { doors: ['a4d3'] });
room('a4ti', S4.concat(['######............######', '####................####', '###..................###', '##....................##', '........................', '........................', '........................', '..!..........1..........',
  'iiiiiiiiijjj===iiiiiiiii', '#########......#########']), { sign: ['a4s4'] });
room('a4ic', ['#########...===#########', '########........########', '########.===....########', '########........########', '########....===.########', '########........########', '########.===....########', '########........########',
  '####........===.....####', '####................####', '####.....===........####', '####..D.............####'].concat(FLOOR2), { doors: ['a4d2'] });
room('a4ts', TCH.concat(['........t...............', '........t...............', '........................', '....................1...', 'iiiiiiiiiiiiiiiiiiiiiiii', FULL]));
room('a4bd', S4.concat([FULL, '####................####', '###..................###', '###..................###', '###..................###', '###..................###', '###..................###', '###.K.D...........!..###'], TREAD_D), { doors: ['a4boss'], sign: ['a1s7'] });
room('a4lk', S4.concat([FULL, FULL, '############HxxxxxH#####', '############H#####H#####', '.........c..H..p..H.....', '.........c..H..p..H.....', '.........c..H..p..H.....', '..!......c..H..p..HL....'], FLOOR2), { sign: ['a4s3'] });
room('a4g5', S6.concat([FULL, FULL, '...........###......####', '...........###..GG..####', '...........###..GG..####', '..K........###..GG..####', '######~~~~~###~~########', '#######~~~~~~~~~########']), { gate: '45' });
BM.REGIONS[4] = { name: 'Frostvault', music: 'frostvault', dmusic: 'dngB', enemies: ['penguin', 'icesprite', 'snowroll', 'penguin', 'icesprite'], drip: 'ice', ammo: 2,
  grid: ['a4g8 a4sh --   a4lt --   --   a4bd --   --',
         'a4g2 a4en a4wd a4lb a4ti HD   a4ts a4lk a4g5',
         '--   a4d1 --   --   a4ic --   --   --   --'] };

/* ---------- more dungeon room templates ---------- */
DT.LAVA = [DW, DE, '#..mmmmmm......mmmmmm..#', '#..mmmmmm..1...mmmmmm..#', DE, '#mmmmm==mmmmmmmm==mmmmm#', DE, DE, '#mmmmm==mmmmmmmm==mmmmm#', '#......g...2....g......#', '#..mmmmmm..$...mmmmmm..#', DE, DW];
DT.ICE = [DW, '#iiiiiiiiiiiiiiiiiiiiii#', '#iii##iiiiiiiiiiii##iii#', '#iiiiiii1iiiiii1iiiiiii#', '#iiiiiiiiiiiiiiiiiiiiii#', '#ii3iiiiiii$iiiiiii3iii#', DE, DE,
  '#iiiiiiiiiiigiiiiiiiiii#', '#iiiiiii2iiiiii2iiiiiii#', '#iii##iiiiiiiiiiii##iii#', '#iiiiiiiiiiiiiiiiiiiiii#', DW];

/* ---------- dungeons of areas 2 to 4 ---------- */
var CAPROOM = function (x, y) { return { x: x, y: y, t: 'CAPS', e: ['sensorbot'] }; };
BM.CAPROOM = CAPROOM;
D.a2d1 = { region: 2, kind: 'item', music: 'dngB', farm: 1, rooms: [{ x: 0, y: 1, t: 'ENT' }, CAPROOM(1, 1),
  { x: 0, y: 0, t: 'HALLH', e: ['squire', 'thornling'] }, { x: 1, y: 0, t: 'GAUNT', e: ['squire', 'mole', 'thornling'], item: 'chip' }] };
D.a2d2 = { region: 2, kind: 'item', music: 'dngA', rooms: [{ x: 0, y: 1, t: 'ENT' }, { x: 0, y: 0, t: 'PITS', e: ['squire', 'thornling'], item: 'gear' },
  { x: 1, y: 0, t: 'SENSOR', e: ['sensor', 'wallmachine'], item: 'gear' }, { x: 2, y: 0, t: 'ARENA', e: ['squire', 'axestatue', 'thornling'], item: 'cell' },
  { x: 2, y: 1, t: 'VAULT', e: ['squire', 'mole'], item: 'sub1', gears: 2 }] };
D.a2d3 = { region: 2, kind: 'item', music: 'dngA', rooms: [{ x: 1, y: 1, t: 'ENT' }, { x: 1, y: 0, t: 'HALLV', e: ['squire', 'mole'] },
  { x: 0, y: 0, t: 'CANNON', e: ['cannon4', 'squire'], item: 'gear' }, { x: 2, y: 0, t: 'SWITCH', e: ['squire', 'thornling'], item: 'pilotcore', gears: 2 }] };
D.a2boss = { region: 2, kind: 'boss', music: 'dngA', lever: 1, rooms: [{ x: 0, y: 2, t: 'ENT', sign: 'The lever at the end opens the arena gate outside.' }, CAPROOM(1, 2),
  { x: 0, y: 1, t: 'ARENA', e: ['squire', 'axestatue', 'mole'], item: 'cell' }, { x: 1, y: 1, t: 'BLOCKS', e: ['squire', 'thornling'], item: 'chip' },
  { x: 0, y: 0, t: 'LEVER', lever: 1, e: ['squire'], lock: 'S' }] };
D.a3d1 = { region: 3, kind: 'item', music: 'dngB', farm: 1, rooms: [{ x: 0, y: 1, t: 'ENT' }, CAPROOM(1, 1),
  { x: 0, y: 0, t: 'LAVA', e: ['imp', 'slug'], item: 'chip', gears: 2 }, { x: 1, y: 0, t: 'ARENA', e: ['imp', 'slug', 'imp'], item: 'gear' }] };
D.a3d2 = { region: 3, kind: 'item', music: 'dngA', rooms: [{ x: 0, y: 1, t: 'ENT' }, { x: 0, y: 0, t: 'LAVA', e: ['imp', 'slug'], item: 'gear', gears: 1 },
  { x: 1, y: 0, t: 'CANNON', e: ['cannon4', 'imp'], item: 'gear' }, { x: 2, y: 0, t: 'HALLH', e: ['slug', 'imp'] }, { x: 2, y: 1, t: 'BLOCKS', e: ['imp', 'slug'], item: 'pcore' }] };
D.a3boss = { region: 3, kind: 'boss', music: 'dngA', rooms: [{ x: 0, y: 2, t: 'ENT', sign: 'Something huge is breathing behind the big door.' }, CAPROOM(1, 2),
  { x: 0, y: 1, t: 'LAVA', e: ['imp', 'slug'], item: 'cell' }, { x: 1, y: 1, t: 'GAUNT', e: ['imp', 'slug', 'imp'], item: 'chip' }, { x: 0, y: 0, t: 'BOSS', boss: 'slag', lock: 'S' }] };
D.a4d1 = { region: 4, kind: 'item', music: 'dngB', farm: 1, rooms: [{ x: 0, y: 1, t: 'ENT' }, CAPROOM(1, 1),
  { x: 0, y: 0, t: 'ICE', e: ['mage', 'mage', 'iceblock'], item: 'gear', gears: 1 }, { x: 1, y: 0, t: 'ARENA', e: ['mage', 'sensorbot', 'mage'], item: 'chip' }] };
D.a4d2 = { region: 4, kind: 'item', music: 'dngA', rooms: [{ x: 0, y: 1, t: 'ENT' }, { x: 0, y: 0, t: 'ICE', e: ['mage', 'mage', 'iceblock'], item: 'gear' },
  { x: 1, y: 0, t: 'PITS', e: ['mage', 'mage'], item: 'gear' }, { x: 2, y: 0, t: 'SENSOR', e: ['sensor', 'wallmachine'], item: 'gear' }, { x: 2, y: 1, t: 'VAULT', e: ['mage', 'mage'], item: 'sub2', gears: 2 }] };
D.a4d3 = { region: 4, kind: 'item', music: 'dngA', rooms: [{ x: 1, y: 1, t: 'ENT' }, { x: 1, y: 0, t: 'HALLV', e: ['mage', 'mage'] },
  { x: 0, y: 0, t: 'ICE', e: ['mage', 'mage', 'iceblock'], item: 'gear', gears: 1 }, { x: 2, y: 0, t: 'SWITCH', e: ['mage', 'mage'], item: 'pilotcore', gears: 2 }] };
D.a4boss = { region: 4, kind: 'boss', music: 'dngA', rooms: [{ x: 0, y: 2, t: 'ENT', sign: 'The floor ahead is scored with long curving tracks.' }, CAPROOM(1, 2),
  { x: 0, y: 1, t: 'ICE', e: ['mage', 'mage', 'iceblock'], item: 'cell' }, { x: 1, y: 1, t: 'GAUNT', e: ['mage', 'sensorbot', 'mage'], item: 'chip' }, { x: 0, y: 0, t: 'BOSS', boss: 'wyrm', lock: 'S' }] };
})();
