// v95: the film set of the Season 4 intro: a beach town, the ocean, the rift, Captain Cal's ship, a hotel roof and the Kraken.
// Everything is built from simple shapes and merged, and thrown away when the film ends. The sea is at z < 0, the street runs along +z.
import * as THREE from 'three';
import {bakeGroup} from './bake.js';
import {charTex,crispMat} from './shared.js';
import {makeCarGroup,CAR_TYPES} from './cars.js';
const TAU=6.28318,clamp=(x,a,b)=>x<a?a:x>b?b:x;
const M=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o));
const GL=(c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:c},o));
const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),CY=(a,b,l,s=8)=>new THREE.CylinderGeometry(a,b,l,s),SP=(r,a=10,b=7)=>new THREE.SphereGeometry(r,a,b);
export const put=(g,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
const rng=s=>()=>{s=(s*16807)%2147483647;return(s&0xfffffff)/0x10000000};
const HASH=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;

// ---------------------------------------------------------------- sky
export const SKY={uT:{value:0},uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSunC:{value:new THREE.Color()},uSun:{value:new THREE.Vector3(-.25,.1,-1).normalize()},uFlash:{value:0},uStorm:{value:0}};
export function makeSky(){
 const m=new THREE.Mesh(new THREE.SphereGeometry(900,32,20),new THREE.ShaderMaterial({uniforms:SKY,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uT,uFlash,uStorm;uniform vec3 uTop,uMid,uHor,uSunC,uSun;varying vec3 d;${HASH}
 void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.22,h));c=mix(c,uTop,smoothstep(.18,.8,h));
  float s=max(dot(n,uSun),0.);c+=uSunC*(pow(s,6.)*.35+pow(s,60.)*.5);c=mix(c,uSunC*1.25+.12,smoothstep(.9962,.9968,s)*(1.-uStorm));
  vec2 q=n.xz/(h+.14);vec2 w=q*1.6+vec2(uT*.03,uT*.015)*(1.+uStorm*5.);w=floor(w*14.)/14.;float cl=n2(w)*.6+n2(w*2.3+4.)*.3+n2(w*5.)*.15;
  float k=smoothstep(mix(.62,.3,uStorm),mix(.72,.75,uStorm),cl)*smoothstep(.0,.12,h);
  vec3 cc=mix(uSunC*.75+uMid*.45,uTop*.8+uHor*.15,uStorm);cc+=uFlash*vec3(.75,.85,1.)*(.3+cl);c=mix(c,cc,k*.85);c+=uFlash*vec3(.14,.17,.24);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`}));m.renderOrder=-20;m.frustumCulled=false;return m}

// ---------------------------------------------------------------- the sea. Behind uFront (z) it stands at uY, ahead of it at uLow, so it can follow a wave into town.
export const SEA={uT:{value:0},uY:{value:-.9},uLow:{value:-9},uFront:{value:1e5},uAmp:{value:.35},uDeep:{value:new THREE.Color('#0a4a78')},uLight:{value:new THREE.Color('#2fb8c8')},uFar:{value:520},uFoam:{value:.5}};
export function makeSea(lo){
 const g=new THREE.PlaneGeometry(1000,1000,lo?110:200,lo?110:200);g.rotateX(-Math.PI/2);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:Object.assign({},SEA,{uHor:SKY.uHor,uMid:SKY.uMid,uSunC:SKY.uSunC,uSun:SKY.uSun,uFlash:SKY.uFlash}),side:THREE.DoubleSide,
 vertexShader:`uniform float uT,uY,uLow,uFront,uAmp;varying vec3 vW;varying float vH;
 float wv(vec2 p){return sin(p.x*.09+uT*1.1)*.5+sin(p.y*.13-uT*1.4+p.x*.04)*.7+sin((p.x+p.y)*.23+uT*2.1)*.28+sin(p.x*.41-p.y*.33+uT*2.9)*.14;}
 void main(){vec4 w=modelMatrix*vec4(position,1.);float r=1.-smoothstep(uFront-9.,uFront,w.z);float f=smoothstep(480.,200.,length(w.xz-cameraPosition.xz));vH=wv(w.xz);w.y=mix(uLow,uY,r)+vH*uAmp*r*(.25+.75*f);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float uT,uAmp,uFar,uFlash,uFoam;uniform vec3 uDeep,uLight,uHor,uMid,uSunC,uSun;varying vec3 vW;varying float vH;${HASH}
 void main(){vec3 v=normalize(cameraPosition-vW);vec2 p=vW.xz;float d=length(cameraPosition-vW);
  float e=.35;float a=n2(p*.55+vec2(uT*.9,uT*.5)),b=n2(p*.55+vec2(e,0.)+vec2(uT*.9,uT*.5)),c2=n2(p*.55+vec2(0.,e)+vec2(uT*.9,uT*.5));
  vec3 n=normalize(vec3((a-b)*.9+cos(p.x*.09+uT*1.1)*-.05,1.,(a-c2)*.9));if(cameraPosition.y<vW.y)n=-n;
  float fr=pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);
  vec3 c=mix(uDeep,uLight,clamp(.28+vH*.3+a*.25,0.,1.));c=mix(c,mix(uHor,uMid,clamp(r.y*2.,0.,1.)),fr*.75);
  float s=max(dot(r,uSun),0.);float g=step(.55,n2(floor(p*2.2)*.7+uT*1.8));c+=uSunC*(pow(s,40.)*1.1*g+pow(s,8.)*.18);
  vec2 q=floor(p*3.)/3.;float f=smoothstep(.66,.8,n2(q*.42+vec2(uT*.22,-uT*.3))*.62+n2(q*1.3-uT*.4)*.34+vH*.08*min(uAmp,1.8));c=mix(c,vec3(.93,.98,1.),f*uFoam*smoothstep(170.,30.,d));
  c+=uFlash*vec3(.3,.36,.45)*(.4+fr);c=mix(c,uHor,smoothstep(uFar*.3,uFar,d));gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`}));m.frustumCulled=false;return m}

// ---------------------------------------------------------------- the town
function palm(g,x,z,s,lean){
 const p=new THREE.Group(),tr=M('#8a6238'),lf=M('#3f9a3a',{side:THREE.DoubleSide}),l2=M('#5fbf45',{side:THREE.DoubleSide});let X=0,Y=0;
 for(let i=0;i<7;i++){const a=lean*i*.1;put(p,CY(.2-.015*i,.24-.015*i,1.15,7),tr,X,Y+.5,0,0,0,-a);X+=Math.sin(a);Y+=Math.cos(a)}
 for(let i=0;i<8;i++){const a=i/8*TAU,q=new THREE.Group();for(let k=0;k<4;k++){const b=put(q,B(1.02,.07,.62-.12*k),i%2?lf:l2,.5+k*.88,-.06*k*k+.2,0,0,0,-.12-.2*k)}q.position.set(X,Y,0);q.rotation.y=a;p.add(q)}
 for(let i=0;i<3;i++)put(p,SP(.2,7,5),tr,X+Math.cos(i*2.1)*.3,Y-.2,Math.sin(i*2.1)*.3);
 p.position.set(x,-.1,z);p.scale.setScalar(s);p.rotation.y=x*7;g.add(p)}
export function makeTown(){
 const g=new THREE.Group(),r=rng(77),road=M('#4a4f5c'),walk=M('#cfc4ad'),line=M('#f2d25a'),sand=M('#ecd08c'),grass=M('#6fb548'),wh=M('#fbf6ea'),glass=M('#7fc6e8',{emissive:'#16455a'}),lit=GL('#ffe7a0');
 put(g,B(360,2,240),grass,0,-1.06,116);put(g,B(14,.06,236),road,0,0,114);for(const s of[-1,1])put(g,B(3.4,.22,236),walk,s*8.7,.08,114);for(let z=4;z<230;z+=7)put(g,B(.3,.02,3),line,0,.045,z);
 const bs=new THREE.PlaneGeometry(360,46,60,14);bs.rotateX(-Math.PI/2);{const a=bs.attributes.position;for(let i=0;i<a.count;i++){const z=a.getZ(i);a.setY(i,-2.3*Math.pow(clamp((23-z)/46,0,1),1.2)+(Math.sin(a.getX(i)*.7)*Math.cos(z*.9))*.09)}bs.computeVertexNormals()}put(g,bs,sand,0,.02,-22);
 const cols=['#ff8a7a','#ffd36a','#7fd6c8','#8ab8ff','#f7a8d8','#fff0cf','#ffb26a','#a8e08a'],roofs=['#c2452f','#2f6fa8','#3f7a4a','#7a4a9a'];
 for(let i=0;i<11;i++)for(const s of[-1,1]){
  const z=12+i*19+(s>0?3:0),h=5+Math.floor(r()*3)*3.1,w=13+r()*2.5,d=11,x=s*(17.4),c=M(cols[(i*3+(s>0?5:0))%8]),f=x-s*d/2;
  put(g,B(d,h,w),c,x,h/2,z);put(g,B(d+.7,.5,w+.7),wh,x,h+.2,z);if(r()<.5)put(g,B(d*.7,1.6,w*.6),M(roofs[i%4]),x,h+1.1,z);else{put(g,CY(1.1,1.1,1.8,10),M('#b06a3a'),x,h+1.3,z+2);put(g,B(.1,2.6,.1),wh,x+2,h+1.6,z-3)}
  put(g,B(.16,2.5,2),M('#7a4a2a'),f-s*.05,1.25,z);for(const q of[-1,1])put(g,B(.16,1.9,3),glass,f-s*.05,1.7,z+q*3.6);
  const aw=M(['#ff5a4a','#2a9ad8','#ffb52a','#3fb86a'][(i+(s>0?1:0))%4]);for(let k=0;k<8;k++)put(g,B(1.9,.12,w/8.4),k%2?wh:aw,f-s*.9,3.15,z-w*.42+k*w/8.4+.4,0,0,s*.28);
  for(let y=5.2;y<h-1;y+=3.1)for(let k=-1;k<=1;k++){put(g,B(.14,1.6,1.7),r()<.3?lit:glass,f-s*.05,y,z+k*4);put(g,B(.4,.14,2.1),wh,f-s*.15,y-.92,z+k*4)}
  if(i%2===0){put(g,CY(.09,.12,5.6,6),M('#3a4250'),s*7.6,2.8,z+9);put(g,B(1.7,.14,.3),M('#3a4250'),s*6.9,5.6,z+9);put(g,SP(.24,7,5),lit,s*6.2,5.45,z+9)}else palm(g,s*8.7,z+9,.8,s*-.8)}
 for(const[x,z,k]of[[-13,-8,.9],[12,-10,-1.1],[-24,-14,1.2],[25,-7,-.8],[-38,-6,1],[40,-12,-1]])palm(g,x,z,1.05,k);
 for(let i=0;i<9;i++){const x=-34+i*8.6+(i>3?6:0),z=-16-(i%3)*4,y=-.75-(i%3)*.25,c=M(cols[i%8]);put(g,CY(.05,.05,2.8,5),wh,x,y+1.4,z);for(let k=0;k<8;k++){const q=put(g,new THREE.ConeGeometry(1.9,.8,2,1,true,k/8*TAU,TAU/8),k%2?M('#ffffff',{side:THREE.DoubleSide}):M(cols[i%8],{side:THREE.DoubleSide}),x,y+2.7,z)}put(g,B(1,.16,2.5),c,x+1.7,y+.25,z+.4,-.05,.3,0)}
 {const s=new THREE.Group();for(const q of[-1,1])put(s,CY(.22,.26,7.2,8),M('#8a5a30'),q*8.4,3.6,0);put(s,B(18,2.3,.4),M('#2a7ab0'),0,6.6,0);put(s,B(18.5,.24,.5),wh,0,7.85,0);put(s,B(18.5,.24,.5),wh,0,5.4,0);s.position.set(0,0,-1.5);g.add(s);
  const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.fillStyle='#2a7ab0';x.fillRect(0,0,1024,128);x.font='900 92px Arial Black,Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#0c3a5a';x.fillText('SUNNY SANDS',516,72);x.fillStyle='#ffe27a';x.fillText('SUNNY SANDS',512,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  for(const q of[-1,1]){const m=put(g,new THREE.PlaneGeometry(17.6,2.15),new THREE.MeshLambertMaterial({map:t}),0,6.6,-1.5+q*.22,0,q<0?Math.PI:0);m.castShadow=false}}
 bakeGroup(g,{flatShading:true});return g}
export function makeCar(i){const g=new THREE.Group(),c=makeCarGroup(i*7+3,CAR_TYPES.filter(t=>!t.boat)[i%6]);g.add(c.g||c.group||c);return g}

// ---------------------------------------------------------------- the rift: a jagged tear in the air
export function makeRift(){
 const u={uT:{value:0},uOpen:{value:.1},uK:{value:1}};
 const m=new THREE.Mesh(new THREE.PlaneGeometry(64,46),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uT,uOpen,uK;varying vec2 v;${HASH}
 float jag(float y,float s){return (n2(vec2(y*2.5+s,s))-.5)*.34+(h2(vec2(floor(y*11.+s*3.),s))-.5)*.085;}
 void main(){vec2 p=v;float mid=jag(p.y,3.);float w=uOpen*.42*pow(max(0.,1.-p.y*p.y),.8)*(.75+.5*n2(vec2(p.y*5.,uT*.7)));float d=abs(p.x-mid)-w;
  float e=exp(-max(d,0.)*mix(26.,9.,uOpen))*(.85+.15*sin(uT*23.));float core=smoothstep(.012,-.012,d);
  vec3 g=mix(vec3(.45,.95,1.),vec3(.78,.45,1.),smoothstep(0.,.25,d));
  float sw=n2(p*7.+vec2(uT*.6,uT*1.6))*.6+n2(p*17.-uT*1.4)*.4;vec3 inside=mix(vec3(.0,.07,.2),vec3(.08,.55,.75),pow(sw,1.6));inside+=vec3(.8,1.,1.)*smoothstep(.72,.8,sw)*.6;
  float br=0.;for(int i=0;i<6;i++){float f=float(i);float y0=-.7+f*.28;float s=mod(f,2.)*2.-1.;float x=(p.x-mid)*s-w;float yy=y0+x*(.35+.2*sin(f*4.))+jag(x*2.,f+9.)*.5;br+=exp(-abs(p.y-yy)*70.)*step(0.,x)*smoothstep(.55*uOpen+.08,0.,x);}
  vec3 c=mix(g*(e*1.5+br*1.2),inside+g*exp(d*18.)*1.4,core);float a=max(core,clamp(e*.95+br,0.,1.))*smoothstep(1.,.8,length(p));gl_FragColor=vec4(c,a*uK);
  #include <colorspace_fragment>
 }`}));m.userData.u=u;return m}
