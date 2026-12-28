// Multiplayer matchmaking through the account server (v82). Two browsers = two computers, both opened from the server on :8788 (DEV build).
// The public PeerJS cloud is blocked, so a pass proves rooms are created and joined through the same address as the accounts.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns']});
 const errs=[],ws=[];
 const mk=async n=>{const c=await b.newContext({viewport:{width:1000,height:600}});await c.route(/peerjs\.com/,r=>r.abort());const p=await c.newPage();
  p.on('pageerror',e=>errs.push(n+': '+e.message));p.on('websocket',w=>ws.push(n+' '+w.url().split('?')[0]));
  await p.addInitScript(()=>{try{if(!localStorage.getItem('brg_platform')){localStorage.setItem('brg_platform','pc');localStorage.setItem('brg_profile',JSON.stringify({s2seen:99}));localStorage.setItem('brg_settings',JSON.stringify({quality:'Low',gfxV:73}))}}catch(e){}});
  await p.goto('http://localhost:8788/index.html');await p.waitForTimeout(2500);return p};
 const T0=Date.now(),log=m=>console.error(((Date.now()-T0)/1000).toFixed(1)+'s '+m);
 const A=await mk('host'),B=await mk('guest');log('pages up');
 await A.evaluate(()=>{app.go('online')});await A.waitForTimeout(500);await A.evaluate(()=>app.hostLobby());await A.waitForTimeout(4000);
 const code=await A.evaluate(()=>app.lobby&&app.lobby.code);
 await B.evaluate(()=>{app.go('online')});await B.waitForTimeout(500);await B.evaluate(c=>app.joinLobby(c),code);await B.waitForTimeout(6000);
 const r={code,hostPlayers:await A.evaluate(()=>app.lobby&&app.lobby.players.length),guestInLobby:await B.evaluate(()=>!!(app.lobby&&app.lobby.players.length)),
  hostSignal:await A.evaluate(()=>app.net.peer&&app.net.peer.options.host+':'+app.net.peer.options.port),ws:[...new Set(ws)]};
 log(JSON.stringify(r));
 const C=await mk('late');log('late page up');await C.evaluate(()=>{app.go('online')});await C.waitForTimeout(500);await C.evaluate(()=>app.joinLobby('ZZZZZ'));await C.waitForTimeout(9000);
 r.badCode=await C.evaluate(()=>document.getElementById('onErr').textContent);
 console.log(JSON.stringify({...r,errs:errs.slice(0,4)}));await b.close();process.exit(r.hostPlayers>=2&&r.guestInLobby?0:1)})();
