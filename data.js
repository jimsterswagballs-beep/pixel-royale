export function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const RARITY=[
 {n:'Common',c:'#bfc5cf',dm:1,mm:1,w:40},
 {n:'Uncommon',c:'#4cd964',dm:1.08,mm:1,w:30},
 {n:'Rare',c:'#3d8bff',dm:1.17,mm:1.1,w:18},
 {n:'Epic',c:'#b655ff',dm:1.27,mm:1.15,w:8},
 {n:'Legendary',c:'#ffa31a',dm:1.4,mm:1.25,w:3.5},
 {n:'Exotic',c:'#2ef2e0',dm:1.4,mm:1.25,w:0},   // v120: only the Kraken has these
 {n:'Mythic',c:'#ff3d85',dm:1.6,mm:1.4,w:.6}];
export const AMMO={light:{n:'Light',max:250,box:60,c:'#ffd54a'},med:{n:'Medium',max:220,box:50,c:'#ff9a3c'},shells:{n:'Shells',max:40,box:12,c:'#ff5c5c'},heavy:{n:'Heavy',max:40,box:10,c:'#7ad0ff'},rockets:{n:'Rockets',max:14,box:3,c:'#a0ff7a'}};
const w=o=>Object.assign({pellets:1,speed:0,grav:0,bounce:0,fuse:0,splash:0,kb:0,zoom:1,range:150,auto:true,melee:false,head:2,lw:10,rc:1,sp:.01,reload:2,mag:0,col:'#444'},o);
export const WEAPONS=[
 w({n:'Pickaxe',t:'melee',dmg:22,rps:2,range:3,melee:true,kb:3,col:'#8a6b3b',lw:0}),
 w({n:'Tactical AR',t:'ar',ammo:'med',dmg:28,rps:6.5,mag:30,reload:2.2,sp:.012,rc:1,range:170,col:'#39414f',lw:16}),
 w({n:'Bulldog AR',t:'ar',ammo:'med',dmg:35,rps:4.6,mag:25,reload:2.5,sp:.01,rc:1.25,range:170,col:'#4b4036',lw:11}),
 w({n:'Scoped Scout',t:'ar',ammo:'med',dmg:40,rps:3.2,mag:20,reload:2.4,sp:.006,rc:1.4,range:230,zoom:2.2,col:'#2f4a3a',lw:8}),
 w({n:'Compact SMG',t:'smg',ammo:'light',dmg:17,rps:12,mag:32,reload:1.8,sp:.028,rc:.7,range:100,col:'#2d3a55',lw:16}),
 w({n:'Buzzsaw SMG',t:'smg',ammo:'light',dmg:12,rps:17,mag:40,reload:2,sp:.04,rc:.6,range:85,col:'#5a2d55',lw:10}),
 w({n:'Silent SMG',t:'smg',ammo:'light',dmg:15,rps:10,mag:30,reload:1.7,sp:.02,rc:.55,range:110,col:'#22262e',lw:8,quiet:1}),
 w({n:'Pump Shotgun',t:'sg',ammo:'shells',dmg:11,pellets:10,rps:.9,mag:5,reload:4.2,sp:.05,rc:3.5,range:42,auto:false,col:'#6b3a2a',lw:14}),
 w({n:'Tac Shotgun',t:'sg',ammo:'shells',dmg:8,pellets:8,rps:2.3,mag:8,reload:3.2,sp:.055,rc:2.2,range:38,auto:false,col:'#3a3a3a',lw:12}),
 w({n:'Double Barrel',t:'sg',ammo:'shells',dmg:10,pellets:12,rps:1.5,mag:2,reload:2.6,sp:.07,rc:4,range:32,auto:false,col:'#7a5a33',lw:8}),
 w({n:'Bolt Sniper',t:'sn',ammo:'heavy',dmg:105,rps:.8,mag:1,reload:2.5,sp:.0008,rc:5,range:420,zoom:5,auto:false,head:2.5,col:'#24303a',lw:5}),
 w({n:'DMR',t:'sn',ammo:'heavy',dmg:58,rps:2.2,mag:10,reload:2.8,sp:.003,rc:2.2,range:320,zoom:3,auto:false,head:2.2,col:'#3a4a2a',lw:7}),
 w({n:'Pistol',t:'pi',ammo:'light',dmg:24,rps:6,mag:15,reload:1.4,sp:.012,rc:.8,range:100,auto:false,col:'#505560',lw:14}),
 w({n:'Hand Cannon',t:'pi',ammo:'light',dmg:56,rps:2.2,mag:7,reload:2,sp:.01,rc:2.5,range:130,auto:false,col:'#8a8f99',lw:8}),
 w({n:'Rocket Launcher',t:'ex',ammo:'rockets',dmg:100,splash:6.5,speed:55,rps:.8,mag:1,reload:3.3,rc:3,auto:false,col:'#4a5a3a',lw:5}),
 w({n:'Grenade Launcher',t:'ex',ammo:'rockets',dmg:70,splash:5,speed:32,grav:14,bounce:.4,fuse:1.6,rps:1.6,mag:6,reload:3.2,rc:1.5,auto:false,col:'#3f4a55',lw:6}),
 w({n:'Banana Blaster',t:'fun',ammo:'light',dmg:18,splash:2.5,speed:38,grav:4,rps:2.5,mag:8,reload:2,rc:1,auto:false,col:'#ffe14a',sp:.01,sp2:'banana',lw:9}),
 w({n:'Rubber Chicken Cannon',t:'fun',ammo:'rockets',dmg:30,splash:4,speed:40,grav:3,kb:18,rps:1.2,mag:4,reload:3,rc:2,auto:false,col:'#fff08a',sp2:'chicken',lw:6}),
 w({n:'Confetti Cannon',t:'fun',ammo:'shells',dmg:3,pellets:16,sp:.12,rps:1.3,mag:6,reload:2.5,range:30,kb:3,rc:1.5,auto:false,col:'#ff6bd6',sp2:'confetti',lw:8}),
 w({n:'Bouncy Ball Gun',t:'fun',ammo:'med',dmg:38,splash:3,speed:30,grav:16,bounce:.85,fuse:3.5,rps:2.8,mag:12,reload:2.4,rc:1,col:'#3cd0ff',sp2:'ball',lw:8}),
 w({n:'Frying Pan',t:'melee',dmg:65,rps:1.2,range:3.2,melee:true,kb:14,col:'#2b2b2b',lw:7,auto:false}),
 w({n:'Disco Laser',t:'fun',ammo:'light',dmg:9,rps:20,mag:100,reload:2.5,sp:.004,rc:.2,range:120,col:'#ff3dff',laser:1,lw:6}),
 w({n:'Sticky Bomb Launcher',t:'ex',ammo:'rockets',dmg:85,splash:5.5,speed:36,grav:12,fuse:1.8,bounce:0,rps:1.2,mag:4,reload:3,rc:1.5,auto:false,col:'#6a4a8a',lw:5}),
 w({n:'Potato Cannon',t:'fun',ammo:'light',dmg:32,speed:85,grav:8,rps:3,mag:10,reload:2.2,rc:1.2,auto:false,col:'#b08a55',sp2:'potato',lw:9}),
 w({n:'Fish Slapper',t:'melee',dmg:42,rps:2,range:3,melee:true,kb:8,col:'#5ab0d0',lw:8,auto:true}),
 w({n:'Pirate Blunderbuss',t:'sg',ammo:'shells',dmg:14,pellets:14,rps:.6,mag:1,reload:2.2,sp:.1,rc:4,range:30,kb:10,auto:false,col:'#6a3d1a',lw:5}),
  w({n:'Homing Missile Launcher',t:'ex',ammo:'rockets',dmg:62,splash:4.5,speed:30,grav:0,homing:1,rps:1.1,mag:4,reload:3,rc:1.2,auto:false,col:'#5a7a4a',lw:5}),
  // v99 (Season 4): the sea weapons. They replace the Time Rift ones. Reef chests and the Drowned Crew drop them, and now and then ordinary loot does too.
  // `dyn` marks them (the name is from the season the system was built in): they hit 20% harder inside a risen reef (DYN.dmgIn in season2.js).
  w({n:'Harpoon Gun',t:'sn',dyn:1,ammo:'heavy',dmg:82,speed:120,grav:4,kb:-17,rps:.9,mag:1,reload:2,sp:.002,rc:3,life:3,zoom:2.5,auto:false,sp2:'harpoon',col:'#c8782a',lw:5}),
  w({n:'Bubble Blaster',t:'smg',dyn:1,ammo:'light',dmg:17,speed:36,grav:-.6,homing:1,kb:4,rps:7,mag:28,reload:2,sp:.05,rc:.35,life:2.2,quiet:1,sp2:'bubble',col:'#4ac8f0',lw:9}),
  w({n:'Water Cannon',t:'fun',dyn:1,ammo:'med',dmg:5,rps:18,mag:60,reload:2.8,sp:.03,rc:.25,range:32,kb:3,col:'#2f8fe0',lw:7}),
  w({n:'Deck Cannon',t:'ex',dyn:1,ammo:'rockets',dmg:95,splash:5.5,speed:46,grav:11,rps:.7,mag:1,reload:2.9,rc:4.5,auto:false,life:5,sp2:'cball',col:'#4a4f5c',lw:5}),
  w({n:'Pufferfish Launcher',t:'ex',dyn:1,ammo:'rockets',dmg:64,splash:4.6,speed:30,grav:13,bounce:.6,fuse:1.7,rps:1.4,mag:4,reload:3,rc:1.5,auto:false,life:4,sp2:'puffer',col:'#f0b83a',lw:6}),
  w({n:'Jellyfish Launcher',t:'fun',dyn:1,ammo:'rockets',dmg:50,splash:4,speed:28,grav:9,bounce:.3,fuse:1.4,rps:1.2,mag:3,reload:3,rc:1.4,auto:false,life:3,sp2:'jelly',col:'#c070f0',lw:5}),
  w({n:'Angry Seagull Launcher',t:'fun',dyn:1,ammo:'rockets',dmg:58,splash:3.6,speed:24,grav:0,homing:1,rps:1,mag:3,reload:3,rc:1.2,life:5,auto:false,sp2:'gull',col:'#e8eef4',lw:5}),
  w({n:'Coral Shotgun',t:'sg',dyn:1,ammo:'shells',dmg:9,pellets:10,rps:1.5,mag:6,reload:3,sp:.055,rc:2.8,range:36,kb:4,auto:false,col:'#ff7a6a',lw:7}),
  w({n:'Trident',t:'melee',dyn:1,melee:true,dmg:58,rps:1.15,range:4.6,kb:11,col:'#e0b040',lw:5,auto:false}),
  w({n:'Cutlass',t:'melee',dyn:1,melee:true,dmg:31,rps:2.6,range:3.3,kb:4,col:'#cfd8e2',lw:7,auto:true}),
  w({n:'Anchor Hammer',t:'melee',dyn:1,melee:true,dmg:84,rps:.7,range:3.8,kb:12,stun:4,col:'#5a6476',lw:4,auto:false}),
  w({n:'Fishing Rod',t:'melee',dyn:1,melee:true,dmg:28,rps:1.4,range:6.5,kb:-13,col:'#a86a3a',lw:6,auto:false}),
  w({n:'Crab Claws',t:'melee',dyn:1,melee:true,dmg:25,rps:2.8,range:3,kb:3,combo:1.8,col:'#e8452a',lw:6,auto:true}),
  // v100: the deep-water set. Each has its own trick (see dynweapons.js): torpedoes dive into water and hunt, the conch blows people away, the eel's
  // spark jumps to others nearby, the whirlpool drags everyone in, and the blunderbuss turns hits into shield.
  w({n:'Torpedo Launcher',t:'ex',dyn:1,ammo:'rockets',dmg:88,splash:5,speed:34,grav:9,rps:.8,mag:2,reload:3.2,rc:2.6,auto:false,life:6,sp2:'torp',col:'#d8a020',lw:5}),
  w({n:'Whirlpool Launcher',t:'fun',dyn:1,ammo:'rockets',dmg:24,splash:3,speed:30,grav:12,rps:.7,mag:2,reload:3.4,rc:2,auto:false,life:5,sp2:'whirl',col:'#2aa8d8',lw:4}),
  w({n:'Conch Horn',t:'sg',dyn:1,ammo:'shells',dmg:34,sonic:13,kb:20,rps:.85,mag:4,reload:2.6,rc:2.2,range:13,auto:false,snd:'conch',col:'#f4b8a0',lw:6}),
  w({n:'Electric Eel',t:'smg',dyn:1,ammo:'light',dmg:13,rps:9,mag:36,reload:2.2,sp:.02,rc:.2,range:26,chain:7,tc:'#8affff',snd:'zapp',col:'#e8d020',lw:6}),
  w({n:'Treasure Blunderbuss',t:'sg',dyn:1,ammo:'shells',dmg:8,pellets:14,rps:.9,mag:2,reload:2.6,sp:.075,rc:3.4,range:26,kb:7,loot:2,tc:'#ffd23d',auto:false,col:'#8a4a24',lw:5}),
  w({n:'Swordfish Rapier',t:'melee',dyn:1,melee:true,dmg:37,rps:2,range:4.8,kb:3,col:'#5a7aa8',lw:6,auto:true}),
  // v74: Steel Eclipse exclusive. Only in that mode; a clean hit starts the duel cutscene.
  w({n:'Starfall Katana',t:'melee',xcl:1,duel:1,melee:true,dmg:62,rps:1.5,range:3.8,kb:7,col:'#2a3fa8',lw:5,auto:false}),
  // v106 (5.0). Models and tricks are in armory.js. nw: turns up more often than the other sea weapons
  w({n:'Tidal Bow',t:'sn',dyn:1,nw:1,ammo:'heavy',charge:.95,dmg:92,speed:105,grav:9,rps:1.7,mag:6,reload:2,sp:.002,rc:2.4,life:4,zoom:1.9,auto:true,sp2:'tide',snd:'bow',col:'#2a9ade',lw:6}),
  w({n:'Squid Launcher',t:'fun',dyn:1,nw:1,ammo:'rockets',dmg:36,splash:4.8,speed:34,grav:11,rps:1.1,mag:3,reload:2.8,rc:1.8,life:4,auto:false,sp2:'squid',snd:'squish',col:'#ff5aa0',lw:5}),
  w({n:'Magnet Gun',t:'fun',dyn:1,nw:1,ammo:'med',dmg:5,rps:15,mag:75,reload:2.4,sp:.008,rc:.15,range:42,kb:-8,pull:1,laser:1,tc:'#ff6a6a',snd:'magnet',col:'#e0342a',lw:6}),
  w({n:'Lightning Rod',t:'sn',dyn:1,nw:1,ammo:'heavy',dmg:64,rps:1.05,mag:5,reload:2.6,sp:.002,rc:3,range:110,zoom:1.8,chain:8,wet:12,tc:'#8affff',snd:'thunder1',auto:false,col:'#ffe14a',lw:5}),
  w({n:'Freeze Ray',t:'smg',dyn:1,nw:1,ammo:'light',dmg:10,rps:13,mag:52,reload:2.3,sp:.01,rc:.15,range:46,frz:1,laser:1,tc:'#9feaff',snd:'frostray',col:'#6fd8f8',lw:6}),
  w({n:'Boomerang Shell',t:'fun',dyn:1,nw:1,ammo:'med',dmg:52,speed:44,grav:0,rps:1.6,mag:3,reload:1.8,rc:1.4,life:4,auto:false,sp2:'shell',snd:'toss',col:'#3a9a4a',lw:7}),
  w({n:'Bee Hive Launcher',t:'fun',dyn:1,nw:1,ammo:'rockets',dmg:20,splash:2.4,speed:32,grav:12,rps:.9,mag:2,reload:3,rc:1.6,life:5,auto:false,sp2:'hive',col:'#f0b83a',lw:5}),
  w({n:'Paddle',t:'melee',dyn:1,nw:1,melee:true,dmg:44,rps:1.5,range:3.9,kb:17,col:'#b8864a',lw:7,auto:false}),
  w({n:'Kraken Staff',t:'fun',dyn:1,nw:1,rare:4,ammo:'rockets',dmg:30,splash:2.5,speed:42,grav:7,rps:.6,mag:2,reload:3.4,rc:2,life:4,auto:false,sp2:'krk',snd:'launch',col:'#5a2a8a',lw:2}),
  // v120: the Kraken's own weapon. Nothing else drops it. A clean hit starts its cutscene (abyss.js)
  w({n:'Abysscaller',t:'melee',xcl:1,duel:1,abyss:1,rare:5,melee:true,dmg:68,rps:1.35,range:4.7,kb:8,col:'#5a1f9a',lw:7,auto:false}),
];
export const ITEMS={
 bandage:{n:'Bandage',kind:'heal',time:2,hp:15,cap:75,col:'#f2f2f2',stack:15,give:5,lw:14,ic:'🩹'},
 medkit:{n:'Medkit',kind:'heal',time:4,hp:100,cap:100,col:'#ff4d4d',stack:3,give:1,lw:4,ic:'➕'},
 minishield:{n:'Mini Shield',kind:'shield',time:2,sh:25,cap:50,col:'#4db8ff',stack:6,give:2,lw:12,ic:'🧪'},
 bigshield:{n:'Big Shield',kind:'shield',time:3.5,sh:50,cap:100,col:'#2d6bff',stack:3,give:1,lw:4,ic:'🛡'},
 chug:{n:'Chug Jug',kind:'chug',time:5,col:'#ae5dff',stack:1,give:1,lw:1.2,ic:'🍼'},
 grapple:{n:'Grappling Hook',kind:'grapple',col:'#ffd23d',stack:6,give:3,lw:3,ic:'🪝'},
 pad:{n:'Launch Pad',kind:'place',col:'#2dff8f',stack:4,give:2,lw:3,ic:'⏫'},
 frag:{n:'Frag Grenade',kind:'throw',col:'#6b8f3a',stack:6,give:3,lw:8,ic:'💣'},
 boogie:{n:'Boogie Bomb',kind:'throw',col:'#ff55ff',stack:4,give:2,lw:4,ic:'🪩'},
 banana:{n:'Banana Peel',kind:'place',col:'#ffe14a',stack:6,give:3,lw:4,ic:'🍌'},
 jet:{n:'Jetpack',kind:'buff',buff:'jet',time:1.2,col:'#9be0ff',stack:2,give:1,lw:1.2,ic:'🚀'},
 energy:{n:'Energy Drink',kind:'buff',buff:'energy',time:1,hp:10,col:'#c6ff3d',stack:4,give:2,lw:2.4,ic:'🥤'},
 pepper:{n:'Chili Pepper',kind:'buff',buff:'spicy',time:1,col:'#ff3a1a',stack:4,give:2,lw:2,ic:'🌶️'},
 cloak:{n:'Invis Cloak',kind:'buff',buff:'cloak',time:1.5,col:'#7a6cff',stack:2,give:1,lw:1,ic:'👻'},
 drone:{n:'Recon Drone',kind:'deploy',col:'#7fe9ff',stack:2,give:1,lw:1.4,ic:'🛸'},
 strike:{n:'Air Strike',kind:'call',col:'#ff4d3d',stack:2,give:1,lw:.9,ic:'🎯'},
 frost:{n:'Frost Grenade',kind:'throw',col:'#8fe9ff',stack:4,give:2,lw:2,ic:'❄️'},
 flare:{n:'Flare Gun',kind:'throw',col:'#ff6a3d',stack:4,give:2,lw:2,ic:'🧨'},
 pills:{n:'Pills',kind:'buff',buff:'calm',time:1.1,col:'#e8efe9',stack:3,give:1,lw:0,ic:'💊'},
 shock:{n:'Shock Trap',kind:'place',col:'#ffe14a',stack:4,give:2,lw:1.6,ic:'⚡'},
};
// ---------------------------------------------------------------------------------------------
// HERO BALANCE TABLE – every tunable number for Chill Guy and Jay lives here (see ABILITIES.md).
// Times are seconds, distances are metres, speeds are m/s. Damage is applied BEFORE the global
// WEAPON_DMG_MUL because it is ability damage, not weapon damage.
// ---------------------------------------------------------------------------------------------
export const BAL={
 chill:{
  hp:75,
  disappear:{cd:16,dur:3,botSeeRange:6,shimmerRange:4.5},            // cloak; attacking / taking damage ends it
  cold:{cd:14,dur:4,dmgMul:1.3,speedMul:1.15},                        // weapon damage +30%, move speed +15%
  strike:{cd:9,range:8.5,speed:27,maxDash:.3,dmg:30,backMul:2,backCone:.35,slow:.4,slowT:2,backSlowT:2.8,hostSlack:1.6},
  quiet:{stepVol:.25,stepRange:12,botVisMul:.75}                      // passive: Quiet Steps
 },
 jay:{
  hp:110,
  pan:{cd:7,speedOut:32,speedBack:38,range:19,dmgOut:28,dmgBack:22,hitR:1.1,kb:6,life:3.4,catchR:1.6,height:1.15},
  food:{cd:10,speed:27,grav:12,arc:.1,
   burger:{heal:15,dmg:12},
   pizza:{r:3.2,dur:5,hps:5,dmg:6},
   chilli:{dmg:36,r:4.2,minFalloff:.4,daze:.8},
   banana:{r:2.6,dur:6,slip:1.4,immune:2.2,dmg:0}},
  kitchen:{cd:26,prep:.55,moveMul:.35,speed:20,grav:15,r:4.6,dur:6,hps:8},
  passive:{foodHealMul:1.15,useTimeMul:.8,pickupReach:1.35}           // Chef's Touch
 },
 healTick:.5,         // heal zones pay out this often
 slipTick:.1          // banana patches check this often
};
export const FOODS=['burger','pizza','chilli','banana'];
export const FOOD_ICON={burger:'\u{1F354}',pizza:'\u{1F355}',chilli:'\u{1F336}\uFE0F',banana:'\u{1F34C}'};
export const CHARS=[
 {id:'coolguy15',name:'Coolguy15',role:'All-rounder',hp:100,color:'#6ec6ff',
  ab:[{n:'Ground Slam',cd:12,d:'Jump into the air and slam down, sending projectiles flying in every direction.'},
      {n:'Overdrive Aura',cd:14,d:'Gain an aura that boosts attack speed by 50% for 3 seconds.'},
      {n:'Energy Dodge',cd:8,d:'Quick backward dodge that leaves an energy burst behind.'}]},
 {id:'zach',name:'Zach',role:'Attacker / Tank',hp:115,color:'#ffd84a',
  ab:[{n:'Burger Break',cd:20,d:'Eat a burger to restore 20% health. Short stun while chewing.'},
      {n:'Chomp Lunge',cd:10,d:'Lunge forward and bite an enemy for 20% of their max health.'},
      {n:'Sugar Rush',cd:18,d:'Gain a 25 point temporary shield and +15% move speed for 5 seconds.'}]},
 {id:'chillguy',name:'Chill Guy',role:'Stealth / Glass Cannon',hp:BAL.chill.hp,color:'#7fe0ff',hero:true,
  passive:{n:'Quiet Steps',ic:'quiet',d:'Footsteps are 75% quieter and bots spot him from 25% less distance.'},
  ab:[{n:'Disappear',cd:BAL.chill.disappear.cd,ic:'disappear',d:'Become invisible for '+BAL.chill.disappear.dur+' seconds. Attacking or taking damage reveals you.'},
      {n:'Cold Blooded',cd:BAL.chill.cold.cd,ic:'cold',d:'+30% weapon damage and +15% move speed for '+BAL.chill.cold.dur+' seconds.'},
      {n:'Sneaky Strike',cd:BAL.chill.strike.cd,ic:'strike',d:'Dash at an enemy for '+BAL.chill.strike.dmg+' damage ('+BAL.chill.strike.dmg*BAL.chill.strike.backMul+' from behind) and slow them.'}]},
 {id:'jay',name:'Jay',role:'Chef / Support',hp:BAL.jay.hp,color:'#ff9a3c',hero:true,
  passive:{n:"Chef's Touch",ic:'chef',d:'Reaches food and healing items from further away, uses them 20% faster and heals 15% more from food.'},
  ab:[{n:'Pan Boomerang',cd:BAL.jay.pan.cd,ic:'pan',d:'Throw your pan. It hits enemies on the way out ('+BAL.jay.pan.dmgOut+') and back ('+BAL.jay.pan.dmgBack+') before returning to you.'},
      {n:'Food Fight',cd:BAL.jay.food.cd,ic:'food',d:'Lob a random food: Burger heals a teammate '+BAL.jay.food.burger.heal+', Pizza makes a healing area, Chilli explodes, Banana makes a slippery patch.'},
      {n:'Kitchen Special',cd:BAL.jay.kitchen.cd,ic:'kitchen',d:'Cook up a healing station that restores teammates nearby for '+BAL.jay.kitchen.dur+' seconds.'}]},
 {id:'doran',name:'Doran',role:'Scout / Support',hp:100,color:'#6fd46a',
  ab:[{n:'Honk Blast',cd:11,d:'Honk so loud that enemies close to you are blown back and take 8 damage.'},
      {n:'Snack Break',cd:16,d:'Stop for a snack and heal 15 HP.'},
      {n:'Scoot',cd:9,d:'A quick scoot forward in a burst of speed.'}]},
 {id:'cal',name:'Cal',role:'Offence / Tank',hp:130,color:'#e8473a',
  passive:{n:'Thick Skin',ic:'tough',d:'Takes 10% less damage from every attack.'},
  ab:[{n:'Brace',cd:14,d:'Brace for 4 seconds: gain a 30 point shield that soaks up damage.'},
      {n:'Stomp Shock',cd:10,d:'Stomp the ground. Enemies within 5 m take 16 damage and are knocked back.'},
      {n:'Rage',cd:16,d:'Roar for 5 seconds: your attacks deal 50% more damage.'}]},
 {id:'mason',name:'Mason',role:'Foodie / Bruiser',hp:125,color:'#1ea4e8',hero:true,
  passive:{n:'Second Helping',ic:'second',d:'Healing items give Mason 25% more health, and he can grab them from further away.'},
  ab:[{n:'Snack Attack',cd:16,ic:'snack',d:'Wolf down a snack: heal 30 HP and run 15% faster for 4 seconds.'},
      {n:'Belly Bounce',cd:11,ic:'belly',d:'Leap forward belly first. The landing hits enemies within 4.5 m for 22 damage and bounces them into the air.'},
      {n:'Mega Burp',cd:17,ic:'burp',d:'A colossal burp that blasts everyone in front of you up to 10 m away: 18 damage, a big shove and 2 seconds of slowness.'}]},
 {id:'jameson',name:'Jameson Lee Cooper',role:'Summoner / Support',hp:110,color:'#f0c070',hero:true,
  passive:{n:'Proud Dad',ic:'proud',d:'Takes 15% less damage while at least one of his kids is alive.'},
  ab:[{n:'Summon Kids',cd:16,ic:'kids',d:'Call 3 random kids (up to 8 at once): a Scout, a laser-eyed Gazer, a Brawler, a fast Skitter or a Little Medic who heals the family. Kids fade after 38 seconds.'},
      {n:'Rally!',cd:14,ic:'rally',d:'Send the kids after the enemy you are facing for 7 seconds: they run 25% faster and hit 25% harder.'},
      {n:'Family Reunion',cd:30,ic:'reunion',d:'All kids teleport to you and heal fully, 2 more join (up to 10), you heal 25 and the family gets the Rally boost for 8 seconds.'}]},
];
export const KILL_NAMES={'-67':'A boulder','-68':'The UFO','-69':'The hot potato','-70':'A twister','-66':'Lava','-65':'The Usher','-62':'The Kraken','-61':'The Clinger','-60':'The Passenger','-59':'The Mirror','-58':'The Caller','-57':'The Crawler','-56':'The Tall Child','-54':'Wild Card','-53':'The Neighbour','-52':'The Broadcast','-51':'The Hummer','-50':'Long Harold','-48':'Mega Burp','-47':'Belly Bounce','-46':'Drowning','-45':"Jameson's Kid",'-44':'Water Orb','-43':'Leviathan Charge','-42':'Leviathan Breath','-41':'Jellyfish Sting','-40':'Drowned Harpoon','-39':'Drowned Cutlass','-38':'Spore Grenade','-37':'Zombie Blast','-36':'Zombie Spit','-35':'Zombie Bite','-34':'Fungal Contagion','-33':'Mycelium Mine','-32':'Spore Vent','-31':'Hurricane','-30':'Tornado','-29':'Stomp Shock','-28':'Honk Blast','-27':'Fall Damage','-26':'Spore Trap','-1':'Ground Slam','-2':'Energy Burst','-3':'Shockwave','-4':'Chomp','-5':'Frag Grenade','-9':'The Storm','-10':'Sneaky Strike','-11':'Pan Boomerang','-12':'Food Fight','-13':'Chilli Blast','-14':'Recon Drone','-15':'Air Strike','-16':'Frost Grenade','-17':'Boogie Bomb','-20':'Run Over','-21':'Car Crash','-22':'Car Explosion','-23':'Lightning','-24':'Meteor','-25':'Building Collapse'};
export const ACTIONS=[
 ['fwd','Move Forward','KeyW'],['back','Move Back','KeyS'],['left','Move Left','KeyA'],['right','Move Right','KeyD'],
 ['jump','Jump / Leave Bus','Space'],['sprint','Sprint','ShiftLeft'],['crouch','Crouch / Slide','KeyC'],
 ['fire','Fire / Use','Mouse0'],['aim','Aim Down Sights','Mouse2'],['reload','Reload','KeyR'],['interact','Interact / Pick Up','KeyE'],
 ['ab1','Ability 1','KeyQ'],['ab2','Ability 2','KeyF'],['ab3','Ability 3','KeyV'],
 ['s1','Slot 1 (Melee)','Digit1'],['s2','Slot 2','Digit2'],['s3','Slot 3','Digit3'],['s4','Slot 4','Digit4'],['s5','Slot 5','Digit5'],['s6','Slot 6','Digit6'],
 ['next','Next Slot','WheelDown'],['prev','Previous Slot','WheelUp'],['drop','Drop Item','KeyX'],['lastw','Quick Swap Last Slot','KeyH'],['emote','Emote / Cancel (Pixel Panic: camera)','KeyG'],['roll','Roll (when knocked)','KeyZ'],['build','Build Mode','KeyB'],['rotate','Rotate Piece (Pixel Panic: emote)','KeyT'],['matcycle','Cycle Material','KeyY'],['map','Big Map','KeyM'],['score','Scoreboard','Tab'],['spec','Next Spectate Target','Mouse0'],
 ['carSeat','Swap Car Seat','KeyO'],['kidhold','Jameson: Kids Hold / Follow','KeyK'],['torch','Torch (Dead Air)','KeyL'],['ping','Ping for your team','KeyN'],['order','Order bot teammates','KeyU'],['card1','Wild Cards: take card 1','Digit7'],['card2','Wild Cards: take card 2','Digit8'],['card3','Wild Cards: take card 3','Digit9'],['cardR','Wild Cards: new cards','Digit0'],['cardmod','Wild Cards: hold, then 1 2 3','KeyJ'],
];
export const DEFAULT_SETTINGS={fpsCap:0,fear:'Full',reduceFlash:false,drawings:true,quality:'High',scale:100,res:'native',fov:92,fps:false,master:80,sfx:90,music:40,emo:90,amb:90,ui:90,vox:90,steps:90,cuts:90,emoOthers:'On',emoFilm:true,emoDist:'Normal',emoDuck:true,nightA:false,mono:false,bgMute:true,sens:1,camSens:1,touchSens:1.2,touchAds:.7,aimAssist:60,autoFire:false,autoPickup:true,touchAccel:true,touchFire2:true,touchLeft:false,haptics:true,touchSize:100,touchOpacity:80,adsSens:.7,invertY:false,crouchToggle:false,aimToggle:false,autoSprint:false,hitmarkers:true,dmgNumbers:true,shake:1,bob:1,mapRotate:true,dist:'Far',particles:'High',pix:'Slight',vib:132,bright:108,xcol:'#ffffff',xsize:1,sporeFx:100,hudScale:100,uiAuto:true,uiScale:100,wxLabel:true,lowHpPulse:true,pickupLog:true,gfxV:73,adaptive:true,autoQ:true,targetFps:60,aa:'MSAA 4x',bloom:60,bloomRad:55,flare:'Low',flareInt:60,shafts:40,tone:'Filmic',exposure:100,ao:'Low',aoInt:55,mblur:0,vig:25,ca:10,grain:5,sharp:20,grade:'Default',shadowRes:2048,shadowDist:110,shadowRate:1,skyRes:384,skyBake:true,autoExp:true,reflect:'Water + objects',sway:true,grass:'Medium',life:true,night:false,cosmic:'Off',atmo:0,novaRate:'Normal',ultraPreset:'Realistic',bounce:0,contact:false,relief:false,ssr:false};
// v69: graphics presets. Picking one fills in every effect below; changing any single effect switches the preset to Custom.
export const GFX_KEYS=['aa','bloom','bloomRad','flare','flareInt','shafts','tone','exposure','ao','aoInt','mblur','vig','ca','grain','sharp','grade','shadowRes','shadowDist','shadowRate','skyRes','autoExp','reflect','sway','grass','life','night','cosmic','atmo','novaRate','bounce','contact','relief','ssr'];
export const GFX_PRESETS={
 Low:{aa:'Off',bloom:0,bloomRad:50,flare:'Off',flareInt:60,shafts:0,tone:'Off',exposure:100,ao:'Off',aoInt:60,mblur:0,vig:0,ca:0,grain:0,sharp:0,grade:'Default',shadowRes:0,shadowDist:64,shadowRate:1,skyRes:192,autoExp:false,reflect:'Off',sway:false,grass:'Off',life:false,night:false,cosmic:'Off',atmo:0},
 Medium:{aa:'FXAA',bloom:45,bloomRad:50,flare:'Off',flareInt:60,shafts:0,tone:'Soft',exposure:100,ao:'Off',aoInt:60,mblur:0,vig:20,ca:0,grain:0,sharp:15,grade:'Default',shadowRes:1024,shadowDist:64,shadowRate:2,skyRes:256,autoExp:false,reflect:'Off',sway:false,grass:'Off',life:false,night:false,cosmic:'Off',atmo:0},
 High:{aa:'MSAA 4x',bloom:60,bloomRad:55,flare:'Low',flareInt:60,shafts:40,tone:'Filmic',exposure:100,ao:'Low',aoInt:55,mblur:0,vig:25,ca:10,grain:5,sharp:20,grade:'Default',shadowRes:2048,shadowDist:110,shadowRate:1,skyRes:384,autoExp:true,reflect:'Water + objects',sway:true,grass:'Medium',life:true,night:false,cosmic:'Off',atmo:0},
 Ultra:{aa:'TAA',bloom:75,bloomRad:65,flare:'High',flareInt:70,shafts:60,tone:'Filmic',exposure:100,ao:'High',aoInt:65,mblur:40,vig:30,ca:15,grain:6,sharp:25,grade:'Realistic',shadowRes:4096,shadowDist:130,shadowRate:1,skyRes:512,autoExp:true,reflect:'Water + objects',sway:true,grass:'High',life:true,night:true,cosmic:'Full',atmo:45,bounce:60,contact:true,relief:true,ssr:true}};
