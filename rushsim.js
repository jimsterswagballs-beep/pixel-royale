// v133 "Boss Rush": the player's old 2D game as a mode of its own. One to four people, eight bosses and a secret one, an arena each.
//  rushsim.js   the rules: states, people, weapons, shots, hits, what guests send (this file)
//  rushboss.js  bosses one to four, the Encore, bots   rushboss2.js  what makes each boss special, and bosses five to seven and the secret one   rushparty.js  Darrel and his games
//  rushmap.js   the arenas   rushvis.js  everything that moves   rushfx.js  the newer effects   rushcut.js  the cutscenes   rushhud.js  the screen   rushtext.js  the dialog
// The host decides everything. Shots and warnings are sent once and then move by themselves on every machine; only the host counts hits.
import * as THREE from 'three';
import {clamp,lerp,mulberry32} from './data.js';
import {IMG,charTex} from './shared.js';
import * as W from './world.js';
import {TXT} from './rushtext.js';
import {buildArena} from './rushmap.js';
import * as A from './rushart.js';
export const OY=500;
const R=Math.random,TAU=Math.PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),r1=v=>Math.round(v*100)/100;
// numbers of the old game: 22 dots there are one metre here
export const KITS={
 cg:{n:'Coolguy15',hp:100,sp:230,c:'#8fd8ff',w:'Gun. Hold to shoot',ab:[['Brick Toss','A huge brick that goes through everything'],['Overclock','Shoot twice as fast for 4 seconds'],['Roll','A dash where nothing can hit you']],cd:[6,12,5],ic:['brick','gun','bul']},
 za:{n:'Zach',hp:130,sp:250,c:'#ffe14a',w:'Knife. Slash, slash, stab. Cuts shots out of the air',ab:[['Burger Break','Throw a burger, get 15% health back'],['Knife Whirl','Spin and slash everything around you'],['Lunge','Dash through the boss with your knife']],cd:[9,8,5],ic:['burger','knife','knife']},
 ja:{n:'Jay',hp:80,sp:245,c:'#ffb347',w:'Pan up close, snacks from far away',ab:[['Food Barrage','11 snacks. They hurt the boss and heal your friends'],['Pan Boomerang','The pan hits the boss four times'],['Box Hide','Nothing can hit you for 3 seconds']],cd:[20,10,7],ic:['jf2','pan','box']},
 te:{n:'Terry',hp:110,sp:240,c:'#7dff9a',w:'Money gun. Very, very fast',ab:[['Lucky Coin','Five coins that bounce twice'],['Briefcase Bomb','Bounces around, then bursts into cash'],['Cash Shield','Blocks shots and fires them back']],cd:[9,12,10],ic:['coin','tcase','money']},
 ad:{n:'Adrian',hp:120,sp:235,c:'#7fd3ff',w:'Stick. Hit with the tip for a CRACK. Hits build momentum, and at 100% you go into Overdrive',ab:[['Grapple','Hook the boss and zip in for a slam. Miss and you zip away'],['Chain Tether','5 seconds: the boss takes more damage and your stick heals you'],['Rev Up','Dash, clear the shots around you, +45% momentum']],cd:[6,11,10],ic:['boom','boom','ad2']}};
