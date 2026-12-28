# Pixel Royale v96 (game version 4.0, Season 4: High Tide)

New files
- flood.js      rising water, breath, map overlay. LEVELS = height per storm circle.
- cutscene.js   the season intro (shots, camera, timing). cutset.js = its models.
- wavefx.js     giant waves (intro and Final Five)
- guns.js       remade weapon models
- glyph.js      icon set, and the code that swaps emojis for icons
- dress.js      building details, gardens, Shipwreck Bay
Rewritten: finale.js (Final Five), the banner in pass.js, the map picture in hud.js.
New assets: cal_pirate_*.png, doran_diver_*.png, season4_trailer.mp3 (cut from the season song).

Build: npm install, then node build.mjs. Images and music must sit beside the scripts.
Database rules: unchanged since v94.
