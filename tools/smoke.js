// Smoke test: for every character start an offline match, fire each ability, run the sim, report errors.
// usage: PR_DEV=1 PR_NOMIN=1 node build.mjs && (cd dist && python3 -m http.server 8123 &) && NODE_PATH=$(npm root -g) node tools/smoke.js
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl']});
 let bad=0;
 const ids=['coolguy15','zach','chillguy','jay','doran','cal','jameson'];
 for(const id of ids){
  const p=await b.newPage({viewport:{width:800,height:450}});const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,200))});
  await p.addInitScript(()=>{try{localStorage.setItem('brg_settings',JSON.stringify({quality:'Low',gfxV:73}));localStorage.setItem('brg_platform','pc');localStorage.setItem('brg_profile',JSON.stringify({s2seen:99,gm:'melee'}))}catch(e){}});
  await p.goto('http://localhost:8123/index.html');await p.waitForTimeout(2000);
  await p.evaluate(c=>{app.profile.char=c;app.startOffline()},id);await p.waitForTimeout(2500);
  const r=await p.evaluate(async id=>{
   const g=app.game,me=g.me,w=ms=>new Promise(r=>setTimeout(r,ms));me.drop=null;me.pos.set(10,__W.H(10,10)+1,10);await w(500);
   const o={id,ok:me.char===id};
   const bot=g.list.find(e=>e!==me);bot.drop=null;bot.pos.set(me.pos.x+6,me.pos.y,me.pos.z);
   for(let i=0;i<3;i++){me.cd=[0,0,0];try{g.useAbility(me,i)}catch(e){o['ab'+i]=String(e)}await w(400)}
   for(let i=0;i<80;i++){g.t+=.05;try{g.updateZombies&&g.updateZombies(.05)}catch(e){o.sim=String(e);break}}
   o.hp=Math.round(me.hp);return o},id);
  const bad1=errs.length||r.ab0||r.ab1||r.ab2||r.sim||!r.ok;if(bad1)bad++;
  console.log((bad1?'FAIL ':'ok   ')+JSON.stringify(r)+(errs.length?'\n   '+errs.slice(0,3).join('\n   '):''));
  await p.close();
 }
 await b.close();process.exit(bad?1:0);
})();
