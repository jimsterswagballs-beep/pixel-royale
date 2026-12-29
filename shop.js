// Item Shop (characters, emotes, skins), Swag Token balance, and the locker's emote picker.
import {CHARS,RARITY,keyLabel} from './data.js';
import {IMG} from './shared.js';
import {charArt,ICON} from './icons.js';
import {EMOTE_LIST,EMOTE_BY,CHAR_PRICES,TOKENS} from './emote.js';
import {SHOP_ITEMS} from './cosmetics.js';
import {TRAILS,SKINS} from './season2.js';
import {pvSpan} from './previews.js';
import {CSS5} from './shop5.js';
import {Inspect} from './inspect.js';
{const s=document.createElement('style');s.textContent=CSS5+`.sh-find{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}.sh-find input{flex:1 1 200px;min-width:0;font-size:16px;padding:10px 14px;border-radius:8px;border:1px solid rgba(160,210,255,.4);background:rgba(6,12,50,.7);color:#fff}.sh-find select{font-size:16px;padding:10px;border-radius:8px;border:1px solid rgba(160,210,255,.4);background:#101c4c;color:#fff}.sh-card{cursor:pointer}.sh-card s{opacity:.65;margin-left:4px;font-size:.8em}.sh-off{position:absolute;right:10px;top:10px;z-index:3;background:#2fbf5a;color:#fff;border-radius:7px;padding:3px 9px;font:800 13px var(--ui,system-ui)}.sh-day{color:#cfe0ff;font:600 13px var(--ui,system-ui);margin-left:10px}`;document.head.appendChild(s)}

const $=id=>document.getElementById(id);
const h=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild};
// shop sections, in order: [title, filter chip, kind]. kind 'char', 'emote', 'trail' or a cosmetic slot key (see cosmetics.js)
const SECTIONS=[['Characters','Characters','char'],['Skins','Skins','skin'],['Victory Scenes','Victory','vc'],['Emotes','Emotes','emote'],['Gliders','Gliders','gl'],['Nameplates','Nameplates','fr'],['Hats','Hats','ht'],['Backpacks','Backpacks','pk'],['Sprint Trails','Trails','trail'],['Landing Effects','Landing','ld'],['Elimination Effects','Eliminations','el'],['Weapon Finishes','Weapons','wa']];
const VICTORY_POSES=[['Flip-Flop','&#128378;'],['Victory Hop','&#127942;'],['Spin Cycle','&#127744;']];

// the daily shop: six things a day at 25% off, the same six for everybody (the date picks them, in UTC)
const DAY=()=>Math.floor(Date.now()/864e5);
let daily=null;
function dailyKeys(){const d=DAY();if(daily&&daily.d===d)return daily.k;const by=g=>g.map(k=>{let h=2166136261;for(const c of k+'|'+d)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return[(h^h>>>15)>>>0,k]}).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
 const items=Object.entries(SHOP_ITEMS).filter(([,q])=>q.price),cos=f=>items.filter(([,q])=>f(q.slot)).map(([k])=>'cos:'+k);
 const L=[by(Object.values(SKINS).filter(s=>s.price).map(s=>'skin:'+s.id))[0],by(EMOTE_LIST.filter(e=>!e.bp&&e.price).map(e=>'emote:'+e.id))[0],by(cos(s=>s==='gl'||s==='vc'))[0],by(cos(s=>s==='ht'||s==='pk'))[0],by(cos(s=>s==='wa'||s==='fr'))[0],by([...cos(s=>s==='ld'||s==='el'),...Object.values(TRAILS).filter(t=>t.price).map(t=>'trail:'+t.id)])[0]];
 daily={d,k:L.filter(Boolean)};return daily.k}
