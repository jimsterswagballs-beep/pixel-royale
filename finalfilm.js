// v101: the Final Five, filmed on the real map. The match draws the picture itself (renderWorld), so the island, the weather and the light are exactly
// what they were a second before: nothing here repaints the sky, lights fires or moves the sea. The players in it are stand-ins on a clear patch of ground
// near the storm centre, so a film never shows where anybody really is. While one runs the match stands still for everybody (finale.js).
//  five   6.2 s  a heartbeat and a huge 5 · down out of the sky · one shot of each player · all of them
//  duel   3.9 s  two faces, then both of them walking in under FINAL DUEL
//  crown  4.4 s  the last one standing, and the crown
import * as THREE from 'three';
import * as W from './world.js';
import {clamp,lerp,sm,seg,out,inn,V,TAU,Film} from './film.js';
import {Actor,put} from './cutset.js';
import {artKey,makeWeaponModel} from './shared.js';
const R=Math.random;
export const LEN={five:6.2,duel:3.9,crown:4.4};
const COL={red:['#ff5a2a','#ffd0a0','#8a0f0a'],blue:['#2a8aff','#bfe4ff','#0a1f8a'],green:['#5adf2a','#e4ffb0','#0c5a14']};
const RAD=4.1,ang=i=>-Math.PI/2+i*TAU/5;
const top=L=>{let b=null;for(const e of L)if((e.kills||0)>0&&(!b||e.kills>b.kills))b=e;return b};

// ---- where to film: flat, dry, open ground. A few tries per frame while eight or fewer are left, so nothing stutters.
function rate(x,z){const y=W.H(x,z),w=W.FLOOD.y;if(y<w+1.1)return-1e9;let s=0;
 for(let i=0;i<10;i++){const a=i*TAU/10,c=Math.cos(a),q=Math.sin(a);for(const r of[2.5,5,8.5]){const h=W.H(x+c*r,z+q*r);if(h<w+.35)return-1e9;s-=Math.abs(h-y)*(r<6?5:2);if(Math.abs(W.groundAt(x+c*r,z+q*r,h+6,.6)-h)>.35)return-1e9}
  for(const r of[14,26]){const h=W.H(x+c*r,z+q*r);if(!W.losClear(x,y+1.4,z,x+c*r,Math.max(h,w)+2.2,z+q*r)){if(r===14)s-=9;else s-=2;break}s+=1.2}}
 if(!W.losClear(x,y+1,z,x,y+45,z))s-=60;return s}
export function scout(g,S,n){const c=g.storm;for(let i=0;i<n;i++){const a=R()*TAU,r=Math.sqrt(R())*Math.min(300,Math.max(120,c.r*1.3)),x=c.cx+Math.cos(a)*r,z=c.cz+Math.sin(a)*r,s=rate(x,z)-r*.02;if(s>S.s){S.s=s;S.x=x;S.z=z}}S.n+=n}

let crownG=null;
export function crownMesh(){const g=new THREE.Group(),m=new THREE.MeshLambertMaterial({color:'#ffc93a',emissive:'#8a5200',flatShading:true}),j=['#ff3a5a','#3ac0ff','#5aff8a'].map(c=>new THREE.MeshBasicMaterial({color:c}));put(g,new THREE.CylinderGeometry(.4,.36,.2,20,1,true),Object.assign(m.clone(),{side:THREE.DoubleSide}),0,0,0);put(g,new THREE.TorusGeometry(.38,.035,6,24),m,0,-.1,0,Math.PI/2);for(let i=0;i<7;i++){const a=i/7*TAU,x=Math.cos(a)*.4,z=Math.sin(a)*.4;put(g,new THREE.ConeGeometry(.1,.3,4),m,x,.22,z);put(g,new THREE.SphereGeometry(.045,8,6),m,x,.39,z);put(g,new THREE.OctahedronGeometry(.05),j[i%3],x*1.02,0,z*1.02)}return g}

