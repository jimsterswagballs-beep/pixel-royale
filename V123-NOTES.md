# Pixel Royale v123 (6.4)
New mode "Pixel Panic" (gm `crew`): one crew on a spaceship, ten rounds, bots fill up to six, online up to eight.
- crewmap.js the ship, crewfoes.js foe models, crewsim.js the rules (host), crewboss.js round ten and the bots, crewvis.js drawing, crewhud.js the screen and events, crewart.js the drawing screen, crewfive.js "5 left", crewfilm.js five films.
- Drawings are sent as pen strokes and checked by cleanArt() on arrival. Setting "Show other players' drawings".
- Songs: timebomb_madness.mp3 (mode and boss), snowgrave_megalo.mp3 (5 left), cereal_song.mp3 (near the cereal box).
- MAPVER is 123: everybody in a lobby needs this version.
- The foes are flat pictures: foes2d/*.png + meta.json. `node tools/bake.mjs` draws them again from tools/foes3d.js (needs playwright). p_*.png are cut out of the player's own pictures (cats, rat); derere_*.png and look_*.png are the player's own drawings.
