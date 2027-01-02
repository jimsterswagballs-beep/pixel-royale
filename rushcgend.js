// "Boss Rush": the scenes of Coolguy17's third fight (rushcg3.js). How he takes Fella away from you, the burning kitchen, the last stand, what happens when the song is over, how he leaves, and what is still waiting.
// Made with the tools of rushstage.js, like rushcgcut.js.
import {lerp} from './data.js';
import {OY,PI,TAU,R,V,ez,out,inn,seg,rnd,bo,sq} from './rushstage.js';
import {PA,HO} from './rushcg3.js';
const FC=['#ffe25a','#ff8a2a','#ff4a1a'],see=(y=2.7)=>(g,c)=>{const b=c.B[0];return[b.x,y+b.y*.8,b.z]};
// he himself in a scene where he is not the boss yet: the picture, two hands and the pan. s: which way he looks, r: turned, k: squashed, h: where the hand with the pan is, w: how the pan is turned
const guy=(g,x,y,z,s,r=0,k=0,h=[1.9,2.2],w=-.5)=>{const H=5.4*(1-k);g.bzCard3('cg17c',x,y,z,H,s*(1+k*.8),r);g.bzShad(x,z,1.9*Math.max(.3,1-y*.06));g.bzGl(x,y+2.6,z-.9,5,PA,.3);const px=x+h[0]*s,py=y+h[1];g.bzM('bpan',px,py,z+.5,s<0?PI:0,1.1,undefined,undefined,0,w);g.bzM('fist',px,py,z+.6,0,1.15,undefined,undefined,0,0,'#e8e4ea');g.bzM('fist',x-1.7*s,y+1.9,z+.5,0,1.15,undefined,undefined,0,0,'#e8e4ea')};
// a wall of flames between x0 and x1. h: how high
const wall=(g,z,x0,x1,h,n)=>{if(h<=.02)return;for(let i=0;i<n;i++){const x=lerp(x0,x1,(i+.5)/n);g.bzFlames(x,z+(i%2?.7:-.5),1.1,h*(.8+.4*Math.abs(Math.sin(i*2.3+g.t*5))),2)}};
const boomAt=(x,y,z,r)=>g=>{g.fx.explosion(V(x,OY+y,z),r,'#ff8a2a');g.fx.ring(V(x,OY+.4,z),r*2,'#ffd070',.5);g.bzSnd('expl',.8);g.bzShk(.5);g.bzThrow(7,{m:['crumb','flake'],c:['#b85a3a','#ead2b0','#3a2a2c'],p:[x,y,z],pj:[1,1,1],v:[0,11,0],vj:[9,5,9],s:[.6,1.6],l:2})};
const BN=[[14.8,-14.8],[-14.8,-14.8],[14.8,14.8],[-14.8,14.8]],LB=[1.15,1.9,2.65,3.4];
export const CGEND={
 // ------------------------------------------------------------------ Fella is nearly beaten. A shadow over him, and somebody else gets the last hit
 steal:{len:6.5,at:[[0,-6]],warm:['bpan','flame','crumb','flake','star','@cg17c','@fella'],
  sh:[[0,1.5,[3.6,1.3,2.6],[2.6,1.1,1.6],[0,2.4,-6],[0,3.2,-6],54],[1.5,2.7,[-5.2,1.4,3.4],[-4.4,1.9,2.6],[0,2.6,-6],[2,4.2,-7],60],[2.7,4.5,[1.7,1.6,2.4],[1.2,2,.9],[0,2.9,-6],0,52],[4.5,6.5,[0,1.5,6],[0,3.4,11],[0,2.6,-6],[0,2.2,-6],62]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac;c.dkK=.35*ez(seg(t,.5,1.4))*(1-ez(seg(t,2.2,2.8)));a.noh=1;
   if(t<1.5){a.ps='open';a.bd=.2+.03*Math.sin(t*6);a.r=.03*Math.sin(t*5);sq(a,.08+.03*Math.sin(t*5));if(t>.8){a.bd=-.05;sq(a,-.06);g.bzM('drop',1.4,4.6+.2*Math.sin(t*9),-5.4,0,1.1)}g.bzShad(0,-5.9,1.5+3.2*ez(seg(t,.4,1.5)),.06);if(t>1.28){const u=seg(t,1.28,1.5);guy(g,.2,lerp(17,4.6,u),-6,1,-.3,-.1,[.4,-.6],-2.7)}return}
   // flat under the pan, and then far away
   const s=t-1.5;if(t<1.95){sq(a,.72*(1-.2*bo(s,30,8)));a.r=.05*Math.sin(s*60)}else{const u=seg(t,1.95,2.75);b.x=lerp(0,19,u);b.y=9*Math.sin(u*PI*.62);b.z=lerp(-6,-17,u);a.sp=u*9;a.r=u*9;a.sc=1-.35*u;if(u>=1)b.hide=1}
   const k=.28*Math.max(0,bo(s,15,5)),y=t<1.95?1.5*(1-seg(t,1.8,1.95)):0;
   if(t<2.7)guy(g,0,y,-5.7,1,t<1.95?-.12:0,k,t<1.9?[1.5,.4]:[1.9,2.2],t<1.9?-1.7:-.5);
   else if(t<4.5){const e=t-2.7,f=Math.abs(Math.sin(Math.min(1,e/1.1)*PI));guy(g,0,0,-6,e<.3?-1:1,.04*Math.sin(e*3),.05*Math.sin(e*9)*.5,[1.9,2.3+.35*f],-1.45+.2*f);g.bzPut('pancake',2.9,OY+2.9+3.2*f,-5.4,1.5,e<1.1?e*9:0)}
   else{const e=t-4.5,st=e>.42?1:0,r=st?out(seg(e,.42,1.9))*17:0;guy(g,0,st?0:1.6*Math.sin(PI*seg(e,0,.42)),-6,1,0,st?.2*Math.max(0,bo(e-.42,15,5)):-.06,[1.8,4.4],-.1);if(st){const n=g.bzLo()?10:26;for(let i=0;i<n;i++){const w=i*TAU/n;for(const l of[r,r*.7]){const x=Math.sin(w)*l,z=-6+Math.cos(w)*l;if(l>1)g.bzFlames(x,z,1.2,1.2+1.4*seg(e,.42,1.9),1)}}g.bzGl(0,2,-5,9+10*seg(e,.42,1.9),HO,.5);if(g.bzRate(dt,90)){const w=R()*TAU,l=R()*r;g.fx.emit(Math.sin(w)*l,OY+.3,-6+Math.cos(w)*l,0,rnd(5,13),0,FC[R()*3|0],.9,0,rnd(.3,.8),-.3)}}}},
  ev:[[.35,g=>{g.bzTone(420,1.05,.3,'sine',1300)}],[1.5,(g,q,c)=>{c.smo=.16;g.bzFl(.16);g.bzShk(1);g.bzSnd('clang',1.3);g.bzSnd('cwthwack',1.1);g.bzThud(0,-6,.8,'#ffe8c0');g.bzSparks(0,1.6,-5.2,40,14,['#ffe14a','#ffffff',PA]);g.fx.ring(V(0,OY+1.4,-5.6),9,'#ffffff',.45)}],[1.96,g=>{g.bzSnd('whoosh',1.3);g.bzTone(300,.8,.3,'sine',1500)}],[2.75,g=>{g.fx.burst(19,OY+8,-17,18,7,'#ffffff',.5,0);g.bzSnd('cwding',1);g.bzBig('STOLEN','That was supposed to be yours',1.7,PA)}],[3.8,g=>g.bzSnd('click',1)],[4.92,g=>{g.bzFl(.12);g.bzShk(.9);g.bzSnd('titan',.9);g.bzSnd('expl',.9);g.bzNoise(1.6,300,2600,.5,'lowpass');g.fx.ring(V(0,OY+.4,-6),22,HO,.9)}],[5.9,g=>g.bzSnd('swell',1.2)]]},
 // ------------------------------------------------------------------ the field is gone. A kitchen in the desert, and everything in it burns. On Hard he takes his third card
 11:{len:8.2,at:[[0,-6]],warm:['bpan','flame','crumb','flake','paper','stove','@pancake','@tomato','@cheese','@egg','@butter','@mushr','@pepper','@brick','@burger'],
  sh:[[0,2.9,[13,9,17],[7.5,4.6,12],[0,3,-14],[0,3.6,-16],60],[2.9,4,[2.7,.9,1.2],[2.2,1.2,.6],[0,2.5,-6],0,56],[4,6.4,[0,2.3,6.4],[0,2.5,5.7],[0,4,-6],[0,3.8,-6],54],[6.4,8.2,[-3,.9,.1],[-2.2,1.2,-.6],see(3),0,56]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,A=c.arena,h=c.hc&&c.hc.neu;a.lit=.5;A.hot=1-ez(seg(t,1,3));
   if(t<2.9){b.hide=1;const k=1-ez(seg(t,.2,1.5));if(k>.02){wall(g,6,-9,15,5.5*k,g.bzLo()?10:22);g.bzGl(6,3,8,16,HO,.5*k)}const s=seg(t,2.3,2.9);if(s>0&&g.bzRate(dt,50))g.bzSteamAt(0,.5,-6,1,{r:1.6,v:3,up:3,c:'#ffd8a8',a:.5});return}
   if(t<4){const s=t-2.9,u=seg(s,0,.3);b.y=(1-u*u)*7;a.ps=u<1?'air':'land';if(u>=1)sq(a,.3*bo(s-.3,15,5.5));if(s>.75)a.ps='idle';return}
   const s=t-4;
   if(t<6.4){g.bzHisPick(h?s*1.12:-1,1.3);const p=s-1.16;if(h){a.ps=p<0?'idle':p<.6?'point':'cheer';a.gl=.5+.6*ez(seg(p,.5,1));if(p>.45&&p<1)g.bzGather(0,3,-5.6,5,['#ffd34a',PA,HO],dt,60,2.6);sq(a,-.07*Math.max(0,bo(p,14,5)))}
    else{const u=(s%1.2)/1.2,f=Math.sin(u*PI);a.ps='point';a.bd=-.06*f;g.bzPut('pancake',b.fc*3,OY+3.6+3*f,-5.3,1.7,u*TAU);sq(a,.06*bo(s%1.2,16,6))}return}
   const e=t-6.4;a.ps=e<.5?'raise':'cheer';a.gl=1;sq(a,-.12*bo(e,12,4));for(const k of[-1,1])g.bzFlames(k*4.6,-7.6,1.2,2.2+1.6*Math.max(0,bo(e,6,2)),4);if(g.bzRate(dt,50))g.fx.emit(rnd(-4,4),OY+.3,-6.6,rnd(-1,1),rnd(4,9),0,FC[R()*3|0],.8,-1,rnd(.3,.6),-.4)},
  end(g,q,c){c.arena.hot=0;const p=document.getElementById('rzHp');if(p)p.remove()},
  ev:[[.05,g=>{g.bzNoise(3,500,140,.55,'lowpass');g.bzTone(64,2.8,.3,'sine',50)}],[1.2,g=>g.bzSnd('swell',.8)],[3.2,g=>{g.bzThud(0,-6,.7,'#ffd0a0');g.bzSteamAt(0,.2,-6,14,{r:1,v:8,up:1.5,c:'#ffd8a8',a:.5});g.bzSnd('clang',.8)}],...[0,1,2,3,4,5].map(i=>[4.1+i*.194,(g,q,c)=>{if(c.hc&&c.hc.neu)g.bzSnd('click',.9);else if(i%3===0)g.bzSnd('whoosh',.6)}]),[5.17,(g,q,c)=>{if(c.hc&&c.hc.neu){g.bzSnd('cwding',1);g.bzTone(660,.5,.35,'triangle',990)}else g.bzSnd('cwthwack',.5)}],
   [6.45,g=>{g.bzCard();g.bzSnd('titan',.8);g.bzSnd('whoosh',1);g.fx.ring(V(0,OY+.3,-6),13,HO,.7);g.fx.ring(V(0,OY+.5,-6),9,'#ffd34a',.6);g.bzShk(.4)}]]},
 // ------------------------------------------------------------------ the last stand begins: he turns every burner all the way up, one after the other, on the beat
 ls:{len:5.4,at:[[0,-6]],warm:['bpan','flame','stove'],
  sh:[[0,1.1,[2.2,2.3,-.4],[1.8,2.6,-1.4],[.2,3.1,-6],0,50],[1.1,4.1,[0,3.2,8.5],[0,6.5,13.5],[0,2.6,-6],[0,3.4,-8],64],[4.1,5.4,[-2.4,.7,-.6],[-1.7,1,-1.7],see(3.1),0,58]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,n=LB.filter(x=>t>x).length;c.dkK=.3*(1-ez(seg(t,3.3,4.1)));a.lit=1;c.arena.hot=n/4;
   if(t<1.1){a.ps='wind';a.bd=.06+.03*Math.sin(t*9);a.gl=.3}else if(t<4.1){const j=LB[Math.max(0,n-1)];a.ps=n%2?'call':'point';if(n)sq(a,.2*bo(t-j,15,5));a.r=.1*(n%2?1:-1)*Math.exp(-Math.max(0,t-j)*4);a.gl=.4+n*.2}else{const e=t-4.1;a.ps='cheer';sq(a,-.16*bo(e,11,4));a.gl=1.3;g.bzGl(0,3,-7.6,8,'#ff3a1a',.3)}
   for(let i=0;i<4;i++){if(t<LB[i])continue;const s=t-LB[i],h=4.6+4*Math.max(0,bo(s,5,2.4));g.bzFlames(BN[i][0],BN[i][1],2.2,h,g.bzLo()?4:8);g.bzGl(BN[i][0],2.5,BN[i][1],10,HO,.6);if(g.bzRate(dt,24))g.fx.emit(BN[i][0]+rnd(-1,1),OY+2,BN[i][1]+rnd(-1,1),rnd(-1,1),rnd(8,16),rnd(-1,1),FC[R()*3|0],.9,0,rnd(.4,.9),-.4)}},
  end(g,q,c){c.arena.hot=0},
  ev:[[0,g=>{g.bzDuck(.25)}],[.2,g=>{g.bzTone(50,4.6,.35,'sine',110);g.bzSnd('click',1)}],...LB.map((x,i)=>[x,g=>{g.bzSnd('whoosh',1.2);g.bzSnd('expl',.6);g.bzTone(150+i*40,.5,.35,'square',90);g.bzShk(.45);g.fx.ring(V(BN[i][0],OY+.5,BN[i][1]),7,HO,.5)}]),[3.45,g=>{g.bzBig('THE LAST STAND','Beat him before the song ends',1.9,'#ff5a2a')}],[4.1,g=>{g.bzFl(.14);g.bzShk(.9);g.bzSnd('titan',1);g.fx.ring(V(0,OY+.4,-6),18,'#ff3a1a',.8);g.fx.ring(V(0,OY+.6,-6),12,'#ffd34a',.6)}]]},
 // ------------------------------------------------------------------ the song is over, and he is still there. Then the whole kitchen goes up
 boom:{len:5.6,at:[[0,-6]],warm:['bpan','flame','stove','crumb','flake'],rest(B){if(B[0])B[0].hide=1},
  sh:[[0,1.7,[2.6,1.6,.4],[1.9,1.9,-.9],see(2.9),0,52],[1.7,5.6,[0,5,16],[0,9,19.5],[0,2,-4],[0,5,-6],66]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,A=c.arena;A.hot=1;a.lit=1;c.dkK=.9*ez(seg(t,4.1,5.3));
   if(t<1.7){a.ps=t<.5?'idle':'cheer';a.r=.14*Math.sin(Math.max(0,t-.5)*12)*(t<1.4?1:0);a.gl=.8}
   else if(t<2.3){const u=seg(t,1.75,2.3);b.y=24*u*u;a.ps='air';a.sy=1.2}else b.hide=1;
   const e=seg(t,1.7,3.1);if(t<4.9)for(let i=0;i<4;i++){const h=2.6+5*e;g.bzFlames(BN[i][0],BN[i][1],1.6+e*2,h*(1-seg(t,4.2,4.9)),g.bzLo()?4:9)}
   if(t>3.1){const s=t-3.1,r=3+16*out(s/1.1),k=1-seg(t,4,5.3),n=g.bzLo()?10:24;for(let i=0;i<n;i++){const w=i*TAU/n+s;g.bzFlames(Math.sin(w)*r*.8,Math.cos(w)*r*.8-3,1.8,5.5*k,1)}g.bzGl(0,4+6*s,-4,26*k,HO,.8);g.bzGl(0,3+5*s,-4,13*k,'#ffe8a0',.8);if(g.bzRate(dt,70)){const w=R()*TAU,l=R()*6;g.fx.puff(Math.sin(w)*l,OY+2+s*7+R()*4,-4+Math.cos(w)*l,Math.sin(w)*3,3+R()*4,Math.cos(w)*3,R()<.4?'#ff8a3a':'#3a2224',rnd(1.2,2),rnd(2,4),1.6,.55,0,.6)}}},
  end(g,q,c){c.arena.hot=0},
  ev:[[0,g=>{g.bzHush();g.bzSnd('click',1.2);g.bzBig('TIME IS UP','The song is over',1.6,'#ff5a4a')}],...[.55,.9,1.25].map(x=>[x,g=>g.bzTone(880,.12,.4,'square',880)]),[1.7,g=>{g.bzSnd('whoosh',1.2);g.bzShk(.4)}],[2.05,boomAt(13,2,-12,5)],[2.4,boomAt(-13,2,-9,5)],[2.75,boomAt(8,2,4,6)],[3.1,g=>{g.bzFl(.18);g.bzShk(1.4);g.bzSnd('titan',1.2);g.bzSnd('expl',1.3);g.bzNoise(2.4,1600,60,.8,'lowpass');g.bzTone(90,2.2,.6,'sine',28);g.fx.explosion(V(0,OY+3,-4),12,'#ffb04a');for(const[r,d]of[[14,.5],[24,.8],[34,1.1]])g.fx.ring(V(0,OY+.5,-4),r,r>20?HO:'#ffe8a0',d);g.bzThrow(40,{m:['crumb','flake'],c:['#b85a3a','#ead2b0','#3a2a2c','#ff8a3a'],p:[0,2,-4],pj:[5,1,5],v:[0,16,2],vj:[13,7,13],s:[.8,2.2],l:2.4});g.bzThrow(10,{g:['pancake','tomato','cheese','egg'],p:[0,2,-4],pj:[3,1,3],v:[0,15,3],vj:[10,6,9],s:[1,1.8],l:2.4})}],[3.5,boomAt(-7,3,6,5)],[3.9,boomAt(11,3,-2,5)]]},
 // ------------------------------------------------------------------ the way out: he lifts his cap, and the fire takes him
 d11:{len:5.2,at:[[0,-6.2]],warm:['bpan','flame','star'],rest(B){if(B[0])B[0].hide=1},
  sh:[[0,2,[3.2,1.2,1],[2.3,1.6,-.2],see(2.7),0,52],[2,5.2,[.5,1.5,6],[0,2.3,9],[0,3.4,-6.2],[0,3,-6.2],60]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,k=ez(seg(t,1.9,2.6))*(1-ez(seg(t,3.5,4.4)));c.dkK=.45*ez(seg(t,3.3,4.6));a.lit=1;c.arena.hot=1-ez(seg(t,3.2,4.6));a.noh=t<.8;
   if(t<.9){a.ps='open';a.bd=.2+.03*Math.sin(t*6);sq(a,.07+.03*Math.sin(t*5))}else{a.ps=t<1.9?'call':'cheer';a.bd=-.08*Math.sin(seg(t,1,1.8)*PI);a.gl=.5+k;sq(a,-.05*Math.sin(t*4))}
   if(k>.01){const n=g.bzLo()?7:15;for(let i=0;i<n;i++){const w=i*2.4+t*3.2,l=.5+(i%4)*.5;g.bzFlames(Math.sin(w)*l,-6.2+Math.cos(w)*l,1,(7.5-l*1.7)*k,1)}g.bzGl(0,3.4,-5.8,10*k,HO,.8);g.bzGl(0,2.6,-5.6,5*k,'#ffe08a',.8);if(g.bzRate(dt,90)){const w=R()*TAU;g.fx.emit(Math.sin(w)*rnd(.4,2),OY+.3,-6.2+Math.cos(w)*rnd(.4,2),rnd(-1,1),rnd(7,17),rnd(-1,1),FC[R()*3|0],1,0,rnd(.4,.9),-.4)}}
   if(t>3){b.hide=1;if(t<4.9&&g.bzRate(dt,40))g.fx.emit(rnd(-2.6,2.6),OY+rnd(1,7),-6.2+rnd(-2,2),rnd(-.5,.5),-rnd(.3,1.2),0,R()<.4?'#ff8a2a':'#4a3a3c',1.5,.2,rnd(.16,.4),-.2)}else if(t>2.3){const l=1+seg(t,2.3,3);a.tr=l;a.tg=l*.8;a.tb=l*.5;a.sx=1-.35*inn(seg(t,2.4,3));a.sy=1+.2*inn(seg(t,2.4,3))}},
  end(g,q,c){c.arena.hot=0},
  ev:[[0,g=>{g.bzHush();g.bzSnd('whoosh',.7)}],[1,g=>g.bzTone(330,1.2,.25,'sine',220)],[1.95,g=>{g.bzFl(.14);g.bzShk(.8);g.bzSnd('titan',.8);g.bzNoise(1.9,260,2400,.5,'lowpass');g.fx.ring(V(0,OY+.3,-6.2),13,HO,.8)}],[3,g=>{g.bzShk(.5);g.bzSnd('expl',.9);g.bzSnd('zapp',.5);g.fx.ring(V(0,OY+3,-6.2),9,'#ffd34a',.5);g.bzSparks(0,3.4,-6.2,46,12,FC)}],[3.5,g=>{g.bzBig('GONE','Coolguy17 left with the fire',1.5,PA);g.bzSnd('win',.7)}]]},
 // ------------------------------------------------------------------ to be continued: the kitchen is cold. His pan is still there. And somebody very big opens his eye behind the dunes
 tbc:{len:6.6,at:[[0,-6]],warm:['bpan','flame','@K:cg17c'],rest(B){if(B[0])B[0].hide=1},
  sh:[[0,2.7,[3,2.2,1.4],[2.1,1.7,.3],[.3,.5,-5],[.5,.6,-5],46],[2.7,6.6,[0,1.7,7.5],[0,1.3,5.6],[0,3.4,-8],[0,7.6,-16],62]],
  step(g,q,c,t,dt){const b=c.B[0];b.hide=1;c.arena.night=1;c.dkK=.55;const s=Math.max(0,t-.25),w=.34*Math.exp(-s*1.5)*Math.sin(s*15);
   g.bzM('bpan',0,.34+.1*Math.abs(w),-5,.7,1.25,undefined,undefined,PI/2-.12+w*.5,w*.4);g.bzShad(.3,-4.3,1.5);if(t<2.7){const k=1-seg(t,1.4,2.5);g.bzFlames(1,-3.6,.5,.7*k,3);g.bzGl(.9,.7,-3.6,2.6*k,HO,.5);if(g.bzRate(dt,7))g.fx.puff(.8,OY+.5,-3.6,.2,1,0,'#6a5658',1.6,.5,1.4,.35,0,.4)}
   const u=ez(seg(t,3.3,4.6));if(u>0){g.bzCard3('K:cg17c',0,-5+5.5*u,-27,21,1+.01*Math.sin(t*2),.015*Math.sin(t*1.4));const o=seg(t,4.45,4.75)*(t>5.25&&t<5.36?.1:1);if(o>0)for(const x of[-2.8,2.5]){g.bzGl(x,9.6,-25,3.4*o,'#ff2a3a',.9);g.bzGl(x,9.6,-24.6,1.3*o,'#ffd0d0',1)}}},
  ev:[[.05,g=>{g.bzNoise(6,160,90,.3,'lowpass')}],[.25,g=>{g.bzSnd('clang',.8)}],[.7,g=>g.bzSnd('clang',.35)],[1.1,g=>g.bzSnd('clang',.18)],[3.2,g=>{g.bzTone(44,3.2,.5,'sine',58);g.bzShk(.3)}],[4.45,g=>{g.bzSnd('titan',.9);g.bzShk(.6);g.bzTone(92,1.9,.4,'sawtooth',61)}],[4.9,g=>g.bzBig('TO BE CONTINUED','',1.6,'#ff5a4a')]]},
};