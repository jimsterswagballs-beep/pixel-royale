// v109: films for the end (and one for the start) of a match, on the film stage. victory.js runs them like the victory scenes; filmPlay(id,...) starts one.
//  fn_ar fn_smg fn_sg fn_sn fn_pi fn_ex fn_melee fn_fun   the last elimination, one film for each kind of weapon. ents = [who did it, who it happened to]
//  vc_cards   Wild Cards: the winner's cards fly out, circle, and build a giant picture of the winner
//  vc_rumble  Team Rumble: both teams charge, and it freezes on the best player
//  vc_squad   duos, trios, squads: everybody arrives with their own emote
//  in_dead    Dead Air: a cosy old programme, the bus that is watching it, and one person who sits in the wrong seat (v9.0, no monster in it)
import * as THREE from 'three';
import {clamp,lerp,sm,seg,out,inn,V,TAU} from './film.js';
import {put} from './cutset.js';
import {charTex,artKey} from './shared.js';
import {solidOf,solid,dark} from './finisher.js';
import {EMOTE_BY,EMOTE_LIST,COS_KINDS} from './emote.js';
import {cosEmoteAnim} from './cosmetics.js';
import {CARDS,BY,RAR} from './rogue.js';
import {programme,placeCard,artClear} from './deadart.js';
import {bakeGroup} from './bake.js';
import {synth} from './voice.js';
const R=Math.random,LM=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o)),BM=(c,k=1,o)=>new THREE.MeshBasicMaterial(Object.assign({color:new THREE.Color(c).multiplyScalar(k)},o)),B=(x,y,z)=>new THREE.BoxGeometry(x,y,z),C=(a,b,h,n=14)=>new THREE.CylinderGeometry(a,b,h,n),S=(r,a=16,b=12)=>new THREE.SphereGeometry(r,a,b);
export const LEN_END={fn_ar:3.1,fn_smg:3.1,fn_sg:3.0,fn_sn:3.6,fn_pi:3.5,fn_ex:3.3,fn_melee:3.1,fn_fun:3.5,vc_cards:8.8,vc_rumble:8.2,vc_squad:9.6,in_dead:11.8,dd_caught:6.6,dd_dawn:9.4};
// which film belongs to a weapon
export const finKind=d=>!d?null:d.duel?null:d.melee?'fn_melee':d.t==='sn'?'fn_sn':d.t==='sg'?'fn_sg':d.t==='smg'?'fn_smg':d.t==='ex'?'fn_ex':d.t==='pi'?'fn_pi':d.t==='ar'&&!d.laser?'fn_ar':'fn_fun';
const other={'#ffe100':'#ffffff','#62ccff':'#1f6bff','#b48cff':'#ff5ad0','#ff8a2b':'#ffd23d','#3fd35f':'#c8ff3a','#ff3b30':'#ff9a3a','#2f7dff':'#4fe0ff','#ffc988':'#ff7a6a'};
// ---------------------------------------------------------------- helpers for the finishers
const cols=F=>{F.ca=solidOf(F.W[0].e);F.cb=solidOf(F.W[1].e);if(F.ca===F.cb)F.cb=other[F.cb]||'#ffffff'};
const flat=(F,bg)=>{dark(F,1,bg);F.P.uBloom.value=.3;F.P.uCA.value=0;F.P.uSat.value=1;F.lit=[0,0,0]};
const paintBoth=(F,a='',b='')=>{solid(F.W[0],a||F.ca);solid(F.W[1],b||F.cb);F.W[0].solid=F.W[0].sol?F.W[0].solC:null;F.W[1].solid=F.W[1].sol?F.W[1].solC:null};
const plain=F=>{for(const a of F.W){solid(a);a.solid=null}dark(F,0)};
const tag=(F,word)=>{const d=F.vd,w=F.say('<b></b><small></small>','ti');w.style.cssText=`--y:13vh;--c:${F.ca};--c2:#ffffff;--c3:${F.ca}`;w.firstChild.textContent=word;w.lastChild.textContent=(d.ents[0].name||'?')+' eliminated '+(d.ents[1].name||'?')};
const breakUp=(F,x,y,z,n=110,s=12)=>{for(let i=0;i<(F.lo?n*.4:n);i++){const a=R()*TAU,q=3+R()*s;F.fx.emit(x+(R()-.5)*1.2,y+(R()-.5)*1.7,z+(R()-.5)*.4,Math.cos(a)*q,1+R()*9,Math.sin(a)*q*.6,R()<.7?F.cb:'#ffffff',.9+R()*.8,12,.13+R()*.16,-.05,.4,1)}};
const gun=(F,a)=>{F.weapon(a,a.e);a.arm.visible=true};
const muz=(F,x,y,z,k=1)=>{F.fx.burst(x,y,z,12*k,7*k,'#ffe28a',.16,0);F.fx.burst(x,y,z,6*k,4*k,'#ffffff',.1,0);F.pt.position.set(x,y,z+1);F.pt.color.set('#ffd890');F.ptK=60*k};
const steps0=F=>F.app.audio;
// how somebody dances: the numbers of their own emote where it is one the film can show, a hop when it is not
export function pose(a,id,t){const d=EMOTE_BY[id],q={py:0,rz:0,sx:1,sy:1,px:0};a.sy=a.sx=1;
 if(!d||d.kind==='hop'){q.py=Math.abs(Math.sin(t*5.5))*.7;q.rz=Math.sin(t*5.5)*.12}else if(d.kind==='dab'){const k=Math.min(1,(t%1.6)/.22);q.rz=-.5*k;q.px=-.2*k}else if(d.kind==='floss'){q.px=Math.sin(t*9)*.3;q.rz=Math.sin(t*9)*.24;q.py=Math.abs(Math.sin(t*9))*.12}
 else if(d.kind==='jacks'){const s=Math.abs(Math.sin(t*6));q.py=s*.55;q.sx=1+.22*s}else if(d.kind==='rich'){q.rz=Math.sin(t*3)*.14;q.py=Math.abs(Math.sin(t*6))*.12}else if(d.kind==='surf'){q.rz=Math.sin(t*3)*.3;q.px=Math.sin(t*1.5)*.5}
 else if(COS_KINDS.has(d.kind))try{cosEmoteAnim(d,t,q)}catch(e){}else{q.px=Math.sin(t*3.1)*.5;q.rz=Math.cos(t*3.1)*.2;q.py=Math.abs(Math.sin(t*6.2))*.15}
 a.py=q.py||0;a.rz=q.rz||0;a.sx=q.sx||1;a.sy=q.sy||1;return q.px||0}
const emoOf=e=>e.lastEmo||e.cos&&e.cos.em||EMOTE_LIST[(e.id*7+3)%EMOTE_LIST.length].id;
// ---------------------------------------------------------------- sets
const CLOUD=c=>{const g=new THREE.Group(),m=LM(c,{flatShading:true});for(let i=0;i<9;i++){const o=put(g,new THREE.IcosahedronGeometry(1.4+R()*1.2,1),m,(i-4)*1.5,Math.sin(i*2)*.6,R());o.scale.y=.7}return g};
function field(){const g=new THREE.Group();put(g,C(60,60,.4,48),LM('#7ec850'),0,-.2,0);for(let i=0;i<90;i++){const a=i*2.4,r=5+Math.sqrt(i/90)*40;const t=put(g,new THREE.ConeGeometry(.12,.7,4),LM(i%2?'#5fae3c':'#94d864'),Math.cos(a)*r,.3,Math.sin(a)*r)
  ;t.rotation.z=(R()-.5)*.5}for(let i=0;i<8;i++){const c=CLOUD('#ffffff');c.position.set((i-3.5)*17,11+(i%3)*4,-42-(i%2)*8);g.add(c)}for(const s of[-1,1]){const c=s<0?'#3f9dff':'#ff5a4a';for(let i=0;i<4;i++){put(g,C(.07,.07,5,6),LM('#ffffff'),s*(13+i*3),2.5,-6-i*2);put(g,B(1.9,1.1,.06),LM(c),s*(13+i*3)+1,4.4,-6-i*2)}}return g}
// cards for the Wild Cards film: every one a small canvas with the rarity colour and a bold shape
function cardTex(id){const c=BY.get(id)||CARDS[0],cv=document.createElement('canvas');cv.width=128;cv.height=180;const x=cv.getContext('2d'),col=RAR[c.r].c;x.fillStyle='#f7f9ff';x.fillRect(0,0,128,180);x.fillStyle=col;x.fillRect(8,8,112,164);const g=x.createLinearGradient(0,0,0,180);g.addColorStop(0,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(0,0,20,.35)');x.fillStyle=g;x.fillRect(8,8,112,164);x.fillStyle='#ffffff';x.font='900 19px Arial Black,Arial';x.textAlign='center';const w=c.n.split(' ');w.forEach((q,i)=>x.fillText(q,64,128+i*22,104));x.beginPath();const n=[4,5,6,8,7][c.r];for(let k=0;k<n*2;k++){const a=k*Math.PI/n-Math.PI/2,r=k%2?17:38;x.lineTo(64+Math.cos(a)*r,62+Math.sin(a)*r)}x.closePath();x.fill();const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t}
function deck(ids){const g=new THREE.Group();g.userData.c=ids.map(id=>put(g,new THREE.PlaneGeometry(1,1.4),new THREE.MeshBasicMaterial({map:cardTex(id),side:THREE.DoubleSide})));return g}
// the winner's picture as a grid of little cards
function mosaic(e){const im=charTex(artKey(e.char,e.cos),'front').image,N=34,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});if(im&&im.width){const s=Math.min(N/im.width,N/im.height);x.drawImage(im,(N-im.width*s)/2,N-im.height*s,im.width*s,im.height*s)}else{x.fillStyle=solidOf(e);x.fillRect(4,4,N-8,N-8)}
 const d=x.getImageData(0,0,N,N).data,L=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=(j*N+i)*4;if(d[o+3]>90)L.push([(i-N/2+.5)*.42,(N-j)*.42,d[o]/255,d[o+1]/255,d[o+2]/255])}
 const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(.37,.39),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),Math.max(1,L.length)),cc=new THREE.Color();L.forEach((q,i)=>m.setColorAt(i,cc.setRGB(q[2],q[3],q[4],THREE.SRGBColorSpace)));m.frustumCulled=false;m.userData.L=L.map(q=>({x:q[0],y:q[1],a:R()*TAU,r:4+R()*7,h:R()*12,d:R(),s:(R()-.5)*14}));return m}
