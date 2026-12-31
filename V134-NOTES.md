# v134 (8.1): Boss Rush feels better

- `rushfeel.js` (new): chase camera (`bzChase`), lock on the boss (`bzLockTurn`, R / the Lock button, saved in `profile.bzLock`), buffered buttons (`bzBuf`, 0.22 s), break bar (`bzBk`, `bzBreak`), perfect dodge (`bzDodged`), short stops of the picture (`bzStop`, only when no other person plays along), combo, the end of an attempt (`bzFell`, `bzOv`), and `HOW`: name and advice for every attack on the defeat screen. A new attack needs a line there.
- `c.cur` is the attack that runs now. Shots, marks and strips keep it as `src`, `bzLater` hands it on.
- Events: `brk` break, `pd` perfect dodge, `rst` out of breath, `fd` everybody is down; `ov` carries percent, phase, time, stats and what got everybody. Snapshots carry the break bar as the eighth value of a boss.
- Bosses come closer, breathe after three or four moves (`b.rest`), burgers every 17 s when somebody is hurt, 20% health at a new phase.
- Boss 5 plays `rush/silverlight_cover.mp3`: a cover of Silverlight from Outertale, sent by the player.
- Phones: `RUSHLAY` in touch.js puts Dash by the right thumb and Lock in the corner.
- `lateShaders` in perf.js: in a match, a new material is left out until its program is ready (needs KHR_parallel_shader_compile, otherwise as before). `renderer.lateN` counts skipped draws.
