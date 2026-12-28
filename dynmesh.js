// v99: models for the Drowned Crew that guards the reefs: Sailor, Harpooner, Captain, the Ghost Jellyfish and the Leviathan.
// Every builder returns the same kind of parts object the zombies use: P.root, P.bar, P.fill, plus the limbs the animation (dynasty.js dynVis) moves.
// Nothing here imports the game: it only needs three.js, so it can be checked on its own.
import * as THREE from 'three';

const _box=new THREE.BoxGeometry(1,1,1),_sph=new THREE.SphereGeometry(.5,10,8),_cyl=new THREE.CylinderGeometry(.5,.5,1,8),_cone=new THREE.ConeGeometry(.5,1,8);
const lam=(c,e,ei)=>new THREE.MeshLambertMaterial(e?{color:c,emissive:e,emissiveIntensity:ei||.5}:{color:c});
const bas=(c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:c},o||{}));
const M=(g,m,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);return o};

export const DYN_SC={tsword:1,tarcher:.97,tgen:1.5,wraith:1,dragon:1.3};
export const DYN_STONE='#7f9a98',DYN_CLAY='#6fc2a4';

function healthBar(P,y){
 const bar=new THREE.Group();bar.position.y=y;
 bar.add(M(_box,bas('#000',{transparent:true,opacity:.6,depthTest:false}),0,0,0,1.1,.12,.01));
 const fill=M(_box,bas('#5ae6ff',{depthTest:false}),0,0,.01,1,.08,.01);bar.add(fill);bar.visible=false;bar.renderOrder=9;
 P.root.add(bar);P.bar=bar;P.fill=fill;
}

