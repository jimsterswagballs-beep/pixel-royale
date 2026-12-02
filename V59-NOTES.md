# v59 work in progress: Dynasty weapons, Terracotta Soldiers, Rift Wraiths, Jade Dragon, Dynasty Siege

STATUS: built and headless-tested (v59 final). Builds clean; BR and Siege sims (200 s+), dragon at 7:00 and 3:20, all 7 Dynasty weapons firing, dragon kill and drops, boss bar all ran with no errors. Dragon scaled to 1.3x. NOT tested: real 2-player host/guest, and your 84 v58 Node checks.

(Original WIP notes below.)
The build sandbox had no `three` / `peerjs` and no network, and the v58 Node test files were not in the source zip.

## To finish
1. `npm install three peerjs` (same versions as v58), then `npm run build`. Fix any import/runtime error.
2. Re-run your 84 v58 checks, then add checks for: 7 `dyn` weapons exist and have loot weight 0; `riftPlan(seed,'siege')` timing
   (first 45 s, every 75 s, 10-20 Dynasty zones); `dynWeaponItem` rarity; `dynSpot` returns free ground; ZT has the 5 new types.
3. Play-test, in this order: (a) wait for the first Rift Shift, statues should appear in new Dynasty zones and wake when you
   approach; (b) a Wraith tears out of each changing zone; (c) `gm:'siege'` from Gamemodes: waves + dragon at 3:20;
   (d) dragon normal match at 7:00; (e) a 2-player host/guest run to check zsp/zs+/zfx events and snapshots (ST has 7 new states).

## Where things are
- data.js: 7 Dynasty weapons (Twin Flintlock, Jade Crossbow, Repeater Crossbow, Fire Lance, Firework Launcher, Guandao, Jian) + kill names -39..-44.
- shared.js: weapon models. combat.js: 'bolt' and 'firework' projectile looks. abilities.js dmgMulOf: +20% in Dynasty zones.
- rift.js: Dynasty weapons skip the aged-reload penalty; `riftPlan(seed,gm)` takes per-mode timing (RIFT_SIEGE).
- dynmesh.js: models. dynasty.js: all behaviour (director, statues, soldiers, wraith, dragon, siege waves, drops, visuals).
- zombie.js: new ZT types, ST states, and small hooks (search for `dyn`).
- season2.js: `DYN` (all tuning numbers), `RIFT_SIEGE`, lobby slides. teams.js: 'siege' game mode. hud.js/bots.js: minimap colours, bots ignore sleeping statues.

## Things I could not verify (likeliest to need a fix)
- Visual orientation of crossbow bolts / firework rockets (lookAt faces +z; tips are built on +z).
- `this.hud.flashDamage`, `this.view.shake`, `this.audio.play('bell'|'titan'|'launch'|'win'|'hurt')` signatures were copied from nearby code but not run.
- Boss bar: updateBossBar was generalised for the dragon; check the bar's child order (name label first, bar second).
- Dragon hit cylinder (r 3.4, h 5.5 centred on the body origin) and the 2200 HP / dmg numbers are guesses.
- Not done: dragon/wraith sounds of their own, Dynasty weapon icons beyond the 3D model, pagoda swap-in for buildings, siege win screen text.
