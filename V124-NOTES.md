# Pixel Royale v124 (6.5)
Pixel Panic, second version.
- crewmap.js: bigger ship (44 x 30 cells of 3 m, thirteen rooms, two long corridors), all textures drawn as ink lines, BOOST strips, TRAMP trampolines, walls face the right way.
- Crew sizes: solo, duo, trio, squad, six (`MODES.six`, only for this mode). A party that is bigger than the size still fits. Solo has three second chances (`c.sc`).
- No reviving: whoever falls is out until the next round (`cwOut`, `cwWatch`), in the boss fight until the bomb is at half health.
- crewmore.js: pace, ten new events (EVS 9 to 18, clocks in `c.on`), six new foes (14 to 19), Derere's visits (`der`/`derx`, guests answer with `{t:'cw',a:'eye'}`).
- crewfx.js: one pass over the finished picture (`cwZap` for kicks), Derere on the screen, eyelids, things that are not there. Respects "reduce flashing".
- crewboss.js: bots take an area each, use vents as shortcuts, run from Big Cuddle, and have roles.
- Drawing time 90 s, `{t:'cw',a:'sk'}` votes to skip (more than half of the people).
- crewfive.js is gone. snowgrave_megalo.mp3 plays in the boss fight.
- New pictures: `node tools/draw2d.mjs` (needs playwright).
- MAPVER is 124: everybody in a lobby needs this version.