// ---- the crew: pale green sailors grown over with coral. They stand as reef statues until something wakes them (P.awake(true) colours them and lights the eyes)
function soldierMesh(ty){
 const root=new THREE.Group(),P={root},gen=ty==='tgen',arch=ty==='tarcher';
 const skin=lam(DYN_STONE),coat=lam('#5c7478'),trim=lam(gen?'#e0b040':'#c9d6d2'),wood=lam('#5a3a22'),dark=lam('#2a3440'),cor=lam('#8aa8a4');
 const AW=gen?'#7a1e34':arch?'#2f6a58':'#2f5f9a';P.skin=skin;P.armour=coat;P.cloth=coat;
 root.scale.setScalar(DYN_SC[ty]*.95);
 const body=new THREE.Group();body.position.y=.85;root.add(body);P.body=body;
 const tor=new THREE.Group();body.add(tor);P.tor=tor;
 const tw=gen?.82:.68,th=.8,torso=M(_box,skin,0,th/2,0,tw,th,.42);tor.add(torso);P.torso=torso;
 if(gen){tor.add(M(_box,coat,0,th*.46,.03,tw+.12,th*1.02,.46));tor.add(M(_box,coat,0,-.22,.1,tw+.14,.5,.34));for(const s of[-1,1]){tor.add(M(_box,trim,s*.17,th*.5,-.215,.05,th*.92,.03));tor.add(M(_box,trim,s*(tw/2+.12),th-.02,0,.32,.09,.42));for(let k=0;k<3;k++)tor.add(M(_sph,trim,s*.1,th*.75-k*.2,-.24,.06))}tor.add(M(_box,lam('#f0ead8'),0,th*.8,-.24,.2,.26,.06))}
 else{for(let k=0;k<4;k++)tor.add(M(_box,k%2?trim:coat,0,.1+k*.2,0,tw+.06,.2,.47));if(arch)tor.add(M(_box,coat,0,.42,-.01,tw+.1,.72,.49));tor.add(M(_box,coat,0,-.08,0,tw+.02,.28,.44))}
 tor.add(M(_box,wood,0,.06,0,tw+.1,.1,.52));tor.add(M(_box,trim,0,.06,-.27,.16,.14,.04));{const st=M(_box,wood,.02,th*.5,-.25,.1,th*1.2,.03);st.rotation.z=.7;tor.add(st)}
 // the sea has grown on them: coral on a shoulder, barnacles, a strand of weed
 for(let k=0;k<4;k++){const c=M(_cone,cor,-(tw/2+.02)-k*.05,th+.12+k*.04,.04-k*.05,.09,.34-k*.04,.09);c.rotation.z=.2+k*.25;tor.add(c)}for(const[x,y,z]of[[.22,.55,-.23],[.3,.3,-.23],[-.25,.2,-.23]])tor.add(M(_cyl,lam('#e8e4d4'),x,y,z,.09,.05,.09));{const w=M(_box,lam('#4a8a4a'),.24,.3,.25,.09,.95,.03);w.rotation.z=.12;tor.add(w)}
 P.coral=cor;P.legL=new THREE.Group();P.legR=new THREE.Group();
 for(const[s,lg]of[[-1,P.legL],[1,P.legR]]){lg.position.set(s*.18,.85,0);if(s>0&&gen){lg.add(M(_box,dark,0,-.2,0,.28,.42,.32));lg.add(M(_cyl,wood,0,-.63,0,.13,.5,.13))}else{lg.add(M(_box,s<0?dark:skin,0,-.36,0,.27,.72,.31));lg.add(M(_box,wood,0,-.68,-.02,.31,.3,.36));lg.add(M(_box,wood,0,-.8,-.12,.31,.12,.44))}root.add(lg)}
 P.armL=new THREE.Group();P.armR=new THREE.Group();
 for(const[s,ar]of[[-1,P.armL],[1,P.armR]]){ar.position.set(s*(tw/2+.12),th-.06,0);ar.add(M(_box,coat,0,-.22,0,.23,.46,.24));ar.add(M(_box,skin,0,-.52,0,.18,.4,.18));if(gen){ar.add(M(_box,trim,0,-.42,0,.26,.08,.27));if(s<0){const h=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,5,10,4.2),lam('#c9d2de'));h.position.set(0,-.86,0);h.rotation.y=Math.PI/2;ar.add(h)}}tor.add(ar)}
 const head=new THREE.Group();head.position.set(0,th+.02,0);tor.add(head);P.head=head;
 head.add(M(_box,skin,0,.24,0,.4,.42,.38));head.add(M(_box,skin,0,.04,-.05,.3,.1,.3));head.add(M(_box,dark,0,.1,-.195,.24,.05,.02));for(let k=-1;k<=1;k++)head.add(M(_box,lam('#f0ead8'),k*.075,.125,-.2,.045,.05,.02));head.add(M(_box,dark,-.1,.3,-.192,.12,.1,.01));head.add(M(_box,dark,.1,.3,-.192,.12,.1,.01));
 P.eyes=new THREE.Group();for(const s of gen?[1]:[-1,1])P.eyes.add(M(_box,bas('#6affea'),s*.1,.3,-.2,.08,.06,.02));P.eyes.visible=false;head.add(P.eyes);
 if(gen){const hat=lam('#1c2230');head.add(M(_box,hat,0,.5,.02,.44,.2,.44));for(const s of[-1,1]){const w=M(_box,hat,s*.24,.53,-.04,.5,.26,.1);w.rotation.y=s*.5;w.rotation.z=s*.28;head.add(w)}head.add(M(_box,hat,0,.55,.24,.5,.24,.08));head.add(M(_box,trim,0,.44,0,.47,.05,.47));head.add(M(_sph,lam('#f4efe0'),0,.55,-.22,.13,.12,.05));{const pt=M(_box,lam('#10141c'),-.1,.3,-.2,.13,.12,.02);head.add(pt)}for(let k=0;k<5;k++){const t=M(_cone,skin,(k-2)*.075,-.1-.03*(k%2),-.16,.08,.42,.08);t.rotation.x=Math.PI+.15;head.add(t)}}   // a tricorn, an eye patch and a beard of tentacles
 else if(arch){head.add(M(_cyl,lam('#e0b040'),0,.47,0,.5,.05,.5));head.add(M(_sph,lam('#e0b040'),0,.48,0,.42,.3,.42));head.add(M(_box,lam('#e0b040'),0,.42,.2,.34,.05,.22))}   // an oilskin hat
 else{const b=lam('#d8322a');head.add(M(_box,b,0,.45,0,.43,.12,.41));head.add(M(_sph,b,0,.48,.02,.42,.2,.4));const k=M(_box,b,.2,.38,.22,.08,.26,.05);k.rotation.z=-.4;head.add(k)}
 if(arch){const bow=new THREE.Group();bow.position.set(0,-.72,-.18);bow.add(M(_box,wood,0,0,-.1,.09,.1,.8));bow.add(M(_cyl,lam('#c9d2de'),0,.07,-.35,.05,.05,.05));const rod=M(_cyl,lam('#dfe6ee'),0,.08,-.35,.045,1,.045);rod.rotation.x=Math.PI/2;bow.add(rod);const tp=M(_cone,lam('#ffffff'),0,.08,-.95,.13,.26,.13);tp.rotation.x=-Math.PI/2;bow.add(tp);bow.rotation.x=Math.PI/2;P.armL.add(bow);P.bow=bow;for(const s of[-1,0,1]){const h=M(_cyl,lam('#c9d2de'),s*.1,.62,.3,.04,1.1,.04);h.rotation.z=s*.12;tor.add(h)}tor.add(M(_cyl,wood,0,.4,.3,.3,.5,.2))}
 else{P.weapon=new THREE.Group();P.weapon.position.set(0,-.66,-.05);P.armR.add(P.weapon);
  if(gen){const ir=lam('#4a5668');P.weapon.add(M(_box,wood,0,.1,-.5,.09,.09,2));P.weapon.add(M(_box,ir,0,.1,-1.55,.16,.16,.7));for(const s of[-1,1]){const f=M(_box,ir,0,.1+s*.33,-1.72,.15,.66,.15);f.rotation.x=s*.55;P.weapon.add(f);const t=M(_cone,ir,0,.1+s*.62,-1.5,.26,.34,.2);t.rotation.x=s*.5;P.weapon.add(t)}P.weapon.add(M(_box,ir,0,.1,-1.2,.5,.1,.1))}   // he swings a ship's anchor
  else{const bl=lam('#dfe8ee','#3a5a6a',.25);for(let k=0;k<4;k++){const q=M(_box,bl,0,.02+k*k*.022,-.3-k*.24,.04,.12-.008*k,.27);q.rotation.x=k*.1;P.weapon.add(q)}P.weapon.add(M(_box,trim,0,0,-.12,.08,.24,.06));P.weapon.add(M(_box,trim,0,-.1,.04,.05,.06,.3))}
  P.weapon.rotation.x=Math.PI/2*.9}
 P.awake=on=>{P.eyes.visible=!!on;skin.color.set(on?DYN_CLAY:DYN_STONE);skin.emissive.set(on?'#0a4a3a':'#000000');skin.emissiveIntensity=on?.25:0;coat.color.set(on?AW:'#5c7478');cor.color.set(on?'#ff6f7a':'#8aa8a4')};
 P.setFlash=on=>{skin.emissive.set(on?'#c0fff0':'#0a4a3a');skin.emissiveIntensity=on?.9:.25};
 healthBar(P,gen?3.5:2.45);return P}

