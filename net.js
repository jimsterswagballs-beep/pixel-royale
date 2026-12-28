import Peer from 'peerjs';
const ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const genCode=()=>Array.from({length:5},()=>ALPHA[Math.floor(Math.random()*ALPHA.length)]).join('');
// v79: more STUN servers plus a public TURN relay as the last resort, so players behind strict routers / school or office networks can still connect.
export const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:global.stun.twilio.com:3478'},{urls:'stun:stun.cloudflare.com:3478'},
 {urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'}],iceCandidatePoolSize:4};
// plain-language reason for every way a connection can fail
export const netErr=e=>({'peer-unavailable':'Room not found. Check the code, and make sure the host is still in the lobby.','timeout':'The host did not answer. They may be behind a strict firewall, or the code is old. Try again, or try a different network.',
 'network':'Could not reach the matchmaking server. Check your internet connection (or a firewall / VPN blocking it) and try again.','signal-timeout':'Could not reach the matchmaking server in time. Check your internet connection and try again.',
 'server-error':'The matchmaking server had a problem. Try again in a moment.','browser-incompatible':'This browser does not support online play. Try Chrome, Edge or Firefox.','webrtc':'A direct connection could not be made (firewall or router). Try another network.',
 'unavailable-id':'That room is already in use. Create a new one.'}[e]||('Could not connect ('+e+').'));

// v82: matchmaking goes through the SAME server address as accounts when that server supports it (/api/ping says peer:true).
// No server, an old server, or one that is down -> the public PeerJS cloud, exactly like before.
export const sigCache=new Map();   // base -> {t,o}
export async function sigFor(base){
 try{const o=JSON.parse(localStorage.getItem('brg_peerserver')||'null');if(o&&o.host)return{key:'peerjs',path:'/',...o}}catch(e){}   // optional override (testing / your own PeerJS server)
 if(!base)return null;const c=sigCache.get(base);if(c&&Date.now()-c.t<15000)return c.o;
 let o=null;
 try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),2500);const r=await fetch(base+'/api/ping',{signal:ctl.signal});clearTimeout(t);const j=await r.json();
  if(j&&j.pixelRoyale&&j.peer){const u=new URL(base),secure=u.protocol==='https:';o={host:u.hostname,port:+u.port||(secure?443:80),secure,path:'/',key:'peerjs'}}}catch(e){}
 sigCache.set(base,{t:Date.now(),o});return o}
