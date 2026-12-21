/* B-Master TankMan - levels4.js
   Area 8, The Core: a gauntlet that asks for every tank part in turn, then the Bloom Heart and OVERGROWTH.
   Legend and builders are in levels.js. Creatures here are the Bloom variants of earlier ones. */
(function () {
'use strict';
var BM = window.BM, room = BM.defRoom, FULL = BM.FULLROW, S4 = BM.S4, S6 = BM.S6, CHIM = BM.CHIM, FLOOR2 = BM.FLOOR2, TCH = BM.TCH, TREAD_D = BM.TREAD_D;
var D = BM.DUNGEONS, CAPROOM = BM.CAPROOM;

/* ---------- AREA 8: THE CORE ----------
   [GATE 4]->[hall]
                v
             [shaft]            [door d3]<-[ledge]->[flooded cell]->[magma vent]->[power door]->[key door: HEART]->[ARENA]
                v                             ^        (Dive Gear)   (Heat)        (Spark Coil)   (Reactor Key)
   [GATE 7]->[entry]->[cracked walls]->[long gap]->[ridged pillar]
                        (Breaker)        (Hover)     (Wall Treads)
                                           v
                                        [pit: door d2, stairs back up]

   Coming in from Frostvault you can see the Core early, but the road ends at the power door and the key door.
   Falling in the long gap is a detour, not a death: the pit below has a door and stairs back. */
BM.gwL('a8g7', '87'); BM.gwL('a8g4', '84');
room('a8en', CHIM.concat(['.........===............', '........................', '............===.........', '..K.!...........3.......'], FLOOR2), { sign: ['a8s1'] });
room('a8cr', S6.concat([FULL, FULL, '......cc......cc........', '......cc..2...cc........', '......cc......cc........', '......cc......cc..1.....'], FLOOR2));
room('a8hv', S4.concat(['######............######', '####................####', '###..................###', '##....................##', '........................', '........................', '........................', '........................',
  '#####===...........#####', '#####..............#####']));
room('a8pt', ['#####...===........#####', '#####..............#####', '#####===...........#####', '####................####', '####....===.........####', '####................####', '####.===............####', '####................####',
  '####....===.........####', '####................####', '####.===......g..g..####', '####............D...####'].concat(FLOOR2), { doors: ['a8d2'] });
room('a8ts', BM.TCH.concat(['........t.......########', '........t.......########', '................########', '..........2.....########'], FLOOR2));
room('a8t2', S6.concat([FULL, '####................####', '........................', '........................', '........................', '.....K..........3.......'], TREAD_D));
room('a8n3', S6.concat([FULL, '########............####', '########................', '########................', '########................', '########..D.....o.......'], FLOOR2), { doors: ['a8d3'] });
room('a8fl', S6.concat([FULL, FULL, '...........###..........', '...........###..........', '...........###..........', '...........###..........', '######~~~~~###~~~~######', '#######~~~~~~~~~~~######']));
room('a8kd', S6.concat([FULL, FULL, '..............Z.........', '..............Z.........', '..............Z.........', '.K.D..!.......Z.!.D.....'], FLOOR2), { doors: ['a8d1', 'a8heart'], sign: ['a8s2', 'a8s3'] });
room('a8ar', [FULL, '#t....................t#', '#t....................t#', '#t....................t#', '#t....................t#', '#t....................t#', '#t...====......====...t#', '#t....................t#',
  'b.....................t#', 'b.........====........t#', 'b.....................t#', 'b..........B..........t#', '#mmmmmmmmmmmmmmmmmmmmmm#', FULL], { arena: 'over1', open: 'boss:heart' });
BM.REGIONS[8] = { name: 'The Core', music: 'core', dmusic: 'dngA', enemies: ['snapper', 'bat', 'labturret', 'crawler', 'wasp'], drip: 'acid', ammo: 0,
  grid: ['a8g4 DL   --   --   --   --   --   --   --   --',
         '--   VS   --   a8n3 a8t2 a8fl a3mg a6pd a8kd a8ar',
         'a8g7 a8en a8cr a8hv a8ts --   --   --   --   --',
         '--   --   --   a8pt --   --   --   --   --   --'] };

/* ---------- dungeons of area 8 ---------- */
D.a8d1 = { region: 8, kind: 'item', music: 'dngB', farm: 1, rooms: [{ x: 0, y: 1, t: 'ENT', sign: 'Take every capsule. The Heart is next door.' }, CAPROOM(1, 1), CAPROOM(0, 0),
  { x: 1, y: 0, t: 'ARENA', e: ['oturret', 'larva', 'oturret'], item: 'cellL' }] };
D.a8d2 = { region: 8, kind: 'item', music: 'dngA', rooms: [{ x: 0, y: 1, t: 'ENT' }, { x: 0, y: 0, t: 'GAUNT', e: ['oturret', 'larva', 'pod'], item: 'gear' },
  { x: 1, y: 0, t: 'BLOCKS', e: ['larva', 'oturret'], item: 'chip' }, { x: 2, y: 0, t: 'VAULT', e: ['oturret', 'pod'], item: 'gear', gears: 1 }] };
D.a8d3 = { region: 8, kind: 'item', music: 'dngA', rooms: [{ x: 1, y: 1, t: 'ENT' }, { x: 1, y: 0, t: 'HALLV', e: ['oturret', 'larva'] },
  { x: 0, y: 0, t: 'SENSOR', e: ['sensor', 'wallmachine'], item: 'chip' }, { x: 2, y: 0, t: 'SWITCH', e: ['oturret', 'pod'], item: 'gear', gears: 1 }] };
D.a8heart = { region: 8, kind: 'boss', music: 'dngA', rooms: [{ x: 0, y: 2, t: 'ENT', sign: 'The walls are warm and they are moving.' }, CAPROOM(1, 2),
  { x: 0, y: 1, t: 'GAUNT', e: ['oturret', 'larva', 'pod'], item: 'cell' }, { x: 1, y: 1, t: 'ARENA', e: ['oturret', 'pod', 'larva'], item: 'chip' }, { x: 0, y: 0, t: 'BOSS', boss: 'heart', lock: 'S' }] };
/* the last room of the game: reached straight from the arena when the mech falls, not through a door */
D.core = { region: 8, kind: 'boss', music: 'final', rooms: [{ x: 0, y: 1, t: 'ENT', sign: 'Capsules to the right. Then finish it.' }, CAPROOM(1, 1), { x: 0, y: 0, t: 'BOSS', boss: 'over2' }] };
})();
