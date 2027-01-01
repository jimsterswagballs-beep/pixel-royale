// "Dead Air": the monsters. Original designs, modelled in code. Pictures on paper are canvases (opts.art), with a plain colour when there are none.
// v9.0 "Handmade for a broadcast": every one is an ordinary thing with one wrong proportion. Only the part you have to read has detail.
//  harold     Long Harold, an oilskin coat that walks with nobody in it. His lantern closes as he gets near. Only moves while nobody looks
//  hummer     blind. A folded tent on four long arms, with a drum for a head. It hunts whatever it hears
//  broadcast  furniture that stood up: five televisions on ribbon aerial legs. It wants to be watched
//  neighbour  looks like a player, but is only a picture of one. mirror: your own picture, the wrong way round
// The others are in monsters2.js, monsters3.js and monsters4.js. makeMonster(kind,opts) returns {root,update(dt,state)}.
// state from the game: st 0/1, speed, pose, near, look, pitch, face, stun, sing, scare. These may be left out: lit, shut, calm, beat, miss, fold, read, torch, soft
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {charTex,crispMat} from './shared.js';
import {MORE} from './monsters2.js';
import {MORE3} from './monsters3.js';
import {MORE4} from './monsters4.js';

const TAU=Math.PI*2,R=Math.random,V=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=f=>f*f*(3-2*f),u=s(x-i),v=s(y-j),w=s(z-k),h=(a,b,c)=>hash(i+a,j+b,k+c);
 return lerp(lerp(lerp(h(0,0,0),h(1,0,0),u),lerp(h(0,1,0),h(1,1,0),u),v),lerp(lerp(h(0,0,1),h(1,0,1),u),lerp(h(0,1,1),h(1,1,1),u),v),w)};
const C=new THREE.Color();
// wet skin and wet cloth: they catch the torch. v122: worked out for every pixel. Pores, wrinkles, warts and veins on skin; threads, stains and creases on cloth;
// scratches and dirt on plastic and metal. paint() writes what each part is made of (0 skin, 1 old cloth, 1.4 whole cloth, 2 hard, 2.4 hard and clean) into the attribute "mt"
export const SURF={lo:false};
const SF=`varying vec3 vO;varying float vMt;float wetK=1.,wetS=0.;
float h3(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float rdg(float n,float p){return pow(1.-abs(2.*n-1.),p);}
float surf(vec3 p,inout vec3 c){float w=length(fwidth(p));p+=sin(p.yzx*11.+sin(p.zxy*7.)*1.7)*.022;float k1=clamp(1.2-w*22.,0.,1.),k2=clamp(1.2-w*75.,0.,1.),a=n3(p*5.),H=0.;
 if(vMt<.5){float wr=k1>0.?rdg(n3(p*vec3(13.,31.,13.)+a*2.5),4.):0.,ve=rdg(n3(p*7.+a*1.6+7.)*.8+n3(p*17.)*.2,18.)*smoothstep(.35,.6,n3(p*3.3+1.)),wt=smoothstep(.74,.92,n3(p*27.));
  #ifndef WLO
  float po=k2>0.?n3(p*130.):.5;H-=po*.0011*k2;c*=1.+(po-.5)*.35*k2;float dr=smoothstep(.80,.92,n3(p*vec3(62.,40.,62.)));H+=dr*.002*k2;wetS=dr*k2;
  #endif
  H+=(wt*.005-wr*.0046+ve*.0030)*k1;c*=mix(1.,.45,wr*k1*.8);c=mix(c,vec3(.055,.020,.050),ve*.62);c=mix(c,c*vec3(1.16,.70,.66),smoothstep(.55,.85,a)*.7);c*=.72+.55*a;wetK=.55+1.5*smoothstep(.35,.75,n3(p*3.+4.));}
 else if(vMt<1.5){float so=1.-clamp((vMt-1.)*2.5,0.,1.),b=n3(p*13.),fo=n3(p*vec3(9.,2.6,9.)+3.),cr=rdg(n3(p*vec3(12.,4.5,12.)+b*.8),3.)*(.35+.65*so),ck=rdg(n3(p*vec3(26.,17.,26.)+a*2.),9.)*so,st=smoothstep(.42,.66,n3(p*vec3(2.7,1.7,2.7)+9.)*.62+b*.38)*(.3+.7*so),run=smoothstep(.56,.80,n3(p*vec3(26.,1.5,26.))*.8+b*.2);H+=(fo*.040-cr*.013-ck*.004)*k1;
  #ifndef WLO
  float k3=clamp(1.2-w*190.,0.,1.),th=k3>0.?n3(p*vec3(210.,60.,210.))+n3(p*vec3(60.,230.,60.)):1.;H+=(th-1.)*.0014*k3;c*=1.+(th-1.)*.5*k3;
  #endif
  c*=(.50+.70*fo)*(1.-.50*cr*k1)*(1.-.62*ck*k1);float lu=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(lu)*vec3(.62,.60,.46),st*.75);c=mix(c,c*.30,run*.8);c+=vec3(.020,.026,.010)*smoothstep(.60,.8,b)*st;wetK=.10+1.1*run+.35*st;}
 else{float cl=1.-.85*clamp((vMt-2.)*2.5,0.,1.),b=n3(p*13.),sc=smoothstep(.80,.88,n3(p*vec3(3.,120.,3.)+a*5.))*smoothstep(.5,.7,n3(p*4.+5.))*k1,di=smoothstep(.34,.68,n3(p*3.1+2.)*.6+b*.4),dr=smoothstep(.60,.84,n3(p*vec3(22.,1.6,22.))),cp=smoothstep(.70,.76,n3(p*9.)*.7+b*.3);H-=sc*.0012+cp*.004*k1;di*=cl;dr*=cl;cp*=cl;c=mix(c,c*vec3(.24,.18,.13)+vec3(.012,.009,.005),di);c=mix(c,c*.32,dr*.85);c=mix(c,vec3(.10,.055,.030),cp);c=mix(c,vec3(.20,.19,.17),sc*.3);wetK=1.2-1.05*di;}
 return H;}
`;
const wetC=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float mt;varying vec3 vO;varying float vMt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vMt=mt;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+SF).replace('#include <color_fragment>','#include <color_fragment>\nfloat sH=surf(vO,diffuseColor.rgb);').replace('#include <specularmap_fragment>','#include <specularmap_fragment>\nspecularStrength*=wetK+wetS*2.;')
 .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1)*faceDirection;vec3 gr=sign(de)*(dFdx(sH)*r1+dFdy(sH)*r2);normal=normalize(abs(de)*normal-gr);}')
 .replace('#include <opaque_fragment>','{float rm=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=rm*(vec3(.006,.009,.014)+reflectedLight.directDiffuse*.55);}\n#include <opaque_fragment>')};
const WET=()=>{const m=new THREE.MeshPhongMaterial({vertexColors:true,shininess:38,specular:'#3a4248',side:THREE.DoubleSide}),lo=SURF.lo;if(lo)m.defines={WLO:1};m.onBeforeCompile=wetC;m.customProgramCacheKey=()=>'wet'+(lo?1:0);return m};
const BLACK=()=>new THREE.MeshBasicMaterial({color:'#000',side:THREE.DoubleSide,fog:false});
// colour every vertex with f(x,y,z,n) -> [r,g,b] or a css colour, and make it ready to merge
function paint(g,f,mt=f&&f.mt||0){g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const p=g.attributes.position,a=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const c=typeof f==='function'?f(p.getX(i),p.getY(i),p.getZ(i)):f;if(Array.isArray(c)){a[i*3]=c[0];a[i*3+1]=c[1];a[i*3+2]=c[2]}else{C.set(c);a[i*3]=C.r;a[i*3+1]=C.g;a[i*3+2]=C.b}}
 g.setAttribute('color',new THREE.BufferAttribute(a,3));g.setAttribute('mt',new THREE.BufferAttribute(new Float32Array(p.count).fill(mt),1));return g}
