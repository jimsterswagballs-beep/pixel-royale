// v89: friends without a Pixel Royale server. Used by device accounts (an account saved in this browser, made when the game page has no server).
// It answers the same calls as server/server.mjs (/api/friends, /api/friends/request, /respond, /remove, /api/invite, /api/profile, /api/presence), so the
// Friends screen, invites and profile cards work unchanged. Matchmaking goes through the same address as the account (the game's own server if it has
// one, otherwise the public PeerJS cloud, the same place online rooms use). While the game is open, every account is reachable at the peer id
// "prf-<username>", which is also how a message proves who it is from: the connection's peer id has to match the name it claims.
// Limits: both players need the game open for a request, an invite or the online dot to get through (a request is kept and re-sent for 7 days),
// and a username can be claimed by anyone while its owner is offline (there is no server to own names).
import Peer from 'peerjs';
import {ICE,sigFor} from './net.js';

const keyOf=n=>String(n||'').toLowerCase();
const pidOf=n=>'prf-'+keyOf(n);
const NAME=/^[A-Za-z0-9_-]{3,20}$/,ROOM=/^[A-Z0-9]{4,6}$/;
const clean=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
const num=(v,max)=>Math.max(0,Math.min(max,Math.floor(+v)||0));
export function sanitizeCard(c){
 c=c&&typeof c==='object'?c:{};const av=c.avatar&&typeof c.avatar==='object'?c.avatar:{};const st=c.stats&&typeof c.stats==='object'?c.stats:{};
 let avatar={k:'char',v:'coolguy15'};
 if(av.k==='img'&&typeof av.v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(av.v)&&av.v.length<=24000)avatar={k:'img',v:av.v};
 else if(av.k==='char'&&/^[a-z0-9_]{2,40}$/.test(av.v))avatar={k:'char',v:av.v};
 return{name:clean(c.name,14)||'Player',desc:clean(c.desc,140),title:clean(c.title,24),banner:/^#[0-9a-fA-F]{6}$/.test(c.banner)?c.banner:'',avatar,char:/^[a-z0-9_]{2,40}$/.test(c.char)?c.char:'coolguy15',
  stats:{matches:num(st.matches,1e6),wins:num(st.wins,1e6),top10:num(st.top10,1e6),kills:num(st.kills,1e7),best:num(st.best,1e4),dmg:num(st.dmg,1e9),secs:num(st.secs,1e8),chars:num(st.chars,200),items:num(st.items,2000)},
  updated:Date.now()}}
const ONLINE_MS=26000,PING_MS=8000,DAY=864e5;
const arr=a=>Array.isArray(a)?a:[];

