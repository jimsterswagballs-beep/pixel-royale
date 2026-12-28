// v99: life on and around the lakes, creeks and rivers. Looks only, nothing here is solid.
//  - things that float (lily pads, rowboats, ducks, buoys) sit in one group that rides on the water level, so the flood lifts them
//  - reeds and stones along the banks go through dress.js batches (deco)
//  - fish jump and splash, and mist hangs where the Muffin River falls off the mountain
import * as THREE from 'three';
import * as W from './world.js';
import {mulberry32} from './data.js';
import {deco} from './interior.js';
import {bakeGroup} from './bake.js';

let done=false;
// reeds, cattails and stones: called before dress.js reads the list of details
export function bankDetails(){
 if(done)return;done=true;const r=mulberry32(7171);
 const reed=(x,z)=>{const h=W.H(x,z);if(h<-.55||h>1.5||W.roadDist(x,z)<5||W.deckAt(x,z)!==null)return;const n=4+(r()*4|0);for(let k=0;k<n;k++){const a=r()*6.283,d=r()*.55,H=1.1+r()*1.1,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;deco('b',X,h+H/2,Z,.05,H,.05,k%2?'#6f9a45':'#87b256',{rx:(r()-.5)*.24,rz:(r()-.5)*.24});if(k%2===0)deco('c',X,h+H,Z,.12,.34,.12,'#7a4a26')}};
 const stone=(x,z)=>{const h=W.H(x,z);if(h<-1||W.deckAt(x,z)!==null)return;const s=.35+r()*.75;deco('l',x,h+s*.18,z,s*1.3,s*.8,s,r()<.5?'#8f959c':'#a7a39a',{ry:r()*3})};
 for(const L of W.LAKES)for(let k=0;k<L.r*1.7;k++){const a=r()*6.283,d=L.r*(.86+r()*.2);reed(L.x+Math.cos(a)*d,L.z+Math.sin(a)*d);if(k%3===0)stone(L.x+Math.cos(a+1)*L.r*(.9+r()*.15),L.z+Math.sin(a+1)*L.r*(.9+r()*.15))}
 for(const R of W.RIVERS)for(let i=2;i<R.path.length-1;i+=R.level?1:2){const a=R.path[i],b=R.path[i+1],l=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=-(b.z-a.z)/l,nz=(b.x-a.x)/l;for(const s of[-1,1]){const q=r();if(q<.45){const d=R.hw+(R.level?1.2:.6)+r()*1.1;reed(a.x+nx*s*d,a.z+nz*s*d)}else if(q<.8){const d=R.hw*(.75+r()*.5);stone(a.x+nx*s*d,a.z+nz*s*d)}}}
 for(const L of W.LAKES)if(L.isle&&!L.ih){const x=L.x-1.1,z=L.z-.6,y=W.H(x,z);for(let k=0;k<6;k++)deco('c',x+k*k*.035,y+.35+k*.72,z,.34-k*.025,.8,.34-k*.025,k%2?'#8a6238':'#7a5530',{rz:-.05*k});const tx=x+1.05,ty=y+4.35;for(let k=0;k<7;k++){const a=k*.898,c=Math.cos(a),n=Math.sin(a);deco('b',tx+c*.8,ty+.1,z+n*.8,1.7,.07,.5,'#4fa84a',{ry:-a,rz:-.15});deco('b',tx+c*2,ty-.35,z+n*2,1.3,.06,.38,'#3f9040',{ry:-a,rz:-.7})}for(let k=0;k<3;k++)deco('s',tx+Math.cos(k*2.1)*.28,ty-.18,z+Math.sin(k*2.1)*.28,.34,.36,.34,'#6a4526')}   // a palm on every island
 for(const R of W.RIVERS)for(const f of R.fordAt)for(let k=0;k<14;k++){const a=r()*6.283,d=r()*6;stone(f.x+Math.cos(a)*d,f.z+Math.sin(a)*d)}   // the gravel fords
}
export class Wet{
 constructor(scene,lo){
  this.g=new THREE.Group();scene.add(this.g);this.t=0;this.jumps=[];this.fishT=2;this.mist=0;
  const r=mulberry32(5151),M=c=>new THREE.MeshLambertMaterial({color:c,flatShading:true}),B=new THREE.BoxGeometry(1,1,1),put=(g,geo,m,x,y,z,sx,sy,sz,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(0,ry,rz);g.add(o);return o};
  // lily pads, some with a flower
  const pads=[],fl=[],wat=(x,z)=>W.H(x,z)<-.35;for(const L of W.LAKES)for(let c=0;c<(lo?4:8);c++){const a=r()*6.283,d=L.r*(.45+r()*.4),X=L.x+Math.cos(a)*d,Z=L.z+Math.sin(a)*d;for(let k=0;k<6;k++){const x=X+(r()-.5)*4,z=Z+(r()-.5)*4;if(!wat(x,z))continue;pads.push([x,z,.45+r()*.5,r()*6]);if(r()<.3)fl.push([x,z,r()<.5?'#ff9ac8':'#ffffff'])}}
  const pg=new THREE.CircleGeometry(1,11,.35,5.6);pg.rotateX(-Math.PI/2);const pi=new THREE.InstancedMesh(pg,new THREE.MeshLambertMaterial({color:'#4f9f4a',side:THREE.DoubleSide}),Math.max(1,pads.length)),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);pads.forEach((p,i)=>{q.setFromAxisAngle(up,p[3]);m4.compose(new THREE.Vector3(p[0],.07+i%5*.006,p[1]),q,new THREE.Vector3(p[2],1,p[2]));pi.setMatrixAt(i,m4)});pi.count=pads.length;pi.frustumCulled=false;this.g.add(pi);
  const fg=new THREE.ConeGeometry(.22,.24,6);fg.rotateX(Math.PI);const fi=new THREE.InstancedMesh(fg,new THREE.MeshLambertMaterial({color:'#ffffff'}),Math.max(1,fl.length)),c=new THREE.Color();fl.forEach((f,i)=>{m4.makeTranslation(f[0],.22,f[1]);fi.setMatrixAt(i,m4);fi.setColorAt(i,c.set(f[2]))});fi.count=fl.length;fi.frustumCulled=false;this.g.add(fi);
  // rowboats at the jetties
  this.boats=[];const hull=['#c8452e','#2f7fc0','#e8b04a','#4f9a5a','#b05aa0'];W.JETTIES.forEach((j,i)=>{const b=new THREE.Group(),m=M(hull[i%5]),wd=M('#9a6a40');put(b,B,wd,0,.12,0,1.15,.1,2.9);for(const s of[-1,1]){put(b,B,m,s*.66,.36,0,.12,.5,3.0,0,-s*.2);put(b,B,M('#f4efe2'),s*.72,.6,0,.16,.07,3.1)}put(b,B,m,0,.36,-1.62,1.2,.5,.14);put(b,B,m,0,.38,1.7,.8,.54,.14);for(const z of[-.7,.6])put(b,B,wd,0,.4,z,1.25,.07,.34);for(const s of[-1,1])put(b,B,wd,s*.95,.62,.1,1.5,.06,.08,s*.5,s*.12);bakeGroup(b,{flatShading:true});const g=b;g.position.set(j.x+1.9,0,j.z+1.2);g.rotation.y=i*1.3;this.g.add(g);this.boats.push(g)});
  // ducks paddle in slow circles, a mother and her young
  this.ducks=[];W.LAKES.forEach((L,i)=>{const n=lo?2:4;for(let k=0;k<n;k++){const s=k?.55:1,d=new THREE.Group(),bd=M(k?'#ffe27a':i%2?'#ffffff':'#8a6a4a'),hd=M(k?'#ffe27a':i%2?'#ffffff':'#2f7a4a');const S=new THREE.SphereGeometry(.5,8,6);put(d,S,bd,0,.12,0,.62,.42,.95);put(d,S,hd,0,.5,-.38,.36,.38,.38);put(d,B,M('#ff9a2a'),0,.46,-.62,.16,.07,.2);put(d,B,bd,0,.3,.46,.2,.2,.18);bakeGroup(d,{flatShading:true});const g=d;g.scale.setScalar(s);this.g.add(g);this.ducks.push({g,L,k,R:L.r*(.56+.06*(i%3)),a:i*1.7})}});
  // a red buoy off every creek mouth
  this.buoys=[];for(const R of W.RIVERS){if(!R.level)continue;const p=R.path[R.path.length-1];if(W.H(p.x,p.z)>-1)continue;const b=new THREE.Group();put(b,new THREE.CylinderGeometry(.5,.8,.7,10),M('#d8322a'),0,.2,0,1,1,1);put(b,new THREE.CylinderGeometry(.12,.4,1.2,8),M('#ffffff'),0,1.1,0,1,1,1);put(b,new THREE.SphereGeometry(.2,8,6),new THREE.MeshBasicMaterial({color:'#ffe27a'}),0,1.8,0,1,1,1);b.position.set(p.x,0,p.z);this.g.add(b);this.buoys.push(b)}
  // fish that jump
  const F=new THREE.Group();put(F,new THREE.SphereGeometry(.5,8,6),M('#7fb8d8'),0,0,0,.26,.36,.95);put(F,new THREE.ConeGeometry(.3,.4,4),M('#4f86b0'),0,0,.6,.3,1,1).rotation.x=-Math.PI/2;F.visible=false;scene.add(F);this.fish=F;this.fj=null;
  // where the river falls steepest
  const R=W.RIVERS[1];this.falls=[];for(let i=1;i<R.path.length;i++){const l=Math.hypot(R.path[i].x-R.path[i-1].x,R.path[i].z-R.path[i-1].z);if((R.ws[i-1]-R.ws[i])/l>.55)this.falls.push([R.path[i].x,R.ws[i],R.path[i].z])}
 }
 update(dt,cam,fx,play){
  this.t+=dt;const t=this.t,y=W.FLOOD.y;this.g.position.y=y;
  for(let i=0;i<this.boats.length;i++){const b=this.boats[i];b.position.y=Math.sin(t*1.1+i)*.05;b.rotation.z=Math.sin(t*.9+i*2)*.04}
  for(const b of this.buoys){b.position.y=Math.sin(t*1.3+b.position.x)*.12;b.rotation.z=Math.sin(t*1.1+b.position.z)*.12}
  for(const d of this.ducks){const a=d.a+t*.05-d.k*.075,w=1+.05*Math.sin(a*5);d.g.position.set(d.L.x+Math.cos(a)*d.R*w,.02+Math.sin(t*2+d.k)*.03,d.L.z+Math.sin(a)*d.R*w);d.g.rotation.y=-a+Math.PI;}
  // a fish now and then, in the water nearest to you
  if(this.fj){const j=this.fj;j.t+=dt;const u=j.t/j.T;if(u>=1){this.fish.visible=false;this.fj=null;fx.ring(new THREE.Vector3(j.x+j.dx*j.T,y+.05,j.z+j.dz*j.T),1.2,'#eafcff',.5);fx.burst(j.x+j.dx*j.T,y+.1,j.z+j.dz*j.T,9,3,'#e4fbff',.4,8);if(play)play('splash',this.fish.position,.35)}
   else{const vy=j.v-9.8*j.t;this.fish.position.set(j.x+j.dx*j.t,y+j.v*j.t-4.9*j.t*j.t,j.z+j.dz*j.t);this.fish.rotation.set(Math.atan2(vy,2.4),Math.atan2(-j.dx,-j.dz),0,'YXZ')}}
  else if((this.fishT-=dt)<=0){this.fishT=2.5+Math.random()*4;let L=null,bd=130;for(const q of W.LAKES){const d=Math.hypot(q.x-cam.x,q.z-cam.z);if(d<bd){bd=d;L=q}}if(L){const a=Math.random()*6.283,d=L.r*(.3+Math.random()*.4),x=L.x+Math.cos(a)*d,z=L.z+Math.sin(a)*d;if(W.H(x,z)<-1){const v=4.2+Math.random()*1.6,b=Math.random()*6.283;this.fj={x,z,t:0,v,T:v/4.9,dx:Math.cos(b)*2.2,dz:Math.sin(b)*2.2};this.fish.visible=true;fx.burst(x,y+.1,z,8,3,'#e4fbff',.4,8)}}}
  // spray and mist on the falls
  if(this.falls.length&&Math.random()<dt*26){const f=this.falls[Math.random()*this.falls.length|0];if(Math.hypot(f[0]-cam.x,f[2]-cam.z)<120)fx.puff(f[0]+(Math.random()-.5)*6,f[1]+.3,f[2]+(Math.random()-.5)*6,(Math.random()-.5)*1.5,1+Math.random()*1.6,(Math.random()-.5)*1.5,Math.random()<.6?'#f4fdff':'#cfeffa',1.5,1.1,2,.45,.15,.9)}
 }
}
