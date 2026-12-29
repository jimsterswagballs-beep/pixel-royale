// v94: first-person weapon animation. Every weapon has its own way to come up, fire, reload and be fiddled with. No arms or hands are drawn: the weapon
// floats and its parts and ammo move by themselves. updateViewmodel (movement.js) sets the base pose and calls gunPose(); melee swings stay in melee.js, on top of this.
// Looks only: timings are read from the real fire rate and reload time, nothing here changes them.
import * as THREE from 'three';
import {WEAPONS,ITEMS,clamp,lerp} from './data.js';

const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const bump=(a,b,x)=>x<=a||x>=b?0:Math.sin((x-a)/(b-a)*Math.PI);
const back=x=>{x=clamp(x,0,1);const c=2.2;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};   // overshoots, then settles

// eq: how it is drawn   fire: kick [back, up, twist, squish]   after: what the hands do between shots   rl: reload   idle: fidget   feed: what the off hand loads
const T={
 ar:{eq:'raise',fire:[1,.7,.25,.25],rl:'mag',idle:'tilt',feed:'mag'},
 smg:{eq:'spin',fire:[.6,.35,.5,.3],rl:'mag',idle:'tilt',feed:'mag'},
 sg:{eq:'cock',fire:[1.7,1.7,.3,.45],after:'pump',rl:'shells',idle:'pump',feed:'shell'},
 sn:{eq:'raise',fire:[1.9,1.3,.2,.25],after:'bolt',rl:'mag',idle:'look',feed:'mag'},
 pi:{eq:'twirl',fire:[.8,1.2,.15,.2],after:'slide',rl:'mag',idle:'twirl',feed:'mag'},
 ex:{eq:'heave',fire:[2.1,1.2,.3,.6],rl:'muzzle',idle:'look',feed:'rocket'},
 fun:{eq:'boing',fire:[.9,.7,.5,1],rl:'shake',idle:'boing',feed:'ball'},
 fg:{eq:'grow',fire:[.7,.5,.3,1.1],rl:'shake',idle:'breathe',feed:'ball'},
 melee:{eq:'swipe',fire:[0,0,0,0],idle:'flip'}};
