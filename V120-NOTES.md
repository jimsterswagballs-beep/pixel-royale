# v120 (6.1), MAPVER 120
- boss.js / kraken.js / bossfilm.js: the Kraken. Comes when the first circle has closed, modes br chaos rogue classes melee with 8 or more players. Storm and flood wait (krBusy). krOnMap: marker on both maps
- abyss.js: Abysscaller, the exotic weapon (rarity 5), with film and finisher. duel.js has a kit per weapon (d.K)
- rogue.js: 15 cards, 5 combos. chaos.js: 10 events, timed ones use evOn(k)
- monsters3.js: usher (real), dangler and buried (hallucinations, deadmind.js)
- emote10.js: jacks and surf as films, dab floss spin joy shake hop with the bendable body
- ui.css: the shared look, last in the CSS. The typeface (Inter, OFL) is in fonts/ and is built in
- world.js: soft ground colours, bushShape, flowerShape, upLit, road edges and banks, bridges that meet share a height, no railings across a road
- speed: terrain is one mesh a tile with three shapes (the lobby's trim() used to switch hidden copies back on, so far ground was drawn twice), tree trunks are part of the crown mesh, wheels are one mesh, far bots tick every 2nd or 3rd frame, settings.fpsCap, lite 2
