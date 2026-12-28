// Season 2 menus: the Battle Pass screen, XP and claiming, skin and trail equipping, the first-join summary
// and the cycling banner in the lobby. App methods (mixed into App in main.js).
import {SEASON,BP_LEVELS,xpFor,xpTotal,levelOf,REWARDS,REWARDS_S2,ALL_REWARDS,SKINS,TRAILS,TYPE_LABEL,SLIDES} from './season2.js';
import {CHARS} from './data.js';
import {IMG} from './shared.js';
import {FX_SLOT,SHOP_ITEMS} from './cosmetics.js';
import {pvSpan} from './previews.js';
import {Cutscene} from './cutscene.js';

const $=id=>document.getElementById(id);
const h=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild};
const SLIDE_IMG={};
const lantern=(c1,c2,s)=>`<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><rect x="18" y="1" width="4" height="6" fill="${c2}"/><ellipse cx="20" cy="21" rx="14" ry="13" fill="${c1}"/><path d="M12 10q-4 11 0 22M20 8v26M28 10q4 11 0 22" stroke="${c2}" stroke-width="1.6" fill="none" opacity=".7"/><rect x="13" y="6" width="14" height="3" fill="${c2}"/><rect x="13" y="33" width="14" height="3" fill="${c2}"/><path d="M18 36v4M22 36v4" stroke="${c1}" stroke-width="1.5"/></svg>`;
const mush=(c1,c2,s)=>`<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><path d="M4 22C4 11 12 4 20 4s16 7 16 18z" fill="${c1}"/><circle cx="13" cy="14" r="3" fill="#fff" opacity=".55"/><circle cx="25" cy="11" r="2.2" fill="#fff" opacity=".55"/><circle cx="27" cy="18" r="2.6" fill="#fff" opacity=".5"/><rect x="15" y="21" width="10" height="14" rx="4" fill="${c2}"/></svg>`;

