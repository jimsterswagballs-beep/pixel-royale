// v109: shop inspect. Tap anything in the Item Shop and it is put on your own hero, on a small stage of its own: drag to turn, hear the music, watch landings,
// eliminations and gliders really happen, try a finish on five guns, and keep pieces on to build a whole outfit before you buy anything.
// It uses the game's own player drawing on a stand-in game object (Object.create(game)), so what you see is what you get in a match.
import * as THREE from 'three';
import {CHARS,WEAPONS} from './data.js';
import {FX} from './fx.js';
import {charTex,artKey} from './shared.js';
import {fxOf,SHOP_ITEMS,FX_SLOT} from './cosmetics.js';
import {EMOTE_BY,CHAR_PRICES} from './emote.js';
import {TRAILS,SKINS} from './season2.js';
import {deathStart} from './death.js';
import {dry} from './wetness.js';
import {pvSpan,mountPreviews} from './previews.js';
const Y=600,TAU=Math.PI*2,R=Math.random,clamp=(x,a,b)=>x<a?a:x>b?b:x,$=id=>document.getElementById(id);
const GUNS=[['Rifle','ar'],['Shotgun','sg'],['Sniper','sn'],['SMG','smg'],['Pistol','pi']];
const SLOT_N={char:'Character',skin:'Skin',emote:'Emote',trail:'Sprint trail',vc:'Victory scene',gl:'Glider',fr:'Nameplate',ht:'Hat',pk:'Backpack',ld:'Landing effect',el:'Elimination effect',wa:'Weapon finish'};
export const CSS_IN=`#insp{position:fixed;inset:0;z-index:60;display:none;color:#fff;font-family:var(--ui,system-ui);touch-action:none;user-select:none;-webkit-user-select:none}#insp.on{display:block}
#insp .ib{position:absolute;top:max(12px,env(safe-area-inset-top));left:max(16px,env(safe-area-inset-left))}
#insp .ip{position:absolute;right:max(20px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);width:min(330px,40vw);max-height:92vh;overflow:auto;background:rgba(8,16,44,.86);border-radius:14px;padding:18px;display:flex;flex-direction:column;gap:10px;touch-action:pan-y}
#insp .ip .kd{font:800 13px var(--disp,Arial);color:#8fd0ff}#insp .ip h3{margin:0;font:900 clamp(20px,4.4vh,30px)/1.1 var(--disp,Arial);text-wrap:balance}#insp .ip p{margin:0;color:#cdd8f6;font-size:14px;line-height:1.4}
#insp .ip .rw{display:flex;gap:8px;flex-wrap:wrap}#insp .ip .rw button{flex:1 1 auto}#insp .gn button{min-height:40px;padding:6px 12px;border-radius:8px;border:2px solid transparent;background:rgba(255,255,255,.12);color:#fff;font:700 14px var(--ui,system-ui);cursor:pointer}#insp .gn button.sel{border-color:#ffd84a;background:rgba(255,216,74,.18)}
#insp .av{position:absolute;bottom:max(16px,env(safe-area-inset-bottom));left:max(16px,env(safe-area-inset-left));display:flex;gap:10px;align-items:center}#insp .av button{width:52px;height:52px;border-radius:50%;border:0;background:rgba(8,16,44,.8);color:#fff;font:900 22px var(--disp,Arial);cursor:pointer}#insp .av span{font:700 13px var(--ui,system-ui);color:#dfe8ff;text-shadow:0 1px 3px #000}
#insp .fit{display:flex;flex-wrap:wrap;gap:6px}#insp .fit button{border:0;border-radius:7px;background:rgba(120,190,255,.2);color:#e8f2ff;font:700 13px var(--ui,system-ui);padding:7px 10px;cursor:pointer}
@media(max-height:460px){#insp .ip{padding:12px;gap:7px}#insp .ip p{font-size:13px}#insp .ip .btn{padding-top:7px!important;padding-bottom:7px!important}}
@media(orientation:portrait){#insp .ip{top:auto;bottom:max(84px,calc(env(safe-area-inset-bottom) + 84px));right:12px;left:12px;width:auto;transform:none;max-height:42vh}}`;
{const s=document.createElement('style');s.textContent=CSS_IN;document.head.appendChild(s)}

