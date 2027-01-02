// v137 "Boss Rush": what makes each boss a different fight. How he moves, which attacks follow each other, and his one big moment in the last part.
// Host only, like rushboss.js. Guests get the same events as before.
import {clamp} from './data.js';
import {CG_CHAIN,cgMove} from './rushcg17.js';
import {G2_CHAIN,cg2Move} from './rushcg2.js';
import {G3_CHAIN,cg3Move} from './rushcg3.js';
const R=Math.random,PI=Math.PI,TAU=PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),rnd=(a,b)=>a+R()*(b-a),r1=v=>Math.round(v*100)/100,ang=(a,b,c,d)=>Math.atan2(c-a,d-b);
const EB={g:'ebul',d:13},DUMP={g:'dump',d:13,n:2},BU={g:'bubble',d:12,n:1},EK={g:'eknife',d:14},SA={g:'sauce',d:12,fz:1,n:4};
// ==================================================================== difficulty. share: how often he starts a chain instead of a single attack; gap: pauses inside a chain; cd: pauses after a single attack of a boss who fights alone; open: how long he is open after it; ph: speed in each part; big: pace of the big moment; wn: length of a warning; sv: speed of what they throw; ow: length of the warnings of older attacks (PURE); xv: how many more marks the second voice sets.
// ov: how often a second attack joins in, in each part; lead: how far he aims in front of you; wn: length of the warnings of the newer attacks; fk: how often he bluffs; rc: the time he thinks you need to react
const HOLD={flood:5,dish:2.7,press:3.2,rulers:1.35,lattice:1.3,boil:2.3,lasers:1.5,strips:2.3,march:2.5,mirrors:2.6,echo:1.5,cage:1.8,prison:1.3,rollers:2.9,crowd:3,current:3.2,krain:2.8,vpulse:2.2,pulse:1.5,tidal:2,htile:3,hroll:3.4};
// these fill the floor. With more than one boss nobody else starts anything until they are through
const FULL={dish:2.7,press:3.5,rulers:1.4,strips:1.6,vents:3.2,tag:1.8,toss:1};
// big attacks that move or fill a large part of the floor. They only start once the marks of the one before are through
const CLEAR=['whirlk','batsweep','walkoff','vents','blacksun','usweep','roll','hitrun','whirl','pin','homer','starcut','boil','lasers','march','sdash','feint','slap','ladle','whip','finalcut','mdoor','bootleg','shatter','keys','halves','spearway','cdash','ccross','cshadow','ccage','gcombo','gmirror','gpull','gfence','ghunt','gvault','hpan','hdash','hgong','htile','hroll','hcut','hcook','hlast','dtower','dlava','dpizza'];
// these need the whole floor. They wait until what has broken away has come back
const WHOLE=['keys','halves','spearway','march','lastsong'];
// what you have to jump. Two bosses never ask for it at the same time
const JUMPS=['pulse','ladle2','pin','link','huddle','twig','laser','rollers','cross','cnova','cflame','hgong'];
// the older attacks that are nothing but marks on the floor and what comes out of them. Their warnings have a fixed length, ow in DIFF makes them shorter
export const PURE=new Set(['steam','sticks','soup','burners','piston','cactus','mines','lattice','sniper','spat','jelly','prison','geyser','fog','bmeteor','rain','reg','lanterns','press','trail','burgers','mirrors','finalcut','krain','homer','sauce','saus','bdrop','horde','bfire','echoes','march']);
export const DIFF={Easy:{share:.35,gap:1.25,cd:1,open:1.5,ph:[1,1,1],big:1.25,ov:[0,.12,.22],lead:.25,wn:1.3,fk:0,rc:.45,sv:1,ow:1,xv:0},Normal:{share:.7,gap:.7,cd:.6,open:.7,ph:[1.25,1.36,1.5],big:1,ov:[.85,.9,.9],lead:1,wn:.79,fk:.35,rc:.26,sv:1.45,ow:.75,xv:4},Hard:{share:.8,gap:.58,cd:.48,open:.5,ph:[1.32,1.45,1.6],big:.92,ov:[.75,.95,1],lead:1,wn:.78,fk:.5,rc:.22,sv:1.55,ow:.72,xv:5}};
// these two bosses are harder than the others. What is not named here is as above; Easy is the same for everybody
const DIFFB={4:{Normal:{gap:.35,cd:.22,open:.34,ph:[1.52,1.64,1.77],ov:[1,1,1],wn:.69,sv:1.75,xv:5},Hard:{gap:.32,cd:.18,open:.28,ph:[1.58,1.71,1.85],ov:[1,1,1],wn:.69,sv:1.86,xv:7}},8:{Normal:{gap:.32,cd:.15,open:.28,sp:1.61,ov:[1,1,1],wn:.69,sv:1.92,xv:7},Hard:{gap:.28,cd:.12,open:.22,sp:1.65,ov:[1,1,1],wn:.67,sv:1.98,xv:8}},
 // Coolguy17: between Evil Fung and the Alliance
 9:{Easy:{gap:.62,cd:.36,open:.9,lead:.8,wn:1.1,sv:1.2,ov:[.4,.55,.65]},Normal:{gap:.31,cd:.15,open:.38,ph:[1.52,1.64,1.78],ov:[1,1,1],wn:.7,sv:1.85,xv:7},Hard:{gap:.32,cd:.16,open:.34,ph:[1.58,1.71,1.86],ov:[1,1,1],wn:.69,sv:1.92,xv:8}},
 // his second fight: a little above the Alliance
 10:{Easy:{gap:.5,cd:.28,open:.8,lead:.9,wn:1.05,sv:1.28,ov:[.55,.7,.8]},Normal:{gap:.3,cd:.15,open:.36,ph:[1.54,1.66,1.8],ov:[1,1,1],wn:.69,sv:1.85,xv:6},Hard:{gap:.3,cd:.15,open:.32,ph:[1.6,1.73,1.88],ov:[1,1,1],wn:.68,sv:1.92,xv:7}},
  // his third fight: the hardest one of his rush. Hard is close to Hateful Doom
  11:{Easy:{gap:.46,cd:.26,open:.75,lead:.95,wn:1.02,sv:1.3,ov:[.6,.75,.85]},Normal:{gap:.3,cd:.15,open:.34,ph:[1.55,1.68,1.84],ov:[1,1,1],wn:.69,sv:1.88,xv:7},Hard:{gap:.27,cd:.12,open:.24,ph:[1.61,1.75,1.92],ov:[1,1,1],wn:.675,sv:1.95,xv:8}}};for(const i in DIFFB)for(const d in DIFFB[i])DIFFB[i][d]={...DIFF[d],...DIFFB[i][d]};
