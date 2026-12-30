# v128 (6.9): the character creator

- `crewpaint.js` (new): the painting. Three layers, 18 brushes, 40 stickers, 12 patterns, any colour. No randomness: the same drawing paints the same everywhere.
- `crewart.js`: the screen, bot faces, saved drawings. `DRAWT` is the time to draw (180 s); the host waits 7 s longer.
- A stroke is `[colour, bits, x,y, ...]`. bits: 0-2 size, 3-7 brush, 8-9 layer (0 front, 1 middle, 2 back), 10 mirrored, 11 smoothed, 12 filled. Colours from 1000 up are 1000 + RGB. Old drawings still load.
- Coordinates: the body fills 0-100. Drawings may reach x -25..125 and y -42..108. When something sticks out, the texture gets a wide twin in `userData.wide`; `crispMat` (shared.js) draws it on a sprite that grows around the body.
- Sending: `packArt` turns a drawing into text of at most 13.8 KB, because one message can carry about 16 KB. `netsync.js` sends each drawing on its own.
- `cleanArt` checks everything that arrives.
