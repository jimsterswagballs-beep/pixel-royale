// v132 "Pixel Panic": three things.
//  the bear warning: a glow and his face at the edge of the screen on the side he comes from, a heartbeat, heavy steps, lights that dip (cwBearTick)
//  ghosts: in a crew, whoever is out floats about as a ghost until the next round. Boo scares foes off, Point marks pixels for everybody (cwGhost…)
//  foe 57 Flip Flop: changes the places of two people, or of you and a foe · foe 58 Angry Man: runs after whoever took the most pixels this round (cwFoe5)
//  host: cwBoo, cwPin, cwGhostBot, cwFoe5 · everybody: onCw5 (events boo, pin, flw, flx, ang, agw)
import {clamp,lerp} from './data.js';
import * as M from './crewmap.js';
import {portrait,FOES} from './crewfoes.js';
const R=Math.random,TAU=Math.PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),OY=M.OY,BOO=8,PIN=5,BOOR=7.5,$=i=>document.getElementById(i);
// who does not mind a ghost: the train, and those who are on somebody's screen anyway
const BRAVE=new Set([2,8,9,13,56]);
export const crewGhost={
 // ================================================================== the bear warning
 cwBearTick(dt){const c=this.cw,me=this.me,q=$('cw');if(!q)return;let o=$('cwBr');if(!o){o=document.createElement('div');o.id='cwBr';o.innerHTML='<i></i><img alt="">';q.prepend(o)}const g=o.firstChild,im=o.lastChild;
  let f=null,d=99;if(this.cwUp(me)&&!c.K&&(c.st==='play'||c.st==='new'))for(const b of c.foes)if(b.k===0){const l=D(b.x,b.z,me.pos.x,me.pos.z);if(l<d){d=l;f=b}}
  const B=c.br||(c.br={k:0,t:0,p:0,f:0,ft:1,sy:-99,x:0,y:0}),want=f&&f.st!==1?clamp(1-(d-3.5)/16,0,1):0;B.k=lerp(B.k,want,1-Math.exp(-(want>B.k?7:3)*dt));B.p=Math.max(0,B.p-dt*3.2);B.dim=0;
  if(B.k<.02||!f){if(B.on){B.on=0;o.style.display='none'}return}if(!B.on){B.on=1;o.style.display='block';B.nw=1}
  // his heart, or yours
  if((B.t-=dt*(1+1.9*B.k))<0){B.t=1;B.p=1;if(B.k>.12)this.audio.play('cwbeat',null,.25+.75*B.k)}
  const a=Math.atan2(f.x-me.pos.x,-(f.z-me.pos.z))+me.yaw+(this.cwView===1?Math.PI:0),s=Math.sin(a),C=Math.cos(a),W=innerWidth,H=innerHeight,e=Math.min(W/2/Math.max(.001,Math.abs(s)),H/2/Math.max(.001,Math.abs(C))),X=W/2+s*e,Y=H/2-C*e,m=B.nw?1:1-Math.exp(-12*dt);B.nw=0;B.x=lerp(B.x,X,m);B.y=lerp(B.y,Y,m);
  const ang=Math.abs(Math.atan2(s,C)),side=clamp((ang-.35)/.5,0,1),rf=(this.app.settings||{}).reduceFlash,k=B.k*(rf?.8:.62+.38*B.p);
  g.style.transform=`translate(${B.x.toFixed(0)}px,${B.y.toFixed(0)}px) scale(${(.55+.6*B.k).toFixed(3)})`;g.style.opacity=(k*(.45+.55*side)).toFixed(2);
  // his face, when you cannot see him yourself
  const z=clamp(H*.11,42,88);if(!im.src||B.im!==1){const pc=portrait('cuddle','a',2);if(pc.src){im.src=pc.src;B.im=1}}im.style.width=z+'px';im.style.opacity=(side*clamp(B.k*1.6,0,1)).toFixed(2);
  im.style.transform=`translate(${(clamp(B.x,z*.8,W-z*.8)-z/2).toFixed(0)}px,${(clamp(B.y,H*.2,H*.72)-z/2).toFixed(0)}px) rotate(${(Math.sin(this.t*9)*6*B.k).toFixed(1)}deg) scale(${(.75+.35*B.k+.12*B.p).toFixed(3)})`;
  // the lights dip when he is near: never more than twice a second, and not at all with "reduce flashing"
  if(rf)B.dim=.16*B.k;else if(B.k>.42){if((B.ft-=dt)<0){if(B.f){B.f=0;B.ft=.5+R()*1.1*(1.5-B.k)}else{B.f=.3+.35*B.k;B.ft=.1+R()*.12}}B.dim=B.f}else B.f=0;
  if(B.k>.5&&ang>2&&this.t-B.sy>25){B.sy=this.t;this.cwPop2('Behind you','#ffb52e')}},
 // how heavy one of his steps is, for you
 cwBearStep(f,p){const l=D(f.x,f.z,this.me.pos.x,this.me.pos.z);this.audio.play('cwstomp',p,f.mad?1.5:1.2);if(this.cwUp(this.me)&&l<11)this.view.shake=Math.max(this.view.shake,.22*(1-l/11))},
 // ================================================================== ghosts
 cwGhost(e){return !!this.cw&&this.cwOut(e)},
 cwGhostMove(e,f,s,dt,v=13){const sy=Math.sin(e.yaw),cy=Math.cos(e.yaw),l=Math.max(1,Math.hypot(f,s)),k=1-Math.exp(-7*dt),P=e.pos;e.vel.x=lerp(e.vel.x,(-sy*f+cy*s)/l*v,k);e.vel.z=lerp(e.vel.z,(-cy*f-sy*s)/l*v,k);e.vel.y=0;P.x=clamp(P.x+e.vel.x*dt,-M.XB,M.XB);P.z=clamp(P.z+e.vel.z*dt,-M.ZB,M.ZB);P.y=lerp(P.y,OY+.55+.22*Math.sin(this.t*2.4+e.id),k);e.grounded=true;e.dash=null;e.flags=this.packFlags(e)},
 // you, as a ghost: called instead of walking
 cwGhostMe(inp,dt,act){const me=this.me,I=this.input,c=this.cw,go=c.st==='play'||c.st==='boss';me.cwGb=Math.max(0,(me.cwGb||0)-dt);me.cwGp=Math.max(0,(me.cwGp||0)-dt);me.cwGt=(me.cwGt||0)+dt;this.cwGhostMove(me,act?inp.f:0,act?inp.s:0,dt);if(!act||!go)return;
  if((I.pressed('fire')||I.pressed('interact'))&&me.cwGb<=0){me.cwGb=BOO;if(this.role==='client')this.net.toHost({t:'cw',a:'boo'});else this.cwBoo(me)}
  if((I.pressed('aim')||I.pressed('sprint')||I.pressed('ab1')||I.pressed('roll'))&&me.cwGp<=0&&!c.K){me.cwGp=PIN;if(this.role==='client')this.net.toHost({t:'cw',a:'pin'});else this.cwPin(me)}},
 cwBoo(e){const c=this.cw,t=this.t;if(!this.cwGhost(e)||t<(e.cwBo||0)-.4||c.st!=='play'&&c.st!=='boss')return;e.cwBo=t+BOO;const x=e.pos.x,z=e.pos.z;let n=0;
  if(c.K){if(D(c.K.x,c.K.z,x,z)<10){this.cwBoss7(e,8);n=1}}
  else for(const f of c.foes){if(BRAVE.has(f.k)||f.k>=20&&f.k<50||D(f.x,f.z,x,z)>BOOR||f.k===0&&f.st===1)continue;n++;f.sc=t+(f.k===0?1.8:2.8);f.sx=x;f.sz=z;if(f.k===55&&f.st===1)f.t=99;else if(f.k===57&&f.st===1)this.emit({k:'cw',a:'flx'});if(f.k===5)c.spot=null;f.st=0;f.aux=0;f.two=0;f.cd=Math.max(f.cd,2.5);f.nx=0}
  this.emit({k:'cw',a:'boo',i:e.id,x:+x.toFixed(1),z:+z.toFixed(1),n})},
 // true while a foe is running from a ghost
 cwScared(f,dt){if(!(f.sc>this.t))return false;const a=Math.atan2(f.x-f.sx,f.z-f.sz);this.cwGo(f,f.x+Math.sin(a)*8,f.z+Math.cos(a)*8,f.k===0?8:12,dt,9);this.cwFace(f,f.x+Math.sin(a),f.z+Math.cos(a),dt,14);f.x=clamp(f.x,-M.XB,M.XB);f.z=clamp(f.z,-M.ZB,M.ZB);return true},
 cwPin(e){const c=this.cw,t=this.t;if(!this.cwGhost(e)||t<(e.cwPi||0)-.4||c.st!=='play')return;e.cwPi=t+PIN;const L=c.px.map((p,i)=>[p.on?D(p.x,p.z,e.pos.x,e.pos.z):1e9,i]).filter(q=>q[0]<22).sort((a,b)=>a[0]-b[0]).slice(0,5).map(q=>q[1]);this.emit({k:'cw',a:'pin',i:e.id,l:L})},
 // a bot who is out keeps close to somebody who is not, people first
 cwGhostBot(e,B,dt){const t=this.t,c=this.cw,P=e.pos;let q=this.ents.get(B.gh);if(!q||!this.cwUp(q)||(B.ght||0)<t){B.ght=t+5+R()*5;const L=this.list.filter(o=>this.cwUp(o)).map(o=>[R()+(o.bot?0:.35),o]).sort((a,b)=>b[0]-a[0]);q=L.length?L[0][1]:null;B.gh=q?q.id:-1;B.ga=R()*TAU}if(!q){this.cwGhostMove(e,0,0,dt);return}
  const x=q.pos.x+Math.sin(B.ga+t*.3)*3.4,z=q.pos.z+Math.cos(B.ga+t*.3)*3.4,l=D(x,z,P.x,P.z);e.yaw=Math.atan2(-(x-P.x),-(z-P.z));this.cwGhostMove(e,clamp(l/3,0,1),0,dt,10);
  if((B.gb=(B.gb===undefined?6+R()*6:B.gb)-dt)<0){if(c.st==='play'&&c.foes.some(f=>!BRAVE.has(f.k)&&(f.k<20||f.k>=50)&&D(f.x,f.z,P.x,P.z)<5)){B.gb=17+R()*8;this.cwBoo(e)}else B.gb=.4}
  if((B.gp=(B.gp===undefined?5+R()*8:B.gp)-dt)<0){B.gp=15+R()*10;this.cwPin(e)}},
 // back in a body: put him somewhere he can stand
 cwLand(e){const q=M.navNear(e.pos.x,e.pos.z),p=q<0?[M.ST.x,M.ST.z]:M.navP(q);if(!this.cw.K){e.pos.x=p[0];e.pos.z=p[1]}e.pos.y=OY+.02;e.vel.set(0,0,0);e.rpos.copy(e.pos);if(e.cwB)e.cwB.path=null},
 // ================================================================== the two new guys
 cwFoe5(f,e,P,l,dt,play,df){const c=this.cw,t=this.t;
  if(f.k===57){const a=Math.atan2(f.x-P.x,f.z-P.z);
   if(f.st===0){this.cwGo(f,P.x+Math.sin(a+.13)*7,P.z+Math.cos(a+.13)*7,6.5,dt,3);this.cwFace(f,P.x,P.z,dt);if(!play||f.cd>0||c.left<3)return;
    const L=this.cwSome(2),W=c.foes.filter(q=>(q.k<20||q.k>=50)&&!BRAVE.has(q.k)&&q.k!==57&&q.k!==55&&(q.st===0||q.k===0&&q.st!==1)&&!(q.sc>t));f.pa=null;if(L.length>1&&(R()<.7||!W.length))f.pa=[L[0].id,L[1].id,-1];else if(L.length&&W.length)f.pa=[L[0].id,-1,W[R()*W.length|0].id];if(!f.pa){f.cd=3;return}
    f.st=1;f.t=0;f.nx=99;this.emit({k:'cw',a:'flw',l:f.pa})}
   else{f.vx*=.85;f.vz*=.85;f.aux=clamp(f.t/2,0,1);if(f.t<2)return;const A=this.ents.get(f.pa[0]),B=this.ents.get(f.pa[1]),q=f.pa[2]>=0||f.pa[2]===0?c.foes.find(o=>o.id===f.pa[2]):null;f.st=0;f.aux=0;f.nx=0;f.cd=(13+R()*7)/df;const at=(x,z)=>{const n=M.navNear(x,z);return n<0?null:M.navP(n).map(v=>+v.toFixed(1))};
    if(!A||!this.cwFree(A)||!play)return;if(B&&this.cwFree(B)){this.emit({k:'cw',a:'swap',fl:1,l:[[A.id,+B.pos.x.toFixed(1),+B.pos.z.toFixed(1)],[B.id,+A.pos.x.toFixed(1),+A.pos.z.toFixed(1)]]});A.cwInv=Math.max(A.cwInv,t+1.4);B.cwInv=Math.max(B.cwInv,t+1.4)}
    else if(q){const p=at(q.x,q.z);if(!p)return;q.x=A.pos.x;q.z=A.pos.z;q.vx=q.vz=0;q.nx=0;this.emit({k:'cw',a:'swap',fl:2,l:[[A.id,p[0],p[1]]]});A.cwInv=Math.max(A.cwInv,t+1.6)}}
   return}
  // Angry Man counts what everybody took this round
  f.nx=9;if(f.st<2&&(f.lk=(f.lk||0)-dt)<0||!this.cwFree(e)){f.lk=.6;let b=null,bs=-1;for(const q of this.list)if(this.cwFree(q)){const n=this.cwStat(q.id).px-(q.cwP0||0)+(q.id===f.vic?2.5:0);if(n>bs){bs=n;b=q}}if(!b)return;if(b.id!==f.vic){f.vic=b.id;if(play)this.emit({k:'cw',a:'ang',i:b.id})}f.tg=b.id;e=b;P=b.pos;l=D(P.x,P.z,f.x,f.z)}
  const tired=()=>{f.st=3;f.t=0;f.aux=0;f.cd=(4+R()*2.5)/df},hot=1+(this.list.length===1?Math.min(.22,(e.cwCb||0)*.008):0);
  if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z),q=f.cd<0?4:9;this.cwGo(f,P.x+Math.sin(a+.05)*q,P.z+Math.cos(a+.05)*q,(f.cd<0?8:5.6)*df*hot,dt,3.5);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<9){f.st=1;f.t=0;this.emit({k:'cw',a:'agw',i:e.id,x:+f.x.toFixed(1),z:+f.z.toFixed(1)})}}
  else if(f.st===1){f.vx*=.82;f.vz*=.82;this.cwFace(f,P.x,P.z,dt,14);f.aux=clamp(f.t/.85,0,1);if(f.t>.85/df){f.st=2;f.t=0;f.aux=0;f.vx=Math.sin(f.yaw)*6;f.vz=Math.cos(f.yaw)*6}}
  else if(f.st===2){this.cwGo(f,P.x,P.z,12.6*df*hot,dt,2.3);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,12);for(const q of this.list)if(this.cwFree(q)&&q.pos.y-OY<2.6&&D(q.pos.x,q.pos.z,f.x,f.z)<1.4&&q.cwInv<=t){this.cwHit(q,58,{par:1,x:f.x,z:f.z});tired();break}if(f.st===2&&(f.t>2.4||!play))tired()}
  else{f.vx*=.88;f.vz*=.88;f.aux=clamp(1-f.t/2.4,0,1);if(f.t>2.4){f.st=0;f.t=0;f.aux=0}}},
 // ================================================================== what everybody sees
 onCw5(ev){const c=this.cw,me=this.me,t=this.t,e=ev.i!==undefined?this.ents.get(ev.i):null,mine=e===me,fx=this.fx,au=this.audio,V=(x,y,z)=>({x,y,z});switch(ev.a){
  case'boo':{const p=V(ev.x,OY+1.2,ev.z);fx.ring(p,BOOR,'#bfe8ff',.5);fx.ring(p,BOOR*.55,'#ffffff',.35);fx.burst(p.x,p.y,p.z,36,9,'#d8f2ff',.6,0);au.play('cwboo2',mine?null:p,1);if(c.kids)for(const[id,k]of c.kids)if(D(k.e.rpos.x,k.e.rpos.z,ev.x,ev.z)<BOOR)this.cwKidBye(id);
   if(mine)this.cwPop2(ev.n?'Boo':'Nobody there','#bfe8ff');else if(ev.n&&e&&this.cwUp(me)&&D(ev.x,ev.z,me.pos.x,me.pos.z)<9){this.cwPop2('Boo','#bfe8ff');this.cwSay(e.name+' scared them off','#bfe8ff')}return true}
  case'pin':{let n=0;for(const i of ev.l||[]){const p=c.px[i];if(p&&p.on){p.pn=t+9;n++;fx.burst(p.x,OY+1,p.z,8,4,'#bfe8ff',.5,0)}}if(mine)this.cwPop2(n?'Marked '+n:'No pixels here','#bfe8ff');else if(n&&e&&!e.bot)this.cwSay(e.name+' found pixels','#bfe8ff');if(n)au.play('cwding',mine?null:V(ev.l.length?c.px[ev.l[0]].x:0,OY+1,ev.l.length?c.px[ev.l[0]].z:0),.6);return true}
  case'flw':{const L=ev.l;if(L[0]===me.id||L[1]===me.id){const o=L[0]===me.id?this.ents.get(L[1]):this.ents.get(L[0]),f=L[2]>=0?c.foes.find(q=>q.id===L[2]):null,n=o?o.name:f&&FOES[f.k]?FOES[f.k].n:'a foe';this.cwBig('SWAP','You and '+n+', in two seconds',1.8,'puzzle','#ff7a7a');for(let i=0;i<3;i++)this.cwLater(.1+i*.6,()=>au.play('cwtick',null,.8))}return true}
  case'flx':this.cwSay('Flip Flop forgot what he was doing','#8ab4ff');return true;
  case'swap':if(ev.fl){for(const q of ev.l){const o=this.ents.get(q[0]);if(o)fx.ring(V(o.rpos.x,OY+1,o.rpos.z),2.4,'#ff5a5a',.4)}if(ev.fl===1&&!ev.l.some(q=>q[0]===me.id)){const A=this.ents.get(ev.l[0][0]),B=this.ents.get(ev.l[1][0]);for(const[i,x,z]of ev.l){const q=this.ents.get(i);if(!q)continue;if(q.bot&&this.role!=='client'){q.pos.x=x;q.pos.z=z;q.vel.set(0,0,0);q.rpos.copy(q.pos);if(q.cwB)q.cwB.path=null}q.cwInv=Math.max(q.cwInv,t+.8)}if(A&&B)this.cwSay(A.name+' and '+B.name+' were swapped','#8ab4ff');au.play('whoosh',V(ev.l[0][1],OY+1,ev.l[0][2]),1);return true}}return false;
  case'ang':if(mine){this.cwPop2(this.list.length>1?'You have the most. He hates that':'He is after you','#ff6a5a');au.play('zgroan',null,.5)}else if(e&&this.list.length>1)this.cwSay('Angry Man is after '+e.name,'#ff6a5a');return true;
  case'agw':{const p=V(ev.x,OY+1.5,ev.z);au.play('zgroan',p,1.4);fx.ring(p,2.4,'#ff4a3a',.4);if(mine)this.cwPop2('Taunt just before he hits you','#ff6a5a');return true}
  case'ta':if(this.role!=='client'&&e&&this.cwUp(e))for(const f of c.foes)if(f.k===57&&f.st===1&&D(f.x,f.z,e.pos.x,e.pos.z)<5.5){f.st=0;f.t=0;f.aux=0;f.nx=0;f.cd=8+R()*4;this.emit({k:'cw',a:'flx'})}return false}
  return false},
};
