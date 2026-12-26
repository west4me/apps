# The Hours Between

A first-person narrative mystery set in a fictional New York neighborhood, October 1942. Inspired by the emotional language of Edward Hopper's urban paintings, but with original Three.js environments, full volumetric characters with painterly material artwork, story, and sound. No painting image is used as a texture or background.

## Current checkpoint (0.3.0, December 26, 2026)

**Chapter I: The Letter is playable from beginning to end.** This is the foundation of the planned full night, not the finished 3–5 hour game.

- A wordless cinematic begins across the street and moves inside the diner to Thomas's seat.
- First-person movement and looking, click/keyboard interaction, accessible scene-object menu, touch controls, original sound effects.
- Five navigable spaces: Phillies diner, street, Marlowe lobby, Room 12, Hale Printing.
- Evidence notebook, story clock, conversation choices, and three chapter outcomes.
- Autosave in localStorage (including ending); no accounts, personal data, backend, API key, downloads, or CDN.
- Thirty-six dependency-free regression cases covering story, navigable geometry, anatomical meshes, seated/standing shoe contacts, ceiling clearance, and locally hosted image assets. A non-WebGL fallback preserves all story interactions, without the 3D experience.

## Run

From the **repository root**:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/hours-between/. Do not open the HTML via file://; module imports need HTTP.

Deployed under https://williamcunningham.me/apps/hours-between/ through this repository's existing webhook and cron system. The only shared dependency is the already-hosted, MIT-licensed Three.js r170 at `../timewalk/three.module.min.js`. Do not delete or relocate it without replacing this import. No build step.

```sh
cd hours-between
npm test
```

## Layout

| File | Responsibility |
|---|---|
| index.html / style.css | Minimal diegetic-inspired overlay, responsive controls, dialogue, notebook, chapter ending |
| js/world.js | Original procedural geometry, materials, scene composition, hotspots, camera, spawn points and collision boundaries |
| js/figures.js / js/anatomy.js | Full 3D clothed/posed characters, sculpted garments and anatomical heads adapted from MakeHuman CC0 geometry |
| js/diner-layout.js | Shared physical dimensions and collision for floor, door, counter and seats |
| js/art-pass.js | Directional brush treatment, contact occlusion, color grading, and subtle practical-light halation |
| assets/ | Original generated character, material, and evidence art as compressed local WebP files |
| js/story.js | Pure state machine, interactions, choices, clues, access gates, clock, save validation, chapter outcomes |
| js/main.js | Browser orchestration, input, camera control, scene transitions, menus, autosave |
| js/audio.js | Opt-in synthesized room tone, ringing phone, footsteps (no music) |
| tests/*.test.mjs | Dependency-free story, movement, character geometry, clearance, and asset regression tests |
| DEVELOPMENT.md | Story bible, design priorities, remaining scope, QA checklist, continuation instructions |

## Player controls

Drag to look; WASD to move; arrow keys to turn/look; E to interact with the nearest centered object, or click it. Look around lists all discoverable objects in the current scene and provides an accessible alternative to aiming. J opens notebook, Escape closes dialogues/menus or pauses. Touch devices have a movement pad and drag-look. Sound is opt-in. The clock advances for story actions, not real time, so there is no urgency penalty for reading.

## Save compatibility

Save key: `hours-between.save.v1`; schema version: 1. Keep existing clue IDs and place IDs stable. If extending the story, migrate the save schema explicitly and maintain old progress. No save is written until the game actually starts. "Begin again" explicitly confirms reset. Version static asset URLs when releasing a new build. The non-mutating `?preview=1` URL displays the opening composition for visual QA without loading or writing a save.

## Tests and limitations

The Node suite verifies gates, alternate key route, evidence ordering and idempotency, all chapter endings, invalid choices, cross-location actions, save recovery, spawn points and movement bounds. The equivalent of the optional Playwright smoke path was manually exercised on the live site in desktop Chromium, including all five locations, ten notebook entries and one ending. The script at `tests/browser_smoke.py` is available for a future automated browser environment (installation instructions are in its docstring). It is not a substitute for visual, browser, input, or device testing. The game uses fully volumetric 3D characters in every scene and angle. The previous painted actor billboards were removed after visual review; portrait images remain in the dialogue and old atlases are retained as design references, not rendered in the world. Original environment artwork is texture-mapped onto continuous geometry. It is not a flat image or a copy of Hopper’s painting. Full voice work and later chapters remain future work.

## Character geometry attribution and art QA

`js/anatomy.js` contains an indexed head-and-neck subset of the [MakeHuman core base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj) (CC0, source blob d26635e9326e3cca30778fd7b9c00062b03cce09). Head shapes, pigments, hair, hats, clothes, arms, hands, shoes and poses are customized for the game's fictional characters. All visible character bodies are clothed and three-dimensional. No protected recording or painting is embedded.

When running locally, open `hours-between/tests/art-review.html?view=side` to inspect the original problem angle. Other views: `rear`, `front`, `door`, `service`, `head`, `opening`. The harness never reads or modifies game saves. Review these angles before approving future geometry or material changes. Browser/phone performance and user approval of the painterly art direction remain separate from passing the tests.
