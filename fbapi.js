// v93: accounts, cloud saves, friends, presence and party invites on Firebase (project pixel-royale-88775, free Spark plan).
// It answers the same calls as server/server.mjs, so the Profile / Friends / lobby screens work unchanged.
//  - Login: Firebase email + password. Players only see a username: "Zed" signs in as zed@<DOMAIN>, so the login token itself proves
//    who somebody is and database.rules.json can check it. (Those addresses receive no mail, so there is no password reset.)
//  - Everything is pushed to us by listeners. Nothing polls the database, which keeps the free download allowance low.
// The config below is meant to be public. What protects the data is database.rules.json: paste it into Realtime Database > Rules.
// Data:  pub/<user> {name,card,ts}  save/<user> {ts,data}  friends/<a>/<b>  req/<to>/<from>  out/<from>/<to>  presence/<user>  inv/<to>/<from>  block/<user>/<other>  seen/<user> (last time online)
import {initializeApp} from 'firebase/app';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,inMemoryPersistence,connectAuthEmulator,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,updatePassword,deleteUser} from 'firebase/auth';
import {getDatabase,connectDatabaseEmulator,ref,get,set,update,onValue,onDisconnect,serverTimestamp,goOnline,goOffline} from 'firebase/database';
import {sanitizeCard} from './p2pfriends.js';

const CONFIG={apiKey:'AIzaSyD_p5WYda3-e0E0z3uesZqOGEgwv626hAk',authDomain:'pixel-royale-88775.firebaseapp.com',
 databaseURL:'https://pixel-royale-88775-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'pixel-royale-88775',
 storageBucket:'pixel-royale-88775.firebasestorage.app',messagingSenderId:'937187406507',appId:'1:937187406507:web:d5b9ad93894a362a667dee'};
const DOMAIN='pixel-royale-88775.firebaseapp.com';   // must match database.rules.json
const NAME=/^[A-Za-z0-9_-]{3,20}$/,ROOM=/^[A-Z0-9]{4,6}$/,INV_MS=18e4,WAIT=12000;
const keyOf=n=>String(n||'').toLowerCase(),mailOf=k=>k+'@'+DOMAIN;
const OFFLINE='Could not reach the account service. Check your connection and try again.';
const fail=(m,code)=>{const e=new Error(m);e.code=code||'';return e};
const inTime=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(fail(OFFLINE,'offline')),ms||WAIT);p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})});
// Firebase error -> something a player (or the game's owner) can act on
function nice(e){
 const c=String(e&&e.code||'');
 if(/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c))return fail('Wrong username or password.','badlogin');
 if(/email-already-in-use/.test(c))return fail('That username is taken.','taken');
 if(/weak-password|password-does-not-meet/.test(c))return fail('Password must be at least 6 characters.');
 if(/too-many-requests/.test(c))return fail('Too many attempts. Wait a few minutes and try again.');
 if(/operation-not-allowed|configuration-not-found/.test(c))return fail('Accounts are not switched on yet: turn on Email/Password in Firebase (Authentication > Sign-in method).','setup');
 if(/network-request-failed/.test(c))return fail(OFFLINE,'offline');
 if(/permission.denied/i.test(c+' '+(e&&e.message)))return fail('The account database refused that. If accounts were just set up, paste the database rules into Firebase.','denied');
 return e instanceof Error?e:fail(String(e))}

