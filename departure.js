// v99: the bus leaves the starter island. Four shots, about seven seconds: everyone piles in, the bus shakes itself awake, it roars down the pier while
// something very large comes up out of the sea behind it, and it flies off towards the island. Solo players can skip it with jump.
import * as THREE from 'three';
const ss=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const CSS=`#dep{position:fixed;inset:0;z-index:55;pointer-events:none;color:#fff;font-family:var(--disp,Arial),sans-serif}#dep .bar{position:absolute;left:0;right:0;height:9vh;background:#04070f;transform:scaleY(0);transition:transform .5s cubic-bezier(.2,.9,.3,1)}#dep .bar.t{top:0;transform-origin:top}#dep .bar.b{bottom:0;transform-origin:bottom}#dep.on .bar{transform:none}
#dep .fl{position:absolute;inset:0;background:#fff;opacity:0}#dep .ti{position:absolute;left:0;right:0;top:16vh;text-align:center;opacity:0;transform:scale(1.5);transition:none}#dep .ti.on{opacity:1;transform:none;transition:transform .38s cubic-bezier(.2,1.5,.4,1),opacity .15s}
#dep .ti b{display:block;font:italic 900 clamp(44px,12vw,150px)/.95 Impact,'Arial Black',sans-serif;color:#fff;text-shadow:0 .05em 0 #0b5fa8,0 .09em 0 #06315e,0 .16em .3em rgba(0,0,0,.45)}#dep .ti span{display:inline-block;margin-top:.7em;padding:.35em 1.1em;border-radius:8px;background:rgba(6,20,48,.8);font:800 clamp(14px,2.6vh,24px) var(--disp,Arial)}
#dep .sk{position:absolute;bottom:0;right:max(20px,env(safe-area-inset-right));height:9vh;display:flex;align-items:center;font:700 clamp(12px,1.8vh,16px) var(--disp,Arial);color:#aeb9d0}`;
const CUTS=[0,2.5,3.7,5.4,7.2];

