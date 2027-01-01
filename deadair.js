// v107 "Dead Air": a horror battle royale. Last one standing still wins, but the island is dark and something is hunting everybody.
//  The night    the light goes in the first minute. You have a torch. Everybody can see it
//  Dead Air     each time the circle moves, every television on the island switches on and one more monster joins the hunt. A card tells you what to do. One in four lies
//  Monsters     cannot be killed. Enough bullets stop them for a few seconds. They hate running generators
//  Generators   hold Interact: a pool of light for a minute and a chest, but the whole island hears it start
// v137: the Director. It counts how long it has been quiet around everybody and how hard they were pressed, and decides who may be rushed. See drDirect
// The host thinks for the monsters and sends their places with the snapshot (drSnap/drApply). Everything you see, hear and imagine is made on your own machine.
import * as THREE from 'three';
import * as W from './world.js';
import * as NAV from './botnav.js';
import {KILL_NAMES,mulberry32,clamp,lerp} from './data.js';
import {artKey,angDiff} from './shared.js';
import {WATER_LIGHT,WATER_SKY} from './water.js';
import {makeMonster,Tele,makeTV,KINDS,SURF} from './monsters.js';
import {dreadSound} from './deadsound.js';
import {bakeGroup} from './bake.js';
import {EMOTE_BY,emoteRig} from './emote.js';
import {ANN} from './deadnew.js';
import * as ART from './deadart.js';
export const DEAD='dead';
const R=Math.random,D=(a,b,c,d)=>Math.hypot(a-c,b-d),$=id=>document.getElementById(id),SR=THREE.SRGBColorSpace;
const HAR=0,HUM=1,BRO=2,NEI=3,CHI=4,WID=[-50,-51,-52,-53,-56,-57,-58,-59,-60,-65,-71];
KILL_NAMES[-71]='The Announcer';
const REACH=[2.7,2.5,3.0,2.2,1.9,2.0,2.5,2.0,0,2.1,2.2],HURT=[78,58,62,68,60,64,66,58,46,64,70],TALL=[4.8,1.7,3.4,2.0,2.7,1.1,1.6,2.0,1.4,2.9,2.35],RAD=[.7,.75,1.05,.45,.4,.7,.8,.45,.01,.45,1.2];
const REST=25,GAZE=12,STRIDE=2.2,TRN=56,TRS=.1;              // seconds without a new rush after a grab, seconds of staring that put Harold's lantern out, metres between two steps (the same as in movement.js), your path: samples kept, seconds between them
const ANSWER=['dab','floss','emote_spin','emote_joy','emote_shake'].filter(q=>EMOTE_BY[q]),TP={x:0,y:0,z:0,yaw:0};
const LAMP=15,GEN_ON=62,GEN_T=4.2,STOP=95;                 // light radius of a generator, how long it runs, seconds to start it, damage that stops a monster
export const TORCH_BIT=2097152;                          // in packFlags: the torch is OFF
const NAMES=['Long Harold','The Hummer','The Broadcast','The Neighbour','The Tall Child','The Crawler','The Caller','The Mirror','The Passenger','The Usher','The Announcer'];
// what the televisions say. t: true advice for that monster, l: a lie
const CARDS=[{t:['KEEP LOOKING AT HIM','HE MOVES WHEN YOU BLINK'],l:['DO NOT LOOK AT HIM','TURN YOUR BACK SLOWLY']},{t:['CHANGE YOUR PACE','IT KNOWS YOUR STEPS'],l:['MAKE NOISE TO SCARE IT','RUN FROM IT']},{t:['DO NOT WATCH THE SCREENS','LOOK AWAY FROM IT'],l:['PLEASE KEEP WATCHING','THE SCREENS ARE SAFE']},{t:['READ THEIR NAME TWICE','THAT IS NOT YOUR FRIEND'],l:['YOUR FRIENDS ARE WAITING','GO TO THEM']},{t:['TURN YOUR LIGHT AWAY','LET IT FACE THE WALL'],l:['SHINE A LIGHT ON IT','IT IS LOST. HELP IT']},{t:['LOOK UP','IT HATES YOUR LIGHT'],l:['THE CEILING IS EMPTY','THAT IS ONLY WATER']},{t:['IT CALLS TWICE','THE SECOND VOICE IS THE REAL ONE'],l:['SOMEBODY NEEDS HELP','GO TO THE VOICE']},{t:['KEEP MOVING','IT WALKS WHERE YOU WALKED'],l:['WALK UP TO IT','IT ONLY COPIES YOU']},{t:['GET OUT OF THE CAR','DO NOT LOOK BACK TWICE'],l:['CARS ARE SAFE','CHECK THE BACK SEAT']},{t:['TURN YOUR TORCH OFF','STAY OUT OF ITS LIGHT'],l:['FOLLOW THE USHER','HE WILL SHOW YOU TO YOUR SEAT']},{t:['HE DOES NOT HURRY','SHINE A LIGHT ON HIS PAPER'],l:['HE WILL NOT FIND YOU','HIDE AND WAIT']}];
const swapName=n=>{n=n||'Player';const M={a:'e',e:'a',o:'0',i:'l',l:'i',s:'z',r:'n',n:'r',t:'f',m:'nn'};for(let k=0;k<n.length;k++){const i=(k*7+3)%n.length,c=M[n[i].toLowerCase()];if(c)return n.slice(0,i)+c+n.slice(i+1)}return n+n[n.length-1]};
const tmp=new THREE.Vector3(),US={};                      // US: what the models are told every frame, always the same object

