// v96: details for the island. World.js still builds the solid walls, floors and roofs; this file dresses them, so nothing here blocks a bullet or a player:
// window frames, sills, shutters and flower boxes, door frames, porches, lamps, roof edges, chimneys and vents, garden fences, hedges and paths.
// Everything is one box or cylinder shape, drawn in batches by map square. When a building falls down its details go with it.
// It also builds Shipwreck Bay: the solid deck and steps are in world.js, the ship itself (the one from the season intro) is drawn here.
import * as THREE from 'three';
import * as W from './world.js';
import {makeShip,put} from './cutset.js';
import {bakeGroup} from './bake.js';
import {mulberry32} from './data.js';
import {DECO} from './interior.js';
import {surfMat,packKind,K} from './surf.js';

const CELL=150;
export function dressWorld(scene,lo){
 const L0=DECO.slice();let bid=-1,own=null;
 const box=(x,y,z,sx,sy,sz,c,ry=0,k=0)=>L0.push({s:'b',x,y,z,sx,sy,sz,c,k,ry,rx:0,rz:0,own,bid,near:false}),cyl=(x,y,z,r,h,c)=>L0.push({s:'c',x,y,z,sx:r*2,sy:h,sz:r*2,c,k:0,ry:0,rx:0,rz:0,own,bid,near:false});
 const WH='#f7f3e8',DK='#4a3a30',MT='#8d97a5',trims=[WH,WH,'#5a4636','#3d5a72'],shut=['#3f7d6a','#4a6fa8','#a8483f','#7a5a9a','#c98a3a','#5a8a45'],aw=[['#e0483f','#ffffff'],['#2f86c8','#ffffff'],['#3a9a5a','#fff3d0'],['#e8a52a','#ffffff']];
 for(const b of W.BLD){
  bid=b.id;const r=mulberry32(4001+b.id*97),x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0===undefined?W.H(b.x,b.z):b.y0,top=b.top,cx=(x0+x1)/2,cz=(z0+z1)/2,tall=top-y0>8,tr=tall?'#dfe3ea':trims[(r()*4)|0],sh=shut[(r()*shut.length)|0],house=!tall&&(b.style==='home'||b.style==='cabin'||!b.style&&(x1-x0)*(z1-z0)<170);
  const A=aw[(r()*aw.length)|0];
  // openings: o = {ax:'x'|'z', at, s, e, y0, y1}
  for(const o of b.open||[]){
   own=b.parts.find(q=>q.vi!==undefined&&!q.sup&&(o.ax==='x'?Math.abs((q.z0+q.z1)/2-o.at)<.02&&Math.abs(q.x1-o.s)<.02:Math.abs((q.x0+q.x1)/2-o.at)<.02&&Math.abs(q.z1-o.s)<.02)&&q.y0<o.y0+.1&&q.y1>o.y1-.1)||null;
   const X=o.ax==='x',n=o.at<(X?cz:cx)?-1:1,p=o.at+n*.25,m=(o.s+o.e)/2,w=o.e-o.s,h=o.y1-o.y0,ym=(o.y0+o.y1)/2;
   const at=(a,y,d,wa,hy,wd,c,k=0)=>X?box(a,y,p+n*d,wa,hy,wd,c,0,k):box(p+n*d,y,a,wd,hy,wa,c,0,k);
   if(o.door&&w>3){for(const q of[-1,1]){at(m+q*(w/2+w*.26),ym,.12,w*.5,h,.12,'#9c3226',K.board);for(const e of[-1,1])at(m+q*(w/2+w*.26),ym,.2,w*.5*1.1,.14,.05,'#f4efe2');at(m+q*(w/2+w*.26),y0+.2,.2,w*.48,.16,.05,'#f4efe2');at(m+q*(w/2+w*.26),o.y1-.12,.2,w*.48,.16,.05,'#f4efe2')}at(m,o.y1+.16,.1,w*2.1,.2,.2,'#4a3a30');continue}
   if(o.door){
    at(o.s-.12,ym+.04,0,.24,h+.2,.2,tr);at(o.e+.12,ym+.04,0,.24,h+.2,.2,tr);at(m,o.y1+.12,0,w+.5,.26,.24,tr);
    at(m,y0+.06,.75,w+.9,.12,1.5,'#b9b2a4');
    if(tall||r()<.45){for(let k=0;k<6;k++)at(m-(w+1.2)/2+(k+.5)*(w+1.2)/6,o.y1+.42,.62,(w+1.2)/6+.01,.1,1.3,A[k%2])}
    else{at(m,o.y1+.4,.7,w+1.3,.14,1.6,tr);for(const q of[-1,1])at(m+q*(w/2+.5),y0+(o.y1-y0+.35)/2,1.35,.14,o.y1-y0+.35,.14,tr)}
    at(o.e+.55,o.y1-.45,.05,.16,.3,.16,'#ffe9a0');
   }else{
    at(m,o.y1+.07,0,w+.3,.14,.16,tr);at(m,o.y0-.07,.06,w+.4,.14,.3,tr);at(o.s-.06,ym,0,.13,h,.14,tr);at(o.e+.06,ym,0,.13,h,.14,tr);
    if(!tall){if(r()<.75)for(const q of[-1,1]){const a=q<0?o.s-.4:o.e+.4;at(a,ym,0,.5,h+.05,.09,sh);for(let k=0;k<3;k++)at(a,o.y0+h*(k+.5)/3,.04,.36,.07,.06,'#ffffff')}
     if(r()<.4){at(m,o.y0-.26,.24,w*.9,.26,.36,'#8a5a34');for(let k=0;k<4;k++)at(o.s+w*(.16+k*.225),o.y0-.02,.24,.24,.26,.26,['#ff6b9a','#ffd23d','#ffffff','#ff8a4c'][(k+b.id)%4]);at(m,o.y0-.1,.24,w*.86,.12,.34,'#4f9a45')}}
    else if(r()<.13){at(m,o.y0-.34,.4,.95,.5,.62,'#cfd5de');at(m,o.y0-.34,.72,.66,.34,.03,MT)}}}
  own=null;
  // the roof edge, and what stands on the roof (kept low, near the edges)
  const e=.32;if(!b.roof)for(const[x,z,sx,sz]of[[cx,z0-e,x1-x0+.9,.18],[cx,z1+e,x1-x0+.9,.18],[x0-e,cz,.18,z1-z0+.9],[x1+e,cz,.18,z1-z0+.9]])box(x,top-.16,z,sx,.42,sz,tall?'#c4cad4':tr);
  if(tall){for(let k=0;k<3;k++){const x=x0+1.4+r()*(x1-x0-2.8),z=r()<.5?z0+1.1:z1-1.1;box(x,top+.32,z,1.3,.64,1,'#cfd5de');box(x,top+.66,z,.8,.05,.7,MT)}if(r()<.6){const x=x1-1,z=z0+1;cyl(x,top+1.7,z,.05,3.4,'#6a7280');box(x,top+2.6,z,1,.05,.05,'#6a7280');box(x,top+3.1,z,.6,.05,.05,'#6a7280')}
   for(let y=y0+3.3;y<top-2;y+=3.4)for(const[x,z,sx,sz]of[[cx,z0-.24,x1-x0+.2,.1],[cx,z1+.24,x1-x0+.2,.1],[x0-.24,cz,.1,z1-z0+.2],[x1+.24,cz,.1,z1-z0+.2]])box(x,y,z,sx,.16,sz,'#d5dae2')}
  else if(b.roof&&house){const ax=x1-x0>=z1-z0,x=ax?x0+1.2:x0+(x1-x0)*.28,z=ax?z0+(z1-z0)*.28:z0+1.2,h=b.roof+.9;box(x,top+h/2-.1,z,.85,h,.85,'#a4553f',0,K.brick);box(x,top+h-.08,z,1.05,.16,1.05,'#e8e2d4');cyl(x,top+h+.12,z,.2,.3,'#6a3a2c')}
  // gardens round the houses, with a gap in front of the door
  if(house&&b.door){const g=2.6+r()*.8,d=b.door,H=W.H,fence=r()<.55;const run=(ax,at,s,q)=>{const n=Math.floor((q-s)/(fence?.62:1.25));for(let i=0;i<=n;i++){const a=s+(q-s)*i/n,x=ax==='x'?a:at,z=ax==='x'?at:a;if(Math.hypot(x-d[0],z-d[1])<2.1||W.roadDist(x,z)<4.2)continue;const y=H(x,z);if(Math.abs(y-y0)>1.1)continue;
     if(fence){box(x,y+.4,z,ax==='x'?.16:.07,.86,ax==='x'?.07:.16,'#ffffff');if(i<n)box(x+(ax==='x'?.31:0),y+.5,z+(ax==='x'?0:.31),ax==='x'?.62:.05,.09,ax==='x'?.05:.62,'#eef0f2')}else box(x,y+.36,z,1.3,.8+r()*.16,.85,i%2?'#4f9a45':'#5aa84f',ax==='x'?0:Math.PI/2)}};
   const side=r()<.5;run('x',z0-g,x0-g,x1+g);if(side)run('x',z1+g,x0-g,x1+g);run('z',x0-g,z0-g,z1+g);if(!side)run('z',x1+g,z0-g,z1+g);
   const dx=Math.sign(d[0]-cx)*(Math.abs(d[0]-cx)>Math.abs(d[1]-cz)?1:0),dz=dx?0:Math.sign(d[1]-cz);for(let k=0;k<5;k++){const x=d[0]+dx*(k*1.05-.6)+(r()-.5)*.3,z=d[1]+dz*(k*1.05-.6)+(r()-.5)*.3;if(W.roadDist(x,z)>3.6)box(x,H(x,z)+.02,z,.95,.1,.8,k%2?'#cfc8ba':'#bdb5a5',r()*.5)}
   {const x=d[0]+dx*2.6+dz*1.5,z=d[1]+dz*2.6+dx*1.5,y=H(x,z);if(W.roadDist(x,z)>3.6){box(x,y+.5,z,.09,1,.09,DK);box(x,y+1.08,z,.3,.28,.5,'#d8432f',dx?0:Math.PI/2);box(x,y+1.26,z,.05,.2,.05,'#ffd23d')}}}
 }
 bid=-1;
 // benches, planters and bins in the middle of the busy places
 for(const p of W.POIS){if(!/city|town|suburb|resort|mall|apartments|tower|hotel/.test(p.type))continue;const r=mulberry32(900+Math.round(p.x*3+p.z));let n=0;for(let t=0;t<90&&n<(p.type==='city'?16:9);t++){const a=r()*6.283,q=Math.sqrt(r())*p.r*.85,x=p.x+Math.cos(a)*q,z=p.z+Math.sin(a)*q;if(W.roadDist(x,z)<4.5||W.overlapsSolid(x-1.3,W.H(x,z)+.2,z-1.3,x+1.3,W.H(x,z)+2,z+1.3))continue;n++;const y=W.H(x,z),k=n%3;
   if(k===0){box(x,y+.45,z,1.9,.1,.6,'#b0733f');box(x,y+.8,z-.28,1.9,.42,.08,'#b0733f');for(const s of[-.75,.75])box(x+s,y+.22,z,.1,.44,.5,'#3a4250')}
   else if(k===1){box(x,y+.3,z,1.3,.6,1.3,'#c9c1b0');box(x,y+.66,z,1.1,.14,1.1,'#5a4030');for(let i=0;i<5;i++)box(x+(r()-.5)*.8,y+.88,z+(r()-.5)*.8,.32,.36,.32,['#ff6b9a','#ffd23d','#5aa84f','#5aa84f','#ffffff'][i])}
   else{cyl(x,y+.45,z,.3,.9,'#3f7d6a');cyl(x,y+.93,z,.34,.08,'#2c3a40')}}}
 // draw it all: one batch per map square and shape. Rooms go in smaller squares that are only drawn when you are near.
 const prism=()=>{const g=new THREE.BufferGeometry(),t=[[-.5,0],[.5,0],[0,1]],v=[],tri=(...p)=>{for(const q of p)v.push(...q)};const f=t.map(q=>[q[0],q[1],.5]),b=t.map(q=>[q[0],q[1],-.5]);tri(f[0],f[1],f[2]);tri(b[1],b[0],b[2]);for(const[i,j]of[[1,2],[2,0],[0,1]])tri(f[j],f[i],b[i],f[j],b[i],b[j]);g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return g};
 const leaf=()=>{const g=new THREE.IcosahedronGeometry(.5,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+.12*Math.sin(x*19+y*11)*Math.cos(z*17);a.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g};
 const G={b:new THREE.BoxGeometry(1,1,1),c:new THREE.CylinderGeometry(.5,.5,1,12),s:new THREE.SphereGeometry(.5,9,6),n:new THREE.CylinderGeometry(.28,.5,1,10),p:prism(),q:new THREE.ConeGeometry(.7071,1,4).rotateY(Math.PI/4),o:new THREE.ConeGeometry(.5,1,10),l:leaf()};
 const mat=surfMat({side:THREE.DoubleSide}),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),eu=new THREE.Euler(),ps=new THREE.Vector3(),sc=new THREE.Vector3(),col=new THREE.Color(),up=new THREE.Vector3(0,1,0),zero=new THREE.Matrix4().makeScale(0,0,0),byB=new Map(),byP=new Map(),all=[],batches=[],outer=new Map();
 const mtx=e=>{q.setFromAxisAngle(up,e.ry);if(e.rx||e.rz)q.multiply(q2.setFromEuler(eu.set(e.rx,0,e.rz)));return m4.compose(ps.set(e.x,e.y,e.z),q,sc.set(e.sx,e.sy,e.sz))};
 const push=(m,k,v)=>{let a=m.get(k);if(!a)m.set(k,a=[]);a.push(v)};
 {const cells=new Map();for(const e of L0){const mid=!e.near&&Math.max(e.sx,e.sy,e.sz)<1.5&&e.s!=='l',C=e.near?46:mid?75:CELL,k=(e.near?'i':mid?'m':'o')+e.s+Math.floor(e.x/C)+','+Math.floor(e.z/C);push(cells,k,e)}
  for(const[k,L]of cells){const near=k[0]==='i',mid=k[0]==='m',im=new THREE.InstancedMesh(G[k[1]],mat,L.length);let ax=0,az=0;L.forEach((e,i)=>{im.setMatrixAt(i,mtx(e));im.setColorAt(i,packKind(col.set(e.c),e.k));ax+=e.x;az+=e.z;const it=[im,i,m4.clone()];if(e.own)push(byP,e.own,it);if(e.bid>=0){push(byB,e.bid,it);if(!near)push(outer,e.bid,e)}if(e.own||e.bid>=0)all.push(it)});im.castShadow=!near&&!mid&&!lo;im.receiveShadow=true;im.matrixAutoUpdate=false;im.computeBoundingSphere();scene.add(im);batches.push({im,near,mid,x:ax/L.length,z:az/L.length})}}
 const hideList=l=>{if(l)for(const[im,i]of l){im.setMatrixAt(i,zero);im.instanceMatrix.needsUpdate=true}};
 W.hooks.hide=b=>hideList(byP.get(b));W.hooks.restore=()=>{for(const[im,i,m]of all)im.setMatrixAt(i,m);for(const b of batches)b.im.instanceMatrix.needsUpdate=true;state.clear()};
 // Shipwreck Bay
 const S=W.WRECK,w=new THREE.Group();const ship=makeShip();ship.position.set(S.x,S.y,S.z);ship.rotation.z=.035;scene.add(ship);
 {const wd=new THREE.MeshLambertMaterial({color:'#9a6a40'}),dk=new THREE.MeshLambertMaterial({color:'#5a3a22'}),gd=new THREE.MeshLambertMaterial({color:'#ffcf3a',emissive:'#5a3c00'}),B=new THREE.BoxGeometry(1,1,1),bit=(x,y,z,a,b,c,m,ry=0,rz=0)=>{const o=put(w,B,m,x,y,z,0,ry,rz);o.scale.set(a,b,c)};
  for(const s of W.WRECK.steps)bit((s[0]+s[3])/2,(s[1]+s[4])/2,(s[2]+s[5])/2,s[3]-s[0],s[4]-s[1],s[5]-s[2],s[6]?dk:wd);
  const r=mulberry32(55);for(let i=0;i<14;i++){const a=r()*6.283,d=9+r()*12,x=S.x-3+Math.cos(a)*d*.7,z=S.z+Math.sin(a)*d*1.3,y=W.H(x,z);if(y<.3)continue;if(i%3===0)bit(x,y+.4,z,1,1,1,i%2?wd:dk,r()*3,r()*.4);else bit(x,y+.12,z,.35,.16,2.6+r()*2,i%2?wd:dk,r()*3,r()*.12)}
  const tx=S.x-15,tz=S.z+9,ty=W.H(tx,tz);for(const s of[-1,1])bit(tx,ty+.06,tz,.5,.06,3,new THREE.MeshLambertMaterial({color:'#d8322a'}),s*.785);bit(S.x-3,W.H(S.x-3,S.z-19)+.5,S.z-19,1.3,.8,.9,dk,.4);for(let i=0;i<9;i++)bit(S.x-3+(r()-.5)*1.6,W.H(S.x-3,S.z-19)+.95+r()*.15,S.z-19+(r()-.5)*1.1,.22,.06,.22,gd,r()*3)}
 bakeGroup(w,{flatShading:true});scene.add(w);
 const state=new Map();let T=0;
 return{count:L0.length,batches,
  // the roof, trims and frames of a falling house, as one copy that tips over with it
  fallCopy(bl,g){const by=new Map();for(const e of outer.get(bl.id)||[])if(!e.own||!e.own.dead)push(by,e.s,e);for(const[k,L]of by){const im=new THREE.InstancedMesh(G[k],mat,L.length);L.forEach((e,i)=>{mtx(e);m4.elements[12]-=bl.pivot[0];m4.elements[13]-=bl.pivot[1];m4.elements[14]-=bl.pivot[2];im.setMatrixAt(i,m4);im.setColorAt(i,packKind(col.set(e.c),e.k))});im.castShadow=true;im.frustumCulled=false;g.add(im)}},
  update(dt,cam,far){T-=dt;if(T>0)return;T=.25;
  const nr=lo?52:86;for(const b of batches)b.im.visible=Math.hypot(b.x-cam.x,b.z-cam.z)<(b.near?nr+32:b.mid?(lo?75:120)+50:(far||420)+CELL*.7);
  for(const b of W.BLD){const g=!!(b.collapsed||b.collapsing);if((state.get(b.id)||false)===g)continue;state.set(b.id,g);if(g)hideList(byB.get(b.id))}}}}
