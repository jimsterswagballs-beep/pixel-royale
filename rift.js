// v99, Reef Rise. Once a minute the sea claims a few named places: a wave sweeps through, coral, a sunken temple and treasure push up out of the ground
// (riftzone.js builds them), the Drowned Crew guards it (dynasty.js), and a minute later it all sinks again while the next places rise.
// Which places, and when, comes from the match seed alone, so every machine agrees and nothing has to be sent. (Function names still say `rift`: the
// season 3 Rift Shifts worked the same way underneath.)
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './world.js';
import {RIFT,RIFT_SIEGE} from './season2.js';
import {mulberry32} from './data.js';
import {buildZoneGen,buildZone,chestId} from './riftzone.js';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const ZONES=W.POIS;

// ---------- the plan: which places are a reef in each round, and when inside the swap window each one changes
export const riftCfg=gm=>gm==='siege'?Object.assign({},RIFT,RIFT_SIEGE):RIFT;
export function riftPlan(seed,gm){
 const C=riftCfg(gm),r=mulberry32((seed|0)+3030),n=ZONES.length,ep=[new Array(n).fill(0)];
 for(let k=1;k<=C.epochs;k++){   // never the same place twice in a row
  const cur=new Array(n).fill(0),free=[];for(let i=0;i<n;i++)if(!ep[k-1][i])free.push(i);
  let want=C.min+Math.floor(r()*(C.max-C.min+1));while(want-->0&&free.length)cur[free.splice(Math.floor(r()*free.length),1)[0]]=1;
  ep.push(cur)}
 const off=ZONES.map(()=>r()),ofs=[null];
 for(let k=1;k<=C.epochs;k++){   // the change travels across the island as a wave from one side
  const a=r()*6.283,d=ZONES.map(z=>z.x*Math.cos(a)+z.z*Math.sin(a)),lo=Math.min(...d),hi=Math.max(...d);ofs.push(d.map(v=>(v-lo)/(hi-lo||1)))}
 return{ep,off,ofs,cfg:C}}
export const shiftTime=(j,C=RIFT)=>C.first+(j-1)*C.every;                      // when shift j (1-based) begins
export const shiftIndex=(t,C=RIFT)=>t<C.first?0:Math.min(C.epochs,Math.floor((t-C.first)/C.every)+1);   // the last shift that has begun
// 0 (dry land) .. 1 (reef) for place i at match time t, easing across the swap window
export function eraU(plan,i,t){
 const C=plan.cfg||RIFT,j=shiftIndex(t,C);if(!j)return 0;
 const a=plan.ep[j-1][i],b=plan.ep[j][i];if(a===b)return b;
 const o=plan.ofs&&plan.ofs[j]?plan.ofs[j][i]:plan.off[i];
 return a+(b-a)*smooth((t-shiftTime(j,C)-o*C.swap*.55)/(C.swap*.45))}
// the zone a point is inside (the nearest centre within reach), or -1
export function zoneAt(x,z){let best=-1,bd=1e9;for(let i=0;i<ZONES.length;i++){const p=ZONES[i],d=Math.hypot(x-p.x,z-p.z);if(d<p.r*RIFT.reach&&d<bd){bd=d;best=i}}return best}

