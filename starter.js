// Starter Island (v81 full replacement): "Sunset Skyport" - a floating island at dusk with a hex plaza, a DJ booth, a lighthouse,
// a pond and waterfall, market stalls, a hot-air balloon and fireflies. (v41-v80 was the daytime island.)
// Old header follows.
// The plaza has a sign arch, a dance stage, bunting, lamp posts, a campfire, shop huts and training dummies.
// The party's Battle Bus is parked on a runway at the north edge. "Play" flies it north towards the real map,
// which is drawn as a distant floating island so the flight has a destination (see App.boardThen).
import * as THREE from 'three';
import {charTex,artKey,makeBusModel} from './shared.js';
import {Post} from './post.js';
import {SUN_VEC} from './sunvec.js';

const ISLAND_R=50;               // walkable radius (the land and its floating base reach a little further)
const SEA_Y=-24;                 // the sea sits well below, so the island floats above it
const PLAZA_H=3.2;               // height of the flat plaza
const BUS_Z=-38;                 // the bus waits on the runway at the north edge
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const hash=(i,j)=>{let h=Math.imul(i,374761393)^Math.imul(j,668265263);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967295};
const vnoise=(x,z)=>{const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
 const a=hash(ix,iz),b=hash(ix+1,iz),c=hash(ix,iz+1),d=hash(ix+1,iz+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};

// the land height: a flat hex plaza, a rocky headland for the lighthouse, a pond bowl to the west, and a pier corridor to the north
const POND={x:-25,z:14},POND_R=8.5,LIGHT={x:31,z:-10};
export function islandH(x,z){
 const r=Math.hypot(x,z);
 let h=PLAZA_H-3.6*sstep(36,52,r);
 h+=3.4*(1-sstep(5,14,Math.hypot(x-LIGHT.x,z-LIGHT.z)));
 h-=2.7*(1-sstep(POND_R-3,POND_R+4,Math.hypot(x-POND.x,z-POND.z)));
 h+=(vnoise(x*.09+3,z*.09+7)-.5)*.9*sstep(10,22,r)*(1-sstep(40,50,r));
 if(Math.abs(x)<3.6&&z<-23)h=PLAZA_H+.05;
 return h}

// ---------- materials and little textures
const matCache={};
const P=(c,emi)=>{const k=c+'|'+(emi||'');return matCache[k]||(matCache[k]=new THREE.MeshLambertMaterial(Object.assign({color:c,flatShading:true},emi?{emissive:emi,emissiveIntensity:.7}:{})))};
function canvasTex(w,h,draw){const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t}
function rrect(x,X,Y,W,H,R){x.beginPath();x.moveTo(X+R,Y);x.arcTo(X+W,Y,X+W,Y+H,R);x.arcTo(X+W,Y+H,X,Y+H,R);x.arcTo(X,Y+H,X,Y,R);x.arcTo(X,Y,X+W,Y,R);x.closePath()}
function labelTex(text,w,h,c1,c2,fg){return canvasTex(w,h,(x)=>{
 const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;rrect(x,8,8,w-16,h-16,h*.22);x.fill();
 x.lineWidth=h*.06;x.strokeStyle='#ffffff';x.stroke();
 x.font=`bold ${Math.round(h*.46)}px Arial Black, Arial`;x.textAlign='center';x.textBaseline='middle';
 x.lineWidth=h*.09;x.strokeStyle='rgba(0,0,0,.65)';x.strokeText(text,w/2,h/2+2);x.fillStyle=fg;x.fillText(text,w/2,h/2+2)})}
function stoneTex(){const t=canvasTex(128,128,(x)=>{x.fillStyle='#cdd2d8';x.fillRect(0,0,128,128);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=hash(i,j)*16-8;x.fillStyle=`rgb(${200+v},${206+v},${214+v})`;x.fillRect(i*32+2,j*32+2,28,28)}});
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t}
function hexTex(){const t=canvasTex(256,256,(x)=>{x.fillStyle='#8a6a40';x.fillRect(0,0,256,256);
 const R=40,hh=R*Math.sqrt(3);x.lineWidth=3;
 for(let r=-1;r<6;r++)for(let c=-1;c<6;c++){const cx=c*R*1.5,cy=r*hh+(c%2?hh/2:0);x.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3;x[k?'lineTo':'moveTo'](cx+Math.cos(a)*(R-2),cy+Math.sin(a)*(R-2))}x.closePath();
  const v=hash(r+9,c+9)*14;x.fillStyle=`rgb(${226+v},${204+v},${150+v})`;x.fill();x.strokeStyle='#8a6a40';x.stroke()}});
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2.2,2.2);return t}
// a name label that always faces the camera (canvas texture on a sprite)
function nameTag(name,col){
 const cv=document.createElement('canvas');cv.width=256;cv.height=64;const x=cv.getContext('2d');
 const label=String(name||'Player').slice(0,16);
 x.font='bold 26px Arial Black, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='rgba(0,0,0,.85)';
 x.strokeText(label,128,34);x.fillStyle=col||'#ffffff';x.fillText(label,128,34);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));
 s.scale.set(3,.75,1);s.position.y=2.45;return s}
const mesh=(geo,m,x,y,z,sc)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(sc)o.scale.set(sc[0],sc[1],sc[2]);o.castShadow=o.receiveShadow=true;return o};

// shared geometry
const G={
 trunk:new THREE.CylinderGeometry(.2,.3,1,7),
 canopy:new THREE.IcosahedronGeometry(1,1),
 bush:new THREE.IcosahedronGeometry(1,0),
 leaf:(()=>{const g=new THREE.ConeGeometry(.55,3.2,4);g.rotateX(Math.PI/2);return g})(),
 rock:new THREE.DodecahedronGeometry(1,0),
 flame:new THREE.ConeGeometry(.32,1.1,6),
 cone:new THREE.ConeGeometry(1,1,16),
 box:new THREE.BoxGeometry(1,1,1),
 pole:new THREE.CylinderGeometry(.08,.08,1,6),
 flag:new THREE.PlaneGeometry(.5,.6),
};
const GREENS=['#2fae5a','#3fc06a','#22964f','#6fd26a'];