export const shopMethods={
 priceOf(kind,id){const was=(kind==='char'?CHAR_PRICES[id]:kind==='emote'?(EMOTE_BY[id]||{}).price:kind==='skin'?(SKINS[id]||{}).price:kind==='trail'?(TRAILS[id]||{}).price:(SHOP_ITEMS[id]||{}).price)||0;return{was,now:was&&dailyKeys().includes(kind+':'+id)?Math.round(was*.75/10)*10:was}},
 inspect(key,list){if(this.cut||this.playing)return;if(key.startsWith('cos:vc_')){this.watchVic(key.slice(4));return}this.sfx('ui');this.audio.init();this.audio.resume();try{this.cut=new Inspect(this,key,(list||[key]).filter(k=>!k.startsWith('cos:vc_')))}catch(e){console.error(e);this.cut=null;const d=document.getElementById('insp');if(d)d.classList.remove('on');for(const q of['ui','nav']){const n=document.getElementById(q);if(n)n.style.visibility=''}}},
 owns(kind,id){const P=this.profile;
  if(kind==='char')return !CHAR_PRICES[id]||P.ownedChars.includes(id);
  return P.ownedEmotes.includes(id)},
 addTokens(n,why){
  const P=this.profile;P.tokens=(P.tokens||0)+n;if(n>0)this.achAdd('tokensEarned',n);this.lastReward={total:n,why:why||''};this.saveProfile();this.updateNav(this.screen);
  setTimeout(()=>this.toast('+'+n+' Swag Tokens'+(why?' · '+why:'')),1400);if(n>0)this.wishCheck()},
 buy(kind,id){
  if(kind==='cos')return this.buyCos(id);if(kind==='trail')return this.buyTrail(id);if(kind==='skin')return this.buySkin(id);
  const price=this.priceOf(kind,id).now;const P=this.profile;
  if(!price||this.owns(kind,id))return;
  if((P.tokens||0)<price){this.toast('Not enough Swag Tokens ('+(price-(P.tokens||0))+' short)');this.sfx('empty');return}
  P.tokens-=price;this.achSpend(price);(kind==='char'?P.ownedChars:P.ownedEmotes).push(id);
  this.saveProfile();this.sfx('ui');this.toast('Unlocked!');this.enter_shop();this.updateNav(this.screen)},
 buildShop(){
  const p=$('shop');
  p.innerHTML=`<div class="pg"><div class="pg-head"><h2>Item Shop</h2><div id="shBack"></div></div>
  <div class="sh-feat" id="shFeat"></div>
  <div class="sh-top"><div class="sh-bal"><span class="sh-coin">&#9670;</span><div><small>Swag Tokens</small><b id="shBal">0</b></div></div>
   <p class="sh-how">Earn tokens from eliminations, surviving longer, placing in the top 10 and winning. Heroes come with their own abilities; everything else changes looks only.</p></div>
  <div class="sh-find"><input type="search" id="shQ" placeholder="Search the shop" aria-label="Search the shop" maxlength="30"><select id="shOwn" aria-label="Show"><option value="all">Everything</option><option value="new">New</option><option value="not">Not owned</option><option value="own">Owned</option><option value="can">I can afford</option><option value="wish">Wishlist</option></select><select id="shSort" aria-label="Sort"><option value="">Newest first</option><option value="lo">Cheapest first</option><option value="hi">Priciest first</option></select></div><div class="sh-chips" id="shChips"></div><div id="shSecs"></div>
  <div class="tip">Emotes are played with ${keyLabel(this.input.binds.emote)} (change it in Settings). Equip what you buy in the Locker.</div></div>`;
  $('shBack').appendChild(this.back());
  const chips=$('shChips');this.shopFilter=this.shopFilter||'All';
  for(const c of ['All',...SECTIONS.map(x=>x[1])]){const b=h(`<button class="chip">${c}</button>`);b.onclick=()=>{this.shopFilter=c;this.sfx('ui');this.enter_shop()};chips.appendChild(b)}
  let qt;$('shQ').oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>this.enter_shop(),180)};$('shOwn').onchange=$('shSort').onchange=()=>this.enter_shop();
  p.addEventListener('click',e=>{const s=e.target.closest('[data-wish]');if(s){this.wishToggle(s.dataset.wish);for(const b of document.querySelectorAll('#shop [data-wish="'+s.dataset.wish+'"]'))this.wishPaint(b);if($('shOwn').value==='wish')this.enter_shop();return}const w=e.target.closest('[data-watch]');if(w){this.watchVic(w.dataset.watch);return}const b=e.target.closest('[data-buy]');if(!b){const c=e.target.closest('[data-item]');if(c)this.inspect(c.dataset.item,[...new Set([...document.querySelectorAll('#shSecs [data-item]')].map(q=>q.dataset.item))]);return}const i=b.dataset.buy.indexOf(':');this.buy(b.dataset.buy.slice(0,i),b.dataset.buy.slice(i+1))});
 },
 // one shop card: a preview, the name and what it is, then a price button or "Owned"
 shopCard(o){const kk=o.key.indexOf(':'),pr=this.priceOf(o.key.slice(0,kk),o.key.slice(kk+1)),off=!o.owned&&pr.now<pr.was;if(pr.now)o.price=pr.now;
  return `<div class="sh-card${o.owned?' owned':''}" data-item="${o.key}">${o.isNew&&!o.owned?'<span class="sh-new">New</span>':''}${off?'<span class="sh-off">25% off</span>':''}${o.owned?'':this.wishBtn(o.key)}<div class="sh-pic ${o.picCls||''}">${o.pic}</div>
   <div class="sh-info"><b>${o.name}</b><small>${o.desc||''}</small></div>
   ${o.watch?`<button class="btn sm sh-watch" data-watch="${o.watch}">&#9654; Watch</button>`:`<button class="btn sec sm sh-watch">${o.hear?'See and hear it':'See it on you'}</button>`}${o.owned?`<div class="sh-own">&#10003; ${o.price===0?'Free':'Owned'}</div>`:`<button class="btn play sm${o.price>(this.profile.tokens||0)?' poor':''}" data-buy="${o.key}">&#9670; ${o.price}${off?`<s>${pr.was}</s>`:''}${o.price>(this.profile.tokens||0)?`<small>${o.price-(this.profile.tokens||0)} short</small>`:''}</button>`}</div>`},
 // the big banner: the newest hero until you own him, then the priciest thing you do not have yet
 featured(){const el=$('shFeat'),P=this.profile,c=CHARS.find(x=>x.id==='mason');if(!el)return;const own=this.owns('char',c.id),short=CHAR_PRICES[c.id]-(P.tokens||0);
  el.innerHTML=`<div class="sf-art" style="background-image:url('${charArt(c.id)}')"></div><img src="${IMG[c.id].front}" alt=""><div class="sf-tx"><span class="sf-tag">New hero</span><b>${c.name}</b><p>${c.role} · ${c.hp} HP</p><ul>${c.ab.map(a=>`<li><img src="${ICON[a.ic]}" alt="">${a.n}</li>`).join('')}</ul></div><div class="sf-buy">${own?'<div class="sh-own">&#10003; Owned</div><button class="btn sec sm" data-eq="1">Play as Mason</button>':`<button class="btn play" data-buy="char:${c.id}">&#9670; ${CHAR_PRICES[c.id]}</button>${short>0?`<small>${short} more tokens needed</small>`:'<small>You have enough!</small>'}`}</div>`;
  const q=el.querySelector('[data-eq]');if(q)q.onclick=()=>{this.profile.char=c.id;this.saveProfile();this.sfx('ui');this.toast('Mason is ready to eat');this.go('title')}},
 enter_shop(){
  const P=this.profile;$('shBal').textContent=P.tokens||0;this.featured();$('shFeat').style.display=this.shopFilter==='All'||this.shopFilter==='Characters'?'':'none';
  for(const b of $('shChips').children)b.classList.toggle('sel',b.textContent===this.shopFilter);
  const html=[],q=$('shQ').value.trim().toLowerCase(),fo=$('shOwn').value,so=$('shSort').value,all=new Map(),dk=dailyKeys();$('shFeat').style.display=q||fo!=='all'||so||!(this.shopFilter==='All'||this.shopFilter==='Characters')?'none':'';
  for(const[title,chip,kind]of SECTIONS){
   let cards=[];
   if(kind==='char')cards=Object.keys(CHAR_PRICES).map(id=>{const c=CHARS.find(x=>x.id===id),owned=this.owns('char',id);
    return this.shopCard({key:'char:'+id,owned,price:CHAR_PRICES[id],name:c.name,desc:c.role,picCls:'char',pic:`<div class="cart" style="background-image:url('${charArt(id)}')"></div><img src="${IMG[id].front}" alt="">`})});
   else if(kind==='skin')cards=Object.values(SKINS).filter(s=>s.price).map(s=>{const c=CHARS.find(x=>x.id===s.char);return this.shopCard({key:'skin:'+s.id,owned:P.ownedSkins.includes(s.id),isNew:s.isNew,price:s.price,name:s.name,desc:(s.desc||'')+' A skin for '+(c?c.name:'a hero')+'. Looks only.',picCls:'char',pic:`<img src="${IMG[s.id].front}" alt="">`})});
   else if(kind==='emote')cards=EMOTE_LIST.filter(d=>!d.bp).map(d=>this.shopCard({key:'emote:'+d.id,owned:this.owns('emote',d.id),isNew:d.big,price:d.price,hear:!!(d.audio||d.sfx),name:d.name,desc:d.desc,picCls:'emo-pic',pic:pvSpan('emote:'+d.id)}));
   else if(kind==='trail')cards=Object.values(TRAILS).filter(t=>t.price).map(t=>this.shopCard({key:'trail:'+t.id,owned:P.ownedTrails.includes(t.id),isNew:t.isNew,price:t.price,name:t.name,desc:t.desc,pic:pvSpan('trail:'+t.id)}));
   else cards=Object.entries(SHOP_ITEMS).filter(([,d])=>d.slot===kind).map(([id,d])=>this.shopCard({key:'cos:'+id,watch:kind==='vc'&&d.price?id:'',owned:this.cosOwned(id),isNew:d.isNew,price:d.price,name:d.name,desc:d.desc,pic:pvSpan('cos:'+id)}));
   const val=c=>{const k=c.match(/data-item="([^"]+)"/)[1],i=k.indexOf(':');return this.priceOf(k.slice(0,i),k.slice(i+1)).now};for(const c of cards)all.set(c.match(/data-item="([^"]+)"/)[1],c);if(this.shopFilter!=='All'&&this.shopFilter!==chip)continue;
   const isOwn=c=>c.includes('class="sh-card owned"'),own=cards.filter(isOwn).length;const nw=c=>c.includes('class="sh-new"');cards=[...cards.filter(c=>!isOwn(c)&&nw(c)),...cards.filter(c=>!isOwn(c)&&!nw(c)),...cards.filter(isOwn)];   // what you do not have yet comes first
   const tot=cards.length;cards=cards.filter(c=>{const o=isOwn(c);if(fo==='new'&&!c.includes('class="sh-new"')||fo==='not'&&o||fo==='own'&&!o||fo==='can'&&(o||val(c)>(P.tokens||0))||fo==='wish'&&!this.wished(c.match(/data-item="([^"]+)"/)[1]))return false;return !q||c.replace(/<[^>]*>/g,' ').toLowerCase().includes(q)||chip.toLowerCase().includes(q)});if(!cards.length)continue;if(so)cards.sort((a,b)=>(val(a)-val(b))*(so==='lo'?1:-1));
   html.push(`<div class="sh-sec"><div class="k">${title}<span class="cnt">${own}/${tot} owned</span></div><div class="sh-grid">${cards.join('')}</div></div>`)}
  if(this.shopFilter==='All'&&!q&&fo==='all'&&!so){const left=864e5-Date.now()%864e5;html.unshift(`<div class="sh-sec"><div class="k">Today only<span class="sh-day">25% off. New picks in ${Math.floor(left/36e5)} h ${Math.floor(left/6e4)%60} min</span></div><div class="sh-grid">${dk.map(k=>all.get(k)||'').join('')}</div></div>`)}
  $('shSecs').innerHTML=html.join('')||(fo==='wish'?'<div class="sh-empty">Your wishlist is empty. Tap the star on anything in the shop, and your inbox tells you when it is on sale or when you can afford it.</div>':'<div class="sh-empty">Nothing matches. Try another word or filter.</div>');
  this.pvMount($('shSecs'),150);
  if(this.shopFocus){const f=this.shopFocus;this.shopFocus=null;const el=$('shSecs').querySelector(`[data-item="${f}"]`);if(el){el.classList.add('focus');setTimeout(()=>el.scrollIntoView({block:'center',behavior:'smooth'}),60)}}
 },
 // locker > Emote: the equipped emote (played with the emote key) plus the free victory-screen poses
 emotePicker(){
  const P=this.profile,wrap=document.createElement('div');
  wrap.appendChild(h(`<div class="k lk-sub">Emote · press ${keyLabel(this.input.binds.emote)} to play, press again to cancel</div>`));
  wrap.replaceChildren(this.wheelPicker());const W=this.wheel();
  const box=h(`<div class="tiles"></div>`);
  const rc=i=>RARITY[Math.min(5,i+1)].c;
  EMOTE_LIST.filter(d=>!d.legacy||this.owns('emote',d.id)).forEach((d,i)=>{
   const owned=this.owns('emote',d.id);
   box.appendChild(this.mkTile({rc:rc(i),pic:pvSpan('emote:'+d.id),label:d.name+(owned?'':`<small class="tl">&#128274; ${d.bp?'Lv '+d.lvl:'&#9670; '+d.price}</small>`),sel:W.includes(d.id),fn:()=>{
    if(!owned){if(d.bp){this.toast('Unlock it in the Battle Pass (level '+d.lvl+')');this.sfx('empty')}else{this.shopFocus='emote:'+d.id;this.go('shop')}return}
    this.wheelSet(this.ewI||0,d.id);this.sfx('ui');this.enter_locker()}}));
  });
  wrap.appendChild(box);
  wrap.appendChild(h(`<div class="k lk-sub" style="margin-top:22px">Victory pose · shown on the win screen</div>`));
  const pose=h(`<div class="tiles small"></div>`);
  VICTORY_POSES.forEach(([name,ic],i)=>pose.appendChild(this.mkTile({rc:rc(i+2),pic:`<span class="emo">${ic}</span>`,label:name,sel:P.emote===i,fn:()=>{P.emote=i;this.saveProfile();this.enter_locker()}})));
  wrap.appendChild(pose);
  return wrap;
 }
};
