// Chaos Rising (gamemode, v48): ten kinds of chaos event that come faster as the match goes on, and sometimes two at once,
// plus flare guns that light up an area. The host decides events and damage. Warnings and events are sent so guests see them too.
// Weather lives in weather.js.
import * as THREE from 'three';
import * as W from './world.js';
import {WEAPONS} from './data.js';
import {glyph} from './glyph.js';
import * as NAV from './botnav.js';
import {EV,LASTS} from './chaos2.js';

export const CHAOS_T=12;       // seconds before the first Chaos Rising event (later gaps shrink, see chaosGap)
const FLARE_T=25, FLARE_SLOTS=3;
export const CHAOS_N=30;              // number of event kinds in chaosEvent

// v120: events that last for a while. Every machine counts them down by itself: name, picture, colour, seconds
const LAST={lowg:['Low gravity','ufo','#c9a0ff',12],tiny:['Everybody is tiny','jelly','#ff9ad8',14],speed:['Super speed','foot','#7dff8a',11],vamp:['Vampire time','ogre','#ff5a6a',14],ammo:['Endless ammo','bolt','#ffd23d',14],lava:['The floor is lava','volcano','#ff7a2e',11]};
Object.assign(LAST,LASTS);
const CSS=`#chNow{position:absolute;left:50%;top:calc(17% + 34px);transform:translateX(-50%);display:flex;gap:6px;pointer-events:none}#chNow span{display:flex;align-items:center;gap:6px;padding:4px 12px 4px 8px;border-radius:999px;background:rgba(12,18,44,.78);color:#fff;font:800 13px var(--ui,Arial);box-shadow:inset 0 0 0 1.5px var(--c)}#chNow svg,#chNow img,#chNow i{width:18px;height:18px}#chNow b{color:var(--c);font-variant-numeric:tabular-nums}
#chLava{position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0;transition:opacity .4s;background:linear-gradient(0deg,rgba(255,90,20,.45),transparent 45%)}`;
export const chaosMethods={
 evOn(k){return !!this.chFx&&this.chFx[k]>0},
 chStart(k){this.chFx=this.chFx||{};this.chFx[k]=LAST[k][3];if(!this.chCss){this.chCss=1;const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);const d=document.createElement('div');d.id='chNow';this.hud.root.appendChild(d);const l=document.createElement('div');l.id='chLava';document.body.appendChild(l)}},
 chClear(){this.chFx={};const d=document.getElementById('chNow'),l=document.getElementById('chLava');if(d)d.replaceChildren();if(l)l.style.opacity=0;this.chKey='';for(const e of this.list||[])if(e.spr)e.spr.group.scale.setScalar(1)},
 chTick(dt){const F=this.chFx;if(!F)return;let key='';for(const k in F)if(F[k]>0){F[k]=Math.max(0,F[k]-dt);key+=k+Math.ceil(F[k])}const fx=this.fx,R=Math.random;
  if(key!==this.chKey){this.chKey=key;const d=document.getElementById('chNow');if(d)d.innerHTML=Object.keys(F).filter(k=>F[k]>0).map(k=>`<span style="--c:${LAST[k][2]}">${glyph(LAST[k][1])}${LAST[k][0]}<b>${Math.ceil(F[k])}</b></span>`).join('')}
  const ti=F.tiny>0;if(ti||this.chTiny){const s=ti?.55:1;this.chTiny=ti;if(!this.rgS)for(const e of this.list)if(e.spr)e.spr.group.scale.setScalar(s)}
  const lv=document.getElementById('chLava');if(lv)lv.style.opacity=F.lava>0&&F.lava<8?(this.me.alive&&this.chHot(this.me)?1:.35):0;
  if(F.speed>0&&this.me.alive&&Math.hypot(this.me.vel.x,this.me.vel.z)>5&&R()<dt*20){const P=this.me.pos;fx.emit(P.x+(R()-.5)*.6,P.y+.2,P.z+(R()-.5)*.6,0,.6,0,'#7dff8a',.5,0,.2,0,0,.8)}
  if(F.lava>0&&F.lava<8){const c=this.camera.position;for(let i=0;i<4;i++){const a=R()*6.283,r=3+R()*26,x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r,h=W.H(x,z);if(h>W.FLOOD.y)fx.emit(x,h+.1,z,0,1.5+R()*3,0,R()<.5?'#ff7a2e':'#ffd23d',.9,0,.22+R()*.2,0,0,1)}
   if(this.role!=='client'&&(this.chLv=(this.chLv||0)-dt)<=0){this.chLv=.5;for(const e of this.chaosTargets())if(this.chHot(e)){this.damage(e,e.bot?1.6:3,null,-66,false)}}}},
 // standing on bare ground (not on a floor, a roof, a box or in water)
 chHot(e){return e.grounded!==false&&e.pos.y<W.H(e.pos.x,e.pos.z)+.35&&e.pos.y>W.FLOOD.y-.3&&!(e.car>=0)&&!e.drop},
 // at match start (everyone): weather, timers, flare lights and the night look
 chaosSetup(){
  this.weatherSetup();this.chClear();this.ch2Setup();
  this.chaosT=CHAOS_T;this.chaosQ=[];this.warns=[];this.chaosLast=-1;this.quakeT=0;this.chaosFogT=0;
  if(!this.flareSlots){this.flareSlots=[];for(let i=0;i<FLARE_SLOTS;i++){const light=new THREE.PointLight('#ff8a3d',0,70,1.6);light.visible=false;this.scene.add(light);
   const sp=new THREE.Sprite(new THREE.SpriteMaterial({color:'#ff9a4a',transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.set(6,6,1);sp.visible=false;this.scene.add(sp);
   this.flareSlots.push({light,sp,t:0})}}
  for(const f of this.flareSlots){f.t=0;f.light.intensity=0;f.light.visible=false;f.sp.visible=false}
 },
 // seconds until the next event: 15 s at the start, down to 8 s after about six minutes
 chaosGap(){return Math.max(8,Math.min(15,15-this.t/50))},
 // host: the timers and the queue of delayed hits (warning first, then the hit)
 updateChaos(dt){
  if(!this.running||this.over||!this.chaosQ)return;
  for(let i=this.chaosQ.length-1;i>=0;i--){const q=this.chaosQ[i];q.t-=dt;if(q.t<=0){this.chaosQ.splice(i,1);q.go()}}
  if(this.gm==='chaos'){this.chaosT-=dt;if(this.chaosT<=0){const L=this.ch2?this.ch2.lv:1;this.chaosT=this.chGap=Math.max(7,this.chaosGap()+2-L*.9);this.chaosEvent(this.ch2Pick());
   // after two minutes, a second event sometimes lands on top of the first
   if(L>=5||this.t>120&&Math.random()<Math.min(.6,(this.t-120)/360))this.chaosQ.push({t:2.6,go:()=>this.chaosEvent()})}this.ch2Host(dt)}
  this.wxStrikes(dt);
 },
 // a land spot 8 to 40 m from a random living player (or near the middle of the map)
 spotNearPlayer(){
  const alive=this.list.filter(e=>e.alive&&e.drop!=='bus'&&!e.knocked);
  for(let k=0;k<12&&alive.length;k++){const e=alive[Math.floor(Math.random()*alive.length)];const a=Math.random()*6.283,d=8+Math.random()*32;const x=e.pos.x+Math.cos(a)*d,z=e.pos.z+Math.sin(a)*d;if(W.H(x,z)>2&&Math.hypot(x,z)<W.ISL*.95)return{x,z}}
  return{x:(Math.random()-.5)*W.ISL,z:(Math.random()-.5)*W.ISL};
 },
 // everyone on the island who is not on the bus or riding a car (the targets of knockback-style events)
 chaosTargets(){return this.list.filter(e=>e.alive&&e.drop!=='bus'&&!e.knocked&&!(e.car>=0))},
 // warn everyone now, hit after `warn` seconds
 queueHit(x,z,warn,r,dmg,wid,msg){
  this.emit({k:'chaos',m:msg||'',x,z,r,t:warn});
  this.chaosQ.push({t:warn,go:()=>this.chaosBoom(x,z,r,dmg,wid)});
 },
 chaosBoom(x,z,r,dmg,wid){
  const y=W.H(x,z);
  this.emit({k:'ex',x,y:y+1,z,r,c:wid===-24?'#ff9a3c':'#fff3a0'});
  this.structBlast(x,y,z,r,dmg*.6);this.carBlast(x,y+1,z,r,dmg);
  for(const t of this.list){
   if(!t.alive||t.drop==='bus')continue;
   const d=Math.hypot(t.pos.x-x,t.pos.z-z);if(d>r+1)continue;
   this.damage(t,clamp(dmg*(1-d/(r+1))+dmg*.15,10,dmg),null,wid);
  }
 },
 // one supply drop somewhere in the storm circle
 chaosSupply(){
  const id=this.nextLootId++;const a=Math.random()*6.283,d=Math.random()*Math.max(30,this.storm.r*.6);
  let x=this.storm.cx+Math.cos(a)*d,z=this.storm.cz+Math.sin(a)*d;if(W.H(x,z)<2.5){x=this.storm.cx*.5;z=this.storm.cz*.5}
  this.supplies.push({id,x,z,t0:this.t,y0:160,landed:false,host:true});this.emit({k:'sd',id,x,z,y0:160});
 },
 // one of ten events. The pick never repeats the last one.
 // 0 meteor shower, 1 gale, 2 supply drops, 3 car frenzy, 4 earthquake, 5 trampoline, 6 slippery, 7 dance party, 8 lightning storm, 9 fog bank
 chaosEvent(force){
  let pick=force===undefined?Math.floor(Math.random()*CHAOS_N):force;const lv=this.ch2?this.ch2.lv:1;
  if(force===undefined&&pick===this.chaosLast)pick=(pick+1+Math.floor(Math.random()*(CHAOS_N-1)))%CHAOS_N;
  this.chaosLast=pick;
  if(pick>=20){this.ch2Event(pick);return}
  switch(pick){
   case 0:{ // three meteors, each with its own red warning ring
    this.emit({k:'chaos',e:pick,m:'METEOR SHOWER!'});
    for(let i=0;i<2+lv;i++){const p=this.spotNearPlayer();this.queueHit(p.x,p.z,3+i*.7,7,75,-24,'')}
    break}
   case 1:{ // gale: everyone is blown away at once
    this.emit({k:'chaos',e:pick,m:'Gale force winds!'});
    for(const e of this.chaosTargets()){const a=Math.random()*6.283;this.emit({k:'st',i:e.id,s:'kb',vx:Math.cos(a)*17,vy:6,vz:Math.sin(a)*17},e.id)}
    break}
   case 2:{ // two supply drops
    this.emit({k:'chaos',e:pick,m:'Surprise supply drops!'});
    this.chaosSupply();this.chaosSupply();
    break}
   case 3:{ // five cars
    this.emit({k:'chaos',e:pick,m:'Car frenzy!'});
    for(let i=0;i<5;i++)this.spawnRoadCar();
    break}
   case 4:{ // earthquake: the ground shakes for 4 s and throws everyone about
    this.emit({k:'chaos',e:pick,m:'EARTHQUAKE!',quake:4});
    for(let i=1;i<=8;i++)this.chaosQ.push({t:i*.5,go:()=>{for(const e of this.chaosTargets()){const a=Math.random()*6.283;this.emit({k:'st',i:e.id,s:'kb',vx:Math.cos(a)*4,vy:2.5,vz:Math.sin(a)*4},e.id)}}});
    break}
   case 5:{ // trampoline: everyone is thrown up
    this.emit({k:'chaos',e:pick,m:'Trampoline day!'});
    for(const e of this.chaosTargets())this.emit({k:'st',i:e.id,s:'kb',vx:0,vy:10,vz:0},e.id);
    break}
   case 6:{ // slippery: everyone slides for 4 s
    this.emit({k:'chaos',e:pick,m:'Everything is slippery!'});
    for(const e of this.chaosTargets())this.emit({k:'st',i:e.id,s:'slip',t:4},e.id);
    break}
   case 7:{ // dance party: everyone is made to dance for 3 s
    this.emit({k:'chaos',e:pick,m:'Dance party!'});
    for(const e of this.chaosTargets())this.emit({k:'st',i:e.id,s:'dance',t:3},e.id);
    break}
   case 8:{ // lightning storm: four bolts near players, each with a warning ring
    this.emit({k:'chaos',e:pick,m:'LIGHTNING STORM!'});
    for(let i=0;i<3+lv;i++){const p=this.spotNearPlayer();const warn=2+i*.6;
     this.emit({k:'chaos',m:'',x:p.x,z:p.z,r:3.5,t:warn});
     this.chaosQ.push({t:warn,go:()=>{this.emit({k:'bolt',x:p.x,z:p.z});this.chaosBoom(p.x,p.z,3.5,45,-23)}})}
    break}
   case 9:{ // fog bank: the view closes in for 9 s, for everyone
    this.emit({k:'chaos',e:pick,m:'Fog bank rolling in!',fog:9});
    break}
   case 10:this.emit({k:'chaos',e:pick,m:'Low gravity!',f:'lowg'});for(const e of this.chaosTargets())this.emit({k:'st',i:e.id,s:'kb',vx:0,vy:5,vz:0},e.id);break;
   case 11:this.emit({k:'chaos',e:pick,m:'Everybody shrinks!',f:'tiny'});break;
   case 12:this.emit({k:'chaos',e:pick,m:'Super speed!',f:'speed'});break;
   case 13:this.emit({k:'chaos',e:pick,m:'Vampire time! Damage heals you',f:'vamp'});break;
   case 14:this.emit({k:'chaos',e:pick,m:'Endless ammo!',f:'ammo'});break;
   case 15:this.emit({k:'chaos',e:pick,m:'The floor turns to lava! Get up on something',f:'lava'});break;
   case 16:{ // everybody changes places
    const L=this.chaosTargets().filter(e=>!e.duel);for(let i=L.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[L[i],L[j]]=[L[j],L[i]]}const P=L.map(e=>[e.pos.x,e.pos.y,e.pos.z]);if(L.length<2)break;
    this.emit({k:'chaos',e:pick,m:'Everybody swaps places!'});L.forEach((e,i)=>{const p=P[(i+1)%L.length];e.safeT=Math.max(e.safeT||0,this.t+1.5);this.emit({k:'vfx',t:'warp',x:e.pos.x,y:e.pos.y+1,z:e.pos.z});this.emit({k:'st',i:e.id,s:'warp',x:p[0],y:p[1]+.05,z:p[2]},e.id);if(e.bot){e.pos.set(...p);if(e.ai){e.ai.path=null;e.ai.goal=null;e.ai.enemy=null;e.ai.think=0}}});
    break}
   case 17:{ // guns fall out of the sky, close to people
    this.emit({k:'chaos',e:pick,m:"It's raining weapons!"});const G=WEAPONS.map((w,i)=>[w,i]).filter(([w,i])=>i>0&&!w.xcl&&!w.fungal&&!w.fgm&&!w.melee);
    for(let i=0;i<9;i++)this.chaosQ.push({t:.4+i*.35,go:()=>{const p=this.spotNearPlayer(),q=NAV.nearestWalkable(p.x,p.z,8);if(!q)return;const g=G[Math.floor(Math.random()*G.length)],y=NAV.groundOfCell(q[0],q[1])+.1;this.emit({k:'vfx',t:'warp',x:q[0],y:y+1,z:q[1]});this.spawnLoot({k:'w',w:g[1],r:2+Math.floor(Math.random()*3),mag:g[0].mag},q[0],q[1],y)}});
    break}
   case 18:{ // a carpet of small bombs that walks across a fight
    const p=this.spotNearPlayer(),a=Math.random()*6.283,c=Math.cos(a),s=Math.sin(a);this.emit({k:'chaos',e:pick,m:'Bombing run!'});for(let i=0;i<9;i++)this.queueHit(p.x+c*(i-4)*7,p.z+s*(i-4)*7,2.2+i*.22,5,46,-15,'');
    break}
   case 19:{ // everybody within reach of somebody else is thrown at them
    this.emit({k:'chaos',e:pick,m:'Magnet madness!'});for(let i=0;i<6;i++)this.chaosQ.push({t:.3+i*.45,go:()=>{const L=this.chaosTargets();for(const e of L){let b=null,bd=60;for(const o of L){if(o===e||this.isAlly(e,o))continue;const d=e.pos.distanceTo(o.pos);if(d<bd){bd=d;b=o}}if(b&&bd>3)this.emit({k:'st',i:e.id,s:'kb',vx:(b.pos.x-e.pos.x)/bd*8,vy:2.6,vz:(b.pos.z-e.pos.z)/bd*8},e.id)}}});
    break}
  }
 },
 // flare guns: the flare lands and lights its spot for a while (host sends it, everyone lights it)
 spawnFlare(x,y,z){this.emit({k:'flare',x,y,z})},
 onFlare(ev){
  if(!this.flareSlots)return;
  let s=this.flareSlots.find(f=>f.t<=0)||this.flareSlots.reduce((a,b)=>a.t<b.t?a:b);
  s.t=FLARE_T;s.light.position.set(ev.x,ev.y+1.5,ev.z);s.sp.position.set(ev.x,ev.y+2.5,ev.z);
  s.light.visible=true;s.sp.visible=true;
 },
 // everyone: the announcement, a sky flash, and the side effects of quakes and fog banks
 onChaos(ev){
  if(ev.m){const q=ev.e===undefined?null:EV[ev.e];if(q)this.ch2Show(q[0],q[1],q[2],q[3],'');else this.hud.announce(ev.m,'#ff7ad9');this.audio.play('storm');this.wxFlash=Math.max(this.wxFlash||0,.45)}
  if(ev.quake)this.quakeT=ev.quake;
  if(ev.fog)this.chaosFogT=ev.fog;if(ev.f)this.chStart(ev.f);
  if(ev.r&&ev.t)this.addWarn(ev.x,ev.z,ev.r,ev.t);
 },
 addWarn(x,z,r,t){
  const m=new THREE.Mesh(new THREE.RingGeometry(r-.35,r,48),new THREE.MeshBasicMaterial({color:'#ff4d3d',transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(x,W.H(x,z)+.15,z);this.dynamic.add(m);this.warns=this.warns||[];this.warns.push({m,t,T:t,r});
 },
 // every frame, everywhere: warning rings, flare lights, the earthquake tremble and the fog timer
 updateChaosVis(dt){this.ch2Tick(dt);
  if(this.warns){for(let i=this.warns.length-1;i>=0;i--){const w=this.warns[i];w.t-=dt;const k=1-Math.max(0,w.t)/w.T;w.m.material.opacity=.35+.5*Math.sin(this.t*10)**2*k;
    if(w.t<=0){this.dynamic.remove(w.m);w.m.geometry.dispose();w.m.material.dispose();this.warns.splice(i,1)}}}
  if(this.flareSlots)for(const f of this.flareSlots){if(f.t>0){f.t-=dt;f.light.intensity=3+Math.sin(this.t*17)*.4;if(f.t<=0){f.light.visible=false;f.sp.visible=false;f.light.intensity=0}}}
  if(this.quakeT>0){this.quakeT-=dt;this.view.shake=Math.max(this.view.shake,.7)}
  if(this.chaosFogT>0)this.chaosFogT-=dt;
 },
};

function clamp(v,a,b){return v<a?a:v>b?b:v}
