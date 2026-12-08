# v83: achievements
achievements.js: 164 achievements in 7 categories (Victory, Combat, Game modes, Explorer, Collector, Social, Fun; some Fun ones are secret). Each is "counter >= number". Progress is stored in profile.ach ({u:unlocks, c:counters, s:sets}) so it syncs with accounts.
Feeds: game.js handleEvent -> achEv (kills, headshots, weapon types, emotes, chests, knocks, revives, death causes), game.js update -> achTick (distance, cars, gliding, weather, supernova, rift shifts), emote.js awardTokens -> achMatchEnd (wins, modes, streaks, time of day ...).
Hooks: shop/locker (spent, bought), addTokens (tokensEarned), quests, friends, profile description, account login, save export, lobby host/join, go() (tabs visited).
loot.js: the 'cho' (chest opened) event now carries by / sp / ab; knock.js: 'ntf' events carry kb / rv / rvd.
Existing players: the first load credits what the match history already proves, silently (no popup flood).
UI: popup (#achPop, top centre, queues, speeds up when many) and a new Achievements tab. Tests: tools/achievements-test.js.

# v84: accounts without a server address, safer account switching
accounts.js: server address = typed override > server.json > page origin; acctProbe() checks /api/ping so a plain website (404/405/501) is never treated as the server; no server -> device accounts (localApi, browser storage); friends / card / presence skip device accounts. Switching accounts loads that account's own progress (owner tracking); logout saves first; pushes are serialized and wait for the first pull; identical progress is not a conflict; saveProfile is blocked while a different save is being applied (main.js). Test: tools/account-switch-test.js.

# v85: accounts and matchmaking always use the game's own address
acctServer() = location.origin (http/https) only: no typed address, no server.json, the Advanced box is gone. No server there -> device accounts (v84 fallback) and the public PeerJS cloud for rooms.

# v86: multiplayer fallback fix
net.js: when the guest's own-server attempt failed, Net.join closed the connection after the fallback had already started a new one, so the fallback to the public PeerJS cloud never worked. It now closes first. A failed host peer is destroyed so it cannot keep reconnecting. Verified with a fake server whose WebSockets are refused (host + guest both fall back to the cloud and connect) and with the normal path.
