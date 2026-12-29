// v99: what stands in a risen reef: a sunken temple, coral, kelp, giant clams, an old wreck, glowing jellyfish lamps, bubble vents and treasure.
// The layout comes from the match seed, so every machine builds the same one. Solid parts go to `cols`, chests to `chests`, bubble vents to `vents`.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './world.js';
import {mulberry32} from './data.js';

const ZONES=W.POIS;
export const CHEST_BASE=900000;
export const chestId=(zone,k)=>CHEST_BASE+zone*10+k;
const GOLD='#e0b040',STONE='#8fbcb8',LSTONE='#c4e2da',MARB='#f6fff8',DEEP='#3f6a70',WOOD='#5a3a22',CORAL=['#ff6f6a','#ff9a4a','#ff5aa0','#b06af0','#ffd05a'],GLOW=['#6affea','#ff8af0','#8ab4ff'];
const PI2=Math.PI/2;

export function* buildZoneGen(i,seed){   // a generator: the game runs a few milliseconds of it per frame (buildZone below runs it all at once)
 const p=ZONES[i],r=mulberry32((seed|0)+3131+i*97),solid=[],glow=[],cols=[],chests=[],vents=[],taken=[];
 const gy0=W.H(p.x,p.z);
 const add0=(list,geo,col,x,yg,z,ry=0,rx=0,rz=0)=>{ // x,z offsets from the zone centre; yg up from the group (the ground at the zone centre)
  // v108: never geo.clone(): for a sphere or a cylinder that first builds a whole default one and throws it away
  const g=new THREE.BufferGeometry().copy(geo);g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(x,yg,z);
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
 const cor=()=>CORAL[Math.floor(r()*CORAL.length)];
 const branch=(x,z,h,col)=>{ // staghorn coral: a few forked arms with pale tips
  const n=4+Math.floor(r()*3);for(let k=0;k<n;k++){const a=k/n*6.283+r()*.6,t=.35+r()*.35,L=h*(.65+r()*.5),dx=Math.cos(a)*Math.sin(t),dz=Math.sin(a)*Math.sin(t);
   add(solid,cyl(.09*h*.5,.16*h*.5,L,6),col,x+dx*L*.5,Math.cos(t)*L*.5,z+dz*L*.5,0,dz*t/Math.max(.01,Math.sin(t)),-dx*t/Math.max(.01,Math.sin(t)));
   for(const f of[.6,1]){const px=x+dx*L*f,pz=z+dz*L*f,py=Math.cos(t)*L*f;add(solid,cyl(.05*h*.5,.1*h*.5,L*.45,5),col,px+dx*.1,py+L*.16,pz+dz*.1,0,dz*.25,-dx*.25);add(solid,sph(.09*h*.6),'#fff0e4',px+dx*.12,py+L*.38,pz+dz*.12)}}
  Sg(x,z,.5*h,.5*h,h*.9)};
 const fan=(x,z,h,col,ry)=>{ // a sea fan: a flat lattice standing upright
  add(solid,cyl(.1,.16,h*.4,5),col,x,h*.2,z);const c=Math.cos(ry),s=Math.sin(ry);for(let k=-3;k<=3;k++){const a=k*.3,L=h*(1-.05*k*k);add(solid,box(.07,L,.07),col,x+Math.sin(a)*L*.5*c,h*.25+Math.cos(a)*L*.5,z-Math.sin(a)*L*.5*s,ry,0,-a)}for(const f of[.45,.7,.9])add(solid,box(h*f*1.25,.05,.05),col,x,h*.25+h*f*.85,z,ry);Sr(x,z,h*1.1,.3,ry,h*1.1)};
 const brain=(x,z,q,col)=>{add(solid,sph(q),col,x,q*.35,z);add(solid,new THREE.TorusGeometry(q*.82,q*.07,5,16),'#ffe2c8',x,q*.75,z,0,PI2);add(solid,new THREE.TorusGeometry(q*.5,q*.07,5,14),'#ffe2c8',x,q*1.12,z,0,PI2);Sg(x,z,q*1.6,q*1.6,q*1.2)};
 const tubes=(x,z)=>{const c=cor();for(let k=0;k<6;k++){const a=k*1.05,d=k?.55:0,h=1.1+r()*1.6;add(solid,new THREE.CylinderGeometry(.3,.22,h,8,1,true),c,x+Math.cos(a)*d,h/2,z+Math.sin(a)*d,0,(r()-.5)*.25,(r()-.5)*.25);add(solid,cyl(.29,.29,.04,8),'#3a1a40',x+Math.cos(a)*d,h-.12,z+Math.sin(a)*d)}Sg(x,z,1.5,1.5,1.7)};
 const kelp=(x,z,n,rad)=>{for(let b=0;b<n;b++){const a=r()*6.283,d=Math.sqrt(r())*rad,ox=Math.cos(a)*d,oz=Math.sin(a)*d,h=3.5+r()*4.5,ph=r()*6;for(let k=0;k<5;k++)add(solid,box(.26-.02*k,h/5+.05,.05),k%2?'#3f8a3a':'#57a848',x+ox+Math.sin(ph+k)*.18,h*(k+.5)/5,z+oz+Math.cos(ph+k)*.18,ph+k*.4,0,Math.cos(ph+k)*.12);add(glow,sph(.07),'#d8ff8a',x+ox+Math.sin(ph+5)*.18,h+.05,z+oz)}};
 const clam=(x,z,q,ry,chest)=>{ // a giant clam, open towards ry
  const c=Math.cos(ry),s=Math.sin(ry);add(solid,new THREE.SphereGeometry(1.7*q,12,6,0,6.283,1.57,1.57).scale(1,.42,.8),'#e8dcf0',x,.72*q,z,ry);add(solid,cyl(1.55*q,1.5*q,.1,14).scale(1,1,.8),'#ff9ac0',x,.66*q,z,ry);
  add(solid,new THREE.SphereGeometry(1.7*q,12,6,0,6.283,0,1.57).scale(1,.42,.8),'#cbb8dc',x-s*-1*0+s*.95*q,1.35*q,z+c*.95*q,ry,-1.0);for(let k=-2;k<=2;k++)add(solid,box(.14*q,.3*q,.3*q),'#ffffff',x+c*k*.62*q-s*-0,.82*q,z-s*k*.62*q-c*(1.2-Math.abs(k)*.16)*q,ry);
  if(chest===undefined)add(glow,sph(.34*q),'#fff4ff',x,.95*q,z);const h=W.H(p.x+x,p.z+z);S(x,z,2.6*q,2.2*q,h-.4,h+.7*q);if(chest!==undefined)chests.push({k:chest,x:p.x+x,y:h+.7*q,z:p.z+z})};
 const lamp=(x,z,h)=>{const g=GLOW[Math.floor(r()*3)];add(solid,cyl(.05,.08,h,5),DEEP,x,h/2,z);add(glow,new THREE.SphereGeometry(.42,10,6,0,6.283,0,1.7),g,x,h+.05,z);for(let k=0;k<5;k++){const a=k*1.257;add(glow,box(.04,.6+r()*.4,.04),g,x+Math.cos(a)*.24,h-.35,z+Math.sin(a)*.24)}};   // a jellyfish that glows on a stalk
 const rock=(x,z,q)=>{add(solid,sph(q),'#5f7d80',x,q*.35,z);for(let k=0;k<4;k++){const a=r()*6.283;add(solid,cone(.14*q+.05,.2*q+.08,6),'#e8e4d4',x+Math.cos(a)*q*.75,q*.75,z+Math.sin(a)*q*.75)}add(solid,sph(q*.45),cor(),x+q*.5,q*.9,z-q*.2);Sg(x,z,q*1.5,q*1.5,q*1.1)};
 const star=(x,z)=>{const c=r()<.5?'#ff7a3a':'#ff4a6a',a0=r()*6;for(let k=0;k<5;k++){const a=a0+k*1.257;add(solid,cone(.2,.75,5),c,x+Math.cos(a)*.35,.1,z+Math.sin(a)*.35,0,Math.sin(a)*PI2,-Math.cos(a)*PI2)}add(solid,sph(.24),c,x,.08,z)};
 const anchor=(x,z,ry)=>{add(solid,cyl(.16,.16,3.6,7),'#4a5668',x,1.9,z,ry,0,.35);const c=Math.cos(ry),s=Math.sin(ry),at=(u,v)=>[x+u*c,v,z-u*s];for(const[u,v,w,h,q]of[[-.35,2.9,1.8,.2,.35],[.95,.7,.24,1.5,-.6],[-.2,.35,1.5,.26,.1]]){const[a,b,d]=at(u,v);add(solid,box(w,h,.22),'#4a5668',a,b,d,ry,0,q)}{const[a,b,d]=at(-.72,3.75);add(solid,new THREE.TorusGeometry(.32,.08,6,12),'#6a788c',a,b,d,ry)}Sg(x,z,1.6,1.6,2.6)};
 const hoard=(x,z)=>{for(let k=0;k<26;k++){const a=r()*6.283,d=Math.sqrt(r())*1.1;add(k%5?solid:glow,cyl(.13,.13,.05,8),k%3?GOLD:'#ffe27a',x+Math.cos(a)*d,.08+(1.1-d)*.45*r(),z+Math.sin(a)*d,r()*3,(r()-.5)*.9,(r()-.5)*.9)}for(const c of['#ff3a5a','#3ae08a','#4a9aff'])add(glow,new THREE.OctahedronGeometry(.16),c,x+(r()-.5)*1.2,.35,z+(r()-.5)*1.2)};
 const wreck=(x,z,q)=>{ // the ribs and half the hull of an old boat: cover with gaps to shoot through
  const F=q?[0,1]:[1,0],at=(u,v)=>[x+F[0]*u-F[1]*v,z+F[1]*u+F[0]*v],ry=q?-PI2:0;
  add(solid,box(9.4,.34,.4),WOOD,x,.2,z,ry);for(let u=-4;u<=4;u+=1.33)for(const s of[-1,1]){const t=1-Math.abs(u)/7,[a,b]=at(u,s*1.45*t);add(solid,box(.24,2.5*t+.4,.24),'#6b4a2e',a,1.15*t,b,ry,s*.32)}
  for(let k=0;k<4;k++){const[a,b]=at(-.6+k*.25,-1.7-.1*k);add(solid,box(7.4-k*.7,.5,.12),k%2?'#7a5636':'#6b4a2e',a,.45+k*.52,b,ry,-.18)}{const[a,b]=at(-.3,-1.8);Sr(a,b,7,.4,ry,2.3)}
  {const[a,b]=at(2.2,.2);add(solid,cyl(.16,.2,4.6,7),'#7a5636',a,1.7,b,ry,0,-.75)}for(const u of[-3,0,3]){const[a,b]=at(u,1.6);branch(a,b,1,cor())}};
 const arch=(x,z,q)=>{ // a coral arch to run through
  const n=11,c=cor(),F=q?[0,1]:[1,0];for(let k=0;k<=n;k++){const a=k/n*Math.PI,u=Math.cos(a)*3.1,y=Math.sin(a)*4.6,R=.62+.12*Math.sin(k*2.3);add(solid,sph(R),k%3?c:'#ffc9a8',x+F[0]*u,y+.1,z+F[1]*u);if(k%2)add(solid,cone(.22,.8,5),'#ffe6d4',x+F[0]*u*1.12,y*1.12+.35,z+F[1]*u*1.12);if(y<3.2){const h=W.H(p.x+x+F[0]*u,p.z+z+F[1]*u);S(x+F[0]*u,z+F[1]*u,1.1,1.1,h+Math.max(-.6,y-.8),h+y+.7)}}};
 const vent=(x,z)=>{ // a bubble vent: step on it and it throws you up
  add(solid,cyl(1.0,1.35,.34,12),'#4f7478',x,.12,z);add(solid,new THREE.TorusGeometry(1.0,.17,6,16),'#8ac0b8',x,.3,z,0,PI2);add(glow,cyl(.86,.86,.06,14),'#7ff4ff',x,.3,z);for(let k=0;k<5;k++)add(glow,sph(.1+r()*.1),'#dffcff',x+(r()-.5),.6+k*.45,z+(r()-.5));vents.push({x:p.x+x,z:p.z+z,y:W.H(p.x+x,p.z+z)+.3})};

 // ================== the main building
 const plinth=(x,z,half,lo,hi)=>{
  const Yf=hi+.55,n=Math.max(1,Math.min(7,Math.ceil((Yf-lo)/.55))),step=(Yf-lo)/n;
  for(let k=1;k<=n;k++){const h=half+(n-k)*.6,top=lo+k*step;addA(solid,box(h*2,top-lo+1.4,h*2),k%2?STONE:LSTONE,x,(lo-1.4+top)/2,z);S(x,z,h*2,h*2,lo-1.4,top)}
  return{Yf}};
 // the sunken temple: columns, a sea god holding a trident, stairs up to a flat roof with the better chest
 const temple=st=>{
  const q=Math.floor(r()*4),F=frame(st.x,st.z,q),{Yf}=plinth(st.x,st.z,5.6,st.lo,st.hi),H0=3.4,Yr=Yf+H0,Yt=Yr+.4;
  for(const[u,v]of[[-4.6,-4.6],[-1.7,-4.6],[1.7,-4.6],[4.6,-4.6],[-4.6,4.6],[-1.6,4.6],[1.6,4.6],[4.6,4.6],[-4.6,-1.6],[-4.6,1.6]]){const[a,b]=F.pos(u,v);addA(solid,cyl(.36,.42,H0-.4,10),MARB,a,Yf+H0/2,b);addA(solid,box(1.05,.22,1.05),LSTONE,a,Yf+.11,b);addA(solid,box(1.05,.22,1.05),LSTONE,a,Yr-.11,b);addA(solid,new THREE.TorusGeometry(.4,.07,5,12),cor(),a,Yf+.9+r()*1.4,b,0,PI2);S(a,b,.8,.8,Yf,Yr)}
  // roof slab with a stairwell along the east side, and 13 steps up
  bl(F,LSTONE,-1.1,0,8,10.4,Yr,Yt);bl(F,LSTONE,4.1,4.35,2.4,1.7,Yr,Yt);bl(F,LSTONE,5,-.85,.6,8.7,Yr,Yt);
  for(let k=0;k<14;k++)bl(F,k%2?STONE:'#91b5b0',3.8,-3.6+k*.52,1.7,.52,Yf,Yf+(H0+.4)/14*(k+1));
  bl(F,STONE,4.85,0,.35,7.4,Yf,Yf+1.1);
  for(const v of[-5.05,5.05])bl(F,MARB,-1.1,v,7.6,.3,Yt,Yt+.55);bl(F,MARB,-4.95,0,.3,10,Yt,Yt+.55);bl(F,MARB,2.75,.3,.24,6.8,Yt,Yt+.7);
  // Neptune
  {const[a,b]=F.pos(-1.2,2.7);addA(solid,cyl(1.1,1.25,.6,10),DEEP,a,Yf+.3,b);const gr='#6fb09a';addA(solid,cone(.75,1.5,8),gr,a,Yf+1.25,b,0,Math.PI);addA(solid,box(.8,.8,.45),gr,a,Yf+2.1,b,q*PI2);addA(solid,sph(.3),gr,a,Yf+2.75,b);addA(solid,cone(.24,.5,6),'#e8f4ee',a,Yf+2.5,b,0,Math.PI);addA(solid,cone(.3,.22,5),GOLD,a,Yf+3.05,b);const[c,d]=F.pos(-.5,2.4);addA(solid,cyl(.05,.05,2.9,6),GOLD,c,Yf+1.8,d);for(const w of[-.2,0,.2]){const[e,f]=F.pos(-.5+w,2.4);addA(solid,cone(.06,.5,4),GOLD,e,Yf+3.2,f)}S(a,b,2,2,Yf,Yf+3)}
  gl(F,'#7ff4ff',-1.2,-.6,3,3,Yf,Yf+.05);gl(F,'#dffcff',-1.2,-.6,1.6,1.6,Yf+.05,Yf+.08);
  for(const[u,v]of[[-3.6,-3.4],[1.2,-3.4],[-3.6,3.6],[1.4,3.8]]){const[a,b]=F.pos(u,v);addA(glow,sph(.24),GLOW[1],a,Yf+2.9,b);addA(solid,cyl(.02,.02,.3,4),DEEP,a,Yf+3.2,b)}
  {const[a,b]=F.pos(-3.4,.2);chests.push({k:0,x:p.x+a,y:Yf,z:p.z+b});const[c,d]=F.pos(-2.6,-2.6);chests.push({k:1,x:p.x+c,y:Yt,z:p.z+d})}
  {const[a,b]=F.pos(-1.2,3.2);for(let k=0;k<5;k++){const h=1.2+r()*1.6;addA(solid,cyl(.1,.2,h,6),CORAL[k%5],a+(k-2)*.55,Yt+h/2,b+(r()-.5));addA(solid,sph(.17),'#ffe8dc',a+(k-2)*.55,Yt+h,b)}S(a,b,2.6,1.4,Yt,Yt+1.6)}
 };

 // ---- the reef: the temple first (largest), then everything else around it
 let built=0;
 {const st=site(5.6,8.6,2.8);if(st){temple(st);built=2}}
 yield;
 if(!built){const sp=spot(0,.9,2.6);const[x,z]=sp||[0,0];clam(x,z,1.35,r()*6.283,0)}
 {const sp=spot(.3,.9,4.4);if(sp)wreck(sp[0],sp[1],r()<.5?0:1)}
 for(let k=0;k<2;k++){const sp=spot(.3,.95,4);if(sp)arch(sp[0],sp[1],r()<.5?0:1);yield}
 for(let k=0;k<4;k++){const sp=spot(.25,1,1.8);if(sp)vent(sp[0],sp[1])}
 for(let k=0;k<2;k++){const sp=spot(.3,.9,2.4);if(sp)clam(sp[0],sp[1],.8+r()*.3,r()*6.283)}
 {const sp=spot(.3,.9,2);if(sp)anchor(sp[0],sp[1],r()*6.283)}
 yield;
 for(let k=0;k<15;k++){const sp=spot(.2,1.05,1.2);if(sp)branch(sp[0],sp[1],1.4+r()*1.5,cor())}
 yield;
 for(let k=0;k<9;k++){const sp=spot(.2,1.05,1.3);if(sp)fan(sp[0],sp[1],1.6+r()*1.2,cor(),r()<.5?0:PI2)}
 for(let k=0;k<6;k++){const sp=spot(.2,1,1.4);if(sp)brain(sp[0],sp[1],.8+r()*.7,cor())}
 for(let k=0;k<3;k++){const sp=spot(.2,1,1.4);if(sp)tubes(sp[0],sp[1])}
 yield;
 for(let k=0;k<7;k++){const sp=spot(.3,1.05,2);if(sp)kelp(sp[0],sp[1],9,1.7)}
 for(let k=0;k<11;k++){const sp=spot(.15,.98,.8);if(sp)lamp(sp[0],sp[1],1.8+r()*1.6)}
 yield;
 for(let k=0;k<6;k++){const sp=spot(.2,1,1.4);if(sp)rock(sp[0],sp[1],.6+r()*.8)}
 for(let k=0;k<8;k++){const sp=spot(.1,1,.6);if(sp)star(sp[0],sp[1])}
 // a carpet of small coral tufts, anemones and shells: only looks
 for(let k=0;k<46;k++){const a=r()*6.283,d=Math.sqrt(r())*p.r*1.08,x=Math.cos(a)*d,z=Math.sin(a)*d;if(!free(x,z,.35))continue;const c=cor(),q=r();
  if(q<.4)for(let j=0;j<6;j++){const b=j*1.05;add(solid,cyl(.03,.07,.35+r()*.35,5),c,x+Math.cos(b)*.16,.2,z+Math.sin(b)*.16,0,Math.sin(b)*.5,-Math.cos(b)*.5)}
  else if(q<.7){add(solid,cyl(.3,.36,.22,9),c,x,.1,z);for(let j=0;j<8;j++){const b=j*.785;add(glow,cyl(.02,.035,.34,4),j%2?'#ffd8f0':GLOW[k%3],x+Math.cos(b)*.2,.34,z+Math.sin(b)*.2,0,Math.sin(b)*.45,-Math.cos(b)*.45)}}
  else{add(solid,cyl(1.1+r(),1.3+r(),.08,9),'#f0e2b0',x,.0,z);add(solid,cone(.16,.4,7),'#ffe9dc',x+.3,.12,z,r()*6,1.3)}}
 for(let k=0;k<3;k++){const sp=spot(.2,.8,1.4);if(sp)hoard(sp[0],sp[1])}
 yield;
 const mk=(list,mat)=>list.length?new THREE.Mesh(mergeGeometries(list,false),mat):null;
 const g=new THREE.Group();g.position.set(p.x,gy0,p.z);
 const a=mk(solid,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide}));yield;const b=mk(glow,new THREE.MeshBasicMaterial({vertexColors:true,fog:true}));
 if(a){a.castShadow=true;a.receiveShadow=true;g.add(a)}if(b)g.add(b);
 for(const o of g.children){o.matrixAutoUpdate=true;o.frustumCulled=true}
 return{group:g,cols,chests,vents};
}

export function buildZone(i,seed){const it=buildZoneGen(i,seed);let r;do{r=it.next()}while(!r.done);return r.value}
