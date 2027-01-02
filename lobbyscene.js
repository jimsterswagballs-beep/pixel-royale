// v102: the lobby is a place. A little wooden dock on the island's own coast, with your hero on it, holding what a match starts with.
// The game world draws everything else: the sea, the sky at your own time of day (weather.js menuSky), the houses along the shore.
import * as THREE from 'three';
import * as W from './world.js';
import {Actor,put} from './cutset.js';
import {artKey,makeWeaponModel} from './shared.js';
import {LOBBY} from './lobbymodes.js';
import {PartyDock} from './partydock.js';
import {KT} from './lobbykit.js';
const R=Math.random,sm=t=>t*t*(3-2*t),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const SPOT={x:0,z:385,a:Math.PI/2};   // the south beach: palms, the beach hut and the wind turbines behind you
export class LobbyScene{
 constructor(game){this.game=game;this.t=0;this.mx=this.my=0;this.key='';
  const g=this.g=new THREE.Group();g.position.set(SPOT.x,0,SPOT.z);g.rotation.y=-SPOT.a+Math.PI/2;game.scene.add(g);   // +z points out to sea
  const L=(c,e)=>new THREE.MeshLambertMaterial({color:c,emissive:e||'#000'}),w=['#a9784c','#996a41','#b98a5a'].map(c=>L(c)),d=L('#5f4128'),B=(x,y,z)=>new THREE.BoxGeometry(x,y,z),C=(a,b,h,n=10)=>new THREE.CylinderGeometry(a,b,h,n);
  for(let i=0;i<26;i++)put(g,B(4.6+(i%3)*.06,.16,.5),w[(i*7)%3],(i%2-.5)*.05,1.02,-9.4+i*.54);for(const x of[-2.1,2.1]){put(g,B(.2,.26,14),d,x,.86,-2.6);for(let i=0;i<5;i++)put(g,C(.16,.2,5.2),d,x*1.06,-.9,-9+i*3.3)}
  for(const[x,z]of[[-2.25,4.2],[2.25,4.2]]){put(g,C(.15,.17,1.3),d,x,1.6,z);put(g,C(.2,.2,.1),L('#efe6d2'),x,2.26,z)}
  // the things that lie about on a dock
  put(g,B(.95,.85,.95),L('#c08a4e'),-1.62,1.52,1.9,0,.3);put(g,B(1.0,.12,1.0),d,-1.62,1.98,1.9,0,.3);put(g,C(.42,.42,.95,14),L('#2f7fb5'),1.72,1.57,1.2);for(const y of[1.3,1.84])put(g,C(.44,.44,.07,14),L('#20313f'),1.72,y,1.2);
  const ring=put(g,new THREE.TorusGeometry(.42,.13,8,20),L('#f4f4f0'),-1.35,2.5,2.42,-.25,.3);for(let i=0;i<4;i++){const q=put(g,new THREE.TorusGeometry(.42,.137,8,6,.5),L('#e2452f'),-1.35,2.5,2.42,-.25,.3);q.rotation.z=i*Math.PI/2}
  this.lampM=new THREE.MeshBasicMaterial({color:'#ffd58a'});for(const x of[-2.25]){put(g,C(.05,.05,1.7,6),d,x,3,4.2);put(g,B(.3,.36,.3),this.lampM,x,3.95,4.2);put(g,new THREE.ConeGeometry(.3,.2,4),d,x,4.23,4.2,0,.785)}
  this.lamp=new THREE.PointLight('#ffb35c',0,14,1.6);this.lamp.position.set(-1.9,3.6,4.1);g.add(this.lamp);
  // a rowing boat tied up alongside
  const b=this.boat=new THREE.Group(),red=L('#d2432f'),wh=L('#f2ede0');put(b,B(1.3,.12,3.4),w[1],0,0,0);for(const s of[-1,1]){put(b,B(.12,.62,3.6),red,s*.72,.3,0,0,0,-s*.2);put(b,B(.17,.09,3.7),wh,s*.8,.62,0)}put(b,B(1.4,.62,.14),red,0,.3,-1.8);put(b,B(1.0,.62,.14),red,0,.3,1.85);for(const z of[-.8,.7])put(b,B(1.4,.08,.36),w[2],0,.42,z);b.position.set(3.75,.1,1.2);b.rotation.y=.12;g.add(b);
  // two lights that every scene shares. A different number of lights would mean new shaders for everything on the island, and seconds of waiting
  this.pool=[0,1].map(()=>{const l=new THREE.PointLight('#fff',0,10,1.5);g.add(l);return l});
  this.base=g.children.filter(o=>!o.isLight);this.wv=0;this.wd=0;
  addEventListener('pointermove',e=>{this.mx=e.clientX/innerWidth*2-1;this.my=e.clientY/innerHeight*2-1},{passive:true})}
 at(x,y,z){return this.g.localToWorld(new THREE.Vector3(x,y,z))}
 // v111: the mode that is picked (your party's, when you are in one) decides the hour, the weather and what stands about
 want(){const A=this.game.app,gm=(A.lobbyActive&&A.lobby&&A.lobby.gm)||A.profile.gm||'br';return LOBBY[gm]?gm:'br'}
 // another mode: the picture goes dark for a moment, the scene changes behind it, and comes back. The menu stays in front of it the whole time. now: change at once
 mode(dt,now){const k=this.want(),e=this.veil;if(now||!this.gm){if(k!==this.gm)this.dress(k,1);this.wv=this.wd=0}
  else{if(k!==this.gm&&this.ready(k))this.wd=1;if(this.wd>0){this.wv=Math.min(1,this.wv+dt/.15);if(k===this.gm)this.wd=-1;else if(this.wv>=1){this.dress(k);this.wd=-1;this.wh=3}}else if(this.wh>0)this.wh--;else if(this.wv>0)this.wv=Math.max(0,this.wv-Math.min(dt,.05)/.42)}
  if(this.wv>0||e&&e._v){let d=e;if(!d){d=this.veil=document.createElement('div');d.id='lobVeil';d.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0';this.game.renderer.domElement.after(d)}if(this.wd>0||this.wh>0){const c=LOBBY[k].c||'#3a6aff';if(d._c!==c){d._c=c;d.style.background=`radial-gradient(circle at 52% 46%,${c}55 0,#070918 62%)`}}d._v=this.wv;d.style.opacity=sm(this.wv).toFixed(3)}}
 // a scene you have not seen yet is built first and its shaders are made in the background. Until they are ready the old scene simply goes on, so nothing freezes
 ready(k){if(!(this.sets&&this.sets[k])){const q=this.make(k),G=this.game,o=this.set,H=[];q.g.traverse(c=>{if(!c.visible){c.visible=true;H.push(c)}});q.g.visible=true;if(o)o.g.visible=false;try{G.app.dryRun(()=>G.renderWorld(G.camera))}catch(e){console.warn(e)}for(const c of H)c.visible=false;q.g.visible=false;if(o)o.g.visible=true;this.rdT=performance.now();this.rd=true}
  if(this.rd&&!this.game.app.gfxReady()&&performance.now()-this.rdT<60000)return false;this.rd=false;return true}
 make(k){this.sets=this.sets||{};const M=LOBBY[k],q=this.sets[k]={g:new THREE.Group(),S:this};try{M.make(q.g,q)}catch(e){console.error(e)}q.ls=q.g.children.filter(o=>o.isPointLight);for(const l of q.ls)q.g.remove(l);this.g.add(q.g);return q}
 dress(k,now){if(this.set)this.set.g.visible=false;this.game.fx.clear();this.gm=k;const M=this.M=LOBBY[k];const q=this.sets&&this.sets[k]||this.make(k);q.g.visible=true;this.set=q;this.pop=M.in||now?1:0;this.sk=1;q.g.scale.y=1;this.lampK=1;this.flick=0;this.boat.visible=true;this.key='';this.game.mSkyT=0;this.room(!!M.in);if(this.party)this.party.paint(M)}
 // a scene indoors (in:1) covers the whole view: the dock and everything outside are left out until you leave it. Lights stay, because a different number of them means new shaders for everything
 room(on){if(!on){if(this.hid){for(const o of this.hid)o.visible=true;this.hid=null}return}
  const F=this.game.fx,H=this.hid=this.hid||[],keep=new Set([this.g,this.game.dynamic,F.add.pts,F.smoke.pts,F.amb]);if(this.rn===undefined)this.rn=0;if(this.a)keep.add(this.a.g).add(this.a.sh);if(this.party)for(const q of this.party.m.values())if(q.a)keep.add(q.a.g).add(q.a.sh);for(const L of[F.tr,F.rings,F.blasts])for(const t of L)keep.add(t.m);
  for(const o of this.game.scene.children)if(o.visible&&!o.isLight&&!keep.has(o)&&o!==this.game.sun.target){o.visible=false;H.push(o)}for(const o of this.base)if(o.visible){o.visible=false;H.push(o)}}
 // after the weather has set the lights: what this mode wants different. fog: [near,far]
 late(){const M=this.M,G=this.game,f=G.scene.fog,u=G.sky.material.uniforms;if(!this.on||!M)return;if(u.uGalaxy.value)u.uGalaxy.value=0;
  if(M.fog){if(!this.fg||f.far!==M.fog[1])this.fg=[f.near,f.far];f.near=M.fog[0];f.far=M.fog[1]}else this.unfog();if(M.late)try{M.late(this,G,this.set,u)}catch(e){if(!this.bad){this.bad=1;console.error(e)}}
  if(this.sk){this.sk=0;if(M.late&&!M.in&&G.skyBake)G.skyBake.refresh()}}   // the sky of this mode, all sides at once
 unfog(){if(this.fg){const f=this.game.scene.fog;f.near=this.fg[0];f.far=this.fg[1];this.fg=null}}
 // the hero wears what your profile wears
 hero(){const A=this.game.app,k=artKey(A.profile.char,A.cos);if(k===this.key)return;this.key=k;if(this.a)this.a.free();const a=this.a=new Actor(this.game.scene,k,1.28);a.arm=new THREE.Group();a.arm.position.set(.52,.72,.14);a.p.add(a.arm);const hw=this.M?(typeof this.M.hold==='function'?this.M.hold():this.M.hold):0;if(hw>=0)try{const m=makeWeaponModel(hw,2);m.scale.setScalar(1.35);m.rotation.y=-Math.PI/2;a.arm.add(m)}catch(e){}a.kick(5)}
 poke(){if(!this.a||this.party&&this.party.on)return;this.a.kick(-6.5);this.hop=0;this.game.audio.play('jump');}
 // v117: the far side of the island cannot be seen from the dock, so it is not drawn while you are in the lobby. Everything comes back when you leave
 trim(on){if(!on){for(const o of this.cut||[])o.visible=true;this.cut=null;return}const L=this.cut=[],c=this.at(0,2,6),s=new THREE.Sphere(),skip=new Set([this.g,this.a&&this.a.g,this.game.dynamic]);const go=o=>{if(!o.visible||skip.has(o))return;if((o.isMesh||o.isPoints)&&o.frustumCulled&&o.geometry){const b=o.isInstancedMesh?(o.boundingSphere||(o.computeBoundingSphere(),o.boundingSphere)):(o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere));if(b&&b.radius<140){s.copy(b).applyMatrix4(o.matrixWorld);if(s.center.distanceTo(c)-s.radius>345){o.visible=false;L.push(o);return}}}for(const k of o.children)go(k)};this.game.scene.updateMatrixWorld();go(this.game.scene)}
 show(v){if(this.on===v)return;this.on=v;if(!v){if(this.party)this.party.show(false);this.room(false);this.unfog();this.game.sky.material.uniforms.uGalaxy.value=0;this.wv=this.wd=this.wh=0;if(this.veil){this.veil._v=0;this.veil.style.opacity=0}}try{this.trim(v)}catch(e){console.error(e)}this.g.visible=v;if(v)this.fresh=1;if(this.a){this.a.on=v;this.a.g.visible=this.a.sh.visible=v}if(!v)this.lamp.intensity=0}
 frame(dt){
  const pt=this.game.app.inParty();if(pt&&!this.party)this.party=new PartyDock(this);this.show(true);this.mode(dt,this.fresh);if(this.M.in&&(this.fresh||++this.rn===2||this.rn%90===20))this.room(true);this.fresh=0;if(this.party&&!!this.party.on!==pt){this.party.show(pt);if(!pt)this.party.clear();else this.party.sync();if(this.a){this.a.on=!pt;this.a.g.visible=this.a.sh.visible=!pt}}
  if(pt&&this.party.gm!==this.gm){this.party.clear();this.party.sync()}if(!pt)this.hero();const t=this.t+=dt;KT.value=t%3600;const a=this.a,g=this.game,c=g.camera,asp=c.aspect;
  const W3=(x,y,z)=>this.g.localToWorld(new THREE.Vector3(x,y,z));this.g.updateMatrixWorld();
  this.px=(this.px||0)+(this.mx-(this.px||0))*Math.min(1,dt*3);this.py=(this.py||0)+(this.my-(this.py||0))*Math.min(1,dt*3);
  // out on the water, a little to one side: the dock, the shore behind it, and room for the menu
  if(!pt){const tall=asp<.8,k=tall?1.28:1,P=W3(-4.5+this.px*.35+Math.sin(t*.21)*.12,2.35-this.py*.16+Math.sin(t*.33)*.05,3.2+7.3*k),T=W3(-.12,tall?2.0:2.62,2.2);c.position.copy(P);c.up.set(0,1,0);c.lookAt(T);c.fov=tall?52:asp<1.5?46:42;c.updateProjectionMatrix()}
  if(!pt){const h=W3(.1,1.1,2.5);let y=0;if(this.hop!==undefined){this.hop+=dt;const u=this.hop/.62;if(u<1)y=Math.sin(u*Math.PI)*1.15;else{this.hop=undefined;a.kick(6);g.fx.ring(h,1.6,'#ffffff',.35)}}
  a.at(h.x,h.y+y,h.z);a.ground=h.y;a.idle(t);a.view('front',1);a.arm.rotation.z=.22+.04*Math.sin(t*2.2)}
  const e=g.sunEl===undefined?40:g.sunEl,n=clamp((4-e)/12,0,1),b=(1-.32*n)*(this.M.dim||1);if(this.pop<1){this.pop=Math.min(1,this.pop+dt*2.2);const u=this.pop,q=1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2);this.set.g.scale.set(1,Math.max(.01,q),1)}try{this.M.tick(t,dt,this,this.set)}catch(err){if(!this.bad){this.bad=1;console.error(err)}}const lit=this.set.lit||[b*(1-.04*n),b,b*(1+.10*n)];if(pt)this.party.frame(dt,lit,n);else a.step(dt,c,lit);
  this.lamp.color.set(this.M.lamp||'#ffb35c');this.lamp.intensity=(this.lampK===undefined?1:this.lampK)*26*n*(1+.06*Math.sin(t*9)*Math.sin(t*5.3));this.lampM.color.set(n>.3?'#ffe2a0':'#d9c9a0');
  for(let i=0;i<2;i++){const p=this.pool[i],l=this.set.ls[i];p.intensity=l?l.intensity:0;if(l){p.position.copy(l.position);p.color.copy(l.color);p.distance=l.distance;p.decay=l.decay}}
  {const l=pt&&this.party.li,p=this.lamp;p.position.set(...(l?l.position.toArray():[-1.9,3.6,4.1]));p.distance=l?l.distance:14;p.decay=l?l.decay:1.6;if(l){p.color.copy(l.color);p.intensity=l.intensity*(this.lampK===undefined?1:Math.max(.5,this.lampK))}}
  const wy=g.world.water.position.y;this.boat.position.y=wy+.14+Math.sin(t*1.1)*.05;this.boat.rotation.z=Math.sin(t*.9)*.035;this.boat.rotation.x=Math.sin(t*.7+1)*.02;
  if(R()<dt*.5){const p=W3(-9+R()*20,0,-2+R()*8);g.fx.ring(p,1.2,'#dff4ff',.9)}
  if(dt>0)g.fx.update(dt)}
}