// a sheet of falling water
export function makeFall(w,h){const u={uT:{value:0},uK:{value:0}};const g=new THREE.CylinderGeometry(w*.5,w*.9,h,14,18,true);g.translate(0,-h/2,0);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,side:THREE.DoubleSide,vertexShader:`uniform float uT,uK;varying vec2 v;void main(){v=uv;vec3 p=position;p.xz*=1.+.12*sin(p.y*.6+uT*9.);p.y*=clamp(uK*1.15,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform float uT,uK;varying vec2 v;${HASH}void main(){float s=n2(vec2(v.x*26.,v.y*5.+uT*6.))*.6+n2(vec2(v.x*60.,v.y*13.+uT*11.))*.4;s=floor(s*6.)/6.;vec3 c=mix(vec3(.05,.42,.66),vec3(.9,.98,1.),smoothstep(.35,.75,s)+(1.-v.y)*.25);gl_FragColor=vec4(c,(.72+.28*s)*smoothstep(0.,.05,uK));
 #include <colorspace_fragment>
 }`}));m.userData.u=u;return m}

// ---------------------------------------------------------------- Captain Cal's ship. Bow points to +z.
export function makeShip(){
 const g=new THREE.Group(),wd=M('#7a4a26'),dk=M('#54301a'),gd=M('#f0b83a',{emissive:'#4a3000'}),dck=M('#b98a52');
 const L=15,N=12,sec=[];for(let i=0;i<=N;i++){const t=i/N*2-1,z=t*L,w=3.9*Math.pow(1-Math.pow(Math.max(0,t),2.6),.6)*(t<0?1-.18*t*t:1)+.05,top=3.1+(t>0?1.7*t*t:2.3*t*t),kz=t>0?-1.6*t*t:0;sec.push([[w,top,z],[w*.98,1.2,z+kz*.4],[w*.66,-1.2,z+kz],[0.02,-2.6,z+kz*1.6]])}
 const pos=[],tri=(a,b,c)=>pos.push(...a,...b,...c),mir=p=>[-p[0],p[1],p[2]];
 for(let i=0;i<N;i++)for(let k=0;k<3;k++){const a=sec[i][k],b=sec[i+1][k],c=sec[i][k+1],d=sec[i+1][k+1];tri(a,c,b);tri(b,c,d);tri(mir(a),mir(b),mir(c));tri(mir(b),mir(d),mir(c))}
 const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));bg.computeVertexNormals();put(g,bg,M('#7a4a26',{side:THREE.DoubleSide}));
 for(let i=0;i<N;i++)for(const s of[-1,1]){const a=sec[i],b=sec[i+1];for(const[k,o,c,q]of[[0,.12,gd,.22],[1,.06,dk,.3]]){const A=a[k],Bb=b[k],dx=Bb[0]-A[0],dy=Bb[1]-A[1],dz=Bb[2]-A[2],l=Math.hypot(dx,dy,dz),m=put(g,B(.2,q,l+.12),c,s*(A[0]+Bb[0])/2+s*o,(A[1]+Bb[1])/2,(A[2]+Bb[2])/2);m.lookAt(new THREE.Vector3(s*Bb[0]+s*o,Bb[1],Bb[2]));}
  const w=(a[0][0]+b[0][0])/2;if(s>0)put(g,B(w*1.95,.12,(b[0][2]-a[0][2])+.04),dck,0,2.35+(i<3?1.5:0),(a[0][2]+b[0][2])/2)}
 put(g,B(6.4,1.7,.3),dk,0,3.1,-7.4);put(g,B(5.6,2.6,.5),wd,0,2.4,-14.9);for(const x of[-1.7,0,1.7])put(g,B(1,1.1,.2),GL('#ffd87a'),x,2.9,-15.2);
 for(const s of[-1,1])for(let k=0;k<4;k++){const z=-6+k*3.4;put(g,B(.15,.8,.9),dk,s*3.92,1.65,z);put(g,CY(.2,.26,1.2,8),M('#22262e'),s*4.3,1.65,z,0,0,Math.PI/2)}
 put(g,CY(.12,.24,7,7),dk,0,5.6,17.4,1.15,0,0);put(g,SP(.55,9,7),gd,0,3.9,15.4);put(g,new THREE.ConeGeometry(.35,1.5,6),gd,0,4.1,16.3,1.5,0,0);
 const sails=new THREE.Group(),sm=M('#f3ead2',{side:THREE.DoubleSide,emissive:'#2a2418'}),fl=()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#14141c';x.fillRect(0,0,128,128);x.strokeStyle='#fff';x.lineWidth=11;x.lineCap='round';for(const s of[-1,1]){x.beginPath();x.moveTo(64-s*42,104);x.lineTo(64+s*42,70);x.stroke()}x.fillStyle='#fff';x.beginPath();x.arc(64,52,30,0,TAU);x.fill();x.fillRect(48,70,32,20);x.fillStyle='#14141c';for(const s of[-1,1]){x.beginPath();x.arc(64+s*12,52,8,0,TAU);x.fill()}for(let i=0;i<3;i++)x.fillRect(54+i*9,80,3,10);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
 for(const[z,h,w]of[[5.5,13.5,8.6],[-3.6,16,10],[-11,11.5,7]]){put(g,CY(.2,.36,h,8),dk,0,2.4+h/2,z);
  for(let k=0;k<2;k++){const sw=w*(1-.25*k),sh=h*.36,y=2.4+h*(.36+.4*k);put(g,CY(.11,.11,sw+1,6),dk,0,y+sh/2,z,0,0,Math.PI/2);const pg=new THREE.PlaneGeometry(sw,sh,8,6);const a=pg.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i)/sw*2,v=a.getY(i)/sh*2;a.setZ(i,(1-u*u)*(1-v*v*.7)*1.9)}pg.computeVertexNormals();const s=put(sails,pg,k===0&&z===-3.6?M('#ffffff',{map:fl(),side:THREE.DoubleSide,emissive:'#181818'}):sm,0,y,z+.25);s.userData.sail=1}}
 put(sails,new THREE.PlaneGeometry(2.6,1.5),M('#e0322a',{side:THREE.DoubleSide,emissive:'#400a06'}),1.3,19,-3.6);
 bakeGroup(g,{flatShading:true});g.add(sails);g.userData.sails=sails;return g}

