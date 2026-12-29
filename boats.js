// v100: boats and rafts. They use the car system for seats, damage, snapshots and prompts (their types come after the cars in CAR_TYPES);
// the hulls, how they handle on water, their wakes and where they are moored are here. People on board stay visible.
import * as THREE from 'three';
import * as W from './world.js';
import {bakeGroup} from './bake.js';
import {clamp} from './data.js';
import {PADDLE} from './armory.js';

export const BOAT_N=20;                 // on the map at once
const fwd=y=>[-Math.sin(y),-Math.cos(y)],right=y=>[Math.cos(y),-Math.sin(y)];
const D4=[[-.55,.35],[.55,.35],[-.55,-.95],[.55,-.95]];
// draft: how deep the hull needs the water to be. seatY: where the riders stand above the water line.
export const BOATS=[
 {name:'Raft',boat:'raft',hp:160,vmax:8,acc:6,turn:1.25,drag:.9,hw:1.5,L:1.9,wr:1,draft:.3,seatY:.28,seats:[[0,-1.15],[-.8,.5],[.8,.5],[0,1.1]]},
 {name:'Rowboat',boat:'row',hp:190,vmax:12,acc:8,turn:1.2,drag:.7,hw:.95,L:2.1,wr:1,draft:.4,seatY:.3,seats:[[0,-.5],[0,.6],[0,-1.4],[0,1.35]]},
 {name:'Speedboat',boat:'speed',hp:240,vmax:26,acc:15,turn:1.5,drag:.45,hw:1.15,L:2.7,wr:1,draft:.55,seatY:.42,seats:[[-.45,.1],[.45,.1],[-.45,-1.2],[.45,-1.2]]},
 {name:'Pirate Skiff',boat:'skiff',hp:360,vmax:17,acc:9,turn:.95,drag:.5,hw:1.35,L:3.1,wr:1,draft:.7,seatY:.55,seats:[[0,-2],[-.6,.9],[.6,.9],[0,2.1]]},
 // v105. hover: rides on air, so land and water are the same to it
 {name:'Jet Ski',boat:'jet',hp:130,vmax:33,acc:22,turn:2.1,drag:.5,hw:.62,L:1.65,wr:1,draft:.3,seatY:.5,seats:[[0,-.15],[0,-1.0],[-.75,-.9],[.75,-.9]]},
 {name:'Hovercraft',boat:'hover',hover:1,hp:280,vmax:22,acc:12,turn:1.45,drag:.4,hw:1.6,L:2.4,wr:1,draft:.1,seatY:.75,seats:[[0,.55],[-.85,-.55],[.85,-.55],[0,-.75]]},
 {name:'Giant Duck',boat:'duck',hp:420,vmax:14,acc:8,turn:1.3,drag:.7,hw:1.6,L:2.2,wr:1,draft:.45,seatY:1.0,seats:[[0,-.2],[-.9,-.7],[.9,-.7],[0,-1.35]]}];
// how often each one is moored, and where it shows on the map
const SHARE=[.12,.14,.17,.13,.2,.13,.11];
const M=new Map(),mat=c=>{let m=M.get(c);if(!m)M.set(c,m=new THREE.MeshLambertMaterial({color:c,flatShading:true}));return m};
const B=new THREE.BoxGeometry(1,1,1),C=new THREE.CylinderGeometry(1,1,1,10);
const add=(g,geo,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;g.add(m);return m};
// a hull: stations from bow (-L) to stern (+L), each with a half width and a keel depth
function hull(L,hw,top,keel,col,inner){
 const st=[[-1,.04,.42],[-.72,.55,.12],[-.3,.93,0],[.3,1,0],[1,.86,.08]],v=[],ix=[];
 for(const[z,w,k]of st){const Z=z*L,W2=w*hw,rise=z<-.3?(-.3-z)*.42:0;v.push(-W2,top+rise,Z, -W2*.62,-keel*(1-k)+rise*.3,Z, W2*.62,-keel*(1-k)+rise*.3,Z, W2,top+rise,Z)}
 for(let i=0;i<4;i++){const a=i*4,b=a+4;for(let k=0;k<3;k++)ix.push(a+k,b+k,a+k+1,b+k,b+k+1,a+k+1)}
 ix.push(16,17,18,16,18,19);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);const n=g.toNonIndexed();n.computeVertexNormals();
 const m=new THREE.Mesh(n,new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide,flatShading:true}));m.castShadow=true;return m}