const mt=new THREE.Matrix4(),qt=new THREE.Quaternion(),eu=new THREE.Euler(),sv=V(1,1,1),pv=V(0,0,0);
const flyIn=(m,k,t)=>{const L=m.userData.L;for(let i=0;i<L.length;i++){const q=L[i],u=sm(clamp((k*1.5-q.d*.5),0,1)),a=q.a+t*1.7*(1-u*.8),w=1-u;pv.set(lerp(Math.cos(a)*q.r,q.x,u),lerp(q.h+1,q.y,u),lerp(Math.sin(a)*q.r,-7,u));eu.set(w*q.s,w*q.s*.7+Math.sin(t*3+q.x*.6)*.10*u,w*q.a);m.setMatrixAt(i,mt.compose(pv,qt.setFromEuler(eu),sv))}m.instanceMatrix.needsUpdate=true};

export function endings({title,crownAt,mates}){
 const lt=(F,t)=>t-F.vS.t,crowdOf=(F,i)=>{const E=F.vd.crowd,e=E[i];if(!e)return null;const a=F.who('c'+i,e,1);a.arm.visible=false;a.solid=null;return a};
 const last=(F,w)=>{plain(F);F.reset('gold');F.flash(1);F.snd('dlFinal',.9);tag(F,w)};
 // the end of every finisher: whoever did it, alone, in colour
 const outro=(w,fn)=>({in(F){last(F,w);F.U.uMoonR.value=.3;F.U.uMoon.value.set(.15,.2,-1).normalize();F.sea.visible=true},run(F,t,u,dt){const a=F.W[0],k=sm(u);F.W[1].off2();gun(F,a);a.at(0,0,0);a.ground=0;a.view('side',1);a.arm.rotation.z=lerp(.2,.62,k);a.idle(t);if(fn)fn(F,a,u,t,dt);F.shot(lerp(1.5,-.8,k),lerp(.9,1.5,k),lerp(4.6,6.2,k),.2,1.35,0,46,lerp(-.05,.02,k))}});
 return{
 // ============================================================ rifle: a full burst, the picture flips with every round
 fn_ar:{S:[
  {t:0,in(F){F.reset('star');cols(F);flat(F,'#0a0a12');F.snd('swell',.5);F.n=0},
   run(F,t,u,dt){const a=F.W[0],b=F.W[1];gun(F,a);const go=t>.42,r=go?Math.floor((t-.42)/.085):-1,fl=go&&r%2===0;F.bgC.set(go?(fl?F.ca:'#0a0a12'):'#0a0a12');paintBoth(F,fl?'#0a0a12':F.ca,fl?'#ffffff':F.cb);a.at(-3,0,0);a.view('side',1);a.rz=-.05-(go?.05*(r%2):0);a.arm.rotation.z=.03+(go?.10*(r%2):0);b.at(2.4+(go?(t-.42)*.8:0),0,0);b.view('side',-1);b.rz=go?-.16-.12*(r%2):0;b.sx=go?1+.08*(r%2):1;if(go&&r>F.n){F.n=r;F.snd('ar',1);F.shake(.22);muz(F,-1.3,.85,.3,1.2);b.kick(r%2?4:-4);F.fx.burst(2.2,1,.4,8,7,F.cb,.4,6)}F.shot(lerp(-1.2,.5,sm(u)),1.2,lerp(7.6,6.6,u),lerp(-1,.4,sm(u)),1.2,0,40,lerp(.03,-.04,u))}},
  {t:1.55,in(F){F.bgC.set(F.ca);F.snd('dlCut',1);F.snd('boom',1);F.shake(.8);breakUp(F,3.3,1.1,0);F.fx.add.pts.visible=true;F.fx.burst(3.3,1.1,0,50,12,F.cb,.8,4)},
   run(F,t,u){const a=F.W[0];gun(F,a);paintBoth(F,'#0a0a12');a.at(-3,0,0);a.view('side',1);a.rz=-.05;F.W[1].off2();F.shot(.6,1.2,lerp(6.4,7.4,out(u)),.5,1.3,0,42,.04)}},
  Object.assign({t:1.95},outro('Eliminated'))]},
 // ============================================================ SMG: a circle run, too fast to follow
 fn_smg:{S:[
  {t:0,in(F){F.reset('blue');cols(F);F.sea.visible=true;F.U.uMoonR.value=.3;F.U.uMoon.value.set(0,.25,-1).normalize();F.P.uLines.value=.3;F.n=0;F.snd('dlWhoosh',1)},
   run(F,t,u,dt){const a=F.W[0],b=F.W[1],g=-2.4+u*TAU*2.1,r=lerp(5.2,3.2,u);gun(F,a);a.at(Math.sin(g)*r,0,Math.cos(g)*r*.75);F.face(a,Math.cos(g),-Math.sin(g));a.run(t,2.2,.8);a.arm.rotation.z=.05;a.glow=.4;b.at(0,0,0);F.face(b,Math.sin(g-.8),Math.cos(g-.8));b.rz=Math.sin(t*30)*.08;
    F.fx.puff(a.g.position.x,.2,a.g.position.z,0,.6,0,F.ca,.5,.4,1.6,.7,0,1);F.spray(a.g.position.x,a.g.position.z,2,4,0,'#dff4ff');const k=Math.floor(t/.075);if(k>F.n){F.n=k;F.snd('smg',.9);const p=a.g.position,o=V(p.x*.8,1,p.z*.8);F.fx.tracer(o,V((R()-.5)*.5,.6+R(),(R()-.5)*.5),'#ffe28a',.06,.12);muz(F,o.x,1,o.z,.5);b.kick(2);F.fx.burst(0,1,0,5,5,F.cb,.3,6)}
    F.P.uLines.value=.35;F.shot(Math.sin(g*.18)*2,lerp(2.2,1.4,u),lerp(9.4,7,u),0,1.1,0,50,Math.sin(t*3)*.07)}},
  {t:1.6,in(F){F.P.uLines.value=0;F.flash(.6);F.snd('dlClash',1);F.snd('skid',.8)},
   run(F,t,u,dt){const a=F.W[0],b=F.W[1],k=out(u);gun(F,a);a.at(lerp(-1,2.9,k),0,1.6);a.view('side',1);a.rz=lerp(-.5,.08,k);F.fx.puff(a.g.position.x-.4,.15,1.6,-3,.5,0,'#ffffff',.5,.5,1.8,.6*(1-u),0,1);b.at(-.9,0,0);b.view('side',-1);b.rz=u<.55?0:lerp(0,1.4,inn((u-.55)/.45));b.sy=u<.55?1+.03*Math.sin(t*60):1;F.ev(.72,()=>{F.snd('boom',.8);breakUp(F,-.9,.8,0,80);F.shake(.6);b.off2()});if(u>.72)b.off2();F.shot(lerp(.4,1,k),.8,lerp(5.6,6,k),.8,1.2,0,48,.03)}},
  Object.assign({t:2.3},outro('Too quick'))]},
 // ============================================================ shotgun: one shot, and the loser hits the lens
 fn_sg:{S:[
  {t:0,in(F){F.reset('red');cols(F);flat(F,'#12060a');F.snd('heart',1.3)},
   run(F,t,u){const a=F.W[0],b=F.W[1];gun(F,a);paintBoth(F);a.at(-1.15,0,0);a.view('side',1);a.arm.rotation.z=lerp(-.7,.05,out(u*1.5));b.at(1.3,0,0);b.view('side',-1);b.rz=.06*Math.sin(t*34)*u;F.ev(.35,()=>F.snd('reload',1));F.ev(.75,()=>F.snd('heart',1.5));F.shot(.1,1.2,lerp(5.2,4,sm(u)),.1,1.15,0,40,0)}},
  {t:.85,in(F){F.bgC.set('#ffffff');F.snd('sg',1.4);F.snd('expl',1);F.shake(1);F.n=0},
   run(F,t,u,dt){const a=F.W[0],b=F.W[1];gun(F,a);const k=inn(u);F.bgC.set(u<.12?'#ffffff':F.ca);paintBoth(F,'#12060a',u<.12?'#12060a':F.cb);a.at(-1.6,0,-.4);a.view('side',1);a.rz=.22*(1-u);a.arm.rotation.z=.5*(1-u);b.at(lerp(1.3,.05,k),lerp(0,.62,k),lerp(0,4.7,k));b.view('front',1);b.rz=k*TAU*1.5;F.shot(.1,1.6,6.1,.1,1.5,0,46,0);F.P.uRad.value=.2;F.radK=.2}},
  {t:1.35,in(F){F.snd('slam',1.4);F.snd('splat',1);F.shake(1);F.P.uRad.value=0;F.W[1].kick(14);cracks(F)},
   run(F,t,u,dt){const b=F.W[1];F.W[0].off2();F.bgC.set(F.ca);paintBoth(F);const s=u<.5?0:inn((u-.5)*2);b.at(.05,.62-s*3,4.75);b.view('front',1);b.rz=.12;b.sx=1.25;b.sy=.92;F.shot(.1,1.6,6.1,.1,1.5,0,46,0);F.ev(.5,()=>F.snd('drip',.8))}},
  Object.assign({t:2.05},outro('Point blank'))]},
 // ============================================================ sniper: the bullet's own journey
 fn_sn:{S:[
  {t:0,in(F){F.reset('gold');cols(F);F.sea.visible=false;F.obj('field',field);F.snd('heart',1.2);F.U.uMoonR.value=.2;F.U.uMoon.value.set(-.5,.2,-1).normalize();scope(F,1)},
   run(F,t,u){const b=F.W[1];F.W[0].off2();b.at(Math.sin(t*1.7)*.5,0,-14);b.view('side',1);b.run(t*.5,.7,.4);b.ground=0;F.shot(Math.sin(t*2.1)*.16,1.3+Math.sin(t*2.9)*.08,7,Math.sin(t*1.7)*.5+Math.sin(t*2.6)*.10,1.05+Math.cos(t*2.2)*.08,-14,lerp(16,9,sm(u)));F.ev(.6,()=>F.snd('heart',1.4))}},
  {t:.95,in(F){F.hush();F.snd('sn',1.4);F.flash(.6);F.bu=F.obj('bullet',()=>{const g=new THREE.Group();put(g,new THREE.CapsuleGeometry(.09,.32,6,14),BM('#ffd27a',1.5),0,0,0,0,0,Math.PI/2);put(g,C(.02,.10,3,10),BM('#ffffff',1,{transparent:true,opacity:.35}),-1.8,0,0,0,0,Math.PI/2);return g});F.P.uLines.value=.6},
   run(F,t,u,dt){const b=F.W[1],x=lerp(-40,-.9,u<.8?u*1.12:.896+(u-.8)*.5);F.W[0].off2();F.bu.visible=true;F.bu.position.set(x,1.1,0);F.bu.rotation.x=t*30;b.at(0,0,0);b.view('side',-1);b.ground=0;F.P.uLines.value=.5;F.fx.emit(x-.6,1.1,0,-6,(R()-.5),(R()-.5),'#fff0c8',.4,0,.12,.3,0,.8);F.shot(x-1.9,1.35+.1*Math.sin(t*9),lerp(2.8,1.7,u),x+1.6,1.1,0,lerp(70,54,u),lerp(.12,-.05,u))}},
  {t:2.05,in(F){F.P.uLines.value=0;flat(F,'#ffffff');if(F.bu)F.bu.visible=false;F.C.field.visible=false;F.snd('dlFinal',1);F.snd('boom',1);F.shake(.9);F.fx.add.pts.visible=true},
   run(F,t,u){const b=F.W[1];F.W[0].off2();F.bgC.set(u<.3?'#ffffff':F.ca);paintBoth(F,'','#0a0a12');b.at(0,0,0);b.view('side',-1);b.rz=-.12;F.P.uAng.value=.02;F.P.uSplit.value=u>.3?.02+.16*inn((u-.3)/.7):0;F.P.uLine.value=u<.3?1:0;F.shot(0,1.1,5,0,1.1,0,40)}},
  Object.assign({t:2.6},outro('Long shot',(F)=>{F.P.uSplit.value=0;F.P.uLine.value=0;F.P.uAng.value=-.32}))]},
 // ============================================================ pistol: back to back, ten paces, one is faster
 fn_pi:{S:[
  {t:0,in(F){F.reset('gold');cols(F);dark(F,1,'#ff9a3a');F.lit=[0,0,0];F.sun=F.obj('fsun',()=>new THREE.Mesh(new THREE.CircleGeometry(3.4,48),BM('#fff0b8',1)));F.sun.visible=true;F.sun.position.set(0,2.2,-9);F.snd('bell',1);F.P.uBloom.value=.35},
   run(F,t,u){const a=F.W[0],b=F.W[1],k=u,s=k*4*Math.PI;F.sun.visible=true;paintBoth(F,'#1a0a14','#1a0a14');a.at(lerp(-.55,-3.4,k),0,0);a.view('side',-1);b.at(lerp(.55,3.4,k),0,0);b.view('side',1);for(const q of[a,b]){q.py=Math.abs(Math.sin(s/2))*.12;q.rz=Math.sin(s/2)*.05}for(const x of[.22,.47,.72,.96])F.ev(x,()=>F.snd('step',2.4));F.shot(0,.7,lerp(8.2,9.6,k),0,1.5,0,46)}},
  {t:1.5,in(F){F.sun.visible=true;F.snd('heart',1.5)},
   run(F,t,u){const a=F.W[0],b=F.W[1];gun(F,a);F.sun.visible=true;paintBoth(F,'#1a0a14','#1a0a14');const q=out(seg(u,.42,.6));a.at(-3.4,0,0);a.view('side',1);a.arm.rotation.z=lerp(-1.5,.04,q);a.rz=-.08*q;b.at(3.4,0,0);b.view('side',u<.55?1:-1);F.ev(.62,()=>{F.snd('pi',1.5);F.snd('dlClash',.6);F.bgC.set('#ffffff');F.shake(.6);b.kick(-6)});if(u>.72)F.bgC.set('#ff9a3a');F.shot(0,.7,9.6,0,1.5,0,lerp(46,42,u))}},
  {t:2.15,in(F){F.sun.visible=true},run(F,t,u){const a=F.W[0],b=F.W[1];gun(F,a);F.sun.visible=true;paintBoth(F,'#1a0a14','#1a0a14');a.at(-3.4,0,0);a.view('side',1);a.arm.rotation.z=lerp(.04,.7,sm(u));b.at(3.4,0,0);b.view('side',-1);b.rz=-1.5*inn(clamp(u*1.25,0,1));F.ev(.8,()=>{F.snd('land',1.4);F.shake(.3);F.fx.smoke.pts.visible=true});F.shot(lerp(0,-.6,u),.7,lerp(9.6,8.2,u),lerp(0,-.8,u),1.5,0,42)}},
  Object.assign({t:2.8},outro('Fastest draw',F=>{if(F.sun)F.sun.visible=false}))]},
 // ============================================================ explosives: never look back
 fn_ex:{S:[
  {t:0,in(F){F.reset('red');cols(F);F.sea.visible=false;F.obj('field',field);F.snd('launch',.7);F.bang1=0},
   run(F,t,u,dt){const a=F.W[0],b=F.W[1];gun(F,a);a.at(-1.5,0,lerp(-1.5,2.2,u));a.view('front',1);a.arm.rotation.z=-1.1;a.ground=0;const s=t*6;a.py=Math.abs(Math.sin(s))*.13;a.rz=Math.sin(s)*.05;b.at(1.9,0,-13);b.view('front',1);b.ground=0;b.py=Math.abs(Math.sin(t*16))*.35;b.rz=Math.sin(t*16)*.2;
    F.ev(.42,()=>{F.snd('expl',1.4);F.snd('boom',1.2);F.shake(.8);F.flash(.45,'#ffd08a');F.bang1=1});if(u>.42){const k=(u-.42)/.58;b.at(lerp(1.9,4.6,k),Math.sin(k*2.4)*8.5,-13+k*3);b.rz=k*17;b.ground=0;a.glow=.1;for(let i=0;i<(F.lo?5:10);i++){const g=R()*TAU,q=R()*4;F.fx.puff(1.9+Math.cos(g)*q,R()*(2+k*8),-14+Math.sin(g)*q,Math.cos(g)*4,3+R()*6,0,R()<.5?'#ff9a3a':R()<.5?'#ffdd7a':'#5a4648',.9,2.6,5.4,.95,-1,1);F.fx.emit(1.9,1,-13,(R()-.5)*22,R()*19,(R()-.5)*8,'#ffc46a',1.2,14,.2,0,.2,1)}F.pt.position.set(1.9,4,-8);F.pt.color.set('#ff9a4a');F.ptK=160}F.shot(lerp(-1.1,-.5,u),lerp(.6,.8,u),7,.3,lerp(1.7,2.1,u),0,52,lerp(.05,-.02,u))}},
  {t:2.2,in(F){last(F,'Boom');F.obj('field',field);F.look('red');F.sea.visible=false;F.snd('land',1.2)},
   run(F,t,u,dt){const a=F.W[0],b=F.W[1],k=sm(u);gun(F,a);a.at(-.9,0,3);a.view('front',1);a.arm.rotation.z=-.4;a.idle(t);a.ground=0;const f=clamp(u/.35,0,1);if(f<1){b.at(2.4,lerp(9,0,f*f),-1);b.rz=t*14}else{b.at(2.4,0,-1);b.rz=1.45}b.ground=0;F.ev(.35,()=>{F.snd('slam',1);F.shake(.6);for(let i=0;i<14;i++)F.fx.puff(2.4,.3,-1,(R()-.5)*6,1.4,(R()-.5)*6,'#e8d8c8',1,.7,2.2,.8,0,1);a.kick(3)});F.pt.position.set(1.9,3,-6);F.pt.color.set('#ff7a3a');F.ptK=50;if(R()<dt*26)F.fx.puff(1.9+(R()-.5)*5,1+R()*3,-13,(R()-.5)*2,3+R()*3,0,R()<.4?'#ff9a3a':'#4a3a3c',1.6,2,5,.8,-.4,.6);if(R()<dt*50)F.fx.emit((R()-.5)*12,5+R()*3,-3+R()*4,0,-1.4,0,'#ffb46a',2,0,.09,.4,0,1);F.shot(lerp(-1.4,-.4,k),lerp(.8,1.2,k),lerp(6.8,8,k),.5,1.5,0,50,.02)}}]},
 // ============================================================ melee: three cuts, then nothing moves
 fn_melee:{S:[
  {t:0,in(F){F.reset('star');cols(F);flat(F,'#07060e');F.snd('swell',.7);F.n=0},
   run(F,t,u){const a=F.W[0],b=F.W[1];gun(F,a);const L=[.2,.52,.84],i=L.filter(q=>t>=q).length;paintBoth(F);b.at(0,0,0);b.view('side',i%2?-1:1);b.rz=i?.12*(i%2?1:-1)+.05*Math.sin(t*50):0;const q=i?clamp((t-L[i-1])/.2,0,1):0,from=i%2?-4:4,x=i?lerp(from,-from*.9,out(q)):-5;a.at(x,.1*i,.3);a.view('side',i%2?1:-1);a.rz=-.35;a.arm.rotation.z=lerp(2.1,-1,out(q));if(i>F.n){F.n=i;F.snd('sword',1.2);F.snd('dlClash',.8);F.shake(.5);b.kick(8);F.bgC.set([F.ca,'#ffffff',F.cb][i-1]);F.slash(V(0,1.2,.6),[.6,-2.4,1.4][i-1],5,i%2?F.ca:'#ffffff','#ffffff',.3,i%2?1:-1)}else if(q>.3)F.bgC.set('#07060e');F.shot(0,1.15,lerp(7.4,5.8,u),0,1.2,0,42,[0,.06,-.07,.03][i])}},
  {t:1.2,in(F){F.snd('dlSheath',1.2)},run(F,t,u){const a=F.W[0],b=F.W[1];gun(F,a);F.bgC.set('#07060e');paintBoth(F);a.at(2.6,0,.2);a.view('side',1);a.arm.rotation.z=lerp(-1,-2.3,sm(u));b.at(-1.4,0,0);b.view('side',-1);b.rz=0;F.P.uAng.value=.5;F.P.uLine.value=u>.72?inn((u-.72)/.28):0;F.shot(.5,1.1,lerp(6.8,6.2,u),.5,1.2,0,42)}},
  {t:1.8,in(F){F.P.uLine.value=0;F.snd('dlCut',1.4);F.snd('boom',1);F.shake(1);F.fx.add.pts.visible=true;breakUp(F,-1.4,1,0);F.bgC.set(F.cb)},run(F,t,u){const a=F.W[0];gun(F,a);paintBoth(F,'#07060e');F.W[1].off2();a.at(2.6,0,.2);a.view('side',1);a.arm.rotation.z=-2.3;F.shot(.5,1.1,lerp(6.2,7,out(u)),.5,1.2,0,42)}},
  Object.assign({t:2.1},outro('Clean cut',(F,a,u)=>{F.P.uAng.value=-.32;a.arm.rotation.z=lerp(-2.3,-1.2,sm(u))}))]},
 // ============================================================ the silly weapons: gone with a twinkle
 fn_fun:{S:[
  {t:0,in(F){F.reset('day');cols(F);F.sea.visible=false;F.obj('field',field);F.n=0;F.snd('bounce',1)},
   run(F,t,u,dt){const a=F.W[0],b=F.W[1];gun(F,a);a.at(-2.6,0,0);a.view('side',1);a.arm.rotation.z=.1+Math.abs(Math.sin(t*11))*.25;a.ground=0;const h=Math.abs(Math.sin(t*5.4)),n=Math.floor(t*5.4/Math.PI);if(n>F.n){F.n=n;F.snd('bounce',1);b.kick(9);F.fx.burst(1.9,.4,0,F.lo?8:20,6,['#ff5aa8','#ffd23d','#3fe0c0','#7ab8ff'][n%4],.7,5);F.shake(.15)}b.at(1.9,h*2.1,0);b.view('front',n%2?1:-1);b.ground=0;b.rz=Math.sin(t*5.4)*.7;F.fx.emit(-1.2,1,0,8+R()*3,1+R()*2,(R()-.5)*2,['#ff5aa8','#ffd23d','#3fe0c0','#7ab8ff'][R()*4|0],.5,3,.26,0,0,.9);F.shot(0,1.4,lerp(8.6,7.6,u),0,1.7,0,48,Math.sin(t*4)*.03)}},
  {t:1.45,in(F){F.snd('launch',1.2);F.snd('dlWhoosh',1);F.shake(.6);F.fx.burst(1.9,.6,0,50,10,'#ffffff',.6,4)},
   run(F,t,u,dt){const a=F.W[0],b=F.W[1],k=out(u);gun(F,a);a.at(-2.6,0,0);a.view('side',1);a.arm.rotation.z=.9;a.ground=0;const s=lerp(1,.03,k);b.at(lerp(1.9,8.6,k),lerp(1,15,k),lerp(0,-26,k));b.g.scale.setScalar(s);b.view('front',1);b.rz=t*24;b.ground=null;F.fx.puff(b.g.position.x,b.g.position.y+.6,b.g.position.z,0,0,0,'#ffffff',.9,.4*s+.12,1,.7,0,.6);F.ev(.86,()=>{F.snd('bell',1.3);F.st7=F.obj('twk',()=>{const g=new THREE.Group();for(const r of[0,Math.PI/2,Math.PI/4,-Math.PI/4]){const m=put(g,new THREE.PlaneGeometry(r%1.5707?1.4:3.4,.16),BM('#ffffff',2,{fog:false,side:THREE.DoubleSide}));m.rotation.z=r}return g});F.st7.position.set(8.6,15.4,-26)});if(F.st7&&u>.86){const q=(u-.86)/.14;b.off2();F.st7.visible=true;F.st7.scale.setScalar(Math.sin(q*Math.PI)*1.6);F.st7.rotation.z=q*1.5}F.shot(lerp(0,.8,k),lerp(1.4,1.1,k),7.8,lerp(0,2.2,k),lerp(1.7,4.4,k),0,54)}},
  Object.assign({t:2.6},outro('So long',F=>{if(F.st7)F.st7.visible=false}))]},
 // ============================================================ Wild Cards
 vc_cards:{tune:'moon',S:[
  {t:0,in(F){F.reset('space');F.sea.visible=true;F.SU.uAmp.value=.05;const e=F.W[0].e,own=Object.keys(e.rg||{}).filter(k=>BY.has(k)).slice(0,12);while(own.length<8)own.push(CARDS[(own.length*5+e.id)%CARDS.length].id);const key='deck'+own.join();if(F.dkK!==key){if(F.C[F.dkK]){F.C[F.dkK].visible=false}F.dkK=key}F.dk=F.obj(key,()=>deck(own));F.snd('swell',.8);F.flash(.6)},
   run(F,t,u,dt){const a=F.W[0],k=sm(u);a.at(0,0,0);a.view('front',1);a.idle(t);F.dk.visible=true;F.dk.userData.c.forEach((m,i,A)=>{const n=A.length,q=out(clamp(u*2.2-i*.07,0,1)),g=(i/n-.5)*2.5;m.position.set(Math.sin(g)*2.4*q,1.2+Math.cos(g)*1.5*q,.35-.02*i);m.rotation.set(0,0,-g*.75*q);m.scale.setScalar(.2+.62*q);F.ev(.05+i*.032,()=>F.snd('pick',.4))});mates(F,(m,s)=>{m.at(s*2.6,0,-1.6);m.view('front',1);m.idle(t+s)});F.lit=[1,1,1.1];F.shot(lerp(-1.2,.7,k),lerp(.7,1.1,k),lerp(5.4,6.6,k),0,1.6,0,48,lerp(-.05,.03,k))}},
  {t:2.0,in(F){F.snd('dlWhoosh',1);F.snd('launch',.6);const e=F.W[0].e,key='mos'+artKey(e.char,e.cos);for(const k in F.C)if(k.startsWith('mos'))F.C[k].visible=false;F.mo=F.obj(key,()=>mosaic(e));F.mo.visible=true},
   run(F,t,u,dt){const a=F.W[0];a.at(0,Math.sin(t*2)*.12+sm(u)*1.4,0);a.view('front',1);a.glow=.3;F.mo.visible=true;F.mo.position.set(0,0,0);flyIn(F.mo,0,t);F.dk.visible=true;F.dk.userData.c.forEach((m,i,A)=>{const g=i/A.length*TAU+t*3.2,r=lerp(1.6,5,sm(u));m.position.set(Math.sin(g)*r,1.4+Math.sin(g*2+t)*.7+u*2,Math.cos(g)*r);m.rotation.set(.2,g,.2);m.scale.setScalar(.8)});mates(F,(m,s)=>{m.at(s*2.6,0,-1.6);m.view('front',1);m.idle(t+s)});const g=u*2.2;F.shot(Math.sin(g)*9,lerp(1.2,4,u),Math.cos(g)*9,0,lerp(1.8,3.6,u),0,56,.05)}},
  {t:3.9,in(F){F.dk.visible=false;F.snd('swell',1)},
   run(F,t,u,dt){const a=F.W[0],k=clamp(u*1.12,0,1);a.at(0,1.4*(1-sm(u)),2);a.view('back',1);F.mo.visible=true;flyIn(F.mo,k,t);if(R()<dt*24)F.snd('pick',.16);F.ev(.86,()=>{F.flash(.7,'#ffe9a8');F.snd('dlFinal',1);F.snd('boom',1);F.shake(.6)});F.shot(lerp(0,-3.2,sm(u)),lerp(2,1.1,sm(u)),lerp(9,13,sm(u)),0,lerp(3.8,6.4,sm(u)),-4,60,0)}},
  {t:6.2,in(F){title(F);F.snd('win',1);F.fw=0},
   run(F,t,u,dt){const a=F.W[0],k=sm(u);a.at(0,0,3);a.view('front',1);a.py=Math.abs(Math.sin(t*5))*.2;crownAt(F,a,clamp((t-6.3)/.5,0,1),t);F.mo.visible=true;flyIn(F.mo,1,t);F.mo.position.y=Math.sin(t*2)*.15;mates(F,(m,s)=>{m.at(s*2.1,0,3);m.view('front',s>0?-1:1);m.py=Math.abs(Math.sin(t*5+s))*.3});if(t>6.6+F.fw*.4&&t<8.4){F.fw++;const x=(R()-.5)*20,y=8+R()*5;F.fx.burst(x,y,-9,F.lo?16:50,9,RAR[F.fw%4].c,1.3,4);F.snd('expl',.25)}F.shot(lerp(2.6,-1.6,k),lerp(1,1.6,k),lerp(9.6,11.6,k),0,lerp(5,5.8,k),0,60,.02)}}]},
 // ============================================================ Team Rumble. ents: the winners, best first · crowd: the losers
 vc_rumble:{tune:'rock',S:[
  {t:0,in(F){F.reset('day');F.sea.visible=false;F.obj('field',field);F.snd('horn',1);F.flash(1)},
   run(F,t,u,dt){F.W.forEach((a,i)=>{gun(F,a);a.at(lerp(-15,-9,u)-(i%3)*1.7,0,(i-2)*1.5);a.view('side',1);a.run(t+i*.3,1.5,.7);a.ground=0});for(let i=0;i<6;i++){const c=crowdOf(F,i);if(c)c.off2()}if(R()<dt*40)F.fx.puff(-12+R()*4,.2,(R()-.5)*7,-2,.8,0,'#e8dcb8',.8,.4,1.8,.6,0,1);const x=lerp(-15,-9,u);F.shot(x+5.4,.7,lerp(4.4,5.6,u),x,1.4,0,58,-.05);F.ev(.1,()=>F.snd('roar',.8))}},
  {t:1.2,in(F){F.flash(.4);F.snd('dlWhoosh',1)},
   run(F,t,u,dt){for(let i=0;i<6;i++){const c=crowdOf(F,i);if(!c)break;c.at(lerp(15,9,u)+(i%3)*1.7,0,(i-2.5)*1.4);c.view('side',-1);c.run(t+i*.3,1.5,.7);c.ground=0}F.W.forEach(a=>a.off2());const x=lerp(15,9,u);F.shot(x-5.4,.7,lerp(4.4,5.6,u),x,1.4,0,58,.05)}},
  {t:2.3,in(F){F.P.uLines.value=.4;F.snd('swell',1)},
   run(F,t,u,dt){const g=lerp(9,1.1,u);F.W.forEach((a,i)=>{gun(F,a);a.at(-g-(i%3)*1.5,i===0?Math.sin(clamp((u-.45)/.55,0,1)*1.57)*2.2:0,(i?(i-2):0)*1.5);a.view('side',1);a.run(t+i*.3,1.7,.7);a.ground=0});for(let i=0;i<6;i++){const c=crowdOf(F,i);if(!c)break;c.at(g+(i%3)*1.5,0,(i-2.5)*1.4);c.view('side',-1);c.run(t+i*.3,1.7,.7);c.ground=0}F.P.uLines.value=.4*u;F.shot(0,lerp(6,1.3,sm(u)),lerp(15,7.6,sm(u)),0,1.4,0,54)}},
  {t:3.5,in(F){F.P.uLines.value=0;F.ink(.22,1);F.snd('dlFinal',1);F.snd('boom',1.2);F.snd('expl',1);F.shake(1);const a=F.W[0],d=F.vd,k=d.ents[0].kills||0;F.fx.burst(0,1.6,0,80,13,'#ffd23d',.9,3);const w=F.say('<b></b><small></small>','ti');const c=solidOf(a.e);w.style.cssText=`--y:11vh;--c:${c};--c2:#ffffff;--c3:${c}`;w.firstChild.textContent=a.e.name||'?';w.firstChild.style.fontSize='.72em';w.lastChild.textContent='Best on the winning team, with '+k+' elimination'+(k===1?'':'s');F.cf=[];for(let i=0;i<60;i++)F.cf.push([(R()-.5)*9,1+R()*4,(R()-.5)*7,R()*6])},
   // time stands still and the camera walks round it
   run(F,t,u,dt){const T0=3.5;F.W.forEach((a,i)=>{gun(F,a);a.at(-1.1-(i%3)*1.5,i?0:2.2,(i?(i-2):0)*1.5);F.face(a,1,0);a.run(T0+i*.3,1.7,.7);a.ground=0;if(!i){a.arm.rotation.z=.5;a.rz=-.2;a.glow=.25}});for(let i=0;i<6;i++){const c=crowdOf(F,i);if(!c)break;c.at(1.4+(i%3)*1.6,.5+(i%2)*.8,(i-2.5)*1.4);F.face(c,-1,0);c.rz=.5+i*.3;c.ground=0}
    if(!F.dust8)F.dust8=0;for(const q of F.cf)if(R()<.25)F.fx.emit(q[0],q[1],q[2],0,0,0,q[3]>3?'#ffe9a8':'#ffffff',.12,0,.1,0,0,1);const g=lerp(-.9,.75,sm(u)),r=lerp(6.6,5.4,u);F.shot(-1+Math.sin(g)*r,lerp(1.1,2.3,u),Math.cos(g)*r,-.8,lerp(2.4,2.7,u),0,50,lerp(-.08,.05,u))}},
  {t:6.1,in(F){F.hush();F.flash(1);F.snd('win',1);const w=F.say('<b></b><small></small>','ti'),s=F.vd.sc;w.style.cssText='--y:10vh;--c:#ffd23d;--c2:#ffffff;--c3:#ffd23d';w.firstChild.textContent='Victory';w.firstChild.style.fontSize='.8em';w.lastChild.textContent=s?'Final score '+Math.max(...s)+' to '+Math.min(...s):'The winning team';F.fw=0},
   run(F,t,u,dt){const k=sm(u);F.W.forEach((a,i)=>{const s=i?(i%2?-1:1)*((i+1)>>1):0;a.at(s*2,0,i?-.6:.6);a.view('front',s>0?-1:1);a.py=Math.abs(Math.sin(t*6+i))*.5;a.rz=Math.sin(t*6+i)*.08;a.ground=0});for(let i=0;i<6;i++){const c=crowdOf(F,i);if(c)c.off2()}crownAt(F,F.W[0],clamp((t-6.2)/.5,0,1),t);if(t>6.3+F.fw*.35){F.fw++;F.fx.burst((R()-.5)*14,5+R()*4,-5,F.lo?14:44,8,['#3f9dff','#ff5a4a','#ffd23d'][F.fw%3],1.2,5);F.snd('expl',.25)}F.shot(lerp(1.4,-1.4,k),1,lerp(6.8,8.4,k),0,1.8,0,52)}}]},
 // ============================================================ the whole team, everybody with their own emote
 vc_squad:{tune:'wave',S:[
  {t:0,in(F){F.reset('gold');F.U.uMoonR.value=.42;F.U.uMoon.value.set(0,.2,-1).normalize();F.SU.uAmp.value=.08;F.sea.position.y=-.7;F.pl=F.obj('pier',()=>{const g=new THREE.Group();for(let i=0;i<24;i++)put(g,B(13,.22,.9),LM(['#a9784c','#996a41','#b98a5a'][i%3]),0,-.11,6-i*.95);for(const x of[-5.8,5.8])for(let i=0;i<5;i++){put(g,C(.2,.24,3),LM('#5f4128'),x,-.6,6-i*5);put(g,S(.24),BM('#ffe2a0',1.6),x,1.1,6-i*5)}return g});F.snd('swell',.8);F.flash(.8,'#ffe9c8')},
   run(F,t,u,dt){F.W.forEach((a,i)=>{const s=(i-(F.W.length-1)/2)*1.9;a.at(s,0,lerp(-13,-1.5,u)+Math.abs(s)*.2);a.view('front',1);const q=t*8+i*.8;a.py=Math.abs(Math.sin(q))*.16;a.rz=Math.sin(q)*.06;a.ground=0});for(let i=0;i<5;i++)F.ev(i*.2,()=>F.snd('step',1.6));F.shot(lerp(-.8,.4,u),lerp(.5,.8,u),6.4,0,lerp(1.8,1.6,u),0,44)}},
  {t:1.9,in(F){F.n=-1;F.pl.visible=true},
   // one after the other
   run(F,t,u,dt){const n=F.W.length,w=u*n,i=Math.min(n-1,w|0),q=w-i,e=F.W[i].e,id=emoOf(e);if(i!==F.n){F.n=i;F.cut();F.hush();F.flash(.35);F.snd('dlClash',.35);F.snd('kill',.8);const c=solidOf(e),b=F.say('','nm '+(i%2?'r':'l'));b.style.cssText='--c:'+c;b.textContent=e.name||'?';const k=document.createElement('small');k.textContent=(EMOTE_BY[id]||{}).name||'Victory Hop';b.appendChild(k);F.look(['gold','blue','calm','green'][i%4])}
    F.W.forEach((a,j)=>{if(j!==i){a.off2();return}const x=pose(a,id,t);a.at(x,0,0);a.view('front',1);a.ground=0});const s=i%2?-1:1;F.shot(s*lerp(1.9,1.0,q),lerp(.7,1.2,q),lerp(4.7,3.9,q),s*-.55,1.25,0,48,s*lerp(-.10,.04,q))}},
  {t:6.7,in(F){F.look('gold');title(F);F.snd('win',1);F.flash(.8,'#ffe9a8');F.fw=0},
   run(F,t,u,dt){const k=sm(u);F.W.forEach((a,i)=>{const s=(i-(F.W.length-1)/2)*2.05,x=pose(a,emoOf(a.e),t+i*.2);a.at(s+x*.4,0,-Math.abs(s)*.25);a.view('front',s>0?-1:1);a.ground=0});crownAt(F,F.W[0],clamp((t-6.9)/.5,0,1),t);if(t>7+F.fw*.38&&t<9.3){F.fw++;F.fx.burst((R()-.5)*16,6+R()*4,-7,F.lo?16:54,9,F.fw%2?solidOf(F.W[F.fw%F.W.length].e):'#ffd23d',1.3,4);F.snd('expl',.25)}F.shot(lerp(1.8,-1.8,k),lerp(.7,1.5,k),lerp(7,9.2,k),0,lerp(1.9,2.3,k),0,50,.01)}}]},
 // ============================================================ Dead Air, on the bus. ents: you, and somebody else, who is going to be missed
 // 0 clock · 1.6 cups and cards · 4.0 it is a television in the bus · 5.4 the voice · 7.0 the lights · 8.4 who is on television · 10.4 black, a torch
 // main.js (deadIntro) counts on 11.8 s. Soft (Reduce flashing, or Fear: Low): the light goes down once and is never gone, and nothing is sudden
 in_dead:{S:[
  // only the programme: the room is black, so nobody knows yet that there is one
  {t:0,in(F){inSet(F);inSound(F)},
   run(F,t,u){F.P.uBars.value=0;room(F,0,0);riders(F,t,'back',1,crowdOf);tvDraw(F,t);screen(F,0,0,lerp(1.07,1.0,u));inPlay(F,t)}},
  {t:IT.cups,in(F){inSet(F)},
   run(F,t,u){F.P.uBars.value=0;room(F,0,0);riders(F,t,'back',1,crowdOf);tvDraw(F,t);screen(F,0,0,1);inPlay(F,t)}},
  // one move backwards, and the room comes up round it
  {t:IT.pull,in(F){inSet(F)},
   run(F,t,u){const k=sm(u/.86);F.P.uBars.value=sm(u/.5);room(F,sm((u-.06)/.42),1);riders(F,t,'back',1,crowdOf);tvDraw(F,t);const d=fit(F,46);F.shot(.10*k,lerp(TVY,3.05,k)+Math.sin(t*5.2)*.012*k,lerp(TVZ+d,1.7,k),0,lerp(TVY,1.95,k),TVZ,46,0);inPlay(F,t)}},
  // from the front. Everybody moves, and then nobody does. Nobody looks round either
  {t:IT.call,in(F){inSet(F)},
   run(F,t,u){const q=Math.min(t,IT.stop),k=sm(u),w=thin(F);room(F,1,1);riders(F,t,'front',1,crowdOf);tvDraw(F,t);F.shot(lerp(lerp(-.05,-.42,k),-1.5,w),2.32+Math.sin(q*5.2)*.014,lerp(-9.4,-8.95,k)-w,lerp(lerp(-.12,-.6,k),-1.85,w),1.55,-5.2,41,0);inPlay(F,t)}},
  {t:IT.dim,in(F){inSet(F)},
   run(F,t,u){const s=F.ind.soft,w=thin(F),l=t-IT.dim,gone=l>=.5,k=s?lerp(1,.42,sm(l/.5)):l<.5?1-sm(l/.5):.42*sm((l-.8)/.28);room(F,k,s?1:k>0&&!gone?k:clamp((l-.8)*3,0,1));riders(F,t,'front',!gone,crowdOf);tvDraw(F,t);
    const b=F.ind.belt;b.visible=F.ind.cup.visible=gone;b.rotation.z=Math.sin((t-IT.dim)*4.4)*.42*Math.exp(-Math.max(0,l-.5)*.7);
    if(gone)F.shot(lerp(-1.02,-1.1,sm((l-.5)/.9))-.5*w,2.28,lerp(-8.5,-8.25,sm((l-.5)/.9))-.9*w,lerp(-1.5,-1.75,w),1.02,-5.2,36,0);else F.shot(lerp(-.42,-1.5,w),2.32,-8.95-w,lerp(-.6,-1.85,w),1.55,-5.2,41,0);inPlay(F,t)}},
  // he is at the table. He stays there
  {t:IT.table,in(F){inSet(F)},
   run(F,t,u){const k=sm(u/.55);room(F,F.ind.soft?.42:.16,1);riders(F,t,'back',0,crowdOf);F.ind.belt.visible=F.ind.cup.visible=true;tvDraw(F,t);screen(F,.34*(1-k),.06*(1-k),lerp(1.85,1.42,k));if(F.ind.soft)F.P.uBlack.value=sm((t-IT.black+.25)/.25);inPlay(F,t)}},
  {t:IT.black,in(F){inSet(F);F.P.uBlack.value=1;F.hush();const c=F.say('','dr');c.style.cssText='left:0;right:0;top:41vh;text-align:center;font:700 clamp(18px,min(5.4vh,6vw),52px)/1.2 "Courier New",Courier,monospace;letter-spacing:.02em;color:#D8CFB4;opacity:0';c.textContent='Not every card is true';F.ind.txt=c;
     const o=F.say('','dr');o.style.cssText='left:50%;top:72vh;width:30vh;height:17vh;margin:-8.5vh 0 0 -15vh;opacity:0';const g=torchSpot();g.style.cssText='width:100%;height:100%;display:block';o.appendChild(g);F.ind.spot=o},
   run(F,t,u){const I=F.ind;F.P.uBlack.value=1;room(F,0,0);for(const k in F.actors)F.actors[k].off2();I.txt.style.opacity=sm((t-IT.black-.08)/.22).toFixed(3);I.spot.style.opacity=(I.soft?sm((t-IT.torch)/.3):t<IT.torch?0:1).toFixed(3);I.spot.style.transform=`translate(${(Math.sin(t*2.1)*.5).toFixed(2)}vh,${(Math.sin(t*2.9)*.3).toFixed(2)}vh)`;inPlay(F,t)}}]}
 }}
