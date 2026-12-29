// Season 3: Time Rift (Season 2, The Fungus, is kept below as legacy data so what players earned in it stays theirs).
// Data for the free Battle Pass (20 levels), XP rates, skins and trails.
// No imports on purpose: shared.js, movement.js and the menus all read from here.
export const SEASON={id:4,name:'High Tide',short:'Season 4',intro:'The last Time Rift tore open under the sea, and the sea came through. The island is flooding. Here is what is new:'};

// Battle Pass XP comes from the same things that pay Swag Tokens (see emote.js awardTokens). It is a separate number.
export const XP={played:25,perMinute:12,kill:50,top10:75,win:300};
export const BP_LEVELS=20;
export const xpFor=n=>200+25*(n-1);                       // XP to go from level n-1 to level n
export const xpTotal=n=>{let t=0;for(let i=1;i<=n;i++)t+=xpFor(i);return t};
// where a given amount of XP puts the player: lvl reached (0..20), XP into the next level and what that level needs
export function levelOf(xp){
 xp=Math.max(0,Math.floor(xp||0));let lvl=0,left=xp;
 while(lvl<BP_LEVELS&&left>=xpFor(lvl+1)){left-=xpFor(lvl+1);lvl++}
 const max=lvl>=BP_LEVELS;
 return{lvl,max,into:max?0:left,need:max?0:xpFor(lvl+1),pct:max?1:left/xpFor(lvl+1),xp}
}
// XP for one finished match, as parts for the end screen
export function matchXp({kills,minutes,won,place}){
 const parts=[['Played',XP.played],['Eliminations',kills*XP.kill],['Survival',minutes*XP.perMinute]];
 if(won)parts.push(['Victory',XP.win]);else if(place&&place<=10)parts.push(['Top 10',XP.top10]);
 return{parts:parts.filter(p=>p[1]>0),total:parts.reduce((a,p)=>a+p[1],0)}
}

// skins: the art is front/side/back PNGs (see shared.js). A skin only ever replaces the picture, never the stats or abilities.
export const SKINS={
 // Season 2 (legacy: the Season 2 pass is over, so these can no longer be earned)
 jay_fungus:{id:'jay_fungus',char:'jay',name:'Fungus Jay',lvl:10,legacy:2},
 zach_mycelium:{id:'zach_mycelium',char:'zach',name:'Mycelium Zach',lvl:20,legacy:2},
 // Season 3 Battle Pass
 zach_ancient:{id:'zach_ancient',char:'zach',name:'Ancient Zach',lvl:10,legacy:3},
 friday_jay:{id:'friday_jay',char:'jay',name:'Friday Jay',lvl:20,legacy:3},
 // Season 4 Battle Pass
 doran_diver:{id:'doran_diver',char:'doran',name:'Deep Diver Doran',lvl:10},
 cal_pirate:{id:'cal_pirate',char:'cal',name:'Captain Cal',lvl:20},
 // Item Shop skins (bought with Swag Tokens, no level needed)
 // v106
 mason_streamer:{id:'mason_streamer',char:'mason',name:'Streamer Mason',price:900,isNew:1,desc:'Mason with fluffy curls and his favourite T-shirt. Live now.'},
 jameson_bbq:{id:'jameson_bbq',char:'jameson',name:'BBQ Jameson',price:1000,isNew:1,desc:'Dad is on the grill. Apron, chef hat and a big smile.'},
 chillguy_inverted:{id:'chillguy_inverted',char:'chillguy',name:'Inverted Chill Guy',price:1100,isNew:1,desc:'Every colour flipped. A pale ghost with long black tears.'},
 coolguy15_coolgirl:{id:'coolguy15_coolgirl',char:'coolguy15',name:'Coolgirl',price:700,desc:'Coolguy15 with pink hair and a cheeky smile.'},
 coolguy15_notsocool:{id:'coolguy15_notsocool',char:'coolguy15',name:'Not So Cool',price:500,desc:'Coolguy15 trying a little too hard in a red cap.'},
 coolguy15_doodle:{id:'coolguy15_doodle',char:'coolguy15',name:'Doodle',price:800,desc:'Coolguy15 as a hand-drawn doodle in a big hat (front view only).'},
 zach_melon:{id:'zach_melon',char:'zach',name:'Melon',price:600,desc:'Zach as a very juicy watermelon (front view only).'},
 jameson_son:{id:'jameson_son',char:'jameson',name:'The Son',price:900,desc:'Jameson as one of his own kids: a pen-drawn little guy (front view only).'}
};

