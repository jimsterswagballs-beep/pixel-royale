// Gliders (v40). A glider is a real dome canopy made of coloured panels, on strings to the player's shoulders.
// It inflates when you deploy it, folds up when you dive, and banks into sideways movement.
// One glider is one mesh for the canopy (vertex colours) plus a few small decorations, so 100 bots gliding stay cheap.
import * as THREE from 'three';
import {GL5,glider5,gliderTick5} from './shop5.js';

export const GLIDER_R=2.3;           // canopy radius at the rim, same size as the original glider
const DOME_Y=.72;                    // how tall the dome is compared with its width when fully open
const PANELS=8, SEG=2, RINGS=6;      // 8 panels, 2 columns each, 6 rows from apex to rim

// per-style palette: panel colours (cycled) and extras
const STYLE={
 default:{panels:c=>c?[c,'#ffffff']:['#6ec6ff','#ffffff']},
 gl_cloud:{panels:()=>['#f2fff0','#d8f7e6']},
 gl_mushroom:{panels:()=>['#7a3fd0','#5a2aa8']},
 gl_roots:{panels:()=>['#5a3d22','#6e4c2a']},
 gl_stripes:{panels:()=>['#ff4a6a','#ffd23d','#4adf7a','#4a9aff','#c05aff','#ff9a3a','#ff4a6a','#ffd23d']},
 gl_stars:{panels:()=>['#16204a','#1c2a5e']},
 gl_flame:{panels:()=>['#d02a00','#ff9a1a','#ffd23d','#ff7a1a']},
 gl_gold:{panels:()=>['#ffcf3a','#d8a01e']},
 gl_legacy:{panels:()=>['#d8372e','#f4ead2']},
 gl_kite:{panels:()=>['#d8322a','#ffd23d','#d8322a','#b01e18']},
 gl_dragon:{panels:()=>['#d8322a','#ffd23d','#d8322a','#ffd23d','#b01e18','#ffd23d','#d8322a','#ffd23d']},
 gl_portal:{panels:()=>['#2a1a5a','#5a2aa8','#1a3a7a','#7a3fd0']},
 gl_manta:{panels:()=>['#1c3a5e','#234a74']},
 gl_boat:{panels:()=>['#fbfbf4','#e6ebf0']},
 gl_jelly:{panels:()=>['#ff8ae8','#c88aff','#8ad0ff','#c88aff']}
};