// seconds he stands open after a chain, after a few single attacks, and after the big moment
const OPEN={one:2,duo:1.8,tri:1.6,doom:1.5},BREATH=1.8,OPENBIG=4;
// ==================================================================== chains. A list for each part: attack, pause, attack, pause, attack. The pause counts from the start of an attack, or from its end when he has to finish it himself (jumps, spins, beams).
// The first chain of parts two and three is how that part opens
export const CHAIN={cg17:CG_CHAIN,cg17b:G2_CHAIN,cg17c:G3_CHAIN,
 bao:[[['ladle',.5,'vents'],['steam',1.7,'sticks',1.2,'chop'],['lanterns',1.7,'noodle'],['boil',2.4,'ladle']],
  [['dish',2.7,'boil',2.6,'ladle'],['piston',1.9,'vents',.4,'chop'],['soup',1.5,'noodle'],['roll',.4,'ladle',.5,'vents']],
  [['pin',1.7,'roll',.4,'basket'],['sticks',2.3,'basket',1.7,'chop'],['burners',1.5,'cross',2.3,'ladle'],['boil',2.8,'roll',.4,'chop']]],
 ucg:[[['pistol',1.6,'charge'],['cactus',1.6,'wallrun'],['rollers',3.4,'fan'],['lasers',2,'hitrun']],
  [['blackout',.5,'charge'],['press',2.8,'wallrun'],['mines',1.3,'whip',.4,'ricochet'],['lasers',2,'hitrun',.4,'fan']],
  [['hitrun',.4,'lasers',2.3,'slam'],['car',1.7,'slam',1,'fan'],['wallrun',.5,'sniper',2.5,'hitrun'],['lattice',3.4,'whip',.4,'pthrow']]],
 fung:[[['tour',.6,'spat'],['jelly',1.6,'slap',.4,'spray'],['trapb',2.2,'spat'],['current',3.2,'slap']],
  [['flood',5,'slap',.4,'spray'],['geyser',1.7,'tidal'],['prison',2.8,'tour'],['arms',.5,'slap',.4,'spray']],
  [['arms',.5,'tour',.6,'slap'],['current',3.4,'bmeteor',2.2,'slap'],['whirl',.5,'tidal'],['laser',.4,'bmeteor',2.2,'slap'],['tour',.6,'tsunami',2.8,'pop']]],
 duo:[[['crossf',1.8,'echo'],['chop',1.4,'tag'],['train',2.6,'twin'],['strips',2.8,'tag']],
  [['toss',.7,'crossf'],['link',.5,'pincer'],['cage',2.6,'tag'],['strips',2.6,'toss']],
  [['rain',1.8,'toss'],['train',2.4,'blossom',2.8,'tag'],['barrage',1.7,'link',.5,'crossf'],['strips',2.6,'toss',.6,'crossf']]],
 zach:[[['combo',.3,'mdoor'],['mbounce',2.1,'feint'],['trail',1.9,'mdoor'],['juggle',1.6,'bflash'],['feint',.3,'combo']],
  [['bootleg',.3,'backstab'],['parade',4.6,'starcut'],['mirrors',2.8,'mdoor'],['clones',1.9,'bootleg'],['feint',.3,'parade']],
  [['shatter',1.6,'combo',.3,'bflash'],['mdoor',.3,'starcut',.3,'combo'],['mbounce',2,'whirlk',.4,'feint'],['shatter',1.4,'finalcut',3,'bflash'],['bootleg',.3,'mbounce',2,'starcut']]],
 fella:[[['foul',1.6,'batsweep'],['steal',.5,'bunt'],['pitch',.4,'slide'],['fungo',2.6,'batsweep']],
  [['crowd',3.4,'homer'],['relay',3.4,'batsweep'],['sauce',2,'steal',.5,'pitch'],['changeup',.4,'slide',.4,'fungo']],
  [['walkoff',1.9,'homer',3.3,'batsweep'],['steal',.5,'foul',1.5,'slide'],['crowd',4.4,'pitch',.4,'walkoff'],['fungo',2.4,'changeup',.4,'slide'],['changeup',.3,'walkoff']]],
 will:[[['orbit',3.3,'pulse'],['bugs',1.7,'spirits']],[['orbit',3.2,'pulse'],['haunt',2,'bugs']],[['pulse',2.4,'orbit'],['haunt',1.8,'spirits']]],
 jackson:[[['pinball',1.9,'reload'],['rulers',1.9,'reload']],[['pinball',1.9,'reload'],['rulers',1.8,'reload']],[['twig',.5,'reload'],['trick',2,'pinball']]],
 mason:[[['saus',1.7,'pizza'],['bdrop',2.3,'hotdog']],[['saus',1.7,'pizza'],['bdrop',2.3,'ladle2']],[['saus',1.6,'ladle2'],['fries',2,'pizza']]],
 doom:[[['keys',2.6,'sdash'],['bfire',1.6,'spears',2,'sdash'],['vpulse',1.3,'dspiral'],['echoes',2.1,'spokes'],['nowhere',.3,'vpulse']],
  [['halves',.3,'spokes'],['crumble',1.8,'crescent'],['crumble',2,'gaze'],['well',3.6,'usweep'],['keys',2.4,'usweep'],['sdash',.3,'crescent',.3,'sdash'],['three',.5,'halves']],
  [['spearway',4.4,'sdash',.2,'halves'],['crumble',1.6,'blacksun',.3,'sdash'],['march',3,'usweep'],['spearway',2.6,'sdash'],['usweep',.3,'crescent',.3,'sdash'],['halves',.3,'nowhere',.3,'spokes']]]};
