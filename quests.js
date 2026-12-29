// v81: Quests. v119: three quick quests every 15 minutes come first, on top of the three daily ones and the weekly one.
// Quick quests count the moment something happens, because the clock does not wait for a match to end. Daily and weekly ones move when a match ends.
// Rewards are deliberately small. All three quick ones give a chest, and full sets in a row make the chest bigger.
const DAILY=[
 {id:'d_play',t:'matches',n:2,r:20,txt:'Play 2 matches'},
 {id:'d_kills',t:'kills',n:5,r:25,txt:'Get 5 eliminations'},
 {id:'d_top',t:'top10',n:1,r:25,txt:'Finish in the top 10'},
 {id:'d_time',t:'secs',n:480,r:20,txt:'Survive 8 minutes in total'},
 {id:'d_dmg',t:'dmg',n:600,r:20,txt:'Deal 600 damage'}];
const WEEKLY=[
 {id:'w_wins',t:'wins',n:2,r:60,txt:'Win 2 matches'},
 {id:'w_kills',t:'kills',n:40,r:60,txt:'Get 40 eliminations'},
 {id:'w_play',t:'matches',n:12,r:50,txt:'Play 12 matches'},
 {id:'w_top',t:'top10',n:6,r:50,txt:'Finish in the top 10 six times'}];
// g: a = easy, b = a fight, c = silly. Every set has one of each. u: how the number is written
const QUICK=[
 {id:'q_chest',g:'a',t:'chests',n:3,r:12,txt:'Open 3 chests'},
 {id:'q_ammo',g:'a',t:'ammoBoxes',n:3,r:12,txt:'Open 3 ammo boxes'},
 {id:'q_walk',g:'a',t:'dist',n:500,u:'m',r:12,txt:'Travel 500 metres on the ground'},
 {id:'q_swim',g:'a',t:'swim',n:80,u:'m',r:15,txt:'Swim 80 metres'},
 {id:'q_drive',g:'a',t:'carDist',n:250,u:'m',r:15,txt:'Drive 250 metres'},
 {id:'q_time',g:'a',t:'aliveSecs',n:180,u:'s',r:12,txt:'Stay alive for 3 minutes'},
 {id:'q_heal',g:'a',t:'healed',n:60,u:'HP',r:12,txt:'Get back 60 health or shield'},
 {id:'q_kill',g:'b',t:'kills',n:2,r:18,txt:'Get 2 eliminations'},
 {id:'q_dmg',g:'b',t:'dmgLive',n:200,r:15,txt:'Deal 200 damage'},
 {id:'q_head',g:'b',t:'headHits',n:2,r:18,txt:'Land 2 headshots'},
 {id:'q_melee',g:'b',t:'meleeHits',n:3,r:18,txt:'Hit enemies 3 times with a melee weapon'},
 {id:'q_ab',g:'b',t:'abilities',n:6,r:12,txt:'Use your abilities 6 times'},
 {id:'q_hits',g:'b',t:'hitsLive',n:15,r:15,txt:'Hit enemies 15 times'},
 {id:'s_near',g:'c',t:'emoNear',n:1,r:20,txt:'Emote within 20 metres of an enemy'},
 {id:'s_emo',g:'c',t:'emoSecs',n:15,u:'s',r:12,txt:'Emote for 15 seconds'},
 {id:'s_boat',g:'c',t:'boats',n:1,r:15,txt:'Climb into a boat'},
 {id:'s_jump',g:'c',t:'jumps',n:30,r:12,txt:'Jump 30 times'},
 {id:'s_still',g:'c',t:'stillSecs',n:15,u:'s',r:12,txt:'Stand perfectly still for 15 seconds'},
 {id:'s_crouch',g:'c',t:'crouchSecs',n:25,u:'s',r:12,txt:'Crouch for 25 seconds'},
 {id:'s_ball',g:'c',t:'balloons',n:3,r:15,txt:'Hit 3 players with water balloons on the starter island'},
 {id:'s_dance',g:'c',t:'islandDance',n:3,r:12,txt:'Dance 3 times on the starter island'},
 {id:'s_glide',g:'c',t:'glideSecs2',n:12,u:'s',r:12,txt:'Glide for 12 seconds'},
 {id:'s_bk',g:'c',t:'boatKills',n:1,r:35,txt:'Get an elimination from a boat'}];
