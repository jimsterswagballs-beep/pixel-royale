// v123 "Pixel Panic", the rules. Everybody on board is one crew: get every pixel, live through ten rounds, then beat Boom King. Bots fill the crew.
//  host   decides everything: rounds, foes, hits, events, the boss, bots. crewSnap() goes along with every snapshot, one-off things are 'cw' events
//  guest  moves itself, picks up pixels itself (the host checks), and says when it taunts, uses a vent or answers Carl: {t:'cw',a:…}
//  this.cw   st: wait new play clear boss over · r round · px pixels · foes · L lines (trains) · O marks on the floor · ev event · K boss
// 30 health is one heart. Nobody is ever really dead: at zero you lie down (knocked) until a friend, or the next round, gets you up.
import * as THREE from 'three';
import {clamp,lerp,mulberry32} from './data.js';
import {R as RAD} from './shared.js';
import {CHARS} from './data.js';
import * as M from './crewmap.js';
import {FOES,FOE_ORDER,foePics} from './crewfoes.js';
const R=Math.random,TAU=Math.PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),HEART=30,OY=M.OY;
export const EVS=[['Lights out','bulb','#8a9ac8','Stay close to somebody'],['Low gravity','ufo','#c9a0ff','Jump. Jump high'],['Bowling night','bomb','#5ad0ff','Three balls. You are the pins'],['Jelly','jelly','#ff5a8a','Somebody sneezed jelly on you'],['Jump rope','bolt','#ff5a4a','Jump over the red ring'],['Bad carpet','grad','#ff8a3a','Do not stand still'],['The golden pixel','star','#ffd23d','Catch it! It is worth a heart'],['They are looking','eye','#ff4a5a','When they stare at you, do not move'],['Thumbs is here','cat','#8dff9a','Find the good cat. He helps everybody']];
export const KN=()=>CHARS;
const DF={Easy:.78,Normal:1,Hard:1.22};
const line=(q,x,z)=>[Math.sin(q),Math.cos(q),x,z];
export const crewSim={
 get crewOn(){return this.gm==='crew'},
 cwSetup(){this.cw=null;document.body.classList.toggle('crew',this.gm==='crew');if(this.gm!=='crew')return;foePics();
  const lo=(this.app.settings||{}).quality==='Low',S=M.buildShip(lo);const c=this.cw={S,st:'wait',t:0,r:0,px:[],left:0,n:0,foes:[],L:[],O:[],W:[],late:[],ev:null,evT:14,sv:new Map(),order:[],act:[],duck:null,df:DF[this.diff]||1,K:null,spot:null,joined:{},hm:0};
  const rr=mulberry32((this.seed|0)+31);c.order=FOE_ORDER.map(k=>[rr(),k]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
  // the island is put away: nothing of it is drawn while you are up here
  const keep=new Set([this.dynamic,this.camera,this.hemi,this.sun,this.sun.target]);for(const k in this.fx){const o=this.fx[k];if(o&&o.isObject3D)keep.add(o)}c.hid=[];for(const o of this.scene.children)if(!keep.has(o)&&o.visible){o.visible=false;c.hid.push(o)}
  if(this.busMesh)this.busMesh.visible=false;this.dynamic.add(S.root,S.deck,S.sky);c.fog=[this.scene.fog.near,this.scene.fog.far,this.camera.far];this.scene.fog.near=2000;this.scene.fog.far=4000;this.camera.far=2200;this.shad=this.sun.castShadow;this.sun.castShadow=false;
  const n=this.list.length;this.list.forEach((e,i)=>{const a=i/n*TAU+.4;e.drop=null;e.hp=e.maxHp=HEART*3;e.sh=e.ts=0;e.inv=[null,null,null,null,null,null];e.wi=-1;e.cur=0;e.pos.set(Math.sin(a)*3.4,OY+.02,Math.cos(a)*3.4);e.vel.set(0,0,0);e.yaw=a+Math.PI;e.rpos.copy(e.pos);if(e.tgt){e.tgt.x=e.pos.x;e.tgt.y=e.pos.y;e.tgt.z=e.pos.z;e.tgt.yaw=e.yaw}e.cwV=-1;e.cwInv=0;e.cwTa=0;e.cwCb=0;e.cwCt=0;e.cwRv=0;e.cwB=null;e.cwDs=0;e.grounded=true;e.botSpeed=1.1;c.sv.set(e.id,{px:0,par:0,rev:0,hit:0,best:0,down:0})});
  this.state='play';this.storm.r=1e6;this.cwField=this.cwField||new M.Field();this.cwHudOn();this.cwArtInit();this.cwSong(true)},
 cwClear(){const c=this.cw;if(c&&c.iv)clearInterval(c.iv);if(c)this.cwDrawOff();document.body.classList.remove('crew');if(!c)return;this.cw=null;if(this.cwCer&&this.cwCer.e){this.cwCer.e.pause();this.cwCer.on=false;this.cwCer.g.gain.value=0}this.cwHudOff();for(const o of c.hid)o.visible=true;this.cwVisFree(c);this.dynamic.remove(c.S.root,c.S.deck,c.S.sky);c.S.free();[this.scene.fog.near,this.scene.fog.far,this.camera.far]=c.fog;this.sun.castShadow=this.shad;this.chFx={};for(const e of this.list){e.botSpeed=0;e.knocked=false}},
 cwStat(id){const s=this.cw.sv;let q=s.get(id);if(!q)s.set(id,q={px:0,par:0,rev:0,hit:0,best:0,down:0});return q},
 // 0 nothing, 1 they are about to look, 2 they look
 cwLooking(){const k=this.cw.lk;if(!k)return 0;const u=this.t-k.t0;if(u<0)return 0;if(u>9.9){this.cw.lk=null;return 0}const p=u%3.3;return p<1.35?1:p<3.05?2:0},
 // a pixel with a cat on it
 cwSat(p){return this.cw.foes.some(f=>f.k===12&&f.st===1&&D(f.x,f.z,p.x,p.z)<1.3)},
 cwUp(e){return e.alive&&!e.knocked},
 cwFree(e){return this.cwUp(e)&&!(e.cwV>=0)},
 // ================================================================== every frame
 cwUpdate(dt){const c=this.cw,me=this.me;c.t+=dt;this.emoteInput(dt);for(const k in this.chFx)if(this.chFx[k]>0)this.chFx[k]-=dt;
  this.cwLocal(dt);if(this.role!=='client'){this.cwHost(dt);this.cwBots(dt)}
  for(const e of this.list){if(e!==me)this.updateRemoteMotion(e,dt);if(e.cwCt>0&&(e.cwCt-=dt)<=0)e.cwCb=0;if(c.pud&&c.pud.some(q=>D(q.x,q.z,e.pos.x,e.pos.z)<1.9)&&e.pos.y-OY<.5)e.cwSl=.2;e.botSpeed=1.12*(1+Math.min(.35,e.cwCb*.0117))*(e.cwSl>0?.6:1);if(e.cwSl>0)e.cwSl-=dt;if(c.K&&(e===me||e.bot&&this.role!=='client'))M.clampDeck(e.pos)}
  this.updateEmotes();this.cwVis(dt);this.fx.update(dt);this.vicTick();this.netTick(dt)},
 // ------------------------------------------------------------------ you
 cwLocal(dt){const c=this.cw,me=this.me,I=this.input,s=this.settings,act=this.app.inputActive()&&!this.over&&!this.filming;const{dx,dy}=I.takeLook();if(act){const k=.0022*s.sens*s.camSens;me.yaw-=dx*k;me.pitch=clamp(me.pitch-dy*k*(s.invertY?-1:1),-1.0,1.1)}
  if(c.ask){if(act&&I.pressed('s1'))this.cwAnswer(1);if(act&&I.pressed('s2'))this.cwAnswer(0)}else if(act&&c.pop&&c.pop.length)for(let i=0;i<6;i++)if(I.pressed('s'+(i+1)))this.cwPopClose(i);
  me.cwDs=Math.max(0,me.cwDs-dt);me.cwTc=Math.max(0,(me.cwTc||0)-dt);me.wi=-1;
  if(me.cwV>=0){this.cwVentTick(me,dt,act);me.flags=this.packFlags(me);return}
  const inp=this.readInput();inp.sprint=false;inp.crouch=inp.crouchP=false;const froz=this.cwFrozen(me);if(froz){inp.f=inp.s=0;inp.jump=inp.jumpP=false}
  if(act&&this.cwUp(me)&&!froz){
   if(I.pressed('fire')&&!me.emote)this.cwTaunt();
   if((I.pressed('aim')||I.pressed('sprint')||I.pressed('ab1')||I.pressed('roll'))&&me.cwDs<=0&&!me.emote){const f=inp.f||(!inp.s?1:0),l=Math.hypot(f,inp.s)||1,sy=Math.sin(me.yaw),cy=Math.cos(me.yaw),v=17;me.dash={kind:'crew',vx:(-sy*f+cy*inp.s)/l*v,vz:(-cy*f-sy*inp.s)/l*v,t:.23};me.cwDs=1.5;this.audio.play('whoosh',null,.5);for(let i=0;i<10;i++)this.fx.emit(me.pos.x,me.pos.y+.3+R(),me.pos.z,-me.dash.vx*.2+(R()-.5)*2,R(),-me.dash.vz*.2+(R()-.5)*2,'#dff2ff',.4,2,.2)}
   if(I.pressed('interact')){const v=this.cwNearVent(me);if(v>=0)this.cwVentIn(v)}}
  this.move(me,inp,dt);me.flags=this.packFlags(me);
  // pixels you touch
  if(this.cwUp(me)&&!c.five&&(c.st==='play'||c.st==='new'))for(let i=0;i<c.px.length;i++){const p=c.px[i];if(!p.on||p.w>this.t)continue;const a=p.x-me.pos.x,b=p.z-me.pos.z;if(a*a+b*b<2.4&&me.pos.y-OY<2.2&&!this.cwSat(p)){p.w=this.t+1.2;if(this.role==='client'){this.net.toHost({t:'cw',a:'px',i});this.cwPxGone(i,me,true)}else this.cwTake(me,i)}}},
 cwFrozen(e){const c=this.cw;return c.st==='wait'&&c.t<c.hold||c.five&&this.t<c.five.go||e.cwTa>this.t||!!c.froz},
 cwTaunt(){const me=this.me;if(me.cwTc>0||me.dash)return;me.cwTc=.95;me.cwTa=this.t+.36;if(this.role==='client'){this.net.toHost({t:'cw',a:'ta'});this.cwPose(me)}else this.cwDoTaunt(me)},
 cwNearVent(e){if(this.cw.K)return-1;for(let i=0;i<M.VENTS.length;i++)if(D(M.VENTS[i].x,M.VENTS[i].z,e.pos.x,e.pos.z)<1.5)return i;return-1},
 cwVentIn(i){const me=this.me;me.cwV=i;me.cwAir=7;me.cwVc=.25;this.audio.play('door',null,.8);this.audio.play('clang',null,.4);if(this.role==='client')this.net.toHost({t:'cw',a:'v',i});else this.cwVentSet(me,i)},
 cwVentTick(me,dt,act){const I=this.input,V=M.VENTS;me.cwAir-=dt;me.cwVc-=dt;let i=me.cwV;const q=I.stick;if(act&&me.cwVc<=0){let d=0;if(I.pressed('right')||I.pressed('fwd')||q.x>.6||q.y>.6)d=1;else if(I.pressed('left')||I.pressed('back')||q.x<-.6||q.y<-.6)d=-1;if(d){// the next vent round the ship, sorted by direction
     const S=this._vs||(this._vs=V.map((v,k)=>k).sort((a,b)=>Math.atan2(V[a].x,V[a].z)-Math.atan2(V[b].x,V[b].z)));i=S[(S.indexOf(i)+d+V.length)%V.length];me.cwV=i;me.cwVc=.32;this.audio.play('whoosh',null,.6);if(this.role==='client')this.net.toHost({t:'cw',a:'v',i});else this.cwVentSet(me,i)}}
  me.pos.set(V[i].x,OY+.02,V[i].z);me.vel.set(0,0,0);if(act&&me.cwVc<=0&&(I.pressed('interact')||I.pressed('jump')||I.pressed('fire'))||me.cwAir<=0||this.cw.st==='boss'){me.cwV=-1;me.vel.y=5;me.grounded=false;this.audio.play('door',null,.8);if(this.role==='client')this.net.toHost({t:'cw',a:'v',i:-1});else this.cwVentSet(me,-1)}},
 cwAnswer(v){const c=this.cw;if(!c.ask)return;c.ask=null;this.audio.play('ui',null,.8);if(this.role==='client')this.net.toHost({t:'cw',a:'an',i:v});else this.cwAns(this.me,v)},
 // ------------------------------------------------------------------ messages from guests
 cwMsg(e,m){const c=this.cw;if(!c)return;if(m.a==='art'){e.cwArted=1;this.emit({k:'cw',a:'art',i:e.id,c:m.c,s:m.s})}else if(m.a==='px')this.cwTake(e,m.i);else if(m.a==='ta')this.cwDoTaunt(e);else if(m.a==='v')this.cwVentSet(e,m.i);else if(m.a==='an')this.cwAns(e,m.i)},
 cwVentSet(e,i){if(i>=M.VENTS.length)return;if(i>=0&&!(e.cwV>=0)&&!this.cwUp(e))return;const w=e.cwV;e.cwV=i;if(i<0)e.cwInv=Math.max(e.cwInv,this.t+.5);if((w>=0)!==(i>=0))this.emit({k:'cw',a:'vt',i:e.id,v:i,x:e.pos.x,z:e.pos.z})},
 cwTake(e,i){const c=this.cw,p=c.px[i];if(c.five||!p||!p.on||!this.cwUp(e)||this.cwSat(p))return;if(e.peer!==undefined&&D(p.x,p.z,e.pos.x,e.pos.z)>6)return;const s=this.cwStat(e.id);s.px++;const cb=e.cwCb+1;s.best=Math.max(s.best,cb);this.emit({k:'cw',a:'px',i:e.id,n:i,c:cb})},
 cwAns(e,v){const c=this.cw,f=c.foes.find(q=>q.k===8&&q.ask===e.id);if(!f)return;f.ask=-1;if(v){f.st=0;f.cd=24/c.df;f.far=5;this.emit({k:'cw',a:'yes',i:e.id})}else{f.st=2;f.t=0;f.cd=16;this.cwHit(e,8,{})}},
 cwDoTaunt(e){const c=this.cw;if(!this.cwUp(e)||this.t<(e.cwTn||0)-.25)return;e.cwTn=this.t+.9;e.cwTa=this.t+(e.peer!==undefined?.46:.38);this.emit({k:'cw',a:'ta',i:e.id});for(const f of c.foes)if(f.k===12&&f.st===1&&D(f.x,f.z,e.pos.x,e.pos.z)<4){f.st=0;f.t=0;f.cd=9+R()*4;f.run=1.6;this.cwFx('meow',f)}if(c.K&&c.st==='boss')this.cwBoss7(e,7)},
 // ------------------------------------------------------------------ somebody gets hit
 cwHit(e,src,o={}){const c=this.cw;if(!this.cwFree(e)||e.cwInv>this.t||this.over||c.st==='clear'||c.st==='wait')return false;
  if(o.par){if(e.cwTa>this.t){this.cwParry(e,src,o);return true}
   if(e.bot&&!o.b){const p={Easy:.30,Normal:.42,Hard:.42}[this.diff]||.4;if(R()<p){this.cwDoTaunt(e);this.cwParry(e,src,o);return true}}
   // a guest's taunt needs a moment to get here
   if(e.peer!==undefined&&!o.late){c.late.push({t:this.t+.15,e,src,o:Object.assign({late:1},o)});return true}}
  const n=o.n||1;e.hp=Math.max(0,e.hp-HEART*n);e.cwInv=this.t+2.1;e.cwCb=0;const s=this.cwStat(e.id);s.hit++;this.emit({k:'cw',a:'hit',i:e.id,s:src,h:Math.round(e.hp/HEART)});
  if(o.x!==undefined){const a=e.pos.x-o.x,b=e.pos.z-o.z,l=Math.hypot(a,b)||1;this.emit({k:'st',i:e.id,s:'kb',vx:a/l*8,vy:4,vz:b/l*8},e.id)}
  if(e.hp<=0){e.knocked=true;e.cwDn=(e.cwDn||0)+1;e.cwRv=0;s.down++;this.emit({k:'cw',a:'down',i:e.id,s:src});if(!this.list.some(q=>this.cwUp(q)))this.cwLose()}return true},
 cwParry(e,src,o){const s=this.cwStat(e.id);s.par++;e.cwInv=Math.max(e.cwInv,this.t+.45);e.cwTn=0;const crit=R()<.2;this.emit({k:'cw',a:'par',i:e.id,s:src,cr:crit?1:0});if(o.f)o.f(e);if(this.cw.K&&this.cw.st==='boss')this.cwBoss7(e,crit?38:19)},
 cwRaise(e,by){e.knocked=false;e.hp=HEART;e.cwInv=this.t+2.5;e.cwRv=0;if(by){this.cwStat(by.id).rev++}this.emit({k:'cw',a:'up',i:e.id,b:by?by.id:-1})},
 cwLose(){const c=this.cw;if(this.over||c.done)return;c.done=1;this.emit({k:'cw',a:'end',w:0,r:c.r,sv:this.cwSv()})},
 cwSv(){return[...this.cw.sv].map(([i,s])=>[i,s.px,s.par,s.rev,s.hit,s.best,s.down])},
 // ================================================================== the host's clock
 cwHost(dt){const c=this.cw,t=this.t;if(this.over)return;for(let i=c.late.length-1;i>=0;i--){const q=c.late[i];if(t>=q.t){c.late.splice(i,1);this.cwHit(q.e,q.src,q.o)}}
  // friends help each other up
  for(const e of this.list)if(e.alive&&e.knocked){const h=this.list.find(q=>q!==e&&this.cwFree(q)&&D(q.pos.x,q.pos.z,e.pos.x,e.pos.z)<2.3);e.cwRv=h?e.cwRv+dt/(2.4+1.1*Math.max(0,(e.cwDn||0)-1)):Math.max(0,e.cwRv-dt*.6);if(e.cwRv>=1)this.cwRaise(e,h)}
  if(c.st==='wait'){if(c.t>=c.hold&&!this.filming)this.cwRound(1)}
  else if(c.st==='new'){if(c.t>3.4)this.cwSt('play')}
  else if(c.st==='play'){if(c.five)this.cwFiveHost(dt);else if(c.left<=5&&c.left>0&&c.r%3===0&&c.fiveR!==c.r)this.cwFiveGo();if(!c.px.some(p=>p.on)){this.cwSt('clear');for(const f of c.foes)f.st=0}}
  else if(c.st==='clear'){if(c.t>3.2){if(c.r>=9)this.cwBossGo();else this.cwRound(c.r+1)}}
  if((c.st==='play'||c.st==='new')&&!(c.five&&t<c.five.go)){if(this.cwLooking()===2)this.cwStare();else this.cwFoes(dt);if(!c.five)this.cwEvents(dt)}
  if(c.st==='boss')this.cwBossTick(dt);
  if(c.st==='play'||c.st==='boss')this.cwHazards(dt)},
 cwSt(s){this.emit({k:'cw',a:'st',s})},
 cwRound(r){const c=this.cw,N=this.list.length,n=Math.min(110,Math.round(30+r*5+N*4)),nf=r>1?c.order[(r-2)%c.order.length]:0;c.pud=[];c.lk=null;for(const e of this.list){e.cwDn=0;if(e.knocked)this.cwRaise(e,null);else if(r>1&&e.hp<e.maxHp)e.hp=Math.min(e.maxHp,e.hp+HEART)}
  // everybody who has joined so far; from round seven on they take turns
  let act=c.order.slice(0,r-1);if(r>=7){const rest=act.filter(k=>k!==nf).map(k=>[R(),k]).sort((a,b)=>a[0]-b[0]).slice(0,4).map(q=>q[1]);act=[nf,...rest]}
  c.joined[nf]=c.joined[nf]||r;this.emit({k:'cw',a:'rd',r,n,s:(this.seed|0)+r*977,nf,ac:[0,...act]});
  // where they come from: as far from everybody as the ship allows
  const old=c.foes;c.foes=[0,...act].map((k,i)=>{const o=old.find(f=>f.k===k);if(o){o.st=0;o.cd=3+R()*5;return o}const p=this.cwFar(i);return{k,x:p[0],z:p[1],yaw:0,st:0,t:0,cd:4+i*1.4+R()*4,aux:0,vx:0,vz:0,tg:-1,ask:-1,id:k,mad:0}})},
 cwFar(i){let b=[0,0],bd=-1;for(let k=0;k<14;k++){const v=M.ROOMS[(k*4+i)%9],m=M.roomMid(v);let d=99;for(const e of this.list)if(this.cwUp(e))d=Math.min(d,D(e.pos.x,e.pos.z,m.x,m.z));d+=R()*12;if(d>bd){bd=d;b=[m.x,m.z]}}return b},
 // whoever moves while they look loses a heart. Everybody gets a moment to stop, and guests a little longer
 cwStare(){const c=this.cw,p=(this.t-c.lk.t0)%3.3-1.35;for(const e of this.list){if(!this.cwFree(e)||p<(e.peer!==undefined?.6:.36))continue;if(Math.hypot(e.vel.x,e.vel.z)>1.5)this.cwHit(e,30,{})}},
 // is anybody looking at this spot? Not through walls
 cwSeen(f){for(const e of this.list){if(!this.cwFree(e))continue;const a=f.x-e.pos.x,b=f.z-e.pos.z,l=Math.hypot(a,b);if(l>34)continue;if(l>1.2&&(a*-Math.sin(e.yaw)+b*-Math.cos(e.yaw))/l<.58)continue;if(M.clearLine(e.pos.x,e.pos.z,f.x,f.z))return e}return null},
 cwPick(f,far){let b=null,bs=1e9;for(const e of this.list){if(!this.cwFree(e))continue;const s=far?R()*20:D(e.pos.x,e.pos.z,f.x,f.z)+(e.id===f.tg?-5:0)+(f.vary?((e.id*37+f.vary*13)%17):0);if(s<bs){bs=s;b=e}}f.tg=b?b.id:-1;return b},
 cwGo(f,x,z,v,dt,k=5){const a=x-f.x,b=z-f.z,l=Math.hypot(a,b)||1,w=Math.min(v,l*4);f.vx=lerp(f.vx,a/l*w,1-Math.exp(-k*dt));f.vz=lerp(f.vz,b/l*w,1-Math.exp(-k*dt));f.x+=f.vx*dt;f.z+=f.vz*dt},
 cwFace(f,x,z,dt,k=8){const a=Math.atan2(x-f.x,z-f.z);let d=(a-f.yaw)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;f.yaw+=d*(1-Math.exp(-k*dt))},
 // ================================================================== the foes, one after another
 cwFoes(dt){const c=this.cw,df=c.df,play=c.st==='play';for(const f of c.foes){if(f.ice>this.t||f.k===13)continue;f.t+=dt;f.cd-=dt*df;let e=this.ents.get(f.tg);if(!e||!this.cwFree(e)||(f.nx=(f.nx||0)-dt)<0&&f.st===0){f.nx=5+R()*4;f.vary=f.k?R()*9|0:(R()<.4?R()*9|0:0);e=this.cwPick(f)}
   if(!e){f.vx*=.9;f.vz*=.9;f.st=f.k===0?0:f.st;continue}const P=e.pos,l=D(P.x,P.z,f.x,f.z);
   switch(f.k){
   case 0:{f.mad=c.r>=5?1:0;if(f.st===1){if(f.t>2.4)f.st=0;break}let v=(3.7+c.r*.09)*df;if(f.mad)v=(l<5?4.1:6.2)*df;if(!play)v*=.4;this.cwGo(f,P.x,P.z,v,dt,4);this.cwFace(f,P.x,P.z,dt);for(const q of this.list)if(this.cwFree(q)&&q.pos.y-OY<3&&D(q.pos.x,q.pos.z,f.x,f.z)<1.35&&this.cwHit(q,0,{n:4})){f.st=1;f.t=0;f.vx=f.vz=0;break}break}
   case 1:{f.mad=c.r>=(c.joined[1]||0)+2?1:0;if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z)+dt*.0+.35*Math.sin(f.t*.4),q=12.5;this.cwGo(f,clamp(P.x+Math.sin(a+.12)*q,-46,46),clamp(P.z+Math.cos(a+.12)*q,-31,31),6.5,dt,2.5);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<19){f.st=1;f.t=0;f.n=f.mad?2+(R()*2|0):1;this.cwFx('rattle',f)}}
     else if(f.st===1){f.vx*=.85;f.vz*=.85;if(f.t<.5)this.cwFace(f,P.x,P.z,dt,16);if(f.t>(f.mad?.62:.95)/df){f.st=2;f.t=0;f.hit=new Set();this.cwFx('charge',f)}}
     else{const v=(f.mad?25:21)*df;f.x+=Math.sin(f.yaw)*v*dt;f.z+=Math.cos(f.yaw)*v*dt;for(const q of this.list)if(!f.hit.has(q.id)&&this.cwFree(q)&&q.pos.y-OY<2.6&&D(q.pos.x,q.pos.z,f.x,f.z)<1.35){f.hit.add(q.id);this.cwHit(q,1,{par:1,x:f.x,z:f.z})}if(f.t>1.0){f.st=--f.n>0?1:0;f.t=0;f.cd=5.5+R()*3;f.vx=f.vz=0}}break}
   case 2:{f.x=0;f.z=-80;if(play&&f.cd<0){f.cd=9.5+R()*4;const a=(R()<.5?0:Math.PI/2)+(R()<.5?Math.PI:0),k=R()<.35?.8:0;this.emit({k:'cw',a:'tr',x:+(P.x+(e.vel.x||0)*k).toFixed(1),z:+(P.z+(e.vel.z||0)*k).toFixed(1),q:+a.toFixed(3),w:+(1.75/df).toFixed(2)})}break}
   case 3:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a)*8,P.z+Math.cos(a)*8,5,dt,2.5);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<13){f.st=1;f.t=0;f.n=3;f.aux=0}}else{f.vx*=.9;f.vz*=.9;this.cwFace(f,P.x,P.z,dt,12);f.aux=clamp(f.t/.5,0,1);if(f.t>.55){f.t=0;f.aux=0;this.emit({k:'cw',a:'pan',x:+P.x.toFixed(2),z:+P.z.toFixed(2),f:[+f.x.toFixed(1),+f.z.toFixed(1)],d:+(1.05/df).toFixed(2)});if(--f.n<=0){f.st=0;f.cd=7+R()*4}}}break}
   case 4:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z),q=f.cd<0?2:7;this.cwGo(f,P.x+Math.sin(a)*q,P.z+Math.cos(a)*q,f.cd<0?9.5:5,dt,4);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<3){f.st=1;f.t=0;this.cwFx('wind',f)}}
     else if(f.st===1){const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a)*2,P.z+Math.cos(a)*2,14,dt,9);this.cwFace(f,P.x,P.z,dt,16);f.aux=clamp(f.t/(1.25/df),0,1);if(f.aux>=1){f.st=2;f.t=0;f.done=0}}
     else{if(!f.done&&f.t>.07){f.done=1;if(D(P.x,P.z,f.x,f.z)<4.6)this.cwHit(e,4,{par:1,x:f.x,z:f.z});this.cwFx('punch',f)}f.vx*=.8;f.vz*=.8;if(f.t>.6){f.st=0;f.aux=0;f.cd=8.5+R()*4;f.vary=R()*9|0;f.nx=0}}break}
   case 5:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a)*6,P.z+Math.cos(a)*6,5.5,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<9){f.st=1;f.t=0;this.cwFx('disco',f)}}
     else if(f.st===1){f.vx*=.9;f.vz*=.9;if(f.t>1.6){f.st=2;f.t=0;c.spot={x:P.x,z:P.z,i:e.id,h:0}}}
     else{const s=c.spot;this.cwFace(f,s?s.x:P.x,s?s.z:P.z,dt);if(s){const v=5.0*df,a=P.x-s.x,b=P.z-s.z,q=Math.hypot(a,b)||1,w=Math.min(v*dt,q);s.x+=a/q*w;s.z+=b/q*w;s.h=q<2.0&&e.pos.y-OY<4?s.h+dt:Math.max(0,s.h-dt*1.5);if(s.h>.95){s.h=-1;this.cwHit(e,5,{par:1})}}if(f.t>5.4||!s){c.spot=null;f.st=0;f.cd=11+R()*4;f.nx=0}}break}
   case 6:{const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a)*7,P.z+Math.cos(a)*7,4.6,dt,2.5);this.cwFace(f,P.x,P.z,dt);if(f.st&&f.t>1.4)f.st=0;if(play&&f.cd<0&&l<13){f.st=1;f.t=0;f.cd=12+R()*4;f.nx=0;const n=2+Math.min(3,(c.r/3)|0);if(e.bot)e.cwBl=this.t+2.4;this.emit({k:'cw',a:'pop',i:e.id,n,s:R()*1e6|0})}break}
   case 7:{const a=f.t*.5;f.home=f.home||[f.x,f.z];if(c.duck){f.st=1;this.cwGo(f,P.x+Math.sin(a*3)*4,P.z+Math.cos(a*3)*4,6.5,dt,3);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt)}else{f.st=0;this.cwGo(f,P.x+Math.sin(a)*9,P.z+Math.cos(a)*9,3.6,dt,2);this.cwFace(f,P.x,P.z,dt,3);if(play&&f.cd<0&&c.left>8){f.cd=48;const s=M.pixelSpots(R()*1e6|0,24).map(q=>[Math.min(...this.list.filter(e2=>this.cwUp(e2)).map(e2=>D(e2.pos.x,e2.pos.z,q[0],q[1]))),q]).sort((x,y)=>y[0]-x[0])[R()*4|0];if(s)this.emit({k:'cw',a:'duck',x:s[1][0],z:s[1][1],t:Math.round(30/Math.sqrt(df))})}}break}
   case 8:{if(f.st===1){const q=this.ents.get(f.ask);if(!q||!this.cwFree(q)){f.st=0;f.ask=-1;f.cd=8;break}this.cwGo(f,q.pos.x+Math.sin(q.yaw)*-2.6,q.pos.z+Math.cos(q.yaw)*-2.6,11,dt,6);this.cwFace(f,q.pos.x,q.pos.z,dt,14);if(q.bot&&f.t>1.5+R())this.cwAns(q,R()<.88?1:0);else if(f.t>7.4){this.emit({k:'cw',a:'askx',i:q.id});this.cwAns(q,0)}}
     else{const a=Math.atan2(f.x-P.x,f.z-P.z),q=f.cd<0?2.4:9;this.cwGo(f,P.x+Math.sin(a)*q,P.z+Math.cos(a)*q,f.cd<0?7.5:4,dt,3);this.cwFace(f,P.x,P.z,dt);if(f.st===2&&f.t>1.6)f.st=0;if(play&&f.st===0&&f.cd<0&&l<3.6){f.st=1;f.t=0;f.ask=e.id;f.nx=0;this.emit({k:'cw',a:'ask',i:e.id})}}break}
   case 9:{const w=this.cwSeen(f);this.cwFace(f,P.x,P.z,dt);if(w){f.st=0;f.vx=f.vz=0;f.sn=(f.sn||0)+dt;if(f.sn>7&&l>5){f.sn=0;const p=this.cwFar(3);f.x=p[0];f.z=p[1]}}else{f.sn=Math.max(0,(f.sn||0)-dt*.5);if(play){f.st=1;this.cwGo(f,P.x,P.z,8.2*df,dt,12)}}if(play&&l<1.5&&this.cwHit(e,9,{par:1,x:f.x,z:f.z})){const p=this.cwFar(5);f.x=p[0];f.z=p[1];f.sn=0;f.nx=0}break}
   case 10:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a+.1)*9,P.z+Math.cos(a+.1)*9,5,dt,2.5);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<14){f.st=1;f.t=0;f.n=3}}
     else if(f.st===1){f.vx*=.8;f.vz*=.8;this.cwFace(f,P.x,P.z,dt,14);f.aux=clamp(f.t/.42,0,1);if(f.t>.42){f.st=2;f.t=0;f.aux=0;const T=.95/df,q=[P.x+(e.vel.x||0)*.3,P.z+(e.vel.z||0)*.3];f.a=[f.x,f.z,q[0],q[1],T];this.emit({k:'cw',a:'pan',rt:1,x:+q[0].toFixed(1),z:+q[1].toFixed(1),f:[+f.x.toFixed(1),+f.z.toFixed(1)],d:+T.toFixed(2),r:2.0})}}
     else{const A=f.a,u=clamp(f.t/A[4],0,1);f.aux=u;f.x=lerp(A[0],A[2],u);f.z=lerp(A[1],A[3],u);if(u>=1){this.emit({k:'cw',a:'pud',x:+f.x.toFixed(1),z:+f.z.toFixed(1)});f.vx=f.vz=0;f.t=0;f.aux=0;if(--f.n>0)f.st=1;else{f.st=0;f.cd=8+R()*4;f.nx=0}}}break}
   case 11:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z)+Math.sin(f.t*.5)*.5;this.cwGo(f,P.x+Math.sin(a)*8,P.z+Math.cos(a)*8,5,dt,2.5);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,5);if(play&&!c.five&&f.cd<0&&l<13&&c.left>6&&c.left<c.n-3){f.st=1;f.t=0;this.cwFx('meow',f)}}
     else if(f.st===1){this.cwGo(f,P.x,P.z,9.4*df,dt,6);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,12);if(l<1.6&&P.y-OY<2){if(e.cwTa>this.t||e.bot&&R()<.35){this.cwParry(e,11,{})}else{const off=c.px.map((p,i)=>[p.on?1e9:D(p.x,p.z,f.x,f.z),i]).filter(q=>q[0]<1e8).sort((a,b)=>a[0]-b[0]).slice(1,4).map(q=>q[1]);this.emit({k:'cw',a:'cat',i:e.id,p:off})}f.st=2;f.t=0}else if(f.t>4.5||c.five){f.st=0;f.cd=7+R()*4;f.nx=0}}
     else{const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,f.x+Math.sin(a)*9,f.z+Math.cos(a)*9,9,dt,6);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,12);if(f.t>2.4){f.st=0;f.cd=12+R()*5;f.nx=0}}break}
   case 12:{if(f.st===1){f.vx=f.vz=0;this.cwFace(f,P.x,P.z,dt,3);if(c.five||!c.px.some(p=>p.on&&D(p.x,p.z,f.x,f.z)<1.3)){f.st=0;f.cd=5}}
     else if(f.run>0){f.run-=dt;const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,f.x+Math.sin(a)*9,f.z+Math.cos(a)*9,11,dt,7);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,12)}
     else{let b=null,bd=1e9;if(play&&!c.five&&f.cd<0)for(const p of c.px)if(p.on){const d=D(p.x,p.z,P.x,P.z)+D(p.x,p.z,f.x,f.z)*.3;if(d>3&&d<bd){bd=d;b=p}}if(b){this.cwGo(f,b.x,b.z,8.5*df,dt,6);if(D(f.x,f.z,b.x,b.z)<.5){f.x=b.x;f.z=b.z;f.st=1;f.t=0}}else{const a=f.t*.4;this.cwGo(f,P.x+Math.sin(a)*8,P.z+Math.cos(a)*8,4,dt,2)}this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,8)}break}
   }f.x=clamp(f.x,-50,50);if(f.k!==2)f.z=clamp(f.z,-34,34)}
  // the cereal
  if(c.duck){const d=c.duck;for(const e of this.list)if(this.cwUp(e)&&D(e.pos.x,e.pos.z,d.x,d.z)<1.7){this.emit({k:'cw',a:'dk1',i:e.id});if(e.hp<e.maxHp)e.hp=Math.min(e.maxHp,e.hp+HEART);break}if(c.duck&&(d.t-=dt)<0){this.emit({k:'cw',a:'dk0'});for(const e of this.list)this.cwHit(e,7,{})}}},
 cwFx(n,f){this.emit({k:'cw',a:'fx',n,x:+f.x.toFixed(1),z:+f.z.toFixed(1)})},
 // ================================================================== things that fall, roll and race: the same on every machine, but only the host counts hits
 cwHazards(dt){const c=this.cw,t=this.t;
  for(const q of c.O){if(q.dead)continue;if(t>=q.t1){q.dead=1;const r=q.r;for(const e of this.list)if(this.cwFree(e)&&e.pos.y-OY<1.9&&D(e.pos.x,e.pos.z,q.x,q.z)<r)this.cwHit(e,q.src,{par:1,x:q.x,z:q.z})}}
  for(const q of c.L){const a=t-q.t1;if(a<-.05)continue;const h=a*46-52;for(const e of this.list){if(q.hit.has(e.id)||!this.cwFree(e)||e.pos.y-OY>3)continue;const x=e.pos.x-q.x,z=e.pos.z-q.z,al=x*q.dx+z*q.dz,pe=Math.abs(x*q.dz-z*q.dx);if(pe<1.55&&al<h+2.6&&al>h-13){q.hit.add(e.id);this.cwHit(e,2,{par:1,x:e.pos.x-q.dz*(R()<.5?1:-1),z:e.pos.z+q.dx})}}}
  for(const q of c.W){const a=t-q.t0;if(a<0)continue;const r=a*q.v;for(const e of this.list){if(q.hit.has(e.id)||!this.cwFree(e))continue;const d=D(e.pos.x,e.pos.z,q.x,q.z);if(Math.abs(d-r)<.55){if(e.pos.y-OY<.62){q.hit.add(e.id);this.cwHit(e,q.src,{par:1,x:q.x,z:q.z})}else if(d<r)q.hit.add(e.id)}}}
  // balls, the golden pixel and little bombs walk by themselves
  for(let i=c.foes.length-1;i>=0;i--){const f=c.foes[i];if(f.k<20&&f.k!==13)continue;f.t+=c.st==='boss'?dt:0;if(f.k===20){f.x+=f.vx*dt;const m=1.2;if(!M.cellAt(f.x+Math.sign(f.vx)*m,f.z)){f.vx*=-1;f.x+=f.vx*dt*2;this.cwFx('clonk',f)}f.z+=f.vz*dt;if(!M.cellAt(f.x,f.z+Math.sign(f.vz)*m)){f.vz*=-1;f.z+=f.vz*dt*2;this.cwFx('clonk',f)}f.yaw=Math.atan2(f.vx,f.vz);for(const e of this.list)if(this.cwFree(e)&&e.pos.y-OY<2.2&&D(e.pos.x,e.pos.z,f.x,f.z)<1.75)this.cwHit(e,20,{par:1,x:f.x,z:f.z,f:()=>{f.vx*=-1;f.vz*=-1}});if(f.t>15)c.foes.splice(i,1)}
   else if(f.k===21){this.cwGold(f,dt);if(f.t>16||f.got)c.foes.splice(i,1)}
   else if(f.k===13){let b=null;for(const e of this.list)if(this.cwUp(e)&&D(e.pos.x,e.pos.z,f.x,f.z)<2.2)b=e;const e=this.cwPick(f);if(e)this.cwFace(f,e.pos.x,e.pos.z,dt,4);if(b){b.hp=Math.min(b.maxHp,b.hp+HEART);this.emit({k:'cw',a:'thumb',i:b.id,x:f.x,z:f.z});c.foes.splice(i,1)}else if(f.t>17)c.foes.splice(i,1)}
   else if(f.k===22){const e=this.cwPick(f);if(e){this.cwGo(f,e.pos.x,e.pos.z,5.4*c.df,dt,3);this.cwFace(f,e.pos.x,e.pos.z,dt,12)}let bang=f.t>8;if(e&&D(e.pos.x,e.pos.z,f.x,f.z)<1.25&&this.cwFree(e)){if(e.cwInv>t){f.x-=f.vx*dt*6}else{bang=true;this.cwHit(e,22,{par:1,x:f.x,z:f.z,f:q=>this.cwBoss7(q,25)})}}if(bang){this.emit({k:'cw',a:'bang',x:f.x,z:f.z});c.foes.splice(i,1)}}}
  for(const L of[c.O,c.L,c.W])for(let i=L.length-1;i>=0;i--)if(t>L[i].end)L.splice(i,1)},
 cwGold(f,dt){let nx=0,nz=0,b=null,bd=99;for(const e of this.list){if(!this.cwUp(e))continue;const d=D(e.pos.x,e.pos.z,f.x,f.z);if(d<bd){bd=d;b=e}}if(b&&bd<1.5){f.got=1;b.hp=Math.min(b.maxHp,b.hp+HEART);this.emit({k:'cw',a:'gold',i:b.id});return}
  if((f.pk=(f.pk||0)-dt)<0){f.pk=.4;let bs=-1e9;for(let k=0;k<12;k++){const a=k/12*TAU,x=f.x+Math.sin(a)*2.6,z=f.z+Math.cos(a)*2.6,c0=M.navI(x,z);if(c0<0||!M.NAVG[c0]||!M.clearLine(f.x,f.z,x,z))continue;let s=R()*1.5+(Math.sin(a)*f.vx+Math.cos(a)*f.vz)*.12;for(const e of this.list)if(this.cwUp(e))s+=Math.min(12,D(e.pos.x,e.pos.z,x,z))*(D(e.pos.x,e.pos.z,f.x,f.z)<9?1:.08);if(s>bs){bs=s;f.gx=x;f.gz=z}}}nx=(f.gx||f.x)-f.x;nz=(f.gz||f.z)-f.z;const l=Math.hypot(nx,nz)||1,v=bd<9?7.6:3;f.vx=lerp(f.vx,nx/l*v,dt*9);f.vz=lerp(f.vz,nz/l*v,dt*9);const x=f.x+f.vx*dt,z=f.z+f.vz*dt;if(M.navI(x,f.z)>=0&&M.NAVG[M.navI(x,f.z)])f.x=x;if(M.navI(f.x,z)>=0&&M.NAVG[M.navI(f.x,z)])f.z=z;f.yaw=Math.atan2(f.vx,f.vz)},
 // ================================================================== something always happens
 cwEvents(dt){const c=this.cw,df=c.df;for(const f of c.foes)if(f.k>=20||f.k===13)f.t+=dt;if(c.st!=='play')return;
  if(c.car>0){c.car-=dt;if((c.cp=(c.cp||0)-dt)<0){c.cp=.85/df;for(const e of this.list)if(this.cwFree(e)&&R()<.85)this.emit({k:'cw',a:'spk',x:+e.pos.x.toFixed(1),z:+e.pos.z.toFixed(1),d:+(.85/df).toFixed(2)})}}
  if(c.r<3||(c.evT-=dt*df)>0||c.left<6)return;c.evT=21+R()*11;let k=R()*EVS.length|0;if(k===c.evL)k=(k+1)%EVS.length;c.evL=k;this.cwEvent(k)},
 cwEvent(k){const c=this.cw;this.emit({k:'cw',a:'ev',n:k});const any=this.cwPick({x:0,z:0,tg:-1},1);
  if(k===2)for(let i=0;i<3;i++){const p=this.cwFar(i*3),a=.785+(R()*4|0)*1.571+(R()-.5)*.5,v=12.5*c.df;c.foes.push({k:20,x:p[0],z:p[1],yaw:a,vx:Math.sin(a)*v,vz:Math.cos(a)*v,st:0,t:0,cd:0,aux:i,tg:-1,ask:-1,id:30+i})}
  else if(k===4&&any){for(let i=0;i<2;i++)this.emit({k:'cw',a:'ring',x:+any.pos.x.toFixed(1),z:+any.pos.z.toFixed(1),v:+(8.5*c.df).toFixed(1),d:2.2+i*2.6,s:24})}
  else if(k===5)c.car=9;
  else if(k===8){const p=this.cwFar(2),q=M.navP(M.navNear(p[0],p[1]));c.foes.push({k:13,x:q[0],z:q[1],yaw:0,vx:0,vz:0,st:0,t:0,cd:0,aux:0,tg:-1,ask:-1,id:41})}
  else if(k===6){const p=this.cwFar(5);const q=M.navP(M.navNear(p[0],p[1]));c.foes.push({k:21,x:q[0],z:q[1],yaw:0,vx:0,vz:0,st:0,t:0,cd:0,aux:0,tg:-1,ask:-1,id:40})}},
 // ================================================================== the snapshot
 cwSnap(){const c=this.cw;if(!c)return undefined;const r=v=>Math.round(v*100)/100,K=c.K;return{f:c.foes.map(f=>[f.id,f.k,r(f.x),r(f.z),r(f.yaw),f.st,r(f.aux||0),f.mad?1:0]),s:c.spot?[r(c.spot.x),r(c.spot.z),r(Math.max(0,c.spot.h)),c.spot.i]:0,v:this.list.map(e=>[e.id,e.cwV,Math.round((e.cwRv||0)*20)]),k:K?[r(K.x),r(K.z),r(K.yaw),r(K.y),K.st,Math.round(K.hp),K.max,K.mad?1:0]:0,st:c.st,r:c.r,fv:c.five?[Math.round(c.five.T),...c.px.map(p=>r(p.k||0))]:0,p:c.st==='play'&&(c.sn=(c.sn||0)+1)%10===0?c.px.map(p=>p.on?1:0).join(''):undefined}},
 cwApply(m){const c=this.cw;if(!c)return;const L=[];for(const q of m.f){let f=c.foes.find(x=>x.id===q[0]);if(!f){f={id:q[0],k:q[1],x:q[2],z:q[3],yaw:q[4],t:0}}f.gx=q[2];f.gz=q[3];f.gw=q[4];if(f.st!==q[5])f.t=0;f.st=q[5];f.aux=q[6];f.mad=q[7];L.push(f)}c.foes=L;c.spot=m.s?Object.assign(c.spot||{x:m.s[0],z:m.s[1]},{gx:m.s[0],gz:m.s[1],h:m.s[2],i:m.s[3]}):null;for(const v of m.v){const e=this.ents.get(v[0]);if(e){if(e!==this.me)e.cwV=v[1];e.cwRv=v[2]/20}}if(m.p&&m.p.length===c.px.length&&m.r===c.r){let n=0;c.px.forEach((p,i)=>{const o=+m.p[i];if(o&&!p.on&&!(p.w>this.t))p.on=1;else if(!o&&p.on&&!(p.w0>this.t)){if(p.w0)p.on=0;else p.w0=this.t+1}if(p.on)n++});c.left=n}   // a pixel the host did not give you comes back
  if(m.fv&&c.five){if(Math.abs(c.five.T-m.fv[0])>2)c.five.T=m.fv[0];for(let i=0;i<5;i++)if(c.px[i])c.px[i].k=m.fv[i+1]}
  if(m.k&&c.K){const K=c.K;K.gx=m.k[0];K.gz=m.k[1];K.gw=m.k[2];K.gy=m.k[3];K.st=m.k[4];K.hp=m.k[5];K.max=m.k[6];K.mad=m.k[7]}},
 cwEase(dt){const c=this.cw,k=1-Math.exp(-13*dt),A=(o,q)=>{if(o.gx===undefined)return;if(Math.hypot(o.gx-o.x,o.gz-o.z)>9){o.x=o.gx;o.z=o.gz}o.x=lerp(o.x,o.gx,k);o.z=lerp(o.z,o.gz,k);if(q){let d=(o.gw-o.yaw)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;o.yaw+=d*k}};for(const f of c.foes){f.t+=dt;A(f,1)}if(c.spot)A(c.spot);if(c.K){A(c.K,1);if(c.K.gy!==undefined)c.K.y=lerp(c.K.y,c.K.gy,k)}}
};
void THREE;void RAD;void line;
