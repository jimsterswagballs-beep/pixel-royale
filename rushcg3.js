// "Boss Rush", Coolguy17's Rush: his third fight, "Second Last Stand", in a burning desert kitchen (rushdesert.js). He fights with a pan and with food. Three parts that play differently:
//  I   breakfast: he is close to you, with the pan, pancakes and butter.
//  II  dinner rush: he stays away and uses the floor: hot tiles, rolling pins, the pizza cutter, falling food.
//  III the last stand: one song, played once, is all the time there is. Everything comes together, and on its beat. Every BREAK takes one of his cards away for good.
// The twist: he cooks. The stove stands in the open, with the time over it. Hurt him enough and the dish burns, and he is open. If not, he serves it, and that is a stronger attack.
// G3ATT: the attacks, on the host only. cg3Host: the tools for them, the clock of the last stand. cg3Look: what it looks like, on every machine.
// Messages of its own: ck (he cooks), ckb (burnt), cks (served), ht (hot tiles), pc (the way of the pizza cutter), lc (the four beams of the Last Call); hc with w:'lost' (a card is gone).
import {clamp,lerp} from './data.js';
import {SONG} from './rushbeat.js';
const OY=500,R=Math.random,PI=Math.PI,TAU=PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),rnd=(a,b)=>a+R()*(b-a),r1=v=>Math.round(v*100)/100,ang=(a,b,c,d)=>Math.atan2(c-a,d-b);
// PA: the pan. HO: heat. BU: butter. EG: egg. RO: rolling pins. CU: the pizza cutter. TI: a hot tile. TW, PZ: the two dishes that fall from above. BE: the beams
export const PA='#ffb347',HO='#ff6a22',BU='#ffe27a',EG='#fff0a8',RO='#ffce94',CU='#dfeaff',TI='#ff7a2a',TW='#ffc35a',PZ='#ff8a3c',BE='#ff5a1e';
const PC={g:'pancake',d:13,n:6},FOOD=['tomato','cheese','mushr','burger','egg'],S5=7.8;
// how long the last stand is: until the last note
export const LSL=119.5;
// how much more your hits do in the last stand, so that there is time enough for everybody, also alone
export const LSD={Easy:2.2,Normal:1.7,Hard:1.75};
// the dishes: the attack that comes when he serves them, and their names
export const DISH=[['dtower','Pancake Tower'],['dlava','Cheese Lava'],['dpizza','Pan Fried Pizza']];
// how much of all his health has to go while he cooks, and how long that takes
const COOK={Easy:[.02,9],Normal:[.028,7.5],Hard:[.032,7]};
export const at11=c=>c.bi===11;
const HB=SONG.pizza.P/2;
export const cg3Host={
 // the last stand: marks go off on the beat or the half one, never earlier than they would
 bzOn3(d){const c=this.bz;if(d<.5)return d;const B=c.bt,t=(B&&B.F&&B.go>0?B.t-SONG.pizza.t0:c.t2)+d,e=t/HB;return r1(d+(Math.ceil(e-.08)-e)*HB)},
 // once a frame, before he thinks. True: the time is up
 bzCg3Tick(dt){const c=this.bz,b=c.B[0],T=c.T;if(c.fin>T||!b||b.hp<=0)return false;
  if(c.ls){c.t2+=dt;this.bzSongAt(c,c.t2);if(c.t2>=LSL){c.gen++;b.inv=1;b.mode=b.fn=b.jx=null;for(const e of this.list)if(e.bz)e.bz.by='hlate';this.bzE({a:'cl'});this.bzE({a:'cts',c:'boom'});return true}}
  // the kitchen joins in: food flies in from the edge, in the last stand on every second beat. A little circle shows where from
  if((c.hoT=(c.hoT===undefined?3:c.hoT)-dt)<0){const ez=this.diff==='Easy',p=b.ph;const hd=this.diff==='Hard';c.hoT=ez?p>1?2.4:3.6:p>1?HB*(hd?3:4):p?hd?1.35:1.9:hd?1.7:2.5;if(c.P.length<110){const A=c.arena,w=R()*TAU,x=Math.sin(w)*(A.hx-.6),z=Math.cos(w)*(A.hx-.6),q=this.bzAny(this.bzTarget(b)||{x:0,z:0}),l=D(x,z,q.x,q.z);if(l>8){const s=c.cur;c.cur='hedge';this.bzW({x,z,r:1.1,d:.6,c:HO},()=>{const t=this.bzTarget({x,z});if(t)this.bzP(Array.from({length:ez?1:hd?5:p>1?4:3},(_,i,n=ez?1:hd?5:p>1?4:3)=>[x,z,ang(x,z,t.x,t.z)+(i-(n-1)/2)*.26,13]),{g:FOOD[R()*5|0],d:12,l:3.2,n:5})});c.cur=s}}}
  // when he cooks: soon after a part begins, and then again and again. Only between two attacks
  if(!c.ckN||c.ckP!==b.ph){c.ckP=b.ph;c.ckN=T+[9,8,12][b.ph]}
  if(T>c.ckN&&!b.mode&&!b.cq&&!b.opn&&!(b.stn>T)&&!(b.rest>T)&&!(b.mv&&b.mv.h)){c.ckN=T+(this.diff==='Easy'?34:27);b.cq={s:['hcook'],i:0};b.cg=.1;b.op=0}return false},
 // he stands open for a moment, out of breath
 bzPuff(b,run,d,s){b.mode='busy';b.exp=this.bz.T+d;this.bzName(s,'#8dff9a');this.bzE({a:'rst',b:0,d});run.at(d,()=>{b.mode=null;b.cd=.5})},
 // he runs through a whole lane, and it burns behind him
 g3Run(b,run,a,l,dmg){const x0=b.x,z0=b.z,x=x0+Math.sin(a)*l,z=z0+Math.cos(a)*l;b.jx=[x0,z0,x,z,this.bz.T,.2,.01];this.bzE({a:'gz',x:r1(x0),z:r1(z0),w:r1(a),r:1.5,l:r1(l),c:HO,q:1});this.bzLane(x0,z0,a,l,1.45,dmg);for(let u=2.4;u<l-.5;u+=3.1)this.bzZone(x0+Math.sin(a)*u,z0+Math.cos(a)*u,1.25,2.3,11,HO,'fire');run.at(.2,()=>{b.jx=null;b.x=x;b.z=z;b.y=0})},
 g3Leap(b,run,x,z,r,d,dmg,then,h=6){b.jx=[b.x,b.z,x,z,this.bz.T,d,h];run.w({x,z,r,d,c:PA},()=>{b.jx=null;b.x=x;b.z=z;b.y=0;this.bzBoom(x,z,r,dmg,PA);if(then)then()})},
 // a card less. The bricks go first, because they stop your shots. After that the newest one
 bzCardLose(){const o=this.bz.hc&&this.bz.hc.own;if(o&&o.length)this.bzE({a:'hc',w:'lost',u:o.includes('brick')?'brick':o[o.length-1]})}};
