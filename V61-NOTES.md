# v61: Dynasty Kitchen, 12 new Dynasty weapons
Added (data.js entries appended after the Bamboo Blowgun, so existing weapon ids do not change; models in shared.js; new host logic in dynweapons.js):
- Hot Dumpling Launcher: bounces, bursts on contact or after 1.4 s, leaves a steam puddle (3.2 m, 4.5 s, slows, damages). Owner takes 45%.
- Chopstick Volley: hitscan SMG, 2 pellets, quiet.
- Twin Chopsticks: melee, every 3rd swing within 1.1 s deals x1.8 (`combo`).
- Wok: melee; holding aim sets `e.blocking`; hits from within ~72 degrees in front do 20% damage (`block` .8, applied in `damage()`).
- Noodle Lasso: melee, range 6, negative knockback pulls the target in.
- Chili Oil Flamethrower: hitscan, range 20, 3 s burn at 2.5x weapon damage per second (`burn`).
- Abacus Gatling: fire rate ramps from 20% to 100% over `spin` 1 s of continuous fire; decays when you stop.
- Mahjong Tile Thrower: projectile that ricochets once (`bn`).
- Sky Lantern Launcher: slow homing projectile (speed 16), renders as a lantern, not a rocket.
- Gong Hammer: melee; every swing slows all enemies within `stun` 4 m (2.5 s, 35% speed) even on a miss.
- Firecracker Belt: not a throwable item; an explosive weapon whose burst starts a chain of `pops` 10 small blasts (0.16-0.28 s apart).
- Fortune Cookie Launcher: random fortune per hit (35% +50% damage, 25% +25 shield, 20% +20 HP, 20% target dances 1.5 s). Owner sees a toast ('ftn' event).
Tuning knobs: STEAM, POP and BURN at the top of dynweapons.js; the rest are fields on the weapon entries.
Not done: Chopstick Volley bolts do not stick in walls, the Abacus Gatling does not slow your movement, burn and steam are skipped for bots' special handling, and zombies do not burn. Bubble Tea Cannon, Meteor Hammer, Rice Scatter Gun and Lucky Cat Turret were only ideas and are not in.
Tested: the bundle compiles (three and peerjs left external), and the host logic (steam, pops, burn, fortune odds) ran against a mock game. NOT tested in a browser, with multiplayer, or visually (models, effects), and index.html was not rebuilt because three and peerjs could not be installed offline.