export function makeBoatGroup(id,t){
 const g=new THREE.Group(),h=Math.abs(Math.sin(id*12.9898)*43758.5453)%1,live=new Set(),keep=o=>{o.traverse(q=>live.add(q));return o};let oars=null,flag=null,wheel=null;
 if(t.boat==='jet'){const c=['#ff4a5a','#1ea4e8','#ffd23d','#5ad86a'][h*4|0];
  g.add(hull(1.65,.6,.42,.35,'#f6f8fb'));add(g,B,c,0,.5,-.25,.62,.3,1.7);add(g,B,c,0,.62,-1.05,.5,.22,.6,.35);add(g,B,'#20242c',0,.74,.45,.46,.2,1.15);for(const s of[-1,1]){add(g,B,c,s*.52,.4,.2,.12,.12,2.3);add(g,C,'#20242c',s*.3,.98,-.62,.045,.34,.045,0,0,Math.PI/2)}add(g,C,'#444b55',0,.82,-.6,.05,.4,.05,.4);add(g,C,'#2a2f38',0,.18,1.7,.16,.3,.16,Math.PI/2);add(g,B,'#ffffff',0,.66,-.5,.64,.03,.12);
 }else if(t.boat==='hover'){const c=['#ff7a2a','#3aa0e8','#7ad04a','#c56aff'][h*4|0],sk=new THREE.Mesh(new THREE.TorusGeometry(1,.3,8,22),mat('#23272f'));sk.rotation.x=Math.PI/2;sk.scale.set(1.45,2.25,1.35);sk.position.y=.32;sk.castShadow=true;g.add(sk);add(g,B,c,0,.62,0,2.5,.22,4.1);add(g,B,'#f2f4f8',0,.76,-.1,2.1,.08,3.4);add(g,B,'#9fdcff',0,1.15,-1.25,1.9,.7,.07,-.4);add(g,B,'#20242c',0,.95,-.95,1.1,.35,.3);
  for(const[x,z]of[[0,-.35],[-.85,.75],[.85,.75]]){add(g,B,'#f4f4f4',x,.9,z,.6,.16,.55);add(g,B,'#f4f4f4',x,1.2,z+.27,.6,.55,.12)}for(const s of[-1,1]){const fan=keep(new THREE.Group());fan.position.set(s*.72,1.5,1.95);for(let k=0;k<3;k++)add(fan,B,'#e8ecf4',0,0,0,1.0,.13,.05,0,0,k*1.047);g.add(fan);(flag=flag||[]).push(fan);fan.children.forEach(q=>live.add(q));const r=new THREE.Mesh(new THREE.TorusGeometry(.62,.07,6,18),mat(c));r.position.copy(fan.position);g.add(r);add(g,B,'#3a4050',s*.72,1.0,1.95,.14,.6,.14)}
 }else if(t.boat==='duck'){const y=['#ffd21f','#ffd21f','#ff8ac0','#7fe0ff'][h*4|0],S=new THREE.SphereGeometry(1,16,12);add(g,S,y,0,.75,.1,1.6,.95,2.15);add(g,S,y,0,1.35,1.75,.75,.55,.8,-.5);for(const s of[-1,1])add(g,S,y,s*1.45,1.05,.45,.32,.55,1.15,0,s*.12,0);add(g,S,y,0,2.35,-1.5,.98,.95,.98);add(g,B,'#ff8a1a',0,2.2,-2.55,.95,.16,.65);add(g,B,'#ff7a10',0,2.02,-2.45,.8,.12,.5);for(const s of[-1,1]){add(g,S,'#ffffff',s*.5,2.62,-2.22,.2,.26,.12);add(g,S,'#101018',s*.5,2.62,-2.33,.1,.15,.06)}
  add(g,C,'#ffffff',0,1.52,.3,1.25,.12,1.25);add(g,C,'#ff5a7a',0,1.6,.3,1.12,.05,1.12);
 }else if(t.boat==='raft'){
  const wood=['#9b6b3f','#8a5c34','#a9784a','#7d5230'];for(let i=0;i<7;i++)add(g,C,wood[(i+(h*4|0))%4],(i-3)*.43,.06,((i*37)%5-2)*.05,.22,3.7+((i*13)%3)*.14,.22,Math.PI/2);
  for(const z of[-1.2,0,1.2])add(g,B,'#d8c49a',0,.27,z,3.1,.07,.16);
  for(const x of[-1.35,1.35])for(const z of[-1.5,1.5]){add(g,C,'#d8322a',x,.12,z,.3,.55,.3,0,0,Math.PI/2);add(g,C,'#f4efe2',x,.12,z,.305,.16,.305,0,0,Math.PI/2)}
  add(g,C,'#6a4527',0,1.55,1.55,.07,2.7,.07);flag=keep(add(g,B,h<.5?'#ffd23d':'#1fb5b0',0,2.35,1.05,.03,.85,1.0));
  add(g,B,'#a97848',-.95,.5,-1.2,.55,.45,.55);add(g,C,'#6a7f8f',1.0,.55,-1.25,.24,.55,.24);
 }else{
  const cols={row:['#c8452e','#2f7fc0','#e8b04a','#4f9a5a'],speed:['#ffffff','#1ea4e8','#ffd23d','#e8453c'],skiff:['#6b4426','#5a3820','#7a4f2c','#4a3326']}[t.boat],c=cols[h*4|0],top=t.boat==='skiff'?.85:t.boat==='speed'?.62:.5;
  g.add(hull(t.L,t.hw,top,t.draft+.15,c));
  add(g,B,t.boat==='speed'?'#e9eef2':'#a5764a',0,t.seatY-.08,t.L*.12,t.hw*1.62,.08,t.L*1.6);
  for(const s of[-1,1])add(g,B,t.boat==='speed'?'#1c2f5c':'#e8d8b0',s*t.hw*.95,top+.02,t.L*.18,.12,.1,t.L*1.55);
  if(t.boat==='row'){for(const z of[-.75,.35,1.35])add(g,B,'#b98a58',0,.42,z,1.6,.07,.34);oars=[-1,1].map(s=>{const o=new THREE.Group();o.position.set(s*.95,.55,.1);add(o,C,'#d8b27a',s*.75,-.12,0,.045,1.9,.045,0,0,Math.PI/2);add(o,B,c,s*1.65,-.12,0,.5,.05,.24);g.add(o);keep(o);return o})}
  if(t.boat==='speed'){add(g,B,c,0,.72,-1.5,1.7,.22,1.5,.07);add(g,B,'#9fdcff',0,1.05,-.72,1.7,.5,.06,-.5);add(g,B,'#1c2f5c',0,.8,-.45,1.5,.3,.3);for(const s of[-1,1]){add(g,B,'#f4f4f4',s*.45,.6,.35,.62,.16,.6);add(g,B,'#f4f4f4',s*.45,.92,.62,.62,.6,.14)}add(g,B,'#f4f4f4',0,.6,1.45,1.6,.18,.6);
   add(g,B,'#23262c',0,.72,2.85,.55,.8,.5);add(g,B,c,0,1.16,2.85,.58,.14,.54);add(g,C,'#444b55',0,.05,2.9,.09,.9,.09)}
  if(t.boat==='skiff'){add(g,C,'#5a3a20',0,2.6,-.35,.1,4.2,.1);add(g,C,'#5a3a20',0,3.7,-.35,.06,2.7,.06,0,0,Math.PI/2);flag=keep(add(g,B,'#f0e8d4',0,2.75,-.38,2.5,1.8,.05));
   const c2=document.createElement('canvas');c2.width=128;c2.height=96;const x=c2.getContext('2d');x.fillStyle='#efe6d0';x.fillRect(0,0,128,96);x.fillStyle='#c8372a';x.fillRect(0,0,128,14);x.fillRect(0,82,128,14);x.strokeStyle='#23303c';x.lineWidth=8;x.lineCap='round';x.beginPath();x.arc(64,34,8,0,7);x.moveTo(64,42);x.lineTo(64,72);x.moveTo(48,50);x.lineTo(80,50);x.moveTo(42,60);x.quadraticCurveTo(64,84,86,60);x.stroke();const tx=new THREE.CanvasTexture(c2);tx.colorSpace=THREE.SRGBColorSpace;flag.material=new THREE.MeshLambertMaterial({map:tx,side:THREE.DoubleSide});
   add(g,C,'#2a2d33',0,1.12,-2.35,.2,1.1,.2,Math.PI/2-.12);add(g,B,'#7a4f2c',0,.85,-2.2,.6,.3,.7);
   wheel=keep(new THREE.Group());for(let k=0;k<4;k++)add(wheel,B,'#a5764a',0,0,0,.9,.06,.06,0,0,k*Math.PI/4);wheel.children.forEach(q=>live.add(q));wheel.position.set(0,1.35,1.55);g.add(wheel);add(g,B,'#6a4527',0,.95,1.62,.14,.8,.14);add(g,B,'#ffe9a8',0,1.5,2.95,.26,.34,.26)}
 }
 const flame=new THREE.Group();flame.visible=false;for(let i=0;i<3;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(.45,1.4,6),new THREE.MeshBasicMaterial({color:i===1?'#ffd23d':'#ff7a2b',transparent:true,opacity:.9}));f.position.set((i-1)*.5,1.1,.6);flame.add(f)}g.add(flame);keep(flame);
 bakeGroup(g,{keep:o=>live.has(o)});
 return{g,flame,beams:null,wheels:[],tails:[],boat:{oars,flag,wheel}}}