// how he moves. Breakfast: he sticks to you. Dinner rush: he keeps away. The last stand: both, and faster
export const cg3Move=(go,hop,air)=>function(b,T,dt,sp,m,rest){if(m.h){air(b,m,dt);return}if(rest)return;const ph=b.ph;m.s=m.s||(R()<.5?1:-1);if((m.w-=dt)<0||m.r===undefined){m.w=rnd(1.2,2.3);if(R()<.5)m.s*=-1;m.r=ph===1?rnd(10,13):ph?rnd(4,9.5):rnd(3.4,5)}m.f=(m.f===undefined?1.5:m.f)-dt;
 const l=D(b.x,b.z,T.x,T.z);if(ph===1&&l<5&&m.f<0){m.f=3.2;const w=ang(T.x,T.z,b.x,b.z)+m.s*rnd(.3,.9),[x,z]=this.bzIn(T.x+Math.sin(w)*12,T.z+Math.cos(w)*12,2.5);hop(b,m,x,z,.42,2.6);return}
 const w=ang(T.x,T.z,b.x,b.z)+m.s*.6,r=m.r,[x,z]=this.bzIn(T.x+Math.sin(w)*r,T.z+Math.cos(w)*r,2.5);if(D(x,z,T.x,T.z)<r*.6)m.s*=-1;go(b,x,z,(ph?6.6+ph*.4:7.4)*sp,dt)};
export const G3_ATK=[['hpan','hpan','hdash','hfris','hboom','hbutter','hgong','hegg'],['htile','htile','hroll','hrain','hcut','hmill','hboom','hfris','hegg'],['hpan','hdash','hdash','htile','hroll','hrain','hcut','hcut','hmill','hboom','hgong','hegg','hbutter','hfris']];
export const G3_CHAIN=[[['hdash',.3,'hpan'],['hbutter',1.6,'hfris'],['hboom',1.7,'hgong'],['hegg',1.9,'hpan']],
 [['htile',.5,'hboom'],['hrain',2,'hcut'],['hroll',3.6,'hmill'],['hcut',.4,'hfris'],['hegg',1.9,'htile']],
 [['hgong',.3,'hdash'],['htile',.4,'hpan'],['hcut',.3,'hgong'],['hrain',1.8,'hdash',.3,'hfris'],['hmill',.3,'hpan'],['hroll',3.4,'hcut']]];
