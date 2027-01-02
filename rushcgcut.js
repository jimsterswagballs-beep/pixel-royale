// "Boss Rush": the scenes of Coolguy17 (rushcg17.js). How he gets rid of Evil Fung and takes a card, and how he leaves. Made with the tools of rushstage.js, like rushopen.js and rushfall.js.
import * as THREE from 'three';
import {lerp} from './data.js';
import {OY,PI,TAU,R,V,ez,out,inn,seg,rnd,bo,sq} from './rushstage.js';
import {FI,IC} from './rushcg17.js';
import {SP,VI} from './rushcg2.js';
const see=(y=2.8)=>(g,c)=>{const b=c.B[0];return[b.x,y+b.y*.75,b.z]},DS=[1.85,2.2,2.55],FX=4.05,CP=5.2,C2=[FI,'#ffd24a',IC,'#ffffff'];
// a pillar of light from the floor to the sky. w: how wide, k: how bright
const pillar=(g,x,z,w,k)=>{for(const[n,r,a,c]of[['p1',1.5,.16,IC],['p2',1,.34,IC],['p3',.55,.85,'#ffffff']]){const m=g.bzPool(n,()=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,30,1,true).translate(0,.5,0),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,fog:false}));o.renderOrder=16;return o});m.material.color.set(c);m.material.opacity=a*k;m.position.set(x,OY,z);m.scale.set(w*r,60,w*r)}for(let i=0;i<6;i++)g.bzGl(x,1+i*2.6,z,w*3.4,IC,.35*k)};
// The Rematch. ZS: when the three spears hit Evil Zach. ZX: he falls apart. ZP: the card is chosen. ZB: he sees you
const ZS=[1.35,1.7,2.35],ZX=2.95,ZP=4.9,ZB=7.55,C3=[SP,VI,'#ffffff','#ffd24a'];
// an exclamation mark over his head, as big as he is surprised
const bang=(g,x,y,z,k)=>{if(k<=0)return;g.bzM('blob',x,y+.95,z,0,.2*k,.72*k,.2*k,0,0,'#ffe14a');g.bzM('blob',x,y-.15,z,0,.22*k,.22*k,.22*k,0,0,'#ffe14a');g.bzGl(x,y+.6,z,3*k,'#ffe14a',.55)};
// his red eye
const eye=(g,b,k,s=1)=>{if(k>0){g.bzGl(b.x+.53,b.y+2.95,b.z+.35,.8*s,SP,k);g.bzGl(b.x+.53,b.y+2.95,b.z+.4,.24*s,'#ffffff',k*.9)}};
export const CGCUT={
 // ------------------------------------------------------------------ The Rematch, the way in: Evil Zach is lost in the cave. Three spears out of the dark. Then a red eye, a card, and a surprise
 10:{len:10.3,at:[[0,-7.6]],warm:['spear','glass','blob','crumb','arrow','star','@ezach','@burger','@brick'],
  sh:[[0,1.3,[6.4,1.8,3],[4.8,2.2,1],[0,2.5,-5],[0,2.6,-5],50],[1.3,ZX,[-4.4,1.1,.9],[-3.3,1.4,.1],[.4,2.6,-5],0,58],[ZX,ZP-.1,[1.9,1.1,3.2],[1.2,1.5,1.6],[0,2.4,-9],[0,3,-6],54],[ZP-.1,ZB-.05,[0,2.3,7],[0,2.5,6.2],[0,4,-5],[0,3.9,-5],54],[ZB-.05,8.75,[1.5,2.2,3.4],[1.9,2.1,4.6],[0,3.4,-5.4],[0,3.2,-7],58],[8.75,10.3,[-2.9,.9,-1.2],[-2.1,1.15,-2],see(3),0,56]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac;c.dkK=0;c.arena.dkW=t<ZX?.35+.35*ez(seg(t,.3,1.3)):t<ZP?.9*(1-ez(seg(t,4.1,4.9))):0;a.lit=.6;
   if(t<ZX){b.hide=1;const n=ZS.filter(x=>t>x).length,j=ZS.reduce((s,x)=>s+(t>x?bo(t-x,32,6):0),0),w=t<1?Math.sin(t*9)*.05:0,x=(t<1?lerp(-1.6,0,ez(t)):0)+(n>2?.06*Math.sin(t*60):0),f=.35*ez(seg(t,2.45,2.95));
    g.bzCard3('ezach',x,0,-5,5.2*(1-.05*Math.abs(j))*(1+.015*Math.sin(t*6)),(t>.95&&t<1.25?-1:1)*(1+.08*j),w+.13*j+f);g.bzShad(x,-5,1.9);
    // the spears: first a streak, then they stay in him
    for(let i=0;i<3;i++){const s=i%2?-1:1,u=seg(t,ZS[i]-.16,ZS[i]),y=2+i*.7;if(u<=0)continue;const e=u<1?lerp(16,1.5,u):1.5+.1*bo(t-ZS[i],40,7);g.bzMdir('spear',x+s*e,y+(1-u)*1.5,-4.8+(1-u)*-3,-s,-.1,.12*(u<1?1:0),1.05,i);if(u<1)for(let k=0;k<4;k++)g.bzGl(x+s*(e+k*1.2),y+.2,-4.9,2-k*.35,SP,.6-k*.12);else g.bzGl(x+s*.5,y,-4.5,1.1,SP,.6+.25*Math.sin(t*16+i))}return}
   if(t<ZP){ // out of the dark: first the eye, then him
    const u=seg(t,3.35,4.7),l=ez(seg(t,3.9,4.7));b.hide=0;b.x=0;b.z=lerp(-14,-5,u);b.y=.18*Math.abs(Math.sin(t*9))*(u<1?1:0);a.ps='idle';a.r=.04*Math.sin(t*9);const k=.06+.94*l;a.tr=a.tg=a.tb=k;a.noh=t<3.9;eye(g,b,ez(seg(t,3.05,3.4))*(1-.6*l),1.3-.3*l);if(u>=1)sq(a,.1*bo(t-4.7,14,5));return}
   b.x=0;
   if(t<ZB){const h=c.hc&&c.hc.neu,s=t-ZP,p=s-1.5,o=p>.65?ez(seg(p,.65,1.1)):0;b.z=-5;g.bzHisPick(s);
    if(!h){ // on Easy there is no new card: he only looks at his spear and turns it
     a.ps=s<1.5?'raise':'point';a.r=.12*Math.sin(s*5);a.bd=-.06;a.gl=.3;if(g.bzRate(dt,26)){const w=s*9;g.fx.emit(Math.sin(w)*2.2,OY+3+Math.cos(w)*2.2,-4.8,0,0,0,SP,.4,0,.35,-.5)}return}
    a.ps=p<0?'idle':p<.65?'point':'cheer';a.bd=p<0?-.05+.03*Math.sin(t*9):0;sq(a,-.07*Math.max(0,bo(p,14,5)));a.gl=.4+.8*o;if(p>.5&&p<1.1){g.bzGather(0,3,-4.6,5,C3,dt,60,2.6);g.bzGl(0,3+(1-o)*3,-4.2,2.5*o+1,'#ffd34a',.4)}return}
   // ! He jumps, and goes back a little
   const s=t-ZB,u=seg(s,.3,.72);g.bzHisPick(99);b.z=lerp(-5,-7.6,ez(u));b.y=(s<.3?.5*Math.sin(PI*seg(s,0,.28)):1.5*Math.sin(PI*u));
   if(s<1.2){a.ps=s<.3?'open':u<1?'air':'bow';a.noh=s<.3;sq(a,s<.3?-.18*bo(s,16,3):.2*bo(s-.72,15,6));a.bd=s<.72?-.16:.05;bang(g,b.x,b.y+6.2,b.z,out(seg(s,0,.16))*(1+.15*bo(s,18,4))*(1-seg(s,1,1.2)));return}
   const e=s-1.2;a.ps=e<.4?'raise':'wind';a.gl=.8;sq(a,-.12*bo(e,12,4));g.bzGl(0,3,-8.4,6,SP,.14);eye(g,b,.8*Math.max(0,1-e))},
  end(g,q,c){c.arena.dkW=0;const p=document.getElementById('rzHp');if(p)p.remove()},
  ev:[[.05,g=>{g.bzNoise(3,180,420,.4,'bandpass');g.bzTone(58,3,.3,'sine',52)}],[.95,g=>g.bzSnd('click',.7)],...ZS.map((x,i)=>[x,g=>{g.bzSnd('whoosh',1.2);g.bzSnd('cwthwack',1);g.bzSnd('clang',.5);g.bzShk(.5);if(!i)g.bzFl(.12);g.bzSparks(0,2+i*.7,-4.6,24,11,[SP,'#ffffff','#ffe14a']);g.fx.ring(V(0,OY+2.4,-4.6),5,SP,.35)}]),
   [ZX,g=>{g.bzSnd('popup',1.1);g.bzSnd('expl',.8);g.bzShk(.7);g.bzSteamAt(0,1.4,-5,16,{r:1.2,v:8,up:4,c:'#d8ccff',a:.45});g.bzThrow(9,{g:'burger',p:[0,2.2,-5],pj:[1.2,1.2,.4],v:[0,8,1],vj:[6,3,4],s:[.7,1.3],l:2});g.bzThrow(20,{m:'glass',c:['#ffe14a','#ffffff','#b98cff'],p:[0,2,-5],v:[0,7,1],vj:[6,3,4],s:[.4,.8],l:1.8});g.fx.ring(V(0,OY+1,-5),9,VI,.6)}],
   [3.1,g=>{g.bzTone(92,1.6,.35,'sine',70);g.bzSnd('zapp',.5)}],...[3.5,3.85,4.2,4.55].map(x=>[x,g=>{g.bzSnd('slam',.35);g.bzShk(.12)}]),
   ...[0,1,2,3,4,5].map(i=>[ZP+.12+i*.217,(g,q,c)=>{if(c.hc&&c.hc.neu)g.bzSnd('click',.9)}]),[ZP+1.5,(g,q,c)=>{if(c.hc&&c.hc.neu){g.bzSnd('cwding',1);g.bzTone(660,.5,.35,'triangle',990)}else g.bzSnd('clang',.8)}],
   [ZB,g=>{g.bzTone(880,.16,.4,'square',1320);g.bzSnd('squeak',.9)}],[ZB+.72,g=>{g.bzThud(0,-7.6,.35,'#b8b0e8')}],
   [8.8,g=>{g.bzCard();g.bzSnd('titan',.8);g.bzSnd('whoosh',1);g.fx.ring(V(0,OY+.3,-7.6),12,SP,.7);g.fx.ring(V(0,OY+.5,-7.6),8,VI,.6)}]]},
 // ------------------------------------------------------------------ The Rematch, the way out: the dark comes in and takes him. The eye goes out last. Then the plants are there again, and he is not
 d10:{len:4.9,at:[[0,-6.2]],warm:['spear','star'],rest(B){if(B[0])B[0].hide=1},
  sh:[[0,1.6,[3.3,1.1,1],[2.5,1.4,.3],see(2.6),0,52],[1.6,3.1,[.3,2.5,1.4],[.2,2.9,-.6],[0,3.6,-6.2],[.1,4,-6.2],50],[3.1,4.9,[.6,1.6,4],[0,2.2,7.4],[0,2.6,-6.2],[0,3.4,-6.2],60]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,d=ez(seg(t,.9,2.1)),l=ez(seg(t,3.2,3.9));c.dkK=0;c.arena.dkW=d*(1-l);a.noh=t<1;if(t>3.05){b.hide=1;if(t<4.2&&g.bzRate(dt,46)){const p=R()*TAU;g.fx.emit(Math.sin(p)*rnd(.2,1.8),OY+rnd(.3,5),-6.2+Math.cos(p)*rnd(.2,1.2),0,rnd(1,4),0,R()<.6?VI:SP,1,-.6,rnd(.16,.4),-.3)}return}
   if(t<1){a.ps='open';a.bd=.2+.03*Math.sin(t*6);a.r=.03*Math.sin(t*5);sq(a,.07+.03*Math.sin(t*5))}else{a.ps='idle';a.bd=.15*(1-ez(seg(t,1,1.5)))}
   const k=1-.96*ez(seg(t,1.3,2.3));a.tr=a.tg=a.tb=k;eye(g,b,ez(seg(t,1.2,1.8))*(t>2.62&&t<2.72?.1:1)*(1-seg(t,2.92,3.05)),1.35);if(t>1.1)g.bzGather(0,2.6,-6.2,6,[VI,'#4a3a8a'],dt,50,2)},
  end(g,q,c){c.arena.dkW=0},
  ev:[[0,(g,q,c)=>{c.smo=.25;g.bzShk(.7);g.bzSnd('cwthwack',.9);g.fx.ring(V(0,OY+2.5,-6.2),3,'#ffffff',.4);g.bzSparks(0,2.7,-5.6,30,11,C3)}],[.9,g=>{g.bzTone(180,2.2,.35,'sine',55);g.bzSnd('swell',1)}],[3.02,g=>{g.bzSnd('zapp',1);g.bzTone(900,.5,.25,'sine',90);g.bzShk(.3);g.fx.ring(V(0,OY+3.6,-6.2),6,VI,.5)}],[3.5,g=>{g.bzBig('HE GOT AWAY','Coolguy17 is gone again',1.5,VI);g.bzSnd('win',.7)}]]},
 // ------------------------------------------------------------------ the way in: Evil Fung is cold. Three streaks of fire and ice go through him, and somebody who does not look round takes a card
 9:{len:9.6,at:[[0,-6]],warm:['glass','flame','blob','crumb','star','@fung0','@fung1','@bubble','@cice','@cfire','@brick','@burger'],
  sh:[[0,1.65,[6.8,1.7,2.6],[5,2.1,.4],[0,2.5,-6],[0,2.7,-6],50],[1.65,3.2,[-3.6,1,1.6],[-2.9,1.3,.9],[0,2.6,-6],0,62],[3.2,5,[2.9,.9,1.4],[2.1,1.2,.9],[-.3,2.7,-5],[-.6,2.8,-5],58],[5,8.05,[0,2.3,6.4],[0,2.5,5.7],[0,4,-6],[0,3.9,-6],54],[8.05,9.6,[-2.9,.9,.2],[-2.1,1.15,-.5],see(3),0,56]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac;c.dkK=.1;c.arena.fogW=t<1.65?.55:t<3.2?.35:0;a.lit=.6;
   // Evil Fung, who does not like the cold
   if(t<FX){const n=DS.filter(x=>t>x+.07).length,j=DS.reduce((s,x)=>s+(t>x+.07?bo(t-x-.07,34,6):0),0),st=t>DS[2]+.1,sh=st?0:.05*Math.sin(t*46),f=ez(seg(t,3.5,3.95)),x=.06*Math.sin(t*50)*(st?0:1);g.bzCard3(n?'fung1':'fung0',x,0,-6,5.2*(1-.06*Math.abs(j))*(1+.02*Math.sin(t*5)),1+.1*j,sh+.16*j+f*1.35);g.bzShad(0,-6,1.9);if(!n&&g.bzRate(dt,9))g.fx.puff(.9,OY+2.6,-5.3,1,.5,.8,'#ffffff',.9,.5,1.5,.5,0,1);
    // where he was hit: lines that glow, one of fire, one of ice
    for(let i=0;i<n;i++){const k=Math.min(1,(t-DS[i])*6)*(st?.7+.3*Math.sin(t*20+i):1);for(let l=-3;l<=3;l++)g.bzGl(l*.42,2.6+(i-1)*.9+l*(i%2?-.3:.3),-5.7,.85,i%2?IC:FI,.8*k)}}
   if(t<3.0){ // three streaks
    b.hide=1;for(let i=0;i<3;i++){const u=seg(t,DS[i]-.06,DS[i]+.2);if(u<=0||u>=1)continue;const s=i%2?-1:1;b.hide=0;b.x=lerp(-15,15,u)*s;b.z=-5.5;b.y=.5+i*.3;a.ps='stab';a.r=-.45*s;a.sx=1.35;a.sy=.8;a.id=0;const C=i%2?IC:FI;for(let k=0;k<5;k++)g.bzGl(b.x-s*k*1.3,b.y+2.2,b.z,2.6-k*.35,C,.7-k*.12);for(let k=0;k<3;k++)if(g.bzRate(dt,90))g.fx.emit(b.x-s*rnd(0,3),OY+b.y+rnd(.5,3.6),b.z+rnd(-.5,.5),-s*rnd(1,5),rnd(0,3),rnd(-1,1),R()<.5?C:'#ffffff',.5,1,rnd(.25,.55),-.5)}return}
   if(t<5){ // he lands in front and does not look back
    const u=seg(t,3,3.25);b.x=-1.7;b.z=-3.6;b.y=(1-u*u)*5;a.ps=u<1?'air':'bow';a.id=.4;if(u<1)sq(a,-.12);sq(a,.28*bo(t-3.25,15,5.5));a.bd=.12*(1-ez(seg(t,4.3,4.7)));if(t>4.35)a.ps='idle';return}
   b.x=0;b.z=-6;g.bzHisPick(t-CP);const p=t-CP-1.5,o=p>.65?ez(seg(p,.65,1.1)):0;
   if(t<8.05){a.ps=p<0?'idle':p<.65?'point':'cheer';a.bd=p<0?-.05+.03*Math.sin(t*9):0;sq(a,-.07*Math.max(0,bo(p,14,5)));a.gl=.5+.9*o;if(p>.5&&p<1.15){g.bzGather(0,3,-5.6,5,C2,dt,60,2.6);g.bzGl(0,3+(1-o)*3,-5.2,4*o+1,'#ffd34a',.6)}if(p>1.1)sq(a,.14*bo(p-1.1,14,4));return}
   // fire in one hand, ice in the other
   const s=t-8.05;a.ps=s<.5?'raise':'wind';a.gl=1;sq(a,-.12*bo(s,12,4));if(s>.1)for(const k of[-1,1]){const C=k<0?IC:FI;g.bzGl(k*2,3.2,-5.6,2.4+.3*Math.sin(t*13+k),C,.8);if(g.bzRate(dt,50))g.fx.emit(k*2+rnd(-.4,.4),OY+3,-5.5+rnd(-.3,.3),rnd(-1,1),k<0?rnd(-2,2):rnd(3,7),rnd(-1,1),C,.7,k<0?3:-1,rnd(.25,.6),-.4)}},
  end(g,q,c){c.arena.fogW=0;const p=document.getElementById('rzHp');if(p)p.remove()},
  ev:[[.05,g=>{g.bzNoise(4.2,300,700,.5,'bandpass');g.bzTone(70,3,.3,'sine',62)}],[.7,g=>g.bzSnd('squeak',.6)],...DS.map((x,i)=>[x,g=>{const C=i%2?IC:FI;g.bzSnd('whoosh',1.2);g.bzSnd('cwthwack',.9);g.bzShk(.5);if(!i)g.bzFl(.14);g.bzSparks(0,2.8,-5.6,26,11,[C,'#ffffff']);g.fx.ring(V(0,OY+2.6,-5.6),5,C,.35)}]),
   [3.25,g=>{g.bzThud(-1.7,-3.6,.5,'#e8f2ff');g.bzSteamAt(-1.7,.2,-3.6,12,{r:1,v:7,up:1.5,c:'#f2f8ff',a:.5})}],
   [FX,g=>{g.bzSnd('popup',1.1);g.bzSnd('expl',.8);g.bzShk(.7);g.bzSteamAt(0,1.4,-6,20,{r:1.2,v:8,up:4,c:'#eaffff',a:.55});g.bzThrow(16,{g:'bubble',p:[0,2.2,-6],pj:[1.2,1.2,.4],v:[0,6,1],vj:[6,3,4],s:[.7,1.6],gr:-1,l:2.2});g.bzThrow(14,{m:'glass',c:['#bff0ff','#ffffff'],p:[0,2,-6],v:[0,7,1],vj:[6,3,4],s:[.4,.8],l:1.8});g.fx.ring(V(0,OY+1,-6),9,IC,.6)}],
   ...[0,1,2,3,4,5].map(i=>[CP+.12+i*.217,g=>g.bzSnd('click',.9)]),[CP+1.5,g=>{g.bzSnd('cwding',1);g.bzTone(660,.5,.35,'triangle',990)}],[CP+2.55,g=>{g.bzSnd('swell',1);g.bzShk(.35);g.fx.ring(V(0,OY+2.6,-5.6),8,'#ffd34a',.6);g.bzSparks(0,3,-5.5,30,9,C2)}],
   [8.1,g=>{g.bzCard();g.bzSnd('titan',.8);g.bzSnd('whoosh',1);g.fx.ring(V(0,OY+.3,-6),12,IC,.7);g.fx.ring(V(0,OY+.5,-6),8,FI,.6)}]]},
 // ------------------------------------------------------------------ the way out: nobody has beaten him. A pillar of light comes down, and he is gone. Nothing of him stays behind
 d9:{len:5.6,at:[[0,-6.2]],warm:['glass','flame','star'],rest(B){if(B[0])B[0].hide=1},
  sh:[[0,1.9,[3.3,1.1,1],[2.5,1.4,.3],see(2.6),0,52],[1.9,5.6,[.6,1.5,6.4],[0,2,8.6],[0,4.4,-6.2],[0,6.4,-6.2],60]],
  step(g,q,c,t,dt){const b=c.B[0],a=b.ac,w=t<1.9?.35*ez(seg(t,.9,1.5)):2.1*out(seg(t,1.9,2.3))*(1-ez(seg(t,3.55,4.3)));c.dkK=.3*ez(seg(t,.3,1.2))*(1-ez(seg(t,3.6,4.6)));a.noh=t<1.2;a.lit=1;
   if(w>.02)pillar(g,0,-6.2,w*(1+.03*Math.sin(t*23)),.9);if(t>.6&&t<3.5){g.bzGather(0,1.5+b.y,-6.2,7,C2,dt,70,2);if(g.bzRate(dt,80)){const p=R()*TAU,l=rnd(.4,1.6);g.fx.emit(Math.sin(p)*l,OY+.2,-6.2+Math.cos(p)*l,0,rnd(6,16),0,R()<.5?IC:'#ffffff',1,-1,rnd(.2,.5),-.3)}}
   if(t>3.45){b.hide=1;if(t<4.6&&g.bzRate(dt,40)){const p=R()*TAU;g.fx.emit(Math.sin(p)*rnd(.3,2.4),OY+rnd(1,12),-6.2+Math.cos(p)*rnd(.3,2.4),0,-rnd(.5,2),0,R()<.5?IC:'#ffffff',1.1,.5,rnd(.14,.34),-.2)}return}
   if(t<1.2){a.ps='open';a.bd=.22+.03*Math.sin(t*6);a.r=.03*Math.sin(t*5);sq(a,.08+.03*Math.sin(t*5))}else{const u=ez(seg(t,1.2,1.7)),f=inn(seg(t,2.3,3.45));a.ps=t<2.2?'idle':'cheer';a.bd=.2*(1-u);b.y=5.5*f+.5*ez(seg(t,1.9,2.4));a.sx=1-.55*inn(seg(t,2.9,3.45));a.sy=1+.25*inn(seg(t,2.9,3.45));const l=1+.9*ez(seg(t,2,3.2));a.tr=l*.95;a.tg=l;a.tb=l*1.1;a.gl=.5+f}},
  ev:[[0,(g,q,c)=>{c.smo=.25;g.bzShk(.7);g.bzSnd('cwthwack',.9);g.fx.ring(V(0,OY+2.5,-6.2),3,'#ffffff',.4);g.bzSparks(0,2.7,-5.6,34,11,C2)}],[.9,g=>{g.bzTone(330,2.6,.3,'sine',990);g.bzSnd('swell',1)}],[1.9,g=>{g.bzFl(.16);g.bzShk(.9);g.bzSnd('titan',.9);g.bzNoise(1.9,900,5200,.4,'highpass');g.fx.ring(V(0,OY+.3,-6.2),14,IC,.8)}],
   [3.45,g=>{g.bzFl(.14);g.bzShk(.6);g.bzSnd('zapp',1.1);g.bzTone(1500,.9,.3,'sine',160);g.fx.ring(V(0,OY+5.5,-6.2),10,'#ffffff',.5);g.bzSparks(0,6,-6.2,50,12,C2);g.bzThrow(14,{m:'glass',c:['#bff0ff','#ffffff'],p:[0,5,-6.2],v:[0,3,1],vj:[5,3,4],s:[.3,.7],l:1.6})}],[3.95,g=>{g.bzBig('HE GOT AWAY','Coolguy17 is not ready yet',1.6,IC);g.bzSnd('win',.7)}]]},
};