// ---- the film: stand-ins in the real scene, the real camera, letters and flashes on top
export class MapFilm{
 constructor(game,job,spot){
  this.game=game;this.app=game.app;this.fx=game.fx;this.cam=game.camera;this.J=job;this.calm=!!this.app.settings.reduceFlash;this.o=V(spot.x,W.H(spot.x,spot.z),spot.z);this.fov0=this.cam.fov;this.actors=[];this.shk=0;this.white=0;this.wv=5;this.i=-1;this.pi=-1;this.lines=0;
  Film.prototype.dom.call(this);let x=document.getElementById('filmFx');if(!x){x=document.createElement('div');x.id='filmFx';x.innerHTML='<i class="ln"></i><i class="bk"></i><i class="wh"></i><i class="b1"></i><i class="b2"></i>';this.el.before(x)}this.x=x;const q=c=>x.querySelector(c);this.d={ln:q('.ln'),bk:q('.bk'),wh:q('.wh'),b1:q('.b1'),b2:q('.b2')};x.classList.add('on');this.bars(0);this.black(0);
  this.g=new THREE.Group();game.scene.add(this.g);
  for(const e of job.ents){const a=new Actor(game.scene,artKey(e.char,e.cos));a.arm=new THREE.Group();a.arm.position.set(.5,.72,.14);a.p.add(a.arm);a.e=e;let wi=e.wi;if(!(wi>=0)){const s=(e.inv||[]).find(q=>q&&q.k==='w'&&q.w>0);wi=s?s.w*10+s.r:0}try{const m=makeWeaponModel(wi/10|0,wi%10);m.scale.setScalar(1.35);m.rotation.y=-Math.PI/2;m.position.set(.1,-.02,.05);a.arm.add(m)}catch(err){}this.actors.push(a)}
  this.crown=crownG||(crownG=crownMesh());this.crown.visible=false;this.g.add(this.crown);
  // people in the match are not in the picture
  this.hid=[];for(const e of game.list)if(e.spr&&e.spr.group.visible){e.spr.group.visible=false;this.hid.push(e)}
 }
 end(){this.x.classList.remove('on');this.hush();for(const a of this.actors){this.game.scene.remove(a.g,a.sh);a.m.dispose();a.q.geometry.dispose();a.sh.geometry.dispose();a.sh.material.dispose()}this.g.remove(this.crown);this.game.scene.remove(this.g);this.cam.fov=this.fov0;this.cam.up.set(0,1,0);this.cam.updateProjectionMatrix()}
 say(h,c){return Film.prototype.say.call(this,h,c)}
 hush(){this.el.replaceChildren()}
 snd(n,g=1){try{this.app.audio.play(n,null,g)}catch(e){}}
 bars(k){this.d.b1.style.height=this.d.b2.style.height=(k*9.5)+'vh'}
 black(k){this.d.bk.style.opacity=k}
 flash(k,c='#fff'){this.white=Math.max(this.white,k*(this.calm?.35:1));this.d.wh.style.background=c}
 shake(k){this.shk=Math.max(this.shk,k*(this.calm?.4:1))}
 // everything is told in metres from the middle of the spot; y from the real ground there
 gy(x,z){return Math.max(W.H(this.o.x+x,this.o.z+z),W.FLOOD.y)}
 at(a,x,z,y=0){const h=this.gy(x,z);a.at(this.o.x+x,h+y,this.o.z+z);a.ground=h;a.lx=x;a.lz=z;return a}
 show(i){this.actors.forEach((a,j)=>{const v=i<0||i===j;a.on=v;a.g.visible=a.sh.visible=v})}
 shot(px,py,pz,lx,ly,lz,fov,roll=0){const o=this.o,c=this.cam,x=o.x+px,z=o.z+pz;let y=o.y+py;y=Math.max(y,W.groundAt(x,z,y+.5,.3)+.35,W.FLOOD.y+.3);c.position.set(x,y,z);this.lk=V(o.x+lx,o.y+ly,o.z+lz);c.fov=fov*(c.aspect<1.35?1.22:1);this.roll=roll}
 face(a,dx,dz){const P=a.g.position,c=this.cam.position,cx=c.x-P.x,cz=c.z-P.z,l=Math.hypot(dx,dz)*Math.hypot(cx,cz)||1,dot=(dx*cx+dz*cz)/l,cr=dx*cz-dz*cx;a.view(dot>.8?'front':dot<-.8?'back':'side',cr>0?1:-1)}
 dust(x,z,n,s=3,c='#e8dcc0'){const o=this.o,y=this.gy(x,z)+.15;for(let i=0;i<n;i++){const a=R()*TAU;this.fx.puff(o.x+x+Math.cos(a)*.4,y,o.z+z+Math.sin(a)*.4,Math.cos(a)*s*(.4+R()*.6),.4+R()*1.1,Math.sin(a)*s*(.4+R()*.6),c,.55+R()*.5,.35+R()*.4,2.2,.4,2,1.6)}}
 crownOn(a,t,h=2.02){const P=a.g.position,c=this.crown;c.visible=true;c.position.set(P.x,P.y+h+a.py+Math.sin(t*3)*.04,P.z);c.rotation.set(0,t*1.3,0);c.scale.setScalar(.8)}
 title(txt,sub){const c=COL[this.J.look],n=this.say(sub?'<b></b><small></small>':'<b></b>','ti');n.style.cssText=`--y:13vh;--c:${c[0]};--c2:${c[1]};--c3:${c[2]}`;n.firstChild.textContent=txt;if(sub)n.lastChild.textContent=sub}
 plate(e,side,c,tag){this.hush();const l=this.say('',`nm ${side}`);l.style.setProperty('--c',c);if(tag){const q=document.createElement('em');q.textContent=tag;l.append(q,document.createElement('br'))}l.append(e.name||'?');return l}
 draw(t,dt){
  const J=this.J,L=SH[J.k];let i=0;while(i<L.length-1&&t>=L[i+1].t)i++;const S=L[i],lt=t-S.t,end=(L[i+1]||{t:LEN[J.k]}).t;this.ev=(x,fn)=>{if(this.last<x&&lt>=x)fn()};
  if(i!==this.i){this.i=i;this.last=-1;this.shk=0;this.lines=0;this.crown.visible=false;this.bars(1);if(S.in)S.in(this,J)}
  S.run(this,J,t,clamp(lt/(end-S.t),0,1),dt,lt);this.last=lt;
  const c=this.cam,l=this.lk;this.shk=Math.max(0,this.shk-dt*1.7);const q=this.shk*this.shk;c.up.set(0,1,0);c.position.x+=Math.sin(t*71)*q*.3;c.position.y+=Math.sin(t*83+1)*q*.3;c.lookAt(l.x+Math.sin(t*53)*q*.35,l.y+Math.cos(t*61)*q*.35,l.z);if(this.roll)c.rotateZ(this.roll);c.updateProjectionMatrix();c.updateMatrixWorld();
  this.white=Math.max(0,this.white-dt*this.wv);this.d.wh.style.opacity=Math.min(1,this.white).toFixed(3);this.lines=Math.max(0,this.lines-dt*2.6);this.d.ln.style.opacity=this.calm?0:this.lines.toFixed(3);
  const day=this.game.finLit?this.game.finLit():[1,1,1];for(const a of this.actors)if(a.on)a.step(dt,c,day);
  if(dt>0)this.fx.update(dt)}
}
const ring=(F,J,r=RAD)=>J.ents.forEach((e,i)=>{const q=ang(J.slot[i]);F.at(F.actors[i],Math.cos(q)*r,Math.sin(q)*r)});
const pals=(F,J,t)=>J.ents.forEach((e,i)=>{const a=F.actors[i];a.idle(t+i);F.face(a,-a.lx,-a.lz);a.arm.rotation.z=.2});

