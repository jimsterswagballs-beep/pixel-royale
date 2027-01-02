// "Boss Rush": what flies around in a fight. Sparks and little solid pieces that belong to each boss, on every hit, landing, big attack and new part, and the looks of single attacks (steam vents, fries, the black sun, burning lines, spirits, ricochets, a bluff that breaks).
// Only looks, from events that everybody gets anyway. The sparks come from the shared pool (fx.js), the pieces from one of our own; J.b is how many sparks may still start, so a wild second can not slow the game down. Fewer on Low.
import * as THREE from 'three';
import {clamp} from './data.js';
const OY=500,R=Math.random,PI=Math.PI,TAU=PI*2,rnd=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0],D0=new THREE.Vector3();
// C: colours of the sparks. m, K, s: the pieces, their colours and sizes. g: how fast they fall
const STY={bao:{C:['#fff6ea','#ffcf5a','#ff9a3c'],m:'crumb',K:['#fff4e0','#ffe0b0','#c8863c'],s:[.5,1.1],g:20},
 ucg:{C:['#ffd88a','#ff6060','#ffffff'],m:'flake',K:['#a49ab0','#d0cadc','#ff6060'],s:[.5,1],g:24},
 fung:{C:['#bff6ff','#44eaff','#bd7aff'],m:'blob',K:['#8ff0ff','#bd7aff','#dffcff'],s:[.1,.2],g:9},
 zach:{C:['#f9e84c','#fff6b0','#c8b8ff'],m:'shard',K:['#d8ccff','#fff2a0'],s:[.5,1.1],g:18},
 fella:{C:['#ff8a9a','#ff2845','#ffe0d0'],m:'crumb',K:['#c8925c','#a8743e','#6a9a4a'],s:[.4,.9],g:22},
 will:{C:['#9dffb0','#e0ffe8','#5affb0'],m:'shard',K:['#9dffb0','#e0ffe8'],s:[.4,.8],g:8},
 jackson:{C:['#ff9a3c','#ffd28a','#c8783a'],m:'leaf',K:['#8a9a3a','#c8783a','#e0a84a'],s:[.6,1.1],g:10},
 mason:{C:['#7dd3ff','#ffffff','#ffd34a'],m:'crumb',K:['#ffd34a','#d8452e','#7dd3ff'],s:[.5,.9],g:20},
 darrel:{C:['#ff7ab8','#ffe94a','#7dfcff','#7dff9a'],m:'paper',K:['#ff7ab8','#ffe94a','#7dfcff','#7dff9a','#b98cff'],s:[.8,1.4],g:7},
 doom:{C:['#ff1c3a','#ff5a4a','#2a5bff'],m:'flake',K:['#1a060e','#3a0c18','#ff1c3a'],s:[.6,1.2],g:12},
 cg17:{C:['#8fe4ff','#ffffff','#ff8a2a'],m:'shard',K:['#bff0ff','#ffffff','#ff9a4a'],s:[.4,.9],g:16},
 cg17b:{C:['#ff5068','#ffffff','#c39bff'],m:'shard',K:['#ff8a9a','#ffffff','#b98cff'],s:[.4,.9],g:16},
 cg17c:{C:['#ffe25a','#ff9a2a','#ff4a1a'],m:'crumb',K:['#ffce7a','#c87828','#fff0a0'],s:[.5,1],g:20}};
