// "Boss Rush": solid things. Weapons, cars, the train, lids, baskets, flames. Each kind is one piece with its colours in the corners and an ink line round it, and is drawn in one call however many there are.
//  bzM(name, x, y, z, turn ...) puts one in the world for this frame. Made when it is first needed, freed with the match (bzMFree).
// Pictures with an edge (egun, spat, eknife, twig, ruler) are the player's own drawings, cut out and given thickness.
import * as THREE from 'three';
import {img,tex} from './rushart.js';
const OY=500,PI=Math.PI,TAU=PI*2,INK='#15131f',C1=new THREE.Color(),M1=new THREE.Matrix4(),Mx=new THREE.Matrix4(),Q=new THREE.Quaternion(),E0=new THREE.Euler(),P0=new THREE.Vector3(),S0=new THREE.Vector3(),Y0=new THREE.Vector3(0,1,0);
const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),Cy=(a,b,h,n=12,o)=>new THREE.CylinderGeometry(a,b,h,n,1,!!o),Sp=(r,a=10,b=7)=>new THREE.SphereGeometry(r,a,b),La=(L,n=8)=>new THREE.LatheGeometry(L.map(p=>new THREE.Vector2(p[0],p[1])),n);
// a side view (z forward, y up) given a width
const Ex=(L,w)=>{const s=new THREE.Shape();L.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));return new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false}).rotateY(-PI/2).translate(w/2,0,0)};
// what stands between the camera and you is left out dot by dot: everything outside the arena and above head height, and most of a crate inside it. Only the picture; you still cannot walk through
export const nearFade=(m,A,sway)=>{m.onBeforeCompile=s=>{s.uniforms.uNr=A.near;s.uniforms.uAr=A.edge;s.uniforms.uT=A.time;s.vertexShader='varying vec4 vNr;'+(sway?'uniform float uT;attribute vec4 sway;':'')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(sway?'transformed.xz+=sway.xy*sin(uT*1.2+sway.z+sway.w*3.)*sway.w*1.5;':'')).replace('#include <project_vertex>',`#include <project_vertex>
{vec3 q=transformed;
#ifdef USE_INSTANCING
q=(instanceMatrix*vec4(q,1.)).xyz;
#endif
q=(modelMatrix*vec4(q,1.)).xyz;q.y-=500.;vNr=vec4(q,-mvPosition.z);}`);s.fragmentShader='varying vec4 vNr;uniform vec3 uAr;uniform float uNr;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
if(vNr.w<uNr+1.8){float o=uAr.z>.5?length(vNr.xz)-uAr.x+2.6:max(abs(vNr.x)-uAr.x,abs(vNr.z)-uAr.y),hi=max(smoothstep(-.6,-.3,o),smoothstep(2.5,2.9,vNr.y)),nr=uNr+hi*1.7;float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(h>mix(mix(mix(.65,.3,smoothstep(.7,1.5,vNr.y)),0.,hi),1.,smoothstep(nr-1.3,nr,vNr.w)))discard;}`)};m.customProgramCacheKey=()=>'rushnear'+(sway?1:0);return m};
export class Kit{
 // ol: how thick the ink line is. k: how much the finished piece is stretched later, so that the line stays even
 constructor(ol=.06,k=[1,1,1]){this.P=[];this.ol=ol;this.k=k}
 // o: rx ry rz turn, s scale, ol:0 no ink, e:1 shines (no shade), sm:1 round
 add(g,c,x=0,y=0,z=0,o={}){g=g.index?g.toNonIndexed():g;M1.makeRotationFromEuler(E0.set(o.rx||0,o.ry||0,o.rz||0,'YXZ')).setPosition(x,y,z);if(o.s)M1.scale(S0.set(o.s[0],o.s[1],o.s[2]));g.applyMatrix4(M1);g.computeVertexNormals();
  const p=g.attributes.position.array,n=g.attributes.normal.array,N=p.length,ol=o.ol===undefined?this.ol:o.ol,W=new Map(),key=i=>Math.round(p[i]*500)+'_'+Math.round(p[i+1]*500)+'_'+Math.round(p[i+2]*500);
  if(ol||o.sm)for(let i=0;i<N;i+=3){const q=key(i);let a=W.get(q);if(!a)W.set(q,a=[0,0,0]);a[0]+=n[i];a[1]+=n[i+1];a[2]+=n[i+2]}
  for(const a of W.values()){const l=Math.hypot(...a)||1;a[0]/=l;a[1]/=l;a[2]/=l}
  const K=new Float32Array(N);C1.set(c);for(let i=0;i<N;i+=3){const a=o.sm?W.get(key(i)):[n[i],n[i+1],n[i+2]],s=o.e?o.e:Math.min(1.05,.76+.27*a[1]+.1*a[2]+.06*a[0]);K[i]=C1.r*s;K[i+1]=C1.g*s;K[i+2]=C1.b*s}this.P.push([p,K]);
  if(ol){const q=new Float32Array(N),k=new Float32Array(N);C1.set(INK);for(let i=0;i<N;i+=9)for(let j=0;j<3;j++){const a=i+j*3,t=i+(2-j)*3,w=W.get(key(a));for(let m=0;m<3;m++)q[t+m]=p[a+m]+w[m]*ol*1.45/this.k[m];k[t]=C1.r;k[t+1]=C1.g;k[t+2]=C1.b}this.P.push([q,k])}g.dispose();return this}
 done(){let n=0;for(const[p]of this.P)n+=p.length;const p=new Float32Array(n),c=new Float32Array(n);let o=0;for(const[a,b]of this.P){p.set(a,o);c.set(b,o);o+=a.length}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));this.P=null;return g}}
// a drawing with thickness: front, back, and a side wherever a dot has nothing next to it. gx, gy: where it is held (0 to 1)
const cut=(name,H,dp,gx,gy)=>{const im=img(name);if(!im.complete||!im.naturalWidth)return null;const w=im.naturalWidth,h=im.naturalHeight,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const A=x.getImageData(0,0,w,h).data,on=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&A[(j*w+i)*4+3]>=128,s=H/h,z=dp/2,P=[],U=[],K=[],X=i=>(i-w*gx)*s,Y=j=>(h-j-h*gy)*s;
 const quad=(a,b,c,d,ua,ub,uc,ud,k)=>{P.push(...a,...b,...c,...a,...c,...d);U.push(...ua,...ub,...uc,...ua,...uc,...ud);for(let i=0;i<18;i++)K.push(k)};
 quad([X(0),Y(h),z],[X(w),Y(h),z],[X(w),Y(0),z],[X(0),Y(0),z],[0,0],[1,0],[1,1],[0,1],1);quad([X(w),Y(h),-z],[X(0),Y(h),-z],[X(0),Y(0),-z],[X(w),Y(0),-z],[1,0],[0,0],[0,1],[1,1],.86);
 for(const s2 of[0,1])for(let i=0;i<w;i++)for(let j=0;j<h;j++){const f=q=>on(i,q)&&!on(i+(s2?1:-1),q);if(!f(j))continue;let e=j;while(f(e+1))e++;const a=X(i+s2),y0=Y(j),y1=Y(e+1),u=(i+.5)/w,v0=1-(j+.5)/h,v1=1-(e+.5)/h;if(s2)quad([a,y1,z],[a,y1,-z],[a,y0,-z],[a,y0,z],[u,v1],[u,v1],[u,v0],[u,v0],.7);else quad([a,y1,-z],[a,y1,z],[a,y0,z],[a,y0,-z],[u,v1],[u,v1],[u,v0],[u,v0],.7);j=e}
 for(const s2 of[0,1])for(let j=0;j<h;j++)for(let i=0;i<w;i++){const f=q=>on(q,j)&&!on(q,j+(s2?1:-1));if(!f(i))continue;let e=i;while(f(e+1))e++;const b=Y(j+s2),x0=X(i),x1=X(e+1),v=1-(j+.5)/h,u0=(i+.5)/w,u1=(e+.5)/w;if(s2)quad([x0,b,-z],[x1,b,-z],[x1,b,z],[x0,b,z],[u0,v],[u1,v],[u1,v],[u0,v],.55);else quad([x0,b,z],[x1,b,z],[x1,b,-z],[x0,b,-z],[u0,v],[u1,v],[u1,v],[u0,v],.95);i=e}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));return g};
const CUTS={egun:[1.7,.34,.2,.28],spat:[2.9,.2,.1,.14],eknife:[2.8,.24,.5,.2],twig:[2.7,.24,.75,.2],ruler:[2.8,.16,.5,.2]};
// a car, its nose at z .4 and its tail at -4.7. kind: 0 hatchback, 1 van, 2 pickup
const car=(kind,c,c2)=>{const k=new Kit(.07),W=3.3;
 const body=[[[.4,.75],[.35,1.25],[-.9,1.5],[-4.55,1.5],[-4.7,.75]],[[.4,.75],[.3,1.5],[-.5,1.75],[-4.7,1.75],[-4.7,.75]],[[.4,.75],[.35,1.35],[-.9,1.55],[-4.7,1.55],[-4.7,.75]]][kind];k.add(Ex(body,W),c);
 const top=[[[-1,1.5],[-1.75,2.45],[-3.7,2.45],[-4.4,1.5]],[[-.35,1.75],[-.85,2.95],[-4.6,2.95],[-4.65,1.75]],[[-1.1,1.55],[-1.7,2.55],[-2.75,2.55],[-2.95,1.55]]][kind];k.add(Ex(top,W*.86),kind?c:c2);
 const sh=(L,f)=>{const X=L.reduce((s,p)=>s+p[0],0)/L.length,Y=L.reduce((s,p)=>s+p[1],0)/L.length;return L.map(p=>[X+(p[0]-X)*f,Y+(p[1]-Y)*f+.03])};const gl='#8fd4f4';if(kind===1){k.add(Ex([[-.75,1.9],[-1.05,2.7],[-1.9,2.7],[-1.9,1.9]],W*.9),gl,0,0,0,{ol:.03});for(let i=0;i<3;i++)k.add(B(W*.89,.14,.5),c2,0,1.55+i*.3,-3.3,{ol:0})}else k.add(Ex(sh(top,.72),W*.9),gl,0,0,0,{ol:.03});
 const a=top[0],b=top[1],q=Math.atan2(b[1]-a[1],b[0]-a[0]),l=Math.hypot(b[0]-a[0],b[1]-a[1]);k.add(B(W*.74,.06,l*.76),'#b8e8fb',0,(a[1]+b[1])/2+.03*-Math.cos(q)+.02,(a[0]+b[0])/2+.05,{rx:-q,ol:.03});
 if(kind===2){for(const s of[-1,1])k.add(B(.2,.5,1.7),c,s*1.5,1.75,-3.8);k.add(B(W,.5,.2),c,0,1.75,-4.6);for(const[x,z]of[[-.7,-3.5],[.6,-3.9]])k.add(B(.9,.8,.9),'#a8713c',x,1.9,z,{ry:x})}if(kind===0)k.add(B(W*.5,.16,1),'#3a3048',0,2.58,-2.7);
 for(const s of[-1,1])for(const z of[-.75,-3.75]){k.add(Cy(.62,.62,.5,10),'#2a2438',s*1.55,.62,z,{rz:PI/2});k.add(Cy(.3,.3,.54,8),'#d8d4e4',s*1.56,.62,z,{rz:PI/2,ol:0})}
 k.add(B(W+.1,.3,.3),'#c8c4d8',0,.72,.36);k.add(B(W+.1,.3,.3),'#c8c4d8',0,.72,-4.66);k.add(B(1.5,.34,.1),'#2a2438',0,1.05,.42,{ol:0});for(const s of[-1,1]){k.add(B(.55,.36,.14),'#fffbe0',s*1.2,1.08,.4,{e:1.15,ol:.03});k.add(B(.5,.3,.12),'#ff3a3a',s*1.3,1.12,-4.68,{e:1,ol:.03});k.add(B(.34,.26,.2),c,s*1.82,1.65,-1.1,{ol:.03})}return k.done()};
// a paper lantern. Also hangs in the kitchen
export const lanternG=()=>{const k=new Kit(.06).add(Sp(.85,12,8),'#f0482e',0,0,0,{s:[1,1.12,1],sm:1,e:1}).add(Cy(.42,.42,.2,10),'#ffcf6a',0,.92,0).add(Cy(.42,.42,.2,10),'#ffcf6a',0,-.92,0).add(B(.12,.7,.12),'#ffcf6a',0,-1.36,0,{ol:.03}).add(Cy(.025,.025,2.6,4),'#1a0e08',0,2.3,0,{ol:0});for(let i=0;i<6;i++)k.add(new THREE.TorusGeometry(.96,.03,4,7,PI*.72).rotateZ(-PI*.36).rotateY(i*PI/3),'#b02a1a',0,0,0,{ol:0,s:[.9,1,.9]});return k.done()};
const MK={
 lantern:lanternG,
 // ---- what the bosses hold. The grip is at 0, the tip goes up
 fist(){return new Kit(.05).add(Sp(.36,9,6),'#ffffff',0,0,0,{sm:1,s:[1,.9,.95]}).add(Sp(.14,6,5),'#ffffff',.24,.16,.2,{sm:1,ol:.035}).done()},
 chop(){const k=new Kit(.05);for(const s of[0,1]){k.add(La([[0,-.55],[.13,-.5],[.15,.4],[.08,2.5],[0,2.62]],7),'#e6c995',s*.26-.1,0,-s*.12,{rz:-s*.1});k.add(Cy(.155,.155,.3,7),'#c23a2a',s*.26-.08,-.14,-s*.12,{rz:-s*.1,ol:0});k.add(Cy(.15,.152,.07,7),'#ffcf5a',s*.27-.09,.12,-s*.12,{rz:-s*.1,ol:0})}return k.done()},
 bat(){return new Kit(.06).add(La([[0,-.5],[.24,-.46],[.24,-.34],[.12,-.24],[.14,.7],[.33,2.1],[.36,2.9],[.28,3.2],[0,3.28]],9),'#d69a62',0,0,0,{sm:1}).add(Cy(.155,.135,.85,9),'#f4ecdc',0,.14,0,{ol:0}).add(Cy(.345,.34,.1,9),'#8a4a24',0,2.2,0,{ol:0}).add(Cy(.362,.36,.1,9),'#8a4a24',0,2.5,0,{ol:0}).done()},
 pipe(){const k=new Kit(.07).add(Cy(.4,.4,5.4,10),'#8f8a9c',0,0,0,{sm:0});for(const y of[-2.6,0,2.6])k.add(Cy(.58,.58,.34,10),y?'#6a6478':'#a04a3a',0,y,0);k.add(Cy(.3,.3,5.75,8),'#1c1826',0,0,0,{ol:0});return k.done()},
 spear(){return new Kit(.045).add(Cy(.07,.09,4.6,6),'#3a1420',0,-.2,0).add(new THREE.OctahedronGeometry(.5),'#ff1c3a',0,2.5,0,{s:[.7,1.5,.35],e:1}).add(Cy(.16,.2,.24,6),'#8a8494',0,1.95,0).add(new THREE.OctahedronGeometry(.2),'#8a8494',0,-2.55,0).done()},
 // ---- signs
 arrow(){const s=new THREE.Shape();[[0,-.85],[.8,0],[.34,0],[.34,.75],[-.34,.75],[-.34,0],[-.8,0]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));return new Kit(.09).add(new THREE.ExtrudeGeometry(s,{depth:.34,bevelEnabled:false}).translate(0,0,-.17),'#ffe14a',0,0,0,{e:1}).done()},
 star(){const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i*PI/5,r=i%2?.2:.46;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}return new Kit(.05).add(new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false}).translate(0,0,-.08),'#ffe25a',0,0,0,{e:1}).done()},
 drop(){return new Kit(.045).add(La([[0,-.24],[.15,-.16],[.19,0],[.1,.2],[0,.42]],7),'#8fe4ff',0,0,0,{e:1}).done()},
 // ---- the kitchen
 lid(){const k=new Kit(.05).add(La([[1,0],[1,.16],[.86,.3],[.5,.46],[0,.52]],14),'#e4b972').add(Cy(1.05,1.05,.13,14),'#8a5a28',0,.1,0).add(Cy(.16,.2,.2,7),'#7a4a20',0,.6,0);for(let i=0;i<4;i++)k.add(B(1.55,.05,.07),'#b8843c',0,.36,0,{ry:i*PI/4,ol:0});return k.done()},
 basket(top=1){const k=new Kit(.12);for(let t=0;t<2;t++){const y=.75+t*1.5;k.add(Cy(4.6,4.6,1.3,22),t?'#e6b876':'#d29a56',0,y,0);k.add(Cy(4.78,4.78,.24,22),'#8a5a28',0,y+.62,0,{ol:.05});k.add(Cy(4.72,4.72,.16,22),'#8a5a28',0,y-.5,0,{ol:0});for(let i=0;i<22;i+=2){const a=(i+.5)*TAU/22;k.add(B(.3,1.1,.08),'#b8803c',Math.sin(a)*4.57,y,Math.cos(a)*4.57,{ry:a,ol:0})}}if(!top)return k.done();k.add(La([[4.7,0],[4.5,.35],[2.6,1.05],[0,1.3]],22),'#f0cc90',0,3,0);for(let i=0;i<6;i++)k.add(B(7.6,.1,.18),'#c08c48',0,3.72,0,{ry:i*PI/6,ol:0});k.add(Cy(.55,.7,.6,10),'#7a4a20',0,4.45,0);return k.done()},
 stick(){const k=new Kit(.14),q={rx:PI/2};k.add(new THREE.CylinderGeometry(.66,.78,20,8).rotateX(PI/2),'#ecd09c',0,0,10);k.add(new THREE.CylinderGeometry(.78,.92,20,8).rotateX(PI/2),'#c23a2a',0,0,-10);for(const[z,c]of[[.1,'#ffcf5a'],[-1,'#ffcf5a'],[-17,'#ffcf5a'],[-18.4,'#2a1420']])k.add(new THREE.CylinderGeometry(.97,.97,.5,8).rotateX(PI/2),c,0,0,z,{ol:0});void q;return k.done()},
 plate(){const k=new Kit(.02,[3,1,3]);k.add(La([[1,0],[1,.11],[.98,.13],[.66,.03]],26),'#f6f2ff');k.add(new THREE.CircleGeometry(.68,26).rotateX(-PI/2),'#e2e8ff',0,.035,0,{ol:0});k.add(new THREE.RingGeometry(.8,.88,26).rotateX(-PI/2),'#4a98ff',0,.105,0,{ol:0,e:1});k.add(new THREE.RingGeometry(.5,.54,20).rotateX(-PI/2),'#9ac4ff',0,.045,0,{ol:0,e:1});return k.done()},
 // yellow at the foot, orange, a red tip that leans over
 flame(){const g=new Kit(0).add(new THREE.LatheGeometry([[.2,0],[.37,.16],[.31,.42],[.15,.74],[0,1.08]].map(q=>new THREE.Vector2(q[0],q[1])),6),'#ffffff',0,0,0,{e:1}).done(),p=g.attributes.position,c=g.attributes.color,A0=new THREE.Color('#ffe86a'),A1=new THREE.Color('#ff8a1e'),A2=new THREE.Color('#ee2f12'),q=new THREE.Color();for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+.3*y*y-.1*y);if(y<.45)q.lerpColors(A0,A1,y/.45);else q.lerpColors(A1,A2,Math.min(1,(y-.45)/.5));c.setXYZ(i,q.r,q.g,q.b)}return g},
 // ---- the alley
 car0:()=>car(0,'#ffcb2e','#ffe27a'),car1:()=>car(1,'#d8404a','#f4ecdc'),car2:()=>car(2,'#3aa8b8','#3aa8b8'),
 press(){const k=new Kit(.12);k.add(B(7.9,1,26.6),'#756a7e',0,.75,0);k.add(B(7.5,.34,26.2),'#4a4254',0,.17,0,{ol:0});for(const s of[-1,1])for(let i=0;i<13;i++)k.add(B(.1,.62,1.16),i%2?'#2a2430':'#ffc81e',s*3.97,.72,-12.2+i*2.03,{rx:.5,ol:0});for(let i=0;i<5;i++)k.add(B(7.2,.5,.5),'#5c5266',0,1.45,-11+i*5.5);k.add(B(1.2,.7,25),'#8a8094',0,1.5,0);for(const z of[-6,6]){k.add(Cy(.9,1.1,.7,10),'#4a4254',0,2.1,z);k.add(Cy(.52,.52,12,10),'#c4bcd0',0,8,z)}return k.done()},
 rpipe(){const k=new Kit(.06,[13.5,.5,.5]);k.add(new THREE.CylinderGeometry(.94,.94,2,14).rotateZ(PI/2),'#a49ab0');for(let i=0;i<7;i++){const x=-1+i/3;k.add(new THREE.CylinderGeometry(1.06,1.06,.035,14).rotateZ(PI/2),'#5c5268',x,0,0,{ol:.03});for(let j=0;j<4;j++){const a=j*PI/2+i;k.add(B(.016,.16,.16),'#ffc81e',x+.03,Math.sin(a)*.9,Math.cos(a)*.9,{rx:-a,ol:0})}}for(let j=0;j<4;j++){const a=j*PI/2;k.add(B(2,.1,.2),'#7c7288',0,Math.sin(a)*.95,Math.cos(a)*.95,{rx:-a+PI/2,ol:0})}return k.done()},
 // ---- the stage
 train(){const k=new Kit(.1);for(let i=0;i<3;i++){const z=-.2-i*10.7,a=i?0:1.1;k.add(Ex([[z,.7],[z-a*.35,2.2],[z-a,3.7],[z-10.1,3.7],[z-10.1,.7]],4.1),'#7ee6a4');k.add(B(4.2,.34,10.1-a*.3),'#ff5ac8',0,1.35,z-5.05-a*.15,{ol:.03});k.add(B(3.3,.3,9-a),'#dff8e8',0,3.82,z-5.1-a*.4);for(let j=0;j<4;j++){const y=z-1.9-j*2.3;if(j===1||j===3)k.add(B(4.18,2.1,1.1),'#b8f4cc',0,2.15,y,{ol:.04});k.add(B(4.22,.95,j%2?.7:1.7),'#fff2b0',0,2.65,y,{e:1,ol:.03})}for(const q of[-2,-8])for(const s of[-1,1])k.add(Cy(.55,.55,.4,9),'#2a2438',s*1.5,.5,z+q,{rz:PI/2});if(i<2)k.add(B(2.4,2.2,.8),'#3a3448',0,1.9,z-10.4)}k.add(B(3.3,1.15,.1),'#bfe6ff',0,2.75,-.68,{rx:-.42,ol:.04});k.add(B(1.9,.5,.12),'#1c1830',0,3.42,-.98,{rx:-.42,ol:.03});k.add(B(1.5,.28,.14),'#ff9a3c',0,3.43,-.95,{rx:-.42,e:1.1,ol:0});for(const s of[-1,1])k.add(Cy(.36,.36,.2,9),'#fffbe0',s*1.35,1.1,-.1,{rx:PI/2,e:1.2,ol:.04});k.add(B(3.9,.5,.5),'#3a3448',0,.55,-.15);return k.done()},
 rsaus(){const k=new Kit(.05,[1.7,1,1]);k.add(new THREE.CapsuleGeometry(1,2,4,12).rotateZ(PI/2).scale(.5,1,1),'#d8452e',0,0,0,{sm:1});for(let i=0;i<5;i++)for(const s of[1,-1])k.add(B(.07,.16,1.1),'#7a2012',(i-2)*.32,s*.95,0,{ry:.5,ol:0});for(let i=0;i<5;i++)for(const s of[1,-1])k.add(B(.07,1.1,.16),'#7a2012',(i-2)*.32,0,s*.95,{rz:.5,ol:0});return k.done()},
 // ---- the field: a ball as big as a house
 ball(){const k=new Kit(.03).add(Sp(1,16,11),'#fffdf4',0,0,0,{sm:1});for(const s of[-1,1])for(let i=0;i<16;i++){const a=i*TAU/16,x=s*(.62+.14*Math.cos(a*2)),r=Math.sqrt(Math.max(0,1-x*x))*1.01;k.add(B(.17,.05,.05),'#e0323c',x*1.01,Math.sin(a)*r,Math.cos(a)*r,{rx:-a,ry:0,ol:0})}return k.done()},
 // ---- the dojo: a cut of light, and bits of mirror
 slash(){return new Kit(0).add(new THREE.OctahedronGeometry(1),'#fff6b0',0,0,0,{e:1.3,s:[1,.3,.5]}).add(new THREE.OctahedronGeometry(1),'#ffffff',0,.1,0,{e:1.5,s:[.45,.4,.46]}).done()},
 // a knife as long as the room, flat side down, and a splinter of glass that stands on the floor
 gknife(){const S=(L,d)=>{const s=new THREE.Shape();L.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).rotateX(PI/2)},k=new Kit(.12);k.add(S([[-4.2,-13],[-4.2,12.4],[-2.6,15.4],[.6,16.5],[3.4,15],[4.2,12],[4.2,-13]],.6),'#cfc8ea',0,.3,0);k.add(S([[2.5,-12.9],[2.5,13.6],[3.3,14.6],[4.1,11.9],[4.1,-12.9]],.66),'#ffffff',0,.33,0,{ol:0,e:1});k.add(S([[-3.5,-12],[-3.5,11.6],[-2.9,12.4],[-2.9,-12]],.66),'#9a8cc8',0,.33,0,{ol:0});for(let i=0;i<5;i++)k.add(Cy(.42,.42,.68,12),'#4a3a66',-1.6,0,-9+i*4.6,{ol:0});k.add(B(9.4,1,1.1),'#f9e84c',0,0,-13.4);k.add(B(3,.95,8),'#2a1c34',0,0,-17.8);for(let i=0;i<4;i++)k.add(B(3.1,1,.4),'#fa3152',0,0,-15.4-i*1.6,{ol:0});return k.done()},
 glass(){return new Kit(.03).add(new THREE.ConeGeometry(.36,1,4),'#d8ccff',0,.5,0,{e:1,s:[1,1,.5]}).add(new THREE.ConeGeometry(.24,.62,3),'#ffffff',.3,.3,.06,{e:1,rz:-.35,s:[1,1,.55]}).add(new THREE.ConeGeometry(.2,.5,3),'#b8a4ff',-.28,.24,-.05,{e:1,rz:.4,s:[1,1,.55]}).done()},
 // ---- for the cutscenes: a steamer without its lid, crumbs, paper, leaves, black flakes and drops, notes, a birthday cake
 steamer:()=>MK.basket(0),
 crumb(){return new Kit(.025).add(B(.3,.3,.3),'#ffffff').done()},
 paper(){return new Kit(0).add(B(.3,.42,.03),'#ffffff',0,0,0,{e:1}).done()},
 leaf(){return new Kit(.02).add(new THREE.OctahedronGeometry(.3),'#ffffff',0,0,0,{s:[.55,1.1,.14],e:1}).done()},
 flake(){return new Kit(0).add(new THREE.TetrahedronGeometry(.34),'#ffffff',0,0,0,{s:[1,1.2,.3]}).done()},
 blob(){return new Kit(0).add(Sp(1,12,9),'#ffffff',0,0,0,{sm:1,e:1}).done()},
 note(){return new Kit(.035).add(Sp(.2,8,6),'#ffffff',-.12,-.3,0,{s:[1.2,.85,.5],sm:1,e:1}).add(B(.07,.8,.07),'#ffffff',.08,.1,0,{e:1}).add(B(.34,.12,.07),'#ffffff',.22,.42,0,{rz:-.5,e:1}).done()},
 bcake(){const k=new Kit(.07);[[4,'#fff1d6','#ff5a9a'],[3,'#ff9ac8','#ffffff'],[2.1,'#fff1d6','#ff5a9a']].forEach(([w,a,b],i)=>{const y=i*1.5;k.add(Cy(w,w,1.35,26),a,0,.68+y,0);k.add(Cy(w*1.05,w*1.05,.32,26),b,0,1.36+y,0,{ol:.05});const n=Math.round(w*4.4);for(let j=0;j<n;j++){const q=j*TAU/n;k.add(Sp(.26,6,4),b,Math.sin(q)*w*1.02,1.14+y,Math.cos(q)*w*1.02,{s:[1,j%3?1.1:1.9,.6],ol:0});if(j%2)k.add(Sp(.19,6,5),['#ffe94a','#7dfcff','#b98cff','#7dff9a'][(j>>1)%4],Math.sin(q)*w*1.01,.5+y,Math.cos(q)*w*1.01,{ol:.03,e:1})}});for(let i=0;i<8;i++){const q=i*TAU/8,x=Math.sin(q)*1.45,z=Math.cos(q)*1.45;k.add(Cy(.1,.1,.95,7),i%2?'#7dfcff':'#ffe94a',x,5.1,z,{ol:.03});k.add(B(.03,.14,.03),INK,x,5.62,z,{ol:0})}k.add(Sp(.4,10,7),'#ff2a4a',0,4.95,0,{sm:1});return k.done()},
 // ---- a chip of potato, the grate of a steam vent, and what comes out of it
 fry(){return new Kit(.035).add(B(.3,.3,1.7),'#ffcb3e').add(B(.31,.31,.2),'#d9891e',0,0,.84,{ol:0}).add(B(.31,.31,.2),'#d9891e',0,0,-.84,{ol:0}).add(B(.2,.04,1.3),'#ffe894',0,.155,0,{ol:0,e:1}).done()},
 grate(){const k=new Kit(.03).add(new THREE.TorusGeometry(1.02,.09,5,18).rotateX(PI/2),'#8a8494',0,.06,0);for(let i=-2;i<=2;i++)k.add(B(.12,.1,1.9*Math.sqrt(1-i*i*.18)),'#5c5668',i*.38,.06,0,{ol:0});return k.add(Cy(.98,.98,.02,18),'#140e14',0,.015,0,{ol:0}).done()},
 jet(){const k=new Kit(.05);for(const[x,y,z,r]of[[0,.2,0,.3],[.1,.62,.05,.36],[-.12,1.1,0,.42],[.16,1.65,-.08,.52],[-.2,2.25,.1,.62],[.3,2.85,.05,.66],[-.34,3.2,-.15,.6],[.02,3.65,.1,.72],[.5,3.5,-.3,.42],[-.05,4.3,0,.44]])k.add(Sp(r,9,7),'#fffaf2',x,y,z,{sm:1});return k.done()},
 shard(){return new Kit(.03).add(new THREE.TetrahedronGeometry(.34),'#d8ccff',0,0,0,{s:[1,1.3,.35],e:1}).done()},
};
const CAP={spear:150,glass:220,gknife:3,fry:150,grate:48,jet:40,fist:12,flame:190,lid:24,shard:96,slash:10,star:44,drop:16,crumb:220,paper:160,leaf:60,flake:220,blob:44,note:40,steamer:1,bcake:1,basket:8,eknife:72,shad:48,car0:8,car1:8,car2:8,stick:12,train:3};
const colour=new Map(),col=c=>{let q=colour.get(c);if(!q)colour.set(c,q=new THREE.Color(c));return q};
const shadT=()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.62,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)};
export const rushModel={
 bzMesh(n){const c=this.bz,I=c.mo||(c.mo={});let m=I[n];if(m)return m;let g,t;
  if(n==='shad'){g=new THREE.PlaneGeometry(2,2).rotateX(-PI/2);t=new THREE.MeshBasicMaterial({map:shadT(),transparent:true,depthWrite:false,toneMapped:false,fog:false})}
  else if(CUTS[n]){g=cut(n,...CUTS[n]);if(!g)return null;t=new THREE.MeshBasicMaterial({map:tex(n),vertexColors:true,alphaTest:.5,toneMapped:false,fog:false})}
  else{g=MK[n]();t=c.moM||(c.moM=nearFade(new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false}),c.arena))}
  m=I[n]=new THREE.InstancedMesh(g,t,CAP[n]||8);m.cap=CAP[n]||8;m.n=0;m.count=0;m.frustumCulled=false;m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(m.cap*3).fill(1),3).setUsage(THREE.DynamicDrawUsage);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(n==='shad')m.renderOrder=1;this.dynamic.add(m);return m},
 // one thing, with a ready matrix. k: how bright. The lights of the arena going out make it darker too
 bzMx(n,M,c,k=1){const m=this.bzMesh(n);if(!m||m.n>=m.cap)return;const i=m.n++,a=m.instanceColor.array,q=c?col(c):null;k*=1-.84*(this.bz.dkK||0);M.toArray(m.instanceMatrix.array,i*16);a[i*3]=q?q.r*k:k;a[i*3+1]=q?q.g*k:k;a[i*3+2]=q?q.b*k:k},
 bzM(n,x,y,z,ry=0,sx=1,sy=sx,sz=sx,rx=0,rz=0,c,k){Mx.compose(P0.set(x,OY+y,z),Q.setFromEuler(E0.set(rx,ry,rz,'YXZ')),S0.set(sx,sy,sz));this.bzMx(n,Mx,c,k)},
 // its tip points along a direction; turned round itself by r
 bzMdir(n,x,y,z,dx,dy,dz,s=1,r=0,c,k){const l=Math.hypot(dx,dy,dz)||1;Q.setFromUnitVectors(Y0,S0.set(dx/l,dy/l,dz/l));if(r)Q.multiply(QR.setFromAxisAngle(Y0,r));Mx.compose(P0.set(x,OY+y,z),Q,S0.setScalar(s));this.bzMx(n,Mx,c,k)},
 bzShad(x,z,r,y=.04){this.bzM('shad',x,y,z,0,r)},
 bzMFlush(){const I=this.bz.mo;for(const k in I||{}){const m=I[k];m.count=m.n;m.visible=m.n>0;if(m.n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}m.n=0}},
 bzMFree(c){for(const k in c.mo||{}){const m=c.mo[k];this.dynamic.remove(m);m.geometry.dispose();if(m.material!==c.moM){if(k==='shad')m.material.map.dispose();m.material.dispose()}m.dispose()}if(c.moM)c.moM.dispose();c.mo=c.moM=null},
 bzCalm(){return!!(this.app.settings&&this.app.settings.reduceFlash)},
 // a ring of fire on the floor, exactly as wide as the place that burns. Nothing right in front of the camera
 bzFlames(x,z,r,h,n=15){const t=this.t,p=this.camera.position;for(let i=0;i<n;i++){const o=i<n*.7,a=i*2.39996+x,l=o?r*.93:r*.55,w=o?i*TAU/Math.ceil(n*.7):a,X=x+Math.sin(w)*l,Z=z+Math.cos(w)*l,d=Math.hypot(p.x-X,p.z-Z);if(d<4.5)continue;const f=h*(.95+.3*Math.sin(t*9+a*3)+.15*Math.sin(t*15+a));this.bzM('flame',X,0,Z,a+t,.7+.5*h,Math.max(.05,f),undefined,.1*Math.sin(t*7+a),.1*Math.cos(t*6+a))}},
};
const QR=new THREE.Quaternion();
