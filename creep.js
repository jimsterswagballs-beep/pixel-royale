// Fungus spread (v50, Season 2 part 3). During the match the fungus keeps growing out of every infected place:
//  - the ground it takes turns to a glowing mycelium "creep" with mushrooms sprouting at its edge (the same on every machine, from the match time)
//  - creep slows you and slowly infects you, infected players pass it on when close, and infected players heal half as much
//  - spore vents erupt on a fixed timetable (the host does the damage; everyone sees the warning and the eruption)
//  - the Mycelium Mine Launcher plants mines that burst into spores when an enemy walks over them
import * as THREE from 'three';
import * as W from './world.js';
import {mulberry32} from './data.js';
import {SPREAD,TIERS} from './season2.js';

const VENT_WID=-32,MINE_WID=-33,CREEP_WID=-34;
const CV=`attribute float aD;attribute float aOK;varying float vD;varying float vOK;varying vec2 vP;
void main(){vD=aD;vOK=aOK;vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const CF=`uniform float uR,uR0,uT,uHarm;uniform vec3 uG,uGl;varying float vD;varying float vOK;varying vec2 vP;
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
 float inH=uHarm>0.?(1.-smoothstep(uHarm-1.2,uHarm,vD))*vOK:0.;
 float ring=uHarm>0.?exp(-pow((vD-uHarm)/1.1,2.))*(.65+.35*sin(uT*4.))*vOK:0.;
 c=mix(c,vec3(.7,1.,.3),inH*.3)+vec3(.8,1.,.4)*ring*.9;
 float al=clamp(a*(.5+.2*vein),0.,.62);
 al=max(al,inH*.5)+ring*.35;
 gl_FragColor=vec4(c,clamp(al,0.,.9));
}`;

export const creepMethods={
 creepReset(){
  if(this.creepM){for(const m of this.creepM){this.dynamic.remove(m);m.geometry.dispose();m.material.dispose()}}
  if(this.crSprout){for(const m of this.crSprout.meshes){this.dynamic.remove(m)}}
  if(this.ventVis){for(const v of this.ventVis)this.dynamic.remove(v.g)}
  if(this.mineVis){for(const m of this.mineVis.values())this.dynamic.remove(m)}
  if(this.creepWarnEl)this.creepWarnEl.style.display='none';this.creepM=null;this.crSprout=null;this.vents=null;this.ventVis=null;this.fgMines=[];this.mineVis=new Map();this.crSay=0;W.GROW.g=0;this.crT=0;
 },
 // the fungus grows with the match; faster in Outbreak, faster while the Titan lives, and it falls back when the Titan dies
 growNow(){const ob=this.gm==='outbreak';return Math.min(SPREAD.max+30,Math.max(-30,Math.max(0,(this.t-(ob?5:SPREAD.start))*SPREAD.rate*(ob?1.8:1))+(this.growX||0)))},
 // ---- everyone: the growth, its meshes, announcements
 updateCreepVis(dt){
  if(!this.dynamic||this.state==='bus'&&this.t<1)return;
  if(this.titanState===1)this.growX=(this.growX||0)+dt*SPREAD.rate*.6;else if(this.titanState===2)this.growX=Math.max(-30,(this.growX||0)-dt*8);
  W.GROW.g=Math.max(0,this.growNow());
  if(!this.creepM)this.buildCreep();
  const g=W.GROW.g;
  for(const m of this.creepM){const s=m.userData.site;const R=s.r*s.T.reach+g*s.T.power;m.material.uniforms.uR.value=R;m.material.uniforms.uT.value=this.t;m.visible=g>.5;
   // v54: the harmful part (fungusAt above creepK) ends before the visible edge: mark where it starts
   const sv=SPREAD.creepK/s.T.power;m.material.uniforms.uHarm.value=sv>=1?-1:R*(1-.65*(.5-Math.sin(Math.asin(1-2*sv)/3)))}
  this.updateCreepWarn();
  this.crAcc=(this.crAcc||0)+dt;if(this.crAcc>.4){this.crAcc=0;this.updateSprouts(g)}
  this.updateVentVis(dt);this.updateMineVis(dt);
  const say=[[40,'The fungus is spreading...'],[100,'Spore vents are erupting!'],[180,'The fungus has taken more of the island!'],[300,'The fungus is everywhere!']];
  while(this.crSay<say.length&&this.t>=say[this.crSay][0]){this.hud.announce(say[this.crSay][1],'#c58bff');this.audio.play('storm');this.crSay++}
 },
// v54: a banner while the fungus under your feet is slowing and infecting you (the same test the host uses)
 updateCreepWarn(){
  let el=this.creepWarnEl;
  if(!el){el=this.creepWarnEl=document.createElement('div');el.id='creepWarn';
   el.style.cssText='position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:13;padding:7px 16px;border-radius:10px;background:rgba(30,12,50,.82);border:2px solid #b6ff6a;color:#e4ffb8;font:700 14px Arial,sans-serif;letter-spacing:1px;text-align:center;pointer-events:none;box-shadow:0 0 22px #9bff6a88;display:none';
   el.innerHTML='ON CREEPING FUNGUS<br><span style="font-weight:400;font-size:12px;opacity:.9">It slows you and builds infection. Step off the glowing ring.</span>';document.body.appendChild(el)}
  const me=this.me;let on=false;
  if(this.running&&!this.over&&me&&me.alive&&me.drop===null&&me.car<0&&this.t>=SPREAD.start){
   on=me.pos.y-W.H(me.pos.x,me.pos.z)<.7&&W.fungusAt(me.pos.x,me.pos.z)>SPREAD.creepK}
  const d=on?'block':'none';if(el.style.display!==d)el.style.display=d;
 },
 buildCreep(){
  this.creepM=[];const r=mulberry32((this.seed|0)+777);
  const sprites=[];this.vents=[];
  SITES_LOOP:for(let si=0;si<W.SITES.length;si++){
   const s=W.SITES[si];const Rmax=s.r*s.T.reach+SPREAD.max*s.T.power+4,R0=s.r*s.T.reach;
   const NA=56,NR=30,pos=[],aD=[],aOK=[],idx=[];
   for(let j=0;j<=NR;j++)for(let i=0;i<NA;i++){
    const d=Rmax*j/NR,a=i/NA*6.2832,x=s.x+Math.cos(a)*d,z=s.z+Math.sin(a)*d,h=W.H(x,z);
    pos.push(x,h+.35,z);aD.push(d);aOK.push(h>1.9&&h<36?1:0)}
   for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){const a=j*NA+i,b=j*NA+(i+1)%NA,c=(j+1)*NA+i,d2=(j+1)*NA+(i+1)%NA;idx.push(a,c,b,b,c,d2)}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('aD',new THREE.Float32BufferAttribute(aD,1));geo.setAttribute('aOK',new THREE.Float32BufferAttribute(aOK,1));geo.setIndex(idx);
   const th=s.theme,col=new THREE.Color(th.ground).multiplyScalar(.75),gl=new THREE.Color(th.glow[0]);
   const mat=new THREE.ShaderMaterial({uniforms:{uR:{value:R0},uR0:{value:R0},uT:{value:0},uHarm:{value:-1},uG:{value:new THREE.Vector3(col.r,col.g,col.b)},uGl:{value:new THREE.Vector3(gl.r,gl.g,gl.b)}},vertexShader:CV,fragmentShader:CF,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
   const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=2;m.visible=false;m.userData.site=s;this.dynamic.add(m);this.creepM.push(m);
   // sprouts at the growing edge
   const n=Math.round(26+60*s.T.power);
   for(let k=0;k<n;k++){const a=r()*6.2832,d=R0*.55+r()*(Rmax-R0*.55-6),x=s.x+Math.cos(a)*d,z=s.z+Math.sin(a)*d,h=W.H(x,z);
    if(h<1.9||h>36)continue;sprites.push({x,y:h,z,d,s:1.3+r()*1.6,c:th.caps[k%3],site:s})}
   // vents
   const vn=SPREAD.vent.count[s.tier]||0;
   for(let k=0;k<vn;k++){for(let tries=0;tries<12;tries++){const a=r()*6.2832,d=Math.sqrt(r())*s.r*.9,x=s.x+Math.cos(a)*d,z=s.z+Math.sin(a)*d,h=W.H(x,z);
     if(h<1.9||h>30)continue;this.vents.push({x,y:h,z,off:r()*SPREAD.vent.every,site:s,last:-1,theme:th});break}}
  }
  // sprout meshes (one instanced stem + one instanced cap)
  const N=sprites.length;
  const stem=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.13,1,6),new THREE.MeshLambertMaterial({color:'#e9dcc0'}),N);
  const cap=new THREE.InstancedMesh(new THREE.SphereGeometry(.5,8,5,0,6.2832,0,1.6),new THREE.MeshLambertMaterial({color:'#ffffff',emissive:'#331a55',emissiveIntensity:.6}),N);
  const c=new THREE.Color();sprites.forEach((p,i)=>{cap.setColorAt(i,c.set(p.c))});
  stem.frustumCulled=cap.frustumCulled=false;this.dynamic.add(stem);this.dynamic.add(cap);
  this.crSprout={list:sprites,stem,cap,meshes:[stem,cap],m4:new THREE.Matrix4(),q:new THREE.Quaternion(),ps:new THREE.Vector3(),sc:new THREE.Vector3()};
  this.buildVentVis();
 },
 updateSprouts(g){
  const S=this.crSprout;if(!S)return;const{m4,q,ps,sc}=S;
  S.list.forEach((p,i)=>{
   const R=p.site.r*p.site.T.reach+g*p.site.T.power;const k=Math.max(0,Math.min(1,(R-p.d)/5+.02));
   const sz=p.s*k*(k>0?1+.08*Math.sin(this.t*2+i):0);
   sc.set(sz,sz*1.1+.001,sz);ps.set(p.x,p.y+.55*sz,p.z);m4.compose(ps,q,sc);S.stem.setMatrixAt(i,m4);
   sc.set(sz*1.6,sz*1.1+.001,sz*1.6);ps.set(p.x,p.y+1.1*sz,p.z);m4.compose(ps,q,sc);S.cap.setMatrixAt(i,m4)});
  S.stem.instanceMatrix.needsUpdate=true;S.cap.instanceMatrix.needsUpdate=true;
 },
 // ---- vents
 buildVentVis(){
  this.ventVis=[];
  const cg=new THREE.CircleGeometry(1,20),rg=new THREE.RingGeometry(.8,1,24);
  for(const v of this.vents){
   const g=new THREE.Group();g.position.set(v.x,v.y+.4,v.z);
   const d=new THREE.Mesh(cg,new THREE.MeshBasicMaterial({color:'#1a0f2a',transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));d.rotation.x=-Math.PI/2;d.scale.setScalar(1.3);g.add(d);
   const rm=new THREE.MeshBasicMaterial({color:v.theme.glow[0],transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});
   const r=new THREE.Mesh(rg,rm);r.rotation.x=-Math.PI/2;r.position.y=.03;g.add(r);
   g.visible=false;this.dynamic.add(g);this.ventVis.push({g,v,rm,r});
  }
 },
 ventPhase(v){const E=SPREAD.vent.every,u=this.t+v.off;return{n:Math.floor(u/E),c:u%E}},
 // everyone: warning bubbles and eruption
 updateVentVis(dt){
  if(!this.ventVis)return;const cam=this.camera.position,V=SPREAD.vent,E=V.every,act=this.t>=SPREAD.start+5;
  for(const o of this.ventVis){
   const v=o.v,near=Math.hypot(v.x-cam.x,v.z-cam.z)<110;
   const show=act&&near&&W.fungusAt(v.x,v.z)>.1;o.g.visible=show;
   const ph=this.ventPhase(v);
   if(v.last<0)v.last=ph.n;
   if(ph.n!==v.last){v.last=ph.n;if(act)this.ventErupt(v)}
   if(!show)continue;
   const warn=ph.c>E-V.warn?(ph.c-(E-V.warn))/V.warn:0;
   o.rm.opacity=.35+.6*warn;o.r.scale.setScalar(V.r*(.5+.5*warn));
   if(warn>0){v.fxT=(v.fxT||0)-dt;if(v.fxT<=0){v.fxT=.12-warn*.07;
     this.fx.puff(v.x+(Math.random()-.5)*V.r,v.y+.5,v.z+(Math.random()-.5)*V.r,0,1.2+warn*2,0,Math.random()<.5?v.theme.glow[0]:v.theme.glow[1],.9,.5,.7,.5,-.1,.6)}}
  }
 },
 // everyone sees it; the host also does the damage (the vent's cycle is the same on every machine, so no message is needed)
 ventErupt(v){
  const V=SPREAD.vent,p=new THREE.Vector3(v.x,v.y+.3,v.z);
  const cam=this.camera.position;
  if(Math.hypot(v.x-cam.x,v.z-cam.z)<120){
   this.fx.ring(p,V.r*1.4,v.theme.glow[0],.5);
   for(let i=0;i<14;i++)this.fx.puff(v.x+(Math.random()-.5)*2,v.y+.4,v.z+(Math.random()-.5)*2,(Math.random()-.5)*3,7+Math.random()*7,(Math.random()-.5)*3,i%2?v.theme.glow[0]:v.theme.glow[1],1.4,1.8,1.4,.6,-3,.5);
   this.audio.play('pod',p,1);this.view.shake=Math.min(1,this.view.shake+Math.max(0,.5-Math.hypot(v.x-cam.x,v.z-cam.z)/60))}
  if(this.role==='client')return;
  if(W.fungusAt(v.x,v.z)<=.1)return;   // v53: a vent that is not drawn yet (fungus has not reached it) stays quiet, so nothing erupts without a warning
  for(const e of this.chaosTargets()){
   const dx=e.pos.x-v.x,dz=e.pos.z-v.z;if(dx*dx+dz*dz>V.r*V.r||Math.abs(e.pos.y-v.y)>4)continue;
   this.damage(e,V.dmg,null,VENT_WID);this.emit({k:'st',i:e.id,s:'kb',vx:dx*.8,vy:11,vz:dz*.8},e.id);this.infect(e,null,1,VENT_WID)}
  this.addZone(v.x,v.y+1,v.z,V.r*1.3,3.2,null,.6,VENT_WID);
  if(this.zombieHurtAt)this.zombieHurtAt(v.x,v.z,V.r,0,null,0,true);
 },
 // ---- host: creep underfoot, contagion
 updateCreepHost(dt){
  if(this.role==='client'||!this.running||this.over)return;
  this.crT=(this.crT||0)-dt;if(this.crT>0)return;this.crT=.5;
  if(this.t<SPREAD.start)return;
  const T=this.chaosTargets();
  for(const e of T){
   const gy=W.H(e.pos.x,e.pos.z),ground=e.pos.y-gy<.7;
   const k=ground?W.fungusAt(e.pos.x,e.pos.z):0;
   if(k>SPREAD.creepK){
    this.emit({k:'st',i:e.id,s:'slow',t:.8,f:SPREAD.creepSlow*Math.min(1,k*1.3)},e.id);
    e.crT=(e.crT||0)+.5;if(e.crT>=SPREAD.creepTick){e.crT=0;this.infect(e,null,1,CREEP_WID,'You stood on creeping fungus')}
   }else e.crT=Math.max(0,(e.crT||0)-.25);
   // an infected player slows down a little more with every stack
   const n=e.inf?e.inf.n:0;if(n>=2)this.emit({k:'st',i:e.id,s:'slow',t:.8,f:.05*n},e.id);
  }
  // contagion: stand next to someone with two or more stacks and it spreads to you
  for(const a of T){if(!a.inf||a.inf.n<2)continue;
   for(const b of T){if(a===b||(b.inf&&b.inf.n>=a.inf.n))continue;
    const dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z;if(dx*dx+dz*dz>SPREAD.contagion*SPREAD.contagion||Math.abs(a.pos.y-b.pos.y)>2.5)continue;
    if(this.t-(b.cgT||-9)<2)continue;b.cgT=this.t;this.infect(b,null,1,CREEP_WID,'Caught from someone nearby');
    this.emit({k:'vfx',t:'sporehit',x:b.pos.x,y:b.pos.y+1.2,z:b.pos.z,c:'#9bff6a'})}}
 },
 // ---- mines (Mycelium Mine Launcher)
 addMine(x,y,z,owner,wi){
  if(this.role==='client')return;
  const m=this.fgMines;if(m.length>=14){const o=m.shift();this.emit({k:'mn-',id:o.id,q:1})}
  y=W.H(x,z)+.1;const id=(this.nextMineId=(this.nextMineId||1)+1);
  m.push({id,x,y,z,owner:owner?owner.id:-1,team:owner?owner.team:-9,t:this.t,wi});
  this.emit({k:'mn+',id,x,y,z});
 },
 updateMines(dt){
  if(this.role==='client'||!this.fgMines||!this.fgMines.length)return;
  for(let i=this.fgMines.length-1;i>=0;i--){
   const m=this.fgMines[i];if(this.t-m.t<1)continue;
   let hit=null;
   if(this.t-m.t>75)hit=-1;
   else for(const e of this.list){
    if(!e.alive||e.drop||e.knocked||e.id===m.owner||(m.owner>=0&&e.team===m.team))continue;
    const dx=e.pos.x-m.x,dz=e.pos.z-m.z;if(dx*dx+dz*dz<2.9*2.9&&Math.abs(e.pos.y-m.y)<2.2){hit=e;break}}
   if(!hit&&this.zombies){for(const z of this.zombies.values()){if(z.state==='rise')continue;const dx=z.x-m.x,dz=z.z-m.z;if(dx*dx+dz*dz<2.9*2.9){hit=z;break}}}
   if(!hit)continue;
   this.fgMines.splice(i,1);this.emit({k:'mn-',id:m.id});
   if(hit===-1)continue;
   const owner=m.owner>=0?this.ents.get(m.owner):null;
   this.emit({k:'ex',x:m.x,y:m.y+.4,z:m.z,r:4.5,c:'#b06aff'});
   this.addZone(m.x,m.y+.6,m.z,4.2,4,owner,.6,MINE_WID);
   for(const e of this.list){if(!e.alive||e.drop||(owner&&this.isAlly(owner,e))||e===owner)continue;
    const dx=e.pos.x-m.x,dz=e.pos.z-m.z,d=Math.hypot(dx,dz);if(d>4.5)continue;
    this.damage(e,26*(1-d/6),owner,MINE_WID,false,[e.pos.x,e.pos.y+1,e.pos.z]);this.infect(e,owner,2,MINE_WID);
    this.emit({k:'st',i:e.id,s:'kb',vx:dx/(d||1)*7,vy:7,vz:dz/(d||1)*7},e.id)}
   if(this.zombieHurtAt)this.zombieHurtAt(m.x,m.z,4.5,34,owner,MINE_WID);
  }
 },
 addMineVis(ev){
  const g=new THREE.Group();g.position.set(ev.x,ev.y+.05,ev.z);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(.42,10,6,0,6.2832,0,1.57),new THREE.MeshLambertMaterial({color:'#6a3fd0',emissive:'#7a3fd0',emissiveIntensity:.8}));g.add(dome);
  for(let i=0;i<5;i++){const a=i/5*6.2832,s=new THREE.Mesh(new THREE.SphereGeometry(.09,6,5),new THREE.MeshBasicMaterial({color:'#c9ff7a'}));s.position.set(Math.cos(a)*.3,.12,Math.sin(a)*.3);g.add(s)}
  g.userData.t0=this.t;this.dynamic.add(g);this.mineVis.set(ev.id,g);
  this.fx.puff(ev.x,ev.y+.3,ev.z,0,.8,0,'#c58bff',1,.8,.8,.6,0,.6);
 },
 removeMineVis(ev){const m=this.mineVis.get(ev.id);if(!m)return;this.dynamic.remove(m);this.mineVis.delete(ev.id)},
 updateMineVis(dt){
  if(!this.mineVis)return;
  for(const m of this.mineVis.values()){const a=this.t-m.userData.t0,k=Math.min(1,a/1);m.scale.setScalar(.4+.6*k);m.children[0].material.emissiveIntensity=.5+.5*Math.sin(this.t*5+m.position.x);
   if(Math.random()<dt*2)this.fx.puff(m.position.x,m.position.y+.3,m.position.z,0,.4,0,'#a8ff7a',.5,.3,.7,.4,0,.5)}
 }
};