// ---------------------------------------------------------------- Dead Air, on the bus: the set, the television, the people and the sounds. Made when the film starts, gone when it ends (inFree)
const IT={cups:1.6,pull:4.0,call:5.4,stop:5.9,dim:7.0,table:8.4,turn:9.3,black:10.4,torch:11.3},TVY=2.62,TVZ=-9.66,SW=2,SH=1.5,ROWS=[-5.2,-2.6,0,2.6,5.2,7.8];
const inName=e=>{const L=Array.from(String(e&&e.name||'').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,'').trim());return L.length>24?L.slice(0,23).join('').trim()+'…':L.join('').trim()};
// how far the camera has to be for the screen to fill the picture, on a wide screen and on a tall one
const fit=(F,fov)=>{const a=F.cam.aspect||1.7,h=Math.tan(fov*(a<1.35?1.22:1)*Math.PI/360);return Math.max(SH/2/h,SW/2/(h*a))};
// 1 on a tall, narrow screen: then only the one seat that matters fits
const thin=F=>clamp((1.35-(F.cam.aspect||1.7))/.6,0,1);
const screen=(F,x,y,k)=>F.shot(x,TVY+y,TVZ+fit(F,46)*k,0,TVY,TVZ,46,0);
function inSet(F){let I=F.ind;if(!I){const S=F.app.settings||{},g=new THREE.Group(),lo=F.lo,soft=!!S.reduceFlash||S.fear==='Low',cv=document.createElement('canvas');cv.width=lo?336:448;cv.height=lo?252:336;
  const w=LM('#35507f'),t=LM('#b9b6a8'),s=LM('#84303a'),s2=LM('#6a242e'),d=LM('#1a2036'),wd=LM('#5A3A22'),w2=LM('#6d4729'),dk=LM('#141214'),me=LM('#77706a');
  put(g,B(6.4,.2,22),LM('#3b3d44'),0,-.1,0);put(g,B(1.9,.02,21),LM('#565a63'),0,.01,0);for(let i=0;i<9;i++)put(g,B(1.7,.02,.12),LM('#7b7f86'),0,.025,-9+i*2.2);put(g,B(6.4,.2,22),t,0,4.1,0);for(const z of[-10.6,10.6])put(g,B(6.4,4.2,.2),w,0,2,z);
  for(const q of[-1,1]){put(g,B(.2,1.5,22),w,q*3.15,.7,0);put(g,B(.06,.10,22),t,q*3.02,1.46,0);put(g,B(.2,.8,22),t,q*3.15,3.7,0);for(let i=0;i<8;i++)put(g,B(.24,1.9,.3),t,q*3.12,2.4,-10+i*2.85);put(g,C(.045,.045,20,8),LM('#c79f36'),q*1.22,3.4,0,Math.PI/2);
   for(const z of ROWS){put(g,B(1.9,.35,1.15),s,q*1.95,.55,z);put(g,B(1.9,1.12,.24),s,q*1.95,1.0,z+.62);put(g,B(1.94,.10,.28),s2,q*1.95,1.58,z+.62);put(g,B(1.9,.05,.06),s2,q*1.95,.70,z-.57);put(g,B(1.7,.36,.9),d,q*1.95,.19,z+.05)}}
  // the set: a wooden case on two brackets, a dark frame, knobs and a loudspeaker on the right
  const x0=.24,fw=.13;put(g,B(2.86,1.92,.8),wd,x0,TVY,-10.12);for(const q of[-1,1]){put(g,B(2.9,.11,.16),w2,x0,TVY+q*.92,-9.68);put(g,B(.10,1.94,.16),w2,x0+q*1.4,TVY,-9.68);put(g,B(SW+fw*2,fw,.10),dk,0,TVY+q*(SH+fw)/2,-9.66);put(g,B(fw,SH,.10),dk,q*(SW+fw)/2,TVY,-9.66);put(g,B(.08,.5,.08),me,x0+q*.9,3.78,-10.1)}
  put(g,B(.34,1.62,.06),dk,1.38,TVY,-9.69);for(const y of[.52,.14])put(g,C(.11,.12,.10,16),me,1.38,TVY+y,-9.62,Math.PI/2);for(let i=0;i<6;i++)put(g,B(.24,.022,.02),me,1.38,TVY-.22-i*.08,-9.65);
  bakeGroup(g,{castShadow:false});
  const inst=(geo,m,L)=>{const q=new THREE.InstancedMesh(geo,m,L.length),o=new THREE.Matrix4();L.forEach((p,i)=>q.setMatrixAt(i,o.makeTranslation(...p)));q.frustumCulled=false;g.add(q);return q};
  const lamp=BM('#fff0d0'),win=BM('#101b30');inst(B(1.3,.08,.4),lamp,[-7.6,-4,-.4,3.2,6.8].map(z=>[0,3.98,z]));for(const q of[-1,1])put(g,new THREE.PlaneGeometry(22,2.1),win,q*3.24,2.4,0,0,-q*Math.PI/2);
  // the loops hang from the two rails, and swing with the bus
  const loops=[-1,1].map(q=>{const p=new THREE.Group();for(let i=0;i<7;i++){put(p,B(.05,.36,.02),LM('#d8d0b8'),0,-.2,-8.2+i*2.6);put(p,new THREE.TorusGeometry(.10,.022,6,14),LM('#d8d0b8'),0,-.47,-8.2+i*2.6)}bakeGroup(p,{castShadow:false});p.position.set(q*1.22,3.4,0);g.add(p);return p});
  // what is left in the seat
  const belt=new THREE.Group();put(belt,B(.09,.78,.03),LM('#d8d8d0'),0,-.39,0);put(belt,B(.2,.17,.05),LM('#c8503f'),0,-.84,0);bakeGroup(belt,{castShadow:false});belt.position.set(-1.28,1.6,ROWS[0]+.44);g.add(belt);
  const cup=new THREE.Group();put(cup,C(.17,.12,.38,18),LM('#e6dec6'),0,.19,0);put(cup,C(.1615,.151,.07,18),LM('#8e2a2e'),0,.235,0);put(cup,C(.185,.185,.025,18),LM('#f0ead6'),0,.38,0);put(cup,C(.155,.155,.01,18),LM('#4a3c2c'),0,.395,0);bakeGroup(cup,{castShadow:false});cup.position.set(-1.98,.725,ROWS[0]-.18);g.add(cup);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.generateMipmaps=false;tx.minFilter=THREE.LinearFilter;put(g,new THREE.PlaneGeometry(SW,SH),new THREE.MeshBasicMaterial({map:tx}),0,TVY,-9.655);
  const E=F.vd.ents,mate=E[1]||E[0],C0=F.vd.crowd[0],nm=inName(mate),all=nm;
  I=F.ind={soft,g,tx,cv,x:cv.getContext('2d'),lamp,win,loops,belt,cup,lit:[0,0,0],fr:-1,po:-1,im:null,mate,name:all,oc:{back:2,calm:soft},op:{names:[C0?inName(C0):'',inName(E[0]),nm],calm:soft},os:{calm:soft},a:null,n:0,card:placeCard(nm)};
  F.sc.add(g)}
 F.reset('gold');F.sea.visible=F.sky.visible=false;F.sc.background=F.bgD||(F.bgD=new THREE.Color('#05070e'));F.P.uSat.value=.9;F.P.uBloom.value=.6;I.belt.visible=I.cup.visible=false;I.g.visible=true}
