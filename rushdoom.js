// "Boss Rush", Hateful Doom: the last fight. It follows his song, and it gets bigger in every part:
//  I   the black fire. The sun wakes up and plays the floor like a piano: lanes on every second beat, and the free ones walk along.
//  II  the sky splits. One half of the world is red and burns, then the blue one. The floor breaks away in places, and comes back.
//  III no more song. Rows of spears run across the floor, and the only way is the path between them. All of it can come together.
//  And the last song: everything he has, one verse after the other, until the sun itself comes down.
// Marks of his go off on the beat (bzOn): a warning may get up to half a beat longer for that, never shorter.
// DATT: the attacks, on the host only. doomLook: what they look like, on every machine, from the same marks and events as everything else. No messages of its own.
import * as THREE from 'three';
import {clamp} from './data.js';
import {sun,spokes} from './rushwild.js';
import {SONG} from './rushbeat.js';
const OY=500,R=Math.random,PI=Math.PI,TAU=PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),rnd=(a,b)=>a+R()*(b-a),r1=v=>Math.round(v*100)/100,ang=(a,b,c,d)=>Math.atan2(c-a,d-b);
const DK={g:'ebul',d:13,dk:1,s:1.3,r:.45},HB=SONG.doom.P/2;
// the colours say what a mark is. KEY: a lane of light. RED and BLUE: half of the world. SPR: a row of spears. HOLE: a piece of floor that breaks away. RAY: the sun looks at you. SUN: where it comes down
const KEY=['#ff3a50','#3a6bff'],RED='#ff2038',BLUE='#2a60ff',SPR='#ff4a62',HOLE='#ff7a3a',RAY='#ffb0a0',SUN='#8a3aff';
export const doomHost={
 // how long a mark has to be so that it goes off on the beat, or on the half one
 bzOn(d){const c=this.bz;if(c.ls)return this.bzOn3(d);if(c.bi!==8||d<.5)return d;const B=c.bt,t=(B&&B.F&&B.go>0?B.t-SONG.doom.t0:c.t2)+d,e=t/HB;return r1(d+(Math.ceil(e-.08)-e)*HB)},
 // the sun looks for somebody. Its light comes down in a thin line from where it stands
 bzRaySun(){const c=this.bz,b=c.B[0],q=this.bzAny({x:0,z:0,vx:0,vz:0}),[x,z]=this.bzLead(q,.7),a=ang(0,-52,x,z),l0=D(0,-52,x,z),s=this.bzWall(x,z,a+PI,-1),o={x:x-Math.sin(a)*s,z:z-Math.cos(a)*s,a,l:s+this.bzWall(x,z,a,-1),r:.75,d:1.05*this.bzDiff().wn,c:RAY},cur=c.cur,run=this.bzRun(b);void l0;c.cur='sunray';run.may(o,()=>{this.bzE({a:'gz',x:r1(o.x),z:r1(o.z),w:r1(a),r:.75,l:r1(o.l),c:RAY,q:1});this.bzLane(o.x,o.z,a,o.l,.75,16)});c.cur=cur},
};
// half of the world. a: the line between the two, s: which side
const half=(g,run,a,s,d,c,dmg)=>{const nx=Math.cos(a)*s,nz=-Math.sin(a)*s,x=nx*10.35-Math.sin(a)*22,z=nz*10.35-Math.cos(a)*22;run.w({x,z,a,l:44,r:10.05,d,c},()=>{g.bzE({a:'gz',x:r1(x),z:r1(z),w:r1(a),r:10.05,l:44,c});g.bzLane(x,z,a,44,10.05,dmg)})},
 // how long everybody needs to get out of it
 need=(g,a,s)=>{let m=0;for(const e of g.list)if(g.bzUp(e))m=Math.max(m,(e.pos.x*Math.cos(a)-e.pos.z*Math.sin(a))*s+.9);return m/8+.3+g.bzDiff().rc},
 halves=(g,b,run,n,min,after)=>{let a=R()*PI,s=1,c=R()<.5?0:1;{let m=0;for(const e of g.list)if(g.bzUp(e))m+=Math.sign(e.pos.x*Math.cos(a)-e.pos.z*Math.sin(a));s=m>0?1:-1}const go=k=>{const d=g.bzOn(Math.max(min,need(g,a,s)));half(g,run,a,s,d,c?BLUE:RED,24);run.at(d+.06,()=>{if(k+1>=n){if(after)after();return}c^=1;
   // the other half, and after that the line turns
   if(k%2===0)s=-s;else{a+=(R()<.5?1:-1)*PI/2;let m=0;for(const e of g.list)if(g.bzUp(e))m+=Math.sign(e.pos.x*Math.cos(a)-e.pos.z*Math.sin(a));s=m>0?1:-1}go(k+1)})};go(0)},
 // the floor breaks away in these places for l seconds. Only where everybody can still get round it
 holes=(g,run,P,d,l)=>{for(const[x,z,r]of P)run.may({x,z,r,d,c:HOLE},()=>{g.bzE({a:'x',x:r1(x),z:r1(z),r:r1(r),c:HOLE,q:1});g.bzZone(x,z,r-.25,l,15,'#ff3a2a','void')})};
