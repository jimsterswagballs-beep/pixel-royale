// v61: Dynasty kitchen and festival weapons. Everything here runs on the host (damage, timers); clients only get
// the usual hit/status events plus a few cosmetic 'vfx' events (steam, fire, gong) and the 'ftn' toast for fortune cookies.
import {clamp} from './data.js';

const STEAM={r:3.2,life:4.5,tick:.5,dpsK:.3,slowT:.8,slowF:.35};   // Hot Dumpling puddle: dps = dumpling damage x dpsK
const POP={every:.16,jitter:.12,spread:1.6,rad:1.6,kb:3};            // Firecracker Belt: seconds between pops, random extra gap, wander (m), pop radius
const BURN={tick:.5,dpsK:2.5};                                       // Chili Oil: burn damage per second = weapon damage x dpsK

export const dynWeaponMethods={
 // ---- Hot Dumpling Launcher: the burst leaves a steam puddle that scalds and slows
 steamStart(p){
  const zs=this.steamZ||(this.steamZ=[]);if(zs.length>10)zs.shift();
  zs.push({x:p.x,y:p.y,z:p.z,r:STEAM.r,t:STEAM.life,acc:0,owner:p.owner,wi:p.wi,dps:p.dmg*STEAM.dpsK});
 },
 // ---- Firecracker Belt: a string that pops many times over a couple of seconds
 crackerStart(p){
  const cs=this.crackers||(this.crackers=[]);if(cs.length>8)cs.shift();
  cs.push({x:p.x,y:p.y+.3,z:p.z,n:p.pops||10,t:0,owner:p.owner,wi:p.wi,dmg:p.dmg,r:p.splash||3});
 },
 crackerPop(c){
  const x=c.x+(Math.random()-.5)*POP.spread*2,z=c.z+(Math.random()-.5)*POP.spread*2,y=c.y;
  const owner=this.ents.get(c.owner);
  this.emit({k:'ex',x,y,z,r:POP.rad,c:'#ff5a2a'});
  if(this.zombieHurtAt)this.zombieHurtAt(x,z,POP.rad+.5,c.dmg,owner,c.wi);
  for(const t of this.list){
   if(!t.alive||t.drop==='bus'||this.isAlly(owner,t))continue;
   const dx=t.pos.x-x,dy=t.pos.y+.9-y,dz=t.pos.z-z,d=Math.hypot(dx,dy,dz),rr=POP.rad+.5;if(d>rr)continue;
   const f=clamp(1-d/rr*.5,.5,1);let dmg=c.dmg*f;if(t.id===c.owner)dmg*=.45;
   this.damage(t,dmg,owner,c.wi,false,[t.pos.x,t.pos.y+1,t.pos.z]);
   const l=d||1;this.emit({k:'st',i:t.id,s:'kb',vx:dx/l*POP.kb,vy:2,vz:dz/l*POP.kb},t.id);
  }
 },
 // ---- Fortune Cookie Launcher: a random fortune on every hit
 cookieFortune(p,t,owner){
  const r=Math.random();let m;
  if(r<.35){this.damage(t,p.dmg*.5,owner,p.wi,false,[p.x,p.y,p.z]);m='Fortune: a powerful strike!'}
  else if(r<.6){if(owner&&owner.alive)this.healEnt(owner,0,25);m='Fortune: a shield of luck (+25)'}
  else if(r<.8){if(owner&&owner.alive)this.healEnt(owner,20,0);m='Fortune: long life (+20 HP)'}
  else{this.emit({k:'st',i:t.id,s:'dance',t:1.5},t.id);m='"You will lose this fight."'}
  if(owner&&!owner.bot)this.emit({k:'ftn',m},owner.id);
 },
 // ---- per-frame host update: steam puddles, firecracker chains, burning
 updateDynWeapons(dt){
  if(this.role==='client')return;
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
  const cs=this.crackers;
  if(cs&&cs.length)for(let i=cs.length-1;i>=0;i--){
   const c=cs[i];c.t-=dt;
   if(c.t<=0){this.crackerPop(c);c.n--;c.t=POP.every+Math.random()*POP.jitter}
   if(c.n<=0)cs.splice(i,1)}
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
