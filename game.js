import {rogueMethods} from './rogue.js';
import {rogue2Methods} from './rogue2.js';
import {chaos2Methods} from './chaos2.js';
import {squadMethods} from './squad.js';
import {deadMore} from './deadmore.js';
import {deadMast} from './deadmast.js';
import {deadMethods} from './deadair.js';
import {armoryMethods} from './armory.js';
import {vehReset} from './vehnav.js';
import * as THREE from 'three';
import {WEAPONS,ITEMS,RARITY,CHARS,AMMO,BAL,KILL_NAMES,mulberry32,clamp,lerp} from './data.js';
import {heroMethods,makeChefHat} from './abilities.js';
import * as W from './world.js';
import {FX} from './fx.js';
import {emoteMethods} from './emote.js';
import {joyMethods} from './joy.js';
import {repInfoMethods} from './repinfo.js';
import {wheelMethods} from './wheel.js';
import {emofilmMethods} from './emofilm.js';
import {R,HSTAND,HCROUCH,EYE,EYEC,EYES,charTex,artKey,wstat,makeWeaponModel,mat,angDiff,lerpAng,crispMat,makeBusModel} from './shared.js';
import {movementMethods} from './movement.js';
import {knockMethods} from './knock.js';
import {combatMethods} from './combat.js';
import {lootMethods,setLootMode} from './loot.js';
import {botMethods} from './bots.js';
import {netMethods} from './netsync.js';
import {structMethods} from './structures.js';
import {carMethods} from './cars.js';
import {chaosMethods} from './chaos.js';
import {stormFxMethods} from './stormfx.js';
import {twisterMethods} from './twister.js';
import {creepMethods} from './creep.js';
import {zombieMethods,fungalCause} from './zombie.js';
import {deathMethods} from './deathscreen.js';
import {weatherMethods,makeWeatherSky,weatherSchedule,weatherAt} from './weather.js';
import {SUN_VEC} from './sunvec.js';
import {Post,hdrSupported} from './post.js';
import {SkyBake} from './skybake.js';
import {mergeModel} from './bake.js';
import {tuneScene,placeWorld} from './perf.js';
import {GrassField} from './grass.js';
import {Ambient} from './ambient.js';
import {Cosmic} from './cosmic.js';
import {anticheatMethods} from './anticheat.js';
import {makePrecip,makeSheets,makeSplash} from './precip.js';
import {dry} from './wetness.js';
import {LobbyScene} from './lobbyscene.js';
import {buzz} from './touch.js';
import {replayMethods} from './replay.js';
import {dressWorld} from './dress.js';
import {Wet,bankDetails} from './wet.js';
import {floodMethods} from './flood.js';
import {finaleMethods} from './finale.js';
import {squish,emoteSquish,heldWeapon} from './squish.js';
import {busMethods} from './busin.js';
import {victoryMethods} from './victory.js';
import {deathStart,deathPose,deathFx,deathLen} from './death.js';
import {duelMethods} from './duel.js';
import {bossMethods} from './boss.js';
import {buildScenery} from './scenery.js';
import {buildFungus} from './fungus.js';
import {infectMethods} from './infect.js';
import {dynWeaponMethods} from './dynweapons.js';
import {meleeMethods} from './melee.js';
import {trapMethods,buildSporeTrapVis} from './traps.js';
import {TRAP} from './season2.js';
import {ambienceMethods} from './ambience.js';
import {riftMethods} from './rift.js';
import {dynastyMethods,dynMeleeOnly} from './dynasty.js';
import {kidMethods} from './kids.js';
import {HQ} from './surf.js';
import {makeGlider,updateGlider} from './glider.js';
import {dropMethods} from './drop.js';
import {cosGameMethods,fungalGlider,finishWeapon,drawNameplate,fxOf} from './cosmetics.js';

export const PHASES=[{wait:35,shrink:30,r:235,dmg:1},{wait:28,shrink:26,r:155,dmg:2},{wait:24,shrink:22,r:95,dmg:4},{wait:20,shrink:18,r:52,dmg:6},{wait:15,shrink:15,r:22,dmg:8},{wait:10,shrink:14,r:0,dmg:10}];

// sun shadow: a camera-following ortho shadow map, snapped to whole texels so shadows don't shimmer; resolution follows the quality preset
const SUN_DIR=SUN_VEC;   // v66: the shadows reach further and the sun direction moves. v69: resolution, distance and update rate come from the graphics settings
function updateSun(g,cam){
 const sun=g.sun,S=g.app.settings||{},r=g.renderer,maxT=r.capabilities.maxTextureSize||4096;
 const res=Math.min(S.shadowRes===undefined?2048:(S.shadowRes|0),maxT),on=res>0;
 if(sun.castShadow!==on)sun.castShadow=on;
 r.shadowMap.autoUpdate=false;   // the shadow map is drawn once per frame, at most (it used to be redrawn for every render call, and the pixel-effect mode makes two)
 if(!on)return;
 if(sun.shadow.mapSize.x!==res){sun.shadow.mapSize.set(res,res);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}g.shN=0}
 const SHADOW_R=Math.max(32,S.shadowDist||90),sc=sun.shadow.camera;
 if(sc.right!==SHADOW_R){sc.left=-SHADOW_R;sc.right=SHADOW_R;sc.top=SHADOW_R;sc.bottom=-SHADOW_R;sc.updateProjectionMatrix()}
 const ts=2*SHADOW_R/res,L=SUN_DIR,rl=Math.hypot(L.z,L.x),Rx=L.z/rl,Rz=-L.x/rl,Ux=L.y*Rz,Uy=L.z*Rx-L.x*Rz,Uz=-L.y*Rx;
 sun.shadow.normalBias=Math.max(.45,ts*4.5);
 let tx=cam.position.x,ty=cam.position.y,tz=cam.position.z;
 const pr=tx*Rx+tz*Rz,pu=tx*Ux+ty*Uy+tz*Uz,dr=Math.round(pr/ts)*ts-pr,du=Math.round(pu/ts)*ts-pu;
 tx+=Rx*dr+Ux*du;ty+=Uy*du;tz+=Rz*dr+Uz*du;
 sun.target.position.set(tx,ty,tz);sun.position.set(tx+L.x*300,ty+L.y*300,tz+L.z*300);sun.target.updateMatrixWorld();
 const rate=!g.running?24:Math.max(S.quality==='High'||S.quality==='Medium'?2:1,S.shadowRate|0||1);g.shN=(g.shN||0)+1;
 if(g.shN%rate===0||rate===1||!sun.shadow.map)r.shadowMap.needsUpdate=true}
