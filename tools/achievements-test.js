// Achievements UI: unlock popup + the Achievements screen. Needs a DEV build served on :8788 (node server/server.mjs with STATIC_DIR=dist).
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl']});
 const errs=[];const p=await b.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{if(!localStorage.getItem('brg_platform')){localStorage.setItem('brg_platform','pc');localStorage.setItem('brg_profile',JSON.stringify({s2seen:99}));localStorage.setItem('brg_settings',JSON.stringify({quality:'Low',gfxV:73}))}}catch(e){}});
 await p.goto('http://localhost:8788/index.html');await p.waitForTimeout(2500);
 await p.evaluate(()=>{app.go('achievements')});await p.waitForTimeout(800);
 await p.evaluate(()=>{app.achAdd('tokensEarned',10000);app.achAdd('kills',1)});await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>({pop:[...document.querySelectorAll('.ach-pop b')].map(e=>e.textContent),unlocked:Object.keys(app.profile.ach.u).length,cards:document.querySelectorAll('.ach-card').length,persisted:JSON.parse(localStorage.getItem('brg_profile')).ach.c.tokensEarned}));
 console.log(JSON.stringify(r));
 const hide=()=>p.evaluate(()=>{document.querySelectorAll('canvas').forEach(c=>c.style.display='none');document.body.style.background='#0b1030'});
 await hide();await p.screenshot({path:'/tmp/ach-popup.png',timeout:90000});
 await p.evaluate(()=>{app.achTab='Collector';app.renderAch()});await p.waitForTimeout(400);
 await p.waitForTimeout(4500);await p.screenshot({path:'/tmp/ach-screen.png',timeout:90000});
 console.log(JSON.stringify({errs:errs.slice(0,3)}));await b.close()})();