// a sun that is black, with a crown of light. k: how full it is, f: how much it bursts
const sunO=()=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},k:{value:0},f:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float t,k,f;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x),R=.36;float w=.5+.5*sin(a*9.+t*2.3)*sin(a*5.-t*1.7),s=pow(.5+.5*sin(a*23.+t*.9),3.);
float g=exp(-max(0.,r-R)*(13.-7.*f))*(.85+.5*w*k)+exp(-abs(r-R)*60.)*1.5+s*exp(-max(0.,r-R)*(6.5-4.*f))*(.35+.5*k)*step(R,r);vec3 c=mix(vec3(1.,.09,.2),vec3(1.,.62,.4),exp(-abs(r-R)*34.));c=mix(c,vec3(.2,.38,1.),.55*smoothstep(.1,.8,u.x)*smoothstep(.02,.2,r-R));
float al=max(step(r,R),clamp(g,0.,1.));vec3 o=r<R?c*pow(r/R,12.)*.8:c*g;gl_FragColor=vec4(o,al*(1.-f*f)*smoothstep(1.,.8,r));
#include <colorspace_fragment>
}`}));o.renderOrder=17;return o};
// where the fries of one line lie: how far along it, a little to the side, and how they are turned
const FRY=[0,.5,-.35,.2,-.5,.4,-.1,.3];
export const rushJuice={
 bzJ(){const c=this.bz;return c.J||(c.J={b:300,A:Array.from({length:this.bzLo()?22:70},()=>({l:0})),i:0,hT:0,pT:0,wT:0,bg:null})},
 bzJuiceWarm(bi){const L=new Set({0:['grate','jet'],4:['gknife','glass','slash','eknife'],6:['fry','star','slash'],7:['bcake'],8:['flame','spear','glass','flake'],9:['glass','flame','blob','crumb'],10:['spear','blob','crumb','arrow'],11:['bpan','stove','cutter','rpin','pcake','gpizza','plate','flame','crumb']}[bi]||[]);L.add('shard');for(const b of this.bz.B)L.add((STY[b.k]||STY.bao).m);for(const n of L)this.bzM(n,0,-60,0,0,.01);if(bi===8){this.bzBlackSun(0,0,0,1);this.bzDoomWarm()}if(bi===9)this.bzIceDraw({x:0,z:0,r:.01,t0:this.bz.T-1,end:this.bz.T+9},0)},
 // how many of n sparks may start now
 bzJn(n){const J=this.bzJ(),k=Math.max(1,Math.round(n*clamp(this.fx.density,.25,1)));if(k>J.b)return Math.max(0,J.b|0);J.b-=k;return k},
 bzSty(x,z,i){const c=this.bz;let b=i!==undefined?c.B[i]:null;if(!b){let d=1e9;for(const q of c.B){if(q.hp<=0&&c.B.length>1)continue;const l=(q.x-x)**2+(q.z-z)**2;if(l<d){d=l;b=q}}}return STY[b&&(b.dm?'doom':b.k)]||STY.bao},
 // sparks to all sides and up. v: how fast, up: how much they rise, r: how far from the middle they start
 bzJs(S,x,y,z,n,v,up,r=0,C){for(let i=this.bzJn(n);i>0;i--){const a=R()*TAU,s=v*rnd(.4,1),q=Math.sin(a),o=Math.cos(a);this.fx.emit(x+q*r,OY+y,z+o*r,q*s,up*rnd(.3,1),o*s,C||pick(S.C),rnd(.35,.75),15,rnd(.16,.4),-.5,.5)}},
 // solid pieces that fly, turn and lie for a moment
 bzBits(S,x,y,z,n,v,up,r=0,m,K){const J=this.bzJ(),N=J.A.length;for(let i=Math.min(N>>1,Math.max(1,Math.round(n*(N<40?.4:1))));i>0;i--){const q=J.A[J.i=(J.i+1)%N],a=R()*TAU,s=v*rnd(.35,1);q.m=m||S.m;q.c=pick(K||S.K);q.x=x+Math.sin(a)*r;q.y=y;q.z=z+Math.cos(a)*r;q.vx=Math.sin(a)*s;q.vz=Math.cos(a)*s;q.vy=up*rnd(.45,1);q.g=S.g;q.s=rnd(S.s[0],S.s[1]);q.a=R()*TAU;q.w=rnd(-9,9);q.t=0;q.l=rnd(.7,1.25)}},
 bzRico(p){const S=STY.jackson;this.bzJs(S,p.x,1.3,p.z,9,8,6,0,'#ffe0a0');this.bzBits(S,p.x,1.3,p.z,1,5,5);const J=this.bzJ(),T=this.bz.T;if(T>J.pT){J.pT=T+.07;this.fx.ring(D0.set(p.x,OY+1.2,p.z),1.6,'#ffd28a',.22);this.audio.play('clang',{x:p.x,y:OY+1,z:p.z},.35)}},
 // ------------------------------------------------------------------ one event of the host. Called before it is carried out, so a mark that goes away is still there
 bzJuiceEv(ev){const c=this.bz,T=c.T;if(c.st==='cut')return;const J=this.bzJ();switch(ev.a){
  case'x':{const S=this.bzSty(ev.x,ev.z),r=ev.r,sm=ev.q===1||ev.q===2;if(ev.q===2&&ev.c==='#fff0d8'){c.F.push({k:'jet',t:T,lf:.62,x:ev.x,z:ev.z,o:R()*TAU});if(R()<.4)this.bzBits(S,ev.x,.4,ev.z,1,3,10);return}
   this.bzJs(S,ev.x,.5,ev.z,sm?5+r*2:10+r*5,3+r*1.3,sm?7:9,r*.4);this.bzBits(S,ev.x,.5,ev.z,sm?1:1+r*1.2,2.5+r*.9,sm?7:10,r*.3);if(r>=5){this.bzJs(S,ev.x,.3,ev.z,34,10+r,3,r*.8);this.fx.ring(D0.set(ev.x,OY+.5,ev.z),r*1.7,S.C[0],.6)}break}
  case's':{const S=this.bzSty(ev.x,ev.z);this.bzJs(S,ev.x,.4,ev.z,16,ev.v*1.05,2.6,.8,ev.c);break}
  case'sw':{const S=this.bzSty(ev.x,ev.z),n=this.bzJn(ev.r>20?46:12);if(ev.r>20&&c.bi===8)c.F.push({k:'sunb',t:T,lf:.6,x:ev.x,z:ev.z});for(let i=0;i<n;i++){const a=ev.w+(R()*2-1)*ev.hf,l=Math.min(ev.r,this.bz.arena.hx)*Math.sqrt(rnd(.1,1)),s=Math.sin(a),o=Math.cos(a);this.fx.emit(ev.x+s*l,OY+.4,ev.z+o*l,s*5,rnd(3,8),o*5,pick(S.C),rnd(.4,.8),10,rnd(.2,.45),-.5,.4)}if(ev.r<12)for(let i=0;i<3;i++){const a=ev.w+(R()*2-1)*ev.hf;this.bzBits(S,ev.x+Math.sin(a)*ev.r*.8,.6,ev.z+Math.cos(a)*ev.r*.8,1,4,7)}break}
  case'gz':{const S=this.bzSty(ev.x,ev.z),l=ev.l||46,A=c.arena,wide=(ev.r||1)>1.5,s=Math.sin(ev.w),o=Math.cos(ev.w);if(ev.c==='#ffd34a')break;for(let i=this.bzJn(wide?16:8);i>0;i--){const u=R()*l,e=rnd(-1,1)*(ev.r||1),x=ev.x+s*u+o*e,z=ev.z+o*u-s*e;if(Math.abs(x)>A.hx||Math.abs(z)>A.hz)continue;this.fx.emit(x,OY+.3,z,rnd(-2,2),rnd(3,8),rnd(-2,2),R()<.5?ev.c||S.C[0]:pick(S.C),rnd(.35,.7),11,rnd(.18,.42),-.5,.3)}break}
  case'stk':{const S=this.bzSty(ev.x,ev.z);for(let i=0;i<7;i++){const l=4+i*5;this.bzJs(S,ev.x+Math.sin(ev.w)*l,.3,ev.z+Math.cos(ev.w)*l,4,5,7,.8);this.bzBits(S,ev.x+Math.sin(ev.w)*l,.3,ev.z+Math.cos(ev.w)*l,1,4,8)}break}
  case'cl':if(ev.p)for(const b of c.B)if(b.hp>0){const S=this.bzSty(0,0,c.B.indexOf(b));this.bzJs(S,b.x,b.y+2.4,b.z,70,15,13,.6);this.bzJs(S,b.x,.3,b.z,30,20,2.5,1.4);this.bzBits(S,b.x,b.y+2,b.z,20,9,13,.6);this.fx.ring(D0.set(b.x,OY+.3,b.z),15,S.C[0],.8)}break;
  case'brk':{const b=c.B[ev.b];if(b){const S=this.bzSty(0,0,ev.b);this.bzJs(S,b.x,b.y+2.6,b.z,36,13,11,.5);this.bzBits(S,b.x,b.y+2.2,b.z,16,8,11,.5)}break}
  case'fell':{const b=c.B[ev.b];if(b){const S=this.bzSty(0,0,ev.b);this.bzJs(S,b.x,2,b.z,50,13,12,.5);this.bzBits(S,b.x,2,b.z,18,8,12,.5)}break}
  case'bh':for(const[i,v,cr,id,x,y,z]of ev.l){if(id!==this.me.id||v<14||T<J.hT||!c.B[i])continue;J.hT=T+.07;const S=this.bzSty(0,0,i),p=this.me.pos,l=Math.hypot(p.x-x,p.z-z)||1,dx=(p.x-x)/l,dz=(p.z-z)/l,hv=v>=34||cr;for(let k=this.bzJn(hv?14:7);k>0;k--)this.fx.emit(x+dx*.6,OY+y,z+dz*.6,dx*rnd(1,5)+dz*rnd(-7,7),rnd(0,8),dz*rnd(1,5)-dx*rnd(-7,7),pick(S.C),rnd(.25,.5),16,rnd(.14,.34),-.5,.3);this.bzBits(S,x+dx,y,z+dz,hv?3:1,hv?6:4,6)}break;
  case'p':{const L=ev.L;if(L.length<4)break;if(ev.o.g==='twig'&&ev.o.w&&L[3]>30){const s=Math.sin(L[2]),o=Math.cos(L[2]),x=L[0]+s*2.2,z=L[1]+o*2.2;c.F.push({k:'muz',t:T,lf:.16,x,z,w:L[2]});for(let i=this.bzJn(8);i>0;i--)this.fx.emit(x,OY+1.4,z,s*rnd(6,16)+rnd(-3,3),rnd(-1,4),o*rnd(6,16)+rnd(-3,3),R()<.5?'#fff0b0':'#ff9a3c',rnd(.15,.35),6,rnd(.2,.4),-.6);break}
   if(T<J.wT||L.length>48)break;J.wT=T+.09;const S=this.bzSty(L[0],L[1]);this.bzJs(S,L[0],1.3,L[1],4,4,3);break}
  // a bluff: the mark breaks like glass and the pieces fall
  case'wx':{const w=c.W.find(q=>q.id===ev.id);if(!w)break;c.F.push({k:'wx',t:T,lf:.32,x:w.x,z:w.z,w:w.w,l:w.l,r:w.r});const A=c.arena,S=STY.will,n=w.l?6:3;for(let i=0;i<n;i++){const u=w.l?(i+rnd(.2,.8))/n*Math.min(w.l,26):R()*w.r,a=w.l?w.w:R()*TAU,x=w.x+Math.sin(a)*u,z=w.z+Math.cos(a)*u;if(Math.abs(x)>A.hx||Math.abs(z)>A.hz)continue;this.bzBits(S,x,.15,z,2,2.6,7,w.r*.6,'shard',[w.c,'#c8c4dc','#ffffff']);this.bzJs(S,x,.2,z,2,2.5,4,w.r*.5,'#e0dcf4')}break}}},
 // ------------------------------------------------------------------ a mark on the floor that has a look of its own while it warns. The mark itself is drawn as always
 bzMarkLook(w,k,dt){const c=this.bz,bi=c.bi,t=this.t;
  if(bi===0&&w.r===2.45){ // the grates of the steamer: they rattle, and steam comes out before they blow
   this.bzM('grate',w.x,.02+.05*k*k*Math.abs(Math.sin(t*23+w.x)),w.z,w.x+w.z,1,1,1,.03*k*Math.sin(t*31+w.z));if(R()<dt*(1.5+9*k*k)*clamp(this.fx.density,.3,1))this.fx.puff(w.x+rnd(-.8,.8),OY+.2,w.z+rnd(-.8,.8),0,1.5+3*k,0,'#fff6ea',.5,.6+.4*k,1.5,.42,0,1)}
  else if(bi===6&&w.l){
   if(w.c==='#ffd34a'&&w.r===.5){if(k>.5)this.bzFries(w,14*Math.pow(1-(k-.5)*2,1.2)+.22,1)}
   else if(w.c==='#ff9a3c'&&w.r===.8){const x=w.x+Math.sin(w.w)*w.l,z=w.z+Math.cos(w.w)*w.l,q=clamp(k*2,0,1);this.bzBeam(w.x,w.z,x,z,.035+.02*k,'#ffd28a',0,1.3);this.bzM('star',x,1.3,z,t*3,q*(.8+.25*Math.sin(t*9)),undefined,undefined,0,t*2,'#ffd28a');this.bzGl(x,1.3,z,1.4*q,'#ff9a3c',.5)}}
  else if(bi===6&&w.c==='#9dffb0'&&w.r===.9){const q=clamp((k-.12)*1.5,0,1),s=Math.sin(t*3+w.x);this.bzPut('ghost',w.x+.12*s,OY+.35+1.1*q,w.z,2.5*q,.1*s);this.bzGl(w.x,.4,w.z,1.5*q,'#9dffb0',.2+.06*s);if(R()<dt*7)this.fx.emit(w.x+rnd(-.5,.5),OY+.2,w.z+rnd(-.5,.5),0,rnd(1,2.4),0,'#9dffb0',.7,-.4,.24)}
  else if(w.g==='cake'&&w.r>9){const y=40*Math.pow(1-k,1.3),j=.035*Math.sin(t*7);this.bzM('bcake',w.x,y,w.z,t*.5,1.55*(1-j),1.55*(1+j),1.55*(1-j));this.bzShad(w.x,w.z,3+4.6*k,.055)}},
 // one line of fries. y: how high, q: how much is left of them
 bzFries(w,y,q){const A=this.bz.arena,p=this.camera.position,s=Math.sin(w.w),o=Math.cos(w.w),st=this.bzLo()?4.2:2.3;for(let i=0,u=.6;u<w.l;u+=st,i++){const e=FRY[i&7],x=w.x+s*u+o*e*.3,z=w.z+o*u-s*e*.3;if(Math.abs(x)>A.hx-.3||Math.abs(z)>A.hz-.3||Math.hypot(p.x-x,p.z-z)<3.4)continue;this.bzM('fry',x,y*(1+.12*e),z,w.w+e*.5,q,q,1,y>.4?e*2+y*.14:e*.1)}},
 bzBlackSun(x,z,k,f,y=6.2,s=1){const m=this.bzPool('bsun',sunO),u=m.material.uniforms;u.t.value=this.bzCalm()?1:this.t;u.k.value=k;u.f.value=f;{const p=this.camera.position,dx=x-p.x,dz=z-p.z,l=Math.hypot(dx,dz)||1;m.position.set(x+dx/l*1.6,OY+y,z+dz/l*1.6)}m.quaternion.copy(this.camera.quaternion);m.scale.setScalar((4+6.5*k)*(1+f*.9)*s)},
 // one short effect. u: how old it is, 0 to 1. False: not one of ours
 bzJuiceF(f,dt){const u=(this.bz.T-f.t)/f.lf,p=this.camera.position;switch(f.k){
  case'jet':{if(Math.hypot(p.x-f.x,p.z-f.z)<4.5)return true;const g=clamp(u*7,0,1),e=clamp((u-.45)*1.9,0,1),w=(.55+.45*g)*(1-e);if(w>.03)this.bzM('jet',f.x,e*1.6,f.z,f.o+u*3,w,g*(1.05+.3*u),w);this.bzM('grate',f.x,.05+.9*Math.sin(Math.min(1,u*1.6)*PI),f.z,f.o+u*7,1,1,1,.35*Math.sin(u*19)*(1-u));return true}
  case'fry':if(u<.12)this.bzFries(f,.22+.5*Math.sin(u/.12*PI),1);else this.bzFries(f,.22-.4*Math.max(0,u-.5),Math.max(.05,1-Math.max(0,u-.45)*1.8));return true;
  case'burn':{const A=this.bz.arena,h=1.25*Math.min(1,u*9)*(1-u)**1.3,s=Math.sin(f.w),o=Math.cos(f.w),st=this.bzLo()?3:1.7;if(h>.05)for(let l=2.6,i=0;l<f.l;l+=st,i++){const x=f.x+s*l,z=f.z+o*l;if(Math.hypot(x,z)>A.hx)break;if(Math.hypot(p.x-x,p.z-z)<4)continue;this.bzM('flame',x,0,z,i*2+this.t,.55+.5*h,h*(.85+.3*Math.sin(i*3.1+this.t*13)))}return true}
  case'wx':{const q=(1-u)*(1-u),c='#a8a4c0';if(f.l)this.bzMark(1,f.x+Math.sin(f.w)*f.l/2,f.z+Math.cos(f.w)*f.l/2,f.r*2*(1-u*.75),f.l,f.w,c,0,f.l,.5*q);else this.bzMark(0,f.x,f.z,f.r*2*(1-u*.4),f.r*2*(1-u*.4),0,c,0,1,.5*q);return true}
  case'sunb':this.bzBlackSun(f.x,f.z,1,u);return true;
  case'muz':{const x=f.x,z=f.z,q=1-u;this.bzGl(x,1.5,z,3.4*q,'#ffd28a',.9);this.bzM('slash',x+Math.sin(f.w)*.9,1.4,z+Math.cos(f.w)*.9,f.w,.5*q,.9*q,1.9*q,0,0,'#ffe9a0');for(const s of[-1,1])this.bzM('slash',x,1.4,z,f.w+s*.9,.35*q,.6*q,1.1*q,0,0,'#ffb04a');return true}}return false},
 // ------------------------------------------------------------------ once a frame
 bzJuice(dt){const c=this.bz,J=this.bzJ(),T=c.T,lo=this.bzLo(),fight=c.st==='fight';J.b=Math.min(lo?130:480,J.b+dt*(lo?260:900));
  const C=this.camera.position,A=c.arena;for(const q of J.A){if(q.l<=0)continue;q.t+=dt;if(q.t>q.l||c.st==='cut'){q.l=0;continue}q.vy-=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.a+=q.w*dt;const f=q.s*.25;if(q.y<f&&q.vy<0){q.y=f;q.vy*=-.38;q.vx*=.55;q.vz*=.55;q.w*=.5;if(q.vy<1.2)q.vy=q.w=0}if(Math.abs(q.x)>A.hx+1||Math.abs(q.z)>A.hz+1){q.l=0;continue}if(Math.hypot(q.x-C.x,q.y+OY-C.y,q.z-C.z)<2.4)continue;const s=q.s*clamp((q.l-q.t)*5,0,1);this.bzM(q.m,q.x,q.y,q.z,q.a,s,s,s,q.a*1.3,0,q.c)}
  if(!fight&&c.st!=='enc')return;const dn=clamp(this.fx.density,.25,1);
  // a big moment begins
  if(c.bgp&&c.bgp!==J.bg&&T<c.bgp.end)for(const b of c.B)if(b.hp>0){const S=this.bzSty(0,0,c.B.indexOf(b));this.bzJs(S,b.x,b.y+.4,b.z,46,7,17,1.2);this.bzBits(S,b.x,b.y+1,b.z,12,6,15,1);this.fx.ring(D0.set(b.x,OY+.4,b.z),12,S.C[0],.7)}J.bg=c.bgp;
  for(const b of c.B){if(b.hp<=0||b.hide||!b.v)continue;const S=STY[b.dm?'doom':b.k]||STY.bao,v=b.v,sp=Math.hypot(v.vx,v.vz);
   // he gets ready: everything is pulled to him
   if(b.sm===2&&fight&&R()<dt*55*dn&&this.bzJn(1)){const a=R()*TAU,l=rnd(2.6,4.4),y=rnd(-1.6,2.4);this.fx.emit(b.x+Math.sin(a)*l,OY+Math.max(.1,b.y+2.4+y),b.z+Math.cos(a)*l,-Math.sin(a)*l*2.9,-y*2.9,-Math.cos(a)*l*2.9,pick(S.C),.34,0,rnd(.25,.5),-.6)}
   // he charges: a tail of sparks, and pieces off the floor
   if(sp>15&&b.y<2.5){for(let i=0;i<2;i++)if(R()<dt*45*dn&&this.bzJn(1))this.fx.emit(b.x+rnd(-1,1),OY+b.y+rnd(.2,3),b.z+rnd(-1,1),-v.vx*.12+rnd(-2,2),rnd(1,5),-v.vz*.12+rnd(-2,2),pick(S.C),rnd(.3,.6),6,rnd(.25,.5),-.5);if(R()<dt*7*dn)this.bzBits(S,b.x,.3,b.z,1,5,8,.6)}}
  // the larger marks: motes rise out of them, more and more until they go off
  let n=0;for(const w of c.W){if(w.r<2.2||w.r===2.45||w.c==='#8df0ff')continue;if(++n>(lo?3:8))break;const k=(T-w.t0)/w.d;if(k<.3||k>1||R()>dt*(5+20*k)*dn||!this.bzJn(1))continue;let x,z;if(w.l){const u=R()*w.l,e=rnd(-.9,.9)*w.r;x=w.x+Math.sin(w.w)*u+Math.cos(w.w)*e;z=w.z+Math.cos(w.w)*u-Math.sin(w.w)*e}else{const a=R()*TAU,l=Math.sqrt(R())*w.r*.92;x=w.x+Math.sin(a)*l;z=w.z+Math.cos(a)*l}if(Math.abs(x)<A.hx&&Math.abs(z)<A.hz)this.fx.emit(x,OY+.15,z,0,rnd(1.5,3+3*k),0,w.c,rnd(.3,.55),-1,rnd(.14,.28),-.5)}},
};
