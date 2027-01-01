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
// v94 adds: walking on air and hovering, long-run speed, snap aim (the view jumps onto a player just before most shots), a warning to the host before
// anyone is removed, bans that stick to the account, and saveSeal() against edited saves. Also fixed: Jameson's Kids Hold command counted as cheating.
import {WEAPONS,ITEMS} from './data.js';
import {cleanArt,packArt} from './crewpaint.js';
import {groundAt,FLOOD} from './world.js';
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
const LIM={cw:[40,24],bz:[60,26],p:[130,36],hold:[10,10],car:[6,3],carin:[40,30],fire:[8,40],melee:[8,10],build:[24,16],pick:[10,8],drop:[8,4],heal:[4,3],ab:[8,6],strike:[3,1],slam:[5,2],trap:[6,3],throw:[6,3],emo:[6,3],ghost:[3,1],ping:[6,3],order:[6,3],chv:[5,3],kit:[3,1],card:[6,3],hide:[10,6],met:[9,.5],lost:[2,.2],shake:[6,3],kcmd:[6,3]};

function acNew(now){return{b:{},score:0,t0:now,hist:[],last:null,view:null,runs:{},led:{w:{},i:{},a:{}},healPool:0,healFree:40,healT:now,why:[],kicked:false,vh:[],aim:[],air:0,hov:0,far:null,jet:false}}
function bucket(a,type,now,cap,rate){const b=a.b[type]||(a.b[type]={n:cap,t:now});b.n=Math.min(cap,b.n+(now-b.t)*rate);b.t=now;if(b.n<1)return false;b.n-=1;return true}
function strike(g,e,a,pts,why){
 a.score+=pts;if(a.why.length<8)a.why.push(why);
 if(AC.log)AC.log.push([e.name,why,pts]);
 if(a.score>=AC.kick*.5&&!a.warned&&a.score<AC.kick){a.warned=true;try{g.hud.toast('Anti-cheat is watching '+e.name+' ('+why+')','#ffb347')}catch(err){}}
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
  if(!bucket(a,m.t,now,lim[0],lim[1])){if(!(m.t==='p'&&a.lag>1&&now-(a.lagT||-99)<.5))strike(this,e,a,m.t==='p'?.4:1.5,'flooding '+m.t);return null}   // the pile left by a long freeze is dropped without points
  const P=e.pos,rnow=now;
  switch(m.t){
   case'hold':return{t:'hold',on:!!m.on};
   case'bz':{if(!this.bz)return null;const O=['ok','nx','rt','pa','ds'],N=['ch','up'];if(O.includes(m.a))return{t:'bz',a:m.a};if(N.includes(m.a))return I(m.i)&&m.i>=0&&m.i<5?{t:'bz',a:m.a,i:m.i}:null;if((m.a==='f'||m.a==='ab')&&F(m.y)&&F(m.p)&&I(m.s)&&Math.abs(m.y)<1e4){const p=Math.max(-1.2,Math.min(1.2,m.p)),ch=e.bz&&e.bz.ch,W={cg:[0],za:[1,2,3],ja:[4,5],te:[6],ad:[7]}[ch]||[];if(m.a==='f')return W.includes(m.w)?{t:'bz',a:'f',w:m.w,y:m.y,p,s:m.s}:null;return I(m.n)&&m.n>=0&&m.n<3?{t:'bz',a:'ab',n:m.n,y:m.y,p,s:m.s}:null}return null}
   case'cw':if(m.a==='art'){const q=this.cw&&!e.cwArted&&cleanArt(m);return q?{t:'cw',a:'art',...packArt(q)}:null}return this.cw&&['px','ta','v','an','eye','sk','endless','dl','boo','pin'].includes(m.a)&&(['ta','eye','sk','endless','boo','pin'].includes(m.a)||I(m.i)&&m.i>=-1&&m.i<400)&&!(m.a==='px'&&m.i<0)?{t:'cw',a:m.a,i:m.i}:null;
   case'ping':return[m.x,m.y,m.z].every(F)&&I(m.k)?{t:'ping',x:m.x,y:m.y,z:m.z,k:m.k}:null;
   case'order':return I(m.k)?{t:'order',k:m.k}:null;
   case'card':return I(m.k)?{t:'card',k:m.k}:null;
   case'chv':return I(m.k)?{t:'chv',k:m.k}:null;
   case'lost':return{t:'lost'};
   case'met':return I(m.ty)&&m.ty>=0&&m.ty<10?{t:'met',ty:m.ty}:null;
   case'hide':return I(m.id)&&m.id>=-4?{t:'hide',id:m.id}:null;
   case'shake':return{t:'shake'};
   case'kit':return I(m.k)?{t:'kit',k:m.k}:null;
   case'p':{
    // v97: real time only. When the host stutters, a second of honest movement arrives in one clump; the speed tests below then measure from the last
    // position before the gap, so the gap itself pays for the distance however few messages a slow phone sends
    let x=m.x,y=m.y,z=m.z;
    if(![x,y,z,m.yw,m.pt].every(F)||Math.abs(x)>AC.bound||Math.abs(z)>AC.bound||y<-80||y>700){strike(this,e,a,20,'bad position');return null}
    const f=I(m.f)&&m.f>=0&&m.f<(1<<23)?m.f:0,w=I(m.w)&&m.w>=-1&&m.w<=WEAPONS.length*10+9?m.w:e.wi;
    const vx=clamp1(m.vx,AC.maxDrop),vz=clamp1(m.vz,AC.maxDrop);
    if(this.bz&&(y<499||y>540||Math.abs(x)>32||Math.abs(z)>32))return null;
    if(this.cw||this.bz)return{t:'p',x,y,z,yw:m.yw,pt:m.pt,f,w:-1,vx,vz};   // v123: a friendly game on a small ship, with vents that carry you across it; pixels are checked by distance
    if(e.car>=0||e.carAnim)return{t:'p',x,y,z,yw:m.yw,pt:m.pt,f,w,vx,vz};   // the host ignores positions while you drive
    if(a.last&&now-a.last.t>.3){a.lag=Math.min(8,now-a.last.t);a.lagT=now}   // a gap: the movement made during it is still to come
    const drop=(f&(16|32|64))!==0,grounded=(f&8)!==0,rgm=(e.rg?this.rgMul(e,'speed')*1.04:1)*(this.evOn('speed')?1.6:this.evOn('tiny')?1.15:1),cap=(drop?AC.maxDrop:grounded?AC.maxGround:AC.maxAir)*rgm,pv=a.last;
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
     if(hs>cm*1.02){const k=cm*age/Math.max(.001,hs*age);x=s0.x+(x-s0.x)*k;z=s0.z+(z-s0.z)*k;h[h.length-1].x=x;h[h.length-1].z=z;
      // v97: one penalty per half second of real time. A burst of late messages from a slow phone used to be penalised message by message
      if(rnow-(a.sp||-9)>.5){a.sp=rnow;strike(this,e,a,Math.min(15,2+(hs/cm-1)*10),'speed')}}}
    // average speed on foot over 4 s: slides, dashes and launches are short, a speed hack is not
    if(drop||!grounded){a.far=null}else if(!a.far)a.far={x,z,t:now,d:0};else{a.far.d+=Math.hypot(x-a.far.x,z-a.far.z);a.far.x=x;a.far.z=z;const el=now-a.far.t;if(el>4){if(a.far.d/(el+(now-(a.lagT||-99)<6?a.lag:0))>18*rgm)strike(this,e,a,32,'running too fast');a.far.t=now;a.far.d=0}}
    // feet on nothing, or hanging in the air. The ground test is the one the movement code itself uses
    if(!drop&&!(f&16384)&&now-(a.gt||0)>.2){const g=Math.min(.5,now-(a.gt||now));a.gt=now;let gap=0;try{gap=y-groundAt(x,z,y,.4);if(y<FLOOD.y+1.2)gap=0;   // v95: in the water, or jumping out of it
    }catch(err){}
     const vy=pv?(y-(a.hy===undefined?y:a.hy))/Math.max(.05,g):0;a.hy=y;
     a.air=grounded&&gap>4?a.air+g:0;a.hov=!grounded&&!a.jet&&gap>4&&vy>-1.5?a.hov+g:0;
     if(a.air>2){a.air=1;strike(this,e,a,12,'walking on air')}if(a.hov>5){a.hov=4;strike(this,e,a,12,'flying')}}
    a.vh.push({t:now,yw:m.yw,pt:m.pt});while(a.vh.length&&now-a.vh[0].t>.4)a.vh.shift();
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
    this.acAim(e,a,m,now);
    if(!bucket(a,'fire:'+m.w,now,4,(wd.rps*1.7+1)*(e.rg?this.rgMul(e,'rate'):1))){strike(this,e,a,2,'fire rate');return null}
    if(!wd.fungal&&m.w!==0&&!this.evOn('ammo')){
     if(AC.ledger&&!(a.led.w[m.w]>0)){strike(this,e,a,8,'weapon not owned');return null}
     // the magazine: after about a magazine and a half the gun must have been left alone for most of a reload
     const run=a.runs[m.w]||(a.runs[m.w]={n:0,t:now});
     if(now-run.t>.6*(wd.reload||1)*(e.rg?this.rgMul(e,'reload'):1))run.n=0;
     const lim2=wd.t==='sg'?Math.ceil(wd.mag*2)+4:Math.ceil(wd.mag*1.5)+2;
     if(run.n>=lim2){run.t=now;strike(this,e,a,5,'no reload');return null}   // trying to fire counts as using the gun: only a real pause earns a reload
     // the ammo the host has handed out
     const am=wd.ammo;
     if(am&&AC.ledger){const have=(a.led.a[am]||0)-1;if(have<-(AC.ammoSlack+wd.mag*.5)){strike(this,e,a,5,'no ammo');return null}a.led.a[am]=have}
     run.n++;run.t=now}
    return{t:'fire',o:m.o,d:m.d,w:m.w,k:F(m.k)?m.k:undefined}}
   case'melee':{
    if(!I(m.w)||m.w<0||Math.floor(m.w/10)>=WEAPONS.length||m.w%10>5||![m.y,m.p].every(F)||!Array.isArray(m.o)||m.o.length!==3||!m.o.every(F)){strike(this,e,a,10,'bad melee');return null}
    const wd=wstat(Math.floor(m.w/10),m.w%10);if(!wd||!wd.melee){strike(this,e,a,10,'bad melee');return null}
    return{t:'melee',w:m.w,y:m.y,p:m.p,o:m.o,s:I(m.s)?Math.max(0,Math.min(9,m.s)):0,h:m.h?1:0}}
   case'build':{
    if(![m.x,m.y,m.z].every(F)||Math.hypot(m.x-P.x,m.z-P.z)>40||Math.abs(m.y-P.y)>40){strike(this,e,a,3,'build out of reach');return null}
    return m}
   case'kcmd':return{t:'kcmd'};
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
 // snap aim: was the shot dead on a player that the view was nowhere near a moment earlier? Once is a good flick. 8 of the last 12 is a program.
 acAim(e,a,m,now){
  let old=null;for(const v of a.vh)if(now-v.t>=.09){old=v}if(!old)return;
  const dx=m.d[0],dy=m.d[1],dz=m.d[2];let on=null;
  for(const t of this.list){if(t===e||!t.alive||t.drop==='bus'||this.isAlly(e,t))continue;const X=t.pos.x-m.o[0],Y=t.pos.y+1.1-m.o[1],Z=t.pos.z-m.o[2],d=Math.hypot(X,Y,Z);if(d<10||d>250)continue;
   const c=(X*dx+Y*dy+Z*dz)/d;if(c>Math.cos(Math.atan2(.6,d))){on={X:X/d,Y:Y/d,Z:Z/d};break}}
  if(!on)return;
  const cp=Math.cos(old.pt),was=-Math.sin(old.yw)*cp*on.X+Math.sin(old.pt)*on.Y-Math.cos(old.yw)*cp*on.Z;
  a.aim.push(was<Math.cos(.38)?1:0);if(a.aim.length>12)a.aim.shift();
  if(a.aim.length===12&&a.aim.reduce((s,x)=>s+x,0)>=8){a.aim.length=0;strike(this,e,a,55,'aimbot')}},
 // the host handed a remote player something: remember it (called where the 'grant' event is sent)
 acGrant(e,it){
  if(!AC.on||!it||e.peer===undefined||e.local)return;
  const a=e.ac||(e.ac=acNew(AC.now()));
  if(it.k==='w'&&I(it.w)&&I(it.r)){
   const code=it.w*10+it.r,wd=wstat(it.w,it.r);a.led.w[code]=(a.led.w[code]||0)+1;delete a.runs[code];
   if(wd&&wd.ammo&&!wd.fungal)a.led.a[wd.ammo]=(a.led.a[wd.ammo]||0)+(it.mag===undefined?wd.mag:it.mag)+(it.d?0:Math.round(wd.mag*1.6))}
  else if(it.k==='i'&&ITEMS[it.id]){
   const d=ITEMS[it.id],n=it.n||1;if(/jet/i.test(it.id))a.jet=true;a.led.i[it.id]=(a.led.i[it.id]||0)+n;
   const pts=d.kind==='heal'?d.hp:d.kind==='shield'?d.sh:d.kind==='chug'?200:d.kind==='buff'?(d.hp||0):0;
   a.healPool+=pts*n*1.6}
  else if(it.k==='a'&&typeof it.t==='string')a.led.a[it.t]=(a.led.a[it.t]||0)+(it.n||0)},
 acKick(e,why){
  const a=e.ac;if(a)a.kicked=true;
  const msg=`${e.name} was removed: cheating detected (${why})`;
  console.warn('[anticheat] '+msg,a&&a.why);
  try{this.emit({k:'ntf',c:'#ff6b6b',t:msg});if(this.hud)this.hud.toast(msg,'#ff6b6b')}catch(err){}
  const net=this.net;if(e.acctU&&this.app)(this.app.bannedU=this.app.bannedU||new Set()).add(e.acctU.toLowerCase());   // the same account cannot simply rejoin
    if(net&&net.conns){if(net.banned)net.banned.add(e.peer);const c=net.conns.get(e.peer);if(c)try{c.close()}catch(err){}}},
};
function clamp1(v,m){return F(v)?Math.max(-m,Math.min(m,v)):0}
function useItem(a,id){const n=a.led.i[id]||0;if(n<1)return false;a.led.i[id]=n-1;return true}

