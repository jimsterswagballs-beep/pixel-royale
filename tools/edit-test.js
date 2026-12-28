const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl']});
const p=await b.newPage({viewport:{width:1000,height:700}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{if(!localStorage.getItem('brg_platform')){localStorage.setItem('brg_platform','pc');localStorage.setItem('brg_profile',JSON.stringify({s2seen:99}));localStorage.setItem('brg_settings',JSON.stringify({quality:'Low',gfxV:73}))}}catch(e){}});
await p.goto('http://localhost:8788/index.html#join=ZZZZZ');await p.waitForTimeout(3500);
const online=await p.evaluate(()=>({screen:app.screen,code:document.getElementById('onCode').value}));
await p.waitForTimeout(6000);const err=await p.evaluate(()=>document.getElementById('onErr').textContent);
await p.evaluate(()=>app.go('account'));await p.waitForTimeout(400);
await p.click('text=Edit profile');await p.waitForTimeout(300);
await p.fill('#pfName','Zed');await p.fill('#pfDesc','I like melons');
// custom picture via the real file input path
const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');x.fillStyle='#e33';x.fillRect(0,0,200,200);x.fillStyle='#fff';x.fillRect(60,60,80,80);return c.toDataURL('image/png').split(',')[1]});
require('fs').writeFileSync('/tmp/pic.png',Buffer.from(png,'base64'));
await p.setInputFiles('input[type=file]','/tmp/pic.png');await p.waitForTimeout(800);
await p.click('.pf-bar .btn:not(.sec)');await p.waitForTimeout(500);
const r=await p.evaluate(()=>({name:app.profile.name,desc:app.profile.desc,av:app.profile.avatar.k,len:app.profile.avatar.v.length,card:JSON.stringify(app.profCard()).length}));
await p.screenshot({path:'edit.png'});
console.log(JSON.stringify({online,err,r,errs}));await b.close()})();
