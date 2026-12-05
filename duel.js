// v74 (Steel Eclipse): the Starfall Katana duel cutscene.
// A clean hit with the Starfall Katana locks the attacker and the victim into a 5.6 second duel:
//   0.0  the camera whips in, letterbox bars slide in, "DUEL!" slams onto the screen
//   1.5  CLASH   both lunge and trade a blow      (attacker -6, victim -10)
//   2.5  CLASH   a faster, harder exchange        (attacker -6, victim -14)
//   3.7  FINAL BLOW  the attacker dashes through the victim, who is flung back and spins   (attacker -8, victim -26)
// The attacker takes 20 in total and the victim 50, so the victim always takes more. The attacker is never finished off
// by the duel itself (it stops at 1 HP); the victim can be.
// The host decides it all (a 'duel' event goes to everyone). Every screen plays the same timeline: the two fighters are held
// still, step in and out along their axis, and spark. The two fighters (and anyone spectating them) get the cinematic camera.
import * as THREE from 'three';
import {WEAPONS,clamp,lerp} from './data.js';
import * as W from './world.js';

const DUR=5.6,BEATS=[1.5,2.5,3.7],HIT_A=[6,6,8],HIT_B=[10,14,26];
const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// piecewise smooth keyframes: [[t,value],...]
const kf=(K,t)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++){if(t<=K[i][0]){const a=K[i-1],b=K[i];return lerp(a[1],b[1],sm((t-a[0])/(b[0]-a[0])))}}return K[K.length-1][1]};

// the cutscene's own clock slows right before and after every blow: a quick breath, then slow motion
const rate=t=>{for(let k=0;k<3;k++){const B=BEATS[k];if(t>=B&&t<B+(k===2?.5:.28))return k===2?.1:.17;if(t>=B-.14&&t<B)return .55}return 1};
let RUNE_TEX=null;
function runeTex(){
 if(RUNE_TEX)return RUNE_TEX;
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.translate(256,256);g.strokeStyle='#fff';g.fillStyle='#fff';
 for(const [r,w] of[[248,5],[236,2],[190,3],[120,2]]){g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,6.2832);g.stroke()}
 for(let i=0;i<48;i++){g.save();g.rotate(i/48*6.2832);g.fillRect(-2,i%4===0?196:210,4,i%4===0?30:16);g.restore()}
 g.lineWidth=3;for(let k=0;k<2;k++){g.beginPath();for(let i=0;i<3;i++){const a=k*Math.PI/3+i*2.0944-Math.PI/2;g.lineTo(Math.cos(a)*190,Math.sin(a)*190)}g.closePath();g.stroke()}
 for(let i=0;i<8;i++){g.save();g.rotate(i/8*6.2832);g.beginPath();g.moveTo(0,-122);g.lineTo(6,-150);g.lineTo(0,-182);g.lineTo(-6,-150);g.closePath();g.fill();g.restore()}
 RUNE_TEX=new THREE.CanvasTexture(c);RUNE_TEX.colorSpace=THREE.SRGBColorSpace;return RUNE_TEX;
}
let SLASH_TEX=null;
function slashTex(){
 if(SLASH_TEX)return SLASH_TEX;
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');
 g.clearRect(0,0,256,128);
 // a crescent: a big bright arc with a thin tail
 const grd=g.createLinearGradient(0,0,256,0);grd.addColorStop(0,'rgba(120,180,255,0)');grd.addColorStop(.35,'rgba(160,210,255,.9)');grd.addColorStop(.7,'rgba(255,255,255,1)');grd.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=grd;g.beginPath();g.moveTo(4,100);g.quadraticCurveTo(128,-30,252,70);g.quadraticCurveTo(128,14,4,100);g.fill();
 g.filter='blur(2px)';g.globalAlpha=.6;g.fill();
 SLASH_TEX=new THREE.CanvasTexture(c);SLASH_TEX.colorSpace=THREE.SRGBColorSpace;return SLASH_TEX;
}