const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz)));return g};
// a tube through points with its own thickness everywhere. bump(u,a) pushes the surface in and out
function tube(P,rad,o={}){const n=o.n||P.length*4,m=o.m||10,c=new THREE.CatmullRomCurve3(P),pos=[],idx=[],fr=c.computeFrenetFrames(n,false),q=V(0,0,0);
 for(let i=0;i<=n;i++){const u=i/n,p=c.getPointAt(u),r=typeof rad==='function'?rad(u):rad;for(let j=0;j<=m;j++){const a=j/m*TAU,k=r*(1+(o.bump?o.bump(u,a):0));q.copy(p).addScaledVector(fr.normals[i],Math.cos(a)*k).addScaledVector(fr.binormals[i],Math.sin(a)*k*(o.flat||1));pos.push(q.x,q.y,q.z)}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}

// a smooth sheet: f(u,v) gives a point, u along, v around. Coats, hoods and cloth are all made with it
function grid(nu,nv,f){const pos=[],idx=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)pos.push(...f(i/nu,j/nv));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const mesh=(L,m)=>new THREE.Mesh(mergeGeometries(L,false),m);
const tooth=(r,h)=>new THREE.ConeGeometry(r,h,5);
// one colour with broad, soft patches in it. Fine noise is lost in the dark
const tone=(hex,mt=1.4,k=.34,f=2.6)=>{const c=new THREE.Color(hex),q=(x,y,z)=>{const n=1-k+2*k*vn(x*f+7,y*f*.7+1,z*f+3);return[c.r*n,c.g*n,c.b*n]};q.mt=mt;return q};
// ---- shared by every monster, for the whole session: never change or dispose of these. "name:i" is the same look for instanced or bending meshes
const LOOKS={oil:[46,'#3a4248'],damp:[34,'#30363a'],matte:[12,'#1c1c1e'],felt:[7,'#121214'],lacquer:[64,'#4a4640']},LK={};
const look=n=>{const k=n+(SURF.lo?'-':'');if(LK[k])return LK[k];const m=LK[k]=WET(),q=LOOKS[n.split(':')[0]];m.shininess=q[0];m.specular.set(q[1]);return m};
const GL={},glow=c=>GL[c]||(GL[c]=new THREE.MeshBasicMaterial({color:c,fog:false,side:THREE.DoubleSide}));
// shapes are kept too, so a second monster of a kind (or its scare) costs nothing to build. If a match disposes of one, three.js uploads it again when it is next drawn
const GEO=new Map(),keep=(k,f)=>{let g=GEO.get(k);if(!g)GEO.set(k,g=f());return g};
const part=(k,f,m)=>new THREE.Mesh(keep(k,()=>mergeGeometries(f(),false)),m);
// a soft light around a lamp, always facing you. Its strength is its size
const HALO='varying vec2 v;void main(){v=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);p.xy+=position.xy*s;p.z+=.18*s;gl_Position=projectionMatrix*p;}',HF='uniform vec3 c;varying vec2 v;void main(){float r=length(v)*2.;gl_FragColor=vec4(c*pow(max(0.,1.-r),2.2),1.);}';
const halo=c=>{const m=GL['h'+c]||(GL['h'+c]=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)}},vertexShader:HALO,fragmentShader:HF,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));return new THREE.Mesh(keep('halo',()=>new THREE.PlaneGeometry(1,1)),m)};
// a dark patch under the feet instead of a shadow light
let BM=null;const blob=(r,rz=r)=>{if(!BM){BM=new THREE.ShaderMaterial({vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,.62*smoothstep(1.,.25,length(v)*2.));}',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});BM.userData.soft=1}
 const m=new THREE.Mesh(keep('blob',()=>{const g=new THREE.PlaneGeometry(2,2);g.rotateX(-Math.PI/2);return g}),BM);m.scale.set(r,1,rz);m.position.y=.04;return m};
// a bony hand: palm and long fingers with knuckles, pointing down -y. curl 0..1. lite: about 200 triangles, two joints and no nails
function hand(col,len=1,curl=.3,nails='#1a1712',lite=false){const L=[paint(at(new THREE.SphereGeometry(.11,lite?6:8,lite?4:6),0,-.08,0,0,0,0,.95,1.25,.5),col)];
 for(let i=0;i<5;i++){const th=i===4,x=th?.1:(i-1.5)*.058,a=th?.9:(i-1.5)*.13,l=(th?.24:.40-Math.abs(i-1.5)*.03)*len,P=[V(x,-.13+(th?.08:0),0)];let ang=a,y=P[0].y,z=0,xx=x;for(let s=0;s<3;s++){const b=curl*(s+.6)*.6;xx+=Math.sin(ang)*l/3;y-=Math.cos(b)*l/3;z+=Math.sin(b)*l/3;P.push(V(xx,y,z))}
  if(lite)L.push(paint(tube([P[0],P[1],P[3]],u=>.025*(1-.5*u),{n:4,m:4}),col));
  else{L.push(paint(tube(P,u=>.021*(1-.45*u)*(1+.35*Math.pow(Math.abs(Math.cos(u*Math.PI*3)),6)),{n:12,m:6}),col));L.push(paint(at(tooth(.013,.09*len),xx,y-.03*len,z,Math.PI-curl),nails))}}
 return L}
// two bones between a and b with the joint pushed towards pole. The meshes are built 1 m long down -y. Nothing new is made here: it runs for every limb
const _d=V(0,0,0),_m=V(0,0,0),_p=V(0,0,0),_k=V(0,0,0),_w=V(0,0,0),DOWN=V(0,-1,0),P3=(x,y,z)=>_w.set(x,y,z);
function bone(o,a,b){_d.subVectors(b,a);const l=_d.length()||.001;o.position.copy(a);o.quaternion.setFromUnitVectors(DOWN,_d.divideScalar(l));o.scale.set(1,l,1)}
function ik(up,lo,a,b,l1,l2,pole){const d=clamp(a.distanceTo(b),.05,(l1+l2)*.999),x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=_m.subVectors(b,a).normalize();_p.copy(pole).addScaledVector(n,-pole.dot(n)).normalize();_k.copy(a).addScaledVector(n,x).addScaledVector(_p,h);bone(up,a,_k);bone(lo,_k,b);return _k}
// where a foot is. u 0..1 in the step, duty: how much of it stands, A: how far the ground moves under it meanwhile. With A=speed*duty/steps per second it does not slide
const FT={z:0,y:0,up:false};const foot=(u,duty,A,lift)=>{u-=Math.floor(u);FT.up=u>duty;if(!FT.up){FT.z=A*(.5-u/duty);FT.y=0}else{const k=(u-duty)/(1-duty),e=k*k*(3-2*k);FT.z=A*(e-.5);FT.y=Math.sin(k*Math.PI)*lift}return FT};
const sm=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},ramp=(t,a,b)=>sm((t-a)/(b-a)),to=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
// how many times a second each of them takes a new pose. The root always moves smoothly (the game moves it), only the body is stepped. A rush and a scare run at full rate, so they are fair
const RATE={harold:0,hummer:15,broadcast:10,child:12,crawler:15,caller:12,passenger:8,usher:12,announcer:0,dangler:0,buried:0};
// every monster goes through here. Adds to the state: n seconds since it noticed somebody, sc seconds of scare. The cramps only turn its look for a moment:
// they used to add a random turn to every group, and the groups nobody set again drifted away
function stage(m,kind){const up=m.update,rate=RATE[kind]||0,q={};let acc=1,gap=12+R()*13,jolt=0,hold=0,jl=0,jp=0,sc=-1,n=99,was=0;m.root.addEventListener('added',()=>{sc=-1});
 m.update=(dt,s)=>{acc+=dt;const scare=!!s.scare,rush=s.st===1||scare;sc=scare?sc<0?0:sc+dt:-1;if(s.st===1&&was!==1)n=0;else n+=dt;was=s.st===1?1:0;
  const tell=rush||s.stun||s.pose>0||s.lit>0||s.beat>0||s.fold>0||s.read>0||s.torch>0;gap-=tell?0:dt;if(gap<0){gap=12+R()*13;hold=.12;jolt=.34;jl=(R()<.5?-1:1)*(.3+R()*.5);jp=(R()-.5)*.3}
  if(!rush){if(hold>0){hold-=dt;return}const r=rate?s.near||s.speed>.2?rate:Math.min(rate,7):0;if(r&&acc<1/r-.004)return}
  const d=Math.min(.3,acc);acc=0;for(const k in q)q[k]=undefined;Object.assign(q,s);q.n=n;q.sc=sc;if(jolt>0){jolt-=d;if(!tell){q.look=(s.look||0)+jl;q.pitch=(s.pitch||0)+jp}}up(d,q)};return m}

