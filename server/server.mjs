// Pixel Royale account server. No dependencies, Node 18+.
//   node server/server.mjs                 -> http://localhost:8787  (serves the game from ../dist too, so one process does everything)
// Env: PORT (8787), DATA_DIR (./data), STATIC_DIR (../dist), SESSION_DAYS (60)
// Accounts: username + password (scrypt hashed). Login returns a random token the game keeps in localStorage.
// Saves: one JSON document per account (the player's profile: tokens, owned characters / skins / emotes, stats ...).
// Put it behind HTTPS (Caddy, nginx, Cloudflare Tunnel ...) before exposing it to the internet, passwords travel in requests.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HERE=path.dirname(fileURLToPath(import.meta.url));
const PORT=+process.env.PORT||8787;
const DATA=path.resolve(process.env.DATA_DIR||path.join(HERE,'data'));
const STATIC=path.resolve(process.env.STATIC_DIR||[path.join(HERE,'..','dist'),path.join(HERE,'..')].find(d=>fs.existsSync(path.join(d,'index.html')))||path.join(HERE,'..','dist'));   // works from the source folder (dist) or from the playable zip (its own folder)
const SESSION_MS=(+process.env.SESSION_DAYS||60)*864e5;
const MAX_BODY=1.5*1024*1024;   // saves; profile pictures are capped separately (24 KB) inside the card
fs.mkdirSync(path.join(DATA,'saves'),{recursive:true});

const readJSON=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){return d}};
const writeJSON=(f,o)=>{const t=f+'.'+process.pid+'.tmp';fs.writeFileSync(t,JSON.stringify(o));fs.renameSync(t,f)};   // atomic
const USERS_F=path.join(DATA,'users.json'),SESS_F=path.join(DATA,'sessions.json');
let users=readJSON(USERS_F,{}),sessions=readJSON(SESS_F,{});
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const hashPw=(pw,salt)=>crypto.scryptSync(pw,salt,64).toString('hex');
const saveUsers=()=>writeJSON(USERS_F,users),saveSess=()=>writeJSON(SESS_F,sessions);
const saveFile=id=>path.join(DATA,'saves',id+'.json');

// ---- tiny in-memory rate limiter (per IP + bucket)
const hits=new Map();
function limited(ip,bucket,max,ms){const k=bucket+'|'+ip,t=Date.now();let a=(hits.get(k)||[]).filter(x=>t-x<ms);if(a.length>=max){hits.set(k,a);return true}a.push(t);hits.set(k,a);return false}
setInterval(()=>{const t=Date.now();for(const[k,a]of hits){if(!a.some(x=>t-x<36e5))hits.delete(k)}for(const[k,s]of Object.entries(sessions))if(s.exp<t)delete sessions[k];saveSess()},6e5).unref();

const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS','Access-Control-Max-Age':'86400'};
const send=(res,code,obj)=>{const b=JSON.stringify(obj);res.writeHead(code,{...CORS,'Content-Type':'application/json','Cache-Control':'no-store'});res.end(b)};
const body=req=>new Promise((ok,no)=>{let n=0;const c=[];req.on('data',d=>{n+=d.length;if(n>MAX_BODY){no(new Error('too big'));req.destroy()}else c.push(d)});req.on('end',()=>{try{ok(JSON.parse(Buffer.concat(c).toString()||'{}'))}catch(e){no(new Error('bad json'))}});req.on('error',no)});
const auth=req=>{const m=/^Bearer ([A-Za-z0-9_-]{20,80})$/.exec(req.headers.authorization||'');if(!m)return null;const s=sessions[sha(m[1])];if(!s||s.exp<Date.now())return null;return s};
const goodName=n=>typeof n==='string'&&/^[A-Za-z0-9_-]{3,20}$/.test(n),goodPw=p=>typeof p==='string'&&p.length>=6&&p.length<=100;
const newToken=uid=>{const tok=crypto.randomBytes(32).toString('base64url');sessions[sha(tok)]={uid,exp:Date.now()+SESSION_MS};saveSess();return tok};