const LEN=9e5,CHEST=25,STREAK=10,STREAK_MAX=5;
const slotNum=()=>Math.floor(Date.now()/LEN);
const dayNum=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5)};
const weekNum=()=>Math.floor((dayNum()+3)/7);   // weeks start on Monday
const hash=(a,b)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+1,0xc2b2ae35);h^=h>>>13;h=Math.imul(h,0x27d4eb2f);return(h^(h>>>15))>>>0};
const fresh=q=>({id:q.id,p:0,done:false});
const ALL=new Map([...DAILY,...WEEKLY,...QUICK].map(q=>[q.id,q])),find=id=>ALL.get(id);
const fmt=(q,p)=>q.t==='secs'?Math.floor(p/60)+' / '+Math.floor(q.n/60)+' min':Math.floor(Math.min(p,q.n))+' / '+q.n+(q.u?' '+q.u:'');
const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const chestOf=n=>CHEST+STREAK*Math.min(STREAK_MAX,Math.max(0,n-1));
{const s=document.createElement('style');s.textContent=`#quests .qk-h{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:18px 0 10px}#quests .qk-h h3{margin:0}#quests .qk-h time{font:800 20px/1 ui-monospace,Menlo,Consolas,monospace;color:#ffd84a;background:rgba(6,12,44,.7);padding:8px 12px;border-radius:10px}#quests .qk-h span{color:#a9c0f0;font-size:14px}
.qs-sw{flex:none;min-height:36px;border:0;border-radius:9px;padding:0 12px;background:rgba(255,255,255,.14);color:#fff;font:700 13px var(--ui,system-ui);cursor:pointer}.qs-card.flip{animation:qsf .35s ease-out}@keyframes qsf{from{transform:rotateX(80deg);opacity:0}}
#qChest{display:flex;align-items:center;gap:16px;margin-top:12px;border-radius:16px;padding:14px 18px;background:rgba(120,180,255,.1);max-width:none}#qChest .cx{flex:none;width:58px;height:50px;position:relative}#qChest .cx i{position:absolute;left:4px;right:4px;border-radius:5px;background:#a8622c;box-shadow:inset 0 0 0 4px #ffc62e}#qChest .cx i:first-child{top:4px;height:20px;border-radius:14px 14px 3px 3px;transform-origin:50% 100%}#qChest .cx i:last-child{bottom:2px;height:25px}#qChest .cx::after{content:'';position:absolute;left:50%;top:20px;width:10px;height:12px;margin-left:-5px;border-radius:3px;background:#fff3b0}
#qChest .ct{flex:1;min-width:0}#qChest .ct b{display:block;font-size:17px}#qChest .ct small{color:#a9c0f0;font-size:14px}#qChest .dots{display:flex;gap:5px;margin-top:7px}#qChest .dots u{width:22px;height:7px;border-radius:4px;background:rgba(255,255,255,.16)}#qChest .dots u.on{background:#ffd84a}#qChest.rdy{background:rgba(255,216,74,.2)}#qChest.rdy .cx{animation:qcw .7s infinite}@keyframes qcw{0%,60%,100%{transform:none}70%{transform:rotate(-7deg) scale(1.05)}80%{transform:rotate(7deg) scale(1.08)}90%{transform:rotate(-4deg)}}#qChest.open .cx i:first-child{transform:rotateX(110deg) translateY(-10px);transition:transform .3s}@media(prefers-reduced-motion:reduce){#qChest.rdy .cx,.qs-card.flip{animation:none}}`;document.head.appendChild(s)}

