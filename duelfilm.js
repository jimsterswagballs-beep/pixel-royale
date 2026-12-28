// v101: the Starfall Katana duel, filmed on the stage in film.js. Times are seconds of the duel's own clock (duel.js):
//  .5 arrival under the galaxy · 1.8 hand on the hilt · 2.3 the other one · 2.7 the run · 3.1 FIRST BLOW · 3.55 the exchange, the camera circling
//  4.25 up in the air · 5.0 SECOND BLOW, down into the sea · 5.45 a quiet evening · 7.3 the star comes down into the sword · 7.95 against the moon
//  8.6 black, one line of light · 9.1 THE CUT: the picture itself comes apart · 9.6 back to back · 10.15 it lands · 10.8 end
import * as THREE from 'three';
import {clamp,lerp,sm,seg,out,inn,V,TAU,back} from './film.js';
import {put} from './cutset.js';
import {finisherFrame,finisherEnd} from './finisher.js';
const R=Math.random,EA='#7fc8ff',DA='#1b2f9c',EB='#ff6a8a',DB='#7a1030';
export const FILM_IN=.5,CUT=9.1,FILM_OUT=10.86;
export const MOON=V(.1,.33,-1).normalize();
// shards of dark crystal standing in the water around the ring, with a light inside
export function shards(){const g=new THREE.Group(),m=back(new THREE.MeshLambertMaterial({color:'#141b48',emissive:'#050a26',flatShading:true})),e=back(new THREE.MeshBasicMaterial({color:new THREE.Color('#5fb0ff').multiplyScalar(1.5)}));for(let i=0;i<26;i++){const a=i/26*TAU+Math.sin(i*7)*.1,r=17+((i*53)%17),h=2+((i*31)%11)*.75;const q=new THREE.Mesh(new THREE.OctahedronGeometry(1,0),i%6?m:e);q.scale.set(.5+h*.09,h,.5+h*.09);q.position.set(Math.cos(a)*r,h*.35,Math.sin(a)*r);q.rotation.set(Math.sin(i*3)*.16,i,Math.cos(i*5)*.16);g.add(q)}return g}
function pier(){const g=new THREE.Group(),w=['#a8764a','#986840','#b58356'].map(c=>new THREE.MeshLambertMaterial({color:c})),d=new THREE.MeshLambertMaterial({color:'#6a4628'});for(let i=0;i<15;i++)put(g,new THREE.BoxGeometry(6.4,.2,.62),w[i%3],0,.5,3.2+i*.66);for(const x of[-2.9,2.9])for(const z of[3.3,7,10.8])put(g,new THREE.CylinderGeometry(.17,.2,3,8),d,x,-.2,z);
 const bowl=new THREE.MeshLambertMaterial({color:'#fff6e6',side:THREE.DoubleSide});put(g,new THREE.SphereGeometry(.34,18,8,0,TAU,Math.PI/2,Math.PI/2),bowl,0,.95,3.6);[['#ff5a4a',-.13,0],['#ffb02e',.14,.02],['#8ad04a',0,-.13],['#ff8ab8',.02,.13]].forEach(([c,x,z])=>put(g,new THREE.SphereGeometry(.14,12,9),new THREE.MeshLambertMaterial({color:c}),x,1.02,3.6+z));return g}
function lolly(c){const g=new THREE.Group();const b=put(g,new THREE.CapsuleGeometry(.1,.2,6,12),new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.18}),0,.3,0);b.scale.z=.55;put(g,new THREE.BoxGeometry(.045,.26,.03),new THREE.MeshLambertMaterial({color:'#ecd2a0'}),0,.02,0);return g}