export class FireCloud{
 constructor(app){
  this.app=app;const fa=initializeApp(CONFIG);
  this.auth=initializeAuth(fa,{persistence:[indexedDBLocalPersistence,browserLocalPersistence,inMemoryPersistence]});this.db=getDatabase(fa);
  if(__DEV__){let o=null;try{o=JSON.parse(localStorage.getItem('brg_fbemu')||'null')}catch(e){}if(o){connectAuthEmulator(this.auth,o.auth,{disableWarnings:true});connectDatabaseEmulator(this.db,o.host,o.port)}}
  goOffline(this.db);this.isOn=false;this.conn=false;
  onValue(ref(this.db,'.info/connected'),s=>{this.conn=s.val()===true;if(this.conn)this.announce()});
  onValue(ref(this.db,'.info/serverTimeOffset'),s=>{this.off=+s.val()||0});
  this.off=0;this.clear()}
 clear(){this.subs=[];this.watch=new Map();this.people=new Map();this.live=new Map();this.friends=null;this.req=null;this.out=null;this.inv={};this.block={};this.seen=new Map();this.pres={status:'In menu',room:''};this.listening=false}
 now(){return Date.now()+this.off}
 raw(m,p,v){if(!__DEV__)return;const f=x=>x==='T'?serverTimestamp():x==='BIG'?'x'.repeat(600000):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,y])=>[k,f(y)])):x;   // rules test only: not in the released build
  return inTime(m==='get'?get(ref(this.db,p||'/')):set(ref(this.db,p||'/'),f(v))).then(()=>'ALLOWED !!!',()=>'denied')}
 on(){if(!this.isOn){this.isOn=true;goOnline(this.db)}}
 r(p){return ref(this.db,p)}
 async read(p){return (await inTime(get(this.r(p)))).val()}
 key(){const u=this.auth.currentUser;return u&&u.email&&u.email.endsWith('@'+DOMAIN)?u.email.slice(0,-DOMAIN.length-1):''}
 // the browser keeps the login; make sure it belongs to the account the game thinks is logged in
 async resume(user){await inTime(this.auth.authStateReady());if(this.key()!==keyOf(user))throw fail('Please log in again.','relogin');this.on()}
 // ---- login
 async register(user,pass){
  const k=keyOf(user);let made=true;
  try{await inTime(createUserWithEmailAndPassword(this.auth,mailOf(k),pass))}
  catch(e){const n=nice(e);if(n.code!=='taken')throw n;
   // the login exists: either somebody else's name, or our own sign-up that was cut off before its profile was written
   made=false;try{await inTime(signInWithEmailAndPassword(this.auth,mailOf(k),pass))}catch(x){throw n}}
  this.on();
  try{if(!made&&await this.read('pub/'+k)){await signOut(this.auth);throw fail('That username is taken.','taken')}
   await this.writePub(k,user)}catch(e){throw nice(e)}
  return user}
 async login(user,pass){
  const k=keyOf(user);await inTime(signInWithEmailAndPassword(this.auth,mailOf(k),pass)).catch(e=>{throw nice(e)});this.on();
  try{const p=await this.read('pub/'+k);if(p)return p.name;await this.writePub(k,user);return user}catch(e){throw nice(e)}}
 writePub(k,name,card){return inTime(set(this.r('pub/'+k),{name,card:JSON.stringify(card||(this.app.profCard?this.app.profCard():{})),ts:serverTimestamp()}))}
 async logout(){const k=this.key();if(k&&this.conn)try{await inTime(update(this.r('/'),{['presence/'+k]:null,['seen/'+k]:serverTimestamp()}),2500)}catch(e){}this.unlisten();try{await signOut(this.auth)}catch(e){}goOffline(this.db);this.isOn=false}
 // ---- live friends data
 listen(){
  if(this.listening)return;const k=this.key();if(!k)return;this.listening=true;this.me=k;
  const sub=(p,f)=>this.subs.push(onValue(this.r(p),s=>{f(s.val()||{});this.changed()},()=>{f({});this.changed()}));
  sub('friends/'+k,v=>{this.friends=v;for(const f of Object.keys(v))this.follow(f);for(const f of [...this.watch.keys()])if(!v[f])this.unfollow(f)});
  sub('req/'+k,v=>{this.req=v;for(const f of Object.keys(v))this.meet(f)});
  sub('out/'+k,v=>{this.out=v;for(const f of Object.keys(v))this.meet(f)});
  sub('inv/'+k,v=>{this.inv=v;for(const f of Object.keys(v))this.meet(f)});
  sub('block/'+k,v=>{this.block=v});
  this.announce()}
 unlisten(){for(const u of this.subs)u();for(const f of [...this.watch.keys()])this.unfollow(f);clearTimeout(this.chT);this.clear()}
 changed(){clearTimeout(this.chT);this.chT=setTimeout(()=>{if(this.listening)this.app.friendsPoll()},60)}
 person(k,v){if(!v||typeof v!=='object')return null;let c=null;try{c=sanitizeCard(JSON.parse(v.card))}catch(e){}const p={user:NAME.test(v.name)?v.name:k,card:c};this.people.set(k,p);return p}
 follow(k){if(this.watch.has(k))return;
  const a=onValue(this.r('pub/'+k),s=>{this.person(k,s.val());this.changed()},()=>{}),b=onValue(this.r('presence/'+k),s=>{this.live.set(k,s.val());this.changed()},()=>{this.live.delete(k)}),c=onValue(this.r('seen/'+k),s=>{this.seen.set(k,+s.val()||0);this.changed()},()=>{});
  this.watch.set(k,()=>{a();b();c()})}
 unfollow(k){const u=this.watch.get(k);if(u){u();this.watch.delete(k);this.live.delete(k)}}
 meet(k){if(this.people.has(k)||this.watch.has(k))return;this.people.set(k,{user:k,card:null});this.read('pub/'+k).then(v=>{this.person(k,v);this.changed()},()=>{this.people.delete(k)})}
 who(k){return this.people.get(k)||{user:k,card:null}}
 // say we are here; Firebase itself marks us offline when the page closes or the connection drops
 announce(){if(!this.listening||!this.conn||!this.me)return;const p=this.r('presence/'+this.me);
  onDisconnect(p).remove().catch(()=>{});onDisconnect(this.r('seen/'+this.me)).set(serverTimestamp()).catch(()=>{});set(p,{status:this.pres.status,room:this.pres.room,ts:serverTimestamp()}).catch(()=>{})}
 isLive(k){return !!(this.friends&&this.friends[k]&&this.live.get(k))}
 // ---- the calls the screens make
 async handle(method,path,body){
  const route=method+' '+path.split('?')[0],me=this.key(),T=serverTimestamp();body=body||{};
  if(route==='GET /api/save'){const v=await this.read('save/'+me);if(!v)return{status:200,save:null};let p=null;try{p=JSON.parse(v.data)}catch(e){}if(!p)throw fail('Could not read the cloud save.');return{status:200,save:{ts:v.ts,data:{profile:p}}}}
  if(route==='PUT /api/save'){
   if(!body.data||!body.data.profile||typeof body.data.profile!=='object')throw fail('Not a Pixel Royale save.');
   const a=this.app.acct,cur=(await this.handle('GET','/api/save')).save;
   // never silently overwrite progress made elsewhere. (tryTs: our own last save, when it arrived but its reply got lost)
   if(cur&&!body.force&&body.baseTs!==cur.ts&&a.tryTs!==cur.ts)return{status:409,error:'Changed on another device.',save:cur};
   const ts=Math.max(Math.floor(this.now()),cur?cur.ts+1:0);a.tryTs=ts;this.app.acctSave();
   await inTime(set(this.r('save/'+me),{ts,data:JSON.stringify(body.data.profile)}));return{status:200,ts}}
  if(route==='PUT /api/profile'){await this.writePub(me,this.app.acct.user,sanitizeCard(body.card));return{status:200,ok:1}}
  if(route==='POST /api/presence'){const s=String(body.status||'In menu').slice(0,16),r=ROOM.test(body.room)?body.room:'';if(s!==this.pres.status||r!==this.pres.room){this.pres={status:s,room:r};this.announce()}return{status:200,ok:1}}
  if(route==='GET /api/friends'){
   if(!this.friends||!this.req||!this.out)return{status:202};   // the listeners have not answered yet: keep showing "Loading..."
   const now=this.now(),friends=Object.keys(this.friends).map(k=>{const p=this.who(k),l=this.live.get(k);return{user:p.user,card:p.card,online:!!l,status:l?String(l.status||'').slice(0,16):'',room:l&&ROOM.test(l.room)?l.room:'',seen:l?0:this.seen.get(k)||0}}).sort((a,b)=>b.online-a.online||a.user.localeCompare(b.user));
   const invites=[];for(const[k,i]of Object.entries(this.inv))if(i&&this.friends[k]&&!this.block[k]&&ROOM.test(i.room)&&now-i.ts<INV_MS)invites.push({from:this.who(k).user,room:i.room,ts:i.ts});
   return{status:200,friends,blocked:Object.keys(this.block),incoming:Object.keys(this.req).filter(k=>!this.block[k]).map(k=>({...this.who(k)})),outgoing:Object.keys(this.out).map(k=>this.who(k).user),invites,now}}
  if(route==='POST /api/password'){
   if(String(body.pass||'').length<6)throw fail('The new password must be at least 6 characters.');
   try{await inTime(signInWithEmailAndPassword(this.auth,mailOf(me),String(body.old||'')));await inTime(updatePassword(this.auth.currentUser,String(body.pass)))}catch(e){const n=nice(e);throw n.code==='badlogin'?fail('Your current password is wrong.'):n}
   return{status:200,ok:1}}
  if(route==='POST /api/delete'){
   try{await inTime(signInWithEmailAndPassword(this.auth,mailOf(me),String(body.pass||'')))}catch(e){const n=nice(e);throw n.code==='badlogin'?fail('That password is wrong.'):n}
   const u={['save/'+me]:null,['pub/'+me]:null,['presence/'+me]:null,['seen/'+me]:null};
   for(const f of Object.keys(this.friends||{})){u['friends/'+me+'/'+f]=null;u['friends/'+f+'/'+me]=null;u['inv/'+me+'/'+f]=null}
   for(const f of Object.keys(this.out||{})){u['out/'+me+'/'+f]=null;u['req/'+f+'/'+me]=null}
   for(const f of Object.keys(this.req||{})){u['req/'+me+'/'+f]=null;u['out/'+f+'/'+me]=null}
   for(const f of Object.keys(this.block))u['block/'+me+'/'+f]=null;
   const usr=this.auth.currentUser;await inTime(update(this.r('/'),u));try{await inTime(onDisconnect(this.r('seen/'+me)).cancel(),3000)}catch(e){}this.unlisten();await inTime(deleteUser(usr));goOffline(this.db);this.isOn=false;return{status:200,ok:1}}
  const k=keyOf(body.user||decodeURIComponent((path.split('user=')[1]||'').split('&')[0]));
  if(!NAME.test(k))throw fail('Type their exact username (3-20 letters, numbers, _ or -).');
  if(route==='POST /api/friends/request'){
   if(k===me)throw fail('That is you.');if(this.block[k])throw fail('You blocked this player. Unblock them first.');if(this.friends&&this.friends[k])throw fail('Already friends.');
   const v=await this.read('pub/'+k);if(!v)throw fail('No player with that name.');this.person(k,v);
   if(this.req&&this.req[k]){await this.accept(me,k);return{status:200,state:'friends'}}   // they asked first
   if(this.out&&!this.out[k]&&Object.keys(this.out).length>=50)throw fail('Too many pending requests.');
   try{await inTime(update(this.r('/'),{['req/'+k+'/'+me]:T,['out/'+me+'/'+k]:T}))}catch(e){throw nice(e).code==='denied'?fail('That player is not taking friend requests from you.'):e}return{status:200,state:'sent'}}
  if(route==='POST /api/friends/respond'){
   if(body.accept)await this.accept(me,k);else await inTime(update(this.r('/'),{['req/'+me+'/'+k]:null,['out/'+k+'/'+me]:null}));return{status:200,ok:1}}
  if(route==='POST /api/friends/remove'){await inTime(update(this.r('/'),{['friends/'+me+'/'+k]:null,['friends/'+k+'/'+me]:null,['req/'+k+'/'+me]:null,['out/'+me+'/'+k]:null}));return{status:200,ok:1}}
  if(route==='POST /api/block'){
   if(k===me)throw fail('That is you.');
   await inTime(update(this.r('/'),body.on===false?{['block/'+me+'/'+k]:null}:{['block/'+me+'/'+k]:T,['friends/'+me+'/'+k]:null,['friends/'+k+'/'+me]:null,['req/'+me+'/'+k]:null,['out/'+k+'/'+me]:null,['req/'+k+'/'+me]:null,['out/'+me+'/'+k]:null}));return{status:200,ok:1}}
  if(route==='POST /api/invite'){if(!ROOM.test(body.room))throw fail('Bad room code.');if(!this.friends||!this.friends[k])throw fail('You can only invite friends.');
   await inTime(set(this.r('inv/'+k+'/'+me),{room:body.room,ts:T}));return{status:200,ok:1}}
  if(route==='GET /api/profile'){
   const v=await this.read('pub/'+k);if(!v)throw fail('No player with that name.');const p=this.person(k,v),l=this.isLive(k)?this.live.get(k):null;
   return{status:200,profile:{...p,online:!!l||k===me,status:l?l.status:'',room:l?l.room:''},friend:!!(this.friends&&this.friends[k]),self:k===me,pending:!!(this.out&&this.out[k]),incoming:!!(this.req&&this.req[k])}}
  throw fail('Unknown request.')}
 accept(me,k){const T=serverTimestamp();return inTime(update(this.r('/'),{['friends/'+me+'/'+k]:T,['friends/'+k+'/'+me]:T,['req/'+me+'/'+k]:null,['out/'+k+'/'+me]:null,['req/'+k+'/'+me]:null,['out/'+me+'/'+k]:null}))}
}

