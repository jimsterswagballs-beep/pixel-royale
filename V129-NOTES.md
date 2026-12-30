# v129 (7.0): cartoons, Random Kid, Yee

- `crewtoon.js` (new): the four films of Pixel Panic, drawn on one 2D canvas (450 dots high). `FILM` holds the shots: [from, to, draw(t, u, crew, others, film)]. Called by `vicFilm` for ids that start with `cw_`.
  `CREW_LEN.cw_boss` must stay 7.4: the host waits that long.
- `crewfilm.js`: only the 3D ship is left, for the lobby.
- `crewkid.js` (new): foes 55 (Random Kid) and 56 (Yee), and the view key. Random Kid is a character that is not in `g.list`, so all emote code works on him. Pictures: `foes2d/kid.png`, `foes2d/yee.png`, exactly as drawn by the player.
- View: `g.cwView` 0 behind, 1 in front, 2 first person (saved in `profile.cwView`). G in this mode, T is the emote key.
- Fill tool: brush 19 in `crewpaint.js`. The area is found on the screen of whoever draws and sent as an outline, so it is the same for everybody.
- Bots: speed 1.26 instead of 1.62, reach 1.9 instead of 3.1, parry about half as often, less damage to the bomb, short breaks.
- Find Wobble: Granny was drawn into the first letter of the headline. Wobble is 30 to 62 steps from the nearest person, 40 seconds, bots only from 11 seconds on.