// ---------------------------------------------------------------- the flooded hotel roof where the fight happens (top at y=0)
export function makeRoof(){const g=new THREE.Group(),w=M('#ffb87a'),t=M('#e9dfcb'),gl=M('#7fc6e8',{emissive:'#16455a'});
 put(g,B(26,14,20),w,0,-7.02,0);put(g,B(26.8,.3,20.8),t,0,-.12,0);for(const s of[-1,1]){put(g,B(26.8,.9,.5),t,0,.45,s*10.2);put(g,B(.5,.9,20.8),t,s*13.2,.45,0)}
 for(let i=0;i<6;i++)for(const s of[-1,1])for(const y of[-3,-6.4])put(g,B(2.4,1.9,.2),gl,-10.4+i*4.2,y,s*10.05);
 put(g,B(5,3,4),M('#f7e2c0'),-8.5,1.5,-6);put(g,B(1.4,2.2,.2),M('#7a4a2a'),-8.5,1.1,-3.95);put(g,CY(1.5,1.5,2.6,12),M('#b06a3a'),9,2.4,-6.6);for(const[x,z]of[[8,-7.6],[10,-7.6],[8,-5.6],[10,-5.6]])put(g,B(.2,1.3,.2),M('#4a4a50'),x,.6,z);put(g,B(2.2,1.2,1.6),M('#aab2bc'),9.5,.6,5.5);put(g,CY(.05,.05,6,5),M('#dddddd'),-11.5,3,7);
 for(const[x,h,z,c]of[[-34,9,-30,'#8ab8ff'],[-52,5,-6,'#ff8a7a'],[38,7,-38,'#7fd6c8'],[4,4,-58,'#ffd36a'],[-20,12,-74,'#f7a8d8'],[60,11,-66,'#fff0cf']]){put(g,B(13,24,12),M(c),x,h-16,z);put(g,B(13.8,.6,12.8),t,x,h-3.9,z);for(let k=-1;k<=1;k++)for(const y of[-6,-9])put(g,B(1.8,1.6,.2),gl,x+k*4,h+y,z+6.05)}
 bakeGroup(g,{flatShading:true});return g}

