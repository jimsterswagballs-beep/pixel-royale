// v77: Jameson Lee Cooper's kids. They are allied "zombies" (ty 'kid') living in this.zombies, so every weapon, melee swing and
// hitscan already hits them, they ride the zombie snapshot (applyZombieSnap) and sync through the zsp/zb/zh/zd/zfx events.
// The host does all the thinking (kidThink); everyone draws them (kidVis). They are sprites, like the players.
import * as THREE from 'three';
import * as W from './world.js';
import {clamp,lerp} from './data.js';
import {crispMat} from './shared.js';
import k1 from './kid_1.png';import k2 from './kid_2.png';import k3 from './kid_3.png';import k4 from './kid_4.png';import k5 from './kid_5.png';

export const KWID=-45,KLIFE=38,KMAX=8,KMAX_REUNION=10;
// v: 1 Scout, 2 Gazer (ranged), 3 Brawler, 4 Skitter, 5 Little Medic (heals, never attacks)
export const KID={
 1:{n:'Scout',hp:38,spd:6.6,dmg:7,cd:.9,reach:1.9,sc:1.5,col:'#e6d28c'},
 2:{n:'Gazer',hp:34,spd:4.5,dmg:6,cd:1.4,rng:12,sc:1.5,col:'#6b8fc0'},
 3:{n:'Brawler',hp:78,spd:5,dmg:14,cd:1.25,reach:2.2,sc:1.75,col:'#e8222a'},
 4:{n:'Skitter',hp:28,spd:7.8,dmg:4.5,cd:.55,reach:1.7,sc:1.3,col:'#b6e41c'},
 5:{n:'Little Medic',hp:46,spd:5.2,dmg:0,cd:2.4,heal:5,sc:1.5,col:'#bfe6ff'}
};
const SRC={1:k1,2:k2,3:k3,4:k4,5:k5},texs={};
const kidTex=v=>texs[v]||(texs[v]=(()=>{const t=new THREE.TextureLoader().load(SRC[v]);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;return t})());
const _bg=new THREE.PlaneGeometry(1,1);

export function makeKidMesh(v){
 v=KID[+v]?+v:1;const V=KID[v];
 const root=new THREE.Group(),bb=new THREE.Group();root.add(bb);
 const m=crispMat(kidTex(v));const plane=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.7),m);plane.position.y=.85;plane.layers.set(1);bb.add(plane);
 const sh=new THREE.Mesh(new THREE.CircleGeometry(.5,12),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.05;root.add(sh);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.52,.64,20),new THREE.MeshBasicMaterial({color:'#6aff8a',transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.07;root.add(ring);
 const bar=new THREE.Group();bar.position.y=1.9;
 const back=new THREE.Mesh(_bg,new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.6,depthWrite:false}));back.scale.set(1,.12,1);
 const fill=new THREE.Mesh(_bg,new THREE.MeshBasicMaterial({color:V.col,depthWrite:false}));fill.scale.set(1,.12,1);fill.position.z=.01;bar.add(back,fill);bar.visible=false;root.add(bar);
 return{root,bb,plane,mat:m,sh,ring,bar,fill,v,P:null};
}

