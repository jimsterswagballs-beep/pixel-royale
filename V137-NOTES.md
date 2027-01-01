# v137 (9.0)

Dead Air and Boss Rush overhaul.

- Dead Air: all monsters rebuilt (monsters*.js, pictures in deadart.js), the Announcer (kind 10), a director that limits rushes, hiding and peeking, four insanity stages, chalk messages, new intro and jump scares, and the escape ending (deadmast.js).
- Boss Rush: movement and attack chains per boss, five new attacks and five big moments (rushplan.js), solid models (rushmodel.js), poses (rushpose.js), attack effects (rushsolid.js).
- MAPVER is 135: players on older versions cannot join.
- Tests: build with PR_DEV=1, then tools/rush-test.mjs and tools/dead-escape-test.mjs. Both use tools/play.mjs and headless Chrome.
