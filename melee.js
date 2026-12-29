// v63: the melee remake. Every melee weapon now plays a real swing:
//   click      windup, then a strike that sweeps an arc in front of you, then recovery. Clicking again in time chains a 3-hit combo.
//   hold click pull back and charge, release for a heavy strike (more damage, a wider arc, bigger knockback, and it punches through guards).
//   aim        raise your guard (any melee weapon). A guard raised just before a hit PARRIES it: no damage, and the attacker is staggered.
//   extras     a small lunge forward on every strike, a backstab bonus from behind, a cleave on groups, and a whiff penalty when you miss.
import {WEAPONS,clamp} from './data.js';

// v104: every weapon has its own strikes (meleemoves.js)
import * as THREE from 'three';
import * as W from './world.js';
import {movesOf,ANIM,animAt} from './meleemoves.js';
const sty=wd=>{const M=movesOf(wd.n);return M.g||(M.g=Object.assign(M,{guard:wd.block||.5}))};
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
    if(!(e.mcT>0))e.mRush=0;e.mel=m={ph:'wind',t:0,step,heavy:false,hv:e.bot&&Math.random()<.16}}
  if(v&&S.tip&&(this.mTips||(this.mTips={}))[wd.n]!==this.seed&&e.equipT<=0&&!e.drop){this.mTips[wd.n]=this.seed;this.hud.toast(wd.n+': '+S.tip,S.c)}
  }
  if(m&&m.ph==='wind'){
   m.t+=dt*rk;
   if(m.t>=S.s[m.step].wu*(1-.5*Math.min(1,S.rush*(e.mRush||0)))){
    if(m.hv||c.fire&&!e.bot){m.ph='charge';m.t=0}else this.meleeStrike(e,wd,m.step,false,S)}}
  else if(m&&m.ph==='charge'){
   m.t+=dt;
   if(!m.hv&&!c.fire||m.t>=MAXCH||e.blocking||m.hv&&m.t>CHARGE+.06)this.meleeStrike(e,wd,m.step,m.t>=CHARGE,S,true)}
  // the first-person pose reads these
  if(v){const ph=e.mel?e.mel.ph:'';v.mw=ph==='wind'?clamp(e.mel.t/S.s[e.mel.step].wu,0,1)*.8:ph==='charge'?.8+clamp(e.mel.t/CHARGE,0,1)*.2:0;v.mHeavyReady=ph==='charge'&&e.mel.t>=CHARGE;v.mStepWind=e.mel?e.mel.step:0;v.mCharging=ph==='charge';v.mGuard=e.blocking?1:0}
 },
 // ---- the strike moment: sends it to the host, plays the swing, starts the recovery
 meleeStrike(e,wd,step,heavy,S,fromCharge){
  const m=e.mel;if(!m)return;
  m.ph='rec';m.t=0;m.step=fromCharge?(heavy?3:step):step;m.heavy=heavy;
  const V=heavy?S.h:S.s[step],A=ANIM[V.a],rk=e.auraT>0?1.5:1,cycle=1/(wd.rps*rk);
  e.fireCd=Math.max(.12,(cycle-V.wu))*V.cy*(1-Math.min(.42,S.rush*(e.mRush||0)));if(V.multi)e.fireCd=Math.max(e.fireCd,A.d+.12);
  e.mstep=heavy?2:step;e.mcT=(heavy?0:COMBO_WIN)+e.fireCd;e.shootT=.2;this.revealEnt(e);
  if(e.local){const v=this.view;v.mSwing={a:V.a,heavy,t:0};this.meleeArc(e,V,S.c,true);v.kick=heavy?.9:.5;v.recoilKick=heavy?1.8:1;this.audio.play('melee')}
  // lunge: players move themselves (the host just steps its own bots)
  if(e.local||e.bot){const f=V.lu,fx=-Math.sin(e.yaw),fz=-Math.cos(e.yaw);if(e.grounded!==false&&e.vel){e.vel.x+=fx*f;e.vel.z+=fz*f}}
  if(this.role==='client'&&e.local){this.net.toHost({t:'melee',w:e.wi,y:e.yaw,p:e.pitch,o:[e.pos.x,this.eyeOf(e),e.pos.z],s:step,h:heavy?1:0});return}
  this.hostMelee(e,wd,e.yaw,e.pitch,e.pos.x,this.eyeOf(e),e.pos.z,e.wi,step,heavy);
  e.mRush=m.hitAny?Math.min(6,(e.mRush||0)+1):0;if(!m.hitAny&&!heavy)e.fireCd+=.14;   // whiff penalty
 },
 // ---- the host side: one sweep across the arc, every target at most once
 hostMeleeArc(e,wd,yaw,x,y,z_,wi,step,heavy,S,again){
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),si=heavy?2:clamp(step|0,0,2);
  const V=heavy?S.h:S.s[si],arc=V.arc,reach=wd.range*V.rng,cosHalf=arc>6?-2:Math.cos(Math.min(3.1,arc/2));
  let dmgK=again?V.multi[2]:V.mul;if(wd.combo&&si===2&&!heavy)dmgK=wd.combo;
  const kbK=V.kb;
  if(!again){this.emit({k:'mv',i:e.id,s:si,h:heavy?1:0,w:wi});
   // strikes made of several hits: the rest follow from wherever the attacker is by then
   if(V.multi)for(let i=1;i<=V.multi[0];i++)(this.mLater||(this.mLater=[])).push({at:this.t+i*V.multi[1],f:()=>{if(e.alive&&!e.knocked&&!e.duel&&e.wi===wi)this.hostMeleeArc(e,wd,e.yaw,e.pos.x,this.eyeOf(e),e.pos.z,wi,step,heavy,S,i)}})}
  const o=this;let hits=0,hitAny=false;
  const cand=[];
  for(const t of this.list){if(t===e||!t.alive||t.drop==='bus'||this.isAlly(e,t))continue;
   const dx=t.pos.x-x,dz=t.pos.z-z_,d=Math.hypot(dx,dz);if(d>reach+.5)continue;
   if(d>.7&&(dx*fx+dz*fz)/d<cosHalf)continue;if(Math.abs(t.pos.y+.9-y)>2)continue;cand.push({t,d,dx,dz})}
  cand.sort((a,b)=>a.d-b.d);
  for(const cd of cand){const t=cd.t;
   let amt=wd.dmg*dmgK*this.dmgMulOf(e)*(hits>0&&V.fx!=='pierce'?.7:1);
   let say='';
   if(V.fx==='tip'&&cd.d>reach*.66){amt*=1.35;say='Tip hit!'}
   if(V.fx==='crack'&&t.sh+(t.ts||0)>0){amt*=1.5;say='Shield cracked!'}
   if(e.ripT>this.t){e.ripT=0;amt*=1.6;say='Riposte!'}
   // a hit from behind: the target's facing points away from us
   const tf=-Math.sin(t.yaw||0)*cd.dx+-Math.cos(t.yaw||0)*cd.dz;let back=false;if(tf>.55*cd.d&&cd.d>.5){amt*=1.25;back=true}
   this._mh=heavy?2:1;this._mw=e;
   this.damage(t,amt,e,wi,false,[t.pos.x,t.pos.y+1.2,t.pos.z]);
   this._mh=0;
   hits++;hitAny=true;
   if(wd.duel&&hits===1&&!heavy||wd.duel&&hits===1)this.duelStart(e,t,wi);
   const l=cd.d||1;
   this.emit({k:'st',i:t.id,s:'kb',vx:(wd.kb<0?-1:1)*(cd.dx/l*.5+fx*.5)*Math.abs(wd.kb)*kbK*(wd.kb<0?-1:1),vy:V.fx==='launch'?10:V.fx==='hold'?0:heavy?3.2:2,vz:(wd.kb<0?-1:1)*(cd.dz/l*.5+fz*.5)*Math.abs(wd.kb)*kbK*(wd.kb<0?-1:1)},t.id);
   if(V.fx==='daze')this.emit({k:'st',i:t.id,s:'slow',t:.9,f:.25},t.id);
   else if(V.fx==='hold')this.emit({k:'st',i:t.id,s:'slow',t:.8,f:.08},t.id);
   if((back||say)&&!e.bot)this.emit({k:'ftn',m:back?'Backstab!':say},e.id);
   this.emit({k:'vfx',t:'meleehit',x:t.pos.x,y:t.pos.y+1.2,z:t.pos.z,h:heavy?1:0})}
  if(this.kr&&this.krMelee(x,y,z_,fx,fz,reach,wd.dmg*dmgK*this.dmgMulOf(e),e,wi)){hitAny=true;hits++}
  if(this.zombies)for(const z of [...this.zombies.values()]){const dx=z.x-x,dz=z.z-z_,d=Math.hypot(dx,dz);if(d>reach+.7)continue;if(d>.7&&(dx*fx+dz*fz)/d<cosHalf)continue;if(Math.abs(z.y+.9-y)>2.2)continue;
   hitAny=true;hits++;this.zombieDamage(z,wd.dmg*dmgK*this.dmgMulOf(e)*(hits>3?.7:1),e,wi,false);this.emit({k:'vfx',t:'meleehit',x:z.x,y:z.y+1.2,z:z.z,h:heavy?1:0})}
  if(wd.stun&&ANIM[V.a].k==='g'){for(const t of this.list){if(t===e||!t.alive||t.drop==='bus'||this.isAlly(e,t))continue;if(Math.hypot(t.pos.x-x,t.pos.z-z_)>wd.stun*(heavy?1.4:1)||Math.abs(t.pos.y+.9-y)>2.5)continue;this.emit({k:'st',i:t.id,s:'slow',t:heavy?3.5:2.5,f:.35},t.id)}this.emit({k:'vfx',t:'gong',x:x,y:y-1.2,z:z_,r:wd.stun})}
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
   if(bd.n==='Cutlass')t.ripT=this.t+1.6;
   if(!t.bot)this.emit({k:'ftn',m:'Parried!'},t.id);return 0}
  this.emit({k:'snd',n:'hit',p});
  const k=mh===2?S.guard*.4:S.guard;return amount*(1-k)},
 // ---- remote players' strikes arrive here (netsync 'melee')
 meleeFromNet(e,wd,m){const S=sty(wd);e.shootT=.2;this.revealHost(e);e.mel=e.mel||{ph:'rec',t:0};e.fireCd=Math.max(e.fireCd||0,.05);this.hostMelee(e,wd,m.y,m.p,e.pos.x,e.pos.y+1.5,e.pos.z,m.w,m.s|0,!!m.h)}