// ---------------------------------------------------------------- the stage, built once
let ST=null;
function stage(game){
 if(ST)return ST;const sc=new THREE.Scene();sc.fog=new THREE.Fog('#123a78',60,240);
 const c=document.createElement('canvas');c.width=8;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#1d5fc0');g.addColorStop(.52,'#57b4f2');g.addColorStop(.6,'#bfeaff');g.addColorStop(.62,'#1f7fb8');g.addColorStop(1,'#0c3a70');x.fillStyle=g;x.fillRect(0,0,8,256);const bg=new THREE.CanvasTexture(c);bg.colorSpace=THREE.SRGBColorSpace;sc.background=bg;
 sc.add(new THREE.HemisphereLight('#eaf6ff','#4a6a8a',2));const k=new THREE.DirectionalLight('#fff2d8',2.4);k.position.set(4,9,7);sc.add(k);
 const L=c=>new THREE.MeshLambertMaterial({color:c}),fl=new THREE.Group();fl.position.y=Y;sc.add(fl);
 const put=(geo,m,y,rx=0)=>{const o=new THREE.Mesh(geo,m);o.position.y=y;o.rotation.x=rx;fl.add(o);return o};
 put(new THREE.CylinderGeometry(7,7.4,.5,48),L('#e9d3a0'),-.26);put(new THREE.CylinderGeometry(5.2,5.2,.06,48),L('#b98a5a'),0);for(let i=-9;i<=9;i++)if(Math.abs(i*.54)<5){const w=Math.sqrt(26-(i*.54)**2)*2,o=put(new THREE.BoxGeometry(w,.02,.035),L('#7d5836'),.035);o.position.z=i*.54}
 put(new THREE.TorusGeometry(5.25,.11,8,60),L('#fff6e0'),.02,Math.PI/2);
 // clouds that rush past when you glide
 const cl=[],cm=new THREE.MeshLambertMaterial({color:'#ffffff',flatShading:true,transparent:true,opacity:.92}),ig=new THREE.IcosahedronGeometry(1,1);for(let i=0;i<12;i++){const q=new THREE.Group();for(let j=0;j<4;j++){const m=new THREE.Mesh(ig,cm);m.position.set((j-1.5)*1.3,R()*.5,R()*.8);m.scale.setScalar(.9+R()*.7);q.add(m)}q.position.set((R()-.5)*46,Y+R()*30-12,-8-R()*22);q.scale.setScalar(.8+R());q.visible=false;sc.add(q);cl.push(q)}
 const dyn=new THREE.Group();sc.add(dyn);const cam=new THREE.PerspectiveCamera(42,1,.08,400);cam.layers.enableAll();
 const fx=new FX(sc);fx.amb.visible=false;fx.cam=cam;
 return ST={sc,fl,cl,dyn,cam,fx}}

