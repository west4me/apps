# Continuation handoff | The Hours Between

## Core vision

The player is Thomas Mercer, the solitary man at the diner counter. From a street-side view of the lighted diner, enter his perspective, then discover the lives outside that composition. The world should be still, warm, lonely, human, and deliberate, not a shooter or a jump-scare horror game. The final full-game shot should pull back to the street at dawn; the people in the window reflect the player's choices.

Do not treat the opening as a separate menu or a gallery of paintings. The player should enter a continuous place. The current original corner diner borrows broad composition principles (lighted glass, counter, night, isolation) without embedding the original art. The scene is intentionally geographically fictional.

## Character bible

- Thomas Mercer, 47, former Western Union telegraph operator; now building superintendent. Divorced. Quiet, ashamed of having stopped asking questions. Daniel disappeared eleven years earlier. Player.
- Daniel Mercer, younger brother. Investigated 1931 workers' disappearances and falsified notices; fled when he became a target. The phone call is his voice. Not yet physically seen.
- Eleanor Vale, red dress. Missed her train, chose to stay. Helped Daniel stay hidden. Leaves a hotel key and eventually returns.
- Arthur Bell, retired newspaper photographer. A photo was cropped and suppressed; he hid the negative. His complicity parallels Thomas's.
- Frank, overnight diner attendant. Knows the neighborhood. Familiar, matter-of-fact; no grand villain monologue.
- Whitlock, district supervisor, visible in the uncut photograph. Do not yet settle the question of what he did or why; testify with evidence.

## Chapter I: The Letter (implemented)
1. 1:17 a.m. Phillies. Read letter, wait/talk, telephone rings at 1:23.
2. Daniel warns Thomas not to go home. Eleanor disappears and leaves key.
3. Cross the street to the Marlowe; room 12 contains receipt, photo, note.
4. Hale Printing holds original 1931 telegram and negative.
5. Return to Phillies. Arthur admits the publication was suppressed; Eleanor identifies Pier 16. Thomas chooses company, solitude, or inaction.
6. Pull out to street view. Chapter I complete. Continuation point is Pier 16.

## Next chapters (not implemented)

**Chapter II: The Landing.** Build a short street route to the river, ferry shed, waiting room and pier. Continue directly from each chapter outcome. Daniel is alive; meeting him should feel uncertain and intimate rather than like an exposition dump. He shows where the undelivered notices led. He needs the original and a witness. If Thomas left it with Arthur, the meeting is delayed or requires a different route. Eleanor/Bell trust affects availability of corroboration (trust values already exist).

**Chapter III: The Addresses.** Return by way of apartment windows, a closed movie house, and a newspaper office. Use fragments of Thomas's remembered workroom to compare original notices and duplicates. Choices about confronting Whitlock's contact, documenting names, and protecting vulnerable witnesses.

**Chapter IV: Morning.** Resolve what Thomas does with the evidence and whether he reconciles with Daniel. Return to the diner near sunrise. Change exterior light, character seating and dialogue to reflect choices; camera reverses the opening. No score; endings preserve ambiguity but reward paying attention and empathy.

## Visual production priorities

- Refine the face meshes, hair, folds and hands, and model more irregular silhouettes. Keep quiet character movements small, expressive and intentional.
- Improve the original diner composition, add subtle curved architecture and reflections, refine storefront glass, window reveals, hand-painted surfaces and atmospheric street lights. Avoid modern signage, cars, gear or a generic cyberpunk palette.
- Add cloth and handwritten texture variation by upgrading procedural textures or commissioning original assets. Use the game's actual rendered frame as the website card when possible.
- Use diegetic sounds: room tone, coffee, clock, steps, distant train. No continuous score. All sounds must be original or licensed for this project.
- Add animation for Frank wiping counter, Eleanor rising, Arthur folding newspaper, and passing silhouettes. Current steam is intentionally subtle.
- Strengthen mobile performance on real iPhone/Android; test Safari/WebGL2 and desktop browsers. Maintain keyboard and non-WebGL story alternatives.