// methods mixed into the App (accounts.js uses them)
export const fireMethods={
 acctFire(){const t=this.acct&&this.acct.token;return !!t&&String(t).startsWith('fb:')},
 fire(){return this._fire||(this._fire=new FireCloud(this))},
 async fireApi(method,path,body){
  body=body||{};const F=this.fire(),route=method+' '+path.split('?')[0];
  if(route==='POST /api/register'||route==='POST /api/login'){
   const u=String(body.user||''),p=String(body.pass||'');
   if(!NAME.test(u))throw fail('Username must be 3-20 letters, numbers, _ or -.');
   if(route==='POST /api/register'){if(p.length<6)throw fail('Password must be at least 6 characters.');return{status:200,user:await F.register(u,p),token:'fb:'+keyOf(u)}}
   try{return{status:200,user:await F.login(u,p),token:'fb:'+keyOf(u)}}
   catch(e){if(e.code!=='badlogin')throw e;
    // an account made on this device before Firebase: same name and password, so move it to the cloud now, with its progress
    const d=(this.devLoad().users||{})[keyOf(u)];if(!d||d.hash!==await this.devHash(p,d.salt))throw e;
    const name=await F.register(d.name,p);
    if(d.save&&d.save.data)await F.handle('PUT','/api/save',{data:d.save.data,force:true});
    return{status:200,user:name,token:'fb:'+keyOf(u)}}}
  if(route==='POST /api/logout'){await F.logout();return{status:200,ok:1}}
  try{await F.resume(this.acct.token.slice(3));return await F.handle(method,path,body)}
  catch(e){if(e.code==='relogin'&&this.acct.token){this.acct.token='';this.acct.user='';this.acctSave();this.friendsStop();this.acctPaint()}throw nice(e)}},
};
