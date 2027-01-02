# v138 (9.1)

Boss Rush gets louder, wilder and harder, and the lobby changes with the mode.

- Attacks: rushwild.js (new attacks, the second voice, the way-out search, the Encore finale). Difficulty is DIFF in rushplan.js.
- Scenes: rushstage.js (tools), rushopen.js (intros), rushfall.js (deaths, the Encore). rushcut.js is only the clock and the camera.
- Music: rushbeat.js has the beat tables and the camera bop (setting `bop`), rushmood.js the screen effects, rushjuice.js the particles. Another fight joins with an entry in SONG and BOP.
- Opening film: rushintro.js, once per profile (`rzseen`), again from Settings > Gameplay.
- Lobby: lobbykit.js, lobbymore.js, lobbyrush.js. Keep the number of lights constant.
- MAPVER is 136: players on older versions cannot join.
- Tests: build with PR_DEV=1, then tools/rush-test.mjs, rush-duo-test.mjs, rush-dodge-test.mjs and modes-test.mjs.