const SH={five:[
 {t:0,in(F,J){F.black(1);F.bars(0);ring(F,J);F.show(-1);F.snd('heart',1.4);const n=F.say('','num');n.textContent=J.ents.length;n.style.color=COL[J.look][0];n.style.textShadow=`0 0 .12em ${COL[J.look][0]},0 .02em 0 #000`;F.num=n;F.shot(0,95,70,0,0,0,60)},
  run(F){F.shot(0,95,70,0,0,0,60);F.ev(.42,()=>F.snd('heart',1.6));F.ev(.7,()=>{F.num.classList.add('out');F.snd('horn',.9)})}},
 // out of the sky, down to where they stand
 {t:.92,in(F){F.hush();F.black(0);F.flash(.9);F.snd('jet',.6);F.snd('dlWhoosh',1);F.lines=.9},
  run(F,J,t,u,dt){const k=out(u*1.03),a=lerp(-2.1,.4,k),h=lerp(105,2.6,k),r=lerp(62,10.5,k);F.shot(Math.sin(a)*r,h,Math.cos(a)*r,0,lerp(-4,1.2,k),0,lerp(74,50,k),lerp(.4,0,k));pals(F,J,t);if(u<.6)F.lines=Math.max(F.lines,.55*(1-u));F.ev(1.02,()=>{F.snd('boom',.9);F.shake(.6);J.ents.forEach((e,i)=>{const z=F.actors[i];z.kick(5);F.dust(z.lx,z.lz,7)})})}},
 // one low shot of each player, the island behind them
 {t:2.3,run(F,J,t,u,dt,lt){const n=J.ents.length,D=2.35/n,i=Math.min(n-1,lt/D|0),v=clamp((lt-i*D)/D,0,1);
   if(i!==F.pi){F.pi=i;const e=J.ents[i],lead=e===J.top,l=F.plate(e,i%2?'r':'l',lead?'#ffd23d':COL[J.look][0],e===F.game.me?'You':lead?'Leading':'');const s=document.createElement('small');s.textContent=(e.kills||0)+(e.kills===1?' elimination':' eliminations')+(e.cdef?' · '+e.cdef.name:'');l.append(s);F.show(i);F.flash(.75);F.snd('dlWhoosh',1);F.snd('drum',1.25);F.shake(.4);F.lines=.8;F.crown.visible=false;const a=F.actors[i];a.kick(4.5);F.dust(a.lx,a.lz,9,3.4)}
   const a=F.actors[i],q=ang(J.slot[i]),c=Math.cos(q),s=Math.sin(q),sd=i%2?1:-1,w=out(v*2.6),off=sd*lerp(3.2,1.02,w)+sd*v*.28,d=lerp(2.5,3.0,w)-v*.25,b=F.gy(a.lx,a.lz)-F.o.y;
   F.shot(c*(RAD-d)-s*off,b+lerp(.5,.66,v),s*(RAD-d)+c*off,c*RAD-s*sd*.62,b+1.24,s*RAD+c*sd*.62,lerp(58,53,v),-sd*lerp(.16,.05,w));a.idle(t*1.6);a.view('front',sd>0?-1:1);a.arm.rotation.z=.22+.05*Math.sin(t*6);if(J.top===a.e)F.crownOn(a,t)}},
 // all of them
 {t:4.65,in(F,J){F.hush();F.show(-1);F.flash(.8);F.snd('boom',1.2);F.snd('horn',.8);F.shake(.7);F.lines=.7;F.title(J.ents.length===5?'Final Five':'Final '+J.ents.length,J.sub);F.actors.forEach(a=>a.kick(4))},
  run(F,J,t,u,dt){const a=lerp(.85,1.6,sm(u)),r=lerp(9.6,11.4,u);F.shot(Math.sin(a)*r,lerp(1.1,2.2,u),Math.cos(a)*r,0,lerp(2.5,2.9,u),0,lerp(56,52,u),lerp(-.05,.03,u));pals(F,J,t);if(J.top)F.crownOn(F.actors[J.ents.indexOf(J.top)],t);
   F.ev(1.2,()=>{for(const e of F.el.children)e.classList.add('out');F.snd('dlFinal',.7)});if(u>.9)F.white=Math.max(F.white,(u-.9)*10)}}],

duel:[
 {t:0,in(F,J){F.flash(1);F.snd('dlStart',1);F.snd('drum',1.3)},run:(F,J,t,u,dt)=>face(F,J,0,t,u)},
 {t:.95,in(F){F.flash(.8);F.snd('dlWhoosh',1);F.snd('drum',1.4)},run:(F,J,t,u,dt)=>face(F,J,1,t,u)},
 {t:1.9,in(F,J){F.hush();F.show(-1);F.flash(.8);F.shake(.8);F.lines=.8;F.snd('boom',1.3);F.snd('dlDraw',1);F.title('Final Duel')},
  run(F,J,t,u,dt){const k=sm(u),x=lerp(5.2,2.6,k);[0,1].forEach(i=>{const a=F.actors[i],s=i?1:-1;F.at(a,s*x,0);F.face(a,-s,0);a.run(t,.62,.32);a.arm.rotation.z=.12;if(J.top===a.e)F.crownOn(a,t);if(R()<dt*9)F.dust(s*x,0,1,1.2)});F.shot(lerp(-1.2,.8,k),lerp(.75,1,k),lerp(8.6,6.8,k),0,lerp(1.9,1.7,k),0,lerp(56,50,k),lerp(.05,-.03,k));
   F.ev(1.72,()=>{for(const e of F.el.children)e.classList.add('out');F.flash(.9);F.snd('dlClash',1.3);F.snd('dlBoom',1);F.shake(1);F.lines=1});if(u>.93)F.white=Math.max(F.white,(u-.93)*14)}}],

crown:[
 {t:0,in(F,J){F.flash(1);F.show(-1);F.snd('dlBoom',.9);F.snd('swell',1)},
  run(F,J,t,u,dt){const k=sm(u);row(F,J,t,'back');F.shot(lerp(-1.4,0,k),lerp(.75,1.2,k),lerp(6.2,7.6,k),0,lerp(1.6,2.1,k),0,lerp(46,54,k));if(u>.88)F.white=Math.max(F.white,(u-.88)*8)}},
 {t:1.5,in(F){F.flash(1,'#fff2d0');F.wv=2;F.snd('dlPiano',.7)},
  run(F,J,t,u,dt){const k=sm(u),w=F.actors[0],a=lerp(2.5,.3,k),r=lerp(7.6,4.9,k),c=F.crown,d=out(seg(u,.1,.6));row(F,J,t,'cam');F.shot(Math.sin(a)*r,lerp(.6,1.1,k),Math.cos(a)*r,0,lerp(1.8,1.6,k),0,lerp(54,45,k));
   const P=w.g.position;c.visible=true;c.position.set(P.x,P.y+lerp(8,2.0,d)+w.py,P.z);c.rotation.set(0,t*1.6*(1-d*.85),0);c.scale.setScalar(1.3);if(d<.98)for(let i=0;i<2;i++)F.fx.emit(P.x+(R()-.5)*.9,c.position.y+(R()-.2)*.6,P.z+(R()-.5)*.9,0,.3,0,'#ffe27a',.8,.4,.09,0,0,1);
   F.ev(1.72,()=>{w.kick(3.6);w.happy=1;F.snd('chest',1.1);F.snd('bell',.8);F.shake(.25);for(const q of['#ffe27a','#ffffff','#ffd23d'])F.fx.burst(P.x,P.y+2.2,P.z,30,4.5,q,1.1,3);F.dust(0,0,10,3)});if(w.happy)w.arm.rotation.z=lerp(.2,1.5,out(seg(u,.62,.78)));
   if(u>.5&&R()<dt*70)F.fx.emit(P.x+(R()-.5)*8,P.y+3.5+R()*2.5,P.z+(R()-.5)*7,(R()-.5)*.8,-.9-R(),(R()-.5)*.8,['#ffd23d','#ff7ab8','#7fe0ff','#8aff9a'][R()*4|0],2.4,.2,.1,0,.4,1);
   F.ev(1.9,()=>{const e=w.e,l=F.plate({name:e===F.game.me?'You win!':e.name},'l','#ffd23d',J.team?'Last squad standing':'Last one standing');l.style.bottom='12vh'});if(u>.94)F.white=Math.max(F.white,(u-.94)*16)}}]};
