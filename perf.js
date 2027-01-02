// v117: keeping the game fast.
//  - menus: the island is only drawn while you can see it (Lobby tab, party lobby). Every other tab keeps the last picture, which costs nothing
//  - the graphics step down by themselves when a device cannot keep up, in the menu too, and stay there next time (settings.autoQ, off once you pick a preset yourself)
//  - instanced things get their own shadow material: sharing one made the renderer look up its shader again for nearly every object, every frame
import * as THREE from 'three';
import {GFX_PRESETS} from './data.js';
import {slotShot} from './previews.js';
const MAXPX={Low:.8e6,Medium:1.35e6,High:2.2e6,Custom:3e6,Ultra:4.2e6};
const DM=[new THREE.MeshDepthMaterial(),new THREE.MeshDepthMaterial()];
// v129: a see-through material with two sides was set up from scratch twice per object, every frame. Flat unlit things look the same drawn once
export function tuneScene(scene){scene.traverse(o=>{const m=o.material;if(m&&!m.forceSinglePass&&m.transparent&&m.side===2&&m.depthWrite===false&&(m.isMeshBasicMaterial||m.isShaderMaterial))m.forceSinglePass=true;if(o.isInstancedMesh&&(!o.customDepthMaterial||o.customDepthMaterial===DM[0]||o.customDepthMaterial===DM[1]))o.customDepthMaterial=DM[o.instanceColor?1:0]})}
// v129: the place of everything you can see, worked out once per frame. Hidden things (most of the loot, everybody far away, the island while you are in space) are left out until they show up
const UMW=THREE.Object3D.prototype.updateMatrixWorld;
function place(o,force){
 if(!o.visible){if(force||o.matrixAutoUpdate)o._late=true;return}
 if(o._late){o._late=false;force=true}
 if(o.updateMatrixWorld!==UMW){o.updateMatrixWorld(force);return}
 if(o.matrixAutoUpdate)o.updateMatrix();
 if(o.matrixWorldNeedsUpdate||force){if(o.matrixWorldAutoUpdate){if(o.parent===null)o.matrixWorld.copy(o.matrix);else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)}o.matrixWorldNeedsUpdate=false;force=true}
 const C=o.children;for(let i=0,l=C.length;i<l;i++)place(C[i],force)}
export const placeWorld=scene=>place(scene,false);
// v134: no more freezes when something new shows up. The first picture with a new kind of surface used to wait until the graphics card had built its program (50 to 300 ms).
// Now the thing is left out for the few pictures that takes, and the card builds it in the background.
// live(): the scene this is for, or null (menus, films and covered screens draw everything at once, as before)
export function lateShaders(r,live){
 if(!r.extensions.has('KHR_parallel_shader_compile'))return;
 const draw=r.renderBufferDirect,render=r.render,seen=new WeakMap(),q=[];let sc=null,rt=null,tag=0;const rts=new Map();
 const kind=o=>(o.isInstancedMesh?1:0)|(o.instanceColor?2:0)|(o.isSkinnedMesh?4:0)|(o.receiveShadow?8:0)|(o.isPoints?16:0)|(o.isLine?32:0)|(o.isSprite?64:0)|(o.geometry&&o.geometry.morphAttributes&&o.geometry.morphAttributes.position?128:0)|(o.geometry&&o.geometry.attributes.color?256:0)|(o.geometry&&o.geometry.attributes.color&&o.geometry.attributes.color.itemSize===4?512:0);
 r.renderBufferDirect=function(cam,scene,geo,mat,o,group){
  if(scene!==null&&scene===sc&&!mat.isShadowMaterial){const k=kind(o)+tag*1024;let m=seen.get(mat);if(!m)seen.set(mat,m=new Map());const v=m.get(k);
   if(v===undefined&&!m.size){const P=r.properties.get(mat).currentProgram;if(P&&P.isReady()){m.set(k,{w:0});draw.call(this,cam,scene,geo,mat,o,group);return}}   // prepared while the screen was covered
   if(v===undefined){m.set(k,{w:1,t:performance.now()});q.push([o,mat,m,k,rt]);r.lateN=(r.lateN||0)+1;return}
   if(v.w){const P=r.properties.get(mat).currentProgram;if(P&&!P.isReady()&&performance.now()-v.t<1500||!P&&performance.now()-v.t<400){r.lateN++;return}v.w=0}}
  draw.call(this,cam,scene,geo,mat,o,group)};
 const fake={isScene:false,traverseVisible(){},traverse(f){for(const a of this.L)f({isMesh:true,__proto__:a[0],material:a[1]})},L:[]};
 r.ahead=null;   // something that is not in the scene yet: its programs are made in the background
 r.render=function(scene,cam){
  const a=sc,b=rt,c=tag;sc=live()===scene?scene:null;
  if(sc){if(r.ahead){const o=r.ahead;r.ahead=null;try{r.compile(o,cam,scene)}catch(e){console.warn(e)}}rt=r.getRenderTarget();const key=rt?rt.texture.colorSpace+rt.texture.type+rt.samples:'s';tag=rts.get(key);if(tag===undefined)rts.set(key,tag=rts.size);
   if(q.length){const L=[];for(let i=q.length-1;i>=0;i--){const e=q[i],t=e[4]===rt;if(t){L.push(e);q.splice(i,1)}}if(L.length){fake.L=L;try{r.compile(fake,cam,scene)}catch(e){console.warn(e)}fake.L=[]}}}
  try{render.call(this,scene,cam)}finally{sc=a;rt=b;tag=c}}}
