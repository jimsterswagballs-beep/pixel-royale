// v103: the finisher. When the Starfall Katana would kill somebody, this plays instead of a plain death. Seconds of its own clock:
//  0 the last blow, the loser is thrown across the water · 1.25 on one knee, spent; the lights go out
//  2.35 BLACK. Two shapes and nothing else, each in the one colour of its character: the walk · 3.9 over the shoulder, closer · 5.0 the sword goes up
//  5.75 silence and one line of light · 6.15 the cut, the colours turned inside out · 6.6 back to back · 7.55 it lands: the moon falls in two · 8.9 end
import * as THREE from 'three';
import {clamp,lerp,sm,seg,out,inn,V,TAU} from './film.js';
import {MOON,shards} from './duelfilm.js';
const R=Math.random,EA='#7fc8ff';
export const FIN_DUR=8.94,FIN_KILL=7.62,FIN_OUT=8.9;
// one flat colour for everybody. Chill Guy is black himself, so he gets the colour of his glow
const COL={zach:'#ffe100',coolguy15:'#62ccff',chillguy:'#b48cff',jay:'#ff8a2b',doran:'#3fd35f',cal:'#ff3b30',mason:'#2f7dff',jameson:'#ffc988'};
export const solidOf=e=>COL[e.char]||(e.cdef&&e.cdef.color)||'#ffffff';
const other={'#ffe100':'#ffffff','#62ccff':'#1f6bff','#b48cff':'#ff5ad0','#ff8a2b':'#ffd23d','#3fd35f':'#c8ff3a','#ff3b30':'#ff9a3a','#2f7dff':'#4fe0ff','#ffc988':'#ff7a6a'};   // when both play the same hero

// everything about one person in one colour: the picture, the arm, the sword
export function solid(a,col){const c=a.solC||(a.solC=new THREE.Color());if(col){c.set(col);if(!a.solM){a.solM=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,fog:false});a.keep=[];a.arm.traverse(o=>{if(o.isMesh)a.keep.push([o,o.material])})}a.solM.color.copy(c);for(const[o]of a.keep)o.material=a.solM;a.sol=true}
 else if(a.sol){for(const[o,m]of a.keep)o.material=m;a.solM.dispose();a.solM=null;a.keep=null;a.sol=false}}
export function dark(F,on,bg){F.sky.visible=F.sea.visible=!on;if(on){for(const o of F.objs)o.visible=false;if(F.wave)F.wave.visible=false}F.sc.background=on&&bg?(F.bgC||(F.bgC=new THREE.Color())).set(bg):null;F.fx.add.pts.visible=F.fx.smoke.pts.visible=!on}
// a slow, heavy walk. s is how many steps have been taken
function walk(a,s,w=1){const p=s*Math.PI,l=Math.abs(Math.sin(p));a.py=l*.10*w;a.sy=.97+.06*l;a.sx=1.02-.04*l;a.rz=Math.sin(p)*.055*w}
// spent: down on one knee, leaning on the sword, shaking and breathing hard
function weak(a,t,k=1){a.py=-.16*k;a.sy=lerp(1,.80,k)+Math.sin(t*5.2)*.022;a.sx=lerp(1,1.09,k);a.rz=.13*k+Math.sin(t*47)*.006*k}
const steps=(F,a,b,n)=>{for(let i=1;i<=n;i++)F.ev(a+(b-a)*i/n,()=>{F.snd('drum',.55+.12*i);F.snd('step',2.2);F.shake(.10+.02*i)})};