export const BIG={bao:'feast',ucg:'rushh',fung:'hightide',zach:'giant',fella:'grand',doom:'lastsong',cg17:'csol',cg17b:'gbig',cg17c:'hlast',duo:'allrails',tri:'project'};
// after these the floor is still dangerous for a moment, so he waits before he gets tired
const TAIL={hdash:1.2,walkoff:1,pin:1.4,slam:.6,toss:.4};
// ==================================================================== how he moves while he is not attacking. m is his own memory; it starts fresh after every attack that moves him
const go=(b,x,z,v,dt)=>{const dx=x-b.x,dz=z-b.z,l=Math.hypot(dx,dz);if(l<.02)return 0;const s=Math.min(l,Math.min(v,l*4+.6)*dt);b.x+=dx/l*s;b.z+=dz/l*s;return l-s},
 hop=(b,m,x,z,d,h)=>{m.h={x0:b.x,z0:b.z,x1:x,z1:z,t:0,d,h}},
 air=(b,m,dt)=>{const h=m.h,u=Math.min(1,(h.t+=dt)/h.d);b.x=h.x0+(h.x1-h.x0)*u;b.z=h.z0+(h.z1-h.z0)*u;b.y=Math.sin(u*PI)*h.h;if(u<1)return false;m.h=null;b.y=0;return true};
