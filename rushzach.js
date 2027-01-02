// "Boss Rush", Evil Zach: the fight in the mirror dojo. Three parts that play differently:
//  I   the duel. He fights up close, and every mirror is a door for him: he leaves through one and comes out of another. The glass he will come out of lights up.
//  II  the bootleg edition. Copies of him step out of the mirrors. They look just like him, but only the real one has a shadow.
//  III everything must go. He breaks the mirrors. Lines of glass stand on the floor, you jump over them, and his attacks follow each other without a break.
//  Once, near the end: what you see in the mirror is closer than it looks (giant).
// ZATT: the attacks, on the host only, like rushwild.js. zachLook: what they look like, on every machine, from the same marks and events as everything else. No messages of its own.
import {clamp} from './data.js';
const OY=500,R=Math.random,PI=Math.PI,TAU=PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),rnd=(a,b)=>a+R()*(b-a),r1=v=>Math.round(v*100)/100,ang=(a,b,c,d)=>Math.atan2(c-a,d-b),EK={g:'eknife',d:14};
// the colours say what a mark is: GLASS lights up the mirror behind it, BIG is the giant knife, CUT are his own cuts
export const GLASS='#b8a0ff',BIG='#e0a0ff',CUT='#f9e84c',ICE='#c8b8ff';
// a place behind the glass. s: 0 back, 1 front, 2 left, 3 right. u: where along that wall, in metres
const door=(A,s,u)=>s<2?[clamp(u,-A.hx+2.5,A.hx-2.5),(s?1:-1)*(A.hz+1.5)]:[(s===2?-1:1)*(A.hx+1.5),clamp(u,-A.hz+2.5,A.hz-2.5)];
export const zachHost={
 // several marks that belong together: is there still a way out of all of them? They are all in, or none is
 bzWayAll(L){const c=this.bz,W=c.W;c.W=W.concat(L.slice(1).map(o=>({x:o.x,z:o.z,r:o.r,w:o.a||0,l:o.l,t0:c.T,d:o.d,h:o.h})));try{return this.bzWay(L[0])}finally{c.W=W}},
 // the same, but they have to come: the warning gets longer until there is one. Gives back how much longer
 bzFitAll(L,n=6){let e=0;for(let i=0;i<n&&!this.bzWayAll(e?L.map(o=>({...o,d:o.d+e})):L);i++)e+=.15;return e}};
