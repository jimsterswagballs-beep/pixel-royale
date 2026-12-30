// v123 "Pixel Panic", the rules. Everybody on board is one crew: get every pixel, live through ten rounds, then beat Boom King. Bots fill the crew.
//  host   decides everything: rounds, foes, hits, events, the boss, bots. crewSnap() goes along with every snapshot, one-off things are 'cw' events
//  guest  moves itself, picks up pixels itself (the host checks), and says when it taunts, uses a vent or answers Carl: {t:'cw',a:…}
//  this.cw   st: wait new play clear boss over · r round · px pixels · foes · L lines (trains) · O marks on the floor · ev event · K boss
// 30 health is one heart. Nobody is ever really dead: at zero you lie down (knocked) until the next round gets you up. Nobody can help you before that (v124).
import * as THREE from 'three';
import {clamp,lerp,mulberry32} from './data.js';
import {R as RAD} from './shared.js';
import {CHARS} from './data.js';
import * as M from './crewmap.js';
import {FOES,FOE_ORDER,foePics} from './crewfoes.js';
const R=Math.random,TAU=Math.PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),HEART=30,OY=M.OY;
export const EVS=[['Lights out','bulb','#8a9ac8','Stay close to somebody',9.5],['Low gravity','ufo','#c9a0ff','Jump. Jump high',11],['Bowling night','bomb','#5ad0ff','Three balls. You are the pins',15],['Jelly','jelly','#ff5a8a','Somebody sneezed jelly on you',9.5],['Jump rope','bolt','#ff5a4a','Jump over the red ring',7],['Bad carpet','grad','#ff8a3a','Do not stand still',9],['The golden pixel','star','#ffd23d','Catch it! It is worth a heart',16],['They are looking','eye','#ff4a5a','When they stare at you, do not move',11],['Thumbs is here','cat','#8dff9a','Find the good cat. He helps everybody',17],
 ['Upside down','swirl','#ff9ad8','Your floor is now the ceiling',9],['Rush hour','horn','#ff5a4a','All the trains are late, and all of them are here',9],['Swap','duo','#5affc8','Everybody is somebody else',2.5],['Fast forward','clock','#ffe23d','Somebody is sitting on the remote',10],['Magnet','gem','#ff5a7a','Pixels come to you',11],['Fake pixels','warn','#ff4a6a','The ones that shake go boom',14],['Four small hugs','heart','#ffb52e','They are little, and they are quick',11],['Mirror','mask','#a8c8ff','Left is right and right is left',9],['Cold snap','flake','#9fe8ff','Mind the icicles',11],['Everybody is huge','up','#8dff9a','Big feet pick up more',12],['Find Wobble','heart','#ff4a4a','Granny Crumb lost him. Drop everything',30]];
