// proximity profiles: ref = distance where a sound is at half strength, max = silent beyond this (metres),
// lp / lpD = how fast distant sounds lose their highs
import {emoteSound} from './emosound.js';
import NOCTURNE from './nocturne-op9-no2.mp3';
import GYM1 from './gymnopedie-1.mp3';
const GUN={ref:9,max:170,lp:15000,lpD:20};
const PROX={
 strap:{ref:9,max:110,lp:14000,lpD:24},
 ar:GUN,smg:GUN,sg:GUN,pi:GUN,fun:GUN,laser:GUN,launch:GUN,
 sn:{ref:13,max:280,lp:14000,lpD:30},
 quiet:{ref:4,max:45,lp:9000,lpD:10},
 expl:{ref:15,max:280,lp:14000,lpD:30},
 chest:{ref:6,max:70,lp:16000,lpD:14},
 pick:{ref:5,max:50,lp:16000,lpD:14},
 emote:{ref:12,max:160,lp:15000,lpD:25},
 default:{ref:7,max:90,lp:16000,lpD:18}
};
export class Audio{
 constructor(){this.ctx=null;this.master=null;this.sfxG=null;this.musG=null;this.vol={master:.8,sfx:.9,music:.4};this._l={x:0,y:0,z:0,yaw:0};this.emos=new Set();this.opt={};this.musicOn=false;this.step=0;this.mode='menu';this.bufs=new Map()}
 get listener(){return this._l}
 set listener(v){this._l=v;if(this.emos.size)this.tickEmotes()}
 init(){if(this.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C();this.master=this.ctx.createGain();this.sfxG=this.ctx.createGain();this.musG=this.ctx.createGain();this.wire();
  const len=this.ctx.sampleRate;this.noiseBuf=this.ctx.createBuffer(1,len,this.ctx.sampleRate);const d=this.noiseBuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;this.apply();this.startMusic()}catch(e){this.ctx=null}}
 // v112: every kind of sound has its own volume. Everything out in the world goes through worldG, so Dead Air can hush or muffle all of it at once
 wire(){const c=this.ctx,g=()=>c.createGain();this.worldG=g();this.worldG.connect(this.master);this.sfxG.connect(this.worldG);for(const k of['ambG','voxG','stepG','emoG']){this[k]=g();this[k].connect(this.worldG)}for(const k of['uiG','cutG']){this[k]=g();this[k].connect(this.master)}this.duckG=g();this.musG.connect(this.duckG);this.duckG.connect(this.master);
  this.comp=c.createDynamicsCompressor();this.comp.threshold.value=-34;this.comp.knee.value=22;this.comp.ratio.value=9;this.comp.attack.value=.004;this.comp.release.value=.28;this.compG=g();this.compG.gain.value=1.7;this.comp.connect(this.compG);this.outG=g();this.outG.connect(c.destination);
  document.addEventListener('visibilitychange',()=>this.apply())}
 apply(){if(!this.ctx)return;const v=this.vol,o=this.opt,n=x=>x===undefined?v.sfx:x;this.master.gain.value=o.bgMute!==false&&document.hidden?0:v.master;this.sfxG.gain.value=v.sfx;this.musG.gain.value=v.music*.35;this.ambG.gain.value=n(v.amb);this.voxG.gain.value=n(v.vox);this.stepG.gain.value=n(v.step);this.emoG.gain.value=n(v.emo);this.uiG.gain.value=n(v.ui);this.cutG.gain.value=n(v.cut);
  const r=(o.night?1:0)+(o.mono?2:0);if(r!==this.route){this.route=r;this.master.disconnect();this.compG.disconnect();let q=this.master;if(o.night){q.connect(this.comp);q=this.compG}q.connect(this.outG);this.outG.channelCount=o.mono?1:2;this.outG.channelCountMode=o.mono?'explicit':'max'}this.duckTo(this.emos.size?undefined:0);this.tickEmotes()}
 // which volume a sound belongs to
 busOf(name){return name==='step'?this.stepG:name==='ui'||name==='click'||name==='popup'||name==='quest'?this.uiG:this.sfxG}
 // Season 2: the low hum of an infected place. g is 0..1; created on first use, then only its volume moves.
 setFungusHum(g){
  const c=this.ctx;if(!c||!this.sfxG)return;
  if(!this.hum){if(g<.02)return;
   const out=c.createGain();out.gain.value=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;lp.connect(out);out.connect(this.ambG);
   const mk=(f,type,gain)=>{const o=c.createOscillator();o.type=type;o.frequency.value=f;const q=c.createGain();q.gain.value=gain;o.connect(q);q.connect(lp);o.start();return o};
   const a=mk(55,'sine',.55),b=mk(82.6,'triangle',.3),d=mk(110.4,'sine',.18);
   const lfo=c.createOscillator();lfo.frequency.value=.17;const lg=c.createGain();lg.gain.value=9;lfo.connect(lg);lg.connect(b.frequency);lfo.start();
   const lfo2=c.createOscillator();lfo2.frequency.value=.09;const lg2=c.createGain();lg2.gain.value=140;lfo2.connect(lg2);lg2.connect(lp.frequency);lfo2.start();
   this.hum={out,nodes:[a,b,d,lfo,lfo2]}}
  this.hum.out.gain.setTargetAtTime(Math.max(0,Math.min(1,g))*.22,c.currentTime,.6)}
 // v102: the weather you hear. rain and wind are 0..1, open is 1 under the sky and 0 indoors (then the rain turns into a dull drumming on the roof)
 setWeather(rain,wind,open){
  const c=this.ctx;if(!c||!this.sfxG)return;
  if(!this.wxA){if(rain<.02&&wind<.08)return;
   const L=c.sampleRate*5,mk=(col)=>{const b=c.createBuffer(1,L,c.sampleRate),d=b.getChannelData(0);let l=0,p=0;for(let i=0;i<L;i++){const w=Math.random()*2-1;l=l*.97+w*.03;p=.6*p+w*.4;d[i]=col?l*9:p*.8+(Math.random()<.0011?(Math.random()*2-1)*1.7:0)}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[L-4000+i]*(1-k)}const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=(L-4000)/c.sampleRate;return s};
   const out=c.createGain();out.gain.value=.9;out.connect(this.ambG);const F=(t,f,q)=>{const x=c.createBiquadFilter();x.type=t;x.frequency.value=f;if(q)x.Q.value=q;return x},G=()=>{const g=c.createGain();g.gain.value=0;return g};
   const hiss=mk(0),low=mk(1),hp=F('highpass',900),lp=F('lowpass',9000),gr=G(),dl=F('lowpass',420),gd=G(),bw=F('bandpass',380,.7),gw=G(),ww=F('bandpass',1150,5),gh=G();
   hiss.connect(hp);hp.connect(lp);lp.connect(gr);gr.connect(out);low.connect(dl);dl.connect(gd);gd.connect(out);low.connect(bw);bw.connect(gw);gw.connect(out);hiss.connect(ww);ww.connect(gh);gh.connect(out);hiss.start();low.start();this.wxA={gr,gd,gw,gh,lp,bw,ww}}
  const A=this.wxA,t=c.currentTime,S=(p,v,k=.35)=>p.setTargetAtTime(v,t,k),o=.12+.88*open;
  S(A.gr.gain,rain*.15*o);S(A.lp.frequency,1400+7600*open);S(A.gd.gain,rain*(.30*(1-open)+.10));S(A.gw.gain,wind*.55*(.35+.65*open),.6);S(A.bw.frequency,240+wind*520,.5);S(A.gh.gain,Math.max(0,wind-.35)*.10*(1.2-open*.5),.5);S(A.ww.frequency,700+wind*900,.7)}
 // thunder from d metres away: close by it cracks, far off only the rolling is left
 thunder(d,k=1){const c=this.ctx;if(!c||!this.sfxG)return;const g=c.createGain();g.gain.value=k*Math.max(.16,1.1-d/1900);g.connect(this.ambG);const near=Math.max(0,1-d/420);
  if(near>0){this.noise(.18,9000,1200,1.1*near,'highpass',g);this.noise(.5,5200,240,1.1*near,'lowpass',g,.03);this.tone(64,.7,.7*near,'sine',g,26)}
  const n=4+(Math.random()*4|0);let t=near>0?.1:0;for(let i=0;i<n;i++){this.noise(1.1+Math.random()*1.5,(520-Math.min(330,d*.2))*(.6+Math.random()*.7),42,(.95-i*.09)*(.55+Math.random()*.5),'lowpass',g,t);t+=.16+Math.random()*.55}}
 setVol(s){const p=k=>(s[k]===undefined?s.sfx:s[k])/100;this.vol={master:s.master/100,sfx:s.sfx/100,music:s.music/100,emo:p('emo'),amb:p('amb'),ui:p('ui'),vox:p('vox'),step:p('steps'),cut:p('cuts')};this.opt={emoOthers:s.emoOthers,emoDist:s.emoDist,emoDuck:s.emoDuck,night:!!s.nightA,mono:!!s.mono,bgMute:s.bgMute};this.apply()}
 resume(){if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();this.resumeMusic()}
 // v107: at most so many voices at once. A big fight can ask for hundreds, and nobody can hear the difference, but a phone can feel it
 full(s){this.nv=(this.nv||0)+1;s.onended=()=>{this.nv--}}
 noise(dur,f0,f1,g,type='lowpass',dest,delay=0){if(this.nv>110)return;const c=this.ctx,s=c.createBufferSource();this.full(s);s.buffer=this.noiseBuf;const f=c.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(f0,c.currentTime+delay);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),c.currentTime+delay+dur);const ga=c.createGain();ga.gain.setValueAtTime(g,c.currentTime+delay);ga.gain.exponentialRampToValueAtTime(.001,c.currentTime+delay+dur);s.connect(f);f.connect(ga);ga.connect(dest);s.start(c.currentTime+delay,Math.random()*.5,dur+.05)}
 tone(freq,dur,g,type='sine',dest,f1,delay=0){if(this.nv>110)return;const c=this.ctx,o=c.createOscillator();this.full(o);o.type=type;o.frequency.setValueAtTime(freq,c.currentTime+delay);if(f1)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),c.currentTime+delay+dur);const ga=c.createGain();ga.gain.setValueAtTime(g,c.currentTime+delay);ga.gain.exponentialRampToValueAtTime(.001,c.currentTime+delay+dur);o.connect(ga);ga.connect(dest);o.start(c.currentTime+delay);o.stop(c.currentTime+delay+dur+.05)}
 // play a sound; pos optional {x,y,z}. Positional sounds fade with distance from the listener,
 // get muffled as they travel (low-pass), and are dropped entirely past their max range.
 // v104: the little tunes of the victory scenes. They have their own volume, so skipping a scene stops them
 tune(n){this.tuneOff();if(!this.ctx||!this.sfxG)return;const g=this.tuneG=this.ctx.createGain();g.gain.value=.55;g.connect(this.cutG);const T=(f,d,v,ty,at,to)=>this.tone(f,d,v,ty,g,to||null,at),N=(d,a,b,v,ty,at)=>this.noise(d,a,b,v,ty,g,at),m=k=>440*Math.pow(2,(k-69)/12);
  if(n==='wave'){const b=60/124,ch=[[57,64,69,73],[62,66,69,74],[64,68,71,76],[57,64,69,76]];for(let i=0;i<19;i++){const t=i*b;T(92,.2,.7,'sine',t,38);if(i%2)N(.12,2600,900,.3,'bandpass',t);N(.04,8000,6000,.12,'highpass',t+b/2);const c=ch[(i>>2)%4];for(let k=0;k<4;k++)T(m(c[k%4]+12),.22,.16,'triangle',t+k*b/4);T(m(c[0]-24),.34,.4,'sawtooth',t)}[69,73,76,81,80,76,73,76,78,81,83,81].forEach((k,i)=>T(m(k),.5,.24,'square',i*b*1.5))}
  if(n==='feast'){const b=60/138,R=[48,55,50,55,52,55,53,55];for(let i=0;i<23;i++){const t=i*b;T(m(R[i%8]-12),.26,.55,'triangle',t);T(92,.12,.5,'sine',t,45);N(.05,6500,3500,.2,'highpass',t+b/2);for(const q of[12,16,19])T(m(R[i%8]+q),.1,.09,'square',t+b/2)}[72,76,79,76,81,79,76,72,74,77,81,77,83,81,79,84,88,84,79,84].forEach((k,i)=>T(m(k),.26,.2,'square',i*b*1.15,m(k)*1.01))}
  if(n==='beach'){const b=60/112,ch=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]];for(let i=0;i<19;i++){const t=i*b,c=ch[(i>>2)%4];T(88,.18,.6,'sine',t,40);if(i%2)N(.1,3000,1200,.28,'bandpass',t);for(const h of[.25,.75])N(.04,7500,5000,.13,'highpass',t+b*h);for(const k of c){T(m(k+12),.12,.13,'triangle',t+b*.5);T(m(k+12),.1,.09,'triangle',t+b*.75)}T(m(c[0]-12),.3,.4,'triangle',t)}[79,76,79,84,81,79,76,72,77,81,84,81,79,83,86,83,84,88].forEach((k,i)=>{T(m(k),.36,.2,'sine',i*b*1.02);T(m(k+12),.22,.07,'triangle',i*b*1.02)})}
  if(n==='fungus'){[[0,33],[2.3,32],[4.6,29],[6.6,31],[8.2,33]].forEach(([t,k])=>{for(const q of[0,7,12,15])T(m(k+q),2.5,q?.15:.36,'sawtooth',t,m(k+q)*.995);T(m(k-12),2.4,.5,'sine',t)});for(let i=0;i<20;i++){T(58,.34,i%2?.35:.7,'sine',i*.54,30);if(i>7)N(.12,1400,300,.35,'bandpass',i*.54)}[69,72,76,75,72,68,71,74,77,76,72,81,80,81,84].forEach((k,i)=>T(m(k),.8,.15,'triangle',.5+i*.66,m(k)*1.005))}
  if(n==='moon'){[[0,41],[2.4,48],[4.8,45],[7.2,53]].forEach(([t,k])=>{for(const q of[0,7,12,16])T(m(k+q),2.9,.16,'triangle',t);T(m(k-12),2.6,.34,'sine',t)});[72,79,76,84,83,79,76,79,88,86,84,91].forEach((k,i)=>{T(m(k),1.3,.17,'sine',2.6+i*.55);T(m(k),1.1,.07,'sine',2.75+i*.55)})}
  if(n==='rock'){const b=60/152,R=[40,40,43,45,40,40,47,45];for(let i=0;i<24;i++){const t=.95+i*b,k=R[(i>>1)%8];T(92,.17,.9,'sine',t,38);if(i%2)N(.14,3000,700,.45,'bandpass',t);N(.04,9000,7000,.16,'highpass',t);N(.04,9000,7000,.12,'highpass',t+b/2);for(const h of[0,b/2])for(const q of[0,7,12])T(m(k+q),.2,.11,'sawtooth',t+h)}[76,79,81,83,81,79,76,74,76,79,83,86,88,86,83,81,83,79,76,88].forEach((k,i)=>{T(m(k),.3,.16,'sawtooth',.95+i*b*1.15,m(k)*1.02);T(m(k+12),.2,.05,'square',.95+i*b*1.15)});for(let i=0;i<3;i++)T(180,.1,.6,'square',.25+i*.24,140)}}
  // v106
 tuneOff(){const g=this.tuneG;if(!g)return;this.tuneG=null;try{g.gain.setTargetAtTime(0,this.ctx.currentTime,.08);setTimeout(()=>g.disconnect(),700)}catch(e){}}
 play(name,pos,gain=1){
  if(!this.ctx||this.nv>90)return;let pan=0,cut=20000;
  if(pos){
   const L=this.listener,P=PROX[name]||PROX.default;
   const dx=pos.x-L.x,dz=pos.z-L.z,d=Math.hypot(dx,dz,((pos.y===undefined?L.y:pos.y)-L.y)*.5);
   if(!(d<=P.max))return;
   const q=d/P.ref;gain*=1/(1+q*q);if(gain<.02)return;
   cut=Math.max(650,P.lp/(1+d/P.lpD));
   const rx=Math.cos(L.yaw),rz=-Math.sin(L.yaw);pan=Math.max(-1,Math.min(1,(dx*rx+dz*rz)/(d+1)));
  }
  const c=this.ctx,bus=this.busOf(name);
  const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;f.Q.value=.6;
  const g=c.createGain();g.gain.value=gain;f.connect(g);
  if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(bus)}else g.connect(bus);
  const dest=f;
  switch(name){
   case'ar':this.noise(.12,5000,600,.8,'lowpass',dest);this.tone(140,.1,.5,'square',dest,60);break;
   case'smg':this.noise(.08,6000,900,.6,'lowpass',dest);this.tone(200,.06,.3,'square',dest,90);break;
   case'sg':this.noise(.3,3500,300,1,'lowpass',dest);this.tone(90,.25,.8,'sawtooth',dest,40);break;
   case'sn':this.noise(.5,6000,200,1,'lowpass',dest);this.tone(70,.4,.9,'sawtooth',dest,30);break;
   case'pi':this.noise(.1,4500,700,.7,'lowpass',dest);this.tone(180,.08,.4,'square',dest,80);break;
   case'quiet':this.noise(.06,3000,800,.25,'lowpass',dest);break;
   case'laser':this.tone(1200,.08,.25,'sawtooth',dest,300);break;
   case'launch':this.noise(.3,2000,200,.8,'lowpass',dest);this.tone(120,.3,.6,'triangle',dest,50);break;
   case'fun':this.tone(300,.18,.5,'triangle',dest,700);this.tone(500,.15,.3,'square',dest,200,.05);break;
   case'melee':this.noise(.12,2500,500,.5,'bandpass',dest);break;
   // v74 duel cutscene
   case'dlStart':this.tone(80,.9,.5,'sawtooth',dest,640);this.noise(.9,300,6000,.45,'bandpass',dest);this.tone(70,.8,1,'sine',dest,25,.85);this.noise(.5,2500,100,.9,'lowpass',dest,.85);break;
   case'dlWhoosh':this.noise(.4,400,5200,.7,'bandpass',dest);this.tone(300,.35,.2,'sine',dest,1400);break;
   case'dlClash':this.tone(2400,.5,.22,'square',dest,1800);this.tone(3100,.7,.16,'sine',dest);this.tone(1500,.4,.2,'sawtooth',dest,1100);this.noise(.14,9000,3000,.9,'highpass',dest);break;
   case'dlBoom':this.tone(95,.75,1,'sine',dest,26);this.noise(.6,1800,80,.9,'lowpass',dest);break;
   case'dlFinal':this.tone(80,1.1,1,'sine',dest,22);this.noise(1.3,6000,260,.8,'lowpass',dest);this.tone(1200,1.8,.16,'sine',dest,880);this.tone(2400,1.4,.1,'sine',dest,1800,.05);this.noise(.15,9000,3000,1,'highpass',dest);break;
   case'reload':this.tone(900,.04,.3,'square',dest);this.tone(500,.05,.3,'square',dest,null,.35);this.noise(.05,4000,2000,.2,'highpass',dest,.7);break;
   case'empty':this.tone(300,.05,.3,'square',dest);break;
   case'snore':this.noise(.75,300,900,.5,'bandpass',dest);this.tone(70,.7,.35,'sawtooth',dest,95);break;
   case'hit':this.tone(1100,.05,.4,'square',dest,700);break;
   case'head':this.tone(1800,.08,.5,'square',dest,1200);this.tone(900,.1,.3,'triangle',dest);break;
   case'hurt':this.tone(180,.15,.6,'sawtooth',dest,80);this.noise(.1,800,200,.4,'lowpass',dest);break;
   case'kill':this.tone(660,.12,.5,'triangle',dest);this.tone(990,.2,.5,'triangle',dest,null,.1);break;
   case'expl':this.noise(1.1,2500,60,1.4,'lowpass',dest);this.tone(70,.9,1,'sine',dest,25);break;
   case'pick':this.tone(600,.07,.4,'triangle',dest,900);this.tone(900,.1,.4,'triangle',dest,1200,.06);break;
   case'spore':this.noise(.12,1800,500,.35,'bandpass',dest);this.tone(420,.12,.3,'sine',dest,200);this.tone(900,.06,.15,'triangle',dest,500);break;
   case'infect':this.tone(160,.35,.4,'sawtooth',dest,70);this.noise(.3,900,200,.35,'lowpass',dest);this.tone(520,.2,.2,'sine',dest,300,.05);break;
   case'strap':this.noise(.6,2600,300,.7,'bandpass',dest);this.tone(110,.5,.6,'sine',dest,45);this.tone(240,.35,.3,'sawtooth',dest,90,.05);this.noise(.9,900,200,.35,'lowpass',dest,.1);break;
   case'pod':this.tone(200,.4,.45,'sine',dest,90);this.noise(.35,2200,400,.4,'bandpass',dest);this.tone(700,.25,.3,'triangle',dest,1300,.1);this.tone(1100,.3,.25,'sine',dest,1700,.18);break;
   case'chest':this.tone(300,.15,.4,'triangle',dest,600);this.tone(600,.2,.5,'triangle',dest,1200,.1);this.tone(1200,.3,.4,'sine',dest,null,.2);break;
   case'ab':this.tone(200,.35,.5,'sawtooth',dest,900);this.noise(.3,300,3000,.3,'bandpass',dest);break;
   case'slam':this.tone(120,.5,.9,'sine',dest,30);this.noise(.5,2500,100,.8,'lowpass',dest);break;
   case'burn':this.noise(.7,300,2600,.6,'bandpass',dest);this.noise(.9,900,200,.5,'lowpass',dest,.05);break;
   case'dlDraw':this.noise(.34,2600,9500,.42,'bandpass',dest);this.tone(2900,.55,.12,'sine',dest,3900,.05);this.tone(4350,.5,.07,'sine',dest,5200,.07);break;
   case'dlSheath':this.noise(.3,5200,1500,.3,'bandpass',dest);this.tone(1750,.09,.4,'square',dest,900,.27);this.noise(.05,6000,2500,.8,'highpass',dest,.27);break;
   case'dlCut':this.noise(.09,11000,3000,1.2,'highpass',dest);this.tone(5200,1.5,.16,'sine',dest,2600);this.tone(3470,1.7,.12,'sine',dest,2900);this.tone(48,1.2,1.1,'sine',dest,24,.03);break;
   case'dlPiano':[[523,0],[784,.22],[1047,.44],[1319,.66],[1175,.98],[988,1.2],[784,1.42]].forEach(([f,t],i)=>{this.tone(f,1.5,.26,'sine',dest,f,t);this.tone(f*2,.9,.09,'sine',dest,f*2,t);if(i%3===0)this.tone(f/4,1.9,.24,'triangle',dest,f/4,t)});break;
   case'conch':{for(const[f,g0]of[[196,.55],[294,.3],[98,.4]])this.tone(f*.85,.75,g0,'sawtooth',dest,f*1.02);this.noise(.5,900,300,.5,'bandpass',dest);break}
   case'bow':this.noise(.16,1400,5200,.5,'bandpass',dest);this.tone(190,.22,.5,'triangle',dest,95);this.tone(520,.1,.2,'sine',dest,1100);break;
   case'bowdraw':this.tone(120,.7,.13,'sawtooth',dest,240);this.noise(.7,500,1300,.1,'bandpass',dest);break;
   case'squish':this.noise(.22,900,260,.8,'lowpass',dest);this.tone(260,.2,.5,'sine',dest,90);this.tone(540,.09,.25,'triangle',dest,900,.05);break;
   case'magnet':this.tone(92,.09,.3,'sawtooth',dest,104);this.tone(184,.09,.14,'square',dest,190);break;
   case'thunder1':this.noise(.5,7000,120,1,'lowpass',dest);this.tone(1500,.07,.3,'square',dest,200);this.tone(62,.5,.8,'sine',dest,30);break;
   case'frostray':this.tone(1700+Math.random()*300,.08,.11,'sine',dest,2500);this.noise(.07,6500,8500,.13,'highpass',dest);break;
   case'freeze':[1319,1760,2349,3136].forEach((f,i)=>this.tone(f,.4,.17,'sine',dest,f*1.02,i*.05));this.noise(.4,8000,3000,.3,'highpass',dest);break;
   case'toss':this.noise(.3,500,2600,.6,'bandpass',dest);this.tone(240,.2,.25,'triangle',dest,420);break;
   case'bees':this.tone(205+Math.random()*40,.34,.13,'sawtooth',dest,225);this.tone(262,.34,.09,'sawtooth',dest,240);break;
   case'squeak':this.tone(620,.13,.4,'triangle',dest,1250);this.tone(1150,.2,.36,'triangle',dest,540,.13);break;
   case'warp5':this.tone(260,1.2,.25,'sine',dest,1100);this.tone(267,1.2,.2,'triangle',dest,1140);break;
   // v126: Pixel Panic's own noises, made here from scratch
   case'cwnew':for(const[i,f]of[[0,196],[1,196],[2,294],[3,277]]){this.tone(f,i===3?.55:.11,.26,'sawtooth',dest,i===3?f*.97:0,i*.11);this.tone(f*1.5,i===3?.5:.1,.14,'square',dest,0,i*.11)}this.noise(.5,5000,400,.25,'bandpass',dest,.33);break;
   case'cwalarm':for(let i=0;i<4;i++)this.tone(i%2?620:930,.13,.24,'square',dest,0,i*.14);this.tone(70,.6,.5,'sine',dest,32);break;
   case'cwhonk':this.tone(311,.09,.26,'square',dest,466);this.tone(415,.13,.2,'sawtooth',dest,622,.07);break;
   case'cwding':this.tone(1568,.5,.3,'triangle',dest);this.tone(2093,.6,.22,'sine',dest,0,.03);this.tone(3136,.35,.1,'sine',dest,0,.05);break;
   case'cwthwack':this.noise(.09,3200,300,.7,'lowpass',dest);this.tone(190,.18,.55,'square',dest,46);this.tone(880,.22,.18,'sawtooth',dest,180,.04);break;
   case'cwbeat':this.tone(58,.16,.62,'sine',dest,38);this.tone(50,.18,.46,'sine',dest,32,.17);break;
   case'cwstomp':this.tone(74,.2,.85,'sine',dest,34);this.noise(.11,420,90,.5,'lowpass',dest);break;
   case'cwboo2':this.tone(300,.5,.28,'sine',dest,620);this.tone(620,.4,.22,'triangle',dest,240,.2);this.noise(.5,900,2600,.12,'bandpass',dest);break;
   case'cwtick':this.tone(1240,.05,.26,'square',dest);this.tone(620,.05,.2,'square',dest,0,.05);break;
   case'cwyay':[523,659,784,1047,1319].forEach((f,i)=>{this.tone(f,.16,.22,'square',dest,0,i*.075);this.tone(f*2,.2,.1,'triangle',dest,0,i*.075+.02)});break;
   case'cwboo':[392,370,349,330].forEach((f,i)=>this.tone(f,i===3?.8:.24,.26,'sawtooth',dest,i===3?f*.7:f*.97,i*.25));this.noise(1.2,900,90,.3,'lowpass',dest);break;
   case'pxup':{const S=[0,2,4,7,9],n=Math.min(29,this.pxN||0),f=440*Math.pow(2,(S[n%5]+12*(n/5|0)*.5)/12);this.tone(f,.05,.24,'square',dest);this.tone(f*1.5,.07,.2,'square',dest,null,.035);break}
   case'pixel5':[880,660,520,390,290,220].forEach((f,i)=>this.tone(f,.07,.28,'square',dest,f*.8,i*.06));break;
   case'zapp':this.tone(1900+Math.random()*900,.06,.16,'square',dest,500);this.noise(.05,5000,2500,.22,'highpass',dest);break;
   case'burp':{const c=this.ctx,t=c.currentTime;for(const[f,g0]of[[82,.5],[123,.22]]){const o=c.createOscillator(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*1.25,t);o.frequency.linearRampToValueAtTime(f*.62,t+.95);l.frequency.value=27;lg.gain.value=f*.22;l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(g0,t+.05);g.gain.setValueAtTime(g0,t+.65);g.gain.linearRampToValueAtTime(0,t+1);const q=c.createBiquadFilter();q.type='lowpass';q.frequency.value=900;o.connect(q);q.connect(g);g.connect(dest);o.start(t);l.start(t);o.stop(t+1.05);l.stop(t+1.05)}break}
   case'eat':for(let i=0;i<4;i++)this.noise(.08,1500,400,.5,'bandpass',dest,i*.22);break;
   case'bite':this.noise(.15,3000,600,.7,'bandpass',dest);this.tone(150,.15,.6,'square',dest,70);break;
   case'jump':this.noise(.12,800,2000,.12,'bandpass',dest);break;
   case'slide':this.noise(.5,2500,500,.25,'bandpass',dest);break;
   case'step':this.noise(.06,600,200,.12,'lowpass',dest);break;
   case'kid1':this.tone(780,.09,.22,'square',dest,1100);this.tone(1100,.08,.18,'square',dest,900,.08);break;
   case'kid2':this.tone(520,.16,.2,'triangle',dest,700);this.tone(700,.14,.16,'sine',dest,420,.1);break;
   case'kid3':this.tone(210,.2,.35,'sawtooth',dest,330);this.tone(300,.12,.2,'square',dest,200,.12);break;
   case'kid4':this.tone(1300,.05,.15,'square',dest,1700);this.tone(1700,.05,.15,'square',dest,1300,.06);this.tone(1500,.05,.12,'square',dest,1900,.12);break;
   case'kid5':this.tone(660,.14,.2,'sine',dest,880);this.tone(880,.18,.18,'sine',dest,1100,.12);break;
   case'zgroan':this.tone(95,.7,.5,'sawtooth',dest,55);this.tone(140,.6,.25,'square',dest,70,.05);this.noise(.5,700,200,.2,'bandpass',dest);break;
   case'zfuse':[0,.18,.34,.46,.56,.65,.73,.8].forEach((d,i)=>this.tone(700+i*140,.08,.35,'square',dest,null,d));break;
   case'titan':this.tone(48,1.3,.8,'sawtooth',dest,28);this.noise(1.1,500,60,.7,'lowpass',dest);this.tone(90,.9,.4,'square',dest,40,.1);break;
   case'click':this.tone(700,.04,.3,'square',dest);break;
   case'ui':this.tone(500,.06,.3,'triangle',dest,800);break;
   case'popup':this.tone(660,.09,.32,'triangle',dest);this.tone(990,.16,.3,'triangle',dest,0,.1);this.tone(1320,.2,.2,'sine',dest,0,.2);break;
   case'quest':[523,659,784,1047].forEach((f,i)=>this.tone(f,.14,.3,'triangle',dest,0,i*.09));this.tone(1568,.35,.2,'sine',dest,0,.4);break;
   case'thunder':this.noise(1.8,400,60,.9,'lowpass',dest);this.tone(70,1.4,.35,'sine',dest,35);break;
   case'storm':this.tone(110,1.2,.5,'sawtooth',dest,90);this.tone(165,1.2,.4,'sawtooth',dest,140);break;
   case'drop':this.tone(440,.3,.5,'triangle',dest);this.tone(660,.3,.5,'triangle',dest,null,.25);this.tone(880,.4,.5,'triangle',dest,null,.5);break;
   case'win':[523,659,784,1047,1319].forEach((f,i)=>this.tone(f,.5,.5,'triangle',dest,null,i*.14));break;
   case'lose':[400,340,280].forEach((f,i)=>this.tone(f,.4,.5,'sawtooth',dest,f*.8,i*.2));break;
   case'bounce':this.tone(300,.1,.4,'sine',dest,500);break;
   case'slip':this.tone(900,.35,.5,'triangle',dest,200);break;
   case'grapple':this.tone(300,.2,.5,'sawtooth',dest,1200);break;
   case'pad':this.tone(200,.3,.6,'square',dest,1200);break;
   case'buff':this.tone(520,.12,.35,'triangle',dest,980);this.tone(980,.14,.3,'triangle',dest,null,.1);break;
   case'spicy':this.noise(.35,7000,2500,.25,'highpass',dest);this.tone(330,.25,.2,'sawtooth',dest,660);break;
   case'jet':this.noise(.5,1200,300,.3,'bandpass',dest);break;
   case'frost':this.tone(1800,.25,.25,'sine',dest,900);this.noise(.2,9000,4000,.12,'highpass',dest);break;
   case'shock':this.noise(.12,9000,2000,.5,'bandpass',dest);this.tone(1200,.18,.35,'sawtooth',dest,300);break;
   case'call':[880,660,880,660].forEach((f,i)=>this.tone(f,.16,.4,'square',dest,null,i*.18));break;
   case'cloak':this.noise(.6,4000,300,.35,'bandpass',dest);this.tone(700,.5,.25,'sine',dest,120);break;
   case'cold':[1400,1850,2300].forEach((f,i)=>this.tone(f,.35,.25,'sine',dest,f*1.02,i*.06));this.noise(.3,6000,3000,.15,'highpass',dest);break;
   case'strike':this.noise(.18,6000,800,.6,'bandpass',dest);this.tone(900,.15,.3,'sawtooth',dest,200);break;
   case'stab':this.noise(.1,5000,1500,.7,'highpass',dest);this.tone(1500,.12,.5,'square',dest,500);this.tone(110,.15,.6,'sine',dest,50);break;
   case'pan':case'whoosh':this.noise(.2,1800,500,.3,'bandpass',dest);break;
   case'clang':this.tone(780,.25,.5,'triangle',dest,740);this.tone(1240,.3,.35,'square',dest,1180);this.noise(.05,6000,2000,.3,'highpass',dest);break;
   case'catch':this.tone(500,.08,.4,'triangle',dest,800);this.noise(.05,3000,1000,.3,'bandpass',dest);break;
   case'throw':this.tone(250,.25,.45,'triangle',dest,650);this.tone(400,.2,.3,'sine',dest,900,.06);break;
   case'splat':this.noise(.18,1200,200,.7,'lowpass',dest);this.tone(160,.12,.4,'sine',dest,60);break;
   case'chop':for(let i=0;i<4;i++){this.noise(.05,3500,800,.4,'bandpass',dest,i*.12);this.tone(300,.04,.2,'square',dest,null,i*.12)}break;
   case'drum':this.tone(92,.32,1,'sine',dest,38);this.noise(.07,1800,300,.5,'lowpass',dest);break;
   case'heart':this.tone(58,.16,1,'sine',dest,36);this.tone(52,.2,.8,'sine',dest,32,.2);break;
   case'gulp':this.tone(320,.12,.6,'sine',dest,140);this.tone(180,.14,.5,'sine',dest,420,.13);break;
   case'horn':for(const[f,t]of[[87,0],[87,1.1]]){this.tone(f,1,.7,'sawtooth',dest,f*.97,t);this.tone(f*1.5,1,.4,'sawtooth',dest,f*1.45,t);this.tone(f*.5,1.05,.6,'triangle',dest,f*.49,t)}break;
   case'wave':this.noise(3.2,300,2600,.9,'lowpass',dest);this.noise(2.6,2400,200,.8,'lowpass',dest,1.6);this.tone(48,2.8,.6,'sine',dest,30);break;
   case'splash':this.noise(.35,3200,500,.7,'bandpass',dest);this.noise(.5,1200,250,.4,'lowpass',dest,.06);break;
   case'swell':this.noise(.5,400,5000,.5,'bandpass',dest);break;
   case'kraken':this.tone(62,2.6,1,'sawtooth',dest,34);this.tone(93,2.4,.6,'square',dest,40,.1);this.noise(2.4,700,80,.8,'lowpass',dest);break;
   case'cough':this.noise(.09,1900,500,1.1,'bandpass',dest);this.tone(420,.08,.35,'sawtooth',dest,230);this.noise(.13,1100,300,.8,'bandpass',dest,.07);break;
   case'glass':this.noise(.5,9000,2600,.7,'highpass',dest);for(let i=0;i<7;i++)this.tone(1700+Math.random()*3600,.22+Math.random()*.3,.13,'triangle',dest,0,i*.035+Math.random()*.03);break;
   case'boom':this.noise(1.6,900,40,1.5,'lowpass',dest);this.tone(58,1.5,1.2,'sine',dest,22);break;
   case'bell':this.tone(1320,.6,.4,'sine',dest);this.tone(1980,.5,.2,'sine',dest,null,.02);break;
   case'heal':this.tone(660,.15,.3,'sine',dest,880);this.tone(990,.2,.3,'sine',dest,1320,.1);break;
  }
 }

 // same falloff and muffling as play(), but returns the node to connect a buffer source into (or null when out of range)
 spatialNode(pos,gain,P,bus=this.sfxG){
  if(this.nv>90)return null;
  const L=this.listener;const dx=pos.x-L.x,dz=pos.z-L.z,d=Math.hypot(dx,dz,((pos.y===undefined?L.y:pos.y)-L.y)*.5);
  if(!(d<=P.max))return null;const q=d/P.ref;gain*=1/(1+q*q);if(gain<.02)return null;
  const cut=Math.max(650,P.lp/(1+d/P.lpD));const rx=Math.cos(L.yaw),rz=-Math.sin(L.yaw);
  const pan=Math.max(-1,Math.min(1,(dx*rx+dz*rz)/(d+1)));
  const c=this.ctx;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;f.Q.value=.6;
  const g=c.createGain();g.gain.value=gain;f.connect(g);
  if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(bus)}else g.connect(bus);
  return f;
 }
 startMusic(){if(this.musicOn||!this.ctx)return;this.musicOn=true;
  this.musicTracks=[NOCTURNE,GYM1];
  const el=this.musicEl=document.createElement("audio");el.preload="auto";
  this.musicSrc=this.ctx.createMediaElementSource(el);this.musicSrc.connect(this.musG);
  this.musicOrder=[];this.musicIdx=-1;
  el.addEventListener("ended",()=>{if(!this.songOn)this.nextTrack()});   // a fight that has its own song puts the playlist back itself
  this.nextTrack()}
 nextTrack(){if(this.musicIdx<0||this.musicIdx>=this.musicOrder.length-1){
   const prev=this.musicOrder[this.musicOrder.length-1];
   this.musicOrder=this.musicTracks.map((_,i)=>i).sort(()=>Math.random()-.5);
   if(this.musicOrder[0]===prev&&this.musicOrder.length>1)this.musicOrder.push(this.musicOrder.shift());
   this.musicIdx=0}else this.musicIdx++;
  const el=this.musicEl;el.src=this.musicTracks[this.musicOrder[this.musicIdx]];
  el.play().catch(()=>{})}
 note(pos,f){if(!this.ctx)return;const L=this.listener,d=pos?Math.hypot(pos.x-L.x,pos.z-L.z):0;if(d>45)return;const g=this.ctx.createGain();g.gain.value=.35/(1+d*d/160);g.connect(this.sfxG);this.tone(f,.24,.5,'sawtooth',g,f);this.tone(f*2,.2,.2,'square',g,f*2);this.tone(f*.5,.26,.35,'triangle',g,f*.5)}
 resumeMusic(){if(this.musicEl&&this.musicEl.paused)this.musicEl.play().catch(()=>{})}
}
Object.assign(Audio.prototype,emoteSound);
