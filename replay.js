// v99: the death replay, shot like a film. The last seconds are kept (where everyone was, which way they looked, who fired), and when you go down they play
// back in three shots: over the killer's shoulder, bullet time around the hit, and a look at who did it, with their name, weapon, distance and health.
// The live match keeps running underneath, so multiplayer is not touched: before the players are drawn their recorded state is put on, and taken off again after.
import * as THREE from 'three';
import * as W from './world.js';
import {WEAPONS,clamp,lerp} from './data.js';
import {charTex,artKey} from './shared.js';

const KEEP=5.6,LEN=7.8,LEN_FIN=3.4,BACK=3.2,BACK_FIN=2.3,STEP=1/45;
const V=(x,y,z)=>new THREE.Vector3(x,y,z),ss=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const CSS=`body.replaying #hud>*:not(#toasts):not(#killfeed),body.replaying #wxTag,body.replaying #riftTag,body.replaying #touch{opacity:0!important}
#rep{position:fixed;inset:0;z-index:15;pointer-events:none;opacity:0;transition:opacity .25s;color:#fff;font-family:var(--disp,Arial),sans-serif}
#rep.on{opacity:1}#rep .bar{position:absolute;left:0;right:0;height:10vh;background:#04070f;transform:scaleY(0);transition:transform .45s cubic-bezier(.2,.9,.3,1)}#rep .bar.t{top:0;transform-origin:top}#rep .bar.b{bottom:0;transform-origin:bottom}#rep.on .bar{transform:none}
#rep .vg{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(3,8,24,.62) 112%)}
#rep .fl{position:absolute;inset:0;background:#fff;opacity:0}
#rep .lb{position:absolute;top:0;left:max(22px,env(safe-area-inset-left));height:10vh;display:flex;align-items:center;gap:10px;font:800 clamp(12px,1.9vh,18px) var(--disp,Arial);letter-spacing:.14em}
#rep .lb i{width:.8em;height:.8em;border-radius:50%;background:#ff3a4a;animation:repd 1s infinite steps(2)}@keyframes repd{50%{opacity:.15}}
#rep .sp{position:absolute;top:0;right:max(22px,env(safe-area-inset-right));height:10vh;display:flex;align-items:center;font:700 clamp(12px,1.8vh,17px) var(--disp,Arial);color:#9fd8ff}
#rep .cd{position:absolute;left:max(4vw,env(safe-area-inset-left));bottom:13vh;display:flex;align-items:stretch;transform:translateX(-120%);transition:transform .5s cubic-bezier(.2,1.2,.3,1);filter:drop-shadow(0 6px 18px rgba(0,0,0,.5))}
#rep .cd.on{transform:none}#rep .cd .pic{width:clamp(74px,13vh,120px);background:linear-gradient(160deg,#ff5a4a,#a01a3a);border-radius:10px 0 0 10px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}#rep .cd canvas{width:88%;image-rendering:pixelated}
#rep .cd .tx{background:rgba(8,14,32,.93);padding:clamp(8px,1.5vh,16px) clamp(14px,2vw,28px);border-radius:0 10px 10px 0;min-width:190px}
#rep .cd small{display:block;font:700 clamp(11px,1.6vh,15px) var(--disp,Arial);color:#ffb0a8}#rep .cd b{display:block;font:900 clamp(22px,4.6vh,44px)/1.1 var(--disp,Arial);margin:2px 0 6px;white-space:nowrap;max-width:60vw;overflow:hidden;text-overflow:ellipsis}
#rep .cd span{display:inline-block;margin-right:8px;padding:3px 10px;border-radius:7px;background:rgba(255,255,255,.12);font:700 clamp(12px,1.8vh,16px) var(--disp,Arial)}
#rep .sk{position:absolute;bottom:0;right:max(22px,env(safe-area-inset-right));height:10vh;display:flex;align-items:center;font:700 clamp(12px,1.7vh,16px) var(--disp,Arial);color:#aeb9d0}`;

