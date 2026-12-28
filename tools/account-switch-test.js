// v84 account flows in a browser. Needs: node server on :8788 (STATIC_DIR=dist) and a plain static server on :8802 (python3 -m http.server, POST -> 501/405).
const {chromium}=require('playwright');
const SITE=process.argv[2]||'http://localhost:8802/index.html';
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl']});
 const ctx=await b.newContext({viewport:{width:900,height:600}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));if(process.env.TRACE)p.on('response',async r=>{if(/\/api\//.test(r.url())){const q=r.request();let b='';try{const j=JSON.parse(q.postData()||'{}');b=q.method()==='PUT'&&/save/.test(q.url())?' force='+j.force+' baseTs='+j.baseTs+' tokens='+(j.data&&j.data.profile&&j.data.profile.tokens)+' name='+(j.data&&j.data.profile&&j.data.profile.name):''}catch(e){}if(q.method()==='GET'&&/save/.test(q.url())){try{b=(await r.text()).slice(0,90)}catch(e){}}console.log(q.method(),q.url().replace(/.*8788/,''),r.status(),b)}});
 await ctx.addInitScript(()=>{try{if(!localStorage.getItem('brg_platform')){localStorage.setItem('brg_platform','pc');localStorage.setItem('brg_profile',JSON.stringify({s2seen:99,tokens:500}));localStorage.setItem('brg_settings',JSON.stringify({quality:'Low',gfxV:73}))}}catch(e){}});
 const load=async()=>{await p.goto(SITE);await p.waitForFunction(()=>window.app&&window.app.profile,null,{timeout:90000});await p.waitForTimeout(1500)};
 const ready=()=>p.waitForFunction(()=>window.app&&window.app.profile&&window.app.acct,null,{timeout:90000});
 const auth=async(mode,u,pw)=>{await ready();await p.evaluate(()=>{app.go('account');app.profTab='account';app.profPaint()});await p.waitForTimeout(1500);
  try{await p.waitForSelector('#acU',{timeout:8000})}catch(e){console.log('NO FORM',u,JSON.stringify(await p.evaluate(()=>({acct:{...app.acct,token:(app.acct.token||'').slice(0,8)},modal:[...document.querySelectorAll('body > div')].map(d=>d.innerText.slice(0,160)).filter(t=>/save|log/i.test(t))}))));process.exit(1)}
  await p.fill('#acU',u);await p.fill('#acP',pw);await p.click(mode==='reg'?'#acReg':'#acLog');await p.waitForTimeout(3500);await ready();
  return p.evaluate(()=>({msg:(document.getElementById('acMsg')||{}).textContent||'',token:(app.acct.token||'').slice(0,6),user:app.acct.user,owner:app.acct.owner}))};
 const st=async()=>{await ready();return p.evaluate(()=>({tokens:app.profile.tokens,name:app.profile.name,user:app.acct.user,tok:(app.acct.token||'').slice(0,6)}))};
 const out={};
 await load();
 out.status=await p.evaluate(async()=>{await app.acctProbe();return{online:app.acctOnline,srv:app.acctServer()}});
 out.regAlice=await auth('reg','alice','secret1');await p.waitForTimeout(1500);
 await p.evaluate(()=>{app.profile.tokens=1234;app.saveProfile()});await p.waitForTimeout(500);
 await p.evaluate(()=>app.acctPush());await p.waitForTimeout(500);
 out.dupAlice=await (async()=>{await ready();await p.evaluate(()=>app.acctLogout());await p.waitForTimeout(800);return auth('reg','alice','secret1')})();
 out.wrongPw=await auth('login','alice','nope123');
 out.regBob=await auth('reg','bob','secret2');await load();       // switching: bob must start fresh, not inherit alice's tokens
 out.afterBob=await st();
 await p.evaluate(()=>{app.profile.tokens=77;app.saveProfile();return app.acctPush()});await p.waitForTimeout(800);
 await ready();await p.evaluate(()=>app.acctLogout());await p.waitForTimeout(800);
 out.loginAlice=await auth('login','alice','secret1');await load();
 out.afterAlice=await st();
 console.log(JSON.stringify({...out,errs:errs.slice(0,3)},null,0));await b.close()})();
