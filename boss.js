// v120: the Kraken, the boss of every match that has a storm. When the second circle has closed it breaks through the square in the middle of the map.
// The storm and the sea wait until the fight is over. The host picks the attacks and does all the damage; an attack is one event with numbers in it, and every
// machine plays it from its own clock, so everybody sees the same tentacle come down at the same moment.
//   slam   an arm on a line      sweep  an arm round the whole square, jump over it      wave   rings along the ground, jump over them
//   ink    lobbed at people      grab   out of the ground under your feet                beam   the eye burns a line     inhale  it pulls everybody in and bites
// The eye is the weak spot. At two thirds and at one third of its health it falls over for a moment and takes more damage, then it gets angrier.
// Bots join the fight, get out of the way of what they can see coming, and mostly leave each other alone while it lasts.
import * as THREE from 'three';
import * as W from './world.js';
import * as NAV from './botnav.js';
import {weatherCut} from './weather.js';
import {WEAPONS,ITEMS,clamp,lerp} from './data.js';
import {Arm,POSE,KU,makeHead,makeCrater,makeCracks} from './kraken.js';
import {BossFilm,BLEN} from './bossfilm.js';
const R=Math.random,TAU=6.28318,V=(x,y,z)=>new THREE.Vector3(x,y,z),D=(a,b,c,d)=>Math.sqrt((a-c)*(a-c)+(b-d)*(b-d));
export const KA={x:16,z:32,r:10.4,hit:8.5},KW=-62;
const MODES=new Set(['br','chaos','rogue','classes','melee']);
const WARN=8,LIMIT=150,EYE_Y=8.4,HEAD_Y=7.4,ARML=27;
export const BW=WEAPONS.findIndex(w=>w.abyss);
const CSS=`#krBar{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translate(-50%,-140%);width:min(54vw,560px);z-index:3;pointer-events:none;transition:transform .5s cubic-bezier(.2,1.2,.3,1);font-family:var(--disp,Arial)}
#krBar.on{transform:translate(-50%,0)}#krBar .n{display:flex;justify-content:space-between;align-items:baseline;margin:0 4px 4px;color:#fff;font-weight:900;font-size:clamp(13px,1.9vw,19px);letter-spacing:.5px;text-shadow:0 2px 0 rgba(0,0,0,.55)}
#krBar .n small{font-weight:800;font-size:.72em;color:#ffd7a0}#krBar .b{position:relative;height:clamp(12px,1.9vh,17px);border-radius:9px;background:rgba(10,6,22,.78);box-shadow:0 0 0 2px rgba(255,255,255,.16),0 3px 14px rgba(0,0,0,.4);overflow:hidden}
#krBar .w,#krBar .f{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:0 50%}#krBar .w{background:#fff;opacity:.85}#krBar .f{background:linear-gradient(180deg,#c98bff,#7a2ae0 60%,#4d15a8)}#krBar.p2 .f{background:linear-gradient(180deg,#ff9ad8,#e02a9a 60%,#97125f)}#krBar.p3 .f{background:linear-gradient(180deg,#ffb27a,#ff4a2a 60%,#a81510)}
#krBar u{position:absolute;top:0;bottom:0;width:2px;background:rgba(255,255,255,.75)}#krBar.st .b{box-shadow:0 0 0 2px #ffe14a,0 0 22px #ffb21e}
#krTop{position:fixed;left:50%;top:22vh;transform:translateX(-50%);z-index:4;pointer-events:none;color:#fff;font-family:var(--disp,Arial);text-align:center;background:rgba(14,8,34,.82);border-radius:16px;padding:12px 22px;display:none;min-width:min(74vw,330px)}
#krTop.on{display:block;animation:krIn .5s cubic-bezier(.2,1.4,.4,1)}@keyframes krIn{from{opacity:0;transform:translateX(-50%) scale(.8)}}#krTop h4{margin:0 0 6px;font-size:18px;color:#ffd23d}#krTop div{display:flex;justify-content:space-between;gap:24px;font-weight:800;font-size:15px;line-height:1.7}#krTop div.me{color:#8ff0ff}
body.kr-on #hud #announce{top:27%}body.filming #krBar,body.filming #krTop,#bigmap[style*=flex]~#krBar{visibility:hidden}
@media(max-width:1000px){#krBar{width:min(40vw,420px)}}@media(orientation:portrait){#krBar{width:62vw;top:calc(64px + env(safe-area-inset-top))}}`;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},ease=x=>1-Math.pow(1-clamp(x,0,1),3);
const segD=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1),0,1);return D(px,pz,ax+dx*t,az+dz*t)};
const angd=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
// how long each attack lasts, from the first warning to the last bit of it, and when it starts to hurt
const AT={slam:{w:1.15,d:2.5},sweep:{w:1.25,d:4.1},wave:{w:.75,d:4.6},ink:{w:0,d:3.4},grab:{w:1.05,d:2.7},beam:{w:1.35,d:3.7},inhale:{w:.7,d:4.2}};

