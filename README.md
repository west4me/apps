# apps

Web tools hosted at https://williamcunningham.me/apps/

Each tool lives in its own top-level folder (e.g. `como-eats/`) and is served at
`williamcunningham.me/apps/<folder>/`. A cPanel cron job pulls this repo every
5 minutes and copies it into `~/public_html/williamcunningham/apps/`.

## CoMo Eats data

`como-eats/api.php` fetches OpenStreetMap places and local restaurant headlines
once a day and caches them in `como-eats/cache/` (created on the server, not in git).
`api.php?refresh=1` forces a refresh if the cache is more than an hour old.

## CoMo Eats dietary options

Vegetarian, vegan, gluten-free, dairy-free, halal and kosher labels come from
OpenStreetMap `diet:*` tags, dietary words on restaurant websites (`api.php` reads
25 sites per daily refresh, home page plus menu page, each about once a month),
words in listing descriptions, and visitor votes. Votes go to `como-eats/diet.php`
and are stored in `como-eats/cache/diet-reports.json`: one vote per network per
place and option (IP kept only as a salted hash), 40 votes per network per day.

## CoMo Eats styles

`como-eats/app.css` is prebuilt from the Tailwind classes in `como-eats/index.html`.
After changing classes, rebuild from the `como-eats` folder:

    npx tailwindcss@3.4.17 -c tailwind.config.js -i tailwind.input.css -o app.css --minify

and bump the `?v=` number on the `app.css` link so browsers fetch the new file.

## Retired apps

Removed apps are kept on an `archive/<name>` branch and listed in `RETIRED_PATHS` in
`deploy.php`, which deletes their folders from the server on every deploy.

- Subaru Finder: retired Dec 2026 (MarketCheck account closed). Code on the
  `archive/subaru-finder` branch.
- Deployment Test: retired Dec 2026 (no longer needed). Code on the
  `archive/deployment-test` branch.
- Obor Chalkboard: retired Dec 2026 (no longer needed). Code on the
  `archive/obor-chalkboard` branch.

## Timewalk

`timewalk/index.html` is a single-file prototype history game (no server code, no API keys).
Scenes, characters and dialogue live in the `SCENES` object near the top of the script.
Each answer carries a tag (`fact`, `debated`, `legend`, `hindsight`) and a source line.
The journal is kept in the visitor's browser (localStorage).
Philadelphia is traced from the 1776 street plan (`generatePhilly()`): Seventh to Front Street,
Mulberry to Spruce, the State House on Chestnut with its walled yard to Walnut, High Street's market
sheds and Court House, Christ Church, Carpenters' Hall, City Tavern, the Walnut Street Jail, the Graff
House and the Delaware wharves. Landmarks show a label nearby and a sourced fact card when tapped.
On screens 900px and wider the game fills the window with panels in a side column.
The other places are generated cities (`WORLDS` + `generateWorld()`): streets, water and blocks are laid out from a seed,
the hand-made scene is stamped in the middle, and buildings line every street frontage. Roofs over
stamped interiors hide when the player walks inside. Townspeople wander the streets. Zooming all the
way in switches to first-person.
Scenes are drawn in low-poly 3D with three.js (`timewalk/three.module.min.js`, r170, MIT license),
built from each scene's tile map.
The traveler creator ("You" button) saves gender, address, body, outfit, skin, hair and style
preset in the visitor's browser (`timewalk-traveler`). Style presets live in `STYLES`, with a `west`
and a `qing` look for each. The world map is baked into the page as an SVG path.

## Get Centered

`getcentered/` is an exact copy of the original game at `/getcentered/` (index.html, styles.css, script.js, favicon.svg). Drag the middle shape to center it between the other two; scores, average, high score and attempts are kept in the browser (localStorage).

## Ridgeback MX

`ridgeback/index.html` is a single-file side-scrolling motocross game drawn on a canvas (no server code, no dependencies besides Google Fonts). Riders switch between four lanes, take kickers, launch ramps, hills, tabletops and whoops, and must land with the bike matched to the slope or they crash. Turbo heats the engine; at 100% it shuts off for three seconds, and cooler pads reset it. Mud slows you and hay bales knock you off unless jumped. Three tracks, race (three AI rivals) or time trial, 1 to 3 laps. Best times, the saved custom track and the sound setting live in the visitor's browser (localStorage, `ridgeback.*` keys). Tracks are made of short sections (80 units). Ground pieces are whole elements 1 to 4 sections long (Kicker 2, Launch 3, Hill 4, Tabletop 4, Whoops 2) and start on the section you drop them on. Up ramp, Down ramp and Drop-off build raised decks: between an up ramp and a down ramp or drop-off, only the back two lanes are raised; the front two stay on the ground in front of the deck wall, and riders can't switch lanes between the two halves while they're at different heights. Mud, hay bales and coolers go in one lane of one section. The editor is visual: drag drawn pieces onto a live side view of the track, or pick and tap; arrow keys and Enter work on the track view too. Share codes start with `v2` (one token per section, `-` continues a piece, `F*6` is six flats); older tile codes still load and are converted. The page is full width. Mud is a puddle covering roughly the middle third of a tile. On phones held sideways the D-pad and Gas/Turbo sit on either side of the track view.

## Witch's Cottage

`witch-cottage/` is a 3D model and framing plan set for a 12 x 12 foot cottage, measured from stills of a half-inch-scale cardboard model. No build step; it uses three.js r170 from `timewalk/`.

- `cottage.js`: every size (`D`), every piece of lumber (`members`), the openings and the outside surfaces. Change a size here and both the 3D page and the plans follow.
- `main.js`: the 3D page. `OrbitControls.js` is from three.js r170 with its import path changed.
- `framing-plans.pdf` is printed from the same data. After changing `cottage.js`, run `node witch-cottage/plans-src/make-plans.mjs <folder>` (needs Playwright), where the folder holds `done.jpg` and `frame.jpg`, square screenshots of the Finished and Framing views for the first sheet. Bump the `?v=` numbers too.

## Ant Colony

