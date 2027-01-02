// The effects the lobby scenes share: light beams, drifting dots, paper confetti, light bulbs, low mist and soft glows.
// Each one is a single draw call, and the graphics card moves it: nothing is made or uploaded per frame (beams upload their end points).
// KT is the clock of all of them. LOW(S) is true on the Low setting: callers then ask for fewer pieces.
import * as THREE from 'three';
const R=Math.random;
export const KT={value:0};
export const LOW=S=>(S.game.app.settings||{}).quality==='Low';
// pow() of a number a hair below 0 is not a number, and bloom spreads one such pixel over the whole picture. So: max(0.,..) in every pow(), and this on top
const END='\ngl_FragColor=clamp(gl_FragColor,0.,16.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const NOISE=`float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
export const shader=(u,v,f,o)=>new THREE.ShaderMaterial(Object.assign({uniforms:Object.assign({uT:KT},u),vertexShader:v,fragmentShader:f.replace('#END',END),transparent:true,depthWrite:false,fog:false},o));
const ADD={blending:THREE.AdditiveBlending},V3=c=>new THREE.Color(c);
const attr=(g,n,a,s,inst)=>{const q=inst?new THREE.InstancedBufferAttribute(a,s):new THREE.BufferAttribute(a,s);g.setAttribute(n,q);return q};
// dots are measured in metres, whatever the size of the picture
const dots=(g,m)=>{const p=new THREE.Points(g,m);p.frustumCulled=false;p.onBeforeRender=r=>{const t=r.getRenderTarget();m.uniforms.uH.value=(t?t.height:r.domElement.height)*.5;m.uniformsNeedUpdate=true};return p};