// [type override fields] for each named weapon, so no two feel the same
const W={
 'Bulldog AR':{eq:'heave',fire:[1.4,1,.2,.35]},'Scoped Scout':{eq:'raise',fire:[1.5,.9,.1,.2],idle:'look'},
 'Compact SMG':{fire:[.65,.35,.5,.3]},'Buzzsaw SMG':{eq:'cock',fire:[.45,.2,1,.45],idle:'buzz'},'Silent SMG':{eq:'swipe',fire:[.3,.2,.1,.12]},
 'Tac Shotgun':{eq:'raise',fire:[1.1,1.1,.3,.35]},'Double Barrel':{eq:'break',after:null,rl:'break',fire:[2.3,2.3,.4,.5]},
 'DMR':{after:null,eq:'cock',fire:[1.3,.9,.15,.2]},'Hand Cannon':{eq:'twirl',rl:'drum',fire:[1.7,2.4,.3,.4],after:null},
 'Grenade Launcher':{eq:'break',rl:'break',feed:'ball'},'Sticky Bomb Launcher':{rl:'shake',feed:'goo'},'Homing Missile Launcher':{eq:'unfold'},
 'Banana Blaster':{rl:'peel',feed:'banana',fire:[.7,.8,.6,1.2]},'Rubber Chicken Cannon':{rl:'squeeze',eq:'dangle',fire:[1,.8,1.4,2],idle:'dangle'},'Confetti Cannon':{rl:'muzzle',feed:'confetti',fire:[1.3,1.4,.4,1.4]},
 'Bouncy Ball Gun':{feed:'ball',rl:'muzzle'},'Disco Laser':{eq:'spin',rl:'spinup',fire:[.12,.08,.15,.15],idle:'disco'},'Potato Cannon':{rl:'muzzle',feed:'potato',eq:'heave'},
 'Pirate Blunderbuss':{rl:'ram',eq:'heave',fire:[2.5,2.1,.6,.7],after:null,feed:'ball'},
 'Harpoon Gun':{rl:'draw',eq:'heave',fire:[1.5,1,.2,.4],after:null,feed:'arrow'},'Bubble Blaster':{rl:'shake',eq:'boing',fire:[.25,.15,.6,.4],feed:'bubble'},'Water Cannon':{rl:'shake',eq:'heave',fire:[.15,.1,.5,.25],feed:null},
 'Deck Cannon':{rl:'ram',eq:'heave',fire:[2.8,2,.5,.6],after:null,feed:'iron'},'Pufferfish Launcher':{rl:'squeeze',eq:'dangle',fire:[1,.8,1,1.6],idle:'breathe',feed:'puffer'},'Jellyfish Launcher':{rl:'lid',eq:'dangle',fire:[1,.7,.5,1.2],idle:'breathe',feed:'jelly'},
 'Torpedo Launcher':{rl:'ram',eq:'heave',fire:[1.8,1.2,.4,.6],after:null,feed:'torp'},'Whirlpool Launcher':{rl:'lid',eq:'spin',fire:[1.3,.9,.6,1],idle:'twirl',feed:'bubble'},'Conch Horn':{rl:'shake',eq:'raise',fire:[1,.6,.6,1.8],after:null,idle:'breathe',feed:'bubble'},'Electric Eel':{rl:'squeeze',eq:'dangle',fire:[.15,.1,.7,.5],idle:'dangle',feed:'shell'},'Treasure Blunderbuss':{rl:'ram',eq:'heave',fire:[2.4,1.8,.4,.5],after:null,feed:'coin'},'Swordfish Rapier':{eq:'dangle',idle:'dangle'},
 'Angry Seagull Launcher':{rl:'squeeze',eq:'boing',fire:[1.1,.8,1.4,1.4],idle:'dangle',feed:'gull'},'Coral Shotgun':{eq:'raise',fire:[1.4,1.3,.3,.4],feed:'shell'},
 'Tidal Bow':{rl:'draw',eq:'unfold',fire:[.7,.5,.2,.6],after:null,idle:'look',feed:'arrow'},'Squid Launcher':{rl:'squeeze',eq:'dangle',fire:[1.2,.9,1.2,1.8],idle:'breathe',feed:'jelly'},'Magnet Gun':{rl:'spinup',eq:'heave',fire:[.1,.06,.3,.15],idle:'buzz',feed:'mag'},'Lightning Rod':{rl:'shake',eq:'twirl',fire:[2,1.6,.4,.5],after:null,idle:'twirl',feed:'ball'},
 'Freeze Ray':{rl:'spinup',eq:'spin',fire:[.1,.06,.1,.12],idle:'look',feed:'bubble'},'Boomerang Shell':{rl:'muzzle',eq:'cock',fire:[1,.6,1,1],idle:'toss',feed:'ball'},'Bee Hive Launcher':{rl:'lid',eq:'dangle',fire:[1.2,1,.6,1.2],idle:'breathe',feed:'ball'},'Paddle':{eq:'spin',idle:'twirl'},'Kraken Staff':{rl:'shake',eq:'grow',fire:[1.4,1.2,.8,1],idle:'breathe',feed:'ball'},
 'Pickaxe':{eq:'flip',idle:'toss'},'Frying Pan':{eq:'flip',idle:'toss'},'Fish Slapper':{eq:'dangle',idle:'dangle'},'Trident':{eq:'spin',idle:'twirl'},'Cutlass':{eq:'draw',idle:'flip'},'Crab Claws':{eq:'clack',idle:'clack'},
 'Fishing Rod':{eq:'lasso',idle:'lasso'},'Anchor Hammer':{eq:'heave',idle:'gong'},'Starfall Katana':{eq:'draw',idle:'draw'},'Abysscaller':{eq:'grow',idle:'breathe'},'Rot Maul':{eq:'grow',idle:'breathe'}};
export const styleOf=wd=>({...(T[wd.melee?'melee':wd.t]||T.fun),...(W[wd.n]||{})});