export class Inspect{
 constructor(app,key,list){
  this.app=app;const S=this.S=stage(app.game);this.t=0;this.yaw=0;this.tx=0;this.list=list&&list.length?list:[key];this.gun='ar';this.zoom=1;
  // the stand-in game: everything it does not have itself comes from the real one
  const G=this.G=Object.create(app.game);const own=o=>{for(const k in o)Object.defineProperty(G,k,{value:o[k],writable:true,configurable:true,enumerable:true})};own({t:10,scene:S.sc,dynamic:S.dyn,fx:S.fx,camera:S.cam,list:[],ents:new Map(),me:{alive:true,id:-9,rpos:new THREE.Vector3(),pos:new THREE.Vector3()},myId:-9,gm:'br',bus:{pos:new THREE.Vector3(0,Y,0)},cosSprouts:[],dr:null,replay:null,over:false,winnerId:-1,cars:null,finPulse:0,fpv:false,storm:{r:999,cx:0,cz:0},teamMode:false});G.viewEnt=()=>G.me;G.eject=[];
  let d=$('insp');if(!d){d=document.createElement('div');d.id='insp';d.innerHTML='<button class="btn sec sm ib">Back</button><div class="ip"></div><div class="av"><button aria-label="Previous item">&#8249;</button><button aria-label="Next item">&#8250;</button><span>Drag to turn</span></div>';document.body.appendChild(d)}this.el=d;d.classList.add('on');
  this.hid=['ui','nav'].map($).filter(Boolean);for(const e of this.hid)e.style.visibility='hidden';
  d.querySelector('.ib').onclick=()=>{app.sfx('ui');this.finish()};const[a,b]=d.querySelectorAll('.av button');a.onclick=()=>this.step(-1);b.onclick=()=>this.step(1);
  let px=null;d.onpointerdown=e=>{if(e.target.closest('.ip,button'))return;px=e.clientX;this.drag=true;try{d.setPointerCapture(e.pointerId)}catch(q){}};d.onpointermove=e=>{if(px===null)return;this.yaw+=(e.clientX-px)*.011;px=e.clientX};d.onpointerup=d.onpointercancel=()=>{px=null;this.drag=false;this.idle=0};d.onwheel=e=>{this.zoom=clamp(this.zoom*(1+e.deltaY*.001),.6,1.7)};
  this.kd=e=>{if(e.code==='Escape'){e.preventDefault();this.finish()}else if(e.code==='ArrowLeft')this.step(-1);else if(e.code==='ArrowRight')this.step(1)};addEventListener('keydown',this.kd);
  this.pxr=app.renderer.getPixelRatio();app.renderer.setPixelRatio(Math.min(devicePixelRatio||1,app.mobile?1.5:2));app.renderer.setSize(innerWidth,innerHeight,false);app.syncFilter(true);this.resize();this.show(key)}
 step(n){const L=this.list;let i=L.indexOf(this.key);this.app.sfx('ui');this.show(L[(i+n+L.length)%L.length])}
 resize(){const c=this.S.cam;c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}
 // what the hero wears: your own things, then what you kept on, then this item
 look(){const A=this.app,T=A.tryOn||(A.tryOn={}),P=A.profile,all=Object.assign({},T,this.slot&&this.slot!=='emote'?{[this.slot]:this.id}:{});let ch=P.char;if(all.char)ch=all.char;if(all.skin&&SKINS[all.skin]&&(this.slot==='skin'||!all.char||SKINS[all.skin].char===ch))ch=SKINS[all.skin].char;if(this.slot==='char')ch=this.id;
  const own=A.cos,cos={nameColor:own.nameColor,emote:own.emote,trail:all.trail||own.trail,skin:all.skin&&SKINS[all.skin].char===ch?all.skin:this.slot==='char'?'':(P.skin||{})[ch]||'',fx:Object.assign({},own.fx)};for(const s of['gl','fr','ht','pk','ld','el','wa'])if(all[s])cos.fx[s]=all[s];return{ch,cos}}
 clear(){const G=this.G;for(const e of G.list){if(e.emote)G.clearEmote(e);this.S.dyn.remove(e.spr.group);e.spr.mat.dispose();e.spr.nmat.dispose();e.spr.tex.dispose()}for(const s of G.cosSprouts)this.S.dyn.remove(s.obj);G.cosSprouts=[];for(const o of[...this.S.dyn.children])this.S.dyn.remove(o);G.list=[];G.ents.clear()}
 show(key){
  const i=key.indexOf(':'),k=key.slice(0,i),id=key.slice(i+1);this.key=key;this.kind=k;this.id=id;this.slot=k==='cos'?FX_SLOT[id]:k;this.build()}
 build(){
  this.clear();const G=this.G,{ch,cos}=this.look();const e=this.e=G.makeEnt({id:1,name:this.app.profile.name||'You',char:ch,cos});e.drop=null;e.grounded=true;e.pos.set(0,Y,0);e.rpos.copy(e.pos);e.yaw=Math.PI;e.spr.name.visible=false;this.phase=0;this.done=0;
  for(const v of['front','side','back'])charTex(artKey(ch,cos),v);
  const wi=WEAPONS.findIndex(w=>w.t===this.gun&&!w.dyn&&!w.fungal&&!w.melee&&!w.laser);e.wi=this.slot==='wa'?Math.max(0,wi)*10+2:-1;this.S.fl.visible=this.slot!=='gl';for(const c of this.S.cl)c.visible=this.slot==='gl';this.idle=9;this.yaw=this.slot==='pk'?2.5:this.slot==='wa'?-.7:this.slot==='gl'?.6:0;
  if(this.slot==='el'){const o=CHARS.find(c=>c.id!==ch&&c.id==='zach')||CHARS.find(c=>c.id!==ch);const v=this.v=G.makeEnt({id:2,name:'Dummy',char:o.id,cos:{fx:{}}});v.drop=null;v.grounded=true;v.pos.set(1.7,Y,0);v.rpos.copy(v.pos);v.yaw=Math.PI/2;v.spr.name.visible=false;e.pos.x=-1.7;e.yaw=-Math.PI/2}else this.v=null;
  if(this.slot==='emote')this.play();this.panel()}
 play(){this.G.applyEmote(this.e,this.id);const em=this.e.emote;if(em&&this.muted&&em.d.audio)em.done=true}
 info(){const{kind:k,id}=this;if(k==='char'){const c=CHARS.find(c=>c.id===id);return{name:c.name,desc:c.role+' · '+c.hp+' HP'}}if(k==='skin')return SKINS[id];if(k==='emote')return EMOTE_BY[id];if(k==='trail')return TRAILS[id];return SHOP_ITEMS[id]}
 owned(){const A=this.app,P=A.profile,{kind:k,id}=this;return k==='char'||k==='emote'?A.owns(k,id):k==='skin'?P.ownedSkins.includes(id):k==='trail'?P.ownedTrails.includes(id):A.cosOwned(id)}
 equipped(){const P=this.app.profile,{kind:k,id}=this;return k==='char'?P.char===id:k==='skin'?(P.skin||{})[SKINS[id].char]===id&&P.char===SKINS[id].char:k==='emote'?P.equipEmote===id:k==='trail'?P.trail===id:(P.eq||{})[this.slot]===id}
 equip(){const A=this.app,P=A.profile,{kind:k,id}=this;if(k==='char')P.char=id;else if(k==='skin'){const c=SKINS[id].char;if(!A.owns('char',c)){A.toast('This skin needs its hero first');A.sfx('empty');return}(P.skin||(P.skin={}))[c]=id;P.char=c}else if(k==='emote')P.equipEmote=id;else if(k==='trail')P.trail=id;else A.equipCos(this.slot,id);A.saveProfile();A.sfx('chest');A.toast('Equipped');this.panel()}
 panel(){
  const A=this.app,p=this.el.querySelector('.ip'),o=this.info()||{},own=this.owned(),pr=A.priceOf(this.kind,this.id),T=A.tryOn||{},on=T[this.slot]===this.id,short=pr.now-(A.profile.tokens||0),em=EMOTE_BY[this.id],b=[];
  if(own)b.push(this.equipped()?'<button class="btn sm" disabled>Equipped</button>':'<button class="btn play sm" data-a="eq">Equip</button>');else if(pr.now)b.push(`<button class="btn play sm" data-a="buy">&#9670; ${pr.now}${pr.now<pr.was?` <s>${pr.was}</s>`:''}</button>`);
  const extra=[];if(this.slot==='emote')extra.push(`<button class="btn sm" data-a="again">Play again</button>`);if(this.slot==='emote'&&em&&em.audio)extra.push(`<button class="btn sm" data-a="mute">${this.muted?'Unmute':'Mute'}</button>`);if(this.slot!=='emote')extra.push(`<button class="btn sec sm" data-a="keep">${on?'Take off':'Keep on'}</button>`);
  const fit=Object.entries(T).filter(([,v])=>v);const nm=(s,v)=>s==='char'?CHARS.find(c=>c.id===v).name:s==='skin'?SKINS[v].name:s==='trail'?TRAILS[v].name:(SHOP_ITEMS[v]||{}).name||v;
  p.innerHTML=`<div class="kd">${SLOT_N[this.slot]||''}</div><h3>${o.name||''}</h3><p>${o.desc||''}</p>${this.slot==='fr'?pvSpan('cos:'+this.id,'big'):''}${this.slot==='wa'?`<div class="rw gn">${GUNS.map(([n,t])=>`<button data-g="${t}" class="${this.gun===t?'sel':''}">${n}</button>`).join('')}</div>`:''}<div class="rw">${extra.join('')}</div><div class="rw">${b.join('')}</div>${!own&&pr.now&&short>0?`<p>You need ${short} more tokens. You have ${A.profile.tokens||0}.</p>`:''}${fit.length?`<p>Trying on. Tap one to take it off.</p><div class="fit">${fit.map(([s,v])=>`<button data-o="${s}">${nm(s,v)} &#10005;</button>`).join('')}</div>`:''}`;
  if(this.slot==='fr')A.pvMount(p,190);
  p.onclick=e=>{const q=e.target.closest('button');if(!q)return;const a=q.dataset.a;if(q.dataset.g){this.gun=q.dataset.g;A.sfx('ui');this.build();return}if(q.dataset.o){delete A.tryOn[q.dataset.o];A.sfx('ui');this.build();return}
   if(a==='buy'){A.buy(this.kind,this.id);this.panel()}else if(a==='eq')this.equip();else if(a==='keep'){if(on)delete T[this.slot];else T[this.slot]=this.id;A.sfx('ui');this.panel()}else if(a==='again')this.play();else if(a==='mute'){this.muted=!this.muted;this.play();this.panel()}}}
 frame(dt){
  dt=Math.min(dt,.05);const G=this.G,e=this.e,S=this.S,cam=S.cam,A=this.app;G.t+=dt;this.t+=dt;const t=this.t,s=this.slot;this.idle=(this.idle||0)+dt;
  let r=5.6,h=1.05,look=1.0,sw=0;
  if(s==='gl'){e.drop='glide';e.pos.y=Y+Math.sin(t*1.1)*.3;e.vel.set(Math.sin(t*.7)*3,-3,-9);r=11;look=1.9;h=1.2;for(const c of S.cl){c.position.y+=dt*7;c.position.z+=dt*3;if(c.position.y>Y+18){c.position.y=Y-16;c.position.x=(R()-.5)*46;c.position.z=-8-R()*22}}}
  else if(s==='trail'){const a=t*2.1,q=2.3;e.sprinting=true;e.pos.set(Math.sin(a)*q,Y,Math.cos(a)*q*.8);e.vel.set(Math.cos(a)*q*2.1,0,-Math.sin(a)*q*1.7);e.yaw=Math.atan2(-e.vel.x,-e.vel.z);r=8.4;h=2.6;look=.7}
  else if(s==='ld'){this.phase+=dt;const c=this.phase%3.4;if(c<.75){e.pos.y=Y+9*(1-Math.pow(c/.75,2));e.grounded=false;e.vel.set(0,-12,0)}else{if(!e.grounded){e.landT=.25;A.audio.play('land',null,.8)}e.pos.y=Y;e.grounded=true;e.vel.set(0,0,0)}r=8.6;h=2.2;look=1}
  else if(s==='el'){const v=this.v;this.phase+=dt;const c=this.phase%5.2;if(c<1){if(!v.alive||v.hide5){v.alive=true;v.deadT=0;v.dk=null;v.hide5=false;v.hp=v.maxHp}this.done=0}else if(!this.done){this.done=1;e.punch=1;v.alive=false;v.hp=0;v.deadT=0;v.deadAt=G.t;deathStart(G,v,e,{w:0});G.elimFx(v,e);A.audio.play('kill')}r=8.2;h=1.9;look=1.1}
  else if(s==='wa'){r=3.7;look=1;h=.35;e.spr.wg.scale.setScalar(1.9)}
  else if(s==='ht'){r=4.3;look=1.6;h=.35}else if(s==='pk'){r=4.4;look=1.05;h=.5}else if(s==='fr'){r=4.4;look=1.5;h=.3;}
  else if(s==='emote'){r=6.4;look=1.25;h=.7;const em=e.emote;if(!em)this.play();else if(G.t>=em.end){G.clearEmote(e);this.play()}}
  // slow turntable for the things that have a side and a back
  if(!this.drag&&this.idle>1.2&&(s==='wa'||s==='ht'||s==='pk'||s==='char'||s==='skin'||s==='gl'))this.yaw+=dt*(s==='gl'?.35:.7);
  e.rpos.copy(e.pos);if(this.v)this.v.rpos.copy(this.v.pos);
  const port=cam.aspect<1,off=port?0:.17,zo=this.zoom*(port?1.25:1),a=this.yaw;r*=zo;cam.fov=42;cam.position.set(Math.sin(a)*r,Y+look+h,Math.cos(a)*r);cam.up.set(0,1,0);cam.lookAt(0,Y+look+(port?-.9:0)*zo,0);
  if(off)cam.setViewOffset(innerWidth,innerHeight,innerWidth*off,0,innerWidth,innerHeight);else cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();void sw;
  A.audio.listener={x:cam.position.x,y:cam.position.y,z:cam.position.z,yaw:0};
  G.updateCosFx(dt);for(const q of G.list)G.updateSprite(q,dt,cam.position),q.spr.name.visible=s==='fr';S.fx.update(dt);
  const rr=A.renderer,ac=rr.autoClear,tm=rr.toneMapping,sm=rr.shadowMap.enabled;rr.autoClear=true;rr.toneMapping=THREE.NoToneMapping;rr.shadowMap.enabled=false;rr.setRenderTarget(null);dry(()=>rr.render(S.sc,cam));rr.autoClear=ac;rr.toneMapping=tm;rr.shadowMap.enabled=sm}
 finish(){if(this.over)return;this.over=true;removeEventListener('keydown',this.kd);this.clear();this.el.classList.remove('on');for(const e of this.hid)e.style.visibility='';const A=this.app;A.cut=null;A.resize();if(A.screen==='shop')A.enter_shop()}
}
void fxOf;void CHAR_PRICES;void mountPreviews;
