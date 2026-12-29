// v83: Achievements. Every achievement is "a counter reaches a number": the game feeds counters (kills, wins, tokens earned, metres driven ...),
// achCheck() unlocks whatever has been reached, and a popup slides in for each unlock. Progress lives in profile.ach so it syncs with accounts.
//   profile.ach = {u:{id:timestamp}, c:{counter:number}, s:{setName:[values]}, seeded:1}
// Feeds: game.js handleEvent -> achEv (kills, emotes, chests, revives, deaths), game.js update -> achTick (distance, cars, gliding, weather),
// emote.js awardTokens -> achMatchEnd (match results), plus small hooks in shop / locker / quests / profile / accounts / main.
import {WEAPONS,CHARS} from './data.js';
import {GM,GM_KEYS,MODES} from './teams.js';
import {levelOf} from './season2.js';

const $=id=>document.getElementById(id);
const NCH=CHARS.length;
const TIER={bronze:{p:5,c:'#cd7f32',l:'Bronze'},silver:{p:10,c:'#d5deee',l:'Silver'},gold:{p:25,c:'#ffd84a',l:'Gold'},legend:{p:50,c:'#d58cff',l:'Legend'}};
export const CATS=['Victory','Combat','Game modes','Explorer','Collector','Social','Fun'];
const B='bronze',S='silver',G='gold',L='legend';
// [id, category, tier, icon, name, description, counter, target, hidden]
const LIST=[
 // ---------------------------------------------------------------- Victory
 ['m1','Victory',B,'🎮','First Steps','Play your first match','matches',1],
 ['m10','Victory',B,'🕹️','Regular','Play 10 matches','matches',10],
 ['m50','Victory',S,'🎖️','Veteran','Play 50 matches','matches',50],
 ['m100','Victory',G,'🏅','Hardcore','Play 100 matches','matches',100],
 ['m500','Victory',L,'🛋️','Touch Grass? Never','Play 500 matches','matches',500],
 ['w1','Victory',B,'🏆','Victory Royale','Win your first match','wins',1],
 ['w5','Victory',B,'🥇','Getting Good','Win 5 matches','wins',5],
 ['w10','Victory',S,'👑','Ten Crowns','Win 10 matches','wins',10],
 ['w25','Victory',S,'💎','Crowned','Win 25 matches','wins',25],
 ['w50','Victory',G,'🌟','Royalty','Win 50 matches','wins',50],
 ['w100','Victory',L,'🔱','Untouchable','Win 100 matches','wins',100],
 ['t1','Victory',B,'🔟','Top Ten','Finish in the top 10','top10',1],
 ['t10','Victory',S,'📈','Consistent','Finish in the top 10 ten times','top10',10],
 ['t50','Victory',G,'📊','Always There','Finish in the top 10 fifty times','top10',50],
 ['st2','Victory',S,'✌️','Back to Back','Win 2 matches in a row','bestStreak',2],
 ['st3','Victory',G,'🎩','Hat Trick','Win 3 matches in a row','bestStreak',3],
 ['st5','Victory',L,'🔥','Dynasty','Win 5 matches in a row','bestStreak',5],
 ['pac','Victory',G,'☮️','Pacifist Victory','Win a match without a single elimination','pacifist',1],
 ['ramp','Victory',G,'💥','Rampage Royale','Win a match with 10 or more eliminations','rampageWin',1],
 ['thread','Victory',G,'🧵','Hanging by a Thread','Win a match with 10 HP or less left','lowHpWin',1],
 ['long10','Victory',S,'⏱️','Marathon','Stay alive for 10 minutes in one match','maxSecs',600],
 ['long15','Victory',G,'⌛','The Long Haul','Stay alive for 15 minutes in one match','maxSecs',900],
 ['time1','Victory',B,'🕐','Time Flies','Stay alive for 1 hour in total','secs',3600],
 ['time10','Victory',G,'🕰️','Lifer','Stay alive for 10 hours in total','secs',36000],
 // ---------------------------------------------------------------- Combat
 ['kr1','Combat',S,'🐙','Calamari','Damage the Kraken and see it fall','kraken',1],
 ['kr5','Combat',L,'🌊','Terror of the Deep','Help to defeat the Kraken 5 times','kraken',5],
 ['krt','Combat',G,'⚔️','Boss Fighter','Do the most damage to the Kraken','krakenTop',1],
 ['k1','Combat',B,'🎯','First Blood','Get your first elimination','kills',1],
 ['k10','Combat',B,'🔫','Warming Up','Get 10 eliminations','kills',10],
 ['k50','Combat',S,'🏹','Hunter','Get 50 eliminations','kills',50],
 ['k100','Combat',S,'💯','Centurion','Get 100 eliminations','kills',100],
 ['k250','Combat',G,'☠️','Slayer','Get 250 eliminations','kills',250],
 ['k500','Combat',G,'👹','Exterminator','Get 500 eliminations','kills',500],
 ['k1000','Combat',L,'🐉','Living Legend','Get 1,000 eliminations','kills',1000],
 ['mk5','Combat',S,'🖐️','High Five','Get 5 eliminations in one match','maxKills',5],
 ['mk10','Combat',G,'🌪️','Rampage','Get 10 eliminations in one match','maxKills',10],
 ['mk15','Combat',L,'⚡','Unstoppable','Get 15 eliminations in one match','maxKills',15],
 ['d1k','Combat',B,'🩸','Damage Dealer','Deal 1,000 damage in total','dmg',1000],
 ['d10k','Combat',S,'🔨','Wrecking Crew','Deal 10,000 damage in total','dmg',10000],
 ['d50k','Combat',G,'🏗️','Demolition','Deal 50,000 damage in total','dmg',50000],
 ['d100k','Combat',L,'🌋','Natural Disaster','Deal 100,000 damage in total','dmg',100000],
 ['md500','Combat',S,'🥊','Heavy Hitter','Deal 500 damage in one match','maxDmg',500],
 ['md1k','Combat',G,'☄️','Wrecking Ball','Deal 1,000 damage in one match','maxDmg',1000],
 ['h1','Combat',B,'💀','Headhunter','Get an elimination with a headshot','heads',1],
 ['h10','Combat',S,'👁️','Sharp Eye','Get 10 headshot eliminations','heads',10],
 ['h50','Combat',G,'🦅','Skull Collector','Get 50 headshot eliminations','heads',50],
 ['me1','Combat',B,'🗡️','Up Close','Eliminate someone with a melee weapon','meleeKills',1],
 ['me25','Combat',S,'⚔️','Brawler','Get 25 melee eliminations','meleeKills',25],
 ['pick','Combat',S,'⛏️','Pick Me!','Eliminate someone with the Pickaxe','pickKills',1],
 ['pan','Combat',S,'🍳','Pan Man','Eliminate someone with the Frying Pan','panKills',1],
 ['fish','Combat',S,'🐟','Something\'s Fishy','Eliminate someone with the Fish Slapper','fishKills',1],
 ['snp','Combat',S,'🔭','Sniper Elite','Get 10 eliminations with sniper-type weapons','sniperKills',10],
 ['sgn','Combat',S,'💢','Shotgun Surgeon','Get 10 eliminations with shotguns','shotgunKills',10],
 ['bm','Combat',S,'🚀','Boom!','Get 10 eliminations with explosive weapons','boomKills',10],
 ['fun','Combat',S,'🤡','Fun Police','Get 10 eliminations with the silly weapons','funKills',10],
 ['abl','Combat',S,'✨','Power Play','Get 10 eliminations with character abilities','abilityKills',10],
 ['dyn','Combat',S,'🔱','Sea Legs','Get 10 eliminations with sea weapons','dynKills',10],
 ['rr1','Combat',S,'🚗','Road Rage','Eliminate someone with a car','roadKills',1],
 ['rr5','Combat',G,'🏁','Hit and Run','Eliminate 5 players with cars','roadKills',5],
 ['kn5','Combat',B,'🤕','Down You Go','Knock 5 players down in team modes','knocks',5],
 ['rv1','Combat',B,'🩹','Medic!','Revive a knocked teammate','revives',1],
 ['rv10','Combat',S,'🚑','Field Medic','Revive 10 teammates','revives',10],
 ['rvd','Combat',B,'💚','Second Chance','Get revived by a teammate','revived',1],
 // ---------------------------------------------------------------- Game modes
 ['gbr','Game modes',S,'🏝️','Royal Victory','Win a Battle Royale','wins_br',1],
 ['gch','Game modes',S,'🌀','Chaos Champion','Win a Chaos Rising match','wins_chaos',1],
 ['gou','Game modes',S,'🧟','Last Survivor','Win an Outbreak match','wins_outbreak',1],
 ['gsi','Game modes',S,'🏴‍☠️','Siege Breaker','Win a Pirate Siege match','wins_siege',1],
 ['gme','Game modes',S,'⚔️','Blade Master','Win a Steel Eclipse match','wins_melee',1],
 ['gbr10','Game modes',G,'🏖️','Royale Master','Win 10 Battle Royales','wins_br',10],
 ['gch5','Game modes',G,'🎲','Chaos Lord','Win 5 Chaos Rising matches','wins_chaos',5],
 ['gou5','Game modes',G,'🧪','Plague Doctor','Win 5 Outbreak matches','wins_outbreak',5],
 ['gsi5','Game modes',G,'🐙','Pirate King','Win 5 Pirate Siege matches','wins_siege',5],
 ['gme5','Game modes',G,'🌌','Eclipse Knight','Win 5 Steel Eclipse matches','wins_melee',5],
 ['gtry','Game modes',S,'🧭','Tourist','Play every game mode at least once','gmPlayed',GM_KEYS.length],
 ['gall','Game modes',L,'🎓','Mode Master','Win a match in every game mode','gmWon',GM_KEYS.length],
 ['zsolo','Game modes',B,'🐺','Lone Wolf','Win a Solo match','wins_solo',1],
 ['zduo','Game modes',S,'👯','Dynamic Duo','Win a Duos match','wins_duo',1],
 ['ztrio','Game modes',S,'🔺','Triple Threat','Win a Trios match','wins_trio',1],
 ['zsqd','Game modes',S,'🛡️','Squad Goals','Win a Squads match','wins_squad',1],
 ['zall','Game modes',G,'📐','Every Size Fits','Win in Solo, Duos, Trios and Squads','sizesWon',4],
 ['zpty','Game modes',G,'🎉','Better Together','Win a match with a real player on your team','partyWins',1],
 ['zpt5','Game modes',L,'🥳','Party Animal','Win 5 matches with a real player on your team','partyWins',5],
 ['cp3','Game modes',B,'🎭','Try Everyone','Play a match with 3 different characters','charsPlayed',3],
 ['cp7','Game modes',S,'🧑‍🎤','Character Actor','Play a match with every character','charsPlayed',NCH],
 ['cw3','Game modes',G,'🎪','Many Faces','Win a match with 3 different characters','charsWon',3],
 // ---------------------------------------------------------------- Explorer
 ['ds1','Explorer',B,'👟','Taking a Stroll','Travel 1 km on foot or by car','dist',1000],
 ['ds10','Explorer',S,'🥾','Long Walk','Travel 10 km','dist',10000],
 ['ds100','Explorer',G,'🗺️','Around the World','Travel 100 km','dist',100000],
 ['car1','Explorer',B,'🚙','Road Trip','Get in a car','carsEntered',1],
 ['car10','Explorer',S,'🚕','Taxi!','Get in a car 10 times','carsEntered',10],
 ['cd5','Explorer',S,'🛣️','Joyride','Drive 5 km in total','carDist',5000],
 ['cd50','Explorer',G,'🏎️','Road Warrior','Drive 50 km in total','carDist',50000],
 ['gl1','Explorer',B,'🪂','Take Off','Glide down from the Battle Bus','glides',1],
 ['gl25','Explorer',S,'🛩️','Frequent Flyer','Glide down 25 times','glides',25],
 ['gls','Explorer',G,'☁️','Sky Surfer','Spend 10 minutes gliding in total','glideSecs',600],
 ['ch1','Explorer',B,'📦','Treasure Hunter','Open a chest','chests',1],
 ['ch50','Explorer',S,'💰','Looter','Open 50 chests','chests',50],
 ['ch250','Explorer',G,'🏴‍☠️','Hoarder','Open 250 chests','chests',250],
 ['sup','Explorer',S,'📮','Air Mail','Open a supply drop','supplies',1],
 ['imp','Explorer',S,'🏮','Imperial Treasure','Open an Imperial Chest','impChests',1],
 ['pod','Explorer',S,'🍄','Spore Collector','Open a Spore Pod','pods',1],
 ['wst','Explorer',S,'🌧️','Singing in the Rain','Spend a minute in a thunderstorm','stormSecs',60],
 ['wsd','Explorer',S,'🌧️','Soaked','Spend a minute out in the rain','sandSecs',60],
 ['wfg','Explorer',S,'🌫️','Lost in the Mist','Spend a minute in coastal fog','fogSecs',60],
 ['whu','Explorer',G,'🌀','Eye of the Storm','Spend 45 seconds in a hurricane','hurrSecs',45],
 ['nov','Explorer',S,'🌠','Stargazer','Watch a supernova (Graphics: Space effects set to Full)','novaSecs',10],
 ['rft','Explorer',S,'🌊','Beachcomber','Be in a match when a reef rises','riftShifts',1],
 ['rft25','Explorer',G,'🐠','Reef Keeper','Live through 25 Reef Rises','riftShifts',25],
 ['tab','Explorer',B,'🧰','Menu Explorer','Visit 10 different menu tabs','tabsVisited',10],
 // ---------------------------------------------------------------- Collector
 ['te100','Collector',B,'🪙','Pocket Change','Earn 100 Swag Tokens in total','tokensEarned',100],
 ['te1k','Collector',B,'💵','Saver','Earn 1,000 Swag Tokens in total','tokensEarned',1000],
 ['te5k','Collector',S,'💸','Stacking Up','Earn 5,000 Swag Tokens in total','tokensEarned',5000],
 ['te10k','Collector',G,'🤑','Big Money','Earn 10,000 Swag Tokens in total','tokensEarned',10000],
 ['te50k','Collector',L,'🏦','Tycoon','Earn 50,000 Swag Tokens in total','tokensEarned',50000],
 ['bal1k','Collector',S,'🐷','Piggy Bank','Hold 1,000 Swag Tokens at once','maxTokens',1000],
 ['bal5k','Collector',G,'💼','Rainy Day Fund','Hold 5,000 Swag Tokens at once','maxTokens',5000],
 ['sp500','Collector',B,'🛍️','Shopper','Spend 500 Swag Tokens in the shop','spent',500],
 ['sp2k','Collector',S,'🧾','Big Spender','Spend 2,500 Swag Tokens in the shop','spent',2500],
 ['sp10k','Collector',G,'💳','Shopaholic','Spend 10,000 Swag Tokens in the shop','spent',10000],
 ['bu1','Collector',B,'🎁','First Purchase','Buy something in the shop','bought',1],
 ['bu5','Collector',S,'🧢','Collector','Buy 5 things in the shop','bought',5],
 ['bu15','Collector',G,'👗','Fashionista','Buy 15 things in the shop','bought',15],
 ['oc3','Collector',B,'🙋','New Friend','Own 3 characters','ownedChars',3],
 ['oc5','Collector',S,'🧑‍🤝‍🧑','Squad Builder','Own 5 characters','ownedChars',5],
 ['oc7','Collector',G,'🦸','Full Roster','Own every character','ownedChars',NCH],
 ['oe1','Collector',B,'🎶','Express Yourself','Own an emote','ownedEmotes',1],
 ['oe5','Collector',S,'🪩','Dance Crew','Own 5 emotes','ownedEmotes',5],
 ['bp5','Collector',B,'🎫','Pass Starter','Reach Battle Pass level 5','bpLevel',5],
 ['bp10','Collector',S,'🎟️','Halfway There','Reach Battle Pass level 10','bpLevel',10],
 ['bp20','Collector',G,'🌈','Maxed Out','Reach the last Battle Pass level','bpLevel',20],
 ['q1','Collector',B,'📜','Quest Giver','Complete a quest','quests',1],
 ['q10','Collector',S,'📋','Errand Runner','Complete 10 quests','quests',10],
 ['q50','Collector',G,'🗒️','Quest Master','Complete 50 quests','quests',50],
 // ---------------------------------------------------------------- Social
 ['acc','Social',B,'☁️','Cloud Saver','Log in to an account','account',1],
 ['bak','Social',B,'💾','Backup Plan','Download a save file','exported',1],
 ['prf','Social',B,'🪪','Make It Yours','Write a description on your profile','profileSet',1],
 ['fr1','Social',B,'🤝','Friend Request Accepted','Have a friend on your friends list','friends',1],
 ['fr5','Social',S,'🌐','Popular','Have 5 friends','friends',5],
 ['fr10','Social',G,'📣','Social Butterfly','Have 10 friends','friends',10],
 ['oh','Social',B,'📡','Host with the Most','Host an online lobby','onlineHost',1],
 ['oj','Social',B,'🚪','Squad Up','Join someone else\'s lobby','onlineJoin',1],
 ['om1','Social',B,'🌍','Going Online','Finish an online match','onlineMatches',1],
 ['om10','Social',S,'🛰️','Netplayer','Finish 10 online matches','onlineMatches',10],
 ['d3','Social',B,'📅','Regular Customer','Play on 3 different days','daysPlayed',3],
 ['d7','Social',S,'🗓️','Habit','Play on 7 different days','daysPlayed',7],
 ['d30','Social',G,'🎂','Part of the Furniture','Play on 30 different days','daysPlayed',30],
 // ---------------------------------------------------------------- Fun (a few are secret)
 ['em1','Fun',B,'💃','Show Off','Use an emote in a match','emotes',1],
 ['em25','Fun',S,'🕺','Dance Machine','Use emotes 25 times','emotes',25],
 ['em5t','Fun',G,'🎬','Choreographer','Use 5 different emotes','emoteTypes',5],
 ['edab','Fun',B,'🙇','Dab on \'Em','Do the Dab','em_dab',1],
 ['eflo','Fun',B,'🪢','Floss Boss','Do the Floss','em_floss',1],
 ['ebart','Fun',B,'🛹','Eat My Shorts','Do the Bart emote','em_bart',1],
 ['ebest','Fun',B,'📺','Best Weapon','Do the Best Weapon emote','em_bestweapon',1],
 ['los10','Fun',B,'🍀','Better Luck Next Time','Lose 10 matches','losses',10],
 ['spd','Fun',B,'🏃','Speed Run','Get eliminated in the first 30 seconds of a match','earlyExit',1,1],
 ['dfa','Fun',B,'🪨','Gravity Wins','Get eliminated by fall damage','dFall',1,1],
 ['dst','Fun',B,'🌩️','Stormed Out','Get eliminated by the storm','dStorm',1,1],
 ['dcr','Fun',B,'🚧','Wrong Place, Wrong Time','Get run over by a car','dCar',1,1],
 ['dkb','Fun',B,'🧨','Kaboom!','Get eliminated by an exploding car','dBoom',1,1],
 ['dli','Fun',S,'🌩️','Shocking!','Get struck down by lightning','dLightning',1,1],
 ['dme','Fun',S,'☄️','Armageddon','Get eliminated by a meteor','dMeteor',1,1],
 ['dco','Fun',B,'🏚️','Structural Failure','Get eliminated by a collapsing building','dCollapse',1,1],
 ['inf','Fun',B,'🦠','Patient Zero','Get infected in an Outbreak match','infected',1,1],
 ['nit','Fun',B,'🦉','Night Owl','Finish a match between midnight and 5 am','nightOwl',1,1],
 ['ear','Fun',B,'🐦','Early Bird','Finish a match between 5 and 7 am','earlyBird',1,1],
 ['wkd','Fun',B,'🛋️','Weekend Warrior','Play 5 matches on weekends','weekendMatches',5],
 ['crd','Fun',B,'📖','Read the Credits','Open the credits page','credits',1,1]
];
export const ACH=LIST.map(a=>({id:a[0],cat:a[1],tier:a[2],icon:a[3],name:a[4],desc:a[5],key:a[6],n:a[7],hid:!!a[8]}));
const BY=Object.fromEntries(ACH.map(a=>[a.id,a]));
const SETS=['gmP','gmW','szW','chP','chW','days','emo','tabs'];
const SET_KEY={gmPlayed:'gmP',gmWon:'gmW',sizesWon:'szW',charsPlayed:'chP',charsWon:'chW',daysPlayed:'days',emoteTypes:'emo',tabsVisited:'tabs'};
const TABS=['shop','title','pass','online','locker','history','quests','updates','account','settings','achievements','credits'];
const dayNum=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5)};
const fmt=n=>Math.floor(n).toLocaleString('en-US');
const fmtVal=(a,v)=>{v=Math.min(v,a.n);if(a.key==='dist'||a.key==='carDist')return (v/1000).toFixed(1)+' / '+(a.n/1000)+' km';if(a.key==='secs'||a.key==='maxSecs')return Math.floor(v/60)+' / '+Math.floor(a.n/60)+' min';if(/Secs$/.test(a.key))return Math.floor(v)+' / '+a.n+' s';return fmt(v)+' / '+fmt(a.n)};