async function api(req,res,url){
 const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim(),route=req.method+' '+url.pathname;
 if(route==='GET /api/ping')return send(res,200,{pixelRoyale:true,v:2,peer:true});   // peer:true = this server also does multiplayer matchmaking (PeerJS signalling at /peerjs)
 if(route==='POST /api/register'){
  if(limited(ip,'reg',8,36e5))return send(res,429,{error:'Too many new accounts from this network. Try again later.'});
  const b=await body(req);if(!goodName(b.user))return send(res,400,{error:'Username must be 3-20 letters, numbers, _ or -.'});if(!goodPw(b.pass))return send(res,400,{error:'Password must be at least 6 characters.'});
  const key=b.user.toLowerCase();if(users[key])return send(res,409,{error:'That username is taken.'});
  const salt=crypto.randomBytes(16).toString('hex'),id=crypto.randomBytes(12).toString('hex');
  users[key]={id,name:b.user,salt,hash:hashPw(b.pass,salt),created:Date.now()};saveUsers();return send(res,200,{user:b.user,token:newToken(id)});}
 if(route==='POST /api/login'){
  if(limited(ip,'login',12,6e4))return send(res,429,{error:'Too many attempts. Wait a minute.'});
  const b=await body(req),u=typeof b.user==='string'&&users[b.user.toLowerCase()];
  const okPw=u&&typeof b.pass==='string'&&crypto.timingSafeEqual(Buffer.from(hashPw(b.pass,u.salt),'hex'),Buffer.from(u.hash,'hex'));
  if(!okPw)return send(res,401,{error:'Wrong username or password.'});return send(res,200,{user:u.name,token:newToken(u.id)});}
 const s=auth(req);if(!s)return send(res,401,{error:'Please log in again.'});
 if(route==='POST /api/logout'){const m=/^Bearer (.+)$/.exec(req.headers.authorization);delete sessions[sha(m[1])];saveSess();return send(res,200,{ok:1})}
 if(route==='POST /api/password'){const b=await body(req),u=Object.values(users).find(x=>x.id===s.uid);if(!u)return send(res,404,{error:'No account.'});
  if(limited(ip,'pw',10,6e4))return send(res,429,{error:'Too many attempts.'});
  if(typeof b.old!=='string'||!crypto.timingSafeEqual(Buffer.from(hashPw(b.old,u.salt),'hex'),Buffer.from(u.hash,'hex')))return send(res,401,{error:'Current password is wrong.'});
  if(!goodPw(b.pass))return send(res,400,{error:'New password must be at least 6 characters.'});u.salt=crypto.randomBytes(16).toString('hex');u.hash=hashPw(b.pass,u.salt);saveUsers();
  for(const k of Object.keys(sessions))if(sessions[k].uid===s.uid)delete sessions[k];const tok=newToken(s.uid);return send(res,200,{token:tok})}   // other devices must log in again
 if(route==='GET /api/save'){const f=saveFile(s.uid);if(!fs.existsSync(f))return send(res,200,{save:null});return send(res,200,{save:readJSON(f,null)})}
 if(route==='PUT /api/save'){
  if(limited(ip,'save',60,6e4))return send(res,429,{error:'Saving too fast.'});
  const b=await body(req);if(!b.data||typeof b.data!=='object'||!b.data.profile||typeof b.data.profile!=='object')return send(res,400,{error:'Not a Pixel Royale save.'});
  const f=saveFile(s.uid),cur=fs.existsSync(f)?readJSON(f,null):null;
  if(cur&&!b.force&&b.baseTs!==cur.ts)return send(res,409,{error:'Changed on another computer.',save:cur});   // never silently overwrite progress made elsewhere
  const rec={ts:Date.now(),data:{profile:b.data.profile,binds:b.data.binds&&typeof b.data.binds==='object'?b.data.binds:undefined}};writeJSON(f,rec);return send(res,200,{ts:rec.ts})}
 const r2=await api2(req,res,url,s,ip,route);if(r2!==null)return r2;
 return send(res,404,{error:'Not found'});
}

