B-MASTER TANKMAN
================
A tank-and-pilot adventure for Nic's Arcade. Drive the six-wheeled B-Master through eight buried
regions, climb out at the small doors to fight through overhead dungeons on foot, and beat each
boss to win the tank part that opens the next road. Find Gordo the tortoise and bring him home.

It is an original homage to the tank-and-pilot games of the late 1980s. Every sprite, tile, sound
and tune is made by code in this folder. Nothing is copied and nothing loads from the internet.

HOW TO PLAY
  Start the arcade and pick B-Master TankMan in the Action tab.

CONTROLS (keyboard defaults / gamepad)
  Keys and gamepad buttons can be changed: Title or Options > Controls. Pick a slot (three keys and one
  gamepad button per action), confirm, press the new key or button. Del empties a slot, "Reset all to
  defaults" undoes everything. A key or button used by another action moves over or swaps.
  Fixed: Esc, Backspace, the ` key, the stick and D-pad, and the arcade's Back + Start chord.

  Drive, move ............ A D or arrows / stick or D-pad
  Aim up, use doors ...... W or up
  Jump (hold: hover) ..... Space, K or Z / A
  Fire (hold) ............ J or X / X
  Sub-weapon ............. L or C, or down + fire / B
  Pick sub-weapon ........ Q and E, or Tab / LB and RB
  Leave or board tank .... Enter, or down + jump at the tank / Y
  Map .................... M / Back
  Pause .................. P or Esc / Start
  Sound off or on ........ N
  Arcade menu ............ the ` key (the game never uses it)

  In the tank: down + jump drops through thin platforms. With Wall Treads, hold up at a ridged
  wall to grip it; jump lets go. On foot in a dungeon: hold fire to keep facing one way while you
  back off; the sub-weapon key throws a grenade (no limit).

GOOD TO KNOW
  * Checkpoints (the small beacons) save the game and refill the tank.
  * Every hit on foot lowers the gun level. Capsule rooms refill it; they restock each visit.
  * Spikes and magma cost power and put you back on safe ground. Falls never hurt the tank.
  * The map (M) shows doors, gateways and which part a blocked gateway needs.
    After reaching Frostvault you can warp to any checkpoint you have touched, from the map.
  * Options: difficulty, hardcore (3 lives), volumes, screen shake, reduced flashing, hints.

THE SAVE
  One save, kept by the arcade (inside NicsArcade.exe it lives in the arcade's userdata folder).
  To start again: Title > New game (asks once), or Title > Options > Reset save (asks twice).
  A damaged or hand-edited save is checked on loading; if it cannot be read the game starts fresh.

FILES
  index.html            the page: one canvas, loads the scripts below
  data.js               tuning numbers, creature and boss tables, all text
  levels.js .. levels4  the eight regions and 30 dungeons as text maps, and the map builders
  sim.js                tank and pilot physics, save format
  play.js, play2.js     rules: modes, doors, gateways, weapons, pickups
  enemies.js            creature behaviours
  bosses.js .. bosses3  the ten boss fights
  art\                  the pictures the game shows (see ART below)
  sprites.js .. sprites3, tiles.js, bossart.js, bossart2.js   the older code-drawn art (fallback) and its tools
  audio.js              synthesiser, sound effects, 16 songs
  render.js             drawing the play field and HUD
  ui.js                 title, story, options, map, pause, ending
  game.js               loop, keyboard and gamepad input, saving

  Tests (Node scripts, no browser needed) are in  B-Master TankMan\tools\  next to the arcade:
  node run_all.js  runs them one after another.

ART
  The game is laid out in 384 x 216 units and drawn at 1536 x 864 (4 pixels per unit), so a map tile is 64 x 64.
  The pictures are in art\ : two sprite sheets (atlas_0.png, atlas_1.png) and, for each of the 8 regions, rock
  (terr), inner rock (rockin), object tiles (tiles), dungeon surfaces (dun), dungeon objects (dtiles) and a backdrop (bg).
  art\atlas.js lists them. They were generated with ComfyUI on this PC (model FLUX.2 Klein 4B) from written
  descriptions of original designs, then cut out, fitted to the exact box of each sprite, and packed. Second
  animation frames are redraws of the first picture in a new pose (same creature, legs swapped, wings down...). Nothing is
  copied from another game, and nothing is loaded from the internet.
  Text is drawn from art\font.png and font2.png (DejaVu Sans Mono Bold, a freely licensed typeface, rendered to a sheet).
  The older code-drawn art is still in the .js files: it is what the logic tests use, and what the game falls back
  to if a picture is missing.
  To rebuild (ComfyUI must be running on port 8189; see B-Master TankMan\tools):
    node art_spec.js      the list of pictures and their descriptions  -> comfy\spec.json
    node gen_art.js       draws any picture not drawn yet, one at a time
    node export_tiles.js  the base tile sheets the object tiles are laid over
    python build_art.py   cuts, fits, animates and packs everything into art\  (use ComfyUI's own Python)
    node check_art.js     checks every sprite and region has its picture and the game runs with them

CREDITS
  Made for Nic's Arcade. Design, code, pixel art and music are original to this game.
