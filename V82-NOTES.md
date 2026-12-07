# v82: accounts and multiplayer on one server address
server/server.mjs: zero-dependency PeerJS signalling (WebSocket upgrade at /peerjs, GET /peerjs/id, OPEN / ID-TAKEN / OFFER / ANSWER / CANDIDATE / LEAVE / EXPIRE, src forced to the real sender, 64 KB frame cap, per-IP caps, 60 s idle drop). /api/ping now {v:2,peer:true}.
net.js: sigFor(base) asks /api/ping once (cached 15 s); if peer:true, Peer gets {host,port,secure,path:'/',key:'peerjs'}. Host falls back to the PeerJS cloud if the own server fails (network / signal-timeout / server-error); a guest whose room is not found there tries the cloud once.
main.js: net.base = acctServer() before host / join. accounts.js: help text. Test: tools/multiplayer-test.js (two browsers, one server).