// ---------------------------------------------------------------- v79: public profile cards, friends, presence, party invites
const presence=new Map();   // uid -> {t,status,room}   (memory only: it is live information)
const invites=new Map();    // uid -> [{from,room,ts}]  (memory only, expire after 3 minutes)
const byId=id=>Object.values(users).find(u=>u.id===id);
const keyOf=n=>typeof n==='string'?n.toLowerCase():'';
const num=(v,max)=>Math.max(0,Math.min(max,Math.floor(+v)||0));
const clean=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
function sanitizeCard(c){
 c=c&&typeof c==='object'?c:{};const av=c.avatar&&typeof c.avatar==='object'?c.avatar:{};const st=c.stats&&typeof c.stats==='object'?c.stats:{};
 let avatar={k:'char',v:'coolguy15'};
 if(av.k==='img'&&typeof av.v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(av.v)&&av.v.length<=24000)avatar={k:'img',v:av.v};
 else if(av.k==='char'&&/^[a-z0-9_]{2,40}$/.test(av.v))avatar={k:'char',v:av.v};
 return{name:clean(c.name,14)||'Player',desc:clean(c.desc,140),title:clean(c.title,24),banner:/^#[0-9a-fA-F]{6}$/.test(c.banner)?c.banner:'',avatar,char:/^[a-z0-9_]{2,40}$/.test(c.char)?c.char:'coolguy15',
  stats:{matches:num(st.matches,1e6),wins:num(st.wins,1e6),top10:num(st.top10,1e6),kills:num(st.kills,1e7),best:num(st.best,1e4),dmg:num(st.dmg,1e9),secs:num(st.secs,1e8),chars:num(st.chars,200),items:num(st.items,2000)},
  updated:Date.now()}}
const online=u=>{const p=presence.get(u.id);return p&&Date.now()-p.t<60000?p:null};
const friendView=u=>{const p=online(u);return{user:u.name,card:u.card||null,online:!!p,status:p?p.status:'',room:p&&p.room||''}};
const areFriends=(a,b)=>(a.friends||[]).includes(keyOf(b.name))&&(b.friends||[]).includes(keyOf(a.name));