// a dome of PANELS coloured sectors as ONE geometry. Columns run round the dome; the apex is at the top, the rim at y=0.
function buildDome(colsOf){
 const cols=PANELS*SEG,pos=[],col=[],idx=[];
 for(let r=0;r<=RINGS;r++){
  const th=r/RINGS*Math.PI/2;                       // 0 = apex, PI/2 = rim
  for(let c=0;c<=cols;c++){
   const ph=c/cols*Math.PI*2;
   pos.push(GLIDER_R*Math.sin(th)*Math.cos(ph),GLIDER_R*Math.cos(th)*DOME_Y,GLIDER_R*Math.sin(th)*Math.sin(ph));
   const cc=new THREE.Color(colsOf(Math.min(PANELS-1,Math.floor(c/SEG))));col.push(cc.r,cc.g,cc.b)}}
 for(let r=0;r<RINGS;r++)for(let c=0;c<cols;c++){const a=r*(cols+1)+c,b=a+cols+1;idx.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 g.setIndex(idx);g.computeVertexNormals();return g}

// a point on the dome surface (th: 0 apex .. PI/2 rim)
const onDome=(th,ph,k=1)=>[GLIDER_R*k*Math.sin(th)*Math.cos(ph),GLIDER_R*k*Math.cos(th)*DOME_Y,GLIDER_R*k*Math.sin(th)*Math.sin(ph)];
const mat=(c,e)=>new THREE.MeshLambertMaterial(Object.assign({color:c},e?{emissive:e,emissiveIntensity:.6}:{}));

export function makeGlider(col,id){
 const st=GL5[id]?{panels:()=>GL5[id]}:STYLE[id]||STYLE.default;
 const root=new THREE.Group();
 const canopy=new THREE.Group();root.add(canopy);
 const colors=st.panels(col);
 const dome=new THREE.Mesh(buildDome(i=>colors[i%colors.length]),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
 dome.castShadow=true;canopy.add(dome);
 // rim trim
 const trim=new THREE.Mesh(new THREE.TorusGeometry(GLIDER_R,.06,6,36),mat(id==='gl_gold'?'#fff0a0':id==='gl_mushroom'?'#e9dcc0':'#222222'));trim.rotation.x=Math.PI/2;canopy.add(trim);
 // decorations per style, placed on the dome surface
 const deco=(th,ph,geo,m)=>{const[x,y,z]=onDome(th,ph,1.02);const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);canopy.add(o);return o};
 if(GL5[id])glider5(id,canopy,dome,trim);
 else if(id==='gl_mushroom'){
  for(let i=0;i<9;i++)deco(.35+(i%3)*.3,i*2.1,new THREE.SphereGeometry(.13+(i%2)*.05,6,5),mat('#ffffff','#bbbbff'));
  for(let i=0;i<8;i++){const ph=i/8*6.283+.2;const gill=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.9),mat('#e9dcc0'));gill.position.set(Math.cos(ph)*GLIDER_R*.82,.02,Math.sin(ph)*GLIDER_R*.82);gill.rotation.y=-ph;canopy.add(gill)}
 }else if(id==='gl_cloud'){
  for(let i=0;i<10;i++){const ph=i/10*6.283;const s=new THREE.Mesh(new THREE.SphereGeometry(.42,8,6),mat('#f6fffb','#9be8c0'));s.position.set(Math.cos(ph)*GLIDER_R*1.02,-.05,Math.sin(ph)*GLIDER_R*1.02);s.scale.set(1,.7,1);canopy.add(s)}
 }else if(id==='gl_roots'){
  for(let i=0;i<6;i++){const ph=i/6*6.283;const tip=new THREE.Mesh(new THREE.SphereGeometry(.12,6,5),mat('#9bff78','#4fbf3a'));tip.position.set(Math.cos(ph)*GLIDER_R,.05,Math.sin(ph)*GLIDER_R);canopy.add(tip);
   const v=new THREE.Mesh(new THREE.TorusGeometry(1.5,.05,4,16,Math.PI*.6),mat('#8a5a2a'));v.position.set(0,.8,0);v.rotation.set(Math.PI/2,ph,0);canopy.add(v)}
 }else if(id==='gl_stars'){
  for(let i=0;i<14;i++){const th=.25+(i*37%100)/100*.95,ph=i*2.399;deco(th,ph,new THREE.OctahedronGeometry(.13),mat('#ffe27a','#ffd23d'))}
 }else if(id==='gl_flame'){
  for(let i=0;i<10;i++){const ph=i/10*6.283+.15;const f=new THREE.Mesh(new THREE.ConeGeometry(.2,.7,5),mat(i%2?'#ffd23d':'#ff7a1a','#ff9a00'));const[x,,z]=onDome(Math.PI/2,ph,1.02);f.position.set(x,.25,z);f.rotation.z=0;f.rotation.x=0;f.userData.flame=true;canopy.add(f)}
 }else if(id==='gl_kite'){
  for(let i=0;i<8;i++){const ph=i/8*6.283+.2;const t=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.9,5),mat('#ffd23d'));t.position.set(Math.cos(ph)*GLIDER_R,-.45,Math.sin(ph)*GLIDER_R);canopy.add(t);const l=new THREE.Mesh(new THREE.SphereGeometry(.17,6,5),mat('#ff6a3a','#ff8a2a'));l.position.set(Math.cos(ph)*GLIDER_R,-.95,Math.sin(ph)*GLIDER_R);l.scale.set(1,1.3,1);canopy.add(l)}
  for(let i=0;i<5;i++)deco(.3+i*.2,i*1.3,new THREE.BoxGeometry(.26,.26,.05),mat('#ffd23d','#a87a00'));
 }else if(id==='gl_dragon'){
  for(let i=0;i<8;i++){const ph=i/8*6.283;const sc=new THREE.Mesh(new THREE.SphereGeometry(.2,6,5),mat('#ffd23d','#8a6000'));const[x,y,z]=onDome(.55+(i%2)*.4,ph,1.02);sc.position.set(x,y,z);canopy.add(sc)}
  const hd=new THREE.Mesh(new THREE.BoxGeometry(.7,.4,.9),mat('#d8322a'));hd.position.set(0,GLIDER_R*DOME_Y+.18,0);canopy.add(hd);
  for(const s of[-1,1]){const hn=new THREE.Mesh(new THREE.ConeGeometry(.07,.5,5),mat('#ffd23d'));hn.position.set(s*.22,GLIDER_R*DOME_Y+.55,-.2);hn.rotation.z=s*-.3;canopy.add(hn);const ey=new THREE.Mesh(new THREE.SphereGeometry(.07,5,4),mat('#ffffff','#ffffff'));ey.position.set(s*.2,GLIDER_R*DOME_Y+.28,.4);canopy.add(ey)}
  for(let i=0;i<3;i++){const wh=new THREE.Mesh(new THREE.TorusGeometry(.35,.04,4,10,Math.PI),mat('#ffd23d'));wh.position.set(.45+i*.25,GLIDER_R*DOME_Y-.15-i*.45,-.5);wh.rotation.y=.5;canopy.add(wh)}
 }else if(id==='gl_portal'){
  for(let k=0;k<3;k++){const rg=new THREE.Mesh(new THREE.TorusGeometry(.5+k*.55,.05,5,20),new THREE.MeshBasicMaterial({color:['#7ff0ff','#c58bff','#ffffff'][k]}));rg.rotation.x=Math.PI/2;rg.position.set(0,GLIDER_R*DOME_Y*(.98-k*.0)+.02+k*.03,0);canopy.add(rg)}
  for(let i=0;i<10;i++){const th=.3+(i*29%100)/100*.9,ph=i*2.4;deco(th,ph,new THREE.OctahedronGeometry(.1),new THREE.MeshBasicMaterial({color:i%2?'#7ff0ff':'#c58bff'}))}
 }else if(id==='gl_manta'){
  canopy.userData.wide=1;for(const s of[-1,1]){const w=new THREE.Mesh(new THREE.ConeGeometry(1.25,2.6,3),mat('#1c3a5e'));w.scale.set(1,1,.16);w.rotation.z=-s*Math.PI/2;w.position.set(s*(GLIDER_R+.85),.25,.1);w.userData.wing=s;canopy.add(w);
   const horn=new THREE.Mesh(new THREE.ConeGeometry(.16,.8,5),mat('#234a74'));horn.rotation.x=-Math.PI/2;horn.position.set(s*.6,.35,-GLIDER_R-.2);canopy.add(horn);const ey=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),mat('#ffffff','#dfe8ff'));ey.position.set(s*1.05,.62,-GLIDER_R*.8);canopy.add(ey);const pu=new THREE.Mesh(new THREE.SphereGeometry(.07,6,5),mat('#0a0a14'));pu.position.set(s*1.1,.64,-GLIDER_R*.86);canopy.add(pu)}
  for(let i=0;i<12;i++)deco(.25+(i*41%100)/100*.8,i*2.4,new THREE.SphereGeometry(.1+(i%3)*.04,6,4),mat('#bfe6ff','#5aa0d0')).scale.y=.5;
  const tl=new THREE.Mesh(new THREE.CylinderGeometry(.09,.015,2.8,5),mat('#1c3a5e'));tl.rotation.x=-Math.PI/2;tl.position.set(0,.2,GLIDER_R+1.3);canopy.add(tl);
 }else if(id==='gl_boat'){
  dome.visible=false;trim.visible=false;const pa=(c)=>new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide,flatShading:true}),L=3.1,B=1.5,H=1.35;
  const tri=(a,b,c,m)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c],3));q.computeVertexNormals();const o=new THREE.Mesh(q,m);o.castShadow=true;canopy.add(o)};
  const A=pa('#ffffff'),C=pa('#dfe6ee'),D=pa('#ff5a4a'),k0=[0,H,-L*.45],k1=[0,H,L*.45],n=[0,-.1,-L],s0=[0,-.1,L];
  for(const s of[-1,1]){const w=[s*B,-.1,0],m=s>0?A:C;tri(n,k0,w,m);tri(k0,k1,w,m);tri(k1,s0,w,m);tri([s*B*.35,H*.72,-.9],[s*B*.35,H*.72,.9],[0,H+1.1,0],D)}
 }else if(id==='gl_jelly'){
  dome.material.transparent=true;dome.material.opacity=.82;dome.material.emissive=new THREE.Color('#5a2a7a');
  for(let i=0;i<10;i++){const ph=i/10*6.283,g2=new THREE.Group();for(let k=0;k<5;k++){const b=new THREE.Mesh(new THREE.SphereGeometry(.13-.018*k,6,5),mat(i%2?'#ffb8f4':'#a8e4ff',i%2?'#c050b0':'#3a90c0'));b.position.y=-.3-k*.36;g2.add(b)}g2.position.set(Math.cos(ph)*GLIDER_R*.93,0,Math.sin(ph)*GLIDER_R*.93);g2.userData.arm=i;canopy.add(g2)}
  for(let i=0;i<8;i++)deco(.35+(i%2)*.35,i*.785,new THREE.SphereGeometry(.12,6,5),new THREE.MeshBasicMaterial({color:'#fff0ff'}));
 }else if(id==='gl_gold'){
  for(let i=0;i<8;i++){const ph=i/8*6.283+.4;const j=new THREE.Mesh(new THREE.SphereGeometry(.14,6,5),mat(['#ff4a6a','#4ad0ff','#6aff8a'][i%3],'#552200'));j.position.set(Math.cos(ph)*GLIDER_R*1.02,.02,Math.sin(ph)*GLIDER_R*1.02);canopy.add(j)}
 }
 // strings from the rim to the player's shoulders
 const anchors=[[-.25,-1.4,0],[.25,-1.4,0]],v=[];
 for(let i=0;i<8;i++){const ph=i/8*6.283+Math.PI/8,a=anchors[i%2>0?1:0];v.push(Math.cos(ph)*GLIDER_R,0,Math.sin(ph)*GLIDER_R,a[0],a[1],a[2])}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 root.add(new THREE.LineSegments(sg,new THREE.LineBasicMaterial({color:id==='gl_roots'?'#5a3d22':id==='gl_cloud'?'#cfe8d8':'#2a2a3a'})));
 root.position.y=3.1;
 root.userData={canopy,inf:0,dv:0,bank:0};
 return root}

