// v119: the wishlist. Star something in the shop and the inbox tells you when it is 25% off today, or when you have the tokens for it.
import {EMOTE_BY,CHAR_PRICES} from './emote.js';
import {CHARS} from './data.js';
import {SHOP_ITEMS} from './cosmetics.js';
import {SKINS,TRAILS} from './season2.js';
const STAR='<svg viewBox="0 0 24 24"><path d="M12 2.600l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.500l-5.900 3.100 1.200-6.500L2.500 9.500l6.600-.900z"/></svg>',DAY=()=>Math.floor(Date.now()/864e5);
{const s=document.createElement('style');s.textContent=`body.mobile .in-feed{left:auto!important;right:max(20px,env(safe-area-inset-right));top:max(74px,18vh)!important;bottom:auto!important;text-align:right}#navTabs [data-go=quests] .pdot{font-style:normal}.sh-card{position:relative}.sh-wish{position:absolute;right:6px;top:6px;z-index:2;width:44px;height:44px;border:0;border-radius:12px;background:rgba(6,14,48,.66);padding:10px;cursor:pointer}.sh-wish svg{width:24px;height:24px;display:block;fill:none;stroke:#dbe6ff;stroke-width:2;stroke-linejoin:round}.sh-wish.on svg{fill:#ffd84a;stroke:#ffd84a}`;document.head.appendChild(s)}
export const wishMethods={
 wished(k){return(this.profile.wish||[]).includes(k)},
 wishBtn(k){const on=this.wished(k);return`<button class="sh-wish${on?' on':''}" data-wish="${k}" aria-pressed="${on}" aria-label="Wishlist" title="Wishlist">${STAR}</button>`},
 wishPaint(b){const on=this.wished(b.dataset.wish);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)},
 wishToggle(k){const P=this.profile,W=P.wish=P.wish||[],i=W.indexOf(k);if(i>=0){W.splice(i,1);if(P.wishA)delete P.wishA[k];this.sfx('ui');this.toast('Off your wishlist')}else{W.push(k);{const i=k.indexOf(':');if((P.tokens||0)>=this.priceOf(k.slice(0,i),k.slice(i+1)).now)(P.wishA=P.wishA||{})[k]={c:1}}this.sfx('chest');this.toast('On your wishlist. Your inbox tells you when it is on sale.')}this.saveProfile();if(i<0)this.wishCheck()},
 wishName(k){const i=k.indexOf(':'),t=k.slice(0,i),id=k.slice(i+1),q=t==='char'?CHARS.find(c=>c.id===id):t==='emote'?EMOTE_BY[id]:t==='skin'?SKINS[id]:t==='trail'?TRAILS[id]:SHOP_ITEMS[id];return q?q.name:''},
 wishOwned(k){const i=k.indexOf(':'),t=k.slice(0,i),id=k.slice(i+1),P=this.profile;return t==='char'?!CHAR_PRICES[id]||P.ownedChars.includes(id):t==='emote'?P.ownedEmotes.includes(id):t==='skin'?P.ownedSkins.includes(id):t==='trail'?P.ownedTrails.includes(id):this.cosOwned(id)},
 // when the game starts, when tokens come in and when something new is starred
 wishCheck(){
  const P=this.profile,W=P.wish||[];if(!W.length||!this.inboxAdd)return;const keep=W.filter(k=>!this.wishOwned(k)&&this.wishName(k));let ch=keep.length!==W.length;P.wish=keep;const A=P.wishA=P.wishA||{},T=P.tokens||0;
  for(const k of keep){const i=k.indexOf(':'),pr=this.priceOf(k.slice(0,i),k.slice(i+1)),nm=this.wishName(k),a=A[k]=A[k]||{};if(!pr.now)continue;
   if(pr.now<pr.was&&a.s!==DAY()){a.s=DAY();ch=true;this.inboxAdd({k:'shop',id:'ws'+k+a.s,key:k,txt:nm+' is 25% off today',sub:pr.now+' instead of '+pr.was+' tokens'})}
   if(T>=pr.now&&!a.c){a.c=1;ch=true;this.inboxAdd({k:'shop',id:'wc'+k+Date.now(),key:k,txt:'You can afford '+nm+' now',sub:pr.now+' tokens'})}else if(T<pr.now&&a.c){a.c=0;ch=true}}
  if(ch)this.saveProfile()}
};
