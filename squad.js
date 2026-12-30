// v107: team play, remade. Everything that makes Duos, Trios, Squads and Rumble feel like playing together.
//  Together   a team leaves the bus together and lands together. Bot teammates jump when you jump and land where you land
//  Perks      Duos: Bond (you both heal while you stay close, quicker revives). Trios: Second Wind (a shield for whoever still stands). Squads: reboot vans work twice as fast. Class Clash (a mode of its own): a class each
//  Pings      one button marks a place, an enemy or loot for your team, on the screen and on both maps. Bots act on them
//  Orders     Follow me, Hold here, Free
//  Rumble     two big teams, everybody comes back, first to the target wins
import * as THREE from 'three';
import * as W from './world.js';
import {WEAPONS,RARITY,clamp,mulberry32} from './data.js';
import {IMG,artKey} from './shared.js';
import {glyph} from './glyph.js';
import {REVIVE_T} from './knock.js';
const D=(a,b,c,d)=>Math.hypot(a-c,b-d),R=Math.random,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const MATE_COL=['#ffd23d','#3dc8ff','#ff7ad9','#7dff6a'];
export const KITS=[{k:'medic',n:'Medic',g:'heal',d:'Heals slowly, teammates close by too, and revives twice as fast'},{k:'scout',n:'Scout',g:'target',d:'Every enemy you hit stays marked for you and your team'},{k:'heavy',n:'Heavy',g:'shield',d:'Lands with 50 shield and takes 10% less damage'},{k:'supply',n:'Supplier',g:'box',d:'Never runs dry: slowly refills ammo, for teammates close by too'}];
const KIT_G={medic:'plus',scout:'target',heavy:'shield',supply:'box'};
export const GOAL_PER=1.5,RUMBLE_R=135,BACK_T=5;
const ORD=[['Follow me','#7dff6a'],['Hold here','#ffd23d'],['You are free','#cfe0ff']];
const PK={go:['Go here','#ffd23d'],enemy:['Enemy','#ff5a4a'],loot:['Loot','#6fd0ff'],gen:['Generator','#ffb35a']},PKN=['go','enemy','loot','gen'];

