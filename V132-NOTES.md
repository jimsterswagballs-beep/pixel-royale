# v132 (7.3): bear warning, ghosts, Flip Flop, Angry Man

All in `crewghost.js` unless noted.
- Bear warning: `cwBearTick` (from cwHudTick) draws `#cwBr` (glow and face), plays `cwbeat`, sets `c.br.dim`, which crewvis.js uses to dip the lights. "Reduce flashing" turns the dips into a steady dim. `cwBearStep` plays `cwstomp`.
- Ghosts: `cwGhost(e)` is `cwOut(e)`. `cwGhostMe` replaces walking (no walls). `cwBoo` (8 s, 7.5 m; Big Cuddle flees 1.8 s, others 2.8 s; 8 damage to the boss) and `cwPin` (5 s, 5 pixels, 9 s long). Guests send `{t:'cw',a:'boo'|'pin'}` (anticheat.js, netsync.js). Bots do both now and then. `cwLand` puts people back where they can stand. Nobody watches others any more.
- Foe 57 Flip Flop and 58 Angry Man: `cwFoe5`, pictures `foes2d/flip.png` (drawn for the game) and `foes2d/angry.png` (the player's own, white background removed). crewsim.js: two of 55 to 58 come in rounds 2 and 3, the other two in round 4.
- Events: boo, pin, flw, flx, swap with `fl`, ang, agw (`onCw5`).
