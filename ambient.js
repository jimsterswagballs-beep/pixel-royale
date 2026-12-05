// v71: map life (Ultra). Drifting pollen by day, blinking fireflies at night, and butterflies in fair weather. All of it follows the player and wraps around,
// so there is nothing to build or store: the motes move entirely on the GPU, and a few dozen butterflies are moved on the CPU.
import * as THREE from 'three';
import * as W from './world.js';
const NM=520,NB=34;
export class Ambient{
 constructor(scene){
  this.scene=scene;this.t=0;this.last=performance.now();this.on=false;
  const seed=new Float32Array(NM*4);for(let i=0;i<seed.length;i++)seed[i]=Math.random();
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NM*3),3));g.setAttribute('aSeed',new THREE.BufferAttribute(seed,4));
  this.U={uT:{value:0},uCam:{value:new THREE.Vector3()},uScale:{value:600},uDay:{value:1},uNight:{value:0}};
  this.motes=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:this.U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
   vertexShader:`attribute vec4 aSeed;uniform float uT,uScale,uDay,uNight;uniform vec3 uCam;varying vec3 vC;varying float vA;
void main(){
 vec3 box=vec3(60.,20.,60.);vec3 base=aSeed.xyz+vec3(uT*.010*(.6+aSeed.w),uT*.0025*sin(aSeed.w*9.),uT*.008*(.7-aSeed.w*.3));
 vec3 q=fract(base-uCam/box)-.5;vec3 wp=uCam+q*box;wp.y=uCam.y+(q.y*20.)-1.5;
 wp.xz+=vec2(sin(uT*.8+aSeed.w*40.),cos(uT*.7+aSeed.w*33.))*.7;wp.y+=sin(uT*1.1+aSeed.w*20.)*.45;
 vec4 mv=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mv;
 float fb=.5+.5*sin(uT*(1.1+aSeed.w*2.)+aSeed.w*50.);
 float edge=1.-smoothstep(.38,.5,length(q.xz));
 vC=uDay*vec3(1.,.93,.7)*.9+uNight*vec3(.65,1.,.25)*(.3+fb*3.4);
 vA=edge*(uDay*.55+uNight*fb);
 gl_PointSize=clamp((.07+aSeed.w*.08+uNight*.07)*uScale/max(-mv.z,.5),1.,14.);}`,
   fragmentShader:`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);a*=a;gl_FragColor=vec4(vC*a,a*vA);}`}));
  this.motes.frustumCulled=false;this.motes.renderOrder=5;scene.add(this.motes);
  // butterflies: two wings, flapped in the vertex shader
  const bg=new THREE.BufferGeometry(),w=.3;
  bg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.2,-w,0,-.26,-w,0,.22,0,0,.2,  0,0,-.2,w,0,-.26,w,0,.22,0,0,.2],3));
  bg.setIndex([0,1,2,0,2,3,4,6,5,4,7,6]);
  this.bmat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:0xffffff});
  this.bmat.onBeforeCompile=sh=>{sh.uniforms.uT=this.U.uT;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {float ph=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7;transformed.y+=abs(position.x)*sin(uT*24.+ph)*1.5+.0;transformed.x*=.65+.35*cos(uT*24.+ph);}`)};
  this.bmat.customProgramCacheKey=()=>'butterfly';
  this.bf=new THREE.InstancedMesh(bg,this.bmat,NB);this.bf.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(NB*3),3);this.bf.frustumCulled=false;
  const pal=['#ff8a3d','#ffd84a','#ff7ab8','#7ad0ff','#ffffff','#b58cff'],c=new THREE.Color();
  this.b=[];for(let i=0;i<NB;i++){c.set(pal[i%pal.length]);this.bf.setColorAt(i,c);this.b.push({x:0,z:0,h:0,dir:Math.random()*6.28,turn:0,sp:1.1+Math.random()*.9,ph:Math.random()*6.28,ready:false})}
  this.bf.instanceColor.needsUpdate=true;scene.add(this.bf);this.m4=new THREE.Matrix4();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.v=new THREE.Vector3();this.s=new THREE.Vector3(1,1,1);
  this.setVisible(false)}
 setVisible(v){this.motes.visible=v;this.bf.visible=v;this.on=v}
 update(cam,sky,enabled,height,night){
  const now=performance.now(),dt=Math.min(.1,(now-this.last)/1000);this.last=now;
  if(enabled!==this.on)this.setVisible(enabled);if(!enabled)return;
  const u=sky.uniforms,sun=Math.min(1,(u.uSun.value||0)/1.6),stars=Math.min(1,(u.uStars.value||0)*1.5),cloud=Math.min(1,u.uCloud.value||0);
  const low=cam.position.y-W.terrainHeight(cam.position.x,cam.position.z)<30;
  this.t+=dt;this.U.uT.value=this.t;this.U.uCam.value.copy(cam.position);this.U.uScale.value=height/(2*Math.tan(cam.fov*Math.PI/360));
  const fair=1-Math.min(1,cloud*1.3);
  this.U.uDay.value=low?sun*(1-stars)*(.4+.6*fair):0;this.U.uNight.value=low&&night?stars:0;
  // butterflies only in daylight and fair weather
  const show=low&&sun*(1-stars)*fair>.45;this.bf.visible=show;if(!show)return;
  const cx=cam.position.x,cz=cam.position.z;
  for(let i=0;i<NB;i++){const b=this.b[i],dx=b.x-cx,dz=b.z-cz;
   if(!b.ready||dx*dx+dz*dz>3600){const a=Math.random()*6.28,r=8+Math.random()*34;b.x=cx+Math.cos(a)*r;b.z=cz+Math.sin(a)*r;b.ready=true;b.h=0}
   b.turn+=(Math.random()-.5)*dt*9;b.turn*=1-dt*1.2;b.dir+=b.turn*dt*1.6;b.x+=Math.cos(b.dir)*b.sp*dt;b.z+=Math.sin(b.dir)*b.sp*dt;
   const g=W.terrainHeight(b.x,b.z);const target=(g<2?2:g)+.9+Math.sin(this.t*1.3+b.ph)*.45+Math.sin(this.t*.37+b.ph*2.)*.3;b.h+=(target-b.h)*Math.min(1,dt*3);if(b.h<g+.4)b.h=g+.4;
   this.e.set(0,-b.dir+Math.PI/2,Math.sin(this.t*2.2+b.ph)*.25);this.q.setFromEuler(this.e);this.v.set(b.x,b.h,b.z);this.m4.compose(this.v,this.q,this.s);this.bf.setMatrixAt(i,this.m4)}
  this.bf.instanceMatrix.needsUpdate=true}
}
