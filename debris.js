// v105: what the flood picks up. Crates, barrels, planks, logs, branches and beach balls float over drowned land around the camera. Every piece belongs to a
// square of the map and always floats in the same place for everybody; it only shows once the water there is deep enough. Looks only, nothing to bump into.
import * as THREE from 'three';
import * as W from './world.js';
const F=W.FLOOD,CELL=11,RAD=6,h=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s)};
const L=c=>new THREE.MeshLambertMaterial({color:c,flatShading:true}),bx=new THREE.BoxGeometry(1,1,1),cy=new THREE.CylinderGeometry(.5,.5,1,9);
function kinds(){const P=(g,m,s,p=[0,0,0],r=[0,0,0])=>({g,m,s,p,r}),wood=L('#a8743f'),dark=L('#7a5230'),red=L('#c8452e'),leaf=L('#4f9a3a'),wh=L('#f4f0e4'),blue=L('#2f7fc0');return[
 [P(bx,wood,[.95,.8,.95]),P(bx,dark,[1,.12,1],[0,.36,0]),P(bx,dark,[1,.12,1],[0,-.3,0])],
 [P(cy,red,[.75,1.05,.75],[0,0,0],[0,0,Math.PI/2]),P(cy,wh,[.78,.12,.78],[.28,0,0],[0,0,Math.PI/2]),P(cy,wh,[.78,.12,.78],[-.28,0,0],[0,0,Math.PI/2])],
 [P(bx,wood,[2.3,.09,.34]),P(bx,dark,[1.9,.09,.3],[.2,.03,.42],[0,.2,0])],
 [P(cy,dark,[.42,2.9,.42],[0,0,0],[0,0,Math.PI/2]),P(cy,dark,[.14,.8,.14],[.5,.3,0],[.3,0,-.5])],
 [P(cy,dark,[.12,1.9,.12],[0,0,0],[0,0,Math.PI/2]),P(bx,leaf,[.9,.25,.8],[.8,.08,.1],[0,.5,0]),P(bx,leaf,[.6,.2,.6],[.2,.05,-.3],[0,1,0])],
 [P(bx,blue,[1.5,.16,1.1]),P(bx,wh,[1.5,.17,.2],[0,.01,.2])]]}
export const debrisMethods={
 debrisReset(){if(this.dbG)for(const q of this.dbP)q.g.visible=false;this.dbK=''},
 debrisUpdate(dt){
  if(F.y<.6){if(this.dbG&&this.dbOn){this.dbOn=false;for(const q of this.dbP)q.g.visible=false}return}
  if(!this.dbG){this.dbG=new THREE.Group();this.scene.add(this.dbG);const K=kinds();this.dbP=[];for(let i=0;i<48;i++){const g=new THREE.Group();for(const q of K[i%K.length]){const m=new THREE.Mesh(q.g,q.m);m.scale.set(...q.s);m.position.set(...q.p);m.rotation.set(...q.r);g.add(m)}g.visible=false;this.dbG.add(g);this.dbP.push({g,k:i%K.length,on:false})}}
  this.dbOn=true;const c=this.camera.position,ci=Math.floor(c.x/CELL),cj=Math.floor(c.z/CELL),key=ci+','+cj+','+F.y.toFixed(1);
  if(key!==this.dbK){this.dbK=key;for(const q of this.dbP)q.on=false;const n=this.app.settings.quality==='Low'?22:48,use=[0,0,0,0,0,0];let left=n;
   for(let r=0;r<=RAD&&left>0;r++)for(let a=-r;a<=r&&left>0;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;const i=ci+a,j=cj+b;if(h(i,j,1)>.46)continue;const x=(i+h(i,j,2))*CELL,z=(j+h(i,j,3))*CELL,gr=W.H(x,z);if(gr<.4||gr>F.y-.65)continue;if(W.blocked(x,F.y-.2,z,.9,.5,.1))continue;const k=h(i,j,4)*6|0,q=this.dbP[use[k]*6+k];if(!q||use[k]>=8)continue;use[k]++;q.on=true;q.x=x;q.z=z;q.s=h(i,j,5)*6.28;q.id=i*73+j;if(--left<=0)break}
   for(const q of this.dbP)q.g.visible=q.on}
  const t=this.t,rise=this.flood.rk||0;for(const q of this.dbP){if(!q.on)continue;const p=q.s;q.g.position.set(q.x+Math.sin(t*.21+p)*1.1,F.y+Math.sin(t*1.4+p)*.09*(1+rise*1.6)-.06,q.z+Math.cos(t*.17+p*2)*1.1);q.g.rotation.set(Math.sin(t*1.1+p)*.12*(1+rise),p+t*.07*(p>3?1:-1),Math.sin(t*1.3+p*2)*.13*(1+rise))}}
};
