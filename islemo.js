// v121: real emotes on the starter island. It used to be one wobble for everybody, whatever you owned. Now the emote key and the Emote button do what they do in a
// match: tap for your first emote, hold (or tap on a phone) for the wheel, with the song, the props, the cutscene, and the others seeing it.
// The game's own emote code runs on a stand-in game object (Object.create(game), as in the shop's inspect view) that lives in the island's own space.
import * as THREE from 'three';
import {FX} from './fx.js';
import {EMOTE_BY} from './emote.js';
import {isFilm} from './emofilm.js';
const R=Math.random,rr=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0];
const SMALL=['dab','floss','emote_spin','emote_joy','emote_shake','emote_dance','emote_paddle','emote_shanty','emote_drum','streamer'].filter(id=>EMOTE_BY[id]),MAX=5;
export const islandEmotes={
 // the stand-in. Built the first time somebody emotes
 emoG(){
  if(this.eG)return this.eG;const app=this.input.app,g=app.game,G=this.eG=Object.create(g),dyn=new THREE.Group(),me={alive:true,id:-9,local:true,rpos:new THREE.Vector3(),pos:new THREE.Vector3(),car:-1,stun:0,eatT:0};this.scene.add(dyn);
  const own=o=>{for(const k in o)Object.defineProperty(G,k,{value:o[k],writable:true,configurable:true,enumerable:true})},A=Object.create(app,{inputActive:{value:()=>!!app.inter&&!this.dep&&(app.mobile||app.input.locked)}});
  own({t:10,app:A,scene:this.scene,dynamic:dyn,fx:new FX(this.scene),camera:this.camera,list:[],ents:new Map(),me,meIdle:me,myId:-9,gm:'br',bus:{pos:new THREE.Vector3()},cosSprouts:[],dr:null,replay:null,over:false,winnerId:-1,cars:null,finPulse:0,fpv:false,tpK:1,teamMode:false,storm:{r:999,cx:0,cz:0},role:'solo',emoF:null,emoC:null,emoOff:null,filming:false,shopFilm:false,ew:null,ewH:0,eject:[],
   hud:Object.assign(Object.create(app.hud),{toast:m=>app.toast(app.mobile?String(m).replace(/ · press .*$/,''):m)})});
  G.fx.amb.visible=false;G.fx.cam=this.camera;G.viewEnt=()=>G.me;G.requestEmote=(e,on,id)=>{if(on)this.emoMine(id);else this.emoStop('me')};return G},
 // somebody (you: 'me', or one of the crowd) starts. The flat figure of the island steps aside for the one that can dance
 emoPlay(who,id,len){
  const d=EMOTE_BY[id];if(!d)return null;this.emoStop(who);const G=this.emoG(),app=this.input.app,mine=who==='me',P=app.profile,src=mine?{name:P.name,char:P.char,cos:app.cos}:{name:who.name,char:who.char,cos:who.cos||{}};
  const cos={nameColor:src.cos.nameColor,skin:src.cos.skin||'',emote:0,fx:{fr:src.cos.fx&&src.cos.fx.fr||''}},e=G.makeEnt({id:this.eId=(this.eId||100)+1,name:src.name,char:src.char,cos});
  e.drop=null;e.grounded=true;e.wi=-1;e.local=mine;e.spr.name.visible=false;const q={who,e,id};(this.emoL||(this.emoL=[])).push(q);if(mine)G.me=e;this.emoAt(q);
  G.applyEmote(e,id);if(!e.emote){this.emoStop(who);return null}if(len)e.emote.end=Math.min(e.emote.end,G.t+len);
  if(mine)this.heroSprite.visible=this.shadow.visible=false;else{who.plane.visible=false;who.em=q}
  this.emoEars();return q},
 emoOf(who){return (this.emoL||[]).find(q=>q.who===who)},
 emoAt(q){const p=q.who==='me'?this.hero.position:q.who.g.position,c=this.camera.position;q.e.pos.copy(p);q.e.rpos.copy(p);const dx=c.x-p.x,dz=c.z-p.z,l=Math.hypot(dx,dz)||1;q.e.yaw=Math.atan2(-dx/l,-dz/l)},
 emoStop(who){
  const L=this.emoL||[],i=L.findIndex(q=>q.who===who);if(i<0)return;const q=L[i],G=this.eG,e=q.e,mine=who==='me';L.splice(i,1);if(mine&&G.emoF)G.emoFilmEnd();G.clearEmote(e);
  G.dynamic.remove(e.spr.group);for(const o of[e.spr.mat,e.spr.nmat,e.spr.tex])o.dispose();G.list=G.list.filter(o=>o!==e);G.ents.delete(e.id);
  if(mine){G.me=G.meIdle;this.heroSprite.visible=this.shadow.visible=true;this.sq=.3;this.emoTell(0)}else{who.em=null;who.plane.visible=true;who.sq=.3;who.wait=Math.max(who.wait,.6)}},
 emoEnd(){for(const q of[...(this.emoL||[])])this.emoStop(q.who);const G=this.eG;if(G&&G.ew)G.wheelEnd(-1);const A=this.input.app.audio;if(A&&this.earsOn){this.earsOn=false;A.los=this.losK}},
 // the songs are heard from where the island's own camera is, and nothing on the map far below is in the way
 emoEars(){const A=this.input.app.audio;if(!A)return;if(!this.earsOn){this.earsOn=true;this.losK=A.los;A.los=null}const c=this.camera.position;A.listener={x:c.x,y:c.y,z:c.z,yaw:this.camYaw}},
 // ---- you
 emoMine(id){
  if(!this.canEmote())return;if(id==='emote_rich'&&R()<.1)id='emote_rich2';const q=this.emoPlay('me',id);if(!q)return;this.note('islandDance');this.emoTell(1,id);
  // teammates nearly always join in, a stranger one time in ten: the same as in a match
  const h=this.hero.position,mate=EMOTE_BY[id].long||isFilm(EMOTE_BY[id])?null:id;let n=0;for(const c of this.crowd){if(!c.in||c.drop>0||c.em||c.pt||!c.bot||Math.hypot(c.x-h.x,c.z-h.z)>14)continue;if(n<3&&R()<(c.team!==undefined&&c.team===this.team?.95:.10)){c.join={id:mate||pick(SMALL),t:rr(.4,1.5)+n*.15};c.wait=Math.max(c.wait,3);n++}}},
 canEmote(){const app=this.input.app;return !!app.inter&&!this.dep&&!(this.intro>1)&&this.hy<=0},
 // your party sees it too
 emoTell(on,id){const app=this.input.app,n=app.net;if(!app.inter||!app.lobby||!n)return;const m={t:'iemo',on,id:id||'',i:this.myId};if(app.lobby.host)n.broadcast(m);else n.toHost(m)},
 emoHeard(m){const c=this.crowd.find(c=>c.id===m.i&&!c.bot);if(!c||!c.in||this.dep)return;if(m.on&&typeof m.id==='string'&&EMOTE_BY[m.id])this.emoPlay(c,m.id);else this.emoStop(c)},
 // ---- every frame, before the island reads its keys. True while you dance
 emoTick(dt){
  const app=this.input.app;if(!app||!app.inter||this.dep){if((this.emoL||[]).length||this.earsOn)this.emoEnd();return false}
  const G=this.emoG(),I=this.input,mine=this.emoOf('me');G.t+=dt;
  // walking, jumping or throwing ends it. In a match you have to stop it yourself, but nobody is shooting at you here
  if(mine){const s=this.stick;if(s&&Math.hypot(s.x,s.y)>.35||I.down('fwd')||I.down('back')||I.down('left')||I.down('right')||I.pressed('jump'))this.emoStop('me')}
  G.emoteInput(dt);
  // the others: a bot shows off now and then, near enough to be seen
  this.emoW=(this.emoW===undefined?3:this.emoW)-dt;if(this.emoW<=0){this.emoW=rr(2.2,5);const lite=app.settings.lite,h=this.hero.position,L=this.crowd.filter(c=>c.bot&&c.in&&!c.em&&!c.pt&&!c.join&&!(c.drop>0)&&c.h===0&&Math.hypot(c.x-h.x,c.z-h.z)<26);if(L.length&&this.emoL_n()<(lite?1:3))this.emoPlay(pick(L),pick(SMALL),rr(3.5,7))}
  for(const c of this.crowd)if(c.join&&(c.join.t-=dt)<=0){const j=c.join;c.join=null;if(!c.em&&c.in&&!(c.drop>0)&&this.emoL_n()<MAX)this.emoPlay(c,j.id,rr(5,9))}
  return !!this.emoOf('me')},
 emoL_n(){return (this.emoL||[]).length},
 // after the cameras have moved: draw the dancers where they stand
 emoDraw(dt){
  const L=this.emoL||[],G=this.eG;if(!G)return;if(this.earsOn){this.emoEars()}const b=this.lum||1;for(const q of[...L]){const em=q.e.emote;if(!em||G.t>=em.end||q.who!=='me'&&!this.crowd.includes(q.who)){this.emoStop(q.who);continue}this.emoAt(q);if(G.emoF===em)continue;G.updateSprite(q.e,dt,this.camera.position);q.e.spr.mat.color.setRGB(b,b,b);q.e.spr.name.visible=false}
  G.fx.update(dt)},
 // a cutscene emote takes the whole picture, as it does in a match. The countdown stays on top
 emoFilmNow(dt){const G=this.eG,app=this.input.app,on=!!G&&!!this.emoOf('me')&&!this.dep&&!!app.inter&&G.emoFilm(dt);if(!!this.filmN!==!!on){this.filmN=on;if(app.interEl)app.interEl.classList.toggle('film',!!on);if(!on&&G)G.filmOn(false)}return on}
};