export const bossMethods={
 krSetup(){this.krClear();this.kr={on:MODES.has(this.gm)&&this.list.length>=8&&!this.app.training,st:'wait',t:0,hp:1,max:1,acts:[],dmg:new Map(),y:W.H(KA.x,KA.z),ph:1,yaw:Math.PI/2,sh:1,id:0};KU.uRage.value=0;KU.uDim.value=1;KU.uHurt.value=0},
 krClear(){const K=this.kr;if(K){for(const a of K.acts)this.krActEnd(a);if(K.film)K.film.end();if(K.g){this.scene.remove(K.g);K.g.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();if(o.material)o.material.dispose()})}}this.kr=null;document.body.classList.remove('kr-on');for(const id of['krBar','krTop']){const e=document.getElementById(id);if(e)e.classList.remove('on')}},
 // the storm asks: is it time? Returns true when the sea has to wait
 krOnMap(){const K=this.kr;return!!K&&(K.st==='warn'||K.st==='fight'||K.st==='film')},
 krDue(){const K=this.kr;if(!K||!K.on||K.st!=='wait'||this.storm.phase!==1||this.over)return false;if(this.aliveCount()<7||this.finState&&this.finState.done)return false;this.emit({k:'kr',a:'warn'});
  // something to fight it with: four crates come down round the square
  const a0=R()*TAU;for(let i=0;i<4;i++){const a=a0+i*TAU/4,x=Math.round(KA.x+Math.cos(a)*31),z=Math.round(KA.z+Math.sin(a)*31);if(W.H(x,z)<W.FLOOD.y)continue;const id=this.nextLootId++;this.supplies.push({id,x,z,t0:this.t,y0:90,landed:false,host:true});this.outEvents.push({k:'sd',id,x,z,y0:90})}
  return true},
 get krBusy(){const K=this.kr;return !!K&&K.st!=='wait'&&K.st!=='over'},
 // the circles before it must keep the square inside
 krZoneOk(x,z,r,ph){const K=this.kr;return !K||!K.on||K.st!=='wait'||ph>1||D(x,z,KA.x,KA.z)<(ph===0?r-92:r-56)},
 // ---------------------------------------------------------------- the set
 krBuild(){const K=this.kr;if(K.g)return;const S=this.app.settings,lo=K.lo=S.quality==='Low'||S.quality==='Auto'&&!!this.app.mobile||!!(this.app.deviceTier&&this.app.deviceTier()===0),sh=!lo&&S.shadows!=='Off';
  if(!this.krCss){this.krCss=1;const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s)}
  const g=K.g=new THREE.Group();this.scene.add(g);const y=K.y;K.head=makeHead(lo,sh);K.head.g.rotation.order='YXZ';K.head.g.position.set(KA.x,y-26,KA.z);g.add(K.head.g);K.crater=makeCrater(lo,KA.r);K.crater.position.set(KA.x,y,KA.z);K.crater.visible=false;g.add(K.crater);K.cracks=makeCracks(30);K.cracks.position.set(KA.x,y+.12,KA.z);g.add(K.cracks);
  K.arms=[];for(let i=0;i<8;i++){const a=new Arm(1.75,lo,sh);a.an=i/8*TAU+.39;a.b={x:0,y,z:0};a.h=14+(i*37%5);a.busy=0;K.arms.push(a);g.add(a.m)}K.free=[];for(let i=0;i<3;i++){const a=new Arm(.95,lo,false);a.b={x:0,y,z:0};K.free.push(a);g.add(a.m)}
  for(const a of[...K.arms,...K.free]){POSE.hide(a,this.krBase(a),a.an||0);a.snap();a.step(0,0)}K.gy=(x,z)=>Math.max(W.H(x,z),W.FLOOD.y);
  K.light=new THREE.PointLight('#8a5cff',0,60,1.5);K.light.position.set(KA.x,y+9,KA.z);g.add(K.light);
  K.z={boss:true,id:-6000,x:KA.x,y,z:KA.z,st:'on',ty:'kraken'};K.prox={id:-6000,pos:V(0,y,0),vel:V(0,0,0),alive:true,drop:null,knocked:false,crouch:false,sprinting:false,sh:0,ts:0,maxHp:100,hp:60,lastHit:-99,lastShotAt:-99,team:-6,isBoss:true,inv:[null,null,null,null,null,null],cur:0,cdef:{id:'kraken'}};
  // everything is drawn once now, eight seconds early, so that nothing stutters when it comes up
  try{K.crater.visible=true;const v=[...K.arms,...K.free].map(a=>[a.m,a.m.visible]);for(const[m]of v)m.visible=true;this.renderer.compile(g,this.camera,this.scene);for(const[m,q]of v)m.visible=q;K.crater.visible=false}catch(e){}
  if(!document.getElementById('krBar')){const b=document.createElement('div');b.id='krBar';b.innerHTML='<div class="n"><span>The Kraken</span><small></small></div><div class="b"><div class="w"></div><div class="f"></div><u style="left:33.3%"></u><u style="left:66.6%"></u></div>';document.body.appendChild(b);const t=document.createElement('div');t.id='krTop';document.body.appendChild(t)}
  K.bar=document.getElementById('krBar');K.top=document.getElementById('krTop')},
 krBase(a){const K=this.kr;a.b.x=KA.x+Math.cos(a.an||0)*(KA.r-2.2);a.b.z=KA.z+Math.sin(a.an||0)*(KA.r-2.2);a.b.y=K.y;return a.b},
 // ---------------------------------------------------------------- events, on every machine
 krEvent(ev){const K=this.kr;if(!K)return;const au=this.audio,near=this.me&&D(this.me.pos.x,this.me.pos.z,KA.x,KA.z);
  switch(ev.a){
   case'warn':K.st='warn';K.t=0;this.krBuild();if(this.wxS)weatherCut(this.wxS,this.t,'storm',7,240);au.play('kraken',null,.7);au.play('boom',null,.6);this.hud.announce('Something is moving under the middle of the map','#d9a6ff');break;
   case'film':K.st='film';K.t=0;K.max=ev.hp;K.hp=ev.hp;K.job={k:'in',t:0,dt:0};this.krShatter();break;
   case'atk':{const a=Object.assign({t:0,hit:new Set(),n:0},ev.d);a.T=AT[a.k];K.acts.push(a);this.krActStart(a);break}
   case'hp':K.hp=ev.hp;if(ev.t!==undefined)K.tgt=ev.t;break;
   case'h':{K.hurt=1;const own=ev.by===this.myId;this.fx.burst(ev.x,ev.y,ev.z,ev.h?14:7,ev.h?7:4,ev.h?'#ffd23d':ev.r?'#ff9ad8':'#b48cff',.4,8);if(own){this.hud.hitmarker(false,!!ev.h);au.play(ev.h?'head':'hit');K.mine=(K.mine||0)+ev.d;this.me.dmgDealt=(this.me.dmgDealt||0)+ev.d;if(this.settings.dmgNumbers)this.hud.dmgNumber(V(ev.x,ev.y,ev.z),ev.d,!!ev.h,this)}break}
   case'stun':K.stun=5;K.ph=ev.p;for(const a of K.acts.splice(0))this.krActEnd(a);K.hot=K.jaw=K.suck=0;K.aim=null;au.play('kraken',null,1);au.play('dlBoom',null,1);this.view.shake=Math.min(1,this.view.shake+.7);this.hud.announce('It is stunned! Hit the eye!','#ffe14a');this.fx.ring(V(KA.x,K.y+1,KA.z),26,'#ffe14a',.8);break;
   case'rage':{au.play('kraken',null,1.2);au.play('titan',null,1);this.view.shake=1;K.roar=1.8;this.wxFlash=Math.max(this.wxFlash||0,.6);const P=V(KA.x,K.y+.6,KA.z);for(let i=0;i<3;i++)this.fx.ring(P,16+i*10,i%2?'#ff5a3a':'#ff9ad8',.6+i*.2);this.hud.announce(K.ph>=3?'The Kraken is furious!':'The Kraken is getting angry','#ff7a5a');break}
   case'die':K.st='dfilm';K.t=0;K.hp=0;for(const a of K.acts.splice(0))this.krActEnd(a);K.top5=ev.top;K.job={k:'out',t:0,dt:0,top:ev.top,by:ev.by};this.krPaid=false;break;
   case'gone':K.st='leave';K.t=0;for(const a of K.acts.splice(0))this.krActEnd(a);au.play('kraken',null,1);this.hud.announce('The Kraken got away. The storm is moving again','#d9a6ff');break}},
 // the square breaks up: buildings close by come down with it
 krShatter(){const K=this.kr;W.clearDecor(KA.x,KA.z,43);if(this.role!=='client'){this.structBlast(KA.x,K.y,KA.z,17,900);this.carBlast(KA.x,K.y+1,KA.z,18,400);
   for(const e of this.list){if(!e.alive||e.drop)continue;const d=D(e.pos.x,e.pos.z,KA.x,KA.z);if(d<KA.r+5){const an=Math.atan2(e.pos.z-KA.z,e.pos.x-KA.x);this.emit({k:'st',i:e.id,s:'warp',x:KA.x+Math.cos(an)*(KA.r+7),y:K.gy(KA.x+Math.cos(an)*(KA.r+7),KA.z+Math.sin(an)*(KA.r+7))+.1,z:KA.z+Math.sin(an)*(KA.r+7)},e.id)}}}},
 // while a film runs the match stands still, on every machine. Returns the time the match may use
 krSlow(dt){const K=this.kr;if(!K||!K.job)return dt;const J=K.job;J.t+=dt;J.dt+=dt;if(J.t<BLEN[J.k])return dt*.004;
  K.job=null;this.filmOn(false);if(J.k==='in'){K.st='fight';K.t=0;K.next=2.2;K.roar=0;this.hud.announce('Defeat the Kraken together!','#ffd23d')}else this.krLoot();return dt},
 krFilm(){const K=this.kr,J=K&&K.job;if(!J){if(K&&K.film){K.film.end();K.film=null}return false}
  try{if(!K.film||K.film.J!==J){if(K.film)K.film.end();if(this.replay)this.endReplay();K.film=new BossFilm(this,J,K)}this.filmOn(true);const dt=J.dt;J.dt=0;K.film.draw(Math.min(J.t,BLEN[J.k]-.001),dt);this.sky.position.copy(this.camera.position);this.renderWorld(this.camera,null);return true}catch(e){console.error(e);J.t=99;return false}},
 // ---------------------------------------------------------------- host
 krHost(dt){const K=this.kr;if(!K||K.st==='wait'||K.st==='over'||K.job)return;if(this.over){return}
  if(K.st==='warn'){if(K.t>=WARN&&!(this.finState&&this.finState.film)&&!(this.duels&&this.duels.length&&K.t<WARN+12)){let n=0;for(const e of this.list)if(e.alive)n++;this.emit({k:'kr',a:'film',hp:Math.round((this.diff==='Hard'?1.25:this.diff==='Easy'?.75:1)*(this.gm==='melee'?.6:1)*(1900+330*n))})}return}
  if(K.st!=='fight')return;
  K.hpT=(K.hpT||0)-dt;if(K.hpT<=0){K.hpT=.2;this.emit({k:'kr',a:'hp',hp:Math.round(K.hp),t:K.tgt})}
  K.lone=this.krPrey().length?0:(K.lone||0)+dt;if(K.t>LIMIT||K.lone>14&&K.t>25){this.emit({k:'kr',a:'gone'});this.krFree(3);return}
  if(K.stun>0){K.wasSt=1;return}if(K.wasSt){K.wasSt=0;K.next=2.4;this.emit({k:'kr',a:'rage'});for(const e of this.list){if(!e.alive||e.drop)continue;const d=D(e.pos.x,e.pos.z,KA.x,KA.z);if(d<26){const q=15*(1-d/34);this.emit({k:'st',i:e.id,s:'kb',vx:(e.pos.x-KA.x)/d*q,vy:6,vz:(e.pos.z-KA.z)/d*q},e.id)}}this.krAtk({k:'wave',n:K.ph,w:.9});return}
  K.tgT=(K.tgT||0)-dt;const C=this.krPrey();if(K.tgT<=0||!C.some(e=>e.id===K.tgt)){K.tgT=3+R()*3;let b=null,bs=-1;for(const e of C){const s=R()+(K.dmg.get(e.id)||0)/K.max*2.5+(D(e.pos.x,e.pos.z,KA.x,KA.z)<30?.4:0);if(s>bs){bs=s;b=e}}K.tgt=b?b.id:-1}
  K.next-=dt;if(K.next>0||!C.length)return;const T=this.ents.get(K.tgt)||C[0],p=K.ph,big=K.acts.some(a=>a.k==='sweep'||a.k==='inhale'||a.k==='wave');
  const pool=[['slam',4],['ink',2.4],['sweep',big?0:2],['grab',p>1?3:0],['beam',p>1&&!K.acts.some(a=>a.k==='beam')?3:0],['inhale',p>2&&!big?2.6:0],['wave',p>1&&!big?1.6:0],['bolts',p>2?1.6:0]].filter(q=>q[0]!==K.last);let s=pool.reduce((a,q)=>a+q[1],0)*R(),k=pool[0][0];for(const q of pool){s-=q[1];if(s<=0){k=q[0];break}}K.last=k;
  K.next=(p===1?3.1:p===2?2.5:1.9)*(.85+R()*.3)*({sweep:1.35,inhale:1.7,beam:1.15}[k]||1);
  const lead=(e,q)=>[e.pos.x+e.vel.x*q,e.pos.z+e.vel.z*q],pick=()=>C[R()*C.length|0];
  if(k==='slam'){const n=p===1?1+(R()<.35):p===2?2:3;for(let i=0;i<n;i++){const e=i?pick():T,[x,z]=lead(e,.45);this.krAtk({k:'slam',an:Math.atan2(z-KA.z,x-KA.x)+(i&&e===T?(i%2?.5:-.5):0),dl:i*.32})}}
  else if(k==='ink'){const n=3+p*2,L=[];for(let i=0;i<n;i++){const e=i%2?pick():T,[x,z]=lead(e,.6),a=R()*TAU,r=i<2?0:R()*7;L.push([Math.round((x+Math.cos(a)*r)*10)/10,Math.round((z+Math.sin(a)*r)*10)/10,Math.round((1.25+i*.14)*100)/100])}this.krAtk({k:'ink',L})}
  else if(k==='sweep')this.krAtk({k:'sweep',an:R()*TAU,s:R()<.5?1:-1});
  else if(k==='grab'){const L=[];for(let i=0;i<Math.min(3,p);i++){const e=i?pick():T,[x,z]=lead(e,.3);if(D(x,z,KA.x,KA.z)>KA.r+2)L.push([x,z])}if(L.length)this.krAtk({k:'grab',L});else K.next=.4}
  else if(k==='beam'){const[x,z]=lead(T,.4),a=Math.atan2(z-KA.z,x-KA.x),d=Math.max(15,D(x,z,KA.x,KA.z)),s=R()<.5?1:-1,w=13/d;this.krAtk({k:'beam',a0:a-w*s,a1:a+w*s,d})}
  else if(k==='wave')this.krAtk({k:'wave',n:p});
  else if(k==='inhale')this.krAtk({k:'inhale'});
  else for(let i=0;i<4;i++){const e=pick(),[x,z]=lead(e,.5),w=1.6+i*.35;this.emit({k:'chaos',m:'',x,z,r:3.5,t:w});this.chaosQ.push({t:w,go:()=>{this.emit({k:'bolt',x,z});this.chaosBoom(x,z,3.5,34,-23)}})}},
 krPrey(){return this.list.filter(e=>e.alive&&!e.drop&&!e.knocked&&!e.duel&&!(e.car>=0&&false)&&D(e.pos.x,e.pos.z,KA.x,KA.z)<72)},
 krAtk(d){for(const k in d)if(typeof d[k]==='number')d[k]=Math.round(d[k]*1000)/1000;this.emit({k:'kr',a:'atk',d})},
 krFree(wait){const s=this.storm;if(s.state==='wait')s.t=Math.max(s.t,wait);this.floodAfterCircle()},
 krHit(e,a,x,z,vx,vy,vz){this.damage(e,a*(e.bot?.62:1),null,KW,false,[e.pos.x,e.pos.y+1,e.pos.z]);if(e.alive&&(vx||vy||vz))this.emit({k:'st',i:e.id,s:'kb',vx,vy,vz},e.id)},
 // bullets, blades and blasts against it (host). It answers the same questions a zombie does
 krRay(ox,oy,oz,dx,dy,dz,bt){const K=this.kr;if(!K||K.st!=='fight')return null;const cx=KA.x-ox,cy=K.y+9-oy,cz=KA.z-oz,b=cx*dx+cy*dy+cz*dz,q=cx*cx+cy*cy+cz*cz-b*b;if(q>42*42||b<-42)return null;let r=null;
  const E=K.eyeP;if(E){const ex=E.x-ox,ey=E.y-oy,ez=E.z-oz,c=ex*dx+ey*dy+ez*dz,m=ex*ex+ey*ey+ez*ez-c*c;if(m<3.1*3.1){const t=c-Math.sqrt(9.6-m);if(t>0&&t<bt+.6&&K.lid>.25){return{z:K.z,t:Math.min(t,bt-.01),head:true}}}}
  const sph=(x,y,z,rr)=>{const ex=x-ox,ey=y-oy,ez=z-oz,c=ex*dx+ey*dy+ez*dz,m=ex*ex+ey*ey+ez*ez-c*c;if(m>rr*rr)return;const t=c-Math.sqrt(rr*rr-m);if(t>0&&t<bt){bt=t;r={z:K.z,t,head:false}}};
  const H=K.head.g.position;sph(H.x,H.y-1.5,H.z,8.6);sph(H.x,H.y+5.5,H.z-1,6.4);
  for(const a of[...K.arms,...K.free]){if(!a.m.visible)continue;for(let i=1;i<11;i++){const p=a.P[i],n=a.P[i+1];if(p.y<K.y-1)continue;const rr=a.u.uR.value*(1.05-i/12);sph(p.x,p.y,p.z,rr);sph((p.x+n.x)/2,(p.y+n.y)/2,(p.z+n.z)/2,rr)}}
  if(r)r.arm=1;return r},
 krHurt(amount,by,wid,head,p){const K=this.kr;if(!K||K.st!=='fight'||this.role==='client'||!(amount>0))return;if(by&&by.bot)amount*=.8;if(K.stun>0)amount*=1.6;else if(K.acts.some(a=>a.k==='inhale'))amount*=1.3;amount=Math.min(amount,K.hp);
  // never past a threshold in one blow
  const lim=K.max*(K.ph===1?2/3:K.ph===2?1/3:0);let nx=K.hp-amount,cross=false;if(K.ph<3&&nx<=lim){nx=lim;cross=true;amount=K.hp-nx}K.hp=nx;if(by)K.dmg.set(by.id,(K.dmg.get(by.id)||0)+amount);
  const E=K.eyeP||KA,q=p||[E.x,E.y,E.z];if(amount>=1)this.emit({k:'kr',a:'h',d:Math.round(amount),h:head?1:0,r:K.stun>0?1:0,by:by?by.id:-1,x:q[0],y:q[1],z:q[2]});
  if(cross){this.emit({k:'kr',a:'stun',p:K.ph+1});return}
  if(K.hp<=.5){const top=[...K.dmg].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([i,d])=>[i,Math.round(d)]);this.emit({k:'kr',a:'die',by:by?by.id:-1,top,all:[...K.dmg].map(q=>q[0])})}},
 krBlast(x,z,r,dmg,by,wid){const K=this.kr;if(!K||K.st!=='fight'||dmg<=0)return;const d=D(x,z,KA.x,KA.z);if(d>KA.hit+r+1)return;const u=(x-KA.x)/(d||1),v=(z-KA.z)/(d||1);this.krHurt(dmg*(1-.4*clamp((d-KA.hit)/(r+1),0,1)),by,wid,false,[KA.x+u*KA.hit,K.y+3,KA.z+v*KA.hit])},
 krMelee(x,y,z,fx,fz,reach,dmg,by,wid){const K=this.kr;if(!K||K.st!=='fight')return false;let q=null;const dx=KA.x-x,dz=KA.z-z,d=Math.hypot(dx,dz);if(d<KA.r+reach+1.4&&(dx*fx+dz*fz)/(d||1)>.35)q=[x+dx/d*reach,y+.6,z+dz/d*reach];
  else for(const a of[...K.arms,...K.free]){if(!a.m.visible)continue;for(let i=1;i<12&&!q;i++){const p=a.P[i];if(Math.abs(p.y-y)<2.6&&D(p.x,p.z,x,z)<reach+1.6&&((p.x-x)*fx+(p.z-z)*fz)>-.5)q=[p.x,p.y,p.z]}if(q)break}
  if(!q)return false;this.krHurt(dmg*1.35,by,wid,false,q);return true},
 // ---------------------------------------------------------------- the attacks, drawn by everybody and judged by the host
 krStrip(ax,az,bx,bz,w,c='#ff4a5a'){const n=14,p=[],ix=[],uv=[],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w;for(let i=0;i<=n;i++){const t=i/n;for(const s of[-1,1]){const x=ax+dx*t+nx*s,z=az+dz*t+nz*s;p.push(x,this.kr.gy(x,z)+.22,z);uv.push(s*.5+.5,t)}if(i<n){const o=i*2;ix.push(o,o+1,o+2,o+1,o+3,o+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);
  const m=new THREE.Mesh(g,this.krWarnM(c));this.kr.g.add(m);return m},
 krWarnM(c,ring=0){return new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)},k:{value:0},uT:KU.uT},transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:ring?'uniform vec3 c;uniform float k,uT;varying vec2 v;void main(){float r=length(v-.5)*2.;float e=smoothstep(.90,.93,r)*(1.-smoothstep(.985,1.,r));float f=(1.-smoothstep(k-.02,k,r))*.30;gl_FragColor=vec4(c*(1.+e),max(e*.95,f+.10*step(r,1.)));\n#include <colorspace_fragment>\n}':'uniform vec3 c;uniform float k,uT;varying vec2 v;void main(){float x=abs(v.x-.5)*2.;float e=smoothstep(.86,.92,x);float f=step(v.y,k)*.30;float ch=step(.72,fract(v.y*7.-uT*2.2+x*.55))*.16;gl_FragColor=vec4(c*(1.+e),max(e*.9,f+.12+ch));\n#include <colorspace_fragment>\n}'})},
 krDisc(x,z,r,c='#ff4a5a'){const m=new THREE.Mesh(new THREE.CircleGeometry(r,36),this.krWarnM(c,1));m.rotation.x=-Math.PI/2;m.position.set(x,this.kr.gy(x,z)+.24,z);this.kr.g.add(m);return m},
 krFreeArm(an){const K=this.kr;let b=null,bd=9;for(const a of K.arms){if(a.busy>0)continue;const d=Math.abs(angd(a.an,an));if(d<bd){bd=d;b=a}}return b},
 krActStart(a){const K=this.kr,au=this.audio;a.o=[];if(a.dl)a.t=-a.dl;a.w=a.w||a.T.w;const P=V(KA.x,K.y+4,KA.z);
  if(a.k==='slam'){a.arm=this.krFreeArm(a.an);if(a.arm){a.arm.busy=a.T.d;a.arm.an=a.an}const c=Math.cos(a.an),s=Math.sin(a.an);a.bx=KA.x+c*(KA.r-1);a.bz=KA.z+s*(KA.r-1);a.ex=KA.x+c*(KA.r+ARML);a.ez=KA.z+s*(KA.r+ARML);a.m=this.krStrip(a.bx,a.bz,a.ex,a.ez,2.7);a.o.push(a.m);a.m.visible=!a.dl;au.play('dlWhoosh',P,.8)}
  else if(a.k==='sweep'){a.arm=this.krFreeArm(a.an)||K.arms[0];a.arm.busy=a.T.d;a.arm.an=a.an;const m=new THREE.Mesh(new THREE.RingGeometry(KA.r,KA.r+ARML,72,1),this.krWarnM('#ffb01e',1));m.rotation.x=-Math.PI/2;m.position.set(KA.x,K.y+.26,KA.z);K.g.add(m);a.m=m;a.o.push(m);au.play('horn',P,.8);if(this.me&&this.me.alive&&D(this.me.pos.x,this.me.pos.z,KA.x,KA.z)<44)this.hud.announce('Jump over the arm!','#ffd23d')}
  else if(a.k==='wave'){a.rs=[];for(let i=0;i<(a.n||1);i++){const m=new THREE.Mesh(waveG(K.lo),waveM());m.position.set(KA.x,K.y,KA.z);m.visible=false;K.g.add(m);a.rs.push(m);a.o.push(m)}if(this.me&&this.me.alive&&D(this.me.pos.x,this.me.pos.z,KA.x,KA.z)<48)this.hud.announce('Jump over the waves!','#7fe4ff')}
  else if(a.k==='ink'){K.roar=Math.max(K.roar||0,.9);au.play('squish',P,1.4);a.b=a.L.map(q=>{const m=this.krDisc(q[0],q[1],3.4,'#b03aff');const s=new THREE.Mesh(INKG,INKM());s.visible=false;K.g.add(s);a.o.push(m,s);return{m,s,x:q[0],z:q[1],t:q[2],y:K.gy(q[0],q[1])}})}
  else if(a.k==='grab'){a.b=a.L.map((q,i)=>{const m=this.krDisc(q[0],q[1],2.5,'#ff3a8a');a.o.push(m);const f=K.free[i%3];f.b.x=q[0];f.b.z=q[1];f.b.y=K.gy(q[0],q[1]);f.act=a;return{m,f,x:q[0],z:q[1]}});au.play('boom',P,.5)}
  else if(a.k==='beam'){const p=t=>{const q=lerp(a.a0,a.a1,t);return[KA.x+Math.cos(q)*a.d,KA.z+Math.sin(q)*a.d]};a.p=p;const A=p(0),B=p(1);a.m=this.krStrip(A[0],A[1],B[0],B[1],2.2,'#ff7a1e');a.o.push(a.m);a.bm=beamMesh();a.bm.visible=false;K.g.add(a.bm);a.o.push(a.bm);au.play('bowdraw',P,2);au.play('swell',P,1.2)}
  else if(a.k==='inhale'){au.play('wave',P,1.2);au.play('swell',P,1.5);if(this.me&&this.me.alive&&D(this.me.pos.x,this.me.pos.z,KA.x,KA.z)<50)this.hud.announce('It is pulling you in. Run!','#ff7a5a')}},
 krActEnd(a){for(const o of a.o||[]){o.removeFromParent();if(!o.userData.keep&&o.geometry&&o.geometry!==INKG)o.geometry.dispose();if(o.material)o.material.dispose()}if(a.arm)a.arm.busy=Math.min(a.arm.busy,.2);const K=this.kr;if(K&&K.free)for(const f of K.free)if(f.act===a)f.act=null},
 krActs(dt){const K=this.kr,host=this.role!=='client'&&K.st==='fight',fx=this.fx,au=this.audio;
  for(let i=K.acts.length-1;i>=0;i--){const a=K.acts[i];a.t+=dt;const t=a.t,w=a.w;if(t<0)continue;
   if(a.k==='slam'){a.m.visible=t<w+.25;a.m.material.uniforms.k.value=clamp(t/w,0,1);const A=a.arm;if(A){if(t<w-.12)A.pose=(q)=>POSE.wind(q,this.krBase(q),q.an,19,K.T);else A.pose=q=>POSE.flat(q,this.krBase(q),q.an,ARML+2,K.gy,1.1);A.sp=t<w-.12?6:t<w+.4?34:7}
    if(!a.done&&t>=w){a.done=1;const c=Math.cos(a.an),s=Math.sin(a.an);au.play('slam',V(a.bx+c*12,K.y,a.bz+s*12),1.6);au.play('boom',V(a.bx+c*12,K.y,a.bz+s*12),.8);this.krShake(a.bx+c*13,a.bz+s*13,.9);
     for(let q=0;q<(K.lo?7:13);q++){const x=a.bx+c*q*(ARML/13)*(K.lo?1.8:1),z=a.bz+s*q*(ARML/13)*(K.lo?1.8:1),y=K.gy(x,z);fx.dust(x,y+.2,z,4,6);fx.burst(x,y+.3,z,5,8,'#bfe8ff',.6,12)}
     if(host){for(let q=0;q<4;q++){const x=a.bx+c*(4+q*7),z=a.bz+s*(4+q*7);this.structBlast(x,K.gy(x,z)+1,z,2.6,260);this.carBlast(x,K.y+1,z,3,120)}for(const e of this.krPrey()){if(e.pos.y>K.gy(e.pos.x,e.pos.z)+4.5)continue;const d=segD(e.pos.x,e.pos.z,a.bx,a.bz,a.ex,a.ez);if(d<2.9){const side=Math.sign((e.pos.x-a.bx)*-s+(e.pos.z-a.bz)*c)||1;this.krHit(e,46,0,0,-s*side*11,8,c*side*11)}}}}}
   else if(a.k==='sweep'){const A=a.arm,q=clamp((t-w)/(a.T.d-w-.35),0,1),an=a.an+a.s*q*TAU*.98;a.m.material.uniforms.k.value=0;a.m.material.uniforms.c.value.set('#ffb01e');a.m.visible=t<w;A.pose=o=>{if(t<w){POSE.sweep(o,this.krBase(o),o.an,ARML,K.gy,a.s,2.6+Math.sin(t*20)*.2)}else{o.an=an;POSE.sweep(o,this.krBase(o),an,ARML,K.gy,a.s,1.05)}};A.sp=t<w?6:30;a.can=an;
    if(t>=w&&q<1){if((a.fx=(a.fx||0)-dt)<0){a.fx=.05;const r=KA.r+4+R()*(ARML-6),g=an-a.s*Math.pow((r-KA.r)/ARML,2)*.4,x=KA.x+Math.cos(g)*r,z=KA.z+Math.sin(g)*r;fx.puff(x,K.gy(x,z)+.3,z,-Math.sin(g)*a.s*5,1.2,Math.cos(g)*a.s*5,'#d8d2c4',.7,1.1,2,.45,0,1.5)}if((a.wh=(a.wh||0)-dt)<0){a.wh=.32;au.play('dlWhoosh',V(KA.x+Math.cos(an)*18,K.y+1,KA.z+Math.sin(an)*18),1)}
     if(host)for(const e of this.krPrey()){const r=D(e.pos.x,e.pos.z,KA.x,KA.z);if(r>KA.r+ARML-1||a.hit.has(e.id))continue;const g=an-a.s*Math.pow(clamp((r-KA.r)/ARML,0,1),2)*.42,da=angd(Math.atan2(e.pos.z-KA.z,e.pos.x-KA.x),g)*a.s;if(da>-.02&&da<(1.6+.2*r)/r){a.hit.add(e.id);if(e.pos.y<K.gy(e.pos.x,e.pos.z)+1.15)this.krHit(e,34,0,0,-Math.sin(g)*a.s*14,7,Math.cos(g)*a.s*14)}}}}
   else if(a.k==='wave'){a.rs.forEach((m,j)=>{const q=t-w-j*.95,r=KA.r+Math.max(0,q)*17;m.visible=q>0&&r<62;if(!m.visible)return;const k=1-r/62;m.scale.set(r,1.5*Math.min(1,k*2.2),r);m.material.uniforms.k.value=Math.min(1,k*2);if(q-dt<=0){au.play('wave',V(KA.x,K.y,KA.z),.9);this.krShake(KA.x,KA.z,.5)}
     if(host)for(const e of this.krPrey()){const id=e.id+'_'+j;if(a.hit.has(id))continue;const d=D(e.pos.x,e.pos.z,KA.x,KA.z);if(Math.abs(d-r)<1){a.hit.add(id);if(e.pos.y<K.gy(e.pos.x,e.pos.z)+.95){const u=(e.pos.x-KA.x)/d,v=(e.pos.z-KA.z)/d;this.krHit(e,24,0,0,u*11,6,v*11)}}}})}
   else if(a.k==='ink'){for(const b of a.b){const q=clamp(t/b.t,0,1);b.m.material.uniforms.k.value=q;if(!b.done){const H=K.eyeP||V(KA.x,K.y+6,KA.z);b.s.visible=q>.02;b.s.position.set(lerp(H.x,b.x,q),lerp(H.y-3,b.y,q)+Math.sin(q*3.14)*13,lerp(H.z,b.z,q));b.s.rotation.x+=dt*5;if(R()<.5)fx.puff(b.s.position.x,b.s.position.y,b.s.position.z,0,.5,0,'#3a1060',.5,.8,1.4,.55,0,.6);
      if(q>=1){b.done=1;b.s.visible=b.m.visible=false;const P=V(b.x,b.y+.3,b.z);fx.burst(P.x,P.y,P.z,30,9,'#6a2aa8',.8,12);fx.ring(P,3.6,'#c98bff',.4);for(let n=0;n<5;n++)fx.puff(P.x,P.y+.4,P.z,(R()-.5)*4,1.5+R()*2,(R()-.5)*4,'#2a0a44',1.3,1.2,2,.6,0,1.4);au.play('splat',P,1.3);
       if(host)for(const e of this.krPrey()){const d=D(e.pos.x,e.pos.z,b.x,b.z);if(d<3.7&&e.pos.y<b.y+4){this.krHit(e,24,0,0,0,3,0);this.emit({k:'st',i:e.id,s:'ink',t:3.2},e.id);this.emit({k:'st',i:e.id,s:'slow',t:2.2,f:.35},e.id)}}}}}}
   else if(a.k==='grab'){for(const b of a.b){b.m.visible=t<w;b.m.material.uniforms.k.value=clamp(t/w,0,1);const q=clamp((t-w)/.16,0,1),o=clamp((a.T.d-t)/.5,0,1);b.f.k=q*o;b.f.gt=t;if(t<w&&R()<dt*16)fx.dust(b.x+(R()-.5)*3,K.gy(b.x,b.z)+.1,b.z+(R()-.5)*3,2,2);
     if(t>=w&&!b.done){b.done=1;const P=V(b.x,K.gy(b.x,b.z),b.z);fx.dust(P.x,P.y+.2,P.z,14,7);fx.burst(P.x,P.y+.5,P.z,26,10,'#ffd0e8',.7,12);au.play('slam',P,1);au.play('squish',P,1.2);this.krShake(P.x,P.z,.5);if(host){this.structBlast(P.x,P.y+1,P.z,2,200);for(const e of this.krPrey())if(D(e.pos.x,e.pos.z,b.x,b.z)<2.7&&e.pos.y<P.y+5)this.krHit(e,30,0,0,(R()-.5)*8,16,(R()-.5)*8)}}}}
   else if(a.k==='beam'){const u=clamp((t-w)/(a.T.d-w-.3),0,1);a.m.visible=t<w+.1;a.m.material.uniforms.k.value=clamp(t/w,0,1);K.hot=t<w?t/w:u<1?1:0;const[x,z]=a.p(u);K.aim=t<w?a.p(0):[x,z];a.bm.visible=t>=w&&u<1;if(a.bm.visible){const E=K.eyeP||V(KA.x,K.y+8,KA.z),y=K.gy(x,z)+.1,B=V(x,y,z),L=E.distanceTo(B);a.bm.position.copy(E).add(B).multiplyScalar(.5);a.bm.scale.set(1,1,L);a.bm.lookAt(B);const f=.85+.15*Math.sin(K.T*70);a.bm.children.forEach((c,j)=>{c.scale.set(f,f,1);void j});
      fx.burst(x,y+.2,z,K.lo?3:7,11,'#ffb05a',.4,10);fx.puff(x,y+.3,z,(R()-.5)*2,2.5,(R()-.5)*2,R()<.4?'#3a2a2a':'#ff7a2a',.9,.8,2.4,.6,-.4,1);this.krShake(x,z,.12);if(!a.on){a.on=1;au.play('dlFinal',V(x,y,z),1.2)}if((a.sn=(a.sn||0)-dt)<0){a.sn=.12;au.play('laser',B,1.4);au.play('expl',B,.35)}
      if((a.scT=(a.scT||0)-dt)<0){a.scT=.07;const s=new THREE.Mesh(SCG,new THREE.MeshBasicMaterial({color:'#ff7a2a',transparent:true,opacity:.9,depthWrite:false}));s.rotation.x=-Math.PI/2;s.position.set(x,y+.14,z);K.g.add(s);(K.sc=K.sc||[]).push({s,t:0})}
      if(host&&(a.tk=(a.tk||0)-dt)<=0){a.tk=.14;this.structBlast(x,y+1,z,1.6,70);for(const e of this.krPrey())if(D(e.pos.x,e.pos.z,x,z)<2.5&&e.pos.y<y+3)this.krHit(e,13,0,0,0,2,0)}}else if(u>=1)K.aim=null}
   else if(a.k==='inhale'){K.jaw=t<w?t/w*.8:t<3.6?1:Math.max(0,1-(t-3.6)*9);K.suck=t>w&&t<3.6?1:0;if(K.suck){for(let n=0;n<(K.lo?2:5);n++){const g=R()*TAU,r=14+R()*30,x=KA.x+Math.cos(g)*r,z=KA.z+Math.sin(g)*r,y=K.gy(x,z)+.4+R()*4;fx.emit(x,y,z,-Math.cos(g)*r*1.1+Math.sin(g)*5,1.5,-Math.sin(g)*r*1.1-Math.cos(g)*5,R()<.5?'#bfe8ff':'#d9a6ff',.85,0,.2+R()*.2,-.1,0,.9)}
      if(host&&(a.tk=(a.tk||0)-dt)<=0){a.tk=.15;for(const e of this.krPrey()){const d=D(e.pos.x,e.pos.z,KA.x,KA.z);if(d>50||d<KA.r+.6)continue;const q=(e.bot?1.6:2.5)*(1.15-d/70);this.emit({k:'st',i:e.id,s:'kb',vx:(KA.x-e.pos.x)/d*q,vy:0,vz:(KA.z-e.pos.z)/d*q},e.id)}}}
     if(!a.done&&t>=3.6){a.done=1;au.play('bite',V(KA.x,K.y+4,KA.z),2.4);au.play('dlClash',V(KA.x,K.y+4,KA.z),1.4);this.krShake(KA.x,KA.z,1);if(host){for(const e of this.krPrey()){const d=D(e.pos.x,e.pos.z,KA.x,KA.z);if(d<KA.r+5.5){const u=(e.pos.x-KA.x)/d,v=(e.pos.z-KA.z)/d;this.krHit(e,58,0,0,u*20,12,v*20)}}this.krAtk({k:'wave',n:2,w:.5})}}}
   if(t>=a.T.d+(a.k==='wave'?(a.n||1)*.95:0)||a.k==='ink'&&a.b.every(b=>b.done)){if(a.k==='beam')K.hot=0,K.aim=null;if(a.k==='inhale')K.jaw=K.suck=0;this.krActEnd(a);K.acts.splice(i,1)}}
  if(K.sc)K.sc=K.sc.filter(q=>{q.t+=dt;const k=q.t/2.6;q.s.material.opacity=.9*(1-k);q.s.material.color.setRGB(1-.7*k,.42*(1-k),.1*(1-k));if(k>=1){q.s.removeFromParent();q.s.material.dispose();return false}return true})},
 krShake(x,z,k){const c=this.camera.position,d=D(c.x,c.z,x,z);this.view.shake=Math.min(1,this.view.shake+k*clamp(1.2-d/55,0,1)*(this.app.settings.reduceFlash?.5:1))},
 // ---------------------------------------------------------------- every frame, on every machine
 krUpdate(dt){const K=this.kr;if(!K||K.st==='wait')return;if(!K.g)return;K.T=(K.T||0)+dt;KU.uT.value=K.T;K.t+=dt;const on=document.body.classList;
  if(K.st==='over'){if(K.beam){K.beam.t+=dt;const u=K.beam.m.material.uniforms;u.k.value=(this.krTook()?Math.max(0,u.k.value-dt):.8+.2*Math.sin(K.T*3));if(u.k.value<=0){K.beam.m.removeFromParent();K.beam=null}}KU.uDim.value=1;return}
  if(K.st==='warn'){const k=K.t/WARN;K.cracks.material.uniforms.uK.value=ease(k)*.95;this.krMusic(dt,0);if((K.rt=(K.rt||0)-dt)<0){K.rt=lerp(1.5,.45,k);this.krShake(KA.x,KA.z,.25+.45*k);this.audio.play('boom',V(KA.x,K.y,KA.z),.4+.6*k);for(let i=0;i<8;i++){const a=R()*TAU,r=R()*24*k,x=KA.x+Math.cos(a)*r,z=KA.z+Math.sin(a)*r;this.fx.dust(x,K.gy(x,z)+.1,z,3,2);if(i<3)this.fx.burst(x,K.gy(x,z)+.2,z,8,8,'#9fe8ff',.7,9)}}return}
  if(K.job)return;const fight=K.st==='fight';
  K.stun=Math.max(0,(K.stun||0)-dt);K.roar=Math.max(0,(K.roar||0)-dt);K.hurt=Math.max(0,(K.hurt||0)-dt*7);KU.uHurt.value=K.hurt;KU.uRage.value+=((K.ph-1)/2-KU.uRage.value)*Math.min(1,dt*1.5);
  this.krActs(dt);
  // the head: turns to the one it is after, breathes, slumps when it is stunned, throws itself back to roar
  const H=K.head,g=H.g,T=this.ents.get(K.tgt),aim=K.aim,tx=aim?aim[0]:T&&T.alive?T.rpos.x:KA.x,tz=aim?aim[1]:T&&T.alive?T.rpos.z:KA.z+20,ty=aim?K.y:T?T.rpos.y+1:K.y;
  let want=Math.atan2(tx-KA.x,tz-KA.z);const st=K.stun>0?Math.min(1,(5-K.stun)*2.5)*Math.min(1,K.stun*2):0,dive=K.st==='leave'?smooth(K.t/3):0,rise=1;if(K.stun>0)want=K.yaw;K.yaw+=clamp(angd(K.yaw,want),-1.9*dt,1.9*dt);const ro=K.roar>0?Math.sin(clamp(K.roar/1.8,0,1)*3.14):0;
  g.position.set(KA.x+Math.sin(K.T*.7)*.35,K.y+HEAD_Y+Math.sin(K.T*1.25)*.45-st*2.6-dive*32+ro*1.2,KA.z+Math.cos(K.T*.6)*.35);g.rotation.set(st*.62-ro*.34+Math.sin(K.T*1.1)*.03,K.yaw,Math.sin(K.T*.8)*.035+st*.12);void rise;
  K.jw=lerp(K.jw||0,Math.max(K.jaw||0,ro,st*.35),1-Math.exp(-dt*12));const blink=(K.T%4.7)>4.5?.1:1;K.lid=lerp(K.lid===undefined?.6:K.lid,st>.2?.55+.2*Math.sin(K.T*3):K.hot>0?1.15:ro>.2?1.1:(.62+.1*K.ph)*blink,1-Math.exp(-dt*16));H.set(K.lid,K.jw,(K.hot||0)*(K.acts.some(a=>a.k==='beam'&&a.t>a.w)?1:.75),K.hot>0?0:K.ph>2?.1:.32+.1*Math.sin(K.T*.9));
  g.updateMatrixWorld();const E=K.eyeP=H.eye.getWorldPosition(K.eyeP||V(0,0,0));{const L=H.eyeM.uniforms.uL.value;const q=(K._q||(K._q=V(0,0,0))).set(tx,ty,tz);H.eye.worldToLocal(q);q.normalize();if(st>.2)q.set(Math.sin(K.T*7)*.5,Math.cos(K.T*7)*.5,1);q.z=Math.max(q.z,.55);q.normalize();L.lerp(q,1-Math.exp(-dt*7)).normalize()}
  K.eyeP.addScaledVector(V(Math.sin(K.yaw),0,Math.cos(K.yaw)),.4);
  // the arms
  let n=0;for(const a of K.arms){a.busy=Math.max(0,a.busy-dt);if(a.busy<=0){a.pose=null;const home=n/8*TAU+.39+Math.sin(K.T*.11)*.3;a.an+=angd(a.an,home)*Math.min(1,dt*1.4)}n++;const b=this.krBase(a);if(dive>0){b.y-=dive*30;POSE.idle(a,b,a.an,a.h,K.T);a.step(dt,6)}else if(a.pose){a.pose(a);a.step(dt,a.sp||10)}else if(st>.3){POSE.flat(a,b,a.an+Math.sin(K.T*2+n)*.05,17,K.gy,.9);a.step(dt,4)}else{POSE.idle(a,b,a.an,a.h*(1+.18*ro),K.T*(1+.35*(K.ph-1))+ro*2,1,.36-ro*.2);a.step(dt,9)}}
  for(const f of K.free){if(f.act&&f.k>0){POSE.grab(f,f.b,f.gt*3,f.k);f.step(dt,f.k<1?26:14)}else{POSE.hide(f,f.b,0);f.step(dt,7)}}
  K.crater.visible=true;K.crater.position.y=K.y-dive*.6;const wu=K.crater.userData.water;wu.uK.value=lerp(wu.uK.value,K.suck?1:.12,Math.min(1,dt*4));K.cracks.material.uniforms.uK.value=.98;K.light.intensity=(fight?70:0)*(1+.4*Math.sin(K.T*3))*(1-dive);K.light.position.set(KA.x+Math.sin(K.yaw)*13,K.y+9,KA.z+Math.cos(K.yaw)*13);K.light.color.set(K.ph>2?'#ff5a3a':K.ph>1?'#ff5ab0':'#6a8cff');
  if(fight){on.add('kr-on');this.krMusic(dt,K.ph);this.krBar(dt);for(const e of this.list)if((e===this.me||this.role!=='client'&&e.bot)&&e.alive&&!e.drop)this.krPush(e);if(R()<dt*8){const a=R()*TAU;this.fx.emit(KA.x+Math.cos(a)*KA.r,K.y+.4,KA.z+Math.sin(a)*KA.r,Math.cos(a)*1.5,3+R()*3,Math.sin(a)*1.5,'#dff6ff',.8,10,.18,0,.2,.9)}}
  if(K.st==='leave'&&K.t>3.4)this.krOver()},
 // nobody stands inside it
 krPush(e){const K=this.kr,dx=e.pos.x-KA.x,dz=e.pos.z-KA.z,d=Math.sqrt(dx*dx+dz*dz)||.01;if(d<KA.r+.4&&e.pos.y<K.y+15){e.pos.x=KA.x+dx/d*(KA.r+.4);e.pos.z=KA.z+dz/d*(KA.r+.4);const v=(e.vel.x*dx+e.vel.z*dz)/d;if(v<0){e.vel.x-=dx/d*v;e.vel.z-=dz/d*v}}},
 krBar(dt){const K=this.kr,b=K.bar,k=clamp(K.hp/K.max,0,1);K.wh=K.wh===undefined?1:Math.max(k,K.wh-dt*.16);b.classList.add('on');b.classList.toggle('p2',K.ph===2);b.classList.toggle('p3',K.ph>2);b.classList.toggle('st',K.stun>0);b.querySelector('.f').style.transform=`scaleX(${k.toFixed(4)})`;b.querySelector('.w').style.transform=`scaleX(${K.wh.toFixed(4)})`;const s=Math.max(0,Math.ceil(LIMIT-K.t)),tx=K.stun>0?'Stunned: extra damage':s<=30?'Leaves in '+s:Math.ceil(k*100)+'%';if(K.btx!==tx){K.btx=tx;b.querySelector('small').textContent=tx}},
 // the drums of the fight: they get faster and fuller as it gets angrier
 krMusic(dt,p){const K=this.kr,a=this.audio;if(!a.ctx||!a.musG||this.app.settings.krMusic===false)return;const bt=[.62,.42,.36,.31][p];K.mT=(K.mT||0)-dt;if(K.mT>0)return;K.mT+=bt/2;if(K.mT<-1)K.mT=0;const i=K.mi=((K.mi||0)+1)%32,g=.30*(p?1:.6),d=a.musG;const T=(f,l,v,ty,f1)=>a.tone(f,l,v*g,ty,d,f1),N=(l,f0,f1,v,ty)=>a.noise(l,f0,f1,v*g,ty,d);try{if(i%4===0||p>1&&i%8===3||p>2&&i%8===6){T(88,.3,1.5,'sine',34);N(.08,900,200,.8)}if(p&&i%8===4)N(.22,3200,500,1);if(p>1&&i%2)N(.05,9000,5000,.25,'highpass');if(p){const s=[55,55,65.4,55,49,55,73.4,65.4][(i>>2)%8];if(i%2===0||p>2)T(s,.2,.75,'sawtooth',s*.98)}if(i===0&&p){T(110,1.6,.5,'sawtooth',104);T(164.8,1.6,.35,'sawtooth',156)}if(i===16&&p>1){T(130.8,1.5,.45,'sawtooth',123);T(196,1.5,.3,'sawtooth',185)}}catch(e){}},
 // ---------------------------------------------------------------- after it
 krOver(){const K=this.kr;K.st='over';if(this.wxS)weatherCut(this.wxS,this.t,'fair',9,60);document.body.classList.remove('kr-on');if(K.bar)K.bar.classList.remove('on');K.head.g.visible=false;for(const a of[...K.arms,...K.free])a.m.visible=false;K.light.intensity=0;KU.uRage.value=0;K.crater.userData.water.uK.value=0},
 krLoot(){const K=this.kr;this.krOver();K.cracks.material.uniforms.uA.value=.5;const me=this.me,top=K.top5||[];
  for(let i=0;i<4;i++)this.fx.ring(V(KA.x,K.y+.6,KA.z),10+i*9,i%2?'#ffd23d':'#c98bff',.7+i*.2);
  {const m=pillar('#2ef2e0');m.position.set(KA.x,K.y+45,KA.z);m.scale.set(.8,90,.8);K.g.add(m);K.beam={m,t:0}}
  if(this.role!=='client'){
   const L=[],G=WEAPONS.map((w,i)=>[w,i]).filter(([w,i])=>i>0&&!w.xcl&&!w.fungal&&!w.fgm&&(this.gm==='melee'?w.melee:!w.melee&&w.t!=='fun'&&w.t!=='pi'));for(let i=0;i<7;i++){const q=G[R()*G.length|0];L.push({k:'w',w:q[1],r:4,mag:Math.round(q[0].mag*1.25)})}
   for(const id of['chug','chug','medkit','medkit','bigshield','bigshield','minishield','jet'])if(ITEMS[id])L.push({k:'i',id,n:1});for(const t of['light','med','shells','heavy','rockets'])L.push({k:'a',t,n:{light:90,med:90,shells:20,heavy:18,rockets:6}[t]});
   const put=(it,x,z)=>this.spawnLoot(it,x,z,Math.max(W.H(x,z),W.FLOOD.y>W.H(x,z)?W.FLOOD.y:-9)+.15);const bw=WEAPONS[BW];put({k:'w',w:BW,r:5,mag:bw.mag||1},KA.x,KA.z);L.forEach((it,i)=>{const a=i*2.39996,r=4.5+Math.sqrt(i)*2.1;put(it,KA.x+Math.cos(a)*r,KA.z+Math.sin(a)*r)});
   if(this.rgS)for(const[id]of K.dmg){const e=this.ents.get(id);if(e&&e.alive)this.rgDeal(e,1)}for(const e of this.list)if(e.bot&&e.ai&&e.alive&&D(e.pos.x,e.pos.z,KA.x,KA.z)<80){e.ai.think=0;e.ai.krL=this.t+25}
   this.krFree(12)}
  // the damage table and the reward
  const row=(n,d,m)=>`<div class="${m?'me':''}"><span>${esc(n)}</span><span>${d}</span></div>`,t=K.top;t.innerHTML='<h4>Kraken defeated!</h4>'+top.map(([id,d])=>{const e=this.ents.get(id);return e?row(e===me?'You':e.name,d,e===me):''}).join('')+(K.mine>0&&!top.some(q=>q[0]===this.myId)?row('You',Math.round(K.mine),1):'');t.classList.add('on');setTimeout(()=>t.classList.remove('on'),6500);
  this.hud.announce('The Abysscaller is yours to take!','#2ef2e0');if(K.mine>0&&!K.paid){K.paid=1;const c=top[0]&&top[0][0]===this.myId?120:60;this.app.addTokens(c,'Kraken defeated');try{this.app.achEv({k:'krwin',top:c>60},this)}catch(e){}}},
 krTook(){for(const l of this.loot.values()){const it=l.item||l;if(it.k==='w'&&it.w===BW)return false}return true},
 // ---------------------------------------------------------------- bots
 // who takes part: nearly everybody with a gun; the careful ones stay away unless they are close
 krJoins(e){const ai=e.ai;if(ai.krJ===undefined)ai.krJ=R()<.66+ai.p.aggr*.5;const d=D(e.pos.x,e.pos.z,KA.x,KA.z);return this.kr.st==='fight'&&(ai.krJ?d<330:d<55)},
 // the boss as a target. best is the enemy it saw
 krBotTarget(e,best,bd,eye){const K=this.kr,P=e.pos,d=D(P.x,P.z,KA.x,KA.z);if(!this.krJoins(e)||d>78)return null;const ai=e.ai;if(best&&(bd<7||this.t-ai.hitT<2&&best.id===e.lastBy&&bd<26))return null;
  const u=(P.x-KA.x)/(d||1),v=(P.z-KA.z)/(d||1),p=K.prox,q=ai.krP||(ai.krP=Object.assign({},p,{pos:V(0,0,0)}));const face=u*Math.sin(K.yaw)+v*Math.cos(K.yaw),E=K.eyeP;if(face>.55&&E){q.pos.set(E.x,E.y-1.1,E.z)}else q.pos.set(KA.x+u*7.6,K.y+3.2,KA.z+v*7.6);if(!W.losClear(P.x,eye,P.z,q.pos.x+u*1.5,q.pos.y+1,q.pos.z+v*1.5))return null;q.alive=K.st==='fight';q.lastHit=-99;return q},
 // walk there. True when the bot has its orders
 krBotGo(e,best){const K=this.kr,ai=e.ai;if(best&&!best.isBoss&&D(best.pos.x,best.pos.z,e.pos.x,e.pos.z)>38&&this.t-ai.hitT>3)best=null;if(K.st==='warn'&&ai.p.aggr>.25&&!best&&D(e.pos.x,e.pos.z,KA.x,KA.z)<260&&e.hp>30){const d=D(e.pos.x,e.pos.z,KA.x,KA.z);if(d<48&&d>30)return false;const s=this.krSpot(e,38);if(s){this.setGoal(e,s[0],s[1],5,'kraken');return true}}
  if(K.st==='over'&&ai.krL>this.t&&!best){const l=this.krBestLoot(e);if(l){this.setGoal(e,l.x,l.z,1.4,'kraken');if(D(l.x,l.z,e.pos.x,e.pos.z)<2.2){this.hostPick(e,l);ai.think=.05}return true}}
  if(K.st!=='fight'||!this.krJoins(e)||best||!this.hasUsableGun(e)&&this.gm!=='melee'||e.hp<e.maxHp*.28)return false;const s=this.krSpot(e,27);if(!s)return false;this.setGoal(e,s[0],s[1],4,'kraken');return true},
 krSpot(e,r){const ai=e.ai;if(ai.krS&&ai.krS.r===r&&this.t<ai.krS.t)return ai.krS.p;const a0=Math.atan2(e.pos.z-KA.z,e.pos.x-KA.x);for(let i=0;i<9;i++){const a=a0+(R()-.5)*(.5+i*.35),q=r+(R()-.5)*8,x=KA.x+Math.cos(a)*q,z=KA.z+Math.sin(a)*q;if(NAV.walkable(x,z)&&W.H(x,z)>W.FLOOD.y){ai.krS={p:[x,z],t:this.t+5+R()*4,r};return ai.krS.p}}return null},
 krBestLoot(e){let b=null,bs=0;for(const l of this.loot.values()){const it=l.item||l;if(l.chest||D(l.x,l.z,KA.x,KA.z)>17)continue;if(e.ai.lootFail.has(l.id))continue;const s=(it.k==='w'?(it.w===BW?9:it.r):it.k==='i'?1.5:1)/(6+D(l.x,l.z,e.pos.x,e.pos.z));if(s>bs){bs=s;b=l}}return b},
 // get out of the way: what this bot does about the attacks it can see
 krDodge(e){const K=this.kr,P=e.pos,ai=e.ai;if(!K.acts.length)return null;const d0=D(P.x,P.z,KA.x,KA.z);if(d0>60)return null;const sharp=ai.krQ||(ai.krQ={Easy:.45,Normal:.7,Hard:.9}[this.diff]||.7);let o=null;const go=(x,z)=>{const l=Math.hypot(x,z)||1;o=o||{};o.x=x/l;o.z=z/l},say=a=>{const m=a.see||(a.see=new Map());let v=m.get(e.id);if(v===undefined){v=R()<sharp;m.set(e.id,v)}return v};
  for(const a of K.acts){if(!say(a))continue;const t=a.t;
   if(a.k==='slam'&&t>.25&&t<a.w){if(segD(P.x,P.z,a.bx,a.bz,a.ex,a.ez)<4){const c=Math.cos(a.an),s=Math.sin(a.an),q=(P.x-a.bx)*-s+(P.z-a.bz)*c;go(-s*(q>=0?1:-1),c*(q>=0?1:-1))}}
   else if(a.k==='ink'){for(const b of a.b)if(!b.done&&t>b.t-.9&&D(P.x,P.z,b.x,b.z)<4.4){go(P.x-b.x+.01,P.z-b.z);break}}
   else if(a.k==='grab'&&t>.3&&t<a.w){for(const b of a.b)if(D(P.x,P.z,b.x,b.z)<3.4){go(P.x-b.x+.01,P.z-b.z+.01);break}}
   else if(a.k==='sweep'&&t>=a.w-.05){const g=(a.can===undefined?a.an:a.can),r=d0,da=angd(g-a.s*Math.pow(clamp((r-KA.r)/ARML,0,1),2)*.42,Math.atan2(P.z-KA.z,P.x-KA.x))*a.s;if(r<KA.r+ARML&&da>0&&da<.55&&da*r<6.5){o=o||{};o.jump=true}}
   else if(a.k==='wave'){for(let j=0;j<(a.n||1);j++){const q=t-a.w-j*.95,r=KA.r+q*17;if(q>0&&d0-r>0&&d0-r<4.4){o=o||{};o.jump=true}}}
   else if(a.k==='beam'&&t>.3){const[x,z]=t<a.w?a.p(clamp(.5,0,1)):a.p(clamp((t-a.w)/(a.T.d-a.w-.3)+.12,0,1));const A=a.p(0),B=a.p(1);if(segD(P.x,P.z,A[0],A[1],B[0],B[1])<4.2){const u=(P.x-KA.x)/d0,v=(P.z-KA.z)/d0,s=d0>=a.d?1:-1;go(u*s,v*s)}void x;void z}
   else if(a.k==='inhale'&&d0<KA.r+22)go(P.x-KA.x,P.z-KA.z)}
  if(!o&&d0<KA.r+4)go(P.x-KA.x,P.z-KA.z);return o},
};
const esc=s=>String(s||'?').replace(/[<>&"]/g,c=>'&#'+c.charCodeAt(0)+';');
const INKG=new THREE.IcosahedronGeometry(.85,1),SCG=new THREE.CircleGeometry(1.5,12);SCG.userData={};
const INKM=()=>new THREE.MeshLambertMaterial({color:'#2a0a4a',emissive:'#5a1a9a',emissiveIntensity:.5});
let WG=[null,null];
// a wall of water: a ring of radius 1 that is made bigger, with a crest that leans outward
function waveG(lo){const i=lo?1:0;if(WG[i])return WG[i];const n=lo?56:110,p=[],uv=[],ix=[],pr=[[.93,0],[.965,.42],[.99,.86],[1.012,1],[1.02,.72],[1.03,0]];for(let a=0;a<=n;a++){const q=a/n*TAU;pr.forEach(([r,h],j)=>{p.push(Math.cos(q)*r,h,Math.sin(q)*r);uv.push(a/n,h);if(a<n&&j<pr.length-1){const o=a*pr.length+j;ix.push(o,o+pr.length,o+1,o+1,o+pr.length,o+pr.length+1)}})}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.boundingSphere=new THREE.Sphere(V(0,0,0),1.1);return WG[i]=g}
const waveM=()=>{const m=new THREE.ShaderMaterial({uniforms:{k:{value:1},uT:KU.uT,uDim:KU.uDim},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'uniform float uT;varying vec2 v;void main(){v=uv;vec3 p=position;p.y*=.82+.18*sin(uv.x*150.+uT*9.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform float k,uT,uDim;varying vec2 v;void main(){float s=.5+.5*sin(v.x*420.+sin(v.y*7.+uT*5.)*2.);vec3 c=mix(vec3(.04,.32,.52),vec3(.35,.82,.95),v.y);c=mix(c,vec3(.95,1.,1.),smoothstep(.72,.95,v.y+s*.12));gl_FragColor=vec4(c*uDim,(.62+.38*v.y)*k);\n#include <colorspace_fragment>\n}'});return m};
export function pillar(c){return new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,20,1,true),new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)},k:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 v;varying vec3 n,e;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float k;varying vec2 v;varying vec3 n,e;void main(){float a=pow(abs(dot(n,e)),1.8)*pow(1.-v.y,1.6)*k;gl_FragColor=vec4((c*1.3+a*.6)*a,1.);}'}))}
export function beamMesh(){const g=new THREE.Group();for(const[r,c,o]of[[.34,'#fff6d8',1],[.8,'#ff9a2a',.55],[1.5,'#ff3a1a',.25]]){const q=new THREE.CylinderGeometry(r*1.25,r,1,14,1,true);q.rotateX(Math.PI/2);g.add(new THREE.Mesh(q,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})))}g.traverse(o=>o.frustumCulled=false);return g}