// ================================================================ Long Harold: an oilskin coat and a lamp. Nobody is wearing it
// how far the coat is bent forward (k 0..1): everything above the hips goes round in an arc. Writes the place to o and returns the angle
const HB=(y,z,k,o)=>{const d=Math.max(0,y-1),t=2.35*k*Math.min(1,d/3.1),c=2.35*k/3.1;if(t<.001){o.y=y;o.z=z;return 0}o.y=1+Math.sin(t)/c-z*Math.sin(t);o.z=z*Math.cos(t)+(1-Math.cos(t))/c;return t};
// the six ways he can be found standing, in the order he comes closer. l, r: where the sleeves end. b: how far he is bent, h: how far the hood hangs, t: tilted
const HPOSE=[{l:[-1.02,.05,.25],r:[1.02,1.62,.55],b:0,h:0,t:0},{l:[-.95,.05,.75],r:[1.0,1.5,.95],b:.17,h:.06,t:.14},{l:[-.5,2.35,1.75],r:[1.02,1.45,.75],b:.24,h:.02,t:-.16},{l:[-.62,2.55,1.95],r:[.66,2.2,1.85],b:.30,h:-.02,t:.08},{l:[-1.0,.05,1.5],r:[.95,1.0,1.7],b:.74,h:-.52,t:.2},{l:[-.72,2.75,2.1],r:[.74,2.05,1.9],b:.46,h:-.18,t:-.1}];
function harold(){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);const oil=look('oil'),col=tone('#35331f',1.4,.5,1.7),dk=tone('#14120e',1.4,.4,3),lin=tone('#0d0c0b',1.4,.3,3),o={y:0,z:0};
 // a bell of stiff oilskin: sharp folds, a cape over it, and a hem that has rotted into strips
 const coat=()=>{const pr=new THREE.SplineCurve([[1.06,0],[.97,.14],[.86,.6],[.74,1.3],[.62,2.1],[.53,2.8],[.48,3.3],[.43,3.6],[.30,3.85],[.17,4.0]].map(q=>new THREE.Vector2(...q))),fold=(a,y)=>{const f=a/TAU*9+.35*vn(Math.cos(a)*2+4,y*.5,Math.sin(a)*2+4),w=Math.abs(f-Math.floor(f)-.5)*2;return w-.5};
  const fwd=y=>.30*sm((y-2.3)/1.6),L=[paint(grid(20,36,(u,v)=>{const q=pr.getPoint(u),a=v*TAU,y=q.y,dn=clamp(1-y/3.7,0,1),r=q.x*(1+.20*fold(a,y)*dn);return[Math.cos(a)*r,y<.2?y+.12*hash(Math.round(v*36)%36,1,2):y,Math.sin(a)*r*(.76+.18*dn)+fwd(y)]}),col)];
  L.push(paint(grid(4,36,(u,v)=>{const a=v*TAU,y=3.98-u*.86,r=.20+.47*Math.pow(u,.7)*(1+.16*fold(a+.4,y)),sh=1-.18*Math.pow(Math.abs(Math.sin(a)),2);return[Math.cos(a)*r*1.06,y+.05*Math.cos(a*9)*u,Math.sin(a)*r*.86*sh+fwd(y)]}),col));
  // the front: a strip with wooden toggles, one of them gone, and a patch sewn on by somebody who was good at it
  L.push(paint(grid(10,2,(u,v)=>{const y=3.1-u*2.5,r=lerp(.50,.90,u);return[(v-.5)*.16+.02,y,r*(.80+.12*u)+fwd(y)+.05-.03*Math.abs(v-.5)]}),dk));
  for(const i of[0,1,3,4]){const y=2.95-i*.48,z=lerp(.50,.90,(3.1-y)/2.5)*(.80+.12*(3.1-y)/2.5)+fwd(y)+.08;L.push(paint(at(new THREE.CylinderGeometry(.032,.032,.20,6),.02,y,z,0,0,1.45),'#8a6a42',2))}
  L.push(paint(at(new THREE.BoxGeometry(.34,.30,.03),-.42,1.55,.66,-.12,-.55,.12),tone('#4a4630',1,.3,5)));for(let i=0;i<8;i++)L.push(paint(at(new THREE.BoxGeometry(.012,.07,.014),-.55+i*.042,1.69,.60+i*.026,0,-.5,.12),'#b9ad8a',1));
  // the sea has started on him, in one place
  const org=tone('#8f8a78',0,.4,9);for(let i=0;i<15;i++){const q=i*2.4,l=Math.sqrt((i+.5)/15)*.34,rr=.030+.035*hash(i,3,1),x=.60+Math.cos(q)*l*.55,y=1.02+Math.sin(q)*l,z=.60-Math.cos(q)*l*.62,g=new THREE.CylinderGeometry(rr*.45,rr,rr*1.5,6,1,true);g.rotateX(Math.PI/2);g.rotateY(.78+(hash(i,5,5)-.5)*.6);L.push(paint(at(g,x,y,z),org))}
  for(let i=0;i<14;i++){const a=i/14*TAU+hash(i,1,1)*.25,rr=.96,x=Math.cos(a)*rr,z=Math.sin(a)*rr*.94,l=.2+.5*hash(i,2,2);L.push(paint(tube([V(x*.95,.42,z*.95),V(x*1.05,.16,z*1.05),V(x*(1.12+l*.3),.03,z*(1.12+l*.3)),V(x*(1.16+l),.015,z*(1.16+l))],u=>.085*(1-u*.75),{n:5,m:4,flat:.2}),col))}
  for(let i=0;i<5;i++){const a=i*1.9+.5,y0=3.0+.5*hash(i,4,4),r0=.58,l=.7+hash(i,5,6)*.9,x=Math.cos(a)*r0,z=Math.sin(a)*r0*.8+.15;L.push(paint(tube([V(x,y0,z),V(x*1.14,y0-l*.45,z*1.12),V(x*1.16,y0-l,z*1.12)],u=>.04*(1-u*.8),{n:5,m:4,flat:.25}),'#1c2a1a'))}
  // bent as far as he goes: kept as a second shape of the same coat
  const g=mergeGeometries(L,false),p=g.attributes.position,b=g.clone(),q=b.attributes.position;for(let i=0;i<p.count;i++){HB(p.getY(i),p.getZ(i),1,o);q.setXYZ(i,p.getX(i),o.y,o.z)}b.computeVertexNormals();g.morphAttributes.position=[q];g.morphAttributes.normal=[b.attributes.normal];return g};
 const cm=new THREE.Mesh(keep('harold.coat',coat),look('oil:bend'));body.add(cm);
 // the hood. What you see in it is the back of the hood
 const HX=(u,v,k)=>{const a=v*TAU,b=u*Math.PI,x=Math.sin(b)*Math.cos(a),y=Math.cos(b),z=Math.sin(b)*Math.sin(a),pk=clamp((y-.1)/.8,0,1);return[x*(.37-.06*pk)*k,y*.62*k+.40+(z>0?.05*pk:0),z*.44*k+(z<0?-pk*.05:pk*.16)+.03]},cut=(g)=>{const p=g.attributes.position,ix=[];for(let i=0;i<g.index.count;i+=3){const t=[0,1,2].map(k=>g.index.getX(i+k)),c=k=>t.reduce((s,q)=>s+p.getComponent(q,k),0)/3;if(c(2)>.12&&(c(0)/.225)**2+((c(1)-.36)/.43)**2<1)continue;ix.push(...t)}g.setIndex(ix);g.computeVertexNormals();return g};
 const head=new THREE.Group();body.add(head);head.add(part('harold.hood',()=>{const rim=[];for(let i=0;i<=20;i++){const a=i/20*TAU;rim.push(V(Math.sin(a)*.245,.36+Math.cos(a)*.46,.36+.13*Math.max(0,Math.cos(a))-.06*Math.abs(Math.sin(a))))}
  return[paint(cut(grid(16,26,(u,v)=>{const q=HX(u,v,1),n=1+.07*(vn(q[0]*6,q[1]*4,q[2]*6)-.5)+.02*Math.sin(q[1]*24);return[q[0]*n,q[1],q[2]*n]})),col),paint(cut(grid(12,18,(u,v)=>HX(u,v,.9))),lin),paint(tube(rim,.042,{n:30,m:5}),col),paint(grid(3,20,(u,v)=>{const a=v*TAU,r=.20+.20*u;return[Math.cos(a)*r*.95,-.02-.24*u+.03*Math.cos(a*6)*u,Math.sin(a)*r*.9]}),col)]},oil));
 // only for the scare: the same lining with the lamp inside it. A loop to hang it up by, and a label without a name
 const lining=new THREE.Mesh(keep('harold.lining',()=>{const c=new THREE.Color('#3f7a5a'),f=(x,y,z)=>{const n=.35+.75*vn(x*9,y*3,z*9),s=(Math.abs(x)<.012?.35:1)*(.72+.28*Math.cos(Math.atan2(z-.1,x)*11)),w=.35+.65*clamp(1-Math.hypot(x,y-.30,z-.15)/.75,0,1);return[c.r*n*s*w,c.g*n*s*w,c.b*n*s*w]};return mergeGeometries([paint(cut(grid(16,24,(u,v)=>HX(u,v,.88))),f),paint(at(new THREE.PlaneGeometry(.15,.075),0,.55,-.33),'#b9c4a4'),paint(at(new THREE.PlaneGeometry(.10,.008),0,.56,-.325),'#4a5a48'),paint(tube([V(-.05,.72,-.27),V(-.03,.655,-.26),V(.03,.655,-.26),V(.05,.72,-.27)],.007,{n:8,m:3}),'#8fa88c')],false)}),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}));lining.visible=false;head.add(lining);
 // empty sleeves. They hang through instead of bending at an elbow, and there is nothing in the cuffs
 const slv=part('harold.sleeve',()=>{const c=(x,y,z)=>col(x+3,y*2.4+3,z);c.mt=1.4;const S0=(u,v)=>{const a=v*TAU,r=lerp(.17,.25,u)*(1+.10*Math.cos(a*5+u*6)*u)+(u>.9?.03:0);return[Math.cos(a)*r,-u,Math.sin(a)*r+.17*Math.sin(u*Math.PI)]};return[paint(grid(9,10,S0),c),paint(at(new THREE.CircleGeometry(.235,10),0,-.90,.04,Math.PI/2),'#050505',0)]},oil),arms=[-1,1].map(s=>{const m=s<0?slv:slv.clone();body.add(m);return{s,m}});
 // the ship's lamp: a cage, a green glass, and a shutter of three leaves that slides down inside
 const lan=new THREE.Group();body.add(lan);lan.add(part('harold.lamp',()=>{const m=tone('#3a3226',2,.4,6),L=[paint(at(new THREE.BoxGeometry(.46,.08,.46),0,-.84,0),m),paint(at(new THREE.BoxGeometry(.44,.05,.44),0,-.30,0),m),paint(at(new THREE.ConeGeometry(.33,.20,4),0,-.18,0,0,Math.PI/4),m),paint(at(new THREE.CylinderGeometry(.06,.08,.09,6),0,-.07,0),m),paint(at(new THREE.TorusGeometry(.10,.016,4,10),0,.05,0),m)];for(const x of[-1,1])for(const z of[-1,1])L.push(paint(at(new THREE.BoxGeometry(.045,.52,.045),x*.20,-.57,z*.20),m));return L},oil));
 const glass=new THREE.Mesh(keep('harold.glass',()=>{const g=new THREE.CylinderGeometry(.135,.135,.48,8);g.translate(0,-.56,0);return g}),glow('#b4f0cc')),leaf=part('harold.leaf',()=>[0,1,2].map(i=>paint(at(new THREE.CylinderGeometry(.172-.01*i,.172-.01*i,.35,10,1,true),0,-.165-i*.325,0),tone('#4a4234',2,.3,7))),oil),hl=halo('#4fd88a');leaf.position.y=-.325;hl.position.y=-.56;lan.add(glass,leaf,hl);
 // water: one drop from the hood now and then, and all of it when you look inside
 const wm=glow('#9fc8b4'),drop=new THREE.Mesh(keep('harold.drop',()=>new THREE.OctahedronGeometry(.016,0).scale(1,3.2,1)),wm),run=part('harold.run',()=>Array.from({length:20},(_,i)=>paint(at(new THREE.OctahedronGeometry(.0026+.0022*hash(i,1,1),0),(hash(i,2,2)-.5)*.42,-.7*hash(i,3,3),.40+.05*hash(i,4,4),0,0,0,1,16+26*hash(i,5,5),1),'#8fa89c')),wm);drop.visible=run.visible=false;root.add(drop);head.add(run);
 body.add(blob(1.5,1.4));
 const st={w:0,p:-1,sh:0,on:1,sw:1,dr:0,lz:0},a=V(0,0,0),b=V(0,0,0),X=V(0,0,0),Y=V(0,0,0),Z=V(0,0,0),M=new THREE.Matrix4(),light=V(.9,1.2,.9);
 // a sleeve from the shoulder to (x,y,z). It sags downwards, or outwards when it hangs straight
 const sleeve=(q,x,y,z,k)=>{const t=HB(3.55,.24,k,o);a.set(q.s*(.40-.05*t),o.y,o.z);b.set(x,y,z);Y.subVectors(a,b);const l=Y.length();Y.divideScalar(l);Z.set(q.s*.6*Math.abs(Y.y)**3,-1+.9*Math.abs(Y.y),-.3);Z.addScaledVector(Y,-Z.dot(Y)).normalize();X.crossVectors(Y,Z);M.makeBasis(X,Y,Z);q.m.quaternion.setFromRotationMatrix(M);q.m.position.copy(a);q.m.scale.set(1,l,1)};
 const m={root,h:4.9,light,lc:'#5cf09a',lk:1,update(dt,s){st.w+=dt;const sc=s.sc,full=!!(s.scare&&!s.soft),pi=s.scare?0:clamp(s.pose|0,0,5),P=HPOSE[pi],bow=s.scare&&s.soft?.13*ramp(sc,.15,.75):0,k=s.scare?bow:P.b;
   // he only looks at you while he moves. Walk round him and the hood stays where it was
   if(pi!==st.p||s.scare){st.p=pi;st.look=s.scare?0:clamp(s.look||0,-.7,.7);cm.morphTargetInfluences[0]=k;const t=HB(3.90,.30,k,o);head.position.set(0,o.y,o.z);head.rotation.set(t+P.h-.06,st.look,P.t);head.scale.setScalar(1);
    for(const q of arms){const e=q.s<0?P.l:P.r;sleeve(q,e[0],e[1],e[2],k)}lan.position.set(P.r[0],P.r[1]-.02,P.r[2])}
   // the lantern swings as long as he is free to move. That it stops is how you know that looking works
   const mv=!s.scare&&!s.calm&&(s.speed===undefined||s.speed>.2);st.sw=to(st.sw,mv?1:0,mv?2:16,dt);lan.rotation.set(Math.sin(st.w*1.57+.7)*.03*st.sw,0,Math.sin(st.w*1.57)*.055*st.sw);
   const want=full?1:s.scare?ramp(sc,.2,.6):s.shut===undefined?(s.pose===5?1:0):clamp(s.shut,0,1);st.sh+=clamp(want-st.sh,-dt*2.5,dt*2.5);if(full)st.sh=1-.95*ramp(sc,.66,.95);st.on=to(st.on,s.calm||s.stun?0:1,7,dt);if(s.scare)st.on=1;
   leaf.scale.y=lerp(.10,.455,st.sh);glass.visible=st.on>.06;glass.scale.set(st.on,1,st.on);const g=Math.max(.05,1-st.sh*.93)*st.on;hl.visible=g>.02;hl.scale.setScalar(full?.01:(s.scare?.8:2.1)*g+.25*st.on);m.lk=g;light.copy(lan.position);light.y-=.5;light.z+=.25;
   // a drop from the edge of the hood, every 2.3 seconds
   st.dr+=dt;if(st.dr>2.3)st.dr=0;const f=st.dr;drop.visible=!s.scare&&f<.62&&!!s.near;if(drop.visible){const y=head.position.y-.07-Math.max(0,f-.12)**2*9.4;drop.position.set(.06,y,head.position.z+.40);if(y<.03)drop.visible=false}
   lining.visible=run.visible=full&&sc>.5;
   if(full){const d=ramp(sc,0,.34);head.rotation.set(lerp(1.15,-.05,d),0,lerp(.25,.02,d));head.position.set(0,3.92+.35*(1-d)-.06*d,.36-.16*d);head.scale.setScalar(1.15+.15*d);
    lan.position.set(.02,4.36,.16);lan.scale.setScalar(.34);lan.rotation.set(0,sc*.3,0);const op=ramp(sc,.66,.95)*(1-ramp(sc,1.62,1.8));lining.material.color.setScalar(.04+1.5*op);run.position.y=.75-((sc-.5)*1.5)%1.3;sleeve(arms[0],-.75,3.5,1.2,0);sleeve(arms[1],.75,3.5,1.2,0)}
   else if(s.scare){body.position.z=-4.2*bow;head.rotation.x+=.18*ramp(sc,.2,.8);lan.position.set(.42,3.95-.25*bow,o.z+.55);lan.scale.setScalar(.6);sleeve(arms[1],.42,3.97-.25*bow,o.z+.55,k)}
   else if(lan.scale.x!==1){body.position.z=0;lan.scale.setScalar(1);st.p=-1}}};
 return m}