export class Game{
 constructor(app){
  this.app=app;this.renderer=app.renderer;this.input=app.input;this.audio=app.audio;this.audio.los=W.losClear;this.hud=app.hud;
  this.scene=new THREE.Scene();this.scene.fog=new THREE.Fog('#b9dcf5',80,800);
  this.camera=new THREE.PerspectiveCamera(92,1,.08,1600);this.scene.add(this.camera);
  const sky=makeWeatherSky();sky.renderOrder=-10;sky.frustumCulled=false;this.sky=sky;this.scene.add(sky);
  this.hemi=new THREE.HemisphereLight('#dcecff','#76865c',1.3);this.scene.add(this.hemi);
  const sun=new THREE.DirectionalLight('#ffeac4',2.0);sun.position.set(200,300,120);this.scene.add(sun);this.scene.add(sun.target);this.sun=sun;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const sc=sun.shadow.camera;sc.left=-90;sc.right=90;sc.top=90;sc.bottom=-90;sc.near=1;sc.far=700;sc.updateProjectionMatrix()}sun.shadow.bias=-.0005;sun.shadow.normalBias=.5;sun.shadow.radius=1.8;
  this.vmScene=new THREE.Scene();this.vmCam=new THREE.PerspectiveCamera(58,1,.02,10);this.vmScene.add(new THREE.HemisphereLight('#fff','#778',1.4));const vs=new THREE.DirectionalLight('#fff',1.2);vs.position.set(1,2,1);this.vmScene.add(vs);
  this.fx=new FX(this.scene);this.fx.cam=this.camera;
  // rain in three depths, splashes and leaves (precip.js); weather.js drives them
  this.rainFx=makePrecip({count:4200,box:[46,30,46],yOff:5,len:1.1,width:.012,col:[.82,.88,1],alpha:.5,cover:true});this.sheetFx=makeSheets();this.splashFx=makeSplash();this.leafFx=makePrecip({count:110,box:[44,12,44],yOff:2,len:.17,width:.07,col:[.36,.52,.18],col2:[.62,.44,.18],alpha:1,cover:true,flake:true});
  for(const f of[this.rainFx,this.sheetFx,this.splashFx,this.leafFx])this.scene.add(f.mesh);this.worldBuilt=false;this.running=false;this.dynamic=new THREE.Group();this.scene.add(this.dynamic);
  this.ents=new Map();this.list=[];this.loot=new Map();this.traps=new Map();this.strikes=[];this.projs=[];this.pvis=new Map();this.outEvents=[];this.tmpV=new THREE.Vector3();
  this.view={recoilP:0,recoilY:0,kick:0,shake:0,bobT:0,eye:EYE,roll:0,fov:92,adsK:0,equipK:1,reloadK:0,sway:0,flash:0,hitK:0,burgerT:0};
  this.vfxInit();this.accum={net:0,snap:0,think:0,loot:0,hud:0,ev:0};this.kills=[];this.spectateId=-1;this.winnerId=null;
 }
 // the island is made in steps, so the loading screen can show real progress (main.js boot)
 *worldSteps(){
  if(this.worldBuilt)return;const lo=(this.app.settings||{}).quality==='Low';
  yield'Raising the island';W.buildMap();
  yield'Building towns and roads';this.world=W.buildMeshes(this.scene);
  yield'Filling the sea';this.scenery=buildScenery(this.scene,this.world.water);
  yield'Planting trees';this.fungus=buildFungus(this.scene);this.sporeTrapVis=buildSporeTrapVis(this.scene);this.decor=W.addDecor(this.scene);bankDetails();
  yield'Furnishing the houses';this.dress=dressWorld(this.scene,lo);this.wet=new Wet(this.scene,lo);
  yield'Checking the weather';W.sealStatic();this.worldBuilt=true;this.weatherMenuReset()}
 ensureWorld(){if(!this.worldBuilt){const g=this._ws||this.worldSteps();while(!g.next().done);}}
 renderMenu(dt){this.menuT=(this.menuT||0)+dt;if(this.fgK||this.fgTintV)this.fungusMenu();if(this.decor)this.decor.update(this.menuT);if(this.scenery)this.scenery.update(dt,this.menuT);if(this.fungus)this.fungus.update(dt,this.menuT,this.camera.position,null);if(this.sporeFx)this.sporeFx.update(dt,0);const cam=this.camera;if(!this.lobby3d)this.lobby3d=new LobbyScene(this);this.app.starter.hide();this.lobby3d.frame(dt);if((this.mSkyT=(this.mSkyT||0)-dt)<=0){this.mSkyT=60;this.menuSky()}else this.weatherLight(this.wx,dt);this.sky.material.uniforms.uTime.value=this.menuT;this.sky.position.copy(cam.position);updateSun(this,cam);if(this.wxFog)this.scene.fog.color.setRGB(...this.wxFog);this.lobby3d.late();if(this.worldBuilt)this.world.water.position.y=Math.sin(this.menuT*.8)*.08;this.renderWorld(cam)}
 // the world seen from the flying starter island: everything that moves in the menu, but the camera is somebody else's
 aerial(dt){this.menuT=(this.menuT||0)+dt;if(this.decor)this.decor.update(this.menuT);if(this.scenery)this.scenery.update(dt,this.menuT);if(this.wx)this.weatherLight(this.wx,dt);this.sky.material.uniforms.uTime.value=this.menuT;if(this.world)this.world.water.position.y=W.FLOOD.y+Math.sin(this.menuT*.8)*.08;this.fx.update(dt)}
 // the hour and the weather the match will start with
 weatherPreview(seed){if(seed===undefined)return;const S=weatherSchedule(seed);this.wxS=S;this.wxDr=[S.moon*90,S.windA*20,0,0];this.wx=weatherAt(S,0);this.weatherLight(this.wx,0);if(this.skyBake)this.skyBake.refresh()}
 // a human left mid-match: their team is told (team modes), then a bot takes over if they were still alive
 peerLeft(pid){const e=this.list.find(x=>x.peer===pid);if(!e)return;e.peer=undefined;
  if(this.teamMode&&e.alive)this.emit({k:'ntf',tm:e.team,c:'#ffd27a',t:`${e.name} left the match, a bot is taking over`});
  if(e.alive){e.bot=true;if(e.bz)e.bz.ready=1;this.initBot(e);e.ai.state='loot';e.name+=' (bot)'}}
 get settings(){return this.app.settings}
 get me(){return this.ents.get(this.myId)}
 cleanup(){this.cwClear();this.bzClear();this.krClear();if(this.audio)this.audio.stopEmotes();if(this.emoF)this.emoFilmEnd();
  if(this.fieldMeshes)for(const m of this.fieldMeshes.values())this.dynamic.remove(m);
  for(const e of this.list){if(e.spr)this.dynamic.remove(e.spr.group)}
  for(const l of this.loot.values())if(l.mesh)this.dynamic.remove(l.mesh);
  for(const t of this.traps.values())if(t.mesh)this.dynamic.remove(t.mesh);
  for(const p of this.pvis.values())this.dynamic.remove(p.mesh);
  this.clearStructures();this.structBar=null;
  this.finaleReset();
  if(this.busMesh){this.dynamic.remove(this.busMesh);this.busMesh=null}
  this.stormClear();
  if(this.vmModel){this.vmScene.remove(this.vmModel);this.vmModel=null}
  this.vfxCleanup();
  this.ents.clear();this.list=[];this.loot.clear();this.traps.clear();this.strikes=[];this.projs=[];this.pvis.clear();this.outEvents=[];
 }
 start(cfg){
  this.mLater=[];  this.leaveReset();if(this.lobby3d)this.lobby3d.show(false);this.role=cfg.role;this.net=cfg.net;this.myId=cfg.myId;this.seed=cfg.seed;this.diff=cfg.diff||'Normal';this.run=cfg.run||'normal';
  this.botDmg={Easy:.7,Normal:1,Hard:1.12}[this.diff]||1;
  this.ensureWorld();this.camera.fov=this.settings.fov;
  const rng=mulberry32(this.seed);this.rng=rng;
  const ang=rng()*Math.PI*2,off=(rng()-.5)*160;
  this.bus={dx:Math.cos(ang),dz:Math.sin(ang),speed:46,len:900,t:0,off,pos:new THREE.Vector3(),y:215};
  this.bus.sx=-this.bus.dx*450-this.bus.dz*off;this.bus.sz=-this.bus.dz*450+this.bus.dx*off;
  this.busPos(0);
  {const bm=makeBusModel();this.busMesh=bm.group;this.busProp=bm.prop;this.dynamic.add(this.busMesh)}
  this.gm=cfg.gm||'br';setLootMode(this.gm);dynMeleeOnly(this.gm==='melee');
  for(const info of cfg.ents)this.makeEnt(info);
  this.t=0;this.tokensPaid=false;this.deathT=0;this.recBuf=[];this.recShots=[];this.replay=null;this.state='bus';this.winnerId=null;this.spectateId=-1;this.over=false;this.kills=[];this.nextLootId=1000000;this.nextProjId=1;this.nextTrapId=1;
  this.storm={phase:-1,state:'idle',t:25,cx:0,cz:0,r:480,ocx:0,ocz:0,or:480,tcx:0,tcz:0,tr:480,dmg:0};
  this.supplyT=45;this.supplies=[];
  const crew=this.gm==='crew'||this.gm==='rush';if(!crew)this.genLoot(mulberry32(this.seed+99));this.setupFields();this.resetSporeTraps();this.fungusReset&&this.fungusReset();this.gm=cfg.gm||'br';this.riftReset&&this.riftReset();
  if(!crew)this.initStormMesh();
  // cars: the host places them on the roads, guests wait for the snapshot
  this.clearCars();if(this.role!=='client'&&!crew)this.seedCars(12);
  // the storm tint (embers, fog) belongs to the last match: start the new one clear
  this.fx.stormy=false;this.fx.stormK=0;
  // game mode and weather: Chaos Rising timers, lightning, rain, fog, night and flare lights
  this.gm=cfg.gm||'br';this.chaosSetup();this.floodSetup();vehReset();this.armoryReset();this.drSetup();this.squadSetup();this.rgSetup();this.xReset();this.rideSetup();this.krSetup();
  this.me.pos.copy(this.bus.pos);
  this.view.recoilP=this.view.recoilY=0;this.running=true;this.audio.mode='game';
  const me=this.me;me.yaw=Math.atan2(-this.bus.dx,-this.bus.dz);
  this.cwSetup();   // v123: the ship, when the mode is Pixel Panic
  this.bzSetup();   // v133: the arenas of Boss Rush
  this.hud.onStart(this);
 }
 busPos(t){const b=this.bus;b.pos.set(b.sx+b.dx*b.speed*t,b.y,b.sz+b.dz*b.speed*t)}
 makeEnt(info){
  const c=CHARS.find(c=>c.id===info.char)||CHARS[0];
  const e={id:info.id,name:info.name,char:c.id,cdef:c,bot:!!info.bot,peer:info.peer,acctU:info.u||'',local:info.id===this.myId,cos:info.cos||{},
   pos:new THREE.Vector3(),vel:new THREE.Vector3(),rpos:new THREE.Vector3(),yaw:0,pitch:0,hp:this.gm==='melee'?150:c.hp,maxHp:this.gm==='melee'?150:c.hp,sh:0,ts:0,tsT:0,alive:true,kills:0,place:0,
   grounded:false,crouch:false,sliding:false,sprinting:false,slideT:0,swim:false,drop:'bus',flags:0,car:-1,seat:-1,
   inv:[{k:'w',w:0,r:0,mag:0},null,null,null,null,null],cur:0,ammo:{light:0,med:0,shells:0,heavy:0,rockets:0},
   fireCd:0,reload:0,equipT:0,use:null,stun:0,slip:0,dance:0,dazed:0,eatT:0,auraT:0,buffT:0,cd:[0,0,0],dash:null,grap:null,slamming:false,
   hitT:0,shootT:0,landT:0,walkT:0,lastHit:-99,lastBy:-1,padCd:0,airCap:0,wi:-1,bloom:0,deadT:0,spawnT:0,
   cloakT:0,coldT:0,slowT:0,cookT:0,energyT:0,spicyT:0,jetFuel:0,slowK:.4,coldUntil:0,noCloakUntil:0,slipImm:0,abNext:[0,0,0],anim:'',animT:0,animDur:0,foodBag:null,team:info.team!==undefined?info.team:info.id,
   tgt:{x:0,y:0,z:0,yaw:0,pitch:0},jumpHeld:false,prevFire:false,prevCrouch:false,prevJump:false};
  e.pos.copy(this.bus.pos);e.rpos.copy(e.pos);
  if(c.id==='jay')e.foodBag=this.shuffledFoods();
  this.ents.set(e.id,e);this.list.push(e);this.makeSprite(e);
  if(e.bot)this.initBot(e,info);
  return e}
 // ---------- sprites
 makeSprite(e){
  const g=new THREE.Group();const bb=new THREE.Group();g.add(bb);const pivot=new THREE.Group();bb.add(pivot);
  const geo=new THREE.PlaneGeometry(2.1,2.1,2,8);const m=crispMat(charTex(artKey(e.char,e.cos),'front'));
  const plane=new THREE.Mesh(geo,m);plane.position.y=.88;plane.layers.set(1);pivot.add(plane);
  const sh=new THREE.Mesh(new THREE.CircleGeometry(.7,16),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.32,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.05;g.add(sh);
  const wg=new THREE.Group();g.add(wg);
  let hat=null;if(e.char==='jay'&&artKey(e.char,e.cos)==='jay'){hat=makeChefHat();hat.position.y=1.95;pivot.add(hat)}
  const aura=new THREE.Mesh(new THREE.SphereGeometry(1.25,16,12),new THREE.MeshBasicMaterial({color:'#6ec6ff',transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false}));aura.position.y=1;aura.visible=false;g.add(aura);
  const cv=document.createElement('canvas');cv.width=256;cv.height=64;const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  const nmat=crispMat(tex);const name=new THREE.Mesh(new THREE.PlaneGeometry(1,1),nmat);name.scale.set(2.8,.7,1);name.position.y=2.45;name.layers.set(1);bb.add(name);
  const fxg=fxOf(e.cos).gl;const glider=makeGlider((CHARS.find(c=>c.id===e.char)||{}).color||'#6ec6ff',fxg||'default');glider.visible=false;g.add(glider);
  e.spr={group:g,bb,pivot,plane,mat:m,nmat,shadow:sh,wg,aura,name,cv,tex,hat,glider,gK:0,cloakK:0,view:'front',wKey:-1,wModel:null,hpKey:-1,flip:1};
  this.dynamic.add(g);this.attachCosSprite(e);this.drawName(e,true)}
 drawName(e,force){
  const s=e.spr;const key=Math.round(e.hp/5)*1000+Math.round(e.sh/5)+(e.ts>0?7:0);if(!force&&key===s.hpKey)return;s.hpKey=key;
  const c=s.cv.getContext('2d');c.clearRect(0,0,256,64);if(fxOf(e.cos).fr)drawNameplate(c,fxOf(e.cos).fr);c.font='bold 24px Arial Black, Arial';c.textAlign='center';c.lineWidth=5;c.strokeStyle='rgba(0,0,0,.8)';c.strokeText(e.name,128,24);c.fillStyle=e.cos.nameColor||'#fff';c.fillText(e.name,128,24);
  c.fillStyle='rgba(0,0,0,.65)';c.fillRect(40,34,176,10);c.fillStyle='#4cd964';c.fillRect(41,35,174*clamp(e.hp/e.maxHp,0,1),8);
  if(e.sh>0||e.ts>0){c.fillStyle='#3db8ff';c.fillRect(41,46,174*clamp((e.sh+e.ts)/100,0,1),5)}
  s.tex.needsUpdate=true}
 updateSprite(e,dt,cam){
  const s=e.spr;const spectating=!this.me.alive;const camTarget=this.viewEnt();
  // someone sitting in a car is hidden (the car is what you see); they reappear when they step out
  const vis=(e.alive||e.deadT<deathLen(e)&&!e.hide5)&&e.drop!=='bus'&&!(e.hid>=0)&&!(e.cwV>=0)&&!(e.car>=0&&!(this.cars&&this.cars.get(e.car)&&this.cars.get(e.car).spec.boat))&&!(e===camTarget&&!this.replay&&this.fpv&&(this.tpK||0)<.05);
  s.group.visible=vis;if(!vis)return;
  const P=e.rpos;s.group.position.copy(P);
  {const gl=s.glider,gliding=e.drop==='glide';s.gK=gliding?Math.min(1,(s.gK||0)+dt*4):0;gl.visible=gliding;
   if(gliding){const k=Math.max(.05,s.gK);gl.scale.set(k,k,k);gl.rotation.y=e.yaw;
    const cs=Math.cos(e.yaw),sn=Math.sin(e.yaw);updateGlider(gl,dt,{dive:!!e.dive,lat:e.vel.x*cs-e.vel.z*sn,t:this.t+e.id})}}
  const dx=cam.x-P.x,dz=cam.z-P.z,dl=Math.hypot(dx,dz)||1;const nx=dx/dl,nz=dz/dl;
  s.bb.rotation.y=Math.atan2(dx,dz);
  const fx=-Math.sin(e.yaw),fz=-Math.cos(e.yaw);const dot=fx*nx+fz*nz;
  const view=dot>.55?'front':dot<-.55?'back':'side';
  if(e.emote&&e.emote.tex){if(s.mat.map!==e.emote.tex){s.mat.map=e.emote.tex;s.mat.needsUpdate=true}}
  else if(view!==s.view){s.view=view;s.mat.map=charTex(artKey(e.char,e.cos),view);s.mat.needsUpdate=true}
  const rx=nz,rz=-nx;const faceRight=fx*rx+fz*rz>=0;
  let flip=view==='side'?(faceRight?1:-1):1;
  // animation
  // v94: the body is a soft spring (squish.js)
  const J=squish(e,s,dt,{rx,rz,flip,view,t:this.t});
  let dpx=J.px||0,bob=0,tilt=0,sx=J.sx,sy=J.sy,rz2=J.rz,py=J.py;
  if(e.landT>0)e.landT-=dt;
  if(e.slip>0){rz2+=this.t*14;py=.25}
  if(e.shootT>0)e.shootT-=dt;
  if(e.punch>0)e.punch=Math.max(0,e.punch-dt*7);
  if(e.hitT>0){e.hitT-=dt;if(e.hitT>.09)s.mat.color.setRGB(2.2,2.2,2.2);else s.mat.color.setRGB(1.5,.45,.45)}else if(e.slowT>0)s.mat.color.setRGB(.7,.9,1.35);else if(e.panic>.05&&e.alive){const k=e.panic;s.mat.color.setRGB(1-.42*k,1-.16*k,1+.12*k)}else if(e.under)s.mat.color.setRGB(.72,.92,1.02);else if(e.infN>0&&e.alive){const k=Math.min(4,e.infN)*.07;s.mat.color.setRGB(1-k*1.2,1,1-k*.9)}else s.mat.color.setRGB(1,1,1);
  if(e.char==='chillguy'){let gr=0,gg=0,gb=0;if(e.hitT>.09){gr=gg=gb=.7}else if(e.hitT>0){gr=.5}if(e.coldT>0){gg+=.12;gb+=.22}if(e.slowT>0){gg+=.1;gb+=.2}s.mat.glow.setRGB(gr,gg,gb)}
  if(!e.alive){e.deadT+=dt;if(!e.dk)deathStart(this,e,null,{w:-9});const D=deathPose(e.dk,e.deadT);sx=D.sx;sy=D.sy;py=D.py;rz2=D.rz;dpx=D.px;J.bend*=.3;J.bulge=0;s.wasDead=true;s.group.position.x+=D.ox;s.group.position.y+=D.oy;s.group.position.z+=D.oz;s.mat.dissolve(D.dis,D.cut,e.dk.col);s.mat.dis=D.dis;if(D.blue>0)s.mat.color.setRGB(1-.5*D.blue,1-.25*D.blue,1);if(D.fl>0)s.mat.color.setRGB(1+D.fl*2.4,1+D.fl*2.4,1+D.fl*2.4);deathFx(this,e,e.deadT,dl<120)}
  else{s.mat.opacity=1;if(s.wasDead){s.wasDead=false;s.mat.dissolve(0,0)}s.wasKn=!!e.knocked;if(e.knocked){if(this.cw&&this.cwGhost(e)){s.mat.opacity=.55+.1*Math.sin(this.t*3+e.id);s.mat.color.setRGB(.8,1.05,1.4);rz2+=Math.sin(this.t*2.1+e.id)*.09}else rz2=(flip>0?-1:1)*1.45}}
  // ragdoll: someone thrown by a car tumbles through the air, and settles upright (to a whole turn) when they land
  if(e.ragT>0){e.ragT-=dt;e.ragA=(e.ragA||0)+(e.ragW||10)*dt}
  else if(e.ragA){const tg=Math.round(e.ragA/6.2832)*6.2832;e.ragA+=(tg-e.ragA)*Math.min(1,dt*6);if(Math.abs(e.ragA-tg)<.01)e.ragA=0}
  if(e.ragA)rz2+=e.ragA;
  if(this.over&&!this.replay&&e.id===this.winnerId){const em=e.cos.emote||0;const t=this.t*(em===0?5:em===1?3:4);if(em===0){flip*=Math.cos(t)}else if(em===1){py=Math.abs(Math.sin(t*2))*1.1;rz2=Math.sin(t*2)*.15}else{rz2=(t*2)%6.283;py=.5+Math.sin(t)*.2}}
  // ---- hero ability animations
  if(e.animT>0){e.animT=Math.max(0,e.animT-dt);const k=1-e.animT/(e.animDur||.35);
   if(e.anim==='pan'){if(k<.4){const w=k/.4;rz2+=-.35*w*flip;sy*=1+.06*w}else{const w=(k-.4)/.6;rz2+=lerp(.35,0,w)*flip;sx*=1+.25*(1-w)}}
   else if(e.anim==='food'){if(k<.3){sy*=1-.2*(k/.3)}else{const w=(k-.3)/.7,sn=Math.sin(w*Math.PI);py+=sn*.35;sy*=1+.15*sn;rz2+=Math.sin(w*18)*.22*(1-w)}}
   else if(e.anim==='strike'){sx*=1.4;sy*=.82;rz2+=-.45*flip}}
  if(this.finPulse>.02&&e.alive){sy*=1+.14*this.finPulse;sx*=1-.08*this.finPulse}   // everyone bounces to the finale song
  if(e.cookT>0){py+=Math.abs(Math.sin(this.t*26))*.12;rz2+=Math.sin(this.t*13)*.1;sx*=1+Math.sin(this.t*26)*.03}
  if(s.hat)s.hat.visible=e.cookT>0;
  // ---- cloak (Chill Guy): others see nothing but a faint shimmer when close; a spectated Chill Guy is shown as a ghost
  {const cl=e.cloakT>0;if(s.wasCl===undefined)s.wasCl=cl;
   if(cl!==s.wasCl){s.wasCl=cl;if(!cl){this.fx.ring(P,2.2,'#9be0ff',.3);this.fx.burst(P.x,P.y+1,P.z,18,4,'#bff4ff',.5,-1)}}
   s.cloakK=lerp(s.cloakK||0,cl?1:0,1-Math.exp(-12*dt));
   if(s.cloakK>.01&&e.alive){const near=clamp((BAL.chill.disappear.shimmerRange-dl)/BAL.chill.disappear.shimmerRange,0,1),base=e===camTarget?.4:0;s.mat.opacity=1-s.cloakK*(1-Math.max(base,near*.3*(.65+.35*Math.sin(this.t*11))))}
   s.plane.visible=s.mat.opacity>.02;
   if(dl<60&&e.alive){s.fxT=(s.fxT||0)-dt;if(s.fxT<=0){s.fxT=.07;const rr=Math.random;
    if(e.coldT>0)this.fx.emit(P.x+(rr()-.5),P.y+.4+rr()*1.4,P.z+(rr()-.5),0,.8,0,'#bff4ff',.6,0,.2,-.5,.5);
    if(e.slowT>0)this.fx.emit(P.x+(rr()-.5),P.y+.1+rr()*.6,P.z+(rr()-.5),0,.3,0,'#7fe0ff',.5,0,.18,-.5,.6);
    if(e.cookT>0)this.fx.puff(P.x+(rr()-.5)*.6,P.y+1.9,P.z+(rr()-.5)*.6,0,1.2,0,'#ffffff',.8,.5,1.6,.5,0,.8)}}}
  const EA=e.emote&&e.spr?this.emoteAnim(e,s):null;if(EA){emoteSquish(s,EA,dt);py+=EA.py;rz2+=EA.rz;sx*=EA.sx;sy*=EA.sy;s.pivot.position.x=EA.px}else s.pivot.position.x=dpx;
  s.pivot.position.y=bob+py;s.pivot.rotation.z=rz2+tilt;s.pivot.scale.set(sx*flip,sy,1);s.mat.jelly(J.bend*(flip<0?-1:1),J.bulge);{const hx=J.bend*(flip<0?-1:1)*.8;if(s.cosHat){s.cosHat.position.x=hx;s.cosHat.rotation.z=-hx*.9}if(s.hat){s.hat.position.x=hx;s.hat.rotation.z=-hx*.9}}if(s.cosG)this.updateCosSprite(e,s,view,dt);
  // aura / buffs
  const aOn=(e.flags&512)||(e.flags&1024)||e.coldT>0;s.aura.visible=!!aOn&&e.alive&&!(s.cloakK>.5);if(aOn){s.aura.material.color.set(e.coldT>0?'#7fe0ff':(e.flags&512)?'#5ab8ff':'#ffd84a');s.aura.scale.setScalar(1+Math.sin(this.t*10)*.06)}
  // weapon
  const wi=e.wi;if(wi!==s.wKey){s.wKey=wi;if(s.wModel)s.wg.remove(s.wModel);s.wModel=null;if(wi>=0){const w=Math.floor(wi/10),r=wi%10;{const F=fxOf(e.cos);s.wModel=mergeModel(finishWeapon(makeWeaponModel(w,r),w,e.cos),'w'+wi+(F.wa||'')+'|'+(F.wb||'')+'|'+(F.wr||''))};s.wModel.scale.setScalar(.85);s.wModel.position.set(.36,.0,-.12);s.wg.add(s.wModel)}}
  s.wg.visible=e.alive&&e.drop!=='free'&&(dx*dx+dz*dz<16000||e===camTarget)&&!(s.cloakK>.5&&e!==camTarget);s.wg.position.set(0,1.1+(e.crouch?-.3:0)+(e.sliding?-.35:0),0);s.wg.rotation.set(e.pitch,e.yaw,0,'YXZ');heldWeapon(e,s,dt);
  const nd=Math.hypot(dx,dz);s.name.visible=e.alive&&!this.replay&&nd<48&&e!==camTarget&&!(s.cloakK>.3);if(s.name.visible)this.drawName(e)
  const ss=clamp(1.1+nd*.012,1,2.2);s.name.scale.set(2.8*ss,.7*ss,1);
  s.shadow.visible=(e.grounded||!!e.drop===false)&&!(s.cloakK>.5);
  s.shadow.position.y=(e.alive?0:-(s.group.position.y-P.y))+(this.cw||this.bz?500:W.H(P.x,P.z))-P.y+.06;s.shadow.material.opacity=.32*(e.alive?1:1-Math.min(1,s.mat.dis||0));
 }
 // what the camera follows: you, your zombie (until you pick a player to watch), or the player you are spectating
 viewEnt(){const me=this.me;if(me&&me.alive)return me;if(this.zProxy&&!this.zSpec)return this.zProxy;let t=this.ents.get(this.spectateId);if(!t||!t.alive||t===me){t=this.list.find(e=>e.alive&&e!==me);if(t)this.spectateId=t.id;else if(this.zProxy){this.zSpec=false;return this.zProxy}}return t||me}
 get fpv(){const me=this.me;return me&&me.alive}
 aliveCount(){let n=0;for(const e of this.list)if(e.alive)n++;return n}
 // ---------- events
 emit(ev,to){
  if(this.role==='client')return;
  if(to!==undefined&&to!==null){const e=this.ents.get(to);if(e&&e.peer!==undefined&&e.id!==this.myId){this.net.send(e.peer,{t:'ev',e:[ev]});return}if(e&&e.bot){if(ev.k==='st')this.applyStatusLocal(e,ev);return}this.handleEvent(ev);return}
  if((ev.k==='sh'||ev.k==='ex')&&this.botHear){this.botHear(ev);if(this.dr)this.drHear(ev)}
  this.handleEvent(ev);this.outEvents.push(ev)}
 handleEvent(ev){if(ev.k==='cw'){this.onCw(ev);return}if(ev.k==='bz'){this.onBz(ev);return}
  const me=this.me;const fx=this.fx,au=this.audio;
  try{this.app.achEv(ev,this)}catch(e){}   // v83: achievements
  switch(ev.k){
   case'mv':this.meleeSeen(ev);break;case'duel':this.duelBegin(ev);break;case'dfin':this.duelToFin(ev);break;
   case'sh':{this.recordShot(ev);if(this.role==='client'&&ev.i===this.myId)break;const o=new THREE.Vector3(...ev.o);const sh=this.ents.get(ev.i);if(sh){sh.shootT=.12}
    if(ev.w>=0){const d=WEAPONS[ev.w];const sn=d.snd?d.snd:d.quiet?'quiet':d.laser?'laser':d.melee?'melee':d.t==='ar'?'ar':d.t==='smg'?'smg':d.t==='sg'?'sg':d.t==='sn'?'sn':d.t==='pi'?'pi':d.t==='ex'?'launch':'fun';au.play(sn,o,sn==='quiet'?.8:1);
     const col=d.tc||d.laser&&'#ff3dff'||(d.t==='sn'?'#cfe8ff':'#ffe9a0');if(ev.e)for(const p of ev.e){fx.tracer(o,new THREE.Vector3(...p),col,d.laser?.06:.035)}
     fx.burst(o.x,o.y,o.z,3,3,'#ffd070',.12)}
    else if(ev.e)for(const p of ev.e)fx.tracer(o,new THREE.Vector3(...p),'#ddd',.05,.25);
    if(ev.im)for(const p of ev.im){fx.spark(p[0],p[1],p[2],p[3],p[4],p[5],ev.w>=0&&WEAPONS[ev.w].laser?'#ff6bff':'#ffd070')}
    break}
   case'hit':{const t=this.ents.get(ev.t);if(!t)break;this.xEvent(ev);t.hitT=.16;t.punch=1;t.hurtAt=this.t;
    {const c=ev.h?'#ffd23d':ev.sh&&!ev.hp?'#5ac8ff':'#ff5a4a';fx.burst(ev.x,ev.y,ev.z,ev.h?16:10,ev.h?7:5,c,.35,10);fx.burst(ev.x,ev.y,ev.z,6,4,'#ffffff',.2,6);
     if(ev.h)fx.ring(new THREE.Vector3(ev.x,ev.y-.05,ev.z),1.1,'#ffd23d',.3);if(ev.sh&&ev.hp)fx.burst(ev.x,ev.y,ev.z,10,6,'#5ac8ff',.4,6)}
    if(ev.by===this.myId&&ev.t!==this.myId){buzz(this.app,ev.h?22:10);this.me.dmgDealt=(this.me.dmgDealt||0)+(ev.d||0);this.hud.hitmarker(false,!!ev.h,ev.sh&&!ev.hp);if(ev.h){this.hud.critPop();this.view.shake=Math.min(1,this.view.shake+.16)}else this.view.shake=Math.min(1,this.view.shake+.07);au.play(ev.h?'head':'hit');if(this.settings.dmgNumbers)this.hud.dmgNumber(new THREE.Vector3(ev.x,ev.y,ev.z),ev.d,!!ev.h,this)}
    if(ev.t===this.myId){buzz(this.app,35);this.hud.flashDamage(ev.by>=0&&this.ents.get(ev.by)?this.ents.get(ev.by).pos:null,this);au.play('hurt');this.view.shake=Math.min(1,this.view.shake+Math.min(.6,ev.d/60));if(me.use){me.use=null;this.hud.toast('Interrupted',"#ff7a7a")}}
    break}
   case'kill':{const v=this.ents.get(ev.v),b=ev.by>=0?this.ents.get(ev.by):null;this.xEvent(ev);
    if(v){v.alive=false;v.hp=0;v.deadT=0;v.deadAt=this.t;this.lastDead=v;this.lastKill={v,b,w:ev.w,t:this.t};v.hide5=false;deathStart(this,v,b,ev);if(b&&b!==v)this.elimFx(v,b)}
    this.hud.killfeed({code:ev.w,head:!!ev.h,mine:ev.by===this.myId,died:ev.v===this.myId,
     killer:ev.by>=0?(b?{name:b.name,col:b.cdef&&b.cdef.color,me:ev.by===this.myId}:{gone:true}):null,
     victim:{name:v?v.name:'Player',col:v&&v.cdef?v.cdef.color:null,me:ev.v===this.myId}});
    if(ev.by===this.myId&&ev.v!==this.myId){buzz(this.app,[30,40,60]);this.hud.hitmarker(true,false);au.play('kill');this.hud.toast('Eliminated '+(v?v.name:''),'#ffd23d')}
    if(ev.v===this.myId){this.onMeDead(ev)}
    if(v&&v.spr)au.play('hurt',v.pos,.8);
    break}
   case'ex':{const p=new THREE.Vector3(ev.x,ev.y,ev.z);fx.explosion(p,ev.r,ev.c||'#ff9a3c');au.play('expl',p,1.4);const cam=this.camera.position;const d=cam.distanceTo(p);this.view.shake=Math.min(1.2,this.view.shake+clamp(1.4-d/45,0,1.2));break}
   case'emo':{const en=this.ents.get(ev.i);if(en){if(ev.on)this.applyEmote(en,ev.id,ev.s);else this.clearEmote(en)}break}
   case'lt+':this.addLootObj(ev.l,true);break;
   case'lt-':this.removeLoot(ev.id);break;
   case'strap':this.onTrapBurst(ev);break;
   case'strapfx':if(me)me.sporeT=TRAP.overlay;break;
   case'infT':{const e=this.ents.get(ev.i);if(e)e.infEnd=this.t+ev.t;break}
   case'inf':{const e=this.ents.get(ev.i);if(e){const prev=e.infN|0;e.infN=ev.n;if(ev.n===0)e.infEnd=0;
    // v53: tell the player what infected them, so it never feels random
    if(e.local&&prev===0&&ev.n>0&&e.alive&&(ev.y||(ev.w<0&&KILL_NAMES[ev.w])))this.hud.toast(ev.y||('Infected: '+KILL_NAMES[ev.w]),'#9bff6a')}break}
   case'cho':{if(ev.id>=900000&&this.riftChestsDone)this.riftChestsDone.add(ev.id);const l=this.loot.get(ev.id);if(l){l.opened=true;if(l.mesh){this.dynamic.remove(l.mesh);l.mesh=null}if(l.pod){au.play('pod',new THREE.Vector3(l.x,l.y,l.z));fx.burst(l.x,l.y+.6,l.z,34,5,'#9bff78',.9,2);fx.burst(l.x,l.y+.6,l.z,20,4,'#c58bff',.8,2);for(let i=0;i<6;i++)fx.puff(l.x,l.y+.5,l.z,(Math.random()-.5)*2,.6+Math.random(),(Math.random()-.5)*2,Math.random()<.5?'#a8ff7a':'#c9a8ff',1.2,1,1.6,.5,-.1,1)}else if(l.imp){au.play('chest',new THREE.Vector3(l.x,l.y,l.z));fx.burst(l.x,l.y+.6,l.z,36,6,'#ffd23d',.9,6);fx.burst(l.x,l.y+.6,l.z,22,5,'#ff5a3a',.9,4);for(let i=0;i<5;i++)fx.puff(l.x,l.y+.5,l.z,(Math.random()-.5)*2,.6+Math.random(),(Math.random()-.5)*2,i%2?'#ffd23d':'#e0322a',1.2,1,1.6,.5,-.1,1)}else{au.play('chest',new THREE.Vector3(l.x,l.y,l.z));fx.burst(l.x,l.y+.6,l.z,30,5,'#ffd23d',.8,6)}}this.loot.delete(ev.id);break}
   case'strk':{const r=new THREE.Mesh(new THREE.RingGeometry(4.6,5.3,40),new THREE.MeshBasicMaterial({color:'#ff4d3d',transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.set(ev.x,W.H(ev.x,ev.z)+.15,ev.z);this.dynamic.add(r);au.play('click',new THREE.Vector3(ev.x,W.H(ev.x,ev.z),ev.z));setTimeout(()=>this.dynamic.remove(r),(ev.t||2.5)*1000);break}
   case'pjv':{const p=this.pvis.get(ev.id);if(p){p.x=ev.x;p.y=ev.y;p.z=ev.z;p.vx=ev.vx;p.vy=ev.vy;p.vz=ev.vz}break}
   case'dz':fx.tracer(new THREE.Vector3(ev.x1,ev.y1,ev.z1),new THREE.Vector3(ev.x2,ev.y2,ev.z2),'#7fe9ff',.05,.18);break;
   case'tp+':this.addTrapVis(ev);break;
   case'tp-':{const t=this.traps.get(ev.id);if(t){if(t.mesh)this.dynamic.remove(t.mesh);this.traps.delete(ev.id)}break}
   case'pj':this.addProjVis(ev);break;
   case'pjx':{const p=this.pvis.get(ev.id);if(p){this.dynamic.remove(p.mesh);this.pvis.delete(ev.id)}break}
   case'st':if(me&&(ev.i===undefined||ev.i===this.myId))this.applyStatusLocal(me,ev);break;
   case'grant':if(me)this.applyGrantLocal(me,ev.g);break;
   case'slam':{const p=new THREE.Vector3(ev.x,ev.y,ev.z);fx.ring(p,10,'#6ec6ff',.55);fx.ring(p,5,'#fff',.4);fx.burst(p.x,p.y+.3,p.z,60,16,'#6ec6ff',.6,0,.3);au.play('slam',p,1.2);this.view.shake=Math.min(1,this.view.shake+clamp(1-p.distanceTo(this.camera.position)/40,0,.8));break}
   case'burst':{const p=new THREE.Vector3(ev.x,ev.y+1,ev.z);fx.ring(p.clone().setY(ev.y),4.5,'#9be0ff',.35);fx.burst(p.x,p.y,p.z,40,10,'#6ec6ff',.5);au.play('ab',p);break}
   case'bite':{const t=this.ents.get(ev.t);if(t){fx.burst(t.pos.x,t.pos.y+1.2,t.pos.z,25,6,'#ff4a4a',.5,8);au.play('bite',t.pos)}break}
   case'chaos':this.onChaos(ev);break;
   case'fld':this.onFlood(ev);break;
   case'flare':this.onFlare(ev);break;
   case'bolt':this.onBolt(ev);break;
   case'storm':this.hud.announce(ev.m);au.play('storm');break;
   case'sd':{this.hud.announce('Supply drop incoming!','#ffd23d');au.play('drop');this.supplies.push({id:ev.id,x:ev.x,z:ev.z,t0:this.t,y0:ev.y0,landed:false});this.hud.markSupply(this.supplies);break}
   case'bp':case'bh':case'bx':case'bcol':case'mats':case'hv':case'dec':case'ph':case'px':case'gain':this.onBuildEvent(ev);break;
   case'ntf':if(this.me&&(ev.tm===undefined||ev.tm===this.me.team))this.hud.toast(ev.t,ev.c);break;
   case'rb':if(ev.v===this.myId)this.onMeRebooted(ev);break;
   case'end':this.onEnd(ev);break;
   case'snd':au.play(ev.n,ev.p?new THREE.Vector3(...ev.p):null,ev.g||1);break;
   case'quip':break;
   case'vfx':this.vfx(ev);break;
   case'zn+':this.addZoneVis(ev);break;
   case'ftn':this.hud.toast(ev.m,'#ffd23d');break;
   case'zn-':this.removeZoneVis(ev.id);break;
   case'pn+':this.addPanVis(ev);break;
   case'pn~':this.turnPanVis(ev);break;
   case'pn-':this.removePanVis(ev);break;
   case'heal':this.healFx(ev);break;
   case'kfx':case'zsp':case'zb':case'zbh':case'za':case'zfx':case'zs+':case'zh':case'zd':this.onZombieEvent(ev);break;
   case'mn+':this.addMineVis(ev);break;
   case'mn-':this.removeMineVis(ev);break;
   case'rg':this.rgEvent(ev);break;case'ch2':this.onCh2(ev);break;
   case'kr':this.krEvent(ev);break;
   case'sq':this.squadEvent(ev);break;
   case'dra':case'drj':case'drh':case'drs':case'drd':case'drg':case'drf':case'drw':case'drx':case'drq':case'drv':case'dre':case'drb':case'drm':case'drn':this.drEvent(ev);break;
  }
 }
 onMeRebooted(ev){if(this.dr)this.dr.melt=0;
  const me=this.me;me.alive=true;me.knocked=false;me.deadT=0;this.dmgIn=[];
  if(this.role==='client'){me.pos.set(ev.x,ev.y,ev.z);me.rpos.copy(me.pos);me.vel.set(0,0,0)}
  this.endReplay();this.spectateId=-1;this.zSpec=false;this.hud.hideElim();this.hud.elimShown=false;this.app.showCursor(false);this.app.lock();
 }
 onMeDead(ev){
  this.deadEv=ev;  const me=this.me;me.alive=false;const killer=this.ents.get(ev.by);this.spectateId=killer&&killer.alive?killer.id:-1;this.zSpec=false;this.specYaw=0;this.specPitch=.35;this.specIdle=0;this.audio.play('lose');
  const place=ev.p||me.place;me.place=place;this.hud.showElim(place,killer?killer.name:(KILL_NAMES[ev.w]||ev.w||'the storm'),me.kills,this,this.killHow(ev,killer),killer);this.deathT=this.t;this.awardTokens(false);
  if(this.rumble&&!this.over){this.hud.pendingElim.at=performance.now()+1e8;this.rbBack=this.t+5}
  else if(fungalCause(ev.w,this.gm)&&!this.over){this.hud.pendingElim.at=performance.now()+1e8;this.zWait=true}   // you will rise as a zombie: no replay, and the elimination card waits
  else if(this.dr){const q=[-50,-51,-52,-53,-56,-57,-58,-59,-60,-65,-71].indexOf(ev.w);this.app.profile.deadBy=q>=0?q:-1;this.app.saveProfile();if(this.dr.melt)this.hud.pendingElim.at=performance.now()+3900;else if(q>=0)this.drCaught(q)}else if(!this.dr)this.startReplay(killer,me,ev.w<0?KILL_NAMES[ev.w]||'':this.killHow(ev,killer))}
 onEnd(ev){
  if(this.over)return;if(this.vicShow&&this.vicShow.id==='dd_caught')this.vicStop(true);this.joyWin(ev.tm);this.over=true;this.winnerId=ev.win;const w=this.ents.get(ev.win);this.overT=this.t;
  const mine=this.esWon(ev);if(ev.et&&!mine&&this.me.alive)this.me.place=ev.et.length+1;this.awardTokens(mine);
  const run0=()=>this.running,fin=()=>{if(run0()&&!this.hlPlay(show))show()};const show=()=>{if(mine){this.audio.play('win');this.hud.showVictory(this)}else this.hud.announce(ev.esc?'They got away without you':(w?w.name:'Nobody')+' wins!','#ffd23d');this.hud.onEnd(this,ev)};
  if(this.finaleEnd(ev,fin))return;
  // v104: the winner's victory scene plays in every mode, also when there was no Final Five before it
  const run=this.t0id=(this.t0id||0)+1,won=w?[w,...this.list.filter(e=>e!==w&&e.alive&&(ev.esc?ev.esc.includes(e.id):e.team===w.team))]:[];setTimeout(()=>{if(run!==this.t0id||!this.running)return;if(this.replay)this.endReplay();const next=()=>{if(run!==this.t0id||!this.running)return;if(!this.victoryStart(w,won,fin))fin()};if(this.dr||this.rumble||!this.finishFilm(next))next()},this.dr?4300:900)}
 // ---------- main update
 update(dt){
  if(!this.running)return;const real=Math.min(dt,.05);dt=this.krSlow(this.finaleSlow(real));this.t+=dt;if(this.cw){this.cwUpdate(dt);return}if(this.bz){this.bzUpdate(dt);return}this.emoteInput(real);this.rollInput();
  const me=this.me;
  this.updateBus(dt);this.updateDropPreview(dt);if(this.decor)this.decor.update(this.t);if(this.scenery)this.scenery.update(dt,this.t);if(this.wet)this.wet.update(dt,this.camera.position,this.fx,(n,p,v)=>this.audio.play(n,p,v));if(this.fungus)this.fungus.update(dt,this.t,this.camera.position,this.fx);
  if(me.alive)this.updateLocal(dt);else this.updateSpectate(dt);
  try{this.app.achTick(this,dt)}catch(e){}
  if(this.role!=='client'){
   this.updateCars(dt);this.updateChaos(dt);this.updateTwisters(dt);this.updateZombies(dt);this.updateCreepHost(dt);this.updateMines(dt);this.updateBots(dt);this.updateProjs(dt);this.updateInfection(dt);this.updateDynWeapons(dt);this.updateSporeTraps(dt);this.updateHero(dt);this.updateTraps(dt);this.updateStorm(dt);this.floodHost(dt);this.updateSupplies(dt);this.updateEntTimers(dt);this.tickKnock(dt);this.updateEmotes();this.checkWin()}
  else{this.updateClientSim(dt);this.updateSporeTraps(dt)}
  for(const e of this.list){if(e===me)continue;this.updateRemoteMotion(e,dt)}
  this.updateCarVis(dt);this.updateUseFx(dt);this.updateWeatherVis(dt);this.updateFungusAmbience(dt);this.updateRift(dt);this.updateChaosVis(dt);this.chTick(dt);this.updateCreepVis(dt);this.updateZombieVis(dt);
  this.updateLootVis(dt);this.updateInfectVis(dt);this.updateSporeTrapVis();this.updateCosFx(dt);this.updateProjVis(dt);this.seaFxUpdate(dt);this.armoryScreen(dt);this.updateTrapVis(dt);this.updateStormVis(dt);this.floodUpdate(dt);this.updateHeroVis(dt);
  if(this.kr){if(this.role!=='client')this.krHost(dt);this.krUpdate(dt)}this.squadHost(dt);this.squadTick(dt);if(this.rgS){this.rgHost(dt);this.rgTick(dt)}
  if(this.dr){if(this.role!=='client')this.drHost(dt);this.drUpdate(dt)}
  this.fx.update(dt);
  this.finaleUpdate(dt);this.duelUpdate(dt);
  this.meleeTick(dt);this.vicTick();
  this.structUpdateUI(dt);this.bldUpdate(dt);
  this.netTick(this.finState&&this.finState.film||this.kr&&this.kr.job?real:dt);   // the film stops the match, never the connection
  if(!(this.replay&&this.replay.hl))this.recordReplay();this.xTick(dt);
 }
 updateBus(dt){
  const b=this.bus;if(b.t*b.speed>b.len+60){this.busMesh.visible=false}else{b.t+=dt;this.busPos(b.t);this.busMesh.position.copy(b.pos);this.busMesh.rotation.y=Math.atan2(-b.dx,-b.dz)+Math.PI;
   // the bus mesh length is along z, rotate so z aligned with dir
   this.busMesh.rotation.y=Math.atan2(b.dx,b.dz);if(this.busProp)this.busProp.rotation.z+=dt*30}
  for(const e of this.list)if(e.drop==='bus'){e.pos.copy(b.pos);if(e.local&&b.t*b.speed>b.len-20&&this.role!=='client'){}}
  this.busWatch(dt);
  if(this.state==='bus'&&b.t*b.speed>b.len*.5)this.state='play';
 }
 updateEntTimers(dt){
  for(const e of this.list){if(!e.alive)continue;this.abilityTick(e,dt);
   if(e.tsT>0){e.tsT-=dt;if(e.tsT<=0)e.ts=0}
   if(e.local||e.bot){}
   if(e.peer!==undefined&&!e.local){e.auraT=Math.max(0,e.auraT-dt)}
  }
 }
 updateRemoteMotion(e,dt){
  if(e.local){e.rpos.copy(e.pos);return}
  if(e.bot&&this.role!=='client'){e.rpos.copy(e.pos);return}
  if(e.carAnim){e.rpos.copy(e.pos);return}     // climbing in or out: the host's animation sets the position
  // interpolate toward network target
  const k=1-Math.exp(-14*dt);e.pos.x=lerp(e.pos.x,e.tgt.x,k);e.pos.y=lerp(e.pos.y,e.tgt.y,k);e.pos.z=lerp(e.pos.z,e.tgt.z,k);
  if(Math.hypot(e.pos.x-e.tgt.x,e.pos.z-e.tgt.z)>20)e.pos.set(e.tgt.x,e.tgt.y,e.tgt.z);
  e.yaw=lerpAng(e.yaw,e.tgt.yaw,k);e.pitch=lerp(e.pitch,e.tgt.pitch,k);e.rpos.copy(e.pos);
  if(e.drop==='bus')e.pos.copy(this.bus.pos);
 }
 // ---------- camera & render
 tpPose(me,pos,quat){
  if(this.bz){if(!this.bzCamPose(pos,quat))this.bzChase(pos,quat);return}
  const pitch=me.pitch,yaw=me.yaw,cp=Math.cos(pitch);
  const fwd=[-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp];
  const wh=this.cw?this.cwWatch():me,tgt=[wh.pos.x,wh.pos.y+(this.cw?2.25:this.bz?2.7:1.5),wh.pos.z],dist=(this.cw?this.cw.K?7.4:5.6:this.bz?8.2:4.8)+(me.emote&&me.emote.d.wide?2.1:0);
  if(this.cw&&this.cwView===1&&wh===me){fwd[0]*=-1;fwd[2]*=-1}   // v129: from the front, so you can see your own face
  const hit=W.rayWorld(tgt[0],tgt[1],tgt[2],-fwd[0],-fwd[1],-fwd[2],dist+.3);
  const d=hit?Math.max(.6,hit.t-.3):dist;
  pos.set(tgt[0]-fwd[0]*d,tgt[1]-fwd[1]*d,tgt[2]-fwd[2]*d);
  const look=new THREE.Vector3(tgt[0]+fwd[0]*12,tgt[1]+fwd[1]*12,tgt[2]+fwd[2]*12);
  quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(pos,look,new THREE.Vector3(0,1,0)));
 }
 sunAt(cam){updateSun(this,cam)}
 render(dt){if(this.cw&&this.cw.draw)return;this.syncFieldVis();
  const cam=this.camera,s=this.settings,v=this.view;const tgt=this.viewEnt();if(!tgt)return;
  if(this.duelFilm()){this.usedPost=true;return}if(this.vicFilm(dt)){this.usedPost=true;return}if(this.krFilm()||this.finalFilm())return;if(this.emoFilm(dt)){this.usedPost=true;return}this.filmOn(false);   // v101: a film takes the whole picture (film.js)
  const fpv=this.fpv;
  // third person while diving and gliding; blends back to first person when the player lands
  const me=this.me;if(me)me.rpos.copy(me.pos); // the local hero's sprite is drawn from its live position
  // third person while diving, gliding, emoting and while in a car (until you get out)
  const tpWant=fpv&&(!!this.bz||!!this.cw&&!(me.cwV>=0)&&(this.cwView!==2||this.cwOut(me))||!!me.duel||me.drop==='free'||me.drop==='glide'||!!me.emote||me.car>=0||!!me.carAnim)?1:0;
  this.tpK=(this.tpK||0)+(tpWant-(this.tpK||0))*(1-Math.exp(-9*dt));
  if(fpv){this.positionFPS(dt);
   if(this.tpK>.002){const fp=cam.position.clone(),fq=cam.quaternion.clone(),tp=new THREE.Vector3(),tq=new THREE.Quaternion();this.tpPose(me,tp,tq);cam.position.lerpVectors(fp,tp,this.tpK);cam.quaternion.copy(fq).slerp(tq,this.tpK)}}
  else{ // third person chase
   const yaw=(tgt.id===this.myId)?(this.specYaw||0):(this.specYaw||tgt.yaw)+0;
   const dist=5.5,pitch=this.specPitch||.35;const cx=tgt.rpos.x+Math.sin(yaw)*dist*Math.cos(pitch),cz=tgt.rpos.z+Math.cos(yaw)*dist*Math.cos(pitch),cyy=tgt.rpos.y+1.5+Math.sin(pitch)*dist;
   cam.position.set(cx,Math.max(cyy,W.H(cx,cz)+.5),cz);cam.lookAt(tgt.rpos.x,tgt.rpos.y+1.2,tgt.rpos.z);
   if(this.over&&this.winnerId===tgt.id){const a=this.t*.5;cam.position.set(tgt.rpos.x+Math.sin(a)*5,tgt.rpos.y+2,tgt.rpos.z+Math.cos(a)*5);cam.lookAt(tgt.rpos.x,tgt.rpos.y+1.1,tgt.rpos.z)}
   cam.fov=lerp(cam.fov,s.fov,.1);cam.rotation.z=0}
  this.busCam(cam,dt);this.rideCam(cam);
  if(this.replay)this.replayCam(cam);
  this.duelCam(cam,dt);if(this.dr&&this.dr.meet)this.meetCam(cam);if(this.dr&&Math.abs(this.dr.roll||0)>.002&&this.me.alive){const q=this.dr.roll;cam.rotateZ(q);cam.fov=clamp(s.fov*(1+Math.sin(this.t*2.3)*Math.abs(q)*.9),50,125);this.dr.fv=1}else if(this.dr&&this.dr.fv){this.dr.fv=0;cam.fov=s.fov}
  // finale: the camera bounces on every beat (the pulse is set by the beat detector in finale.js)
  if(this.finState&&this.finState.on)cam.position.y+=this.finState.beat.pulse*.16;
  cam.updateProjectionMatrix();
  if(this.cw)this.cwCam(cam,dt);else if(this.bz)this.bzCam(cam,dt);else{this.sky.position.copy(cam.position);updateSun(this,cam)}
  this.audio.listener={x:cam.position.x,y:cam.position.y,z:cam.position.z,yaw:fpv?this.me.yaw:(this.specYaw||0)};
  this.duelApply(dt);
  if(this.replay)this.replaySwap(true,dt);if(this.dr)this.hzStare(true);for(const e of this.list)this.updateSprite(e,dt,cam.position);if(this.cw)this.cwKidDraw(dt,cam.position);if(this.bz)this.bzSprites();if(this.dr)this.hzStare(false);if(this.replay)this.replaySwap(false);if(this.dr)this.drSprites();
  const st=this.storm;const inStorm=!this.over&&this.insideStorm(cam.position.x,cam.position.z)===false;this.inStormTint=inStorm;this.fx.stormy=inStorm;
  const wantVm=fpv&&!this.cw&&!this.bz&&this.me.drop===null&&(this.tpK||0)<.02&&!this.duelShow&&!(this.dr&&this.dr.meet);
  if(wantVm)this.updateViewmodel(dt);
  if(this.dr)this.dmSpy();const scr=this.dr&&(this.drScareDraw(dt)||this.clDraw(dt));
  this.renderWorld(cam,wantVm||scr?(this.drawVmFn||(this.drawVmFn=()=>dry(()=>this.renderer.render(this.vmScene,this.vmCam)))):null);
 }
 setSpriteDepth(use,db,depthTex,cam){
  if(this.cwMats)for(const m of this.cwMats){const u=m.uniforms;u.uUse.value=use?1:0;u.uRes.value.set(db.x,db.y);u.tDepth.value=use?depthTex:null;u.uNear.value=cam.near;u.uFar.value=cam.far}
  for(const e of this.list){for(const m of[e.spr.mat,e.spr.nmat]){const u=m.uniforms;u.uUse.value=use?1:0;u.uRes.value.set(db.x,db.y);u.tDepth.value=use?depthTex:null;u.uNear.value=cam.near;u.uFar.value=cam.far}}
  if(this.dr)this.drDepth(m=>{const u=m.uniforms;u.uUse.value=use?1:0;u.uRes.value.set(db.x,db.y);u.tDepth.value=use?depthTex:null;u.uNear.value=cam.near;u.uFar.value=cam.far});
  if(this.zombies)for(const z of this.zombies.values()){if(!z.kid||!z.P||!z.P.mat)continue;const u=z.P.mat.uniforms;u.uUse.value=use?1:0;u.uRes.value.set(db.x,db.y);u.tDepth.value=use?depthTex:null;u.uNear.value=cam.near;u.uFar.value=cam.far}}   // v77c: kids are occluded by walls like players
 // v69: build the graphics pipeline pieces that depend on the settings (called by the app whenever a setting changes)
 initGfx(){
  const app=this.app,S=app.settings,r=this.renderer;
  if(!this.post){this.post=new Post(r);app.post=this.post}
  this.post.configure(S);
  const hdr=hdrSupported(r);
  if(!this.skyBake&&this.sky)this.skyBake=new SkyBake(r,this.sky,S.skyRes||384,hdr);
  if(this.skyBake){this.skyBake.setSize(S.skyRes||384);this.skyBake.enable(S.skyBake!==false);this.skyBake.setHdr(this.post.enabled?4.5:1)}
  W.LODK.value={Low:S.lite?.45:.6,Medium:.8,Ultra:1.5}[S.quality]||1;HQ.value=S.relief?1:0;W.WIND.a.value=S.sway?1:0;this.shN=0}
 renderWorld(cam,drawVm){
  if(this.cw||this.bz){{const now=performance.now();if(now-(this.tuneT||0)>1500){this.tuneT=now;tuneScene(this.dynamic)}}placeWorld(this.scene);this.scene.matrixWorldAutoUpdate=false;try{this.drawWorld(cam,null);if(this.cw)this.cwPass()}finally{this.scene.matrixWorldAutoUpdate=true}return}
  if(this.dress)this.dress.update(.05,cam.position,Math.min(520,this.scene.fog.far));
  if(this.world&&this.world.updateLod)this.world.updateLod(cam.position.x,cam.position.z);
  if(this.skyBake)this.skyBake.tick();
  {const S=this.app.settings,rf=S.reflect||'Off',wt=this.t||this.menuT||0;W.WIND.t.value=wt;
   W.WIND.a.value=S.sway?(W.WIND.g||.8)*Math.max(.35,.85+.3*Math.sin(wt*.31)+.2*Math.sin(wt*.83+1.7)):0;   // the wind comes and goes in gusts
   if(this.me&&this.me.pos)W.WIND.p.value.copy(this.me.pos);else W.WIND.p.value.set(0,-999,0);
   const gm=S.grass||'Off';
   if(gm!=='Off'&&this.world&&W.terrainGrid){const d=gm==='High'?2.6:1.3;if(!this.grass)this.grass=new GrassField(this.scene,d);else if(this.grass.density!==d)this.grass.setDensity(d);this.grass.update(cam.position.x,cam.position.y,cam.position.z)}
   else if(this.grass){this.grass.dispose();this.grass=null}
   {const cs=S.cosmic||'Off',su=this.sky&&this.sky.material.uniforms;
    if(su&&su.uCosmic){const v=cs!=='Off'?1:0;if(su.uCosmic.value!==v){su.uCosmic.value=v;if(this.skyBake)this.skyBake.refresh()}}
    if(cs==='Full'){if(!this.cosmic)this.cosmic=new Cosmic(this.scene);this.cosmic.update(cam,this.running?this.t:(this.menuT||0),!!this.running,true,({Rare:.5,Frequent:2.2}[S.novaRate]||1))}
    else if(this.cosmic){this.cosmic.dispose();this.cosmic=null}}
   if(!this.ambient&&S.life&&this.sky)this.ambient=new Ambient(this.scene);
   if(this.ambient)this.ambient.update(cam,this.sky.material,!!S.life,this.renderer.domElement.height||720,!!S.night);if(this.finCam&&this.ambient)this.ambient.bf.visible=false;   // no butterfly in front of the lens
   if(this.skyBake&&this.skyBake.on){this.skyBake.updateEnv(this.scene,rf==='Water + objects');
    if(this.world){const u=this.world.water.material.uniforms;u.uSkyCube.value=this.skyBake.rt.texture;u.uCubeOn.value=rf==='Off'?0:1}}}
  // v117: every transform is worked out once per frame, not once per pass
  const now=performance.now();if(now-(this.tuneT||0)>4000){this.tuneT=now;tuneScene(this.scene)}
  placeWorld(this.scene);this.scene.matrixWorldAutoUpdate=false;try{this.drawWorld(cam,drawVm)}finally{this.scene.matrixWorldAutoUpdate=true}}
 // the big still parts have nothing on the sprite layer, so the second pass (people and name tags, drawn sharp) can leave them out
 spritePass(cam){const r=this.renderer,hid=[];for(const o of this.scene.children){if(!o.visible||o===this.dynamic)continue;let k=o.userData.hasSprite;if(k===undefined||o.userData.spriteN!==o.children.length){k=false;o.traverse(q=>{if(q.isLight||q.layers.mask&2)k=true});o.userData.hasSprite=k;o.userData.spriteN=o.children.length}if(!k){o.visible=false;hid.push(o)}}
  cam.layers.set(1);r.render(this.scene,cam);cam.layers.enableAll();for(const o of hid)o.visible=true}
 drawWorld(cam,drawVm){const post=this.post;
  if(post&&post.enabled){this.usedPost=true;post.render(this,cam,drawVm||null);return}
  this.usedPost=false;
  const r=this.renderer,pf=this.app.pf||1,use=pf<.99,S0=this.app.settings;
  const db=r.getDrawingBufferSize(this.dbv||(this.dbv=new THREE.Vector2()));
  let rt=null;
  if(use){const w=Math.max(8,Math.ceil(db.x*pf)),h=Math.max(8,Math.ceil(db.y*pf));
   if(!this.rt||this.rt.width!==w||this.rt.height!==h){if(this.rt){this.rt.dispose();this.rt.depthTexture.dispose()}
    this.rt=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthTexture:new THREE.DepthTexture(w,h)});
    if(!this.quad){this.quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.quadScene=new THREE.Scene();this.quadMat=new THREE.ShaderMaterial({uniforms:{t:{value:null},g:{value:new THREE.Vector3(1,1,1)}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform vec3 g;varying vec2 vUv;void main(){gl_FragColor=texture2D(t,vUv);\n#include <colorspace_fragment>\nvec3 c=gl_FragColor.rgb;c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,g.x)*g.y;gl_FragColor.rgb=(c-.5)*g.z+.5;}'});this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.quadMat);this.quad.frustumCulled=false;this.quadScene.add(this.quad)}}
   rt=this.rt}
  this.setSpriteDepth(use,db,rt?rt.depthTexture:null,cam);
  r.autoClear=true;
  if(!use){cam.layers.enableAll();r.render(this.scene,cam)}
  else{
   cam.layers.set(0);r.setRenderTarget(rt);r.clear();r.render(this.scene,cam);r.setRenderTarget(null);
   this.quadMat.uniforms.t.value=rt.texture;this.quadMat.uniforms.g.value.set((S0.vib||100)/100,(S0.bright||108)/100,1.05);this.usedPost=true;r.render(this.quadScene,this.quadCam);
   r.autoClear=false;this.spritePass(cam);r.autoClear=true}
  if(drawVm){r.autoClear=false;r.clearDepth();drawVm();r.autoClear=true}
 }
 resize(w,h){this.camera.aspect=w/h;this.vmCam.aspect=w/h;this.camera.updateProjectionMatrix();this.vmCam.updateProjectionMatrix()}
}
Object.defineProperties(Game.prototype,Object.getOwnPropertyDescriptors(deadMethods));Object.defineProperties(Game.prototype,Object.getOwnPropertyDescriptors(deadMast));Object.defineProperties(Game.prototype,Object.getOwnPropertyDescriptors(bossMethods));Object.assign(Game.prototype,emofilmMethods,joyMethods,wheelMethods,repInfoMethods);Object.defineProperties(Game.prototype,Object.getOwnPropertyDescriptors(squadMethods));Object.defineProperties(Game.prototype,Object.getOwnPropertyDescriptors(rogueMethods));Object.assign(Game.prototype,rogue2Methods);Object.defineProperties(Game.prototype,Object.getOwnPropertyDescriptors(chaos2Methods));Object.assign(Game.prototype,deadMore,armoryMethods,busMethods,victoryMethods,replayMethods,anticheatMethods,deathMethods,creepMethods,zombieMethods,floodMethods,finaleMethods,duelMethods,weatherMethods,stormFxMethods,twisterMethods,emoteMethods,knockMethods,movementMethods,combatMethods,lootMethods,botMethods,netMethods,structMethods,heroMethods,carMethods,chaosMethods,infectMethods,dynWeaponMethods,meleeMethods,trapMethods,ambienceMethods,riftMethods,dynastyMethods,kidMethods,cosGameMethods,dropMethods);
// v102: one broken effect or rule must never stop the match. Each of these parts runs on its own: if it fails, it is skipped for that frame, the error is
// noted once, and everything else goes on. (A mistake in the drawing of other players' duels used to freeze the whole picture until the duel was over.)
for(const n of['updateDropPreview','updateCars','updateChaos','updateTwisters','updateZombies','updateCreepHost','updateMines','botTick','updateProjs','updateInfection','updateDynWeapons','updateSporeTraps','updateHero','updateTraps','updateStorm','floodHost','updateSupplies','updateEntTimers','tickKnock','updateEmotes','updateClientSim','updateRemoteMotion','updateCarVis','updateUseFx','updateWeatherVis','updateFungusAmbience','updateRift','updateChaosVis','updateCreepVis','updateZombieVis','updateLootVis','updateInfectVis','updateSporeTrapVis','updateCosFx','updateProjVis','seaFxUpdate','updateTrapVis','updateStormVis','floodUpdate','updateHeroVis','finaleUpdate','duelUpdate','structUpdateUI','bldUpdate','recordReplay','duelCam','duelApply','updateSprite','updateViewmodel','replayCam','syncFieldVis','drHost','drUpdate','drLight','drSprites','drScareDraw','drEvent','dmSpy','dmTick','dmHost','squadHost','squadTick','squadEvent','rgHost','rgTick','rgEvent']){
 const f=Game.prototype[n];if(typeof f!=='function'){console.warn('no part called',n);continue}
 Game.prototype[n]=function(...a){try{return f.apply(this,a)}catch(e){noteError(n,e)}}}
const noted={};function noteError(n,e){const k=n+': '+(e&&e.message);if(noted[k])return;noted[k]=1;console.error(n,e);try{const L=JSON.parse(localStorage.getItem('brg_errs')||'[]');L.push(new Date().toISOString().slice(0,16)+' '+k+' '+String(e&&e.stack).split('\n').slice(1,3).join(' ').slice(0,200));localStorage.setItem('brg_errs',JSON.stringify(L.slice(-8)))}catch(q){}}