const MOVE={
 // Coolguy17 keeps his distance and flickers away when you come close (rushcg17.js)
 cg17:cgMove(go,hop,air),cg17b:cg2Move(go,hop,air),cg17c:cg3Move(go,hop,air),
 // slow and heavy: one big step at a time, never far from the middle
 bao(b,T,dt,sp,m,rest){if(m.h){if(air(b,m,dt))m.w=[1.2,1,.85][b.ph]/sp;return}if((m.w-=dt)>0||rest)return;const r=3.5+b.ph*1.2,l=Math.hypot(T.x,T.z)||1,k=Math.min(1,r/l),x=T.x*k,z=T.z*k,d=D(b.x,b.z,x,z);if(d<1.3){m.w=.3;return}const s=Math.min(1,(3.6+b.ph*.5)/d);hop(b,m,b.x+(x-b.x)*s,b.z+(z-b.z)*s,.55/sp,.75)},
 // runs to a place at the wall, far away from you, and stands there for a while. That is when you catch up
 ucg(b,T,dt,sp,m,rest){const a=this.bz.arena;if(rest)return;if(m.run>0){m.run-=dt;const q=go(b,m.x,m.z,(8.2+b.ph*.5)*sp,dt);for(const o of a.cover){const x0=o[0]-1.2,z0=o[1]-1.2,x1=o[2]+1.2,z1=o[3]+1.2;if(b.x<=x0||b.x>=x1||b.z<=z0||b.z>=z1)continue;const p=[b.x-x0,x1-b.x,b.z-z0,z1-b.z],i=p.indexOf(Math.min(...p));if(i<2){b.x=i?x1:x0;b.z+=(m.z>b.z?4:-4)*dt}else{b.z=i>2?z1:z0;b.x+=(m.x>b.x?4:-4)*dt}}if(q<.3||m.run<=0){m.run=0;m.st=rnd(2.4,3.1)-b.ph*.25}return}
  if((m.st-=dt)>0)return;let bs=-1e9;const X=a.hx-2.6,Z=a.hz-2.4;for(const[x,z]of[[-X,-Z],[X,-Z],[-X,Z],[X,Z],[-X,0],[X,0],[-9,-Z],[9,-Z],[-9,Z],[9,Z]]){const l=D(b.x,b.z,x,z);if(l<6)continue;const vx=x-b.x,vz=z-b.z,u=clamp(((T.x-b.x)*vx+(T.z-b.z)*vz)/(vx*vx+vz*vz||1),0,1),near=D(T.x,T.z,b.x+vx*u,b.z+vz*u),s=-Math.abs(D(T.x,T.z,x,z)-12.5)-l*.3-(u>.1&&near<3.5?6:0)+R()*3;if(s>bs){bs=s;m.x=x;m.z=z}}m.run=bs>-1e8?1.7:0;if(!m.run)m.st=1},
 // never on the ground for long: two or three jumps, some of them over a mushroom, then a rest
 fung(b,T,dt,sp,m,rest){if(m.h){if(air(b,m,dt)){m.n=(m.n||0)+1;if(m.n>(b.ph>1?3:2)){m.n=0;m.w=1.5/sp}else m.w=.42/sp}return}if((m.w-=dt)>0||rest)return;const P=(this.bz.arena.pads||[]).filter(q=>{const l=D(q.x,q.z,b.x,b.z);return l>4&&l<14&&D(q.x,q.z,T.x,T.z)>3.5});if(P.length&&R()<.35){const q=P[R()*P.length|0];hop(b,m,q.x,q.z,.8/sp,3.2);return}
  const w=ang(T.x,T.z,b.x,b.z)+(R()<.5?1:-1)*rnd(.5,1.4),l=rnd(5.5,8.5);let[x,z]=this.bzIn(T.x+Math.sin(w)*l,T.z+Math.cos(w)*l,2.4);const d=D(x,z,b.x,b.z)||1,k=Math.min(1,9/d);hop(b,m,b.x+(x-b.x)*k,b.z+(z-b.z)*k,.62/sp,2.3)},
 // stays at arm's length and runs round you, and changes his mind about the direction
 zach(b,T,dt,sp,m,rest){if(rest)return;m.s=m.s||(R()<.5?1:-1);if((m.w-=dt)<0){m.w=rnd(1,2.1);m.r=rnd(3.2,4.6);if(R()<.6)m.s*=-1}const l=D(b.x,b.z,T.x,T.z),v=(7.6+b.ph*.5)*sp;if(l>7){go(b,T.x,T.z,v,dt);return}const w=ang(T.x,T.z,b.x,b.z)+m.s*.8,r=m.r||3.8,[x,z]=this.bzIn(T.x+Math.sin(w)*r,T.z+Math.cos(w)*r,2);if(D(x,z,T.x,T.z)<r*.6)m.s*=-1;go(b,x,z,v,dt)},
 // base to base along the lines. On a base he waits for you, and leans out when you come close
 fella(b,T,dt,sp,m,rest){const B=this.bz.arena.bases;if(rest||!B)return;if(m.i===undefined){m.i=0;for(let i=1;i<4;i++)if(D(b.x,b.z,...B[i])<D(b.x,b.z,...B[m.i]))m.i=i;m.go=1}const[bx,bz]=B[m.i];if(m.go){if(go(b,bx,bz,(9.2+b.ph*.5)*sp,dt)<.25){m.go=0;m.w=(2.6-b.ph*.25)/sp}return}
  const l=D(T.x,T.z,bx,bz);if(l<8){const k=Math.min(3.2,Math.max(0,l-3.4))/(l||1);go(b,bx+(T.x-bx)*k,bz+(T.z-bz)*k,4.4*sp,dt)}if((m.w-=dt)>0)return;let n=0,bs=1e9;for(const s of[1,3]){const i=(m.i+s)%4,q=Math.abs(D(T.x,T.z,...B[i])-6)+R()*3;if(q<bs){bs=q;n=i}}m.i=n;m.go=1},
 // drifts as before, but far away from everybody he steps through the dark
 doom(b,T,dt,sp,m,rest){const l=D(b.x,b.z,T.x,T.z)||1;if(l>13&&!rest&&!(b.bkT>this.bz.T)&&b.sm!==2){b.bkT=this.bz.T+6;const w=ang(T.x,T.z,b.x,b.z)+rnd(-.9,.9);this.bzBlink(b,T.x+Math.sin(w)*6.5,T.z+Math.cos(w)*6.5,'#ff1c3a');return}const s=Math.sin(b.t*.5)>0?1:-1,nx=(T.x-b.x)/l,nz=(T.z-b.z)/l,w=rest?0:l>10.2?1:l>6.7?.45:l<2.9?-.3:0;let tx=b.x+(nx*w-nz*s*.8)*4,tz=b.z+(nz*w+nx*s*.8)*4;if(Math.hypot(b.x,b.z)>this.bz.arena.hx*.62){tx-=b.x*.3;tz-=b.z*.3}go(b,tx,tz,(4.2+b.ph*.6)*sp*(rest?.25:1),dt)}};
