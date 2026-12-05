// Season 3 (v59): Dynasty enemies and Dynasty Siege.
//   - Terracotta Soldiers (Warrior, Archer, General) stand as clay statues in a zone that has turned Dynasty and wake when a player comes close
//     or one of them is hurt. When the zone turns Modern again the survivors crumble.
//   - Rift Wraiths tear out of a zone while it changes era (either way), drift through walls and lunge at the nearest player.
//   - The Jade Dragon is the boss: it circles its target and breathes fire, dives, sends jade orbs and calls reinforcements.
//   - Dynasty Siege (game mode 'siege') runs Rift Shifts faster, sends the Terracotta Army at the safe zone in waves and brings the dragon early.
// They all live in this.zombies (zombie.js) so every weapon, the bots, snapshots and the minimaps already treat them as targets.
// The host thinks; everybody gets zsp / za / zfx / zs+ / zh / zd events and the usual position snapshot, and animates locally (dynVis).
import * as THREE from 'three';
import * as W from './world.js';
import {WEAPONS,clamp,lerp} from './data.js';
import {DYN} from './season2.js';
import {ZT} from './zombie.js';
import {wstat} from './shared.js';
import {rollRarity} from './loot.js';
import {zoneAt} from './rift.js';
import {DYN_SEG} from './dynmesh.js';
import * as NAV from './botnav.js';

const SLASH=-39,ARROW=-40,TOUCH=-41,BREATH=-42,SWOOP=-43,ORB=-44;
const WAKE={tsword:1.6,tarcher:1.6,tgen:2.2,wraith:.9,dragon:2.6};
const DYN_WEAPONS=WEAPONS.map((w,i)=>w.dyn?i:-1).filter(i=>i>=0);
const DYN_MELEE=DYN_WEAPONS.filter(i=>WEAPONS[i].melee);
let DYN_MO=false;export const dynMeleeOnly=v=>{DYN_MO=!!v};
const angDiff=(a,b)=>{let d=b-a;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d};
const pick=a=>a[Math.floor(Math.random()*a.length)];

// a random Dynasty weapon item at or above rarity `min`
export function dynWeaponItem(min=0,boost=1){
 const w=pick(DYN_MO?DYN_MELEE:DYN_WEAPONS),r=rollRarity(Math.random,boost,min);
 return{k:'w',w,r,mag:wstat(w,r).mag};
}

