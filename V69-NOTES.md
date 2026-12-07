# v69 - graphics and performance

New files: post.js (HDR post pipeline), skybake.js (sky cube-map cache).
Changed: world.js (terrain tiles + LOD with skirts, instanced meshes split into map cells; hideBox/removeDecor/restoreDecor use a cell map),
game.js (renderWorld/initGfx/setSpriteDepth, shadow update control), weather.js (HDR sun, sky alpha = cloud cover), main.js (presets, adaptive
resolution, Graphics UI, CSS filter only when post is not drawing), data.js (new settings, GFX_PRESETS, Q_TABLE), hud.js, starter.js, style.css.

Pipeline: world -> half-float MSAA target -> AO (half res) -> weapon drawn into same target (depth squeezed to 0..0.001 as a mask) -> bloom chain
-> composite (motion blur, CA, sharpen, AO, shafts, bloom, flare) -> tone map + grade + vignette + grain -> optional FXAA.
Pixel-effect mode: world at low res, composite to full-res target, sprites + weapon drawn sharp on top, then a final grade pass.
If no effect is on (Low), the old direct path and CSS filter are used.
Old saves are migrated: their preset's effect values are copied in (gfxV 69).

# v70 - Ultra additions
post.js: TAA (Halton jitter on the camera and weapon camera, history reprojection from depth, neighbourhood clamp, tone-compressed blend) and
GPU auto exposure (12x12 log-average, eased, no read-back). skybake.js: updateEnv() builds a PMREM from the sky cube every 3.5 s for MeshStandardMaterial
(scene.environment). water.js: sea samples the baked sky cube. world.js: WIND uniforms, vertex sway on tree crowns and grass tufts.
New settings: aa 'TAA', autoExp, reflect (Off / Water / Water + objects), sway. Ultra = TAA + all four on. Settings version gfxV 70.

# v71 - grass and map life (Ultra)
grass.js: GrassField, 14 m cells around the player (pooled InstancedMeshes), placed on the rendered terrain (world.js terrainHeight/terrainColor) only where the vertex
colour is green and outside the points of interest; GPU wind with travelling gusts, push away from the player (WIND.p), distance shrink. Settings: grass Off/Medium/High.
ambient.js: Ambient - GPU pollen (day) and fireflies (night) around the camera, 34 CPU-moved butterflies in fair daylight. Setting: life.
Tree and grass sway strength now gusts over time (game.js renderWorld). gfxV 71.

# v72 - High preset upgrade
High now: ao Low (55), autoExp, reflect 'Water + objects', shadowDist 110, grass Medium, life on, night fireflies off. New setting `night` (fireflies; Ultra on).
Settings migration (gfxV 72): untouched old High values are replaced by the new High; Custom and edited settings are kept.

# v73 - realistic Ultra + space effects
cosmic.js: Cosmic - scheduled supernova (match: first at 95 s then every 240 s; lobby: 6 s then every 70 s; each lasts 70 s; position from a hash of the event number, so all players see the same one). Billboard shader (core glow, spikes, shock rings, remnant shell/nebula), a real directional light, lens flare + chroma pulse + exposure bump in post.js.
weather.js/skybake.js: Milky Way and dense coloured stars baked into the sky; aurora curtains and 5 shooting stars in the display shader (uCosmic).
post.js: atmospheric haze (uAtmo, depth-reconstructed aerial perspective tinted by fog colour, sun glow), 'Realistic' grade.
Settings: cosmic Off / Night sky / Full, atmo 0-100. Ultra: cosmic Full, atmo 45, grade Realistic. gfxV 73.

# v74 - Steel Eclipse (game mode 'melee')
teams.js GM.melee. game.js: gm set before entities; 150 HP in makeEnt; setLootMode/dynMeleeOnly. loot.js: melee-only weights (WEAPON_WM), no ammo, Starfall Katana (data.js xcl:1, duel:1) added to chests (8%/supply 60%/imperial 25%).
duel.js: duelStart (host, from melee.js hostMeleeArc) -> 'duel' event -> duelBegin/duelUpdate/duelApply/duelCam/duelUi on every client. Beats 1.5/2.5/3.7 s, damage attacker 6/6/8 (never below 1 HP), victim 10/14/26. Entities with e.duel are frozen (movement.js), skipped by bots, immune (combat.js damage unless _duelHit).
finale.js: for gm melee: blue tint/multiply overlay, blue fires, galK eases the galaxy in; song Aizo_x_Blood_Drain_Mashup.mp3. weather.js: uGalaxy sky block + blue fog/lights/water when galK>0.
hud.js: melee weapons show their name instead of ammo (the old code would crash on AMMO[undefined]).
Test: tools/melee-test.js (dev build, PR_DEV=1 PR_NOMIN=1).

# v75: cutscene polish - slow-motion around each blow, runic ground circle, light pillar and cross slash on the final blow, versus health bars, spotlight dim, speed trails, FOV punches, handheld drift, new synth sounds (dlStart/dlWhoosh/dlClash/dlBoom/dlFinal).

# v76: Ultra tab. S.ultra holds the Ultra profile (GFX_KEYS), S.ultraPreset names it; ULTRA_PRESETS in data.js; presetOf() in main.js; novaRate multiplies supernova frequency (cosmic.update mult).

# v77: Jameson Lee Cooper
kids.js: allied 'kid' zombies (ZT.kid, z.kid=1) - kidAdd/kidThink (host AI)/kidVis/kidEvent/kidFx/kidAbility/kidSummon. Variants 1-5 (Scout, Gazer ranged, Brawler, Skitter, Medic). zombie.js hooks: makeZombieMesh, zombieAdd, updateZombies, zombieDamage (no friendly fire), zombieRay(tm), onZombieEvent (kfx + kidEvent), updateZombieVis. abilities.js 'jameson' branches; combat.js Proud Dad (-15%); bots.js AI; KILL_NAMES -45; skin jameson_son (front art reused for side/back).
v77b: skins coolguy15_doodle (pen doodle) and zach_melon, front art reused for all views.

# v78: accounts
server/server.mjs (zero-dep Node: register/login/logout/password/save with 409 conflict on baseTs, scrypt, rate limits, serves dist), accounts.js (App mixin: acctInit/Touch/Push/Pull/Conflict, Account screen, export/import/save code), saveProfile hook, nav tab 'Account', template #account. Synced = profile only.

# v79: profile + friends + net
profile.js (avatarEl, profCard, friends poll/presence, invites, profile editor), server friends/presence/invite/profile endpoints (api2), net.js (more ICE + TURN fallback, retries, netErr, heartbeat/rtt/dead-peer), online UI onBusy/cancel/auto-join, lobby Invite friends + ping.

v81 (2.15): starter.js fully replaced ("Sunset Skyport": dusk sky, hex plaza, pier + bus at BUS_Z=-38, lighthouse, pond, DJ booth, balloon, fireflies; same public API). Lobby: ready badges ('ready' msg), host kick ('kicked' msg), ready count text.
v81b: island retuned tropical (turquoise sea, sand, palms, thatch huts, umbrellas); starter.render now goes through Post (HDR shaders) via an adapter object, SUN_VEC swapped during render.
v81c: perf (starter shadows static, lowQ island, deviceTier first-run presets, Performance mode button), HUD ping + lag toast.
v81d: profiles (cropper upload, banner, title, badges, winrate), invite corner popup w/ 30s timer, red dots (.rdot), server card banner/title + friends.now.
v81e: quests.js (3 daily + 1 weekly, small token rewards, hooked in recordMatch), sounds popup/quest.