const F=W.FLOOD;
const afloat=(x,z,d)=>W.H(x,z)<F.y-d;
const pick=()=>{let q=Math.random(),i=0;while(i<SHARE.length-1&&(q-=SHARE[i])>0)i++;return i};
// host: moor a boat in the shallows somewhere near land
// near: {x,z}: somewhere within reach of this person (the flood sends help)
export function spawnBoat(G,TYPES,near){
 const cars=TYPES.length-BOATS.length;
 for(let i=0;i<220;i++){const a=Math.random()*6.283,r=near?14+Math.random()*46:60+Math.sqrt(Math.random())*(W.ISL+20),x=(near?near.x:0)+Math.cos(a)*r,z=(near?near.z:0)+Math.sin(a)*r,h=W.H(x,z);
  if(h>F.y-1||h<F.y-3.2)continue;
  let shore=false;for(let k=0;k<8&&!shore;k++){const b=k*.785;if(W.H(x+Math.cos(b)*9,z+Math.sin(b)*9)>F.y+.2)shore=true}if(!shore)continue;
  if(W.blocked(x,F.y+.1,z,2.6,1.6,.2)||W.deckAt(x,z)!==null)continue;
  let bad=false;for(const c of G.cars.values())if(Math.hypot(c.x-x,c.z-z)<(c.spec.boat?near?9:42:8)){bad=true;break}if(bad)continue;
  for(const e of G.list)if(e.alive&&Math.hypot(e.pos.x-x,e.pos.z-z)<(near?7:35)){bad=true;break}if(bad)continue;
  const type=cars+pick();if(BOATS[type-cars].draft>F.y-h-.3)continue;
  const c=G.spawnCar(G.carSeq=(G.carSeq||0)+1,x,z,Math.random()*6.283,type);c.y=c.ty=F.y;return true}
 return false}
