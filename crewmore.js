// v124 "Pixel Panic" 6.5: how fast everybody goes, the ten new events, the six new foes, and Derere, who comes to you instead of the other way round.
//  c.on[k]   until when event k runs (the same on every machine)     c.fk  fake pixels     c.dh  who Derere is with (host)     c.dr  Derere on my screen
//  foes from 20 up look after themselves: 20 ball, 21 gold, 22 little bomb, 24 small hug, 25 bubble, 26 word
import {clamp,lerp,mulberry32} from './data.js';
import * as M from './crewmap.js';
import {EVS} from './crewsim.js';
const R=Math.random,TAU=Math.PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),OY=M.OY,V3=(x,y,z)=>({x,y,z}),HEART=30;
export const DERT=11,SHUT=2.1;
const say=(L)=>L[R()*L.length|0];
export const crewMore={
 cwEvOn(k){const o=this.cw&&this.cw.on;return !!o&&o[k]>this.t},
 cwId(){const c=this.cw;return 100+((c.nid=(c.nid||0)+1)%120)},
 // how fast everybody goes
 cwPace(e){e.botSpeed=Math.min(3.2,(e.bot?1.26:1.62)*this.cwMods(e).spd*(e.cwSl>0?.6:1)*(this.cwEvOn(12)?1.25:1)*(this.cw.st==='play'&&this.cw.left<=10&&this.cw.n>14?1.2:1))},
 // when you are out you look over somebody else's shoulder until the next round
 // Wobble hides as far from everybody as he can. Whoever touches him saves the whole crew; if nobody does, Granny Crumb takes two hearts from everybody
 // v129: at a distance somebody can run, counted in steps from the people (not the bots), and with a bit more time
 cwHunt(){const U=this.list.filter(e=>this.cwUp(e)),H=U.filter(e=>!e.bot),L=H.length?H:U,F=this.cwField,S=M.pixelSpots(R()*1e6|0,46).map(q=>[0,q]);if(!L.length||!S.length)return;S.forEach(s=>{s[0]=1e9});for(const e of L){F.run(e.pos.x,e.pos.z);for(const s of S){const n=M.navNear(s[1][0],s[1][1]);s[0]=Math.min(s[0],n<0?1e9:F.d[n])}}const G=S.filter(s=>s[0]>30&&s[0]<62),s=G.length?G[R()*G.length|0]:S.filter(q=>q[0]<1e8).sort((a,b)=>Math.abs(a[0]-45)-Math.abs(b[0]-45))[0];if(s)this.emit({k:'cw',a:'duck',w:1,x:s[1][0],z:s[1][1],t:40})},
 cwOut(e){return !!(e.alive&&e.knocked)&&this.list.length>1},
 cwWatch(){const me=this.me,c=this.cw;if(!this.cwOut(me))return me;let q=this.ents.get(c.spI);if(!q||!this.cwUp(q)||q===me){q=this.list.find(o=>o!==me&&this.cwUp(o));c.spI=q?q.id:-1}return q||me},
 cwNext(){const L=this.list.filter(o=>o!==this.me&&this.cwUp(o));if(!L.length)return;const i=L.findIndex(o=>o.id===this.cw.spI);this.cw.spI=L[(i+1)%L.length].id;this.audio.play('ui',null,.6)},
 // how far away a pixel still comes to you
 cwReach(e){return Math.min(60,(this.cwEvOn(13)?24:this.cwEvOn(18)?7.5:e.bot?1.9:3.5)*this.cwMods(e).rch)},
 // ================================================================== every frame, on every machine
 cwMoreTick(dt){const c=this.cw,t=this.t,me=this.me;
  // Mister Slurp pulls, but only where you can stand
  for(const f of c.foes)if(f.k===14&&f.st===2)for(const e of this.list){if(e!==me&&!(e.bot&&this.role!=='client'))continue;if(!this.cwFree(e))continue;const a=f.x-e.pos.x,b=f.z-e.pos.z,l=Math.hypot(a,b);if(l>13||l<.8||-(a*Math.sin(f.yaw)+b*Math.cos(f.yaw))/l<.78)continue;const v=(9.4-l*.36)*dt,x=e.pos.x+a/l*v,z=e.pos.z+b/l*v,q=M.navI(x,z);if(q>=0&&M.NAVG[q]&&M.clearLine(e.pos.x,e.pos.z,f.x,f.z)){e.pos.x=x;e.pos.z=z;if(e===me)this.cwZap({zo:.28},1)}}
  // somebody in a bubble floats
  if(me.cwBu>t&&!c.K){me.vel.x=me.vel.z=0}
  // that was close
  if(this.cwFree(me)&&(c.nmT=(c.nmT||0)-dt)<0){let near=null;for(const q of c.L){const a=t-q.t1;if(a<-.05)continue;const h=a*M.TRV+M.TRO,x=me.pos.x-q.x,z=me.pos.z-q.z,al=x*q.dx+z*q.dz,pe=Math.abs(x*q.dz-z*q.dx);if(pe>1.6&&pe<3.1&&al<h+2&&al>h-6)near=q}for(const f of c.foes)if(f.k===1&&f.st===2&&D(f.x,f.z,me.pos.x,me.pos.z)<2.7||f.k===26&&D(f.x,f.z,me.pos.x,me.pos.z)<2.3)near=f;
   if(near&&near!==c.nmO){c.nmO=near;c.nmQ=t+.28;c.nmT=.35}else if(c.nmQ&&t>c.nmQ){c.nmQ=0;c.nmT=.6;if(me.cwInv<=t&&this.cwUp(me)){me.cwCb+=3;me.cwCt=4.4;this.cwPop2(say(['Close','Whoa','So close','Missed me']),'#8df0ff');this.audio.play('whoosh',null,1);this.cwZap({ch:.35,zo:.3})}}}
  // Derere on my own screen
  const d=c.dr;if(d){d.k=clamp((t-d.t0)/DERT,0,1);if(d.out!==undefined&&t-d.out>1.1)c.dr=null;else if(d.out===undefined&&(!this.cwUp(me)||c.st==='clear'||c.st==='boss'||t-d.t0>DERT+3))d.out=t}
  if(c.blind>0)c.blind-=dt},
 // the eyes: hold the button, keep them closed. Peeking starts it again
 cwLids(dt,act){const c=this.cw,d=c.dr,I=this.input,want=!!d&&d.out===undefined&&act&&I.down('crouch');c.lid=clamp((c.lid||0)+(want?dt*7:-dt*5),0,1);document.body.classList.toggle('dereye',!!d&&d.out===undefined);
  if(!d||d.out!==undefined)return;if(c.lid>.85){d.sh+=dt;if(!d.sn){d.sn=1;this.audio.play('heart',null,1.2)}}else{d.sh=Math.max(0,d.sh-dt*2);d.sn=0}
  if(d.sh>SHUT){d.out=this.t;if(this.role==='client')this.net.toHost({t:'cw',a:'eye'});else this.cwEye(this.me)}},
 // ================================================================== the host
 cwMoreHost(dt){const c=this.cw,t=this.t;
  // where everybody was, for Tick-Tock
  if((c.hT=(c.hT||0)-dt)<0){c.hT=.5;for(const e of this.list){const H=e.cwH||(e.cwH=[]);H.push([e.pos.x,e.pos.z]);if(H.length>9)H.shift()}}
  for(const q of c.fk){if(!q.on||t<q.t0+.9)continue;for(const e of this.list)if(this.cwFree(e)&&e.pos.y-OY<2&&D(e.pos.x,e.pos.z,q.x,q.z)<1.2){this.emit({k:'cw',a:'fkb',n:c.fk.indexOf(q)});this.cwHit(e,31,{par:1,x:q.x,z:q.z});break}}
  // the boss likes chaos as well
  if(c.st==='boss'&&c.K&&!c.K.dead&&!(c.K.wait>0)&&(c.bev=(c.bev===undefined?11:c.bev)-dt)<0){c.bev=(c.K.mad?9:14)+R()*5;const L=[1,9,12,16,18,3].filter(k=>!this.cwEvOn(k)&&k!==c.evL);c.evL=say(L);this.emit({k:'cw',a:'ev',n:c.evL})}
  // small hugs, bubbles and words
  for(let i=c.foes.length-1;i>=0;i--){const f=c.foes[i];if(f.k<24||f.k>=50)continue;f.t+=dt;let gone=0;
   if(f.k===24){let e=this.ents.get(f.tg);if(!e||!this.cwFree(e)||(f.nx-=dt)<0){f.nx=2.5+R()*2;e=this.cwPick(f)}if(e){this.cwGo(f,e.pos.x+Math.sin(f.t*3+i)*.8,e.pos.z+Math.cos(f.t*3+i)*.8,7.6*c.df,dt,3.2);this.cwFace(f,e.pos.x,e.pos.z,dt)}for(const q of this.list)if(this.cwFree(q)&&q.pos.y-OY<1.7&&D(q.pos.x,q.pos.z,f.x,f.z)<1&&q.cwInv<=t){this.cwHit(q,24,{par:1,x:f.x,z:f.z});gone=1;break}if(f.t>11)gone=1}
   else if(f.k===25){const e=this.ents.get(f.tg);if(e&&this.cwFree(e))this.cwGo(f,e.pos.x,e.pos.z,7.6*c.df,dt,1.7);else{f.x+=f.vx*dt;f.z+=f.vz*dt}for(const q of this.list)if(this.cwFree(q)&&q.cwInv<=t&&!(q.cwBu>t)&&D(q.pos.x,q.pos.z,f.x,f.z)<1.35){gone=1;if(q.cwTa>t||q.bot&&R()<.25)this.cwParry(q,17,{});else this.emit({k:'cw',a:'bub',i:q.id,d:3.4});break}if(f.t>7.5)gone=1}
   else if(f.k===26){f.x+=f.vx*dt;f.z+=f.vz*dt;for(const q of this.list)if(this.cwFree(q)&&f.by!==q.id&&q.pos.y-OY<2.8&&D(q.pos.x,q.pos.z,f.x,f.z)<1.25&&q.cwInv<=t){this.cwHit(q,19,{par:1,x:f.x-f.vx*.1,z:f.z-f.vz*.1,f:z=>{f.vx*=-1.3;f.vz*=-1.3;f.by=z.id}});if(!(q.cwTa>t))gone=1;break}if(f.t>2.2)gone=1}
   if(gone)c.foes.splice(i,1)}
  // bots in a bubble, and bots with a visitor
  for(const e of this.list)if(e.bot&&e.cwBu>t&&t-e.cwB0>(e.cwBw||(e.cwBw=.7+R()*1.6))){e.cwBw=0;this.cwDoTaunt(e)}},
 cwKind(k,x,z,vx=0,vz=0,o){const f=Object.assign({k,x,z,yaw:Math.atan2(vx,vz),vx,vz,st:0,t:0,cd:0,aux:0,tg:-1,ask:-1,nx:0,id:this.cwId()},o);this.cw.foes.push(f);return f},
 // the ten new events; what they need besides a clock
 cwEvent2(k){const c=this.cw,L=this.list.filter(e=>this.cwFree(e));
  if(k===10)c.rush=8;else if(k===17)c.cold=10;
  else if(k===11){const n=L.length;if(n<2)return;const s=1+(R()*(n-1)|0),P=L.map(e=>[e.pos.x,e.pos.z]);this.emit({k:'cw',a:'swap',l:L.map((e,i)=>{const q=P[(i+s)%n];return[e.id,+q[0].toFixed(2),+q[1].toFixed(2)]})})}
  else if(k===14){const q=[];for(const e of L)for(let i=0;i<(L.length>3?3:5);i++){const a=R()*TAU,l=4+R()*9,p=M.navP(M.navNear(e.pos.x+Math.sin(a)*l,e.pos.z+Math.cos(a)*l)||0);if(D(p[0],p[1],e.pos.x,e.pos.z)>2.6&&!q.some(o=>D(o[0],o[1],p[0],p[1])<1.8))q.push(p)}this.emit({k:'cw',a:'fake',l:q.slice(0,24)})}
  else if(k===15&&L.length){for(let i=0;i<4;i++){const e=L[i%L.length],a=i*TAU/4+R(),x=clamp(e.pos.x+Math.sin(a)*13,3-M.XB,M.XB-3),z=clamp(e.pos.z+Math.cos(a)*13,3-M.ZB,M.ZB-3);this.cwKind(24,x,z,0,0,{tg:e.id,nx:3})}}},
 // ================================================================== the six new ones
 cwFoe2(f,e,P,l,dt,play,df){const c=this.cw,a=Math.atan2(f.x-P.x,f.z-P.z);switch(f.k){
  case 14:if(f.st===0){this.cwGo(f,P.x+Math.sin(a+.1)*8,P.z+Math.cos(a+.1)*8,6.5,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<12){f.st=1;f.t=0;this.cwFx('rattle',f)}}
   else{f.vx*=.85;f.vz*=.85;this.cwFace(f,P.x,P.z,dt,f.st===1?12:1.5);if(f.st===1){if(f.t>.7/df){f.st=2;f.t=0;this.cwFx('slurp',f)}}else{for(const q of this.list)if(this.cwFree(q)&&q.pos.y-OY<2.6&&D(q.pos.x,q.pos.z,f.x,f.z)<1.7&&q.cwInv<=this.t)this.cwHit(q,14,{par:1,x:f.x,z:f.z,f:()=>{f.t=9}});if(f.t>4.4){f.st=0;f.cd=6.5+R()*3;f.nx=0}}}break;
  case 15:if(f.st===0){this.cwGo(f,P.x+Math.sin(a+.15)*9,P.z+Math.cos(a+.15)*9,8,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<15){f.st=1;f.t=0;this.cwFx('cheese',f)}}
   else if(f.st===1){f.vx*=.85;f.vz*=.85;this.cwFace(f,P.x,P.z,dt,14);const T=1.3/Math.sqrt(df);f.aux=clamp(f.t/T,0,1);if(f.t>T){f.st=2;f.t=0;f.aux=0;const s=[];for(const q of this.list){if(!this.cwFree(q))continue;const x=f.x-q.pos.x,z=f.z-q.pos.z,m=Math.hypot(x,z)||1;if(m<24&&(x*-Math.sin(q.yaw)+z*-Math.cos(q.yaw))/m>.2&&M.clearLine(q.pos.x,q.pos.z,f.x,f.z)&&!(q.bot&&R()<.6)){s.push(q.id);if(q.bot)q.cwBl=this.t+2.6}}this.emit({k:'cw',a:'shot',x:+f.x.toFixed(1),z:+f.z.toFixed(1),l:s})}}
   else if(f.t>.6){f.st=0;f.cd=6+R()*3;f.nx=0}break;
  case 16:if(f.st===0){this.cwGo(f,P.x+Math.sin(a)*6,P.z+Math.cos(a)*6,8,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0){f.st=1;f.t=0;f.vic=this.cwSome(c.r>=6?2:1).map(q=>q.id);this.emit({k:'cw',a:'ring1',l:f.vic})}}
   else{this.cwGo(f,P.x+Math.sin(a)*3,P.z+Math.cos(a)*3,6.4*df,dt,3);this.cwFace(f,P.x,P.z,dt);if((f.tk=(f.tk||0)-dt)<0){f.tk=.32;this.cwFx('tock',f)}if(f.t>2.2/Math.sqrt(df)){for(const q of this.list){if(!this.cwFree(q)||!(f.vic||[]).includes(q.id)&&D(q.pos.x,q.pos.z,f.x,f.z)>9.5||!q.cwH||!q.cwH.length)continue;const h=q.cwH[0];this.emit({k:'cw',a:'back',i:q.id,x:+h[0].toFixed(1),z:+h[1].toFixed(1)})}this.emit({k:'cw',a:'ring',x:+f.x.toFixed(1),z:+f.z.toFixed(1),v:+(8.8*Math.sqrt(df)).toFixed(1),d:.6,s:16});f.st=0;f.cd=8+R()*4;f.nx=0}}break;
  case 17:if(f.st===0){this.cwGo(f,P.x+Math.sin(a-.12)*10,P.z+Math.cos(a-.12)*10,6.5,dt,2.5);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<16){f.st=1;f.t=0;f.n=3+(c.r>=6?1:0)}}
   else{f.vx*=.9;f.vz*=.9;this.cwFace(f,P.x,P.z,dt,12);if(f.t>.55){f.t=0;const q=this.cwPick(f,1)||e,w=Math.atan2(P.x-f.x,P.z-f.z)+(R()-.5)*1.4;this.cwKind(25,f.x+Math.sin(w)*1.6,f.z+Math.cos(w)*1.6,Math.sin(w)*8,Math.cos(w)*8,{tg:R()<.6?e.id:q.id});this.cwFx('blub',f);if(--f.n<=0){f.st=0;f.cd=7.5+R()*3;f.nx=0}}}break;
  case 18:if(f.st===0){f.vx=f.vz=0;if(!f.home||(f.hd=(f.hd||0)-dt)<0&&l>16){f.hd=9;for(let i=0;i<14;i++){const w=R()*TAU,m=7+R()*7,q=M.navNear(P.x+Math.sin(w)*m,P.z+Math.cos(w)*m);if(q<0)continue;const p=M.navP(q);if(D(p[0],p[1],P.x,P.z)<5.5)continue;f.x=p[0];f.z=p[1];f.home=1;f.yaw=0;break}}if(play&&f.cd<0){let n=null;for(const q of this.list)if(this.cwFree(q)&&D(q.pos.x,q.pos.z,f.x,f.z)<3.1)n=q;if(n){f.st=1;f.t=0;f.tg=n.id;f.nx=9;this.cwFx('sam',f)}}}
   else if(f.st===1){this.cwFace(f,P.x,P.z,dt,20);f.aux=clamp(f.t/.42,0,1);if(f.t>.42/df){f.st=2;f.t=0;f.aux=0;for(const q of this.list)if(this.cwFree(q)&&q.pos.y-OY<2.2&&D(q.pos.x,q.pos.z,f.x,f.z)<2.3)this.cwHit(q,18,{par:1,x:f.x,z:f.z})}}
   else{this.cwGo(f,P.x,P.z,10.6*df,dt,4.5);this.cwFace(f,P.x,P.z,dt,12);for(const q of this.list)if(this.cwFree(q)&&q.pos.y-OY<2.2&&D(q.pos.x,q.pos.z,f.x,f.z)<1.3&&q.cwInv<=this.t)this.cwHit(q,18,{par:1,x:f.x,z:f.z,f:()=>{f.t=9}});if(f.t>3.6){f.st=0;f.cd=3+R()*3;f.home=0;f.hd=0;f.nx=0;this.cwFx('poof',f)}}break;
  case 19:if(f.st===0){this.cwGo(f,P.x+Math.sin(a+.14)*10,P.z+Math.cos(a+.14)*10,7,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<18){f.st=1;f.t=0;f.aux=0}}
   else if(f.st===1){f.vx*=.85;f.vz*=.85;this.cwFace(f,P.x,P.z,dt,14);f.aux=clamp(f.t/.8,0,1);if(f.t>.8/df){f.st=2;f.t=1;f.n=0;f.aux=0}}
   else{this.cwFace(f,P.x+(e.vel.x||0)*.4,P.z+(e.vel.z||0)*.4,dt,16);if(f.t>.4&&f.n<3){f.t=0;const v=17.5*Math.sqrt(df),T=l/v,x=P.x+(e.vel.x||0)*T*[0,.9,.5][f.n]-f.x,z=P.z+(e.vel.z||0)*T*[0,.9,.5][f.n]-f.z,m=Math.hypot(x,z)||1;for(const w of f.n===2&&c.r>=4?[-.3,0,.3]:[0]){const s=Math.sin(w),o=Math.cos(w),X=(x*o+z*s)/m,Z=(z*o-x*s)/m;this.cwKind(26,f.x+X*1.6,f.z+Z*1.6,X*v,Z*v,{aux:f.n})}this.cwFx('shout',f);f.n++}else if(f.n>=3&&f.t>.5){f.st=0;f.cd=6+R()*3;f.nx=0}}break}},
 // ================================================================== Derere. He picks somebody, comes up on their screen and waves
 cwDer(f,e,dt,play,df){const c=this.cw,t=this.t,H=c.dh;let v=null;for(const id in H){const q=this.ents.get(+id),h=H[id];if(!q||!this.cwUp(q)){delete H[id];this.emit({k:'cw',a:'derx',i:+id,w:2});continue}v=v||q;if(q.bot&&t>h.sol){this.cwEye(q);continue}if(t-h.t0>DERT+(q.peer!==undefined?.4:0)){delete H[id];this.emit({k:'cw',a:'derx',i:+id,w:0});q.cwInv=0;this.cwHit(q,9,{});f.cd=9/df}}
  if(play&&f.cd<0&&!v&&c.left>4){f.cd=(9+R()*5)/df;const L=this.list.filter(q=>this.cwUp(q)).map(q=>[R()+(q.bot?0:.45),q]).sort((a,b)=>b[0]-a[0]).slice(0,c.r>=7&&this.list.length>2?2:1);for(const[,q]of L){H[q.id]={t0:t,sol:t+(R()<.85?2.5+R()*4:99)};this.emit({k:'cw',a:'der',i:q.id})}}
  // the others can see him stand behind his friend. When he is with nobody he stands somewhere and waves
  if(v){f.st=1;f.x=v.pos.x+Math.sin(v.yaw)*2;f.z=v.pos.z+Math.cos(v.yaw)*2;f.yaw=v.yaw;f.hx=0}else{f.st=0;f.vx=f.vz=0;if((f.hx=(f.hx||0)-dt)<0){f.hx=5+R()*4;const P=e.pos;for(let i=0;i<16;i++){const w=R()*TAU,m=11+R()*8,q=M.navNear(P.x+Math.sin(w)*m,P.z+Math.cos(w)*m);if(q<0)continue;const p=M.navP(q);if(M.clearLine(P.x,P.z,p[0],p[1])||i>11){f.x=p[0];f.z=p[1];break}}}}},
 cwEye(e){const c=this.cw,h=c.dh[e.id];if(!h||e.peer!==undefined&&this.t-h.t0<1)return;delete c.dh[e.id];const f=c.foes.find(q=>q.k===9);if(f)f.cd=(10+R()*5)/c.df;this.emit({k:'cw',a:'derx',i:e.id,w:1})},
 // ================================================================== everything new that the host tells everybody
 onCw2(ev){const c=this.cw,t=this.t,me=this.me,fx=this.fx,au=this.audio,e=ev.i!==undefined?this.ents.get(ev.i):null,mine=e===me;if(this.onCw3(ev))return true;switch(ev.a){case'endless':this.cwEndlessGo();return true;
  case'der':if(mine){c.dr={t0:t,sh:0,k:0};au.play('titan',null,.5);au.play('swell',null,1);this.cwZap({gl:1,ch:1,inv:.5})}else if(e)this.cwSay('Derere is waving at '+e.name,'#ff6a7a');return true;
  case'derx':if(mine&&c.dr){c.dr.out=c.dr.out===undefined?t:c.dr.out;c.dr.w=ev.w;if(ev.w===1){au.play('win',null,.8);this.cwBig('He is gone','You can look again',1.4,'eye','#8dff9a')}else if(ev.w===0){au.play('zscream',null,1);this.cwZap({gl:2,ch:1.6,inv:1,me:1})}}return true;
  case'hrt':if(e){au.play('heal',mine?null:e.rpos,1);fx.burst(e.rpos.x,e.rpos.y+1,e.rpos.z,20,4,'#ff6a8a',.8,0);if(mine){me.hp=Math.min(me.maxHp,me.hp+(this.role==='client'?30:0));this.cwPop2(ev.v?'Yum. A heart back':'A long row: a heart back','#ff8ab0')}}return true;
  case'sc':c.sc=ev.n;this.cwBig(ev.n?ev.n+(ev.n===1?' chance left':' chances left'):'Last life','Getting up in two seconds',1.9,'heart','#ff6a8a');return true;
  case'fake':c.fk=(ev.l||[]).map(p=>({x:p[0],z:p[1],on:1,t0:t,end:t+EVS[14][4]}));return true;
  case'fkb':{const q=c.fk[ev.n];if(q&&q.on){q.on=0;fx.explosion(V3(q.x,OY+.8,q.z),2.2,'#ff5a6a');au.play('expl',V3(q.x,OY+1,q.z),.7)}return true}
  case'swap':for(const[i,x,z]of ev.l){const q=this.ents.get(i);if(!q)continue;const go=q===me||q.bot&&this.role!=='client';fx.burst(q.rpos.x,OY+1,q.rpos.z,16,5,'#5affc8',.5,2);if(go){q.pos.x=x;q.pos.z=z;q.vel.set(0,0,0);q.dash=null;q.rpos.copy(q.pos);if(q.cwB)q.cwB.path=null}q.cwInv=Math.max(q.cwInv,t+.8)}au.play('whoosh',null,1.2);this.cwZap({inv:.35,ch:1,zo:1});return true;
  case'back':if(e){fx.burst(e.rpos.x,OY+1,e.rpos.z,20,5,'#3ae0d0',.6,2);if(mine||e.bot&&this.role!=='client'){const p=M.navP(Math.max(0,M.navNear(ev.x,ev.z)));e.pos.x=p[0];e.pos.z=p[1];e.vel.set(0,0,0);e.dash=null;e.rpos.copy(e.pos);if(e.cwB)e.cwB.path=null}if(mine){this.cwZap({sc:1.4,ch:1,gl:.8});this.cwPop2('Four seconds ago','#5af0e0');au.play('bell',null,1)}}return true;
  case'bub':if(e){e.cwBu=t+ev.d;e.cwB0=t;au.play('bounce',mine?null:e.rpos,1);if(mine)this.cwPop2('Taunt to burst it','#9fe8ff')}return true;
  case'bubx':if(e){e.cwBu=0;e.cwInv=Math.max(e.cwInv,t+.6);fx.burst(e.rpos.x,e.rpos.y+1,e.rpos.z,26,6,'#c8f8ff',.5,1);au.play('popup',mine?null:e.rpos,1.2)}return true;
  case'shot':{const p=V3(ev.x,OY+2.4,ev.z);fx.burst(p.x,p.y,p.z,20,8,'#ffffff',.3,0);au.play('click',p,2);if(ev.l.includes(me.id)&&!(c.lid>.8)){c.blind=2.7;this.cwZap({ch:1.2});au.play('boom',null,.5)}return true}
  case'ring1':au.play('bell',null,.6);if(ev.l.includes(me.id)){this.cwPop2('Tick, tock','#5af0e0');this.cwLater(.5,()=>au.play('click',null,2));this.cwLater(1,()=>au.play('click',null,2));this.cwLater(1.5,()=>au.play('click',null,2.4))}return true;
  case'sk':c.skN=ev.n;c.skO=ev.o;if(c.draw&&c.draw.vote)c.draw.vote();return true}
  return false},
 // the vote to stop drawing: more than half of the people, bots are happy with anything
 // ================================================================== endless: after the Hydrogen Bomb the rounds keep coming, a little harder each time
 cwEndless(){const c=this.cw;if(!c||this.role==='client'||c.endless||!this.over||!this.cwResult||!this.cwResult.w)return;this.emit({k:'cw',a:'endless'})},
 cwEndlessGo(){const c=this.cw;if(!c)return;this.over=false;this.overT=0;this.cwResult=null;c.endless=1;c.K=null;c.dw=null;c.dlr=c.r;c.foes=[];c.px=[];c.dr=null;c.blind=0;c.dark=0;c.jel=0;c.st='clear';c.t=0;c.S.root.visible=true;c.S.deck.visible=false;document.getElementById('cwEnd')?.remove();this.app.endCursor=false;try{this.app.lock()}catch(err){}
  const n=this.list.length;this.list.forEach((e,i)=>{const a=i/n*TAU+.4;e.maxHp=this.cwMax(e);e.hp=e.maxHp;e.cwInv=this.t+1.5;e.pos.set(M.ST.x+Math.sin(a)*3.4,OY+.02,M.ST.z+Math.cos(a)*3.4);e.vel.set(0,0,0);e.rpos.copy(e.pos);if(e.tgt){e.tgt.x=e.pos.x;e.tgt.y=e.pos.y;e.tgt.z=e.pos.z;e.tgt.yaw=a+Math.PI}e.yaw=a+Math.PI;e.grounded=true;e.cwBu=0;e.cwDs=0;e.cwCb=0;if(e.cwB){e.cwB.path=null;e.cwB.g=null}});
  this.cwSong(true);this.audio.play('horn',null,.9);this.cwBig('Endless','The rounds keep coming, and they get harder',2.6,'warn','#ff7af0')},
 cwSkip(e){const c=this.cw;if(!c||!c.iv||this.role==='client'||e.cwSk)return;e.cwSk=1;const L=this.list.filter(q=>!q.bot&&q.alive),n=L.filter(q=>q.cwSk).length,o=(L.length>>1)+1;this.emit({k:'cw',a:'sk',n,o});if(n>=o){clearInterval(c.iv);c.iv=0;this.emit({k:'cw',a:'go'})}}
};
void lerp;void mulberry32;
