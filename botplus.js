// v106: the bots' second brain, on top of bots.js. Everything runs on the host.
//  wheels   walk to a car or boat when the trip is long, drive it, ram people, bail out before it blows up, give team mates a lift, shoot as a passenger
//  water    read the flood warning, get to dry high ground, swim for a boat
//  fights   judge the odds (health, guns, range, height, numbers), go round the side, leave when a third player joins in
//  gadgets  jetpack, grapple, launch pad, drone, air strike and shock trap, and grenades to push people out of cover
//  grudges  come back for whoever hurt them, and a little dance after a win
// cfg.smart (difficulty) scales how often they think of any of it.
import * as W from './world.js';
import * as NAV from './botnav.js';
import {WEAPONS,ITEMS,clamp,lerp} from './data.js';
import {angDiff,HSTAND} from './shared.js';
import {vehPath,vehTime,vehBad} from './vehnav.js';
const rr=(a,b)=>a+Math.random()*(b-a),D=(a,b,c,d)=>Math.hypot(a-c,b-d),F=W.FLOOD;
const JOY=['dab','floss','emote_spin','emote_joy','emote_shake','emote_jacks','emote_jacks','emote_rich','emote_rich','emote_surf','emote_surf','emote_grand','emote_grand','emote_fella','emote_fella','emote_jolly','emote_jolly','emote_larp','emote_larp','emote_tune','emote_tune','emote_forgot'];
// how well a kind of gun does at a distance
const FIT={sg:d=>d<12?1.5:d<24?.6:.15,smg:d=>d<25?1.2:d<50?.7:.35,sn:d=>d>45?1.5:d>20?1:.45,ex:d=>d<7?.3:d<45?1:.5,ar:d=>d<90?1:.7,pi:d=>d<35?.9:.5,fun:d=>d<30?.8:.35,melee:d=>d<4?1.3:.1};