// ---- the Ghost Jellyfish: a big glowing bell with a skull-pale core and trailing stingers. It hovers and ignores walls
function wraithMesh(){
 const root=new THREE.Group(),P={root};
 const bell=bas('#b07aff',{transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide}),core=bas('#f0e4ff',{transparent:true,opacity:.85,depthWrite:false}),st=bas('#7af0ff',{transparent:true,opacity:.65,depthWrite:false});
 P.mats=[bell,core,st];P.opac=[.5,.85,.65];
 const body=new THREE.Group();body.position.y=1.3;root.add(body);P.body=body;
 const dome=new THREE.Mesh(new THREE.SphereGeometry(.95,18,10,0,6.283,0,1.75),bell);dome.scale.y=.95;dome.position.y=.75;body.add(dome);P.robe=dome;
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.92,.07,6,22),st);rim.rotation.x=Math.PI/2;rim.position.y=.6;body.add(rim);
 const head=new THREE.Group();head.position.set(0,.85,0);body.add(head);P.head=head;head.add(M(_sph,core,0,0,0,.7,.6,.7));for(const s of[-1,1]){head.add(M(_sph,bas('#1a0a30'),s*.15,.02,-.3,.17,.2,.1));head.add(M(_sph,bas('#ff5ad8'),s*.15,.02,-.35,.07,.09,.05))}for(let k=0;k<4;k++){const a=k*1.571;head.add(M(_sph,bas('#ff9af0',{transparent:true,opacity:.7,depthWrite:false}),Math.cos(a)*.35,.32,Math.sin(a)*.35,.24,.1,.24))}
 P.armL=new THREE.Group();P.armR=new THREE.Group();for(const[s,a]of[[-1,P.armL],[1,P.armR]]){a.position.set(s*.5,.55,0);for(let k=0;k<4;k++)a.add(M(_sph,k%2?core:bell,s*.04*k,-.2-k*.26,0,.24-k*.03,.3,.24-k*.03));body.add(a)}
 P.tail=[];for(let i=0;i<6;i++){const g=new THREE.Group();g.position.y=.35-i*.3;for(let k=0;k<5;k++){const a=k*1.257;g.add(M(_box,st,Math.cos(a)*(.55-i*.05),0,Math.sin(a)*(.55-i*.05),.05,.32,.05))}body.add(g);P.tail.push(g)}
 healthBar(P,3.4);return P}

