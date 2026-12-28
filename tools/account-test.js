// Two separate browser contexts = two computers. Needs the account server on :8788 serving a DEV build.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl']});
 const errs=[];const mk=async()=>{const c=await b.newContext({viewport:{width:1000,height:600}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,160))});
  await p.addInitScript(()=>{try{if(!localStorage.getItem('brg_platform')){localStorage.setItem('brg_platform','pc');localStorage.setItem('brg_profile',JSON.stringify({s2seen:99}));localStorage.setItem('brg_settings',JSON.stringify({quality:'Low',gfxV:73}))}}catch(e){}});
  await p.goto('http://localhost:8788/index.html');await p.waitForTimeout(2500);return p};
 const A=await mk();
 await A.evaluate(()=>{app.go('account')});await A.waitForTimeout(400);
 await A.fill('#acU','tester1');await A.fill('#acP','secret123');await A.click('#acReg');await A.waitForTimeout(1500);
 const r1=await A.evaluate(()=>({user:app.acct.user,tok:!!app.acct.token,base:app.acct.baseTs}));
 await A.evaluate(()=>{app.profile.tokens=777;app.profile.ownedChars.push('jameson');app.saveProfile()});await A.waitForTimeout(5500);
 const r2=await A.evaluate(()=>({dirty:app.acct.dirty,base:app.acct.baseTs,err:app.acct.err}));
 const B=await mk();                                            // second computer, fresh
 await B.evaluate(()=>{app.go('account')});await B.waitForTimeout(400);
 await B.fill('#acU','tester1');await B.fill('#acP','secret123');await B.click('#acLog');
 // fresh computer has default progress, no baseTs -> conflict dialog expected
 await B.waitForTimeout(1500);const dlg=await B.evaluate(()=>document.body.innerText.includes('Two different saves'));
 await B.screenshot({path:'acct-conflict.png'});
 await B.click('text=Use the cloud save');await B.waitForTimeout(3500);
 const r3=await B.evaluate(()=>({tokens:app.profile.tokens,jam:app.profile.ownedChars.includes('jameson'),user:app.acct.user}));
 // wrong password
 const C=await mk();await C.evaluate(()=>{app.go('account')});await C.waitForTimeout(300);await C.fill('#acU','tester1');await C.fill('#acP','nope');await C.click('#acLog');await C.waitForTimeout(800);
 const bad=await C.evaluate(()=>document.getElementById('acMsg').textContent);
 // export/import round trip
 const code=await B.evaluate(()=>btoa(unescape(encodeURIComponent(JSON.stringify(app.acctBundle())))));
 await C.evaluate(c=>{app.acctImportText(c)},code);await C.waitForTimeout(500);await C.click('text=Load it');await C.waitForTimeout(3000);
 const r4=await C.evaluate(()=>app.profile.tokens);
 await A.screenshot({path:'acct-screen.png'});
 console.log(JSON.stringify({r1,r2,dlg,r3,bad,importedTokens:r4,errs:errs.slice(0,5)}));
 await b.close()})();
