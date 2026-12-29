// v95, Season 4 "High Tide": the water rises. It works beside the storm, not instead of it: each time a storm circle has finished closing, a horn sounds and a
// few seconds later the sea climbs one stage. Low places go under first. The host picks the level so that the circle always keeps plenty of dry land.
//  - W.FLOOD.y is the water level. Movement (swimming, wading, diving), the sea shader, the map and the cars all read it.
//  - breath: 14 seconds under water, then drowning damage. Everyone counts their own for the HUD, the host decides the damage.
//  - the host sends [level, target, phase, timer] in every snapshot, so guests see the same water.
import * as THREE from 'three';
import * as W from './world.js';
import {clamp,lerp} from './data.js';
import {makeWave} from './wavefx.js';
import {FLW} from './wetness.js';
import {debrisMethods} from './debris.js';

export const FLOOD_MODES=new Set(['br','chaos','melee']);
export const LEVELS=[4,6.6,8.6,10.4,12.4];     // v102, much higher: metres above the normal sea, one per storm circle (about 22, 41, 70, 83 and 88 % of the island)
const WARN=7,RISE=15,BREATH=14;
const OPEN_T=38,OPEN_Y=2.4;      // v105: the first water comes early, before the storm moves
const F=W.FLOOD;

const CSS=`#flUnder{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .18s;background:radial-gradient(ellipse at 50% 20%,rgba(70,190,220,.35),rgba(6,50,96,.82) 85%);}
#flUnder.on{opacity:1}
#flDrown{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 45%,transparent calc(52% - var(--k,0)*44%),rgba(2,20,48,.72) calc(80% - var(--k,0)*38%),rgba(0,4,16,.97) calc(112% - var(--k,0)*40%))}
#flDrown i{position:absolute;bottom:-40px;border-radius:50%;border:2px solid rgba(220,250,255,.75);background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.7),rgba(140,220,255,.12) 60%);animation:flb linear infinite;animation-play-state:paused}#flDrown.on i{animation-play-state:running}
@keyframes flb{from{transform:translate(0,0) scale(.6)}50%{transform:translate(18px,-55vh) scale(1)}to{transform:translate(-10px,-112vh) scale(1.25)}}
#flWarn{position:absolute;left:50%;top:55%;transform:translateX(-50%);display:none;white-space:nowrap;padding:5px 14px;border-radius:8px;background:rgba(6,34,70,.86);color:#d8f6ff;font:800 clamp(13px,1.8vw,17px) var(--disp,Arial)}#flWarn.bad{background:#b3202a;color:#fff;animation:flp .3s infinite alternate}
#flStam{position:absolute;left:50%;top:calc(62% + 26px);transform:translateX(-50%);width:140px;height:7px;border-radius:4px;background:rgba(4,20,44,.7);display:none;overflow:hidden}#flStam i{display:block;height:100%;background:#7fe4ff}#flStam.low i{background:#ff6a4a}
#flBreath{position:absolute;left:50%;top:62%;transform:translateX(-50%);display:none;gap:5px;pointer-events:none}
#flBreath i{width:17px;height:17px;border-radius:50%;border:2px solid #eafcff;background:radial-gradient(circle at 35% 30%,#fff,#7fdcff 60%,#3aa8e0);transition:transform .2s,opacity .2s}
#flBreath i.gone{transform:scale(1.7);opacity:0}#flBreath.low i{animation:flp .35s infinite alternate}@keyframes flp{to{transform:translateY(-4px)}}
#flTag{margin-top:6px;padding:4px 8px;text-align:center;border-radius:6px;background:rgba(8,46,92,.88);color:#d8f6ff;font:800 13px var(--disp,Arial);display:none}
#flTag.rise{background:#0d7fc0;color:#fff}`;

