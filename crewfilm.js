// v129: only the ship is left of the old 3D films; the lobby flies it. The films are cartoons now (crewtoon.js).
import * as THREE from 'three';
const PM=(c,o)=>new THREE.MeshPhongMaterial(Object.assign({color:c,shininess:80,specular:'#8aa0d0'},o)),BM=(c,k=1,o)=>new THREE.MeshBasicMaterial(Object.assign({color:new THREE.Color(c).multiplyScalar(k),fog:false},o));
const put=(g,ge,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(ge,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o};
const B=(x,y,z)=>new THREE.BoxGeometry(x,y,z),C=(a,b,h,n=24)=>new THREE.CylinderGeometry(a,b,h,n),S=(r,a=28,b=20)=>new THREE.SphereGeometry(r,a,b);
// the ship from outside: a fat, friendly toaster of a spaceship. It flies towards +x
export function craft(){const g=new THREE.Group(),w=PM('#eef1fa'),bl=PM('#3a5ad8'),dk=PM('#2a3050'),or=PM('#ff8a3a'),win=BM('#ffe6a0',1.7);
 const pts=[[0,-6],[1.7,-5.7],[2.6,-4.2],[2.9,-1],[2.8,2],[2.2,4.4],[1.2,6],[0,6.6]].map(p=>new THREE.Vector2(...p));put(g,new THREE.LatheGeometry(pts,40),w,0,0,0,0,0,-Math.PI/2);put(g,C(2.95,2.92,.7,40),bl,-.6,0,0,0,0,Math.PI/2);put(g,C(2.7,2.78,.35,40),or,2.2,0,0,0,0,Math.PI/2);
 const gl=put(g,S(1.75),PM('#6ad0ff',{shininess:200,specular:'#fff',emissive:'#1a5a8a'}),4.2,1.25,0);gl.scale.set(1.3,.8,.95);put(g,new THREE.TorusGeometry(1.62,.16,12,40),dk,4.05,1.3,0,.0,Math.PI/2,0);
 for(let i=0;i<5;i++)for(const s of[-1,1]){put(g,new THREE.TorusGeometry(.42,.09,10,24),dk,1.4-i*1.25,.55,s*2.75);put(g,new THREE.CircleGeometry(.4,20),win,1.4-i*1.25,.55,s*2.77,0,s<0?Math.PI:0)}
 for(const s of[-1,1]){const f=put(g,B(3,.28,2.6),bl,-3.4,-.4,s*3.3);f.rotation.y=s*.5;put(g,C(.75,.9,2.8,24),w,-4.2,-.4,s*4.4,0,0,Math.PI/2);put(g,C(.92,.7,.5,24),dk,-5.8,-.4,s*4.4,0,0,Math.PI/2);put(g,S(.78),or,-2.8,-.4,s*4.4).scale.x=.9}
 const t=put(g,B(2.4,2.4,.28),or,-4.6,3.1,0,0,0,.5);void t;put(g,C(.05,.05,1.8,8),dk,1,3.6,0);const tip=put(g,S(.2),BM('#ff4a4a',2),1,4.6,0);put(g,C(1.3,1.6,.9,28),dk,-6.2,0,0,0,0,Math.PI/2);
 g.userData={tip,fl:[-1,0,1].map(s=>put(g,new THREE.ConeGeometry(s?.6:1.15,s?3.4:5,20,1,true),BM('#6ad8ff',2.2,{transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}),s?-7.8:-9,s?-.4:0,s*4.4,0,0,Math.PI/2))};return g}