const SH=[
 {t:.5,in(F){F.reset('star');F.U.uMoonR.value=.3;F.U.uMoon.value.copy(MOON);F.obj('shards',shards);F.flash(1);F.snd('swell',.8);F.meteor(-.9,.75,-.1,.42,1.1,.012,1.1)},
  run(F,A,B,t,u,dt){const k=sm(u);F.shot(lerp(-7,-2.2,k),lerp(9.5,1.0,k),lerp(27,17.5,k),0,lerp(6,2.3,k),0,lerp(62,46,k),lerp(-.09,0,k));A.at(-5.2,0,0);B.at(5.2,0,0);F.face(A,1,0);F.face(B,-1,0);A.idle(t);B.idle(t+1);A.arm.rotation.z=-.95;B.arm.rotation.z=-.95;
   F.ev(.02,()=>{F.ripple(-5.2,0,.7);F.ripple(5.2,0,.7)});F.ev(.55,()=>{F.lab(F.d.a,'l','#7fc8ff');F.snd('dlWhoosh',.7)});F.ev(.72,()=>{F.lab(F.d.b,'r','#ff7a96')});if(R()<dt*24)F.motes(1,26,.2,R()<.7?'#9fd0ff':'#ffffff')}},
 {t:1.8,in(F){F.unlab();F.snd('dlDraw',1)},
  run(F,A,B,t,u,dt){const k=out(u);A.at(-5.2,0,0);B.at(5.2,0,0);A.idle(t*.6);F.shot(-5.2+lerp(2.3,1.95,k),1.15,lerp(2.6,2.2,k),-5.05,1.2,0,lerp(48,42,k),lerp(.05,.09,k));F.face(A,1,.6);A.sy=lerp(1,.93,k);A.arm.rotation.z=lerp(-2.4,.62,out(seg(u,.25,.6)));B.arm.rotation.z=-.95;
   F.ev(.17,()=>{A.kick(-2.4);const p=A.tipP||V(-4,2,0);F.fx.burst(p.x,p.y,p.z,26,3,'#ffffff',.5,0);F.flash(.35,'#bfe0ff');F.ripple(-5.2,0,1)});F.fx.emit(-5.2+(R()-.5)*3,R()*2.4,(R()-.5)*2,1.4,.5,0,'#7fc8ff',.8,0,.05,0,.1,.8)}},
 {t:2.26,in(F){F.snd('dlDraw',.8)},
  run(F,A,B,t,u,dt){const k=out(u);A.at(-5.2,0,0);B.at(5.2,0,0);B.idle(t*.6);F.shot(5.2-lerp(2.3,1.95,k),1.0,lerp(2.6,2.15,k),5.05,1.22,0,lerp(48,41,k),lerp(-.05,-.1,k));F.face(B,-1,.6);B.sy=lerp(1,.92,k);B.arm.rotation.z=lerp(-2.4,.62,out(seg(u,.2,.55)));
   F.ev(.14,()=>{B.kick(-2.4);const p=B.tipP||V(4,2,0);F.fx.burst(p.x,p.y,p.z,26,3,'#ffd0dc',.5,0);F.flash(.3,'#ffc0d0');F.ripple(5.2,0,1)});F.fx.emit(5.2+(R()-.5)*3,R()*2.4,(R()-.5)*2,-1.4,.5,0,'#ff7a96',.8,0,.05,0,.1,.8)}},
 {t:2.7,in(F){F.snd('dlWhoosh',1);F.snd('jet',.5)},
  run(F,A,B,t,u,dt){const k=u*u*.35+u*.65,x=lerp(5.2,.72,k);A.at(-x,0,0);B.at(x,0,0);F.shot(lerp(-1.8,0,u),lerp(.42,.95,u),lerp(7.6,5.4,u),0,1.15,0,lerp(64,56,u),lerp(-.05,.04,u));F.face(A,1,0);F.face(B,-1,0);A.run(t,1.9,.6);B.run(t+.1,1.9,.6);A.rz=-.3;B.rz=.3*-1;A.arm.rotation.z=lerp(-2.5,-2.9,u);B.arm.rotation.z=lerp(-2.5,-2.9,u);F.P.uLines.value=.55*u;
   F.acc=(F.acc||0)+dt*70;while(F.acc>1){F.acc--;F.spray(-x-.4,0,1,4,-1.2);F.spray(x+.4,0,1,4,1.2)}if(R()<dt*20){F.ripple(-x,0,.35);F.ripple(x,0,.35)}}},
 // the blades meet
 {t:3.1,in(F,A,B){F.bang(0,1.35,0,1.25,'#bfe4ff');F.ink(.17,1);F.snd('dlClash',1.3);F.snd('dlBoom',1.1);F.snd('boom',.6);A.kick(5);B.kick(5);F.slash(V(-.1,1.35,.3),.9,3.4,'#5aa8ff');F.slash(V(.1,1.35,.3),-2.2,3.4,'#ff6a8a')},
  run(F,A,B,t,u,dt){const j=Math.sin(t*90)*.03*(1-u);A.at(-.95+j,0,0);B.at(.95+j,0,0);F.shot(lerp(1.6,.9,u),.75,lerp(3.7,4.5,u),0,1.25,0,lerp(48,54,u),lerp(.16,.1,u));F.face(A,1,0);F.face(B,-1,0);A.rz=-.16;B.rz=-.16;A.arm.rotation.z=.72+j*3;B.arm.rotation.z=.86-j*3;if(u<.75)F.fx.burst(0,1.45,.25,3,8,'#fff0c0',.25,8);F.ptK=Math.max(F.ptK,14)}},
 // the exchange: five hits while the camera goes round
 {t:3.55,in(F){F.hitN=0},
  run(F,A,B,t,u,dt,lt){const H=[.02,.2,.36,.5,.62],a=lerp(.35,3.75,sm(u)),q=[0,.8,-.6,1.5,.4,-.4];let n=0;while(n<5&&lt>=H[n])n++;const last=n?H[n-1]:-.2,nx=n<5?H[n]:.75,p=clamp((lt-last)/(nx-last),0,1),w=1-Math.abs(p*2-1),sd=n%2?1:-1,cx=q[n]*.35;
   A.at(cx-1.02-w*.42,w*.3*(n%2),-.25*sd*w);B.at(cx+1.02+w*.42,w*.3*((n+1)%2),.25*sd*w);const r=lerp(4.7,5.9,u);F.shot(Math.sin(a)*r,lerp(1.0,1.9,u),Math.cos(a)*r,cx*.5,1.2,0,54,Math.sin(a*2)*.09);F.face(A,1,0);F.face(B,-1,0);A.rz=-.2*sd*w;B.rz=.2*sd*w;A.arm.rotation.z=sd>0?lerp(-.7,2.1,sm(p)):lerp(2.1,-.7,sm(p));B.arm.rotation.z=sd>0?lerp(2,-.5,sm(p)):lerp(-.5,2,sm(p));
   for(let i=0;i<5;i++)F.ev(H[i],()=>{F.bang(q[i]*.35,1.0+i%3*.35,0,.55+i*.07,i%2?'#ff9ab4':'#9fd8ff');F.slash(V(q[i]*.35,1.2,0),R()*TAU,2.4+R()*1.3,i%2?'#ff5a86':'#4a9aff','#ffffff',.22,R()<.5?-1:1);F.snd('dlClash',.75+.06*i);F.snd('hit',.7);A.kick(3.2);B.kick(3.2);if(i===2)F.ink(.08)});if(R()<dt*12)F.spray(cx,0,4,3)}},
 // up, above the reflected moon
 {t:4.25,in(F,A,B){F.snd('launch',.7);F.snd('dlWhoosh',1);F.spray(0,0,60,9);F.ripple(0,0,1.4);F.U.uMoon.value.set(.02,.46,-1).normalize();F.U.uMoonR.value=.42},
  run(F,A,B,t,u,dt){const h=6.2*Math.sin(Math.min(1,u*1.25)*1.57)+.9,a=t*7.5;const sx=Math.cos(a)*1.25,hx=lerp(1,0,seg(u,.72,.95));A.at(-1.15*hx-sx*.25,h+Math.sin(a)*.35+inn(seg(u,.72,1))*1.6,0);B.at(1.15*hx+sx*.25,h-Math.sin(a)*.35,0);F.shot(lerp(-1.4,.7,u),lerp(.5,.75,u),lerp(9.4,8.2,u),0,h*.82+.7,0,lerp(60,52,u),lerp(-.12,.1,u));F.face(A,1,0);F.face(B,-1,0);A.rz=-Math.sin(a)*.6;B.rz=-Math.cos(a)*.6;A.arm.rotation.z=u>.72?lerp(2.9,3.2,u):Math.sin(t*21)*1.9;B.arm.rotation.z=u>.72?1.2:Math.cos(t*21)*1.9;
   for(const x of[.1,.24,.38,.52])F.ev(x,()=>{const y=h+.9;F.bang(0,y,0,.7,'#cfe6ff',1);F.slash(V(0,y,.4),R()*TAU,3+R()*1.5,R()<.5?'#5aa8ff':'#ff6a8a');F.snd('dlClash',.9);A.kick(3);B.kick(3)});if(R()<dt*40)F.fx.emit((R()-.5)*5,R()*h,(R()-.5)*3,0,2.5,0,'#cfe8ff',.7,8,.09,0,0,.9)}},
 // and down
 {t:5.0,in(F,A,B){F.bang(0,.6,0,2,'#dff0ff');F.ink(.26,0);F.snd('dlFinal',.9);F.snd('boom',1);F.snd('splash',1.2);F.beam(0,0,2.1,46,'#7fc0ff',.7);F.spray(0,0,190,17,0,'#eaf6ff',2.4);F.ripple(0,0,2.6);F.ripple(.4,.2,1.6);F.slash(V(0,2.2,.5),1.35,6.4,'#4a9aff','#ffffff',.4)},
  run(F,A,B,t,u,dt){A.at(-.3,lerp(1.1,.8,u),0);B.at(.35,-.25,0);F.shot(lerp(2.6,3.4,u),lerp(1.0,1.5,u),lerp(6.2,7.4,u),0,lerp(1.4,2.1,u),0,lerp(66,58,u),.08);F.face(A,1,0);F.face(B,-1,0);A.rz=-.7;B.rz=1.25;A.arm.rotation.z=-.5;B.arm.rotation.z=2.3;B.sy=.82;if(u<.6)F.spray(0,0,26*dt*30,13,0,'#ffffff',2)}},
 // a quiet evening: the same two, before all this
 {t:5.45,in(F,A,B){F.reset('calm');F.obj('pier',pier);F.flash(1,'#fff6e8');F.whiteV=1.5;F.P.uWarm.value=.6;F.P.uBloom.value=.85;F.P.uBars.value=0;F.U.uGold.value=.12;F.U.uMoon.value.set(0,.085,-1).normalize();F.U.uMoonR.value=.12;for(const[k,a,c]of[['la',A,'#ff7ab0'],['lb',B,'#6fd0ff']]){if(!a[k]){a[k]=lolly(c);a.g.add(a[k])}a[k].visible=true;a.arm.visible=false}['piano1','piano2','piano3'].forEach((n,i)=>0);F.snd('dlPiano',1);F.snd('wave',.16)},
  run(F,A,B,t,u,dt){const k=sm(u);F.shot(lerp(.35,-.15,k),lerp(2.3,2.0,k),lerp(9.6,7.7,k),0,lerp(1.75,1.62,k),0,lerp(44,40,k),0);A.at(-1.22,.6,3.75);B.at(1.22,.6,3.75);A.view('back',1);B.view('back',-1);const b=Math.sin(t*2.1);A.rz=-.05+b*.02;B.rz=.05-b*.02;A.sy=1+.02*Math.sin(t*2.4);B.sy=1+.02*Math.sin(t*2.4+1);const bite=Math.max(0,Math.sin(t*2.2-1));A.la.position.set(.7,.62+bite*.22,.18);A.la.rotation.z=-.22;B.lb.position.set(-.7,.62+Math.max(0,Math.sin(t*2.2+1.6))*.22,.18);B.lb.rotation.z=.22;A.ground=B.ground=.6;
   F.ev(.62,()=>{F.meteor(.62,.62,-.35,.3,1.15,.016,2.2);F.snd('bell',.45)});if(R()<dt*9)F.fx.emit((R()-.5)*14,.4+R()*3,(R()-.5)*8,.25,.18,0,'#fff0c0',2.6,0,.06,0,0,.75);if(R()<dt*1.6)F.ripple((R()-.5)*12,-3-R()*8,.3);A.kick(0);if(u>.93)F.white=Math.max(F.white,(u-.93)*9)}},
 // the falling star comes down into the sword
 {t:7.3,in(F,A,B){F.reset('star');F.whiteV=5;A.la&&(A.la.visible=false);B.lb&&(B.lb.visible=false);F.obj('shards',shards);F.U.uMoonR.value=.3;F.U.uMoon.value.copy(MOON);F.flash(.8,'#bfe0ff');F.snd('dlStart',.8);F.chg=0},
  run(F,A,B,t,u,dt){A.at(0,0,0);A.idle(0);A.view('front',1);const k=sm(u);F.shot(lerp(-1.3,-.7,k),lerp(.5,.42,k),lerp(3.6,2.9,k),lerp(.3,.25,k),lerp(1.5,1.9,k),0,lerp(52,46,k),lerp(-.1,-.03,k));A.sy=lerp(.9,1.05,out(u));A.arm.rotation.z=lerp(.4,1.5,out(u*1.6));const p=A.tipP;
   if(p&&u<.6){const q=1-u/.6,x=p.x+q*7,y=p.y+q*13,z=p.z-q*6;for(let i=0;i<5;i++)F.fx.emit(x+(R()-.5)*.2+q*i*.12,y+(R()-.5)*.2+q*i*.2,z,1.5,2.5,0,i%2?'#ffffff':'#8fd0ff',.35,0,.3+.3*q,-.5,0,1);F.fx.emit(x,y,z,0,0,0,'#ffffff',.08,0,1.4,0,0,1)}
   F.ev(.4,()=>{if(p)F.bang(p.x,p.y,p.z,1.1,'#dff0ff');F.beam(p?p.x:0,0,.9,40,'#8fc8ff',.9);F.snd('dlBoom',1);F.snd('dlDraw',1);F.ripple(0,0,2);A.kick(4);F.chg=1});if(F.chg&&p){A.glow=.1+.06*Math.sin(t*50);F.ptK=Math.max(Math.min(F.ptK,16),9);for(let i=0;i<4;i++){const a=R()*TAU,r=1+R()*2.4;F.fx.emit(Math.cos(a)*r,R()*.3,Math.sin(a)*r,-Math.cos(a)*1.5,3+R()*4,-Math.sin(a)*1.5,R()<.6?'#7fc8ff':'#ffffff',.6,-3,.09+R()*.1,-.1,0,1)}}}},
 // the leap: a black shape against an enormous moon
 {t:7.95,in(F,A,B){F.U.uMoon.value.set(0,.36,-1).normalize();F.U.uMoonR.value=.4;F.U.uMoonC.value.multiplyScalar(1.5);F.snd('launch',.9);F.snd('dlWhoosh',1.2);F.sil=1},
  run(F,A,B,t,u,dt){const k=out(u);A.glow=0;F.lit=[.004,.005,.014];A.at(lerp(-2.6,.15,k),lerp(2.4,5.9,k),0);F.face(A,1,0);A.rz=lerp(-.7,-.12,k);A.arm.rotation.z=lerp(-.4,2.45,out(u*1.3));B.at(0,-60,0);F.shot(lerp(-.8,.2,k),lerp(1.1,1.4,k),lerp(15.5,13.6,k),0,lerp(4.2,5.6,k),0,lerp(46,40,k),lerp(-.06,.02,k));F.P.uBloom.value=.7;
   F.ev(.33,()=>{F.flash(.25,'#cfe4ff');F.snd('dlDraw',.8)});for(let i=0;i<2;i++)F.fx.emit(A.g.position.x+(R()-.5)*1.4,A.g.position.y+R()*1.6,0,-1.5,-2.5,0,'#9fd8ff',.7,0,.09,0,0,.9);if(R()<dt*14)F.meteor(-1+R()*2,.9,-1.4+R()*2,.5,.7,.007,.8)}},
 // silence
 {t:8.6,in(F){F.P.uBlack.value=1;F.sil=0;F.look('star');F.snd('heart',.9);F.duck(1)},
  run(F,A,B,t,u){F.P.uBlack.value=1;F.P.uLine.value=inn(seg(u,.3,1))*1.02;A.off2();B.off2();F.U.uMoonC.value.set('#dfe9ff');F.shot(0,1.3,9,0,1.2,0,40)}},
 // the cut
 {t:9.1,in(F,A,B){F.duck(0);F.P.uBlack.value=0;F.P.uLine.value=0;F.U.uMoonR.value=.3;F.U.uMoon.value.copy(MOON);F.obj('shards',shards);F.ink(.5,0);F.inkT=.5;F.snd('dlCut',1.4);F.snd('dlFinal',1);F.shake(.8);F.split=0;F.flash(.9)},
  run(F,A,B,t,u,dt){const k=out(u);B.at(-.75,0,0);A.at(lerp(1.1,2.5,k),0,.2);F.shot(lerp(.6,1.0,k),1.15,lerp(5.4,5.9,k),.6,1.2,0,50,-.05);F.face(A,1,0);F.face(B,1,0);B.view('side',-1);A.rz=-.5;A.sy=.86;B.rz=.28;A.arm.rotation.z=-.55;B.arm.rotation.z=1.4;F.P.uC.value.set(.47,.5);F.P.uSplit.value=.012+.16*inn(u)+.02*k}},
 // back to back; nobody has moved yet
 {t:9.6,in(F,A,B){F.reset('star');F.U.uMoonR.value=.3;F.U.uMoon.value.copy(MOON);F.obj('shards',shards);F.U.uCrackN.value.set(.34,1,.18).normalize();F.flash(1);F.inkT=0;F.P.uInk.value=0},
  run(F,A,B,t,u,dt){const k=sm(u);A.at(2.7,0,.1);B.at(-2.3,0,0);F.shot(lerp(-1.6,-.6,k),lerp(.62,.72,k),lerp(8.6,7.7,k),.2,lerp(1.9,1.8,k),0,lerp(50,47,k),0);F.face(A,1,0);B.view('side',-1);A.sy=.9;A.rz=-.06;A.arm.rotation.z=lerp(-.55,-2.75,sm(seg(u,.2,.95)));B.rz=0;B.arm.rotation.z=.35;F.U.uCrack.value=.004+.008*sm(u);if(R()<dt*30)F.motes(1,18,3,'#cfe4ff',[0,-1.2,0]);
   F.ev(.47,()=>{F.snd('dlSheath',1.3)})}},
 // the sword clicks home, and it all lands at once
 {t:10.15,in(F,A,B){F.ink(.09,1);F.bang(-2.3,1.2,0,2,'#cfe8ff');F.snd('dlBoom',1.3);F.snd('boom',1.1);F.snd('splash',1);F.beam(-2.3,0,2.3,60,'#7fc0ff',.75);F.spray(-2.3,0,200,18,0,'#eaf6ff',1.6);for(let i=0;i<4;i++)F.slash(V(-2.3,1.3,.4),i*.8+.3,4+i,'#5aa8ff','#ffffff',.42,i%2?1:-1);F.ripple(-2.3,0,2.8);B.kick(6);for(let i=0;i<5;i++)F.meteor(-1.3+i*.55,1,-1.7+i*.55,.12+i*.05,.5+i*.09,.009,1.4)},
  run(F,A,B,t,u,dt){const k=out(u);A.at(2.7,0,.1);F.face(A,1,0);A.sy=.93;A.arm.rotation.z=-2.75;B.at(-2.3-5*k,Math.sin(Math.min(1,u*1.1)*3.1)*2.6,0);B.rz=5.5*k;B.view('front',1);F.shot(lerp(-.6,.5,k),lerp(.72,1.1,k),lerp(7.7,10.5,k),lerp(.2,.4,k),lerp(1.8,2.4,k),0,lerp(47,54,k),0);F.U.uCrack.value=.012+.035*k;if(u<.4)F.spray(-2.3,0,14,13);if(u>.82)F.white=Math.max(F.white,(u-.82)*6.4)}}];

