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

## Subaru Finder

`subaru-finder/api.php` searches live dealer inventory through the MarketCheck
Inventory Search API (free plan: 500 calls a month) for used and certified Subarus
within 35 miles of Columbia (65201) with 100,000 miles or less (the page shows 50,000 or less
by default). Each car's equipment list is looked up once (one call per car, up to 30 per search)
and saved by VIN in `subaru-finder/cache/features.json`; results are cached in `subaru-finder/cache/`
(created on the server, not in git) for a day. `api.php?refresh=1` searches again if
the cache is more than 30 minutes old; `api.php?status=1` shows setup and calls used.
It stops at 450 calls a month so the free plan never runs out.

The API key lives in `~/marketcheck-key.txt` (or `~/.marketcheck-key`) on the server (home folder, outside the
website), one line, nothing else.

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

## Deployment Test

`deployment-test/index.html` is a standalone mobile-friendly deployment smoke test with build identifier, browser clock and click counter. No dependencies, server code or stored data.

## Obor 2.0

`obor-2/index.html` modernizes William Cunningham’s original classroom multiplication game at `/obor/`. Both teams practice one shared factor for the whole game, draw random second numbers, earn and bank points, or lose unbanked points on an incorrect answer or Obor (safe first draw each turn, then a 3/16 chance per extra draw). Includes configurable ranges and winning scores, touch keypad, fullscreen and local game persistence. Uses the original mascot at `/obor/img/obor.svg`; no backend or external dependencies.