export const kidMethods={
 // ---------------------------------------------------------------- everyone: a kid appears
 kidAdd(z,ev){
  z.kid=1;z.v=KID[+ev.c]?+ev.c:1;const V=KID[z.v];z.hp=z.maxHp=V.hp;z.st='walk';z.life=ev.lf||KLIFE;z.atk=0;z.age=0;z.tkind='';z.tgt=-1;z.ztg=-1;z.healT=1.5;z.rl=0;
  z.thinkT=Math.random()*.2;z.orbA=Math.random()*6.28;z.orbR=2.4+Math.random()*2.2;z.P.root.position.set(z.x,z.y,z.z);
  const p=z.P;p.root.scale.setScalar(.01);
  this.fx.burst(z.x,z.y+.8,z.z,16,4,V.col,.6,2);this.fx.ring(new THREE.Vector3(z.x,z.y+.1,z.z),1.6,V.col,.4);
  for(let i=0;i<6;i++)this.fx.puff(z.x+(Math.random()-.5)*.5,z.y+.2+i*.35,z.z+(Math.random()-.5)*.5,0,2.2,0,i%2?'#fff6c8':V.col,.5,.3,.6,.7,0,.3);   // light pillar
  this.audio.play('kid'+z.v,new THREE.Vector3(z.x,z.y+1,z.z),.8);z.lx=z.x;z.lz=z.z;z.lT=0;
 },
 kidCount(e){let n=0;if(!this.zombies)return 0;for(const z of this.zombies.values())if(z.kid&&z.owner===e.id)n++;return n},
 // ---------------------------------------------------------------- host: summon
 kidSummon(own,n,cap,vs){
  if(this.role==='client')return 0;let have=this.kidCount(own),made=0,medic=0;
  for(const z of this.zombies.values())if(z.kid&&z.owner===own.id&&z.v===5)medic++;
  for(let i=0;i<n&&have<cap;i++){
   let v=vs&&vs[i]?vs[i]:1+Math.floor(Math.random()*5);if(v===5&&medic>=1)v=1+Math.floor(Math.random()*4);if(v===5)medic++;
   const a=Math.random()*6.283,r=2+Math.random()*1.6;let x=own.pos.x+Math.cos(a)*r,zz=own.pos.z+Math.sin(a)*r;
   if(W.blocked(x,own.pos.y,zz,.4,1.2,.7)){x=own.pos.x;zz=own.pos.z}
   this.emit({k:'zsp',id:this.nextZid++,ty:'kid',x,y:W.H(x,zz),z:zz,o:own.id,tm:own.team,c:String(v),n:'',q:1,lf:KLIFE});have++;made++}
  return made},
 // the "who is my enemy" test for a kid
 kidFoe(z,e){return e.alive&&!e.drop&&e.team!==z.team&&!(e.car>=0)&&!(e.cloakT>0)&&!(e.sporeT>0)},
 // ---------------------------------------------------------------- host: thinking
 kidThink(z,dt,targets){
  const V=KID[z.v],own=this.ents.get(z.owner),oal=own&&own.alive?own:null,t=this.t;
  z.life-=dt;z.atk-=dt;z.healT-=dt;
  if(z.life<=0){z.expired=true;this.zombieKill(z,null,false);return}
  const rally=oal&&oal.rallyUntil>t,bst=rally?1:0;
  const hold=!!(oal&&oal.kidHold&&!rally),rx=hold?oal.holdX:oal?oal.pos.x:z.x,rz=hold?oal.holdZ:oal?oal.pos.z:z.z;   // v77b: where the family gathers
  // choose a target about 4 times a second
  z.thinkT-=dt;
  if(z.thinkT<=0&&!V.heal){z.thinkT=.22+Math.random()*.1;
   let best=null,bs=1e9,kind='';const aggro=rally?60:hold?18:26;
   if(rally&&oal.rallyTg>=0){const e=this.ents.get(oal.rallyTg);if(e&&this.kidFoe(z,e)){best=e;kind='e';bs=0}}
   if(!best)for(const e of this.list){if(!this.kidFoe(z,e))continue;const d=Math.hypot(e.pos.x-z.x,e.pos.z-z.z);if(d>aggro||Math.abs(e.pos.y-z.y)>25)continue;if(hold&&Math.hypot(e.pos.x-rx,e.pos.z-rz)>22)continue;
    const sc=d*(e.id===z.tgt?.7:1);if(sc<bs){bs=sc;best=e;kind='e'}}
   // fungus zombies, Terracotta soldiers and the other team's kids are enemies too, but only close by
   let zb=null,zs=14;for(const o of this.zombies.values()){if(o===z||o.ty==='hive'||o.st==='rise'||o.st==='dorm')continue;if(o.kid&&o.team===z.team)continue;
    const d=Math.hypot(o.x-z.x,o.z-z.z);if(d<zs&&(!hold||Math.hypot(o.x-rx,o.z-rz)<22)){zs=d;zb=o}}
   if(zb&&(!best||zs<bs*.6)){best=zb;kind='z'}
   z.tkind=kind;z.tgt=kind==='e'?best.id:-1;z.ztg=kind==='z'?best.id:-1;
  }
  let tx=0,tz=0,ty=0,td=1e9,tg=null;
  if(z.tkind==='e'){tg=this.ents.get(z.tgt);if(!tg||!this.kidFoe(z,tg)){tg=null;z.tkind=''}else{tx=tg.pos.x;tz=tg.pos.z;ty=tg.pos.y}}
  else if(z.tkind==='z'){tg=this.zombies.get(z.ztg);if(!tg){z.tkind=''}else{tx=tg.x;tz=tg.z;ty=tg.y}}
  if(tg)td=Math.hypot(tx-z.x,tz-z.z);
  if(hold&&tg&&Math.hypot(tx-rx,tz-rz)>26){tg=null;z.tkind='';td=1e9}
  const sp=V.spd*(bst?1.25:1);
  if(V.heal){ // Little Medic: stays near the owner and patches up the family
   if(z.healT<=0&&oal){z.healT=V.cd;let did=false;
    if(oal.hp<oal.maxHp&&Math.hypot(oal.pos.x-z.x,oal.pos.z-z.z)<16){this.healHost(oal,V.heal,-1,true);did=true;this.emit({k:'zfx',i:z.id,w:'heal',tx:oal.pos.x,ty:oal.pos.y+1.2,tz:oal.pos.z})}
    for(const o of this.zombies.values()){if(o===z||!o.kid||o.team!==z.team||o.hp>=o.maxHp)continue;if(Math.hypot(o.x-z.x,o.z-z.z)<12){o.hp=Math.min(o.maxHp,o.hp+V.heal*1.5);did=true}}
    if(!did)z.healT=.6}
  }else if(tg){
   const rng=V.rng||0;
   if(rng){ // Gazer: keep 7-12 m away, zap with a laser
    if(td<6)this.zMove(z,(z.x-tx)/td,(z.z-tz)/td,sp,dt,false);
    else if(td>rng*.8)this.zApproach(z,tx,tz,td,sp,dt);
    else this.zFace(z,tx-z.x,tz-z.z,dt);
    if(z.st==='shoot'){z.stT+=0;if(z.stT>=.35&&!z.hitDone){z.hitDone=true;this.kidHit(z,own,tg,V.dmg*(bst?1.25:1),true)}if(z.stT>=.6){z.st='walk';z.stT=0}}
    else if(z.atk<=0&&td<rng&&W.losClear(z.x,z.y+1,z.z,tx,ty+1.2,tz)){z.st='shoot';z.stT=0;z.hitDone=false;z.atk=V.cd/(bst?1.3:1);this.emit({k:'za',i:z.id,a:'shoot'})}
   }else{
    if(z.st==='bite'){this.zFace(z,tx-z.x,tz-z.z,dt);if(z.stT>=.22&&!z.hitDone){z.hitDone=true;if(td<V.reach*1.5)this.kidHit(z,own,tg,V.dmg*(bst?1.25:1),false)}if(z.stT>=.45){z.st='walk';z.stT=0}}
    else{this.zApproach(z,tx,tz,td,sp,dt);
     if(z.atk<=0&&td<V.reach&&Math.abs(ty-z.y)<2.4){z.st='bite';z.stT=0;z.hitDone=false;z.atk=V.cd/(bst?1.3:1);this.emit({k:'zb',i:z.id,t:z.tkind==='e'?tg.id:-1})}}
   }
  }else{
   if(z.st!=='walk'){z.st='walk'}
  }
  if(!tg){ // follow the owner (or hold the spot Jameson marked): hang around in a loose circle
   if(oal){const od=Math.hypot(rx-z.x,rz-z.z);
    // stuck guard: far from the gathering point and not getting anywhere for 3 s -> pop back next to it
    z.lT+=dt;if(z.lT>=3){if(od>14&&Math.hypot(z.x-z.lx,z.z-z.lz)<1.2){const a=Math.random()*6.283;z.x=rx+Math.cos(a)*3;z.z=rz+Math.sin(a)*3;z.y=W.H(z.x,z.z);z.path=null;this.fx.burst(z.x,z.y+.8,z.z,10,3,V.col,.5,2)}z.lx=z.x;z.lz=z.z;z.lT=0}
    if(od>40&&!hold){const a=Math.random()*6.283;z.x=rx+Math.cos(a)*3;z.z=rz+Math.sin(a)*3;z.y=oal.pos.y;z.path=null;this.fx.burst(z.x,z.y+.8,z.z,10,3,V.col,.5,2)}
    else{z.orbA+=dt*.35;const gx=rx+Math.cos(z.orbA)*z.orbR,gz=rz+Math.sin(z.orbA)*z.orbR,gd=Math.hypot(gx-z.x,gz-z.z);
     if(gd>1.1)this.zApproach(z,gx,gz,gd,od>8?sp*1.25:sp*.8,dt)}}
  }
 },
 // Jameson's hold / follow command (key K): kids gather at the spot he is standing on, or follow him again
 kidCommand(e){if(this.role==='client'&&e.local)this.net.toHost({t:'kcmd'});else this.kidToggleHold(e)},
 kidToggleHold(e){if(this.role==='client')return;e.kidHold=!e.kidHold;e.holdX=e.pos.x;e.holdZ=e.pos.z;this.emit({k:'kfx',w:'hold',o:e.id,v:e.kidHold?1:0,x:e.pos.x,y:e.pos.y,z:e.pos.z})},
 // what each kid does when it is knocked out (host); expiring after 45 s does nothing
 kidDeath(z,by){
  const V=KID[z.v],own=this.ents.get(z.owner);
  if(z.v===3){for(const e of this.list){if(!this.kidFoe(z,e))continue;if(Math.hypot(e.pos.x-z.x,e.pos.z-z.z)<3.5&&Math.abs(e.pos.y-z.y)<2.5){this.damage(e,9,own||null,KWID,false,[e.pos.x,e.pos.y+1,e.pos.z]);this.emit({k:'st',i:e.id,s:'kb',vx:(e.pos.x-z.x)*3,vy:4,vz:(e.pos.z-z.z)*3},e.id)}}}
  else if(z.v===5&&own&&own.alive)this.healHost(own,8,-1,true);
  else if(z.v===1&&own&&own.alive)own.rallyUntil=Math.max(own.rallyUntil||0,this.t+3);   // a fallen Scout rallies the others for 3 s
 },
 kidHit(z,own,tg,dmg,ray){
  const V=KID[z.v];
  if(z.tkind==='e'){const pos=[tg.pos.x,tg.pos.y+1.1,tg.pos.z];
   if(ray)this.emit({k:'zfx',i:z.id,w:'zap',tx:pos[0],ty:pos[1],tz:pos[2]});
   this.damage(tg,dmg,own||null,KWID,false,pos);this.emit({k:'zbh',i:z.id,t:tg.id,dy:4})}
  else if(z.tkind==='z'){if(ray)this.emit({k:'zfx',i:z.id,w:'zap',tx:tg.x,ty:tg.y+1,tz:tg.z});this.zombieDamage(tg,dmg,own||null,KWID,false)}
 },
 // ---------------------------------------------------------------- host: Jameson's three abilities
 kidAbility(e,i,m){
  const x=e.pos.x,y=e.pos.y,z=e.pos.z;
  if(i===0){const n=this.kidSummon(e,3,KMAX);this.emit({k:'kfx',w:'summon',x,y,z,o:e.id});this.emit({k:'snd',n:'ab',p:[x,y,z]});if(!n&&e.local)this.hud.toast('Family is full','#ffd84a')}
  else if(i===1){
   let tg=null;const yaw=Number.isFinite(m&&m.yaw)?m.yaw:e.yaw;
   tg=this.findStrikeTarget(e,50,x,z,yaw);
   e.rallyUntil=this.t+7;e.rallyTg=tg?tg.id:-1;
   this.emit({k:'kfx',w:'rally',x,y,z,o:e.id,d:7,tg:tg?tg.id:-1});this.emit({k:'snd',n:'cold',p:[x,y,z]})}
  else{
   this.kidSummon(e,2,KMAX_REUNION);let n=0;
   for(const k of this.zombies.values()){if(!k.kid||k.owner!==e.id)continue;n++;k.hp=k.maxHp;k.life=Math.max(k.life,KLIFE*.7);const a=n*2.4;k.x=x+Math.cos(a)*(2+n*.3);k.z=z+Math.sin(a)*(2+n*.3);k.y=W.H(k.x,k.z);k.path=null;k.tx=k.x;k.tz=k.z;k.ty_=k.y}
   e.rallyUntil=this.t+8;e.rallyTg=-1;this.healHost(e,25,e.id,true);
   this.emit({k:'kfx',w:'reunion',x,y,z,o:e.id,d:8});this.emit({k:'snd',n:'ab',p:[x,y,z],g:1.2})}
 },
 // ---------------------------------------------------------------- everyone: events
 kidFx(ev){
  const fx=this.fx,p=new THREE.Vector3(ev.x,ev.y+.1,ev.z);
  if(ev.w==='summon'){fx.ring(p,5,'#ffd84a',.6);fx.ring(p,3,'#ffffff',.4);fx.burst(ev.x,ev.y+1,ev.z,40,6,'#ffd84a',.8,3);this.audio.play('ab',p,1)}
  else if(ev.w==='hold'){const e=this.ents.get(ev.o);if(e){e.kidHold=!!ev.v;e.holdX=ev.x;e.holdZ=ev.z}
   if(ev.v){fx.ring(p,6,'#7ac8ff',.9);fx.ring(p,3,'#ffffff',.6);for(let i=0;i<5;i++)fx.puff(ev.x,ev.y+.3+i*.4,ev.z,0,1.6,0,'#7ac8ff',.5,.3,.7,.7,0,.3)}
   if(ev.o===this.myId)this.hud.toast(ev.v?'Kids: HOLD this spot':'Kids: FOLLOW me',ev.v?'#7ac8ff':'#ffd84a')}
  else if(ev.w==='rally'||ev.w==='reunion'){if(ev.w==='rally')this.kidPing=ev.tg>=0?{id:ev.tg,until:this.t+(ev.d||6),n:0}:null;const c=ev.w==='rally'?'#ff5a5a':'#7affc0';fx.ring(p,ev.w==='rally'?8:12,c,.7);fx.burst(ev.x,ev.y+1.2,ev.z,50,7,c,.9,2);
   for(const z of this.zombies.values())if(z.kid&&z.owner===ev.o){z.rl=this.t+(ev.d||6);fx.burst(z.x,z.y+1,z.z,12,4,c,.5,2)}
   if(ev.o===this.myId){this.view.shake=Math.min(1,this.view.shake+.3);this.hud.toast(ev.w==='rally'?'Rally! Kids +25% speed, +25% damage':'Family Reunion!',c)}}
 },
 kidEvent(ev,z){
  const fx=this.fx,V=KID[z.v]||KID[1];
  switch(ev.k){
   case'zb':{z.biteAnim=this.t;if(Math.random()<.6)this.audio.play('kid'+z.v,new THREE.Vector3(z.x,z.y+1,z.z),.5);const t=this.ents.get(ev.t);if(t)fx.burst(t.pos.x,t.pos.y+1.1,t.pos.z,6,3,V.col,.3,4);return true}
   case'za':z.biteAnim=this.t;this.audio.play('kid'+z.v,new THREE.Vector3(z.x,z.y+1,z.z),.5);return true;
   case'zbh':{const t=this.ents.get(ev.t);if(t){fx.burst(t.pos.x,t.pos.y+1.2,t.pos.z,14,5,'#ff4a4a',.4,8);fx.burst(t.pos.x,t.pos.y+1.2,t.pos.z,8,4,V.col,.5,2);this.audio.play('hit',t.pos,.8);
     if(ev.t===this.myId){this.view.shake=Math.min(1,this.view.shake+.3);this.hud.flashDamage(new THREE.Vector3(z.x,z.y,z.z),this)}}return true}
   case'zfx':{
    if(ev.w==='zap'){const a=new THREE.Vector3(z.x,z.y+1,z.z),b=new THREE.Vector3(ev.tx,ev.ty,ev.tz),n=8;z.biteAnim=this.t;
     for(let i=0;i<=n;i++){const u=i/n;fx.burst(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,a.z+(b.z-a.z)*u,1,.6,'#9be0ff',.25,0)}
     fx.burst(b.x,b.y,b.z,10,4,'#7ff0ff',.4,4);this.audio.play('hit',b,.6)}
    else if(ev.w==='heal'){const a=new THREE.Vector3(z.x,z.y+1,z.z),b=new THREE.Vector3(ev.tx,ev.ty,ev.tz);
     for(let i=0;i<=6;i++){const u=i/6;fx.puff(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,a.z+(b.z-a.z)*u,0,.8,0,'#7affc0',.5,.3,.7,.6,0,.3)}
     fx.burst(b.x,b.y,b.z,12,3,'#7affc0',.6,2)}
    return true}
   case'zh':{z.hitT=.15;fx.burst(ev.x,ev.y,ev.z,ev.h?12:7,4,V.col,.35,6);fx.burst(ev.x,ev.y,ev.z,4,3,'#ffffff',.2,6);
    if(ev.by===this.myId){this.me.dmgDealt=(this.me.dmgDealt||0)+(ev.d||0);this.hud.hitmarker(false,!!ev.h,false);this.audio.play(ev.h?'head':'hit')}return true}
   case'zd':{const p=new THREE.Vector3(ev.x,ev.y+.9,ev.z);fx.burst(p.x,p.y,p.z,26,6,V.col,.7,5);fx.burst(p.x,p.y,p.z,12,4,'#ffffff',.5,3);fx.ring(new THREE.Vector3(ev.x,ev.y+.1,ev.z),2,V.col,.4);
    this.audio.play('hurt',p,.7);this.audio.play('kid'+z.v,p,.7);
    if(z.v===3){fx.ring(new THREE.Vector3(ev.x,ev.y+.2,ev.z),3.5,'#ff5a4a',.5);fx.burst(p.x,p.y,p.z,24,7,'#ff5a4a',.6,3)}
    else if(z.v===4){for(let i=0;i<8;i++)fx.puff(ev.x+(Math.random()-.5)*1.5,ev.y+.2,ev.z+(Math.random()-.5)*1.5,(Math.random()-.5)*2,.6,(Math.random()-.5)*2,'#8acc10',.6,.3,.9,.6,0,.4)}
    else if(z.v===5){fx.ring(new THREE.Vector3(ev.x,ev.y+.2,ev.z),3,'#7affc0',.6);for(let i=0;i<8;i++)fx.puff(ev.x,ev.y+.5+i*.2,ev.z,(Math.random()-.5),1.4,(Math.random()-.5),'#7affc0',.5,.3,.9,.6,0,.3)}
    else if(z.v===2){fx.burst(p.x,p.y,p.z,20,8,'#9be0ff',.5,0)}
    this.dynamic.remove(z.P.root);this.zombies.delete(z.id);
    if(ev.by===this.myId){this.hud.hitmarker(true,false);this.audio.play('kill');this.hud.toast('Kid down','#ffd84a')}return true}
  }
  return false},
 // ---------------------------------------------------------------- everyone, every frame
 kidVis(z,dt){
  const P=z.P,V=KID[z.v]||KID[1],cam=this.camera.position,time=this.t;
  z.age=(z.age||0)+dt;if(z.hitT>0)z.hitT-=dt;
  const run=clamp(z.spd/5,0,1.4),u=clamp(z.age/.35,0,1),pop=u<1?1+Math.sin(u*Math.PI)*.25:1,sc=V.sc*(u<1?u*pop:1);
  const bite=z.biteAnim&&time-z.biteAnim<.25?Math.sin((time-z.biteAnim)/.25*Math.PI):0;
  {const mine0=this.me&&z.team===this.me.team;P.root.visible=Math.hypot(z.x-cam.x,z.z-cam.z)<(mine0?90:60)}   // v77c: not visible from across the map;if(!P.root.visible)return;
  P.root.scale.setScalar(1);P.root.rotation.y=0;
  P.bb.rotation.y=Math.atan2(cam.x-z.x,cam.z-z.z);   // always faces the camera, like the players
  const hop=Math.abs(Math.sin(z.ph*1.7))*.22*run+Math.sin(time*2.2+z.seed*9)*.03;
  P.plane.scale.set(sc*(1+bite*.18),sc*(1-bite*.1),1);P.plane.position.y=.85*sc+hop+bite*.1-(1-u)*.7;P.plane.rotation.z=Math.sin(z.ph*1.7)*.12*run;
  const flash=z.hitT>0?.55:0,rl=z.rl>time;P.mat.glow.setRGB(flash+(rl?.18:0),flash*.6,flash*.6);
  const mine=this.me&&z.team===this.me.team;P.ring.material.color.set(rl?'#ff7a4a':mine?'#6aff8a':'#ff4a4a');P.ring.scale.setScalar(.8+Math.sin(time*4+z.seed*9)*.05);
  P.sh.scale.setScalar(sc*.7);
  P.bar.visible=z.hp<z.maxHp||mine;if(P.bar.visible){P.bar.position.y=1.75*sc+.35;P.bar.rotation.y=P.bb.rotation.y;const r=Math.max(.001,z.hp/z.maxHp);P.fill.scale.x=r;P.fill.position.x=-(1-r)*.5}
  if(rl&&Math.random()<dt*10)this.fx.puff(z.x+(Math.random()-.5)*.6,z.y+.2,z.z+(Math.random()-.5)*.6,0,.6,0,'#ff7a4a',.4,.3,.5,.5,0,.4);
  if(V.heal&&Math.random()<dt*2.5)this.fx.puff(z.x+(Math.random()-.5)*.6,z.y+1.8*sc/1.5,z.z+(Math.random()-.5)*.6,0,.9,0,'#7affc0',.5,.3,.9,.6,0,.3);
 }
,
 // the little panel for Jameson's player: how many kids are alive, which ones, and whether they hold or follow. Also the Rally target ping.
 kidHud(dt){
  let el=this.kidHudEl;const me=this.me,show=!!(me&&me.char==='jameson'&&me.alive&&!me.drop&&!this.over&&this.app&&this.app.game===this);
  if(!show){if(el)el.style.display='none';return}
  if(!el){el=this.kidHudEl=document.createElement('div');el.id='kidHud';el.style.cssText='position:fixed;left:14px;bottom:128px;z-index:12;padding:7px 12px;border-radius:10px;background:rgba(40,24,6,.78);border:2px solid #f0c070;color:#ffe9b8;font:700 12px Arial,sans-serif;letter-spacing:.5px;pointer-events:none';document.body.appendChild(el)}
  const ks=[];for(const z of this.zombies.values())if(z.kid&&z.owner===me.id)ks.push(z);
  const key=ks.map(z=>z.v+Math.ceil(z.hp/10)).join()+(me.kidHold?'h':'f');
  if(key!==this.kidHudKey){this.kidHudKey=key;const cols={1:'#e6d28c',2:'#6b8fc0',3:'#e8222a',4:'#b6e41c',5:'#bfe6ff'};
   el.innerHTML='KIDS '+ks.length+'/8 <span style="margin-left:6px">'+ks.map(z=>`<i style="display:inline-block;width:10px;height:${6+Math.round(z.hp/z.maxHp*8)}px;margin-right:3px;background:${cols[z.v]};border:1px solid #000;vertical-align:bottom"></i>`).join('')+'</span><br><span style="font-weight:400;opacity:.85">'+(me.kidHold?'HOLDING the marked spot':'FOLLOWING you')+' · [K] to switch</span>'}
  el.style.display='block';
  const pg=this.kidPing;if(pg){if(this.t>pg.until)this.kidPing=null;else{pg.n-=dt;const e=this.ents.get(pg.id);if(e&&e.alive&&pg.n<=0){pg.n=.45;this.fx.ring(new THREE.Vector3(e.pos.x,e.pos.y+.1,e.pos.z),2.2,'#ff4a4a',.45);this.fx.puff(e.pos.x,e.pos.y+2.6,e.pos.z,0,-.2,0,'#ff4a4a',.7,.7,.5,.9,0,.2)}}}
  if(me.kidHold){this.holdT=(this.holdT||0)-dt;if(this.holdT<=0){this.holdT=.8;this.fx.ring(new THREE.Vector3(me.holdX,W.H(me.holdX,me.holdZ)+.15,me.holdZ),4,'#7ac8ff',.8)}}
 }
};
