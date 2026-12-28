# v98: Ultra graphics

- `post.js`: new LIT pass (bounced light, contact shadows, sea reflections), Filmic tone curve, higher glow threshold with Filmic. Bounced light is gathered in the ambient occlusion pass.
- `surf.js`: `HQ` uniform turns pattern relief and shine on.
- `data.js`: new graphics keys `bounce`, `contact`, `relief`, `ssr`; off in Low, Medium and High. Balanced turns bounced light off.
- `skybake.js`: the reflection map reuses one target and refreshes every 12 s instead of 3.5 s.

The map is the same as v97 (`MAPVER` 97), so v97 and v98 players can join each other.
