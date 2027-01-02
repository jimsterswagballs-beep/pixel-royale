// "Boss Rush", Coolguy17's Rush: he takes upgrades too. Before a fight he picks one of three cards, like a player, keeps it for his later fights, and it really works.
// Which cards he gets follows from the seed of the match, the difficulty and the fight, so every machine knows them without a message. What happens with them in the fight is decided by the host ('hc').
// Another card: an entry in CARDS, what it does in one of the places below, and a line of HOW (rushfeel.js) if it can hurt.
import {clamp,mulberry32} from './data.js';
import {OY,TAU,R,V,ez,seg} from './rushstage.js';
const D=(a,b,c,d)=>Math.hypot(a-c,b-d),$=i=>document.getElementById(i);
export const ECHO='#d9a0ff';
// k: its name in the code, n and d: what the card says, s: two letters, c: its colour
// the attacks whose marks can come again. The echo waits for one of these
const ECHOES=['cdash','cicicle','ccomet','ccross','csnow','cwind','cshadow','grain','gbelow','gburger','gpin','hdash','hbutter','hegg','hrain','hcut'];
export const CARDS=[
 {k:'echo',n:'Echo',d:'About every third attack comes again, weaker',s:'EC',c:ECHO},
 {k:'greedy',n:'Greedy',d:'Takes burgers that lie there too long, and gets faster',s:'GR',c:'#7dffa8'},
 {k:'over',n:'Overtime',d:'The longer a part lasts, the faster he gets',s:'OT',c:'#ff7a5c'},
 {k:'bubble',n:'Bubble Shield',d:'Blocks one big hit in every part, then it breaks',s:'BS',c:'#5cc8ff'},
 {k:'crunch',n:'Cooldown Crunch',d:'His pauses are 20% shorter',s:'CC',c:'#7dffa0'},
 {k:'brick',n:'Brick Halo',d:'Three bricks circle him and block shots. Break them',s:'BH',c:'#ff9a5a'}];
