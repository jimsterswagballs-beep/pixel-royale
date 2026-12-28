// v95, Season 4 "High Tide": the water rises. It works beside the storm, not instead of it: each time a storm circle has finished closing, a horn sounds and a
// few seconds later the sea climbs one stage. Low places go under first. The host picks the level so that the circle always keeps plenty of dry land.
//  - W.FLOOD.y is the water level. Movement (swimming, wading, diving), the sea shader, the map and the cars all read it.
//  - breath: 14 seconds under water, then drowning damage. Everyone counts their own for the HUD, the host decides the damage.
//  - the host sends [level, target, phase, timer] in every snapshot, so guests see the same water.
import * as THREE from 'three';
import * as W from './world.js';
import {clamp,lerp} from './data.js';

export const FLOOD_MODES=new Set(['br']);
export const LEVELS=[2.2,5,6.2,7.3,8.7];     // metres above the normal sea, one per storm circle: about 11, 20, 30, 45 and 65 % of the island
const WARN=7,RISE=13,BREATH=14;
const F=W.FLOOD;

const CSS=`#flUnder{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .18s;background:radial-gradient(ellipse at 50% 20%,rgba(70,190,220,.35),rgba(6,50,96,.82) 85%);backdrop-filter:blur(2px)}
#flUnder.on{opacity:1}
#flBreath{position:absolute;left:50%;top:62%;transform:translateX(-50%);display:none;gap:5px;pointer-events:none}
#flBreath i{width:17px;height:17px;border-radius:50%;border:2px solid #eafcff;background:radial-gradient(circle at 35% 30%,#fff,#7fdcff 60%,#3aa8e0);transition:transform .2s,opacity .2s}
#flBreath i.gone{transform:scale(1.7);opacity:0}#flBreath.low i{animation:flp .35s infinite alternate}@keyframes flp{to{transform:translateY(-4px)}}
#flTag{margin-top:6px;padding:4px 8px;text-align:center;border-radius:6px;background:rgba(8,46,92,.88);color:#d8f6ff;font:800 13px var(--disp,Arial);display:none}
#flTag.rise{background:#0d7fc0;color:#fff}`;