// ================================================================ The Hummer: a tent that learned to walk, with a drum for a head. It has no eyes and needs none
function hummer(){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);const mat=look('matte'),felt=tone('#2f2930',1.4,.42,1.9),band=tone('#4a3a2e',2,.3,5),cord=tone('#6a5a46',1,.3,8),hide=tone('#a8946f',1.4,.16,3);
 // the back: one long folded cloth over a ridge, with a seam along it and the corners hanging down
 body.add(part('hummer.back',()=>{const L=[paint(grid(18,16,(u,v)=>{const a=v*TAU,c=Math.cos(a),s=Math.sin(a),q=Math.sin(Math.min(1,u*1.06+.05)*Math.PI),w=.10+.27*Math.pow(q,.7),z=lerp(-1.32,.84,u),mid=.02+.14*Math.sin(u*2.5)-.14*(1-u)**2,rib=1+.05*Math.cos(u*28);
   return s>=0?[c*w*rib,mid+(.10+.24*q)*Math.pow(1-Math.abs(c),.85)*(1+.05*Math.cos(u*28)),z]:[c*w*(1+.16*-s),mid-(.13+.14*q)*Math.pow(-s,.6)-.07*Math.max(0,Math.cos(u*21))*(-s),z]}),felt)];
  L.push(paint(tube(Array.from({length:7},(_,i)=>{const u=i/6,q=Math.sin(Math.min(1,u*1.06+.05)*Math.PI);return V(0,.03+.14*Math.sin(u*2.5)-.14*(1-u)**2+(.10+.24*q),lerp(-1.30,.82,u))}),.016,{n:14,m:4}),cord));
  for(let i=0;i<7;i++){const u=.14+i*.12,q=Math.sin(Math.min(1,u*1.06+.05)*Math.PI),y=.03+.14*Math.sin(u*2.5)-.14*(1-u)**2+(.10+.24*q);L.push(paint(at(new THREE.BoxGeometry(.14,.012,.016),0,y-.035,lerp(-1.32,.84,u)+.05,0,.5,0),cord))}
  for(const s of[-1,1])L.push(paint(grid(4,3,(u,v)=>[s*(.27+.10*u),-.02-u*.46,-.74+(v-.5)*.56*(1-.86*u)]),felt));return L},mat));
 // the head: a hoop of bent wood with a calfskin on it, laced back to the neck. The skin is the only pale thing it has
 const neck=new THREE.Group();neck.position.set(0,.20,.74);body.add(neck);const hoop=new THREE.Group();hoop.position.set(0,.14,.56);neck.add(hoop);neck.add(part('hummer.neck',()=>[paint(tube([V(0,-.10,-.14),V(0,.03,.16),V(0,.13,.44)],u=>.20-.07*u,{n:6,m:10}),felt)],mat));
 const RX=.49,RY=.37;hoop.add(part('hummer.hoop',()=>{const L=[paint(grid(5,24,(u,v)=>{const a=v*TAU,k=lerp(1,.26,Math.pow(u,.8));return[Math.cos(a)*RX*k*.99,Math.sin(a)*RY*k*.99-.02*u,-.04-.34*Math.pow(u,.5)]}),felt)],ring=(k,z,r)=>{const P=[];for(let i=0;i<=24;i++){const a=i/24*TAU;P.push(V(Math.cos(a)*RX*k,Math.sin(a)*RY*k,z+.018*Math.sin(a*2)))}return tube(P,r,{n:32,m:6})};L.push(paint(ring(1,0,.036),band),paint(ring(1.03,-.085,.022),band));
  for(let i=0;i<14;i++){const a=i/14*TAU,b=a+.22,c=a-.22,P=t=>V(Math.cos(t)*RX*1.06,Math.sin(t)*RY*1.06,-.01);for(const e of[b,c])L.push(paint(tube([P(a),V(Math.cos((a+e)/2)*RX*.86,Math.sin((a+e)/2)*RY*.86,-.15),V(Math.cos(e)*RX*.55,Math.sin(e)*RY*.55,-.26)],.009,{n:2,m:3}),cord))}
  return L},mat));
 const skin=new THREE.Mesh(keep('hummer.skin',()=>{const f=dent=>grid(7,24,(u,v)=>{const a=v*TAU,r=u*.965,k=Math.exp(-(((Math.cos(a)*u-.18)**2+(Math.sin(a)*u+.34)**2)/.13));return[Math.cos(a)*RX*r,Math.sin(a)*RY*r,.012-.018*Math.sin(a*2)*-u-dent*(.17*k+.03*(1-u*u))]}),g=f(0),b=f(1),n=b.toNonIndexed(),q=paint(g,(x,y,z)=>{const r=Math.hypot(x/RX,y/RY),c=hide(x,y,z),e=.62+.38*clamp((1-r)*5,0,1),w=1-.30*Math.exp(-(((x+.10)/.13)**2+((y+.06)/.11)**2));return[c[0]*e*w,c[1]*e*w*.99,c[2]*e*w*.97]},1.4);q.morphAttributes.position=[n.attributes.position];q.morphAttributes.normal=[n.attributes.normal];return q}),look('matte:skin'));hoop.add(skin);
 // one soft lobe over it, like a blanket over a drum. It hangs lower on one side, so some of the skin always shows
 const lobe=new THREE.Group();lobe.position.set(0,RY+.02,-.02);hoop.add(lobe);lobe.add(part('hummer.lobe',()=>[paint(grid(9,14,(u,v)=>{const x=(v-.5)*2,lo=.50-.26*sm((x+.35)/1.1),t=u*1.14-.14,w=.50+.05*u,y=t<0?t*.35:-t*lo*(1-.30*x*x),dr=-(x*x)*(.20+.05*u);return[x*w,y+dr+.03*Math.sin(Math.PI*clamp(t+.3,0,1)),(t<0?t*.5:.075+.05*Math.sin(t*3.1))+.028*Math.cos(x*9+.6)*clamp(t+.2,0,1)]}),(x,y,z)=>{const c=felt(x+5,y,z),k=1.5;return[c[0]*k,c[1]*k,c[2]*k]},1.4),paint(tube(Array.from({length:8},(_,i)=>{const x=(i/7-.5)*2,lo=.50-.26*sm((x+.35)/1.1);return V(x*.55,-lo*(1-.30*x*x)-x*x*.25,.075+.05*Math.sin(3.1)+.028*Math.cos(x*9+.6))}),.014,{n:16,m:4}),cord)],mat));
 // the legs: sleeves of the same cloth over poles. The front ones end in flat cushions, so nobody hears it walk
 const seg=(r0,r1)=>{const c=(x,y,z)=>felt(x*2+7,y*1.5,z*2);c.mt=1.4;return paint(tube([V(0,0,0),V(.014,-.33,.01),V(-.014,-.66,0),V(0,-1,0)],u=>lerp(r0,r1,u)*(1+.30*Math.exp(-(((u-.16)*5)**2))+.10*Math.cos(u*24)),{n:10,m:7}),c)},pad=(y)=>paint(at(new THREE.SphereGeometry(.15,10,6),0,y,0,0,0,0,1,.46,1.25),tone('#3f3630',1.4,.3,5)),legs=[];
 for(const f of[1,-1])for(const s of[-1,1]){const up=part('hummer.up',()=>[seg(.105,.066)],mat),lo=part(f>0?'hummer.lo':'hummer.lo2',()=>f>0?[seg(.074,.05)]:[seg(.074,.05),paint(at(new THREE.SphereGeometry(.10,8,6),0,-.98,.02,0,0,0,1,.8,1.1),tone('#3f3630',1.4,.3,5))],mat),h=f>0?part('hummer.pad',()=>[pad(.03),paint(at(new THREE.TorusGeometry(.145,.012,3,14),0,.03,0,Math.PI/2,0,0,1,1.25,1),cord)],mat):null;root.add(up,lo);if(h)root.add(h);legs.push({s,f,up,lo,h,at:V(s*.24,f>0?.06:-.04,f>0?.58:-.92),pw:[.25,.75][(s+1)/2]+(f>0?0:-.25),pr:(f>0?.0:.48)+(s>0?.07:0)})}
 root.add(blob(1.0,1.6));
 const st={w:0,g:0,lf:0,li:3,rl:0,by:.93,rx:-.04,ny:0,nx:0,hx:0},a=V(0,0,0),b=V(0,0,0);
 return{root,h:1.9,light:null,update(dt,s){st.w+=dt;const sp=s.speed||0,hunt=s.st===1&&!s.scare,lis=hunt&&s.n<.45,run=s.scare?0:clamp((sp-3)/7,0,1),wk=clamp(sp/1.2,0,1),sc=s.sc,full=!!(s.scare&&!s.soft);
   // while it listens not one leg moves
   const fq=lerp(.8,2.2,run),du=lerp(.62,.34,run),A=Math.min(1.9,sp*du/fq);if(!lis&&!s.scare&&!s.stun)st.g=(st.g+dt*fq*(wk>0?1:0))%1;
   const br=Math.sin(st.w*1.38)*(hunt||s.scare?0:1),wave=Math.sin((st.g+.16)*TAU);
   st.by=to(st.by,lis?1.0:lerp(.93,.76,run),lis?14:5,dt);st.rx=to(st.rx,lis?-.16:lerp(-.05,.09,run),lis?12:5,dt);body.position.y=st.by+.012*br+Math.sin(st.g*TAU*2)*(.02*wk+.05*run);body.scale.set(1+.014*br,1+.02*br,1);body.rotation.set(st.rx+Math.sin(st.g*TAU+.9)*(.02*wk+.07*run),wave*.05*wk*(1-run),wave*(.05*wk*(1-run)));
   // the order is: the lobe, then the hoop, then the rest of it
   if((st.li-=dt)<0&&!hunt){st.li=6.2+R()*3;st.rl=(R()<.5?-1:1)*.17}const up=!hunt&&!s.scare&&st.li>0&&st.li<1.2;
   let lf=up?-.30:0,nx=.10,ny=Math.sin(st.w*.8)*.22*wk,hr=up?st.rl:0;if(lis){lf=-.95;nx=s.n>.15?-.30:.10;ny=0;hr=s.n>.15?.20:0}else if(hunt){lf=.10;nx=.34;ny=0;hr=0}
   if(s.scare){nx=-.02;ny=0;hr=0;lf=s.soft?-.25:-1.25*ramp(sc,.05,.34)}st.lf=to(st.lf,lf,lis?22:9,dt);st.nx=to(st.nx,nx,lis?18:6,dt);st.ny=to(st.ny,ny,6,dt);st.hx=to(st.hx,hr,8,dt);if(s.stun){st.lf=to(st.lf,.12,9,dt);st.nx=to(st.nx,.7,9,dt)}
   let be=clamp(s.beat||0,-1,1.2);neck.position.z=.74;hoop.scale.setScalar(1);let hz=.56;
   if(full){const k=ramp(sc,0,.34);hz=.56+.62*k;hoop.scale.setScalar(1+.35*k);st.nx=.02;st.hx=.04;be=-1.15*ramp(sc,1.02,1.12)*(1-ramp(sc,1.30,1.6))}
   else if(s.scare){be=Math.max(...SOFT3.map(q=>ramp(sc,q,q+.06)*(1-ramp(sc,q+.06,q+.17))));st.ny=-1.1*ramp(sc,.72,1.1);hz=.66}
   lobe.rotation.x=st.lf;neck.rotation.set(st.nx,st.ny,0);hoop.position.z=hz;hoop.rotation.set(-.10-st.nx*.4,0,st.hx);skin.morphTargetInfluences[0]=be;
   for(const l of legs){const F=foot(st.g+lerp(l.pw,l.pr,run),du,A*(wk>0?1:0),lerp(.16,.38,run));let x=l.s*lerp(.78,.60,run),y=(wk>0?F.y:0),z=(l.f>0?.95:-1.08)+(wk>0?F.z:0);
    if(s.scare&&l.f>0){x=l.s*.95;z=1.2;y=full?.35*ramp(sc,0,.3):0}a.copy(l.at).applyEuler(body.rotation);a.y+=body.position.y;b.set(x,.09+y,z);ik(l.up,l.lo,a,b,1.15,1.30,P3(l.s*.45,1.8,l.f>0?-.1:-.35));if(l.h){l.h.position.set(b.x,b.y-.03,b.z);l.h.rotation.set(wk>0&&F.up?.5*Math.min(1,F.y*5):0,l.s*.2,0)}}}}}