const CSS=`
#duelBarT,#duelBarB{position:fixed;left:0;right:0;height:0;background:#000;z-index:15;pointer-events:none;transition:height .35s cubic-bezier(.2,.8,.2,1)}
#duelBarT{top:0}#duelBarB{bottom:0}
#duelTitle{position:fixed;left:0;right:0;top:34%;text-align:center;pointer-events:none;opacity:0;z-index:16;
 font:900 min(15vw,150px) Impact,"Arial Black",sans-serif;letter-spacing:6px;color:#fff;text-transform:uppercase;
 text-shadow:0 0 28px #4a8cff,0 0 60px #2a4cff,0 6px 0 #0a1a6a;-webkit-text-stroke:2px #0a1a6a}
#duelTitle.go{animation:duelPop 1.1s cubic-bezier(.2,1.4,.3,1) forwards}
@keyframes duelPop{0%{opacity:0;transform:scale(3.2) rotate(-4deg)}12%{opacity:1;transform:scale(1) rotate(-2deg)}22%{transform:scale(1.07) rotate(-2deg)}70%{opacity:1;transform:scale(1) rotate(-2deg)}100%{opacity:0;transform:scale(.9) rotate(-2deg)}}
#duelVS{position:fixed;left:0;right:0;bottom:12%;text-align:center;pointer-events:none;opacity:0;z-index:16;font:800 min(5vw,34px) Arial,sans-serif;letter-spacing:4px;color:#cfe4ff;text-shadow:0 0 14px #3a7cff,0 2px 0 #001040;text-transform:uppercase;transition:opacity .4s,transform .4s;transform:translateY(12px)}
#duelVS.on{opacity:1;transform:none}
#duelFlash{position:fixed;inset:0;pointer-events:none;opacity:0;z-index:17;background:radial-gradient(ellipse at center,#fff 10%,#9fc8ff 60%,#3a6cff 100%)}
#duelLines{position:fixed;inset:0;pointer-events:none;opacity:0;z-index:16;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,0) 0deg 2.4deg,rgba(210,230,255,.9) 2.4deg 3.1deg,rgba(255,255,255,0) 3.1deg 5.7deg,rgba(150,200,255,.7) 5.7deg 6.1deg);
 -webkit-mask-image:radial-gradient(circle at center,transparent 28%,#000 78%);mask-image:radial-gradient(circle at center,transparent 28%,#000 78%)}
#duelDim{position:fixed;inset:0;pointer-events:none;opacity:0;z-index:14;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 22%,rgba(2,8,48,.55) 62%,rgba(0,2,24,.92) 100%)}
#duelHp{position:fixed;left:50%;top:13vh;transform:translateX(-50%);width:min(86vw,760px);display:flex;align-items:center;gap:14px;pointer-events:none;opacity:0;z-index:16}
#duelHp .c{flex:1;min-width:0}#duelHp .n{font:800 min(3.4vw,16px) Arial,sans-serif;letter-spacing:2px;color:#fff;text-transform:uppercase;text-shadow:0 0 8px #3a7cff,0 1px 0 #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#duelHp .r{text-align:right}#duelHp .bar{position:relative;height:14px;background:rgba(0,0,0,.65);border:2px solid #cfe4ff;border-radius:3px;overflow:hidden;transform:skewX(-14deg)}
#duelHp .tr,#duelHp .fl{position:absolute;left:0;top:0;bottom:0}#duelHp .tr{background:#fff;transition:width 1s .35s}#duelHp .fl{transition:width .15s}
#duelHp .a .fl{background:linear-gradient(#7fd0ff,#2a6cff)}#duelHp .b .fl{background:linear-gradient(#ff9a7a,#ff3a2a)}
#duelHp .vs{font:900 min(5vw,26px) Impact,sans-serif;color:#ffe27a;text-shadow:0 0 12px #ff9a1a,0 2px 0 #000}
body.duel-on #hud{opacity:0!important;transition:opacity .25s}
`;

