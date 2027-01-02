// "Boss Rush": how a boss stands, runs, jumps and gets tired. The drawing stays as it is; it is squashed, stretched, bent and leaned, and he holds a solid weapon.
// Everything here is worked out from what every machine already knows: where he is, how fast he moves, and the events of the host. So guests see the same poses.
import * as THREE from 'three';
import {clamp,lerp} from './data.js';
import {crispMat} from './shared.js';
import * as A from './rushart.js';
import {WHO} from './rushboss.js';
import {bo} from './rushstage.js';
const OY=500,R=Math.random,PI=Math.PI,TAU=PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z),Mx=new THREE.Matrix4(),Q=new THREE.Quaternion(),E0=new THREE.Euler(),P0=new THREE.Vector3(),S0=new THREE.Vector3(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ezq=k=>{k=clamp(k/.45,0,1);return k*k};
// what each of them holds: the thing, how big, and the colour of the hand. two: his drawing has no arms, so he gets a second hand
const HOLD={bao:['chop',1,'#ffffff',1],ucg:['egun',1.25,'#ffffff',1],fung:['spat',1,'#f6e6c8'],zach:['eknife',1,'#ffee00'],fella:['bat',1.1,'#ffffff'],jackson:['twig',1,'#ffd0b4'],mason:['ruler',1,'#f0c8b0'],doom:['spear',1.1,'#241a24'],darrel:[null,1,'#ff8a22',1],cg17:[null,1,'#8f95a6',1],cg17b:['spear',1.05,'#5c5a6c',1],cg17c:['bpan',1,'#e8e4ea',1]};
// where the hand with the weapon is (sideways in half widths, up in parts of his height), how the weapon is turned, and where the other hand is. Plus to the front means a turn below zero
const POSE={idle:[.95,.42,-.5,-.9,.36],run:[.8,.44,-1.05,-.8,.46],wind:[.7,.66,.55,-.75,.6],air:[.95,.82,-.2,-.95,.86],open:[1.02,.07,-1.66,-.72,.1],stun:[1,.16,-1.9,-1,.2],slide:[-.55,.74,.95,.7,.86],raise:[.82,1.02,-.06,-.82,1.0],point:[1,.66,-1.35,-.8,.34],shoot:[1,.52,-1.5,-.5,.5],call:[.95,.9,-.3,-.9,.3],cheer:[.92,1.0,.1,-.92,.98],stab:[1.25,.5,-1.5,-.8,.5],slash:[1.1,.6,-1.25,-.7,.6],drag:[1.05,.14,-2.0,-.8,.34],bow:[.55,.34,-1.3,-.5,.36],land:[1.0,.2,-1.45,-.95,.22],lean:[.9,.55,-.9,-.9,.55],dash:[-.75,.5,-1.5,.85,.5]};
// how thick he is when he lies on his side: half of it, without hat and arms, in parts of the width of his picture
const LF={bao:.35,ucg:.44,fung:.38,zach:.37,will:.36,jackson:.34,mason:.38,doom:.38,darrel:.43,cg17:.42,cg17b:.42,cg17c:.42};
const GUN={idle:.02,run:.5,wind:.7,air:.5,open:-1.05,stun:-.9,raise:1.35,point:0,shoot:0,slide:.4,call:1.25,cheer:1.3,stab:0,slash:.5,drag:-1,bow:-.9,land:-.5,lean:.3,dash:-.35};
// the big moments: who, how he stands, how long it lasts (without the pace of the difficulty)
const BIGP=[['Every burner','feast','raise',10.9],['Rush hour','rushh','call',11.4],['High tide','hightide','raise',13.2],['Things in the mirror','giant','call',12.6],['Bases loaded','grand','call',11.4],['Last train, all','allrails','call',13],['Final version','project','raise',14],['The last song','lastsong','raise',40],['Make a wish','wish','raise',12],['Stealing','steal','run',1],['The last note!','lastnote','raise',14],['Solstice.','csol','call',17],['Perfect Villain','gbig','cheer',13.5],['Last Call','hlast','raise',8.6]];
// the verses of the last song, by the names the host tells
const VERSE=['Everything burns','Red, then blue','Jump to the beat','The floor is going','The last note. ','...'];
// moves with a pose of their own: the name, who, which, how long (p: the phase he is in)
const MVP=[['One of these is real','zach','feint',p=>(1+p)*1.2+1.1],['The knives jump','zach','mbounce',p=>1.5+p*.2],['The whole club','zach','parade',p=>3+p*1.3],['Everything must go!','zach','shatter',()=>2.2],['Change-up. Two','fella','changeup',p=>(1+p)*1.25+1.5],['Bubble mill. Walk','fung','arms',p=>(7+p)*.44+1.2],['The sun plays','doom','keys',p=>5+p*1.3],['Red burns, then','doom','halves',p=>4+p*1.6],['The floor breaks','doom','crumble',()=>1.6],['The spears are','doom','spearway',p=>4.5+(p>1?1.5:0)],['Black sun. Get into','doom','blacksun',p=>3.4+(p>1?1.3:0)],['Blizzard.','cg17','cwind',()=>4.6],['Fire, then ice','cg17','ccross',p=>1.6+p],['Copied from Evil Fung','cg17','cspiral',p=>3+p*.3],['They circle, then','cg17','corbit',p=>2.6+p*.4],['Closing circle.','cg17','ccage',()=>1.8],['Snowball.','cg17','csnow',()=>1.6],
 ['They come back.','cg17b','gpull',p=>1.3+(p?.8:0)],['Spear rain.','cg17b','grain',p=>1.9+p*.3],['From below.','cg17b','gbelow',p=>2.4+p*.3],['Pin cushion.','cg17b','gpin',p=>1.7+p*.3],['Two more of him.','cg17b','gclones',()=>3],['Copied from Evil Zach','cg17b','gzach',p=>1.9+p*.3],['The big throw.','cg17b','gthrow',p=>1.2+p*.7],['In the dark','cg17b','ghunt',()=>6],['He cooks','cg17c','hcook',()=>9],['Hot tiles','cg17c','htile',p=>2.6+p*.6],['Rolling pins','cg17c','hroll',()=>3.6],['Dinner bell','cg17c','hgong',p=>3.4+(p?1:0)],['Pepper mill','cg17c','hmill',()=>3.6],['Ingredients','cg17c','hrain',p=>1.6+p*.3],['Eggs','cg17c','hegg',p=>1.6+p*.2],['Order up','cg17c','serve',()=>1.6]];
// what he does in them. t: since it began, z: the pace of the difficulty, i: which of them he is, fly: he is in the air, ms: to which side he moves. Only looks; the host decides where and when it hurts
const M={p:null,r:0,bd:0,sx:1,sy:1,w:0},sqz=v=>{M.sy*=1-v;M.sx*=1+v*.75},pul=(t,T,f=16,d=6)=>t>T?bo(t-T,f,d):0;
const act=(k,t,z,i,b,T,fly,ms,G)=>{M.p=null;M.r=M.bd=M.w=0;M.sx=M.sy=1;
 if(k==='feint'){ // three ways to go: he sways between them, low, and then he is gone
  const u=(t/(1.2*z))%1;if(u<.7){M.p='wind';M.r=.24*Math.sin(u/.7*TAU*1.5)*(1-u*.6);M.bd=.14*Math.sin(u/.7*TAU*1.5+.7);M.w=.5*Math.sin(u*40);sqz(.1+.08*u)}else{M.p='stab';M.bd=.3*(1-(u-.7)/.3);sqz(-.1*(1-(u-.7)/.3))}}
 else if(k==='mbounce'){ // far back, and then a throw right out of the hip
  const u=t/(.9*z);if(u<1){const q=ezq(u);M.p='raise';M.bd=-.22*q;M.r=-.16*q;M.w=-.5*q;sqz(.1*q)}else{const q=Math.exp(-(t-.9*z)*3.2);M.p='slash';M.bd=.36*q;M.r=.2*q;M.w=.9*q;sqz(-.1*q)}}
 else if(k==='parade'){ // he shows them the way, like somebody in front of a band
  const w=t*7;M.p=Math.sin(w*.5)>0?'call':'point';M.r=.08*Math.sin(w);M.bd=.06*Math.cos(w*.5);sqz(.06*Math.abs(Math.sin(w)))}
 else if(k==='shatter'){if(fly){M.p='raise';M.w=-.7;sqz(-.12)}else{M.p='stab';M.bd=.3*Math.exp(-Math.max(0,t-1)*2.5);sqz(.24*pul(t,.95*z,14,6))}}
 else if(k==='changeup'){ // a long look over the shoulder, and a throw from the hip
  const u=t<.3*z?0:((t/z-.3)/1.25)%1;if(u<.68){const q=ezq(u);M.p='raise';M.bd=-.24*q;M.r=-.1*q;M.w=.3*Math.sin(t*9);sqz(.07*q)}else{const q=1-(u-.68)/.32;M.p='slash';M.bd=.34*q;M.r=.12*q;sqz(-.08*q)}}
 else if(k==='arms'){ // he turns the mill: round and round with his whole hat
  const w=t*TAU/(.88*z);M.p='call';M.bd=.2*Math.sin(w);M.r=.1*Math.cos(w);M.w=.5*Math.sin(w);sqz(.06*Math.cos(w*2))}
 else if(k==='blacksun'){ // he pulls everything in, and lets it go
  const u=clamp(t/.9,0,1),l=.5+.5*Math.sin(t*6.5);M.p=t<.9?'bow':'cheer';sqz(t<.9?.16*u:-.05-.05*l+.16*pul(t,.9));M.r=.05*Math.sin(t*5);M.bd=t<.9?.14*u:0}
 else if(k==='keys'){ // he plays: one hand, then the other one, on the same beats as the floor
  const q=(t/.96)%1,h=Math.floor(t/.96)%2?1:-1,e=Math.exp(-q*4);M.p=h>0?'call':'point';M.r=.14*h*e;M.bd=.1*h*e;M.w=.5*e;sqz(.1*e)}
 else if(k==='halves'){ // his arms are the line between the two
  const e=.5+.5*Math.sin(t*3.2);M.p='cheer';M.r=.07*Math.sin(t*3.2);sqz(-.04-.05*e);M.w=.2*Math.sin(t*9)}
 else if(k==='crumble'){const u=clamp(t/.9,0,1);M.p=t<.9?'raise':'land';if(t<.9)sqz(-.12*ezq(u));else sqz(.26*pul(t,.9,13,5))}
 else if(k==='spearway'){const q=ezq(t*.6);M.p=Math.sin(t*6.5)>.2?'raise':'wind';M.bd=-.08*q;M.r=.05*Math.sin(t*6.5);M.w=.3*Math.sin(t*13);sqz(.06*Math.sin(t*13))}
 else if(k==='allrails'){const e=t>10.9*z;if(fly){M.p='air';M.r=-ms*.24;M.bd=.1*ms}else if(e)M.p=t>12.5*z?'land':'raise';else if(i){ // one sends the trains, the other one jumps
   let on=0;for(const x of TR)if(t>x*z-.3&&t<x*z+1.3)on=t-x*z+.3;M.p=on?'point':'call';M.bd=on?.16*Math.exp(-on*2.4):-.06;M.r=on?0:.05*Math.sin(t*6);if(!on)sqz(.05*Math.abs(Math.sin(t*6)))}else{M.p='cheer';sqz(.08*Math.abs(Math.sin(t*7)));M.r=.06*Math.sin(t*7)}}
 else if(k==='project'){const w=t*3.1+i*TAU/3,up=Math.sin(w)>0;if(t<.9)M.p='bow';else if(t<7.3*z){M.p=up?'cheer':'wind';M.r=.13*Math.sin(w);M.bd=.12*Math.cos(w);sqz(.06*Math.cos(w*2))}else if(t<9.1*z){M.p='point';M.bd=.1;M.r=.04*Math.sin(t*8)}else if(t<11.9*z){M.p='raise';for(let n=0;n<3;n++)sqz(.2*pul(t,(9.2+n*.95)*z))}else{M.p=t>(13.1+i*.3)*z?'land':'air';M.r=t>(13.1+i*.3)*z?0:-ms*.2}}
 else if(k==='wish'){ // in: bigger and bigger. Out: over all the candles at once
  const u=(t/(3*z))%1;if(u<.6){const q=ezq(u*.75);M.p='raise';M.sx=1+.1*q;M.sy=1+.05*q;M.bd=-.14*q;M.r=.02*Math.sin(t*34)*q}else{const q=1-(u-.6)/.4;M.p='point';M.sx=1-.06*q;M.sy=1-.07*q;M.bd=.24*q}}
 else if(k==='lastsong'){const v=G.v||0,s=T-(G.vt||G.t);if(!v){M.p='bow';sqz(.12)}else if(v===1){M.p=s<.4?'bow':'cheer';M.sy=1+.05*Math.sin(s*4.4);M.r=.05*Math.sin(s*3)}else if(v===2){M.p='point';M.r=.16*Math.sin(s*2.3);M.bd=.1*Math.sin(s*2.3+.6);M.w=.4*Math.sin(s*2.3)}
  else if(v===3){const q=(s/(.92*z))%1;M.p=q<.16||s>3.9*z?'land':'raise';sqz((q<.5?.2*bo(q*.92*z,15,7):0)-.06*q);M.bd=.06*Math.sin(q*TAU)}
  else if(v===4){const d=s<2.7*z?1:-1;M.p='slash';M.r=.16*d*Math.sin(s*2);M.bd=.2*d*Math.sin(s*2+.5);M.w=.9*Math.sin(s*4)}
  else if(v===5){const q=clamp(s/(2.1*z),0,1);if(q<1){M.p='raise';M.sy=1+.07*q;M.sx=1-.03*q;M.r=.035*Math.sin(s*34)*q;M.bd=-.1*q}else{const e=s-2.1*z;M.p=e<1.6?'land':'cheer';sqz(.26*bo(e,13,4.5));M.r=.04*Math.sin(e*5)}}
  else{M.p='bow';M.bd=.2;sqz(.1+.02*Math.sin(s*3))}}
 else if(k==='csol'){ // one hand up for the fire, the other one for the ice; then he changes them
   const e=Math.sin(t*2.1);M.p=t<1.2?'bow':e>0?'call':'cheer';M.r=.13*e;M.bd=.1*Math.sin(t*2.1+.7);sqz(-.05*Math.abs(e)+(t<1.2?.12:0))}
  // Coolguy17's kitchen: he shakes the pan, turns up the heat, beats the gong, grinds, throws up what he needs, and serves
  else if(k==='hcook'){const q=(t*1.25)%1;M.p='point';M.bd=.09*Math.sin(q*TAU);M.w=.35*Math.sin(q*TAU+1);sqz(.05*Math.sin(t*8))}
  else if(k==='htile'||k==='hroll'){const q=(t*1.05)%1;M.p=q<.6?'raise':'land';M.bd=q<.6?-.1*ezq(q):.12*(1-q);sqz(q<.6?-.04*q:.2*Math.exp(-(q-.6)*14))}
  else if(k==='hgong'){const q=(t*.9)%1;M.p='cheer';M.w=.7*Math.exp(-q*6)*Math.sin(q*40);M.r=.09*Math.exp(-q*5);sqz(.12*Math.exp(-q*7))}
  else if(k==='hmill'){M.p='raise';M.r=.07*Math.sin(t*15);M.w=.5*Math.sin(t*15);sqz(.05*Math.sin(t*15+1))}
  else if(k==='hrain'||k==='hegg'){const q=(t*2.3)%1;M.p=q<.5?'raise':'call';M.bd=q<.5?-.13*ezq(q):.1*(1-q);M.w=-.5*(1-q);sqz(.05*Math.sin(q*TAU))}
  else if(k==='serve'){M.p=t<.5?'wind':'cheer';M.bd=t<.5?.16*ezq(t):-.14*Math.exp(-(t-.5)*3);sqz(t<.5?.14*ezq(t):-.14*pul(t,.5,12,4))}
  else if(k==='cwind'){M.p='cheer';M.r=.16*Math.sin(t*3.4);M.bd=.14*Math.sin(t*3.4+.8);sqz(.05*Math.sin(t*12))}
 else if(k==='ccross'){const q=(t/(.78*z))%1,e=Math.exp(-q*4);M.p=Math.floor(t/(.78*z))%2?'raise':'cheer';sqz(.16*e-.05);M.r=.06*Math.sin(t*14)*e}
 else if(k==='cspiral'){M.p='cheer';M.r=.22*Math.sin(t*9);M.bd=.12*Math.cos(t*9)}
 else if(k==='corbit'){const u=clamp(t/1.05,0,1);M.p=t<1.05?'raise':'point';M.bd=t<1.05?-.12*ezq(u):.1*Math.exp(-((t*5)%1)*3);sqz(t<1.05?-.06*u:0)}
 else if(k==='ccage'){const q=ezq(t);M.p=t<1.05?'call':'stab';sqz(t<1.05?-.08*q:.14*pul(t,1.05,14,6));M.r=.03*Math.sin(t*30)*(t<1.05?1:0)}
 else if(k==='csnow'){const q=ezq(t);M.p=t<.9?'raise':'slash';M.bd=t<.9?-.2*q:.24*Math.exp(-(t-.9)*3);sqz(t<.9?.08*q:-.06)}
 else if(k==='gbig'){ // he floats with his arms wide, and lets them fall
  const e=Math.sin(t*1.9);M.p=t<1.1?'bow':fly?e>.35?'raise':'cheer':'land';M.r=fly?.05*Math.sin(t*1.3):0;M.bd=.05*e;sqz(t<1.1?.14:-.04*Math.abs(e));M.w=.2*e}
 else if(k==='gpull'){const q=t%.9;M.p='call';M.bd=-.1-.06*Math.sin(t*20);M.r=.03*Math.sin(t*26);sqz(.05*Math.sin(t*18));M.w=.3*q}
 else if(k==='grain'||k==='gzach'){const q=(t*2.4)%1;M.p=q<.55?'raise':'slash';M.bd=q<.55?-.14*ezq(q):.14*(1-q);sqz(q<.55?.05*q:-.05)}
 else if(k==='gbelow'){const q=(t*1.7)%1;M.p='land';sqz(.2*Math.exp(-q*5));M.bd=.16;M.w=-.3}
 else if(k==='gpin'){const u=t<.7?ezq(t):0;M.p=t<.7?'wind':'point';M.bd=t<.7?-.2*u:.2*Math.exp(-(t-.7)*3);M.r=-.1*u}
 else if(k==='gclones'){const q=(t%.72)/.72;M.p=t<.6?'cheer':q<.5?'raise':'slash';M.bd=t<.6?0:q<.5?-.12:.16*(1-q);sqz(t<.6?-.06*Math.sin(t*9):0)}
 else if(k==='gthrow'){const u=(t/(1.05*z))%1,q=ezq(u);M.p=u<.9?'raise':'stab';M.bd=u<.9?-.26*q:.3;M.r=u<.9?-.12*q:.1;M.w=-.4*q;sqz(.08*q)}
 else if(k==='ghunt'){M.p=b.jx?'stab':'wind';M.bd=b.jx?.24:.16+.03*Math.sin(t*16);sqz(b.jx?-.1:.14)}
 else if(k==='lastnote'){if(fly){const on=Math.abs(b.y-2.2)<.72&&Math.abs(ms)<.05;M.p=on?'raise':'air';M.r=on?.06*Math.sin(t*9+i):-ms*.3}else{M.p='land';M.bd=.04*Math.sin(t*5+i)}}
 return M},TR=[.9,3.5,6.1,8.3];
export const rushPose={
 // the host tells everybody the name of a move; the big ones have a pose of their own
 bzBigPose(s){if(!s)return;const c=this.bz,z=this.diff==='Easy'?1.25:this.diff==='Hard'?.95:1,q=BIGP.find(o=>s.startsWith(o[0])),m=MVP.find(o=>s.startsWith(o[0])),v=VERSE.findIndex(o=>s.startsWith(o));if(q&&q[1]!=='steal')c.bgp={k:q[1],p:q[2],t:c.T,z,end:c.T+q[3]*z};else if(v>=0&&c.bgp&&c.bgp.k==='lastsong'){c.bgp.v=v+1;c.bgp.vt=c.T;if(v===5)c.bgp.end=c.T+1.8}c.mvp=m?{b:m[1],k:m[2],t:c.T,z,end:c.T+m[3](c.B[0]?c.B[0].ph||0:0)*z}:null},
 // the colour and shape of one boss for this frame. False when there is nothing to see
 bzPose(b,dt){const c=this.bz,T=c.T,cam=this.camera.position,dk=c.dkK||0,kk=b.k==='doom'||b.dm?'doom':b.k,Hw=WHO[kk],fx=this.fx;
  if(!b.g){const g=b.g=new THREE.Group(),m=b.m=crispMat(A.tex(Hw[3])),p=b.p=new THREE.Mesh(new THREE.PlaneGeometry(1,1,2,10),m);p.geometry.translate(0,.5,0);p.layers.set(1);g.add(p);this.dynamic.add(g);b.bx=b.x;b.bz=b.z;b.fc=1;b.v={vx:0,vz:0,vy:0,py:b.y,sq:0,sv:0,st:0,pk:0,air:0,ph:0,ln:0,bd:0,fd:1,kick:0,cr:0,h:[.95,.42,-.5,-.9,.36],x:0,z:0,y:0,H:1,W:1}}
  const v=b.v;b.fl=Math.max(0,(b.fl||0)-dt);if(b.hide){b.g.visible=false;return false}
  const s3=b.k==='doom'&&c.s3p,x=v.x=s3?s3[0]:b.x,z=v.z=s3?s3[1]:b.z,dx=cam.x-x,dz=cam.z-z,a=Math.atan2(dx,dz),rx=Math.cos(a),rz=-Math.sin(a),fight=c.st==='fight';
  // how fast he is, smoothed. A blink or a new fight does not count
  if(dt>.004){const k=1-Math.exp(-16*dt),jx=(x-b.bx)/dt,jz=(z-b.bz)/dt,tp=Math.hypot(x-b.bx,z-b.bz)>4;v.vx=lerp(v.vx,tp?0:jx,k);v.vz=lerp(v.vz,tp?0:jz,k);v.vy=(b.y-v.py)/dt;b.bx=x;b.bz=z;v.py=b.y}
  const spd=Math.hypot(v.vx,v.vz),ms=clamp((v.vx*rx+v.vz*rz)/Math.max(4,spd),-1,1);if(b.rc>0)b.rc=Math.max(0,b.rc-dt*7);v.kick=Math.max(0,v.kick-dt*7);
  const ac=c.st==='cut'?b.ac:b.dn,nm=ac&&ac.img||(kk==='fung'?'fung'+Math.min(2,b.ph):kk==='doom'?'doom'+((T*2.5|0)%2):Hw[3]),sc=(b.scl||1)*(ac?ac.sc:1);b.m.map=A.tex(nm);const H=b.h*sc,W=H*A.ratio(nm),side=Math.sin(b.yaw)*rx+Math.cos(b.yaw)*rz;if(Math.abs(side)>.25)b.fc=side>0?1:-1;const fc=b.fc;
  const hov=kk==='will'||kk==='jackson'||b.k==='mason'||kk==='doom',down=!ac&&(b.dead||b.fall||b.hp<=0),talk=c.st==='dlg'&&c.dlg&&c.dlg.t>0&&this.bzWho(c.dlg.L[c.dlg.i][0])===b.k,roll=kk==='bao'&&b.aux===1,enc=c.st==='enc',big=c.bgp&&T<c.bgp.end&&(fight||enc&&c.bgp.k==='lastnote')&&!down?c.bgp:null,mv=!big&&c.mvp&&c.mvp.b===b.k&&T<c.mvp.end&&fight&&!down?c.mvp:null;
  let spin=b.sp0||0;if(roll)spin=-T*13*fc;
  if(!down)b.dnT=0;
  // ---- what he is doing
  const stun=!down&&!ac&&(b.sm===3||b.brk>T),open=!down&&!stun&&b.rest>T&&fight,wind=b.sm===2&&!open&&!stun,slide=!hov&&kk==='fella'&&spd>17&&b.y<.4&&fight,wrun=kk==='ucg'&&c.ai===1&&spd>11&&spd<25&&Math.abs(z)>c.arena.hz-3.2&&fight,run=!hov&&!slide&&spd>3&&b.y<.5,air=!hov&&b.y>.3,dash=kk==='ucg'&&!wrun&&!b.aux&&spd>25&&fight,mo=(big||mv)&&!stun&&!open?act((big||mv).k,T-(big||mv).t,(big||mv).z,c.B.indexOf(b),b,T,air||hov&&!!b.jx,spd>1?ms:0,big||mv):null,mp=mo&&mo.p;
  const ps=ac&&ac.ps?ac.ps:stun?'stun':open?'open':slide?'slide':wrun||b.gun&&!big?'shoot':dash?'dash':mp||(big?big.p:0)||(wind?'wind':air?'air':run?'run':b.pnt?'point':'idle');
  // ---- jumps: long while he flies, flat when he lands. The heavier he is, the more
  if(!hov&&!down&&(fight||enc&&big)){if(b.y>.12){v.air=1;v.pk=Math.max(v.pk,b.y)}else if(v.air){v.air=0;const hv=kk==='bao'?5.4:kk==='fung'?2.6:2.1;v.sv+=Math.min(9.5,2+v.pk*hv);if(v.pk>.35)this.bzLand(b,v.pk);v.pk=0}}
  const u=Math.min(dt,.034);v.sv+=(-200*v.sq-(kk==='fung'?11:15)*v.sv)*u;v.sq=clamp(v.sq+v.sv*u,-.2,.46);v.st=lerp(v.st,air?clamp(v.vy*(kk==='fung'?.02:.013),-.08,.24):0,1-Math.exp(-20*dt));
  v.ph+=spd*dt*(kk==='fella'?.85:1.05);const st=Math.sin(v.ph),rn=run||wrun?clamp(spd/8,0,1.2):0,bt=(c.st==='cut'?T:b.t)*5,br=Math.sin(b.t*3);
  let y=b.y+(hov||down?0:rn?Math.abs(st)*.42*rn:air||open||stun||slide?0:Math.abs(Math.sin(bt))*.1),sy=(1-v.sq+v.st)*(1-.03*br),sx=(1+v.sq*.78-v.st*.55)*(1+.03*br),rot=hov?Math.sin(bt)*.03:0,bend=0,lean=0,tr=1,tg=1,tb=1;
  if(rn){const k=Math.cos(v.ph*2)*.07*rn;sy*=1-k;sx*=1+k*.7;lean=-ms*(kk==='ucg'?.27:kk==='fella'?.2:kk==='zach'?.3:.14)*Math.min(1,rn);rot+=st*(kk==='fella'?.1:kk==='ucg'?.05:.04)*rn;bend=ms*fc*(kk==='zach'?.3:.16)*rn;const q=v.ph/PI|0;if(q!==v.fs){v.fs=q;if(fight&&kk!=='zach'||spd>10)fx.dust(x-v.vx*.04,OY+.1,z-v.vz*.04,kk==='fella'?4:3,1.6,kk==='fella'?'#c89468':undefined)}}
  if(slide){const m=Math.abs(ms);lean=1.12*Math.sign(ms||1)*m;sy*=1-.34*(1-m);sx*=1+.12*(1-m);bend=-.1;if(R()<dt*60){fx.dust(x,OY+.12,z,2,2.6,'#d09a6c');fx.puff(x-v.vx*.05,OY+.3,z-v.vz*.05,(R()-.5)*3,1.5+R()*2,(R()-.5)*3,'#d8a47c',.9,1.3,1.6,.5,.5,1)}}
  if(wind){const k=.5+.5*Math.sin(T*30);sx*=1.08+.04*k;sy*=.93;bend=-.1}
  // he is tired: bent over, heavy breath, the weapon lies on the floor, and an arrow says it is your turn
  if(open||stun){const q=.5+.5*Math.sin(T*(open?4.4:9)),l=(open?b.rest:Math.max(b.brk||0,b.stn||0,T+.5))-T,k=clamp(l*3,0,1);if(open){sy*=1-(.2+.05*q)*k;sx*=1+(.1+.05*q)*k;bend=(.3+.03*q)*k;rot-=.05*fc*k;tr=.86;tg=.95;tb=1.14;if(R()<dt*2.6)fx.puff(x+rx*fc*W*.42+Math.sin(a)*.6,OY+y+H*.42,z+rz*fc*W*.42+Math.cos(a)*.6,rx*fc*1.8,.5,rz*fc*1.8,'#ffffff',.7,.5,1.5,.5,0,1.5)}else{rot+=.13*Math.sin(T*7);sy*=.9;sx*=1.06;bend=.12*Math.sin(T*3.5)}
   if(c.B.length<3||stun){const o=OY+y+H*sy,ay=H*sy+y+1.25+.22*Math.sin(T*5),s=clamp(H/5.2,.6,1.1)*Math.min(1,l*4);this.bzM('arrow',x+Math.sin(a)*.3,ay,z+Math.cos(a)*.3,a+.35*Math.sin(T*2.4),s*.95);void o}
   if(open)for(let i=0;i<4;i++){const e=(T*1.1+i*.25)%1,w=i*1.7+(T*1.1+i*.25|0)*2.1,l2=W*.32+e*1.3,X=Math.sin(w)*l2;this.bzM('drop',x+rx*X+Math.sin(a)*.5,y+H*sy*.86+e*1.6-e*e*3.4,z+rz*X+Math.cos(a)*.5,a,1.15*Math.min(1,e*6)*(1-e*.4),undefined,undefined,0,-Math.sin(w)*.6)}
   else for(let i=0;i<4;i++){const w=T*4+i*PI/2;this.bzM('star',x+Math.sin(w)*W*.55,y+H*sy+.25+.12*Math.sin(w*2),z+Math.cos(w)*W*.55,a+T*3,1)}}
  if(talk){const k=Math.abs(Math.sin(T*13));sy*=1+.07*k;sx*=1-.04*k}
  // ---- the big moments
  if(big){const t=T-big.t,k=big.k;if(k==='feast'){sx*=1+.03*Math.sin(T*22);sy*=1+.06*Math.abs(Math.sin(T*4));if(R()<dt*14)fx.puff(x+(R()-.5)*W*.5,OY+y+H,z,(R()-.5)*2,3+R()*2,(R()-.5)*2,'#fff4e4',1.1,1.1,1.6,.5,0,.6)}else if(k==='hightide'){bend=.16*Math.sin(t*2.1);rot+=.08*Math.sin(t*2.1);this.bzPut('bubble',x,OY+Math.max(1,y-.2),z,3.6+.15*Math.sin(t*3),0)}else if(k==='giant'){rot+=.05*Math.sin(t*3);bend=.08*Math.sin(t*3)}else if(k==='rushh'){bend=-.08;rot+=.03*Math.sin(t*8)}else if(k==='grand')bend=-.1+.05*Math.sin(t*4)}
  if(mo){bend+=mo.bd;rot+=mo.r*(big&&big.k!=='lastsong'||hov?1:fc);sx*=mo.sx;sy*=mo.sy}
  // UnCoolguy16 runs at you: nose down, long, the gun behind him, and the floor smokes
  if(dash){lean=-ms*.52;const m=Math.abs(ms);sx*=1+.13*m-.05*(1-m);sy*=1-.1*m-.14*(1-m);bend=.24*ms*fc;if(R()<dt*40)fx.puff(x-v.vx*.05,OY+.35,z-v.vz*.05,(R()-.5)*3,1.2+R()*1.4,(R()-.5)*3,'#a86a68',.7,1.1,1.6,.45,0,1)}
  v.ln=lerp(v.ln,lean,1-Math.exp(-(slide?26:12)*dt));v.bd=lerp(v.bd,bend,1-Math.exp(-13*dt));rot+=v.ln;if(slide)y+=Math.abs(Math.sin(v.ln))*W*.4;
  // ---- a cutscene says how he stands (rushstage.js). Who is down lies on the floor and stays there: turned round his middle, and as high as he is thick, so that he never sinks in
  let al=1,lie=0;if(ac){rot=ac.r+(hov?rot*ac.id:0)+(rn&&ac.r===0?v.ln:0);y=b.y+(y-b.y)*ac.id;sy=lerp(1-v.sq,sy,ac.id)*ac.sy;sx=lerp(1,sx,ac.id)*ac.sx;v.bd=ac.bd+(rn?v.bd*.5:0);tr=ac.tr;tg=ac.tg;tb=ac.tb;lie=1;y+=ac.lift||0}else if(down){const k=b.dead?ezq(T-b.dead):b.fall||ezq(T-(b.dnT||(b.dnT=T)));rot=1.5*k*fc;y=Math.max(0,b.y);sy=1+.02*br;sx=1;lie=1}
  // ---- right between the camera and you he becomes a ghost, so that he never hides you
  const me=this.me,mx=me.pos.x-cam.x,mz=me.pos.z-cam.z,ml=Math.hypot(mx,mz)||1,dl=-(dx*mx+dz*mz)/ml,off=Math.abs(dx*mz-dz*mx)/ml;v.fd=lerp(v.fd,this.bzFree()&&!down&&!me.knocked&&dl<ml-.4&&off<W*.55*clamp(dl/ml,.2,1)+1||this.bzFree()&&!down&&dl>-W&&dl<Math.min(4.5,ml-.4)&&off<W*.5+2.5+Math.max(0,dl)*.5?b.sm===2?.4:.11:1,1-Math.exp(-(dl<8.5?40:12)*dt));al*=v.fd>.97?1:v.fd;
  const gx=x+(b.rcx||0)*(b.rc||0),gz=z+(b.rcz||0)*(b.rc||0);b.g.position.set(gx,OY,gz);b.p.rotation.set(0,a,0);b.p.rotateZ(rot+spin);const sn=Math.sin(rot+spin),cs=Math.cos(rot+spin);const hc=spin?H*.5:lie?H*sy*.5:0,up=spin||!lie?hc:Math.abs(cs)*hc+Math.abs(sn)*W*sx*(LF[kk]||.42),px=sn*hc,py=y+up-cs*hc;b.p.position.set(px*Math.cos(a),py,-px*Math.sin(a));b.p.scale.set(W*sx*fc,H*sy,1);b.m.jelly(down||spin&&!ac?0:v.bd,0);b.m.opacity=al;b.g.visible=al>.02;
  const D1=1-.86*dk*(ac?1-ac.lit:1),calm=this.bzCalm();if(b.sil)b.m.color.setRGB(.012,.004,.012);else if(b.fl>0){const k=calm?1.25:2;b.m.color.setRGB(k,k,k)}else if(!ac&&!open&&(c.lone&&b.hp>0||b.ph===2))b.m.color.setRGB(1.15*D1,(calm?.86:.86+.1*Math.sin(T*8))*D1,.86*D1);else b.m.color.setRGB(D1*tr,D1*tg,D1*tb);
  // a soft shadow under his feet. It gets smaller and stays on the floor while he flies, so you see where he comes down
  if(!b.sil&&al>.2){const k=clamp(1-b.y*.1,.45,1)*sc*(1+v.sq*.5);this.bzShad(x,z,clamp(W*.5,1.3,2.6)*k)}
  v.a=a;v.y=y;v.H=H;v.W=W;
  // ---- the light behind him, and the sparks that come off him. Weaker when the camera is close
  if(ac?ac.gl>0&&!b.sil:!down&&!b.sil){const near=clamp((Math.hypot(dx,dz)-3)/9,.12,1),k=(ac?ac.gl:open?.16:.34)*near*v.fd;this.bzGl(x-Math.sin(a)*1.1,y+H*.5,z-Math.cos(a)*1.1,H*.82,Hw[1],k*(1-dk*.7));if(!open&&(!ac||ac.gl>.4)&&R()<dt*(b.ph===2?20:10)){const q=R()*TAU;fx.emit(x+Math.sin(q)*W*.55,OY+y+R()*H*.8,z+Math.cos(q)*W*.55,Math.sin(q)*1.3,1.4+R(),Math.cos(q)*1.3,Hw[R()<.6?1:2],.8,-.5,.3)}}
  // ---- his hands and what he holds
  const Ho=HOLD[kk],P=POSE[ps]||POSE.idle,k=1-Math.exp(-(slide||ps==='shoot'?24:13)*dt),h=v.h;for(let i=0;i<5;i++)h[i]=lerp(h[i],i===2&&kk==='ucg'?GUN[ps]||0:i===1&&ps==='open'&&(kk==='ucg'||kk==='fung')?(kk==='ucg'?.26:.17):P[i],k);
  if(!Ho||!b.g.visible||v.fd<.72||(ac?ac.noh:down)||b.sil||spin||c.st==='sel'||c.ult)return true;
  // a place on his body, after he is squashed, bent and turned
  const ft=.45,at=(u0,v0)=>{const lx=(u0*.5+v.bd*Math.min(1.2,v0)**2)*W*sx*fc,ly=v0*H*sy,X=lx*cs-ly*sn;P0.set(gx+rx*(px+X)+Math.sin(a)*ft,OY+py+lx*sn+ly*cs,gz+rz*(px+X)+Math.cos(a)*ft);return P0},sw=run?st*.07:0,shk=wind||big?Math.sin(T*(wind?26:9))*(wind?.12:.06):0,hs=sc*(kk==='darrel'?1.5:1.15);
  const pipe=kk==='ucg'&&b.aux,bat=kk==='fella'&&b.aux>0;
  if(pipe||bat){const q=pipe?b.yaw:b.yaw+1.25-2.5*b.aux,l=pipe?3.95:1,yy=pipe?1.7:2.05,X=Math.sin(q),Z=Math.cos(q);if(pipe){this.bzMdir('pipe',x+X*l,yy,z+Z*l,X,.02,Z,1);this.bzMdir('fist',x+X*1.5,yy,z+Z*1.5,0,1,0,1.3,0,Ho[2]);this.bzMdir('fist',x+X*2.2,yy,z+Z*2.2,0,1,0,1.3,0,Ho[2])}else{this.bzMdir('bat',x+X*l,yy,z+Z*l,X,.06,Z,1.4,T*3);this.bzMdir('fist',x+X*1.1,yy,z+Z*1.1,0,1,0,1.25,0,Ho[2])}return true}
  if(Ho[0]){const p=at(h[0],h[1]+sw+(hov?.02*Math.sin(b.t*2.6):0)),X=p.x,Y=p.y,Z=p.z,flip=fc<0?PI:0;let th=a+flip-.3*fc,rz2=h[2]+shk+(b.wsp||0)+(mo?mo.w:0)+(ac?ac.w+rot:0)+sw*1.5;
   if(kk==='ucg'){const w=wrun?(z>0?PI:0):b.yaw;th=a+flip+clamp(wrap(w-PI/2-a-flip),-.95,.95);rz2+=v.kick*.5}else if(big&&big.k==='giant')rz2+=Math.sin((T-big.t)*2.2)*.5;else if(big&&big.k==='feast')rz2+=Math.sin(T*9)*.35;
   if(!run&&ps==='idle'&&!mo)rz2+=Math.sin(b.t*2)*.08;
   Mx.compose(P0.set(X,Y,Z),Q.setFromEuler(E0.set(0,th,rz2,'YXZ')),S0.setScalar(Ho[1]*sc));this.bzMx(Ho[0],Mx);this.bzM('fist',X+Math.sin(a)*.12,Y-OY,Z+Math.cos(a)*.12,a+flip,hs,undefined,undefined,0,h[2]*.5,Ho[2])}
  if(Ho[3]){const p=at(h[3],h[4]-sw+.02*br);this.bzM('fist',p.x,p.y-OY,p.z,a+(fc<0?0:PI),hs,undefined,undefined,0,.3,Ho[2]);if(!Ho[0]){const q=at(-h[3],h[4]+sw+.02*br);this.bzM('fist',q.x,q.y-OY,q.z,a,hs,undefined,undefined,0,.3,Ho[2])}}
  return true},
 // he comes down: dust, a thud, a ring of crumbs, and the floor shakes when he is close. Only looks
 bzLand(b,pk){const big=b.k==='bao',l=Math.hypot(b.x-this.me.pos.x,b.z-this.me.pos.z),n=big?10:pk>1?7:4;for(let i=0;i<n;i++){const a=i*TAU/n+R()*.3;this.fx.puff(b.x+Math.sin(a)*1.1,OY+.15,b.z+Math.cos(a)*1.1,Math.sin(a)*(big?6:4),.5+R()*.7,Math.cos(a)*(big?6:4),b.k==='fung'?'#8fd8d8':'#b8a890',.5+R()*.25,big?1.1:.8,1.5,.5,0,2.6)}if(b.k==='bao'||b.k==='fung')this.audio.play(big?'slam':'bounce',{x:b.x,y:OY+1,z:b.z},big?.45:.5);if(big&&l<14)this.view.shake=Math.max(this.view.shake,.28*(1-l/14))},
};