// ---------------------------------------------------------------- the Kraken: a head with one huge eye, and tentacles made of instanced rings
export function makeKraken(){
 const g=new THREE.Group(),skin=M('#6a2a8a',{emissive:'#1c0630'}),head=new THREE.Group();g.add(head);
 const hg=SP(12,26,18);{const a=hg.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+.05*Math.sin(x*1.3)*Math.sin(y*1.1)*Math.sin(z*1.2);a.setXYZ(i,x*k*(y>0?1-.012*y:1),y*(y>0?1.45:.9)*k,z*k*.92)}hg.computeVertexNormals()}put(head,hg,skin);
 const r=rng(9);for(let i=0;i<26;i++){const a=r()*2.6-1.3,b=r()*1.1,q=11.4;put(head,SP(.5+r()*.8,7,5),M(i%3?'#8a3fb0':'#b85ad8'),Math.sin(a)*Math.cos(b)*q,Math.sin(b)*q*1.35+2,Math.cos(a)*Math.cos(b)*q*.92)}
 const eye=new THREE.Group();const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#fff6d8';x.fillRect(0,0,256,256);const gr=x.createRadialGradient(128,128,10,128,128,92);gr.addColorStop(0,'#fff27a');gr.addColorStop(.5,'#ffb01e');gr.addColorStop(1,'#d8480a');x.fillStyle=gr;x.beginPath();x.arc(128,128,92,0,TAU);x.fill();x.strokeStyle='#5a1400';x.lineWidth=7;x.stroke();for(let i=0;i<40;i++){const a=i/40*TAU;x.strokeStyle='rgba(120,30,0,.45)';x.lineWidth=3;x.beginPath();x.moveTo(128+Math.cos(a)*40,128+Math.sin(a)*40);x.lineTo(128+Math.cos(a)*88,128+Math.sin(a)*88);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const disc=new THREE.Mesh(new THREE.CircleGeometry(4,40),new THREE.MeshBasicMaterial({map:t}));eye.add(disc);const pup=new THREE.Mesh(new THREE.CircleGeometry(1,24),GL('#08030c'));pup.scale.set(.75,2.3,1);pup.position.z=.05;eye.add(pup);const gl=new THREE.Mesh(new THREE.CircleGeometry(.5,14),GL('#ffffff'));gl.position.set(-1.2,1.5,.1);eye.add(gl);
 const rim=put(eye,new THREE.TorusGeometry(4.1,.6,8,36),M('#3a1050'));const lids=[];for(const s of[1,-1]){const l=new THREE.Mesh(new THREE.CircleGeometry(4.35,30,s>0?0:Math.PI,Math.PI),M('#7a34a0',{emissive:'#200838',side:THREE.DoubleSide}));l.position.z=.35;eye.add(l);lids.push(l)}
 eye.position.set(0,3.2,11.2);eye.scale.setScalar(1.12);head.add(eye);
 const NT=8,NS=52,arm=new THREE.InstancedMesh(SP(1,10,7),skin,NT*NS),suc=new THREE.InstancedMesh(SP(1,7,5),M('#ffb0e0',{emissive:'#4a1a3a'}),NT*NS);arm.castShadow=true;arm.frustumCulled=suc.frustumCulled=false;g.add(arm,suc);
 const d=new THREE.Object3D(),P=new THREE.Vector3(),Q=new THREE.Vector3();
 // bases: [[x,z,height,curlTowards x,z,size]...]; k 0..1 = how far they have risen
 const pose=(bases,k,time,strike=0)=>{for(let i=0;i<NT;i++){const b=bases[i%bases.length],on=i<bases.length;for(let j=0;j<NS;j++){const n=i*NS+j,v=j/(NS-1);if(!on||k<=0){d.position.set(0,-900,0);d.scale.setScalar(.001);d.updateMatrix();arm.setMatrixAt(n,d.matrix);suc.setMatrixAt(n,d.matrix);continue}
    const h=b[2]*k,cu=v*v*(1+.25*Math.sin(time*1.6+i*1.7))+strike*v*v*v*.9,sw=Math.sin(time*2.1+i*2.3-v*3.4)*v*b[2]*.13,dx=b[3]-b[0],dz=b[4]-b[1],l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,rc=Math.min(l,b[2]*.62);
    P.set(b[0]+ux*rc*cu*k-uz*sw,-5+h*(1.32*Math.sin(Math.min(2.35,v*1.95+strike*v*.55)))+0,b[1]+uz*rc*cu*k+ux*sw);const s=b[5]*(1.32-v*1.12);d.position.copy(P);d.rotation.set(0,Math.atan2(ux,uz),0);d.scale.set(s,s*1.25,s);d.updateMatrix();arm.setMatrixAt(n,d.matrix);
    d.position.set(P.x+ux*s*.8,P.y-.1*s,P.z+uz*s*.8);d.scale.setScalar(j%3?.001:s*.42);d.updateMatrix();suc.setMatrixAt(n,d.matrix)}}arm.instanceMatrix.needsUpdate=suc.instanceMatrix.needsUpdate=true};
 const lid=o=>{for(let i=0;i<2;i++){lids[i].visible=o<.985;const e=1-o;lids[i].geometry.dispose();lids[i].geometry=lidGeo(i?-1:1,e)}pup.scale.x=.35+.5*(1-Math.min(1,o))+.2};
 return{g,head,eye,pup,pose,lid}}
