// "Boss Rush": what the first fight needs is got ready before it begins.
// The browser paints the letters, bars and glows over the picture with little programs of the graphics card, and it makes each of them when it is first needed.
// On a browser that has not seen them yet that froze the game for 100 to 500 ms, right when a fight began. So everything that will be on the screen later is painted once here,
// while the clouds still cover the screen (or behind the character choice). It is as good as invisible, and it is gone after a moment.
import {STY_LAY,lay} from './rushmood.js';
import {arenaSteps} from './rushmap.js';
import {tuneScene} from './perf.js';
import {BD} from './rushboss.js';
const $=i=>document.getElementById(i),BAR=`<div class="rzbar"><div><u style="width:60%"></u><i style="width:45%"></i><s style="left:33.3%"></s></div></div><div class="rzbk"><i></i></div><div class="rzbk br"><i></i></div><div class="rzsub"><span>120 / 300</span><span>PHASE I</span></div>`;
const V=['radial-gradient(ellipse,rgba(30,4,10,.25) 25%,rgba(20,0,6,.92))','radial-gradient(ellipse,rgba(255,23,56,.25) 18%,#050004 70%)','rgba(255,250,230,.8)','rgba(255,20,40,.5)','radial-gradient(ellipse,transparent 45%,rgba(255,20,50,.8))'];
// the small ones count too: a part whose edge lies between two dots is painted by another program than one that fills the screen.
// each step: w is a copy of the whole screen (#rz), q finds something in it. What it shows is painted for a few frames
const STEPS=[
 // the health bar: round for the first boss, slanted for the others. Parts of it are layers of their own while they move
 ...['r',''].map(k=>(w,q,im)=>{q('#rzB').className=k;q('#rzB').style.display='block';q('#rzB').innerHTML=`<div class="fc"><img src="${im}" alt=""></div><h3 class="o">BOSS</h3><div class="g"><div>${BAR}</div></div><div id="rzT2" class="o">1:23</div>`;for(const i of q('#rzB').querySelectorAll('.rzbk i')){if(!k)i.style.willChange='transform';i.style.transform='scaleX(.137)'}q('#rzX').style.display='block';q('#rzX').className='p h';const b=q('#rzT');b.style.opacity=1;b.firstChild.textContent='FIGHT!';b.lastChild.textContent='Dash through it'}),
 (w,q,im)=>{const h=q('#rzH');h.style.display='block';h.className='lo';h.firstChild.style.cssText='transform:translate(-3px,2px) rotate(-3deg);filter:brightness(1.8);will-change:transform,filter';for(const e of h.querySelectorAll('.br u,.br i')){e.style.willChange='transform';e.style.transform='scaleX(.7)'}h.style.setProperty('--k','#8fd8ff');h.querySelector('img').src=im;h.children[1].textContent='Name';h.children[2].children[2].textContent='100 / 100';const M=q('#rzM');M.style.display='flex';M.style.setProperty('--f','.4');for(let i=0;i<5;i++){const a=M.querySelectorAll('.a')[i];a.className=(i>2?'a sm':'a')+(i%2?' rd':'');a.innerHTML=(i>2?'<svg viewBox="0 0 24 24"><path d="M3 8h10M2 12h8M3 16h10M13 5l7 7-7 7"/></svg>':`<img src="${im}" alt="">`)+'<div class="q"></div><em>2.5</em><kbd>E</kbd><s>Dash</s>'}q('#rzMo').style.display='block';q('#rzMo').lastChild.textContent='MOMENTUM 40%';
  q('#rzC').innerHTML=`<div style="--k:#ffe14a"><img src="${im}" alt=""><span><b>Name</b><p><i style="width:70%"></i></p></span></div>`;q('#rzHint').style.display='flex';q('#rzHint').innerHTML='<span><kbd>E</kbd>Attack</span>'},
 (w,q)=>{const k=q('#rzK2');k.style.opacity=1;k.children[0].textContent='45 HITS';k.children[1].textContent='300 damage';q('#rzS').innerHTML='<div style="color:#8dff9a">Name is ready</div>';const a=q('#rzA');a.style.opacity=1;a.textContent='Name of a move';const o=q('#rzO');o.style.display='block';o.firstChild.style.transform='rotate(.7rad)';
  const c=q('#rzN'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;x.textAlign='center';x.lineJoin='round';for(const[i,s]of[14,20,24,32].entries()){x.globalAlpha=i%2?1:.65;x.font=`900 ${s}px "DejaVu Sans Mono",Menlo,Consolas,"Roboto Mono","Courier New",monospace`;x.lineWidth=s*.26;x.strokeStyle='#000';x.strokeText('-0123456789+',c.width/2,90+i*60);x.fillStyle=['#ffffff','#ffd34a','#ff5a6a','#7dffa8'][i];x.fillText('-0123456789+',c.width/2,90+i*60)}},
 (w,q,im)=>{w.classList.add('film');const t=q('#rzI');t.style.opacity=1;t.children[0].textContent='BOSS 1';t.children[1].textContent='Name';t.children[3].textContent='A line';const d=q('#rzD');d.style.display='flex';d.style.setProperty('--w','#ffcf5a');d.querySelector('img').src=im;d.querySelector('b').textContent='Name';d.querySelector('span').textContent='Words';d.querySelector('em').textContent='click to skip'},
 // the name of a boss gets sharp while it comes in: every strength of the blur is a program of its own
 ...[[6.5,3.7,2.3],[1.1,.55,.28],[.9,.5,.31]].map(L=>(w,q)=>{const t=q('#rzI');t.style.opacity=1;L.forEach((v,i)=>{const e=t.children[[0,1,3][i]];e.textContent='Name';e.style.cssText=`filter:blur(${v}px);opacity:.8;will-change:filter,opacity`})}),
 // the layers of light at the edges: a moment each
 ...V.map(v=>(w,q)=>{const e=q('#rzV');e.style.opacity=.6;e.style.background=v}),
 (w,q)=>{for(const k in STY_LAY){const e=lay('',STY_LAY[k]);e.style.opacity=.4;if(k==='ed')e.style.background='radial-gradient(ellipse at 50% 50%,#ff5ac800 50%,#ff5ac866 72%,#ff5ac8 104%)';w.insertBefore(e,q('#rzV'));if(k==='dk')for(const s of['scale(1.17)','scale(.503)']){const d=e.cloneNode();d.style.transform=s;w.insertBefore(d,q('#rzV'))}}},
 // the cards after a boss, and the screen after a defeat
 (w,q)=>{const p=q('#rzP');p.className='rzup';p.style.display='flex';p.innerHTML='<div class="tm" style="--f:.6"><b>30</b></div><h1 class="o">CHOOSE YOUR UPGRADE</h1><div class="w">CLICK A CARD</div><div class="cs">'+['#ff7a5c','#5cc8ff','#c05cff'].map(k=>`<button style="--k:${k}"><em>OFFENSE</em><kbd>[1]</kbd><div class="md">SE</div><div class="t">Sharp Edge</div><div class="d">+20% damage</div><div class="nw">NEW</div></button>`).join('')+'</div><div class="bd"><b>YOUR BUILD</b><span style="--k:#ff7a5c">Sharp Edge</span></div>'},
 (w,q,im)=>{const p=q('#rzP');p.className='rzdead';p.style.display='block';p.style.setProperty('--c','#ffcf5a');p.style.setProperty('--c2','#ff8a1f');p.innerHTML=`<div class="dfb"><b class="o">DEFEATED</b></div><div class="bx"><div class="bs"><div class="fc"><img src="${im}" alt=""></div><div class="g"><h2>Name</h2><div class="hp"><div><i style="--p:40%"></i><s style="--b:60%"></s></div></div><p>40%</p></div></div><div class="by"><small>What got you</small><b>Name</b><span>Words</span></div><div class="st"><div><b>1:00</b><span>Time</span></div></div><div class="bt"><button class="go b">Leave</button><button class="go">Try again</button></div></div>`}];
export const rushWarm={
 // while you choose an upgrade (or while Mason changes) the next arena is built: a few milliseconds per frame, then one picture per frame goes to the graphics card, then its programs.
 // It used to be made in one go in the first frames of the next boss. Nothing in it can be seen or touched until bzArena takes it
 bzAhead(i){const c=this.bz,lo=(this.app.settings||{}).quality==='Low',r=this.app.renderer;let p=c.pre;if(i<0||!BD[i]||i===c.ai)return;
  if(!p||p.i!==i||p.lo!==lo){this.bzAheadOff(c);c.pre={i,lo,it:arenaSteps(i,lo),n:0,a:null,tx:null};return}
  if(p.n++<12||p.ok)return;
  if(!p.a){const t=performance.now();do{const s=p.it.next();if(s.done){p.a=s.value;break}}while(performance.now()-t<4);return}
  if(!p.tx){tuneScene(p.a.root);const S=new Set();p.a.root.traverse(o=>{const m=o.material&&o.material.map;if(m&&m.image)S.add(m)});p.tx=[...S];return}
  if(p.tx.length){r.initTexture(p.tx.pop());return}
  p.ok=1;r.ahead=p.a.root},
 // the prepared arena, finished now if there was not enough time. Null when it is another one
 bzAheadGet(i){const c=this.bz,p=c.pre;if(!p)return null;if(p.i!==i||p.lo!==((this.app.settings||{}).quality==='Low')){this.bzAheadOff(c);return null}c.pre=null;let a=p.a;while(!a){const s=p.it.next();if(s.done){a=s.value;break}}return a||null},
 bzAheadOff(c){const p=c.pre;c.pre=null;if(p&&p.a)p.a.free()},
 bzUiWarm(im){const c=this.bz,r=$('rz');if(!r||this.app.rzWarm)return;let i=0,n=0,t0=0,box=null;const end=()=>{if(box)box.remove();box=null};
  const f=()=>{if(this.bz!==c||!r.isConnected||c.bi>=0){end();return}if(document.hidden){setTimeout(f,300);return}
   const t=performance.now();if(n--<=0&&t-t0>80){t0=t;end();if(i>=STEPS.length){this.app.rzWarm=1;return}n=4;box=document.createElement('div');box.id='rzWm';box.inert=true;box.setAttribute('aria-hidden','true');const w=r.cloneNode(true);w.className='';for(const k of['rzP','rzC','rzS'])w.querySelector('#'+k).innerHTML='';try{STEPS[i++](w,s=>w.querySelector(s),im)}catch(e){console.warn(e)}box.appendChild(w);document.body.appendChild(box)}
   requestAnimationFrame(f)};requestAnimationFrame(f)}};