export const dynastyMethods={
 // ---------------------------------------------------------------- match start / end
 dynReset(){
  this.dynEra=null;this.dynWaveN=0;this.dragonDone=false;this.dynPatches=[];this.dynSpot_=null;
 },
 // Dynasty weapons: no aging and extra damage inside a Dynasty zone (combat.js dmgMulOf)
 dynDmgMul(e){
  const s=e&&e.inv&&e.inv[e.cur];if(!s||s.k!=='w'||!WEAPONS[s.w]||!WEAPONS[s.w].dyn)return 1;
  return this.riftDynastyAt&&this.riftDynastyAt(e.pos)?DYN.dmgIn:1;
 },
 dynLive(){let n=0;for(const z of this.zombies.values())if(z.dyn&&z.ty!=='dragon')n++;return n},
 dynCap(){return this.gm==='siege'?DYN.capSiege:DYN.cap},
 dynCount(ty){let n=0;for(const z of this.zombies.values())if(z.ty===ty)n++;return n},
 // a free standing spot inside zone i (fractions of its radius), or null
 dynSpot(i,r0=.15,r1=.8){
  const p=W.POIS[i];
  for(let k=0;k<40;k++){
   const a=Math.random()*6.2832,d=(r0+Math.random()*(r1-r0))*p.r,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;
   if(Math.hypot(x,z)>W.ISL*.95)continue;const h=W.H(x,z);if(h<1.9||h>40)continue;
   if(W.blocked(x,h+.1,z,.7,2.1,.7))continue;return[x,h,z]}
  return null;
 },
 dynSpawn(ty,x,y,z,o){
  o=o||{};this.emit({k:'zsp',id:this.nextZid++,ty,x,y,z,o:-1,tm:-5,c:'#c0714f',n:ZT[ty].name,dz:o.dz?1:0,hm:o.hm===undefined?-1:o.hm,yw:o.yw||0,lf:o.lf||0,mc:o.march?1:0});
 },

 // ---------------------------------------------------------------- the host director
 dynDirector(dt){
  if(this.role==='client'||this.over||!this.zombies||!this.riftPlanV||!this.running)return;
  const U=this.riftU,n=U.length,siege=this.gm==='siege';
  if(!this.dynEra||this.dynEra.length!==n)this.dynEra=new Array(n).fill(false);
  // 1) zones turning over: statues and a relic appear in a Dynasty zone, the survivors crumble in a Modern one, and a wraith tears out of either
  for(let i=0;i<n;i++){
   const now=U[i]>=.5;if(now===this.dynEra[i])continue;this.dynEra[i]=now;
   if(this.t<1)continue;
   if(now)this.dynAwaken(i);else this.dynCrumbleZone(i);
   const wmax=siege?DYN.wraith.maxSiege:DYN.wraith.max;
   for(let k=0;k<DYN.wraith.per*(siege?2:1)&&this.dynCount('wraith')<wmax&&this.dynLive()<this.dynCap()+4;k++){
    const sp=this.dynSpot(i,.05,.6);if(sp)this.dynSpawn('wraith',sp[0],sp[1]+1.8,sp[2],{hm:i,lf:DYN.wraith.life})}
  }
  // 2) Dynasty Siege: the army marches on the safe zone in waves
  if(siege){const SG=DYN.siege;
   if(this.t>=SG.waveFirst+this.dynWaveN*SG.waveEvery){this.dynWaveN++;this.dynWave(this.dynWaveN)}}
  // 3) the Jade Dragon
  if(!this.dragonDone&&this.t>=(siege?DYN.dragon.tSiege:DYN.dragon.t))this.dynDragonSpawn();
 },
 // zone i has turned Dynasty: terracotta statues stand up out of the ground (asleep), and a relic weapon is left lying about
 dynAwaken(i){
  const P=DYN.perZone,siege=this.gm==='siege';
  const roster=[];for(let k=0;k<P.tsword;k++)roster.push('tsword');for(let k=0;k<P.tarcher;k++)roster.push('tarcher');
  if(Math.random()<DYN.general&&this.dynCount('tgen')<DYN.generalMax)roster.push('tgen');
  for(const ty of roster){
   if(this.dynLive()>=this.dynCap())break;
   const sp=this.dynSpot(i,ty==='tgen'?.05:.2,ty==='tgen'?.4:.85);if(!sp)continue;
   this.dynSpawn(ty,sp[0],sp[1],sp[2],{dz:1,hm:i,yw:Math.random()*6.28});
  }
  if(Math.random()<(siege?.85:.55)){const sp=this.dynSpot(i,.1,.7);if(sp)this.spawnLoot(dynWeaponItem(1,1.4),sp[0],sp[2],sp[1]+.2)}
 },
 // the zone is Modern again: whatever is left of its army turns to dust
 dynCrumbleZone(i){
  for(const z of [...this.zombies.values()])if(z.dyn&&z.home===i&&z.ty!=='dragon')this.dynCrumble(z);
 },
 dynCrumble(z){z.noDrop=1;this.zombieKill(z,null,false)},
 // ---- Dynasty Siege waves
 dynWave(n){
  const SG=DYN.siege,s=this.storm,cx=s.cx,cz=s.cz,R=Math.min(s.r*.9,W.ISL*.9),count=Math.min(SG.max,SG.base+SG.step*(n-1)),a0=Math.random()*6.2832;
  let made=0;const gen=n%SG.generalEvery===0&&this.dynCount('tgen')<DYN.generalMax;
  for(let k=0;k<count+(gen?1:0)&&this.dynLive()<this.dynCap();k++){
   const ty=gen&&k===0?'tgen':Math.random()<.62?'tsword':'tarcher';
   for(let tr=0;tr<30;tr++){
    const a=a0+(Math.random()-.5)*1.1,d=R*(.88+Math.random()*.12),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
    if(Math.hypot(x,z)>W.ISL*.94)continue;const h=W.H(x,z);if(h<1.9||h>40||W.blocked(x,h+.1,z,.7,2.1,.7))continue;
    this.dynSpawn(ty,x,h,z,{march:1,yw:Math.atan2(cx-x,cz-z)+Math.PI});made++;break}
  }
  if(made)this.emit({k:'storm',m:'SIEGE WAVE '+n+': the Terracotta Army marches!'});
 },
 // ---- the Jade Dragon
 dynDragonSpawn(){
  this.dragonDone=true;const s=this.storm;let bi=-1,bd=1e9;
  for(let i=0;i<W.POIS.length;i++){const p=W.POIS[i],d=Math.hypot(p.x-s.cx,p.z-s.cz)-(this.riftU[i]>=.5?60:0);if(d<bd){bd=d;bi=i}}
  const p=W.POIS[Math.max(0,bi)];
  this.dynSpawn('dragon',p.x,W.H(p.x,p.z)+46,p.z,{hm:-1});
  this.emit({k:'storm',m:'THE JADE DRAGON DESCENDS ON '+String(p.n).toUpperCase()});
 },
 // the host has told everyone a Dynasty enemy exists: set it up (called from zombieAdd)
 dynAdd(z,ev){
  const P=z.P;z.dyn=1;z.home=ev.hm===undefined?-1:ev.hm;z.march=!!ev.mc;z.life=ev.lf||0;z.awk=false;z.wkT=WAKE[z.ty]||1.6;z.orb=Math.random()*6.28;z.orbDir=Math.random()<.5?-1:1;z.atkCd=3;z.fl=false;z.sumN=0;z.bx=0;z.bz=1;z.yawRate=0;
  if(ev.yw)z.yaw=ev.yw;
  if(ev.dz){z.st='dorm';z.stT=0;if(P.awake)P.awake(false)}
  else{z.st='wake';z.stT=0;this.dynWakeFx(z)}
  if(z.ty==='dragon'){z.y0=ev.y}
 },

 // ---------------------------------------------------------------- the host brains
 dynThink(z,dt,targets){
  const D=ZT[z.ty];
  if(z.ty==='wraith'){z.life-=dt;if(z.life<=0){this.dynCrumble(z);return}}
  if(z.st==='dorm'){ // a statue: wakes when a player comes near (or when it is hurt, see zombieDamage)
   z.thinkT-=dt;if(z.thinkT>0)return;z.thinkT=.3;
   for(const e of targets){if(Math.hypot(e.pos.x-z.x,e.pos.z-z.z)<DYN.wake&&Math.abs(e.pos.y-z.y)<14&&!e.crouch){this.dynWake(z,true);return}
    if(Math.hypot(e.pos.x-z.x,e.pos.z-z.z)<DYN.wake*.5){this.dynWake(z,true);return}}
   return}
  if(z.st==='wake'){if(z.stT>=z.wkT){z.st='walk';z.stT=0}return}
  // pick a target about 4 times a second: nearest, sticky, noisy players are noticed from further away
  z.thinkT-=dt;
  if(z.thinkT<=0){z.thinkT=.25+Math.random()*.1;let best=null,bd=1e9;
   for(const e of targets){const d=Math.hypot(e.pos.x-z.x,e.pos.z-z.z);
    const rng=D.aggro*(e.sprinting?1.25:1)*(e.crouch?.7:1)*((this.t-(e.lastShotAt||-99))<3?1.5:1);
    if(d>=rng||Math.abs(e.pos.y-z.y)>=(z.ty==='dragon'||z.ty==='wraith'?70:30))continue;
    const sc=d*(e.id===z.tgt?.7:1);if(sc<bd){bd=sc;best=e}}
   z.tgt=best?best.id:-1}
  const tg=z.tgt>=0?this.ents.get(z.tgt):null,t=tg&&tg.alive?tg:null;
  const dx=t?t.pos.x-z.x:0,dz=t?t.pos.z-z.z:0,d=Math.hypot(dx,dz)||1e-3;
  if(z.ty==='dragon'){this.dragonThink(z,dt,targets,t,dx,dz,d);return}
  if(z.ty==='wraith'){this.wraithThink(z,dt,targets,t,dx,dz,d);return}
  const gen=z.ty==='tgen',arch=z.ty==='tarcher';
  if(z.st==='walk'){
   if(t){
    z.mx=t.pos.x;z.mz=t.pos.z;z.mT=this.t;
    if(arch){
     this.zKite(z,t,dx,dz,d,dt);
     if(z.spitCd<=0&&d>5&&d<44&&z.los){z.st='shoot';z.stT=0;z.biteDone=false;this.emit({k:'za',i:z.id,a:'shoot'})}
    }else{
     this.zApproach(z,t.pos.x,t.pos.z,d,d<12?D.run:D.spd,dt);
     if(gen&&z.hp<z.maxHp*(z.sumN?.28:.55)&&z.sumN<2){z.sumN++;z.st='cast';z.stT=0;z.biteDone=false;this.emit({k:'za',i:z.id,a:'cast'})}
     else if(gen&&z.chCd<=0&&d>5&&d<18&&z.direct&&!W.rayWorld(z.x,z.y+1.2,z.z,dx/d,0,dz/d,Math.min(d,12))){z.st='charge';z.stT=0;z.chHit=false;z.cdir=[dx/d,dz/d];z.chCd=7+Math.random()*2;this.emit({k:'za',i:z.id,a:'charge'})}
     else if(gen&&z.stompCd<=0&&d<7){z.st='stomp';z.stT=0;z.biteDone=false;z.stompCd=6;this.emit({k:'za',i:z.id,a:'stomp'})}
     else if(d<(gen?3.1:2.3)&&z.cd<=0){z.st='slash';z.stT=0;z.biteDone=false;this.emit({k:'za',i:z.id,a:'slash'})}
    }
   }else this.dynIdle(z,dt,targets);
  }else if(z.st==='slash'){
   if(t)z.yaw=Math.atan2(-dx,-dz);
   if(!z.biteDone&&z.stT>=(gen?.5:.38)){z.biteDone=true;if(t&&d<(gen?3.8:2.9))this.dynHit(z,t,gen?DYN.dmg.genSlash:DYN.dmg.slash,SLASH,gen?9:4)}
   if(z.stT>=(gen?.95:.8)){z.st='walk';z.stT=0;z.cd=gen?1.4:1.1}
  }else if(z.st==='shoot'){
   if(t)z.yaw=Math.atan2(-dx,-dz);
   if(!z.biteDone&&z.stT>=.6){z.biteDone=true;if(t)this.dynArrow(z,t,0,'arrow')}
   if(z.stT>=.95){z.st='walk';z.stT=0;z.spitCd=1.9+Math.random()*.9}
  }else if(z.st==='charge'){
   const c=z.cdir;this.zMove(z,c[0],c[1],11,dt,true);z.yaw=Math.atan2(-c[0],-c[1]);
   if(!z.chHit)for(const e of targets){if(Math.hypot(e.pos.x-z.x,e.pos.z-z.z)<2.6&&Math.abs(e.pos.y-z.y)<2.5){z.chHit=true;this.dynHit(z,e,DYN.dmg.genCharge,SLASH,14);break}}
   if(z.stT>=.9||(z.chHit&&z.stT>.35)){z.st='walk';z.stT=0;z.cd=1.2}
  }else if(z.st==='stomp'){
   if(t)z.yaw=Math.atan2(-dx,-dz);
   if(!z.biteDone&&z.stT>=.9){z.biteDone=true;this.dynSlam(z,targets,7,DYN.dmg.genSlam)}
   if(z.stT>=1.5){z.st='walk';z.stT=0}
  }else if(z.st==='cast'){ // the General bellows and two warriors climb out of the ground beside him
   if(!z.biteDone&&z.stT>=.8){z.biteDone=true;this.dynReinforce(z,2,0)}
   if(z.stT>=1.5){z.st='walk';z.stT=0}
  }
  // stuck check (as for zombies): if it should have covered ground but did not, re-plan and step aside
  if(z.st==='walk'){z.stkT+=dt;
   if(z.stkT>=.6){const mv=Math.hypot(z.x-z.stx,z.z-z.stz),want=(z.lastSp||0)*z.stkT;
    if(want>1.2&&mv<want*.25&&(!t||d>3.2)){z.path=null;z.pathT=0;z.sideT=.6+Math.random()*.4;z.sideDir=Math.random()<.5?-1:1;NAV.markBad(z.x-Math.sin(z.yaw)*1.2,z.z-Math.cos(z.yaw)*1.2,8)}
    z.stkT=0;z.stx=z.x;z.stz=z.z;z.lastSp=0}
  }else{z.stkT=0;z.stx=z.x;z.stz=z.z}
 },
 // nobody in sight: follow the last sighting, then the siege march or a sniff at the nearest player
 dynIdle(z,dt,targets){
  const D=ZT[z.ty];
  if(this.t-z.mT<5&&z.mT>0&&Math.hypot(z.mx-z.x,z.mz-z.z)>3){this.zApproach(z,z.mx,z.mz,Math.hypot(z.mx-z.x,z.mz-z.z),D.run*.9,dt);return}
  let sniff=null,sd=z.march||this.gm==='siege'?260:70;
  for(const e of targets){const dd=Math.hypot(e.pos.x-z.x,e.pos.z-z.z);if(dd<sd){sd=dd;sniff=e}}
  if(sniff){this.zApproach(z,sniff.pos.x,sniff.pos.z,sd,D.spd*.8,dt);return}
  if(z.march){const s=this.storm,gx=s.cx-z.x,gz=s.cz-z.z,gd=Math.hypot(gx,gz);if(gd>12)this.zApproach(z,s.cx,s.cz,gd,D.spd*.8,dt)}
 },
 // wake a statue (and the others standing near it: a squad)
 dynWake(z,squad){
  if(z.st!=='dorm')return;
  z.st='wake';z.stT=0;z.thinkT=0;this.emit({k:'zfx',i:z.id,w:'wake'});
  if(squad)for(const o of this.zombies.values())if(o!==z&&o.st==='dorm'&&o.dyn&&Math.hypot(o.x-z.x,o.z-z.z)<16){o.st='wake';o.stT=-Math.random()*.5;o.thinkT=0;this.emit({k:'zfx',i:o.id,w:'wake'})}
 },
 // one melee hit on a player
 dynHit(z,t,dmg,wid,kb){
  this.damage(t,dmg,null,wid,false,[t.pos.x,t.pos.y+1.2,t.pos.z]);
  this.emit({k:'zbh',i:z.id,t:t.id,dy:1});
  this.emit({k:'st',i:t.id,s:'kb',vx:-Math.sin(z.yaw)*kb,vy:kb>8?5:1.5,vz:-Math.cos(z.yaw)*kb},t.id);
 },
 // an area slam (the General's stomp): damage and a shove that fall off with distance
 dynSlam(z,targets,R,dmg){
  this.emit({k:'zfx',i:z.id,w:'slam'});
  for(const e of targets){const dx=e.pos.x-z.x,dz=e.pos.z-z.z,d=Math.hypot(dx,dz);if(d>R||Math.abs(e.pos.y-z.y)>4)continue;
   this.damage(e,dmg*(1-d/R*.5),null,SLASH,false,[e.pos.x,e.pos.y+1,e.pos.z]);
   this.emit({k:'st',i:e.id,s:'kb',vx:dx/(d||1)*11,vy:10,vz:dz/(d||1)*11},e.id)}
 },
 // soldiers (and optionally wraiths) rise next to z
 dynReinforce(z,nSwords,nWraiths){
  const R=z.ty==='dragon'?9:3;
  for(let i=0;i<nSwords&&this.dynLive()<this.dynCap()+6;i++){
   for(let tr=0;tr<12;tr++){const a=Math.random()*6.283,d=R+Math.random()*3,x=z.x+Math.cos(a)*d,zz=z.z+Math.sin(a)*d,h=W.H(x,zz);
    if(h<1.9||W.blocked(x,h+.1,zz,.7,2.1,.7))continue;this.dynSpawn(i%3===2&&z.ty==='dragon'?'tarcher':'tsword',x,h,zz,{march:1});break}}
  for(let i=0;i<nWraiths&&this.dynCount('wraith')<DYN.wraith.maxSiege;i++){const a=Math.random()*6.283,x=z.x+Math.cos(a)*8,zz=z.z+Math.sin(a)*8;this.dynSpawn('wraith',x,W.H(x,zz)+2,zz,{lf:DYN.wraith.life})}
 },
 // an arrow (Terracotta Archer) or a jade orb (dragon): a lobbed projectile that hurts the first player it meets. It never infects.
 dynArrow(z,t,fan,kind){
  const sc=ZT[z.ty].sc,orb=kind==='orb',ox=z.x-(orb?Math.sin(z.yaw)*3.4:0),oy=orb?z.y+2:z.y+1.6*sc,oz=z.z-(orb?Math.cos(z.yaw)*3.4:0);
  const tx=t.pos.x+(t.vel?t.vel.x*.45:0),ty=t.pos.y+1.1,tz=t.pos.z+(t.vel?t.vel.z*.45:0),g=orb?3:6,sp=orb?32:42;
  const T=Math.max(.3,Math.hypot(tx-ox,tz-oz)/sp);
  let vx=(tx-ox)/T,vz=(tz-oz)/T;const vy=(ty-oy)/T+.5*g*T;
  if(fan){const c=Math.cos(fan),sn=Math.sin(fan),ax=vx*c-vz*sn,az=vx*sn+vz*c;vx=ax;vz=az}
  this.emit({k:'zs+',id:this.nextZsId=(this.nextZsId||1)+1,x:ox,y:oy,z:oz,vx,vy,vz,zi:z.id,kd:kind,g});
 },

 // the Rift Wraith: weightless, ignores walls, drifts at the nearest player and lunges
 wraithThink(z,dt,targets,t,dx,dz,d){
  const D=ZT.wraith,gy=W.H(z.x,z.z);
  const fly=(tx,ty,tz,sp)=>{const ax=tx-z.x,az=tz-z.z,l=Math.hypot(ax,az)||1;let nx=z.x+ax/l*sp*dt,nz=z.z+az/l*sp*dt;if(Math.hypot(nx,nz)>W.ISL*.97){nx=z.x;nz=z.z}z.x=nx;z.z=nz;z.y+=(ty-z.y)*Math.min(1,dt*3)};
  if(z.st==='walk'){
   const wob=Math.sin(this.t*2+z.seed*9)*.5;
   if(t){
    z.mx=t.pos.x;z.mz=t.pos.z;z.mT=this.t;
    fly(t.pos.x+Math.cos(this.t+z.seed*6)*3,Math.max(gy+1.6,t.pos.y+1.5)+wob,t.pos.z+Math.sin(this.t+z.seed*6)*3,d<14?D.run*.7:D.spd);
    z.yaw=Math.atan2(-dx,-dz);
    if(d<9&&z.cd<=0){z.st='swoop';z.stT=0;z.chHit=false;z.cdir=[dx/d,(t.pos.y+1.1-(z.y+1.2))/d,dz/d];z.cd=3;this.emit({k:'za',i:z.id,a:'swoop'})}
   }else{
    let sn=null,sd=130;for(const e of targets){const dd=Math.hypot(e.pos.x-z.x,e.pos.z-z.z);if(dd<sd){sd=dd;sn=e}}
    if(sn)fly(sn.pos.x,gy+2.5+wob,sn.pos.z,D.spd*.8);else z.y+=(gy+2+wob-z.y)*Math.min(1,dt*2)}
  }else if(z.st==='swoop'){
   const c=z.cdir;z.x+=c[0]*18*dt;z.z+=c[2]*18*dt;z.y+=c[1]*18*dt;z.yaw=Math.atan2(-c[0],-c[2]);
   if(Math.hypot(z.x,z.z)>W.ISL*.97){z.st='walk';z.stT=0}
   if(!z.chHit)for(const e of targets){if(Math.hypot(e.pos.x-z.x,e.pos.z-z.z)<1.9&&Math.abs(e.pos.y+1-z.y-1)<2.4){z.chHit=true;
     this.damage(e,DYN.dmg.touch,null,TOUCH,false,[e.pos.x,e.pos.y+1.2,e.pos.z]);this.emit({k:'zbh',i:z.id,t:e.id,dy:2});this.emit({k:'st',i:e.id,s:'slow',t:2.5,f:.6},e.id);break}}
   if(z.stT>=.75||z.chHit&&z.stT>.3){z.st='walk';z.stT=0;z.y=Math.max(z.y,gy+1.4)}
  }
 },

 // the Jade Dragon
 dragonThink(z,dt,targets,t,dx,dz,d){
  const D=ZT.dragon,DR=DYN.dragon,gy=W.H(z.x,z.z),frac=z.hp/z.maxHp,time=this.t;
  z.atkCd-=dt;
  const turn=(want,rate)=>{const a=angDiff(z.yaw,want);z.yaw+=clamp(a,-rate*dt,rate*dt)};
  const bob=Math.sin(time*1.1+z.seed*6)*1.5;
  const fly=(tx,tz,sp)=>{const ax=tx-z.x,az=tz-z.z,l=Math.hypot(ax,az)||1;z.x+=ax/l*sp*dt;z.z+=az/l*sp*dt;const c=Math.hypot(z.x,z.z);if(c>W.ISL*1.02){z.x*=W.ISL*1.02/c;z.z*=W.ISL*1.02/c}};
  const hoverY=(t?Math.max(gy+DR.hover,t.pos.y+DR.hover*.85):gy+DR.hover)+bob;
  if(z.st==='wake'){ // it comes down out of the sky
   const k=clamp(z.stT/z.wkT,0,1);z.y=lerp(z.y0||gy+46,gy+DR.hover,k*k*(3-2*k));
   if(z.stT>=z.wkT){z.st='walk';z.stT=0;z.atkCd=2}return}
  if(z.st==='walk'){
   z.y+=(hoverY-z.y)*Math.min(1,dt*1.5);
   if(t){
    z.mx=t.pos.x;z.mz=t.pos.z;z.mT=this.t;
    z.orb+=dt*.42*z.orbDir;const gx=t.pos.x+Math.cos(z.orb)*DR.orbit,gz=t.pos.z+Math.sin(z.orb)*DR.orbit;
    const far=Math.hypot(gx-z.x,gz-z.z);fly(gx,gz,far>30?D.run:D.spd);
    turn(Math.atan2(-(gx-z.x),-(gz-z.z)),far<6?0:2.4);
    if(far<6)turn(Math.atan2(-dx,-dz),1.2);
    // reinforcements at two thresholds
    if(z.sumN<2&&frac<(z.sumN?.33:.66)){z.sumN++;z.st='roar';z.stT=0;z.biteDone=false;this.emit({k:'za',i:z.id,a:'roar'});return}
    if(z.atkCd<=0&&d<75){
     const r=Math.random(),p3=frac<.33;
     if(r<.4&&d>10){z.st='breath';z.stT=0;z.biteDone=false;this.emit({k:'za',i:z.id,a:'breath'})}
     else if(r<.72&&d>10){z.st='volley';z.stT=0;z.biteDone=false;this.emit({k:'za',i:z.id,a:'volley'})}
     else if(d>16){z.st='swoop';z.stT=0;z.chHit=false;z.cdir=[dx/d,dz/d];z.sy0=z.y;this.emit({k:'za',i:z.id,a:'swoop'})}
     else{z.st='breath';z.stT=0;z.biteDone=false;this.emit({k:'za',i:z.id,a:'breath'})}
     z.atkCd=(frac>.66?4.6:frac>.33?3.6:2.7)+Math.random()*1.2-(p3?.3:0);
    }
   }else{const s=this.storm;fly(s.cx,s.cz,D.spd*.6);turn(Math.atan2(-(s.cx-z.x),-(s.cz-z.z)),1)}
  }else if(z.st==='breath'){ // 1.2 s of rearing and glowing, then a line of fire at where the target stood
   z.y+=(hoverY-z.y)*Math.min(1,dt*1.2);
   if(t&&z.stT<1.0){z.mx=t.pos.x;z.mz=t.pos.z;turn(Math.atan2(-dx,-dz),3)}
   if(!z.biteDone&&z.stT>=1.2){z.biteDone=true;this.dragonBreath(z,targets)}
   if(z.stT>=2.2){z.st='walk';z.stT=0}
  }else if(z.st==='volley'){
   z.y+=(hoverY-z.y)*Math.min(1,dt*1.2);
   if(t)turn(Math.atan2(-dx,-dz),2.5);
   if(!z.biteDone&&z.stT>=.8){z.biteDone=true;if(t){const n=frac<.33?3:2;for(let i=-n;i<=n;i++)this.dynArrow(z,t,i*.17,'orb')}}
   if(z.stT>=1.5){z.st='walk';z.stT=0}
  }else if(z.st==='swoop'){ // a dive along the line to the target, low over the ground, then back up
   const c=z.cdir,k=clamp(z.stT/1.6,0,1),low=Math.sin(k*Math.PI);
   z.x+=c[0]*26*dt;z.z+=c[1]*26*dt;z.yaw=Math.atan2(-c[0],-c[1]);
   z.y=lerp(z.sy0,gy+2.4,low);
   if(Math.hypot(z.x,z.z)>W.ISL*1.02){z.st='walk';z.stT=0}
   if(k>.2&&k<.85)for(const e of targets){if(Math.hypot(e.pos.x-z.x,e.pos.z-z.z)<4.6&&Math.abs(e.pos.y-z.y)<6&&!(z.hitIds||(z.hitIds=new Set())).has(e.id)){
     z.hitIds.add(e.id);this.damage(e,DYN.dmg.swoop,null,SWOOP,false,[e.pos.x,e.pos.y+1,e.pos.z]);this.emit({k:'zbh',i:z.id,t:e.id,dy:3});
     this.emit({k:'st',i:e.id,s:'kb',vx:c[0]*16,vy:9,vz:c[1]*16},e.id)}}
   if(z.stT>=1.6){z.st='walk';z.stT=0;z.hitIds=null}
  }else if(z.st==='roar'){
   z.y+=(hoverY-z.y)*Math.min(1,dt*1.2);if(t)turn(Math.atan2(-dx,-dz),1.5);
   if(!z.biteDone&&z.stT>=1.0){z.biteDone=true;this.emit({k:'zfx',i:z.id,w:'roar'});this.dynReinforce(z,4,2)}
   if(z.stT>=2){z.st='walk';z.stT=0}
  }
 },
 // the fire: a line from the dragon's mouth to the ground in front of it. Players inside the line are burnt and shoved, and patches of
 // jade fire are left behind along it.
 dragonBreath(z,targets){
  const hd=3.6,dxn=-Math.sin(z.yaw),dzn=-Math.cos(z.yaw),ox=z.x+dxn*hd,oz=z.z+dzn*hd,L=46;
  z.bx=dxn;z.bz=dzn;
  this.emit({k:'zfx',i:z.id,w:'breath',ox,oy:z.y+1.5,oz,dx:dxn,dz:dzn,L});
  for(const e of targets){const rx=e.pos.x-ox,rz=e.pos.z-oz,al=rx*dxn+rz*dzn;if(al<0||al>L)continue;
   const lat=Math.abs(rx*dzn-rz*dxn);if(lat>3.6+al*.08)continue;
   this.damage(e,DYN.dmg.breath*(1-al/L*.4),null,BREATH,false,[e.pos.x,e.pos.y+1,e.pos.z]);
   this.emit({k:'st',i:e.id,s:'kb',vx:dxn*7,vy:6,vz:dzn*7},e.id)}
  for(let s=5;s<=L;s+=7){const x=ox+dxn*s,zz=oz+dzn*s;this.emit({k:'zfx',i:z.id,w:'fire',x,y:W.H(x,zz),z:zz,r:3.4,life:5})}
 },

 // ---------------------------------------------------------------- hurt / dead
 dynDrops(z,by){
  if(z.noDrop)return;
  const x=z.x,zz=z.z,y=z.ty==='dragon'||z.ty==='wraith'?W.H(z.x,z.z)+.3:z.y+.3,off=()=>(Math.random()-.5)*4;
  if(z.ty==='dragon'){
   for(let i=0;i<3;i++){const a=i*2.1,it=dynWeaponItem(i===0?4:3,2);this.spawnLoot(it,x+Math.cos(a)*3.5,zz+Math.sin(a)*3.5,y)}
   for(const id of['medkit','bigshield','chug'])this.spawnLoot({k:'i',id,n:2},x+off(),zz+off(),y);
   this.spawnLoot({k:'a',t:'heavy',n:20},x+off(),zz+off(),y);this.spawnLoot({k:'a',t:'rockets',n:6},x+off(),zz+off(),y);
  }else if(z.ty==='tgen'){
   this.spawnLoot(dynWeaponItem(3,1.6),x+2,zz,y);
   for(const id of['medkit','bigshield'])this.spawnLoot({k:'i',id,n:1},x+off(),zz+off(),y);
  }else if(z.ty==='wraith'){
   if(Math.random()<.4)this.spawnLoot({k:'i',id:Math.random()<.5?'minishield':'energy',n:2},x,zz,y);
  }else{
   if(Math.random()<.08)this.spawnLoot(dynWeaponItem(0,1),x+1,zz,y);
   else if(Math.random()<.35)this.spawnLoot({k:'i',id:pick(['bandage','minishield','bandage','medkit']),n:z.ty==='tsword'?2:1},x,zz,y);
   else if(Math.random()<.3)this.spawnLoot({k:'a',t:pick(['light','med','shells']),n:25},x,zz,y);
  }
 },

 // ---------------------------------------------------------------- everyone: arrows and jade orbs, fire patches, events and animation
 // the visual of an arrow or an orb (zombie.js addSpit calls this for kind-tagged projectiles)
 dynProjMesh(kd){
  if(kd==='orb'){const m=new THREE.Group();m.add(new THREE.Mesh(new THREE.SphereGeometry(.45,10,8),new THREE.MeshBasicMaterial({color:'#7affc0'})));m.add(new THREE.Mesh(new THREE.SphereGeometry(.75,10,8),new THREE.MeshBasicMaterial({color:'#2fe08a',transparent:true,opacity:.3,depthWrite:false})));return m}
  const m=new THREE.Group();m.add(new THREE.Mesh(new THREE.BoxGeometry(.05,.05,1.1),new THREE.MeshLambertMaterial({color:'#8a6a3a'})));
  const tp=new THREE.Mesh(new THREE.ConeGeometry(.09,.26,5),new THREE.MeshBasicMaterial({color:'#dfe6ea'}));tp.rotation.x=Math.PI/2;tp.position.z=.65;m.add(tp);
  const fl=new THREE.Mesh(new THREE.BoxGeometry(.24,.02,.24),new THREE.MeshBasicMaterial({color:'#c8322a'}));fl.position.z=-.5;m.add(fl);return m;
 },
 // patches of jade fire left by the dragon: damage ticks on the host, flames drawn everywhere
 dynPatchStep(dt){
  const ps=this.dynPatches;if(!ps||!ps.length)return;
  const host=this.role!=='client',cam=this.camera.position;
  for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.t-=dt;p.acc+=dt;
   if(Math.hypot(p.x-cam.x,p.z-cam.z)<110&&Math.random()<dt*16)this.fx.puff(p.x+(Math.random()-.5)*p.r*1.5,p.y+.3,p.z+(Math.random()-.5)*p.r*1.5,0,1.5+Math.random()*2,0,Math.random()<.5?'#2fe08a':'#d8ff7a',.9,.5,.7,.5,-.2,.5);
   if(host&&p.acc>=.5){p.acc=0;for(const e of this.list){if(!e.alive||e.drop)continue;const dx=e.pos.x-p.x,dz=e.pos.z-p.z;if(dx*dx+dz*dz<p.r*p.r&&Math.abs(e.pos.y-p.y)<3)this.damage(e,DYN.dmg.fire,null,BREATH,false,[e.pos.x,e.pos.y+1,e.pos.z],true)}}
   if(p.t<=0)ps.splice(i,1)}
 },
 dynWakeFx(z){
  const p=new THREE.Vector3(z.x,z.y+.1,z.z);
  if(z.ty==='wraith'){this.fx.ring(p.setY(z.y),3,'#7ff0ff',.6);this.fx.burst(z.x,z.y+1,z.z,30,6,'#7ff0ff',.9,-1);return}
  if(z.ty==='dragon')return;
  this.fx.ring(p,z.ty==='tgen'?5:3,'#ffd23d',.7);this.fx.burst(z.x,z.y+.6,z.z,36,5,'#b08a6a',.9,6);
  for(let i=0;i<8;i++)this.fx.puff(z.x+(Math.random()-.5)*1.4,z.y+.4,z.z+(Math.random()-.5)*1.4,(Math.random()-.5)*2,1+Math.random()*2,(Math.random()-.5)*2,i%2?'#b09070':'#8a7a6a',1.2,1.4,1.2,.5,-.3,.6);
  this.audio.play('bell',p,.9);
 },
 // zfx events that belong to Dynasty enemies (and the fire patches, which have no owner)
 dynFx(z,ev){
  const fx=this.fx,cam=this.camera.position;
  if(ev.w==='fire'){(this.dynPatches||(this.dynPatches=[])).push({x:ev.x,y:ev.y,z:ev.z,r:ev.r,t:ev.life,acc:0});if(this.dynPatches.length>16)this.dynPatches.shift();return}
  if(!z)return;
  const p=new THREE.Vector3(z.x,z.y+.2,z.z),dd=Math.hypot(z.x-cam.x,z.z-cam.z);
  const shake=k=>{this.view.shake=Math.min(1.6,this.view.shake+Math.max(0,k-dd/45))};
  if(ev.w==='wake'){this.dynWakeFx(z)}
  else if(ev.w==='slam'){fx.ring(p,7,'#ffd23d',.6);fx.ring(p,4,'#e0322a',.4);fx.burst(z.x,z.y+.5,z.z,50,10,'#8a6a4a',.9,10);this.audio.play('titan',p,1.1);shake(1.3)}
  else if(ev.w==='roar'){fx.ring(p,16,'#2fe08a',1);fx.ring(p,9,'#ffd23d',.7);this.audio.play('titan',p,1.6);shake(2);for(let i=0;i<24;i++)fx.puff(z.x+(Math.random()-.5)*10,z.y-4+Math.random()*4,z.z+(Math.random()-.5)*10,0,2,0,i%2?'#2fe08a':'#ffd23d',1.6,1,1.2,.5,-.3,.6)}
  else if(ev.w==='breath'){
   const o=new THREE.Vector3(ev.ox,ev.oy,ev.oz);fx.ring(o,5,'#d8ff7a',.5);this.audio.play('launch',o,1.5);shake(1.1);
   for(let s=0;s<=ev.L;s+=2.2){const x=ev.ox+ev.dx*s,zz=ev.oz+ev.dz*s,y=ev.oy+(W.H(x,zz)+1-ev.oy)*Math.min(1,s/24);
    fx.puff(x,y,zz,ev.dx*6,0,ev.dz*6,s%4<2?'#2fe08a':'#d8ff7a',2.2,2,.7,.7,0,.4);fx.burst(x,y,zz,4,4,'#ffd23d',.5,0)}}
 },
 // a Dynasty enemy dies (or crumbles): clay shards, jade sparks or a ghost's last wail, then the model goes
 dynDeathFx(z,ev){
  const fx=this.fx,p=new THREE.Vector3(ev.x,ev.y+1,ev.z);
  if(ev.cr){ // crumbled to dust when its zone changed back
   fx.burst(p.x,p.y,p.z,30,4,'#b09070',1,6);for(let i=0;i<6;i++)fx.puff(ev.x+(Math.random()-.5),ev.y+.6,ev.z+(Math.random()-.5),(Math.random()-.5)*2,.8+Math.random(),(Math.random()-.5)*2,'#9a8a7a',1.4,1.6,1.4,.5,-.2,.6);
  }else if(z.ty==='wraith'){fx.burst(p.x,p.y,p.z,50,8,'#7ff0ff',1,-2);fx.ring(new THREE.Vector3(ev.x,ev.y+.2,ev.z),4,'#7ff0ff',.6);this.audio.play('zgroan',p,1)}
  else if(z.ty==='dragon'){
   fx.burst(p.x,p.y+2,p.z,200,18,'#2fe08a',1.6,4);fx.burst(p.x,p.y+2,p.z,120,14,'#ffd23d',1.4,4);fx.ring(new THREE.Vector3(ev.x,ev.y,ev.z),20,'#ffd23d',1.2);fx.ring(new THREE.Vector3(ev.x,ev.y,ev.z),12,'#2fe08a',1);
   this.hud.announce('THE JADE DRAGON HAS FALLEN','#7affc0');this.audio.play('win');this.view.shake=Math.min(1.8,this.view.shake+1.2);
  }else{fx.burst(p.x,p.y,p.z,46,8,'#c0714f',.9,8);fx.burst(p.x,p.y,p.z,22,6,'#ffd23d',.7,4);fx.ring(new THREE.Vector3(ev.x,ev.y+.1,ev.z),3,'#ffd23d',.5);this.audio.play('hurt',p,1)}
  if(ev.by===this.myId&&!ev.cr){this.hud.hitmarker(true,false);this.audio.play('kill');this.hud.toast(z.ty==='dragon'?'Jade Dragon slain':z.ty==='wraith'?'Wraith banished':'Terracotta down','#ffd23d')}
  this.dynamic.remove(z.P.root);this.zombies.delete(z.id);
 },
 // hit sparks for a Dynasty enemy (zombie.js onZombieEvent 'zh')
 dynHurtFx(z,ev){
  const wr=z.ty==='wraith';
  this.fx.burst(ev.x,ev.y,ev.z,ev.h?16:9,5,ev.h?'#ffd23d':wr?'#7ff0ff':'#c0714f',.4,8);this.fx.burst(ev.x,ev.y,ev.z,5,4,'#ffffff',.2,6);
  z.hitT=.15;
  if(ev.by===this.myId){this.me.dmgDealt=(this.me.dmgDealt||0)+(ev.d||0);this.hud.hitmarker(false,!!ev.h,false);this.audio.play(ev.h?'head':'hit')}
 },

 // animation, every frame, every machine
 dynVis(z,dt){
  const P=z.P,time=this.t,cam=this.camera.position,host=this.role!=='client',ty=z.ty;
  const dist=Math.hypot(z.x-cam.x,z.z-cam.z),show=dist<(ty==='dragon'?520:230);
  P.root.visible=show;
  // the yaw rate bends the dragon's body into its turns
  if(ty==='dragon'){const ya=angDiff(z.pyaw===undefined?z.yaw:z.pyaw,z.yaw)/Math.max(dt,1e-3);z.yawRate=lerp(z.yawRate||0,clamp(ya,-2.5,2.5),.1);z.pyaw=z.yaw}
  if(!host&&z.life>0)z.life-=dt;
  if(z.hitT>0)z.hitT-=dt;
  P.bar.visible=z.hp<z.maxHp&&z.st!=='dorm'&&ty!=='dragon'&&show;
  if(P.bar.visible){P.bar.rotation.y=Math.atan2(cam.x-z.x,cam.z-z.z)-z.yaw;P.fill.scale.x=Math.max(.001,z.hp/z.maxHp);P.fill.position.x=-(1-z.hp/z.maxHp)*.5}
  if(!show)return;
  if(ty==='wraith')return this.wraithVis(z,dt);
  if(ty==='dragon')return this.dragonVis(z,dt);
  // ---- soldiers
  const gen=ty==='tgen',arch=ty==='tarcher',st=z.st,sw=Math.sin(z.ph),run=clamp(z.spd/5,0,1.4);
  let al=-.08,ar=-.08,lean=0,by=0,roll=0,head=0,wr=Math.PI/2*.9,legK=0,sunk=0;
  if(st!=='dorm'&&!z.awk){z.awk=true;P.awake(true)}
  if(st==='dorm'){roll=0;if(arch){al=-.5;ar=-.2}else ar=-.3}
  else if(st==='wake'){
   const u=clamp(z.stT/z.wkT,0,1);roll=Math.sin(z.stT*46)*.06*(1-u);head=-.3*(1-u);lean=-.1*(1-u);al=-.1-u*.3;ar=-.2-u*.6;
   if(z.stT>0&&Math.random()<dt*14&&dist<70)this.fx.puff(z.x+(Math.random()-.5)*1.2,z.y+1+Math.random(),z.z+(Math.random()-.5)*1.2,(Math.random()-.5)*1.5,.5,(Math.random()-.5)*1.5,'#b09070',.7,.8,.6,.5,-.2,.6)}
  else{
   lean=.12+run*.2;by=Math.abs(sw)*.05*run;legK=1;
   al=-.4+sw*.7*run;ar=-.6-sw*.7*run;if(arch){al=-1.2;ar=-.5-sw*.2*run}else ar=Math.min(ar,-.9);
   if(st==='slash'){const u=z.stT/(gen?.95:.8),h=gen?.5:.38,k=z.stT/h;
    if(z.stT<h){ar=-3*Math.min(1,k);lean=.1-.3*k;wr=Math.PI/2*.9}else{const q=clamp((z.stT-h)/.25,0,1);ar=-3+q*2.4;lean=.5*(1-q)-.2;if(gen)al=-.6}
    legK=.2;if(u>1)ar=-.5}
   else if(st==='shoot'){const u=clamp(z.stT/.95,0,1);al=-1.5;ar=u<.6?-1.4-u*.4:-1.0;lean=-.15+(u>.6?.1:0);legK=0;if(P.bow)P.bow.scale.setScalar(1)}
   else if(st==='charge'){lean=.95;al=-.9;ar=-1.2+sw*.3;by=Math.abs(sw)*.1;legK=1.3}
   else if(st==='stomp'){const u=clamp(z.stT/1.5,0,1),up=u<.55?u/.55:Math.max(0,1-(u-.55)/.12);al=ar=-.5-up*2.6;lean=-up*.4+(u>.55?.7*Math.max(0,1-(u-.55)*4):0);by=up*.4;legK=0}
   else if(st==='cast'){const u=clamp(z.stT/1.5,0,1);al=-2.9+Math.sin(z.stT*14)*.2;ar=-2.9-Math.sin(z.stT*14)*.2;lean=-.2;by=Math.sin(u*Math.PI)*.2;legK=0}
  }
  if(z.hitT>0){if(!z.fl){z.fl=true;P.setFlash(true)}}else if(z.fl){z.fl=false;P.setFlash(false)}
  P.body.position.y=.85+by+sunk;P.tor.rotation.x=-lean;P.body.rotation.z=roll;
  P.legL.rotation.x=sw*.85*run*legK;P.legR.rotation.x=-sw*.85*run*legK;
  P.armL.rotation.x=al;P.armR.rotation.x=ar;P.armL.rotation.z=-.12;P.armR.rotation.z=.12;
  P.head.rotation.x=-head*.5+lean*.3;
  if(P.weapon)P.weapon.rotation.x=wr;
 },
 wraithVis(z,dt){
  const P=z.P,time=this.t,st=z.st;
  let k=1;
  if(st==='wake')k=clamp(z.stT/z.wkT,0,1);
  if(z.life>0&&z.life<2.5)k*=z.life/2.5;
  for(let i=0;i<P.mats.length;i++)P.mats[i].opacity=P.opac[i]*k*(z.hitT>0?1.6:1);
  const bob=Math.sin(time*2.2+z.seed*9)*.18;
  P.body.position.y=1.3+bob;P.body.rotation.z=Math.sin(time*1.4+z.seed*5)*.08;
  const swoop=st==='swoop';P.body.rotation.x=swoop?-1.0:.15;
  P.armL.rotation.x=swoop?-2.2:-.5+Math.sin(time*3)*.2;P.armR.rotation.x=swoop?-2.2:-.5-Math.sin(time*3)*.2;
  for(let i=0;i<P.tail.length;i++){P.tail[i].position.x=Math.sin(time*3-i*.8)*.14*(i+1)*.55;P.tail[i].position.z=Math.cos(time*2.4-i*.7)*.1*(i+1)*.4+(swoop?.3*i:0)}
  if(Math.random()<dt*10&&Math.hypot(z.x-this.camera.position.x,z.z-this.camera.position.z)<60)this.fx.puff(z.x+(Math.random()-.5)*.8,z.y+1+Math.random(),z.z+(Math.random()-.5)*.8,(Math.random()-.5)*.4,.2,(Math.random()-.5)*.4,'#7ff0ff',.7,.3,.9,.3*k,0,.4);
 },
 dragonVis(z,dt){
  const P=z.P,time=this.t,st=z.st,N=DYN_SEG;
  P.root.position.y=z.y+2.7;
  const amp=st==='swoop'?.5:1,bend=z.yawRate||0;
  for(let i=0;i<N;i++){
   const s=P.seg[i],f=i/N;
   s.position.set(Math.sin(time*2.3-i*.55)*(1.1+i*.1)*amp+bend*i*i*.05,Math.cos(time*1.7-i*.45)*.9+(st==='swoop'?-i*.12:0),i*1.55+.5);
   s.rotation.y=Math.cos(time*2.3-i*.55)*.25-bend*i*.08;
  }
  const last=P.seg[N-1];P.tuft.position.set(last.position.x,last.position.y,last.position.z+1.9);
  P.head.position.x=Math.sin(time*2.3+.6)*.5;P.head.rotation.y=Math.sin(time*1.3)*.1;P.head.rotation.x=st==='swoop'?.5:st==='breath'?-.3:0;
  const u=st==='breath'?clamp(z.stT/1.2,0,1):0;
  P.jaw.rotation.x=st==='breath'?.2+u*.7:st==='roar'?.9:.1+Math.sin(time*2)*.05;
  P.glow.material.opacity=st==='breath'&&z.stT<1.6?(z.stT<1.2?u*.55:.7):0;P.glow.scale.setScalar(1.4+u*1.6);
  P.skin.emissiveIntensity=z.hitT>0?1.1:.4+(st==='breath'?u*.5:0);
  P.pearl.position.y=-.8+Math.sin(time*3)*.12;
  if(Math.random()<dt*14&&Math.hypot(z.x-this.camera.position.x,z.z-this.camera.position.z)<200){const a=Math.random()*N|0;this.fx.puff(z.x+Math.sin(z.yaw)*(a*2.1)+Math.random()*2,z.y+1.5,z.z+Math.cos(z.yaw)*(a*2.1)+Math.random()*2,(Math.random()-.5),-.5,(Math.random()-.5),Math.random()<.5?'#2fe08a':'#ffd23d',1.2,.8,1,.5,-.1,.4)}
  if(st==='roar'&&z.stT<1&&Math.random()<dt*20)this.fx.puff(z.x+(Math.random()-.5)*8,z.y,z.z+(Math.random()-.5)*8,0,2,0,'#ffd23d',1.2,1,1,.5,-.3,.5);
 }
};