export const squadMethods={
 get rumble(){return this.gm==='rumble'},
 squadSetup(){
  this.pings=[];this.ordK=0;this.kitT=0;this.kitDone=false;this.squadCol=new Map();const me=this.me;
  if(me){let i=0;for(const e of this.list)if(e.team===me.team)this.squadCol.set(e.id,MATE_COL[i++%4])}
  const el=document.getElementById('kitBox');if(el)el.remove();
  if(this.rumble){const r=mulberry32(this.seed+77),P=W.POIS.filter(p=>Math.hypot(p.x,p.z)<190),c=P[r()*P.length|0]||P[0];this.rb={s:[0,0],goal:Math.max(12,Math.round(this.list.length*GOAL_PER)),cx:c.x,cz:c.z,q:[],a:r()*6.283};Object.assign(this.storm,{phase:0,state:'hold',t:1e9,cx:c.x,cz:c.z,r:RUMBLE_R,tcx:c.x,tcz:c.z,tr:RUMBLE_R,dmg:4})}else this.rb=null;
  if(!this.teamMode||this.role==='client')return;
  // one landing place for each team
  const T=new Map();for(const e of this.list){let a=T.get(e.team);if(!a)T.set(e.team,a=[]);a.push(e)}
  for(const[tm,L]of T){const b=L.filter(e=>e.bot&&e.ai);if(!b.length)continue;let t=b[0].ai.dropTgt;if(this.rumble){const s=this.rbSpawn(tm);t={x:s.x,z:s.z}}
   const hum=L.find(e=>!e.bot);b.forEach((e,i)=>{const a=i*2.1+tm;e.ai.dropTgt={x:t.x+Math.cos(a)*(this.rumble?14:7),z:t.z+Math.sin(a)*(this.rumble?14:7)};e.ai.exitS=this.busExitFor(e.ai.dropTgt,8)+i*5;e.ai.lead=hum?hum.id:-1});
   }
 },
 get kits(){const n=this.app.game===this?this.squadSize:0;return this.gm==='classes'},
 get squadSize(){const m={};let b=0;for(const e of this.list){m[e.team]=(m[e.team]||0)+1;b=Math.max(b,m[e.team])}return b},
 kitSet(e,k){if(!(k>=0&&k<4)||e.kit)return;e.kit=KITS[k].k;if(e.kit==='heavy')e.kitSh=50;this.emit({k:'sq',a:'kit',i:e.id,n:k})},
 // ------------------------------------------------------------------ host, every frame
 squadHost(dt){
  if(!this.teamMode&&!this.kits||this.role==='client'||this.over)return;const t=this.t;
  if(this.rumble)return this.rbHost(dt);
  // everybody who has not chosen a class by the time they land gets the one the team is missing
  if(this.kits&&!this.kitDone&&(this.kitT+=dt)>1){const late=t>22;for(const e of this.list){if(e.kit||!e.alive)continue;if(!late&&!(e.bot&&!this.list.some(o=>o.team===e.team&&!o.bot&&!o.kit)))continue;const has=new Set(this.list.filter(o=>o.team===e.team&&o.kit).map(o=>o.kit)),k=KITS.findIndex(q=>!has.has(q.k));this.kitSet(e,k<0?R()*4|0:k)}if(late)this.kitDone=true}
  for(const e of this.list)if(e.kitSh&&e.alive&&!e.drop){e.sh=Math.min(100,e.sh+e.kitSh);e.kitSh=0}
  if((this.sqT=(this.sqT||0)-dt)>0)return;this.sqT=.5;const duo=this.teamMode&&this.squadSize===2;
  for(const e of this.list){if(!e.alive||e.knocked||e.drop)continue;const med=e.kit==='medic',sup=e.kit==='supply';if(!duo&&!med&&!sup)continue;
   for(const o of this.list){if(o===e&&duo||o.team!==e.team||!o.alive||o.knocked||o.drop||D(o.pos.x,o.pos.z,e.pos.x,e.pos.z)>(duo?18:14))continue;
    if((duo||med)&&t-o.lastHit>5&&o.hp<o.maxHp*.75){o.hp=Math.min(o.maxHp*.75,o.hp+(duo?.7:.9));if((o.hfT||0)<t){o.hfT=t+3;this.emit({k:'sq',a:'heal',i:o.id})}}
    if(sup&&(o.supT||0)<t){for(const s of o.inv){if(!s||s.k!=='w'||s.w<=0)continue;const a=WEAPONS[s.w].ammo,min={light:60,med:60,shells:10,heavy:8}[a];if(min&&o.ammo[a]<min){const n=Math.ceil(min*.35);o.supT=t+12;if(o.peer!==undefined&&!o.local)this.emit({k:'sq',a:'ammo',i:o.id,t:a,n},o.id);else o.ammo[a]+=n;if(o.peer!==undefined&&!o.local)this.acGrant(o,{k:'a',t:a,n});break}}}}}
 },
 // faster revives: used by the knock timers
 reviveMul(r){return(r.kit==='medic'?2:1)*(this.squadSize===2?1.4:1)},
 // somebody on the team went down: trios stand up straighter
 squadDown(t){if(!this.teamMode||this.rumble||this.squadSize!==3)return;for(const e of this.list)if(e!==t&&e.team===t.team&&e.alive&&!e.knocked&&!e.drop&&!((e.swT||0)>this.t)){e.swT=this.t+25;e.sh=Math.min(100,e.sh+30);this.emit({k:'sq',a:'wind',i:e.id})}},
 squadHit(t,by){if(by&&by.kit==='scout'&&by!==t&&!((t.mkT||0)>this.t)){t.mkT=this.t+3.5;this.emit({k:'sq',a:'ping',tm:by.team,by:by.id,p:1,e:t.id,x:t.pos.x,y:t.pos.y,z:t.pos.z,q:1})}},
 squadOut(t,by){ // the last of a team is gone
  if(!this.teamMode||this.rumble||this.list.some(e=>e.team===t.team&&e.alive))return;const L=this.list.filter(e=>e.team===t.team);if(L.length<2)return;const h=L.find(e=>!e.bot)||L[0];this.emit({k:'sq',a:'wipe',n:h.name,by:by?by.id:-1,left:new Set(this.list.filter(e=>e.alive).map(e=>e.team)).size})},
 // ------------------------------------------------------------------ pings and orders
 pingAsk(){ // on your own machine: what are you looking at?
  const me=this.me,t=this.t;if(!this.teamMode||t<(this.pgT||0))return;this.pgT=t+.45;const v=this.viewEnt()||me,cp=this.camera.position,d=this.camera.getWorldDirection(new THREE.Vector3()),h=W.rayWorld(cp.x,cp.y,cp.z,d.x,d.y,d.z,260),L=h?h.t:260;let k=0,x=cp.x+d.x*L,y=cp.y+d.y*L,z=cp.z+d.z*L,b=.05;
  const near=(px,py,pz,kind,w=1)=>{const ax=px-cp.x,ay=py-cp.y,az=pz-cp.z,l=Math.hypot(ax,ay,az);if(l>L+3||l<1)return;const a=Math.acos(clamp((ax*d.x+ay*d.y+az*d.z)/l,-1,1))/w;if(a<b){b=a;k=kind;x=px;y=py;z=pz}};
  for(const e of this.list)if(e.alive&&e.team!==me.team&&e.drop!=='bus'&&!(e.cloakT>0))near(e.pos.x,e.pos.y+1,e.pos.z,1,1.6);
  if(!k){if(this.dr)for(const g of this.dr.gens)near(g.x,g.y+1,g.z,3,1.6);for(const l of this.loot.values())if(Math.abs(l.x-cp.x)<60&&Math.abs(l.z-cp.z)<60)near(l.x,l.y+.4,l.z,2)}
  if(!k&&!h){const q=(cp.y-W.H(cp.x,cp.z))/Math.max(.05,-d.y);if(d.y<0&&q<400){x=cp.x+d.x*q;z=cp.z+d.z*q;y=W.H(x,z)}else return}
  void v;if(this.role==='client')this.net.toHost({t:'ping',x,y,z,k});else this.pingHost(me,k,x,y,z)},
 pingHost(e,k,x,y,z){if(!(k>=0&&k<4)||e.knocked&&k!==0&&k!==1)k=0;let id=-1;if(k===1){const o=this.list.filter(q=>q.alive&&q.team!==e.team).map(q=>[D(q.pos.x,q.pos.z,x,z),q]).sort((a,b)=>a[0]-b[0])[0];if(o&&o[0]<5)id=o[1].id}
  this.emit({k:'sq',a:'ping',tm:e.team,by:e.id,p:k,e:id,x,y,z});
  for(const b of this.list){if(!b.bot||b.team!==e.team||!b.ai||!b.alive)continue;if(k===1){const o=this.ents.get(id);b.ai.lastSeenPos={x,z,t:this.t};b.ai.lastSeenT=this.t;b.ai.glance={x,z,t:this.t};if(o&&this.t-(b.ai.hitT||-99)>3)b.ai.ord={x,z,t:this.t+14,why:'hunt',tol:12}}else b.ai.ord={x:x+(R()-.5)*3,z:z+(R()-.5)*3,t:this.t+(k===0?26:16),why:'ping',tol:k===3?2:3}}},
 orderAsk(k){if(!this.teamMode||this.rumble)return;k=k===undefined?(this.ordK+1)%3:k;this.ordK=k;if(this.role==='client')this.net.toHost({t:'order',k});else this.orderHost(this.me,k)},
 orderHost(e,k){if(!(k>=0&&k<3))return;for(const b of this.list)if(b.bot&&b.team===e.team&&b.ai){b.ai.free=k===2;b.ai.cmd=k===2?null:{k,by:e.id,x:e.pos.x,z:e.pos.z};b.ai.ord=null}this.emit({k:'sq',a:'ord',tm:e.team,by:e.id,n:k})},
 // a bot teammate does as it is told, unless somebody is shooting at it. Returns true when an order decided where it goes
 botOrder(e,best,bd){
  const ai=e.ai,t=this.t;if(!this.teamMode)return false;if(best&&bd<45||t-(ai.hitT||-99)<4||ai.kmate)return false;const o=ai.ord;if(o){if(t>o.t||D(o.x,o.z,e.pos.x,e.pos.z)<o.tol+.5&&(o.at=(o.at||0)+1)>14)ai.ord=null;else{this.setGoal(e,o.x,o.z,o.tol,o.why);return true}}
  let c=ai.cmd,far=11;if(!c){if(ai.free||!(ai.lead>=0)||this.rb)return false;c={k:0,by:ai.lead};far=34}const L=this.ents.get(c.by);if(c.k===0){if(!L||!L.alive||L.drop)return false;const d=D(L.pos.x,L.pos.z,e.pos.x,e.pos.z);if(d<far)return false;const a=e.id*2.1;this.setGoal(e,L.pos.x+Math.cos(a)*4,L.pos.z+Math.sin(a)*4,3,'mate');return true}
  if(!this.inZoneAt(c.x,c.z,0))return false;if(D(c.x,c.z,e.pos.x,e.pos.z)<5){this.clearGoal(e);return true}this.setGoal(e,c.x+Math.cos(e.id*2)*3,c.z+Math.sin(e.id*2)*3,2,'mate');return true},
 // bot teammates of a real player leave the bus when that player does, and steer for the same place
 botDropWith(e){const L=this.ents.get(e.ai.lead);if(!L||L.bot||!L.alive)return false;if(e.drop==='bus'){if(L.drop==='bus')return this.bus.t*this.bus.speed<this.bus.len-45;if(e.ai.jt===undefined)e.ai.jt=this.t+.25+R()*.8;if(this.t<e.ai.jt)return true;e.ai.exitS=0;return false}
  const a=e.id*2.1,l=L.drop?Math.max(0,L.pos.y-W.H(L.pos.x,L.pos.z)):0,ex=l*.08;e.ai.dropTgt={x:L.pos.x+(L.drop?L.vel.x*.8-Math.sin(L.yaw)*ex:0)+Math.cos(a)*5,z:L.pos.z+(L.drop?L.vel.z*.8-Math.cos(L.yaw)*ex:0)+Math.sin(a)*5};return false},
 // ------------------------------------------------------------------ Rumble
 rbSpawn(tm){const q=this.rb,a=q.a+(tm%2)*Math.PI;let b=null,bs=-1e9;for(let i=0;i<26;i++){const k=a+(R()-.5)*1.3,l=RUMBLE_R*(.45+R()*.42),x=q.cx+Math.cos(k)*l,z=q.cz+Math.sin(k)*l,h=W.H(x,z);if(h<1.4||W.blocked(x,h+.2,z,.6,1.9,.5))continue;let near=1e9;for(const e of this.list)if(e.alive&&!e.drop&&e.team!==tm)near=Math.min(near,D(e.pos.x,e.pos.z,x,z));const s=Math.min(near,60)+R()*8;if(s>bs){bs=s;b={x,z}}}return b||{x:q.cx+Math.cos(a)*40,z:q.cz+Math.sin(a)*40}},
 rbKill(t,by){const q=this.rb;if(!q||this.over)return;if(by&&by.team!==t.team&&by.team<2)q.s[by.team]++;else q.s[1-t.team%2]++;q.q.push({id:t.id,t:this.t+BACK_T});this.emit({k:'sq',a:'score',s:q.s.slice(),i:t.id});
  const w=q.s[0]>=q.goal?0:q.s[1]>=q.goal?1:-1;if(w>=0){const L=this.list.filter(e=>e.team===w).sort((a,b)=>b.kills-a.kills),e=L.find(o=>o.alive)||L[0];this.emit({k:'end',win:e?e.id:-1,tm:w})}},
 rbHost(){const q=this.rb;if(!q)return;for(let i=q.q.length-1;i>=0;i--){const r=q.q[i];if(this.t<r.t)continue;q.q.splice(i,1);const e=this.ents.get(r.id);if(!e||e.alive)continue;const s=this.rbSpawn(e.team);this.rebootEnt(e,{x:s.x-2.2,z:s.z},e);this.rbKit(e);e.hp=e.maxHp;e.sh=50;e.safeT=this.t+2.5}},
 // a fresh set of guns each time: something for close, something for far, and bandages
 rbKit(e){const pick=t=>{const L=WEAPONS.map((w,i)=>[w,i]).filter(([w,i])=>i>0&&w.t===t&&!w.nw&&!w.dyn&&!w.fungal&&!w.rare&&!w.melee);return L.length?L[R()*L.length|0][1]:-1},a=pick(R()<.6?'ar':'sn'),b=pick(R()<.5?'sg':'smg'),give=(w,r,s)=>{if(w<0)return;const wd=WEAPONS[w],it={k:'w',w,r,mag:wd.mag};e.inv[s]=it;if(e.peer!==undefined&&!e.local)this.acGrant(e,{k:'w',w,r,mag:wd.mag,d:1})};
  give(a,1+(R()*3|0),1);give(b,1+(R()*3|0),2);e.cur=1;const am={light:120,med:120,shells:24,heavy:20};for(const k in am){e.ammo[k]=am[k];if(e.peer!==undefined&&!e.local)this.acGrant(e,{k:'a',t:k,n:am[k]})}e.inv[3]={k:'i',id:'bandage',n:5};if(e.peer!==undefined&&!e.local){this.acGrant(e,{k:'i',id:'bandage',n:5});this.emit({k:'sq',a:'load',i:e.id,v:e.inv.map(s=>s?Object.assign({},s):null),m:am},e.id)}},
 // ------------------------------------------------------------------ what everybody sees
 squadEvent(ev){
  const me=this.me,H=this.hud;if(!me)return;const e=this.ents.get(ev.i);
  if(ev.a==='kit'){if(e){e.kit=KITS[ev.n].k;if(e===me){H.toast('You are the '+KITS[ev.n].n,'#9be8ff');const b=document.getElementById('kitBox');if(b)b.remove()}}}
  else if(ev.a==='heal'){if(e&&e.spr)for(let i=0;i<5;i++)this.fx.emit(e.pos.x+(R()-.5),e.pos.y+.4+R(),e.pos.z+(R()-.5),0,1.2,0,'#7dff9a',.8,0,.22)}
  else if(ev.a==='ammo'){me.ammo[ev.t]=(me.ammo[ev.t]||0)+ev.n;H.toast('Ammo from your Supplier','#ffd9a0')}
  else if(ev.a==='wind'){if(e){this.fx.ring(e.pos,2.4,'#6fd0ff',.5);if(e===me){me.sh=Math.min(100,me.sh+(this.role==='client'?30:0));H.toast('Second Wind: +30 shield','#9be8ff');this.audio.play('buff')}}}
  else if(ev.a==='wipe'){const b=this.ents.get(ev.by),mine=b&&b.team===me.team;H.toast((mine?'Your team wiped out ':'')+ev.n+"'s team"+(mine?'':' is out')+' · '+ev.left+' left',mine?'#ffd23d':'#cfe0ff');if(mine)this.audio.play('quest')}
  else if(ev.a==='ord'){if(ev.tm!==me.team)return;const o=ORD[ev.n],b=this.ents.get(ev.by);H.toast((b===me?'Order: ':b?b.name+': ':'')+o[0],o[1]);this.audio.play('ui')}
  else if(ev.a==='ping'){if(ev.tm!==me.team)return;const b=this.ents.get(ev.by);this.pings=this.pings.filter(p=>p.by!==ev.by||ev.q&&!p.q||(ev.q&&p.e!==ev.e));this.pings.push({by:ev.by,k:PKN[ev.p]||'go',e:ev.e,x:ev.x,y:ev.y,z:ev.z,t:this.t,d:ev.q?3.5:ev.p===1?7:14,n:b?b.name:'',q:ev.q});if(!ev.q)this.audio.play(ev.p===1?'call':'popup',null,.55);if(this.pings.length>12)this.pings.shift()}
  else if(ev.a==='score'){if(this.rb)this.rb.s=ev.s;if(e===me)this.rbBack=this.t+BACK_T}
  else if(ev.a==='load'&&e===me){me.inv=ev.v;Object.assign(me.ammo,ev.m);me.cur=1;me.equipT=.3}},
 squadTick(dt){
  if(!this.teamMode&&!this.kits)return;const me=this.me,I=this.input,t=this.t;if(this.teamMode&&!this.over&&this.app.playing!==false){if(I.pressed('ping'))this.pingAsk();if(I.pressed('order'))this.orderAsk()}
  this.pings=this.pings.filter(p=>{if(p.e>=0){const e=this.ents.get(p.e);if(!e||!e.alive)return false;if(t-p.t<(p.q?3.5:2.5)){p.x=e.rpos.x;p.y=e.rpos.y+1;p.z=e.rpos.z}}return t-p.t<p.d});
  // the class card, while you are still on the bus or in the air
  if(this.kits&&!me.kit&&me.alive&&t>1.2&&t<22&&!document.getElementById('kitBox'))this.kitCard();const kb=document.getElementById('kitBox');if(kb&&(me.kit||t>22||!this.running||this.over))kb.remove();else if(kb)for(let i=0;i<4;i++)if(I.pressed('s'+(i+1)))this.kitAsk(i)},
 kitAsk(k){if(this.me.kit)return;if(this.role==='client')this.net.toHost({t:'kit',k});else this.kitSet(this.me,k)},
 kitCard(){const b=document.createElement('div');b.id='kitBox';b.innerHTML='<h3>Pick your class</h3><div>'+KITS.map((q,i)=>`<button data-k="${i}"><kbd>${i+1}</kbd>${glyph(KIT_G[q.k])}<b>${q.n}</b><small>${q.d}</small></button>`).join('')+'</div>';document.body.appendChild(b);b.querySelectorAll('button').forEach(q=>{q.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.kitAsk(+q.dataset.k)})})},
 squadReset(){const b=document.getElementById('kitBox');if(b)b.remove();this.pings=[];this.rb=null},
 mateCol(e){return(this.squadCol&&this.squadCol.get(e.id))||'#7dff6a'},
 // markers for the HUD: [{key,cls,x,y,z,name,d,col}]
 pingMarks(){return this.r2Marks().concat((this.pings||[]).map((p,i)=>({key:'pg'+p.by+(p.q?'q'+p.e:''),cls:'ping '+p.k,x:p.x,y:p.y+(p.k==='enemy'?1.3:.7),z:p.z,name:p.q?'Marked':PK[p.k][0]+(p.n&&p.by!==this.myId?' · '+p.n:''),d:p,col:PK[p.k][1]})))},
};

