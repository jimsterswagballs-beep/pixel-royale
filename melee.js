// v63: the melee remake. Every melee weapon now plays a real swing:
//   click      windup, then a strike that sweeps an arc in front of you, then recovery. Clicking again in time chains a 3-hit combo.
//   hold click pull back and charge, release for a heavy strike (more damage, a wider arc, bigger knockback, and it punches through guards).
//   aim        raise your guard (any melee weapon). A guard raised just before a hit PARRIES it: no damage, and the attacker is staggered.
//   extras     a small lunge forward on every strike, a backstab bonus from behind, a cleave on groups, and a whiff penalty when you miss.
import {WEAPONS,clamp} from './data.js';

// per-weapon feel: wu = windup (s), arc = swing width per combo step (radians), mul = damage per step, rng = reach per step, kb = knockback per step
const BASE={wu:.11,arc:[2.1,2.1,1.2],mul:[1,1.05,1.45],rng:[1,1,1.12],kb:[1,1,1.6],lunge:3};
const STY={
 'Pickaxe':{wu:.1},
 'Frying Pan':{wu:.16,arc:[1.7,1.7,1],mul:[1,1,1.6],kb:[1,1,2]},
 'Fish Slapper':{wu:.07,arc:[2.4,2.4,1.4],mul:[1,1,1.3]},
 'Trident':{wu:.22,arc:[3,3,1.5],mul:[1,1,1.5],rng:[1,1,1.2],lunge:4},
 'Cutlass':{wu:.07,arc:[1.8,1.8,.7],mul:[1,1,1.5],rng:[1,1,1.3],lunge:4.5},
 'Swordfish Rapier':{wu:.06,arc:[.7,.7,.5],mul:[1,1,1.9],rng:[1,1,1.35],lunge:6.5},
 'Crab Claws':{wu:.06,arc:[1.9,1.9,1.1],mul:[1,1,1.8]},
 'Fishing Rod':{wu:.12,arc:[.9,.9,.6],mul:[1,1,1.3],rng:[1,1,1.15]},
 'Starfall Katana':{wu:.08,arc:[2.2,2.2,1.5],mul:[1,1.05,1.4],rng:[1,1,1.2],lunge:4.5},
 'Anchor Hammer':{wu:.3,arc:[1.5,1.5,1.4],mul:[1,1,1.5],kb:[1,1,1.8],lunge:2}
};
const sty=wd=>{const o=STY[wd.n]||{};return {wu:o.wu||BASE.wu,arc:o.arc||BASE.arc,mul:o.mul||BASE.mul,rng:o.rng||BASE.rng,kb:o.kb||BASE.kb,lunge:o.lunge!==undefined?o.lunge:BASE.lunge,guard:o.guard||wd.block||.5}};
export const meleeStyle=sty;
const CHARGE=.42,MAXCH=1.7,COMBO_WIN=.9,PARRY_WIN=.24;