export class Departure{
 constructor(S,done,o={}){
  this.S=S;this.done=done;this.o=o;this.t=0;this.last=performance.now();this.shot=-1;this.ev=new Set();this.parts=[];this.shake=0;
  if(!document.getElementById('depCss')){const s=document.createElement('style');s.id='depCss';s.textContent=CSS;document.head.appendChild(s)}
  const d=this.el=document.createElement('div');d.id='dep';d.innerHTML='<div class="bar t"></div><div class="bar b"></div><div class="fl"></div><div class="ti"><b></b><span></span></div><div class="sk"></div>';document.body.appendChild(d);
  d.querySelector('b').textContent=o.title||'Battle Royale';d.querySelector('.ti span').textContent=o.sub||'';d.querySelector('.sk').textContent=o.skip?(o.touch?'Tap jump to skip':'Press SPACE to skip'):'';requestAnimationFrame(()=>d.classList.add('on'));
  this.fov=S.camera.fov;this.bus=S.busGroup;this.home=S.busHome.clone();this.bus.position.copy(this.home);this.bus.visible=true;S.hero.visible=true;
  // the queue: the nearest players run for the door, you are last
  const dz=this.home.z+3.4;this.line=S.crowd.slice().sort((a,b)=>Math.hypot(a.x,a.z-dz)-Math.hypot(b.x,b.z-dz)).slice(0,11).map((c,i)=>({c,g:c.g,p:c.plane,at:.12+i*.17,x:(i%2?1:-1)*(1+(i%3)*.7),z:dz+5.5+i*1.25,s:1}));
  for(const c of S.crowd)c.tag.visible=false;for(const c of S.crowd)if(!this.line.some(l=>l.c===c))c.g.visible=Math.random()<.5;
  this.line.push({g:S.hero,p:S.heroPlane,at:.12+this.line.length*.17,x:0,z:dz+4.5+this.line.length*1.1,s:1,hero:1});
  this.geo=new THREE.SphereGeometry(.5,7,5);this.mats={};
  this.arm=this.tentacle();this.arm.g.visible=false;S.scene.add(this.arm.g);S.shadow.visible=false}
 snd(n,v){const a=this.o.audio;if(a&&a.ctx)try{a.play(n,null,v)}catch(e){}}
 once(k,t,f){if(this.t>=t&&!this.ev.has(k)){this.ev.add(k);f()}}
 // a puff: a soft ball that grows and thins out
 puff(x,y,z,vx,vy,vz,s,life,c){if(this.parts.length>150)return;const m=new THREE.Mesh(this.geo,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.8,depthWrite:false}));m.position.set(x,y,z);this.S.scene.add(m);this.parts.push({m,vx,vy,vz,s,t:0,life})}
 tentacle(){const g=new THREE.Group(),n=32,seg=[],a=new THREE.MeshLambertMaterial({color:'#7a3aa8',flatShading:true}),b=new THREE.MeshLambertMaterial({color:'#ffb0dc',flatShading:true});for(let i=0;i<n;i++){const k=1-i/n*.86,q=new THREE.Group(),m=new THREE.Mesh(new THREE.SphereGeometry(1,11,8),a);m.scale.set(3.1*k,2.2*k,3.1*k);m.castShadow=true;q.add(m);if(i%1===0)for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.62*k,.5*k,.5*k,9),b);c.rotation.x=Math.PI/2;c.position.set(s*1.15*k,0,2.75*k);q.add(c)}g.add(q);seg.push(q)}return{g,seg}}
 // bend the arm: u 0 under water, 1 fully up; slam 0..1 brings it down on the pier
 pose(u,slam){const A=this.arm,N=A.seg.length;let x=13,y=lerp(-62,-26,u),z=this.home.z+4,a=0;for(let i=0;i<A.seg.length;i++){const f=i/A.seg.length,q=A.seg[i];q.position.set(x,y,z);q.rotation.set(0,0,-a);const L=2.25*(1-f*.86)+.3,bend=22/N*(.012+.10*slam*Math.max(0,1.2-f)+.05*Math.sin(this.t*2.6-f*7.7)*(1-slam)*f);a-=bend*(slam>0?1.05:1);x+=Math.sin(a)*L;y+=Math.cos(a)*L}}
 end(){const S=this.S;for(const p of this.parts){S.scene.remove(p.m);p.m.material.dispose()}this.parts=[];S.scene.remove(this.arm.g);S.camera.fov=this.fov;S.camera.updateProjectionMatrix();S.shadow.visible=true;S.busGroup.scale.setScalar(1.05);S.busGroup.rotation.set(0,Math.PI,0);S.heroPlane.scale.set(1,1,1);S.heroSprite.position.y=0;S.hero.scale.setScalar(1);const el=this.el;el.querySelector('.ti').classList.remove('on');setTimeout(()=>el.remove(),700)}
 update(){
  const S=this.S,now=performance.now(),dt=Math.min(.3,(now-this.last)/1000);this.last=now;this.t+=dt;const t=this.t,cam=S.camera,b=this.bus,H=this.home;
  const inp=S.input;if(this.o.skip&&t>.5&&inp&&inp.pressed&&inp.pressed('jump'))this.t=CUTS[4];
  let n=0;while(n<3&&t>=CUTS[n+1])n++;if(n!==this.shot){if(this.shot>=0){const f=this.el.querySelector('.fl');f.style.transition='none';f.style.opacity=.7;void f.offsetWidth;f.style.transition='opacity .35s';f.style.opacity=0}this.shot=n}
  const q=(t-CUTS[n])/(CUTS[n+1]-CUTS[n]);let pos,look,fov=50,by=H.y,bz=H.z,sq=0,roll=0,pitch=0;
  // ---- everyone jumps in: a run, a hop, and the bus wobbles for each one
  for(const l of this.line){const u=(t-l.at)/.62,dz=H.z+3.2;if(u>=1){if(l.g.visible){l.g.visible=false;sq=.12;this.snd('jump',.5);this.sqT=t;for(let i=0;i<3;i++)this.puff(l.x*.2,H.y+.4,dz,(Math.random()-.5)*2,1,1,.5,.5,'#ffffff')}continue}
   const w=Math.max(0,u),run=ss(w/.62),hop=w>.62?Math.sin((w-.62)/.38*Math.PI):0,x=lerp(l.x,0,run),z=lerp(l.z,dz,w<.62?run*.86:lerp(.86,1,(w-.62)/.38)),y=S.deckY+(w>.62?lerp(0,1.1,(w-.62)/.38)+hop*.9:Math.abs(Math.sin(t*15+l.at*9))*.18);
   l.g.position.set(x,y,z);const st=1+.22*hop+.08*Math.sin(t*30+l.at*9)*(w<.62?1:0),sh=w>.8?1-(w-.8)*3:1;l.p.scale.set((l.p.scale.x<0?-1:1)*Math.pow(st,-.8)*sh,st*sh,1);if(l.hero){S.heroSprite.position.y=0;S.heroSprite.rotation.y=Math.atan2(cam.position.x-x,cam.position.z-z);S.setView('back')}else{l.p.position.y=.88;l.p.rotation.set(0,Math.atan2(cam.position.x-x,cam.position.z-z),0)}}
  const wob=this.sqT!==undefined?Math.exp(-(t-this.sqT)*7)*Math.sin((t-this.sqT)*34)*.10:0;
  if(n===0){pos=V(lerp(-13,-9.5,ss(q)),S.deckY+lerp(2.4,3.4,q),H.z+lerp(17,13,ss(q)));look=V(0,S.deckY+1.7,H.z+lerp(8.5,4,ss(q)));fov=lerp(58,50,q)}
  else if(n===1){ // it wakes up: rattling, smoke, a deep breath before it goes
   this.once('horn',2.55,()=>this.snd('horn',.8));this.once('rev',2.7,()=>this.snd('jet',1));const k=ss(q*1.4);by=H.y+Math.sin(t*46)*.035*k-.12*ss((q-.6)*3);sq=.05*Math.sin(t*38)*k-.10*ss((q-.6)*3);roll=Math.sin(t*41)*.012*k;pitch=.07*ss((q-.6)*3);
   if(Math.random()<dt*40)for(const s of[-1,1])this.puff(s*1.0,H.y-.6,H.z+4.4,s*(1+Math.random()*2),.6+Math.random(),2+Math.random()*3,.9,.9,Math.random()<.5?'#ffffff':'#cfd8e4');
   pos=V(-2.3,S.deckY+lerp(.8,1.1,q),H.z-lerp(15,13,ss(q)));look=V(.2,S.deckY+2.6,H.z-2);fov=lerp(56,48,q);this.shake=.04*k}
  else{ // away down the pier, and up
   const p=t-CUTS[2];this.once('go',CUTS[2],()=>{this.snd('launch',1);this.snd('whoosh',1);this.shake=.35});
   bz=H.z-(9*p+13*p*p);by=H.y+(p>.75?(p-.75)*(p-.75)*3.4+(p-.75)*1.2:0);sq=.10*Math.exp(-p*4);pitch=-.10*ss(p*2.4)-.10*ss((p-.7)*2);roll=Math.sin(p*2.2)*.05*ss(p-1);
   if(p<1.3&&Math.random()<dt*60)for(const s of[-1,1])this.puff(s*1.2+(Math.random()-.5),S.deckY+.3,bz+4,s*(1+Math.random()*3),1+Math.random()*2,4+Math.random()*4,1.1,.8,Math.random()<.6?'#ffffff':'#e8dcc0');
   const up=ss((p-.35)/.75),slam=ss((p-1.25)/.42);this.arm.g.visible=p>.3;this.pose(up,slam);
   this.once('kr',CUTS[2]+.4,()=>{this.snd('kraken',1);this.snd('wave',.8);this.shake=.3});if(p>.35&&p<1.2&&Math.random()<dt*60){const a=Math.random()*6.28;this.puff(13+Math.cos(a)*4,-22+Math.random()*4,H.z+4+Math.sin(a)*4,Math.cos(a)*5,9+Math.random()*7,Math.sin(a)*5,2.2,1.2,Math.random()<.5?'#ffffff':'#a8ecff')}
   this.once('slam',CUTS[2]+1.62,()=>{this.snd('boom',1);this.snd('splash',1);this.shake=.8;for(let i=0;i<34;i++){const a=Math.random()*6.28,r=Math.random()*5;this.puff(Math.cos(a)*r,S.deckY,H.z+6+Math.sin(a)*r,Math.cos(a)*(4+Math.random()*7),4+Math.random()*9,Math.sin(a)*(4+Math.random()*7),1.4,1,i%3===0?'#b88a5a':'#ffffff')}});
   if(n===2){pos=V(-lerp(13,15,q),S.deckY+lerp(1.8,6.5,ss(q)),bz-lerp(9,13,q));look=V(lerp(0,5,ss(q*1.6)),by+lerp(.8,2.2,q),lerp(bz+2,H.z+2,lerp(.15,.6,ss(q*1.4))));fov=lerp(60,68,q)}
   else{this.once('ti',CUTS[3]+.12,()=>{this.el.querySelector('.ti').classList.add('on');this.snd('bell',.7)});pos=V(lerp(6,9,q),by+lerp(3.2,4.2,q),bz+lerp(13,17,q));look=V(0,by-lerp(.5,1.5,q),bz-30);fov=lerp(58,66,q)}}
  b.position.set(0,by+wob,bz);b.rotation.set(pitch,Math.PI,roll);const y=1+sq+wob*.7,x=Math.pow(Math.max(.4,y),-.6);b.scale.set(1.05*x,1.05*y,1.05*x);if(S.busProp)S.busProp.rotation.z+=dt*(n===0?4:n===1?26:44);
  for(let i=this.parts.length-1;i>=0;i--){const p=this.parts[i];p.t+=dt;const k=p.t/p.life;if(k>=1){S.scene.remove(p.m);p.m.material.dispose();this.parts.splice(i,1);continue}p.vy-=9*dt*(p.s>1.3?1:.2);p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;p.m.scale.setScalar(p.s*(.4+k*1.5));p.m.material.opacity=.8*(1-k)}
  this.shake*=Math.exp(-dt*3.2);cam.position.copy(pos).add(V((Math.random()-.5)*this.shake,(Math.random()-.5)*this.shake,0));cam.lookAt(look);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}S.camPos.copy(cam.position);S.sky.position.copy(cam.position);
  if(this.t>=CUTS[4]){this.end();const d=this.done;this.done=null;if(d)d();return true}return false}
}