export const KK=Object.keys(KITS);
export const UPS=[['Sharp Edge','+20% damage',m=>{m.dmg*=1.2}],['Quick Hands','+20% attack speed',m=>{m.rate*=1.2}],['Light Feet','+15% move speed',m=>{m.spd*=1.15}],['Thick Skin','+30 health',m=>{m.hp+=30}],['Second Wind','Get 1.5 health back every second',m=>{m.regen+=1.5}],['Lucky Strike','+15% chance for double damage',m=>{m.crit+=.15}],['Piercing Rounds','Shots do 25% more and go through enemy shots',m=>{m.pierce++}],['Vampire','4% of your damage comes back as health',m=>{m.ls+=.04}],['Double Tap','One more shot, or 60% more knife damage',m=>{m.multi++}],['Big Bite','Bigger shots and slashes',m=>{m.size*=1.3}],['Cooldown Crunch','Abilities come back 25% faster',m=>{m.cdr*=.75}],['Iron Will','+20 health, a little slower',m=>{m.hp+=20;m.spd*=.9}],['Glass Cannon','+50% damage, 30 health less',m=>{m.dmg*=1.5;m.hp-=30}],['Brick Halo','Three bricks circle you, block shots and hurt the boss',m=>{m.orbit=3}],['Explosive Rounds','Your shots explode',m=>{m.expl=1}],['Bubble Shield','Blocks one hit every 10 seconds',m=>{m.shield=1}],['Static Shock','Lightning hits the boss every 3 seconds',m=>{m.shock=1}],['Berserker','Up to 60% more damage when you are low',m=>{m.bers+=.6}],['Adrenaline','Fast and strong for 5 seconds after a hit',m=>{m.rush=.4}],['Meteor Call','A meteor hits the boss every 10 seconds',m=>{m.meteor=1}],['Second Chance','Get up once per boss with 25% health',m=>{m.revive=1}],['Ghost Step','Your third ability comes back twice as fast',m=>{m.cdr3*=.5}],['Golden Hour','+25% damage and speed, 20 health less',m=>{m.dmg*=1.25;m.rate*=1.25;m.spd*=1.2;m.hp-=20}],['Snack Time','6 health back whenever you use an ability',m=>{m.snack=6}],['Time Warp','Boss shots are 25% slower',m=>{m.slow=.75}],['Executioner','+50% damage to bosses below 30% health',m=>{m.exec+=.5}],['Featherweight','Half a second longer safe after a hit',m=>{m.iframe+=.5}],['Padded Armor','Take 15% less damage from everything',m=>{m.armor+=.15}],['Overdrive','Using an ability gives 30% attack speed for 4 seconds',m=>{m.od=1}],['Critical Care','Double damage hits heal you for 2',m=>{m.cheal+=2}],['Payback','Getting hit strikes the boss for 60 damage',m=>{m.payback=1}],['Hungry Blade','CURSED: +60% damage, but you take 25% more damage',m=>{m.dmg*=1.6;m.taken*=1.25}],['Overclock Curse','CURSED: +50% attack speed, but 20 health less',m=>{m.rate*=1.5;m.hp-=20}],['Reckless Feet','CURSED: +30% move speed, but 20% less damage',m=>{m.spd*=1.3;m.dmg*=.8}],['Razor Wind','+10% chance for double damage, +10% attack speed',m=>{m.crit+=.1;m.rate*=1.1}],['Second Skin','+25 health and half a health back every second',m=>{m.hp+=25;m.regen+=.5}],['Track Star','+10% move speed and +10% attack speed',m=>{m.spd*=1.1;m.rate*=1.1}],['Heavy Hitter','+40% damage, but 15% less attack speed',m=>{m.dmg*=1.4;m.rate*=.85}],['Fortify','Take 20% less damage and get 10 more health',m=>{m.armor+=.2;m.hp+=10}],['Triple Trouble','CURSED: two more shots, but 50% less damage',m=>{m.multi+=2;m.dmg*=.5}],['Blood Pact','CURSED: 6% of your damage comes back as health, but 35 health less',m=>{m.ls+=.06;m.hp-=35}],['Sweet Tooth','Abilities heal 4 more, double damage hits heal 1',m=>{m.snack+=4;m.cheal+=1}]];
// what kind of upgrade each one is: the colour of its card
export const UPC={OFFENSE:[0,1,5,6,8,9,12,17,22,25,28,29,34,37],DEFENSE:[3,4,7,11,15,26,27,35,38],CRAZY:[13,14,16,19,20,24,30,31,32,33,39,40]};
const MODS=()=>({dmg:1,rate:1,spd:1,hp:0,regen:0,crit:.05,pierce:0,ls:0,multi:0,size:1,cdr:1,cdr3:1,orbit:0,expl:0,shield:0,shock:0,bers:0,rush:0,meteor:0,revive:0,snack:0,slow:1,exec:0,iframe:0,armor:0,od:0,cheal:0,payback:0,taken:1});
// what each picture is as a shot: size, how close it has to come, how high it flies
export const SH={happy:[1.5,.52,1.1],loli:[1.8,.5,1.1],pin:[2,.6,1.2],balloon:[1.6,.7,1.5],popper:[2.4,1,1.2],doom0:[4,1,2],ezach:[3.4,.9,1.6],bat:[3,.7,1.2],spear:[3.4,.5,1.2],ruler:[2.6,.6,1.1],twig:[2.1,.55,1.1],bug:[1.6,.5,1.0],ghost:[2.0,.6,1.2],minion:[1.9,.62,1.05],sauce:[1.7,.55,1.1],dump:[1.5,.52,1.1],chop:[2.5,.42,.95],ebul:[1.0,.42,1.15],cactus:[2.4,.75,1.0],pipe:[2.4,.75,1.1],bubble:[1.7,.62,1.1],jelly:[2.2,.75,1.4],spat:[2.4,.66,1.1],egun:[1.6,.5,1.1],bul:[.95,.3,1.1],brick:[2.7,1.2,1.2],burger:[1.6,.75,1.1],coin:[1.0,.5,1.1],money:[.95,.36,1.1],pan:[2.0,1,1.2],boom:[1.7,.95,1.1],tcase:[1.8,1.1,1.1],jf0:[1.1,.55,1.1],jf1:[1.0,.55,1.1],jf2:[1.1,.55,1.1],jf3:[1.1,.55,1.1],eknife:[2.0,.42,1.1]};
for(const k of KK)for(let i=0;i<4;i++){const f=A.ART[k+i],b=A.ART[k+i+'b'];IMG['bz'+k+i]={front:f,side:f,back:b}}
export const rushSim={
 get bzUp(){return e=>e.alive&&!e.knocked},
 bzE(o){o.k='bz';this.emit(o)},
 bzLater(t,f,g){const c=this.bz;c.lt.push({t:c.T+t,f,g:g===undefined?c.gen:g})},
 // ================================================================== start and end
 bzSetup(){this.bz=null;document.body.classList.toggle('rush',this.gm==='rush');if(this.gm!=='rush')return;A.preload();
  const c=this.bz={st:'sel',t:0,T:0,bi:-1,gen:0,nid:1,B:[],P:[],Q:[],W:[],Z:[],S:[],K:[],X:[],lt:[],sv:new Map(),slow:1,dlg:null,arena:null,rm:[]};
  const keep=new Set([this.dynamic,this.camera,this.hemi,this.sun,this.sun.target]);for(const k in this.fx){const o=this.fx[k];if(o&&o.isObject3D)keep.add(o)}c.hid=[];for(const o of this.scene.children)if(!keep.has(o)&&o.visible){o.visible=false;c.hid.push(o)}
  if(this.busMesh)this.busMesh.visible=false;c.fog=[this.scene.fog.near,this.scene.fog.far,this.camera.far];this.scene.fog.near=2000;this.scene.fog.far=4000;this.camera.far=900;c.shad=this.sun.castShadow;this.sun.castShadow=false;
  const last=this.app.profile.bzCh;this.list.forEach((e,i)=>{e.drop=null;e.sh=e.ts=0;e.inv=[null,null,null,null,null,null];e.wi=-1;e.cur=0;e.knocked=false;e.vel.set(0,0,0);e.grounded=true;e.bz={ch:null,m:MODS(),ups:[],cd:[0,0,0],atk:0,step:0,inv:0,pa:0,pac:0,dash:0,buf:0,rage:0,hide:0,cs:0,whirl:0,ls:0,sh:0,rv:0,ready:e.bot};c.sv.set(e.id,{dmg:0,par:0,rev:0,down:0,hit:0});this.bzChar(e,e===this.me&&KITS[last]?last:KK[(i*2+(this.seed|0)%5+5)%5])});
  c.L=[];c.E=[];c.U=[];c.C=[];c.F=[];c.D=[];c.N=[];this.app.pf=Math.max(this.app.pf||1,.84);   // sharper than the island, like the old game

  this.state='play';this.storm.r=1e6;this.bzArena(0);this.bzPlace();this.bzHudOn();this.bzSong('title')},
 bzClear(){const c=this.bz;document.body.classList.remove('rush');if(!c)return;this.bz=null;this.bzHudOff();for(const o of c.hid)o.visible=true;this.bzVisFree(c);if(c.arena){this.dynamic.remove(c.arena.root);c.arena.free()}[this.scene.fog.near,this.scene.fog.far,this.camera.far]=c.fog;this.sun.castShadow=c.shad;this.app.pf={Off:1,Slight:.62,Medium:.45,Chunky:.32}[this.app.settings.pix]||.62;this.cwMats=null;for(const e of this.list){e.botSpeed=0;e.knocked=false;e.bz=null}},
 bzArena(i){const c=this.bz;if(c.arena){this.dynamic.remove(c.arena.root);c.arena.free()}c.arena=buildArena(i,(this.app.settings||{}).quality==='Low');this.dynamic.add(c.arena.root);c.ai=i;const L=c.arena.light;this.hemi.color.set(L[0]);this.hemi.groundColor.set(L[1]);this.hemi.intensity=L[2]},
 bzPlace(){const c=this.bz,n=this.list.length;this.list.forEach((e,i)=>{e.pos.set((i-(n-1)/2)*3,OY+.02,c.arena.hz*.62);e.vel.set(0,0,0);e.yaw=0;e.pitch=-.05;e.dash=null;e.grounded=true;e.rpos.copy(e.pos);if(e.tgt){e.tgt.x=e.pos.x;e.tgt.y=e.pos.y;e.tgt.z=e.pos.z;e.tgt.yaw=0}})},
 bzChar(e,k){const z=e.bz;if(!KITS[k])return;z.ch=k;e.cos=Object.assign({},e.cos,{cwk:'bz'+k+'0'});for(let i=0;i<4;i++)for(const w of['front','back'])charTex('bz'+k+i,w);if(e.spr){e.spr.view='';if(e.spr.hat){e.spr.hat.visible=false}}this.bzMods(e);e.hp=e.maxHp},
 bzMods(e){const z=e.bz,m=MODS();for(const u of z.ups)UPS[u][2](m);z.m=m;e.maxHp=Math.max(30,KITS[z.ch].hp+m.hp);e.hp=Math.min(e.hp,e.maxHp);this.bz.slow=this.list.some(q=>q.bz&&q.bz.m.slow<1)?.75:1},
 bzStat(e){return this.bz.sv.get(e.id)||{}},
 // ================================================================== every frame
 bzUpdate(dt){const c=this.bz,me=this.me;if(c.smo>0){c.smo-=dt;dt*=.3}c.t+=dt;if(c.cut)c.cut.t+=dt;c.T+=dt;const host=this.role!=='client';this.emoteInput(dt);
  for(let i=c.lt.length-1;i>=0;i--){const q=c.lt[i];if(q.g!==c.gen){c.lt.splice(i,1);continue}if(c.T>=q.t){c.lt.splice(i,1);q.f()}}
  this.bzLocal(dt);if(host){this.bzHost(dt);if(!this.bz)return}
  for(const e of this.list){const z=e.bz;if(!z)continue;if(e!==me&&!(e.bot&&host))this.updateRemoteMotion(e,dt);else if(e!==me)e.rpos.copy(e.pos);for(const k of['inv','pa','pac','buf','rage','hide','cs','whirl','hitF','swT','odT'])if(z[k]>0)z[k]=Math.max(0,z[k]-dt);if(e===me||e.bot&&host){for(let k=0;k<3;k++)z.cd[k]=Math.max(0,z.cd[k]-dt);z.atk=Math.max(0,z.atk-dt);z.dash=Math.max(0,z.dash-dt)}
   if((e===me||e.bot&&host)&&this.bzFree())for(const u of c.U){const a=u.x-e.pos.x,b=u.z-e.pos.z,l=Math.hypot(a,b);if(c.T<u.end&&c.T>u.t0&&l<u.r&&l>.5&&!e.knocked){const v=u.f*(1-.45*l/u.r)*dt;e.pos.x+=a/l*v;e.pos.z+=b/l*v}}if((e===me||e.bot&&host)&&c.wind&&c.T<c.wind.end&&c.T>c.wind.t0&&this.bzFree()&&!e.knocked){const w=c.T-c.wind.t0,q=w%1.1;e.pos.x+=c.wind.s*c.wind.v*Math.min(1,w*2)*(q>.75?1.9:1)*dt}if(z.trT>c.T){e.vel.set(0,0,0);e.pos.y=lerp(e.pos.y,OY+1.3,.1);e.dash=null}
   e.botSpeed=1.6*KITS[z.ch].sp/235*z.m.spd*(z.rage>0?1+z.m.rush:1)*(z.slowT>c.T?.55:1)*(z.ch==='ad'?1+(z.mo||0)/1000+(z.adOd>0?.05:0):1)*(e.bot?.9:1);if(e===me||e.bot&&host)this.bzBound(e)}
  this.bzShots(dt);this.updateEmotes();this.bzVis(dt);this.fx.update(dt);this.netTick(dt);this.bzHudTick(dt)},
 // nobody leaves the arena
 bzBound(e){const a=this.bz.arena,p=e.pos;if(a.round){const l=Math.hypot(p.x,p.z);if(l>a.hx-.5){p.x*=(a.hx-.5)/l;p.z*=(a.hx-.5)/l}}else{p.x=clamp(p.x,-a.hx+.5,a.hx-.5);p.z=clamp(p.z,-a.hz+.5,a.hz-.5)}if(p.y<OY)p.y=OY;
  for(const q of a.pads||[])if(e.grounded&&p.y<OY+1.4&&D(p.x,p.z,q.x,q.z)<q.r+.35&&!e.knocked){e.vel.y=12.5;e.grounded=false;e.airCap=9;q.t=1;this.audio.play('bounce',e===this.me?null:e.pos,.9)}},
 bzFree(){const c=this.bz;return c.st==='fight'||c.st==='enc'},
 // ------------------------------------------------------------------ you
 bzLocal(dt){const c=this.bz,me=this.me,z=me.bz,I=this.input,s=this.settings,act=this.app.inputActive()&&!this.over&&!this.filming;const{dx,dy}=I.takeLook(),pick=c.st==='sel'||c.st==='up'||c.st==='over'||c.st==='win';
  if(act&&!pick){const k=.0022*s.sens*s.camSens;me.yaw-=dx*k;me.pitch=clamp(me.pitch-dy*k*(s.invertY?-1:1),-1.0,.9)}
  if(pick&&act)this.bzPickKeys(dx);if(me.bot){return}
  const inp=this.readInput();inp.sprint=false;inp.crouch=inp.crouchP=false;const go=this.bzFree()&&act&&this.bzUp(me)&&!(z.trT>c.T)&&!(c.fin>c.T);if(pick||c.st==='dlg'||c.st==='cut'||c.st==='wait'||c.fin>c.T||me.knocked||z.trT>c.T){inp.f=inp.s=0;inp.jump=inp.jumpP=false}
  if((c.st==='dlg'&&c.dlg&&c.dlg.t>.35||c.st==='cut'&&c.cut&&c.cut.t>.8)&&act&&(I.pressed('fire')||I.pressed('interact')||I.pressed('jump'))){if(this.role==='client')this.net.toHost({t:'bz',a:'nx'});else this.bzMsg(me,{a:'nx'})}
  if(go&&!me.emote){
   if((I.pressed('sprint')||I.pressed('crouch')||I.pressed('roll'))&&z.dash<=0&&!me.dash){this.bzDash(me,inp,20,.2);z.dash=1.0;this.bzSend('ds')}
   if(I.pressed('aim')&&z.pac<=0&&z.hide<=0){z.pac=.85;z.pa=.3;this.bzSend('pa')}
   for(let k=0;k<3;k++)if(I.pressed('ab'+(k+1)))this.bzUse(me,k,inp);
   if(I.down('fire')&&z.atk<=0&&!me.dash&&z.hide<=0)this.bzAttack(me)}
  this.move(me,inp,dt);me.flags=this.packFlags(me)},
 bzDash(e,inp,v,t,own){const f=inp.f||(!inp.s?1:0),l=Math.hypot(f,inp.s)||1,sy=Math.sin(e.yaw),cy=Math.cos(e.yaw);e.dash={kind:'crew',vx:(-sy*f+cy*inp.s)/l*v,vz:(-cy*f-sy*inp.s)/l*v,t};e.bz.inv=Math.max(e.bz.inv,own||t+.12);this.audio.play('whoosh',e===this.me?null:e.pos,.6);for(let i=0;i<8;i++)this.fx.emit(e.pos.x,e.pos.y+.3+R(),e.pos.z,-e.dash.vx*.15,R(),-e.dash.vz*.15,KITS[e.bz.ch].c,.35,1,.22)},
 bzSend(a,o){const me=this.me;if(this.role==='client')this.net.toHost(Object.assign({t:'bz',a},o));else this.bzMsg(me,Object.assign({a},o))},
 // where a shot goes: straight ahead, bent towards a boss that is close to the middle of the picture
 bzAim(e,cone=.42){let yaw=e.yaw,pit=clamp(e.pitch+.06,-.3,.6);const P=e.pos;let b=null,bs=cone;for(const q of this.bz.B){if(q.hp<=0)continue;const a=Math.atan2(-(q.x-P.x),-(q.z-P.z)),d=Math.abs(Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw)));if(d<bs){bs=d;b=q}}if(b){const l=D(b.x,b.z,P.x,P.z);yaw=Math.atan2(-(b.x-P.x),-(b.z-P.z));pit=Math.atan2(b.y+1.6-(P.y-OY)-1.1+.2,Math.max(1,l))}return[yaw,pit,b]},
 bzAttack(e){const z=e.bz,m=z.m,rate=(z.buf>0?2:1)*m.rate*(z.odT>0?1.3:1),[y,p,b]=this.bzAim(e);let w=0,cd;if(z.ch==='cg')cd=.24;else if(z.ch==='za'){w=1+z.step;z.step=(z.step+1)%3;cd=[.28,.28,.95][w-1]}else if(z.ch==='ad'){w=7;cd=.42/(z.adOd>0?1.15:1)}else if(z.ch==='ja'){const near=this.bz.B.some(q=>q.hp>0&&D(q.x,q.z,e.pos.x,e.pos.z)<5.2);w=near?4:5;cd=.32}else if(z.ch==='te'){w=6;cd=.085}
  z.atk=cd/rate;const o={i:e.id,w,y:r1(y),p:r1(p),s:R()*1e6|0};void b;if(this.role==='client'){this.bzFire(e,o);this.net.toHost({t:'bz',a:'f',w,y:o.y,p:o.p,s:o.s})}else this.bzE(Object.assign({a:'f'},o))},
 bzUse(e,k,inp){const z=e.bz,K=KITS[z.ch];if(z.cd[k]>0||z.hide>0)return;const m=z.m;z.cd[k]=(z.ls>0?.6:K.cd[k]*m.cdr*(k===2?m.cdr3:1));const[y,p]=this.bzAim(e,.6);const o={i:e.id,n:k,y:r1(y),p:r1(p),s:R()*1e6|0};
  if(k===2&&z.ch==='cg')this.bzDash(e,inp||{f:1,s:0},30,.26,.5);if(k===2&&z.ch==='za'){const q=e.yaw;e.yaw=y;this.bzDash(e,{f:1,s:0},44,.24,.4);e.yaw=q}
  if(z.ch==='ad'&&k===2)this.bzDash(e,inp||{f:1,s:0},37,.2,.45);if(z.ch==='ad'&&k===0){const b=this.bzHook(e,o.y),l=b?Math.max(1,D(b.x,b.z,e.pos.x,e.pos.z)-b.R-1.6):19,q=e.yaw;if(!b)z.cd[0]*=.5;e.yaw=b?Math.atan2(-(b.x-e.pos.x),-(b.z-e.pos.z)):y;this.bzDash(e,{f:1,s:0},62,l/62,l/62+.15);e.yaw=q}
  if(this.role==='client'){this.bzAb(e,o);this.net.toHost({t:'bz',a:'ab',n:k,y:o.y,p:o.p,s:o.s})}else this.bzE(Object.assign({a:'ab'},o))},
 // ------------------------------------------------------------------ messages from guests
 bzMsg(e,m){const c=this.bz,z=e.bz,t=c.T;if(!c||!z)return;const host=this.role!=='client';if(!host)return;const K=KITS[z.ch];switch(m.a){
  case'ch':if(c.st==='sel'&&KK[m.i])this.bzE({a:'ch',i:e.id,c:KK[m.i]});break;case'ok':if(c.st==='sel'){z.ready=1;this.bzE({a:'ok',i:e.id})}break;
  case'nx':if(c.st==='cut'){if(c.cut&&c.cut.t>.8)c.cutS=1}else this.bzNext();break;case'up':if(c.st==='up'&&!z.pk&&m.i>=0&&m.i<3){z.pk=1;this.bzE({a:'pk',i:e.id,u:this.bzOffer(e)[m.i]})}break;
  case'rt':if(c.st==='over')this.bzRetry();else if(c.st==='win'){this.bzE({a:'again'})}break;
  case'pa':if(this.bzUp(e)&&!(z.pcT>t)){z.pcT=t+.7;z.pa=e.peer!==undefined?.42:.3;this.bzE({a:'pa',i:e.id})}break;
  case'ds':if(!(z.dsT>t)){z.dsT=t+.8;if(e.peer!==undefined)z.inv=Math.max(z.inv,.36)}break;
  case'f':if(this.bzUp(e)&&this.bzFree()&&!(z.fT>t)){z.fT=t+(m.w===6?.03:.1);this.bzE({a:'f',i:e.id,w:m.w,y:m.y,p:m.p,s:m.s})}break;
  case'ab':if(this.bzUp(e)&&this.bzFree()&&m.n>=0&&m.n<3){const A2=z.abT||(z.abT=[0,0,0]);if(A2[m.n]>t)break;A2[m.n]=t+(z.ls>0?.4:K.cd[m.n]*z.m.cdr*(m.n===2?z.m.cdr3:1)*.85);this.bzE({a:'ab',i:e.id,n:m.n,y:m.y,p:m.p,s:m.s})}break}},
 // ================================================================== weapons: the same code on every machine
 bzShot(e,img,yaw,pit,v,o={}){const c=this.bz,q=SH[img],cp=Math.cos(pit),z=e.bz,s=z.m.size,P=o.at||e.pos,k=Object.assign({own:e.id,g:img,x:P.x-Math.sin(yaw)*.9,y:(P.y-OY)+1.1,z:P.z-Math.cos(yaw)*.9,vx:-Math.sin(yaw)*cp*v,vy:Math.sin(pit)*v,vz:-Math.cos(yaw)*cp*v,s:q[0]*s,r:q[1]*s,d:10,l:1.4,n:0,rot:R()*6,t:0,b:0,pc:0,hit:new Map()},o);if(c.Q.length<420)c.Q.push(k);return k},
 bzFire(e,o){const z=e.bz,m=z.m,w=o.w,rr=mulberry32(o.s>>>0),mine=e===this.me,au=this.audio,at=mine?null:e.rpos,n=1+m.multi;z.sw=w;z.swT=z.swD=w===3?.34:.24;z.swY=o.y;
  if(w===0){for(let k=0;k<n;k++)this.bzShot(e,'bul',o.y+(n>1?(k-(n-1)/2)*.11:0)+(rr()-.5)*.03,o.p,33,{d:10,l:1.2,pc:m.pierce});au.play('laser',at,mine?.22:.12);if(mine)this.view.kick=.15}
  else if(w>=1&&w<=3){const H=[[5,1.05,21],[5,1.0,23],[6.4,.42,30]][w-1];au.play('whoosh',at,.55);if(this.role!=='client')this.bzSlash(e,o.y,H[0]*Math.sqrt(m.size),H[1],H[2]*1.08*(1+.6*m.multi))}
  else if(w===4){au.play('whoosh',at,.6);if(this.role!=='client')this.bzSlash(e,o.y,5.2*Math.sqrt(m.size),1.15,20*(1+.4*m.multi),1)}
  else if(w===5){for(let k=0;k<n;k++)this.bzShot(e,'jf'+(rr()*4|0),o.y+(n>1?(k-(n-1)/2)*.14:0),o.p,28,{d:13,l:1.3,n:9,pc:m.pierce,heal:3});au.play('whoosh',at,.25)}
  else if(w===6){for(let k=0;k<n;k++)this.bzShot(e,'money',o.y+(n>1?(k-(n-1)/2)*.12:0)+(rr()-.5)*.07,o.p+(rr()-.5)*.03,34,{d:3.8,l:1.1,n:rr()*8-4,pc:m.pierce});if(rr()<.5)au.play('click',at,.5)}
  else if(w===7){au.play('whoosh',at,.6);if(this.role!=='client')this.bzStick(e,o.y)}},
 // Adrian: a wide swing. The outer end of the stick cracks, and every hit builds momentum
 bzStick(e,yaw){const c=this.bz,z=e.bz,m=z.m,P=e.pos,r=7.3*(1+(z.mo||0)*.002)*(1+(m.size-1)*.5);let hit=0,tip=0;for(const b of c.B){if(b.hp<=0||b.y>4)continue;const d=D(b.x,b.z,P.x,P.z),a=Math.atan2(-(b.x-P.x),-(b.z-P.z)),w=Math.abs(Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw)));if(d>r+b.R||w>.72+Math.asin(clamp(b.R/Math.max(b.R,d,.01),0,.95)))continue;const t=d-b.R>r*.5;this.bzDmg(e,b,16*(t?1.5:1)*(1+.6*m.multi)*(1+.25*m.pierce)*this.bzMo(z),{y:b.y+1.8,k:'m'});hit=1;if(t)tip=1}for(const p of c.P)if(!p.dead&&D(p.x,p.z,P.x,P.z)<r&&Math.abs(Math.atan2(Math.sin(Math.atan2(-(p.x-P.x),-(p.z-P.z))-yaw),Math.cos(Math.atan2(-(p.x-P.x),-(p.z-P.z))-yaw)))<.8){p.dead=1;c.rm.push(p.id)}if(hit){this.bzGain(e,tip?7:4);if(tip)this.bzE({a:'crk',i:e.id,y:r1(yaw)});if(z.teth)this.bzHeal(e,3,1)}},
 bzMo(z){return 1+(z.mo||0)/400+(z.adOd>0?.15:0)},
 bzGain(e,v){const z=e.bz;if(z.adOd>0||!this.bzUp(e))return;z.mt=0;z.mo=Math.min(100,(z.mo||0)+v);if(z.mo>=100){z.adOd=3;this.bzE({a:'od',i:e.id})}},
 bzAb(e,o){const c=this.bz,z=e.bz,m=z.m,k=o.n,ch=z.ch,rr=mulberry32(o.s>>>0),fx=this.fx,au=this.audio,mine=e===this.me,at=mine?null:e.rpos,P=e.pos,host=this.role!=='client',p1={x:P.x,y:P.y+1,z:P.z};z.abF=.3;
  if(m.snack&&host)this.bzHeal(e,m.snack);
  if(ch==='cg'){if(k===0){this.bzShot(e,'brick',o.y,o.p,20,{d:70,l:2,n:12,pc:99});au.play('whoosh',at,1)}else if(k===1){z.buf=4;fx.ring(p1,3,'#ffd34a',.5);au.play('swell',at,.7)}}
  else if(ch==='za'){if(k===0){this.bzShot(e,'burger',o.y,o.p,24,{d:38,l:1.6,n:8});if(host)this.bzHeal(e,e.maxHp*.15);au.play('heal',at,.8)}else if(k===1){z.whirl=.85;z.wt=0;au.play('whoosh',at,1.2)}else{z.lunge=c.T+.36;z.lh=0}}
  else if(ch==='ja'){if(k===0){const b=this.bzNear(e);for(let i=0;i<11;i++){const a=rr()*TAU,l=2+rr()*9,tx=(b?b.x*.5+P.x*.5:P.x)+Math.sin(a)*l,tz=(b?b.z*.5+P.z*.5:P.z)+Math.cos(a)*l,T=.85+rr()*.3;this.bzShot(e,'jf'+(i%4),0,0,0,{vx:(tx-P.x)/T,vz:(tz-P.z)/T,vy:11*T-1.1/T,gv:22,d:18,l:T,n:8,drop:1})}au.play('swell',at,.6)}else if(k===1){this.bzShot(e,'pan',o.y,o.p,26,{d:22,l:5,n:16,home:1,hits:4,pc:99,ret2:1});au.play('whoosh',at,.9)}else{z.hide=3;fx.burst(P.x,P.y+1,P.z,16,4,'#e8b77a',.5,2);au.play('popup',at,.8)}}
  else if(ch==='te'){if(k===0){for(let i=0;i<5;i++)this.bzShot(e,'coin',o.y+(i-2)*.17,0,25,{d:14,l:3,n:16,b:2,pc:3,flat:1});au.play('cwding',at,.6)}else if(k===1){this.bzShot(e,'tcase',o.y,0,18,{d:20,l:4,n:11,b:99,pc:99,flat:1,bomb:1,re:.45});au.play('whoosh',at,.8)}else{z.cs=3;fx.ring(p1,2.4,'#7dff9a',.5);au.play('swell',at,.6)}}
  else if(k===0){const b=this.bzHook(e,o.y),l=b?Math.max(1,D(b.x,b.z,P.x,P.z)-b.R-1.6):19;z.hook={t:c.T,b,x:P.x-Math.sin(o.y)*l,z:P.z-Math.cos(o.y)*l};au.play('zapp',at,.6);this.bzLater(l/62+.06,()=>{if(!b)return;fx.ring({x:e.rpos.x,y:OY+.4,z:e.rpos.z},5.4,'#ffd6f2',.4);fx.explosion({x:b.x,y:OY+b.y+1.6,z:b.z},3,'#ff9ad5');au.play('slam',at,.9);if(mine)this.view.shake=Math.max(this.view.shake,.5);if(host&&this.bzUp(e)){if(b.hp>0)this.bzDmg(e,b,44*this.bzMo(z),{y:b.y+1.8});this.bzGain(e,8);for(const p of c.P)if(!p.dead&&D(p.x,p.z,e.pos.x,e.pos.z)<5.4){p.dead=1;c.rm.push(p.id)}}})}
  else if(k===1){const b=this.bzNear(e);if(b&&D(b.x,b.z,P.x,P.z)<22){z.teth={b,end:c.T+5};fx.ring({x:b.x,y:OY+1,z:b.z},3,'#ff9ad5',.4);au.play('whoosh',at,.9)}else{z.cd[1]=Math.min(z.cd[1],.6);if(z.abT)z.abT[1]=0}}
  else{fx.ring(p1,5.9,'#ffd6f2',.4);if(host){this.bzGain(e,45);for(const p of c.P)if(!p.dead&&D(p.x,p.z,P.x,P.z)<5.9){p.dead=1;c.rm.push(p.id)}}}
  if(m.od)z.odT=4},
 // which boss a hook would catch
 bzHook(e,y){let r=null,bl=25;for(const b of this.bz.B){if(b.hp<=0)continue;const dx=b.x-e.pos.x,dz=b.z-e.pos.z,al=-dx*Math.sin(y)-dz*Math.cos(y),pe=Math.abs(dx*Math.cos(y)-dz*Math.sin(y));if(al>0&&al<bl&&pe<b.R+.8){bl=al;r=b}}return r},
 bzNear(e){let b=null,bd=1e9;for(const q of this.bz.B)if(q.hp>0){const d=D(q.x,q.z,e.pos.x,e.pos.z);if(d<bd){bd=d;b=q}}return b},
 // a slash: everybody in the sector gets hit, shots in it are cut
 bzSlash(e,yaw,r,half,dmg,pan){const c=this.bz,P=e.pos,inS=(x,z,q)=>{const d=D(x,z,P.x,P.z);if(d>r+q)return false;const a=Math.atan2(-(x-P.x),-(z-P.z)),w=Math.abs(Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw)));return w<half+Math.asin(clamp(q/Math.max(q,d,.01),0,.95))};
  for(const b of c.B)if(b.hp>0&&inS(b.x,b.z,b.R)&&b.y<4)this.bzDmg(e,b,dmg,{y:b.y+1.8,k:'m'});for(const p of c.P)if(!p.dead&&inS(p.x,p.z,p.r)){p.dead=1;c.rm.push(p.id)}void pan},
 // ================================================================== damage
 bzDmg(e,b,base,o={}){const c=this.bz;if(b.inv||b.hp<=0||c.st!=='fight')return;const z=e&&e.bz,m=z?z.m:MODS();let v=base*m.dmg*(1+m.bers*(1-e.hp/e.maxHp))*(z.rage>0?1+m.rush*.5:1)*(b.exp>c.T?1.25:1)*(m.expl&&o.k!=='x'?1.18:1)*(b.hp<b.max*.3?1+m.exec:1)*(e.bot?.55:1);const cr=R()<m.crit;if(cr){v*=2;if(m.cheal&&e)this.bzHeal(e,m.cheal,1)}v=Math.max(1,Math.round(v));b.hp-=v;const s=this.bzStat(e);s.dmg=(s.dmg||0)+v;if(m.ls)this.bzHeal(e,v*m.ls,1);
  (c.dn=c.dn||[]).push([c.B.indexOf(b),v,cr?1:0,e.id,r1(o.x===undefined?b.x:o.x),r1(o.y||2),r1(o.z===undefined?b.z:o.z)]);this.bzCheck(b)},
 bzHeal(e,v,q){if(!this.bzUp(e)||v<=0)return;const h=e.hp;e.hp=Math.min(e.maxHp,e.hp+v);if(!q&&e.hp>h)this.bzE({a:'hl',i:e.id,v:Math.round(e.hp-h)})},
 // somebody gets hit. par: can be parried. Returns true when it landed
 bzHit(e,dmg,o={}){const c=this.bz,z=e.bz;if(!this.bzUp(e)||!this.bzFree()||this.over)return false;if(o.par!==0&&z.pa>0){const s=this.bzStat(e);s.par++;z.inv=Math.max(z.inv,.4);z.pa=Math.max(z.pa,.12);const b=this.bzNear(e);this.bzE({a:'par',i:e.id,s:R()*1e6|0});if(b){const a=Math.atan2(-(b.x-e.pos.x),-(b.z-e.pos.z));this.bzE({a:'rf',i:e.id,g:o.g||'bul',y:r1(a),d:Math.round(dmg*2.2+12)})}return false}
  if(z.inv>0||z.hide>0)return false;if(e.bot&&o.par!==0&&R()<.16){z.pa=.2;return this.bzHit(e,dmg,o)}
  if(z.sh){z.sh=0;z.shT=c.T+10;z.inv=.8;this.bzE({a:'shb',i:e.id});return false}
  dmg=Math.max(1,Math.round(dmg*(c.st==='enc'?.66:.88)*(1-Math.min(.6,z.m.armor))*z.m.taken*(this.diff==='Easy'?.7:this.diff==='Hard'?1.35:1)));if(z.mo)z.mo=Math.floor(z.mo*.5);if(z.m.payback){const b=this.bzNear(e);if(b&&!b.inv)this.bzDmg(e,b,60,{y:3,k:'x'})}e.hp=Math.max(0,e.hp-dmg);z.inv=.75+z.m.iframe;if(z.m.rush)z.rage=5;this.bzStat(e).hit++;this.bzE({a:'ph',i:e.id,v:dmg,h:Math.round(e.hp),x:o.x===undefined?undefined:r1(o.x),z:o.z===undefined?undefined:r1(o.z)});
  if(e.hp<=0){if(z.m.revive&&!z.rvd){z.rvd=1;e.hp=e.maxHp*.25;z.inv=1.4;this.bzE({a:'sc',i:e.id,w:0})}else this.bzDown(e)}return true},
 bzDown(e){const z=e.bz,s=this.bzStat(e);e.hp=0;e.knocked=true;z.ls=0;z.rv=0;z.dec=null;s.down++;this.bzE({a:'dn',i:e.id});if(!this.list.some(q=>this.bzUp(q))){this.bz.gen++;this.bzE({a:'ov'})}},
 bzHurtIn(x,z,r,dmg,o={}){for(const e of this.list)if(this.bzUp(e)&&D(e.pos.x,e.pos.z,x,z)<r+.3&&e.pos.y-OY<(o.top||2.6))this.bzHit(e,dmg,Object.assign({x,z},o))},
 // ================================================================== shots of both sides
 bzShots(dt){const c=this.bz,a=c.arena,host=this.role!=='client',T=c.T,stop=!this.bzFree(),cov=a.cover;
  const wall=(p)=>{let h=0;if(a.round){const l=Math.hypot(p.x,p.z);if(l>a.hx){const nx=p.x/l,nz=p.z/l,k=p.vx*nx+p.vz*nz;if(k>0){p.vx-=2*k*nx;p.vz-=2*k*nz}p.x=nx*a.hx;p.z=nz*a.hx;h=1}}else{if(Math.abs(p.x)>a.hx){p.x=Math.sign(p.x)*a.hx;p.vx*=-1;h=1}if(Math.abs(p.z)>a.hz){p.z=Math.sign(p.z)*a.hz;p.vz*=-1;h=1}}return h};
  const inC=(p,y)=>{for(const q of cov)if(p.x>q[0]&&p.x<q[2]&&p.z>q[1]&&p.z<q[3]&&y<q[4])return true;return false},gum=c.X.filter(q=>q.k==='gum');
  // theirs
  const PP=c.P,QQ=c.Q;for(let i=PP.length-1;i>=0;i--){if(c.P!==PP)break;const p=PP[i];if(!p)continue;p.t+=dt;if(p.dead||p.t>p.l||stop){c.P.splice(i,1);if(!stop&&p.gw&&host&&!p.dead){this.bzBoom(p.x,p.z,6,20,'#ff7ab8');this.bzCirc(p.x,p.z,8,9,{g:'happy',d:9,l:2.4,n:4})}if(!stop&&p.sp&&host&&!p.dead){const a0=Math.atan2(p.vx,p.vz);this.bzP([-.5,0,.5].map(q=>[p.x,p.z,a0+q,13]),{g:p.g,s:p.s*.7,r:p.r*.8,d:p.d-3,l:2,n:7})}if(!stop&&p.pop&&host&&!p.dead)this.bzP(Array.from({length:8},(_,k)=>[p.x,p.z,k*TAU/8,8.5]),{g:'bubble',s:1.2,r:.45,d:11,l:2.6});continue}
   if(p.t<0)continue;if(p.lt&&c.light===3){p.t-=dt;continue}if(p.gw){const u=clamp(p.t/p.l,0,1),e=u*u*(3-2*u);p.r=.9+p.gw*e;p.s=1.6+p.gw*2.1*e;p.y=1+p.r*.8}if(p.pb)for(const m of c.bump||[]){const dx=p.x-m[0],dz=p.z-m[1],l=Math.hypot(dx,dz)||1,q=m[2]+p.r;if(l<q){const k=(p.vx*dx+p.vz*dz)/l;if(k<0){p.vx-=2*k*dx/l;p.vz-=2*k*dz/l;const v=Math.hypot(p.vx,p.vz),w=Math.min(21,v*1.08)/v;p.vx*=w;p.vz*=w;m[3]=T;this.audio.play('bounce',{x:p.x,y:OY+1,z:p.z},.6)}p.x=m[0]+dx/l*q;p.z=m[1]+dz/l*q}}if(p.c){const w=p.c*dt,s=Math.sin(w),o=Math.cos(w),x=p.vx;p.vx=x*o+p.vz*s;p.vz=p.vz*o-x*s}if(p.h){const e=this.bzTarget(p);if(e){const w=Math.atan2(e.x-p.x,e.z-p.z),v=Math.hypot(p.vx,p.vz),q=Math.atan2(p.vx,p.vz),k=clamp(Math.atan2(Math.sin(w-q),Math.cos(w-q)),-p.h*dt,p.h*dt);p.vx=Math.sin(q+k)*v;p.vz=Math.cos(q+k)*v}}
   if(p.bm&&p.t>p.bm){p.bm=0;p.vx*=-1.05;p.vz*=-1.05}if(p.wv){const v=Math.hypot(p.vx,p.vz)||1,w=Math.cos(p.t*p.wf)*p.wv*p.wf*dt;p.x+=p.vz/v*w;p.z-=p.vx/v*w}
   p.x+=p.vx*dt*c.slow;p.z+=p.vz*dt*c.slow;p.rot+=p.n*dt;if(p.b>0&&p.t>.15&&wall(p))p.b--;else if(!p.b&&(Math.abs(p.x)>a.hx+7||Math.abs(p.z)>a.hz+7)){p.t=99;continue}
   if(!p.w&&cov.length&&inC(p,p.y)){p.t=99;p.dead=1;if(!p.q)this.fx.burst(p.x,OY+p.y,p.z,3,3,'#ffffff',.25,2);continue}
   if(!host)continue;
   for(const g of gum){const dx=p.x-g.x,dz=p.z-g.z,al=dx*Math.cos(g.a)-dz*Math.sin(g.a),pe=dx*Math.sin(g.a)+dz*Math.cos(g.a);if(Math.abs(al)<4.7&&Math.abs(pe)<.6){p.dead=1;c.rm.push(p.id);const e=this.ents.get(g.own);if(e){const b=this.bzNear(e);if(b)this.bzE({a:'rf',i:e.id,g:p.g,y:r1(Math.atan2(-(b.x-p.x),-(b.z-p.z))),d:Math.round(p.d*1.5),x:r1(p.x),z:r1(p.z)})}break}}if(p.dead)continue;
   for(const e of this.list){if(!this.bzUp(e))continue;const z=e.bz,y=e.pos.y-OY,l=D(e.pos.x,e.pos.z,p.x,p.z);
    if(z.cs>0&&l<p.r+1.7){p.dead=1;c.rm.push(p.id);const b=this.bzNear(e);if(b)this.bzE({a:'rf',i:e.id,g:'money',y:r1(Math.atan2(-(b.x-e.pos.x),-(b.z-e.pos.z))),d:Math.round(p.d*.9)});break}
    if(z.m.orbit){const w=T*3.5;let hit=0;for(let k=0;k<3;k++){const q=w+k*TAU/3;if(D(e.pos.x+Math.sin(q)*2.6,e.pos.z+Math.cos(q)*2.6,p.x,p.z)<p.r+.7)hit=1}if(hit){p.dead=1;c.rm.push(p.id);break}}
    if(l<p.r+.36&&p.y+p.r>y&&p.y-p.r<y+1.7&&z.inv<=0&&z.hide<=0){const h=this.bzHit(e,p.d,{x:p.x-p.vx*.1,z:p.z-p.vz*.1,g:p.g});if(h||z.pa>0){if(p.fz&&h){z.slowT=T+1.5;this.bzE({a:'sl',i:e.id,d:1.5})}if(p.tr&&h)this.bzE({a:'tr',i:e.id,d:1.6});if(p.bk&&!h&&z.pa>0){for(const b of c.B)if(b.k===p.bk){b.exp=T+3;this.bzDmg(e,b,90,{y:3,k:'x'});b.stn=T+1.6;b.mode=b.fn=null;b.cd=1.8}this.bzE({a:'ctr',i:e.id})}if(!p.k){p.dead=1;c.rm.push(p.id)}break}}}}
  // yours
  for(let i=QQ.length-1;i>=0;i--){if(c.Q!==QQ)break;const q=QQ[i];if(!q)continue;const e=this.ents.get(q.own);q.t+=dt;if(!e||!e.bz||stop&&!q.ret||q.t>q.l||q.dead){if(q.bomb&&q.t>q.l&&e&&!stop)this.bzBills(e,q,18,12,19);if(q.drop&&q.t>q.l&&!stop&&host&&e)c.K.push({x:q.x,z:q.z,t:T,g:q.g,id:c.nid++});if(q.drop&&!host&&q.t>q.l&&!stop)c.K.push({x:q.x,z:q.z,t:T,g:q.g});c.Q.splice(i,1);continue}
   if(q.ret){if(q.t>.42){const l=Math.hypot(e.pos.x-q.x,e.pos.z-q.z);if(!q.bk){q.bk=1;q.hit.clear()}if(l<1.3){c.Q.splice(i,1);continue}const v=30+q.t*8;q.vx=(e.pos.x-q.x)/l*v;q.vz=(e.pos.z-q.z)/l*v;q.vy=(e.pos.y-OY+1.1-q.y)*6}else{const k=Math.exp(-3.2*dt);q.vx*=k;q.vz*=k;q.vy*=k}}
   else if(q.home){const b=this.bzNear(e);if(b){const l=Math.hypot(b.x-q.x,b.z-q.z)||1,v=24;if(l<.8||q.cool>q.t){}else{q.vx=lerp(q.vx,(b.x-q.x)/l*v,Math.min(1,dt*9));q.vz=lerp(q.vz,(b.z-q.z)/l*v,Math.min(1,dt*9))}q.vy=(b.y+1.8-q.y)*5}}
   if(q.gv)q.vy-=q.gv*dt;if(q.flat)q.vy=(1.1-q.y)*5;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.rot+=q.n*dt;if(q.y<.2&&!q.gv&&!q.ret)q.y=.2;
   if(q.b>0&&wall(q)){q.b--;if(q.bomb)this.bzBills(e,q,8,6,15)}else if(!q.b&&!q.ret&&(Math.abs(q.x)>a.hx+9||Math.abs(q.z)>a.hz+9)){q.t=99;q.bomb=q.drop=0;continue}
   if(!q.gv&&!q.ret&&!q.home&&cov.length&&inC(q,q.y)){if(q.bomb){q.vx*=-1;q.vz*=-1;q.x+=q.vx*dt*2;q.z+=q.vz*dt*2}else if(q.pc<9){q.t=99;q.drop=0;continue}}
   if(q.pc>0&&q.pc<9&&host)for(const p of c.P)if(!p.dead&&D(p.x,p.z,q.x,q.z)<p.r+q.r&&Math.abs(p.y-q.y)<p.r+q.r+.4){p.dead=1;c.rm.push(p.id);break}
   if(q.heal&&host&&q.t>.12)for(const f of this.list)if(f!==e&&this.bzUp(f)&&f.hp<f.maxHp&&D(f.pos.x,f.pos.z,q.x,q.z)<1){this.bzHeal(f,q.heal);q.dead=1;break}
   if(q.drop&&q.t<q.l*.55)continue;
   for(const b of c.B){if(b.hp<=0||q.dead||c.Q!==QQ)continue;const l=D(b.x,b.z,q.x,q.z);if(l>b.R+q.r||q.y<b.y-.6||q.y-q.r>b.y+b.h)continue;const last=q.hit.get(b);if(last!==undefined&&!(q.re&&q.t-last>q.re)&&!(q.hits&&q.t-last>.4))continue;q.hit.set(b,q.t);if(host)this.bzDmg(e,b,q.d,{x:q.x,y:q.y,z:q.z});else b.fl=.1;if(e.bz.m.expl&&q.d>5)this.fx.explosion({x:q.x,y:OY+q.y,z:q.z},1.6,'#ffb347');else this.fx.burst(q.x,OY+q.y,q.z,q.d>15?9:3,5,KITS[e.bz.ch].c,.25,3);
    if(q.hits){if(--q.hits<=0){q.dead=1;break}const w=R()*TAU;q.vx=Math.sin(w)*24;q.vz=Math.cos(w)*24;q.cool=q.t+.24}else if(!q.pc||q.pc<9){q.dead=1;q.drop=0;q.l=q.t;q.bomb=0}}}
  if(host&&c.rm.length){this.bzE({a:'rm',l:c.rm});c.rm=[]}if(host&&c.dn&&c.dn.length){this.bzE({a:'bh',l:c.dn});c.dn=null}},
 bzBills(e,q,n,d,v){for(let i=0;i<n;i++)this.bzShot(e,'money',i*TAU/n+q.t,0,v,{at:{x:q.x,y:OY,z:q.z},d,l:1.3,n:6,flat:1});this.fx.ring({x:q.x,y:OY+1,z:q.z},2.4,'#7dff9a',.35);this.audio.play('cwding',{x:q.x,y:OY+1,z:q.z},.5)},
 // what the bosses go for: people, or the decoy of Adrian
 bzTarget(f){let b=null,bs=1e9;for(const e of this.list){if(!this.bzUp(e))continue;const z=e.bz;if(z.dec&&z.dec.end>this.bz.T){const d=D(z.dec.x,z.dec.z,f.x,f.z)-14;if(d<bs){bs=d;b={x:z.dec.x,z:z.dec.z,e,vx:0,vz:0}}}if(z.hide>0)continue;const d=D(e.pos.x,e.pos.z,f.x,f.z);if(d<bs){bs=d;b={x:e.pos.x,z:e.pos.z,e,vx:e.vel.x||0,vz:e.vel.z||0}}}if(!b){const e=this.list.find(q=>this.bzUp(q));if(e)b={x:e.pos.x,z:e.pos.z,e,vx:0,vz:0}}return b},
 // ================================================================== the host's clock
 bzHost(dt){const c=this.bz,T=c.T;if(this.over)return;
  if(c.st==='sel'){if(c.t>45||c.t>1&&this.list.every(e=>e.bz.ready)){this.bzGo(0)}return}
  if(c.st==='cut'){if(c.cut&&(c.cut.t>c.cut.len||c.cutS)){const k=c.cut.k;c.cutS=0;if(k==='sec')this.bzGo(8,2);else this.bzSay(this.bzLines('intro'),'fight')}return}
  if(c.st==='wait'){if(c.t>2.3){c.nx='fight';this.bzAfter()}return}
  if(c.st==='dlg'){const d=c.dlg;if(d&&d.t>d.dur)this.bzNext();return}
  if(c.st==='up'){for(const e of this.list)if(e.bot&&!e.bz.pk&&c.t>1.5+e.id*.4){e.bz.pk=1;this.bzE({a:'pk',i:e.id,u:this.bzOffer(e)[R()*3|0]})}if(c.t>30)for(const e of this.list)if(!e.bz.pk){e.bz.pk=1;this.bzE({a:'pk',i:e.id,u:this.bzOffer(e)[0]})}if(this.list.every(e=>e.bz.pk)&&(c.upE=(c.upE||0)+dt)>1){c.upE=0;this.bzGo(this.bzNxt())}return}
  if(!this.bzFree())return;
  for(const e of this.list){const z=e.bz,m=z.m;if(e.knocked){let h=null;for(const f of this.list)if(f!==e&&this.bzUp(f)&&D(f.pos.x,f.pos.z,e.pos.x,e.pos.z)<2.6)h=f;const w=z.rv||0;z.rv=h?Math.min(1,w+dt/2.6):Math.max(0,w-dt*.3);if(z.rv>=1){z.rv=0;e.knocked=false;e.hp=Math.round(e.maxHp*.4);z.inv=2;this.bzStat(h).rev++;this.bzE({a:'rv',i:e.id,b:h.id})}continue}
   if(z.ch==='ad'){if(z.adOd>0){z.adOd-=dt;z.mo=100;if(z.adOd<=0)z.mo=15}else if((z.mt=(z.mt||0)+dt)>1.5)z.mo=Math.max(0,(z.mo||0)-14*dt);const h=z.teth;if(h){const l=D(h.b.x,h.b.z,e.pos.x,e.pos.z);if(h.b.hp<=0||h.b.dead)z.teth=null;else if(T>h.end||l>25){this.bzDmg(e,h.b,l>25?28:18,{y:2});this.bzGain(e,12);z.teth=null}else h.b.exp=Math.max(h.b.exp||0,T+.3)}}
   if(m.regen)e.hp=Math.min(e.maxHp,e.hp+m.regen*dt);if(m.shield&&!z.sh&&!(z.shT>T)){z.sh=1;this.bzE({a:'shu',i:e.id})}
   if(z.ls>0){z.ls-=dt;if(z.ls<=0)this.bzDown(e)}
   if(z.whirl>0&&(z.wt=(z.wt||0)-dt)<=0){z.wt=.2;this.bzSlash(e,0,5*Math.sqrt(m.size),4,18)}
   if(z.lunge>T&&!z.lh)for(const b of c.B)if(b.hp>0&&!z.lh&&D(b.x,b.z,e.pos.x,e.pos.z)<b.R+1.6){z.lh=1;this.bzDmg(e,b,44,{y:b.y+1.6})}
   if(m.orbit&&!(z.oT>T))for(const b of c.B)if(b.hp>0&&Math.abs(D(b.x,b.z,e.pos.x,e.pos.z)-2.6)<b.R+.5){z.oT=T+.45;this.bzDmg(e,b,14,{y:1.5})}
   const b=this.bzNear(e);if(b&&c.st==='fight'){if(m.shock&&!(z.skT>T)){if(z.skT){this.bzE({a:'ze',b:c.B.indexOf(b)});this.bzDmg(e,b,30,{y:3,k:'x'})}z.skT=T+3}if(m.meteor&&!(z.mtT>T)){if(z.mtT){const n=c.B.indexOf(b);this.bzE({a:'me',b:n});this.bzLater(.8,()=>{if(b.hp>0)this.bzDmg(e,b,120,{y:2.5,k:'x'})})}z.mtT=T+10}}
   if(z.dec&&z.dec.end>T&&T>z.dec.n&&b){z.dec.n=T+1.1;this.bzE({a:'df',i:e.id,y:r1(Math.atan2(-(b.x-z.dec.x),-(b.z-z.dec.z)))})}}
  for(const x of c.X)if(x.k==='trap'&&!x.done&&T-x.t>x.d){x.done=1;for(const b of c.B)if(b.hp>0&&D(b.x,b.z,x.x,x.z)<4.4+b.R){const e=this.ents.get(x.own);if(e){this.bzDmg(e,b,60,{y:1});b.exp=T+4}}}
  for(let i=c.K.length-1;i>=0;i--){const k=c.K[i];if(T-k.t>9){c.K.splice(i,1);continue}for(const e of this.list)if(this.bzUp(e)&&e.hp<e.maxHp&&D(e.pos.x,e.pos.z,k.x,k.z)<1.3){this.bzHeal(e,k.v||8);this.bzE({a:'kt',x:r1(k.x),z:r1(k.z)});break}}
  // things on the floor and rings that run along it
  for(const z of c.Z)if(T>z.t0&&T<z.end&&(z.k=(z.k||0)-dt)<0){z.k=.45;for(const e of this.list)if(this.bzUp(e)&&e.pos.y-OY<(z.hi||.9)&&D(e.pos.x,e.pos.z,z.x,z.z)<z.r+.2){if(z.sl&&!(e.bz.slowT>T+.2))this.bzE({a:'sl',i:e.id,d:.75});if(z.d)this.bzHit(e,z.d,{par:0})}}
  // walls that come along the floor, and lines of light between two points: jump
  for(const s of c.L){const d=(T-s.t0)*s.v;if(d<0||d>s.l)continue;for(const e of this.list){if(!this.bzUp(e)||s.hit&&s.hit.has(e.id))continue;const dx=e.pos.x-s.x,dz=e.pos.z-s.z,al=dx*Math.sin(s.w)+dz*Math.cos(s.w)-d,pe=dx*Math.cos(s.w)-dz*Math.sin(s.w);if(Math.abs(al)<.7&&Math.abs(pe)<s.r&&(s.gp===undefined||Math.abs(pe-s.gp)>1.9)){(s.hit=s.hit||new Set()).add(e.id);if(e.pos.y-OY<s.h)this.bzHit(e,s.d,{par:0,x:e.pos.x-Math.sin(s.w),z:e.pos.z-Math.cos(s.w)})}}}
  for(const s of c.E)if(s.bi!==undefined){const b=c.B[s.bi],u=c.B[s.bj];if(!b||!u||b.hp<=0||u.hp<=0)s.end=0;else{s.x0=b.x;s.z0=b.z;s.x1=u.x;s.z1=u.z}}
  for(const s of c.E)if(T>s.t0&&T<s.end)for(const e of this.list){if(!this.bzUp(e)||e.pos.y-OY>(s.h||.95))continue;const vx=s.x1-s.x0,vz=s.z1-s.z0,u=clamp(((e.pos.x-s.x0)*vx+(e.pos.z-s.z0)*vz)/(vx*vx+vz*vz||1),0,1);if(D(e.pos.x,e.pos.z,s.x0+vx*u,s.z0+vz*u)<(s.r||.5)+.3)this.bzHit(e,s.d,{par:0,x:s.x0+vx*u,z:s.z0+vz*u})}
  for(const s of c.S){const r=(T-s.t0)*s.v;if(r<0)continue;for(const e of this.list){if(!this.bzUp(e)||s.hit&&s.hit.has(e.id))continue;const d=D(e.pos.x,e.pos.z,s.x,s.z);if(Math.abs(d-r)<.6){(s.hit=s.hit||new Set()).add(e.id);if(e.pos.y-OY<.55)this.bzHit(e,s.d,{x:s.x,z:s.z})}}}
  this.bzBosses(dt);this.bzBots(dt)},
 // ================================================================== the story of a run
 // q: 1 straight into the fight (another try), 2 the secret boss
 bzGo(i,q){const c=this.bz;c.gen++;this.bzE({a:'bo',b:i,q})},
 // after the secret boss the rush goes on with the last one
 bzNxt(){const c=this.bz;return c.bi===8?7:c.bi+1},
 bzBuck(){return['solo','duo','trio','squad'][clamp(this.list.length,1,4)-1]},
 // the same order as in the old game: the opening, a line for this many people, then the people themselves
 bzLines(ev,lv=0){const c=this.bz,b=c.bi,n=this.list.length,k=this.bzBuck(),L=[],has=q=>this.list.some(e=>e.bz.ch===q),add=x=>{if(!x||!x.length)return;if(Array.isArray(x[0]))L.push(...x);else L.push(x)},ppl=q=>{const M=TXT.me[q];if(!M)return;if(has('cg')&&has('za'))add(M.mix);else if(has('cg'))add(M.cg);else if(has('za'))add(M.za);if(has('ja'))add(M.ja);if(has('te'))add(M.te)};
  if(ev==='intro'){if(b===6)add(TXT.trio.open);else if(b===7)add(TXT.darrel.intro);else{add(TXT.open[b]);add(TXT.intro[b]&&TXT.intro[b][k]);if(b===4)add([['Evil Zach',n===1?"You'll make a nice appetizer to my FIFTY cheeseburgers.":`I see ${n} challengers. That's ${n} things to eat!`]])}ppl('intro')}
  else if(ev==='phase'){if(b===7)add(TXT.darrel.phase[lv-1]);const q=TXT.phase[b]&&TXT.phase[b][clamp(lv-1,0,1)];add(q&&q[k]);ppl('phase')}
  else if(ev==='outro'){if(b===8)add(TXT.doom);else if(b===7)add(TXT.darrel.outro);else if(b===6)add(TXT.trio.outro);else{add(TXT.outro[b]&&TXT.outro[b][k]);add(TXT.cameo[b])}ppl('outro')}
  else{add(TXT.darrel.win);ppl('win');add([['Xiao Long Bao',`The final tally: ${n} challenger${n===1?'':'s'}, 8 bosses, and one extremely confusing dinner.`],['UnCoolguy16','Can we all go home now? I need a nap and a new name.']])}return L},
 bzSay(L,next){const c=this.bz;c.nx=next;if(!L.length){this.bzAfter();return}this.bzE({a:'dlg',L})},
 bzNext(){const c=this.bz,d=c.dlg;if(c.st!=='dlg'||!d||this.role==='client')return;if(d.i+1<d.L.length)this.bzE({a:'dn2',i:d.i+1});else this.bzAfter()},
 bzAfter(){const c=this.bz,n=c.nx;c.nx=null;if(n==='fight'){for(const b of c.B){b.inv=0;b.cd=1.4+c.B.indexOf(b)*.7}this.bzE({a:'st',s:'fight'})}else if(n==='phase'){for(const b of c.B){b.ph++;b.inv=0;b.cd=1;b.mode=null}this.bzE({a:'st',s:'fight',ph:c.B[0].ph})}else if(n==='ult'){this.bzE({a:'ult'})}else if(n==='enc')this.bzE({a:'enc'});else if(n==='up')this.bzE({a:'st',s:'up'});else if(n==='late')this.bzE({a:'ov'});else if(n==='win')this.bzE({a:'win',sv:this.bzSv()})},
 bzSv(){return[...this.bz.sv].map(([i,s])=>[i,Math.round(s.dmg),s.par,s.rev,s.down,s.hit])},
 // a boss has lost some health: next part, or the end
 bzCheck(b){const c=this.bz,two=c.B.length>1,hp=c.B.reduce((s,q)=>s+Math.max(0,q.hp),0),mx=c.B.reduce((s,q)=>s+q.max,0),ph=c.B[0].ph,L=c.B.filter(q=>q.hp>0);if(b.hp<=0)b.hp=0;
  if(b.hp<=0&&two&&!b.out&&L.length){b.out=1;b.mode=b.fn=b.jx=null;b.y=0;c.lone=1;if(c.bi===6&&L.length===1&&L[0].k==='mason'){c.gen++;for(const q of c.B)q.inv=1;this.bzE({a:'sec'});return}this.bzE({a:'fell',b:c.B.indexOf(b)})}
  if(ph<2&&hp<=mx*(1-(ph+1)/3)&&hp>0){if(!two)b.hp=Math.round(mx*(1-(ph+1)/3));c.gen++;for(const q of c.B){q.inv=1;q.mode=q.fn=q.jx=null;q.y=0}this.bzE({a:'cl',p:1});const L2=c.bi<6||c.bi===7?this.bzLines('phase',ph+1):[];if(L2.length)this.bzSay(L2,'phase');else{c.nx='phase';this.bzLater(.7,()=>this.bzAfter())}}
  else if(hp<=0){if(c.bi===4&&!c.ultD){c.ultD=1;b.hp=1;b.inv=1;b.mode=b.fn=b.jx=null;c.gen++;this.bzE({a:'cl',p:1});this.bzSay([['Evil Zach',"Let's larp."]],'ult');return}this.bzKill()}},
 bzKill(){const c=this.bz;c.gen++;for(const q of c.B){q.hp=0;q.inv=1;q.mode=q.fn=q.jx=null}this.bzE({a:'bd'});this.bzLater(3,()=>{if(c.bi===3)this.bzE({a:'enc'});else if(c.bi===7)this.bzSay([...this.bzLines('outro'),...this.bzLines('win')],'win');else this.bzSay(this.bzLines('outro'),'up')})},
 bzRetry(){const c=this.bz;if(c.enc)this.bzE({a:'enc',r:1});else if(c.ultD&&c.bi===4)this.bzE({a:'ult',r:1});else this.bzGo(c.bi,1)},
 bzPrep(){for(const e of this.list){const z=e.bz;e.knocked=false;this.bzMods(e);e.hp=e.maxHp;z.rvd=z.lsU=0;z.ls=z.hide=z.cs=z.whirl=z.buf=z.rage=0;z.inv=1.5;z.dec=null;z.cd=[0,0,0];z.abT=null;z.pk=0;z.mo=z.adOd=z.odT=0;z.teth=z.hook=null;z.rv=0;z.sh=0;z.shT=0;z.skT=z.mtT=0}},
 bzOffer(e){const c=this.bz,rr=mulberry32((this.seed|0)+c.bi*7919+e.id*131+e.bz.ups.length*17+77);return UPS.map((_,i)=>[rr(),i]).filter(q=>!e.bz.ups.includes(q[1])).sort((a,b)=>a[0]-b[0]).slice(0,3).map(q=>q[1])},
 // ================================================================== the snapshot
 bzSnap(){const c=this.bz;return{b:c.B.map(b=>[r1(b.x),r1(b.z),r1(b.y),r1(b.yaw),Math.round(b.hp),b.sm||0,r1(b.aux||0)]),m:this.list.map(e=>[e.id,Math.round(e.maxHp),Math.round((e.bz.rv||0)*20),r1(e.bz.ls||0),Math.round(e.bz.mo||0),e.bz.adOd>0?1:0]),g:c.light||0}},
 bzApply(m){const c=this.bz;if(!c)return;m.b.forEach((q,i)=>{const b=c.B[i];if(!b)return;b.gx=q[0];b.gz=q[1];b.gy=q[2];b.gw=q[3];b.hp=q[4];b.sm=q[5];b.aux=q[6]});for(const q of m.m){const e=this.ents.get(q[0]);if(e&&e.bz){e.maxHp=q[1];e.bz.rv=q[2]/20;e.bz.mo=q[4]||0;e.bz.adOd=q[5]?.3:0;if(e!==this.me||q[3]===0||!e.bz.ls)e.bz.ls=q[3]}}},
};
void THREE;void W;
