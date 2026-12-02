// Season 3 (v58): Rift Shifts. Every named place on the map is a zone, Modern or Dynasty. The plan comes from the match seed and the match
// clock only, so the host, the clients and the bots all see the same eras without sending anything.
//   - a shift is announced RIFT.warn s ahead (banner, bell tolls, a crack across the sky and a screen ripple),
//   - each changing zone then swaps over inside RIFT.swap s: Dynasty props (a pagoda, lanterns, bamboo, a gate) grow out of the ground,
//   - inside a Dynasty zone the air turns to warm ink-wash mist, guns age (reload x RIFT.reloadMul) and healing mist mends RIFT.regen hp/s.
// The props are decorative: nothing solid is added or removed, so nobody can be trapped inside a building that changes.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './world.js';
import {RIFT,RIFT_SIEGE} from './season2.js';
import {WEAPONS} from './data.js';
import {mulberry32} from './data.js';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const ZONES=W.POIS;

// ---------- the plan: which zones are Dynasty in each epoch, and when inside a swap window each zone changes
// (v59) the mode can change the timing: Dynasty Siege uses RIFT_SIEGE on top of RIFT. The plan carries its own settings (`cfg`).
export const riftCfg=gm=>gm==='siege'?Object.assign({},RIFT,RIFT_SIEGE):RIFT;
export function riftPlan(seed,gm){
 const C=riftCfg(gm),r=mulberry32((seed|0)+3030),n=ZONES.length,ep=[new Array(n).fill(0)];
 for(let k=1;k<=C.epochs;k++){
  const cur=ep[k-1].map(v=>r()<C.flip?1-v:v);let d=cur.reduce((a,b)=>a+b,0);
  while(d<C.minD){const i=Math.floor(r()*n);if(!cur[i]){cur[i]=1;d++}}
  while(d>C.maxD){const i=Math.floor(r()*n);if(cur[i]){cur[i]=0;d--}}
  ep.push(cur)}
 const off=ZONES.map(()=>r());
 // v64: each shift starts at one zone and spreads outward, so the change travels across the island as a wave (ofs[j][i] is 0 at the
 // start zone and 1 at the farthest one). Drawn after everything above, so which zones flip is the same as before for a given seed.
 const ofs=[null];
 for(let k=1;k<=C.epochs;k++){
  const o=ZONES[Math.floor(r()*n)],d=ZONES.map(z=>Math.hypot(z.x-o.x,z.z-o.z)),mx=Math.max(1,...d);
  ofs.push(d.map(v=>v/mx))}
 return{ep,off,ofs,cfg:C}}
export const shiftTime=(j,C=RIFT)=>C.first+(j-1)*C.every;                      // when shift j (1-based) begins
export const shiftIndex=(t,C=RIFT)=>t<C.first?0:Math.min(C.epochs,Math.floor((t-C.first)/C.every)+1);   // the last shift that has begun
// 0 (Modern) .. 1 (Dynasty) for zone i at match time t, easing across the swap window
export function eraU(plan,i,t){
 const C=plan.cfg||RIFT,j=shiftIndex(t,C);if(!j)return 0;
 const a=plan.ep[j-1][i],b=plan.ep[j][i];if(a===b)return b;
 const o=plan.ofs&&plan.ofs[j]?plan.ofs[j][i]:plan.off[i];
 return a+(b-a)*smooth((t-shiftTime(j,C)-o*C.swap*.55)/(C.swap*.45))}
// the zone a point is inside (the nearest centre within reach), or -1
export function zoneAt(x,z){let best=-1,bd=1e9;for(let i=0;i<ZONES.length;i++){const p=ZONES[i],d=Math.hypot(x-p.x,z-p.z);if(d<p.r*RIFT.reach&&d<bd){bd=d;best=i}}return best}

