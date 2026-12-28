# v103 (version 4.7): Finisher

- `finisher.js`: the Starfall Katana finisher (8.94 s). Played when a katana hit would kill (`damage()` in combat.js asks `finisherStart`), or when a duel is going to end in a death (host sends `dfin` just before 7.3 s, `duelToFin` switches every screen). Not used when only bots are involved, or when a team player would be knocked down instead.
- `solidOf(e)` holds the one flat colour of each character. Same hero on both sides: the loser gets a second colour.
- The kill itself happens at FIN_KILL. Both players are protected until then, as in every duel.
- UI: the `.empty` style of the menus is limited to `.page`, it used to stretch empty weapon slots. `#busHint` now sits on top of `#bottom`, so it can never cover the bars.
- Achievement pop-ups wait until a film is over. MAPVER is 103.