// ------------------------------------------------------------------ the team panel (hud.js calls this five times a second)
const wName=e=>{const w=e.wi;return w>=10?`<span style="color:${(RARITY[w%10]||RARITY[0]).c}">${esc(WEAPONS[w/10|0].n)}</span>`:'<span>Pickaxe</span>'};
export function teamPanel(g,me){
 if(g.rb){const m=me.team%2,s=g.rb.s,wait=!me.alive&&!g.over?Math.max(0,Math.ceil((g.rbBack||0)-g.t)):0;return`<div class="rmb"><div class="us" style="--p:${Math.min(100,s[m]/g.rb.goal*100)}%"><b>${s[m]}</b><small>Us</small></div><span>First to ${g.rb.goal}</span><div class="em" style="--p:${Math.min(100,s[1-m]/g.rb.goal*100)}%"><b>${s[1-m]}</b><small>Them</small></div></div>${wait||(!me.alive&&!g.over)?`<div class="rmw">Back in ${wait}</div>`:''}`}
 const mates=g.list.filter(o=>o!==me&&o.team===me.team);if(!mates.length)return'';const yaw=me.yaw;
 return mates.map((o,i)=>{const dx=o.pos.x-me.pos.x,dz=o.pos.z-me.pos.z,d=Math.round(Math.hypot(dx,dz)),col=g.mateCol(o),card=[...g.cards.values()].find(c=>c.owner===o.id),kit=o.kit?glyph(KIT_G[o.kit]):'',im=(IMG[artKey(o.char,o.cos)]||IMG[o.char]||{}).front,a=Math.round(((Math.atan2(-dx,-dz)-yaw)*-57.3)/8)*8,hp=clamp(o.hp/o.maxHp*100,0,100);
  const st=!o.alive?(card?`<em class="cd">${card.carrier>=0?'Card with '+esc((g.ents.get(card.carrier)||{}).name||'a teammate'):'Card on the ground'}</em>`:'<em class="ko">Out</em>'):o.knocked?`<em class="kn">Needs a revive</em><i class="rv"><u style="width:${o.reviveT>0?Math.min(100,o.reviveT/REVIVE_T*100):hp}%"></u></i>`:`<i class="hp"><u style="width:${hp}%"></u></i><i class="sh"><u style="width:${clamp(o.sh+(o.ts||0),0,100)}%"></u></i><em>${wName(o)}</em>`;
  return`<div class="tm2${o.alive?'':' out'}${o.knocked&&o.alive?' kn':''}" style="--c:${col}"><div class="pc"><img src="${im||''}" alt=""></div><div class="in"><b>${esc(o.name)}${kit}</b>${st}</div>${o.alive?`<div class="ds"><svg viewBox="0 0 10 10" style="transform:rotate(${a}deg)"><path d="M5 0 9 9 5 7 1 9Z"/></svg>${d}m</div>`:''}</div>`}).join('')}
