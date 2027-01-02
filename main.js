import * as NAVX from "./botnav.js";
import * as KRK from './kraken.js';
import {startGlyphs,GLYPHS,glyph,GLYPH_MAP} from "./glyph.js";
import {makeWeaponModel} from "./shared.js";
import * as THREE from 'three';
import {shopMethods} from './shop.js';
import {passMethods} from './pass.js';
import {cosAppMethods,npClass,FX_SLOT} from './cosmetics.js';
import {lockerMethods,LOCKER_TABS} from './locker.js';
import {CHAR_PRICES,EMOTE_BY} from './emote.js';
import {CHARS,ACTIONS,DEFAULT_SETTINGS,keyLabel,clamp,WEAPONS,RARITY,GFX_KEYS,GFX_PRESETS,ULTRA_PRESETS,Q_TABLE} from './data.js';
import {Game} from './game.js';
import {Loading} from './loading.js';
import {Input} from './input.js';
import {Audio} from './audio.js';
import {HUD} from './hud.js';
import {Net,LocalNet,netErr} from './net.js';
import {IMG,artKey} from './shared.js';
import {cloudWipe} from './busin.js';
import {meleeStyle} from './melee.js';
import {CAR_TYPES} from './cars.js';
import {StarterIsland} from './starter.js';
import {charArt,abilityIcon,ICON} from './icons.js';
import {SEASON} from './season2.js';
import * as W from './world.js';
import {makeBotRoster} from './botnames.js';
import {saveSeal,checkSeal,AC} from './anticheat.js';
import {askPlatform,savedPlatform,storePlatform,TouchUI} from './touch.js';
const INTER_SECS=22; // seconds everyone waits on the starter island before the bus leaves
import {buildEntrants,MODES,MODE_KEYS,GM,GM_KEYS,CREW_KEYS,CREW_PERK,RUSH_PERK} from './teams.js';
import DEADART from './mode_dead.jpg';
import {darkMethods} from './darkcull.js';
import {moodMethods} from './deadmood.js';
import {deadNew} from './deadnew.js';
import {deadMind} from './deadmind.js';
import {extraMethods,extraAppMethods} from './extras.js';
import {lateShaders,perfMethods,pixelCap} from './perf.js';
import {socialMethods} from './social.js';
import {partyMethods} from './partydock.js';
import {transMethods} from './trans.js';
import {wheelApp} from './wheel.js';
import {wishMethods} from './wish.js';
import {VIC_LEN} from './victory.js';
import * as CREWMAP from "./crewmap.js";
import {crewSim} from './crewsim.js';
import {crewBoss} from './crewboss.js';
import {crewHud} from './crewhud.js';
import {crewVis} from './crewvis.js';
import {crewArt,makeFace} from './crewart.js';
import {crewKid} from './crewkid.js';
import {crewPoint} from './crewpoint.js';
import {crewGhost} from './crewghost.js';
import {rushSim} from './rushsim.js';
import {rushBoss,attOf} from './rushboss.js';
import {rushVis} from './rushvis.js';
import {rushHud} from './rushhud.js';
import {rushFx} from './rushfx.js';
import {rushCut} from './rushcut.js';
import {rushIntroMethods} from './rushintro.js';
import {rushFeel} from './rushfeel.js';
import {bopOf} from './rushbeat.js';
import {rushParty,partyTest} from './rushparty.js';
import {runRow} from './rushrun.js';
import {crewMore} from './crewmore.js';
import {crewDeal} from './crewdeal.js';
import {crewFx} from './crewfx.js';
import {makeMonster,Tele} from './monsters.js';
import {historyMethods} from './history.js';
import {questMethods} from './quests.js';
import {achMethods} from './achievements.js';
import {accountMethods} from './accounts.js';
import {profileMethods} from './profile.js';
const MAPVER=138; // raise this whenever the map changes: host and guests must build the same walls
const $=id=>document.getElementById(id);
const BOTNAMES=['Noodle','Sir Quacks','Turbo Toast','Pixel Pete','Captain Crunch','Waffle','Sneaky Sam','Big Chungus','Lil Bandit','Dr. Pickle','Banana Joe','Zoomer','Gizmo','Cheese Wiz','Ninja Nan','Boop','Chad','Meatball','Fuzzy','Rocket Raccoon','Grumpy','Sassy','Taco Tim','Doodle','Blip','Moonpie','Toaster','Yeet','Mr. Bean','Gremlin','Skibidi','Potato','Wobbly','Kevin','Bongo','Pancake'];
const COLORS=['#ffffff','#ffd84a','#6ec6ff','#ff7ab8','#7aff9a','#ff9a3c','#c08aff','#ff5a5a'];
const EMOTES=['Flip-Flop','Victory Hop','Spin Cycle'];
const h=(html)=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstChild};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
class App{
 constructor(){
  this.canvas=$('gl');this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,antialias:false,powerPreference:'high-performance'});lateShaders(this.renderer,()=>this.playing&&!this.cut&&!this.warming&&this.game&&this.game.running?this.game.scene:null);
  this.renderer.outputColorSpace=THREE.SRGBColorSpace;
  this.watchGraphics();
  this.loadSettings();this.loadProfile();
  this.input=new Input(this.canvas,this);this.audio=new Audio();this.hud=new HUD(this);
  this.starter=new StarterIsland(this.renderer,this.input);
  cloudWipe();
  this.inter=null;this.buildInter();
  this.game=new Game(this);this.screen='loading';this.paused=false;this.playing=false;this.net=null;this.lobby=null;
  this.menuT=0;this.last=performance.now();this.mobile=false;this.touch=null;
  addEventListener('resize',()=>this.resize());document.addEventListener('fullscreenchange',()=>this.resize());
  this.applySettings();this.resize();this.motionInit();
  this.acctInit();this.boot();
 }
 // ---------- when a phone or laptop takes the graphics away (low memory, sleep, a driver restart) the picture used to stay black for good
 watchGraphics(){
  const c=this.canvas,box=()=>{let e=$('gfxLost');if(!e){e=document.createElement('div');e.id='gfxLost';e.innerHTML='<b>Restoring the picture</b><span>Your device paused the graphics. This takes a moment.</span>';document.body.appendChild(e)}return e};let T=0;
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();box().style.display='grid';this.gfxDown=true;this.lighter('graphics lost');clearTimeout(T);T=setTimeout(()=>{if(this.gfxDown){const b=box();b.querySelector('b').textContent='The graphics did not come back';b.querySelector('span').textContent='Tap to reload the game. Your progress is saved.';b.style.pointerEvents='auto';b.onclick=()=>location.reload()}},9000)});
  c.addEventListener('webglcontextrestored',()=>{clearTimeout(T);this.gfxDown=false;const g=this.game;try{if(g.skyBake){const z=g.skyBake.size;g.skyBake.size=0;g.skyBake.setSize(z);g.skyBake.refresh();g.skyBake.envRT=null;g.skyBake.envT=0}if(g.filmS){g.filmS=null}this.applySettings();this.resize()}catch(e){console.error(e)}box().style.display='none'});
  // did the page die in the middle of a match last time? then start a little lighter
  try{if(sessionStorage.getItem('brg_in')||(localStorage.getItem('brg_in')&&Date.now()-localStorage.getItem('brg_in')<9e4)){this.crashed=true}localStorage.removeItem('brg_in');sessionStorage.removeItem('brg_in')}catch(e){}
  setInterval(()=>{try{if(this.playing&&!document.hidden)localStorage.setItem('brg_in',Date.now());else localStorage.removeItem('brg_in')}catch(e){}},5000);addEventListener('pagehide',()=>{try{localStorage.removeItem('brg_in')}catch(e){}})}
 // one step down in graphics quality
 lighter(why){const S=this.settings,o=['Low','Medium','High','Ultra'],i=o.indexOf(S.quality);if(i<1)return false;S.quality=o[i-1];const p=this.presetOf(S.quality);if(p)Object.assign(S,p);try{localStorage.setItem('brg_settings',JSON.stringify(S))}catch(e){}return S.quality}
 // ---------- starting up: the island is built a piece at a time behind the loading screen (loading.js)
 async boot(){
  const L=this.ld=new Loading(this),g=this.game,S=['Raising the island','Building towns and roads','Filling the sea','Planting trees','Furnishing the houses','Checking the weather'],at=[.06,.16,.52,.6,.74,.86];
  await L.set(.04,'Waking up');const it=g._ws=g.worldSteps();for(let r=it.next();!r.done;r=it.next()){const k=Math.max(0,S.indexOf(r.value));await L.set(at[k],r.value)}
  await L.set(.92,'Opening the lobby');this.buildScreens();this.initPlatform();this.go('title');if(this.pendingJoin){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}this.go('online')}
  try{g.resize(innerWidth,innerHeight);g.renderMenu(.016)}catch(e){}this.last=performance.now();requestAnimationFrame(t=>this.loop(t));await L.done();setTimeout(()=>this.lobbyIdle(),1500);this.maybeSeasonSummary();if(this.crashed){const q=this.lighter('crash');if(q){this.applySettings();this.toast('The game closed during your last match, so graphics are now on '+q+'. You can change it back in Settings.')}}}
 // ---------- state
 loadSettings(){let s={};try{s=JSON.parse(localStorage.getItem('brg_settings')||'{}')}catch(e){}
  // v69: an older save only knows the Low / Medium / High preset: give it that preset's new effect values (so Low stays as cheap as it was)
  if(s.gfxV!==73){
   // someone still on the untouched old High values gets the new High; anyone who changed settings keeps them (new options are filled from their preset)
   const OLD_HIGH={aa:'MSAA 4x',bloom:60,bloomRad:55,flare:'Low',flareInt:60,shafts:40,tone:'Soft',exposure:100,ao:'Off',aoInt:60,mblur:0,vig:25,ca:10,grain:5,sharp:20,grade:'Default',shadowRes:2048,shadowDist:90,shadowRate:1,skyRes:384,autoExp:false,reflect:'Water',sway:true,grass:'Off',life:false};
   const pr=GFX_PRESETS[s.quality]||GFX_PRESETS.High;
   if(s.quality==='High'&&Object.keys(OLD_HIGH).every(k=>s[k]===undefined||String(s[k])===String(OLD_HIGH[k])))for(const k of GFX_KEYS)s[k]=pr[k];
   else for(const k of GFX_KEYS)if(s[k]===undefined)s[k]=pr[k];
   s.gfxV=73}
  // v76: the Ultra tab keeps its own full set of values, used whenever the Ultra quality preset is picked
  if(s.ultra&&s.ultra.bounce===undefined&&s.ultra.tone==='Soft'&&s.ultraPreset!=='Custom')delete s.ultra.tone,s.quality==='Ultra'&&(s.tone='Filmic');   // v98: the stock Ultra presets move to the new tone curve; custom values stay
  {const u=s.ultra&&typeof s.ultra==='object'?s.ultra:(s.quality==='Ultra'?Object.fromEntries(GFX_KEYS.filter(k=>s[k]!==undefined).map(k=>[k,s[k]])):{});s.ultra=Object.assign({},GFX_PRESETS.Ultra,u);if(!s.ultraPreset)s.ultraPreset='Realistic'}
  if(s.quality==='Ultra')for(const k of['bounce','contact','relief','ssr'])if(s[k]===undefined)s[k]=s.ultra[k];   // v98: someone already on Ultra gets its new effects
  if(s.quality==='High'&&s.tone==='Soft'&&!s.toneV){s.tone='Filmic'}s.toneV=99;   // v99: High gets the tone curve that keeps white walls from burning out
  this.settings=Object.assign({},DEFAULT_SETTINGS,s);if(s.sfx!==undefined&&s.emo===undefined)for(const k of['emo','amb','ui','vox','steps','cuts'])this.settings[k]=s.sfx;   // v112: the new volumes start where Sound effects was
  // v81: first launch on a weak device: start from a lighter preset instead of High
  if(!localStorage.getItem('brg_settings')){const t=this.deviceTier();if(t<2){Object.assign(this.settings,GFX_PRESETS[t?'Medium':'Low'],{quality:t?'Medium':'Low',scale:t?90:75,particles:t?'Medium':'Low',dist:t?'Medium':'Near',targetFps:t?60:30});this.autoTiered=true;try{localStorage.setItem('brg_settings',JSON.stringify(this.settings))}catch(e){}}}}
 // 0 = weak, 1 = middling, 2 = fine. Looks at touch, cores, memory and a software/low-end GPU name.
 deviceTier(){try{const n=navigator,cores=n.hardwareConcurrency||4,mem=n.deviceMemory||4,touch=(n.maxTouchPoints||0)>1&&/Android|iPhone|iPad|Mobile/i.test(n.userAgent);
  let gpu='';try{const gl=document.createElement('canvas').getContext('webgl'),e=gl.getExtension('WEBGL_debug_renderer_info');gpu=e?String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)):''}catch(e){}
  if(/swiftshader|llvmpipe|software|mali-4|mali-t|adreno \(tm\) [2-4]\d\d|powervr/i.test(gpu)||cores<=2||mem<=2)return 0;
  if(touch||cores<=4||mem<=4||/intel.*(hd|uhd|iris)|mali|adreno/i.test(gpu))return 1;return 2}catch(e){return 2}}
 presetOf(q){return q==='Ultra'?Object.assign({},GFX_PRESETS.Ultra,this.settings.ultra):GFX_PRESETS[q]}
 saveSettings(){try{localStorage.setItem('brg_settings',JSON.stringify(this.settings))}catch(e){}}
 loadProfile(){let p={};try{p=JSON.parse(localStorage.getItem('brg_profile')||'{}')}catch(e){}if(checkSeal(p))setTimeout(()=>this.toast('Your save was edited outside the game, so tokens and pass XP went back to their last real values.'),4000);this.profile=Object.assign({name:'Player'+Math.floor(Math.random()*900+100),char:'coolguy15',nameColor:'#ffffff',trail:'',emote:0,bots:19,gm:'br',diff:'Normal',mode:'solo',fill:true,tokens:0,ownedChars:['coolguy15','zach'],ownedEmotes:[],equipEmote:''},p);const P=this.profile;P.ownedChars=[...new Set(['coolguy15','zach',...(P.ownedChars||[])])];P.ownedEmotes=P.ownedEmotes||[];if(!P.ownedChars.includes(P.char))P.char='coolguy15';if(P.equipEmote&&!P.ownedEmotes.includes(P.equipEmote))P.equipEmote='';this.s2Migrate();this.achNorm()}
 saveProfile(){if(this.acctApplying)return;   // v84: a different save is being loaded (account switch, import): the page is about to reload, do not overwrite it
  saveSeal(this.profile);try{localStorage.setItem('brg_profile',JSON.stringify(this.profile))}catch(e){}this.acctTouch&&this.acctTouch()}
 get cos(){return{nameColor:this.profile.nameColor,trail:this.profile.trail,emote:this.profile.emote,em:this.profile.equipEmote||'',rgl:this.rgLevel?this.rgLevel().l:1,skin:(this.profile.skin||{})[this.profile.char]||'',fx:this.cosFx()}}
 applySettings(){
  const s=this.settings;const q=Q_TABLE[s.quality]||Q_TABLE.High;
  this.q=q;this.audio.setVol(s);if(this.game.fx)this.game.fx.density=q.fx*(s.particles==='Low'?.4:s.particles==='Medium'?.7:1);
  const fogF={Near:.55,Medium:.8,Far:1}[s.dist]||1;this.game.scene.fog.far=q.fog*fogF;this.game.scene.fog.near=this.game.scene.fog.far*.1;this.game.camera.far=1600;
  this.game.camera.fov=s.fov;document.documentElement.style.setProperty('--xc',s.xcol);document.documentElement.style.setProperty('--xs',s.xsize);this.cssFilter=`saturate(${s.vib/100}) brightness(${(s.bright||108)/100}) contrast(1.05)`;this.filterOn=null;if(this.game.initGfx)this.game.initGfx();if(this.hud.q&&this.hud.root)this.hud.q('#fps').style.display=s.fps?'block':'none';if(this.hud&&this.hud.fit)this.hud.fit();this.resize()}
 resize(){
  if(this.cut)this.cut.resize();
  const s=this.settings;let pr=Math.min(devicePixelRatio||1,2)*this.q.pr*(s.scale/100)*(s.adaptive?(this.dynK||1):1);
  pr=Math.min(pr,pixelCap(s.quality,innerWidth,innerHeight)*(s.adaptive?Math.max(.7,this.dynK||1):1));this.still=0;
  if(s.res!=='native'){const hgt=parseInt(s.res);pr=Math.min(pr,hgt/innerHeight)}
  this.pf={Off:1,Slight:.62,Medium:.45,Chunky:.32}[s.pix]||.62;if(this.game&&this.game.bz)this.pf=1;this.canvas.style.imageRendering='auto';
  this.renderer.setPixelRatio(Math.max(.2,pr));this.renderer.setSize(innerWidth,innerHeight,false);this.game.resize(innerWidth,innerHeight)}
 // v69: the old CSS filter (saturation / brightness) is only used when the post pipeline is not drawing the frame; the pipeline does it in its own shader
 syncFilter(post){const want=post?'none':(this.cssFilter||'none');if(this.filterOn!==want){this.filterOn=want;this.canvas.style.filter=want}}
 // v69: adaptive resolution. Watches the real frame time in a match; when it misses the target FPS it lowers the render scale a little (never below 50%),
 // and when it has met the target for a while it tries to give the sharpness back, waiting longer each time a raise turned out too much.
 adapt(ms){
  const s=this.settings,g=this.game;
  if(!s.adaptive||!this.playing||this.paused||!g.running||g.t<8||document.hidden){this.adN=0;this.adSum=0;return}
  this.adSum=(this.adSum||0)+Math.min(ms,250);this.adN=(this.adN||0)+1;if(this.adN<40)return;
  const avg=this.adSum/this.adN,target=1000/(+s.targetFps||60);this.adSum=0;this.adN=0;this.adMs=avg;
  let k=this.dynK||1;const old=k;
  if(avg>target*1.2){k=Math.max(.5,k-(avg>target*1.7?.1:.05));if(this.adRaised){this.adWait=Math.min(40,(this.adWait||5)*2)}this.adRaised=false;this.adOk=0}
  else if(avg<=target*1.1&&k<1){this.adOk=(this.adOk||0)+1;if(this.adOk>=(this.adWait||5)){k=Math.min(1,k+.05);this.adOk=0;this.adRaised=true}}
  else this.adOk=0;
  k=Math.round(k*100)/100;if(k!==old){this.dynK=k;this.resize()}
  if(performance.now()>(this.adHold||0)){this.adBad=avg>target*1.4&&k<=.6?(this.adBad||0)+1:0;this.adSlow=avg>48?(this.adSlow||0)+1:0;if(this.adBad>=3||this.adSlow>=3)this.stepDown()}}
 typing(){const a=document.activeElement;return a&&(a.tagName==='INPUT'&&a.type==='text')}
 gameActive(){return this.playing&&!this.paused}
 inputActive(){if(this.game.filming||this.game.dr&&this.game.dr.meet)return false;return this.playing&&this.input.locked&&!this.paused&&!this.game.over||this.playing&&this.input.locked&&!this.paused&&this.game.over&&false}
 onLockChange(l){
  if(!this.playing)return;
  if(!l&&!this.paused&&!this.endCursor&&!this.input.capture){this.setPause(true)}}
 showCursor(on){this.endCursor=on;if(on&&document.pointerLockElement)document.exitPointerLock()}
 setPause(p){this.paused=p;this.game.bzHold(p);$('pause').classList.toggle('show',p);if(p){this.renderPause('main')}else{this.lock()}}
 lock(){if(this.game&&this.game.cw&&this.game.cw.draw)return;if(this.mobile){this.input.locked=true;return}try{const r=this.canvas.requestPointerLock({unadjustedMovement:true});if(r&&r.catch)r.catch(()=>{try{this.canvas.requestPointerLock()}catch(e){}})}catch(e){}}
 // platform: PC (keyboard and mouse) or mobile (touch controls, no pointer lock)
 initPlatform(){
  const saved=savedPlatform();
  if(saved){this.setPlatform(saved,false);return}
  askPlatform(p=>{this.setPlatform(p,true);this.renderSettings?.()});
 }
 setPlatform(p,save){
  this.mobile=p==='mobile';document.body.classList.toggle('mobile',this.mobile);this.input.touch=this.mobile;
  if(!this.mobile)this.input.locked=false;
  if(save)storePlatform(p);
  if(this.mobile&&!this.touch)this.touch=new TouchUI(this);
 }
 onKey(e){
  if(e.code==='Escape'){if(this.playing&&this.paused){this.setPause(false)}return}
  if(!this.playing)return;
  // Enter while you are out: the results card comes back (or goes away again) without leaving the spectator view
  if(e.code==='Enter'&&!this.paused&&this.game.running&&this.game.me&&!this.game.me.alive&&!this.game.over){e.preventDefault();this.hud.openResults(this.game);return}
  if(e.code==='F3'){this.settings.fps=!this.settings.fps;this.applySettings();return}
  if(this.input.pressed('map')){const m=$('bigmap');const on=m.style.display!=='flex';m.style.display=on?'flex':'none';m.onclick=()=>{m.style.display='none'};if(on)this.hud.drawMinimap(this.game,this.game.viewEnt(),$('bm'))}
 }
 toast(m){const t=$('toastG');t.textContent=m;t.style.display='block';clearTimeout(this.tt);this.tt=setTimeout(()=>t.style.display='none',2600)}
 go(name){
  if(name==='chars'){name='locker';this.lkTab='Outfit'}
  if(this.inParty()&&!this.playing&&(name==='title'||name==='online'))name='lobby';   // v121: a party stands in the main lobby
  const was=this.screen,old=document.querySelector('#ui>.screen.show');for(const el of document.querySelectorAll('#ui>.screen'))el.classList.remove('show');
  const e=$(name);if(e){e.classList.add('show')}this.tabAnim(old,e,was,name);this.screen=name;this.audio.mode='menu';
  if(this.achGo)this.achGo(name);if(this['enter_'+name])this['enter_'+name]();this.updateNav(name)}
 // ---------- screens
 buildScreens(){
  this.mapVer=MAPVER;this.buildNav();this.buildShop();this.buildPass();this.buildTitle();this.buildOnline();this.buildLobby();this.buildLocker();this.buildSettings();this.buildAccount();this.buildCredits();this.buildUpdateLog();this.initBanner();this.socialBuild();this.wishCheck();
  $('btnSpec').onclick=()=>this.hud.closeResults();
  $('btnElimMenu').onclick=()=>this.leaveMatch();$('btnAgain').onclick=()=>this.leaveMatch();$('btnPlayAgain').onclick=$('btnPlayAgainV').onclick=()=>this.playAgain();
  document.addEventListener('pointerdown',()=>{this.audio.init();this.audio.resume()},{once:false});
  this.canvas.addEventListener('click',()=>{if(this.inter){this.lock();return}if(this.playing&&!this.paused&&!this.input.locked&&!this.endCursor)this.lock();else if(this.playing&&this.endCursor&&this.game.over===false&&!$('elim').style.display!=='none'){}});
 }
 sfx(n){this.audio.play(n)} buildNav(){
  const n=h(`<div id="nav"><div class="nav-logo">PIXEL<span>ROYALE</span></div><div class="nav-tabs" id="navTabs"></div><div class="nav-right"><div class="tok" id="navTok"><i>&#9670;</i><b>0</b></div><div class="nav-me" id="navMe"><img alt=""><span></span></div><button class="nav-ico" id="navInfo" title="Credits">i</button><button class="nav-ico" id="navQuit" title="Quit game">&#x23FB;</button></div></div>`);
  $('ui').appendChild(n);
  for(const[k,l]of[['shop','Shop'],['title','Lobby'],['pass','Battle Pass'],['online','Online'],['locker','Locker'],['history','Stats'],['quests','Quests'],['achievements','Achievements'],['updates','News'],['account','Profile'],['settings','Settings']]){const b=h(`<button data-go="${k}">${l}</button>`);b.onclick=()=>{this.sfx('ui');this.go(k)};b.onmouseenter=()=>this.sfx('click');$('navTabs').appendChild(b)}
  $('navInfo').onclick=()=>{this.sfx('ui');this.go('credits')};$('navQuit').onclick=()=>{this.sfx('ui');this.exit()};
 }
 updateNav(name){
  const nav=$('nav');if(!nav)return;nav.querySelector('#navTok b').textContent=this.profile.tokens||0;nav.classList.toggle('show',!['loading','pause'].includes(name)&&!this.playing&&!this.inter);   // tokens earned in a match refresh this too: never show it there
  const act={chars:'locker',lobby:'title'}[name]||name;$('navTabs').classList.toggle('inp',this.inParty());for(const b of $('navTabs').children)b.classList.toggle('on',b.dataset.go===act);this.navBar(name);this.questDot();
  const c=CHARS.find(x=>x.id===this.profile.char)||CHARS[0];nav.querySelector('.nav-me img').src=IMG[artKey(c.id,this.cos)].front;const sp=nav.querySelector('.nav-me span');sp.textContent=this.profile.name;sp.style.color=this.profile.nameColor;sp.classList.toggle('np-spore',this.nameplateOn());this.updatePassDot()}
