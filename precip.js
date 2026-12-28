// v102: everything that falls or flies. All of it is moved on the GPU in boxes that follow the camera.
//  makePrecip  streaks (rain, dust) or tumbling flakes (leaves). With a cover map they stop at the first roof or the ground.
//  makeSheets  wide faint curtains of rain further away, so heavy rain has depth
//  makeSplash  little crowns and rings exactly where drops land, on roofs, roads and water
import * as THREE from 'three';
import {WX} from './wetness.js';
const COV='uniform sampler2D tCov;uniform vec4 uCc;uniform float uUseC;float cov(vec2 p){vec2 r=abs(p-uCc.xy);return uUseC<.5||max(r.x,r.y)>uCc.z?-999.:texture2D(tCov,p/uCc.w).r;}\n';
const VS=COV+`attribute vec4 aSeed;attribute vec2 aCorner;
uniform vec3 uCam,uBox,uOff,uVel;uniform float uLen,uWidth,uAmt,uAlpha,uYOff,uTime,uFlake;
varying float vA;varying vec2 vS;varying float vR;
void main(){
 vec3 ctr=uCam+vec3(0.,uYOff,0.);
 vec3 rel=mod(aSeed.xyz*uBox+uOff*(.82+.36*fract(aSeed.w*7.3))-ctr+uBox*.5,uBox)-uBox*.5;
 vec3 head=ctr+rel;vec3 dir=normalize(uVel);float kl=.55+.9*fract(aSeed.w*13.7);
 vec3 p,side;
 if(uFlake>.5){float a=uTime*(3.+5.*aSeed.w)+aSeed.x*40.;vec3 u=vec3(cos(a),sin(a*.7),sin(a)),v=normalize(cross(u,vec3(.3,1.,.2)));head.y+=sin(uTime*2.+aSeed.z*30.)*.5;p=head+(u*aCorner.x*uWidth+v*(aCorner.y-.5)*uLen)*kl;}
 else{p=mix(head,head-dir*uLen*kl,aCorner.y);side=normalize(cross(dir,normalize(uCam-p)))*uWidth*(.7+.6*fract(aSeed.w*3.1))*aCorner.x;p+=side;}
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 float d=length(rel.xz)/(uBox.x*.5),ey=abs(rel.y)/(uBox.y*.5);
 float hid=step(cov(head.xz),head.y);
 vA=uAlpha*hid*(1.-smoothstep(.45,1.,d))*(1.-smoothstep(.78,1.,ey))*step(aSeed.w,uAmt)*smoothstep(.9,3.6,length(p-uCam))*(.55+.75*fract(aSeed.w*5.9));
 if(vA<.004)gl_Position=vec4(2.,2.,2.,1.);
 vS=aCorner;vR=aSeed.w;
}`;
const FS=`uniform vec3 uCol,uCol2;uniform float uFlake;varying float vA;varying vec2 vS;varying float vR;
void main(){float a;vec3 c=mix(uCol,uCol2,fract(vR*17.));if(uFlake>.5){vec2 q=vec2(vS.x,vS.y*2.-1.);a=vA*step(dot(q,q),1.);}else a=vA*(1.-vS.x*vS.x)*(1.-vS.y*.85)*(.35+.65*smoothstep(0.,.12,vS.y));if(a<.003)discard;gl_FragColor=vec4(c,a);}`;
function quads(count,att){const g=new THREE.BufferGeometry(),pos=new Float32Array(count*12),seed=new Float32Array(count*16),cor=new Float32Array(count*8),idx=new Uint32Array(count*6),cs=[[-1,0],[1,0],[-1,1],[1,1]];
 for(let i=0;i<count;i++){const s=[Math.random(),Math.random(),Math.random(),(i+.5)/count];for(let k=0;k<4;k++){seed.set(s,(i*4+k)*4);cor[(i*4+k)*2]=cs[k][0];cor[(i*4+k)*2+1]=cs[k][1]}const v=i*4;idx.set([v,v+1,v+2,v+1,v+3,v+2],i*6)}
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aSeed',new THREE.BufferAttribute(seed,4));g.setAttribute('aCorner',new THREE.BufferAttribute(cor,2));g.setIndex(new THREE.BufferAttribute(idx,1));return g}
const cu=on=>({tCov:WX.cover,uCc:WX.c,uUseC:{value:on?1:0}});
const mk=(g,u,vs,fs,ord=6)=>{const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide}));m.frustumCulled=false;m.renderOrder=ord;m.visible=false;return m};
export function makePrecip({count,box,yOff,len,width,col,col2,alpha,cover,flake}){
 if(typeof col==='string')col=new THREE.Color(col).toArray();
 const u=Object.assign(cu(cover),{uCam:{value:new THREE.Vector3()},uBox:{value:new THREE.Vector3(...box)},uOff:{value:new THREE.Vector3()},uVel:{value:new THREE.Vector3(0,-1,0)},uLen:{value:len},uWidth:{value:width},uAmt:{value:0},uAlpha:{value:alpha},uYOff:{value:yOff},uTime:{value:0},uFlake:{value:flake?1:0},uCol:{value:new THREE.Vector3(...col)},uCol2:{value:new THREE.Vector3(...(col2||col))}});
 const mesh=mk(quads(count),u,VS,FS);
 return{mesh,u,
  // amt 0..1 is how much of the box is falling; vel is the velocity in metres per second (wind included)
  update(cam,dt,amt,vx,vy,vz){
   if(amt<.01){mesh.visible=false;return}
   mesh.visible=true;u.uAmt.value=amt;u.uCam.value.copy(cam);u.uVel.value.set(vx,vy,vz);u.uTime.value=(u.uTime.value+dt)%900;
   const o=u.uOff.value;o.x+=vx*dt;o.y+=vy*dt;o.z+=vz*dt}};
}
export function makeSheets(count=260){
 const u={uCam:{value:new THREE.Vector3()},uT:{value:0},uAmt:{value:0},uSl:{value:new THREE.Vector2()},uCol:{value:new THREE.Vector3(.8,.86,.95)}};
 const mesh=mk(quads(count),u,`attribute vec4 aSeed;attribute vec2 aCorner;uniform vec3 uCam;uniform float uT,uAmt;uniform vec2 uSl;varying vec2 v;varying float vA,vR;
 void main(){float B=130.;vec2 o=mod(vec2(aSeed.x,aSeed.y)*B+uSl*uT*.6-uCam.xz+B*.5,B)-B*.5;float d=length(o);vec3 b=vec3(uCam.x+o.x,uCam.y-9.,uCam.z+o.y);vec2 s=normalize(vec2(-o.y,o.x));float H=34.;
  vec3 p=b+vec3(s.x,0.,s.y)*aCorner.x*(5.+4.*aSeed.z);p.y+=aCorner.y*H;p.xz-=uSl*aCorner.y*H*.045;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);v=vec2(aCorner.x*4.+aSeed.z*50.,aCorner.y*H);vR=aSeed.w;
  vA=step(aSeed.w,uAmt)*smoothstep(16.,34.,d)*(1.-smoothstep(48.,64.,d));if(vA<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
 `uniform float uT;uniform vec3 uCol;varying vec2 v;varying float vA,vR;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){float x=v.x*7.,c=floor(x),r=h(vec2(c,vR));float y=fract((v.y+uT*(26.+r*9.))*.11+r*9.);float a=smoothstep(.5,.1,abs(fract(x)-.5))*smoothstep(0.,.3,y)*smoothstep(1.,.55,y)*step(.42,r);float e=1.-pow(abs(fract(v.x*.125-vR*.0)-.5)*2.,2.);float yy=v.y/34.;a*=smoothstep(0.,.2,yy)*smoothstep(1.,.6,yy);a*=vA*.15;if(a<.003)discard;gl_FragColor=vec4(uCol,a);}`,5);
 return{mesh,u,update(cam,dt,amt,wx,wz){if(amt<.02){mesh.visible=false;return}mesh.visible=true;u.uCam.value.copy(cam);u.uT.value+=dt;u.uAmt.value=amt;u.uSl.value.set(wx,wz)}};
}
export function makeSplash(count=700){
 const u=Object.assign(cu(true),{uCam:{value:new THREE.Vector3()},uT:{value:0},uAmt:{value:0},uCol:{value:new THREE.Vector3(.86,.92,1)}});
 const mesh=mk(quads(count),u,COV+`attribute vec4 aSeed;attribute vec2 aCorner;uniform vec3 uCam;uniform float uT,uAmt;varying vec2 v;varying float vK,vF,vA;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){float per=.34+.2*aSeed.z,x=uT/per+aSeed.x*9.,n=floor(x);vK=fract(x);vF=step(.5,fract(aSeed.w*91.7));vec2 r=vec2(h(vec2(n,aSeed.x*99.)),h(vec2(n+7.,aSeed.y*99.)));float B=26.;
  vec2 w=mod(r*B-uCam.xz+B*.5,B)-B*.5+uCam.xz;float y=cov(w),d=length(vec3(w.x,y,w.y)-uCam);vec2 c=vec2(aCorner.x,aCorner.y*2.-1.);vec3 p=vec3(w.x,y+.035,w.y);
  float s=mix(.04+.15*vK,.075+.04*vK,vF);
  if(vF<.5)p+=vec3(c.x,0.,c.y)*s;else{vec2 q=normalize(vec2(uCam.z-w.y,w.x-uCam.x)+1e-4);p+=vec3(q.x,0.,q.y)*c.x*s+vec3(0.,(c.y+1.)*s*.9,0.);}
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);v=c;vA=step(aSeed.w,uAmt)*step(-900.,y)*(1.-smoothstep(8.,13.,d))*smoothstep(.5,1.4,d);if(vA<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
 `uniform vec3 uCol;varying vec2 v;varying float vK,vF,vA;void main(){float a;if(vF<.5){float r=length(v);a=smoothstep(.24,.0,abs(r-.78))*(1.-vK)*.55;}
  else{float t=vK;a=0.;for(int i=0;i<3;i++){float f=float(i)-1.;vec2 q=vec2(f*.62*(.25+t),-1.+(1.5-abs(f)*.55)*4.*t*(1.-t));a+=smoothstep(.20,.0,length((v-q)*vec2(1.,.62)));}a+=smoothstep(.5,0.,length((v-vec2(0.,-.9))*vec2(.8,1.6)))*(1.-t)*.5;a*=(1.-t)*.62;}a*=vA;if(a<.01)discard;gl_FragColor=vec4(uCol,a);}`);
 return{mesh,u,update(cam,dt,amt){if(amt<.02){mesh.visible=false;return}mesh.visible=true;u.uCam.value.copy(cam);u.uT.value+=dt;u.uAmt.value=amt}};
}