export const plan={
 bzDiff(){const b=DIFFB[this.bz&&this.bz.bi];return b&&b[this.diff]||DIFF[this.diff]||DIFF.Normal},
 bzMove(b,T,dt,sp,i,hov){const c=this.bz,a=c.arena,n=c.B.length,rest=b.rest>c.T;if(!b.mv||c.T-b.mvT>.2)b.mv={w:.5,st:1.3};b.mvT=c.T;const m=b.mv;
  if(n===2&&!c.lone||n===3){let tx,tz;if(n===2){const s=i?1:-1;if(b.ph===0){tx=s*(a.hx*.42+Math.sin(b.t*.7)*3);tz=-a.hz*.42+Math.sin(b.t*1.1+s)*2.4}else if(b.ph===1){tx=s*Math.cos(b.t*.55)*a.hx*.6;tz=-a.hz*.3+Math.sin(b.t*1.3)*3}else{const q=b.t*.8*s+(s>0?PI:0);tx=Math.cos(q)*a.hx*.62;tz=Math.sin(q)*a.hz*.5}}
   else{const q=b.t*(.32+.1*b.ph)+i*TAU/3;tx=Math.sin(q)*a.hx*.6;tz=Math.cos(q)*a.hz*.55}const dx=tx-b.x,dz=tz-b.z,l=Math.hypot(dx,dz),v=Math.min(l*1.7,(4.2+b.ph*.6)*sp*(rest?.25:1));if(l>.2){b.x+=dx/l*v*dt;b.z+=dz/l*v*dt}}
  else MOVE[MOVE[b.k]?b.k:'doom'].call(this,b,T,dt,sp,m,rest);
  [b.x,b.z]=this.bzIn(b.x,b.z,2);if(!m.h)b.y=b.y>hov?Math.max(hov,b.y-dt*8):Math.min(hov,b.y+dt*3)},
 // a new part of the fight, or a stun: forget the plan
 bzPlan(b,i){const c=this.bz;if(b.cph!==b.ph){b.cph=b.ph;b.cq=null;b.opn=0;b.na=0;b.op=b.ph>0&&i===0&&c.B.length<3?1:0;b.phT=c.T}if(b.stn>c.T){b.cq=null;b.opn=0;[b.x,b.z]=this.bzIn(b.x,b.z,1.5)}if(b.mode&&b.opn)b.opT=c.T+.25+(TAIL[b.last]||0)},
 // the next move: a step of his chain, his big moment, a new chain, or a single attack
 bzThink(b,T,dt,sp,pools){const c=this.bz,n=c.B.length,two=n===2,tri=n===3,df=this.bzDiff(),fly=b.mv&&b.mv.h;
  // the last song must be over before the time is: when it is due, his plan and his rest can wait
  const due=b.k==='doom'&&b.ph>1&&!b.big&&c.t2>157-46;if(due&&!b.mode&&!fly){b.cq=null;b.opn=b.op=0;b.cd=Math.min(b.cd,.3)}
  if(b.opn){if(!b.mode&&!fly&&c.T>=b.opT){const d=b.opn;b.opn=0;b.rest=c.T+d;b.cd=d*sp+.2;this.bzE({a:'rst',b:c.B.indexOf(b),d:r1(d)})}return}
  if(b.cq&&!b.mode)b.cd=Math.min(b.cd,b.cg);if((b.cd-=dt*sp)>0||b.mode||fly||n>1&&c.hz>c.T)return;if(c.P.length>110){b.cd=.4;if(b.cq)b.cg=.4;return}
  let k=null,end=0;const ph=Math.min(2,b.ph),other=c.B.some(q=>q!==b&&q.hp>0&&q.cq);
  const hol=c.Z.some(z=>z.g==='void'&&z.end>c.T+.4),up=c.B.filter(q=>q.hp>0),hp=c.B.reduce((s,q)=>s+q.hp,0)/c.B.reduce((s,q)=>s+q.max,0),G=n===1?BIG[b.k]:two?up.length===2&&BIG.duo:up.length>1&&BIG.tri;
  // the big moment: once per fight, and only when his friends are free as well
  if(ph===2&&G&&!c.B[0].big&&!b.cq&&!b.op&&!hol&&(b.k==='doom'?hp<.17||due:hp<.26||c.T-b.phT>16)&&!(b.phT>c.T)&&!up.some(q=>q!==b&&(q.mode||q.stn>c.T||q.mv&&q.mv.h))){c.B[0].big=1;k=G;end=2;for(const q of c.B){q.cq=null;q.opn=0}}
  else if(due){b.cd=.12;return}
  else if(!b.cq&&!other&&(b.op||R()<df.share*(tri?.65:1))){const L=(CHAIN[two&&!c.lone?'duo':b.k]||[])[ph];if(L){const Q=L.filter(q=>q!==b.lc&&!(hol&&WHOLE.includes(q[0]))&&!(c.lone&&q.includes('burners')));b.cq={s:b.lc=b.op?L[0]:Q[R()*Q.length|0],i:0}}}b.op=0;
  const full=c.W.some(w=>w.t0+w.d>c.T+.3)||c.C.some(w=>w.t0+w.d>c.T+.1)||c.S.some(s=>c.T-s.t0<.5);if(!k&&b.cq&&(full&&n===1&&CLEAR.includes(b.cq.s[b.cq.i])||hol&&WHOLE.includes(b.cq.s[b.cq.i]))){b.cd=.12;return}
  if(b.cq){const q=b.cq;k=q.s[q.i];b.cg=(q.s[q.i+1]||0)*df.gap;q.i+=2;if(q.i>=q.s.length){b.cq=null;end=1}}
  const busy=n>1&&(c.B.some(q=>q!==b&&q.hp>0&&q.mode)||c.W.some(w=>w.t0+w.d>c.T+.25));const hop=n>1&&(c.jmT>c.T||c.S.length||c.L.length||c.E.length||c.B.some(q=>q!==b&&(q.mode==='beam'||q.mode==='link')));if(k&&(busy&&FULL[k]||hop&&JUMPS.includes(k))&&end!==2){b.cd=.3;b.cq=null;return}const single=!k;if(single){const P=pools.filter(q=>q!==b.last&&q!==b.last2&&q!==c.lastA&&!((q==='noodle'||q==='burners')&&two)&&!(c.lone&&(q==='toss'||q==='link'||q==='twin'||q==='huddle'||q==='strips'))&&!(busy&&FULL[q])&&!(hop&&JUMPS.includes(q))&&!(full&&n===1&&CLEAR.includes(q))&&!(hol&&WHOLE.includes(q)));if(!P.length){b.cd=.3;return}k=P[R()*P.length|0]}
  b.last2=b.last;b.last=c.lastA=k;b.cd=2.4;b.sm=2;this.bzLater(.5,()=>{if(b.sm===2)b.sm=0});const f=this.bzAtt(k),cr=this.bzHas('crunch')?.8:1;c.cur=k;if(n===1)this.bzEchoRec(b,k);if(n>1&&FULL[k])c.hz=c.T+FULL[k];if(n>1&&JUMPS.includes(k))c.jmT=c.T+3;
  // most of the time he aims where you will be, not where you are
  const L2=R()<.6&&T.e?this.bzLead(T,.6):null;if(f)f.call(this,b,L2?Object.assign({},T,{x:L2[0],z:L2[1]}):T,b.ph);if(end!==2)this.bzOver(b,k);
  if(b.cq)b.cg*=cr;if(single){if(n===1)b.cd*=df.cd*cr;b.cd+=two?.9:tri?1.5*(c.B.filter(q=>q.hp>0).length-1):0;if(other)b.cd+=1.2;b.na=(b.na||0)+1;if(!tri&&b.na>=(two?4:3+(ph>1?1:0)))end=3}
  // the goop and the plates need their time in real seconds, however fast he is
  const H=HOLD[k]*sp;if(H){b.cd=Math.max(b.cd,H);if(b.cq)b.cg=Math.max(b.cg,H)}
  // his plan is through: as soon as the last attack is over, it is your turn
  if(end){b.na=0;b.opn=(end===2?OPENBIG:end===3?BREATH:two?OPEN.duo:tri?OPEN.tri:c.bi===8?OPEN.doom:OPEN.one)*df.open;b.opT=c.T+Math.max(.6,(b.cd-.4)/(H?Math.max(1,sp):1))+(TAIL[k]||0);if(end===2&&n>1)for(const q of up){q.opn=b.opn;q.opT=c.T+2}}},
 // somebody who is still up, a different one each time
 bzAny(T){const L=this.list.filter(e=>this.bzUp(e)&&!(e.bz.hide>0));if(!L.length)return T;const e=L[R()*L.length|0];return{x:e.pos.x,z:e.pos.z,e,vx:e.vel.x||0,vz:e.vel.z||0}},
 // he goes to a place in one jump and stays busy there
 bzStage(b,x,z,d=.8){b.mode='busy';b.jx=[b.x,b.z,x,z,this.bz.T,d];this.bzLater(d,()=>{if(b.hp<=0||b.brk>this.bz.T)return;b.jx=null;b.x=x;b.z=z;b.y=0})},
};
// ==================================================================== new attacks
export const ATT3={
 // ---- Xiao Long Bao: he lifts the lid. Three wide slices of steam, one after another, all the way round him
 vents(b,T,p){b.mode='vents';const d0=[1,.92,.84][p],s=R()<.5?1:-1,n=p>1?4:3;let d=d0,k=0,t=0,a=ang(b.x,b.z,T.x,T.z),sh=0;b.fn=dt=>{t+=dt;b.yaw=a;if(!sh&&t>=0){sh=1;d=this.bzFit({x:b.x,z:b.z,a,hf:1,r:14,d:d0});this.bzSec(b,a,14,1,d,'#ffe0b0',1)}for(const w of this.bz.C)if(w.b===b){w.x=b.x;w.z=b.z;w.w=a}if(t>=d){this.bzSwing(b,a,14,1,20+p*2,{c:'#fff0d8',big:1});k++;t=-.16;sh=0;a+=s*2.09;if(k>=n){b.mode=b.fn=null;b.cd=1.6}}}},
 // ---- UnCoolguy16: along the wall from one end to the other, and a straight shot across the yard every few steps
 wallrun(b,T,p){const a=this.bz.arena,sz=Math.abs(b.z)>3?Math.sign(b.z):T.z>0?-1:1,sx=b.x>0?-1:1,z=sz*(a.hz-1.9),x0=-sx*(a.hx-2.5),L=a.hx*2-5,gp=[3.5,3.2,2.9][p],w=sz>0?PI:0;this.bzStage(b,x0,z,.65);this.bzW({x:x0,z,a:sx*PI/2,l:L,r:2.1,d:1.1,c:'#ff5a5a'});this.bzLater(1.1,()=>{if(b.hp<=0||b.brk>this.bz.T)return;b.gun=1;b.mode='wrun';let l=0,n=gp*.5;b.fn=dt=>{const v=17*dt;l+=v;b.x=x0+sx*Math.min(L,l);b.z=z;b.yaw=sx*PI/2;this.bzHurtIn(b.x,b.z,1.8,18);if((n-=v)<0){n+=gp;const x=b.x;this.bzW({x,z,a:w,l:a.hz*2,r:.5,d:.6,c:'#ff2a3a'},()=>this.bzP([0,1,2].map(j=>[x,z+sz*j*1.3,w,23]),{...EB,l:2}))}if(l>=L){b.mode=b.fn=null;b.gun=0;b.cd=1.5}}})},
 // ---- Evil Fung: from mushroom to mushroom. You see the whole way before he starts; every landing sends out a ring
 tour(b,T,p){const P=[...(this.bz.arena.pads||[])].sort((q,w)=>Math.atan2(q.x,q.z)-Math.atan2(w.x,w.z));if(!P.length){b.cd=1;return}let i=0;P.forEach((q,j)=>{if(D(q.x,q.z,b.x,b.z)<D(P[i].x,P[i].z,b.x,b.z))i=j});const s=R()<.5?1:3,n=p?4:3,gp=p>1?.88:.98;b.mode='busy';for(let k=0;k<n;k++){const q=P[(i+s*k)%P.length],t=1.1+k*gp;this.bzLater(t-.62,()=>{b.jx=[b.x,b.z,q.x,q.z,this.bz.T,.62,4.2]});this.bzW({x:q.x,z:q.z,r:3.5,d:t,c:'#44eaff'},()=>{b.jx=null;b.x=q.x;b.z=q.z;b.y=1;q.t=1;this.bzBoom(q.x,q.z,3.5,20,'#44eaff');this.bzRing(q.x,q.z,10,14,'#45eaff')})}this.bzLater(1.1+(n-1)*gp+.3,()=>{b.mode=null});b.cd=1.1+n*gp+.6},
 // ---- Evil Zach: a zigzag of lines. He shows the whole way, then he cuts along it, line after line
 zigzag(b,T,p){b.mode='busy';const n=3+(p>0?1:0),d=[1.05,1,.92][p];let x=b.x,z=b.z;for(let i=0;i<n;i++){const s=i%2?1:-1,w=ang(x,z,T.x,T.z),q=rnd(1,3)*(i?s:0),a=ang(x,z,T.x+Math.cos(w)*q,T.z-Math.sin(w)*q),l0=D(x,z,T.x,T.z)+rnd(5,7.5),[x1,z1]=this.bzIn(x+Math.sin(a)*l0,z+Math.cos(a)*l0,2),X=x,Z=z,l=D(X,Z,x1,z1),A=ang(X,Z,x1,z1);this.bzW({x:X,z:Z,a:A,l,r:1.05,d:d+i*.34,c:i%2?'#c8b8ff':'#f9e84c'},()=>{this.bzBlink(b,x1,z1,'#f9e84c');this.bzLane(X,Z,A,l,1.05,20)});x=x1;z=z1}this.bzLater(d+(n-1)*.34+.25,()=>{b.mode=null});b.cd=d+n*.34+1.3},
 // ---- Fella: he steals bases. The lines he is going to run light up first, and he slides into every base
 steal(b,T,p){const B=this.bz.arena.bases;if(!B){b.cd=1;return}let i=0;for(let j=1;j<4;j++)if(D(b.x,b.z,...B[j])<D(b.x,b.z,...B[i]))i=j;const s=R()<.5?1:3,n=2+p,L=[];for(let k=0;k<=n;k++)L.push(B[(i+s*k)%4]);this.bzName('Stealing bases','#ff8a9a');this.bzStage(b,L[0][0],L[0][1],.55);for(let k=0;k<n;k++){const[x0,z0]=L[k],[x1,z1]=L[k+1],a=ang(x0,z0,x1,z1),t=1+k*.68;this.bzW({x:x0,z:z0,a,l:D(x0,z0,x1,z1),r:2.3,d:t,c:'#ff2844'},()=>{b.jx=[x0,z0,x1,z1,this.bz.T,.5,.02,24]});this.bzLater(t+.5,()=>{b.jx=null;b.x=x1;b.z=z1;b.y=0;this.bzE({a:'snd',n:'whoosh'});this.bzFan(b,3,.32,13,SA)})}this.bzLater(1+n*.68,()=>{b.mode=null});b.cd=1+n*.68+1.3},
 // ==================================================================== the big moments: once per fight, in the last part
 // Xiao Long Bao turns on the whole stove. Between the grills you are safe, but the rings come through
 feast(b,T,p){const z=this.bzDiff().big,F=this.bz.arena.spots||[];this.bzName('Every burner on! Stay between them and jump the rings','#ff8a1f');this.bzStage(b,0,0,.8);for(const[x,y]of F)this.bzW({x,z:y,r:4.8,d:2.8*z,c:'#ff5a1a'},()=>this.bzZone(x,y,4.8,7.4,16,'#ff7a1a','fire',3.4));for(const[t,q]of[[4.1,0],[5,1],[5.9,0],[6.8,1],[7.7,0],[8.3,0]])this.bzLater(t*z,()=>{if(q)this.bzCirc(0,0,13,8,{...DUMP,l:5},undefined,rnd(-PI,PI),.7);else this.bzRing(0,0,10.5,15,'#ffd34a')});
  this.bzLater(2.8*z+6.3,()=>{const q=this.bzAny(T),[x,y]=this.bzIn(q.x,q.z,4);this.bzW({x,z:y,r:5,d:1.4*z,c:'#ff9a3c'},()=>{this.bzE({a:'bsk',x:r1(x),z:r1(y)});this.bzBoom(x,y,5,28,'#ffe9a8');this.bzRing(x,y,11,15,'#ffd34a')})});this.bzLater(2.8*z+6.3+1.4*z+.5,()=>{b.mode=null});b.cd=15;void p},
 // UnCoolguy16 opens the gate. Cars on every lane except one, three times
 rushh(b,T,p){const z=this.bzDiff().big,a=this.bz.arena,Y=[-10,-5,0,5,10].map(q=>q*a.hz/12.5);let f=R()*5|0;this.bzName('Rush hour! One lane stays empty','#ffe25a');this.bzStage(b,0,-a.hz+1.6,.9);[[.3,2.7],[4.3,2.4],[8.2,2.2]].forEach(([t,d],w)=>{const free=f;f=[f-2,f-1,f+1,f+2].filter(q=>q>=0&&q<5)[R()*[f-2,f-1,f+1,f+2].filter(q=>q>=0&&q<5).length|0];this.bzLater(t*z,()=>{this.bzE({a:'snd',n:'horn'});if(w)this.bzLater(.9,()=>this.bzFan(b,5,.24,13,EB));Y.forEach((y,i)=>{if(i===free)return;const s=(i+w)%2?1:-1;this.bzW({x:-(a.hx+5)*s,z:y,a:PI/2*s,l:a.hx*2+10,r:2.1,d:d*z,c:'#ffe25a'},()=>this.bzE({a:'mv',u:'car',x:-(a.hx+12)*s,z:r1(y),w:r1(PI/2*s),v:36,r:2.1,l:a.hx*2+24,d:28}))})})});this.bzLater(10.4*z+1.9,()=>{b.mode=null});b.cd=16;void p},
 // Evil Fung calls the sea three times. Every time fewer mushrooms hold
 hightide(b,T,p){const z=this.bzDiff().big,P=this.bz.arena.pads||[],N=[[1,2],[0,3],[0,3],[1,2]],g=R()*4|0,h=N[g][R()*2|0],o=[0,1,2,3].filter(i=>i!==g),bad=[[o[R()*3|0]],[0,1,2,3].filter(i=>i!==g&&i!==h),o];this.bzName('High tide! The red mushrooms will burst','#8dff5a');this.bzStage(b,0,0,.9);this.bzLater(.9,()=>{b.y=2.6});
  [[.4,2.9],[5.8,3],[11.2,3.3]].forEach(([t,d0],w)=>this.bzLater(t*z,()=>{const no=bad[w],l=1.1,ok=P.filter((q,i)=>!no.includes(i)),far=ok.length?this.list.filter(e=>this.bzUp(e)).reduce((m,e)=>Math.max(m,Math.min(...ok.map(q=>D(e.pos.x,e.pos.z,q.x,q.z)))),0):0,d=r1(Math.max(d0*z,Math.min(w<2?5.4*z-1.35:4,far/8+.8+this.bzDiff().rc)));this.bzE({a:'fl',w:d,l,no});for(const i of no){const q=P[i];if(q)this.bzW({x:q.x,z:q.z,r:3,d,c:'#ff3a4a'},()=>this.bzBoom(q.x,q.z,3,14,'#ff6a5a',{g:'bubble'}))}this.bzLater(1,()=>this.bzCirc(0,0,10+w*2,6.5,{...BU,l:4},undefined,rnd(-PI,PI),.7));for(let k=0;k<3;k++)this.bzLater(d+.08+k*.46,()=>{for(const e of this.list)if(this.bzUp(e)&&e.pos.y-500<.5&&!P.some((q,i)=>!no.includes(i)&&D(e.pos.x,e.pos.z,q.x,q.z)<q.r+.5))this.bzHit(e,10,{par:0})})}));this.bzLater(14.5*z+2.1,()=>{b.mode=null});b.cd=18;void p},
 // Fella loads the bases. The lines are on fire, and the balls come down inside and outside. The last one is the biggest
 grand(b,T,p){const z=this.bzDiff().big,B=this.bz.arena.bases||[];this.bzName('Bases loaded! Jump the lines and watch the shadows','#ffdf8b');this.bzE({a:'chr',d:11});if(B.length){this.bzStage(b,B[2][0],B[2][1],.8);for(let i=0;i<4;i++){const q=B[i],w=B[(i+1)%4];this.bzLine(q[0],q[1],w[0],w[1],{wn:r1(2.6*z),l:r1(6*z),d:15,c:'#ff9aa6',g:'minion'})}}else b.mode='busy';
  for(let i=0;i<5;i++)this.bzLater((2.9+i*1.1)*z,()=>{const q=this.bzAny(T),[x,y]=this.bzIn(q.x+q.vx*.3,q.z+q.vz*.3,3);this.bzE({a:'snd',n:'clang'});this.bzW({x,z:y,r:4.3,d:1.4*z,g:'minion',c:'#ffffff'},()=>{this.bzBoom(x,y,4.3,24,'#ff5a6a',{g:'minion'});this.bzCirc(x,y,8,11,{...SA,l:2.4})})});
  this.bzLater(8.7*z,()=>{this.bzName('Grand slam! Get off the infield','#ffffff');this.bzW({x:0,z:2,r:9.5,d:2.3*z,c:'#ff2645'},()=>{this.bzBoom(0,2,9.5,32,'#ff2645',{g:'minion'});for(let i=0;i<2;i++)this.bzLater(i*.6,()=>this.bzRing(0,2,12,15,i?'#ffffff':'#ff2845'))})});this.bzLater(11*z+1.2,()=>{b.mode=null});b.cd=17;void p},
};
