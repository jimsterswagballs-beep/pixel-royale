// v91: cloud accounts and cloud save with NO server of your own. Uses GUN (a peer-to-peer database that syncs through volunteer public relays) and its SEA
// accounts: the username and password make a key pair in the browser, the save is encrypted with that key and stored under it, so any device that logs in with the
// same username and password gets the same progress. Answers the same calls as server/server.mjs for register / login / save (friends go to p2pfriends.js).
// Used when the page has no Pixel Royale server. If no relay can be reached, accounts stay device-only (accounts.js localApi) exactly as before.
// Relay list: the GUN community list (fetched when the game starts) plus a few built-in addresses; override for testing with localStorage brg_gunpeers (JSON array).
import Gun from 'gun/gun.js';
import 'gun/sea.js';

const SEA=Gun.SEA;
const BUILTIN=['https://relay.peer.ooo/gun','https://gun.defucc.me/gun','https://gun.o8.is/gun','https://shogun-relay.scobrudot.dev/gun'];
const LIST_URL='https://raw.githubusercontent.com/wiki/amark/gun/volunteer.dht.md';
const PAIRKEY='brg_gunpair';
const NAME=/^[A-Za-z0-9_-]{3,20}$/;
// SEA wants passwords of 8+ characters; we accept 6+ like the server does, so the password is stretched into a long one first (same name + password always gives the same key)
const stretch=async(u,p)=>{const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('pixelroyale|'+String(u).toLowerCase()+'|'+p));return 'pr1-'+[...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const withTimeout=(p,ms,what)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error(what||'timeout')),ms))]);

export class GunCloud{
 constructor(){this.gun=null;this.user=null;this.starting=null;this.peers=[]}
 supported(){try{return !!(typeof crypto!=='undefined'&&crypto.subtle&&SEA)}catch(e){return false}}
 async relays(){
  try{const o=JSON.parse(localStorage.getItem('brg_gunpeers')||'null');if(Array.isArray(o)&&o.length)return o}catch(e){}
  let list=[];
  try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),4000);const r=await fetch(LIST_URL,{signal:ctl.signal});clearTimeout(t);const txt=await r.text();
   list=(txt.match(/https:\/\/[^\s)<>"']+\/gun/g)||[]).filter(u=>!u.includes('~'))}catch(e){}
  const all=[...new Set([...list,...BUILTIN])];   // the community list first, built-ins as a floor
  for(let i=all.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[all[i],all[j]]=[all[j],all[i]]}   // spread the load
  return all.slice(0,8)}
 start(){
  if(this.starting)return this.starting;
  return this.starting=(async()=>{
   if(!this.supported())return false;
   this.peers=await this.relays();
   this.gun=Gun({peers:this.peers,localStorage:false,radisk:false,multicast:false,retry:1500});
   this.user=this.gun.user();return true})().catch(()=>false)}
 connected(){try{const o=this.gun._.opt.peers;return Object.values(o).filter(p=>p&&p.wire&&p.wire.readyState===1).length}catch(e){return 0}}
 // true once at least one relay is connected (waits up to ms)
 async ready(ms){
  if(!(await this.start()))return false;
  const end=Date.now()+(ms||6000);while(Date.now()<end){if(this.connected()>0){await sleep(700);return true}await sleep(250)}return this.connected()>0}
 // ---- accounts
 create(alias,pass){return new Promise((res,rej)=>{let done=false;const to=setTimeout(()=>{if(!done){done=true;rej(new Error('The cloud did not answer. Try again.'))}},12000);
  this.user.create(alias,pass,ack=>{if(done)return;done=true;clearTimeout(to);if(ack&&ack.err)rej(new Error(/already/i.test(ack.err)?'That username is taken.':String(ack.err)));else res(ack)})})}
 auth(alias,pass){return new Promise((res,rej)=>{let done=false;const to=setTimeout(()=>{if(!done){done=true;const e=new Error('No account with that name was found in the cloud.');e.code='nouser';rej(e)}},12000);
  this.user.auth(alias,pass,ack=>{if(done)return;done=true;clearTimeout(to);
   if(ack&&ack.err){const e=new Error(/no user|not exist/i.test(ack.err)?'No account with that name was found in the cloud.':'Wrong username or password.');e.code=/no user|not exist/i.test(ack.err)?'nouser':'badpass';rej(e)}
   else{try{localStorage.setItem(PAIRKEY,JSON.stringify({alias,pair:this.user._.sea}))}catch(e){}res(ack)}})})}
 // log in again from the stored key pair (after a reload)
 async resume(alias){
  if(this.user&&this.user.is&&this.user.is.alias===alias)return true;
  let o=null;try{o=JSON.parse(localStorage.getItem(PAIRKEY)||'null')}catch(e){}
  if(!o||o.alias!==alias||!o.pair)return false;
  if(!(await this.ready(8000)))return false;
  return new Promise(res=>{let done=false;const to=setTimeout(()=>{if(!done){done=true;res(false)}},8000);this.user.auth(o.pair,ack=>{if(done)return;done=true;clearTimeout(to);res(!(ack&&ack.err))})})}
 leave(){try{this.user&&this.user.leave()}catch(e){}try{localStorage.removeItem(PAIRKEY)}catch(e){}}
 // ---- the save: {ts,data} encrypted with the account key, stored in the account's own space
 async readSave(){
  const pair=this.user._.sea;
  const raw=await new Promise(res=>{let got=false;const node=this.user.get('prsave');
   const t=setTimeout(()=>{if(!got){got=true;try{node.off()}catch(e){}res(undefined)}},5000);
   node.on(v=>{if(got||typeof v!=='string')return;got=true;clearTimeout(t);try{node.off()}catch(e){}res(v)})});
  if(raw===undefined)return null;
  const j=await SEA.decrypt(raw,pair);if(!j)throw new Error('Could not read the cloud save.');
  try{const o=typeof j==='string'?JSON.parse(j):j;return o&&o.ts&&o.data?o:null}catch(e){throw new Error('Could not read the cloud save.')}}   // SEA.decrypt already parses JSON for us
 async writeSave(o){
  const enc=await SEA.encrypt(JSON.stringify(o),this.user._.sea);
  return new Promise((res,rej)=>{let done=false;const to=setTimeout(()=>{if(!done){done=true;rej(new Error('The cloud did not confirm the save. It will retry.'))}},10000);
   this.user.get('prsave').put(enc,ack=>{if(done)return;done=true;clearTimeout(to);if(ack&&ack.err)rej(new Error(String(ack.err)));else res()})})}
}

