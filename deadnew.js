// v110 "Dead Air": how the five new ones hunt. Runs on the host, called from drThink. ty 4 Tall Child · 5 Crawler · 6 Caller · 7 Mirror · 8 Passenger
//  m.st 0 waiting, 1 coming for you. m.pose 1: on the ceiling (Crawler), singing (Caller)
import * as W from './world.js';
import * as NAV from './botnav.js';
import {clamp,mulberry32} from './data.js';
import {artKey} from './shared.js';
import {KINDS} from './monsters.js';
const clampA=a=>{a%=6.28318;return a>3.14159?a-6.28318:a<-3.14159?a+6.28318:a};
const R=Math.random,D=(a,b,c,d)=>Math.hypot(a-c,b-d);
export const CHI=4,CRA=5,CAL=6,MIR=7,PAS=8,USH=9,ANN=10;
const READ=40,PAUSE=6,TELL=1.6,PACE=4.5;                   // the Announcer: seconds for a name, seconds between two names, how long he reads, how fast he walks
const LATE=4;                                              // the Mirror is this many seconds behind you
export const deadNew={
 // which of the ten come tonight, and in what order. The one that got you last time comes first
 dnOrder(){const d=this.dr,r=mulberry32((this.seed|0)+4711),L=[0,1,2,3,4,5,6,7,8,9].map(k=>[r(),k]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]),P=this.app.profile,f=P.deadBy;if(f>=0&&f<10){L.splice(L.indexOf(f),1);L.unshift(f);d.again=f}
  // a car thief is no use early, and there should always be one of the loud ones in the first three
  if(L.indexOf(PAS)<2&&L[0]!==PAS){L.splice(L.indexOf(PAS),1);L.splice(4,0,PAS)}d.order=L},
 // a free corner or ceiling of a house near somebody, out of the light
 dnHouse(e,a=9,b=55){const d=this.dr,L=d.ho.filter(h=>{const q=D(h.b.x,h.b.z,e.pos.x,e.pos.z);return q>a&&q<b&&!this.drLit(h.b.x,h.b.z,2)&&!d.mon.some(m=>m.hs===h)});return L.length?L[R()*L.length|0]:null},
 dnPlace(m){const d=this.dr,L=this.drPrey();m.st=0;m.t=0;m.pose=0;m.lit=0;m.hs=null;m.tgt=-1;if(!L.length){m.gone=2;return}const e=this.drPick(L);m.lv=0;
  if(m.ty===CHI){const h=this.dnHouse(e);if(h){const b=h.b,C=[[b.x0+.75,b.z0+.75,-1,-1],[b.x1-.75,b.z0+.75,1,-1],[b.x0+.75,b.z1-.75,-1,1],[b.x1-.75,b.z1-.75,1,1]].filter(c=>D(c[0],c[1],h.door.x,h.door.z)>2&&!W.blocked(c[0],h.y+.12,c[1],.3,1.7,.3));if(C.length){const c=C[R()*C.length|0];m.x=c[0];m.z=c[1];m.y=h.y;m.yaw=Math.atan2(c[2],c[3]);m.hs=h;return}}
   const s=this.drHide(e.pos.x,e.pos.z,16,34)||this.drHide(e.pos.x,e.pos.z,20,50,false);if(s){m.x=s.x;m.y=s.y;m.z=s.z;m.yaw=R()*6.28}else m.gone=3;return}
  if(m.ty===CRA){const h=this.dnHouse(e,4,60);if(!h){m.gone=5;return}const b=h.b;for(let i=0;i<14;i++){const x=b.x0+1.2+R()*(b.x1-b.x0-2.4),z=b.z0+1.2+R()*(b.z1-b.z0-2.4),u=W.rayWorld(x,h.y+1.2,z,0,1,0,7);if(!u||u.t<1)continue;m.x=x;m.z=z;m.cy=h.y+1.2+u.t-.04;m.fy=h.y;m.y=m.cy;m.pose=1;m.hs=h;m.yaw=R()*6.28;return}m.gone=5;return}
  if(m.ty===CAL){const s=this.drHide(e.pos.x,e.pos.z,20,34)||this.drHide(e.pos.x,e.pos.z,18,40,false);if(!s){m.gone=3;return}m.x=s.x;m.y=s.y;m.z=s.z;m.tgt=e.id;const M=this.list.filter(o=>o!==e&&o.team===e.team),A=this.list.filter(o=>o!==e&&!o.alive),o=M[0]||A[R()*A.length|0]||this.list.find(q=>q!==e);m.n=o?o.name:'';m.cd=0;m.callT=1.5;m.c2=0;return}
  // it begins where you were four seconds ago, and only if that is not where you still are
  if(m.ty===MIR){const q=e.car>=0?null:this.drTrail(e,LATE);if(!q||D(q.x,q.z,e.pos.x,e.pos.z)<7||this.drLit(q.x,q.z,2)||this.drWatched({x:q.x,y:q.y,z:q.z,ty:MIR},60)){m.gone=1.2+R();return}const p=this.drTrail(e,LATE);m.x=p.x;m.y=p.y;m.z=p.z;m.yaw=p.yaw+Math.PI;m.tgt=e.id;m.key=artKey(e.char,e.cos);m.n=e.name;m.dl=LATE;m.till=14+R()*12;return}
  if(m.ty===USH){const s=this.drHide(e.pos.x,e.pos.z,24,44)||this.drHide(e.pos.x,e.pos.z,20,50,false);if(!s){m.gone=3;return}m.x=s.x;m.y=s.y;m.z=s.z;m.hy=Math.atan2(e.pos.x-s.x,e.pos.z-s.z);m.yaw=m.hy;m.lock=0;return}
  if(m.ty===PAS){const c=L.find(e=>e.car>=0&&(e.carS=e.carS||this.t)&&this.t-e.carS>7);if(!c){m.gone=2.5;return}m.tgt=c.id;m.till=9+R()*10;m.look=0}},
 dnRush(m,e,sp,life,dt){m.st=1;this.drStep(m,e.pos.x,e.pos.z,m.t<.35?1:sp,dt);if(m.t>life||m.jam>1.8){m.gone=6+R()*8;m.st=0;m.jam=0}},
 // true when the Director lets it
 dnGo(m,e){if(!this.drMay(m,e))return false;m.st=1;m.t=0;m.cd=0;m.tgt=m.ru=e.id;this.emit({k:'drh',m:m.ty,x:m.x,y:m.y,z:m.z});return true},
 // is this player's light on it? (bots do not aim their light at anything)
 dnLight(m,e,far){if(e.bot)return D(m.x,m.z,e.pos.x,e.pos.z)<(m.ty===CRA?0:4.5)&&Math.abs(m.y-e.pos.y)<2;if(e.torchOff)return false;const dx=m.x-e.pos.x,dz=m.z-e.pos.z,l=Math.hypot(dx,dz)||1;if(l>far)return false;const cp=Math.cos(e.pitch||0),dy=(m.y+(m.pose===1&&m.ty===CRA?-.3:1.4))-this.eyeOf(e),L=Math.hypot(l,dy);if((-Math.sin(e.yaw)*dx*cp-Math.cos(e.yaw)*dz*cp+Math.sin(e.pitch||0)*dy)/L<.955)return false;return W.losClear(e.pos.x,this.eyeOf(e),e.pos.z,m.x,m.y+(m.pose===1&&m.ty===CRA?-.35:1.4),m.z)},
 // ------------------------------------------------------------------ v137: the Announcer. Only after Lights Out, and only one
 // d.an: id whose name it is (-1 between two names), t seconds left, p seconds of pause left, nx who is next, la who was last
 anHost(dt){const d=this.dr,t=this.t;if(!d.out||d.anS||KINDS[ANN]!=='announcer'||t<d.out+9||d.airT>0||this.esCalm||(d.anT=(d.anT||0)-dt)>0)return;d.anT=1;const L=this.drPrey();if(!L.length)return;const e=this.drPick(L),s=this.drHide(e.pos.x,e.pos.z,40,70)||this.drHide(e.pos.x,e.pos.z,30,90,false);if(!s)return;
  d.anS=1;d.an={id:-1,t:0,p:PAUSE+5,nx:e.id,la:-1,sd:0};d.mon.push({id:d.nid++,ty:ANN,x:s.x,y:s.y,z:s.z,yaw:Math.atan2(e.pos.x-s.x,e.pos.z-s.z),st:0,t:0,pose:0,sp:0,hurt:0,stun:0,flee:0,gone:0,cd:0,tgt:-1,think:0,n:'',key:'',ru:-1,pT:0});this.emit({k:'dra',m:ANN,a:'HE DOES NOT HURRY',b:'SHINE A LIGHT ON HIS PAPER',l:0})},
 // whoever stands nearest to this player. Himself only when nobody else is left
 anNext(id){const o=this.ents.get(id);let b=-1,bd=1e9;if(o)for(const e of this.list){if(e===o||!e.alive||e.drop||e.knocked||e.duel)continue;const q=D(e.pos.x,e.pos.z,o.pos.x,o.pos.z);if(q<bd){bd=q;b=e.id}}return b>=0?b:o&&o.alive?id:-1},
 anThink(m,dt){const d=this.dr,a=d.an,t=this.t;if(!a)return;m.cd-=dt;m.st=0;m.sp=0;m.rd=0;m.tl=Math.max(0,(m.tl||0)-dt);const ok=e=>e&&e.alive&&!e.drop&&!e.duel,turn=e=>{m.yaw+=clamp(clampA(Math.atan2(e.pos.x-m.x,e.pos.z-m.z)-m.yaw),-2.4*dt,2.4*dt)};
  if(a.id<0){a.p-=dt;let e=this.ents.get(a.nx);if(!ok(e)){const q=this.anNext(a.la>=0?a.la:a.nx);e=this.ents.get(q);if(!ok(e))e=this.list.find(ok);if(!e){a.p=2;return}a.nx=e.id;if(a.sd){a.sd=0;a.p=Math.max(a.p,TELL)}}
   turn(e);if(a.p<=TELL){if(!a.sd){a.sd=1;m.n=e.name;this.emit({k:'drn',i:e.id,n:e.name})}m.rd=clamp(1-a.p/TELL,.02,1)}if(a.p<=0){a.id=m.tgt=e.id;a.t=READ;a.p=0;a.sd=0;a.nx=this.anNext(a.id);m.path=null;m.pT=0}return}
  const T=this.ents.get(a.id);a.t-=dt;if(!ok(T)||T.knocked||a.t<=0){a.nx=this.anNext(a.id);a.la=a.id;a.id=-1;a.t=0;a.p=PAUSE;m.tgt=-1;return}
  if((m.think-=dt)<0){m.think=.15;if((m.nT=(m.nT||0)-.15)<0){m.nT=.6;a.nx=this.anNext(a.id)}
   // light on his paper. It has to come from the front
   for(const e of this.list){if(!e.alive||e.drop||e.knocked||e.hid>=0||e.bot&&e===T)continue;const l=D(e.pos.x,e.pos.z,m.x,m.z)||1;if((Math.sin(m.yaw)*(e.pos.x-m.x)+Math.cos(m.yaw)*(e.pos.z-m.z))/l>.2&&this.dnLight(m,e,18)){m.tl=.3;break}}}
  if(a.t>READ-.9){turn(T);return}const q=D(T.pos.x,T.pos.z,m.x,m.z);
  if(q<2.2&&Math.abs(T.pos.y-m.y)<3.5){turn(T);if(!(T.car>=0)&&t-(T.drT===undefined?-99:T.drT)>9){if(T.hid>=0)this.dmHide(T,-1);this.drGrab(m,T)}return}
  // through doors and round houses. A wardrobe does not hide anybody from him
  if((m.pT-=dt)<0){m.pT=.9;m.path=null;if(!(q<26&&NAV.lineClear(m.x,m.z,T.pos.x,T.pos.z))){m.path=NAV.findPath(m.x,m.z,T.pos.x,T.pos.z,3500);m.pi=0}}
  let x=T.pos.x,z=T.pos.z;const P=m.path;if(P&&P.length){while(m.pi<P.length-1&&D(P[m.pi][0],P[m.pi][1],m.x,m.z)<.9)m.pi++;x=P[m.pi][0];z=P[m.pi][1]}this.drStep(m,x,z,PACE*(m.tl>0?.5:1),dt);
  if(m.jam>2.8){m.jam=0;if(!this.drWatched(m,60)){const s=this.drHide(T.pos.x,T.pos.z,Math.max(14,q*.8),Math.max(24,q+6));if(s){m.x=s.x;m.y=s.y;m.z=s.z}}}},
 // ---- everybody hears the name, and the screen says who is next
 anEvent(ev){const d=this.dr,me=ev.i===this.myId;d.snd.at('bell',this.me.pos,.5);setTimeout(()=>{if(this.dr===d&&!this.over)this.mdSay('Tonight, '+(ev.n||'somebody')+'.',{how:'low',gain:1.5,echo:.5})},350);if(me&&this.me.alive){this.view.shake=Math.max(this.view.shake,.25);this.hud.toast('He read your name. Keep walking. Light on his paper slows him down','#ff9a8a')}},
 anPaint(){const d=this.dr;if(!d.anE){const q=d.dom;d.anE=q.querySelector('.an');if(!d.anE){const e=d.anE=document.createElement('div');e.className='an';q.appendChild(e);const c=document.createElement('style');c.textContent='#dread .an{position:absolute;left:50%;top:calc(max(12px,env(safe-area-inset-top)) + 84px);transform:translateX(-50%);font:700 14px var(--ui,system-ui);color:#e8dfc8;text-shadow:0 1px 4px #000;white-space:nowrap}#dread .an.me{color:#ff8a78;font-size:17px}body.scared #dread .an,body.clung #dread .an{opacity:0}body.tp #dread .an{font-size:12px}';document.head.appendChild(c)}}
  const a=d.an,nm=id=>{const e=this.ents.get(id);return id===this.myId?'you':e?e.name:'nobody'};let txt='',cls='an';if(a&&!this.over){if(a.id>=0){cls=a.id===this.myId?'an me':'an';txt='The Announcer wants '+nm(a.id)+' · '+Math.ceil(a.t)+' s'+(a.nx>=0&&a.nx!==a.id?' · next: '+nm(a.nx):'')}else if(a.nx>=0&&a.p<PAUSE)txt='The Announcer · next: '+nm(a.nx)}
  if(d.anX!==txt){d.anX=txt;d.anE.textContent=txt}if(d.anC!==cls){d.anC=cls;d.anE.className=cls}},
 dnThink(m,prey,dt){
  const d=this.dr,t=this.t,near=()=>{let b=null,bd=1e9;for(const e of prey){const q=D(e.pos.x,e.pos.z,m.x,m.z);if(q<bd){bd=q;b=e}}return[b,bd]};if(!m.set){m.set=1;this.dnPlace(m);return}
  const T=this.ents.get(m.tgt),live=T&&T.alive&&!T.drop&&!(T.hid>=0);
  if(m.ty===CHI){if(m.st===1){m.lv=5;if(!live){m.gone=5;return}this.dnRush(m,T,11.5,6,dt);return}
   let on=null;for(const e of prey){if(D(e.pos.x,e.pos.z,m.x,m.z)<1.25&&Math.abs(e.pos.y-m.y)<2&&this.dnGo(m,e))return;if(!on&&this.dnLight(m,e,17))on=e}m.lit=clamp((m.lit||0)+(on?dt:-dt*.5),0,3);if(on&&m.lit>2.3){if(this.dnGo(m,on))return;m.lit=2.2}m.lv=Math.min(5,m.lit/.46|0);   // a button for every 0.46 s
   const[,q]=near();if(m.t>38&&q>16&&!this.drWatched(m,40))m.gone=.3;return}
  if(m.ty===CRA){if(m.st===1){if(m.y>m.fy+.05&&m.fall!==0){m.y=Math.max(m.fy,m.y-13*dt);m.pose=0;return}m.fall=0;if(!live){m.gone=6;return}this.dnRush(m,T,8.6,5,dt);return}
   m.fall=1;let see=null;for(const e of prey){if(Math.abs(e.pos.y-m.fy)>2.5)continue;const q=D(e.pos.x,e.pos.z,m.x,m.z);if(this.dnLight(m,e,11))see=e;if(q<1.9&&m.t>1.5&&this.dnGo(m,e))return}
   m.lit=clamp((m.lit||0)+(see?dt:-dt),0,2);if(m.lit>1.5){m.gone=9;this.emit({k:'drh',m:CRA,x:m.x,y:m.y,z:m.z,s:1});return}
   // it follows whoever is in the room, along the ceiling. Somebody in a wardrobe it waits for, right above the door
   const h=m.hs,b=h&&h.b;let e=null,ex=0,ez=0;if(b)for(const o of this.list)if(o.alive&&!o.drop&&!(o.cloakT>0)&&o.pos.x>b.x0&&o.pos.x<b.x1&&o.pos.z>b.z0&&o.pos.z<b.z1&&Math.abs(o.pos.y-m.fy)<2.5){e=o;const w=o.hid>=0&&d.ro[o.hid];ex=w?w.x+Math.sin(w.ry)*1.2:o.pos.x;ez=w?w.z+Math.cos(w.ry)*1.2:o.pos.z}m.sp=0;
   if(e&&!see){const l=D(ex,ez,m.x,m.z)||1,s=Math.min(l,1.7*dt),x=clamp(m.x+(ex-m.x)/l*s,b.x0+.7,b.x1-.7),z=clamp(m.z+(ez-m.z)/l*s,b.z0+.7,b.z1-.7);if(l>.3&&!W.blocked(x,m.fy+1.1,z,.3,.9,.1)){m.x=x;m.z=z;m.sp=1.7;m.yaw=Math.atan2(ex-m.x,ez-m.z)}m.t=Math.min(m.t,30)}
   if(m.t>45&&!e)m.gone=.5;return}
  if(m.ty===CAL){if(m.st===1){m.pose=0;if(!live){m.gone=6;return}this.dnRush(m,T,12,3.4,dt);return}
   const[b,q]=near();if(b&&q<6.8&&!this.drLit(b.pos.x,b.pos.z)&&this.dnGo(m,b))return;
   // it calls twice. The first voice is thrown to the other side of you, the throat full of it. The second one, 2.2 s later, is where it really sits
   if((m.callT-=dt)<0){m.callT=9+R()*4;m.c2=2.7;m.cn=0;m.cs=R()*4|0}
   if(m.c2>0){m.c2-=dt;if(!m.cn&&m.c2<2.2){m.cn=1;let x=m.x,z=m.z;if(b){const a=Math.atan2(b.pos.z-m.z,b.pos.x-m.x)+(R()-.5)*1.2,l=13+R()*7;x=b.pos.x+Math.cos(a)*l;z=b.pos.z+Math.sin(a)*l}this.emit({k:'drv',x,y:Math.max(W.H(x,z),W.FLOOD.y),z,n:m.n,s:m.cs,v:1})}else if(m.c2<=0)this.emit({k:'drv',x:m.x,y:m.y,z:m.z,n:m.n,s:m.cs,v:2})}
   m.pose=m.c2>1?1:0;if(b)m.yaw=Math.atan2(b.pos.x-m.x,b.pos.z-m.z);if(m.t>48&&q>13)m.gone=.4;return}
  if(m.ty===MIR){if(!live||T.car>=0){m.gone=4;return}
   // it walks exactly where you walked, four seconds late, and does not stop where you stopped. When it rushes, those four seconds run out
   if(m.st===1){m.dl=Math.max(0,m.dl-dt);if(m.t>3.4){m.gone=6+R()*8;m.st=0;return}}const p=this.drTrail(T,m.dl);if(!p){m.gone=3;return}const l=D(p.x,p.z,m.x,m.z);if(l>6||this.drLit(p.x,p.z,1)){m.gone=5;return}
   m.sp=l/Math.max(dt,.01);m.x=p.x;m.y=p.y;m.z=p.z;m.yaw=p.yaw+Math.PI;if(m.st===1)return;if(D(m.x,m.z,T.pos.x,T.pos.z)<3.4){if(!this.dnGo(m,T))m.gone=6;return}if(m.t>m.till&&!this.dnGo(m,T))m.till=m.t+6;return}
  // v120: the Usher walks his round and swings his torch from side to side. He sees whoever his light falls on, and from far away whoever shines one back at him
  if(m.ty===USH){if(m.st===1){m.pose=0;if(!live){m.gone=6;m.st=0;return}this.dnRush(m,T,10.4,5.5,dt);return}
   let see=null,sd=1e9;for(const e of prey){const q=D(e.pos.x,e.pos.z,m.x,m.z),on=e.bot?((e.id*7+(t/9|0))%5)<2:!e.torchOff,far=on?31:e.crouch?9:15;if(q>far||q>sd||this.drLit(e.pos.x,e.pos.z)||Math.abs(e.pos.y-m.y)>4)continue;const a=Math.abs(clampA(Math.atan2(e.pos.x-m.x,e.pos.z-m.z)-m.yaw));if(a>(on?1.15:q<3?1.6:.24))continue;if(!W.losClear(m.x,m.y+1.7,m.z,e.pos.x,this.eyeOf(e)-.2,e.pos.z))continue;see=e;sd=q}
   if(see){const w=Math.atan2(see.pos.x-m.x,see.pos.z-m.z);m.hy=w;m.yaw+=clamp(clampA(w-m.yaw),-3.4*dt,3.4*dt);m.sp=0;m.pose=1;if(Math.abs(clampA(w-m.yaw))<.26)m.lock=(m.lock||0)+dt*(see.bot?.6:1);m.t=Math.min(m.t,40);if(m.lock>1.25)m.lock=this.dnGo(m,see)?0:.6;return}
   m.lock=Math.max(0,(m.lock||0)-dt*.8);m.pose=m.lock>.2?1:0;const[b,q]=near();if(m.lock>.2){m.sp=0;return}
   if(b&&q>7){if((m.wT=(m.wT||0)-dt)<0){m.wT=5+R()*4;const a=R()*6.28,r=5+R()*7;m.wx=b.pos.x+Math.cos(a)*r;m.wz=b.pos.z+Math.sin(a)*r}const y0=m.yaw;m.yaw=m.hy;this.drStep(m,m.wx,m.wz,2.3,dt);m.hy=m.yaw;void y0}else m.sp=0;m.yaw=m.hy+Math.sin(t*.85+m.id)*.62;if(m.t>70&&q>18&&!this.drWatched(m,40))m.gone=.4;return}
  if(m.ty===PAS){const c=T&&T.car>=0&&this.cars?this.cars.get(T.car):null;if(!T||!T.alive||!c){m.gone=6;return}const s=Math.sin(c.yaw),k=Math.cos(c.yaw);m.x=c.x+s*1.05+k*.42;m.z=c.z+k*1.05-s*.42;m.y=c.y+.55;m.yaw=c.yaw+Math.PI;m.sp=0;
   // looking back at it once is allowed. Twice is not
   const back=!T.bot&&Math.cos((T.yaw||0)-c.yaw)<-.45;if(back&&!m.bk)m.look++;m.bk=back;m.pose=m.look>0&&!back?1:0;if(m.look>1||m.t>m.till){if(!this.drMay(m,T)){m.look=Math.min(m.look,1);m.till=Math.max(m.till,m.t+3);return}m.gone=30;T.qui=0;T.prs=1;this.emit({k:'drj',i:T.id,m:PAS,x:m.x,z:m.z,n:''});this.carExit(T);T.drT=t;this.damage(T,46*(this.diff==='Easy'?.7:1),null,-60,false)}}},
};