// ---- the Leviathan: a deep-sea serpent. The head leads (towards -z), the body trails behind it as a chain that the animation undulates.
const SEG=16;
function dragonMesh(){
 const root=new THREE.Group(),P={root};
 const hide=lam('#1f5f9a','#06305a',.4),hide2=lam('#184a7c','#04223f',.3),belly=lam('#9fe0e0','#1a5a60',.35),fin=lam('#2fd0c0','#0a6a64',.5),bone=lam('#f2efe0');
 P.skin=hide;
 const head=new THREE.Group();head.position.set(0,0,-3.4);root.add(head);P.head=head;
 head.add(M(_sph,hide,0,.05,.1,2.2,1.9,3));head.add(M(_box,hide2,0,.05,-1.5,1.5,.75,1.9));head.add(M(_box,hide,0,.42,-1.2,1.15,.35,1.6));
 const jaw=new THREE.Group();jaw.position.set(0,-.5,-.7);head.add(jaw);jaw.add(M(_box,hide2,0,-.18,-.75,1.4,.36,2.1));jaw.add(M(_box,lam('#c83a5a'),0,.02,-.7,1,.06,1.7));P.jaw=jaw;
 for(const s of[-1,1]){for(let k=0;k<6;k++){const u=M(_cone,bone,s*.66,-.42,-.75-k*.32,.13,.42+(k%2)*.16,.13);u.rotation.x=Math.PI;head.add(u);jaw.add(M(_cone,bone,s*.58,.16,-.25-k*.32,.12,.36+(k%2)*.14,.12))}
  head.add(M(_sph,bas('#ffe45a'),s*.86,.38,-.7,.4,.42,.36));head.add(M(_box,bas('#101820'),s*1.03,.38,-.74,.06,.34,.1));{const b=M(_box,hide2,s*.8,.68,-.7,.4,.14,.6);b.rotation.z=-s*.4;head.add(b)}
  for(let k=0;k<3;k++){const f=M(_cone,fin,s*(1.15+k*.12),.25-k*.35,.55+k*.18,.16,1.7-k*.3,.7);f.rotation.z=-s*(1.0+k*.35);f.rotation.x=.5;head.add(f)}}
 for(let i=0;i<4;i++)head.add(M(_cone,fin,0,1.05-i*.04,-.1+i*.6,.18,1.0,.7));
 {const st=M(_cyl,hide2,0,1.45,-1.6,.09,1.7,.09);st.rotation.x=-.9;head.add(st)}P.pearl=M(_sph,bas('#dffcff'),0,-.8,-2.6,.5,.5,.5);P.pearl.position.set(0,1.7,-2.5);P.pearlY=1.8;head.add(P.pearl);   // a lure that glows on a stalk
 P.glow=M(_sph,bas('#6ae6ff',{transparent:true,opacity:0}),0,-.25,-2.3,1,1,1);head.add(P.glow);
 P.seg=[];for(let i=0;i<SEG;i++){const k=1-i/SEG*.75,s=new THREE.Group();s.add(M(_sph,i%2?hide:hide2,0,0,0,2.1*k,1.9*k,3.3*k));s.add(M(_sph,belly,0,-.5*k,-.2,1.6*k,1.1*k,2.4*k));const f=M(_cone,fin,0,1.15*k,.1,.14*k,1.4*k,1.5*k);f.rotation.x=.35;s.add(f);if(i%2===0)for(const q of[-1,1])s.add(M(_sph,bas('#7af4ff'),q*.98*k,.1,0,.16*k,.16*k,.3*k));root.add(s);P.seg.push(s)}
 for(const si of[3,9])for(const s of[-1,1]){const k=1-si/SEG*.75,lg=new THREE.Group();lg.position.set(s*1.0*k,-.3*k,0);const f=M(_cone,fin,s*1.0*k,-.35,.35,.2,2.6*k,1.3*k);f.rotation.z=-s*1.9;f.rotation.x=.3;lg.add(f);P.seg[si].add(lg)}
 const tuft=new THREE.Group();for(const s of[-1,1]){const f=M(_cone,fin,0,s*.85,.6,.2,2.6,1.1);f.rotation.x=s>0?.95:Math.PI-.95;tuft.add(f)}root.add(tuft);P.tuft=tuft;
 healthBar(P,4.4);return P}
export const DYN_SEG=SEG;

export function makeDynMesh(ty){
 if(ty==='wraith')return wraithMesh();
 if(ty==='dragon')return dragonMesh();
 return soldierMesh(ty);
}
