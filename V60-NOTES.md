# v60: fungus removed, ancient China scenery, Bamboo Blowgun
- Removed: CORRUPT sites (so no fungus meshes, ambience, traps, vents, hives, pods), all 8 fungal weapons + Rot Maul, Bounce Shroom / Spore Grenade / Spore Cloak,
  Titan spawn, infection (infect() returns 0), mushrooms on zombies, fungus finish sections in the locker.
- Kept: zombies, Outbreak (hordes now spawn in W.POIS), Terracotta/Wraith/Dragon, Siege, owned Season 2 cosmetics in the locker.
- Added: Bamboo Blowgun (data.js, shared.js model, combat.js 'dart' projectile); rift.js propsFor rewritten (pagoda, gate, paifang, pavilions, bridge, watchtower walls, bamboo groves, plum trees);
  dynmesh.js soldier/general/dragon upgrades.
- Tested headless: BR 200 s, Siege 230 s, Outbreak 70 s, dragon, all Dynasty weapons incl. blowgun. Not tested: multiplayer, your Node checks.
- Dynasty props are visual only (no collision), as before.
