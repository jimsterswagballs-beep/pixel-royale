import * as THREE from 'three';
import {WEAPONS,CHARS,clamp,lerp} from './data.js';
import {wstat} from './shared.js';
import {KNOCK_BIT} from './knock.js';
const r2=v=>Math.round(v*100)/100;
export const netMethods={
 netTick(dt){
  const a=this.accum;
  if(this.role==='client'){
   {const h=!!this.me.holdI;if(h!==a.holdSent){a.holdSent=h;this.net.toHost({t:'hold',on:h})}}
   a.net+=dt;if(a.net>=1/20){a.net=0;const m=this.me;this.net.toHost({t:'p',x:r2(m.pos.x),y:r2(m.pos.y),z:r2(m.pos.z),yw:r2(m.yaw),pt:r2(m.pitch),f:this.packFlags(m),w:m.wi,vx:r2(m.vel.x),vz:r2(m.vel.z)})}
   if(this.me.car>=0&&this.me.seat===0){a.carNet=(a.carNet||0)+dt;if(a.carNet>=1/20){a.carNet=0;this.net.toHost({t:'carin',...this.carLocalInput()})}}
   return}
  // host
  if(this.net.peers&&this.net.peers.size>0){
   // v128: a big drawing goes alone, because one message has a size limit and everything in it would be lost
   if(this.outEvents.some(q=>q.k==='cw'&&(q.a==='art'||q.a==='go'))){const L=this.outEvents;this.outEvents=[];for(const q of L)this.net.broadcast({t:'ev',e:[q]})}
   a.snap+=dt;if(a.snap>=1/16){a.snap=0;const s=this.storm;
    const es=[];for(const e of this.list)es.push([e.id,r2(e.pos.x),r2(e.pos.y),r2(e.pos.z),r2(e.yaw),r2(e.pitch),this.packFlags(e),e.wi,Math.round(e.hp),Math.round(e.sh),Math.round(e.ts),e.alive?1:0,e.kills,e.bot?1:0,r2(e.vel.x),r2(e.vel.z),Math.round((e.kT||0)*10),Math.round((e.reviveT||0)*10),e.reviver===undefined?-1:e.reviver]);
    this.net.broadcast({t:'s',tm:r2(this.t),bt:r2(this.bus.t),e:es,st:[s.phase,s.state,r2(s.cx),r2(s.cz),r2(s.r),r2(s.tcx),r2(s.tcz),r2(s.tr),r2(s.t),s.dmg||0],fl:this.floodSnap(),dr:this.drSnap(),cw:this.cw?this.cwSnap():undefined,bz:this.bz?this.bzSnap():undefined,ev:this.outEvents.length?this.outEvents:undefined,sp:this.supplyT,cs:[...this.cards.values()].map(c=>[c.id,c.owner,r2(c.x),r2(c.y),r2(c.z),c.carrier,Math.round(c.t)]),vs:[...this.vans.values()].map(v=>[v.id,v.state,Math.round(v.t*10),Math.round(v.cdT),v.user]),cr:this.carSnap()});this.outEvents=[]}
   else if(this.outEvents.length>40){this.net.broadcast({t:'ev',e:this.outEvents});this.outEvents=[]}
  }else this.outEvents=[];
 },
 onNetMessage(from,m){
  if(this.role==='client'){
   if(m.t==='s'){this.applySnapshot(m);if(m.ev)for(const ev of m.ev)this.handleEvent(ev)}
   else if(m.t==='zs'){if(this.zombies)this.applyZombieSnap(m)}
   else if(m.t==='ev'){for(const ev of m.e)this.handleEvent(ev)}
   return}
  // host
  if(!m||typeof m!=='object')return;
  const e=this.list.find(x=>x.peer===from);if(e&&m.t==='ghost'){if(!e.alive&&this.dr&&!(e.ghT>this.t)&&Number.isFinite(m.x)&&Number.isFinite(m.z)){e.ghT=this.t+11;this.drGhost(m.x,m.z)}return}if(!e||!e.alive&&m.t!=='p')return;if(e.knocked&&m.t!=='p'&&m.t!=='hold'&&!(this.cw&&m.t==='cw')&&!(this.bz&&m.t==='bz'))return;
  m=this.acGate(from,e,m);if(!m)return;   // v67: anti-cheat (anticheat.js)
  switch(m.t){
   case'cw':this.cwMsg(e,m);break;case'bz':if(this.bz)this.bzMsg(e,m);break;case'ping':if(this.dr)this.drPing(e.id,m.x,m.y,m.z);if(!this.dr||this.teamMode)this.pingHost(e,m.k,m.x,m.y,m.z);break;case'order':this.orderHost(e,m.k);break;case'kit':this.kitSet(e,m.k);break;case'card':this.rgPick(e,m.k);break;case'chv':this.ch2Vote(e,m.k);break;case'lost':this.mdLost(e);break;case'met':if(this.dr)this.meetSafe(e,m.ty);break;case'hide':if(this.dr)this.dmHide(e,m.id);break;case'shake':if(this.dr)this.drNoise(e.pos.x,e.pos.z,26,e.id);break;
   case'hold':e.holdI=!!m.on;break;
   case'car':this.carReq(e,m.k,m.id);break;
   case'carin':{const c=this.carOf(e);if(c&&e.seat===0)c.inp={th:+m.th||0,st:+m.st||0,br:m.br?1:0};break}
   case'p':{if(!e.alive)return;if(e.car>=0||e.carAnim)break;e.tgt.x=m.x;e.tgt.y=m.y;e.tgt.z=m.z;e.tgt.yaw=m.yw;e.tgt.pitch=m.pt;e.vel.x=m.vx||0;e.vel.z=m.vz||0;this.unpackFlags(e,m.f);if(this.t<(e.noCloakUntil||0)){e.cloakT=0;e.flags&=~4096}e.wi=m.w;if(e.drop==='bus'&&!(m.f&64)){e.drop=m.f&16?'free':'glide'}break}
   case'emo':{if(m.on)this.startEmote(e,m.id);else this.stopEmote(e);break}
   case'fire':{if(m.w<0||!m.d||m.d.length>60)return;this.revealHost(e);const wd=wstat(Math.floor(m.w/10),m.w%10);if(!wd)return;
    const dx=m.o[0]-e.pos.x,dz=m.o[2]-e.pos.z;let o=m.o;if(dx*dx+dz*dz>25||Math.abs(m.o[1]-e.pos.y)>5)o=[e.pos.x,e.pos.y+1.65,e.pos.z];
    if(this.t-(e.lastFireT||0)<.4/Math.max(1,wd.rps*1.6))return;const gap=this.t-(e.lastFireT||-9);e.lastFireT=this.t;e.shootT=.12;if(wd.charge)e.chgK=clamp(Number.isFinite(m.k)?m.k:0,0,Math.min(1,gap/wd.charge+.12));
    this.hostFire(e,o,m.d.slice(0,wd.pellets*3),wd,m.w);break}
   case'melee':{const wd=wstat(Math.floor(m.w/10),m.w%10);if(!wd||!wd.melee)return;this.meleeFromNet(e,wd,m);break}
   case'build':{this.structHostBuild(e,m);break}
   case'pick':{const l=this.loot.get(m.id);if(l)this.hostPick(e,l);break}
   case'drop':{if(m.item&&Math.hypot(m.x-e.pos.x,m.z-e.pos.z)<5)this.spawnLoot(m.item,m.x,m.z,m.y);break}
   case'heal':{e.hp=Math.min(e.maxHp,e.hp+clamp(m.hp||0,0,100)*(e.inf&&e.inf.n>0?.5:1));e.sh=Math.min(100,e.sh+clamp(m.sh||0,0,100));break}
   case'ab':{ // hero abilities are cooldown-checked on the host (15% latency slack) so a modified client cannot spam them
    {const ab=e.cdef.ab[m.i];if(!ab||this.t<(e.abNext[m.i]||0))return;e.abNext[m.i]=this.t+ab.cd*.85}
    this.abilityEffect(e,m.i,e.pos.x,e.pos.y,e.pos.z,m.yaw,m);break}
   case'strike':{if(!e.alive||!Number.isFinite(m.x)||!Number.isFinite(m.z))return;const dx=m.x-e.pos.x,dz=m.z-e.pos.z;if(dx*dx+dz*dz>150*150)return;this.callStrike(e,m.x,m.z);break}
   case'kcmd':if(e.cdef.id==='jameson')this.kidToggleHold(e);break;
   case'slam':this.hostSlam(e,e.pos.x,e.pos.y,e.pos.z);break;
   case'trap':this.placeTrap(e,m.id,m.x,m.y,m.z);break;
   case'throw':this.throwItem(e,m.id,[e.pos.x,e.pos.y+1.6,e.pos.z],m.d);break;
  }
 },
 applySnapshot(m){
  const me=this.me;
  for(const a of m.e){const e=this.ents.get(a[0]);if(!e)continue;
   const wasAlive=e.alive;
   e.knocked=!!(a[6]&KNOCK_BIT);e.kT=(a[16]||0)/10;e.reviveT=(a[17]||0)/10;e.reviver=a[18]===undefined?-1:a[18];
   if(e!==me){if(!wasAlive&&a[11])e.deadT=0;e.alive=!!a[11]}
   if(e===me){e.hp=a[8];e.sh=a[9];e.ts=a[10];e.kills=a[12];if(!a[11]&&e.alive){/* death handled via kill event */}}
   else{e.tgt.x=a[1];e.tgt.y=a[2];e.tgt.z=a[3];e.tgt.yaw=a[4];e.tgt.pitch=a[5];this.unpackFlags(e,a[6]);e.wi=a[7];e.hp=a[8];e.sh=a[9];e.ts=a[10];e.kills=a[12];e.vel.x=a[14]||0;e.vel.z=a[15]||0;e.vel.y=0;
    if(!a[11]&&e.alive){e.alive=false;e.deadT=0}}}
  const s=this.storm,st=m.st;s.phase=st[0];s.state=st[1];s.tcx=st[5];s.tcz=st[6];s.tr=st[7];s.t=st[8];s.dmg=st[9];
  s.cx=lerp(s.cx,st[2],.5);s.cz=lerp(s.cz,st[3],.5);s.r=lerp(s.r,st[4],.5);if(Math.abs(s.r-st[4])>30){s.r=st[4];s.cx=st[2];s.cz=st[3]}
  if(m.fl)this.floodApply(m.fl);if(m.dr)this.drApply(m.dr);if(m.cw&&this.cw)this.cwApply(m.cw);if(m.bz&&this.bz)this.bzApply(m.bz);
  if(m.cr)this.applyCarSnap(m.cr);
  if(m.cs)this.applyFieldSnap(m);
  this.hostT=m.tm;this.supplyT=m.sp;
  // bus sync
  if(Math.abs(this.bus.t-m.bt)>.5)this.bus.t=m.bt;
 },
 updateClientSim(dt){
  // local timers that the host would normally tick for us
  const me=this.me;if(me.alive)this.abilityTick(me,dt);
  this.t=this.t; // client time advances locally
 },
};
