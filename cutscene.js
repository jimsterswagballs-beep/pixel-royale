// v95: the Season 4 intro, "High Tide". 64 seconds, played live in the engine. The music (cut from the season song) is the clock.
//  0 calm sunset · 9 the rift cracks, the sea pours in · 18 silence, the wave rises · 22 it hits · 26 the chase · 36 Captain Cal's ship
//  40 Deep Diver Doran leaps · 44 the rooftop fight · 52 silence, the eye opens · 57 the Kraken, the title, and your own character lands
import * as THREE from 'three';
import SONG from './season4_trailer.mp3';
import {FX} from './fx.js';
import {makeWave} from './wavefx.js';
import {makePrecip} from './precip.js';
import {makeWeaponModel,artKey} from './shared.js';
import {WEAPONS} from './data.js';
import {SKY,SEA,makeSky,makeSea,makeTown,makeCar,makeRift,makeFall,makeShip,makeRoof,makeKraken,Actor,put} from './cutset.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},R=Math.random,TAU=6.28318;
const out=x=>1-Math.pow(1-clamp(x,0,1),3),inn=x=>Math.pow(clamp(x,0,1),3),seg=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const CUT_LEN=64;
const MOOD={ // sky top, middle, horizon, sun; hemisphere light, sun light; fog distance
 sunset:{t:'#2a3a8a',m:'#d86a8a',h:'#ffb070',s:'#ffd08a',hemi:1.25,sun:2.3,fog:560,storm:0,lit:[1,.93,.88],deep:'#12497e',light:'#38a8c0',lc:'#ffc890',hc:'#ffd8d8'},
 rift:{t:'#141a4a',m:'#5a4a8a',h:'#d88a7a',s:'#ffb080',hemi:1,sun:1.4,fog:430,storm:.45,lit:[.86,.84,.95],deep:'#0a3560',light:'#2a8ab0',lc:'#ffb890',hc:'#b8c0ff'},
 storm:{t:'#0c1a30',m:'#2c4a62',h:'#6a8a98',s:'#a8c0c8',hemi:1.35,sun:1.15,fog:260,storm:1,lit:[.86,.93,1],deep:'#0a3a56',light:'#2f98a8',lc:'#d8ecff',hc:'#c0dcf0'},
 night:{t:'#050a1c',m:'#14284a',h:'#2f5270',s:'#6a90b0',hemi:1.1,sun:.8,fog:240,storm:1,lit:[.8,.88,1.02],deep:'#06243e',light:'#1f6f8a',lc:'#b8d8ff',hc:'#90b8e0'},
 deep:{t:'#02101e',m:'#03182c',h:'#042238',s:'#0a4a5a',hemi:.75,sun:.35,fog:75,storm:1,lit:[.4,.6,.8],deep:'#02121e',light:'#06303e',lc:'#6ab8e0',hc:'#4a90b8'}};
const CSS=`#cut{position:fixed;inset:0;z-index:99999;pointer-events:auto;overflow:hidden;color:#fff;font-family:var(--disp,Impact,sans-serif);user-select:none;-webkit-user-select:none}
body.cutting #ui,body.cutting #hud,body.cutting #achPop,body.cutting #toastG{visibility:hidden}
#cut .b{position:absolute;left:0;right:0;height:9.5vh;background:#000;transition:transform .6s}#cut .b.t{top:0}#cut .b.d{bottom:0}
#cut .fl{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}#cut .bk{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}
#cut .vg{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,4,20,.6) 110%)}
#cut .dr{position:absolute;inset:0;pointer-events:none}#cut .dr i{position:absolute;width:var(--s);height:calc(var(--s)*1.25);border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.75),rgba(200,235,255,.18) 45%,rgba(255,255,255,.35));animation:cutdr var(--d) ease-in forwards}@keyframes cutdr{0%{opacity:0;transform:scale(.2)}8%{opacity:1;transform:scale(1)}55%{opacity:.9;transform:translateY(1vh)}100%{opacity:0;transform:translateY(26vh) scaleY(1.6)}}
#cut .sk{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(2vh,10px);padding:9px 20px;font:800 14px var(--disp,Arial);color:#fff;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.4);border-radius:8px;cursor:pointer}
#cut .ti{position:absolute;left:0;right:0;top:15vh;text-align:center;display:none;pointer-events:none}#cut .ti.on{display:block}
#cut .ti small{display:block;font:900 clamp(16px,3.6vw,42px) var(--disp,Impact);letter-spacing:.35em;margin-right:-.35em;text-shadow:0 3px 0 #06243e;animation:cutS .35s ease-out}
#cut .ti b{display:inline-block;font:italic 900 clamp(54px,14.5vw,190px)/.95 Impact,'Arial Black',sans-serif;letter-spacing:.01em;padding:0 .12em;color:#eafcff;background:linear-gradient(180deg,#f4feff 0 38%,#8fe8ff 39% 46%,#2ab0e8 47% 64%,#0f6cc0 65%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 .035em 0 #06315e) drop-shadow(0 .07em 0 #031a36) drop-shadow(0 0 .22em rgba(60,190,255,.75));animation:cutT .42s cubic-bezier(.2,1.6,.35,1)}
@keyframes cutT{0%{transform:scale(4.2);opacity:0}60%{transform:scale(.9)}100%{transform:none}}@keyframes cutS{0%{opacity:0;transform:translateY(-30px)}}
#cut .gt{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;background:radial-gradient(ellipse at 50% 120%,#0f6cc0,#06243e 55%,#02101e)}
#cut .gt b{font:italic 900 clamp(40px,10vw,110px)/1 Impact,'Arial Black',sans-serif;text-shadow:0 5px 0 #06315e}#cut .gt small{font:800 clamp(13px,2.2vw,20px) var(--disp,Arial);letter-spacing:.2em}
#cut .gt div{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}`;