const SOFT3=[.16,.36,.56];

// ================================================================ The Broadcast
// all televisions on the island show the same few programmes: a studio clock, an empty chair, snow, a card with words on it, hands that set a table, and a test card.
// ch keeps its order (2 snow, 3 card). name and seat are for the chair: with seat 1 your place card stands on it
export class Tele{
 // art: the pictures of deadart.js. With its programme() the sets show those, without it plain ones drawn here
 constructor(art){this.art=art&&art.programme?art:null;this.po={name:undefined,card:0};this.w=112;this.h=84;this.ch=['clock','chair','snow','card','cups','test'].map(k=>{const c=document.createElement('canvas');c.width=this.w;c.height=this.h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;const x=c.getContext('2d');x.fillStyle='#223';x.fillRect(0,0,c.width,c.height);return{k,c,x,t,m:new THREE.MeshBasicMaterial({map:t,fog:false})}});
  const n=this.nz=document.createElement('canvas');n.width=n.height=128;const d=n.getContext('2d'),im=d.createImageData(128,128);for(let i=0;i<im.data.length;i+=4){const v=Math.pow(R(),1.6)*255;im.data[i]=v*.86;im.data[i+1]=v*.95;im.data[i+2]=v;im.data[i+3]=255}d.putImageData(im,0,0);this.t=0;this.f=0;this.text='STAY';this.name='';this.seat=0;this.on=1}
 snow(x,a){x.globalAlpha=a;x.drawImage(this.nz,-(R()*16|0),-(R()*44|0));x.globalAlpha=1}
 // one picture is redrawn per call, so the cost is spread out. ang: the picture has lost its colour
 update(dt,talk,ang){this.t+=dt;if((this.acc=(this.acc||0)+dt)<.045)return;this.acc=0;const o=this.ch[ORDER[this.f++%8]],x=o.x,w=this.w,h=this.h,t=this.t,B=(c,a,b,d,e)=>{x.fillStyle=c;x.fillRect(a,b,d,e)};
  if(this.art&&o.k!=='snow'&&o.k!=='card'){const p=this.po;p.name=this.seat?this.name||'':undefined;p.card=this.seat?Math.min(1,p.card+.34):0;this.art.programme(x,w,h,o.k,t,p);if(ang){x.globalCompositeOperation='saturation';x.fillStyle='#777';x.globalAlpha=.8;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over';x.globalAlpha=1}o.t.needsUpdate=true;return}
  if(o.k==='snow'){B('#8a98a4',0,0,w,h);this.snow(x,1)}
  else if(o.k==='clock'){B('#26343a',0,0,w,h);B('#1b262b',0,66,w,18);x.fillStyle='#c9ccbc';x.beginPath();x.arc(56,40,31,0,TAU);x.fill();x.lineWidth=3;x.strokeStyle='#10181b';x.stroke();for(let i=0;i<12;i++){const a=i/12*TAU,l=i%3?4:8;x.lineWidth=i%3?1:2;x.beginPath();x.moveTo(56+Math.cos(a)*28,40+Math.sin(a)*28);x.lineTo(56+Math.cos(a)*(28-l),40+Math.sin(a)*(28-l));x.stroke()}
   // once in a while the second hand goes back
   let s=Math.floor(t)%60;if(Math.floor(t)%23===22)s-=2;for(const[a,l,q]of[[.9,15,4],[2.2,23,3],[s/60*TAU,26,1]]){x.lineWidth=q;x.strokeStyle=q===1?'#7a2a2a':'#14181a';x.beginPath();x.moveTo(56,40);x.lineTo(56+Math.sin(a)*l,40-Math.cos(a)*l);x.stroke()}this.snow(x,.12)}
  else if(o.k==='chair'){B('#2f3638',0,0,w,h);B('#22282a',0,60,w,24);const g=x.createRadialGradient(56,34,4,56,40,48);g.addColorStop(0,'rgba(230,214,170,.50)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.ellipse(57,75,25,5,0,0,TAU);x.fill();B('#7a5636',41,14,4,60);B('#7a5636',67,14,4,60);B('#8a6340',44,16,24,5);B('#8a6340',44,26,24,4);B('#8a6340',44,35,24,4);B('#9a724a',38,47,36,6);B('#5e4028',38,53,36,3);B('#6b4a2e',38,56,4,20);B('#6b4a2e',70,56,4,20);
   if(this.seat){B('#D8CFB4',39,33,34,15);B('#a39a80',39,46,34,2);x.fillStyle='#1c1814';x.textAlign='center';const n=String(this.name||'YOU').toUpperCase().slice(0,14);x.font=`bold ${n.length>8?6:n.length>5?8:11}px monospace`;x.fillText(n,56,44)}this.snow(x,.13)}
  else if(o.k==='cups'){B('#3a3430',0,0,w,h);B('#6a5a44',0,44,w,40);B('#7d6c52',0,44,w,3);const u=(t*.42)%4,n=Math.floor(u),q=u-n,step=Math.floor(q*9)/9,X=i=>14+i*26;for(let i=0;i<4;i++){if(i<n||i===n&&step>.45){B('#b9b6a6',X(i)-6,34,13,17);B('#8f8c7e',X(i)-6,34,13,3);B('#D8CFB4',X(i)-7,58,15,8)}}
   const hx=X(n)+(step<.45?0:(step-.45)*30),hy=step<.45?16+step*34:31-(step-.45)*40;if(step<=.45)B('#b9b6a6',hx-6,hy+3,13,17);B('#77746e',hx+5,hy+2,13,10);for(let i=0;i<3;i++)B('#8a877f',hx-1,hy+3+i*3,8,2);B('#33363f',hx+17,hy,w,13);B('#c9c2b0',hx+16,hy,3,13);this.snow(x,.12)}
  else if(o.k==='test'){B('#3c4448',0,0,w,h);['#a8a89c','#9a9a58','#5a9a9a','#5a8a5a','#8a5a8a','#8a4a4a','#4a4a80'].forEach((c,i)=>B(c,i*16,0,16,46));for(let i=0;i<8;i++)B(i%2?'#14181a':'#aab0ac',i*14,46,14,7);B('#14181a',0,53,w,31);x.fillStyle='#d8dcd2';x.font='bold 15px monospace';x.textAlign='center';
   // one of these numbers is wrong
   ['1','2','3','5','5','6'].forEach((c,i)=>x.fillText(c,16+i*16,74));this.snow(x,.14)}
  else{x.fillStyle='#0d1622';x.fillRect(0,0,w,h);x.fillStyle='#d8e4ea';x.textAlign='center';const L=String(this.text).split(' '),big=L.length<3;x.font=`bold ${big?26:17}px monospace`;const off=R()<.12?(R()-.5)*16:0;L.slice(0,4).forEach((q,i)=>x.fillText(q,56+off,(big?48:28)+i*19-(L.length-1)*(big?12:0)));this.snow(x,.2)}
  // an old set: lines that have slipped, a bar that wanders down, dark corners
  if(o.k!=='snow'&&R()<.3){const y=R()*h|0,l=3+R()*9|0;x.drawImage(o.c,0,y,w,l,(R()-.5)*9,y,w,l)}if(ang){x.globalCompositeOperation='saturation';x.fillStyle='#777';x.globalAlpha=.8;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over';x.globalAlpha=1}
  x.fillStyle='rgba(0,0,0,.28)';for(let y=0;y<h;y+=3)x.fillRect(0,y,w,1);const by=(t*9+this.f%8*3)%(h+30)-20;x.fillStyle='rgba(210,235,255,.10)';x.fillRect(0,by,w,14);const g=x.createRadialGradient(56,42,28,56,42,74);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.72)');x.fillStyle=g;x.fillRect(0,0,w,h);void talk;o.t.needsUpdate=true}
}
const ORDER=[2,0,3,1,2,4,3,5];
const CASE=[['#3c2a1c','#241810'],['#2b2d30','#17181a'],['#4a4438','#2a2620'],['#33231f','#1a1210']];
// one set: a deep tube case, a bezel, knobs, vents, and the bulging glass
function tvGeo(w,h,d,k){const[c,e]=CASE[k%4],L=[],B=(ww,hh,dd,x,y,z,col,rx=0)=>L.push(paint(at(new THREE.BoxGeometry(ww,hh,dd,1,1,1),x,y,z,rx),col,2)),gr=(x,y,z)=>{const n=vn(x*3,y*26,z*4);C.set(c);return[C.r*(.7+.6*n),C.g*(.7+.6*n),C.b*(.7+.6*n)]};gr.mt=2;
 L.push(paint(at(new THREE.BoxGeometry(w,h,d*.6,4,4,2),0,0,-d*.1),gr));L.push(paint(at(new THREE.CylinderGeometry(w*.42,w*.66,d*.4,4,1).rotateY(Math.PI/4),0,0,-d*.56,-Math.PI/2,0,0).applyMatrix4(new THREE.Matrix4().makeScale(1,h/w,1)),e,2));
 const sw=w*.70,sh=h*.76,ox=-w*.09;for(const s of[-1,1]){B(sw+.10,.05,.08,ox,s*(sh/2+.02),d*.22,e);B(.05,sh+.08,.08,ox+s*(sw/2+.02),0,d*.22,e)}
 for(let i=0;i<2;i++)L.push(paint(at(new THREE.CylinderGeometry(w*.045,w*.05,.05,10),w*.375,h*(.26-i*.2),d*.22,Math.PI/2),'#6a6458',2));for(let i=0;i<5;i++)B(w*.13,.012,.02,w*.375,-h*(.08+i*.06),d*.205,'#0c0c0c');
 return{L,screen:()=>{const g=new THREE.PlaneGeometry(sw,sh,8,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/sw*2,v=p.getY(i)/sh*2;p.setZ(i,.06*(1-u*u*.6-v*v*.6))}g.translate(ox,0,d*.2);return g}}}
export function makeTV(tele,k=0,ch=2){const g=new THREE.Group(),T=tvGeo(.95,.74,.7,k),m=mesh([...T.L,...[-1,1].map(s=>paint(at(new THREE.CylinderGeometry(.008,.008,.6,4),s*.16,.62,-.05,0,0,-s*.5),'#777'))],new THREE.MeshLambertMaterial({vertexColors:true}));m.position.y=.37;const s=new THREE.Mesh(T.screen(),tele.ch[ch].m);s.position.y=.37;g.add(m,s);g.userData.scr=s;return g}
function broadcast(tele){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);const mat=look('matte'),brass=tone('#8a7a4a',2.4,.2,6),flex='#131214',web=tone('#4a4538',1.4,.15,4),tv=[];
 // five sets: a big cabinet, and four that lean on it. [x,y,z, yaw, roll, w, h, programme, how late it sways]
 const SET=[[0,0,0,.03,.015,1.95,1.12,1,0],[-.72,.93,.02,.20,.09,1.06,.78,0,1],[.50,.99,-.02,-.16,-.06,1.20,.88,4,1],[.66,1.74,.0,-.10,-.17,.92,.68,5,2],[-1.42,.10,.05,.38,.20,.80,.62,2,1]];
 SET.forEach(([x,y,z,ry,rz,w,h,c,l],i)=>{const g=new THREE.Group(),T=tvGeo(w,h,i?.72:.86,[0,1,2,3,1][i]);g.position.set(x,y,z);g.rotation.set(0,ry,rz);g.add(part('bro.set'+i,()=>{if(i)return T.L;
   // the cabinet: a shelf, a cloth over the loudspeaker, a brass rail, and a doily nobody took off
   const L=T.L;L.push(paint(at(new THREE.BoxGeometry(2.03,.05,.66),0,.575,-.06),'#4a3220',2.4),paint(at(new THREE.BoxGeometry(2.0,.06,.62),0,-.57,-.06),'#2a1c12',2.4),paint(at(new THREE.BoxGeometry(1.94,.02,.02),0,-.49,.20),brass),paint(grid(3,8,(u,v)=>{const X=-.15+(v-.5)*.62;return[X,.603-Math.max(0,u-.6)*.34,lerp(-.05,.275,Math.min(1,u/.6))+.012*Math.sin(v*40)]}),'#b9b09a',1.4));return L},mat));const s=new THREE.Mesh(keep('bro.scr'+i,()=>T.screen()),tele.ch[c].m);g.add(s);body.add(g);tv.push({g,s,c,l,x,y,rz,ry,i})});
 // eight leads. They hold it together, more or less
 body.add(part('bro.leads',()=>{const L=[],c=(P,r=.022)=>L.push(paint(tube(P,r,{n:12,m:5}),flex,1.4));c([V(-.98,.3,.1),V(-1.05,-.3,.32),V(-.6,-.62,.38),V(-.1,-.56,.40)]);c([V(.98,.45,.05),V(1.16,-.1,.20),V(.95,-.66,.25),V(.7,-.9,.15)]);c([V(-1.2,.45,.0),V(-.9,.72,.36),V(-.4,.58,.42),V(0,.62,.34)],.018);c([V(.1,1.45,.0),V(-.1,1.25,.40),V(-.15,.85,.42),V(.02,.6,.40)],.018);c([V(1.1,1.5,0),V(1.28,1.1,.2),V(1.12,.7,.28),V(.98,.4,.1)]);c([V(-1.5,-.2,0),V(-1.52,-.62,.12),V(-1.38,-.95,.14)],.016);c([V(-.5,1.3,-.3),V(0,1.55,-.48),V(.5,1.2,-.42),V(.4,.4,-.5)]);c([V(-.9,.5,-.4),V(-.3,.1,-.68),V(.4,-.2,-.66),V(.9,-.5,-.35)]);L.push(paint(at(new THREE.BoxGeometry(.05,.07,.03),-1.38,-.99,.14),'#c9c0a6',2.4));return L},mat));
 // rabbit ears. They are all it has to listen with
 const ears=[-1,1].map(s=>{const m=part('bro.ear',()=>[paint(at(new THREE.CylinderGeometry(.006,.013,.86,4),0,.43,0),'#8d9094',2.4),paint(at(new THREE.SphereGeometry(.022,6,4),0,.87,0),'#8d9094',2.4)],mat);m.position.set(s*.05,.37,-.05);tv[3].g.add(m);return{s,m}});
 // six legs of flat ribbon aerial: two wires with a web between them, and a plug at the end
 const legs=[],rib=(r0,r1,tw)=>{const L=[paint(grid(8,2,(u,v)=>{const a=u*tw,w=lerp(r0,r1,u)*(v-.5)*2;return[Math.cos(a)*w,-u,Math.sin(a)*w]}),web)];for(const s of[-1,1])L.push(paint(tube(Array.from({length:6},(_,i)=>{const u=i/5,a=u*tw,w=lerp(r0,r1,u)*s;return V(Math.cos(a)*w,-u,Math.sin(a)*w)}),u=>lerp(.026,.019,u),{n:8,m:4}),flex,1.4));return L};
 for(let i=0;i<6;i++){const s=i%2?1:-1,z=[.5,0,-.5][i>>1],up=part('bro.up',()=>rib(.095,.075,.9),mat),lo=part('bro.lo',()=>[...rib(.075,.045,.9),paint(at(new THREE.CylinderGeometry(.055,.042,.13,6),0,-.93,0),'#c9c0a6',2.4),paint(at(new THREE.BoxGeometry(.014,.07,.03),-.022,-.985,0),brass),paint(at(new THREE.BoxGeometry(.014,.07,.03),.022,-.985,0),brass)],mat);root.add(up,lo);legs.push({s,up,lo,at:V(s*.78,-.52,z*.55),home:V(s*(1.42-Math.abs(z)*.5),0,z*2.0),ph:[0,.5,.66,.16,.33,.83][i]})}
 root.add(blob(1.5,1.1));
 const st={w:0,g:0,j:3,sw:0,k:0,lt:0},a=V(0,0,0),b=V(0,0,0);
 return{root,h:3.5,light:V(0,1.3,1.2),lc:'#9fc4ff',tv,update(dt,s){st.w+=dt;const sc=s.sc,full=!!(s.scare&&!s.soft),hunt=s.st===1&&!s.scare,sp=s.scare?0:s.speed||0,wk=clamp(sp/1.5,0,1),rush=hunt&&sp>5?1:0;st.k=to(st.k,rush,4,dt);if(hunt)st.lt+=dt;else st.lt=0;
   const fq=Math.max(.5,sp*.6/1.25),A=Math.min(1.3,sp*.6/fq);if(wk>0)st.g=(st.g+dt*fq)%1;const by=1.27-.06*st.k+.03*wk*Math.sin(st.g*TAU*2);body.position.y=by;body.rotation.set(.10*st.k,0,.035*wk*Math.sin(st.g*TAU));
   // the sets sway late, each a little after the one below. In a rush they lean forward
   for(const t of tv){const q=Math.sin((st.g-t.l*.08*fq)*TAU-.6)*wk;t.g.rotation.z=t.rz+.045*q*t.l;t.g.rotation.x=.10*st.k*(t.l>0?1:.3);t.g.position.x=t.x+.030*q*t.l}
   // now and then one of them changes its programme. When it has seen you they all show the clock, one after the other; when it runs, the test card, and nothing moves
   if((st.j-=dt)<0){st.j=2.6+R()*4;const t=tv[1+(R()*4|0)];t.c=[0,4,5,2,3][R()*5|0]}
   for(const t of tv){const see=hunt&&st.lt>t.i*.12;t.s.material=tele.ch[s.scare?(t.i?2:1):see?(st.k>.5?5:0):t.c].m;t.s.visible=s.stun?t.i===2:full?(t.i===0?sc<.34||sc>.5:sc<.34):true}
   tele.seat=s.scare&&sc>(full?.95:.55)?1:s.scare?0:tele.seat;if(!s.scare&&st.sc)tele.seat=0;st.sc=s.scare?1:0;
   for(const e of ears)e.m.rotation.set(.10*Math.sin(st.w*1.257+e.s),0,-e.s*(hunt?.22:.55+.10*Math.sin(st.w*1.257)));
   if(full){const d=ramp(sc,0,.34);body.rotation.x=.12*d;body.position.z=.0}else body.position.z=0;
   for(const l of legs){const F=foot(st.g+l.ph,.6,A,.34);a.copy(l.at).applyEuler(body.rotation);a.y+=by;b.set(l.home.x,.03+(wk>0?F.y:0),l.home.z+(wk>0?F.z:0));if(full&&l.home.z>.5)b.set(l.s*lerp(1.5,1.05,ramp(sc,.5,.9)),1.45,1.25);ik(l.up,l.lo,a,b,1.0,1.2,P3(l.s*.9,1.7,l.home.z*.2))}}}}

// ================================================================ The Neighbour: the picture of a player, cut out of card. From the front there is nothing wrong with him but one thing
// a name over the head, as players have
function nameTag(){const cv=document.createElement('canvas');cv.width=256;cv.height=40;const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(keep('nei.name',()=>new THREE.PlaneGeometry(2.8,.44)),crispMat(t));m.position.y=2.5;m.layers.set(1);
 return{m,set(s){const c=cv.getContext('2d');c.clearRect(0,0,256,40);c.font='bold 24px Arial Black, Arial';c.textAlign='center';c.lineWidth=5;c.strokeStyle='rgba(0,0,0,.8)';c.strokeText(s,128,24);c.fillStyle='#fff';c.fillText(s,128,24);t.needsUpdate=true}}}
// a piece of the picture: x0..x1 and y0..y1 of it (0..1), at its real size, with its own origin at ox,oy. ex: how far it is copied outwards, which makes the card around it
const cutout=(x0,x1,y0,y1,ox,oy,ex=0)=>{const L=[],n=ex?8:1;for(let i=0;i<n;i++){const g=new THREE.PlaneGeometry(2.1*(x1-x0),2.1*(y1-y0)),u=g.attributes.uv,a=i/n*TAU;for(let k=0;k<4;k++)u.setXY(k,lerp(x0,x1,u.getX(k)),lerp(y0,y1,u.getY(k)));g.translate(2.1*((x0+x1)/2-.5)-ox+(ex?Math.cos(a)*ex:0),2.1*((y0+y1)/2-.5)-oy+(ex?Math.sin(a)*ex:0),ex?-.012-.0006*i:0);L.push(g)}return L.length>1?mergeGeometries(L,false):L[0]};
let PX=null;const paperTex=()=>{if(!PX){const c=document.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,4,4);PX=new THREE.CanvasTexture(c);PX.colorSpace=THREE.SRGBColorSpace}return PX};
const PC=new THREE.Color('#D8CFB4');
// how players walk (squish.js): a hop, a stretch and a waddle
const gaitOf=(b,w,sp,t)=>{const run=Math.min(1,sp/7),q=Math.abs(Math.sin(w)),S=(q-.45)*.15*run+(run<.15?Math.sin(t*2.1)*.022:0);b.position.y=q*.13*run;b.scale.y=1+S;b.scale.x=Math.pow(1+S,-.72);b.rotation.z=Math.sin(w)*.08*run};
function neighbour(key){
 key=key||'coolguy15';const root=new THREE.Group(),bb=new THREE.Group(),piv=new THREE.Group(),tn=new THREE.Group(),top=new THREE.Group();root.add(bb);bb.add(piv);piv.add(tn);top.position.y=.88;tn.add(top);
 const tex=charTex(key,'front'),mat=crispMat(tex),card=crispMat(tex),wood=crispMat(paperTex()),L1=(g,m,p)=>{const o=new THREE.Mesh(g,m);o.layers.set(1);p.add(o);return o};
 L1(keep('nei.low',()=>cutout(0,1,0,.5,0,0)),mat,tn).position.y=.88;L1(keep('nei.top',()=>cutout(0,1,.5,1,0,0)),mat,top);
 // the card he is made of, and the strut that holds him up. You only see them when he turns
 const c0=L1(keep('nei.low2',()=>cutout(0,1,0,.5,0,0,.035)),card,tn),c1=L1(keep('nei.top2',()=>cutout(0,1,.5,1,0,0,.035)),card,top);c0.position.y=.88;
 const strut=L1(keep('nei.strut',()=>{const q=(w,h,x,y,z,rx,ry)=>{const g=new THREE.PlaneGeometry(w,h);return at(g,x,y,z,rx,ry)},t=new THREE.BufferGeometry();t.setAttribute('position',new THREE.Float32BufferAttribute([0,1.15,-.03,0,.03,-.03,0,.03,-.52],3));t.setAttribute('normal',new THREE.Float32BufferAttribute([1,0,0,1,0,0,1,0,0],3));t.setAttribute('uv',new THREE.Float32BufferAttribute([.5,.5,.5,.5,.5,.5],2));return mergeGeometries([q(.05,1.62,0,.90,-.034,0,Math.PI/2).toNonIndexed(),q(.10,1.1,0,.58,-.02,0,0).toNonIndexed(),t],false)}),wood,tn);
 const tag=nameTag();bb.add(tag.m);const sh=new THREE.Mesh(keep('nei.sh',()=>{const g=new THREE.CircleGeometry(.7,16);g.rotateX(-Math.PI/2);return g}),SH());sh.position.y=.05;root.add(sh);
 // the scare: five of the same picture, hand in hand, folded up behind him
 const PW=1.02,pg=keep('nei.doll',()=>cutout(.5-PW/4.2,.5+PW/4.2,0,1,-PW/2,0)),pg2=keep('nei.doll2',()=>cutout(.5-PW/4.2,.5+PW/4.2,0,1,PW/2,0)),pan=[];for(const s of[1,-1]){let p=tn;for(let i=0;i<2;i++){const h=new THREE.Group();h.position.set(i?s*PW:s*PW/2,i?0:.88,0);h.visible=false;L1(s>0?pg:pg2,mat,h);p.add(h);p=h;pan.push({h,s,i,t:.50+i*.14+(s>0?0:.07)})}}
 const HN=32,hist=new Float32Array(HN),st={w:0,p:0,tn:0,an:0,hi:0,ht:0,back:0,hn:0},on=(v)=>{c0.visible=c1.visible=strut.visible=v};on(false);
 // steps counts his footsteps, so that their sound can come from his own movement (a quarter of a second late, when that is his mistake)
 const m={root,h:2,mat,nmat:tag.m.material,bb:piv,light:null,lc:'#ffe9c8',li:11,ld:13,steps:0,lit:V(0,1.3,2.4),setName:tag.set,
  update(dt,s){st.w+=dt;const sp=s.speed||0,rush=s.st===1&&!s.scare,sc=s.sc,full=!!(s.scare&&!s.soft);
   // everybody else carries a light. His shines on nothing, when that is his mistake. (Without a mistake given it stays as it was: no light)
   m.light=s.miss>0&&!s.scare?m.lit:null;
   let face=s.face||0;if((st.ht-=dt)<0){st.ht=.05;st.hi=(st.hi+1)%HN;hist[st.hi]=face;if(st.hn<HN)st.hn++}if(s.miss===2&&!rush&&!s.scare&&st.hn>1)face=hist[(st.hi-Math.min(30,st.hn-1)+HN)%HN];bb.rotation.y=face-root.rotation.y;
   const p0=Math.floor(st.p/Math.PI);if(!rush)st.p+=sp*dt*1.5;if(Math.floor(st.p/Math.PI)!==p0)m.steps++;
   // he stops in the middle of a step. He turns until he is a line. Then he comes, and turns over like a card
   if(rush){st.tn+=dt*(sp>4?4:1);st.back=.3;const t=st.tn;if(t<.5)st.an=0;else if(t<1.3)st.an=Math.PI/2*ramp(t,.5,1);else{const u=(t-1.3)/.35/(sp>4?4:1),i=Math.floor(u);st.an=Math.PI*(.5+i+ramp(u-i,.52,1))}}
   else{st.tn=0;if(st.back>0){st.back-=dt;st.an=Math.PI/2*Math.max(0,st.back/.3)}else st.an=0;gaitOf(piv,st.p,s.scare?0:sp,st.w)}
   if(s.scare){st.an=s.soft?Math.PI/2*ramp(sc,.45,.85):0;piv.position.y=0}
   const fo=s.scare?0:clamp(s.fold||0,0,1),f1=ramp(fo,0,.6),f2=ramp(fo,.55,1);top.rotation.x=f1*3.06;if(fo>0){piv.position.y=-.12*f2;piv.scale.set(1,Math.max(.01,1-f2),1);piv.rotation.z=0}
   tn.rotation.y=st.an;piv.visible=sh.visible=fo<.995&&!(s.scare&&s.soft&&sc>.85);const edge=Math.abs(Math.sin(st.an))>.02||fo>.02;on(edge&&!full);if(fo>.02)strut.visible=false;
   // the card is as light or dark as the picture on it
   const u=mat.uniforms.tint.value,o=mat.opacity;card.color.setRGB(0,0,0);card.glow.setRGB(PC.r*u.x*.85,PC.g*u.y*.85,PC.b*u.z*.85);wood.color.setRGB(PC.r*u.x*.7,PC.g*u.y*.66,PC.b*u.z*.58);card.opacity=wood.opacity=o;
   tag.m.visible=!s.scare&&fo<.05&&!(rush&&st.tn>.55);
   for(const q of pan){q.h.visible=full&&sc>.34;if(!q.h.visible)continue;const k=ramp(sc,q.t,q.t+.20),cl=ramp(sc,1.15,1.75);q.h.rotation.y=-q.s*lerp(q.i?3.05:-3.05,lerp(.88,1.22,cl),k)}}};
 return m}
let SM=null;const SH=()=>SM||(SM=Object.assign(new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.32,depthWrite:false}),{userData:{soft:1}}));
// ================================================================ The Mirror: you, with left and right the wrong way round
function mirror(key){
 key=key||'coolguy15';const root=new THREE.Group(),bb=new THREE.Group(),piv=new THREE.Group();root.add(bb);bb.add(piv);charTex(key,'back');const tex=charTex(key,'front'),mat=crispMat(tex),pl=new THREE.Mesh(keep('nei.full',()=>new THREE.PlaneGeometry(2.1,2.1,2,8)),mat);pl.position.y=.88;pl.scale.x=-1;pl.layers.set(1);piv.add(pl);
 const cm=crispMat(paperTex()),ck=new THREE.Mesh(keep('mir.crack',()=>{const P=[],N=[],U=[],pt=[];for(let i=0;i<=11;i++)pt.push([(hash(i,3,1)-.5)*.16*(i%11?1:.3)+.05,.02+i*.158]);const q=(a,b,w0,w1)=>{P.push(a[0]-w0,a[1],.03,a[0]+w0,a[1],.03,b[0]+w1,b[1],.03,a[0]-w0,a[1],.03,b[0]+w1,b[1],.03,b[0]-w1,b[1],.03)};for(let i=0;i<11;i++)q(pt[i],pt[i+1],.004+.010*hash(i,1,1),.004+.010*hash(i+1,1,1));q(pt[4],[.30,.83],.007,.001);q(pt[7],[-.24,1.34],.007,.001);q(pt[8],[.26,1.50],.006,.001);for(let i=0;i<P.length/3;i++){N.push(0,0,1);U.push(.5,.5)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g}),cm);ck.layers.set(1);piv.add(ck);
 const tag=nameTag();tag.m.scale.x=-1;bb.add(tag.m);const sh=new THREE.Mesh(keep('nei.sh',()=>{const g=new THREE.CircleGeometry(.7,16);g.rotateX(-Math.PI/2);return g}),SH());sh.position.y=.05;root.add(sh);const st={w:0,p:0,sw:false},CC=new THREE.Color('#9FB8C8');
 return{root,h:2,light:null,mat,nmat:tag.m.material,bb:piv,setName:tag.set,update(dt,s){st.w+=dt;const sp=s.speed||0,sc=s.sc;bb.rotation.y=(s.face||0)-root.rotation.y;st.p+=sp*dt*1.5;gaitOf(piv,st.p,s.scare?0:sp,st.w);
   // a reflection cannot turn its back on you. This one can
   const full=s.scare&&!s.soft,k=full?ramp(sc,.55,.95):0,sw=k>.5;if(sw!==st.sw){st.sw=sw;mat.map=charTex(key,sw?'back':'front')}piv.rotation.y=k*Math.PI;const o=s.scare?(s.soft?1-ramp(sc,.35,1):1):mat.opacity;if(s.scare)mat.opacity=o;const u=mat.uniforms.tint.value,g=.35+.65*Math.min(1,u.x*1.6);cm.color.setRGB(CC.r*g,CC.g*g,CC.b*g);cm.opacity=o;ck.visible=!sw;ck.scale.x=s.st===1?1.8:1;tag.m.visible=!s.scare&&s.st!==1;sh.visible=!s.scare}}}

export {TAU,V,lerp,clamp,hash,vn,WET,BLACK,paint,at,tube,grid,mesh,tooth,hand,ik,bone,tone,look,glow,keep,part,halo,blob,P3,foot,sm,ramp,to};
// 0 to 10 are the ones the game hunts with, in the order of the lists in deadair.js. The Clinger is only asked for by name
export const KINDS=['harold','hummer','broadcast','neighbour','child','crawler','caller','mirror','passenger','usher','announcer','clinger'];
export function makeMonster(kind,o={}){const m=kind==='harold'?harold():kind==='hummer'?hummer():kind==='broadcast'?broadcast(o.tele):kind==='mirror'?mirror(o.key):MORE[kind]?MORE[kind](o):MORE3[kind]?MORE3[kind](o):MORE4[kind]?MORE4[kind](o):neighbour(o.key);m.kind=kind;return kind==='clinger'?m:stage(m,kind)}