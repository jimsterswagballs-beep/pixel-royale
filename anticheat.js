// v67: anti-cheat. The HOST runs the match and every other player only sends inputs, so this module checks everything a remote player claims
// before the host acts on it. A modified client can send anything; what it cannot do is make the host believe an impossible thing:
//  - message firewall: only known message types, finite numbers, sane ranges, per-type rate limits (flooding is dropped, then kicked)
//  - movement: teleports and speed hacks are clamped back (rubber-band) and scored; out-of-world positions are refused
//  - combat: a shot must use a weapon the host actually handed that player, with ammo the host handed them, at a possible fire rate,
//    in a direction that is a real unit vector and roughly where the player is looking
//  - items: heals, throwables, traps, air strikes and drops are checked against a ledger of what the host granted (hostPick / auto pickup)
//  - cars: throttle and steering are clamped to -1..1
// Each violation adds points to the player's score (it decays slowly); at AC.kick points the player is removed from the match and banned from the room.
// Limits: the host itself is trusted (nothing in a peer-to-peer game can check a hacked host), and hacks that only read data (wallhack, ESP) or
// that aim perfectly within the allowed range cannot be told from good play here. See V67-NOTES.md.
import {WEAPONS,ITEMS} from './data.js';
import {wstat} from './shared.js';

export const AC={
 on:true,ledger:true,
 kick:100,decay:1.2,              // score to be removed, and points lost per second
 bound:1500,                      // |x|, |z| limit of the world
 maxGround:28,maxAir:60,maxDrop:90,maxUp:45,   // metres per second averaged over about half a second (sprint is 9.4, a dash 27 for 0.3 s)
 teleSlack:8,aimDot:0,ammoSlack:12,
 now:()=>performance.now()/1000,  // tests replace this
};
const F=Number.isFinite,I=Number.isInteger;
// [burst, per second] for each message type
const LIM={p:[40,32],hold:[10,10],car:[6,3],carin:[40,30],fire:[8,40],melee:[8,10],build:[24,16],pick:[10,8],drop:[8,4],heal:[4,3],ab:[8,6],strike:[3,1],slam:[5,2],trap:[6,3],throw:[6,3],emo:[6,3]};

function acNew(now){return{b:{},score:0,t0:now,hist:[],last:null,view:null,runs:{},led:{w:{},i:{},a:{}},healPool:0,healFree:40,healT:now,why:[],kicked:false}}
function bucket(a,type,now,cap,rate){const b=a.b[type]||(a.b[type]={n:cap,t:now});b.n=Math.min(cap,b.n+(now-b.t)*rate);b.t=now;if(b.n<1)return false;b.n-=1;return true}
function strike(g,e,a,pts,why){
 a.score+=pts;if(a.why.length<8)a.why.push(why);
 if(AC.log)AC.log.push([e.name,why,pts]);
 if(a.score>=AC.kick&&!a.kicked)g.acKick(e,why)}

