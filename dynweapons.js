// v99: extras for the sea weapons. Everything here runs on the host (damage, timers); clients only get
// the usual hit/status events plus a few cosmetic 'vfx' events (steam, fire, gong).
import {clamp} from './data.js';
import * as W from './world.js';

const STEAM={r:3.2,life:4.5,tick:.5,dpsK:.3,slowT:.8,slowF:.35};   // jellyfish puddle: dps = weapon damage x dpsK
const BURN={tick:.5,dpsK:2.5};                                       // Chili Oil: burn damage per second = weapon damage x dpsK

const VORTEX={r:7.5,life:4,tick:.25,dps:14,pull:9};
export const dynWeaponMethods={
 // ---- Torpedo Launcher: once it touches water it runs just under the surface, half as fast again, and hunts
 torpTick(p,dt){const y=W.FLOOD.y;if(!p.wetT&&p.y<y+.15&&W.H(p.x,p.z)<y-.5){p.wetT=1;p.homing=1;p.grav=0;p.life=5;const k=Math.hypot(p.vx,p.vz)||1;p.vx*=52/k;p.vz*=52/k;p.vy=0;this.emit({k:'vfx',t:'dive',x:p.x,y,z:p.z})}
  if(p.wetT){if(W.H(p.x+p.vx*.05,p.z+p.vz*.05)>y-.35)return;p.y=y-.12;p.vy=0;p.wk=(p.wk||0)-dt;if(p.wk<=0){p.wk=.07;this.emit({k:'vfx',t:'wake',x:p.x,y,z:p.z})}}},
 // ---- Conch Horn: a cone of sound. It goes through crowds, but not through walls
 sonicBlast(sh,x,y,z,d,wd,wi){const fx=d[0],fy=d[1],fz=d[2],R=wd.sonic,yaw=Math.atan2(-fx,-fz);this.emit({k:'sh',i:sh.id,w:Math.floor(wi/10),o:[x,y-.1,z]});this.emit({k:'vfx',t:'sonic',x,y,z,a:yaw,p:Math.asin(clamp(fy,-1,1)),r:R});
  if(this.zombieHurtAt)this.zombieHurtAt(x+fx*R*.45,z+fz*R*.45,R*.4,wd.dmg,sh,wi);this.carBlast(x+fx*4,y,z+fz*4,3,wd.dmg);
  for(const t of this.list){if(t===sh||!t.alive||t.drop==='bus'||this.isAlly(sh,t))continue;const dx=t.pos.x-x,dy=t.pos.y+.9-y,dz=t.pos.z-z,l=Math.hypot(dx,dy,dz)||1;if(l>R||(l>1.4&&(dx*fx+dy*fy+dz*fz)/l<.8)||l>1.5&&!W.losClear(x,y,z,t.pos.x,t.pos.y+1,t.pos.z))continue;
   const k=1-.6*l/R;this.damage(t,wd.dmg*k*this.dmgMulOf(sh),sh,wi,false,[t.pos.x,t.pos.y+1,t.pos.z]);this.emit({k:'st',i:t.id,s:'kb',vx:fx*wd.kb*k,vy:7*k+2,vz:fz*wd.kb*k},t.id)}},
 // ---- Electric Eel: the spark jumps on to two more enemies close to the first
 chainZap(sh,a,wd,wi){let from=a;const hit=new Set([a.id]);for(let n=0;n<2;n++){let best=null,bd=wd.chain;for(const t of this.list){if(t===sh||!t.alive||t.drop||hit.has(t.id)||this.isAlly(sh,t))continue;const d=t.pos.distanceTo(from.pos);if(d<bd){bd=d;best=t}}if(!best)break;hit.add(best.id);this.emit({k:'vfx',t:'zap',x:from.pos.x,y:from.pos.y+1.1,z:from.pos.z,tx:best.pos.x,ty:best.pos.y+1.1,tz:best.pos.z});this.damage(best,wd.dmg*(n?.4:.65),sh,wi,false,[best.pos.x,best.pos.y+1.2,best.pos.z],true);from=best}
  if(Math.random()<.25)this.emit({k:'st',i:a.id,s:'slow',t:.6,f:.5},a.id)},
 // ---- Whirlpool Launcher: where it bursts, a whirlpool turns for four seconds and drags everyone to its middle
 vortexStart(p){const v=this.vorts||(this.vorts=[]);if(v.length>6)v.shift();const y=Math.max(W.H(p.x,p.z),W.H(p.x,p.z)<W.FLOOD.y?W.FLOOD.y:-99);v.push({x:p.x,y,z:p.z,t:VORTEX.life,acc:0,owner:p.owner,wi:p.wi});this.emit({k:'vfx',t:'whirl',x:p.x,y,z:p.z,r:VORTEX.r,d:VORTEX.life})},
 vortexTick(dt){const v=this.vorts;if(!v)return;for(let i=v.length-1;i>=0;i--){const q=v[i];q.t-=dt;q.acc+=dt;if(q.acc>=VORTEX.tick){q.acc=0;const o=this.ents.get(q.owner);if(this.zombieHurtAt)this.zombieHurtAt(q.x,q.z,VORTEX.r*.7,VORTEX.dps*VORTEX.tick,o,q.wi);
   for(const t of this.list){if(!t.alive||t.drop||t.car>=0||this.isAlly(o,t)||t.id===q.owner)continue;const dx=q.x-t.pos.x,dz=q.z-t.pos.z,d=Math.hypot(dx,dz);if(d>VORTEX.r||Math.abs(t.pos.y-q.y)>3.5)continue;const l=d||1,k=VORTEX.pull*(d<1.2?d/1.2:1);
    this.emit({k:'st',i:t.id,s:'kb',vx:dx/l*k-dz/l*4,vy:d<2?.6:0,vz:dz/l*k+dx/l*4},t.id);this.damage(t,VORTEX.dps*VORTEX.tick,o,q.wi,false,[t.pos.x,t.pos.y+1,t.pos.z],true)}}
  if(q.t<=0)v.splice(i,1)}},
 // ---- Jellyfish Launcher: the burst leaves a puddle that stings and slows
 steamStart(p){
  const zs=this.steamZ||(this.steamZ=[]);if(zs.length>10)zs.shift();
  zs.push({x:p.x,y:p.y,z:p.z,r:STEAM.r,t:STEAM.life,acc:0,owner:p.owner,wi:p.wi,dps:p.dmg*STEAM.dpsK});
 },
 // ---- per-frame host update: stinging puddles, burning
 updateDynWeapons(dt){
  if(this.role==='client')return;this.vortexTick(dt);this.armoryHost(dt);
  const zs=this.steamZ;
  if(zs&&zs.length)for(let i=zs.length-1;i>=0;i--){
   const z=zs[i];z.t-=dt;z.acc+=dt;
   if(z.acc>=STEAM.tick){z.acc=0;const owner=this.ents.get(z.owner);
    this.emit({k:'vfx',t:'steam',x:z.x,y:z.y,z:z.z,r:z.r});
    if(this.zombieHurtAt)this.zombieHurtAt(z.x,z.z,z.r,z.dps*STEAM.tick,owner,z.wi);
    for(const t of this.list){
     if(!t.alive||t.drop||this.isAlly(owner,t))continue;
     const dx=t.pos.x-z.x,dz=t.pos.z-z.z;if(dx*dx+dz*dz>z.r*z.r||Math.abs(t.pos.y-z.y)>2.2)continue;
     this.damage(t,z.dps*STEAM.tick*(t.id===z.owner?.45:1),owner,z.wi,false,[t.pos.x,t.pos.y+1,t.pos.z],true);
     this.emit({k:'st',i:t.id,s:'slow',t:STEAM.slowT,f:STEAM.slowF},t.id)}}
   if(z.t<=0)zs.splice(i,1)}
  for(const z of this.zombies.values()){   // v62: zombies burn too
   if(!(z.burnT>0))continue;
   z.burnT-=dt;z.burnAcc=(z.burnAcc||0)+dt;
   if(z.burnAcc>=BURN.tick){z.burnAcc=0;const by=this.ents.get(z.burnBy);this.zombieDamage(z,z.burnDps*BURN.tick,by&&by.alive?by:null,z.burnWi,false);
    this.emit({k:'vfx',t:'fire',x:z.x,y:z.y+1,z:z.z})}}
  for(const t of this.list){
   if(!(t.burnT>0))continue;
   if(!t.alive||t.drop){t.burnT=0;continue}
   t.burnT-=dt;t.burnAcc=(t.burnAcc||0)+dt;
   if(t.burnAcc>=BURN.tick){t.burnAcc=0;const by=this.ents.get(t.burnBy);
    this.damage(t,t.burnDps*BURN.tick,by&&by.alive?by:null,t.burnWi,false,[t.pos.x,t.pos.y+1.1,t.pos.z],true);
    this.emit({k:'vfx',t:'fire',x:t.pos.x,y:t.pos.y+1,z:t.pos.z})}}
 }
};
