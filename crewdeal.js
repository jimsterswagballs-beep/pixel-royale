// v127 "Pixel Panic" 6.8: Mister Deal, who comes after every third round with three offers (each one has a good side and a bad side), and five new foes.
//  e.dl   what somebody has taken so far, a list of numbers      e.md  all of it added up (cwMods)
//  c.dw   the host waits for answers {t, L: ids}                c.dl  the offers on my own screen {o:[3 numbers], hv, pk, t}
//  foes 50 Bouncy Bob, 51 Me Too, 52 Lamp Linda, 53 Statue Stan, 54 Coach Kev. In c.foes their id is k + 200
import {clamp,lerp,mulberry32} from './data.js';
import * as M from './crewmap.js';
import {glyph} from './glyph.js';
import {portrait} from './crewfoes.js';
import {sayIt} from './voice.js';
import {block,space} from './crewskin.js';
const R=Math.random,TAU=Math.PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),OY=M.OY,HEART=30,$=id=>document.getElementById(id);
export const DEALS=[
 ['Rocket shoes','shoe','#ff8a3a','You run 20% faster','One heart less',m=>{m.spd*=1.2;m.hp--}],
 ['Big magnet','gem','#ff5a8a','Pixels come from twice as far','You run 10% slower',m=>{m.rch*=4;m.spd*=.9}],
 ['Second helping','heart','#ff4a6a','One more heart','You run 10% slower',m=>{m.hp++;m.spd*=.9}],
 ['Spring legs','wind','#5affc8','Dash comes back twice as fast','Taunt takes twice as long',m=>{m.dcd*=.5;m.tcd*=2}],
 ['Loudmouth','mic','#ffd23d','Parrying is much easier','They all go for you first',m=>{m.par+=.26;m.bait++}],
 ['Vampire teeth','tooth','#ff3a4a','Every parry gives you a heart','No heart back between rounds',m=>{m.vam=1;m.hl=0}],
 ['Hot streak','flame','#ff9a2a','A heart for every 12 in a row','Your row runs out twice as fast',m=>{m.row=12;m.rt*=.5}],
 ['Ghost sheet','ghost','#c9d8ff','Safe for twice as long after a hit','Dash takes twice as long',m=>{m.inv*=2;m.dcd*=2}],
 ['Glass cannon','bolt','#ffe23d','You run 35% faster','Every hit takes two hearts',m=>{m.spd*=1.35;m.dbl=2}],
 ['Thick skin','shield','#7ad0ff','One hit in three does nothing','Pixels only come from close by',m=>{m.thk=1/3;m.rch*=.6}],
 ['Domino','puzzle','#a88aff','Every fifth pixel takes two more along','Tricks find you more often',m=>{m.dom=1;m.lk+=.5}],
 ['Slow clock','clock','#3ae0d0','Everybody who chases you is 8% slower','15% more pixels for the whole crew',m=>{m.slow++}],
 ['Lunch for everybody','cake','#ffb8e6','The whole crew gets all hearts back','One heart less for you',m=>{m.hp--}]];
