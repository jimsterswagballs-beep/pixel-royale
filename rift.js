// Season 3 (v58): Rift Shifts. Every named place on the map is a zone, Modern or Dynasty. The plan comes from the match seed and the match
// clock only, so the host, the clients and the bots all see the same eras without sending anything.
//   - a shift is announced RIFT.warn s ahead (banner, bell tolls, a crack across the sky and a screen ripple),
//   - each changing zone then swaps over inside RIFT.swap s: Dynasty props (a pagoda, lanterns, bamboo, a gate) grow out of the ground,
//   - inside a Dynasty zone the air turns to warm ink-wash mist, guns age (reload x RIFT.reloadMul) and healing mist mends RIFT.regen hp/s.
// v68: the Dynasty buildings are solid (riftzone.js): a walkable Pagoda with Imperial Chests, walls, gates, pillars. Their solids exist while a zone is Dynasty (past the
// halfway point of its swap). Everyone inside a changing zone is swept out by the rift, and anyone still caught inside a new wall is moved to the nearest free spot.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './world.js';
import {RIFT,RIFT_SIEGE} from './season2.js';
import {WEAPONS} from './data.js';
import {mulberry32} from './data.js';
import {buildZoneGen,buildZone,chestId} from './riftzone.js';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const ZONES=W.POIS;

// ---------- the plan: which zones are Dynasty in each epoch, and when inside a swap window each zone changes
// (v59) the mode can change the timing: Dynasty Siege uses RIFT_SIEGE on top of RIFT. The plan carries its own settings (`cfg`).
export const riftCfg=gm=>gm==='siege'?Object.assign({},RIFT,RIFT_SIEGE):RIFT;
export function riftPlan(seed,gm){
 const C=riftCfg(gm),r=mulberry32((seed|0)+3030),n=ZONES.length,ep=[new Array(n).fill(0)];
 for(let k=1;k<=C.epochs;k++){
  const cur=ep[k-1].map(v=>r()<C.flip?1-v:v);let d=cur.reduce((a,b)=>a+b,0);
  while(d<C.minD){const i=Math.floor(r()*n);if(!cur[i]){cur[i]=1;d++}}
  while(d>C.maxD){const i=Math.floor(r()*n);if(cur[i]){cur[i]=0;d--}}
  ep.push(cur)}
 const off=ZONES.map(()=>r());
 // v64: each shift starts at one zone and spreads outward, so the change travels across the island as a wave (ofs[j][i] is 0 at the
 // start zone and 1 at the farthest one). Drawn after everything above, so which zones flip is the same as before for a given seed.
 const ofs=[null];
 for(let k=1;k<=C.epochs;k++){
  const o=ZONES[Math.floor(r()*n)],d=ZONES.map(z=>Math.hypot(z.x-o.x,z.z-o.z)),mx=Math.max(1,...d);
  ofs.push(d.map(v=>v/mx))}
 return{ep,off,ofs,cfg:C}}
export const shiftTime=(j,C=RIFT)=>C.first+(j-1)*C.every;                      // when shift j (1-based) begins
export const shiftIndex=(t,C=RIFT)=>t<C.first?0:Math.min(C.epochs,Math.floor((t-C.first)/C.every)+1);   // the last shift that has begun
// 0 (Modern) .. 1 (Dynasty) for zone i at match time t, easing across the swap window
export function eraU(plan,i,t){
 const C=plan.cfg||RIFT,j=shiftIndex(t,C);if(!j)return 0;
 const a=plan.ep[j-1][i],b=plan.ep[j][i];if(a===b)return b;
 const o=plan.ofs&&plan.ofs[j]?plan.ofs[j][i]:plan.off[i];
 return a+(b-a)*smooth((t-shiftTime(j,C)-o*C.swap*.55)/(C.swap*.45))}
// the zone a point is inside (the nearest centre within reach), or -1
export function zoneAt(x,z){let best=-1,bd=1e9;for(let i=0;i<ZONES.length;i++){const p=ZONES[i],d=Math.hypot(x-p.x,z-p.z);if(d<p.r*RIFT.reach&&d<bd){bd=d;best=i}}return best}