// every frame while the glider is on: st = {dive, lat (sideways speed), t (clock)}
export function updateGlider(g,dt,st){
 const u=g.userData;
 const tI=st.dive?0:1,tD=st.dive?1:0;
 u.inf+=(tI-u.inf)*Math.min(1,dt*(tI>u.inf?4.5:7));   // inflates quicker than it folds
 u.dv+=(tD-u.dv)*Math.min(1,dt*6);
 const f=u.inf,d=u.dv,cn=u.canopy;
 cn.scale.set(1,.3+.42*f-.12*d,1);
 cn.rotation.x=-.8*d;
 gliderTick5(cn,st.t||0);
 for(const c of cn.children)if(c.userData.flame){c.scale.y=.8+.5*Math.sin((st.t||0)*18+c.position.x)*.5*(1-d)}
 for(const c of cn.children){const ud=c.userData;if(ud.wing)c.rotation.z=-ud.wing*(Math.PI/2+Math.sin((st.t||0)*3.2)*.28*(1-d));else if(ud.arm!==undefined){c.rotation.x=Math.sin((st.t||0)*2.6+ud.arm*.9)*.22;c.rotation.z=Math.cos((st.t||0)*2.1+ud.arm)*.18;c.scale.y=2/(.6+.84*f)*(1-.6*d)*.72}}
 const bankT=Math.max(-.35,Math.min(.35,-(st.lat||0)*.05))*(1-d);
 u.bank+=(bankT-u.bank)*Math.min(1,dt*3);
 g.rotation.z=u.bank+Math.sin((st.t||0)*6)*.03*(1-d);
}
