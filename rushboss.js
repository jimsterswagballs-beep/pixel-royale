// v133 "Boss Rush": the bosses. The attacks are the ones of the old game, laid out on the floor of an arena; a few new ones use the height
// (rings and low walls you jump over) or the arena itself (burners, a car, mushrooms, the train). All of this runs on the host only.
import {clamp} from './data.js';
import {ATT2,ATK2,helpers2} from './rushboss2.js';
import {plan,ATT3,PURE} from './rushplan.js';
import {wild,ATT4,lastNote} from './rushwild.js';
import {ZATT,zachHost} from './rushzach.js';
import {DATT,doomHost} from './rushdoom.js';
import {CATT,cgHost,CG_ATK} from './rushcg17.js';
import {G2ATT,cg2Host,G2_ATK} from './rushcg2.js';
import {G3ATT,cg3Host,G3_ATK} from './rushcg3.js';
import {rushCard} from './rushcard.js';
import {partyStep,partyBots} from './rushparty.js';
import {TXT} from './rushtext.js';
export const OY=500;
const R=Math.random,PI=Math.PI,TAU=PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),rnd=(a,b)=>a+R()*(b-a),r1=v=>Math.round(v*100)/100,ang=(a,b,c,d)=>Math.atan2(c-a,d-b),df=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
export const BD=[
 {n:'Xiao Long Bao',ti:'The Steamed Tyrant',bs:[['bao',2400]],c:'#ffcf5a',c2:'#ff8a1f'},
 {n:'UnCoolguy16',ti:'The Uncool Twin',bs:[['ucg',3500]],c:'#ff5a5a',c2:'#8a0018'},
 {n:'Evil Fung',ti:'The Bubble Bouncer',bs:[['fung',4800]],c:'#44eaff',c2:'#bd55ff'},
 {n:'The Unlikely Alliance',ti:'Bao & UnCoolguy16',bs:[['bao',2400],['ucg',3500]],c:'#ffe08a',c2:'#ff5a5a'},
 {n:'Evil Zach',ti:'The Bootleg Zach',bs:[['zach',6000]],c:'#f9e84c',c2:'#fa3152'},
 {n:'Fella',ti:'The Walk-Off Menace',bs:[['fella',8800]],c:'#ff465f',c2:'#ffdf8b'},
 {n:'The Hover Trio',ti:'Will, Jackson & Mason',bs:[['will',3333],['jackson',3750],['mason',2500]],c:'#9dffb0',c2:'#2fb7ff'},
 {n:'Darrel',ti:'The Random Kid',bs:[['darrel',9000]],c:'#ffe94a',c2:'#2fd1ff'},
 {n:'Hateful Doom',ti:'The song is almost over',bs:[['doom',9999]],c:'#ff1c3a',c2:'#2a5bff'},
 // Coolguy17's Rush (rushrun.js)
 {n:'Coolguy17',ti:'The Villain',bs:[['cg17',5200]],c:'#9fe8ff',c2:'#ff8a2a'},
 {n:'Coolguy17',ti:'The Rematch',bs:[['cg17b',7200]],c:'#ff6a80',c2:'#8a5cff'},
 {n:'Coolguy17',ti:'Second Last Stand',bs:[['cg17c',9000]],c:'#ff9a2a',c2:'#ff3a1a'}];
// the colours, names and pictures of everybody you fight
export const WHO={bao:['Xiao Long Bao','#ffcf5a','#ff8a1f','bao'],ucg:['UnCoolguy16','#ff6060','#7a0010','ucg'],fung:['Evil Fung','#44eaff','#bd55ff','fung0'],zach:['Evil Zach','#f9e84c','#fa3152','ezach'],fella:['Fella','#ff364e','#ffdf8b','fella'],will:['Will','#9dffb0','#2fb7ff','will'],jackson:['Jackson','#ff9a3c','#ff3d00','jackson'],mason:['Mason','#7dd3ff','#2050ff','mason'],darrel:['Darrel','#ffe94a','#2fd1ff','darrel'],doom:['Hateful Doom','#ff1c3a','#2a5bff','doom0'],cg17:['Coolguy17','#9fe8ff','#ff8a2a','cg17'],cg17b:['Coolguy17','#ff6a80','#8a5cff','cg17b'],cg17c:['Coolguy17','#ff9a2a','#ff3a1a','cg17c']};
export const DOOMT=157;
// the Encore is as long as its song, and every wave starts on a beat of it
export const ENC=59.4,BEAT=60/90,BEAT0=.03;
// what each of them does in each part. A name twice comes up twice as often
const ATK={
 bao:[['steam','chop','ladle','boil','dbounce','sticks','lanterns','noodle','vents','roll'],['dish','vents','boil','boil','roll','noodle','lanterns','burners','piston','soup','cage','ladle','sticks','spiral'],['dish','boil','boil','noodle','roll','roll','vents','pin','basket','burners','lanterns','cross','piston','sticks','cage']],
 ucg:[['pistol','cactus','pipe','hitrun','lasers','fan','rollers','wallrun'],['blackout','wallrun','press','lasers','lasers','hitrun','rollers','sniper','mines','whip','car','ricochet','cactus'],['blackout','press','wallrun','lasers','lasers','hitrun','hitrun','slam','pstorm','pthrow','car','rollers','sniper','whip','hell','lattice']],
 fung:[['spray','slap','spat','jelly','trapb','loom','tour','current','arms'],['flood','tour','jnet','whirl','arms','arms','current','trapb','prison','tidal','geyser','slap','fog','tsunami'],['flood','whirl','tour','laser','laser','arms','arms','current','current','jnet','bmeteor','tornado','pop','prison','tsunami','slap']],
 duo:[['toss','twin','echo','tag','train','crossf','chop','strips'],['toss','toss','cage','link','strips','strips','train','blossom','pincer','reg','press','dish'],['toss','toss','link','strips','strips','train','rain','barrage','blossom','rollers','basket','reg','dish']],cg17:CG_ATK,cg17b:G2_ATK,cg17c:G3_ATK,...ATK2};