// ---- n light beams from a to b. set(i,a,b,colour,width at a,width at b); call done() after the last one
export function beams(n,k=1){
 const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,1,1,8).translate(0,.5,0);g.index=q.index;g.setAttribute('position',q.attributes.position);g.instanceCount=n;
 const A=attr(g,'iA',new Float32Array(n*3),3,1),E=attr(g,'iB',new Float32Array(n*3),3,1),C=attr(g,'iC',new Float32Array(n*3),3,1),W=attr(g,'iW',new Float32Array(n*2),2,1);for(const x of[A,E,C,W])x.setUsage(THREE.DynamicDrawUsage);
 const u={uK:{value:k}},m=new THREE.Mesh(g,shader(u,`attribute vec3 iA,iB,iC;attribute vec2 iW;varying vec2 v;varying vec3 vC,vP;void main(){vec3 a=(modelMatrix*vec4(iA,1.)).xyz,b=(modelMatrix*vec4(iB,1.)).xyz,p=mix(a,b,position.y);p+=normalize(cross(b-a,cameraPosition-p))*position.x*mix(iW.x,iW.y,position.y);v=position.xy;vC=iC;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `uniform float uT,uK;varying vec2 v;varying vec3 vC,vP;${NOISE}void main(){float e=max(0.,exp(-v.x*v.x*4.5)-.011),h=max(0.,1.-v.y),l=pow(h,1.25)+.10*h,d=.72+.56*n2(vP.xy*.7+vec2(uT*.16,-uT*.09)+vP.z*.5);gl_FragColor=vec4(vC*e*l*d*uK,1.);#END}`,ADD));
 m.frustumCulled=false;m.renderOrder=6;
 m.userData={u,set(i,a,b,c,w0,w1){A.array.set(a,i*3);E.array.set(b,i*3);C.array[i*3]=c.r;C.array[i*3+1]=c.g;C.array[i*3+2]=c.b;W.array[i*2]=w0;W.array[i*2+1]=w1},done(){A.needsUpdate=E.needsUpdate=C.needsUpdate=W.needsUpdate=true}};return m}

// ---- dots that drift through a box and come back in on the other side. vel in metres a second; wob: how far they stray; c, c2: two colours; tw: how much they twinkle
export function motes(n,{at=[0,3,0],box=[20,8,20],vel=[0,.4,0],wob=.5,size=.12,c='#ffffff',c2=c,a=1,tw=.5,add=1}={}){
 const g=new THREE.BufferGeometry(),p=new Float32Array(n*3),r=new Float32Array(n*4);for(let i=0;i<n*3;i++)p[i]=R();for(let i=0;i<n*4;i++)r[i]=R();attr(g,'position',p,3);attr(g,'aR',r,4);
 const u={uH:{value:300},uO:{value:new THREE.Vector3(...at)},uB:{value:new THREE.Vector3(...box)},uV:{value:new THREE.Vector3(...vel)},uS:{value:new THREE.Vector4(size,wob,tw,a)},uC:{value:V3(c)},uD:{value:V3(c2)}};
 const m=dots(g,shader(u,`uniform float uT,uH;uniform vec3 uO,uB,uV,uC,uD;uniform vec4 uS;attribute vec4 aR;varying vec4 vC;void main(){vec3 q=fract(position+uV*uT*(.6+.8*aR.x)/uB),p=(q-.5)*uB+uO;p+=uS.y*vec3(sin(uT*(.5+aR.y)+aR.z*6.3),sin(uT*(.4+aR.z)+aR.w*6.3)*.5,cos(uT*(.45+aR.w)+aR.y*6.3));
  vec3 e=smoothstep(vec3(0.),vec3(.16),q)*smoothstep(vec3(1.),vec3(.84),q);vec4 w=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*w;gl_PointSize=min(90.,uS.x*(.4+aR.w*1.2)*uH*projectionMatrix[1][1]/max(.4,-w.z));vC=vec4(mix(uC,uD,step(.5,aR.y)),uS.w*e.x*e.y*e.z*smoothstep(.6,2.4,-w.z)*(1.-uS.z+uS.z*(.5+.5*sin(uT*(1.+2.5*aR.x)+aR.z*40.))));}`,
  `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float k=exp(-d*d*5.)*smoothstep(1.,.7,d);gl_FragColor=vec4(vC.rgb*(1.+k*.6),vC.a*k);#END}`,add?ADD:null));m.renderOrder=7;m.userData.u=u;return m}

// ---- light bulbs that stay where they are. L: [x,y,z,colour,group,phase]. Group uOn burns at full strength; the light runs along the phase
export function bulbs(L,size=.34){
 const n=L.length,g=new THREE.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n*2),q=new THREE.Color();L.forEach((b,i)=>{p.set(b.slice(0,3),i*3);q.set(b[3]);c.set([q.r,q.g,q.b],i*3);s[i*2]=b[4]||0;s[i*2+1]=b[5]||0});attr(g,'position',p,3);attr(g,'aC',c,3);attr(g,'aG',s,2);
 const u={uH:{value:300},uOn:{value:-1},uS:{value:size},uK:{value:1}},m=dots(g,shader(u,`uniform float uT,uH,uOn,uS;attribute vec3 aC;attribute vec2 aG;varying vec3 vC;void main(){vec4 w=modelViewMatrix*vec4(position,1.);float on=1.-step(.5,abs(aG.x-uOn));float k=mix(.34,1.15,on)*(.62+.38*sin(aG.y-uT*4.2));vC=aC*k;gl_Position=projectionMatrix*w;gl_PointSize=uS*(1.+.35*on)*uH*projectionMatrix[1][1]/max(.4,-w.z);}`,
  `uniform float uK;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4((vC+.35*step(d,.3)*dot(vC,vec3(.33)))*(smoothstep(.36,.2,d)*1.2+exp(-d*4.2)*.55*smoothstep(1.,.6,d))*uK,1.);#END}`,ADD));m.renderOrder=6;m.userData.u=u;return m}

// ---- paper that tumbles down
export function confetti(n,{at=[0,5,0],box=[24,9,18],v=.9,size=.13,cols=['#ffd23d','#ff4a6a','#3ad8ff','#ffffff','#9a6aff'],k=.9}={}){
 const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,.62);g.index=q.index;g.setAttribute('position',q.attributes.position);g.instanceCount=n;const p=new Float32Array(n*3),r=new Float32Array(n*4),c=new Float32Array(n*3),t=new THREE.Color();
 for(let i=0;i<n;i++){p.set([R(),R(),R()],i*3);r.set([R(),R(),R(),R()],i*4);t.set(cols[i%cols.length]);c.set([t.r,t.g,t.b],i*3)}attr(g,'iP',p,3,1);attr(g,'iR',r,4,1);attr(g,'iC',c,3,1);
 const u={uO:{value:new THREE.Vector3(...at)},uB:{value:new THREE.Vector3(...box)},uS:{value:new THREE.Vector3(v,size,k)}},m=new THREE.Mesh(g,shader(u,`uniform float uT;uniform vec3 uO,uB,uS;attribute vec3 iP,iC;attribute vec4 iR;varying vec3 vC;void main(){vec3 q=iP;q.y=fract(q.y-uT*uS.x*(.6+.8*iR.x)/uB.y);vec3 p=(q-.5)*uB+uO;p.x+=sin(uT*(.7+iR.y)+iR.z*6.3)*.5;p.z+=cos(uT*(.6+iR.w)+iR.y*6.3)*.4;
  float a=uT*(1.2+2.4*iR.y)+iR.z*6.3,b=iR.w*6.3+uT*.6;vec3 v=position*uS.y*(.7+iR.w*.7)*smoothstep(0.,.1,q.y)*smoothstep(1.,.9,q.y);v=vec3(v.x,v.y*cos(a),v.y*sin(a));v=vec3(v.x*cos(b)-v.z*sin(b),v.y,v.x*sin(b)+v.z*cos(b));vC=iC*uS.z*(.55+.45*abs(cos(a)));v*=smoothstep(2.2,5.,-(modelViewMatrix*vec4(p,1.)).z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+v,1.);}`,
  `varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);#END}`,{transparent:false,depthWrite:true,side:THREE.DoubleSide}));m.frustumCulled=false;m.userData.u=u;return m}