export class StarterIsland{
 constructor(renderer,input){
  this.renderer=renderer;this.input=input;
  try{this.lowQ=(JSON.parse(localStorage.getItem('brg_settings')||'{}').quality)==='Low'}catch(e){this.lowQ=false}
  this.scene=new THREE.Scene();
  this.scene.fog=new THREE.Fog('#c4eef2',130,760);
  this.camera=new THREE.PerspectiveCamera(50,1,.1,1400);
  this.camYaw=0;this.camPos=new THREE.Vector3(0,6,12);
  this.t=0;this.heroYaw=Math.PI;this.dance=0;this.char=null;this.view='front';this.boardT=null;this.onBoard=null;
  this.sunDir=new THREE.Vector3(-330,330,-560).normalize();this.crowd=[];this.flames=[];this.lamps=[];this.flags=[];this.hero=new THREE.Group();this.scene.add(this.hero);
  this.buildLights();this.buildSky();this.buildIsland();this.buildPlaza();this.buildTrees();this.buildDecor();this.buildBus();this.buildBackdrop();this.buildHero();
  this.reset();
 }

 buildLights(){
  this.scene.add(new THREE.HemisphereLight('#d2f0ff','#6ac49a',1.25));
  const sun=new THREE.DirectionalLight('#fff0cc',2.2);sun.position.set(-70,95,45);sun.castShadow=!this.lowQ;
  sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-60;sc.right=60;sc.top=60;sc.bottom=-60;sc.near=1;sc.far=400;sc.updateProjectionMatrix();
  sun.shadow.bias=-5e-4;sun.shadow.normalBias=.4;this.scene.add(sun);this.scene.add(sun.target);
 }