export const replayMethods={
 // ---- recording
 recordReplay(){
  const B=this.recBuf;if(!B)return;const l=B[B.length-1];if(l&&this.t-l.t<STEP&&!(this.me&&!this.me.alive&&!l.dead))return;
  B.push({t:this.t,dead:this.me&&!this.me.alive,p:this.list.map(e=>[e,e.pos.x,e.pos.y,e.pos.z,e.yaw||0,e.pitch||0,e.wi,e.crouch?1:0])});
  if(!this.replay){const cut=this.t-KEEP;while(B.length&&B[0].t<cut)B.shift()}
  const S=this.recShots;if(S&&!this.replay)while(S.length&&S[0].t<this.t-KEEP)S.shift()},
 recordShot(ev){if(!ev.e||this.replay)return;(this.recShots||(this.recShots=[])).push({t:this.t,o:ev.o,e:ev.e.slice(0,6),i:ev.i,w:ev.w});if(this.recShots.length>160)this.recShots.shift()},
 startReplay(killer,me,how){
  if(!this.recBuf||this.recBuf.length<4)return;const k=killer&&killer!==me?killer:null;
  this.replay={w0:performance.now(),tEnd:this.t,tD:this.t,killer:k,victim:me,cam0:this.camera.position.clone(),how:how||'',wid:this.deadEv?this.deadEv.w:-1};
  if(this.hud.pendingElim)this.hud.pendingElim.at=performance.now()+LEN*1000-1500;   // the elimination card waits for the replay
  this.replayBars(true);try{this.riStart(this.replay)}catch(e){console.error(e)}},
 endReplay(){
  const R=this.replay;if(!R)return;this.replay=null;this.replayBars(false);if(R.bul)this.scene.remove(R.bul);if(R.drL){for(const m of R.drL){this.scene.remove(m);m.geometry.dispose()}R.drL[0].material.dispose();if(this.flDom){this.flDom.w.style.opacity=0;this.flDom.w.style.visibility='hidden';this.flDom.w.classList.remove('on')}this.drK=0}this.camera.fov=this.settings.fov;
  const pe=this.hud&&this.hud.pendingElim;if(pe&&!this.zWait&&this.me&&!this.me.alive)pe.at=Math.min(pe.at,performance.now()-1500)},   // skipping shows the card at once
 replayBars(on){
  if(!this.repEl){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);const d=this.repEl=document.createElement('div');d.id='rep';
   d.innerHTML='<div class="vg"></div><div class="bar t"></div><div class="bar b"></div><div class="fl"></div><div class="lb"><i></i><span class="lt">REPLAY</span></div><div class="sp"></div><div class="cd"><div class="pic"><canvas width="96" height="96"></canvas></div><div class="tx"><small></small><b></b><div class="ch"></div></div></div><div class="sk"></div>';document.body.appendChild(d);this.barsEl=[d.querySelector('.lt'),d.querySelector('.sk')]}
  const d=this.repEl;d.classList.toggle('on',on);d.classList.toggle('fin',!!(this.replay&&this.replay.fin));document.body.classList.toggle('replaying',on);d.querySelector('.cd').classList.remove('on');if(on){d.querySelector('.fl').style.opacity=0;this.barsEl[1].textContent=this.replay&&this.replay.fin?'':this.app.mobile?'Tap jump to skip':'Press SPACE to skip'}},
 repCard(R){
  const d=this.repEl,k=R.killer,c=d.querySelector('.cd'),x=d.querySelector('canvas').getContext('2d');x.clearRect(0,0,96,96);x.imageSmoothingEnabled=false;
  const who=R.hl?R.victim:k||R.victim,t=charTex(artKey(who.char,who.cos),'front'),im=t&&t.image;if(im&&im.width){const s=Math.min(96/im.width,96/im.height);x.drawImage(im,(96-im.width*s)/2,96-im.height*s,im.width*s,im.height*s)}
  c.querySelector('small').textContent=R.hl?'Your best moment':R.fin?'Final elimination':k?'You were eliminated by':'Eliminated by';c.querySelector('b').textContent=R.hl?R.victim.name:k?k.name:R.how||'the island';
  const q=[];if(R.hl){if(R.how)q.push(R.how);if(R.hl!==R.how&&R.hl!==' ')q.push(R.hl)}else if(k&&R.fin){if(R.how)q.push(R.how);if(R.dist>1.5)q.push(Math.round(R.dist)+' m away')}else if(k)q.push(...this.riChips(R));else q.push(R.how==='Drowning'?'Watch your air bubbles':'Better luck next time');
  const h=c.querySelector('.ch');h.textContent='';for(const s of q){const e=document.createElement('span'),o=Array.isArray(s)?s:[s];e.textContent=o[0];if(o[1]){e.style.background=o[1];e.style.color='#10131f'}h.appendChild(e)}c.classList.add('on')},
 repFlash(v){const f=this.repEl&&this.repEl.querySelector('.fl');if(!f)return;f.style.transition='none';f.style.opacity=v;void f.offsetWidth;f.style.transition='opacity .4s';f.style.opacity=0},
 // ---- playback: the state everyone had at time tau
 applyReplayFrame(tau){
  const F=this.recBuf,R=this.replay;if(!F.length)return;let i=0,j=F.length-1;while(i<j){const m=(i+j+1)>>1;if(F[m].t<=tau)i=m;else j=m-1}
  const a=F[i],b=F[i+1]||a,u=b.t>a.t?clamp((tau-a.t)/(b.t-a.t),0,1):0,M=R.st||(R.st=new Map());M.clear();
  for(let n=0;n<a.p.length;n++){const p=a.p[n],e=p[0],q=b.p[n]&&b.p[n][0]===e?b.p[n]:p;let dy=q[4]-p[4];dy=Math.atan2(Math.sin(dy),Math.cos(dy));const far=Math.abs(q[1]-p[1])+Math.abs(q[3]-p[3])>12;
   const s={x:far?p[1]:lerp(p[1],q[1],u),y:far?p[2]:lerp(p[2],q[2],u),z:far?p[3]:lerp(p[3],q[3],u),yaw:p[4]+dy*u,pitch:lerp(p[5],q[5],u),wi:p[6],cr:p[7]};M.set(e,s);e.rpos.set(s.x,s.y,s.z)}},
 // put the recorded look on (true) before drawing the players, and take it off again (false) after
 replaySwap(on,dt){
  const R=this.replay;if(!R||!R.st)return;
  for(const[e,s]of R.st){
   if(on){s.k=[e.yaw,e.pitch,e.wi,e.crouch,e.alive,e.deadT,e.hitT];e.yaw=s.yaw;e.pitch=s.pitch;e.wi=s.wi;e.crouch=!!s.cr;
    if(e===R.victim&&R.dr){e.alive=true;e.crouch=false}
    else if(e===R.victim){const a=R.tau-R.tD;e.alive=a<0;if(a>=0){e.deadT=Math.max(0,a-dt);if(!R.dk0){R.dk0=1;if(e.dk)e.dk.ev=0}}if(Math.abs(a)<.05)e.hitT=.1}
    else if(!e.alive&&(e.deadAt===undefined||e.deadAt>R.tau)){e.alive=true}}
   else if(s.k){[e.yaw,e.pitch,e.wi,e.crouch,e.alive,e.deadT]=s.k}}},
 // keep the lens out of walls and off the ground: pull it back towards the subject
 repSafe(from,to){
  const d=to.clone().sub(from),l=d.length()||1;d.multiplyScalar(1/l);const h=W.rayWorld(from.x,from.y,from.z,d.x,d.y,d.z,l+.4);
  const p=h&&h.t<l+.3?from.clone().addScaledVector(d,Math.max(.7,h.t-.35)):to;p.y=Math.max(p.y,W.H(p.x,p.z)+.45,W.FLOOD.y+.35);return p},
 // drowned: no killer to show. The camera is under water, looking up: you sink away from the light while your last air rises.
 drownCam(cam,R,u,v){
  const F=W.FLOOD.y,flr=W.H(v.x,v.z),top=Math.max(F-1.1,flr+1.4),bot=Math.max(flr+.35,F-7.5),s=ss(Math.max(0,u-.08)/.92),y=lerp(top,bot,s),t=u*LEN,g=R.a+u*1.5;
  R.victim.rpos.set(v.x,y,v.z);const st=R.st&&R.st.get(R.victim);if(st){st.yaw=R.a+u*2.4;st.pitch=0}
  const d=lerp(5.2,3.3,s),py=Math.max(W.H(v.x+Math.sin(g)*d,v.z+Math.cos(g)*d)+.35,y-lerp(.4,1.9,s));cam.position.set(v.x+Math.sin(g)*d,py,v.z+Math.cos(g)*d);cam.up.set(0,1,0);cam.lookAt(v.x,y+1.1,v.z);cam.fov=lerp(62,44,s);cam.rotation.z+=Math.sin(t*1.1)*.05;
  if(Math.random()<.5)this.fx.emit(v.x+(Math.random()-.5)*.5,y+1.5,v.z+(Math.random()-.5)*.5,(Math.random()-.5)*.4,1.2+Math.random()*1.3,(Math.random()-.5)*.4,'#dff8ff',1.6,-.4,.07+Math.random()*.13,0,.2,.9);
  if(!R.dr){R.dr=1;R.drL=[];this.repCard(R);const mt=new THREE.MeshBasicMaterial({color:'#bff2ff',transparent:true,opacity:.13,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(.5,1.7,12,10,1,true),mt);m.position.set(v.x+Math.cos(i*1.05)*(1.2+i%3*1.5),F-5.4,v.z+Math.sin(i*1.05)*(1.2+i%3*1.5));m.rotation.set(.16,0,.1*(i%2?1:-1));this.scene.add(m);R.drL.push(m)}}
  R.drL.forEach((m,i)=>{m.material.opacity=.13*(1-s*.75);m.rotation.z=.12*Math.sin(t*.7+i)});
  if(t>(R.drB||0)){R.drB=t+1.05+t*.12;this.audio.play('heart',null,1-.6*s)}const w=this.flDom&&this.flDom.w;if(w){const q=clamp(.12+s*.95,0,1);w.style.visibility='visible';w.classList.add('on');w.style.backdropFilter='';w.style.opacity=q.toFixed(3);w.style.setProperty('--k',(s*1.02).toFixed(3));this.drP=-1}},
 replayCam(cam){
  const R=this.replay,el=(performance.now()-R.w0)/1000,T=R.fin?LEN_FIN:LEN;
  if(el>=T||(!R.fin&&el>.35&&this.app.input&&this.app.input.pressed&&this.app.input.pressed('jump'))){this.endReplay();return}
  if(R.fin&&R.tD===undefined)R.tD=R.victim.deadAt||R.tEnd-.35;
  const u=el/T,A=.36,B=.72,ph=u<A?0:u<B?1:2,q=ph===0?u/A:ph===1?(u-A)/(B-A):(u-B)/(1-B);
  // time: nearly full speed up to the shot, a crawl through the hit, then half speed
  const tau=R.tau=ph===0?R.tD-(R.fin?BACK_FIN:BACK)+q*((R.fin?BACK_FIN:BACK)-.30):ph===1?R.tD+(q<.55?lerp(-.30,.04,q/.55):lerp(.04,.95,(q-.55)/.45)):Math.min(R.tEnd+(R.fin?.8:1.9),R.tD+.95+q*1.0);
  this.applyReplayFrame(Math.min(tau,R.tD));
  const v=R.victim.rpos,k=R.killer?R.killer.rpos:null;
  if(!R.init){R.init=1;const dx=k?v.x-k.x:0,dz=k?v.z-k.z:0;const far=k?Math.hypot(dx,dz,v.y-k.y):0;if(R.dist===undefined){R.dist=far;R.up=k?k.y-v.y:0}const f=k&&far>.8;R.a=f?Math.atan2(dx,dz):Math.atan2(R.cam0.x-v.x,R.cam0.z-v.z);
   R.ranged=k&&R.dist>5&&!(WEAPONS[Math.floor(R.killer.wi/10)]||{}).melee;if(!R.how&&k){const w=WEAPONS[Math.floor(R.killer.wi/10)];R.how=w?w.n:''}R.side=Math.random()<.5?-1:1;this.audio.play('whoosh')}
  if(ph!==R.ph){if(R.ph!==undefined){this.repFlash(ph===1?.55:.8);if(ph===1){this.audio.play('swell');this.audio.play('heart')}}R.ph=ph;if(ph===2||ph===0&&!R.fin)this.repCard(R)}
  if(ph===2)this.riNote(R);this.riTick(R,tau,cam);this.repEl.querySelector('.sp').textContent=ph===1?'Slow motion 0.1x':ph===0?'':R.fin?'':'';
  if(R.how==='Drowning'&&!k)R.hit=1;
  // the shots that were fired, as they were fired
  for(const s of this.recShots||[]){if(s.t>(R.shT===undefined?tau-.02:R.shT)&&s.t<=tau&&s.w>=0&&this.ents.get(s.i)){const o=V(...s.o);if(o.distanceTo(cam.position)<120){const d=WEAPONS[s.w]||{};for(const e of s.e)this.fx.tracer(o,V(...e),d.t==='sn'?'#cfe8ff':'#ffe9a0',.04,.12)}}}R.shT=tau;
  if(!R.hit&&tau>=R.tD){R.hit=1;const p=V(v.x,v.y+1,v.z);this.fx.ring(p,3,'#ffffff',.5);this.fx.ring(p,1.6,'#ff5a4a',.35);this.fx.burst(p.x,p.y,p.z,46,8,'#ffd23d',.8,3);this.fx.burst(p.x,p.y,p.z,20,5,'#ffffff',.5,1);this.audio.play('boom');this.audio.play('kill')}
  if(R.how==='Drowning'&&!k){this.drownCam(cam,R,u,v);return}
  let pos,look,fov;const a=R.a,s=Math.sin(a),c=Math.cos(a),S=R.side;
  if(k){
   if(ph===0){const e=ss(q),b=lerp(5.4,3.6,e);pos=this.repSafe(V(k.x,k.y+1.7,k.z),V(k.x-s*b+c*1.6*S,k.y+lerp(2.9,2.2,e),k.z-c*b-s*1.6*S));look=V(lerp(k.x,v.x,.75),lerp(k.y,v.y,.75)+1.15,lerp(k.z,v.z,.75));fov=lerp(64,46,e)}
   else if(ph===1){const g=a+S*lerp(2.35,.95,ss(q)),r=lerp(4.6,3.3,q);pos=this.repSafe(V(v.x,v.y+1.3,v.z),V(v.x+Math.sin(g)*r,v.y+lerp(.75,1.7,q),v.z+Math.cos(g)*r));const G=R.victim.spr&&!R.victim.alive&&tau>R.tD?R.victim.spr.group.position:v,j=R.lk||(R.lk=V(v.x,v.y,v.z));j.lerp(G,.2);look=V(j.x-s*Math.max(0,1-q*2)*1.2,j.y+1.05,j.z-c*Math.max(0,1-q*2)*1.2);fov=lerp(50,46,q)}
   else{const e=ss(q),r=lerp(5.2,3.9,e);pos=this.repSafe(V(k.x,k.y+1.4,k.z),V(k.x+s*r+c*S*lerp(1.7,.5,e),k.y+lerp(1.0,1.45,e),k.z+c*r-s*S*lerp(1.7,.5,e)));look=V(k.x,k.y+1.1,k.z);fov=lerp(52,40,e)}
  }else{const g=a+(u*2.1-.4)*S,r=ph===0?lerp(7.5,5,q):ph===1?lerp(5,3.4,q):lerp(3.4,6,ss(q));pos=this.repSafe(V(v.x,v.y+1.4,v.z),V(v.x+Math.sin(g)*r,v.y+(ph===2?lerp(1.4,4.5,ss(q)):lerp(3.6,1.3,Math.min(1,u/B))),v.z+Math.cos(g)*r));look=V(v.x,v.y+1,v.z);fov=ph===1?44:56}
  if(ph===0){const e=ss(el/.55);if(e<1){pos.lerpVectors(R.cam0,pos,e)}}   // from where you were
  cam.position.copy(pos);cam.up.set(0,1,0);cam.lookAt(look);cam.fov=fov;cam.rotation.z+=(ph===1?.09*S*(1-q):0);
  if(R.hit&&tau<R.tD+.16){const j=.05*(1-(tau-R.tD)/.16);cam.position.x+=(Math.random()-.5)*j*2;cam.position.y+=(Math.random()-.5)*j*2}
  // bullet time: the shot itself, crossing the picture
  if(ph===1&&R.ranged&&k&&tau<R.tD){if(!R.bul){const g=R.bul=new THREE.Group(),b=new THREE.Mesh(new THREE.CapsuleGeometry(.055,.2,4,8).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffe9a0'}));g.add(b);const t=new THREE.Mesh(new THREE.CylinderGeometry(.05,.008,2.6,6,1,true).rotateX(Math.PI/2).translate(0,0,-1.4),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.5,depthWrite:false}));g.add(t);for(let i=0;i<4;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.12+i*.06,.012,5,18),new THREE.MeshBasicMaterial({color:'#bfe8ff',transparent:true,opacity:.5-i*.1,depthWrite:false}));r.position.z=-.35-i*.5;g.add(r)}this.scene.add(g)}
   const w=clamp((tau-(R.tD-.30))/.30,0,1),fr=Math.max(0,1-9/R.dist),e=lerp(fr,1,w),p=V(lerp(k.x,v.x,e),lerp(k.y+1.35,v.y+1.05,e),lerp(k.z,v.z,e));R.bul.position.copy(p);R.bul.lookAt(v.x,v.y+1.05,v.z);R.bul.visible=true}
  else if(R.bul)R.bul.visible=false}
};