for(const k of['Low','Medium','High'])Object.assign(GFX_PRESETS[k],{bounce:0,contact:false,relief:false,ssr:false});
for(const k in GFX_PRESETS)GFX_PRESETS[k].novaRate='Normal';
// v76: the Ultra tab's own presets. Each one is a complete set of graphics values (the Ultra quality preset uses whichever you pick, or your own edits).
const U0=GFX_PRESETS.Ultra;
export const ULTRA_PRESETS={
 Realistic:Object.assign({},U0),
 Balanced:Object.assign({},U0,{bloom:65,ao:'Low',aoInt:55,mblur:0,grain:4,ca:8,shadowRes:2048,shadowDist:110,grass:'Medium',cosmic:'Night sky',atmo:30,shafts:45,skyRes:384,sharp:20,bounce:0}),
 Cinematic:Object.assign({},U0,{tone:'ACES',grade:'Cinematic',bloom:80,bloomRad:70,mblur:60,vig:45,ca:22,grain:14,flareInt:85,shafts:70,atmo:50,exposure:105}),
 Cosmic:Object.assign({},U0,{grade:'Vivid',bloom:90,bloomRad:75,ca:25,atmo:25,cosmic:'Full',night:true,flareInt:80,novaRate:'Frequent'}),
 Maximum:Object.assign({},U0,{bloom:80,bloomRad:70,flareInt:80,shafts:75,ao:'High',aoInt:80,mblur:50,shadowRes:4096,shadowDist:170,grass:'High',atmo:60,skyRes:512,sharp:30,grain:8,bounce:85})};
// resolution, particle density and fog distance per preset (Custom behaves like High here)
export const Q_TABLE={Low:{pr:.6,fx:.4,fog:350},Medium:{pr:.85,fx:.7,fog:550},High:{pr:1,fx:1,fog:800},Ultra:{pr:1,fx:1,fog:1000},Custom:{pr:1,fx:1,fog:800}};

export const POI_NAMES=[];
export function keyLabel(c){if(!c)return '—';if(c.startsWith('Key'))return c.slice(3);if(c.startsWith('Digit'))return c.slice(5);const m={Mouse0:'LMB',Mouse1:'MMB',Mouse2:'RMB',Mouse3:'Mouse 4',Mouse4:'Mouse 5',WheelUp:'Wheel ↑',WheelDown:'Wheel ↓',Space:'Space',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',AltLeft:'L-Alt',AltRight:'R-Alt',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',Escape:'Esc',Enter:'Enter',Tab:'Tab',CapsLock:'Caps'};return m[c]||c}