export const passMethods={
 // ---------- saving: add the Season 2 fields to a profile, and repair them if they are damaged
 s2Migrate(){
  const P=this.profile;
  // v57 (Season 3): a profile from an older season keeps everything it owns, but its XP and level start again.
  const had=P.bp&&typeof P.bp==='object';
  P.ownedPass=[...new Set((Array.isArray(P.ownedPass)?P.ownedPass:[]).map(String))];
  const oldSeason=had?(+P.bp.season||2):SEASON.id;
  if(had&&oldSeason<SEASON.id){
   // everything claimed in the old track is turned into owned ids first, then the track is reset
   const claimed=(Array.isArray(P.bp.claimed)?P.bp.claimed:[]).map(Number);
   for(const r of ALL_REWARDS)if(r.season===oldSeason&&claimed.includes(r.lvl)&&!P.ownedPass.includes(r.id))P.ownedPass.push(r.id);
   P.bp={xp:0,claimed:[],season:SEASON.id};
  }
  if(!P.bp||typeof P.bp!=='object')P.bp={xp:0,claimed:[]};
  P.bp.season=SEASON.id;
  P.bp.xp=Math.min(xpTotal(BP_LEVELS),Math.max(0,Math.floor(+P.bp.xp||0)));
  P.bp.claimed=[...new Set((Array.isArray(P.bp.claimed)?P.bp.claimed:[]).map(Number).filter(n=>n>=1&&n<=BP_LEVELS))];
  P.ownedSkins=(Array.isArray(P.ownedSkins)?P.ownedSkins:[]).filter(id=>SKINS[id]);
  P.ownedTrails=(Array.isArray(P.ownedTrails)?P.ownedTrails:[]).filter(id=>TRAILS[id]);
  // anything claimed this season is owned (this also repairs a profile whose lists were lost)
  for(const r of REWARDS)if(P.bp.claimed.includes(r.lvl)&&!P.ownedPass.includes(r.id))P.ownedPass.push(r.id);
  // owned Battle Pass ids (this season's and older seasons') also fill the skin, trail and emote lists
  for(const r of ALL_REWARDS)if(P.ownedPass.includes(r.id)){
   if(r.type==='skin'&&!P.ownedSkins.includes(r.skin))P.ownedSkins.push(r.skin);
   if(r.type==='trail'&&!P.ownedTrails.includes(r.id))P.ownedTrails.push(r.id);
   if(r.type==='emote'&&!(P.ownedEmotes||(P.ownedEmotes=[])).includes(r.id))P.ownedEmotes.push(r.id)}
  P.ownedPass=P.ownedPass.filter(id=>ALL_REWARDS.some(r=>r.id===id));
  // v38: equipped Battle Pass cosmetics (hat, backpack, glider, effects, finishes, nameplate) must be owned and sit in the right slot
  P.eq=(P.eq&&typeof P.eq==='object')?P.eq:{};
  P.ownedCos=(Array.isArray(P.ownedCos)?P.ownedCos:[]).filter(id=>SHOP_ITEMS[id]);   // v39: things bought in the Item Shop
  for(const k of Object.keys(P.eq)){const id=P.eq[k];const ok=FX_SLOT[id]===k&&(P.ownedPass.includes(id)||(SHOP_ITEMS[id]&&P.ownedCos.includes(id)));if(!ok)delete P.eq[k]}
  P.skin=(P.skin&&typeof P.skin==='object')?P.skin:{};
  for(const c of Object.keys(P.skin)){const s=SKINS[P.skin[c]];if(!s||s.char!==c||!P.ownedSkins.includes(s.id))delete P.skin[c]}
  if(P.trail&&/^(bp|sh):/.test(String(P.trail))&&!P.ownedTrails.includes(P.trail))P.trail='';
  // the season summary shows once per season
  P.s2seen=+P.s2seen||0;
 },
 bpInfo(){return levelOf(this.profile.bp.xp)},
 // rewards that are reached, can be claimed now, and have not been claimed
 claimable(){const L=this.bpInfo().lvl,C=this.profile.bp.claimed;return REWARDS.filter(r=>r.lvl<=L&&r.live&&!C.includes(r.lvl))},
 // Battle Pass XP, paid together with the Swag Tokens at the end of a match
 addXp(n,why){
  const P=this.profile;n=Math.max(0,Math.floor(n||0));if(!n)return;
  const before=levelOf(P.bp.xp).lvl;
  P.bp.xp=Math.min(xpTotal(BP_LEVELS),P.bp.xp+n);
  const after=levelOf(P.bp.xp).lvl;
  if(this.lastReward)this.lastReward.xp=n;else this.lastReward={total:0,why:'',xp:n};
  this.saveProfile();this.updatePassDot();
  if(after>before)setTimeout(()=>this.toast('Battle Pass level '+after+' reached'+(this.claimable().length?' · rewards ready':'')),3600);
 },
 claim(lvl){
  const P=this.profile,r=REWARDS.find(x=>x.lvl===lvl);
  if(!r||!r.live||P.bp.claimed.includes(lvl)||this.bpInfo().lvl<lvl)return false;
  P.bp.claimed.push(lvl);
  if(!P.ownedPass.includes(r.id))P.ownedPass.push(r.id);
  if(r.type==='skin'&&!P.ownedSkins.includes(r.skin))P.ownedSkins.push(r.skin);
  if(r.type==='trail'&&!P.ownedTrails.includes(r.id))P.ownedTrails.push(r.id);
  if(r.type==='emote'&&!P.ownedEmotes.includes(r.id))P.ownedEmotes.push(r.id);
  this.saveProfile();this.updatePassDot();return true;
 },
 claimAll(){let n=0;for(const r of this.claimable())if(this.claim(r.lvl))n++;if(n){this.sfx('chest');this.toast('Claimed '+n+' reward'+(n>1?'s':''))}this.passRender()},
 equipSkin(char,id){const P=this.profile;if(id&&(!SKINS[id]||SKINS[id].char!==char||!P.ownedSkins.includes(id)))return;if(id)P.skin[char]=id;else delete P.skin[char];this.saveProfile()},
 equipTrail(id){const P=this.profile;if(id&&!P.ownedTrails.includes(id))return;P.trail=id;this.saveProfile()},
 updatePassDot(){const b=document.querySelector('#navTabs button[data-go="pass"]');if(b)b.classList.toggle('dot',this.claimable().length>0)},

 // ---------- the Battle Pass screen
 rewardPic(r,big){
  if(r.type==='skin')return `<img class="bp-sk" src="${IMG[r.skin].front}" alt="">`;
  if(r.type==='trail')return pvSpan('trail:'+r.id,big?'big':'');
  if(r.type==='emote')return pvSpan('emote:'+r.id,big?'big':'');
  if(FX_SLOT[r.id])return pvSpan('cos:'+r.id,big?'big':'');
  return `<span class="bp-ico${big?' lg':''}">${r.icon}</span>`;
 },
 buildPass(){
  const p=$('pass');
  p.innerHTML=`<div class="pg bp"><div class="pg-head"><h2>Battle Pass</h2><div id="bpBack"></div></div>
  <div class="bp-hero">
   <div class="bp-deco"></div>
   <div class="bp-title"><small>${SEASON.short} &middot; Free</small><b>${SEASON.name}</b></div>
   <div class="bp-lvl"><small>Level</small><b id="bpLvl">0</b></div>
   <div class="bp-xp"><div class="bp-xpt"><span id="bpXpT"></span><span id="bpXpN"></span></div><div class="bp-bar"><i id="bpBar"></i></div><small id="bpXpS"></small></div>
   <button class="btn play sm" id="bpClaimAll">Claim all</button>
  </div>
  <div class="bp-body"><div class="bp-prev" id="bpPrev"></div>
   <div class="bp-trackw"><button class="bp-arr l" id="bpL" aria-label="Scroll left">&#9664;</button><div class="bp-track" id="bpTrack"></div><button class="bp-arr r" id="bpR" aria-label="Scroll right">&#9654;</button></div></div>
  <div class="tip">XP comes from eliminations, time survived, the top 10 and wins. Swag Tokens are separate and still buy things in the Shop.</div></div>`;
  $('bpBack').appendChild(this.back());
  $('bpClaimAll').onclick=()=>{this.sfx('ui');this.claimAll()};
  $('bpL').onclick=()=>{this.sfx('click');$('bpTrack').scrollBy({left:-520,behavior:'smooth'})};
  $('bpR').onclick=()=>{this.sfx('click');$('bpTrack').scrollBy({left:520,behavior:'smooth'})};
  $('bpTrack').addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();e.currentTarget.scrollLeft+=e.deltaY}},{passive:false});
 },
 enter_pass(){
  const I=this.bpInfo(),next=REWARDS.find(r=>r.lvl>I.lvl);
  this.bpSel=this.claimable()[0]?this.claimable()[0].lvl:(next?next.lvl:BP_LEVELS);
  this.passRender(true);
 },
 passRender(center){
  const P=this.profile,I=this.bpInfo(),C=P.bp.claimed;
  $('bpLvl').textContent=I.lvl;
  $('bpBar').style.width=Math.round(I.pct*100)+'%';
  $('bpXpT').textContent=I.max?'Max level':'Level '+(I.lvl+1);
  $('bpXpN').textContent=I.max?'':I.into+' / '+I.need+' XP';
  $('bpXpS').textContent=I.max?'You have finished the Battle Pass':(I.need-I.into)+' XP to level '+(I.lvl+1)+' · '+I.xp+' / '+xpTotal(BP_LEVELS)+' XP in total';
  const n=this.claimable().length;const ca=$('bpClaimAll');ca.classList.toggle('dis',!n);ca.textContent=n?'Claim all ('+n+')':'Nothing to claim';
  const tr=$('bpTrack'),keep=tr.scrollLeft;tr.innerHTML='';
  for(const r of REWARDS){
   const reached=r.lvl<=I.lvl,claimed=C.includes(r.lvl);
   const st=claimed?'claimed':!reached?'locked':r.live?'ready':'soon';
   const c=h(`<div class="bp-card ${st}${r.big?' big':''}${r.lvl===this.bpSel?' sel':''}" data-l="${r.lvl}"><div class="bp-n">${r.lvl}</div><div class="bp-pic">${this.rewardPic(r)}</div><div class="bp-nm">${r.name}</div><div class="bp-st">${claimed?'Claimed':!reached?'Locked':r.live?'Ready':'Coming soon'}</div></div>`);
   c.onclick=()=>{this.sfx('click');this.bpSel=r.lvl;this.passRender()};
   tr.appendChild(c)}
  if(center){const sel=tr.querySelector('.sel');if(sel)tr.scrollLeft=Math.max(0,sel.offsetLeft-tr.clientWidth/2+sel.offsetWidth/2)}else tr.scrollLeft=keep;
  this.passPreview();this.pvMount($('bpTrack'),104);
 },
 passPreview(){
  const P=this.profile,I=this.bpInfo(),r=REWARDS.find(x=>x.lvl===this.bpSel)||REWARDS[0];
  const reached=r.lvl<=I.lvl,claimed=P.bp.claimed.includes(r.lvl);
  const el=$('bpPrev');
  let act='';
  if(claimed&&r.type==='skin'){const on=P.skin[SKINS[r.skin].char]===r.skin;act=`<button class="btn sec sm" data-act="skin">${on?'Unequip':'Equip'}</button>`}
  else if(claimed&&r.type==='trail'){const on=P.trail===r.id;act=`<button class="btn sec sm" data-act="trail">${on?'Unequip':'Equip'}</button>`}
  else if(claimed&&FX_SLOT[r.id]){const on=(P.eq||{})[FX_SLOT[r.id]]===r.id;act=`<button class="btn sec sm" data-act="cos">${on?'Unequip':'Equip'}</button>`}
  else if(claimed&&r.type==='emote'){const on=P.equipEmote===r.id;act=`<button class="btn sec sm" data-act="emote">${on?'Unequip':'Equip'}</button>`}
  else if(claimed)act=`<div class="bp-note">Claimed</div>`;
  else if(!reached)act=`<div class="bp-note">Reach level ${r.lvl} · ${xpTotal(r.lvl)-I.xp} XP to go</div>`;
  else if(!r.live)act=`<div class="bp-note">Reached. It can be claimed once this reward is released.</div>`;
  else act=`<button class="btn play sm" data-act="claim">Claim</button>`;
  const who=r.type==='skin'?` for ${(CHARS.find(c=>c.id===SKINS[r.skin].char)||{name:'a hero'}).name}`:'';
  el.className='bp-prev'+(r.big?' big':'');
  el.innerHTML=`<div class="bp-stage">${this.rewardPic(r,true)}</div><div class="bp-info"><small>Level ${r.lvl} · ${TYPE_LABEL[r.type]}${who}</small><b>${r.name}</b><p>${r.desc}</p>${act}</div>`;
  const b=el.querySelector('[data-act]');
  if(b)b.onclick=()=>{
   const a=b.dataset.act;
   if(a==='claim'){if(this.claim(r.lvl)){this.sfx('chest');this.toast('Claimed '+r.name)}}
   else if(a==='skin'){const c=SKINS[r.skin].char;this.equipSkin(c,this.profile.skin[c]===r.skin?'':r.skin);this.sfx('ui');this.updateNav('pass')}
   else if(a==='trail'){this.equipTrail(this.profile.trail===r.id?'':r.id);this.sfx('ui')}
   else if(a==='cos'){const k=FX_SLOT[r.id];this.equipCos(k,(this.profile.eq||{})[k]===r.id?'':r.id);this.sfx('ui');this.updateNav('pass')}
   else if(a==='emote'){this.profile.equipEmote=this.profile.equipEmote===r.id?'':r.id;this.saveProfile();this.sfx('ui')}
   this.passRender()};
  this.pvMount(el);
 },

 // ---------- the locker: skins under the character picker, battle pass trails with the colour trails
 skinPicker(){
  const P=this.profile,ch=P.char,wrap=document.createElement('div');
  // Season 2 skins nobody owns are hidden (they can no longer be earned); owned ones stay
  const list=Object.values(SKINS).filter(s=>s.char===ch&&(!s.legacy||P.ownedSkins.includes(s.id)));
  if(!list.length)return wrap;
  wrap.appendChild(h(`<div class="k lk-sub">Skins</div>`));
  const box=h(`<div class="tiles"></div>`);
  box.appendChild(this.mkTile({rc:'#9aa6c8',pic:`<img src="${IMG[ch].front}" alt="">`,label:'Default',sel:!P.skin[ch],fn:()=>{this.equipSkin(ch,'');this.enter_locker()}}));
  for(const s of list){
   const owned=P.ownedSkins.includes(s.id);
   const how=s.price?'&#9670; '+s.price:'Lv '+s.lvl;
   const t=this.mkTile({rc:s.price?'#ffd23d':'#8cff6a',pic:`<img src="${IMG[s.id].front}" alt="">`,label:s.name+(owned?'':`<small class="tl">&#128274; ${how}</small>`),sel:P.skin[ch]===s.id,fn:()=>{
    if(!owned){
     if(s.price){this.shopFocus='skin:'+s.id;this.toast('Opening the Item Shop: '+s.name+' costs '+s.price+' tokens');this.sfx('empty');this.go('shop')}
     else{this.toast('Unlock it in the Battle Pass (level '+s.lvl+')');this.sfx('empty')}
     return}
    this.equipSkin(ch,s.id);this.enter_locker()}});
   if(!owned)t.classList.add('locked');
   box.appendChild(t)}
  wrap.appendChild(box);return wrap;
 },
 trailTiles(box){
  const P=this.profile;
  for(const t of Object.values(TRAILS)){
   const owned=P.ownedTrails.includes(t.id);if(t.legacy&&!owned)continue;
   const tile=this.mkTile({rc:'#8cff6a',pic:`<span class="bp-trl sm" style="--c1:${t.c1};--c2:${t.c2}"><i></i><i></i><i></i><i></i></span>`,label:t.name+(owned?'':' &#128274;'),sel:P.trail===t.id,fn:()=>{
    if(!owned){this.toast('Unlock it in the Battle Pass (level '+t.lvl+')');this.sfx('empty');return}
    this.equipTrail(t.id);this.enter_locker()}});
   if(!owned)tile.classList.add('locked');
   box.appendChild(tile)}
 },

 // ---------- first-join summary
 // v95: the first time in a season the intro film plays, then the summary
 maybeSeasonSummary(){if((this.profile.s2seen|0)<SEASON.id&&!this.cut)this.playIntro(true)},
 playIntro(gate){if(this.cut||this.playing)return;try{this.cut=new Cutscene(this,{gate,onEnd:()=>{if(gate)this.showSeasonSummary()}})}catch(e){console.error(e);this.cut=null;document.body.classList.remove('cutting');const c=$('cut');if(c)c.remove();if(gate)this.showSeasonSummary()}},
 showSeasonSummary(){
  if($('s2sum'))return;
  const P=this.profile;P.s2seen=SEASON.id;this.saveProfile();
  const rows=SLIDES.map(s=>`<li class="${s.live?'live':'soon'}"><span class="s2-ic">${s.icon}</span><div><b>${s.title}</b><small>${s.text}</small></div><i>${s.tag||'NEW'}</i></li>`).join('');
  const ov=h(`<div class="s2-ov" id="s2sum"><div class="s2-card" role="dialog" aria-label="Season summary">
   <div class="s2-top"><small>Welcome to</small><h2>${SEASON.short}: ${SEASON.name}</h2></div>
   <p class="s2-p">${SEASON.intro}</p>
   <div class="s2-shots"><img src="${IMG.doran_diver.front}" alt="Deep Diver Doran"><img src="${IMG.cal_pirate.front}" alt="Captain Cal"></div>
   <ul class="s2-list">${rows}</ul>
   <div class="s2-btns"><button class="btn sec sm" id="s2Go">See the Battle Pass</button><button class="btn play sm" id="s2Ok">Continue</button></div></div></div>`);
  $('ui').appendChild(ov);
  const close=go=>{ov.remove();this.sfx('ui');if(go)this.go('pass')};
  $('s2Ok').onclick=()=>close(false);$('s2Go').onclick=()=>close(true);
  ov.addEventListener('click',e=>{if(e.target===ov)close(false)});
 },

 // ---------- the lobby banner (v95): a painted, moving scene per slide. Swipe or use the dots; a click opens what the slide is about.
 initBanner(){
  const box=$('s2Banner');if(!box)return;
  const imgs={};for(const s of SLIDES)for(const c of s.ch||[])if(!imgs[c]){imgs[c]=new Image();imgs[c].src=IMG[c].front}
  box.innerHTML=`<canvas class="s2-cv"></canvas><div class="s2-in"><i></i><b></b><small></small></div><div class="s2-play" aria-hidden="true">&#9654;</div>`+
   `<div class="s2-dots">${SLIDES.map((s,i)=>`<button data-i="${i}" aria-label="${s.title}"></button>`).join('')}</div><div class="s2-prog"><i></i></div>`;
  const cv=box.querySelector('canvas'),x=cv.getContext('2d'),q=k=>box.querySelector(k);let cur=0,hover=false,t0=performance.now(),st=0,down=null,moved=false;const MS=6500;
  const show=i=>{cur=(i+SLIDES.length)%SLIDES.length;t0=performance.now();st=performance.now();const s=SLIDES[cur];
   q('.s2-in i').textContent=s.tag;q('.s2-in b').textContent=s.title;q('.s2-in small').textContent=s.text;const e=q('.s2-in');e.classList.remove('go');void e.offsetWidth;e.classList.add('go');q('.s2-play').style.display=s.go==='@cut'?'':'none';
   box.querySelectorAll('.s2-dots button').forEach((e,k)=>e.classList.toggle('on',k===cur))};
  const open=()=>{const s=SLIDES[cur];this.sfx('ui');if(s.go==='@cut')this.playIntro(false);else if(s.go==='pass')this.go('pass');else this.showSeasonSummary(true)};
  box.querySelectorAll('.s2-dots button').forEach(b=>b.onclick=e=>{e.stopPropagation();this.sfx('click');show(+b.dataset.i)});
  box.onpointerdown=e=>{down=e.clientX;moved=false};box.onpointerup=e=>{if(down===null)return;const d=e.clientX-down;down=null;if(Math.abs(d)>34){moved=true;show(cur+(d<0?1:-1))}};
  box.onclick=()=>{if(moved){moved=false;return}open()};
  box.onmouseenter=()=>{hover=true};box.onmouseleave=()=>{hover=false;down=null;t0=performance.now()};
  const bar=q('.s2-prog i');let last=0;
  const tick=now=>{requestAnimationFrame(tick);if(this.screen!=='title'||this.playing||this.cut||now-last<33)return;last=now;
   if(hover)t0=now;const k=(now-t0)/MS;bar.style.width=Math.min(100,Math.max(0,k*100))+'%';if(k>=1)show(cur+1);
   const w=box.clientWidth,h=box.clientHeight;if(!w)return;const d=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
   x.setTransform(d,0,0,d,0,0);bannerArt(x,w,h,now/1000,SLIDES[cur],imgs,Math.max(0,Math.min(1,(now-st)/550)))};
  requestAnimationFrame(tick);show(0);this.bannerShow=show;
 }
};
// one slide of the banner, drawn on its canvas
function bannerArt(x,w,h,t,s,imgs,k){
 const e=1-Math.pow(1-k,3),A={wave:['#123a6a','#2a8ac0','#ffb070'],pass:['#2a1a6a','#1a6fc0','#7fe0ff'],flood:['#0e2c4a','#3a7a96','#a8d8d8'],fire:['#1a0008','#a01810','#ff8a2a'],kraken:['#02060e','#0a2440','#1a4a5a']}[s.art];
 const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,A[0]);g.addColorStop(.75,A[1]);g.addColorStop(1,A[2]);x.fillStyle=g;x.fillRect(0,0,w,h);
 const wave=(y,a,l,sp,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(0,h);for(let i=0;i<=w+6;i+=6)x.lineTo(i,y+Math.sin(i/l+t*sp)*a+Math.sin(i/l*2.3-t*sp*1.4)*a*.35);x.lineTo(w,h);x.fill()};
 const X=w*.78;
 if(s.art==='wave'){x.fillStyle='rgba(255,226,150,.9)';x.beginPath();x.arc(w*.52,h*.62,h*.2,0,7);x.fill();const c=w*(1.05-.02*Math.sin(t));x.fillStyle='#0d5a92';x.beginPath();x.moveTo(w,h);x.lineTo(w*.5,h);x.bezierCurveTo(w*.72,h*.95,w*.74,h*.25,c-w*.13,h*.05);x.bezierCurveTo(w*.86,-h*.1,w,-h*.02,w,h*.05);x.fill();x.strokeStyle='rgba(180,240,255,.5)';x.lineWidth=2;for(let i=0;i<6;i++){x.beginPath();const o=((t*.35+i/6)%1);x.moveTo(w*(.56+i*.075),h);x.bezierCurveTo(w*(.74+i*.04),h*.9,w*(.79+i*.03),h*(.5-o*.1),w*(.93+i*.02),h*(.14+i*.03));x.stroke()}
  x.fillStyle='#fff';for(let i=0;i<20;i++){const o=(t*.6+i*.17)%1;x.globalAlpha=1-o;x.beginPath();x.arc(w*.88-o*w*.2+(i%5)*8,h*.05+o*h*.7+(i%4)*5,2+(i%4),0,7);x.fill()}x.globalAlpha=1}
 if(s.art==='flood'){for(let i=0;i<5;i++){const bx=w*(.5+i*.11),bh=h*(.42+((i*37)%5)*.08);x.fillStyle=['#ff8a7a','#ffd36a','#7fd6c8','#8ab8ff','#f7a8d8'][i];x.fillRect(bx,h*.86-bh,w*.085,bh);x.fillStyle='#bfe8ff';for(let r=0;r<3;r++)for(let c=0;c<2;c++)x.fillRect(bx+w*(.014+c*.034),h*.86-bh+7+r*14,w*.02,7)}}
 if(s.art==='fire'){for(let i=0;i<26;i++){const o=(t*.45+i*.137)%1;x.globalAlpha=(1-o)*.9;x.fillStyle=i%3?'#ff8a2a':'#ffd23d';const q=(1-o)*h*.12+2;x.beginPath();x.arc(w*(.4+((i*.271)%1)*.6)+Math.sin(t*2+i)*8,h*(1-o*1.05),q,0,7);x.fill()}x.globalAlpha=1;if((t%3.1)<.12){x.fillStyle='rgba(255,220,220,.35)';x.fillRect(0,0,w,h)}}
 if(s.art==='kraken'){const b=(t%4.6)>4.4?.08:1,r=h*.36*e;x.save();x.translate(X,h*.5);const gl=x.createRadialGradient(0,0,r*.3,0,0,r*2.2);gl.addColorStop(0,'rgba(255,170,40,.5)');gl.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=gl;x.fillRect(-r*3,-r*3,r*6,r*6);x.scale(1,b);x.fillStyle='#ffb01e';x.beginPath();x.ellipse(0,0,r*1.15,r*.85,0,0,7);x.fill();x.fillStyle='#d8480a';x.lineWidth=3;x.strokeStyle='#5a1400';x.stroke();x.fillStyle='#08030c';x.beginPath();x.ellipse(Math.sin(t*.9)*r*.4,0,r*.17,r*.72,0,0,7);x.fill();x.restore();
  x.fillStyle='#4a1a6a';for(const q of[-1,1])for(let i=0;i<15;i++){const v=i/14;x.beginPath();x.arc(X+q*(h*.95-v*h*.35+Math.sin(t*1.7+v*4)*9*v),h*(1.05-v*.95),h*.11*(1-v*.8),0,7);x.fill()}}
 if(s.art==='pass'){for(let i=0;i<14;i++){const o=(t*.12+i*.173)%1;x.globalAlpha=.5*(1-Math.abs(o-.5)*2);x.strokeStyle='#d8f6ff';x.lineWidth=1.5;x.beginPath();x.arc(w*(.4+((i*.31)%1)*.6),h*(1.1-o*1.2),3+(i%4)*2.5,0,7);x.stroke()}x.globalAlpha=1}
 if(s.art==='wave'||s.art==='flood'){x.strokeStyle='rgba(220,240,255,.28)';x.lineWidth=1;for(let i=0;i<36;i++){const o=(t*1.8+i*.137)%1,rx=((i*.618)%1)*w*1.1;x.beginPath();x.moveTo(rx-o*18,o*h*1.2-14);x.lineTo(rx-o*18-3,o*h*1.2);x.stroke()}}
 const cs=(s.ch||[]);cs.forEach((c,i)=>{const im=imgs[c];if(!im.complete||!im.naturalWidth)return;const sz=h*(cs.length>1?.95:1.1),cx=X+(i-(cs.length-1)/2)*sz*.72,b=Math.sin(t*3+i*1.6),sy=1+.035*b;x.save();x.translate(cx+(1-e)*w*.4,h*1.0+(s.art==='fire'?0:Math.sin(t*1.8+i)*3));x.rotate(Math.sin(t*1.5+i)*.04);x.scale((i%2?-1:1)*(2-sy),sy);x.imageSmoothingEnabled=false;x.drawImage(im,-sz/2,-sz*.97,sz,sz);x.restore()});
 if(s.art==='wave'||s.art==='flood'||s.art==='pass'){const y=s.art==='flood'?h*(.8-.12*Math.sin(t*.35)):h*.88;wave(y,4,34,1.6,'rgba(20,90,160,.7)');wave(y+7,4,26,-2,'rgba(70,190,230,.75)');wave(y+13,3,20,2.4,'rgba(225,250,255,.85)')}
 const sh=x.createLinearGradient(0,0,w*.72,0);sh.addColorStop(0,'rgba(2,10,30,.88)');sh.addColorStop(.6,'rgba(2,10,30,.55)');sh.addColorStop(1,'rgba(2,10,30,0)');x.fillStyle=sh;x.fillRect(0,0,w,h)}