// ---------- the Dynasty props of one zone, merged into two meshes (solid and glowing) so a zone costs two draw calls
function propsFor(i,seed){
 const p=ZONES[i],r=mulberry32((seed|0)+3131+i*97),solid=[],glow=[];
 const gy0=W.H(p.x,p.z);
 const add=(list,geo,col,x,y,z,ry=0,rx=0,rz=0)=>{ // x,z are offsets from the zone centre; y is up from the ground at that spot
  const g=geo.clone();g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(x,y+W.H(p.x+x,p.z+z)-gy0,z);
  const c=new THREE.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let k=0;k<n;k++){a[k*3]=c.r;a[k*3+1]=c.g;a[k*3+2]=c.b}
  g.setAttribute('color',new THREE.BufferAttribute(a,3));list.push(g.index?g.toNonIndexed():g)};
 const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(a,b,h,s=8)=>new THREE.CylinderGeometry(a,b,h,s),cone=(rad,h,s=4)=>new THREE.ConeGeometry(rad,h,s),sph=(rad)=>new THREE.SphereGeometry(rad,8,6);
 // exact clearance: the collider query is cell based (16 m), so every hit is checked against the box or circle itself
 const out=[];
 const free=(x,z,rad)=>{
  const wx=p.x+x,wz=p.z+z,h=W.H(wx,wz);if(h<.2||Math.abs(h-gy0)>6)return false;
  W.query(wx,wz,rad+1,out);
  for(const o of out){
   if(o.x0!==undefined){if(o.y1-o.y0<.25)continue;if(wx>o.x0-rad&&wx<o.x1+rad&&wz>o.z0-rad&&wz<o.z1+rad)return false}
   else if(o.r!==undefined&&Math.hypot(wx-o.x,wz-o.z)<o.r+rad)return false}
  return true};
 // look in the asked ring first, then anywhere in the zone with a little less clearance, so no zone is left bare
 const spot=(rmin,rmax,rad)=>{
  for(let k=0;k<70;k++){const a=r()*6.283,d=(rmin+r()*(rmax-rmin))*p.r,x=Math.cos(a)*d,z=Math.sin(a)*d;if(free(x,z,rad))return[x,z]}
  for(let k=0;k<90;k++){const a=r()*6.283,d=r()*1.25*p.r,x=Math.cos(a)*d,z=Math.sin(a)*d;if(free(x,z,rad*.6))return[x,z]}
  return null};
 // ---- shared building blocks
 const RED='#b8322a',DRED='#7a1e18',GOLD='#d8a82a',TILE='#33384a',STONE='#8a8a92',LSTONE='#a8a8b0',WALL='#ece4d0',WOOD='#5a3a1a';
 // a tiled roof with swept-up corners: a wide eave slab, a hipped cap and four horns
 const roof=(x,y,z,w,h,col=TILE,ry=0)=>{
  add(solid,box(w+1.6,.2,w+1.6),DRED,x,y,z,ry);
  add(solid,cone(w*.82,h,4),col,x,y+h/2+.1,z,Math.PI/4+ry);
  for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const cx=sx*(w/2+.8),cz=sz*(w/2+.8),c=Math.cos(ry),s=Math.sin(ry);
   add(solid,cone(.16,.5,4),GOLD,x+cx*c+cz*s,y+.12,z-cx*s+cz*c,0,-sz*.35,sx*.35)}
  add(solid,box(w*.2,.3,w*.2),GOLD,x,y+h+.2,z,ry)};
 const pillar=(x,y,z,h,rad=.17)=>{add(solid,cyl(rad,rad*1.1,h,7),RED,x,y+h/2,z);add(solid,cyl(rad*1.5,rad*1.5,.16,7),GOLD,x,y+.08,z)};
 const lantern=(x,y,z,col='#ff4a2a')=>{add(solid,cyl(.02,.02,.5,4),'#222',x,y+.25,z);add(glow,sph(.32),col,x,y-.1,z);add(solid,cyl(.22,.22,.08,6),GOLD,x,y+.2,z);add(solid,cyl(.2,.2,.08,6),GOLD,x,y-.42,z)};
 const wallSeg=(x,z,len,ang,h=2.6)=>{
  add(solid,box(len,h,.7),WALL,x,h/2,z,ang);add(solid,box(len+.3,.25,1),TILE,x,h+.12,z,ang);add(solid,box(len+.3,.35,.8),STONE,x,.17,z,ang)};
 const gateHouse=(x,z,ang)=>{ // a walled courtyard gate: two stout towers and a red door under a roof
  const c=Math.cos(ang),s=Math.sin(ang),at=(u,y,v)=>[x+u*c+v*s,y,z-u*s+v*c];
  for(const u of[-3.2,3.2]){const[px,,pz]=at(u,0,0);add(solid,box(2.6,3.6,2.4),WALL,px,1.8,pz,ang);add(solid,box(3.1,.3,2.9),STONE,px,.15,pz,ang);roof(px,3.7,pz,2.2,1.5,TILE,ang)}
  {const[px,,pz]=at(0,0,0);add(solid,box(4,.5,2.2),STONE,px,3.1,pz,ang);add(solid,box(3.6,.2,2.4),DRED,px,3.55,pz,ang);add(solid,box(2.4,2.5,.3),'#8a2a1a',px,1.25,pz,ang);{const[ax,ay,az]=at(-.55,1.3,.2);add(glow,sph(.16),GOLD,ax,ay,az);const[bx2,by2,bz2]=at(.55,1.3,.2);add(glow,sph(.16),GOLD,bx2,by2,bz2)}}
  const[lx,,lz]=at(-3.2,0,1.8);lantern(lx,3.2,lz);const[rx,,rz]=at(3.2,0,1.8);lantern(rx,3.2,rz)};
 const pavilion=(x,z,ry)=>{ // a small open hexa-pavilion: four pillars, a raised floor, a swept roof
  add(solid,box(5.4,.6,5.4),STONE,x,.3,z,ry);add(solid,box(4.8,.12,4.8),'#7a5a3a',x,.66,z,ry);
  const c=Math.cos(ry),s=Math.sin(ry);for(const[u,v]of[[-2,-2],[2,-2],[-2,2],[2,2]])pillar(x+u*c+v*s,.66,z-u*s+v*c,3.4,.17);
  add(solid,box(4.8,.3,4.8),DRED,x,4.2,z,ry);roof(x,4.35,z,4.4,2,TILE,ry);lantern(x,3.9,z,'#ffb02a')};
 const lion=(x,z,ry,s=1)=>{ // a stone guardian lion on a plinth
  add(solid,box(1.1*s,.5*s,1.4*s),LSTONE,x,.25*s,z,ry);add(solid,box(.8*s,.8*s,1.1*s),STONE,x,.9*s,z,ry);
  const c=Math.cos(ry),s2=Math.sin(ry);add(solid,sph(.42*s),STONE,x-s2*.55*s,1.5*s,z-c*.55*s);add(solid,sph(.3*s),'#6a6a72',x-s2*.55*s,1.95*s,z-c*.55*s)};
 const paifang=(x,z,ry)=>{ // a three-bay memorial archway
  const c=Math.cos(ry),s=Math.sin(ry),at=(u)=>[x+u*c,z-u*s];
  for(const u of[-4,-1.6,1.6,4]){const[px,pz]=at(u);add(solid,cyl(.28,.32,u===-4||u===4?5.2:6.6,8),RED,px,(u===-4||u===4?5.2:6.6)/2,pz);add(solid,box(.9,.5,.9),STONE,px,.25,pz)}
  add(solid,box(8.8,.45,.55),'#2a2a34',x,5,z,ry);add(solid,box(3.8,.45,.55),'#2a2a34',x,6.4,z,ry);
  add(glow,box(2.6,.5,.1),GOLD,x,5.55,z,ry);
  for(const u of[-2.8,0,2.8]){const[px,pz]=at(u);add(solid,cone(1.3,.9,4),TILE,px,u===0?7.5:5.8,pz,Math.PI/4+ry)}};
 const tree=(x,z,col)=>{const h=2.4+r()*1.4;add(solid,cyl(.13,.22,h,5),'#4a3220',x,h/2,z,0,(r()-.5)*.2);
  for(let k=0;k<5;k++)add(solid,sph(1+r()*.9),k%2?col:'#f4b6cc',x+(r()-.5)*2,h+.3+r()*1.3,z+(r()-.5)*2)};
 const bambooGrove=(x,z,n,rad)=>{ // a dense clump: tall jointed stalks and drooping leaf tufts
  for(let b=0;b<n;b++){const a=r()*6.283,d=Math.sqrt(r())*rad,ox=Math.cos(a)*d,oz=Math.sin(a)*d,h=6+r()*6,lean=(r()-.5)*.07,col=b%3?'#5aa83a':'#7cc650';
   add(solid,cyl(.075,.1,h,5),col,x+ox,h/2,z+oz,0,lean,lean);
   for(const f of[.3,.55,.8])add(solid,cyl(.12,.12,.05,5),'#3e7a28',x+ox+lean*h*f*.5,h*f,z+oz-lean*h*f*.5);
   if(b%2===0)for(let l=0;l<3;l++){const la=r()*6.283;add(solid,cone(.28,1.2,4),'#4aa030',x+ox+Math.cos(la)*.5,h-.4-l*.5,z+oz+Math.sin(la)*.5,0,Math.cos(la)*.9,Math.sin(la)*.9)}}};
 const bambooFence=(x,z,len,ang)=>{const c=Math.cos(ang),s=Math.sin(ang);for(let u=-len/2;u<=len/2;u+=.45){add(solid,cyl(.07,.07,1.5+((u*7)%.3),5),'#8ab843',x+u*c,.75,z-u*s)}
  add(solid,box(len,.07,.07),'#5a7a2a',x,1.0,z,ang);add(solid,box(len,.07,.07),'#5a7a2a',x,.45,z,ang)};
 const bridge=(x,z,ry)=>{ // a humped stone garden bridge
  const c=Math.cos(ry),s=Math.sin(ry);
  for(let u=-3.6;u<=3.6;u+=.9){const h=.5+(1-(u/3.6)**2)*1.3;add(solid,box(1,h,2.6),LSTONE,x+u*c,h/2,z-u*s,ry)}
  for(const sd of[-1.2,1.2])for(let u=-3.6;u<=3.6;u+=1.8){const h=.5+(1-(u/3.6)**2)*1.3;pillar(x+u*c+sd*s,h,z-u*s+sd*c,.9,.09)}};
 const incense=(x,z)=>{add(solid,cyl(.9,1.1,.5,8),STONE,x,.25,z);add(solid,cyl(.7,.5,.9,8),'#2a2a2a',x,.95,z);for(const a of[0,2.1,4.2])add(solid,cyl(.12,.12,.7,5),GOLD,x+Math.cos(a)*.6,.35,z+Math.sin(a)*.6);add(glow,sph(.22),'#ff7a3a',x,1.45,z)};
 const drum=(x,z)=>{add(solid,cyl(.9,.9,1.3,10),RED,x,1.3,z,0,0,Math.PI/2*0);add(solid,cyl(.95,.95,.12,10),GOLD,x,.7,z);add(solid,cyl(.95,.95,.12,10),GOLD,x,1.95,z);for(const sx of[-1,1])add(solid,box(.2,1.3,.2),WOOD,x+sx*.8,.65,z)};
 const banner=(x,z,col)=>{add(solid,cyl(.07,.09,6,5),WOOD,x,3,z);add(solid,box(.06,2.4,1.1),col,x,4.6,z+.6);add(solid,sph(.18),GOLD,x,6.1,z)};
 const rock=(x,z,sz)=>add(solid,sph(sz),'#7a7a7e',x,sz*.4,z,0);
 const watchtower=(x,z)=>{ // a Great-Wall style tower with crenellations
  add(solid,box(5,6.5,5),'#9a9a96',x,3.25,z);add(solid,box(5.6,.5,5.6),'#7a7a78',x,6.7,z);
  for(const[u,v]of[[-2.4,-2.4],[0,-2.4],[2.4,-2.4],[-2.4,0],[2.4,0],[-2.4,2.4],[0,2.4],[2.4,2.4]])add(solid,box(.9,.9,.9),'#8a8a86',x+u,7.4,z+v);
  add(solid,box(3,2,3),WALL,x,7.9,z);roof(x,9,z,2.6,1.4,TILE);add(solid,box(1.4,2.2,.1),'#2a2a2a',x,1.1,z-2.55)};

 // ---- the zone: a walled temple compound in the middle, then the outer ring of garden, grove and village
 const pg=spot(0,.45,7);
 if(pg){const[x,z]=pg;
  // a stepped stone terrace with stairs on the front
  add(solid,box(12,.6,12),STONE,x,.3,z);add(solid,box(10.6,.6,10.6),LSTONE,x,.9,z);
  for(let st=0;st<4;st++)add(solid,box(3.4,.3,.9),LSTONE,x,.15+st*.22,z-6.4-(3-st)*.5);
  // the pagoda: five storeys, each smaller, with swept roofs, red pillars, lit windows and a gold spire
  for(let t=0;t<5;t++){const w=6-t*.8,y=1.2+t*3.3;
   add(solid,box(w,2.3,w),t%2?'#c8322a':'#b8322a',x,y+1.15,z);
   for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])add(solid,cyl(.2,.22,2.5,6),DRED,x+sx*w/2,y+1.25,z+sz*w/2);
   add(glow,box(w*.36,1,.08),'#ffcf6a',x,y+1.2,z+w/2+.05);add(glow,box(.08,1,w*.36),'#ffcf6a',x+w/2+.05,y+1.2,z);add(glow,box(w*.36,1,.08),'#ffcf6a',x,y+1.2,z-w/2-.05);
   roof(x,y+2.3,z,w,1.2,t%2?'#2f8f6a':TILE)}
  add(solid,cyl(.12,.16,3,5),GOLD,x,1.2+5*3.3+.7,z);add(glow,sph(.4),'#ffd23d',x,1.2+5*3.3+2.4,z);
  lantern(x-5,2.4,z-5.4,'#ff4a2a');lantern(x+5,2.4,z-5.4,'#ff4a2a');lion(x-3.8,z-7.4,0);lion(x+3.8,z-7.4,0);incense(x,z-8.6)}
 // a courtyard gate and a ring of wall around the compound
 const gt=spot(.5,.75,5);
 if(gt)gateHouse(gt[0],gt[1],r()*6.283);
 for(let k=0;k<3;k++){const sp=spot(.45,.9,3);if(sp)wallSeg(sp[0],sp[1],8+r()*6,r()*3.14)}
 const px=spot(.55,.85,5);if(px)paifang(px[0],px[1],r()*3.14);
 for(let k=0;k<2;k++){const sp=spot(.3,.8,4);if(sp)pavilion(sp[0],sp[1],r()*3.14)}
 const br=spot(.3,.8,4);if(br)bridge(br[0],br[1],r()*3.14);
 const tw=spot(.6,.95,4);if(tw){watchtower(tw[0],tw[1]);const a=r()*3.14,c=Math.cos(a),s=Math.sin(a);for(const sd of[-1,1])for(let u=1;u<=3;u++){const wx=sd*(u*5.4+3.4)*c,wz=-sd*(u*5.4+3.4)*s;if(free(tw[0]+wx,tw[1]+wz,1.6))wallSeg(tw[0]+wx,tw[1]+wz,5.4,a,4.2)}}
 // lanterns, banners, drums, rocks
 for(let k=0;k<12;k++){const sp=spot(.2,.95,.8);if(!sp)continue;add(solid,cyl(.07,.09,2.6,5),'#3a2a1a',sp[0],1.3,sp[1]);lantern(sp[0],2.9,sp[1],k%3?'#ff4a2a':'#ffb02a')}
 for(let k=0;k<3;k++){const sp=spot(.3,.9,.8);if(sp)banner(sp[0],sp[1],k%2?RED:'#d8a82a')}
 for(let k=0;k<2;k++){const sp=spot(.3,.8,1.4);if(sp)drum(sp[0],sp[1])}
 for(let k=0;k<7;k++){const sp=spot(.2,1,1.4);if(sp)rock(sp[0],sp[1],.5+r()*1.0)}
 // blossoming plum trees
 for(let k=0;k<6;k++){const sp=spot(.3,.95,1.8);if(sp)tree(sp[0],sp[1],k%2?'#f08aa8':'#fbd0dc')}
 // bamboo groves with fences: the heart of the Dynasty scenery
 for(let k=0;k<7;k++){const sp=spot(.3,1,2.2);if(sp)bambooGrove(sp[0],sp[1],26,2+r()*1.4)}
 for(let k=0;k<3;k++){const sp=spot(.3,.9,2);if(sp)bambooFence(sp[0],sp[1],7+r()*4,r()*3.14)}
 // paper screens
 for(let k=0;k<4;k++){const sp=spot(.3,.8,2);if(!sp)continue;const[x,z]=sp,a=r()*3.14;
  add(solid,box(2.6,2.1,.12),'#f2e8cc',x,1.05,z,a);add(solid,box(2.8,.12,.2),WOOD,x,2.15,z,a);add(solid,box(2.8,.12,.2),WOOD,x,.06,z,a)}
 const mk=(list,mat)=>list.length?new THREE.Mesh(mergeGeometries(list,false),mat):null;
 const g=new THREE.Group();g.position.set(p.x,gy0,p.z);
 const a=mk(solid,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true})),b=mk(glow,new THREE.MeshBasicMaterial({vertexColors:true,fog:true}));
 if(a)g.add(a);if(b)g.add(b);
 for(const o of g.children){o.matrixAutoUpdate=true;o.frustumCulled=true}
 return g}

