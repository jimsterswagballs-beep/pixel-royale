// Fungus zombies (v50, Season 2 part 3). Die from a fungal weapon, a spore trap, a vent, a mine, infected company or another
// zombie and you rise again as a zombie that runs at the living (your old team first) and cannot be steered.
// Three kinds: melee (bites, 25 damage + infection), ranged (spits spore globs) and kamikaze (swells up and bursts).
// Zombies are NOT players: they live in this.zombies (a Map) so the win check, places, the minimap and the bots never count them.
// The host does all the thinking. Everyone gets spawn / hurt / die events and a position snapshot about 12 times a second.
import * as THREE from 'three';
import * as W from './world.js';
import {WEAPONS,clamp,lerp,mulberry32} from './data.js';
import {HIVE,DYN} from './season2.js';
import {mat} from './shared.js';
import * as NAV from './botnav.js';
import {makeDynMesh} from './dynmesh.js';
import {makeKidMesh} from './kids.js';

// w: how often it spawns; r/h: hit cylinder (metres); sc: model scale. v51 adds the Brute, Crawler, Spore Mother and the Titan boss.
export const ZT={
 melee:{name:'Biter',hp:70,spd:5.1,run:6.8,aggro:62,w:.34,r:.55,h:2.05,sc:1},
 ranged:{name:'Spitter',hp:50,spd:3.7,run:3.7,aggro:58,w:.2,r:.55,h:2.05,sc:.94},
 kami:{name:'Bloater',hp:40,spd:6.3,run:7.8,aggro:62,w:.14,r:.7,h:2.1,sc:1.12},
 brute:{name:'Brute',hp:230,spd:3.5,run:5.0,aggro:60,w:.1,r:.95,h:3.0,sc:1.5},
 crawler:{name:'Crawler',hp:32,spd:7.0,run:9.2,aggro:55,w:.14,r:.62,h:1.1,sc:.85},
 mother:{name:'Spore Mother',hp:160,spd:2.4,run:2.4,aggro:55,w:.08,r:.85,h:2.6,sc:1.25},
 titan:{name:'Mycelium Titan',hp:1800,spd:3.2,run:3.8,aggro:150,w:0,r:2.4,h:7.6,sc:3.4},
 kid:{name:'Kid',hp:60,spd:6,run:8,aggro:0,w:0,r:.55,h:1.7,sc:1,kid:1},   // v77: Jameson's allied kids (kids.js)
 hive:{name:'Zombie Hive',hp:520,spd:0,run:0,aggro:0,w:0,r:2.0,h:3.4,sc:1},   // v54: never moves, grows crawlers; lives in this.zombies so every weapon already hurts it,
 // v59: the Drowned Crew (dynasty.js). `dyn` ones never infect or spread spores; they are driven by dynThink / dynVis.
 tsword:{name:'Drowned Sailor',hp:110,spd:4.3,run:6.2,aggro:48,w:0,r:.6,h:2.1,sc:1,dyn:1},
 tarcher:{name:'Drowned Harpooner',hp:70,spd:3.6,run:4.6,aggro:62,w:0,r:.55,h:2.05,sc:.97,dyn:1},
 tgen:{name:'Drowned Captain',hp:420,spd:3.4,run:5.2,aggro:70,w:0,r:.95,h:3.0,sc:1.5,dyn:1},
 wraith:{name:'Ghost Jellyfish',hp:48,spd:7,run:10,aggro:70,w:0,r:.7,h:2.2,sc:1,dyn:1},
 dragon:{name:'Leviathan',hp:2200,spd:11,run:16,aggro:200,w:0,r:3.8,h:6.2,sc:1.3,dyn:1}
};
const RISE=3.4,BITE_DMG=25,SPIT_DMG=12,BLAST_DMG=40,MAXZ=18,BOSS_T=300;
const BITE={melee:[25,2],crawler:[15,1],brute:[35,2]};   // damage, infection stacks
const ST=['rise','walk','bite','spit','fuse','charge','cast','stomp','volley','dorm','wake','slash','shoot','breath','swoop','roar'];
const CAPS=['#c58bff','#9bff6a','#ff7ad8','#7df9ff','#ffd060'];
const BITE_WID=-35,SPIT_WID=-36,BLAST_WID=-37;
const _sph=new THREE.SphereGeometry(.5,8,6),_cap=new THREE.SphereGeometry(.5,8,5,0,6.2832,0,1.7),_cyl=new THREE.CylinderGeometry(.5,.5,1,6),_box=new THREE.BoxGeometry(1,1,1);

// is this cause of death one that turns the victim into a zombie? (pure, so every machine can ask it)
export function fungalCause(w,gm){
 if(gm==='outbreak')return true;   // Outbreak: every elimination turns
 if(w===undefined||w===null)return false;
 if(w<0)return w===-26||(w<=-32&&w>=-37);
 const d=WEAPONS[Math.floor(w/10)];return !!(d&&(d.fungal||d.fgm));
}
function rayZ(ox,oy,oz,dx,dy,dz,cx,cy,cz,r,h,maxT){
 const fx=ox-cx,fz=oz-cz,a=dx*dx+dz*dz;let t0=0,t1=maxT;
 if(a<1e-9){if(fx*fx+fz*fz>r*r)return Infinity}
 else{const b=fx*dx+fz*dz,c=fx*fx+fz*fz-r*r,disc=b*b-a*c;if(disc<0)return Infinity;const s=Math.sqrt(disc);t0=Math.max(0,(-b-s)/a);t1=Math.min(maxT,(-b+s)/a);if(t0>t1)return Infinity}
 if(Math.abs(dy)<1e-9){return oy<cy||oy>cy+h?Infinity:t0}
 const ya=(cy-oy)/dy,yb=(cy+h-oy)/dy,lo=Math.max(t0,Math.min(ya,yb)),hi=Math.min(t1,Math.max(ya,yb));
 return lo<=hi?lo:Infinity;
}
const M=(g,m,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o};
function shroom(parent,x,y,z,s,col,tilt){
 if(true)return new THREE.Group();   // v60: no fungus grows out of zombies any more
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.z=tilt||0;
 g.add(M(_cyl,mat('#e9dcc0'),0,.15*s,0,.1*s,.3*s,.1*s));
 g.add(M(_cap,mat(col,col),0,.3*s,0,.34*s,.24*s,.34*s));
 parent.add(g);return g;
}

// the Zombie Hive: a big pulsing mound of fungus with a glowing core, spore sacs and mushrooms on top
function makeHiveMesh(){
 const root=new THREE.Group(),P={};
 const skin=new THREE.MeshLambertMaterial({color:'#5a3a78',emissive:'#5a2a8a',emissiveIntensity:.35});P.skin=skin;
 P.mound=M(_sph,skin,0,.6,0,4.6,2.6,4.6);root.add(P.mound);
 P.core=M(_sph,new THREE.MeshBasicMaterial({color:'#d8ff4a'}),0,2.1,0,1,1,1);root.add(P.core);
 for(let i=0;i<9;i++){const a=i/9*6.2832,r=1.7+((i*5)%3)*.2;root.add(M(_sph,new THREE.MeshBasicMaterial({color:i%2?'#ffd060':'#ff5a3a'}),Math.cos(a)*r,.8+((i*7)%4)*.2,Math.sin(a)*r,.45,.45,.45))}
 const gr=[];for(let i=0;i<6;i++){const a=i/6*6.2832+.3,r=1.2+(i%2)*.5;gr.push(shroom(root,Math.cos(a)*r,1.3,Math.sin(a)*r,3+(i%3)*.8,CAPS[i%CAPS.length],Math.cos(a)*.35))}
 P.shrooms=gr;
 const bar=new THREE.Group();bar.position.y=4.6;bar.scale.setScalar(3);
 bar.add(M(_box,new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.6,depthTest:false}),0,0,0,1.1,.12,.01));
 const fill=M(_box,new THREE.MeshBasicMaterial({color:'#ffb02a',depthTest:false}),0,0,.01,1,.08,.01);bar.add(fill);bar.visible=false;bar.renderOrder=9;
 root.add(bar);P.bar=bar;P.fill=fill;P.root=root;return P;
}