export const DATT={
 // ---- part one
 // the sun plays the floor: everything burns except two lanes next to each other, and the free ones walk to one side
 keys(b,T,p){const A=this.bz.arena,df=this.bzDiff(),easy=!df.fk,run=this.bzRun(b),N=7,w=A.hx*2/N,fw=easy?3:2,gp=easy?6*HB:4*HB,m=easy?2:4+p+(df.fk>.4?1:0);this.bzName('The sun plays the floor. Walk with the gap','#ff6a7a');let s=clamp(Math.floor((T.x+A.hx)/w-(fw-1)/2),0,N-fw),v=s<2?1:s>N-fw-2?-1:R()<.5?1:-1;const go=(k,d)=>{const L=[];for(let i=0;i<N;i++){if(i>=s&&i<s+fw)continue;const x=-A.hx+w*(i+.5);L.push({x,z:-A.hz-1,a:0,l:A.hz*2+2,r:w/2-.08,d,c:KEY[(i+k)%2]})}for(const o of L)run.w(o,()=>{this.bzE({a:'gz',x:r1(o.x),z:r1(o.z),w:0,r:r1(o.r),l:o.l,c:o.c,q:1});this.bzLane(o.x,o.z,0,o.l,o.r,18)})};
  // the first one waits until everybody can be there
  let n0=0;for(const e of this.list)if(this.bzUp(e))n0=Math.max(n0,Math.abs(e.pos.x-(-A.hx+w*(s+fw/2)))-w*fw/2+.9);const d0=this.bzOn(Math.max(gp,n0/8+.3+df.rc));go(0,d0);for(let k=1;k<m;k++)run.at(d0+(k-1)*gp+.02,()=>{if(s+v<0||s+v>N-fw)v=-v;s+=v;if(k%3===2&&!easy)v=-v;go(k,gp-.04)});b.cd=d0+(m-1)*gp+.4},
 // ---- part two
 // red, then blue. The line between them turns
 halves(b,T,p){b.mode='song';b.cd=9;const df=this.bzDiff(),easy=!df.fk,run=this.bzRun(b);this.bzBlink(b,0,0,'#ff1c3a');this.bzName('Red burns, then blue. Cross the line in between','#ff6a7a');run.at(.2,()=>halves(this,b,run,easy?2:2+p,1.2*df.wn,()=>{b.mode=null;b.cd=.9}));if(!easy)run.at(1.1,()=>this.bzCirc(b.x,b.z,8+p*2,7,{...DK,l:3.4}))},
 // the floor breaks round you, in a pattern with a way through. It comes back after a while
 crumble(b,T,p){const df=this.bzDiff(),w=df.wn,easy=!df.fk,run=this.bzRun(b),n=easy?4:6+p,o=R()*TAU,gap=R()*n|0;this.bzName('The floor breaks away. Keep off the cracks','#ff8a5a');const P=[];for(let i=0;i<n;i++){if(i===gap)continue;const a=o+i*TAU/n,l=i%2?6.2:9.4,[x,z]=this.bzIn(T.x+Math.sin(a)*l,T.z+Math.cos(a)*l,2);P.push([x,z,rnd(2.6,3.3)])}holes(this,run,P,1.15*w,easy?3.5:5.5);
  for(let k=0;k<(easy?0:2+p);k++)run.at((1.3+k*.75)*w,()=>{const q=this.bzTarget(b);if(!q)return;const a=ang(b.x,b.z,...this.bzLead(q,.6));this.bzCut(run,b.x,b.z,a,.95*w,20,'#ff1c3a',{b:0,l:42,r:.7,may:1})});b.cd=easy?2.6:1.7+p*.5},
 // ---- part three
 // rows of spears run over the floor. Between them there is a path that winds, and it is there from the beginning
 spearway(b,T,p){const A=this.bz.arena,df=this.bzDiff(),easy=!df.fk,run=this.bzRun(b),s=R()<.5?1:-1,K=11,st=A.hz*2/K,gw=easy?3.3:2.55,pd=13.3,v=easy?2*HB:HB,d=this.bzOn(easy?1.9:1.44),m=easy?1:2;this.bzName('The spears are coming. Stay on the path','#ff6a7a');
  for(let q=0;q<m;q++){const S=q?-s:s,t0=q*(K*v+.2);run.at(t0,()=>{const e=this.bzAny(T),k0=clamp(Math.round((e.z*S+A.hz)/st-.5),0,K-1),G=[];let g=e.x+(R()<.5?1:-1)*rnd(2,4.6),u=R()<.5?1:-1;G[k0]=g;for(let i=k0+1;i<K;i++){if(R()<.3)u=-u;G[i]=g+=u*rnd(.5,1.3)}g=G[k0];for(let i=k0-1;i>=0;i--){if(R()<.3)u=-u;G[i]=g+=u*rnd(.5,1.3)}
   for(let i=0;i<K;i++)run.at(i*v,()=>{const z=(-A.hz+(i+.5)*st)*S,h=Math.sqrt(Math.max(0,A.hx*A.hx-Math.max(0,Math.abs(z)-st/2)**2)),c0=((G[i]+A.hx*4)%pd+pd)%pd-A.hx*4,C=[];for(let x=c0;x<h+gw;x+=pd)if(x>-h-gw)C.push(x);let x0=-h;for(const x of[...C,h+gw+9]){const x1=Math.min(h,x-gw);if(x1-x0>.8){const X=x0,l=x1-x0;run.w({x:X,z,a:PI/2,l,r:st/2-.1,d,c:SPR},()=>{this.bzE({a:'gz',x:r1(X),z:r1(z),w:r1(PI/2),r:1.5,l:r1(l),c:SPR,q:1});this.bzLane(X+.3,z,PI/2,l-.6,st/2-.35,21)})}x0=x+gw;if(x0>h)break}})})}b.cd=m*(K*v+.2)+d-.6},
 // ==================================================================== the last song. Five verses, and then it is quiet
 lastsong(b){const df=this.bzDiff(),w=df.wn,z=df.big,easy=!df.fk,run=this.bzRun(b),A=this.bz.arena;b.mode='song';b.cd=30;this.bzName('The last song','#ff1c3a');this.bzBlink(b,0,0,'#ff1c3a');
  const verse1=()=>{this.bzName('Everything burns. Get into the gap','#ff1c3a');if(!easy)for(let k=0;k<2;k++)run.at(1.2+k*1.9,()=>this.bzCirc(0,0,10,7,{...DK,l:3.4}));sun(this,b,run,easy?2:3,.58,verse2)},
   verse2=()=>{this.bzName('Red, then blue','#7a9aff');halves(this,b,run,easy?2:4,1.15*w,()=>run.at(.15,verse3))},
   // a ring on every second beat, and lines in between
   verse3=()=>{this.bzName('Jump to the beat of it','#2a5bff');const t0=this.bzOn(.5);for(let k=0;k<(easy?3:4);k++)run.at(t0+k*(easy?5:4)*HB,()=>this.bzRing(0,0,12,16,k%2?'#2a5bff':'#ff1c3a'));this.bzVoice(b,'rain',easy?3:6,.3,.55);const t1=t0+(easy?15:16)*HB;if(!easy)run.at(t1-.5,()=>{const o=R()*TAU;for(let k=0;k<2;k++)run.at(k*.72*w,()=>spokes(this,b,run,8,o+k*PI/8,1*w,20,0))});run.at(t1+(easy?.2:1.3),verse4)},
   // the edge of the world falls off. What is left is small, and it is not quiet there
   verse4=()=>{this.bzName('The floor is going. Get to the middle','#ff8a5a');const P=[],n=14;for(let i=0;i<n;i++){const a=i*TAU/n;P.push([Math.sin(a)*17.3,Math.cos(a)*17.3,4.3])}const d=this.bzOn(1.9*z),l=(easy?5:5.4)*z;for(const[x,y,r]of P)run.w({x,z:y,r,d,c:HOLE},()=>{this.bzE({a:'x',x:r1(x),z:r1(y),r,c:HOLE,q:1});this.bzZone(x,y,r-.25,l,15,'#ff3a2a','void')});
    for(let i=0;i<(easy?4:7);i++)run.at(d+.1+i*(easy?4:3)*HB,()=>{const q=this.bzAny({x:0,z:0,vx:0,vz:0}),[x,y]=i%3===2?[q.x,q.z]:this.bzLead(q,.7);if(i%2){run.may({x,z:y,r:2.6,d:1*w,c:'#ff1c3a'},()=>{this.bzBoom(x,y,2.6,18,'#ff1c3a',{q:1});if(!easy)this.bzCirc(x,y,6,7,{...DK,l:2})})}else this.bzCut(run,x,y,R()*TAU,1*w,18,'#ff1c3a',{may:1,r:.7})});run.at(d+l-.3,verse5)},
   // the sun comes down. Away from the middle, over three rings, and into the last gap
   verse5=()=>{this.bzName('The last note. Get away from him!','#ffffff');const d=this.bzOn(2.1*z);run.w({x:0,z:0,r:13.5,d,c:SUN},()=>{this.bzBoom(0,0,13.5,34,SUN);for(let k=0;k<3;k++)run.at(.1+k*.96,()=>this.bzRing(0,0,13,15,k%2?'#2a5bff':'#ff1c3a'));run.at(3.5,()=>sun(this,b,run,1,.42,()=>{this.bzName('...','#ffffff');b.mode=null}))})};
  run.at(.6,verse1);void A},
};
// ==================================================================== looks
const at8=c=>c.bi===8,mk=(g,m,o)=>()=>{const q=new THREE.Mesh(g(),m());q.renderOrder=o;return q};
// a piece of floor that is not there any more: black, with an edge that glows, and a crack that goes on a little further
const hole=mk(()=>{const s=new THREE.Shape(),N=22;for(let i=0;i<N;i++){const a=i*TAU/N,r=.93+.07*Math.sin(i*2.7)+.05*Math.sin(i*5.3);s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}return new THREE.ShapeGeometry(s).rotateX(-PI/2)},()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},k:{value:0}},vertexShader:'varying vec2 u;varying vec3 w;void main(){u=position.xz;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:`uniform float t,k;varying vec2 u;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){float r=length(u);vec3 d=normalize(w);vec2 q=u+d.xz/max(.22,-d.y)*.12;float s=length(q),wall=smoothstep(.80,.9,s);vec3 c=mix(vec3(.012,.004,.02),vec3(.045,.008,.02)*(.5+1.*h(floor(vec2(atan(q.x,q.y)*5.,0.)))),wall);float g=exp(-s*3.4)*.16;c+=mix(vec3(1.,.08,.16),vec3(.15,.3,1.),step(0.,u.x))*g;
vec2 z=floor(q*22.);c+=vec3(.9,.8,1.)*step(.985,h(z))*(1.-wall)*(.5+.5*sin(t*2.+h(z+3.)*9.));c+=vec3(1.,.36,.16)*smoothstep(.90,.99,r)*1.3;gl_FragColor=vec4(c,k);
#include <colorspace_fragment>
}`}),2);
// a curtain of light that stands on a lane
const beam=mk(()=>new THREE.BoxGeometry(2,1,1).translate(0,.5,.5),()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color()},a:{value:1}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float a;varying vec3 v;void main(){float s=.6+.4*sin(v.z*90.)*sin(v.x*7.+v.z*31.);gl_FragColor=vec4(mix(c,vec3(1.),.35*(1.-v.y)),a*(1.-v.y)*(1.-v.y)*s);\n#include <colorspace_fragment>\n}'}),14);
// the light of the sun itself, from the sky down to the floor
const ray=mk(()=>new THREE.CylinderGeometry(.25,1,1,10,1,true).translate(0,.5,0).rotateX(PI/2),()=>new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,fog:false}),14),V1=new THREE.Vector3();
export const doomLook={
 bzDoomWarm(){const c=this.bz;for(const[n,f]of[['hole',hole],['dbeam',beam],['dray',ray]]){const m=this.bzPool(n,f);m.position.set(0,OY-60,0);m.scale.setScalar(.01)}void c},
 bzSunRay(x,z,r,k,c){const m=this.bzPool('dray',ray),a=V1.set(0,OY+19,-50);m.position.set(x,OY,z);m.lookAt(a);m.scale.set(r,r,a.distanceTo(m.position));m.material.color.set(c);m.material.opacity=k},
 bzCurtain(f,h,a){const m=this.bzPool('dbeam',beam),u=m.material.uniforms;u.c.value.set(f.c);u.a.value=a;m.position.set(f.x,OY,f.z);m.rotation.y=f.w;m.scale.set(f.r,h,f.l)},
 // while it warns. True: nothing else has to be drawn for it
 bzDoomMark(w,k,dt){const c=this.bz,t=this.t,A=c.arena;if(!at8(c))return false;
  if(w.c===KEY[0]||w.c===KEY[1]){if(k>.55)this.bzCurtain({x:w.x,z:w.z,w:w.w,r:w.r*.96,l:w.l,c:w.c},.5+1.5*(k-.55),.5);return true}
  if((w.c===RED||w.c===BLUE)&&w.r>9){const s=Math.sin(w.w),o=Math.cos(w.w),n=this.bzLo()?1:2;for(let i=0;i<n;i++)if(R()<dt*34*(.3+k)&&this.bzJn(1)){const u=R()*w.l,e=rnd(-w.r,w.r),x=w.x+s*u+o*e,z=w.z+o*u-s*e;if(Math.hypot(x,z)<A.hx)this.fx.emit(x,OY+.1,z,0,rnd(2,4+5*k),0,w.c,rnd(.4,.8),-1,rnd(.25,.5),-.4)}return true}
  if(w.c===SPR){const s=Math.sin(w.w),o=Math.cos(w.w),n=Math.max(1,Math.round(w.l/(this.bzLo()?3:1.9)));if(k>.3)for(let i=0;i<n;i++){const u=(i+.5)/n*w.l;this.bzM('spear',w.x+s*u,-2.55+.45*clamp((k-.3)*2,0,1)+.05*Math.sin(t*30+i)*k,w.z+o*u,i*1.3,1)}return true}
  if(w.c===HOLE){ // pieces of it are loose already
   const n=this.bzLo()?3:6;for(let i=0;i<n;i++){const a=i*2.4+w.x,l=w.r*(.3+.6*((i*5)%n)/n);this.bzM('flake',w.x+Math.sin(a)*l,.1+.16*k*Math.abs(Math.sin(t*(17+i)+i)),w.z+Math.cos(a)*l,a,1.6,1.1,1.6,PI/2+.15*k*Math.sin(t*23+i),0,'#3a1c26')}if(R()<dt*12*k)this.fx.dust(w.x+rnd(-w.r,w.r)*.7,OY+.1,w.z+rnd(-w.r,w.r)*.7,1,2);return true}
  if(w.c===RAY){const u=k*w.l,x=w.x+Math.sin(w.w)*u,z=w.z+Math.cos(w.w)*u;this.bzSunRay(x,z,.4+.5*k,.22+.3*k,'#ff7a6a');this.bzGl(x,.4,z,2+k,RAY,.6);return true}
  if(w.c===SUN&&w.r>13){ // the sun itself comes down. The one in the sky goes out while it does
   const y=6.2+34*Math.pow(1-k,1.5);this.bzBlackSun(0,0,.9+.6*k,0,y,1+.5*k);this.bzShad(0,0,5+7*k,.055);if(R()<dt*60*k&&this.bzJn(1)){const a=R()*TAU,l=rnd(8,14);this.fx.emit(Math.sin(a)*l,OY+rnd(.2,3),Math.cos(a)*l,-Math.sin(a)*9,rnd(1,5),-Math.cos(a)*9,R()<.5?'#ff1c3a':'#2a5bff',.6,0,.5,-.3)}c.sunD=c.T;return true}
  return false},
 // once a frame: the sky's own sun steps aside while it is down here
 bzDoomSun(dt){const c=this.bz;if(!at8(c)||c.st!=='fight')return;const on=c.T-(c.sunD===undefined?-9:c.sunD)<.7?1:0;c.sunK=(c.sunK||0)+(on-(c.sunK||0))*Math.min(1,dt*6)},
 // events that mean more here. True: the rest of the game does not have to draw anything for it
 bzDoomEv(ev){const c=this.bz;if(!at8(c)||ev.a!=='gz')return false;const S=this.bzSty(0,0,0),au=this.audio,A=c.arena,s=Math.sin(ev.w),o=Math.cos(ev.w),mx=ev.x+s*ev.l/2,mz=ev.z+o*ev.l/2,P={x:mx,y:OY+1,z:mz},once=(k,n)=>{if(c[k]>c.T)return false;c[k]=c.T+n;return true},shk=v=>{this.view.shake=Math.max(this.view.shake,v)};
  if(ev.c===KEY[0]||ev.c===KEY[1]){c.F.push({k:'key',t:c.T,lf:.42,x:ev.x,z:ev.z,w:ev.w,r:ev.r,l:ev.l,c:ev.c});if(once('dkT',.08)){au.play('zapp',null,.7);au.play('swell',null,.35);shk(.22)}for(let i=this.bzJn(7);i>0;i--)this.fx.emit(ev.x+rnd(-ev.r,ev.r),OY+.2,rnd(-A.hz,A.hz),0,rnd(4,11),0,ev.c,rnd(.3,.6),9,rnd(.2,.4),-.5);return true}
  if((ev.c===RED||ev.c===BLUE)&&ev.r>9){c.F.push({k:'half',t:c.T,lf:.8,x:ev.x,z:ev.z,w:ev.w,r:ev.r,l:ev.l,c:ev.c});au.play('expl',null,1);au.play(ev.c===RED?'whoosh':'glass',null,.8);shk(.75);this.bzBits(S,mx,.3,mz,10,8,12,9);return true}
  if(ev.c===SPR){c.F.push({k:'srow',t:c.T,lf:.62,x:ev.x,z:ev.z,w:ev.w,l:ev.l});if(once('dsT',.05)){au.play('clang',P,.35);au.play('whoosh',P,.5);shk(.14)}for(let i=this.bzJn(3);i>0;i--){const u=R()*ev.l;this.fx.emit(ev.x+s*u,OY+.2,ev.z+o*u,rnd(-3,3),rnd(3,8),rnd(-3,3),SPR,rnd(.25,.45),12,rnd(.18,.34),-.5)}return true}
  if(ev.c===RAY){c.F.push({k:'sray',t:c.T,lf:.4,x:ev.x,z:ev.z,w:ev.w,r:ev.r,l:ev.l,c:RAY});au.play('zapp',P,.8);return true}
  return false},
 bzDoomF(f,u){const T=this.t;switch(f.k){
  case'key':this.bzCurtain(f,7*Math.min(1,u*12),.62*Math.pow(1-u/.42,1.5));return true;
  case'half':{const q=u/.8,h=Math.min(1,u*9)*Math.pow(1-q,1.2),A=this.bz.arena,p=this.camera.position,s=Math.sin(f.w),o=Math.cos(f.w),red=f.c===RED,st=this.bzLo()?4.4:2.7;this.bzMark(1,f.x+s*f.l/2,f.z+o*f.l/2,f.r*2,f.l,f.w,f.c,1,f.l,.9*(1-q));if(h>.04)for(let a=1,i=0;a<f.l;a+=st)for(let e=-f.r+1;e<f.r;e+=st,i++){const j=((i*7919)%17)/17-.5,x=f.x+s*(a+j)+o*(e-j),z=f.z+o*(a+j)-s*(e-j);if(Math.hypot(x,z)>A.hx-.4||Math.hypot(p.x-x,p.z-z)<4)continue;if(red)this.bzM('flame',x,0,z,i+T,1+.5*h,h*(1.9+1.3*j+.3*Math.sin(i+T*13)));else this.bzM('glass',x,0,z,i*1.7,1.5,h*(2.6+2*j),1.5,j*.5,j*.7,'#5a86ff')}return true}
  case'srow':{const s=Math.sin(f.w),o=Math.cos(f.w),n=Math.max(1,Math.round(f.l/(this.bzLo()?2:1.15))),p=this.camera.position,y=u<.09?-2.2+u/.09*4.3:2.1-Math.max(0,u-.36)*16;for(let i=0;i<n;i++){const q=(i+.5)/n*f.l,x=f.x+s*q,z=f.z+o*q;if(Math.hypot(p.x-x,p.z-z)>3)this.bzM('spear',x,y+.25*Math.sin(i*2.4),z,i*1.3,1.05,1.05,1.05,.1*Math.sin(i*4.1),.1*Math.sin(i*2.9))}return true}
  case'sray':{const q=u/.4,g=Math.min(1,q*2.2),x=f.x+Math.sin(f.w)*f.l*g,z=f.z+Math.cos(f.w)*f.l*g;this.bzSunRay(x,z,1.5*(1-q),.75*(1-q),'#ffd0c0');this.bzCurtain({...f,r:f.r,l:f.l*g},2.2,.85*(1-q));return true}}return false},
 // the floor is gone here. k: it opens, and at the end it closes again
 bzVoid(z,dt){const T=this.bz.T,k=clamp((T-z.t0+.15)*6,0,1)*clamp((z.end-T)*2.2,0,1),m=this.bzPool('hole',hole),u=m.material.uniforms,t=this.t;u.t.value=this.bzCalm()?0:t;u.k.value=Math.min(1,k*1.5);m.position.set(z.x,OY+.058,z.z);m.rotation.y=z.x*3;m.scale.setScalar((z.r+.3)*(.3+.7*k));this.bzGl(z.x,.3,z.z,z.r*1.5,'#ff3a2a',.14*k);
  const a=T-z.t0,b=z.end-T,n=this.bzLo()?4:9,y=a<.9?-a*a*9:b<.45?-b*b*20:-99;if(y>-5)for(let i=0;i<n;i++){const w=i*2.4+z.x,l=z.r*(.25+.62*((i*5)%n)/n);if(a<.9){const q=(1-a/.9)**1.4;this.bzM('flake',z.x+Math.sin(w)*l*(1-a*.5),.09,z.z+Math.cos(w)*l*(1-a*.5),w+a*3,2.2*q,1.5*q,2.2*q,PI/2+a*4,a*3,'#3a1c26')}else this.bzM('flake',z.x+Math.sin(w)*l,.1-y*.4,z.z+Math.cos(w)*l,w,2*(1-b),1.3,2*(1-b),PI/2+b*5,b*3,'#4a2430')}
  if(R()<dt*9&&this.bzJn(1)){const w=R()*TAU;this.fx.emit(z.x+Math.sin(w)*z.r*.8,OY+.1,z.z+Math.cos(w)*z.r*.8,0,rnd(2,5),0,R()<.5?'#ff3a2a':'#4a78ff',.7,-1,.3,-.4)}},
};