// sprint trails earned in the Battle Pass (the locker stores their id in profile.trail)
import {TRAILS5,trail5} from './shop5.js';
export const TRAILS={
 'bp:spore':{id:'bp:spore',name:'Spore Trail',c1:'#b6ff6a',c2:'#5fe0a0',lvl:2,legacy:2},
 'bp:root':{id:'bp:root',name:'Root Trail',c1:'#b07a3c',c2:'#5a8a3a',lvl:11,legacy:2},
 'bp:cloud':{id:'bp:cloud',name:'Spore Cloud Trail',c1:'#e6ffb8',c2:'#9be8ff',lvl:17,legacy:2},
 // Season 3 Battle Pass trails
 'bp:rift':{id:'bp:rift',name:'Rift Spark Trail',c1:'#7ff0ff',c2:'#c58bff',lvl:2,legacy:3,desc:'Crackling sparks leak out of the rift behind you.'},
 'bp:lantern':{id:'bp:lantern',name:'Lantern Trail',c1:'#ff6a3a',c2:'#ffd23d',lvl:11,legacy:3,desc:'Little paper lanterns float up as you sprint.'},
 'bp:ink':{id:'bp:ink',name:'Calligraphy Trail',c1:'#1a1a22',c2:'#6a6a7a',lvl:17,legacy:3,desc:'Brush strokes of ink fall behind you.'},
 // Season 4 Battle Pass trails
 'bp:drop':{id:'bp:drop',name:'Droplet Trail',c1:'#7fdcff',c2:'#ffffff',lvl:2,desc:'Water splashes up from every step.'},
 'bp:koi':{id:'bp:koi',name:'Koi Trail',c1:'#ff7a2a',c2:'#ffffff',lvl:11,desc:'Little koi leap along behind you.'},
 'bp:foam':{id:'bp:foam',name:'Seafoam Trail',c1:'#eafcff',c2:'#7fe8d8',lvl:17,desc:'A long wake of white foam follows your sprint.'},
 // Item Shop trails (v39)
 'sh:rainbow':{id:'sh:rainbow',name:'Rainbow Trail',c1:'#ff4a6a',c2:'#4a9aff',price:400,desc:'A trail that cycles through every colour.'},
 'sh:star':{id:'sh:star',name:'Star Trail',c1:'#ffe27a',c2:'#ffffff',price:500,desc:'Twinkling stars drift up behind you.'},
 'sh:ember':{id:'sh:ember',name:'Ember Trail',c1:'#ff9a1a',c2:'#ff3a00',price:500,desc:'Glowing embers rise from your footsteps.'},
 'sh:bubble':{id:'sh:bubble',name:'Bubble Trail',c1:'#bfeaff',c2:'#6ac8ff',price:400,desc:'Soft bubbles float up as you sprint.'},
 ...TRAILS5
};
// one burst of a trail behind a sprinting player; `fx` is the game's particle system (fx.js)
export function trailEmit(fx,pos,id){
 const r=Math.random;if(trail5(fx,pos,id))return;
 if(id==='bp:spore'){
  const c=r()<.5?'#b6ff6a':'#5fe0a0';
  fx.emit(pos.x+(r()-.5)*.5,pos.y+.3+r()*.5,pos.z+(r()-.5)*.5,(r()-.5)*.5,.5+r()*.7,(r()-.5)*.5,c,.9,-.1,.3,.6,.4)
 }else if(id==='bp:root'){
  const c=r()<.6?'#8a5a2a':'#4f8a3a';
  fx.emit(pos.x+(r()-.5)*.35,pos.y+.12,pos.z+(r()-.5)*.35,(r()-.5)*1.1,.2+r()*.5,(r()-.5)*1.1,c,.55,2.4,.2,0,0)
 }else if(id==='sh:rainbow'){
  const c=['#ff4a6a','#ff9a3a','#ffd23d','#4adf7a','#4a9aff','#a05aff'][(Math.random()*6)|0];
  fx.emit(pos.x+(r()-.5)*.4,pos.y+.25+r()*.4,pos.z+(r()-.5)*.4,(r()-.5)*.4,.3+r()*.4,(r()-.5)*.4,c,.8,0,.28,.3,.4,.9)
 }else if(id==='sh:star'){
  fx.emit(pos.x+(r()-.5)*.5,pos.y+.3+r()*.7,pos.z+(r()-.5)*.5,(r()-.5)*.3,.6+r()*.6,(r()-.5)*.3,r()<.5?'#ffe27a':'#ffffff',.9,-.1,.2,0,.3,1)
 }else if(id==='sh:ember'){
  fx.emit(pos.x+(r()-.5)*.4,pos.y+.15,pos.z+(r()-.5)*.4,(r()-.5)*.6,.7+r()*.8,(r()-.5)*.6,r()<.5?'#ff9a1a':'#ff3a00',.7,-.4,.18,-.1,.3,1)
 }else if(id==='sh:bubble'){
  fx.puff(pos.x+(r()-.5)*.4,pos.y+.25,pos.z+(r()-.5)*.4,(r()-.5)*.3,.5+r()*.4,(r()-.5)*.3,r()<.5?'#bfeaff':'#ffffff',1.1,.3,.5,.45,-.1,.6)
 }else if(id==='bp:rift'){
  fx.emit(pos.x+(r()-.5)*.5,pos.y+.2+r()*.9,pos.z+(r()-.5)*.5,(r()-.5)*1.4,(r()-.3)*1.2,(r()-.5)*1.4,r()<.5?'#7ff0ff':'#c58bff',.5,0,.14,0,.2,1)
 }else if(id==='bp:lantern'){
  fx.emit(pos.x+(r()-.5)*.4,pos.y+.3+r()*.4,pos.z+(r()-.5)*.4,(r()-.5)*.3,.7+r()*.6,(r()-.5)*.3,r()<.5?'#ff6a3a':'#ffd23d',1.1,-.1,.22,.2,0,.8)
 }else if(id==='bp:ink'){
  fx.puff(pos.x+(r()-.5)*.4,pos.y+.25+r()*.3,pos.z+(r()-.5)*.4,(r()-.5)*.3,.1+r()*.2,(r()-.5)*.3,r()<.7?'#1a1a22':'#55556a',.9,.4,.9,.5,0,.6)
 }else if(id==='bp:drop'){
  for(let i=0;i<2;i++)fx.emit(pos.x+(r()-.5)*.4,pos.y+.1,pos.z+(r()-.5)*.4,(r()-.5)*1.8,1.6+r()*1.6,(r()-.5)*1.8,r()<.6?'#7fdcff':'#ffffff',.6,6,.16,-.05,0,.9)
 }else if(id==='bp:koi'){
  const a=r()*6.283;for(let i=0;i<3;i++)fx.emit(pos.x+Math.cos(a)*i*.1,pos.y+.15,pos.z+Math.sin(a)*i*.1,Math.cos(a)*.9,2.7-i*.12,Math.sin(a)*.9,i===1?'#ffffff':'#ff7a2a',.8,6,.26-i*.05,0,0,1)
 }else if(id==='bp:foam'){
  fx.puff(pos.x+(r()-.5)*.5,pos.y+.12,pos.z+(r()-.5)*.5,(r()-.5)*.8,.15+r()*.3,(r()-.5)*.8,r()<.7?'#f4feff':'#8ff0e0',1.3,.6,1.6,.6,0,1.1)
 }else if(id==='bp:cloud'){
  fx.puff(pos.x+(r()-.5)*.4,pos.y+.25,pos.z+(r()-.5)*.4,(r()-.5)*.5,.35+r()*.4,(r()-.5)*.5,r()<.5?'#e6ffb8':'#bff0ff',.9,.9,1.5,.5,0,1.1)
 }
}

