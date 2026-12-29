// The Final Five. When five players are left the match becomes its own last act, and it grows with every player who falls:
//  5  the match stops for a short film of the five on the real map (finalfilm.js), then the finale song starts, muffled
//  4  drums join the song      2  the FINAL DUEL film      1  the last hit in slow motion, the final elimination again, the crowning, the victory screen
// The map stays the map: since v101 the finale never changes the sky, the light, the weather or the sea, and lights no fires (the user asked for that).
// Outbreak keeps its heartbeat, and in Chaos Rising every elimination sets off a chaos event. Characters and camera follow the bass of the song.
// Everything is local to each screen and driven by the alive count, so there are no network messages. The pause runs on every machine.
import * as THREE from 'three';
import {IMG,artKey,charTex} from './shared.js';
import * as W from './world.js';
import SONG from './3_PERSONS_LEFT.mp3';
import SONG_BLUE from './Aizo_x_Blood_Drain_Mashup.mp3';
import {clamp} from './data.js';
import {MapFilm,scout,prepJob,LEN} from './finalfilm.js';

export const FIN_COUNT=5;          // the finale starts when this many players are still alive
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

const CSS=`
#finTint,#finBeat,#finFlash{position:fixed;inset:0;pointer-events:none;opacity:0;z-index:1}
#finBeat{background:radial-gradient(ellipse at center,transparent 42%,rgba(255,60,20,.75) 105%)}
#finFlash{background:#fff;z-index:19}
body.fin-blue #finTint{background:radial-gradient(ellipse at center,transparent 45%,rgba(6,16,110,.6) 82%,rgba(3,8,60,.95) 104%)}
body.fin-blue #finBeat{background:radial-gradient(ellipse at center,transparent 42%,rgba(60,130,255,.8) 105%)}
body.fin-red #finBlue{background:rgb(255,128,104)}body.fin-green #finBlue{background:rgb(150,235,120)}
#finCard.duel #finPics{color:transparent}#finCard.duel #finPics i{display:none}#finCard.duel #finPics div{font-size:0}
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
#finCard::before{content:'';position:absolute;left:-4vw;right:-4vw;top:22%;bottom:4%;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--fc) 72%,#000) 18%,color-mix(in srgb,var(--fc) 72%,#000) 82%,transparent);transform:skewY(-2.2deg);z-index:-1;animation:finBand .45s cubic-bezier(.2,1,.3,1) backwards}
#finCard::after{content:'';position:absolute;left:0;right:0;top:20%;height:3px;background:linear-gradient(90deg,transparent,#fff,transparent);transform:skewY(-2.2deg);animation:finBand .7s .1s cubic-bezier(.2,1,.3,1) backwards}
@keyframes finBand{from{transform:skewY(-2.2deg) scaleX(0)}}
#finPics i{display:block;font:900 clamp(9px,1.2vw,13px) var(--disp,sans-serif);color:#ffd23d;font-style:normal;margin-top:1px}#finPics .top img{filter:drop-shadow(0 0 9px #ffd23d) drop-shadow(0 5px 0 rgba(0,0,0,.5))}#finPics .top::before{content:'♛';display:block;color:#ffd23d;font-size:clamp(15px,2.6vw,30px);line-height:.8;text-shadow:0 2px 0 #7a4a00}
#finRow div.top::before{content:'♛';position:absolute;right:2px;top:-1px;color:#ffd23d;font-size:13px;z-index:1;transform:skewX(6deg);text-shadow:0 1px 2px #000}
#finRow div.fall{animation:finFall .6s cubic-bezier(.3,0,.6,1)}@keyframes finFall{30%{transform:skewX(-6deg) scale(1.35)}60%{transform:skewX(-6deg) scale(.86) rotate(5deg)}}
#finRow div b{position:absolute;left:0;bottom:0;height:4px;background:#5cf08a;transition:width .3s}#finRow div.low b{background:#ff4a3a}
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
@media(max-width:1000px){body.fin-on #wxTag,body.fin-on #riftTag{display:none!important}}
`;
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
  pics.replaceChildren(...ents.slice(0,5).map(e=>{const d=document.createElement('div'),i=document.createElement('img');i.src=this.finPic(e);i.alt='';d.append(i,e.name||'');const q=document.createElement('i');q.textContent=(e.kills||0)+(e.kills===1?' elimination':' eliminations');d.append(q);if(this.finTop(ents)===e)d.className='top';return d}));
  c.classList.toggle('duel',!!duel);c.classList.remove('go');void c.offsetWidth;c.classList.add('go')},
 // the one with the most eliminations wears the crown (nobody does when it is level at nothing)
 finTop(L){let b=null;for(const e of L)if(e.alive!==false&&(e.kills||0)>0&&(!b||e.kills>b.kills))b=e;return b},
 finUnits(){return new Set(this.list.filter(e=>e.alive).map(e=>e.team)).size},
 finaleTrack(F){
  const d=this.finDom,row=d.track.querySelector('#finRow');
  if(!F.els){F.els=F.five.map(e=>{const q=document.createElement('div'),i=document.createElement('img');i.src=this.finPic(e);i.alt=e.name||'';q.append(i);if(e===this.me)q.className='me';return q});row.replaceChildren(...F.els);d.track.classList.add('on')}
  const top=this.finTop(F.five);F.five.forEach((e,i)=>{const q=F.els[i];if(!e.alive&&!q.classList.contains('out'))q.classList.add('fall');q.classList.toggle('out',!e.alive);q.classList.toggle('top',e===top)});
  const n=this.aliveCount(),u=this.finUnits();d.track.querySelector('#finLeft').textContent=this.teamMode?(u===1?'Last squad':u+' squads · '+n+' left'):n+' left'},
 // slow motion: a time scale that everyone runs through together. Counted in real frame time.
 finaleSlow(dt){
  const F=this.finState;if(F&&F.safe>0)F.safe-=dt;if(F&&F.film){const f=F.film;f.t+=dt;f.dt=dt;if(f.t<LEN[f.k])return dt*.004;F.film=null;this.filmOn(false);this.vicSkipOff();if(f.done)f.done()}
  if(!F||!F.slow)return dt;
  F.slow.t+=dt;const s=F.slow,u=s.t/s.d;if(u>=1){F.slow=null;return dt}
  const k=u<.12?u/.12:u>.7?(1-u)/.3:1;return dt*(1-(1-s.k)*k)},
 finaleStart(F){
  const n=this.aliveCount();F.on=true;F.t=0;F.look=this.gm==='melee'?'blue':this.gm==='outbreak'?'green':'red';F.blue=F.look==='blue';F.five=this.list.filter(e=>e.alive);F.stage=6;F.boltT=2;F.heart=0;
  document.body.classList.toggle('fin-blue',F.blue);document.body.classList.toggle('fin-green',F.look==='green');document.body.classList.toggle('fin-red',F.look==='red');document.body.classList.add('fin-on');
  const d=this.finaleDom();d.tint.style.opacity=0;
  this.finaleSongOn();this.finaleAnalyser();
  if(n>2&&this.finFilmStart('five',F.five))return;
  this.audio.play('horn');F.slow={t:0,d:1.05,k:.28};
  if(n>2)this.finCardShow(n===5?'Final five':'Final '+n,this.teamMode?this.finUnits()+' squads left':'Only one walks away',F.five);
 },
 finaleStage(F,n){
  // n players left; fires every time the number drops
  F.stage=n;this.finaleSongOpen(n);this.finaleTrack(F);
  const units=this.finUnits();
  if(!F.duel&&units===2&&n<=(this.teamMode?5:2)){F.duel=true;const al=this.list.filter(e=>e.alive),a=al.find(e=>e===this.me)||al[0],b=al.find(e=>e.team!==a.team);
   if(n===2&&this.finFilmStart('duel',[a,b])){}else{this.finCardShow(this.teamMode&&n>2?'Last two squads':'Final duel',(a.name||'?')+(this.teamMode?"'s squad":'')+' vs '+(b.name||'?')+(this.teamMode?"'s squad":''),[a,b],true);this.audio.play('boom',null,1);this.finaleFlash(.5)}}
  if(this.gm==='chaos'&&this.role!=='client'&&n>1&&F.t>2&&this.chaosEvent)this.chaosEvent();
 },
 finaleFlash(k){const d=this.finDom;if(!d)return;const e=d.flash;k*=this.calmFx()?.25:1;e.style.transition='none';e.style.opacity=k;void e.offsetWidth;e.style.transition='opacity .5s';e.style.opacity=0},
 // every frame: decide when the finale starts, then run the stages, the beat and the scenery
 finaleUpdate(dt){
  const F=this.finState||(this.finState={on:false,done:false,prev:99,t:0,beat:{avg:0,cool:0,pulse:0,minLevel:14}});
  const n=this.aliveCount(),busy=!!(this.duelShow&&(this.duelShow.fin||this.duelShow.t>8.5));   // a katana duel that is about to end may finish first
  if(n<=8&&n>1&&this.state==='play'){if(!F.pre){F.pre=1;F.spot={x:0,z:0,s:-1e8,n:0};this.filmPics(this.list.filter(e=>e.alive))}if(F.spot.n<900)scout(this,F.spot,6)}
  if(!F.done&&!this.dr&&!this.rb&&!this.over&&n<=FIN_COUNT&&n>1&&this.state!=='bus'&&n<this.list.length&&!busy&&!this.krBusy){F.done=true;this.finaleStart(F)}   // also when two players fall at once and 6 becomes 4; a tiny match waits for its first elimination
  F.prev=n;
  if(!F.on)return;
  F.t+=dt;if(n<F.stage&&!this.over&&!busy)this.finaleStage(F,n);
  if(F.els&&(F.hpT=(F.hpT||0)-dt)<=0){F.hpT=.25;F.five.forEach((e,i)=>{const q=F.els[i];let b=q.lastElementChild;if(b.tagName!=='B'){b=document.createElement('b');q.append(b)}const k=e.alive?clamp(e.hp/(e.maxHp||100),0,1):0;b.style.width=k*100+'%';q.classList.toggle('low',k<.35)})}
  const d=this.finDom,cam=this.camera.position,calm=this.calmFx(),k=clamp(F.t/6,0,1);
  const b=beatStep(F.beat,this.finaleBass(),dt);
  if(b.hit){                                                 // on each beat: a camera kick, and from four players on a drum under the song
   this.view.shake=Math.min(1,this.view.shake+(F.stage<=3?.34:.2)*b.strength*(calm?.5:1));
   if(F.stage<=4&&!this.over)this.audio.play('drum',null,.35+.3*b.strength);
  }
  if(F.look==='green'&&!this.over){F.heart-=dt;if(F.heart<=0){F.heart=F.stage<=2?.62:F.stage<=3?.8:1;this.audio.play('heart',null,.9);F.beat.pulse=Math.max(F.beat.pulse,.8)}}
  this.finPulse=b.pulse*(calm?.5:1);
  d.beat.style.opacity=(b.pulse*b.pulse*.3*k*(calm?.2:1)).toFixed(3);
 },
 // the last hit. Returns true when it takes over: slow motion, frozen frame, gold burst, the elimination again, then done() opens the victory screen.
 finaleEnd(ev,done){
  const F=this.finState;if(!F||!F.on||F.ended)return false;F.ended=true;F.stage=1;this.finaleTrack(F);
  const w=this.ents.get(ev.win),v=this.lastDead,d=this.finDom,run=this.t0id=(this.t0id||0)+1,later=(ms,fn)=>setTimeout(()=>{if(run===this.t0id&&this.running)fn()},ms);
  F.slow={t:0,d:1.5,k:.1};this.audio.play('dlFinal');this.finaleFlash(.75);this.view.shake=1;
  const P=v?v.pos:w&&w.pos;
  if(P){for(let i=0;i<5;i++)this.fx.burst(P.x,P.y+1,P.z,30,5+i*2.4,i%2?'#ffd23d':'#fff3b0',1.8,3,1);for(let i=0;i<4;i++)this.fx.ring(P,3+i*2.4,i%2?'#ffffff':'#ffd23d',.6+i*.25)}
  later(1500,()=>{const wrap=()=>{this.finaleFlash(.5);F.gold=1;document.body.classList.remove('fin-on');d.track.classList.remove('on');const won=w?[w,...this.list.filter(e=>e!==w&&e.team===w.team&&e.alive)]:[];if(!this.running||run!==this.t0id)return;if(!this.victoryStart(w,won,done))done()};if(!this.dr&&!this.rumble&&this.finishFilm(wrap))return;                                          // the final elimination once more, from the replay buffer
   if(v&&this.recBuf&&this.recBuf.length&&!this.replay){this.replayGap=this.t-(v.deadAt||this.t);this.replay={w0:performance.now(),tEnd:Math.min(this.t,(v.deadAt||this.t)+.35),killer:w&&w!==v?w:null,victim:v,cam0:this.camera.position.clone(),fin:true};this.replayBars(true);this.barsEl[0].textContent='FINAL ELIMINATION'}
   later(this.replay?3400:200,()=>{if(this.replay&&this.replay.fin)this.endReplay();if(this.barsEl)this.barsEl[0].textContent='REPLAY';F.gold=1;document.body.classList.remove('fin-on');d.track.classList.remove('on');this.finaleFlash(.6);
    if(w&&w.pos)for(let i=0;i<4;i++)this.fx.burst(w.pos.x,w.pos.y+1.5,w.pos.z,30,6+i*2,i%2?'#ffd23d':'#fff3b0',1.6,4,1);
    const won=w?[w,...this.list.filter(e=>e!==w&&e.team===w.team&&e.alive)]:[];if(!this.victoryStart(w,won,done))done()})});
  return true},
 // the pictures of these players, loaded before a film needs them
 filmPics(L){for(const e of L)try{const k=artKey(e.char,e.cos);for(const v of['front','side','back'])charTex(k,v)}catch(err){}},
 // v101: the films. Returns true when one has drawn the frame. Without the film stage (it could not be built) the old cards are shown.
 finFilmStart(k,ents,done){const F=this.finState;if(!F)return false;F.safe=LEN[k]+.9;if(this.duelShow||!ents.length||this.finBad)return false;const S=F.spot||(F.spot={x:0,z:0,s:-1e8,n:0});if(S.s>-1e8&&W.H(S.x,S.z)<W.FLOOD.y+.8)S.s=-1e8;if(S.s<0)scout(this,S,S.s>-1e8?60:260);if(S.s<=-1e8)return false;   // the tide may have taken the spot
  this.filmPics(ents);F.film=prepJob({k,t:0,dt:0,ents:ents.slice(0,5),look:F.look||'red',team:!!this.teamMode,sub:this.teamMode?this.finUnits()+' squads left':'Only one walks away',done});return true},
 finalFilm(){const f=this.finState&&this.finState.film;if(!f){this.finFilmEnd();return false}
  try{if(!this.finCam||this.finCam.J!==f){this.finFilmEnd();if(this.replay)this.endReplay();this.finCam=new MapFilm(this,f,this.finState.spot)}this.filmOn(true);const dt=f.dt||0;f.dt=0;const cam=this.camera;this.finCam.draw(Math.min(f.t,LEN[f.k]-.001),dt);
   this.sky.position.copy(cam.position);this.sunAt(cam);this.audio.listener={x:cam.position.x,y:cam.position.y,z:cam.position.z,yaw:cam.rotation.y};this.renderWorld(cam,null);return true}
  catch(e){console.error(e);this.finBad=true;f.t=99;this.finFilmEnd();if(f.k!=='crown')this.finCardShow(f.k==='duel'?'Final duel':f.ents.length===5?'Final five':'Final '+f.ents.length,f.sub,f.ents,f.k==='duel');return false}},
 finFilmEnd(){const c=this.finCam;if(c){this.finCam=null;try{c.end()}catch(e){}}},
 // match start and end (cleanup): the finale ends and the normal music comes back
 finaleReset(){
  this.finFilmEnd();this.vicStop(false);this.vicSkipOff();
  this.t0id=(this.t0id||0)+1;this.filmOn(false);this.finState=null;this.galK=0;this.finPulse=0;this.lastDead=null;document.body.classList.remove('fin-blue','fin-green','fin-red','fin-on');if(this.duelReset)this.duelReset();
  const d=this.finDom;if(d){for(const k of['tint','beat','blue','flash'])d[k].style.opacity=0;d.card.classList.remove('go');d.track.classList.remove('on')}
  this.finaleSongOff();
 },
};