## QA and technical checklist
- Run npm test in this folder. Add a test for every new progression gate and save migration.
- Start clean; play Chapter I from cinematic to all three endings. Test closure of dialogue at every point, clicking objects and Look around, route backtracking, lock gates, no-WebGL fallback, persistence and new game confirmation.
- Check opening at 16:9 and portrait; verify camera enters Thomas's seat without looking through geometry. Inspect every space and HUD at mobile/desktop. Check performance, focus, accessibility, mute toggle and reduced-motion mode.
- Validate direct URL and Apps listing after deployment. Update status in this file with findings and new commit.
- Use atomic commits, do not change shared deploy configuration or other apps.
- Keep state/story separated from presentation. Add location hotspots to world.js and matching action IDs to story.js. Add fallback names in main.js. Move to a single data registry if the location count grows.
- Add browser automation (Playwright) when a real browser runtime is available. The local shell environment at checkpoint had a Chromium launcher but no browser binary, so the Playwright smoke script is not locally executed. Its equivalent walkthrough was performed via the live cloud Chromium browser; see QA findings below.

## Resume from here

Use this folder as the source of truth. Read README.md, then this file, then js/story.js. Run tests before modifying. Start with the next highest visual issue from live QA or implement Chapter II. Do not rebuild the project from scratch. Preserve existing user save and the web deployment path.


## Live QA findings and status (2026-12-26)

- Public app path and catalog card verified: https://williamcunningham.me/apps/hours-between/ and https://williamcunningham.me/apps/.
- Initial live render exposed a JavaScript name collision (`function window` shadowed the browser global). Fixed in the second commit, then confirmed actual WebGL canvas rendering.
- Inspected original opening, first-person diner and chapter ending in desktop Chromium. Improved diner curve, view angle, character proportions, patron positions, lighting, glass, and softened light spill based on those observations.
- Completed the live story from letter/wait through telephone, key, hotel lobby, Room 12 (receipt, photo, note), print shop (telegram, negative), diner and Arthur's testimony. Chose "Ask Eleanor and Arthur to come with you", observed "Not alone" final screen, and opened notebook with 10 entries. Save recovery at opening observed after reloading an earlier session.
- All 28 Node regressions pass. Added optional Playwright smoke script for repeatable browser checks; local browser binary unavailable. Script syntax checked, but not executed in the local runtime.
- Remaining validation: actual mobile/Safari rendering and gesture controls, longer free-walk interaction checks, sound output and performance, full browser walkthrough of other endings. No production secrets or other app files modified except the root app catalog and README.
- Next art pass: improve fine facial detail, uneven painterly brush texture, real windows/reflections, idle gestures, and texture/lighting contrast. Chapter II is the next story milestone. Current models are intentionally stylized; do not claim the exact painting or a finished 3–5 hour experience.

## Art direction checkpoint, December 26, 2026

This is an art-only milestone, not Chapter II. Chapter I story, save schema, choices, and evidence are unchanged. The diner is an original interactive Three.js scene (not an embedded image). The latest pass substantially reworks the corner elevation, curved glazing and low ceiling, dark reflected street behind the people, horseshoe counter, warm ivory practical lights and cool exterior. Camera framing is narrower and the silhouettes take visual precedence. The new `js/figures.js` builds shaped human meshes, seated poses, clothing, hats, hands and individual facial features. `js/art-pass.js` provides a real-time pigment, canvas texture, edge treatment, tone and gentle halation pass. Hotel, room and print office reuse the same visual language, with woodwork, cloth, rugs and period props.

The opening still remains fully rendered 3D, not a hand-painted plate. There is more to do before it fully captures the emotional and painterly quality of the reference: richer human anatomy, fabric folds and natural gestures, even more controlled composition and indirect light, street reflections, and less uniform modeling. The next milestone should be artistic approval, before new story chapters. Review the unobstructed scene live with `?preview=1`.