export const KN=()=>CHARS;
const DF={Easy:.88,Normal:1.14,Hard:1.38},EVGAP=60;   // v126: everything a bit quicker; seconds between two events
const line=(q,x,z)=>[Math.sin(q),Math.cos(q),x,z];
export const crewSim={
 get crewOn(){return this.gm==='crew'},
 cwSetup(){this.cw=null;document.body.classList.toggle('crew',this.gm==='crew');if(this.gm!=='crew')return;foePics();
  const lo=(this.app.settings||{}).quality==='Low',S=M.buildShip(lo);const c=this.cw={S,st:'wait',t:0,r:0,px:[],left:0,n:0,foes:[],L:[],O:[],W:[],late:[],ev:null,evT:14,sv:new Map(),order:[],act:[],duck:null,df:(DF[this.diff]||1)*([0,.84,.93][this.list.length]||1),K:null,spot:null,joined:{},hm:0,on:{},fk:[],dh:{},X:{},sc:0,boo:[]};
  const rr=mulberry32((this.seed|0)+31);c.order=FOE_ORDER.map(k=>[rr(),k]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
  // the player's own Derere always turns up in round three, and somebody new is always there in round two
  c.order.splice(c.order.indexOf(9),1);{const i=c.order.findIndex(k=>k>13);if(i>0){const[k]=c.order.splice(i,1);c.order.unshift(k)}}c.order.splice(2,0,9);
  // v129: so do Random Kid and Yee, one in round two and the other in round three
  // v132: with Flip Flop and Angry Man there are four of them: two in rounds two and three, the other two in round four
  {const a=[55,56,57,58].map(k=>[rr(),k]).sort((p,q)=>p[0]-q[0]).map(q=>q[1]);c.order=c.order.filter(k=>k!==9&&!a.includes(k));c.order.unshift(a[0],a[1],9,a[2],a[3])}
  // the island is put away: nothing of it is drawn while you are up here
  const keep=new Set([this.dynamic,this.camera,this.hemi,this.sun,this.sun.target]);for(const k in this.fx){const o=this.fx[k];if(o&&o.isObject3D)keep.add(o)}c.hid=[];for(const o of this.scene.children)if(!keep.has(o)&&o.visible){o.visible=false;c.hid.push(o)}
  if(this.busMesh)this.busMesh.visible=false;this.dynamic.add(S.root,S.deck,S.sky);c.fog=[this.scene.fog.near,this.scene.fog.far,this.camera.far];this.scene.fog.near=2000;this.scene.fog.far=4000;this.camera.far=2200;this.shad=this.sun.castShadow;this.sun.castShadow=false;
  const n=this.list.length;this.list.forEach((e,i)=>{const a=i/n*TAU+.4;e.drop=null;e.hp=e.maxHp=HEART*(n<=2?4:3);e.sh=e.ts=0;e.inv=[null,null,null,null,null,null];e.wi=-1;e.cur=0;e.pos.set(M.ST.x+Math.sin(a)*3.4,OY+.02,M.ST.z+Math.cos(a)*3.4);e.vel.set(0,0,0);e.yaw=a+Math.PI;e.rpos.copy(e.pos);if(e.tgt){e.tgt.x=e.pos.x;e.tgt.y=e.pos.y;e.tgt.z=e.pos.z;e.tgt.yaw=e.yaw}e.cwV=-1;e.cwInv=0;e.cwTa=0;e.cwCb=0;e.cwCt=0;e.cwRv=0;e.cwB=null;e.cwDs=0;e.cwBu=0;e.cwSelf=0;e.dl=[];e.md=null;e.cwH=null;e.cwBl=0;e.grounded=true;e.botSpeed=1.1;c.sv.set(e.id,{px:0,par:0,rev:0,hit:0,best:0,down:0})});
  this.state='play';this.storm.r=1e6;this.cwField=this.cwField||new M.Field();this.cwHudOn();this.cwFxOn();this.cwArtInit();this.cwSong(true)},
 cwClear(){const c=this.cw;if(c&&c.iv)clearInterval(c.iv);if(c){this.cwYeeOff();for(const id of[...(c.kids||new Map()).keys()])this.cwKidBye(id);this.cwDrawOff();this.cwFxOff();this.cwDealOff()}document.body.classList.remove('crew','cwout');if(!c)return;this.cw=null;if(this.cwCer&&this.cwCer.e){this.cwCer.e.pause();this.cwCer.on=false;this.cwCer.g.gain.value=0}this.cwHudOff();for(const o of c.hid)o.visible=true;this.cwVisFree(c);this.dynamic.remove(c.S.root,c.S.deck,c.S.sky);c.S.free();[this.scene.fog.near,this.scene.fog.far,this.camera.far]=c.fog;this.sun.castShadow=this.shad;this.chFx={};for(const e of this.list){e.botSpeed=0;e.knocked=false}},
 cwStat(id){const s=this.cw.sv;let q=s.get(id);if(!q)s.set(id,q={px:0,par:0,rev:0,hit:0,best:0,down:0});return q},
 // 0 nothing, 1 they are about to look, 2 they look
 cwLooking(){const k=this.cw.lk;if(!k)return 0;const u=this.t-k.t0;if(u<0)return 0;if(u>9.9){this.cw.lk=null;return 0}const p=u%3.3;return p<1.35?1:p<3.05?2:0},
 // a pixel with a cat on it
 cwSat(p){return this.cw.foes.some(f=>f.k===12&&f.st===1&&D(f.x,f.z,p.x,p.z)<1.3)},
 cwUp(e){return e.alive&&!e.knocked},
 cwFree(e){return this.cwUp(e)&&!(e.cwV>=0)},
 // ================================================================== every frame
 cwUpdate(dt){const c=this.cw,me=this.me;c.t+=dt;this.cwKeys(dt);for(const k in this.chFx)if(this.chFx[k]>0)this.chFx[k]-=dt;
  this.cwLocal(dt);if(this.role!=='client'){this.cwHost(dt);this.cwBots(dt)}
  for(const e of this.list){if(e!==me)this.updateRemoteMotion(e,dt);if(e.cwCt>0&&(e.cwCt-=dt)<=0)e.cwCb=0;if(c.pud&&c.pud.some(q=>D(q.x,q.z,e.pos.x,e.pos.z)<1.9)&&e.pos.y-OY<.5)e.cwSl=.2;this.cwPace(e,dt);if(e.cwSl>0)e.cwSl-=dt;if(c.K&&(e===me||e.bot&&this.role!=='client'))M.clampDeck(e.pos)}
  this.updateEmotes();this.cwMoreTick(dt);this.cwKidTick(dt);this.cwYeeTick(dt);this.cwVis(dt);this.fx.update(dt);this.vicTick();this.netTick(dt)},
 // ------------------------------------------------------------------ you
 cwLocal(dt){const c=this.cw,me=this.me,I=this.input,s=this.settings,act=this.app.inputActive()&&!this.over&&!this.filming;const{dx,dy}=I.takeLook(),dl=c.dl&&this.app.inputActive()?this.cwDealInput(dx):!!c.dl;if(act&&!dl){const k=.0022*s.sens*s.camSens;me.yaw-=dx*k;me.pitch=clamp(me.pitch-dy*k*(s.invertY?-1:1),-1.0,1.1)}
  if(dl){}else if(c.ask){if(act&&I.pressed('s1'))this.cwAnswer(1);if(act&&I.pressed('s2'))this.cwAnswer(0)}else if(act&&c.pop&&c.pop.length)for(let i=0;i<6;i++)if(I.pressed('s'+(i+1)))this.cwPopClose(i);
  me.cwDs=Math.max(0,me.cwDs-dt);me.cwTc=Math.max(0,(me.cwTc||0)-dt);me.wi=-1;
  if(me.cwV>=0){this.cwVentTick(me,dt,act);me.flags=this.packFlags(me);return}
  const inp=this.readInput();inp.sprint=false;inp.crouch=inp.crouchP=false;this.cwLids(dt,act);const froz=this.cwFrozen(me)||dl;if(froz&&!this.cwGhost(me)){inp.f=inp.s=0;inp.jump=inp.jumpP=false}
  if(this.cwGhost(me)){this.cwGhostMe(inp,dt,act&&!dl);return}
  if(act&&me.cwBu>this.t&&I.pressed('fire'))this.cwTaunt();
  if(act&&this.cwUp(me)&&!froz){
   if(I.pressed('fire')&&c.pop&&c.pop.length&&!document.body.classList.contains('mobile'))this.cwPopClose(c.pop[c.pop.length-1].k);
   if(I.pressed('fire')&&!me.emote)this.cwTaunt();
   if((I.pressed('aim')||I.pressed('sprint')||I.pressed('ab1')||I.pressed('roll'))&&me.cwDs<=0&&!me.emote){const f=inp.f||(!inp.s?1:0),l=Math.hypot(f,inp.s)||1,sy=Math.sin(me.yaw),cy=Math.cos(me.yaw),v=22;me.dash={kind:'crew',vx:(-sy*f+cy*inp.s)/l*v,vz:(-cy*f-sy*inp.s)/l*v,t:.24};me.cwDs=.85*this.cwMods(me).dcd;this.cwZap({zo:.5,li:.8});this.audio.play('whoosh',null,.5);for(let i=0;i<10;i++)this.fx.emit(me.pos.x,me.pos.y+.3+R(),me.pos.z,-me.dash.vx*.2+(R()-.5)*2,R(),-me.dash.vz*.2+(R()-.5)*2,'#dff2ff',.4,2,.2)}
   if(I.pressed('interact')){const v=this.cwNearVent(me);if(v>=0)this.cwVentIn(v)}}
  this.move(me,inp,dt);me.flags=this.packFlags(me);
  // pixels you touch
  const rr=this.cwReach(me);if(this.cwUp(me)&&(c.st==='play'||c.st==='new'))for(let i=0;i<c.px.length;i++){const p=c.px[i];if(!p.on||p.w>this.t)continue;const a=p.x-me.pos.x,b=p.z-me.pos.z;if(a*a+b*b<rr&&me.pos.y-OY<3.2&&!this.cwSat(p)){p.w=this.t+1.2;if(this.role==='client'){this.net.toHost({t:'cw',a:'px',i});this.cwPxGone(i,me,true)}else this.cwTake(me,i)}}},
 cwFrozen(e){const c=this.cw;return c.st==='wait'&&c.t<c.hold||e.cwTa>this.t||e.cwBu>this.t||!!c.froz},
 cwTaunt(){const me=this.me;if(me.cwTc>0||me.dash)return;me.cwTc=.95*this.cwMods(me).tcd;me.cwTa=this.t+.36;if(this.role==='client'){this.net.toHost({t:'cw',a:'ta'});this.cwPose(me)}else this.cwDoTaunt(me)},
 cwNearVent(e){if(this.cw.K)return-1;for(let i=0;i<M.VENTS.length;i++)if(D(M.VENTS[i].x,M.VENTS[i].z,e.pos.x,e.pos.z)<1.5)return i;return-1},
 cwVentIn(i){const me=this.me;me.cwV=i;me.cwAir=7;me.cwVc=.25;this.audio.play('door',null,.8);this.audio.play('clang',null,.4);if(this.role==='client')this.net.toHost({t:'cw',a:'v',i});else this.cwVentSet(me,i)},
 cwVentTick(me,dt,act){const I=this.input,V=M.VENTS;me.cwAir-=dt;me.cwVc-=dt;let i=me.cwV;const q=I.stick;if(act&&me.cwVc<=0){let d=0;if(I.pressed('right')||I.pressed('fwd')||q.x>.6||q.y>.6)d=1;else if(I.pressed('left')||I.pressed('back')||q.x<-.6||q.y<-.6)d=-1;if(d){// the next vent round the ship, sorted by direction
     const S=this._vs||(this._vs=V.map((v,k)=>k).sort((a,b)=>Math.atan2(V[a].x,V[a].z)-Math.atan2(V[b].x,V[b].z)));i=S[(S.indexOf(i)+d+V.length)%V.length];me.cwV=i;me.cwVc=.32;this.audio.play('whoosh',null,.6);if(this.role==='client')this.net.toHost({t:'cw',a:'v',i});else this.cwVentSet(me,i)}}
  me.pos.set(V[i].x,OY+.02,V[i].z);me.vel.set(0,0,0);if(act&&me.cwVc<=0&&(I.pressed('interact')||I.pressed('jump')||I.pressed('fire'))||me.cwAir<=0||this.cw.st==='boss'){me.cwV=-1;me.vel.y=5;me.grounded=false;this.audio.play('door',null,.8);if(this.role==='client')this.net.toHost({t:'cw',a:'v',i:-1});else this.cwVentSet(me,-1)}},
 cwAnswer(v){const c=this.cw;if(!c.ask)return;c.ask=null;this.audio.play('ui',null,.8);if(this.role==='client')this.net.toHost({t:'cw',a:'an',i:v});else this.cwAns(this.me,v)},
 // ------------------------------------------------------------------ messages from guests
 cwMsg(e,m){const c=this.cw;if(!c)return;if(m.a==='art'){e.cwArted=1;this.emit({k:'cw',a:'art',i:e.id,c:m.c,o:m.o,p:m.p,q:m.q,s:m.s})}else if(m.a==='px')this.cwTake(e,m.i);else if(m.a==='ta')this.cwDoTaunt(e);else if(m.a==='v')this.cwVentSet(e,m.i);else if(m.a==='an')this.cwAns(e,m.i);else if(m.a==='boo')this.cwBoo(e);else if(m.a==='pin')this.cwPin(e);else if(m.a==='eye')this.cwEye(e);else if(m.a==='sk')this.cwSkip(e);else if(m.a==='dl')this.cwDealTake(e,m.i);else if(m.a==='endless')this.cwEndless()},
 cwVentSet(e,i){if(i>=M.VENTS.length)return;if(i>=0&&!(e.cwV>=0)&&!this.cwUp(e))return;const w=e.cwV;e.cwV=i;if(i<0)e.cwInv=Math.max(e.cwInv,this.t+.5);if((w>=0)!==(i>=0))this.emit({k:'cw',a:'vt',i:e.id,v:i,x:e.pos.x,z:e.pos.z})},
 cwTake(e,i,dom){const c=this.cw,p=c.px[i];if(!p||!p.on||!this.cwUp(e)||this.cwSat(p))return;if(!dom&&e.peer!==undefined&&D(p.x,p.z,e.pos.x,e.pos.z)>(this.cwEvOn(13)?10:8.5))return;const s=this.cwStat(e.id);s.px++;const cb=e.cwCb+1;s.best=Math.max(s.best,cb);this.emit({k:'cw',a:'px',i:e.id,n:i,c:cb});const md=this.cwMods(e);if(md.dom&&!dom&&s.px%5===0)c.px.map((q,j)=>[q.on?D(q.x,q.z,p.x,p.z):99,j]).filter(q=>q[0]<11).sort((a,b)=>a[0]-b[0]).slice(0,2).forEach(q=>this.cwTake(e,q[1],1));if(cb%md.row===0&&e.hp<e.maxHp){e.hp=Math.min(e.maxHp,e.hp+HEART);this.emit({k:'cw',a:'hrt',i:e.id})}},
 cwAns(e,v){const c=this.cw,f=c.foes.find(q=>q.k===8&&q.ask===e.id);if(!f)return;f.ask=-1;if(v){f.st=0;f.cd=(7+R()*9)/c.df;f.far=5;this.emit({k:'cw',a:'yes',i:e.id})}else{f.st=2;f.t=0;f.cd=9+R()*5;this.cwHit(e,8,{})}},
 // n people at random, players a little more often than bots. For everybody whose trick does not need him to be near you
 cwSome(n){return this.list.filter(e=>this.cwFree(e)).map(e=>[R()+(e.bot?0:.4)+this.cwMods(e).lk,e]).sort((a,b)=>b[0]-a[0]).slice(0,n).map(q=>q[1])},
 cwDoTaunt(e){const c=this.cw;if(!this.cwUp(e)||this.t<(e.cwTn||0)-.25)return;e.cwTn=this.t+.9;e.cwTa=this.t+(e.peer!==undefined?.46:.38);this.emit({k:'cw',a:'ta',i:e.id});if(e.cwBu>this.t+.02&&this.t-(e.cwB0||0)>.45)this.emit({k:'cw',a:'bubx',i:e.id});for(const f of c.foes)if(f.k===12&&f.st===1&&D(f.x,f.z,e.pos.x,e.pos.z)<4){f.st=0;f.t=0;f.cd=9+R()*4;f.run=1.6;this.cwFx('meow',f)}if(c.K&&c.st==='boss')this.cwBoss7(e,7)},
 // ------------------------------------------------------------------ somebody gets hit
 cwHit(e,src,o={}){const c=this.cw;if(!this.cwFree(e)||e.cwInv>this.t||this.over||c.st==='clear'||c.st==='wait')return false;
  const md=this.cwMods(e);if(o.par){if(e.cwTa+md.par>this.t){this.cwParry(e,src,o);return true}
   if(e.bot&&!o.b){const p=({Easy:.26,Normal:.24,Hard:.24}[this.diff]||.24)+(e.cwB&&e.cwB.role==='dare'?.08:0);if(R()<p){this.cwDoTaunt(e);this.cwParry(e,src,o);return true}}
   // a guest's taunt needs a moment to get here
   if(e.peer!==undefined&&!o.late){c.late.push({t:this.t+.15,e,src,o:Object.assign({late:1},o)});return true}}
  if(src&&md.thk&&R()<md.thk){e.cwInv=this.t+1.1;this.emit({k:'cw',a:'blk',i:e.id});return false}const n=(o.n||1)*(src?md.dbl:1);e.hp=Math.max(0,e.hp-HEART*n);e.cwInv=this.t+2.4*md.inv;e.cwCb=0;const s=this.cwStat(e.id);s.hit++;this.emit({k:'cw',a:'hit',i:e.id,s:src,h:Math.round(e.hp/HEART)});
  if(o.x!==undefined){const a=e.pos.x-o.x,b=e.pos.z-o.z,l=Math.hypot(a,b)||1;this.emit({k:'st',i:e.id,s:'kb',vx:a/l*8,vy:4,vz:b/l*8},e.id)}
  if(e.hp<=0){e.knocked=true;e.cwDn=(e.cwDn||0)+1;e.cwRv=0;s.down++;this.emit({k:'cw',a:'down',i:e.id,s:src});if(!this.list.some(q=>this.cwUp(q))){if(c.sc>0){c.sc--;e.cwSelf=1;this.emit({k:'cw',a:'sc',n:c.sc,i:e.id})}else this.cwLose()}}return true},
 cwParry(e,src,o){const s=this.cwStat(e.id);s.par++;if(this.cwMods(e).vam&&e.hp<e.maxHp){e.hp=Math.min(e.maxHp,e.hp+HEART);this.emit({k:'cw',a:'hrt',i:e.id,v:1})}e.cwInv=Math.max(e.cwInv,this.t+.45);e.cwTn=0;const crit=R()<.2;this.emit({k:'cw',a:'par',i:e.id,s:src,cr:crit?1:0});if(o.f)o.f(e);if(this.cw.K&&this.cw.st==='boss')this.cwBoss7(e,crit?38:19)},
 cwRaise(e,by){e.knocked=false;e.maxHp=this.cwMax(e);e.hp=e.maxHp;e.cwInv=this.t+(e.cwSelf?3.4:2.5);e.cwRv=0;e.cwSelf=0;if(by){this.cwStat(by.id).rev++}this.emit({k:'cw',a:'up',i:e.id,b:by?by.id:-1})},
 cwLose(){const c=this.cw;if(this.over||c.done)return;c.done=1;this.emit({k:'cw',a:'end',w:0,r:c.r,sv:this.cwSv()})},
 cwSv(){return[...this.cw.sv].map(([i,s])=>[i,s.px,s.par,s.rev,s.hit,s.best,s.down])},
 // ================================================================== the host's clock
 cwHost(dt){const c=this.cw,t=this.t;if(this.over)return;for(let i=c.late.length-1;i>=0;i--){const q=c.late[i];if(t>=q.t){c.late.splice(i,1);this.cwHit(q.e,q.src,q.o)}}
  // no second chances (c.sc is 0): whoever is down waits for the next round, and when everybody is down it is over
  for(const e of this.list)if(e.alive&&e.knocked&&e.cwSelf){e.cwRv+=dt/2;if(e.cwRv>=1)this.cwRaise(e,null)}
  this.cwMoreHost(dt);
  if(c.st==='wait'){if(c.t>=c.hold&&!this.filming)this.cwRound(1)}
  else if(c.st==='new'){if(c.t>1.4)this.cwSt('play')}
  else if(c.st==='play'){if(!c.px.some(p=>p.on)){this.cwSt('clear');for(const f of c.foes)f.st=0}}
  else if(c.st==='clear'){if(c.t>1.5&&!this.cwDealWait(dt)){if(c.r>=9&&!c.endless)this.cwBossGo();else this.cwRound(c.r+1)}}
  if(c.st==='play'||c.st==='new'){if(this.cwLooking()===2)this.cwStare();else this.cwFoes(dt);this.cwEvents(dt)}
  if(c.st==='boss')this.cwBossTick(dt);
  if(c.st==='play'||c.st==='boss')this.cwHazards(dt)},
 cwSt(s){this.emit({k:'cw',a:'st',s})},
 cwRound(r){const c=this.cw;if(c.endless&&r>10)c.df=Math.min(2.4,c.df*1.06);const N=this.list.length,n=Math.min(190,Math.round((22+r*8+Math.min(N,6)*17)*([1,.62,.8,.92][N]||1)*(1+.15*this.cwSlow()))),at=q=>q<3?0:1+(q-3)*2,nf=r>1?c.order[at(r)%c.order.length]:0,n2=r>=3?c.order[(at(r)+1)%c.order.length]:undefined,CAP=[0,3,4,6,7,8][Math.min(N,5)];for(const k in c.dh)this.emit({k:'cw',a:'derx',i:+k,w:2});c.dh={};c.rush=c.cold=0;c.pud=[];c.lk=null;for(const e of this.list){e.cwDn=0;e.cwP0=this.cwStat(e.id).px;if(e.knocked)this.cwRaise(e,null);else if(r>1&&e.hp<e.maxHp&&this.cwMods(e).hl)e.hp=Math.min(e.maxHp,e.hp+HEART)}
  // everybody who has joined so far; when it gets too crowded for this crew they take turns
  let act=r>1?c.order.slice(0,at(r)+(n2===undefined?1:2)):[];if(act.length>CAP){const nw=act.filter(k=>k===nf||k===n2),rest=act.filter(k=>!nw.includes(k)).map(k=>[R()-(k===9?.35:0),k]).sort((a,b)=>a[0]-b[0]).slice(0,Math.max(0,CAP-nw.length)).map(q=>q[1]);act=[...nw,...rest]}
  c.joined[nf]=c.joined[nf]||r;if(n2!==undefined)c.joined[n2]=c.joined[n2]||r;if(r===3)c.evT=4;this.emit({k:'cw',a:'rd',r,n,s:(this.seed|0)+r*977,nf,n2,ac:[0,...act]});
  // where they come from: as far from everybody as the ship allows
  const old=c.foes;c.foes=[0,...act].map((k,i)=>{const o=old.find(f=>f.k===k);if(o){o.st=0;o.cd=2.5+R()*4;return o}const p=this.cwFar(i);return{k,x:p[0],z:p[1],yaw:0,st:0,t:0,cd:2.8+i*1.1+R()*3,aux:0,vx:0,vz:0,tg:-1,ask:-1,id:k>=50?k+200:k,mad:0}})},
 cwFar(i){let b=[0,0],bd=-1;for(let k=0;k<14;k++){const v=M.ROOMS[(k*4+i)%M.ROOMS.length],m=M.roomMid(v);let d=99;for(const e of this.list)if(this.cwUp(e))d=Math.min(d,D(e.pos.x,e.pos.z,m.x,m.z));d+=R()*12;if(d>bd){bd=d;b=[m.x,m.z]}}return b},
 // whoever moves while they look loses a heart. Everybody gets a moment to stop, and guests a little longer
 cwStare(){const c=this.cw,p=(this.t-c.lk.t0)%3.3-1.35;for(const e of this.list){if(!this.cwFree(e)||p<(e.peer!==undefined?.6:.36))continue;if(Math.hypot(e.vel.x,e.vel.z)>1.5)this.cwHit(e,30,{})}},
 // is anybody looking at this spot? Not through walls
 cwSeen(f){for(const e of this.list){if(!this.cwFree(e))continue;const a=f.x-e.pos.x,b=f.z-e.pos.z,l=Math.hypot(a,b);if(l>34)continue;if(l>1.2&&(a*-Math.sin(e.yaw)+b*-Math.cos(e.yaw))/l<.58)continue;if(M.clearLine(e.pos.x,e.pos.z,f.x,f.z))return e}return null},
 cwPick(f,far){let b=null,bs=1e9;for(const e of this.list){if(!this.cwFree(e))continue;const s=far?R()*20:D(e.pos.x,e.pos.z,f.x,f.z)+(e.id===f.tg?-5:0)-this.cwMods(e).bait*9+(f.vary?((e.id*37+f.vary*13)%17):0);if(s<bs){bs=s;b=e}}f.tg=b?b.id:-1;return b},
 cwGo(f,x,z,v,dt,k=5){const a=x-f.x,b=z-f.z,l=Math.hypot(a,b)||1,w=Math.min(v,l*4);f.vx=lerp(f.vx,a/l*w,1-Math.exp(-k*dt));f.vz=lerp(f.vz,b/l*w,1-Math.exp(-k*dt));f.x+=f.vx*dt;f.z+=f.vz*dt},
 cwFace(f,x,z,dt,k=8){const a=Math.atan2(x-f.x,z-f.z);let d=(a-f.yaw)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;f.yaw+=d*(1-Math.exp(-k*dt))},
 // ================================================================== the foes, one after another
 cwFoes(dt){const c=this.cw,df=c.df*Math.pow(.92,this.cwSlow()),play=c.st==='play';for(const f of c.foes){if(f.ice>this.t||f.k===13||f.k>=20&&f.k<50)continue;f.t+=dt;f.cd-=dt*df;if(f.sc&&this.cwScared(f,dt))continue;let e=this.ents.get(f.tg);if(!e||!this.cwFree(e)||(f.nx=(f.nx||0)-dt)<0&&f.st===0){f.nx=5+R()*4;f.vary=f.k?R()*9|0:(R()<.4?R()*9|0:0);e=this.cwPick(f)}
   if(!e){f.vx*=.9;f.vz*=.9;f.st=f.k===0?0:f.st;continue}const P=e.pos,l=D(P.x,P.z,f.x,f.z);
   switch(f.k){
   case 0:{f.mad=c.r>=5?1:0;if(f.st===1){if(f.t>3.2){f.st=0;f.nx=0}break}let v=(5+c.r*.14)*df;if(f.mad)v=(l<6?5.7:9.2)*df;if(play&&c.r>1&&(f.lu=(f.lu===undefined?9:f.lu)-dt)<0&&l>6&&l<24){f.lu=9+R()*4;f.bu=this.t+1.3;this.cwFx('growl',f)}if(f.bu>this.t)v=Math.max(v,12*df);if(!play)v*=.4;this.cwGo(f,P.x,P.z,v,dt,4);this.cwFace(f,P.x,P.z,dt);for(const q of this.list)if(this.cwFree(q)&&q.pos.y-OY<3&&D(q.pos.x,q.pos.z,f.x,f.z)<1.4&&this.cwHit(q,0,{n:3,x:f.x,z:f.z})){f.st=1;f.t=0;f.vx=f.vz=0;break}break}
   case 1:{f.mad=c.r>=(c.joined[1]||0)+2?1:0;if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z)+dt*.0+.35*Math.sin(f.t*.4),q=12.5;this.cwGo(f,clamp(P.x+Math.sin(a+.12)*q,3-M.XB,M.XB-3),clamp(P.z+Math.cos(a+.12)*q,3-M.ZB,M.ZB-3),9,dt,2.5);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<19){f.st=1;f.t=0;f.n=f.mad?3+(R()*2|0):2;this.cwFx('rattle',f)}}
     else if(f.st===1){f.vx*=.85;f.vz*=.85;if(f.t<.5)this.cwFace(f,P.x,P.z,dt,16);if(f.t>(f.mad?.5:.72)/df){f.st=2;f.t=0;f.hit=new Set();this.cwFx('charge',f)}}
     else{const v=(f.mad?31:27)*df;if(l>3)this.cwFace(f,P.x,P.z,dt,c.r>=5?1.5:.8);f.x+=Math.sin(f.yaw)*v*dt;f.z+=Math.cos(f.yaw)*v*dt;for(const q of this.list)if(!f.hit.has(q.id)&&this.cwFree(q)&&q.pos.y-OY<2.6&&D(q.pos.x,q.pos.z,f.x,f.z)<1.35){f.hit.add(q.id);this.cwHit(q,1,{par:1,x:f.x,z:f.z})}if(f.t>.95){f.st=--f.n>0?1:0;f.t=0;f.cd=4+R()*2.5;f.vx=f.vz=0}}break}
   case 2:{f.x=0;f.z=-80;if(play&&f.cd<0){f.cd=6.5+R()*3;f.dbl=((f.dbl||0)+1)%(c.r>=7?3:c.r>=4?2:1);if(f.dbl)f.cd=.5;const a=(R()<.5?0:Math.PI/2)+(R()<.5?Math.PI:0),k=R()<.35?.8:0;this.emit({k:'cw',a:'tr',x:+(P.x+(e.vel.x||0)*k).toFixed(1),z:+(P.z+(e.vel.z||0)*k).toFixed(1),q:+a.toFixed(3),w:+(1.35/df).toFixed(2)})}break}
   case 3:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a)*8,P.z+Math.cos(a)*8,5,dt,2.5);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<13){f.st=1;f.t=0;f.n=4+(c.r>=6?1:0);f.aux=0}}else{f.vx*=.9;f.vz*=.9;this.cwFace(f,P.x,P.z,dt,12);f.aux=clamp(f.t/.36,0,1);if(f.t>.4){f.t=0;f.aux=0;this.emit({k:'cw',a:'pan',x:+(P.x+(e.vel.x||0)*.35*(f.n%2)).toFixed(2),z:+(P.z+(e.vel.z||0)*.35*(f.n%2)).toFixed(2),f:[+f.x.toFixed(1),+f.z.toFixed(1)],d:+(.95/df).toFixed(2)});if(--f.n<=0){f.st=0;f.cd=5+R()*3;if(c.r>=4){const w=R()*TAU;for(let i=0;i<5;i++)this.emit({k:'cw',a:'pan',x:+(P.x+Math.sin(w+i*TAU/6)*3.7).toFixed(2),z:+(P.z+Math.cos(w+i*TAU/6)*3.7).toFixed(2),f:[+f.x.toFixed(1),+f.z.toFixed(1)],d:+(1.15/df+i*.05).toFixed(2)})}}}}break}
   case 4:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z),q=f.cd<0?2:7;this.cwGo(f,P.x+Math.sin(a)*q,P.z+Math.cos(a)*q,f.cd<0?13:7,dt,4);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<3.4){f.st=1;f.t=0;this.cwFx('wind',f)}}
     else if(f.st===1){const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a)*2,P.z+Math.cos(a)*2,19,dt,11);this.cwFace(f,P.x,P.z,dt,16);f.aux=clamp(f.t/(1.1/df),0,1);if(f.aux>=1){f.st=2;f.t=0;f.done=0}}
     else{if(!f.done&&f.t>.07){f.done=1;if(D(P.x,P.z,f.x,f.z)<4.6)this.cwHit(e,4,{par:1,x:f.x,z:f.z});this.cwFx('punch',f)}f.vx*=.8;f.vz*=.8;if(f.t>.4&&c.r>=4&&!f.two){f.two=1;f.st=1;f.t=.5/df;this.cwFx('wind',f);break}if(f.t>.6){f.two=0;f.st=0;f.aux=0;f.cd=7+R()*3.5;f.vary=R()*9|0;f.nx=0}}break}
   case 5:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a)*6,P.z+Math.cos(a)*6,5.5,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<9){f.st=1;f.t=0;this.cwFx('disco',f)}}
     else if(f.st===1){f.vx*=.9;f.vz*=.9;if(f.t>1.2){f.st=2;f.t=0;c.spot={x:P.x,z:P.z,i:e.id,h:0}}}
     else{const s=c.spot;this.cwFace(f,s?s.x:P.x,s?s.z:P.z,dt);if(s){const v=(7.4+c.r*.12)*df,a=P.x-s.x,b=P.z-s.z,q=Math.hypot(a,b)||1,w=Math.min(v*dt,q);s.x+=a/q*w;s.z+=b/q*w;s.h=q<2.0&&e.pos.y-OY<4?s.h+dt:Math.max(0,s.h-dt*1.5);if(s.h>.95){s.h=-1;this.cwHit(e,5,{par:1})}}if(f.t>6||!s){c.spot=null;f.st=0;f.cd=8+R()*4;f.nx=0}}break}
   case 6:{const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a)*7,P.z+Math.cos(a)*7,4.6,dt,2.5);this.cwFace(f,P.x,P.z,dt);if(f.st&&f.t>1.4)f.st=0;if(play&&f.cd<0){f.st=1;f.t=0;f.cd=7+R()*6;f.nx=0;for(const q of this.cwSome(c.r>=5?3:2)){if(q.bot)q.cwBl=this.t+2.4;this.emit({k:'cw',a:'pop',i:q.id,n:1+(R()*(1.6+Math.min(3,c.r/3))|0),s:R()*1e6|0})}}break}
   case 7:{const a=f.t*.5;f.home=f.home||[f.x,f.z];if(c.duck){f.st=1;this.cwGo(f,P.x+Math.sin(a*3)*4,P.z+Math.cos(a*3)*4,8.5,dt,3);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt)}else{f.st=0;this.cwGo(f,P.x+Math.sin(a)*9,P.z+Math.cos(a)*9,3.6,dt,2);this.cwFace(f,P.x,P.z,dt,3);if(play&&f.cd<0&&c.left>8){f.cd=48;const s=M.pixelSpots(R()*1e6|0,24).map(q=>[Math.min(...this.list.filter(e2=>this.cwUp(e2)).map(e2=>D(e2.pos.x,e2.pos.z,q[0],q[1]))),q]).sort((x,y)=>y[0]-x[0])[R()*4|0];if(s)this.emit({k:'cw',a:'duck',x:s[1][0],z:s[1][1],t:Math.round(30/Math.sqrt(df))})}}break}
   case 8:{if(f.st===1){const q=this.ents.get(f.ask);if(!q||!this.cwFree(q)){f.st=0;f.ask=-1;f.cd=8;break}this.cwGo(f,q.pos.x+Math.sin(q.yaw)*-2.6,q.pos.z+Math.cos(q.yaw)*-2.6,15,dt,7);this.cwFace(f,q.pos.x,q.pos.z,dt,14);if(q.bot&&f.t>1.5+R())this.cwAns(q,R()<.88?1:0);else if(f.t>7.4){this.emit({k:'cw',a:'askx',i:q.id});this.cwAns(q,0)}}
     else{const a=Math.atan2(f.x-P.x,f.z-P.z),q=f.cd<0?2.4:9;this.cwGo(f,P.x+Math.sin(a)*q,P.z+Math.cos(a)*q,f.cd<0?10:5,dt,3);this.cwFace(f,P.x,P.z,dt);if(f.st===2&&f.t>1.6)f.st=0;if(play&&f.st===0&&f.cd<0){const q=this.cwSome(1)[0];if(q){f.st=1;f.t=0;f.ask=q.id;f.nx=0;this.emit({k:'cw',a:'ask',i:q.id})}}}break}
   case 9:this.cwDer(f,e,dt,play,df);break;
   case 10:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,P.x+Math.sin(a+.1)*9,P.z+Math.cos(a+.1)*9,5,dt,2.5);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0&&l<14){f.st=1;f.t=0;f.n=5}}
     else if(f.st===1){f.vx*=.8;f.vz*=.8;this.cwFace(f,P.x,P.z,dt,14);f.aux=clamp(f.t/.3,0,1);if(f.t>.3){f.st=2;f.t=0;f.aux=0;const T=.8/df,q=[P.x+(e.vel.x||0)*.3,P.z+(e.vel.z||0)*.3];f.a=[f.x,f.z,q[0],q[1],T];this.emit({k:'cw',a:'pan',rt:1,x:+q[0].toFixed(1),z:+q[1].toFixed(1),f:[+f.x.toFixed(1),+f.z.toFixed(1)],d:+T.toFixed(2),r:2.0})}}
     else{const A=f.a,u=clamp(f.t/A[4],0,1);f.aux=u;f.x=lerp(A[0],A[2],u);f.z=lerp(A[1],A[3],u);if(u>=1){this.emit({k:'cw',a:'pud',x:+f.x.toFixed(1),z:+f.z.toFixed(1)});f.vx=f.vz=0;f.t=0;f.aux=0;if(--f.n>0)f.st=1;else{f.st=0;f.cd=6+R()*3;f.nx=0}}}break}
   case 11:{if(f.st===0){const a=Math.atan2(f.x-P.x,f.z-P.z)+Math.sin(f.t*.5)*.5;this.cwGo(f,P.x+Math.sin(a)*8,P.z+Math.cos(a)*8,5,dt,2.5);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,5);if(play&&(f.rn=(f.rn===undefined?9:f.rn)-dt)<0&&c.left>6&&c.left<c.n-9){f.rn=11+R()*9;const q=this.cwSome(1)[0],off=c.px.map((p,i)=>[p.on?2:R(),i]).filter(z=>z[0]<2).sort((a,b)=>a[0]-b[0]).slice(0,5).map(z=>z[1]);if(q)this.emit({k:'cw',a:'cat',i:q.id,p:off})}if(play&&f.cd<0&&l<15&&c.left>6&&c.left<c.n-3){f.st=1;f.t=0;this.cwFx('meow',f)}}
     else if(f.st===1){this.cwGo(f,P.x,P.z,12.5*df,dt,6);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,12);if(l<1.6&&P.y-OY<2){if(e.cwTa>this.t||e.bot&&R()<.35){this.cwParry(e,11,{})}else{const off=c.px.map((p,i)=>[p.on?1e9:D(p.x,p.z,f.x,f.z),i]).filter(q=>q[0]<1e8).sort((a,b)=>a[0]-b[0]).slice(1,7).map(q=>q[1]);this.emit({k:'cw',a:'cat',i:e.id,p:off})}f.st=2;f.t=0}else if(f.t>4.5){f.st=0;f.cd=7+R()*4;f.nx=0}}
     else{const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,f.x+Math.sin(a)*9,f.z+Math.cos(a)*9,9,dt,6);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,12);if(f.t>2.4){f.st=0;f.cd=9+R()*4;f.nx=0}}break}
   case 12:{if(f.st===1){f.vx=f.vz=0;this.cwFace(f,P.x,P.z,dt,3);if(!c.px.some(p=>p.on&&D(p.x,p.z,f.x,f.z)<1.3)){f.st=0;f.cd=5}}
     else if(f.run>0){f.run-=dt;const a=Math.atan2(f.x-P.x,f.z-P.z);this.cwGo(f,f.x+Math.sin(a)*9,f.z+Math.cos(a)*9,11,dt,7);this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,12)}
     else{let b=null,bd=1e9;if(play&&f.cd<0)for(const p of c.px)if(p.on){const d=D(p.x,p.z,P.x,P.z)+D(p.x,p.z,f.x,f.z)*.3;if(d>3&&d<bd){bd=d;b=p}}if(b){this.cwGo(f,b.x,b.z,11*df,dt,6);if(D(f.x,f.z,b.x,b.z)<.5){f.x=b.x;f.z=b.z;f.st=1;f.t=0}}else{const a=f.t*.4;this.cwGo(f,P.x+Math.sin(a)*8,P.z+Math.cos(a)*8,4,dt,2)}this.cwFace(f,f.x+f.vx,f.z+f.vz,dt,8)}break}
      default:if(f.k>=57)this.cwFoe5(f,e,P,l,dt,play,df);else if(f.k>=55)this.cwFoe4(f,e,P,l,dt,play,df);else if(f.k>=50)this.cwFoe3(f,e,P,l,dt,play,df);else this.cwFoe2(f,e,P,l,dt,play,df)}f.x=clamp(f.x,-M.XB,M.XB);if(f.k!==2)f.z=clamp(f.z,-M.ZB,M.ZB)}
  // the cereal
  if(c.duck){const d=c.duck;for(const e of this.list)if(this.cwUp(e)&&!(d.w&&e.bot&&d.t>11)&&D(e.pos.x,e.pos.z,d.x,d.z)<1.7){for(const q of d.w?this.list.filter(q=>this.cwUp(q)):[e])if(q.hp<q.maxHp)q.hp=Math.min(q.maxHp,q.hp+HEART);this.emit({k:'cw',a:'dk1',i:e.id});break}if(c.duck&&(d.t-=dt)<0){const w=d.w;this.emit({k:'cw',a:'dk0'});for(const e of this.list)this.cwHit(e,w?33:7,w?{n:2}:{})}}},
 cwFx(n,f){this.emit({k:'cw',a:'fx',n,x:+f.x.toFixed(1),z:+f.z.toFixed(1)})},
 // ================================================================== things that fall, roll and race: the same on every machine, but only the host counts hits
 cwHazards(dt){const c=this.cw,t=this.t;
  for(const q of c.O){if(q.dead)continue;if(t>=q.t1){q.dead=1;const r=q.r;for(const e of this.list)if(this.cwFree(e)&&e.pos.y-OY<1.9&&D(e.pos.x,e.pos.z,q.x,q.z)<r)this.cwHit(e,q.src,{par:1,x:q.x,z:q.z})}}
  for(const q of c.L){const a=t-q.t1;if(a<-.05)continue;const h=a*M.TRV+M.TRO;for(const e of this.list){if(q.hit.has(e.id)||!this.cwFree(e)||e.pos.y-OY>3)continue;const x=e.pos.x-q.x,z=e.pos.z-q.z,al=x*q.dx+z*q.dz,pe=Math.abs(x*q.dz-z*q.dx);if(pe<1.55&&al<h+2.6&&al>h-13.5){q.hit.add(e.id);this.cwHit(e,2,{par:1,x:e.pos.x-q.dz*(R()<.5?1:-1),z:e.pos.z+q.dx})}}}
  for(const q of c.W){const a=t-q.t0;if(a<0)continue;const r=a*q.v;for(const e of this.list){if(q.hit.has(e.id)||!this.cwFree(e))continue;const d=D(e.pos.x,e.pos.z,q.x,q.z);if(Math.abs(d-r)<.55){if(e.pos.y-OY<.62){q.hit.add(e.id);this.cwHit(e,q.src,{par:1,x:q.x,z:q.z})}else if(d<r)q.hit.add(e.id)}}}
  // balls, the golden pixel and little bombs walk by themselves
  for(let i=c.foes.length-1;i>=0;i--){const f=c.foes[i];if((f.k<20||f.k>=50)&&f.k!==13)continue;f.t+=c.st==='boss'?dt:0;if(f.k===20){f.x+=f.vx*dt;const m=1.2;if(!M.cellAt(f.x+Math.sign(f.vx)*m,f.z)){f.vx*=-1;f.x+=f.vx*dt*2;this.cwFx('clonk',f)}f.z+=f.vz*dt;if(!M.cellAt(f.x,f.z+Math.sign(f.vz)*m)){f.vz*=-1;f.z+=f.vz*dt*2;this.cwFx('clonk',f)}f.yaw=Math.atan2(f.vx,f.vz);for(const e of this.list)if(this.cwFree(e)&&e.pos.y-OY<2.2&&D(e.pos.x,e.pos.z,f.x,f.z)<1.75)this.cwHit(e,20,{par:1,x:f.x,z:f.z,f:()=>{f.vx*=-1;f.vz*=-1}});if(f.t>15)c.foes.splice(i,1)}
   else if(f.k===21){this.cwGold(f,dt);if(f.t>16||f.got)c.foes.splice(i,1)}
   else if(f.k===13){let b=null;for(const e of this.list)if(this.cwUp(e)&&D(e.pos.x,e.pos.z,f.x,f.z)<2.2)b=e;const e=this.cwPick(f);if(e)this.cwFace(f,e.pos.x,e.pos.z,dt,4);if(b){b.hp=Math.min(b.maxHp,b.hp+HEART);this.emit({k:'cw',a:'thumb',i:b.id,x:f.x,z:f.z});c.foes.splice(i,1)}else if(f.t>17)c.foes.splice(i,1)}
   else if(f.k===22){const e=this.cwPick(f);if(e){this.cwGo(f,e.pos.x,e.pos.z,5.4*c.df,dt,3);this.cwFace(f,e.pos.x,e.pos.z,dt,12)}let bang=f.t>8;if(e&&D(e.pos.x,e.pos.z,f.x,f.z)<1.25&&this.cwFree(e)){if(e.cwInv>t){f.x-=f.vx*dt*6}else{bang=true;this.cwHit(e,22,{par:1,x:f.x,z:f.z,f:q=>this.cwBoss7(q,25)})}}if(bang){this.emit({k:'cw',a:'bang',x:f.x,z:f.z});c.foes.splice(i,1)}}}
  for(const L of[c.O,c.L,c.W])for(let i=L.length-1;i>=0;i--)if(t>L[i].end)L.splice(i,1)},
 cwGold(f,dt){let nx=0,nz=0,b=null,bd=99;for(const e of this.list){if(!this.cwUp(e))continue;const d=D(e.pos.x,e.pos.z,f.x,f.z);if(d<bd){bd=d;b=e}}if(b&&bd<1.5){f.got=1;b.hp=Math.min(b.maxHp,b.hp+HEART);this.emit({k:'cw',a:'gold',i:b.id});return}
  if((f.pk=(f.pk||0)-dt)<0){f.pk=.4;let bs=-1e9;for(let k=0;k<12;k++){const a=k/12*TAU,x=f.x+Math.sin(a)*2.6,z=f.z+Math.cos(a)*2.6,c0=M.navI(x,z);if(c0<0||!M.NAVG[c0]||!M.clearLine(f.x,f.z,x,z))continue;let s=R()*1.5+(Math.sin(a)*f.vx+Math.cos(a)*f.vz)*.12;for(const e of this.list)if(this.cwUp(e))s+=Math.min(12,D(e.pos.x,e.pos.z,x,z))*(D(e.pos.x,e.pos.z,f.x,f.z)<9?1:.08);if(s>bs){bs=s;f.gx=x;f.gz=z}}}nx=(f.gx||f.x)-f.x;nz=(f.gz||f.z)-f.z;const l=Math.hypot(nx,nz)||1,v=bd<9?7.6:3;f.vx=lerp(f.vx,nx/l*v,dt*9);f.vz=lerp(f.vz,nz/l*v,dt*9);const x=f.x+f.vx*dt,z=f.z+f.vz*dt;if(M.navI(x,f.z)>=0&&M.NAVG[M.navI(x,f.z)])f.x=x;if(M.navI(f.x,z)>=0&&M.NAVG[M.navI(f.x,z)])f.z=z;f.yaw=Math.atan2(f.vx,f.vz)},
 // ================================================================== something always happens
 cwEvents(dt){const c=this.cw,df=c.df,t=this.t;for(const f of c.foes)if(f.k>=20&&f.k<24||f.k===13)f.t+=dt;if(c.st!=='play')return;
  if(c.car>0){c.car-=dt;if((c.cp=(c.cp||0)-dt)<0){c.cp=.85/df;for(const e of this.list)if(this.cwFree(e)&&R()<.85)this.emit({k:'cw',a:'spk',x:+e.pos.x.toFixed(1),z:+e.pos.z.toFixed(1),d:+(.85/df).toFixed(2)})}}
  if(c.rush>0){c.rush-=dt;if((c.rp=(c.rp||0)-dt)<0){c.rp=.95/df;const L=this.list.filter(e=>this.cwFree(e)),e=L[R()*L.length|0];if(e){const a=((c.rn=(c.rn||0)+1)%2?0:Math.PI/2)+(R()<.5?Math.PI:0);this.emit({k:'cw',a:'tr',x:+(e.pos.x+(e.vel.x||0)*.5).toFixed(1),z:+(e.pos.z+(e.vel.z||0)*.5).toFixed(1),q:+a.toFixed(3),w:+(1.35/df).toFixed(2)})}}}
  if(c.cold>0){c.cold-=dt;if((c.ic=(c.ic||0)-dt)<0){c.ic=.55/df;const L=this.list.filter(e=>this.cwFree(e)),e=L[R()*L.length|0];if(e)this.emit({k:'cw',a:'pan',ic:1,x:+(e.pos.x+(e.vel.x||0)*.35+(R()-.5)*2).toFixed(1),z:+(e.pos.z+(e.vel.z||0)*.35+(R()-.5)*2).toFixed(1),f:[+e.pos.x.toFixed(1),+e.pos.z.toFixed(1)],d:+(1.15/df).toFixed(2),r:1.6})}}
  // Wobble is lost for the first time in round two. From round three on an event comes one minute after the last one has ended, whatever round that is; from round six two at once
  if(c.r===2&&!c.wb&&c.t>8&&c.left>12&&!c.duck){c.wb=1;this.cwEvent(19);return}
  if(c.r<3)return;if(c.lk||c.rush>0||c.car>0||c.cold>0||EVS.some((_,k)=>c.on[k]>t)){c.evT=EVGAP;return}
  if((c.evT=Math.max(0,c.evT-dt))>0||c.left<5)return;c.evT=EVGAP;
  const no=new Set([c.evL,c.evL2]);if(this.list.length<2)no.add(11);if(c.duck)no.add(19);const pick=()=>{const L=EVS.map((_,k)=>k).filter(k=>!no.has(k)),k=L[R()*L.length|0];c.evL2=c.evL;c.evL=k;this.cwEvent(k);return k},k=pick();
  if(c.r>=6&&k!==7&&k!==19){for(const q of[k,7,19])no.add(q);if(k===9)no.add(16);if(k===16)no.add(9);if(k===17)no.add(0);if(k===0)no.add(17);pick()}},
 cwEvent(k){const c=this.cw;if(k===7)c.rush=c.car=c.cold=0;this.emit({k:'cw',a:'ev',n:k});if(k===19)return this.cwHunt();if(k>8)return this.cwEvent2(k);const any=this.cwPick({x:0,z:0,tg:-1},1);
  if(k===2)for(let i=0;i<3;i++){const p=this.cwFar(i*3),a=.785+(R()*4|0)*1.571+(R()-.5)*.5,v=12.5*c.df;c.foes.push({k:20,x:p[0],z:p[1],yaw:a,vx:Math.sin(a)*v,vz:Math.cos(a)*v,st:0,t:0,cd:0,aux:i,tg:-1,ask:-1,id:30+i})}
  else if(k===4&&any){for(let i=0;i<2;i++)this.emit({k:'cw',a:'ring',x:+any.pos.x.toFixed(1),z:+any.pos.z.toFixed(1),v:+(8.5*c.df).toFixed(1),d:2.2+i*2.6,s:32})}
  else if(k===5)c.car=9;
  else if(k===8){const p=this.cwFar(2),q=M.navP(M.navNear(p[0],p[1]));c.foes.push({k:13,x:q[0],z:q[1],yaw:0,vx:0,vz:0,st:0,t:0,cd:0,aux:0,tg:-1,ask:-1,id:41})}
  else if(k===6){const p=this.cwFar(5);const q=M.navP(M.navNear(p[0],p[1]));c.foes.push({k:21,x:q[0],z:q[1],yaw:0,vx:0,vz:0,st:0,t:0,cd:0,aux:0,tg:-1,ask:-1,id:40})}},
 // ================================================================== the snapshot
 cwSnap(){const c=this.cw;if(!c)return undefined;const r=v=>Math.round(v*100)/100,K=c.K;return{f:c.foes.map(f=>[f.id,f.k,r(f.x),r(f.z),r(f.yaw),f.st,r(f.aux||0),f.mad?1:0]),s:c.spot?[r(c.spot.x),r(c.spot.z),r(Math.max(0,c.spot.h)),c.spot.i]:0,v:this.list.map(e=>[e.id,e.cwV,Math.round((e.cwRv||0)*20)]),k:K?[r(K.x),r(K.z),r(K.yaw),r(K.y),K.st,Math.round(K.hp),K.max,K.mad?1:0]:0,e:Math.ceil(c.evT),st:c.st,r:c.r,p:c.st==='play'&&(c.sn=(c.sn||0)+1)%10===0?c.px.map(p=>p.on?1:0).join(''):undefined}},
 cwApply(m){const c=this.cw;if(!c)return;if(m.e>=0)c.evT=m.e;const L=[];for(const q of m.f){let f=c.foes.find(x=>x.id===q[0]);if(!f){f={id:q[0],k:q[1],x:q[2],z:q[3],yaw:q[4],t:0}}f.gx=q[2];f.gz=q[3];f.gw=q[4];if(f.st!==q[5])f.t=0;f.st=q[5];f.aux=q[6];f.mad=q[7];L.push(f)}c.foes=L;c.spot=m.s?Object.assign(c.spot||{x:m.s[0],z:m.s[1]},{gx:m.s[0],gz:m.s[1],h:m.s[2],i:m.s[3]}):null;for(const v of m.v){const e=this.ents.get(v[0]);if(e){if(e!==this.me)e.cwV=v[1];e.cwRv=v[2]/20}}if(m.p&&m.p.length===c.px.length&&m.r===c.r){let n=0;c.px.forEach((p,i)=>{const o=+m.p[i];if(o&&!p.on&&!(p.w>this.t))p.on=1;else if(!o&&p.on&&!(p.w0>this.t)){if(p.w0)p.on=0;else p.w0=this.t+1}if(p.on)n++});c.left=n}   // a pixel the host did not give you comes back
  if(m.k&&c.K){const K=c.K;K.gx=m.k[0];K.gz=m.k[1];K.gw=m.k[2];K.gy=m.k[3];K.st=m.k[4];K.hp=m.k[5];K.max=m.k[6];K.mad=m.k[7]}},
 cwEase(dt){const c=this.cw,k=1-Math.exp(-13*dt),A=(o,q)=>{if(o.gx===undefined)return;if(Math.hypot(o.gx-o.x,o.gz-o.z)>9){o.x=o.gx;o.z=o.gz}o.x=lerp(o.x,o.gx,k);o.z=lerp(o.z,o.gz,k);if(q){let d=(o.gw-o.yaw)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;o.yaw+=d*k}};for(const f of c.foes){f.t+=dt;A(f,1)}if(c.spot)A(c.spot);if(c.K){A(c.K,1);if(c.K.gy!==undefined)c.K.y=lerp(c.K.y,c.K.gy,k)}}
};
void THREE;void RAD;void line;
