// v107: every sound of "Dead Air", made on the spot. Low drones that get closer together the more afraid you are, and voices for each monster.
const PX={ref:9,max:95,lp:11000,lpD:16},WIDE={ref:22,max:260,lp:7000,lpD:40},R=Math.random;
export function dreadSound(A){
 const c=A.ctx,ok=!!c&&!!A.sfxG;let N=null;const tick=new Map();
 const crush=()=>{const w=c.createWaveShaper(),n=512,a=new Float32Array(n);for(let i=0;i<n;i++){const x=i/n*2-1;a[i]=Math.tanh(x*5)*.8}w.curve=a;return w};
 const out=(g=1)=>{const q=c.createGain();q.gain.value=g;q.connect(A.sfxG);return q};
 const T=(f,d,g,ty,dest,f1,at=0)=>A.tone(f,d,g,ty,dest,f1||null,at),Z=(d,a,b,g,ty,dest,at=0)=>A.noise(d,a,b,g,ty,dest,at);
 // a voice: a buzz pushed through two throats that change shape
 function speak(dest,f0,len,g,at=0,wob=7){const t=c.currentTime+at,o=c.createOscillator(),l=c.createOscillator(),lg=c.createGain(),e=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f0,t);o.frequency.linearRampToValueAtTime(f0*(.75+R()*.5),t+len);l.frequency.value=wob;lg.gain.value=f0*.12;l.connect(lg);lg.connect(o.frequency);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.05);e.gain.setValueAtTime(g,t+len*.7);e.gain.linearRampToValueAtTime(0,t+len);
  for(const[a,q]of[[300+R()*500,8],[900+R()*1400,10]]){const b=c.createBiquadFilter();b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(a,t);b.frequency.linearRampToValueAtTime(a*(.6+R()*.9),t+len);o.connect(b);b.connect(e)}e.connect(dest);o.start(t);l.start(t);o.stop(t+len+.05);l.stop(t+len+.05)}
 function whisper(dest,g){let at=0;for(let i=0;i<5+R()*5;i++){const l=.05+R()*.16;Z(l,2400+R()*3200,1400+R()*1500,g*(.5+R()*.5),'bandpass',dest,at);at+=l+.02+R()*.07}}
 function start(){if(N||!ok)return;const o=out(0),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=300;lp.connect(o);const L=[],mk=(f,ty,g)=>{const x=c.createOscillator(),y=c.createGain();x.type=ty;x.frequency.value=f;y.gain.value=g;x.connect(y);y.connect(lp);x.start();L.push(x);return[x,y]};
  mk(36.7,'sine',.8);mk(38.9,'sine',.6);mk(55,'sawtooth',.10);mk(58.27,'sawtooth',.09);const hi=mk(622,'sine',0),hi2=mk(659,'sine',0);
  const n=c.createBufferSource();n.buffer=A.noiseBuf;n.loop=true;const nf=c.createBiquadFilter();nf.type='bandpass';nf.frequency.value=210;nf.Q.value=1.4;const ng=c.createGain();ng.gain.value=.5;n.connect(nf);nf.connect(ng);ng.connect(lp);n.start();L.push(n);const lf=c.createOscillator(),lg=c.createGain();lf.frequency.value=.07;lg.gain.value=120;lf.connect(lg);lg.connect(nf.frequency);lf.start();L.push(lf);
  const vx=c.createGain();vx.gain.value=0;vx.connect(o);for(const f of[110,116.5,155.6,164.8]){const x=c.createOscillator();x.type='sawtooth';x.frequency.value=f;const w=c.createOscillator(),wg=c.createGain();w.frequency.value=.05+R()*.07;wg.gain.value=f*.022;w.connect(wg);wg.connect(x.frequency);for(const[b,q]of[[420,7],[980,10]]){const k=c.createBiquadFilter();k.type='bandpass';k.frequency.value=b;k.Q.value=q;x.connect(k);k.connect(vx)}x.start();w.start();L.push(x,w)}const hp=c.createGain();hp.gain.value=0;hp.connect(o);hi[0].disconnect();hi2[0].disconnect();hi[0].connect(hp);hi2[0].connect(hp);N={o,lp,L,hp,vx}}
 // v122: the island has an echo. Everything out there also goes into a long, dark hall, more of it the further away it is
 let EC=null;function echo(){if(EC||!ok)return EC;try{const mob=matchMedia('(pointer:coarse)').matches,sec=mob?1.7:3.4,sr=c.sampleRate,b=c.createBuffer(mob?1:2,sr*sec|0,sr);for(let k=0;k<b.numberOfChannels;k++){const a=b.getChannelData(k);let y=0;for(let i=0;i<a.length;i++){const u=i/a.length,q=.05+.45*Math.pow(1-u,3);y+=((R()*2-1)-y)*q;a[i]=y*Math.pow(1-u,2.6)*(i<sr*.022?i/(sr*.022):1)*(1+.5*Math.sin(u*31))}}const v=c.createConvolver();v.buffer=b;const i=c.createGain(),o=c.createGain();i.connect(v);v.connect(o);o.gain.value=1.5;o.connect(A.sfxG);EC={i,o}}catch(e){EC=null}return EC}
 const wetTo=(d,k)=>{const q=echo();if(!q)return;const g=c.createGain();g.gain.value=k;d.connect(g);g.connect(q.i)};
 // a choir with nobody in it: four voices on notes that do not belong together, sliding
 function choir(dest,notes,len,g,at=0){const t=c.currentTime+at;for(const f of notes){const o=c.createOscillator(),e=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*(1+(R()-.5)*.01),t);o.frequency.linearRampToValueAtTime(f*(1+(R()-.45)*.07),t+len);l.frequency.value=4.4+R()*1.6;lg.gain.value=f*.012;l.connect(lg);lg.connect(o.frequency);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g/notes.length,t+len*.45);e.gain.linearRampToValueAtTime(0,t+len);for(const[b,q]of[[430,6],[1020,9],[2500,12]]){const k=c.createBiquadFilter();k.type='bandpass';k.frequency.value=b*(1+(R()-.5)*.08);k.Q.value=q;o.connect(k);k.connect(e)}e.connect(dest);o.start(t);l.start(t);o.stop(t+len+.1);l.stop(t+len+.1)}}
 const S={
  stop(){if(EC){const q=EC;EC=null;try{q.o.gain.setTargetAtTime(0,c.currentTime,.3);setTimeout(()=>{q.o.disconnect();q.i.disconnect()},1500)}catch(e){}}if(N){try{N.o.gain.setTargetAtTime(0,c.currentTime,.2);const q=N;setTimeout(()=>{for(const x of q.L)try{x.stop()}catch(e){}q.o.disconnect()},900)}catch(e){}N=null}},
  click(on){if(!ok)return;const o=out(.5);T(on?1500:900,.03,.5,'square',o);Z(.03,5000,2500,.5,'highpass',o)},
  at(n,p,g=1){if(!ok||!p)return;const wide=n==='genon'||n==='scream'||n==='charge',d=A.spatialNode(p,g,wide?WIDE:PX);if(!d)return;{const L=A.listener,q=Math.hypot(p.x-L.x,p.z-L.z);wetTo(d,Math.min(1.3,.10+q*.022))}S.play(n,d)},
  play(n,d){switch(n){
   case'steps':{let t=0;for(let i=0;i<4+R()*3;i++){Z(.09,500,130,.9,'lowpass',d,t);T(70,.08,.5,'sine',d,45,t);t+=.36+R()*.12}break}
   case'riser':{for(const q of[1,1.06,1.41,2.0,2.83])T(70*q,1.5,.16,'sawtooth',d,330*q);Z(1.5,300,6500,.5,'bandpass',d);break}
   case'sting':{const b=[311,329.6,466.2,493.9,698.5,739.9];for(const f of b){T(f*2,.10,.13,'sawtooth',d,f*2.05);T(f*2.05,1.5,.085,'sawtooth',d,f*1.93,.09)}T(48,1.1,1.1,'sine',d,30);Z(.10,7000,2400,.5,'highpass',d);break}
   case'bell':{const f=98+R()*9;for(const[q,g,l]of[[1,.5,5],[2.0,.4,4],[2.4,.35,3.4],[3.0,.2,2.6],[4.5,.14,1.7],[5.33,.1,1.2]])T(f*q,l,g,'sine',d,f*q*.997);Z(.05,1500,500,.4,'bandpass',d);break}
   case'groan':{const f=44+R()*26;for(const q of[1,1.51,2.27,3.4])T(f*q,2.6,.22/q,'sawtooth',d,f*q*(.62+R()*.3));Z(2.4,260,120,.5,'bandpass',d,.1);T(f*7,1.6,.05,'triangle',d,f*4.2,.5);break}
   case'choir':{const f=[110,116.5,123.5][R()*3|0];choir(d,[f,f*1.4142,f*1.587,f*2.06],5.5+R()*2,1.5);break}
   case'saw':{for(let i=0;i<5;i++){Z(.42,900,2100,.5,'bandpass',d,i*.55);Z(.30,1700,700,.42,'bandpass',d,i*.55+.28)}break}
   case'cry':{let t=0;for(let i=0;i<4;i++){speak(d,330+R()*60,.42,.55,t,5);t+=.52;Z(.18,1300,2600,.16,'bandpass',d,t-.08)}break}
   case'sky':T(23,5.2,1.5,'sine',d,41);T(34.5,5,.8,'sine',d,29);for(const q of[1,1.03,1.5])T(61*q,4.6,.18,'sawtooth',d,38*q);Z(4.8,120,420,.6,'lowpass',d);break;
   case'gulp':T(130,.35,.9,'sine',d,48);T(74,.5,.9,'sine',d,30,.22);Z(.4,520,160,1.1,'lowpass',d);for(let i=0;i<6;i++)Z(.04,1500+R()*1500,500,.7,'bandpass',d,.1+i*.05);break;
   case'rip':for(let i=0;i<16;i++)Z(.030,3000+R()*4500,1500,.9,'bandpass',d,i*.026+R()*.012);break;
   case'bones':for(let i=0;i<7;i++){Z(.022,4200,900,1.3,'bandpass',d,i*.075+R()*.04);T(210+R()*160,.035,.5,'triangle',d,90,i*.075)}break;
   case'whisper':whisper(d,.55);break;
   case'breath':Z(.9,500,1700,.45,'bandpass',d);Z(1.2,1500,320,.5,'bandpass',d,.95);break;
   case'knockwall':for(const t of[0,.24,.48,1.1])if(t<1||R()<.4){T(110,.12,1,'sine',d,60,t);Z(.06,1400,300,.8,'lowpass',d,t)}break;
   case'creak':{const f=90+R()*60;T(f,.9,.22,'sawtooth',d,f*1.9);T(f*2.02,.9,.10,'square',d,f*3.7,.02);Z(.4,700,300,.3,'bandpass',d,.1);break}
   case'rattle':for(let i=0;i<7;i++){Z(.03,5200,2600,.9,'highpass',d,i*.055);T(900+R()*500,.03,.3,'square',d,600,i*.055)}break;
   case'slam':T(80,.3,1.3,'sine',d,34);Z(.2,1200,160,1.3,'lowpass',d);break;
   case'scrape':Z(.5,900,420,.6,'bandpass',d);T(130,.45,.2,'sawtooth',d,88);break;
   case'gasp':Z(.5,700,2600,1.1,'bandpass',d);Z(.8,1800,400,.7,'bandpass',d,.5);break;
   case'wetstep':Z(.10,900,240,1.2,'lowpass',d);Z(.09,2600,900,.5,'bandpass',d,.05);T(95,.08,.6,'sine',d,50);break;
   case'drip':T(900+R()*700,.07,.4,'sine',d,2200);T(400,.05,.2,'sine',d,900,.07);break;
   case'thud':T(56,.22,1.1,'sine',d,30);Z(.16,380,90,1,'lowpass',d);break;
   case'hum':{const f=128+R()*8;for(const q of[1,1.5,2.01,3.02])T(f*q,1.35,.20/q,'triangle',d,f*q*.985);T(f*.5,1.35,.26,'sine',d,f*.49);break}
   case'beat':{const f=92+R()*4;T(f,.16,1.1,'sine',d,62);T(f*2.01,.20,.34,'triangle',d,f*1.9);Z(.05,420,150,.5,'lowpass',d);break}
   case'foot':Z(.07,620,180,.9,'lowpass',d);T(74,.07,.5,'sine',d,48);break;
   case'humhunt':{const f=230+R()*40;for(const q of[1,1.06,1.5,2.1])T(f*q,.34,.22/q,'sawtooth',d,f*q*1.22);Z(.3,900,2600,.3,'bandpass',d);break}
   case'charge':{for(const q of[1,1.07,1.5,2.02,3.1])T(130*q,1.5,.34/q,'sawtooth',d,520*q);Z(1.5,400,3800,.6,'bandpass',d);T(45,1.5,.8,'sine',d,80);break}
   case'burst':Z(.7,8000,900,.9,'highpass',d);for(let i=0;i<7;i++)T(300+R()*1800,.05,.3,'square',d,200+R()*900,i*.07);T(60,.6,.7,'sine',d,30);break;
   case'talk':{let t=0;for(let i=0;i<3+R()*3;i++){const l=.12+R()*.22;speak(d,85+R()*70,l,1.1,t,R()<.3?31:6);t+=l+.03}Z(t,3500,2500,.10,'highpass',d);break}
   case'snap':for(let i=0;i<9;i++)Z(.03,6000,1500,1.1,'highpass',d,i*.05+R()*.03);speak(d,140,.8,1.3,.2,27);T(70,.9,.7,'sawtooth',d,190,.2);break;
   case'call':speak(d,170,.24,.9);speak(d,210,.42,.9,.32);break;
   case'stun':Z(.6,3000,200,1,'bandpass',d);T(700,.6,.4,'sawtooth',d,90);break;
   case'genon':for(let i=0;i<5;i++){T(48,.16,.9,'sawtooth',d,64,i*.2);Z(.12,500,160,.8,'lowpass',d,i*.2)}T(62,1.6,.7,'sawtooth',d,96,1);break;
   case'engine':T(94,.24,.32,'sawtooth',d,92);Z(.2,420,200,.32,'lowpass',d);break;
   case'genoff':T(92,1.4,.6,'sawtooth',d,24);Z(1.2,500,60,.5,'lowpass',d);break;
   case'scream':S.shriek(d,.8);break;
   case'lull':{const N=[72,71,67,64,65,64,60];N.forEach((n,i)=>{const f=440*Math.pow(2,(n-69)/12)*(1+(R()-.5)*.012);T(f,.42,.26,'triangle',d,f*.985,i*.33);T(f*2.01,.2,.06,'sine',d,null,i*.33)});break}
   case'skitter':for(let i=0;i<14;i++)Z(.022,3200+R()*2600,1200,.8,'bandpass',d,i*.045+R()*.02);break;
   case'croak':for(let i=0;i<9;i++){T(62+i*2,.05,.6,'sawtooth',d,48,i*.052);Z(.03,700,260,.4,'lowpass',d,i*.052)}break;
   case'pipe':{const f=170+R()*120;for(const q of[1,2.76,5.4])T(f*q,1.1/q,.34/q,'sine',d,f*q*.995);Z(.05,2400,700,.4,'bandpass',d);break}
   case'settle':Z(.12,420,90,.9,'lowpass',d);T(64,.18,.5,'sine',d,40);break;
   case'gust':{const l=2.2+R()*2;Z(l,240,900+R()*500,.55,'bandpass',d);Z(l*.8,700,260,.35,'bandpass',d,l*.6);T(330+R()*90,l*.7,.03,'sine',d,250+R()*200,.3);break}
   case'branch':for(let i=0;i<4;i++)Z(.035,3800,800,1.1,'bandpass',d,i*.05+R()*.03);T(130,.08,.6,'triangle',d,60);break;
   case'leaves':for(let i=0;i<8;i++)Z(.08,5200,2600,.34,'bandpass',d,i*.12+R()*.06);break;
   case'far':S.play(R()<.5?'call':'hum',d);break;
   case'cricket':{const f=4100+R()*500;for(let i=0;i<4;i++)T(f,.028,.13,'sine',d,f*1.02,i*.05);break}
   case'phone':for(const o of[0,.55])for(let i=0;i<9;i++){T(1180,.03,.24,'square',d,null,o+i*.045);T(1420,.03,.2,'square',d,null,o+i*.045+.02)}break;
   case'box':{const N=[76,79,83,81,79,76,74,76,71];N.forEach((n,i)=>{const f=440*Math.pow(2,(n-69)/12)*(1-(i>5?.012*i:0));T(f,.9,.22,'sine',d,null,i*(.36+i*.02));T(f*3,.25,.05,'sine',d,null,i*(.36+i*.02))});break}
   case'knock':for(const t of[0,.3,.6])T(150,.09,.9,'triangle',d,80,t);break}},
  shriek(d,g){const w=crush(),o=c.createGain();o.gain.value=g;w.connect(o);o.connect(d);const t=c.currentTime;for(const[f,b]of[[620,1],[655,.8],[935,.7],[1390,.5],[88,1]]){const q=c.createOscillator(),e=c.createGain();q.type='sawtooth';q.frequency.setValueAtTime(f*.6,t);q.frequency.exponentialRampToValueAtTime(f*1.7,t+.09);q.frequency.setValueAtTime(f*1.6,t+.2);q.frequency.exponentialRampToValueAtTime(f*.55,t+1.05);e.gain.setValueAtTime(b*.35,t);e.gain.setValueAtTime(b*.35,t+.6);e.gain.exponentialRampToValueAtTime(.001,t+1.1);q.connect(e);e.connect(w);const l=c.createOscillator(),lg=c.createGain();l.frequency.value=37+R()*22;lg.gain.value=f*.13;l.connect(lg);lg.connect(q.frequency);l.start(t);l.stop(t+1.12);q.start(t);q.stop(t+1.12)}
   Z(1.0,6500,900,.8,'bandpass',w)},
  // it has you: a breath of nothing, then everything
  scream(ty,soft){if(!ok)return;const o=out(soft?.45:1);if(!soft)wetTo(o,.35);S.play(['bones','charge','burst','bones','rip','skitter','gulp','bones','rip','rip','slam'][ty]||'bones',o);S.shriek(o,.75);if(!soft)setTimeout(()=>{try{const q=out(1);S.shriek(q,.85);T(38,1.2,1.5,'sine',q,22);Z(.10,9000,3000,1.2,'highpass',q);T(3150,2.6,.045,'sine',q,3140,.9);wetTo(q,.4)}catch(e){}},400);T(42,1.3,1.4,'sine',o,24);Z(.12,9000,3000,1.2,'highpass',o);if(ty===2)S.play('burst',o);else if(ty===0)T(74,1.2,.8,'sawtooth',o,30)},
  // the signal: everything else goes quiet, three wrong notes, a carrier tone, and a voice that is not reading what is written
  air(){if(!ok)return;const o=out(.8);Z(.5,7000,1200,.8,'highpass',o);for(const[f,t]of[[466,.45],[440,.45],[311,1.05],[293.7,1.05],[220,1.65],[207.7,1.65]])T(f,.62,.30,'square',o,f*.985,t);T(1000,1.1,.10,'sine',o,995,2.4);let t=3.4;for(let i=0;i<11;i++){const l=.12+R()*.3;speak(o,72+R()*40,l,.8,t,i%4===3?29:5);t+=l+.05+(i%4===3?.3:0)}Z(5,4000,3000,.05,'highpass',o,2.3);T(36,6,.9,'sine',o,33)},
  voice(m,q,p,dt){if(!ok||q>90||m.gone>0)return;let k=tick.get(m.id);if(!k)tick.set(m.id,k={t:R(),s:0});k.t-=dt;k.s-=dt;
   if(m.ty===0){if(m.sp>0&&k.s<0){k.s=.42;S.at('thud',p,.9)}if(k.t<0){k.t=2.2+R()*4;S.at(R()<.5?'drip':'creak',p,.8)}}
   else if(m.ty===1){if(k.t<0){k.t=m.be?1:2.6+R()*1.6;if(m.st!==1&&!m.be)S.at('hum',p,.6)}if(m.sp>4&&k.s<0){k.s=.13;S.at('thud',p,.45)}}
   else if(m.ty===2){if(k.t<0){k.t=.8+R()*1.6;S.at('talk',p,.9)}if(m.sp>0&&k.s<0){k.s=.3;const d=A.spatialNode(p,.6,PX);if(d)T(1900+R()*900,.03,.4,'square',d,900)}}
   else if(m.ty===4){if(k.t<0){k.t=m.st===1?.9:5+R()*6;S.at(m.st===1?'gasp':'lull',p,m.st===1?1.2:.6)}if(m.st===1&&k.s<0){k.s=.17;S.at('settle',p,.8)}}
   else if(m.ty===5){if(k.t<0){k.t=m.st===1?.5:1.1+R()*1.2;S.at(m.st===1?'skitter':'drip',{x:p.x,y:p.y-2.6,z:p.z},m.st===1?1.1:.95)}if(m.sp>0&&k.s<0){k.s=.7;S.at('skitter',p,.35)}}
   else if(m.ty===6){if(m.st===1&&k.t<0){k.t=.5;S.at('croak',p,1.2)}}
   else if(m.ty===7){if(m.st===1&&k.t<0){k.t=.8;S.at('snap',p,.8)}}
   else if(m.ty===9){if(m.sp>0&&k.s<0){k.s=m.st===1?.2:.62;S.at('thud',p,m.st===1?.7:.4)}if(k.t<0){k.t=m.st===1?.8:5+R()*5;S.at(m.st===1?'gasp':m.pose===1?'whisper':'lull',p,.8)}}
   else if(m.ty===10){if(m.sp>0&&k.s<0){k.s=m.sp<3?.26:.13;S.at('foot',p,.5)}if(k.t<0){k.t=3+R()*3;S.at('leaves',p,.35)}}
   else if(m.ty===8){if(k.t<0){k.t=2.4+R();S.at('breath',p,.8)}}
   else if(k.t<0){k.t=m.st===1?.8:6+R()*7;S.at(m.st===1?'snap':'call',p,m.st===1?.8:.75)}},
  gt:0,hb:0,ev:12,
  update(dt,s){if(!ok)return;if(!N)start();if(!N)return;const t=c.currentTime,f=s.fear;if((S.gt-=dt)<0){S.gt=.12;N.o.gain.setTargetAtTime(s.over?0:s.bus?.05:(.13+.30*f)*s.k,t,.8);N.lp.frequency.setTargetAtTime(220+f*900,t,.6);N.vx.gain.setTargetAtTime(s.over?0:Math.max(0,f-.22)*.55+(s.ins||0)*.22,t,1.6);N.hp.gain.setTargetAtTime(f>.5&&!s.over?(f-.5)*.05:0,t,.5)}
   if(s.over)return;S.hb-=dt;if(f>.38&&S.hb<0){S.hb=1.25-f*.75;const o=out(.25+f*.5);T(54,.15,1,'sine',o,34);T(48,.18,.8,'sine',o,30,.19)}
   if((S.ev-=dt)<0&&!s.bus){S.ev=10+R()*18;const a=R()*6.28,l=35+R()*40,L=A.listener,p={x:L.x+Math.cos(a)*l,y:L.y,z:L.z+Math.sin(a)*l};S.at(['creak','knockwall','hum','call','whisper','bell','groan','groan','choir','saw','cry'][R()*11|0],p,2.4)}
   // being hunted has a beat: low drums that come faster the closer it is, and a bow over a string that keeps going up
   const h=s.hunt&&s.near<34&&!s.safe?1-s.near/34:0;S.hu=(S.hu||0)+(h-(S.hu||0))*Math.min(1,dt*(h>0?1.4:.5));if(S.hu>.12&&(S.dr=(S.dr||0)-dt)<0){S.dr=.56-.30*S.hu;S.dn=((S.dn||0)+1)%8;const o=out(.16+.42*S.hu),q=S.dn%4;T(q===3?78:62,.16,1,'sine',o,q===3?48:33);Z(.05,420,120,.5,'lowpass',o);if(S.hu>.35&&S.dn%2===0){const f=196*Math.pow(2,S.dn/12)*(1+S.hu*.5);T(f,S.dr*1.9,.10*S.hu,'sawtooth',o,f*1.05);T(f*1.059,S.dr*1.9,.09*S.hu,'sawtooth',o,f*1.12)}if(S.hu>.6&&q===1)Z(.12,5200,3000,.22,'highpass',o)}}};
 return S}