export const meleeMethods={
 // ---- per-frame state machine for the weapon in hand (called from tickWeapon for melee weapons)
 meleeUpdate(e,wd,c,dt){
  const S=sty(wd),v=e.local?this.view:null,rk=(e.auraT>0?1.5:1);
  if(e.mcT>0)e.mcT-=dt;
  // guard: aim raises it for every melee weapon; the first moments of a raised guard are a parry window
  const canGuard=!e.sprinting&&!e.sliding&&e.equipT<=.1&&!(e.mel&&e.mel.ph!=='rec');
  e.blocking=!!(c.aim&&canGuard);e.guardT=e.blocking?(e.guardT||0)+dt:0;e.guardK=S.guard;
  let m=e.mel;
  if(m&&m.ph==='rec'){if(e.fireCd<=0){e.mel=m=null}}
  if(!m){
   const want=c.firePressed||(wd.auto&&c.fire);
   if(want&&e.fireCd<=0&&e.equipT<=0&&!e.blocking&&!e.sprinting){
    const step=e.mcT>0?((e.mstep||0)+1)%3:0;
    e.mel=m={ph:'wind',t:0,step,heavy:false}}
  }
  if(m&&m.ph==='wind'){
   m.t+=dt*rk;
   if(m.t>=S.wu){
    if(c.fire&&!e.bot){m.ph='charge';m.t=0}else this.meleeStrike(e,wd,m.step,false,S)}}
  else if(m&&m.ph==='charge'){
   m.t+=dt;
   if(!c.fire||m.t>=MAXCH||e.blocking)this.meleeStrike(e,wd,m.step,m.t>=CHARGE,S,true)}
  // the first-person pose reads these
  if(v){const ph=e.mel?e.mel.ph:'';v.mw=ph==='wind'?clamp(e.mel.t/S.wu,0,1)*.8:ph==='charge'?.8+clamp(e.mel.t/CHARGE,0,1)*.2:0;v.mHeavyReady=ph==='charge'&&e.mel.t>=CHARGE;v.mStepWind=e.mel?e.mel.step:0;v.mCharging=ph==='charge';v.mGuard=e.blocking?1:0}
 },
 // ---- the strike moment: sends it to the host, plays the swing, starts the recovery
 meleeStrike(e,wd,step,heavy,S,fromCharge){
  const m=e.mel;if(!m)return;
  m.ph='rec';m.t=0;m.step=fromCharge?(heavy?3:step):step;m.heavy=heavy;
  const rk=e.auraT>0?1.5:1,cycle=1/(wd.rps*rk);
  e.fireCd=Math.max(.12,(cycle-S.wu))*(heavy?1.7:1);
  e.mstep=heavy?2:step;e.mcT=(heavy?0:COMBO_WIN)+e.fireCd;e.shootT=.2;this.revealEnt(e);
  if(e.local){const v=this.view;v.mSwing={step:heavy?3:step,heavy,t:0,dur:heavy?.2:.13,hit:false};v.kick=heavy?.9:.5;v.recoilKick=heavy?1.8:1;this.audio.play('melee')}
  // lunge: players move themselves (the host just steps its own bots)
  if(e.local||e.bot){const f=S.lunge*(heavy?1.4:1),fx=-Math.sin(e.yaw),fz=-Math.cos(e.yaw);if(e.grounded!==false&&e.vel){e.vel.x+=fx*f;e.vel.z+=fz*f}}
  if(this.role==='client'&&e.local){this.net.toHost({t:'melee',w:e.wi,y:e.yaw,p:e.pitch,o:[e.pos.x,this.eyeOf(e),e.pos.z],s:step,h:heavy?1:0});return}
  this.hostMelee(e,wd,e.yaw,e.pitch,e.pos.x,this.eyeOf(e),e.pos.z,e.wi,step,heavy);
  if(!m.hitAny&&!heavy)e.fireCd+=.14;   // whiff penalty
 },
 // ---- the host side: one sweep across the arc, every target at most once
 hostMeleeArc(e,wd,yaw,x,y,z_,wi,step,heavy,S){
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),si=heavy?2:clamp(step|0,0,2);
  const arc=S.arc[si]*(heavy?1.35:1),reach=wd.range*S.rng[si]*(heavy?1.15:1),cosHalf=Math.cos(Math.min(3.1,arc/2));
  let dmgK=heavy?2:S.mul[si];if(wd.combo&&si===2&&!heavy)dmgK=wd.combo;
  const kbK=S.kb[si]*(heavy?1.8:1);
  const o=this;let hits=0,hitAny=false;
  const cand=[];
  for(const t of this.list){if(t===e||!t.alive||t.drop==='bus'||this.isAlly(e,t))continue;
   const dx=t.pos.x-x,dz=t.pos.z-z_,d=Math.hypot(dx,dz);if(d>reach+.5)continue;
   if(d>.7&&(dx*fx+dz*fz)/d<cosHalf)continue;if(Math.abs(t.pos.y+.9-y)>2)continue;cand.push({t,d,dx,dz})}
  cand.sort((a,b)=>a.d-b.d);
  for(const cd of cand){const t=cd.t;
   let amt=wd.dmg*dmgK*this.dmgMulOf(e)*(hits>0?.7:1);
   // a hit from behind: the target's facing points away from us
   const tf=-Math.sin(t.yaw||0)*cd.dx+-Math.cos(t.yaw||0)*cd.dz;let back=false;if(tf>.55*cd.d&&cd.d>.5){amt*=1.25;back=true}
   this._mh=heavy?2:1;this._mw=e;
   this.damage(t,amt,e,wi,false,[t.pos.x,t.pos.y+1.2,t.pos.z]);
   this._mh=0;
   hits++;hitAny=true;
   if(wd.duel&&hits===1&&!heavy||wd.duel&&hits===1)this.duelStart(e,t,wi);
   const l=cd.d||1;
   this.emit({k:'st',i:t.id,s:'kb',vx:(wd.kb<0?-1:1)*(cd.dx/l*.5+fx*.5)*Math.abs(wd.kb)*kbK*(wd.kb<0?-1:1),vy:heavy?3.2:2,vz:(wd.kb<0?-1:1)*(cd.dz/l*.5+fz*.5)*Math.abs(wd.kb)*kbK*(wd.kb<0?-1:1)},t.id);
   if(back&&!e.bot)this.emit({k:'ftn',m:'Backstab!'},e.id);
   this.emit({k:'vfx',t:'meleehit',x:t.pos.x,y:t.pos.y+1.2,z:t.pos.z,h:heavy?1:0})}
  if(this.zombies)for(const z of [...this.zombies.values()]){const dx=z.x-x,dz=z.z-z_,d=Math.hypot(dx,dz);if(d>reach+.7)continue;if(d>.7&&(dx*fx+dz*fz)/d<cosHalf)continue;if(Math.abs(z.y+.9-y)>2.2)continue;
   hitAny=true;hits++;this.zombieDamage(z,wd.dmg*dmgK*this.dmgMulOf(e)*(hits>3?.7:1),e,wi,false);this.emit({k:'vfx',t:'meleehit',x:z.x,y:z.y+1.2,z:z.z,h:heavy?1:0})}
  if(wd.stun){for(const t of this.list){if(t===e||!t.alive||t.drop==='bus'||this.isAlly(e,t))continue;if(Math.hypot(t.pos.x-x,t.pos.z-z_)>wd.stun*(heavy?1.4:1)||Math.abs(t.pos.y+.9-y)>2.5)continue;this.emit({k:'st',i:t.id,s:'slow',t:heavy?3.5:2.5,f:.35},t.id)}this.emit({k:'vfx',t:'gong',x:x,y:y-1.2,z:z_,r:wd.stun})}
  if(!hitAny&&wd.n==='Pickaxe'&&!e.bot)this.harvestSwing(e,wd,yaw,0,x,y,z_);
  if(e.mel)e.mel.hitAny=hitAny;
  this.emit({k:'snd',n:heavy?'hit':'melee',p:[x,y,z_]});
  return hitAny},
 // ---- guard and parry, called from damage(): returns the amount that gets through (0 on a parry)
 meleeGuard(t,by,amount){
  if(!t.blocking||!by||by===t||!by.pos||!t.inv)return amount;
  const bs=t.inv[t.cur];const bd=bs&&bs.k==='w'?WEAPONS[bs.w]:null;if(!bd||!bd.melee)return amount;
  const ax=by.pos.x-t.pos.x,az=by.pos.z-t.pos.z,al=Math.hypot(ax,az)||1;
  if((ax*-Math.sin(t.yaw)+az*-Math.cos(t.yaw))/al<=.3)return amount;      // only blocks what comes from the front
  const mh=this._mh||0,S=sty(bd);
  if(!mh&&!bd.block)return amount;                                       // ordinary guards only stop melee; the Wok also soaks bullets
  const p=[t.pos.x,t.pos.y+1.2,t.pos.z];
  if(mh&&(t.guardT||0)<PARRY_WIN&&mh<2){                                  // a parry: no damage, the attacker reels
   this.emit({k:'snd',n:'hit',p});this.emit({k:'vfx',t:'parry',x:p[0],y:p[1],z:p[2]});
   if(by.alive){this.emit({k:'st',i:by.id,s:'slow',t:.9,f:.15},by.id);by.fireCd=Math.max(by.fireCd||0,.9);by.mel=null}
   if(!t.bot)this.emit({k:'ftn',m:'Parried!'},t.id);return 0}
  this.emit({k:'snd',n:'hit',p});
  const k=mh===2?S.guard*.4:S.guard;return amount*(1-k)},
 // ---- remote players' strikes arrive here (netsync 'melee')
 meleeFromNet(e,wd,m){const S=sty(wd);e.shootT=.2;this.revealHost(e);e.mel=e.mel||{ph:'rec',t:0};e.fireCd=Math.max(e.fireCd||0,.05);this.hostMelee(e,wd,m.y,m.p,e.pos.x,e.pos.y+1.5,e.pos.z,m.w,m.s|0,!!m.h)}