 // a dusk sky: violet overhead, rose and gold at the horizon, a low sun, early stars, pink clouds
 buildSky(){
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
   vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 vP;void main(){vec3 d=normalize(vP);float h=d.y;vec3 top=vec3(.10,.46,.92),mid=vec3(.36,.72,.95),hz=vec3(.80,.94,.96),bot=vec3(.55,.85,.9);vec3 c=h>0.?mix(hz,mid,smoothstep(0.,.28,h)):mix(hz,bot,min(1.,-h*3.));c=mix(c,top,smoothstep(.25,.85,h));vec2 g=floor(d.xz/(d.y+1.3)*170.);float s=step(.993,fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453));c+=vec3(s)*0.;gl_FragColor=vec4(c,1.);}'});
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(1000,24,16),mat);this.scene.add(this.sky);
  const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(75,36),new THREE.MeshBasicMaterial({color:'#fffbe0',fog:false,transparent:true,opacity:.95}));
  sunDisc.position.set(-330,330,-560);sunDisc.lookAt(0,0,0);this.scene.add(sunDisc);
  const halo=new THREE.Mesh(new THREE.CircleGeometry(170,36),new THREE.MeshBasicMaterial({color:'#fff2b0',fog:false,transparent:true,opacity:.25,depthWrite:false}));
  halo.position.set(-330,330,-559);halo.lookAt(0,0,0);this.scene.add(halo);
  this.clouds=[];const cm=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.9,fog:false});
  for(let i=0;i<14;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),cm);
   const a=i/14*6.283+hash(i,3),d=240+hash(i,5)*240;c.position.set(Math.cos(a)*d,-20+hash(i,9)*80,Math.sin(a)*d);
   c.scale.set(60+hash(i,1)*90,9+hash(i,2)*8,26+hash(i,4)*40);this.scene.add(c);this.clouds.push(c)}
 }

 // the ground, its floating rock base, the sea, a pond with a waterfall, and a glowing spawn pad
 buildIsland(){
  const seg=120,size=124;const geo=new THREE.PlaneGeometry(size,size,seg,seg);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,col=new Float32Array(pos.count*3),c=new THREE.Color();
  const sand=new THREE.Color('#fbefc8'),sand2=new THREE.Color('#ecd7a0'),rock=new THREE.Color('#9a9484'),rock2=new THREE.Color('#6e6a5e');
  const g1=new THREE.Color('#3fc06a'),g2=new THREE.Color('#1f9a55'),g3=new THREE.Color('#9aea6a');
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),h=islandH(x,z);pos.setY(i,h);
   const sl=Math.hypot(islandH(x+.6,z)-islandH(x-.6,z),islandH(x,z+.6)-islandH(x,z-.6))/1.2;
   if(h<1.7)c.copy(sand).lerp(sand2,vnoise(x*.3,z*.3));
   else if(sl>.6)c.copy(rock).lerp(rock2,vnoise(x*.3,z*.3));
   else c.copy(g1).lerp(g2,vnoise(x*.15+4,z*.15)).lerp(g3,vnoise(x*.4,z*.4+9)*.5);
   col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
  const land=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));land.receiveShadow=true;this.scene.add(land);
  const base=new THREE.Mesh(new THREE.ConeGeometry(53,27,9),P('#8a7358'));base.rotation.x=Math.PI;base.position.set(0,-15,0);base.castShadow=true;this.scene.add(base);
  const under=new THREE.Mesh(new THREE.ConeGeometry(20,16,7),P('#5e4c3a'));under.rotation.x=Math.PI;under.position.set(-4,-20,4);this.scene.add(under);
  for(let i=0;i<14;i++){const a=hash(i,21)*6.283,d=20+hash(i,22)*20;const s=2+hash(i,23)*5;
   const st=new THREE.Mesh(new THREE.ConeGeometry(1.3,s,5),P('#8a7a62'));st.rotation.x=Math.PI;st.position.set(Math.cos(a)*d,-16-hash(i,24)*5,Math.sin(a)*d);this.scene.add(st)}
  // glowing crystals poking out of the underside
  for(let i=0;i<7;i++){const a=i/7*6.283+.4,d=30+hash(i,26)*8;const cr=new THREE.Mesh(new THREE.OctahedronGeometry(1.4,0),P('#7ff0ff','#2ad4ff'));
   cr.scale.set(.7,1.8,.7);cr.position.set(Math.cos(a)*d,-12-hash(i,27)*4,Math.sin(a)*d);cr.rotation.z=hash(i,28)-.5;this.scene.add(cr);(this.crystals||(this.crystals=[])).push(cr)}
  const water=new THREE.Mesh(new THREE.CircleGeometry(700,48),new THREE.MeshPhongMaterial({color:'#14b4cc',transparent:true,opacity:.93,shininess:100,specular:'#ffffff'}));
  water.rotation.x=-Math.PI/2;water.position.y=SEA_Y;this.scene.add(water);this.water=water;
  // the pond
  const pond=new THREE.Mesh(new THREE.CircleGeometry(POND_R,28),new THREE.MeshPhongMaterial({color:'#3ae8d4',transparent:true,opacity:.8,shininess:80,specular:'#ffffff'}));
  pond.rotation.x=-Math.PI/2;pond.position.set(POND.x,1.55,POND.z);this.scene.add(pond);this.pond=pond;
  // waterfall pouring off the west edge into the sea
  const wf=new THREE.Mesh(new THREE.BoxGeometry(4,26,.5),new THREE.MeshBasicMaterial({color:'#cdf3ff',transparent:true,opacity:.6,depthWrite:false}));
  wf.position.set(-50,-11,14);wf.rotation.y=Math.PI/2-.28;this.scene.add(wf);this.fall=wf;
  // spawn pad: two glowing rings and a faint beam
  const ring=new THREE.Mesh(new THREE.RingGeometry(3.2,3.9,48),new THREE.MeshBasicMaterial({color:'#2ad4ff',transparent:true,opacity:.8,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=islandH(0,0)+.07;this.scene.add(ring);this.padRing=ring;
  const ring2=new THREE.Mesh(new THREE.RingGeometry(5.2,5.5,6),new THREE.MeshBasicMaterial({color:'#ffb02e',transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));
  ring2.rotation.x=-Math.PI/2;ring2.position.y=islandH(0,0)+.09;this.scene.add(ring2);this.padRing2=ring2;
 }

 // the plaza: hex tiles with glowing seams, the skyport gate at the pier, a DJ booth, string lights, lanterns, benches
 buildPlaza(){
  const tex=hexTex();
  const plaza=new THREE.Mesh(new THREE.CircleGeometry(15,6),new THREE.MeshLambertMaterial({map:tex}));
  plaza.rotation.x=-Math.PI/2;plaza.rotation.z=Math.PI/6;plaza.position.y=PLAZA_H+.05;plaza.receiveShadow=true;this.scene.add(plaza);
  const rim=new THREE.Mesh(new THREE.RingGeometry(15,15.5,6),new THREE.MeshBasicMaterial({color:'#ffb02e'}));
  rim.rotation.x=-Math.PI/2;rim.rotation.z=Math.PI/6;rim.position.y=PLAZA_H+.07;this.scene.add(rim);
  // the gate where the pier begins
  const gz=-22,gy=PLAZA_H;
  for(const sx of[-5,5]){this.scene.add(mesh(G.box,P('#b88a4a'),sx,gy+2.6,gz,[.9,5.2,.9]));
   const orb=new THREE.Mesh(new THREE.SphereGeometry(.55,10,8),P('#ffd060','#ffa020'));orb.position.set(sx,gy+5.5,gz);this.scene.add(orb);this.lamps.push(orb)}
  this.scene.add(mesh(G.box,P('#b88a4a'),0,gy+5.2,gz,[10.9,.6,.8]));
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(9.4,2.5),new THREE.MeshBasicMaterial({map:labelTex('PIXEL ROYALE',1024,270,'#ff9a2e','#e0452b','#ffffff'),transparent:true,side:THREE.DoubleSide}));
  sign.position.set(0,gy+3.9,gz);this.scene.add(sign);
  const bt=new THREE.Mesh(new THREE.PlaneGeometry(4.6,.9),new THREE.MeshBasicMaterial({map:labelTex('BATTLE BUS  >',512,110,'#3ae8d4','#1b8aa8','#ffffff'),transparent:true,side:THREE.DoubleSide}));
  bt.position.set(0,gy+5.9,gz);this.scene.add(bt);
  // DJ booth to the east with speakers and a pulsing neon front
  const bx=15,bz=6;
  this.scene.add(mesh(G.box,P('#9a6a3a'),bx,gy+.5,bz,[7,1,3.4]));
  const strip=mesh(G.box,P('#ff9a2e','#ff7a10'),bx-3.6,gy+.55,bz,[.14,.7,3.1]);this.scene.add(strip);this.stageStrip=strip;
  for(const dz of[-2.6,2.6]){this.scene.add(mesh(G.box,P('#6a4426'),bx,gy+1.5,bz+dz,[1.4,3,1.2]));
   const w=new THREE.Mesh(new THREE.CircleGeometry(.45,16),P('#ffd060','#ffa020'));w.position.set(bx-.72,gy+1.1,bz+dz);w.rotation.y=-Math.PI/2;this.scene.add(w);(this.woofers||(this.woofers=[])).push(w)}
  this.scene.add(mesh(G.box,P('#3ae8d4','#10c0b0'),bx,gy+1.35,bz,[1.6,.35,1]));
  {const th=new THREE.Mesh(new THREE.ConeGeometry(5.2,2.4,8),P('#c9a25a'));th.position.set(bx,gy+4.4,bz);th.castShadow=true;this.scene.add(th);for(const dz of[-2.6,2.6])this.scene.add(mesh(G.box,P('#b88a4a'),bx,gy+2.6,bz+dz,[.25,3.6,.25]))}
  // torch poles around the plaza, with strings of warm bulbs between them
  const poles=[];for(let k=0;k<6;k++){const a=k/6*6.283+.52;const x=Math.cos(a)*16.5,z=Math.sin(a)*16.5;const y=islandH(x,z);
   this.scene.add(mesh(G.pole,P('#b88a4a'),x,y+2.1,z,[1.6,4.2,1.6]));poles.push({x,y,z});
   const lamp=new THREE.Mesh(new THREE.SphereGeometry(.42,8,6),P('#ffb24a','#ff8a1a'));lamp.position.set(x,y+4.5,z);this.scene.add(lamp);this.lamps.push(lamp)}
  for(let k=0;k<6;k++){const a=poles[k],b=poles[(k+1)%6];
   for(let u=.1;u<=.91;u+=.1){const x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u;const y=(a.y+(b.y-a.y)*u)+4.1-Math.sin(u*Math.PI)*.8;
    const f=new THREE.Mesh(new THREE.SphereGeometry(.14,6,5),new THREE.MeshBasicMaterial({color:['#ff5a5f','#ffd23d','#4adf7a','#4aa0ff'][(k+Math.round(u*10))%4]}));
    f.position.set(x,y,z);this.scene.add(f);this.flags.push(f)}}
  for(let k=0;k<4;k++){const a=k/4*6.283+.8;const x=Math.cos(a)*10,z=Math.sin(a)*10;const y=islandH(x,z);
   const b=new THREE.Group();b.position.set(x,y,z);b.rotation.y=-a+Math.PI/2;this.scene.add(b);
   b.add(mesh(G.box,P('#8a5a3a'),0,.55,0,[2.4,.2,.8]));
   for(const lx of[-1,1])b.add(mesh(G.box,P('#6a4426'),lx*1,.25,0,[.2,.5,.7]));
   b.add(mesh(G.box,P('#8a5a3a'),0,.95,-.35,[2.4,.6,.15]))}
 }

 // round trees, pink blossom trees and palms
 buildTrees(){
  const trunkMat=P('#7a4e2b');
  const okSpot=(x,z)=>!(Math.abs(x)<8&&z<-18)&&Math.hypot(x-POND.x,z-POND.z)>POND_R+2&&!(Math.abs(x-15)<9&&Math.abs(z-6)<8)&&Math.hypot(x-LIGHT.x,z-LIGHT.z)>7&&!(Math.abs(z-27)<6&&Math.abs(x)<16);
  const blossom=['#ff9ac1','#ffb3d1','#f27aa8'];
  for(let i=0;i<22;i++){
   if(this.lowQ&&i%2)continue;
   const a=hash(i,1)*6.283,r=19+hash(i,2)*27;const x=Math.cos(a)*r,z=Math.sin(a)*r;
   if(r<18||islandH(x,z)<1.2||!okSpot(x,z))continue;
   const s=.8+hash(i,3)*.6,y=islandH(x,z),g=new THREE.Group();g.position.set(x,y,z);this.scene.add(g);
   const th=3.2*s;g.add(mesh(G.trunk,trunkMat,0,th/2,0,[s,th,s]));
   const pink=hash(i,5)<.12,pal=pink?blossom:GREENS;const cm=P(pal[(hash(i,4)*pal.length)|0]);
   for(let k=0;k<3;k++){const o=new THREE.Vector3(hash(i,10+k)-.5,0,hash(i,20+k)-.5).multiplyScalar(1.3*s);
    g.add(mesh(G.canopy,cm,o.x,th+1.2*s+hash(i,30+k)*.6*s,o.z,[2.1*s,1.8*s,2.1*s]))}
  }
  const palmLeaf=P('#2fae5a'),palmLeaf2=P('#1f9a4c'),coco=P('#5a3a1e');
  for(let i=0;i<46;i++){if(this.lowQ&&i%2)continue;const a=hash(i,43)*6.283,r=(i<18?40+hash(i,40)*8:16+hash(i,44)*26);const x=Math.cos(a)*r,z=Math.sin(a)*r;if(!okSpot(x,z)||islandH(x,z)<.5)continue;
   const s=1.1+hash(i,41)*.5,g=new THREE.Group();g.position.set(x,islandH(x,z),z);this.scene.add(g);
   const lean=(hash(i,42)-.5)*.9;
   const trunk=mesh(G.trunk,P('#9a6a38'),lean*.5,2.9*s,0,[.8*s,5.8*s,.8*s]);trunk.rotation.z=-lean*.18;g.add(trunk);
   const top=new THREE.Group();top.position.set(lean*1.05*s,5.8*s,0);g.add(top);
   for(let k=0;k<8;k++){const piv=new THREE.Group();piv.rotation.y=k/8*6.283+hash(i,k);piv.rotation.x=-.18-hash(i,50+k)*.35;piv.add(mesh(G.leaf,k%2?palmLeaf:palmLeaf2,0,0,1.9*s,[1.1*s,.9*s,1.15*s]));top.add(piv)}
   for(let k=0;k<3;k++)top.add(mesh(G.bush,coco,Math.cos(k*2.1)*.4*s,-.3*s,Math.sin(k*2.1)*.4*s,[.28*s,.28*s,.28*s]));
   (this.palms||(this.palms=[])).push(top)}
  for(let i=0;i<22;i++){const a=i/22*6.283+hash(i,7)*.4,d=45+hash(i,8)*6;const x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.abs(x)<6&&z<-18)continue;
   const s=.9+hash(i,11)*1.5;const m=mesh(G.rock,P('#8c8a80'),x,islandH(x,z)+s*.15,z,[s,s*.7,s]);m.rotation.set(hash(i,2)*3,hash(i,4)*3,0);this.scene.add(m)}
  for(let i=0;i<26;i++){const a=hash(i,50)*6.283,r=16+hash(i,51)*30;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(islandH(x,z)<1||!okSpot(x,z))continue;
   const s=.8+hash(i,52)*.8;this.scene.add(mesh(G.bush,P(GREENS[(hash(i,53)*GREENS.length)|0]),x,islandH(x,z)+.5*s,z,[1.3*s,.9*s,1.3*s]))}
  const petals=['#ff4a7a','#ffd23d','#ff8a2e','#ff6ea8'];
  for(let i=0;i<30;i++){const a=hash(i,60)*6.283,r=18+hash(i,61)*26;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(islandH(x,z)<1||!okSpot(x,z))continue;
   for(let k=0;k<3;k++){const fx=x+(hash(i,62+k)-.5)*1.2,fz=z+(hash(i,70+k)-.5)*1.2;this.scene.add(mesh(G.bush,P(petals[(i+k)%petals.length]),fx,islandH(fx,fz)+.2,fz,[.3,.3,.3]))}}
  // lily pads on the pond
  for(let i=0;i<9;i++){const a=hash(i,90)*6.283,d=hash(i,91)*(POND_R-2);const lp=new THREE.Mesh(new THREE.CircleGeometry(.5,8),new THREE.MeshBasicMaterial({color:i%3?'#3fbf6a':'#ff9ac1',side:THREE.DoubleSide}));
   lp.rotation.x=-Math.PI/2;lp.position.set(POND.x+Math.cos(a)*d,1.58,POND.z+Math.sin(a)*d);this.scene.add(lp)}
 }

 // lighthouse, campfire, market stalls, crates, dummies, a hot-air balloon and fireflies
 buildDecor(){
  const ly=islandH(LIGHT.x,LIGHT.z),lh=new THREE.Group();lh.position.set(LIGHT.x,ly,LIGHT.z);this.scene.add(lh);
  for(let k=0;k<5;k++){const m=mesh(new THREE.CylinderGeometry(2.6-k*.28,2.9-k*.28,3.2,12),P(k%2?'#d94a5a':'#f5efe6'),0,1.6+k*3.2,0);lh.add(m)}
  lh.add(mesh(new THREE.CylinderGeometry(2.4,2.4,.4,12),P('#3d3358'),0,16.2,0));
  const lamp=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,1.8,10),new THREE.MeshBasicMaterial({color:'#fff2b0'}));lamp.position.y=17.2;lh.add(lamp);
  lh.add(mesh(new THREE.ConeGeometry(1.9,1.6,10),P('#d94a5a'),0,18.9,0));
  const beam=new THREE.Mesh(new THREE.ConeGeometry(3.5,36,14,1,true),new THREE.MeshBasicMaterial({color:'#ffe9a0',transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));
  beam.geometry.translate(0,-18,0);beam.geometry.rotateZ(Math.PI/2);beam.position.y=17.2;
  const bp=new THREE.Group();bp.position.set(0,0,0);bp.add(beam);lh.add(bp);this.beam=bp;beam.position.y=17.2;
  // campfire with log seats
  const fx=-8,fz=9,fy=islandH(fx,fz);const fire=new THREE.Group();fire.position.set(fx,fy,fz);this.scene.add(fire);
  for(let k=0;k<4;k++){const a=k/4*6.283;const log=mesh(G.box,P('#5a3a22'),Math.cos(a)*.5,.15,Math.sin(a)*.5,[.9,.25,.25]);log.rotation.y=a;fire.add(log)}
  for(let k=0;k<5;k++){const a=k/5*6.283+.3;fire.add(mesh(new THREE.CylinderGeometry(.35,.35,.5,8),P('#7a4e2b'),Math.cos(a)*2.4,.25,Math.sin(a)*2.4))}
  for(let k=0;k<3;k++){const f=mesh(G.flame,P(k%2?'#ffd23d':'#ff7a1a','#ff8a00'),(k-1)*.2,.6,(k%2)*.15-.05,[1,1,1]);fire.add(f);this.flames.push({m:f,k})}
  // market stalls on the south side
  this.hut(-8,27,Math.PI,'#e6cf9a','#c9a25a','ITEM SHOP','#ffd23d');
  this.hut(8,27,Math.PI,'#d8b878','#b8914a','LOCKERS','#7fe0ff');
  for(const[x,z]of[[-6.5,-20],[-5.5,-18],[6.5,-20],[7,-17.5]]){this.scene.add(mesh(G.box,P('#a8713a'),x,islandH(x,z)+.5,z,[1.2,1.0,1.2]))}
  this.scene.add(mesh(G.box,P('#a8713a'),-6.3,islandH(-6,-19)+1.5,-19.3,[1,1,1]));
  for(const[x,z]of[[-15,-13],[-18,-10],[-12,-10]]){const y=islandH(x,z);
   this.scene.add(mesh(new THREE.CylinderGeometry(.4,.4,1.7,10),P('#e8d9b8'),x,y+.85,z));
   const tg=new THREE.Mesh(new THREE.CircleGeometry(.36,24),new THREE.MeshBasicMaterial({color:'#e2432b'}));tg.position.set(x,y+1.3,z+.41);this.scene.add(tg)}
  // beach umbrellas and surfboards on the sand
  const ucols=['#ff5a5f','#ffd23d','#3ae8d4','#ff8a2e','#ffffff'];
  for(let i=0;i<9;i++){const a=hash(i,110)*6.283,r=37+hash(i,111)*6;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<8&&z<-18)continue;if(Math.hypot(x-LIGHT.x,z-LIGHT.z)<8)continue;const y=islandH(x,z);if(y<.2)continue;
   const u=new THREE.Group();u.position.set(x,y,z);u.rotation.z=(hash(i,112)-.5)*.3;this.scene.add(u);
   u.add(mesh(G.pole,P('#e8e0d0'),0,1.3,0,[1.4,2.6,1.4]));
   const cn=mesh(new THREE.ConeGeometry(1.8,.9,10),P(ucols[i%5]),0,2.8,0);u.add(cn);
   u.add(mesh(G.box,P('#ffffff'),2.2,.08,.4,[1.5,.12,.7]))}
  for(let i=0;i<5;i++){const a=hash(i,120)*6.283,r=34+hash(i,121)*8;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<8&&z<-18)continue;if(Math.hypot(x-LIGHT.x,z-LIGHT.z)<8)continue;const y=islandH(x,z);if(y<.2)continue;
   const sb=mesh(G.box,P(ucols[(i+2)%5]),x,y+1.1,z,[.12,2.2,.5]);sb.rotation.set((hash(i,122)-.5)*.3,hash(i,123)*6,.1);this.scene.add(sb)}
  // a hot-air balloon drifting off the south-west
  const bal=new THREE.Group();bal.position.set(-34,16,-26);this.scene.add(bal);
  const bt=canvasTex(128,64,(x,w,h)=>{const cs=['#ff5a7a','#ffd23d','#5ad0ff','#ffffff'];for(let i=0;i<8;i++){x.fillStyle=cs[i%4];x.fillRect(i*w/8,0,w/8+1,h)}});
  const env=new THREE.Mesh(new THREE.SphereGeometry(4.2,16,12),new THREE.MeshLambertMaterial({map:bt}));env.scale.y=1.2;env.position.y=5.5;bal.add(env);
  bal.add(mesh(G.box,P('#8a5a3a'),0,-.4,0,[1.6,1.1,1.6]));
  for(const[sx,sz]of[[-.7,-.7],[.7,.7],[-.7,.7],[.7,-.7]]){const r=new THREE.Mesh(G.pole,P('#3a3050'));r.scale.set(.5,5,.5);r.position.set(sx*.7,2.2,sz*.7);bal.add(r)}
  this.balloon=bal;
  // fireflies
  const N=this.lowQ?20:70,pa=new Float32Array(N*3);this.ffBase=[];
  for(let i=0;i<N;i++){const a=hash(i,100)*6.283,r=6+hash(i,101)*36;const x=Math.cos(a)*r,z=Math.sin(a)*r;this.ffBase.push([x,islandH(x,z)+.8+hash(i,102)*2.8,z,hash(i,103)*6.28]);pa[i*3]=x;pa[i*3+1]=this.ffBase[i][1];pa[i*3+2]=z}
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(pa,3));
  this.fireflies=new THREE.Points(fg,new THREE.PointsMaterial({color:'#ffb02e',size:.28,transparent:true,opacity:.9,depthWrite:false}));this.scene.add(this.fireflies);
 }

 // a market stall: walls, a pyramid roof, a striped awning and a sign. rot turns its front to the plaza.
 hut(x,z,rot,wall,roof,label,signCol){
  const y=islandH(x,z),g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;this.scene.add(g);
  g.add(mesh(G.box,P(wall),0,1.5,0,[5,3,4.4]));
  const r=new THREE.Mesh(new THREE.ConeGeometry(4.4,2.6,8),P(roof));r.rotation.y=Math.PI/4;r.position.y=4.1;r.castShadow=true;g.add(r);
  g.add(mesh(G.box,P('#4a2a3a'),0,1,2.22,[1,2,.12]));
  g.add(mesh(G.box,P('#ffe9a0','#ffc060'),-1.9,1.9,2.22,[1.2,1,.12]));g.add(mesh(G.box,P('#ffe9a0','#ffc060'),1.9,1.9,2.22,[1.2,1,.12]));
  for(let k=0;k<6;k++)g.add(mesh(G.box,P(k%2?'#ffffff':'#ff7a2e'),-2.5+k*1,3.2,2.7,[1,.4,.9]));
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.6,.9),new THREE.MeshBasicMaterial({map:labelTex(label,512,128,signCol,'#2a2a3a','#1b1b26'),transparent:true,side:THREE.DoubleSide}));
  sign.position.set(0,3.8,2.5);g.add(sign);
  return g}

 // the departure pier: a wooden jetty running north over the sea, with the Battle Bus parked at the end
 buildBus(){
  this.bus=makeBusModel();this.busGroup=this.bus.group;this.busProp=this.bus.prop;
  this.busGroup.scale.setScalar(1.05);this.scene.add(this.busGroup);
  const top=PLAZA_H+.05;
  this.busHome=new THREE.Vector3(0,top+1.9,BUS_Z);
  this.busGroup.rotation.y=Math.PI;
  const wood=canvasTex(64,64,(x)=>{x.fillStyle='#9a6a42';x.fillRect(0,0,64,64);for(let i=0;i<8;i++){x.fillStyle=`rgb(${140+hash(i,1)*30},${96+hash(i,2)*20},${60+hash(i,3)*14})`;x.fillRect(0,i*8+1,64,6)}});
  wood.wrapS=wood.wrapT=THREE.RepeatWrapping;wood.repeat.set(2,14);
  const deck=new THREE.Mesh(new THREE.BoxGeometry(7,.3,40),new THREE.MeshLambertMaterial({map:wood}));deck.position.set(0,top-.15,-40);deck.receiveShadow=true;deck.castShadow=true;this.scene.add(deck);
  for(let z=-26;z>=-58;z-=6)for(const sx of[-3.2,3.2]){this.scene.add(mesh(new THREE.CylinderGeometry(.22,.22,12,6),P('#4a3a30'),sx,top-6,z));}
  for(let z=-24;z>=-58;z-=4)for(const sx of[-3.4,3.4]){
   this.scene.add(mesh(G.pole,P('#3a3050'),sx,top+.5,z,[1.4,1,1.4]));
   const l=new THREE.Mesh(new THREE.SphereGeometry(.17,6,5),P('#7ff0ff','#2ad4ff'));l.position.set(sx,top+1.05,z);this.scene.add(l);this.lamps.push(l)}
  for(let k=0;k<5;k++)this.scene.add(mesh(G.box,P('#fff4c8','#ffd23d'),0,top+.03,BUS_Z-9+k*3.4,[.25,.04,1.4]));
 }

 // the real map, far away on the flight path: a floating island of green hills and a city with a red tower.
 // The bus flies at it when Play is pressed, so the trip has a destination.
 buildBackdrop(){
  const g=new THREE.Group();g.position.set(0,0,-420);this.scene.add(g);
  const top=new THREE.Mesh(new THREE.CylinderGeometry(120,118,3,40),P('#6cc24a'));top.position.y=1.5;top.receiveShadow=true;g.add(top);
  const ring=new THREE.Mesh(new THREE.RingGeometry(60,66,48),P('#4b4f58'));ring.rotation.x=-Math.PI/2;ring.position.y=3.05;g.add(ring);
  const base=new THREE.Mesh(new THREE.ConeGeometry(118,60,24),P('#7a6650'));base.rotation.x=Math.PI;base.position.y=3-30;g.add(base);
  for(let i=0;i<16;i++){const a=hash(i,80)*6.283,d=30+hash(i,81)*70;const h=new THREE.Mesh(G.canopy,P(GREENS[i%GREENS.length]));h.scale.set(18,8,18);h.position.set(Math.cos(a)*d,3,Math.sin(a)*d);g.add(h)}
  const cols=['#e9e4d6','#cfd6dd','#9aa6b2','#f2c46b','#ffffff'];
  for(let i=0;i<70;i++){const a=hash(i,90)*6.283,d=hash(i,91)*60;const w=4+hash(i,92)*4,hh=6+hash(i,93)*20;
   const b=new THREE.Mesh(G.box,P(cols[i%cols.length]));b.scale.set(w,hh,w);b.position.set(Math.cos(a)*d,3+hh/2,Math.sin(a)*d);b.castShadow=true;g.add(b)}
  const tower=new THREE.Mesh(G.box,P('#ff5a5f','#ff2a3a'));tower.scale.set(12,64,12);tower.position.set(0,35,0);tower.castShadow=true;g.add(tower);
  // two small islands further out
  for(const[x,z,s]of[[-200,-120,1],[150,-170,.7]]){const m=new THREE.Group();m.position.set(x,0,z);m.scale.setScalar(s);this.scene.add(m);
   const t=new THREE.Mesh(new THREE.CylinderGeometry(40,38,3,24),P('#6cc24a'));t.position.y=1.5;m.add(t);
   const b=new THREE.Mesh(new THREE.ConeGeometry(38,22,16),P('#7a6650'));b.rotation.x=Math.PI;b.position.y=3-11;m.add(b)}
 }

 buildHero(){
  this.heroSprite=new THREE.Group();this.hero.add(this.heroSprite);
  this.heroMat=new THREE.MeshBasicMaterial({transparent:true,alphaTest:.35,side:THREE.DoubleSide});
  this.heroPlane=new THREE.Mesh(new THREE.PlaneGeometry(2.1,2.1),this.heroMat);this.heroPlane.position.y=.88;this.heroSprite.add(this.heroPlane);
  this.shadow=new THREE.Mesh(new THREE.CircleGeometry(.6,20),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.32,depthWrite:false}));
  this.shadow.rotation.x=-Math.PI/2;this.shadow.position.y=.04;this.scene.add(this.shadow);
 }

 setChar(id){
  this.char=id;this.heroMat.map=charTex(id,this.view);this.heroMat.needsUpdate=true;
 }
 setView(v){
  if(v===this.view)return;this.view=v;this.heroMat.map=charTex(this.char,v);this.heroMat.needsUpdate=true;
 }

 reset(){
  this.boardT=null;this.onBoard=null;this.hero.visible=true;this.busGroup.visible=true;
  this.busGroup.position.copy(this.busHome);this.busGroup.position.y=this.busHome.y;
  this.hero.position.set(0,islandH(0,0),0);this.heroYaw=Math.PI;
 }

 // Play pressed: the bus drives off with the hero aboard; onDone runs when the animation is over
 board(onDone){
  this.boardT=0;this.onBoard=onDone;this.busGroup.position.copy(this.busHome);this.busGroup.visible=true;
 }

 update(dt,charId){
  if(charId!==this.char)this.setChar(charId);
  this.t+=dt;
  const keys=this.input.keys,pr=this.input.pr;
  // mouse turns the camera: moving the mouse (pointer locked) or dragging across the island
  const look=this.input.takeLook(),drag=this.input.takeDrag();
  const sens=(this.input.app&&this.input.app.settings&&this.input.app.settings.sens)||1;
  this.camYaw-=(look.dx+drag)*.0022*sens;
  // boarding animation (unchanged): the bus runs north along the runway, lifts off and flies towards the real map
  if(this.boardT!==null){
   this.boardT+=dt;const p=this.boardT;
   const v=4+p*p*16;
   this.busGroup.position.z-=v*dt;this.busGroup.position.y+=dt*p*1.2;
   if(p>.9)this.hero.visible=false;
   const bp=this.busGroup.position;
   this.camPos.lerp(new THREE.Vector3(bp.x,bp.y+6,bp.z+18),Math.min(1,dt*3));
   this.camera.position.copy(this.camPos);this.camera.lookAt(bp.x,bp.y+1.5,bp.z);
   this.sky.position.copy(this.camera.position);
   if(p>2.4){const cb=this.onBoard;this.boardT=null;this.onBoard=null;if(cb)cb()}
   this.animateWorld(dt);return;
  }
  // walk relative to the camera
  const f=(this.input.down('fwd')?1:0)-(this.input.down('back')?1:0);
  const s=(this.input.down('right')?1:0)-(this.input.down('left')?1:0);
  let dx=-Math.sin(this.camYaw)*f+Math.cos(this.camYaw)*s,dz=-Math.cos(this.camYaw)*f-Math.sin(this.camYaw)*s;
  const len=Math.hypot(dx,dz);
  if(len>.01){
   dx/=len;dz/=len;
   const sp=5.8*(this.input.down('sprint')?1.6:1)*(this.dance>0?0:1);
   this.hero.position.x+=dx*sp*dt;this.hero.position.z+=dz*sp*dt;
   const target=Math.atan2(-dx,-dz);let d=target-this.heroYaw;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;
   this.heroYaw+=d*Math.min(1,dt*12);
  }
  if(pr.has('KeyG')&&this.dance<=0)this.dance=1.6;
  if(this.dance>0)this.dance-=dt;
  // stay on the island
  const hr=Math.hypot(this.hero.position.x,this.hero.position.z);
  if(hr>ISLAND_R){const k=ISLAND_R/hr;this.hero.position.x*=k;this.hero.position.z*=k}
  const hx=this.hero.position.x,hz=this.hero.position.z;
  const groundY=islandH(hx,hz);
  const bob=len>.01?Math.abs(Math.sin(this.t*9))*.12:Math.sin(this.t*2)*.03;
  const hop=this.dance>0?Math.abs(Math.sin(this.t*9))*.6:0;
  this.hero.position.y=groundY+hop;
  this.heroSprite.position.y=bob;
  this.hero.rotation.y=0;
  this.shadow.position.set(hx,groundY+.04,hz);
  // the sprite faces the camera; its view (front / side / back) follows where the hero is facing
  const cx=this.camera.position.x,cz=this.camera.position.z;
  const toCam=Math.atan2(cx-hx,cz-hz);
  this.heroSprite.rotation.y=toCam;
  const fx=-Math.sin(this.heroYaw),fz=-Math.cos(this.heroYaw);
  const tcx=Math.sin(toCam),tcz=Math.cos(toCam);
  const facing=fx*tcx+fz*tcz;
  const view=facing>.55?'front':facing<-.55?'back':'side';
  this.setView(view);
  this.heroPlane.scale.x=(view==='side'&&fx*tcz-fz*tcx<0)?-1:1;
  // third-person camera behind the hero
  const want=new THREE.Vector3(hx+Math.sin(this.camYaw)*7,groundY+3.2,hz+Math.cos(this.camYaw)*7);
  this.camPos.lerp(want,Math.min(1,dt*8));
  this.camera.position.copy(this.camPos);
  this.camera.lookAt(hx,groundY+1.5,hz);
  this.sky.position.copy(this.camera.position);
  this.animateWorld(dt);
 }

 // ---- crowd: the other players, standing and wandering on the island during the intermission
 setCrowd(list){
  this.clearCrowd();
  const geo=this.crowdGeo||(this.crowdGeo=new THREE.PlaneGeometry(2.1,2.1));
  for(const p of list){
   const g=new THREE.Group();
   const mat=new THREE.MeshBasicMaterial({map:charTex(artKey(p.char,p.cos),'front'),transparent:true,alphaTest:.35,side:THREE.DoubleSide});
   const plane=new THREE.Mesh(geo,mat);plane.position.y=.88;g.add(plane);
   const tag=nameTag(p.name,p.nameColor||(p.cos&&p.cos.nameColor));g.add(tag);
   const s=this.spot();g.position.set(s.x,islandH(s.x,s.z),s.z);this.scene.add(g);
   this.crowd.push({g,plane,tag,mat,x:s.x,z:s.z,tx:s.x,tz:s.z,wait:Math.random()*2,speed:1.6+Math.random()*1.2,ph:Math.random()*6.28})}
 }
 clearCrowd(){
  for(const c of this.crowd){this.scene.remove(c.g);c.mat.dispose();c.tag.material.map.dispose();c.tag.material.dispose()}
  this.crowd=[];
 }
 // a random spot on the plateau, away from the sea
 spot(){
  for(let i=0;i<30;i++){const a=Math.random()*6.2832,r=8+Math.sqrt(Math.random())*36,x=Math.cos(a)*r,z=Math.sin(a)*r;if(islandH(x,z)>1&&!(Math.abs(x)<5&&z<-20)&&Math.hypot(x-LIGHT.x,z-LIGHT.z)>5)return{x,z}}
  return{x:0,z:8}
 }
 updateCrowd(dt){
  if(!this.crowd.length)return;
  const cam=this.camera.position;
  for(const c of this.crowd){
   if(c.wait>0)c.wait-=dt;
   else{const dx=c.tx-c.x,dz=c.tz-c.z,d=Math.hypot(dx,dz);
    if(d<.3){c.wait=1+Math.random()*3;const s=this.spot();c.tx=s.x;c.tz=s.z}
    else{const st=Math.min(d,c.speed*dt);c.x+=dx/d*st;c.z+=dz/d*st}}
   const walking=c.wait<=0;
   c.g.position.set(c.x,islandH(c.x,c.z),c.z);
   c.plane.position.y=.88+(walking?Math.abs(Math.sin(this.t*9+c.ph))*.12:Math.sin(this.t*2+c.ph)*.03);
   {const st=walking?Math.abs(Math.sin(this.t*9+c.ph)):.5+Math.sin(this.t*2.1+c.ph)*.18,sy=1+(st-.5)*.2;c.plane.scale.set(Math.pow(sy,-.72),sy,1);c.plane.position.y+=(sy-1)*1.05;c.plane.rotation.z=walking?Math.sin(this.t*9+c.ph)*.09:Math.sin(this.t*.9+c.ph)*.02}   // v94: squishy, like in a match
   c.plane.rotation.y=Math.atan2(cam.x-c.x,cam.z-c.z);
  }
 }
 animateWorld(dt){
  this.updateCrowd(dt);
  this.water.position.y=SEA_Y+Math.sin(this.t*.8)*.05;
  this.padRing.material.opacity=.55+.25*Math.sin(this.t*3);
  this.padRing2.rotation.z+=dt*.5;
  if(this.beam)this.beam.rotation.y+=dt*.9;
  if(this.balloon){this.balloon.position.y=16+Math.sin(this.t*.6)*1.6;this.balloon.rotation.y+=dt*.1;this.balloon.position.x=-34+Math.sin(this.t*.2)*4}
  for(const c of this.crystals||[])c.rotation.y+=dt*.6;
  if(this.palms)for(let i=0;i<this.palms.length;i++)this.palms[i].rotation.z=Math.sin(this.t*1.2+i)*.03;
  if(this.pond)this.pond.material.opacity=.72+.08*Math.sin(this.t*1.5);
  if(this.fall)this.fall.material.opacity=.5+.12*Math.sin(this.t*7);
  if(this.fireflies){const a=this.fireflies.geometry.attributes.position;for(let i=0;i<this.ffBase.length;i++){const b=this.ffBase[i];a.setXYZ(i,b[0]+Math.sin(this.t*.7+b[3])*1.4,b[1]+Math.sin(this.t*1.3+b[3]*2)*.5,b[2]+Math.cos(this.t*.6+b[3])*1.4)}a.needsUpdate=true;this.fireflies.material.opacity=.6+.3*Math.sin(this.t*3)}
  for(const w of this.woofers||[]){const k=1+.18*Math.max(0,Math.sin(this.t*6));w.scale.set(k,k,k)}
  for(const c of this.clouds){c.position.x+=dt*2.5;if(c.position.x>700)c.position.x=-700}
  // campfire flicker, lamp glow, bunting and the stage strip
  for(const f of this.flames)f.m.scale.set(1,.85+.35*Math.sin(this.t*11+f.k*2)+.1*Math.sin(this.t*23+f.k),1);
  const glow=.9+.1*Math.sin(this.t*2);for(const l of this.lamps)l.material.emissiveIntensity=.7*glow;
  for(let i=0;i<this.flags.length;i++)this.flags[i].rotation.z=Math.sin(this.t*3+i*.7)*.18;
  if(this.stageStrip)this.stageStrip.material.emissiveIntensity=.5+.4*Math.sin(this.t*6);
 }

 // the island is drawn through the same HDR post pipeline as the match (bloom, tone mapping, grading, AO, sun shafts, AA),
 // so the graphics settings and shaders apply here too. If post is off or unsupported it falls back to a plain render.
 render(){
  const r=this.renderer,c=r.domElement;const w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;
  if(this.camera.aspect!==w/h){this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
  r.shadowMap.autoUpdate=false;if(!((this.sn=(this.sn||0)+1)%8)||this.sn<3)r.shadowMap.needsUpdate=true;   // the island is static: redraw its shadows only now and then (and never leave autoUpdate on for the match)
  const app=this.input.app;
  if(app&&app.settings){
   if(!this.post){this.post=app.post||new Post(r);app.post=this.post;this.pcfg=-99}
   if(this.pcfg===-99||++this.pcfg>45){this.pcfg=0;this.post.configure(app.settings)}
   if(this.post.enabled){
    this.camera.updateMatrixWorld();this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();
    const keep=SUN_VEC.clone();SUN_VEC.copy(this.sunDir);
    this.pgame=this.pgame||{scene:this.scene,sky:null,cosmic:null,vmCam:null,setSpriteDepth(){}};this.pgame.app=app;
    try{this.post.render(this.pgame,this.camera,null)}finally{SUN_VEC.copy(keep)}
    this.usedPost=true;return}
  }
  this.usedPost=false;r.render(this.scene,this.camera);
 }
}
