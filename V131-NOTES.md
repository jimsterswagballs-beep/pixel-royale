# v131 (7.2): balance and pointer

- Balance came from simulated matches (bots, no drawing). Before: Big Cuddle caused nearly every knockout, duos never left round 2, full crews ended in round 5.
- Big Cuddle: `n:3` with a push, rests 3.2 s, then picks a new target. Hearts: 4 for one or two players (`cwMax`), 3 otherwise.
- No second chances: `c.sc` is 0 for every crew. The `sc` event and `cwSelf` still work if it is ever raised.
- Pixels per round: x .62 / .8 / .92 for 1 / 2 / 3 players.
- `crewpoint.js`: `cwNear` (HUD arrow, moved out of crewhud), `cwNearPick` (groups, friends, no flip-flop), `cwNearWay` (corners cut, cost around Big Cuddle), `cwPointVis` (floor trail and markers, two instanced meshes).
