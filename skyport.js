// v102: the starter island is an airship. It hangs in the real sky of the match (same map, same hour, same weather) and flies towards the real map while
// everybody arrives. This file has what is new: the ride through the game's world, the engines, players dropping in, jumping, dancing, and water balloons.
import * as THREE from 'three';
const R=Math.random,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,sm=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const FAR_Z=1240,NEAR_Z=640,HIGH=176,LOW=128;
const L=(c,e)=>new THREE.MeshLambertMaterial({color:c,flatShading:true,emissive:e||'#000'});
export const skyportMethods={
 buildEngines(){
  this.props=[];const steel=L('#5d6b7c'),dark=L('#2b3340'),red=L('#d8452f'),wh=L('#f3efe4');
  for(const[a,s]of[[.62,1],[2.52,1],[3.78,1],[5.64,1]]){const g=new THREE.Group(),x=Math.sin(a)*54,z=Math.cos(a)*54;g.position.set(x,-9,z);g.rotation.y=a;const add=(geo,m,X,Y,Z,rx=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(X,Y,Z);o.rotation.set(rx,0,rz);o.castShadow=true;g.add(o);return o};
   add(new THREE.BoxGeometry(2,2,13),steel,0,1,-5.5,-.25);add(new THREE.TorusGeometry(7.2,.75,8,28),red,0,0,4,Math.PI/2);add(new THREE.TorusGeometry(7.2,.34,6,28),wh,0,.8,4,Math.PI/2);add(new THREE.CylinderGeometry(1.5,1.1,3,10),dark,0,0,4);add(new THREE.BoxGeometry(14,.6,.8),steel,0,-1,4);
   const p=new THREE.Group();p.position.set(0,.6,4);for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(6.4,.16,1.15),wh);b.position.set(Math.cos(i*Math.PI/2)*3.4,0,-Math.sin(i*Math.PI/2)*3.4);b.rotation.set(0,i*Math.PI/2,0);b.rotateX(.4);p.add(b)}g.add(p);this.props.push(p);
   const blur=new THREE.Mesh(new THREE.CircleGeometry(6.7,28),new THREE.MeshBasicMaterial({color:'#dfeaf5',transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide}));blur.rotation.x=-Math.PI/2;blur.position.set(0,.7,4);g.add(blur);this.scene.add(g)}
  // wisps of cloud that slide past, so you feel the speed
  this.wisps=[];const wm=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.34,depthWrite:false,fog:false}),wg=new THREE.IcosahedronGeometry(1,1);for(let i=0;i<16;i++){const g=new THREE.Group();for(let k=0;k<5;k++){const m=new THREE.Mesh(wg,wm);m.position.set((R()-.5)*16,(R()-.5)*3,(R()-.5)*34);m.scale.set(5+R()*7,2.4+R()*2.4,9+R()*12);g.add(m)}this.wisp(g,-420+i*56);this.scene.add(g);this.wisps.push(g)}this.wispM=wm;
  // balloons and drops share a small pool
  this.bits=[];const bg=new THREE.SphereGeometry(1,8,6);for(let i=0;i<90;i++){const m=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:'#7fdcff',transparent:true}));m.visible=false;this.scene.add(m);this.bits.push({m,t:1,T:0})}this.bi=0;
  this.shots=[];this.ballM=['#ff5a7a','#3fb8ff','#ffd23d','#7fe06a','#c58bff'].map(c=>L(c));this.ballG=new THREE.SphereGeometry(.26,10,8)},
 wisp(g,z){const s=R()<.5?-1:1;g.position.set(s*(75+R()*130),-42+R()*74,z)},
 bit(x,y,z,vx,vy,vz,s,T,c,grav=14){const b=this.bits[this.bi=(this.bi+1)%this.bits.length];b.m.visible=true;b.m.position.set(x,y,z);b.m.material.color.set(c);Object.assign(b,{vx,vy,vz,s,T,t:0,grav})},
 splash(x,y,z,c){for(let i=0;i<16;i++){const a=R()*6.283,q=2+R()*5;this.bit(x,y,z,Math.cos(a)*q,2+R()*5,Math.sin(a)*q,.07+R()*.12,.5+R()*.35,R()<.55?'#dff6ff':c)}this.play('splash',.5)},
 play(n,v){const a=this.input.app&&this.input.app.audio;if(a&&a.ctx)try{a.play(n,null,v)}catch(e){}},
 // throw a water balloon the way you look; from others: at a point
 lob(from,to,own){const c=['#ff5a7a','#3fb8ff','#ffd23d','#7fe06a','#c58bff'],k=R()*5|0,m=new THREE.Mesh(this.ballG,this.ballM[k]),p=from.clone();p.y+=1.5;m.position.copy(p);this.scene.add(m);let v;
  if(to){const T=.55+Math.hypot(to.x-p.x,to.z-p.z)/22;v=new THREE.Vector3((to.x-p.x)/T,(to.y+1-p.y)/T+7*T,(to.z-p.z)/T)}else{const y=this.camYaw;v=new THREE.Vector3(-Math.sin(y)*19,6.2,-Math.cos(y)*19);this.heroYaw=y}
  this.shots.push({m,v,own,c:c[k],t:0});this.play('dlWhoosh',.35)},
 throwNow(){if(this.dep||(this.thT||0)>this.t||this.eG&&this.eG.ew)return;this.emoStop('me');this.thT=this.t+.42;this.lob(this.hero.position,null,true);this.sq=-.22},
 jumpNow(){if(this.hy>0||this.dep)return;this.emoStop('me');this.hv=8.6;this.sq=.3;this.play('jump',.8)},
 // the Emote button on a phone: the wheel, or stop
 emoteNow(){if(this.emoOf('me')){this.emoStop('me');return}const G=this.emoG();if(G.ew){G.wheelEnd(-1);return}if(this.canEmote())G.wheelOpen()},
 note(k){const a=this.input.app;if(a&&a.achAdd)a.achAdd(k)},
 // everything that is not walking
 skyTick(dt){
  for(const p of this.props)p.rotation.y+=dt*22;
  const sp=this.dep?26:(this.speed||16);for(const g of this.wisps){g.position.z+=dt*(sp*2.1+22);if(g.position.z>230)this.wisp(g,-430-R()*60)}
  for(const b of this.bits){if(b.t>=b.T){b.m.visible=false;continue}b.t+=dt;b.vy-=b.grav*dt;b.m.position.x+=b.vx*dt;b.m.position.y+=b.vy*dt;b.m.position.z+=b.vz*dt;const k=1-b.t/b.T;b.m.scale.setScalar(b.s*(.4+.6*k));b.m.material.opacity=Math.min(1,k*2)}
  for(let i=this.shots.length-1;i>=0;i--){const s=this.shots[i],p=s.m.position;s.t+=dt;s.v.y-=14*dt;p.addScaledVector(s.v,dt);s.m.scale.set(1-.12*Math.sin(s.t*30),1+.12*Math.sin(s.t*30),1);let hit=p.y<this.floor(p.x,p.z)||s.t>4,who=null;
   if(!hit&&s.own)for(const c of this.crowd)if(c.in&&Math.hypot(c.x-p.x,c.z-p.z)<.85&&Math.abs(p.y-(c.g.position.y+.9))<1.2){who=c;hit=true;break}
   if(!hit&&!s.own&&s.t>.2&&Math.hypot(this.hero.position.x-p.x,this.hero.position.z-p.z)<.8&&Math.abs(p.y-this.hero.position.y-.9)<1.2){hit=true;this.sq=.45;this.soak=1.2}
   if(hit){this.splash(p.x,p.y,p.z,s.c);if(who){who.vy=5.5;who.sq=.5;who.mad=.5+R()*.6;this.hits=(this.hits||0)+1;this.note('balloons')}this.scene.remove(s.m);this.shots.splice(i,1)}}},
 floor(x,z){return this.landH(x,z)},
 // players arrive one after another during the first half of the wait
 arrive(k){let n=1;for(const c of this.crowd){if(!c.in&&k>=c.at){c.in=true;c.g.visible=true;c.drop=13;c.g.position.y=99;if(this.onJoin)this.onJoin(c)}if(c.in)n++}return n},
 // ---- the ride: the island's scene hangs inside the game's own scene, and the game draws the picture
 render(dt=.016){
  if(this.emoFilmNow(dt)){this.usedPost=true;return}
  const app=this.input.app,g=app.game,c=g.camera,r=this.scene,k=this.ride===undefined?0:this.ride;if(!r.parent)g.scene.add(r);if(!this.on){this.on=true;r.visible=true;if(g.lobby3d)g.lobby3d.show(false);this.fogK=[g.scene.fog.near,g.scene.fog.far,c.far];}
  const q=sm(k*.9+.05*0),t=this.t;r.position.set(Math.sin(t*.13)*6,lerp(HIGH,LOW,q)+Math.sin(t*.5)*1.1,lerp(FAR_Z,NEAR_Z,k*(2-k)*.35+q*.65));r.rotation.set(Math.sin(t*.37)*.006-.012*(this.dep?0:1),0,Math.sin(t*.29)*.012);r.updateMatrixWorld(true);
  this.speed=8+34*4*k*(1-k)*.5;const m=this.camera;m.aspect=c.aspect;m.updateMatrix();c.position.copy(m.position).applyMatrix4(r.matrixWorld);c.quaternion.copy(r.quaternion).multiply(m.quaternion);c.up.set(0,1,0);c.fov=m.fov;c.far=3600;c.updateProjectionMatrix();c.updateMatrixWorld();
  g.aerial(dt);g.scene.fog.near=420;g.scene.fog.far=2500;g.sky.scale.setScalar(2.8);g.sky.position.copy(c.position);g.sunAt(c);const b=clamp((g.hemi?g.hemi.intensity:1.2)*.62,.5,1);this.lum=b;this.heroMat.color.setScalar(b);for(const p of this.crowd)p.mat.color.setScalar(b);this.wispM.color.setScalar(b);
  g.renderWorld(c,null);this.usedPost=g.usedPost},
 hide(){if(!this.on)return;this.on=false;const g=this.input.app.game;this.scene.visible=false;g.sky.scale.setScalar(1);if(this.fogK){g.scene.fog.near=this.fogK[0];g.scene.fog.far=this.fogK[1];g.camera.far=this.fogK[2];g.camera.updateProjectionMatrix()}}
};