export const rushBoss={
 // ------------------------------------------------------------------ what attacks are made of
 bzP(L,o){const c=this.bz,F=[],v=o.k||o.gw||c.bi===7?1:this.bzDiff().sv;for(const q of L)F.push(r1(q[0]),r1(q[1]),r1(q[2]),r1(q[3]<24?q[3]*v:q[3]));const n=c.nid;c.nid+=L.length;this.bzE({a:'p',n,L:F,o})},
 // a marked spot (or a lane, when it has a length) and what happens there
 // h: how long it stays dangerous after that (only the host uses it). Gives back the number of the mark, for a bluff
 bzW(o,f){const c=this.bz;if(f&&o.d>.7&&c.st==='fight'&&PURE.has(c.cur))o.d=Math.max(.6,o.d*this.bzDiff().ow);if(f)o.d=this.bzOn(o.d);const id=c.wid=(c.wid||0)%9999+1;this.bzE({a:'w',x:r1(o.x),z:r1(o.z),r:r1(o.r||1),w:o.a===undefined?undefined:r1(o.a),l:o.l===undefined?undefined:r1(o.l),d:r1(o.d),g:o.g,c:o.c,id});if(c.rec&&(f||c.cur==='cdash')&&!c.cur.startsWith('x_'))c.rec.L.push({x:o.x,z:o.z,r:o.r||1,a:o.a,l:o.l,d:o.d,t:c.T-c.rec.t});if(o.h){const w=c.W[c.W.length-1];if(w)w.h=o.h}if(f)this.bzLater(o.d,f);return id},
 bzBoom(x,z,r,dmg,c,o){this.bzE(Object.assign({a:'x',x:r1(x),z:r1(z),r:r1(r),c},o));this.bzHurtIn(x,z,r,dmg)},
 bzZone(x,z,r,life,d,c,k,hi){const t=this.bz.T;this.bzE({a:'z',x:r1(x),z:r1(z),r:r1(r),l:life,d,c,g:k,hi});void t},
 bzRing(x,z,v,d,c,w=0){this.bzE({a:'s',x:r1(x),z:r1(z),v,d,c,w})},
 bzFan(b,n,gap,v,o,a0){const T=this.bzTarget(b);if(!T)return;let a=a0===undefined?ang(b.x,b.z,T.x,T.z):a0;if(a0===undefined&&R()<.55){const[x,z]=this.bzLead(T,Math.min(1,D(b.x,b.z,T.x,T.z)/(v*.86)),.5);a=ang(b.x,b.z,x,z)}this.bzP(Array.from({length:n},(_,k)=>[b.x+Math.sin(a)*1.6,b.z+Math.cos(a)*1.6,a+(k-(n-1)/2)*gap,v]),o)},
 bzCirc(x,z,n,v,o,off=R()*TAU,gap=-9,gw=.5){const L=[];for(let k=0;k<n;k++){const a=off+k*TAU/n;if(gap>-9&&df(a,gap)<gw)continue;L.push([x,z,a,v])}this.bzP(L,o)},
 bzIn(x,z,m=1.5){const a=this.bz.arena;if(a.round){const l=Math.hypot(x,z),k=l>a.hx-m?(a.hx-m)/l:1;return[x*k,z*k]}return[clamp(x,-a.hx+m,a.hx-m),clamp(z,-a.hz+m,a.hz-m)]},
 // jumps from spot to spot and slams down on each
 bzCombo(b,n,r,d,c,after,g){const T=this.bzTarget(b);if(!T)return;b.mode='busy';const x0=b.x,z0=b.z,two=.3,C=this.bz;let t=.62;for(let i=0;i<n;i++){const f=(i+1)/n;this.bzLater(t-.62+i*.42-(i?.0:0),()=>{if(b.hp<=0||b.brk>this.bz.T)return;const T2=this.bzTarget(b)||T,[x,z]=this.bzIn(x0+(T2.x-x0)*f,z0+(T2.z-z0)*f);const w=C.B.length>1||i||C.W.length||C.S.length||C.L.length?this.bzFit({x,z,r,d:.62},2):.62;b.jx=[b.x,b.z,x,z,this.bz.T,w];this.bzW({x,z,r,d:w,c,g},()=>{if(b.hp<=0||b.brk>this.bz.T)return;b.x=x;b.z=z;b.y=0;b.jx=null;this.bzBoom(x,z,r,d,c);if(after)after(x,z,i)})})}this.bzLater(.62+n*.42+.3+two,()=>{b.mode=null;b.y=0});b.cd=1.5+n*.42},
 // ------------------------------------------------------------------ the clock of a boss
 bzAtt(k){return ZATT[k]||DATT[k]||CATT[k]||G2ATT[k]||G3ATT[k]||ATT4[k]||ATT[k]||ATT2[k]||ATT3[k]},
 // a jump that is under way
 bzJx(b){const c=this.bz,[x0,z0,x1,z1,t0,d]=b.jx,u=clamp((c.T-t0)/d,0,1);b.x=x0+(x1-x0)*u;b.z=z0+(z1-z0)*u;b.y=Math.sin(u*PI)*(b.jx[6]||b.jh||3.4);b.yaw=ang(x0,z0,x1,z1)},
 bzBosses(dt){const c=this.bz;if(c.st==='enc'){this.bzEncore(dt);return}if(c.st!=='fight')return;const n=c.B.length,two=n===2,tri=n===3;if(c.bi===11&&this.bzCg3Tick(dt))return;
  if(c.bi===8&&!c.fin){const L=DOOMT-c.t2;c.t2+=dt;if(L<=0){c.gen++;for(const b of c.B){b.inv=1;b.mode=b.fn=b.jx=null}this.bzE({a:'cl'});this.bzSay(TXT.late,'late');return}
   if((c.chT=(c.chT||2)-dt)<0&&c.B[0].mode!=='song'&&c.B[0].ph>0&&this.diff!=='Easy'){c.chT=this.diff==='Hard'?1.44:1.92;this.bzRaySun()}else if(c.chT<0&&c.B[0].mode!=='song'){c.chT=2.6*(.6+R()*.8);const a=c.arena,w=R()*TAU,x=Math.sin(w)*(a.hx-.5),z=Math.cos(w)*(a.hx-.5);this.bzW({x,z,r:1.2,d:.6,c:'#ff1c3a'},()=>{const q=this.bzTarget({x,z});if(q)this.bzP([[x,z,ang(x,z,q.x,q.z),14]],{g:'ebul',d:12,dk:1,s:1.4,r:.5})})}}
  if(tri&&(c.mpT=(c.mpT===undefined?7:c.mpT)-dt)<0&&!(c.hz>c.T)&&!c.B.some(q=>q.mode==='duo')){c.mpT=9-c.B[0].ph;const T=this.bzTarget({x:0,z:0});if(T)ATT2[c.cur=R()<.5?'foodrain':'horde'].call(this,c.B[0],T,c.B[0].ph)}
  for(let i=0;i<n;i++){const b=c.B[i];if(b.hp<=0)continue;b.t+=dt;this.bzPlan(b,i);const sp=(c.lone?1.25:1)*(this.diff==='Easy'?.85:this.diff==='Hard'?1.2:1)*(c.bi===8?this.bzDiff().sp||1.18:this.bzDiff().ph[Math.min(2,b.ph)])*this.bzCardSp(b),hov=tri||c.bi===8?.75+.35*Math.sin(b.t*2.1+i*2):0;const T=this.bzTarget(b);if(!T)continue;
   if(b.jx){this.bzJx(b);if(b.jx[7])this.bzHurtIn(b.x,b.z,2,b.jx[7],{src:b.last});continue}
   if(b.fn){c.cur=b.last;b.fn(dt,T,b);if(b.mode)continue}
   if(b.k==='darrel'){partyStep.call(this,b,T,dt*sp,dt);continue}
   if(b.stn>c.T){b.sm=3;b.y=Math.max(0,b.y-dt*6);b.st3=1;continue}if(b.st3){b.st3=0;b.sm=0}
   b.yaw=ang(b.x,b.z,T.x,T.z);
   if(!b.mode)this.bzMove(b,T,dt,sp,i,hov);
   this.bzThink(b,T,dt,sp,(two?(R()<.6?ATK.duo:ATK[b.k]):ATK[b.k])[Math.min(2,b.ph)])}},
 // the host's fight and the song stay together, also after a pause, a hidden tab or a song that loaded late
 bzSongAt(c,x=c.encT){const m=this.audio&&this.audio.musicEl,T=performance.now();if(!m||m.readyState<3||m.seeking||T<(c.saT||0)||Math.abs(m.currentTime-x)<.3)return;const S=m.seekable;if(!S.length||S.end(S.length-1)<x+.5)return;   // a song that cannot jump would start again
  c.saT=T+2000;try{m.currentTime=x;if(m.paused)m.play().catch(()=>{})}catch(e){}},
 // the song of the Encore and of the last stand waits while the host has paused. For a guest the fight goes on, so the song does too
 bzHold(p){const c=this.bz,m=this.audio&&this.audio.musicEl;if(!c||!m||this.role==='client'||!(c.ls&&c.st==='fight')&&(c.st!=='enc'||c.encE))return;try{if(p)m.pause();else m.play().catch(()=>{})}catch(e){}},
 // ================================================================== the Encore: both of them stand on their speakers while the song plays, and throw everything
 bzEncore(dt){const c=this.bz,a=c.arena;c.encT+=dt;if(!c.encE)this.bzSongAt(c);if(c.encT>ENC-1.4&&!c.encE){c.encE=1;c.gen++;this.bzE({a:'cl'});for(const e of this.list)if(e.knocked){e.knocked=false;e.hp=Math.round(e.maxHp*.4);this.bzE({a:'rv',i:e.id,b:-1})}this.bzE({a:'ence'});return}
  if(c.encE)return;const B=c.B[0],U=c.B[1],bt=(c.encT-BEAT0)/BEAT;if(c.encF){for(const q of[B,U])if(q.jx)this.bzJx(q);else q.y=Math.max(0,q.y-dt*8)}else{B.x=-a.hx+3.5;B.z=U.z=-a.hz+3;U.x=a.hx-3.5;B.y=U.y=2.2+.7*Math.abs(Math.sin(bt*PI));B.yaw=.5;U.yaw=-.5}for(const b of c.B)b.t+=dt;
  if((c.hk=(c.hk===undefined?12:c.hk)-dt)<0){c.hk=12;for(const e of this.list){const[x,z]=this.bzIn(rnd(-14,14),rnd(-9,9),2);void e;this.bzE({a:'kk',x:r1(x),z:r1(z)})}this.bzE({a:'snd',n:'cwding'})}
  // Easy keeps the old waves, one at a time. Otherwise the waves come faster, and the one who is not busy joins in on the beat
  const df=this.bzDiff(),easy=this.diff==='Easy',hard=this.diff==='Hard',EW=easy?ENCE:ENCW;if(c.encF||c.wn!==undefined&&bt<c.nb)return;if(c.wn===undefined){c.wn=-1;c.nb=easy?4:3;return}const n=++c.wn,[k,q,nm,vo,vn]=EW[n]||['last'];if(k==='last'){lastNote(this,Math.max(5,Math.floor(86-bt)),BEAT);return}c.nb+=q;const T=this.bzTarget({x:0,z:0});if(!T)return;const b=['fan','sniper','lattice','press','rollers','lasers'].includes(k)?U:B;b.sm=2;this.bzLater(.5,()=>{b.sm=0});this.bzName(nm,n%2?'#ff7a7a':'#ffd34a');if(vo)this.bzVoice(b===B?U:B,vo,vn+(hard?1:0),BEAT,BEAT/df.wn);
  c.cur=k;if(k==='smash'){for(let i=0;i<(hard?7:6);i++)this.bzLater(i*BEAT/2,()=>{const e=this.bzAny(T),[x,z]=i%2&&!easy?this.bzLead(e,.9,3):this.bzIn(e.x+(i?rnd(-6,6):0),e.z+(i?rnd(-5,5):0),3);this.bzMay({x,z,r:4,d:BEAT*1.5,c:i%2?'#ff6060':'#ffcf5a'},()=>{this.bzBoom(x,z,4,18,i%2?'#ff6060':'#ffcf5a');if(i%2&&this.bzHop(x,z,8))this.bzRing(x,z,8,11,'#ffd34a')})})}
  else if(k==='rails'){const Y=a.rails,f=R()<.5?0:1;for(let i=0;i<2;i++)this.bzLater(i*2*BEAT,()=>this.bzAtt('train').call(this,b,Object.assign({},T,{z:Y[(f+i)%2]}),1))}
  else if(k==='jump'){for(let i=0;i<q-1;i++)this.bzLater(i*BEAT,()=>this.bzRing((i%2?1:-1)*(a.hx-3.5),-a.hz+3,13,13,i%2?'#ff6060':'#ffcf5a'))}
  else this.bzAtt(k).call(this,b,T,hard?2:1)},
 // ================================================================== bots: keep a distance, stay out of what is marked, jump over rings, pick friends up
 bzBots(dt){const c=this.bz,T=c.T,a=c.arena;for(const e of this.list){if(!e.bot)continue;const z=e.bz,P=e.pos,inp={f:0,s:0,jump:false,jumpP:false,sprint:false,crouch:false,crouchP:false},Q=e.bzB||(e.bzB={s:R()<.5?1:-1,t:0});if(e.knocked){this.move(e,inp,dt);e.flags=this.packFlags(e);continue}
   const b=this.bzNear(e)||c.B[0];if((Q.t-=dt)<0){Q.t=1.2+R()*2.4;Q.s=R()<.5?1:-1}
   const dan=(x,z2)=>{let s=0;for(const w of c.W){if(w.l){const dx=x-w.x,dz=z2-w.z,al=dx*Math.sin(w.w)+dz*Math.cos(w.w),pe=Math.abs(dx*Math.cos(w.w)-dz*Math.sin(w.w));if(pe<w.r+.8&&al>-1&&al<w.l)s+=3+(w.r+.8-pe)*.45}else{const d=D(x,z2,w.x,w.z);if(d<w.r+.8)s+=3+(w.r+.8-d)*.45}}for(const w of c.X)if(w.k==='mv'){const o=(T-w.t)*w.v,dx=x-w.x,dz=z2-w.z,al=dx*Math.sin(w.w)+dz*Math.cos(w.w),pe=Math.abs(dx*Math.cos(w.w)-dz*Math.sin(w.w));if(pe<w.r+.8&&al>o-(w.g==='train'?33:6))s+=3+(w.r+.8-pe)*.45}for(const w of c.E)if(T<w.end){const vx=w.x1-w.x0,vz=w.z1-w.z0,u=clamp(((x-w.x0)*vx+(z2-w.z0)*vz)/(vx*vx+vz*vz||1),0,1);if(D(x,z2,w.x0+vx*u,w.z0+vz*u)<1.5)s+=1.3}for(const w of c.Z)if(T<w.end&&D(x,z2,w.x,w.z)<w.r+.8)s+=w.d?2.4:.6;for(const w of c.C){const d=D(x,z2,w.x,w.z);const q=w.hf+.25-df(ang(w.x,w.z,x,z2),w.w);if(d<w.r+.8&&q>0)s+=3+Math.min(w.r+.8-d,q*d)*.45}if(c.sf)s+=Math.min(6,Math.min(...c.sf.L.map(q=>Math.max(0,D(x,z2,q[0],q[1])-q[2]+.9)))*.9);if(c.fl)s+=Math.min(9,Math.min(...a.pads.map((q,i)=>c.fl.no&&c.fl.no.includes(i)?99:D(x,z2,q.x,q.z)))*.5);for(const w of c.U)if(T<w.end)s+=Math.max(0,2-D(x,z2,w.x,w.z)*.25);s+=partyBots.call(this,x,z2,e);const o=c.B[0];if(c.ult&&o&&Math.abs(z2-o.z)<4.6)s+=3;for(const p of c.P){const t=.32,d=D(x,z2,p.x+p.vx*t,p.z+p.vz*t),d2=D(x,z2,p.x+p.vx*.12,p.z+p.vz*.12);if(d<p.r+1.1)s+=1.6;if(d2<p.r+.9)s+=1.6}for(const q of c.B)if(q.hp>0&&c.st==='fight'&&D(x,z2,q.x,q.z)<q.R+1.4)s+=1;const[ix,iz]=this.bzIn(x,z2,1);if(ix!==x||iz!==z2)s+=1.4;return s};
   let hurt=null;for(const f of this.list)if(f!==e&&f.knocked&&(!hurt||D(f.pos.x,f.pos.z,P.x,P.z)<D(hurt.pos.x,hurt.pos.z,P.x,P.z)))hurt=f;
   const want=z.ch==='za'?3.4:z.ch==='ad'?6.4:z.ch==='ja'?6:10,l=D(b.x,b.z,P.x,P.z)||1,nx=(b.x-P.x)/l,nz=(b.z-P.z)/l;let gx,gz;if(hurt){gx=hurt.pos.x-P.x;gz=hurt.pos.z-P.z;const q=Math.hypot(gx,gz)||1;gx/=q;gz/=q;if(q<1.8)gx=gz=0}else{const w=clamp((l-want)/3,-1,1);gx=nx*w-nz*Q.s*.75;gz=nz*w+nx*Q.s*.75}
   const gw=dan(P.x,P.z)>2.5?.3:.9;let bs=1e9,mx=0,mz=0;for(let k=0;k<9;k++){const q=k*TAU/8,x=k<8?Math.sin(q):0,z2=k<8?Math.cos(q):0,s=dan(P.x+x*2.2,P.z+z2*2.2)-(x*gx+z2*gz)*gw;if(s<bs){bs=s;mx=x;mz=z2}}
   e.yaw=Math.atan2(-(b.x-P.x),-(b.z-P.z));e.pitch=0;const sy=Math.sin(e.yaw),cy=Math.cos(e.yaw);inp.f=-sy*mx-cy*mz;inp.s=cy*mx-sy*mz;
   for(const s of c.S){const r=(T-s.t0)*s.v,d=D(P.x,P.z,s.x,s.z)-r;if(d>.2&&d<s.v*.24&&R()<.8){inp.jump=inp.jumpP=true}}
   for(const s of c.L){const dx=P.x-s.x,dz=P.z-s.z,l2=dx*Math.sin(s.w)+dz*Math.cos(s.w)-(T-s.t0)*s.v,pe=Math.abs(dx*Math.cos(s.w)-dz*Math.sin(s.w));if(pe<s.r&&l2>.2&&l2<s.v*.24&&R()<.7)inp.jump=inp.jumpP=true}for(const s of c.E)if(T>s.t0-.2&&T<s.end){const vx=s.x1-s.x0,vz=s.z1-s.z0,u=clamp(((P.x-s.x0)*vx+(P.z-s.z0)*vz)/(vx*vx+vz*vz||1),0,1);if(D(P.x,P.z,s.x0+vx*u,s.z0+vz*u)<1.6&&R()<.5)inp.jump=inp.jumpP=true}for(const q of c.B)if((q.k==='bao'||q.k==='jackson'||q.k==='doom'||q.k==='fung')&&q.mode==='beam'&&q.aux){const dx=P.x-q.x,dz=P.z-q.z,pe=Math.abs(dx*Math.cos(q.yaw)-dz*Math.sin(q.yaw)),al=dx*Math.sin(q.yaw)+dz*Math.cos(q.yaw);if(al>0&&pe<2.6&&R()<.6)inp.jump=inp.jumpP=true}
   if(dan(P.x,P.z)>4&&z.dash<=0&&R()<dt*5){this.bzDash(e,inp,20,.2);z.dash=1.4}
   if(z.ch!=='ad'||1){const near=l<(z.ch==='za'?6:z.ch==='ad'?8:26);if(near&&z.atk<=0&&c.st==='fight'&&z.hide<=0)this.bzAttack(e);if(c.st==='fight'&&R()<dt*.8){const k=R()*3|0;if(!(k===2&&z.ch==='za'&&l>12)&&z.cd[k]<=0)this.bzUse(e,k,inp)}}
   if(c.light===3||c.light===2&&R()<.6){inp.f=inp.s=0;inp.jump=inp.jumpP=false}
   this.move(e,inp,dt);e.flags=this.packFlags(e)}},
};
// ==================================================================== the attacks. b: who, T: whom, p: which part of the fight (0 to 2)
const DUMP={g:'dump',d:13,n:2},EB={g:'ebul',d:13},CH={g:'chop',d:14},PI_={g:'pipe',d:14,n:6},BU={g:'bubble',d:12,n:1};
const ATT={
 // ---- Xiao Long Bao
 steam(b,T,p){for(let k=0;k<8+p*3;k++){const a=k*2.4,r=k*1.15,[x,z]=this.bzIn(T.x+Math.cos(a)*r,T.z+Math.sin(a)*r);this.bzW({x,z,r:2.5,d:.85+k*.11,g:'dump',c:'#ffb04a'},()=>this.bzBoom(x,z,2.5,18+p*3,'#ffe08a',{g:'dump'}))}b.cd=2.6},
 chop(b,T,p){for(let k=0;k<4+p*2;k++)this.bzLater(.3+k*.15,()=>{const q=this.bzTarget(b);if(q)this.bzP([[b.x,b.z,ang(b.x,b.z,q.x,q.z)+rnd(-.16,.16),17]],CH)});b.cd=2.2},
 ring(b,T,p){for(let w=0;w<1+(p>0?1:0);w++)this.bzLater(.35+w*.6,()=>this.bzCirc(b.x,b.z,16+p*4,8,{...DUMP,l:5},undefined,rnd(-PI,PI)));b.cd=2.4},
 spiral(b){b.mode='spin';let t=0,a=R()*TAU,n=0;b.fn=dt=>{t+=dt;if((n-=dt)<0){n=.09;a+=.5;this.bzP([[b.x,b.z,a,9],[b.x,b.z,a+PI,9]],{...DUMP,l:5})}if(t>3){b.mode=b.fn=null;b.cd=1.5}}},
 // giant chopsticks: two lanes that come down like a pair, then a ring
 sticks(b,T,p){for(let i=0;i<1+p;i++)this.bzLater(i*.75,()=>{const q=this.bzTarget(b);if(!q)return;const a=ang(b.x,b.z,q.x,q.z)+(i%2?PI/2:0),X=q.x-Math.sin(a)*20,Z=q.z-Math.cos(a)*20;for(const s of[-1,1]){const x=X+Math.cos(a)*s*1.5,z=Z-Math.sin(a)*s*1.5;this.bzW({x,z,a,l:40,r:.95,d:.85,c:'#ffd27a'},()=>{this.bzE({a:'stk',x:r1(x),z:r1(z),w:r1(a)});this.bzLane(x,z,a,40,.95,22)})}});b.cd=2.4+p*.5},
 cage(b,T,p){const a=this.bz.arena,go=q=>{const gap=R()*8|0,L=[];for(let k=0;k<11;k++){if(k===gap||k===gap+1)continue;L.push([q*-(a.hx+3),-a.hz+1+k*(a.hz*2-2)/10,q>0?PI/2:-PI/2,12.5])}this.bzP(L,{...CH,n:0,w:1,l:6,sd:1})},d=R()<.5?1:-1;go(d);if(p>0)this.bzLater(1.1,()=>go(-d));b.cd=3},
 soup(b,T,p){for(let k=0;k<3+p;k++){const[x,z]=this.bzIn(T.x+rnd(-11,11),T.z+rnd(-8,8),3);this.bzW({x,z,r:3.6,d:1,c:'#ffd36b'},()=>this.bzZone(x,z,3.6,6,12,'#ffcf5a','soup'))}b.cd=2.6},
 // his arena: the burners of the stove
 burners(b,T,p){const F=this.bz.arena.spots.map(q=>[D(q[0],q[1],T.x,T.z)+rnd(0,9),q]).sort((x,y)=>x[0]-y[0]).slice(0,2+p).map(q=>q[1]);for(const[x,z]of F)this.bzW({x,z,r:4.3,d:1.25,c:'#ff5a1a'},()=>this.bzZone(x,z,4.3,3.2,20,'#ff7a1a','fire',3.4));b.cd=2.6},
 piston(b){const a=this.bz.arena,off=rnd(-2,2);for(let i=0;i<5;i++){const x=-a.hx*.8+i*a.hx*.4+off;this.bzW({x,z:-a.hz-2,a:0,l:a.hz*2+4,r:1.1,d:.95,c:'#ffb04a'},()=>this.bzP(Array.from({length:6},(_,j)=>[x,-a.hz-1-j*2.4,0,14]),{...DUMP,l:4,w:1}))}b.cd=2.8},
 flower(b){for(let w=0;w<4;w++)this.bzLater(.25+w*.5,()=>this.bzCirc(b.x,b.z,22,7.5+w*.8,{...DUMP,l:6},w*.5,w*1.1));b.cd=3.2},
 ladle(b,T,p){this.bzCombo(b,3,4.6,22,'#ffcf5a',(x,z)=>{if(p>0)this.bzCirc(x,z,8,8,{...DUMP,l:3})});b.cd+=.8},
 dbounce(b){this.bzFan(b,5,.3,11.5,{...DUMP,s:1.8,r:.62,b:4,l:6});b.cd=2.3},
 // rolling pin: one slam, two rings to jump over
 pin(b){b.mode='busy';b.jx=[b.x,b.z,b.x,b.z,this.bz.T,.8];this.bzW({x:b.x,z:b.z,r:6.5,d:.8,c:'#ffb347'},()=>{b.jx=null;b.y=0;this.bzBoom(b.x,b.z,6.5,26,'#ffe08a');for(let i=0;i<3;i++)this.bzLater(i*.55,()=>this.bzRing(b.x,b.z,12,16,'#ffd34a'));b.mode=null});b.cd=3.4},
 cross(b){const a=this.bz.arena;for(let k=0;k<12;k++)this.bzLater(.2+k*.13,()=>{const s=k%4,x=s===0?-a.hx:s===1?a.hx:rnd(-a.hx,a.hx),z=s===2?-a.hz:s===3?a.hz:rnd(-a.hz,a.hz);this.bzW({x:x*.96,z:z*.94,r:.9,d:.45,c:'#ffe9a8'},()=>{const q=this.bzTarget({x,z});if(q)this.bzP([[x,z,ang(x,z,q.x,q.z),18]],{...CH,w:1})})});b.cd=3},
 // a steamer basket as big as a car
 basket(b,T){const[x,z]=this.bzIn(T.x+T.vx*.5,T.z+T.vz*.5,4);this.bzW({x,z,r:5,d:1.25,c:'#ff9a3c'},()=>{this.bzE({a:'bsk',x:r1(x),z:r1(z)});this.bzBoom(x,z,5,30,'#ffe9a8');this.bzRing(x,z,11,15,'#ffd34a');this.bzCirc(x,z,14,8,{...DUMP,l:4})});b.cd=2.4},
 barrage(b){for(let v=0;v<3;v++)this.bzLater(.45+v*.3,()=>this.bzFan(b,5,.13,14+v*1.2,DUMP));b.cd=2.6},
 // ---- UnCoolguy16
 pistol(b,T,p){b.gun=1;for(let n=0;n<2+p;n++)for(let k=0;k<3;k++)this.bzLater(.45+n*.8+k*.12,()=>this.bzFan(b,1,0,19,EB));this.bzLater(.6+(2+p)*.8,()=>{b.gun=0});b.cd=1.6+p*.6},
 cactus(b,T,p){for(let k=0;k<5+p*2;k++){const[x,z]=this.bzIn(T.x+(k-(4+p*2)/2)*2.7+rnd(-.6,.6),T.z+rnd(-4,4));this.bzW({x,z,r:1.6,d:.8+k*.05,g:'cactus',c:'#6adf6a'},()=>{this.bzBoom(x,z,1.6,19,'#6adf6a',{g:'cactus',up:1});this.bzLater(.5,()=>this.bzCirc(x,z,5,8,{g:'ebul',s:.8,r:.35,d:10,l:2}))})}b.cd=2.5},
 pipe(b,T,p){b.mode='pipe';b.aux=1;this.bzW({x:b.x,z:b.z,r:6,d:.65,c:'#ff7a7a'});let t=-.65,a=R()*TAU;b.fn=(dt,Q)=>{t+=dt;const l=D(b.x,b.z,Q.x,Q.z)||1,v=t<0?5:7.4;b.x+=(Q.x-b.x)/l*v*dt;b.z+=(Q.z-b.z)/l*v*dt;[b.x,b.z]=this.bzIn(b.x,b.z,2);a+=dt*7.5;b.yaw=a;if(t>0)for(const s of[2.6,4.2,5.6])for(const e of this.list)if(this.bzUp(e)&&D(b.x+Math.sin(a)*s,b.z+Math.cos(a)*s,e.pos.x,e.pos.z)<1.3&&e.pos.y-OY<2.4)this.bzHit(e,24,{x:b.x,z:b.z});if(t>1.6+p*.4){b.mode=b.fn=null;b.aux=0;b.cd=1.6}}},
 charge(b,T,p){b.mode='charge';const a=ang(b.x,b.z,T.x,T.z);this.bzW({x:b.x,z:b.z,a,l:26,r:2.3,d:.8,c:'#ff5a5a'});let t=-.8;b.yaw=a;b.fn=dt=>{t+=dt;b.yaw=a;if(t<0)return;b.x+=Math.sin(a)*34*dt;b.z+=Math.cos(a)*34*dt;const[x,z]=this.bzIn(b.x,b.z,1.8),hit=x!==b.x||z!==b.z;b.x=x;b.z=z;this.bzHurtIn(b.x,b.z,2,24);if(hit||t>.72){b.mode=b.fn=null;this.bzCirc(b.x,b.z,9+p*3,10.5,EB);this.bzRing(b.x,b.z,9,12,'#ff5a5a');b.cd=1.5}}},
 rings(b,T,p){for(let w=0;w<2+(p>0?1:0);w++)this.bzLater(.3+w*.5,()=>this.bzCirc(b.x,b.z,18,10+w*1.2,EB,w*.35,rnd(-PI,PI)));b.cd=2.6},
 fan(b){b.gun=1;this.bzLater(.4,()=>this.bzFan(b,9,.15,16.5,{...EB,n:.5}));this.bzLater(.9,()=>{b.gun=0});b.cd=2},
 hell(b){b.mode='spin';b.gun=1;let t=0,a=R()*TAU,n=0;b.fn=dt=>{t+=dt;a+=dt*2;b.yaw=a;if((n-=dt)<0){n=.12;this.bzP([0,1,2,3].map(k=>[b.x,b.z,a+k*PI/2,10.5]),{...EB,l:5})}if(t>2.8){b.mode=b.fn=null;b.gun=0;b.cd=1.6}}},
 ricochet(b){this.bzFan(b,5,.25,13.5,{...EB,s:1.2,b:3,l:7});b.cd=2.2},
 sniper(b,T){b.gun=1;for(let k=0;k<3;k++)this.bzLater(.05+k*.62,()=>{const q=this.bzTarget(b)||T,a=ang(b.x,b.z,q.x+q.vx*.35,q.z+q.vz*.35),x=b.x,z=b.z;this.bzW({x,z,a,l:40,r:.45,d:.75,c:'#ff2a3a'},()=>this.bzP(Array.from({length:5},(_,j)=>[x-Math.sin(a)*j*1.1,z-Math.cos(a)*j*1.1,a,36]),{...EB,d:20,l:2}))});this.bzLater(2.2,()=>{b.gun=0});b.cd=2.9},
 mines(b,T){for(let k=0;k<6;k++){const[x,z]=this.bzIn(T.x+rnd(-9,9),T.z+rnd(-7,7));this.bzW({x,z,r:2.3,d:.95,g:'ebul',c:'#ff4a6b'},()=>this.bzZone(x,z,2.3,4.5,13,'#ff4a6b','mine'))}b.cd=2.6},
 whip(b){this.bzCombo(b,3,3.9,20,'#ff9a5a',(x,z)=>this.bzFan({x,z},3,.18,17,EB));b.cd+=.6},
 cross4(b){this.bzFan(b,5,.12,17.5,EB);this.bzP([0,1,2,3].map(k=>[b.x,b.z,k*PI/2+b.t*.4,11.5]),{...EB,b:1,l:5});b.cd=2.1},
 slam(b){b.mode='busy';const q=this.bzTarget(b);if(!q){b.mode=null;return}const[x,z]=this.bzIn(q.x,q.z,2);b.jx=[b.x,b.z,x,z,this.bz.T,1];this.bzW({x,z,r:5.4,d:1,c:'#ff5a5a'},()=>{b.x=x;b.z=z;b.y=0;b.jx=null;b.mode=null;this.bzBoom(x,z,5.4,32,'#ff5a5a');this.bzRing(x,z,11,15,'#ff5a5a');this.bzCirc(x,z,12,10,EB)});b.cd=2.6},
 pstorm(b){b.mode='spin';let t=0,a=0,n=0;b.fn=dt=>{t+=dt;b.yaw+=dt*14;if((n-=dt)<0){n=.13;a+=.55;this.bzP([[b.x,b.z,a,9],[b.x,b.z,a+PI,9]],{...PI_,s:2.0,r:.6,l:3.4})}if(t>2.4){b.mode=b.fn=null;b.cd=1.6}}},
 pthrow(b){this.bzFan(b,3,.3,15,{...PI_,s:3.4,r:1.1,d:22,n:9,k:1});b.cd=1.8},
 lattice(b){const a=this.bz.arena,gap=R()*5|0;for(let r=0;r<5;r++){if(r===gap)continue;const z=-a.hz+2.4+r*(a.hz*2-4.8)/4,s=r%2?1:-1;this.bzW({x:-a.hx*s-2*s,z,a:PI/2*s,l:a.hx*2+4,r:.9,d:.8,c:'#ff5a5a'},()=>this.bzP([0,1,2].map(k=>[-(a.hx+2+k*3)*s,z,PI/2*s,15]),{...PI_,w:1,l:5}))}b.cd=2.7},
 // his arena: somebody drives down the alley without looking
 car(b,T){const a=this.bz.arena,s=R()<.5?1:-1,z=clamp(T.z,-a.hz+2,a.hz-2);this.bzE({a:'snd',n:'horn'});this.bzW({x:-(a.hx+5)*s,z,a:PI/2*s,l:a.hx*2+10,r:2.1,d:1.5,c:'#ffe25a'},()=>this.bzE({a:'mv',u:'car',x:-(a.hx+12)*s,z:r1(z),w:r1(PI/2*s),v:34,r:2.1,l:a.hx*2+24,d:30}));b.cd=2.4},
 // ---- Evil Fung
 spray(b,T,p){for(let w=0;w<3;w++)this.bzLater(.25+w*.3,()=>{const q=this.bzTarget(b)||T,a=ang(b.x,b.z,q.x,q.z),n=7+p*2;this.bzP(Array.from({length:n},(_,k)=>[b.x,b.z,a+(k-(n-1)/2)*.12*(1+w*.35),9.5+w*1.7+(k%3)*1.2]),BU)});b.cd=2.5},
 bwave(b){this.bzCirc(b.x,b.z,20,6.4,{...BU,l:7,b:1});b.cd=2.4},
 slap(b){this.bzCombo(b,3,4.4,22,'#44eaff',(x,z)=>this.bzCirc(x,z,9,7,{...BU,s:1.3,r:.45,l:3.2}),'spat');b.cd+=.6},
 spat(b,T){this.bzFan(b,5,.22,14,{g:'spat',d:19,n:7});const[x,z]=this.bzIn(T.x,T.z);this.bzW({x,z,r:3.6,d:.85,c:'#44eaff',g:'spat'},()=>this.bzBoom(x,z,3.6,20,'#44eaff',{g:'spat'}));b.cd=2.4},
 jelly(b,T,p){for(let k=0;k<4+p;k++){const[x,z]=this.bzIn(T.x+rnd(-10,10),T.z+rnd(-8,8));this.bzW({x,z,r:2.4,d:.9+k*.08,g:'jelly',c:'#db7aff'},()=>{this.bzBoom(x,z,2.4,18,'#db7aff',{g:'jelly'});this.bzP([[x,z,R()*TAU,4.5]],{g:'jelly',d:16,l:5,h:1.1})})}b.cd=2.7},
 loom(b){b.mode='spin';let t=0,a=R()*TAU,n=0;b.fn=dt=>{t+=dt;a+=dt*2.8;if((n-=dt)<0){n=.17;this.bzP([0,1,2].map(k=>[b.x+Math.sin(a+k*TAU/3)*1.5,b.z+Math.cos(a+k*TAU/3)*1.5,a+k*TAU/3+PI/2,7.5]),{...BU,l:5})}if(t>3){b.mode=b.fn=null;b.cd=1.6}}},
 prison(b,T){const a0=R()*TAU;for(let k=0;k<9;k++){const a=a0+k*TAU/9,[x,z]=this.bzIn(T.x+Math.sin(a)*5,T.z+Math.cos(a)*5,.5);this.bzW({x,z,r:1.7,d:.8,g:'bubble',c:'#ab65ff'},()=>this.bzZone(x,z,1.7,3.6,12,'#ab65ff','bub',1.8))}this.bzLater(1.1,()=>this.bzFan(b,5,.14,13,BU));b.cd=2.8},
 tidal(b,T,p){for(let w=0;w<2+(p>1?1:0);w++)this.bzLater(.4+w*.8,()=>this.bzRing(b.x,b.z,10.5,16,'#45eaff'));this.bzLater(.4,()=>this.bzCirc(b.x,b.z,12,10,{...BU,l:6}));b.cd=3},
 geyser(b,T){const a=this.bz.arena,gap=R()*7|0;for(let i=0;i<7;i++){if(i===gap)continue;const q=i*TAU/7+R()*.3,[x,z]=this.bzIn(T.x+Math.sin(q)*rnd(2,8),T.z+Math.cos(q)*rnd(2,8));this.bzW({x,z,r:2.1,d:.95,g:'bubble',c:'#7af0ff'},()=>this.bzZone(x,z,2.1,2.7,15,'#7af0ff','gey',5))}void a;b.cd=2.5},
 spin(b){for(let w=0;w<3;w++)this.bzLater(.15+w*.5,()=>this.bzCirc(b.x,b.z,7,9+w*1.2,{g:'spat',d:16,n:8,l:4.5},w*.4));b.cd=2.6},
 // his arena: spores. You can see less, and it hurts to stand in them
 fog(b,T){for(let k=0;k<4;k++){const[x,z]=this.bzIn(T.x+rnd(-9,9),T.z+rnd(-8,8),4);this.bzW({x,z,r:4.4,d:1.1,c:'#b8ff6a'},()=>this.bzZone(x,z,4.4,7,8,'#a8f05a','spore',2.4))}b.cd=2.4},
 tsunami(b,T){const q=R()*4|0,a=this.bz.arena,A=q*PI/2,gap=1+(R()*9|0),L=[],W=a.hx+1;for(let k=0;k<13;k++){if(Math.abs(k-gap)<1)continue;const s=-W+k*W/6;L.push([-Math.sin(A)*W+Math.cos(A)*s,-Math.cos(A)*W-Math.sin(A)*s,A,9])}this.bzP(L,{...BU,s:2.4,r:.9,d:16,w:1,l:7});void T;b.cd=2.9},
 tornado(b){b.mode='spin';let t=0,a=0,n=0;b.fn=dt=>{t+=dt;a+=dt*3.3;b.yaw+=dt*9;if((n-=dt)<0){n=.15;const w=((3.4-t)*2|0)%3*.22;this.bzP([0,1,2].map(k=>[b.x+Math.sin(a+k*TAU/3)*2.6,b.z+Math.cos(a+k*TAU/3)*2.6,a+k*TAU/3+w,9]),{...BU,l:5,c:.35})}if(t>3.4){b.mode=b.fn=null;b.cd=1.7}}},
 bmeteor(b,T){for(let k=0;k<6;k++){const[x,z]=this.bzIn(T.x+rnd(-8,8),T.z+rnd(-7,7));this.bzW({x,z,r:2.6,d:.9+k*.16,g:'bubble',c:'#c66cff'},()=>{this.bzBoom(x,z,2.6,20,'#c66cff',{g:'bubble'});this.bzCirc(x,z,8,8,{...BU,s:1.2,r:.45,l:3})})}b.cd=2.8},
 pop(b){this.bzFan(b,6,.24,7.5,{...BU,s:2.6,r:.95,d:18,l:2.1,pop:1});b.cd=2.3},
 // a beam that sweeps round. It is low enough to jump over when it is on the floor, and he keeps it there
 laser(b,T,p){b.mode='beam';let t=-1.05,rv=p>1&&R()<this.bzDiff().fk*1.5?1:0;const a0=ang(b.x,b.z,T.x,T.z)-.9,s=R()<.5?1:-1;let a=s>0?a0:a0+1.8;b.yaw=a;this.bzW({x:b.x,z:b.z,a,l:42,r:.8,d:1.05,c:'#7af0ff'});b.fn=dt=>{t+=dt;b.yaw=a;if(t<0)return;if(!b.on){b.on=1;b.aux=1}if(rv===1&&t>1.5){rv=2;this.bzName('He turns round!','#7af0ff')}a+=rv===2?(t<2.3?0:-s*1.5*dt):s*(1.15+.25*t)*dt;b.yaw=a;for(const e of this.list){if(!this.bzUp(e)||e.pos.y-OY>.85)continue;const dx=e.pos.x-b.x,dz=e.pos.z-b.z,al=dx*Math.sin(a)+dz*Math.cos(a),pe=Math.abs(dx*Math.cos(a)-dz*Math.sin(a));if(al>1&&pe<1)this.bzHit(e,26,{par:0,x:b.x,z:b.z})}if(t>(rv?3.8:2.8)){b.mode=b.fn=null;b.on=0;b.aux=0;b.cd=1.8}}},
 helix(b){const T=this.bzTarget(b);if(!T)return;const a=ang(b.x,b.z,T.x,T.z);for(let k=0;k<22;k++)this.bzLater(.2+k*.09,()=>{const w=Math.sin(k*.45)*.85;this.bzP([[b.x,b.z,a+w,11],[b.x,b.z,a-w,11]],BU)});b.cd=3.2},
 // ---- both of them together
 twin(b){const c=this.bz,B=c.B[0],U=c.B[1];for(let k=0;k<17;k++)this.bzLater(.3+k*.1,()=>{const f=k/16;if(B&&(B.hp>0||c.st==='enc'))this.bzP([[B.x,B.z,1.5-f*2.6,12.5]],DUMP);if(U&&(U.hp>0||c.st==='enc'))this.bzP([[U.x,U.z,-1.5+f*2.6,12.5]],EB)});b.cd=3.1},
 echo(b){const a=this.bz.arena,gap=R()*6|0;for(let i=0;i<6;i++){if(i===gap)continue;const z=-a.hz+2+i*(a.hz*2-4)/5;this.bzLater(.6+i*.06,()=>{this.bzP([[-a.hx-2,z,PI/2,13.5]],{...DUMP,w:1,l:5});this.bzP([[a.hx+2,z+1.4,-PI/2,13.5]],{...EB,w:1,l:5})});this.bzW({x:-a.hx,z,r:.9,d:.6,c:'#ffcf5a'});this.bzW({x:a.hx,z:z+1.4,r:.9,d:.6,c:'#ff5a5a'})}b.cd=2.6},
 tag(b){for(const q of this.bz.B)if(q.hp>0&&!q.mode&&!(q.stn>this.bz.T))this.bzCombo(q,2,4.6,22,q.k==='bao'?'#ffd34a':'#ff5a5a');b.cd=3.2},
 crossf(b){for(let w=0;w<2;w++)this.bzLater(.3+w*.6,()=>{for(const q of this.bz.B)if(q.hp>0)this.bzFan(q,5,.13,16,q.k==='bao'?DUMP:EB)});b.cd=2.6},
 pincer(b){for(const q of this.bz.B)if(q.hp>0)this.bzFan(q,3,.24,17,q.k==='bao'?{...DUMP,h:.7}:{...EB,h:.7});b.cd=2.4},
 rain(b,T){for(let k=0;k<8;k++){const[x,z]=this.bzIn(T.x+(k-3.5)*3.4,T.z+(k%2?3:-3));this.bzW({x,z,r:2.8,d:1+k*.05,g:k%2?'ebul':'dump',c:k%2?'#ff5a5a':'#ffcf5a'},()=>this.bzBoom(x,z,2.8,22,k%2?'#ff5a5a':'#ffcf5a',{g:k%2?'ebul':'dump'}))}b.cd=2.7},
 reg(b,T){const gap=R()*6|0;for(let i=0;i<6;i++){if(i===gap)continue;const a=i*TAU/6,[x,z]=this.bzIn(T.x+Math.sin(a)*7,T.z+Math.cos(a)*7);this.bzW({x,z,r:2.8,d:1.05,g:i%2?'ebul':'dump',c:'#ff9a3c'},()=>{this.bzZone(x,z,2.8,2.2,14,'#ff9a3c','mine');this.bzCirc(x,z,8,9,{...(i%2?EB:DUMP),l:3})})}b.cd=3},
 blossom(b){for(let s=0;s<8;s++)this.bzLater(.2+s*.25,()=>{const c=this.bz,q=c.B[s%2]&&(c.B[s%2].hp>0||c.st==='enc')?c.B[s%2]:b,L=[];for(let k=0;k<12;k++){const a=s*.37+k*TAU/12;if(Math.abs(Math.sin(a*2.5+s))>.9)continue;L.push([q.x,q.z,a,8+s*.3])}this.bzP(L,{...(q.k==='bao'?DUMP:EB),l:5.5})});b.cd=3.1},
 // a beam between the two. Stay off the line, or jump it
 link(b){const c=this.bz,[B,U]=c.B;if(!(B.hp>0&&U.hp>0)||B.mode||U.mode||B.stn>c.T||U.stn>c.T){c.cur=b.last='barrage';ATT.barrage.call(this,b);return}B.mode=U.mode='link';const a=c.arena,s=R()<.5?1:-1;let t=0;this.bzE({a:'lk',t:4.2,w:.95});B.fn=dt=>{t+=dt;const q=t*.75*s,R0=Math.min(a.hx,a.hz)*.72;const go=(o,x,z)=>{const k=Math.min(1,dt*3);o.x+=(x-o.x)*k;o.z+=(z-o.z)*k};go(B,Math.sin(q)*R0*1.15,Math.cos(q)*R0);go(U,-Math.sin(q)*R0*1.15,-Math.cos(q)*R0);if(t>.95&&t<4.2)for(const e of this.list){if(!this.bzUp(e)||e.pos.y-OY>.85)continue;const vx=U.x-B.x,vz=U.z-B.z,L=vx*vx+vz*vz||1,u=clamp(((e.pos.x-B.x)*vx+(e.pos.z-B.z)*vz)/L,0,1);if(D(e.pos.x,e.pos.z,B.x+vx*u,B.z+vz*u)<1)this.bzHit(e,20,{par:0,x:B.x+vx*u,z:B.z+vz*u})}if(t>4.3||U.hp<=0||B.hp<=0){B.mode=U.mode=B.fn=null;B.cd=1.6;U.cd=2.4}}},
 // their arena: the last train goes right across the stage
 train(b,T){const a=this.bz.arena,s=R()<.5?1:-1,L=a.rails.map(z=>[Math.abs(z-T.z),z]).sort((x,y)=>x[0]-y[0]),z=L[0][1];this.bzE({a:'snd',n:'train'});const d=this.bzFit({x:-(a.hx+4)*s,z,a:PI/2*s,l:a.hx*2+8,r:2.3,h:1.4,d:1.7});this.bzW({x:-(a.hx+4)*s,z,a:PI/2*s,l:a.hx*2+8,r:2.3,d,c:'#ffe25a'},()=>this.bzE({a:'mv',u:'train',x:-(a.hx+16)*s,z:r1(z),w:r1(PI/2*s),v:40,r:2.3,l:a.hx*2+52,d:34}));b.cd=2.6},
};
Object.assign(rushBoss,{
 bzLane(x,z,a,l,r,dmg){for(const e of this.list){if(!this.bzUp(e))continue;const dx=e.pos.x-x,dz=e.pos.z-z,al=dx*Math.sin(a)+dz*Math.cos(a),pe=Math.abs(dx*Math.cos(a)-dz*Math.sin(a));if(al>-.5&&al<l&&pe<r+.3)this.bzHit(e,dmg,{x:e.pos.x-Math.cos(a),z:e.pos.z+Math.sin(a)})}}});