export const duelMethods={
 duelDom(){
  if(this.duelEls)return this.duelEls;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const mk=id=>{const d=document.createElement('div');d.id=id;document.body.appendChild(d);return d};
  this.duelEls={bt:mk('duelBarT'),bb:mk('duelBarB'),title:mk('duelTitle'),vs:mk('duelVS'),flash:mk('duelFlash'),lines:mk('duelLines'),dim:mk('duelDim'),hp:mk('duelHp')};
  this.duelEls.hp.innerHTML='<div class="c a"><div class="n"></div><div class="bar a"><div class="tr"></div><div class="fl"></div></div></div><div class="vs">VS</div><div class="c b r"><div class="n"></div><div class="bar b"><div class="tr"></div><div class="fl"></div></div></div>';
  return this.duelEls;
 },
 // ---- host: a clean Starfall Katana hit starts a duel
 duelStart(a,b,wi){
  if(this.role==='client'||!a.alive||!b.alive||a.duel||b.duel||b.knocked||a.knocked)return;
  if(b.lastHit!==this.t||b.lastBy!==a.id)return;                // the hit did not land (a parry, or a guard that stopped it)
  if(this.t<(a.duelNext||0)||this.t<(b.duelNext||0))return;
  this.emit({k:'duel',a:a.id,b:b.id,w:wi,s:(Math.random()*1e6)|0});
 },
 // ---- everyone: the duel begins
 duelBegin(ev){
  const a=this.ents.get(ev.a),b=this.ents.get(ev.b);
  if(!a||!b||a.duel||b.duel||!a.alive||!b.alive)return;
  const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d0=clamp(Math.hypot(dx,dz),2.4,4.2),l=Math.hypot(dx,dz)||1;
  const u=new THREE.Vector3(dx/l,0,dz/l),p=new THREE.Vector3(-u.z,0,u.x);
  const d={a,b,w:ev.w,t:0,done:[false,false,false],wh:[false,false,false],fovP:0,rp:0,psa:0,psb:0,u,p,d0,s:(ev.s&1)?1:-1,flash:0,lines:0,shk:0,slashes:[],started:false};
  d.M=new THREE.Vector3((a.pos.x+b.pos.x)/2,Math.max(a.pos.y,b.pos.y)+1.2,(a.pos.z+b.pos.z)/2);
  // camera keyframes in the pair's own frame: [t, along the attacker->victim axis, sideways, height, lookAlong, lookSide, lookHeight, fov, roll]
  const h=d0/2;
  d.keys=[
   [0,0,6.5,.4,0,0,0,78,0],[.55,-1,5.4,.7,0,0,0,62,0],[1.4,-4.8,3,1.3,0,0,0,50,0],[1.55,-4.2,1.7,1.1,h,0,.1,44,0],[2.0,-3.8,1.5,1.0,0,0,0,44,0],
   [2.35,0,5.2,.1,0,0,0,68,.12],[2.5,0,4.2,0,0,0,0,74,.1],[2.75,-4.4,.5,.3,0,0,.2,78,0],[3.1,-1.2,-4.2,.3,0,0,.6,84,-.15],
   [3.4,h-1.5,-1,.35,h,0,.35,34,0],[3.62,h-1.2,-.7,.35,h,0,.35,28,0],[3.72,h+2.8,-3,.2,0,0,0,62,.05],[4.3,1,-5.5,1.2,1,0,0,58,0],[5.6,-1.5,-7,5.5,0,0,0,55,0]];
  this.duels=this.duels||[];this.duels.push(d);
  for(const e of[a,b]){e.duel=d;e.blocking=false;e.mel=null;e.vel.x=e.vel.z=0;e.fireCd=Math.max(e.fireCd||0,.4);if(e.emote&&this.stopEmote)this.stopEmote(e)}
  if(this.role!=='client'){for(const e of[a,b]){e.duelNext=this.t+DUR+8}}
 },
 // ---- every frame: timeline, beats, host damage, ending
 duelUpdate(dt){
  const L=this.duels;this.duelShow=null;
  if(!L||!L.length){if(this.duelOn)this.duelUi(false);return}
  const view=this.viewEnt?this.viewEnt():this.me;
  for(let i=L.length-1;i>=0;i--){
   const d=L[i],{a,b}=d;d.t+=dt*rate(d.t);
   for(let k=0;k<3;k++)if(!d.wh[k]&&d.t>=BEATS[k]-.22){d.wh[k]=true;if(this.duelShow===d||(this.me&&(a===this.me||b===this.me)))this.audio.play('dlWhoosh');else this.audio.play('dlWhoosh',d.M,.8)}
   // held still and facing each other
   for(const [e,o] of[[a,b],[b,a]]){e.yaw=Math.atan2(-(o.pos.x-e.pos.x),-(o.pos.z-e.pos.z));e.vel.x=e.vel.z=0}
   if(!d.started){d.started=true;this.duelFx(d,-1)}
   for(let k=0;k<3;k++)if(!d.done[k]&&d.t>=BEATS[k]){d.done[k]=true;this.duelFx(d,k);
    if(this.role!=='client'){
     const wi=d.w;this._duelHit=true;
     if(b.alive){const amt=HIT_B[k];this.damage(b,amt,a,wi,false,[b.pos.x,b.pos.y+1.2,b.pos.z])}
     if(a.alive){const amt=Math.min(HIT_A[k],a.hp+(a.sh||0)+(a.ts||0)-1);if(amt>0)this.damage(a,amt,b,wi,false,[a.pos.x,a.pos.y+1.2,a.pos.z])}
     this._duelHit=false}}
   if(d.t>=DUR||!a.alive||!b.alive){this.duelEnd(d);L.splice(i,1);continue}
   if(view===a||view===b)this.duelShow=d;
  }
  this.duelUi(!!this.duelShow,dt);
 },
 duelEnd(d){
  if(d.a.duel===d)d.a.duel=null;if(d.b.duel===d)d.b.duel=null;
  for(const s of d.slashes){this.dynamic.remove(s.m);s.m.material.dispose();s.m.geometry.dispose()}d.slashes.length=0;
  for(const k of['rune','pillar']){if(d[k]){this.dynamic.remove(d[k]);d[k].material.dispose();d[k].geometry.dispose();d[k]=null}}
 },
 // the beat effects, seen by anyone who is near
 duelFx(d,k){
  const fx=this.fx,au=this.audio,M=d.M,cam=this.camera.position;
  const near=Math.hypot(M.x-cam.x,M.z-cam.z)<90;
  const mine=this.duelShow===d||(this.me&&(d.a===this.me||d.b===this.me));
  if(k===-1){
   if(near){fx.ring(new THREE.Vector3(M.x,M.y-1.1,M.z),5,'#7fb4ff',.6);fx.burst(M.x,M.y,M.z,40,10,'#9bd0ff',.7,2);
    const gy=Math.min(d.a.pos.y,d.b.pos.y)+.06;
    d.rune=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:runeTex(),color:'#6fa8ff',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
    d.rune.rotation.x=-Math.PI/2;d.rune.position.set(M.x,gy,M.z);d.rune.scale.setScalar(.01);this.dynamic.add(d.rune)}
   if(mine){this.audio.play('dlStart');this.duelTitle('Duel!');d.flash=.9;d.lines=1;d.fovP=14;this.view.shake=Math.min(1,this.view.shake+.5)}
   else if(near)au.play('dlStart',M,1.2)
   return}
  const big=k===2;
  if(near){
   const col=big?'#ffe27a':'#9bd0ff';
   fx.ring(new THREE.Vector3(M.x,M.y-1.1,M.z),big?12:6,col,big?.8:.5);fx.ring(new THREE.Vector3(M.x,M.y-1.1,M.z),big?7:3.5,'#fff',.4);
   fx.burst(M.x,M.y,M.z,big?120:60,big?18:12,col,.8,6);fx.burst(M.x,M.y,M.z,big?50:24,big?9:6,'#ffffff',.5,0);
   const sp=mine?undefined:M;au.play('hit',sp,1.4);au.play('dlClash',sp,1.2);au.play(big?'dlFinal':'dlBoom',sp,big?1.6:1.2);if(k===1)au.play('melee',sp,1.2);
   d.rp=1;
   this.duelSlashes(d,big?6:k===1?4:3,big);
   if(big){const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,60,28,1,true),new THREE.MeshBasicMaterial({color:'#9bd0ff',transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
    m.position.set(M.x,M.y+28,M.z);m.scale.set(4,1,4);this.dynamic.add(m);d.pillar=m;d.pAge=0;
    for(let i=0;i<70;i++){const a=Math.random()*6.283,sp2=2+Math.random()*7;fx.emit(M.x,M.y-.5,M.z,Math.cos(a)*sp2,3+Math.random()*9,Math.sin(a)*sp2,Math.random()<.5?'#bfe0ff':'#ffffff',1.2+Math.random()*.9,-4,.3+Math.random()*.3,-.5,.5,1)}}}
  if(mine){d.flash=big?1:.55;d.lines=big?1:.8;d.shk=big?1:.55;d.fovP=big?22:10;this.view.shake=Math.min(1,this.view.shake+(big?.9:.5));
   if(k===0)this.duelTitle('Clash!');else if(k===1)this.duelTitle('Clash!!');else this.duelTitle('Final blow!')}
  // both fighters flash and squash
  for(const e of[d.a,d.b]){e.hitT=.2;e.punch=1}
  if(big){d.b.ragT=.7;d.b.ragW=16}
 },
 duelSlashes(d,n,big){
  const M=d.M,tex=slashTex();
  for(let i=0;i<n;i++){
   const m=new THREE.Mesh(new THREE.PlaneGeometry(1,.5),new THREE.MeshBasicMaterial({map:tex,color:big?'#ffe9a8':'#bfe0ff',transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
   const sc=(big?7:4.6)*(.7+Math.random()*.6);m.scale.set(sc,sc,1);
   m.position.set(M.x+(Math.random()-.5)*1.2,M.y+(Math.random()-.5)*1.1,M.z+(Math.random()-.5)*1.2);
   m.rotation.set((Math.random()-.5)*1.2,Math.random()*6.28,Math.random()*6.28);
   this.dynamic.add(m);d.slashes.push({m,t:0,life:.2+Math.random()*.14,sx:sc,sy:sc,spin:(Math.random()-.5)*4});
  }
  if(big){for(const r of[.6,-.6]){
   const m=new THREE.Mesh(new THREE.PlaneGeometry(1,.5),new THREE.MeshBasicMaterial({map:tex,color:'#ffffff',transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
   m.position.copy(M);this.dynamic.add(m);d.slashes.push({m,t:0,life:.55,sx:26,sy:9,roll:r,spin:0})}}
 },
 // sprite motion: lunges, the final dash, the victim flung back; every screen plays the same timeline
 duelApply(dt){
  const L=this.duels;if(!L||!L.length)return;
  for(const d of L){
   const {a,b,u,t,d0}=d;const h=d0/2,A=h-.35,A2=h-.15;
   const sa=kf([[0,0],[.5,-.8],[1.35,-.8],[1.5,A],[1.7,A],[2.05,0],[2.3,-.9],[2.4,-.9],[2.5,A2],[2.7,A2],[3.1,0],[3.4,-1.2],[3.6,-1.2],[3.7,d0+1.4],[4.5,d0+1.4],[5.4,0]],t);
   const sb=kf([[0,0],[.5,-.5],[1.35,-.5],[1.5,A],[1.7,A],[2.05,0],[2.3,-.6],[2.4,-.6],[2.5,A2],[2.7,A2],[3.1,0],[3.4,-.3],[3.6,-.3],[3.7,-2.4],[4.4,-2.4],[5.4,0]],t);
   a.rpos.set(a.pos.x+u.x*sa,a.pos.y,a.pos.z+u.z*sa);
   const hop=Math.sin(Math.PI*clamp((t-3.7)/.7,0,1))*1.1;
   b.rpos.set(b.pos.x-u.x*sb,b.pos.y+hop,b.pos.z-u.z*sb);
   // speed trails behind a lunge or the final dash, a pulsing rune circle on the ground, a light pillar, drifting star dust
   const fxr=this.fx;
   if(Math.abs(sa-d.psa)>.05)for(let q=0;q<5;q++)fxr.emit(a.rpos.x+(Math.random()-.5)*.5,a.rpos.y+.4+Math.random()*1.2,a.rpos.z+(Math.random()-.5)*.5,(Math.random()-.5)*1.5,(Math.random()-.5)*1.5,(Math.random()-.5)*1.5,Math.random()<.4?'#ffffff':'#7fb4ff',.4,0,.4,-.6,.5,1);
   if(Math.abs(sb-d.psb)>.05)for(let q=0;q<4;q++)fxr.emit(b.rpos.x+(Math.random()-.5)*.5,b.rpos.y+.4+Math.random()*1.2,b.rpos.z+(Math.random()-.5)*.5,(Math.random()-.5)*1.5,(Math.random()-.5)*1.5,(Math.random()-.5)*1.5,'#ff9a7a',.35,0,.35,-.6,.5,1);
   d.psa=sa;d.psb=sb;d.rp=Math.max(0,d.rp-dt*3);
   if(d.rune){const age=Math.min(1,t/.7),out=1-sm((t-(DUR-.9))/.9);d.rune.scale.setScalar(Math.max(.01,(8*sm(age))*(1+.22*d.rp)));d.rune.rotation.z+=dt*(.5+3*d.rp);d.rune.material.opacity=Math.min(1,.55*sm(age)+.5*d.rp)*out}
   if(d.pillar){d.pAge+=dt;const k=d.pAge/.9;if(k>=1){this.dynamic.remove(d.pillar);d.pillar.material.dispose();d.pillar.geometry.dispose();d.pillar=null}else{const w=lerp(4.5,.3,k*k);d.pillar.scale.set(w,1,w);d.pillar.material.opacity=.9*(1-k)}}
   if(Math.random()<.7)fxr.emit(d.M.x+(Math.random()-.5)*7,d.M.y-1+Math.random()*.5,d.M.z+(Math.random()-.5)*7,0,1+Math.random()*1.4,0,Math.random()<.5?'#9bd0ff':'#e6f6ff',1.8,0,.22,-.2,0,.9);
   // slashes: face the camera, spin, stretch and fade
   for(let i=d.slashes.length-1;i>=0;i--){const s=d.slashes[i];s.t+=dt;const k=s.t/s.life;
    if(k>=1){this.dynamic.remove(s.m);s.m.material.dispose();s.m.geometry.dispose();d.slashes.splice(i,1);continue}
    s.m.quaternion.copy(this.camera.quaternion);s.m.rotateZ(s.roll!==undefined?s.roll:s.spin*s.t*3+i);s.m.scale.set(s.sx*(.6+k*.8),s.sy*(1-k*.5),1);s.m.material.opacity=(1-k)*(1-k)}
  }
 },
 // the cinematic camera, blended in and out over the normal one
 duelCam(cam,dt){
  const d=this.duelShow;if(!d)return;
  const t=d.t,K=d.keys;
  let i=1;while(i<K.length-1&&K[i][0]<t)i++;
  const A=K[i-1],B=K[i],f=sm((t-A[0])/Math.max(.001,B[0]-A[0]));
  const v=j=>lerp(A[j],B[j],f);
  const M=d.M,u=d.u,p=d.p,s=d.s;
  const P=new THREE.Vector3(M.x+u.x*v(1)+p.x*s*v(2),M.y-1.2+v(3)+1.2,M.z+u.z*v(1)+p.z*s*v(2));
  const T=new THREE.Vector3(M.x+u.x*v(4)+p.x*s*v(5),M.y+v(6),M.z+u.z*v(4)+p.z*s*v(5));
  P.y=Math.max(P.y,W.H(P.x,P.z)+.5);
  d.shk=Math.max(0,d.shk-dt*2.2);if(d.shk>0){const a=d.shk*.35;P.x+=(Math.random()-.5)*a;P.y+=(Math.random()-.5)*a;P.z+=(Math.random()-.5)*a}
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(P,T,new THREE.Vector3(0,1,0)));
  const roll=v(8)*s;if(roll)q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),roll));
  const w=sm(t/.35)*(1-sm((t-(DUR-.55))/.55));
  const tt=performance.now()/1000;P.x+=Math.sin(tt*1.7)*.03;P.y+=Math.sin(tt*2.3)*.025;
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),Math.sin(tt*1.3)*.012));
  d.fovP*=Math.exp(-dt*5);
  cam.position.lerp(P,w);cam.quaternion.slerp(q,w);cam.fov=lerp(cam.fov,v(7)-d.fovP,w);
 },
 // letterbox bars, titles, flash and speed lines
 duelUi(on,dt){
  if(!on&&!this.duelOn)return;
  const E=this.duelDom();
  if(on!==!!this.duelOn){this.duelOn=on;E.bt.style.height=E.bb.style.height=on?'11vh':'0';document.body.classList.toggle('duel-on',on);
   if(on){const d=this.duelShow;}else E.vs.classList.remove('on')}
  const d=this.duelShow;
  if(d){const w=sm(d.t/.35)*(1-sm((d.t-(DUR-.55))/.55));E.dim.style.opacity=(w*.95).toFixed(3);E.hp.style.opacity=(sm((d.t-.5)/.4)*(1-sm((d.t-(DUR-.7))/.5))).toFixed(3);
   const cs=E.hp.children,fa=clamp(d.a.hp/d.a.maxHp,0,1)*100,fb=clamp(d.b.hp/d.b.maxHp,0,1)*100;
   if(!d.hpInit){d.hpInit=1;cs[0].children[0].textContent=d.a.name;cs[2].children[0].textContent=d.b.name}
   for(const [c,f] of[[cs[0],fa],[cs[2],fb]]){c.children[1].children[0].style.width=f+'%';c.children[1].children[1].style.width=f+'%'}}
  else{E.dim.style.opacity=0;E.hp.style.opacity=0}
  if(d){E.flash.style.opacity=(d.flash=Math.max(0,d.flash-dt*3.2)).toFixed(3);E.lines.style.opacity=(d.lines=Math.max(0,d.lines-dt*3.6)).toFixed(3);
   if(d.t>2.4)E.vs.classList.remove('on')}
  else{E.flash.style.opacity=0;E.lines.style.opacity=0}
 },
 duelTitle(txt){const E=this.duelDom();E.title.textContent=txt;E.title.classList.remove('go');void E.title.offsetWidth;E.title.classList.add('go')},
 // match start and leaving a match
 duelReset(){
  if(this.duels){for(const d of this.duels){this.duelEnd(d)}}this.duels=[];this.duelShow=null;
  for(const e of this.list||[]){e.duel=null;e.duelNext=0}
  if(this.duelOn||this.duelEls){this.duelOn=false;const E=this.duelDom();E.bt.style.height=E.bb.style.height='0';E.vs.classList.remove('on');E.flash.style.opacity=0;E.lines.style.opacity=0;E.dim.style.opacity=0;E.hp.style.opacity=0;E.title.classList.remove('go');document.body.classList.remove('duel-on')}
 },
};
