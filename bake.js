// Static batching: merges the many small opaque meshes of a model into one mesh with per-vertex colours.
// The model keeps its transform (the merged mesh sits inside the same group), so a boat or a car still moves as one.
// Only plain lit meshes are merged (no textures, no transparency, no emissive). Anything else stays as it is,
// and so does anything named in `keep` (e.g. a wheel that spins on its own pivot).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const matCache=new Map();
function sharedMaterial(kind,opts){
 const key=kind+'|'+opts.roughness+'|'+opts.metalness+'|'+opts.flatShading+'|'+opts.side;
 let m=matCache.get(key);
 if(!m){
  const base={vertexColors:true,flatShading:opts.flatShading,side:opts.side};
  m=kind==='standard'?new THREE.MeshStandardMaterial(Object.assign(base,{roughness:opts.roughness,metalness:opts.metalness})):new THREE.MeshLambertMaterial(base);
  matCache.set(key,m);
 }
 return m;
}

export function bakeGroup(group,opts={}){
 const o={keep:()=>false,standard:false,roughness:.6,metalness:0,flatShading:false,castShadow:true,...opts};
 group.updateMatrixWorld(true);
 const inv=new THREE.Matrix4().copy(group.matrixWorld).invert();
 const geos=[],took=[];let doubleSide=false,kind=o.standard?'standard':'lambert';
 group.traverse(m=>{
  if(!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||!m.geometry||o.keep(m))return;
  const mt=m.material;
  if(Array.isArray(mt)||!mt||mt.transparent||mt.map||mt.emissive&&mt.emissive.getHex()!==0)return;
  const lit=o.standard?mt.isMeshStandardMaterial:mt.isMeshLambertMaterial;
  if(!lit)return;
  if(mt.side===THREE.DoubleSide)doubleSide=true;
  const ge=m.geometry.index?m.geometry.toNonIndexed():new THREE.BufferGeometry().copy(m.geometry);
  ge.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));
  for(const k of Object.keys(ge.attributes))if(k!=='position'&&k!=='normal')ge.deleteAttribute(k);
  if(!ge.attributes.normal)ge.computeVertexNormals();
  const n=ge.attributes.position.count,col=new Float32Array(n*3),c=mt.color;
  for(let i=0;i<n;i++){col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
  ge.setAttribute('color',new THREE.BufferAttribute(col,3));
  geos.push(ge);took.push(m);
 });
 if(!geos.length)return null;
 const merged=mergeGeometries(geos,false);
 if(!merged)return null;
 for(const m of took)m.removeFromParent();
 const mesh=new THREE.Mesh(merged,sharedMaterial(kind,{roughness:o.roughness,metalness:o.metalness,flatShading:o.flatShading,side:doubleSide?THREE.DoubleSide:THREE.FrontSide}));
 mesh.castShadow=o.castShadow;mesh.receiveShadow=true;
 group.add(mesh);
 return mesh;
}

// v117: one mesh out of a whole model, whatever its simple materials are. Colours and glow are kept per corner. Parts with a picture, a shader or see-through material
// are put together per material. The result is remembered under `key`, so every copy of a gun shares the same shape and costs one or two draws instead of a dozen.
const MODELS=new Map();
const flat=new THREE.MeshLambertMaterial({vertexColors:true});
flat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 emi;varying vec3 vEmi;').replace('#include <begin_vertex>','#include <begin_vertex>\nvEmi=emi;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vEmi;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vEmi;')};
flat.customProgramCacheKey=()=>'flatEmi';
export function mergeModel(group,key){
 let T=key&&MODELS.get(key);
 if(!T){group.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(group.matrixWorld).invert(),B=new Map(),rest=[];let shadow=false,ok=true;
  group.traverse(m=>{if(!m.isMesh)return;if(m.isInstancedMesh||m.isSkinnedMesh||Array.isArray(m.material)||!m.geometry.attributes.position){ok=false;return}
   for(let p=m;p&&p!==group;p=p.parent)if(!p.visible)return;const mt=m.material,simple=(mt.isMeshLambertMaterial||mt.isMeshBasicMaterial||mt.isMeshStandardMaterial)&&(mt.type!=='MeshPhysicalMaterial')&&!mt.transparent&&!mt.map&&!mt.vertexColors&&mt.side===THREE.FrontSide&&!Object.prototype.hasOwnProperty.call(mt,'onBeforeCompile'),k=simple?'flat':mt.uuid;shadow=shadow||m.castShadow;
   const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));if(!g.attributes.normal)g.computeVertexNormals();
   if(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld).determinant()<0){const p=g.attributes;for(const n in p){const a=p[n],s=a.itemSize;for(let i=0;i<a.count;i+=3)for(let c=0;c<s;c++){const t=a.array[(i+1)*s+c];a.array[(i+1)*s+c]=a.array[(i+2)*s+c];a.array[(i+2)*s+c]=t}}}
   const n=g.attributes.position.count,keep=simple?['position','normal']:['position','normal','uv'];for(const a of Object.keys(g.attributes))if(!keep.includes(a))g.deleteAttribute(a);if(!simple&&!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));g.clearGroups&&g.clearGroups();
   if(simple){const col=new Float32Array(n*3),em=new Float32Array(n*3),c=mt.color,b=mt.isMeshBasicMaterial,e=b?c:mt.emissive,q=b?1:mt.emissiveIntensity;for(let i=0;i<n;i++){if(!b){col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}em[i*3]=e.r*q;em[i*3+1]=e.g*q;em[i*3+2]=e.b*q}g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('emi',new THREE.BufferAttribute(em,3))}
   let L=B.get(k);if(!L)B.set(k,L={m:simple?flat:mt,g:[],o:m.renderOrder});L.g.push(g)});
  if(!ok)return group;T=[];for(const L of B.values()){const g=mergeGeometries(L.g,false);for(const q of L.g)q.dispose();if(!g)return group;g.computeBoundingSphere();T.push([g,L.m,L.o])}void rest;T.shadow=shadow;if(key){if(MODELS.size>160)MODELS.delete(MODELS.keys().next().value);MODELS.set(key,T)}}
 const out=new THREE.Group();out.position.copy(group.position);out.quaternion.copy(group.quaternion);out.scale.copy(group.scale);for(const[g,m,o]of T){const q=new THREE.Mesh(g,m);q.renderOrder=o;q.castShadow=T.shadow;out.add(q)}return out}
