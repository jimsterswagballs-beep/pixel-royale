// The Final Five (v95). When five players are left the match becomes its own last act, and it grows with every player who falls:
//  5  one second of slow motion, a horn, "FINAL FIVE" with everyone's portrait, the sky turns blood red, the finale song starts muffled
//  4  the fires spread, dry lightning, drums join the song
//  3  tidal waves circle outside the storm and the ground shakes on the beat
//  2  "FINAL DUEL": a versus card, constant lightning
//  1  the last hit in slow motion, a frozen frame, a gold burst, the final elimination again, then the victory screen
// Outbreak gets green fog and a heartbeat, Steel Eclipse keeps its blue galaxy (with falling stars), and in Chaos Rising every
// elimination sets off a chaos event. The sky, fires, storm wall, characters and camera all follow the bass of the song.
// Everything is local to each screen and driven by the alive count, so there are no network messages. The slow motion runs on every machine.
import * as THREE from 'three';
import {makeWave} from './wavefx.js';
import {IMG,artKey} from './shared.js';
import SONG from './3_PERSONS_LEFT.mp3';
import SONG_BLUE from './Aizo_x_Blood_Drain_Mashup.mp3';
import {H,LAKES,ISL,FLOOD} from './world.js';
import {mulberry32,clamp} from './data.js';

export const FIN_COUNT=5;          // the finale starts when this many players are still alive
const W0=()=>FLOOD.y;
const FIRE_N=72;                   // fire spots across the island
const FIRE_RANGE=320;              // fires only burn (and cost particles) within this distance of the camera

// Beat detector: the bass level is compared with a slow average. A beat is a clear jump above that average,
// with a short cooldown so one kick never counts twice. Pure function so it can be tested without a browser.
export function beatStep(st,e,dt){
 if(!st.init){st.avg=e;st.init=true}  // start the average at the first level, so the first frames are not a fake beat
 st.avg+=(e-st.avg)*Math.min(1,dt*1.2);     // slow average (about one second)
 st.cool-=dt;
 let hit=false,strength=0;
 if(st.cool<=0&&e>st.minLevel&&e>st.avg*1.28+8){hit=true;strength=clamp((e-st.avg)/60,.25,1);st.cool=.26}
 st.pulse=Math.max(st.pulse*Math.exp(-dt*7),hit?strength:0);
 return{hit,strength,pulse:st.pulse};
}

// Fire spots: on dry land, away from lakes, spread across the island. Deterministic so every match looks the same.
export function fireSpots(){
 const r=mulberry32(2026),out=[];let guard=0;
 while(out.length<FIRE_N&&guard++<6000){
  const a=r()*6.283,d=Math.sqrt(r())*ISL*.85,x=Math.cos(a)*d,z=Math.sin(a)*d,h=H(x,z);
  if(h<2.6)continue;
  if(LAKES.some(L=>Math.hypot(x-L.x,z-L.z)<L.r+5))continue;
  out.push({x,y:h,z,ign:out.length*.14,acc:0});
 }
 return out;
}

