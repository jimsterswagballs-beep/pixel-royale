import {trailEmit} from './season2.js';
import {finishWeapon} from './cosmetics.js';
import * as THREE from 'three';
import {WEAPONS,ITEMS,RARITY,BAL,clamp,lerp} from './data.js';
import * as W from './world.js';
import {gunSetup,gunPose,casingsUpdate,flashTex} from './gunanim.js';
import {R,HSTAND,HCROUCH,EYE,EYEC,EYES,GRAV,JUMP,WALK,SPRINT,CROUCH,wstat,makeWeaponModel,mat} from './shared.js';
import {makeFloorItem} from './loot.js';
import {CRAWL} from './knock.js';

const DEEP=6,TIRE=26;   // v100: water deeper than DEEP metres tires a swimmer out after about TIRE seconds; then you sink
export const movementMethods={
 readInput(){
  const I=this.input,s=this.settings,me=this.me;
  const active=this.app.inputActive();
  if(!active||me.emote){return {f:0,s:0,jump:false,jumpP:false,sprint:false,crouch:me.crouchState||false,crouchP:false}}
  const q=I.stick;const f=Math.max(-1,Math.min(1,(I.down('fwd')?1:0)-(I.down('back')?1:0)+q.y)),st=Math.max(-1,Math.min(1,(I.down('right')?1:0)-(I.down('left')?1:0)+q.x));
  let sprint=I.down('sprint');if(s.autoSprint&&f>0)sprint=true;
  let crouch;if(s.crouchToggle){if(I.pressed('crouch'))me.crouchState=!me.crouchState;crouch=!!me.crouchState}else crouch=I.down('crouch');
  const crouchP=s.crouchToggle?I.pressed('crouch'):I.pressed('crouch');
  return {f,s:st,jump:I.down('jump'),jumpP:I.pressed('jump'),sprint,crouch,crouchP};
 },
 updateLocal(dt){
  const me=this.me,I=this.input,s=this.settings,v=this.view;const active=this.app.inputActive();
  const leftCar=this.carInCarKeys();   // interact gets out of a car first; swap seat is its own key
  const{dx,dy}=I.takeLook();if(this.dr&&this.dr.cl)this.clShake(dx,dy);
  if(me.duel){me.vel.x=me.vel.z=0;return}   // v74: held still by a duel cutscene
  const cur=me.inv[me.cur];const wd=cur&&cur.k==='w'?wstat(cur.w,cur.r):null;
  if(active){const ads=v.adsK>.05;const ratio=Math.tan(this.camera.fov*Math.PI/360)/Math.tan(s.fov*Math.PI/360);let k=.0022*s.sens*s.camSens*ratio*(ads?(1-v.adsK)+v.adsK*s.adsSens:1);if(me.eatT>0)k*=.3;me.yaw-=dx*k;me.pitch=clamp(me.pitch-dy*k*(s.invertY?-1:1),-1.5,1.5)}
  // climbing in or out: the body follows the animation and nothing else moves it (the host runs it for everyone)
  if(me.carAnim){if(this.role==='client'){this.stepCarAnim(me,dt);this.guestCarTick(me)}return}
  const inp=this.readInput();
  if(me.hid>=0){inp.f=inp.s=0;inp.jump=inp.jumpP=inp.sprint=inp.crouchP=false}
  if(me.knocked){inp.jump=false;inp.jumpP=false;inp.sprint=false;inp.crouch=false;inp.crouchP=false}
  // bus
  if(me.drop==='bus'){
   const atEnd=this.bus.t*this.bus.speed>this.bus.len-25;
   if((active&&inp.jumpP)||atEnd)this.leaveBus(me);
   me.pos.copy(this.bus.pos);this.hud.setBusHint&&0;return}
  me.sprinting=inp.sprint&&inp.f>0&&me.grounded&&!me.crouch&&!me.sliding&&!me.use;
  this.move(me,inp,dt);
  // timers / buffs shown
  if(me.buffT>0)me.buffT-=0;
  // weapon switching
  if(active&&me.drop===null){
   if(!(this.rgS&&I.down('cardmod')))for(let i=0;i<6;i++)if(I.pressed('s'+(i+1)))this.swapTo(me,i);
   if(I.pressed('build'))this.structToggle();
   if(this.building){
    if(I.pressed('next'))this.structCyclePiece(1);if(I.pressed('prev'))this.structCyclePiece(-1);
    if(I.pressed('rotate'))this.bstate.rot^=1;
    if(I.pressed('matcycle'))this.structCycleMat();
    if(I.pressed('fire'))this.structPlace();
   }else{
    if(I.pressed('next'))this.cycleSlot(me,1);if(I.pressed('prev'))this.cycleSlot(me,-1);
   }
   if(!me.knocked&&I.pressed('ab1'))this.useAbility(me,0);if(!me.knocked&&I.pressed('ab2'))this.useAbility(me,1);if(!me.knocked&&I.pressed('ab3'))this.useAbility(me,2);if(I.pressed('kidhold')&&me.char==='jameson'&&me.alive)this.kidCommand(me);
   if(!me.knocked&&I.pressed('drop'))this.dropCurrent(me);
   if(!me.knocked&&!this.building&&I.pressed('lastw')&&me.lastCur!==undefined&&me.inv[me.lastCur]&&me.lastCur!==me.cur)this.swapTo(me,me.lastCur);
   // interact
   this.updateNearLoot(me);
   // interact: loot on the ground first, otherwise get into the nearest car
   if(I.pressed('interact')&&!leftCar&&!me.knocked&&!me.emote){if(this.near)this.pickupLocal(me,this.near);else if(me.car<0)this.carEnterNearby()}
   if(!this.near){const kp=this.knockPrompt(me)||this.drPrompt(me);this.hud.setPrompt(kp,{})}
   me.holdI=!!I.down('interact')&&!me.knocked;
  }else{this.near=null;me.holdI=false}
  const aimHeld=active&&(s.aimToggle?(I.pressed('aim')?(me.aimState=!me.aimState):me.aimState):I.down('aim'));
  this.tickWeapon(me,{fire:active&&!me.knocked&&!this.building&&I.down('fire'),firePressed:active&&!me.knocked&&!this.building&&I.pressed('fire'),reload:active&&!me.knocked&&!this.building&&I.pressed('reload'),aim:!!aimHeld&&!me.use&&!me.knocked},dt);
  // view recoil recovery
  const firing=this.t-(v.lastShot||-9)<.18;const rec=firing?2.2:9;v.recoilP*=Math.exp(-rec*dt);v.recoilY*=Math.exp(-rec*dt);v.kick*=Math.exp(-14*dt);
  v.adsT=clamp((v.adsT||0)+(me.aiming?1:-1)*dt/.15,0,1);v.adsK=v.adsT*v.adsT*(3-2*v.adsT);
  v.equipK=Math.min(1,v.equipK+dt*4.5);
  me.wi=cur&&cur.k==='w'?cur.w*10+cur.r:-1;
  // flags
  me.flags=this.packFlags(me);
  // sprint trail
  if(me.spicyT>0&&Math.random()<.8)this.fx.emit(me.pos.x+(Math.random()-.5)*.4,me.pos.y+1+Math.random()*.4,me.pos.z+(Math.random()-.5)*.4,(Math.random()-.5)*1.2,1.8+Math.random()*1.5,(Math.random()-.5)*1.2,'#ff7a1a',.45,0);
  if(me.sprinting&&me.cos.trail){if(/^(bp|sh):/.test(String(me.cos.trail))){if(Math.random()<.7)trailEmit(this.fx,me.pos,me.cos.trail)}else if(Math.random()<.6)this.fx.emit(me.pos.x,me.pos.y+.2,me.pos.z,(Math.random()-.5)*.6,.5,(Math.random()-.5)*.6,me.cos.trail,.6,0)}
 },
 leaveBus(e){if(e.drop!=='bus')return;e.drop='free';e.pos.copy(this.bus.pos);e.vel.set(this.bus.dx*this.bus.speed*.6,-2,this.bus.dz*this.bus.speed*.6);e.grounded=false;e.spawnT=this.t},
 move(e,inp,dt){
  if(e.car>=0||e.carAnim){if(e.tire>0)e.tire=Math.max(0,e.tire-dt*6);e.sinkT=0;return}   // in a car, or climbing in or out: the car or the animation moves the body, not the legs
  if(!e.alive||e.drop==='bus')return;
  for(const k of ['stun','slip','dance','dazed','eatT','buffT','auraT','cloakT','coldT','slowT','cookT','energyT','spicyT','sporeT'])if(e[k]>0)e[k]=Math.max(0,e[k]-dt);
  for(let i=0;i<3;i++)if(e.cd[i]>0)e.cd[i]-=dt;
  if(e.drop){this.moveDrop(e,inp,dt);return}
  const P=e.pos,V=e.vel;
  const stunned=e.stun>0||!!e.emote||e.slip>0||e.dance>0||e.eatT>0;
  const h=(e.crouch||e.sliding)?HCROUCH:HSTAND;
  let gnd=W.groundAt(P.x,P.z,P.y,R),swim=false;
  // v95: swimming. surf is where your feet are when you float; below it you are under water and come up by yourself, unless you hold crouch to dive
  const surf=W.FLOOD.y-.9;let sub=false;
  if(gnd<surf){const floor=gnd;gnd=surf;swim=P.y<=surf+.15;if(swim&&!e.dash&&!e.grap){const top=W.ceilingAt(P.x,P.z,P.y+h,R)-h,lim=Math.min(surf,top),deep=!e.bot&&floor<W.FLOOD.y-DEEP,spent=!e.bot&&e.tire>=TIRE,man=!e.bot,go=man&&!stunned&&(inp.f||inp.s),lk=clamp(e.pitch,-1.4,1.4);let dive=man&&(inp.crouch||spent)&&!stunned;e.hopT=Math.max(0,(e.hopT||0)-dt);if(!e.bot)e.tire=deep?Math.min(TIRE,(e.tire||0)+dt*(inp.f||inp.s?1:.6)):Math.max(0,(e.tire||0)-dt*3);
    // v106: nobody floats for free. Stop swimming and you sink; under water you go where you look, up or down
    e.sinkT=man&&!go&&!inp.jump?(e.sinkT||0)+dt:0;const deepIn=P.y<lim-.12;let vy=0;
    if(man&&!dive&&!inp.jump&&!spent){if(go&&(deepIn||lk<-.45&&inp.f>0))vy=Math.sin(lk)*inp.f*(inp.sprint?6.4:5)-(Math.abs(lk)<.12&&deepIn?.25:0);else if(e.sinkT>.7)vy=-Math.min(1.25,(e.sinkT-.7)*1.6);else if(deepIn)vy=-.2;if(vy<-.01||deepIn){sub=true;P.y=clamp(P.y+vy*dt,floor,lim);V.y=0;gnd=P.y;if(P.y>=surf-.05&&vy>=0)sub=false}}
    else if(dive||P.y<lim-.12||surf>top){sub=true;P.y=dive?Math.max(floor,P.y-(spent&&!inp.crouch?(inp.jump?.35:1.15):3.6)*dt):Math.min(lim,P.y+(inp.jump?4.6:2.6)*dt);if(P.y<floor)P.y=floor;V.y=0;if(!dive&&P.y>=surf-.05)sub=false;else gnd=P.y}}}
  if((swim||W.FLOOD.y-P.y>.7)&&!e.car&&this.floodPull){const q=this.floodPull(P.x,P.z);if(q){const k=(swim?3.4:1.5);V.x+=q[0]*k*dt*4;V.z+=q[1]*k*dt*4;P.x+=q[0]*k*dt;P.z+=q[1]*k*dt}}
  if(!swim){e.sinkT=0;if(e.tire>0&&(e.bot||W.groundAt(P.x,P.z,P.y,R)>surf-.4))e.tire=Math.max(0,e.tire-dt*6)}   // rest on something solid: a hop out of the water does not count
  e.swim=swim;const wade=!swim&&W.FLOOD.y-P.y>.35;
  const wasG=e.grounded;const onG=P.y<=gnd+.07&&V.y<=.5;e.grounded=onG;
  let hs=Math.hypot(V.x,V.z);
  // slide
  if(!stunned&&inp.crouchP&&onG&&!e.sliding&&hs>6.2&&!swim&&!e.dash){e.sliding=true;e.slideT=0;e.slideAir=0;const k=Math.min(1.2,15/hs);V.x*=k;V.z*=k;this.audio.play('slide',e.pos,e.char==='chillguy'?.6*BAL.chill.quiet.stepVol:.6)}
  if(e.sliding){e.slideAir=onG?0:(e.slideAir||0)+dt;e.slideT+=dt;if(!inp.crouch||hs<3||e.slideAir>.3||stunned||swim)e.sliding=false}
  e.crouch=inp.crouch&&!e.sliding&&onG&&!stunned&&!swim;
  // wish
  const sy=Math.sin(e.yaw),cy=Math.cos(e.yaw);
  let f=stunned?0:inp.f,sd=stunned?0:inp.s;
  let wx=-sy*f+cy*sd,wz=-cy*f-sy*sd;const wl=Math.hypot(wx,wz);if(wl>1){wx/=wl;wz/=wl}
  let sp=WALK;const spr=inp.sprint&&f>0&&!e.crouch&&!e.sliding&&!e.use&&!swim&&!(e.cookT>0);
  if(spr)sp=SPRINT;if(e.crouch)sp=CROUCH;if(e.knocked)sp=CRAWL;if(e.buffT>0)sp*=1.15;if(e.rg)sp*=this.rgMul(e,'speed');if(this.evOn('speed'))sp*=1.55;else if(this.evOn('tiny'))sp*=1.12;if(e.coldT>0)sp*=BAL.chill.cold.speedMul;if(e.slowT>0)sp*=1-(e.slowK||.4);if(e.cookT>0)sp*=BAL.jay.kitchen.moveMul;if(e.energyT>0)sp*=1.25;if(e.use)sp*=.5;if(swim)sp*=sub?(e.bot?.62:(inp.sprint?.86:.7)*Math.max(.35,Math.cos(clamp(e.pitch,-1.4,1.4)))):.55;else if(wade)sp*=.8;if(e.dazed>0)sp*=.55;if(e.cdef.id==='zach')sp*=1;if(e.botSpeed)sp*=e.botSpeed;
  e.sprinting=spr&&wl>.1&&onG;
  let justJumped=false;
  // grapple
  if(onG)e.airJ=0;else if(e.rg&&inp.jumpP&&(e.airJ||0)<((e.rg.air||0)+(e.rg.e_jump||0))&&!stunned&&!e.grap&&!e.dash&&!swim&&!e.drop&&!e.knocked){e.airJ=(e.airJ||0)+1;V.y=JUMP*this.rgMul(e,'jump');this.fx.ring(P,1.2,'#dff4ff',.3);if(e.local)this.audio.play('jump',null,.6)}
  if(e.grap){const g=e.grap;const gx=g.x-P.x,gy=g.y-(P.y+1),gz=g.z-P.z,gd=Math.hypot(gx,gy,gz);g.t+=dt;V.set(gx/gd*38,gy/gd*38,gz/gd*38);if(gd<3||g.t>2.4){e.grap=null;V.multiplyScalar(.45)}e.grounded=false}
  else if(e.dash){const d=e.dash;V.x=d.vx;V.z=d.vz;d.t-=dt;if((d.kind==='bite'||d.kind==='strike')&&this.findBiteTarget(e,1.9))d.t=0;if(d.t<=0){e.dash=null;V.x*=.25;V.z*=.25;if(d.end)d.end.call(this,e)}}
  else if(e.sliding){
   const[gx,gz]=W.slope(P.x,P.z);V.x+=-gx*30*dt;V.z+=-gz*30*dt;hs=Math.hypot(V.x,V.z);
   const sm=Math.hypot(gx,gz);const down=hs>.1?(V.x*-gx+V.z*-gz)/(hs*(sm+1e-4)):0;
   let fr=5.2-34*Math.max(0,down)*sm;const nh=Math.max(0,Math.min(25,hs-fr*dt));if(hs>.01){V.x*=nh/hs;V.z*=nh/hs}
   if(wl>.1){V.x+=(wx*nh-V.x)*Math.min(1,dt*1.1);V.z+=(wz*nh-V.z)*Math.min(1,dt*1.1)}
   if(inp.jumpP&&onG){V.y=JUMP*.95;V.x*=1.08;V.z*=1.08;e.sliding=false;justJumped=true;this.audio.play('jump',e.pos,.6)}
  }
  else if(e.slip>0){const k=Math.exp(-1.6*dt);V.x*=k;V.z*=k}
  else if(onG){
   const tx=wx*sp,tz=wz*sp;let ax=tx-V.x,az=tz-V.z;const al=Math.hypot(ax,az),md=(wl>.05?85:70)*dt;if(al>md){ax*=md/al;az*=md/al}V.x+=ax;V.z+=az;
   if(inp.jump&&!stunned&&!e.use&&!sub&&!(swim&&!e.bot&&e.hopT>0)){if(swim)e.hopT=1.1;V.y=(JUMP+(e.sprinting?.5:0))*(e.rg?this.rgMul(e,'jump'):1);e.airJ=0;justJumped=true;e.grounded=false;e.airCap=Math.max(sp,Math.hypot(V.x,V.z));if(e.local)this.audio.play('jump',null,.5)}
   else e.airCap=Math.hypot(V.x,V.z);
  }else if(!e.grap){
   if(wl>.05){const ac=this.bz?64:14;V.x+=wx*ac*dt;V.z+=wz*ac*dt;const hh=Math.hypot(V.x,V.z),cap=Math.max(sp,e.airCap||sp);if(hh>cap){V.x*=cap/hh;V.z*=cap/hh}}
  }
  if(e.sliding&&justJumped)e.sliding=false;
  // horizontal collision
  const sp2=Math.hypot(V.x,V.z),n=Math.max(1,Math.ceil(sp2*dt/.35));const sx=V.x*dt/n,sz=V.z*dt/n;
  for(let i=0;i<n;i++){
   if(sx!==0){if(!W.blocked(P.x+sx,P.y,P.z,R,h))P.x+=sx;else V.x*=.2}
   if(sz!==0){if(!W.blocked(P.x,P.y,P.z+sz,R,h))P.z+=sz;else V.z*=.2}}
  W.pushOutCircles(e,R,h);
  const rr=Math.hypot(P.x,P.z);if(rr>W.HALF-8){const k=(W.HALF-8)/rr;P.x*=k;P.z*=k}
  // jetpack: holding jump in the air thrusts up until the fuel runs out
  if(e.jetFuel>0&&inp.jump&&!onG&&!e.grap&&!swim&&!e.dash){V.y=Math.min(V.y+(GRAV+30)*dt,11);e.jetFuel=Math.max(0,e.jetFuel-dt);if(e.local&&Math.random()<.8)this.fx.emit(P.x,P.y+.2,P.z,(Math.random()-.5)*.5,-2,(Math.random()-.5)*.5,'#ffb347',.3,0)}
  // vertical
  let ng=W.groundAt(P.x,P.z,P.y,R);if(sub)ng=Math.max(ng,P.y);else if(ng<surf)ng=surf;
  if(e.grap){P.y+=V.y*dt;if(P.y<ng)P.y=ng;e.grounded=false}
  else if(V.y>0||justJumped){P.y+=V.y*dt;V.y-=GRAV*(this.evOn('lowg')?.32:1)*dt;if(P.y<ng)P.y=ng;const c=W.ceilingAt(P.x,P.z,P.y+h,R);if(P.y+h>c){P.y=c-h;V.y=Math.min(V.y,0)}e.grounded=false}
  else{
   V.y-=GRAV*(swim?.3:this.evOn('lowg')?.32:1)*dt;P.y+=V.y*dt;
   if(P.y<=ng){const imp=-V.y;P.y=ng;V.y=0;e.grounded=true;if(!wasG&&imp>5)this.onLand(e,imp)}
   else if(wasG&&P.y-ng<.5&&V.y<=0&&!e.dash){P.y=ng;V.y=0;e.grounded=true}
   else e.grounded=false}
  // footsteps
  if(e.grounded&&!e.sliding&&sp2>3&&!swim){e.stepD=(e.stepD||0)+sp2*dt;if(e.stepD>2.2){e.stepD=0;const dd=Math.hypot(e.pos.x-this.camera.position.x,e.pos.z-this.camera.position.z),q=e.char==='chillguy';if(dd<(q?BAL.chill.quiet.stepRange:35))this.audio.play('step',e.pos,(e.crouch?.3:.7)*(q?BAL.chill.quiet.stepVol:1))}}
  if(!e.local)e.crouchState=e.crouch;
 },
 onLand(e,imp){e.landT=.18;if(e.local){this.view.kick=Math.min(1,imp/20);if(imp>10)this.view.shake=Math.min(.5,this.view.shake+.2)}
  // fall damage (v40): a hard landing hurts. Under 13 m/s is free (about a 9 m drop); each m/s over costs 4 hp, up to 90.
  // Water and your own ground slam are safe. Glider landings never reach here, they are slow.
  const ps=e.padSafe;e.padSafe=0;if(!e.slamming&&!e.swim&&imp>(ps?31:13))this.damage(e,Math.min(90,(imp-13)*4),null,-27,false,[e.pos.x,e.pos.y+1,e.pos.z]);
  if(e.slamming){e.slamming=false;this.slamLand(e)}else if(imp>7){const dd=e.pos.distanceTo(this.camera.position),q=e.char==='chillguy';if(dd<(q?BAL.chill.quiet.stepRange:40))this.audio.play('step',e.pos,q?.9*BAL.chill.quiet.stepVol:.9)}},
 moveDrop(e,inp,dt){
  const P=e.pos,V=e.vel;const gnd=W.groundAt(P.x,P.z,P.y,R);const alt=P.y-gnd;
  const sy=Math.sin(e.yaw),cy=Math.cos(e.yaw);let wx=-sy*inp.f+cy*inp.s,wz=-cy*inp.f-sy*inp.s;const wl=Math.hypot(wx,wz);if(wl>1){wx/=wl;wz/=wl}
  const wind=this.windV||{x:0,z:0};                 // the weather pushes falling and gliding players (weather.js)
  if(e.drop==='free'){
   // freefall: dive by looking down and moving forward. The glider opens by itself below 95 m, or early with Jump.
   const dive=inp.f>0&&e.pitch<-.3;const vyT=dive?-62:-40,hsT=dive?24:15;
   V.y+=(vyT-V.y)*Math.min(1,dt*1.8);
   V.x+=(wx*hsT+wind.x*.4-V.x)*Math.min(1,dt*1.5);V.z+=(wz*hsT+wind.z*.4-V.z)*Math.min(1,dt*1.5);
   if(alt<95||(inp.jumpP&&alt<170&&e.spawnT+1<this.t)){e.drop='glide';e.dive=false;e.diveT=0;if(e.local)this.audio.play('ab',null,.4)}
  }else{
   // gliding. Crouch dives: the canopy folds and you fall fast and forward. Jump redeploys it (it opens and slows you).
   // Near the ground a dive always redeploys, so you can't fall into the ground by accident.
   if(e.dive){
    e.diveT=(e.diveT||0)+dt;
    if(alt<22||(inp.jumpP&&e.diveT>.35)){e.dive=false;e.diveT=0;V.y=Math.max(V.y,-4);if(e.local){this.audio.play('ab',null,.4);this.view.kick=.4}}
   }else if(inp.crouchP&&alt>26){e.dive=true;e.diveT=0;if(e.local)this.audio.play('step',null,.6)}
   if(e.dive){
    V.y+=(-30-V.y)*Math.min(1,dt*2.5);const hsT=20;V.x+=(wx*hsT+wind.x*.3-V.x)*Math.min(1,dt*2);V.z+=(wz*hsT+wind.z*.3-V.z)*Math.min(1,dt*2)
   }else{
    V.y+=(-7.5-V.y)*Math.min(1,dt*2.5);const hsT=inp.f>0?14:9;V.x+=(wx*hsT+wind.x-V.x)*Math.min(1,dt*2);V.z+=(wz*hsT+wind.z-V.z)*Math.min(1,dt*2)}
  }
  P.x+=V.x*dt;P.z+=V.z*dt;P.y+=V.y*dt;
  const rr=Math.hypot(P.x,P.z);if(rr>W.HALF-8){const k=(W.HALF-8)/rr;P.x*=k;P.z*=k}
  const g2=W.groundAt(P.x,P.z,P.y,R);if(P.y<=g2+.02){P.y=g2;V.set(V.x*.2,0,V.z*.2);e.drop=null;e.dive=false;e.grounded=true;e.landT=.25;e.airCap=0;if(e.local){this.view.kick=.8;this.audio.play('step',null,1)}}
 },
 applyStatusLocal(e,st){
  switch(st.s){
   case'launch':e.padSafe=1;e.vel.set(st.vx||0,st.vy||20,st.vz||0);e.grounded=false;e.sliding=false;e.airCap=Math.max(9,Math.hypot(st.vx||0,st.vz||0));if(e.local)this.audio.play('pad');break;
   case'rag':e.vel.x+=st.vx||0;e.vel.y+=st.vy||0;e.vel.z+=st.vz||0;e.grounded=false;e.sliding=false;e.ragT=1.6;e.ragW=st.w||10;break;   // thrown by a car: tumbles through the air
   case'warp':e.pos.set(st.x,st.y,st.z);e.vel.set(0,0,0);e.grounded=false;if(e.tgt){e.tgt.x=st.x;e.tgt.y=st.y;e.tgt.z=st.z}break;   // v68: moved out of a wall that appeared
   case'kb':e.vel.x+=st.vx||0;e.vel.y+=st.vy||0;e.vel.z+=st.vz||0;if((st.vy||0)>0){e.grounded=false}e.sliding=false;break;
   case'slip':e.slip=st.t||1.5;e.sliding=false;e.use=null;if(e.local)this.audio.play('slip');break;
   case'dance':e.dance=st.t||3;e.use=null;break;
   case'ink':e.inkEnd=this.t+(st.t||4);break;
   case'daze':e.dazed=st.t||1;break;
   case'stun':e.stun=st.t||.5;break;
   case'slow':e.slowT=st.t||1.5;e.slowK=st.f||.4;break;
   case'reveal':e.cloakT=0;break;
  }
 },
 positionFPS(dt){
  const me=this.me,v=this.view,s=this.settings,cam=this.camera;
  const sp=Math.hypot(me.vel.x,me.vel.z);
  const te=me.sliding?EYES:me.crouch?EYEC:EYE;v.eye=lerp(v.eye,te,1-Math.exp(-14*dt));
  if(me.grounded&&!me.sliding)v.bobT+=sp*dt*(me.sprinting?1.5:1.25);
  const bob=me.grounded&&!me.sliding?Math.sin(v.bobT*2)*.045*s.bob*Math.min(1,sp/7):0,bobX=me.grounded&&!me.sliding?Math.cos(v.bobT)*.03*s.bob*Math.min(1,sp/7):0;
  v.shake=Math.max(0,v.shake-dt*2.2);const sh=v.shake*v.shake*.14*s.shake;
  const yaw=me.yaw+v.recoilY+(Math.random()-.5)*sh,pitch=me.pitch+v.recoilP+(Math.random()-.5)*sh;
  let roll=(me.sliding?-.06:0)+(this.input.down('right')?-.018:0)+(this.input.down('left')?.018:0);if(me.drop==='free')roll*=0;
  // v105: in the water the view goes with the strokes: a pull forward, a glide, and a roll; in a panic it thrashes
  let sx=0,sy=0,sp2=0;{const w=me.swim&&me.alive&&!me.drop?1:0;v.swK=(v.swK||0)+(w-(v.swK||0))*Math.min(1,dt*5);if(v.swK>.01){const p=me.panic||0,go=Math.min(1,sp/3),q=me.swP||0,g=Math.min(1,q),t=this.t;roll+=(Math.sin(t*1.3)*.03+Math.sin(me.swN?Math.PI*g:-Math.PI*g)*.055*go+Math.sin(t*9)*.10*p)*v.swK;sy=(Math.sin(t*1.7)*.05*(1-go*.5)+(-.10*Math.sin(Math.PI*g)+.04)*go+Math.sin(t*11)*.05*p)*v.swK;sx=Math.sin(t*7)*.05*p*v.swK;sp2=(-.035*Math.sin(Math.PI*g)*go+p*(.10+Math.sin(t*6)*.05))*v.swK}}
  v.roll=lerp(v.roll,roll,1-Math.exp(-10*dt));
  if(me.drop==='bus'){const b=this.bus;cam.position.set(b.pos.x-b.dx*26,b.pos.y+10,b.pos.z-b.dz*26)}
  else cam.position.set(me.pos.x+(bobX+sx)*Math.cos(yaw),me.pos.y+v.eye-v.kick*.08+bob+sy,me.pos.z-bobX*Math.sin(yaw));
  cam.rotation.set(clamp(pitch+sp2,-1.55,1.55),yaw,v.roll,'YXZ');
  const cur=me.inv[me.cur];const wd=cur&&cur.k==='w'?wstat(cur.w,cur.r):null;const z=wd&&wd.zoom>1?wd.zoom:1.0;
  let fov=s.fov+(me.sprinting?5:0)+(me.sliding?7:0)+(me.drop==='free'?10:0);
  const adsFov=z>1?s.fov/(1+(z-1)*.95):s.fov*.8;fov=lerp(fov,adsFov,v.adsK);
  cam.fov=lerp(cam.fov,fov,1-Math.exp(-18*dt));
  this.hud.scope=z>=3&&v.adsK>.85&&!me.use;
 },
 updateViewmodel(dt){
  const me=this.me,v=this.view,cur=me.inv[me.cur];const sp=Math.hypot(me.vel.x,me.vel.z);
  let key=cur?(cur.k==='w'?'w'+cur.w+'_'+cur.r:'i'+cur.id):'none';
  if(me.eatT>0)key='none';
  if(key!==this.vmKey){this.vmKey=key;if(this.vmModel)this.vmScene.remove(this.vmModel);this.vmModel=null;this.vmA=null;
   if(key!=='none'){let m;if(cur.k==='w'){m=finishWeapon(makeWeaponModel(cur.w,cur.r),cur.w,this.me.cos);m.rotation.y=0}else{m=makeFloorItem(cur);const c0=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());m.position.sub(c0);m.position.z-=.4}
    m.scale.setScalar(.55);m.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m);this.vmTip=bb.min.z;this.vmModel=new THREE.Group();this.vmModel.add(m);this.vmScene.add(this.vmModel);
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(.3,.3),new THREE.MeshBasicMaterial({map:flashTex(),transparent:true,depthWrite:false,side:THREE.DoubleSide}));fl.position.set(0,0,this.vmTip-.05);this.vmFlash=fl;this.vmModel.add(fl);this.vmA=gunSetup(this,this.vmModel,m,cur)}}
  casingsUpdate(this,dt);
  if(!this.vmModel)return;
  const g=this.vmModel,a=v.adsK;v.sway=lerp(v.sway,0,1-Math.exp(-8*dt));
  const bobx=me.grounded&&!me.sliding?Math.cos(v.bobT)*.012*Math.min(1,sp/7):0,boby=me.grounded&&!me.sliding?Math.abs(Math.sin(v.bobT))*.012*Math.min(1,sp/7):0;
  const swi=(v.swK||0)*(v.adsK>.1||v.flash>0?0:1);v.swL=(v.swL||0)+(swi-(v.swL||0))*Math.min(1,dt*7);const swg=Math.sin(Math.PI*Math.min(1,me.swP||0))*Math.min(1,sp/3);   // the weapon dips aside with each stroke, and comes up when you use it
  const lowered=(1-v.equipK)*.35+(me.sprinting?.05:0)+v.swL*(.07+.12*swg);
  g.position.set(lerp(.2,0,a)+bobx,lerp(-.2,-.085,a)-boby-lowered,lerp(-.42,-.3,a)+v.kick*.06+v.recoilKick*.08||0);
  g.rotation.set(v.recoilKick*.07+(me.sprinting?.25:0)+(me.sliding?.15:0),(me.sprinting?.4:0),0-(me.sliding?.15:0)-v.swL*(.25+.55*swg));
  v.recoilKick=(v.recoilKick||0)*Math.exp(-16*dt);
  {const mw=cur&&cur.k==='w'?WEAPONS[cur.w]:null;if(mw&&mw.melee)this.meleePose(g,dt);else{v.mSwing=null;v.mw=0;v.mwS=0;v.mGuard=0;v.mgK=0}}   // v63: melee swing, charge and guard poses
  if(this.vmA)gunPose(this,this.vmA,dt,sp);   // v94: per-weapon animation and hands (gunanim.js)
  if(this.vmFlash){this.vmFlash.visible=v.flash>0;if(v.flash>0){v.flash-=dt;this.vmFlash.rotation.z=Math.random()*6;{const w=cur&&cur.k==='w'?WEAPONS[cur.w]:null;this.vmFlash.scale.setScalar((w&&(w.quiet||w.laser)?.35:w&&w.t==='smg'?.6:w&&(w.t==='sg'||w.t==='ex'||w.t==='sn')?1.35:.9)*(.75+Math.random()*.5))}}}
  const s=this.vmModel.children[0];
  this.vmCam.fov=60;this.vmCam.updateProjectionMatrix();
 },
};