const SH=[
 // the last blow
 {t:0,in(F,A,B){F.reset('star');F.U.uMoonR.value=.32;F.U.uMoon.value.copy(MOON);F.obj('shards',shards);F.ink(.2,1);F.bang(0,1.3,0,1.7,'#dff0ff');F.slash(V(0,1.4,.4),.7,6,'#5aa8ff','#ffffff',.4);F.slash(V(0,1.4,.45),-2.3,5,F.cb,'#ffffff',.34);F.snd('dlFinal',.8);F.snd('dlClash',1.2);F.snd('boom',1);F.fly=0},
  run(F,A,B,t,u,dt){const k=out(u),x=lerp(.8,8.4,k),y=Math.abs(Math.sin(Math.min(1,u*1.05)*TAU*.75))*lerp(1.9,.1,u);A.at(-.5,0,0);F.face(A,1,0);A.rz=-.34;A.sy=.9;A.arm.rotation.z=lerp(2.2,-.75,out(u*2.4));B.at(x,y,0);B.view('front',1);B.rz=-7.2*k;B.arm.rotation.z=1+4*k;F.shot(lerp(1.4,6.4,k),lerp(.7,1.1,k),lerp(5.2,6.8,k),lerp(.6,7.2,k),lerp(1.3,1.0,k),0,lerp(62,52,u),lerp(.14,.02,k));F.P.uLines.value=Math.max(0,.7-u*1.4);
   for(const x2 of[.36,.72])F.ev(x2,()=>{F.ripple(B.g.position.x,0,1.6);F.spray(B.g.position.x,0,60,9,.6);F.snd('splash',.9);F.shake(.35);B.kick(5)});if(u>.5)F.spray(x+.4,0,3,4,.8)}},
 // on one knee
 {t:1.25,in(F,A,B){F.snd('heart',1.3);F.snd('dlSheath',.5);F.bk=0},
  run(F,A,B,t,u,dt){B.at(0,0,0);B.view('front',-1);weak(B,t);B.arm.rotation.z=-1.32;A.at(-15,0,-6);F.face(A,1,.3);A.arm.rotation.z=-.9;const k=sm(u);F.shot(lerp(1.0,.75,k),lerp(.62,.5,k),lerp(3.5,2.8,k),lerp(-.1,-.05,k),lerp(.95,.85,k),0,lerp(48,43,k),lerp(-.08,-.04,k));
   if(R()<dt*20)F.fx.emit((R()-.5)*1.4,.3+R()*1.4,.2,(R()-.5)*.4,.7+R(),0,F.cb,1.1,-.2,.07,0,.1,.9);F.ev(.5,()=>F.snd('heart',1.5));
   const d=sm(seg(u,.42,.98));F.P.uBlack.value=d;F.duck(1)}},
 // nothing but two shapes. From the side, a long way apart
 {t:2.35,in(F){F.P.uBlack.value=0;dark(F,1);F.P.uBloom.value=.42;F.P.uCA.value=0;F.P.uSat.value=1;F.snd('heart',1.2)},
  run(F,A,B,t,u,dt,lt){solid(A,F.ca);solid(B,F.cb);F.lit=[0,0,0];const s=lt/.40,x=lerp(-6.3,-3.0,u);A.at(x,0,0);A.view('side',1);walk(A,s);A.arm.rotation.z=-.62+.05*Math.sin(s*Math.PI);B.at(3.5,0,0);B.view('side',-1);weak(B,t);B.arm.rotation.z=-1.30;steps(F,.4,1.6,4);F.shot(lerp(-.4,-.1,u),1.5,lerp(12.6,10.6,u),lerp(-.4,-.1,u),1.4,0,34,0);F.P.uBars.value=1.25}},
 // over the shoulder of the one on the ground
 {t:3.9,in(F){F.snd('heart',1.4)},
  run(F,A,B,t,u,dt,lt){solid(A,F.ca);solid(B,F.cb);F.lit=[0,0,0];const s=lt/.37;B.at(1.15,-.35,3.1);B.view('back',1);weak(B,t);B.arm.rotation.z=-1.1;A.at(lerp(-.9,-.55,u),0,lerp(-9.5,-1.4,Math.pow(u,1.25)));A.view('front',1);walk(A,s,1.2);A.arm.rotation.z=lerp(-.85,-.5,u);steps(F,.37,1.11,3);F.shot(.1,lerp(.95,.7,u),6.4,-.05,lerp(1.25,1.55,u),-2,lerp(40,44,u),lerp(0,.035,u))}},
 // the sword goes up
 {t:5.0,in(F){F.snd('dlDraw',1.2);F.snd('swell',.8)},
  run(F,A,B,t,u,dt){solid(A,F.ca);solid(B,F.cb);F.lit=[0,0,0];const k=sm(u);A.at(-1.0,0,0);A.view('side',1);A.sy=lerp(.96,1.09,k);A.sx=lerp(1.02,.96,k);A.rz=lerp(-.03,.10,k);A.arm.rotation.z=lerp(-.5,2.15,out(u*1.15));B.at(1.25,0,0);B.view('side',-1);weak(B,t,1.1);B.arm.rotation.z=-1.35;F.shot(lerp(.5,.2,k),lerp(.5,.42,k),lerp(6.7,5.7,k),.05,lerp(1.4,1.75,k),0,lerp(44,40,k),lerp(-.03,-.06,k));F.ev(.35,()=>F.snd('heart',1.6))}},
 // silence
 {t:5.75,in(F){F.P.uBlack.value=1},run(F,A,B,t,u){F.P.uBlack.value=1;F.P.uAng.value=.62;F.P.uLine.value=inn(seg(u,.15,1))*1.02;A.off2();B.off2();F.shot(0,1.3,9,0,1.2,0,40)}},
 // the cut: the same picture with the colours turned inside out
 {t:6.15,in(F){F.P.uBlack.value=0;F.P.uLine.value=0;dark(F,1,F.ca);F.P.uBloom.value=0;F.snd('dlCut',1.5);F.snd('dlFinal',1.1);F.snd('boom',1);F.shake(.9);F.duck(0)},
  run(F,A,B,t,u){const flip=u>.52,k=out(u);F.bgC.set(flip?F.cb:F.ca);solid(A,'#000000');solid(B,flip?'#ffffff':'#000000');F.lit=[0,0,0];A.at(lerp(1.4,2.7,k),0,.1);A.view('side',1);A.rz=-.55;A.sy=.84;A.sx=1.12;A.arm.rotation.z=-.72;B.at(-.9,0,0);B.view('side',-1);B.rz=.30;B.sy=.86;B.arm.rotation.z=1.7;F.shot(.8,1.05,lerp(6.2,6.8,k),.7,1.25,0,46,-.05);F.P.uSplit.value=.012+.15*inn(u)+.02*k}},
 // colour comes back; nobody has moved
 {t:6.6,in(F,A,B){solid(A);solid(B);dark(F,0);F.reset('star');F.P.uAng.value=-.32;F.U.uMoonR.value=.38;F.U.uMoon.value.set(-.06,.30,-1).normalize();F.obj('shards',shards);F.flash(1);F.U.uCrackN.value.set(.62,.78,.1).normalize()},
  run(F,A,B,t,u,dt){const k=sm(u);A.at(3.1,0,.1);F.face(A,1,0);A.sy=.90;A.rz=-.05;A.arm.rotation.z=lerp(-.7,-2.78,sm(seg(u,.12,.94)));B.at(-2.7,0,0);B.view('side',-1);weak(B,t,.7);B.arm.rotation.z=-1.2;F.shot(lerp(-1.4,-.3,k),lerp(.55,.66,k),lerp(8.8,7.7,k),.2,lerp(2.0,1.9,k),0,lerp(52,47,k),0);if(R()<dt*34)F.motes(1,18,3,'#cfe4ff',[0,-1.1,0]);F.U.uCrack.value=.002+.004*k;F.ev(.86,()=>F.snd('dlSheath',1.4))}},
 // click
 {t:7.55,in(F,A,B){F.ink(.12,1);F.P.uC.value.set(.33,.5);F.bang(-2.7,1.2,0,2.4,F.cb);F.snd('dlBoom',1.4);F.snd('expl',1);F.snd('splash',1.1);F.snd('dlFinal',.9);F.beam(-2.7,0,3,80,F.cb,1.1);F.beam(-2.7,0,1.2,80,'#ffffff',.6);F.spray(-2.7,0,220,20,0,'#eaf6ff',1.8);for(let i=0;i<7;i++)F.slash(V(-2.7,1.4,.4),i*.9+.3,4+i*1.2,i%2?F.ca:'#5aa8ff','#ffffff',.5,i%2?1:-1);for(let i=0;i<3;i++)F.ripple(-2.7,0,3-i*.7);for(let i=0;i<5;i++)F.meteor(-1.3+i*.55,1,-1.7+i*.55,.12+i*.05,.6+i*.09,.010,1.7);
   const n=F.lo?60:150;for(let i=0;i<n;i++){const a=R()*TAU,s=3+R()*13;F.fx.emit(-2.7+(R()-.5)*1.3,.2+R()*1.8,(R()-.5)*.6,Math.cos(a)*s,2+R()*11,Math.sin(a)*s*.5,R()<.7?F.cb:'#ffffff',1+R()*.8,11,.13+R()*.18,-.05,.4,1)}
   const w=F.say('<b></b><small></small>','ti');w.style.cssText=`--y:15vh;--c:${F.ca};--c2:#ffffff;--c3:${F.ca}`;w.firstChild.textContent='Finished';w.lastChild.textContent=(F.d.a.name||'?')+' defeated '+(F.d.b.name||'?')},
  run(F,A,B,t,u,dt){const k=out(u);A.at(3.1,0,.1);F.face(A,1,0);A.sy=.94;A.arm.rotation.z=-2.78;B.at(-2.7,0,0);if(u<.07){B.view('side',-1);B.glow=3}else B.off2();F.shot(lerp(-.3,.9,k),lerp(.66,1.2,k),lerp(7.7,11.2,k),lerp(.2,.3,k),lerp(1.9,3.0,k),0,lerp(47,54,k),0);F.U.uCrack.value=.006+.040*k;if(u<.4)F.spray(-2.7,0,10,14);if(R()<dt*40)F.fx.emit(-2.7+(R()-.5)*3,R()*3,(R()-.5)*2,0,1.6+R()*2,0,F.cb,1,-.4,.1,0,0,1);if(u>.86)F.white=Math.max(F.white,(u-.86)*7.5)}}];