export const anticheatMethods={
 // the host calls this for every message from a remote player. It returns a cleaned message, or null to drop it.
 acGate(from,e,m){
  if(!AC.on||!e||e.peer===undefined||e.local)return m;
  const now=AC.now(),a=e.ac||(e.ac=acNew(now));
  if(a.kicked)return null;
  a.score=Math.max(0,a.score-(now-a.t0)*AC.decay);a.t0=now;
  const lim=LIM[m.t];
  if(!lim){strike(this,e,a,5,'unknown message');return null}
  if(!bucket(a,m.t,now,lim[0],lim[1])){strike(this,e,a,1.5,'flooding '+m.t);return null}
  const P=e.pos;
  switch(m.t){
   case'hold':return{t:'hold',on:!!m.on};
   case'p':{
    let x=m.x,y=m.y,z=m.z;
    if(![x,y,z,m.yw,m.pt].every(F)||Math.abs(x)>AC.bound||Math.abs(z)>AC.bound||y<-80||y>700){strike(this,e,a,20,'bad position');return null}
    const f=I(m.f)&&m.f>=0&&m.f<(1<<20)?m.f:0,w=I(m.w)&&m.w>=-1&&m.w<=WEAPONS.length*10+9?m.w:e.wi;
    const vx=clamp1(m.vx,AC.maxDrop),vz=clamp1(m.vz,AC.maxDrop);
    if(e.car>=0||e.carAnim)return{t:'p',x,y,z,yw:m.yw,pt:m.pt,f,w,vx,vz};   // the host ignores positions while you drive
    const drop=(f&(16|32|64))!==0,grounded=(f&8)!==0,cap=drop?AC.maxDrop:grounded?AC.maxGround:AC.maxAir,pv=a.last;
    if(pv){
     const dt=Math.min(1.5,now-pv.t),allow=cap*Math.max(dt,.05)+AC.teleSlack;
     const dprev=Math.hypot(x-pv.x,z-pv.z),dpos=Math.hypot(x-P.x,z-P.z);
     // a jump of that size from both the last accepted spot and the host's own idea of where you are: a teleport
     if(dprev>allow&&dpos>allow+AC.teleSlack){const k=allow/dprev;x=pv.x+(x-pv.x)*k;z=pv.z+(z-pv.z)*k;strike(this,e,a,Math.min(20,6+dprev/allow*3),'teleport')}
     const up=AC.maxUp*Math.max(dt,.05)+4;
     if(y-pv.y>up&&y-P.y>up+4){y=pv.y+up;strike(this,e,a,6,'fly')}
    }
    // speed over about half a second, against the highest limit of any state seen in that time
    const h=a.hist;h.push({t:now,x,y,z,c:cap});while(h.length&&now-h[0].t>1.3)h.shift();
    let s0=null,cm=cap;for(const s of h){if(s.c>cm)cm=s.c;if(now-s.t>=.45)s0=s}
    if(s0){const age=now-s0.t,hs=Math.hypot(x-s0.x,z-s0.z)/age;
     if(hs>cm*1.02){const k=cm*age/Math.max(.001,hs*age);x=s0.x+(x-s0.x)*k;z=s0.z+(z-s0.z)*k;h[h.length-1].x=x;h[h.length-1].z=z;strike(this,e,a,Math.min(15,2+(hs/cm-1)*10),'speed')}}
    a.last={x,y,z,t:now};a.view={yw:m.yw,pt:m.pt};
    return{t:'p',x,y,z,yw:m.yw,pt:m.pt,f,w,vx,vz}}
   case'fire':{
    if(!Array.isArray(m.o)||m.o.length!==3||!m.o.every(F)||!Array.isArray(m.d)||m.d.length<3||m.d.length>60||m.d.length%3||!m.d.every(F)||!I(m.w)){strike(this,e,a,10,'bad fire');return null}
    const w=Math.floor(m.w/10),r=m.w%10;
    if(m.w<0||w>=WEAPONS.length||r>5){strike(this,e,a,15,'bad weapon');return null}
    const wd=wstat(w,r);if(!wd||wd.melee){strike(this,e,a,10,'bad weapon');return null}
    for(let i=0;i<m.d.length;i+=3){const l=Math.hypot(m.d[i],m.d[i+1],m.d[i+2]);if(l<.9||l>1.1){strike(this,e,a,12,'bad aim vector');return null}}
    if(a.view){const c=Math.cos(a.view.pt),dot=(-Math.sin(a.view.yw)*c*m.d[0]+Math.sin(a.view.pt)*m.d[1]-Math.cos(a.view.yw)*c*m.d[2])/(Math.hypot(m.d[0],m.d[1],m.d[2])||1);
     if(dot<AC.aimDot){strike(this,e,a,6,'shot away from view');return null}}
    if(!bucket(a,'fire:'+m.w,now,4,wd.rps*1.7+1)){strike(this,e,a,2,'fire rate');return null}
    if(!wd.fungal&&m.w!==0){
     if(AC.ledger&&!(a.led.w[m.w]>0)){strike(this,e,a,8,'weapon not owned');return null}
     // the magazine: after about a magazine and a half the gun must have been left alone for most of a reload
     const run=a.runs[m.w]||(a.runs[m.w]={n:0,t:now});
     if(now-run.t>.6*(wd.reload||1))run.n=0;
     const lim2=wd.t==='sg'?Math.ceil(wd.mag*2)+4:Math.ceil(wd.mag*1.5)+2;
     if(run.n>=lim2){run.t=now;strike(this,e,a,5,'no reload');return null}   // trying to fire counts as using the gun: only a real pause earns a reload
     // the ammo the host has handed out
     const am=wd.ammo;
     if(am&&AC.ledger){const have=(a.led.a[am]||0)-1;if(have<-(AC.ammoSlack+wd.mag*.5)){strike(this,e,a,5,'no ammo');return null}a.led.a[am]=have}
     run.n++;run.t=now}
    return{t:'fire',o:m.o,d:m.d,w:m.w}}
   case'melee':{
    if(!I(m.w)||m.w<0||Math.floor(m.w/10)>=WEAPONS.length||m.w%10>5||![m.y,m.p].every(F)||!Array.isArray(m.o)||m.o.length!==3||!m.o.every(F)){strike(this,e,a,10,'bad melee');return null}
    const wd=wstat(Math.floor(m.w/10),m.w%10);if(!wd||!wd.melee){strike(this,e,a,10,'bad melee');return null}
    return{t:'melee',w:m.w,y:m.y,p:m.p,o:m.o,s:I(m.s)?Math.max(0,Math.min(9,m.s)):0,h:m.h?1:0}}
   case'build':{
    if(![m.x,m.y,m.z].every(F)||Math.hypot(m.x-P.x,m.z-P.z)>40||Math.abs(m.y-P.y)>40){strike(this,e,a,3,'build out of reach');return null}
    return m}
   case'pick':return I(m.id)?{t:'pick',id:m.id}:null;
   case'car':{
    if(m.k!=='enter'&&m.k!=='exit'&&m.k!=='seat')return null;
    return{t:'car',k:m.k,id:m.id}}
   case'carin':return{t:'carin',th:clamp1(m.th,1),st:clamp1(m.st,1),br:m.br?1:0};
   case'emo':return{t:'emo',on:m.on?1:0,id:m.id};
   case'slam':return{t:'slam'};
   case'ab':{
    if(!I(m.i)||m.i<0||m.i>3||![m.x,m.y,m.z,m.yaw].every(F)||Math.hypot(m.x-P.x,m.z-P.z)>30||Math.abs(m.y-P.y)>30){strike(this,e,a,6,'bad ability');return null}
    return{t:'ab',i:m.i,x:m.x,y:m.y,z:m.z,yaw:m.yaw,pt:F(m.pt)?m.pt:0}}
   case'strike':{
    if(!F(m.x)||!F(m.z)){strike(this,e,a,6,'bad strike');return null}
    if(AC.ledger&&!useItem(a,'strike')){strike(this,e,a,10,'air strike not owned');return null}
    return{t:'strike',x:m.x,z:m.z}}
   case'trap':{
    const d=typeof m.id==='string'&&ITEMS[m.id];
    if(!d||d.kind!=='place'||![m.x,m.y,m.z].every(F)||Math.hypot(m.x-P.x,m.z-P.z)>25||Math.abs(m.y-P.y)>25){strike(this,e,a,6,'bad trap');return null}
    if(AC.ledger&&!useItem(a,m.id)){strike(this,e,a,8,'trap not owned');return null}
    return{t:'trap',id:m.id,x:m.x,y:m.y,z:m.z}}
   case'throw':{
    const d=typeof m.id==='string'&&ITEMS[m.id];
    if(!d||d.kind!=='throw'||!Array.isArray(m.d)||m.d.length!==3||!m.d.every(F)){strike(this,e,a,6,'bad throw');return null}
    const l=Math.hypot(m.d[0],m.d[1],m.d[2]);if(l<.5||l>2){strike(this,e,a,6,'bad throw');return null}
    if(AC.ledger&&!useItem(a,m.id)){strike(this,e,a,8,'throwable not owned');return null}
    return{t:'throw',id:m.id,o:m.o,d:[m.d[0]/l,m.d[1]/l,m.d[2]/l]}}
   case'heal':{
    const hp=F(m.hp)?Math.max(0,Math.min(150,m.hp)):0,sh=F(m.sh)?Math.max(0,Math.min(100,m.sh)):0;
    if(hp+sh<=0)return null;
    // healing comes from items the host handed out, plus a small free allowance for the hero abilities and drinks that heal a little
    a.healFree=Math.min(60,a.healFree+(now-a.healT)*5);a.healT=now;
    const cost=hp+sh;
    if(AC.ledger){
     if(cost>a.healFree+a.healPool+5){strike(this,e,a,12,'healing without items');return null}
     const fromFree=Math.min(cost,a.healFree);a.healFree-=fromFree;a.healPool=Math.max(0,a.healPool-(cost-fromFree))}
    return{t:'heal',hp,sh}}
   case'drop':{
    const it=m.item;
    if(!it||typeof it!=='object'||![m.x,m.y,m.z].every(F)){strike(this,e,a,15,'bad drop');return null}
    let clean=null;
    if(it.k==='w'&&I(it.w)&&I(it.r)&&it.w>0&&it.w<WEAPONS.length&&it.r>=0&&it.r<=5){
     const code=it.w*10+it.r,wd=wstat(it.w,it.r);
     if(AC.ledger&&!(a.led.w[code]>0)){strike(this,e,a,20,'dropped a weapon it does not have');return null}
     a.led.w[code]=Math.max(0,(a.led.w[code]||0)-1);
     clean={k:'w',w:it.w,r:it.r,mag:I(it.mag)?Math.max(0,Math.min(wd.mag,it.mag)):wd.mag,d:1,by:e.id}}
    else if(it.k==='i'&&typeof it.id==='string'&&ITEMS[it.id]&&I(it.n)&&it.n>=1&&it.n<=ITEMS[it.id].stack){
     const have=a.led.i[it.id]||0;
     if(AC.ledger&&have<it.n){strike(this,e,a,20,'dropped items it does not have');return null}
     a.led.i[it.id]=Math.max(0,have-it.n);
     clean={k:'i',id:it.id,n:it.n,by:e.id}}
    if(!clean){strike(this,e,a,15,'bad drop');return null}
    return{t:'drop',item:clean,x:m.x,y:m.y,z:m.z}}
  }
  return null},
 // the host handed a remote player something: remember it (called where the 'grant' event is sent)
 acGrant(e,it){
  if(!AC.on||!it||e.peer===undefined||e.local)return;
  const a=e.ac||(e.ac=acNew(AC.now()));
  if(it.k==='w'&&I(it.w)&&I(it.r)){
   const code=it.w*10+it.r,wd=wstat(it.w,it.r);a.led.w[code]=(a.led.w[code]||0)+1;delete a.runs[code];
   if(wd&&wd.ammo&&!wd.fungal)a.led.a[wd.ammo]=(a.led.a[wd.ammo]||0)+(it.mag===undefined?wd.mag:it.mag)+(it.d?0:Math.round(wd.mag*1.6))}
  else if(it.k==='i'&&ITEMS[it.id]){
   const d=ITEMS[it.id],n=it.n||1;a.led.i[it.id]=(a.led.i[it.id]||0)+n;
   const pts=d.kind==='heal'?d.hp:d.kind==='shield'?d.sh:d.kind==='chug'?200:d.kind==='buff'?(d.hp||0):0;
   a.healPool+=pts*n*1.6}
  else if(it.k==='a'&&typeof it.t==='string')a.led.a[it.t]=(a.led.a[it.t]||0)+(it.n||0)},
 acKick(e,why){
  const a=e.ac;if(a)a.kicked=true;
  const msg=`${e.name} was removed: cheating detected (${why})`;
  console.warn('[anticheat] '+msg,a&&a.why);
  try{this.emit({k:'ntf',c:'#ff6b6b',t:msg});if(this.hud)this.hud.toast(msg,'#ff6b6b')}catch(err){}
  const net=this.net;
  if(net&&net.conns){if(net.banned)net.banned.add(e.peer);const c=net.conns.get(e.peer);if(c)try{c.close()}catch(err){}}},
};
function clamp1(v,m){return F(v)?Math.max(-m,Math.min(m,v)):0}
function useItem(a,id){const n=a.led.i[id]||0;if(n<1)return false;a.led.i[id]=n-1;return true}