// Season 2 Battle Pass track (legacy). Kept so the ids of cosmetics earned in Season 2 still resolve.
// The Battle Pass track. `live:false` rewards are shown on the track but cannot be claimed until the feature they unlock ships.
// type: skin, trail, frame, hat, landing, emote, weapon, glider, pack, elim
export const REWARDS_S2=[
 {lvl:1,id:'frame_spore',name:'Spore Nameplate',type:'frame',icon:'\u{1F344}',desc:'A mossy nameplate for your profile.',live:true},
 {lvl:2,id:'bp:spore',name:'Spore Trail',type:'trail',desc:'Glowing spores drift behind you while you sprint.',live:true},
 {lvl:3,id:'hat_puffcap',name:'Puffcap',type:'hat',icon:'\u{1F9E2}',desc:'A soft mushroom cap for your character.',live:true},
 {lvl:4,id:'land_ring',name:'Spore Ring',type:'landing',icon:'\u{1F4AB}',desc:'A ring of spores bursts out when you land.',live:true},
 {lvl:5,id:'emote_dance',name:'Spore Dance',type:'emote',icon:'\u{1F483}',desc:'A fungus-themed emote.',live:true},
 {lvl:6,id:'wp_blaster',name:'Fungal Blaster Finish',type:'weapon',icon:'\u{1F52B}',desc:'A mossy finish for the Fungal Blaster.',live:true},
 {lvl:7,id:'gl_cloud',name:'Spore Cloud Glider',type:'glider',icon:'☁️',desc:'Glide on a glowing cloud of spores.',live:true},
 {lvl:8,id:'pk_root',name:'Root Backpack',type:'pack',icon:'\u{1F392}',desc:'A backpack woven from fungal roots.',live:true},
 {lvl:9,id:'el_burst',name:'Spore Burst',type:'elim',icon:'\u{1F4A5}',desc:'Opponents you eliminate burst into spores.',live:true},
 {lvl:10,id:'jay_fungus',name:'Fungus Jay',type:'skin',skin:'jay_fungus',desc:'A full Jay skin overgrown with fungus. Skins change looks only, never abilities or stats.',live:true,big:true},
 {lvl:11,id:'bp:root',name:'Root Trail',type:'trail',desc:'Thin roots snap out of the ground behind you.',live:true},
 {lvl:12,id:'gl_mushroom',name:'Giant Mushroom Glider',type:'glider',icon:'\u{1F344}',desc:'Glide under a giant mushroom cap.',live:true},
 {lvl:13,id:'wp_root',name:'Root Shooter Finish',type:'weapon',icon:'\u{1F33F}',desc:'A woven-root finish for the Root Shooter.',live:true},
 {lvl:14,id:'land_burst',name:'Mushroom Burst',type:'landing',icon:'\u{1F344}',desc:'Mushrooms sprout where you land.',live:true},
 {lvl:15,id:'emote_rise',name:'Mycelium Rise',type:'emote',icon:'\u{1F331}',desc:'A longer emote in several stages.',live:true},
 {lvl:16,id:'pk_glow',name:'Glowing Spore Pack',type:'pack',icon:'✨',desc:'A backpack that glows and sheds spores.',live:true},
 {lvl:17,id:'bp:cloud',name:'Spore Cloud Trail',type:'trail',desc:'Big pale clouds of spores follow your sprint.',live:true},
 {lvl:18,id:'gl_roots',name:'Woven Roots Glider',type:'glider',icon:'\u{1F9F6}',desc:'A glider made from twisting roots.',live:true},
 {lvl:19,id:'el_bloom',name:'Infection Bloom',type:'elim',icon:'\u{1F33A}',desc:'Opponents you eliminate bloom into mushrooms.',live:true},
 {lvl:20,id:'zach_mycelium',name:'Mycelium Zach',type:'skin',skin:'zach_mycelium',desc:'The premium reward: a full Zach skin grown from mycelium.',live:true,big:true}
];

