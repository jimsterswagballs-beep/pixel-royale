// v104: how somebody goes out. Looks only: the body is moved on the screen, never in the match. Four ways, picked from what did it:
//  launch  a hit freezes for a blink, the body flies away from whoever fired, turns over, slaps the ground, bounces, sees stars
//  blast   explosions and cars: high up, spinning, trailing smoke
//  slice   blades: a line of light, and the two halves slide apart
//  fade    the storm, the sea, spores: drawn thin and taken upwards
// All of them end the same way: the body breaks into pixels of its own colour that rise and go out (the dissolve is in crispMat, shared.js).
import * as THREE from 'three';
import * as W from './world.js';
import {WEAPONS} from './data.js';
import {solidOf} from './finisher.js';
const R=Math.random,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,ss=x=>{x=clamp(x);return x*x*(3-2*x)},out=x=>1-Math.pow(1-clamp(x),3);
const BLAST=new Set([-1,-2,-3,-5,-12,-13,-27,-28,-29,-30,-31,-37,-38,-43,-47,-48]),SPLIT=new Set([-39]),FADE=new Set([-9,-26,-32,-34,-41,-42,-44]);
// T: when the pixels start and when it is over; land: when the body slaps the ground
const K={launch:{land:.62,d0:1.0,d1:1.62},blast:{land:1.02,d0:1.18,d1:1.78},slice:{land:.6,d0:.78,d1:1.4},fade:{land:9,d0:.3,d1:1.15},sink:{land:9,d0:2.5,d1:3.4}};
export const DEATH_MAX=1.8;
// drowning takes longer than the rest
export const deathLen=e=>e.dk&&e.dk.k==='sink'?3.45:DEATH_MAX;

// called by the kill event, on every machine
export function deathStart(g,v,b,ev){
 const w=ev.w>=0?WEAPONS[ev.w/10|0]||WEAPONS[ev.w]:null,down=!!(v.spr&&v.spr.wasKn);let k='launch';
 if(ev.w===-46)k='sink';else if(down||FADE.has(ev.w)||ev.w===-1e3)k='fade';else if(BLAST.has(ev.w)||w&&w.splash>0)k='blast';else if(SPLIT.has(ev.w)||w&&w.melee&&/katana|cutlass|blade|\baxe|sword|sickle|cleaver|saber|spear|trident/i.test(w.n))k='slice';
 let dx,dz;if(b&&b!==v){dx=v.pos.x-b.pos.x;dz=v.pos.z-b.pos.z}else{const a=R()*6.283;dx=Math.sin(a);dz=Math.cos(a)}const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
 let far=k==='launch'?(ev.h?3.3:2.5):k==='blast'?3.6:0;const P=v.pos,y=P.y;
 while(far>.2&&!W.losClear(P.x,y+1,P.z,P.x+dx*(far+.5),y+1,P.z+dz*(far+.5)))far-=.5;far=Math.max(0,far);
 const gy=far?Math.max(W.groundAt(P.x+dx*far,P.z+dz*far,y+1.2,.3),W.FLOOD.y-.4)-y:0;
 const bed=Math.max(W.H(P.x,P.z),W.FLOOD.y-9)-y;v.dk={bed:Math.min(-.2,bed+.1),k,dx,dz,far,gy:clamp(gy,-9,1.4),up:k==='blast'?4.4:ev.h?1.9:1.25,spin:(R()<.5?-1:1)*(k==='blast'?3:ev.h?2:1),head:!!ev.h,ev:0,col:solidOf(v)}}

