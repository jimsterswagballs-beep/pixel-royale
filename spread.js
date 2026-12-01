// Fungus spread (v54). During the match the fungus creeps out of every infected place and takes over the places around it.
// It is VISUAL ONLY: a glowing mycelium layer on the ground with mushrooms sprouting at its edge. It never slows or infects anyone.
// What it does bring: spore pods (loot) and spore traps that appear in the newly overgrown ground, once the front has reached them.
//  - every infected place grows outwards from GROWTH.start seconds; an uninfected place becomes a new colony when a front reaches it
//    (colonies then spread on their own, slower), so the fungus can hop from place to place across the island
//  - everything here is worked out from the map and the match time, so every machine sees the same spread
//  - spore traps come from traps.js (it asks growthPlan() for its spots, each with an activation time `at`);
//    spore pods are spawned by the host as loot when their time comes
import * as THREE from 'three';
import * as W from './world.js';
import {mulberry32} from './data.js';
import {GROWTH} from './season2.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let plan=null;
// the radius of a node's fungus at match time t (metres)
export function frontR(n,t){
 if(n.colony){if(t<n.ts)return 0;const u=t-n.ts;return(n.R0+Math.min(GROWTH.max,u*GROWTH.rate)*n.pw)*Math.min(1,u/4)}
 return n.R0+Math.min(GROWTH.max,Math.max(0,t-n.ts)*GROWTH.rate)*n.pw;
}
// the nodes: every infected place, plus every uninfected place the fungus reaches (with the time it gets there)
export function growthPlan(){
 if(plan)return plan;
 const nodes=W.SITES.map(s=>({n:s.n,x:s.x,z:s.z,r:s.r,tier:s.tier,theme:s.theme,pw:s.T.power,R0:s.r*s.T.reach,ts:GROWTH.start,colony:false,T:s.T}));
 const names=new Set(W.SITES.map(s=>s.n));
 const pend=W.POIS.filter(p=>!names.has(p.n));
 for(;;){
  let best=null;
  for(const p of pend){for(const q of nodes){
   const d=Math.hypot(p.x-q.x,p.z-q.z),g=Math.max(0,(d-p.r*.3-q.R0)/q.pw);if(g>GROWTH.max)continue;
   const t=q.ts+g/GROWTH.rate;if(!best||t<best.t)best={t,p,q}}}
  if(!best)break;
  pend.splice(pend.indexOf(best.p),1);
  const p=best.p,q=best.q,pw=.8;
  nodes.push({n:p.n,x:p.x,z:p.z,r:p.r,tier:'colony',theme:q.theme,pw,R0:p.r*.4,ts:best.t,colony:true,T:{power:pw,reach:.4}});
 }
 plan={nodes};return plan;
}
// the time the fungus of node n reaches distance d from its centre
export function reachTime(n,d){return n.ts+Math.max(0,d-n.R0)/(n.pw*GROWTH.rate)}
// the ring of ground a node takes over, as [from,to] metres from its centre
export function growRing(n){const full=n.R0+GROWTH.max*n.pw;return n.colony?[n.R0*.15,Math.min(full,n.r*1.25)*.9]:[n.R0*.95,full*.88]}