export const questMethods={
 // make sure the quests of right now, today and this week exist (old ones are dropped when their time is over)
 questRoll(){
  const P=this.profile,Q=P.quests=P.quests||{},d=dayNum(),w=weekNum(),s=slotNum();
  if(Q.day!==d||!Q.d){Q.day=d;const pool=DAILY.map((q,i)=>[hash(d,i+3),q]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);Q.d=pool.slice(0,3).map(fresh)}
  if(Q.week!==w||!Q.w){Q.week=w;Q.w=fresh(WEEKLY[hash(w,7)%WEEKLY.length])}
  if(!Q.q||Q.q.s!==s){const old=Q.q?Q.q.l.map(x=>x.id):[];
   Q.q={s,sw:0,box:0,l:['a','b','c'].map((g,k)=>{const pool=QUICK.filter(q=>q.g===g&&!old.includes(q.id));return fresh(pool[hash(s,k*17+5)%pool.length])})};
   if(Q.st&&Q.st.s<s-1)Q.st=null}                                     // a set was missed: the row starts again
  return Q},
 questLeft(){return(slotNum()+1)*LEN-Date.now()},
 questSpare(Q){return Q.q.l.filter(s=>!s.done).length},
 // something happened (achAdd and questTick call this)
 questLive(t,n=1){
  if(!this.profile)return;const Q=this.questRoll();let ch=false,hit=null;
  for(const s of Q.q.l){if(s.done)continue;const q=find(s.id);if(!q||q.t!==t)continue;s.p+=n;ch=true;if(s.p>=q.n){s.p=q.n;s.done=true;hit=q}}
  if(!ch)return;this.qDirty=true;if(!hit)return;
  this.achAdd('quests');this.addXp(20);this.addTokens(hit.r,'Quest complete: '+hit.txt);this.sfx('quest');
  if(!this.questSpare(Q)&&!Q.q.box){Q.st={s:Q.q.s,n:(Q.st&&Q.st.s===Q.q.s-1?Q.st.n:0)+1};Q.q.box=1;Q.owe=(Q.owe||0)+chestOf(Q.st.n);this.saveProfile();setTimeout(()=>{this.toast('All three quick quests done! Your chest is waiting in Quests.');this.sfx('chest')},2600)}
  this.questDot();if(this.screen==='quests'&&!this.playing)this.renderQuests()},
 questSwap(i){const Q=this.questRoll(),s=Q.q.l[i];if(!s||s.done||Q.q.sw)return;const g=find(s.id).g,pool=QUICK.filter(q=>q.g===g&&q.id!==s.id);Q.q.sw=1;Q.q.l[i]=fresh(pool[Math.random()*pool.length|0]);this.saveProfile();this.sfx('ui');this.renderQuests(i)},
 questOpen(){const Q=this.questRoll(),n=Q.owe||0;if(!n)return;Q.owe=0;this.addTokens(n,'Quest chest');this.addXp(60);this.sfx('chest');const b=document.getElementById('qChest');if(b)b.classList.add('open');this.questDot();setTimeout(()=>{if(this.screen==='quests')this.renderQuests()},900)},
 questDot(){const b=document.querySelector('#navTabs [data-go=quests]');if(!b)return;const n=(this.profile.quests||{}).owe?1:0;let i=b.querySelector('.pdot');if(!n){if(i)i.remove();return}if(!i){i=document.createElement('i');i.className='pdot';i.textContent='1';b.appendChild(i)}},
 // once a frame in a match
 questTick(g,dt){
  const me=g.me;if(!me||!me.alive)return;const K=g.qk||(g.qk={a:{},t:0}),A=K.a,add=(k,n)=>{A[k]=(A[k]||0)+n},p=me.pos,L=K.l;
  if(!me.drop){add('aliveSecs',dt);
   if(L){const d=Math.hypot(p.x-L.x,p.z-L.z);if(d<30){if(me.swim)add('swim',d);else if(me.car>=0)add('carDist',d);else add('dist',d);if(d<.002&&!(me.car>=0)&&!me.emote&&me.grounded)add('stillSecs',dt)}}
   if(me.crouch&&me.grounded)add('crouchSecs',dt);if(me.emote)add('emoSecs',dt);
   if(K.gr&&!me.grounded&&me.vel.y>3&&!me.swim)add('jumps',1);K.gr=me.grounded;
   const c=me.car>=0&&g.cars&&g.cars.get(me.car),bt=!!(c&&c.spec.boat);if(bt&&!K.bt)add('boats',1);K.bt=bt;
   const hs=me.hp+me.sh;if(K.hs!==undefined&&hs>K.hs+.01&&hs-K.hs<160&&g.t>5)add('healed',hs-K.hs);K.hs=hs}else{if(me.drop==='glide')add('glideSecs2',dt);K.hs=undefined}
  K.l={x:p.x,z:p.z};K.t+=dt;if(K.t<.5)return;K.t=0;for(const k in A){if(A[k])this.questLive(k,A[k]);A[k]=0}
  if(this.qDirty&&(K.sv=(K.sv||0)+1)>20){K.sv=0;this.qDirty=false;this.saveProfile()}
  const s=slotNum();if(K.s===undefined)K.s=s;else if(K.s!==s){K.s=s;this.toast('New quick quests are here')}},
 // called for every finished match (history.js recordMatch): the daily ones and the weekly one
 questMatch(m){
  const Q=this.questRoll(),add={matches:1,kills:m.kills||0,secs:m.secs||0,dmg:m.dmg||0,top10:m.won||(m.place>0&&m.place<=10)?1:0,wins:m.won?1:0};
  const hit=[];
  for(const s of[...Q.d,Q.w]){if(s.done)continue;const q=find(s.id);if(!q)continue;s.p+=add[q.t]||0;if(s.p>=q.n){s.done=true;hit.push(q)}}
  if(hit.length){this.achAdd('quests',hit.length);const tot=hit.reduce((a,q)=>a+q.r,0);this.addTokens(tot,'Quest complete: '+hit.map(q=>q.txt).join(', ')+' +'+tot);this.sfx('quest')}
  this.saveProfile()},
 enter_quests(){
  this.renderQuests();clearInterval(this.qIv);
  this.qIv=setInterval(()=>{if(this.screen!=='quests'){clearInterval(this.qIv);return}const t=document.getElementById('qkT');if(!t)return;const s=slotNum();if(this.qS!==s){this.renderQuests();this.sfx('quest');return}t.textContent=clock(this.questLeft())},500)},
 renderQuests(flip=-1){
  const root=document.getElementById('quests');if(!root)return;const Q=this.questRoll();this.qS=Q.q.s;const q3=Q.q.l;
  const card=(s,tag,i)=>{const q=find(s.id);if(!q)return'';const pc=Math.min(100,Math.round(100*s.p/q.n));
   return`<div class="qs-card${s.done?' done':''}${tag==='Weekly'?' wk':''}${i!==undefined&&i===flip?' flip':''}"><div class="qs-ring" style="--p:${s.done?100:pc}"><span>${s.done?'✓':pc+'%'}</span></div><div class="qs-in"><div class="qs-top"><span class="qs-tag">${tag}</span><b>${q.txt}</b><span class="qs-rw">${s.done?'Done':'+'+q.r+' tokens'}</span></div><div class="qs-bar"><i style="width:${s.done?100:pc}%"></i></div><div class="qs-prog">${s.done?'Completed':fmt(q,s.p)}</div></div>${i!==undefined&&!s.done&&!Q.q.sw?`<button class="qs-sw" data-sw="${i}">Swap</button>`:''}</div>`};
  const now=new Date(),mid=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1),hrs=Math.max(1,Math.ceil((mid-now)/36e5)),dleft=7-((dayNum()+3)%7);
  const all=[...q3,...Q.d,Q.w],left=all.filter(s=>!s.done).reduce((a,s)=>a+((find(s.id)||{}).r||0),0),dn=all.filter(s=>s.done).length;
  const row=Q.st?Q.st.n:0,full=q3.every(s=>s.done),next=chestOf(full?row:row+1),owe=Q.owe||0;
  root.innerHTML=`<div class="pg"><div class="pg-head"><h2>Quests</h2></div><div class="tiles3"><div><b>${dn}/${all.length}</b><span>done</span></div><div><b class="yl">+${left}</b><span>tokens left to earn</span></div><div><b>${row}</b><span>full set${row===1?'':'s'} in a row</span></div></div>
   <div class="qk-h"><h3 class="sec">Quick</h3><time id="qkT">${clock(this.questLeft())}</time><span>${Q.q.sw?'Swap used':'One free swap'}</span></div><div class="qs-grid">${q3.map((s,i)=>card(s,'Quick',i)).join('')}</div>
   <div id="qChest" class="${owe?'rdy':''}"><div class="cx"><i></i><i></i></div><div class="ct"><b>${owe?'Your chest is ready: '+owe+' tokens':full?'Chest opened. A new one comes with the next set':'Finish all three for '+next+' tokens'}</b><small>${row>=STREAK_MAX+1?'Biggest chest reached. Keep the row going!':'Every full set in a row makes the chest bigger, up to '+chestOf(99)+'.'}</small><div class="dots">${[1,2,3,4,5,6].map(i=>`<u class="${row>=i?'on':''}"></u>`).join('')}</div></div>${owe?'<button class="btn play sm" id="qOpen">Open</button>':''}</div>
   <h3 class="sec">Daily <small>new ones in ${hrs} h</small></h3><div class="qs-grid">${Q.d.map(s=>card(s,'Daily')).join('')}</div><h3 class="sec">Weekly <small>${dleft} day${dleft>1?'s':''} left</small></h3><div class="qs-grid one">${card(Q.w,'Weekly')}</div><p class="qs-note">Quick quests count right away, in any mode. Daily and weekly quests move forward when you finish a match.</p></div>`;
  for(const b of root.querySelectorAll('[data-sw]'))b.onclick=()=>this.questSwap(+b.dataset.sw);const o=document.getElementById('qOpen');if(o)o.onclick=()=>this.questOpen()}
};
