// v133 "Boss Rush": what the newer attacks look like: low walls, lines of light, slices of the floor, pulls, floods, darkness, presses, copies.
import * as THREE from 'three';
import {cg3Look} from './rushcg3.js';
import {clamp,lerp} from './data.js';
import {crispMat} from './shared.js';
import * as A from './rushart.js';
import {WHO} from './rushboss.js';
import {SH} from './rushsim.js';
import {decalM} from './rushvis.js';
import {rushSolid} from './rushsolid.js';
import {rushJuice} from './rushjuice.js';
import {zachLook,BIG} from './rushzach.js';
import {doomLook} from './rushdoom.js';
import {cgLook} from './rushcg17.js';
import {cg2Look} from './rushcg2.js';
import {rushCard} from './rushcard.js';
const OY=500,R=Math.random,PI=Math.PI,TAU=PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z),E0=new THREE.Euler();
const mat=(c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:c,toneMapped:false,fog:false},o)),dec=()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),decalM());m.renderOrder=2;return m};
const canT=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const ECH={ring:'bao',dish:'bao',fan:'ucg',sniper:'ucg',rollers:'ucg',prison:'fung0',krain:'ezach',sauce:'fella',spirits:'will',pinball:'jackson',pizza:'mason'};
export const rushFx={
 bzPutF(g,x,y,z,s,rot){this.bzPut(g,x,y,z,s,rot||0)},
 bzGl(x,y,z,s,c,k=1){const a=this.bz.arena;if(a)a.glow.put(x,y,z,s,c,k)},
 // the events of the newer attacks
 onBz2(ev){const c=this.bz,fx=this.fx,au=this.audio,me=this.me,T=c.T,at=(x,z,y=1)=>V(x,OY+y,z),e=ev.i!==undefined?this.ents.get(ev.i):null,mine=e===me,near=(x,z)=>{let b=null,d=9;for(const q of c.B){const l=Math.hypot(q.x-x,q.z-z);if(l<d){d=l;b=q}}return b},shk=v=>{this.view.shake=Math.max(this.view.shake,v)};switch(ev.a){
  case'lw':c.L.push({x:ev.x,z:ev.z,w:ev.w,v:ev.v,r:ev.r,h:ev.h,l:ev.l,d:ev.d,c:ev.c,u:ev.u,t0:T});au.play(ev.u==='pipe'?'slam':'swell',at(ev.x,ev.z),.7);break;
  case'ln':c.E.push({x0:ev.x,z0:ev.z,x1:ev.x1,z1:ev.z1,t0:T+ev.wn,end:T+ev.wn+ev.l,s:T,d:ev.d,c:ev.c,g:ev.g,bi:ev.bi,bj:ev.bj,r:ev.r,h:ev.h});if(!(c.zsT>T)){c.zsT=T+.3;au.play('zapp',at(ev.x,ev.z),.7)}break;
  case'pl':c.U.push({x:ev.x,z:ev.z,r:ev.r,f:ev.f,t0:T,end:T+ev.l,c:ev.c});au.play('swell',at(ev.x,ev.z),1);break;
  case'sg':{const w={x:ev.x,z:ev.z,w:ev.w,r:ev.r,hf:ev.hf,d:ev.d,c:ev.c,t0:T,b:ev.st?null:near(ev.x,ev.z)};c.C.push(w);au.play('click',at(ev.x,ev.z),1.2);break}
  case'sw':if(ev.r===14&&ev.big)this.bzSteam(ev);c.F.push({k:'swg',x:ev.x,z:ev.z,w:ev.w,r:ev.r,hf:ev.hf,c:ev.c,t:T,rv:ev.st===1,big:ev.big});au.play(ev.bat?'clang':'whoosh',at(ev.x,ev.z),ev.bat?.8:1);for(let i=0;i<14;i++){const a=ev.w+(i/13*2-1)*ev.hf,l=ev.r*(.6+R()*.4);fx.emit(ev.x+Math.sin(a)*l,OY+1.2+R(),ev.z+Math.cos(a)*l,Math.sin(a)*6,2+R()*3,Math.cos(a)*6,i%2?ev.c:'#fff6d0',.35,5,.4)}shk(.25);break;
  case'bk':if(ev.c==='#f9e84c'&&c.bi===4)(c.V||(c.V=[])).push({k:'sl',t:T,d:.6,x0:ev.x,z0:ev.z,x1:ev.x1,z1:ev.z1});fx.burst(ev.x,OY+2,ev.z,24,7,ev.c||'#fff',.5,1);fx.burst(ev.x1,OY+2,ev.z1,24,7,ev.c||'#fff',.5,1);fx.ring(at(ev.x1,ev.z1),4,ev.c||'#fff',.4);fx.tracer(at(ev.x,ev.z,2),at(ev.x1,ev.z1,2),ev.c||'#fff',.35,.25);{const b=near(ev.x,ev.z);if(b&&this.role==='client'){b.x=b.gx=ev.x1;b.z=b.gz=ev.z1}}au.play('whoosh',at(ev.x1,ev.z1),1);break;
  case'nm':this.bzBan(ev.s,ev.c);this.bzBigPose(ev.s);break;
  case'chr':c.cheer=T+ev.d;au.play('win',null,.45);break;
  case'sf':c.sf={L:ev.L,t0:T,end:T+ev.d};au.play('swell',null,1);break;
  case'dk':c.dkS=T;c.dkE=T+ev.d;au.play('zapp',null,.9);break;
  case'fl':c.fl={t0:T,w:ev.w,end:T+ev.w+ev.l,no:ev.no};au.play('swell',null,1);for(const q of c.arena.pads)if(!ev.no||!ev.no.includes(c.arena.pads.indexOf(q)))fx.ring(at(q.x,q.z,.5),5,'#8dff5a',1);break;
  case'prs':case'rul':c.F.push({k:ev.a,x:ev.x,r:ev.r,t:T});if(!(c.psT>T)){c.psT=T+.05;au.play('slam',at(ev.x,0),1);shk(.55)}for(let i=0;i<7;i++)fx.dust(ev.x,OY+.1,(i/6*2-1)*c.arena.hz,3,4);break;
  case'cut':c.F.push({k:'cut',x:ev.x,z:ev.z,w:ev.w,t:T,l:ev.l||52});au.play('whoosh',at(ev.x+Math.sin(ev.w)*26,ev.z+Math.cos(ev.w)*26),.9);break;
  case'gz':if(c.bi===4&&ev.c===BIG||this.bzDoomEv(ev)||this.bzCgBig(ev)||this.bzCg2Big(ev))break;if(ev.c==='#ffd34a')c.F.push({k:'fry',x:ev.x,z:ev.z,w:ev.w,r:ev.r,t:T,l:ev.l,lf:.55});else{c.F.push({k:'gz',x:ev.x,z:ev.z,w:ev.w,r:ev.r||1,t:T,l:ev.l||46,c:ev.c||'#ff1c3a',th:ev.c?1:2});if(ev.q&&c.bi===8&&ev.l===42)c.F.push({k:'burn',x:ev.x,z:ev.z,w:ev.w,t:T,l:ev.l,lf:.6})}if(!ev.q){au.play('expl',at(ev.x,ev.z),.7);shk(.4)}else if(!(c.gzT>T)){c.gzT=T+.07;au.play('zapp',at(ev.x+Math.sin(ev.w)*(ev.l||46)/2,ev.z+Math.cos(ev.w)*(ev.l||46)/2),.9);shk(.2)}break;
  case'bfc':{const b=c.B[ev.b];if(b){c.F.push({k:'bfc',b,t:T});au.play('titan',at(b.x,b.z),.6);this.bzBan('Black Flash. Parry it','#ff3a56')}break}
  case'bfp':if(e){this.bzBig('Countered','He is stunned',1.4,'#ffd23d');fx.explosion(V(e.rpos.x,OY+1.5,e.rpos.z),5,'#ffe08a');c.smo=.3;shk(1)}break;
  case'bfh':if(e){c.inv=T+(mine?.34:.12);c.smo=.22;shk(mine?1.4:.5);const p=e.rpos;au.play('expl',null,1);for(let i=0;i<9;i++){const a=R()*TAU;fx.tracer(V(p.x,p.y+1,p.z),V(p.x+Math.sin(a)*5,p.y+1+(R()-.3)*4,p.z+Math.cos(a)*5),i%2?'#ff1738':'#1a0208',.24,.35)}fx.ring(V(p.x,p.y+1,p.z),6,'#ff1738',.4)}break;
  case'orb':c.orbs={b:ev.b,n:ev.n,t0:T,end:T+ev.d,g:ev.g,gp:ev.gp};break;
  case'rl':{const b=c.B[ev.b];if(b)c.N.push({x:b.x,y:6.6,z:b.z,v:'RELOADING',t:T,good:1,m:true});au.play('click',null,1.4);break}
  case'wl':c.wl={x:ev.x,z:ev.z,t0:T,end:T+ev.l};break;
  case'sh3':{const o=c.s3;if(!ev.L.length){c.s3=null;au.play('zapp',null,.8);break}c.s3={L:ev.L,P:o?o.L:ev.L,t0:T,d:ev.d};au.play('whoosh',null,.6);break}
  case'ech':{const b=c.B[0],g=ECH[ev.u];if(b&&g)c.F.push({k:'ech',b,g,t:T});break}
  case'tr':if(e){e.bz.trT=T+ev.d;au.play('squeak',mine?null:e.rpos,1);if(mine)this.bzBig('Trapped','',1.1,'#7af0ff')}break;
  case'ctr':this.bzBig(e?'Home run':'',e?e.name+' hit it back':'',1.7,'#ffe25a');c.cheer=T+5;au.play('clang',null,1.2);au.play('win',null,.7);shk(1);break;
  case'ult':this.bzCutEnd();this.bzWipe();c.dth=0;c.fin=0;c.st='fight';c.t=0;c.dlg=null;c.ultD=1;c.ult=1;if(ev.r){this.bzPrep();this.bzPlace()}for(const b of c.B){b.dead=0;b.hp=1;b.inv=1;b.mode=b.fn=b.jx=null;b.cd=99;if(this.role!=='client')this.bzAtt('ult').call(this,b)}for(const q of this.list)q.bz.inv=2;this.bzPanelOff();this.bzSong('ult');this.bzLarp();au.play('titan',null,1);break;
  case'sec':this.bzWipe();c.lone=0;c.mpT=99;this.bzCutStart('sec');au.play('lose',null,.6);try{this.audio.musicEl.pause()}catch(q){}break;
  case'crk':if(e){const p=e.rpos,x=p.x-Math.sin(ev.y)*6,z=p.z-Math.cos(ev.y)*6;c.N.push({x,y:2.8,z,v:'CRACK!',t:T,cr:1,m:mine});fx.burst(x,OY+1.4,z,14,8,'#fff1a0',.35,3);au.play('head',mine?null:p,.8);if(mine)shk(.18)}break;
  case'od':if(e){const p=V(e.rpos.x,e.rpos.y+1,e.rpos.z);e.bz.adOd=3;fx.ring(p,8,'#ff9ad5',.6);fx.burst(p.x,p.y,p.z,36,9,'#ffd6f2',.7,2);au.play('titan',mine?null:p,.6);if(mine)this.bzBig('OVERDRIVE','',1.2,'#ff9ad5')}break;
  default:this.onBzParty(ev)}},
 bzWipe2(c){c.V=[];c.L=[];c.E=[];c.U=[];c.C=[];c.F=[];c.sp=[];c.cn=null;c.gkE=0;c.ck=c.pc=null;c.sf=c.fl=c.orbs=c.s3=c.wl=null;c.pt=null;c.light=0;c.bump=null;c.wind=null;for(const b of c.B)b.crT=0;c.dkE=0;c.ult=0;for(const e of this.list)if(e.bz)e.bz.trT=0},
 // a mark on the floor. m: 0 circle, 1 lane, 2 puddle, 3 swirl, 4 slice, 5 the whole floor
 bzMark(m,x,z,sx,sy,w,col,k,q=1,a=1,y=.05){const o=this.bzPool('w',dec),u=o.material.uniforms;u.m.value=m;u.c.value.set(col);u.k.value=k;u.t.value=this.t;u.q.value=q;u.a.value=a;o.position.set(x,OY+y,z);E0.set(-PI/2,w+PI,0,'YXZ');o.quaternion.setFromEuler(E0);o.scale.set(sx,sy,1);return o},
 bzFxVis(dt){const c=this.bz,T=c.T,t=this.t,fx=this.fx,a=c.arena,X=a.hx,Z=a.hz;for(const L of[c.L,c.E,c.U,c.C,c.F])for(let i=L.length-1;i>=0;i--){const q=L[i];if(L===c.L?(T-q.t0)*q.v>q.l:L===c.F?T-q.t>(q.lf?q.lf:q.k==='bfc'?1.25:q.k==='prs'||q.k==='rul'?.75:q.k==='ech'?.55:.34):T>(q.end||q.t0+q.d))L.splice(i,1)}
  // darkness: a blackout, or a scene that starts in the dark
  if(c.st!=='cut'){const w=c.dkE>T?Math.min(1,(T-c.dkS)*5,(c.dkE-T)*2):0;c.dkK=lerp(c.dkK||0,w*.93,Math.min(1,dt*14))}
  a.dim(Math.max((c.dkK||0)*.93,(c.gdk||0)*.8));
  for(const s of c.L){const l=(T-s.t0)*s.v,x=s.x+Math.sin(s.w)*l,z=s.z+Math.cos(s.w)*l;if(s.u==='pipe'||s.u==='saus'){const f=s.u==='saus',h=f?.72:.5;this.bzM(f?'rsaus':'rpipe',x,h,z,s.w,s.r,h,h,l/h);this.bzShad(x,z,f?1.3:.01);this.bzGl(x,h,z,h*3.4,s.c,.35);if(R()<dt*20)fx.dust(x+(R()-.5)*s.r,OY+.1,z+(R()-.5)*s.r,1,2)}
    else{const m=this.bzPool('lwg',()=>new THREE.Mesh(new THREE.BoxGeometry(2,1,1).translate(0,.5,0),wallM()));m.material.uniforms.c.value.set(s.c);m.material.uniforms.a.value=1;m.position.set(x,OY,z);m.rotation.y=s.w;m.scale.set(s.r,s.h,.5);for(let i=0;i<4;i++)this.bzGl(x+Math.cos(s.w)*(i-1.5)*s.r*.5,.5,z-Math.sin(s.w)*(i-1.5)*s.r*.5,2,s.c,.3)}
    this.bzMark(0,x+Math.sin(s.w)*1.2,z+Math.cos(s.w)*1.2,s.r*2,2.4,s.w,s.c,0,1,.5)}
  for(const s of c.E){if(s.g==='glass'){this.bzGlass(s);continue}const b=s.bi!==undefined&&c.B[s.bi],u=b&&c.B[s.bj],x0=b?b.x:s.x0,z0=b?b.z:s.z0,x1=u?u.x:s.x1,z1=u?u.z:s.z1;this.bzBeam(x0,z0,x1,z1,T>s.t0?.3:.06,s.c,T>s.t0);if(s.g==='minion'){const on=clamp((T-s.t0)*5,0,1)*clamp((s.end-T)*4,0,1),L=Math.hypot(x1-x0,z1-z0),n=Math.floor(L/1.5),p=this.camera.position;if(on>0)for(let i=0;i<n;i++){const q=(i+.5)/n,X=lerp(x0,x1,q),Z=lerp(z0,z1,q);if(Math.hypot(p.x-X,p.z-Z)>4)this.bzM('flame',X,0,Z,i+t,1,on*(.72+.16*Math.sin(t*10+i*2.3)))}}if(s.g)for(const[x,z]of[[x0,z0],[x1,z1]])this.bzPut(s.g,x,OY+1.3+.2*Math.sin(t*3+x),z,2.2,0,s.c,.8)}
  for(const w of c.U){const k=clamp((T-w.t0)*3,0,1)*clamp((w.end-T)*3,0,1),r=Math.min(w.r,a.round?X:Z);this.bzMark(3,w.x,w.z,r*2,r*2,0,w.c,k,1,k);if(R()<dt*60){const q=R()*TAU,l=2+R()*r;fx.emit(w.x+Math.sin(q)*l,OY+.4+R(),w.z+Math.cos(q)*l,-Math.sin(q)*7-Math.cos(q)*5,.5,-Math.cos(q)*7+Math.sin(q)*5,w.c,.5,0,.35)}}
  for(const w of c.C){const b=w.b,x=b?b.x:w.x,z=b?b.z:w.z,y=b?b.yaw:w.w;if(w.r>20&&c.bi===8)this.bzBlackSun(x,z,clamp((T-w.t0)/w.d,0,1),0);if(w.r===14)this.bzLids(x,z,y,clamp((T-w.t0)/w.d,0,1),0,dt);this.bzMark(4,x,z,w.r*2,w.r*2,y,w.c,clamp((T-w.t0)/w.d,0,1),w.hf)}
  this.bzPartyVis(dt);this.bzSolidFx(dt);this.bzZachBig(dt);this.bzDoomSun(dt);
  if(c.sf){const k=clamp((T-c.sf.t0)/(c.sf.end-c.sf.t0),0,1);if(T>c.sf.end){c.sf=null;for(let i=0;i<70;i++)fx.puff((R()-.5)*X*2,OY+.3,(R()-.5)*Z*2,0,5+R()*6,0,'#fff4e4',4,2,1.2,.6,0,.4);fx.ring(V(0,OY+1,0),X,'#ffcf5a',.6);this.audio.play('expl',null,1);this.view.shake=Math.max(this.view.shake,.8)}else{this.bzMark(5,0,0,X*2,Z*2,0,'#ff4a2a',k,X,1,.035);for(const[x,z,r]of c.sf.L){this.bzM('plate',x,.07,z,0,r,1,r);this.bzGl(x,.6,z,r*1.5,'#8dffb0',.4+.2*Math.sin(t*9));this.bzMark(0,x,z,r*2.3,r*2.3,0,'#8dffb0',0,1,1,.13)}if(R()<dt*40*k)fx.puff((R()-.5)*X*2,OY+.2,(R()-.5)*Z*2,0,2,0,'#ffd8b0',2,1.6,1,.4,0,.4)}}
  if(c.fl){const f=c.fl,k=clamp((T-f.t0)/f.w,0,1),up=clamp((T-f.t0-f.w+.35)*2.4,0,1)*clamp((f.end-T)*2.4,0,1);if(T>f.end)c.fl=null;else{if(up<=0)this.bzMark(0,0,0,X*2,X*2,0,'#7adf3a',k,1,.9);else{const m=this.bzPool('goop',()=>new THREE.Mesh(new THREE.PlaneGeometry(1,1,1,1).rotateX(-PI/2),goopM()));m.material.uniforms.t.value=t;m.position.set(0,OY-.1+up*.5,0);m.scale.set(X*2.1,1,X*2.1);if(R()<dt*30){const q=R()*TAU,l=Math.sqrt(R())*X;fx.emit(Math.sin(q)*l,OY+.5,Math.cos(q)*l,0,2+R()*2,0,'#c8ff7a',.6,5,.5)}}for(const q of a.pads){if(f.no&&f.no.includes(a.pads.indexOf(q)))continue;this.bzGl(q.x,1.4,q.z,4.4,'#eaffd0',.5+.3*Math.sin(t*10));for(let i=0;i<2;i++)this.bzMark(0,q.x,q.z,q.r*2.6+i*.6,q.r*2.6+i*.6,0,'#ffffff',0,1,.9,.09)}}}
  if(c.orbs&&!c.orbs.g){const o=c.orbs,b=c.B[o.b];if(T>o.end+.1||!b||b.hp<=0)c.orbs=null;else for(let k=0;k<o.n;k++){const w=k*TAU/o.n+(T-o.t0)*2.6;this.bzPut('bubble',b.x+Math.sin(w)*3.6,OY+1.2,b.z+Math.cos(w)*3.6,1.7*clamp((T-o.t0)*3,0,1),0,'#9dffb0',.6);this.bzGl(b.x+Math.sin(w)*3.6,1.2,b.z+Math.cos(w)*3.6,1.7,'#9dffb0',.5)}}
  if(c.wl){const w=c.wl,k=clamp((T-w.t0)*3,0,1)*(T>w.end-.2?1+(T-w.end+.2)*4:1);if(T>w.end)c.wl=null;else{const m=this.bzPool('well',()=>new THREE.Mesh(new THREE.SphereGeometry(1,26,18),mat('#07030c')));m.position.set(w.x,OY+1.8,w.z);m.scale.setScalar(1.35*k);this.bzGl(w.x,1.8,w.z,5*k,'#8a3aff',.9);const r=this.bzPool('wring',()=>new THREE.Mesh(new THREE.TorusGeometry(1,.05,8,40),mat('#c89aff')));r.position.copy(m.position);r.rotation.set(1.25,t*2,0);r.scale.setScalar(2.2*k)}}
  // two of these three are not him
  if(c.s3){const s=c.s3,u=clamp((T-s.t0)/s.d,0,1),k=u*u*(3-2*u);for(const i of[1,2]){const x=lerp(s.P[i][0],s.L[i][0],k),z=lerp(s.P[i][1],s.L[i][1],k);this.bzPut('doom'+((t*8|0)%2),x,OY+3.6+.3*Math.sin(t*2+i*2),z,5.7,0,'#ff1c3a',1.3);this.bzGl(x,3,z,5,'#2a5bff',.35)}const x=lerp(s.P[0][0],s.L[0][0],k),z=lerp(s.P[0][1],s.L[0][1],k);c.s3p=[x,z];this.bzGl(x,1,z,3.6+Math.sin(t*20),'#ff1c3a',.95)}else c.s3p=null;
  for(const f of c.F){const u=T-f.t;if(f.lf){this.bzZachF(f,u)||this.bzDoomF(f,u)||this.bzCgF(f,u/f.lf)||this.bzCg2F(f,u/f.lf)||this.bzCg3F(f,u/f.lf)||this.bzJuiceF(f,dt);continue}if(f.k==='swg'){const h=f.hf.toFixed(2),k=u/.34;for(let i=0;i<3;i++){const m=this.bzPool('sw'+h+i,()=>new THREE.Mesh(new THREE.RingGeometry([.42,.72,.9][i],1,30,1,PI/2-f.hf,f.hf*2).rotateX(-PI/2),mat('#fff',{transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending})));m.material.color.set(i===2?'#ffffff':f.c);const lo=f.r>12;m.material.opacity=[.4,.65,.95][i]*(1-k)*(1-k*.3)*(lo?.42:1);m.position.set(f.x,OY+(lo?.12:1.5)+(i*.02),f.z);m.rotation.set(0,f.w+PI,lo?0:(f.rv?-1:1)*.16);m.scale.setScalar(f.r*(.62+.38*Math.min(1,k*3)))}}
    else if(f.k==='cut'){const s=(1-u/.34);this.bzBeam(f.x,f.z,f.x+Math.sin(f.w)*(f.l||52),f.z+Math.cos(f.w)*(f.l||52),.34*s,'#ffffff',1,1.4)}
    else if(f.k==='gz'){const s=1-u/.34;this.bzBeam(f.x,f.z,f.x+Math.sin(f.w)*f.l,f.z+Math.cos(f.w)*f.l,f.r*.9*s,f.c,f.th,1.4)}
    else if(f.k==='prs'||f.k==='rul'){const p=f.k==='prs',dn=clamp(u/.06,0,1),up=(1-dn)*9+Math.max(0,u-.42)*30;if(p)this.bzM('press',f.x,up,0,0,f.r*2/7.9,1,(Z*2+1.6)/26.6);else{const m=this.bzPool('rul',()=>{const tx=canT(512,64,(x,w,h)=>{x.fillStyle='#f6d47a';x.fillRect(0,0,w,h);x.fillStyle='#4a3418';for(let i=0;i<32;i++)x.fillRect(i*16+7,0,3,i%4?18:34);x.fillRect(0,h-4,w,4);x.fillRect(0,0,w,3);x.font='900 22px monospace';for(let i=0;i<8;i++)x.fillText(i+1,i*64+16,54)});return new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat('#ffffff',{map:tx}))});m.position.set(f.x,OY+.25+up,0);m.rotation.y=PI/2;m.scale.set(Z*2+1.6,.5,f.r*2)}}
    else if(f.k==='ech'){if(Math.sin(u*70)>-.3)this.bzPut(f.g,f.b.x,OY+f.b.y+3.4,f.b.z+.1,6.4*(1+u*.5),0)}
    else if(f.k==='bfc'){const b=f.b,k=clamp(u/.8,0,1);for(let i=0;i<3;i++){const q=R()*TAU,l=1+R()*2.4;fx.emit(b.x+Math.sin(q)*l,OY+1+R()*3,b.z+Math.cos(q)*l,-Math.sin(q)*l*3,0,-Math.cos(q)*l*3,R()<.5?'#ff1738':'#1a0208',.3,0,.5)}this.bzGl(b.x,2.4,b.z,3+4*k,'#ff1738',.4+.6*k);if(u<.8&&R()<dt*30){const q=R()*TAU;fx.tracer(V(b.x,OY+2.4,b.z),V(b.x+Math.sin(q)*3,OY+1+R()*4,b.z+Math.cos(q)*3),R()<.5?'#ff1738':'#ffffff',.1,.12)}}}
  for(const e of this.list)if(e.bz&&e.bz.trT>T){this.bzPut('bubble',e.rpos.x,e.rpos.y+1,e.rpos.z,3.1+.12*Math.sin(t*9),0);if(e.bz.trT-T<dt*1.5)fx.burst(e.rpos.x,e.rpos.y+1,e.rpos.z,18,6,'#bff6ff',.5,2)}},
};
Object.assign(rushFx,rushSolid,rushJuice,zachLook,doomLook,cgLook,cg2Look,cg3Look,rushCard);
const wallM=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color()},a:{value:1}},vertexShader:'varying float v;void main(){v=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float a;varying float v;void main(){float e=smoothstep(.72,.9,v);gl_FragColor=vec4(mix(c,vec3(1.),e*.75),a*mix(.82-.42*v,1.,e));\n#include <colorspace_fragment>\n}'});
export {wallM};
const goopM=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying vec2 u;void main(){vec2 p=(u-.5)*2.;float r=length(p);if(r>1.)discard;vec2 q=p*9.;float w=sin(q.x*1.7+t*1.3)+sin(q.y*1.9-t*1.1)+sin((q.x+q.y)*1.3+t*1.7)+sin(length(q-vec2(sin(t*.5)*3.,1.))*2.4-t*2.);float e=smoothstep(.1,.25,abs(fract(w*.5)-.5));vec3 c=mix(vec3(.78,1.,.42),mix(vec3(.18,.62,.16),vec3(.36,.8,.2),smoothstep(-2.,2.,w)),e);gl_FragColor=vec4(c,.88*smoothstep(1.,.96,r));\n#include <colorspace_fragment>\n}'});
void crispMat;void A;void WHO;void SH;