export function makeZombieMesh(ty,shirt){
 if(ty==='kid')return makeKidMesh(shirt);
 if(ty==='hive')return makeHiveMesh();
 if(ZT[ty]&&ZT[ty].dyn)return makeDynMesh(ty);
 const root=new THREE.Group(),P={};
 const skin={melee:'#7fae6a',ranged:'#8f7cc4',kami:'#d28a46',brute:'#6a8f4a',crawler:'#a09a58',mother:'#b0689a',titan:'#5f8a58'}[ty];
 const sm=new THREE.MeshLambertMaterial({color:skin,emissive:skin,emissiveIntensity:.12});P.skin=sm;
 const sh=new THREE.MeshLambertMaterial({color:new THREE.Color(shirt||'#888').lerp(new THREE.Color('#2a4a2a'),.45)});
 const pants=mat('#34384a'),glow=new THREE.MeshBasicMaterial({color:ty==='kami'?'#ff5a3a':'#d8ff4a'});
 const sc=ZT[ty].sc;root.scale.setScalar(sc*.95);
 const body=new THREE.Group();body.position.y=.85;root.add(body);P.body=body;
 const tor=new THREE.Group();body.add(tor);P.tor=tor;
 const tw={kami:1,brute:1.0,mother:.8,titan:1.1,crawler:.7}[ty]||.72,th={kami:.95,brute:.95,mother:.9,titan:1.0,crawler:.7}[ty]||.8;
 const torso=M(_box,sh,0,th/2,0,tw,th,ty==='kami'?.8:.42);tor.add(torso);P.torso=torso;
 if(ty==='kami'){ // swollen belly with glowing pustules
  const bl=M(_sph,sm,0,.45,-.12,1.15,1.0,1.0);tor.add(bl);P.belly=bl;
  for(let i=0;i<9;i++){const a=i/9*6.2832,p=M(_sph,new THREE.MeshBasicMaterial({color:i%2?'#ffd060':'#ff5a3a'}),Math.cos(a)*.52,.25+.5*((i*37)%10)/10,Math.sin(a)*.5-.12,.2,.2,.2);tor.add(p)}
 }
 if(ty==='ranged'||ty==='mother'){ // a bulging spore sac on its back
  const sac=M(_sph,new THREE.MeshLambertMaterial({color:'#b06aff',emissive:'#7a3fd0',emissiveIntensity:.7}),0,.48,.42,.8,.8,.7);tor.add(sac);P.sac=sac;
 }
 // legs
 P.legL=new THREE.Group();P.legR=new THREE.Group();
 for(const[s,lg]of[[-1,P.legL],[1,P.legR]]){lg.position.set(s*.18,.85,0);lg.add(M(_box,pants,0,-.4,0,.27,.8,.3));root.add(lg);lg.add(M(_box,mat('#222'),0,-.78,-.07,.28,.12,.4))}
 // arms: pivot at the shoulder
 P.armL=new THREE.Group();P.armR=new THREE.Group();
 const aw=ty==='kami'?.2:.24,al=ty==='ranged'?.7:.78;
 for(const[s,ar]of[[-1,P.armL],[1,P.armR]]){ar.position.set(s*(tw/2+.12),th-.06,0);ar.add(M(_box,sm,0,-al/2,0,aw,al,aw));
  for(let c=-1;c<=1;c++)ar.add(M(_box,mat('#f0e9c8'),c*.06,-al-.04,-.04,.04,.12,.04));tor.add(ar)}
 // head and jaw
 const head=new THREE.Group();head.position.set(0,th+.02,ty==='ranged'?-.05:0);tor.add(head);P.head=head;
 const hs=ty==='kami'?.38:.46;
 head.add(M(_box,sm,0,hs/2+.04,0,hs,hs,hs));
 head.add(M(_box,glow,-.11,hs/2+.1,-hs/2-.01,.1,.07,.03));head.add(M(_box,glow,.11,hs/2+.1,-hs/2-.01,.1,.07,.03));
 const jaw=new THREE.Group();jaw.position.set(0,.06,-hs/2+.02);jaw.add(M(_box,new THREE.MeshLambertMaterial({color:'#6a2a2a'}),0,-.03,-.0,hs*.9,.08,hs*.9*.55));
 for(let i=-2;i<=2;i++)jaw.add(M(_box,mat('#f4f0d8'),i*.07,.03,-hs*.2,.035,.07,.03));
 head.add(jaw);P.jaw=jaw;
 if(ty==='ranged'){head.add(M(_cyl,mat('#6a3a8a','#6a3a8a'),0,hs*.35,-hs/2-.12,.12,.28,.12));P.tube=head.children[head.children.length-1];P.tube.rotation.x=Math.PI/2}
 // fungus growing out of it
 const gr=[];
 const spots=ty==='melee'||ty==='brute'||ty==='crawler'||ty==='titan'?[[.2,th,.15],[-.25,th*.9,.12],[0,th*.55,.25],[.3,th*.5,-.1],[-.15,th+.05,-.1]]
  :ty==='ranged'||ty==='mother'?[[-.3,th*.8,.1],[.28,th*.9,.12],[0,th*.9,.3],[-.1,th+.04,0]]
  :[[0,.95,.4],[.45,.8,-.1],[-.45,.7,.1],[.2,.95,-.3]];
 spots.forEach((p,i)=>gr.push(shroom(tor,p[0],p[1],p[2],.9+((i*7)%5)*.18,CAPS[i%CAPS.length],(i%2?.35:-.35))));
 const hh=shroom(head,.1,hs+.04,.05,.8,CAPS[(spots.length)%CAPS.length],.2);gr.push(hh);
 gr.push(shroom(P.armR,.05,-.15,0,.6,CAPS[2],-.8));
 gr.push(shroom(P.legL,.12,-.3,0,.6,CAPS[1],-.8));
 if(ty==='brute'||ty==='titan'){const n=ty==='titan'?9:4;for(let i=0;i<n;i++){const a=(i/n)*6.2832;gr.push(shroom(tor,Math.cos(a)*tw*.5,th*(.5+(i%3)*.18),.28+Math.sin(a)*.1,ty==='titan'?2.4:1.5,CAPS[i%CAPS.length],Math.cos(a)*.6))}}
 if(ty==='mother'){for(let i=0;i<4;i++)gr.push(shroom(head,(i-1.5)*.12,hs+.02,0,1.1,CAPS[i%CAPS.length],(i-1.5)*.2))}
 if(ty==='titan'){P.core=M(_sph,new THREE.MeshBasicMaterial({color:'#d8ff4a'}),0,th*.5,-.24,.55,.55,.3);tor.add(P.core)}
 P.shrooms=gr;
 // health bar
 const bar=new THREE.Group();bar.position.y=ty==='crawler'?1.6:ty==='brute'?2.3:2.55;
 bar.add(M(_box,new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.6,depthTest:false}),0,0,0,1.1,.12,.01));
 const fill=M(_box,new THREE.MeshBasicMaterial({color:'#9bff6a',depthTest:false}),0,0,.01,1,.08,.01);bar.add(fill);bar.visible=false;bar.renderOrder=9;
 root.add(bar);P.bar=bar;P.fill=fill;
 P.root=root;return P;
}