const TAG_CSS_ID='riftTag';
export const riftMethods={
 // match start
 riftReset(){
  this.riftLeave();
  this.riftPlanV=riftPlan(this.seed,this.gm);this.riftU=new Array(ZONES.length).fill(0);this.riftWarned=0;this.riftK=0;this.riftTagT=0;this.riftProps=new Map();this.riftZones=[];this.riftLastIn=-2;
 },
 // leaving the match: take the props, the tag and the screen effects away
 riftLeave(){
  if(this.riftProps){for(const g of this.riftProps.values()){if(g.parent)g.parent.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}this.riftProps.clear()}
  this.riftPlanV=null;this.riftZones=[];this.riftK=0;
  const t=document.getElementById(TAG_CSS_ID);if(t)t.style.display='none';
  const f=document.getElementById('riftFx');if(f)f.className='';
 },
 // is this player inside a Dynasty zone right now (past the halfway point of the swap)?
 riftDynastyAt(pos){
  if(!this.riftPlanV||!pos)return false;
  const i=zoneAt(pos.x,pos.z);return i>=0&&this.riftU[i]>.5},
 // guns age in a Dynasty zone: reloads take longer (used by combat.js for the player and the bots)
 riftReloadMul(e){
  const s=e&&e.inv&&e.inv[e.cur];if(s&&s.k==='w'&&WEAPONS[s.w]&&WEAPONS[s.w].dyn)return 1;   // v59: Dynasty weapons are at home here
  return this.riftDynastyAt(e&&e.pos)?RIFT.reloadMul:1},
 // the warning before a shift: banner, bell tolls, the crack in the sky and the screen ripple
 riftWarn(j){
  const plan=this.riftPlanV,names=[],ch=[];
  for(let i=0;i<ZONES.length;i++)if(plan.ep[j-1][i]!==plan.ep[j][i]){names.push(ZONES[i].n);ch.push(i)}
  const msg='RIFT SHIFT: '+(names.slice(0,2).join(', '))+(names.length>2?' and '+(names.length-2)+' more':'')+' are changing era';
  this.hud.announce(msg,'#7ff0ff');
  // v64: a shift every 30 s must not flash the screen all the time, so the crack and glow only show when a changing place is near
  const cam=this.camera.position;let near=false;
  for(const i of ch){const p=ZONES[i];if(Math.hypot(cam.x-p.x,cam.z-p.z)<p.r*RIFT.reach+240){near=true;break}}
  const au=this.audio;if(au){au.play('bell');if(near){setTimeout(()=>{try{au.play('bell')}catch(e){}},900)}}
  if(!near)return;
  let f=document.getElementById('riftFx');
  if(!f){f=document.createElement('div');f.id='riftFx';f.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="38,0 44,9 36,17 47,27 40,37 52,46 45,56" /></svg>';document.body.appendChild(f)}
  f.className='';void f.offsetWidth;f.className='warn';
  const C=plan.cfg||RIFT;
  setTimeout(()=>{if(f&&this.riftPlanV)f.className='swap'},C.warn*1000);
  setTimeout(()=>{if(f)f.className=''},C.warn*1000+3200);
 },
 updateRift(dt){
  const plan=this.riftPlanV;if(!plan||!this.running)return;
  const t=this.t,cam=this.camera.position,fog=this.scene.fog,n=ZONES.length,C=plan.cfg||RIFT;
  // 1) the warning, once per shift
  const nextJ=shiftIndex(t,C)+1;
  if(nextJ<=C.epochs&&t>=shiftTime(nextJ,C)-C.warn&&this.riftWarned<nextJ){this.riftWarned=nextJ;this.riftWarn(nextJ)}
  // 2) every zone's era, and its props
  const zones=[];
  for(let i=0;i<n;i++){
   const u=eraU(plan,i,t),prev=this.riftU[i];this.riftU[i]=u;
   const p=ZONES[i];let g=this.riftProps.get(i);
   if(u>.001&&!g){try{g=propsFor(i,this.seed)}catch(e){console.error('rift props',e);g=new THREE.Group()}this.riftProps.set(i,g);this.scene.add(g)}
   if(g){const near=Math.hypot(cam.x-p.x,cam.z-p.z)<520;g.visible=u>.001&&near;
    const su=smooth(u),x=u-1,up=u>=prev,h=up?1+2.70158*x*x*x+1.70158*x*x:su,sx=.5+.5*su;   // easeOutBack going up
    g.scale.set(sx,Math.max(.001,h),sx)}
   if((prev<.5)!==(u<.5)&&prev!==u&&Math.hypot(cam.x-p.x,cam.z-p.z)<340){ // the moment the era turns over: rings, a rising column and a burst of ink and sparks
    const toD=u>.5,c=new THREE.Vector3(p.x,W.H(p.x,p.z)+.3,p.z),c1=toD?'#ffd23d':'#7ff0ff',c2=toD?'#e0322a':'#c58bff';
    this.fx.ring(c,p.r*.5,'#ffffff',.7);this.fx.ring(c,p.r*.95,c1,1.2);this.fx.ring(c,p.r*1.35,c2,1.7);
    this.fx.burst(p.x,c.y+2,p.z,34,11,c2,1.3,2);
    for(let q=0;q<12;q++)this.fx.puff(p.x+(Math.random()-.5)*5,c.y+q*1.8,p.z+(Math.random()-.5)*5,(Math.random()-.5)*.6,2.2+Math.random()*1.8,(Math.random()-.5)*.6,toD?(q%2?'#2a2a32':'#ffd23d'):(q%2?'#bff8ff':'#c58bff'),1.6+Math.random(),2.2,1.5,.5,0,.5);
    for(let q=0;q<8;q++){const a=q/8*6.283,x=p.x+Math.cos(a)*p.r*.8,z=p.z+Math.sin(a)*p.r*.8;this.fx.burst(x,W.H(x,z)+1,z,7,6,c1,.9,1.5)}}
   if(u>.02)zones.push({x:p.x,z:p.z,R:p.r*RIFT.reach,u})}
  this.riftZones=zones;
  // 3) the air inside a Dynasty zone: warm ink-wash mist and a golden light
  let k=0;
  if(this.state!=='bus'){const gy=W.H(cam.x,cam.z);const i=zoneAt(cam.x,cam.z);if(i>=0)k=this.riftU[i]*clamp(1-(cam.y-gy-18)/50,0,1)}
  this.riftK+=(k-this.riftK)*Math.min(1,dt*1.6);
  const f=this.riftK<.004?0:this.riftK;
  if(f>0){
   fog.color.lerp(new THREE.Color('#a9b3a2'),clamp(f*.8,0,.8));
   fog.far=Math.max(80,fog.far*(1-.3*f));fog.near=Math.min(fog.near,fog.far*.15);this.fogFar=fog.far;
   const u=this.sky.material.uniforms,s=f*.55;
   u.uTop.value.lerp(new THREE.Vector3(.34,.44,.52),s);u.uMid.value.lerp(new THREE.Vector3(.62,.6,.54),s);u.uHz.value.lerp(new THREE.Vector3(.86,.74,.58),s);
   this.sun.color.lerp(new THREE.Color('#ffd9a0'),f*.6);
   if(Math.random()<dt*14*f){const a=Math.random()*6.283,d=4+Math.random()*28,x=cam.x+Math.cos(a)*d,z=cam.z+Math.sin(a)*d;
    this.fx.puff(x,W.H(x,z)+.4+Math.random()*1.5,z,(Math.random()-.5)*.6,.05+Math.random()*.2,(Math.random()-.5)*.6,Math.random()<.6?'#c9d3c2':'#e8d9b0',3.4,2.4,.5,.2*Math.min(1,f*1.4),0,.4)}}
  // 4) healing mist (host only: hit points come from the host)
  if(this.role!=='client'){
   for(const e of this.list){if(!e.alive||e.knocked||e.hp>=e.maxHp)continue;
    const i=zoneAt(e.pos.x,e.pos.z);if(i>=0&&this.riftU[i]>.5)e.hp=Math.min(e.maxHp,e.hp+RIFT.regen*dt)}}
  // 5) the tag: countdown to the next shift, or what the era you are standing in does
  this.riftTagT-=dt;if(this.riftTagT>0)return;this.riftTagT=.25;
  let tag=document.getElementById(TAG_CSS_ID);if(!tag){tag=document.createElement('div');tag.id=TAG_CSS_ID;document.body.appendChild(tag)}
  const me=this.me,inD=me&&me.alive&&this.riftDynastyAt(me.pos);
  let txt;
  if(nextJ>C.epochs)txt=inD?'Dynasty':'';
  else{const left=Math.max(0,shiftTime(nextJ,C)-t);const swapping=shiftIndex(t,C)>0&&t-shiftTime(shiftIndex(t,C),C)<C.swap;
   txt=swapping?'Rift shifting...':'Rift Shift in '+Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0')}
  {const nj=shiftIndex(t,C)+1,lf=nj<=C.epochs?shiftTime(nj,C)-t:99;tag.className=(inD?'dyn':'')+(lf>0&&lf<=C.warn?' soon':'')}
  tag.textContent=(inD?'Dynasty era: guns age, mist heals. ':'')+(this.gm==='siege'?'SIEGE wave '+(this.dynWaveN||0)+'. ':'')+txt;
  tag.style.display=this.running&&txt?'block':'none';
 }
};