const still=()=>{};
export const pixelCap=(q,w,h)=>Math.sqrt((MAXPX[q]||2.2e6)/Math.max(1,w*h));
// what a slow device gets, step by step
const STEPS=[['High',{shadowRate:2}],['Medium',{scale:90,particles:'Medium',dist:'Medium'}],['Low',{scale:90,particles:'Medium',dist:'Medium'}],['Low',{scale:70,particles:'Low',dist:'Near',lite:1}],['Low',{scale:52,particles:'Low',dist:'Near',lite:2,targetFps:30,fpsCap:30}]];
export const perfMethods={
 // v129: goes through a picture without drawing it: the graphics card gets all its programs to prepare, in the background, instead of one after another in the middle of the first frame
 dryRun(fn){const r=this.renderer,g=this.game,sb=g.skyBake,own=Object.prototype.hasOwnProperty.call(r,'render'),real=r.render;if(this.gfxDown||r.xr&&r.xr.isPresenting)return;
  r.render=(s,c)=>{const t=s.traverse;s.traverse=s.traverseVisible;try{r.compile(s,c)}finally{if(t===THREE.Object3D.prototype.traverse)delete s.traverse;else s.traverse=t}};if(sb){sb.tick=still;sb.updateEnv=still}
  try{fn()}catch(e){console.warn('dry run',e)}finally{if(own)r.render=real;else delete r.render;if(sb){delete sb.tick;delete sb.updateEnv}r.setRenderTarget(null);r.autoClear=true;if(g.post)g.post.havePrev=false}},
 gfxReady(){for(const p of this.renderer.info.programs)if(p.isReady&&!p.isReady())return false;return true},
 // called while something covers the screen; then() runs once the new scene is prepared and moves smoothly (or after a few seconds at most)
 settle(then){
  const g=this.game,t0=performance.now(),id=this.settleId=(this.settleId||0)+1;this.warming=t0;
  const draw=()=>{if(this.playing&&g.running){const c=g.cw,D=c&&c.draw;if(D)c.draw=null;try{g.render(0)}finally{if(D&&g.cw===c)c.draw=D}}else if(this.inter||this.boarding)this.starter.render(0);else if(g.worldBuilt)g.renderMenu(0)};
  this.dryRun(draw);
  const frames=()=>{let l=performance.now(),n=0,ok=0,done=0;const end=()=>{if(!done){done=1;then()}},t1=l,f=()=>{if(done)return;const t=performance.now(),d=t-l;l=t;n++;ok=d<55?ok+1:0;if(n>=3&&ok>=2||t-t1>900&&n>=3)end();else requestAnimationFrame(f)};requestAnimationFrame(f);setTimeout(end,1600)};
  const wait=()=>{if(id!==this.settleId){frames();return}if(this.gfxReady()||performance.now()-t0>2600){this.warming=0;frames()}else setTimeout(wait,24)};setTimeout(wait,0)},
 // what a match needs later is made in the lobby, a few milliseconds at a time
 *lobbyWork(){
  this.dryRun(()=>{this.starter.render(0);this.starter.hide()});this.still=0;yield;
  if(!this.hud.mapImg){const h=this.hud,it=h.mapIt||(h.mapIt=h.mapSteps());while(!h.mapImg&&!it.next().done)yield}
  if(!this.game.filmS&&!this.game.filmBad){this.dryRun(()=>this.game.film());const F=this.game.filmS;yield;if(F){for(const n of['rt','ref','a1','a2','c1','c2'])if(F[n])F[n].dispose();F.w=0}}yield;
  try{slotShot({k:'w',w:1,r:0})}catch(e){}},
 lobbyIdle(){if(this.lwOff)return;const later=ms=>setTimeout(()=>this.lobbyIdle(),ms);
  if(this.playing||this.inter||this.boarding||this.cut||this.swT||document.hidden||this.gfxDown||!(this.screen==='title'||this.screen==='lobby')){later(700);return}
  const it=this.lwIt||(this.lwIt=this.lobbyWork()),t=performance.now();try{do{if(it.next().done){this.lwOff=true;return}}while(performance.now()-t<7)}catch(e){console.warn(e);this.lwOff=true;return}later(performance.now()-t>40?200:14)},
 autoLevel(){const s=this.settings;return s.quality==='High'?0:s.quality==='Medium'?1:s.quality==='Low'?(s.lite?2+s.lite:2):-1},
 // one step lighter. False when there is nothing left to take away, or when you chose the graphics yourself
 stepDown(why){const s=this.settings,l=this.autoLevel();if(s.autoQ===false||l<0||l>=4)return false;const[q,x]=STEPS[l+1];Object.assign(s,GFX_PRESETS[q],{quality:q,autoQ:true,lite:0},x);this.saveSettings();this.dynK=1;this.adBad=0;this.adSlow=0;this.adHold=performance.now()+4000;this.applySettings();if(!why)this.toast('Graphics set to '+(s.lite?'Very low':q)+' to keep the game smooth. You can change this in Settings.');return true},
 // true when this menu frame should be drawn
 menuDraw(now){
  const live=this.screen==='title'||this.screen==='lobby'||this.inter||this.boarding;
  if(!live){if(this.still>1)return false;this.still=(this.still||0)+1;return true}   // twice: the second one has every texture
  this.still=0;const gap=this.inter||this.boarding?0:this.menu30?31:14;if(now-(this.mLast||0)<gap)return false;this.mLast=now;return true},
 // watches the lobby. The first frames after a change are left out, because loading makes them slow
 menuWatch(now){
  if(this.playing||this.cut||document.hidden||!(this.screen==='title'||this.screen==='lobby')){this.mw=null;return}
  const w=this.mw;if(!w||w.s!==this.screen){this.mw={s:this.screen,t:now+1600,n:0,a:0,l:now};return}
  const d=now-w.l;w.l=now;if(now<w.t)return;if(d>400){w.t=now+800;w.n=w.a=0;return}w.n++;w.a+=d;if(w.n<24&&w.a<1500)return;const avg=w.a/w.n;w.n=w.a=0;
  if(avg<=24){w.bad=0;return}w.bad=(w.bad||0)+1;if(w.bad<2)return;w.bad=0;w.t=now+1500;
  if(avg>42&&this.stepDown())return;                                       // under 24 frames a second
  const k=this.dynK||1;if(this.settings.adaptive&&k>.65){this.dynK=Math.max(.65,Math.round((k-.12)*100)/100);this.resize();return}
  if(!this.menu30){this.menu30=true;return}if(avg>42)this.stepDown()}
};