// ---- v94: saves. The page keeps a signed note of your tokens and pass XP next to the save. If the save suddenly holds far more than the note says, someone
// edited it by hand, and only those two numbers go back to the last real values. Small differences are ignored, so an interrupted save never costs anyone anything.
// (A determined person can defeat any check that runs in their own browser. Tokens only buy looks, so nobody gets an advantage in a match.)
const SK='brg_sv';
const h53=s=>{let a=0xdeadbeef^94,b=0x41c6ce57^94;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
const sig=(t,x)=>h53('pr|'+t+'|v94|'+x+'|jelly');
const nums=p=>[Math.max(0,Math.floor(+p.tokens||0)),Math.max(0,Math.floor(+(p.bp&&p.bp.xp)||0))];
export function saveSeal(p){try{const[t,x]=nums(p);localStorage.setItem(SK,btoa(t+','+x+','+sig(t,x)))}catch(e){}}
export function dropSeal(){try{localStorage.removeItem(SK)}catch(e){}}   // a different save is being put in place on purpose (account switch, import)
export function checkSeal(p){
 try{const r=localStorage.getItem(SK);if(!r)return false;const[t,x,h]=atob(r).split(',');if(sig(+t,+x)!==h)return false;
  const[T,X]=nums(p);let bad=false;if(T-t>2000){p.tokens=+t;bad=true}if(X-x>2500){p.bp.xp=+x;bad=true}return bad}catch(e){return false}}
