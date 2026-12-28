// v102: the launch. Everyone piles in, the bus is pulled back on a giant rubber band, shot off the end of the pier, drops towards the sea, pulls up in a roll,
// and the real map lies in front of it (skyport.js). Solo players can skip it with jump.
import * as THREE from 'three';
const ss=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const CSS=`#dep{position:fixed;inset:0;z-index:55;pointer-events:none;color:#fff;font-family:var(--disp,Arial),sans-serif}#dep .bar{position:absolute;left:0;right:0;height:9vh;background:#04070f;transform:scaleY(0);transition:transform .5s cubic-bezier(.2,.9,.3,1)}#dep .bar.t{top:0;transform-origin:top}#dep .bar.b{bottom:0;transform-origin:bottom}#dep.on .bar{transform:none}
#dep .fl{position:absolute;inset:0;background:#fff;opacity:0}#dep .ti{position:absolute;left:0;right:0;top:16vh;text-align:center;opacity:0;transform:scale(1.5);transition:none}#dep .ti.on{opacity:1;transform:none;transition:transform .38s cubic-bezier(.2,1.5,.4,1),opacity .15s}
#dep .ti b{display:block;font:italic 900 clamp(44px,12vw,150px)/.95 Impact,'Arial Black',sans-serif;color:#fff;text-shadow:0 .05em 0 #0b5fa8,0 .09em 0 #06315e,0 .16em .3em rgba(0,0,0,.45)}#dep .ti span{display:inline-block;margin-top:.7em;padding:.35em 1.1em;border-radius:8px;background:rgba(6,20,48,.8);font:800 clamp(14px,2.6vh,24px) var(--disp,Arial)}
#dep .ln{position:absolute;inset:-20%;opacity:0;transition:opacity .15s;background:repeating-conic-gradient(from 3deg at 50% 50%,transparent 0 5.1deg,rgba(255,255,255,.7) 5.3deg 5.6deg,transparent 5.9deg 9.7deg,rgba(255,255,255,.45) 9.8deg 10deg,transparent 10.2deg 17deg);-webkit-mask:radial-gradient(closest-side,transparent 50%,#000 96%);mask:radial-gradient(closest-side,transparent 50%,#000 96%)}#dep.fast .ln{opacity:.8;animation:depl .12s steps(2) infinite}@keyframes depl{to{transform:rotate(7deg)}}#dep .sk{position:absolute;bottom:0;right:max(20px,env(safe-area-inset-right));height:9vh;display:flex;align-items:center;font:700 clamp(12px,1.8vh,16px) var(--disp,Arial);color:#aeb9d0}`;
const CUTS=[0,2.4,3.9,5.3,7.6],PULL=6.5,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));

