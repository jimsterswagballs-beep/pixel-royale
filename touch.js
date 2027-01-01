import {clamp} from './data.js';
import {losClear} from './world.js';
import {wstat,angDiff} from './shared.js';
// Platform choice (PC or mobile), the touch control layer and the floating joystick.
// Touch buttons press the same action binds as the keyboard (Input.press/release), so every
// action keeps working and remapped keys still apply.
const $=id=>document.getElementById(id);
const KEY='brg_platform';
const STICK_R=60;   // px from the touch origin to full stick deflection
const SPRINT_EDGE=.92;

export function savedPlatform(){try{const v=localStorage.getItem(KEY);return v==='pc'||v==='mobile'?v:null}catch(e){return null}}
export function storePlatform(p){try{localStorage.setItem(KEY,p)}catch(e){}}
export function suggestPlatform(){
  try{if(matchMedia('(pointer:coarse)').matches)return 'mobile'}catch(e){}
  return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||'')?'mobile':'pc';
}

const SVG_PC=`<svg viewBox="0 0 240 150" aria-hidden="true">
<defs><linearGradient id="pfScrA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f4a9c"/><stop offset="1" stop-color="#0a1a44"/></linearGradient></defs>
<rect x="40" y="8" width="160" height="98" rx="9" fill="#16204a" stroke="#6fb8ff" stroke-width="2"/>
<rect x="49" y="17" width="142" height="80" rx="4" fill="url(#pfScrA)"/>
<path d="M58 84 L96 46 L122 68 L150 40 L184 74 L184 90 L58 90Z" fill="#2ad4ff" opacity=".3"/>
<rect x="109" y="106" width="22" height="8" fill="#16204a"/>
<rect x="78" y="113" width="84" height="5" rx="2.5" fill="#16204a" stroke="#6fb8ff"/>
<rect x="18" y="122" width="132" height="24" rx="5" fill="#101a3e" stroke="#6fb8ff" stroke-width="1.5"/>
<rect x="46" y="124" width="12" height="9" rx="2" fill="#ffd84a"/>
<rect x="32" y="134" width="12" height="9" rx="2" fill="#ffd84a"/>
<rect x="46" y="134" width="12" height="9" rx="2" fill="#ffd84a"/>
<rect x="60" y="134" width="12" height="9" rx="2" fill="#ffd84a"/>
<rect x="76" y="126" width="62" height="6" rx="2" fill="#2a3a78"/>
<rect x="170" y="112" width="30" height="36" rx="14" fill="#101a3e" stroke="#6fb8ff" stroke-width="1.5"/>
<path d="M170 126 H200" stroke="#6fb8ff" stroke-width="1.2"/>
<path d="M185 112 V126 H170 V124 Z" fill="#ffd84a" opacity=".9"/>
</svg>`;

const SVG_MOBILE=`<svg viewBox="0 0 240 150" aria-hidden="true">
<defs><linearGradient id="pfScrB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f4a9c"/><stop offset="1" stop-color="#0a1a44"/></linearGradient></defs>
<rect x="62" y="8" width="116" height="134" rx="18" fill="#0d1638" stroke="#6fb8ff" stroke-width="2"/>
<rect x="69" y="16" width="102" height="118" rx="10" fill="url(#pfScrB)"/>
<circle cx="93" cy="104" r="25" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.45)" stroke-width="1.5"/>
<circle cx="100" cy="97" r="10" fill="#2ad4ff" stroke="#fff" stroke-width="1.5"/>
<circle cx="146" cy="104" r="14" fill="#ffd84a" opacity=".92"/>
<circle cx="130" cy="82" r="8" fill="rgba(10,18,44,.7)" stroke="rgba(255,255,255,.5)"/>
<circle cx="150" cy="74" r="8" fill="rgba(10,18,44,.7)" stroke="rgba(255,255,255,.5)"/>
<path d="M92 40 L106 40 M99 33 L99 47" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
</svg>`;

