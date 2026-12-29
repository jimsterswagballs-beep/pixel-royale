// v120: the Kraken as you meet it in a match: a sculpted head with one huge eye and a beak, and arms that really bend.
// An arm is one smooth tube. Twelve points say where it goes; the graphics card bends the tube through them, so an arm costs one draw call however it moves.
import * as THREE from 'three';
import {mergeModel} from './bake.js';
const TAU=6.28318,NP=12,clamp=(x,a,b)=>x<a?a:x>b?b:x,V=(x,y,z)=>new THREE.Vector3(x,y,z),R=Math.random;
export const KU={uT:{value:0},uHurt:{value:0},uRage:{value:0},uRim:{value:new THREE.Color('#7fd8ff')},uDim:{value:1}};
const NOISE=`float kh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float kn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const FHEAD=`uniform float uT,uHurt,uRage,uDim;uniform vec3 uRim;${NOISE}`;
// wet skin: a bright rim, a moving shine, and spots that glow brighter as it gets angry
const SKIN=`{vec3 vN=normalize(normal),vE=normalize(vViewPosition);float fr=pow(1.-clamp(dot(vN,vE),0.,1.),2.6);float up=clamp(vN.y*.5+.5,0.,1.);
 outgoingLight+=diffuseColor.rgb*vec3(.34,.24,.40);outgoingLight+=uRim*fr*(.06+.20*up);vec3 hv=normalize(vE+normalize(vec3(.3,.8,.5)));outgoingLight+=vec3(.75,.85,1.)*pow(max(dot(vN,hv),0.),46.)*.34;
 outgoingLight=mix(outgoingLight,vec3(1.,.86,.80),uHurt*.36);outgoingLight*=uDim;}`;
const wet=(m,vs,fs,extra)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,KU,extra||{});if(vs)s.vertexShader=vs(s.vertexShader);
  s.fragmentShader=FHEAD+'\n'+(fs?fs.head:'')+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(fs?fs.color:'')).replace('#include <opaque_fragment>',SKIN+(fs&&fs.glow||'')+'\n#include <opaque_fragment>')};return m};

// ---------------------------------------------------------------- one arm
const ARMV=`uniform vec3 uP[${NP}];uniform vec3 uS;uniform float uR,uTip;varying vec2 vArm;varying float vCos;
vec3 aP(int i){return uP[i<0?0:i>${NP-1}?${NP-1}:i];}
void armAt(vec3 q,out vec3 p,out vec3 n){float t=q.y*float(${NP-1});int i=int(min(floor(t),${NP-2}.));float f=t-float(i);vec3 a=aP(i-1),b=aP(i),c=aP(i+1),d=aP(i+2);if(i==0)a=b*2.-c;if(i==${NP-2})d=c*2.-b;
 vec3 P=.5*((2.*b)+(-a+c)*f+(2.*a-5.*b+4.*c-d)*f*f+(-a+3.*b-3.*c+d)*f*f*f),T=normalize(.5*((-a+c)+2.*(2.*a-5.*b+4.*c-d)*f+3.*(-a+3.*b-3.*c+d)*f*f)+vec3(0.,1e-4,0.));
 vec3 N=normalize(cross(T,uS)+vec3(1e-5)),S=normalize(cross(T,N));float v=q.y,r=uR*(1.-v*(1.-uTip))*(1.+.35*exp(-v*9.));
 float belly=smoothstep(-.1,-.75,q.z);float row=v*26.*(1.+v*.6);float cup=belly*(1.-smoothstep(.15,.42,length(vec2((abs(q.x)-.42)*1.7,fract(row)-.5))));r*=1.-.13*belly+cup*.20;r*=1.+.035*sin(v*90.);
 vec3 D=S*q.x+N*q.z;p=P+D*r;n=normalize(D+T*.12*sin(v*90.));vArm=vec2(v,row);vCos=q.x;vBel=q.z;}`;
const ARMF={head:'varying vec2 vArm;varying float vCos,vBel;',
 color:`{float v=vArm.x;vec3 top=mix(vec3(.08,.012,.155),vec3(.25,.04,.32),v),und=mix(vec3(.40,.13,.26),vec3(.66,.31,.44),v);float be=smoothstep(.05,-.55,vBel);
  float sp=kn(vec3(vArm.y*1.6,vCos*4.,vBel*4.));vec3 c=mix(top*(.75+.6*sp),und*(.8+.25*sp),be);float s2=smoothstep(.62,.70,kn(vec3(vArm.y*.9+7.,vCos*3.2,vBel*3.2)));c=mix(c,vec3(.30,.055,.37),s2*(1.-be)*.8);
  float d=length(vec2((abs(vCos)-.42)*1.7,fract(vArm.y)-.5));float cup=smoothstep(.02,-.4,vBel);c=mix(c,vec3(1.,.74,.82),cup*(1.-smoothstep(.36,.42,d)));c=mix(c,vec3(.34,.07,.20),cup*(1.-smoothstep(.13,.22,d)));diffuseColor.rgb=c;}`,
 glow:`{float s3=smoothstep(.70,.78,kn(vec3(vArm.y*1.3+3.,vCos*5.,vBel*5.)))*smoothstep(-.1,.4,vBel);vec3 gc=mix(vec3(.15,.75,1.),vec3(1.,.30,.12),uRage);outgoingLight+=gc*s3*(.55+.45*sin(uT*3.+vArm.x*14.))*(1.+uRage*1.4)*uDim;}`};
let armGeo={};
function armG(lo){const k=lo?1:0;if(armGeo[k])return armGeo[k];const g=new THREE.CylinderGeometry(1,1,1,lo?9:16,lo?40:84,true),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+.5);g.boundingSphere=new THREE.Sphere(V(0,0,0),1e5);return armGeo[k]=g}
export class Arm{
 constructor(rad,lo,shadow){this.P=Array.from({length:NP},()=>V(0,-40,0));this.G=Array.from({length:NP},()=>V(0,-40,0));this.side=V(1,0,0);
  const u=this.u={uP:{value:this.P},uS:{value:this.side},uR:{value:rad},uTip:{value:.07}},vs=s=>ARMV.replace('varying float vCos;','varying float vCos,vBel;')+'\n'+s.replace('#include <beginnormal_vertex>','vec3 aPos,aNor;armAt(position,aPos,aNor);vec3 objectNormal=aNor;').replace('#include <begin_vertex>','vec3 transformed=aPos;');
  this.m=new THREE.Mesh(armG(lo),wet(new THREE.MeshLambertMaterial(),vs,ARMF,u));this.m.frustumCulled=false;this.m.material.customProgramCacheKey=()=>'krArm';
  if(shadow){const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});d.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=ARMV.replace('varying float vCos;','varying float vCos,vBel;')+'\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 aPos,aNor;armAt(position,aPos,aNor);vec3 transformed=aPos;')};d.customProgramCacheKey=()=>'krArmD';this.m.customDepthMaterial=d;this.m.castShadow=true}
  this.k=0;this.t0=R()*20}
 // the points walk to where they should be, the tip later than the root: that is what makes it whip. sp is how fast (0 = at once)
 step(dt,sp=9){for(let i=0;i<NP;i++){const v=i/(NP-1);if(sp<=0)this.P[i].copy(this.G[i]);else this.P[i].lerp(this.G[i],1-Math.exp(-dt*sp*(1.25-.8*v)))}const q=this.P[NP-1].y>-14;this.m.visible=q||this.P[4].y>-6}
 snap(){for(let i=0;i<NP;i++)this.P[i].copy(this.G[i])}
 tip(){return this.P[NP-1]}
}
// ---- where an arm goes. All of these fill a.G. b: the root {x,y,z}, an: the way it faces
const each=(a,f)=>{for(let i=0;i<NP;i++)f(a.G[i],i/(NP-1),i)};
const sideOf=(a,an)=>a.side.set(-Math.sin(an),0,Math.cos(an));
export const POSE={
 // standing up out of the water and swaying, the tip rolled up
 idle(a,b,an,h,t,k=1,lean=.36){sideOf(a,an);const c=Math.cos(an),s=Math.sin(an);let x=0,y=-5,q=1.45,L=h*1.42/(NP-1);const w=t*1.15+a.t0;each(a,(g,v)=>{const sw=Math.sin(w-v*3.1)*v*h*.13;g.set(b.x+c*x-s*sw,b.y+(y+5)*k-5-(1-k)*9,b.z+s*x+c*sw);q-=(lean*.42+.18*Math.sin(w*.8-v*2.2))*(.35+v)+(v>.62?(v-.62)*2.7*(1+.35*Math.sin(w*.6)):0);x+=Math.cos(q)*L;y+=Math.sin(q)*L})},
 // up and back before it comes down
 wind(a,b,an,h,t){sideOf(a,an);const c=Math.cos(an),s=Math.sin(an);let x=0,y=-5,q=1.7,L=h*1.5/(NP-1);each(a,(g,v)=>{const j=Math.sin(t*26+v*6)*.14*v;g.set(b.x+c*x-s*j,b.y+y,b.z+s*x+c*j);q+=v<.5?.055:-.16-.3*v;x+=Math.cos(q)*L;y+=Math.sin(q)*L})},
 // flat along the ground. gy(x,z) gives the ground
 flat(a,b,an,len,gy,lift=.5){sideOf(a,an);const c=Math.cos(an),s=Math.sin(an);each(a,(g,v)=>{const x=b.x+c*len*v,z=b.z+s*len*v,m=v<.12?-3*(1-v/.12):0;g.set(x,Math.max(gy(x,z),b.y-1)+lift*(1-v*.7)+m+Math.sin(v*3.14)*.35,z)})},
 // sweeping round, bent backwards by its own speed
 sweep(a,b,an,len,gy,dir,y=1.1){const c0=Math.cos(an),s0=Math.sin(an);a.side.set(0,1,0);each(a,(g,v)=>{const q=an-dir*v*v*.62,x=b.x+c0*len*v*.35+Math.cos(q)*len*v*.65,z=b.z+s0*len*v*.35+Math.sin(q)*len*v*.65;g.set(x,Math.max(gy(x,z),b.y-1)+y+(v<.1?-3*(1-v/.1):0)+.25*Math.sin(v*9),z)})},
 // out of the ground under somebody, closing round them
 grab(a,b,t,k,h=6.2){a.side.set(1,0,0);each(a,(g,v)=>{const q=v*7.4+t*.5,r=v<.45?lerp3(.0,1.15,v/.45):1.15-.35*(v-.45);g.set(b.x+Math.cos(q)*r,b.y-4+k*(v*h+3.4)-(1-k)*6,b.z+Math.sin(q)*r)})},
 // straight at something, for the films
 reach(a,b,p,t,arch=5){a.side.set(-(p.z-b.z),0,p.x-b.x).normalize();each(a,(g,v)=>{const w=Math.sin(t*3+v*7)*.5*Math.sin(v*3.14);g.set(b.x+(p.x-b.x)*v+a.side.x*w,b.y-4*(1-Math.min(1,v*5))+(p.y-b.y)*v+Math.sin(v*3.14)*arch,b.z+(p.z-b.z)*v+a.side.z*w)})},
 hide(a,b,an){const c=Math.cos(an),s=Math.sin(an);sideOf(a,an);each(a,(g,v)=>g.set(b.x+c*v*3,b.y-22-v*3,b.z+s*v*3))}};
const lerp3=(a,b,t)=>a+(b-a)*t;

// ---------------------------------------------------------------- the head
const n3=(x,y,z)=>Math.sin(x*1.31+y*.7)*Math.sin(y*1.17+z*.9)*Math.sin(z*1.27+x*.6);
function headG(lo){const g=new THREE.SphereGeometry(1,lo?40:84,lo?30:62),p=g.attributes.position,d=V(0,0,0);
 for(let i=0;i<p.count;i++){d.set(p.getX(i),p.getY(i),p.getZ(i));const up=Math.max(0,d.y),f=Math.max(0,d.z);let r=7.4;
  r*=1+.30*Math.exp(-((d.y+.42)**2)*6);                                                                         // heavy cheeks
  let x=d.x*r*.98,y=d.y*r*(1+.95*up*up),z=d.z*r*.95-up*up*5.2;                                                   // the bag of its body, leaning back
  const bag=Math.exp(-((d.y-.80)**2)*7);x*=1+.26*bag;z-=.8*bag;
  const brow=Math.exp(-((d.y-.47-.22*Math.abs(d.x))**2)*46)*Math.exp(-d.x*d.x*2.4)*f;y-=brow*(.55-.9*Math.abs(d.x));z+=brow*3.0;                       // an angry brow over the eye
  const sock=Math.exp(-((d.y-.09)**2+d.x*d.x)*9)*f;z-=sock*.9;                                                   // the hollow for the eye
  const ridge=Math.pow(Math.abs(Math.sin(Math.atan2(d.x,d.z)*5)),6)*up*(1-up)*1.9;x+=d.x*ridge;z+=d.z*ridge;
  const n=n3(x*.55,y*.55,z*.55)*.42+n3(x*1.6,y*1.6,z*1.6)*.13;x+=d.x*n;y+=d.y*n*.6;z+=d.z*n;p.setXYZ(i,x,y,z)}
 g.computeVertexNormals();return g}
const HEADF={head:'varying vec3 vHp;',color:`{float n=kn(vHp*.55),m=kn(vHp*1.7);vec3 c=mix(vec3(.075,.012,.15),vec3(.235,.035,.31),n);c=mix(c,vec3(.32,.065,.36),smoothstep(.56,.72,m)*.6);c=mix(c,vec3(.56,.22,.40),smoothstep(-2.,-7.,vHp.y)*.7);c*=.8+.35*m;diffuseColor.rgb=c;}`,
 glow:`{float s=smoothstep(.66,.74,kn(vHp*1.25+5.))*smoothstep(.5,4.,vHp.y);vec3 gc=mix(vec3(.15,.75,1.),vec3(1.,.28,.10),uRage);outgoingLight+=gc*s*(.6+.4*sin(uT*2.4+vHp.y*.7))*(1.1+uRage*1.6)*uDim;float ve=1.-smoothstep(.0,.06,abs(kn(vHp*.8+9.)-.5));outgoingLight+=gc*ve*(.04+.30*uRage)*uDim;}`};
// the eye: iris, slit and shine are drawn from the way it looks, so it can turn without a single extra part
function eyeM(){const u={uL:{value:V(0,0,1)},uSl:{value:.3},uHot:{value:0},uT:KU.uT,uDim:KU.uDim,uHurt:KU.uHurt};return new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 d,n,e;void main(){d=normalize(position);vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:`uniform vec3 uL;uniform float uSl,uHot,uT,uDim,uHurt;varying vec3 d,n,e;${NOISE}void main(){vec3 L=normalize(uL),U=normalize(vec3(0.,1.,0.)-L*L.y),X=cross(U,L);float a=acos(clamp(dot(d,L),-1.,1.)),x=dot(d,X),y=dot(d,U),an=atan(y,x);
  vec3 c=mix(vec3(1.,.93,.76),vec3(.80,.28,.22),smoothstep(.8,1.6,a)*(.5+.5*kn(d*9.)));float ve=1.-smoothstep(.0,.05,abs(kn(vec3(an*3.,a*3.,2.))-.5));c=mix(c,vec3(.75,.10,.08),ve*smoothstep(.80,1.05,a)*.8);
  float f=kn(vec3(an*9.,a*2.6,1.))*.6+kn(vec3(an*26.,a*3.,4.))*.4;vec3 ir=mix(vec3(1.,.86,.20),vec3(.95,.24,.03),smoothstep(.14,.78,a));ir*=.62+.75*f;ir=mix(ir,vec3(.20,.03,.01),smoothstep(.71,.81,a));c=mix(ir,c,smoothstep(.79,.83,a));
  float w=mix(.06,.34,uSl);float p=length(vec2(x/w,y/.62));c=mix(vec3(.012,.0,.02),c,smoothstep(.86,1.04,p));c+=vec3(1.,.55,.1)*(1.-smoothstep(1.,1.5,p))*smoothstep(.9,1.04,p)*.8;
  float lit=.42+.62*clamp(dot(n,normalize(vec3(.2,.9,.5))),0.,1.);c*=lit+.35;vec3 h=normalize(e+vec3(-.35,.8,.4));c+=pow(max(dot(n,h),0.),70.)*1.3;c=mix(c,mix(vec3(1.,.42,.12),vec3(1.,.96,.8),1.-smoothstep(0.,.9,a)),uHot);c+=uHot*vec3(1.,.5,.2)*1.4*(.8+.2*sin(uT*60.));c=mix(c,vec3(1.),uHurt*.4);
  gl_FragColor=vec4(c*uDim,1.);
  #include <colorspace_fragment>
 }`})}
const HP=.35;   // how deep the eye sits
export function makeHead(lo,shadow){
 const g=new THREE.Group(),P={g,look:V(0,0,1),open:1,jaw:0};const sk=wet(new THREE.MeshLambertMaterial(),s=>'varying vec3 vHp;\n'+s.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat br=1.+.018*sin(uT*1.7+position.y*.4)*smoothstep(-2.,8.,position.y);transformed.xz*=br;vHp=position;').replace('void main() {','uniform float uT;void main() {'),HEADF);sk.customProgramCacheKey=()=>'krHead';P.skin=sk;
 const h=new THREE.Mesh(headG(lo),sk);h.castShadow=!!shadow;h.receiveShadow=false;g.add(h);P.body=h;
 const ES=P.eye=new THREE.Group();ES.position.set(0,1.0,5.5+HP);g.add(ES);const er=2.95;P.eyeM=eyeM();ES.add(new THREE.Mesh(new THREE.SphereGeometry(er,lo?24:44,lo?18:32),P.eyeM));
 const lm=wet(new THREE.MeshLambertMaterial({color:'#421052'}),null,null);lm.customProgramCacheKey=()=>'krLid';const lg=new THREE.SphereGeometry(er*1.07,lo?20:36,10,0,TAU,0,1.62);P.lids=[];for(const s of[1,-1]){const q=new THREE.Group(),m=new THREE.Mesh(lg,lm);if(s<0)m.rotation.x=Math.PI;q.add(m);ES.add(q);P.lids.push(q)}
 {const rim=new THREE.Mesh(new THREE.TorusGeometry(er*1.10,.42,lo?6:10,lo?24:44),lm);rim.position.z=.35;rim.scale.y=.96;ES.add(rim)}
 // the mouth: a throat that glows, two halves of a beak, a ring of teeth
 const mo=P.mouth=new THREE.Group();mo.position.set(0,-3.7,8.75);mo.scale.setScalar(1.25);mo.rotation.x=.12;g.add(mo);const bk=new THREE.MeshLambertMaterial({color:'#17131c',emissive:'#0c0a12'}),lip=new THREE.Mesh(new THREE.TorusGeometry(1.9,.55,lo?6:10,lo?20:34),lm);lip.scale.set(1.15,.9,1);mo.add(lip);
 P.throat=new THREE.Mesh(new THREE.CircleGeometry(1.75,24),new THREE.ShaderMaterial({uniforms:{uT:KU.uT,k:{value:0},uRage:KU.uRage},vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uT,k,uRage;varying vec2 v;void main(){float r=length(v)*2.,a=atan(v.y,v.x);float s=.5+.5*sin(a*6.+r*9.-uT*7.);vec3 c=mix(vec3(.05,.0,.06),mix(vec3(.2,.8,1.),vec3(1.,.35,.1),uRage),k*(1.-r)*(.6+.6*s));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));P.throat.position.z=.12;mo.add(P.throat);
 const beak=()=>{const q=new THREE.ConeGeometry(1.35,3.1,lo?8:14,4),p=q.attributes.position;for(let i=0;i<p.count;i++){const y=(p.getY(i)+1.55)/3.1;p.setZ(i,p.getZ(i)*.62+y*y*.0);p.setY(i,p.getY(i)+1.55);p.setX(i,p.getX(i)*(1-.1*y))}q.rotateX(Math.PI/2);{const p=q.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);p.setY(i,p.getY(i)-z*z*.13)}}q.computeVertexNormals();return q};
 P.beak=[1,-1].map(s=>{const q=new THREE.Group(),m=new THREE.Mesh(beak(),bk);m.scale.y=s*(s>0?1:.8);m.position.y=s*.35;q.add(m);q.position.z=-.5;mo.add(q);return q});
 {const T=new THREE.Group(),tm=new THREE.MeshLambertMaterial({color:'#f2e6cf'});for(let i=0;i<14;i++){const a=i/14*TAU,m=new THREE.Mesh(new THREE.ConeGeometry(.24,1.15,5),tm);m.position.set(Math.cos(a)*1.85,Math.sin(a)*1.45,.38);m.rotation.set(1.15,0,0);m.lookAt(0,0,3);m.rotateX(Math.PI/2);T.add(m)}mo.add(T)}
 // the beard: a bunch of small arms round the mouth, all in one piece
 {const n=lo?9:15,seg=lo?7:12,rs=5,pos=[],nor=[],ix=[];for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*3.5-Math.PI/2,L=3.6+(i*37%10)*.26,rx=Math.cos(a)*2.9,ry=Math.sin(a)*1.7-.2,b=pos.length/3;for(let j=0;j<=seg;j++){const v=j/seg,r=.52*(1-v*.9);for(let k=0;k<=rs;k++){const q=k/rs*TAU,cx=rx*(1+v*.35),cy=ry-v*L,cz=.35+Math.sin(v*2.4)*1.5;pos.push(cx+Math.cos(q)*r,cy,cz+Math.sin(q)*r);nor.push(Math.cos(q),.1,Math.sin(q));if(j<seg&&k<rs){const o=b+j*(rs+1)+k;ix.push(o,o+1,o+rs+1,o+1,o+rs+2,o+rs+1)}}}}
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));q.setIndex(ix);
  const bm=wet(new THREE.MeshLambertMaterial({color:'#48124f',side:THREE.DoubleSide}),s=>s.replace('void main() {','uniform float uT;void main() {').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat bv=max(0.,-position.y-.5);transformed.x+=sin(uT*2.3+position.x*1.9+bv)*bv*.16;transformed.z+=sin(uT*1.9+position.x*2.7+bv*1.2)*bv*.15;'),null);bm.customProgramCacheKey=()=>'krBeard';mo.add(new THREE.Mesh(q,bm))}
 // what the sea has left on it: coral, barnacles, an anchor and a few old harpoons
 {const J=new THREE.Group(),cm=[new THREE.MeshLambertMaterial({color:'#ff6a52'}),new THREE.MeshLambertMaterial({color:'#ffb84a'})],bm=new THREE.MeshLambertMaterial({color:'#cfc6b4'}),im=new THREE.MeshLambertMaterial({color:'#5c6470'}),wm=new THREE.MeshLambertMaterial({color:'#6a4628'});const add=(geo,m,x,y,z,rx=0,ry=0,rz=0,par=J)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.rotation.set(rx,ry,rz);par.add(q);return q};
  const branch=(x,y,z,dx,dy,dz,L,r,m,dep)=>{const d=V(dx,dy,dz).normalize(),q=add(new THREE.CylinderGeometry(r*.62,r,L,6),m,x+d.x*L/2,y+d.y*L/2,z+d.z*L/2);q.quaternion.setFromUnitVectors(V(0,1,0),d);const X=x+d.x*L,Y=y+d.y*L,Z=z+d.z*L;if(dep<=0){add(new THREE.SphereGeometry(r*.85,6,5),m,X,Y,Z);return}for(const s of[-1,1])branch(X,Y,Z,d.x+s*.55+(dep%2)*.1,d.y+.25,d.z+s*.42*(dep%2?1:-1),L*.72,r*.7,m,dep-1)};
  branch(5.6,5.0,.4,.75,1,.1,2.5,.42,cm[0],lo?1:2);branch(-5.6,5.0,.4,-.75,1,.1,2.5,.42,cm[0],lo?1:2);branch(3.6,9.2,-1.6,.5,1,.2,1.7,.30,cm[1],1);branch(-3.4,9.4,-1.8,-.5,1,.1,1.7,.30,cm[1],1);
  for(let i=0;i<(lo?12:26);i++){const a=i*2.4,y=-1.5+(i*37%90)*.1,r=7.6*Math.sqrt(Math.max(.2,1-((y-1)/12)**2)),z=-Math.abs(Math.cos(a))*r*.8+1.2,x=Math.sin(a)*r;if(z>4.5)continue;const s=.35+(i*13%7)*.07;const q=add(new THREE.CylinderGeometry(s*.45,s,s*1.1,7,1,true),bm,x*1.02,y,z*1.02);q.quaternion.setFromUnitVectors(V(0,1,0),V(x,y*.4,z).normalize())}
  const an=new THREE.Group();an.position.set(4.7,7.2,3.4);an.rotation.set(.4,.5,-2.2);J.add(an);add(new THREE.CylinderGeometry(.2,.22,4.4,8),im,0,0,0,0,0,0,an);add(new THREE.TorusGeometry(1.45,.22,6,16,Math.PI),im,0,-.7,0,0,0,Math.PI,an);add(new THREE.BoxGeometry(2,.26,.26),im,0,1.6,0,0,0,0,an);add(new THREE.TorusGeometry(.42,.11,6,14),im,0,2.5,0,0,0,0,an);for(const s of[-1,1])add(new THREE.ConeGeometry(.36,.8,4),im,s*1.45,-.55,0,0,0,0,an);
  for(const[x,y,z,rx,rz]of[[-4.6,8.6,2.2,.8,.5],[-6.6,2.8,1.6,.5,1.1],[1.6,13.2,-2.6,-.3,-.25]]){const h=new THREE.Group();h.position.set(x,y,z);h.rotation.set(rx,0,rz);J.add(h);add(new THREE.CylinderGeometry(.09,.09,4,6),wm,0,1.7,0,0,0,0,h);add(new THREE.CylinderGeometry(.13,.13,.6,6),im,0,.1,0,0,0,0,h)}
  const M=mergeModel(J);g.add(M);M.traverse(o=>{if(o.isMesh)o.castShadow=!!shadow})}
 // o: how open the eye is, j: how open the beak is
 P.set=(o,j,hot,slit)=>{for(let i=0;i<2;i++){const s=i?-1:1;P.lids[i].rotation.x=i?.25+.75*clamp(o,0,1.2):-clamp(o,0,1.2)*1.05+.12*(1-o)}P.beak[0].rotation.x=-.10-j*.55;P.beak[1].rotation.x=.10+j*.75;P.throat.material.uniforms.k.value=.15+j;P.eyeM.uniforms.uHot.value=hot;P.eyeM.uniforms.uSl.value=slit};
 P.set(1,0,0,.3);return P}

// ---------------------------------------------------------------- the hole it came through: broken road standing on end around black water
export function makeCrater(lo,rad=11.5){const g=new THREE.Group(),r=mul(77),S=new THREE.Group(),mt=['#5a5d66','#6d6a64','#4a4640','#7b6f5e'].map(c=>new THREE.MeshLambertMaterial({color:c,flatShading:true}));
 const N=lo?22:40;for(let i=0;i<N;i++){const a=i/N*TAU+r()*.12,q=rad+r()*2.4-.4,s=1.5+r()*2.3,m=new THREE.Mesh(new THREE.BoxGeometry(s*1.25,.55+r()*.5,s),mt[i%4]);m.position.set(Math.cos(a)*q,-.15+r()*.6,Math.sin(a)*q);m.rotation.set(0,-a,0);m.rotateZ(.35+r()*.75);m.rotateY((r()-.5)*.8);S.add(m)}
 for(let i=0;i<N;i++){const a=r()*TAU,q=rad+1.5+r()*6,s=.3+r()*.7,m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),mt[i%4]);m.position.set(Math.cos(a)*q,s*.2,Math.sin(a)*q);m.rotation.set(r()*6,r()*6,0);S.add(m)}
 const M=mergeModel(S);g.add(M);g.userData.slabs=M;
 const w=new THREE.Mesh(new THREE.CircleGeometry(rad+.4,48),new THREE.ShaderMaterial({uniforms:{uT:KU.uT,uK:{value:0},uRage:KU.uRage,uDim:KU.uDim},transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uT,uK,uRage,uDim;varying vec2 v;${NOISE}void main(){float r=length(v),a=atan(v.y,v.x);float sp=a+uT*(.5+uK*2.2)+(1.-r)*(3.+uK*6.);float n=kn(vec3(cos(sp)*2.4,sin(sp)*2.4,r*5.-uT*.6))*.6+kn(vec3(cos(sp)*6.,sin(sp)*6.,r*11.))*.4;vec3 c=mix(vec3(.01,.03,.08),vec3(.05,.22,.36),n*r);vec3 gl=mix(vec3(.15,.75,1.),vec3(1.,.30,.10),uRage);c+=gl*(1.-r)*(.10+.5*uK);float f=smoothstep(.60,.72,n+.10*uK);c=mix(c,vec3(.82,.94,1.),f*(.35+.4*r));c=mix(c,vec3(.9,.97,1.),smoothstep(.86,.95,r+.08*n));gl_FragColor=vec4(c*uDim,.97*(1.-smoothstep(.985,1.,r)));
  #include <colorspace_fragment>
  }`}));w.rotation.x=-Math.PI/2;w.position.y=.22;g.add(w);g.userData.water=w.material.uniforms;return g}
