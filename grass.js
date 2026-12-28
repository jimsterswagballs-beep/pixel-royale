// v71: dense waving grass (Ultra). Blades are generated in 14 m cells around the player and recycled as you move, placed on the rendered terrain
// surface and only on green ground (roads, sand, rock, snow and water stay clear). The wind is done on the GPU: every blade bends by height,
// gusts travel across the field, blades lean away from your feet, and they shrink away with distance so nothing pops.
import * as THREE from 'three';
import {wetPatch} from './wetness.js';
import * as W from './world.js';
import {mulberry32} from './data.js';
const CELL=14,RING=58,PER_FRAME=4;
function bladeGeo(){
 const P=[],C=[],N=[],I=[];let v=0;
 const blades=[[0,0,.0],[.07,.05,2.1],[-.06,.04,4.2],[.02,-.07,1.1],[-.03,-.05,5.4]];
 for(const [ox,oz,yaw] of blades){
  const c=Math.cos(yaw),s=Math.sin(yaw),h=.62+Math.abs(Math.sin(yaw*7.3))*.3,w=.05+Math.abs(Math.cos(yaw*3.1))*.02;
  const pts=[[-w,0,0,.5],[w,0,0,.5],[-w*.72,h*.5,.03,.82],[w*.72,h*.5,.03,.82],[0,h,.12,1.1]];
  for(const [x,y,z,b] of pts){P.push(ox+x*c+z*s,y,oz-x*s+z*c);C.push(b,b,b);N.push(0,1,0)}
  I.push(v,v+1,v+2,v+1,v+3,v+2,v+2,v+3,v+4);v+=5}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g}
export class GrassField{
 constructor(scene,density){
  this.scene=scene;this.density=density;this.cells=new Map();this.pool=[];this.root=new THREE.Group();scene.add(this.root);this.geo=bladeGeo();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  mat.onBeforeCompile=sh=>{wetPatch(sh,true);sh.uniforms.uWindT=W.WIND.t;sh.uniforms.uWindA=W.WIND.a;sh.uniforms.uPlayer=W.WIND.p;
   sh.vertexShader='uniform float uWindT;uniform float uWindA;uniform vec3 uPlayer;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {vec3 ip=instanceMatrix[3].xyz;float hh=position.y;float ph=ip.x*.35+ip.z*.29;
  float gust=sin(uWindT*1.3+ip.x*.045+ip.z*.03)*.5+.5;
  float w=sin(uWindT*2.1+ph)*.6+sin(uWindT*3.7+ph*1.9)*.4;
  float amp=hh*hh*(.35+.9*gust)*uWindA;
  transformed.x+=w*amp*.55;transformed.z+=cos(uWindT*1.7+ph)*amp*.3;
  vec2 dd=ip.xz-uPlayer.xz;float dl=length(dd);float push=(1.-smoothstep(0.,1.7,dl))*hh*1.1;
  transformed.xz+=dd/(dl+.05)*push;transformed.y-=push*.55;
  transformed*=1.-smoothstep(40.,57.,distance(ip,cameraPosition));}`)};
  mat.customProgramCacheKey=()=>'grassfield';this.mat=mat;this.max=0;this.setDensity(density)}
 setDensity(d){
  this.density=d;this.max=Math.ceil(CELL*CELL*d*1.05);
  for(const c of this.cells.values())this.pool.push(c.mesh);this.cells.clear();
  for(const m of this.pool){this.root.remove(m);m.dispose()}this.pool=[]}
 mesh(){
  let m=this.pool.pop();
  if(!m){m=new THREE.InstancedMesh(this.geo,this.mat,this.max);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(this.max*3),3);m.matrixAutoUpdate=false;m.receiveShadow=true;m.castShadow=false;this.root.add(m)}
  m.visible=true;return m}
 fill(i,j){
  const m=this.mesh(),rng=mulberry32((i*73856093)^(j*19349663)^0x9e37),M=m.instanceMatrix.array,Cc=m.instanceColor.array,tmp=[0,0,0],POIS=W.POIS;
  const want=Math.round(CELL*CELL*this.density);let n=0;
  for(let t=0;t<want*1.6&&n<want;t++){
   const x=i*CELL+rng()*CELL,z=j*CELL+rng()*CELL,yaw=rng()*6.2832,sc=.45+rng()*.45,shade=.9+rng()*.35;
   const h=W.terrainHeight(x,z);if(h<2.1||h>26)continue;
   {const rv=W.riverAt(x,z);if(rv&&rv.d<rv.R.hw+1.1)continue}   // no grass in the rivers
   if(!W.terrainColor(x,z,tmp))continue;
   const r=tmp[0],g=tmp[1],b=tmp[2];if(!(g>=r*.98&&g>b*1.1&&g>.12))continue;
   let skip=false;for(let q=0;q<POIS.length;q++){const p=POIS[q];if(Math.abs(x-p.x)<p.r&&Math.abs(z-p.z)<p.r&&Math.hypot(x-p.x,z-p.z)<p.r*.95){skip=true;break}}
   if(skip)continue;
   const c=Math.cos(yaw)*sc,s=Math.sin(yaw)*sc,o=n*16;
   M[o]=c;M[o+1]=0;M[o+2]=-s;M[o+3]=0;M[o+4]=0;M[o+5]=sc;M[o+6]=0;M[o+7]=0;M[o+8]=s;M[o+9]=0;M[o+10]=c;M[o+11]=0;M[o+12]=x;M[o+13]=h-.03;M[o+14]=z;M[o+15]=1;
   Cc[n*3]=Math.min(1,r*1.2*shade);Cc[n*3+1]=Math.min(1,g*1.3*shade);Cc[n*3+2]=Math.min(1,b*1.1*shade);n++}
  m.count=n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();m.visible=n>0;
  this.cells.set(i*4096+j+2048*4096+2048,{mesh:m,i,j})}
 update(x,y,z){
  const ground=W.terrainHeight(x,z);
  this.root.visible=y-ground<26;if(!this.root.visible)return;
  const ci=Math.floor(x/CELL),cj=Math.floor(z/CELL),R=Math.ceil(RING/CELL),want=new Map();
  for(let dj=-R;dj<=R;dj++)for(let di=-R;di<=R;di++){const i=ci+di,j=cj+dj,d=Math.hypot((i+.5)*CELL-x,(j+.5)*CELL-z);if(d<RING+CELL*.6)want.set(i*4096+j+2048*4096+2048,[i,j,d])}
  for(const [k,c] of this.cells)if(!want.has(k)){c.mesh.visible=false;this.pool.push(c.mesh);this.cells.delete(k)}
  let budget=PER_FRAME;
  const todo=[];for(const [k,v] of want)if(!this.cells.has(k))todo.push(v);todo.sort((a,b)=>a[2]-b[2]);
  for(const v of todo){if(budget--<=0)break;this.fill(v[0],v[1])}}
 dispose(){this.setDensity(this.density);this.scene.remove(this.root);this.geo.dispose();this.mat.dispose()}
}