function opt(p,title,sub,svg,suggested){
  return `<button class="pf-opt" data-p="${p}">${suggested?'<em>Suggested</em>':''}${svg}<b>${title}</b><span>${sub}</span></button>`;
}

// Shows the choice card. onPick(p) receives 'pc' or 'mobile'.
export function askPlatform(onPick){
  const sug=suggestPlatform();
  const o=document.createElement('div');o.id='platform';
  o.innerHTML=`<div class="pf-card"><div class="pf-kick">Pixel Royale</div><h1>How are you playing?</h1>
   <p class="pf-sub">We'll set up the controls for your device. You can switch any time in Settings &gt; Controls.</p>
   <div class="pf-opts">${opt('pc','PC','Keyboard &amp; mouse',SVG_PC,sug==='pc')}${opt('mobile','Mobile','Touch screen &amp; joystick',SVG_MOBILE,sug==='mobile')}</div></div>`;
  document.body.appendChild(o);
  o.querySelectorAll('.pf-opt').forEach(b=>b.addEventListener('click',()=>{
    o.classList.add('out');setTimeout(()=>o.remove(),300);onPick(b.dataset.p);
  }));
}

// v94: the touch layer, rebuilt.
//  - Fire is a look pad too: hold it and drag to aim while shooting. So are the ability and aim buttons.
//  - icons instead of keyboard letters, cooldown rings, ammo on the reload button; buttons only show when they do something
//  - every button can be moved, resized and faded (Settings > Controls > Edit layout), with a left-handed mirror
//  - help for thumbs: aim assist, auto-fire, auto-pickup, sprint lock, vibration (all adjustable in Settings > Controls)