function row(F,J,t,v){J.ents.forEach((e,i)=>{const a=F.actors[i],o=i?((i+1)>>1)*(i%2?1:-1):0;F.at(a,o*1.75,i?-.5:0);a.idle(t+i);if(v==='back')a.view('back',1);else F.face(a,0,1);if(!a.happy)a.arm.rotation.z=.2})}
function face(F,J,i,t,u){const a=F.actors[i],s=i?1:-1,k=out(u*1.8);if(F.pi!==i){F.pi=i;const e=J.ents[i],l=F.plate(e,i?'r':'l',i?'#ff7a96':COL[J.look][0],e===F.game.me?'You':'');const q=document.createElement('small');q.textContent=(e.kills||0)+(e.kills===1?' elimination':' eliminations');l.append(q);a.kick(4);F.show(i);F.lines=.9;F.shake(.4)}
 F.at(a,0,0);a.idle(t*1.4);F.shot(s*lerp(-3.2,-1.1,k)-s*u*.2,lerp(.55,.75,u),lerp(2.4,2.9,k),s*-.55,1.24,0,lerp(60,50,k),s*lerp(.18,.06,k));a.view('front',i?-1:1);a.arm.rotation.z=.25+.04*Math.sin(t*7);if(J.top===a.e)F.crownOn(a,t)}
export function prepJob(J){J.top=top(J.ents);J.slot=J.ents.map((_,i)=>Math.round(i*5/J.ents.length)%5);return J}