export const botPlusMethods={
 // ------------------------------------------------------------------ the extra decisions, asked on every think. Returns the mode to be in
 botPlus(e,cfg,next,s){
  const ai=e.ai,pe=ai.p,t=this.t,P=e.pos,sm=cfg.smart,{best,bd,low,armed}=s;
  if(best&&bd<60)ai.joyAt=0;
  if(ai.joyAt&&t>ai.joyAt){ai.joyAt=0;if(e.grounded&&!e.swim&&!e.use&&!ai.healing&&!this.foesNear(e,45)&&t-ai.hitT>4)this.startEmote(e,JOY[Math.random()*JOY.length|0])}
  // --- the water: act on the warning, not when the feet are wet
  const f=this.flood,L=f&&f.on?(f.st==='calm'?F.y:sm>.4||f.st==='rise'?f.to:F.y):-9,wet=L>.4&&P.y<L-.2&&W.H(P.x,P.z)<L-.2;
  if(!wet)ai.high=null;
  else if(!(best&&bd<22&&!e.swim)&&next!=='fight'){
   if(!ai.high||ai.high.L!==L||t>ai.high.t){const q=this.botDry(e,L);ai.high=q?{x:q[0],z:q[1],L,t:t+14}:{none:1,L,t:t+4}}
   if(this.botRide(e,cfg,best,bd,ai.high.none?null:ai.high,1))return'ride';
   if(!ai.high.none){this.setGoal(e,ai.high.x,ai.high.z,2.5,'high');ai.swimTo=ai.high;ai.swimT=t;return'high'}}
  if(best||e.swim){if(ai.ride&&best&&bd<25&&!ai.ride.boat)ai.ride=null;if(!ai.ride)return next}
  // --- wheels
  let far=null;if(next==='rotate'){const q=this.botZoneSpot(e);far={x:q[0],z:q[1]}}else if(next==='roam'&&ai.roam)far=ai.roam;
  // some simply like driving: a car close by, a gun in the bag, and somewhere far to go
  if(!far&&!ai.ride&&ai.driver&&t>ai.joyRide&&armed&&low>.6&&(next==='loot'||next==='roam')&&!ai.healing){ai.joyRide=t+rr(3,6);
   for(let i=0;i<5;i++){const q=W.POIS[Math.random()*W.POIS.length|0];if(D(q.x,q.z,P.x,P.z)>85&&this.inZoneAt(q.x,q.z,5)&&W.H(q.x,q.z)>L+.5){far={x:q.x,z:q.z};break}}
   if(far){ai.rideCd=0;if(this.botRide(e,cfg,best,bd,far,0)){ai.joyRide=t+rr(50,110);return'ride'}far=null}}
  if((far||ai.ride)&&next!=='revive'&&next!=='hide'&&!ai.healing&&this.botRide(e,cfg,best,bd,far,0))return'ride';
  // --- an old score to settle
  const g=ai.grudge;
  if(g&&(next==='loot'||next==='roam'||next==='camp')&&t-g.t>5){const o=this.ents.get(g.id);
   if(!o||!o.alive||o.knocked||t-g.t>110||this.isAlly(e,o))ai.grudge=null;
   else if(armed&&low>.85&&pe.aggr>.4&&g.k<sm&&!o.drop&&D(o.pos.x,o.pos.z,P.x,P.z)<170&&this.inZoneAt(o.pos.x,o.pos.z,0)&&(g.on||this.huntersOf(o)<2)){
    if(!g.on){g.on=t;if(!o.bot)this.emit({k:'ntf',t:e.name+' is coming back for you!',c:'#ff8a6a'},o.id)}
    if(t-g.on>50){ai.grudge=null;return next}
    if(!g.at||t>g.at){g.at=t+6;g.x=o.pos.x+rr(-9,9);g.z=o.pos.z+rr(-9,9)}
    this.setGoal(e,g.x,g.z,6,'hunt');return'hunt'}}
  return next},
 huntersOf(o){let n=0;for(const b of this.list)if(b.bot&&b.alive&&b.ai.grudge&&b.ai.grudge.on&&b.ai.grudge.id===o.id)n++;return n},
 botHurtBy(e,by){const ai=e.ai;ai.hitBy=by.id;if(by.isZombie||by.id<0)return;if(!ai.grudge||ai.grudge.id!==by.id){if(ai.grudge&&ai.grudge.on)return;ai.grudge={id:by.id,t:this.t,k:Math.random()*1.25}}else ai.grudge.t=this.t},
 botKill(e,v){const ai=e.ai;if(!ai)return;if(ai.grudge&&ai.grudge.id===v.id)ai.grudge=null;if(Math.random()<.4&&!v.isZombie)ai.joyAt=this.t+1.4},
 // the nearest dry, walkable place above a water level, inside the circle if there is one
 botDry(e,L){const P=e.pos;let b=null,bs=1e9;for(let i=0;i<60;i++){const r=6+i*2.4,a=i*2.4+P.x,x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r,h=W.H(x,z);if(h<L+.5||!NAV.walkable(x,z))continue;const s=r+(this.inZoneAt(x,z,4)?0:70)+Math.max(0,6-(h-L))*2;if(s<bs){bs=s;b=[x,z]}}return b},
 // where to go inside the next circle: close to the way the bot is coming from, and dry when the water is up
 botZoneSpot(e){const ai=e.ai,P=e.pos,n=this.nextZone(),z=n||{x:this.storm.cx,z:this.storm.cz,r:this.storm.r},key=(z.x|0)+','+(z.z|0)+(n?'n':''),L=this.flood&&this.flood.on?Math.max(F.y,this.flood.st==='calm'?0:this.flood.to):-9;
  if(ai.zs&&ai.zs.k===key&&ai.zs.L===L&&this.inZoneAt(ai.zs.x,ai.zs.z,3))return[ai.zs.x,ai.zs.z];
  const a0=Math.atan2(P.z-z.z,P.x-z.x);let b=[z.x+Math.cos(a0)*z.r*.3,z.z+Math.sin(a0)*z.r*.3],bs=1e9;
  for(let i=0;i<22;i++){const a=a0+rr(-1.5,1.5),r=z.r*rr(.1,.72),x=z.x+Math.cos(a)*r,q=z.z+Math.sin(a)*r;if(!NAV.walkable(x,q))continue;const s=D(x,q,P.x,P.z)*.4+(W.H(x,q)<L+.4?120:0)+Math.random()*12;if(s<bs){bs=s;b=[x,q]}}
  ai.zs={k:key,L,x:b[0],z:b[1]};return b},

 // ------------------------------------------------------------------ getting a ride. to: where the bot wants to be
 botRide(e,cfg,best,bd,to,wet){
  const ai=e.ai,t=this.t,P=e.pos;if(!this.cars||e.carAnim)return !!e.carAnim;let r=ai.ride;
  if(r){const c=this.cars.get(r.id),d=c?D(c.x,c.z,P.x,P.z):1e9;
   if(!c||t>r.until||c.burn||d>70||Math.abs(c.v)>5||!r.pass&&c.seats[0]!==-1||best&&bd<20&&!r.boat){ai.ride=null;ai.rideCd=t+rr(6,16);return false}
   const p=this.pickSeat(c,P.x,P.z);if(p&&p.d<3.2&&Math.abs(c.v)<4.5){ai.ridePass=!!r.pass;this.carReq(e,'enter',c.id);if(e.carAnim){ai.ride=null;ai.drv=null;const w=to||r.to;ai.dest=w?{x:w.x,z:w.z}:null}return true}
   r.x=c.x;r.z=c.z;if(d>13||!r.boat)this.setGoal(e,c.x,c.z,1.6,'ride');else this.clearGoal(e);if(e.swim||r.boat&&d<=13){ai.swimTo={x:c.x,z:c.z};ai.swimT=t}return true}
  if(t<(ai.rideCd||0))return false;ai.rideCd=t+rr(1.5,3);
  // a team mate is waiting at the wheel
  if(this.teamMode&&!best)for(const c of this.cars.values()){const o=this.ents.get(c.seats[0]);if(!o||o.team!==e.team||Math.abs(c.v)>4||c.burn||D(c.x,c.z,P.x,P.z)>32||!this.pickSeat(c,P.x,P.z))continue;ai.ride={id:c.id,pass:1,boat:!!c.spec.boat,until:t+12};return true}
  if(!to||best&&!wet||Math.random()>cfg.smart)return false;const need=D(to.x,to.z,P.x,P.z);if(need<(wet?24:50)&&!e.swim)return false;
  let b=null,bs=Math.min(58,need*.7);
  for(const c of this.cars.values()){const bt=!!c.spec.boat,hov=!!c.spec.hover;if(c.seats[0]!==-1||c.resv[0]!==-1||c.noBot>t||c.burn||c.hp<c.maxHp*.5||Math.abs(c.v)>1)continue;
   if(!bt&&(c.floating||e.swim||wet&&W.H(c.x,c.z)<F.y))continue;if(bt&&!hov&&!wet&&!e.swim)continue;     // on dry land only cars and hovercraft make sense
   const d=D(c.x,c.z,P.x,P.z);if(Math.abs(c.y-P.y)>9)continue;const s=d*(bt&&e.swim?.7:1);if(s<bs){bs=s;b=c}}
  if(!b)return false;ai.ride={id:b.id,to:{x:to.x,z:to.z},boat:!!b.spec.boat,until:t+11+bs*.25};return true},

 // ------------------------------------------------------------------ in a car or boat
 botInCar(e,dt){
  const ai=e.ai,cfg=this.botCfg(),t=this.t,c=this.carOf(e);e.flags=this.packFlags(e);if(!c)return;
  ai.think-=dt;if(ai.think<=0){ai.think=rr(.18,.3);const s=this.botSense(e,cfg,this.eyeOf(e)+.4);ai.vs=s.best?{e:s.best,d:s.bd}:null;if(s.best){if(ai.enemy!==s.best)ai.react=cfg.react;ai.enemy=s.best;ai.lastSeenPos={x:s.best.pos.x,z:s.best.pos.z,t};ai.lastSeenT=t}}
  const v=ai.vs&&ai.vs.e.alive?ai.vs.e:null,out=(cd)=>{c.inp={th:0,st:0,br:1};if(ai.drv&&D(c.x,c.z,ai.drv.x0,ai.drv.z0)<12)c.noBot=t+45;this.carExit(e);ai.drv=ai.ride=null;ai.rideCd=t+cd;ai.think=0;this.clearGoal(e);ai.mode='roam';ai.roam=null;ai.stuck=0};
  if(c.burn||c.hp<c.maxHp*.4)return out(rr(12,25));                      // it is about to go up: jump
  if(e.seat!==0)return this.botPassenger(e,c,v,cfg,dt,out);
  const S=c.spec,B=!!S.boat,X=ai.drv&&ai.drv.id===c.id?ai.drv:(ai.drv={id:c.id,t0:t,path:null,i:0,pt:0,stuck:0,rev:0,n:0,x0:c.x,z0:c.z,lx:c.x,lz:c.z,lt:t,ram:Math.random()<cfg.smart*(.25+ai.p.aggr)*.9,ramT:0});
  if(this.teamMode&&t-X.t0<4.5){for(const o of this.list)if(o!==e&&o.alive&&!o.knocked&&o.car<0&&o.team===e.team&&D(o.pos.x,o.pos.z,c.x,c.z)<16&&c.seats.includes(-1)){c.inp={th:0,st:0,br:1};return}}
  // where to: the circle first, then dry land, then the trip it started with
  let to=ai.dest;if(!this.inZoneAt(c.x,c.z,8)){const q=this.botZoneSpot(e);to={x:q[0],z:q[1]}}
  if(!to||t-X.t0>75)return out(rr(15,30));if(X.tx!==to.x||X.tz!==to.z){X.tx=to.x;X.tz=to.z;X.path=null}
  const rem=D(to.x,to.z,c.x,c.z),sp=Math.abs(c.v);
  // somebody on foot in front of the bonnet
  let tx=null,tz,vt=S.vmax*(B?.84:.7),ram=false;
  if(v&&!v.isZombie&&X.ram&&v.car<0&&!v.drop&&t>X.ramT){const d=D(v.pos.x,v.pos.z,c.x,c.z),sw=W.H(v.pos.x,v.pos.z)<F.y-.8,ok=S.hover||B===sw||B&&v.swim;
   if(ok&&d<48&&Math.abs(v.pos.y-c.y)<3.5){const a=Math.abs(angDiff(c.yaw,Math.atan2(-(v.pos.x-c.x),-(v.pos.z-c.z))));if(a<1.1&&(d>5||a<.5)){ram=true;tx=v.pos.x+v.vel.x*d/40;tz=v.pos.z+v.vel.z*d/40;vt=S.vmax;X.ramOn=(X.ramOn||0)+dt;if(X.ramOn>7){X.ramOn=0;X.ramT=t+9}}else if(X.ramOn>0){X.ramOn=0;X.ramT=t+4}}}
  if(v&&!ram&&!v.isZombie&&t-ai.hitT<2&&ai.p.aggr>.6&&ai.vs.d<30&&sp<9)return out(rr(10,20));                                    // shot at while slow: get out and answer
  if(!ram){
   X.pt-=dt;if(!X.path&&X.pt<=0){if(this.navMs>3)X.pt=.05;else{const t0=performance.now();vehTime(t,F.y);X.path=vehPath(S.hover?2:B?1:0,c.x,c.z,to.x,to.z);this.navMs+=performance.now()-t0;X.i=0;X.pt=1.2;if(!X.path&&++X.n>2)return out(rr(20,40))}}
   const p=X.path;if(!p){c.inp={th:0,st:0,br:1};return}
   while(X.i<p.length-1&&D(p[X.i][0],p[X.i][1],c.x,c.z)<4+sp*(B?.32:.22))X.i++;
   const end=p[p.length-1],left=D(end[0],end[1],c.x,c.z);
   if(rem<11||X.i>=p.length-1&&left<8+sp*.2){if(sp<5)return out(rr(14,30));c.inp={th:0,st:0,br:1};return}
   tx=p[X.i][0];tz=p[X.i][1];const q=p[Math.min(p.length-1,X.i+3)],bend=Math.abs(angDiff(Math.atan2(-(tx-c.x),-(tz-c.z)),Math.atan2(-(q[0]-tx),-(q[1]-tz))));vt=Math.min(vt,(B?9:7.5)+S.vmax*(B?.75:.62)*Math.max(0,1-bend/.95),5+left*.75)}
  let want=Math.atan2(-(tx-c.x),-(tz-c.z)),dy=angDiff(c.yaw,want);
  // a feeler in front: something solid there means steer round it
  if(!X.rev&&sp>2){const lk=3.5+sp*.5,y=(B?F.y:c.y)+.25;const hit=(o,k=1)=>{const x=c.x-Math.sin(c.yaw+o)*lk*k,z=c.z-Math.cos(c.yaw+o)*lk*k;return W.blocked(x,B&&!S.hover?y:Math.max(W.roadH(x,z),F.y-.5)+.25,z,1.2,1,.6)};const n=hit(0,.5);if(n||hit(0)){const l=hit(.45),r=hit(-.45);dy=l&&!r?-.8:r&&!l?.8:dy>=0?.8:-.8;vt=Math.min(vt,n?5:9)}}
  vt=Math.min(vt,(B?10:6)+S.vmax*Math.max(0,1-Math.abs(dy)/1.05));
  let th=c.v<vt-1?1:c.v>vt+2.5?-1:.3,st=clamp(-dy*2.1,-1,1),br=c.v>vt+7?1:0;
  if(X.rev>0){X.rev-=dt;th=-1;st=-st;if(X.rev<=0){X.rev=0;X.path=null;X.pt=0}}
  else if(t-X.lt>.5){const mv=D(c.x,c.z,X.lx,X.lz);X.lt=t;X.lx=c.x;X.lz=c.z;if(mv<.55&&t-X.t0>1.2){X.stuck+=.5;if(X.stuck>=1.5){X.stuck=0;X.n++;X.rev=rr(.9,1.5);vehBad(c.x-Math.sin(c.yaw)*4.5,c.z-Math.cos(c.yaw)*4.5);if(X.n>4)return out(rr(25,45))}}else X.stuck=0}
  c.inp={th,st,br};e.yaw=c.yaw;e.pitch=0},
 // riding along: watch, shoot, and get out when the ride is over
 botPassenger(e,c,v,cfg,dt,out){
  const ai=e.ai,t=this.t,dr=this.ents.get(c.seats[0]);ai.sitT=Math.abs(c.v)<1?(ai.sitT||0)+dt:0;
  if(!dr&&c.resv[0]===-1&&!ai.ridePass){c.seats[e.seat]=-1;c.seats[0]=e.id;e.seat=0;ai.drv=null;return}          // climbed in on the wrong side: slide over to the wheel
  if(!dr&&ai.sitT>1.2||ai.sitT>8||dr&&dr.team!==e.team||v&&ai.sitT>.4&&D(v.pos.x,v.pos.z,c.x,c.z)<35){ai.sitT=0;return out(rr(4,8))}
  const k={fire:false,firePressed:false,reload:false,aim:false,cancel:false,aimErr:cfg.err*ai.p.aim*1.8+Math.abs(c.v)*.0006};
  if(v){const dx=v.pos.x-e.pos.x,dz=v.pos.z-e.pos.z,l=Math.hypot(dx,dz),ty=Math.atan2(-dx,-dz),w=cfg.turn*1.2*dt,dy=angDiff(e.yaw,ty);ai.react-=dt;e.yaw+=clamp(dy,-w,w);e.pitch=Math.atan2(v.pos.y+.9-this.eyeOf(e),l);const wd=this.curWeapon(e),s=e.inv[e.cur];if(wd&&!wd.melee&&ai.react<=0&&Math.abs(dy)<.12&&l<wd.range*.8){k.fire=true;k.firePressed=!ai.firedLast;ai.firedLast=k.firePressed&&!wd.auto}else ai.firedLast=false;if(s&&s.k==='w'&&s.mag<=0)k.reload=true}
  else e.yaw=c.yaw;
  this.tickWeapon(e,k,dt);e.wi=e.inv[e.cur]&&e.inv[e.cur].k==='w'?e.inv[e.cur].w*10+e.inv[e.cur].r:-1;e.flags=this.packFlags(e)},

 // ------------------------------------------------------------------ fights
 // their strength against mine, the way this fight stands right now
 botOdds(e,o,d,cfg){
  const r=this.powerOf(o)/(this.powerOf(e)+1),mine=this.curWeapon(e),his=o.isZombie?null:this.curWeapon(o);let k=1;
  if(mine&&his)k*=clamp((FIT[his.t]||FIT.ar)(d)/(FIT[mine.t]||FIT.ar)(d),.4,2.4);
  k*=1+clamp(o.pos.y-e.pos.y,-7,7)*.045;                                   // he looks down on me, or I on him
  if(o.reload>0||o.use||o.stun>0||o.slip>0||o.dance>0||o.swim)k*=.62;if(e.swim)k*=1.6;
  let a=0,b=0;for(const q of this.list){if(q===e||q===o||!q.alive||q.knocked||q.drop)continue;const s=q.pos.distanceTo(e.pos);if(s>38)continue;if(q.team===e.team)a++;else if(q.team===o.team)b++}
  k*=(1+b*.45)/(1+a*.4);return r*lerp(1,k,cfg.smart)},
 // somebody else has started shooting at me while I fight this one
 botThird(e,best){const ai=e.ai;return this.t-ai.hitT<2.5&&ai.hitBy!==undefined&&ai.hitBy!==best.id&&ai.p.caution>.3&&ai.p.aggr<.85&&!!this.ents.get(ai.hitBy)&&!this.isAlly(this.ents.get(ai.hitBy),best)},
 // round the side: a spot off his shoulder, out of his sight, that can be walked to. Returns a direction to walk, or null
 botFlank(e,o,d,cfg,dt){
  const ai=e.ai,t=this.t,P=e.pos;let f=ai.flank;
  if(f){if(t>f.until||f.id!==o.id||d<8||e.hp<e.maxHp*.35||D(f.x,f.z,P.x,P.z)<2.5){ai.flank=null;ai.flankCd=t+rr(7,14);return null}
   this.setGoal(e,f.x,f.z,2,'flank');const n=this.botFollow(e,dt);if(!n||n.arrived||n.wx===undefined){ai.flank=null;ai.flankCd=t+6;return null}return n}
  if(t<(ai.flankCd||0)||d<13||d>55||!e.grounded)return null;ai.flankCd=t+rr(2.5,5);
  const busy=!(o.ai&&o.ai.enemy===e);if(Math.random()>cfg.smart*(busy?.75:.38)*(.4+ai.p.aggr))return null;
  const a0=Math.atan2(P.z-o.pos.z,P.x-o.pos.x),s0=Math.random()<.5?1:-1;let b=null,bs=1e9;
  for(let i=0;i<10;i++){const s=i%2?-s0:s0,a=a0+s*(.9+i*.09),r=clamp(d*.6,8,20)+rr(-2,3),x=o.pos.x+Math.cos(a)*r,z=o.pos.z+Math.sin(a)*r;if(!NAV.walkable(x,z)||!this.inZoneAt(x,z,3)||W.H(x,z)<F.y-.6)continue;const y=NAV.groundOfCell(x,z),seen=W.losClear(o.pos.x,o.pos.y+1.5,o.pos.z,x,y+1.2,z),c=D(x,z,P.x,P.z)+(seen?14:0);if(c<bs){bs=c;b=[x,z]}}
  if(!b)return null;ai.flank={x:b[0],z:b[1],id:o.id,until:t+7};return null},

 // ------------------------------------------------------------------ gadgets. find(pred) and go(slot) come from botItems. Returns true when something was used
 botGadgets(e,mode,dt,find,go,en,d){
  const ai=e.ai,t=this.t,P=e.pos,cfg=this.botCfg(),q=k=>Math.random()<dt*k*cfg.smart,id=n=>find((it,i)=>i===n),g=ai.goal,gd=g?D(g.x,g.z,P.x,P.z):0,run=mode==='rotate'||mode==='high'||mode==='flee'&&!(en&&d<9);
  const mem=!en&&ai.lastSeenPos&&t-ai.lastSeenT<6?ai.lastSeenPos:null,at=en?en.pos:mem,ad=en?d:mem?D(mem.x,mem.z,P.x,P.z):0;
  if(at&&ad>26&&ad<95&&q(.9)){const i=id('strike');if(i>0&&!this.bldAt(at.x,at.z)){const s=e.inv[i];this.swapTo(e,i);this.consume(e,s);ai.itemCd=2;this.callStrike(e,at.x+rr(-4,4),at.z+rr(-4,4));return true}}
  if((en&&d<40||mode==='camp'&&mem)&&q(.8)&&go(id('drone')))return true;
  if((mode==='camp'&&e.grounded&&!g||mode==='flee'&&en&&d<17)&&q(.7)&&go(id('shock')))return true;
  if(mem&&ad>8&&ad<23&&(mode==='chase'||mode==='camp'||mode==='fight')&&q(1.1)){const i=find(it=>it.kind==='throw');if(i>0){e.yaw=Math.atan2(-(mem.x-P.x),-(mem.z-P.z));e.pitch=clamp(ad*.012-.02,.02,.28);if(go(i))return true}}     // push them out of cover
  if(run&&e.grounded&&!e.swim&&gd>24&&!this.bldAt(P.x,P.z)){
   if(!(e.jetFuel>0)&&(gd>45||mode==='flee')&&q(.6)&&go(find(it=>it.buff==='jet')))return true;
   if(gd>32&&q(.7)){const i=id('grapple');if(i>0){const y=Math.atan2(-(g.x-P.x),-(g.z-P.z)),ox=P.x,oy=this.eyeOf(e),oz=P.z;for(const pt of[.3,.2,.12,.05]){const c=Math.cos(pt),h=W.rayWorld(ox,oy,oz,-Math.sin(y)*c,Math.sin(pt),-Math.cos(y)*c,68);if(h&&h.t>20&&oy+Math.sin(pt)*h.t-P.y<16){e.yaw=y;e.pitch=pt;if(go(i))return true}}}}
   if(q(.6)&&W.ceilingAt(P.x,P.z,P.y+HSTAND,.5)>P.y+20&&!en&&go(id('pad')))return true}
  return false},
 // the stick while a jetpack burns: hop along low, and save enough to land softly
 botJet(e,mode,inp){if(!(e.jetFuel>0)||e.swim)return;const alt=e.pos.y-Math.max(W.H(e.pos.x,e.pos.z),F.y);if(e.grounded){if(mode==='rotate'||mode==='high'||mode==='flee')inp.jump=true}else if(alt<6||e.vel.y<-9)inp.jump=true}
};
