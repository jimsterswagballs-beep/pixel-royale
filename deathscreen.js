// v52: the death screen, spectating and the clean-up that runs when you leave a match.
//
// Spectating: after you are out you can watch any living player. LMB / D / Right arrow is the next player, RMB / A / Left arrow the
// previous one. The camera follows the player you watch and slowly swings in behind them again when you stop moving the mouse.
// As a fungus zombie your own zombie is one more stop in the ring (the first one), so you can watch the match while it
// still hunts for you, and press the previous/next key to come back to it. Enter opens the results card again at any time.
//
// Leaving a match: leaveReset() puts away everything the match put on screen or in the world: the death card, the replay bars,
// the zombie vignette and tag, the spore overlay, the weather and the storm look, the finale, particles, emotes and the players,
// so the menus and the next match start clean.
import {WEAPONS,KILL_NAMES} from './data.js';
import {ZT} from './zombie.js';

const safe=(fn)=>{try{fn()}catch(e){console.error('leaveReset',e)}};

export const deathMethods={
 // the players you can watch: the living ones other than you (zombies are not players)
 specList(){return this.list.filter(e=>e.alive&&e!==this.me)},
 // the ring of things to watch. As a zombie the first stop is your own zombie.
 specRing(){const l=this.specList();return this.zProxy?[this.zProxy,...l]:l},
 // step to the next (dir 1) or previous (dir -1) stop
 cycleSpectate(dir=1){
  const ring=this.specRing();if(!ring.length)return;
  const cur=this.viewEnt();let i=ring.findIndex(e=>e===cur);
  if(i<0)i=dir>0?-1:0;
  const n=ring[(i+dir+ring.length)%ring.length];
  if(n===this.zProxy){this.zSpec=false}
  else{this.zSpec=true;this.spectateId=n.id;this.specYaw=n.yaw;this.specPitch=.35}
  this.specIdle=0;this.specSwitchT=this.t;
  if(this.audio&&this.audio.play)this.audio.play('ui')
 },
 // what the spectate bar shows
 specInfo(){
  const me=this.me,ring=this.specRing(),cur=this.viewEnt();
  const zomb=!!this.zProxy&&!this.zSpec;
  const z=this.zProxy?this.zombies.get(this.zProxy.zid):null;
  return {zomb,zname:z&&ZT[z.ty]?ZT[z.ty].name:'',n:ring.length,i:Math.max(0,ring.indexOf(cur)),
   name:zomb?'':(cur&&cur!==me?cur.name:''),hp:cur&&cur!==me?Math.ceil(cur.hp):0,maxHp:cur?cur.maxHp:0,sh:cur&&cur!==me?Math.ceil((cur.sh||0)+(cur.ts||0)):0,
   canCycle:ring.length>1}
 },
 // the text for "Eliminated by ..."
 killHow(ev,killer){
  const w=ev&&ev.w;if(w===undefined||w===null||!killer)return '';
  if(w<0)return KILL_NAMES[w]||'';
  const d=WEAPONS[Math.floor(w/10)];return d&&d.n?d.n:'';
 },
 // every frame while you are out: input and the follow camera
 updateSpectate(dt){
  const inp=this.input,me=this.me;
  if(!this.over&&!this.replay){
   if(inp.pressed('spec')||inp.pr.has('ArrowRight')||inp.pr.has('KeyD'))this.cycleSpectate(1);
   else if(inp.pr.has('Mouse2')||inp.pr.has('ArrowLeft')||inp.pr.has('KeyA'))this.cycleSpectate(-1);
  }
  const{dx,dy}=inp.takeLook();
  if(this.zProxy&&!this.zSpec){ // a zombie cannot be steered: the camera just follows it
   let d=this.zProxy.yaw-(this.specYaw||0);d=Math.atan2(Math.sin(d),Math.cos(d));this.specYaw=(this.specYaw||0)+d*Math.min(1,dt*4);this.specPitch=.32}
  else{
   this.specYaw=(this.specYaw||0)-dx*.0025;this.specPitch=Math.max(-.2,Math.min(1.2,(this.specPitch||.3)+dy*.0025));
   // no mouse movement for a moment: swing in behind the player you are watching
   if(dx||dy)this.specIdle=0;else this.specIdle=(this.specIdle||0)+dt;
   const t=this.viewEnt();
   if(this.specIdle>1.4&&t&&t!==me&&t.yaw!==undefined){let d=t.yaw-(this.specYaw||0);d=Math.atan2(Math.sin(d),Math.cos(d));this.specYaw=(this.specYaw||0)+d*Math.min(1,dt*1.6)}
  }
  me.vel.set(0,0,0); // keep the body where it fell
 },

 // ================================================================== leaving a match
 leaveReset(){
  try{this.drClear();this.squadReset();this.rgClear();this.ch2Clear()}catch(e){console.error(e)}
  // the elimination card, the replay and the spectating state
  safe(()=>{this.endReplay();if(this.barsEl)for(const b of this.barsEl)b.style.height='0'});
  this.spectateId=-1;this.zSpec=false;this.specYaw=0;this.specPitch=.35;this.specIdle=0;this.replay=null;
  safe(()=>this.hud.leaveReset());
  // emotes: stop the video and the sound, and put the fullscreen layer away
  safe(()=>{for(const e of this.list)if(e.emote)this.clearEmote(e);const ef=document.getElementById('emoteFull');if(ef){ef.style.display='none';ef.innerHTML=''}});
  // zombies: the bodies, the tag, the green vignette and the boss bar
  safe(()=>this.zombieReset());
  // infection and spore clouds, and the fungal screen glow
  safe(()=>{for(const e of this.list){if(e.inf){e.inf.n=0;e.inf.t=0}e.infN=0;e.infEnd=0;e.sporeT=0}
   if(this.spZones)this.spZones.length=0;if(this.cloudVis)this.cloudVis.length=0;
   if(this.sporeFx){this.sporeFx.cur=0;this.sporeFx.update(0,0)}});
  safe(()=>{this.fungusReset();this.fungusMenu()});
  safe(()=>this.riftLeave&&this.riftLeave());
  // the finale (red tint, song, fires), twisters, vents and mines, chaos warnings, weather and the storm look
  safe(()=>this.finaleReset());
  safe(()=>this.twisterReset());
  safe(()=>this.creepReset());
  safe(()=>{if(this.warns){for(const w of this.warns){this.dynamic.remove(w.m);w.m.geometry.dispose();w.m.material.dispose()}this.warns=[]}});
  safe(()=>this.weatherMenuReset());
  // particles, camera kicks and the third-person blend
  safe(()=>{this.fx.clear();this.view.shake=0;this.view.recoilP=this.view.recoilY=0;this.view.adsK=0;this.tpK=0;this.camera.rotation.z=0});
  // cars and the gold landing ring
  safe(()=>{this.clearCars();if(this.dropRing)this.dropRing.visible=false});
  // the players, loot, builds and everything else the match left in the world
  safe(()=>this.cleanup());
 },
};