const FEED={mag:['b','#2a2d36',.05,.17,.07],shell:['c','#d4342a',.045,.045,.1],rocket:['c','#e0452b',.1,.1,.28],ball:['s','#ff4a8a',.12,.12,.12],goo:['s','#8cff6a',.12,.1,.12],banana:['b','#ffe14a',.05,.05,.22],confetti:['s','#ff6bd6',.13,.13,.13],potato:['s','#b08a55',.12,.1,.15],
 torp:['c','#d8a020',.1,.1,.32],coin:['c','#ffd23d',.1,.1,.03],
 bubble:['s','#bff2ff',.12,.12,.12],iron:['s','#2a2d36',.14,.14,.14],puffer:['s','#f0b83a',.14,.13,.14],jelly:['s','#d0a0ff',.13,.1,.13],gull:['s','#ffffff',.12,.11,.16],
 arrow:['b','#d8b04a',.02,.02,.42],powder:['c','#5a4a3a',.07,.07,.12],firework:['c','#ffd23d',.07,.07,.26],dart:['b','#e8dcb0',.02,.02,.16],dumpling:['s','#f6f0e0',.13,.1,.13],sticks:['b','#c8322a',.06,.03,.4],chili:['c','#c8322a',.09,.09,.2],tile:['b','#f4efe0',.08,.1,.05],paper:['b','#ffb02a',.14,.14,.14],cookie:['s','#e8b04a',.15,.08,.12]};
const GEO={b:new THREE.BoxGeometry(1,1,1),c:new THREE.CylinderGeometry(.5,.5,1,10).rotateX(Math.PI/2),s:new THREE.SphereGeometry(.5,12,9)};
const MC={},mt=c=>MC[c]||(MC[c]=new THREE.MeshLambertMaterial({color:c}));

// called when the held thing changes: loading prop, shell casings, and the parts this weapon can move
export function gunSetup(G,g,model,cur){
 const wd=cur.k==='w'?WEAPONS[cur.w]:null,st=wd?styleOf(wd):null,A={g,model,wd,st,t:0,idle:0,fid:0,shot:9,z:0,zv:0,x:0,xv:0,r:0,rv:0,s:0,sv:0,spin:0,spinV:0,last:G.view.lastShot,parts:[],feed:null,sc:model.scale.x,px:model.position.clone()};
 model.traverse(o=>{if(o.isMesh)A.parts.push({o,n:o.name,p:o.position.clone(),r:o.rotation.clone(),s:o.scale.clone()})});
 const f=st&&FEED[st.feed];if(f){A.feed=new THREE.Mesh(GEO[f[0]],mt(f[1]));A.feed.scale.set(f[2]*.75,f[3]*.75,f[4]*.75);A.feed.visible=false;g.add(A.feed)}
 return A}

// spent casings: a small pool in the first-person scene
export function casing(G,big){
 const P=G.vmCase||(G.vmCase=[]);let c=P.find(x=>x.t<=0);if(!c){if(P.length>=10)c=P[0];else{c={m:new THREE.Mesh(GEO.c,new THREE.MeshLambertMaterial({color:'#d8a83a'})),t:0,v:new THREE.Vector3()};G.vmScene.add(c.m);P.push(c)}}
 const g=G.vmModel;if(!g)return;c.m.position.copy(g.position).add(new THREE.Vector3(.03,.03,-.08));c.m.material.color.set(big?'#d4342a':'#e0b040');c.m.scale.set(big?.022:.012,big?.022:.012,big?.05:.032);c.v.set(.75+Math.random()*.4,.9+Math.random()*.4,.15+Math.random()*.2);c.t=.6;c.m.visible=true}
export function casingsUpdate(G,dt){for(const c of G.vmCase||[]){if(c.t<=0)continue;c.t-=dt;if(c.t<=0){c.m.visible=false;continue}c.v.y-=5.5*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=dt*17;c.m.rotation.y+=dt*11}}

const spr=(A,p,v,k,c,dt)=>{const n=Math.max(1,Math.ceil(dt/.01)),h=dt/n;for(let i=0;i<n;i++){A[v]+=(-A[p]*k-A[v]*c)*h;A[p]+=A[v]*h}};