// one eyelid: the part of the circle above (or below) a line that slides as the eye opens
function lidGeo(s,e){const R=4.35,y=R*(1-e),a=Math.asin(clamp(y/R,-1,1)),p=[];const sh=new THREE.Shape();for(let i=0;i<=20;i++){const q=a+(Math.PI-2*a)*i/20;p.push([Math.cos(q)*R,Math.sin(q)*R*s])}sh.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)sh.lineTo(p[i][0],p[i][1]);return new THREE.ShapeGeometry(sh)}

// ---------------------------------------------------------------- an actor: one of the game's sprites on a spring
export class Actor{
 constructor(scene,key,size=1){
  this.key=key;this.g=new THREE.Group();this.p=new THREE.Group();this.g.add(this.p);this.m=crispMat(charTex(key,'front'));this.tex={};for(const v of['front','side','back'])this.tex[v]=charTex(key,v);
  const geo=new THREE.PlaneGeometry(2.1,2.1,2,8);geo.translate(0,.88,0);this.q=new THREE.Mesh(geo,this.m);this.p.add(this.q);this.g.scale.setScalar(size);this.size=size;
  this.sh=new THREE.Mesh(new THREE.CircleGeometry(.75,18),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));this.sh.rotation.x=-Math.PI/2;this.sh.position.y=.06;scene.add(this.g);scene.add(this.sh);this.s=1;this.v=0;this.rest=1;this.off();}
 off(){this.on=false;this.g.visible=this.sh.visible=false;this.rz=0;this.sx=this.sy=1;this.py=0;this.flip=1;this.s=1;this.v=0;this.rest=1;this.bend=0;this.ground=null;this.view('front')}
 // out of the scene for good (the picture is shared and stays)
 free(){this.g.removeFromParent();this.sh.removeFromParent();this.m.dispose();this.q.geometry.dispose();this.sh.geometry.dispose();this.sh.material.dispose()}
 at(x,y,z){this.on=true;this.g.visible=true;this.g.position.set(x,y,z);return this}
 view(v,f){if(this.vw!==v){this.vw=v;this.m.map=this.tex[v]}if(f)this.flip=f;return this}
 kick(v){this.v+=v}                 // squash (+) or stretch (-) impulse
 step(dt,cam,lit){if(!this.on)return;const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;for(let i=0;i<n;i++){this.v+=(-240*(this.s-this.rest)-13*this.v)*h;this.s+=this.v*h}this.s=clamp(this.s,.12,1.9);
  const P=this.g.position;this.g.rotation.y=Math.atan2(cam.position.x-P.x,cam.position.z-P.z);const sy=this.s*this.sy,sx=this.sx/Math.sqrt(Math.max(.1,this.s));this.p.scale.set(sx*this.flip,sy,1);this.p.rotation.z=this.rz;this.p.position.y=this.py;this.m.jelly(this.bend,clamp((1-this.s)*.6,-.3,.5));this.m.color.setRGB(...lit);
  const gy=this.ground;this.sh.visible=gy!==null;if(gy!==null){this.sh.position.set(P.x,gy+.05,P.z);const k=clamp(1-(P.y+this.py-gy)*.12,.2,1);this.sh.scale.setScalar(k*this.size);this.sh.material.opacity=.38*k}}
 run(t,rate=1,amp=1){const a=t*11*rate,b=Math.abs(Math.sin(a));this.py=b*.42*amp;this.sy=.86+.24*b;this.sx=1.12-.17*b;this.rz=Math.sin(a)*.1-.08*this.flip}
 idle(t){this.sy=1+.025*Math.sin(t*2.6);this.sx=1-.02*Math.sin(t*2.6);this.py=0;this.rz=0}}
