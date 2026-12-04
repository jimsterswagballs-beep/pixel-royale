// v68: the Dynasty side of one rift zone. Builds, for a zone and the match seed:
//   - the visual group (merged meshes: solid and glowing),
//   - `cols`: solid boxes (absolute world coordinates) that exist while the zone is Dynasty: walls, plinths, stairs, pillars, lions, trees...
//   - `chests`: where the zone's Imperial Chests stand.
// Everything comes from the match seed and the original static world (W.queryStatic), so the host and every client lay a zone out identically.
// The centrepiece is a walkable Pagoda (hall, stairs, an upper chamber, two chests). Where the ground is too crowded for it a smaller Shrine House,
// then a Pavilion, then a bare plinth takes its place, so every zone has at least one Imperial Chest.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './world.js';
import {mulberry32} from './data.js';

const ZONES=W.POIS;
export const CHEST_BASE=900000;
export const chestId=(zone,k)=>CHEST_BASE+zone*10+k;
const RED='#b8322a',DRED='#7a1e18',GOLD='#d8a82a',TILE='#33384a',STONE='#8a8a92',LSTONE='#a8a8b0',WALL='#ece4d0',WOOD='#5a3a1a',DEEP='#8a2a1a';
const PI2=Math.PI/2;

export function* buildZoneGen(i,seed){   // a generator: the game runs a few milliseconds of it per frame (buildZone below runs it all at once)
 const p=ZONES[i],r=mulberry32((seed|0)+3131+i*97),solid=[],glow=[],cols=[],chests=[],taken=[];
 const gy0=W.H(p.x,p.z);
 const add0=(list,geo,col,x,yg,z,ry=0,rx=0,rz=0)=>{ // x,z offsets from the zone centre; yg up from the group (the ground at the zone centre)
  const g=geo.clone();g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(x,yg,z);
  const c=new THREE.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let k=0;k<n;k++){a[k*3]=c.r;a[k*3+1]=c.g;a[k*3+2]=c.b}
  g.setAttribute('color',new THREE.BufferAttribute(a,3));list.push(g.index?g.toNonIndexed():g)};
 const add=(list,geo,col,x,y,z,ry=0,rx=0,rz=0)=>add0(list,geo,col,x,y+W.H(p.x+x,p.z+z)-gy0,z,ry,rx,rz);   // y is up from the ground at that spot
 const addA=(list,geo,col,x,ya,z,ry=0,rx=0,rz=0)=>add0(list,geo,col,x,ya-gy0,z,ry,rx,rz);                  // ya is an absolute height
 const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(a,b,h,s=8)=>new THREE.CylinderGeometry(a,b,h,s),cone=(rad,h,s=4)=>new THREE.ConeGeometry(rad,h,s),sph=(rad)=>new THREE.SphereGeometry(rad,8,6);
 // ---- solids
 const S=(x,z,w,d,y0,y1)=>cols.push({x0:p.x+x-w/2,x1:p.x+x+w/2,z0:p.z+z-d/2,z1:p.z+z+d/2,y0,y1,rift:true});
 const Sg=(x,z,w,d,h)=>{const hh=W.H(p.x+x,p.z+z);S(x,z,w,d,hh-.6,hh+h)};     // a solid standing on the ground at that spot
 const Sr=(x,z,w,d,ang,h)=>{const q=Math.abs(Math.sin(ang))>.5;Sg(x,z,q?d:w,q?w:d,h)};   // ... for a piece turned a quarter turn or not
 // ---- clearance
 const out=[];
 const free=(x,z,rad)=>{
  const wx=p.x+x,wz=p.z+z,h=W.H(wx,wz);if(h<.4||Math.abs(h-gy0)>7)return false;
  W.queryStatic(wx,wz,rad+1,out);
  for(const o of out){
   if(o.x0!==undefined){if(o.y1-o.y0<.25)continue;if(wx>o.x0-rad&&wx<o.x1+rad&&wz>o.z0-rad&&wz<o.z1+rad)return false}
   else if(o.r!==undefined&&Math.hypot(wx-o.x,wz-o.z)<o.r+rad)return false}
  for(const t of taken)if(Math.hypot(wx-t.x,wz-t.z)<t.r+rad)return false;
  return true};
 const take=(x,z,rad)=>taken.push({x:p.x+x,z:p.z+z,r:rad});
 const spot=(rmin,rmax,rad)=>{
  for(let k=0;k<70;k++){const a=r()*6.283,d=(rmin+r()*(rmax-rmin))*p.r,x=Math.cos(a)*d,z=Math.sin(a)*d;if(free(x,z,rad)){take(x,z,rad);return[x,z]}}
  for(let k=0;k<60;k++){const a=r()*6.283,d=r()*1.25*p.r,x=Math.cos(a)*d,z=Math.sin(a)*d;if(free(x,z,rad*.7)){take(x,z,rad*.7);return[x,z]}}
  return null};
 // a site for a building on a base: the flattest free spot (a slope is taken up by a stepped plinth)
 const rangeOf=(x,z,half)=>{let lo=1e9,hi=-1e9;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const h=W.H(p.x+x+a*half/3,p.z+z+b*half/3);if(h<lo)lo=h;if(h>hi)hi=h}return[lo,hi]};   // the whole plinth, apron included
 const site=(half,rad,maxRange)=>{
  let best=null;
  for(let k=0;k<110;k++){const a=r()*6.283,d=(.02+r()*.9)*p.r,x=Math.cos(a)*d,z=Math.sin(a)*d;
   if(!free(x,z,rad))continue;const[lo,hi]=rangeOf(x,z,half+3.3);if(lo<.5||hi-lo>maxRange)continue;
   const sc=hi-lo+d*.002;if(!best||sc<best.sc){best={x,z,lo,hi,sc}}}
  if(best)take(best.x,best.z,rad);return best};
 // a block that is both seen and solid; (u,v) is in the building's own frame, fr turns it a quarter turn at a time
 const frame=(cx,cz,q)=>({pos:(u,v)=>[cx+[u,-v,-u,v][q],cz+[v,u,-v,-u][q]],dim:(w,d)=>q%2?[d,w]:[w,d],q});
 const bl=(F,col,u,v,w,d,y0,y1,solidToo=true)=>{const[x,z]=F.pos(u,v),[ww,dd]=F.dim(w,d);addA(solid,box(ww,y1-y0,dd),col,x,(y0+y1)/2,z);if(solidToo)S(x,z,ww,dd,y0,y1)};
 const gl=(F,col,u,v,w,d,y0,y1)=>{const[x,z]=F.pos(u,v),[ww,dd]=F.dim(w,d);addA(glow,box(ww,y1-y0,dd),col,x,(y0+y1)/2,z)};
 // ---- pieces
 const lanternA=(x,ya,z,col='#ff4a2a')=>{addA(solid,cyl(.02,.02,.4,4),'#222',x,ya+.25,z);addA(glow,sph(.3),col,x,ya-.1,z);addA(solid,cyl(.2,.2,.07,6),GOLD,x,ya+.12,z);addA(solid,cyl(.18,.18,.07,6),GOLD,x,ya-.4,z)};
 const lantern=(x,y,z,col='#ff4a2a')=>{add(solid,cyl(.02,.02,.5,4),'#222',x,y+.25,z);add(glow,sph(.32),col,x,y-.1,z);add(solid,cyl(.22,.22,.08,6),GOLD,x,y+.2,z);add(solid,cyl(.2,.2,.08,6),GOLD,x,y-.42,z)};
 const horns=(x,ya,z,half)=>{for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])addA(solid,cone(.16,.5,4),GOLD,x+sx*half,ya+.12,z+sz*half,0,-sz*.35,sx*.35)};
 // a ring of swept eave around a storey (a hole in the middle, so it never covers the room below)
 const eaveRing=(x,ya,z,inner,outer)=>{const t=outer-inner;
  for(const sz of[-1,1])addA(solid,box(outer*2,.2,t),DRED,x,ya,z+sz*(inner+t/2));
  for(const sx of[-1,1])addA(solid,box(t,.2,inner*2),DRED,x+sx*(inner+t/2),ya,z);
  horns(x,ya,z,outer-.2)};
 const roofCap=(x,ya,z,w,h,col=TILE)=>{addA(solid,box(w+1.6,.2,w+1.6),DRED,x,ya,z);addA(solid,cone(w*.82,h,4),col,x,ya+h/2+.1,z,Math.PI/4);horns(x,ya,z,w/2+.8);addA(solid,box(w*.2,.3,w*.2),GOLD,x,ya+h+.2,z)};
 const roof=(x,y,z,w,h,col=TILE,ry=0)=>{
  add(solid,box(w+1.6,.2,w+1.6),DRED,x,y,z,ry);add(solid,cone(w*.82,h,4),col,x,y+h/2+.1,z,Math.PI/4+ry);
  for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const cx=sx*(w/2+.8),cz=sz*(w/2+.8),c=Math.cos(ry),s=Math.sin(ry);add(solid,cone(.16,.5,4),GOLD,x+cx*c+cz*s,y+.12,z-cx*s+cz*c,0,-sz*.35,sx*.35)}
  add(solid,box(w*.2,.3,w*.2),GOLD,x,y+h+.2,z,ry)};
 const pillar=(x,y,z,h,rad=.17)=>{add(solid,cyl(rad,rad*1.1,h,7),RED,x,y+h/2,z);add(solid,cyl(rad*1.5,rad*1.5,.16,7),GOLD,x,y+.08,z)};
 const wallSeg=(x,z,len,ang,h=2.6)=>{
  add(solid,box(len,h,.7),WALL,x,h/2,z,ang);add(solid,box(len+.3,.25,1),TILE,x,h+.12,z,ang);add(solid,box(len+.3,.35,.8),STONE,x,.17,z,ang);Sr(x,z,len,.7,ang,h)};
 const lion=(x,z,ry,s=1)=>{
  add(solid,box(1.1*s,.5*s,1.4*s),LSTONE,x,.25*s,z,ry);add(solid,box(.8*s,.8*s,1.1*s),STONE,x,.9*s,z,ry);
  const c=Math.cos(ry),s2=Math.sin(ry);add(solid,sph(.42*s),STONE,x-s2*.55*s,1.5*s,z-c*.55*s);add(solid,sph(.3*s),'#6a6a72',x-s2*.55*s,1.95*s,z-c*.55*s);Sg(x,z,1.2*s,1.4*s,1.3*s)};
 const incense=(x,z)=>{add(solid,cyl(.9,1.1,.5,8),STONE,x,.25,z);add(solid,cyl(.7,.5,.9,8),'#2a2a2a',x,.95,z);for(const a of[0,2.1,4.2])add(solid,cyl(.12,.12,.7,5),GOLD,x+Math.cos(a)*.6,.35,z+Math.sin(a)*.6);add(glow,sph(.22),'#ff7a3a',x,1.45,z);Sg(x,z,1.8,1.8,1.3)};
 const drum=(x,z)=>{add(solid,cyl(.9,.9,1.3,10),RED,x,1.3,z);add(solid,cyl(.95,.95,.12,10),GOLD,x,.7,z);add(solid,cyl(.95,.95,.12,10),GOLD,x,1.95,z);for(const sx of[-1,1])add(solid,box(.2,1.3,.2),WOOD,x+sx*.8,.65,z);Sg(x,z,1.9,1.9,2)};
 const banner=(x,z,col)=>{add(solid,cyl(.07,.09,6,5),WOOD,x,3,z);add(solid,box(.06,2.4,1.1),col,x,4.6,z+.6);add(solid,sph(.18),GOLD,x,6.1,z)};
 const rock=(x,z,sz)=>{add(solid,sph(sz),'#7a7a7e',x,sz*.4,z,0);Sg(x,z,sz*1.5,sz*1.5,sz*1.1)};
 const tree=(x,z,col)=>{const h=2.4+r()*1.4;add(solid,cyl(.13,.22,h,5),'#4a3220',x,h/2,z,0,(r()-.5)*.2);
  for(let k=0;k<5;k++)add(solid,sph(1+r()*.9),k%2?col:'#f4b6cc',x+(r()-.5)*2,h+.3+r()*1.3,z+(r()-.5)*2);Sg(x,z,.5,.5,h+.5)};
 const bambooGrove=(x,z,n,rad)=>{
  for(let b=0;b<n;b++){const a=r()*6.283,d=Math.sqrt(r())*rad,ox=Math.cos(a)*d,oz=Math.sin(a)*d,h=6+r()*6,lean=(r()-.5)*.07,col=b%3?'#5aa83a':'#7cc650';
   add(solid,cyl(.075,.1,h,5),col,x+ox,h/2,z+oz,0,lean,lean);
   for(const f of[.3,.55,.8])add(solid,cyl(.12,.12,.05,5),'#3e7a28',x+ox+lean*h*f*.5,h*f,z+oz-lean*h*f*.5);
   if(b%2===0)for(let l=0;l<3;l++){const la=r()*6.283;add(solid,cone(.28,1.2,4),'#4aa030',x+ox+Math.cos(la)*.5,h-.4-l*.5,z+oz+Math.sin(la)*.5,0,Math.cos(la)*.9,Math.sin(la)*.9)}}
  Sg(x,z,rad*1.1,rad*1.1,8)};   // a grove is a thicket: one solid block you cannot walk through
 const bambooFence=(x,z,len,ang)=>{const c=Math.cos(ang),s=Math.sin(ang);for(let u=-len/2;u<=len/2;u+=.45){add(solid,cyl(.07,.07,1.5+((u*7)%.3),5),'#8ab843',x+u*c,.75,z-u*s)}
  add(solid,box(len,.07,.07),'#5a7a2a',x,1.0,z,ang);add(solid,box(len,.07,.07),'#5a7a2a',x,.45,z,ang);Sr(x,z,len,.3,ang,1.6)};
 const bridge=(x,z,q)=>{ // a humped stone garden bridge, along x or z
  const ry=q?PI2:0,c=Math.cos(ry),s=Math.sin(ry);
  for(let u=-3.6;u<=3.6;u+=.9){const h=.5+(1-(u/3.6)**2)*1.3;add(solid,box(1,h,2.6),LSTONE,x+u*c,h/2,z-u*s,ry);Sr(x+u*c,z-u*s,1,2.6,ry,h)}
  for(const sd of[-1,1])for(let u=-3.6;u<=3.6;u+=1.8){const h=.5+(1-(u/3.6)**2)*1.3;pillar(x+u*c+sd*1.2*s,h,z-u*s+sd*1.2*c,.9,.09)}};
 const pavilion=(x,z,q)=>{ // an open pavilion: a raised floor with a step, four pillars and a swept roof
  const F=frame(x,z,q);
  bl(F,STONE,0,0,5.4,5.4,-.5+W.H(p.x+x,p.z+z),W.H(p.x+x,p.z+z)+.6);
  const h0=W.H(p.x+x,p.z+z);
  bl(F,'#7a5a3a',0,0,4.8,4.8,h0+.6,h0+.72,false);
  bl(F,LSTONE,0,-3.1,2.4,.8,h0-.4,h0+.34);   // the step up
  for(const[u,v]of[[-2,-2],[2,-2],[-2,2],[2,2]]){const[px,pz]=F.pos(u,v);addA(solid,cyl(.17,.19,3.4,7),RED,px,h0+.72+1.7,pz);S(px,pz,.45,.45,h0+.72,h0+4.1)}
  addA(solid,box(4.8,.3,4.8),DRED,x,h0+4.2,z);roofCap(x,h0+4.35,z,4.4,2);lanternA(x,h0+3.9,z,'#ffb02a')};
 const paifang=(x,z,q)=>{ // a three-bay memorial archway, along x or z
  const ry=q?PI2:0,c=Math.cos(ry),s=Math.sin(ry),at=(u)=>[x+u*c,z-u*s];
  for(const u of[-4,-1.6,1.6,4]){const[px,pz]=at(u),hh=(u===-4||u===4)?5.2:6.6;add(solid,cyl(.28,.32,hh,8),RED,px,hh/2,pz);add(solid,box(.9,.5,.9),STONE,px,.25,pz);Sg(px,pz,.9,.9,hh)}
  add(solid,box(8.8,.45,.55),'#2a2a34',x,5,z,ry);add(solid,box(3.8,.45,.55),'#2a2a34',x,6.4,z,ry);add(glow,box(2.6,.5,.1),GOLD,x,5.55,z,ry);
  for(const u of[-2.8,0,2.8]){const[px,pz]=at(u);add(solid,cone(1.3,.9,4),TILE,px,u===0?7.5:5.8,pz,Math.PI/4+ry)}};
 const watchtower=(x,z)=>{ // a Great-Wall style tower: solid
  add(solid,box(5,6.5,5),'#9a9a96',x,3.25,z);add(solid,box(5.6,.5,5.6),'#7a7a78',x,6.7,z);
  for(const[u,v]of[[-2.4,-2.4],[0,-2.4],[2.4,-2.4],[-2.4,0],[2.4,0],[-2.4,2.4],[0,2.4],[2.4,2.4]])add(solid,box(.9,.9,.9),'#8a8a86',x+u,7.4,z+v);
  add(solid,box(3,2,3),WALL,x,7.9,z);roof(x,9,z,2.6,1.4,TILE);add(solid,box(1.4,2.2,.1),'#2a2a2a',x,1.1,z-2.55);
  const h=W.H(p.x+x,p.z+z);S(x,z,5.2,5.2,h-1,h+6.8);S(x,z,3,3,h+6.8,h+9)};
 const gateHouse=(x,z,q)=>{ // a courtyard gate: two stout towers with an open passage between them
  const F=frame(x,z,q),h0=W.H(p.x+x,p.z+z);
  for(const u of[-3.2,3.2]){bl(F,WALL,u,0,2.6,2.4,h0,h0+3.6);bl(F,STONE,u,0,3.1,2.9,h0-.5,h0+.3);const[px,pz]=F.pos(u,0);roof(px,3.7+(h0-W.H(p.x+px,p.z+pz)),pz,2.2,1.5,TILE,q*PI2)}
  bl(F,STONE,0,0,4,2.2,h0+3.1,h0+3.6);bl(F,DRED,0,0,3.6,2.4,h0+3.6,h0+3.8,false);
  {const[ax,az]=F.pos(-.55,.2);addA(glow,sph(.16),GOLD,ax,h0+1.4,az);const[bx,bz]=F.pos(.55,.2);addA(glow,sph(.16),GOLD,bx,h0+1.4,bz)}
  {const[lx,lz]=F.pos(-3.2,1.8);lantern(lx,3.2,lz);const[rx,rz]=F.pos(3.2,1.8);lantern(rx,3.2,rz)}};
 // the Imperial Chest's place
 const chestAt=(k,x,ya,z)=>chests.push({k,x:p.x+x,y:ya,z:p.z+z});

 // ================== the main building
 // a stepped stone plinth: every step is at most 0.55 high, whichever side you come from
 const plinth=(x,z,half,lo,hi)=>{
  const Yf=hi+.55,n=Math.max(1,Math.min(7,Math.ceil((Yf-lo)/.55))),step=(Yf-lo)/n;
  for(let k=1;k<=n;k++){const h=half+(n-k)*.6,top=lo+k*step;
   addA(solid,box(h*2,top-lo+1.4,h*2),k%2?STONE:LSTONE,x,(lo-1.4+top)/2,z);S(x,z,h*2,h*2,lo-1.4,top)}
  return{Yf,apron:(n-1)*.6}};
 const lionPair=(F,u,v,Yf)=>{for(const sg of[-1,1]){const[lx,lz]=F.pos(sg*u,v);
   addA(solid,box(1.1,.5,1.4),LSTONE,lx,Yf+.25,lz);addA(solid,box(.8,.8,1.1),STONE,lx,Yf+.9,lz);addA(solid,sph(.42),STONE,lx,Yf+1.5,lz);addA(solid,sph(.3),'#6a6a72',lx,Yf+1.95,lz);S(lx,lz,1.2,1.4,Yf,Yf+1.3)}};
 const pagoda=(st)=>{
  const q=Math.floor(r()*4),F=frame(st.x,st.z,q);
  const{Yf}=plinth(st.x,st.z,5.6,st.lo,st.hi);
  const H0=3.2,Yslab=Yf+H0,Yu=Yf+3.5,Yc=Yf+6.7;
  // the hall: red walls, a doorway in the front wall (south), a slab for the upper chamber
  bl(F,RED,0,3.8,7.2,.4,Yf,Yf+H0);                       // back
  bl(F,RED,-3.8,0,.4,8,Yf,Yf+H0);bl(F,RED,3.8,0,.4,8,Yf,Yf+H0);   // sides
  bl(F,RED,-2.25,-3.8,2.7,.4,Yf,Yf+H0);bl(F,RED,2.25,-3.8,2.7,.4,Yf,Yf+H0);   // front, either side of the door
  bl(F,DRED,0,-3.8,1.8,.4,Yf+2.5,Yf+H0);gl(F,GOLD,0,-4.03,1.4,.06,Yf+2.65,Yf+3.05);   // the lintel and a gold plaque
  for(const[u,v]of[[-4,-4],[4,-4],[-4,4],[4,4]]){const[px,pz]=F.pos(u,v);addA(solid,cyl(.26,.3,H0,8),DRED,px,Yf+H0/2,pz);addA(solid,cyl(.38,.38,.18,8),GOLD,px,Yf+.09,pz);S(px,pz,.55,.55,Yf,Yf+H0)}
  bl(F,'#7a2a22',-1,0,6,8,Yslab,Yu);bl(F,'#7a2a22',3,3.5,2,1,Yslab,Yu);bl(F,'#7a2a22',3.8,-.5,.4,7,Yslab,Yu);   // the slab with a stairwell (1.6 wide) in the east side
  // 13 stairs along the east wall, 0.27 high each, rising to the north
  for(let k=0;k<13;k++)bl(F,k%2?'#c9a063':'#b8905a',2.8,-3.2+k*.5,1.6,.5,Yf,Yf+.269*(k+1));
  // lit windows, a carpet, lanterns, two inner pillars, a gong drum, an incense burner
  for(const[u,v,w,d]of[[-1.8,-3.9,1,.06],[1.8,-3.9,1,.06],[-3.9,-1.5,.06,1.2],[-3.9,1.5,.06,1.2],[-1.6,3.9,1.2,.06],[1.6,3.9,1.2,.06]])gl(F,'#ffcf6a',u,v,w,d,Yf+1.3,Yf+2.3);
  bl(F,'#9a1c1c',-.6,0,2.2,7.2,Yf,Yf+.03,false);
  for(const[u,v]of[[-2.3,-1.4],[-2.3,1.4]]){const[px,pz]=F.pos(u,v);addA(solid,cyl(.22,.25,H0,7),RED,px,Yf+H0/2,pz);S(px,pz,.5,.5,Yf,Yf+H0)}
  {const[gx,gz]=F.pos(-2.8,-2.9);addA(solid,cyl(.7,.7,1.0,10),RED,gx,Yf+1.0,gz);addA(solid,cyl(.74,.74,.1,10),GOLD,gx,Yf+.55,gz);addA(solid,cyl(.74,.74,.1,10),GOLD,gx,Yf+1.5,gz);S(gx,gz,1.5,1.5,Yf,Yf+1.6)}
  {const[ix,iz]=F.pos(.2,3.0);addA(solid,cyl(.6,.7,.4,8),STONE,ix,Yf+.2,iz);addA(solid,cyl(.4,.3,.6,8),'#2a2a2a',ix,Yf+.7,iz);addA(glow,sph(.16),'#ff7a3a',ix,Yf+1.1,iz);S(ix,iz,1.2,1.2,Yf,Yf+1.1)}
  for(const[u,v]of[[-2.2,0],[.8,-1.8],[.8,1.8]]){const[lx,lz]=F.pos(u,v);lanternA(lx,Yf+2.8,lz,'#ff4a2a')}
  {const[cx,cz]=F.pos(-1.4,3.0);chestAt(0,cx,Yf,cz)}
  // the upper chamber: closed red walls, a ceiling, lit windows, a rug, a low altar and the second chest
  bl(F,RED,0,3.35,6.4,.3,Yu,Yc);bl(F,RED,0,-3.35,6.4,.3,Yu,Yc);bl(F,RED,-3.35,0,.3,7,Yu,Yc);bl(F,RED,3.35,0,.3,7,Yu,Yc);
  bl(F,DEEP,0,0,7.4,7.4,Yc,Yc+.3);
  for(const[u,v,w,d]of[[-1.8,-3.55,1,.06],[1.8,-3.55,1,.06],[-3.55,-1.5,.06,1.2],[-3.55,1.5,.06,1.2],[1.5,3.55,1.2,.06],[-1.5,3.55,1.2,.06]])gl(F,'#ffcf6a',u,v,w,d,Yu+1.2,Yu+2.3);
  bl(F,'#9a1c1c',-.4,0,3.6,5,Yu,Yu+.03,false);bl(F,WOOD,.9,2.6,2.0,.8,Yu,Yu+.9);gl(F,GOLD,.9,2.6,.8,.06,Yu+.92,Yu+.98);
  for(const[u,v]of[[-2.6,-2.6],[-2.6,2.6],[1.8,-2.6]]){const[lx,lz]=F.pos(u,v);lanternA(lx,Yu+2.7,lz,'#ffb02a')}
  {const[cx,cz]=F.pos(-1.6,2.5);chestAt(1,cx,Yu,cz)}
  // the upper storeys: solid shells under swept roofs, a gold spire on top
  eaveRing(st.x,Yslab+.2,st.z,3.9,4.8);eaveRing(st.x,Yc+.35,st.z,3.7,4.5);
  for(let s=0;s<3;s++){const w=6-s,y=Yc+.3+s*2.9;
   addA(solid,box(w,2.4,w),s%2?'#c8322a':RED,st.x,y+1.2,st.z);S(st.x,st.z,w,w,y,y+2.4);
   for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])addA(solid,cyl(.2,.22,2.6,6),DRED,st.x+sx*w/2,y+1.3,st.z+sz*w/2);
   for(const[a,b]of[[0,1],[0,-1],[1,0],[-1,0]])addA(glow,box(a?.08:w*.36,1,a?w*.36:.08),'#ffcf6a',st.x+a*(w/2+.05),y+1.2,st.z+b*(w/2+.05));
   if(s<2)eaveRing(st.x,y+2.5,st.z,w/2,w/2+.9);else roofCap(st.x,y+2.5,st.z,w,1.3,'#2f8f6a')}
  addA(solid,cyl(.12,.16,3,5),GOLD,st.x,Yc+.3+3*2.9+1.6,st.z);addA(glow,sph(.4),'#ffd23d',st.x,Yc+.3+3*2.9+3.3,st.z);
  lionPair(F,2.8,-5.1,Yf);
  {const[a,b]=F.pos(-4.4,-5.0);lantern(a,0,b,'#ff4a2a');const[c,d]=F.pos(4.4,-5.0);lantern(c,0,d,'#ff4a2a')}
 };
 // a smaller shrine house for crowded ground: one room, one door, one chest
 const shrine=(st)=>{
  const q=Math.floor(r()*4),F=frame(st.x,st.z,q),{Yf}=plinth(st.x,st.z,3.6,st.lo,st.hi),H0=3.0;
  bl(F,RED,0,2.4,4.8,.4,Yf,Yf+H0);bl(F,RED,-2.4,0,.4,5.2,Yf,Yf+H0);bl(F,RED,2.4,0,.4,5.2,Yf,Yf+H0);
  bl(F,RED,-1.65,-2.4,1.5,.4,Yf,Yf+H0);bl(F,RED,1.65,-2.4,1.5,.4,Yf,Yf+H0);bl(F,DRED,0,-2.4,1.8,.4,Yf+2.4,Yf+H0);
  bl(F,DEEP,0,0,5.6,5.6,Yf+H0,Yf+H0+.3);
  for(const[u,v,w,d]of[[-1.2,2.6,1,.06],[1.2,2.6,1,.06],[-2.6,0,.06,1.2],[2.6,0,.06,1.2]])gl(F,'#ffcf6a',u,v,w,d,Yf+1.2,Yf+2.2);
  bl(F,'#9a1c1c',0,.2,1.8,4.2,Yf,Yf+.03,false);bl(F,WOOD,0,1.6,2.2,.7,Yf,Yf+.8);
  {const[a,b]=F.pos(0,-2.7);gl(F,GOLD,0,-2.65,1.2,.06,Yf+2.55,Yf+2.9)}
  for(const[u,v]of[[-1.4,-.5],[1.4,-.5]]){const[lx,lz]=F.pos(u,v);lanternA(lx,Yf+2.6,lz,'#ff4a2a')}
  const[cx,cz]=F.pos(-1.3,1.3);chestAt(0,cx,Yf,cz);
  eaveRing(st.x,Yf+H0+.35,st.z,2.8,3.7);roofCap(st.x,Yf+H0+.55,st.z,5,2.2,'#2f8f6a');
  lionPair(F,2.2,-4.0,Yf)};

 // ---- the zone: a main building first (largest), then everything else around it
 let built=0;
 {const st=site(5.6,8.6,2.6);if(st){pagoda(st);built=2}}
 yield;
 if(!built){const st=site(3.6,6,2.2);if(st){shrine(st);built=1}}
 if(!built){const sp=spot(0,.8,4);if(sp){pavilion(sp[0],sp[1],Math.floor(r()*4));const h=W.H(p.x+sp[0],p.z+sp[1]);chestAt(0,sp[0],h+.72,sp[1]);built=1}}
 if(!built){const sp=spot(0,1.2,1.6);const x=sp?sp[0]:0,z=sp?sp[1]:0,h=W.H(p.x+x,p.z+z);
  add(solid,box(3,.5,3),STONE,x,.25,z);Sg(x,z,3,3,.5);add(solid,cyl(.2,.22,3,6),RED,x-1.2,1.6,z-1.2);add(solid,cyl(.2,.22,3,6),RED,x+1.2,1.6,z-1.2);lantern(x-1.2,3.4,z-1.2);lantern(x+1.2,3.4,z-1.2);
  chestAt(0,x,h+.5,z)}
 // a courtyard gate, a watchtower with its wall, a paifang, pavilions and a bridge
 {const gt=spot(.4,.8,6);if(gt)gateHouse(gt[0],gt[1],Math.floor(r()*4))}
 yield;
 {const tw=spot(.55,.95,4.2);if(tw){watchtower(tw[0],tw[1]);const q=r()<.5?0:1;for(const sd of[-1,1])for(let u=1;u<=3;u++){const off=sd*(u*5.4+3.4),wx=tw[0]+(q?0:off),wz=tw[1]+(q?off:0);if(free(wx,wz,2.4)){take(wx,wz,2.4);wallSeg(wx,wz,5.4,q?PI2:0)}}}}
 yield;
 for(let k=0;k<3;k++){const sp=spot(.4,.9,3.4);if(sp)wallSeg(sp[0],sp[1],8+Math.floor(r()*5),r()<.5?0:PI2)}
 {const px=spot(.55,.85,5.2);if(px)paifang(px[0],px[1],Math.floor(r()*2))}
 if(built!==0)for(let k=0;k<2;k++){const sp=spot(.3,.8,4.2);if(sp)pavilion(sp[0],sp[1],Math.floor(r()*4))}
 {const br=spot(.3,.8,4.4);if(br)bridge(br[0],br[1],Math.floor(r()*2))}
 // lanterns on poles, banners, drums, rocks, incense, trees, bamboo, fences and paper screens
 for(let k=0;k<12;k++){const sp=spot(.2,.95,.8);if(!sp)continue;add(solid,cyl(.07,.09,2.6,5),'#3a2a1a',sp[0],1.3,sp[1]);lantern(sp[0],2.9,sp[1],k%3?'#ff4a2a':'#ffb02a')}
 for(let k=0;k<3;k++){const sp=spot(.3,.9,.8);if(sp)banner(sp[0],sp[1],k%2?RED:'#d8a82a')}
 for(let k=0;k<2;k++){const sp=spot(.3,.8,1.6);if(sp)drum(sp[0],sp[1])}
 {const sp=spot(.2,.7,1.6);if(sp)incense(sp[0],sp[1])}
 for(let k=0;k<7;k++){const sp=spot(.2,1,1.5);if(sp)rock(sp[0],sp[1],.5+r()*1)}
 for(let k=0;k<6;k++){const sp=spot(.3,.95,1.9);if(sp)tree(sp[0],sp[1],k%2?'#f08aa8':'#fbd0dc');yield}
 for(let k=0;k<7;k++){const sp=spot(.3,1,2.4);if(sp)bambooGrove(sp[0],sp[1],26,2+r()*1.4);yield}
 for(let k=0;k<3;k++){const sp=spot(.3,.9,2.2);if(sp)bambooFence(sp[0],sp[1],7+r()*4,r()<.5?0:PI2)}
 for(let k=0;k<4;k++){const sp=spot(.3,.8,2);if(!sp)continue;const[x,z]=sp,a=r()<.5?0:PI2;
  add(solid,box(2.6,2.1,.12),'#f2e8cc',x,1.05,z,a);add(solid,box(2.8,.12,.2),WOOD,x,2.15,z,a);add(solid,box(2.8,.12,.2),WOOD,x,.06,z,a);Sr(x,z,2.6,.2,a,2.1)}

 yield;
 const mk=(list,mat)=>list.length?new THREE.Mesh(mergeGeometries(list,false),mat):null;
 const g=new THREE.Group();g.position.set(p.x,gy0,p.z);
 const a=mk(solid,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));yield;const b=mk(glow,new THREE.MeshBasicMaterial({vertexColors:true,fog:true}));
 if(a){a.castShadow=true;a.receiveShadow=true;g.add(a)}if(b)g.add(b);
 for(const o of g.children){o.matrixAutoUpdate=true;o.frustumCulled=true}
 return{group:g,cols,chests};
}

export function buildZone(i,seed){const it=buildZoneGen(i,seed);let r;do{r=it.next()}while(!r.done);return r.value}