export const deadMethods={
 get dreadOn(){return this.gm===DEAD&&!!this.dr},
 // ------------------------------------------------------------------ start and end of a match
 drSetup(){
  this.drClear();if(this.gm!==DEAD)return;SURF.lo=(this.app.settings||{}).quality==='Low';const PF=this.app.profile;void PF;const r=mulberry32(this.seed+6660);
  const d=this.dr={mon:[],vis:new Map(),gens:[],tvs:[],noise:[],stage:-1,airT:0,airK:-1,k:0,fear:0,stat:0,nid:1,dawn:0,torch:true,safeT:0,light:0,hall:null,scareT:-9,stE:0,g:new THREE.Group(),next:22,an:null,anS:0,talk:0,us:{}};
  this.dynamic.add(d.g);d.tele=new Tele(ART);d.tele.name=this.app.profile.name||'';
  // generators and televisions stand in the towns, in the same places for everybody
  const spot=(P,a,b,rad)=>{for(let i=0;i<40;i++){const q=r()*6.283,l=a+r()*(b-a),x=P.x+Math.cos(q)*l,z=P.z+Math.sin(q)*l,h=W.H(x,z);if(h>1.6&&!W.blockedStatic(x,h+.15,z,rad,1.6,.3))return{x,y:W.groundStatic(x,z,h+.6,.3,.6),z}}return null};
  const pois=W.POIS.map(p=>[r(),p]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
  for(const p of pois.slice(0,9)){const s=spot(p,6,p.r*.8,1.1);if(s)d.gens.push(Object.assign(s,{id:d.gens.length,p:0,on:0,ry:r()*6.28}))}
  for(const p of pois){for(let k=0;k<(p.r>38?2:1);k++){const s=spot(p,4,p.r,.7);if(s)d.tvs.push(Object.assign(s,{ry:r()*6.28,k:r()*4|0}))}}
  for(const g of d.gens){const m=makeGen();m.position.set(g.x,g.y,g.z);m.rotation.y=g.ry;d.g.add(m);g.m=m}
  for(const t of d.tvs){const m=makeTV(d.tele,t.k,2);m.position.set(t.x,t.y,t.z);m.rotation.set((t.k-1.5)*.05,t.ry,(t.k%2-.5)*.12);m.userData.scr.visible=false;d.g.add(m);t.m=m}
  // the lights: your torch, and two that go wherever they are needed. They exist for the whole match, so no material is ever rebuilt while you play
  const q=(this.app.settings||{}).quality,tl=d.tl=new THREE.SpotLight('#ffedd2',0,60,.46,.62,.85);tl.castShadow=q==='High'||q==='Ultra';if(tl.castShadow){tl.shadow.mapSize.set(1024,1024);tl.shadow.camera.near=.4;tl.shadow.camera.far=46;tl.shadow.bias=-.002;tl.shadow.normalBias=.12;tl.shadow.radius=2}
  this.scene.add(tl,tl.target);d.pl=(q==='Low'?[0]:[0,1]).map(()=>{const l=new THREE.PointLight('#ffd9a0',0,34,1.3);this.scene.add(l);return l});
  // the dark behind a scare: a black sheet at the back of the picture, in front of the whole island
  {const m=d.bk=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshBasicMaterial({color:'#020203',transparent:true,opacity:0,fog:false}));m.position.z=-9.7;m.renderOrder=-99;m.visible=false;m.frustumCulled=false;this.vmScene.add(m)}
  d.sm=new Map();d.vmP=new THREE.PointLight('#ffe2b8',0,7,1.2);this.vmScene.add(d.vmP);d.vmL=this.vmScene.children.filter(o=>o.isLight&&o!==d.vmP).map(l=>[l,l.intensity]);
  // dusk already, and a sky that stays shut
  if(this.wxS){this.wxS={segs:[{k:'fog',t0:0,t1:1e9}],windA:this.wxS.windA,hour0:18.55,moon:.2};this.wxSegs=this.wxS.segs;this.twisters=[]}
  if(this.stormWallU){this.stormWallU.uA.value.set(.004,.005,.007);this.stormWallU.uB.value.set(.10,.012,.014)}
  document.body.classList.add('dread');this.drDom();d.snd=dreadSound(this.audio);this.dmSetup();this.mdSetup();this.dnOrder();this.moSetup();
  const a=this.audio;if(a.musicEl)try{a.musicEl.pause()}catch(e){}
 },
 drClear(){
  const d=this.dr;if(!d)return;if(d.scare)this.drScareEnd();this.moClear(d);for(const q of d.sm.values())q.m.root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});this.vmScene.remove(d.vmP,d.bk);d.bk.geometry.dispose();d.bk.material.dispose();document.body.classList.remove('scared');this.dkClear(d);this.mdClear(d);this.dmClear(d);this.dr=null;document.body.classList.remove('dread');
  for(const l of[d.tl,...d.pl]){this.scene.remove(l);if(l.target)this.scene.remove(l.target);if(l.shadow&&l.shadow.map)l.shadow.map.dispose();l.dispose&&l.dispose()}
  for(const[l,i]of d.vmL)l.intensity=i;if(this.vmModel)this.vmModel.visible=true;
  this.camera.far=1600;this.camera.updateProjectionMatrix();this.sky.scale.setScalar(1);
  for(const v of[...d.vis.values(),...[...d.sm.values()].map(q=>q.m)])if(v.kind==='announcer')freeMaps(v.root);ART.artClear();
  this.dynamic.remove(d.g);d.g.traverse(o=>{if(o.isMesh){o.geometry.dispose()}});for(const o of d.tele.ch){o.t.dispose();o.m.dispose()}
  if(d.snd)d.snd.stop();if(d.dom)d.dom.style.display='none';this.audio.resumeMusic();this.renderer.toneMappingExposure=1},
 drDom(){const d=this.dr;let b=$('dread');if(!b){b=document.createElement('div');b.id='dread';b.innerHTML='<canvas width="160" height="90"></canvas><div class="dv"></div><div class="dr"></div><div class="dc"><small></small><b></b><i></i><u></u></div><div class="dw"></div>';document.body.appendChild(b)}b.style.display='block';d.dom=b;d.cv=b.querySelector('canvas');d.cx=d.cv.getContext('2d');d.vg=b.querySelector('.dv');d.card=b.querySelector('.dc');d.whis=b.querySelector('.dw');d.rd=b.querySelector('.dr');d.wr=new Map();d.card.className='dc';d.sk=b.querySelector('.sk');if(!d.sk){d.sk=document.createElement('div');d.sk.className='sk';b.appendChild(d.sk);const c=document.createElement('style');c.textContent='#dread .sk{position:absolute;inset:0;background:#000;opacity:0}body.scared #hud,body.scared #toastG,body.scared #achPop,body.scared #touch,body.scared #dread .sq,body.scared #dread .in,body.scared #dread .il,body.scared #dread .db,body.scared #dread .dc{opacity:0!important}';document.head.appendChild(c)}d.sk.style.opacity=0},

 // ------------------------------------------------------------------ host: the monsters
 // where light keeps them away
 drLit(x,z,pad=0){for(const g of this.dr.gens)if(g.on>0&&D(g.x,g.z,x,z)<LAMP+pad)return g;return null},
 drNoise(x,z,l,id=-1){const d=this.dr;if(!d||this.role==='client')return;d.noise.push({x,z,l,t:this.t,id});if(d.noise.length>24)d.noise.shift()},
 drHear(ev){if(ev.k==='sh'){const wd=ev.o&&ev.w>=0;this.drNoise(ev.o[0],ev.o[2],wd?75:18,ev.i)}else if(ev.k==='ex')this.drNoise(ev.x,ev.z,90)},
 drPrey(){return this.list.filter(e=>e.alive&&!e.drop&&!(e.cloakT>0)&&!e.duel&&!(e.hid>=0))},
 // a place at distance a..b from x,z where somebody can stand and nobody is looking
 drHide(x,z,a,b,seen=true){for(let i=0;i<26;i++){const q=R()*6.283,l=a+R()*(b-a),X=x+Math.cos(q)*l,Z=z+Math.sin(q)*l,h=W.H(X,Z);if(h<.6||W.blocked(X,h+.2,Z,.8,2,.5)||this.drLit(X,Z,3))continue;if(seen&&this.drWatched({x:X,y:h,z:Z,ty:0},80))continue;return{x:X,y:h,z:Z}}return null},
 // is anybody looking at it (and can they really see it)?
 drWatched(m,far=70,cone=.62){for(const e of this.list){if(!e.alive||e.drop||e.knocked||e.hid>=0&&!e.peek)continue;const dx=m.x-e.pos.x,dz=m.z-e.pos.z,l=Math.hypot(dx,dz);if(l>(e.bot?16:far))continue;if(l<1.2)return e;if((-Math.sin(e.yaw)*dx-Math.cos(e.yaw)*dz)/l<cone)continue;const y=this.eyeOf(e);if(W.losClear(e.pos.x,y,e.pos.z,m.x,m.y+TALL[m.ty]*.8,m.z)||W.losClear(e.pos.x,y,e.pos.z,m.x,m.y+1,m.z))return e}return null},
 drSpawn(ty){const d=this.dr,L=this.drPrey();const f=L.length?this.drPick(L).pos:{x:this.storm.cx,z:this.storm.cz};let s=null;
  if(ty===BRO){const T=d.tvs.filter(t=>this.insideStorm(t.x,t.z)&&!this.drLit(t.x,t.z,2)).map(t=>[Math.abs(D(t.x,t.z,f.x,f.z)-45),t]).sort((a,b)=>a[0]-b[0])[0];if(T)s=T[1]}
  s=s||this.drHide(f.x,f.z,ty===HAR?55:45,90)||this.drHide(f.x,f.z,40,110,false);if(!s)return false;
  const m={id:d.nid++,ty,x:s.x,y:s.y,z:s.z,yaw:R()*6.28,st:0,t:0,pose:0,sp:0,hurt:0,stun:0,flee:0,cd:3,tgt:-1,think:0,n:'',key:''};
  if(ty===NEI){const o=L.length?L[R()*L.length|0]:this.list[0],near=this.teamMode?this.list.find(q=>q!==o&&q.team===o.team)||o:this.list[R()*this.list.length|0];m.n=swapName(near.name);m.key=artKey(near.char,near.cos);m.src=near.id;m.miss=R()*4|0}
  d.mon.push(m);if(d.again===ty){d.again=-1;this.emit({k:'drv',a:1,m:ty},this.me.id)}return true},
 // one step on the ground, sliding along walls
 drStep(m,tx,tz,sp,dt){
  const l=D(tx,tz,m.x,m.z);if(l<.05){m.sp=0;return false}const a=Math.atan2(tz-m.z,tx-m.x)+(m.side||0),s=Math.min(l,sp*dt),rad=m.ty===HAR?.4:.42,th=m.ty===BRO?1.7:1.3;
  for(const o of[0,.5,-.5,1,-1,1.6,-1.6]){const X=m.x+Math.cos(a+o)*s,Z=m.z+Math.sin(a+o)*s,g=W.groundAt(X,Z,m.y+.9,rad,1),y=Math.max(g,W.FLOOD.y-.4);if(W.blocked(X,y+.25,Z,rad,th,.6)||Math.abs(y-m.y)>1.4)continue;m.x=X;m.z=Z;m.y+=clamp(y-m.y,-12*dt,12*dt);m.yaw+=clamp(angDiff(m.yaw,Math.atan2(X-(X-Math.cos(a)),Math.sin(a))),-9*dt,9*dt);m.sp=sp;m.jam=o?Math.min(3,(m.jam||0)+dt):0;m.side=Math.abs(o)>=1?Math.sign(o)*.9:(m.side||0)*Math.exp(-2*dt);return true}
  m.sp=0;m.jam=(m.jam||0)+dt;m.side=(m.id%2?1:-1)*1.2;return false},
 drGrab(m,e){
  m.cd=m.ty===HAR?6:4;m.st=0;m.ru=-1;e.drT=this.t;e.qui=0;e.prs=1;const dx=e.pos.x-m.x,dz=e.pos.z-m.z,l=Math.hypot(dx,dz)||1;
  this.emit({k:'drj',i:e.id,m:m.ty,x:m.x,z:m.z,n:m.n});this.damage(e,HURT[m.ty]*(this.diff==='Easy'?.7:this.diff==='Hard'?1.2:1),null,WID[m.ty],false);
  if(e.alive)this.emit({k:'st',i:e.id,s:'kb',vx:dx/l*11,vy:4,vz:dz/l*11},e.id);
  if(m.ty===ANN){if(this.dr.an)this.dr.an.t=0}else if(m.ty>3){m.gone=7+R()*7}else if(m.ty===HAR||m.ty===NEI){m.gone=1.1}else m.flee=5},
 // ------------------------------------------------------------------ host: the Director
 // e.qui  seconds of peace around this player. Long ones make the next scare more likely
 // e.prs  0..1, how hard this player is pressed. It also goes up when something is only near
 // m.ru   the id of the player this monster is rushing at, or -1. Nobody rushes without asking drMay first
 drCap(){return this.storm.r<34||this.storm.phase>=4?2:1},
 drMay(m,e){if(!e||this.t-(e.drT===undefined?-99:e.drT)<REST)return false;let n=0;for(const o of this.dr.mon)if(o!==m&&o.ru===e.id)n++;return n<this.drCap()},
 // how likely it hunts this player for real, and does not only follow
 drWant(e){return clamp(.30+.5*Math.min(1,(e.qui||0)/70)-.35*(e.prs||0),.08,.85)},
 // who is next: rather somebody who has had peace for a while, rather a person than a bot
 drPick(L){let b=L[0],bs=-1;for(const e of L){const s=R()*Math.max(.15,1+Math.min(1.5,(e.qui||0)/40)-.7*(e.prs||0))*(e.bot?1:1.7);if(s>bs){bs=s;b=e}}return b},
 drTok(m){if(m.ty===ANN)return;if(m.ru===undefined||m.gone>0||m.stun>0||m.flee>0||(m.ty===HAR?m.ru!==m.tgt:m.st!==1&&!(m.hm>0)))m.ru=-1;if(m.ty===HUM)m.tgt=m.ru},
 drDirect(dt){const d=this.dr,t=this.t;
  // where everybody walked in the last five seconds: for the Mirror, and for the Neighbour who looks where you were
  if((d.trT=(d.trT||0)-dt)<0){d.trT=Math.max(0,d.trT+TRS);for(const e of this.list){if(!e.alive||e.drop)continue;const q=e.trl||(e.trl={b:new Float32Array(TRN*4),n:0}),i=q.n++%TRN*4,b=q.b;b[i]=e.pos.x;b[i+1]=e.pos.y;b[i+2]=e.pos.z;b[i+3]=e.yaw}}
  if((d.dcT=(d.dcT||0)-dt)>0)return;d.dcT=.5;const hum=this.list.some(e=>!e.bot&&e.alive&&!e.drop);let n=0,mq=0,mp=0;
  for(const e of this.list){if(!e.alive||e.drop)continue;let nb=1e9,ru=false;for(const m of d.mon){if(m.gone>0)continue;if(m.ru===e.id)ru=true;const q=D(m.x,m.z,e.pos.x,e.pos.z);if(q<nb)nb=q}
   e.prs=clamp((e.prs||0)+(ru?.25:nb<9?.06:nb<22?.03:-.03)*.5,0,1);e.qui=ru?0:nb<22?Math.max(0,(e.qui||0)-.5):Math.min(120,(e.qui||0)+.5);if(!hum||!e.bot){n++;mq+=e.qui;mp+=e.prs}
   // somebody dances: two people close by answer with another dance. What copies you is not a person
   if(e.emote&&e.emote.t0!==e.emS){e.emS=e.emote.t0;if(!e.bot){let k=0;for(const o of this.list)if(k<2&&o.bot&&o.alive&&o.ai&&!o.ai.drM&&!(o.ai.enemy&&o.ai.seen>0)&&D(o.pos.x,o.pos.z,e.pos.x,e.pos.z)<18&&W.losClear(o.pos.x,this.eyeOf(o),o.pos.z,e.pos.x,e.pos.y+1.2,e.pos.z)){o.ai.ans={id:e.emote.id,at:t+.6+R()*1.2};k++}}}
   const a=e.ai&&e.ai.ans;if(a&&t>a.at){e.ai.ans=null;if(!e.ai.drM&&this.joyFree(e)){const L=ANSWER.filter(q=>q!==a.id);this.joyStart(e,false,2.4+R()*1.6,L[R()*L.length|0])}}}
  // long quiet brings the next one sooner, a hard time brings it later
  if(n&&t<d.next)d.next+=.5*(mp/n>.5?.5:mq/n>35?-.5:0)},
 // where e was so many seconds ago. Always the same object: read it at once
 drTrail(e,ago){const q=e.trl;if(!q)return null;const k=Math.max(0,ago-(TRS-this.dr.trT))/TRS;if(q.n<k+2)return null;const f=q.n-1-k,i=Math.min(Math.floor(f),q.n-2),u=f-i,a=i%TRN*4,c=(i+1)%TRN*4,b=q.b;TP.x=lerp(b[a],b[c],u);TP.y=lerp(b[a+1],b[c+1],u);TP.z=lerp(b[a+2],b[c+2],u);TP.yaw=b[c+3];return TP},
 // ---- the Hummer and your footsteps
 drSteps(dt){const d=this.dr;let any=false;for(const m of d.mon)if(m.ty===HUM&&!(m.gone>0))any=true;if(!any)return;
  for(const e of this.list){if(!e.alive||e.drop||e.duel||e.crouch||e.sliding||e.swim||!e.grounded||e.hid>=0||e.car>=0||e.cloakT>0)continue;const v=Math.hypot(e.vel.x,e.vel.z);if(v<1.2)continue;e.sd=(e.sd||0)+v*dt;if(e.sd<STRIDE)continue;e.sd%=STRIDE;const l=v>6.4?32:11;for(const m of d.mon)if(m.ty===HUM&&!(m.gone>0)&&!(m.stun>0)&&!(m.flee>0)&&D(m.x,m.z,e.pos.x,e.pos.z)<l)this.huHear(m,e,clamp(STRIDE/v,.16,1))}},
 // one step. It learns four of them, hums them back, and then it comes. Another pace, or no steps at all, and it has lost you
 huHear(m,e,g){const t=this.t;if(this.drLit(e.pos.x,e.pos.z,-3))return;
  if(m.rid>=0){if(e.id!==m.rid)return;if(Math.abs(g-m.rg)>.25*m.rg){if((m.off=(m.off||0)+1)>1)this.huLose(m);return}m.off=0;m.rT=m.heard=t;m.gx=e.pos.x;m.gz=e.pos.z;if(e.hab&&e.hab.r>14&&D(m.x,m.z,m.gx,m.gz)>9){m.gx+=e.vel.x*1.2;m.gz+=e.vel.z*1.2}return}
  if(m.st===1||m.deaf>t&&m.dfI===e.id)return;const L=m.lg||(m.lg=[]);if(m.li!==e.id||t-m.lT>1.3||L.length&&Math.abs(L[L.length-1]-g)>.35*g)L.length=0;m.li=e.id;m.lT=t;L.push(g);if(L.length<4||!this.drMay(m,e))return;
  let s=0;for(const q of L)s+=q;m.rid=e.id;m.rg=s/L.length;m.rT=t;m.off=0;m.gx=e.pos.x;m.gz=e.pos.z;m.ru=e.id;m.hm=s+.45;this.emit({k:'drb',i:m.id,g:L.map(q=>Math.round(q*100)/100)});L.length=0},
 huLose(m){m.st=0;m.hm=0;m.ru=-1;m.dfI=m.rid;m.deaf=this.t+3.5;m.rid=-1;m.off=0;m.t=0;m.jam=0;m.rx=m.gx;m.rz=m.gz;this.emit({k:'drh',m:HUM,x:m.x,y:m.y,z:m.z,l:1})},
 // ---- somebody points at the Neighbour. From seven metres or more he folds up and goes
 drPing(id,x,y,z){const e=this.ents.get(id),d=this.dr;if(!d||this.role==='client'||!e||!e.alive||![x,y,z].every(Number.isFinite))return;const ey=this.eyeOf(e),cp=Math.cos(e.pitch||0),px=x-e.pos.x,py=y-ey,pz=z-e.pos.z,pl=Math.hypot(px,py,pz)||1;
  for(const m of d.mon){if(m.ty!==NEI||m.gone>0||m.stun>0||m.st===1||m.fo>0)continue;const dx=m.x-e.pos.x,dy=m.y+1-ey,dz=m.z-e.pos.z,l=Math.hypot(dx,dz);if(l<7||l>45)continue;const L=Math.hypot(l,dy),a=(-Math.sin(e.yaw)*cp*dx+Math.sin(e.pitch||0)*dy-Math.cos(e.yaw)*cp*dz)/L,b=(px*dx+py*dy+pz*dz)/(L*pl);
   if(Math.max(a,pl>L-2?b:-1)<Math.cos(Math.atan2(1.15,L))||!W.losClear(e.pos.x,ey,e.pos.z,m.x,m.y+1.2,m.z))continue;m.fo=.01;m.sp=0;m.ru=-1;this.emit({k:'drh',m:NEI,x:m.x,y:m.y,z:m.z,f:1})}},
 drHost(dt){
  const d=this.dr;if(!d||this.role==='client'||this.over||this.state==='bus'&&this.t<18)return;const t=this.t;
  this.drDirect(dt);this.anHost(dt);
  // a new monster with every move of the circle, a first one just after dark. Once the Announcer is here, his is the only programme
  if(t>d.next&&!d.anS){const n=d.mon.length,cap=this.aliveCount()>16?7:6;if(n<cap){const ty=d.order[n%d.order.length];if(this.drSpawn(ty)){d.stage=n;const c=CARDS[ty],lie=R()<.25,L=lie?c.l:c.t;this.emit(Object.assign({k:'dra',m:ty,a:L[0],b:L[1],l:lie?1:0},this.dmNames()));d.next=t+(n<3?26:34)}else d.next=t+3}else{d.next=t+70;const q=d.mon[R()*d.mon.length|0].ty,c=CARDS[q],lie=R()<.4,L=lie?c.l:c.t;this.emit(Object.assign({k:'dra',m:q,a:L[0],b:L[1],l:lie?1:0},this.dmNames()))}}
  // footsteps
  if((d.ft=(d.ft||0)-dt)<0){d.ft=.4;for(const e of this.drPrey()){if(e.car>=0)this.drNoise(e.pos.x,e.pos.z,42,e.id);else if(e.emote)this.drNoise(e.pos.x,e.pos.z,34,e.id)}}this.drSteps(dt);
  // generators
  for(const g of d.gens){if(g.on>0){g.on-=dt;if(g.on<=0){g.on=0;g.p=0;g.rest=t+25;this.emit({k:'drg',i:g.id,s:0})}continue}
   let n=0,who=null;for(const e of this.list)if(e.alive&&!e.knocked&&!e.drop&&e.holdI&&D(e.pos.x,e.pos.z,g.x,g.z)<2.9&&Math.abs(e.pos.y-g.y)<2.4){n++;who=e}
   if(n&&!(g.rest>t)){g.p+=dt*(1+.5*(n-1))/GEN_T;if((g.nt=(g.nt||0)-dt)<0){g.nt=.8;this.drNoise(g.x,g.z,24)}if(g.p>=1){g.p=1;g.on=GEN_ON;if(!d.fakd&&t>95&&R()<.45){d.fakd=1;g.on=15+R()*10}this.drNoise(g.x,g.z,120);this.emit({k:'drg',i:g.id,s:1,by:who.id});const a=g.ry+1.2,x=g.x+Math.cos(a)*2.2,z=g.z+Math.sin(a)*2.2;if(!g.paid){g.paid=1;this.spawnChest(x,W.groundAt(x,z,g.y+.8,.3,.8)+.1,z,true)}}}else g.p=Math.max(0,g.p-dt*.12)}
  // the last circle has a light of its own that keeps failing
  const s=this.storm;if(s.r<34&&this.aliveCount()<=8){if(!d.last)d.last={t:0};d.last.t+=dt}
  this.dmHost(dt);this.esHost(dt);if(this.over)return;const prey=this.drPrey();for(const m of d.mon){m.cal=false;this.drTok(m);if(!this.esWatch(m,dt))this.drThink(m,prey,dt)}},
 drThink(m,prey,dt){
  const d=this.dr,t=this.t;m.t+=dt;m.cd-=dt;m.sp=0;m.hurt=Math.max(0,m.hurt-dt*9);if(m.ty===ANN){this.anThink(m,dt);return}
  if(m.gone>0){m.gone-=dt;if(m.gone<=0&&m.ty>3){m.gone=0;this.dnPlace(m);return}if(m.gone<=0){const e=prey.length?this.drPick(prey):null,s=e&&(this.dmAmbush(e)||this.drHide(e.pos.x,e.pos.z,50,95)||this.drHide(e.pos.x,e.pos.z,45,110,false));if(s){m.x=s.x;m.y=s.y;m.z=s.z}m.st=0;m.t=0;m.tgt=-1;if(m.ty===NEI&&e){const o=this.teamMode&&this.list.find(q=>q!==e&&q.team===e.team)||this.list[R()*this.list.length|0];m.n=swapName(o.name);m.key=artKey(o.char,o.cos);m.src=o.id;m.miss=((m.miss||0)+1+(R()*3|0))%4;m.eA=0}}return}
  if(m.stun>0){m.stun-=dt;if(m.stun<=0){if(m.ty>3)m.gone=7;else m.flee=6}return}
  // folding himself up, or a lantern that has just gone out: it is leaving, and touches nobody
  if(m.fo>0){m.fo=Math.min(1,m.fo+dt/.6);if(m.fo>=1){m.fo=0;m.gone=14+R()*8}return}
  if(m.out>0){m.out-=dt;if(m.out<=0){m.out=0;m.seen=0;m.gone=8+R()*6}return}
  // the light burns
  const g=m.ty!==8&&this.drLit(m.x,m.z,1);if(g&&m.ty>3){m.gone=5;return}if(g){const a=Math.atan2(m.z-g.z,m.x-g.x);if(m.ty===HAR){if(!this.drWatched(m)){m.x=g.x+Math.cos(a)*(LAMP+4);m.z=g.z+Math.sin(a)*(LAMP+4);m.y=W.H(m.x,m.z)}}else this.drStep(m,m.x+Math.cos(a)*9,m.z+Math.sin(a)*9,8,dt);return}
  if(m.flee>0){m.flee-=dt;let b=null,bd=1e9;for(const e of prey){const q=D(e.pos.x,e.pos.z,m.x,m.z);if(q<bd){bd=q;b=e}}if(m.ty===HAR){m.gone=.5;m.flee=0;return}if(b)this.drStep(m,m.x+(m.x-b.pos.x)/bd*8,m.z+(m.z-b.pos.z)/bd*8,7,dt);return}
  // whoever is in reach
  if(m.cd<=0&&(m.ty<4||m.st===1))for(const e of prey){const q=D(e.pos.x,e.pos.z,m.x,m.z);if(q>REACH[m.ty]||e.car>=0||e.pos.y-m.y>TALL[m.ty]*.8+.5||m.y-e.pos.y>3||t-(e.drT||-9)<9||this.drLit(e.pos.x,e.pos.z))continue;
   if(m.ty===HUM&&m.st!==1&&q>1.5)continue;if(m.ty===NEI&&m.st!==1)continue;if(m.ty===HAR&&this.drWatched(m)&&q>1.7)continue;this.drGrab(m,e);return}
  if(m.ty>3){this.dnThink(m,prey,dt);return}if(this.dmSearch(m,dt))return;if(m.st===2)m.st=0;
  // ---- each of them hunts in its own way
  if(m.ty===HAR){
   if((m.think-=dt)<0){m.think=1.2;let b=null,bs=1e9;for(const e of prey){const q=D(e.pos.x,e.pos.z,m.x,m.z)*(e.torchOff?1.7:1)*(e.id===m.tgt?.65:1)*(this.drLit(e.pos.x,e.pos.z)?3:1)*(e.bot?1.15:1);if(q<bs){bs=q;b=e}}m.tgt=b?b.id:-1}
   const e=this.ents.get(m.tgt);if(!e||!e.alive||e.hid>=0)return;const w=(m.wt=(m.wt||0)-dt)<0?(m.wt=.08,m.w=!!this.drWatched(m)):m.w;
   if(w){m.seen=(m.seen||0)+dt;m.mv=0;if(m.seen>GAZE)m.out=1.6;return}
   m.seen=Math.max(0,(m.seen||0)-dt*1.5);m.mv=(m.mv||0)+dt;if(m.mv<.12)return;const q=D(e.pos.x,e.pos.z,m.x,m.z);if(this.dmStalk(m,e,q,dt))return;
   // the last fourteen metres are his rush
   if(q<14&&m.ru!==e.id){if(!this.drMay(m,e)){m.yaw=Math.atan2(e.pos.x-m.x,e.pos.z-m.z);return}m.ru=e.id}else if(q>20)m.ru=-1;if(q<13&&!m.hu&&R()<.5){m.hu=1;this.emit({k:'drq'},e.id)}if(q>40)m.hu=0;const sp=q>40?15:q>16?10:7.6;this.drStep(m,e.pos.x,e.pos.z,sp,dt);m.yaw=Math.atan2(e.pos.x-m.x,e.pos.z-m.z);m.pose=q<7?5:q<12?4:q<18?3:q<26?2:q<36?1:0;
   if(m.jam>2.2){const s=this.drHide(e.pos.x,e.pos.z,q*.5,q*.8+4);if(s){m.x=s.x;m.y=s.y;m.z=s.z}m.jam=0}
  }else if(m.ty===HUM){
   // it hums your steps back to you. That is the warning
   if(m.hm>0){const o=this.ents.get(m.rid);if(o)m.yaw+=clamp(angDiff(m.yaw,Math.atan2(m.gx-m.x,m.gz-m.z)),-4*dt,4*dt);if(!o||t-m.rT>Math.max(.7,m.rg*3)){this.huLose(m);return}m.hm-=dt;if(m.hm<=0){m.hm=0;if(!this.drMay(m,o)){this.huLose(m);return}m.st=1;m.t=0;m.jam=0;m.heard=t;this.emit({k:'drh',m:HUM,x:m.x,y:m.y,z:m.z})}return}
   if(m.rid>=0&&(m.st!==1||t-m.rT>Math.max(.8,m.rg*3))){this.huLose(m);return}
   // everything that is loud: shots, cars, generators, somebody who dances
   let b=null,bs=0,bw=null;for(const n of d.noise){const age=t-n.t;if(age>5)continue;const q=D(n.x,n.z,m.x,m.z);if(q>n.l)continue;const v=n.l/(q+8)*(1-age/6);if(v<=bs||this.drLit(n.x,n.z,-3))continue;let w=this.ents.get(n.id);if(!w||!w.alive||w.hid>=0){w=null;let wd=12;for(const e of prey){const l=D(e.pos.x,e.pos.z,n.x,n.z);if(l<wd){wd=l;w=e}}}if(w&&m.ru!==w.id&&!this.drMay(m,w))continue;bs=v;b=n;bw=w}
   if(b){m.rid=-1;m.ru=bw?bw.id:-1;if(m.st!==1){m.st=1;m.t=0;if(!(m.chT>t)){m.chT=t+5;this.emit({k:'drh',m:HUM,x:m.x,y:m.y,z:m.z})}}m.gx=b.x;m.gz=b.z;const o=this.ents.get(b.id);if(o&&o.hab&&o.hab.r>14&&D(m.x,m.z,o.pos.x,o.pos.z)>9){m.gx+=o.vel.x*1.9;m.gz+=o.vel.z*1.9}m.heard=t}
   if(m.st===1){if(m.t>=.45)this.drStep(m,m.gx,m.gz,11.4,dt);if(D(m.gx,m.gz,m.x,m.z)<1.4||m.jam>2.5||t-m.heard>7){m.st=0;m.t=0;m.jam=0}}
   else{if(!m.rx||D(m.rx,m.rz,m.x,m.z)<3||m.jam>1.5||m.t>14){m.t=0;m.jam=0;const e=prey.length?this.drPick(prey):null;const a=R()*6.28;m.rx=(e?e.pos.x:this.storm.cx)+Math.cos(a)*22;m.rz=(e?e.pos.z:this.storm.cz)+Math.sin(a)*22}this.drStep(m,m.rx,m.rz,m.t%5>3.4?0.01:2.6,dt)}
  }else if(m.ty===BRO){
   if((m.think-=dt)<0){m.think=1.4;let b=null,bs=1e9;for(const e of prey){const q=D(e.pos.x,e.pos.z,m.x,m.z)*(e.torchOff?1.5:1)*(e.id===m.tgt?.7:1)*(this.drLit(e.pos.x,e.pos.z)?3:1);if(q<bs){bs=q;b=e}}m.tgt=b?b.id:-1}
   const e=this.ents.get(m.tgt);if(!e||!e.alive)return;const q=D(e.pos.x,e.pos.z,m.x,m.z);
   // too far, or stuck: it goes out here and comes on again in a television close to somebody
   if((q>75||m.jam>4||m.t>45)&&!(m.tpT>t)){m.tpT=t+9;const T=d.tvs.filter(v=>!this.drLit(v.x,v.z,2)).map(v=>[Math.abs(D(v.x,v.z,e.pos.x,e.pos.z)-26),v]).sort((a,b)=>a[0]-b[0])[0];if(T&&T[0]<q){this.emit({k:'drh',m:BRO,x:m.x,y:m.y,z:m.z});m.x=T[1].x;m.y=T[1].y;m.z=T[1].z;this.emit({k:'drh',m:BRO,x:m.x,y:m.y,z:m.z})}m.t=0;m.jam=0}
   if(!this.dmStalk(m,e,q,dt)){if(q<24&&m.ru!==e.id&&!this.drMay(m,e)){m.st=0;m.yaw=Math.atan2(e.pos.x-m.x,e.pos.z-m.z)}else{m.st=q<24?1:0;m.ru=m.st?e.id:-1;this.drStep(m,e.pos.x,e.pos.z,q<24?6.4:4.6,dt)}}
   // watching it hurts
   for(const p of prey){const l=D(p.pos.x,p.pos.z,m.x,m.z);let on=false;if(l<27&&!p.knocked){const dt2=(-Math.sin(p.yaw)*(m.x-p.pos.x)-Math.cos(p.yaw)*(m.z-p.pos.z))/(l||1);on=dt2>.80&&W.losClear(p.pos.x,this.eyeOf(p),p.pos.z,m.x,m.y+2,m.z)}
    p.stare=clamp((p.stare||0)+(on?dt:-dt*.8),0,4);if(p.stare>1.7&&(p.stT=(p.stT||0)-dt)<0){p.stT=.5;this.damage(p,4,null,WID[BRO],false,null,true);this.emit({k:'drs',i:p.id},p.id)}}
  }else{
   if((m.think-=dt)<0){m.think=1.5;let b=null,bs=1e9;for(const e of prey){if(e.id===m.src)continue;const q=D(e.pos.x,e.pos.z,m.x,m.z)*(e.id===m.tgt?.6:1)*(this.drLit(e.pos.x,e.pos.z)?3:1);if(q<bs){bs=q;b=e}}m.tgt=b?b.id:-1}
   const e=this.ents.get(m.tgt);if(!e||!e.alive)return;const q=D(e.pos.x,e.pos.z,m.x,m.z);
   // his one mistake. 0 his torch lights nothing and 1 his steps come late: both are made on your machine. 2 he looks where you were. 3 he copies your emote
   const w=m.miss===2&&m.st!==1&&this.drTrail(e,1.5)||e.pos,wy=Math.atan2(w.x-m.x,w.z-m.z);
   if(m.miss===3&&m.st!==1){if(e.emote&&e.emote.t0!==m.eT&&q<26){m.eT=e.emote.t0;m.eA=t+1;m.eI=e.emote.id}if(m.eA>0&&t>m.eA){m.eA=0;m.eE=t+4;this.emit({k:'drm',i:m.id,e:m.eI})}if(m.eE>t&&q>6.5){m.yaw=wy;return}}
   if(m.st!==1&&this.dmStalk(m,e,q,dt)){if(!(m.sp>0))m.yaw=wy;return}
   if(m.st===1){this.drStep(m,e.pos.x,e.pos.z,m.t<.4?.8:10.4,dt);if(m.t>6||m.jam>2){m.gone=.1;m.st=0}}
   else if(q<6.5&&m.cd<=0&&this.drMay(m,e)){m.st=1;m.t=0;m.ru=e.id;this.emit({k:'drh',m:NEI,x:m.x,y:m.y,z:m.z})}
   else if(q>13)this.drStep(m,e.pos.x,e.pos.z,q>40?7:4.8,dt);else{m.yaw=wy;if(m.t>9&&q>5){this.drStep(m,e.pos.x,e.pos.z,3.2,dt)}}    // stands there a while, looking at you
  }},
 // bullets: they stop it, they do not kill it
 drRay(ox,oy,oz,dx,dy,dz,maxT){let b=null,bt=maxT;for(const m of this.dr.mon){if(m.gone>0)continue;const hx=m.x-ox,hz=m.z-oz,q=dx*dx+dz*dz;if(q<1e-6)continue;const t=(hx*dx+hz*dz)/q;if(t<0||t>bt)continue;const px=ox+dx*t-m.x,pz=oz+dz*t-m.z,y=oy+dy*t;if(px*px+pz*pz<RAD[m.ty]*RAD[m.ty]&&y>m.y-(m.ty===5&&m.pose===1?1.2:0)&&y<m.y+TALL[m.ty]){bt=t;b={z:m,t,head:y>m.y+TALL[m.ty]*.8}}}return b},
 drHurt(m,amount,by){if(m.stun>0||m.gone>0)return;m.hurt+=amount;if(by)this.emit({k:'drd',m:m.id,x:m.x,y:m.y+TALL[m.ty]*.55,z:m.z,by:by.id});if(m.ty===ANN)return;if(m.hurt>=STOP){m.hurt=0;m.stun=3.6;m.st=0;this.emit({k:'drh',m:m.ty,x:m.x,y:m.y,z:m.z,s:1})}},
 // ------------------------------------------------------------------ bots are frightened too
 // called at the end of a bot's think: returns true when it is running away
 drBot(e){
  const d=this.dr,P=e.pos,ai=e.ai,t=this.t;if(!d||!d.mon.length||this.esCalm&&this.esIn(e))return false;let b=null,bd=1e9;if(ai.duK===undefined)ai.duK=R()<.85;
  for(const m of d.mon){if(m.gone>0)continue;const q=D(m.x,m.z,P.x,P.z);
   // the Hummer knows your steps: crouch, and it has nothing to follow
   if(m.ty===HUM&&ai.duK&&q<18&&(m.st!==1||m.rid===e.id)&&this.inZoneAt(P.x,P.z,0)){ai.duck=t+.5;continue}
   const see=m.ty===ANN?(d.an&&d.an.id===e.id?this.esIn(e)?12:40:0):m.ty>3?(m.st===1?15:0):m.ty===NEI&&m.st!==1?0:m.ty===HUM&&m.st!==1?13:m.ty===HAR?20:24;if(q<see&&q<bd){bd=q;b=m}}
  // he takes whoever is nearest to the one he is looking for. So do not be that
  if(!b&&d.an&&d.an.id>=0&&d.an.id!==e.id&&!this.esIn(e)){const h=this.ents.get(d.an.id),q=h&&h.alive?D(h.pos.x,h.pos.z,P.x,P.z):99;if(q<13){b={x:h.pos.x,z:h.pos.z,ty:ANN,st:0};bd=q}}
  if(!b){ai.drM=null;return false}ai.drM=b;if(e.emote&&(b.st===1||b.ty===ANN))this.stopEmote(e);
  if(b.ty===HAR&&bd<20){ai.glance={x:b.x,z:b.z,t};if(bd>9&&R()<.6)return false}
  if(b.ty!==ANN&&this.dmBot(e,b,bd))return true;
  const g=d.gens.filter(q=>q.on>3).map(q=>[D(q.x,q.z,P.x,P.z),q]).sort((a,c)=>a[0]-c[0])[0];
  if(!ai.drG||t>ai.drG.t){let x,z;if(g&&g[0]<70){const a=R()*6.28;x=g[1].x+Math.cos(a)*4;z=g[1].z+Math.sin(a)*4}else{let bs=-1e9;for(let i=0;i<14;i++){const a=R()*6.28,l=16+R()*16,X=P.x+Math.cos(a)*l,Z=P.z+Math.sin(a)*l;if(!NAV.walkable(X,Z))continue;const v=D(X,Z,b.x,b.z)+(this.inZoneAt(X,Z,3)?18:0);if(v>bs){bs=v;x=X;z=Z}}}if(x===undefined)return false;ai.drG={x,z,t:t+1.6}}
  this.setGoal(e,ai.drG.x,ai.drG.z,2,'flee');return true},
 // idle bots now and then start a generator they pass
 drBotGen(e){const d=this.dr;if(!d)return;const ai=e.ai;for(const g of d.gens){if(g.on>0||g.rest>this.t)continue;const q=D(g.x,g.z,e.pos.x,e.pos.z);if(q<2.6){ai.genHold=this.t+.6;this.clearGoal(e);return true}if(q<48&&!(ai.enemy&&ai.seen>0)&&(ai.genW===undefined?(ai.genW=R()<.5):ai.genW)&&this.inZoneAt(g.x,g.z,2)){this.setGoal(e,g.x,g.z,1.9,'gen');return true}}return false},
 // ------------------------------------------------------------------ net
 drSnap(){const d=this.dr;if(!d)return undefined;const r=v=>Math.round(v*100)/100;return{m:d.mon.map(m=>[m.id,m.ty,r(m.x),r(m.y),r(m.z),r(m.yaw),m.st|(m.stun>0?4:0)|(m.gone>0?8:0),m.pose,r(m.sp),m.n,m.key,m.tgt,m.lv|0,m.miss|0,r(m.fo||0),(m.out>0?1:0)|(m.cal?2:0)|(m.tl>0?4:0),r(m.rd||0)]),an:d.an?[d.an.id,Math.ceil(d.an.t),r(d.an.p),d.an.nx]:undefined,g:d.gens.map(g=>[r(g.p),Math.ceil(g.on)]),es:this.esSnap()}},
 drApply(o){const d=this.dr;if(!d||!o||!Array.isArray(o.m))return;const old=new Map(d.mon.map(m=>[m.id,m]));d.mon=o.m.map(a=>{const m=old.get(a[0])||{id:a[0],ty:a[1]};Object.assign(m,{x:a[2],y:a[3],z:a[4],yaw:a[5],st:a[6]&3,stun:a[6]&4?1:0,gone:a[6]&8?1:0,pose:a[7],sp:a[8],n:a[9],key:a[10],tgt:a[11],lv:a[12]|0,miss:a[13]|0,fo:+a[14]||0,out:a[15]&1?1:0,cal:!!(a[15]&2),tl:a[15]&4?1:0,rd:+a[16]||0});return m});if(Array.isArray(o.an))d.an=Object.assign(d.an||{},{id:o.an[0],t:o.an[1],p:o.an[2],nx:o.an[3]});this.esApply(o.es);if(o.g)o.g.forEach((a,i)=>{const g=d.gens[i];if(g){g.p=a[0];g.on=a[1]}})},
 drEvent(ev){
  const d=this.dr;if(!d)return;const me=this.me,S=d.snd,p=ev.x!==undefined?{x:ev.x,y:(ev.y||W.H(ev.x,ev.z))+1.4,z:ev.z}:null;
  if(ev.k==='dra'){d.airT=9.5;d.airK=ev.m;d.lie=!!ev.l;d.tele.text=ev.a;d.txt=[ev.a,ev.b];{const L=[];if(ev.ls&&ev.ls.length)L.push('LOST: '+ev.ls.join(', '));if(ev.nx)L.push('NEXT: '+(ev.ni===this.myId?'YOU, ':'')+ev.nx);d.nm=L.join('  ·  ').toUpperCase();const say=(ev.ls&&ev.ls.length?'We have lost '+ev.ls.join(', ')+'. ':'')+(ev.nx?'Next is '+ev.nx+'.':'');if(say)setTimeout(()=>{if(this.dr===d&&!this.over)this.dmSay(say)},3300)}d.typed=0;S.air();this.view.shake=Math.max(this.view.shake,.25);for(const t of d.tvs)t.wake=this.t+R()*1.2;if(++d.stE%2===1)setTimeout(()=>{if(this.dr===d&&!this.over)this.moEye(5.5)},2100)}
  else if(ev.k==='drj'){const v=this.ents.get(ev.i);if(ev.i===this.myId){this.drScare(ev.m,ev.n);if(ev.m===ANN)S.at('bell',this.me.pos,1.3)}else if(v){S.at('scream',v.pos,.8);this.fx.burst(v.pos.x,v.pos.y+1,v.pos.z,26,6,'#4a0508',.7,8)}}
  else if(ev.k==='drh'){S.at(ev.s?'stun':ev.l?'hum':ev.f?'rip':['creak','charge','burst','snap','lull','skitter','croak','snap','creak','burst','bell'][ev.m]||'creak',p,1);if(ev.m===2)this.fx.burst(p.x,p.y+.5,p.z,30,6,'#bfe0ff',.5,4)}
  else if(ev.k==='drs'){d.stat=Math.min(1,d.stat+.35);this.view.shake=Math.max(this.view.shake,.3)}
  else if(ev.k==='drd'){this.fx.burst(ev.x,ev.y,ev.z,8,4,ev.by===this.myId?'#a01820':'#5a1015',.5,9);if(ev.by===this.myId){this.hud.hitmarker(false,false,false);this.audio.play('hit')}}
  else if(ev.k==='drg'){const g=d.gens[ev.i];if(!g)return;const q={x:g.x,y:g.y+1,z:g.z};S.at(ev.s?'genon':'genoff',q,1.3);if(ev.s){const b=this.ents.get(ev.by);this.hud.toast((ev.by===this.myId?'You':b?b.name:'Somebody')+' started a generator. Everything heard it.','#ffd9a0');g.on=GEN_ON}else{g.on=0;if(D(g.x,g.z,me.pos.x,me.pos.z)<40)this.hud.toast('The generator died.','#ff9a8a')}}
  else if(ev.k==='drv'){if(ev.a){if(this.me)setTimeout(()=>{if(this.dr===d)this.mdSay('Hello again, '+(this.app.profile.name||'you')+'.',{how:'low',gain:1.3})},5200)}else{const q=['Help me!','Over here.','Please help me!',(ev.n||'')+'? Help me.'][ev.s&3],n=ev.n&&ev.s===2?ev.n:'';void n;S.at('croak',p,.35);this.mdSay(q,{how:R()<.5?'man':'woman',at:p,gain:2.4,echo:.6,PX:{ref:16,max:80,lp:6000,lpD:30}})}}
  else if(ev.k==='drb'){const v=d.vis.get(ev.i);if(v&&Array.isArray(ev.g))v.bt={g:ev.g,t:-.15,k:-1}}
  else if(ev.k==='drm'){const v=d.vis.get(ev.i),q=EMOTE_BY[ev.e];if(v&&q)v.em={d:q,t:0}}
  else if(ev.k==='drn')this.anEvent(ev);
  else if(ev.k==='dre')this.esEvent(ev);
  else if(ev.k==='drw'||ev.k==='drx'||ev.k==='drq')this.dmEvent(ev);
  else if(ev.k==='drf'){S.at('knockwall',p,1);if(me&&D(p.x,p.z,me.pos.x,me.pos.z)<26)d.flick=1.3}},
 // it has you: the thing itself, in front of your eyes
 // v122: twice. It is there, then a blink of nothing, then it is all there is. Each of them gets to you in its own way
 drSM(ty,key){const d=this.dr;let q=d.sm.get(ty);if(q&&q.key!==key&&(ty===NEI||ty===7)){q.m.root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});q=null}if(!q){q={m:makeMonster(KINDS[ty],{tele:d.tele,key:key||'coolguy15',art:ART,name:this.app.profile.name||''}),key};q.m.root.traverse(o=>o.layers.enable(0));d.sm.set(ty,q);try{this.renderer.compile(q.m.root,this.vmCam,this.vmScene)}catch(e){}}return q.m},
 drSoft(){const S=this.app.settings||{};return !!S.reduceFlash||S.fear==='Low'},
 drScare(ty,n){const d=this.dr,me=this.me;if(d.scare)this.drScareEnd();d.scareT=this.t;if(d.hush>0)this.dmLoud();const o=d.mon.find(q=>q.ty===ty),m=this.drSM(ty,o&&o.key);d.scare={m,ty,t:0,sc:0,cu:0,yell:false,soft:this.drSoft(),fov:this.vmCam.fov};this.vmScene.add(m.root);m.root.visible=true;this.view.shake=Math.max(this.view.shake,d.scare.soft?.2:.9);
  // an achievement waits until it is over (achNext goes on by itself when it was already busy)
  const A=this.app;if(A.achNext&&!A._achBusy){A._achBusy=true;d.scare.ach=1}me.use=null;d.fear=1;d.ins=Math.min(1,(d.ins||0)+.14);document.body.classList.add('scared')},
 drScareEnd(){const d=this.dr;if(!d||!d.scare)return;const s=d.scare;this.vmScene.remove(s.m.root);s.m.root.rotation.set(0,0,0);s.m.root.visible=true;d.bk.visible=false;this.vmCam.fov=s.fov;this.vmCam.updateProjectionMatrix();d.vmP.intensity=0;d.scare=null;dw(d,d.sk,'opacity','0');document.body.classList.remove('scared');if(s.ach)this.app.achNext();if(this.vmModel)this.vmModel.visible=true},
 // ------------------------------------------------------------------ everybody, every frame
 drTorch(on){const d=this.dr,me=this.me;if(!d||!me.alive)return;d.torch=on===undefined?!d.torch:on;me.torchOff=!d.torch;d.snd.click(d.torch)},
 drUpdate(dt){
  const d=this.dr;if(!d)return;if(d.scare&&(this.vicShow||this.over))this.drScareEnd();const me=this.me,t=this.t,cam=this.camera,cp=cam.position,view=this.viewEnt()||me,vp=view.pos;
  if(this.input.pressed('torch')&&me.alive&&this.playing!==false)this.dmTorchKey();this.dmTick(dt);
  if(!me.alive&&!this.over&&this.input.pressed('interact')&&!(d.ghT>t)){const v=this.viewEnt();if(v&&v.alive){d.ghT=t+12;if(this.role==='client')this.net.toHost({t:'ghost',x:v.pos.x,z:v.pos.z});else this.drGhost(v.pos.x,v.pos.z);this.hud.toast('You knocked on the wall','#a8b8d8')}}
  // night falls while you are still in the air; when somebody has won the sun comes up
  if(this.over)d.dawn=Math.min(1,d.dawn+dt/3.6);d.k=clamp((t-3)/28,0,1)*(1-d.dawn);if(d.dawn>0&&this.wxS&&!d.sun){d.sun=1;this.wxS.hour0=6.9-t*12/3600;this.wxS.segs=[{k:'fair',t0:0,t1:1e9}]}
  d.flick=Math.max(0,(d.flick||0)-dt);
  d.tele.update(dt,d.airT>0,d.stat>.3);d.airT=Math.max(0,d.airT-dt);
  // ---- models
  let nd=1e9,nm=null,hunted=false;const live=new Set();
  for(const m of d.mon){live.add(m.id);let v=d.vis.get(m.id);if(!v||(m.ty===NEI||m.ty===7)&&v.key!==m.key){if(v)this.drDrop(m.id,v);v=makeMonster(KINDS[m.ty],{tele:d.tele,key:m.key||'coolguy15',art:ART,name:m.n});v.key=m.key;if(m.ty===ANN)v.nm=m.n;v.px=m.x;v.py=m.y;v.pz=m.z;v.yaw=m.yaw;d.g.add(v.root);d.vis.set(m.id,v)}
   if(v.setName&&v.nm!==m.n){v.nm=m.n;v.setName(m.n)}
   const far=D(v.px,v.pz,m.x,m.z)>9,k=far?1:1-Math.exp(-(m.ty===HAR?40:13)*dt);v.px=lerp(v.px,m.x,k);v.py=lerp(v.py,m.y,k);v.pz=lerp(v.pz,m.z,k);v.yaw+=angDiff(v.yaw,m.yaw)*(far?1:1-Math.exp(-(m.ty===HAR?60:9)*dt));
   const q=D(v.px,v.pz,cp.x,cp.z);v.root.visible=!(m.gone>0)&&q<95;v.q=q;v.root.position.set(v.px,v.py,v.pz);v.root.rotation.y=v.yaw;if(!(m.gone>0)&&q<nd){nd=q;nm=m}
   if(v.root.visible){const face=Math.atan2(cp.x-v.px,cp.z-v.pz);US.sing=m.ty===6&&m.pose===1;US.st=m.ty===ANN?m.tgt>=0&&!m.cal?1:0:m.st;US.speed=m.sp;US.pose=m.pose;US.near=q<20;US.look=clamp(angDiff(v.yaw,face),-1.1,1.1);US.pitch=clamp(Math.atan2(v.py+4.3-cp.y,Math.max(2,q)),-.3,.75);US.face=face;US.stun=m.stun>0;
    US.lit=m.lv|0;US.shut=m.ty===HAR?this.haShut(m):0;US.calm=!!m.cal||m.out>0;US.beat=v.bt?this.huBeat(v,m,dt):0;US.miss=m.miss|0;US.fold=m.fo||0;US.read=m.rd||0;US.torch=m.tl>0?1:0;US.soft=this.drSoft();v.update(dt,US);v.root.rotation.z=m.stun>0?Math.sin(t*50)*.05:0;
    if(m.ty===NEI){if(v.em||v.emS)this.neCopy(v,m,dt);this.neSteps(v,m,q,dt)}}
   if(m.tgt===view.id&&q<40)hunted=true;if(m.st===1&&m.tgt===me.id&&q<30)d.lastTy=m.ty;m.be=!!v.bt;d.snd.voice(m,q,{x:v.px,y:v.py+1.5,z:v.pz},dt)}
  for(const[id,v]of d.vis)if(!live.has(id))this.drDrop(id,v);
  this.anPaint();if(this.input.pressed('ping')&&me.alive&&!me.drop&&!me.knocked&&!(me.hid>=0)&&this.app.inputActive())this.drPingAsk();
  // ---- televisions wake up when the programme starts
  for(const v of d.tvs){const on=d.airT>0&&t>(v.wake||0);v.m.userData.scr.visible=on||(v.k===1&&Math.sin(t*.37+v.x)>.93);if(on)v.m.userData.scr.material=d.tele.ch[Math.sin(t*2+v.x)>.2?3:Math.sin(t*3+v.z)>0?0:2].m}
  for(const g of d.gens){const L=g.m.userData;L.bulb.visible=g.on>0&&!(g.on<6&&R()<.3);L.cone.visible=L.bulb.visible;L.led.material.color.set(g.on>0?'#5dff7a':g.p>0?'#ffd23d':'#5a0d0d');L.eng.position.x=g.on>0||g.p>0&&g.p<1&&this.genBusy(g)?(R()-.5)*.03:0}
  this.esUpdate(dt);d.nd=nd;
  // ---- fear: how close, how dark, how alone
  const lit=this.drLit(vp.x,vp.z)||null;d.safe=!!lit;const want=clamp((lit?0:.12)+(nd<45?Math.pow(1-nd/45,1.4)*(hunted?1:.7):0)+(d.airT>0?.25:0),0,1);d.fear+=(want-d.fear)*Math.min(1,dt*(want>d.fear?1.5:.35));d.stat=Math.max(0,d.stat-dt*.55);
  if(nm&&nm.ty===BRO&&nd<27&&me.alive){const a=(-Math.sin(me.yaw)*(nm.x-me.pos.x)-Math.cos(me.yaw)*(nm.z-me.pos.z))/(nd||1);if(a>.8&&W.losClear(cp.x,cp.y,cp.z,nm.x,nm.y+2,nm.z))d.stat=Math.min(.85,d.stat+dt*1.1)}
  if(nm&&nd<38&&me.alive&&!d.sm.has(nm.ty)&&!(d.smT>t)){d.smT=t+3;this.drSM(nm.ty,nm.key)}this.moTick(dt,nd,hunted);this.drMind(dt,nd);this.mdTick(dt,nd);d.snd.update(dt,{fear:d.fear,over:this.over,safe:d.safe,near:nd,hunt:hunted&&me.alive,ins:d.ins||0,bus:this.state==='bus'&&me.drop==='bus',k:d.k});
  this.drPaint(dt)},
 // Harold's lantern: every step nearer closes it a little more. Shut means that one more move reaches somebody
 haShut(m){const e=this.ents.get(m.tgt);if(!e||!e.alive)return 0;const q=D(e.pos.x,e.pos.z,m.x,m.z);return q>24?0:q>14?.33:q>7?.67:1},
 // the Hummer's drum skin: your own steps again, 0..1
 huBeat(v,m,dt){const b=v.bt;if(m.st===1||m.gone>0||m.stun>0){v.bt=null;return 0}b.t+=dt;let at=0,k=0;for(let i=0;i<b.g.length;i++){const u=b.t-at;if(u>=0){if(i>b.k){b.k=i;tmp.set(v.px,v.py+1.3,v.pz);this.dr.snd.at('beat',tmp,1.2)}k=Math.max(k,u<.12?u/.12:1-(u-.12)/.25)}at+=b.g[i]}if(b.t>at+.5)v.bt=null;return clamp(k,0,1)},
 // the Neighbour does your emote, one second late
 neCopy(v,m,dt){const r=v.root;if(v.em&&(m.st===1||(v.em.t+=dt)>4))v.em=null;if(!v.em){v.emS=0;r.scale.set(1,1,1);return}v.emS=1;const q=emoteRig(v.em.d,v.em.t);r.position.y+=q.py;r.scale.set(q.sx,q.sy,1);r.rotation.z+=q.rz},
 neSteps(v,m,q,dt){if(v.stQ>0&&(v.stQ-=dt)<=0&&q<26){tmp.set(v.px,v.py+.2,v.pz);this.dr.snd.at('foot',tmp,.8)}if(v.steps!==v.stN){v.stN=v.steps;if(v.steps)v.stQ=m.miss===1?.25:.01}},
 // solo, too: point at him. In a team this is the same button as the ping for your friends
 drPingAsk(){const t=this.t,me=this.me;if(t<(me.pgD||0))return;me.pgD=t+.5;const c=this.camera.position;this.camera.getWorldDirection(tmp);const h=W.rayWorld(c.x,c.y,c.z,tmp.x,tmp.y,tmp.z,60),l=h?h.t:60,x=c.x+tmp.x*l,y=c.y+tmp.y*l,z=c.z+tmp.z*l;if(this.role!=='client')this.drPing(me.id,x,y,z);else if(!this.teamMode)this.net.toHost({t:'ping',x,y,z,k:0})},
 // on the low resolution path people and name tags are drawn sharp in a second pass, and hide behind walls with the depth of the first. So must whatever looks like them (called by setSpriteDepth)
 drDepth(f){const d=this.dr,go=v=>{if(!v)return;const o=v.root;let L=o.userData.crisp;if(!L){L=o.userData.crisp=[];o.traverse(q=>{const m=q.material;if(m&&m.uniforms&&m.uniforms.uUse&&!L.includes(m))L.push(m)})}for(const m of L)f(m)};for(const v of d.vis.values())go(v);if(d.echo)go(d.echo.v);if(d.fig)go(d.fig.v);const h=d.hz;if(h){go(h.v);if(h.N)for(const q of h.N)go(q.v)}},
 genBusy(g){for(const e of this.list)if(e.alive&&e.holdI&&D(e.pos.x,e.pos.z,g.x,g.z)<3)return true;return false},
 drDrop(id,v){const d=this.dr;if(v.kind==='announcer')freeMaps(v.root);d.g.remove(v.root);v.root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});d.vis.delete(id)},
 // things that are not there: a shape at the edge of the light, steps behind you, somebody whispering a name
 drMind(dt,nd){const d=this.dr,me=this.me,t=this.t,cam=this.camera;if(!me.alive||me.drop||this.over||d.k<.9)return;
  if((d.mt=(d.mt===undefined?14:d.mt)-dt)<0){d.mt=(9+R()*17*(1.3-d.fear))*[1.7,1.2,1,.8][d.sg||0];const q=R(),a=me.yaw+Math.PI+(R()-.5)*1.4,l=5+R()*9,p={x:me.pos.x-Math.sin(a)*l,y:me.pos.y+1,z:me.pos.z-Math.cos(a)*l};
   if(q<.34)d.snd.at('steps',p,.9);else if(q<.52)d.snd.at('whisper',p,1.1);else if(q<.66)d.snd.at('knockwall',p,.8);else if(q<.8&&!d.hall&&nd>40)this.drHall();else if(q<.9){d.flick=.9}else d.snd.at('breath',{x:me.pos.x-Math.sin(a)*1.5,y:me.pos.y+1.6,z:me.pos.z-Math.cos(a)*1.5},.9)}
  const h=d.hall;if(h){h.t+=dt;const l=D(h.x,h.z,cam.position.x,cam.position.z),dot=(-Math.sin(me.yaw)*(h.x-me.pos.x)-Math.cos(me.yaw)*(h.z-me.pos.z))/(l||1);h.v.update(dt,{pose:0,near:0,look:0,speed:0,face:0});if(dot>.86||l<8||h.t>12){h.s=(h.s||0)+dt;if(h.s>.32||l<8||h.t>12){d.g.remove(h.v.root);d.hall=null;d.snd.at('breath',{x:h.x,y:me.pos.y+1.5,z:h.z},.8);d.flick=.25}}}},
 drHall(){const d=this.dr,me=this.me;for(let i=0;i<14;i++){const a=me.yaw+(R()<.5?1:-1)*(.75+R()*.5),l=15+R()*11,x=me.pos.x-Math.sin(a)*l,z=me.pos.z-Math.cos(a)*l,h=W.H(x,z);if(h<1||W.blocked(x,h+.2,z,.7,2,.5)||!W.losClear(me.pos.x,me.pos.y+1.6,me.pos.z,x,h+3,z))continue;const v=makeMonster('harold',{});v.root.position.set(x,h,z);v.root.rotation.y=Math.atan2(me.pos.x-x,me.pos.z-z);d.g.add(v.root);d.hall={v,x,z,t:0};return}},
 // the screen: the dark round the edge, snow, and the card from the broadcast
 drPaint(dt){const d=this.dr,rf=!!(this.app.settings&&this.app.settings.reduceFlash),air=d.airT>0;let st=clamp(d.stat+(air?(d.airT>8.7?.75:.10):0)+(d.dawn>0&&d.dawn<.15?.6:0),0,rf?.35:1),sc=d.scare;
  // in a scare the snow is only the cut into it and out of it. None at all with Reduce flashing
  if(sc){const t=sc.t,l=sc.len||9;st=rf?0:sc.soft?.25*clamp(1-t/.2,0,1):Math.max(.9*clamp(1-t/.15,0,1),t>l-.15&&t<l-.03?.55:0)}
  if(st>.02){if((d.nt=(d.nt||0)-dt)<0){d.nt=.045;const x=d.cx;x.globalAlpha=1;x.drawImage(d.tele.nz,-(R()*30|0),-(R()*36|0),190,150);if(R()<.4){x.fillStyle='rgba(0,0,0,.6)';x.fillRect(0,R()*90,160,3+R()*14)}}dw(d,d.cv,'opacity',(st*.8).toFixed(1));dw(d,d.cv,'display','block')}else dw(d,d.cv,'display','none');
  const b=.5+.5*Math.sin(this.t*(2.2+d.fear*5));dw(d,d.vg,'opacity',sc?'.3':(Math.round(clamp((.42+d.fear*.5*(.8+.2*b)+(d.sg||0)*.05)*d.k,0,1)*25)/25).toFixed(2));dw(d,d.rd,'opacity',sc?'0':(Math.round((d.fear>.55?(d.fear-.55)*1.6*b:0)*20)/20).toFixed(2));
  d.card.classList.toggle('on',air&&!this.over);if(air&&d.txt){d.typed=(d.typed||0)+dt*15;const a=d.txt[0],c=d.txt[1],n=d.typed|0;setTxt(d.card.children[0],'DEAD AIR');let s=a.slice(0,n);if(d.lie&&n>a.length&&Math.sin(this.t*3.1)>.94)s=a.split('').reverse().join('');setTxt(d.card.children[1],s||' ');setTxt(d.card.children[2],c.slice(0,Math.max(0,n-a.length-4))||' ');setTxt(d.card.children[3],(d.nm||'').slice(0,Math.max(0,n-a.length-c.length-8)))}},
 // ---- light. Called last by the weather, so it has the final word
 drLight(dt,u){
  const d=this.dr;if(!d)return;const k=d.k,cam=this.camera,me=this.me,view=this.viewEnt()||me,S=this.app.settings||{};
  if(k>0){const nv=(c,x)=>{c.value.set(lerp(c.value.x,x[0],k),lerp(c.value.y,x[1],k),lerp(c.value.z,x[2],k))};nv(u.uTop,[.0030,.0040,.0068]);nv(u.uMid,[.0036,.0048,.0080]);nv(u.uHz,[.0020,.0027,.0040]);nv(u.uBot,[.0015,.0021,.0030]);nv(u.uCloudCol,[.0095,.0118,.0165]);nv(u.uCloudDk,[.0024,.0029,.0048]);u.uSun.value*=1-k;u.uStars.value*=1-k;u.uOv.value=lerp(u.uOv.value,.8,k);u.uMoon.value=0;
   const air=(d.airT>8.4&&!S.reduceFlash&&!d.out?R()*.35:0)+(d.bolt>0?1.9:0);if(this.sun)this.sun.intensity=lerp(this.sun.intensity,.055,k);if(this.hemi){this.hemi.intensity=lerp(this.hemi.intensity,.135+air,k);this.hemi.color.lerp(NIGHT,k);this.hemi.groundColor.lerp(NIGHTG,k)}
   const far=lerp(this.scene.fog.far,d.bolt>0?72:58-20*clamp((this.t-70)/260,0,1),k);this.scene.fog.far=far;this.scene.fog.near=lerp(this.scene.fog.near,1.5,k);this.scene.fog.color.lerp(NFOG,k);WATER_LIGHT.value=lerp(WATER_LIGHT.value,.05,k);WATER_SKY.top.lerp(NFOG,k);WATER_SKY.hor.lerp(NFOG,k)}
  // nothing further than the dark is drawn at all, which pays for the extra lights
  {const near=k>=1&&cam.position.y-W.H(cam.position.x,cam.position.z)<55,far=near?74:1600;if(cam.far!==far){cam.far=far;cam.updateProjectionMatrix();this.sky.scale.setScalar(near?.055:1)}}
  // torch: held a little to the side, and it lags behind your eyes
  const fl=(d.flick>0||d.fear>.8&&R()<.04||d.stat>.5&&R()<.3)?(R()<.5?.12:.8):1,on=view.alive&&!view.drop&&!view.torchOff&&!(view.car>=0)&&!this.over;d.lum=lerp(d.lum||0,on?1:0,Math.min(1,dt*18));
  const T=d.tl;if((d.wt=(d.wt||0)-dt)<0){d.wt=.12;cam.getWorldDirection(tmp);const h=W.rayWorld(cam.position.x,cam.position.y,cam.position.z,tmp.x,tmp.y,tmp.z,12);d.wall=h?h.t:12}d.wk=lerp(d.wk||1,clamp(.25+(d.wall||12)/9,.3,1),Math.min(1,dt*7));T.intensity=23*d.wk*d.lum*k*fl*(.35+.65*clamp((d.bat===undefined||view!==me?1:d.bat)*3,0,1));cam.getWorldDirection(tmp);if(!d.dir)d.dir=tmp.clone();d.dir.lerp(tmp,1-Math.exp(-11*dt)).normalize();const fpv=this.fpv&&(this.tpK||0)<.3,h=fpv?cam.position:tmp.set(view.rpos.x,view.rpos.y+1.5,view.rpos.z);T.position.set(h.x+Math.cos(view.yaw)*.32,h.y-.28,h.z-Math.sin(view.yaw)*.32);if(!fpv&&view!==me)d.dir.set(-Math.sin(view.yaw)*Math.cos(view.pitch),Math.sin(view.pitch),-Math.cos(view.yaw)*Math.cos(view.pitch));T.target.position.copy(T.position).addScaledVector(d.dir,10);T.target.updateMatrixWorld();
  // the two loose lights go to the nearest things that shine
  const C=[];for(const g of d.gens)if(g.on>0)C.push([D(g.x,g.z,cam.position.x,cam.position.z)*.6,g.x,g.y+3.4,g.z,'#ffd7a0',g.on<6&&R()<.35?14:62,34]);
  for(const m of d.mon){const v=d.vis.get(m.id);if(v&&v.light&&v.root.visible){tmp.copy(v.light).applyAxisAngle(UP,v.yaw).add(v.root.position);C.push([v.q,tmp.x,tmp.y,tmp.z,v.lc,(m.ty===BRO?(20+R()*14):m.ty===9?16:v.li||5)*(v.lk===undefined?1:v.lk),m.ty===BRO?18:m.ty===9?11:v.ld||8])}}
  if(d.airT>0)for(const v of d.tvs)if(v.m.userData.scr.visible)C.push([D(v.x,v.z,cam.position.x,cam.position.z)*1.1,v.x+Math.sin(v.ry),v.y+.6,v.z+Math.cos(v.ry),'#a8c8ff',7+R()*7,11]);
  for(const e of this.list)if(e!==view&&e.alive&&!e.drop&&!e.torchOff&&!(e.car>=0)&&e.spr.group.visible)C.push([D(e.pos.x,e.pos.z,cam.position.x,cam.position.z)*1.4,e.pos.x-Math.sin(e.yaw)*2.4,e.pos.y+1.3,e.pos.z-Math.cos(e.yaw)*2.4,'#ffe9c8',11,13]);
  if(d.last&&!d.out&&this.storm.r<34){const s=this.storm;C.push([5,s.cx,W.H(s.cx,s.cz)+5,s.cz,'#ff5a4a',Math.sin(d.last.t*1.9)>-.2?70:4,26])}
  if(d.es){const s=d.es;C.push([D(s.x,s.z,cam.position.x,cam.position.z)*.7,s.x,s.y+4,s.z,s.st===1?'#ffd7a0':'#ff6a4a',s.st===1?34:10+6*Math.sin(this.t*2.6),s.st===1?24:16])}
  C.sort((a,b)=>a[0]-b[0]);d.pl.forEach((l,i)=>{const c=C[i];if(!c||k<=0){l.intensity=0;return}l.position.set(c[1],c[2],c[3]);l.color.set(c[4]);l.intensity=c[5]*k;l.distance=c[6]});
  // what is in your hands is lit by the same torch
  const am=clamp(lerp(1,(d.lum*.30*fl+.05)+(d.safe?.35:0),k),0,1);for(const[l,i]of d.vmL)l.intensity=i*(d.cl?.8:d.scare?d.scare.am||0:am);d.fl=fl;if(d.meet)this.meetLight(T,cam)},
 // the characters are drawings with no light on them, so the light is worked out here, for each of them
 drTint(e,mat){const d=this.dr;if(!d)return;const k=d.k;if(k<=0)return;const P=e.rpos||e,x=P.x,y=(P.y||0)+1,z=P.z;let L=.035;
  const T=d.tl,add=(px,py,pz,i,f)=>{const q=Math.hypot(px-x,py-y,pz-z);if(q<f)L+=i*Math.pow(1-q/f,1.6)};
  if(d.lum>.02){tmp.set(x-T.position.x,y-T.position.y,z-T.position.z);const q=tmp.length()||1,c=tmp.dot(d.dir)/q;L+=d.lum*d.fl*clamp((c-.86)/.09,0,1)*Math.pow(clamp(1-q/50,0,1),1.5)*.74+(e===this.viewEnt()?.22*d.lum:0)}
  for(const g of d.gens)if(g.on>0)add(g.x,g.y+3,g.z,1.15,24);for(const l of d.pl)if(l.intensity>1)add(l.position.x,l.position.y,l.position.z,Math.min(.8,l.intensity*.03),l.distance*.8);
  if(e.alive&&!e.torchOff&&!e.drop)L+=.10;L=Math.min(1.1,lerp(1,L,k));const u=mat.uniforms;u.tint.value.multiplyScalar(L);if(u.addc)u.addc.value.multiplyScalar(L)},
 drSprites(){const d=this.dr;if(!d)return;for(const e of this.list){if(!e.spr||!e.spr.group.visible)continue;this.drTint(e,e.spr.mat);const D0=e.spr.nmat;const q=e.pos.distanceTo(this.camera.position);D0.opacity=lerp(1,clamp(1.5-q/16,0,1),d.k*(this.teamMode&&e.team===this.me.team?0:1))}
  if(this.zombies)for(const z of this.zombies.values())if(z.kid&&z.P&&z.P.mat&&z.P.mat.uniforms){z.P.mat.color.setRGB(1,1,1);this.drTint({x:z.x,y:z.y,z:z.z,torchOff:1},z.P.mat)}
  for(const m of d.mon){const v=d.vis.get(m.id);if(v&&v.mat&&v.nmat){v.mat.color.setRGB(1,1,1);const o={x:v.px,y:v.py,z:v.pz,alive:true};this.drTint(o,v.mat);v.nmat.opacity=clamp(1.5-v.q/16,0,1)}}},
 // the grab is drawn over everything, like the weapon in your hands. Returns true while it is on
 drScareDraw(dt){const d=this.dr;if(!d||!d.scare)return false;const s=d.scare,ty=s.ty,q=(s.soft?SHOW2:SHOW)[ty],c=this.vmCam,o=s.m.root,S=d.snd,P=d.vmP;dt=Math.min(dt,.1);s.t+=dt;const L=s.len=q.L,t=s.t;if(t>L){this.drScareEnd();return false}
  for(const e=q.cue;e&&s.cu<e.length&&t>=e[s.cu][0];s.cu++)S.at(e[s.cu][1],this.me.pos,e[s.cu][2]);if(!s.yell&&t>=q.yell){s.yell=true;S.scream(ty,s.soft)}
  // the way in and the way out. Nothing blinks: the dark only comes once and goes once
  const a=s.soft?.20:.12,z1=L-(s.soft?.36:.26),z2=L-(s.soft?.20:.16),gone=t>=z2,bk=t<z1?0:gone?1-(t-z2)/(L-z2):(t-z1)/(z2-z1);dw(d,d.sk,'opacity',bk.toFixed(2));if(this.vmModel)this.vmModel.visible=gone;o.visible=!gone;
  const k=clamp(t/a,0,1),B=d.bk;B.visible=!gone;B.material.opacity=k;B.material.depthWrite=k>=1;if(gone){P.intensity=0;s.am=.1;return true}
  const sc=ramp(q.sc,t,1),e=Math.max(.0001,sc-s.sc);s.sc=Math.max(sc,s.sc);SS.soft=s.soft;o.rotation.set(0,0,0);if(!s.on){s.on=1;s.m.update(.0001,SS)}s.m.update(e,SS);if(ty===BRO)d.tele.f=3;   // the chair is the next picture that is drawn, so your card comes in time
  // put what matters in the middle, as far away as the picture needs, wide or tall. One push when it screams, and it settles
  const fov=50,h=Math.tan(fov*Math.PI/360),G=i=>ramp(q.cam,t,i,true),w=Math.max(G(5)/2/h,G(4)/2/(h*(c.aspect||1.7)))*(s.soft||t<q.yell?1:1-.09*Math.exp(-(t-q.yell)*9)*clamp((t-q.yell)/.05,0,1));
  o.rotation.x=G(6);FOC.set(G(1),G(2),G(3)).applyEuler(o.rotation);o.position.set(-FOC.x,-FOC.y,-w-FOC.z);if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix()}
  const l=q.li,g=clamp((t-.04)/(s.soft?.3:.14),0,1);P.color.set(l[0]);P.intensity=l[1]*g;P.position.set(l[2],l[3],l[4]);s.am=l[5]*g;for(const[v,i]of d.vmL)v.intensity=i*s.am;return true},
 drPrompt(me){const d=this.dr;if(!d||!me.alive||me.knocked||me.drop)return null;{const q=this.esPrompt(me);if(q)return q}for(const g of d.gens){if(D(me.pos.x,me.pos.z,g.x,g.z)>2.9||Math.abs(me.pos.y-g.y)>2.4)continue;if(g.on>0)return'Generator running · '+Math.ceil(g.on)+' s of light';if(d.out)return'The generator is dead';return g.p>.01?'Hold to start the generator · '+Math.round(g.p*100)+'%':'Hold to start the generator (loud)'}return this.dmPrompt(me)},
 // out of the match: once in a while you may knock on the walls near whoever you are watching
 drGhost(x,z){const d=this.dr;if(!d||this.role==='client')return;this.drNoise(x,z,30);this.emit({k:'drf',x,y:W.H(x,z)+1,z})},
};
// write to the page only when something changed: every write costs a redraw
function dw(d,e,k,v){const q=d.wr,o=q.get(e)||q.set(e,{}).get(e);if(o[k]!==v){o[k]=v;e.style[k]=v}}
function setTxt(e,v){if(e.textContent!==v)e.textContent=v}
const SS={scare:1,soft:false,st:1,near:1,speed:0,pose:5,look:0,pitch:0,face:0};
// ---- the scares. Times are in seconds. Each has its own rhythm: something stands still, then it happens, then one picture is held.
//  L    how long. The last .26 (soft .36) are the way out: black, and then the island again
//  yell when the scream comes. Before it there is only what is in cue: [second, sound, loudness]
//  sc   [second, second of the model's own scare animation]: where it goes fast and where it stands still
//  cam  [second, x,y,z of what has to be in the middle, how much width and height around it must fit, tilt (+ is from above)]. So it also works on a tall screen
//  li   [colour, strength, x,y,z of the lamp as seen from your eyes, strength of the two even lights]
const SHOW=[
 // Harold: the hood comes down over you. Dark, and a drip. Then the lamp inside opens: nobody
 {L:2.0,yell:1.0,cue:[[.1,'creak',1],[.66,'drip',1]],sc:[[0,0],[.12,0],[.46,.34],[.52,.5],[.90,.64],[1.10,.95],[2.0,1.5]],cam:[[0,0,4.15,.3,1.6,2.4,0],[.12,0,4.15,.3,1.6,2.4,0],[.5,0,4.36,.5,.5,.95,0],[1.0,0,4.36,.5,.5,.95,0],[1.85,0,4.36,.45,.44,.82,0]],li:['#dfeee2',3,.5,.5,.1,.5]},
 // the Hummer: the drum is there at once. Six tenths of nothing. One dent
 {L:1.95,yell:1.05,cue:[[.14,'rip',.5],[1.04,'beat',2]],sc:[[0,0],[.10,0],[.40,.34],[1.02,1.0],[1.10,1.13],[1.60,1.28],[1.95,1.5]],cam:[[0,0,1.25,1.7,2.4,1.9,0],[.10,0,1.25,1.7,2.4,1.9,0],[.42,0,1.28,1.95,1.55,1.3,0],[1.04,0,1.28,1.95,1.45,1.2,0],[1.12,0,1.28,1.95,1.25,1.0,0],[1.8,0,1.28,1.95,1.2,.97,0]],li:['#ffe6c4',4,-.9,.8,-.2,.45]},
 // the Broadcast: one set, one empty chair. Then it is yours
 {L:2.0,yell:.90,cue:[[.16,'snap',.35]],sc:[[0,.5],[.84,.85],[.90,.96],[2.0,1.7]],cam:[[0,-.17,1.27,.25,2.5,1.7,0],[.84,-.17,1.27,.25,2.2,1.5,0],[.98,-.17,1.25,.25,1.6,1.1,0],[1.9,-.17,1.24,.25,1.5,1.0,0]],li:['#9fb8c8',2.2,.8,1,-.3,.4]},
 // the Neighbour: he only stands there, like anybody. Then there are five of him, all at once
 {L:1.8,yell:.62,cue:[[.60,'rip',1]],sc:[[0,0],[.58,.49],[.90,.96],[1.06,1.14],[1.5,1.6],[1.8,1.7]],cam:[[0,0,.95,0,1.9,2.2,0],[.58,0,.97,0,1.8,2.05,0],[.94,0,1.08,0,1.25,1.5,0],[1.7,0,1.10,0,1.15,1.4,0]],li:['#ffe9c8',2,.5,.5,0,.5]},
 // the Tall Child: five buttons, one by one. It opens. A name, and nobody
 {L:2.1,yell:.82,cue:[[.16,'settle',1],[.27,'settle',1],[.38,'settle',1],[.49,'settle',1],[.60,'settle',1]],sc:[[0,0],[.10,.03],[.66,.34],[.78,.5],[1.0,.88],[1.55,1.05],[1.95,1.5],[2.1,1.6]],cam:[[0,0,2.40,.30,1.1,1.5,0],[.12,0,2.40,.30,1.1,1.5,0],[.76,0,2.42,.30,.8,1.15,0],[1.0,0,2.48,.25,.44,.62,0],[2.0,0,2.49,.25,.42,.58,0]],li:['#ffdcae',3.4,.5,.6,0,.55]},
 // the Crawler: the wallpaper comes down. A hole. An eye from a door looks through it
 {L:1.85,yell:.98,cue:[[.1,'rip',1.2],[.62,'skitter',.5]],sc:[[0,.1],[.10,.16],[.27,.34],[.78,.76],[1.06,1.36],[1.85,1.5]],cam:[[0,0,.60,.72,2.1,1.5,0],[.27,0,.58,.72,1.9,1.35,0],[.78,0,.56,.72,1.3,1.0,0],[1.08,0,.54,.74,.5,.50,0],[1.75,0,.54,.74,.46,.46,0]],li:['#fff0cc',3.4,-.5,.5,0,.7]},
 // the Caller: the tent falls on you straight away. Quiet under the cloth. Then its glove comes up, and waves once
 {L:1.95,yell:.94,cue:[[0,'gulp',1.3],[.56,'call',.5]],sc:[[0,.06],[.08,.14],[.34,.34],[.60,.9],[.88,.95],[1.10,1.25],[1.95,2.1]],cam:[[0,0,1.05,1.0,2.0,1.7,0],[.34,0,1.0,1.0,1.9,1.5,0],[.88,0,1.05,1.1,1.5,1.25,0],[1.12,0,1.09,1.5,.5,.60,0],[1.85,0,1.09,1.5,.46,.55,0]],li:['#ffdba6',4,.7,.7,0,1.0]},
 // the Mirror: the longest look of all. Then it turns its back on you
 {L:1.95,yell:1.02,cue:[[.66,'creak',.8]],sc:[[0,0],[.68,.54],[1.14,.95],[1.95,1.4]],cam:[[0,0,.95,0,1.9,2.2,0],[.68,0,.97,0,1.7,1.95,0],[1.14,0,1.0,0,1.5,1.7,0],[1.85,0,1.02,0,1.4,1.6,0]],li:['#bcd0dc',2,.5,.5,0,.5]},
 // the Passenger: a seat. Two arms come round, and the belt clicks
 {L:1.9,yell:.96,cue:[[.5,'scrape',.8],[.94,'pipe',.9]],sc:[[0,0],[.50,.44],[.86,.97],[.96,1.06],[1.9,1.6]],cam:[[0,0,.90,.05,1.5,1.7,0],[.50,0,.95,.05,1.25,1.4,0],[.96,0,.98,.15,1.0,1.06,0],[1.8,0,.98,.15,.95,1.0,0]],li:['#ffe2b8',3.6,-.6,.8,0,.75]},
 // the Usher: his curtain opens and there is the little stage. The big ones come from both sides, two pulls
 {L:2.05,yell:.52,cue:[[1.14,'scrape',1],[1.42,'scrape',1]],sc:[[0,0],[.40,.04],[.62,.31],[1.12,.79],[1.30,1.0],[1.42,1.07],[1.60,1.27],[1.8,1.31],[2.05,1.34]],cam:[[0,0,2.42,.1,1.3,1.8,0],[.40,0,2.48,.1,1.15,1.5,0],[.66,0,2.57,.2,.8,.90,0],[1.9,0,2.58,.2,.62,.74,0]],li:['#ffdf9a',3.2,.5,.6,0,.6]},
 // the Announcer: the bell, and he sits there politely. Then he turns the page over
 {L:2.1,yell:.92,cue:[[.60,'leaves',1.4]],sc:[[0,0],[.60,.49],[.94,.87],[1.72,1.2],[2.0,1.6],[2.1,1.62]],cam:[[0,0,1.62,.3,1.7,2.0,0],[.60,0,1.66,.3,1.5,1.75,0],[.96,0,1.62,.34,1.12,1.38,0],[1.72,0,1.62,.34,1.05,1.3,0],[2.0,0,1.63,.5,.7,.8,0]],li:['#ffd9a0',3.2,.6,.6,0,.55]}];