const CSS=`
#finTint,#finBeat,#finFlash{position:fixed;inset:0;pointer-events:none;opacity:0;z-index:1}
#finTint{background:radial-gradient(ellipse at center,transparent 48%,rgba(120,0,8,.55) 82%,rgba(60,0,4,.92) 104%)}
#finBeat{background:radial-gradient(ellipse at center,transparent 42%,rgba(255,60,20,.75) 105%)}
#finFlash{background:#fff;z-index:19}
body.fin-blue #finTint{background:radial-gradient(ellipse at center,transparent 45%,rgba(6,16,110,.6) 82%,rgba(3,8,60,.95) 104%)}
body.fin-blue #finBeat{background:radial-gradient(ellipse at center,transparent 42%,rgba(60,130,255,.8) 105%)}
body.fin-red #finBlue{background:rgb(255,128,104)}body.fin-green #finBlue{background:rgb(150,235,120)}
#finCard.duel #finPics{color:transparent}#finCard.duel #finPics div{font-size:0}
body.fin-green #finTint{background:radial-gradient(ellipse at center,transparent 42%,rgba(20,90,20,.6) 82%,rgba(4,40,10,.95) 104%)}
body.fin-green #finBeat{background:radial-gradient(ellipse at center,transparent 42%,rgba(120,255,60,.55) 105%)}
#finBlue{position:fixed;inset:0;pointer-events:none;opacity:0;z-index:1;background:rgb(56,84,215);mix-blend-mode:multiply}
#finTrack{--fc:#ff3a2a;position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);display:none;flex-direction:column;align-items:center;gap:4px;pointer-events:none;z-index:3}
body.fin-blue #finTrack{--fc:#4aa0ff}body.fin-green #finTrack{--fc:#7aff4a}
#finTrack.on{display:flex;animation:finDrop .5s cubic-bezier(.2,1.5,.4,1)}
#bigmap[style*=flex]~#finTrack,#bigmap[style*=flex]~#finCard,#bigmap[style*=flex]~#wxTag,#bigmap[style*=flex]~#riftTag{visibility:hidden}
@keyframes finDrop{from{transform:translate(-50%,-120%)}to{transform:translateX(-50%)}}
#finRow{display:flex;gap:5px}
#finRow div{position:relative;width:clamp(34px,5.4vw,52px);aspect-ratio:1;background:linear-gradient(180deg,rgba(20,4,10,.85),color-mix(in srgb,var(--fc) 55%,#100008));border:2px solid var(--fc);transform:skewX(-6deg);overflow:hidden}
#finRow img{width:150%;margin:4% -25%;transform:skewX(6deg);image-rendering:pixelated;display:block}
#finRow div.me{border-color:#ffd23d;box-shadow:0 0 10px #ffd23d}
#finRow div.out{filter:grayscale(1) brightness(.5);border-color:#555}
#finRow div.out:after{content:"";position:absolute;inset:0;background:linear-gradient(45deg,transparent 45%,#ff2a1a 45%,#ff2a1a 55%,transparent 55%),linear-gradient(-45deg,transparent 45%,#ff2a1a 45%,#ff2a1a 55%,transparent 55%);animation:finX .3s cubic-bezier(.2,2,.4,1)}
@keyframes finX{from{transform:scale(3);opacity:0}}
#finLeft{font:900 13px/1 var(--disp,Arial Black,sans-serif);letter-spacing:1px;color:#fff;background:rgba(10,0,4,.75);padding:4px 12px;text-transform:uppercase}
#finCard{--fc:#ff2a1a;position:fixed;left:0;right:0;top:clamp(74px,17vh,150px);display:none;flex-direction:column;align-items:center;pointer-events:none;z-index:3}
body.fin-blue #finCard{--fc:#2a7aff}body.fin-green #finCard{--fc:#3fbf1a}
#finCard.go{display:flex;animation:finCard 3.6s ease-out forwards}
@keyframes finCard{0%{opacity:0;transform:scale(1.8)}7%{opacity:1;transform:scale(.96)}11%{transform:scale(1)}84%{opacity:1;transform:scale(1)}100%{opacity:0;transform:translateY(-24px)}}
#finCard b{font:italic 900 clamp(34px,8.4vw,92px)/.95 Impact,var(--disp,sans-serif);letter-spacing:2px;color:#fff;text-shadow:0 0 22px var(--fc),0 5px 0 var(--fc),0 9px 0 #1a0004;text-transform:uppercase;white-space:nowrap}
#finCard span{margin-top:10px;font:800 clamp(12px,1.7vw,18px) var(--disp,sans-serif);color:#fff;background:var(--fc);padding:4px 16px;transform:skewX(-10deg)}
#finPics{display:flex;align-items:flex-end;justify-content:center;gap:clamp(2px,1vw,14px);margin-bottom:-8px}
#finPics div{text-align:center;font:800 clamp(9px,1.2vw,14px) var(--disp,sans-serif);color:#fff;text-shadow:0 2px 3px #000;animation:finPop .5s cubic-bezier(.2,1.8,.4,1) backwards;max-width:17vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#finPics img{display:block;height:clamp(54px,13vh,124px);margin:0 auto;image-rendering:pixelated;filter:drop-shadow(0 5px 0 rgba(0,0,0,.5))}
#finPics div:nth-child(2){animation-delay:.08s}#finPics div:nth-child(3){animation-delay:.16s}#finPics div:nth-child(4){animation-delay:.24s}#finPics div:nth-child(5){animation-delay:.32s}
@keyframes finPop{from{transform:translateY(60px) scale(.3,1.5);opacity:0}}
#finCard.duel #finPics{gap:clamp(40px,16vw,240px);margin-bottom:-30px}#finCard.duel #finPics img{height:clamp(80px,20vh,190px)}
#finCard.duel #finPics div:first-child img{animation:finL .5s cubic-bezier(.2,1.3,.4,1)}#finCard.duel #finPics div:last-child img{animation:finR .5s cubic-bezier(.2,1.3,.4,1)}
@keyframes finL{from{transform:translateX(-60vw)}}@keyframes finR{from{transform:translateX(60vw)}}
#hud,#ui,#elim,#victory,#bigmap{z-index:2}
`;
const LOOK={
 red:{top:[.05,.004,.012],mid:[.3,.02,.025],hz:[.95,.2,.07],bot:[.3,.03,.03],sun:new THREE.Color('#ff5a30'),hemi:new THREE.Color('#ff5648'),gnd:new THREE.Color('#4a0c10'),fog:new THREE.Color('#7a1c18'),wave:['#3a0610','#d8402a','#5a1414']},
 green:{top:[.01,.05,.02],mid:[.04,.2,.05],hz:[.35,.7,.16],bot:[.05,.16,.05],sun:new THREE.Color('#b8ff7a'),hemi:new THREE.Color('#8ae06a'),gnd:new THREE.Color('#0c3014'),fog:new THREE.Color('#3c7a34'),wave:['#0a3018','#6ad83a','#2a5a24']},
 blue:{wave:['#040c40','#3a7aff','#0a1550']}};
