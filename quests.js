// v81: Quests. Three daily quests and one weekly quest, picked from small pools, that fill up as you finish matches.
// Rewards are deliberately small (a bit under one extra match worth of tokens per quest) and are paid the moment a quest completes.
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
const dayNum=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5)};
const weekNum=()=>Math.floor((dayNum()+3)/7);   // weeks start on Monday
const hash=(a,b)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+1,0xc2b2ae35);h^=h>>>13;h=Math.imul(h,0x27d4eb2f);return(h^(h>>>15))>>>0};
const fresh=q=>({id:q.id,p:0,done:false});
const find=id=>DAILY.concat(WEEKLY).find(q=>q.id===id);
const fmt=(q,p)=>q.t==='secs'?Math.floor(p/60)+' / '+Math.floor(q.n/60)+' min':Math.min(p,q.n)+' / '+q.n;

export const questMethods={
 // make sure today's and this week's quests exist (old ones are dropped when the day or week changes)
 questRoll(){
  const P=this.profile,Q=P.quests=P.quests||{},d=dayNum(),w=weekNum();
  if(Q.day!==d){Q.day=d;const pool=DAILY.map((q,i)=>[hash(d,i+3),q]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);Q.d=pool.slice(0,3).map(fresh)}
  if(Q.week!==w){Q.week=w;Q.w=fresh(WEEKLY[hash(w,7)%WEEKLY.length])}
  return Q},
 // called for every finished match (history.js recordMatch)
 questMatch(m){
  const Q=this.questRoll(),add={matches:1,kills:m.kills||0,secs:m.secs||0,dmg:m.dmg||0,top10:m.won||(m.place>0&&m.place<=10)?1:0,wins:m.won?1:0};
  const hit=[];
  for(const s of[...Q.d,Q.w]){if(s.done)continue;const q=find(s.id);if(!q)continue;s.p+=add[q.t]||0;if(s.p>=q.n){s.done=true;hit.push(q)}}
  if(hit.length){this.achAdd('quests',hit.length);const tot=hit.reduce((a,q)=>a+q.r,0);this.addTokens(tot,'Quest complete: '+hit.map(q=>q.txt).join(', ')+' +'+tot);this.sfx('quest')}
  this.saveProfile()},
 enter_quests(){this.renderQuests()},
 renderQuests(){
  const root=document.getElementById('quests');if(!root)return;const Q=this.questRoll();
  const card=(s,tag)=>{const q=find(s.id);if(!q)return'';const pc=Math.min(100,Math.round(100*s.p/q.n));
   return`<div class="qs-card${s.done?' done':''}${tag==='Weekly'?' wk':''}"><div class="qs-ring" style="--p:${s.done?100:pc}"><span>${s.done?'✓':pc+'%'}</span></div><div class="qs-in"><div class="qs-top"><span class="qs-tag">${tag}</span><b>${q.txt}</b><span class="qs-rw">${s.done?'Done':'+'+q.r+' tokens'}</span></div><div class="qs-bar"><i style="width:${s.done?100:pc}%"></i></div><div class="qs-prog">${s.done?'Completed':fmt(q,s.p)}</div></div></div>`};
  const now=new Date(),mid=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1),hrs=Math.max(1,Math.ceil((mid-now)/36e5));
  const dleft=7-((dayNum()+3)%7);
  const all=[...Q.d,Q.w],left=all.filter(s=>!s.done).reduce((a,s)=>a+((find(s.id)||{}).r||0),0),dn=all.filter(s=>s.done).length;
  root.innerHTML=`<div class="pg"><div class="pg-head"><h2>Quests</h2></div><div class="tiles3"><div><b>${dn}/${all.length}</b><span>done</span></div><div><b class="yl">+${left}</b><span>tokens left to earn</span></div><div><b>${hrs}h</b><span>until new daily quests</span></div></div><h3 class="sec">Daily</h3><div class="qs-grid">${Q.d.map(s=>card(s,'Daily')).join('')}</div><h3 class="sec">Weekly <small>${dleft} day${dleft>1?'s':''} left</small></h3><div class="qs-grid one">${card(Q.w,'Weekly')}</div><p class="qs-note">Quests move forward when you finish a match, in any mode.</p></div>`;
 }
};
