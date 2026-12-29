// v117: keeping the game fast.
//  - menus: the island is only drawn while you can see it (Lobby tab, party lobby). Every other tab keeps the last picture, which costs nothing
//  - the graphics step down by themselves when a device cannot keep up, in the menu too, and stay there next time (settings.autoQ, off once you pick a preset yourself)
//  - instanced things get their own shadow material: sharing one made the renderer look up its shader again for nearly every object, every frame
import * as THREE from 'three';
import {GFX_PRESETS} from './data.js';
const MAXPX={Low:.8e6,Medium:1.35e6,High:2.2e6,Custom:3e6,Ultra:4.2e6};
const DM=[new THREE.MeshDepthMaterial(),new THREE.MeshDepthMaterial()];
export function tuneScene(scene){scene.traverse(o=>{if(o.isInstancedMesh&&(!o.customDepthMaterial||o.customDepthMaterial===DM[0]||o.customDepthMaterial===DM[1]))o.customDepthMaterial=DM[o.instanceColor?1:0]})}
export const pixelCap=(q,w,h)=>Math.sqrt((MAXPX[q]||2.2e6)/Math.max(1,w*h));
// what a slow device gets, step by step
const STEPS=[['High',{shadowRate:2}],['Medium',{scale:90,particles:'Medium',dist:'Medium'}],['Low',{scale:90,particles:'Medium',dist:'Medium'}],['Low',{scale:70,particles:'Low',dist:'Near',lite:1}],['Low',{scale:52,particles:'Low',dist:'Near',lite:2,targetFps:30,fpsCap:30}]];
export const perfMethods={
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
