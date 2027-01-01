// v108 "Dead Air", the slow part: what makes you wait for something that may never come.
//  silence     every sound stops for a few seconds. Sometimes something is about to happen. Usually not
//  torch       the battery runs down. Shake it to get light back, and be heard
//  habits      the host remembers how you play: hiders find somebody waiting indoors, runners are cut off
//  houses      doors that are open again, chairs that turned round, a television that shows you from behind
//  wardrobes   hide, and hold your breath (crouch) while it is in the room. The torch button opens the slats to look out. Used again, it is riskier
//               Harold and the Broadcast look inside after a while · the Hummer only hears breath · the Neighbour waits at the door for a sound or an eye
//               the Crawler waits above it · the Usher sees an eye in his light · the Announcer comes to the door · the others lose you
//  stalking    most of the time a monster only follows you, and goes
//  names       the broadcast reads out who died, and who is next
//  the fifth   nobody has seen it. There are only its footprints
//  lights out  with three left, everything goes dark
import * as THREE from 'three';
import * as W from './world.js';
import {mulberry32,clamp,lerp} from './data.js';
import {angDiff,artKey} from './shared.js';
import {makeTV,makeMonster} from './monsters.js';
const R=Math.random,D=(a,b,c,d)=>Math.hypot(a-c,b-d);
export const HID_BIT=4194304;
const BATTERY=80,BREATH=9;
export const deadMore={
 // ------------------------------------------------------------------ setup: the same houses for everybody
 dmSetup(){
  const d=this.dr,r=mulberry32(this.seed+1313);Object.assign(d,{bat:1,breath:1,gasp:0,hush:0,hushT:35+R()*30,dead:[],saidT:0,ro:[],props:new Map(),steps:[],fol:null,folT:55+R()*40,boltT:40+R()*50,echo:null,out:0,seenIn:0});
  d.ho=[];for(const b of W.buildings){if(!b.door||b.w<5||b.d<5)continue;const[dx,dz]=b.door,sd=[[Math.abs(dx-b.x0),'w'],[Math.abs(dx-b.x1),'e'],[Math.abs(dz-b.z0),'n'],[Math.abs(dz-b.z1),'s']].sort((p,q)=>p[0]-q[0])[0][1],y=W.groundStatic(b.x,b.z,(b.y0||W.H(b.x,b.z))+1,.3,1);
   const h={b,y,sd,door:{x:sd==='w'?b.x0+.2:sd==='e'?b.x1-.2:dx,z:sd==='n'?b.z0+.2:sd==='s'?b.z1-.2:dz,open:r()<.5},a:0};
   const free=(x,z,q,t)=>x>b.x0+.6&&x<b.x1-.6&&z>b.z0+.6&&z<b.z1-.6&&!W.blockedStatic(x,y+.12,z,q,t,.25)&&Math.abs(W.groundStatic(x,z,y+.6,.2,.6)-y)<.3;
   const wall=q=>{for(let i=0;i<26;i++){const s=r()*4|0,u=.12+r()*.76,x=s===0?b.x0+q:s===1?b.x1-q:lerp(b.x0,b.x1,u),z=s===2?b.z0+q:s===3?b.z1-q:lerp(b.z0,b.z1,u),ry=[Math.PI/2,-Math.PI/2,0,Math.PI][s];if(D(x,z,h.door.x,h.door.z)<2.3||!free(x,z,.45,1.9)||!free(x+Math.sin(ry)*1.1,z+Math.cos(ry)*1.1,.35,1.7))continue;return{x,y,z,ry}}return null};
   if(!(b.floors>1)&&r()<.82)h.ro=wall(.85);if(h.ro){h.ro.id=d.ro.length;d.ro.push(h.ro)}
   for(let i=0;i<20&&!h.ch;i++){const x=lerp(b.x0+1,b.x1-1,r()),z=lerp(b.z0+1,b.z1-1,r());if(free(x,z,.4,1.2)&&D(x,z,h.door.x,h.door.z)>1.8&&(!h.ro||D(x,z,h.ro.x,h.ro.z)>1.6))h.ch={x,y,z,ry:r()*6.28}}
   if(!(b.floors>1)&&r()<.4)h.tv=wall(.95);if(h.tv&&h.ro&&D(h.tv.x,h.tv.z,h.ro.x,h.ro.z)<1.8)h.tv=null;d.ho.push(h)}
  for(const e of this.list){e.hid=-1;e.hab={i:0,r:0,s:0};e.gaspT=0;e.trl=null;e.qui=e.prs=e.hidU=0;e.peek=false}},
 dmClear(d){for(const p of d.props.values())d.g.remove(p.g);if(d.spy){d.spy.rt.dispose();d.spy.m.dispose()}const A=this.audio;if(A&&A.ctx)A.apply();try{speechSynthesis.cancel()}catch(e){}const m=this.me;if(m)m.hid=-1},
 dmHouse(x,z){for(const h of this.dr.ho){const b=h.b;if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)return h}return null},
 // ------------------------------------------------------------------ host
 dmHost(dt){
  const d=this.dr,t=this.t;if((d.hbT=(d.hbT||0)-dt)<0){d.hbT=1;for(const e of this.list){const h=e.hab;if(!e.alive||e.drop||!h)continue;const v=Math.hypot(e.vel.x,e.vel.z),k=.985;h.i=h.i*k+(this.dmHouse(e.pos.x,e.pos.z)?1:0);h.r=h.r*k+(v>7?1:0);h.s=h.s*k+(v<.6?1:0)}}
  // three teams or fewer: nothing on the island gives light any more
  if(!d.out&&t>70&&this.finUnits()<=3&&this.aliveCount()<this.list.length){d.out=t;for(const g of d.gens){g.on=0;g.rest=1e9}this.emit({k:'drx'})}
  // whoever hides: how long, how loud, and who is standing outside
  for(const e of this.list){if(!(e.hid>=0))continue;const o=d.ro[e.hid];if(!e.alive||e.knocked||!o){this.emit({k:'drw',i:e.id,n:-1});e.hid=-1;continue}e.hidT=(e.hidT||0)+dt;if(e.bot&&(t>e.hidEnd&&!d.mon.some(m=>D(m.x,m.z,o.x,o.z)<16)||t>e.hidEnd+14)){this.dmHide(e,-1);continue}
   const quiet=(e.bot?R()<.97:e.crouch)&&!(e.gaspT>t),again=e.hidU||0,lim=Math.max(7,24-Math.min(12,(e.hab?e.hab.i:0)*.2)-6*again);let eye=false;
   for(const m of d.mon){if(m.gone>0||m.stun>0||m.cd>0||m.fo>0||m.out>0||m.cal)continue;const q=D(m.x,m.z,o.x,o.z);
    // his light falls on the slats, and somebody is looking out
    if(m.ty===9){if(e.peek&&m.st!==1&&q<10&&(m.x-o.x)*Math.sin(o.ry)+(m.z-o.z)*Math.cos(o.ry)>0&&Math.abs(angDiff(m.yaw,Math.atan2(o.x-m.x,o.z-m.z)))<.4&&W.losClear(m.x,m.y+1.7,m.z,o.x+Math.sin(o.ry)*.7,o.y+1.5,o.z+Math.cos(o.ry)*.7)){eye=true;if((e.eyeT=(e.eyeT||0)+dt)>1.25&&this.drMay(m,e)){e.eyeT=0;this.dmHide(e,-1);this.dnGo(m,e);break}}continue}
    if(m.ty>3||m.ty===1&&m.st===1||q>4.6||m.ty===0&&e.peek&&this.drWatched(m))continue;
    const looks=m.ty===0||m.ty===2,hit=looks&&e.hidT>lim?R()<dt*.5:!quiet?R()<dt*.55:e.peek&&m.ty>1?R()<dt*.3:looks&&again>0&&R()<dt*.05*again;
    if(hit&&this.drMay(m,e)){this.dmHide(e,-1);this.drGrab(m,e);break}}
   if(!eye)e.eyeT=0}},
 dmHide(e,id){const d=this.dr,o=d&&d.ro[id];if(id===-2){e.gaspT=this.t+3;const p=e.pos;this.drNoise(p.x,p.z,20,e.id);return}if(id===-3||id===-4){e.peek=id===-3&&e.hid>=0;return}e.peek=false;if(id>=0){if(!o||e.knocked||e.drop||D(e.pos.x,e.pos.z,o.x,o.z)>4.2||this.list.some(q=>q!==e&&q.hid===id))return;o.u=(o.u||0)*Math.exp(-(this.t-(o.uT||this.t))/90);e.hidU=o.u;o.u++;o.uT=this.t;e.hid=id;e.hidT=0;e.hidEnd=this.t+9+R()*9}else if(e.hid>=0){const q=d.ro[e.hid];e.hid=-1;if(e.bot&&q){e.pos.x=q.x+Math.sin(q.ry)*1.2;e.pos.z=q.z+Math.cos(q.ry)*1.2}}this.emit({k:'drw',i:e.id,n:e.hid})},
 // where a monster walks when the one it wanted has gone into a wardrobe: to the door of it, and there it listens
 dmSearch(m,dt){const d=this.dr;if(m.ty===1||m.ty>3)return false;let b=null,bd=15;for(const e of this.list)if(e.alive&&e.hid>=0){const o=d.ro[e.hid],q=D(o.x,o.z,m.x,m.z);if(q<bd&&!this.drLit(o.x,o.z)){bd=q;b=o}}if(!b){m.sT=0;return false}
  if((m.sT=(m.sT||0)+dt)>17){m.sT=0;m.gone=.2;return true}const x=b.x+Math.sin(b.ry)*2.1,z=b.z+Math.cos(b.ry)*2.1;if(D(x,z,m.x,m.z)>.6&&!(m.ty===0&&this.drWatched(m)))this.drStep(m,x,z,3.1,dt);else m.sp=0;m.yaw=Math.atan2(b.x-m.x,b.z-m.z);m.st=2;return true},
 // follow, watch, and leave: returns true while it is only doing that
 dmStalk(m,e,q,dt){
  if(m.ty===1||!e)return false;if(m.md===undefined||m.mt!==e.id){m.mt=e.id;m.md=this.dr.nextId===e.id||this.dr.out||R()<this.drWant(e)?0:1;m.mT=16+R()*16}
  if(!m.md)return false;m.mT-=dt;if(m.mT<0){m.md=undefined;m.mt=-1;m.gone=.4;return true}
  const near=m.ty===0?8.5:m.ty===2?15:9;if(m.ty===0){if(q>near)return false;m.yaw=Math.atan2(e.pos.x-m.x,e.pos.z-m.z);m.sp=0;return true}if(q>near+2)return false;if(q<near-3)this.drStep(m,m.x+(m.x-e.pos.x)/q*5,m.z+(m.z-e.pos.z)/q*5,3.4,dt);else{m.yaw=Math.atan2(e.pos.x-m.x,e.pos.z-m.z);m.sp=0}m.st=0;return true},
 // it has learned where you like to be
 dmAmbush(e){const h=e.hab;if(!h||h.i<20||R()<.35)return null;const L=this.dr.ho.filter(o=>{const q=D(o.b.x,o.b.z,e.pos.x,e.pos.z);return o.ch&&q>9&&q<46&&!this.drLit(o.b.x,o.b.z,2)});if(!L.length)return null;const o=L[R()*L.length|0];return{x:o.ch.x,y:o.y,z:o.ch.z}},
 dmNames(){ // for the broadcast: who went since the last one, and who it wants now
  const d=this.dr,lost=d.dead.splice(0).slice(-3),L=this.drPrey();if(!L.length)return{};const hum=L.filter(e=>!e.bot),e=hum.length&&R()<.45?hum[R()*hum.length|0]:L[R()*L.length|0];d.nextId=e.id;for(const m of d.mon)if(m.ty!==1&&R()<.6){m.tgt=e.id;m.md=undefined}return{ls:lost,nx:e.name,ni:e.id}},
 // bots: a wardrobe close by is better than running
 dmBot(e,b,bd){const d=this.dr,ai=e.ai;if(b.ty===1&&b.st===1&&bd<12||bd<6||(ai.roT||0)>this.t)return false;let o=null,od=18;for(const q of d.ro){const l=D(q.x,q.z,e.pos.x,e.pos.z);if(l<od&&!(q.u>0&&this.t-q.uT<60)&&!this.list.some(p=>p.hid===q.id)){od=l;o=q}}if(!o){ai.roT=this.t+3;return false}if(od<2.6){this.dmHide(e,o.id);ai.roT=this.t+45;return true}this.setGoal(e,o.x+Math.sin(o.ry),o.z+Math.cos(o.ry),1.2,'flee');return true},
 // ------------------------------------------------------------------ on your own machine
 dmEvent(ev){const d=this.dr,me=this.me;if(ev.k==='drw'){const e=this.ents.get(ev.i);if(!e)return;const was=e.hid;if(e===me)d.peek=false;e.hid=ev.n;const o=d.ro[ev.n>=0?ev.n:was];if(o){d.snd.at('creak',{x:o.x,y:o.y+1,z:o.z},.8);if(e===me){if(ev.n>=0){me.pos.set(o.x,o.y+.05,o.z);me.vel.set(0,0,0);me.yaw=o.ry+Math.PI;me.pitch=0;d.breath=1}else{me.pos.x=o.x+Math.sin(o.ry)*1.2;me.pos.z=o.z+Math.cos(o.ry)*1.2}}}}
  else if(ev.k==='drx'){d.out=this.t;for(const g of d.gens)g.on=0;d.blk=7;d.bat=Math.min(d.bat,.5);d.txt=['LIGHTS OUT',this.teamMode?'THREE TEAMS LEFT':'THREE OF YOU LEFT'];d.nm=null;d.lie=false;d.typed=0;d.airT=7;d.snd.play&&this.audio.ctx&&this.dmSilence(3.2);this.audio.play('boom',null,.9)}
  else if(ev.k==='drq'){this.dmSilence(3+R()*2)}},
 dmSilence(s){const d=this.dr,A=this.audio;if(!d||d.hush>0||!A.ctx)return;d.hush=s;d.hushT=50+R()*60;A.worldG.gain.cancelScheduledValues(A.ctx.currentTime);A.worldG.gain.setTargetAtTime(.0001,A.ctx.currentTime,.06)},
 dmLoud(){const d=this.dr,A=this.audio;d.hush=0;if(A.ctx){A.worldG.gain.cancelScheduledValues(A.ctx.currentTime);A.worldG.gain.setTargetAtTime(1,A.ctx.currentTime,.05)}},
 dmSay(text){this.mdSay(text,{how:'deep',fx:'glitch',gain:1.5,echo:.5,cap:false})},
 dmTorchKey(){ // the torch button: shake it when it is running out, otherwise switch it
  const d=this.dr,me=this.me;if(!d||!me.alive)return;if(me.hid>=0){d.peek=!d.peek;d.snd.at('creak',me.pos,.25);this.dmAsk(d.peek?-3:-4);return}if(d.torch&&d.bat<.45){if((d.shT||0)>this.t)return;d.shT=this.t+.55;d.bat=Math.min(1,d.bat+.24);d.shk=.4;d.snd.at('rattle',me.pos,1.2);this.view.shake=Math.max(this.view.shake,.35);if(this.role==='client')this.net.toHost({t:'shake'});else this.drNoise(me.pos.x,me.pos.z,26,me.id);return}this.drTorch()},
 dmTick(dt){
  const d=this.dr,me=this.me,t=this.t,I=this.input,cam=this.camera.position,live=me.alive&&!me.drop&&!this.over;if(!d||!d.ho)return;
  // battery
  if(live&&d.torch&&d.k>.5)d.bat=Math.max(0,d.bat-dt/BATTERY*(d.out?1.6:1));d.blk=Math.max(0,(d.blk||0)-dt);me.torchOff=!d.torch||d.bat<=0||d.blk>0||me.hid>=0;if(live&&d.bat<.22&&d.bat>0&&R()<dt*3)d.flick=Math.max(d.flick||0,.12);if(live&&d.bat<.2&&!d.told){d.told=1;this.hud.toast(this.app.mobile?'Your torch is dying. Tap the torch to shake it':'Your torch is dying. Press L to shake it','#ffd9a0')}
  // silence
  if(d.hush>0){d.hush-=dt;if(d.hush<=0||d.scare||this.over)this.dmLoud()}else if(live&&(d.hushT-=dt)<0){if(d.nd<40)this.dmSilence(3+R()*3.5);else d.hushT=4}
  // hiding
  const o=me.hid>=0?d.ro[me.hid]:null;if(o){me.pos.x=o.x;me.pos.z=o.z;me.vel.set(0,0,0);const want=o.ry+Math.PI,off=angDiff(want,me.yaw),wide=d.peek?1:.62;if(Math.abs(off)>wide)me.yaw=want+Math.sign(off)*wide;const hold=I.down('crouch')&&!(d.gasp>0);d.breath=clamp(d.breath+(hold?-dt/BREATH:dt/5),0,1);d.gasp=Math.max(0,d.gasp-dt);if(hold&&d.breath<=0){d.gasp=2.6;d.snd.at('gasp',me.pos,1.2);this.hud.toast('You had to breathe','#ff9a8a');this.dmAsk(-2)}if(this.app.inputActive()&&(I.pressed('interact')||I.pressed('jump'))&&(d.hidAt||0)<t-.5)this.dmAsk(-1)}
  else if(live&&!me.knocked&&!this.near&&I.pressed('interact')&&this.app.inputActive()){const q=this.dmNear();if(q&&!d.gens.some(g=>D(g.x,g.z,me.pos.x,me.pos.z)<2.9)&&!this.esPrompt(me)){d.hidAt=t;this.dmAsk(q.id)}}
  if(!live&&me.hid>=0)me.hid=-1;
  this.dmPaint(o);
  // ---- houses near you, and what is not the way you left it
  const fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw),seen=(x,z)=>{const l=D(x,z,cam.x,cam.z)||1;return(fx*(x-cam.x)+fz*(z-cam.z))/l>.45};
  if((d.pT=(d.pT||0)-dt)<0){d.pT=.4;for(const h of d.ho){const q=D(h.b.x,h.b.z,cam.x,cam.z),on=q<44,p=d.props.get(h);if(on&&!p)this.dmBuild(h);else if(!on&&q>58&&p){d.g.remove(p.g);p.g.traverse(m=>{if(m.isMesh&&!m.userData.keep)m.geometry.dispose()});d.props.delete(h)}}}
  let spy=null,sq=11;const inH=live?this.dmHouse(me.pos.x,me.pos.z):null;d.inH=inH;
  for(const[h,p]of d.props){const dr=h.door,q=D(dr.x,dr.z,cam.x,cam.z);
   // it opens for whoever walks through, and does not always stay the way it was left
   let near=false;for(const e of this.list)if(e.alive&&!e.drop&&D(e.pos.x,e.pos.z,dr.x,dr.z)<1.9){near=true;break}if(near){if(!dr.open&&!dr.p)d.snd.at('creak',{x:dr.x,y:h.y+1,z:dr.z},.5);dr.p=1}else dr.p=0;
   if(live&&!near&&q<17&&!seen(dr.x,dr.z)&&(h.nT=(h.nT===undefined?6+R()*16:h.nT)-dt)<0){h.nT=14+R()*26;dr.open=!dr.open;if(R()<.55)d.snd.at(dr.open?'creak':'slam',{x:dr.x,y:h.y+1,z:dr.z},dr.open?.8:1)}
   const tg=dr.open||dr.p?1.75:0;h.a=lerp(h.a,tg,1-Math.exp(-(dr.p?9:3)*dt));p.leaf.rotation.y=h.a;
   if(h.ch&&live&&(h.cT=(h.cT===undefined?4+R()*8:h.cT)-dt)<0){const l=D(h.ch.x,h.ch.z,cam.x,cam.z);if(l<16&&l>1.4&&!seen(h.ch.x,h.ch.z)){h.cT=9+R()*14;const b=h.b,nx=h.ch.x+(me.pos.x-h.ch.x)/l*.7,nz=h.ch.z+(me.pos.z-h.ch.z)/l*.7;p.ch.rotation.y=Math.atan2(me.pos.x-h.ch.x,me.pos.z-h.ch.z);if(l>4&&nx>b.x0+.6&&nx<b.x1-.6&&nz>b.z0+.6&&nz<b.z1-.6&&!W.blocked(nx,h.y+.12,nz,.3,1,.25)){h.ch.x=nx;h.ch.z=nz;p.ch.position.x=nx;p.ch.position.z=nz;if(R()<.4)d.snd.at('scrape',{x:nx,y:h.y,z:nz},.7)}}else h.cT=.7}
   if(h.tv){const l=D(h.tv.x,h.tv.z,cam.x,cam.z);if(l<sq&&inH===h&&live){sq=l;spy=p}else p.scr.material=d.tele.ch[2].m}
   for(const e of this.list)if(e.hid>=0&&h.ro&&h.ro.id===e.hid){p.wob=1}if(p.rob){p.wob=Math.max(0,(p.wob||0)-dt*2)}}
  d.spyP=spy;
  if(live)this.dmFollow(dt,seen);this.dmEcho(dt);
  // a stroke of lightning now and then: for a tenth of a second you see everything, and one thing too many
  if(live&&d.k>.95&&(d.boltT-=dt)<0){d.boltT=45+R()*70;if(!(this.app.settings||{}).reduceFlash){d.bolt=.16;d.flashS=null;if(R()<.6){const a=me.yaw+(R()-.5)*1.1,l=22+R()*12,x=me.pos.x-Math.sin(a)*l,z=me.pos.z-Math.cos(a)*l,y=W.H(x,z);if(y>.5&&W.losClear(cam.x,cam.y,cam.z,x,y+3,z)){const s=shape();s.position.set(x,y,z);s.rotation.y=Math.atan2(me.pos.x-x,me.pos.z-z);d.g.add(s);d.flashS=s}}}this.audio.thunder&&!(d.hush>0)&&setTimeout(()=>{if(this.dr===d)this.audio.thunder(300,.9)},350)}
  if(d.bolt>0){d.bolt-=dt;if(d.bolt<=0&&d.flashS){d.g.remove(d.flashS);d.flashS=null}}},
 dmNear(){const d=this.dr,me=this.me;let b=null,bd=2.3;for(const o of d.ro){const q=D(o.x,o.z,me.pos.x,me.pos.z);if(q<bd&&Math.abs(o.y-me.pos.y)<1.6&&!this.list.some(e=>e.hid===o.id)){bd=q;b=o}}return b},
 dmAsk(id){if(this.role==='client')this.net.toHost({t:'hide',id});else this.dmHide(this.me,id)},
 dmPrompt(me){const d=this.dr;if(!d||!d.ro||me.knocked||me.drop)return null;if(me.hid>=0)return'Get out. Hold Crouch to hold your breath. Torch: '+(d.peek?'close the slats':'look out');return this.dmNear()?'Hide in the wardrobe':null},
 dmBuild(h){const d=this.dr,g=new THREE.Group(),p={g};const dr=h.door,L=new THREE.Group();L.position.set(dr.x,h.y,dr.z);const ry={n:0,s:Math.PI,e:-Math.PI/2,w:Math.PI/2}[h.sd];L.rotation.y=ry;const leaf=new THREE.Group();leaf.position.x=-.68;L.add(leaf);const B=(par,c,w,hh,dd,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,hh,dd),new THREE.MeshLambertMaterial({color:c}));m.position.set(x,y,z);par.add(m);return m};
  B(leaf,'#4a3626',1.34,2.15,.07,.67,1.08,0);for(const[x,y]of[[.38,1.6],[.96,1.6],[.38,.62],[.96,.62]])B(leaf,'#3a2a1d',.42,.72,.09,x,y,0);B(leaf,'#b39a4a',.07,.07,.18,1.2,1.05,0);leaf.rotation.y=h.a;g.add(L);p.leaf=leaf;
  if(h.ro){const q=new THREE.Group();q.position.set(h.ro.x,h.ro.y,h.ro.z);q.rotation.y=h.ro.ry;B(q,'#33241a',1.35,2.2,.06,0,1.1,-.42);for(const s of[-1,1]){B(q,'#3b2a1e',.06,2.2,.9,s*.66,1.1,0);const dd=new THREE.Group();dd.position.set(s*.64,0,.44);q.add(dd);B(dd,'#4a3424',.05,2.1,.06,-s*.03,1.08,0);B(dd,'#4a3424',.05,2.1,.06,-s*.58,1.08,0);for(let i=0;i<13;i++){const m=B(dd,'#553d2a',.54,.09,.03,-s*.31,.18+i*.155,0);m.rotation.x=.5}}B(q,'#33241a',1.45,.1,1.0,0,2.24,0);B(q,'#33241a',1.35,.1,.9,0,.05,0);g.add(q);p.rob=q}
  if(h.ch){const q=new THREE.Group();q.position.set(h.ch.x,h.ch.y,h.ch.z);q.rotation.y=h.ch.ry;B(q,'#5a4028',.46,.05,.46,0,.46,0);for(const x of[-.19,.19])for(const z of[-.19,.19])B(q,'#4a3420',.05,.46,.05,x,.23,z);for(const x of[-.19,.19])B(q,'#4a3420',.05,.6,.05,x,.76,-.2);for(const y of[.7,.88,1.02])B(q,'#5a4028',.4,.06,.03,0,y,-.2);g.add(q);p.ch=q}
  if(h.tv){const q=new THREE.Group();q.position.set(h.tv.x,h.tv.y,h.tv.z);q.rotation.y=h.tv.ry;B(q,'#3a2a1d',.95,.5,.55,0,.25,-.1);const v=makeTV(d.tele,h.b.id%4,2);v.position.y=.5;q.add(v);p.scr=v.userData.scr;g.add(q)}
  this.mdPrints(h,g);d.g.add(g);d.props.set(h,p)},
 // the television in this room shows this room, seen from behind you
 dmSpy(){const d=this.dr;if(!d||!d.spyP||d.k<.5||!this.me.alive)return;if((d.sN=(d.sN||0)+1)%(((this.app.settings||{}).quality==='Low')?16:7)&&d.spy)return;if(!d.spy){const rt=new THREE.WebGLRenderTarget(128,96);d.spy={rt,cam:new THREE.PerspectiveCamera(72,4/3,.1,40),m:new THREE.MeshBasicMaterial({map:rt.texture,color:'#b8c8d8',fog:false})}}
  const me=this.me,S=d.spy,r=this.renderer,c=S.cam,a=me.yaw;let l=3.1;const h=W.rayWorld(me.pos.x,me.pos.y+1.9,me.pos.z,Math.sin(a),.12,Math.cos(a),3.4);if(h)l=Math.max(.7,h.t-.3);c.position.set(me.pos.x+Math.sin(a)*l,me.pos.y+2.2,me.pos.z+Math.cos(a)*l);c.lookAt(me.pos.x-Math.sin(a)*2,me.pos.y+1.2,me.pos.z-Math.cos(a)*2);c.layers.enableAll();
  for(const[,p]of d.props)if(p.scr)p.scr.material=p===d.spyP?S.m:p.scr.material;d.spyP.scr.visible=false;const G=me.spr.group,v=G.visible,o=r.getRenderTarget();G.visible=true;G.position.copy(me.pos);me.spr.bb.rotation.y=Math.atan2(c.position.x-me.pos.x,c.position.z-me.pos.z);for(const m of[me.spr.mat,me.spr.nmat])m.uniforms.uUse.value=0;const hi=this.hemi.intensity;this.hemi.intensity=hi+.5;r.setRenderTarget(S.rt);r.clear();r.render(this.scene,c);r.setRenderTarget(o);this.hemi.intensity=hi;G.visible=v;d.spyP.scr.visible=true},
 // the fifth one. Wet steps exactly behind yours, and prints that end where you are standing
 dmFollow(dt,seen){const d=this.dr,me=this.me,t=this.t;let f=d.fol;const v=Math.hypot(me.vel.x,me.vel.z);
  for(let i=d.steps.length-1;i>=0;i--){const s=d.steps[i];s.t+=dt;s.m.material.opacity=clamp(s.t*4,0,1)*clamp((16-s.t)/5,0,1)*.62;if(s.t>16){d.g.remove(s.m);s.m.material.dispose();d.steps.splice(i,1)}}
  if(!f){if((d.folT-=dt)<0&&d.k>.95&&!(me.hid>=0)){d.fol={t:0,n:0,l:14+R()*12,x:me.pos.x,z:me.pos.z,yaw:me.yaw,turn:0};d.folT=70+R()*70}return}
  f.t+=dt;const back=[me.pos.x+Math.sin(me.yaw)*2.6,me.pos.z+Math.cos(me.yaw)*2.6];
  if(Math.abs(angDiff(f.yaw,me.yaw))>1.9){f.turn++;f.yaw=me.yaw;f.stop=1.4;if(f.turn===3){d.snd.at('breath',{x:me.pos.x+Math.sin(me.yaw)*.8,y:me.pos.y+1.6,z:me.pos.z+Math.cos(me.yaw)*.8},1.6);d.flick=.8;f.l=0}}
  f.stop=Math.max(0,(f.stop||0)-dt);if(v>1.2&&!f.stop&&me.grounded&&(f.st=(f.st||0)-dt)<0){f.st=v>7?.29:.46;f.n++;f.yaw+=angDiff(f.yaw,me.yaw)*.3;d.snd.at('wetstep',{x:back[0],y:me.pos.y,z:back[1]},.95);const a=Math.atan2(me.vel.x,me.vel.z),s=f.n%2?.17:-.17,x=back[0]+Math.cos(a)*s,z=back[1]-Math.sin(a)*s,m=new THREE.Mesh(FOOT(),new THREE.MeshBasicMaterial({color:'#05080a',transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.position.set(x,W.groundAt(x,z,me.pos.y+.4,.1,.6)+.035,z);m.rotation.set(-Math.PI/2,0,a+Math.PI);m.scale.x=f.n%2?1:-1;m.userData.keep=1;d.g.add(m);d.steps.push({m,t:0})}
  else if(v<.6&&f.n>4&&(f.br=(f.br===undefined?1.2:f.br)-dt)<0){f.br=2.6+R()*2;d.snd.at('breath',{x:me.pos.x+Math.sin(me.yaw)*1.1,y:me.pos.y+1.6,z:me.pos.z+Math.cos(me.yaw)*1.1},.8)}
  if(f.t>f.l){d.fol=null}},
 // somebody who is dead already, standing in the fog with their name over them
 dmEcho(dt){const d=this.dr,me=this.me,cam=this.camera.position;let q=d.echo;if(!q){if((d.ecT=(d.ecT===undefined?45:d.ecT)-dt)<0){d.ecT=50+R()*60;if(!me.alive||me.drop||me.hid>=0)return;const L=this.list.filter(e=>!e.alive&&e!==me),T=L.filter(e=>e.team===me.team),e=(T.length?T:L)[R()*(T.length||L.length)|0];if(!e)return;for(let i=0;i<12;i++){const a=me.yaw+(R()-.5)*2.4,l=17+R()*8,x=me.pos.x-Math.sin(a)*l,z=me.pos.z-Math.cos(a)*l,y=W.H(x,z);if(y<.8||W.blocked(x,y+.2,z,.5,1.8,.4)||!W.losClear(cam.x,cam.y,cam.z,x,y+1.6,z)||!W.losClear(cam.x,cam.y,cam.z,x,y+2.5,z))continue;const v=makeMonster('neighbour',{key:artKey(e.char,e.cos)});v.setName(e.name);v.root.position.set(x,y,z);d.g.add(v.root);d.echo={v,x,y,z,t:0,st:0};return}}return}
  q.t+=dt;const l=D(q.x,q.z,cam.x,cam.z);q.v.update(dt,{st:0,speed:0,face:Math.atan2(cam.x-q.x,cam.z-q.z)});q.v.mat.color.setRGB(.24,.27,.33);q.v.mat.opacity=clamp(q.t,0,1)*clamp((l-7)/6,0,1);q.v.nmat.opacity=clamp(q.t,0,1)*clamp((l-7)/6,0,1)*.9;if((q.st-=dt)<0){q.st=.5+R()*.5;if(q.t<3)d.snd.at('steps',{x:q.x,y:q.y,z:q.z},.7);else q.st=9}if(q.t>14||l<8.5){d.g.remove(q.v.root);d.echo=null;if(l<8.5)d.snd.at('whisper',{x:q.x,y:q.y+1.5,z:q.z},1.3)}},
 dmPaint(o){const d=this.dr,q=d.dom;if(!d.dbE){d.dbE=q.querySelector('.db');if(!d.dbE){d.dbE=document.createElement('div');d.dbE.className='db';d.dbE.innerHTML='<div class="bt"><i></i></div>';q.appendChild(d.dbE)}d.slE=q.querySelector('.sl');if(!d.slE){d.slE=document.createElement('div');d.slE.className='sl';d.slE.innerHTML='<div class="br"><span>Breath</span><i></i></div>';q.insertBefore(d.slE,q.firstChild);const c=document.createElement('style');c.textContent='#dread .sl.pk{background:repeating-linear-gradient(180deg,#0b0705 0 2.2vh,#1d120a 2.2vh 2.8vh,transparent 2.8vh 12vh,#160d07 12vh 12.6vh)}';document.head.appendChild(c)}}
  const me=this.me,on=me.alive&&!me.drop&&!this.over;{const w=on&&!o?'block':'none';if(d.bd!==w){d.bd=w;d.dbE.style.display=w}}const b=d.dbE.firstChild;b.classList.toggle('low',d.bat<.25);{const w=(Math.ceil(d.bat*25)*4)+'%';if(d.bw!==w){d.bw=w;b.firstChild.style.width=w}}b.classList.toggle('off',!d.torch);d.slE.classList.toggle('on',!!o&&on);d.slE.classList.toggle('pk',!!d.peek);if(o){const w=(Math.round(d.breath*50)*2)+'%';if(d.rw!==w){d.rw=w;d.slE.querySelector('i').style.width=w}}},
};
let FG=null;export function FOOT(){if(!FG){const s=new THREE.Shape();s.absellipse(0,-.13,.055,.075,0,6.283);const g=[new THREE.ShapeGeometry(s,10)],a=new THREE.Shape();a.absellipse(0,.07,.075,.12,0,6.283);g.push(new THREE.ShapeGeometry(a,12));for(let i=0;i<6;i++){const t=new THREE.Shape();t.absellipse(-.075+i*.031,.235-Math.abs(i-1.5)*.012,.015,.035,0,6.283);g.push(new THREE.ShapeGeometry(t,6))}const P=[],I=[];for(const q of g){const o=P.length/3;P.push(...q.attributes.position.array);for(const i of q.index.array)I.push(i+o)}FG=new THREE.BufferGeometry();FG.setAttribute('position',new THREE.Float32BufferAttribute(P,3));FG.setIndex(I)}return FG}
// what the lightning shows: a low roof of something, standing on far too many knees
let SG=null;function shape(){if(!SG){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle=x.strokeStyle='#000';x.beginPath();x.moveTo(40,120);for(let i=0;i<=26;i++){const u=i/26;x.lineTo(40+u*430,110-Math.sin(u*Math.PI)*58-(i%2)*9-(i%5===0?12:0))}for(let i=26;i>=0;i--){const u=i/26;x.lineTo(40+u*430,128+(i%3)*9+Math.sin(u*9)*7)}x.fill();x.lineCap='round';for(let i=0;i<11;i++){const X=62+i*39,k=i%2?-1:1;x.lineWidth=9-i%3*2;x.beginPath();x.moveTo(X,122);x.lineTo(X+k*34,70+(i%4)*9);x.lineTo(X+k*12,176);x.lineTo(X+k*30,252);x.stroke()}SG=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,fog:false,depthWrite:false})}const m=new THREE.Mesh(new THREE.PlaneGeometry(15,7.5),SG);m.position.y=3.6;const g=new THREE.Group();g.add(m);m.userData.keep=1;return g}