const CV=`attribute float aD;attribute float aOK;varying float vD;varying float vOK;varying vec2 vP;
void main(){vD=aD;vOK=aOK;vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const CF=`uniform float uR,uR0,uT;uniform vec3 uG,uGl;varying float vD;varying float vOK;varying vec2 vP;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
 float nz=n(vP*.35)*.6+n(vP*1.1)*.4;
 float edge=uR*(.78+.3*nz);
 float a=1.-smoothstep(edge-6.,edge,vD);
 float vein=smoothstep(.6,.75,n(vP*.18+vec2(uT*.02,0.)))*.8+smoothstep(.7,.78,n(vP*.7))*.3;
 float band=smoothstep(uR0*.4,uR0*1.05,vD);
 a*=(.45+.55*band)*vOK;
 vec3 c=mix(uG*.9,uGl*.75,.1+vein*.5)*(.9+.15*sin(uT*1.6+vD*.2));
 float al=clamp(a*(.5+.2*vein),0.,.62);
 gl_FragColor=vec4(c,clamp(al,0.,.9));
}`;

export const spreadMethods={
 spreadReset(){
  if(this.spreadM){for(const m of this.spreadM){this.dynamic.remove(m);m.geometry.dispose();m.material.dispose()}}
  if(this.spSprout){for(const m of this.spSprout.meshes){this.dynamic.remove(m);m.geometry.dispose();m.material.dispose()}}
  this.spreadM=null;this.spSprout=null;this.spreadList=null;this.spPods=null;this.spAcc=0;
 },
 // ---- everyone: the mycelium layer and the sprouts
 updateSpreadVis(dt){
  if(!this.dynamic||this.state==='bus'&&this.t<1)return;
  if(!this.spreadM)this.buildSpread();
  const t=this.t,list=[];
  for(const m of this.spreadM){const n=m.userData.node,R=frontR(n,t);
   m.material.uniforms.uR.value=R;m.material.uniforms.uT.value=t;m.visible=n.colony?t>n.ts:t>n.ts+1;
   if(m.visible||!n.colony)list.push({x:n.x,z:n.z,R})}
  this.spreadList=list;
  this.spAcc=(this.spAcc||0)+dt;if(this.spAcc>.4){this.spAcc=0;this.updateSprouts()}
 },
 buildSpread(){
  this.spreadM=[];const r=mulberry32((this.seed|0)+777),sprites=[];
  for(const nd of growthPlan().nodes){
   const full=nd.R0+GROWTH.max*nd.pw,Rmax=(nd.colony?Math.min(full,nd.r*1.25):full)+4;
   const NA=56,NR=30,pos=[],aD=[],aOK=[],idx=[];
   for(let j=0;j<=NR;j++)for(let i=0;i<NA;i++){
    const d=Rmax*j/NR,a=i/NA*6.2832,x=nd.x+Math.cos(a)*d,z=nd.z+Math.sin(a)*d,h=W.H(x,z);
    pos.push(x,h+.35,z);aD.push(d);aOK.push(h>1.9&&h<36?1:0)}
   for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){const a=j*NA+i,b=j*NA+(i+1)%NA,c=(j+1)*NA+i,d2=(j+1)*NA+(i+1)%NA;idx.push(a,c,b,b,c,d2)}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('aD',new THREE.Float32BufferAttribute(aD,1));geo.setAttribute('aOK',new THREE.Float32BufferAttribute(aOK,1));geo.setIndex(idx);
   const th=nd.theme,col=new THREE.Color(th.ground).multiplyScalar(.75),gl=new THREE.Color(th.glow[0]);
   const mat=new THREE.ShaderMaterial({uniforms:{uR:{value:nd.R0},uR0:{value:nd.R0},uT:{value:0},uG:{value:new THREE.Vector3(col.r,col.g,col.b)},uGl:{value:new THREE.Vector3(gl.r,gl.g,gl.b)}},vertexShader:CV,fragmentShader:CF,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
   const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=2;m.visible=false;m.userData.node=nd;this.dynamic.add(m);this.spreadM.push(m);
   // mushrooms sprouting where the fungus is taking over
   const n=Math.round(26+60*nd.pw);
   for(let k=0;k<n;k++){const a=r()*6.2832,d=nd.R0*.55+r()*(Rmax-nd.R0*.55-6),x=nd.x+Math.cos(a)*d,z=nd.z+Math.sin(a)*d,h=W.H(x,z);
    if(h<1.9||h>36)continue;sprites.push({x,y:h,z,d,s:1.3+r()*1.6,c:th.caps[k%3],node:nd})}
  }
  const N=sprites.length;
  const stem=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.13,1,6),new THREE.MeshLambertMaterial({color:'#e9dcc0'}),N);
  const cap=new THREE.InstancedMesh(new THREE.SphereGeometry(.5,8,5,0,6.2832,0,1.6),new THREE.MeshLambertMaterial({color:'#ffffff',emissive:'#331a55',emissiveIntensity:.6}),N);
  const c=new THREE.Color();sprites.forEach((p,i)=>{cap.setColorAt(i,c.set(p.c))});
  stem.frustumCulled=cap.frustumCulled=false;this.dynamic.add(stem);this.dynamic.add(cap);
  this.spSprout={list:sprites,stem,cap,meshes:[stem,cap],m4:new THREE.Matrix4(),q:new THREE.Quaternion(),ps:new THREE.Vector3(),sc:new THREE.Vector3()};
  this.updateSprouts();
 },
 updateSprouts(){
  const S=this.spSprout;if(!S)return;const{m4,q,ps,sc}=S,t=this.t;
  S.list.forEach((p,i)=>{
   const R=frontR(p.node,t),k=Math.max(0,Math.min(1,(R-p.d)/5+.02));
   const sz=p.s*k*(k>0?1+.08*Math.sin(t*2+i):0);
   sc.set(sz,sz*1.1+.001,sz);ps.set(p.x,p.y+.55*sz,p.z);m4.compose(ps,q,sc);S.stem.setMatrixAt(i,m4);
   sc.set(sz*1.6,sz*1.1+.001,sz*1.6);ps.set(p.x,p.y+1.1*sz,p.z);m4.compose(ps,q,sc);S.cap.setMatrixAt(i,m4)});
  S.stem.instanceMatrix.needsUpdate=true;S.cap.instanceMatrix.needsUpdate=true;
 },
 // ---- host: spore pods grow in the new ground as the fungus reaches it
 updateSpreadHost(){
  if(this.role==='client'||!this.running||this.over)return;
  if(!this.spPods)this.planPods();
  for(const p of this.spPods){if(p.done||this.t<p.at)continue;p.done=true;
   const id=this.nextLootId++;this.loot.set(id,{id,x:p.x,y:p.y,z:p.z,chest:1,pod:1,q:2,mesh:null});
   this.outEvents.push({k:'lt+',l:{id,x:p.x,y:p.y,z:p.z,chest:1,pod:1,q:2}});
   this.emit({k:'vfx',t:'sporehit',x:p.x,y:p.y+.6,z:p.z,c:'#9bff6a'})}
 },
 planPods(){
  this.spPods=[];const r=mulberry32((this.seed|0)+5151);
  for(const nd of growthPlan().nodes){
   const want=GROWTH.pods[nd.colony?'colony':nd.tier]||0,[a0,a1]=growRing(nd);let placed=0;
   for(let k=0;k<80&&placed<want;k++){
    const a=r()*6.2832,d=a0+Math.sqrt(r())*(a1-a0),x=nd.x+Math.cos(a)*d,z=nd.z+Math.sin(a)*d,y=W.H(x,z);
    if(y<2.5||W.blocked(x,y+.1,z,.9,1.2,.05)||Math.abs(W.groundAt(x,z,y+.6,.3,.6)-y)>.5)continue;
    if(this.spPods.some(p=>Math.hypot(p.x-x,p.z-z)<8))continue;
    this.spPods.push({x,y,z,at:reachTime(nd,d)+3,done:false});placed++}}
 }
};
