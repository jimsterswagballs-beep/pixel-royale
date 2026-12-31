# v133 (8.0): Boss Rush

A mode of its own (`gm: 'rush'`, `game.bz`), one to four people, bots fill empty places. The host decides everything; events have `k:'bz'` (so never name another field `k`).
- `rushsim.js`: people, weapons, shots, damage, upgrades, states (sel, cut, dlg, wait, fight, up, enc, over, win), guest messages (`{t:'bz'}`, checked in anticheat.js)
- `rushboss.js`: BD (bosses, health), ATK (what each boss uses per phase), ATT (attacks of 1 to 4), the Encore (waves on the beat of its song), bots
- `rushboss2.js`: the special attacks of 1 to 4, and everything of Evil Zach, Fella, the Hover Trio and Hateful Doom. `rushparty.js`: Darrel's party games
- `rushmap.js`: arenas with baked light. `rushvis.js`: events, drawing, camera. `rushfx.js`: newer effects. `rushcut.js`: cutscenes (shots and events on a clock)
- `rushhud.js`: screens. `rushtext.js`: dialog, word for word. `rushart.js` and `rush/`: pictures and songs
- Order: BD 0 to 7, and 8 is the secret boss. If Mason is the last of the trio, it goes `sec` cutscene, 8, upgrade, 7.
- 22 dots of the old game are one metre. Boss health is the old one.
- Evil Fung (drawn for this mode) stands in for a SpongeBob character. Patrick, Jameson and Bomb Barry are not in.
- Darrel is the "random kid" drawing; his faces, lollipops and song (`random_party`) were made here, because his own files were not sent. Put the real ones in `rush/darrel.png`, `happy.png`, `loli.png`, `random_party.mp3`.
- Made for this mode: spore_party, bootleg, random_party, tokyo_encore (title). From the player: all other songs.
- Test in a dev build: `__D.attOf(name)` runs one attack, `__D.partyTest(game,boss,name)` one party game.
