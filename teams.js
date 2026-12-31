// Team modes: who is on which team, and how empty teammate slots are filled.
// Pure data + functions (no three.js), so it can be tested on its own.
export const MODES={
  solo:{name:'Solo',size:1,sub:'1 player per team',perk:'Just you against everybody'},
  duo:{name:'Duos',size:2,sub:'2 players per team',perk:'Bond: you both heal while you stay close, and revive faster'},
  trio:{name:'Trios',size:3,sub:'3 players per team',perk:'Second Wind: a teammate goes down, the others get a shield'},
  squad:{name:'Squads',size:4,sub:'4 players per team',perk:'Roll Call: reboot vans work twice as fast'},
  six:{name:'Full crew',size:6,sub:'6 players',perk:''}};   // only in Pixel Panic
export const MODE_KEYS=['solo','duo','trio','squad'];
// game modes: Battle Royale (the normal game) or Chaos Rising (a random chaos event every 30 seconds)
export const GM={rush:{name:'Boss Rush',sub:'Eight bosses, eight arenas. Pick a character, learn the attacks, take an upgrade. One to four players',isNew:1},crew:{name:'Pixel Panic',sub:'You are one crew on a small spaceship. Grab every pixel. A new foe joins every round. Solo, duo, trio, squad or a full crew',isNew:1},br:{name:'Battle Royale',sub:'Last one standing'},chaos:{name:'Chaos Rising',sub:'Vote for what goes wrong next'},outbreak:{name:'Outbreak',sub:'Everyone who falls rises as a zombie'},rumble:{name:'Team Rumble',sub:'Two big teams. Everybody comes back. First team to the target wins'},rogue:{name:'Wild Cards',sub:'Every elimination deals you 3 upgrade cards. Keep one, stack them, build something silly',isNew:1},classes:{name:'Class Clash',sub:'Pick a class on the bus: Medic, Scout, Heavy or Supplier',isNew:1},melee:{name:'Steel Eclipse',sub:'Melee only. 150 HP. The last five fight under a galaxy'},dead:{name:'Dead Air',sub:'Horror. Pitch dark, a torch, and things that hunt everybody. Last one standing wins',isNew:1},siege:{name:'Pirate Siege',sub:'The Drowned Crew storms ashore in waves and the Leviathan comes early'}};
// what each size of crew is good for in Pixel Panic
export const CREW_KEYS=['solo','duo','trio','squad','six'],CREW_PERK={solo:'Only you. Four hearts, one life and fewer foes',duo:'You and one friend. Whoever falls is back next round',trio:'Three of you, and more pixels',squad:'Four of you, and it gets crowded',six:'Six of you. Everything at once'};
export const RUSH_PERK={solo:'Only you against each boss',duo:'Two of you. You can get each other up',trio:'Three of you, and tougher bosses',squad:'Four of you. Everything at once'};
export const GM_KEYS=['br','rush','crew','dead','rogue','rumble','classes','chaos','outbreak','siege','melee'];
export const modeSize=m=>(MODES[m]||MODES.solo).size;

// humans: party members in join order (host first): {pid,name,char,cos,hostMe}
// roster: one entry per bot to add: {name,char,persona,cos}
// fill: put bots into empty teammate slots before forming bot-only teams
// Returns entities {id,name,char,cos,team,pid?,peer?,hostMe?,bot?,persona?} with ids 0..n-1.
// Each team is a group of entities that share a team number; team numbers are unique per match.
export function buildEntrants({mode,humans,roster,fill,gm}){
  if(gm==='rumble')return rumbleEntrants(humans,roster);
  // v124: Pixel Panic is one crew of one, two, three, four or six. More friends than that are always welcome, up to eight
  if(gm==='crew'||gm==='rush')return[...humans.map(h=>({name:h.name,char:h.char,cos:h.cos||{},pid:h.pid,peer:h.pid==='host'?undefined:h.pid,hostMe:!!h.hostMe,u:h.u||''})),...(fill===false?[]:roster).slice(0,Math.max(0,modeSize(mode)-humans.length)).map(b=>({name:b.name,char:b.char,cos:b.cos||{},bot:true,persona:b.persona}))].map((o,id)=>Object.assign({id,team:0},o));
  const size=modeSize(mode);
  const bots=roster.slice();
  const teams=[];
  // 1. humans: solo gives each human a team of their own, team modes group the party in order
  for(let i=0;i<humans.length;i+=size)teams.push(humans.slice(i,i+size).map(h=>({kind:'h',h})));
  // 2. optionally pad partly filled human teams with bots
  if(fill&&size>1)for(const t of teams)while(t.length<size&&bots.length)t.push({kind:'b',b:bots.shift()});
  // 3. remaining bots form their own teams (one bot per team in solo)
  while(bots.length){const t=[];while(t.length<size&&bots.length)t.push({kind:'b',b:bots.shift()});teams.push(t)}
  // 4. flatten into entities
  const ents=[];
  teams.forEach((members,team)=>{
    for(const m of members){
      const id=ents.length;
      if(m.kind==='h'){const h=m.h;ents.push({id,name:h.name,char:h.char,cos:h.cos||{},team,pid:h.pid,peer:h.pid==='host'?undefined:h.pid,hostMe:!!h.hostMe,u:h.u||''})}
      else{const b=m.b;ents.push({id,name:b.name,char:b.char,cos:b.cos||{},team,bot:true,persona:b.persona})}
    }
  });
  return ents;
}

// Team Rumble: the party stays together on one side, and bots make the two sides equal
function rumbleEntrants(humans,roster){
  const n=humans.length+roster.length,half=Math.ceil(n/2),ents=[],side=[0,0];
  const add=(o,team)=>{side[team]++;ents.push(Object.assign({id:ents.length,team},o))};
  humans.forEach((h,i)=>add({name:h.name,char:h.char,cos:h.cos||{},pid:h.pid,peer:h.pid==='host'?undefined:h.pid,hostMe:!!h.hostMe,u:h.u||''},humans.length>1&&!roster.length?i%2:0));
  for(const b of roster)add({name:b.name,char:b.char,cos:b.cos||{},bot:true,persona:b.persona},side[0]<half&&side[0]<=side[1]?0:side[1]<half?1:0);
  return ents;
}

// Summary used by the lobby: how many teams a match will have and how many are human-led.
export function teamSummary(ents){
  const teams=new Set(ents.map(e=>e.team));
  return{teams:teams.size,players:ents.length,bots:ents.filter(e=>e.bot).length};
}