export class Cutscene{
 constructor(app,opts={}){this.app=app;this.onEnd=opts.onEnd;this.lo=app.settings.quality==='Low'||app.deviceTier&&app.deviceTier()===0;this.calm=!!app.settings.reduceFlash;this.dom();if(opts.gate)this.gate();else this.begin()}
 dom(){
  if(!document.getElementById('cutcss')){const s=document.createElement('style');s.id='cutcss';s.textContent=CSS;document.head.appendChild(s)}
  const d=this.el=document.createElement('div');d.id='cut';d.innerHTML='<div class="vg"></div><div class="dr"></div><div class="fl"></div><div class="bk"></div><div class="ti"><small>SEASON 4</small><b>HIGH TIDE</b></div><div class="b t"></div><div class="b d"></div><button class="sk">Skip</button>';document.body.appendChild(d);document.body.classList.add('cutting');
  this.q=s=>d.querySelector(s);this.q('.sk').onclick=()=>this.finish()}
 gate(){const g=document.createElement('div');g.className='gt';g.innerHTML='<small>SEASON 4</small><b>HIGH TIDE</b><div><button class="btn play">Watch the intro</button><button class="btn sec">Skip</button></div>';this.el.appendChild(g);const[a,b]=g.querySelectorAll('button');a.onclick=()=>{g.querySelector('div').textContent='Loading…';setTimeout(()=>{g.remove();this.begin()},30)};b.onclick=()=>this.finish();a.focus()}