async function api2(req,res,url,s,ip,route){
 const me=byId(s.uid);if(!me)return send(res,404,{error:'No account.'});
 me.friends=me.friends||[];me.inReq=me.inReq||[];me.outReq=me.outReq||[];
 if(route==='PUT /api/profile'){const b=await body(req);me.card=sanitizeCard(b.card);saveUsers();return send(res,200,{ok:1})}
 if(route==='GET /api/profile'){const u=users[keyOf(url.searchParams.get('user'))];if(!u)return send(res,404,{error:'No player with that name.'});
  const isF=u===me||areFriends(me,u);const v=friendView(u);if(!isF){v.online=false;v.status='';v.room=''}return send(res,200,{profile:v,friend:isF,self:u===me,pending:me.outReq.includes(keyOf(u.name)),incoming:me.inReq.includes(keyOf(u.name))})}
 if(route==='POST /api/presence'){const b=await body(req);presence.set(me.id,{t:Date.now(),status:clean(b.status,16)||'In menu',room:/^[A-Z0-9]{4,6}$/.test(b.room)?b.room:''});return send(res,200,{ok:1})}
 if(route==='GET /api/friends'){
  const list=me.friends.map(k=>users[k]).filter(Boolean).map(friendView).sort((a,b)=>b.online-a.online||a.user.localeCompare(b.user));
  const inv=(invites.get(me.id)||[]).filter(i=>Date.now()-i.ts<18e4);invites.set(me.id,inv);
  presence.set(me.id,{...(presence.get(me.id)||{status:'In menu',room:''}),t:Date.now()});
  return send(res,200,{friends:list,incoming:me.inReq.map(k=>users[k]&&{user:users[k].name,card:users[k].card||null}).filter(Boolean),outgoing:me.outReq.map(k=>users[k]&&users[k].name).filter(Boolean),invites:inv,now:Date.now()})}
 if(route==='POST /api/friends/request'){
  if(limited(ip,'freq',30,36e5))return send(res,429,{error:'Too many friend requests. Try later.'});
  const b=await body(req),k=keyOf(b.user),u=users[k];if(!u||u===me)return send(res,404,{error:'No player with that name.'});
  if(me.friends.includes(k))return send(res,409,{error:'Already friends.'});
  u.friends=u.friends||[];u.inReq=u.inReq||[];u.outReq=u.outReq||[];const mk=keyOf(me.name);
  if(me.inReq.includes(k)){me.inReq=me.inReq.filter(x=>x!==k);u.outReq=u.outReq.filter(x=>x!==mk);me.friends.push(k);u.friends.push(mk);saveUsers();return send(res,200,{state:'friends'})}   // they asked first: accept
  if(!me.outReq.includes(k)){if(me.outReq.length>=50)return send(res,400,{error:'Too many pending requests.'});if(u.inReq.length>=100)return send(res,400,{error:'That player has too many requests.'});me.outReq.push(k);u.inReq.push(mk);saveUsers()}
  return send(res,200,{state:'sent'})}
 if(route==='POST /api/friends/respond'){const b=await body(req),k=keyOf(b.user),u=users[k];const mk=keyOf(me.name);
  if(!u||!me.inReq.includes(k))return send(res,404,{error:'No such request.'});
  u.friends=u.friends||[];u.outReq=(u.outReq||[]).filter(x=>x!==mk);me.inReq=me.inReq.filter(x=>x!==k);
  if(b.accept){if(!me.friends.includes(k))me.friends.push(k);if(!u.friends.includes(mk))u.friends.push(mk)}saveUsers();return send(res,200,{ok:1})}
 if(route==='POST /api/friends/remove'){const b=await body(req),k=keyOf(b.user),u=users[k],mk=keyOf(me.name);
  me.friends=me.friends.filter(x=>x!==k);me.outReq=me.outReq.filter(x=>x!==k);if(u){u.friends=(u.friends||[]).filter(x=>x!==mk);u.outReq=(u.outReq||[]).filter(x=>x!==mk)}saveUsers();return send(res,200,{ok:1})}
 if(route==='POST /api/invite'){
  if(limited(ip,'inv',60,36e5))return send(res,429,{error:'Too many invites.'});
  const b=await body(req),u=users[keyOf(b.user)];if(!u||!areFriends(me,u))return send(res,403,{error:'You can only invite friends.'});
  if(!/^[A-Z0-9]{4,6}$/.test(b.room))return send(res,400,{error:'Bad room code.'});
  const l=(invites.get(u.id)||[]).filter(i=>i.from!==me.name&&Date.now()-i.ts<18e4);l.push({from:me.name,room:b.room,ts:Date.now()});invites.set(u.id,l.slice(-10));return send(res,200,{ok:1})}
 return null}