// k: the light in the bus, 0..1 · tv: the set as a lamp
function room(F,k,tv){const I=F.ind;F.lit=I.lit;F.hemi.intensity=1.05*k;F.key.intensity=.75*k;F.fill.intensity=.7*k;I.lamp.color.setRGB(1.5*k,1.34*k,1.02*k);I.win.color.setRGB(.008*k,.016*k,.04*k);const q=.05*tv*(1-k);I.lit[0]=1.02*k+q;I.lit[1]=.95*k+q*1.3;I.lit[2]=.83*k+q*1.6;F.pt.color.set('#9FB8C8');F.pt.position.set(0,TVY,-8.5);F.ptK=7*tv}
// everybody in their seats. They sway together until the voice stops them, and then they stay exactly as they were
function riders(F,t,view,mate,crowdOf){const q=Math.min(t,IT.stop),sit=(a,x,z,i)=>{const h=Math.max(0,Math.sin(q*2.3+i*2.1))*Math.abs(Math.sin(q*12+i));a.at(x+Math.sin(q*3.9-i*.12)*.05,.34,z+.02);a.view(view,x>0?-1:1);a.ground=null;a.py=h*.07;a.sy=1+h*.03;a.rz=Math.sin(q*3.9-i*.12)*.075};
 sit(F.W[0],1.85,ROWS[0],0);if(F.W[1]){if(mate)sit(F.W[1],-1.85,ROWS[0],1);else F.W[1].off2()}
 for(let i=0;i<9;i++){const c=crowdOf(F,i);if(!c)break;sit(c,SEAT[i][0],ROWS[SEAT[i][1]],i+2)}for(let i=0;i<2;i++)F.ind.loops[i].rotation.z=Math.sin(q*3.9-.5)*.20}
