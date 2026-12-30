# v130 (7.1): speed and scene changes

- `perf.js`: `dryRun(fn)` runs a drawing function with `renderer.render` swapped for `renderer.compile`, so all programs are prepared without drawing. `settle(then)` is used behind the wave (trans.js) and the clouds (main.js boardThen): dry run, wait for the programs (2.6 s at most), a few smooth frames, then uncover. `this.warming` stops drawing meanwhile; a host with guests keeps updating.
- `lobbyIdle` / `lobbyWork`: island programs, the map picture (`hud.mapSteps`), the film stage and the hotbar camera are made in the lobby, about 7 ms at a time.
- `placeWorld` replaces `scene.updateMatrixWorld()`: hidden objects are skipped and caught up when they show again (`_late`).
- `tuneScene`: flat see-through materials with two sides are drawn in one pass (`forceSinglePass`).
- Bots: where each bus jump lands is worked out once per match (`bus.land`). The map picture is worked out at half the detail and smoothed. Loot models are made a few milliseconds' worth at a time.