// methods mixed into the App (accounts.js uses them)
export const gunMethods={
 acctGun(){const t=this.acct&&this.acct.token;return !!t&&String(t).startsWith('gun:')},
 gunCloud(){return this._gun||(this._gun=new GunCloud())},
 async gunReady(ms){try{return await this.gunCloud().ready(ms)}catch(e){return false}},
 async gunApi(method,path,body){
  body=body||{};const g=this.gunCloud(),route=method+' '+path.split('?')[0];
  if(route==='POST /api/register'){
   const u=String(body.user||'');if(!NAME.test(u))throw new Error('Username must be 3-20 letters, numbers, _ or -.');
   if(typeof body.pass!=='string'||body.pass.length<6)throw new Error('Password must be at least 6 characters.');
   if(!(await g.ready(8000)))throw new Error('Could not reach the cloud. Check your connection and try again.');
   const pw=await stretch(u,body.pass);await g.create(u,pw);await g.auth(u,pw);return{status:200,user:u,token:'gun:'+u.toLowerCase()}}
  if(route==='POST /api/login'){
   const u=String(body.user||'');if(!(await g.ready(8000)))throw new Error('Could not reach the cloud. Check your connection and try again.');
   await g.auth(u,await stretch(u,String(body.pass||'')));return{status:200,user:(g.user.is&&g.user.is.alias)||u,token:'gun:'+u.toLowerCase()}}
  if(route==='POST /api/logout'){g.leave();return{status:200,ok:1}}
  if(this.p2p&&/^\/api\/(friends|invite|profile|presence)/.test(path.split('?')[0]))return this.p2p.handle(method,path,body);
  if(/^\/api\/(friends|invite|profile|presence)/.test(path.split('?')[0])){if(route==='PUT /api/profile'||route==='POST /api/presence')return{status:200};throw new Error('Friends are still starting. Try again in a moment.')}
  // save calls need the account key
  if(!(await g.resume(this.acct.user)))throw new Error('Cloud save is not reachable right now. Your progress is safe on this device and will sync when it is.');
  if(route==='GET /api/save'){const s=await g.readSave();if(!s&&this.acct.baseTs)throw new Error('Cloud save did not answer. Try again in a moment.');return{status:200,save:s}}
  if(route==='PUT /api/save'){
   if(!body.data||typeof body.data!=='object'||!body.data.profile)throw new Error('Not a Pixel Royale save.');
   const cur=await g.readSave();
   if(!cur&&this.acct.baseTs&&!body.force)throw new Error('Cloud save did not answer. Try again in a moment.');   // never overwrite what we could not read
   if(cur&&!body.force&&body.baseTs!==cur.ts)return{status:409,error:'Changed on another device.',save:cur};
   const o={ts:Date.now(),data:{profile:body.data.profile}};await g.writeSave(o);return{status:200,ts:o.ts}}
  throw new Error('Unknown request.')}
};