const SEAT=[[1.45,1],[-1.45,1],[-1.5,2],[2.3,2],[1.5,3],[-2.3,3],[-1.5,4],[1.5,4],[1.6,5]];
// ---------------------------------------------------------------- what is on
function tvDraw(F,t){const I=F.ind,n=Math.floor(t*12+1e-4),p=t<IT.turn?0:Math.min(4,1+Math.floor((t-IT.turn)/.15+1e-4));if(n===I.fr&&p===I.po)return;I.fr=n;I.po=p;const q=n/12,x=I.x,w=I.cv.width,h=I.cv.height;
 if(t<IT.cups)programme(x,w,h,'clock',q*1.25+.55,I.oc);else if(t<IT.table-.3)programme(x,w,h,'cups',clamp(q-IT.cups,0,5.3),I.op);else guest(I,x,w,h,q,p);I.tx.needsUpdate=true}
// the one who is missing, at the table with their back to us: one breath, and then round in four poses. Nothing comes out of the picture
const POSE=[['back',1,0],['back',.74,.05],['side',1,.03],['front',.76,-.03],['front',1,0]];
function guest(I,x,w,h,t,p){programme(x,w,h,'chair',t,I.os);x.save();x.scale(w/112,h/84);const e=I.mate,im=charTex(artKey(e.char,e.cos),POSE[p][0]).image,b=p?0:Math.sin(clamp((t-IT.table)/.9,0,1)*Math.PI)*.028;
 if(im&&im.width){const H=78*(1+b),W=78*im.width/im.height*POSE[p][1]*(1-b*.4);x.imageSmoothingEnabled=false;x.fillStyle='rgba(8,6,6,.35)';x.beginPath();x.ellipse(56,66,30,6,0,0,TAU);x.fill();x.save();x.translate(56,78);x.rotate(POSE[p][2]);x.drawImage(im,-W/2,-H,W,H);x.restore();x.imageSmoothingEnabled=true}
 // the near side of the table, with their cup and their card
 x.fillStyle='#5d4e38';x.fillRect(0,61,112,23);x.fillStyle='#8f7d5c';x.fillRect(0,62.5,112,22);x.fillStyle='rgba(255,217,160,.20)';x.beginPath();x.ellipse(56,74,54,10,0,0,TAU);x.fill();
 x.fillStyle='rgba(30,20,12,.35)';x.fillRect(12,79.5,33,2);x.drawImage(I.card,10,61,32,19);const P=(c,...a)=>{x.fillStyle=c;x.beginPath();for(let i=0;i<a.length;i+=2)x.lineTo(a[i],a[i+1]);x.closePath();x.fill()};P('#b3a888',80,56,94,56,91.5,75,82.5,75);P('#e6dec6',80,56,89,56,88,75,82.5,75);P('#6E1F22',80.9,62.5,93.1,62.5,92.8,65,81.2,65);x.fillStyle='#f0ead6';x.beginPath();x.ellipse(87,56,7.3,2.1,0,0,TAU);x.fill();x.fillStyle='#6a5c46';x.beginPath();x.ellipse(87,56.2,5.8,1.4,0,0,TAU);x.fill();
 // the same old tube over all of it
 x.globalCompositeOperation='saturation';x.fillStyle='rgba(120,130,140,.38)';x.fillRect(0,0,112,84);x.globalCompositeOperation='source-over';x.fillStyle='rgba(24,32,42,.20)';x.fillRect(0,0,112,84);x.fillStyle='rgba(6,8,12,.17)';for(let y=0;y<84;y+=3)x.fillRect(0,y,112,1);
 const g=x.createRadialGradient(56,40,34,56,42,76);g.addColorStop(0,'rgba(8,10,14,0)');g.addColorStop(1,'rgba(8,10,14,.62)');x.fillStyle=g;x.fillRect(0,0,112,84);x.restore()}
