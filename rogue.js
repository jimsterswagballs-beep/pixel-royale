// v107 "Wild Cards": a roguelike battle royale. Everybody starts with one card. Every elimination deals you three more and you keep one; so does every
// new storm circle, so nobody is left behind. Cards stack, and some pairs combine into something neither of them does alone.
// The host deals, checks and applies everything (rgAsk is only a wish). What a card changes about your own hands (speed, reload, jumps) is read from e.rg on
// your machine too, and every client is told about every pick.
import * as THREE from 'three';
import * as W from './world.js';
import {WEAPONS,clamp} from './data.js';
import {glyph} from './glyph.js';
import {Arm,POSE} from './kraken.js';
const R=Math.random,D=(a,b,c,d)=>Math.hypot(a-c,b-d),V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const RAR=[{n:'Common',c:'#b8c4d8'},{n:'Rare',c:'#3f9dff'},{n:'Epic',c:'#c25cff'},{n:'Legendary',c:'#ffb22e'}];
// id, name, glyph, rarity, most you can hold, text. The text says what one card does
const C=(id,n,g,r,m,d,k)=>({id,n,g,r,m,d,k});
export const CARDS=[
 C('dmg','Heavy Rounds','gun',0,6,'+10% damage','off'),C('hp','Thick Skin','heart',0,5,'+20 max health, and heals you 20','def'),C('speed','Light Feet','foot',0,4,'Run 6% faster','mov'),
 C('reload','Quick Hands','hand',0,3,'Reload 20% faster','off'),C('rate','Happy Trigger','bolt',0,4,'Shoot 9% faster','off'),C('jump','Spring Legs','jump',0,3,'Jump 18% higher','mov'),
 C('steady','Steady Hands','target',0,3,'25% less spread and recoil','off'),C('snack','Snack Break','burger',0,3,'Heal 1.5 a second after 4 quiet seconds','def'),C('cell','Shield Cell','shield',0,4,'+30 shield now, +12 with every elimination','def'),
 C('close','Brawler','glove',0,3,'+18% damage within 9 metres','off'),C('far','Long Shot','eye',0,3,'+18% damage past 40 metres','off'),C('ammo','Deep Pockets','bag',0,2,'Ammo now, and an elimination refills your guns','off'),
 C('vamp','Vampire','ogre',1,3,'Heal 12% of the damage you do','def'),C('chain','Chain Spark','bolt',1,3,'Hits jump to an enemy close by for 35%','off'),C('burn','Hot Rounds','flame',1,3,'Hits set people on fire','off'),C('frost','Cold Rounds','flake',1,2,'Hits slow people down','off'),
 C('twin','Twin Shot','duo',1,3,'20% chance that a hit counts twice','off'),C('thorn','Prickly','coral',1,3,'Whoever shoots you takes 20% back','def'),C('head','Headhunter','skull',1,3,'+30% headshot damage','off'),C('boom','Party Popper','bomb',1,2,'People you eliminate explode','off'),
 C('adren','Adrenaline','chili',1,2,'+25% speed for 6 seconds after an elimination','mov'),C('air','Air Walker','bird',1,2,'One more jump in the air','mov'),C('last','Last Stand','anger',1,2,'Take 30% less damage under 35 health','def'),C('ghost','Untouchable','ghost',1,2,'Nothing hurts you for 1.5 s after an elimination','def'),
 C('blade','Orbit Blades','sword',2,3,'Two blades circle you and cut anybody close','off'),C('drone','Drone Pal','bot',2,3,'A little drone shoots whoever is nearest','off'),C('meteor','Meteor Mark','comet',2,2,'Every 8th hit calls down a meteor','off'),C('mirror','Lucky Coat','clover',2,2,'17% chance that a hit does nothing','def'),
 C('exec','Finisher','medal',2,1,'Enemies under 20 health go down at once','off'),C('greed','Snowball','up',2,2,'+4% damage for every elimination, for good','off'),C('magnet','Pickpocket','cash',2,1,'Eliminations drop an epic weapon','off'),C('regen','Second Breath','bubbles',2,2,'An elimination heals you 50','def'),
 C('second','Second Life','hero',3,1,'Once: get back up with 75 health','def'),C('hole','Black Hole','orb',3,1,'Eliminations open a black hole that pulls people in','off'),C('giant','Giant','hammer',3,1,'+80 health, +20% damage, and you are huge','def'),C('glass','Glass Cannon','gem',3,1,'+60% damage, but half your health','off'),
 // v120: fifteen more
 C('dodge','Quick Step','wind',0,3,'Getting hit makes you 15% faster for 2 seconds','mov'),C('gift','Care Package','gift',0,2,'Every new storm circle gives you 35 shield and ammo','def'),C('crowd','Crowd Fighter','team',0,3,'+5% damage for each enemy within 20 metres','off'),C('clock','Slow Burner','clock',0,2,'+2% damage for every 20 seconds you hold it, up to 20%','off'),
 C('mark',"Hunter's Mark",'scope',1,2,'People you hit take 12% more from you for 5 seconds','off'),C('venom','Venom','germ',1,3,'Hits poison for 5 seconds','off'),C('shrap','Shrapnel','star',1,2,'Hits throw 25% onto everybody close to the target','off'),C('bubble','Guardian Bubble','bubbles',1,2,'Drop under 45 health and a bubble soaks up 40, every 35 seconds','def'),
 C('nova','Ice Nova','flake',2,1,'An elimination freezes everybody within 11 metres','off'),C('skyeye','Eye in the Sky','eye',2,2,'Every 6 seconds a beam burns the nearest enemy','off'),C('copy','Copycat','swirl',2,1,'An elimination copies one of their cards','off'),C('burst','Glass Shield','shell',2,2,'When your shield breaks it blows up around you','def'),
 C('squid','Pocket Kraken','octo',3,2,'Every 7 seconds an arm grabs the nearest enemy and throws them','off'),C('zeus','Stormbringer','storm',3,1,'22% of your hits call down lightning','off'),C('gamble','Double or Nothing','dice',3,1,'Every hit does either 2.4 times the damage, or half','off'),
 C('midas','Card Shark','card',3,1,'Every elimination deals twice','off'),C('storm','Storm Walker','cloud',3,1,'The storm cannot hurt you','def'),
 // v109: these ten are unlocked by playing Wild Cards (extras.js has the levels). lv is the level that opens the card
 Object.assign(C('run','Runner','foot',0,3,'+12% damage while you run','off'),{lv:2}),Object.assign(C('stone','Stone Stance','shield',0,3,'Take 18% less damage while you crouch','def'),{lv:3}),Object.assign(C('fresh','First Strike','bolt',1,2,'+35% damage to anybody at full health','off'),{lv:4}),Object.assign(C('sky','Sky Shooter','bird',1,2,'+30% damage while you are in the air','off'),{lv:5}),Object.assign(C('pay','Payback','anger',1,2,'+30% damage to whoever hit you last','off'),{lv:6}),
 Object.assign(C('leech','Shield Thief','orb',2,2,'15% of the damage you do becomes shield','def'),{lv:7}),Object.assign(C('quake','Heavy Landing','hammer',2,2,'Landing from a height shakes everybody nearby','off'),{lv:8}),Object.assign(C('echo','Echo Shot','target',2,2,'Every hit lands again a second later for 25%','off'),{lv:9}),Object.assign(C('king','Kingmaker','medal',3,1,'Every elimination gives +10 max health','def'),{lv:10}),Object.assign(C('rew','Rewind','hero',3,1,'Heals 60 when you drop under 30 health, once every 45 seconds','def'),{lv:11})];
