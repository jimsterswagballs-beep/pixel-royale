# v101 (version 4.5): Now Showing

- `film.js`: the film stage. Own scene, sky, mirror sea, bloom, ink frames, blade trails, name plates. On Low quality and most phones it skips the mirror and draws smaller.
- `duelfilm.js`: the Starfall Katana duel, shot by shot. Timing lives in `duel.js` (DUR, BEATS).
- `finalfilm.js`: the three Final Five films (five, duel, crown), shot on the real map with stand-ins at a clear spot near the storm centre, so nobody's position is shown. `finale.js` starts them.
- The Final Five no longer changes the sky, light, weather or sea, and lights no fires, in any mode.
- While a Final Five film plays, `finaleSlow` holds the match still on every machine and the host blocks all damage. The network keeps ticking in real time.
- If a film cannot run, the old title card is shown instead.
- MAPVER is 101, so everyone in an online match needs this version.
