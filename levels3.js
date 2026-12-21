/* B-Master TankMan - levels3.js
   Areas 5 to 7 (Drownwell, Gloomworks, The Hive) and their dungeons. Legend and builders are in levels.js.
   A room name ending in % is the same room flooded; ~ is the same room mirrored. */
(function () {
'use strict';
var BM = window.BM, room = BM.defRoom, FULL = BM.FULLROW, S4 = BM.S4, S6 = BM.S6, CHIM = BM.CHIM, FLOOR2 = BM.FLOOR2, HOLE2 = BM.HOLE2, TCH = BM.TCH, TREAD_D = BM.TREAD_D;
var DT = BM.DTPL, DW = BM.DW, DE = BM.DE, D = BM.DUNGEONS, CAPROOM = BM.CAPROOM, AW = '#......................#';
var NOOK = S6.concat([FULL, '####............########', '####............########', '####............########', '####............########', '####..D....o....########'], HOLE2);

/* ---------- AREA 5: DROWNWELL ----------
   [GATE 1]->[surface cave]->[air pocket d1]                               [magma road]->[GATE 6]
                  v                                                             ^           (Heat Plating)
   [GATE 4]->[sunken cross]->[street]->[current tunnel]->[tall hall]->[ISLAND: boss door]->[ARENA]->[corner]
                  v
               [corner]->[tunnel]->[island d2]

   Without Dive Gear the tank can only wade the shallows up top; the pilot swims everywhere.
   promises: everything below the surface (Dive Gear), the arena gate (lever), the magma road to Gloomworks (Heat Plating). */
room('a5g1', S6.concat([FULL, '####................####', '####....................', '####.GG.................', '####.GG.................', '####.GG..K..!...........', '################~~~~~~~~', FULL]), { gate: '51', sign: ['a5s1'] });
room('a5sf', S4.concat(['######............######', '####................####', '###..................###', '##....................##', '........................', '........................', '........................', '........................',
  '~~~~~~~~~======~~~~~~~~~', '#########~~~~~~#########']));
room('a5ap', S6.concat([FULL, '####................####', '....................####', '....................####', '....................####', '..........K...D..!..####', '~~~~~~~~################', FULL]), { doors: ['a5d1'], sign: ['a5s2'] });
room('a5g4', S6.concat([FULL, '####................####', '####.GG.....~~~~~~~~~~~~', '####.GG.....~~~~~~~~~~~~', '####.GG..K..~~~~~~~~~~~~', '############~~~~~~~~~~~~'], FLOOR2), { gate: '54' });
room('a5ct', S6.concat([FULL, FULL, 'rrrrrrrrrrrrrrrrrrrrrrrr', 'rrrrrrrr4rrrrrrrrrrrrrrr', 'llllllllllllllllllllllll', 'lllll3llllllllll3lllllll'], FLOOR2));
room('a5bd', [FULL, '###..................###', '##....................##', '##....................##', '##....................##', '##......K.D..!........##', '##~~~~~~########~~~~~~##', '##~~~~~~########~~~~~~##',
  '~~~~~===########===~~~~~', '~~~~~~~~########~~~~~~~~', '~~===~~~########~~~===~~', '~~~~~~~~########~~~~~~~~'].concat(FLOOR2), { doors: ['a5boss'], sign: ['a5s3'] });
room('a5ar', [FULL, AW, AW, AW, AW, AW, '#...===....====....===.#', '#~~~~~~~~~~~~~~~~~~~~~~#', 'b~~~~===~~~~~~~~===~~~~b', 'b~~~~~~~~~~~~~~~~~~~~~~b', 'b~===~~~~~====~~~~~===~b', 'b~~~~~~~~~~B~~~~~~~~~~~b', FULL, FULL],
  { arena: 'leviathan', open: 'lever:a5boss' });
room('a5mg', S6.concat([FULL, '####....................', '####....................', '####....................', '####....................', '####....................', '#########...===mmmmmmmmm', '#########......#########']));
room('a5g6', S6.concat([FULL, '....................####', '....................####', '.............GG.....####', '.............GG.....####', '..........K..GG.....####', 'mmmmmmmm################', FULL]), { gate: '56' });
room('a5dr', S4.concat([FULL, '####................####', '####................####', '####........D..o....####', '~~~~~~~~~===########~~~#', '~~~~~~~~~~~~########~~~#', '~~~~~~===~~~########~~~#', '~~~~~~~~~~~~########~~~#'], FLOOR2), { doors: ['a5d2'] });
BM.REGIONS[5] = { name: 'Drownwell', music: 'drownwell', dmusic: 'dngB', enemies: ['clam', 'jelly', 'piranha', 'eel', 'jelly'], drip: 'acid', ammo: 0,
  grid: ['a5g1 a5sf a5ap --   --   --   --   a5mg a5g6',
         'a5g4 XX%  HA%  a5ct HD%  a5bd a5ar EL%  --',
         '--   EL~% HC%  a5dr --   --   --   --   --'] };

/* ---------- AREA 6: GLOOMWORKS ----------
             [GATE 2]             [door d3]
                v                     ^
   [GATE 5]->[belts]->[presses]->[dark hall]->[movers]->[junction]->[furnace hall]->[BOSS DOOR]
                v                                            v        (Heat Plating)
             [door d1]           [door d2]<-[dark saws]<-[flipping belts]->[power door]->[GATE 7]
                                                                             (Spark Coil)
   promises: the furnace hall before the boss door (Heat Plating), the power door to the Hive (Spark Coil, won right here). */
BM.gwL('a6g5', '65'); BM.gwR('a6g7', '67');
room('a6g2', S6.concat([FULL, '####............########', '####............########', '####.GG.........########', '####.GG.........########', '####.GG.K.......########'], HOLE2), { gate: '62' });
room('a6en', CHIM.concat(['.........===............', '........................', '............===.........', '..!..................1..', '>>>>>>>>>...===<<<<<<<<<', '#########......#########']), { sign: ['a6s1'] });
room('a6pr', S6.concat([FULL, FULL, '....X.......X.......X...', '........................', '........................', '..!.....g.......g.......'], FLOOR2), { sign: ['a6s2'] });
room('a6dk', CHIM.concat(['.........===............', '........................', '............===.........', '....1.....W.......3.....'], FLOOR2), { dark: 1 });
room('a6n3', NOOK, { doors: ['a6d3'] });
room('a6mv', S4.concat(['######............######', '####................####', '###..................###', '##.........2..........##', '........................', '........................', '........................', '........M......M........',
  '#####..............#####', '#####^^^^^^^^^^^^^^#####']));
room('a6fn', S6.concat([FULL, '####................####', '........................', '........................', '........................', '..!.....................', '####mmmmmmmmmmmmmmmm####', FULL]), { sign: ['a6s3'] });
room('a6bd', S6.concat([FULL, '####............########', '................########', '................########', '................########', '..K.D......!....########'], FLOOR2), { doors: ['a6boss'], sign: ['a1s7'] });
room('a6d1', BM.DOORROOM, { doors: ['a6d1'] });
room('a6n2', S6.concat([FULL, '########............####', '########................', '########................', '########................', '########..D.....o.......'], FLOOR2), { doors: ['a6d2'] });
room('a6sw', S6.concat([FULL, FULL, '........................', '........................', '........................', '.....W.....g..W.....1...'], FLOOR2), { dark: 1 });
room('a6fl', CHIM.concat(['.........===............', '........................', '............===.........', '....................3...', '>>>>>>>>>>>><<<<<<<<<<<<', FULL]), { flip: 1 });
room('a6pd', S6.concat([FULL, FULL, '..............P.........', '..............P.........', '.............RPR........', '..............P.........'], FLOOR2));
BM.REGIONS[6] = { name: 'Gloomworks', music: 'gloomworks', dmusic: 'dngA', enemies: ['welder', 'drone', 'sentry', 'welder', 'drone'], drip: 'acid', ammo: 1,
  grid: ['--   a6g2 --   a6n3 --   --   --   --   --',
         'a6g5 a6en a6pr a6dk a6mv TD   a6fn a6bd --',
         '--   a6d1 --   a6n2 a6sw a6fl a6pd a6g7 --'] };

/* ---------- AREA 7: THE HIVE ----------
             [stash] (ridged pillar)                  [door d2]
                ^                                        ^
   [GATE 6]->[entry]->[wax]->[honey]->[crystal bridge]->[cross]->[deep wax]->[BOSS DOOR]->[key door | GATE 8]
                v                      (Spark Coil)        v                 (ridged ceiling
             [door d1]                                  [GATE 3]              over acid: Wall Treads)

   promises: the crystal bridge (Spark Coil), the acid crossing before the boss door (Wall Treads),
   the reactor door to the Core (the Reactor Key, won from the Queen). */
BM.gwL('a7g6', '76');
room('a7en', TCH.concat(['........t...............', '........t...............', '........................', '..K.!...........2.......'], HOLE2), { sign: ['a7s1'] });
room('a7up', S4.concat([FULL, '####................####', '###..................###', '###..................###', '###..................###', '###..................###', '###..................###', '###.g.g.g.......O....###'], TREAD_D));
room('a7d1', BM.DOORROOM, { doors: ['a7d1'] });
room('a7wx', S6.concat([FULL, FULL, '...wwwwwwwwwwwwwwwwww...', '...wwwww..wwwwgwwwwww...', '...wwwwwwwwww..wwwwww...', '...wwgwwwwwwwwwwwwwww...'], FLOOR2));
room('a7hn', S4.concat(['######............######', '####................####', '###........3.........###', '##....................##', '........................', '........................', '....hhhh......hhhh......', '..!.hhhh..1...hhhh...^..'], FLOOR2), { sign: ['a7s3'] });
room('a7cb', S4.concat(['######............######', '####................####', '###..................###', '##.........2..........##', '........................', '........................', '........................', '..!yyyyyyyyyyyyyyyyyy...',
  '###..................###', '###^^^^^^^^^^^^^^^^^^###']), { sign: ['a7s2'] });
room('a7n2', NOOK, { doors: ['a7d2'] });
room('a7g3', CHIM.concat(['####.....===........####', '####.GG.............####', '####.GG.....===.....####', '####.GG...K.........####'], FLOOR2), { gate: '73' });
room('a7w2', S6.concat(['##wwwwwwwwwwwwwwwwwwww##', '##wwwwwww.g.wwwwwwwwww##', '..wwwwwwwwwwwwwwwwwwww..', '..wwwwwwwwwwww....wwww..', '..wwwwwwwwwwww.g..wwww..', '..wwwwwwwwwwwwwwwwwwww..'], FLOOR2));
room('a7bd', S6.concat([FULL, FULL, '...ttttttttttttttttt....', '...ttttttttttttttttt....', '........................', '.K....^^^^^^^^^^^^^.D.!.'], FLOOR2), { doors: ['a7boss'], sign: ['a1s7'] });
room('a7g8', S6.concat([FULL, FULL, '.......Z.......#########', '.......Z....GG.#########', '.......Z....GG.#########', '.......Z....GG.#########'], FLOOR2), { gate: '78' });
BM.REGIONS[7] = { name: 'The Hive', music: 'hive', dmusic: 'dngA', enemies: ['beetle', 'wasp', 'bee', 'beetle', 'wasp'], drip: 'acid', ammo: 2,
  grid: ['--   a7up --   --   --   a7n2 --   --   --',
         'a7g6 a7en a7wx a7hn a7cb XX   a7w2 a7bd a7g8',
         '--   a7d1 --   --   --   a7g3 --   --   --'] };

/* ---------- more dungeon room templates ---------- */
DT.WATER = [DW, DE, '#..~~~~~~~~~~~~~~~~~~..#', '#..~~~~1~~~~~~~~1~~~~..#', '#..~~~~~~~~~~~~~~~~~~..#', '#..~~~~~~~##~~~~~~~~~..#', DE, DE, '#..~~~~~~~##~~~~~~~~~..#', '#..~~~~2~~~~~$~~2~~~~..#', '#..~~~g~~~~~~~~~~~g~~..#', DE, DW];
DT.CONV = [DW, DE, '#.>>>>>>>>>>>>>>>>>>>>.#', '#.>>>>>1>>>>>>>>1>>>>>.#', DE, '#.<<<<<<<<<<<<<<<<<<<<.#', '#......3....$....3.....#', DE, '#.>>>>>>>>>>>>>>>>>>>>.#', '#.<<<<<2<<<<<<<<2<<<<<.#', '#.<<<<<<<<<<<<<<<<<<<<.#', DE, DW];
DT.HONEY = [DW, DE, '#..hhhh..........hhhh..#', '#..hhhh....1.....hhhh..#', DE, '#......hhhhhhhhhh......#', '#..2...hhhh$hhhhh...2..#', '#......hhhhhhhhhh......#', DE, '#..hhhh....1.....hhhh..#', '#..hhhh...g..g...hhhh..#', DE, DW];

/* ---------- dungeons of areas 5 to 7 ---------- */
D.a5d1 = { region: 5, kind: 'item', music: 'dngB', farm: 1, rooms: [{ x: 0, y: 1, t: 'ENT', sign: 'A full gun makes the Leviathan much shorter work.' }, CAPROOM(1, 1),
  { x: 0, y: 0, t: 'WATER', e: ['diver', 'diver'], item: 'gear', gears: 2 }, { x: 1, y: 0, t: 'ARENA', e: ['diver', 'thornling', 'diver'], item: 'chip' }] };
D.a5d2 = { region: 5, kind: 'item', music: 'dngA', rooms: [{ x: 0, y: 1, t: 'ENT' }, { x: 0, y: 0, t: 'WATER', e: ['diver', 'diver'], item: 'gear' },
  { x: 1, y: 0, t: 'PITS', e: ['diver', 'mole'], item: 'gear' }, { x: 2, y: 0, t: 'CANNON', e: ['cannon4', 'diver'], item: 'gear' }, { x: 2, y: 1, t: 'BLOCKS', e: ['diver', 'diver'], item: 'pcore' }] };
D.a5boss = { region: 5, kind: 'boss', music: 'dngA', lever: 1, rooms: [{ x: 0, y: 2, t: 'ENT', sign: 'The lever opens the flooded arena. Bring the tank and dive gear.' }, CAPROOM(1, 2),
  { x: 0, y: 1, t: 'WATER', e: ['diver', 'diver'], item: 'cell' }, { x: 1, y: 1, t: 'GAUNT', e: ['diver', 'sensorbot', 'diver'], item: 'chip' }, { x: 0, y: 0, t: 'LEVER', lever: 1, e: ['diver'], lock: 'S' }] };
D.a6d1 = { region: 6, kind: 'item', music: 'dngB', farm: 1, rooms: [{ x: 0, y: 1, t: 'ENT' }, CAPROOM(1, 1),
  { x: 0, y: 0, t: 'CONV', e: ['spinner', 'sensorbot', 'ocrusher'], item: 'gear' }, { x: 1, y: 0, t: 'ARENA', e: ['sensorbot', 'spinner', 'sensorbot'], item: 'chip' }] };
D.a6d2 = { region: 6, kind: 'item', music: 'dngA', rooms: [{ x: 1, y: 1, t: 'ENT' }, { x: 1, y: 0, t: 'HALLV', e: ['sensorbot', 'spinner'] },
  { x: 0, y: 0, t: 'CONV', e: ['spinner', 'sensorbot', 'ocrusher'], item: 'gear' }, { x: 2, y: 0, t: 'SWITCH', e: ['sensorbot', 'spinner'], item: 'pilotcore', gears: 2 }] };
D.a6d3 = { region: 6, kind: 'item', music: 'dngA', rooms: [{ x: 0, y: 1, t: 'ENT' }, { x: 0, y: 0, t: 'SENSOR', e: ['sensor', 'wallmachine'], item: 'gear' },
  { x: 1, y: 0, t: 'CONV', e: ['spinner', 'sensorbot', 'ocrusher'], item: 'gear' }, { x: 2, y: 0, t: 'VAULT', e: ['sensorbot', 'spinner'], item: 'chip', gears: 4 }] };
D.a6boss = { region: 6, kind: 'boss', music: 'dngA', rooms: [{ x: 0, y: 2, t: 'ENT', sign: 'Shift change is cancelled. The Foreman is in.' }, CAPROOM(1, 2),
  { x: 0, y: 1, t: 'CONV', e: ['spinner', 'sensorbot', 'ocrusher'], item: 'cell' }, { x: 1, y: 1, t: 'GAUNT', e: ['sensorbot', 'spinner', 'sensorbot'], item: 'chip' }, { x: 0, y: 0, t: 'BOSS', boss: 'gearhead', lock: 'S' }] };
D.a7d1 = { region: 7, kind: 'item', music: 'dngB', farm: 1, rooms: [{ x: 0, y: 1, t: 'ENT' }, CAPROOM(1, 1),
  { x: 0, y: 0, t: 'HONEY', e: ['larva', 'blob'], item: 'gear', gears: 2 }, { x: 1, y: 0, t: 'ARENA', e: ['larva', 'blob', 'pod'], item: 'chip' }] };
D.a7d2 = { region: 7, kind: 'item', music: 'dngA', rooms: [{ x: 0, y: 1, t: 'ENT' }, { x: 0, y: 0, t: 'HONEY', e: ['larva', 'blob'], item: 'gear' },
  { x: 1, y: 0, t: 'PITS', e: ['larva', 'pod'], item: 'gear' }, { x: 2, y: 0, t: 'GAUNT', e: ['larva', 'blob', 'pod'], item: 'gear' }, { x: 2, y: 1, t: 'BLOCKS', e: ['larva', 'blob'], item: 'pcore' }] };
D.a7boss = { region: 7, kind: 'boss', music: 'dngA', rooms: [{ x: 0, y: 2, t: 'ENT', sign: 'The humming gets louder. Deal with the wasps first.' }, CAPROOM(1, 2),
  { x: 0, y: 1, t: 'HONEY', e: ['larva', 'blob'], item: 'cell' }, { x: 1, y: 1, t: 'GAUNT', e: ['larva', 'blob', 'pod'], item: 'chip' }, { x: 0, y: 0, t: 'BOSS', boss: 'queen', lock: 'S' }] };
})();