export const achMethods={
 // make sure profile.ach exists; the first time, credit what the match history already proves (silently, so you are not buried in popups)
 achNorm(){
  const P=this.profile;let A=P.ach;if(!A||typeof A!=='object')A=P.ach={};
  A.u=A.u&&typeof A.u==='object'?A.u:{};A.c=A.c&&typeof A.c==='object'?A.c:{};A.s=A.s&&typeof A.s==='object'?A.s:{};
  for(const k of SETS)if(!Array.isArray(A.s[k]))A.s[k]=[];
  if(!A.seeded){A.seeded=1;const c=A.c,H=P.history||[];
   for(const m of H){c.matches=(c.matches||0)+1;if(m.won)c.wins=(c.wins||0)+1;if(m.won||(m.place>0&&m.place<=10))c.top10=(c.top10||0)+1;c.kills=(c.kills||0)+(m.kills||0);c.dmg=(c.dmg||0)+(m.dmg||0);c.secs=(c.secs||0)+(m.secs||0);
    if(!m.won)c.losses=(c.losses||0)+1;c.maxKills=Math.max(c.maxKills||0,m.kills||0);c.maxDmg=Math.max(c.maxDmg||0,m.dmg||0);c.maxSecs=Math.max(c.maxSecs||0,m.secs||0);
    const g=m.gm||'br',z=m.mode||'solo';c['plays_'+g]=(c['plays_'+g]||0)+1;this.achSetAdd('gmP',g);this.achSetAdd('chP',m.char);
    if(m.won){c['wins_'+g]=(c['wins_'+g]||0)+1;c['wins_'+z]=(c['wins_'+z]||0)+1;this.achSetAdd('gmW',g);this.achSetAdd('szW',z);this.achSetAdd('chW',m.char)}}
   c.tokensEarned=Math.max(c.tokensEarned||0,P.tokens||0);
   this.achCheck(true)}
 },
 achSetAdd(set,v){const a=this.profile.ach.s[set];if(v&&!a.includes(v)){a.push(v);if(a.length>400)a.shift()}},
 achVal(key){
  const P=this.profile,A=P.ach,c=A.c;
  if(SET_KEY[key])return A.s[SET_KEY[key]].length;
  if(key==='ownedChars')return (P.ownedChars||[]).length;if(key==='ownedEmotes')return (P.ownedEmotes||[]).length;
  if(key==='bpLevel')return P.bp?levelOf(P.bp.xp).lvl:0;
  if(key==='maxTokens'){c.maxTokens=Math.max(c.maxTokens||0,P.tokens||0);return c.maxTokens}
  return c[key]||0},
 achAdd(key,n=1){if(!this.profile||!this.profile.ach)return;if(key!=='quests')this.questLive(key,n);const c=this.profile.ach.c;c[key]=(c[key]||0)+n;this.achSoon()},
 achMax(key,v){if(!this.profile||!this.profile.ach)return;const c=this.profile.ach.c;if(v>(c[key]||0)){c[key]=v;this.achSoon()}},
 achSet(key,v){if(!this.profile||!this.profile.ach)return;this.profile.ach.c[key]=v;this.achSoon()},
 achSpend(price){this.achAdd('spent',price);this.achAdd('bought',1)},
 achSoon(){if(this._achQ)return;this._achQ=setTimeout(()=>{this._achQ=0;this.achCheck()},0)},
 // unlock everything that has been reached
 achCheck(silent){
  if(!this.profile||!this.profile.ach)return;const A=this.profile.ach;let n=0;
  for(const a of ACH){if(A.u[a.id])continue;if(this.achVal(a.key)>=a.n){A.u[a.id]=Date.now();n++;if(!silent)this.achQueue(a)}}
  if(n&&!silent){this.saveProfile();if(this.screen==='achievements')this.renderAch()}},
 // ---------------------------------------------------------------- popup
 achQueue(a){this._achPop=this._achPop||[];this._achPop.push(a);if(!this._achBusy)this.achNext()},
 achNext(){
  if((this._achPop||[]).length&&this.game&&this.game.filming){this._achBusy=true;setTimeout(()=>this.achNext(),400);return}   // not in the middle of a scene
  const a=(this._achPop||[]).shift();if(!a){this._achBusy=false;return}
  this._achBusy=true;const t=TIER[a.tier];
  let box=$('achPop');if(!box){box=document.createElement('div');box.id='achPop';document.body.appendChild(box)}
  const el=document.createElement('div');el.className='ach-pop '+a.tier;el.style.setProperty('--tc',t.c);
  el.innerHTML='<div class="ap-ico"></div><div class="ap-txt"><small>Achievement unlocked · '+t.l+' · +'+t.p+'</small><b></b><span></span></div>';
  el.querySelector('.ap-ico').textContent=a.icon;el.querySelector('b').textContent=a.name;el.querySelector('span').textContent=a.desc;
  box.appendChild(el);try{this.sfx('quest')}catch(e){}
  const fast=(this._achPop||[]).length>2;setTimeout(()=>el.classList.add('out'),fast?1900:4300);setTimeout(()=>{el.remove();this.achNext()},fast?2300:4800)},   // a pile of unlocks goes by faster
 // ---------------------------------------------------------------- feeds
 // every game event (all clients see kills, emotes, chests ...). Only things the local player did or suffered count.
 achEv(ev,g){
  const me=g.myId;if(me===undefined||me===null)return;
  switch(ev.k){
   case'kill':{
    if(ev.by===me&&ev.v!==me){
     this.achAdd('kills');g.achK=(g.achK||0)+1;this.achMax('maxKills',g.achK);if(ev.h)this.achAdd('heads');
     const bc=g.me&&g.me.car>=0&&g.cars&&g.cars.get(g.me.car);if(bc&&bc.spec.boat)this.achAdd('boatKills');
     if(ev.w>=0){const d=WEAPONS[Math.floor(ev.w/10)]||{};
      if(d.melee)this.achAdd('meleeKills');if(d.n==='Pickaxe')this.achAdd('pickKills');if(d.n==='Frying Pan')this.achAdd('panKills');if(d.n==='Fish Slapper')this.achAdd('fishKills');
      if(d.t==='sn')this.achAdd('sniperKills');if(d.t==='sg')this.achAdd('shotgunKills');if(d.t==='ex')this.achAdd('boomKills');if(d.t==='fun')this.achAdd('funKills');if(d.dyn)this.achAdd('dynKills')}
     else if(ev.w===-20||ev.w===-21||ev.w===-22)this.achAdd('roadKills');
     else this.achAdd('abilityKills')}
    if(ev.v===me){const w=ev.w,cause=w===-27?'dFall':w===-9?'dStorm':(w===-20||w===-21)?'dCar':w===-22?'dBoom':w===-23?'dLightning':w===-24?'dMeteor':w===-25?'dCollapse':'';if(cause)this.achAdd(cause)}
    break}
   case'hit':if(ev.by===me&&ev.t!==me){this.questLive('dmgLive',ev.d||0);this.questLive('hitsLive');if(ev.h)this.questLive('headHits');const d=ev.w>=0&&WEAPONS[Math.floor(ev.w/10)];if(d&&d.melee)this.questLive('meleeHits')}break;
   case'emo':if(ev.i===me&&ev.on&&ev.id){if(g.list.some(o=>o.alive&&o!==g.me&&!g.isAlly(o,g.me)&&!o.drop&&o.pos.distanceToSquared(g.me.pos)<400))this.questLive('emoNear');this.achAdd('emotes');this.achAdd('em_'+ev.id);this.achSetAdd('emo',String(ev.id))}break;
   case'cho':if(ev.by===me){if(ev.ab){this.questLive('ammoBoxes');break}this.achAdd('chests');if(ev.sp)this.achAdd('supplies');if(ev.imp)this.achAdd('impChests');if(ev.pod)this.achAdd('pods')}break;
   case'ntf':if(ev.kb===me)this.achAdd('knocks');if(ev.rv===me)this.achAdd('revives');if(ev.rvd===me)this.achAdd('revived');break;
   case'krwin':this.achAdd('kraken');if(ev.top)this.achAdd('krakenTop');break;
   case'inf':if(ev.i===me&&ev.n>0&&!g.achInf){g.achInf=1;this.achAdd('infected')}break;
  }
 },
 // once per frame while playing: distance, cars, gliding, weather, supernovae, rift shifts
 achTick(g,dt){
  this.questTick(g,dt);const me=g.me;if(!me||!me.alive||!this.profile||!this.profile.ach)return;const c=this.profile.ach.c;
  const p=me.pos,L=g.achLast;g.achLast={x:p.x,z:p.z};
  if(L&&!me.drop){const d=Math.hypot(p.x-L.x,p.z-L.z);if(d<30){c.dist=(c.dist||0)+d;if(me.car>=0)c.carDist=(c.carDist||0)+d}}
  const inCar=me.car>=0;if(inCar&&!g.achCar)this.achAdd('carsEntered');g.achCar=inCar;
  const gl=me.drop==='glide';if(gl){c.glideSecs=(c.glideSecs||0)+dt;if(!g.achGl)this.achAdd('glides')}g.achGl=gl;
  const wx=g.weather;if(me.drop===null||me.drop===undefined){const k=wx==='storm'?'stormSecs':wx==='rain'?'sandSecs':wx==='fog'?'fogSecs':wx==='hurricane'?'hurrSecs':'';if(k)c[k]=(c[k]||0)+dt}
  if(g.cosmic&&g.cosmic.nova&&g.cosmic.nova.on)c.novaSecs=(c.novaSecs||0)+dt;
  const rw=g.riftWarned|0;if(rw>(g.achRift|0)){this.achAdd('riftShifts',rw-(g.achRift|0));g.achRift=rw}
  g.achT=(g.achT||0)+dt;if(g.achT>=1){g.achT=0;this.achCheck()}
 },
 // a finished match (called with the same data as recordMatch)
 achMatchEnd(g,m){
  const P=this.profile;if(!P||!P.ach)return;const A=P.ach,c=A.c,me=g.me;
  this.achAdd('matches');const gm=m.gm||'br',sz=m.mode||'solo';
  this.achAdd('plays_'+gm);this.achSetAdd('gmP',gm);this.achSetAdd('chP',m.char);
  this.achAdd('secs',m.secs||0);this.achAdd('dmg',m.dmg||0);this.achMax('maxDmg',m.dmg||0);this.achMax('maxSecs',m.secs||0);
  if(m.won||(m.place>0&&m.place<=10))this.achAdd('top10');
  if(m.won){this.achAdd('wins');this.achAdd('wins_'+gm);this.achAdd('wins_'+sz);this.achSetAdd('gmW',gm);this.achSetAdd('szW',sz);this.achSetAdd('chW',m.char);
   c.streak=(c.streak||0)+1;this.achMax('bestStreak',c.streak);
   if(!m.kills)this.achAdd('pacifist');if(m.kills>=10)this.achAdd('rampageWin');if(me&&me.hp>0&&me.hp<=10)this.achAdd('lowHpWin')}
  else{this.achAdd('losses');c.streak=0;if((m.secs||0)<=30)this.achAdd('earlyExit')}
  const online=!!(this.net&&this.net.peer);
  if(online){this.achAdd('onlineMatches');if(m.won&&g.list&&g.list.filter(e=>e.team===me.team&&(e.local||e.peer!==undefined)).length>1)this.achAdd('partyWins')}
  const now=new Date(),hr=now.getHours(),dow=now.getDay();
  if(hr<5)this.achAdd('nightOwl');else if(hr>=5&&hr<7)this.achAdd('earlyBird');if(dow===0||dow===6)this.achAdd('weekendMatches');
  this.achSetAdd('days',dayNum());
  this.achCheck();this.saveProfile()},
 achGo(name){if(!this.profile||!this.profile.ach)return;if(TABS.includes(name))this.achSetAdd('tabs',name);if(name==='credits')this.achSet('credits',1);this.achSoon()},
 // ---------------------------------------------------------------- screen
 enter_achievements(){this.achTab=this.achTab||'All';this.achShow=this.achShow||'all';this.renderAch()},
 renderAch(){
  const root=$('achievements');if(!root||!this.profile.ach)return;const A=this.profile.ach;this.achVal('maxTokens');
  const tab=this.achTab||'All',show=this.achShow||'all';
  const done=ACH.filter(a=>A.u[a.id]),pts=done.reduce((s,a)=>s+TIER[a.tier].p,0),total=ACH.reduce((s,a)=>s+TIER[a.tier].p,0);
  const list=ACH.filter(a=>(tab==='All'||a.cat===tab)&&(show==='all'||(show==='done')===!!A.u[a.id]));
  const chip=(k,l,cur,attr)=>`<button class="ach-chip${cur===k?' on':''}" data-${attr}="${k}">${l}</button>`;
  const mk=a=>{const u=A.u[a.id],v=this.achVal(a.key),pc=u?100:Math.min(100,Math.round(100*v/a.n)),t=TIER[a.tier],secret=a.hid&&!u;
   return`<div class="ach-card ${a.tier}${u?' done':''}" style="--tc:${t.c}"><div class="ac-ico">${secret?'❓':a.icon}</div><div class="ac-body"><div class="ac-top"><b>${secret?'Secret achievement':a.name}</b><span class="ac-tier">${t.l} · ${t.p}</span></div><div class="ac-desc">${secret?'Keep playing and you might stumble on this one.':a.desc}</div>`+
    (u?`<div class="ac-when">Unlocked ${new Date(u).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'})}</div>`:secret?'':`<div class="ac-bar"><i style="width:${pc}%"></i></div><div class="ac-prog">${fmtVal(a,v)}</div>`)+`</div></div>`};
  const cards=list.map(mk).join('');
  // the three locked ones you are closest to, and how many of each medal you have
  const near=ACH.filter(a=>!A.u[a.id]&&!a.hid).map(a=>[a,Math.min(1,this.achVal(a.key)/a.n)]).filter(q=>q[1]>0&&q[1]<1).sort((p,q)=>q[1]-p[1]).slice(0,3).map(q=>q[0]);
  const medals=Object.entries(TIER).map(([k,t])=>{const of=ACH.filter(a=>a.tier===k);return`<div class="mdl" style="--tc:${t.c}"><i></i><b>${of.filter(a=>A.u[a.id]).length}</b><span>/ ${of.length} ${t.l}</span></div>`}).join('');
  root.innerHTML=`<div class="pg"><div class="pg-head"><h2>Achievements</h2></div>
   <div class="ach-top"><div class="ach-ring" style="--p:${100*done.length/ACH.length}"><div><b>${done.length}</b><span>of ${ACH.length}</span></div></div><div class="ach-tx"><b>${pts}</b><span>achievement score · ${total} possible</span><div class="mdls">${medals}</div></div></div>
   ${near.length?`<h3 class="sec">Almost there</h3><div class="ach-grid near">${near.map(mk).join('')}</div>`:''}
   <div class="ach-chips">${['All',...CATS].map(k=>chip(k,k,tab,'cat')).join('')}</div>
   <div class="ach-chips sm">${chip('all','Everything',show,'show')}${chip('done','Unlocked',show,'show')}${chip('todo','Locked',show,'show')}</div>
   <div class="ach-grid">${cards||'<p class="hist-empty">Nothing here yet.</p>'}</div></div>`;
  root.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{this.sfx('click');this.achTab=b.dataset.cat;this.renderAch()});
  root.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>{this.sfx('click');this.achShow=b.dataset.show;this.renderAch()});
 }
};
