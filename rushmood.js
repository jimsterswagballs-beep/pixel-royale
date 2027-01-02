// "Boss Rush": what the screen does while a fight follows its song (the beat comes from rushbeat.js, c.bt). Everything stays at the edges, high up or behind the arena, so the marks on the floor are always clear.
//  LOOK: one entry for each look. A fight names one in BOP. Another look only needs an entry here:
//   edge: colours at the edge of the screen, one after the other, and ek how strong · dark: how far the corners close in · split: red and blue come apart on big hits
//   drift: 0 paper that falls, 1 embers and ash, with four colours C and how many n · beams: colours of the searchlights behind the arena · cracks: two colours, light that breaks through at the end · fire: fountains at the back on big hits
// Each of them is one draw call, whatever the number. Nothing blinks faster than the beat (at most 2.1 times a second), and with "Reduce flashing" nothing pulses at all.
import * as THREE from 'three';
import {clamp,lerp} from './data.js';
const OY=500,PI=Math.PI,TAU=PI*2,R=Math.random,C0=new THREE.Color();
export const LOOK={
 stage:{edge:['#ff5ac8','#44d8ff','#ffcf5a','#ff4a5a'],ek:.5,dark:.12,split:0,drift:{k:0,C:['#ffcf5a','#ff5a7a','#ff5ac8','#44d8ff'],n:260},beams:['#ffcf5a','#ff5ac8','#44d8ff','#ff4a5a'],fire:['#ffe25a','#ff9a2a','#ffffff']},
 eclipse:{edge:['#ff1c3a','#2a5bff'],ek:.42,dark:.62,split:1,drift:{k:1,C:['#ff3a2a','#ff8a3a','#4a78ff','#3a2c34'],n:320},beams:null,cracks:['#ff1c3a','#2a5bff'],fire:null},
 oven:{edge:['#ff5a1a','#ff9a2a','#ff2a10','#ff7a1a'],ek:.34,dark:.3,split:0,drift:{k:1,C:['#ff5a1a','#ff9a2a','#ffd24a','#4a2a28'],n:380},beams:null,burn:1,fire:['#ffe25a','#ff8a2a','#ff4a1a']}};