const rnd=Math.random;

export const finaleMethods={
 finaleDom(){
  if(this.finDom)return this.finDom;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const mk=(id,html)=>{const d=document.createElement('div');d.id=id;if(html)d.innerHTML=html;document.body.appendChild(d);return d};
  this.finDom={tint:mk('finTint'),beat:mk('finBeat'),blue:mk('finBlue'),flash:mk('finFlash'),track:mk('finTrack','<div id="finRow"></div><div id="finLeft"></div>'),card:mk('finCard','<div id="finPics"></div><b></b><span></span>')};
  return this.finDom;
 },
 calmFx(){return !!(this.app.settings&&this.app.settings.reduceFlash)},
 finaleFires(){if(!this.finFires)this.finFires=fireSpots();return this.finFires},
 finaleAnalyser(){
  const a=this.audio;if(!a||!a.ctx||!a.musG)return null;
  if(!this.finAn){
   const an=a.ctx.createAnalyser();an.fftSize=512;an.smoothingTimeConstant=.5;
   a.musG.connect(an);                                     // a tap on the music bus only, nothing else is changed
   const mute=a.ctx.createGain();mute.gain.value=0;an.connect(mute);mute.connect(a.ctx.destination);
   this.finAn=an;this.finBuf=new Uint8Array(an.frequencyBinCount);
  }
  return this.finAn;
 },
 // bass level 0..255: the lowest few bins (kick drum and bass). It is measured against the music volume, so a quiet setting still pulses.
 finaleBass(){const an=this.finAn;if(!an)return 0;an.getByteFrequencyData(this.finBuf);let s=0;for(let i=0;i<5;i++)s+=this.finBuf[i];return s/5},
 finaleSongOn(){
  const a=this.audio;if(!a||!a.musicEl)return;
  a.musicEl.loop=true;a.musicEl.src=this.gm==='melee'?SONG_BLUE:SONG;a.musicEl.play().catch(()=>{});a.songOn=true;
  if(a.ctx&&a.musicSrc&&!a.finLP){const lp=a.finLP=a.ctx.createBiquadFilter();lp.type='lowpass';lp.Q.value=.8;a.musicSrc.disconnect();a.musicSrc.connect(lp);lp.connect(a.musG)}
  this.finaleSongOpen(5,.05)},
 // the song opens up as players fall: muffled at five, full at two
 finaleSongOpen(n,t=1.2){const a=this.audio;if(a&&a.finLP)a.finLP.frequency.setTargetAtTime(n>=5?620:n===4?1700:n===3?5200:20000,a.ctx.currentTime,t)},
 finaleSongOff(){
  const a=this.audio;if(a&&a.finLP)a.finLP.frequency.setTargetAtTime(20000,a.ctx.currentTime,.05);
  if(!a||!a.songOn||!a.musicEl)return;
  a.songOn=false;a.musicEl.loop=false;a.musicEl.pause();a.nextTrack();  // back to the normal playlist
 },
 finPic(e){const k=IMG[artKey(e.char,e.cos)]||IMG[e.char];return k?k.front:''},
 finCardShow(title,sub,ents,duel){
  const c=this.finaleDom().card,pics=c.querySelector('#finPics');c.querySelector('b').textContent=title;c.querySelector('span').textContent=sub;
  pics.replaceChildren(...ents.slice(0,5).map(e=>{const d=document.createElement('div'),i=document.createElement('img');i.src=this.finPic(e);i.alt='';d.append(i,e.name||'');return d}));
  c.classList.toggle('duel',!!duel);c.classList.remove('go');void c.offsetWidth;c.classList.add('go')},
 finUnits(){return new Set(this.list.filter(e=>e.alive).map(e=>e.team)).size},
 finaleTrack(F){
  const d=this.finDom,row=d.track.querySelector('#finRow');
  if(!F.els){F.els=F.five.map(e=>{const q=document.createElement('div'),i=document.createElement('img');i.src=this.finPic(e);i.alt=e.name||'';q.append(i);if(e===this.me)q.className='me';return q});row.replaceChildren(...F.els);d.track.classList.add('on')}
  F.five.forEach((e,i)=>F.els[i].classList.toggle('out',!e.alive));
  const n=this.aliveCount(),u=this.finUnits();d.track.querySelector('#finLeft').textContent=this.teamMode?(u===1?'Last squad':u+' squads · '+n+' left'):n+' left'},
 // slow motion: a time scale that everyone runs through together. Counted in real frame time.
 finaleSlow(dt){
  const F=this.finState;if(!F||!F.slow)return dt;
  F.slow.t+=dt;const s=F.slow,u=s.t/s.d;if(u>=1){F.slow=null;return dt}
  const k=u<.12?u/.12:u>.7?(1-u)/.3:1;return dt*(1-(1-s.k)*k)},
 finaleStart(F){
  const n=this.aliveCount();F.on=true;F.t=0;F.look=this.gm==='melee'?'blue':this.gm==='outbreak'?'green':'red';F.blue=F.look==='blue';F.five=this.list.filter(e=>e.alive);F.stage=6;F.boltT=2;F.heart=0;
  document.body.classList.toggle('fin-blue',F.blue);document.body.classList.toggle('fin-green',F.look==='green');document.body.classList.toggle('fin-red',F.look==='red');document.body.classList.add('fin-on');
  const d=this.finaleDom();d.tint.style.opacity=0;
  this.finaleSongOn();this.finaleAnalyser();this.finaleFires();this.audio.play('horn');F.slow={t:0,d:1.05,k:.28};
  if(n>2)this.finCardShow(n===5?'Final five':'Final '+n,this.teamMode?this.finUnits()+' squads left':'Only one walks away',F.five);
 },
 finaleStage(F,n){
  // n players left; fires every time the number drops
  F.stage=n;this.finaleSongOpen(n);this.finaleTrack(F);
  const units=this.finUnits();
  if(!F.duel&&units===2&&n<=(this.teamMode?5:2)){F.duel=true;const al=this.list.filter(e=>e.alive),a=al.find(e=>e===this.me)||al[0],b=al.find(e=>e.team!==a.team);
   this.finCardShow(this.teamMode&&n>2?'Last two squads':'Final duel',(a.name||'?')+(this.teamMode?"'s squad":'')+' vs '+(b.name||'?')+(this.teamMode?"'s squad":''),[a,b],true);this.audio.play('boom',null,1);this.finaleBolt(1);this.finaleFlash(.5);F.boltT=1}
  if(n<=3&&!F.wave){const L=LOOK[F.look].wave;F.wave=makeWave({ring:300,h:1,len:1700,seg:220,curl:.75,deep:L[0],light:L[1],fog:L[2],fogFar:900,fade:true});F.waveK=0;this.scene.add(F.wave);this.audio.play('wave');this.view.shake=1}
  if(this.gm==='chaos'&&this.role!=='client'&&n>1&&F.t>2&&this.chaosEvent)this.chaosEvent();
 },
 finaleFlash(k){const d=this.finDom;if(!d)return;const e=d.flash;k*=this.calmFx()?.25:1;e.style.transition='none';e.style.opacity=k;void e.offsetWidth;e.style.transition='opacity .5s';e.style.opacity=0},
 // dry lightning, only for show: well away from everyone
 finaleBolt(k=1){const c=this.camera.position,a=rnd()*6.283,r=90+rnd()*130;this.onBolt({x:c.x+Math.cos(a)*r,z:c.z+Math.sin(a)*r});if(this.calmFx())this.wxFlash=.18;else this.wxFlash=k},
 // the light and sky of the finale. weather.js calls this after it has set the ordinary weather for the frame.
 finaleSky(u,lerp){
  const F=this.finState;if(!F||!F.on||F.blue)return;const L=LOOK[F.look],k=F.sky=clamp(F.t/5,0,1)*(1-(F.gold||0)*.6),pu=F.beat.pulse*(this.calmFx()?.25:1),b=1+.45*pu;
  const nv=(c,t,q=1)=>c.value.set(lerp(c.value.x,t[0]*q,k),lerp(c.value.y,t[1]*q,k),lerp(c.value.z,t[2]*q,k));
  nv(u.uTop,L.top,b);nv(u.uMid,L.mid,b);nv(u.uHz,L.hz,b);nv(u.uBot,L.bot,b);
  u.uSun.value=lerp(u.uSun.value,.3,k);u.uCloud.value=lerp(u.uCloud.value,.7,k);
  if(this.sun){this.sun.intensity=lerp(this.sun.intensity,1.5,k);this.sun.color.lerp(L.sun,k)}
  if(this.hemi){this.hemi.intensity=lerp(this.hemi.intensity,1.15+.35*pu,k);this.hemi.color.lerp(L.hemi,k*.85);this.hemi.groundColor.lerp(L.gnd,k*.8)}
  this.scene.fog.color.lerp(L.fog,k*.9);if(F.look==='green')this.scene.fog.far*=1-.45*k;
  return{col:L.hemi,fog:L.fog,k,pu}},
 // every frame: decide when the finale starts, then run the stages, the beat and the scenery
 finaleUpdate(dt){
  const F=this.finState||(this.finState={on:false,done:false,prev:99,t:0,beat:{avg:0,cool:0,pulse:0,minLevel:14}});
  const n=this.aliveCount();
  if(!F.done&&!this.over&&n<=FIN_COUNT&&n>1&&this.state!=='bus'&&n<this.list.length){F.done=true;this.finaleStart(F)}   // also when two players fall at once and 6 becomes 4; a tiny match waits for its first elimination
  F.prev=n;
  if(!F.on)return;
  F.t+=dt;if(n<F.stage&&!this.over)this.finaleStage(F,n);
  const d=this.finDom,cam=this.camera.position,calm=this.calmFx(),k=clamp(F.t/6,0,1);
  const b=beatStep(F.beat,this.finaleBass(),dt);
  if(b.hit){                                                 // on each beat: a camera kick, sparks, and from four players on a drum under the song
   this.view.shake=Math.min(1,this.view.shake+(F.stage<=3?.34:.2)*b.strength*(calm?.5:1));
   this.finaleBeatSparks(b.strength);
   if(F.stage<=4&&!this.over)this.audio.play('drum',null,.35+.3*b.strength);
  }
  if(F.look==='green'&&!this.over){F.heart-=dt;if(F.heart<=0){F.heart=F.stage<=2?.62:F.stage<=3?.8:1;this.audio.play('heart',null,.9);F.beat.pulse=Math.max(F.beat.pulse,.8)}}
  this.finPulse=b.pulse*(calm?.5:1);
  d.tint.style.opacity=clamp(k*(.55+.25*b.pulse),0,1).toFixed(3);
  if(F.blue){this.galK=Math.min(1,F.t/7);d.blue.style.opacity=(clamp(F.t/5,0,1)*.9).toFixed(3)}
  if(!F.blue)d.blue.style.opacity=(k*.62*(1-(F.gold||0))).toFixed(3);
  d.beat.style.opacity=(b.pulse*b.pulse*.6*k*(calm?.2:1)).toFixed(3);
  if(this.stormWallU)this.stormWallU.uFlash.value=Math.max(this.stormWallU.uFlash.value,b.pulse*.7);
  // lightning: from four players on, and all the time in the duel
  if(F.stage<=4&&!this.over){F.boltT-=dt;if(F.boltT<=0){F.boltT=F.stage<=2?1.6+rnd()*1.8:5+rnd()*5;this.finaleBolt(F.stage<=2?.8:.55)}}
  // the tidal waves: a ring outside the storm that swells up from the sea and turns slowly
  if(F.wave){F.waveK=Math.min(1,F.waveK+dt/6);const u=F.wave.userData.u,s=this.storm,q=F.waveK*F.waveK*(3-2*F.waveK);u.uT.value+=dt;u.uRing.value=Math.max(120,s.r+95-15*q);u.uH.value=(34+3*b.pulse)*q+.1;u.uLen.value=u.uRing.value*6.283;u.uA.value=.96;u.uGlow.value=b.pulse*.5;F.wave.position.set(s.cx,W0(),s.cz);F.wave.rotation.y=F.t*.05}
  // embers and smoke drifting past the camera (falling stars in Steel Eclipse)
  F.emb=(F.emb||0)+dt*(F.blue?5:22+16*b.pulse)*k;
  while(F.emb>=1){F.emb-=1;const a=rnd()*6.283,r=3+rnd()*22,x=cam.x+Math.cos(a)*r,z=cam.z+Math.sin(a)*r;
   if(F.blue)this.finaleStar(cam);
   else if(F.look==='green')this.fx.emit(x,cam.y-2+rnd()*6,z,(rnd()-.5)*.8,.3+rnd()*.5,(rnd()-.5)*.8,rnd()<.6?'#8aff4a':'#d8ff8a',2.4,-.05,.09,0,.2,.9);
   else{this.fx.emit(x,cam.y-3+rnd()*6,z,1+rnd()*1.6,.7+rnd()*1.3,(rnd()-.5)*1.4,rnd()<.6?'#ff8a2a':'#ffd23d',2.2,-.15,.07+rnd()*.07,0,.1,1);if(rnd()<.05)this.fx.puff(x,cam.y-1+rnd()*3,z,1.6,.5,.2,'#2a1414',3,1.4,1.8,.22,0,.5)}}
  // fires ignite one after another; a third of them at five players, all of them from four
  const lim=F.stage>=5?FIRE_N/3:FIRE_N;
  for(let i=0;i<lim;i++){const f=this.finFires[i];
   if(F.t<f.ign||f.y<W0()+.4)continue;
   const dist=Math.hypot(f.x-cam.x,f.z-cam.z);if(dist>FIRE_RANGE)continue;
   f.on=(f.on||0)+dt;const fade=Math.min(1,f.on/3);
   f.acc+=dt*(34+90*b.pulse)*fade*(1-.4*dist/FIRE_RANGE);
   while(f.acc>=1){f.acc-=1;this.finaleSpark(f)}
  }
 },
 finaleStar(cam){const a=rnd()*6.283,r=60+rnd()*140,x=cam.x+Math.cos(a)*r,z=cam.z+Math.sin(a)*r,y=cam.y+70+rnd()*50;for(let i=0;i<9;i++)this.fx.emit(x-i*1.6,y+i*1.1,z,34,-24,0,i<2?'#ffffff':'#8fd0ff',1.5,0,1.1-i*.1,0,0,1)},
 finaleSpark(f){
  const r=rnd,L=this.finState&&this.finState.look,cols=L==='blue'?['#1f4bff','#3f86ff','#8fd0ff','#e6f6ff']:L==='green'?['#2fae1a','#6adf2a','#b8ff5a','#eaffb0']:['#ff5a14','#ff8a1f','#ffc23d','#ffe27a'];
  this.fx.emit(f.x+(r()-.5)*1.8,f.y+.2+r()*.4,f.z+(r()-.5)*1.8,(r()-.5)*1.2,3.2+r()*4.2,(r()-.5)*1.2,cols[(r()*4)|0],.7+r()*.7,-2.2,1+r()*1.1,-.7,1.2,1);
  if(r()<.4)this.fx.puff(f.x,f.y+1.5,f.z,(r()-.5)*.8,2.2,(r()-.5)*.8,L==='blue'?'#1a2a50':L==='green'?'#1a3a1a':'#3a3430',2.5+r()*2,.9,2,.35,0,1);
 },
 // on a beat, the fires near the player throw extra sparks
 finaleBeatSparks(strength){
  const cam=this.camera.position;
  for(const f of this.finFires){
   if(!f.on||Math.hypot(f.x-cam.x,f.z-cam.z)>200||rnd()>.7)continue;
   for(let i=0;i<Math.round(4+6*strength);i++)this.finaleSpark(f);
  }
 },
 // the last hit. Returns true when it takes over: slow motion, frozen frame, gold burst, the elimination again, then done() opens the victory screen.
 finaleEnd(ev,done){
  const F=this.finState;if(!F||!F.on||F.ended)return false;F.ended=true;F.stage=1;this.finaleTrack(F);
  const w=this.ents.get(ev.win),v=this.lastDead,d=this.finDom,run=this.t0id=(this.t0id||0)+1,later=(ms,fn)=>setTimeout(()=>{if(run===this.t0id&&this.running)fn()},ms);
  F.slow={t:0,d:1.5,k:.1};this.audio.play('dlFinal');this.finaleFlash(.75);this.view.shake=1;
  const P=v?v.pos:w&&w.pos;
  if(P){for(let i=0;i<5;i++)this.fx.burst(P.x,P.y+1,P.z,26,5+i*2.4,i%2?'#ffd23d':'#fff3b0',1.8,3,1);for(let i=0;i<4;i++)this.fx.ring(P,3+i*2.4,i%2?'#ffffff':'#ffd23d',.6+i*.25)}
  later(1500,()=>{                                          // the final elimination once more, from the replay buffer
   if(v&&this.recBuf&&this.recBuf.length&&!this.replay){this.replayGap=this.t-(v.deadAt||this.t);this.replay={w0:performance.now(),tEnd:Math.min(this.t,(v.deadAt||this.t)+.35),killer:w&&w!==v?w:null,victim:v,cam0:this.camera.position.clone(),fin:true};this.replayBars(true);this.barsEl[0].textContent='FINAL ELIMINATION'}
   later(this.replay?3400:200,()=>{if(this.replay&&this.replay.fin)this.endReplay();if(this.barsEl)this.barsEl[0].textContent='REPLAY · SLOW MOTION';F.gold=1;document.body.classList.remove('fin-on');d.track.classList.remove('on');this.finaleFlash(.6);
    if(w&&w.pos)for(let i=0;i<4;i++)this.fx.burst(w.pos.x,w.pos.y+1.5,w.pos.z,30,6+i*2,i%2?'#ffd23d':'#fff3b0',1.6,4,1);done()})});
  return true},
 // match start and end (cleanup): the finale ends, the tint, waves and fires go, and the normal music comes back
 finaleReset(){
  const F=this.finState;if(F&&F.wave){this.scene.remove(F.wave);F.wave.geometry.dispose();F.wave.material.dispose()}
  this.t0id=(this.t0id||0)+1;this.finState=null;this.finFires=null;this.galK=0;this.finPulse=0;this.lastDead=null;document.body.classList.remove('fin-blue','fin-green','fin-red','fin-on');if(this.duelReset)this.duelReset();
  const d=this.finDom;if(d){for(const k of['tint','beat','blue','flash'])d[k].style.opacity=0;d.card.classList.remove('go');d.track.classList.remove('on')}
  this.finaleSongOff();
 },
};