// v106: air comes back only after more than a second with your head up, and then a breath at a time. Popping out and straight back in gives you nothing
const catchAir=(e,a,dt)=>{e.upT=(e.upT||0)+dt;return e.upT<1.2?a:Math.min(BREATH,a+dt*3.6)};
export const floodMethods={
 ...debrisMethods,
 floodSetup(){
  F.y=0;this.flood={on:FLOOD_MODES.has(this.gm),stage:-1,st:'calm',t:0,from:0,to:0};this.breath=BREATH;this.swHint=0;this.floodMapK='';this.debrisReset();FLW.value.set(0,0);
  if(!this.flDom){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);const u=document.createElement('div');u.id='flUnder';document.body.appendChild(u);
   const b=document.createElement('div');b.id='flBreath';b.innerHTML='<i></i>'.repeat(7);this.hud.root.appendChild(b);const t=document.createElement('div');t.id='flTag';this.hud.root.querySelector('#stormbox').after(t);const w=document.createElement('div');w.id='flDrown';w.innerHTML=Array.from({length:14},(_,i)=>{const z=8+((i*37)%22);return`<i style="left:${(i*61)%98}%;width:${z}px;height:${z}px;animation-duration:${1.7+((i*29)%13)/7}s;animation-delay:-${(i*.37).toFixed(2)}s"></i>`}).join('');document.body.appendChild(w);const wr=document.createElement('div');wr.id='flWarn';this.hud.root.appendChild(wr);const sm=document.createElement('div');sm.id='flStam';sm.innerHTML='<i></i>';this.hud.root.appendChild(sm);this.flDom={u,b,t,w,wr,sm}}
  this.flDom.w.style.opacity=0;this.flDom.wr.style.display=this.flDom.sm.style.display='none';this.drK=0;
  this.flDom.u.classList.remove('on');this.flDom.b.style.display='none';this.flDom.t.style.display='none'},
 // how much of a circle would stay dry at a water level (0..1)
 dryShare(x,z,r,y){let n=0,d=0;for(let i=0;i<70;i++){const a=i*2.39996,q=Math.sqrt((i+.5)/70)*r;n++;if(W.H(x+Math.cos(a)*q,z+Math.sin(a)*q)>y+.5)d++}return d/n},
 // the storm asks for a target circle: the best of a few random spots, so the last circles sit on high ground
 floodPickZone(s,maxOff,r,phase){
  let best=null,bs=-1;const y=LEVELS[Math.min(phase,LEVELS.length-1)];
  for(let i=0;i<40&&!(this.flood.on&&i>=26&&best);i++){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*maxOff,x=s.cx+Math.cos(a)*d,z=s.cz+Math.sin(a)*d;if(!this.krZoneOk(x,z,r,phase))continue;if(!this.flood.on)return[x,z];const q=this.dryShare(x,z,Math.max(14,r),y);if(q>bs){bs=q;best=[x,z]}if(q>.72&&i>5)break}
  return best||[lerp(s.cx,16,.6),lerp(s.cz,32,.6)]},
 // host: a circle has just finished closing
 floodAfterCircle(){
  const f=this.flood,s=this.storm;if(!f.on||f.stage>=LEVELS.length-1||this.over)return;f.stage++;
  let y=LEVELS[f.stage];while(y>f.to+.4&&this.dryShare(s.cx,s.cz,Math.max(16,s.r),y)<.36)y-=.3;     // never drown the arena
  y=Math.max(f.to,y);if(y-f.to<.3)return;
  f.from=F.y;f.to=y;f.st='warn';f.t=WARN;this.emit({k:'fld',s:'warn',to:y})},
 floodHost(dt){
  const f=this.flood;if(!f||!f.on||this.over)return;
  if(!f.open&&f.st==='calm'&&this.t>OPEN_T&&this.state==='play'){f.open=true;if(f.stage<0&&F.y<.1){f.from=0;f.to=OPEN_Y;f.st='warn';f.t=WARN;this.emit({k:'fld',s:'warn',to:OPEN_Y})}}
  if(f.st==='warn'){f.t-=dt;if(f.t<=0){f.st='rise';f.t=RISE;this.emit({k:'fld',s:'rise',to:f.to});this.supplyT=Math.min(this.supplyT,2);f.help=5}}
  if(f.help>0){f.help-=dt;if(f.help<=0)this.floodBoats()}
  if(f.st==='rise'){f.t-=dt;if(f.t<=0){f.st='calm';f.t=0}}
  for(const e of this.list){if(!e.alive||e.drop||e.bot&&!e.swim&&e.pos.y>F.y){e.air=BREATH;continue}
   const head=e.pos.y+(e.crouch||e.sliding?1:1.55);
   if(head<F.y){e.upT=0;e.air=(e.air===undefined?BREATH:e.air)-dt;if(e.air<=0){e.air=1;this.damage(e,8,null,-46,false)}}else e.air=catchAir(e,e.air===undefined?BREATH:e.air,dt)}},
 onFlood(ev){
  const f=this.flood;if(!f)return;const au=this.audio,near=this.me&&this.me.alive&&this.me.pos.y<ev.to+1.2;
  if(ev.s==='warn'){f.st='warn';f.t=WARN;f.to=ev.to;f.from=F.y;au.play('horn');this.hud.announce(near?'The water is rising! Get to high ground':'The water is about to rise','#7fe4ff')}
  else{f.st='rise';f.t=RISE;f.from=F.y;f.to=ev.to;au.play('wave');au.play('boom',null,.8);this.view.shake=Math.min(1,this.view.shake+.6);this.floodSurge();this.hud.announce(near?'Here comes the sea! Get up high':'The sea is coming in','#7fe4ff')}},
 // the water around a swimmer: a scoop on each side with every stroke, a kicked-up tail, bubbles below, and a lot of white water in a panic
 swimFx(e,dt){const R=Math.random,P=e.rpos,sp=Math.hypot(e.vel.x,e.vel.z),fx=-Math.sin(e.yaw),fz=-Math.cos(e.yaw),rx=-fz,rz=fx,own=e===this.me&&this.fpv,p=e.panic||0,y=F.y+.05;
  if(e.under){if(R()<dt*(5+p*26)){const o=own?.5:.1;this.fx.emit(P.x+fx*o+(R()-.5)*.5,P.y+1.45,P.z+fz*o+(R()-.5)*.5,(R()-.5)*.7,1.4+R()*1.6,(R()-.5)*.7,'#dff8ff',1.1,-1.2,.06+R()*.13,0,.2,.85)}return}
  const k=e.swP||0;if((k>=1)&&!e.swS){e.swS=1;if(sp>1)for(const s of[-1,1])for(let i=0;i<4;i++)this.fx.emit(P.x+fx*.9+rx*s*.6,y,P.z+fz*.9+rz*s*.6,rx*s*(1.5+R()*2)-fx*1.5,1.2+R()*2,rz*s*(1.5+R()*2)-fz*1.5,'#f2fdff',.5,9,.08+R()*.1,-.05,0,.9);if(sp>1){this.fx.ring(new THREE.Vector3(P.x,y,P.z),1.5,'#e8fbff',.7);const d=P.distanceTo(this.camera.position);if(d<30)this.audio.play('splash',own?null:P,.16)}}else if(k<.5)e.swS=0;
  if(sp>1.5&&R()<dt*22)this.fx.puff(P.x-fx*1.1+(R()-.5)*.4,y,P.z-fz*1.1+(R()-.5)*.4,-fx+(R()-.5),.9+R(),-fz+(R()-.5),'#f4fdff',.55,.25,1.8,.6,2,1);
  if(p>.2&&R()<dt*44*p){const a=R()*6.283;this.fx.emit(P.x+Math.cos(a)*.6,y,P.z+Math.sin(a)*.6,Math.cos(a)*2.4,2.6+R()*2.6,Math.sin(a)*2.4,'#ffffff',.6,10,.1+R()*.12,-.05,0,.95)}},
 // a ring of surf rolls in from the open sea, runs up the beaches and breaks
 floodSurge(){if(!this.flW){this.flW=makeWave({ring:900,h:1,len:900*6.283,seg:240,curl:.8,deep:'#0b4a72',light:'#49c6d8',fog:'#a8cfe0',fogFar:1100,fade:true});this.flW.frustumCulled=false;this.scene.add(this.flW)}this.flWT=0;this.flW.visible=true},
 // which way the water pulls: inland while it rises, and out to sea for a while after
 floodPull(x,z){const f=this.flood;if(!f||!f.on)return null;const k=f.st==='rise'?1:f.ebb>0?-.45*Math.min(1,f.ebb/3):0;if(!k)return null;const e=6,a=Math.max(-2,W.H(x+e,z)-W.H(x-e,z)),b=W.H(x,z+e)-W.H(x,z-e),l=Math.hypot(a,b)||1,r=Math.hypot(x,z)||1,i=.45;return[(a/l*(1-i)-x/r*i)*k,(b/l*(1-i)-z/r*i)*k]},
 // everyone, every frame
 floodUpdate(dt){
  const f=this.flood;if(!f)return;const D=this.flDom,me=this.me,cam=this.camera.position;
  if(this.role==='client'&&f.t>0)f.t=Math.max(0,f.t-dt);
  if(f.st==='rise'){const k=clamp(1-f.t/RISE,0,1),q=k*k*(3-2*k);F.y=lerp(f.from,f.to,q);if(this.role==='client'&&f.t<=0)f.st='calm'}
  else if(f.on)F.y+=((f.st==='warn'?f.from:f.to)-F.y)*Math.min(1,dt*2);
  if(f.ebb>0)f.ebb-=dt;if(f.st!==f.pst){if(f.pst==='rise')f.ebb=9;f.pst=f.st}
  if(this.flW&&this.flW.visible){const T=this.flWT+=dt,u=this.flW.userData.u,k=clamp(T/9.5,0,1),r=900-470*k*(1.25-.25*k);u.uT.value+=dt;u.uRing.value=r;u.uLen.value=r*6.283;u.uH.value=17*Math.min(1,T/2.5)*(1-Math.pow(clamp((T-7)/3.5,0,1),2))+.05;u.uA.value=.96*(1-clamp((T-8.6)/2,0,1));this.flW.position.y=F.y-.6;if(T>10.8)this.flW.visible=false;else if(T>5&&T<9&&Math.random()<dt*2)this.view.shake=Math.max(this.view.shake,.22)}
  const wa=this.world&&this.world.water;if(wa){wa.position.y=F.y+Math.sin(this.t*.8)*.08*(f.st==='rise'?4:1);if(wa.material.uniforms.uLevel)wa.material.uniforms.uLevel.value=F.y;const rk=f.st==='rise'?1:f.ebb>0?Math.min(1,f.ebb/5)*.6:0;f.rk=(f.rk||0)+(rk-(f.rk||0))*Math.min(1,dt*1.5);if(wa.material.uniforms.uRise)wa.material.uniforms.uRise.value=f.rk;FLW.value.set(f.on&&F.y>.15?1:0,F.y)}
  if(f.on)this.debrisUpdate(dt)
  const under=f.on&&!this.over&&cam.y<F.y-.02;if(under!==this.flU){this.flU=under;D.u.classList.toggle('on',under);if(this.audio.ctx)this.audio.play('splash',null,.5)}
  if(!f.on)return;
  // splashes and the breath bubbles
  if(me&&me.alive&&!me.drop){
   const head=me.pos.y+(me.crouch||me.sliding?1:1.55);if(head<F.y){me.upL=0;this.breath-=dt}else{const q={upT:me.upL||0};this.breath=catchAir(q,this.breath,dt);me.upL=q.upT}
   const show=this.breath<BREATH-.4;D.b.style.display=show?'flex':'none';if(show){const n=Math.ceil(clamp(this.breath/BREATH,0,1)*7),c=D.b.children;for(let i=0;i<7;i++)c[i].classList.toggle('gone',i>=n);D.b.classList.toggle('low',n<=2)}}
  else D.b.style.display='none';
  // drowning: the dark closes in with the last five seconds of air, with a heartbeat, a blur and a swaying view
  {const on=me&&me.alive&&!me.drop&&!this.over,sub=on&&this.breath<BREATH-.4,want=sub?clamp((5-this.breath)/5.5,0,1):0;this.drK+=(want-this.drK)*Math.min(1,dt*(want>this.drK?3:6));if(this.drK<.004)this.drK=0;
   if(this.drK!==this.drP){this.drP=this.drK;D.w.style.opacity=clamp(this.drK*1.6,0,1).toFixed(3);D.w.style.setProperty('--k',this.drK.toFixed(3));D.w.style.visibility=this.drK?'visible':'hidden';D.w.classList.toggle('on',this.drK>0);D.w.style.backdropFilter=this.drK>.08&&this.app.settings.quality!=='Low'?`blur(${(this.drK*3.5).toFixed(1)}px) saturate(${(1-this.drK*.6).toFixed(2)})`:''}
   if(this.drK>.1){this.view.shake=Math.max(this.view.shake,this.drK*.12);this.drH=(this.drH||0)-dt;if(this.drH<=0){this.drH=1.05-.5*this.drK;this.audio.play('heart',null,.5+.6*this.drK)}}
   const tired=on&&me.swim?me.tire||0:0,left=26-tired,deep=on&&me.swim&&W.H(me.pos.x,me.pos.z)<F.y-6,msg=this.breath<=0&&sub&&!(me.upL>0)?'You are drowning!':tired>=26?'Exhausted! You are sinking':tired>15?'Getting tired! Find a boat or shallow water':on&&me.upL>0&&this.breath<BREATH-1&&this.breath>0?'Catch your breath':sub&&me.upL===0&&this.breath<7?'Look up or hold jump to come up':on&&me.swim&&(me.sinkT||0)>.7?'You are sinking! Keep swimming':on&&me.swim&&(this.swHint=(this.swHint||0)+dt)<6?'Look down to dive. Stop swimming and you sink':deep&&tired>1&&tired<5?'Deep water: you can only swim here for a while':'';
   if(D.wr.textContent!==msg){D.wr.textContent=msg;D.wr.style.display=msg?'block':'none';D.wr.classList.toggle('bad',tired>=26||this.breath<=0&&sub)}
   D.sm.style.display=tired>.6?'block':'none';if(tired>.6){D.sm.firstChild.style.width=clamp(left/26,0,1)*100+'%';D.sm.classList.toggle('low',left<9)}}
  for(const e of this.list){if(!e.alive||e.drop||e.car>=0){e.subT=0;e.panic=0;e.under=false;continue}{const hd=e.rpos.y+1.45;e.under=!!e.swim&&hd<F.y-.12;e.subT=e.under?(e.subT||0)+dt:0;const w=e===me?Math.max(clamp((5.5-this.breath)/3,0,1),(e.tire||0)>=26?1:0):clamp((e.subT-8)/3,0,1);e.panic=(e.panic||0)+(w-(e.panic||0))*Math.min(1,dt*3)}const was=e.flIn,wet=e.rpos.y<F.y-.25&&W.H(e.rpos.x,e.rpos.z)<F.y;e.flIn=wet;const dx=e.rpos.x-cam.x,dz=e.rpos.z-cam.z;if(dx*dx+dz*dz>3600)continue;
   if(wet&&was===false){this.fx.ring(new THREE.Vector3(e.rpos.x,F.y+.05,e.rpos.z),1.8,'#e8fbff',.6);this.fx.burst(e.rpos.x,F.y+.1,e.rpos.z,16,5,'#d8f6ff',.6,9);this.audio.play('splash',e.rpos,.8)}
   else if(wet&&e.swim)this.swimFx(e,dt);
   else if(wet){e.flT=(e.flT||0)-dt;if(e.flT<=0&&Math.hypot(e.vel.x,e.vel.z)>1.2){e.flT=.16;this.fx.emit(e.rpos.x+(Math.random()-.5)*.7,F.y+.05,e.rpos.z+(Math.random()-.5)*.7,(Math.random()-.5)*1.2,1.2+Math.random(),(Math.random()-.5)*1.2,'#eafcff',.5,5,.16,-.1,0,.8)}}}
  if(f.st==='rise'&&Math.random()<dt*14){const a=Math.random()*6.283,r=8+Math.random()*40,x=cam.x+Math.cos(a)*r,z=cam.z+Math.sin(a)*r,h=W.H(x,z);if(Math.abs(h-F.y)<1.6)for(let i=0;i<4;i++)this.fx.puff(x,F.y+.2,z,(Math.random()-.5)*2,1+Math.random()*1.5,(Math.random()-.5)*2,'#f2fcff',1,.7,1.8,.6,0,1)}
  // the line under the storm timer
  const tag=D.t,txt=f.st==='warn'?'Water rises in '+Math.ceil(f.t)+'s':f.st==='rise'?'Water rising':f.stage<0&&F.y<.1?'':'Water +'+F.y.toFixed(0)+' m';
  if(tag.textContent!==txt){tag.textContent=txt;tag.style.display=txt?'block':'none';tag.classList.toggle('rise',f.st!=='calm')}},
 // the map: land under water is blue (darker where it is deep) with a white shore, land that goes under next is striped
 nextFlood(){const f=this.flood;if(f.st!=='calm')return f.to;if(!f.open&&f.stage<0&&F.y<.1)return OPEN_Y;for(let i=f.stage+1;i<LEVELS.length;i++)if(LEVELS[i]>F.y+.3)return LEVELS[i];return-99},
 floodLegend(){const f=this.flood,n=this.nextFlood();return[F.y<.1?'No flooding yet':'Flooded, +'+F.y.toFixed(1)+' m',n<0?'The water has stopped rising':(f.st==='rise'?'Going under now':'Goes under next')+', +'+n.toFixed(1)+' m']},
 floodMap(){
  const f=this.flood;if(!f||!f.on)return null;
  const N=260,to=this.nextFlood(),key=F.y.toFixed(1)+'|'+to.toFixed(1)+'|'+f.st;if(key===this.floodMapK)return this.flCv;this.floodMapK=key;
  if(!this.flH){this.flH=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)this.flH[j*N+i]=W.H((i+.5)/N*W.HALF*2-W.HALF,(j+.5)/N*W.HALF*2-W.HALF)}
  const c=this.flCv||(this.flCv=document.createElement('canvas'));if(c.width!==N)c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),d=im.data,H=this.flH,y=F.y,soon=f.st!=='calm',P=(o,r,g,b,a)=>{d[o]=r;d[o+1]=g;d[o+2]=b;d[o+3]=a};
  for(let k=0;k<N*N;k++){const h=H[k];if(h<0)continue;const i=k%N,j=(k/N)|0;
   if(y>.1&&h<y){const e=i>0&&i<N-1&&j>0&&j<N-1&&(H[k-1]>=y||H[k+1]>=y||H[k-N]>=y||H[k+N]>=y),q=Math.min(1,(y-h)/7);if(e)P(k*4,238,250,255,255);else P(k*4,62-44*q,164-70*q,226-46*q,225)}
   else if(h<to&&(i+j)%6<(soon?3:2))P(k*4,120,226,255,soon?235:120)}
  x.putImageData(im,0,0);return c},
 floodSnap(){const f=this.flood;return f&&f.on?[Math.round(F.y*100)/100,Math.round(f.to*100)/100,f.st,Math.round(f.t*10)/10,f.stage,Math.round(f.from*100)/100]:0},
 floodApply(a){const f=this.flood;if(!f||!Array.isArray(a))return;f.on=true;f.to=a[1];f.stage=a[4];if(f.st!==a[2]||Math.abs(f.t-a[3])>1){f.st=a[2];f.t=a[3];f.from=a[5]}if(Math.abs(F.y-a[0])>1.2)F.y=a[0]}
};
