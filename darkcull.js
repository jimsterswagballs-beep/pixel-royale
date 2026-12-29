// v109: Dead Air draws only what the dark lets you see. Trees, rocks, fences and house parts are drawn in big batches that cover the whole island, so all of the
// island went to the graphics chip although you see 60 metres. Here every batch is packed so that only the pieces near you are drawn. A few batches a frame.
import * as THREE from 'three';
const FAR=96,V=new THREE.Vector3(),TICK=14;
export const darkMethods={
 dkTick(){const d=this.dr;if(!d)return;const cam=this.camera,on=d.k>=1&&!d.dawn&&cam.far<200;let q=d.dk;
  this.sun.shadow.autoUpdate=!on;   // no moon, no shadows from it: the shadow map is not drawn again until it gets light
  for(const L of[d.gens,d.tvs])for(const o of L)if(o.m){const dx=o.x-cam.position.x,dz=o.z-cam.position.z;o.m.visible=!on||dx*dx+dz*dz<82*82}
  if(!on){if(q&&q.on)this.dkFull(q);return}
  if(!q){q=d.dk={t:this.t,L:[],i:0,on:false,ready:false};this.scene.traverse(o=>{if(o.isInstancedMesh&&o.count>24&&o.count===o.instanceMatrix.count&&!Object.values(o.geometry.attributes).some(a=>a.isInstancedBufferAttribute))q.L.push({o,v:o.instanceMatrix.version})});return}
  if(!q.ready){if(this.t-q.t<1.5)return;q.ready=true;q.L=q.L.filter(e=>e.o.instanceMatrix.version===e.v&&e.o.count===e.o.instanceMatrix.count&&e.o.parent);
   for(const e of q.L){const o=e.o,n=e.n=o.count;o.updateWorldMatrix(true,false);e.a=o.instanceMatrix.array.slice();e.c=o.instanceColor?o.instanceColor.array.slice():null;e.cur=e.a.slice();e.p=new Float32Array(n*3);if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const r=o.geometry.boundingSphere.radius+o.geometry.boundingSphere.center.length();for(let i=0;i<n;i++){const k=i*16;V.set(e.a[k+12],e.a[k+13],e.a[k+14]).applyMatrix4(o.matrixWorld);e.p[i*3]=V.x;e.p[i*3+1]=V.z;e.p[i*3+2]=Math.max(Math.hypot(e.a[k],e.a[k+1],e.a[k+2]),Math.hypot(e.a[k+4],e.a[k+5],e.a[k+6]),Math.hypot(e.a[k+8],e.a[k+9],e.a[k+10]))*r}e.x=1e9;e.z=1e9}}
  q.on=true;const cx=cam.position.x,cz=cam.position.z;for(let k=0,m=0;k<q.L.length&&m<TICK;k++){const e=q.L[q.i=(q.i+1)%q.L.length];if((e.x-cx)**2+(e.z-cz)**2<100)continue;m++;this.dkPack(e,cx,cz)}},
 // somebody broke a wall: its piece was hidden by its old number. Find what changed and keep it
 dkSync(e){const im=e.o.instanceMatrix;if(e.ver===undefined||im.version===e.ver)return;const A=im.array;for(let i=0;i<e.n;i++){const k=i*16;let same=true;for(let j=0;j<16;j++)if(A[k+j]!==e.cur[k+j]){same=false;break}if(!same)for(let j=0;j<16;j++)e.a[k+j]=A[k+j]}},
 dkPack(e,cx,cz){const o=e.o,im=o.instanceMatrix,A=im.array,C=o.instanceColor&&o.instanceColor.array;this.dkSync(e);let n=0;for(let i=0;i<e.n;i++){const dx=e.p[i*3]-cx,dz=e.p[i*3+1]-cz,R=FAR+e.p[i*3+2];if(dx*dx+dz*dz>R*R)continue;for(let j=0;j<16;j++)A[n*16+j]=e.a[i*16+j];if(C)for(let j=0;j<3;j++)C[n*3+j]=e.c[i*3+j];n++}
  e.x=cx;e.z=cz;o.count=n;if(e.vis===undefined)e.vis=o.visible;if(n){im.clearUpdateRanges();im.addUpdateRange(0,n*16);im.needsUpdate=true;if(C){o.instanceColor.clearUpdateRanges();o.instanceColor.addUpdateRange(0,n*3);o.instanceColor.needsUpdate=true}}e.cur.set(A);e.ver=im.version;o.boundingSphere=null;o.boundingBox=null},
 dkFull(q){q.on=false;for(const e of q.L){const o=e.o,im=o.instanceMatrix;if(!e.a)continue;this.dkSync(e);im.array.set(e.a);im.clearUpdateRanges();im.needsUpdate=true;if(e.c){o.instanceColor.array.set(e.c);o.instanceColor.clearUpdateRanges();o.instanceColor.needsUpdate=true}e.cur.set(e.a);e.ver=im.version;e.x=e.z=1e9;o.count=e.n;o.boundingSphere=null;o.boundingBox=null}},
 dkClear(d){if(d.dk&&d.dk.ready)this.dkFull(d.dk);d.dk=null;this.sun.shadow.autoUpdate=true}
};
