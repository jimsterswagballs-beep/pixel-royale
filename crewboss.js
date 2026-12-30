// v123 "Pixel Panic": round ten, and the bots.
//  Boom King stands on a round deck in open space. He cannot be shot: a taunt hurts him a little, a parry a lot. At half health he loses his temper.
//  Attacks: bombs from above, rings to jump, clock hands to jump, a belly flop, walls of sparks with one gap, little bombs that walk (parry them back).
//  Bots: a map of what is dangerous right now, a field of distances, and a short list of what matters most.
import {clamp,lerp} from './data.js';
import * as M from './crewmap.js';
const R=Math.random,TAU=Math.PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),OY=M.OY,BZ=M.BZ;
export const BOSSIN=7.4;
export const crewBoss={
 cwBossGo(){this.emit({k:'cw',a:'boss',hp:Math.round((230+this.list.length*195)*Math.sqrt(this.cw.df))})},
 cwBossTick(dt){const c=this.cw,K=c.K,t=this.t;if(!K||K.dead)return;K.t+=dt;if(K.wait>0){K.wait-=dt;return}
  const sp=c.df*(K.mad?1.32:1),e=this.cwPick(K,K.t<.1)||null;
  // walk about, or fly
  // the baby coughs at it all by himself
  if((K.bb=(K.bb===undefined?5:K.bb)-dt)<0){K.bb=3.4+R()*1.6;this.emit({k:'cw',a:'baby'});this.cwBoss7({id:-9},6);if(K.dead)return}
  if(K.st===4){K.ft+=dt;const u=clamp(K.ft/K.fd,0,1);K.x=lerp(K.fx,K.lx,u);K.z=lerp(K.fz,K.lz,u);K.y=Math.sin(u*Math.PI)*9;if(u>=1){K.y=0;K.st=0;K.t=0;for(const q of this.list)if(this.cwFree(q)&&q.pos.y-OY<2&&D(q.pos.x,q.pos.z,K.x,K.z)<4.6)this.cwHit(q,23,{par:1,x:K.x,z:K.z});this.emit({k:'cw',a:'slam',x:K.x,z:K.z});this.emit({k:'cw',a:'ring',x:+K.x.toFixed(1),z:+K.z.toFixed(1),v:+(10.5*sp).toFixed(1),d:.05,s:23})}}
  else{const home=K.hands>0;const tx=home?0:e?e.pos.x*.45:0,tz=home?BZ:e?BZ+(e.pos.z-BZ)*.45:BZ;const a=tx-K.x,b=tz-K.z,l=Math.hypot(a,b);if(l>.4){const v=Math.min(l*2,home?9:2.6*sp);K.x+=a/l*v*dt;K.z+=b/l*v*dt}if(e){const w=Math.atan2(e.pos.x-K.x,e.pos.z-K.z);let d=(w-K.yaw)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;K.yaw+=d*(1-Math.exp(-4*dt))}if(K.st===2&&K.t>.7)K.st=0}
  for(const q of this.list)if(this.cwFree(q)&&K.y<2&&D(q.pos.x,q.pos.z,K.x,K.z)<2.5)this.cwHit(q,23,{x:K.x,z:K.z});
  if(K.hands>0){K.hands-=dt;const h=c.hands;if(h&&t>h.t0)for(const q of this.list){if(!this.cwFree(q)||q.pos.y-OY>.6)continue;const x=q.pos.x-K.x,z=q.pos.z-K.z,l=Math.hypot(x,z);if(l<2.6)continue;const an=Math.atan2(x,z);for(let i=0;i<h.n;i++){let d=(an-(h.q+h.w*(t-h.t0)+i*TAU/h.n))%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;if(Math.abs(d)*l<.5&&Math.abs(d)<1){this.cwHit(q,25,{par:1,x:K.x,z:K.z});break}}}}
  for(const w of c.walls||[]){const a=(t-w.t0)*w.v-22;if(t<w.t0||a>22||w.dead)continue;const s=Math.sin(w.q),o=Math.cos(w.q);for(const q of this.list){if(w.hit.has(q.id)||!this.cwFree(q))continue;const x=q.pos.x,z=q.pos.z-BZ,al=x*s+z*o,pe=x*o-z*s;if(Math.abs(al-a)<.55&&Math.abs(pe-w.g)>2.35){w.hit.add(q.id);this.cwHit(q,26,{par:1,x:q.pos.x-s,z:q.pos.z-o})}}}
  if(K.st===4||(K.cd-=dt*sp)>0)return;
  // the next attack. Never the same twice; when he is angry a second one follows close behind
  let k=R()*6|0;if(k===K.last)k=(k+1+(R()*4|0))%6;if(K.hands>0&&(k===2||k===3))k=0;K.last=k;K.cd=[3.6,4.4,7.6,3.6,5.2,5][k]*(K.mad?.62:1);K.st=2;K.t=0;const alive=this.list.filter(q=>this.cwFree(q));
  if(k===0){let n=0;for(const q of alive)this.emit({k:'cw',a:'pan',x:+q.pos.x.toFixed(1),z:+q.pos.z.toFixed(1),f:[+K.x.toFixed(1),+K.z.toFixed(1)],d:+(1.35/sp+n++*.12).toFixed(2),r:2.7,b:1});const m=K.mad?7:4;for(let i=0;i<m;i++){const a=R()*TAU,l=Math.sqrt(R())*17;this.emit({k:'cw',a:'pan',x:+(Math.sin(a)*l).toFixed(1),z:+(BZ+Math.cos(a)*l).toFixed(1),f:[+K.x.toFixed(1),+K.z.toFixed(1)],d:+(1.5/sp+i*.16).toFixed(2),r:2.7,b:1})}}
  else if(k===1)for(let i=0;i<(K.mad?3:2);i++)this.emit({k:'cw',a:'ring',x:+K.x.toFixed(1),z:+K.z.toFixed(1),v:+(9*sp).toFixed(1),d:+(1.2+i*1.25/sp).toFixed(2),s:24});
  else if(k===2){K.hands=7.2;this.emit({k:'cw',a:'hands',q:+(R()*TAU).toFixed(2),w:+((R()<.5?-1:1)*(K.mad?1.25:.9)*Math.sqrt(c.df)).toFixed(2),n:K.mad?3:2,d:1.6,l:5.6})}
  else if(k===3&&e){K.st=4;K.ft=0;K.fd=1.35/sp;K.fx=K.x;K.fz=K.z;K.lx=clamp(e.pos.x,-15,15);K.lz=clamp(e.pos.z,BZ-15,BZ+15);this.emit({k:'cw',a:'pan',x:+K.lx.toFixed(1),z:+K.lz.toFixed(1),f:[0,0],d:K.fd,r:4.6,m:1})}
  else if(k===4)for(let i=0;i<(K.mad?3:2);i++)this.emit({k:'cw',a:'wall',q:+((R()*8|0)*TAU/8).toFixed(3),g:+((R()-.5)*18).toFixed(1),v:+(9.5*sp).toFixed(1),d:+(1.3+i*1.9/sp).toFixed(2)});
  else for(let i=0;i<Math.min(6,2+alive.length*.5+(K.mad?1:0));i++){const a=K.yaw+(i-1.5)*.9;this.cwMini=((this.cwMini||0)+1)%50;c.foes.push({k:22,x:K.x+Math.sin(a)*3,z:K.z+Math.cos(a)*3,yaw:a,vx:Math.sin(a)*9,vz:Math.cos(a)*9,st:0,t:0,cd:0,aux:0,tg:-1,vary:i+1,ask:-1,id:50+this.cwMini})}},
 cwBoss7(e,n){const c=this.cw,K=c.K;if(!K||K.dead||this.over||K.wait>0)return;K.hp-=n*(e.bot?.6:1);const mad=!K.mad&&K.hp<K.max*.5;if(mad)K.mad=1;this.emit({k:'cw',a:'dmg',n,i:e.id,m:mad?1:0});if(mad){K.cd=2.4;K.st=3;K.t=0;for(const e of this.list){if(!e.alive)continue;if(e.knocked)this.cwRaise(e,null);else e.hp=Math.min(e.maxHp,e.hp+30)}}
  if(K.hp<=0){K.dead=1;K.hp=0;c.foes=c.foes.filter(f=>f.k<20);for(const q of this.list)if(q.knocked)this.cwRaise(q,null);this.emit({k:'cw',a:'end',w:1,r:10,sv:this.cwSv()})}},
 // ================================================================== bots
 cwBots(dt){const c=this.cw,t=this.t;if(this.over||this.filming)return;const HZ=c.hz||(c.hz=[]);if((c.hzT=(c.hzT||0)-dt)<0){c.hzT=.1;HZ.length=0;for(const f of c.foes){if(f.k===0)HZ.push([f.x,f.z,5.2,3]);else if(f.k===1&&f.st)HZ.push([f.x+Math.sin(f.yaw)*6,f.z+Math.cos(f.yaw)*6,4,2],[f.x,f.z,3.4,2],[f.x+Math.sin(f.yaw)*12,f.z+Math.cos(f.yaw)*12,3.4,1.6]);else if(f.k===20)HZ.push([f.x+f.vx*.35,f.z+f.vz*.35,4,2.4],[f.x,f.z,3.2,2.4]);else if(f.k===22)HZ.push([f.x,f.z,2.6,1.6])}
    for(const q of c.O)if(!q.dead)HZ.push([q.x,q.z,q.r+1,q.t1-t<1.1?2.6:1]);if(c.spot)HZ.push([c.spot.x,c.spot.z,3.2,2]);if(c.K)HZ.push([c.K.x,c.K.z,4.8,3])}
  const dan=(x,z)=>{let s=0;for(const h of HZ){const d=D(x,z,h[0],h[1]);if(d<h[2])s+=h[3]*(1-d/h[2]*.7)}for(const q of c.L){const a=t-q.t1;if(a>1.6)continue;const pe=Math.abs((x-q.x)*q.dz-(z-q.z)*q.dx);if(pe<2.4)s+=2.6*(1-pe/4)}for(const w of c.walls||[]){const a=(t-w.t0)*w.v-22;if(a>22||t<w.t0-.9)continue;const X=x,Z=z-BZ,al=X*Math.sin(w.q)+Z*Math.cos(w.q),pe=Math.abs(X*Math.cos(w.q)-Z*Math.sin(w.q)-w.g);if(al>a-.6)s+=clamp((pe-1.3)*.35,0,2.4)*clamp(1.4-(al-a)/16,0,1)}return s};
  for(const e of this.list){if(!e.bot||!e.alive)continue;const B=e.cwB||(e.cwB={n:R()*.4,path:null,g:null,wx:0,wz:0,ja:0,tn:R()*3,sk:.75+R()*.35,st:0});const P=e.pos,inp={f:0,s:0,jump:false,jumpP:false,sprint:false,crouch:false,crouchP:false};e.wi=-1;e.cwDs=Math.max(0,e.cwDs-dt);
   {const lk=this.cwLooking();if(lk===2){if(!B.lk)B.lk=R()<.9?1:2}else B.lk=0;if(B.lk===1){this.move(e,inp,dt);e.vel.x*=.7;e.vel.z*=.7;e.flags=this.packFlags(e);continue}}
   if(e.knocked||this.cwFrozen(e)||c.st==='wait'){this.move(e,inp,dt);e.flags=this.packFlags(e);continue}
   if(e.emote){if(c.st==='clear'||B.eT>t){this.move(e,inp,dt);e.flags=this.packFlags(e);continue}this.stopEmote(e)}
   if(c.st==='clear'&&!B.did){B.did=1;if(R()<.4){try{this.joyStart(e,false,2.4);B.eT=t+2.4}catch(q){}}}if(c.st!=='clear')B.did=0;
   const here=dan(P.x,P.z);let gx=0,gz=0,go=false;
   if(c.K){ // the round deck: circle him, stay out of trouble, taunt when it is quiet
    if((B.n-=dt)<0){B.n=.7+R()*.8;const a=Math.atan2(P.x-c.K.x,P.z-c.K.z)+(R()<.5?-1:1)*(.3+R()*.6),l=9+R()*4;B.g=[c.K.x+Math.sin(a)*l,c.K.z+Math.cos(a)*l];const kn=this.list.find(q=>q!==e&&q.alive&&q.knocked);if(kn&&R()<.8)B.g=[kn.pos.x+1,kn.pos.z];const l2=D(B.g[0],B.g[1],0,BZ);if(l2>17){B.g[0]*=17/l2;B.g[1]=BZ+(B.g[1]-BZ)*17/l2}}
    if(B.g&&D(B.g[0],B.g[1],P.x,P.z)>.8){gx=B.g[0]-P.x;gz=B.g[1]-P.z;go=true}
    if((B.tn-=dt)<0&&here<.3){B.tn=1.5+R()*2.2;this.cwDoTaunt(e)}}
   else{if((B.n-=dt)<0||!B.path&&B.n<.25){B.n=.45+R()*.35;this.cwThink(e,B,dan)}
    if(B.path){while(B.path.length>1&&D(B.path[0][0],B.path[0][1],P.x,P.z)<.7)B.path.shift();const q=B.path[0];if(q){gx=q[0]-P.x;gz=q[1]-P.z;go=Math.hypot(gx,gz)>.35;if(!go)B.path=null}}}
   if(c.five&&c.px.some(p=>p.on&&D(p.x,p.z,P.x,P.z)<2.1))go=false;
   let l=Math.hypot(gx,gz)||1,wx=go?gx/l:0,wz=go?gz/l:0;
   // look before you step: if the way is bad, take the best of sixteen
   if(here>.25||go&&dan(P.x+wx*1.8,P.z+wz*1.8)>.5){let bs=1e9,bx=0,bz=0;for(let k=0;k<=16;k++){const a=k/16*TAU,x=k===16?0:Math.sin(a),z=k===16?0:Math.cos(a),X=P.x+x*2.3,Z=P.z+z*2.3;if(k<16&&(c.K?D(X,Z,0,BZ)>18.6:(()=>{const n=M.navI(X,Z);return n<0||!M.NAVG[n]||!M.clearLine(P.x,P.z,X,Z)})()))continue;const s=dan(X,Z)*2+dan(P.x+x*1.1,P.z+z*1.1)-(x*wx+z*wz)*.5*(go?1:0)-(x*B.wx+z*B.wz)*.22;if(s<bs){bs=s;bx=x;bz=z}}wx=bx;wz=bz;if(here>1.6&&e.cwDs<=0&&(wx||wz)&&R()<B.sk*dt*9){e.dash={kind:'crew',vx:wx*16,vz:wz*16,t:.22};e.cwDs=1.8}}
   B.wx=wx;B.wz=wz;
   // rings and clock hands: jump just before
   for(const w of c.W){const a=t-w.t0;if(a<-.1)continue;const d=D(P.x,P.z,w.x,w.z)-a*w.v;if(d>0&&d<w.v*.30&&B.ja<=0){if(R()<.80+B.sk*.12)inp.jump=true;B.ja=.7}}
   if(c.hands&&c.K&&t>c.hands.t0-.1&&t<c.hands.t0+c.hands.l){const h=c.hands,x=P.x-c.K.x,z=P.z-c.K.z,q=Math.hypot(x,z),an=Math.atan2(x,z);for(let i=0;i<h.n;i++){let d=(an-(h.q+h.w*(t-h.t0)+i*TAU/h.n))*Math.sign(h.w)%TAU;if(d<0)d+=TAU;if(d*q<Math.abs(h.w)*q*.30&&d<1&&B.ja<=0){if(R()<.85)inp.jump=true;B.ja=.55}}}
   B.ja-=dt;const mv=Math.hypot(wx,wz)>.1;if(mv){const a=Math.atan2(-wx,-wz);let d=(a-e.yaw)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;e.yaw+=d*(1-Math.exp(-11*dt));inp.f=e.cwBl>t?.55:1}
   else if(c.K){e.yaw=Math.atan2(-(c.K.x-P.x),-(c.K.z-P.z))}
   // not getting anywhere: think again
   if(mv&&!c.K){B.st+=dt;if(B.st>.8){if(D(P.x,P.z,B.lx||0,B.lz||0)<.5){B.path=null;B.n=0;inp.jump=true}B.st=0;B.lx=P.x;B.lz=P.z}}
   const y0=e.yaw;if(mv)e.yaw=Math.atan2(-wx,-wz);this.move(e,inp,dt);e.yaw=y0;e.pitch=0;e.flags=this.packFlags(e);
   if(c.st==='play'||c.st==='new')for(let i=0;i<c.px.length;i++){const p=c.px[i];if(p.on&&(p.x-P.x)**2+(p.z-P.z)**2<1.9&&P.y-OY<2)this.cwTake(e,i)}
   if(!c.K&&(B.sm=(B.sm||0)-dt)<0&&c.foes.some(f=>f.k===12&&f.st===1&&D(f.x,f.z,P.x,P.z)<3)){B.sm=1.2+R()*2;this.cwDoTaunt(e)}
   if(!c.K&&here<.1&&(B.tn-=dt)<0){B.tn=9+R()*16;if(R()<.5&&!c.foes.some(f=>f.k===0&&D(f.x,f.z,P.x,P.z)<9))this.cwDoTaunt(e)}}},
 // what matters most to one bot right now
 cwThink(e,B,dan){const c=this.cw,P=e.pos,F=this.cwField;const cost=c.cost||(c.cost=new Float32Array(M.NAVG.length));if((c.costT||0)<this.t){c.costT=this.t+.3;cost.fill(0);for(const f of c.foes){if(f.k!==0&&f.k!==20)continue;const r=f.k?3:6;for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const q=M.navI(f.x+a,f.z+b),d=Math.hypot(a,b);if(q>=0&&d<r)cost[q]+=(r-d)*(f.k?1.5:2.6)}}}
  F.run(P.x,P.z,cost);let bx=null,bs=1e9;const at=(x,z)=>{const q=M.navNear(x,z);return q<0?1e9:F.d[q]},tryIt=(x,z,s)=>{const d=at(x,z);if(d<1e8&&d+s<bs){bs=d+s;bx=[x,z]}};
  for(const q of this.list)if(q!==e&&q.alive&&q.knocked&&!c.foes.some(f=>f.k===0&&D(f.x,f.z,q.pos.x,q.pos.z)<4))tryIt(q.pos.x,q.pos.z,q.bot?-9:-26);
  if(c.duck)tryIt(c.duck.x,c.duck.z,-45);
  for(const f of c.foes)if((f.k===21||f.k===13)&&D(f.x,f.z,P.x,P.z)<16)tryIt(f.x,f.z,-8);
  if(c.st==='play'||c.st==='new'){const cl=c.claim||(c.claim=new Map());for(let i=0;i<c.px.length;i++){const p=c.px[i];if(!p.on)continue;const o=cl.get(i),v=o&&o[0]!==e.id&&this.t-o[1]<2.2&&c.left>this.list.length*1.5?9:0;tryIt(p.x,p.z,v+dan(p.x,p.z)*5);if(bx&&bx[0]===p.x&&bx[1]===p.z)B.px=i}if(bx&&c.px[B.px]&&c.px[B.px].x===bx[0])cl.set(B.px,[e.id,this.t])}
  if(!bx){B.path=null;const r=M.roomMid(M.ROOMS[(e.id+((this.t/9)|0))%9]);tryIt(r.x,r.z,0)}
  if(!bx)return;const L=F.path(bx[0],bx[1]);if(!L){B.path=null;return}
  // straighten the way
  const pts=L.map(q=>M.navP(q));pts[pts.length-1]=bx;const out=[];let i=0;let cx=P.x,cz=P.z;while(i<pts.length-1&&out.length<6){let j=Math.min(pts.length-1,i+12);while(j>i+1&&!M.clearLine(cx,cz,pts[j][0],pts[j][1]))j--;out.push(pts[j]);cx=pts[j][0];cz=pts[j][1];i=j}if(!out.length)out.push(bx);B.path=out}
};