const COL='\n#include <colorspace_fragment>\n';
// paper or embers in a box round the camera. Where each one is follows from the time alone, so there is nothing to work out per piece
const driftO=n=>{const g=new THREE.BufferGeometry(),s=new Float32Array(n*4),p=new Float32Array(n*3);for(let i=0;i<n*4;i++)s[i]=R();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('s',new THREE.BufferAttribute(s,4));
 const o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{t:{value:0},a:{value:0},m:{value:0},p:{value:0},h:{value:600},c:{value:new THREE.Vector3()},k:{value:[0,1,2,3].map(()=>new THREE.Color())}},
  vertexShader:`attribute vec4 s;uniform float t,a,m,h;uniform vec3 c,k[4];varying vec4 q;varying vec3 o;
void main(){vec3 B=vec3(42.,17.,42.);float up=step(s.w,.64);vec3 v=m<.5?vec3(.35,-1.-s.w*1.4,.25):up>.5?vec3(.5,1.1+s.w*2.6,.3):vec3(.6,-.5-s.w*.5,.35);
vec3 w=mod(s.xyz*B+v*t-c,B)-.5*B+c;w.x+=sin(t*(1.+s.w)+s.y*40.)*.5;w.z+=cos(t*(.8+s.x)+s.w*50.)*.4;
vec4 e=modelViewMatrix*vec4(w,1.);gl_Position=projectionMatrix*e;float d=-e.z;
int i=int(floor(fract(s.w*7.31)*(m<.5?4.:3.)));o=m>.5&&up<.5?k[3]:i==0?k[0]:i==1?k[1]:i==2?k[2]:k[3];
gl_PointSize=clamp((m<.5?.3:up>.5?.2:.17)*h/max(d,.1),1.,26.);q=vec4(a*smoothstep(2.5,6.,d)*smoothstep(20.,15.,d)*smoothstep(0.,.5,w.y)*(m>.5?smoothstep(12.,7.,w.y):1.),t*(1.4+s.x*2.6)+s.y*20.,s.z*6.2832+t*(s.x-.5)*3.,up);}`,
  fragmentShader:`uniform float m,p;varying vec4 q;varying vec3 o;void main(){vec2 u=gl_PointCoord*2.-1.;float al,cv=1.;vec3 c=o;
if(m<.5){float s=sin(q.z),n=cos(q.z);u=mat2(n,-s,s,n)*u;float f=cos(q.y);if(abs(u.x)>.72*max(.14,abs(f))||abs(u.y)>.5)discard;al=.95;c*=f>0.?1.:.62;}
else if(q.w>.5){float r=length(u);al=smoothstep(1.,.0,r);al=al*al*(.75+.9*p)+smoothstep(.34,.2,r);c=mix(c,vec3(1.,.9,.7),smoothstep(.3,.1,r)*.7);cv=.25;}
else{if(abs(u.x)+abs(u.y)*1.5>.8)discard;al=.7;}
al=min(al,1.3)*q.x;gl_FragColor=vec4(c*al,min(1.,al)*cv);${COL}}`}));o.frustumCulled=false;o.renderOrder=18;o.visible=false;return o};
// eight searchlights behind the back and the front of the arena. x: beats; they swing to the other side on every second one
const beamsO=(A,L)=>{const n=8,sg=14,P=[],S=[],I=[],K=[];for(let i=0;i<n;i++){const f=i>3?1:-1,x=((i%4)-1.5)*(A.hx*.62),z=f*(A.hz+4.5);C0.set(L[i%L.length]);for(let j=0;j<=sg;j++)for(const v of[0,1]){P.push(j*TAU/sg,v,0);S.push(x,z,i,f);K.push(C0.r,C0.g,C0.b)}const b=i*(sg+1)*2;for(let j=0;j<sg;j++){const q=b+j*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}}
 const g=new THREE.BufferGeometry();g.setIndex(I);g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('s',new THREE.Float32BufferAttribute(S,4));g.setAttribute('k',new THREE.Float32BufferAttribute(K,3));
 const o=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{x:{value:0},a:{value:0}},
  vertexShader:`attribute vec4 s;attribute vec3 k;uniform float x;varying float v;varying vec3 n,e,c;void main(){v=position.y;c=k;float b=x*.5+s.z*.5,w=floor(b)+smoothstep(0.,.55,fract(b));float th=sin(w*2.4+s.z*1.7)*.62,ps=s.w>0.?.3+.15*sin(w*1.3+s.z):.08+.08*sin(w*1.3+s.z);
float r=mix(.18,2.1,v),l=27.;vec3 d=vec3(cos(position.x),0.,sin(position.x));vec3 p=vec3(s.x+tan(th)*v*l+d.x*r,v*l,s.y+tan(ps)*v*l+d.z*r);vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*d;e=-q.xyz;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform float a;varying float v;varying vec3 n,e,c;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*a*pow(clamp(1.-v,.001,1.),1.3)*f*f,1.);${COL}}`}));o.frustumCulled=false;o.renderOrder=14;o.position.y=OY-1;o.visible=false;return o};
// cracks of light outside the arena: along the ground away from its edge, and up into the sky. g: how far they have grown
const cracksO=(A,L)=>{const P=[],S=[],K=[],I=[],rim=Math.max(A.hx,A.hz)*(A.round?1:1.15)+1.2;
 const rib=(f,n,w0,c)=>{const b=P.length/3;let pr=null;for(let j=0;j<=n;j++){const u=j/n,p=f(u),q=f(Math.min(1,u+.01)),r=f(Math.max(0,u-.01)),dx=q[0]-r[0],dy=q[1]-r[1],dz=q[2]-r[2];pr=p;
   // across the line: sideways on the ground, along the wall of the sky
   let nx,ny,nz;if(Math.abs(dy)<.01){nx=-dz;ny=0;nz=dx}else{const l=Math.hypot(p[0],p[2])||1,tx=-p[2]/l,tz=p[0]/l,al=dx*tx+dz*tz;nx=tx*dy;ny=-al;nz=tz*dy}const l=Math.hypot(nx,ny,nz)||1,w=w0*(1-u*.85);for(const s of[-1,1]){P.push(p[0]+nx/l*w*s,p[1]+ny/l*w*s,p[2]+nz/l*w*s);S.push(u,s);K.push(c.r,c.g,c.b)}}for(let j=0;j<n;j++){const q=b+j*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}void pr};
 const jag=(n,k)=>{const J=Array.from({length:n+1},(_,i)=>i?(R()-.5)*k:0);return u=>{const x=u*n,i=Math.min(n-1,x|0);return J[i]+(J[i+1]-J[i])*(x-i)}};
 for(let i=0;i<14;i++){const a=i*TAU/14+(R()-.5)*.2,c=new THREE.Color(L[i%3?0:1]),j=jag(9,.16),l=7+R()*6;rib(u=>{const r=rim+u*l,w=a+j(u)*Math.min(1,u*3);return[Math.sin(w)*r,.06,Math.cos(w)*r]},18,.34,c);
  const q=jag(11,.13),h=24+R()*20,sk=57,y0=1;rib(u=>{const w=a+q(u);return[Math.sin(w)*sk,y0+u*h,Math.cos(w)*sk]},22,1.1,c);for(const s of[-1,1]){const o=.25+R()*.35,q2=jag(6,.05);rib(u=>{const w=a+q(o)+s*u*.2+q2(u);return[Math.sin(w)*sk,y0+o*h+u*h*.3,Math.cos(w)*sk]},12,.6,c)}}
 const g=new THREE.BufferGeometry();g.setIndex(I);g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('s',new THREE.Float32BufferAttribute(S,2));g.setAttribute('k',new THREE.Float32BufferAttribute(K,3));
 const o=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{g:{value:0},a:{value:0}},vertexShader:'attribute vec2 s;attribute vec3 k;varying vec2 v;varying vec3 c;void main(){v=s;c=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float g,a;varying vec2 v;varying vec3 c;void main(){if(v.x>g)discard;float e=clamp(1.-abs(v.y),.001,1.),t=smoothstep(.0,.12,g-v.x+.02);gl_FragColor=vec4((c*pow(e,1.4)*1.3+vec3(1.,.93,.88)*smoothstep(.6,.95,e))*a*t,1.);${COL}}`}));o.frustumCulled=false;o.renderOrder=5;o.position.y=OY;o.visible=false;return o};
// a frame of fire round the picture, and hot air that rises at its sides. One sheet in front of the camera; the middle stays clear
const burnO=lo=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{t:{value:0},a:{value:0},r:{value:0},s:{value:1.7}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform float t,a,r,s;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){vec2 p=vec2(u.x*s,u.y);float e=min(min(u.x,1.-u.x)*s*.9,min(u.y*.95,(1.-u.y)*1.5));if(e>.3){discard;}float f=n(vec2(p.x*7.,p.y*5.-t*1.5))*.6+n(vec2(p.x*15.,p.y*11.-t*2.7))*.${lo?'0':'4'};
 float w=.03+.2*a*f*f*(1.25-.5*u.y),k=smoothstep(w,w*.25,e)*a,q=smoothstep(w*.55,0.,e);vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.5,.08),clamp(q*f*1.8,0.,1.));
 float g=smoothstep(.3,.0,e),b=sin(p.y*46.-t*5.+n(p*6.)*7.)*.5+.5,m=g*b*b*.1*a;vec3 o=c*k*1.05+vec3(1.,.5,.25)*m+vec3(1.,.03,.03)*g*r*.8;gl_FragColor=vec4(o,clamp(k*.9+g*r*.6,0.,1.));${COL}}`}));o.frustumCulled=false;o.renderOrder=40;o.visible=false;return o};
export const lay=(id,css)=>{const e=document.createElement('div');e.id=id;e.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;'+css;return e};
export const STY_LAY={ed:'',dk:'inset:-16%;background:radial-gradient(ellipse at 50% 50%,transparent 46%,rgba(5,0,8,.72) 66%,rgba(3,0,5,.97) 84%)',sp:'background:linear-gradient(90deg,rgba(255,16,48,.62),rgba(255,16,48,0) 20%,rgba(36,96,255,0) 80%,rgba(36,96,255,.62))'};
export const rushMood={
 // what the looks of this fight need is made, and put together by the graphics card, while its first scene begins. bi: which boss
 bzMoodWarm(bi){const k=bi===3?'stage':bi===8?'eclipse':bi===11?'oven':null;if(k)this.bzMoodMake(k,1);this.bzJuiceWarm(bi)},
 bzMoodMake(k,warm){const c=this.bz,L=LOOK[k],M=c.md||(c.md={});if(M.k===k)return M;this.bzMoodFree(c);const lo=this.bzLo(),A=c.arena,N=c.md={k,L,lo,o:[],a:0,x:{}},put=o=>{this.dynamic.add(o);N.o.push(o);if(warm)o.visible=true;return o};
  if(L.drift){const o=N.dr=put(driftO(Math.round(L.drift.n*(lo?.35:1)))),u=o.material.uniforms;o.position.y=OY;u.m.value=L.drift.k;L.drift.C.forEach((q,i)=>u.k.value[i].set(q))}
  if(L.beams&&!lo)N.be=put(beamsO(A,L.beams));if(L.cracks)N.cr=put(cracksO(A,L.cracks));if(L.burn)N.bu=put(burnO(lo));N.w=warm?3:0;
  return N},
 bzMoodFree(c){const M=c.md;if(!M)return;for(const o of M.o||[]){this.dynamic.remove(o);o.geometry.dispose();o.material.dispose()}for(const k in M.x||{})M.x[k].remove();c.md=null;this.caK=0},
 // the three layers over the picture, under everything that is written on it
 bzMoodEl(M){const H=document.getElementById('rz');if(!H)return null;if(M.x.ed&&M.x.ed.isConnected)return M.x;const v=document.getElementById('rzV'),x=M.x={ed:lay('rzmE',STY_LAY.ed),dk:lay('rzmD',STY_LAY.dk),sp:lay('rzmS',STY_LAY.sp)};for(const k in x)H.insertBefore(x[k],v);M.v={ed:0,dk:0,sp:0,ci:-1,sc:0};return x},
 bzMood(dt){const c=this.bz,B=c.bt;let M=c.md;const F=B&&B.F&&B.go>0?B.F:null;if(F&&F.look&&(!M||M.k!==F.look))M=this.bzMoodMake(F.look);if(!M)return;
  if(M.w>0){M.w--;return}   // the frames in which the card gets to know them: there, but not to be seen
  const L=M.L,calm=this.bzCalm(),go=F&&F.look===M.k?B.go:0,T=this.t,fin=B?B.fin:0,q=B?B.lv:0;M.a=c.st==='cut'?0:clamp(M.a+(go>M.a?dt*1.2:-dt*3.5),0,go?1:M.a);
  // loud and quiet parts: a slow average of the beats. p: the pulse, or a steady middle when nothing may blink
  M.lq=lerp(M.lq||0,q,1-Math.exp(-1.1*dt));const a=M.a,p=calm?.3*M.lq:B?B.p:0,lq=M.lq,on=a>.004,x=on||M.v&&(M.v.ed||M.v.dk||M.v.sp)?this.bzMoodEl(M):null;
  if(x){const V=M.v,op=(k,v)=>{v=v<.012?0:v;if(Math.abs(v-V[k])>.012||v===0&&V[k]!==0){V[k]=v;x[k].style.opacity=v.toFixed(3)}},n=B&&B.n>=0?calm?B.n>>4:B.n>>1:0,ci=n%L.edge.length;if(ci!==V.ci){V.ci=ci;const s=L.edge[ci];x.ed.style.background=`radial-gradient(ellipse at 50% 50%,${s}00 50%,${s}66 72%,${s} 104%)`}
   op('ed',a*L.ek*(.12+.22*lq+.8*p)*(1+.45*fin));const dk=a*L.dark*(.42+.3*lq+.55*fin-.16*p);op('dk',Math.min(.86,dk));const sc=Math.round((1.2-.1*lq-.12*fin+.05*p)*100)/100;if(sc!==V.sc&&V.dk){V.sc=sc;x.dk.style.transform='scale('+sc+')'}
   op('sp',L.split&&!calm?a*clamp((p-.5)*1.7,0,1)*(.6+.4*fin):0)}
  this.caK=L.split&&!calm?a*clamp((p-.42)*2,0,1)*(.7+.3*fin):0;   // red and blue really come apart where the graphics allow it (post.js)
  if(M.dr){const o=M.dr,u=o.material.uniforms;o.visible=on;if(on){const cm=this.camera.position;u.t.value=T%4000;u.a.value=a*(.45+.35*lq+.3*fin);u.p.value=p;u.c.value.set(cm.x,cm.y-OY,cm.z);u.h.value=this.renderer.domElement.height*.5*this.camera.projectionMatrix.elements[5];o.geometry.setDrawRange(0,Math.round(o.geometry.attributes.s.count*(.45+.25*lq+.3*fin)))}}
  if(M.be){const u=M.be.material.uniforms;M.be.visible=on;u.x.value=B?calm?B.x*.25:B.x:0;u.a.value=a*(.1+.1*lq+.3*p)*(1+.4*fin)*(1-.7*(c.dkK||0))}
  if(M.cr){const u=M.cr.material.uniforms,g=M.g=clamp((M.g||0)+(go&&F.fin(c)?dt*.3:-dt*.8),0,1);M.cr.visible=on&&g>.01;u.g.value=g*(2-g);u.a.value=a*(.34+.2*lq+.7*p)}
   // burning edges and hot air. hs: the last twenty seconds, a slow red pulse. Steady when nothing may blink
   if(M.bu){const u=M.bu.material.uniforms;M.bu.visible=on;M.hs=lerp(M.hs||0,fin,1-Math.exp(-1.5*dt));u.t.value=T%1000;u.a.value=a*(.62+.25*lq+.35*p);u.r.value=a*M.hs*(calm?.5:.5-.5*Math.cos(T*PI*1.3));u.s.value=this.camera.aspect}
   // fountains at the back on the big hits
  if(L.fire&&on){if(B.nw&&q>.72&&!calm)M.ft=c.T+.16;if(M.ft>c.T){const A=c.arena;for(const s of[-1,1])for(const w of fin>.5?[.3,.55]:[.42])this.bzPyro(s*A.hx*w,-A.hz-.6,L.fire,dt,11+5*fin)}}},
};