const TAG_CSS_ID='riftTag';
export const riftMethods={
 // match start
 riftReset(){
  this.riftLeave();
  this.riftPlanV=riftPlan(this.seed,this.gm);this.riftU=new Array(ZONES.length).fill(0);this.riftWarned=0;this.riftK=0;this.riftTagT=0;this.riftLay=new Map();this.riftSolids=new Map();this.riftChestsDone=new Set();this.riftGen=null;this.riftPushT=0;this.riftZones=[];this.riftLastIn=-2;
  // the zones are laid out in the background a few milliseconds a frame, the ones that change in the first shift first
  const ep1=this.riftPlanV.ep[1];this.riftQueue=ZONES.map((z,i)=>i).sort((x,y)=>ep1[y]-ep1[x]);
 },
 // build zone layouts for a few milliseconds
 riftWork(ms){
  const t0=performance.now();
  while(performance.now()-t0<ms){
   if(!this.riftGen){
    let i;while(this.riftQueue&&this.riftQueue.length){const c=this.riftQueue.shift();if(!this.riftLay.has(c)){i=c;break}}
    if(i===undefined)return;
    this.riftGen={i,it:buildZoneGen(i,this.seed)}}
   try{const r=this.riftGen.it.next();if(r.done){this.riftLay.set(this.riftGen.i,r.value);this.riftGen=null}}
   catch(e){console.error('rift zone',e);this.riftLay.set(this.riftGen.i,{group:new THREE.Group(),cols:[],chests:[]});this.riftGen=null}}},
 // the zone's layout right now (finished in one go if it is still being built in the background)
 riftNeed(i){
  let L=this.riftLay.get(i);if(L)return L;
  try{
   if(this.riftGen&&this.riftGen.i===i){const it=this.riftGen.it;let r;do{r=it.next()}while(!r.done);this.riftGen=null;L=r.value}
   else L=buildZone(i,this.seed)}
  catch(e){console.error('rift zone',e);L={group:new THREE.Group(),cols:[],chests:[]};this.riftGen=null}
  this.riftLay.set(i,L);return L},
 // a zone turns Dynasty: its buildings become solid and its Imperial Chests appear
 riftEnable(i){
  const L=this.riftNeed(i),arr=[];
  for(const c of L.cols)arr.push(W.addSolid({x0:c.x0,x1:c.x1,z0:c.z0,z1:c.z1,y0:c.y0,y1:c.y1,rift:true}));
  this.riftSolids.set(i,arr);
  L.chests.forEach((c,k)=>{const id=chestId(i,k);if(this.riftChestsDone.has(id)||this.loot.has(id))return;this.addLootObj({id,x:c.x,y:c.y,z:c.z,chest:1,imp:1,tier:k?2:1,q:2})});
  if(this.role!=='client')this.riftUnstick(i)},
 // a zone goes back to today: the buildings and any unopened chest vanish, and loot left floating in the air drops to the ground
 riftDisable(i){
  const arr=this.riftSolids.get(i);if(arr)for(const b of arr)W.removeSolid(b);this.riftSolids.delete(i);
  const L=this.riftLay.get(i);if(L)L.chests.forEach((c,k)=>{const id=chestId(i,k);if(this.loot.has(id))this.removeLoot(id)});
  const p=ZONES[i],R=p.r*RIFT.reach+14;
  for(const l of this.loot.values()){if(l.chest||l.ammobox||Math.hypot(l.x-p.x,l.z-p.z)>R)continue;
   const g=W.groundAt(l.x,l.z,l.y+.3,.3,.6);if(l.y-g>.5){l.y=g+.1;if(l.mesh)l.mesh.position.y=l.y}}},
 // move someone (or a car) that a new wall appeared around to the nearest free spot
 riftUnstick(i){
  const p=ZONES[i],R=p.r*RIFT.reach+10,free=(x,y,z)=>!W.blocked(x,y,z,.45,1.8,.65);
  for(const e of this.list){
   if(!e.alive||e.drop||e.car>=0||Math.hypot(e.pos.x-p.x,e.pos.z-p.z)>R||free(e.pos.x,e.pos.y,e.pos.z))continue;
   let f=null;for(let rad=1;rad<=14&&!f;rad++)for(let a=0;a<12;a++){const x=e.pos.x+Math.cos(a*.5236)*rad,z=e.pos.z+Math.sin(a*.5236)*rad,y=W.groundAt(x,z,e.pos.y+.7,.45,.65);if(free(x,y,z)){f=[x,y,z];break}}
   if(f)this.riftWarp(e,f[0],f[1],f[2])}
  if(this.cars)for(const c of this.cars.values()){
   if(Math.hypot(c.x-p.x,c.z-p.z)>R||!W.blocked(c.x,c.y,c.z,1.5,1.5,.65))continue;
   let f=null;for(let rad=2;rad<=24&&!f;rad+=2)for(let a=0;a<12;a++){const x=c.x+Math.cos(a*.5236)*rad,z=c.z+Math.sin(a*.5236)*rad,y=W.H(x,z);if(!W.blocked(x,y,z,1.5,1.5,.65)){f=[x,y,z];break}}
   if(f){c.x=f[0];c.y=f[1];c.z=f[2];c.tx=c.x;c.ty=c.y;c.tz=c.z;c.v=0}}},
 riftWarp(e,x,y,z){
  this.emit({k:'st',i:e.id,s:'warp',x,y,z},e.id);
  if(!e.local&&!e.bot){e.pos.set(x,y,z);if(e.vel)e.vel.set(0,0,0)}},   // a remote player: the host's copy follows at once
 // the host sweeps everyone out of a zone while it changes (every 0.35 s: a launch away from the centre)
 riftPush(dt,t,plan,C){
  if(!RIFT.push)return;
  this.riftPushT-=dt;if(this.riftPushT>0)return;this.riftPushT=.35;
  const j=shiftIndex(t,C);if(j<1)return;
  for(let i=0;i<ZONES.length;i++){
   const a=plan.ep[j-1][i],b=plan.ep[j][i];if(a===b)continue;
   if(!b&&!RIFT.pushBack)continue;
   const o=plan.ofs&&plan.ofs[j]?plan.ofs[j][i]:plan.off[i],t0=shiftTime(j,C)+o*C.swap*.55;
   if(t<t0-.3||t>t0+C.swap*.45+.2)continue;
   const p=ZONES[i],R=p.r*RIFT.reach+4;
   for(const e of this.list){
    if(!e.alive||e.drop||e.car>=0||e.carAnim)continue;
    const dx=e.pos.x-p.x,dz=e.pos.z-p.z,d=Math.hypot(dx,dz);if(d>=R)continue;
    const ux=d>.5?dx/d:Math.cos(e.id*2.4),uz=d>.5?dz/d:Math.sin(e.id*2.4);
    this.emit({k:'st',i:e.id,s:'launch',vx:ux*RIFT.pushV,vy:RIFT.pushUp,vz:uz*RIFT.pushV},e.id)}}},
 // leaving the match: take the props, the tag and the screen effects away
 riftLeave(){
  if(this.riftSolids){for(const arr of this.riftSolids.values())for(const b of arr)W.removeSolid(b);this.riftSolids.clear()}
  if(this.riftLay){for(const L of this.riftLay.values()){const g=L.group;if(g.parent)g.parent.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}this.riftLay.clear()}
  this.riftGen=null;this.riftQueue=[];
  this.riftPlanV=null;this.riftZones=[];this.riftK=0;
  const t=document.getElementById(TAG_CSS_ID);if(t)t.style.display='none';
  const f=document.getElementById('riftFx');if(f)f.className='';
 },
 // is this player inside a Dynasty zone right now (past the halfway point of the swap)?
 riftDynastyAt(pos){
  if(!this.riftPlanV||!pos)return false;
  const i=zoneAt(pos.x,pos.z);return i>=0&&this.riftU[i]>.5},
 // guns age in a Dynasty zone: reloads take longer (used by combat.js for the player and the bots)
 riftReloadMul(e){
  const s=e&&e.inv&&e.inv[e.cur];if(s&&s.k==='w'&&WEAPONS[s.w]&&WEAPONS[s.w].dyn)return 1;   // v59: Dynasty weapons are at home here
  return this.riftDynastyAt(e&&e.pos)?RIFT.reloadMul:1},
 // the warning before a shift: banner, bell tolls, the crack in the sky and the screen ripple
 riftWarn(j){
  const plan=this.riftPlanV,names=[],ch=[];
  for(let i=0;i<ZONES.length;i++)if(plan.ep[j-1][i]!==plan.ep[j][i]){names.push(ZONES[i].n);ch.push(i)}
  const msg='RIFT SHIFT: '+(names.slice(0,2).join(', '))+(names.length>2?' and '+(names.length-2)+' more':'')+' are changing era';
  this.hud.announce(msg,'#7ff0ff');
  // v64: a shift every 30 s must not flash the screen all the time, so the crack and glow only show when a changing place is near
  const cam=this.camera.position;let near=false;
  for(const i of ch){const p=ZONES[i];if(Math.hypot(cam.x-p.x,cam.z-p.z)<p.r*RIFT.reach+240){near=true;break}}
  const au=this.audio;if(au){au.play('bell');if(near){setTimeout(()=>{try{au.play('bell')}catch(e){}},900)}}
  if(!near)return;
  let f=document.getElementById('riftFx');
  if(!f){f=document.createElement('div');f.id='riftFx';f.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="38,0 44,9 36,17 47,27 40,37 52,46 45,56" /></svg>';document.body.appendChild(f)}
  f.className='';void f.offsetWidth;f.className='warn';
  const C=plan.cfg||RIFT;
  setTimeout(()=>{if(f&&this.riftPlanV)f.className='swap'},C.warn*1000);
  setTimeout(()=>{if(f)f.className=''},C.warn*1000+3200);
 },
 updateRift(dt){
  const plan=this.riftPlanV;if(!plan||!this.running)return;
  const t=this.t,cam=this.camera.position,fog=this.scene.fog,n=ZONES.length,C=plan.cfg||RIFT;
  this.riftWork(5);if(this.role!=='client')this.riftPush(dt,t,plan,C);
  // 1) the warning, once per shift
  const nextJ=shiftIndex(t,C)+1;
  if(nextJ<=C.epochs&&t>=shiftTime(nextJ,C)-C.warn&&this.riftWarned<nextJ){this.riftWarned=nextJ;this.riftWarn(nextJ)}
  // 2) every zone's era, and its props
  const zones=[];
  for(let i=0;i<n;i++){
   const u=eraU(plan,i,t),prev=this.riftU[i];this.riftU[i]=u;
   const p=ZONES[i];let L=this.riftLay.get(i);
   if(u>.001&&!L)L=this.riftNeed(i);
   const g=L&&L.group;if(g&&u>.001&&!g.parent)this.scene.add(g);
   // v68: the buildings are solid, and the chests are there, while the zone is Dynasty (past halfway)
   if(u>=.5&&!this.riftSolids.has(i))this.riftEnable(i);else if(u<.5&&this.riftSolids.has(i))this.riftDisable(i);
   if(g){const near=Math.hypot(cam.x-p.x,cam.z-p.z)<520;g.visible=u>.001&&near;
    const su=smooth(u),x=u-1,up=u>=prev,h=up?1+2.70158*x*x*x+1.70158*x*x:su,sx=.5+.5*su;   // easeOutBack going up
    g.scale.set(sx,Math.max(.001,h),sx)}
   if((prev<.5)!==(u<.5)&&prev!==u&&Math.hypot(cam.x-p.x,cam.z-p.z)<340){ // the moment the era turns over: rings, a rising column and a burst of ink and sparks
    const toD=u>.5,c=new THREE.Vector3(p.x,W.H(p.x,p.z)+.3,p.z),c1=toD?'#ffd23d':'#7ff0ff',c2=toD?'#e0322a':'#c58bff';
    this.fx.ring(c,p.r*.5,'#ffffff',.7);this.fx.ring(c,p.r*.95,c1,1.2);this.fx.ring(c,p.r*1.35,c2,1.7);
    this.fx.burst(p.x,c.y+2,p.z,34,11,c2,1.3,2);
    for(let q=0;q<12;q++)this.fx.puff(p.x+(Math.random()-.5)*5,c.y+q*1.8,p.z+(Math.random()-.5)*5,(Math.random()-.5)*.6,2.2+Math.random()*1.8,(Math.random()-.5)*.6,toD?(q%2?'#2a2a32':'#ffd23d'):(q%2?'#bff8ff':'#c58bff'),1.6+Math.random(),2.2,1.5,.5,0,.5);
    for(let q=0;q<8;q++){const a=q/8*6.283,x=p.x+Math.cos(a)*p.r*.8,z=p.z+Math.sin(a)*p.r*.8;this.fx.burst(x,W.H(x,z)+1,z,7,6,c1,.9,1.5)}}
   if(u>.02)zones.push({x:p.x,z:p.z,R:p.r*RIFT.reach,u})}
  this.riftZones=zones;
  // 3) the air inside a Dynasty zone: warm ink-wash mist and a golden light
  let k=0;
  if(this.state!=='bus'){const gy=W.H(cam.x,cam.z);const i=zoneAt(cam.x,cam.z);if(i>=0)k=this.riftU[i]*clamp(1-(cam.y-gy-18)/50,0,1)}
  this.riftK+=(k-this.riftK)*Math.min(1,dt*1.6);
  const f=this.riftK<.004?0:this.riftK;
  if(f>0){
   fog.color.lerp(new THREE.Color('#a9b3a2'),clamp(f*.8,0,.8));
   fog.far=Math.max(80,fog.far*(1-.3*f));fog.near=Math.min(fog.near,fog.far*.15);this.fogFar=fog.far;
   const u=this.sky.material.uniforms,s=f*.55;
   u.uTop.value.lerp(new THREE.Vector3(.34,.44,.52),s);u.uMid.value.lerp(new THREE.Vector3(.62,.6,.54),s);u.uHz.value.lerp(new THREE.Vector3(.86,.74,.58),s);
   this.sun.color.lerp(new THREE.Color('#ffd9a0'),f*.6);
   if(Math.random()<dt*14*f){const a=Math.random()*6.283,d=4+Math.random()*28,x=cam.x+Math.cos(a)*d,z=cam.z+Math.sin(a)*d;
    this.fx.puff(x,W.H(x,z)+.4+Math.random()*1.5,z,(Math.random()-.5)*.6,.05+Math.random()*.2,(Math.random()-.5)*.6,Math.random()<.6?'#c9d3c2':'#e8d9b0',3.4,2.4,.5,.2*Math.min(1,f*1.4),0,.4)}}
  // 4) healing mist (host only: hit points come from the host)
  if(this.role!=='client'){
   for(const e of this.list){if(!e.alive||e.knocked||e.hp>=e.maxHp)continue;
    const i=zoneAt(e.pos.x,e.pos.z);if(i>=0&&this.riftU[i]>.5)e.hp=Math.min(e.maxHp,e.hp+RIFT.regen*dt)}}
  // 5) the tag: countdown to the next shift, or what the era you are standing in does
  this.riftTagT-=dt;if(this.riftTagT>0)return;this.riftTagT=.25;
  let tag=document.getElementById(TAG_CSS_ID);if(!tag){tag=document.createElement('div');tag.id=TAG_CSS_ID;document.body.appendChild(tag)}
  const me=this.me,inD=me&&me.alive&&this.riftDynastyAt(me.pos);
  let txt;
  if(nextJ>C.epochs)txt=inD?'Dynasty':'';
  else{const left=Math.max(0,shiftTime(nextJ,C)-t);const swapping=shiftIndex(t,C)>0&&t-shiftTime(shiftIndex(t,C),C)<C.swap;
   txt=swapping?'Rift shifting...':'Rift Shift in '+Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0')}
  {const nj=shiftIndex(t,C)+1,lf=nj<=C.epochs?shiftTime(nj,C)-t:99;tag.className=(inD?'dyn':'')+(lf>0&&lf<=C.warn?' soon':'')}
  tag.textContent=(inD?'Dynasty era: guns age, mist heals. ':'')+(this.gm==='siege'?'SIEGE wave '+(this.dynWaveN||0)+'. ':'')+txt;
  tag.style.display=this.running&&txt?'block':'none';
 }
};
