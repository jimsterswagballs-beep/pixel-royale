# Pixel Royale account server

Lets players make an account and keep their progress (tokens, characters, skins, emotes, stats) across computers.

**One address for everything (v82):** the same server is also the multiplayer matchmaker (a built-in PeerJS-compatible signalling service on `/peerjs`). The server address the game uses for **Account** is the one it uses to create and join online rooms, so there is nothing else to set up. The game itself still runs directly between the players (peer to peer), so the server only carries tiny "introduction" messages.

    node server/server.mjs          # needs Node 18+, no npm install
    # open http://localhost:8787    (it also serves the game: ../dist from the source, or the folder next to server/ in the playable zip)

- Data lives in `server/data/` (`users.json`, `sessions.json`, `saves/*.json`). Back that folder up.
- Env vars: `PORT`, `DATA_DIR`, `STATIC_DIR`, `SESSION_DAYS`.
- Passwords are scrypt-hashed; logins return a random token. Use HTTPS in front of it when public (Caddy, nginx, Cloudflare Tunnel).
- Hosting the game somewhere else (itch.io, GitHub Pages)? Run the server anywhere and type its address into the game's **Account → Server** box.
- Graphics settings and key bindings stay per computer on purpose; only your profile and progress sync.

## Multiplayer matchmaking on this server (v82)
- Same port, same address: `GET /api/ping` answers `peer:true`, and the game then connects to `ws(s)://<address>/peerjs`.
- No server address, an older server, or an unreachable one: the game uses the public PeerJS cloud like before. A guest whose room code is not found on your server also tries the public cloud once.
- Behind a reverse proxy (nginx, Caddy, Cloudflare Tunnel) WebSocket upgrades must be passed on. Caddy and Cloudflare Tunnel do it by default; nginx needs `proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";`.
- If the game page is HTTPS, the server address must be HTTPS too (browsers block http/ws from an https page).
- Players behind strict networks may still need the TURN relay already listed in `net.js`; this server does not relay game traffic.

## Accounts and matchmaking use the game's own address (v85)
- The game always talks to the address it was opened from (the site you play on). There is no address to type and no `server.json`.
- Run the game from this server (`node server/server.mjs`, then open its address) and accounts + online rooms work for everyone who opens that address.
- If the game is opened from a plain website with no Pixel Royale server (or from a file), accounts become **device accounts** saved in that browser only, and online rooms use the public PeerJS cloud.
- Switching accounts: logging out saves your progress to the account; logging in as someone else loads that account's own progress (a new account starts fresh).

## One-click start (v90)
The playable zip has "Start Pixel Royale.bat" (Windows), "Start Pixel Royale.command" (Mac) and start-pixel-royale.sh (Linux). They run `node server/server.mjs --open`: the server starts, the game opens in the browser, and the addresses friends can use are printed. A second double-click just opens the running server. Needs Node.js 18+ installed once.