const LVL=e=>e.bot?1+e.id*7%11:clamp(((e.cos&&e.cos.rgl)|0)||1,1,11);
export const BY=new Map(CARDS.map(c=>[c.id,c]));
// pairs: hold both and this comes on top
export const COMBO=[{a:'burn',b:'chain',id:'c_wild',n:'Wildfire',d:'Sparks also set people on fire'},{a:'burn',b:'frost',id:'c_steam',n:'Steam Burst',d:'Burning somebody who is frozen bursts for 18'},{a:'chain',b:'meteor',id:'c_storm',n:'Thunderstorm',d:'Meteors come every 5th hit'},{a:'vamp',b:'thorn',id:'c_blood',n:'Blood Pact',d:'Damage you send back heals you'},
 {a:'blade',b:'drone',id:'c_arma',n:'Armada',d:'Blades and drones do double damage'},{a:'hole',b:'boom',id:'c_nova',n:'Supernova',d:'Black holes blow up when they close'},{a:'glass',b:'last',id:'c_edge',n:'On the Edge',d:'Under 35 health you do 35% more damage'},{a:'adren',b:'ghost',id:'c_rush',n:'Rampage',d:'Both last twice as long'},
 {a:'venom',b:'burn',id:'c_plague',n:'Plague',d:'Whoever dies poisoned infects the others nearby'},{a:'mark',b:'exec',id:'c_reaper',n:'Reaper',d:'Marked enemies go down under 40 health'},{a:'squid',b:'frost',id:'c_deep',n:'Deep Freeze',d:'The arm also freezes whoever it grabs'},{a:'zeus',b:'chain',id:'c_tesla',n:'Tesla',d:'Lightning jumps to two more people'},{a:'bubble',b:'burst',id:'c_pop',n:'Pop!',d:'Your bubble blows up as well'}];
