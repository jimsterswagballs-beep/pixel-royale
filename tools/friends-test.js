// Two "computers": A and B register, become friends, see presence, send a party invite, view a profile card. Needs the account server on :8788 + a DEV build.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl']});
const errs=[];const mk=async n=>{const c=await b.newContext({viewport:{width:1000,height:700}});const p=await c.newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));
 await p.addInitScript(()=>{try{if(!localStorage.getItem('brg_platform')){localStorage.setItem('brg_platform','pc');localStorage.setItem('brg_profile',JSON.stringify({s2seen:99}));localStorage.setItem('brg_settings',JSON.stringify({quality:'Low',gfxV:73}))}}catch(e){}});
 await p.goto('http://localhost:8788/index.html');await p.waitForTimeout(2500);return p};
const reg=async(p,u)=>{await p.evaluate(()=>app.go('account'));await p.waitForTimeout(400);await p.evaluate(()=>{app.profTab='account';app.profPaint()});await p.waitForTimeout(300);await p.fill('#acU',u);await p.fill('#acP','secret123');await p.click('#acReg');await p.waitForTimeout(4000)};
const A=await mk('A'),B=await mk('B');
await reg(A,'alice'+Date.now()%1e5);await reg(B,'bobby'+Date.now()%1e5);
const an=await A.evaluate(()=>app.acct.user),bn=await B.evaluate(()=>app.acct.user);
await A.evaluate(()=>{app.profile.desc='Hello from Alice';app.profile.name='Alice';app.saveProfile()});await A.waitForTimeout(6000);
await A.evaluate(()=>{app.profTab='friends';app.profPaint()});await A.waitForTimeout(500);
await A.fill('#frAdd',bn);await A.click('text=Send request');await A.waitForTimeout(2500);
const msg=await A.evaluate(()=>document.querySelector('.pf-msg').textContent);
await B.evaluate(()=>{app.friendsPoll()});await B.waitForTimeout(3000);
const inc=await B.evaluate(()=>app.fr.incoming.map(x=>x.user));
await B.evaluate(a=>app.frRespond(a,true),an);await B.waitForTimeout(2500);
await A.evaluate(()=>app.friendsPoll());await B.evaluate(()=>app.presenceSend());await A.waitForTimeout(2500);
const fr=await A.evaluate(()=>app.fr.friends.map(f=>[f.user,f.online,f.status,f.card&&f.card.name]));
// A hosts a lobby room (fake code) and invites B
await A.evaluate(bn=>{app.lobbyActive=true;app.lobby={host:true,code:'ABCDE',players:[]};return app.acctApi('POST','/api/invite',{user:bn,room:'ABCDE'})},bn);
await B.evaluate(()=>app.friendsPoll());await B.waitForTimeout(2500);
const dlg=await B.evaluate(()=>document.body.innerText.includes('invited you to their party'));
await B.screenshot({path:'inv.png'});
await B.evaluate(a=>app.viewProfile(a),an);await B.waitForTimeout(1500);const vp=await B.evaluate(()=>document.body.innerText.includes('Hello from Alice'));
await B.screenshot({path:'vp.png'});
await A.evaluate(()=>{app.screen!=='account'&&app.go('account');app.profTab='friends';app.profPaint()});await A.waitForTimeout(600);await A.screenshot({path:'prof.png'});
// a stranger cannot invite a non-friend
const bad=await A.evaluate(async()=>{try{await app.acctApi('POST','/api/invite',{user:'nobody123',room:'ABCDE'});return 'allowed'}catch(e){return e.message}});
console.log(JSON.stringify({msg,inc,fr,dlg,vp,bad,errs:errs.slice(0,4)}));await b.close()})();