const mul=s=>()=>{s=(s*16807)%2147483647;return(s&0xfffffff)/0x10000000};
// the cracks that open first: black lines with light in them, spreading from the middle (uK 0..1)
export function makeCracks(rad=26){const m=new THREE.Mesh(new THREE.CircleGeometry(rad,64),new THREE.ShaderMaterial({uniforms:{uT:KU.uT,uK:{value:0},uA:{value:1}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:'varying vec2 v;void main(){v=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uT,uK,uA;varying vec2 v;vec2 h(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
 void main(){float r=length(v);vec2 p=v*6.5+vec2(sin(v.y*9.),cos(v.x*8.))*.18,i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h(i+g),d=g+o-f;float q=dot(d,d);if(q<a){b=a;a=q;}else if(q<b)b=q;}float e=sqrt(b)-sqrt(a);float reach=smoothstep(uK*1.05,uK*1.05-.22,r);float w=.055*(1.-r*.6)*reach+.0001;float k=1.-smoothstep(w*.7,w,e);float gl=(1.-smoothstep(0.,w*4.,e))*reach;vec3 c=mix(vec3(.02,.01,.03),vec3(.3,.85,1.),k*(.55+.45*sin(uT*8.-r*10.)));float al=max(k*step(.001,reach),gl*.35)*uA;gl_FragColor=vec4(c,al*reach);
 #include <colorspace_fragment>
 }`}));m.rotation.x=-Math.PI/2;return m}