,
 // ---- first-person pose: adds to the held weapon's transform (called from updateViewmodel)
 meleePose(g,dt){
  const v=this.view,P={
   0:{s:{ry:.9,rz:.7,rx:-.3,px:-.22,py:.05,pz:.08},e:{ry:-1.0,rz:-.6,rx:.2,px:.2,py:-.05,pz:-.15}},
   1:{s:{ry:-.9,rz:-.7,rx:-.3,px:.22,py:.05,pz:.08},e:{ry:1.0,rz:.6,rx:.2,px:-.2,py:-.05,pz:-.15}},
   2:{s:{rx:-1.1,ry:0,rz:0,px:0,py:.22,pz:.12},e:{rx:.9,ry:0,rz:0,px:0,py:-.18,pz:-.28}},
   3:{s:{rx:-1.5,ry:0,rz:.15,px:0,py:.3,pz:.2},e:{rx:1.25,ry:0,rz:0,px:0,py:-.25,pz:-.4}}},
  K=['rx','ry','rz','px','py','pz'];
  const add=(p,k)=>{g.rotation.x+=(p.rx||0)*k;g.rotation.y+=(p.ry||0)*k;g.rotation.z+=(p.rz||0)*k;g.position.x+=(p.px||0)*k;g.position.y+=(p.py||0)*k;g.position.z+=(p.pz||0)*k};
  const lerpP=(a,b,t)=>{const o={};for(const k of K)o[k]=(a[k]||0)+((b[k]||0)-(a[k]||0))*t;return o};
  const sw=v.mSwing;
  v.mgK=(v.mgK||0)+((v.mGuard?1:0)-(v.mgK||0))*(1-Math.exp(-14*dt));
  if(sw){sw.t+=dt;const pp=P[sw.step]||P[0];
   if(sw.t<sw.dur){const k=1-Math.pow(1-sw.t/sw.dur,3);add(lerpP(pp.s,pp.e,k),1)}
   else{const r=(sw.t-sw.dur)/(sw.heavy?.4:.26);if(r>=1)v.mSwing=null;else{const sm=r*r*(3-2*r);add(pp.e,1-sm)}}
   v.mwS=0}
  else{
   v.mwS=(v.mwS||0)+((v.mw||0)-(v.mwS||0))*(1-Math.exp(-22*dt));
   if(v.mwS>.01){const pp=v.mCharging?P[3]:(P[v.mStepWind]||P[0]);add(pp.s,v.mwS);
    if(v.mHeavyReady){g.position.x+=Math.sin(performance.now()*.08)*.006;g.position.y+=Math.cos(performance.now()*.07)*.004}}}
  if(v.mgK>.01)add({rx:-.2,ry:.55,rz:-.8,px:-.05,py:.07,pz:-.12},v.mgK*(sw?0:1))
 }
};