const P=(d,o='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${o}</svg>`;
const IC={
 fire:P('<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'),aim:P('<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/>'),
 jump:P('<path d="M12 19V6M6 11.5 12 5.5l6 6M6 21h12"/>'),crouch:P('<path d="M12 4v11M6 10l6 6 6-6M5 20.5h14"/>'),reload:P('<path d="M20 11a8 8 0 1 0-2.4 6.6M20 5v6h-6"/>'),
 sprint:P('<path d="M5 6l6 6-6 6M12.5 6l6 6-6 6"/>'),interact:P('<path d="M8 11V5.5a1.6 1.6 0 0 1 3.2 0V10M11.2 9V4.3a1.6 1.6 0 0 1 3.2 0V10M14.400 9V6a1.6 1.6 0 0 1 3.2 0v8c0 4-2.300 6.500-6 6.500-3 0-4.400-1.200-6-4.200L3.800 13c-.8-1.700 1.200-2.700 2.400-1.300L8 13.500"/>'),
 ping:P('<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2" fill="currentColor"/>'),torch:P('<path d="M8 3h8v4l-2 3v10a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V10L8 7zM8 7h8M12 13v2"/>'),build:P('<path d="M4 20h16M6 20V10l6-5 6 5v10M10 20v-6h4v6"/>'),map:P('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'),menu:P('<path d="M8 5v14M16 5v14"/>'),more:P('<circle cx="5" cy="12" r="1.500" fill="currentColor"/><circle cx="12" cy="12" r="1.500" fill="currentColor"/><circle cx="19" cy="12" r="1.500" fill="currentColor"/>'),
 rotate:P('<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>'),mat:P('<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>'),piece:P('<path d="M4 4h7v7H4zM13 13h7v7h-7zM17 4v5M14.500 6.500h5"/>'),guard:P('<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>')};
// [id, action, side, x, y (px to the button's centre from that side and from the bottom; negative y = from the top), size, icon, name]
export // Boss Rush: dash sits by the right thumb, the camera lock in the corner
const RUSHLAY={sprint:['sprint','',"r",277,100,56],interact:['interact','',"r",40,-40,50]};
const LAYOUT=[
 ['fire','fire','r',84,92,104,'fire','Fire'],['aim','aim','r',190,62,60,'aim','Aim'],['jump','jump','r',58,200,62,'jump','Jump'],['crouch','crouch','r',62,268,50,'crouch','Crouch'],
 ['reload','reload','r',180,134,54,'reload','Reload'],['interact','interact','r',312,206,66,'interact','Use'],
 ['ab1','ab1','r',241,152,50,'','Ability 1'],['ab2','ab2','r',208,212,50,'','Ability 2'],['ab3','ab3','r',142,258,50,'','Ability 3'],
 ['fire2','fire','l',56,166,54,'fire','Left fire'],['sprint','sprint','l',168,44,46,'sprint','Sprint lock'],
 ['build','build','r',122,196,46,'build','Build'],['piece','next','r',180,134,54,'piece','Piece'],['rotate','rotate','r',241,152,50,'rotate','Turn'],['mat','matcycle','r',208,212,50,'mat','Material'],
 ['torch','torch','l',118,120,48,'torch','Torch'],['ping','ping','l',118,178,46,'ping','Ping'],['map','map','l',148,-30,42,'map','Map'],['more','','l',198,-30,42,'more','More'],['menu','','l',248,-30,42,'menu','Pause']];
const LKEY='brg_touch';
const LOOKY=new Set(['fire','fire2','aim','ab1','ab2','ab3','jump']);   // dragging from these also turns the camera
const loadLay=()=>{try{const o=JSON.parse(localStorage.getItem(LKEY)||'{}');return o&&typeof o==='object'?o:{}}catch(e){return{}}};

export function buzz(app,ms){try{if(app.mobile&&app.settings.haptics!==false&&navigator.vibrate)navigator.vibrate(ms)}catch(e){}}

export class TouchUI{
  constructor(app){
    this.app=app;this.input=app.input;this.on=false;this.sid=null;this.looks=new Map();this.md=null;this.sprintEdge=false;this.lock=false;this.lay=loadLay();this.editing=null;this.held={};
    this.root=document.createElement('div');this.root.id='touchUI';
    const sheet=[['emote','Emote'],['drop','Drop item'],['lastw','Last weapon'],['roll','Roll'],['carSeat','Swap seat'],['kidhold','Kids hold'],['score','Scores'],['order','Order bots']];
    this.root.innerHTML=`<div id="tzLook"></div><div id="tzStick"></div><div id="tzRing"><b></b><i></i></div>
     ${LAYOUT.map(([id,a,,,,,ic,nm])=>`<button class="tb t-${id}" data-id="${id}" ${a?`data-a="${a}"`:`data-x="${id}"`} aria-label="${nm}"><span class="ti">${ic?IC[ic]:''}</span><span class="tn"></span><svg class="tr" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18.500"/></svg></button>`).join('')}
     <div id="tzSheet">${sheet.map(([a,n])=>`<button class="tb-row" data-a="${a}">${n}</button>`).join('')}</div>
     <div id="tzRot">Turn your phone sideways to play</div>`;
    document.body.appendChild(this.root);
    this.ring=this.root.querySelector('#tzRing');this.el={};for(const b of this.root.querySelectorAll('.tb'))this.el[b.dataset.id]=b;
    this.place();addEventListener('resize',()=>this.place());

    this.root.addEventListener('pointerdown',e=>{
      const b=e.target.closest&&e.target.closest('.tb,.tb-row');if(!b)return;
      e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch(_){}
      if(this.editing){this.editDown(e,b);return}
      b.classList.add('on');const id=b.dataset.id;
      if(id==='more'){this.root.querySelector('#tzSheet').classList.toggle('open');return}
      if(id==='menu'){this.app.setPause(true);return}
      if(id==='sprint'){this.lock=!this.lock;buzz(this.app,8);return}
      if(LOOKY.has(id))this.looks.set(e.pointerId,{x:e.clientX,y:e.clientY,slack:id==='fire'||id==='fire2'?2:9});
      if(b.classList.contains('tb-row'))this.root.querySelector('#tzSheet').classList.remove('open');
      if(b.dataset.a)this.hold(b.dataset.a,true);
    });
    const up=e=>{this.looks.delete(e.pointerId);if(this.editing){this.editUp(e);return}
      const b=e.target.closest&&e.target.closest('.tb,.tb-row');if(b&&b.classList.contains('on')){b.classList.remove('on');if(b.dataset.a&&b.dataset.id!=='sprint')this.hold(b.dataset.a,false)}};
    this.root.addEventListener('pointerup',up);this.root.addEventListener('pointercancel',up);
    this.root.addEventListener('pointermove',e=>{if(this.editing){this.editMove(e);return}this.lookMove(e)});

    // floating joystick: the stick origin is wherever the thumb lands
    const zs=this.root.querySelector('#tzStick');
    zs.addEventListener('pointerdown',e=>{
      if(this.editing||this.slotTap(e)||this.sid!==null)return;this.sid=e.pointerId;this.ox=e.clientX;this.oy=e.clientY;
      try{zs.setPointerCapture(e.pointerId)}catch(_){}
      this.ringAt();this.ring.classList.add('show');this.moveStick(e)});
    zs.addEventListener('pointermove',e=>{if(e.pointerId===this.sid)this.moveStick(e)});
    const endStick=e=>{if(e.pointerId!==this.sid)return;this.sid=null;this.input.stick={x:0,y:0};this.ring.classList.remove('show','run');this.setSprintEdge(false)};
    zs.addEventListener('pointerup',endStick);zs.addEventListener('pointercancel',endStick);

    const zl=this.root.querySelector('#tzLook');
    zl.addEventListener('pointerdown',e=>{if(this.editing||this.slotTap(e))return;this.looks.set(e.pointerId,{x:e.clientX,y:e.clientY,slack:0});try{zl.setPointerCapture(e.pointerId)}catch(_){}});

    // menus on touch: a drag on a background turns the starter island camera (mouse does this via mousedown)
    document.addEventListener('pointerdown',e=>{
      if(!this.app.mobile||this.on||this.editing)return;
      if(e.target.closest&&e.target.closest('button,input,select,textarea,label,a,[contenteditable],#platform'))return;
      this.md=e.pointerId;this.mx=e.clientX;this.input.drag=true;document.body.classList.add('look-drag');
    },true);
    document.addEventListener('pointermove',e=>{if(e.pointerId!==this.md)return;this.input.drx+=e.clientX-this.mx;this.mx=e.clientX});
    const endMenuDrag=e=>{if(e.pointerId===this.md){this.md=null;this.input.endDrag()}};
    document.addEventListener('pointerup',endMenuDrag);document.addEventListener('pointercancel',endMenuDrag);
  }
  lookMove(e){
    const L=this.looks.get(e.pointerId);if(!L)return;let dx=e.clientX-L.x,dy=e.clientY-L.y;
    if(L.slack){if(Math.hypot(dx,dy)<L.slack)return;L.slack=0;L.x=e.clientX;L.y=e.clientY;return}   // a small dead zone, so a tap never nudges the aim
    L.x=e.clientX;L.y=e.clientY;
    const S=this.app.settings,g=this.app.game,ads=g&&g.view?g.view.adsK:0;
    // fast flicks turn further than slow drags, so you can spin round and still aim finely
    const v=Math.hypot(dx,dy),ac=1+(S.touchAccel===false?0:clamp((v-7)/26,0,1)*.9),k=(S.touchSens||1.2)*ac*(1+((S.touchAds||.7)-1)*ads)*(this.fric||1);
    this.input.dx+=dx*k;this.input.dy+=dy*k*.85;this.looked=performance.now()}

  // ---- layout: saved per device as {id:{x,y,s}}, on top of the default table
  geo(id){const d=(this.rz&&RUSHLAY[id])||LAYOUT.find(l=>l[0]===id),o=this.lay[id]||{},S=this.app.settings,big=clamp(Math.min(innerWidth/760,innerHeight/360),.78,1.25)*(S.touchSize||100)/100;
    return{side:(d[2]==='r')!==!!S.touchLeft?'r':'l',x:(o.x??d[3])*(o.x!==undefined?1:big),y:(o.y??d[4])*(o.y!==undefined?1:big),s:d[5]*big*(o.s||1)}}
  place(){
    const op=(this.app.settings.touchOpacity||80)/100;this.root.style.setProperty('--top',op);this.root.classList.toggle('lefty',!!this.app.settings.touchLeft);
    for(const l of LAYOUT){const b=this.el[l[0]],g=this.geo(l[0]),st=b.style;
      const hw=g.s/2,x=clamp(g.x,hw+2,innerWidth-hw-2),y=g.y<0?clamp(-g.y,hw+2,innerHeight-hw-2):clamp(g.y,hw+2,innerHeight-hw-2);
      st.width=st.height=g.s+'px';st.left=g.side==='l'?`calc(${x-hw}px + env(safe-area-inset-left))`:'auto';st.right=g.side==='r'?`calc(${x-hw}px + env(safe-area-inset-right))`:'auto';
      st.top=g.y<0?y-hw+'px':'auto';st.bottom=g.y<0?'auto':y-hw+'px'}}
  saveLay(){try{localStorage.setItem(LKEY,JSON.stringify(this.lay))}catch(e){}}
  // ---- the editor: drag a button to move it, pick one and use the slider to resize it
  edit(){
    if(this.editing)return;this.editing={drag:null,sel:'fire',back:JSON.stringify(this.lay)};document.body.classList.add('tp','tz-edit');
    const bar=document.createElement('div');bar.id='tzEdit';bar.innerHTML=`<b>Edit controls</b><p>Drag any button to move it. Tap one, then use the slider to resize it.</p><label><span id="teN">Fire</span><input type="range" min="60" max="170" step="5" id="teS"></label><div><button class="btn sm" id="teOk">Save</button><button class="btn sm sec" id="teNo">Cancel</button><button class="btn sm red" id="teR">Reset</button></div>`;
    document.body.appendChild(bar);const q=i=>bar.querySelector(i);this.editing.bar=bar;
    const done=()=>{bar.remove();this.editing=null;document.body.classList.remove('tz-edit');if(!this.on)document.body.classList.remove('tp');for(const b of Object.values(this.el))b.classList.remove('sel');this.place();this.refresh(true)};
    q('#teS').oninput=e=>{const id=this.editing.sel;this.pin(id);this.lay[id].s=+e.target.value/100;this.place()};
    q('#teOk').onclick=()=>{this.saveLay();done()};q('#teNo').onclick=()=>{this.lay=JSON.parse(this.editing.back);done()};q('#teR').onclick=()=>{this.lay={};this.place();this.pick(this.editing.sel)};
    for(const id in this.el){this.el[id].classList.remove('hide');if(['piece','rotate','mat'].includes(id))this.el[id].classList.add('hide')}this.icons();this.pick('fire')}
  pin(id){if(!this.lay[id])this.lay[id]={};const l=this.lay[id];if(l.x===undefined){const g=this.geo(id);l.x=Math.round(g.x);l.y=Math.round(g.y)}}
  pick(id){this.editing.sel=id;for(const k in this.el)this.el[k].classList.toggle('sel',k===id);const l=LAYOUT.find(x=>x[0]===id);this.editing.bar.querySelector('#teN').textContent=l[7];this.editing.bar.querySelector('#teS').value=Math.round(((this.lay[id]||{}).s||1)*100)}
  editDown(e,b){if(!b.dataset.id)return;const id=b.dataset.id;this.pick(id);this.pin(id);this.editing.drag={p:e.pointerId,id,x:e.clientX,y:e.clientY,x0:this.lay[id].x,y0:this.lay[id].y,side:this.geo(id).side}}
  editMove(e){const d=this.editing.drag;if(!d||d.p!==e.pointerId)return;const l=this.lay[d.id],h=this.geo(d.id).s/2;l.x=clamp(d.x0+(e.clientX-d.x)*(d.side==='l'?1:-1),h,innerWidth-h);const up=d.y0-(e.clientY-d.y);l.y=d.y0<0?Math.min(-h,d.y0-(e.clientY-d.y)):Math.max(h,up);l.y=clamp(l.y,-(innerHeight-h),innerHeight-h);this.place()}
  editUp(){this.editing.drag=null}

  // the touch zones cover the whole screen, so a touch that lands on a hotbar slot selects it here
  slotTap(e){
    const sl=[...$('slots').children];
    for(let i=0;i<sl.length&&i<6;i++){const r=sl[i].getBoundingClientRect();
      if(e.clientX>=r.left-3&&e.clientX<=r.right+3&&e.clientY>=r.top-4&&e.clientY<=r.bottom+4){const a='s'+(i+1);this.input.press(a);this.input.release(a);buzz(this.app,6);return true}}
    return false}
  hold(a,on){
    // two buttons can share an action (both fire buttons, auto-fire): it is released when the last one lets go
    const n=this.held[a]=Math.max(0,(this.held[a]||0)+(on?1:-1));
    if(on){if(n===1){this.input.press(a);if(a!=='fire')buzz(this.app,8)}if(a==='map')this.app.onKey({code:'Touch'})}
    else if(n===0)this.input.release(a)}
  ringAt(){this.ring.style.left=this.ox+'px';this.ring.style.top=this.oy+'px'}
  moveStick(e){
    let kx=e.clientX-this.ox,ky=e.clientY-this.oy;const far=Math.hypot(kx,ky);
    // the base follows a thumb that wanders off, so you can always turn back at once
    if(far>STICK_R*1.35){const k=(far-STICK_R*1.35)/far;this.ox+=kx*k;this.oy+=ky*k;this.ringAt();kx=e.clientX-this.ox;ky=e.clientY-this.oy}
    let x=kx/STICK_R,y=-ky/STICK_R;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}
    const mag=Math.min(1,m),dead=mag<.12,g=dead?0:Math.min(1,(mag-.12)/.6)/(mag||1);
    this.input.stick={x:x*g,y:y*g};
    const kl=Math.hypot(kx,ky),k=kl>STICK_R?STICK_R/kl:1;
    this.ring.style.setProperty('--kx',(kx*k)+'px');this.ring.style.setProperty('--ky',(ky*k)+'px');
    this.setSprintEdge(mag>=SPRINT_EDGE&&y>.35)}
  setSprintEdge(on){if(on===this.sprintEdge)return;this.sprintEdge=on;this.ring.classList.toggle('run',on);this.hold2('sprint','edge',on)}
  hold2(a,who,on){const k=a+who;if(!!this[k]===on)return;this[k]=on;this.hold(a,on)}

  icons(){if(this.app.game&&this.app.game.bz)return;const me=this.app.game&&this.app.game.me,def=me&&me.cdef;for(let i=0;i<3;i++){const b=this.el['ab'+(i+1)],a=def&&def.ab[i],key=a?a.n:'?';if(b.dataset.k===key)continue;b.dataset.k=key;const ti=b.querySelector('.ti');ti.innerHTML='';
     const hud=document.querySelectorAll('#abil .abil .ico')[i];if(hud&&a)ti.innerHTML=hud.innerHTML;else ti.textContent=String(i+1)}}
  // which buttons make sense right now
  refresh(force){
    const g=this.app.game,me=g&&g.me;if(!me||this.editing)return;const now=performance.now();if(!force&&now-(this.rt||0)<90)return;this.rt=now;
    const c=me.inv[me.cur],wd=c&&c.k==='w'?wstat(c.w,c.r):null,air=!!me.drop,car=me.car>=0,bl=!!g.building,ko=!!me.knocked,S=this.app.settings,show=(id,v)=>this.el[id].classList.toggle('hide',!v);
    const pr=document.querySelector('#prompt'),use=(pr&&pr.style.display==='flex')||car;
    show('fire',!air&&!car&&!ko);show('fire2',S.touchFire2!==false&&!air&&!car&&!ko&&!bl);show('aim',!air&&!car&&!ko&&!bl&&!!wd);show('jump',!ko);show('crouch',!car&&!ko&&me.drop!=='bus'&&me.drop!=='free');
    show('reload',!air&&!car&&!ko&&!bl&&!!wd&&!wd.melee&&!wd.fungal&&c.mag<wd.mag);show('interact',use&&!bl);
    for(let i=0;i<3;i++)show('ab'+(i+1),!air&&!car&&!ko&&!bl);show('build',!air&&!car&&!ko);show('piece',bl);show('rotate',bl);show('mat',bl);show('ping',(!!g.teamMode||!!g.dr&&!air&&!ko)&&!car);show('torch',!!g.dr&&!air&&!car&&!ko);if(g.dr)this.el.torch.classList.toggle('lock',g.dr.torch);show('sprint',!air&&!car&&!ko);
    if(this.rz!==!!g.bz){this.rz=!!g.bz;this.place()}
    if(g.bz){show('fire2',false);show('aim',!ko);show('crouch',false);show('sprint',!ko);show('jump',!ko);show('interact',!ko);this.el.interact.classList.toggle('lock',!!(g.bzLockOn&&g.bzLockOn()));show('build',false);show('reload',false);show('ping',false);for(let i=1;i<4;i++)show('ab'+i,!ko);this.el.aim.style.opacity=me.bz&&me.bz.pac>0?.45:'';this.el.sprint.style.opacity=me.bz&&me.bz.dash>0?.45:''}else if(g.cw){const iv=me.cwV>=0;show('fire',!iv);show('aim',!iv);show('jump',!iv&&!ko);show('interact',iv||!ko&&g.cwNearVent(me)>=0);this.el.aim.style.opacity=(ko?me.cwGp>0:me.cwDs>0)?.4:'';this.el.fire.style.opacity=(ko?me.cwGb||0:me.cwTc||0)>0?.55:''}else if(this.el.aim.style.opacity)this.el.aim.style.opacity=this.el.fire.style.opacity='';
    {const m=!!(wd&&wd.melee);if(this.gIc!==m){this.gIc=m;this.el.aim.querySelector('.ti').innerHTML=m?IC.guard:IC.aim}}
    const txt=(id,t)=>{const e=this.el[id].querySelector('.tn');if(e.textContent!==t)e.textContent=t};
    txt('reload',wd&&!wd.melee?String(c.mag):'');txt('interact',car?'Exit':'');txt('jump',me.drop==='bus'?'Drop':me.drop==='free'?'Glide':'');
    this.icons();const ringOf=(id,f)=>this.el[id].style.setProperty('--cd',(116*clamp(f,0,1)).toFixed(1));
    for(let i=0;i<3;i++){const a=me.cdef.ab[i],cd=me.cd[i];txt('ab'+(i+1),cd>0?String(Math.ceil(cd)):'');this.el['ab'+(i+1)].classList.toggle('cool',cd>0);ringOf('ab'+(i+1),a?1-Math.max(0,cd)/a.cd:1)}
    ringOf('reload',me.reload>0?1-me.reload/(me.reloadDur||1):0);this.el.reload.classList.toggle('low',!!wd&&c&&c.mag<=wd.mag*.25);
    this.el.sprint.classList.toggle('lock',this.lock);this.el.build.classList.toggle('lock',bl);this.el.crouch.classList.toggle('lock',!!me.crouch)}

  // called every frame before the game updates
  sync(active,dt){
    if(active){this.refresh();this.assist(dt||.016)}
    if(active===this.on)return;this.on=active;if(!this.editing)document.body.classList.toggle('tp',active);
    if(!active){this.input.stick={x:0,y:0};this.setSprintEdge(false);this.hold2('sprint','lock',false);this.hold2('fire','auto',false);this.sid=null;this.looks.clear();this.held={};this.fric=1;
      this.ring.classList.remove('show','run');this.root.querySelector('#tzSheet').classList.remove('open');
      this.root.querySelectorAll('.on').forEach(b=>{b.classList.remove('on');if(b.dataset.a)this.input.release(b.dataset.a)});for(const a of['fire','sprint'])this.input.release(a)}
    else{this.lock=false;this.place();this.refresh(true)}}

  // ---- aim assist, auto-fire, auto-pickup
  assist(dt){
    const g=this.app.game,me=g.me,S=this.app.settings,v=g.view;this.fric=1;
    this.hold2('sprint','lock',this.lock&&this.input.stick.y>.35);
    if(!me||!me.alive||me.knocked||me.drop||me.car>=0||g.building||me.emote){this.hold2('fire','auto',false);return}
    if(S.autoPickup!==false&&g.near&&g.t-(v.lastShot||-9)>1.5&&!(g.near.item&&g.near.item.by===me.id)&&!(me.reload>0)&&!me.use&&g.t-(this.apT||0)>.45){const l=g.near,free=me.inv.findIndex((x,k)=>k>0&&!x)>0;if(l.item&&free&&(l.item.k==='w'||l.item.k==='i')){this.apT=g.t;g.pickupLocal(me,l);buzz(this.app,10)}}
    const str=(S.aimAssist===undefined?60:S.aimAssist)/100,c=me.inv[me.cur],wd=c&&c.k==='w'?wstat(c.w,c.r):null;
    if(!wd||(!str&&!S.autoFire)){this.hold2('fire','auto',false);return}
    const reach=wd.melee?5:Math.min(wd.range||90,140),eye=g.eyeOf(me);let best=null,bs=9;
    for(const e of g.list){if(e===me||!e.alive||e.knocked||e.cloakT>0||e.drop==='bus'||g.isAlly(me,e))continue;const p=e.rpos,dx=p.x-me.pos.x,dz=p.z-me.pos.z,d=Math.hypot(dx,dz);if(d>reach||d<.4)continue;
      const da=angDiff(me.yaw,Math.atan2(-dx,-dz)),ty=p.y+(e.crouch||e.sliding?.75:1.1),dp=Math.atan2(ty-eye,d)-me.pitch,w=Math.atan2(.55,d),off=Math.hypot(da,dp);if(off<bs&&off<.3){bs=off;best={e,da,dp,d,w,ty}}}
    // the wall check is the dear part: only for the best candidate, about 12 times a second
    if(best){if(this.losE!==best.e||g.t-(this.losT||0)>.08){this.losE=best.e;this.losT=g.t;this.losOk=losClear(me.pos.x,eye,me.pos.z,best.e.rpos.x,best.ty,best.e.rpos.z)}if(!this.losOk)best=null}
    if(best&&str){const near=1-clamp((bs-best.w)/(best.w*2+.05),0,1),busy=performance.now()-(this.looked||0)<160||this.input.down('fire')||v.adsK>.3||Math.hypot(me.vel.x,me.vel.z)>1;
      this.fric=1-.5*str*near;                                                                       // the view gets a little heavier near an enemy
      if(near>0&&busy){const k=str*near*(wd.t==='sn'?.35:1)*Math.min(1,dt*(3+3*v.adsK)),cap=dt*.9*str;me.yaw+=clamp(best.da*k,-cap,cap);me.pitch=clamp(me.pitch+clamp(best.dp*k*.7,-cap*.6,cap*.6),-1.5,1.5)}}   // and gently follows; never snaps
    const on=!!S.autoFire&&!!best&&!me.use&&!me.sprinting&&(wd.melee?best.d<(wd.range||3)&&Math.abs(best.da)<.6:Math.abs(best.da)<best.w*.75&&Math.abs(best.dp)<Math.atan2(.85,best.d));
    if(on&&!wd.auto&&!wd.melee){if(me.fireCd<=0&&g.t-(this.afT||0)>.09){this.afT=g.t;this.hold2('fire','auto',false);this.hold2('fire','auto',true)}else if(g.t-this.afT>.05)this.hold2('fire','auto',false)}
    else if(on&&wd.melee){if(g.t-(this.afT||0)>.3){this.afT=g.t;this.hold2('fire','auto',true)}else if(g.t-this.afT>.06)this.hold2('fire','auto',false)}
    else this.hold2('fire','auto',on)}
}