// step off: onto the nearest dry spot if there is one close by, otherwise over the side
export function boatExit(c,i,s){
 if(c.spec.hover&&W.H(c.x,c.z)>F.y-.3){const r=right(c.yaw);for(const d of[2.7,-2.7,3.6,-3.6]){const x=c.x+r[0]*d*s,z=c.z+r[1]*d*s,h=W.H(x,z);if(Math.abs(h-W.H(c.x,c.z))<2&&!W.blocked(x,h+.15,z,.35,1.4,.3))return{x,y:h+.05,z}}}
 let best=null;for(let k=0;k<20;k++)for(const d of[2.6,3.8,5]){const a=k*.314,x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d,dk=W.deckAt(x,z),h=dk!==null&&dk<F.y+2.2?dk:W.H(x,z);if(h<F.y-.5||h>F.y+2.2||W.blocked(x,h+.15,z,.35,1.4,.3))continue;if(!best||d<best.d)best={x,y:h+.05,z,d}}
 if(best)return best;const r=right(c.yaw),q=c.spec.hw+1;return{x:c.x+r[0]*s*q,y:Math.max(F.y-.9,W.H(c.x+r[0]*s*q,c.z+r[1]*s*q)),z:c.z+r[1]*s*q}}
export function driveBoat(G,c,dt){
 const S=c.spec,drv=G.ents.get(c.seats[0]);let inp=c.inp;if(drv&&drv===G.me&&G.role!=='client')inp=G.carLocalInput();if(!drv)inp={th:0,st:0,br:0};
 const pd=drv&&drv.inv&&drv.inv[drv.cur],PK=pd&&pd.k==='w'&&pd.w===PADDLE?1.28:1;   // v106: somebody with a paddle rows along
 const th=clamp(inp.th||0,-1,1),st=clamp(inp.st||0,-1,1),wet=!!S.hover||afloat(c.x,c.z,S.draft*.6);
 let v=c.v;v+=th*(th>0?S.acc*PK*PK*(1-.55*clamp(v/(S.vmax*PK),0,1)):S.acc*.55)*dt*(wet?1:.25);v-=v*(S.drag*(Math.abs(th)>.1?.35:1)+(inp.br?1.6:0)+(wet?0:4))*dt;v=clamp(v,-S.vmax*.3,S.vmax*PK);
 const sp=Math.abs(v);c.yr=(c.yr||0)+(-st*Math.sign(v||1)*S.turn*clamp(sp/5,S.boat==='speed'?0:.35*Math.abs(th),1)-(c.yr||0))*Math.min(1,dt*2.6);c.yaw+=c.yr*dt;
 c.lat=(c.lat||0)-c.yr*v*.55*dt;c.lat-=c.lat*Math.min(1,1.5*dt);      // water holds a hull far less than a road holds a tyre
 const f=fwd(c.yaw),r=right(c.yaw),nx=c.x+(f[0]*v+r[0]*c.lat)*dt,nz=c.z+(f[1]*v+r[1]*c.lat)*dt,s2=v<0?-1:1,bx=nx+f[0]*S.L*.7*s2,bz=nz+f[1]*S.L*.7*s2;
 const wall=W.blocked(nx,c.y+.15,nz,1.15,.75,.3)||W.blocked(bx,c.y+.15,bz,.7,.75,.3)||Math.hypot(nx,nz)>W.HALF-12,beach=S.hover?Math.max(W.H(bx,bz),F.y)-Math.max(W.H(c.x,c.z),F.y)>S.L*.75:!afloat(bx,bz,S.draft*.5)&&W.H(bx,bz)>=W.H(c.x,c.z)-.02;
 if(wall||beach){const q=Math.hypot(v,c.lat);if(q>9){if(wall)c.hp-=q*1.6;G.emit({k:'vfx',t:wall?'carcrash':'carbump',x:bx,y:c.y+.5,z:bz});G.emit({k:'snd',n:wall?'clang':'land',p:[c.x,c.y,c.z]})}v*=wall?-.3:-.08;c.lat*=.2}else{c.x=nx;c.z=nz}
 c.v=v;const lvl=S.hover?Math.max(F.y,W.H(c.x,c.z),W.H(c.x+f[0]*1.6,c.z+f[1]*1.6))+.12:Math.max(F.y,W.H(c.x,c.z)+S.draft*.5);c.y+=(lvl-c.y)*Math.min(1,dt*(S.hover?9:5));c.floating=wet;c.air=false;
 // the hull rams swimmers; anybody else is pushed aside
 for(const t of G.list){if(!t.alive||t.knocked||t.drop||t.car>=0||t.carAnim||Math.abs(t.pos.y-c.y)>1.8)continue;const dx=t.pos.x-c.x,dz=t.pos.z-c.z,d=Math.hypot(dx,dz);
  if(d<S.L*.75&&sp>8&&!(c.hitT.get(t.id)>G.t)){c.hitT.set(t.id,G.t+.9);G.damage(t,S.boat==='duck'?12:clamp(sp*2.4,18,70),drv||null,-20);G.emit({k:'st',i:t.id,s:'kb',vx:f[0]*v*(S.boat==='duck'?1.7:.8),vy:S.boat==='duck'?13:7,vz:f[1]*v*(S.boat==='duck'?1.7:.8)},t.id);G.emit({k:'vfx',t:'carhit',x:t.pos.x,y:t.pos.y+1,z:t.pos.z})}}
 c.seats.forEach((sid,i)=>{if(sid===-1)return;const e=G.ents.get(sid);if(!e||!e.alive||e.knocked||e.drop){c.seats[i]=-1;if(e){e.car=-1;e.seat=-1}return}
  e.car=c.id;e.seat=i;const[px,pz]=G.seatPos(c,i),y=c.y+S.seatY;e.pos.set(px,y,pz);e.vel.set(0,0,0);if(e.tgt){e.tgt.x=px;e.tgt.y=y;e.tgt.z=pz}});
 if(c.hp<=c.maxHp*.36)c.burn=true;if(c.hp<=0)G.carExplode(c,drv)}