export const zombieMethods={
 zombieReset(){
  if(this.zombies)for(const z of this.zombies.values())this.dynamic.remove(z.P.root);
  if(this.zSpits)for(const s of this.zSpits)if(s.mesh)this.dynamic.remove(s.mesh);
  const bb=document.getElementById('bossBar');if(bb)bb.style.display='none';
  this.titanState=0;this.titanDone=true;this.hivesDone=false;this.zombies=new Map();this.zSpits=[];this.zProxy=null;this.zWait=false;this.nextZid=1;this.zSnapT=0;this.zThink=0;
  this.zSpec=false;if(this.dynReset)this.dynReset();
  for(const id of ['zTag','zVig','bossBar']){const t=document.getElementById(id);if(t)t.style.display='none'}
 },
 // ---- host: someone died of fungus
 zombify(v,wid){
  if(this.role==='client'||this.over||!this.zombies||this.zLive()>=this.maxZ())return;
  if(v.pos.y<W.H(v.pos.x,v.pos.z)-2)return;
  let ty=this.zombiePick();
  const id=this.nextZid++;
  this.emit({k:'zsp',id,ty,x:v.pos.x,y:W.H(v.pos.x,v.pos.z),z:v.pos.z,o:v.id,tm:v.team,c:(v.cdef&&v.cdef.color)||'#888',n:v.name});
 },
 // a stand-in "entity" so the bots' aiming code can treat a zombie as an enemy (its shots are hit-scanned against zombies as usual)
 zombieProxy(z){
  const p=z.proxy||(z.proxy={id:-5000-z.id,pos:new THREE.Vector3(),vel:new THREE.Vector3(),alive:true,drop:null,knocked:false,crouch:false,sprinting:false,sh:0,ts:0,maxHp:z.maxHp,hp:z.hp,lastHit:-99,lastShotAt:-99,team:-5,isZombie:true,inv:[null,null,null,null,null,null],cur:0,cdef:{id:'zombie'}});
  p.pos.set(z.x,z.y,z.z);p.alive=this.zombies.has(z.id);p.hp=z.hp;return p;
 },
 maxZ(){return this.gm==='outbreak'?40:MAXZ},
 // zombies that count against the cap (hives do not)
 zLive(){let n=0;for(const z of this.zombies.values())if(z.ty!=='hive'&&z.ty!=='kid'&&!ZT[z.ty].dyn)n++;return n},
 // which kind rises next: the tougher ones only turn up later in the match, and there is only ever one Spore Mother
 zombiePick(){
  const mother=[...this.zombies.values()].some(z=>z.ty==='mother');
  const ws=['melee','ranged','kami','brute','crawler','mother'].map(k=>{let w=ZT[k].w;if(k==='brute'&&this.t<100)w=0;if(k==='mother'&&(this.t<200||mother))w=0;return w});
  const tot=ws.reduce((a,b)=>a+b,0);let r=Math.random()*tot;const K=['melee','ranged','kami','brute','crawler','mother'];
  for(let i=0;i<K.length;i++){r-=ws[i];if(r<=0)return K[i]}return 'melee';
 },
 zombieAdd(ev){
  if(this.zombies.has(ev.id))return;
  const D=ZT[ev.ty],P=makeZombieMesh(ev.ty,ev.c);this.dynamic.add(P.root);if(ev.ty==='titan'){this.titanState=1;this.hud.announce('THE MYCELIUM TITAN HAS AWAKENED','#ff5ad8');this.audio.play('titan');this.view.shake=Math.min(1.5,this.view.shake+1)}
  const z={id:ev.id,ty:ev.ty,x:ev.x,y:ev.y,z:ev.z,tx:ev.x,tz:ev.z,yaw:Math.random()*6.28,hp:D.hp,maxHp:D.hp,owner:ev.o,team:ev.tm,name:ev.n,st:'rise',stT:0,ph:Math.random()*9,P,
   cd:1,spitCd:2,chCd:3,stompCd:2,castCd:7,sumN:0,cdir:null,chHit:false,tgt:-1,thinkT:0,hitT:0,spd:0,px:ev.x,pz:ev.z,biteDone:false,blown:false,fxT:0,seed:Math.random(),
   hv:ev.hv||0,hvCd:2,pulseT:0,path:null,pi:0,pathT:0,pg:null,direct:false,lineT:0,sideT:0,sideDir:1,stkT:0,stx:ev.x,stz:ev.z,stuck:0,flank:Math.random()<.5?-1:1,strafe:1,strafeT:0,losT:0,los:true,mx:0,mz:0,mT:-99,lungeT:2+Math.random()*3,lunge:0,skipT:0};
  this.zombies.set(ev.id,z);P.root.position.set(z.x,z.y-2,z.z);
  if(ev.ty==='kid'){this.kidAdd(z,ev);return}
  if(D.dyn){this.dynAdd(z,ev);return}   // v59: one of the crew: no conversion, its own start (statue, wake or descent)
  if(ev.ty==='hive'){z.st='walk';return}   // hives are already standing: no conversion
  const cam=this.camera.position;
  // the conversion: the ground cracks, spores burst, mushrooms push up, and then it claws its way out
  this.fx.ring(new THREE.Vector3(z.x,z.y+.1,z.z),3.5,'#9bff6a',.9);this.fx.burst(z.x,z.y+.6,z.z,50,5,'#b6ff6a',1,-1);
  for(let i=0;i<10;i++)this.fx.puff(z.x+(Math.random()-.5)*1.5,z.y+.4,z.z+(Math.random()-.5)*1.5,(Math.random()-.5)*2,1+Math.random()*2,(Math.random()-.5)*2,i%2?'#c58bff':'#9bff6a',1.3,1.5,1.5,.5,-.2,.6);
  this.audio.play('pod',new THREE.Vector3(z.x,z.y,z.z),1.2);
  if(ev.o===this.myId&&!this.me.alive){
   this.zProxy={id:-9000,alive:true,rpos:new THREE.Vector3(z.x,z.y,z.z),pos:new THREE.Vector3(z.x,z.y,z.z),yaw:z.yaw,zid:z.id};
   this.hud.announce('The fungus has taken you...','#9bff6a');this.zWait=true;
   if(this.hud.pendingElim)this.hud.pendingElim.at=performance.now()+1e8;
   const t=document.getElementById('zTag')||(()=>{const d=document.createElement('div');d.id='zTag';
    d.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:14;padding:8px 18px;border-radius:10px;background:rgba(20,40,12,.82);border:2px solid #9bff6a;color:#d8ffb0;font:700 14px Arial,sans-serif;letter-spacing:1px;text-align:center;pointer-events:none;box-shadow:0 0 24px #5fe03a88';document.body.appendChild(d);
    const v=document.createElement('div');v.id='zVig';v.style.cssText='position:fixed;inset:0;z-index:5;pointer-events:none;background:radial-gradient(ellipse at center,rgba(60,140,30,0) 40%,rgba(40,120,20,.55) 100%)';document.body.appendChild(v);return d})();
   t.innerHTML='YOU ARE A '+ZT[z.ty].name.toUpperCase()+'<br><span style="font-weight:400;font-size:12px;opacity:.85">The fungus controls you. It hunts your old team.</span>';t.style.display='block';
   const v=document.getElementById('zVig');if(v)v.style.display='block';
  }
 },
 // ---- host: thinking
 // host: things that spawn zombies without a death - the Titan, and the Outbreak horde
 zombieDirector(dt){
  if(this.dr)return;
  if(this.role==='client'||this.over||!this.zombies||this.state==='bus'&&this.t<5)return;
  if(!this.hivesDone&&this.t>=8)this.spawnHives();
  if(!this.titanDone&&this.t>=(this.gm==='outbreak'?180:BOSS_T))this.spawnTitan();
  if(this.gm==='outbreak'){
   if(!this.horde&&this.t>=40){this.horde=1;this.emit({k:'storm',m:'OUTBREAK! The fungus is waking the dead.'});this.zombieHorde(6)}
   this.hordeT=(this.hordeT||0)-dt;if(this.t>60&&this.hordeT<=0){this.hordeT=35;this.zombieHorde(2)}
  }
 },
 zombieHorde(n){
  const pool=W.POIS;   // v60: hordes rise in the named places (there are no fungus sites any more)
  for(let i=0;i<n&&this.zLive()<this.maxZ();i++){const s=pool[Math.floor(Math.random()*pool.length)],a=Math.random()*6.283,d=Math.random()*s.r*.7,x=s.x+Math.cos(a)*d,z=s.z+Math.sin(a)*d;
   this.emit({k:'zsp',id:this.nextZid++,ty:this.zombiePick(),x,y:W.H(x,z),z,o:-1,tm:-5,c:'#6a8a4a',n:'',q:1})}
 },
 updateZombies(dt){
  this.zombieDirector(dt);this.dynDirector(dt);
  if(!this.zombies||!this.zombies.size||this.role==='client'||this.over)return;
  const targets=this.list.filter(e=>e.alive&&e.drop!=='bus'&&!(e.car>=0)&&!(e.sporeT>0));
  NAV.navTime(this.t);this.zNav=2;   // path searches allowed this frame (they are the expensive part)
  const wind=this.windV||{x:0,z:0},s=this.storm;
  for(const z of this.zombies.values()){
   const D=ZT[z.ty];z.stT+=dt;z.cd-=dt;z.spitCd-=dt;z.hitT-=dt;z.chCd-=dt;z.stompCd-=dt;z.castCd-=dt;
   if(z.kid){this.kidThink(z,dt,targets);continue}
   if(D.dyn){this.dynThink(z,dt,targets);continue}
   if(z.st==='rise'){if(z.stT>=RISE){z.st='walk';z.stT=0}continue}
   if(z.ty==='hive'){this.hiveThink(z,dt,targets);continue}
   // pick a target about 4 times a second. The nearest living player wins, but: the old team counts as closer, the current
   // target is hard to shake (no flip-flopping between two players), loud players (sprinting, just fired) are noticed from
   // further away, sneaking (crouching) shortens it, and a weakened or infected player looks like an easy meal.
   z.thinkT-=dt;
   if(z.thinkT<=0){z.thinkT=.2+Math.random()*.1;let best=null,bd=1e9;
    for(const e of targets){const d=Math.hypot(e.pos.x-z.x,e.pos.z-z.z);
     let rng=D.aggro*(e.team===z.team?1.4:1)*(e.sprinting?1.25:1)*(e.crouch?.7:1)*((this.t-(e.lastShotAt||-99))<3?1.6:1);
     if(d>=rng||Math.abs(e.pos.y-z.y)>=30)continue;
     let sc=d*(e.team===z.team?.6:1)*(e.id===z.tgt?.7:1)*(e.hp<40?.85:1)*(e.inf&&e.inf.n>0?.9:1);
     if(sc<bd){bd=sc;best=e}}
    z.tgt=best?best.id:-1}
   const tg=z.tgt>=0?this.ents.get(z.tgt):null;const t=tg&&tg.alive?tg:null;
   const dx=t?t.pos.x-z.x:0,dz=t?t.pos.z-z.z:0,d=Math.hypot(dx,dz)||1e-3;
   if(z.ty==='mother'&&z.st!=='cast'){for(const o of this.zombies.values()){if(o!==z&&o.hp<o.maxHp&&o.ty!=='titan'&&o.ty!=='hive'&&Math.hypot(o.x-z.x,o.z-z.z)<9)o.hp=Math.min(o.maxHp,o.hp+4*dt)}}
   if(z.ty==='titan'&&z.sumN<2&&z.hp<z.maxHp*(z.sumN?.34:.67)&&z.st==='walk'){z.sumN++;z.st='cast';z.stT=0;z.biteDone=false;this.emit({k:'za',i:z.id,a:'cast'})}
   if(z.st!=='walk'){z.stkT=0;z.stx=z.x;z.stz=z.z;z.stuck=0}
   if(z.st==='walk'){
    if(t){
     z.mx=t.pos.x;z.mz=t.pos.z;z.mT=this.t;
     let sp=d<14?D.run:D.spd;
     // a short lunge now and then once it is close: a burst of speed that is hard to backpedal away from
     z.lungeT-=dt;if(z.lungeT<=0&&d<9&&d>3&&(z.ty==='melee'||z.ty==='crawler')){z.lunge=.5;z.lungeT=4+Math.random()*3}
     if(z.lunge>0){z.lunge-=dt;sp*=1.4}
     if(z.ty==='ranged')this.zKite(z,t,dx,dz,d,dt);
     else if(z.ty==='mother'){sp=d<12?-D.spd:d>26?D.spd:0;this.zMove(z,dx/d,dz/d,sp,dt,true);z.yaw=Math.atan2(-dx,-dz)}
     else{if(z.ty==='titan')sp=d<7?0:D.spd;if(sp!==0)this.zApproach(z,t.pos.x,t.pos.z,d,sp,dt);else z.yaw=Math.atan2(-dx,-dz)}
     const ty=z.ty;
     if((ty==='melee'||ty==='crawler'||ty==='brute')&&d<(ty==='brute'?2.7:1.9)&&z.cd<=0){z.st='bite';z.stT=0;z.biteDone=false;this.emit({k:'zb',i:z.id,t:t.id})}
     else if(ty==='brute'&&z.chCd<=0&&d>5&&d<17&&z.direct&&!W.rayWorld(z.x,z.y+1.2,z.z,dx/d,0,dz/d,Math.min(d,12))){z.st='charge';z.stT=0;z.chHit=false;z.cdir=[dx/d,dz/d];z.chCd=7+Math.random()*2;this.emit({k:'za',i:z.id,a:'charge'})}
     else if(ty==='ranged'&&z.spitCd<=0&&d>5&&d<30&&!W.rayWorld(z.x,z.y+1.5,z.z,dx/d,(t.pos.y+1.2-z.y-1.5)/d,dz/d,d-1)){z.st='spit';z.stT=0;z.biteDone=false;this.emit({k:'za',i:z.id,a:'spit'})}
     else if(ty==='kami'&&d<3.2){z.st='fuse';z.stT=0;this.emit({k:'za',i:z.id,a:'fuse'})}
     else if(ty==='mother'&&z.castCd<=0&&d<45&&this.zLive()<this.maxZ()+4){z.st='cast';z.stT=0;z.biteDone=false;z.castCd=13;this.emit({k:'za',i:z.id,a:'cast'})}
     else if(ty==='titan'&&z.stompCd<=0&&d<10){z.st='stomp';z.stT=0;z.biteDone=false;z.stompCd=5;this.emit({k:'za',i:z.id,a:'stomp'})}
     else if(ty==='titan'&&z.spitCd<=0&&d>9&&d<55){z.st='volley';z.stT=0;z.biteDone=false;z.spitCd=6;this.emit({k:'za',i:z.id,a:'volley'})}
    }else if(this.t-z.mT<5&&z.mT>0&&Math.hypot(z.mx-z.x,z.mz-z.z)>3){ // lost sight of everyone: run to where they were last seen
     this.zApproach(z,z.mx,z.mz,Math.hypot(z.mx-z.x,z.mz-z.z),D.run*.9,dt);
    }else{ // nobody around: outside the safe zone they run for it, inside they shamble towards the nearest living player they can smell
     let gx=s.cx-z.x,gz=s.cz-z.z;const gd=Math.hypot(gx,gz)||1;
     const out=gd>s.r*.8;
     let sniff=null,sd=170;
     if(!out){for(const e of targets){const dd=Math.hypot(e.pos.x-z.x,e.pos.z-z.z);if(dd<sd){sd=dd;sniff=e}}}
     if(sniff){this.zApproach(z,sniff.pos.x,sniff.pos.z,sd,(z.ty==='titan'?.6:1)*D.spd*.6,dt)}
     else{
      const wob=Math.sin(this.t*.4+z.seed*20);
      this.zMove(z,gx/gd+Math.cos(z.seed*50)*.5*wob,gz/gd+Math.sin(z.seed*50)*.5*wob,(z.ty==='titan'?.5:1)*(out?2.6:.9),dt,false);
      z.yaw=lerp(z.yaw,Math.atan2(-gx,-gz),.03)}
    }
    // stuck check: if it should have covered ground but did not, it is wedged against something. Re-plan and step sideways.
    z.stkT+=dt;if(z.stkT>=.6){const mv=Math.hypot(z.x-z.stx,z.z-z.stz);const want=(z.lastSp||0)*z.stkT;
     if(want>1.2&&mv<want*.25&&(!t||d>3.5)){z.stuck++;z.path=null;z.pathT=0;z.sideT=.6+Math.random()*.4;z.sideDir=Math.random()<.5?-1:1;
      NAV.markBad(z.x-Math.sin(z.yaw)*1.2,z.z-Math.cos(z.yaw)*1.2,8);
      if(z.stuck>=4){z.stuck=0;const np=NAV.nearestWalkable(z.x,z.z,6);if(np&&W.blocked(z.x,z.y,z.z,.4,1.7,.7)){z.x=np[0];z.z=np[1]}}}
     else z.stuck=0;
     z.stkT=0;z.stx=z.x;z.stz=z.z;z.lastSp=0}
    z.x+=wind.x*.35*dt;z.z+=wind.z*.35*dt;
   }else if(z.st==='bite'){
    if(t)z.yaw=Math.atan2(-dx,-dz);
    if(!z.biteDone&&z.stT>=.3){z.biteDone=true;
     if(t&&d<(z.ty==='brute'?3.2:2.5)){this.zombieBite(z,t)}}
    if(z.stT>=(z.ty==='crawler'?.5:.7)){z.st='walk';z.stT=0;z.cd=z.ty==='crawler'?.75:1.05}
   }else if(z.st==='spit'){
    if(t)z.yaw=Math.atan2(-dx,-dz);
    if(!z.biteDone&&z.stT>=.5){z.biteDone=true;if(t)this.zombieSpit(z,t)}
    if(z.stT>=.9){z.st='walk';z.stT=0;z.spitCd=2.6+Math.random()}
   }else if(z.st==='fuse'){
    if(t){this.zMove(z,dx/d,dz/d,D.spd*.6,dt,true);z.yaw=Math.atan2(-dx,-dz)}
    if(z.stT>=.95)this.zombieKill(z,null,true);
   }else if(z.st==='charge'){ // the Brute puts its head down and runs through whatever is in the way
    const c=z.cdir;this.zMove(z,c[0],c[1],11,dt,true);z.yaw=Math.atan2(-c[0],-c[1]);
    if(!z.chHit)for(const e of targets){if(Math.hypot(e.pos.x-z.x,e.pos.z-z.z)<2.4&&Math.abs(e.pos.y-z.y)<2.5){z.chHit=true;const fake={id:-100-z.id,team:-9999-z.id};
      this.damage(e,22,null,BITE_WID,false,[e.pos.x,e.pos.y+1,e.pos.z]);this.infect(e,fake,1,BITE_WID);this.emit({k:'st',i:e.id,s:'kb',vx:c[0]*14,vy:6,vz:c[1]*14},e.id);this.emit({k:'zbh',i:z.id,t:e.id});break}}
    if(z.stT>=.9||(z.chHit&&z.stT>.35)){z.st='walk';z.stT=0;z.cd=1.2}
   }else if(z.st==='cast'){ // the Spore Mother (and the Titan at low health) calls up crawlers out of the ground
    if(!z.biteDone&&z.stT>=.55){z.biteDone=true;this.zombieSummon(z)}
    if(z.stT>=1.2){z.st='walk';z.stT=0}
   }else if(z.st==='stomp'){
    if(t)z.yaw=Math.atan2(-dx,-dz);
    if(!z.biteDone&&z.stT>=.95){z.biteDone=true;this.zombieStomp(z,targets)}
    if(z.stT>=1.6){z.st='walk';z.stT=0}
   }else if(z.st==='volley'){
    if(t)z.yaw=Math.atan2(-dx,-dz);
    if(!z.biteDone&&z.stT>=.7){z.biteDone=true;if(t)for(let i=-2;i<=2;i++)this.zombieSpit(z,t,i*.16)}
    if(z.stT>=1.3){z.st='walk';z.stT=0}
   }
  }
  // spit globs
  this.zSpitStep(dt);
  // snapshot for clients
  this.zSnapT-=dt;
  if(this.zSnapT<=0&&this.net.peers&&this.net.peers.size>0){this.zSnapT=1/12;
   this.net.broadcast({t:'zs',z:[...this.zombies.values()].map(z=>[z.id,Math.round(z.x*100)/100,Math.round(z.y*100)/100,Math.round(z.z*100)/100,Math.round(z.yaw*100)/100,Math.round(z.hp),ST.indexOf(z.st)])})}
 },
 // ---- movement helpers (host)
 // turn smoothly towards a direction
 zFace(z,fx,fz,dt){const fy=Math.atan2(-fx,-fz);let dy=fy-z.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));z.yaw+=dy*Math.min(1,dt*11)},
 // get to (gx,gz): straight when there is a clear line (with a little flanking or weaving so a pack spreads out instead of
 // queueing in a line), around walls and buildings along a planned path when there is not, and out of a jam by stepping aside.
 zApproach(z,gx,gz,d,sp,dt){
  const dx=gx-z.x,dz=gz-z.z,n=Math.hypot(dx,dz)||1,ux=dx/n,uz=dz/n;
  z.lastSp=Math.max(z.lastSp||0,Math.abs(sp));
  if(z.sideT>0){z.sideT-=dt;const mx=-uz*z.sideDir+ux*.25,mz=ux*z.sideDir+uz*.25;this.zMove(z,mx,mz,sp,dt,true);this.zFace(z,mx,mz,dt);return}
  z.lineT-=dt;if(z.lineT<=0){z.lineT=.3+Math.random()*.1;z.direct=n<30&&NAV.lineClear(z.x,z.z,gx,gz,.4)}
  if(z.direct||n<2.5){
   z.path=null;let mx=ux,mz=uz;
   if(n>7&&(z.ty==='melee'||z.ty==='kami')){const off=Math.min(.55,n*.02)*z.flank;mx+=-uz*off;mz+=ux*off}   // flank: bend the approach so a pack fans out
   if(z.ty==='crawler'&&n>3&&n<16){const w=Math.sin(this.t*5+z.seed*9)*.6;mx+=-uz*w;mz+=ux*w}               // weave: harder to hit
   this.zSeparate(z,mx,mz);const v=this.zSep;
   this.zMove(z,v[0],v[1],sp,dt,true);this.zFace(z,ux,uz,dt);return}
  // planned route
  z.pathT-=dt;
  const moved=z.pg&&Math.hypot(gx-z.pg[0],gz-z.pg[1])>5;
  if((!z.path||z.pathT<=0||moved)&&this.zNav>0){
   this.zNav--;const pts=NAV.findPath(z.x,z.z,gx,gz,3000);z.pathT=1+Math.random()*.6;z.pg=[gx,gz];
   if(pts&&pts.length){z.path=pts;z.pi=0}else z.path=null}
  if(z.path){
   z.skipT-=dt;if(z.skipT<=0){z.skipT=.25;for(let k=Math.min(z.pi+6,z.path.length-1);k>z.pi;k--){if(NAV.lineClear(z.x,z.z,z.path[k][0],z.path[k][1],.4)){z.pi=k;break}}}
   let wp=z.path[z.pi];while(wp&&Math.hypot(wp[0]-z.x,wp[1]-z.z)<.9){z.pi++;wp=z.path[z.pi]}
   if(!wp){z.path=null;z.pathT=0}
   else{const wx=wp[0]-z.x,wz=wp[1]-z.z,wl=Math.hypot(wx,wz)||1;this.zSeparate(z,wx/wl,wz/wl);const v=this.zSep;this.zMove(z,v[0],v[1],sp,dt,true);this.zFace(z,wx/wl,wz/wl,dt);return}
  }
  // no route (or no search budget left): go straight and let the wall-sliding do what it can
  this.zMove(z,ux,uz,sp,dt,true);this.zFace(z,ux,uz,dt);
 },
 // push a heading away from zombies that are crowding this one, so they do not stack into a single blob
 zSeparate(z,mx,mz){
  let px=0,pz=0;
  for(const o of this.zombies.values()){if(o===z||o.st==='rise')continue;const ox=z.x-o.x,oz=z.z-o.z,dd=ox*ox+oz*oz,R=ZT[z.ty].r+ZT[o.ty].r+.5;
   if(dd<R*R&&dd>1e-4){const l=Math.sqrt(dd),w=(R-l)/R;px+=ox/l*w;pz+=oz/l*w}}
  const o=this.zSep||(this.zSep=[0,0]);o[0]=mx+px*1.1;o[1]=mz+pz*1.1;
 },
 // the Spitter: keeps its distance (about 10-22 m), sidesteps while it shoots, backs off when someone gets close, and works round
 // to a spot where it can actually see its target
 zKite(z,t,dx,dz,d,dt){
  const D=ZT[z.ty];
  z.losT-=dt;if(z.losT<=0){z.losT=.4;z.los=d<45&&!W.rayWorld(z.x,z.y+1.5,z.z,dx/d,(t.pos.y+1.2-z.y-1.5)/d,dz/d,d-1)}
  z.strafeT-=dt;if(z.strafeT<=0){z.strafeT=1.4+Math.random()*2;z.strafe=Math.random()<.5?-1:1}
  z.lastSp=Math.max(z.lastSp||0,D.spd*.7);
  if(d<10){this.zMove(z,-dx/d-dz/d*z.strafe*.7,-dz/d+dx/d*z.strafe*.7,D.run,dt,false);this.zFace(z,dx/d,dz/d,dt)}
  else if(d>22||!z.los){this.zApproach(z,t.pos.x,t.pos.z,d,D.spd,dt)}
  else{this.zMove(z,-dz/d*z.strafe,dx/d*z.strafe,D.spd*.7,dt,false);this.zFace(z,dx/d,dz/d,dt)}
 },
 zMove(z,dx,dz,sp,dt,chase){
  const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const st=sp*dt;
  const tryM=(mx,mz)=>{const nx=z.x+mx,nz=z.z+mz;if(Math.hypot(nx,nz)>W.ISL*.97)return false;if(W.blocked(nx,z.y,nz,.4,1.7,.7))return false;z.x=nx;z.z=nz;return true};
  if(!tryM(dx*st,dz*st)){if(!tryM(dx*st,0)&&!tryM(0,dz*st)){if(chase)tryM(-dz*st*.8,dx*st*.8)}}
  const gy=W.groundAt(z.x,z.z,z.y+1,.4,.7);z.y=z.y>gy?Math.max(gy,z.y-14*dt):gy;
 },
 // ---- Zombie Hives (host)
 // one in every heavy place and a couple of medium ones, found from the match seed
 spawnHives(){
  this.hivesDone=true;const r=mulberry32((this.seed|0)+4242);
  const picks=W.SITES.filter(s=>s.tier==='heavy'),med=W.SITES.filter(s=>s.tier==='medium');
  for(let i=0;i<HIVE.medium&&med.length;i++)picks.push(med.splice(Math.floor(r()*med.length),1)[0]);
  let n=0;
  for(const s of picks){for(let tr=0;tr<24;tr++){
   const a=r()*6.2832,d=Math.sqrt(r())*s.r*.6,x=s.x+Math.cos(a)*d,z=s.z+Math.sin(a)*d,h=W.H(x,z);
   if(h<1.9||h>30)continue;
   if(Math.abs(W.H(x+2.5,z)-h)>1||Math.abs(W.H(x-2.5,z)-h)>1||Math.abs(W.H(x,z+2.5)-h)>1||Math.abs(W.H(x,z-2.5)-h)>1)continue;   // flat ground only
   if(W.blocked(x,h+.1,z,2.2,3.2,.7))continue;
   this.emit({k:'zsp',id:this.nextZid++,ty:'hive',x,y:h,z,o:-1,tm:-5,c:'#5a3a78',n:'Zombie Hive'});n++;break}}
  if(n)this.emit({k:'storm',m:'Zombie hives have formed in the infected places...'});
 },
 // a hive does nothing until a player comes close (or it is shot); then it grows a Crawler every few seconds, and when it is below half health it
 // works faster, allows a bigger brood and now and then sends a Biter
 hiveThink(z,dt,targets){
  let near=1e9;for(const e of targets){const d=Math.hypot(e.pos.x-z.x,e.pos.z-z.z);if(d<near)near=d}
  if(near>=HIVE.wake&&z.hp>=z.maxHp){z.hvCd=Math.max(z.hvCd,2);return}
  z.hvCd-=dt;if(z.hvCd>0)return;
  const rage=z.hp<z.maxHp*.5;z.hvCd=HIVE.every*(rage?.6:1)*(.85+Math.random()*.3);
  let brood=0;for(const o of this.zombies.values())if(o.hv===z.id)brood++;
  if(brood>=HIVE.brood+(rage?2:0)||this.zLive()>=this.maxZ()+4)return;
  this.emit({k:'zfx',i:z.id,w:'summon'});
  for(let i=0;i<(rage?2:1);i++){const a=Math.random()*6.283,d=2.8+Math.random()*1.2,x=z.x+Math.cos(a)*d,zz=z.z+Math.sin(a)*d;
   this.emit({k:'zsp',id:this.nextZid++,ty:rage&&i===0&&Math.random()<.3?'melee':'crawler',x,y:W.H(x,zz),z:zz,o:-1,tm:-5,c:'#8a8a40',n:'',q:1,hv:z.id})}
 },
 zombieSummon(z){
  const n=z.ty==='titan'?4:2;
  for(let i=0;i<n;i++){if(this.zLive()>=this.maxZ()+6)break;const a=Math.random()*6.283,d=(z.ty==='titan'?7:2.6)+Math.random()*2,x=z.x+Math.cos(a)*d,zz=z.z+Math.sin(a)*d;
   this.emit({k:'zsp',id:this.nextZid++,ty:'crawler',x,y:W.H(x,zz),z:zz,o:-1,tm:-5,c:'#8a8a40',n:'',q:1})}
  this.emit({k:'zfx',i:z.id,w:'summon'});
 },
 zombieStomp(z,targets){
  const R=9,fake={id:-100-z.id,team:-9999-z.id};
  this.emit({k:'zfx',i:z.id,w:'stomp'});
  for(const e of targets){const dx=e.pos.x-z.x,dz=e.pos.z-z.z,d=Math.hypot(dx,dz);if(d>R||Math.abs(e.pos.y-z.y)>4)continue;
   this.damage(e,45*(1-d/R*.5),null,BITE_WID,false,[e.pos.x,e.pos.y+1,e.pos.z]);this.infect(e,fake,3,BITE_WID);this.emit({k:'st',i:e.id,s:'kb',vx:dx/(d||1)*11,vy:11,vz:dz/(d||1)*11},e.id)}
  this.addZone(z.x,z.y+.5,z.z,6,5,null,.6,BLAST_WID);
 },
 // the boss: one Mycelium Titan per match, in the most infected place (picked from the match seed)
 spawnTitan(){
  if(this.titanDone||this.role==='client'||this.over)return;this.titanDone=true;
  const hv=W.SITES.filter(s=>s.tier==='heavy');const pool=hv.length?hv:W.SITES;const s=pool[((this.seed|0)>>>3)%pool.length];
  this.emit({k:'zsp',id:this.nextZid++,ty:'titan',x:s.x,y:W.H(s.x,s.z),z:s.z,o:-1,tm:-5,c:'#5f8a58',n:'Mycelium Titan'});
 },
 zombieBite(z,t){
  const fake={id:-100-z.id,team:-9999-z.id};
  const bd=BITE[z.ty]||[BITE_DMG,2];
  this.damage(t,bd[0],null,BITE_WID,false,[t.pos.x,t.pos.y+1.2,t.pos.z]);
  this.infect(t,fake,bd[1],BITE_WID);
  this.emit({k:'zbh',i:z.id,t:t.id});
  const kb=z.ty==='brute'?9:3;this.emit({k:'st',i:t.id,s:'kb',vx:-Math.sin(z.yaw)*kb,vy:z.ty==='brute'?5:1.5,vz:-Math.cos(z.yaw)*kb},t.id);
 },
 zombieSpit(z,t,fan){
  const sc=ZT[z.ty].sc,ox=z.x,oy=z.y+1.7*sc,oz=z.z,tx=t.pos.x+(t.vel?t.vel.x*.45:0),ty=t.pos.y+1,tz=t.pos.z+(t.vel?t.vel.z*.45:0);
  const T=Math.max(.5,Math.hypot(tx-ox,tz-oz)/26),g=14;
  let vx=(tx-ox)/T,vz=(tz-oz)/T;const vy=(ty-oy)/T+.5*g*T;if(fan){const c=Math.cos(fan),sn=Math.sin(fan),ax=vx*c-vz*sn,az=vx*sn+vz*c;vx=ax;vz=az}
  const id=this.nextZsId=(this.nextZsId||1)+1;
  this.emit({k:'zs+',id,x:ox,y:oy,z:oz,vx,vy,vz,zi:z.id});
 },
 addSpit(ev){
  let m;if(ev.kd)m=this.dynProjMesh(ev.kd);else{m=new THREE.Mesh(_sph,new THREE.MeshBasicMaterial({color:'#b6ff4a'}));m.scale.setScalar(.55)}
  m.position.set(ev.x,ev.y,ev.z);this.dynamic.add(m);
  this.zSpits.push({id:ev.id,x:ev.x,y:ev.y,z:ev.z,vx:ev.vx,vy:ev.vy,vz:ev.vz,mesh:m,t:0,kd:ev.kd||'',g:ev.g||14});
 },
 zSpitStep(dt){ // runs on every machine; only the host does damage
  const host=this.role!=='client';
  for(let i=this.zSpits.length-1;i>=0;i--){const s=this.zSpits[i];
   s.t+=dt;s.vy-=s.g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.mesh.position.set(s.x,s.y,s.z);
   if(s.kd==='arrow')s.mesh.lookAt(s.x+s.vx,s.y+s.vy,s.z+s.vz);
   if(Math.random()<(s.kd==='arrow'?.25:.6))this.fx.puff(s.x,s.y,s.z,(Math.random()-.5),(Math.random()-.5),(Math.random()-.5),s.kd==='orb'?'#7affc0':s.kd==='arrow'?'#d8c8a0':'#b6ff4a',.5,.3,.45,.5,0,.5);
   let end=s.y<W.H(s.x,s.z)+.1||s.t>4;let hitE=null;
   if(host){for(const e of this.list){if(!e.alive||e.drop||e.knocked&&false)continue;const dx=e.pos.x-s.x,dz=e.pos.z-s.z;if(dx*dx+dz*dz<1.1&&s.y>e.pos.y-.2&&s.y<e.pos.y+2){hitE=e;end=true;break}}}
   if(end){
    this.dynamic.remove(s.mesh);this.zSpits.splice(i,1);
    this.fx.burst(s.x,s.y,s.z,s.kd?10:16,4,s.kd==='orb'?'#7affc0':s.kd==='arrow'?'#d8c8a0':'#b6ff4a',.6,2);if(!s.kd||s.kd==='orb')this.fx.ring(new THREE.Vector3(s.x,s.y+.1,s.z),2.4,s.kd?'#2fe08a':'#9bff6a',.4);
    if(host&&s.kd){ // v59 arrows and jade orbs: plain damage, never fungus
     if(hitE)this.damage(hitE,s.kd==='orb'?DYN.dmg.orb:DYN.dmg.arrow,null,s.kd==='orb'?-44:-40,false,[s.x,s.y,s.z]);
    }else if(host){
     const fake={id:-100-(s.id%90),team:-9999-s.id};
     if(hitE){this.damage(hitE,SPIT_DMG,null,SPIT_WID,false,[s.x,s.y,s.z]);this.infect(hitE,fake,1,SPIT_WID)}
     this.addZone(s.x,s.y+.3,s.z,2.6,2.4,null,.6,SPIT_WID);
     this.emit({k:'snd',n:'infect',p:[s.x,s.y,s.z],g:.7})}
   }}
 },
 // ---- damage to zombies (host)
 zombieRay(ox,oy,oz,dx,dy,dz,maxT,tm){
  if(this.dr)return this.drRay(ox,oy,oz,dx,dy,dz,maxT);const kr=this.kr&&this.krRay(ox,oy,oz,dx,dy,dz,maxT);if(!this.zombies||!this.zombies.size)return kr||null;let best=kr||null,bt=kr?kr.t:maxT;
  for(const z of this.zombies.values()){if(z.st==='rise'&&z.stT<RISE*.6)continue;if(z.kid&&tm!==undefined&&z.team===tm)continue;
   const D=ZT[z.ty],t=rayZ(ox,oy,oz,dx,dy,dz,z.x,z.y,z.z,D.r,D.h,bt);if(t<bt){bt=t;best={z,t,head:oy+dy*t>z.y+D.h*.76}}}
  return best;
 },
 zombieDamage(z,amount,by,wid,head){
  if(z.boss){this.krHurt(amount,by,wid,head);return}
  if(this.dr){if(z.ty!==undefined&&z.pose!==undefined)this.drHurt(z,amount,by);return}
  if(this.role==='client'||!this.zombies.has(z.id)||z.st==='rise'&&z.stT<RISE*.6)return;
  if(z.kid&&by&&by.team===z.team)return;   // v77: no friendly fire on Jameson's kids
  if(z.dyn){if(z.st==='dorm')this.dynWake(z,true);if(z.ty==='wraith'&&wid>=0){const wd=WEAPONS[Math.floor(wid/10)];if(wd&&wd.dyn)amount*=1.6}}   // v59: hurting a statue wakes its squad; sea weapons hurt jellyfish more
  z.hp-=amount;z.hitT=.15;
  this.emit({k:'zh',i:z.id,d:Math.round(amount),h:head?1:0,by:by?by.id:-1,x:z.x,y:z.y+1.3,z:z.z});
  if(z.hp<=0)this.zombieKill(z,by,z.ty==='kami');
 },
 zombieHurtAt(x,zz,r,dmg,by,wid){
  if(this.kr&&dmg>0&&this.role!=='client')this.krBlast(x,zz,r,dmg,by,wid);
  if(this.dr){if(this.role!=='client')for(const m of this.dr.mon)if(Math.hypot(m.x-x,m.z-zz)<r+.8)this.drHurt(m,dmg,by);return}
  if(!this.zombies||dmg<=0||this.role==='client')return;
  for(const z of [...this.zombies.values()]){const d=Math.hypot(z.x-x,z.z-zz);if(d>r+.6)continue;this.zombieDamage(z,dmg*(1-Math.min(.6,d/r*.6)),by,wid,false)}
 },
 zombieKill(z,by,boom){
  if(!this.zombies.has(z.id))return;
  this.emit({k:'zd',i:z.id,b:boom?1:0,by:by?by.id:-1,x:z.x,y:z.y,z:z.z,cr:z.noDrop?1:0});
  if(z.kid){if(!z.expired&&this.role!=='client')this.kidDeath(z,by)}   // kids leave no loot; each has its own last act
  else if(boom){
   this.emit({k:'ex',x:z.x,y:z.y+1,z:z.z,r:6,c:'#9bff6a'});
   const fake={id:-100-z.id,team:-9999-z.id};
   for(const e of this.list){if(!e.alive||e.drop==='bus')continue;const dx=e.pos.x-z.x,dz=e.pos.z-z.z,d=Math.hypot(dx,dz);if(d>6.5)continue;
    this.damage(e,BLAST_DMG*(1-d/8),null,BLAST_WID,false,[e.pos.x,e.pos.y+1,e.pos.z]);this.infect(e,fake,3,BLAST_WID);
    this.emit({k:'st',i:e.id,s:'kb',vx:dx/(d||1)*9,vy:8,vz:dz/(d||1)*9},e.id)}
   this.addZone(z.x,z.y+.8,z.z,5,4.2,null,.6,BLAST_WID);
  }else if(z.ty==='hive'){
   // the hive bursts: one fungal weapon and some healing, and a short cloud of spores where it stood
   const fw=WEAPONS.map((w,i)=>(w.fungal||w.fgm)?i:-1).filter(i=>i>0);
   if(fw.length){const w=fw[Math.floor(Math.random()*fw.length)];this.spawnLoot({k:'w',w,r:4,mag:WEAPONS[w].mag},z.x+2.6,z.z,z.y+.3)}
   for(const id of ['medkit','bigshield'])this.spawnLoot({k:'i',id,n:1},z.x+(Math.random()-.5)*5,z.z+(Math.random()-.5)*5,z.y+.3);
   this.addZone(z.x,z.y+.8,z.z,4,2.5,null,.6,BLAST_WID);
  }else if(z.ty==='titan'){
   // the Titan's reward: three fungal weapons, healing and shields
   const fw=WEAPONS.map((w,i)=>(w.fungal||w.fgm)?i:-1).filter(i=>i>0);
   for(let i=0;i<3;i++){const a=i*2.1,w=fw[Math.floor(Math.random()*fw.length)];this.spawnLoot({k:'w',w,r:4,mag:WEAPONS[w].mag},z.x+Math.cos(a)*3,z.z+Math.sin(a)*3,z.y+.3)}
   for(const id of ['medkit','bigshield','chug'])this.spawnLoot({k:'i',id,n:2},z.x+(Math.random()-.5)*5,z.z+(Math.random()-.5)*5,z.y+.3);
  }else if(ZT[z.ty].dyn){this.dynDrops(z,by);
  }else if(by&&Math.random()<.35)this.spawnLoot({k:'i',id:'bandage',n:1},z.x,z.z,z.y+.2);
 },
 // ---- everyone: events and snapshots
 onZombieEvent(ev){
  if(ev.k==='kfx'){this.kidFx(ev);return}
  const z=this.zombies.get(ev.i);const fx=this.fx;
  if(z&&z.kid&&ev.k!=='zsp'&&this.kidEvent(ev,z))return;
  switch(ev.k){
   case'zsp':this.zombieAdd(ev);break;
   case'zb':if(z&&z.dyn){z.biteAnim=this.t;break}if(z){z.biteAnim=this.t;this.audio.play('bite',new THREE.Vector3(z.x,z.y+1,z.z),.8)}break;
   case'zbh':{const t=this.ents.get(ev.t);if(z)z.hitAt=this.t;
     if(t&&ev.dy){const c=ev.dy===2?'#7ff0ff':ev.dy===3?'#2fe08a':'#c0714f';fx.burst(t.pos.x,t.pos.y+1.2,t.pos.z,28,6,'#ff4a4a',.5,8);fx.burst(t.pos.x,t.pos.y+1.2,t.pos.z,22,5,c,.7,2);fx.ring(new THREE.Vector3(t.pos.x,t.pos.y+1.2,t.pos.z),1.4,c,.3);this.audio.play('hit',t.pos,1.1);
      if(ev.t===this.myId){this.view.shake=Math.min(1.2,this.view.shake+(ev.dy===3?.9:.5));this.hud.flashDamage(z?new THREE.Vector3(z.x,z.y,z.z):null,this)}break}
     if(t){fx.burst(t.pos.x,t.pos.y+1.2,t.pos.z,30,6,'#ff4a4a',.5,8);fx.burst(t.pos.x,t.pos.y+1.2,t.pos.z,24,5,'#9bff6a',.7,2);
     fx.ring(new THREE.Vector3(t.pos.x,t.pos.y+1.2,t.pos.z),1.4,'#9bff6a',.3);this.audio.play('bite',t.pos,1.1);
     if(ev.t===this.myId){this.view.shake=Math.min(1.2,this.view.shake+.55);this.hud.flashDamage(z?new THREE.Vector3(z.x,z.y,z.z):null,this)}}break}
   case'za':if(z)z.actAnim=this.t;if(z&&ev.a==='cast')this.audio.play('zgroan',new THREE.Vector3(z.x,z.y,z.z),1.2);if(z&&ev.a==='charge')this.audio.play('zgroan',new THREE.Vector3(z.x,z.y,z.z),1.1);if(z&&ev.a==='fuse')this.audio.play('zfuse',new THREE.Vector3(z.x,z.y,z.z),1);break;
   case'zfx':if(ev.w==='fire'||(z&&z.dyn)){this.dynFx(z,ev);break}if(z){const p=new THREE.Vector3(z.x,z.y+.2,z.z);
     if(ev.w==='stomp'){fx.ring(p,9,'#9bff6a',.6);fx.ring(p,5,'#ffd060',.4);fx.burst(z.x,z.y+.5,z.z,60,12,'#6a5a4a',.9,10);this.audio.play('titan',p,1.4);const dd=Math.hypot(z.x-this.camera.position.x,z.z-this.camera.position.z);this.view.shake=Math.min(1.6,this.view.shake+Math.max(0,1.4-dd/40))}
     else{z.pulseT=this.t;fx.ring(p,6,'#c58bff',.8);for(let i=0;i<20;i++)fx.puff(z.x+(Math.random()-.5)*8,z.y+.4,z.z+(Math.random()-.5)*8,0,3+Math.random()*3,0,i%2?'#c58bff':'#9bff6a',1.5,1,1.2,.5,-.3,.6);this.audio.play('zgroan',p,1.3)}}break;
   case'zs+':this.addSpit(ev);break;
   case'zh':{if(z&&z.dyn){this.dynHurtFx(z,ev);break}if(z)z.hitT=.15;fx.burst(ev.x,ev.y,ev.z,ev.h?16:9,5,ev.h?'#ffd23d':'#9bff6a',.4,8);fx.burst(ev.x,ev.y,ev.z,5,4,'#ffffff',.2,6);
    if(ev.by===this.myId){this.me.dmgDealt=(this.me.dmgDealt||0)+(ev.d||0);this.hud.hitmarker(false,!!ev.h,false);this.audio.play(ev.h?'head':'hit')}break}
   case'zd':{
    if(z&&z.dyn){this.dynDeathFx(z,ev);break}
    const p=new THREE.Vector3(ev.x,ev.y+1,ev.z);
    fx.burst(p.x,p.y,p.z,50,9,'#9bff6a',.9,6);fx.burst(p.x,p.y,p.z,30,6,'#c58bff',1,4);fx.ring(new THREE.Vector3(ev.x,ev.y+.1,ev.z),ev.b?6:3,ev.b?'#ffd060':'#9bff6a',.5);
    for(let i=0;i<6;i++)fx.puff(ev.x+(Math.random()-.5),ev.y+.8,ev.z+(Math.random()-.5),(Math.random()-.5)*3,1+Math.random()*2,(Math.random()-.5)*3,i%2?'#c58bff':'#9bff6a',1.3,1.4,1.2,.5,-.3,.6);
    this.audio.play('hurt',p,1);
    if(z&&z.ty==='titan'){this.titanState=2;this.hud.announce('THE MYCELIUM TITAN HAS FALLEN','#9bff6a');this.audio.play('win');fx.ring(new THREE.Vector3(ev.x,ev.y+.2,ev.z),14,'#ffd060',1);fx.burst(ev.x,ev.y+3,ev.z,150,16,'#9bff6a',1.4,5)}
    if(z){this.dynamic.remove(z.P.root);this.zombies.delete(z.id)}
    if(z&&z.ty==='hive'){fx.ring(new THREE.Vector3(ev.x,ev.y+.2,ev.z),10,'#ffb02a',.8);fx.burst(ev.x,ev.y+2,ev.z,110,12,'#ffb02a',1.2,5);this.view.shake=Math.min(1.2,this.view.shake+.6)}
    if(ev.by===this.myId){this.hud.hitmarker(true,false);this.audio.play('kill');this.hud.toast(z&&z.ty==='hive'?'Hive destroyed':'Zombie down','#9bff6a')}
    if(this.zProxy&&this.zProxy.zid===ev.i){this.zProxy=null;this.zSpec=false;this.revealElim();const t=document.getElementById('zTag'),v=document.getElementById('zVig');if(t)t.style.display='none';if(v)v.style.display='none'}
    break}
  }
 },
 updateBossBar(){
  let tz=null;for(const z of this.zombies.values())if(z.ty==='titan'||z.ty==='dragon'){tz=z;break}
  let b=document.getElementById('bossBar');
  if(!tz){if(b)b.style.display='none';return}
  if(!b){b=document.createElement('div');b.id='bossBar';
   b.style.cssText='position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:13;width:min(520px,70vw);pointer-events:none;text-align:center;font:800 13px Arial,sans-serif;letter-spacing:2px;color:#ffd0f4;text-shadow:0 2px 4px #000';
   b.innerHTML='<div>MYCELIUM TITAN</div><div style="margin-top:4px;height:14px;background:rgba(0,0,0,.65);border:2px solid #ff5ad8;border-radius:8px;overflow:hidden"><div id="bossFill" style="height:100%;width:100%;background:linear-gradient(90deg,#ff5ad8,#9bff6a);transition:width .2s"></div></div>';document.body.appendChild(b)}
  const dr=tz.ty==='dragon';b.style.display='block';document.getElementById('bossFill').style.width=Math.max(0,tz.hp/tz.maxHp*100)+'%';
  const nm=b.firstChild;if(nm&&nm.dataset.ty!==tz.ty){nm.dataset.ty=tz.ty;nm.textContent=dr?'JADE DRAGON':'MYCELIUM TITAN';nm.style.color=dr?'#d8ffe8':'#ffd0f4';const bar=b.children[1];if(bar){bar.style.borderColor=dr?'#2fe08a':'#ff5ad8';bar.firstChild.style.background=dr?'linear-gradient(90deg,#2fe08a,#ffd23d)':'linear-gradient(90deg,#ff5ad8,#9bff6a)'}}
 },
 revealElim(){this.zWait=false;this.hud.elimShown=false;if(this.hud.pendingElim)this.hud.pendingElim.at=performance.now()-2000},
 applyZombieSnap(m){
  for(const a of m.z){const z=this.zombies.get(a[0]);if(!z)continue;
   z.tx=a[1];z.ty_=a[2];z.tz=a[3];z.yawT=a[4];z.hp=a[5];const st=ST[a[6]];if(st!==z.st){z.st=st;z.stT=0}}
 },
 // ---- everyone, every frame: motion and the custom animations
 updateZombieVis(dt){
  if(!this.zombies)return;
  this.kidHud(dt);
  const cam=this.camera.position,host=this.role!=='client',time=this.t;
  if(this.zWait&&!this.zProxy&&this.t-(this.deathT||0)>7)this.revealElim();
  this.updateBossBar();
  for(const z of this.zombies.values()){
   const P=z.P,k=1-Math.exp(-12*dt);
   if(!host){ // clients follow the host's snapshots
    if(z.tx!==undefined){z.x=lerp(z.x,z.tx,k);z.z=lerp(z.z,z.tz,k);z.y=lerp(z.y,z.ty_,k);let dy=z.yawT-z.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));z.yaw+=dy*k}
    z.stT+=dt;
   }
   const sp=Math.hypot(z.x-z.px,z.z-z.pz)/Math.max(dt,1e-3);z.spd=lerp(z.spd,sp,.2);z.px=z.x;z.pz=z.z;
   z.ph+=dt*(1.5+z.spd*1.35);
   const ph=z.ph,run=clamp(z.spd/5,0,1.4),sw=Math.sin(ph),cw=Math.cos(ph);
   P.root.position.set(z.x,z.y,z.z);P.root.rotation.y=z.yaw;
   if(z.kid){this.kidVis(z,dt);continue}
   if(z.dyn){this.dynVis(z,dt);continue}
   if(z.ty==='hive'){ // the hive: it breathes, bulges when it sends something out, flashes when hit, and drips spores
    const bump=z.pulseT&&time-z.pulseT<.9?Math.sin((time-z.pulseT)/.9*Math.PI)*.18:0,pl=1+Math.sin(time*1.6+z.seed*6)*.04+bump;
    P.mound.scale.set(4.6*pl,2.6*(1+(pl-1)*1.5),4.6*pl);P.core.scale.setScalar(1+Math.sin(time*3)*.12+bump*2);
    P.shrooms.forEach((s,i)=>s.scale.setScalar(1+Math.sin(time*2+i)*.05));
    if(z.hitT>0)z.hitT-=dt;P.skin.emissiveIntensity=z.hitT>0?1.2:.35+bump*2;
    const hd=Math.hypot(z.x-cam.x,z.z-cam.z);P.root.visible=hd<260;
    P.bar.visible=z.hp<z.maxHp;if(P.bar.visible){P.bar.rotation.y=Math.atan2(cam.x-z.x,cam.z-z.z)-z.yaw;P.fill.scale.x=Math.max(.001,z.hp/z.maxHp);P.fill.position.x=-(1-z.hp/z.maxHp)*.5}
    if(hd<90&&Math.random()<dt*7)this.fx.puff(z.x+(Math.random()-.5)*3,z.y+2.2,z.z+(Math.random()-.5)*3,(Math.random()-.5)*.6,1+Math.random(),(Math.random()-.5)*.6,Math.random()<.5?'#b6ff6a':'#c58bff',.7,.5,1.2,.5,0,.6);
    continue}
   let by=0,lean=0,hx=0,al=0,ar=0,jaw=.1,sx=1,roll=0,headTilt=0,sunk=0;
   if(z.st==='rise'){
    // conversion: shake in the ground, then claw out arms first, then stand up
    const u=z.stT/RISE;sunk=-(1-clamp((u-.25)/.6,0,1))*2.2;
    lean=lerp(1.3,.0,clamp((u-.4)/.55,0,1));al=-2.6+Math.sin(z.stT*14)*.5*(1-u);ar=-2.4+Math.cos(z.stT*13)*.5*(1-u);
    roll=Math.sin(z.stT*38)*.07*(1-u);jaw=.5+Math.sin(z.stT*9)*.3;headTilt=Math.sin(z.stT*7)*.4*(1-u);
    z.fxT-=dt;if(z.fxT<=0&&Math.hypot(z.x-cam.x,z.z-cam.z)<90){z.fxT=.07;
     this.fx.puff(z.x+(Math.random()-.5)*1.4,z.y+.2,z.z+(Math.random()-.5)*1.4,(Math.random()-.5)*2,1.5+Math.random()*2,(Math.random()-.5)*2,Math.random()<.5?'#6a4a2a':'#9bff6a',.9,1,.8,.5,-.5,.6)}
    P.shrooms.forEach((s,i)=>{const g=clamp((u-.15-i*.05)*2,0,1);s.scale.setScalar(Math.max(.001,g))});
   }else{
    P.shrooms.forEach((s,i)=>{const g=s.scale.x<1?Math.min(1,s.scale.x+dt*2):1;s.scale.setScalar(g*(1+Math.sin(time*2+i)*.05))});
    if(z.ty!=='ranged'&&z.ty!=='mother'){
     // lurching run: arms out and flailing, body tilting into every step, a limp on the right leg
     lean=.18+run*.28;al=-1.25+sw*.5*run-.2;ar=-1.35-sw*.5*run;by=Math.abs(sw)*.07*run;roll=Math.sin(ph*.5)*.1*Math.min(1,run+.3);headTilt=Math.sin(ph*.9+1)*.25;
     if(z.spd<.5){al=-.9+Math.sin(time*1.7+z.seed*9)*.15;ar=-.7+Math.sin(time*1.3+z.seed*7)*.15;lean=.1;roll=Math.sin(time*.9+z.seed*5)*.1}
    }else{ // ranged: hunched, arms hanging, swaying
     lean=.35+run*.1;al=-.3+sw*.3;ar=-.4-sw*.3;roll=Math.sin(ph*.5)*.08;headTilt=.3+Math.sin(time*2+z.seed*9)*.1;by=Math.abs(sw)*.04;
    }
    if(z.st==='bite'){ // wind up, lunge, snap
     const u=z.stT/.7;const lung=u<.3?u/.3:Math.max(0,1-(u-.3)/.5);lean=.2+lung*.9;hx=-lung*.25;al=-1.5-lung*1.0;ar=-1.5-lung*1.0;jaw=u<.43?.1+Math.min(1,u/.3)*.95:Math.max(.05,.95-(u-.43)*8);headTilt=-lung*.5;
     if(z.hitAt&&time-z.hitAt<.25&&Math.random()<.5)this.fx.burst(z.x-Math.sin(z.yaw)*1.3,z.y+1.3,z.z-Math.cos(z.yaw)*1.3,2,3,'#c0392b',.3,6);
    }else if(z.st==='spit'){
     const u=z.stT/.9;lean=u<.5?.35-u*1.4:-.35+((u-.5)*3.2);al=-.5-Math.sin(u*3)*.8;ar=al;jaw=u<.5?.9*u*2:.2;
     if(P.sac)P.sac.scale.set(.8+Math.sin(u*Math.PI)*.4,.8+Math.sin(u*Math.PI)*.4,.7+Math.sin(u*Math.PI)*.3);
    }else if(z.st==='fuse'){
     const u=clamp(z.stT/.95,0,1);sx=1+u*.7+Math.sin(z.stT*(20+u*40))*.05;roll=Math.sin(z.stT*45)*.06*u;
     const fl=Math.sin(z.stT*(14+u*50))>0;P.skin.emissive.set(fl?'#ffd060':'#ff3a1a');P.skin.emissiveIntensity=.4+u*.9;al=-2.4;ar=-2.4;jaw=.9;
    }else if(z.st==='charge'){ // head down, arms back, a running slam
     lean=1.0;al=.7;ar=.7;by=Math.abs(sw)*.1;jaw=.8;headTilt=-.3;
     if(Math.random()<dt*30)this.fx.puff(z.x,z.y+.2,z.z,(Math.random()-.5)*2,1,(Math.random()-.5)*2,'#6a5a4a',1.1,1.4,.6,.5,0,.5);
    }else if(z.st==='cast'){ // arms up, shaking, spores pouring out
     const u=clamp(z.stT/1.2,0,1);al=-2.9+Math.sin(z.stT*18)*.2;ar=-2.9-Math.sin(z.stT*18)*.2;lean=-.25;jaw=.9;roll=Math.sin(z.stT*30)*.04;by=Math.sin(u*Math.PI)*.25;
     if(Math.random()<dt*25)this.fx.puff(z.x+(Math.random()-.5)*2,z.y+2.4*P.root.scale.x,z.z+(Math.random()-.5)*2,(Math.random()-.5)*3,-1,(Math.random()-.5)*3,Math.random()<.5?'#c58bff':'#9bff6a',1,.5,1,.55,0,.4);
    }else if(z.st==='stomp'){ // rear up, then slam
     const u=clamp(z.stT/1.6,0,1);const up=u<.55?u/.55:Math.max(0,1-(u-.55)/.12);al=-.5-up*2.7;ar=al;lean=-up*.5+(u>.55?.9*Math.max(0,1-(u-.55)*4):0);by=up*.5;jaw=.9;
    }else if(z.st==='volley'){
     const u=clamp(z.stT/1.3,0,1);lean=u<.5?-.5*u*2:-.5+(u-.5)*2.2;al=-1.4;ar=-1.4;jaw=u<.55?.4+u*1.2:.1;
    }else if(P.skin.emissiveIntensity>.2){P.skin.emissive.set(P.skin.color);P.skin.emissiveIntensity=.12}
   }
   if(z.ty==='crawler'&&(z.st==='walk'||z.st==='bite')){lean=z.st==='bite'?1.55:1.25;al=-2.2+sw*.8*run;ar=-2.2-sw*.8*run;by=-.3+Math.abs(sw)*.05;headTilt=-.5}
   if(P.core)P.core.scale.setScalar(.55+Math.sin(time*3)*.08);
   if(z.ty==='titan'&&z.st==='walk'&&z.spd>.8&&Math.sin(ph)*Math.sin(ph-dt*(1.5+z.spd*1.35))<0){const dd=Math.hypot(z.x-cam.x,z.z-cam.z);if(dd<80)this.view.shake=Math.min(1,this.view.shake+.25*(1-dd/80));this.fx.puff(z.x,z.y+.3,z.z,(Math.random()-.5)*3,1,(Math.random()-.5)*3,'#7a6a52',2.2,2.5,1,.5,0,.5)}
   // hit flash
   if(z.hitT>0){z.hitT-=dt;P.root.scale.setScalar(P.root.scale.x*(1+.0))}
   P.body.position.y=.85+by+sunk;P.tor.rotation.x=-lean;P.body.rotation.z=roll;P.body.position.x=hx*0;
   P.legL.rotation.x=sw*.9*run*(z.st==='walk'?1:.2);P.legR.rotation.x=-sw*.55*run*(z.st==='walk'?1:.2);P.legR.position.y=.85+sunk;P.legL.position.y=.85+sunk;
   P.armL.rotation.x=al;P.armR.rotation.x=ar;P.armL.rotation.z=-.15;P.armR.rotation.z=.15;
   P.head.rotation.x=-headTilt*.5+lean*.4;P.head.rotation.z=headTilt*.5;P.jaw.rotation.x=jaw;
   P.torso.scale.x=(z.ty==='kami'?1.0:.72)*sx;if(P.belly)P.belly.scale.set(1.15*sx,1.0*sx,1.0*sx);
   if(z.st!=='rise'){P.root.position.y=z.y}else P.root.position.y=z.y;
   P.root.visible=Math.hypot(z.x-cam.x,z.z-cam.z)<220;
   // health bar faces the camera
   P.bar.visible=z.hp<z.maxHp&&z.st!=='rise';if(P.bar.visible){P.bar.rotation.y=Math.atan2(cam.x-z.x,cam.z-z.z)-z.yaw;P.fill.scale.x=Math.max(.001,z.hp/z.maxHp);P.fill.position.x=-(1-z.hp/z.maxHp)*.5}
   // dripping spores and footfalls
   if(z.st!=='rise'&&Math.hypot(z.x-cam.x,z.z-cam.z)<70){
    if(Math.random()<dt*3)this.fx.puff(z.x+(Math.random()-.5)*.6,z.y+1.5+Math.random()*.6,z.z+(Math.random()-.5)*.6,(Math.random()-.5)*.4,.4,(Math.random()-.5)*.4,Math.random()<.5?'#b6ff6a':'#c58bff',.5,.3,.9,.45,0,.5);
    if(z.spd>2&&Math.sin(ph)*Math.sin(ph-dt*(1.5+z.spd*1.35))<0)this.fx.puff(z.x,z.y+.1,z.z,(Math.random()-.5),.5,(Math.random()-.5),'#6a5a4a',.6,.8,.5,.4,0,.5);
   }
   if(this.zProxy&&this.zProxy.zid===z.id){this.zProxy.rpos.set(z.x,z.y,z.z);this.zProxy.pos.copy(this.zProxy.rpos);this.zProxy.yaw=z.yaw}
  }
 }
};