export const ZATT={
 // ---- part one
 // in through one mirror, out of another. The next glass lights up before he is through with this one
 mdoor(b,T,p){b.mode='door';b.cd=9;const A=this.bz.arena,df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,n=(easy?2:3)+p,gp=(easy?1.25:p>1?.78:.86)*w,d=(easy?1.15:1.02)*w;this.bzName('He is in the mirrors. Watch which glass lights up','#c8b8ff');
  // into the nearest glass
  const X=A.hx-Math.abs(b.x),Z=A.hz-Math.abs(b.z);let s=X<Z?(b.x<0?2:3):(b.z<0?0:1);const[x0,z0]=door(A,s,s<2?b.x:b.z);b.jx=[b.x,b.z,x0,z0,this.bz.T,.42,1.2];run.at(.42,()=>{b.jx=null;b.x=x0;b.z=z0;b.y=0;this.bzE({a:'snd',n:'whoosh'})});
  let end=0;for(let k=0;k<n;k++)run.at(.3+k*gp,()=>{const q=this.bzAny(this.bzTarget(b));if(!q)return;s=[0,1,2,3].filter(i=>i!==s)[R()*3|0];const[lx,lz]=this.bzLead(q,.6),[x,z]=door(A,s,(s<2?lx:lz)+rnd(-8,8)),a=ang(x,z,lx,lz),last=k===n-1,l=last?D(x,z,lx,lz)+3:this.bzWall(x,z,a,-1.5),o={x,z,a,l:l+.5,r:1.35,d};
   const ok=k===0||this.bzWay(o)||(o.d+=.15,this.bzWay(o))||(o.d+=.2,this.bzWay(o));if(!ok&&!last)return;if(!ok)o.d=this.bzFit(o);end=this.bz.T+o.d;
   run.w({...o,c:GLASS,g:'ezach'},()=>{const[x1,z1]=last?this.bzIn(x+Math.sin(a)*l,z+Math.cos(a)*l,2):[x+Math.sin(a)*l,z+Math.cos(a)*l];this.bzE({a:'bk',x:r1(x),z:r1(z),x1:r1(x1),z1:r1(z1),c:CUT});b.x=x1;b.z=z1;b.yaw=a;this.bzLane(x,z,a,l,1.35,21);if(!easy&&(k%2||p>1))this.bzFan({x:clamp(x1,-A.hx,A.hx),z:clamp(z1,-A.hz,A.hz)},3,.3,12.5,EK)});
   if(last)run.at(o.d+.15,()=>{[b.x,b.z]=this.bzIn(b.x,b.z,2);b.mode=null;b.cd=1.15})});void end},
 // knives that jump from mirror to mirror. Their whole way is on the floor before he throws
 mbounce(b,T,p){const A=this.bz.arena,df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,n=easy?1+(p>1?1:0):2+p,m=3+(p>0&&!easy?1:0),d=1.15*w,[lx,lz]=this.bzLead(T,.5),a0=ang(b.x,b.z,lx,lz);this.bzName('The knives jump off the mirrors','#f9e84c');
  for(let k=0;k<n;k++){let a=a0+(k?(k%2?1:-1)*Math.ceil(k/2)*rnd(.55,.75):0),x=b.x,z=b.z,far=0;if(this.bzWall(x,z,a,0)<7)a+=PI;const s0=a,x0=x,z0=z,L=[],t=k*.2;for(let i=0;i<m;i++){const l=this.bzWall(x,z,a,0);L.push({x,z,a,l,r:.62,d:d+t+far/34.4,h:.3+l/34.4,c:k%2?ICE:CUT});far+=l;x+=Math.sin(a)*l;z+=Math.cos(a)*l;let s=Math.sin(a),o=Math.cos(a);if(A.hx-Math.abs(x)<.01)s=-s;if(A.hz-Math.abs(z)<.01)o=-o;a=Math.atan2(s,o)}
   let e=0;if(k){if(!this.bzWayAll(L))continue}else e=this.bzFitAll(L);for(const o of L)this.bzW({...o,d:o.d+e});for(let j=0;j<4;j++)run.at(d+e+t+j*.07,()=>this.bzP([[x0,z0,s0,40]],{g:'eknife',d:15,b:m-1,l:far/34.4,w:1,r:.44}))}b.cd=2.7},
 // ---- part two
 // he and his copies stand round you, and each of them is about to cut through. The copies break and throw what is left of them
 bootleg(b,T,p){b.mode='busy';b.sm=0;const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,n=easy?3:4+(p>1?1:0),m=easy?2:2+p,gp=(easy?1.7:1.42)*w,d=1.12*w;this.bzName('Only the real one has a shadow','#c8b8ff');let o=R()*TAU;
  for(let k=0;k<m;k++)run.at(k*gp,()=>{const q=this.bzTarget(b);if(!q)return;const[cx,cz]=this.bzLead(q,.45,4),re=R()*n|0,ids=[];o+=rnd(.5,1);for(let i=0;i<n;i++){const a=o+i*TAU/n,[x,z]=this.bzIn(cx+Math.sin(a)*9.5,cz+Math.cos(a)*9.5,1.6),sd=(i%2?1:-1)*1.3,w1=ang(x,z,cx+Math.cos(a)*sd,cz-Math.sin(a)*sd),l=Math.min(this.bzWall(x,z,w1),D(x,z,cx,cz)+7.5),me=i===re;
    if(me){this.bzBlink(b,x,z,ICE);b.yaw=w1}const e=run.w({x,z,a:w1,l,r:1.15,d,c:CUT,g:'ezach'},()=>{if(!me)return;const x1=x+Math.sin(w1)*l,z1=z+Math.cos(w1)*l;this.bzBlink(b,x1,z1,CUT);this.bzLane(x,z,w1,l,1.15,22)});if(!me)ids.push([e,x,z])}
   run.at(d*.64,()=>{for(const[e,x,z]of ids){this.bzUnmark(e);const t=this.bzTarget({x,z});if(t&&!easy)this.bzP((p>1?[-.16,.16]:[0]).map(v=>[x,z,ang(x,z,t.x,t.z)+v,12.5]),EK)}})});run.end((m-1)*gp+d+.2);b.cd=m*gp+d+.5},
 // the whole club walks through the room, row after row. There is one hole in every row, and the next one is never far from it
 parade(b,T,p){const A=this.bz.arena,df=this.bzDiff(),run=this.bzRun(b),easy=!df.fk,sd=R()<.5?1:-1,n=(easy?3:4)+p,v=easy?8.5:10.5,gp=easy?2:1.5-p*.1,N=11,st=A.hz*2/N;this.bzName('The whole club is here. Walk through the hole','#c8b8ff');let g=clamp(Math.round((T.z+A.hz)/st-.5),1,N-2);
  for(let k=0;k<n;k++){const q=k?[-2,-1,1,2].map(i=>g+i).filter(i=>i>0&&i<N-1):[g-1,g+1].filter(i=>i>0&&i<N-1);g=q[R()*q.length|0];const G=g;run.at(k*gp,()=>{const L=[];for(let i=0;i<N;i++){if(Math.abs(i-G)<1)continue;const z=-A.hz+(i+.5)*st;if(Math.abs(i-G)<2&&R()<.75)continue;L.push([-(A.hx+1)*sd,z,PI/2*sd,v/.86]);this.bzW({x:-(A.hx+1.5)*sd,z,r:.8,d:.75,c:GLASS,g:'ezach'})}run.at(.75,()=>this.bzP(L,{g:'ezach',d:16,w:1,k:1,s:3.5,r:.85,l:(A.hx*2+2)/v}))})}
  for(let k=0;k<n-1;k++)if(!easy)run.at(.9+k*gp,()=>this.bzFan(b,3,.22,13,EK));b.cd=n*gp+1.3},
 // ---- part three
 // he comes down in the middle and every mirror breaks. Glass stands on the floor in long lines: jump over them
 shatter(b,T,p){b.mode='busy';const A=this.bz.arena,c=this.bz,df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,[x,z]=this.bzIn(T.x*.6,T.z*.6,5),d=this.bzFit({x,z,r:4.6,d:1.05*w});this.bzName('Everything must go! Jump over the glass','#ff5a5a');b.jx=[b.x,b.z,x,z,c.T,d,5];
  run.w({x,z,r:4.6,d,c:'#ff5a5a'},()=>{b.jx=null;b.x=x;b.z=z;b.y=0;this.bzBoom(x,z,4.6,24,'#e8e0ff');if(!easy)this.bzCirc(x,z,10,9.5,{...EK,l:3});
   const n=easy?2:3+(df.fk>.4?1:0),a0=R()*PI;for(let i=0;i<n;i++){const a=a0+i*PI/n+rnd(-.12,.12),far=o=>Math.min(9,...this.list.filter(e=>this.bzUp(e)).map(e=>Math.abs((e.pos.x-x)*Math.cos(a)-(e.pos.z-z)*Math.sin(a)-o))),O=[2.7,3.6,4.5,-2.7,-3.6,-4.5,1.6,-1.6],o=O.reduce((m,q)=>far(q)+(Math.sign(q)===(i%2?1:-1)?.5:0)>far(m)+(Math.sign(m)===(i%2?1:-1)?.5:0)?q:m),X=clamp(x+Math.cos(a)*o,-A.hx+3.5,A.hx-3.5),Z=clamp(z-Math.sin(a)*o,-A.hz+3.5,A.hz-3.5),l=this.bzWall(X,Z,a,3),k=this.bzWall(X,Z,a+PI,3);if(l+k<6)continue;this.bzLine(X-Math.sin(a)*k,Z-Math.cos(a)*k,X+Math.sin(a)*l,Z+Math.cos(a)*l,{wn:r1(1.3*w),l:easy?3.5:5.2,d:15,c:'#d8ccff',g:'glass'})}});
  for(let i=0;i<(easy?0:3);i++)run.at(d+(1.35+i*.62)*w,()=>{const q=this.bzAny(this.bzTarget(b)),[X,Z]=i%2?this.bzLead(q,.8,2):this.bzIn(q.x,q.z,2);run.may({x:X,z:Z,r:2.5,d:1*w,c:CUT,g:'eknife'},()=>this.bzBoom(X,Z,2.5,17,CUT,{g:'eknife',q:1}))});run.end(d+.5);b.cd=d+1.5},
 // ==================================================================== his big moment: he steps into the glass, and the reflection that looks back is as tall as the house
 giant(b,T,p){const c=this.bz,A=c.arena,df=this.bzDiff(),z=df.big,run=this.bzRun(b),easy=!df.fk,hz=A.hz,hx=A.hx;this.bzName('Things in the mirror are closer than they look','#e0a0ff');b.mode='busy';b.cd=16;b.jx=[b.x,b.z,0,-hz-1.5,c.T,.8,4];run.at(.8,()=>{b.jx=null;b.x=0;b.z=-hz-1.5;b.y=0;b.yaw=0});
  const big=(x,r,d)=>{this.bzE({a:'snd',n:'swell'});run.w({x,z:-hz-1.5,a:0,l:hz*2+3,r,d,c:BIG},()=>{this.bzE({a:'gz',x:r1(x),z:-hz-1.5,w:0,r,l:hz*2+3,c:BIG});this.bzLane(x,-hz-1.5,0,hz*2+3,r,26);if(r<6&&!easy)run.at(.3,()=>{for(const s of[-1,1])this.bzWave(x,0,s*PI/2,11,hz+1,{c:'#c8b8ff',d:13,l:44})})})};
  // three chops with a knife as long as the room. Each one sends the floor up to both sides
  (easy?[[.9,1.7],[3.4,1.6]]:[[.9,1.55],[2.75,1.35],[4.4,1.25]]).forEach(([t,d],i)=>run.at(t*z,()=>{const q=this.bzAny(T),x=clamp(i?this.bzLead(q,.8)[0]:q.x,-hx+4,hx-4),o={x,z:-hz-1.5,a:0,l:hz*2+3,r:4.2,d:d*z};big(x,4.2,this.bzFit(o,6))}));
  // half of the room, then the other half. The way across is never further than you can walk
  const half=(s,d)=>{let need=0;for(const e of this.list)if(this.bzUp(e))need=Math.max(need,e.pos.x*s+.9);return Math.max(d,need/8+.35+df.rc)};
  run.at(6.15*z,()=>{const q=this.bzAny(T),s=q.x>0?1:-1,d=half(s,(easy?1.7:1.45)*z);this.bzName('Half of the room, then the other half','#e0a0ff');big(s*hx/2,hx/2,d);run.at(d+.12,()=>{const e=half(-s,(easy?1.7:1.3)*z);big(-s*hx/2,hx/2,e);
   // his club jumps out of the glass all round you, with one hole. Then he comes himself
   run.at(e+.35,()=>{this.bzName('And everybody out!','#c8b8ff');const q=this.bzTarget(b)||T,o=R()*TAU,g=R()*6|0;for(let i=0;i<6;i++){if(i===g)continue;const a=o+i*TAU/6,[x,y]=this.bzIn(q.x+Math.sin(a)*6,q.z+Math.cos(a)*6,1.5);run.w({x,z:y,r:2.7,d:1.15*z,c:ICE,g:'ezach'},()=>{this.bzBoom(x,y,2.7,18,ICE,{q:1});if(!easy)this.bzCirc(x,y,5,8,{...EK,l:2})})}
    run.at(.5,()=>{b.jx=[0,-hz-1.5,0,-hz+4,c.T,.75,3]});run.at(1.25,()=>{b.jx=null;b.x=0;b.z=-hz+4;b.y=0});
    run.at(1.15*z+.55,()=>{const q=this.bzTarget(b);b.mode=null;b.cd=.5;if(!q)return;b.last=c.cur='bflash';this.bzAtt('bflash').call(this,b,q,2)})})})})},
};
// ==================================================================== looks
const at4=c=>c.bi===4;
export const zachLook={
 // somebody of the club: the drawing of him, his knife, and no shadow. y: how far he has come up, k: how big
 bzCopy(x,z,y,k,kn=1){const p=this.camera.position,a=Math.atan2(p.x-x,p.z-z);this.bzPut('ezach',x,OY+y+2.85*k,z,5.7*k,0);if(kn)this.bzM('eknife',x+Math.cos(a)*1.75*k+Math.sin(a)*.4,y+2.35*k,z-Math.sin(a)*1.75*k+Math.cos(a)*.4,a,k,k,k,0,-.45+.12*Math.sin(this.t*9+x))},
 // a mark of his that looks like something. True: nothing else has to be drawn for it
 bzZachMark(w,k,dt){const c=this.bz,A=c.arena,t=this.t;if(!at4(c))return false;
  if(w.g==='ezach'){const out=Math.abs(w.x)>A.hx||Math.abs(w.z)>A.hz,b=c.B[0],e=clamp(k*3.2,0,1),q=e*(2-e);
   if(out){ // he comes closer behind the glass, and leans out of it
    const sx=Math.abs(w.x)>A.hx?Math.sign(w.x):0,sz=sx?0:Math.sign(w.z),o=(w.l?4.2:3)*(1-q)-(w.l?.5*clamp((k-.6)*3,0,1):.2),s=w.l?1:.62;this.bzCopy(w.x+sx*(o+.6),w.z+sz*(o+.6),0,s*(.7+.3*q),w.l?1:0);this.bzGl(w.x,2.6,w.z,w.l?5*q:2.6*q,GLASS,.35);return true}
   if(w.l){if(b&&D(b.x,b.z,w.x,w.z)<1.2){this.bzShad(w.x,w.z,3.1,.05);return true}this.bzCopy(w.x,w.z,-.4*(1-q),.6+.4*q);if(R()<dt*8&&this.bzJn(1))this.fx.emit(w.x+rnd(-1,1),OY+rnd(.3,4),w.z+rnd(-1,1),0,rnd(.5,2),0,R()<.5?ICE:'#ffffff',.5,0,.22,-.4);return true}
   // on his way down, from above
   const y=15*(1-k)*(1-k*.2);this.bzCopy(w.x,w.z,y,.9);return true}
  if(w.c===BIG){ // the giant's knife: it hangs over the place and comes down with its edge first
   const u=clamp(k,0,1),y=15-4*u+(u>.86?-(u-.86)/.14*10.2:0),j=.12*Math.sin(t*26)*u,n=w.r>6?2:1;for(let i=0;i<n;i++)this.bzBlade(w.x+(n>1?(i-.5)*w.r:0)+j,y,w.r/n,1);if(R()<dt*30&&this.bzJn(1))this.fx.emit(w.x+rnd(-w.r,w.r),OY+.2,rnd(-A.hz,A.hz),0,rnd(2,5),0,BIG,.5,0,.3,-.4);return true}
  return false},
 // one blade across the room. r: half of its width
 bzBlade(x,y,r,q){this.bzM('gknife',x,y,0,0,r/4.2*q,q,1,0,0)},
 // the one who looks in from the other side of the glass while his big moment goes on
 bzZachBig(){const c=this.bz,g=c.bgp,T=c.T,t=this.t;if(!at4(c))return;const b=c.B[0],s=g&&g.k==='giant'?T-g.t:-1,on=c.st==='fight'&&!c.dth&&s>=0&&T<g.end-1.4&&!(b&&b.brk>T);
  // he himself is the one in the glass now
  if(b){const h=on&&s>.85&&!b.jx;if(h!==!!b.gzh){b.gzh=h;b.hide=h}}if(!on)return;const A=c.arena,u=clamp((s-.6)/1.3,0,1),e=u*u*(3-2*u),o=clamp((g.end-1.4-T)*1.8,0,1),m=this.me.pos;c.gzX=(c.gzX||0)+(clamp(m.x*.55,-11,11)-(c.gzX||0))*.03;
  const sz=34,x=c.gzX+.3*Math.sin(t*1.3),y=-16*(1-e*o)-2.6+.22*Math.sin(t*2.1),z=-A.hz-4.2;this.bzPut('ezach',x,OY+y,z,sz,.03*Math.sin(t*1.7));for(let i=-1;i<2;i++)this.bzGl(x+i*6,4,z+1.4,9*e*o,i?GLASS:'#ff3a5a',.13+.03*Math.sin(t*2+i))},
 // lines of glass that stand on the floor. They grow out of it while it warns
 bzGlass(s){const T=this.bz.T,t=this.t,p=this.camera.position,L=D(s.x0,s.z0,s.x1,s.z1),a=Math.atan2(s.x1-s.x0,s.z1-s.z0),on=T>s.t0,k=on?clamp((T-s.t0)*7,0,1)*clamp((s.end-T)*4,0,1):0,u=clamp((T-s.s)/Math.max(.1,s.t0-s.s),0,1),n=Math.floor(L/(this.bzLo()?1.5:.85));
  this.bzMark(1,(s.x0+s.x1)/2,(s.z0+s.z1)/2,1.6,L,a,on?'#ff6a8a':'#d8ccff',on?1:u,L,on?.8:1);for(let i=0;i<n;i++){const q=(i+.5)/n,h=((i*7919)%13)/13,x=s.x0+(s.x1-s.x0)*q+Math.cos(a)*(h-.5)*.5,z=s.z0+(s.z1-s.z0)*q-Math.sin(a)*(h-.5)*.5;if(D(p.x,p.z,x,z)<3)continue;const y=on?k*(.7+.5*h):.16*u;if(y>.03)this.bzM('glass',x,0,z,i*2.1,.6+.5*h,y,.6+.5*h,(h-.5)*.5,(h-.5)*.7)}
  if(k>0)for(let i=0;i<5;i++){const q=(i+.5)/5;this.bzGl(s.x0+(s.x1-s.x0)*q,.5,s.z0+(s.z1-s.z0)*q,2.4*k,'#c8b8ff',.22)}void t},
 // events that mean more in this room. Called for every event before it is carried out
 bzZachEv(ev){const c=this.bz;if(!at4(c)||c.st==='cut')return;const A=c.arena,S=this.bzSty(0,0,0);
  if(ev.a==='x'&&ev.c==='#e8e0ff'||ev.a==='st'&&ev.ph===2){ // the mirrors break
   for(let i=0;i<26;i++){const s=i%4,x=s<2?rnd(-A.hx,A.hx):(s===2?-1:1)*(A.hx+.6),z=s<2?(s?1:-1)*(A.hz+.6):rnd(-A.hz,A.hz);this.bzBits(S,x*.98,rnd(1.5,6),z*.98,1,4,4,.5,'shard',['#d8ccff','#ffffff','#b8a8ff']);this.bzJs(S,x,rnd(1,6),z,2,4,3,.5,'#e8e0ff')}this.audio.play('glass',null,.9);this.audio.play('clang',null,.5);this.view.shake=Math.max(this.view.shake,.6)}
  else if(ev.a==='gz'&&ev.c===BIG){c.F.push({k:'gkn',t:c.T,lf:.75,x:ev.x,r:ev.r});for(let i=0;i<9;i++)this.fx.dust(ev.x+rnd(-ev.r,ev.r),OY+.1,(i/4-1)*A.hz,4,5);this.audio.play('slam',null,1.1);this.audio.play('clang',null,.7);this.view.shake=Math.max(this.view.shake,.85);this.bzBits(S,ev.x,.3,0,10,8,11,ev.r)}},
 bzZachF(f,u){if(f.k!=='gkn')return false;const n=f.r>6?2:1,y=u<.55?.8+.25*Math.sin(u*40)*Math.exp(-u*9):.8+(u-.55)*36;for(let i=0;i<n;i++)this.bzBlade(f.x+(n>1?(i-.5)*f.r:0),y,f.r/n,1);return true},
};
