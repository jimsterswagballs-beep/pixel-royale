// v119: the emote wheel. Tap the emote key for your first emote, hold it for all six. On a phone the Emote button opens the wheel and you tap one.
import {EMOTE_BY,EMOTE_LIST} from './emote.js';
import {pvSpan} from './previews.js';
import {keyLabel} from './data.js';
let OWN=null;   // whose wheel it is: the match's, or the starter island's
const HOLD=.22,N=6,TAU=Math.PI*2;
{const s=document.createElement('style');s.textContent=`#ewh{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;font-family:var(--ui,system-ui);color:#fff;touch-action:none}#ewh.on{display:flex}#ewh .w{position:relative;width:min(430px,84vh);height:min(430px,84vh);animation:ewi .14s ease-out}@keyframes ewi{from{transform:scale(.86);opacity:0}}#ewh svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}#ewh path{fill:rgba(8,16,52,.82);stroke:rgba(150,190,255,.25);stroke-width:1.500;cursor:pointer}#ewh path.sel{fill:#ffd021}#ewh path.no{opacity:.6}
#ewh .s{position:absolute;width:27%;margin:-15% 0 0 -13.500%;text-align:center;pointer-events:none;font:700 13px/1.15 var(--ui,system-ui)}#ewh .s .pv,#ewh .s canvas{width:62px!important;height:62px!important;max-width:100%;margin:0 auto;display:block}#ewh .s.sel{color:#14204c}#ewh .m{position:absolute;left:50%;top:50%;width:30%;transform:translate(-50%,-50%);text-align:center;font:700 13px/1.25 var(--ui,system-ui);pointer-events:none;aspect-ratio:1;border-radius:50%;background:rgba(8,16,52,.82);display:flex;align-items:center;justify-content:center;padding:6px;box-sizing:border-box}@media(max-height:460px){#ewh .s .pv,#ewh .s canvas{width:46px!important;height:46px!important}#ewh .s{font-size:12px}}
.ewk{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin:0 0 16px;max-width:760px}.ewk button{position:relative;min-height:92px;border:2px solid transparent;border-radius:12px;background:rgba(120,180,255,.12);color:#fff;font:700 13px/1.15 var(--ui,system-ui);cursor:pointer;padding:6px 4px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;min-width:0}.ewk button.sel{border-color:#ffd84a;background:rgba(255,216,74,.18)}.ewk button i{position:absolute;left:8px;top:6px;font:800 13px var(--ui,system-ui);color:#9fb8f0}.ewk .pv,.ewk canvas{width:54px!important;height:54px!important}@media(max-width:620px){.ewk{grid-template-columns:repeat(3,minmax(0,1fr))}}`;document.head.appendChild(s)}
// app side: which six
export const wheelApp={
 wheel(){const P=this.profile,own=id=>id&&EMOTE_BY[id]&&!EMOTE_BY[id].secret&&this.owns('emote',id);let w=(Array.isArray(P.emoWheel)?P.emoWheel:[]).slice(0,N).map(id=>own(id)?id:'');while(w.length<N)w.push('');
  if(!P.emoWheel){let k=0;for(const d of EMOTE_LIST)if(k<N&&own(d.id)&&d.id!==P.equipEmote&&!w.includes(d.id)){while(k<N&&w[k])k++;if(k<N)w[k]=d.id}}
  const q=own(P.equipEmote)?P.equipEmote:'';if(q&&w[0]!==q){const i=w.indexOf(q);if(i>0)w[i]=w[0];else if(w[0]&&w.includes(''))w[w.indexOf('')]=w[0];w[0]=q}P.emoWheel=w;if(!q&&w[0])P.equipEmote=w[0];return w},
 wheelSet(i,id){const w=this.wheel(),j=w.indexOf(id);if(j===i)id='';else if(j>=0)w[j]=w[i];w[i]=id;const P=this.profile;P.emoWheel=w;P.equipEmote=w[0];if(!w[0]&&id){w[0]=id;w[i]='';P.equipEmote=id}this.saveProfile()},
 // the six places at the top of Locker > Emotes: pick a place, then pick an emote
 wheelPicker(){const w=this.wheel(),d=document.createElement('div'),k=document.createElement('div');k.className='k lk-sub';k.textContent=this.mobile?'Emote wheel · pick a place, then an emote':`Emote wheel · tap ${keyLabel(this.input.binds.emote)} for number 1, hold it for all six`;d.appendChild(k);const g=document.createElement('div');g.className='ewk';this.ewI=Math.min(N-1,this.ewI||0);
  w.forEach((id,i)=>{const b=document.createElement('button');b.className=i===this.ewI?'sel':'';b.innerHTML=`<i>${i+1}</i>${id?pvSpan('emote:'+id):''}<span>${id?EMOTE_BY[id].name:'Empty'}</span>`;b.onclick=()=>{this.ewI=i;this.sfx('ui');this.enter_locker()};g.appendChild(b)});d.appendChild(g);return d}
};
// match side
export const wheelMethods={
 wheelBuild(){let d=document.getElementById('ewh');if(!d){d=document.createElement('div');d.id='ewh';document.body.appendChild(d);d.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(!OWN||performance.now()-OWN.ewT0<180)return;const p=e.target.closest&&e.target.closest('path');OWN.wheelEnd(p?+p.dataset.i:-1)})}OWN=this;
  const w=this.app.wheel(),R=100,r=36;let sv='',tx='';for(let i=0;i<N;i++){const a0=(i-.5)*TAU/N-Math.PI/2+.02,a1=(i+.5)*TAU/N-Math.PI/2-.02,am=i*TAU/N-Math.PI/2,P=(a,q)=>(Math.cos(a)*q).toFixed(2)+' '+(Math.sin(a)*q).toFixed(2);sv+=`<path data-i="${i}" class="${w[i]?'':'no'}" d="M${P(a0,r)}L${P(a0,R)}A${R} ${R} 0 0 1 ${P(a1,R)}L${P(a1,r)}A${r} ${r} 0 0 0 ${P(a0,r)}Z"/>`;tx+=`<div class="s" data-s="${i}" style="left:${50+Math.cos(am)*34}%;top:${50+Math.sin(am)*34+3}%">${w[i]?pvSpan('emote:'+w[i])+EMOTE_BY[w[i]].name:'Empty'}</div>`}
  d.innerHTML=`<div class="w"><svg viewBox="-101 -101 202 202">${sv}</svg>${tx}<div class="m">${this.app.mobile?'Tap an emote':'Point and let go'}</div></div>`;d.classList.add('on');this.app.pvMount(d,62);return d},
 wheelOpen(){this.ewT0=performance.now();this.ew={x:0,y:0,i:-1,w:this.app.wheel(),d:this.wheelBuild()};this.audio.play('ui')},
 wheelEnd(i){const q=this.ew;if(!q)return;this.ew=null;q.d.classList.remove('on');q.d.innerHTML='';const id=i>=0?q.w[i]:'';if(id&&this.wheelOk())this.requestEmote(this.me,true,id);else if(i>=0&&!id)this.hud.toast('Put an emote there in Locker > Emotes','#ffb347')},
 wheelOk(){const me=this.me;if(me.drop||me.use||me.eatT>0||me.stun>0||me.knocked||me.car>=0){this.hud.toast("Can't emote right now",'#ffb347');return false}return true},
 // local player, every frame before anything else reads the input
 emoteInput(dt=.016){
  const me=this.me,I=this.input,act=!!me&&me.alive&&this.app.inputActive();
  if(this.ew){if(!act||me.emote||me.duel){this.wheelEnd(-1);return}
   if(this.app.mobile){if(I.pressed('emote'))this.wheelEnd(-1);return}
   const q=this.ew,{dx,dy}=I.takeLook();q.x+=dx;q.y+=dy;const l=Math.hypot(q.x,q.y);if(l>130){q.x*=130/l;q.y*=130/l}
   const i=l<26?-1:((Math.round((Math.atan2(q.y,q.x)+Math.PI/2)/(TAU/N))%N)+N)%N;if(i!==q.i){q.i=i;for(const p of q.d.querySelectorAll('path'))p.classList.toggle('sel',+p.dataset.i===i);for(const p of q.d.querySelectorAll('.s'))p.classList.toggle('sel',+p.dataset.s===i);if(i>=0)this.audio.play('click')}
   if(!I.down('emote')||I.pressed('fire'))this.wheelEnd(q.i);I.pr.clear();return}
  if(!act){this.ewH=0;return}
  if(I.pressed('emote')){if(me.emote){this.requestEmote(me,false);this.ewH=0;return}if(this.app.mobile){if(this.wheelOk())this.wheelOpen();return}this.ewH=1e-4}
  if(!this.ewH)return;
  if(I.down('emote')){this.ewH+=dt;if(this.ewH>HOLD){this.ewH=0;if(this.wheelOk())this.wheelOpen()}return}
  this.ewH=0;const id=this.app.wheel()[0];if(!id){this.hud.toast('Pick an emote in the Locker first','#ffb347');return}if(this.wheelOk())this.requestEmote(me,true,id)}
};
