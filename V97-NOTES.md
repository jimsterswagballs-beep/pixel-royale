# v97: the island rebuilt

- `surf.js`: wall, floor and roof patterns, drawn in the shader. The pattern number is packed into the instance colour.
- `interior.js`: furniture catalogue and room filler. `fillRoom` never blocks a doorway or a loot spot; it tests on the bots' one-metre grid.
- `world.js`: building styles, rooms, stairs, pitched roofs, landmarks, trees and rocks. Tree squares hold one kind each and use light shapes beyond 105 m.
- `dress.js`: draws all details in batches: rooms within about 86 m (52 on Low), small outside details within about 170 m (125 on Low), the rest further out.
- `main.js`: `MAPVER` is sent when joining a lobby. Raise it whenever the map changes.

Everyone who plays together needs v97. Firebase rules are the same as v94.

Anti-cheat: the speed check gives at most one penalty per half second, so a host stutter cannot get an honest slow phone kicked.