`ant-colony/` is a side view of a leafcutter nest (*Atta colombica*) in Gamboa, Panama, in real time and real weather. No build step; it uses three.js r170 from `timewalk/`.

- `world.js`: the nest layout (chambers, tunnels, entrances), the carved-depth map the soil is drawn from, routes, and the fungus gardens. `DIGS` lists what gets dug next: one site takes about five real days, counted from the visitor's first visit (localStorage `antcolony.start`).
- `colony.js`: the ants. `think()` gives each job its next steps; `step()` walks them. Foragers pick a food source by scent strength (`scent`), which returning ants raise and time lowers.
- `events.js`: blossom, cave-in, sick garden, eggs, a death, parasitic flies, army ant raid. The first comes 35 to 60 seconds in, then one every 1 to 3 minutes.
- `ants.js`: the body is sculpted from blended shapes at load; the shader plants each foot while the body moves. `scene.js`: soil, ground, gardens, sky, rain. `light.js`: shared shader code. `main.js`: camera, controls, light from the sun and moon, drawing.
- `weather.js`: Gamboa's clock, sun and moon, and the weather from [Open-Meteo](https://open-meteo.com/) (free, no key, non-commercial), fetched every 10 minutes by the visitor's browser. If it can't be reached, the page says so and uses the last reading (under 3 hours old) or a typical day.
- Previews: `?at=14:30` sets the time in Panama, `?wx=code,tempC,cloud,wind` the weather (`?wx=95,24,95,20` is a storm), `?event=raid` starts an event (`bloom`, `collapse`, `sick`, `egg`, `funeral`, `phorids`, `raid`), `?test` gives `window.T`.
- Real: clock, sky, weather, daily foraging rhythm, rain shelter, outside refuse pile, soldiers meeting army ants. Simplified: about 390 ants instead of a million or more, an invented layout, and events far more often than in nature.
- Textures (CC0): Poly Haven red_mud_stones, red_laterite_soil_stones, dirt_floor, forest_leaves_03, lush_dirt_path (the forest), anthurium_botany_01, calathea_orbifolia_01, fern_02, weed_plant_02, dry_branches_medium_01; ambientCG LeafSet022. They are look-alikes, not scans from Gamboa.
- After a change, bump the `?v=` number on every import and link.

## Deploys

On every push, GitHub calls `https://williamcunningham.me/apps/deploy.php` (a signed webhook).
It downloads the repo zip and writes the files into `public_html/williamcunningham/apps/`.
The shared secret lives in `~/.apps-deploy-secret` on the server, outside the website.
An hourly cron job does the same copy as a backup. Each run writes `~/deploy.log`.

Webhook check: 2026-12-06 08:14

### Timewalk: cities from real map records
Paris is built from OpenHistoricalMap records of the Île de la Cité as it stood in 1776 (`timewalk/data/paris-1776.json`, fetched Dec 2026, CC0). Only streets and buildings with a start date at or before 1776 (and no end date before it) are used. Undated features are skipped because they're usually modern. River areas come from the dated water polygons. Churches in the records get a real church model aligned to their footprint: Notre-Dame is drawn as it stood in 1776, with twin flat-topped west towers, the west rose, three portals, lead roofs, flying buttresses, transept roses and the medieval crossing spire (removed 1786–92). Named buildings become landmarks, with facts built from their recorded dates. Gaps are filled by the period style rules, and the caption shows how many of each.

Coverage check (Dec 2026): Paris inner city has ~700 buildings and ~170 streets dated to 1776, mostly on the Cité. Plymouth has none. Beijing's records are 20th-century only. Philadelphia has ~50 dated streets but no buildings, so it stays hand-traced. The code can also query OpenHistoricalMap and Wikidata live for any city added to `GEO` without a saved file. Wikidata's query service was rate-limited to 1 request/min during this work, which is why landmarks come from the map records for now.

#### How Paris buildings are drawn
Every house is built from its own recorded footprint (no more square blocks). Facades follow the period rules: after the 1607 and 1667 Paris edicts timber fronts were plastered over, so they're lime plaster in buff and grey, with a shop or carriage arch at street level, three or four floors of small-paned casement windows (some with iron rails), then a hipped roof of flat clay tile or slate with dormers and plastered chimney stacks. Large lots and the Chapitre de Notre-Dame are drawn as stone hôtels with slate mansard roofs. Special models: Notre-Dame, parish churches (found by tag or by name: Église…, Chapelle…, Saint…), the Petit Châtelet (a gate with lodgings over the passage and two round flanking towers, demolished 1782), and Boffrand's Hôpital des Enfants-Trouvés (1746–48), with a pedimented centre bay. Individual facades aren't in any record, so their details come from these rules, not from drawings of each house.

## *Obor

`obor-2/index.html` modernizes William Cunningham’s original classroom multiplication game at `/obor/`. Both teams practice one shared factor for the whole game, draw random second numbers, earn and bank points, or lose unbanked points on an incorrect answer or Obor (safe first draw each turn, then a 3/16 chance per extra draw). Includes configurable ranges and winning scores, touch keypad, fullscreen and local game persistence. Uses the original mascot at `/obor/img/obor.svg`; no backend or external dependencies. Installable as an app (PWA): `manifest.json`, icons, and `sw.js`, which keeps a copy of the game so the installed app opens offline (bump `VERSION` in `sw.js` to clear old copies). Obor poses (`obor-point`, `-think`, `-hungry`, `-grumpy`, `-boo`, `-chomp`, `-cheer`.svg) are standalone animated SVGs built from the parts of `obor-body.svg`; the waving `obor-body.svg` is used only on the start page. Reaching the winning score plays the win scene (`playVictory`); add `?win` to the address to watch it without playing (`?win=Team name` tries a name). The preview never touches a saved game.

## Just Breathe (ambient)

