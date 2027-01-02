// "Boss Rush": how each boss goes down, and the beginning and the end of the Encore. Everybody stays in the picture, falls where you can see it, and is still lying there afterwards.
// Built like the scenes in rushopen.js. at: where everybody stands, whatever happened in the fight, so that the scene is the same on every machine.  rest: how they lie when it is over or skipped
import {clamp,lerp} from './data.js';
import {OY,PI,TAU,R,V,ez,out,inn,seg,rnd,bo,sq,acNew} from './rushstage.js';
import {BD,ENC,BEAT,BEAT0} from './rushboss.js';
const arc=(u,h)=>Math.sin(clamp(u,0,1)*PI)*h,see=(i=0,y=2.4,k=.75)=>(g,c)=>{const b=c.B[i];return[b.x,y+b.y*k,b.z]},PARTY=['#ffe94a','#7dfcff','#b98cff','#7dff9a','#ff7ab8'],LIE=1.5;
const down=(...L)=>(B)=>L.forEach((o,i)=>{if(B[i])B[i].dn=acNew(Object.assign({r:LIE,noh:1,id:.35,gl:0,lit:.3},o))});
const big=(g,c,t='DEFEATED')=>{g.bzBig(t,BD[c.bi].n,2.6,'#ffd34a');g.bzSnd('win',.8)};
// the moment of the last hit: everything stops, sparks, and the song sinks away under the scene
const last=(x,y,z,C)=>[0,(g,q,c)=>{c.smo=.3;g.bzFl(.18);g.bzShk(1);g.bzSnd('cwthwack',1);g.bzSnd('expl',.9);g.fx.ring(V(x,OY+y,z),9,C[0],.5);g.bzSparks(x,y,z+.6,54,13,C);g.bzThrow(6,{m:'star',p:[x,y,z+.6],v:[0,5,1],vj:[6,3,2],s:[.7,1.1],l:1.2})}];
// a fall onto the back (d 1: his head to the left, -1: to the right) that bounces once. Gives back how far he has turned
const topple=(s,T=.45,d=1)=>s<0?0:d*(LIE*inn(s/T)-(s>T?.17*Math.abs(Math.sin(Math.min(1,(s-T)/.3)*PI)):0));
const thud=(t,x,z,k,c)=>[t,g=>g.bzThud(x,z,k,c)];
// a thing that has been let go: thrown up from a, comes down at b, sticks or lies there. Gives back place and turn
const drop=(t,t0,t1,a,b,h)=>{const u=seg(t,t0,t1);return[lerp(a[0],b[0],u),lerp(a[1],b[1],u)+arc(u,h),lerp(a[2],b[2],u),u]};
const PB=[[0,-6],[7.5,-9],[-7.5,-7.5],[3.6,-10],[0,-6]],PT=[1.15,1.68,2.25,2.75,3.3],PH=[0,5.6,4.6,3.4,2.4];
const DP=u=>{const w=u*TAU*1.75;return[Math.sin(w)*(8.5-4*u),1.6+3.6*Math.sin(Math.min(1,u*1.25)*PI*.9),-6.5-3.6*Math.sin(w*.5+.3)*(1-u*.4)]};
export const FALL={
 // ------------------------------------------------------------------ Xiao Long Bao: he springs a leak. The steam goes out of him until he is flat
 d0:{len:6.6,at:[[0,-6]],warm:['chop','lid','crumb','star','@dump'],rest:down({sx:1.14,sy:.62}),
  sh:[[0,1.5,[2.6,1.9,.9],[1.7,2.2,-.2],[0,3,-6],[0,3,-6],48],[1.5,3.75,[-1.2,1,3.8],[.6,1.3,3.1],see(0,2.7,.55),0,58],[3.75,6.6,[3.1,.9,.4],[2.2,2,1.6],[0,2.4,-6],[-.3,1.2,-6],50]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,J=[.5,.8,1.1],n=J.filter(x=>t>x).length,fl=seg(t,1.5,3.75);c.dkK=.12;a.gl=.3*(1-fl);
   if(t<1.5){a.r=.13*bo(t,13,2.2);a.bd=.16*bo(t,9,2);a.ps='stun';for(const x of J)if(t>x)sq(a,.1*bo(t-x,20,6));a.sx*=1+.12*seg(t,.9,1.5)+.02*Math.sin(t*50)*seg(t,1.1,1.5)}
   // three holes, three jets
   if(t>J[0]&&t<4.6){const P=[[-.5,.3,-2.4,.5],[.5,.38,2.3,.9],[-.1,.66,-.8,2.4]];for(let i=0;i<n;i++)if(g.bzRate(dt,t<3.75?46:20)){const p=P[i],k=t<1.5?1:1.5;g.fx.puff(b.x+p[0]*3.4*a.sx,OY+b.y+p[1]*5.4*a.sy,b.z+.5,p[2]*5*k,p[3]*3*k,1+R(),'#fffaf0',.7,.6,1.7,.62,0,.6)}}
   // he flies about like a balloon that was let go, and every time he comes down there is less of him
   if(t>=1.5&&t<3.75){const X=[0,3.8,-3.4,0],T=[1.5,2.3,3.05,3.75],i=t<T[1]?0:t<T[2]?1:2,u=seg(t,T[i],T[i+1]);b.x=lerp(X[i],X[i+1],u);b.y=arc(u,[3.6,2.7,1.7][i]);a.r=[1,-1,1][i]*-TAU*ez(u);a.noh=1;sq(a,-.1);if(i)sq(a,.26*bo(t-T[i],20,9));a.sy*=1-.09*(i+u);a.sx*=1-.05*(i+u)}
   if(t<1.5)return;a.noh=1;
   if(t>=3.75){const s=t-3.75,f=ez(seg(t,4.5,5.35));a.sy*=.73-.11*f;a.sx*=.85+.29*f;sq(a,.3*bo(s,15,6));if(s<.75)a.r=.1*Math.sin(s*11);else a.r=topple(t-4.5,.4);a.id=.35;if(t>4.9)a.sy*=1+.05*Math.sin(t*2.4);if(t>4.95)g.bzDizzy(-1.9,1.9+.2*Math.sin(t*2),-5.6,.95)}
   // the sticks stay in the floor, the lid takes its time
   for(const[x,z,T]of[[2.7,-5.2,4.15],[3.3,-5.6,4.32]])if(t>1.5){const p=drop(t,T-.55,T,[x-1,10,z],[x,2.05,z],0);if(t>T-.55)g.bzM('chop',p[0],p[1],p[2],0,1,1,1,PI,.14*(x<3?1:-1)+.12*bo(t-T,42,7)+(1-p[3])*6)}
   if(t>3.9){const u=seg(t,3.9,4.9),w=Math.max(0,1-(t-4.9)/1.1);g.bzM('lid',lerp(-9,-3.4,u),t<4.9?1.15:.1+1.0*w*w,-4.2,t<4.9?0:t*(5+9*(1-w)),1.25,1.25,1.25,t<4.9?0:.9*w*w,t<4.9?PI/2:0)}},
  ev:[last(0,3.2,-6,['#ffcf5a','#ffffff','#ff8a1f']),...[.5,.8,1.1].map((t,i)=>[t,g=>{g.bzSnd('popup',.7);g.bzNoise(4-t,4200+i*900,1100,.22,'bandpass');g.bzTone(820+i*210,3.3-t,.1,'triangle',330);g.bzSteamAt([-1.7,1.7,-.4][i],[1.7,2.1,3.6][i],-5.4,12,{v:6,r:.2})}]),[1.5,g=>{g.bzSnd('whoosh',1);g.bzSteamAt(0,.3,-6,20,{v:8,r:1})}],...[[2.3,3.8],[3.05,-3.4]].map(([t,x])=>[t,g=>{g.bzSnd('bounce',.9);g.bzShk(.35);g.bzSteamAt(x,.4,-6,14,{v:7});g.bzThrow(5,{g:'dump',p:[x,1,-6],v:[0,7,2],vj:[4,2,3],s:[.9,1.3],l:2,b:.5})}]),[3.75,g=>{g.bzSnd('squeak',.9);g.bzShk(.3)}],
   ...[4.15,4.32].map(t=>[t,g=>{g.bzSnd('cwthwack',.45);g.bzShk(.2)}]),[4.5,g=>g.bzTone(420,.5,.2,'triangle',120)],[4.9,(g,q,c)=>{g.bzThud(0,-6,.9,'#ffcf5a');g.bzSteamAt(0,.4,-6,26,{r:2,v:7});big(g,c)}],[5.45,g=>g.bzSnd('clang',.25)],[5.8,g=>g.bzSnd('clang',.15)]]},
 // ------------------------------------------------------------------ UnCoolguy16: click. Click. He throws the useless thing away, and it goes off
 d1:{len:6.5,at:[[0,-8.6]],warm:['egun','rpipe','crumb','star','drop'],rest:down({}),
  sh:[[0,1.75,[-2.9,2,-2.2],[-2,2.2,-2.9],[.5,3,-8.6],[.5,3,-8.6],54],[1.75,3.35,[3.2,1,-2],[2.5,.9,-2.4],[0,4,-8.6],[0,3.8,-8.6],66],[3.35,6.5,[3.1,1,-2.2],[1.9,2.4,-1.6],[0,2.8,-8.6],[-.2,1.3,-8.6],58]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,hit=2.88;c.dkK=.1;b.yaw=.3;
   if(t<1.75){a.r=.12*bo(t,12,3);a.bd=.1*bo(t,9,2);if(t<.45)a.ps='stun';else{const k=Math.max(0,1-Math.abs(t-.72)*9)+Math.max(0,1-Math.abs(t-1.06)*9);a.ps=t<1.3?'point':'raise';a.w=-.3*k;a.r=.03*k;if(t>1.25)a.w=.35*Math.sin(t*26)*(1-seg(t,1.5,1.75))}}else a.noh=1;
   // the gun: up, down, and off it goes
   if(t>1.62){const p=drop(t,1.62,2.4,[2.6,3,-8.2],[3.4,.35,-7.2],4.4),s=t-2.4,kx=s>0?Math.min(1,s*3)*.9:0;g.bzM('egun',p[0]+kx,p[1]+(s>0?arc(seg(s,0,.35),1):0),p[2],0,1.25,1.25,1.25,0,t<2.4?t*15:1.2+(s<.35?s*9:3.1))}
   if(t>1.75&&t<hit){a.ps='idle';a.bd=-.16*ez(seg(t,2.42,2.6));a.r=.05*ez(seg(t,2.42,2.6))}
   // the pipe
   const p=seg(t,2.46,hit),s=t-hit;if(t>2.3&&s<0)g.bzM('rpipe',0,lerp(13,6.3,p*p),-8.3,.2,1.9,.55,.55,t*3);else if(s>=0){const u=seg(s,0,.75),v=seg(s,.75,1.1);g.bzM('rpipe',lerp(0,-4.6,u)-v*.7,lerp(6.3,.55,u*u)+arc(u,1.5)+arc(v,.6),-7.6+u*.5,.2+u*1.2,1.9,.55,.55,t*6*(1-v))}
   if(s>=0){sq(a,.36*bo(s,19,5));if(t<4.35){g.bzDizzy(0,6.1,-8.5,1.7);a.r=.2*Math.sin(s*5.2)*Math.min(1,s*1.4);a.bd=.1*Math.sin(s*5.2+.6);b.x=-.35*Math.sin(s*5.2)}else{const k=t-4.35;a.r=topple(k,.55,1)+.18*(1-seg(k,0,.2));b.x=-.5*ez(k*2)*(1-ez(k*2));if(k>.6)g.bzDizzy(-3,1.7,-8.1,.9)}}},
  ev:[last(0,3.2,-8.6,['#ff6060','#ffffff','#ffcf5a']),[.72,g=>g.bzSnd('click',2.2)],[1.06,g=>g.bzSnd('click',2.2)],[1.4,g=>g.bzSnd('click',1.2)],[1.62,g=>g.bzSnd('whoosh',.8)],[2.4,g=>{g.bzSnd('laser',1);g.bzSnd('clang',.5);g.bzShk(.4);g.fx.explosion(V(3.4,OY+.6,-7.1),1.6,'#ffe08a');g.fx.tracer(V(3.4,OY+.6,-7.1),V(.2,OY+10,-8.4),'#ff5a5a',.25,.35);g.bzSparks(.2,9.9,-8.4,24,7,['#ffe08a','#ffffff'])}],
   [2.88,(g,q,c)=>{c.smo=.1;g.bzSnd('clang',1.3);g.bzSnd('cwthwack',.9);g.bzShk(.9);g.bzSparks(0,5.9,-8,30,9,['#ffe08a','#ffffff']);g.bzThrow(7,{m:'star',p:[0,6,-7.9],v:[0,4,1],vj:[5,2,2],s:[.7,1],l:1.3})}],[3.63,g=>{g.bzSnd('clang',.6);g.bzShk(.3);g.fx.dust(-4.6,OY+.1,-7.6,8,4)}],[4.35,g=>g.bzTone(700,.5,.2,'sine',180)],[4.9,(g,q,c)=>{g.bzThud(0,-8.6,1,'#ff6060');big(g,c)}]]},
 // ------------------------------------------------------------------ Evil Fung: bounces like a ball that nobody can stop, a little lower and a little smaller every time
 d2:{len:6.3,at:[[0,-6]],warm:['crumb','star','@bubble','@fung0','@fung1','@fung2'],rest:down({sc:.72,img:'fung0'}),
  sh:[[0,1.15,[1.9,2.2,.6],[1.2,2.5,-.2],[0,3,-6],[0,3.1,-6],50],[1.15,3.3,[0,1.6,6.8],[0,1.9,5.8],see(0,2.4,.35),0,62],[3.3,6.3,[-2.7,.8,-.3],[-1.9,1.5,.8],[0,1.9,-6],[0,1,-6],48]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac;c.dkK=.08;a.noh=1;if(t<1.15){const k=ez(seg(t,.3,1.1));a.img='fung2';a.sc=1+.3*k;sq(a,.16*k+.05*Math.sin(t*44)*k);a.r=.1*bo(t,14,3);g.bzGl(0,3.2,-9.4,5+2*k,'#ff4ad0',.5*k);return}
   if(t<3.3){const i=PT.findIndex(x=>t<x)-1,u=seg(t,PT[i],PT[i+1]),s=(i+u)/4;b.x=lerp(PB[i][0],PB[i+1][0],u);b.z=lerp(PB[i][1],PB[i+1][1],u);b.y=arc(u,PH[i+1]);a.r=(i%2?1:-1)*(TAU*u+(i===3?0:0));a.sc=lerp(1.3,.72,s);a.img=s<.5?'fung2':'fung1';sq(a,-.2*Math.sin(u*PI)*.6+(i?.34*bo(t-PT[i],22,10):0));if(g.bzRate(dt,70))g.fx.emit(b.x+rnd(-1,1),OY+b.y+rnd(1,4),b.z,rnd(-2,2),rnd(0,2),rnd(-2,2),['#44eaff','#bd55ff','#bff6ff'][R()*3|0],.9,2,.6);return}
   // on his cap, three hiccups, and over
   const s=t-3.3;a.sc=.72;a.img=t<4.7?'fung1':'fung0';if(t<4.75){a.r=PI+.34*Math.sin(s*8)*Math.exp(-s*1.1);sq(a,.3*bo(s,18,6));for(const h of[3.75,4.1,4.45])if(t>h){sq(a,-.16*bo(t-h,20,9));b.y+=.35*arc(seg(t,h,h+.2),1)}}else{const u=seg(t,4.75,5.15);a.r=PI-(PI-LIE)*inn(u)-(u>=1?.14*Math.abs(Math.sin(Math.min(1,(t-5.15)/.3)*PI)):0);a.id=.35;if(t>5.1)g.bzDizzy(-1.9,1.6,-5.6,.75)}},
  ev:[last(0,3.1,-6,['#44eaff','#bd55ff','#ffffff']),[.3,g=>g.bzTone(160,.85,.35,'triangle',620)],...[0,1,2,3].map(i=>[PT[i],g=>{const[x,z]=PB[i];g.bzSnd('bounce',1);g.bzTone(300-i*40,.25,.4,'sine',640-i*90);g.bzShk(.6-i*.1);g.fx.ring(V(x,OY+.3,z),9-i,i%2?'#bd55ff':'#44eaff',.5);g.bzSparks(x,.5,z,24,8,['#44eaff','#bd55ff','#ffffff'],{up:4});g.bzThrow(6,{g:'bubble',p:[x,1.2,z],v:[0,4,0],vj:[5,2,5],s:[.6,1.4],l:2.2,gr:-2,fl:9})}]),[3.3,g=>{g.bzSnd('bounce',.9);g.bzSnd('squeak',.6);g.bzShk(.4);g.fx.dust(0,OY+.1,-6,14,5,'#d8c08a')}],
   ...[3.75,4.1,4.45].map((t,i)=>[t,g=>{g.bzTone(420-i*50,.09,.4,'sine',760-i*90);g.bzThrow(2,{g:'bubble',p:[0,2.4,-5.4],v:[.5,2.5,.5],vj:[1,.6,.4],s:[.6,1],l:2,gr:-1.5,fl:9})}]),[5.15,(g,q,c)=>{g.bzThud(0,-6,.6,'#44eaff');big(g,c)}]]},
 // ------------------------------------------------------------------ the two together: back to back to the last. Then the lights go out, one after the other. All but one
 d3:{len:6.2,at:[[-2.5,-6.5],[2.5,-6.5]],warm:['chop','egun','note','star'],rest(B){down({},{r:-LIE})(B);if(B[1]){B[1].yaw=-.5;B[1].fc=-1}},
  sh:[[0,1.5,[0,1.3,2.6],[0,1.7,1.6],[0,3.1,-6.5],[0,3.1,-6.5],58],[1.5,3.6,[-3.4,1,-.2],[-1.8,1.2,.4],[0,2.9,-6.5],[0,2.8,-6.5],56],[3.6,6.2,[0,2.4,2.4],[0,7.2,5.8],[0,2,-6.5],[0,.8,-6.5],54]],
  step(g,q,c,t,dt){const[b,u]=c.B,lean=ez(seg(t,2.05,2.6)),f0=3.72;c.dkK=t<4.5?.15:[.15,.38,.6,.82][[4.5,4.85,5.2].filter(x=>t>x).length];
   [b,u].forEach((o,i)=>{const s=i?1:-1,a=o.ac;o.yaw=s*.5;if(t<1.5){o.x=s*3.1;a.ps='stun';a.r=.15*bo(t-i*.12,12,2);a.noh=t>.55;sq(a,.12*bo(t,16,4));return}a.noh=1;
    // two steps back, they bump into each other, lean, and slide
    o.yaw=-s*.5;const w=seg(t,1.55,2.05);o.x=s*lerp(3.6,1.85,ez(w));a.r=s*(.07*Math.sin(w*PI*3))+(t>2.05?s*.15*lean:0);if(w>0&&w<1)o.y=Math.abs(Math.sin(w*PI*3))*.22;sq(a,.2*bo(t-2.05,17,6));const sl=ez(seg(t,2.7,3.6));a.sy*=1-.16*sl;a.sx*=1+.09*sl;a.r+=s*.12*sl+.02*Math.sin(t*3);
    if(t>f0){const k=t-f0-i*.1;a.r=s*.27*(1-seg(k,0,.15))-s*topple(k,.45,1);a.sy=lerp(.84,1,seg(k,0,.4));a.sx=lerp(1.09,1,seg(k,0,.4));o.x=s*lerp(1.85,2.5,ez(k*2))}if(t>4.5)a.lit=.75});
   // their things come down without them
   for(const[n,x,t1,s]of[['chop',-5.2,1.62,1],['egun',5.3,1.78,1.25]])if(t>.5){const p=drop(t,.5,t1,[Math.sign(x)*4.6,3,-6],[x,.3,-5],4.5),v=seg(t,t1,t1+.3);g.bzM(n,p[0]+v*Math.sign(x)*.6,p[1]+arc(v,.6),p[2],.2,s,s,s,0,t<t1?t*12:PI/2+v*.4)}
   if(t>4.5)g.bzSpot(0,-6.3,5.6,'#ffe6b8',.13*seg(t,4.5,4.8)+.07*seg(t,5.2,5.4),0,-4,12.5);g.bzDuck(.35*(1-seg(t,3.6,5.6)))},
  ev:[last(0,3.2,-6.5,['#ffcf5a','#ff5a5a','#ffffff']),[.5,g=>g.bzSnd('whoosh',.8)],[1.62,g=>g.bzSnd('clang',.5)],[1.78,g=>g.bzSnd('clang',.5)],[2.05,g=>{g.bzSnd('bounce',.8);g.bzSnd('squeak',.5);g.bzShk(.35);g.bzThrow(4,{m:'star',p:[0,4,-6],v:[0,4,1],vj:[2,1,1],s:[.6,.9],l:1})}],[3.0,g=>g.bzTone(300,.8,.2,'triangle',90)],thud(4.17,-3,-6.5,.8,'#ffcf5a'),[4.27,(g,q,c)=>{g.bzThud(3,-6.5,.8,'#ff5a5a');big(g,c)}],...[4.5,4.85,5.2].map(t=>[t,g=>{g.bzSnd('slam',.6);g.bzSnd('click',1.4)}])]},
 // ------------------------------------------------------------------ Evil Zach: the knife was a copy too. And fifty cheeseburgers want to go home
 d4:{len:6.9,at:[[0,-6.2]],warm:['eknife','shard','crumb','star','@burger'],rest:down({r:-LIE,sx:.88,lift:.55}),
  sh:[[0,1.55,[-2.2,1.9,.2],[-1.4,2.2,-.8],[.2,3,-6.2],[.3,3.1,-6.2],48],[1.55,3.9,[3.2,1,2.6],[2,1.3,3.2],[0,2.8,-6.2],[0,2.8,-6.2],56],[3.9,6.9,[-3.6,.9,.9],[-2,2.2,2.2],see(0,2.3,.55),[.4,1.1,-6.2],54]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac;c.dkK=.1;b.yaw=.3;const N=g.bzLo()?16:38;
   // the last stab: half a knife
   if(t<1.55){const k=seg(t,.35,.62);a.noh=t>.62;a.ps=t<.35?'raise':'stab';a.r=.1*bo(t,12,4);a.bd=.2*ez(k)-.3*ez(seg(t,.85,1.1));if(t>.62){const p=at4(b,a);g.bzM('fist',p[0],p[1],p[2],0,1.1,1.1,1.1,0,0,'#ffee00');g.bzM('crumb',p[0]+.05,p[1]+.35,p[2],0,.9,3,.6,0,-.3,'#4a4a4a')}if(t>1.05)a.r=.07*Math.sin(t*3);return}
   a.noh=1;const gr=seg(t,1.6,2.35),ou=seg(t,2.45,3.85);a.sx*=1+.3*ez(gr)*(1-ou)-.12*ou;a.sy*=1-.05*gr*(1-ou);if(t<2.45)sq(a,.05*Math.sin(t*38)*gr);else if(t<3.9){a.r=.09*Math.sin(t*24);a.bd=-.2;sq(a,-.05+.05*Math.sin(t*24))}
   // the burgers: a fountain of them, and they stay where they fall
   for(let i=0;i<N;i++){const t0=2.45+1.35*i/N,T=.75+.25*((i*7)%5)/5,u=(t-t0)/T;if(u<0)continue;const w=i*2.39996,l=i<12?1+i*.27:3.2+(i%9)*.55,x=Math.sin(w)*l*1.25,z=-5.6+Math.cos(w)*l*.55,y=u<1?2.3*(1-u)+arc(u,3.2+(i%4)*.8):.55+.35*Math.abs(Math.sin(Math.min(1,(u-1)*2.4)*PI));g.bzPut('burger',lerp(.3,x,Math.min(1,u)),OY+y,lerp(-5.2,z,Math.min(1,u)),1.25,u<1?w+u*9:.2*Math.sin(w*3))}
   // he slips on one of them
   if(t>=3.9){const u=seg(t,4,4.72),s=t-4.72;if(t<4){b.x=-.5*seg(t,3.9,4);a.r=.1}else{b.x=-.5;b.y=u<1?arc(u,3.2)+.55*u:.55;a.r=u<1?-(TAU+LIE)*ez(u):-LIE+.15*Math.abs(Math.sin(Math.min(1,s/.3)*PI));sq(a,.3*bo(s,17,6));a.id=.35;if(s>.3)g.bzDizzy(2,2.2,-5.6,.9)}
    // and the last one comes down when he thinks that it is over
    if(t>5.1){const v=seg(t,5.1,5.62),k=t-5.62;g.bzPut('burger',-.3,OY+lerp(11,2.9,v*v)+(k>0?arc(seg(k,0,.3),.7):0),-5.9,1.5,t<5.62?t*5:.15);if(k>0)sq(a,.22*bo(k,18,7))}}},
  ev:[last(0,3.2,-6.2,['#f9e84c','#fa3152','#ffffff']),[.35,g=>g.bzSnd('whoosh',1)],[.62,g=>{g.bzSnd('clang',1.1);g.bzTone(2400,.4,.2,'square',700);g.bzShk(.5);g.bzSparks(2,3,-5,26,9,['#ffffff','#d8ccff']);g.bzThrow(12,{m:'shard',c:['#c8c8d8','#ffffff'],p:[2.1,3.4,-5],v:[1,5,2],vj:[4,3,2],s:[.5,1.2],l:1.5})}],[1.1,g=>g.bzSnd('squeak',.6)],[1.6,g=>{g.bzTone(70,.9,.7,'sawtooth',110);g.bzTone(52,.9,.5,'sine',80)}],[2.45,g=>{g.bzSnd('popup',1);g.bzShk(.6);g.bzSnd('expl',.5)}],...Array.from({length:9},(_,i)=>[2.55+i*.15,g=>{g.bzSnd('bounce',.35);g.bzThrow(3,{m:'crumb',c:['#ffd090','#8a4a24','#7ad84a','#ff4a3a'],p:[.3,2.5,-5.2],v:[0,7,2],vj:[5,3,3],s:[.3,.7],l:1.3})}]),
   [4,g=>{g.bzSnd('squeak',1);g.bzSnd('whoosh',.7)}],[4.72,(g,q,c)=>{g.bzThud(-.5,-6.2,1,'#f9e84c');g.bzThrow(18,{m:'crumb',c:['#ffd090','#8a4a24','#7ad84a','#ff4a3a'],p:[-.5,.8,-5.8],pj:[1.4,.1,.5],v:[0,6,1],vj:[5,3,3],s:[.4,.9],l:1.5})}],[5.62,(g,q,c)=>{g.bzSnd('bounce',1);g.bzSnd('squeak',.7);g.bzShk(.3);big(g,c)}]]},
 // ------------------------------------------------------------------ Fella: the biggest swing of his life. Strike three
 d5:{len:6.6,at:[[0,-7]],warm:['bat','ball','crumb','star','paper'],rest:down({}),
  sh:[[0,2.2,[3.4,1.2,1.6],[2.4,1.5,.6],[0,2.7,-7],[0,2.7,-7],54],[2.2,3.7,[-1.8,.8,-.9],[-1.3,.95,-1.5],[0,3.6,-7],[0,3.5,-7],58],[3.7,6.6,[-3.4,1,.6],[-1.6,2.6,2.2],[0,2.4,-7],[-.3,1,-7],54]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,bk=2.95,f0=4.05;c.dkK=.06;
   if(t<2.2){if(t<.75){a.ps='wind';a.r=.12*bo(t,12,4)-.16*ez(seg(t,.35,.75));a.bd=-.2*ez(seg(t,.35,.75));a.w=.5}else{
     // he turns like a screw: he gets narrow and wide again, and the bat goes round him
     const u=seg(t,.75,1.95),w=TAU*3.5*(1-Math.pow(1-u,1.8)),k=Math.cos(w);a.noh=1;a.id=0;a.sx=Math.max(.16,Math.abs(k));b.yaw=k<0?-1:1;a.sy=1-.1*u;a.r=.1*Math.sin(w)*(1-u);if(u<1||t<2.2){const X=Math.sin(w+.8),Z=Math.cos(w+.8);g.bzMdir('bat',b.x+X*1.4,2.3,b.z+Z*1.4,X,.06,Z,1.4);g.bzMdir('fist',b.x+X*1.3,2.3,b.z+Z*1.3,0,1,0,1.25,0,'#ffffff')}if(u<1&&g.bzRate(dt,80))g.fx.dust(b.x+rnd(-1.5,1.5),OY+.1,b.z+rnd(-1.5,1.5),2,6,'#d09a6c')}
    if(t>.4&&t<1.15){const u=seg(t,.4,1.15);g.bzM('ball',lerp(-2.5,1.4,u),2.5+arc(u,1),lerp(6,-13,u),t*9,.42,.42,.42,t*17)}return}
   a.noh=1;
   // dizzy, and here it comes back
   const s=t-bk;if(t<f0){a.r=.16*Math.sin(t*5)*Math.min(1,(t-2.2)*3+.3);b.x=.35*Math.sin(t*5);g.bzDizzy(b.x,5.6,-6.9,1.9);if(s<0){const u=seg(t,2.35,bk);g.bzM('ball',1*(1-u),lerp(13,5.7,u*u),-6.5,t*5,.42,.42,.42,t*9)}else sq(a,.34*bo(s,18,5))}
   if(s>=0){const u=seg(s,0,.9),v=seg(s,.9,1.5);g.bzM('ball',lerp(0,2.8,u)+v*1.4,lerp(5.7,.42,u*u)+arc(u,2)+arc(v,.8),-6.3+u*1.6,t*4*(1-v),.42,.42,.42,t*9*(1-v*.9))}
   if(t>=f0){const k=t-f0;a.r=-.1*(1-seg(k,0,.2))+topple(k,.62);if(k>.8)g.bzDizzy(-2.3,2,-6.5,1)}
   // the bat lands behind him
   if(t>2.2){const p=drop(t,2.2,4.95,[3,9,-9],[3.2,.35,-5.6],6),v=seg(t,4.95,5.25);g.bzM('bat',p[0]+v*.7,p[1]+arc(v,.8),p[2],.3,1.1,1.1,1.1,0,t<4.95?t*9:PI/2+.3*v)}},
  ev:[last(0,3,-7,['#ff364e','#ffdf8b','#ffffff']),[.45,g=>g.bzTone(600,.7,.14,'sine',1300)],[.75,g=>{g.bzSnd('whoosh',1.2);g.bzShk(.4)}],...[1.05,1.35,1.7].map((t,i)=>[t,g=>g.bzSnd('whoosh',.9-i*.2)]),[2.2,g=>g.bzTone(1700,.72,.14,'sine',420)],[2.95,(g,q,c)=>{c.smo=.1;g.bzSnd('cwthwack',1.1);g.bzTone(190,.3,.6,'triangle',90);g.bzShk(.7);g.bzSparks(0,5.5,-6.3,26,8,['#ffffff','#ffdf8b']);g.bzThrow(7,{m:'star',p:[0,5.6,-6.2],v:[0,4,1],vj:[5,2,2],s:[.7,1],l:1.3})}],[3.85,g=>g.bzSnd('bounce',.5)],[4.05,g=>g.bzTone(500,.6,.18,'sine',140)],
   [4.67,(g,q,c)=>{g.bzThud(0,-7,1.1,'#d09a6c');for(let i=0;i<3;i++)g.fx.dust(rnd(-2,2),OY+.15,-6.6,14,8,'#d09a6c');c.cheer=c.T+5;g.bzNoise(2,800,1600,.22,'bandpass');big(g,c)}],[4.95,g=>g.bzSnd('cwthwack',.5)],[5.25,g=>g.bzFirework(-8,15,-27,'#ffdf8b',9)]]},
 // ------------------------------------------------------------------ the three: the leaf comes down, the fire goes out, and the brick is the last one standing. For a second
 d6:{len:7.4,at:[[-5,-6.6],[0,-7],[5,-6.4]],warm:['ruler','twig','leaf','crumb','star'],rest:down({},{r:-LIE},{}),
  sh:[[0,1.35,[0,1.2,4.2],[0,1.6,3.2],[0,3.2,-7],[0,3.1,-7],62],[1.35,2.95,[-5.6,1,.8],[-4.6,1.3,.3],see(0,3.2,.8),0,58],[2.95,4.45,[1.9,.9,.1],[1.4,1.2,-.5],[0,2.9,-7],[-.1,2.3,-7],54],[4.45,7.4,[6.7,1.2,.7],[1.8,3.5,4.4],[4.4,3.5,-6.4],[0,1.5,-6.8],58]],
  step(g,q,c,t,dt){const[w,j,m]=c.B;c.dkK=.16;c.B.forEach((b,i)=>{const a=b.ac;b.y=.7+.1*Math.sin(t*9+i*2);a.r=.16*bo(t-i*.07,12,2);a.ps='stun';if(t<1.35&&g.bzRate(dt,9))g.bzSparks(b.x+rnd(-1,1),rnd(2,4),b.z+.4,5,5,[['#9dffb0'],['#ff9a3c'],['#7dd3ff']][i],{l:.5})});
   // a leaf
   {const a=w.ac,s=t-1.45;if(s>=0){const up=out(seg(s,0,.5)),dn=seg(s,.5,1.35);a.noh=1;w.y=dn<1?.7+2.6*up-3.3*dn*dn:0;w.x=-5+(dn<1?Math.sin(dn*8)*1.5*(1-dn):0);a.r=dn<1?lerp(0,LIE,ez(dn))+.5*Math.sin(dn*9)*(1-dn):LIE+.04*bo(s-1.35,14,5);a.id=.35;if(dn<1&&g.bzRate(dt,22))g.bzThrow(1,{m:'leaf',c:['#9dffb0','#5adf8a'],p:[w.x,w.y+3,-6.4],v:[0,0,0],vj:[2,1,1],s:[.8,1.2],l:1.8,gr:3,fl:1.4});if(dn===1&&t<4.5)g.bzDizzy(-6.6,1.6,-6.2,.7)}}
   // a fire
   {const a=j.ac,s=t-3.05;if(s>=0){a.noh=s>.9;const C=[.25,.55];a.ps='open';for(const k of C)if(s>k)sq(a,.14*bo(s-k,24,8));j.y=.7*(1-ez(seg(s,.1,.6)));a.tr=1-.3*seg(s,0,.7);a.tg=a.tb=1-.42*seg(s,0,.7);if(s<.85&&g.bzRate(dt,30))g.fx.puff(rnd(-.8,.8),OY+j.y+rnd(3,5),-6.8,rnd(-1,1),3,0,'#5a545c',1.3,.8,1.8,.55,0,.6);if(s>.85){a.r=topple(s-.85,.5,-1);a.id=.35}}else g.bzM('flame',0,j.y+4.6,-7.2,t*3,.8,1+.2*Math.sin(t*12),.8)}
   // a brick. He looks one way, then the other, and nobody is there
   {const a=m.ac,s=t-4.6;if(t>2.8){a.r=.03*Math.sin(t*3);a.ps='idle'}if(s>=0){const L=seg(s,0,.12)-2*seg(s,.5,.62)+seg(s,1,1.1);a.r=.09*L;a.bd=.07*L;m.yaw=L<0?-1:1;m.y=.7*(1-inn(seg(s,1.02,1.25)));const k=s-1.35;a.noh=k>0;if(k>0){a.r=topple(k,.42);a.id=.35;sq(a,.14*bo(k-.42,16,6));if(k>.5)g.bzDizzy(3.1,1.9,-6,.85)}if(k>1.05&&k<1.3)g.bzGl(3.25,1.55,-5.9,.9,'#ff1c3a',.9*Math.sin(seg(k,1.05,1.3)*PI))}}
   for(const[n,x,t0]of[['ruler',7.6,5.95],['twig',2.6,3.95]])if(t>t0){const p=drop(t,t0,t0+.6,[x-1.2,3,-5.8],[x,.25,-5.2],1.8);g.bzM(n,p[0],p[1],p[2],.2,1,1,1,0,t<t0+.6?t*9:PI/2)}},
  ev:[last(0,3,-6.8,['#9dffb0','#ff9a3c','#7dd3ff','#ffffff']),[1.45,g=>g.bzTone(440,1.3,.18,'sine',196)],[2.8,g=>{g.fx.dust(-5,OY+.1,-6.4,9,4);g.bzSnd('bounce',.4);g.bzThrow(10,{m:'leaf',c:['#9dffb0','#5adf8a'],p:[-5,.3,-6.2],pj:[1.5,.1,.4],v:[0,3,0],vj:[3,1,2],s:[.8,1.2],l:1.6,gr:5,fl:1.6})}],...[3.3,3.6].map(t=>[t,g=>{g.bzNoise(.2,900,300,.7,'bandpass');g.bzSteamAt(0,4,-6.5,7,{c:'#4a444c',v:2,up:3})}]),[3.06,g=>g.bzNoise(.9,3000,500,.5,'highpass')],thud(4.4,-.6,-7,.7,'#ff9a3c'),...[4.6,5.1].map(t=>[t,g=>g.bzSnd('squeak',.5)]),[5.72,g=>{g.bzSnd('bounce',.5);g.bzTone(300,.4,.16,'sine',110)}],[6.37,(g,q,c)=>{g.bzThud(5,-6.4,1,'#7dd3ff');big(g,c)}]]},
 // ------------------------------------------------------------------ Darrel: one more bite, and one more, and one more
 d7:{len:8.2,at:[[0,-6.3]],warm:['bcake','paper','crumb','flame','star','@cake','@balloon','@gift'],rest:down({r:-1.42}),
  sh:[[0,2.25,[2.5,1.7,2],[1.8,2,1.2],[0,2.9,-6.3],[0,3.3,-6.3],56],[2.25,4.5,[0,1.5,5.4],[0,2,6.4],[0,4.4,-7],[0,3.9,-7.4],66],[4.5,8.2,[-4.1,1,2],[-2.4,2.7,4],[0,2.6,-7.6],[0,1.9,-6.9],56]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,E=[.45,.95,1.45],n=E.filter(x=>t>x+.25).length,CZ=-8.6;a.noh=t>2.1;
   // the big cake he is going to land in
   const sp=t-4.5;if(t>2.25){const f=sp<0?0:ez(seg(sp,0,.14));g.bzM('bcake',0,0,CZ,0,1+.22*f+.05*bo(sp,15,5)*(sp>0),1-.5*f+.06*bo(sp,15,5)*(sp>0),1+.22*f);g.bzShad(0,CZ,4.7);if(sp<0)for(let i=0;i<8;i++){const w=i*TAU/8;g.bzM('flame',Math.sin(w)*1.45,5.66,CZ+Math.cos(w)*1.45,i,.5,.7+.1*Math.sin(t*12+i),.5);g.bzGl(Math.sin(w)*1.45,6,CZ+Math.cos(w)*1.45,1.1,'#ffb03a',.7)}}
   if(t<2.25){for(const x of E){const u=seg(t,x-.3,x+.25);if(u>0&&u<1)g.bzPut('cake',lerp(-5,0,u),OY+lerp(7,2.3,u)+arc(u,1),lerp(-4,-5.3,u),2*(1-.55*seg(u,.8,1)),u*6);if(t>x+.25){a.sc+=.17*(1+bo(t-x-.25,20,6)*.6);sq(a,.1*bo(t-x-.25,17,5))}}a.r=.08*bo(t,12,3);sq(a,n*.035+.02*Math.sin(t*50)*seg(t,1.8,2.25));b.y=.5*ez(seg(t,1.75,2.25));a.ps='cheer';return}
   // he lets go of all of it
   if(sp<0){const u=seg(t,2.25,4.5),p=DP(u),p2=DP(Math.min(1,u+.02)),e=seg(u,.86,1);b.x=lerp(p[0],0,e);b.y=lerp(p[1],lerp(8.5,2.6,e*e),e);b.z=lerp(p[2],CZ+1.2,e);a.r=lerp(-t*13,-TAU*6-1.42,e);a.sc=lerp(1.51,1,u);a.id=0;const dx=p[0]-p2[0],dy=p[1]-p2[1],l=Math.hypot(dx,dy)||1;for(let i=0;i<2;i++)if(g.bzRate(dt,60))g.fx.puff(b.x,OY+b.y+2.4,b.z,dx/l*9+rnd(-2,2),dy/l*9+rnd(-2,2),rnd(-1,1),PARTY[R()*5|0],.9,.8,1.7,.55,0,1);if(g.bzRate(dt,45))g.bzThrow(1,{m:'paper',c:PARTY,p:[b.x,b.y+2.4,b.z],v:[dx/l*6,2,0],vj:[2,2,2],s:[.9,1.4],l:2.6,gr:7,fl:2.6});return}
   // and slides down from it, very happy
   const sl=ez(seg(t,5.2,5.95)),h=seg(t,5.95,6.2);b.z=lerp(CZ+1.2,-6.3,sl);b.y=lerp(1.9,0,inn(sl))+arc(h,.35);a.r=-1.42-.1*Math.sin(sl*PI);a.id=.35;sq(a,.3*bo(sp,14,4)+.12*bo(t-5.95,16,6));
   // one candle has found a place
   if(t>5.95){const o=seg(t,6.7,6.85),x=-.2,y=4.25+arc(h,.35);g.bzM('crumb',x,y+.25,-5.9,0,.7,3.2,.7,0,0,'#7dfcff');if(o>0){g.bzM('flame',x,y+.72,-5.9,t,.5*o,(.75+.1*Math.sin(t*12))*o,.5*o);g.bzGl(x,y+1.1,-5.8,1.9*o,'#ffb03a',.9)}}
   if(g.bzRate(dt,46))g.bzThrow(1,{m:'paper',c:PARTY,p:[rnd(-13,13),9.6,rnd(-11,0)],v:[0,-1,0],s:[.9,1.4],l:3,gr:5,fl:2.6})},
  ev:[last(0,3,-6.3,['#ffe94a','#2fd1ff','#ffffff','#ff7ab8']),...[.7,1.2,1.7].map((t,i)=>[t,g=>{g.bzSnd('eat',.9);g.bzTone(240+i*90,.25,.35,'sine',420+i*120);g.bzThrow(8,{m:'crumb',c:['#fff1d6','#ff9ac8'],p:[0,2.4,-5],v:[0,3,2],vj:[4,2,2],s:[.4,.8],l:1.1})}]),[1.8,g=>g.bzTone(500,.45,.2,'triangle',1100)],[2.25,g=>{g.bzSnd('popup',1);g.bzNoise(2.2,500,220,.7,'bandpass');g.bzTone(190,2.2,.3,'sawtooth',88);g.bzShk(.5)}],...[2.8,3.4,4].map(t=>[t,g=>g.bzSnd('whoosh',.6)]),
   [4.5,(g,q,c)=>{g.bzFl(.15);g.bzThud(0,-8.6,1.2,'#ff9ac8');g.bzSnd('squeak',.8);g.bzThrow(50,{m:'crumb',c:['#fff1d6','#ff9ac8','#ffffff','#d89a5a'],p:[0,3,-7.6],pj:[2.5,1,1],v:[0,8,3],vj:[9,4,6],s:[.7,2],l:2});g.bzThrow(40,{m:'paper',c:PARTY,p:[0,4,-7.6],pj:[2,1,1],v:[0,10,2],vj:[8,4,6],s:[1,1.5],l:3.2,gr:9,fl:2.6});c.cheer=c.T+6}],[5.2,g=>g.bzTone(520,.7,.16,'sine',230)],
   [5.95,(g,q,c)=>{g.bzSnd('bounce',.9);g.bzShk(.35);g.fx.dust(0,OY+.1,-6,10,4,'#ffd8ec');big(g,c)}],[6.7,g=>g.bzSnd('cwding',.6)],[6.3,g=>g.bzFirework(-7,8.2,-13,'#ff7ab8',6)],[6.95,g=>g.bzFirework(7,8.4,-13,'#7dfcff',6)],[7.5,g=>g.bzFirework(0,8.8,-14,'#ffe94a',6)]]},
 // ------------------------------------------------------------------ Hateful Doom: the black comes off him in flakes, the sun goes out, and there is Mason, who is asleep
 d8:{len:9.6,at:[[0,-8]],warm:['spear','flake','star','@mason','@doom0','@doom1'],rest(B,c){down({img:'mason'})(B);c.sunK=1},
  sh:[[0,2,[-2.5,1.3,-2.5],[-1.6,1.7,-3.1],[0,3.2,-8],[0,3.4,-8],50],[2,4.35,[0,1.3,5.4],[0,1.9,3.2],[0,5.2,-12],[0,6.4,-14],62],[4.35,7.15,[3,1,-2.7],[2.3,1.1,-2],see(0,2.3,.8),0,52],[7.15,9.6,[1.6,3,0],[.5,6.6,.9],[0,1.2,-8],[-.2,.9,-8],50]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,Z=-8,CR=[.55,.95,1.35,1.7],n=CR.filter(x=>t>x).length,B=4.35,Y=3.4;c.sunK=ez(seg(t,2.2,B));c.dkK=t<B?.22+.3*seg(t,2,B):.52*(1-.72*ez(seg(t,B,7)));
   if(t<B){const u=ez(seg(t,2,3.9)),l=Math.max(0,...CR.map(x=>t>x?Math.exp(-(t-x)*6):0));b.y=.5+u*(Y-.5);a.lit=1;a.ps=t<2?'stun':'cheer';a.noh=t>1.35;a.r=.12*bo(t,12,2.2)+.05*Math.sin(t*31)*l+.03*Math.sin(t*2);sq(a,-.1*l-.05*u);a.bd=.12*bo(t,9,2)-.1*u;
    // light comes out of the cracks: one more with every beat, and then it is all light
    for(let i=0;i<n*2+(u>0?4:0);i++){const w=i*2.4+.5,k=.6+.5*l+u*1.1+.12*Math.sin(t*3+i);g.bzRay(0,3+b.y,Z+.25,Math.sin(w)*5*k,Math.cos(w)*5*k,1,.5+.5*u,i%2?'#6a2a30':'#6a5a50');}g.bzGl(0,3+b.y,Z-3.6,6+3*u,'#ff1c3a',.5);g.bzGl(0,3+b.y,Z+.5,1+5*seg(t,3.5,B),'#fff0e0',.25+.6*seg(t,3.3,B));
    if(n&&g.bzRate(dt,10*n+60*u))g.bzThrow(1,{m:'flake',c:['#15060c','#2a0a14','#3a0c18'],p:[rnd(-1.9,1.9),b.y+rnd(.3,5),Z+rnd(0,.7)],v:[0,3,0],vj:[2,1.5,1],s:[.6,1.5],l:2.1,gr:-4,w:5});if(u>0)g.bzGather(0,3+b.y,Z,11,['#ff1c3a','#2a5bff'],dt,60,1.6)}
   else{
    // down like a feather
    const s=t-B,f=seg(s,.25,2.05);a.img='mason';a.noh=1;a.gl=.25*(1-f);a.lit=.75;b.y=f<1?Y*(1-ez(f)):0;b.x=.7*Math.sin(f*PI*2)*(1-f);a.r=f<1?LIE*ez(f)+.14*Math.sin(f*PI*3)*(1-f):LIE-.05*bo(s-2.05,11,4);a.id=.35;if(f===1)a.sx*=1+.035*Math.sin(t*2.2);
    g.bzSpot(0,Z+.2,4.6,'#ffe0b0',.12*ez(seg(t,B+.3,6.8)),3,Z-4,20);if(g.bzRate(dt,26)){const w=R()*TAU,l=rnd(0,9);g.fx.emit(Math.sin(w)*l,OY+.2,Z+Math.cos(w)*l,0,rnd(1,2.4),0,R()<.7?'#ffe0b0':'#ffffff',2,-.3,.3)}
    if(t>8.1)for(let i=0;i<3;i++){const e=((t-8.1)*.55+i*.33)%1;if(t-8.1>i*.6)g.bzM('note',-2.1-e*.8+.3*Math.sin(e*7),1.5+e*2.6,Z+.6,0,(.5+e*.5)*Math.min(1,(1-e)*4),undefined,undefined,0,.2,'#cfe2ff')}}
   // the spear stands in the floor for a moment and then it is dust
   if(t>1.35){const p=drop(t,1.35,2,[2.4,4,-7.4],[3.6,2.6,-7.2],2.5),k=1-seg(t,5,5.9);if(k>0)g.bzM('spear',p[0],p[1],p[2],0,1.1*k,1.1,1.1*k,0,PI+.12+(1-p[3])*8+.1*bo(t-2,40,7));if(t>5&&t<5.9&&g.bzRate(dt,50))g.bzThrow(1,{m:'flake',c:['#3a1420','#ff1c3a'],p:[3.6,rnd(.3,5),-7.2],v:[0,1.5,0],vj:[1,1,1],s:[.4,.9],l:1.4,gr:-2,w:4})}
   g.bzDuck(.8*(1-seg(t,0,1.9)))},
  ev:[last(0,3.4,-8,['#ff1c3a','#2a5bff','#ffffff']),[0,g=>g.bzTone(43,4.3,.6,'sawtooth',32)],...[.55,.95,1.35,1.7].map((t,i)=>[t,g=>{g.bzSnd('popup',.5);g.bzTone(1500+i*260,.25,.2,'square',700);g.bzTone(70,.25,.9,'sine',36);g.bzShk(.35+i*.08);g.bzSparks(rnd(-1,1),2.4+i*.6,-7.3,14,8,['#ffffff','#ffd8b0'])}]),[2,g=>{g.bzSnd('cwthwack',.5);g.bzSnd('swell',1);g.bzHush();g.bzTone(110,2.3,.2,'sine',440);g.bzTone(165,2.3,.14,'sine',660)}],
   [4.35,g=>{g.bzFl(.2);g.bzShk(1);g.bzSnd('expl',1);g.bzTone(880,2.6,.16,'sine',860);g.bzTone(1320,2.4,.1,'sine',1290);g.fx.ring(V(0,OY+.5,-8),24,'#ffe0b0',1.1);g.fx.ring(V(0,OY+4,-8),12,'#ffffff',.6);g.bzThrow(90,{m:'flake',c:['#15060c','#2a0a14','#3a0c18','#ff1c3a'],p:[0,6.2,-8],pj:[1.3,2,.5],v:[0,3,1],vj:[13,7,9],s:[.7,1.9],l:2.8,gr:5,fl:2.4});g.bzSparks(0,6.2,-8,70,16,['#ffffff','#ffe0b0','#ff1c3a'])}],
   [5,g=>g.bzNoise(1,1800,500,.2,'highpass')],[6.4,g=>{g.bzShk(.25);g.bzSnd('bounce',.4);g.fx.dust(0,OY+.1,-8,16,4,'#b8a0a0');g.fx.ring(V(0,OY+.3,-8),8,'#ffe0b0',.8)}],[7.15,(g,q,c)=>big(g,c)],[8.1,g=>g.bzTone(587,.5,.1,'sine',580)],[8.6,g=>g.bzTone(698,.6,.1,'sine',690)]]},
 // ------------------------------------------------------------------ the Encore, before: a dark stage, two who are finished, and a crowd that is not. Ends with four clicks that count into the song, so the first wave comes on its beat as always
 eo:{len:6.4,at:[[-2.5,-6.5],[2.5,-6.5]],warm:['chop','egun','note','paper','star'],rest(B,c){const a=c.arena;B.forEach((b,i)=>{b.x=(i?1:-1)*(a.hx-3.5);b.z=-a.hz+3;b.y=2.2;b.yaw=i?-.5:.5;b.dn=null})},
  sh:[[0,2.35,[0,8.6,4.2],[0,4.6,2.8],[0,1.5,-6.5],[0,2.7,-6.5],50],[2.35,3.55,[0,1,.6],[0,1.15,-.1],[0,3,-6.5],[0,3.1,-6.5],58],[3.55,6.4,[0,3.6,12],[0,3.9,11.2],[0,5.4,-12],[0,4.9,-12],61]],
  step(g,q,c,t,dt){const a0=c.arena,X=a0.hx-3.5,Z=-a0.hz+3,[b,u]=c.B,T0=6.4+BEAT0,up=3.75,ld=T0-BEAT*4,on=t>=ld;c.dkK=t<ld?.84:Math.max(0,.84-(t-ld)*.55);g.bzDuck(0);
   const n=Math.floor((T0-t)/BEAT),f=1-((T0-t)/BEAT-n),clk=t>ld-.02?Math.pow(1-f,3):0;
   [b,u].forEach((o,i)=>{const s=i?1:-1,a=o.ac,w0=i?1.95:1.7,ri=seg(t,w0,w0+.34);o.yaw=-s*.5;a.lit=.85;
    if(t<up){a.noh=t<2.75;a.r=s*-LIE*(1-ez(ri));if(ri===0){const k=Math.max(0,1-Math.abs(t-.95-i*.35)*7);a.r+=s*.12*k;a.id=.35}else{o.y=arc(ri,1.5);sq(a,.26*bo(t-w0-.34,16,5))}if(t>2.4){const lk=ez(seg(t,2.45,2.65));a.r=-s*.07*lk*(t<3.2?1:0);a.bd=0;if(t>2.75){a.ps=t<3.1?'raise':'wind';a.w=-TAU*ez(seg(t,2.75,3.15))}if(t>3.3){a.ps='wind';sq(a,.2*ez(seg(t,3.3,3.6)))}}return}
    // each of them onto his own tower
    const j=seg(t,up,ld);o.x=lerp(s*2.5,s*X,j);o.z=lerp(-6.5,Z,j);o.y=j<1?2.2*j+arc(j,6):2.2+.6*clk;a.r=j<1?-s*TAU*ez(j):s*.05*Math.sin(t*4);if(j<1)sq(a,-.14);sq(a,.3*bo(t-ld,15,5));a.ps=j<1?'cheer':n%2?'cheer':'wind';a.w=on?-.7*clk:0});
   if(t<up)g.bzSpot(0,-6.3,lerp(5.6,6.4,seg(t,0,2)),'#ffe6b8',.09,0,-4,12.5);else for(const o of[b,u])g.bzSpot(o.x,o.z,3.1,o===b?'#ffd890':'#ff8a90',.1+.14*clk,o.x*.45,-2,14);
   if(on)for(const s of[-1,1])for(const x of[6,11])if(clk>.12)g.bzPyro(s*x,-13,s<0?['#ffe25a','#ff9a2a','#ffffff']:['#ffe25a','#ff4a6a','#ffffff'],dt,6+8*clk)},
  ev:[[0,(g,q,c)=>{g.bzHush();c.cheer=c.T+12;g.bzNoise(6,500,1300,.16,'bandpass')}],
   // the crowd: two stamps and a clap
   ...[0,1,2].flatMap(k=>[.3,.3+BEAT/2,.3+BEAT].map((d,i)=>[d+k*BEAT*2-(k===2?0:0),g=>{if(i<2){g.bzTone(88,.16,.8,'sine',44);g.bzNoise(.09,420,120,.6,'lowpass');g.bzShk(.13)}else{g.bzNoise(.1,2600,1100,.6,'bandpass');g.bzNoise(.13,1900,900,.35,'bandpass',.025)}}]).filter(e=>e[0]<2.3)),
   [1.7,g=>{g.bzSnd('popup',.7)}],[1.95,g=>{g.bzSnd('popup',.7)}],[2.04,g=>{g.bzSnd('bounce',.6);g.fx.dust(-2.5,OY+.1,-6.5,8,4)}],[2.29,g=>{g.bzSnd('bounce',.6);g.fx.dust(2.5,OY+.1,-6.5,8,4)}],[2.75,g=>g.bzSnd('whoosh',.8)],[3.15,g=>{g.bzSnd('clang',.8);for(const s of[-1,1])g.bzSparks(s*3.8,3,-6,12,7,['#ffe08a','#ffffff'])}],[3.75,g=>{g.bzSnd('whoosh',1);g.fx.dust(0,OY+.1,-6.5,18,7)}],
   ...[4,3,2,1].map(k=>[6.4+BEAT0-BEAT*k,(g,q,c)=>{const a=c.arena;g.bzTone(k===4?1900:1500,.06,.5,'square',1200);g.bzNoise(.06,7000,3500,.6,'highpass');g.bzTone(90,.16,.9,'sine',40);if(k===4){g.bzShk(.7);g.bzSnd('slam',.9);for(const s of[-1,1]){g.fx.ring(V(s*(a.hx-3.5),OY+2.4,-a.hz+3),9,s<0?'#ffcf5a':'#ff5a5a',.6);g.bzSparks(s*(a.hx-3.5),2.4,-a.hz+3,24,9,['#ffe08a','#ffffff'])}}for(const s of[-1,1])g.bzThrow(2,{m:'note',c:[s<0?'#ffcf5a':'#ff6a7a'],p:[s*(a.hx-4.5),7,-a.hz+3],v:[-s*2,4,1],vj:[2,1,1],s:[1.1,1.7],l:1.3,gr:3,w:2})}])]},
 // ------------------------------------------------------------------ the Encore, after: the last chord, a bow, one that goes too far, and two who fall over and are happy
 ee:{len:7.2,at:[[-2.9,-3],[2.9,-3]],warm:['chop','egun','note','paper','star','@dump','@burger'],rest(B){down({},{r:-LIE})(B);if(B[1]){B[1].yaw=-.5;B[1].fc=-1}},
  sh:[[0,2.3,[0,1,3.6],[0,1.7,6],[0,4.6,-5],[0,3.3,-4],62],[2.3,4.6,[-2,1,4.4],[-1.3,1.2,3.8],[.3,2.9,-3],[.3,2.7,-3],58],[4.6,7.2,[0,1.6,5.4],[0,6.4,6.8],[0,2.6,-3],[0,1.5,-3],58]],
  step(g,q,c,t,dt){const[b,u]=c.B,B1=2.5,B2=3.45,F=4.75;c.dkK=.1+.18*seg(t,4.6,6.4);
   for(const s of[-1,1]){g.bzSpot(s*2.9,-2.8,2.9,s<0?'#ffd890':'#ff8a90',.09*(1-seg(t,F,6))+.05,s*12,6,13);if(t<1.5)for(const x of[8.5,13])g.bzPyro(s*x,-11,['#ffe25a',s<0?'#ff9a2a':'#ff4a6a','#ffffff'],dt,15)}
   [b,u].forEach((o,i)=>{const s=i?1:-1,a=o.ac;o.yaw=-s*.5;
    // the last chord: they come down on it and hold it
    if(t<B1){const l=seg(t,0,.3);o.y=(1-l*l)*2.6;a.ps='cheer';a.r=s*.1;sq(a,.34*bo(t-.3,13,4));if(t>.9){a.ps=i?'raise':'cheer';a.w=-.3*Math.sin(t*9)*(1-seg(t,1.6,2.4));sq(a,.025*Math.sin(t*13))}return}
    const bw=ez(seg(t,B1,B1+.35))*(1-ez(seg(t,B2-.1,B2+.25)));a.ps='bow';a.bd=.42*bw*-s;a.sy*=1-.2*bw;a.r=-s*.1*bw;
    // one of them bows too far
    if(i&&t>B2-.15&&t<F){const k=seg(t,B2-.15,3.75),r=ez(seg(t,4.05,4.35));a.noh=1;a.bd=0;a.r=-s*-1*0+(LIE*inn(k)*(1-r));o.x=2.9-.9*inn(k)*(1-r);sq(a,.2*bo(t-3.75,18,7));a.sy=Math.max(a.sy,.9);o.y=arc(r,.9);return}
    if(!i&&t>3.7&&t<F){a.ps=t<4.2?'idle':'point';a.r=-.1*ez(seg(t,3.7,3.9))*(1-seg(t,4.3,4.5));sq(a,.06*Math.abs(Math.sin((t-3.9)*13))*seg(t,3.9,4)*(1-seg(t,4.3,4.5)))}
    if(t>=F){const k=t-F-i*.16;a.noh=k>0;a.bd=0;a.r=-s*topple(k,.5);a.id=.35;o.x=s*lerp(2.9,2.6,ez(k*2));if(k>.7)sq(a,.04*Math.abs(Math.sin(t*7+i)))}});
   if(t<5.5&&g.bzRate(dt,48))g.bzThrow(1,{m:'paper',c:PARTY,p:[rnd(-14,14),12,rnd(-9,2)],v:[0,-1,0],s:[.9,1.5],l:3.6,gr:5,fl:2.6});
   g.bzDuck(1-.55*seg(t,1.6,2.4))},
  ev:[[0,(g,q,c)=>{c.cheer=c.T+10;g.bzFl(.18)}],[.3,g=>{g.bzShk(1);g.bzSnd('expl',1);g.bzSnd('win',.8);for(const s of[-1,1]){g.fx.ring(V(s*2.9,OY+.3,-3),11,s<0?'#ffcf5a':'#ff5a5a',.7);g.fx.dust(s*2.9,OY+.1,-3,16,7)}g.bzThrow(70,{m:'paper',c:PARTY,p:[0,5,-7],pj:[12,2,1],v:[0,8,4],vj:[6,4,4],s:[1,1.6],l:3.6,gr:8,fl:2.6})}],[.45,g=>g.bzBig('Encore over','You made it',2.3,'#8dff9a')],[.8,g=>g.bzFirework(-9,14,-17,'#ffcf5a',8)],[1.25,g=>g.bzFirework(9,15,-17,'#ff5a7a',8)],[1.8,g=>g.bzFirework(0,16.5,-18,'#8dff9a',9)],
   [2.5,g=>{g.bzNoise(4,700,1700,.26,'bandpass')}],...[2.8,3.1,3.4].map((t,i)=>[t,g=>{g.bzSnd('popup',.3);g.bzThrow(4,{g:i%2?'burger':'dump',p:[(i-1)*9,5,1],v:[(1-i)*5,5,-4],vj:[3,1,2],s:[.9,1.3],l:2.6,b:.4})}]),[3.75,g=>{g.bzThud(2,-3,.7,'#ff5a5a');g.bzThrow(5,{m:'star',p:[1,1.5,-2.5],v:[0,4,1],vj:[3,2,1],s:[.6,.9],l:1})}],[3.95,g=>g.bzSnd('squeak',.5)],[4.35,g=>g.bzSnd('bounce',.5)],[4.75,g=>g.bzTone(420,.5,.18,'sine',150)],thud(5.25,-3.4,-3,.8,'#ffcf5a'),thud(5.41,3.4,-3,.8,'#ff5a5a'),[5.9,g=>g.bzFirework(-5,14,-17,'#7dfcff',8)],[6.4,g=>g.bzFirework(6,15,-17,'#ffe94a',8)]]},
};
// where the hand of Zach is when he looks at what is left of his knife
function at4(b,a){return[b.x+2.15-a.bd*1.2,3.1+a.bd*2.2,b.z+1]}
void ENC;