Technical validation: all 29 Node tests pass, including the added side-entry walkability regression. Recovered a local headless Chromium to inspect actual WebGL frames and caught and repaired a GLSL function name conflict. Local screenshots confirmed the compositional changes. Re-run the existing chapter walkthrough after further art changes, and test portrait/Safari; visual fidelity remains a subjective review gate.

## Art production milestone 0.2.0, December 26, 2026

The art was rebuilt as a hybrid of original generated painterly art and real Three.js geometry. No reproduction of Nighthawks is embedded. The four diner characters have a coherent original character design; the sprite atlas depicts visible poses from the opening and playing viewpoint, and a second atlas gives side and rear views of Eleanor, Arthur and Frank. Sprite layers are anchored in the world, alpha/depth-tested, and dissolve between orientation sectors. The full sculpted meshes remain for legs, very close camera distances, texture failures, and unusual angles. The hotel clerk and three standing ending figures use additional original painted sprites. Portraits also appear in conversations. Artwork assets are compressed, self-hosted WebP files, not remote URLs.

Original generated artwork files:
- `assets/character-portraits.webp`: four fictional character portraits, quadrant atlas.
- `assets/character-actors.webp`: four waist-up cutouts for the diner, quadrant atlas.
- `assets/character-directions.webp`: front-to-side/rear coverage for Arthur, Eleanor and Frank, three columns by two rows.
- `assets/supporting-cast.webp`: night clerk and three standing ending figures.
- `assets/material-atlas.webp`: original painted brick, dark green painted timber, ivory plaster and mahogany. Extracted into diffuse maps at runtime and normalized to maintain the scene's curated palette.
- `assets/loading-dock.webp`: fictional archival evidence photo. The Room 12 photo visibly crops out the right edge; the film sleeve reveals the uncropped view. Both images are available in the notebook only after the respective clues have been collected.

Rendering: `art-pass.js` uses edge-directed brush sampling, real scene-depth contact occlusion, a restrained palette grade and halation. The environment now has a curved diner frontage, original storefront textures, reflected glazing, period light fixtures, varnished counter, more authentic hotel furniture and a letterpress wheel visible from the entrance. The portrait intro is reframed separately from the wide shot; the first-person handoff uses a brief cinematic blink. The opening waits for the primary painted materials and actor atlas, with a bounded fallback in case an asset fails.

All 33 Node regressions pass. Local Chromium visual inspection of the actual WebGL scene covered the opening, multiple dolly points, diner interior, hotel lobby, Room 12, print shop, and a portrait viewport. This review led to a corrected street spawn, portrait opening framing, hotel room window and letterpress details. The story schema remains v1, all prior saves are compatible; no additional chapters were created. The user’s next approval should be about the artwork and mood; subsequent work can build Chapter II on this foundation without reverting the art system. Actual Safari/physical-phone performance still needs device testing.

### Final browser and art verification

- The local desktop Chromium walkthrough ran the opening cinematic through the transition into Thomas's first-person perspective (not just skip), then played Chapter I end-to-end: letter, call, key, Marlowe, Room 12, receipt, cropped photograph, note, original telegram, uncropped photograph, return to Phillies, Bell's testimony, and the "Not alone" ending. Verified the ten-entry notebook, two visible photographic clues, and restored ending after reload; no browser or WebGL console errors.
- The portrait viewport now includes the whole group in the diner; it deliberately begins with a wider establishing frame before entering the scene.
- Final supplemental rendering inspected the complete street block, Room 12 and print shop in Chromium after the street and bedding fixes. No rendering errors. The website catalog uses a captured frame from the actual game, not a decorative CSS approximation.
- All 33 dependency-free tests pass. The live deployment uses the existing signed webhook; no unrelated app or deploy configuration was changed. A physical iOS/Safari performance check remains unverified.