`ambient/` is the Apps version of [Just Breathe](https://williamcunningham.me/apps/ambient/). It uses the original recordings under `/ambient/` on the same server and shares saved sound mixes with the original page.

Choose **Focus** to start the murmuration. Open **Landscape** to change scenes, set the height of the flock for each image, or switch the birds off. Tap the scene or move the pointer to reveal the controls. Escape closes the picker or returns to the mixer. The play button controls the birds independently of the audio. With reduced motion enabled the flock starts paused.

The motion uses a deforming 3D flock with individual wingbeats, rendered by Three.js r170 from `timewalk/three.module.min.js` with a Canvas 2D fallback. Three.js loads only when needed. The app keeps one resized custom photo in IndexedDB on the device and stores scene preferences in localStorage. **Remove photo** clears that saved image.

<details>
<summary>Built-in landscape assets and image generation prompts</summary>

These backgrounds were made with OpenAI's built-in image generator and encoded as WebP. The birds are rendered live.

**[Marsh at dusk](ambient/scenes/reedwater.webp)**

Use case: photorealistic-natural. Create a 16:9 wide, high-resolution 2048x1152 full bleed photograph as a background plate for a wildlife scene. A still, wide reed marsh on a winter evening, with one glimmering winding channel of placid water curving away into the distance through dark, sharply detailed golden reed beds, narrow silhouettes of a few bare old willows on the distant bank to the left. An expansive, luminous sky is the actual subject. The entire top 76 percent of the picture is EMPTY SKY from edge to edge, the far bank at the bottom quarter. Low lens at eye level. Sunset just after the sun dipped below the horizon, rose-gold and soft apricot light reflected on the water, a few fine drifting wisps of pink cloud near the distant horizon, fading upward into clean pale dusty blue, muted natural warm cinema film tones. Intimate, understated, real nature photography, great detail in the reeds in the lower corners, a clearly readable still landscape in a center crop. No visible sun, no birds or other animals whatsoever, no people, buildings, boats, artificial light, lettering, frames, or watermarks. Absolutely clear, vast mostly featureless luminous sky. No HDR, no digital painting, no lens flare.

**[Mountain mist](ambient/scenes/blue-ridge.webp)**

Use case: photorealistic-natural. A high-resolution panoramic 16:9 wide 2048x1152 natural landscape photograph. Fresh early blue hour above a misty Pacific Northwest mountain valley seen from a high viewpoint, successive overlapping blue ridges fading to distant snow-touched jagged peaks of the Cascades, layers of white fog between hills, dark individual pointed fir tree silhouettes on the nearest hillside at bottom right. Breathtaking big sky composition: 76% of the picture is open, pale misty luminous powder blue sky, very subtle high white filaments of cirrus feathers at left above the mountains, cooler bluish slate at the top of the frame. Faint touch of warm light on one distant peak. The highest distant peak is only just above the bottom quarter of the frame. Mountains are low along the bottom edge. Wide-open unobstructed sky the full width of the picture. A calm, restrained, lightly textured film photograph taken with a 50mm lens. Everything is real, quiet, and incredibly detailed. No birds or other animals anywhere, no people, no artificial light, no roads, no letters or logos, no borders, no garish color or HDR, no stylization.

</details>

## Ink & Stone

`ink-stones/` draws random pen-and-ink studies on a canvas (no server code, no dependencies). The same address always gives the same drawing.

- `stones.js`: the stones, plus the shared pen, hatching and contour tools (`InkStones.ink`).
- `trees.js`: `SPECIES` lists each tree and whether it's deciduous or evergreen, and `FORMS` holds its proportions. `scene()` arranges one tree or a group of four to six.
- `cat.js`: poses are built from rounded solids in `pose()`; `COATS` sets the markings.
- `scene.js`: picks stones or trees and finds the cat a spot: a level ledge on the stones, or the ground.
- After a change, bump the `?v=` number on the four script tags and in `regression.cjs`, then run `node ink-stones/regression.cjs` (needs `@napi-rs/canvas`).

## Prince of Wales Island

`prince-of-wales/` is a free-roam 3D game on the real Prince of Wales Island, Alaska: walk, drive a truck, paddle a canoe (no server code, no build step; three.js r170 is in the folder). It works with a keyboard and mouse or by touch.

- `main.js`: input, walking, cameras, boarding, travel, menus and saving (localStorage, keys start with `pow.`). Resolution drops by itself if the frame rate does; `?q=lo`, `mid` or `hi` picks a quality.
- `player.js`: you, seen from behind: one skinned mesh (`dress()` builds the clothes and pack, `JOINTS` the skeleton) and `draw()`, which walks, runs, jumps and swims it, with feet placed on the ground. On foot the camera sits behind your shoulder (`behind()` in `main.js`; `wall()` is what it can't pass through) and moves to your eyes for close work, fishing and the rifle (`near3()`), because tools are drawn at the eye. The View button swaps to first person for good (`pow.over`). `seeThrough()` in `gfx.js` thins leaves between the camera and you.
- `world.js`: loads map tiles and answers what is at a spot: ground height, road, trail, stream, lake, canopy. `worker.js` turns tiles into terrain, road, stream, tree and plant shapes off the main thread. `land.js` decides what to load as you move.
- `solid.js`: what you can't walk through. `push()` moves you out of trunks, walls, logs, boulders, the truck and the canoe; `move()` walks you in 7 cm steps so you slide along things and never skip past them; `stand()` lets you step up on or jump onto low things. Trunk widths are measured from the tree models (`trunk()` in `forest.js`). Leave room for new buildings in `SOLID` (cabin) or a relic's `solid` list.
- Brush that gives way: `brush()` in `main.js` keeps where you are and your last seven spots in `uBr`, and `shove()` in `gfx.js` bends leaves and limbs away from them, then swings them back. `uBd` keeps which way you were going at each spot, so everything there goes along with you. A bush leans as one piece from its base; a tree limb turns as one piece from the trunk (`aB` on each vertex says which limb it belongs to), so nothing twists.
- `gfx.js`: light, weather, fog, and the ground, road and water shaders. It also has the last color touch on every pixel and the bark, rock, log and house materials (`surfaceMat`, `houseMat`). `forest.js`: the twelve kinds of tree (`KINDS`, each at two levels of detail) and sixteen plants. `wildlife.js`: the animals: `spawn()` says where each one turns up, `LEGS` how close it lets you get. `rigs.js`: the truck and the canoe. `map.js`: the island map. `sound.js`: all sound (see below).
- Close-up trees and brush: `tex/twigs.webp` is a sheet of twigs, sprigs, fronds and leaves put together by `tools/leaves.py` from photo scans on Poly Haven (CC0): fir_tree_01, shrub_01, tree_small_02, island_tree_02, fern_02, nettle_plant. Within `fineR` of you a tree uses the detailed model (`limb()`: a wooden arm with twigs at every angle) and trades places with the simpler one dot by dot; past `nearR` it is a card. `shrub()` and `fronds()` build the brush. The scans are look-alikes shaped and tinted to the island's plants, not scans of those species.
- Bushes: `shrub()` in `forest.js` builds each one twice, a simple one and one with every sprig (`fineP`), which `refreshPlants()` hands to the few within reach. Forest blueberry (kind 2) is tall. Bog blueberry (kind 9.5) is low and grows in carpets on muskeg and high ground. Plant shares are in `UNDER` in `worker.js`; showy flowers are rare on purpose.
- Pond lilies: `lily()` in `worker.js` puts them in most small bog ponds and in coves on some lakes, none elsewhere. Which lakes have them is a guess; how much they cover follows the [2013 wetland survey of the island](https://accs.uaa.alaska.edu/wp-content/uploads/Amphibian_Survey_PrinceofWalesIsland_2013.pdf), which also gives the blueberry kinds by habitat.
- Chainsaw: `timber.js` has the rules (pick a tree, face cut, back cut, fall, limb, buck, split, load, haul, fuel, sharpen, save) and `lumber.js` the shapes (saw, maul, file, cans, stumps, rounds, split wood, sawdust). A cut tree is removed from its forest square by `thin()` and drawn on its own with shader clipping (`uCut`, `uNo`, `uKe`, `uWhip` in `forest.js`). Notch and hinge sizes follow OSHA's [notch](https://www.osha.gov/etools/logging/manual-operations/felling/cuts/notches) and [hinge](https://www.osha.gov/etools/logging/manual-operations/felling/cuts/hinge) pages. The saw is modeled on a Stihl of about 50 cc; Stihl has no part in this game.
- Compass: `compass.js` draws the strip at the top of the screen, with marks for the truck, cabin and canoe.
- Map loading: `keep()` in `world.js` loads map squares 2.6 km ahead of you every half second. `step()` in `main.js` holds you still if the ground under you has not arrived, because missing ground reads as sea level.
- Mouse: hold a button and drag to look. The menu can switch to pointer lock (`freeLook` in `main.js`). Without it, `swing()` keeps the camera behind you on the keyboard: A and D steer, holding S turns you around, and A and D sidestep while the mouse is dragging.
- Climbing: `crest()` in `solid.js` finds the top of a log, stump or boulder in your way, up to 1.45 m above your feet (`REACH`), and `climb()` in `main.js` moves you up over it. Anything taller makes you go around.
- Sound: every sound is a recording, played by `sound.js`; an animal with no recording stays quiet. `tools/sounds.py` makes the seamless loops and packs the short sounds into `snd/shots.mp3` (`snd/list.json` says where each one is). After changing one, bump `V` in `sound.js` and the `snd/` list in `sw.js`. Changes made to all of them: trimmed, filtered, evened out, looped. Sources:
  - From [Blanket](https://github.com/rafaelmardojai/blanket): rain by [Alex36917](https://freesound.org/people/alex36917/sounds/524605/) (CC BY 4.0), wind by [Felix Blume](https://freesound.org/people/felix.blume/sounds/217506/) (CC0), stream by [Gluckose](https://freesound.org/people/gluckose/sounds/333987/) (CC0), fire by [ezwa](https://soundbible.com/1543-Fireplace.html) (public domain).
  - From [Minetest Game](https://github.com/luanti-org/minetest_game): footsteps in grass, dirt, gravel and on wood, and knocks, by Mito551 (CC BY-SA 3.0); water steps by [AGFX](https://www.freesound.org/people/AGFX/packs/1253/) (CC BY 3.0); chopping by [Sheyvan](https://freesound.org/people/Sheyvan/sounds/476113/), snow by [Ryding](http://freesound.org/people/Ryding/sounds/94337/), sand by [worthahep88](https://freesound.org/people/worthahep88/sounds/319224/), rustle by [blukotek](https://www.freesound.org/people/blukotek/sounds/251660/), lapping water by [Yuval](https://freesound.org/people/Yuval/sounds/197023/) (all CC0).
  - From [OpenSFX](https://github.com/OpenTTD/OpenSFX): chainsaw by JFBSAUVE, edited by Janis Lukss (CC BY 3.0); falling tree by ecfike and cracking wood by fkurz (CC0). The idling saw is the same recording slowed and dulled.
  - From [Trigger Rally](https://trigger-rally.sourceforge.net/): engine (GPL 2 or later) and tires on gravel (CC0).
  - Bald eagle and ravens: National Park Service and Yellowstone sound library (public domain).
- Ground textures: `tex/ground_c.webp` (color) and `tex/ground_n.webp` (slope in red and green, height in blue) hold twelve square tiles, one above the other: moss, needle litter, rock, sand, pebbles, planks, grass, sphagnum, gravel, then furrowed, stringy and pale bark. `tools/bark.py` draws the three barks and must be run again after `ground.py`, and then `tools/scans.py`, which swaps nine tiles for photo scans (all CC0): from ambientCG Moss003, Ground048, Rock030, Grass004, Bark001 and Bark007, and from Poly Haven ganges_river_pebbles, rocky_trail and chinese_cedar_bark. It keeps each tile's average color, so the shader tints still fit. Moss, litter, grass, sphagnum and gravel are modelled in 3D in `tools/ground.html`, photographed from above with `node ground.mjs OUT`, and packed with `python3 ground.py`. They load with `?v=3`, listed apart from the other data in `sw.js`. `lay()` in `gfx.js` draws one layer. `cover.js` puts real 3D grass, moss, twigs, cones, leaves and stones within about 12 to 22 m of the player. The forest is a rainforest: `skyNext` in `season.js` keeps it raining or drizzling a bit over half of August and about four fifths of October, `uMi` in `gfx.js` is the mist and hill cloud, `uShade` the green light under trees, and `thick` in `land.js` is a second, simpler ring of brush past the detailed plants.
- `data/`: the island. 560 gzipped tiles of 4,096 m with 16 m height samples, a 64 m overview, and `meta.json.gz` (place names). Made by the scripts in `tools/`, so don't edit by hand.
- Two ways to play: "Live at the cabin" (survival, saved under `pow.camp`) and "Explore freely" (saved under `pow.at`). `camp.js` holds all of the survival game: warmth, food and energy (`update()`), what you can do where you stand (`acts()`), timed work (`play()`), fishing (`angle()`), cooking, sleep, the journal, skills (`SKILLS`; a level needs 30 x (level - 1)^2 points) and the plant notes (`PLANTS`). `cabin.js` is only shapes: the cabin, tools in hand and fish. The cabin's spot is `CABIN` in `world.js`, which also levels the ground there; `worker.js` keeps plants out of the yard. The cabin and the great-aunt are invented. Fish are the ones the Forest Service lists for Control Lake next door; keeping limits are the state's for the Thorne River drainage (trout 14 to 22 inches, 2 a day); berry months follow the SEARHC traditional foods guide.
- `tools/`: Python that builds `data/` from USGS elevation, water, roads and trails (Alaska DOT and Forest Service lines), Meta/WRI canopy height, ESA WorldCover, Sentinel-2, Overture buildings and the Forest Service Prince of Wales Existing Vegetation map. Order: `dem`, `chm`, `s2list`, `s2`, `ov`, `vec`, `veg`, `veg_r`, `veg_h`, `pack`. `animals.py` sculpts `data/animals.bin`; `plants.html`, `plants.mjs` and `plants.py` draw `tex/trees.webp` and `tex/plants.webp`.
- Plants: every 16 m sample carries its mapped stand type (`VEG` in `world.js`). `MIX` in `worker.js` is the tree mix for each type and `UNDER` what grows beneath it. Species come from the map's class definitions and iNaturalist sightings on the island; the exact shares inside a type are estimates. Trees and plants are drawn as mid-August; `FALL` in `forest.js` and the shaders in `gfx.js` turn them through the fall.
- Real: terrain, water, roads, trails, forest height, building locations, forest and plant types, and which animals live in which habitat. Made up: the exact spot of each tree, plant and animal, house looks, and which roads are paved (guessed from road class).
- Add `?test` to the address to get `window.pow` for driving the game from a script.
- After a change, bump the `?v=` number on every import, link and file load so browsers fetch the new files together.
- Building, the great-aunt's notes and tarp camping: `home.js` holds the rules (its `HOME` methods are mixed into `Camp` at the end of `camp.js`), `build.js` holds the shapes, `PROJECTS` (boards and Building level for each) and `DOCK`, and `aunt.js` holds her signs, notes and the 13 `MARKS`. She and her notes are made up; every mark is a real spot picked from the map data (berry-type stands, creek mouths, tall canopy, pink salmon creeks, summits).
- The calendar and fall: `season.js` is pure math for the date (`cal` = days since August 15 of year 1; each night's sleep is one day, and "Let a week go by" is seven), sun, temperature, storms, snow line and tide. The tide is built from the main tidal parts and tuned to NOAA's averages for Craig (station 9450551), so it is right on average and is not a tide table. The calendar runs all year and rolls into the next. Monthly temperatures follow the Klawock airport normals. `fall.js` holds the rules for the smokehouse, alder, rifle, deer, storms and visits (its `AUTUMN` methods are mixed into `Camp` after `HOME`). `shore.js` is beach finds and tide pools; its ten animals are ones people have recorded on the island. `people.js` is Dale, the neighbor, who is made up. Deer rules in the game (bucks only, four tickets) follow the state's Unit 2 rules.
- Winter and spring: `winter.js` (its `WINTER` methods are mixed into `Camp` after `AUTUMN`) works out snow depth, lake ice and a slow cold/warm swing hour by hour, and holds the trapline, furs, track reading, ice safety and spring foods. Open seasons are the state's for Unit 2 (marten and mink December 1 to February 15). Catch odds, ice growth and where animal trails run are estimates. The four `line` marks in `aunt.js` were picked from tall trees beside creeks in the map data. `snow.js` draws flakes and prints. Snow on the ground, roads, trees and cabin comes from `uSnow` (snow line in metres) and `uPack`; lake ice is `uIce` in the water shader.
- Old places, people and buildings: `spots.js` lists every fixed spot (`world.js` flattens the ground there, `worker.js` keeps trees and brush off it). `relics.js` builds the shapes, one function per place in `MAKE`. `places.js` (its `PLACES` methods are mixed into `Camp` last) holds the History skill, sketching (`sketchOf()` renders the model and turns it into a pencil drawing), reporting to Nora, the neighbors (`WHO`), their jobs (`JOBS`), the quick drive between towns (`townCard()`), and the map pins. Saved in `old`, `work`, `worked` and `jobs`.
  - Real: the Whale House and El Capitan Cave are at their published coordinates, and Klawock and Hydaburg have their totem parks (21 poles each) in town. The poles are plain stand-ins on purpose: the carvings and stories belong to Haida and Tlingit families and are not copied. The people, and every old place's spot, are invented. The stake trap, peeled cedar and cave bones have no spot in the code: each game picks its own near the player (`seek()`), so the game can't point anyone at a real one.
  - Sources: [Whale House](https://sah-archipedia.org/buildings/AK-01-SE064) and [Kavilco](https://www.kavilco.com/heritage-foundation/history-of-khhf/), [Hydaburg Totem Park](https://www.nps.gov/places/hydaburg-totem-park.htm), [Klawock](https://en.wikipedia.org/wiki/Klawock,_Alaska) and [its cannery](https://alaskahistoricalsociety.org/alaskas-first-cannery-klawock/), [El Capitan Cave](https://www.fs.usda.gov/r10/tongass/recreation/el-capitan-cave-interpretive-site) and [its bears](https://www.gi.alaska.edu/alaska-science-forum/bygone-bears-prince-wales-island), [floating fish traps](https://alaskapublic.org/news/2013-10-30/new-book-chronicles-history-of-alaskas-salmon-traps) and [how they were built](https://spo.nmfs.noaa.gov/sites/default/files/legacy-pdfs/leaflet611.pdf), [stake traps](https://www.fs.usda.gov/r10/natural-resources/arch-cultural/port-camden-fish-trap), [peeled cedars](https://www.juneauempire.com/news/resilient-peoples-and-placemonument-trees-and-cedar-stewardship-on-the-tongass-national-forest), [Salt Chuck mine](https://dec.alaska.gov/spar/csp/sites/salt-chuck), [Hadley smelter](https://archiveswest.orbiscascade.org/ark:80444/xv36703), [Thorne Bay](https://explorenorth.com/alaska/history/thorne_bay-history.html), [A-frame logging](https://akforest.org/wp-content/uploads/2023/06/Alaska-Timber-Industry-History.pdf), [Wolf Creek Boatworks](https://krbd.org/2020/05/04/tongass-land-swap-imperils-historic-boatworks-on-prince-of-wales-island), [what to do with a find](https://www.fs.usda.gov/r10/natural-resources/arch-cultural).
- `manifest.json`, `icon-*.png`, `sw.js` and `pwa.js` make it a Home Screen app. `sw.js` saves the game, the textures and the map around the cabin for playing offline; map tiles are saved as they're visited, and the Menu can save all of them. Files with a `?v=` never go stale, so **when you bump `?v=`, bump `CODE` (or `DATA`) at the top of `sw.js` too**, and add any new script to its list. Safari and the Home Screen app keep separate saves; Copy my game and Paste a game in the Menu carry one across.

## Old Growth

`old-growth/` is a 3D adventure about the Prince of Wales flying squirrel (no server code, no build step; three.js r170 and the Spectral font are in the folder). The salmon haven't come and the river has vanished; a dipper leads the squirrel through five places to find it: forest, dry river, marble mountain, cave, beach. Play it with a phone held sideways, or with a keyboard and mouse.

- `main.js`: input, menu, loading, saving (localStorage, keys start with `og5.`) and the main loop. Resolution drops by itself if the frame rate does.
- `story.js`: what happens in each place, in order: every line of text, the bear, the eagle, the flood, the salmon run and the ending.
- `mover.js`: how the squirrel runs, climbs, leaps, glides and swims, and the follow camera.
- `looks.js`: the light, fog and color of each place. `place.js` loads and draws a place, `gfx.js` holds shared shader code and the final image pass, `water.js` the water.
- `squirrel.js` and `beasts.js`: the animals. `sound.js`: all sound (see below).
- `lv/*.pack`, `*.pack`: the sculpted places and animals with their baked light, gzipped. They are made by Python tools kept outside this repo, so don't edit them by hand.
- Add `?test` to the address to stop the loop and step it from a script.
- After a change, bump the `?v=` number on every import, link and file load so browsers fetch the new files together.

## Dead Drift

`dead-drift/` is a top-down dry-fly fishing game (no server code, no dependencies; the National Park font is self-hosted in `fonts/`, OFL license).

- `sim.js`: the river, line and trout, with no drawing, so it also runs in Node. `makeRiver(seed)` solves flow around banks and boulders on a 10-unit grid. The fly line is 40 linked points carried by that current; drag is how fast the line pulls the fly relative to the water under it. `judge()` decides takes and refusals (`need` is how close the fly must match, `tol` is how much drag a fish accepts; bigger trout are fussier). Flies, insects and seasonal hatches are in `FLIES`, `BUGS` and `SEASONS`.
- Rivers: `RIVERS` in `sim.js` holds ten named rivers and six creeks (speed, boulders, width, species, fussiness, drag tolerance, water color). Their water is seeded from the river id and run number, so a river looks the same every visit; the fish are random. They're picked from the start screen or the Menu (`travel()`), and moving mid-day costs time and freezes that day's today's-water score. Today's water passes no river, so its daily seed is unchanged.
- Hatches: `makePlan()` in `sim.js` draws each day's three to five hatches from its seed. `HATCH` says which bugs each water is known for by season, `SEASONS[..].fit` when in the day each one flies, and gray days favor olives. `box` is the ten flies packed for the season. The plan also picks the fly you start with, and `freshSeed()` won't open two days running on the same bug or fly.
- Lane Spring (`lane`): `first` overrides a river's first run (`stretch()`). There it's the spring itself, a hook-shaped channel beside Little Piney Creek, from aerial photos and the USGS map (north is right). `makeLoop()` in `sim.js` builds it from the center line in `HOOK` and solves the current around the bend; `paintHook()` in `scene.js` paints it. You fish the outgoing arm from the point between the two. The other runs are the creek (`littlepiney`).
- Fish portraits (`fishart.js`): painted per pixel in three passes: skin color, surface shape (scales, jaw and gill bones, eye), then light. Head proportions (blunt snout, eye 40% down, mouth running back past the eye) are measured from photos; the points are in `mo`, `up`, `pre`, `ex`/`ey`. `fin()` rasterizes a sheet of branching, see-through rays. `skin()` squeezes a portrait into the texture for the leap. Pictures under 560 px are drawn larger and shrunk; `lazy` ones are painted one at a time after a screen opens.
- Fish: `makeFish()` picks each day's lies at random from the better 62% of the water, weighted toward the best, so they aren't in the same places every visit. Legends (`LEGENDS`) move between the tested lies in `at`.
- Eagle Creek (`eagle`) is the outlet of Luck Lake, Prince of Wales Island. Its first run is always the lake outlet (sand beach, lily pads, gravel trail), painted in `paint()` and `rainforest()` in `scene.js`. `by` on a river changes its fish by season (`inSeason()`): `bigSp` is the species of the best fish, `bigOdds` how often. `rainy` makes gray days and showers more common, and `not` on a legend lists seasons it's away. Tannin color, visibility, pools, steelhead sizes and run timing come from ADF&G Fishery Data Series 09-14; the plants are typical of the island, not surveyed there.
- `art.js`: flies and the insects they copy, painted hair by hair on a canvas (hook, dubbing, hackle, wings), trimmed to fill their frame and cached as images. `Art.fly(id, true)` is the natural insect. Drawn ahead of time by `warm()` in `game.js`.
- Messages (`game.js`): everything the game says in play goes through `float()` (a result, which also rings the fish) or `coach()` (a tip) and shows in one spot, `#coach`, one at a time. The first sentence is the big line, so lead with what to do. In a fight `#tension` does all the talking: `todo()` while you're learning, `B.word()` after.
- Thumbs (Controls in `game.js`): every touch is kept in `touches`, and the newest one that means something is `ptr`, so a thumb resting on the glass never casts, lifts the fly or blocks the other hand. The cast target sits 72 px above the thumb, mends and turns need a real swipe, and sliding back onto the angler cancels a cast.
- Left-handed (`save.left`, `setHand()`): CSS mirrors the whole canvas, `loc()` mirrors touches, and the game canvas's `fillText` turns words back around. Drawing code needs no changes, but any text that says left or right has to check `save.left`.
- Panels share one frame in `style.css`: `.dh` (title, optional `.seg` filter, close), `.db` (body). Icons are `<symbol>`s at the top of `index.html`. The fly box, How to play and the trout page of the logbook are sized to fit without scrolling on a phone held sideways.
- `fishart.js`: trout portraits painted per pixel from the fish's seed (species ramps, spots, fins, `albino` and `piebald`), used on the catch screen and in the logbook. Strains and crosses (McCloud, cutbow, tiger, Apache, Gila, greenback) borrow a base fish with `like`; `mix` in `RIVERS` puts each in its own water. Odds of an odd-colored fish are in `morphOf()` in `sim.js`.
- `scene.js`: the still landscape, painted once per run. `LANDS` has one entry per river (keyed by river id, `def` for today's water): ground colors by season, how much snow it gets, rock, gravel, trees, bushes and `extras`, the landmark functions near the end of the file (limestone bluff, spring pool, barn, granite domes and so on). `wildlife.js` still goes by the river's `land`.
- `nature.js`: trees, rocks and logs. Each is a height map (leaf clusters on boughs, twigs on branches, worn stone, a tapered trunk) lit from the upper left with its own shadows, so every seed is a different individual. `FORM` in `scene.js` says how each kind grows; `VAR` is how many individuals are painted per kind, and `put()` mirrors and stretches them for more.
- `thumbs/`: the river-picker pictures, painted from the real scenery by `make-thumbs.py`. Rerun it and bump `?v=` in `thumb()` after changing a landscape.
- `wildlife.js`: bank animals, swimmers, birds and insects. Scale: every animal has its real length in inches (`in`), and `S.drawn(inches)` in `sim.js` turns that into size on screen for them and for the trout alike, so nothing can be drawn bigger than an animal that's longer than it. The animals themselves are drawn by the two files below. `tread()` plants feet on the ground so they never slide, `flush()`, `liftOff()` and `comeDown()` are ducks leaving and landing. On a slow phone `body()` redraws a crowded herd a little less often. `REGION` lists who lives where, `not` lists seasons they're away. One visitor or small group shows up at a time, with a quiet gap after (`next` in `step()`). First sightings go in the logbook (`seen`).
- Loading screen: `#load` in `index.html` and the end of `style.css`. Painting a river ties the page up for a second or more, so it moves by transform and opacity alone, which keep going without the page. In `game.js`, wrap anything that paints a river in `load(words, river, season, work)`. `load-trout.webp` is twelve beats of the game's own trout. If the thumbs' `?v=` changes, change it in `load()` and in `index.html` too.
- When a computer's graphics restart, every canvas comes back blank. `lookAtRiver()` in `game.js` notices, keeps the day in `sessionStorage`, reloads, and `comeBack()` picks up where it was.
- `beast.js`: a small 3D painter. An animal is a set of tapering tubes in real inches (x to the nose, y to the side, z up), seen from straight above, with fur or feathers, sunlight, its own shadow and a waterline. `bodies.js`: the sculptures and their poses: `FOUR` (four legs), `WALK` (walking birds), `SWIM`, `FLY`, plus the frog, turtle, dipper and hummingbird. A new animal needs an entry there and one in `wildlife.js`.
- Slow devices: `watchSpeed()` turns off soft shadows, then lowers sharpness.
- Controls: only the fly button and Menu sit on the river, in the top corner, and the fly button hides from the cast until the line is back in. Everything else happens on the water: press to cast, `swipe()` (finger or mouse) to reach while the line is in the air or mend once it's down, tap to set the hook, hold to pull. `settled()` ignores presses for a moment after a fish gets away so a stray tap can't cast or open the box. Sound, next run and changing rivers are in the Menu; the hatch is at the top of the fly box.
- Feel: `buzz()` vibrates on Android for a take, just before and all through a run, and when the tippet snaps. Safari has no vibration; iOS 17.4 to 26.4 let a page flip a hidden switch (`#hap`) for a tick, and from 26.5 only a real tap works, so `#tick` covers the screen during a take. `jolt` shakes the picture for everyone unless reduced motion is on.
- Light and weather: `makeSky(seed, season)` in `sim.js` decides the day (clear, gray, or a shower that moves through; snow in winter), `boldness()` is how much clouds, rain, low light and a thick hatch relax the trout. `sky.js` only draws: slow parts (sky color, tree shadows, sun glow) are baked into the cached river picture by `bake()`, the rest is per frame. Rain switches the hatch to olives.
- Hatches: `hatchLevel()` builds from a few bugs to a peak and tapers. Above .62 extra trout (`fish.extra`) come up.
- Big fish: when a river's best trout looks at the fly, `stepCam()` zooms in and slows time (not with reduced motion). `world()` and `toS()`/`toW()` include the camera.
- Fights: besides runs, trout jump, just for show (`leap()`, `spine()`, `drawJump()`: slices of `Fish.skin()` bent along a 3D arc seen from above) and big ones bolt for a boulder or log (`coverFor()`; swipe away to turn them, `steer()`).
- Legends: one named trout per river in `LEGENDS` (`sim.js`), always on run 0 at `at`, feeding only in its own conditions (`legendUp()`). It refuses the last fly it turned down or broke off on, turns down most good drifts, and is gone for the day after three looks or one break-off. Progress is in `save.legends`.
- Night: season key `night` (summer scenery, 9:30 pm to 2:30 am), from the river list or Stay after dark. The mouse replaces the trico in the fly box, and drag doesn't hurt it.
- Challenges: `?c=river.season.seed.score.fish` (`duelLink()`, `readDuel()`). Everything random about a day's fish, weather and hatch comes from `game.seed`, so keep new randomness seeded too.
- Icon: the moment before the take, in flat geometric color: rings centered on the fly, a trout that changes tone where they cross it, orange for the fly only. Every icon file is drawn by `make-icon.py`; run it after changing the art, and bump `?v=` in `index.html` and `manifest.json`.
- Look: flat color, no textures. Panels are `--deep`, buttons `--mid`, the main action `--set` (yellow); `--paper` tiles sit only behind flies and fish. The start screen is type straight on the river. The flies in `art.js` are bold, outlined drawings so they read at thumb size.
- Polarized glasses: on phones, tilting forward or back from how you're holding it (`rest`, which follows you slowly) raises `clear`, which fades the glare sheets, brings up the riverbed and firms up the trout. iPhones need a tap and a yes first (`dGlass`, then `save.glass`). Computers get a fixed `clear`. Test with `__dd.tilt(degrees)`.
- Walking: drag the angler (or A and D). A hint beside him fades after a few seconds and stops appearing once he's been dragged (`tips.drag`).
- `audio.js`: every sound is synthesized with Web Audio (no recordings). Water is thousands of short bubble chirps whose level follows the river's speed; `CAST` lists which birds, insects and animals call in each season and at what time of day. The start screen, Menu and M turn it all off.
- `angler.js`: the angler, rod, reel, line, leader and tippet (drawing only; the line's physics and `rodTip()` stay in `sim.js`). He's a height map (`bake()`, one outfit per season in `WEAR`) plus two jointed arms, relit from the upper left by `paint()` only when he turns or moves. `rodCurve()` bends the rod for the cast, a mend and a fight; `airLine()` unrolls the loops of the back cast and forward cast inside the same 1.15 seconds a cast has always taken. Heights (`e`) lift things up the screen and push their shadows away, as with a leaping trout. The rod is a green trophy-cup-era Winston: burgundy tipping, cork, burl seat.
- `game.js`: rendering, input, sound, the day clock and the logbook. `DAY` is the length of a day in seconds.

On phones the game always plays in landscape (see `#turn` below), and the `short` class fits the layout to the short screen. Android goes full screen and locks to landscape when a day starts; iPhone has no full-screen API for pages, so `manifest.json` and the Apple meta tags let it run without the address bar from the Home Screen. On a phone's first visit `openInstall()` shows a full-screen Add to Home Screen page: a real install button when the browser fires `beforeinstallprompt` (Chrome wants a tap and 30 seconds on the page first), drawn steps otherwise (`steps()` picks them by browser and iOS version: Safari 27 uses the three-line menu left of the address bar, Safari 26 the three dots, Chrome its Share button, and all hide Add to Home Screen behind View More), and a copy-link button inside in-app browsers. Dismissing it is remembered (`noInstall: 2`); a link on the start panel reopens it. iOS ignores the manifest's orientation and always animates its own rotation, so an upright phone shows a "Turn your phone sideways" screen (`#turn`, game paused) and the phone's rotation does the rest. The stage is only turned with CSS for people whose rotation is locked, via the button on that screen (`sideways` in saved data, cleared as soon as the phone really rotates). `html.app` is 100vh to close a gap iOS leaves under installed apps.

Today's water is seeded from the visitor's local date and uses the real season; named rivers let you pick the season. The logbook, bests, tips seen and sound setting are in localStorage (`deaddrift.v1`). Add `?debug` to the URL to expose `window.__dd` for testing. After changing a file, bump its `?v=` number in `index.html`.


## The Hours Between

`hours-between/` is an original first-person narrative mystery set in New York in 1942, inspired by American urban realist painting. Chapter I is playable start to finish, with five environments, a cinematic opening, a notebook, branching dialogue, three chapter endings and automatic local saves. Uses the shared local Three.js r170 from `timewalk/`. No backend, keys, build step or external service. See `hours-between/README.md` and `hours-between/DEVELOPMENT.md` for test, maintenance and continuation instructions; `cd hours-between && npm test` runs story regressions.

## Half and Half

`half-and-half/` is a 3D slicing game (no server code, no build step; it loads three.js r170 from `timewalk/three.module.min.js`). Lay one line across a food, cut, and two scales weigh the halves. Inspired by the slicing game on the German show Schlag den Henssler.

- `foods.js`: the five foods in `FOODS`. Each is a lumpy tube built from a seed (`build`), with a painted inside (`face`), so shape and weight change every game.
- `cut.js`: splits the mesh along the cut and measures the real volume of both sides. Weight is volume times one density per food; salt and stems weigh nothing.
- `main.js`: aiming, the cut, the scales and the game flow. `sound.js`: sounds made with Web Audio.
- Score per food: 100, minus one point for every 0.1% away from 50%. Five foods, 500 at most.
- Challenge links (`?c=<seed>-<score>`) give the next player the same five foods. Changing a shape in `foods.js` changes what old links show.
- Best score and the sound setting live in the visitor's browser (localStorage, `halfandhalf.*`).
- After a change, bump the `?v=` numbers in `index.html` and at the top of `main.js`.
- The typeface is Archivo (SIL Open Font License, `archivo-LICENSE.txt`).