// one frame at time t of the finisher. A and B are already dressed (duelfilm.js)
export function finisherFrame(F,d,A,B,t,dt){
 if(!F.finK){F.finK=true;F.i=-1;F.ca=solidOf(d.a);F.cb=solidOf(d.b);if(F.ca===F.cb)F.cb=other[F.cb]||'#ffffff';F.hush();if(A.la)A.la.visible=false;if(B.lb)B.lb.visible=false}
 let i=0;while(i<SH.length-1&&t>=SH[i+1].t)i++;const S=SH[i],lt=t-S.t,end=(SH[i+1]||{t:FIN_OUT}).t;
 if(i!==F.i){F.i=i;F.last=-1;F.cut();F.P.uBars.value=1;if(S.in)S.in(F,A,B)}
 F.ev=(x,fn)=>{if(F.last<x&&lt>=x)fn()};const flat=S.t>=2.35&&S.t<6.6;A.trOn=B.trOn=S.t===0||S.t===7.55;A.noSh=B.noSh=true;
 S.run(F,A,B,t,clamp(lt/(end-S.t),0,1),dt,lt);F.last=lt;
 if(flat){A.glow=B.glow=0;A.solid=A.sol?A.solC:null;B.solid=B.sol?B.solC:null}else A.solid=B.solid=null;
 F.frame(t+d.f0,dt)}
// leave the set as it was found, also when the film is cut short
export function finisherEnd(F){if(!F||!F.finK)return;F.finK=false;for(const k of['a','b']){const a=F.actors[k];if(a){solid(a);a.solid=null}}dark(F,0);F.P.uAng.value=-.32;F.P.uBlack.value=0;F.P.uLine.value=0;F.P.uSplit.value=0;F.duck&&F.duck(0)}