 begin(){
  const A=this.app,sc=this.sc=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,1500);sc.add(this.cam);sc.fog=new THREE.Fog('#ffb070',60,560);
  this.hemi=new THREE.HemisphereLight('#fff','#8a6a5a',1.2);sc.add(this.hemi);const L=this.sun=new THREE.DirectionalLight('#fff',2);sc.add(L,L.target);
  if(!this.lo){L.castShadow=true;L.shadow.mapSize.set(2048,2048);const c=L.shadow.camera;c.left=c.bottom=-60;c.right=c.top=60;c.near=10;c.far=300;L.shadow.normalBias=.3;L.shadow.bias=-.0005}
  this.shWas=A.renderer.shadowMap.autoUpdate;this.exp=0;
  sc.add(this.sky=makeSky(),this.sea=makeSea(this.lo));this.town=makeTown();sc.add(this.town);
  this.rift=makeRift();sc.add(this.rift);this.fall=makeFall(9,62);sc.add(this.fall);
  this.wave=makeWave({len:420,h:26,curl:.7,seg:this.lo?90:190,deep:'#06385e',light:'#35c4d8',fogFar:420});sc.add(this.wave);
  this.ship=new THREE.Group();this.shipM=makeShip();this.ship.add(this.shipM);sc.add(this.ship);
  this.roof=makeRoof();sc.add(this.roof);this.kr=makeKraken();sc.add(this.kr.g);
  this.dock=new THREE.Group();{const w=new THREE.MeshLambertMaterial({color:'#9a6a40'}),d=new THREE.MeshLambertMaterial({color:'#5a3a22'});for(let i=0;i<16;i++)put(this.dock,new THREE.BoxGeometry(7,.28,.92),w,0,-.14,8-i);for(const x of[-3.2,3.2])for(let i=0;i<5;i++)put(this.dock,new THREE.CylinderGeometry(.24,.24,6,8),d,x,-1.6,7.6-i*3.6)}sc.add(this.dock);
  this.cars=[];for(let i=0;i<(this.lo?7:13);i++){const g=makeCar(i);sc.add(g);this.cars.push(g)}
  this.crates=[];for(let i=0;i<14;i++){const g=new THREE.Group();put(g,new THREE.BoxGeometry(1.1,1.1,1.1),new THREE.MeshLambertMaterial({color:i%2?'#b07a40':'#8a5a2c'}));put(g,new THREE.BoxGeometry(1.2,.18,1.2),new THREE.MeshLambertMaterial({color:'#6a4422'}),0,0,0);sc.add(g);this.crates.push(g)}
  this.fx=new FX(sc);this.fx.density=this.lo?.4:1;this.fx.amb.visible=false;
  this.rain=makePrecip({count:this.lo?500:1700,box:[60,36,60],yOff:4,len:1.5,width:.022,col:'#cfe8ff',alpha:.5});sc.add(this.rain.mesh);
  const me=artKey(A.profile.char,A.cos);this.a={zach:new Actor(sc,'zach'),cal:new Actor(sc,'cal_pirate'),doran:new Actor(sc,'doran_diver'),cool:new Actor(sc,'coolguy15'),jay:new Actor(sc,'jay'),me:new Actor(sc,me),jam:new Actor(sc,'jameson')};
  this.gun=(n)=>{const i=Math.max(1,WEAPONS.findIndex(w=>w&&w.n===n));return makeWeaponModel(i,4)};
  this.props={};const hold=(a,n,s,o={})=>{const g=new THREE.Group(),m=this.gun(n);m.scale.setScalar(s);m.rotation.y=o.y===undefined?-Math.PI/2:o.y;g.add(m);g.position.set(o.px||.62,o.py||.72,.12);a.p.add(g);g.visible=false;return g};
  this.props.cal=hold(this.a.cal,'Cutlass',1.5,{px:.72,py:.85});this.props.doran=hold(this.a.doran,'Trident',1.25,{px:.6,py:.8});this.props.zach=hold(this.a.zach,'Starfall Katana',1.4,{px:.7,py:.8});
  this.boltG=new THREE.Group();sc.add(this.boltG);this.flash=0;this.shk=0;this.shot=-1;this.t=0;this.cueI=0;
  // everything is drawn once behind black, so no shot stutters when it first appears
  this.reset();for(const o of[this.town,this.rift,this.fall,this.wave,this.ship,this.roof,this.kr.g,this.dock])o.visible=true;this.q('.bk').style.opacity=1;this.mood('sunset');this.cam.position.set(0,30,120);this.cam.lookAt(0,0,0);A.renderer.setRenderTarget(null);A.renderer.shadowMap.needsUpdate=true;try{A.renderer.render(sc,this.cam)}catch(e){}
  const au=A.audio;try{au.resume();this.musWas=au.musicEl&&!au.musicEl.paused;if(au.musicEl)au.musicEl.pause()}catch(e){}
  au.listener={x:0,y:0,z:0,yaw:0};const v=au.vol;this.song=new Audio(SONG);this.song.volume=clamp(v.master*Math.min(1,(v.cut===undefined?.7:v.cut)*.76),0,1);this.song.play().catch(()=>{});
  this.key=e=>{if(e.code==='Escape'||e.code==='Enter'){e.preventDefault();e.stopPropagation();this.finish()}};addEventListener('keydown',this.key,true);this.ready=true}
 finish(){
  if(this.done)return;this.done=true;if(this.key)removeEventListener('keydown',this.key,true);const A=this.app;
  if(this.song){const s=this.song;let v=s.volume;const i=setInterval(()=>{v-=.08;if(v<=0){s.pause();clearInterval(i)}else s.volume=Math.max(0,v)},40)}
  if(this.sc){this.sc.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)o.geometry.dispose()});if(this.sun.shadow.map)this.sun.shadow.map.dispose();A.renderer.shadowMap.autoUpdate=this.shWas;A.renderer.shadowMap.needsUpdate=true}
  this.ready=false;this.sc=null;this.el.style.transition='opacity .5s';this.el.style.opacity=0;setTimeout(()=>this.el.remove(),520);document.body.classList.remove('cutting');A.cut=null;
  try{const m=A.audio.musicEl;if(m)m.play().catch(()=>{})}catch(e){}if(this.onEnd)this.onEnd()}
 // ---------- tools for the shots
 reset(){setBlack(this,0);for(const o of[this.town,this.rift,this.fall,this.wave,this.ship,this.roof,this.kr.g,this.dock,...this.cars,...this.crates])o.visible=false;for(const k in this.a)this.a[k].off();for(const k in this.props)this.props[k].visible=false;
  SEA.uFront.value=1e5;SEA.uY.value=-.9;SEA.uLow.value=-9;SEA.uAmp.value=.35;SEA.uFoam.value=.45;this.sea.visible=true;this.rainK=0;this.roll=0;this.focus=null;this.wave.userData.u.uH.value=26;this.wave.scale.set(1,1,1);this.kr.g.position.set(0,0,0);this.kr.g.rotation.y=0;this.kr.head.position.set(0,0,0);this.kr.head.visible=true;this.ship.rotation.set(0,0,0);SKY.uSun.value.set(-.25,.1,-1).normalize()}
 mood(a,b,k=0){const A=MOOD[a],Bm=MOOD[b||a],c=(q,p)=>q.set(A[p]).lerp(this._c.set(Bm[p]),k);if(!this._c)this._c=new THREE.Color();const n=p=>lerp(A[p],Bm[p],k);
  c(SKY.uTop.value,'t');c(SKY.uMid.value,'m');c(SKY.uHor.value,'h');c(SKY.uSunC.value,'s');SKY.uStorm.value=n('storm');c(this.hemi.color,'hc');this.hemi.intensity=n('hemi');this.hemi.groundColor.copy(this.hemi.color).multiplyScalar(.42);c(this.sun.color,'lc');this.sunI=n('sun');c(this.sc.fog.color,'h');this.sc.fog.far=SEA.uFar.value=n('fog');this.sc.fog.near=n('fog')*.16;c(SEA.uDeep.value,'deep');c(SEA.uLight.value,'light');this.lit=A.lit.map((v,i)=>lerp(v,Bm.lit[i],k));this.wave.userData.u.uFog.value.copy(SKY.uHor.value);this.wave.userData.u.uFogFar.value=n('fog')*1.2}
 // move the camera from p0,l0 to p1,l1
 dolly(k,p0,p1,l0,l1,f0=50,f1=f0,roll=0){const c=this.cam;c.position.set(lerp(p0[0],p1[0],k),lerp(p0[1],p1[1],k),lerp(p0[2],p1[2],k));this.lookP=[lerp(l0[0],l1[0],k),lerp(l0[1],l1[1],k),lerp(l0[2],l1[2],k)];const asp=innerWidth/innerHeight;c.fov=lerp(f0,f1,k)*(asp<1.2?1.25:1);this.roll=roll}
 snd(n,g=1){try{this.app.audio.play(n,null,g)}catch(e){}}
 boom(k=1){this.shk=Math.max(this.shk,k)}
 fl(k=.8){const e=this.q('.fl');k*=this.calm?.25:1;e.style.transition='none';e.style.opacity=k;void e.offsetWidth;e.style.transition='opacity .45s';e.style.opacity=0}
 drops(n){const d=this.q('.dr');for(let i=0;i<n;i++){const e=document.createElement('i');e.style.cssText=`left:${R()*100}%;top:${R()*90}%;--s:${(.8+R()*R()*5).toFixed(2)}vh;--d:${(1+R()*1.8).toFixed(2)}s`;d.appendChild(e);setTimeout(()=>e.remove(),2900)}}
 bolt(x,z,k=1,y0=0){this.flash=k*(this.calm?.25:1);this.snd('thunder',.8*k);const m=new THREE.MeshBasicMaterial({color:'#f2f8ff',transparent:true,fog:false,side:THREE.DoubleSide}),pts=[];let px=x+(R()-.5)*20,py=130;while(py>y0){pts.push([px,py]);py-=6+R()*8;px+=(x-px)*.25+(R()-.5)*9}pts.push([x,y0]);
  const g=new THREE.Group();for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),q=new THREE.Mesh(new THREE.PlaneGeometry(.7,l+.6),m);q.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,z);q.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2;g.add(q)}g.userData.t=.32;this.boltG.add(g)}
 splash(x,y,z,n=20,s=6,big=1){const f=this.fx,k=this.lo?.4:1;for(let i=0;i<n*k;i++){const a=R()*TAU,q=s*(.3+R()*.7);f.puff(x+(R()-.5)*2*big,y+R()*.6,z+(R()-.5)*2*big,Math.cos(a)*q,s*(.6+R()*1.1),Math.sin(a)*q,R()<.75?'#f4fdff':'#a8e6f4',.8+R()*.8,.5+R()*.8*big,1.5,.75,s*1.5,.5)}}
 // spray thrown off the crest and the foot of the big wave
 waveAt(z,h,dt,amt=1){const w=this.wave,u=w.userData.u;w.visible=true;w.position.set(0,this.waveY||0,z);u.uH.value=h;const f=this.fx,n=(this.lo?14:44)*amt*dt*10;for(let i=0;i<n;i++){const x=(R()-.5)*70;if(R()<.4)f.puff(x,(this.waveY||0)+h*(.9+R()*.12),z+h*.2+R()*2,(R()-.5)*3,1+R()*3,8+R()*9,'#ffffff',1.1,.9+R()*1.3,1.5,.55,9,.4);else f.puff(x,(this.waveY||0)+.4+R()*2,z+2+R()*3,(R()-.5)*8,3+R()*8,6+R()*9,R()<.8?'#f6feff':'#9fe4f2',1,1+R()*1.6,1.7,.7,10,.6)}}
 floatCar(g,x,y,z,t,i,k=1){g.visible=true;g.position.set(x,y+Math.sin(t*3+i*2)*.35,z);g.rotation.set(Math.sin(t*2.3+i)*.4*k,i*1.3+t*.8*k,Math.cos(t*2.7+i*2)*.5*k)}
 // ---------- one frame
 frame(dt){
  if(!this.ready)return;const s=this.song;let t=this.t+dt;if(s&&!s.paused&&s.currentTime>.05&&Math.abs(s.currentTime-t)>.09)t=Math.abs(s.currentTime-t)>.6?s.currentTime:t+(s.currentTime-t)*.15;
  this.tick(t,dt);if(this.ready&&t>=CUT_LEN)this.finish()}
 tick(t,dt){
  const pt=this.t;this.t=t;let i=0;while(i<SHOTS.length-1&&t>=SHOTS[i+1].t)i++;const S=SHOTS[i],end=(SHOTS[i+1]||{t:CUT_LEN}).t,lt=t-S.t,first=i!==this.shot;
  if(first){this.shot=i;this.reset();this.fx.smoke.n=this.fx.add.n=0;if(S.in)S.in.call(this)}
  const was=first?-1:pt-S.t;this.at=(x,fn)=>{if(was<x&&lt>=x)fn()};
  SKY.uT.value=SEA.uT.value=t;this.wave.userData.u.uT.value=t;this.rift.userData.u.uT.value=t;this.fall.userData.u.uT.value=t;
  S.run.call(this,lt,lt/(end-S.t),dt,t);
  // camera shake, roll, and the lights
  const c=this.cam;this.shk=Math.max(0,this.shk-dt*1.5);const q=this.shk*this.shk*(this.calm?.4:1),l=this.lookP;c.position.x+=Math.sin(t*47)*q*.7;c.position.y+=Math.sin(t*53+1)*q*.7;c.up.set(0,1,0);c.lookAt(l[0]+Math.sin(t*31)*q*1.2,l[1]+Math.cos(t*37)*q*1.2,l[2]);if(this.roll)c.rotateZ(this.roll);c.updateProjectionMatrix();c.updateMatrixWorld();
  this.flash=Math.max(0,this.flash-dt*3.2);SKY.uFlash.value=this.flash;this.sun.intensity=this.sunI+this.flash*3;const f=this.focus||l;this.sun.target.position.set(f[0],f[1],f[2]);this.sun.position.set(f[0]-45,f[1]+90,f[2]+55);
  this.sky.position.copy(c.position);this.sea.position.set(Math.round(c.position.x/10)*10,0,Math.round(c.position.z/10)*10);
  for(const g of[...this.boltG.children]){g.userData.t-=dt;g.children[0].material.opacity=clamp(g.userData.t/.2,0,1);if(g.userData.t<=0){this.boltG.remove(g);g.children[0].material.dispose()}}
  if(this.ship.visible)for(const m of this.shipM.userData.sails.children)m.rotation.y=Math.sin(t*2.4+m.position.z)*.07;
  const br=this.flash*.7;for(const k in this.a)this.a[k].step(dt,c,this.lit.map(v=>v+br));
  this.rain.update(c.position,dt,this.rainK,-5,-30,4);this.fx.cam=c;this.fx.update(dt);
  const r=this.app.renderer;r.setRenderTarget(null);r.autoClear=true;c.layers.enableAll();if(!this.lo)r.shadowMap.needsUpdate=true;r.render(this.sc,c)}
 resize(){if(this.cam){this.cam.aspect=innerWidth/innerHeight;this.cam.updateProjectionMatrix()}}
}

