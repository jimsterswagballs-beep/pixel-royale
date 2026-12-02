// v66: rain and sand streaks. Camera-following boxes of camera-facing quads that fall, slant with the wind and fade at the edges, all moved on the GPU.
// (Replaces the old CPU rain/sand particles: those were tiny squares, these are proper streaks.)
import * as THREE from 'three';
const VS=`attribute vec4 aSeed;attribute vec2 aCorner;
uniform vec3 uCam,uBox,uOff,uVel;uniform float uLen,uWidth,uAmt,uAlpha,uYOff;
varying float vA;varying float vS;
void main(){
 vec3 ctr=uCam+vec3(0.,uYOff,0.);
 vec3 rel=mod(aSeed.xyz*uBox+uOff-ctr+uBox*.5,uBox)-uBox*.5;
 vec3 head=ctr+rel;
 vec3 dir=normalize(uVel);
 vec3 p=mix(head,head-dir*uLen,aCorner.y);
 vec3 side=normalize(cross(dir,normalize(uCam-p)))*uWidth*aCorner.x;
 p+=side;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 float d=length(rel.xz)/(uBox.x*.5),ey=abs(rel.y)/(uBox.y*.5);
 vA=uAlpha*(1.-aCorner.y*.7)*(1.-smoothstep(.5,1.,d))*(1.-smoothstep(.78,1.,ey))*step(aSeed.w,uAmt)*smoothstep(1.4,5.,length(p-uCam));
 vS=aCorner.x;
}`;
const FS=`uniform vec3 uCol;varying float vA;varying float vS;
void main(){float a=vA*(1.-vS*vS*.65);if(a<.003)discard;gl_FragColor=vec4(uCol,a);}`;
export function makePrecip({count,box,yOff,len,width,col,alpha}){
 const g=new THREE.BufferGeometry(),pos=new Float32Array(count*12),seed=new Float32Array(count*16),cor=new Float32Array(count*8),idx=new Uint32Array(count*6);
 for(let i=0;i<count;i++){
  const a=Math.random(),b=Math.random(),c=Math.random(),w=Math.random();
  for(let k=0;k<4;k++){const o=(i*4+k)*4;seed[o]=a;seed[o+1]=b;seed[o+2]=c;seed[o+3]=w}
  const cs=[[-1,0],[1,0],[-1,1],[1,1]];for(let k=0;k<4;k++){cor[(i*4+k)*2]=cs[k][0];cor[(i*4+k)*2+1]=cs[k][1]}
  const v=i*4;idx.set([v,v+1,v+2,v+1,v+3,v+2],i*6)}
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aSeed',new THREE.BufferAttribute(seed,4));g.setAttribute('aCorner',new THREE.BufferAttribute(cor,2));g.setIndex(new THREE.BufferAttribute(idx,1));
 const u={uCam:{value:new THREE.Vector3()},uBox:{value:new THREE.Vector3(...box)},uOff:{value:new THREE.Vector3()},uVel:{value:new THREE.Vector3(0,-1,0)},uLen:{value:len},uWidth:{value:width},uAmt:{value:0},uAlpha:{value:alpha},uYOff:{value:yOff},uCol:{value:new THREE.Vector3(...col)}};
 const mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide}));
 mesh.frustumCulled=false;mesh.renderOrder=6;mesh.visible=false;
 return{mesh,u,
  // amt 0..1 is how much of the box is raining; vel is the fall velocity in world units per second (wind included)
  update(cam,dt,amt,vx,vy,vz){
   if(amt<.01){mesh.visible=false;return}
   mesh.visible=true;u.uAmt.value=amt;u.uCam.value.copy(cam);u.uVel.value.set(vx,vy,vz);
   const o=u.uOff.value,b=u.uBox.value;o.x=(o.x+vx*dt)%b.x;o.y=(o.y+vy*dt)%b.y;o.z=(o.z+vz*dt)%b.z}};
}