export const G3ATT={
 // ---- swing, swing, slam. Each one is shown
 hpan(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,end=()=>{b.mode=null;b.cd=1.1};b.mode='busy';b.cd=9;this.bzName('Pan combo. Two swings, then a slam',PA);
  const swing=(k,then)=>{const q=this.bzTarget(b);if(!q){end();return}const hit=()=>{const e=this.bzTarget(b)||q,a=ang(b.x,b.z,e.x,e.z),d=this.bzFit({x:b.x,z:b.z,a,hf:1.2,r:6.4,d:(k?.72:.88)*w});b.yaw=a;this.bzSec(b,a,6.4,1.2,d,PA,1);run.at(d,()=>{this.bzSwing(b,a,6.4,1.2,19,{c:PA,bat:1});if(!easy)this.bzFan(b,p>1?5:3,.34,11,{...PC,l:1.9},a);run.at(.2,then)})},l=D(b.x,b.z,q.x,q.z);
    if(l<5){hit();return}const u=(l-3.4)/l,[x,z]=this.bzIn(b.x+(q.x-b.x)*u,b.z+(q.z-b.z)*u,2);b.jx=[b.x,b.z,x,z,this.bz.T,.34,1.3];run.at(.34,()=>{b.jx=null;b.x=x;b.z=z;b.y=0;hit()})},
   slam=()=>{const q=this.bzTarget(b);if(!q){end();return}const[x,z]=this.bzLead(q,.5,2),d=this.bzFit({x,z,r:3.8,d:1*w});this.g3Leap(b,run,x,z,3.8,d,22,()=>{if(this.bzHop(x,z,10))this.bzRing(x,z,10,13,PA);run.at(.35,end)})};
  swing(0,()=>swing(1,slam))},
 // ---- right through you, and the floor burns behind him
 hdash(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,n=easy?2:3+(p>1?1:0);b.mode='busy';b.cd=9;this.bzName('Sizzle dash. Step out sideways',HO);const one=k=>{const q=this.bzTarget(b);if(!q){b.mode=null;b.cd=1;return}const[x,z]=this.bzLead(q,.4),a=ang(b.x,b.z,x,z),W=this.bzWall(b.x,b.z,a),l=clamp(D(b.x,b.z,x,z)+4,Math.min(6,W),W),o={x:b.x,z:b.z,a,l:l+.6,r:1.6,d:(k?.74:.98)*w};o.d=this.bzFit(o,8);b.yaw=a;b.sm=2;run.w({...o,c:HO},()=>{b.sm=0;this.g3Run(b,run,a,l,20);if(!easy)run.at(.24,()=>this.bzFan(b,p>1?6:5,.34,11.5,{...PC,l:2.2}));if(k+1<n)run.at(.3,()=>one(k+1));else run.at(.4,()=>{b.mode=null;b.cd=1.1})})};one(0)},
 // ---- pancakes like frisbees. They come back from the edge once
 hfris(b,T,p){const easy=!this.bzDiff().fk,run=this.bzRun(b),n=easy?3:this.diff==='Hard'?7:6,m=easy?2:3+(p>1?1:0);b.sm=2;for(let k=0;k<m;k++)run.at(.5+k*.5,()=>{b.sm=0;this.bzFan(b,n-(k%2),.27,12,{...PC,b:1,l:3.2})});b.cd=1.7+m*.45},
 // ---- big ones that turn round, and fall into three on the way back
 hboom(b,T,p){const easy=!this.bzDiff().fk,run=this.bzRun(b),n=easy?1:2+(p>1?1:0);b.sm=2;this.bzName('Pancake boomerang. It comes back in three',TW);for(let k=0;k<(easy?2:2);k++)run.at(.6+k*.95,()=>{b.sm=0;this.bzFan(b,n,.62,9,{g:'pancake',s:3.3,r:.95,d:16,n:9,bm:.95,l:1.75,sp:1})});b.cd=3},
 // ---- butter on the floor: you get slow in it. And then he throws
 hbutter(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,n=easy?4:6+p;b.sm=2;this.bzName('Butter. It makes you slow',BU);for(let k=0;k<n;k++)run.at(k*.16*w,()=>{const q=this.bzAny(this.bzTarget(b));if(!q)return;const[x,z]=k%3===0?this.bzLead(q,.8):this.bzIn(q.x+rnd(-7,7),q.z+rnd(-7,7)),o={x,z,r:2,d:1.05*w,c:BU,g:'butter'};run.may(o,()=>{this.bzBoom(x,z,2,11,BU,{q:1});this.bzE({a:'z',x:r1(x),z:r1(z),r:2.4,l:5.5,d:0,c:BU,g:'butter',sl:1})})});if(!easy)run.at(1.5,()=>this.bzFan(b,5,.3,11,{...PC,l:2.2}));b.cd=n*.16*w+1.9},
 // ---- he beats on his pan: a ring for every blow
 hgong(b,T,p){const df=this.bzDiff(),run=this.bzRun(b),easy=!df.fk,n=easy?2:3+(p>0?1:0),gp=p>1?HB*3:1.12;b.mode='busy';b.cd=9;b.sm=2;this.bzName('Dinner bell. Jump on every ring',PA);const d=this.bzFit({x:b.x,z:b.z,r:3.2,d:.85*df.wn});run.w({x:b.x,z:b.z,r:3.2,d,c:PA},()=>{b.sm=0;this.bzBoom(b.x,b.z,3.2,17,PA);for(let k=0;k<n;k++)run.at(k*gp+.01,()=>{this.bzE({a:'snd',n:'clang'});if(this.bzHop(b.x,b.z,9.5))this.bzRing(b.x,b.z,9.5,14,k%2?HO:PA);if(!easy)this.bzFan(b,6,.42,11,{...PC,l:2.6})});run.at((n-1)*gp+.45,()=>{b.mode=null;b.cd=1})})},
 // ---- eggs. They crack, and bits fly to all sides
 hegg(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,n=easy?4:6+p;b.sm=2;this.bzName('Eggs. Keep away when they crack',EG);for(let k=0;k<n;k++)run.at(k*.27*w,()=>{const q=this.bzAny(this.bzTarget(b));if(!q)return;const[x,z]=k%2?this.bzIn(q.x+rnd(-7,7),q.z+rnd(-7,7)):this.bzLead(q,.8),o={x,z,r:2,d:1.05*w,c:EG,g:'egg'},f=()=>{this.bzBoom(x,z,2,15,EG,{q:1});if(this.bz.P.length<100)this.bzCirc(x,z,easy?4:8,7.5,{g:'egg',s:1,r:.36,d:10,n:7,l:1.5})};if(k<1)run.w({...o,d:this.bzFit(o)},f);else run.may(o,f)});b.cd=n*.27*w+1.5},
 // ---- the floor is a hob: every second tile gets hot, and then the others
 htile(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,A=this.bz.arena,n=easy?2:3+(p>1?1:0),q0=Math.round(T.x/S5)+Math.round(T.z/S5)&1;this.bzName('Hot tiles. Step onto a dark one',TI);const d0=Math.max(1,1.35*w),d1=Math.max(.98,1.2*w);let t=0;for(let k=0;k<n;k++){const d=k?d1:d0;run.at(t,()=>{const L=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){if((i+j+k+q0&1)||Math.hypot(Math.max(0,Math.abs(i)*S5-S5/2),Math.max(0,Math.abs(j)*S5-S5/2))>A.hx-1.2)continue;L.push([r1(i*S5),r1(j*S5)])}let on=0;for(const[x,z]of L)run.w({x,z:z-S5/2+.1,a:0,l:S5-.2,r:S5/2-.1,d,c:TI},()=>{if(!on){on=1;this.bzE({a:'ht',L:L.flat()})}this.bzLane(x,z-S5/2+.35,0,S5-.7,S5/2-.5,19)});if(!easy)run.at(d*.45,()=>this.bzFan(b,(p>1?7:5)+(this.diff==='Hard'?1:0),.32,11.5,{...PC,l:2.8}))});t+=this.bz.ls?Math.ceil(d/HB-.05)*HB+.05:d+.08}b.cd=t+.7},
 // ---- rolling pins, in every second lane. Then in the others
 hroll(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,A=this.bz.arena,a=(R()*4|0)*PI/2+(p>1?PI/4:0),N=7,W=A.hx*2/N,v=easy?12:15+p,s=Math.sin(a),o=Math.cos(a),r=W/2-.25;this.bzName('Rolling pins. Into a free lane',RO);const d=1.25*w,pass=A.hx*2/v;let t=0;for(let k=0;k<2;k++){run.at(t,()=>{for(let i=0;i<N;i++){if((i+k)%2===0)continue;const e=(i-(N-1)/2)*W,h=Math.sqrt(Math.max(0,A.hx**2-e*e)),x=o*e-s*(h+1.5),z=-s*e-o*(h+1.5);run.w({x,z,a,l:h*2+3,r,d,c:RO,h:.3},()=>this.bzE({a:'mv',u:'rpin',x:r1(x),z:r1(z),w:r1(a),v,r:r1(r-.15),l:r1(h*2+3),d:21}))}if(!easy)for(let q=0;q<2;q++)run.at(d*.6+q*.9,()=>this.bzFan(b,6+(p>1?1:0),.33,11.5,{...PC,l:2.8}))});t+=d+pass*.8}b.cd=t+.9},
 // ---- what he needs for the next dish. It all comes down. The last thing you can eat
 hrain(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,n=easy?7:10+p*2;b.sm=2;this.bzName('Ingredients. Mind your head','#ff8a6a');for(let k=0;k<n;k++)run.at(k*.2*w,()=>{const q=this.bzAny(this.bzTarget(b));if(!q)return;const g=FOOD[k%5],[x,z]=k%3===1?this.bzIn(q.x,q.z):k%3?this.bzIn(q.x+rnd(-8,8),q.z+rnd(-8,8)):this.bzLead(q,.9),o={x,z,r:2.1,d:1.08*w,c:'#ff8a5a',g},f=()=>{this.bzBoom(x,z,2.1,16,'#ff8a5a',{g,q:1});if(k===n-1)this.bzE({a:'kk',x:r1(x),z:r1(z),b:1})};if(k<2)run.w({...o,d:this.bzFit(o)},f);else if(k===n-1){if(!run.may(o,f))this.bzE({a:'kk',x:r1(x),z:r1(z),b:1})}else run.may(o,f)});b.cd=n*.2*w+1.5},
 // ---- the pizza cutter runs from edge to edge. You see its whole way first
 hcut(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,n=easy?3:4+(p>1?1:0),st=this.bz.ls?HB*2:.5;b.mode='busy';b.cd=9;b.sm=2;this.bzName('Pizza cutter. Look where it bounces',CU);const P=[[b.x,b.z]],L=[];let x=b.x,z=b.z;for(let k=0;k<n;k++){const q=this.bzAny(T),[tx,tz]=k%2?[q.x+rnd(-5,5),q.z+rnd(-5,5)]:this.bzLead(q,.5);let a=ang(x,z,tx,tz),l=this.bzWall(x,z,a,.9);if(l<9){a=ang(x,z,0,0)+rnd(-.5,.5);l=this.bzWall(x,z,a,.9)}L.push({x,z,a,l,r:1.05,d:1.25*w+k*st});x+=Math.sin(a)*l;z+=Math.cos(a)*l;P.push([x,z])}const e=this.bzFitAll(L,8),d0=this.bzOn(L[0].d+e);this.bzE({a:'pc',L:P.flat().map(r1),d:d0,s:st});L.forEach((o,k)=>{const d=d0+k*st;run.w({...o,d:this.bz.ls?d-.001:d,c:CU},()=>{this.bzLane(o.x,o.z,o.a,o.l,.95,20)})});run.at(d0,()=>{b.sm=0});run.at(d0+n*st+.1,()=>{if(!easy)this.bzCirc(x,z,7,8,{g:'cheese',d:11,l:2.2,n:5});b.mode=null;b.cd=1.1})},
 // ---- the pepper mill
 hmill(b,T,p){const easy=!this.bzDiff().fk,run=this.bzRun(b),s=R()<.5?1:-1,m=easy?2:4,len=easy?2.2:3;b.mode='busy';b.cd=9;this.bzName('Pepper mill. Walk the way it turns','#c8b0d8');let t=-.7,n=0,a=ang(b.x,b.z,T.x,T.z)+PI/m;b.fn=dt=>{t+=dt;b.yaw=a;if(t<0)return;if((n-=dt)<0){n+=.12;a+=s*.17;if(this.bz.P.length<150)this.bzP(Array.from({length:m},(_,i)=>[b.x,b.z,a+i*TAU/m,7.5]),{g:'pepper',d:10,l:3.4})}if(t>len){b.fn=null;b.mode=null;b.cd=1.1}};void run},
 // ==================================================================== the stove
 hcook(b,T,p){const c=this.bz,df=this.bzDiff(),run=this.bzRun(b),easy=!df.fk,n=p===0?0:p===1?1:R()<.65?2:R()<.5?1:0,[sh,d]=COOK[this.diff]||COOK.Normal,l=Math.hypot(T.x,T.z)||1,k=Math.max(0,l-7.5)/l,[x,z]=this.bzIn(T.x*k+(l<8?-T.x/l*(7.5-l)*.8:0),T.z*k+(l<8?-T.z/l*(7.5-l)*.8:0),5);b.mode='busy';b.cd=40;b.aux=0;const a=ang(x,z,T.x,T.z),bx=x-Math.sin(a)*1.9,bz=z-Math.cos(a)*1.9;b.jx=[b.x,b.z,bx,bz,c.T,.55,4];
  run.at(.55,()=>{b.jx=null;b.x=bx;b.z=bz;b.y=0;const h0=b.hp,need=b.max*sh;this.bzE({a:'ck',x:r1(x),z:r1(z),d,n,w:r1(a)});this.bzName('He cooks: '+DISH[n][1]+'. Hit him to burn it','#ffd34a');let t=0,m=1.3;b.fn=(dt,Q)=>{t+=dt;b.yaw=ang(b.x,b.z,Q.x,Q.z);b.aux=clamp((h0-b.hp)/need,0,1);
    if(b.aux>=1){b.fn=b.mode=null;b.aux=0;b.cq=null;b.brN=(b.brN||0)+1;c.gen++;this.bzE({a:'ckb'});this.bzE({a:'cl'});b.stn=b.exp=b.brk=c.T+3;b.cd=.5;b.na=0;return}
    if(t>=d){b.fn=null;b.aux=0;const q=DISH[n][0];this.bzE({a:'cks',n});this.bzName('Order up! '+DISH[n][1],'#ff5a4a');c.cur=b.last=q;G3ATT[q].call(this,b,Q,p);return}
    // meanwhile something falls now and then, so that you do not stand still
    if((m-=dt)<0){m=easy?2.4:p>1?1:1.35;const e=this.bzAny(Q),g=FOOD[R()*5|0],[X,Z]=this.bzLead(e,.6),o={x:X,z:Z,r:2.1,d:1.05*df.wn,c:'#ff8a5a',g};run.may(o,()=>this.bzBoom(X,Z,2.1,14,'#ff8a5a',{g,q:1}));if(!easy)this.bzCirc(b.x,b.z,p>1?13:11,8.5,{g:n===1?'cheese':n?'tomato':'pancake',d:12,l:2.8,n:5,s:1.5,r:.5},R()*TAU)}}})},
 // ---- served: a tower of pancakes, each as big as a room
 dtower(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,n=easy?3:4+(p>0?1:0);b.mode='busy';b.cd=9;let t=.1;for(let k=0;k<n;k++){run.at(t,()=>{const q=this.bzAny(this.bzTarget(b));if(!q)return;const[x,z]=this.bzLead(q,.7,3),o={x,z,r:4.6,d:1.3*w};o.d=this.bzFit(o,8);run.w({...o,c:TW},()=>{this.bzBoom(x,z,4.6,25,TW);if(!easy)this.bzCirc(x,z,12,8.5,{...PC,s:1.6,r:.45,l:1.9});if(k===n-1&&this.bzHop(x,z,9.5))this.bzRing(x,z,9.5,14,BU)})});t+=.82*w+.1}run.at(t+1.2*w,()=>{b.mode=null;b.cd=.6})},
 // ---- served: cheese over everything. Only the plates stay clean
 dlava(b,T,p){const easy=!this.bzDiff().fk,run=this.bzRun(b),n=easy?4:3,L=[],a0=R()*TAU;let d=easy?2.7:2.1;for(let i=0;i<n;i++){const a=a0+i*TAU/n+rnd(-.3,.3),l=rnd(5,10);L.push([r1(Math.sin(a)*l),r1(Math.cos(a)*l),3.1])}for(const e of this.list)if(this.bzUp(e))d=Math.max(d,Math.min(...L.map(q=>D(e.pos.x,e.pos.z,q[0],q[1])))/7.4+.5);d=this.bzOn(r1(d));b.mode='busy';b.cd=9;this.bzE({a:'sf',L,d});run.at(d,()=>{for(const e of this.list)if(this.bzUp(e)&&!L.some(q=>D(e.pos.x,e.pos.z,q[0],q[1])<q[2]))this.bzHit(e,27,{par:0});this.bzE({a:'ht',L:[],f:1});run.at(.5,()=>{b.mode=null;b.cd=.6})});void p},
 // ---- served: the whole pizza. First it lands, then its slices run out to all sides, twice
 dpizza(b,T,p){const df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,A=this.bz.arena,o={x:0,z:0,r:7.4,d:Math.max(1.75,2.3*w)};b.mode='busy';b.cd=9;o.d=this.bzFit(o,8);const a0=R()*TAU;run.w({...o,c:PZ},()=>{this.bzBoom(0,0,7.4,27,PZ);this.bzE({a:'snd',n:'titan'});const cut=(k,then)=>{const L=Array.from({length:8},(_,i)=>({x:0,z:0,a:a0+(i+k*.5)*TAU/8,l:A.hx,r:1.25,d:(k?1:1.15)*w})),e=this.bzFitAll(L,7);for(const q of L)run.w({...q,d:q.d+e,c:PZ},()=>{this.bzE({a:'gz',x:0,z:0,w:r1(q.a),r:1.2,l:q.l,c:PZ,q:1});this.bzLane(0,0,q.a,q.l,1.1,19)});if(!easy)run.at(L[0].d+e+.05,()=>this.bzFan(b,5,.4,10,{g:'tomato',d:12,l:2.6,n:4}));run.at(this.bzOn(L[0].d+e)+.06,then)};run.at(.1,()=>cut(0,easy?()=>{b.mode=null;b.cd=.6}:()=>cut(1,()=>{b.mode=null;b.cd=.6})))})},
 // ==================================================================== his big moment in the last stand: Last Call. A beam out of every corner of the kitchen. They swing, and you walk or jump with them. Then he is out of breath
 hlast(b,T,p){const c=this.bz,df=this.bzDiff(),w=df.wn,run=this.bzRun(b),easy=!df.fk,d=easy?4.8:6,wn=r1(Math.max(1.15,1.5*w)),s=R()<.5?1:-1;b.mode='busy';b.cd=40;this.bzName('Last Call. Walk with the beams, or jump',BE);b.jx=[b.x,b.z,0,0,c.T,.5,4];run.at(.5,()=>{b.jx=null;b.x=b.z=b.y=0;this.bzE({a:'lc',w:s,wn,d,v:easy?.32:.42})});for(let t=.5+wn+.5,k=0;t<wn+d-.2;t+=easy?1.4:.75,k++)run.at(t,()=>{const q=this.bzAny(this.bzTarget(b));if(!q)return;const g=FOOD[k%5],[x,z]=k%2?this.bzIn(q.x+rnd(-5,5),q.z+rnd(-5,5)):this.bzLead(q,.6),o={x,z,r:2,d:1.15*w,c:'#ff8a5a',g};run.may(o,()=>this.bzBoom(x,z,2,14,'#ff8a5a',{g,q:1}))});
  run.at(.5+wn+d+.1,()=>{b.cq=null;this.bzPuff(b,run,easy?4:3,'Out of breath. Hit him!');
   // it comes back later, if there is still a fight
   if(c.B[0]){c.B[0].big=0;b.phT=c.T+(easy?26:20)}});void p},
};
// ==================================================================== looks
const K2=(t,a,b)=>clamp((t-a)/(b-a),0,1),GD=['#ffe25a','#ff8a2a','#ff4a1a'];
export const LC4=[0,1,2,3].map(i=>{const a=PI/4+i*PI/2;return[Math.cos(a)*19.4,Math.sin(a)*19.4]});
export const cg3Look={
 // called for every event before it is carried out (rushvis.js)
 bzCg3Ev(ev){const c=this.bz;if(!at11(c))return;const T=c.T,fx=this.fx,au=this.audio,at=(x,z,y=1)=>({x,y:OY+y,z}),shk=v=>{this.view.shake=Math.max(this.view.shake,v)},b=c.B[0];switch(ev.a){
  case'st':if(ev.s==='fight'&&ev.ph===2){c.ls=1;c.t2=0;this.bzSong('last')}break;
  case'ck':c.ck={x:ev.x,z:ev.z,d:ev.d,n:ev.n,w:ev.w,t:T,s:-1};fx.ring(at(ev.x,ev.z,.3),4,PA,.5);fx.dust(ev.x,OY+.1,ev.z,8,4);au.play('slam',at(ev.x,ev.z),.9);au.play('whoosh',at(ev.x,ev.z),.7);break;
  case'ckb':{const q=c.ck;c.ck=null;c.mvp=null;if(!q)break;if(b){b.brk=T+3;b.bk=b.bk||0}fx.explosion({x:q.x,y:OY+2,z:q.z},5,'#ff8a2a');fx.ring(at(q.x,q.z),9,'#8dff9a',.6);for(let i=this.bzNum(16);i>0;i--)fx.puff(q.x+rnd(-1,1),OY+rnd(1,3),q.z+rnd(-1,1),rnd(-3,3),rnd(2,6),rnd(-3,3),'#3a3034',rnd(.9,1.7),rnd(1,1.8),1.7,.6,0,1);au.play('expl',null,1);au.play('clang',null,1);shk(.9);this.bzBig('BURNT!','He is open. Hit him now',1.6,'#8dff9a');break}
  case'cks':{const q=c.ck;c.ck=null;if(q){fx.ring(at(q.x,q.z),8,'#ff5a4a',.6);fx.burst(q.x,OY+2.4,q.z,26,10,'#ffd34a',.6,4)}au.play('horn',null,.6);au.play('cwding',null,1);shk(.5);break}
  case'ht':if(ev.f){c.F.push({k:'lava',t:T,lf:.9});shk(.7);break}c.F.push({k:'hot',t:T,lf:.5,L:ev.L});shk(.45);if(!(c.g3T>T)){c.g3T=T+.1;au.play('expl',null,.7);au.play('swell',null,.6)}for(let i=this.bzJn(30);i>0;i--){const j=(R()*ev.L.length/2|0)*2;fx.emit(ev.L[j]+rnd(-3.6,3.6),OY+.2,ev.L[j+1]+rnd(-3.6,3.6),0,rnd(5,12),0,GD[R()*3|0],.55,8,rnd(.25,.55),-.4)}break;
  case'pc':c.pc={L:ev.L,t:T,d:ev.d,s:ev.s,n:-1};au.play('zapp',at(ev.L[0],ev.L[1]),.6);break;
  case'lc':for(let i=0;i<4;i++)c.E.push({x0:LC4[i][0],z0:LC4[i][1],x1:-LC4[i][0],z1:-LC4[i][1],s:T,t0:T+ev.wn,end:T+ev.wn+ev.d,d:16,c:BE,sw:i,sg:ev.w,sv:ev.v,src:c.cur||'hlast'});c.lcT=T;au.play('titan',null,.7);au.play('swell',null,.9);break;
  case'x':if(ev.c===TW&&ev.r>4){c.F.push({k:'cake3',t:T,lf:1.3,x:ev.x,z:ev.z,r:ev.r});shk(.7);for(let i=this.bzNum(8);i>0;i--){const a=R()*TAU;fx.puff(ev.x+Math.sin(a)*ev.r*.7,OY+.3,ev.z+Math.cos(a)*ev.r*.7,Math.sin(a)*6,1,Math.cos(a)*6,'#ffe2b0',.8,1.4,1.6,.4,0,1.5)}}else if(ev.c===PZ&&ev.r>7){c.F.push({k:'piz3',t:T,lf:3,x:ev.x,z:ev.z,r:ev.r});shk(1)}else if(ev.c===EG&&ev.q===1)c.F.push({k:'yolk',t:T,lf:.6,x:ev.x,z:ev.z});break}},
 // a mark that looks like something. True: nothing else has to be drawn for it
 bzCg3Mark(w,k){const c=this.bz,t=this.t;if(!at11(c))return false;
  if(w.c===TW&&w.r>4){const y=.6+30*Math.pow(1-k,1.5);this.bzM('pcake',w.x,y,w.z,t*.9+w.x,w.r,w.r,w.r,.07*Math.sin(t*5),.07*Math.cos(t*4));this.bzShad(w.x,w.z,w.r*(.3+.6*k),.055);return true}
  if(w.c===PZ&&w.r>7){const y=.7+38*Math.pow(1-k,1.35);this.bzM('gpizza',w.x,y,w.z,t*1.1,w.r,w.r,w.r,.05*Math.sin(t*3),.05*Math.cos(t*3));this.bzShad(w.x,w.z,w.r*(.3+.65*k),.055);return true}
  if(w.c===TI&&w.l){if(k>.3&&R()<.05+.12*k&&this.bzJn(1))this.fx.emit(w.x+rnd(-3.5,3.5),OY+.15,w.z+rnd(.3,w.l-.3),0,rnd(1,4)*k,0,GD[R()*3|0],.5,0,rnd(.14,.3),-.3);return true}
  if(w.c===RO&&w.l){const s=Math.sin(w.w),o=Math.cos(w.w),u=-1+.5*Math.sin(t*16+w.x)*(1-k);this.bzM('rpin',w.x+s*u,1.05,w.z+o*u,w.w,w.r,1.05,1.05,Math.sin(t*9)*.2);return true}
  return false},
 bzCg3F(f,u){const c=this.bz;
  if(f.k==='hot'){const n=this.bzLo()?2:4,h=1.25*Math.sin(PI*Math.min(1,u*1.05+.1));for(let i=0;i<f.L.length;i+=2)this.bzFlames(f.L[i],f.L[i+1],3.4,h,n);return true}
  if(f.k==='lava'){const k=Math.min(1,u*5)*(1-K2(u,.6,1)),A=c.arena;this.bzMark(0,0,0,A.hx*2,A.hx*2,0,'#ffb820',.96,1,k,.04);if(R()<.9)for(let i=this.bzJn(3);i>0;i--){const a=R()*TAU,l=Math.sqrt(R())*A.hx;this.fx.emit(Math.sin(a)*l,OY+.2,Math.cos(a)*l,0,rnd(3,8),0,R()<.5?'#ffe27a':'#ffb020',.6,10,rnd(.3,.6),-.3)}return true}
  if(f.k==='cake3'){const q=.3*Math.cos(u*30)*Math.exp(-u*8),g=1-K2(u,.75,1);this.bzM('pcake',f.x,.45*g,f.z,f.x,f.r*(1+q*.4)*Math.max(.01,g),f.r*(1-q)*Math.max(.01,g),f.r*(1+q*.4)*Math.max(.01,g));return true}
  if(f.k==='piz3'){const q=.25*Math.cos(u*60)*Math.exp(-u*14),g=Math.max(.01,1-K2(u,.85,1));this.bzM('gpizza',f.x,.12,f.z,0,f.r*(1+q*.3)*g,f.r*(.5-q*.3)*g,f.r*(1+q*.3)*g);return true}
  if(f.k==='yolk'){const g=Math.min(1,u*6)*(1-K2(u,.6,1));this.bzMark(0,f.x,f.z,4.2*g,4.2*g,0,'#ffffff',.9,1,.9,.05);this.bzMark(0,f.x,f.z,1.7*g,1.7*g,0,'#ffb820',.97,1,1,.06);return true}
  return false},
 // a rolling pin on its way
 bzPinRoll(x,hx,hz,l){if(l>x.l+.5)return;const s=Math.sin(x.w),o=Math.cos(x.w);this.bzM('rpin',hx,1.05,hz,x.w,x.r,1.05,1.05,l/1.05);this.bzShad(hx,hz,2.2);if(R()<.4)this.fx.dust(hx-s+o*rnd(-1,1)*x.r,OY+.1,hz-o-s*rnd(-1,1)*x.r,1,3)},
 // once a frame
 bzCg3Frame(dt){const c=this.bz,b=c.B[0];if(!at11(c)||!b)return;const T=c.T,t=this.t,fight=c.st==='fight';this.bzCardDraw(dt);
  if(b.g&&b.v)this.bzRim(b,'#fff3d4',c.ls?'#ff3a1a':HO,c.st!=='cut'&&b.hp>0&&!b.sil?1:0,c.ls?.28:.2);
  // the last stand: he burns. Embers come off him
  if(c.ls&&fight&&b.hp>0&&this.bzRate(dt,26)){const a=R()*TAU;this.fx.emit(b.x+Math.sin(a)*1.5,OY+b.y+rnd(.2,4.4),b.z+Math.cos(a)*1.5,rnd(-1,1),rnd(3,7),rnd(-1,1),GD[R()*3|0],.7,-1,rnd(.25,.55),-.4)}
  // the beams swing. Where they are follows from the time alone
  let bm=0;for(const q of c.E)if(q.sw!==undefined){bm=1;const s=Math.max(0,T-q.t0),a=q.sg*.5*Math.sin(s*q.sv*1.9),x=q.x0,z=q.z0,w=Math.atan2(-x,-z)+a;q.x1=x+Math.sin(w)*39;q.z1=z+Math.cos(w)*39;const on=T>q.t0,k=clamp((T-q.s)*2,0,1);this.bzFlames(x,z,1.6,(on?1.5:.5+.5*k),this.bzLo()?3:6);this.bzGl(x,1.5,z,on?6:3*k,BE,.7)}if(bm&&fight)this.view.shake=Math.max(this.view.shake,.12);
  const o=c.pc;if(o){const s=(T-o.t-o.d)/o.s,N=o.L.length/2-1;if(s>=N+.1||!this.bzFree())c.pc=null;else{const i=clamp(Math.floor(s),0,N-1),u=clamp(s-i,0,1),x0=o.L[i*2],z0=o.L[i*2+1],x1=o.L[i*2+2],z1=o.L[i*2+3],w=ang(x0,z0,x1,z1),e=s<0?0:u,x=lerp(x0,x1,e),z=lerp(z0,z1,e),g=clamp((T-o.t)*4,0,1)*(s>N?0:1);if(g>.02){this.bzM('cutter',x,1.35*g+(s<0?.12*Math.abs(Math.sin(t*14)):0),z,w,g,g,g,s<0?t*6:t*30);this.bzShad(x,z,1.3);this.bzGl(x,1.3,z,2.6,CU,.3)}if(s>=0&&s<N){if(i!==o.n){o.n=i;this.fx.ring({x:x0,y:OY+1,z:z0},3.5,'#ffffff',.3);this.audio.play('clang',{x:x0,y:OY+1,z:z0},.7)}for(let k=this.bzJn(2);k>0;k--)this.fx.emit(x,OY+.2,z,-Math.sin(w)*rnd(2,8)+rnd(-3,3),rnd(2,7),-Math.cos(w)*rnd(2,8)+rnd(-3,3),R()<.5?'#ffffff':'#ffd34a',.35,14,rnd(.14,.3),-.4)}}}
  // the stove, what is in the pan, the time that is left and how burnt it is
  const q=c.ck;if(q){if(!fight){c.ck=null;return}const u=clamp((T-q.t)/q.d,0,1),g=clamp((T-q.t)*5,0,1),cam=this.camera.position,f=ang(q.x,q.z,cam.x,cam.z),rx=Math.cos(f),rz=-Math.sin(f),br=clamp(b.aux||0,0,1);this.bzM('stove',q.x,(1-g)*6,q.z,f,1,1,1);this.bzFlames(q.x,q.z,.7,.55+.6*u,3);this.bzShad(q.x,q.z,1.9);
   const h=Math.abs(Math.sin(t*5)),fy=2.05+1.5*h;this.bzPut(['pancake','cheese','tomato'][q.n],q.x,OY+fy,q.z,1.5+.9*u,t*5*(h>.2?1:0));this.bzGl(q.x,2.2,q.z,3+2*u,br>.5?'#ff3a1a':PA,.45);if(R()<dt*(5+26*br))this.fx.puff(q.x+rnd(-.5,.5),OY+2.4,q.z+rnd(-.5,.5),rnd(-.3,.3),rnd(1.5,3),0,br>.4?'#4a3e40':'#fff2dc',rnd(.9,1.5),rnd(.5,.9),1.5,.4,0,.6);
   // the ring on the floor is the time, the little blocks over the stove are the burn
   this.bzMark(0,q.x,q.z,7,7,0,u>.7?'#ff4a3a':'#ffd34a',u,1,.9,.06);const n=10;for(let i=0;i<n;i++){const on=i<Math.round(br*n),e=(i-(n-1)/2)*.42;this.bzM('crumb',q.x+rx*e,5,q.z+rz*e,f,1.25,1.25,1.25,0,0,on?(br>.7?'#8dff9a':'#ffb02a'):'#3a2a28')}
   const s=Math.ceil(q.d-(T-q.t));if(s!==q.s&&s>0&&s<=9){q.s=s;c.N.push({x:q.x,y:5.7,z:q.z,v:String(s),t:T,cr:1,c:s<4?'#ff5a4a':'#ffd34a',m:true});if(s<4)this.audio.play('click',{x:q.x,y:OY+1,z:q.z},1)}}},
 // one of his cards is gone for good
 bzCardLost(k,n,col){const c=this.bz,b=c.B[0],fx=this.fx;if(!c.hc||!b)return;c.hc.own=c.hc.own.filter(q=>q!==k);if(k==='bubble')b.bub=0;if(k==='brick')b.hb=null;if(k==='greedy')b.fed=0;if(k==='echo')c.rec=null;const at={x:b.x,y:OY+b.y+5,z:b.z};fx.ring(at,7,col,.6);fx.burst(at.x,at.y,at.z,40,9,col,.9,5);for(let i=this.bzNum(18);i>0;i--)this.bzBits(this.bzSty(0,0,0),b.x,b.y+5,b.z,1,7,8,.5,'paper',[col,'#ffffff']);this.audio.play('glass',null,1.2);this.audio.play('cwding',null,.9);this.bzNote('Card lost for good: '+n,col)},
};