// ---- a bank of low mist, upright and w by h metres. It fades out on every side
export function mist(w,h,c,a=.5,add=0){const u={uC:{value:V3(c)},uA:{value:a}},m=new THREE.Mesh(new THREE.PlaneGeometry(w,h).translate(0,h/2,0),shader(u,'varying vec2 v;varying vec2 q;void main(){v=uv;q=(modelMatrix*vec4(position,1.)).xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 `uniform float uT,uA;uniform vec3 uC;varying vec2 v,q;${NOISE}void main(){float n=n2(q*vec2(.22,.5)+vec2(uT*.13,-uT*.05))*.6+n2(q*vec2(.55,1.1)-vec2(uT*.2,uT*.07))*.4;float k=smoothstep(.2,.85,n)*pow(max(0.,1.-v.y),1.4)*smoothstep(0.,.12,v.y)*smoothstep(0.,.18,v.x)*smoothstep(1.,.82,v.x);gl_FragColor=vec4(uC${add?'*k*uA,1.':',k*uA'});#END}`,add?ADD:null));m.renderOrder=5;m.userData.u=u;return m}

// ---- a soft round glow that always faces you
let GT=null;
export function glow(c,s,a=1){if(!GT){const q=document.createElement('canvas');q.width=q.height=64;const x=q.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.22,'rgba(255,255,255,.55)');g.addColorStop(.55,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);GT=new THREE.CanvasTexture(q)}
 const m=new THREE.Sprite(new THREE.SpriteMaterial({map:GT,color:c,opacity:a,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));m.scale.set(s,s,1);m.renderOrder=6;return m}
// ---- a standing column of light, brightest at the foot. r0 r1: how wide below and above
export function column(c,r0,r1,h,a=.5,lines=0){const u={uC:{value:V3(c)},uA:{value:a}},m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,h,28,1,true).translate(0,h/2,0),shader(u,'varying vec2 v;varying float f;void main(){v=uv;vec3 n=normalize(normalMatrix*normal),e=normalize((modelViewMatrix*vec4(position,1.)).xyz);f=abs(dot(n,e));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 `uniform float uT,uA;uniform vec3 uC;varying vec2 v;varying float f;void main(){float k=pow(max(0.,1.-v.y),1.5)*pow(max(0.,f),1.6)${lines?'*(.72+.28*sin(v.y*90.-uT*3.))':''}*(.88+.12*sin(v.x*44.+uT*.9));gl_FragColor=vec4(uC*k*uA,1.);#END}`,Object.assign({side:THREE.DoubleSide,forceSinglePass:true},ADD)));m.renderOrder=6;m.userData.u=u;return m}