// the sticker on each card
const PIC=['bob','gold','cuddle','jab','larry','chomp','dan','metoo','coach','stan','p_smug','tick','splat'];
const NO={spd:1,hp:0,rch:1,dcd:1,tcd:1,par:0,bait:0,vam:0,hl:1,row:25,rt:1,inv:1,dbl:1,thk:0,dom:0,lk:0,slow:0},DT=16;
const CMD=[['JUMP!','up','jump'],['TAUNT!','star','taunt'],["DON'T MOVE!",'hand','freeze']];
export const DEALCSS=`#cwDeal{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.2vh;background:rgba(0,0,0,.62);font-family:CWTape,Arial;pointer-events:auto;animation:cwdl .18s}@keyframes cwdl{from{opacity:0}}
#cwDeal h1{margin:0;font:900 clamp(30px,7.4vh,62px)/1 CWTape,Arial;color:#ffe23d;-webkit-text-stroke:7px #000;paint-order:stroke fill;text-align:center}#cwDeal h1 small{display:block;font-size:.42em;color:#fff;-webkit-text-stroke:4px #000;margin-top:4px}
#cwDeal .rw{display:flex;gap:16px;align-items:stretch;position:relative;z-index:1}#cwDeal button{position:relative;width:min(270px,27vw);background:#000;border:4px solid #fff;border-radius:2px;color:#fff;font:inherit;font-weight:900;padding:14px 14px 16px;cursor:pointer;text-align:center;transition:transform .1s}
#cwDeal button.h{border-color:var(--c);transform:scale(1.07);box-shadow:0 0 0 4px #000,0 0 34px var(--c)}#cwDeal button.pk{background:var(--c);color:#000}#cwDeal.done button:not(.pk){opacity:.25}
#cwDeal button .gi{display:block;margin:0 auto;width:clamp(38px,9vh,66px);height:clamp(38px,9vh,66px)}#cwDeal button b{display:block;font-size:clamp(19px,3.8vh,30px);line-height:1;margin:6px 0 10px;color:var(--c)}#cwDeal button.pk b{color:#000}#cwDeal p{margin:6px 0 0;font-size:clamp(15px,2.7vh,21px);line-height:1.08;padding:6px 8px;color:#000}#cwDeal .pro{background:#7dff8a}#cwDeal .con{background:#ff6a6a}
#cwDeal kbd{position:absolute;left:-4px;top:-4px;background:#fff;color:#000;font:900 22px/28px CWTape,Arial;width:30px;border-radius:0}body.mobile #cwDeal kbd{display:none}#cwDeal .bar{width:min(620px,70vw);height:10px;border:3px solid #fff;background:#000}#cwDeal .bar i{display:block;height:100%;background:#ffe23d;transform-origin:left}
#cwDeal canvas{position:absolute;right:0;bottom:0;height:46vh;image-rendering:pixelated;opacity:.95;pointer-events:none}@media(orientation:portrait){#cwDeal .rw{flex-direction:column;gap:9px}#cwDeal button{width:84vw;padding:8px}#cwDeal canvas{height:20vh}}
body.crew.tp #cwDeal button{padding:7px 8px 9px}body.crew.tp #cwDeal{gap:1.4vh}
#cwDk{position:absolute;left:14px;bottom:12px;display:flex;gap:5px;flex-wrap:wrap;max-width:210px}#cwDk span{background:#000;border:2px solid var(--c);width:30px;height:30px;display:grid;place-items:center}#cwDk .gi{width:22px;height:22px}body.crew.tp #cwDk{left:50%;bottom:44px;transform:translateX(-50%);max-width:none}body.crew.tp #cwDk span{width:20px;height:20px;border-width:1.5px}body.crew.tp #cwDk .gi{width:15px;height:15px}
body.cwdeal #touchUI{display:none!important}
#cwPopH{position:absolute;left:50%;top:7%;transform:translateX(-50%);background:#ffe23d;color:#000;border:4px solid #000;font:900 clamp(17px,3.4vh,26px)/1 CWTape,Arial;padding:7px 16px;z-index:6;display:none;white-space:nowrap}`;
export const crewDeal={
 cwMods(e){if(!e.md||e.mdN!==(e.dl||[]).length){const m=Object.assign({},NO);for(const k of e.dl||[])DEALS[k][5](m);m.spd=clamp(m.spd,.7,1.9);m.rch=Math.min(m.rch,16);m.dcd=clamp(m.dcd,.25,4);m.tcd=clamp(m.tcd,1,4);e.md=m;e.mdN=(e.dl||[]).length}return e.md},
 cwMax(e){const n=this.cw&&this.cw.K?4:this.list.length===1?4:3;return HEART*Math.max(1,n+this.cwMods(e).hp)},
 cwSlow(){let n=0;for(const e of this.list)n+=this.cwMods(e).slow;return n},
 // ================================================================== after every third round
 // three offers for one person. The host makes them and tells everybody
 cwOffers(id,r){const rr=mulberry32((this.seed|0)+r*7919+id*131);return DEALS.map((_,k)=>[rr(),k]).filter(q=>!(q[1]===12&&this.list.length<2)&&!(q[1]===0&&this.cwMods(this.ents.get(id)||{}).hp<=-2)).sort((a,b)=>a[0]-b[0]).slice(0,3).map(q=>q[1])},
 // true while the next round has to wait
 cwDealWait(dt){const c=this.cw;if(c.r%3||c.dlr===c.r)return false;if(!c.dw){c.dw={t:DT+.6,L:this.list.filter(e=>e.alive).map(e=>e.id)};c.dw.o=c.dw.L.map(id=>[id,this.cwOffers(id,c.r)]);this.emit({k:'cw',a:'deal',r:c.r,o:c.dw.o});for(const e of this.list)if(e.bot)e.cwDt=1+R()*2.5;return true}
  const w=c.dw;w.t-=dt;for(const id of[...w.L]){const e=this.ents.get(id);if(!e||!e.alive){w.L=w.L.filter(q=>q!==id);continue}if(e.bot?(e.cwDt-=dt)<0:w.t<0)this.cwDealTake(e,R()*3|0)}
  if(w.L.length)return true;if(w.t>.9)w.t=.9;if(w.t>0)return true;c.dw=null;c.dlr=c.r;this.emit({k:'cw',a:'dealx'});return false},
 cwDealTake(e,i){const c=this.cw,w=c.dw;if(!w||!w.L.includes(e.id)||!(i>=0&&i<3))return;const k=((w.o.find(q=>q[0]===e.id)||[])[1]||[])[i];if(k===undefined)return;w.L=w.L.filter(q=>q!==e.id);this.emit({k:'cw',a:'dlp',i:e.id,n:k});if(k===12)for(const q of this.list)if(q.alive&&!q.knocked)q.hp=q.maxHp},
 cwDealPick(i){const d=this.cw&&this.cw.dl;if(!d||d.pk!==undefined||!d.o[i]&&d.o[i]!==0)return;d.pk=i;d.hv=i;this.cwDealPaint();if(this.role==='client')this.net.toHost({t:'cw',a:'dl',i});else this.cwDealTake(this.me,i)},
 // the mouse is locked, so moving it left and right walks along the cards and a click takes one
 cwDealInput(dx){const c=this.cw,d=c.dl,I=this.input;if(!d)return false;if(d.pk!==undefined)return true;d.mx=clamp((d.mx||0)+dx,-150,150);let s=0;if(d.mx>90){s=1;d.mx=0}else if(d.mx<-90){s=-1;d.mx=0}if(I.pressed('right'))s=1;if(I.pressed('left'))s=-1;
  if(s){const h=clamp(d.hv+s,0,2);if(h!==d.hv){d.hv=h;this.audio.play('ui',null,.5);this.cwDealPaint()}}for(let i=0;i<3;i++)if(I.pressed('s'+(i+1)))this.cwDealPick(i);if(this.t-d.t0>.6&&(I.pressed('fire')&&!document.body.classList.contains('mobile')||I.pressed('jump')))this.cwDealPick(d.hv);return true},
 cwDealOn(o){const c=this.cw,q=$('cw');if(!q)return;$('cwDeal')?.remove();const d=c.dl={o,hv:1,t0:this.t,t:DT},b=document.createElement('div');b.id='cwDeal';const mob=document.body.classList.contains('mobile');for(const i of['cwCard','cwBig'])$(i)?.classList.remove('on');
  b.innerHTML=`<h1></h1><div class="sbt">pick 1 deal, but they all have a curse</div><div class="rw">${o.map((k,i)=>{const v=DEALS[k];return`<button data-i="${i}" style="--c:${v[2]};--bd:color-mix(in srgb,${v[2]} 26%,#0c0818)"><kbd>${i+1}</kbd><div class="pic"><canvas></canvas></div><div class="cdm"><b>${v[0]}</b><p class="pro">${v[3]}</p></div><div class="cur"><u>CURSE</u><p class="con">${v[4]}</p></div></button>`}).join('')}</div><div class="ft"><span>${mob?'tap a card. you keep it for the whole game':'move the mouse and click, or press 1, 2, 3'}</span><i></i></div><div class="row">wins in a row: ${this.app.profile.cwRow||0}</div><canvas class="rac" width="230" height="250"></canvas>`;
  block(b.querySelector('h1'),'Intermission');space(b);o.forEach((k,i)=>{const cv=b.querySelectorAll('.pic canvas')[i],dr=im=>{cv.width=im.width;cv.height=im.height;cv.getContext('2d').drawImage(im,0,0)},im=portrait(PIC[k],'a',PIC[k]==='cuddle'?2:0,dr);if(im.width>2)dr(im)});
  b.addEventListener('pointerdown',e=>{const x=e.target.closest('button');if(x){e.preventDefault();e.stopPropagation();this.cwDealPick(+x.dataset.i)}});q.appendChild(b);d.el=b;document.body.classList.add('cwdeal');this.cwDealPaint();this.audio.play('cwnew',null,.7);sayIt(this.audio,'make a deal',{how:'man',gain:1.4,echo:.15,rate:.95})},
 cwDealPaint(){const d=this.cw.dl;if(!d||!d.el)return;d.el.classList.toggle('done',d.pk!==undefined);d.el.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('h',d.hv===i);b.classList.toggle('pk',d.pk===i)});if(d.pk!==undefined)d.el.querySelector('.sbt').textContent=this.list.length>1?'done. the others are still thinking':'done'},
 cwDealOff(){const c=this.cw;document.body.classList.remove('cwdeal');$('cwDeal')?.remove();if(c)c.dl=null},
 cwDealTick(dt){const c=this.cw,d=c.dl;if(d){d.t-=dt;if(c.st!=='clear'){this.cwDealOff()}else{d.el.querySelector('.ft i').style.transform=`scaleX(${clamp(d.t/DT,0,1).toFixed(3)})`;if((d.f=(d.f||0)-dt)<0){d.f=.15;d.k=(d.k||0)+1;const im=portrait('deal','a',d.k%4),x=d.el.querySelector('.rac').getContext('2d');if(im.width>2){x.clearRect(0,0,230,250);x.drawImage(im,(230-im.width)/2,250-im.height)}}}}
  const n=(this.me.dl||[]).length;if(c.dkN!==n){c.dkN=n;let b=$('cwDk');if(!b&&$('cw')){b=document.createElement('div');b.id='cwDk';$('cw').appendChild(b)}if(b)b.innerHTML=(this.me.dl||[]).map(k=>`<span style="--c:${DEALS[k][2]}">${glyph(DEALS[k][1])}</span>`).join('')}
  // how to get rid of the pop-ups when the mouse is busy
  let h=$('cwPopH');if(!h&&$('cw')){h=document.createElement('div');h.id='cwPopH';h.textContent='LEFT CLICK closes the front window';$('cw').appendChild(h)}if(h){const on=!!(c.pop&&c.pop.length)&&!document.body.classList.contains('mobile');if(on!==c.phO){c.phO=on;h.style.display=on?'block':'none'}}
  // the last ten: everybody runs
  if(c.st==='play'&&c.left<=10&&c.left>0&&c.n>14&&c.finR!==c.r){c.finR=c.r;this.cwBig('LAST '+c.left,'Everybody runs faster. Go go go',1.5,'flame','#ffe23d');this.audio.play('cwalarm',null,.5);this.cwZap({zo:.9,li:.8})}},
 onCw3(ev){const c=this.cw,e=ev.i!==undefined?this.ents.get(ev.i):null,mine=e===this.me;switch(ev.a){
  case'deal':{const q=(ev.o||[]).find(q=>q[0]===this.me.id);if(q)this.cwDealOn(q[1])}return true;
  case'dealx':this.cwDealOff();return true;
  case'dlp':if(e&&DEALS[ev.n]){(e.dl||(e.dl=[])).push(ev.n);const o=e.maxHp;e.maxHp=this.cwMax(e);if(e.maxHp>o)e.hp+=e.maxHp-o;e.hp=Math.min(e.hp,e.maxHp);if(ev.n===12)for(const q of this.list)if(q.alive&&!q.knocked)q.hp=q.maxHp;if(mine){if(c.dl){c.dl.pk=c.dl.o.indexOf(ev.n);this.cwDealPaint()}this.audio.play('cwding',null,.9)}else this.cwSay(e.name+' took '+DEALS[ev.n][0],DEALS[ev.n][2])}return true;
  case'blk':if(e){this.audio.play('clang',mine?null:e.rpos,.6);this.fx.ring({x:e.rpos.x,y:e.rpos.y+1,z:e.rpos.z},1.8,'#7ad0ff',.3);if(mine)this.cwPop2('Thick skin','#7ad0ff')}return true;
  case'coach':{const q=CMD[ev.n];c.cm={n:ev.n,t:this.t+ev.d};c.p2=this.t+.6;this.cwBig(q[0],'Coach Kev is counting to one',ev.d+.35,q[1],['#8dff9a','#ffd23d','#ff5a5a'][ev.n]);this.audio.play('horn',null,.7);sayIt(this.audio,['jump','taunt','do not move'][ev.n],{how:'man',gain:1.7,echo:.25,rate:1.15});return true}}
  return false},
 // ================================================================== the five new ones
 cwFoe3(f,e,P,l,dt,play,df){const c=this.cw,t=this.t,a=Math.atan2(f.x-P.x,f.z-P.z);switch(f.k){
  // Bouncy Bob: three hops, and a ring to jump over after the last one
  case 50:if(f.st===0){this.cwGo(f,P.x+Math.sin(a+.13)*8,P.z+Math.cos(a+.13)*8,7,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<17){f.st=1;f.t=0;f.n=c.r>=7?4:3}}
   else if(f.st===1){f.vx=f.vz=0;this.cwFace(f,P.x,P.z,dt,14);if(f.t>.24){f.st=2;f.t=0;f.aux=0;const T=.72/df,x=P.x+(e.vel.x||0)*T*.6,z=P.z+(e.vel.z||0)*T*.6,m=Math.min(1,13/(D(x,z,f.x,f.z)||1));f.a=[f.x,f.z,f.x+(x-f.x)*m,f.z+(z-f.z)*m,T];this.emit({k:'cw',a:'pan',rt:1,sr:50,x:+f.a[2].toFixed(1),z:+f.a[3].toFixed(1),f:[+f.x.toFixed(1),+f.z.toFixed(1)],d:+T.toFixed(2),r:2.3})}}
   else{const A=f.a,u=clamp(f.t/A[4],0,1);f.aux=u;f.x=lerp(A[0],A[2],u);f.z=lerp(A[1],A[3],u);if(u>=1){this.cwFx('boing',f);f.vx=f.vz=0;f.t=0;f.aux=0;if(--f.n>0)f.st=1;else{this.emit({k:'cw',a:'ring',x:+f.x.toFixed(1),z:+f.z.toFixed(1),v:+(9*Math.sqrt(df)).toFixed(1),d:.05,s:50});f.st=0;f.cd=6+R()*3;f.nx=0}}}break;
  // Me Too: walks exactly where you walked, a moment later
  case 51:if(f.st===0){this.cwGo(f,P.x+Math.sin(a)*9,P.z+Math.cos(a)*9,6,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0){f.st=1;f.t=0;f.tr=[];f.own=e.id;f.rt=0;f.nx=99;this.cwFx('copy',f)}}
   else{const q=this.ents.get(f.own);if(!q||!this.cwFree(q)||f.t>12){f.st=0;f.cd=5+R()*4;f.nx=0;this.cwFx('poof',f);break}f.tg=q.id;if((f.rt-=dt)<0){f.rt=.1;f.tr.push([q.pos.x,q.pos.z])}const n=Math.round(lerp(22,13,clamp(f.t/10,0,1))/Math.sqrt(df));if(f.tr.length>n){while(f.tr.length>n+1)f.tr.shift();const w=f.tr[0],k=1-Math.exp(-14*dt),x=f.x,z=f.z;if(D(w[0],w[1],f.x,f.z)>14&&!f.on){f.x=w[0];f.z=w[1];this.cwFx('poof',f)}f.on=1;f.x=lerp(f.x,w[0],k);f.z=lerp(f.z,w[1],k);if(D(x,z,f.x,f.z)>.01)this.cwFace(f,f.x+(f.x-x)*9,f.z+(f.z-z)*9,dt,12);for(const o of this.list)if(this.cwFree(o)&&o.pos.y-OY<2.4&&D(o.pos.x,o.pos.z,f.x,f.z)<1.05&&o.cwInv<=t)this.cwHit(o,51,{par:1,x:f.x,z:f.z,f:()=>{f.t=99}})}}if(f.st===0)f.on=0;break;
  // Lamp Linda: beams at knee height
  case 52:if(f.st===0){this.cwGo(f,P.x+Math.sin(a)*6,P.z+Math.cos(a)*6,7.5,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<9){f.st=1;f.t=0;f.aux=c.r>=7?3:2;f.w=(R()<.5?-1:1)*1.35*Math.sqrt(df);f.nx=9;this.cwFx('lamp',f)}}
   else{f.vx=f.vz=0;if(f.st===1){if(f.t>.95){f.st=2;f.t=0}}else{const w=f.w*dt;f.yaw+=w;for(const q of this.list){if(!this.cwFree(q)||q.pos.y-OY>.55||q.cwInv>t)continue;const x=q.pos.x-f.x,z=q.pos.z-f.z,m=Math.hypot(x,z);if(m>13.5||m<.6)continue;const an=Math.atan2(x,z);for(let i=0;i<f.aux;i++){const d=Math.atan2(Math.sin(an-f.yaw-i*TAU/f.aux),Math.cos(an-f.yaw-i*TAU/f.aux));if(Math.abs(d)*m<Math.max(.42,Math.abs(w)*m*.6)&&M.clearLine(f.x,f.z,q.pos.x,q.pos.z)){this.cwHit(q,52,{par:1,x:f.x,z:f.z});break}}}if(f.t>5){f.st=0;f.aux=0;f.cd=6+R()*3;f.nx=0}}}break;
  // Statue Stan: only moves while nobody looks at him
  case 53:{const h=play&&f.cd<0;if(!h){f.st=0;f.hu=0;f.vx=f.vz=0;break}f.hu=(f.hu||0)+dt;const see=this.cwSeen(f);if(see){f.vx=f.vz=0;f.st=0;if(f.sn!==1){f.sn=1;if(l<16)this.cwFx('stone',f)}f.lk=(f.lk||0)+dt}else{f.sn=0;f.st=1;this.cwGo(f,P.x,P.z,Math.min(15,9+c.r*.45)*df,dt,14);this.cwFace(f,P.x,P.z,dt,20);if((f.gr=(f.gr||0)-dt)<0){f.gr=.42;this.cwFx('grind',f)}for(const q of this.list)if(this.cwFree(q)&&q.pos.y-OY<2.6&&D(q.pos.x,q.pos.z,f.x,f.z)<1.35&&q.cwInv<=t){this.cwHit(q,53,{par:1,x:f.x,z:f.z});f.hu=99;break}}
   if(f.hu>11){f.hu=0;f.cd=5+R()*4;f.st=0;f.nx=0;const p=this.cwFar(R()*9|0);this.cwFx('poof',f);f.x=p[0];f.z=p[1]}break}
  // Coach Kev: everybody on board has to do what he says
  case 54:if(f.st===0){this.cwGo(f,P.x+Math.sin(a+.1)*7,P.z+Math.cos(a+.1)*7,5.5,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&!c.lk&&!c.dh[this.me.id]){f.st=1;f.t=0;f.cn=R()*3|0;f.T=1.35/Math.sqrt(df)+.25;f.ok=new Set();f.nx=9;for(const q of this.list)if(q.bot)q.cwCk=R()<.88?.35+R()*.8:99;this.emit({k:'cw',a:'coach',n:f.cn,d:+f.T.toFixed(2)})}}
   else if(f.st===1){f.vx*=.8;f.vz*=.8;const n=f.cn;if(n<2)for(const q of this.list){if(!this.cwFree(q)||f.ok.has(q.id))continue;if(q.bot&&f.t>q.cwCk){f.ok.add(q.id);if(n===0&&q.grounded){q.vel.y=7;q.grounded=false}else if(n===1)this.cwDoTaunt(q);continue}if(f.t>.12&&(n===0?q.pos.y-OY>.3:q.cwTa>t+.05))f.ok.add(q.id)}
    else if(f.t>f.T)for(const q of this.list){if(!this.cwFree(q)||f.ok.has(-1-q.id)||f.t<f.T+(q.peer!==undefined?.3:.08))continue;if(q.bot){if(q.cwCk>9){f.ok.add(-1-q.id);this.cwHit(q,54,{})}continue}if(Math.hypot(q.vel.x,q.vel.z)>1.6){f.ok.add(-1-q.id);this.cwHit(q,54,{})}}
    if(f.t>f.T+(n<2?.3:.7)){if(n<2)for(const q of this.list)if(this.cwFree(q)&&!f.ok.has(q.id))this.cwHit(q,54,{});f.st=0;f.cd=9+R()*5;f.nx=0}}break}}
};