// one frame of the film at duel time t. `d` is the duel (duel.js)
export function duelFilmFrame(F,d,t,dt){
 if(F.job!==d){finisherEnd(F);F.job=d;F.i=-1;F.d=d;F.white=0;F.hush();F.whiteV=5;
  F.bang=(x,y,z,k,c,air)=>{F.hit(x,y,z,k,c);F.shake(.35*k+.12);F.rad(.05+.07*k);F.flash(.16*k,c);if(!air){F.ripple(x,z,.8*k);F.spray(x,z,16*k,4+3*k)}};
  F.lab=(e,s,c)=>{const n=F.say('',`nm ${s}`);n.style.setProperty('--c',c);n.textContent=e.name||'?';const q=document.createElement('small');q.textContent=e===F.game.me?'You':e.cdef?e.cdef.role||'':'';n.append(q)};F.unlab=()=>{for(const e of F.el.children)e.classList.add('out');setTimeout(()=>F.el.replaceChildren(),230)};
  F.duck=on=>{const a=F.app.audio;try{a.musG.gain.setTargetAtTime(on?0:a.vol.music*.35,a.ctx.currentTime,on?.04:.3)}catch(e){}}}
 const A=F.who('a',d.a),B=F.who('b',d.b);F.blade(A,EA,DA);F.blade(B,EB,DB);
 if(d.fin&&t>=d.f0)return finisherFrame(F,d,A,B,t-d.f0,dt);
 let i=0;while(i<SH.length-1&&t>=SH[i+1].t)i++;const S=SH[i],lt=t-S.t,end=(SH[i+1]||{t:FILM_OUT}).t;
 if(i!==F.i){F.i=i;F.last=-1;F.cut();F.acc=0;if(S.in)S.in(F,A,B);F.P.uBars.value=1;if(S.t===5.45)F.P.uBars.value=0}
 F.ev=(x,fn)=>{if(F.last<x&&lt>=x)fn()};
 A.trOn=B.trOn=!(S.t===5.45||S.t===.5||S.t===9.6);A.noSh=B.noSh=S.t!==5.45;
 S.run(F,A,B,t,clamp(lt/(end-S.t),0,1),dt,lt);F.last=lt;F.frame(t,dt)}
