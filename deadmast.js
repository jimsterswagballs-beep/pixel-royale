// v137 "Dead Air": the way out. Last one standing still wins, but late in the match a radio mast appears.
//  repair      hold Interact at the mast. Loud, and faster with more people
//  waiting     a countdown that only runs while somebody stands in the ring. Twice a signal box outside the ring has to be tuned first
//  roll call   everybody holds Interact. The mast counts hands and bodies, and it never lies
//  the end     for the last ten seconds the monsters only watch. Everybody in the ring gets away, whatever their team
// The host decides all of it and sends it with the snapshot (esSnap/esApply). d.es: st 0 repair, 1 waiting. Guests only send the held button they send already.
import * as THREE from 'three';
import * as W from './world.js';
import * as NAV from './botnav.js';
import {clamp} from './data.js';
const R=Math.random,D=(a,b,c,d)=>Math.hypot(a-c,b-d);
export const ES={from:100,repair:22,wait:70,ring:9,reach:3,box:2.6,boxT:3,boxMax:30,roll:25,rollT:7,calm:10};
const NUM=['NO','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN','ELEVEN','TWELVE'],num=n=>NUM[n]||String(n);
const on=e=>e.alive&&!e.knocked&&!e.drop;
export const deadMast={
 esIn(e,r=ES.ring){const s=this.dr&&this.dr.es;return!!s&&D(e.pos.x,e.pos.z,s.x,s.z)<r&&Math.abs(e.pos.y-s.y)<6},
 get esCalm(){const s=this.dr&&this.dr.es;return!!s&&s.st===1&&s.cd<ES.calm},
 // did I win? Either my team is the last one, or somebody of it got away
 esWon(ev){return this.me.team===ev.tm||!!(ev.et&&ev.et.includes(this.me.team))},
 // ------------------------------------------------------------------ host
 esPlace(){const s=this.storm,z=this.nextZone()||{x:s.cx,z:s.cz,r:s.r};
  for(let i=0;i<90;i++){const a=R()*6.283,l=Math.sqrt(R())*z.r*(i<60?.5:.8),x=z.x+Math.cos(a)*l,h=W.H(x,z.z+Math.sin(a)*l),Z=z.z+Math.sin(a)*l;if(h<Math.max(2.2,W.FLOOD.y+1)||W.blockedStatic(x,h+.15,Z,2.2,3,.5)||!NAV.walkable(x+2.2,Z)||!NAV.walkable(x-2.2,Z)||this.dmHouse(x,Z))continue;
   let flat=true;for(let k=0;k<8&&flat;k++){const q=k*.785;if(Math.abs(W.H(x+Math.cos(q)*6,Z+Math.sin(q)*6)-h)>2)flat=false}if(!flat&&i<70)continue;return{x,y:h,z:Z}}return null},
 // the next circle always keeps the mast inside, and the last one closes on it
 esZone(s,r,zn){const q=this.dr&&this.dr.es;if(!q)return zn;const keep=r*.5,dx=zn[0]-q.x,dz=zn[1]-q.z,l=Math.hypot(dx,dz);let x=zn[0],z=zn[1];if(l>keep){const k=l?keep/l:0;x=q.x+dx*k;z=q.z+dz*k}
  const ox=x-s.cx,oz=z-s.cz,o=Math.hypot(ox,oz),m=Math.max(0,s.r-r);if(o>m){x=s.cx+ox/o*m;z=s.cz+oz/o*m}return[x,z]},
 // the last squeeze waits while somebody repairs the mast or waits near it, but not for ever: nobody may stall the match
 esHold(){const q=this.dr&&this.dr.es,s=this.storm;if(!q||!(s.phase>=4&&s.state==='wait'||s.phase>=5&&s.state==='shrink')||(q.hl||0)>150)return false;return q.st===0?q.n>0:this.list.some(e=>on(e)&&this.esIn(e,20))},
 esHost(dt){
  const d=this.dr,t=this.t;let s=d.es;const card=()=>{d.next=Math.max(d.next,t+10)};   // a monster card must not wipe out what the mast says
  if(!s){if(t<ES.from||this.state==='bus'||(d.esT||0)>t||this.finUnits()<2||!this.list.some(on))return;d.esT=t+4;const p=this.esPlace();if(!p)return;d.es=s={x:p.x,y:p.y,z:p.z,p:0,st:0,cd:ES.wait,n:0,rc:0,bx:null,bn:0,nt:0};card();this.emit({k:'dre',s:0,x:s.x,y:s.y,z:s.z});return}
  const near=(x,z,r)=>this.list.filter(e=>on(e)&&e.holdI&&D(e.pos.x,e.pos.z,x,z)<r&&Math.abs(e.pos.y-s.y)<4);
  if(this.esHold())s.hl=(s.hl||0)+dt;
  if(s.st===0){const L=near(s.x,s.z,ES.reach);s.n=L.length;if(!L.length)return;s.p=Math.min(1,s.p+dt*(1+.6*(L.length-1))/ES.repair);if((s.nt-=dt)<0){s.nt=.9;this.drNoise(s.x,s.z,60)}
   if(s.p>=1){s.st=1;s.cd=ES.wait;s.n=0;this.drNoise(s.x,s.z,150);card();this.emit({k:'dre',s:1})}return}
  const P=this.list.filter(e=>on(e)&&this.esIn(e));s.n=P.length;
  // a signal box outside the ring: the clock stands still until it is tuned
  if(s.bx){const b=s.bx,L=near(b.x,b.z,ES.box);if(L.length){b.p+=dt/ES.boxT;if((s.nt-=dt)<0){s.nt=.8;this.drNoise(b.x,b.z,40)}}else b.p=Math.max(0,b.p-dt*.15);if(P.length)b.t=(b.t||0)+dt;if(b.p>=1||b.t>ES.boxMax){s.bx=null;this.emit({k:'dre',s:3})}return}
  if(!P.length)return;const was=s.cd;s.cd=Math.max(0,s.cd-dt);
  if(s.bn<2&&s.cd<[55,40][s.bn]){s.bn++;const b=this.esBox(s);if(b){s.bx=b;this.emit({k:'dre',s:2,x:b.x,y:b.y,z:b.z})}}
  if(was>ES.roll&&s.cd<=ES.roll){s.rc=ES.rollT;for(const e of this.list)e.esH=0;d.next=Math.max(d.next,t+ES.rollT+9);this.emit({k:'dre',s:4})}
  if(s.rc>0){s.rc-=dt;for(const e of P)if(e.holdI)e.esH=(e.esH||0)+dt;if(s.rc<=0){s.rc=0;const h=P.filter(e=>e.esH>.8).length,m=d.mon.filter(q=>q.ty===3&&!(q.gone>0)&&D(q.x,q.z,s.x,s.z)<ES.ring+3).length;this.emit({k:'dre',s:5,h,b:P.length+m})}}
  if(was>=ES.calm&&s.cd<ES.calm)this.emit({k:'dre',s:6});
  if(s.cd<=0){const w=P.find(e=>!e.bot)||P[0];this.emit({k:'end',win:w.id,tm:w.team,et:[...new Set(P.map(e=>e.team))],esc:P.map(e=>e.id)})}},
 esBox(s){for(let i=0;i<40;i++){const a=R()*6.283,l=ES.ring+2.5+R()*3,x=s.x+Math.cos(a)*l,z=s.z+Math.sin(a)*l,y=W.groundStatic(x,z,s.y+2,.3,2.5);if(Math.abs(y-s.y)>2.5||Math.abs(W.H(x,z)-y)>1.2||y<W.FLOOD.y+.3||W.blockedStatic(x,y+.15,z,.6,1.6,.4)||!NAV.walkable(x,z)||this.dmHouse(x,z))continue;return{x,y,z,p:0}}return null},
 // in the last seconds they come to the edge of the ring, and only look. True when this monster is done for this frame
 esWatch(m,dt){const s=this.dr.es;if(!this.esCalm)return false;if(m.gone>0||m.stun>0)return false;const q=D(m.x,m.z,s.x,s.z);if(q>60)return false;m.st=0;m.sp=0;m.cal=true;m.rd=0;m.ru=-1;m.cd=Math.max(m.cd,1);if(m.ty===8)return true;if(q<ES.ring+5)this.drStep(m,m.x+(m.x-s.x)/(q||1)*6,m.z+(m.z-s.z)/(q||1)*6,7,dt);else m.yaw=Math.atan2(s.x-m.x,s.z-m.z);return true},
 // ------------------------------------------------------------------ bots
 // each bot makes up its mind once: most want to get away, some would rather fight, and a few come to the mast to betray
 esMind(e){const ai=e.ai;if(ai.esW===undefined){const q=R();ai.esW=q<.82;ai.esX=q<.10}return ai},
 // at the mast they leave each other alone, until somebody shoots them
 esTruce(e,o){const s=this.dr&&this.dr.es;if(!s||!o||!o.pos||!this.ents.has(o.id))return false;const ai=this.esMind(e);if(!ai.esW||!this.esIn(e,30)||!this.esIn(o,18))return false;if(ai.enemy===o&&this.t-ai.hitT<7)return false;return!(ai.esX&&s.st===1&&s.cd<45)},
 // returns true when the bot is busy with the mast
 esBot(e,best){const d=this.dr,s=d&&d.es;if(!s||e.swim||e.car>=0)return false;const ai=this.esMind(e),t=this.t,P=e.pos,q=D(P.x,P.z,s.x,s.z);if(!ai.esW||best||e.hid>=0)return false;
  const hold=()=>{ai.genHold=t+.6;this.clearGoal(e);return true},slot=(r,k)=>{const a=(e.id*2.399)%6.283;for(let i=0;i<8;i++){const b=a+i*.785,x=k.x+Math.cos(b)*r,z=k.z+Math.sin(b)*r;if(NAV.walkable(x,z))return[x,z]}return[k.x,k.z]},go=(k,r,tol)=>{const g=slot(r,k);this.setGoal(e,g[0],g[1],tol,'esc');return true},
   mates=(k,r)=>this.list.filter(o=>o!==e&&o.bot&&on(o)&&o.ai&&o.ai.esJ===k&&D(o.pos.x,o.pos.z,s.x,s.z)<r).length;
  if(s.st===0){if(q>230)return false;if(ai.esJ!==1){if(mates(1,230)>=3){ai.esJ=0;if(q>45||q<8)return false;return go(s,7,2)}ai.esJ=1}return q<ES.reach-.3?hold():go(s,1.9,.8)}
  // the box: the nearest willing bot leaves the ring, unless a person is there already
  if(s.bx){const b=s.bx,l=D(P.x,P.z,b.x,b.z),nearer=this.list.some(o=>o!==e&&on(o)&&!(o.hid>=0)&&(o.bot?o.ai&&o.ai.esW&&this.esIn(o,24):D(o.pos.x,o.pos.z,b.x,b.z)<ES.box)&&D(o.pos.x,o.pos.z,b.x,b.z)<l-.01);if(!nearer&&q<40)return l<ES.box-.3?hold():go(b,1.3,.7)}
  if(q<ES.ring-1.5){if(s.rc>0&&s.rc<ES.rollT-.6-(e.id%5)*.3)return hold();this.clearGoal(e);if(!(ai.esL>t)){ai.esL=t+2+R()*3;const a=R()*6.283;ai.glance={x:P.x+Math.cos(a)*12,z:P.z+Math.sin(a)*12,t}}return true}
  return go(s,3+(e.id%4)*1.1,1.2)},
 // ------------------------------------------------------------------ net
 esSnap(){const s=this.dr&&this.dr.es,r=v=>Math.round(v*100)/100;return s?[r(s.x),r(s.y),r(s.z),r(s.p),s.st,r(s.cd),s.n,r(s.rc),s.bx?[r(s.bx.x),r(s.bx.y),r(s.bx.z),r(s.bx.p)]:0]:undefined},
 esApply(a){const d=this.dr;if(!Array.isArray(a)||a.length<9)return;const b=a[8];d.es=Object.assign(d.es||{},{x:a[0],y:a[1],z:a[2],p:a[3],st:a[4],cd:a[5],n:a[6],rc:a[7],bx:Array.isArray(b)?{x:b[0],y:b[1],z:b[2],p:b[3]}:null})},
 esEvent(ev){const d=this.dr,S=d.snd,say=(a,b,l=7)=>{d.txt=[a,b];d.nm=null;d.lie=false;d.typed=0;d.airT=Math.max(d.airT,l)};
  if(ev.s===0){say('THERE IS A WAY OUT','FIND THE RADIO MAST');this.audio.play('horn',null,.6);this.hud.toast('A radio mast is on your map. Repair it to call for help','#ffd9a0')}
  else if(ev.s===1){say('WE HEAR YOU. STAY WHERE YOU ARE','EVERYBODY IN THE RING GOES HOME');this.audio.play('horn',null,.9);this.view.shake=Math.max(this.view.shake,.3)}
  else if(ev.s===2){S.at('zapp',ev,1);this.hud.toast('The signal is fading. Somebody has to tune the box outside the ring','#ffb36a')}
  else if(ev.s===3)this.hud.toast('The signal is back','#bfe6c8');
  else if(ev.s===4){say('ROLL CALL','EVERYBODY HOLD INTERACT',6);if(this.esIn(this.me))this.dmSay('Roll call. Show me your hands.')}
  else if(ev.s===5){const h=ev.h|0,b=ev.b|0;say(num(h)+(h===1?' HAND.':' HANDS.'),num(b)+(b===1?' PERSON.':' PEOPLE.'),6.5);if(this.esIn(this.me,30))this.dmSay(num(h).toLowerCase()+(h===1?' hand. ':' hands. ')+num(b).toLowerCase()+(b===1?' person.':' people.'))}
  else if(ev.s===6)this.dmSilence(ES.calm-1)},
 // ------------------------------------------------------------------ what you see
 esPrompt(me){const s=this.dr&&this.dr.es;if(!s)return null;
  if(s.bx&&D(me.pos.x,me.pos.z,s.bx.x,s.bx.z)<ES.box)return'Hold to tune the signal · '+Math.round(s.bx.p*100)+'%';
  if(s.st===0&&D(me.pos.x,me.pos.z,s.x,s.z)<ES.reach&&Math.abs(me.pos.y-s.y)<4)return'Hold to repair the radio mast (loud) · '+Math.round(s.p*100)+'%';
  return s.rc>0&&this.esIn(me)?'Roll call: hold Interact':null},
 esUpdate(dt){const d=this.dr,s=d.es,me=this.me;if(!d.esE){const q=d.dom;d.esE=q.querySelector('.es');if(!d.esE){const e=d.esE=document.createElement('div');e.className='es';q.appendChild(e);const c=document.createElement('style');c.textContent='#dread .es{position:absolute;left:50%;top:calc(max(12px,env(safe-area-inset-top)) + 62px);transform:translateX(-50%);font:700 14px var(--ui,system-ui);color:#ffd9a0;text-shadow:0 1px 4px #000;white-space:nowrap}#dread .es.here{color:#bfe6c8}body.scared #dread .es,body.clung #dread .es{opacity:0}';document.head.appendChild(c)}}
  let txt='',cls='es';if(s&&!this.over&&me.alive&&!me.drop){const q=Math.round(D(me.pos.x,me.pos.z,s.x,s.z)),i=this.esIn(me);cls=i?'es here':'es';txt=s.st===0?'Radio mast · '+(q>4?q+' m · ':'')+Math.round(s.p*100)+'% repaired':s.bx?'Signal lost · tune the box':(i?'Rescue in '+Math.ceil(s.cd)+' s · stay in the ring':'Rescue in '+Math.ceil(s.cd)+' s · the ring is '+q+' m away')+(s.n?'':' · waiting for somebody')}
  if(d.esX!==txt){d.esX=txt;d.esE.textContent=txt}if(d.esC!==cls){d.esC=cls;d.esE.className=cls}
  if(!s)return;if(!d.esM){const m=d.esM=makeMast();m.position.set(s.x,s.y,s.z);d.g.add(m)}
  const u=d.esM.userData,t=this.t;u.red.material.color.set(s.st===1?(t%1<.5?'#ff3b2a':'#4a0c08'):t%2.4<.25?'#ff3b2a':'#2a0806');u.ring.visible=s.st===1;u.bar.scale.y=Math.max(.01,s.p);
  // four lamps: one goes dark when something is out there on that side. Where, never what
  for(let i=0;i<4;i++){const a=i*Math.PI/2;let near=false;if(s.st===1)for(const m of d.mon){if(m.gone>0)continue;const q=D(m.x,m.z,s.x,s.z);if(q<25&&Math.cos(Math.atan2(m.z-s.z,m.x-s.x)-a)>.7)near=true}u.lamps[i].material.color.set(s.st===0?'#2a2620':near?(t*6%1<.5?'#5a2a10':'#1a0c06'):'#ffe2a8')}
  if(s.bx){if(!d.esB){d.esB=makeBox();d.g.add(d.esB)}d.esB.visible=true;d.esB.position.set(s.bx.x,s.bx.y,s.bx.z);d.esB.userData.led.material.color.set(t%.5<.25?'#ffb02a':'#3a2206')}else if(d.esB)d.esB.visible=false}
};
const LM=c=>new THREE.MeshLambertMaterial({color:c}),BM=c=>new THREE.MeshBasicMaterial({color:c,fog:false});
function makeMast(){const g=new THREE.Group(),put=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m},iron=LM('#5a5f66'),rust=LM('#6b3a24'),H=13;
 const leg=new THREE.CylinderGeometry(.06,.08,H,6);for(const a of[0,1,2]){const q=a*2.094,m=put(leg,iron,Math.cos(q)*.36,H/2,Math.sin(q)*.36);m.rotation.z=Math.cos(q)*.035;m.rotation.x=-Math.sin(q)*.035}
 const rung=new THREE.BoxGeometry(.9,.05,.05);for(let i=0;i<16;i++){const m=put(rung,i%3?iron:rust,0,.6+i*.78,0);m.rotation.y=i*1.047;m.rotation.z=i%2?.4:-.4}
 put(new THREE.BoxGeometry(.9,1.2,.5),rust,0,.6,.75);put(new THREE.BoxGeometry(.7,.5,.04),LM('#14161a'),0,.85,1.02);
 const bar=put(new THREE.BoxGeometry(.1,1,.05).translate(0,.5,0),BM('#5dff7a'),.36,.12,1.03);
 for(const s of[-1,1]){const dish=put(new THREE.SphereGeometry(.55,14,8,0,6.283,0,1.1),LM('#8a8f96'),s*.5,H-2.2-s*.6,0);dish.rotation.z=-s*1.57}
 const red=put(new THREE.SphereGeometry(.2,10,8),BM('#2a0806'),0,H+.15,0),lamps=[];
 for(let i=0;i<4;i++){const a=i*Math.PI/2;put(new THREE.CylinderGeometry(.05,.06,2.3,6),iron,Math.cos(a)*2.3,1.15,Math.sin(a)*2.3);lamps.push(put(new THREE.BoxGeometry(.34,.3,.34),BM('#2a2620'),Math.cos(a)*2.3,2.4,Math.sin(a)*2.3))}
 const ring=put(new THREE.RingGeometry(ES.ring-.16,ES.ring,56),new THREE.MeshBasicMaterial({color:'#ffcf8a',transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false}),0,.25,0);ring.rotation.x=-Math.PI/2;ring.visible=false;
 g.userData={red,lamps,ring,bar};return g}
function makeBox(){const g=new THREE.Group(),put=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};put(new THREE.BoxGeometry(.1,1,.1),LM('#3a3d42'),0,.5,0);put(new THREE.BoxGeometry(.6,.7,.35),LM('#4d5a3a'),0,1.25,0);put(new THREE.CylinderGeometry(.015,.015,1.1,5),LM('#8a8f96'),.22,2.1,0);const led=put(new THREE.SphereGeometry(.09,8,6),BM('#ffb02a'),0,1.72,0);g.userData={led};return g}
