// v110 "Dead Air": how the five new ones hunt. Runs on the host, called from drThink. ty 4 Tall Child · 5 Crawler · 6 Caller · 7 Mirror · 8 Passenger
//  m.st 0 waiting, 1 coming for you. m.pose 1: on the ceiling (Crawler), singing (Caller)
import * as W from './world.js';
import {clamp,mulberry32} from './data.js';
import {artKey} from './shared.js';
const clampA=a=>{a%=6.28318;return a>3.14159?a-6.28318:a<-3.14159?a+6.28318:a};
const R=Math.random,D=(a,b,c,d)=>Math.hypot(a-c,b-d);
export const CHI=4,CRA=5,CAL=6,MIR=7,PAS=8,USH=9;
export const deadNew={
 // which of the ten come tonight, and in what order. The one that got you last time comes first
 dnOrder(){const d=this.dr,r=mulberry32((this.seed|0)+4711),L=[0,1,2,3,4,5,6,7,8,9].map(k=>[r(),k]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]),P=this.app.profile,f=P.deadBy;if(f>=0&&f<10){L.splice(L.indexOf(f),1);L.unshift(f);d.again=f}
  // a car thief is no use early, and there should always be one of the loud ones in the first three
  if(L.indexOf(PAS)<2&&L[0]!==PAS){L.splice(L.indexOf(PAS),1);L.splice(4,0,PAS)}d.order=L},
 // a free corner or ceiling of a house near somebody, out of the light
 dnHouse(e,a=9,b=55){const d=this.dr,L=d.ho.filter(h=>{const q=D(h.b.x,h.b.z,e.pos.x,e.pos.z);return q>a&&q<b&&!this.drLit(h.b.x,h.b.z,2)&&!d.mon.some(m=>m.hs===h)});return L.length?L[R()*L.length|0]:null},
 dnPlace(m){const d=this.dr,L=this.drPrey();m.st=0;m.t=0;m.pose=0;m.lit=0;m.hs=null;m.tgt=-1;if(!L.length){m.gone=2;return}const hum=L.filter(e=>!e.bot),e=hum.length&&R()<.6?hum[R()*hum.length|0]:L[R()*L.length|0];
  if(m.ty===CHI){const h=this.dnHouse(e);if(h){const b=h.b,C=[[b.x0+.75,b.z0+.75,-1,-1],[b.x1-.75,b.z0+.75,1,-1],[b.x0+.75,b.z1-.75,-1,1],[b.x1-.75,b.z1-.75,1,1]].filter(c=>D(c[0],c[1],h.door.x,h.door.z)>2&&!W.blocked(c[0],h.y+.12,c[1],.3,1.7,.3));if(C.length){const c=C[R()*C.length|0];m.x=c[0];m.z=c[1];m.y=h.y;m.yaw=Math.atan2(c[2],c[3]);m.hs=h;return}}
   const s=this.drHide(e.pos.x,e.pos.z,16,34)||this.drHide(e.pos.x,e.pos.z,20,50,false);if(s){m.x=s.x;m.y=s.y;m.z=s.z;m.yaw=R()*6.28}else m.gone=3;return}
  if(m.ty===CRA){const h=this.dnHouse(e,4,60);if(!h){m.gone=5;return}const b=h.b;for(let i=0;i<14;i++){const x=b.x0+1.2+R()*(b.x1-b.x0-2.4),z=b.z0+1.2+R()*(b.z1-b.z0-2.4),u=W.rayWorld(x,h.y+1.2,z,0,1,0,7);if(!u||u.t<1)continue;m.x=x;m.z=z;m.cy=h.y+1.2+u.t-.04;m.fy=h.y;m.y=m.cy;m.pose=1;m.hs=h;m.yaw=R()*6.28;return}m.gone=5;return}
  if(m.ty===CAL){const s=this.drHide(e.pos.x,e.pos.z,20,34)||this.drHide(e.pos.x,e.pos.z,18,40,false);if(!s){m.gone=3;return}m.x=s.x;m.y=s.y;m.z=s.z;m.tgt=e.id;const M=this.list.filter(o=>o!==e&&o.team===e.team),A=this.list.filter(o=>o!==e&&!o.alive),o=M[0]||A[R()*A.length|0]||this.list.find(q=>q!==e);m.n=o?o.name:'';m.cd=0;return}
  if(m.ty===MIR){for(let i=0;i<12;i++){const a=R()*6.28,l=11,x=e.pos.x+Math.cos(a)*l,z=e.pos.z+Math.sin(a)*l,y=W.H(x,z);if(y<.8||W.blocked(x,y+.2,z,.5,1.7,.4)||this.drLit(x,z,2)||!W.losClear(e.pos.x,e.pos.y+1.5,e.pos.z,x,y+1.5,z))continue;m.x=x;m.y=y;m.z=z;m.tgt=e.id;m.key=artKey(e.char,e.cos);m.n=e.name;m.cx=(x+e.pos.x)/2;m.cz=(z+e.pos.z)/2;m.nx=Math.cos(a);m.nz=Math.sin(a);m.till=11+R()*9;return}m.gone=4;return}
  if(m.ty===USH){const s=this.drHide(e.pos.x,e.pos.z,24,44)||this.drHide(e.pos.x,e.pos.z,20,50,false);if(!s){m.gone=3;return}m.x=s.x;m.y=s.y;m.z=s.z;m.hy=Math.atan2(e.pos.x-s.x,e.pos.z-s.z);m.yaw=m.hy;m.lock=0;return}
  if(m.ty===PAS){const c=L.find(e=>e.car>=0&&(e.carS=e.carS||this.t)&&this.t-e.carS>7);if(!c){m.gone=2.5;return}m.tgt=c.id;m.till=9+R()*10;m.look=0}},
 dnRush(m,e,sp,life,dt){m.st=1;this.drStep(m,e.pos.x,e.pos.z,m.t<.35?1:sp,dt);if(m.t>life||m.jam>1.8){m.gone=6+R()*8;m.st=0;m.jam=0}},
 dnGo(m,e){m.st=1;m.t=0;m.cd=0;m.tgt=e.id;this.emit({k:'drh',m:m.ty,x:m.x,y:m.y,z:m.z})},
 // is this player's light on it? (bots do not aim their light at anything)
 dnLight(m,e,far){if(e.bot)return D(m.x,m.z,e.pos.x,e.pos.z)<(m.ty===CRA?0:4.5)&&Math.abs(m.y-e.pos.y)<2;if(e.torchOff)return false;const dx=m.x-e.pos.x,dz=m.z-e.pos.z,l=Math.hypot(dx,dz)||1;if(l>far)return false;const cp=Math.cos(e.pitch||0),dy=(m.y+(m.pose===1&&m.ty===CRA?-.3:1.4))-this.eyeOf(e),L=Math.hypot(l,dy);if((-Math.sin(e.yaw)*dx*cp-Math.cos(e.yaw)*dz*cp+Math.sin(e.pitch||0)*dy)/L<.955)return false;return W.losClear(e.pos.x,this.eyeOf(e),e.pos.z,m.x,m.y+(m.pose===1&&m.ty===CRA?-.35:1.4),m.z)},
 dnThink(m,prey,dt){
  const d=this.dr,t=this.t,near=()=>{let b=null,bd=1e9;for(const e of prey){const q=D(e.pos.x,e.pos.z,m.x,m.z);if(q<bd){bd=q;b=e}}return[b,bd]};if(!m.set){m.set=1;this.dnPlace(m);return}
  const T=this.ents.get(m.tgt),live=T&&T.alive&&!T.drop&&!(T.hid>=0);
  if(m.ty===CHI){if(m.st===1){if(!live){m.gone=5;return}this.dnRush(m,T,11.5,6,dt);return}
   let on=null;for(const e of prey){if(D(e.pos.x,e.pos.z,m.x,m.z)<1.25&&Math.abs(e.pos.y-m.y)<2){this.dnGo(m,e);return}if(!on&&this.dnLight(m,e,17))on=e}m.lit=clamp((m.lit||0)+(on?dt:-dt*.5),0,3);if(on&&m.lit>2.3){this.dnGo(m,on);return}
   const[,q]=near();if(m.t>38&&q>16&&!this.drWatched(m,40))m.gone=.3;return}
  if(m.ty===CRA){if(m.st===1){if(m.y>m.fy+.05&&m.fall!==0){m.y=Math.max(m.fy,m.y-13*dt);m.pose=0;return}m.fall=0;if(!live){m.gone=6;return}this.dnRush(m,T,8.6,5,dt);return}
   m.fall=1;let see=null;for(const e of prey){if(Math.abs(e.pos.y-m.fy)>2.5)continue;const q=D(e.pos.x,e.pos.z,m.x,m.z);if(this.dnLight(m,e,11))see=e;if(q<1.9&&m.t>1.5){this.dnGo(m,e);return}}
   m.lit=clamp((m.lit||0)+(see?dt:-dt),0,2);if(m.lit>1.5){m.gone=9;this.emit({k:'drh',m:CRA,x:m.x,y:m.y,z:m.z,s:1});return}
   // it follows whoever is in the room, along the ceiling
   const h=m.hs,b=h&&h.b;let e=null;if(b)for(const o of prey)if(o.pos.x>b.x0&&o.pos.x<b.x1&&o.pos.z>b.z0&&o.pos.z<b.z1&&Math.abs(o.pos.y-m.fy)<2.5)e=o;m.sp=0;
   if(e&&!see){const l=D(e.pos.x,e.pos.z,m.x,m.z)||1,s=Math.min(l,1.7*dt),x=clamp(m.x+(e.pos.x-m.x)/l*s,b.x0+.7,b.x1-.7),z=clamp(m.z+(e.pos.z-m.z)/l*s,b.z0+.7,b.z1-.7);if(!W.blocked(x,m.fy+1.1,z,.3,.9,.1)){m.x=x;m.z=z;m.sp=1.7}m.yaw=Math.atan2(e.pos.x-m.x,e.pos.z-m.z);m.t=Math.min(m.t,30)}
   if(m.t>45&&!e)m.gone=.5;return}
  if(m.ty===CAL){if(m.st===1){m.pose=0;if(!live){m.gone=6;return}this.dnRush(m,T,12,3.4,dt);return}
   const[b,q]=near();if(b&&q<6.8&&!this.drLit(b.pos.x,b.pos.z)){this.dnGo(m,b);return}if((m.callT=(m.callT===undefined?1.5:m.callT)-dt)<0){m.callT=6+R()*4;m.sing=2.4;this.emit({k:'drv',x:m.x,y:m.y,z:m.z,n:m.n,s:R()*4|0})}m.sing=Math.max(0,(m.sing||0)-dt);m.pose=m.sing>0?1:0;if(b)m.yaw=Math.atan2(b.pos.x-m.x,b.pos.z-m.z);if(m.t>48&&q>13)m.gone=.4;return}
  if(m.ty===MIR){if(!live||T.car>=0){m.gone=4;return}if(m.st===1){this.dnRush(m,T,10.8,5,dt);return}
   // your own movements, the wrong way round. After a while it is a moment late. Then it stops
   if(m.t<m.till){const dx=T.pos.x-m.cx,dz=T.pos.z-m.cz,k=2*(dx*m.nx+dz*m.nz),x=T.pos.x-k*m.nx,z=T.pos.z-k*m.nz,y=W.groundAt(x,z,m.y+1.2,.3,1.4),q=D(x,z,T.pos.x,T.pos.z);if(q>30||this.drLit(x,z,1)){m.gone=5;return}if(q<3.4){this.dnGo(m,T);return}if(W.blocked(x,y+.25,z,.3,1.3,.5)||Math.abs(y-m.y)>1.6){m.till=Math.min(m.till,m.t+.2);return}m.sp=D(x,z,m.x,m.z)/Math.max(dt,.01);m.x=x;m.z=z;m.y=y+Math.max(0,T.pos.y-W.groundAt(T.pos.x,T.pos.z,T.pos.y+.3,.3,.5));m.yaw=Math.atan2(T.pos.x-x,T.pos.z-z);return}
   m.sp=0;m.y=W.groundAt(m.x,m.z,m.y+.6,.3,.6);m.yaw=Math.atan2(T.pos.x-m.x,T.pos.z-m.z);if(m.t>m.till+2)this.dnGo(m,T);return}
  // v120: the Usher walks his round and swings his torch from side to side. He sees whoever his light falls on, and from far away whoever shines one back at him
  if(m.ty===USH){if(m.st===1){m.pose=0;if(!live){m.gone=6;m.st=0;return}this.dnRush(m,T,10.4,5.5,dt);return}
   let see=null,sd=1e9;for(const e of prey){const q=D(e.pos.x,e.pos.z,m.x,m.z),on=e.bot?((e.id*7+(t/9|0))%5)<2:!e.torchOff,far=on?31:e.crouch?9:15;if(q>far||q>sd||this.drLit(e.pos.x,e.pos.z)||Math.abs(e.pos.y-m.y)>4)continue;const a=Math.abs(clampA(Math.atan2(e.pos.x-m.x,e.pos.z-m.z)-m.yaw));if(a>(on?1.15:q<3?1.6:.24))continue;if(!W.losClear(m.x,m.y+1.7,m.z,e.pos.x,this.eyeOf(e)-.2,e.pos.z))continue;see=e;sd=q}
   if(see){const w=Math.atan2(see.pos.x-m.x,see.pos.z-m.z);m.hy=w;m.yaw+=clamp(clampA(w-m.yaw),-3.4*dt,3.4*dt);m.sp=0;m.pose=1;if(Math.abs(clampA(w-m.yaw))<.26)m.lock=(m.lock||0)+dt*(see.bot?.6:1);m.t=Math.min(m.t,40);if(m.lock>1.25){m.lock=0;this.dnGo(m,see)}return}
   m.lock=Math.max(0,(m.lock||0)-dt*.8);m.pose=m.lock>.2?1:0;const[b,q]=near();if(m.lock>.2){m.sp=0;return}
   if(b&&q>7){if((m.wT=(m.wT||0)-dt)<0){m.wT=5+R()*4;const a=R()*6.28,r=5+R()*7;m.wx=b.pos.x+Math.cos(a)*r;m.wz=b.pos.z+Math.sin(a)*r}const y0=m.yaw;m.yaw=m.hy;this.drStep(m,m.wx,m.wz,2.3,dt);m.hy=m.yaw;void y0}else m.sp=0;m.yaw=m.hy+Math.sin(t*.85+m.id)*.62;if(m.t>70&&q>18&&!this.drWatched(m,40))m.gone=.4;return}
  if(m.ty===PAS){const c=T&&T.car>=0&&this.cars?this.cars.get(T.car):null;if(!T||!T.alive||!c){m.gone=6;return}const s=Math.sin(c.yaw),k=Math.cos(c.yaw);m.x=c.x+s*1.05+k*.42;m.z=c.z+k*1.05-s*.42;m.y=c.y+.55;m.yaw=c.yaw+Math.PI;m.sp=0;
   // looking back at it once is allowed. Twice is not
   const back=!T.bot&&Math.cos((T.yaw||0)-c.yaw)<-.45;if(back&&!m.bk)m.look++;m.bk=back;if(m.look>1||m.t>m.till){m.gone=30;this.emit({k:'drj',i:T.id,m:PAS,x:m.x,z:m.z,n:''});this.carExit(T);T.drT=t;this.damage(T,46*(this.diff==='Easy'?.7:1),null,-60,false)}}},
};