// Season 3 Battle Pass track. Same shape as Season 2: 20 free levels, one reward each, a skin at 10 and 20.
export const REWARDS_S3=[
 {lvl:1,id:'frame_rift',name:'Rift Nameplate',type:'frame',icon:'\u{1F4DC}',desc:'A jade nameplate with a crack of rift light.',live:true},
 {lvl:2,id:'bp:rift',name:'Rift Spark Trail',type:'trail',desc:'Crackling sparks leak out of the rift behind you.',live:true},
 {lvl:3,id:'hat_scholar',name:"Scholar's Cap",type:'hat',icon:'\u{1F393}',desc:'A black silk cap with a jade button, as worn at the Imperial court.',live:true},
 {lvl:4,id:'land_rift',name:'Rift Ripple',type:'landing',icon:'\u{1F300}',desc:'Rings of rift light ripple out when you land.',live:true},
 {lvl:5,id:'emote_gong',name:'Gong Strike',type:'emote',icon:'\u{1F514}',desc:'Wind up and strike a giant gong. A bell tolls and the air ripples.',live:true},
 {lvl:6,id:'wa_flint',name:'Flintlock Finish',type:'weapon',icon:'\u{1F52B}',desc:'An aged brass and walnut coat for every weapon you hold.',live:true},
 {lvl:7,id:'gl_kite',name:'Lantern Kite',type:'glider',icon:'\u{1F3EE}',desc:'Glide under a red paper lantern kite.',live:true},
 {lvl:8,id:'pk_scroll',name:'Scroll Case',type:'pack',icon:'\u{1F4DC}',desc:'A lacquered bamboo case full of scrolls.',live:true},
 {lvl:9,id:'el_ink',name:'Ink Splash',type:'elim',icon:'\u{1F58C}',desc:'Opponents you eliminate burst into a splash of ink.',live:true},
 {lvl:10,id:'zach_ancient',name:'Ancient Zach',type:'skin',skin:'zach_ancient',desc:'Zach in a straw hat, pulled out of Imperial China by the rift. Skins change looks only, never abilities or stats.',live:true,big:true},
 {lvl:11,id:'bp:lantern',name:'Lantern Trail',type:'trail',desc:'Little paper lanterns float up as you sprint.',live:true},
 {lvl:12,id:'gl_dragon',name:'Paper Dragon',type:'glider',icon:'\u{1F409}',desc:'Glide on the back of a red and gold paper dragon.',live:true},
 {lvl:13,id:'wa_jade',name:'Jade Finish',type:'weapon',icon:'\u{1F7E2}',desc:'A polished green jade coat for every weapon you hold.',live:true},
 {lvl:14,id:'land_ink',name:'Ink-Wash Landing',type:'landing',icon:'\u{1F5BC}',desc:'A wash of black ink and little bamboo shoots where you land.',live:true},
 {lvl:15,id:'emote_drum',name:'Dynasty Drum',type:'emote',icon:'\u{1F941}',desc:'Beat a war drum in four stages, ending with a thunderous finish.',live:true},
 {lvl:16,id:'pk_rift',name:'Rift Pack',type:'pack',icon:'\u{1F300}',desc:'A backpack that holds a small, glowing tear in time.',live:true},
 {lvl:17,id:'bp:ink',name:'Calligraphy Trail',type:'trail',desc:'Brush strokes of ink fall behind you.',live:true},
 {lvl:18,id:'gl_portal',name:'Time-Rift Portal Glider',type:'glider',icon:'\u{1F320}',desc:'Glide under a swirling portal between two eras.',live:true},
 {lvl:19,id:'el_brush',name:'Calligraphy Brush',type:'elim',icon:'\u{1F58C}',desc:'A brush paints a red seal where your opponent fell.',live:true},
 {lvl:20,id:'friday_jay',name:'Friday Jay',type:'skin',skin:'friday_jay',desc:'The premium reward: a full Jay skin, dressed for the weekend.',live:true,big:true}
];
// Season 4 Battle Pass track: 20 free levels, one reward each, a skin at 10 and 20.
export const REWARDS_S4=[
 {lvl:1,id:'frame_tide',name:'Tide Nameplate',type:'frame',icon:'🌊',desc:'A blue nameplate with a rising water line.',live:true},
 {lvl:2,id:'bp:drop',name:'Droplet Trail',type:'trail',desc:'Water splashes up from every step.',live:true},
 {lvl:3,id:'hat_snorkel',name:'Snorkel Mask',type:'hat',icon:'🤿',desc:'A bright yellow mask and snorkel. It does not give you more air.',live:true},
 {lvl:4,id:'land_belly',name:'Belly Splash',type:'landing',icon:'💦',desc:'A huge splash and rings of water when you land.',live:true},
 {lvl:5,id:'emote_paddle',name:'Dog Paddle',type:'emote',icon:'🐕',desc:'Paddle through the air like there is water everywhere. There might be.',live:true},
 {lvl:6,id:'wa_barnacle',name:'Barnacle Finish',type:'weapon',icon:'🐚',desc:'Sea-worn teal metal crusted with barnacles, on every weapon.',live:true},
 {lvl:7,id:'gl_manta',name:'Manta Ray Glider',type:'glider',icon:'🌊',desc:'Glide on the wide, spotted back of a manta ray.',live:true},
 {lvl:8,id:'pk_dive',name:'Dive Tank',type:'pack',icon:'🫧',desc:'A brass tank with a working gauge. It leaks a few bubbles.',live:true},
 {lvl:9,id:'el_splash',name:'Splash Out',type:'elim',icon:'💧',desc:'Opponents you eliminate burst into a column of water.',live:true},
 {lvl:10,id:'doran_diver',name:'Deep Diver Doran',type:'skin',skin:'doran_diver',desc:'Doran in full deep-sea gear, straight from the wreck. Skins change looks only, never abilities or stats.',live:true,big:true},
 {lvl:11,id:'bp:koi',name:'Koi Trail',type:'trail',desc:'Little koi leap along behind you.',live:true},
 {lvl:12,id:'gl_boat',name:'Paper Boat Glider',type:'glider',icon:'⛵',desc:'A giant folded paper boat, upside down, and surprisingly airworthy.',live:true},
 {lvl:13,id:'wa_coral',name:'Coral Finish',type:'weapon',icon:'🪸',desc:'Pink and orange coral grows over every weapon you hold.',live:true},
 {lvl:14,id:'land_whirl',name:'Whirlpool Landing',type:'landing',icon:'🌀',desc:'A whirlpool spins out from where you land.',live:true},
 {lvl:15,id:'emote_shanty',name:'Sea Shanty',type:'emote',icon:'🪗',desc:'Four stages: pick up the tune, sway, dance a jig and take a bow.',live:true},
 {lvl:16,id:'pk_treasure',name:'Treasure Pack',type:'pack',icon:'💰',desc:'A captain\'s chest that cannot quite hold its coins.',live:true},
 {lvl:17,id:'bp:foam',name:'Seafoam Trail',type:'trail',desc:'A long wake of white foam follows your sprint.',live:true},
 {lvl:18,id:'gl_jelly',name:'Jellyfish Glider',type:'glider',icon:'🪼',desc:'A glowing jellyfish with long trailing arms.',live:true},
 {lvl:19,id:'el_tentacle',name:'Tentacle Drag',type:'elim',icon:'🐙',desc:'Tentacles rise and drag your opponent under.',live:true},
 {lvl:20,id:'cal_pirate',name:'Captain Cal',type:'skin',skin:'cal_pirate',desc:'The premium reward: Cal, captain of the ship that rode in on the wave.',live:true,big:true}
];
for(const r of REWARDS_S2)r.season=2;
for(const r of REWARDS_S4)r.season=4;
for(const r of REWARDS_S3)r.season=3;
// the track on the Battle Pass screen is always the current season's
export const REWARDS=REWARDS_S4;
// every reward id from every season (cosmetics.js looks ids up here)
export const ALL_REWARDS=[...REWARDS_S2,...REWARDS_S3,...REWARDS_S4];
export const TYPE_LABEL={skin:'Character skin',trail:'Sprint trail',frame:'Nameplate',hat:'Accessory',landing:'Landing effect',emote:'Emote',weapon:'Weapon finish',glider:'Glider',pack:'Backpack',elim:'Elimination effect'};