export class P2PFriends{
 constructor(app,user){
  this.app=app;this.user=user;this.me=keyOf(user);this.store='brg_p2pf_'+this.me;
  let s={};try{s=JSON.parse(localStorage.getItem(this.store)||'{}')||{}}catch(e){}
  this.st={friends:arr(s.friends),inReq:arr(s.inReq),outReq:arr(s.outReq),declined:arr(s.declined),pendingRm:arr(s.pendingRm),pendingAcc:arr(s.pendingAcc),card:s.card||null};
  this.live=new Map();this.conns=new Map();this.linking=new Map();this.pending=new Map();this.fail=new Map();
  this.err='';this.invites=[];this.status='In menu';this.room='';this.dead=false;this.ready=false;this.dirty=false;this.peer=null;
  this.open();this.timer=setInterval(()=>this.tick(),PING_MS)}
 save(){this.dirty=false;try{localStorage.setItem(this.store,JSON.stringify(this.st))}catch(e){}}
 card(){return this.st.card||(this.app.profCard?this.app.profCard():null)}
 stop(){this.dead=true;clearInterval(this.timer);clearTimeout(this.rt);for(const c of this.conns.values())try{c.close()}catch(e){}try{this.peer&&this.peer.destroy()}catch(e){}this.save()}
 // ---- connection to the matchmaking server
 async open(){
  if(this.dead)return;
  let so=null;try{so=await sigFor(this.app.acctServer?this.app.acctServer():'')}catch(e){}
  if(this.dead)return;
  let p;try{p=new Peer(pidOf(this.user),{config:ICE,debug:0,...(so||{})})}catch(e){this.err='peer';this.retry();return}
  this.peer=p;this.ready=false;
  p.on('open',()=>{if(this.peer!==p)return;this.ready=true;this.err='';this.tick()});
  p.on('connection',c=>this.incoming(c));
  p.on('disconnected',()=>{if(!this.dead&&this.peer===p)try{p.reconnect()}catch(e){}});
  p.on('error',err=>{const t=err&&err.type;
   if(t==='peer-unavailable'){const m=/(prf-[a-z0-9_-]+)/.exec(err.message||'');const w=m&&this.pending.get(m[1]);if(w)w('offline');return}
   if(t&&t!=='peer-unavailable')this.err=t;
   if(!this.ready&&(t==='unavailable-id'||t==='network'||t==='server-error'||t==='socket-error'||t==='socket-closed')){try{p.destroy()}catch(e){}if(this.peer===p)this.retry(t==='unavailable-id'?3500:10000)}})}
 retry(ms){clearTimeout(this.rt);if(!this.dead)this.rt=setTimeout(()=>this.open(),ms||10000)}   // e.g. the name is still held by a tab that was just closed
 // ---- talking to one friend
 link(user){
  const k=keyOf(user),id=pidOf(user),c=this.conns.get(k);
  if(c&&c.open)return Promise.resolve(c);
  if(!this.ready||!this.peer)return Promise.reject(new Error('offline'));
  const bf=this.fail.get(k);if(bf&&Date.now()<bf)return Promise.reject(new Error('offline'));
  let pr=this.linking.get(k);if(pr)return pr;
  pr=new Promise((res,rej)=>{
   let done=false,to=0;const conn=this.peer.connect(id,{reliable:true,serialization:'json'});
   const fin=e=>{if(done)return;done=true;clearTimeout(to);this.pending.delete(id);this.linking.delete(k);
    if(e){this.fail.set(k,Date.now()+(e==='offline'?10000:6000));try{conn.close()}catch(x){}rej(new Error('offline'))}else{this.fail.delete(k);res(conn)}};
   to=setTimeout(()=>fin('timeout'),7000);this.pending.set(id,fin);
   conn.on('open',()=>{this.conns.set(k,conn);this.wire(conn,k);fin(null)});
   conn.on('error',()=>fin('error'))});
  this.linking.set(k,pr);return pr}
 wire(c,k){c.on('data',d=>this.onData(c,k,d));c.on('close',()=>{if(this.conns.get(k)===c)this.conns.delete(k)});c.on('error',()=>{})}
 incoming(c){
  const k=/^prf-[a-z0-9_-]{3,20}$/.test(c.peer||'')?c.peer.slice(4):'';if(!k||k===this.me){try{c.close()}catch(e){}return}   // only named accounts may talk to us
  c.on('open',()=>{const o=this.conns.get(k);if(!o||!o.open)this.conns.set(k,c)});this.wire(c,k)}
 send(c,m){try{c.send(m)}catch(e){}}
 makeFriends(name,card){
  const k=keyOf(name);this.st.inReq=this.st.inReq.filter(o=>keyOf(o.user)!==k);this.st.outReq=this.st.outReq.filter(o=>keyOf(o.user)!==k);this.st.declined=this.st.declined.filter(x=>x!==k);
  this.st.pendingRm=this.st.pendingRm.filter(x=>keyOf(x)!==k);
  const f=this.st.friends.find(x=>keyOf(x.user)===k);if(f){f.user=name;if(card)f.card=card}else this.st.friends.push({user:name,card:card||null});this.save()}
 onData(c,k,d){
  if(!d||typeof d!=='object')return;
  const name=NAME.test(d.from||'')&&keyOf(d.from)===k?d.from:k;   // the peer id proves the name; the text only gives its capital letters
  const fr=this.st.friends.find(f=>keyOf(f.user)===k),card=d.card?sanitizeCard(d.card):null,mine=()=>({from:this.user,card:this.card()});
  const live=()=>{this.live.set(k,{t:Date.now(),status:clean(d.status,16)||'In menu',room:ROOM.test(d.room)?d.room:''})};
  switch(d.t){
   case 'ping':if(!fr){this.send(c,{t:'pong',nf:1});break}if(card){fr.card=card;this.dirty=true}fr.user=name;live();this.send(c,{t:'pong',status:this.status,room:this.room,...mine()});break;
   case 'pong':if(fr&&!d.nf){if(card){fr.card=card;this.dirty=true}live()}break;
   case 'req':
    if(this.st.declined.includes(k))break;
    if(fr||this.st.outReq.some(o=>keyOf(o.user)===k)){this.makeFriends(name,card);this.send(c,{t:'acc',...mine()});break}
    {const ex=this.st.inReq.find(o=>keyOf(o.user)===k);if(ex){ex.user=name;ex.card=card||ex.card}else if(this.st.inReq.length<30)this.st.inReq.push({user:name,card,ts:Date.now()});this.save();this.send(c,{t:'ok'})}break;
   case 'acc':if(fr||this.st.outReq.some(o=>keyOf(o.user)===k))this.makeFriends(name,card);break;
   case 'dec':this.st.outReq=this.st.outReq.filter(o=>keyOf(o.user)!==k);this.save();break;
   case 'rm':this.st.friends=this.st.friends.filter(f=>keyOf(f.user)!==k);this.live.delete(k);this.st.outReq=this.st.outReq.filter(o=>keyOf(o.user)!==k);this.save();break;
   case 'inv':if(fr&&ROOM.test(d.room)){this.invites=this.invites.filter(i=>!(i.from===fr.user&&i.room===d.room));this.invites.push({from:fr.user,room:d.room,ts:Date.now()});this.invites=this.invites.slice(-10)}break}}
 // ---- background work: presence pings, re-sending requests, removals and acceptances that could not be delivered yet
 tick(){
  if(this.dead||!this.ready)return;const now=Date.now();
  this.st.outReq=this.st.outReq.filter(o=>now-o.ts<7*DAY);
  const to=(u,m,ok)=>this.link(u).then(c=>{c.send(m);ok&&ok()}).catch(()=>{});
  for(const f of this.st.friends.slice())to(f.user,{t:'ping',from:this.user,status:this.status,room:this.room,card:this.card()});
  for(const o of this.st.outReq.slice())to(o.user,{t:'req',from:this.user,card:this.card()});
  for(const u of this.st.pendingRm.slice())to(u,{t:'rm',from:this.user},()=>{this.st.pendingRm=this.st.pendingRm.filter(x=>x!==u);this.save()});
  for(const u of this.st.pendingAcc.slice())to(u,{t:'acc',from:this.user,card:this.card()},()=>{this.st.pendingAcc=this.st.pendingAcc.filter(x=>x!==u);this.save()});
  if(this.dirty)this.save()}
 acceptTo(user){const k=keyOf(user);this.fail.delete(k);this.link(user).then(c=>c.send({t:'acc',from:this.user,card:this.card()})).catch(()=>{if(!this.st.pendingAcc.some(x=>keyOf(x)===k)){this.st.pendingAcc.push(user);this.save()}})}
 // ---- the same calls the server answers
 async handle(method,path,body){
  const route=method+' '+path.split('?')[0];body=body||{};const now=Date.now();
  const find=k=>this.st.friends.find(f=>keyOf(f.user)===k);
  if(route==='POST /api/presence'){this.status=clean(body.status,16)||'In menu';this.room=ROOM.test(body.room)?body.room:'';return{status:200,ok:1}}
  if(route==='PUT /api/profile'){this.st.card=sanitizeCard(body.card);this.save();return{status:200,ok:1}}
  if(route==='GET /api/friends'){
   const friends=this.st.friends.map(f=>{const l=this.live.get(keyOf(f.user)),on=!!l&&now-l.t<ONLINE_MS;return{user:f.user,card:f.card||null,online:on,status:on?l.status:'',room:on?l.room:''}}).sort((a,b)=>b.online-a.online||a.user.localeCompare(b.user));
   this.invites=this.invites.filter(i=>now-i.ts<18e4);
   return{status:200,friends,incoming:this.st.inReq.map(o=>({user:o.user,card:o.card||null})),outgoing:this.st.outReq.map(o=>o.user),invites:this.invites.slice(),now,net:{ready:this.ready,err:this.err}}}
  if(route==='POST /api/friends/request'){
   const u=String(body.user||'').trim();if(!NAME.test(u))throw new Error('Type their exact username (3-20 letters, numbers, _ or -).');
   const k=keyOf(u);if(k===this.me)throw new Error('That is you.');if(find(k))throw new Error('Already friends.');
   const inq=this.st.inReq.find(o=>keyOf(o.user)===k);
   if(inq){this.makeFriends(inq.user,inq.card);this.acceptTo(inq.user);return{status:200,state:'friends'}}
   this.st.declined=this.st.declined.filter(x=>x!==k);if(!this.st.outReq.some(o=>keyOf(o.user)===k))this.st.outReq.push({user:u,ts:now});this.save();this.fail.delete(k);this.tick();return{status:200,state:'sent'}}
  if(route==='POST /api/friends/respond'){
   const k=keyOf(body.user),q=this.st.inReq.find(o=>keyOf(o.user)===k);if(!q)return{status:200,ok:1};this.st.inReq=this.st.inReq.filter(o=>o!==q);
   if(body.accept){this.makeFriends(q.user,q.card);this.acceptTo(q.user)}else{this.st.declined.push(k);this.save();this.link(q.user).then(c=>c.send({t:'dec',from:this.user})).catch(()=>{})}
   return{status:200,ok:1}}
  if(route==='POST /api/friends/remove'){
   const k=keyOf(body.user),f=find(k);this.st.friends=this.st.friends.filter(x=>keyOf(x.user)!==k);this.st.outReq=this.st.outReq.filter(o=>keyOf(o.user)!==k);this.live.delete(k);
   if(f){const u=f.user;this.link(u).then(c=>c.send({t:'rm',from:this.user})).catch(()=>{if(!this.st.pendingRm.includes(u))this.st.pendingRm.push(u);this.save()})}this.save();return{status:200,ok:1}}
  if(route==='POST /api/invite'){
   const f=find(keyOf(body.user));if(!f)throw new Error('You can only invite friends.');if(!ROOM.test(body.room))throw new Error('Bad room code.');
   try{const c=await this.link(f.user);c.send({t:'inv',from:this.user,room:body.room})}catch(e){throw new Error(f.user+' is not online.')}return{status:200,ok:1}}
  if(route==='GET /api/profile'){
   const u=decodeURIComponent((path.split('user=')[1]||'').split('&')[0]),k=keyOf(u);
   if(k===this.me)return{status:200,profile:{user:this.user,card:this.card(),online:true,status:this.status,room:this.room},friend:true,self:true,pending:false,incoming:false};
   const f=find(k),i=this.st.inReq.find(o=>keyOf(o.user)===k),o=this.st.outReq.find(x=>keyOf(x.user)===k);
   if(!f&&!i)throw new Error('You can only open the profile of a friend or someone who sent you a request.');
   const l=f&&this.live.get(k),on=!!l&&now-l.t<ONLINE_MS;
   return{status:200,profile:{user:(f||i).user,card:(f||i).card||null,online:on,status:on?l.status:'',room:on?l.room:''},friend:!!f,self:false,pending:!!o,incoming:!!i}}
  throw new Error('Unknown request.')}
}