const SIG_FAIL=['network','signal-timeout','server-error'];
const BEAT=3000,CLIENT_DEAD=30000,HOST_DEAD=45000;
export class LocalNet{constructor(){this.isHost=true;this.peers=new Map()}send(){}toHost(){}broadcast(){}}
export class Net{
 constructor(){this.peer=null;this.conns=new Map();this.hostConn=null;this.isHost=false;this.code='';this.myPeer='';this.banned=new Set();this.base='';this.rtt=0;this.beat=0;this.lastPong=0;
  this.onMsg=()=>{};this.onJoin=()=>{};this.onLeave=()=>{};this.onClosed=()=>{};this.onError=()=>{};this.onStatus=()=>{}}
 get peers(){return this.conns}
 host(cb){this.isHost=true;this.onStatus('Contacting matchmaking server...');
  sigFor(this.base).then(so=>this._host((e,c)=>{if(e&&so&&SIG_FAIL.includes(e)){sigCache.delete(this.base);this._host(cb,0,null)}else cb(e,c)},0,so))}   // own server failed (e.g. proxy without WebSocket): fall back to the PeerJS cloud
 _host(cb,tries,so){
  this.isHost=true;this.code=genCode();let opened=false,finished=false;
  const fin=e=>{if(finished)return;finished=true;clearTimeout(sig);if(e){try{p.destroy()}catch(x){}}cb(e,this.code)};   // a failed peer is dropped so it cannot keep reconnecting
  this.onStatus('Contacting matchmaking server...');
  const p=this.peer=new Peer('brg-'+this.code,{config:ICE,debug:0,...(so||{})});
  const sig=setTimeout(()=>{if(!opened){try{p.destroy()}catch(e){}if(tries<2)this._host(cb,tries+1,so);else fin('signal-timeout')}},10000);   // v79: retry instead of hanging
  p.on('open',id=>{opened=true;this.myPeer=id;fin(null)});
  p.on('connection',c=>{
   if(this.banned.has(c.peer)){try{c.close()}catch(e){}return}   // v67: removed for cheating or flooding
   // v67: flood guard. More than 400 messages in a second for two seconds in a row removes the connection; above 800 in one second they are dropped unread.
   let n=0,bad=0;c._seen=Date.now();const iv=setInterval(()=>{bad=n>400?bad+1:0;n=0;if(bad>=2){this.banned.add(c.peer);try{c.close()}catch(e){}}
    if(Date.now()-c._seen>HOST_DEAD){try{c.close()}catch(e){}}},1000);   // v79: silent drops (laptop lid, wifi gone) are noticed
   c.on('open',()=>{this.conns.set(c.peer,c);this.onJoin(c.peer)});
   c.on('data',d=>{n++;if(n>800||!d||typeof d!=='object')return;c._seen=Date.now();
    if(d._p!==undefined){try{c.send({_q:d._p})}catch(e){}return}   // heartbeat from a guest: answer it
    this.onMsg(c.peer,d)});
   c.on('close',()=>{clearInterval(iv);this.conns.delete(c.peer);this.onLeave(c.peer)});
   c.on('error',()=>{})});
  p.on('error',err=>{const t=err.type||'error';
   if(t==='unavailable-id'&&tries<5){try{p.destroy()}catch(e){}clearTimeout(sig);this._host(cb,tries+1,so)}
   else if(!opened&&(t==='network'||t==='server-error'||t==='socket-error'||t==='socket-closed')&&tries<2){try{p.destroy()}catch(e){}clearTimeout(sig);setTimeout(()=>this._host(cb,tries+1,so),1500*(tries+1))}
   else if(!opened)fin(t==='socket-error'||t==='socket-closed'?'network':t);else this.onError(err)});
  p.on('disconnected',()=>{try{p.reconnect()}catch(e){}})}
 join(code,cb){this.isHost=false;this.onStatus('Contacting matchmaking server...');
  sigFor(this.base).then(so=>this._join(code,e=>{if(e&&so&&(SIG_FAIL.includes(e)||e==='peer-unavailable')){sigCache.delete(this.base);this._join(code,e2=>cb(e2&&SIG_FAIL.includes(e2)?e:e2),null)}else cb(e)},so))}   // not found on our server: the host may be on the PeerJS cloud
 _join(code,cb,so){
  this.isHost=false;this.code=code.toUpperCase().trim();let done=false,attempt=0,sigOk=false;
  const fail=e=>{if(done)return;done=true;clearTimeout(sigTO);this.close();cb(e)};   // close first: cb may start a fallback join, which must not be closed again
  const p=this.peer=new Peer({config:ICE,debug:0,...(so||{})});
  this.onStatus('Contacting matchmaking server...');
  const sigTO=setTimeout(()=>{if(!sigOk)fail('signal-timeout')},10000);
  const tryConn=()=>{if(done||!this.peer)return;attempt++;this.onStatus('Connecting to host'+(attempt>1?' (try '+attempt+' of 3)':'')+'...');
   const c=p.connect('brg-'+this.code,{reliable:true,serialization:'json'});this.hostConn=c;
   const t=setTimeout(()=>{if(done||c.open)return;try{c.close()}catch(e){}if(attempt<3)tryConn();else fail('timeout')},attempt===1?9000:12000);
   c.on('open',()=>{if(done)return;clearTimeout(t);done=true;this.onStatus('Connected');this.startBeat();cb(null)});
   c.on('data',d=>{if(d&&d._q!==undefined){this.rtt=Math.max(1,Date.now()-d._q);this.lastPong=Date.now();return}this.onMsg('host',d)});
   c.on('close',()=>{clearTimeout(t);if(done&&this.hostConn===c)this.onClosed()});c.on('error',()=>{})};
  p.on('open',id=>{sigOk=true;clearTimeout(sigTO);this.myPeer=id;tryConn()});
  p.on('error',err=>{const t=err.type||'error';
   if(!done){if(t==='peer-unavailable'){if(attempt<2)setTimeout(tryConn,1500);else fail('peer-unavailable')}   // the host may only just have opened the room
    else if(t==='network'||t==='server-error'||t==='socket-error'||t==='socket-closed')fail(sigOk?'webrtc':'network');else fail(t)}
   else this.onError(err)})}
 // guests ping the host every few seconds: gives a latency number and notices a host that vanished without closing
 startBeat(){clearInterval(this.beat);this.lastPong=Date.now();this.beat=setInterval(()=>{
   if(this.hostConn&&this.hostConn.open)try{this.hostConn.send({_p:Date.now()})}catch(e){}
   if(Date.now()-this.lastPong>CLIENT_DEAD){clearInterval(this.beat);const f=this.onClosed;try{this.hostConn&&this.hostConn.close()}catch(e){}this.hostConn=null;f&&f()}},BEAT)}
 send(pid,msg){const c=this.conns.get(pid);if(c&&c.open)try{c.send(msg)}catch(e){}}
 broadcast(msg){for(const c of this.conns.values())if(c.open)try{c.send(msg)}catch(e){}}
 toHost(msg){if(this.hostConn&&this.hostConn.open)try{this.hostConn.send(msg)}catch(e){}}
 close(){clearInterval(this.beat);try{this.peer&&this.peer.destroy()}catch(e){}this.peer=null;this.conns.clear();this.hostConn=null}
}