buildTitle(){
  const t=$('title');
  t.innerHTML=`<button class="lx-poke" id="lxPoke" aria-label="Poke your hero"></button>
  <div class="lx-left">
   <div class="s2-banner" id="s2Banner"></div>
   <div class="lx-list" id="slQuick"></div>
  </div>
  <div class="lx-me"><b id="slHero"></b><span id="slRole"></span><button data-go="locker">Change hero</button></div>
  <div class="lx-go">
   <div class="lx-set" id="lxSet"><label class="sl-f"><span class="sl-lab">Name</span><input type="text" id="slName" maxlength="14"></label>
    <div class="sl-f"><div class="sl-lab"><span>Bots</span><b id="slBotN"></b></div><input type="range" id="slBots" min="0" max="75"></div>
    <div class="sl-f"><div class="sl-lab"><span>Difficulty</span></div><div class="sl-chips" id="slDiff"></div></div></div>
   <div class="lx-fr" id="lxFr"></div>
   <div class="lx-two"><button class="lx-b" id="lxFrB"><span>Play with friends</span></button><button class="lx-b" id="lxOpt"><span id="lxOptT"></span></button></div>
   <button class="lx-mode gm-open" id="slGm"></button>
   <button class="lx-play" id="playBtn">Play</button>
  </div>`;
  for(const b of t.querySelectorAll('[data-go]'))b.onclick=()=>{this.sfx('ui');this.go(b.dataset.go)};
  $('playBtn').onclick=()=>this.soloStart();$('lxPoke').onclick=()=>{if(this.game.lobby3d)this.game.lobby3d.poke()};
  $('lxOpt').onclick=()=>{this.sfx('ui');$('lxFr').classList.remove('on');$('lxFrB').classList.remove('on');$('lxSet').classList.toggle('on');$('lxOpt').classList.toggle('on',$('lxSet').classList.contains('on'))};
  $('slName').onchange=e=>{this.profile.name=e.target.value.trim()||'Player';this.saveProfile();this.updateStage();this.updateNav('title')};
  $('slBots').oninput=e=>{this.profile.bots=+e.target.value;this.saveProfile();this.setupLine()};
  const dd=$('slDiff');for(const d of ['Easy','Normal','Hard']){const c=h(`<span class="chip">${d}</span>`);c.onclick=()=>{this.profile.diff=d;this.saveProfile();this.refreshChips(dd,d);this.setupLine();this.sfx('ui')};dd.appendChild(c)}
  $('slGm').onclick=()=>this.openGamemodes('solo');this.buildFr();
 }
 setupLine(){const P=this.profile;$('slBotN').textContent=P.bots;$('lxOptT').textContent=P.bots?P.bots+(P.bots===1?' bot':' bots')+' · '+P.diff:'No bots'}
 enter_title(){const P=this.profile;$('lxFr').classList.remove('on');$('lxFrB').classList.remove('on');$('lxErr').textContent='';this.updateStage();$('slName').value=P.name;$('slBots').value=P.bots;this.setupLine();$('lxSet').classList.remove('on');$('lxOpt').classList.remove('on');this.refreshChips($('slDiff'),P.diff);this.refreshMode();this.quickCards()}
 // three live cards beside Play: today's quests, the Battle Pass and what is new in the shop
 quickCards(){
  const box=$('slQuick');if(!box)return;const P=this.profile,Q=this.questRoll(),all=Q.q.l,dn=all.filter(q=>q.done).length,L=this.bpInfo(),cl=this.claimable().length,nw=CHARS.find(c=>c.id==='mason'),own=this.owns('char','mason');
  const card=(go,ic,t,sub,pc,k='')=>`<button class="qk ${k}" data-q="${go}"><span class="qk-i">${ic}</span><span class="qk-t"><b>${t}</b><small>${sub}</small><span class="qk-b"><i style="width:${Math.round(pc*100)}%"></i></span></span></button>`;
  box.innerHTML=card('quests',glyph('target'),'Quests',Q.owe?'Your chest is ready!':dn===all.length?'All done. New ones soon':dn+' of '+all.length+' quick quests done',dn/all.length,'q')+card('pass',glyph('star'),'Battle Pass',cl?cl+' reward'+(cl>1?'s':'')+' to claim!':L.max?'Finished!':'Level '+L.lvl+' · '+(L.need-L.into)+' XP to go',L.pct,'p')+card('shop',`<img src="${IMG.mason.front}" alt="">`,own?'Item Shop':'New: '+nw.name,own?(P.tokens||0)+' tokens to spend':'◆ '+CHAR_PRICES.mason+(P.tokens>=CHAR_PRICES.mason?' · You can get him!':' · you have '+(P.tokens||0)),own?1:Math.min(1,(P.tokens||0)/CHAR_PRICES.mason),'s');
  box.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{this.sfx('ui');if(b.dataset.q==='shop'&&!own)this.shopFocus='char:mason';this.go(b.dataset.q)});
 }
 refreshMode(){this.gmSummary('slGm',this.profile.mode,this.profile.gm)}
 // ---------- gamemodes menu: team size, game mode and bot filling (solo: your profile; party: the host sets it)
 gmTarget(){return this.gmWho==='party'?this.lobby:this.profile}
 gmCanEdit(){return this.gmWho!=='party'||!!(this.lobby&&this.lobby.host)}
 openGamemodes(who){
  this.gmWho=who;this.sfx('ui');
  let m=$('gmModal');if(!m){m=document.createElement('div');m.id='gmModal';document.body.appendChild(m);m.onclick=e=>{if(e.target===m)this.closeGamemodes()}}
  this.renderGamemodes();m.classList.add('show');
 }
 closeGamemodes(){const m=$('gmModal');if(m)m.classList.remove('show');if(this.gmWho==='party')this.lobbyUpdate();else this.refreshMode();this.sfx('click');if(this.gmCanEdit())this.rushIntroFirst(this.gmTarget().gm)}
 gmSet(patch){
  if(!this.gmCanEdit())return;
  const T=this.gmTarget();Object.assign(T,patch);if(T.mode==='six'&&T.gm!=='crew')T.mode='squad';
  if(this.gmWho==='party')this.lobbyUpdate();else{this.saveProfile();this.refreshMode()}
  this.renderGamemodes();this.sfx('ui');
 }
 renderGamemodes(){
  const m=$('gmModal'),T=this.gmTarget(),can=this.gmCanEdit();if(!m)return;
  const gmNow=T.gm||'br',rb=gmNow==='rumble',cw=gmNow==='crew',rz=gmNow==='rush',chars=['mason','zach','jay','jameson'],P=this.profile;
  const teamChips=(cw?CREW_KEYS:MODE_KEYS).map(k=>{const n=MODES[k].size,who=[P.char,...chars.filter(c=>c!==P.char),'cal_pirate','doran_diver'].slice(0,n).reverse();return`<button class="gt${T.mode===k?' sel':''}" data-mode="${k}"><span class="gt-p n${n}">${who.map(c=>`<img src="${IMG[c]?IMG[c].front:''}" alt="">`).join('')}</span><b>${MODES[k].name}</b><small>${cw?CREW_PERK[k]:rz?RUSH_PERK[k]:MODES[k].perk}</small></button>`}).join('');
  const GI={rush:'crown',crew:'heart',br:'storm',dead:'eye',rumble:'flag',rogue:'card',classes:'medal',chaos:'bolt',outbreak:'skull',siege:'isle',melee:'sword'};
  const gmCards=GM_KEYS.map(k=>`<button class="gc gc-${k}${gmNow===k?' sel':''}" data-gm="${k}">${GM[k].isNew?'<em>New</em>':''}<span class="gc-a"${k==='dead'?` style="background-image:url('${DEADART}')"`:''}>${k==='dead'?'':glyph(GI[k])}</span><span class="gc-t"><b>${GM[k].name}</b><small>${GM[k].sub}</small>${k==='rogue'?this.rgLine():''}</span></button>`).join('');
  m.innerHTML=`<div class="gm-panel gm2"><div class="gm-head"><h2>Choose how you play</h2><button class="gm-done">Done</button></div>`+
   `<div class="gm-sec"><div class="gc-row">${gmCards}</div></div>`+
   (rb?`<p class="gm-note">Team Rumble makes its own two teams. Your party always plays on the same side.</p>`:`<div class="gm-sec"><h3>${cw?'How many of you are on board':rz?'How many of you fight':'Team size'}</h3><div class="gt-row${cw?' five':''}">${teamChips}</div></div>`)+
   (T.mode==='solo'||rb?'':`<button class="gm-fill" data-fill="1"><span>${cw?'Fill the empty places with bots':'Fill empty teammate slots with bots'}</span><span class="tog${T.fill?' on':''}"></span></button>`)+
   (can?'':'<p class="gm-note">Only the party host can change these.</p>')+`</div>`;
  m.querySelector('.gm-done').onclick=()=>this.closeGamemodes();
  m.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>this.gmSet({mode:b.dataset.mode}));
  m.querySelectorAll('[data-gm]').forEach(b=>b.onclick=()=>this.gmSet({gm:b.dataset.gm}));
  const f=m.querySelector('[data-fill]');if(f)f.onclick=()=>this.gmSet({fill:!T.fill});
 }
 // the button on the lobby screens shows what is picked
 gmSummary(id,mode,gm){const b=$(id);if(!b)return;const md=(MODES[mode]||MODES.solo).name;b.innerHTML=`<span class="k">Gamemodes</span><b>${gm==='rumble'?'':md+' · '}${(GM[gm]||GM.br).name}</b><small>Change</small>`;
  // Boss Rush has two runs to choose from (rushrun.js)
  const pt=id==='lbGm',T=pt?this.lobby:this.profile;runRow(b,gm,T,!pt||!!T.host,r=>{T.bzRun=r;this.sfx('ui');if(pt)this.lobbyUpdate();else{this.saveProfile();this.refreshMode()}})}
 markChips(box,key){for(const c of box.children)c.classList.toggle('sel',c.dataset.k===key)}
 updateStage(){const P=this.profile,cd=CHARS.find(x=>x.id===P.char)||CHARS[0],n=$('slHero');n.textContent=P.name;n.style.color=P.nameColor||'#fff';$('slRole').textContent=cd.name+' · '+cd.role}
 exit(){try{window.close()}catch(e){}this.toast('You can now close this tab. Thanks for playing!');}
 back(btn){const b=h(`<button class="backbtn">&#9664; Back</button>`);b.onclick=()=>{this.sfx('ui');this.go('title')};return b} mkTile(o){
  const d=h(`<div class="tile ${o.sel?'sel':''}" style="--rc:${o.rc}"><div class="tp">${o.pic}</div><div class="tn">${o.label}</div><div class="tick">&#10003;</div></div>`);
  d.onclick=()=>{o.fn();this.sfx('ui')};d.onmouseenter=()=>this.sfx('click');return d}
 charPicker(sel,onPick,compact){
  const box=h(`<div class="tiles ${compact?'small':''}"></div>`);const rar={mason:4,coolguy15:4,zach:3,chillguy:3,jay:4,jameson:4};
  for(const c of CHARS){
   const owned=this.owns('char',c.id),price=CHAR_PRICES[c.id];
   const t=this.mkTile({rc:RARITY[rar[c.id]||3].c,pic:`<div class="cart" style="background-image:url('${charArt(c.id)}')"></div><img src="${IMG[c.id].front}" alt="">`,label:c.name+(owned?'':' &#128274;'),sel:sel()===c.id,fn:()=>{
    if(!owned){this.toast('Unlock '+c.name+' in the Shop ('+price+' Swag Tokens)');this.sfx('empty');return}
    onPick(c.id);for(const x of box.children)x.classList.remove('sel');t.classList.add('sel')}});
   if(!owned)t.classList.add('locked');
   box.appendChild(t)}
  return box}
 refreshChips(box,val){for(const c of box.children)c.classList.toggle('sel',c.textContent===val)}
 buildLocker(){
  const p=$('locker');p.innerHTML=`<div class="pg"><div class="pg-head"><h2>Locker</h2><div id="lkBack"></div></div>
  <div class="lk-body"><div class="lk-prev"><div class="cart" id="lkArt"></div><div id="lkStage"><div class="pad"></div><img id="lkImg" alt=""></div><div id="lkName"></div><div class="sub" id="lkRole"></div><div id="lkInfo"></div></div>
  <div class="lk-side"><div class="lk-cats" id="lkCats"></div><div id="lkGrid"></div><div class="tip">Cosmetics are saved on this device and visible to other players in multiplayer.</div></div></div></div>`;
  $('lkBack').appendChild(this.back());this.lkTab=this.lkTab||'Outfit';
  for(const c of LOCKER_TABS){const b=h(`<button class="cat">${c}</button>`);b.onclick=()=>{this.lkTab=c;this.sfx('ui');this.enter_locker()};$('lkCats').appendChild(b)}
 }
 enter_locker(){
  const P=this.profile,g=$('lkGrid');for(const b of $('lkCats').children)b.classList.toggle('on',b.textContent===this.lkTab);
  const cd=CHARS.find(x=>x.id===P.char);$('lkImg').src=IMG[artKey(P.char,this.cos)].front;$('lkArt').style.backgroundImage=`url('${charArt(P.char)}')`;const n=$('lkName');n.textContent=P.name;n.style.color=P.nameColor;n.className=npClass(this.cosFx().fr);$('lkRole').textContent=cd.name+' · '+cd.role;
  $('lkInfo').innerHTML=`<div class="stat">HP <i style="width:${cd.hp*1.2}px"></i> ${cd.hp}</div>`+(cd.passive?`<div class="abl pass"><img src="${ICON[cd.passive.ic]}" alt=""><div><b>${cd.passive.n}</b> <small>(passive)</small><br>${cd.passive.d}</div></div>`:'')+cd.ab.map(a=>`<div class="abl">${a.ic?`<img src="${abilityIcon(a)}" alt="">`:''}<div><b>${a.n}</b> <small>(${a.cd}s cooldown)</small><br>${a.d}</div></div>`).join('');
  g.innerHTML='';if(!LOCKER_TABS.includes(this.lkTab))this.lkTab='Outfit';const tab=this.lkTab;
  for(const b of $('lkCats').children)b.classList.toggle('on',b.textContent===tab);
  g.appendChild(this.lockerContent(tab,COLORS));this.pvMount(g)}
 buildUpdateLog(){
  const root=$('updates');
  root.innerHTML=`<div class="pg"><div class="pg-head"><h2>News</h2><div id="upBack"></div></div>
   <div class="update-list">
    <section class="update-entry"><div class="date">JANUARY 2, 2027 · VERSION 9.3</div><h3>Coolguy17's Rush</h3><ul><li><b>A second way to play Boss Rush.</b> Pick it in the lobby. Seven fights, and three of them are against Coolguy17.</li><li><b>He picks upgrades too.</b> They really work, and he keeps them for the next fight.</li><li><b>The Villain.</b> Fire and ice in a snowy forest. Ice is slippery, fire melts it.</li><li><b>The Rematch.</b> A dark cave. Spears that miss stay in the floor, and then he calls them back.</li><li><b>Second Last Stand.</b> He cooks. Burn his dish before it is ready, and beat him before the song ends.</li><li>This run has its own best results, and the lobby shows its own posters.</li><li>Everyone needs version 9.3 to join each other.</li></ul></section>
    <section class="update-entry"><div class="date">JANUARY 2, 2027 · VERSION 9.2</div><h3>Evil Zach and Hateful Doom, remade</h3><ul><li><b>Evil Zach.</b> He uses his mirrors as doors, hides among copies and covers the floor in broken glass. And something big is behind the mirrors.</li><li><b>Hateful Doom.</b> The black sun plays the floor, red and blue halves burn in turn, the floor breaks away, and he has a new last song.</li><li>Both are much harder on Normal and Hard. Easy stays easy.</li><li><b>Darrel has a new song:</b> Skeletal Skirmish.</li><li>Bosses no longer get stuck when their friend is stunned, and they stand around less.</li><li>Everyone needs version 9.2 to join each other.</li></ul></section>
    <section class="update-entry"><div class="date">JANUARY 2, 2027 · VERSION 9.1</div><h3>Boss Rush: louder, wilder, harder</h3><ul><li><b>New attacks for every boss.</b> They overlap, aim ahead of you and sometimes bluff. There is always a way out.</li><li><b>Normal and Hard are harder.</b> Easy stays easy.</li><li><b>New boss intros, and every boss now goes down in a scene of its own.</b> Big new scenes for the Encore and the secret boss too.</li><li><b>The camera moves to the music</b> in the two biggest fights, with new screen effects. Settings, Gameplay, Camera bop: Full, Low or Off.</li><li><b>An opening film</b> the first time you pick Boss Rush. Watch it again in Settings, Gameplay.</li><li>Many more particles, and fewer stutters in the fights.</li></ul><h3>Lobby</h3><ul><li>Boss Rush has a stage of its own, and every other mode has a richer scene.</li></ul><h3>Playing together</h3><ul><li>Everyone needs version 9.1 to join each other.</li><li>When the host disappears in Boss Rush, you get back to a clean menu.</li></ul></section>
    <section class="update-entry"><div class="date">JANUARY 1, 2027 · VERSION 9.0</div><h3>Dead Air overhaul</h3><ul><li>Every monster has a new look and new behaviour.</li><li>New monster: the Announcer. He calls a name and then walks after that player. Light on his paper slows him down.</li><li>A new intro and new jump scares.</li><li>New way to win: near the end, find the two signal boxes, tune them, and hold out at the radio mast until the bus comes. Bots can do it too.</li><li>Insanity now has four stages. When you are Shaken, stand still indoors with your torch off to find messages on the walls.</li><li>You can peek out of wardrobes, but every monster has its own answer to hiding.</li><li>Ping the Neighbour to make him leave.</li></ul><h3>Boss Rush overhaul</h3><ul><li>Bosses move in their own way and chain attacks together. Hit them when the yellow arrow shows that they are tired.</li><li>Five new attacks and five big final moments.</li><li>New models, effects and arena details. Normal and Hard are harder, Easy stays easy.</li></ul></section>
 <section class="update-entry"><div class="date">DECEMBER 31, 2026 · VERSION 8.3</div><h3>Dead Air</h3><ul><li>No more cutscenes when you see a monster for the first time.</li><li>Your insanity goes up a bit faster.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 31, 2026 · VERSION 8.2</div><h3>Two fixes</h3><ul><li>The lobby tabs no longer show up in the middle of a match.</li><li>The Starfall Katana finisher keeps the music playing.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 31, 2026 · VERSION 8.1</div><h3>Boss Rush: smoother fights and a new defeat screen</h3><ul><li><b>Silverlight.</b> A new song for Evil Zach.</li><li><b>Smooth camera.</b> No more jumps at walls, much less shaking, sharper picture. It follows the boss for you. Press R, or Lock on a phone, for a free camera.</li><li><b>Better controls.</b> The dash goes further and keeps your speed, you can steer in the air, and a button pressed a moment too early still counts.</li><li><b>Break bar.</b> Hits, parries and perfect dodges fill it. When it is full, the boss is stunned and takes much more damage.</li><li><b>Perfect dodge.</b> Dash through an attack at the last moment and your dash is ready again.</li><li><b>Fair fights.</b> Bosses do not run away from you any more and need a breath after a few moves. Burgers drop when you are hurt, and every new phase heals you a bit.</li><li><b>New defeat screen.</b> How close you were, what got you and how to dodge it next time.</li><li><b>New fight screen</b> with a combo counter, and a new character screen with the bosses you have met.</li><li><b>Fewer freezes, in every mode.</b> New things are prepared in the background now, where the game used to stop and wait for the graphics card.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 31, 2026 · VERSION 8.0</div><h3>New mode: Boss Rush</h3><ul><li><b>Boss Rush, in 3D.</b> One to four players against eight bosses: Xiao Long Bao, UnCoolguy16, Evil Fung, the Unlikely Alliance, Evil Zach, Fella, the Hover Trio and Darrel. The dialog is the one of the old game.</li><li><b>Eight arenas.</b> A kitchen full of lanterns, a factory, the sea floor, a stage in a neon city, a hall of mirrors, a ball park, a neon hall and a birthday party.</li><li><b>Every boss has tricks of his own.</b> Get on a plate before the steam comes, follow the laser in a blackout, climb a mushroom when the goop rises, parry a Black Flash, hit a pitch back, or play Darrel's party games.</li><li><b>A cutscene for every boss.</b> Click or tap to skip.</li><li><b>Five characters and 42 upgrades.</b> Coolguy15, Zach, Jay, Terry and Adrian with his grapple and momentum. Take one of three upgrades after each boss.</li><li><b>Final attacks.</b> Survive the Encore of boss 4 and the song of Evil Zach.</li><li><b>A secret boss.</b> Something is wrong with Mason.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 31, 2026 · VERSION 7.3</div><h3>Pixel Panic: ghosts, a bear warning, Flip Flop and Angry Man</h3><ul><li><b>You can hear and see him coming.</b> The edge of the screen glows on the side Big Cuddle comes from, his face shows up there, his steps get heavy, your heart beats faster and the lights dip.</li><li><b>Out? You are a ghost.</b> In a crew you float through walls until the next round. Boo scares foes away, even Big Cuddle for a moment. Point marks pixels for everybody.</li><li><b>Flip Flop.</b> Half of him laughs, half of him cries. He counts for two seconds and then swaps two of you. Alone, he swaps you with a foe. Taunt next to him to stop him.</li><li><b>Angry Man.</b> He runs after whoever took the most pixels this round. Alone, he gets faster the longer your row is.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 7.2</div><h3>Pixel Panic: fairer, with a new pointer</h3><ul><li><b>Big Cuddle always takes three hearts.</b> He pushes you away, and rests a little longer before he picks somebody again.</li><li><b>No more second chances.</b> When everybody is down, it is over, in solo too. Solo and duo players have four hearts, so one hug leaves them with one.</li><li><b>Shorter rounds for small crews.</b> Solo, duo and trio have fewer pixels to find.</li><li><b>A new pointer.</b> Arrows on the floor lead you to the pixels, around walls and around Big Cuddle. A marker hangs over the pixel, and everything has the colour of that pixel.</li><li><b>It thinks ahead.</b> It prefers groups, leaves the pixels next to your friends to them, and stops jumping back and forth. With five left, it marks every one of them, even behind walls.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 7.1</div><h3>Faster, with smoother scene changes</h3><ul><li><b>Matches start much faster.</b> The long freeze before a match is mostly gone, above all in Pixel Panic.</li><li><b>Smoother scene changes.</b> The next scene is made ready while the screen is covered, and the wave waits until it runs smoothly.</li><li><b>Less waiting later.</b> The map picture, the island and the cutscene stage are prepared in the lobby, a little at a time.</li><li><b>Less work in every frame.</b> Hidden things are left alone, and bots and see-through things cost less.</li><li><b>Fixed:</b> the tips box for Pixel Panic no longer runs off the screen.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 7.0</div><h3>Pixel Panic: new cartoons, Random Kid and Yee</h3><ul><li><b>Every cutscene is a new cartoon.</b> The start, the Hydrogen Bomb, winning and losing are all drawn by hand now, with your own drawing in them. When you lose, Big Cuddle takes everybody home.</li><li><b>Random Kid.</b> He runs up to you and does an emote from the shop, right in front of you. Taunt next to him to make him leave.</li><li><b>Yee.</b> He climbs onto your screen and lives there until the round is over. He brings friends.</li><li><b>Change the view.</b> Press G to see yourself from behind, from the front, or look through your own eyes. On a phone there is a button for it. Emotes are on T in this mode.</li><li><b>A fill tool</b> in the character creator, under Tools.</li><li><b>Weaker bots.</b> They are slower, pick up less, parry less and do less to the bomb. Now it is up to you.</li><li><b>Find Wobble works again.</b> Granny Crumb is back on the screen, Wobble hides closer to you, you get 40 seconds, and the bots do not grab him first.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.9</div><h3>Pixel Panic: a much bigger character creator</h3><ul><li><b>Three minutes to draw.</b> You can still vote to skip.</li><li><b>Three layers.</b> Front goes on top of your character, Middle is painted on the body and stays inside the lines, and Back goes behind it. Each one can be hidden or cleared.</li><li><b>Room around the body.</b> Wings, tails and tall hats stick out now, in the match too. Zoom in for the small details.</li><li><b>Eighteen brushes in six sizes.</b> Marker, spray, chalk, pixel, glow, rainbow, fur, spikes, bubbles, an eraser and more.</li><li><b>Forty stickers.</b> Eyes, mouths, hats, hair, wings, capes and a jet pack, in any colour and turned any way.</li><li><b>Any colour you want.</b> 42 ready ones, a colour mixer, and a picker that copies a colour from your drawing.</li><li><b>Body patterns.</b> Spots, stripes, checks, camo and more, plus a colour for the outline.</li><li><b>Shapes, mirror and redo.</b> Lines, circles, boxes, stars and hearts, filled or not. Mirror draws both sides at once.</li><li><b>Your last six drawings are kept.</b> You see the front, side and back while you draw.</li><li><b>Fixed:</b> a very detailed drawing could fail to reach the other players.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.8</div><h3>Pixel Panic: make a deal</h3><ul><li><b>Mister Deal.</b> After rounds 3, 6 and 9, and every third round in Endless, you pick one of three deals. Each one has something good and something bad, and you keep it for the whole game. There are 13.</li><li><b>A new look.</b> Bouncing block letters, tilted cards, stickers and a pixel galaxy behind the drawing screen, the intermission and the end.</li><li><b>Five new guys:</b> Bouncy Bob, Me Too, Lamp Linda, Statue Stan and Coach Kev. From round 3 on, two new ones come on board every round.</li><li><b>Better old ones.</b> Big Cuddle sprints, Jab punches twice, Chompers turn, Chef Splat ends with a circle of pans, trains come in threes and Loud Larry shouts in three directions.</li><li><b>Faster.</b> Everybody runs faster, dash comes back sooner, and for the last ten pixels you all speed up.</li><li><b>Pop-ups close with a left click.</b> The front one goes first. The number keys still work.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.7</div><h3>Pixel Panic: find Wobble, glass walls and a pixel arrow</h3><ul><li><b>Glass walls.</b> You can see through the walls of the ship, so you know who is in the next room before you go in.</li><li><b>Pixel arrow.</b> A blue arrow shows the way to the nearest pixel, round corners too, and how far it is.</li><li><b>Find Wobble.</b> Granny Crumb has lost her pet pudding. Drop everything and follow the red arrow: 30 seconds, or she takes two hearts from everybody. He gets lost in round 2 for the first time.</li><li><b>An event every minute.</b> From round 3 on, the next event starts one minute after the last one ended, with a clock at the top. From round 6 two come at once.</li><li><b>Faster.</b> Everybody runs faster, the guys that chase you too, and there is one more of them on board. Alone you have a quarter fewer pixels to find.</li><li><b>A new look and new sounds,</b> like an old video tape.</li><li><b>Trampolines are gone.</b> The Jump Room is now the Ball Pit.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.6</div><h3>Pixel Panic: a ship-shaped ship, and Endless</h3><ul><li><b>A new layout.</b> The ship has a nose, a tail and five areas. Work is at the back, beds are up top, food is at the bottom, the fun rooms sit together, and the Bridge is in the nose. Rooms next to each other have doors between them, and there are windows along the outside.</li><li><b>Boost pads are gone.</b> The yellow arrows on the floor are removed, and a long row no longer makes you faster.</li><li><b>Endless.</b> Beat the Hydrogen Bomb, then press <b>Endless</b> on the win screen. The rounds keep coming with no boss, and they get a little harder every round.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.5</div><h3>Pixel Panic: bigger, faster and much more chaotic</h3><ul><li><b>A bigger ship, drawn by hand.</b> Thirteen rooms, with a kitchen, a cinema, a gym and a jump room full of trampolines. Yellow arrows on the floor throw you forward. There are a lot more pixels, too.</li><li><b>Solo, duo, trio, squad or a full crew.</b> Alone you get four hearts, three second chances and fewer foes.</li><li><b>Events from round 3.</b> Upside down, rush hour, mirror, fast forward, swap, magnet, fake pixels, four small hugs, cold snap and more. From round 6 they pile up. They replace the 5 left section, and its song now plays in the bomb fight.</li><li><b>Derere is on your screen.</b> He rises up and waves, and everything starts to melt. Close your eyes until he is gone, and do not peek.</li><li><b>Six new guys:</b> Mister Slurp, Snap, Tick-Tock, Captain Goldie, Surprise Sam and Loud Larry. The old ones are faster and angrier. Coolgirl and Pop-Up Pat no longer have to find you first.</li><li><b>Faster.</b> A longer row makes you a lot faster, the dash is back in one second, and rounds follow each other quickly.</li><li><b>Smarter bots.</b> Each one takes its own part of the ship. They use vents, they look before they step, and they have characters of their own.</li><li><b>Out is out.</b> With no hearts left you watch the others until the next round starts.</li><li><b>A minute and a half to draw yourself,</b> or less: everybody can vote to skip.</li><li><b>Fixed:</b> you could see through some walls of the ship.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.4</div><h3>Pixel Panic: a whole new game mode</h3><ul><li><b>One crew, one small spaceship.</b> Grab every pixel in nine rooms. Up to eight players, and bots fill the crew up to six.</li><li><b>Draw your character.</b> You get 15 seconds to draw a face and pick a colour. Everybody sees your drawing, and the bots have drawn faces too.</li><li><b>Thirteen foes.</b> Big Cuddle is there from the start, and a new one joins every round: Chompers, The 8:15, Chef Splat, Jab, Disco Dan, Pop-Up Pat, Tall Tony the giraffe, Coolgirl, Derere, Scoop the rat in a cone, two cats called Marmalade and Mash, and Smug, who sits on your pixels. Every match brings them in a new order.</li><li><b>Something always happens.</b> Lights out, low gravity, bowling balls, a golden pixel, a cat with a very big thumb, and the four heroes who stare at you. Do not move while they look.</li><li><b>Find the cereal.</b> When Tall Tony loses his breakfast, listen: the box sings when you are close.</li><li><b>Taunt, dash and hide.</b> Taunt just before you are hit and you parry it. Keep picking up pixels to run faster. Vents take you across the ship.</li><li><b>5 left.</b> In rounds 3, 6 and 9 the last five pixels freeze the whole ship. Stand next to the crystals to thaw them before the cold gets you.</li><li><b>Round ten: Hydrogen Bomb.</b> Taunts hurt it, and parries hurt it most. A coughing baby is on your side.</li><li><b>Flat and hand-drawn.</b> Every foe has the same thick outlines as the characters.</li><li><b>Five new cutscenes</b> and three new songs.</li></ul></section><section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.3</div><h3>Do not look up</h3><ul>
     <li><b>Dead Air is scarier.</b> Every monster has real skin and cloth now, the Passenger is completely new, and they all move worse than before.</li>
     <li><b>New jump scares, a new way to die and a proper morning.</b> Each monster gets you in its own way, being caught has its own film, and so does living through the night. The bus ride in has a new ending too.</li>
     <li><b>The island watches.</b> People sit in front of the televisions, mist hangs in your torch, and something in the sky opens its eye. New sounds, an echo, and drums when you are hunted. Turn Fear to Low in Settings if it is too much.</li>
     <li><b>Wild Cards: evolutions.</b> Three of the same card turn into something better. There are 16 of them.</li>
     <li><b>Wild Cards: Card Altars, cursed cards, stolen cards and house rules.</b> Stand in an altar for six seconds for epic cards or better. Every match has its own rule.</li>
     <li><b>Chaos Rising: you vote.</b> Three events are on offer before each one. If yours wins you get 15 shield.</li>
     <li><b>Chaos Rising: five levels and ten new events.</b> Giants, boulders, a UFO, hot potato, healing rain and more. Level 5 is Total Chaos.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.2</div><h3>Party on the dock</h3><ul>
     <li><b>Your party stands next to you.</b> Make a party and you stay in the main lobby. Friends who join run down the beach and stand on the dock beside you.</li>
     <li><b>Start one from the lobby.</b> Tap Play with friends to create a party or type a code. Tap a name to add a friend or see their profile.</li>
     <li><b>Look around while you wait.</b> The shop, locker and quests stay open to you in a party, and what you say appears over your head.</li>
     <li><b>Real emotes on the starter island.</b> Your own emotes, the emote wheel, songs and cutscenes. Your party sees them, and other players join in.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.1</div><h3>The Kraken</h3><ul>
     <li><b>A boss in the middle of the match.</b> Halfway through, the Kraken breaks out of the middle of the island. The storm waits while you fight it, and the bots fight it too.</li>
     <li><b>The Abysscaller.</b> The first exotic weapon. Only the Kraken drops it, and it has its own cutscene and finisher.</li>
     <li><b>20 new Wild Cards</b> (15 cards and 5 combos) and <b>10 new Chaos events.</b></li>
     <li><b>Dead Air:</b> the Usher is new and real. The Dangler and the Buried are only in your head.</li>
     <li><b>Old emotes, made again.</b> Jumping Jacks and Hang Ten are cutscenes now. Dab, Floss, Whirl, Happy Jump, Shake It and Streamer Jumps have new moves and props.</li>
     <li><b>Cleaner menus, HUD and map.</b> One look for every screen, tidier roads and bridges, real bushes and flowers.</li>
     <li><b>Faster.</b> Far less to draw in every match, a Very low graphics level and a frame rate limit in Settings.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 6.0</div><h3>Quests every 15 minutes</h3><ul>
     <li><b>Quick quests.</b> Three new ones every 15 minutes, some of them silly. You can swap one for free.</li>
     <li><b>Quest chest.</b> Finish all three for a chest. Full sets in a row make it bigger.</li>
     <li><b>Emote wheel.</b> Hold the emote button and pick from six. Choose them in the Locker.</li>
     <li><b>Bots have fun.</b> They emote when they win and taunt you. Teammates join in when you emote, and now and then a stranger does.</li>
     <li><b>Dance parties</b> on the starter island, with a light-up floor, a mirror ball and music.</li>
     <li><b>Replays tell you more.</b> Every hit, your health, both paths on a map, and one thing to try next time.</li>
     <li><b>Wishlist.</b> Star something in the shop and your inbox tells you when it is on sale or when you can afford it.</li>
     <li><b>New transitions</b> between tabs, the lobby, the island, matches and cutscenes.</li>
     <li><b>Cheaper emotes.</b> Tune 1000, Larp Park 1300, Grandmaster 1500, The Forgotten 1700.</li>
     <li><b>Rich Man's secret, remade.</b> One time in ten it is now a whole cutscene.</li>
     <li><b>The starter island can no longer be skipped.</b></li>
     <li><b>Fixed:</b> achievements for eliminations with a certain kind of weapon now count correctly.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 5.9</div><h3>Three new shows</h3><ul>
     <li><b>Larp Park.</b> You and three random fellas: a sword fight, a wizard and a lot of snow.</li>
     <li><b>Tune.</b> You sit on the table and feel nothing. Four fellas around you sing their hearts out.</li>
     <li><b>The Forgotten.</b> Six voices out of the dark, drawn from the song itself, for over four minutes.</li>
     <li>All three are in the Item Shop, each with its own cutscene, and the others in the cast change every time.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 30, 2026 · VERSION 5.8</div><h3>Faster, friendlier</h3><ul>
     <li><b>Runs much better.</b> Menus only draw when something changes, and matches ask far less of your phone or computer.</li>
     <li><b>Automatic quality.</b> If the game is still slow, it lowers the graphics by itself. You can turn this off in Settings.</li>
     <li><b>Friend codes.</b> Every account has one. Copy it, share it as a link, or type in somebody else's.</li>
     <li><b>Friends button.</b> Your friends, requests and people you played with are one tap away on every screen, even in a party.</li>
     <li><b>Inbox.</b> Friend requests, party invites and game updates are kept behind the bell.</li>
     <li><b>New party lobby.</b> See the whole squad, add players as friends, and invite friends with one tap.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 29, 2026 · VERSION 5.7</div><h3>Two shows, remade</h3><ul>
     <li><b>Fella Thing, remade.</b> Every fella is solid now and really dances. There is a new train, eight views out of the window, a duel with a chain sword and a much bigger finish.</li>
     <li><b>Grandmaster, remade.</b> A clock with no end, flying cards, a real eye and a real Earth, and a new giant to stand up to.</li>
     <li><b>Watch them in the shop</b>: inspect either one and press Watch cutscene. And keep inspecting Rich Man.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 29, 2026 · VERSION 5.6</div><h3>Three new shows</h3><ul>
     <li><b>New emotes in the shop</b>: Grandmaster, Fella Thing and Jolly. Each has its own song, stage and full routine.</li>
     <li><b>Grandmaster and Fella Thing are cutscenes now</b>: using one fills your screen with the scene, with its own camera and effects. Other players still see you dance.</li>
     <li><b>No more stick arms</b> in Fella Thing, Jolly and the Rich Man secret.</li>
     <li><b>Rich Man has a secret.</b> One time in ten, something else happens.</li>
     <li><b>Emote songs sound like they are really there</b>: they follow you and the dancer as you move, get dull behind walls, echo from far away, and the closest song leads.</li>
     <li><b>More audio settings</b>: separate volumes for emotes, footsteps, ambience, voices, cutscenes and menus, how far emotes carry, night mode and mono.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 29, 2026 · VERSION 5.5</div><h3>Set the scene</h3><ul>
     <li><b>The lobby changes with the mode you pick.</b> A pirate ship for Pirate Siege, a tornado for Chaos Rising, and something on the beach for Dead Air. Your hero holds something different too.</li>
     <li><b>New inspect area in the shop</b>: a lit stage with floating islands, in a colour that depends on the price, and a strip to jump between items.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 29, 2026 · VERSION 5.4</div><h3>Take your pills</h3><ul>
     <li><b>Dead Air has an insanity meter.</b> It climbs in the dark, near monsters and when you are alone. Light and friends bring it down, and so do pills from ammo boxes.</li>
     <li><b>You start seeing things</b>: people staring at you, damage that is not real, boxes that are not there. The higher the meter, the worse it gets.</li>
     <li><b>The Clinger</b> climbs onto your screen. Shake your phone or mouse as fast as you can, or you melt.</li>
     <li><b>Five new monsters</b>: the Tall Child, the Crawler, the Caller, the Mirror and the Passenger. Which ones come, and when, changes every match.</li>
     <li><b>A voice that knows what you are doing.</b> It is made by the game, so it sounds the same on every device.</li>
     <li><b>New sounds</b> indoors, outdoors and inside wardrobes. When the crickets stop, so should you.</li>
     <li>The fog closes in, hands appear on the walls, and once a match a generator lets you down.</li>
     <li><b>Fear level</b> in Settings: Low turns the Clinger off and calms the rest.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 29, 2026 · VERSION 5.3</div><h3>Try it on</h3><ul>
     <li><b>See anything in the shop on your own hero.</b> Tap an item, drag to turn it, hear its music, and keep pieces on to build a whole outfit before you buy.</li>
     <li><b>Daily shop</b>: six items at 25% off, new every day. You can also search, filter and sort the shop.</li>
     <li><b>The last elimination is now a scene</b>, with a different one for each kind of weapon.</li>
     <li><b>New endings</b> for Wild Cards, Team Rumble, and duos, trios and squads. A victory scene you bought still plays instead of the Wild Cards and team ones.</li>
     <li><b>Your best elimination</b> is shown again when the match is over.</li>
     <li><b>Dead Air</b> opens inside the bus, and shows you each monster the first time you meet it. It also runs much lighter.</li>
     <li><b>Wild Cards levels</b>: play to unlock ten new cards.</li>
     <li><b>Damage summary</b> when you are out: who hit you, with what, and how much health they had left.</li>
     <li><b>Mode tips</b> the first time you play each mode, and your party votes for the next one after a match.</li>
     <li>Some bus rides do not go to plan.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 29, 2026 · VERSION 5.2</div><h3>Do not breathe</h3><ul>
     <li><b>Dead Air is slower and much worse.</b> Sometimes every sound stops. The monsters often only follow you and leave. When one does grab you, it hurts more.</li>
     <li><b>Hide in wardrobes</b> and hold Crouch to hold your breath while something stands outside. Stay too long and it looks inside.</li>
     <li><b>Your torch runs down.</b> Shake it to get light back. Everything hears you do it.</li>
     <li><b>The houses change.</b> Doors, chairs, and a television that shows you from behind.</li>
     <li><b>It learns how you play</b>, the broadcast reads out names, the dead stand in the fog, and there is a fifth one that nobody has seen.</li>
     <li>With three left, every light on the island goes out.</li>
     <li><b>Online fix</b>: the furniture in the houses is now the same for everybody in the match.</li>
     <li>The game makes far less work for your phone in the first minute of a match.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 29, 2026 · VERSION 5.1</div><h3>Dead Air</h3><ul>
     <li><b>Dead Air</b>, a horror battle royale. The island is dark, you have a torch, and four monsters hunt everybody. You cannot kill them. Last one standing sees the sun come up.</li>
     <li><b>Long Harold</b> only moves while nobody looks. <b>The Hummer</b> is blind and hunts by sound. <b>The Broadcast</b> hurts you if you watch it. <b>The Neighbour</b> looks like somebody you know.</li>
     <li><b>Generators</b> make a pool of light the monsters stay out of, and the whole island hears them start. The televisions tell you what to do. Sometimes they lie.</li>
     <li><b>Duos, Trios and Squads remade</b>: teams land together, there is a new team panel, and each size has its own perk.</li>
     <li><b>Pings and orders</b>: mark a place, an enemy or loot for your team, and tell your bot teammates to follow, hold or roam.</li>
     <li><b>Team Rumble</b>: two big teams, everybody comes back, first to the target wins.</li>
     <li><b>Wild Cards</b>, a roguelike mode: every elimination and every new circle deals you three upgrade cards. There are 38, they stack, and eight pairs combine into something bigger.</li>
     <li><b>Class Clash</b>: pick Medic, Scout, Heavy or Supplier on the bus.</li>
     <li>A new screen for choosing how you play.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 29, 2026 · VERSION 5.0</div><h3>Brains, bows and burgers</h3><ul>
     <li><b>Smarter bots</b>: they drive cars, sail boats, run people over and jump out before a car blows up. They get to high ground before the flood, weigh up a fight before they start it, go round your side, use jetpacks, grapples, air strikes and traps, and come back for whoever hurt them.</li>
     <li><b>Nine new weapons</b>: Tidal Bow, Squid Launcher, Magnet Gun, Lightning Rod, Freeze Ray, Boomerang Shell, Bee Hive Launcher, Paddle and the rare Kraken Staff.</li>
     <li><b>Swim under water</b>: you go where you look. Stop swimming and you sink. Air only comes back after a moment with your head up, so a quick hop out of the water gives you nothing.</li>
     <li><b>Three new skins</b>: Streamer Mason, BBQ Jameson and Inverted Chill Guy.</li>
     <li><b>Three big emotes</b>: Jumping Jacks and Rich Man, each with its own song, and Hang Ten.</li>
     <li><b>Three new victory scenes</b>: Giant Food Feast, Beach Party and Fungus Overlord.</li>
     <li><b>42 more things in the Item Shop</b>: nameplates, hats, backpacks, gliders, trails, weapon finishes, landing effects and elimination effects.</li>
     <li>Launch pads no longer hurt you when you come back down.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 29, 2026 · VERSION 4.9</div><h3>High water</h3><ul>
     <li><b>A flood you can see</b>: the first water comes in early in the match, foaming at the edge, with crates and logs floating on it. The map shows what is under water and what goes under next, and the purple storm tint no longer covers the whole map.</li>
     <li><b>A new map</b>: the big island is now seven islands, with channels you can sail right through the middle, eight small green islands inside them, and roads that cross on bridges.</li>
     <li><b>One kind of water</b>: rivers, lakes, the flood and the sea now have the same colours, waves and foam.</li>
     <li><b>New boats</b>: the Jet Ski, the Hovercraft (it drives on land too) and the Giant Duck. There are more boats, they are marked on the map, and one turns up near you each time the water rises.</li>
     <li><b>Swimming and drowning</b> have new animations, on your own screen and for everybody else.</li>
     <li>The spore vent announcement is gone.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 4.8</div><h3>Win in style</h3><ul>
     <li><b>Victory scenes</b>: four to choose from. Everybody has the Coronation; Golden Wave, Moon Landing and Main Stage are in the Item Shop. Watch them there before you buy, and pick yours in the Locker under Emotes.</li>
     <li><b>Every melee weapon fights in its own way</b>: its own three strikes and its own heavy attack (hold and let go), with new animations. Batter someone with the pan, spin with the anchor, dash with the cutlass, skewer a line with the trident.</li>
     <li><b>New eliminations</b>: people fly, tumble, get cut in two or fade into the storm, depending on what hit them.</li>
     <li><b>New way into the match</b>: the bus flies through the clouds and comes out over the island, and jumping out has real punch.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 4.7</div><h3>Finisher</h3><ul>
     <li><b>Starfall Katana finisher</b>: a killing blow with the katana is now a scene of its own. The lights go out, and all that is left are the two of you, each in the one colour of your character.</li>
     <li>A katana duel that ends in a death leads straight into it.</li>
     <li><b>Fixed</b>: empty weapon slots were stretched, and the gliding text ran through the health bar.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 4.6</div><h3>Weather Report</h3><ul>
     <li><b>New weather, built from nothing</b>: real clouds that drift with the wind and are lit by the sun. Fair weather clouds over, rain builds into storms, and storms break up again.</li>
     <li><b>Time of day</b>: every match has its own clock. Play at dawn, at noon, through a sunset or under the moon.</li>
     <li><b>Rain you can shelter from</b>: it stops at roofs, splashes where it lands, soaks the ground and leaves puddles that mirror the sky. Indoors you hear it drum on the roof.</li>
     <li><b>Thunderstorms</b>: forked lightning, flashes inside the clouds, and thunder that arrives late when the strike is far away. Sometimes a rainbow follows.</li>
     <li><b>Wind</b> bends the trees, roughens the sea and carries leaves. Sea fog lies thick on the coast and thins out on high ground.</li>
     <li><b>New lobby</b>: your hero waits on a dock on the island, at the time of day it is where you are. Tap your hero.</li>
     <li><b>New loading screen</b>: the tide rises as the island is built.</li>
     <li><b>The starter island flies</b>: it carries everyone to the real map while players drop in one by one. Jump, dance and throw water balloons while you wait.</li>
     <li><b>New launch</b>: the bus is shot off the pier with a giant rubber band, dives, and pulls up over the map.</li>
     <li><b>Bigger floods</b>: the sea comes in as a wave and rises much higher. Currents pull you, and bridges and low houses go under.</li>
     <li><b>Fixed</b>: the screen froze while two other players had a Starfall Katana duel. The game also survives when your device drops the graphics, and one broken effect can no longer stop a match.</li>
     <li>Sandstorms are gone, they never fitted this island.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 4.5</div><h3>Now Showing</h3><ul>
     <li><b>Starfall Katana, refilmed</b>: the whole duel now happens on a mirror sea under a giant moon, with a clash in mid-air, a quiet evening in the middle, and a cut that splits the screen in two.</li>
     <li><b>Final Five, refilmed</b>: the match stops while the camera drops out of the sky and introduces each player with their own weapon, right there on the map.</li>
     <li><b>The map stays the map</b>: the Final Five no longer turns the sky red, lights fires or raises giant waves.</li>
     <li><b>Final Duel</b> gets its own scene when two players are left, and the winner is crowned.</li>
     <li>Nobody can move or be hurt while a Final Five scene plays.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 4.4</div><h3>All Aboard</h3><ul>
     <li><b>New hero: Mason</b>, who really likes food. Snack Attack heals him, Belly Bounce sends people flying and Mega Burp clears the room. Find him in the Shop.</li>
     <li><b>Boats</b>: rafts, rowboats, speedboats and pirate skiffs are moored around the coast. Each seats four, and you can ram swimmers.</li>
     <li><b>Deep water</b>: swim too far out and you tire, then sink. The screen closes in as you run out of air, and drowning has its own scene.</li>
     <li><b>Six more sea weapons</b>: Torpedo Launcher (hunts under water), Whirlpool Launcher (drags everyone in), Conch Horn (blows them away), Electric Eel (jumps between enemies), Treasure Blunderbuss (hits give you shield) and Swordfish Rapier.</li>
     <li><b>Starfall Katana</b>: a completely new duel cutscene.</li>
     <li><b>Final Five</b>: live health, a crown for whoever leads, and new banners.</li>
     <li><b>New lobby</b> with your hero in the middle, and remade Shop, Locker, Quests, Achievements, Stats and News pages.</li>
     <li>You can watch the season intro again from Settings, under Gameplay.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 4.3</div><h3>The Drowned Coast</h3><ul>
     <li><b>A broken-up island</b>: straits and bays now cut the map into pieces joined by bridges, with nineteen small islands, teal shallows and a Drowned Village off the coast.</li>
     <li><b>More water everywhere</b>: four new lakes, a mountain river with waterfalls into Lake Muffin, creeks, fords, ducks, rowboats and jumping fish. The big map has a lettered grid for calling out places.</li>
     <li><b>Reef Rise</b> replaces Rift Shifts: every minute the sea claims a few places. A coral reef and a sunken temple rise there, full of treasure and guarded by a drowned pirate crew.</li>
     <li><b>13 sea weapons</b> replace the Time Rift ones: Harpoon Gun, Bubble Blaster, Water Cannon, Deck Cannon, Pufferfish Launcher, Jellyfish Launcher, Angry Seagull Launcher, Coral Shotgun, Trident, Cutlass, Anchor Hammer, Fishing Rod and Crab Claws.</li>
     <li><b>Pirate Siege</b> replaces Dynasty Siege, with the Leviathan as its boss.</li>
     <li><b>New death replay</b>: over your rival’s shoulder, then bullet time, then who got you, with what and from how far.</li>
     <li><b>New bus departure</b>: everyone piles in, and something big is waiting under the pier.</li>
     <li>Fixed flickering ground on the starter island and the white glare in Thunder Dome.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 4.2</div><h3>Ultra graphics upgrade</h3><ul>
     <li><b>No more white glare</b>: a new Filmic look keeps bright walls, roofs and skies in full colour.</li>
     <li><b>Bounced light</b>: walls, floors and grass throw their colour onto what is next to them.</li>
     <li><b>Contact shadows</b>: small, sharp shadows under window sills, fences, crates and furniture.</li>
     <li><b>Surface relief</b>: bricks, boards, tiles and roofs have real depth, and hard surfaces shine in the sun.</li>
     <li><b>World reflections</b>: the sea mirrors ships, trees and the shore.</li>
     <li>Every effect has its own switch in Settings &gt; Ultra. High and Ultra also use less memory for reflections.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 4.1</div><h3>The Island Rebuilt</h3><ul>
     <li><b>Real houses</b>: separate rooms, pitched tiled roofs you can stand on, and some homes with stairs and a second floor. Look upstairs for loot.</li>
     <li><b>Furnished inside</b>: living rooms, kitchens, bedrooms, offices, shops, a diner, barracks, warehouses, barns and churches. Furniture gives cover and can be broken.</li>
     <li><b>New surfaces</b>: boards, brick, logs, stone, tiles, planks and metal on every building.</li>
     <li><b>New landmarks</b>: barn, church with a spire, tents and campfires, castle walls, fuel station and stadium seats, plus new trees and rocks.</li>
     <li><b>Bug fixes</b>: a hidden 280 m wall no longer cuts through Lonely Lodge. Lobbies now turn away players on a different game version. A lagging host can no longer get honest players flagged for speed.</li></ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 4.0</div><h3>Season 4: High Tide</h3><ul>
     <li><b>The island floods</b>: each time a storm circle finishes closing, a horn sounds and the sea rises. Low places go under first, and the circle always keeps dry land. The map shows what is under water and what is next.</li>
     <li><b>Swimming and diving</b>: hold crouch to dive. You have 14 seconds of air, shown as bubbles. Cars float like slow boats.</li>
     <li><b>Season 4 Battle Pass</b>: 20 free rewards, with Deep Diver Doran at level 10 and Captain Cal at level 20. XP starts fresh, and everything you earned before stays yours.</li>
     <li><b>The new Final Five</b>: a blood-red sky, portraits crossed out as players fall, tidal waves around the arena, a final duel card, and the last elimination shown again.</li>
     <li><b>Season intro</b>: a one-minute film made in the game. Watch it again from the lobby banner.</li>
     <li><b>New lobby banner</b>: moving scenes you can swipe. The wrong skin price it used to show is gone.</li>
     <li><b>New weapon models</b>: all 27 everyday weapons were rebuilt, each with its own shape. The Rubber Chicken Cannon is finally a chicken.</li>
     <li><b>Cleaner match screen</b>: new hotbar with pictures of the real weapons and items, slimmer health and shield bars, smaller ability buttons and less clutter.</li>
     <li><b>Custom icons</b>: more than 180 hand-drawn icons replace the emojis everywhere.</li>
     <li><b>Map</b>: Shipwreck Bay on the east coast, with a ship you can board and four chests. Buildings now have window frames, shutters, porches, awnings, chimneys, gardens and fences.</li>
     <li><b>New world map</b>: a redrawn picture with real roads, woods and rooftops, and place names that no longer overlap.</li>
     <li><b>Reduce flashing</b>: a new switch in Settings, Gameplay.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 3.2</div><h3>Squishy animations, new mobile controls and stronger anti-cheat</h3><ul>
     <li><b>Squishy characters</b>: everyone stretches, splats, wobbles and pops, and every character moves in their own way. Emotes got the jelly treatment too.</li>
     <li><b>Weapon animations</b>: every weapon has its own way to draw, fire and reload, with moving parts, spent shells and new muzzle flashes.</li>
     <li><b>New mobile controls</b>: aim while holding Fire, icons with cooldown rings, buttons you can move and resize, aim assist, optional auto-fire, auto pickup, a sprint lock and vibration on Android. The minimap moved out of the way.</li>
     <li><b>Accounts</b>: change your password, delete your account, block players, see when friends were last online, and add people from your party with one tap.</li>
     <li><b>Anti-cheat</b>: catches speed hacks, flying, walking on air and snap aim, and warns the host first. Fixed Jameson's Kids Hold being mistaken for cheating.</li>
     <li><b>Fixed</b>: characters not showing when the game was opened from a folder, and the last-five finale being skipped when two players fell at once.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 28, 2026 · VERSION 3.1</div><h3>New online accounts and friends</h3><ul>
     <li><b>Online accounts</b>: log in with the same username and password on any device and your progress follows you.</li>
     <li><b>Friends</b>: friend requests now arrive even if the other player is offline, and the online dot and party invites update right away.</li>
     <li><b>Older accounts</b>: log in with your old name and password, or press Move to cloud on the Profile tab. Your progress is kept.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 2, 2026 · VERSION 3.3</div><h3>Melee remake and new Dynasty models</h3><ul>
     <li><b>Real swings</b>: every melee weapon now has a windup, a strike that sweeps an arc in front of you, and a recovery. Missing costs you a little extra recovery.</li>
     <li><b>3-hit combo</b>: click again in time to chain a left slash, a right slash and a harder finisher.</li>
     <li><b>Heavy attack</b>: hold the fire button to pull back, then release for a heavy strike with double damage, a wider arc and more knockback. Heavy hits break through guards.</li>
     <li><b>Guard and parry</b>: hold aim to raise a guard with any melee weapon. A guard raised just before a hit is a <b>parry</b>: no damage, and the attacker is staggered. The Wok guards best.</li>
     <li><b>Extras</b>: a small lunge on every strike, a backstab bonus (+25%) from behind, and swings now cleave several enemies in the arc.</li>
     <li><b>New first-person animations</b> for each swing, the charge and the guard, and new hit sparks.</li>
     <li><b>New models for every Dynasty weapon</b>: lacquered, gold-banded flintlocks, a jade crossbow with a curved prod, an ornate Guandao, a Jian with a wrapped grip and tassel, a steamer-basket Dumpling Launcher, a Gong Hammer with a real gong, a bead-framed Abacus Gatling and more.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 2, 2026 · VERSION 3.2</div><h3>Dynasty Kitchen: 12 new weapons</h3><ul>
     <li><b>Hot Dumpling Launcher</b>: bouncing dumplings that burst and leave a scalding, slowing steam puddle for about 4 seconds.</li>
     <li><b>Chopstick Volley</b>: a quiet SMG that fires two chopsticks per shot.</li>
     <li><b>Twin Chopsticks</b>: fast dual stabs; every third hit pinches for 80% more.</li>
     <li><b>Wok</b>: a heavy pan. Hold aim to guard and take 80% less damage from the front.</li>
     <li><b>Noodle Lasso</b>: a 6 m melee reach that yanks the target toward you.</li>
     <li><b>Chili Oil Flamethrower</b>: a short stream that leaves the target burning for 3 seconds.</li>
     <li><b>Abacus Gatling</b>: spins up from 3 to 15 shots a second over one second of firing.</li>
     <li><b>Mahjong Tile Thrower</b>: tiles that ricochet once off a wall.</li>
     <li><b>Sky Lantern Launcher</b>: slow, gently homing lanterns that burst in gold.</li>
     <li><b>Gong Hammer</b>: a huge swing whose shockwave slows everyone within 4 m.</li>
     <li><b>Firecracker Belt</b>: a lobbed string that pops ten times over a couple of seconds.</li>
     <li><b>Fortune Cookie Launcher</b>: every hit rolls a fortune: bonus damage, a shield, healing, or a harmless taunt.</li>
     <li>Like the other Dynasty weapons, these drop from Terracotta Soldiers, Rift relics and the Jade Dragon.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 2, 2026 · VERSION 3.2</div><h3>Dynasty Kitchen: 12 new weapons</h3><ul>
     <li><b>Hot Dumpling Launcher</b> bounces, bursts and leaves a scalding steam puddle that slows. <b>Chopstick Volley</b> is a quiet two-pellet SMG. <b>Twin Chopsticks</b> hit x1.8 on every third swing.</li>
     <li><b>Wok</b>: hold aim to block most hits from the front. <b>Noodle Lasso</b> pulls enemies to you. <b>Gong Hammer</b> slows everyone close, even on a miss.</li>
     <li><b>Chili Oil Flamethrower</b> sets players <i>and zombies</i> on fire. <b>Abacus Gatling</b> spins up to full fire rate. <b>Mahjong Tile Thrower</b> ricochets once.</li>
     <li><b>Sky Lantern Launcher</b> homes in on players, zombies and Terracotta Soldiers. <b>Firecracker Belt</b> pops ten times in a chain. <b>Fortune Cookie Launcher</b> gives a random fortune on every hit.</li>
     <li>All of them are Dynasty weapons: they never appear in normal loot, and hit 20% harder in Dynasty zones.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 2, 2026 · VERSION 3.1</div><h3>Ancient China, Bamboo Blowgun and a fungus-free map</h3><ul>
     <li><b>The fungus is gone</b>: no more corrupted places, spore traps, vents, Spore Pods, Zombie Hives, the Mycelium Titan, infection, or fungal weapons and gear. Zombies no longer grow mushrooms. Outbreak mode stays, and its zombies rise in the named places.</li>
     <li><b>Bamboo Blowgun</b>: a new silent Dynasty weapon. Fast darts, a big headshot bonus and a 12-dart mag.</li>
     <li><b>A richer Dynasty map</b>: a five-storey stepped pagoda with swept roofs, gate houses, memorial archways, pavilions, humped bridges, Great Wall watchtowers and walls, stone lions, drums, banners, plum trees, and dense bamboo groves with fences.</li>
     <li><b>Better models</b>: Terracotta Soldiers have layered armour, tassets, boots and moustaches, Generals have a cape and plume, and the Jade Dragon has a continuous body and clawed legs.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 2, 2026 · VERSION 3.0</div><h3>Season 3: Time Rift</h3><ul>
     <li><b>Season 3 Battle Pass</b>: 20 free levels, with XP and level starting fresh. Rewards include a nameplate, a hat, three gliders (Lantern Kite, Paper Dragon, Time-Rift Portal), backpacks, landing and elimination effects, weapon finishes, two emotes (Gong Strike, Dynasty Drum) and three sprint trails.</li>
     <li><b>Battle Pass skins</b>: <b>Ancient Zach</b> at level 10 and <b>Friday Jay</b> at level 20. Skins change looks only, never abilities or stats.</li>
     <li><b>Skin Shop</b>: <b>Coolgirl</b> and <b>Not So Cool</b> (two Coolguy15 looks) are in the Item Shop for Swag Tokens, no level needed.</li>
     <li><b>Season 2 skins</b>: Fungus Jay and Mycelium Zach can no longer be earned. If you already own them, they stay in your Locker.</li>
     <li><b>Rift Shifts</b>: places on the map flip between today and Imperial China. In a Dynasty place guns age (slower reloads) and healing mist mends you.</li>
     <li><b>Dynasty weapons and enemies</b>: Twin Flintlock, Jade Crossbow, Repeater Crossbow, Fire Lance, Firework Launcher, Guandao and Jian. Terracotta Soldiers, Rift Wraiths and the Jade Dragon.</li>
     <li><b>Dynasty Siege</b>: a new mode with fast Rift Shifts and Terracotta waves marching on the safe zone. Pick it in Gamemodes.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 9, 2026 · VERSION 2.15</div><h3>Tropical starter island and better lobbies</h3><ul>
     <li><b>New starter island</b>: the waiting island is completely replaced by a tropical island: turquoise sea, white sand beaches, lots of palm trees, thatched huts, a tiki-torch plaza, a beach DJ booth, a lighthouse, a lagoon with a waterfall, beach umbrellas, surfboards and a hot-air balloon. The Battle Bus waits at the end of a wooden pier.</li><li><b>Shaders on the island</b>: the starter island now uses your graphics settings (bloom, tone mapping, colour grading, ambient occlusion, sun shafts, anti-aliasing), the same as in a match.</li>
     <li><b>Runs better on weak devices</b>: first launch now picks a lighter preset on slow phones and computers, there is a one-click Performance mode in Settings &gt; Graphics, and the island no longer redraws shadows every frame (this also sped up matches that followed it).</li><li><b>Connection</b>: ping shows next to the FPS counter in online matches, and you get a warning if the host stops answering.</li><li><b>Quests</b>: three daily quests and one weekly quest in the new Quests tab. They fill up as you finish matches and pay small bonus tokens when completed.</li><li><b>Sounds</b>: invites, friend requests and completed quests now have their own sound.</li><li><b>Profiles</b>: upload your own picture with a crop and zoom editor (or drop an image on the preview), pick a banner colour, add a title under your name, earn badges, and see your win rate.</li><li><b>Invites</b>: a party invite now pops up in the corner with a 30 second countdown and Join / Decline buttons. A red dot with a number shows on the Profile tab and Friends tab while you have friend requests.</li><li><b>Lobbies</b>: guests can press I'm ready and the host sees how many are ready on the Board Bus button. Hosts can remove a player with the x button. More open slots are shown.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 8, 2026 · VERSION 2.14</div><h3>New victory and defeat screens</h3><ul>
     <li>Remade <b>Victory Royale</b>: spinning golden rays, your character with a #1 badge, a shimmering title, climbing stat numbers and richer confetti.</li>
     <li>Remade <b>Eliminated</b> screen: huge placement number (gold for a top 10 finish), a card showing who got you and with what, and all three buttons on one row.</li>
     <li>When someone else wins, the screen shows the winner and your placement. Fixed old title styles that clashed with each other.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 8, 2026 · VERSION 2.13</div><h3>Profiles, friends and better online play</h3><ul>
     <li>The Account tab is now the <b>Profile</b> tab: your picture, name, description and stats, plus Friends and Account &amp; save. Pick a character or skin as your picture, or upload your own.</li>
     <li><b>Friends</b> (needs a logged-in account): add friends by username, accept requests, see who is online and what they are doing, view their profile card, and join their party in one click.</li>
     <li><b>Invites</b>: press <b>Invite friends</b> in the party lobby and they get a pop-up with a Join button. Invite links now join automatically when opened.</li>
     <li><b>Connecting is more reliable</b>: more servers to find a route, a relay for strict networks, automatic retries, plain-language error messages, a Cancel button, a live ping in the lobby, and dropped connections are noticed sooner.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 7, 2026 · VERSION 2.12</div><h3>Accounts and save transfer</h3><ul>
     <li>New <b>Account</b> tab: create an account or log in to keep your tokens, characters, skins and emotes on any computer. Progress uploads a few seconds after every change and downloads when you log in.</li>
     <li>If two computers have different progress, the game asks which save to keep instead of overwriting one silently.</li>
     <li>No server? <b>Download save file</b> / <b>Load save file</b> and <b>Copy save code</b> move your progress by hand.</li>
     <li>Accounts need the included <code>server/server.mjs</code> running somewhere (see server/README.md). Graphics settings and key bindings stay on each computer.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 6, 2026 · VERSION 2.11</div><h3>New character: Jameson Lee Cooper</h3><ul>
     <li><b>Jameson Lee Cooper</b> (Summoner / Support, 110 HP, 1500 Swag Tokens) fights with his <b>kids</b>: Scout, Gazer (laser eyes), Brawler, Skitter and the Little Medic who heals the family.</li>
     <li><b>Summon Kids</b> calls 3 at a time (up to 8), <b>Rally!</b> sends them after the enemy you face with a speed and damage boost, and <b>Family Reunion</b> teleports and heals them all. Passive <b>Proud Dad</b>: 15% less damage while a kid is alive.</li>
     <li><b>Jameson balance</b>: kids are a bit weaker (less health, damage and speed, 38 second lifetime, Rally boost 25%), and they are no longer visible through walls or from across the map.</li>
     <li><b>Jameson upgrades</b>: a kid counter panel, <b>K</b> to make the kids hold a spot or follow you, a red ping on your Rally target, kid voices, a light-pillar summon, anti-stuck teleport, and a last act for each kid (Brawler shockwave, Medic heal, Scout rally, Skitter goo).</li>
     <li>New skins: <b>Doodle</b> (Coolguy15) and <b>Melon</b> (Zach), 800 and 600 Swag Tokens.</li>
     <li><b>Cheaper skins</b>: Coolgirl 700, Not So Cool 500. Skins now cost different amounts.</li>
     <li>New <b>The Son</b> skin for Jameson (900 Swag Tokens). Kids can be shot and hit like anything else, but your own team's shots pass through them.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 5, 2026 · VERSION 2.10</div><h3>Ultra settings</h3><ul>
     <li><b>Ultra has its own tab</b> in Settings with its own full set of values, kept separate from the Graphics tab. Picking Ultra in Graphics uses whatever you set there.</li>
     <li><b>Ultra presets</b>: Realistic, Balanced, Cinematic, Cosmic and Maximum. Changing any value switches to Custom.</li>
     <li><b>Supernova frequency</b> (Rare, Normal, Frequent) and sky quality are new.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 5, 2026 · VERSION 2.9</div><h3>Steel Eclipse</h3><ul>
     <li><b>Steel Eclipse</b>: a new game mode in Gamemodes. Every weapon is a melee weapon, nobody finds ammo, and everyone has 150 health.</li>
     <li><b>The last five fight under a galaxy</b>: when five are left, the world turns deep blue, the sky fills with a nebula and a spiral galaxy, the fires burn blue, and "Blood Drain" plays instead of the usual finale song.</li>
     <li><b>Starfall Katana</b> (only in this mode, found in chests and a lot more often in supply drops): land a clean hit and a duel cutscene plays. Both fighters are held in place while the camera sweeps in, trade two clashes and a final blow. You take 20 damage, they take 50.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 4, 2026 · VERSION 2.8</div><h3>Graphics and performance overhaul</h3><ul>
     <li><b>Much faster</b>: the island is now split into tiles and map cells, so everything off screen is skipped (about half the triangles in a city fight), far terrain uses fewer triangles, the sky is cached instead of recalculated for every pixel, and shadows are drawn once per frame instead of up to three times.</li>
     <li><b>Adaptive resolution</b> keeps your target frame rate by lowering the render scale for a moment when a fight gets heavy, then restoring it.</li>
     <li><b>New Graphics settings</b>: presets (Low, Medium, High, Ultra, Custom) plus bloom, lens flare, sun shafts, ambient occlusion, motion blur, MSAA / FXAA, tone mapping, colour grades, vignette, chromatic aberration, film grain, sharpening and shadow quality, distance and update rate.</li>
     <li><b>Low</b> skips all post-processing, so it costs what it did before.</li>
     <li><b>High got better too</b>: it now includes ambient occlusion, auto exposure, reflections on cars and metal, longer shadows, medium-density waving grass, and pollen and butterflies.</li>
     <li><b>Ultra looks realistic now</b>: atmospheric haze with sun glow, a Realistic colour grade, a Milky Way and aurora at night, shooting stars, and rare supernovas with their own lens flare and light that everyone in the match sees at the same time.</li>
     <li><b>Ultra goes further</b>: temporal anti-aliasing (TAA), auto exposure, water that mirrors the real sky, clouds and sun, reflections on cars and metal, trees that sway in gusts of wind, thick waving grass that bends away from your feet, and map life (pollen, fireflies at night, butterflies). These are also separate options in Settings &gt; Graphics.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 1, 2026 · VERSION 2.7</div><h3>Cleaner HUD and quality of life</h3><ul>
     <li><b>Season 3 teaser</b>: a new Coming Soon banner on the lobby carousel.</li>
     <li><b>Cleaner HUD</b>: the weather and wind label no longer sits on top of the hotbar (it is in the top-left corner now and can be switched off). Repeated pick-up messages stack as "Picked up Medkit x3" instead of filling the screen.</li>
     <li><b>Infection screen effect</b> slider (Settings &gt; Gameplay): turn the fungus on your screen down, or off, while keeping the infection timer.</li>
     <li><b>HUD size</b> slider (70 to 130%), a <b>low health warning</b> (red pulse at the screen edge under 30 HP), and a <b>Reset gameplay settings</b> button.</li>
     <li><b>Quick swap</b> (H by default, rebindable): jump back to the slot you used before this one.</li>
     <li><b>Pause menu</b> shows players alive, your eliminations and match time, and asks you to click "Leave Match" twice so a stray click does not drop you from a match.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 1, 2026 · VERSION 2.6</div><h3>Spreading Fungus, Zombie Hives, Smarter Zombies</h3><ul>
     <li><b>The fungus spreads</b>: from about 25 seconds in, the fungus creeps out of every infected place as a glowing mycelium with mushrooms sprouting at its edge, and it takes over the places it reaches, which then spread on their own. It is only for looks: it never slows or infects you. Spore pods and spore traps grow in the new ground once the fungus gets there, and the maps show how far it has spread.</li>
     <li><b>Zombie Hives</b>: big pulsing fungus mounds grow in every heavily infected place and a couple of medium ones (they show as orange dots on the maps). Get within about 55 metres, or shoot one, and it starts growing Crawlers, and it works faster once it drops below half health. Destroy it to get a fungal weapon, a medkit and a big shield, but it bursts into a short cloud of spores when it dies.</li>
     <li><b>Infection timer</b>: the status effects in the bottom-left corner now show "Infected" with your stacks and how many seconds are left until it wears off.</li>
     <li><b>Creeping fungus is harmless now</b>: standing on the spreading fungus no longer slows or infects you, and the warning banner is gone. Spore vents, spore traps, mines and the Titan still work.</li>
     <li><b>Zombies find their way</b>: they plan a route around buildings, walls and rocks instead of running into them, and step aside when they get wedged.</li>
     <li><b>Better hunting</b>: they stick to one target, notice sprinting or shooting from further away, are less sure about crouching players, run to where they last saw you, and shamble towards the nearest living player when nobody is in view.</li>
     <li><b>Pack tactics</b>: Biters and Bloaters fan out and flank, Crawlers weave, Biters and Crawlers lunge when close, and they no longer stack into one blob. Spitters keep their distance, strafe while they shoot and look for a clear line of sight. Brutes only charge along a clear path.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 1, 2026 · VERSION 2.5</div><h3>Quality of Life: Storm &amp; Fungus</h3><ul>
     <li><b>Storm cleans up</b>: the white next-zone ring no longer stays in the lobby after a match, and they no longer pile up from match to match.</li>
     <li><b>Storm stops when the match is over</b>: no more shrinking, damage, purple vignette or storm timer once someone wins. The wall fades out and the minimap clears.</li>
     <li><b>Fewer surprise infections</b>: spore vents only erupt where the fungus has actually reached them, so they never go off without a warning.</li>
     <li><b>Easier to spot creeping fungus</b>: the part that actually slows and infects you is now brighter and ends in a pulsing green ring, and a banner shows while you stand on it.</li>
     <li><b>You are told why</b>: when you get infected by a spore trap, a vent, creeping fungus or someone nearby, a message says which.</li>
    </ul></section>
    <section class="update-entry"><div class="date">DECEMBER 1, 2026 · VERSION 2.4</div><h3>Season 2 Part 4: The Titan</h3><ul>
     <li><b>The Mycelium Titan</b>: five minutes in, a giant fungus boss wakes up in the most infected place. It stomps, spits spore volleys and calls up crawlers when it is hurt. While it lives the fungus spreads faster; kill it and the fungus falls back, and it drops three fungal weapons, medkits and shields.</li>
     <li><b>Outbreak</b>: a new game mode. Every elimination, from any cause, rises as a zombie. A horde wakes at 40 seconds, more rise every so often, the fungus spreads much faster and the Titan comes at three minutes.</li>
     <li><b>New zombies</b>: the <b>Brute</b> (tough, and charges you down), the <b>Crawler</b> (small, very fast) and the <b>Spore Mother</b> (heals zombies near her and summons crawlers).</li>
     <li><b>Fungus gear</b>: <b>Bounce Shroom</b> (a mushroom that launches you), <b>Spore Grenade</b> (a cloud that infects everyone inside) and <b>Spore Cloak</b> (cures infection, makes you immune for 12 seconds, adds shield and makes zombies ignore you).</li>
     <li><b>Polish</b>: the minimap and big map show the spreading fungus and zombies; bots now fight zombies; new zombie sounds; a Titan health bar.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 30, 2026 · VERSION 2.3</div><h3>Season 2 Part 3: The Fungus Spreads</h3><ul>
     <li><b>Fungus zombies</b>: if you are eliminated by a fungal weapon, a spore trap, a vent, a mine, creeping fungus or another zombie, you rise as a zombie after a short conversion. You cannot steer it: the camera follows it while it hunts the living, your old team first. Three kinds: <b>Biters</b> run at you and bite (25 damage and infection), <b>Spitters</b> keep their distance and spit spore globs, and <b>Bloaters</b> swell up and burst. Zombies lurch with their own walk, drift toward the safe zone with the storm, and have fungus growing out of them. Shoot them to drop them; a zombie that kills you makes another one.</li>
     <li><b>The fungus spreads</b>: nine more places are infected (21 of 28 now), every infected place is bigger, and during the match the fungus keeps growing. Mycelium creeps over the ground and mushrooms sprout at its edge. Creep slows you and slowly infects you.</li>
     <li><b>Bigger impact</b>: infection now does more damage per stack, halves your healing, slows you down and spreads to anyone who stands next to you. Spore vents erupt on a timetable with a warning, throwing you up and infecting you.</li>
     <li><b>New fungal weapons</b>: Spore Sprayer (a fast spray), Bloom Rifle (a long-range two-stack shot), Mycelium Mine Launcher (plants mines that burst when an enemy steps close) and the Rot Maul (a melee weapon that infects). They come out of Spore Pods with infinite ammo.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 23, 2026 · VERSION 2.0</div><h3>Season 2: The Fungus</h3><ul>
     <li><b>Battle Pass</b>: a free 20-level pass in its own lobby tab. You earn Battle Pass XP from the same things that earn Swag Tokens: playing a match, eliminations, time survived, the top 10 and wins.</li>
     <li><b>Fungus skins</b>: Fungus Jay at level 10 and Mycelium Zach at level 20. Skins change how a character looks, never their abilities or stats. Equip them in the Locker.</li>
     <li><b>Gliders rebuilt</b>: real dome canopies with coloured panels that inflate when you deploy and fold when you dive. Every glider style uses the new shape.</li>
     <li><b>Dive and redeploy</b>: crouch while gliding to dive fast and forward, then jump to redeploy and slow down. The glider opens by itself just above the ground.</li>
     <li><b>Bus drop</b>: a gold ring on the ground shows where you would land if you jumped now, and the hint shows your height.</li>
     <li><b>Weather that matters</b>: wind with gusts pushes gliders and falling players. Bad weather hides you from bots. A forecast line shows the current weather, the wind and what comes next.</li>
     <li><b>Bots wear skins</b>: about 45% of bots with Jay or Zach wear Fungus Jay or Mycelium Zach.</li>
     <li><b>Spore trails</b>: Spore Trail, Root Trail and Spore Cloud Trail for your sprint, at levels 2, 11 and 17.</li>
     <li><b>Fungal weapons</b>: Fungal Blaster, Root Shooter, Spore Launcher and Cap Shotgun have infinite ammo. Each hit adds an infection stack (up to 4) that deals damage over time, and the infected player\'s screen fills with fungus. They are found only in <b>Spore Pods</b>, which grow in Old Keep, Lonely Lodge, Sawmill Creek, Tomato Town and Camp Pinecone.</li>
     <li><b>New character: Cal</b> a red-shirted offence and tank with Brace, Stomp Shock and Rage, and the Thick Skin passive (takes 10% less damage). Costs 1200 Swag Tokens.</li>
     <li><b>New character: Doran</b> a green-shirted scout with three abilities (Honk Blast, Snack Break, Scoot). Free to play, and he is in the bot mix.</li>
     <li><b>Lobby banner</b> and a one-time Season 2 summary show what is new. Every reward on the pass can now be claimed: nameplate, hat, backpacks, gliders, landing and elimination effects, weapon finishes and two emotes. Equip them in the Locker (Cosmetics and Emote tabs).</li>
     <li><b>Map corruption</b>: the fungus has overgrown twelve places. Old Keep, Lonely Lodge and Quarry Rock are overrun, Sawmill Creek, Tomato Town, Camp Pinecone, Misty Mill and Harbor Heights are partly taken, and Mc Dongal's, Farmer's Folly, Radar Ridge and Fuel Stop 9 have the first signs. Expect giant mushrooms, roots, glowing patches, drifting spores and mushroom rings round the loot. Everything is for looks only and does not change how you move or fight.</li>
     <li><b>Spore traps</b>: hidden pods in corrupted places (about 10 per heavy site, 5 per medium, 2 per light). Get within 4 m and one bursts into a 6 m spore cloud for 5 seconds that gives anyone inside one infection stack. Only caught players see the fungus overlay. Traps re-arm after 20 seconds.</li>
     <li><b>Infected ambience</b>: purple fog, a violet sky and light, haze, brighter glowing mushrooms and a low hum inside corrupted places.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 22, 2026 · VERSION 1.11</div><h3>Five-Left Finale</h3><ul>
     <li><b>5 people left</b>: when five players are still alive, a red "5 PEOPLE LEFT" flashes across the top of the screen and fades away.</li>
     <li>The screen slowly gains a red tint, and the background music is replaced by the finale song until the next match.</li>
     <li><b>Fire</b>: fires light up one after another across the island and keep burning until the match ends.</li>
     <li>The screen reacts to the beat of the song, with a red flash, a small camera kick and extra sparks from nearby fires.</li>
    </section>
    <section class="update-entry"><div class="date">NOVEMBER 22, 2026 · VERSION 1.10</div><h3>Map, Bots &amp; Scenery</h3><ul>
     <li><b>Roads rebuilt</b>: roads meet at real junctions, curve smoothly, never cross each other, and stay clear of lakes and steep hills.</li>
     <li>Districts are spaced out, and buildings no longer overlap or sit on roads. Buildings stand on a plinth, so none float on a slope.</li>
     <li><b>Bots and windows</b>: bots can no longer slip through window sills while jumping or recovering from a jam.</li>
     <li><b>Scenery</b>: street lamps along the roads, grass and wildflower tufts in open ground, and a flock of birds overhead.</li>
     <li><b>Collapsing buildings</b>: each building is held up by support pillars. Destroy all of them and the building tips over and comes down as rubble. Anyone underneath takes crush damage.</li>
    </section>
    <section class="update-entry"><div class="date">NOVEMBER 22, 2026 · VERSION 1.9</div><h3>Mobile Support</h3><ul>
     <li><b>Mobile support</b>: pick PC or Mobile when you first open the game. Mobile has a joystick on the left (push to the edge to sprint), drag on the right to look, and buttons for every action.</li>
     <li>Tap a hotbar slot to pick it. Change your platform any time in Settings &gt; Controls.</li>
     <li><b>Collapsing buildings</b>: destroy all of a building's supports and it falls. Anyone underneath takes crush damage.</li>
     <li>Bots that jam at the same spot twice give up that loot and roam somewhere else.</li>
    </section>
    <section class="update-entry"><div class="date">NOVEMBER 22, 2026 · VERSION 1.8</div><h3>Revive &amp; Reboot Screens</h3><ul>
     <li><b>Downed screen</b>: a clearer panel with your bleed-out timer, the revive progress, and what to do.</li>
     <li><b>Reboot screen</b>: after you are eliminated, you now see the three steps to get back into the match, what is happening, and the card and van times.</li>
     <li>The elimination card now waits until a reboot is no longer possible.</li>
     <li><b>Reviver card</b>: a clearer card with the seconds left for the revive.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 22, 2026 · VERSION 1.7</div><h3>Cars Remake</h3><ul>
     <li><b>Six kinds of car</b>: Hatch, Sedan, Pickup, Van, Sports and Jeep, each with its own body details.</li>
     <li><b>16 paints</b> with solid, two-tone roof, racing stripe and taxi styles.</li>
     <li><b>Better tyres</b>: cars slide in fast turns and on wet roads, and grip pulls them back into line.</li>
     <li><b>Car bumps</b>: cars push apart when they hit each other, and hard hits damage both.</li>
     <li><b>Getting in</b> is an animation now: walk to a door and climb in. The prompt shows which seat you will get.</li>
     <li><b>Getting out</b> steps you out to a clear spot beside or behind the car.</li>
     <li>Your camera switches to third person while you climb in, and nobody can climb into a car going faster than a walk.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 22, 2026 · VERSION 1.6</div><h3>Weather Remake</h3><ul>
     <li><b>Changing weather</b>: the weather now changes during the match. Every match has its own sequence, and everyone plays the same one.</li>
     <li><b>Seven weather types</b>: Clear, Overcast, Drizzle, Thunderstorm, Coastal fog, Night and Sandstorm.</li>
     <li><b>Smooth transitions</b>: the sky, clouds, sun, fog and wetness fade into the next weather over about 14 seconds.</li>
     <li><b>New sky</b>: clouds drift with the wind, stars come out at night, and sandstorms turn the sky yellow-brown.</li>
     <li><b>Lightning</b>: thunderstorms flash a warning ring near you, then strike with a bolt, a flash and a thunderclap.</li>
     <li><b>Rain and sand</b> fall around the camera and are blown along by the wind.</li>
     <li><b>Driving in the wet</b>: cars lose grip and top speed as the roads get wetter, so drizzle is slippery and storms are much worse.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 22, 2026 · VERSION 1.5</div><h3>Map Remake</h3><ul>
     <li><b>New terrain</b>: rolling ground, a sandy east coast with dunes, and hills and ridges across the island.</li>
     <li><b>Lake Muffin</b> sits in the middle of the island, with Lakeside Docks, a pier and canoes on its shore.</li>
     <li><b>Better roads</b>: roads route around the lake and the sea, follow gentler slopes, and stay clear of the scenery.</li>
     <li><b>New districts</b>: Thunder Dome stadium, Old Keep ruins, Camp Pinecone and a church in the towns.</li>
     <li><b>New landmarks</b>: a radio tower, a windfarm, a water tower, a shipwreck, a stone arch and a sand pyramid.</li>
     <li><b>Cars</b> now spawn mostly in district car parks, and the rest sit on quiet roads between districts.</li>
     <li><b>Chests</b> are on hilltops, along the lake and the coast, and at landmarks, instead of scattered at random.</li>
     <li><b>Fixed</b>: chests now show up during the bus ride and the drop, not only once you land.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 21, 2026 · VERSION 1.4</div><h3>Shop, Emotes &amp; Lobby Redesign</h3><ul>
     <li><b>Item Shop</b> (first tab): spend Swag Tokens on Chill Guy, Jay and emotes. Skins are coming later.</li>
     <li><b>Swag Tokens</b> are earned from eliminations, surviving longer, finishing in the top 10 and winning.</li>
     <li><b>Emotes</b>: Best Weapon, Streamer Jumps, Bart, Dab and Floss. Press G to play one and press G again to cancel.</li>
     <li>Emotes stun you while they play, and cancel if you are shot. Nearby players hear emote music.</li>
     <li>Pick your emote in the Locker. The victory poses are still there.</li>
     <li><b>Game Modes</b> now have their own section in both lobbies, with a card for each mode.</li>
     <li>Simpler, clean font and flatter menus.</li>
     <li>The Solo and Party lobbies now fit the whole screen with no scrolling.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 21, 2026 · VERSION 1.3</div><h3>Heroes Update: Chill Guy &amp; Jay</h3><ul>
     <li><b>Chill Guy</b> (75 HP, stealth glass cannon): Disappear, Cold Blooded, Sneaky Strike and the Quiet Steps passive.</li>
     <li><b>Jay</b> (110 HP, chef support): Pan Boomerang, Food Fight (burger, pizza, chilli, banana), Kitchen Special and the Chef's Touch passive.</li>
     <li>Every ability has its own cooldown, animation, sound, particles and icon. All abilities work offline, online and for bots.</li>
     <li>New character select artwork in the Locker and lobby. Online party members count as teammates for Jay's healing.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 20, 2026 · VERSION 1.2</div><h3>Loot &amp; Lobby Update</h3><ul>
     <li>Floor loot is much rarer – chests and ammo crates are now the best source of gear.</li>
     <li>Floor weapons and ammo show up occasionally, mostly at lower rarities.</li>
     <li>Picked-up loot now disappears with a coloured pop effect.</li>
     <li>Smarter bots: A* pathfinding through doors and around props, plus automatic unstick recovery.</li>
     <li>Bots now have personalities (Rusher, Camper, Sniper, Looter, Survivor, Opportunist, Trickster, Balanced) with random quirks.</li>
     <li>Bots hide and heal when low, take cover to reload, hear gunfire and investigate, and have a limited field of view.</li>
     <li>Hundreds of new bot names and thousands of generated combinations, with random cosmetics.</li>
     <li>Brand new lobby: top navigation, party panel, big Play button, tile-based Locker, redesigned Settings and Online Party screens.</li>
    </ul></section>
    <section class="update-entry"><div class="date">NOVEMBER 20, 2026 · VERSION 1.1</div><h3>Visual Overhaul</h3><ul>
     <li>Redesigned floor pickups so weapons, healing items, shields, ammo and utility items are easier to recognise.</li>
     <li>Added floating, spinning and pulsing animations to dropped loot.</li>
     <li>Added rarity rings, ground glow and orbiting sparkle effects around pickups.</li>
     <li>Rebuilt chest and ammo-crate models with extra trim, reinforced corners and latches.</li>
     <li>Added subtle idle animations to loot crates.</li>
    </ul></section>
    <section class="update-entry"><div class="date">PREVIOUS BUILD · VERSION 1.0</div><h3>Pixel Royale Launch Build</h3><ul>
     <li>Core 3D battle royale gameplay with 2D character sprites.</li>
     <li>Offline matches with bots and online private multiplayer lobbies.</li>
     <li>Character selection, locker cosmetics, settings and custom key bindings.</li>
    </ul></section>
   </div><div class="tip">More changes will appear here as Pixel Royale gets updated.</div></div>`;
  $('upBack').appendChild(this.back());
 }
 buildCredits(){$('credits').innerHTML=`<div class="pg" style="text-align:center"><div class="pg-head"><h2>Credits</h2><div id="crBack"></div></div><h1 class="logo" style="font-size:48px;transform:none">Pixel <span>Royale</span></h1><p style="margin:16px 0;font-size:18px;line-height:1.7">Characters: <b>Coolguy15</b>, <b>Zach</b>, <b>Chill Guy</b> &amp; <b>Jay</b> — your original 2D art<br>Game design &amp; code: built with Claude<br>Engine: <b>three.js</b> · Multiplayer: <b>PeerJS / WebRTC</b><br>Sound effects: procedurally synthesised with the Web Audio API<br>Music: Gymnopédie No. 1 by Erik Satie, performed by Kevin MacLeod (incompetech.com), CC BY 4.0 · Nocturne Op. 9 No. 2 by Chopin<br>Boss Rush, Evil Zach: Silverlight, from the game Outertale. Cover by the maker of Pixel Royale<br>Pixel Panic is inspired by <b>Among Huss</b> by <b>NajdokiDev</b> (gamejolt.com). It uses its own art and sound effects<br>Pixel Panic lettering: VT323 by Peter Hull, Londrina and Mali, SIL Open Font License</p><p class="tip">Everything — island, weapons, sound effects — is generated in code, so the game runs fully offline.</p></div>`;$('crBack').appendChild(this.back())}
 // ---------- settings
 buildSettings(){
  const p=$('settings');p.innerHTML=`<div class="pg"><div class="pg-head"><h2>Settings</h2><div id="stBack"></div></div><div class="st-body"><div class="tabs" id="stTabs"></div><div id="stBody"></div></div></div>`;$('stBack').appendChild(this.back());
  const tabs=['Graphics','Ultra','Audio','Controls','Gameplay','Key Bindings'];this.stTab='Graphics';
  const tb=$('stTabs');for(const t of tabs){const b=h(`<button class="tab">${t}</button>`);b.onclick=()=>{this.stTab=t;this.sfx('ui');this.renderSettings()};tb.appendChild(b)}
  $('stBack').onclick=null;
 }
 enter_settings(){this.renderSettings()}
 renderSettings(){
  const S=this.settings,body=$('stBody');body.innerHTML='';for(const b of $('stTabs').children)b.classList.toggle('on',b.textContent===this.stTab);
  this._lastQ=S.quality;
  const set=()=>{
   const pr=this.presetOf(S.quality);
   if(S.quality!==this._lastQ){ // a preset was picked: fill in every effect, then redraw the page
    this._lastQ=S.quality;S.autoQ=false;S.lite=0;if(pr)Object.assign(S,pr);this.saveSettings();this.applySettings();if(S.quality!=='Custom')this.renderSettings();return}
   if(pr&&GFX_KEYS.some(k=>String(S[k])!==String(pr[k]))){S.quality='Custom';this._lastQ='Custom';const q=body.querySelector('select');if(q&&q.querySelector('option[value=Custom]'))q.value='Custom'}
   this.saveSettings();this.applySettings()};
  const mkH=(S,set)=>{
  const slider=(l,k,min,max,step,d,fmt=v=>v)=>{const r=h(`<div class="set"><label>${l}${d?`<span class="d">${d}</span>`:''}</label><div class="row"><input type="range" min="${min}" max="${max}" step="${step}" value="${S[k]}"><span class="val">${fmt(S[k])}</span></div></div>`);const i=r.querySelector('input'),v=r.querySelector('.val');i.oninput=()=>{S[k]=+i.value;v.textContent=fmt(S[k]);set()};body.appendChild(r)};
  const tog=(l,k,d)=>{const r=h(`<div class="set"><label>${l}${d?`<span class="d">${d}</span>`:''}</label><div class="tog ${S[k]?'on':''}"></div></div>`);const t=r.querySelector('.tog');t.onclick=()=>{S[k]=!S[k];t.classList.toggle('on',S[k]);set();this.sfx('click')};body.appendChild(r)};
  const sel=(l,k,opts,d,after)=>{const r=h(`<div class="set"><label>${l}${d?`<span class="d">${d}</span>`:''}</label><select>${opts.map(o=>`<option value="${Array.isArray(o)?o[0]:o}" ${String(S[k])===String(Array.isArray(o)?o[0]:o)?'selected':''}>${Array.isArray(o)?o[1]:o}</option>`).join('')}</select></div>`);const s=r.querySelector('select');s.onchange=()=>{S[k]=s.value;set()};body.appendChild(r)};
  return{slider,tog,sel}};
  const {slider,tog,sel}=mkH(S,set);
  if(this.stTab==='Graphics'){
   sel('Quality preset','quality',['Low','Medium','High','Ultra','Custom'],'One-click setup for everything below. Low is the lightest and skips post-processing entirely; changing any single effect switches this to Custom');
   tog('Auto interface scaling','uiAuto','Fits menus and the HUD to your window size');
   slider('Interface size','uiScale',70,150,5,'Extra size for menus and the HUD, on top of auto scaling',v=>v+'%');
   sel('Resolution','res',[['native','Native (window size)'],['1080','1080p'],['900','900p'],['720','720p'],['540','540p']],'Caps the render height – lower = faster');
   sel('Pixel effect','pix',['Off','Slight','Medium','Chunky'],'Retro chunky-pixel look for the world (characters stay sharp)');
   slider('Vibrancy','vib',80,180,5,'Colour saturation boost',v=>v+'%');
   slider('Brightness','bright',80,140,2,'Overall brightness',v=>v+'%');
   slider('Render scale','scale',50,100,5,'Percentage of the chosen resolution',v=>v+'%');
   const hd=t=>body.appendChild(h(`<div class="set-hd">${t}</div>`));
   hd('Performance');
   tog('Automatic quality','autoQ','Picks lighter graphics by itself when your device cannot keep up. Turns off when you choose a preset');
   tog('Adaptive resolution','adaptive','Lowers the render scale automatically when the game dips under your target, and restores it when there is headroom');
   sel('Target frame rate','targetFps',[[30,'30 FPS'],[45,'45 FPS'],[60,'60 FPS'],[90,'90 FPS'],[120,'120 FPS'],[144,'144 FPS']],'What adaptive resolution aims for');
   sel('Frame rate limit','fpsCap',[[0,'No limit'],[30,'30 FPS'],[60,'60 FPS']],'30 is steadier on weak phones and saves battery');
   hd('Image quality');
   sel('Anti-aliasing','aa',['Off','FXAA','TAA','MSAA 2x','MSAA 4x','MSAA 8x'],'Smooths jagged edges. TAA also cleans up thin lines and shimmer (slightly soft; pair with Sharpening). MSAA is sharpest. MSAA and TAA are skipped while the Pixel effect is on');
   slider('Sharpening','sharp',0,100,5,'Crisps up detail',v=>v+'%');
   hd('Lighting and atmosphere');
   slider('Bloom','bloom',0,100,5,'Glow around the sun, lamps, fire and explosions',v=>v?v+'%':'Off');
   slider('Bloom spread','bloomRad',0,100,5,'How far the glow reaches',v=>v+'%');
   sel('Lens flare','flare',['Off','Low','High'],'Sun glare, streaks and ghost rings when you look toward the sun. High adds ghosts from any bright light');
   slider('Lens flare strength','flareInt',0,100,5,'',v=>v+'%');
   slider('Sun shafts','shafts',0,100,5,'Light rays streaming past buildings and trees',v=>v?v+'%':'Off');
   sel('Sky reflections','reflect',['Off','Water','Water + objects'],'Water mirrors the real sky, clouds and sun; objects adds reflections on cars and metal');
   tog('Foliage sway','sway','Trees and grass move in the wind, with gusts');
   sel('Dense waving grass','grass',['Off','Medium','High'],'Thick grass around you that waves in the wind and bends away from your feet');
   tog('Map life','life','Drifting pollen and butterflies in fair weather');
   tog('Night fireflies','night','Blinking fireflies after dark (needs Map life)');
   sel('Cosmic sky','cosmic',['Off','Night sky','Full'],'Milky Way, aurora and shooting stars at night. Full adds rare supernovas that flare across the sky for everyone in the match');
   slider('Atmospheric haze','atmo',0,100,5,'Distant land fades into the sky colour and glows toward the sun',v=>v?v+'%':'Off');
   sel('Supernova frequency','novaRate',['Rare','Normal','Frequent'],'How often a supernova flares (Cosmic sky: Full)');
   tog('Auto exposure','autoExp','The picture adapts when you go from dark rooms into bright sun');
   sel('Ambient occlusion','ao',['Off','Low','High'],'Soft contact shadows in corners and where things meet the ground');
   slider('Ambient occlusion strength','aoInt',0,100,5,'',v=>v+'%');
   hd('Shadows');
   sel('Shadow quality','shadowRes',[[0,'Off'],[1024,'Low (1024)'],[2048,'Medium (2048)'],[4096,'High (4096)']],'Sharpness of sun shadows');
   sel('Shadow distance','shadowDist',[[48,'Short'],[64,'Medium'],[90,'Long'],[130,'Very long'],[170,'Max']],'How far from you shadows are drawn');
   sel('Shadow updates','shadowRate',[[1,'Every frame'],[2,'Every 2nd frame'],[3,'Every 3rd frame']],'Less often is faster; moving shadows may step slightly');
   hd('Camera and colour');
   sel('Motion blur','mblur',[[0,'Off'],[25,'Low'],[50,'Medium'],[80,'High']],'Smears fast camera turns');
   sel('Tone mapping','tone',['Off','Soft','Filmic','ACES'],'How very bright light is squeezed into the screen. Soft keeps the original look; ACES is more cinematic');
   slider('Exposure','exposure',60,150,5,'',v=>v+'%');
   sel('Colour grade','grade',['Default','Realistic','Vivid','Cinematic','Warm','Cool','Noir'],'A colour look applied to the whole picture');
   slider('Vignette','vig',0,100,5,'Darkens the screen corners',v=>v?v+'%':'Off');
   slider('Chromatic aberration','ca',0,100,5,'Slight colour fringing at the edges',v=>v?v+'%':'Off');
   slider('Film grain','grain',0,100,5,'',v=>v?v+'%':'Off');
   {const pm=h(`<div class="set"><label>Performance mode<span class="d">One click for slow devices: Low preset, smaller picture, fewer particles, near view distance and a steady 30 frames a second</span></label><button class="btn sm">Apply</button></div>`);pm.querySelector('button').onclick=()=>{Object.assign(S,GFX_PRESETS.Low,{quality:'Low',adaptive:true,targetFps:30,fpsCap:30,scale:70,particles:'Low',dist:'Near',pix:'Medium',lite:1});this.saveSettings();this.applySettings();this.renderSettings();this.toast('Performance mode on')};body.appendChild(pm)}
   {const rg=h(`<div class="set"><label>Reset graphics<span class="d">Puts every graphics setting back to the High preset</span></label><button class="btn sm red">Reset</button></div>`);rg.querySelector('button').onclick=()=>{Object.assign(S,GFX_PRESETS.High,{fpsCap:0,lite:0,quality:'High',adaptive:true,targetFps:60,scale:100,vib:132,bright:108});this.saveSettings();this.applySettings();this.renderSettings()};body.appendChild(rg)}
   hd('Display');
   const fs=h(`<div class="set"><label>Fullscreen<span class="d">Toggle fullscreen mode</span></label><button class="btn sm sec">${document.fullscreenElement?'Exit Fullscreen':'Go Fullscreen'}</button></div>`);fs.querySelector('button').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>this.toast('Fullscreen blocked by browser'));setTimeout(()=>this.renderSettings(),300)};body.appendChild(fs);
   slider('Field of view','fov',60,120,1,'',v=>v+'°');
   sel('View distance','dist',['Near','Medium','Far'],'How far loot and fog render');
   sel('Particle effects','particles',['Low','Medium','High']);
   tog('Show FPS counter','fps','Also toggles with F3 in game');
  }
  if(this.stTab==='Ultra'){
   const U=S.ultra,hd=t=>body.appendChild(h(`<div class="set-hd">${t}</div>`));
   const live=S.quality==='Ultra';
   const note=h(`<div class="set"><label>${live?'Ultra is your current quality':'Ultra is not your current quality'}<span class="d">${live?'Everything you change here applies straight away':'These are the settings the Ultra quality preset uses. Pick Ultra to use them now'}</span></label>${live?'':'<button class="btn sm">Use Ultra</button>'}</div>`);
   const nb=note.querySelector('button');if(nb)nb.onclick=()=>{S.quality='Ultra';Object.assign(S,U);this.saveSettings();this.applySettings();this.renderSettings()};
   body.appendChild(note);
   const uset=()=>{
    const pr=ULTRA_PRESETS[S.ultraPreset];
    if(pr&&GFX_KEYS.some(k=>String(U[k])!==String(pr[k]))){S.ultraPreset='Custom';const q=body.querySelector('select');if(q&&q.querySelector('option[value=Custom]'))q.value='Custom'}
    if(S.quality==='Ultra')for(const k of GFX_KEYS)S[k]=U[k];
    this.saveSettings();this.applySettings()};
   const P=new Proxy(S,{get:(t,k)=>k==='ultraPreset'?S.ultraPreset:U[k],set:(t,k,v)=>{if(k==='ultraPreset'){S.ultraPreset=v}else U[k]=v;return true}});
   const H=mkH(P,()=>{if(S.ultraPreset!==this._lastU){this._lastU=S.ultraPreset;const pr=ULTRA_PRESETS[S.ultraPreset];if(pr)Object.assign(U,pr);if(S.quality==='Ultra')for(const k of GFX_KEYS)S[k]=U[k];this.saveSettings();this.applySettings();if(S.ultraPreset!=='Custom')this.renderSettings();return}uset()});
   this._lastU=S.ultraPreset;
   H.sel('Ultra preset','ultraPreset',['Realistic','Balanced','Cinematic','Cosmic','Maximum','Custom'],'Realistic: the standard Ultra look. Balanced: lighter on your computer. Cinematic: filmic colour, grain and motion blur. Cosmic: space effects turned up. Maximum: everything at its best. Changing any single value switches this to Custom');
   const uh=mkH(P,uset);
   hd('Sky and space');
   uh.sel('Cosmic sky','cosmic',['Off','Night sky','Full'],'Milky Way, aurora and shooting stars at night. Full adds supernovas');
   uh.sel('Supernova frequency','novaRate',['Rare','Normal','Frequent'],'How often a supernova flares. Only affects what you see on your own screen');
   uh.slider('Atmospheric haze','atmo',0,100,5,'Distant land fades into the sky colour',v=>v?v+'%':'Off');
   uh.sel('Sky quality','skyRes',[[256,'Low (256)'],[384,'Medium (384)'],[512,'High (512)']],'Detail of the baked sky, clouds and stars');
   uh.sel('Sky reflections','reflect',['Off','Water','Water + objects'],'Water and shiny objects mirror the sky');
   hd('World');
   uh.sel('Dense waving grass','grass',['Off','Medium','High'],'');
   uh.tog('Foliage sway','sway','');
   uh.tog('Map life','life','Pollen and butterflies');
   uh.tog('Night fireflies','night','');
   hd('Light and image');
   uh.sel('Anti-aliasing','aa',['Off','FXAA','TAA','MSAA 2x','MSAA 4x','MSAA 8x'],'');
   uh.slider('Bloom','bloom',0,100,5,'',v=>v?v+'%':'Off');
   uh.slider('Bloom spread','bloomRad',0,100,5,'',v=>v+'%');
   uh.sel('Lens flare','flare',['Off','Low','High'],'');
   uh.slider('Lens flare strength','flareInt',0,100,5,'',v=>v+'%');
   uh.slider('Sun shafts','shafts',0,100,5,'',v=>v?v+'%':'Off');
   uh.sel('Ambient occlusion','ao',['Off','Low','High'],'');
   uh.slider('Ambient occlusion strength','aoInt',0,100,5,'',v=>v+'%');
   uh.slider('Bounced light','bounce',0,100,5,'Light picks up the colour of walls, floors and grass and spills onto what is next to them. Needs ambient occlusion',v=>v?v+'%':'Off');
   uh.tog('Contact shadows','contact','Small, sharp shadows where things touch');
   uh.tog('Surface relief','relief','Bricks, boards, tiles and roofs get real depth and shine in the sun');
   uh.tog('World reflections in water','ssr','The sea mirrors the shore, trees and buildings, not only the sky');
   uh.tog('Auto exposure','autoExp','');
   hd('Shadows');
   uh.sel('Shadow quality','shadowRes',[[0,'Off'],[1024,'Low (1024)'],[2048,'Medium (2048)'],[4096,'High (4096)']],'');
   uh.sel('Shadow distance','shadowDist',[[48,'Short'],[64,'Medium'],[90,'Long'],[130,'Very long'],[170,'Max']],'');
   hd('Camera and colour');
   uh.sel('Motion blur','mblur',[[0,'Off'],[25,'Low'],[50,'Medium'],[80,'High']],'');
   uh.sel('Tone mapping','tone',['Off','Soft','Filmic','ACES'],'');
   uh.slider('Exposure','exposure',60,150,5,'',v=>v+'%');
   uh.sel('Colour grade','grade',['Default','Realistic','Vivid','Cinematic','Warm','Cool','Noir'],'');
   uh.slider('Sharpening','sharp',0,100,5,'',v=>v+'%');
   uh.slider('Vignette','vig',0,100,5,'',v=>v?v+'%':'Off');
   uh.slider('Chromatic aberration','ca',0,100,5,'',v=>v?v+'%':'Off');
   uh.slider('Film grain','grain',0,100,5,'',v=>v?v+'%':'Off');
  }
  if(this.stTab==='Audio'){const hd=t=>body.appendChild(h(`<div class="set-hd">${t}</div>`)),pc=v=>v?v+'%':'Off',A=this.audio;
   // let go of a slider and you hear one sound at the new volume
   const vol=(l,k,d,snd)=>{slider(l,k,0,100,1,d,pc);if(snd)body.lastElementChild.querySelector('input').addEventListener('change',()=>{A.resume();snd()})},say=(bus,f,q=.35)=>()=>{if(!A.ctx)return;const g=A.ctx.createGain();g.gain.value=q;g.connect(A[bus]);f(g);setTimeout(()=>g.disconnect(),2500)};
   hd('Volume');vol('Master volume','master','',()=>A.play('pick'));vol('Sound effects','sfx','Weapons, hits, chests and abilities',()=>A.play('ar',null,.6));vol('Music','music','');vol('Emotes','emo','Songs and sounds of emotes, yours and everyone else\'s',say('emoG',g=>[523,659,784,1047].forEach((f,i)=>A.tone(f,.22,.6,'triangle',g,null,i*.11))));
   vol('Footsteps','steps','',()=>{for(let i=0;i<3;i++)setTimeout(()=>A.play('step'),i*230)});vol('Ambience','amb','Rain, wind, thunder and the hum of infected places',say('ambG',g=>A.noise(1.6,700,240,.9,'lowpass',g)));vol('Voices','vox','The voices in Dead Air',say('voxG',g=>A.noise(.7,2400,900,.6,'bandpass',g)));vol('Cutscenes','cuts','Season intro and victory scenes',say('cutG',g=>[262,330,392].forEach(f=>A.tone(f,.9,.4,'triangle',g))));vol('Menu sounds','ui','',()=>A.play('ui'));
   hd('Emotes near you');sel('Other players\' emotes','emoOthers',[['On','On'],['Quiet','Quiet'],['Off','Off']],'You always hear your own');sel('How far emotes carry','emoDist',[['Near','Near (40 m)'],['Normal','Normal (85 m)'],['Far','Far (150 m)']],'');tog('Turn music down near emotes','emoDuck');
   hd('Output');tog('Night mode','nightA','Quiet sounds get louder and loud sounds get quieter');tog('Mono audio','mono','The same sound in both ears');tog('Mute in the background','bgMute','No sound while you are in another tab or app');
   {const rs=h(`<div class="set"><label>Reset audio settings</label><button class="btn sm red">Reset</button></div>`);rs.querySelector('button').onclick=()=>{for(const k of['master','sfx','music','emo','amb','ui','vox','steps','cuts','emoOthers','emoDist','emoDuck','nightA','mono','bgMute'])S[k]=DEFAULT_SETTINGS[k];set();this.sfx('ui');this.renderSettings()};body.appendChild(rs)}}
  if(this.stTab==='Controls'){
   if(this.mobile){const pc=v=>v+'%',re=f=>v=>{if(this.touch)this.touch.place();return f(v)};
    const eb=h(`<div class="set"><label>Button layout<span class="d">Move and resize every button</span></label><button class="btn sm">Edit layout</button></div>`);eb.querySelector('button').onclick=()=>{this.sfx('ui');this.touch.edit()};body.appendChild(eb);
    slider('Look sensitivity','touchSens',.3,3,.05,'How far a drag turns you',v=>(+v).toFixed(2));slider('Aiming sensitivity','touchAds',.2,1.5,.05,'Multiplier while aiming',v=>(+v).toFixed(2));
    slider('Aim assist','aimAssist',0,100,5,'Slows and follows gently near an enemy. 0 = off',pc);tog('Auto-fire','autoFire','Shoots by itself while an enemy is in your crosshair');tog('Auto pickup','autoPickup','Picks up loot you look at while you have a free slot');
    tog('Turn faster on quick swipes','touchAccel');tog('Left fire button','touchFire2','A second fire button on the other side');tog('Left-handed','touchLeft','Swaps the stick and the buttons');tog('Vibration','haptics','Android only: iPhone browsers do not allow it');
    slider('Button size','touchSize',70,140,5,'',re(pc));slider('Button opacity','touchOpacity',25,100,5,'',re(pc))}
   slider('Mouse sensitivity','sens',.2,3,.05,'Base look speed',v=>(+v).toFixed(2));slider('Camera sensitivity','camSens',.2,3,.05,'Look speed while not aiming',v=>(+v).toFixed(2));slider('Aim-down-sights sensitivity','adsSens',.2,2,.05,'Multiplier while zoomed',v=>(+v).toFixed(2));tog('Invert Y axis','invertY');tog('Toggle crouch','crouchToggle','Press once to crouch instead of holding');tog('Toggle aim','aimToggle');tog('Auto sprint','autoSprint','Sprint whenever you move forward');{const pr=h(`<div class="set"><label>Control layout<span class="d">Keyboard &amp; mouse, or touch screen with a joystick</span></label><div class="row"><button class="btn sm">${this.mobile?'Use PC controls':'Use mobile controls'}</button></div></div>`);pr.querySelector('button').onclick=()=>{this.setPlatform(this.mobile?'pc':'mobile',true);this.sfx('ui');this.renderSettings()};body.appendChild(pr)}}
  if(this.stTab==='Gameplay'){{const ri=h(`<div class="set"><label>Season intro<span class="d">Watch the ${SEASON.name} intro again</span></label><button class="btn sm">&#9654; Watch</button></div>`);ri.querySelector('button').onclick=()=>{this.sfx('ui');if(this.playing){this.toast('Leave the match first');return}this.playIntro(false)};body.appendChild(ri)}
   {const ri=h(`<div class="set"><label>Boss Rush intro<span class="d">Watch the Boss Rush intro again</span></label><button class="btn sm">&#9654; Watch</button></div>`);ri.querySelector('button').onclick=()=>{this.sfx('ui');if(this.playing){this.toast('Leave the match first');return}this.playRushIntro()};body.appendChild(ri)}
   tog('Show other players\' drawings','drawings','In Pixel Panic. When this is off you see made-up faces instead');sel('Crosshair colour','xcol',[['#ffffff','White'],['#4aff8a','Green'],['#4ad8ff','Cyan'],['#ffd84a','Yellow'],['#ff5a5a','Red'],['#ff7ab8','Pink']]);slider('Crosshair size','xsize',.6,2,.1,'',v=>(+v).toFixed(1));tog('Hit markers','hitmarkers');tog('Emote cutscenes','emoFilm','Grandmaster and Fella Thing fill your screen when you use them');tog('Damage numbers','dmgNumbers');slider('Screen shake','shake',0,2,.1,'',v=>(+v).toFixed(1));slider('Head bob','bob',0,2,.1,'',v=>(+v).toFixed(1));sel('Camera bop','bop',['Full','Low','Off'],'In Boss Rush the camera moves to the beat of the big songs. Your aim stays where it is');body.lastElementChild.querySelector('select').value=bopOf(S);tog('Rotate minimap with player','mapRotate');slider('Infection screen effect','sporeFx',0,100,5,'How much the fungus covers your screen while infected (0 = off)',v=>v+'%');slider('HUD size','hudScale',70,130,5,'Scales the whole in-game HUD',v=>v+'%');sel('Dead Air fear level','fear',[['Low','Low: no screen monster'],['Normal','Normal'],['Full','Terrifying']]);tog('Reduce flashing','reduceFlash','Softer flashes, lightning and beat effects');tog('Weather label','wxLabel','The weather and wind line in the corner');tog('Low health warning','lowHpPulse','Red screen edge pulse when you are nearly out');
   {const rs=h(`<div class="set"><label>Reset gameplay settings<span class="d">Puts every setting on this tab back to its default</span></label><button class="btn sm red">Reset</button></div>`);rs.querySelector('button').onclick=()=>{for(const k of ['xcol','xsize','hitmarkers','dmgNumbers','shake','bob','bop','mapRotate','sporeFx','hudScale','wxLabel','lowHpPulse'])S[k]=DEFAULT_SETTINGS[k];set();this.sfx('ui');this.toast('Gameplay settings reset');this.renderSettings()};body.appendChild(rs)}}
  if(this.stTab==='Key Bindings')this.renderBinds(body);
 }
 renderBinds(body){
  const I=this.input;const info=h(`<div class="tip" style="margin:0 0 10px">Click a key box, then press a key, mouse button or scroll wheel. Esc cancels. Right-click a box to unbind.</div>`);body.appendChild(info);
  const top=h(`<div class="row" style="margin-bottom:12px"><button class="btn sm red">Restore Defaults</button><span class="err" id="kbErr"></span></div>`);top.querySelector('button').onclick=()=>{I.defaults();this.renderSettings();this.toast('Key bindings restored to defaults')};body.appendChild(top);
  const grid=h(`<div class="kb"></div>`);
  for(const[a,label]of ACTIONS){
   const conf=I.binds[a]&&I.conflicts(a,I.binds[a]).length>0;
   const r=h(`<div class="kbr"><span>${label}</span><div class="key ${conf?'conf':''}">${keyLabel(I.binds[a])}</div></div>`);const k=r.querySelector('.key');
   k.oncontextmenu=e=>{e.preventDefault();I.binds[a]='';I.rebuild();I.saveBinds();this.renderSettings()};
   k.onclick=()=>{
    for(const x of grid.querySelectorAll('.key.listen'))x.classList.remove('listen');k.classList.add('listen');k.textContent='Press a key…';
    I.capture=(code,ev)=>{I.capture=null;if(code==='Escape'){this.renderSettings();return}
     if(code==='Mouse0'&&ev.target&&ev.target!==this.canvas&&ev.type==='mousedown'){}
     const cf=I.conflicts(a,code);
     if(cf.length){const names=cf.map(c=>ACTIONS.find(x=>x[0]===c)[1]).join(', ');
      $('kbErr').textContent=`⚠ ${keyLabel(code)} was used by "${names}" – swapped.`;
      const old=I.binds[a];for(const c of cf)I.binds[c]=old||'';}
     I.binds[a]=code;I.rebuild();I.saveBinds();const msg=$('kbErr')?$('kbErr').textContent:'';this.renderSettings();if(msg&&$('kbErr'))$('kbErr').textContent=msg}};
   grid.appendChild(r)}
  body.appendChild(grid);
 }
 // ---------- pause menu
 renderPause(view){
  const p=$('pause');
  if(view==='main'){p.innerHTML=`<h2 style="font-size:46px">Paused</h2><button class="btn" id="pResume">Resume</button><button class="btn sec" id="pSet">Settings</button><button class="btn red" id="pLeave">Leave Match</button><div class="tip">Press Esc to resume</div>`;
   const g=this.game,me=g&&g.me,tm=Math.floor(g?g.t:0);
   p.querySelector('h2').insertAdjacentHTML('afterend',`<div class="tip" style="margin:-6px 0 14px">${me?`${g.aliveCount?g.aliveCount():'?'} alive · ${me.kills||0} eliminations · ${Math.floor(tm/60)}:${String(tm%60).padStart(2,'0')}`:''}</div>`);
   $('pResume').onclick=()=>this.setPause(false);$('pSet').onclick=()=>this.pauseSettings();
   $('pLeave').onclick=()=>{const b=$('pLeave');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Really leave? Click again';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Leave Match'}},3000);return}this.leaveMatch()}}}
 pauseSettings(){
  // reuse settings page on top of the pause overlay
  $('pause').classList.remove('show');const s=$('settings');s.classList.add('show');this.renderSettings();
  const back=$('stBack').firstChild;this._backOrig=back.onclick;back.onclick=()=>{s.classList.remove('show');$('pause').classList.add('show');back.onclick=this._backOrig};
 }
 // ---------- starting matches
 makeCfg(role,net,seed,list,myId,diff){return{role,net,seed,diff,myId,ents:list}}