// ---- map corruption: which named locations the fungus has taken, and how far it has gone
export const TIERS={
 heavy:{reach:2.1,power:1,giants:9,mush:80,small:50,roots:46,glow:26,shelf:6,rubble:30,motes:260,roof:6},
 medium:{reach:1.75,power:.7,giants:3,mush:34,small:26,roots:18,glow:12,shelf:3,rubble:8,motes:110,roof:3},
 light:{reach:1.5,power:.4,giants:0,mush:12,small:12,roots:6,glow:5,shelf:1,rubble:0,motes:36,roof:1}
};
// themes give each place its own colours and habits (taller caps, more shelf fungi, more rubble, more roots)
export const THEMES={
 ruin:{caps:['#6f4bd8','#9b6bff','#4fb8d8'],ground:'#4a3a78',glow:['#7df9ff','#c58bff'],capW:1.25,stemH:1,shelf:1,rubble:1.6,roots:1,glowMul:1},
 forest:{caps:['#2fb38a','#58e0a8','#9bff6a'],ground:'#2b6a5a',glow:['#9bff6a','#58e0ff'],capW:.8,stemH:1.55,shelf:1,rubble:.4,roots:1.5,glowMul:1.3},
 rot:{caps:['#c97a2a','#e0a040','#a64a8a'],ground:'#6a5a2a',glow:['#ffd060','#ff8ad0'],capW:1,stemH:.8,shelf:2.6,rubble:1,roots:.8,glowMul:.8},
 bloom:{caps:['#d84a8a','#ff7ab8','#b45bd8'],ground:'#7a3a6a',glow:['#ff8ad0','#ffd0f0'],capW:1.1,stemH:.9,shelf:.8,rubble:.6,roots:.9,glowMul:1.4},
 moss:{caps:['#8ab82a','#c0e04a','#4aa860'],ground:'#5a6a2a',glow:['#d8ff5a','#7affc0'],capW:.95,stemH:1.1,shelf:1.4,rubble:.7,roots:1.2,glowMul:1},
  // v38: the three new sites each get a palette of their own (fog is the tint this place gives the purple ambience fog)
  ember:{caps:['#e0502a','#ff8a3a','#8a2a4a'],ground:'#4a2a2a',glow:['#ffb050','#ff5a6a'],capW:1.15,stemH:.85,shelf:1.8,rubble:2,roots:.9,glowMul:1.1,fog:'#5a2a38'},
  frost:{caps:['#9ad0ff','#dff4ff','#7a8aff'],ground:'#4a5a7a',glow:['#bff4ff','#a8b8ff'],capW:.9,stemH:1.3,shelf:.9,rubble:.5,roots:1.1,glowMul:1.5,fog:'#4a5a8a'},
  tide:{caps:['#1fc8c0','#3a8aff','#9a5aff'],ground:'#2a4a5a',glow:['#5affe0','#5ab0ff'],capW:1,stemH:1.15,shelf:1.2,rubble:.8,roots:1.7,glowMul:1.6,fog:'#2a5a6a'}
};
export const CORRUPT={};   // v60: the fungus is gone from the map
// Spore vents erupt on a fixed timetable once `start` seconds have passed; infected players pass infection on within `contagion` metres.
// (v54: the creeping ground fungus that used to spread during the match is gone.)
export const SPREAD={start:20,contagion:3,vent:{every:16,warn:2.6,r:3.4,dmg:12,count:{heavy:5,medium:3,light:1}}};
// Zombie Hives (v54): every heavy place gets one, plus `medium` of the medium ones. A woken hive (a player within `wake` m, or it was shot)
// sends out a Crawler every `every` s, up to `brood` alive at once (more when it is below half health). Destroy it for loot.
export const HIVE={medium:2,every:7,brood:3,wake:55};
// Fungus spread (v54, visual only). The fungus grows out of every infected place from `start` s at `rate` m/s (up to `max` m of growth, scaled by the place's
// power) and takes over the places it reaches. New ground gets extra spore traps and pods (counts per kind of place, `colony` = a newly taken place).
export const GROWTH={start:25,rate:.45,max:100,traps:{heavy:5,medium:2,light:1,colony:2},pods:{heavy:3,medium:1,light:0,colony:1}};
// Spore traps (v38). The host runs them; every machine builds the same traps from the map (traps.js).
export const TRAP={trigger:4,radius:6,life:5,rearm:20,count:{heavy:10,medium:5,light:2},gap:9,overlay:6,stacks:1};
// Fungal ambience (v38): inside a corrupted place the fog turns purple and thick, the sky and light go cold and violet, and a low hum rises.
export const AMBIENCE={fogNear:.55,fogFar:.62,sky:.55,light:.4,hum:.5,rate:1.6};