// ---------------------------------------------------------------- v82: multiplayer matchmaking on the same address as the accounts
// A zero-dependency PeerJS signalling server (same protocol as the public PeerJS cloud / peerjs-server). It only introduces players to each other
// (room code -> WebRTC offer / answer / ICE candidates); the game itself still flows directly between the players, so this costs almost no bandwidth.
const PEERS=new Map();   // id -> {id,token,ws,ip,seen}
const WS_MAX=64*1024,PEER_MAX=3000,PER_IP=30;
const wsFrame=(op,buf)=>{const n=buf.length,h=n<126?Buffer.from([0x80|op,n]):n<65536?Buffer.from([0x80|op,126,n>>8,n&255]):(()=>{const b=Buffer.alloc(10);b[0]=0x80|op;b[1]=127;b.writeBigUInt64BE(BigInt(n),2);return b})();return Buffer.concat([h,buf])};
function wsAttach(req,socket){   // RFC 6455 handshake + frame reader / writer
 const key=req.headers['sec-websocket-key'];if(!key||String(req.headers.upgrade).toLowerCase()!=='websocket'){socket.destroy();return null}
 socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
 socket.setNoDelay(true);
 const ws={open:true,onText:()=>{},onClose:()=>{},
  send(t){if(this.open)try{socket.write(wsFrame(1,Buffer.from(t)))}catch(e){}},
  close(code=1000){if(!this.open)return;this.open=false;try{const b=Buffer.alloc(2);b.writeUInt16BE(code);socket.end(wsFrame(8,b))}catch(e){}setTimeout(()=>socket.destroy(),500).unref();this.onClose()}};
 let buf=Buffer.alloc(0),frag=[],fragN=0;
 socket.on('data',d=>{buf=Buffer.concat([buf,d]);
  for(;;){if(buf.length<2)return;const b0=buf[0],b1=buf[1],fin=!!(b0&0x80),op=b0&15,masked=!!(b1&0x80);let len=b1&127,off=2;
   if(len===126){if(buf.length<4)return;len=buf.readUInt16BE(2);off=4}else if(len===127){if(buf.length<10)return;const big=buf.readBigUInt64BE(2);if(big>BigInt(WS_MAX))return ws.close(1009);len=Number(big);off=10}
   if(!masked||len>WS_MAX)return ws.close(masked?1009:1002);if(buf.length<off+4+len)return;
   const mask=buf.subarray(off,off+4),pay=Buffer.from(buf.subarray(off+4,off+4+len));for(let i=0;i<len;i++)pay[i]^=mask[i&3];buf=buf.subarray(off+4+len);
   if(op===8){return ws.close(1000)}if(op===9){socket.write(wsFrame(10,pay));continue}if(op===10)continue;
   if(op===1||op===0){if(op===1)frag=[];frag.push(pay);fragN=op===1?len:fragN+len;if(fragN>WS_MAX)return ws.close(1009);if(fin){const t=Buffer.concat(frag).toString();frag=[];fragN=0;ws.onText(t)}}}});
 socket.on('close',()=>{if(ws.open){ws.open=false;ws.onClose()}});socket.on('error',()=>{});
 return ws}