// wet grass in a small circle of light
function torchSpot(){const c=document.createElement('canvas');c.width=384;c.height=218;const x=c.getContext('2d');x.fillStyle='#6a6444';x.fillRect(0,0,384,218);for(let i=0;i<620;i++){const a=(i*97.3)%384,y=(i*53.7)%230,h=9+(i*31%17),d=((i*17)%11-5);x.strokeStyle=['#454a2c','#8f8c58','#b0a86c','#555b36','#d2c788'][i%5];x.lineWidth=1.2+i%3*.5;x.beginPath();x.moveTo(a,y);x.quadraticCurveTo(a+d*.3,y-h*.6,a+d,y-h);x.stroke()}
 x.globalCompositeOperation='multiply';x.fillStyle='#FFD9A0';x.fillRect(0,0,384,218);x.globalCompositeOperation='destination-in';x.setTransform(1,0,0,.568,192,109);const g=x.createRadialGradient(0,0,20,0,0,188);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.55,'rgba(0,0,0,.78)');g.addColorStop(.82,'rgba(0,0,0,.34)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(-192,-192,384,384);return c}
// ---------------------------------------------------------------- sounds. All of them go through two volumes of our own, so that skipping the film stops them
function inSound(F){const I=F.ind,A=F.app.audio,c=A.ctx;if(I.a||!c||!A.sfxG)return;try{const G=(v,to)=>{const g=c.createGain();g.gain.value=v;g.connect(to);return g},bus=G(1,A.sfxG),vox=G(1,A.voxG),hp=c.createBiquadFilter(),lp=c.createBiquadFilter(),tv=G(1,hp);hp.type='highpass';hp.frequency.value=30;lp.type='lowpass';lp.frequency.value=11000;hp.connect(lp);lp.connect(bus);
  const hum=G(0,bus),f=c.createBiquadFilter(),src=c.createBufferSource();f.type='lowpass';f.frequency.value=130;f.connect(hum);src.buffer=A.noiseBuf;src.loop=true;src.connect(f);src.start();I.a={A,c,bus,vox,hp,lp,tv,hum,src};
  // the voice takes up to a tenth of a second to work out, so it is ready before it is needed. A long name is said faster, not higher. A name it cannot read is left out
  const n=I.name.replace(/[^\p{L}' ]+/gu,' ').trim(),Y=synth((/[a-z]/i.test(n)?n+', you':'You')+' are in the wrong seat.','man',{rate:clamp(1.05-n.length*.016,.78,.96)}),b=c.createBuffer(1,Y.length,16000);b.getChannelData(0).set(Y);const v=c.createBufferSource(),k=G(I.soft?.8:1,vox);v.buffer=b;v.connect(k);I.a.voice=v}catch(e){}}
const hz=m=>440*Math.pow(2,(m-69)/12),vibe=m=>s=>{s.A.tone(hz(m),.55,.13,'sine',s.tv,null);s.A.tone(hz(m)*4,.10,.025,'sine',s.tv,null)},bass=m=>s=>s.A.tone(hz(m),.36,.15,'triangle',s.tv,null),tick=s=>{s.A.noise(.025,3200,1800,.10,'bandpass',s.tv);s.A.tone(1400,.02,.05,'sine',s.tv,900)},tap=s=>{s.A.noise(.06,1100,260,.22,'lowpass',s.tv);s.A.tone(210,.06,.12,'sine',s.tv,110)},laugh=(f,n)=>s=>{for(let i=0;i<n;i++)s.A.noise(.10,f*(1-i*.05),f*.7,.085,'bandpass',s.bus,i*.125)},creak=f=>s=>s.A.noise(.07,f,f*.7,.10,'bandpass',s.tv),to=(p,v,c,k=.05)=>p.setTargetAtTime(v,c.currentTime,k);
// [second, sound, 1 = a change that must never be left out]. The tune is ours: a little round on a toy piano that never gets to its last note
const CUES=[...[[.08,67],[.28,72],[.48,76],[.68,74],[.88,79],[1.6,76],[1.8,74],[2.0,72],[2.4,69],[2.6,72],[2.8,74],[3.2,76],[3.4,79],[3.6,76],[4.0,77],[4.2,76],[4.4,74],[4.8,72],[5.0,74],[5.2,71],[5.4,72],[5.6,76],[5.8,74]].map(q=>[q[0],vibe(q[1])]),...[[.08,48],[.88,55],[1.6,48],[2.0,55],[2.4,53],[2.8,55],[3.2,48],[3.6,55],[4.0,50],[4.4,55],[4.8,48],[5.2,55],[5.6,48]].map(q=>[q[0],bass(q[1])]),
 [.36,tick],[1.16,tick],[1.85,tap],[2.45,tap],[3.05,tap],[3.62,s=>s.A.noise(.2,2600,1700,.045,'bandpass',s.tv)],
 // out of the picture, and into a small loudspeaker at the front of a bus
 [4.0,s=>{to(s.hp.frequency,420,s.c,.25);to(s.lp.frequency,2700,s.c,.25);to(s.hum.gain,.5,s.c,.3)},1],[4.35,laugh(900,4)],[4.8,laugh(1250,5)],[5.2,laugh(760,4)],
 [5.5,s=>s.voice&&s.voice.start()],
 [IT.stop,s=>{to(s.tv.gain,0,s.c,.012);to(s.hum.gain,.16,s.c,.05)},1],
 [7.0,(s,I)=>{s.A.tone(118,.6,.10,'triangle',s.bus,I.soft?84:46);to(s.hum.gain,.05,s.c,.15)},1],[7.9,s=>s.A.tone(1900,.05,.022,'sine',s.bus,1500)],[8.22,s=>s.A.tone(1750,.05,.014,'sine',s.bus,1400)],
 [8.4,s=>{to(s.tv.gain,.9,s.c,.1);s.A.tone(98,2,.05,'sine',s.bus,97)},1],[8.45,s=>s.A.noise(.8,500,900,.035,'bandpass',s.tv)],[9.3,creak(900)],[9.45,creak(760)],[9.6,creak(820)],[9.75,(s,I)=>{creak(640)(s);if(!I.soft)s.A.tone(62,.65,.30,'sine',s.bus,55)}],
 [10.4,s=>{to(s.hum.gain,0,s.c,.02);to(s.tv.gain,0,s.c,.02)},1],[IT.torch,(s,I)=>{const v=I.soft?.5:1;s.A.noise(.02,2600,1500,.30*v,'bandpass',s.bus);s.A.tone(1900,.018,.10*v,'square',s.bus,1100);s.A.noise(.025,1700,900,.18*v,'bandpass',s.bus,.055)}]].sort((a,b)=>a[0]-b[0]);
// plays what is due. What is long past (the picture stood still, or the sound was off) is left out
function inPlay(F,t){const I=F.ind;if(t>=5.5&&t<7.9&&!I.sub){I.sub=F.say('','dr');I.sub.style.cssText='left:8vw;right:8vw;bottom:14vh;text-align:center;font:italic 600 clamp(15px,3.1vh,28px) Georgia,serif;color:#efe6cf;text-shadow:0 1px 4px #000,0 0 12px #000';I.sub.textContent=(I.name?I.name+', you':'You')+' are in the wrong seat'}else if(t>=7.9&&I.sub&&I.sub.parentNode)I.sub.remove();
 while(I.n<CUES.length&&CUES[I.n][0]<=t){const q=CUES[I.n++];if(I.a&&I.a.c.state==='running'&&(q[2]||t-q[0]<.3))try{q[1](I.a,I)}catch(e){}}}
// everything made for this film goes again
function inFree(F){const I=F.ind;if(!I)return;F.ind=null;F.fill.intensity=.9;F.ptK=0;F.lit=[1,1,1];F.sc.remove(I.g);I.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();if(o.material&&!o.material.vertexColors)o.material.dispose()});I.tx.dispose();I.cv.width=I.cv.height=1;artClear();
 const s=I.a;if(s){for(const g of[s.bus,s.vox])to(g.gain,0,s.c,.02);setTimeout(()=>{try{for(const k of['bus','vox','hp','lp','tv','hum','src','voice'])s[k]&&s[k].disconnect();s.src.stop();s.voice&&s.voice.stop()}catch(e){}},220)}}
export const hushFilm=F=>{if(F){inFree(F);F.P.uSplit.value=0;F.P.uLine.value=0;F.P.uBlack.value=0;F.P.uAng.value=-.32;F.sea.position.y=0;for(const a of F.W||[]){solid(a);a.solid=null}dark(F,0);F.dkK=F.dkK}};
// glass that broke when somebody flew into it, and the ring of a scope
function cracks(F){const e=F.say('','crk');let s='';for(let i=0;i<13;i++){const a=i/13*TAU+R()*.3,l=30+R()*45;let x=50,y=50,p='M50 50';for(let k=1;k<5;k++){x=50+Math.cos(a+(R()-.5)*.25)*l*k/4;y=50+Math.sin(a+(R()-.5)*.25)*l*k/4;p+=`L${x.toFixed(1)} ${y.toFixed(1)}`}s+=`<path d="${p}"/>`}for(const r of[9,19]){let p='';for(let i=0;i<=13;i++){const a=i/13*TAU,q=r*(.8+R()*.4);p+=(i?'L':'M')+(50+Math.cos(a)*q).toFixed(1)+' '+(50+Math.sin(a)*q).toFixed(1)}s+=`<path d="${p}"/>`}e.style.cssText='position:absolute;inset:0';e.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%" fill="none" stroke="#fff" stroke-width=".5" opacity=".9">${s}</svg>`}
function scope(F){const e=F.say('','scp');e.style.cssText='position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,transparent 0 37vh,#000 37.4vh)';e.innerHTML='<i style="position:absolute;left:50%;top:50%;width:74vh;height:2px;margin:-1px 0 0 -37vh;background:rgba(0,0,0,.75)"></i><i style="position:absolute;left:50%;top:50%;height:74vh;width:2px;margin:-37vh 0 0 -1px;background:rgba(0,0,0,.75)"></i>'}
void steps0;