const tv=new THREE.Vector3();
// everywhere, every frame: bobbing, planing, leaning into turns, oars, sails and the wake
export function boatVis(G,c,dt,yr,acc){
 const S=c.spec,t=G.t,k=Math.min(1,dt*4),q=clamp(Math.abs(c.v)/S.vmax,0,1),b=c.group.userData.bt||(c.group.userData.bt={row:0,w:0,s:0}),P=c.group.children;
 c.pitch+=((S.boat==='speed'||S.boat==='jet'?.17*q*(1.15-q*.4):S.hover?-.05*q:.05*q)+acc*.006+Math.sin(t*1.5+c.id)*.025-c.pitch)*k;c.roll+=(yr*(S.boat==='jet'?.34:S.boat==='speed'?.16:.08)*(.3+q)+Math.sin(t*1.15+c.id*2)*.035-c.roll)*k;
 c.group.position.set(c.x,c.y+Math.sin(t*1.7+c.id)*.05+q*(S.boat==='speed'?.2:S.boat==='jet'?.22+.16*Math.abs(Math.sin(t*5.2)):0)+(S.hover?Math.sin(t*31)*.012:0),c.z);c.group.rotation.set(c.pitch,c.yaw,c.roll,'YXZ');c.group.visible=true;
 c.flame.visible=c.burn;if(c.burn)c.flame.scale.y=.7+Math.random()*.6;
 const X=c.boat;if(X){if(X.oars){b.row+=dt*(1.2+Math.abs(c.v)*.75)*(Math.abs(c.v)>.4?1:0);X.oars.forEach((o,i)=>{const s=i?1:-1;o.rotation.set(0,s*Math.sin(b.row)*.55,-s*(.12+.2*Math.max(0,Math.cos(b.row))))})}
  if(S.hover){for(const o of X.flag)o.rotation.z+=dt*(8+q*40);if(q>.04||c.seats[0]!==-1){b.d=(b.d||0)-dt;if(b.d<=0){b.d=.06;const a=Math.random()*6.283,gr=W.H(c.x,c.z)>F.y-.2;G.fx.puff(c.x+Math.cos(a)*1.7,c.y+.1,c.z+Math.sin(a)*2.2,Math.cos(a)*4,.5,Math.sin(a)*4,gr?'#d9cba6':'#f2fcff',.6,.4,2.2,.5,.1,1.6)}}}
  else if(X.flag){X.flag.rotation.y=S.boat==='raft'?Math.sin(t*3+c.id)*.22:0;X.flag.scale.z=S.boat==='skiff'?.05+q*.5:1}if(X.wheel)X.wheel.rotation.z+=yr*dt*2.5}
 const cam=G.camera.position;if(q<.06||S.hover&&W.H(c.x,c.z)>F.y-.2||Math.hypot(c.x-cam.x,c.z-cam.z)>110)return;const f=fwd(c.yaw),r=right(c.yaw),sg=c.v<0?-1:1;
 b.w-=dt;if(b.w<=0){b.w=S.boat==='speed'||S.boat==='jet'?.035:.075;
  for(const s of[-1,1]){const x=c.x-f[0]*S.L*.9*sg+r[0]*s*S.hw*.8,z=c.z-f[1]*S.L*.9*sg+r[1]*s*S.hw*.8;G.fx.puff(x,c.y+.12,z,r[0]*s*(1+q*2.5),.4+q*1.4,r[1]*s*(1+q*2.5),'#f2fcff',.9+q*.5,.35+q*.35,2.2,.75,.25,1.2)}
  if(q>.35){const x=c.x+f[0]*S.L*.7*sg,z=c.z+f[1]*S.L*.7*sg;for(const s of[-1,1])G.fx.emit(x+r[0]*s*.6,c.y+.2,z+r[1]*s*.6,r[0]*s*(2+4*q)+f[0]*c.v*.4,2+3*q,r[1]*s*(2+4*q)+f[1]*c.v*.4,'#e4fbff',.6,9,.2,-.1,.3,.9)}
  if(S.boat==='speed'||S.boat==='jet')G.fx.puff(c.x-f[0]*3,c.y+.2,c.z-f[1]*3,-f[0]*3,1.5+q*3,-f[1]*3,'#ffffff',.7,.5,2,.8,.6,1)}
 b.s-=dt;if(b.s<=0&&S.boat==='speed'&&q>.1){b.s=.55;tv.set(c.x,c.y,c.z)}}