const setBlack=(c,k)=>{c.q('.bk').style.opacity=k};
const SHOTS=[
 // 1. low over a calm sea at sunset, towards the town
 {t:0,in(){this.town.visible=true;for(let i=0;i<3;i++){this.cars[i].visible=true;this.cars[i].position.set(i%2?4.4:-4.4,.08,14+i*13);this.cars[i].rotation.set(0,i%2?0:Math.PI,0)}SKY.uSun.value.set(-.5,.12,.9).normalize()},
  run(t,u){this.mood('sunset');setBlack(this,1-sm(t/1.4));this.dolly(sm(u),[-30,2.2,-105],[-9,5.5,-46],[0,4,0],[2,4.5,10],46,42)}},
 // 2. Zach on the sand, watching the sun go down. A last flicker of the rift.
 {t:4.6,in(){this.town.visible=this.rift.visible=true;this.rift.position.set(-34,24,-150);this.rift.scale.setScalar(.8);const z=this.a.zach.at(-2,-.62,-13).view('back');z.ground=-.62},
  run(t,u){this.mood('sunset');const z=this.a.zach,r=this.rift.userData.u;z.idle(t);r.uOpen.value=.02;r.uK.value=(t>2&&t<2.25||t>2.5&&t<2.62||t>3.2)?.9:0;this.at(2,()=>{this.snd('swell',.5);z.kick(-2.5)});this.at(3.2,()=>{this.snd('shock',.6);z.kick(4)});if(t>2.2)z.py=Math.max(0,Math.sin((t-2.2)*9))*Math.max(0,1-(t-2.2))*.5;
   this.dolly(sm(u),[2.2,1.7,-6.4],[1.2,1.3,-7.4],[-8,.6,-60],[-12,4.6,-60],44,40)}},
 // 3. the rift tears open and the sea falls out of it
 {t:9,in(){this.rift.visible=this.fall.visible=true;this.rift.position.set(0,34,-120);this.rift.scale.setScalar(1.35);this.fall.position.set(0,31,-119)},
  run(t,u,dt){this.mood('sunset','rift',sm(t/3));const r=this.rift.userData.u,k=t<.35?out(t/.35)*.25:.25+.75*sm((t-1.3)/2.2);r.uOpen.value=k*.95;r.uK.value=1;this.fall.userData.u.uK.value=inn((t-1.7)/1.1);
   this.at(0,()=>{this.fl(.5);this.snd('boom',.9);this.boom(.9)});this.at(1.3,()=>{this.snd('shock',1);this.boom(.6)});this.at(2.7,()=>{this.snd('wave',.7);this.boom(.8)});SEA.uAmp.value=.35+sm((t-2.6)/1.4)*1.1;
   if(t>2.7)for(let i=0;i<(this.lo?2:6);i++){const a=R()*TAU;this.fx.puff(Math.cos(a)*7,0,-119+Math.sin(a)*7,Math.cos(a)*13,8+R()*12,Math.sin(a)*13,'#eefcff',1.6,4+R()*4,1.6,.6,10,.4)}
   if(R()<.3)this.fx.emit((R()-.5)*22,16+R()*36,-117,(R()-.5)*14,(R()-.5)*10,8,R()<.5?'#8ff4ff':'#d0a0ff',.8,0,1.2,-.5,0,1);
   this.dolly(sm(u),[-16,5,-46],[-8,4,-64],[0,27,-120],[0,23,-120],52,50,.05*Math.sin(t))}},
 // 4. Zach's face
 {t:13.6,in(){this.town.visible=true;const z=this.a.zach.at(0,-.35,-11).view('front');z.ground=-.35;z.kick(9)},
  run(t,u){this.mood('rift');const z=this.a.zach;z.idle(t);this.at(.02,()=>this.snd('pod',.6));if(t<.5){z.py=Math.sin(t/.5*Math.PI)*.9}this.at(.5,()=>z.kick(-9));if(t>1.2){z.sx=1+.03*Math.sin(t*60);z.rz=Math.sin(t*50)*.02}this.flash=.25*(.5+.5*Math.sin(t*9));
   this.dolly(out(u),[.5,.9,-16.2],[.2,.95,-14.1],[0,.75,-11],[0,.75,-11],40,38,.06)}},
 // 5. the sea pulls back; boats and shells left on the wet sand
 {t:15.6,in(){this.town.visible=this.rift.visible=this.fall.visible=true;this.rift.position.set(0,38,-170);this.fall.position.set(0,35,-169);this.rift.scale.setScalar(1.35);this.rift.userData.u.uOpen.value=.95;this.rift.userData.u.uK.value=1;this.fall.userData.u.uK.value=1;this.a.zach.at(3,-.45,-12).view('back').ground=-.45},
  run(t,u){this.mood('rift');SEA.uY.value=lerp(-.9,-3.4,sm(u));SEA.uAmp.value=.7;this.a.zach.idle(t);this.at(.1,()=>this.snd('swell',.8));this.dolly(sm(u),[6,2.6,-3],[5,2,-5.5],[0,3.6,-60],[0,6,-60],50,47)}},
 // 6. silence. A shadow. He turns round.
 {t:18.1,in(){this.town.visible=true;const z=this.a.zach.at(0,-.2,-9).view('front');z.ground=-.2;this.waveY=-3},
  run(t,u,dt){this.mood('rift','storm',sm(t/2.6));const z=this.a.zach,h=4+44*sm(t/3.5);this.waveAt(-62+16*sm(t/3.9),h,dt,.25);SEA.uY.value=-3.4;z.idle(t*.7);
   this.lit=this.lit.map(v=>v*(1-.42*sm((t-.6)/1.8)));this.sunI*=1-.6*sm((t-.6)/1.8);this.hemi.intensity*=1-.35*sm((t-.6)/1.8);
   if(t>1.3)z.view(t<1.5?'side':'back',t<1.5?1:1);this.at(1.3,()=>z.kick(2));this.at(2.2,()=>{z.kick(5);this.snd('gulp',.9)});if(t>2.4)z.rest=.8;
   this.dolly(sm(u),[.3,.6,-3.2],[0,.35,-3.9],[0,1.3,-9],[0,5.2,-20],46,60)}},
 // 7. the wave hits Sunny Sands
 {t:21.9,in(){this.town.visible=true;this.waveY=-1;for(let i=0;i<4;i++){this.cars[i].visible=true}const z=this.a.zach.at(1.5,0,24).view('back');z.ground=0;this.fl(.7);this.boom(1.2);this.snd('boom',1.2);this.snd('wave',1.2);this.rainK=.6},
  run(t,u,dt){this.mood('storm');const z=this.a.zach,zw=-24+t*17;this.waveAt(zw,24,dt,1.2);SEA.uFront.value=zw+4;SEA.uY.value=3.5;SEA.uAmp.value=1.2;this.shk=Math.max(this.shk,.42);
   for(let i=0;i<4;i++){const x=[-4.5,4.3,-3,5][i],z0=4+i*9,k=zw+7-z0;if(k<0){this.cars[i].position.set(x,.08,z0);this.cars[i].rotation.set(0,i%2?0:Math.PI,0)}else this.floatCar(this.cars[i],x+k*.12*(i%2?1:-1),Math.min(15,k*1.1),z0+k*1.02,t*2,i,2.2)}
   this.at(.9,()=>{this.splash(0,6,2,50,16,5);this.snd('splash',1.4);this.boom(1)});this.at(2,()=>{z.view('front');z.kick(-8)});if(t>2)z.run(t,1.6);else z.idle(t*3);if(t>2)z.g.position.z=24+(t-2)*9;this.at(1.5,()=>this.drops(this.lo?8:18));
   this.dolly(sm(u),[-3,2.2,37],[1,3.2,44],[0,8,0],[0,8,14],56,60,.04)}},
 // 8. flat as a pancake, then up and running
 {t:24.7,in(){this.town.visible=true;const z=this.a.zach.at(0,0,60).view('front');z.ground=0;this.rainK=.6;this.cars[1].visible=true},
  run(t,u,dt){this.mood('storm');const z=this.a.zach;this.waveAt(2+t*13,24,dt,.9);SEA.uFront.value=6+t*13;SEA.uY.value=3.5;this.waveY=-1;this.shk=Math.max(this.shk,.15);
   const c=this.cars[1];if(t<.55){c.position.set(0,lerp(9,1.6,inn(t/.55)),lerp(46,60,t/.55));c.rotation.set(t*7,.4,t*5);z.py=0;z.rest=1}else{const k=t-.55;c.position.set(k*7,1.6+k*7-k*k*7,60+k*16);c.rotation.set(4+k*8,.4,3+k*6)}
   this.at(.5,()=>{z.s=.14;z.v=0;z.rest=.14;this.boom(.8);this.snd('clang',1);this.fx.ring(V(0,.1,60),3,'#ffffff',.4);for(let i=0;i<14;i++)this.fx.puff((R()-.5)*2,.3,60+(R()-.5)*2,(R()-.5)*7,1+R()*2,(R()-.5)*7,'#e8dcc8',.7,.6,1.5,.7,2,1)});
   this.at(1.15,()=>{z.rest=1;z.v=16;this.snd('pod',1)});if(t>1.15&&t<1.6){z.py=Math.sin((t-1.15)/.45*Math.PI)*1.6;z.rz=(t-1.15)/.45*TAU}if(t>=1.6){z.run(t,1.8);z.g.position.z=60+(t-1.6)*12}
   this.dolly(sm(u),[1.8,1,66.5],[.8,1.1,69],[0,1.1,60],[0,2.2,60],46,56,-.05)}},
 // 9. the chase: the camera runs backwards down the street in front of him
 {t:26.9,in(){this.town.visible=true;this.rainK=.8;const z=this.a.zach.at(0,0,60).view('front');z.ground=0},
  run(t,u,dt){this.mood('storm');const z=this.a.zach,v=15,p=62+t*v,x=Math.sin(t*2.1)*3.2;z.g.position.set(x,0,p);z.run(t,1.7);z.flip=Math.cos(t*2.1)>0?1:-1;const zw=p-23+Math.sin(t*1.7)*3+t*1.6;this.waveY=-1;this.waveAt(zw,22+Math.sin(t*2)*2,dt,1.1);SEA.uFront.value=zw+3;SEA.uY.value=4;
   for(let i=0;i<Math.min(6,this.cars.length);i++)this.floatCar(this.cars[i],[-8,6,-3,9,2,-10][i],3+((i*37)%9)+Math.sin(t*2+i)*2,zw+3+(i%3)*2.4,t*2,i,1.8);
   for(let i=0;i<8;i++)this.floatCar(this.crates[i],-10+i*2.8,2+((i*53)%14),zw+4+(i%4),t*3,i,3);
   if(R()<dt*9)this.fx.puff(x,.2,p-.6,(R()-.5)*2,1.5,-2,'#e8f6ff',.6,.4,1.5,.7,3,1);this.shk=Math.max(this.shk,.2);
   this.at(1.6,()=>{this.bolt(-40,p-120,1,10);this.drops(6)});this.at(3.4,()=>this.bolt(30,p+20-120,.8,10));this.at(2.4,()=>{z.kick(-7);this.snd('dlWhoosh',.7)});if(t>2.4&&t<3){z.py=Math.sin((t-2.4)/.6*Math.PI)*2.4;z.rz=-(t-2.4)/.6*TAU}
   this.dolly(1,[0,0,0],[x*.35+1.2,1.35+Math.sin(t*3)*.15,p+6.4-u*1],[0,0,0],[x*.7,2.6,p],58,56,Math.sin(t*2.1)*.07)}},
 // 10. side on, through floating cars
 {t:31.4,in(){this.town.visible=true;this.rainK=.8;const z=this.a.zach.at(0,0,100).view('side',1);z.ground=0},
  run(t,u,dt){this.mood('storm');const z=this.a.zach,p=70+t*13,j=k=>{const a=(t-k)/.75;return a>0&&a<1?Math.sin(a*Math.PI):0};z.g.position.set(0,0,p);z.view('side',-1);z.run(t,1.7);const J=j(.7)*3.4+j(2.3)*4.4;if(J>0){z.py=J;z.rz=-(((t-.7)%1.6)/.75)*TAU*(t>2.3?1:0);z.sy=1.12;z.sx=.92}
   for(const k of[.7,2.3])this.at(k,()=>{z.kick(9);this.snd('dlWhoosh',.6)});for(const k of[1.45,3.05])this.at(k,()=>{z.kick(-9);this.splash(0,.2,p,10,4)});
   const zw=p-15+t*1.3;this.waveY=-1;this.waveAt(zw,21,dt,1);SEA.uFront.value=zw+3;SEA.uY.value=3.6;const c=this.cars;for(const[i,k]of[[0,.7],[4,2.3]]){const cz=70+(k+.37)*13;c[i].visible=true;c[i].position.set(0,.55+.3*Math.sin(t*4+i),cz);c[i].rotation.set(.2*Math.sin(t*3),1.5,.25)}
   for(let i=1;i<4;i++)this.floatCar(c[i],-7+i*.8,1.6+i,zw+5+i*1.5,t*2,i,1.6);if(c.length>8)for(let i=6;i<9;i++)this.floatCar(c[i],5.2+(i%2),.4,60+(i-6)*21+t*5,t,i,.5);this.shk=Math.max(this.shk,.16);
   this.at(1.5,()=>this.drops(8));this.dolly(1,[0,0,0],[8.6,2,p+2.2],[0,0,0],[0,2.2,p-1.2],56,56,.05)}},
 // 11. a wall of water, and out of it a ship
 {t:35.8,in(){this.rainK=.9;this.ship.visible=true;this.waveY=-1;const z=this.a.zach.at(0,0,20);z.on=false;z.g.visible=z.sh.visible=false;SEA.uY.value=0;SEA.uLow.value=0},
  run(t,u,dt){this.mood('storm','night',.35);SEA.uAmp.value=1.6;const k=t<1.1?0:out((t-1.1)/2.6);this.waveAt(-6,25*(1-sm((t-1.5)/1.2)),dt,t<1.8?1.5:.2);if(t>2.7)this.wave.visible=false;const S=this.ship;S.position.set(0,1+4.5*Math.sin(clamp((t-1.1)/2.4,0,1)*Math.PI),-34+k*44);S.rotation.set(-.34*Math.cos(clamp((t-1.1)/2.2,0,1)*Math.PI)*(t>1.1?1:0),0,Math.sin(t*2)*.07);
   this.at(.9,()=>this.snd('swell',1));this.at(1.45,()=>{this.fl(.35);this.boom(1.1);this.snd('boom',1.1);this.snd('splash',1.6);this.splash(0,8,2,90,17,6);this.drops(this.lo?8:22);this.bolt(-46,-90,1,0)});this.at(3.3,()=>{this.splash(0,0,20,60,13,5);this.boom(.8);this.snd('splash',1.4)});
   if(t>1.4&&t<3.6)for(let i=0;i<(this.lo?2:7);i++)this.fx.puff((R()-.5)*8,S.position.y+R()*3,S.position.z+13,(R()-.5)*14,4+R()*8,4+R()*6,'#f4fdff',1,1.4,1.7,.7,11,.5);
   this.dolly(sm(u),[-15,1.5,34],[-13,2.6,39],[0,9,-6],[0,9,14],54,56,-.07)}},
 // 12. the captain
 {t:39.7,in(){this.rainK=.9;this.ship.visible=true;SEA.uY.value=0;const c=this.a.cal.at(0,0,0).view('front');c.g.scale.setScalar(1.5);this.props.cal.visible=true;c.kick(-6);const d=this.a.doran.at(0,0,0).view('front');d.g.scale.setScalar(1.35);this.props.doran.visible=true},
  run(t,u,dt){this.mood('night','storm',.4);SEA.uAmp.value=1.5;const S=this.ship,b=Math.sin(t*2.2);S.position.set(0,.6+b*.5,0);S.rotation.set(b*.05,0,Math.sin(t*1.6)*.05);const c=this.a.cal,d=this.a.doran;c.g.position.set(-1,2.5+S.position.y-b*.35,7.6);c.idle(t);this.props.cal.rotation.z=.9+.12*Math.sin(t*3)+(t<.4?-1.6*(1-out(t/.4)):0);
   this.at(.35,()=>{this.snd('dlClash',.55);this.fx.emit(.6,5.6,8,0,0,0,'#ffffff',.35,0,1.6,-2,0,1)});this.at(.3,()=>this.bolt(24,-70,1,0));
   const j=t-1.55;if(j<0){d.g.position.set(1.7,2.5+S.position.y-b*.35,7);d.idle(t)}else{const q=j<.5?j:.5+(j-.5)*.28;d.g.position.set(1.7+q*1.6,3.1+q*6-q*q*3.2,7+q*5);d.rz=-.5+q*.5;d.sy=1.08}
   this.at(1.4,()=>d.kick(9));this.at(1.58,()=>{d.kick(-8);this.snd('dlWhoosh',1)});this.at(2.05,()=>{this.bolt(-14,-60,1.1,0);this.snd('swell',.8)});this.props.doran.rotation.z=j>0?-.6+j*.5:.9;
   if(t<1.45)this.dolly(out(t/1.45),[-3.2,3,13.6],[-2.2,3.3,12.4],[-.9,4.2,7.6],[-.7,4.3,7.6],46,42,.05);else this.dolly(sm((t-1.45)/2.6),[4.6,2.4,17],[7,3.4,17.6],[2,5.2,8],[3.2,7.2,10],52,48,-.1)}},
 // 13. the fight on the flooded hotel roof
 {t:43.8,in(){this.roof.visible=this.ship.visible=true;this.rainK=1;SEA.uY.value=-3.6;const a=this.a;for(const[k,x,z]of[['cal',-3,1],['zach',2.4,1],['jay',-6,-3],['cool',6.4,-2.4],['jam',9.4,2.6]]){a[k].at(x,0,z);a[k].ground=0}a.doran.at(0,9,-2);this.props.cal.visible=this.props.zach.visible=this.props.doran.visible=true;
   a.cal.view('side',1);a.zach.view('side',-1);a.jay.view('side',1);a.cool.view('side',-1);a.jam.view('side',-1)},
  run(t,u,dt){this.mood('night');SEA.uAmp.value=1.1;const a=this.a,S=this.ship,C=a.cal,Z=a.zach,D=a.doran,J=a.jay,K=a.cool,W=a.jam;S.position.set(-24,-3+Math.sin(t*1.4)*.5,-12);S.rotation.set(0,.5,Math.sin(t*1.2)*.05);
   const g=(A,x,z,y=0)=>{A.g.position.set(x,y,z);A.ground=0};
   const clash=(x,y,z,k=1)=>{this.fx.burst(x,y,z,26,8,'#ffe27a',.5,6);this.fx.burst(x,y,z,14,6,'#ffffff',.4,4);this.fx.ring(V(x,y,z),2.4*k,'#ffffff',.3);this.snd('dlClash',.8);this.boom(.5*k);this.fl(.18)};
   // Doran lands
   if(t<.45)g(D,0,-2,lerp(9,0,inn(t/.45)));this.at(.45,()=>{D.kick(-14);this.boom(.8);this.snd('dlBoom',1);this.fx.ring(V(0,.1,-2),4,'#bfe8ff',.5);this.splash(0,.1,-2,18,5)});if(t>=.45)g(D,0,-2);D.idle(t);
   // Cal and Zach cross blades three times
   const beat=[1.05,1.75,2.5];let gap=5.4;for(const b of beat){const q=Math.abs(t-b);gap=Math.min(gap,1.5+Math.min(3.9,q*q*26))}if(t<4){const m=-.3+Math.sin(t*1.4)*.6;g(C,m-gap/2,1);g(Z,m+gap/2,1);C.rz=-.12*(3-gap*.4);Z.rz=.12*(3-gap*.4);C.sy=Z.sy=1+.04*Math.sin(t*12)}
   beat.forEach((b,i)=>this.at(b,()=>{clash(-.3+Math.sin(b*1.4)*.6,1.1,1.2,1+i*.3);C.kick(-7);Z.kick(-7)}));this.props.cal.rotation.z=.6-1.5*Math.max(0,1-Math.abs(((t*1.4)%1)-.5)*3);this.props.zach.rotation.z=.6-1.5*Math.max(0,1-Math.abs(((t*1.4+.1)%1)-.5)*3);
   // behind them: Coolguy15 throws Jay, Jay bounces back
   {const q=(t*.8)%1;J.py=Math.abs(Math.sin(t*5))*.8;J.rz=Math.sin(t*5)*.2;K.py=Math.abs(Math.sin(t*5+1.4))*.7;K.rz=-Math.sin(t*4)*.2;if(t>1.6&&t<2.6){const v=(t-1.6);g(J,-6+v*9,-3,Math.sin(v*Math.PI)*3.4);J.rz=-v*12}else if(t>=2.6)g(J,3,-3);this.at(2.5,()=>{K.kick(-12);this.snd('pan',.8);this.fx.ring(V(5,1,-2.6),2,'#ffd23d',.3)});W.idle(t*2);W.py=Math.abs(Math.sin(t*3))*.3}
   this.at(1.05,()=>this.bolt(20,-90,1,-3));this.at(3.1,()=>this.bolt(-12,-80,.9,-3));this.at(5.3,()=>this.bolt(6,-70,1.2,-3));this.at(6.9,()=>this.bolt(-30,-90,1,-3));
   // the slow motion: Zach and Doran leap at Cal, lightning behind them
   if(t>=4){const r=t-4,q=r<.35?r*1.5:.525+(r-.35)*.16,s=q/1;Z.view('side',-1);D.view('side',-1);g(C,-3.6,1);C.view('side',1);C.rest=.92;g(Z,5-s*7.2,1,Math.sin(clamp(s,0,1)*2.6)*2.3);Z.rz=.35-s*.5;g(D,7-s*8,-.6,Math.sin(clamp(s*.96,0,1)*2.6)*3);D.rz=.5-s*.6;D.ground=0;this.props.zach.rotation.z=2.2-s*2.2;this.props.doran.rotation.z=1.9-s*2;C.rz=.1;this.props.cal.rotation.z=.9;
    this.at(4,()=>{Z.kick(-7);D.kick(-7);this.snd('dlWhoosh',1);K.at(30,0,0);J.at(30,0,0)});this.at(4.4,()=>this.snd('swell',.7))}
   this.at(7.35,()=>{clash(-1.2,1.9,1.2,2);this.snd('dlFinal',1);this.fl(.9);this.boom(1.3)});if(t>7.35){const k=t-7.35;g(Z,-.5+k*10,1,1.2+k*6-k*k*8);Z.rz=-k*14;g(C,-3.6-k*9,1,k*5-k*k*8);C.rz=k*12}
   if(t<.95)this.dolly(out(t/.95),[3,.8,8],[2,1,8.6],[0,4,-2],[0,1.2,-1],54,50,.06);
   else if(t<4){const w=(t-.95)*.34-.5;this.dolly(1,[0,0,0],[Math.sin(w)*9.4,1.7+.4*Math.sin(t),1+Math.cos(w)*8.6],[0,0,0],[0,1.5,0],50,50,Math.sin(t)*.05)}
   else this.dolly(sm((t-4)/3.6),[4.4,.6,8.4],[-4.6,.75,8],[.6,2.6,0],[-.8,2,0],50,44,-.07)}},
 // 14. silence. Under water.
 {t:52,in(){setBlack(this,0);this.kr.g.visible=true;this.kr.g.position.set(0,-46,-52);SEA.uY.value=0;SEA.uAmp.value=.7;SEA.uFoam.value=0;const z=this.a.zach.at(0,-5,-10);z.view('back');this.snd('splash',1.2);this.snd('boom',.6);for(let i=0;i<50;i++)this.fx.puff((R()-.5)*3,-5+R()*3,-10+(R()-.5)*2,(R()-.5)*2,2+R()*5,(R()-.5)*2,'#c8f4ff',2,.2+R()*.3,1.3,.7,-.8,.5)},
  run(t,u,dt){this.mood('deep');const z=this.a.zach;this.shk=0;z.g.position.set(Math.sin(t*.8)*.4,-6-t*1.1,-10);z.rz=Math.sin(t*1.1)*.4+.2;z.sy=1+.04*Math.sin(t*2);const K=this.kr;K.pose([[-26,-8,34,0,30,2.4],[26,-6,34,0,30,2.4],[-17,16,22,-4,40,1.6],[18,16,22,4,40,1.6]],.8,t*.6);
   const o=t<2.1?0:out((t-2.1)/.5)*(1-.9*Math.max(0,1-Math.abs(t-3.5)/.13));K.lid(clamp(o,0,1));K.eye.scale.setScalar(1.12+.03*Math.sin(t*3));K.pup.position.x=t>3.7?.6*sm((t-3.7)/.25):0;K.head.position.y=Math.sin(t)*.6;K.eye.children[0].material.color.setScalar(.35+.95*o);
   this.at(1.2,()=>this.snd('heart',.8));this.at(2.1,()=>{this.snd('kraken',.35);this.snd('dlBoom',.7)});this.at(2.9,()=>this.snd('heart',1));this.at(3.8,()=>this.snd('heart',1.1));this.at(4.4,()=>this.snd('heart',1.2));this.hemi.intensity+=o*.5;
   if(R()<dt*14)this.fx.puff((R()-.5)*20,-22+R()*14,-14-R()*20,0,1.4+R(),0,'#9fe0f4',2.4,.12+R()*.22,1.1,.5,-.2,.3);
   const y=lerp(-6,-37,sm((t-.7)/3.2));this.dolly(1,[0,0,0],[0,y,4-sm((t-3)/2)*8],[0,0,0],[0,lerp(-10,-43,sm((t-.4)/2.4)),-40],50,50,Math.sin(t*.6)*.05)}},
 // 15. the Kraken, and the title
 {t:57,in(){this.kr.g.visible=this.ship.visible=this.dock.visible=true;this.rainK=.9;this.kr.g.position.set(0,0,-62);SEA.uY.value=0;SEA.uFoam.value=.6;this.dock.position.set(0,2,22);this.fl(.9);this.boom(1.4);this.snd('kraken',1.3);this.snd('boom',1.2);this.snd('wave',1);this.splash(0,0,-50,this.lo?20:70,24,12);this.kr.lid(1);this.kr.eye.children[0].material.color.setScalar(1.3);this.drops(this.lo?6:14)},
  run(t,u,dt,T){this.mood('storm','night',.55);SEA.uAmp.value=1.25;const K=this.kr,r=out(t/.9);K.head.position.set(0,-20+27*r+Math.sin(t*1.3)*.8,0);K.head.rotation.z=Math.sin(t*1.1)*.05;K.pose([[-25,8,46,0,20,2.6],[25,8,46,0,20,2.6],[-42,-4,56,-10,10,3],[42,-4,56,10,10,3],[-15,20,27,-3,40,1.8],[16,20,27,3,40,1.8],[-60,-20,60,-30,0,3],[60,-20,60,30,0,3]],out(t/1.1),t,.15*Math.sin(t*2));
   K.pup.position.x=Math.sin(t*1.7)*.5;const S=this.ship;S.position.set(-33,1+Math.sin(t*1.7)*1.1,-26);S.rotation.set(Math.sin(t*1.7)*.12,1.1,.12+Math.sin(t*1.3)*.12);if(t<3)this.shk=Math.max(this.shk,.32*(1-t/3));
   if(R()<dt*20)this.splash((R()-.5)*70,0,-46,3,12,4);this.at(1,()=>this.bolt(-40,-150,1.1,0));this.at(2.3,()=>this.bolt(46,-150,1,0));this.at(4.1,()=>this.bolt(-18,-160,.9,0));
   this.at(.45,()=>{this.q('.ti').classList.add('on');this.boom(1);this.snd('dlBoom',1)});
   const m=this.a.me,j=t-2.4;if(j>0){if(!m.on){m.at(2.1,2,25.8).view('front');m.g.scale.setScalar(1.5);m.ground=2}m.py=j<.45?lerp(15,0,inn(j/.45)):0;if(j<.45){m.sy=1.25;m.sx=.82}else if(j<.5){m.sy=m.sx=1}else m.idle(t);this.at(2.85,()=>{m.kick(-15);this.boom(.6);this.snd('dlBoom',.8);this.snd('splash',.8);this.fx.ring(V(2.1,2.1,25.8),3,'#ffffff',.4);this.splash(2.1,2.1,25.8,16,5)});this.at(3.6,()=>m.kick(8))}
   setBlack(this,sm((T-62.9)/1));this.dolly(sm(t/3.2),[0,3.4,30],[-.6,4,36],[0,14,-40],[0,8.2,-20],58,50,.02*Math.sin(t))}}
];
