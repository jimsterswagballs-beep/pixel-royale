// v112: how a song sounds from where you stand. While an emote plays, its loudness, side, brightness and echo follow you and the dancer the whole time
// (before, all of it was decided once, when the song began, and a song that began out of earshot stayed silent even if you walked up to it).
const DIST={Near:[5.5,42],Normal:[10,85],Far:[16,150]},BUF_MAX=5;
export const emoteSound={
 // decoded once per song. Only the last few are kept, because a decoded song is large
 async song(url,long){let b=this.bufs.get(url);if(b){this.bufs.delete(url);this.bufs.set(url,b);return b}
  this.loadingSongs=this.loadingSongs||new Map();let q=this.loadingSongs.get(url);
  if(!q){q=(async()=>{try{const y=await(await fetch(url)).arrayBuffer(),d=await(long?this.longSong(y):this.ctx.decodeAudioData(y));this.bufs.set(url,d);while(this.bufs.size>BUF_MAX)this.bufs.delete(this.bufs.keys().next().value);return d}finally{this.loadingSongs.delete(url)}})();this.loadingSongs.set(url,q)}
  return q},
 preloadSong(url,long){if(this.ctx&&url)this.song(url,long).catch(()=>{})},
 // a song of minutes is unpacked at 32 kHz, and in mono on phones: a quarter of the memory
 async longSong(y){const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;let b;try{b=await new O(2,1,32000).decodeAudioData(y.slice(0))}catch(e){return this.ctx.decodeAudioData(y)}
  if(b.numberOfChannels<2||!matchMedia('(pointer:coarse)').matches)return b;const m=this.ctx.createBuffer(1,b.length,b.sampleRate),o=m.getChannelData(0),l=b.getChannelData(0),r=b.getChannelData(1);for(let i=0;i<o.length;i++)o[i]=(l[i]+r[i])*.5;return m},
 // who: the entity that dances. Returns something with begin(seconds into the song) and stop()
 async playEmote(url,who,gain=1,long=0){
  if(!this.ctx)return null;
  try{const buf=await this.song(url,long),c=this.ctx,h={who,gain,on:false,wall:0,wallT:0};
   const N=(t,f)=>{const x=c.createBiquadFilter();x.type=t;x.frequency.value=f;x.Q.value=.5;return x},g=v=>{const x=c.createGain();x.gain.value=v;return x};
   h.lp=N('lowpass',20000);h.hp=N('highpass',20);h.dry=g(0);h.wet=g(0);h.pan=c.createStereoPanner?c.createStereoPanner():null;h.src=c.createBufferSource();h.src.buffer=buf;
   h.src.connect(h.hp);h.hp.connect(h.lp);h.lp.connect(h.dry);h.lp.connect(h.wet);if(h.pan){h.dry.connect(h.pan);h.pan.connect(this.emoG)}else h.dry.connect(this.emoG);h.wet.connect(this.echo());
   h.begin=o=>{if(h.on||h.dead)return;h.on=true;this.emos.add(h);this.tickEmotes(true);if(o<buf.duration-.05)h.src.start(0,Math.max(0,o))};
   h.stop=()=>{if(h.dead)return;h.dead=true;this.emos.delete(h);const t=c.currentTime;h.dry.gain.cancelScheduledValues(t);h.dry.gain.setTargetAtTime(0,t,.05);h.wet.gain.cancelScheduledValues(t);h.wet.gain.setTargetAtTime(0,t,.05);try{if(h.on)h.src.stop(t+.35)}catch(e){}setTimeout(()=>{for(const q of[h.src,h.hp,h.lp,h.dry,h.wet,h.pan])if(q)try{q.disconnect()}catch(e){}},600);this.duckTo()};
   return h}catch(e){return null}},
 stopEmotes(){for(const h of[...this.emos])h.stop()},
 // one shared outdoor echo: the further away the song, the more of it you hear
 echo(){if(this.echoIn)return this.echoIn;const c=this.ctx,n=c.sampleRate*1.5|0,b=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=((Math.random()*2-1)-l)*(.5-.42*t);d[i]=l*Math.pow(1-t,3.2)}}const v=c.createConvolver();v.buffer=b;v.connect(this.emoG);return this.echoIn=v},
 // called whenever the ears move, which is every frame
 tickEmotes(now){
  if(!this.emos.size||!this.ctx)return;const c=this.ctx,t=c.currentTime;if(!now&&t-(this.emT||0)<.03)return;this.emT=t;const L=this._l,o=this.opt||{},[ref,max]=DIST[o.emoDist]||DIST.Normal,rx=Math.cos(L.yaw),rz=-Math.sin(L.yaw),A=[];
  for(const h of this.emos){const e=h.who,p=(e.local?e.pos:e.rpos)||e.pos||e;let dx=p.x-L.x,dz=p.z-L.z,d=Math.hypot(dx,dz,(p.y+1-L.y)*.7),mine=!!e.local;h.d=d;
   if(mine){h.v=1;h.p=0;h.cut=20000;h.w=.04;h.wall=0;A.push(h);continue}
   // walls and hills in between: quieter and duller. Looked up a few times a second
   if(t>h.wallT&&d<max){h.wallT=t+.14+Math.random()*.06;let open=true;if(this.los&&d>2)try{open=this.los(L.x,L.y,L.z,p.x,p.y+1.3,p.z)||this.los(L.x,L.y+1.2,L.z,p.x,p.y+2.6,p.z)}catch(e){}h.wantWall=open?0:1}
   h.wall+=((h.wantWall||0)-h.wall)*(now?1:.16);const q=d/ref,edge=Math.max(0,1-Math.pow(d/max,3)),back=d>1?Math.max(0,(dx*Math.sin(L.yaw)+dz*Math.cos(L.yaw))/d):0;
   h.v=d>=max?0:edge/(1+q*q*.9)*(1-.52*h.wall);h.p=Math.max(-.95,Math.min(.95,(dx*rx+dz*rz)/(d+2.5)));
   h.cut=Math.max(320,(19000/(1+Math.pow(d/(ref*1.7),1.5)))*(1-.35*back)*(1-.86*h.wall));h.w=h.v*Math.min(.75,.05+d/(ref*5)+.18*h.wall);
   h.v*=o.emoOthers==='Off'?0:o.emoOthers==='Quiet'?.35:1;if(o.emoOthers==='Off')h.w=0;else if(o.emoOthers==='Quiet')h.w*=.35;A.push(h)}
  // several songs at once: the nearest one leads and the others step back
  A.sort((a,b)=>b.v-a.v);const S=(p,v,k)=>now?p.setValueAtTime(v,t):p.setTargetAtTime(v,t,k);
  A.forEach((h,i)=>{const k=i===0?1:Math.max(.22,1-A[0].v*1.1)*(i===1?.8:.55);S(h.dry.gain,h.v*k*h.gain,.06);S(h.wet.gain,h.w*k*h.gain*.9,.1);S(h.lp.frequency,h.cut,.08);S(h.hp.frequency,h.who.local?20:Math.min(240,20+h.d*3),.1);if(h.pan)S(h.pan.pan,h.p,.05)});
  this.duckTo(A.length?A[0].v:0)},
 // the game's own music makes room for a song nearby
 duckTo(v=0){if(!this.duckG||!this.ctx)return;const w=(this.opt||{}).emoDuck===false?1:1-.9*Math.min(1,v*1.6);if(Math.abs(w-(this.duckV===undefined?1:this.duckV))<.01)return;this.duckV=w;this.duckG.gain.setTargetAtTime(w,this.ctx.currentTime,.35)}
};
