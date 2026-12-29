// v120: the two films of the Kraken, shot on the real map with the real monster (kraken.js), while the match stands still for everybody (boss.js).
//  in  12.4 s  the square trembles · light in the cracks · the ground bursts · arms over the rooftops · the head · the eye opens · the roar and its name
//  out  7.6 s  the last blow · light breaks out of its skin · the arms fall one by one · silence · it goes up · what it leaves behind
import * as THREE from 'three';
import * as W from './world.js';
import {MapFilm} from './finalfilm.js';
import {clamp,lerp,sm,seg,out,inn,V,TAU} from './film.js';
import {POSE,KU} from './kraken.js';
import {makeWeaponModel} from './shared.js';
import {WEAPONS} from './data.js';
import {pillar} from './boss.js';
const R=Math.random;
export const BLEN={in:12.4,out:7.6};
export class BossFilm extends MapFilm{
 constructor(g,J,K){J.ents=[];J.look='blue';super(g,J,{x:16,z:32});this.K=K;this.o.y=K.y;this.lo=K.lo;this.arr=[];this.rocks=[];K.g.visible=true;this.water=K.crater.userData.water}
 end(){for(const r of this.rocks)r.m.removeFromParent();this.rocks.length=0;if(this.sw){this.sw.removeFromParent();this.sw=null}if(this.pil){this.pil.removeFromParent();this.pil=null}KU.uDim.value=1;KU.uHurt.value=0;const K=this.K;K.head.set(.7,0,0,.3);for(const a of K.arms)a.busy=0;super.end()}
 // the monster: all heights are metres above the square
 head(y,yaw=0,rx=0,rz=0,x=0,z=0){const g=this.K.head.g;g.position.set(this.o.x+x,this.o.y+y,this.o.z+z);g.rotation.set(rx,yaw,rz)}
 look(x,y,z){const H=this.K.head,q=V(this.o.x+x,this.o.y+y,this.o.z+z);H.g.updateMatrixWorld();H.eye.worldToLocal(q);q.normalize();q.z=Math.max(q.z,.5);H.eyeM.uniforms.uL.value.copy(q.normalize())}
 base(i,an,r=8.2){const a=this.K.arms[i];a.an=an;a.b.x=this.o.x+Math.cos(an)*r;a.b.z=this.o.z+Math.sin(an)*r;a.b.y=this.o.y;return a}
 // geyser, stones, dust
 geyser(x,z,n,h,c='#dff6ff'){const o=this.o;n*=this.lo?.4:1;for(let i=0;i<n;i++){const a=R()*TAU,s=R()*4;this.fx.emit(o.x+x+Math.cos(a)*s*.6,o.y+.3,o.z+z+Math.sin(a)*s*.6,Math.cos(a)*s*1.6,h*(.5+R()*.7),Math.sin(a)*s*1.6,R()<.7?c:'#8fdcff',1.4+R()*.9,15,.35+R()*.45,.1,.1,.9);if(i%4===0)this.fx.puff(o.x+x+Math.cos(a)*s,o.y+.6,o.z+z+Math.sin(a)*s,Math.cos(a)*s,h*.35*(.5+R()),Math.sin(a)*s,'#e8f8ff',1.6,1.8,2.6,.55,4,1.2)}}
 burstRocks(n){const G=[new THREE.DodecahedronGeometry(1,0),new THREE.BoxGeometry(1.6,.6,1.3)],M=['#5a5d66','#6d6a64','#4a4640','#7b6f5e'].map(c=>new THREE.MeshLambertMaterial({color:c,flatShading:true}));n=this.lo?n*.45|0:n;for(let i=0;i<n;i++){const m=new THREE.Mesh(G[i%2],M[i%4]),a=R()*TAU,s=6+R()*18,k=.35+R()*1.5;m.scale.setScalar(k);m.castShadow=!this.lo;m.position.set(this.o.x+Math.cos(a)*R()*8,this.o.y+.4,this.o.z+Math.sin(a)*R()*8);this.g.add(m);this.rocks.push({m,v:V(Math.cos(a)*s,14+R()*22,Math.sin(a)*s),w:V(R()*7-3,R()*7-3,R()*7-3)})}}
 stepRocks(dt){for(const r of this.rocks){r.v.y-=26*dt;r.m.position.addScaledVector(r.v,dt);r.m.rotation.x+=r.w.x*dt;r.m.rotation.y+=r.w.y*dt;const y=W.H(r.m.position.x,r.m.position.z)+.2;if(r.m.position.y<y&&r.v.y<0){r.m.position.y=y;r.v.y*=-.25;r.v.x*=.5;r.v.z*=.5;r.w.multiplyScalar(.4);if(!r.d&&this.J.t>0){r.d=1;this.fx.dust(r.m.position.x,y,r.m.position.z,4,3)}}}}
 name(t,s,c='#c98bff',c2='#f0dcff',c3='#2a0a5a'){const n=this.say('<b></b><small></small>','ti');n.style.cssText=`--y:12vh;--c:${c};--c2:${c2};--c3:${c3}`;n.firstChild.textContent=t;n.lastChild.textContent=s;return n}
 fade(){for(const e of this.el.children)e.classList.add('out')}
 draw(t,dt){const J=this.J,L=SH[J.k];let i=0;while(i<L.length-1&&t>=L[i+1].t)i++;const S=L[i],lt=t-S.t,end=(L[i+1]||{t:BLEN[J.k]}).t;this.ev=(x,fn)=>{if(this.last<x&&lt>=x)fn()};this.dt=dt;const K=this.K;K.T=(K.T||0)+dt;KU.uT.value=K.T;
  if(i!==this.i){this.i=i;this.last=-1;this.shk=0;this.lines=0;this.bars(1);if(S.in)S.in(this,J,K)}
  S.run(this,K,t,clamp(lt/(end-S.t),0,1),dt,lt);this.last=lt;this.stepRocks(dt);KU.uHurt.value=Math.max(0,KU.uHurt.value-dt*2.4);K.light.position.set(this.o.x,this.o.y+10,this.o.z+15);K.light.intensity=J.k==='in'&&t>4?80:J.k==='out'&&t<4.3?70:0;K.light.color.set(J.k==='in'?'#b59aff':'#ffd9a0');
  const c=this.cam,l=this.lk;this.shk=Math.max(0,this.shk-dt*1.5);const q=this.shk*this.shk;c.up.set(0,1,0);c.position.x+=Math.sin(t*71)*q*.45;c.position.y+=Math.sin(t*83+1)*q*.45;c.lookAt(l.x+Math.sin(t*53)*q*.6,l.y+Math.cos(t*61)*q*.6,l.z);if(this.roll)c.rotateZ(this.roll);c.updateProjectionMatrix();c.updateMatrixWorld();
  this.white=Math.max(0,this.white-dt*this.wv);this.d.wh.style.opacity=Math.min(1,this.white).toFixed(3);this.lines=Math.max(0,this.lines-dt*2.2);this.d.ln.style.opacity=this.calm?0:this.lines.toFixed(3);if(dt>0)this.fx.update(dt)}
}
const AN=[.2,.72,2.42,2.94,3.6,4.35,5.1,5.75];
const hide=F=>{const K=F.K;for(let i=0;i<8;i++){POSE.hide(F.base(i,AN[i]),K.arms[i].b,K.arms[i].an);K.arms[i].snap();K.arms[i].step(0,0)}};
// how far each arm is up, one after the other
const rise=(F,K,t0,t,dt,gap=.13)=>{for(let i=0;i<8;i++){const a=F.base(i,AN[i]),j=(i*3)%8,k=out((t-t0-j*gap)/.55);if(k<=0){POSE.hide(a,a.b,a.an);a.step(dt,0)}else{POSE.idle(a,a.b,a.an,a.h*(1.15+.35*Math.sin(Math.min(1,k)*3.14)),K.T*1.3,k,.30);a.step(dt,k<1?24:9)}}};
const SH={in:[
 // it begins with a puddle that will not lie still
 {t:0,in(F,J,K){F.flash(1,'#000');F.wv=1.6;hide(F);K.head.g.position.y=-60;K.crater.visible=false;K.cracks.material.uniforms.uK.value=.35;F.snd('heart',1.4);F.snd('wave',.35)},
  run(F,K,t,u,dt){const k=sm(u);F.shot(lerp(-17,-14,k),lerp(.5,.75,k),lerp(15,12.6,k),2,lerp(1.2,.7,k),0,lerp(44,38,k),.03);K.cracks.material.uniforms.uK.value=lerp(.35,.55,k);
   for(const x of[.35,.95,1.45])F.ev(x,()=>{F.snd('boom',.5+x*.4);F.snd('heart',1.6);F.shake(.28+x*.25);for(let i=0;i<9;i++){const a=R()*TAU,r=R()*14;F.fx.dust(F.o.x+Math.cos(a)*r,F.o.y+.1,F.o.z+Math.sin(a)*r,3,1.6);F.fx.burst(F.o.x+Math.cos(a)*r,F.o.y+.15,F.o.z+Math.sin(a)*r,4,4+x*3,'#8a867c',.7,14)}});if(R()<dt*40){const a=R()*TAU,r=R()*13;F.fx.emit(F.o.x+Math.cos(a)*r,F.o.y+.1,F.o.z+Math.sin(a)*r,0,2.5+R()*4,0,'#9fe8ff',1,3,.12,0,0,.9)}}},
 // from above: the light runs outward through the cracks, and something moves under them
 {t:2.0,in(F){F.snd('swell',1.2);F.snd('kraken',.6);F.flash(.35,'#9fe8ff')},
  run(F,K,t,u,dt){const k=sm(u);F.shot(lerp(3,-2,k),lerp(44,33,k),lerp(9,6,k),0,0,0,lerp(56,50,k),lerp(.3,-.05,k));K.cracks.material.uniforms.uK.value=lerp(.5,1.02,out(u));F.shake(.10+.25*u);if(R()<dt*70){const a=R()*TAU,r=R()*24*u;F.fx.emit(F.o.x+Math.cos(a)*r,F.o.y+.2,F.o.z+Math.sin(a)*r,0,6+R()*8,0,R()<.5?'#bff4ff':'#c98bff',.8,2,.3,0,0,.9)}F.ev(1.15,()=>{F.snd('heart',1.8);F.lines=.6});F.black(u>.93?(u-.93)/.07:0)}},
 // silence, then the ground goes up
 {t:3.55,in(F){F.black(1);F.snd('heart',2)},run(F,K,t,u,dt){F.black(1);F.shot(0,2,30,0,6,0,55)}},
 {t:3.95,in(F,J,K){F.black(0);F.flash(1.1);F.wv=3.2;F.snd('expl',1.6);F.snd('dlBoom',1.4);F.snd('boom',1.5);F.snd('splash',1.4);F.shake(1.5);F.lines=1;K.crater.visible=true;F.burstRocks(70);F.geyser(0,0,420,34);F.fx.explosion(V(F.o.x,F.o.y+1,F.o.z),9,'#9fe0ff');for(let i=0;i<4;i++)F.fx.ring(V(F.o.x,F.o.y+.5,F.o.z),12+i*9,i%2?'#ffffff':'#8fe0ff',.6+i*.15)},
  run(F,K,t,u,dt,lt){const k=out(u);F.shot(lerp(13,17,k),lerp(1.1,1.6,k),lerp(23,27,k),0,lerp(4,13,k),0,lerp(74,62,k),lerp(-.12,.02,k));rise(F,K,.12,lt,dt);F.water.uK.value=1;if(u<.55)F.geyser((R()-.5)*8,(R()-.5)*8,60*dt*6,24);for(let j=0;j<8;j++)F.ev(.12+j*.13,()=>{const a=AN[(j*3)%8];F.geyser(Math.cos(a)*8,Math.sin(a)*8,26,20);F.snd('splash',.9);F.snd('dlWhoosh',.8);F.shake(.5)})}},
 // one of them comes down on the camera
 {t:5.75,in(F,J,K){F.snd('kraken',.8)},
  run(F,K,t,u,dt,lt){rise(F,K,-9,lt,dt);const a=F.base(1,1.0),hit=.78;if(u<hit)POSE.wind(a,a.b,a.an,24,K.T);else POSE.reach(a,a.b,V(F.o.x+9.6,F.o.y+.9,F.o.z+22.5),K.T,5);a.step(dt,u<hit?8:42);const k=sm(u);F.shot(10.5,lerp(1.7,1.5,k),30,lerp(4,8,k),lerp(11,4,out(seg(u,.6,1))),6,lerp(62,66,k),lerp(.02,-.08,k));F.ev(1.0,()=>{F.snd('dlWhoosh',1.4)});F.ev(1.18,()=>{F.snd('slam',1.8);F.snd('expl',1);F.shake(1.6);F.flash(.8);F.black(0);F.dust(9.6,22,18,7)});if(u>.93)F.black(clamp((u-.93)*20,0,1))}},
 // it rises: water runs off a mountain, the eye is shut
 {t:7.1,in(F,J,K){F.black(0);F.flash(.3,'#000');F.wv=2;F.snd('wave',1.5);F.snd('titan',.7);K.head.set(0,0,0,.3)},
  run(F,K,t,u,dt,lt){rise(F,K,-9,lt,dt);const k=sm(u*1.05),y=lerp(-13,7.4,k);F.head(y,.0,lerp(.35,.05,k),Math.sin(t*2)*.03);K.head.set(0,0,0,.3);F.shot(lerp(5,1.6,k),lerp(3,6.4,k),lerp(26,17.5,k),0,lerp(2,8.6,k),4,lerp(56,46,k),lerp(.06,0,k));F.shake(.18*(1-u));F.water.uK.value=.8;const n=(F.lo?90:240)*dt;for(let i=0;i<n;i++){const a=R()*3.14,r=7.6+R(),h=y+R()*13-2;if(h<0)continue;F.fx.emit(F.o.x+Math.cos(a)*r,F.o.y+h,F.o.z+Math.sin(a)*r*.9,Math.cos(a)*1.5,-1,Math.sin(a)*1.5,'#dff6ff',.9,13,.2+R()*.25,0,0,.8)}if(R()<dt*8)F.geyser((R()-.5)*14,(R()-.5)*8+4,10,7);F.ev(1.5,()=>F.snd('heart',2));F.ev(1.95,()=>F.snd('heart',2))}},
 // it opens
 {t:9.2,in(F,J,K){F.snd('dlCut',.7);F.snd('swell',1);F.flash(.3,'#ffb01e')},
  run(F,K,t,u,dt,lt){rise(F,K,-9,lt,dt);F.head(7.4,0,.05);const o=lt<.16?0:out((lt-.16)/.34)*1.15;K.head.set(o,0,0,lerp(1,.02,sm(seg(u,.42,.62))));const lk=lt<.75?[Math.sin(lt*9)*9,6,26]:[1.3,8.6,22];F.look(...lk);const k=out(u);F.shot(lerp(1.6,.6,k),lerp(7.4,8.4,k),lerp(14.2,12.4,k),0,8.5,5,lerp(46,40,k),lerp(0,-.05,k));F.ev(.16,()=>{F.snd('dlFinal',.9);F.snd('squish',1.5);F.shake(.5);F.lines=.8;F.flash(.35,'#ffd27a')});F.ev(.72,()=>{F.snd('dlDraw',1);F.lines=.5})}},
 // the roar
 {t:10.35,in(F,J,K){F.flash(.9);F.snd('kraken',1.6);F.snd('titan',1.4);F.snd('horn',1);F.snd('thunder',1);F.shake(1.3);F.lines=1;F.name('The Kraken','Take it down together');for(let i=0;i<4;i++)F.fx.ring(V(F.o.x,F.o.y+.6,F.o.z),12+i*4,i%2?'#c98bff':'#ffffff',.5+i*.2)},
  run(F,K,t,u,dt,lt){for(let i=0;i<8;i++){const a=F.base(i,AN[i]);POSE.idle(a,a.b,a.an,a.h*1.45,K.T*2.4,1,.20);a.step(dt,11)}const j=Math.sin(Math.min(1,u*1.15)*3.14);F.head(7.4+1.6*j,Math.sin(t*31)*.03,-.38*j,Math.sin(t*27)*.03);K.head.set(1.15,Math.min(1,u*7)*(u>.8?1-(u-.8)*4:1),0,.05);const k=out(u);F.shot(lerp(2,3.4,k),lerp(2.4,1.7,k),lerp(23,29,k),0,lerp(8,10.4,k),0,lerp(54,62,k),lerp(.04,-.02,k));F.lines=Math.max(F.lines,.65*(1-u));F.shake(.45*(1-u));if(u<.8){const E=K.head.mouth.getWorldPosition(V(0,0,0));for(let i=0;i<(F.lo?4:10);i++)F.fx.emit(E.x+(R()-.5)*2,E.y+(R()-.5)*2,E.z+1,(R()-.5)*16,(R()-.2)*10,18+R()*18,R()<.6?'#cfeeff':'#c98bff',.8,6,.25+R()*.3,0,.3,.9)}F.ev(1.72,()=>F.fade());if(u>.93)F.white=Math.max(F.white,(u-.93)*15)}}],

out:[
 {t:0,in(F,J,K){F.flash(1.1);F.wv=2.6;F.snd('dlFinal',1.4);F.snd('dlCut',1.2);F.snd('kraken',1.2);F.shake(1);F.lines=1;KU.uHurt.value=1;K.crater.visible=true},
  run(F,K,t,u,dt,lt){for(let i=0;i<8;i++){const a=F.base(i,AN[i]);POSE.wind(a,a.b,a.an,a.h*1.1,K.T*1.4);a.step(dt,8)}F.head(7.4+Math.sin(t*40)*.12,Math.sin(t*33)*.05,-.25,Math.sin(t*21)*.08);K.head.set(1.15,.6+.4*Math.sin(t*30),0,0);F.look(Math.sin(t*22)*12,8,20);const k=out(u);F.shot(lerp(-9,-6.5,k),lerp(5,6.4,k),lerp(20,17,k),0,8.4,3,lerp(58,50,k),lerp(-.16,-.05,k));if(R()<dt*24)crack(F,K)}},
 {t:1.35,in(F){F.snd('dlClash',1);F.lights=0},
  run(F,K,t,u,dt,lt){for(let i=0;i<8;i++){const a=F.base(i,AN[i]),q=lt-((i*5)%8)*.2;if(q<0){POSE.wind(a,a.b,a.an,a.h,K.T)}else POSE.flat(a,a.b,a.an,20,K.gy,.8);a.step(dt,q<0?8:15);F.ev(((i*5)%8)*.2+.24,()=>{F.snd('slam',1);F.shake(.55);const c=Math.cos(a.an),s=Math.sin(a.an);for(let j=0;j<4;j++)F.dust(c*(10+j*5),s*(10+j*5),5,4)})}
   F.head(lerp(7.4,6.4,u),Math.sin(t*3)*.2,Math.sin(t*5)*.15,Math.sin(t*4)*.12);K.head.set(lerp(1.1,.5,u),.4,lerp(0,.6,u),.2);KU.uHurt.value=Math.max(KU.uHurt.value,.25+.25*Math.sin(t*24)*u);const a=lerp(.5,1.5,sm(u)),r=lerp(33,29,u);F.shot(Math.sin(a)*r,lerp(5,9,u),Math.cos(a)*r,0,5.5,0,56,lerp(-.03,.04,u));if(R()<dt*(8+30*u))crack(F,K);F.shake(.12)}},
 // it knows
 {t:3.15,in(F){F.hush();F.snd('heart',1.6)},
  run(F,K,t,u,dt){for(let i=0;i<8;i++){const a=F.base(i,AN[i]);POSE.flat(a,a.b,a.an,20,K.gy,.8);a.step(dt,6)}const k=sm(u);F.head(lerp(6.2,5.6,k),0,lerp(.12,.24,k));K.head.set(lerp(.8,.0,sm(seg(u,.45,1))),.1,lerp(.2,1,k),.9);F.look(0,7,24);F.shot(lerp(.8,.2,k),lerp(6.6,6.9,k),lerp(14.5,12.6,k),0,6.7,5,lerp(42,38,k),0);KU.uHurt.value=k*.9;F.ev(.7,()=>F.snd('heart',1.6));if(R()<dt*40)crack(F,K);if(u>.8)F.white=Math.max(F.white,(u-.8)*5.2)}},
 {t:4.35,in(F,J,K){F.wv=1.5;F.flash(1.5);F.snd('expl',1.8);F.snd('dlBoom',1.6);F.snd('boom',1.6);F.snd('splash',1.4);F.shake(1.8);F.lines=1;K.head.g.position.y=-90;hide(F);F.burstRocks(46);F.geyser(0,0,460,40,'#e9d6ff');for(let i=0;i<5;i++)F.fx.ring(V(F.o.x,F.o.y+2,F.o.z),14+i*11,['#ffffff','#ffd23d','#c98bff'][i%3],.6+i*.2);for(let i=0;i<5;i++)F.fx.burst(F.o.x,F.o.y+7,F.o.z,60,14+i*7,['#c98bff','#ffd23d','#ffffff','#7fe4ff'][i%4],2,8);F.fx.explosion(V(F.o.x,F.o.y+5,F.o.z),14,'#c98bff')},
  run(F,K,t,u,dt){const k=out(u);F.shot(lerp(6,9,k),lerp(2,3,k),lerp(31,38,k),0,lerp(6,12,k),0,lerp(60,56,k),0);F.water.uK.value=1-u;const n=(F.lo?30:90)*dt;for(let i=0;i<n;i++)F.fx.emit(F.o.x+(R()-.5)*34,F.o.y+18+R()*9,F.o.z+(R()-.5)*30,0,-3,0,['#ffd23d','#c98bff','#7fe4ff'][R()*3|0],2.4,3,.22,0,.4,1)}},
 // the sword of the deep comes down out of the light
 {t:5.55,in(F,J,K){F.flash(.4,'#b8fff6');F.snd('swell',1.1);const i=WEAPONS.findIndex(w=>w.abyss);if(i>0){F.sw=makeWeaponModel(i,5);F.sw.scale.setScalar(6);F.g.add(F.sw)}F.name('Kraken defeated',top(F,J),'#2ef2e0','#dffffb','#04434a')},
  run(F,K,t,u,dt,lt){const d=inn(seg(lt,.05,.62)),y=lerp(34,2.2,d);if(F.sw){F.sw.position.set(F.o.x,F.o.y+y,F.o.z);F.sw.rotation.set(Math.PI/2,0,lt<.62?lt*22:.62*22+(lt-.62)*.5)}F.ev(.62,()=>{F.snd('dlClash',1.4);F.snd('dlBoom',1);F.shake(.9);F.flash(.6,'#b8fff6');F.geyser(0,0,90,14,'#8ffcf0');F.fx.ring(V(F.o.x,F.o.y+.5,F.o.z),12,'#2ef2e0',.7);F.pil=pillar('#2ef2e0');F.pil.position.set(F.o.x,F.o.y+45,F.o.z);F.pil.scale.set(1.1,90,1.1);F.pil.material.uniforms.k.value=.55;F.g.add(F.pil)});const k=out(u);F.shot(lerp(-5.5,-3,k),lerp(2.8,3.4,k),lerp(17,13.5,k),0,lerp(8,4.9,k),0,lerp(56,46,k),lerp(.05,0,k));if(lt>.62&&R()<dt*50){const a=R()*TAU;F.fx.emit(F.o.x+Math.cos(a)*2.4,F.o.y+R()*2,F.o.z+Math.sin(a)*2.4,-Math.sin(a)*2,2+R()*3,Math.cos(a)*2,R()<.5?'#2ef2e0':'#c98bff',1.2,-1,.14,0,0,1)}F.ev(1.75,()=>F.fade());if(u>.93)F.white=Math.max(F.white,(u-.93)*15)}}]};
function top(F,J){const q=J.top&&J.top[0]&&F.game.ents.get(J.top[0][0]);return q?'Most damage: '+(q===F.game.me?'You':q.name):'Its weapon is up for grabs'}
// a line of light that breaks out of its skin
function crack(F,K){const g=K.head.g.position,a=R()*TAU,h=R()*12-3,r=7.4*Math.sqrt(Math.max(.1,1-((h-1)/13)**2)),x=g.x+Math.cos(a)*r,y=g.y+h,z=g.z+Math.sin(a)*r;for(let i=0;i<(F.lo?6:14);i++)F.fx.emit(x,y,z,Math.cos(a)*(8+R()*16),(R()-.3)*9,Math.sin(a)*(8+R()*16),R()<.5?'#ffffff':'#ffd98a',.5+R()*.4,2,.3+R()*.3,-.2,0,1);KU.uHurt.value=Math.min(1,KU.uHurt.value+.12)}
