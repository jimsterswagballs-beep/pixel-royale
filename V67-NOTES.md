# v67: anti-cheat (on top of v66)
The host runs the match and other players only send inputs, so the checks live on the host (anticheat.js, called from netsync.js `onNetMessage` before anything is acted on). A modified client can send anything; it can no longer make the host believe an impossible thing.

## What is checked
- **Firewall**: only known message types, finite numbers in range, cleaned copies of every message (no extra fields pass through), per-type rate limits. net.js also drops/kicks a connection that sends more than 400 messages per second for 2 s.
- **Movement**: teleports and speed over about half a second are clamped back (rubber-band) and scored: ground 28 m/s, airborne 60, free-fall/glide 90, climbing 45 (sprint is 9.4, dashes 27 for 0.3 s, so honest play never gets near). Positions outside the world or with NaN are refused. Teleports done by the host (reboot) are recognised.
- **Weapons**: a shot must use a weapon the host actually handed that player (ledger written where the `grant` event is sent: loot.js hostPick and auto pickup, knock.js reboot), a real unit aim vector, roughly where the player is looking (within 90 degrees of the last reported view), at a possible fire rate (1.7x the weapon's rps, burst 4), without firing more than about 1.5 magazines without a pause of 0.6 of a reload, and with ammo the host handed out (ledger + slack).
- **Items**: heals cost from the points of healing the host handed out (medkits, shields, chug) plus a small free allowance (5 HP/s, max 60) for hero abilities and drinks; throwables, traps and air strikes need the item; dropping a weapon or item needs it in the ledger (no more spawning a legendary by sending a drop message).
- **Cars**: throttle and steering clamped to -1..1. Builds, abilities, traps and strikes must be within reach of the player.
- **Punishment**: each violation adds points (decay 1.2/s). At 100 the player is removed, announced to everyone ("X was removed: cheating detected"), and the peer id is banned from the room (net.js `banned`). Reasons are logged with console.warn on the host.
- **Client side**: a normal build no longer puts `window.app` / `window.__W` on the page (console cheats and bookmarklets used them). Build with `PR_DEV=1 node build.mjs` to get them back for testing.

## Tuning (anticheat.js)
`AC.on`, `AC.ledger` (set false to switch off only the item/weapon ownership checks), `AC.kick`, `AC.decay`, speed caps `maxGround/maxAir/maxDrop/maxUp`, `AC.ammoSlack`, and the rate table `LIM`. If a legitimate move or item ever gets refused, the host console shows the reason (`[anticheat] ... (reason)`).

## Tested
- 29 checks in Node with simulated cheaters (speed hack kicked after about 1 s and held to ~3% of the distance it claimed, teleport, flood, infinite ammo/no reload, 4x fire rate, silent aim, made-up weapons, infinite healing, item duplication, NaN/garbage) and honest players (sprint, dash, launch-pad flight, free fall, three magazines of an AR, shotgun, medkit plus bandages, chug jug, a drop): no false flags.
- In the real game (headless Chrome): a bot turned into a fake remote player; weapons handed through the real pickup path fire, un-granted ones are refused, a 200 m jump is clamped, garbage messages do not crash the host; the production build loads with no page errors and no exposed globals.
- NOT tested: a real online match with several people over PeerJS (the test sandbox has no signalling server), so watch the host console in your first online games for false `[anticheat]` lines.

## Limits (cannot be fixed in a peer-to-peer browser game)
- The host is trusted. A hacked host can do anything; a dedicated server (or a host you control) is the only real fix for ranked/competitive play.
- Read-only cheats (wallhack/ESP, loot ESP) cannot be detected: every client receives every player's position. Per-player culling of the snapshots would reduce it but is a larger change.
- Aimbots that stay within the 90 degree view check look like good aim. The client code can always be modified; this only makes cheating much harder and makes impossible actions fail.