const peerId=()=>crypto.randomBytes(9).toString('base64url');
function peerDrop(c){if(PEERS.get(c.id)===c)PEERS.delete(c.id)}
function peerUpgrade(req,socket,url){
 const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim();
 const id=url.searchParams.get('id')||'',token=url.searchParams.get('token')||'';
 const bad=!/^[A-Za-z0-9_-]{1,64}$/.test(id)||!/^[A-Za-z0-9_-]{1,64}$/.test(token);
 let perIp=0;for(const c of PEERS.values())if(c.ip===ip)perIp++;
 if(bad||PEERS.size>=PEER_MAX||(perIp>=PER_IP&&!PEERS.has(id))||limited(ip,'peerconn',120,6e4)){socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');return socket.destroy()}
 const ws=wsAttach(req,socket);if(!ws)return;
 const old=PEERS.get(id);
 if(old&&old.token!==token){ws.send(JSON.stringify({type:'ID-TAKEN',payload:{msg:'ID is taken'}}));return ws.close(1008)}
 if(old){old.ws.onClose=()=>{};old.ws.close(1000)}   // same player reconnecting
 const c={id,token,ws,ip,seen:Date.now()};PEERS.set(id,c);
 let n=0;const iv=setInterval(()=>{n=0},1e4);iv.unref();
 ws.onClose=()=>{clearInterval(iv);peerDrop(c)};
 ws.onText=t=>{c.seen=Date.now();if(++n>400)return ws.close(1008);let m;try{m=JSON.parse(t)}catch(e){return}if(!m||typeof m!=='object')return;
  const type=m.type;if(type==='HEARTBEAT')return;
  if(!['OFFER','ANSWER','CANDIDATE','LEAVE','EXPIRE'].includes(type)||typeof m.dst!=='string')return;
  const d=PEERS.get(m.dst);
  if(d&&d.ws.open)d.ws.send(JSON.stringify({type,src:c.id,dst:d.id,payload:m.payload}));   // src is always the real sender, never what the client claims
  else if(type!=='LEAVE'&&type!=='EXPIRE')ws.send(JSON.stringify({type:'EXPIRE',src:m.dst,dst:c.id}))};   // nobody there: the game shows "Room not found"
 ws.send(JSON.stringify({type:'OPEN'}))}
setInterval(()=>{const t=Date.now();for(const c of PEERS.values())if(t-c.seen>6e4)c.ws.close(1001)},15e3).unref();   // silent drops (wifi gone, laptop shut)

const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.mp4':'video/mp4','.json':'application/json','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'};
function serveStatic(req,res,url){
 if(!fs.existsSync(STATIC)){res.writeHead(404,CORS);return res.end('Game files not found. Build the game (node build.mjs) or set STATIC_DIR.')}
 let p=decodeURIComponent(url.pathname);if(p.endsWith('/'))p+='index.html';const f=path.resolve(STATIC,'.'+p);
 if(!f.startsWith(STATIC+path.sep)&&f!==STATIC){res.writeHead(403);return res.end()}
 fs.stat(f,(e,st)=>{if(e||!st.isFile()){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream','Content-Length':st.size});fs.createReadStream(f).pipe(res)})}

const server=http.createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://x');
  if(req.method==='OPTIONS'){res.writeHead(204,CORS);return res.end()}
  if(url.pathname==='/peerjs/id'){res.writeHead(200,{...CORS,'Content-Type':'text/html','Cache-Control':'no-store'});return res.end(peerId())}
  if(url.pathname==='/peerjs'){return send(res,200,{name:'Pixel Royale matchmaking',description:'PeerJS-compatible signalling',website:''})}
  if(url.pathname.startsWith('/api/'))return await api(req,res,url);
  if(req.method==='GET'||req.method==='HEAD')return serveStatic(req,res,url);
  res.writeHead(405);res.end()}
 catch(e){if(!res.headersSent)send(res,e.message==='too big'?413:400,{error:e.message==='too big'?'Save too large.':'Bad request.'});else res.end()}
});
server.on('upgrade',(req,socket)=>{try{const url=new URL(req.url,'http://x');if(url.pathname==='/peerjs')return peerUpgrade(req,socket,url)}catch(e){}socket.destroy()});
// v90: one-click hosting. "node server/server.mjs --open" (what the Start scripts run) also opens the game in the browser and prints the addresses friends can use.
const openBrowser=url=>{try{const c=process.platform==='win32'?['cmd',['/c','start','',url]]:process.platform==='darwin'?['open',[url]]:['xdg-open',[url]];spawn(c[0],c[1],{stdio:'ignore',detached:true}).on('error',()=>{}).unref()}catch(e){}};
const WANT_OPEN=process.argv.includes('--open')||!!process.env.PR_OPEN;
server.on('error',async e=>{
 if(e.code==='EADDRINUSE'){   // already running (a second double-click): just open it
  try{const r=await fetch(`http://localhost:${PORT}/api/ping`);const j=await r.json();if(j&&j.pixelRoyale){console.log(`Pixel Royale server is already running on http://localhost:${PORT}`);if(WANT_OPEN)openBrowser(`http://localhost:${PORT}`);setTimeout(()=>process.exit(0),800);return}}catch(x){}
  console.log(`Port ${PORT} is used by another program. Close it, or start with a different port (PORT=8788 node server/server.mjs).`);process.exit(1)}
 console.log('Server error:',e.message);process.exit(1)});
server.listen(PORT,async()=>{
 console.log(`Pixel Royale server on http://localhost:${PORT}  (accounts + friends + multiplayer matchmaking, data: ${DATA})`);
 try{const os=await import('node:os');const ips=Object.values(os.networkInterfaces()).flat().filter(n=>n&&n.family==='IPv4'&&!n.internal).map(n=>n.address);
  if(ips.length){console.log('Friends on the same Wi-Fi / network can play at:');for(const ip of ips)console.log(`  http://${ip}:${PORT}`)}
  console.log('Friends over the internet: put this server behind a tunnel (e.g. cloudflared tunnel --url http://localhost:'+PORT+') or forward the port, then share that address.')}catch(e){}
 if(WANT_OPEN)setTimeout(()=>openBrowser(`http://localhost:${PORT}`),400)});