export class Departure{
 constructor(S,done,o={}){
  this.S=S;this.done=done;this.o=o;this.t=0;this.last=performance.now();this.shot=-1;this.ev=new Set();this.parts=[];this.shake=0;
  if(!document.getElementById('depCss')){const s=document.createElement('style');s.id='depCss';s.textContent=CSS;document.head.appendChild(s)}
  const d=this.el=document.createElement('div');d.id='dep';d.innerHTML='<div class="ln"></div><div class="bar t"></div><div class="bar b"></div><div class="fl"></div><div class="ti"><b></b><span></span></div><div class="sk"></div>';document.body.appendChild(d);
  d.querySelector('b').textContent=o.title||'Battle Royale';d.querySelector('.ti span').textContent=o.sub||'';d.querySelector('.sk').textContent=o.skip?(o.touch?'Tap jump to skip':'Press SPACE to skip'):'';requestAnimationFrame(()=>d.classList.add('on'));
  this.fov=S.camera.fov;this.bus=S.busGroup;this.home=S.busHome.clone();this.bus.position.copy(this.home);this.bus.visible=true;S.hero.visible=true;
  // the queue: the nearest players run for the door, you are last
  const dz=this.home.z+3.4;this.line=S.crowd.slice().sort((a,b)=>Math.hypot(a.x,a.z-dz)-Math.hypot(b.x,b.z-dz)).slice(0,11).map((c,i)=>({c,g:c.g,p:c.plane,at:.12+i*.17,x:(i%2?1:-1)*(1+(i%3)*.7),z:dz+5.5+i*1.25,s:1}));
  for(const c of S.crowd)c.tag.visible=false;for(const c of S.crowd)if(!this.line.some(l=>l.c===c))c.g.visible=Math.random()<.5;
  this.line.push({g:S.hero,p:S.heroPlane,at:.12+this.line.length*.17,x:0,z:dz+4.5+this.line.length*1.1,s:1,hero:1});
  this.geo=new THREE.SphereGeometry(.5,7,5);this.mats={};
  this.sl=this.sling();S.scene.add(this.sl);S.shadow.visible=false}
 snd(n,v){const a=this.o.audio;if(a&&a.ctx)try{a.play(n,null,v)}catch(e){}}
 once(k,t,f){if(this.t>=t&&!this.ev.has(k)){this.ev.add(k);f()}}
 // a puff: a soft ball that grows and thins out
 puff(x,y,z,vx,vy,vz,s,life,c){if(this.parts.length>150)return;const m=new THREE.Mesh(this.geo,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.8,depthWrite:false}));m.position.set(x,y,z);this.S.scene.add(m);this.parts.push({m,vx,vy,vz,s,t:0,life})}
 // the slingshot: two posts at the end of the pier and a rubber band round the back of the bus
 sling(){const g=new THREE.Group(),w=new THREE.MeshLambertMaterial({color:'#7a5230',flatShading:true}),r=new THREE.MeshLambertMaterial({color:'#e2452f'}),z=this.home.z-14,y=this.S.deckY;this.posts=[];for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.34,.46,6.4,8),w);p.position.set(s*3.5,y+2.6,z);p.rotation.z=-s*.10;p.castShadow=true;g.add(p);const c=new THREE.Mesh(new THREE.SphereGeometry(.55,10,8),r);c.position.set(s*3.8,y+5.8,z);g.add(c)}
  this.bd=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.24,.24,1),r);g.add(m);return{m,s}});return g}
 bands(bz,by,t){const z=this.home.z-14,y=this.S.deckY+5.6,past=bz<z;for(const b of this.bd){const A=V(b.s*3.8,y,z),e=past?V(b.s*.3,y-1+Math.sin(t*38)*1.6*Math.exp(-(t-CUTS[2])*2.2),z-3*Math.exp(-(t-CUTS[2])*3)):V(b.s*1.25,by+.4,bz+3.6);b.m.position.copy(A).lerp(e,.5);const l=A.distanceTo(e);b.m.scale.set(clamp(9/l,.45,1.4),clamp(9/l,.45,1.4),l);b.m.lookAt(this.S.scene.localToWorld(e.clone()))}}
 end(){const S=this.S;for(const p of this.parts){S.scene.remove(p.m);p.m.material.dispose()}this.parts=[];S.scene.remove(this.sl);this.sl.traverse(o=>{if(o.geometry)o.geometry.dispose()});S.camera.fov=this.fov;S.camera.updateProjectionMatrix();S.shadow.visible=true;S.busGroup.scale.setScalar(1.05);S.busGroup.rotation.set(0,Math.PI,0);S.heroPlane.scale.set(1,1,1);S.heroSprite.position.y=0;S.hero.scale.setScalar(1);const el=this.el;el.querySelector('.ti').classList.remove('on');setTimeout(()=>el.remove(),700)}
 update(){
  const S=this.S,now=performance.now(),dt=Math.min(.3,(now-this.last)/1000);this.last=now;this.t+=dt;const t=this.t,cam=S.camera,b=this.bus,H=this.home;
  const inp=S.input;if(this.o.skip&&t>.5&&inp&&inp.pressed&&inp.pressed('jump'))this.t=CUTS[4];
  let n=0;while(n<3&&t>=CUTS[n+1])n++;if(n!==this.shot){if(this.shot>=0){const f=this.el.querySelector('.fl');f.style.transition='none';f.style.opacity=.32;void f.offsetWidth;f.style.transition='opacity .35s';f.style.opacity=0}this.shot=n}
  const q=(t-CUTS[n])/(CUTS[n+1]-CUTS[n]);let pos,look,fov=50,by=H.y,bz=H.z,sq=0,roll=0,pitch=0;
  // ---- everyone jumps in: a run, a hop, and the bus wobbles for each one
  for(const l of this.line){const u=(t-l.at)/.62,dz=H.z+3.2;if(u>=1){if(l.g.visible){l.g.visible=false;sq=.12;this.snd('jump',.5);this.sqT=t;for(let i=0;i<3;i++)this.puff(l.x*.2,H.y+.4,dz,(Math.random()-.5)*2,1,1,.5,.5,'#ffffff')}continue}
   const w=Math.max(0,u),run=ss(w/.62),hop=w>.62?Math.sin((w-.62)/.38*Math.PI):0,x=lerp(l.x,0,run),z=lerp(l.z,dz,w<.62?run*.86:lerp(.86,1,(w-.62)/.38)),y=S.deckY+(w>.62?lerp(0,1.1,(w-.62)/.38)+hop*.9:Math.abs(Math.sin(t*15+l.at*9))*.18);
   l.g.position.set(x,y,z);const st=1+.22*hop+.08*Math.sin(t*30+l.at*9)*(w<.62?1:0),sh=w>.8?1-(w-.8)*3:1;l.p.scale.set((l.p.scale.x<0?-1:1)*Math.pow(st,-.8)*sh,st*sh,1);if(l.hero){S.heroSprite.position.y=0;S.heroSprite.rotation.y=Math.atan2(cam.position.x-x,cam.position.z-z);S.setView('back')}else{l.p.position.y=.88;l.p.rotation.set(0,Math.atan2(cam.position.x-x,cam.position.z-z),0)}}
  const wob=this.sqT!==undefined?Math.exp(-(t-this.sqT)*7)*Math.sin((t-this.sqT)*34)*.10:0;
  if(n===0){pos=V(lerp(-13,-9.5,ss(q)),S.deckY+lerp(2.4,3.4,q),H.z+lerp(17,13,ss(q)));look=V(0,S.deckY+1.7,H.z+lerp(8.5,4,ss(q)));fov=lerp(58,50,q)}
  else if(n===1){ // pulled back on a giant rubber band: the pier creaks, the bus gets shorter and shorter
   this.once('horn',CUTS[1]+.1,()=>this.snd('horn',.8));this.once('rev',CUTS[1]+.3,()=>this.snd('jet',1));const k=ss(q*1.08);this.once('tick',CUTS[1]+.75,()=>this.snd('reload',1));
   bz=H.z+PULL*k;by=H.y+Math.sin(t*46)*.03*k;sq=-.20*k+Math.sin(t*44)*.03*k;roll=Math.sin(t*41)*.014*k;pitch=.05*k;if(Math.random()<dt*34*k)for(const s of[-1,1])this.puff(s*1.0,S.deckY+.3,bz+4.2,s*(1+Math.random()*2),.6+Math.random(),1+Math.random()*3,.8,.8,Math.random()<.5?'#ffffff':'#d8dee8');
   pos=V(lerp(-2.4,-1.1,ss(q)),S.deckY+lerp(1.1,.8,q),H.z-lerp(16.5,19,ss(q)));look=V(.1,S.deckY+2.5,bz-1.5);fov=lerp(52,40,ss(q));this.shake=.05*k*k}
  else{ // released
   const p=t-CUTS[2];this.once('go',CUTS[2],()=>{this.snd('launch',1);this.snd('dlWhoosh',1.3);this.snd('boom',.9);this.shake=.7;this.el.classList.add('fast');for(let i=0;i<22;i++)this.puff((Math.random()-.5)*5,S.deckY+.3,H.z+6-Math.random()*20,(Math.random()-.5)*9,1+Math.random()*4,6+Math.random()*8,1.3,.9,i%3?'#ffffff':'#e8dcc0')});
   bz=H.z+PULL-(PULL+22)*Math.min(1,p/.24)*(1)-Math.max(0,p-.24)*92-Math.max(0,p-.24)**2*16;
   const dip=ss((p-.34)/.75),rise=ss((p-1.25)/1.25);by=H.y+1.2*ss(p/.24)-24*dip+46*rise;pitch=.55*dip*(1-ss((p-1.0)/.5))-.42*ss((p-1.15)/.5)*(1-ss((p-2.6)/.8));sq=.46*Math.exp(-p*2.2)-.16*Math.sin(clamp((p-1.1)/.4)*3.14);roll=6.2832*ss((p-1.7)/.95)+Math.sin(p*3)*.05;
   this.once('snap',CUTS[2]+.24,()=>{this.shake=.9;this.snd('expl',.6)});this.once('dive',CUTS[2]+.5,()=>this.snd('jet',1));this.once('up',CUTS[2]+1.3,()=>{this.snd('launch',.9);this.shake=.4});
   if(p<2.4&&Math.random()<dt*50)for(const s of[-1,1])this.puff(s*1.5,by+.4,bz+4,s*(1+Math.random()*2),Math.random()*2-1,26+Math.random()*10,.9,.55,'#ffffff');
   if(n===2){ // first you stand on the pier and it goes past your ears, then you are right behind it
    const w=ss((p-.10)/.42);pos=V(lerp(3.5,2.2,w),lerp(S.deckY+1.5,by+3.4,w),lerp(H.z-6,bz+13,w));look=V(0,lerp(H.y+.6,by-1.5-6*dip,w),lerp(Math.max(bz,H.z-60),bz-22,w));fov=lerp(64,98,ss(p/.5))}
   else{ // round to the side as it pulls up and rolls, and there is the island
    const w=ss(q*1.15);this.once('ti',CUTS[3]+.55,()=>{this.el.querySelector('.ti').classList.add('on');this.snd('bell',.7);this.el.classList.remove('fast')});pos=V(lerp(15,5,w),by+lerp(-3,4.6,w),bz+lerp(2,17,w));look=V(0,by+lerp(.8,-1.2,w),bz-lerp(2,34,w));fov=lerp(62,70,w)}}
  this.bands(bz,by,t);
  b.position.set(0,by+wob,bz);b.rotation.set(pitch,Math.PI,roll);const y=1+sq+wob*.7,x=Math.pow(Math.max(.4,y),-.6);b.scale.set(1.05*x,1.05*y,1.05*x);if(S.busProp)S.busProp.rotation.z+=dt*(n===0?4:n===1?26:44);
  for(let i=this.parts.length-1;i>=0;i--){const p=this.parts[i];p.t+=dt;const k=p.t/p.life;if(k>=1){S.scene.remove(p.m);p.m.material.dispose();this.parts.splice(i,1);continue}p.vy-=9*dt*(p.s>1.3?1:.2);p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;p.m.scale.setScalar(p.s*(.4+k*1.5));p.m.material.opacity=.8*(1-k)}
  this.shake*=Math.exp(-dt*3.2);cam.position.copy(pos).add(V((Math.random()-.5)*this.shake,(Math.random()-.5)*this.shake,0));cam.lookAt(look);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}S.camPos.copy(cam.position);S.sky.position.copy(cam.position);
  if(this.t>=CUTS[4]){this.end();const d=this.done;this.done=null;if(d)d();return true}return false}
}
