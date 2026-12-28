# v94
- squish.js: spring-based jelly animation for all characters (updateSprite calls it). Per-character feel is the FEEL table. Bend and bulge are uniforms in crispMat (shared.js).
- gunanim.js: first-person weapon animation. Class defaults in T, per-weapon overrides in W. Moving parts are meshes named mag / bolt / slide / pump / barrel in makeWeaponModel.
- touch.js: rebuilt touch layer. Default positions in LAYOUT, player layout in localStorage brg_touch, options are touch* / aimAssist / autoFire / autoPickup / haptics in DEFAULT_SETTINGS.
- anticheat.js: kcmd allowed; long-run speed, air walk, hover, snap aim, host warning at half score, account bans per session, save seal (brg_sv). netsync.js: ability cooldowns are checked for every character.
- fbapi.js / accounts.js / profile.js: change password, delete account, block list, last online, recently played, add friend from the lobby. database.rules.json CHANGED (block, seen): paste it again.
- build.mjs: PNGs are built into index.html, because browsers block WebGL from using image files next to a page opened from a folder.
- finale.js: also starts when the count jumps past five.