// The bus leaves with the hero aboard, the screen fades, then fn starts the match.
 boardThen(fn){
  if(this.boarding)return;this.boarding=true;
  const finish=()=>{const f=$('boardFade');f.classList.add('pre');void f.offsetWidth;f.classList.remove('pre');f.classList.add('show');
   setTimeout(()=>{try{fn();if(this.playing&&!this.game.cw&&!this.game.bz)this.game.busIntroStart()}finally{this.boarding=false;this.starter.reset();this.starter.clearCrowd()}
    this.settle(()=>f.classList.remove('show'))},650)};
  const gm=(this.lobby&&this.lobby.gm)||this.profile.gm||'br',md=(this.lobby&&this.lobby.mode)||this.profile.mode||'solo',N=this.starter.crowd.length+1;
  this.starter.board(finish,{title:(GM[gm]||GM.br).name,sub:(gm==='rumble'?'':(MODES[md]||MODES.solo).name+' · ')+N+' players',touch:document.body.classList.contains('mobile'),audio:this.audio});
 }
 // Play (solo): everyone in the match is shown on the island, then the countdown ends and the bus leaves.
 soloStart(){
  if(this.boarding||this.inter||this.swT)return;if(this.rushIntroFirst(this.profile.gm,()=>this.soloStart()))return;this.sfx('ui');this.audio.init();this.audio.resume();this.lock();
  const cfg=this.soloConfig();
  this.sweep(()=>this.beginIntermission({crowd:cfg.crowd,me:cfg.ents.find(e=>e.id===cfg.myId),seed:cfg.seed,onEnd:()=>this.endIntermission(()=>this.beginGame(cfg))}));
 }
 // straight into a solo match with no intermission (used by the headless tests)
 startOffline(){this.audio.init();this.audio.resume();this.beginGame(this.soloConfig())}
 soloConfig(){
  const P=this.profile;
  const ents=buildEntrants({mode:P.mode,humans:[{name:P.name,char:P.char,cos:this.cos,hostMe:true}],roster:makeBotRoster(P.gm==='rumble'||P.gm==='crew'||P.gm==='rush'?Math.max(7,P.bots):P.bots),fill:P.fill,gm:P.gm});
  const me=ents.find(e=>e.hostMe);
  this.net=new LocalNet();const cfg=this.makeCfg('host',this.net,(Math.random()*1e9)|0,ents,me.id,P.diff);cfg.mode=P.mode;cfg.gm=P.gm||'br';cfg.run=P.bzRun;
  cfg.crowd=ents.filter(e=>e!==me).map(e=>({id:e.id,team:e.team,bot:!!e.bot,name:e.name,char:e.char,cos:e.cos,nameColor:e.cos&&e.cos.nameColor}));
  return cfg;
 }
 beginGame(cfg){this.rushIntroStop();{const q=EMOTE_BY[this.profile.equipEmote];if(q&&q.audio)setTimeout(()=>this.audio.preloadSong(q.audio,q.long),4000)}
  for(const el of document.querySelectorAll('#ui>.screen'))el.classList.remove('show');$('nav').classList.remove('show');
  this.starter.hide();this.game.teamMode=(!!cfg.mode&&cfg.mode!=='solo'||cfg.gm==='rumble')&&cfg.gm!=='crew'&&cfg.gm!=='rush';this.game.start(cfg);this.net=cfg.net;this.playing=true;this.paused=false;this.endCursor=false;$('bigmap').style.display='none';
  if(this.net)this.net.onMsg=(f,m)=>{
   if(this.voteMsg(f,m))return;if(m.t==='toLobby'){this.leaveMatch();return}
   if(m.t==='quit'){if(this.playing&&this.game.peerLeft)this.game.peerLeft(f);return}
   this.game.onNetMessage(f,m)};
  this.applySettings();this.lock();this.deadIntro();this.game.cwIntro()}
 // Dead Air opens inside the bus. The bus itself starts further out, so nobody loses a second of the ride
 // shaking the phone (the Clinger). iPhones only allow it after a tap
 motionInit(){let l=null;const on=e=>{const a=e.accelerationIncludingGravity;if(!a||a.x===null)return;const v=[a.x,a.y,a.z];if(l){const k=Math.hypot(v[0]-l[0],v[1]-l[1],v[2]-l[2]);if(k>7)this.motionK=(this.motionK||0)+k/14}l=v};const D=window.DeviceMotionEvent;if(!D)return;if(typeof D.requestPermission==='function'){const f=()=>{if((this.profile.gm!=='dead'&&!(this.lobby&&this.lobby.gm==='dead'))||!this.mobile)return;removeEventListener('click',f);D.requestPermission().then(r=>{if(r==='granted')addEventListener('devicemotion',on)}).catch(()=>{})};addEventListener('click',f)}else addEventListener('devicemotion',on)}
 deadIntro(){const g=this.game,d=g.dr;if(!d||this.noIntro)return;g.bus.t-=11.6;d.next+=11.4;const me=g.me,mate=g.list.find(e=>e!==me&&e.team===me.team)||g.list.find(e=>e!==me);if(!mate)return;g.filmPlay('in_dead',[me,mate],g.list.filter(e=>e!==me&&e!==mate).slice(0,9),()=>{g.filmOn(false);g.busIntroStart()})}
 playAgain(){
  this.sfx('ui');
  if(this.lobby&&this.net){this.leaveMatch();return}   // party: back to the lobby to board again
  if(this.swT)return;this.audio.init();this.audio.resume();const cfg=this.soloConfig();this.sweep(()=>{
  this.playing=false;this.paused=false;this.endCursor=false;if(document.pointerLockElement)document.exitPointerLock();this.input.locked=false;
  this.game.running=false;this.game.leaveReset();this.hud.hide();for(const id of ['elim','victory'])$(id).style.display='none';$('pause').classList.remove('show');$('bigmap').style.display='none';
  this.hud.finished=false;this.audio.mode='menu';
  this.beginIntermission({crowd:cfg.crowd,me:cfg.ents.find(e=>e.id===cfg.myId),seed:cfg.seed,onEnd:()=>this.endIntermission(()=>this.beginGame(cfg))});this.lock()});
 }
 // alone: the wave first. In a party the others are already moving, so the picture is covered at once
 leaveMatch(){if(this.playing&&!(this.lobby&&this.net&&this.net.peer)){this.sweep(()=>this.leaveNow());return}if(this.playing)this.sweepCut();this.leaveNow()}
 leaveNow(){
  const inParty=!!(this.lobby&&this.net&&this.net.peer);
  if(inParty&&!this.net.isHost&&this.playing&&!this.hud.finished)this.net.toHost({t:'quit'}); // mid-match quit: host hands our character to a bot
  this.playing=false;this.paused=false;this.endCursor=false;if(document.pointerLockElement)document.exitPointerLock();this.input.locked=false;
  this.game.running=false;this.game.leaveReset();this.hud.hide();for(const id of ['elim','victory'])$(id).style.display='none';$('pause').classList.remove('show');$('bigmap').style.display='none';
  if(inParty){
   if(this.net.isHost){this.net.broadcast({t:'toLobby'});for(const p of this.lobby.players)p.ready=false}
   if(this.lobbyOnMsg)this.net.onMsg=this.lobbyOnMsg;
   this.lobbyActive=true;this.voteEnd();this.audio.mode='menu';this.go('lobby');this.lobbyUpdate();return}
  if(this.net&&this.net.close&&this.net.peer){this.net.close();this.net=null}
  this.go('title')}
 // ---------- online
 buildOnline(){
  const p=$('online');p.innerHTML=`<div class="pg"><div class="pg-head"><h2>Online Party</h2><div id="onBack"></div></div>
  <div class="on-name"><span class="sub">Display name</span><input type="text" id="onName" maxlength="14"></div>
  <div class="on-grid"><div class="pg-card"><div class="k">Host</div><h3>Create a party</h3><p>Then invite friends, or share the room code.</p><button class="btn play sm" id="onHost">Create Party</button></div>
  <div class="pg-card"><div class="k">Join</div><h3>Join a party</h3><p>Type the room code your friend sent you.</p><div class="row"><input type="text" id="onCode" maxlength="5" placeholder="CODE" style="text-transform:uppercase;letter-spacing:6px;font-size:26px;width:200px;text-align:center"><button class="btn" id="onJoin">Join</button></div></div></div>
  <div class="err" id="onErr"></div><div class="of" id="onFr"></div><div class="tip">You connect straight to each other. If joining keeps failing, try another Wi-Fi or mobile data.</div></div>`;

  $('onBack').appendChild(this.back());
  $('onHost').onclick=()=>this.hostLobby();$('onJoin').onclick=()=>this.joinLobby($('onCode').value);
  $('onCode').onkeydown=e=>{if(e.key==='Enter')this.joinLobby($('onCode').value)};
  const m=location.hash.match(/join=([A-Za-z0-9]{5})/);if(m){this.pendingJoin=m[1].toUpperCase()}
 }
 // v79: while a connection is being made show what is happening, and let the player cancel
 onErrEl(){return $(this.screen==='title'?'lxErr':'onErr')}
 onBusy(on,txt){const e=this.onErrEl();if(!e)return;e.style.color=on?'#ffd84a':'';if(!on){e.textContent='';this.busy=false;return}this.busy=true;e.innerHTML='';const s=document.createElement('span');s.textContent=txt+' ';e.appendChild(s);
  const b=document.createElement('button');b.className='btn sm sec';b.textContent='Cancel';b.style.marginLeft='10px';b.onclick=()=>{const n=this.net;this.net=null;try{n&&n.close()}catch(x){}this.onBusy(false);e.textContent='Cancelled.'};e.appendChild(b)}
 enter_online(){this.onFriends();$('onName').value=this.profile.name;$('onErr').textContent='';if(this.pendingJoin){const c=this.pendingJoin;this.pendingJoin=null;$('onCode').value=c;setTimeout(()=>{if(this.screen==='online'&&!this.busy&&!this.lobbyActive)this.joinLobby(c)},400)}}   // invite link or friend invite: join straight away
 saveOnName(){const v=$('onName').value.trim();if(v){this.profile.name=v;this.saveProfile()}}
 hostLobby(){
  this.saveOnName();this.onBusy(true,'Creating lobby…');const net=new Net();net.base=this.acctServer?this.acctServer():'';this.net=net;net.onStatus=t=>this.onBusy(true,t);
  net.host((err,code)=>{this.onBusy(false);if(err){this.onErrEl().textContent=netErr(err);this.net=null;return}
   this.lobby={host:true,code,players:[{pid:'host',name:this.profile.name,char:this.profile.char,cos:this.cos,u:this.acct&&this.acctFire()?this.acct.user:''}],bots:0,diff:'Normal',mode:this.profile.mode,gm:this.profile.gm||'br',bzRun:this.profile.bzRun,fill:this.profile.fill};this.lobbyActive=true;this.lobbyChat=[];this.achAdd('onlineHost');this.go('lobby')});
  net.onMsg=(pid,m)=>this.lobbyMsgHost(pid,m);this.lobbyOnMsg=net.onMsg;
  net.onLeave=pid=>{if(!this.lobby)return;{const lp=this.lobby.players.find(p=>p.pid===pid);if(lp&&!this.playing)this.lobbyChatPost({sys:1,text:lp.name+' left the lobby'})}this.lobby.players=this.lobby.players.filter(p=>p.pid!==pid);if(this.playing)this.game.peerLeft(pid);else this.lobbyUpdate()};
 }
 lobbyMsgHost(pid,m){if(this.voteMsg(pid,m))return;
  if(this.playing){this.game.onNetMessage(pid,m);return}
  const L=this.lobby;if(!L)return;
  if(m.t==='hello'){if(m.ver!==MAPVER){this.net.send(pid,{t:m.ver?'oldver':'full'});this.toast((typeof m.name==='string'?m.name.slice(0,16):'A player')+' has a different game version and could not join');return}if(L.players.length>=8){this.net.send(pid,{t:'full'});return}const u=/^[A-Za-z0-9_-]{3,20}$/.test(m.u||'')?m.u:'';if(u&&this.bannedU&&this.bannedU.has(u.toLowerCase())){this.net.send(pid,{t:'kicked'});return}
   L.players.push({pid,name:(String(m.name||'').replace(/[\u0000-\u001f<>]/g,'').trim()||'Player').slice(0,14),char:CHARS.some(c=>c.id===m.char)?m.char:'coolguy15',cos:m.cos&&typeof m.cos==='object'&&JSON.stringify(m.cos).length<4000?m.cos:{},u});this.lobbyUpdate();this.sfx('ui');this.lobbyChatPost({sys:1,text:(m.name||'Player').slice(0,14)+' joined the lobby'});this.net.send(pid,{t:'chath',log:(this.lobbyChat||[]).slice(-30)})}
  else if(m.t==='ready'){const p=L.players.find(x=>x.pid===pid);if(p){const was=!!p.ready;p.ready=!!m.v;this.lobbyUpdate();if(was!==p.ready){this.lobbyChatPost({sys:1,text:p.name+(p.ready?' is ready':' is not ready')});const gs=L.players.filter(x=>x.pid!=='host');if(p.ready&&gs.length&&gs.every(x=>x.ready))this.lobbyChatPost({sys:1,text:'Everyone is ready. The host can board the bus!'})}}}
  else if(m.t==='chat'){const p=L.players.find(x=>x.pid===pid);if(p)this.lobbyChatFrom(p,m.text)}
  else if(m.t==='setchar'){const p=L.players.find(x=>x.pid===pid);if(p){if(CHARS.some(c=>c.id===m.char))p.char=m.char;if(m.cos&&typeof m.cos==='object'&&JSON.stringify(m.cos).length<4000)p.cos=m.cos;this.lobbyUpdate()}}
  else if(m.t==='iemo'){const p=L.players.find(x=>x.pid===pid),e=p&&this.inter&&this.starter.crowd.find(c=>c.id===p.iid);if(e){const o={t:'iemo',on:m.on?1:0,id:String(m.id||'').slice(0,30),i:e.id};this.starter.emoHeard(o);this.net.broadcast(o)}}
  else if(m.t==='hop'){const p=L.players.find(x=>x.pid===pid),n=performance.now();if(p&&n-(p._hp||0)>500){Object.defineProperty(p,'_hp',{value:n,configurable:true,enumerable:false});this.pdHopFrom(pid)}}
 }
 joinLobby(code){
  this.saveOnName();code=(code||'').trim().toUpperCase();if(code.length<4){this.onErrEl().textContent='Enter the 5-letter code';return}
  this.onBusy(true,'Connecting…');const net=new Net();net.base=this.acctServer?this.acctServer():'';this.net=net;net.onStatus=t=>this.onBusy(true,t);
  net.join(code,err=>{this.onBusy(false);if(err){if(this.net===net)this.onErrEl().textContent=netErr(err);this.net=null;return}
   this.lobby={host:false,code,players:[],bots:0,diff:'Normal',mode:'solo',gm:'br',fill:true};this.lobbyActive=true;this.lobbyChat=[];net.toHost({t:'hello',ver:MAPVER,u:this.acct&&this.acctFire()?this.acct.user:'',name:this.profile.name,char:this.profile.char,cos:this.cos});this.achAdd('onlineJoin');this.go('lobby')});
  net.onMsg=(f,m)=>{if(this.voteMsg(f,m))return;
   if(this.playing){this.game.onNetMessage(f,m);return}
   if(!this.lobby)return;   // a message that was still on its way when you left
   if(m.t==='lobby'){if(m.ver!==MAPVER){this.toast('The host has a different game version. Everyone needs the newest one.');this.leaveLobby();return}this.lobby.players=m.players;this.lobby.bots=m.bots;this.lobby.diff=m.diff;this.lobby.mode=m.mode||'solo';this.lobby.gm=m.gm||'br';this.lobby.bzRun=m.run;this.lobby.fill=!!m.fill;this.lobby.myPid=m.you;this.lobbyUpdate()}
   else if(m.t==='chatm'){this.lobbyChatAdd(m)}else if(m.t==='chath'){this.lobbyChat=Array.isArray(m.log)?m.log.slice(-60):[];this.lobbyChatPaint(true)}
   else if(m.t==='iemo'){if(m.i!==this.starter.myId)this.starter.emoHeard(m)}
   else if(m.t==='hopm'){if(m.pid!==this.pdMe())this.pdHopFrom(m.pid)}
   else if(m.t==='kicked'){this.toast('The host removed you from the lobby');this.leaveLobby(true)}
   else if(m.t==='inter'){this.guestInter(m)}else if(m.t==='start'){this.startOnlineClient(m)}
   else if(m.t==='oldver'){this.toast('The host has a different game version. Everyone needs the newest one.');this.leaveLobby()}
   else if(m.t==='full'){this.toast('Lobby is full');this.leaveLobby()}
   else if(m.t==='toLobby'){this.leaveMatch()}};
  this.lobbyOnMsg=net.onMsg;
  net.onClosed=()=>{this.toast('Disconnected from host');this.cancelIntermission();if(this.playing){this.playing=this.paused=this.endCursor=false;this.game.running=false;this.game.leaveReset();this.hud.hide();$('pause').classList.remove('show');$('bigmap').style.display='none';if(document.pointerLockElement)document.exitPointerLock();this.input.locked=false;for(const id of ['elim','victory'])$(id).style.display='none'}this.leaveLobby(true)};
 }
 // ---- v87: party lobby chat. Guests send {t:'chat'} to the host, who checks it and broadcasts {t:'chatm'} to everyone (so names cannot be faked). Ready / join / leave show up as system lines.
 lobbyChatSend(text){const L=this.lobby;if(!L||!this.net)return;text=String(text).slice(0,120);if(L.host){const me=L.players.find(p=>p.pid==='host');if(me)this.lobbyChatFrom(me,text)}else this.net.toHost({t:'chat',text})}
 lobbyChatFrom(p,text){   // host only
  text=String(text||'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,120);if(!text)return;
  const now=performance.now();p._ct=p._ct||0;if(now-p._ct<600)return;p._ct=now;   // one message per 0.6 s per player
  this.lobbyChatPost({from:p.name,pid:p.pid,text,col:(p.cos&&p.cos.nameColor)||''})}
 lobbyChatPost(m){const L=this.lobby;if(!L||!L.host)return;const o={t:'chatm',sys:m.sys?1:0,from:m.from||'',pid:m.pid||'',text:m.text,col:/^#[0-9a-f]{3,8}$/i.test(m.col||'')?m.col:''};this.lobbyChatAdd(o);if(this.net)this.net.broadcast(o)}
 lobbyChatAdd(m){
  if(!this.lobbyChat)this.lobbyChat=[];const o={sys:m.sys?1:0,from:String(m.from||'').slice(0,14),pid:String(m.pid||''),text:String(m.text||'').slice(0,120),col:/^#[0-9a-f]{3,8}$/i.test(m.col||'')?m.col:''};
  this.lobbyChat.push(o);if(this.lobbyChat.length>60)this.lobbyChat.shift();this.lobbyChatPaint();this.pdChatNew(o);
  const L=this.lobby,mine=L&&(o.pid==='host'?L.host:o.pid&&o.pid===(this.net&&this.net.myPeer||L.myPid));if(!o.sys&&!mine&&this.screen==='lobby')this.sfx('ui')}
 lobbyChatPaint(full){
  const el=$('lbLog');if(!el)return;const log=this.lobbyChat||[];
  const mk=o=>{const d=document.createElement('div');d.className='pl-cm'+(o.sys?' sys':'');if(!o.sys){const b=document.createElement('b');b.textContent=o.from+': ';if(o.col)b.style.color=o.col;d.appendChild(b)}d.appendChild(document.createTextNode(o.text));return d};
  const stick=el.scrollTop+el.clientHeight>=el.scrollHeight-24;
  if(full||el.children.length!==log.length-1){el.innerHTML='';for(const o of log)el.appendChild(mk(o))}else{el.appendChild(mk(log[log.length-1]));while(el.children.length>60)el.firstChild.remove()}
  if(stick||full)el.scrollTop=el.scrollHeight}

 copy(t){try{navigator.clipboard.writeText(t)}catch(e){const i=document.createElement('input');i.value=t;document.body.appendChild(i);i.select();document.execCommand('copy');i.remove()}}

 // Board Bus (party host): the roster is fixed, guests get the intermission, then 'start' and the bus together.
 hostStart(){
  if(this.boarding||this.inter||!this.lobby||!this.net)return;this.sfx('ui');this.audio.init();this.audio.resume();this.lock();
  const L=this.lobby;
  const humans=L.players.map(p=>({pid:p.pid,u:p.u,name:p.name,char:p.char,cos:p.cos,hostMe:p.pid==='host'}));
  const ents=buildEntrants({mode:L.mode,humans,roster:makeBotRoster(L.gm==='crew'||L.gm==='rush'?Math.max(7,L.bots):L.bots),fill:L.fill,gm:L.gm});
  const seed=(Math.random()*1e9)|0;
  const slim=ents.map(e=>({id:e.id,name:e.name,char:e.char,bot:e.bot,cos:e.cos,team:e.team}));
  const me=ents.find(e=>e.hostMe);
  const guests=ents.filter(e=>e.pid&&e.pid!=='host');
  for(const e of guests){const p=L.players.find(x=>x.pid===e.pid);if(p)Object.defineProperty(p,'iid',{value:e.id,configurable:true,enumerable:false})}
  for(const e of guests)this.net.send(e.pid,{t:'inter',ents:slim,secs:INTER_SECS,you:e.id,seed});
  const cfg=this.makeCfg('host',this.net,seed,ents,me.id,L.diff);cfg.mode=L.mode;cfg.gm=L.gm||'br';cfg.run=L.bzRun;
  this.beginIntermission({crowd:slim.filter(e=>e.id!==me.id),me,seed,onEnd:()=>{
   for(const e of guests){this.net.send(e.pid,{t:'start',seed,diff:L.diff,mode:L.mode,gm:L.gm||'br',run:L.bzRun,ents:slim,you:e.id});const p=L.players.find(x=>x.pid===e.pid);if(p)p.eid=e.id}
   this.endIntermission(()=>this.beginGame(cfg))}});
 }
 startOnlineClient(m){this.audio.init();const cfg=this.makeCfg('client',this.net,m.seed,m.ents,m.you,m.diff);cfg.mode=m.mode;cfg.gm=m.gm||'br';cfg.run=m.run;const go=()=>this.beginGame(cfg);if(this.inter)this.endIntermission(go);else go()}
 // ---------- intermission: everyone waits on the starter island, then the bus leaves
 buildInter(){
  const d=document.createElement('div');d.id='inter';
  d.innerHTML='<div class="in-top"><span class="in-a"><b id="intT">Waiting for players</b><small id="intP"></small></span><span class="in-n" id="intN"></span><i class="in-bar"><i id="intB"></i></i></div><div class="in-feed" id="intF"></div><div class="in-keys" id="intK"></div><div class="in-stick" id="intS"><i></i></div><div class="in-btns"><button id="intJ">Jump</button><button id="intD">Emote</button><button id="intW" class="big">Throw</button></div>';
  document.body.appendChild(d);this.interEl=d;const S=()=>this.starter,on=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f()});on('intJ',()=>S().jumpNow());on('intD',()=>S().emoteNow());on('intW',()=>S().throwNow());
  this.canvas.addEventListener('mousedown',e=>{if(this.inter&&!this.mobile&&e.button===0&&this.input.locked)S().throwNow()});
  // a thumb stick for phones
  const st=$('intS'),kn=st.firstChild;let id=null;const mv=e=>{const r=st.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}S().stick={x,y:-y};kn.style.transform=`translate(${x*36}px,${y*36}px)`};st.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();id=e.pointerId;st.setPointerCapture(id);mv(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});for(const n of['pointerup','pointercancel'])st.addEventListener(n,()=>{id=null;S().stick=null;kn.style.transform=''});
 }
 beginIntermission({crowd,secs=INTER_SECS,onEnd,seed,me}){
  this.rushIntroStop();
  for(const el of document.querySelectorAll('#ui>.screen'))el.classList.remove('show');$('nav').classList.remove('show');
  const now=performance.now();this.inter={t0:now,secs,end:now+secs*1000,shown:-1,onEnd:onEnd||null,n:crowd.length+1,k:0,last:now};this.game.weatherPreview(seed);
  this.starter.setCrowd(crowd);this.starter.myId=me?me.id:-1;this.starter.team=me?me.team:undefined;this.starter.reset();this.starter.ride=0;this.starter.intro=4.6;$('intF').replaceChildren();this.starter.onParty=()=>{const e=document.createElement('div');e.textContent='The DJ started a dance party';$('intF').append(e);setTimeout(()=>e.remove(),4200)};
  this.starter.onJoin=c=>{const f=$('intF'),e=document.createElement('div');e.textContent=(c.name||'A player')+' joined';f.append(e);while(f.children.length>4)f.firstChild.remove();setTimeout(()=>e.remove(),3200)};
  $('intK').textContent=this.mobile?'':'WASD move   Space jump   Click throw   '+keyLabel(this.input.binds.emote)+' emote (hold for all six)';
  this.interEl.classList.add('show');this.tickInter();this.tipShow(this.lobbyActive&&this.lobby?this.lobby.gm||'br':this.profile.gm||'br');
 }
 tickInter(){
  const I=this.inter;if(!I)return;const now=performance.now(),leftS=Math.max(0,(I.end-now)/1000),left=Math.ceil(leftS),dt=Math.min(.1,(now-I.last)/1000);I.last=now;
  // the island reaches the map when the clock runs out, also when somebody skips
  I.k=leftS<=0?1:I.k+(1-I.k)*Math.min(1,dt/Math.max(.05,leftS));this.starter.ride=I.k;const n=this.starter.arrive(leftS<3.4?1:I.k*1.0);
  if(n!==I.sn){I.sn=n;$('intP').textContent=n+' of '+I.n+' players'}const full=n>=I.n;if(full!==I.full){I.full=full;$('intT').textContent=full?'Launching':'Waiting for players'}$('intB').style.transform='scaleX('+(n/I.n)+')';
  if(left!==I.shown){I.shown=left;$('intN').textContent=left;const hot=left<=5;this.interEl.classList.toggle('hot',hot);if(hot&&left>0){$('intN').classList.remove('b');void $('intN').offsetWidth;$('intN').classList.add('b');this.audio.play(left===1?'horn':'drum',null,.9)}}
  if(left===0&&I.onEnd){const cb=I.onEnd;I.onEnd=null;cb()}
 }
 endIntermission(fn){this.tipHide();this.inter=null;this.starter.ride=1;this.starter.arrive(1);this.interEl.classList.remove('show','hot');this.boardThen(fn)}
 cancelIntermission(){this.tipHide();this.inter=null;if(this.interEl)this.interEl.classList.remove('show');this.starter.clearCrowd()}
 guestInter(m){if(this.inter||this.boarding||this.playing)return;this.beginIntermission({crowd:m.ents.filter(e=>e.id!==m.you),me:m.ents.find(e=>e.id===m.you),secs:m.secs||INTER_SECS,seed:m.seed,onEnd:null})}
 // ---------- loop
 loop(now){
  requestAnimationFrame(t=>this.loop(t));
  {const c=+this.settings.fpsCap;if(c>0&&now-this.last<1000/c-3)return}   // v120: a steady limit instead of a rate that jumps about
  let dt=(now-this.last)/1000;this.last=now;this.adapt(dt*1000);this.menuWatch(now);dt=Math.min(dt,.1);
  if(this.touch)this.touch.sync(this.playing&&!this.paused&&!this.boarding&&!this.inter&&this.game.running&&!this.game.over&&!!this.game.me&&this.game.me.alive,dt);
  const g=this.game;
  if(this.warming){if(performance.now()-this.warming>3200)this.warming=0;if(this.playing&&g.running&&!this.paused&&g.net&&g.net.peers&&g.net.peers.size)try{g.update(dt)}catch(e){console.error(e)}if(this.inter)this.tickInter();this.input.endFrame();return}   // v129: covered, and the next scene is being prepared
  if(this.cut){try{this.cut.frame(dt)}catch(e){console.error(e);window.__err=(window.__err||'')+e.stack+'\n';if(this.cut)this.cut.finish()}this.input.endFrame();return}
  try{
   if(this.gfxDown){if(this.playing&&g.running&&!this.paused)g.update(dt)}else if(this.playing&&g.running){
    // abilities & pause when menus
    const act=!this.paused;
    if(act){g.update(dt)}else g.fx.update(dt);
    g.render(dt);
    this.hud.update(g,dt);
    this.syncFilter(g.usedPost);
   }else if(!this.menuDraw(now)){this.mAcc=Math.min(.1,(this.mAcc||0)+dt);if(this.inter)this.tickInter()}else if((dt=Math.min(.1,dt+(this.mAcc||0)),this.mAcc=0,this.inter||this.boarding)){if(this.inter)this.tickInter();this.starter.update(dt,artKey(this.profile.char,this.cos));this.starter.render(dt);this.syncFilter(this.starter.usedPost)}else{g.renderMenu(dt);this.syncFilter(g.usedPost)}
  }catch(e){console.error(e);window.__err=(window.__err||'')+e.stack+'\n'}
  this.input.endFrame();
 }
}
Object.defineProperties(Game.prototype,Object.getOwnPropertyDescriptors(crewSim));Object.assign(Game.prototype,crewBoss,crewHud,crewVis,crewArt,crewMore,crewDeal,crewFx,crewKid,crewPoint,crewGhost);Object.defineProperties(Game.prototype,Object.getOwnPropertyDescriptors(rushSim));Object.assign(Game.prototype,rushBoss,rushVis,rushHud,rushFx,rushCut,rushParty,rushFeel);Object.assign(Game.prototype,extraMethods,darkMethods,moodMethods,deadNew,deadMind);Object.assign(App.prototype,rushIntroMethods,extraAppMethods,perfMethods,shopMethods,passMethods,cosAppMethods,lockerMethods,historyMethods,questMethods,achMethods,accountMethods,profileMethods,socialMethods,partyMethods,transMethods,wheelApp,wishMethods);
// v67: the game object is not put on `window` in a normal build, so a console or a bookmarklet cannot reach into it (set PR_DEV=1 when building to get window.app back for testing)
startGlyphs();const app=new App();if(typeof __DEV__!=='undefined'&&__DEV__){window.__W=W;window.__CW=CREWMAP;window.__D={attOf,partyTest,KRK,makeFace,makeMonster,Tele,THREE,meleeStyle,CAR_TYPES,NAV:NAVX,GLYPHS,glyph,GLYPH_MAP,WEAPONS,AC,makeW:makeWeaponModel};window.app=app;app.__len=VIC_LEN}
