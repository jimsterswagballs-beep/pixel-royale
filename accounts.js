import {gunMethods} from './gunapi.js';   // only for accounts made in v91 / v92
import {dropSeal} from './anticheat.js';
import {fireMethods} from './fbapi.js';
// v78: accounts + cloud save + save transfer. Talks to server/server.mjs (see server/README.md).
// Synced: the player's profile (tokens, owned characters / skins / emotes, stats, name ...). Graphics settings and key bindings stay per computer.
// Works without any server too: export / import a save file, or copy / paste a save code.
const $=id=>document.getElementById(id);
const h=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild};
const KEY='brg_account';

const loadAcct=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return{}}};
const b64=s=>btoa(unescape(encodeURIComponent(s))),unb64=s=>decodeURIComponent(escape(atob(s)));
const summary=p=>{if(!p)return'nothing';let n=0;for(const[k,v]of Object.entries(p))if(Array.isArray(v)&&/^owned|skin|trail|emote|unlock/i.test(k))n+=v.length;return '&#9670; '+(p.tokens||0)+' tokens · '+n+' unlocked items'+(p.name?' · '+String(p.name).replace(/[<>&"]/g,''):'')};

export const accountMethods={
 ...gunMethods,...fireMethods,
 acctInit(){ // called once at startup
  this.acct=loadAcct();this.acctTimer=0;
  this.cfgP=Promise.resolve();
  if(this.acct.token&&!this.acct.owner){this.acct.owner=this.acct.user;this.acctSave()}
  addEventListener('pagehide',()=>{if(this.acct.token&&this.acct.dirty&&!this.acctApplying&&!this.acctLocal()&&!this.acctGun()&&!this.acctFire())this.acctPush(false,true)});
  // leaving the tab or locking the phone: save now, while the page can still talk to the cloud
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.acctFire()&&this.acct.dirty&&!this.acctApplying)this.acctPush()});
  if(this.acct.token){this.achSet('account',1);this._pulling=true;setTimeout(()=>this.acctPull(),1500);setTimeout(()=>this.friendsStart&&this.friendsStart(),2500)}
 },
 acctSave(){try{localStorage.setItem(KEY,JSON.stringify(this.acct))}catch(e){}},
 // ---- v84: device accounts. Same four calls as the server (register, login, save, load), kept in this browser, for when there is no Pixel Royale server.
 // The password only stops someone picking your account by accident; it is not strong security (anyone with this browser can open its storage).
 devLoad(){try{return JSON.parse(localStorage.getItem('brg_devacc')||'{}')||{}}catch(e){return{}}},
 devSave(d){try{localStorage.setItem('brg_devacc',JSON.stringify(d))}catch(e){throw new Error('This browser would not save the account (storage is full or blocked).')}},
 async devHash(pass,salt){
  const s=salt+':'+pass;
  try{if(crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}}catch(e){}
  let a=0xdeadbeef,b2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b2=Math.imul(b2^c,1597334677)}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b2^(b2>>>13),3266489909);return 'x'+(a>>>0).toString(16)+(b2>>>0).toString(16)},
 async localApi(method,path,body){
  body=body||{};const d=this.devLoad();d.users=d.users||{};const route=method+' '+path.split('?')[0];
  if(route==='POST /api/register'){
   const u=String(body.user||'');if(!/^[A-Za-z0-9_-]{3,20}$/.test(u))throw new Error('Username must be 3-20 letters, numbers, _ or -.');
   if(typeof body.pass!=='string'||body.pass.length<6)throw new Error('Password must be at least 6 characters.');
   if(d.users[u.toLowerCase()])throw new Error('That username is taken on this device.');
   const salt=Math.random().toString(36).slice(2)+Date.now().toString(36);d.users[u.toLowerCase()]={name:u,salt,hash:await this.devHash(body.pass,salt),save:null};this.devSave(d);
   return{status:200,user:u,token:'local:'+u.toLowerCase()}}
  if(route==='POST /api/login'){
   const u=d.users[String(body.user||'').toLowerCase()];
   if(!u||u.hash!==await this.devHash(String(body.pass||''),u.salt))throw new Error('Wrong username or password.');
   return{status:200,user:u.name,token:'local:'+String(u.name).toLowerCase()}}
  const tok=this.acct&&this.acct.token,key=tok&&String(tok).startsWith('local:')?tok.slice(6):'',u=key&&d.users[key];
  if(!u){if(this.acct.token){this.acct.token='';this.acct.user='';this.acctSave();this.acctPaint()}throw new Error('Please log in again.')}
  if(this.p2p&&/^\/api\/(friends|invite|profile|presence)/.test(path.split('?')[0]))return this.p2p.handle(method,path,body);   // v89: friends over peer-to-peer (p2pfriends.js)
  if(route==='POST /api/logout')return{status:200,ok:1};
  if(route==='GET /api/save')return{status:200,save:u.save||null};
  if(route==='PUT /api/save'){
   if(!body.data||typeof body.data!=='object'||!body.data.profile)throw new Error('Not a Pixel Royale save.');
   if(u.save&&!body.force&&body.baseTs!==u.save.ts)return{status:409,error:'Changed on another account session.',save:u.save};
   u.save={ts:Date.now(),data:{profile:body.data.profile}};this.devSave(d);return{status:200,ts:u.save.ts}}
  if(route==='PUT /api/profile'||route==='POST /api/presence')return{status:200};
  throw new Error('Friends and invites need the online server. Your account here is saved on this device only.')},
 acctServer(){return /^https?:$/.test(location.protocol)?location.origin:''},   // v85: always the game's own address (no typed address, no server.json)
 async acctLoadConfig(){},
 acctOnlineServer(){return !!(this.acct&&this.acct.token)&&!this.acctLocal()&&!this.acctGun()},
 acctLocal(){const t=this.acct&&this.acct.token;return !!t&&String(t).startsWith('local:')},
 // is there a real Pixel Royale server at the current address? (a plain website answers 404 / 405 here, which used to show up as "Server error 405")
 async acctProbe(){
  await this.cfgP;const base=this.acctServer();if(!base)return false;
  const c=this._probe;if(c&&c.base===base&&Date.now()-c.t<(c.ok?60000:8000))return c.ok;
  let ok=false;for(let i=0;i<2&&!ok;i++){let again=false;try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),6000);const r=await fetch(base+'/api/ping',{signal:ctl.signal});clearTimeout(t);if(r.ok){const j=await r.json();ok=!!(j&&j.pixelRoyale)}}catch(e){again=true}if(!again)break}   // v87: a sleeping free host can take a few seconds to wake; one retry on a network error so a slow start no longer makes a device-only account
  this._probe={base,t:Date.now(),ok};this.acctOnline=ok;return ok},
 async acctApi(method,path,body,keepalive){
  // v84: with no server to talk to, accounts live on this device (see localApi). A logged-in online account never silently falls back.
  if(this.acctGun&&this.acctGun())return this.gunApi(method,path,body);   // v91: cloud account with no server (gunapi.js)
  if(this.acctFire()||path==='/api/register'||path==='/api/login')return this.fireApi(method,path,body);   // v93: every new login is a Firebase account (fbapi.js)
  if(this.acctLocal())return this.localApi(method,path,body);
  const base=this.acctServer();if(!base)return this.localApi(method,path,body);
  const r=await fetch(base+path,{method,keepalive:!!keepalive,headers:{'Content-Type':'application/json',...(this.acct.token?{Authorization:'Bearer '+this.acct.token}:{})},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch(e){}
  if(r.status===401&&this.acct.token&&path!=='/api/login'){this.acct.token='';this.acct.user='';this.acctSave();this.acctPaint()}
  if(r.status===404||r.status===405||r.status===501)throw new Error('That address is not running the Pixel Royale server.');
  if(!r.ok&&r.status!==409)throw new Error(j.error||('Server error '+r.status));
  return{status:r.status,...j}},
 // called by saveProfile(): remember there is something to upload, upload a few seconds after the last change
 acctTouch(){const a=this.acct;if(!a||!a.token||this.acctApplying)return;a.dirty=true;this.acctSave();clearTimeout(this.acctTimer);this.acctTimer=setTimeout(()=>{this.acctPush();this.profPushCard&&this.profPushCard()},4000);this.acctPaint()},
 // pushes run one after another, so a second push never goes out with the first one's old version number (that used to look like a conflict with yourself)
 acctPush(force,keepalive){const run=async()=>{while(this._pulling)await new Promise(r=>setTimeout(r,150));if(!force&&this._pushedOnce&&!this.acct.dirty)return true;return this.acctPushNow(force,keepalive)};
  if(keepalive)return this.acctPushNow(force,keepalive);   // page is closing: no waiting
  return this._pushP=(this._pushP||Promise.resolve()).then(run,run)},
 async acctPushNow(force,keepalive){
  const a=this.acct;if(!a.token)return;this._pushedOnce=true;
  try{const r=await this.acctApi('PUT','/api/save',{data:{profile:this.profile},baseTs:a.baseTs,force:!!force},keepalive);
   if(r.status===409){this.acctConflict(r.save);return false}
   a.baseTs=r.ts;a.dirty=false;a.last=Date.now();a.err='';this.acctSave();this.acctPaint();return true}
  catch(e){a.err=e.message;this.acctSave();this.acctPaint();return false}},
 async acctPull(){this._pulling=true;try{await this.acctPullNow()}finally{this._pulling=false}},
 async acctPullNow(){
  const a=this.acct;if(!a.token)return;
  try{const r=await this.acctApi('GET','/api/save');const s=r.save;
   if(!s){await this.acctPushNow(true);return}                                   // new account: upload this computer's progress
   if(s.ts===a.baseTs){if(a.dirty)await this.acctPushNow();a.last=Date.now();this.acctSave();this.acctPaint();return}
   if(this.sameProgress(s.data&&s.data.profile,this.profile)){a.baseTs=s.ts;a.dirty=false;a.last=Date.now();this.acctSave();this.acctPaint();return}   // already the same (e.g. a page reload cut a sync short)
   if(!a.dirty&&a.baseTs){this.acctApplyCloud(s);return}                       // changed elsewhere, nothing new here: just take it
   this.acctConflict(s)}
  catch(e){a.err=e.message;this.acctSave();this.acctPaint()}},
 sameProgress(x,y){if(!x||!y)return false;const J=v=>JSON.stringify(v||[]);return x.tokens===y.tokens&&x.name===y.name&&J(x.ownedChars)===J(y.ownedChars)&&J(x.ownedEmotes)===J(y.ownedEmotes)&&J(x.ownedCos)===J(y.ownedCos)&&J(x.ownedSkins)===J(y.ownedSkins)&&J(x.ownedTrails)===J(y.ownedTrails)&&((x.bp&&x.bp.xp)||0)===((y.bp&&y.bp.xp)||0)},
 acctApplyCloud(s){this.acctApplying=true;this.acct.owner=this.acct.user||this.acct.owner;this.acct.baseTs=s.ts;this.acct.dirty=false;this.acct.last=Date.now();this.acctSave();
  dropSeal();try{localStorage.setItem('brg_profile',JSON.stringify(s.data.profile))}catch(e){}location.reload()},
 acctModal(html,buttons){
  const m=h(`<div style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,10,.8);display:flex;align-items:center;justify-content:center;padding:16px"><div style="background:#10153a;border:2px solid #ffd84a;border-radius:14px;max-width:520px;width:100%;padding:22px;color:#fff;font-size:17px;line-height:1.5">${html}<div class="acctBtns" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"></div></div></div>`);
  for(const[label,cls,fn]of buttons){const b=h(`<button class="btn ${cls||''}" style="font-size:17px;padding:9px 18px"></button>`);b.textContent=label;b.onclick=()=>{m.remove();fn&&fn()};m.querySelector('.acctBtns').appendChild(b)}
  document.body.appendChild(m);return m},
 acctConflict(s){
  this.acctModal(`<b style="font-size:22px">Two different saves</b><p>The cloud has progress that this computer doesn't (or the other way round). Which one do you want to keep?</p><p><b>Cloud:</b><br>${summary(s&&s.data&&s.data.profile)}</p><p><b>This computer:</b><br>${summary(this.profile)}</p><p style="opacity:.75;font-size:14px">The one you don't pick is replaced. Export a save file first if you want a backup.</p>`,
   [['Use the cloud save','',()=>this.acctApplyCloud(s)],['Keep this computer','sec',async()=>{this.acct.baseTs=s.ts;await this.acctPush(true);this.toast('Cloud save replaced with this computer')}],['Decide later','sec',null]])},
 // v87: turn a device account into an online one: same name and password, current progress kept
 async acctUpgrade(pass){
  const a=this.acct,user=a.user;if(!pass)throw new Error('Type your password.');
  if(this.acctLocal())await this.localApi('POST','/api/login',{user,pass});   // checks the password against the device account
  let r;try{r=await this.fireApi('POST','/api/register',{user,pass})}catch(e){if(e.code!=='taken')throw e;
   try{r=await this.fireApi('POST','/api/login',{user,pass})}catch(e2){throw new Error('Someone already has the name '+user+' online. Log out, then create an account with a different name. Your progress on this device is kept.')}}
  if(!r.token)throw new Error('No login came back. Try again.');
  a.token=r.token;a.user=r.user||user;a.owner=a.user;a.baseTs=0;a.dirty=true;a.err='';this.acctSave();
  this.toast('Account moved to the cloud');this.achSet('account',1);
  await this.acctPull();this.profPushCard&&this.profPushCard(true);this.friendsStart&&this.friendsStart();this.acctPaint()},
 async acctAuth(mode){
  const u=$('acU').value.trim(),p=$('acP').value;
  this.acct.server='';this.acctSave();$('acMsg').textContent='';
  try{const r=await this.acctApi('POST',mode==='reg'?'/api/register':'/api/login',{user:u,pass:p});
   if(!r.token)throw new Error(r.error||(mode==='reg'?'That username is taken.':'Could not log in.'));
   const prev=this.acct.owner,switching=!!prev&&String(prev).toLowerCase()!==String(r.user).toLowerCase();
   if(switching){   // v84: the progress on this computer belongs to somebody else, so this account gets its own progress instead of a "two saves" question
    this.acctApplying=true;   // from here nothing may be saved or uploaded until the page reloads with the right progress
    this.acct.token=r.token;this.acct.user=r.user;this.acct.baseTs=0;this.acct.dirty=false;this.acct.err='';
    try{const g=await this.acctApi('GET','/api/save');
     if(g.save){this.toast('Switched to '+r.user);this.acctApplyCloud(g.save);return}
     let keep={};try{const o=JSON.parse(localStorage.getItem('brg_profile')||'{}');if(o.s2seen)keep.s2seen=o.s2seen}catch(e){}
     this.acct.owner=r.user;this.acctSave();
     dropSeal();try{localStorage.setItem('brg_profile',JSON.stringify({name:r.user,...keep}))}catch(e){}
     location.reload();return}   // after the reload the empty cloud save gets this fresh progress (acctPull)
    catch(e){this.acctApplying=false;this.acct.token='';this.acct.user='';this.acctSave();throw e}}
   this.acct.token=r.token;this.acct.user=r.user;this.achSet('account',1);this.acct.baseTs=0;this.acct.dirty=false;this.acct.err='';this.acctSave();
   this.acct.owner=r.user;this.acctSave();this.toast(mode==='reg'?'Account created':'Logged in');
   await this.acctPull();this.profPushCard&&this.profPushCard(true);this.friendsStart&&this.friendsStart();this.acctPaint()}
  catch(e){$('acMsg').textContent=/Failed to fetch|NetworkError|Load failed/i.test(e.message)?'Could not reach the server. Check your connection and try again.':e.message}},
 // log out (= switch account). Waiting changes are saved to the account first, so nothing is lost when someone else logs in on this computer.
 async acctLogout(force){
  const a=this.acct;
  if(a.token&&a.dirty&&!force){this.toast('Saving your progress...');const ok=await this.acctPush();
   if(!ok){this.acctModal('<b style="font-size:21px">Could not save your progress</b><p>Your latest changes did not reach your account. If you log out now and log in as someone else, those changes are lost.</p>',[['Stay logged in','',null],['Log out anyway','sec red',()=>this.acctLogout(true)]]);return}}
  try{await this.acctApi('POST','/api/logout',{})}catch(e){}
  a.token='';a.user='';a.baseTs=0;a.dirty=false;a.cardJson='';this.acctSave();this.fr=null;this.friendsStop&&this.friendsStop();this.acctPaint();this.toast('Logged out. Log in with another account to switch.')},
 // ---- v94: password and account boxes. fields: [id, placeholder]; go() may throw a message for the player
 acctAsk(title,text,fields,label,cls,go){
  const m=this.acctModal(`<b style="font-size:22px">${title}</b><p>${text}</p>${fields.map(([id,ph])=>`<input type="password" id="${id}" placeholder="${ph}" style="width:100%;margin:6px 0;box-sizing:border-box;background:rgba(3,6,30,.8);border:2px solid #34407f;border-radius:6px;color:#fff;padding:10px 12px;font-size:17px;font-family:inherit">`).join('')}<p id="askMsg" style="color:#ff8a8a;min-height:1.4em;margin:6px 0 0"></p>`,[['Cancel','sec',null]]);
  const b=h(`<button class="btn ${cls}" style="font-size:17px;padding:9px 18px">${label}</button>`),val=()=>fields.map(([id])=>m.querySelector('#'+id).value),run=async()=>{b.disabled=true;m.querySelector('#askMsg').textContent='';try{await go(...val());m.remove()}catch(e){m.querySelector('#askMsg').textContent=e.message;b.disabled=false}};
  b.onclick=run;for(const[id]of fields)m.querySelector('#'+id).onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')run()};m.querySelector('.acctBtns').prepend(b)},
 acctPwBox(){this.acctAsk('Change password','Your other devices will need the new password the next time they log in.',[['pwOld','Current password'],['pwNew','New password (6+ characters)'],['pwNew2','New password again']],'Change password','',async(o,n,n2)=>{if(n!==n2)throw new Error('The two new passwords are not the same.');await this.acctApi('POST','/api/password',{old:o,pass:n});this.toast('Password changed')})},
 acctDelBox(){this.acctAsk('Delete account?','This removes your online account, cloud save and friends for good. Progress on this device stays. Type your password to confirm.',[['pwDel','Password']],'Delete for good','red',async p=>{await this.acctApi('POST','/api/delete',{pass:p});const a=this.acct;a.token='';a.user='';a.baseTs=0;a.dirty=false;a.cardJson='';a.tryTs=0;this.acctSave();this.fr=null;this.friendsStop();this.acctPaint();this.toast('Account deleted')})},
 // ---- save files (no server needed)
 acctBundle(){return{game:'pixel-royale',v:1,saved:new Date().toISOString(),profile:this.profile}},
 acctExport(){const b=new Blob([JSON.stringify(this.acctBundle(),null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='pixel-royale-save.json';this.achAdd('exported');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},
 acctImportText(txt){
  let o;try{o=JSON.parse(txt.trim().startsWith('{')?txt:unb64(txt.trim()))}catch(e){this.toast('That is not a Pixel Royale save');return}
  const p=o&&o.game==='pixel-royale'&&o.profile;if(!p||typeof p!=='object'||!Array.isArray(p.ownedChars)){this.toast('That is not a Pixel Royale save');return}
  this.acctModal(`<b style="font-size:22px">Load this save?</b><p>${summary(p)}</p><p>It replaces the progress on this computer (${summary(this.profile)}).</p>`,
   [['Load it','',()=>{this.acctApplying=true;if(this.acct.token){this.acct.dirty=true;this.acctSave()}dropSeal();try{localStorage.setItem('brg_profile',JSON.stringify(p))}catch(e){}location.reload()}],['Cancel','sec',null]])},
 // ---- screen
 buildAccount(){$('account').innerHTML=`<div class="pg"><div class="pg-head"><h2>Profile</h2><div id="acBack"></div></div><div id="acBody"></div></div>`;$('acBack').appendChild(this.back())},
 enter_account(){if(!this.acct)this.acct=loadAcct();this.acctPaint();this.friendsPoll&&this.friendsPoll()},
 acctPaint(){if(this.profPaint)this.profPaint()},
 acctPaintInto(el){
  const a=this.acct||{},inp='style="width:100%;margin:6px 0;box-sizing:border-box;background:rgba(3,6,30,.8);border:2px solid #34407f;border-radius:6px;color:#fff;padding:10px 12px;font-size:17px;font-family:inherit"';
  const when=a.last?new Date(a.last).toLocaleTimeString():'not yet';
  const cloud=a.token?`<h3>Signed in as <span id="acWho"></span></h3><p>${a.dirty?'Changes waiting to be saved...':(this.acctLocal()?'Your progress is saved on this device.':'Your progress is saved to the cloud (any device, same name and password).')} Last sync: ${when}.</p>${a.err?`<p style="color:#ff8a8a" id="acErr"></p>`:''}${this.acctLocal()||this.acctGun()?`<div style="margin:8px 0;padding:10px;border:1px solid #34407f;border-radius:8px"><b>Move to an online account</b><p style="opacity:.8;font-size:14px;margin:4px 0">Same name and password, and your progress is kept. You need this for friends that work while you are offline.</p><input type="password" id="acUp" placeholder="Your password" autocomplete="current-password" ${inp}><button class="btn sm" id="acUpGo">Move to cloud</button><p id="acUpMsg" style="color:#ff8a8a;font-size:14px;margin:6px 0 0"></p></div>`:''}<button class="btn" id="acSync">Sync now</button> <button class="btn sec" id="acOut">Log out / switch account</button>${this.acctFire()?'<p style="margin-top:14px"><button class="btn sm sec" id="acPw">Change password</button> <button class="btn sm sec" id="acDel">Delete account</button></p>':''}<p style="opacity:.75;font-size:14px;margin-top:10px">${this.acctLocal()?'This is a device account: it only exists in this browser. Friends and party invites still work (peer to peer, while you are both in the game). Progress that follows you to every computer needs the Pixel Royale server (see server/README.md); until then you can move it with a save file or code on the right.':'Log in with the same account on another computer to get your characters, skins and tokens. Graphics settings and key bindings stay on each computer.'}</p>`
   :`<h3>Log in or create an account</h3><p style="opacity:.85">Keep your tokens, characters and skins on any computer.</p><input type="text" id="acU" placeholder="Username (3-20 letters / numbers)" autocomplete="username" ${inp}><input type="password" id="acP" placeholder="Password (6+ characters)" autocomplete="current-password" ${inp}><label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:4px 0"><input type="checkbox" id="acEye"> Show password</label><p style="opacity:.8;font-size:14px;margin:6px 0">Your progress follows you to any device. Remember your password: it cannot be reset.${a.owner?` The progress on this computer belongs to <b>${String(a.owner).replace(/[<>&]/g,'')}</b>; logging in as someone else switches to their progress.`:''}</p><button class="btn" id="acLog">Log in</button> <button class="btn sec" id="acReg">Create account</button><p id="acMsg" style="color:#ff8a8a;min-height:22px"></p>`;
  el.innerHTML=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:22px;align-items:start"><div>${cloud}</div><div><h3>Move your save without an account</h3><p style="opacity:.85">Works anywhere, no server needed.</p><button class="btn sec" id="acExp">Download save file</button> <button class="btn sec" id="acImp">Load save file</button><input type="file" id="acFile" accept=".json,application/json" style="display:none"><p style="margin-top:14px"><button class="btn sec" id="acCopy">Copy save code</button></p><textarea id="acCode" placeholder="Paste a save code here" rows="3" ${inp}></textarea><button class="btn sec" id="acPaste">Load pasted code</button></div></div>`;
  if(a.token){$('acWho').textContent=a.user;const e=$('acErr');if(e)e.textContent='Sync problem: '+a.err;$('acSync').onclick=async()=>{this.toast('Syncing...');await this.acctPull();if(a.dirty)await this.acctPush();this.acctPaint()};$('acOut').onclick=()=>this.acctLogout();if($('acPw')){$('acPw').onclick=()=>this.acctPwBox();$('acDel').onclick=()=>this.acctDelBox()}const ug=$('acUpGo');if(ug){const go=async()=>{ug.disabled=true;$('acUpMsg').textContent='Moving...';try{await this.acctUpgrade($('acUp').value)}catch(e){$('acUpMsg').textContent=e.message;ug.disabled=false}};ug.onclick=go;$('acUp').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')go()}}}
  else{$('acEye').onchange=e=>{$('acP').type=e.target.checked?'text':'password'};$('acLog').onclick=()=>this.acctAuth('login');$('acReg').onclick=()=>this.acctAuth('reg');$('acP').onkeydown=e=>{if(e.key==='Enter')this.acctAuth('login');e.stopPropagation()};$('acU').onkeydown=e=>e.stopPropagation()}
  $('acExp').onclick=()=>this.acctExport();$('acImp').onclick=()=>$('acFile').click();
  $('acFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>this.acctImportText(String(r.result));r.readAsText(f)};
  $('acCopy').onclick=async()=>{const c=b64(JSON.stringify(this.acctBundle()));try{await navigator.clipboard.writeText(c);this.toast('Save code copied')}catch(e){$('acCode').value=c;$('acCode').select();this.toast('Copy the code from the box')}};
  $('acPaste').onclick=()=>{const v=$('acCode').value.trim();if(v)this.acctImportText(v)};$('acCode').onkeydown=e=>e.stopPropagation()}
};