export const floodMethods={
 floodSetup(){
  F.y=0;this.flood={on:FLOOD_MODES.has(this.gm),stage:-1,st:'calm',t:0,from:0,to:0};this.breath=BREATH;this.floodMapK='';
  if(!this.flDom){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);const u=document.createElement('div');u.id='flUnder';document.body.appendChild(u);
   const b=document.createElement('div');b.id='flBreath';b.innerHTML='<i></i>'.repeat(7);this.hud.root.appendChild(b);const t=document.createElement('div');t.id='flTag';this.hud.root.querySelector('#stormbox').after(t);this.flDom={u,b,t}}
  this.flDom.u.classList.remove('on');this.flDom.b.style.display='none';this.flDom.t.style.display='none'},
 // how much of a circle would stay dry at a water level (0..1)
 dryShare(x,z,r,y){let n=0,d=0;for(let i=0;i<70;i++){const a=i*2.39996,q=Math.sqrt((i+.5)/70)*r;n++;if(W.H(x+Math.cos(a)*q,z+Math.sin(a)*q)>y+.5)d++}return d/n},
 // the storm asks for a target circle: the best of a few random spots, so the last circles sit on high ground
 floodPickZone(s,maxOff,r,phase){
  let best=null,bs=-1;const y=LEVELS[Math.min(phase,LEVELS.length-1)];
  for(let i=0;i<(this.flood.on?26:1);i++){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*maxOff,x=s.cx+Math.cos(a)*d,z=s.cz+Math.sin(a)*d;if(!this.flood.on)return[x,z];const q=this.dryShare(x,z,Math.max(14,r),y);if(q>bs){bs=q;best=[x,z]}if(q>.72&&i>5)break}
  return best},
 // host: a circle has just finished closing
 floodAfterCircle(){
  const f=this.flood,s=this.storm;if(!f.on||f.stage>=LEVELS.length-1||this.over)return;f.stage++;
  let y=LEVELS[f.stage];while(y>f.to+.4&&this.dryShare(s.cx,s.cz,Math.max(16,s.r),y)<.5)y-=.3;     // never drown the arena
  y=Math.max(f.to,y);if(y-f.to<.3)return;
  f.from=F.y;f.to=y;f.st='warn';f.t=WARN;this.emit({k:'fld',s:'warn',to:y})},
 floodHost(dt){
  const f=this.flood;if(!f||!f.on||this.over)return;
  if(f.st==='warn'){f.t-=dt;if(f.t<=0){f.st='rise';f.t=RISE;this.emit({k:'fld',s:'rise',to:f.to});this.supplyT=Math.min(this.supplyT,2)}}
  else if(f.st==='rise'){f.t-=dt;if(f.t<=0){f.st='calm';f.t=0}}
  for(const e of this.list){if(!e.alive||e.drop||e.bot&&!e.swim&&e.pos.y>F.y){e.air=BREATH;continue}
   const head=e.pos.y+(e.crouch||e.sliding?1:1.55);
   if(head<F.y){e.air=(e.air===undefined?BREATH:e.air)-dt;if(e.air<=0){e.air=1;this.damage(e,8,null,-46,false)}}else e.air=Math.min(BREATH,(e.air===undefined?BREATH:e.air)+dt*5)}},
 onFlood(ev){
  const f=this.flood;if(!f)return;const au=this.audio,near=this.me&&this.me.alive&&this.me.pos.y<ev.to+1.2;
  if(ev.s==='warn'){f.st='warn';f.t=WARN;f.to=ev.to;f.from=F.y;au.play('horn');this.hud.announce(near?'The water is rising! Get to high ground':'The water is about to rise','#7fe4ff')}
  else{f.st='rise';f.t=RISE;f.from=F.y;f.to=ev.to;au.play('wave');this.view.shake=Math.min(1,this.view.shake+.35)}},
 // everyone, every frame
 floodUpdate(dt){
  const f=this.flood;if(!f)return;const D=this.flDom,me=this.me,cam=this.camera.position;
  if(this.role==='client'&&f.t>0)f.t=Math.max(0,f.t-dt);
  if(f.st==='rise'){const k=clamp(1-f.t/RISE,0,1),q=k*k*(3-2*k);F.y=lerp(f.from,f.to,q);if(this.role==='client'&&f.t<=0)f.st='calm'}
  else if(f.on)F.y+=((f.st==='warn'?f.from:f.to)-F.y)*Math.min(1,dt*2);
  const wa=this.world&&this.world.water;if(wa){wa.position.y=F.y+Math.sin(this.t*.8)*.08*(f.st==='rise'?2.5:1);if(wa.material.uniforms.uLevel)wa.material.uniforms.uLevel.value=F.y}
  const under=f.on&&!this.over&&cam.y<F.y-.02;if(under!==this.flU){this.flU=under;D.u.classList.toggle('on',under);if(this.audio.ctx)this.audio.play('splash',null,.5)}
  if(!f.on)return;
  // splashes and the breath bubbles
  if(me&&me.alive&&!me.drop){
   const head=me.pos.y+(me.crouch||me.sliding?1:1.55);this.breath=head<F.y?this.breath-dt:Math.min(BREATH,this.breath+dt*5);
   const show=this.breath<BREATH-.4;D.b.style.display=show?'flex':'none';if(show){const n=Math.ceil(clamp(this.breath/BREATH,0,1)*7),c=D.b.children;for(let i=0;i<7;i++)c[i].classList.toggle('gone',i>=n);D.b.classList.toggle('low',n<=2)}}
  else D.b.style.display='none';
  for(const e of this.list){if(!e.alive||e.drop||e.car>=0)continue;const was=e.flIn,wet=e.rpos.y<F.y-.25&&W.H(e.rpos.x,e.rpos.z)<F.y;e.flIn=wet;const dx=e.rpos.x-cam.x,dz=e.rpos.z-cam.z;if(dx*dx+dz*dz>3600)continue;
   if(wet&&was===false){this.fx.ring(new THREE.Vector3(e.rpos.x,F.y+.05,e.rpos.z),1.8,'#e8fbff',.6);this.fx.burst(e.rpos.x,F.y+.1,e.rpos.z,16,5,'#d8f6ff',.6,9);this.audio.play('splash',e.rpos,.8)}
   else if(wet){e.flT=(e.flT||0)-dt;if(e.flT<=0&&Math.hypot(e.vel.x,e.vel.z)>1.2){e.flT=.16;this.fx.emit(e.rpos.x+(Math.random()-.5)*.7,F.y+.05,e.rpos.z+(Math.random()-.5)*.7,(Math.random()-.5)*1.2,1.2+Math.random(),(Math.random()-.5)*1.2,'#eafcff',.5,5,.16,-.1,0,.8)}}}
  if(f.st==='rise'&&Math.random()<dt*14){const a=Math.random()*6.283,r=8+Math.random()*40,x=cam.x+Math.cos(a)*r,z=cam.z+Math.sin(a)*r,h=W.H(x,z);if(Math.abs(h-F.y)<1.6)for(let i=0;i<4;i++)this.fx.puff(x,F.y+.2,z,(Math.random()-.5)*2,1+Math.random()*1.5,(Math.random()-.5)*2,'#f2fcff',1,.7,1.8,.6,0,1)}
  // the line under the storm timer
  const tag=D.t,txt=f.st==='warn'?'Water rises in '+Math.ceil(f.t)+'s':f.st==='rise'?'Water rising':f.stage<0&&F.y<.1?'':'Water +'+F.y.toFixed(0)+' m';
  if(tag.textContent!==txt){tag.textContent=txt;tag.style.display=txt?'block':'none';tag.classList.toggle('rise',f.st!=='calm')}},
 // the map: land under water is blue, land about to go under is striped
 floodMap(){
  const f=this.flood;if(!f||!f.on||(F.y<.1&&f.st==='calm'))return null;
  const N=150,key=F.y.toFixed(1)+'|'+(f.st==='calm'?0:f.to.toFixed(1));if(key===this.floodMapK)return this.flCv;this.floodMapK=key;
  if(!this.flH){this.flH=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)this.flH[j*N+i]=W.H((i+.5)/N*W.HALF*2-W.HALF,(j+.5)/N*W.HALF*2-W.HALF)}
  const c=this.flCv||(this.flCv=document.createElement('canvas'));c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),d=im.data,to=f.st==='calm'?-99:f.to;
  for(let k=0;k<N*N;k++){const h=this.flH[k];if(h<0)continue;const i=k%N,j=(k/N)|0;if(h<F.y){d[k*4]=30;d[k*4+1]=132;d[k*4+2]=206;d[k*4+3]=205}else if(h<to&&(i+j)%4<2){d[k*4]=110;d[k*4+1]=220;d[k*4+2]=255;d[k*4+3]=190}}
  x.putImageData(im,0,0);return c},
 floodSnap(){const f=this.flood;return f&&f.on?[Math.round(F.y*100)/100,Math.round(f.to*100)/100,f.st,Math.round(f.t*10)/10,f.stage,Math.round(f.from*100)/100]:0},
 floodApply(a){const f=this.flood;if(!f||!Array.isArray(a))return;f.on=true;f.to=a[1];f.stage=a[4];if(f.st!==a[2]||Math.abs(f.t-a[3])>1){f.st=a[2];f.t=a[3];f.from=a[5]}if(Math.abs(F.y-a[0])>1.2)F.y=a[0]}
};