const TAG_CSS_ID='riftTag';
const REEF_FOG=new THREE.Color('#5fc4cc'),REEF_SUN=new THREE.Color('#c8fff0'),REEF_SKY=[new THREE.Vector3(.08,.42,.62),new THREE.Vector3(.3,.72,.78),new THREE.Vector3(.62,.92,.9)];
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
  if((this.riftF=(this.riftF||0)+1)%7)return;   // v102: one step of this costs a good part of a frame, so it no longer runs on every one
  const t0=performance.now();
  while(performance.now()-t0<ms){
   if(!this.riftGen){
    let i;while(this.riftQueue&&this.riftQueue.length){const c=this.riftQueue.shift();if(!this.riftLay.has(c)){i=c;break}}
    if(i===undefined)return;
    this.riftGen={i,it:buildZoneGen(i,this.seed)}}
   try{const r=this.riftGen.it.next();if(r.done){this.riftLay.set(this.riftGen.i,r.value);this.riftGen=null}}
   catch(e){console.error('reef',e);this.riftLay.set(this.riftGen.i,{group:new THREE.Group(),cols:[],chests:[],vents:[]});this.riftGen=null}}},
 // the zone's layout right now (finished in one go if it is still being built in the background)
 riftNeed(i){
  let L=this.riftLay.get(i);if(L)return L;
  try{
   if(this.riftGen&&this.riftGen.i===i){const it=this.riftGen.it;let r;do{r=it.next()}while(!r.done);this.riftGen=null;L=r.value}
   else L=buildZone(i,this.seed)}
  catch(e){console.error('reef',e);L={group:new THREE.Group(),cols:[],chests:[],vents:[]};this.riftGen=null}
  this.riftLay.set(i,L);return L},
 // a reef has risen: it becomes solid and its treasure appears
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
 // the host: the wave sweeps everyone off a place while its reef comes up, and the bubble vents throw people into the air
 riftPush(dt,t,plan,C){
  this.riftPushT-=dt;if(this.riftPushT>0)return;this.riftPushT=.25;
  const j=shiftIndex(t,C);if(j<1)return;
  for(let i=0;i<ZONES.length;i++){
   const a=plan.ep[j-1][i],b=plan.ep[j][i],p=ZONES[i];
   if(this.riftU[i]>.9){const L=this.riftLay.get(i);if(L)for(const v of L.vents||[])for(const e of this.list){
     if(!e.alive||e.drop||e.car>=0||e.carAnim||t<(e.ventT||0))continue;const dx=e.pos.x-v.x,dz=e.pos.z-v.z;if(dx*dx+dz*dz>1.7||Math.abs(e.pos.y-v.y)>1.2)continue;
     e.ventT=t+1.2;const c=Math.cos(e.yaw||0),sn=Math.sin(e.yaw||0);this.emit({k:'st',i:e.id,s:'launch',vx:-sn*5,vy:C.vent,vz:-c*5},e.id);this.emit({k:'vfx',t:'vent',x:v.x,y:v.y,z:v.z})}}
   if(a===b||!b||!RIFT.push)continue;
   const t0=shiftTime(j,C)+plan.ofs[j][i]*C.swap*.55;if(t<t0-.3||t>t0+C.swap*.45+.2)continue;
   const R=p.r*RIFT.reach+4;
   for(const e of this.list){
    if(!e.alive||e.drop||e.car>=0||e.carAnim||t<(e.waveT||0))continue;
    const dx=e.pos.x-p.x,dz=e.pos.z-p.z,d=Math.hypot(dx,dz);if(d>=R)continue;e.waveT=t+.5;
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
 riftReloadMul(){return 1},
 // the warning: a horn, and the names of the places that are about to rise
 riftWarn(j){
  const plan=this.riftPlanV,names=[],ch=[];
  for(let i=0;i<ZONES.length;i++)if(plan.ep[j][i]){names.push(ZONES[i].n);ch.push(i)}
  this.hud.announce('REEF RISING: '+names.slice(0,2).join(' and ')+(names.length>2?' +'+(names.length-2)+' more':''),'#6affea');
  const cam=this.camera.position,near=ch.some(i=>Math.hypot(cam.x-ZONES[i].x,cam.z-ZONES[i].z)<ZONES[i].r*RIFT.reach+60);
  if(this.audio)this.audio.play('horn',null,near?.9:.45);
  if(!near)return;
  let f=document.getElementById('riftFx');if(!f){f=document.createElement('div');f.id='riftFx';document.body.appendChild(f)}
  f.className='';void f.offsetWidth;f.className='warn';const C=plan.cfg||RIFT;
  setTimeout(()=>{if(f&&this.riftPlanV)f.className='swap'},C.warn*1000);setTimeout(()=>{if(f)f.className=''},C.warn*1000+3200)},
 updateRift(dt){if(this.dr)return;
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
   // v68: the buildings are solid, and the chests are there, while the reef is up (past halfway)
   if(u>=.5&&!this.riftSolids.has(i))this.riftEnable(i);else if(u<.5&&this.riftSolids.has(i))this.riftDisable(i);
   if(g){const dc=Math.hypot(cam.x-p.x,cam.z-p.z),near=dc<520;
    // foam and spray round the edge while it moves
    if(u>.01&&u<.99&&dc<200&&Math.random()<dt*60){const a=Math.random()*6.283,q=p.r*(.3+Math.random()*.8),x=p.x+Math.cos(a)*q,z=p.z+Math.sin(a)*q,h=W.H(x,z);for(let k=0;k<3;k++)this.fx.puff(x,h+.3,z,(Math.random()-.5)*3,3+Math.random()*5,(Math.random()-.5)*3,k%2?'#f2fdff':'#9fe8ff',1.1,1,1.8,.7,.6,1)}
    if(u>.9&&dc<90&&L.vents)for(const v of L.vents)if(Math.random()<dt*9)this.fx.puff(v.x+(Math.random()-.5)*1.3,v.y+.2,v.z+(Math.random()-.5)*1.3,0,2.5+Math.random()*2,0,'#dffcff',1.5,.25,.35,.6,-.2,.5);
    g.visible=u>.001&&near;
    const su=smooth(u),x=u-1,up=u>=prev,h=up?1+2.70158*x*x*x+1.70158*x*x:su,sx=.5+.5*su;   // easeOutBack going up
    g.scale.set(sx,Math.max(.001,h),sx)}
   if((prev<.5)!==(u<.5)&&prev!==u&&Math.hypot(cam.x-p.x,cam.z-p.z)<340){ // the moment the era turns over: rings, a rising column and a burst of ink and sparks
    const up2=u>.5,c=new THREE.Vector3(p.x,W.H(p.x,p.z)+.3,p.z);
    this.fx.ring(c,p.r*.5,'#ffffff',.7);this.fx.ring(c,p.r*.95,'#8ff0ff',1.2);this.fx.ring(c,p.r*1.35,'#2f9fe0',1.7);if(this.audio)this.audio.play(up2?'wave':'splash',c,1.2);
    this.fx.burst(p.x,c.y+2,p.z,46,14,'#dff8ff',1.3,8);
    for(let q=0;q<14;q++)this.fx.puff(p.x+(Math.random()-.5)*7,c.y+q*(up2?1.8:.4),p.z+(Math.random()-.5)*7,(Math.random()-.5)*2,(up2?6:2)+Math.random()*3,(Math.random()-.5)*2,q%2?'#f4feff':'#8fdcff',1.6+Math.random(),2.4,1.8,.6,.8,.8);
    for(let q=0;q<8;q++){const a=q/8*6.283,x=p.x+Math.cos(a)*p.r*.8,z=p.z+Math.sin(a)*p.r*.8;this.fx.burst(x,W.H(x,z)+1,z,9,7,'#bfeeff',.9,8)}}
   if(u>.02)zones.push({x:p.x,z:p.z,R:p.r*RIFT.reach,u})}
  this.riftZones=zones;
  // 3) inside a reef the air turns to clear blue-green water light, with bubbles drifting up
  let k=0;
  if(this.state!=='bus'){const gy=W.H(cam.x,cam.z);const i=zoneAt(cam.x,cam.z);if(i>=0)k=this.riftU[i]*clamp(1-(cam.y-gy-18)/50,0,1)}
  this.riftK+=(k-this.riftK)*Math.min(1,dt*1.6);
  const f=this.riftK<.004?0:this.riftK;
  if(f>0){
   fog.color.lerp(REEF_FOG,clamp(f*.7,0,.7));
   fog.far=Math.max(110,fog.far*(1-.25*f));fog.near=Math.min(fog.near,fog.far*.2);this.fogFar=fog.far;
   const u=this.sky.material.uniforms,s=f*.45;
   u.uTop.value.lerp(REEF_SKY[0],s);u.uMid.value.lerp(REEF_SKY[1],s);u.uHz.value.lerp(REEF_SKY[2],s);
   this.sun.color.lerp(REEF_SUN,f*.45);
   if(Math.random()<dt*18*f){const a=Math.random()*6.283,d=3+Math.random()*22,x=cam.x+Math.cos(a)*d,z=cam.z+Math.sin(a)*d;
    this.fx.puff(x,W.H(x,z)+.2+Math.random()*2,z,(Math.random()-.5)*.4,.8+Math.random()*.9,(Math.random()-.5)*.4,Math.random()<.7?'#e4fdff':'#8af4e0',3.2,.13,.3,.5*Math.min(1,f*1.4),-.05,.5)}}
  // 4) the salt air heals (host only: hit points come from the host)
  if(this.role!=='client'){
   for(const e of this.list){if(!e.alive||e.knocked||e.hp>=e.maxHp)continue;
    const i=zoneAt(e.pos.x,e.pos.z);if(i>=0&&this.riftU[i]>.5)e.hp=Math.min(e.maxHp,e.hp+RIFT.regen*dt)}}
  // 5) the tag: countdown to the next shift, or what the era you are standing in does
  this.riftTagT-=dt;if(this.riftTagT>0)return;this.riftTagT=.25;
  let tag=document.getElementById(TAG_CSS_ID);if(!tag){tag=document.createElement('div');tag.id=TAG_CSS_ID;document.body.appendChild(tag)}
  const me=this.me,inD=me&&me.alive&&this.riftDynastyAt(me.pos);
  let txt;
  if(nextJ>C.epochs)txt=inD?'Reef':'';
  else{const left=Math.max(0,shiftTime(nextJ,C)-t);const swapping=shiftIndex(t,C)>0&&t-shiftTime(shiftIndex(t,C),C)<C.swap;
   txt=swapping?'The reef is rising':'Next reef in '+Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0')}
  {const nj=shiftIndex(t,C)+1,lf=nj<=C.epochs?shiftTime(nj,C)-t:99;tag.className=(inD?'dyn':'')+(lf>0&&lf<=C.warn?' soon':'')}
  tag.textContent=(inD?'In the reef: healing, sea weapons +20%. ':'')+(this.gm==='siege'?'Pirate wave '+(this.dynWaveN||0)+'. ':'')+txt;
  tag.style.display=this.running&&txt?'block':'none';
 }
};