,
 // ---- on every machine: somebody strikes. Others see the weapon move in their hand (heldWeapon in squish.js) and the light it leaves
 meleeSeen(ev){const e=this.ents.get(ev.i),w=WEAPONS[ev.w/10|0];if(!e||!w)return;const S=sty(w),V=ev.h?S.h:S.s[ev.s]||S.s[0];e.mAnim={a:V.a,t:0};if(!e.local)this.meleeArc(e,V,S.c,false)},
 meleeArc(e,V,c,own){
  const A=ANIM[V.a],L=this.mArcs||(this.mArcs=[]);if(L.length>24)return;const me=this.me&&this.me.pos;if(!own&&me&&Math.hypot(e.pos.x-me.x,e.pos.z-me.z)>70)return;const n=A.rep||1;
  for(let i=0;i<n;i++)L.push({e,k:A.k,c,t:-i*A.d/n,d:A.k==='o'?.42:A.k==='t'?.16:.2,r:Math.min(own?2.2:2.6,2.1*V.rng),own,i,arc:V.arc,yaw:e.yaw,pitch:own?e.pitch||0:0})},
 // the lights and the later hits
 meleeTick(dt){
  const Q=this.mLater;if(Q&&Q.length){for(let i=Q.length-1;i>=0;i--)if(this.t>=Q[i].at||Q[i].at>this.t+3){const f=Q[i].f,ok=this.t>=Q[i].at;Q.splice(i,1);if(ok&&!this.over)f()}}
  const L=this.mArcs;if(!L)return;for(let i=L.length-1;i>=0;i--){const a=L[i];a.t+=dt;if(a.t<0)continue;
   if(!a.m){a.m=arcMesh(a);a.m.renderOrder=5;this.scene.add(a.m)}
   const u=a.t/a.d;if(u>=1||!a.e.alive){this.scene.remove(a.m);a.m.material.dispose();L.splice(i,1);continue}
   const P=a.e.local?a.e.pos:a.e.rpos||a.e.pos;a.m.position.set(P.x,P.y+(a.own?1.32:1.05),P.z);a.m.material.uniforms.k.value=u;
   if(a.k==='g'&&!a.g&&u>.35){a.g=1;const x=P.x-Math.sin(a.yaw)*1.9,z=P.z-Math.cos(a.yaw)*1.9,y=W.H(x,z)+.12;this.fx.ring(new THREE.Vector3(x,y,z),2.6,a.c,.3);for(let q=0;q<9;q++){const g=q/9*6.283;this.fx.puff(x,y+.2,z,Math.cos(g)*3,.8,Math.sin(g)*3,'#d8ccb0',.5,.45,1.6,.6,0,2)}}}},
 // ---- first-person pose: adds to the held weapon's transform (called from updateViewmodel)
 meleePose(g,dt){
  const v=this.view,add=(p,k)=>{g.rotation.x+=(p.rx||0)*k;g.rotation.y+=(p.ry||0)*k;g.rotation.z+=(p.rz||0)*k;g.position.x+=(p.px||0)*k;g.position.y+=(p.py||0)*k;g.position.z+=(p.pz||0)*k};
  const sw=v.mSwing,cur=this.me.inv[this.me.cur],S=cur&&cur.k==='w'?sty(WEAPONS[cur.w]):null;
  v.mgK=(v.mgK||0)+((v.mGuard?1:0)-(v.mgK||0))*(1-Math.exp(-14*dt));
  if(sw){sw.t+=dt;const q=animAt(sw.a,sw.t);if(!q)v.mSwing=null;else add(q,1);v.mwS=0}
  else if(S){
   v.mwS=(v.mwS||0)+((v.mw||0)-(v.mwS||0))*(1-Math.exp(-22*dt));
   if(v.mwS>.01){const V=v.mCharging?S.h:S.s[v.mStepWind||0]||S.s[0];add(ANIM[V.a].s,v.mwS);
    if(v.mHeavyReady){g.position.x+=Math.sin(performance.now()*.08)*.006;g.position.y+=Math.cos(performance.now()*.07)*.004}}}
  if(v.mgK>.01)add({rx:-.2,ry:.55,rz:-.8,px:-.05,py:.07,pz:-.12},v.mgK*(sw?0:1))
 }
};
// ---- the light a strike leaves: a crescent for cuts, a needle for thrusts, a full ring for spins, a line for the rod
const gA=new THREE.RingGeometry(.52,1,40,1,-1,2),gO=new THREE.RingGeometry(.6,1,56,1,0,6.2832),gT=new THREE.PlaneGeometry(1,1,1,1);
for(const[g,a0,w]of[[gA,-1,2],[gO,0,6.2832]]){const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getY(i)),n=g===gO?(i%57)/56:(Math.atan2(p.getY(i),p.getX(i))-a0)/w;u.setXY(i,n,g===gO?(r-.6)/.4:(r-.52)/.48)}}
gT.rotateX(-Math.PI/2);gT.translate(0,0,-.5);
const mk=(c,t)=>new THREE.ShaderMaterial({uniforms:{k:{value:0},c:{value:new THREE.Color(c)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:t?'uniform float k;uniform vec3 c;varying vec2 v;void main(){float w=1.-abs(v.x-.5)*2.;float a=pow(w,2.)*smoothstep(0.,.25,v.y)*smoothstep(k*1.5+.05,k*1.5-.35,v.y)*(1.-k);gl_FragColor=vec4(mix(c,vec3(1.),pow(w,6.)),a*.9);}'
 :'uniform float k;uniform vec3 c;varying vec2 v;void main(){float h=k*1.9,x=h-v.x;float tail=smoothstep(.8,0.,x)*step(0.,x);float thin=max(0.,sin(clamp(v.x,0.,1.)*3.1416));float e=smoothstep(1.-thin*.95,1.,v.y);float a=tail*e*(1.-k*.6);gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.75,1.,v.y)*.8),a*.75);}'});
function arcMesh(a){const t=a.k==='t'||a.k==='x'||a.k==='c',m=new THREE.Mesh(t?gT:a.k==='o'?gO:gA,mk(a.c,t)),g=new THREE.Group();void g;m.rotation.order='YXZ';const j=(a.i%2?-1:1);
 if(t){const l=a.r*(a.k==='c'?2.6:1.5);m.scale.set(a.k==='c'?.12:a.k==='x'?.7:.32,1,l);m.rotation.set(a.pitch+(a.i?(Math.random()-.5)*.2:0),a.yaw+(a.i?(Math.random()-.5)*.3:0),0)}
 else{ // the ring lies in the XY plane with its middle on +x: lay it down in front, then tilt it
  const roll={h:.06,H:-.06,d:-.62,D:.62,v:-1.45,g:-1.5,o:0}[a.k]||0,flip=a.k==='H'||a.k==='D'||j<0&&a.k==='d';m.scale.set(a.r,flip?a.r:-a.r,a.r);
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(a.pitch,a.yaw,roll*(j<0?-1:1),'YXZ')),f=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,-1),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,1,0)));m.quaternion.copy(q).multiply(f)}
 return m}