export const RIFT={first:45,every:60,warn:8,swap:9,epochs:30,min:3,max:5,regen:1.5,reach:1.1,push:1,pushV:17,pushUp:9,vent:15};
// v99, Reef Rise (it replaces the Rift Shifts): every minute the sea claims a few places. Coral, a sunken temple and treasure push up out of the ground there for
// one round, then sink again. push: the wave sweeps people off the spot first. vent: how hard a bubble vent throws you up. Pirate Siege: more places at once.
export const RIFT_SIEGE={first:30,every:45,min:6,max:9};
// The Drowned Crew sleeps as coral statues in a risen reef; ghost jellyfish drift out when it rises and sinks. The Leviathan is the boss.
export const DYN={
 cap:16,capSiege:30,                                  // crew and jellyfish alive at once (the Leviathan does not count)
 wake:24,                                             // a statue wakes when a player gets this close (m) or it is hurt
 perZone:{tsword:3,tarcher:2},general:.45,generalMax:2,
 wraith:{max:5,maxSiege:8,life:26,per:1},
 dmgIn:1.2,                                           // sea weapons inside a risen reef
 dmg:{slash:20,genSlash:32,genSlam:38,genCharge:28,arrow:13,touch:14,orb:16,breath:38,swoop:42,fire:7},
 dragon:{t:420,tSiege:200,hover:10,orbit:26},
 siege:{waveFirst:50,waveEvery:55,base:4,step:2,max:14,generalEvery:4}
};