// the soft ones: another action of the same thing, slower, and nothing jumps
const SHOW2=[
 {yell:.3,cam:[[0,.16,4.02,.2,1.3,1.75,-.16],[1.3,.20,3.92,.2,1.2,1.6,-.16]],li:['#dfeee2',3.4,-.4,.2,0,.8]},
 {yell:9,cue:[[.28,'beat',1],[.48,'beat',1],[.68,'beat',1]],cam:[[0,0,1.22,1.4,1.9,1.6,0],[1.3,0,1.22,1.4,1.8,1.5,0]],li:['#ffe6c4',3.4,-.9,.8,-.2,.65]},
 {yell:.3,cam:[[0,-.17,1.27,.25,2.1,1.5,0],[1.3,-.17,1.26,.25,1.7,1.2,0]],li:['#9fb8c8',2,.8,1,-.3,.5]},
 {yell:.3,cam:[[0,0,.95,0,2.0,2.2,0],[1.3,0,.95,0,2.0,2.2,0]],li:['#ffe9c8',2,.5,.5,0,.6]},
 {yell:.3,cam:[[0,0,2.34,.1,.95,1.2,0],[1.3,0,2.38,.1,.8,.95,0]],li:['#ffdcae',3.2,.5,.6,0,.75]},
 {yell:.3,cam:[[0,0,.52,.6,1.3,1.05,-.1],[.45,0,.52,.6,1.3,1.05,-.1],[1.3,0,1.5,.1,1.7,1.5,-.1]],li:['#fff0cc',3.4,-.5,.5,0,.8]},
 {yell:.3,cam:[[0,0,.85,-.05,1.7,1.7,.15],[1.3,0,.55,0,1.8,1.6,.25]],li:['#ffdba6',3.6,.6,.7,0,.9]},
 {yell:.3,cam:[[0,0,.95,0,2.0,2.2,0],[1.3,0,.95,0,2.0,2.2,0]],li:['#bcd0dc',2,.5,.5,0,.6]},
 {yell:.3,cue:[[.54,'pipe',.5]],cam:[[0,0,.95,.05,1.3,1.4,0],[1.3,0,1.0,.05,1.1,1.2,0]],li:['#ffe2b8',3.2,-.6,.8,0,.85]},
 {yell:.3,cam:[[0,.05,2.25,.2,1.5,1.7,0],[1.3,.12,2.25,.2,1.4,1.6,0]],li:['#ffdf9a',3,.5,.6,0,.7]},
 {yell:9,cue:[[.3,'leaves',1]],cam:[[0,0,1.66,.3,1.5,1.75,0],[.25,0,1.66,.3,1.5,1.75,0],[1.0,0,1.43,.72,1.05,1.15,1.0],[1.3,0,1.43,.72,1.0,1.1,1.0]],li:['#ffd9a0',3,.5,.7,0,.7]}];