Object.assign(rushBoss,helpers2,plan,wild,zachHost,doomHost,cgHost,cg2Host,cg3Host);
// the waves of the Encore: what, how many beats until the next one, its name, and what the other one adds on the beat. After the last of them comes the last note (rushwild.js)
const ENCW=[['steam',3,'Dumpling downpour','lane',2],['cage',4,'Chopstick crossing','rain',3],['jump',4,'Jump to the beat','lane',3],['fan',2,'Bullet curtain','rain',1],['lattice',3,'Pipe lattice','rain',2],['smash',4,'Ladle and pipe smash'],['lasers',4,'Laser show','rain',2],['rails',5,'Two trains','rain',4],
 ['twin',5,'Twin sweep','rain',5],['boil',5,'The stage boils'],['jump',4,'Jump to the beat','rain',3],['blossom',4,'Steam blossom','lane',3],['press',6,'Everything comes down'],
 ['strips',5,'Room service'],['smash',4,'Ladle and pipe smash'],['echo',3,'Echo crossfire'],['rollers',4,'Pipe roll','rain',3],['rails',4,'The very last trains','lane',2]];
const ENCE=[['steam',4,'Dumpling downpour'],['cage',4,'Chopstick crossing'],['jump',5,'Jump to the beat'],['fan',3,'Bullet curtain'],['lattice',4,'Pipe lattice'],['smash',5,'Ladle and pipe smash'],['train',4,'The last train'],['twin',6,'Twin sweep'],['press',6,'Everything comes down'],['jump',5,'Jump to the beat'],['blossom',4,'Steam blossom'],['sniper',4,'Sniper alley'],['echo',3,'Echo crossfire'],['smash',5,'Ladle and pipe smash'],['rollers',4,'Pipe roll'],['train',4,'The very last train'],['twin',5,'Twin sweep'],['jump',4,'Jump to the beat']];
export const ATTN=Object.keys(ATT).concat(Object.keys(ATT2),Object.keys(ATT3),Object.keys(ATT4),Object.keys(ZATT),Object.keys(DATT),Object.keys(CATT),Object.keys(G2ATT),Object.keys(G3ATT));export const attOf=k=>ZATT[k]||DATT[k]||CATT[k]||G2ATT[k]||G3ATT[k]||ATT4[k]||ATT[k]||ATT2[k]||ATT3[k];
