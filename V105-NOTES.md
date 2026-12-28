# v105 (version 4.9)

- Flood: also in Chaos and Melee; an opening tide of 2.4 m at 38 s (`OPEN_T`, `OPEN_Y`), then one stage per storm circle as before. `debris.js`: floating things. `FLW` (wetness.js): wet band and caustics on the ground. `uRise` (water.js): mud and surf while it rises.
- Map: `floodMap` 260x260 with shore line and the next level striped; `floodLegend`; boat icons. The storm tint used an anticlockwise arc of 6.283, which is an empty arc, so the whole map was tinted. Fixed.
- Boats: `jet`, `hover` (spec.hover: land and water), `duck`. `floodBoats()` sends one near every person when the water has risen.
- Swimming: `e.swP` (stroke 0..2.2), `e.under`, `e.panic` are worked out on every machine. Drowning death: `sink` in death.js.
- MAPVER 105.
- Map: five new channels in RIVERS, eight LAKES with `ih` (inner islands), fewer ISLETS. Towns did not move.
- Rivers use the sea's own shader and uniforms (water.js), the depth map is half float 520x520.