for(const q of SHOW2){q.L=1.45;q.sc=[[0,0],[.14,0],[1.1,1.05],[1.45,1.15]]}SHOW2[NEI].sc=[[0,0],[.14,0],[.50,.44],[1.10,.84],[1.45,.9]];
// the value of row i at second t, with soft corners (ease) or straight
const ramp=(K,t,i,ease)=>{let k=1;while(k<K.length-1&&K[k][0]<t)k++;const a=K[k-1],b=K[k];let u=clamp((t-a[0])/Math.max(.001,b[0]-a[0]),0,1);if(ease)u=u*u*(3-2*u);return a[i]+(b[i]-a[i])*u};
const FOC=new THREE.Vector3();
const freeMaps=o=>o.traverse(q=>{const m=q.material;if(m&&m.map){m.map.dispose();m.dispose()}});
const NIGHT=new THREE.Color('#8fa4d6'),NIGHTG=new THREE.Color('#20242e'),NFOG=new THREE.Color('#05070a'),UP=new THREE.Vector3(0,1,0);
// an old yard generator with a work light on a mast
function makeGen(){const g=new THREE.Group(),L=c=>new THREE.MeshLambertMaterial({color:c}),B=(c,w,h,d,x,y,z,p=g)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),L(c));m.position.set(x,y,z);p.add(m);return m},Y=(c,r,h,x,y,z,rx=0,rz=0,p=g)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),L(c));m.position.set(x,y,z);m.rotation.set(rx,0,rz);p.add(m);return m};
 const e=new THREE.Group();g.add(e);B('#6b2418',1.7,.75,.9,0,.68,0,e);B('#4d1a12',1.78,.08,.98,0,1.08,0,e);B('#2a2c30',.06,.5,.7,.87,.66,0,e);for(let i=0;i<5;i++)B('#15171a',.03,.05,.6,.90,.48+i*.09,0,e);Y('#3a3d42',.17,.5,-.45,1.24,.1,0,1.571,e);Y('#22252a',.05,.7,-.75,1.45,-.25,0,0,e);B('#c9b04a',.5,.28,.03,-.2,.74,.46,e);B('#14161a',.42,.2,.02,-.2,.74,.48,e);
 for(const x of[-.75,.75])B('#25282d',.1,.1,1.1,x,.12,0);for(const z of[-.42,.42])B('#25282d',1.7,.08,.08,0,.2,z);Y('#4a4d53',.045,3.2,.98,1.6,-.45);B('#33363c',1.0,.09,.12,.98,3.2,-.45);
 for(const s of[-1,1]){const b=B('#25282d',.36,.28,.18,.98+s*.34,3.12,-.36);b.rotation.x=.5}
 const bulb=new THREE.Group();for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.3,.22,.04),new THREE.MeshBasicMaterial({color:'#fff2cf',fog:false}));m.position.set(.98+s*.34,3.08,-.26);m.rotation.x=.5;bulb.add(m)}bulb.visible=false;g.add(bulb);
 const cone=new THREE.Mesh(new THREE.CylinderGeometry(.35,LAMP*.55,3.1,24,1,true),new THREE.MeshBasicMaterial({color:'#ffdfa8',transparent:true,opacity:.045,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));cone.position.set(.98,1.6,-.4);cone.visible=false;g.add(cone);
 bakeGroup(e);{const s=new THREE.Group();for(const c of[...g.children])if(c!==e&&c!==bulb&&c!==cone)s.add(c);g.add(s);bakeGroup(s)}
 const led=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:'#5a0d0d',fog:false}));led.position.set(-.2,.92,.49);e.add(led);g.userData={bulb,cone,led,eng:e};return g}