// the pose at time t: ox,oy,oz move the body, rz turns it round its middle (px,py undo the feet being the pivot), dis 0..1, cut, fl white
const O={};
export function deathPose(d,t){
 const k=K[d.k],q=O;q.ox=q.oy=q.oz=q.rz=q.dis=q.cut=q.fl=q.blue=0;q.sx=q.sy=1;q.dis=clamp((t-k.d0)/(k.d1-k.d0));const hold=.075;
 if(d.k==='launch'||d.k==='blast'){
  const a=clamp((t-hold)/(k.land-hold)),end=d.spin*6.2832+Math.sign(d.spin)*1.5708,h=out(a)*d.far;
  if(t<hold){const w=t/hold;q.sx=1+.35*w;q.sy=1-.28*w;q.fl=1-w*.4}
  else if(a<1){q.ox=d.dx*h;q.oz=d.dz*h;q.oy=4*d.up*a*(1-a)+d.gy*a*a;q.rz=end*(a*.75+.25*a*a);const st=Math.abs(1-2*a);q.sy=1+.2*st;q.sx=1-.13*st;q.fl=Math.max(0,.5-a*3)}
  else{const u=t-k.land,slap=Math.exp(-u*9)*Math.cos(u*24);q.ox=d.dx*(d.far+.5*out(u*2.4));q.oz=d.dz*(d.far+.5*out(u*2.4));const bn=clamp(u/.26);q.oy=d.gy+(bn<1?4*.26*bn*(1-bn):0);q.rz=end;q.sx=1-.42*slap;q.sy=1+.30*slap}
  const lie=a>=1?1:0;q.oy-=.36*Math.abs(Math.sin(q.rz))*(lie||a*a);q.oy+=.5*ss(q.dis)}
 else if(d.k==='slice'){const a=clamp((t-.16)/.5);if(t<.16){q.fl=t<.05?1:.25;q.sx=1+.05*Math.sin(t*90)}q.cut=.19*ss(a);q.sy=1-.05*a;q.fl=Math.max(q.fl,.4-a)}
 else if(d.k==='sink'){ // a last kick, then nothing: over onto the back and down, slower and slower
  const kick=Math.max(0,1-t/.5),a=out(t/3.1),s=Math.sign(d.spin);q.oy=Math.max(d.bed,-3.6*a)+Math.sin(t*2.1)*.06;q.ox=d.dx*.5*a;q.oz=d.dz*.5*a;q.rz=s*(1.75*ss(t/1.5)+Math.sin(t*1.6)*.10)+Math.sin(t*34)*.16*kick;q.sy=1+Math.sin(t*28)*.14*kick-.05*a;q.sx=1+.05*a;q.blue=ss(t/1.2)}
 else{const a=ss(t/k.d1);q.sy=1+.75*a;q.sx=1-.5*a;q.oy=.5*a;q.rz=Math.sin(t*9)*.05;q.fl=0}
 const c=Math.cos(q.rz),s=Math.sin(q.rz);q.px=s*.88;q.py=.88-c*.88;return q}

// things that happen once on the way: dust, stars, sparks and pixels
export function deathFx(g,e,t,near){
 const d=e.dk,k=K[d.k],q=O,P=e.rpos,fx=g.fx,x=P.x+q.ox,y=P.y+q.oy,z=P.z+q.oz,once=(b,T,f)=>{if(t>=T&&!(d.ev&b)){d.ev|=b;if(near)f()}};
 if(d.k==='sink'){if(near&&t<2.9&&R()<(t<.7?.9:.35))fx.emit(x+(R()-.5)*.5,y+1.2,z+(R()-.5)*.5,(R()-.5)*.5,1.4+R()*1.8,(R()-.5)*.5,'#dff8ff',1.4,-1,.07+R()*.15,0,.2,.9);once(1,.35,()=>g.audio.play('gulp',P,1));if(q.dis<=0)return}
 once(1,0,()=>{fx.burst(x,y+1,z,d.head?34:22,9,d.col,.55,8);fx.burst(x,y+1,z,12,11,'#ffffff',.22,4);if(d.k==='slice'){for(let i=0;i<16;i++){const u=(i/15-.5)*3.2;fx.emit(x+u*.8,y+1+u*.55,z,0,0,0,'#ffffff',.22,0,.42,-.5,0,1)}g.audio.play('chop',P,.5)}});
 if(d.k==='blast'&&near&&t<k.land&&R()<.8)fx.puff(x,y+.9,z,(R()-.5),.4,(R()-.5),R()<.4?'#ffb04a':'#5a5a66',.7,.45,1.6,.6,0,1);
 once(2,k.land,()=>{if(d.k==='slice'){fx.ring(new THREE.Vector3(x,y+.08,z),1.5,'#ffffff',.25);return}
  const n=d.k==='blast'?16:11;for(let i=0;i<n;i++){const a=i/n*6.283;fx.puff(x+Math.cos(a)*.5,y+.35,z+Math.sin(a)*.5,Math.cos(a)*3.4,.5+R()*.8,Math.sin(a)*3.4,'#e9e2d0',.55,.5,1.7,.65,0,2)}fx.ring(new THREE.Vector3(x,y+.45,z),2.1,'#ffffff',.25);g.audio.play('splat',P,1);
  if(d.k==='launch')for(let i=0;i<5;i++){const a=i/5*6.283;fx.emit(x+Math.cos(a)*.55,y+1.35,z+Math.sin(a)*.55,-Math.sin(a)*2.6,.25,Math.cos(a)*2.6,'#ffe14a',.55,0,.2,-.1,0,1)}});
 once(4,k.d0,()=>{g.audio.play('pod',P,.7);fx.ring(new THREE.Vector3(x,y+.5,z),1.5,d.col,.4)});
 if(near&&q.dis>0&&q.dis<1){const n=2+(R()*3|0);for(let i=0;i<n;i++)fx.emit(x+(R()-.5)*1.3,y+.45+R()*(d.k==='fade'?1.6:.7),z+(R()-.5)*1.3,(R()-.5)*.7,1.6+R()*2.8,(R()-.5)*.7,R()<.75?d.col:'#ffffff',.65+R()*.5,-1.2,.12+R()*.14,-.12,.2,1)}
}