const n=(e,id)=>(e&&e.rg&&e.rg[id])||0;
export const rogueMethods={
 get rogue(){return this.gm==='rogue'},
 rgSetup(){this.rgClear();if(!this.rogue){for(const e of this.list){e.rg=null}this.rgS=null;return}this.rgS={hits:new Map(),late:[],holes:[],phase:-1,vis:new Map(),off:null,q:0,re:2,up:0};for(const e of this.list){e.rg={};e.rgO=null;e.rgQ=0;e.rgR=2;e.rgK=0;e.rgDry=0}},
 rgClear(){const S=this.rgS;if(S)for(const v of S.vis.values())this.dynamic.remove(v.g);const b=document.getElementById('cards');if(b)b.remove();const c=document.getElementById('build');if(c)c.remove();this.rgS=null},
 rgN(e,id){return n(e,id)},
 // the numbers your own hands need. Also asked by the anti-cheat, so that fast players with the right cards are left alone
 rgMul(e,k){if(!e||!e.rg)return 1;if(k==='speed')return(1+.06*n(e,'speed'))*(e.adrT>this.t?1+.25*Math.min(1,n(e,'adren')):1)*(e.hurtAt>this.t-2?1+.15*n(e,'dodge'):1);if(k==='reload')return Math.pow(.8,n(e,'reload'));if(k==='rate')return 1+.09*n(e,'rate');if(k==='jump')return 1+.09*n(e,'jump');if(k==='spread')return Math.pow(.75,n(e,'steady'));return 1},
 // ------------------------------------------------------------------ dealing
 rgDeal(e,k=1){if(!e.rg||!e.alive)return;e.rgQ=Math.min(6,(e.rgQ||0)+k);if(!e.rgO)this.rgNext(e)},
 rgNext(e){if(!(e.rgQ>0)){e.rgO=null;if(!e.bot)this.emit({k:'rg',a:'off',i:e.id,c:null,q:0,r:e.rgR},e.id);return}e.rgQ--;e.rgO=this.rgRoll(e);if(e.bot){e.rgBT=this.t+.8+R()*2}else this.emit({k:'rg',a:'off',i:e.id,c:e.rgO,q:e.rgQ,r:e.rgR},e.id)},
 rgRoll(e){const lv=LVL(e);const out=[],late=clamp(this.t/420,0,1),w=[58-26*late,30+4*late,10+14*late,2+8*late];e.rgDry=(e.rgDry||0)+1;let hot=e.rgDry>4;
  for(let i=0;i<3;i++){let r=0,x=R()*(w[0]+w[1]+w[2]+w[3]);while(r<3&&(x-=w[r])>0)r++;if(hot&&i===1&&r<2)r=2;let L=[];for(let q=r;q>=0&&!L.length;q--)L=CARDS.filter(c=>c.r===q&&!(c.lv>lv)&&n(e,c.id)<c.m&&!out.includes(c.id));if(!L.length)L=CARDS.filter(c=>!(c.lv>lv)&&n(e,c.id)<c.m&&!out.includes(c.id));if(!L.length)break;
   // half a card you already hold, or the other half of a pair, comes up a little more often
   const wt=L.map(c=>1+(n(e,c.id)?.6:0)+(COMBO.some(q=>q.a===c.id&&n(e,q.b)||q.b===c.id&&n(e,q.a))?1.6:0));let y=R()*wt.reduce((a,b)=>a+b,0),j=0;while(j<L.length-1&&(y-=wt[j])>0)j++;out.push(L[j].id);if(L[j].r>=2)hot=false}
  if(out.some(id=>BY.get(id).r>=2))e.rgDry=0;return out},
 rgPick(e,k){if(!e.rg||!e.rgO)return;if(k===9){if(e.rgR>0){e.rgR--;e.rgO=this.rgRoll(e);this.emit({k:'rg',a:'off',i:e.id,c:e.rgO,q:e.rgQ,r:e.rgR},e.id)}return}const id=e.rgO[k];if(!id)return;e.rgO=null;this.rgGive(e,id);this.rgNext(e)},
 rgGive(e,id){const c=BY.get(id);if(!c||n(e,id)>=c.m)return;e.rg[id]=n(e,id)+1;const hp=k=>{e.maxHp+=k;e.hp=Math.min(e.maxHp,e.hp+Math.max(0,k))};
  if(id==='clock'&&e.clkT===undefined)e.clkT=this.t;if(id==='hp')hp(20);else if(id==='giant')hp(80);else if(id==='glass'){e.maxHp=Math.max(30,Math.round(e.maxHp/2));e.hp=Math.min(e.hp,e.maxHp)}else if(id==='cell')e.sh=Math.min(100,e.sh+30);else if(id==='ammo')this.rgAmmo(e);
  let combo=null;for(const q of COMBO)if(!e.rg[q.id]&&n(e,q.a)&&n(e,q.b)){e.rg[q.id]=1;combo=q.id}
  this.emit({k:'rg',a:'got',i:e.id,id,n:e.rg[id],mh:e.maxHp,cb:combo})},
 rgAmmo(e){const am={light:60,med:60,shells:12,heavy:10,rockets:2};if(e.peer!==undefined&&!e.local)this.emit({k:'rg',a:'ammo',i:e.id,m:am},e.id);else for(const k in am)e.ammo[k]=(e.ammo[k]||0)+am[k];if(e.peer!==undefined&&!e.local)for(const k in am)this.acGrant(e,{k:'a',t:k,n:am[k]})},
 rgBotPick(e){const hp=e.maxHp,L=e.rgO.map((id,i)=>{const c=BY.get(id);let s=c.r*1.6+R()*2.2+(n(e,id)?.5:0);if(COMBO.some(q=>q.a===id&&n(e,q.b)||q.b===id&&n(e,q.a)))s+=2.5;if(id==='glass'&&hp<120)s-=2;if((c.k==='def')===(e.ai&&e.ai.p.aggr<.5))s+=.7;return[s,i]}).sort((a,b)=>b[0]-a[0]);this.rgPick(e,L[0][1])},
 // ------------------------------------------------------------------ host: what the cards do in a fight
 // what this hit is really worth
 rgHit(t,by,a,wid,head){
  if(!by||by===t||this._rgx)return a;const c=n;let m=1+.10*c(by,'dmg')+(c(by,'giant')?.2:0)+(c(by,'glass')?.6:0)+.04*c(by,'greed')*(by.rgK||0);const d=D(by.pos.x,by.pos.z,t.pos.x,t.pos.z);
  if(d<9)m+=.18*c(by,'close');if(d>40)m+=.18*c(by,'far');if(head)m+=.30*c(by,'head');if(by.rg.c_edge&&by.hp<35)m+=.35;a*=m;if(c(by,'run')&&Math.hypot(by.vel.x,by.vel.z)>7)a*=1+.12*c(by,'run');if(c(by,'fresh')&&t.hp>=t.maxHp-1)a*=1+.35*c(by,'fresh');if(c(by,'sky')&&this.rgUp(by))a*=1+.3*c(by,'sky');if(c(by,'pay')&&by.lastBy===t.id)a*=1+.3*c(by,'pay');if(c(by,'twin')&&R()<.2*c(by,'twin'))a*=2;if(c(by,'crowd'))a*=1+.05*c(by,'crowd')*Math.min(5,this.rgFoes(by,by.pos.x,by.pos.z,20).length);if(by.clkT!==undefined)a*=1+Math.min(.2,Math.floor((this.t-by.clkT)/20)*.02)*c(by,'clock');if(c(by,'mark')){if(t.mkBy===by.id&&t.mkT>this.t)a*=1+.12*c(by,'mark');else if(!(t.mkT>this.t))this.emit({k:'rg',a:'mark',i:t.id});t.mkBy=by.id;t.mkT=this.t+5}if(c(by,'gamble'))a*=R()<.5?2.4:.5;return a},
 rgUp(e){return e.pos.y-W.groundAt(e.pos.x,e.pos.z,e.pos.y+.3,.3,.5)>.55},
 rgIn(t,a,wid){if(n(t,'stone')&&t.crouch)a*=Math.pow(.82,n(t,'stone'));if(n(t,'storm')&&wid===-9)return 0;if(this._rgx)return a;if(n(t,'mirror')&&wid!==-9&&R()<.17*n(t,'mirror')){this.emit({k:'rg',a:'miss',i:t.id});return 0}if(n(t,'last')&&t.hp<35)a*=Math.pow(.7,n(t,'last'));return a},
 // small extra damage that never sets off more extras
 rgHurt(t,a,by,wid=-54){if(!t.alive||t.knocked&&false)return;const o=this._rgx;this._rgx=1;try{this.damage(t,a,by,wid,false)}finally{this._rgx=o}},
 rgFoes(e,x,z,r){return this.list.filter(o=>o!==e&&o.alive&&!o.drop&&!this.isAlly(e,o)&&D(o.pos.x,o.pos.z,x,z)<r)},
 rgProc(t,by,a,wid){ // after a hit landed
  if(this._rgx||!by||by===t)return;const S=this.rgS,B=by.rg,T=t.rg;if(!B||!T)return;
  if(B.leech&&by.alive)by.sh=Math.min(100,by.sh+a*.15*B.leech);if(B.echo)S.late.push({t:this.t+1,k:'echo',v:t,d:a*.25*B.echo,by});
  if(T.rew&&t.alive&&t.hp>0&&t.hp<30&&!(t.rwT>this.t)){t.rwT=this.t+45;t.hp=Math.min(t.maxHp,t.hp+60);this.emit({k:'rg',a:'rew',i:t.id})}
  if(B.vamp&&by.alive)by.hp=Math.min(by.maxHp,by.hp+a*.12*B.vamp);
  if(T.thorn&&wid!==-54){const x=a*.2*T.thorn;this.rgHurt(by,x,t);if(T.c_blood&&t.alive)t.hp=Math.min(t.maxHp,t.hp+x)}
  if(T.bubble&&t.alive&&t.hp>0&&t.hp<45&&!(t.bbT>this.t)){t.bbT=this.t+35;t.ts=(t.ts||0)+40*T.bubble;this.emit({k:'rg',a:'bub',i:t.id});if(T.c_pop)S.late.push({t:this.t+.3,k:'boom',x:t.pos.x,z:t.pos.z,by:t,r:6,d:40})}
  if(T.burst&&t.sh<=0&&t.shW>0&&!(t.brT>this.t)){t.brT=this.t+4;S.late.push({t:this.t+.12,k:'boom',x:t.pos.x,z:t.pos.z,by:t,r:6.5,d:34+16*T.burst})}t.shW=t.sh;
  if(B.shrap){let k=0;for(const o of this.rgFoes(by,t.pos.x,t.pos.z,4.5))if(o!==t&&k++<4)this.rgHurt(o,a*.25*B.shrap,by);if(k&&!(by.shT>this.t)){by.shT=this.t+.2;this.emit({k:'rg',a:'shr',x:t.pos.x,y:t.pos.y+1,z:t.pos.z})}}
  if(!t.alive||t.hp<=0)return;
  if(B.venom){t.vnT=this.t+5;t.vnBy=by.id;t.vnD=1.7*B.venom;t.vnP=B.c_plague?1:0}
  if(B.zeus&&!(by.zsT>this.t)&&R()<.22){by.zsT=this.t+.35;const L=[t];if(B.c_tesla)for(const o of this.rgFoes(by,t.pos.x,t.pos.z,14))if(o!==t&&L.length<3)L.push(o);for(const o of L){this.emit({k:'bolt',x:o.pos.x,z:o.pos.z});this.rgHurt(o,26,by)}if(!t.alive)return}
  if(B.exec&&(t.hp<20||B.c_reaper&&t.mkT>this.t&&t.hp<40)&&!t.knocked){this.emit({k:'rg',a:'exec',x:t.pos.x,y:t.pos.y,z:t.pos.z});this.rgHurt(t,t.hp+t.sh+t.ts+5,by,wid);return}
  if(B.burn){if(B.c_steam&&t.slowT>0&&!((t.stmT||0)>this.t)){t.stmT=this.t+1.5;this.emit({k:'rg',a:'steam',x:t.pos.x,y:t.pos.y+1,z:t.pos.z});this.rgHurt(t,18,by)}this.rgFire(t,by,B.burn)}
  if(B.frost)this.emit({k:'st',i:t.id,s:'slow',t:1.1,f:.18+.14*B.frost},t.id);if(B.frost&&t.bot)t.slowT=1.1;
  if(B.chain&&!((by.chT||0)>this.t)){by.chT=this.t+.12;const o=this.rgFoes(by,t.pos.x,t.pos.z,9+B.chain*2).filter(o=>o!==t).sort((p,q)=>p.pos.distanceTo(t.pos)-q.pos.distanceTo(t.pos))[0];if(o){this.emit({k:'rg',a:'zap',p:[t.pos.x,t.pos.y+1,t.pos.z],q:[o.pos.x,o.pos.y+1,o.pos.z]});this.rgHurt(o,a*.35*Math.sqrt(B.chain),by);if(B.c_wild)this.rgFire(o,by,1)}}
  if(B.meteor){const h=(S.hits.get(by.id)||0)+1,need=(B.c_storm?5:8)-(B.meteor-1)*2;if(h>=need){S.hits.set(by.id,0);S.late.push({t:this.t+.75,k:'met',x:t.pos.x+t.vel.x*.4,z:t.pos.z+t.vel.z*.4,by});this.emit({k:'rg',a:'met',x:t.pos.x+t.vel.x*.4,z:t.pos.z+t.vel.z*.4})}else S.hits.set(by.id,h)}},
 rgFire(t,by,k){t.rgB=3;t.rgBy=by.id;t.rgBd=2.4*k},
 rgBlast(x,z,r,dmg,by,c){const y=W.groundAt(x,z,(by?by.pos.y:0)+30,.3,40);this.emit({k:'ex',x,y:y+.5,z,r,c});for(const o of this.rgFoes(by,x,z,r))this.rgHurt(o,dmg*(1-.5*D(o.pos.x,o.pos.z,x,z)/r),by)},
 rgKill(t,by){const S=this.rgS;if(!S||!by||by===t||!by.rg)return;const B=by.rg,P=t.pos;by.rgK=(by.rgK||0)+1;
  if(B.king&&(by.kgN||0)<10){by.kgN=(by.kgN||0)+1;by.maxHp+=10;by.hp+=10;this.emit({k:'rg',a:'mh',i:by.id,mh:by.maxHp})}
  if(B.cell)by.sh=Math.min(100,by.sh+12*B.cell);if(B.regen)by.hp=Math.min(by.maxHp,by.hp+50*B.regen);if(B.ammo)this.rgAmmo(by);const long=B.c_rush?2:1;
  if(B.adren||B.ghost){if(B.adren)by.adrT=this.t+6*B.adren*long;if(B.ghost)by.safeT=this.t+1.5*B.ghost*long;this.emit({k:'rg',a:'rush',i:by.id,s:B.adren?6*B.adren*long:0,g:B.ghost?1.5*B.ghost*long:0})}
  if(B.boom)S.late.push({t:this.t+.25,k:'boom',x:P.x,z:P.z,by,r:5.5+B.boom,d:42*B.boom});
  if(B.hole){S.holes.push({x:P.x,y:P.y+1.2,z:P.z,t:0,by});this.emit({k:'rg',a:'hole',x:P.x,y:P.y+1.2,z:P.z})}
  if(B.magnet){const L=WEAPONS.map((w,i)=>[w,i]).filter(([w,i])=>i>0&&!w.melee&&!w.dyn&&!w.fungal&&w.t!=='fun'),q=L[R()*L.length|0];this.spawnLoot({k:'w',w:q[1],r:3,mag:q[0].mag},P.x+.8,P.z+.8,P.y+.1)}
  if(B.nova){this.emit({k:'rg',a:'nova',x:P.x,y:P.y,z:P.z});for(const o of this.rgFoes(by,P.x,P.z,11))this.emit({k:'st',i:o.id,s:'slow',t:2.6,f:.85},o.id)}
  if(B.copy&&t.rg){const L=Object.keys(t.rg).filter(id=>BY.has(id)&&n(by,id)<BY.get(id).m);if(L.length){const id=L[R()*L.length|0];this.rgGive(by,id);this.emit({k:'rg',a:'copy',i:by.id,id},by.id)}}
  if(t.vnT>this.t&&t.vnP)for(const o of this.rgFoes(by,P.x,P.z,9)){o.vnT=this.t+5;o.vnBy=by.id;o.vnD=t.vnD;o.vnP=1}
  this.rgDeal(by,B.midas?2:1)},
 // true when the card used itself up and nobody dies
 rgSave(t){if(!t.rg||!t.rg.second||t.rgUsed)return false;t.rgUsed=1;t.hp=Math.min(t.maxHp,75);t.knocked=false;t.safeT=this.t+2;this.emit({k:'rg',a:'up',i:t.id});for(const o of this.rgFoes(t,t.pos.x,t.pos.z,8)){const l=D(o.pos.x,o.pos.z,t.pos.x,t.pos.z)||1;this.emit({k:'st',i:o.id,s:'kb',vx:(o.pos.x-t.pos.x)/l*13,vy:6,vz:(o.pos.z-t.pos.z)/l*13},o.id)}return true},
 rgHost(dt){const S=this.rgS;if(!S||this.role==='client'||this.over)return;const t=this.t;
  if(!S.first&&t>1.5){S.first=1;for(const e of this.list)this.rgDeal(e)}
  if(this.storm.phase!==S.phase){S.phase=this.storm.phase;if(S.phase>0)for(const e of this.list)if(e.alive){e.rgR=Math.min(4,(e.rgR||0)+1);this.rgDeal(e);if(n(e,'gift')){e.sh=Math.min(100,e.sh+35*n(e,'gift'));this.rgAmmo(e);this.emit({k:'rg',a:'bub',i:e.id})}}}
  for(const e of this.list)if(e.bot&&e.alive&&e.rgO&&t>e.rgBT)this.rgBotPick(e);
  for(let i=S.late.length-1;i>=0;i--){const q=S.late[i];if(t<q.t)continue;S.late.splice(i,1);if(q.k==='arm'){const o=q.v;if(o.alive&&D(o.pos.x,o.pos.z,q.x,q.z)<3){this.rgHurt(o,32,q.by);this.emit({k:'st',i:o.id,s:'kb',vx:(R()-.5)*9,vy:13,vz:(R()-.5)*9},o.id);if(q.f)this.emit({k:'st',i:o.id,s:'slow',t:2.5,f:.7},o.id)}}else if(q.k==='echo'){if(q.v.alive){this.rgHurt(q.v,q.d,q.by);this.emit({k:'rg',a:'steam',x:q.v.pos.x,y:q.v.pos.y+1,z:q.v.pos.z})}}else if(q.k==='met')this.rgBlast(q.x,q.z,4.6,38,q.by,'#ff7a2e');else this.rgBlast(q.x,q.z,q.r,q.d,q.by,'#ff5aa8')}
  for(let i=S.holes.length-1;i>=0;i--){const h=S.holes[i];h.t+=dt;if((h.n=(h.n||0)-dt)<0){h.n=.2;for(const o of this.rgFoes(h.by,h.x,h.z,13)){const l=D(o.pos.x,o.pos.z,h.x,h.z)||1;this.emit({k:'st',i:o.id,s:'kb',vx:(h.x-o.pos.x)/l*4.6,vy:.6,vz:(h.z-o.pos.z)/l*4.6},o.id);if(l<2.6)this.rgHurt(o,4,h.by)}}if(h.t>2.6){S.holes.splice(i,1);if(h.by.rg.c_nova)this.rgBlast(h.x,h.z,8,55,h.by,'#a45cff')}}
  for(const e of this.list)if(e.rg&&e.rg.quake&&e.alive&&!e.drop){if(this.rgUp(e))e.qkY=Math.max(e.qkY===undefined?e.pos.y:e.qkY,e.pos.y);else if(e.qkY!==undefined){const f=e.qkY-e.pos.y;e.qkY=undefined;if(f>1.9&&!e.swim)this.rgBlast(e.pos.x,e.pos.z,5.5,26*e.rg.quake+Math.min(24,f*3),e,'#e8c07a')}}
  // things that tick
  if((S.tk=(S.tk||0)-dt)>0)return;S.tk=.25;
  for(const e of this.list){if(!e.alive||e.drop||!e.rg)continue;const B=e.rg,P=e.pos;
   if(e.rgB>0){e.rgB-=.25;this.rgHurt(e,e.rgBd*.5,this.ents.get(e.rgBy));if(!e.alive)continue}
   if(e.vnT>t){if(((e.vnK=(e.vnK||0)+1)&1)===0){this.rgHurt(e,e.vnD,this.ents.get(e.vnBy));this.emit({k:'rg',a:'ven',i:e.id});if(!e.alive)continue}}
   e.shW=e.sh;if(e.knocked)continue;
   if(B.skyeye&&(e.eyT=(e.eyT===undefined?2:e.eyT)-.25)<=0){const o=this.rgFoes(e,P.x,P.z,34).filter(o=>!o.knocked&&!(o.cloakT>0)).sort((a,b)=>a.pos.distanceTo(P)-b.pos.distanceTo(P))[0];if(o){e.eyT=6/Math.sqrt(B.skyeye);this.emit({k:'rg',a:'eye',x:o.pos.x,y:o.pos.y,z:o.pos.z});this.rgHurt(o,24+8*B.skyeye,e)}else e.eyT=.5}
   if(B.squid&&(e.sqT=(e.sqT===undefined?2:e.sqT)-.25)<=0){const o=this.rgFoes(e,P.x,P.z,26).filter(o=>!o.knocked&&!o.duel&&!(o.cloakT>0)&&!(o.car>=0)).sort((a,b)=>a.pos.distanceTo(P)-b.pos.distanceTo(P))[0];if(o){e.sqT=7/Math.sqrt(B.squid);this.emit({k:'rg',a:'arm',x:o.pos.x,y:o.pos.y,z:o.pos.z});S.late.push({t:t+.45,k:'arm',v:o,by:e,x:o.pos.x,z:o.pos.z,f:B.c_deep})}else e.sqT=.5}
   if(B.snack&&t-e.lastHit>4)e.hp=Math.min(e.maxHp,e.hp+.375*B.snack);
   if(B.blade&&(e.blT=(e.blT||0)-.25)<=0){let hit=0;for(const o of this.rgFoes(e,P.x,P.z,2.9))if(Math.abs(o.pos.y-P.y)<2.2){this.rgHurt(o,(5+4*B.blade)*(B.c_arma?2:1),e);hit=1}if(hit)e.blT=.5}
   if(B.drone&&(e.drnT=(e.drnT||0)-.25)<=0){const o=this.rgFoes(e,P.x,P.z,28).filter(o=>!o.knocked&&!(o.cloakT>0)&&W.losClear(P.x,P.y+2.4,P.z,o.pos.x,o.pos.y+1.1,o.pos.z)).sort((a,b)=>a.pos.distanceTo(P)-b.pos.distanceTo(P))[0];if(o){e.drnT=1.25/Math.sqrt(B.drone);this.emit({k:'rg',a:'drn',i:e.id,q:[o.pos.x,o.pos.y+1.1,o.pos.z]});this.rgHurt(o,(4+2.5*B.drone)*(B.c_arma?2:1),e)}else e.drnT=.25}}},
 // ------------------------------------------------------------------ everybody
 rgEvent(ev){const S=this.rgS,me=this.me,fx=this.fx,au=this.audio;if(!S)return;const e=this.ents.get(ev.i);
  if(ev.a==='off'){S.off=ev.c;S.q=ev.q;S.re=ev.r;S.at=this.t;this.rgTray();if(ev.c)au.play('swell',null,.5)}
  else if(ev.a==='got'){if(!e)return;const c=BY.get(ev.id);e.rg[ev.id]=ev.n;e.maxHp=ev.mh;if(ev.cb)e.rg[ev.cb]=1;if(e===me){au.play(c.r>1?'quest':'pick');if(ev.cb){const q=COMBO.find(q=>q.id===ev.cb);this.hud.announce(q.n+': '+q.d,'#ffd23d');au.play('win',null,.6)}this.rgBuild()}else if(c.r===3)this.hud.toast(e.name+' picked '+c.n,RAR[3].c)}
  else if(ev.a==='ammo'){for(const k in ev.m)me.ammo[k]=(me.ammo[k]||0)+ev.m[k]}
  else if(ev.a==='rush'){if(!e)return;if(ev.s)e.adrT=this.t+ev.s;if(ev.g)e.ghT5=this.t+ev.g;fx.ring(e.pos,2.6,ev.g?'#ffffff':'#ff8a3c',.4)}
  else if(ev.a==='miss'){if(e){fx.ring(V(e.pos.x,e.pos.y+1,e.pos.z),1.2,'#7dff8a',.25);if(e===me)this.hud.toast('Lucky!','#7dff8a')}}
  else if(ev.a==='zap'){const a=V(...ev.p),b=V(...ev.q);let p=a;for(let i=1;i<=5;i++){const q=a.clone().lerp(b,i/5);if(i<5)q.add(V((R()-.5)*.9,(R()-.5)*.9,(R()-.5)*.9));fx.tracer(p,q,'#8fd8ff',.07,.18);p=q}au.play('zapp',b,.7)}
  else if(ev.a==='drn'){if(e){fx.tracer(V(e.pos.x+.7,e.pos.y+2.5,e.pos.z),V(...ev.q),'#ffe14a',.05,.12);au.play('laser',e.pos,.35)}}
  else if(ev.a==='steam'){fx.burst(ev.x,ev.y,ev.z,26,6,'#e8f6ff',.7,-1);au.play('frost',{x:ev.x,y:ev.y,z:ev.z})}
  else if(ev.a==='exec'){fx.burst(ev.x,ev.y+1,ev.z,24,7,'#ffb22e',.6,6);au.play('dlClash',{x:ev.x,y:ev.y,z:ev.z},.6)}
  else if(ev.a==='met'){const y=W.H(ev.x,ev.z);S.fall=(S.fall||[]);const m=new THREE.Mesh(new THREE.IcosahedronGeometry(1.1,1),new THREE.MeshBasicMaterial({color:'#ff8a3c'}));this.dynamic.add(m);S.fall.push({m,x:ev.x,y,z:ev.z,t:0});fx.ring(V(ev.x,y+.15,ev.z),4.6,'#ff7a2e',.75)}
  else if(ev.a==='hole'){const g=new THREE.Group(),b=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:'#05020c'}));g.add(b);for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(1.5+i*.55,.05+.03*(2-i),6,40),new THREE.MeshBasicMaterial({color:['#ffffff','#c25cff','#5a3cff'][i],transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));r.rotation.x=1.2+i*.2;g.add(r)}g.position.set(ev.x,ev.y,ev.z);this.dynamic.add(g);(S.hv=S.hv||[]).push({g,t:0});au.play('warp5',{x:ev.x,y:ev.y,z:ev.z},1.2)}
  else if(ev.a==='mark'){if(e)fx.ring(V(e.pos.x,e.pos.y+2.2,e.pos.z),.9,'#ff4a5a',.6)}
  else if(ev.a==='bub'){if(e){fx.ring(V(e.pos.x,e.pos.y+1,e.pos.z),2.2,'#7fe4ff',.5);for(let i=0;i<18;i++)fx.emit(e.pos.x+(R()-.5)*1.8,e.pos.y+R()*2,e.pos.z+(R()-.5)*1.8,0,1.5+R()*2,0,'#bff2ff',.9,-1,.18,0,.2,.9);au.play('buff',e.pos,.8)}}
  else if(ev.a==='shr')fx.burst(ev.x,ev.y,ev.z,16,11,'#ffe0a0',.35,6);
  else if(ev.a==='ven'){if(e)for(let i=0;i<5;i++)fx.emit(e.pos.x+(R()-.5)*.8,e.pos.y+.5+R()*1.2,e.pos.z+(R()-.5)*.8,0,1.2,0,'#8aff4a',.7,0,.24,0,0,.9)}
  else if(ev.a==='nova'){const p=V(ev.x,ev.y+.3,ev.z);for(let i=0;i<3;i++)fx.ring(p,4+i*3.6,i%2?'#ffffff':'#8fe4ff',.35+i*.15);fx.burst(ev.x,ev.y+1,ev.z,60,15,'#bff2ff',.8,3);au.play('freeze',p,1.2)}
  else if(ev.a==='copy'){const c=BY.get(ev.id);this.hud.toast('Copied: '+c.n,RAR[c.r].c)}
  else if(ev.a==='eye'){const p=V(ev.x,ev.y,ev.z);for(let i=0;i<4;i++)fx.tracer(V(ev.x+(R()-.5)*.6,ev.y+55,ev.z+(R()-.5)*.6),V(ev.x+(R()-.5)*.6,ev.y,ev.z+(R()-.5)*.6),i%2?'#ffffff':'#ffb03a',.3,.32);fx.burst(ev.x,ev.y+.5,ev.z,26,9,'#ffb03a',.5,8);fx.ring(p,2.4,'#ffb03a',.4);au.play('laser',p,1.2)}
  else if(ev.a==='arm'){const a=new Arm(.5,1,false);a.b={x:ev.x,y:ev.y,z:ev.z};POSE.hide(a,a.b,0);a.snap();this.dynamic.add(a.m);(S.arms=S.arms||[]).push({a,t:0});fx.dust(ev.x,ev.y+.1,ev.z,8,4);au.play('squish',a.b,1)}
  else if(ev.a==='mh'){if(e){e.maxHp=ev.mh;if(e===me)me.hp=Math.min(me.maxHp,me.hp+10)}}
  else if(ev.a==='rew'){if(e){fx.ring(e.pos,3.4,'#7dff8a',.5);fx.burst(e.pos.x,e.pos.y+1,e.pos.z,30,5,'#b8ffc0',.8,-1);au.play('swell',e.pos,.8)}}
  else if(ev.a==='up'){if(e){fx.ring(e.pos,6,'#ffb22e',.7);fx.burst(e.pos.x,e.pos.y+1,e.pos.z,50,9,'#ffd98a',1,2);au.play('drop',e.pos,1.2);this.hud.toast((e===me?'You':e.name)+' got a Second Life','#ffb22e')}}},
 rgTick(dt){const S=this.rgS;if(!S)return;const I=this.input,t=this.t,me=this.me;
  if(S.off&&me.alive){const z=I.down('cardmod');for(let i=0;i<3;i++)if(I.pressed('card'+(i+1))||z&&I.pressed('s'+(i+1)))this.rgAsk(i);if(I.pressed('cardR')||z&&I.pressed('s4'))this.rgAsk(9)}
  const tr=document.getElementById('cards');if(tr)tr.classList.toggle('off',!S.off||!me.alive||this.over);
  // blades, drones and size, for everybody you can see
  const cp=this.camera.position;for(const e of this.list){const B=e.rg;if(!B)continue;const on=e.alive&&!e.drop&&!e.knocked&&(B.blade||B.drone)&&D(e.pos.x,e.pos.z,cp.x,cp.z)<70;let v=S.vis.get(e.id);const key=(B.blade||0)*10+(B.drone||0);
   if(on&&(!v||v.key!==key)){if(v)this.dynamic.remove(v.g);v={g:new THREE.Group(),key,b:[],d:[]};for(let i=0;i<(B.blade||0)*2;i++){const m=blade();v.g.add(m);v.b.push(m)}for(let i=0;i<(B.drone||0);i++){const m=pal();v.g.add(m);v.d.push(m)}this.dynamic.add(v.g);S.vis.set(e.id,v)}
   if(v){v.g.visible=!!on;if(on){v.g.position.copy(e.rpos);v.b.forEach((m,i)=>{const a=t*4.2+i/v.b.length*6.283;m.position.set(Math.cos(a)*2.3,1,Math.sin(a)*2.3);m.rotation.y=-a-1.571;m.rotation.z=Math.sin(t*9+i)*.12});v.d.forEach((m,i)=>{const a=t*.8+i*2.1;m.position.set(Math.cos(a)*.9,2.7+Math.sin(t*2.3+i)*.14,Math.sin(a)*.9);m.rotation.y=-e.yaw*0+t;m.userData.p.rotation.y=t*30})}}
   if(e.spr){const s=B.giant?1.38:1;if((e.rgSz||1)!==s)e.rgSz=s;e.spr.group.scale.setScalar(s)}
   if(e.rgB>0&&this.role!=='client'||e.adrT>t){if(R()<dt*9)fx5(this.fx,e,e.rgB>0?'#ff8a2e':'#ffd23d')}}
  if(S.fall)S.fall=S.fall.filter(q=>{q.t+=dt;const k=q.t/.75;q.m.position.set(q.x-(1-k)*14,q.y+(1-k)*34,q.z);q.m.rotation.x+=dt*8;this.fx.puff(q.m.position.x,q.m.position.y,q.m.position.z,0,1,0,'#ff9a4a',.4,1,.8,.6,0,.7);if(k>=1){this.dynamic.remove(q.m);return false}return true});
  if(S.arms)S.arms=S.arms.filter(q=>{q.t+=dt;const k=q.t<.4?0:Math.min(1,(q.t-.4)*7)*Math.min(1,Math.max(0,(2-q.t)*2.4));if(q.t>.42&&!q.d){q.d=1;this.fx.dust(q.a.b.x,q.a.b.y+.2,q.a.b.z,10,6);this.audio.play('slam',q.a.b,.7)}POSE.grab(q.a,q.a.b,q.t*4,k,4.6);q.a.step(dt,k<1?24:12);if(q.t>2.2){this.dynamic.remove(q.a.m);q.a.m.material.dispose();return false}return true});
  if(S.hv)S.hv=S.hv.filter(q=>{q.t+=dt;const k=Math.min(1,q.t*4)*(q.t>2.3?Math.max(0,(2.6-q.t)/.3):1);q.g.scale.setScalar(Math.max(.01,k));q.g.children.forEach((c,i)=>{if(i)c.rotation.z+=dt*(3+i)});for(let i=0;i<2;i++){const a=R()*6.28,l=6+R()*6;this.fx.emit(q.g.position.x+Math.cos(a)*l,q.g.position.y+R()*2-1,q.g.position.z+Math.sin(a)*l,-Math.cos(a)*l*1.6,0,-Math.sin(a)*l*1.6,'#c79aff',.6,0,.2)}if(q.t>2.6){this.dynamic.remove(q.g);return false}return true})},
 rgAsk(k){const S=this.rgS;if(!S||!S.off||k===9&&!(S.re>0))return;if(k<3&&!S.off[k])return;if(this.role==='client')this.net.toHost({t:'card',k});else this.rgPick(this.me,k);if(k<3){const b=document.querySelectorAll('#cards .cd')[k];if(b)b.classList.add('go')}},
 // the three cards. They sit under your aim and never stop the game
 rgTray(){const S=this.rgS;let b=document.getElementById('cards');if(!b){b=document.createElement('div');b.id='cards';document.body.appendChild(b);b.addEventListener('pointerdown',e=>{const q=e.target.closest('[data-k]');if(!q)return;e.preventDefault();e.stopPropagation();this.rgAsk(+q.dataset.k)})}
  if(!S.off){b.classList.add('off');return}const me=this.me,mob=document.body.classList.contains('mobile');b.classList.remove('off');
  b.innerHTML=S.off.map((id,i)=>{const c=BY.get(id),have=n(me,id),q=COMBO.find(q=>(q.a===id&&n(me,q.b)||q.b===id&&n(me,q.a))&&!me.rg[q.id]);return`<button class="cd r${c.r}" data-k="${i}" style="--c:${RAR[c.r].c};--i:${i}"><span class="ct">${RAR[c.r].n}</span>${glyph(c.g)}<b>${c.n}</b><small>${c.d}</small>${q?`<em>Makes ${q.n}</em>`:have?`<i>You have ${have}</i>`:'<i>New</i>'}${mob?'':`<kbd>${i+7}</kbd>`}</button>`}).join('')+`<button class="cr" data-k="9"${S.re>0?'':' disabled'}>${glyph('dice')}<b>${S.re}</b>${mob?'':'<kbd>0</kbd>'}</button>${S.q?`<span class="cq">+${S.q}</span>`:''}`},
 rgBuild(){let b=document.getElementById('build');if(!b){b=document.createElement('div');b.id='build';document.body.appendChild(b)}const me=this.me;b.innerHTML=Object.keys(me.rg).map(id=>{const c=BY.get(id);if(c)return`<span style="--c:${RAR[c.r].c}" title="${c.n}">${glyph(c.g)}${me.rg[id]>1?`<b>${me.rg[id]}</b>`:''}</span>`;const q=COMBO.find(q=>q.id===id);return q?`<em>${q.n}</em>`:''}).join('')},
};
const fx5=(fx,e,c)=>fx.emit(e.pos.x+(R()-.5)*.7,e.pos.y+.3+R()*1.2,e.pos.z+(R()-.5)*.7,0,1.6,0,c,.5,0,.24);
let BG=null,PG=null;
function blade(){if(!BG){const s=new THREE.Shape();s.moveTo(0,-.62);s.quadraticCurveTo(.34,-.1,.05,.66);s.quadraticCurveTo(.10,-.05,0,-.62);BG=[new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1}),new THREE.MeshLambertMaterial({color:'#dfe9ff',emissive:'#4a7cff',emissiveIntensity:.55})]}const g=new THREE.Group(),m=new THREE.Mesh(BG[0],BG[1]);m.rotation.x=Math.PI/2;g.add(m);return g}
function pal(){if(!PG)PG={a:new THREE.SphereGeometry(.17,14,10),b:new THREE.BoxGeometry(.62,.02,.05),e:new THREE.SphereGeometry(.055,8,8),m:new THREE.MeshLambertMaterial({color:'#ffd23d'}),d:new THREE.MeshLambertMaterial({color:'#2a3350'}),l:new THREE.MeshBasicMaterial({color:'#6ff2ff'})};const g=new THREE.Group(),b=new THREE.Mesh(PG.a,PG.m),p=new THREE.Mesh(PG.b,PG.d),e=new THREE.Mesh(PG.e,PG.l);b.scale.y=.8;p.position.y=.2;e.position.set(0,.02,.15);g.add(b,p,e);g.userData.p=p;return g}