const BY=Object.fromEntries(CARDS.map(q=>[q.k,q]));
// his fights, and how many cards he has in each of them
const MEET=[9,10,11],HAS={Easy:[1,1,1],Normal:[1,2,2],Hard:[1,2,3]};
// a big hit: what the bubble blocks. Smaller ones go through it. How long a burger lies before he takes it, and how long he is faster then
const BIGHIT=40,GREED=4.5,FED=6,HALO=3.1,RB=.75;
export const rushCard={
 // his cards in this fight. own: all of them, neu: the three he chooses from now and the one he takes, if it is a new one
 bzHisCards(bi){const e=MEET.indexOf(bi);if(e<0)return null;const H=HAS[this.diff]||HAS.Normal,rr=mulberry32((this.seed|0)+4241+(this.bz.rn|0)*997),own=[];let neu=null;for(let i=0;i<=e;i++){if(own.length>=H[i])continue;const L=CARDS.filter(q=>!own.includes(q.k)).map(q=>[rr(),q.k]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(q=>q[1]),p=rr()*3|0;if(i===e)neu={L,p};own.push(L[p])}
  // only for the tests
  if(this.bzCardF){own.splice(0,9,...this.bzCardF);neu={L:[own[0],...CARDS.map(q=>q.k).filter(k=>k!==own[0])].slice(0,3),p:0}}return{own,neu}},
 bzHas(k){const h=this.bz.hc;return!!h&&h.own.includes(k)},
 // a part begins: the bubble and the bricks are back. On every machine
 bzCardPart(first){const c=this.bz,b=c.B[0];if(!c.hc||!b)return;c.hcT=c.T;b.bub=this.bzHas('bubble')?1:0;const hp=Math.round(70*(1+.5*(this.list.length-1)));b.hb=this.bzHas('brick')?[hp,hp,hp]:null;b.fed=0;c.ecn=0;c.rec=null;void first},
 // what is said about it when the fight begins: the newest one in words
 bzCardSay(){const o=this.bz.hc.own,k=BY[o[o.length-1]];return k.n+'. '+k.d},
 // how much faster the cards make him
 bzCardSp(b){const c=this.bz;if(!c.hc)return 1;return(this.bzHas('over')?1+.22*this.bzOverK():1)*(b.fed>c.T?1.18:1)},
 // Overtime: from nothing after 20 seconds to all of it after 65
 bzOverK(){const c=this.bz;return clamp((c.T-(c.hcT||0)-20)/45,0,1)},
 // does the bubble take this hit? v: how much it would have done. m: a hit from close by also breaks a brick. Host only
 bzCardHit(b,v,m){const c=this.bz;if(!c.hc||!b.k.startsWith('cg17'))return false;if(m&&b.hb){const i=b.hb.findIndex(h=>h>0);if(i>=0)this.bzBrickHit(b,i,v*.6)}if(b.bub&&v>=BIGHIT){b.bub=0;this.bzE({a:'hc',w:'bub'});return true}return false},
 bzBrickHit(b,i,v){b.hb[i]-=v;if(b.hb[i]<=0){b.hb[i]=0;this.bzE({a:'hc',w:'brick',n:i})}},
 bzBrickAt(b,i){const a=this.bz.T*1.7+i*TAU/3;return[b.x+Math.sin(a)*HALO,b.z+Math.cos(a)*HALO]},
 // does a shot of yours end at one of his bricks? Heavy things fly through
 bzBrickStop(q,e){const c=this.bz,b=c.B[0];if(!b||!b.hb||b.hp<=0||q.pc>=9||q.drop||q.ret||q.heal&&q.t<.1)return false;for(let i=0;i<3;i++){if(!(b.hb[i]>0))continue;const[x,z]=this.bzBrickAt(b,i);if(D(x,z,q.x,q.z)>RB+q.r||q.y<b.y-.4||q.y>b.y+3.6)continue;q.dead=1;q.drop=q.bomb=0;q.l=q.t;this.fx.burst(q.x,OY+q.y,q.z,4,5,'#ff9a5a',.25,4);if(this.role!=='client')this.bzBrickHit(b,i,q.d*(e&&e.bz?e.bz.m.dmg:1)*(e&&e.bot?.55:1));return true}return false},
 // Greedy. Host only, every frame
 bzGreed(){const c=this.bz,b=c.B[0];if(!c.hc||!this.bzHas('greedy')||!b||b.hp<=0||c.st!=='fight')return;for(const k of c.K)if(k.g==='burger'&&k.big&&!k.own&&c.T-k.t>GREED&&!k.gone){k.gone=1;this.bzE({a:'hc',w:'greed',x:k.x,z:k.z});this.bzE({a:'kt',x:k.x,z:k.z});break}},
 // Echo: the marks of the third attack are written down, and come once more in a colour of their own, as far as there is a way out. rushboss.js writes them down (bzW)
 bzEchoRec(b,k){const c=this.bz;c.rec=null;if(!c.hc||!this.bzHas('echo')||(c.ecn=(c.ecn||0)+1)<3||!ECHOES.includes(k))return;c.ecn=0;const run=this.bzRun(b),rec=c.rec={t:c.T,L:[]};run.at(1.5,()=>{if(c.rec===rec)c.rec=null;const L=rec.L.slice(0,9);if(!L.length)return;const was=c.cur;c.cur='x_echo';this.bzE({a:'hc',w:'echo'});for(const q of L)run.at(.5+q.t*1.1,()=>{const o={x:q.x,z:q.z,r:q.r*.92,d:Math.max(.95*this.bzDiff().wn,Math.min(1.3,q.d)),c:ECHO};if(q.l)Object.assign(o,{a:q.a,l:q.l});run.may(o,()=>{if(q.l){this.bzE({a:'gz',x:q.x,z:q.z,w:q.a,r:o.r,l:q.l,c:ECHO,q:1});this.bzLane(q.x,q.z,q.a,q.l,o.r,10)}else this.bzBoom(q.x,q.z,o.r,10,ECHO,{q:1})})});c.cur=was})},
 // ================================================================== every machine: what you see
 bzCardEv(ev){const c=this.bz,b=c.B[0],fx=this.fx,au=this.audio;if(!b)return;const at=V(b.x,OY+b.y+2.4,b.z);
  if(ev.w==='bub'){b.bub=0;c.hcB=c.T;fx.ring(at,6,'#66ccff',.5);fx.burst(at.x,at.y,at.z,26,8,'#bfeaff',.5,2);au.play('popup',at,1.2);au.play('glass',at,.7);this.bzNote('His Bubble Shield is gone','#5cc8ff')}
  else if(ev.w==='brick'){if(b.hb){b.hb[ev.n]=0;const[x,z]=this.bzBrickAt(b,ev.n);fx.burst(x,OY+b.y+1.7,z,18,7,'#d86a3a',.6,8);au.play('slam',V(x,OY+1,z),.7);if(!b.hb.some(h=>h>0))this.bzNote('All his bricks are broken','#ff9a5a')}}
  else if(ev.w==='greed'){b.fed=c.T+FED;c.hcG={x:ev.x,z:ev.z,t:c.T};au.play('whoosh',V(ev.x,OY+1,ev.z),.9);this.bzNote('Coolguy17 took the burger','#7dffa8')}
  else if(ev.w==='echo'){this.bzBan('Echo. It comes again',ECHO);fx.ring(at,7,ECHO,.6);au.play('swell',at,.8)}
   else if(ev.w==='lost'){const k=BY[ev.u];this.bzCardLost(ev.u,k.n,k.c)}},
 bzCardDraw(dt){const c=this.bz,b=c.B[0],T=c.T,t=this.t;if(!c.hc||!b||b.hp<=0||b.hide||c.st!=='fight'&&c.st!=='wait'&&c.st!=='dlg')return;
  // the bubble: a thin shell with a light edge, so that he stays visible
  if(b.bub){const v=b.v||{},a=v.a||0;for(let i=0;i<9;i++){const w=i*TAU/9+t*.6,r=3.1+.08*Math.sin(t*3+i);this.bzGl(b.x+Math.cos(a)*Math.cos(w)*r,b.y+2.5+Math.sin(w)*r,b.z-Math.sin(a)*Math.cos(w)*r,1.15,'#5cc8ff',.42)}this.bzGl(b.x,b.y+2.5,b.z,4,'#2a6bff',.16)}
  if(b.hb)for(let i=0;i<3;i++)if(b.hb[i]>0){const[x,z]=this.bzBrickAt(b,i);this.bzPut('brick',x,OY+b.y+1.7+.12*Math.sin(t*4+i*2),z,1.7,.12*Math.sin(t*3+i));this.bzShad(x,z,.7)}
  // burgers he has his eye on: a ring that gets smaller
  if(this.bzHas('greedy'))for(const k of c.K)if(k.g==='burger'&&k.big){const u=clamp((T-k.t)/GREED,0,1);this.bzMark(0,k.x,k.z,3.4*(1-u)+.9,3.4*(1-u)+.9,0,u>.6?'#ff5a5a':'#7dffa8',0,1,.8,.06)}
  const g=c.hcG;if(g){const u=(T-g.t)/.45;if(u>=1){c.hcG=null;this.fx.burst(b.x,OY+b.y+3,b.z,12,5,'#7dffa8',.4,3)}else this.bzPut('burger',g.x+(b.x-g.x)*u,OY+.8+(b.y+2.2)*u+Math.sin(u*3.14)*2,g.z+(b.z-g.z)*u,1.9*(1-.4*u),u*9)}
  if(b.fed>T&&R()<dt*9)this.fx.emit(b.x+(R()-.5)*2.4,OY+b.y+.4,b.z+(R()-.5)*2.4,0,3+R()*2,0,'#7dffa8',.5,0,.28)},
 // the little cards under his health bar
 bzCardHud(set){const c=this.bz,S=$('rzHc');if(!S)return;const on=c.hc&&(c.st==='fight'||c.st==='wait')&&!c.dth;set(S,'display',on?'flex':'none');if(!on)return;const b=c.B[0]||{};set(S,'h',c.hc.own.map(k=>`<span style="--k:${BY[k].c}" title="${BY[k].n}: ${BY[k].d}"><b>${BY[k].s}</b><i>${BY[k].n}</i><u></u></span>`).join(''));
  c.hc.own.forEach((k,i)=>{const e=S.children[i];if(!e)return;const off=k==='bubble'?!b.bub:k==='brick'?!(b.hb&&b.hb.some(h=>h>0)):false,f=k==='over'?this.bzOverK():k==='brick'&&b.hb?b.hb.filter(h=>h>0).length/3:k==='echo'?Math.min(3,c.ecn||0)/3:0;set(e,'c',off?'off':k==='greedy'&&b.fed>c.T||k==='over'&&f>.05?'hot':'');set(e.children[2],'transform',`scaleX(${f.toFixed(2)})`)})},
 // ================================================================== he chooses. s: seconds since the cards came up, T: when he takes one. It stands over his head and looks like the choice of a player
 bzHisPick(s,T=1.5){let p=$('rzHp');const h=this.bz.hc&&this.bz.hc.neu;if(s<0||!h||s>T+1.15){if(p)p.remove();return}const r=$('rz');if(!r)return;
  if(!p){p=document.createElement('div');p.id='rzHp';p.innerHTML=`<h4 class="o">COOLGUY17 CHOOSES AN UPGRADE</h4><div>${h.L.map(k=>`<section style="--k:${BY[k].c}"><em>${BY[k].s}</em><b>${BY[k].n}</b><small>${BY[k].d}</small></section>`).join('')}</div>`;r.appendChild(p)}
  // he looks at one after the other, and stays at the one he takes
  const i=s<T?Math.floor(s*4.6)%3:h.p,L=p.lastChild.children;for(let n=0;n<3;n++){const u=ez(seg(s,n*.07,.3+n*.07)),o=s>=T,me=n===h.p,q=ez(seg(s,T,T+.35)),e=ez(seg(s,T+.65,T+1.1)),y=(1-u)*-60+(o&&!me?q*70:0)+(o&&me?e*90:0);L[n].style.transform=`translateY(${y.toFixed(1)}px) scale(${(n===i?1.07:1)*(o&&me?1+.14*q-e*.75:1)})`;L[n].style.opacity=(u*(o&&!me?1-q:1)*(o&&me?1-e*.9:1)).toFixed(2);L[n].className=n===i?o?'on tk':'on':''}},
};
export const CARD_CSS=`
#rzHc{display:none;justify-content:center;gap:7px;margin-top:-17px;position:relative}#rzHc span{position:relative;display:flex;align-items:center;gap:6px;border:1.5px solid var(--k);border-radius:7px;background:rgba(8,7,16,.8);padding:2px 8px 3px 3px;font-size:clamp(10px,1.7vh,12px);line-height:1.1;overflow:hidden}#rzHc b{font-weight:900;color:#0a0810;background:var(--k);border-radius:4px;padding:2px 4px}#rzHc i{font-style:normal;white-space:nowrap;color:#eef}#rzHc u{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--k);transform:scaleX(0);transform-origin:0 50%}#rzHc .off{opacity:.38}#rzHc .hot{box-shadow:0 0 10px var(--k)}
#rzHp{position:absolute;left:0;right:0;top:11.5vh;text-align:center}#rzHp h4{margin:0 0 1.2vh;font-size:clamp(13px,2.7vh,21px);color:#ffd34a;--s:5px}#rzHp>div{display:flex;justify-content:center;gap:clamp(8px,1.4vw,16px)}#rzHp section{width:clamp(118px,19vw,190px);min-height:clamp(84px,19vh,140px);padding:1.4vh 9px;border:3px solid var(--k);border-radius:13px;background:linear-gradient(color-mix(in srgb,var(--k) 36%,#1d2240),#1d2240 20%,#0c0f1d);display:flex;flex-direction:column;align-items:center;gap:.7vh;box-shadow:0 0 14px color-mix(in srgb,var(--k) 30%,transparent)}#rzHp em{font-style:normal;font-weight:900;width:clamp(30px,6.4vh,46px);aspect-ratio:1;border-radius:50%;border:2.5px solid var(--k);display:grid;place-items:center;background:#0c0f1d;font-size:clamp(12px,2.4vh,18px)}#rzHp b{font-size:clamp(12px,2.3vh,17px);line-height:1.1}#rzHp small{font-size:clamp(10px,1.7vh,12.5px);line-height:1.25;color:#d4dbe8}#rzHp .on{border-color:#fff;box-shadow:0 0 22px var(--k)}#rzHp .tk{border-color:#ffd34a;box-shadow:0 0 30px rgba(255,211,74,.7)}
body.rzpick #achPop{top:auto;bottom:12px;left:12px;transform:none;align-items:flex-start}
@media(max-height:460px){#rzHc{gap:4px;margin-top:-14px}#rzHc span{gap:4px;padding:1px 6px 2px 2px;font-size:9px}#rzHc:has(span:nth-child(5)) i{display:none}#rzHp{top:9.5vh}#rzHp em{display:none}#rzHp section{width:clamp(112px,21vw,170px);min-height:0;padding:5px 7px;gap:2px;border-width:2px}#rzHp b{font-size:11px}#rzHp small{font-size:9.5px;line-height:1.15}body.rzpick #achPop{transform:scale(.75);transform-origin:0 100%}}`;