export function gunPose(G,A,dt,sp){
 const me=G.me,v=G.view,g=A.g,m=A.model,wd=A.wd,st=A.st||T.fun,ads=1-v.adsK*.82,cur=me.inv[me.cur];
 dt=Math.min(dt,.05);A.t+=dt;A.shot+=dt;
 let px=0,py=0,pz=0,rx=0,ry=0,rz=0,qx=1,qy=1,qz=1;           // added to the whole weapon
 let lx=0,ly=0,lz=0,lOn=0,feed=0,fx=0,fy=0,fz=0;            // the off hand: offset from its grip (0 = holding), and the prop it carries
 for(const p of A.parts){p.o.position.copy(p.p);p.o.rotation.copy(p.r);p.o.scale.copy(p.s);p.o.visible=true}
 const part=(n,f)=>{for(const p of A.parts)if(p.n===n)f(p.o,p)};
 // ---- a shot: push the springs
 if(v.lastShot!==A.last){A.last=v.lastShot;if(wd&&!wd.melee){const[b,u,tw,sq]=st.fire;A.shot=0;A.idle=0;A.zv+=b*.95;A.xv+=u*3.4;A.rv+=(Math.random()<.5?-1:1)*tw*4;A.sv-=sq*3.6;A.spinV+=22;
   if(['ar','smg','pi','sn'].includes(wd.t)&&!wd.dyn)casing(G,false);else if(wd.t==='sg'&&!wd.dyn&&st.rl!=='break'&&st.rl!=='ram')A.eject=st.after==='pump'?.2:.02}}
 if(A.eject>0){A.eject-=dt;if(A.eject<=0){A.eject=0;casing(G,true)}}
 spr(A,'z','zv',260,20,dt);spr(A,'x','xv',210,17,dt);spr(A,'r','rv',240,15,dt);spr(A,'s','sv',330,12,dt);
 pz+=A.z*ads;rx+=A.x*ads;rz+=A.r*ads*.6;{const q=clamp(A.s,-.35,.35);qz*=1+q;qx*=1-q*.6;qy*=1-q*.6}
 // ---- coming up
 const E=v.equipK;
 if(E<1){const k=back(E),u=1-k,e=1-E;switch(st.eq){
  case'spin':rz+=e*6.28;py-=u*.1;break;
  case'twirl':rx-=e*12.56;py-=u*.06;break;
  case'cock':rx+=u*.7;ly+=0;lz+=bump(.45,.95,E)*.12;part('pump',(o)=>{o.position.z+=bump(.45,.95,E)*.14});part('bolt',o=>{o.position.z+=bump(.45,.95,E)*.12});break;
  case'heave':py-=u*.28;rx+=u*1.1;rz-=u*.35;break;
  case'break':rx-=bump(0,1,E)*.8;part('barrel',o=>{o.rotation.x-=bump(.1,1,E)*.55;o.position.y-=bump(.1,1,E)*.12});break;
  case'boing':{const w=Math.exp(-4*E)*Math.cos(E*18);qy*=1-w*.6;qx*=1+w*.4;qz*=1+w*.3;py+=bump(0,1,E)*.08;break}
  case'grow':{const s=Math.max(.05,k);qx*=s;qy*=s;qz*=s;rz+=e*1.5;break}
  case'dangle':rz+=Math.sin(E*14)*e*1.1;rx+=e*.9;break;
  case'unfold':qx*=Math.max(.1,k);rx+=u*.6;break;
  case'swipe':px+=u*.35;ry-=u*1.3;rz+=u*.5;break;
  case'flip':rx-=e*6.28;py+=bump(0,1,E)*.16;break;
  case'draw':px-=u*.22;py+=u*.05;ry+=u*1.6;rz-=u*1.2;pz+=u*.1;break;
  case'clack':rz+=Math.sin(E*20)*e*.5;px+=Math.sin(E*20)*e*.04;break;
  case'lasso':rz-=e*9.4;py+=e*.12;break;
  default:rx+=u*.8;ry-=u*.35;py-=u*.06}}
 // ---- between shots
 const cd=wd&&wd.rps?1/wd.rps:.5;
 if(st.after&&!(me.reload>0)&&A.shot<Math.min(cd*.95,1.05)){const x=A.shot/Math.min(cd*.95,1.05);
  if(st.after==='pump'){const k=bump(.25,.85,x);part('pump',o=>{o.position.z+=k*.17});lz+=k*.095;rx+=k*.1*ads;rz-=k*.09*ads}
  else if(st.after==='bolt'){const up=ss(.15,.3,x)*(1-ss(.8,.95,x)),bk=ss(.3,.48,x)*(1-ss(.6,.8,x));part('bolt',o=>{o.rotation.z+=up*1.1;o.position.y+=up*.03;o.position.z+=bk*.16});rz+=up*.16*ads;px-=bk*.02;lOn=0;A.rh=[up*.05,up*.075,bk*.09-.02*up]}
  else if(st.after==='slide'){const k=Math.max(0,1-A.shot/.09);part('slide',o=>{o.position.z+=k*.13})}
  else if(st.after==='lever'){const k=bump(0,1,x);rx-=k*.18*ads;ly+=k*.05}
  else if(st.after==='clack'){const k=bump(0,.8,x);rz+=Math.sin(x*18)*k*.14*ads}}
 if(!(st.after==='bolt'&&A.shot<1.05))A.rh=null;
 if(wd&&wd.t==='ar'||wd&&wd.t==='smg'){const k=Math.max(0,1-A.shot/.07);part('bolt',o=>{o.position.z+=k*.1})}
 if(st.spin){A.spinV=Math.min(26,(me.spinK||0)*26);A.spin+=A.spinV*dt;rz+=Math.sin(A.spin*2)*.012*(me.spinK||0);for(const p of A.parts)if(Math.abs(p.p.z+.95)<.01&&p.s.y>.5){const a=Math.atan2(p.p.y+.02,p.p.x)+A.spin,r=.045;p.o.position.x=Math.cos(a)*r;p.o.position.y=Math.sin(a)*r-.02}}
 // ---- reloading: x runs 0..1 over the real reload time
 if(me.reload>0&&me.reloadDur){const x=clamp(1-me.reload/me.reloadDur,0,1),hold=ss(0,.12,x)*(1-ss(.88,1,x));A.idle=0;
  py+=.075*hold*ads;px-=.05*hold;   // up into view, so the hands can be seen working
  const n=wd&&wd.mag?Math.min(5,Math.max(2,Math.round(wd.mag/2))):3;
  switch(st.rl){
  case'mag':{rx+=.3*hold;rz-=.62*hold;ry+=.18*hold;const out=ss(.12,.3,x),inn=ss(.42,.6,x),away=out*(1-inn);
   part('mag',o=>{o.position.y-=away*.55;o.rotation.x+=away*.5;o.visible=!(x>.3&&x<.42)});if(!A.parts.some(p=>p.n==='mag')){feed=away;fy=-.16-away*.2}
   lOn=ss(.06,.16,x)*(1-ss(.62,.72,x));ly-=lOn*(.05+away*.26);lz+=lOn*.03;
   const slap=bump(.58,.68,x);py+=slap*.035;rx-=slap*.14;const rack=bump(.74,.9,x);part('bolt',o=>{o.position.z+=rack*.16});part('slide',o=>{o.position.z+=rack*.15});lz+=rack*.12;ly+=rack*.05;rx+=rack*.1;break}
  case'shells':{rx+=.34*hold;rz-=.85*hold;ry+=.2*hold;const y=clamp((x-.1)/.74,0,.999)*n,f=y%1,on=x>.1&&x<.84;if(on){feed=1;const k=ss(0,.6,f);fx=.02;fy=-.2+k*.16;fz=.02-k*.05;feed=f<.68?1:0;lOn=1;ly-=.13-k*.1;lz+=.09;const t=bump(.55,.85,f);py+=t*.018;rx-=t*.07}
   const rack=bump(.86,1,x);part('pump',o=>{o.position.z+=rack*.17});lz+=rack*.09;break}
  case'break':{const op=ss(.05,.2,x)*(1-ss(.8,.9,x));rx-=op*.3;rz-=op*.35;ry+=op*.25;py+=op*.05;part('barrel',o=>{o.rotation.x-=op*.6;o.position.y-=op*.15});const s2=ss(.3,.55,x);feed=x>.28&&x<.62?1:0;fy=.2-s2*.12;fz=.1-s2*.18;lOn=x>.24&&x<.72?1:0;ly+=lOn*(.12-s2*.06);lz+=lOn*.12;if(x>.2&&!A.brk){A.brk=1;casing(G,wd.t==='sg');casing(G,wd.t==='sg')}const snap=bump(.86,.98,x);py+=snap*.06;rx+=snap*.35;break}
  case'muzzle':{rx+=.62*hold;ry+=.5*hold;py-=.045*hold;pz-=.06*hold;const k=ss(.28,.66,x);feed=x>.2&&x<.7?1:0;fz=-1.3+k*.5;fy=.02;lOn=x>.16&&x<.76?1:0;lz-=lOn*(.36-k*.12);ly+=lOn*.05;const t=bump(.64,.78,x);qz*=1-t*.14;qx*=1+t*.09;qy*=1+t*.09;pz+=t*.03;break}
  case'ram':{rx+=.62*hold;ry+=.5*hold;py-=.045*hold;pz-=.06*hold;feed=x>.12&&x<.34?1:0;fz=-1.2+ss(.14,.32,x)*.3;const r=x>.36&&x<.84?Math.abs(Math.sin((x-.36)/.48*Math.PI*3)):0;lOn=x>.1&&x<.86?1:0;lz-=lOn*(.34-r*.14);ly+=lOn*.05;py-=r*.03;qz*=1-r*.05;break}
  case'drum':{rz-=.7*hold;rx+=.2*hold;const f=x<.45?ss(.1,.4,x):0;if(x>.12&&!A.brk){A.brk=1;for(let i=0;i<3;i++)casing(G,false)}lOn=x>.4&&x<.75?1:0;feed=lOn;fy=-.14+ss(.4,.7,x)*.1;ly-=.1*(1-ss(.4,.7,x))*lOn;rx-=f*.5*(1-ss(.4,.5,x));rx-=ss(.76,.97,x)*6.28;break}
  case'draw':{rx+=.3*hold;ry+=.4*hold;const k=ss(.12,.55,x),s=bump(.55,.66,x);lOn=x<.66?1:0;lz+=lOn*(-.1+k*.3);ly+=lOn*.06;qz*=1-k*.06*(1-ss(.66,.8,x));feed=x>.62&&x<.9?1:0;fy=.16-ss(.64,.82,x)*.12;fz=-.25;if(x>.62&&x<.92){lOn=1;ly+=.12-ss(.64,.82,x)*.08;lz-=.05}rz+=s*.12;break}
  case'peel':{rz+=.7*hold;rx+=.3*hold;feed=x<.5?1:0;const k=ss(.1,.5,x);fx=-k*.35;fy=.1+bump(0,.5,x)*.2;lOn=x<.6?1:0;lx-=k*.2;ly+=.1;const p=back(ss(.5,.8,x));if(x>.5){qx*=.4+.6*p;qy*=.4+.6*p}break}
  case'squeeze':{const k=Math.abs(Math.sin(x*Math.PI*4))*hold;qx*=1-k*.35;qy*=1-k*.35;qz*=1+k*.3;rz+=Math.sin(x*25)*.25*hold;lOn=hold;ly+=.03;break}
  case'spinup':rz+=ss(0,1,x)*18.84;py+=.03*hold;qx*=1+hold*.12;qy*=1+hold*.12;break;
  case'lid':{rx+=.25*hold;const k=ss(.1,.25,x)*(1-ss(.72,.86,x));let top=null;for(const p of A.parts)if(!top||p.p.y>top.p.y)top=p;for(const p of A.parts)if(p.p.y>top.p.y-.09){p.o.position.y+=k*.3;p.o.rotation.z+=k*.7;p.o.position.x+=k*.2}feed=x>.28&&x<.68?1:0;fy=.36-ss(.3,.64,x)*.3;fz=-.14;lOn=x>.1&&x<.86?1:0;ly+=.22-ss(.3,.64,x)*.08;const t=bump(.82,.95,x);qy*=1-t*.16;qx*=1+t*.1;break}
  case'drawer':{rz-=.35*hold;rx+=.2*hold;const k=ss(.12,.65,x);feed=x>.1&&x<.7?1:0;fx=-.24+k*.24;fy=.07;lOn=x>.08&&x<.74?1:0;lx-=(.2-k*.18)*lOn;ly+=.08*lOn;px+=bump(.62,.76,x)*.03;rz+=Math.sin(x*60)*.07*bump(.7,1,x);break}
  case'crank':{rx+=.2*hold;const a=x*Math.PI*8;lOn=hold;lx+=.16*hold;ly+=Math.sin(a)*.07*hold;lz+=Math.cos(a)*.07*hold;A.spin+=dt*9*hold;rz+=Math.sin(a)*.05*hold;for(const p of A.parts)if(p.s.x<.1&&p.s.y<.07&&Math.abs(p.p.x)<.01)p.o.position.y=Math.sin(a+p.p.z*9)*.1;break}
  default:{const k=Math.sin(x*42);rz+=.25*hold+k*.22*hold;py+=Math.abs(k)*.05*hold;qy*=1+k*.07*hold;lOn=hold*.5;feed=x>.05&&x<.2?1:0;fy=.2-ss(.05,.2,x)*.16}}
 }else A.brk=0;
 // ---- using an item: bring it up and drink, wrap or shake it
 if(me.use&&me.use.dur){const x=clamp(1-me.use.t/me.use.dur,0,1),it=ITEMS[me.use.id]||{},h=ss(0,.15,x)*(1-ss(.92,1,x));A.idle=0;
  if(it.kind==='shield'||it.kind==='chug'||it.kind==='buff'){px-=.14*h;py+=.1*h;rx+=(.5+.55*x)*h;pz+=.06*h;const gl=Math.abs(Math.sin(A.t*9))*h;qy*=1-gl*.09;qx*=1+gl*.06}
  else{px-=.15*h;py+=.05*h;rz+=Math.sin(A.t*8)*.4*h;ry+=Math.cos(A.t*8)*.25*h;lOn=1;lx+=Math.cos(A.t*8)*.07;ly+=.04+Math.sin(A.t*8)*.06}}
 // ---- standing around: a fidget every few seconds
 const calm=sp<.6&&v.adsK<.05&&!(me.reload>0)&&!me.use&&E>=1&&!v.mSwing&&!(v.mwS>.01)&&!v.mGuard;
 A.idle=calm?A.idle+dt:0;if(A.idle>6.5){A.idle=0;A.fid=.0001}if(!calm)A.fid=0;
 if(A.fid>0){A.fid+=dt/1.35;const x=A.fid;if(x>=1)A.fid=0;else{const h=bump(0,1,x);switch(st.idle){
  case'twirl':rx-=ss(.1,.8,x)*12.56;break;case'flip':rx-=ss(.15,.75,x)*6.28;py+=h*.16;break;case'toss':py+=h*.24;rx-=ss(.15,.8,x)*12.56;break;
  case'pump':part('pump',o=>{o.position.z+=bump(.4,.75,x)*.17});rz-=h*.3;lz+=bump(.4,.75,x)*.095;break;case'look':ry+=h*.75;rz+=h*.35;px-=h*.08;break;
  case'boing':{const w=Math.sin(x*22)*(1-x);qy*=1+w*.18;qx*=1-w*.12;break}case'breathe':{const s=1+h*.13;qx*=s;qy*=s;break}case'dangle':rz+=Math.sin(x*16)*.5*(1-x);break;
  case'disco':rz+=ss(0,1,x)*6.28;py+=h*.05;break;case'clack':rz+=Math.sin(x*34)*.22*h;px+=Math.sin(x*34)*.02*h;break;case'lasso':rz-=ss(0,1,x)*18.84;py+=h*.12;break;
  case'gong':rx+=bump(0,.5,x)*.4-bump(.5,.7,x)*.3;rz+=Math.sin(x*60)*.05*ss(.55,.6,x)*(1-x);break;case'draw':ry+=h*1.1;rz-=h*1;px-=h*.1;break;case'buzz':px+=Math.sin(x*140)*.006*h;rz+=h*.3;break;
  default:rz+=h*.45;ry+=h*.4;px-=h*.05}}}
 // ---- landing and strafing sway
 const side=clamp((me.vel.x*Math.cos(me.yaw)-me.vel.z*Math.sin(me.yaw))/9,-1,1);A.sd=(A.sd||0)+(side-(A.sd||0))*Math.min(1,dt*9);px-=A.sd*.012*ads;rz-=A.sd*.07*ads;
 A.vy=(A.vy||0)+(clamp(me.vel.y,-14,14)-(A.vy||0))*Math.min(1,dt*10);if(!me.drop){py-=A.vy*.0035*ads;rx+=A.vy*.006*ads}
 g.position.x+=px;g.position.y+=py;g.position.z+=pz;g.rotation.x+=rx;g.rotation.y+=ry;g.rotation.z+=rz;
 m.scale.set(A.sc*qx,A.sc*qy,A.sc*qz);
 if(A.feed){A.feed.visible=feed>.01;if(A.feed.visible){A.feed.position.set(fx*.55,fy*.55,(fz+(st.rl==='shells'||st.rl==='mag'?-.25:0))*.55)}}
}

// muzzle flash: a drawn star instead of a square
let FT=null;export function flashTex(){
 if(FT)return FT;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);
 const star=(n,R,r,col)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n,q=i%2?r:R*(i%4?.72:1);x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.closePath();x.fill()};
 const g=x.createRadialGradient(0,0,2,0,0,62);g.addColorStop(0,'rgba(255,190,80,.75)');g.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=g;x.fillRect(-64,-64,128,128);
 star(7,60,20,'#ff9a2a');star(7,46,17,'#ffd84a');star(7,30,12,'#fffbe0');FT=new THREE.CanvasTexture(c);FT.colorSpace=THREE.SRGBColorSpace;return FT}