// the lobby banner and the first-join summary. `live` ones work now; the rest are shown as "coming soon" until they ship.
export const SLIDES=[
 {id:'trailer',icon:'\u{1F3AC}',tag:'WATCH',title:'Season 4: High Tide',text:'The sea has come through the rift. Watch how it happened.',live:true,go:'@cut',art:'wave',ch:['cal_pirate','doran_diver']},
 {id:'pass',icon:'\u{1F3C6}',tag:'FREE',title:'New Battle Pass',text:'20 free rewards, up to Deep Diver Doran and Captain Cal.',live:true,go:'pass',art:'pass',ch:['doran_diver']},
 {id:'flood',icon:'\u{1F30A}',tag:'NEW',title:'The island is flooding',text:'Every closed storm circle brings the water up. Swim, dive, get to high ground.',live:true,go:'play',art:'flood',ch:['zach']},
 {id:'final5',icon:'\u{1F525}',tag:'NEW',title:'The new Final Five',text:'Meet the last five up close, then fight it out in the Final Duel.',live:true,go:'play',art:'fire',ch:['coolguy15','jay']},
 {id:'kraken',icon:'\u{1F419}',tag:'RUMOUR',title:'Something is down there',text:'Sailors keep reporting one very big eye.',live:true,go:'@cut',art:'kraken',ch:[]}
];
