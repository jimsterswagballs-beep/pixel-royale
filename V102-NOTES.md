# v102 (version 4.6): Weather Report

- `weather.js`: weather and time of day are separate. `weatherSchedule(seed)` makes a chain of weather, `weatherAt(S,t)` is a pure function of time, `weatherLight` turns sun height and cloud into every colour and light. No network messages.
- The sky shader walks through the clouds. It is drawn into a cube map one face at a time (`skybake.js`). A bug there made all six faces look the same way; fixed.
- `wetness.js`: the cover map (height of the topmost surface around the camera), wet ground, puddles, ripples. It patches every MeshLambertMaterial. A material with its own onBeforeCompile must call `wetPatch(shader)`.
- `precip.js`: rain streaks, far sheets, splashes, leaves. All on the GPU.
- `lobbyscene.js`: the dock and the hero in the main menu. `loading.js`: the boot screen, driven by `worldSteps()` in `game.js`.
- MAPVER is 102.
- `skyport.js` + `starter.js`: the starter island is a group inside the game's own scene. `render()` places it on its way from z 1240 to z 640 and lets the game draw the picture. The intermission lasts INTER_SECS (22 s) and shows the weather of the coming match (the seed is sent with the 'inter' message).
- `departure.js`: the slingshot launch.
- `flood.js`: LEVELS are much higher, a ring of surf comes in with each rise, and the water pulls people (`floodPull`).
- Crash fixes: `duelApply` used a variable before it was made, so every frame of other players' duels failed. The list at the end of `game.js` runs each part of the match on its own; errors are kept in localStorage `brg_errs`. `main.js` watchGraphics handles a lost WebGL context and steps the quality down after a crash.
