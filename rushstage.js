// "Boss Rush": the tools the cutscenes are made with: curves, things that fly and bounce, light from above, sound that stops when a scene stops.
// The scenes themselves: rushopen.js (the ways in) and rushfall.js (the defeats, the Encore). The clock and the camera: rushcut.js.
import * as THREE from 'three';
import {clamp} from './data.js';
export const OY=500,R=Math.random,PI=Math.PI,TAU=PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const ez=u=>{u=clamp(u,0,1);return u*u*(3-2*u)},out=u=>1-Math.pow(1-clamp(u,0,1),3),inn=u=>Math.pow(clamp(u,0,1),2.2),seg=(t,a,b)=>clamp((t-a)/(b-a),0,1),rnd=(a,b)=>a+R()*(b-a);
// how much is left of a bounce that began s seconds ago: 1, then it swings back and dies away
export const bo=(s,f=17,d=6)=>s<0?0:Math.exp(-d*s)*Math.cos(f*s);
// squash (v above 0: flat and wide) and stretch (below 0)
export const sq=(a,v)=>{a.sy*=1-v;a.sx*=1+v*.75};
// ---------------------------------------------------------------- how somebody is posed in a scene. Every frame starts from these values, so a scene only says what is different, and nothing is left over when it is skipped
// r: turned on the picture, sx sy: size, bd: bent, sc: whole size, ps: a pose of rushpose.js, noh: empty hands, lit: how little the dark touches him, gl: light behind him, id: he breathes and bobs, w: the weapon is turned more, img: another picture, tr tg tb: colour
export const AC0={r:0,sx:1,sy:1,bd:0,sc:1,ps:null,noh:0,lit:0,gl:.5,id:1,w:0,img:null,tr:1,tg:1,tb:1,pv:-1,ox:0};
export const acNew=o=>Object.assign({},AC0,o);
const GT=()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.72,'rgba(255,255,255,.55)');g.addColorStop(.86,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)};
let DT=null;
const spotG=()=>{const g=new THREE.ConeGeometry(1,1,26,1,true).translate(0,-.5,0),p=g.attributes.position,k=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const v=p.getY(i)>-.5?1:.16;k[i*3]=k[i*3+1]=k[i*3+2]=v}g.setAttribute('color',new THREE.BufferAttribute(k,3));return g};
const rayG=()=>{const g=new THREE.ConeGeometry(1,1,18,4,true).rotateX(PI).translate(0,.5,0),p=g.attributes.position,k=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)k.fill((1-p.getY(i))**1.3,i*3,i*3+3);g.setAttribute('color',new THREE.BufferAttribute(k,3));return g};
const D0=new THREE.Vector3(),DN=new THREE.Vector3(0,-1,0);
export const rushStage={
 bzLo(){return(this.app.settings||{}).quality==='Low'},
 // how many of something, and whether a stream of n a second drops one in this frame. Fewer on slow devices
 bzNum(n){return Math.max(1,Math.round(n*(this.bzLo()?.4:1)))},
 bzRate(dt,n){return R()<dt*n*(this.bzLo()?.4:1)},
 bzShk(v){this.view.shake=Math.max(this.view.shake,v)},
 // a flash in a scene: never two within .7 s, and not very bright
 bzFl(v=.18){const c=this.bz;if(c.T-(c.flT===undefined?-9:c.flT)<.7)return;c.flT=c.T;c.flash=Math.min(.12,v*.7)},
 // ------------------------------------------------------------------ sound of a scene. It goes through a tap of its own, so that a skip closes it
 bzTap(){const q=this.bz.cut,a=this.audio;if(!q||!a||!a.ctx||!a.sfxG)return null;if(!q.tap){q.tap=a.ctx.createGain();q.tap.connect(a.sfxG)}return q.tap},
 bzSnd(n,v=1){const a=this.audio,t=this.bzTap();if(!t)return;a.busOf=()=>t;try{a.play(n,null,v)}finally{delete a.busOf}},
 bzTone(f,d,v,ty='sine',f1,at=0){const t=this.bzTap();if(t)this.audio.tone(f,d,v,ty,t,f1||null,at)},
 bzNoise(d,a,b,v,ty='lowpass',at=0){const t=this.bzTap();if(t)this.audio.noise(d,a,b,v,ty,t,at)},
 // the song gets quiet under a scene (1: as always)
 bzDuck(v){try{const m=this.audio&&this.audio.musicEl;if(m&&Math.abs(m.volume-v)>.01)m.volume=clamp(v,0,1)}catch(e){}},
 bzHush(){try{this.audio.musicEl.pause()}catch(e){}},
 // ------------------------------------------------------------------ things that fly, turn and bounce. o: m a solid thing or g a picture, p where, v how fast (each a list, +- is the second list), gr, s size, c colours, l how long, b how much it bounces, fl it flutters
 bzThrow(n,o){const q=this.bz.cut;if(!q)return;const B=q.bits||(q.bits=[]),cap=this.bzLo()?64:210;for(let i=this.bzNum(n);i>0&&B.length<cap;i--){const p=o.p,v=o.v,j=o.pj||[0,0,0],w=o.vj||[0,0,0],s=o.s||[.5,1];B.push({m:Array.isArray(o.m)?o.m[R()*o.m.length|0]:o.m,g:Array.isArray(o.g)?o.g[R()*o.g.length|0]:o.g,x:p[0]+rnd(-j[0],j[0]),y:p[1]+rnd(-j[1],j[1]),z:p[2]+rnd(-j[2],j[2]),vx:v[0]+rnd(-w[0],w[0]),vy:v[1]+rnd(-w[1],w[1]),vz:v[2]+rnd(-w[2],w[2]),gr:o.gr===undefined?18:o.gr,s:rnd(s[0],s[1]),k:o.k||1,c:o.c?o.c[R()*o.c.length|0]:undefined,t:0,l:(o.l||2)*rnd(.75,1.2),b:o.b===undefined?.35:o.b,fl:o.fl||0,a:R()*TAU,e:R()*TAU,w:rnd(-1,1)*(o.w===undefined?9:o.w)})}},
 bzBitsRun(dt){const B=this.bz.cut.bits;if(!B)return;const C=this.camera.position,A=this.bz.arena,X=A.hx+2,Z=A.hz+1.6;for(let i=B.length-1;i>=0;i--){const q=B[i];q.t+=dt;if(q.t>q.l){B[i]=B[B.length-1];B.pop();continue}
   if(q.fl){const k=Math.exp(-2.2*dt);q.vx*=k;q.vz*=k;q.vy=Math.max(q.vy-q.gr*dt,-q.fl);q.x+=Math.sin(q.t*3+q.a)*dt*1.3}else q.vy-=q.gr*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const f=q.s*.3;if(q.y<f&&q.vy<0){q.y=f;if(q.fl){q.vy=q.vx=q.vz=q.w=0}else{q.vy*=-q.b;q.vx*=.6;q.vz*=.6;q.w*=.5;if(Math.abs(q.vy)<1)q.vy=q.w=0}}if(Math.abs(q.z)>Z&&q.y<9){q.z=Math.sign(q.z)*Z;q.vz*=-.4}if(Math.abs(q.x)>X&&q.y<9){q.x=Math.sign(q.x)*X;q.vx*=-.4}
   q.a+=q.w*dt;q.e+=q.w*.7*dt;if(Math.hypot(q.x-C.x,q.y+OY-C.y,q.z-C.z)<2.2+q.s)continue;const s=q.s*clamp((q.l-q.t)*4,0,1)*clamp(q.t*14,.2,1);if(q.g)this.bzPut(q.g,q.x,OY+Math.max(q.y,f),q.z,s,q.a);else this.bzM(q.m,q.x,q.y,q.z,q.a,s,s*q.k,s,q.e,0,q.c)}},
 // ------------------------------------------------------------------ light from above: a cone and the place it falls on
 bzSpot(x,z,r,col,a=.2,hx=x,hz=z,h=13){const m=this.bzPool('spt',()=>{const o=new THREE.Mesh(spotG(),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,fog:false}));o.renderOrder=15;return o});D0.set(x-hx,-h,z-hz);const l=D0.length();m.quaternion.setFromUnitVectors(DN,D0.divideScalar(l));m.position.set(hx,OY+h,hz);m.scale.set(r,l,r);m.material.color.set(col).multiplyScalar(a);
  const d=this.bzPool('dsc',()=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:DT||(DT=GT()),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false}));o.renderOrder=1;return o});d.position.set(x,OY+.05,z);d.scale.set(r*1.12,1,r*1.12);d.material.color.set(col).multiplyScalar(Math.min(1,a*1.7));},
 // ------------------------------------------------------------------ clouds and streams
 bzSteamAt(x,y,z,n,o={}){for(let i=this.bzNum(n);i>0;i--){const a=R()*TAU,s=rnd(.3,1)*(o.v||6);this.fx.puff(x+Math.sin(a)*(o.r||.6),OY+y+R()*(o.h||.5),z+Math.cos(a)*(o.r||.6),Math.sin(a)*s,(o.up||2)*rnd(.5,1.2),Math.cos(a)*s,o.c||'#fff6ea',rnd(.8,1.5)*(o.l||1),rnd(.8,1.5)*(o.s||1),1.6,o.a||.5,o.g||0,o.d||1.6)}},
 // everything is pulled to one point
 bzGather(x,y,z,r,C,dt,n,v=2.4){if(!this.bzRate(dt,n))return;const a=R()*TAU,b=rnd(-.9,.9),l=r*rnd(.6,1),q=Math.cos(b),dx=Math.sin(a)*q*l,dy=Math.sin(b)*l,dz=Math.cos(a)*q*l,py=Math.max(.1,y+dy);this.fx.emit(x+dx,OY+py,z+dz,-dx*v,(y-py)*v,-dz*v,C[R()*C.length|0],.9/v*1.05,0,rnd(.3,.75),-.5)},
 // sparks that fly off in all directions; up: how much they rise, fall: how fast they come down again
 bzSparks(x,y,z,n,v,C,o={}){for(let i=this.bzNum(n);i>0;i--){const a=R()*TAU,b=rnd(-.5,1),q=Math.sqrt(Math.max(0,1-b*b)),s=v*rnd(.35,1);this.fx.emit(x,OY+y,z,Math.sin(a)*q*s,b*s+(o.up||0),Math.cos(a)*q*s,C[R()*C.length|0],rnd(.5,1)*(o.l||1),o.g===undefined?9:o.g,rnd(.2,.5)*(o.s||1),-.5,.6)}},
 // a fountain of fire at the edge of the stage
 bzPyro(x,z,C,dt,v=13){for(let i=0;i<2;i++)if(this.bzRate(dt,70))this.fx.emit(x+rnd(-.25,.25),OY+.3,z+rnd(-.25,.25),rnd(-1.4,1.4),v*rnd(.7,1.15),rnd(-1.4,1.4),C[R()*C.length|0],rnd(.7,1.05),11,rnd(.35,.8),-.4)},
 // fireworks
 bzFirework(x,y,z,c,r=7){this.fx.burst(x,OY+y,z,this.bzNum(70),r*1.9,c,1.3,5);this.fx.burst(x,OY+y,z,this.bzNum(24),r,'#ffffff',.8,4);this.bzTone(140,.5,.5,'sine',34);this.bzNoise(.7,1900,120,.5,'lowpass',.02)},
 // a picture that stands on y, as wide as w says: it can be turned like a card
 bzCard3(n,x,y,z,h,w,rot){this.bzPut(n,x,OY+y+h/2,z,h,rot);const m=this.bz.im[n];m.getMatrixAt(m.n-1,M3);M3.scale(D0.set(Math.max(.02,w),1,1));m.setMatrixAt(m.n-1,M3)},
 // somebody comes down heavily
 bzThud(x,z,k=1,c){this.bzShk(.35+.45*k);this.fx.ring(V(x,OY+.25,z),7+5*k,c||'#e8dcc8',.55);this.fx.dust(x,OY+.15,z,this.bzNum(16+14*k),6+4*k);this.bzSnd('slam',.7+.4*k)},
 // little stars round his head
 bzDizzy(x,y,z,r=1.5){const T=this.bz.T;for(let i=0;i<4;i++){const w=T*3.6+i*PI/2;this.bzM('star',x+Math.sin(w)*r,y+.14*Math.sin(w*2),z+Math.cos(w)*r*.8+.5,T*3+i,1)}},
 // thick lines of light that stay: one end, the other end, how thick
 bzRay(x,y,z,dx,dy,dz,w,c){const l=Math.hypot(dx,dy,dz)||1,m=this.bzPool('ray',()=>{const o=new THREE.Mesh(rayG(),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,fog:false}));o.renderOrder=16;return o});m.position.set(x,OY+y,z);m.quaternion.setFromUnitVectors(UP,D0.set(dx/l,dy/l,dz/l));m.scale.set(w,l,w);m.material.color.set(c)},
 // everything a fight will need later is drawn once, far below the floor, while its first scene begins. So no scene has to wait for it
 bzWarm(L){for(const n of L)if(n[0]==='@')this.bzPut(n.slice(1),0,OY-60,0,.01,0);else this.bzM(n,0,-60,0,0,.01);this.bzSpot(0,0,.01,'#000',.01,0,0,.01);this.bzRay(0,-60,0,0,1,0,.01,'#000')},
};
const UP=new THREE.Vector3(0,1,0),M3=new THREE.Matrix4();
