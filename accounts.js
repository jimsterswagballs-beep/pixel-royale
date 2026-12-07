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
 acctInit(){ // called once at startup
  this.acct=loadAcct();this.acctTimer=0;
  addEventListener('pagehide',()=>{if(this.acct.token&&this.acct.dirty)this.acctPush(false,true)});
  if(this.acct.token){setTimeout(()=>this.acctPull(),1500);setTimeout(()=>this.friendsStart&&this.friendsStart(),2500)}
 },
 acctSave(){try{localStorage.setItem(KEY,JSON.stringify(this.acct))}catch(e){}},
 acctServer(){const a=this.acct||{};return (a.server||(/^https?:$/.test(location.protocol)?location.origin:'')).replace(/\/+$/,'')},
 async acctApi(method,path,body,keepalive){
  const base=this.acctServer();if(!base)throw new Error('No server set. Open Account and type your server address.');
  const r=await fetch(base+path,{method,keepalive:!!keepalive,headers:{'Content-Type':'application/json',...(this.acct.token?{Authorization:'Bearer '+this.acct.token}:{})},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch(e){}
  if(r.status===401&&this.acct.token&&path!=='/api/login'){this.acct.token='';this.acct.user='';this.acctSave();this.acctPaint()}
  if(!r.ok&&r.status!==409)throw new Error(j.error||('Server error '+r.status));
  return{status:r.status,...j}},
 // called by saveProfile(): remember there is something to upload, upload a few seconds after the last change
 acctTouch(){const a=this.acct;if(!a||!a.token||this.acctApplying)return;a.dirty=true;this.acctSave();clearTimeout(this.acctTimer);this.acctTimer=setTimeout(()=>{this.acctPush();this.profPushCard&&this.profPushCard()},4000);this.acctPaint()},
 async acctPush(force,keepalive){
  const a=this.acct;if(!a.token)return;
  try{const r=await this.acctApi('PUT','/api/save',{data:{profile:this.profile},baseTs:a.baseTs,force:!!force},keepalive);
   if(r.status===409){this.acctConflict(r.save);return false}
   a.baseTs=r.ts;a.dirty=false;a.last=Date.now();a.err='';this.acctSave();this.acctPaint();return true}
  catch(e){a.err=e.message;this.acctSave();this.acctPaint();return false}},
 async acctPull(){
  const a=this.acct;if(!a.token)return;
  try{const r=await this.acctApi('GET','/api/save');const s=r.save;
   if(!s){await this.acctPush(true);return}                                   // new account: upload this computer's progress
   if(s.ts===a.baseTs){if(a.dirty)await this.acctPush();a.last=Date.now();this.acctSave();this.acctPaint();return}
   if(!a.dirty&&a.baseTs){this.acctApplyCloud(s);return}                       // changed elsewhere, nothing new here: just take it
   this.acctConflict(s)}
  catch(e){a.err=e.message;this.acctSave();this.acctPaint()}},
 acctApplyCloud(s){this.acctApplying=true;this.acct.baseTs=s.ts;this.acct.dirty=false;this.acct.last=Date.now();this.acctSave();
  try{localStorage.setItem('brg_profile',JSON.stringify(s.data.profile))}catch(e){}location.reload()},
 acctModal(html,buttons){
  const m=h(`<div style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,10,.8);display:flex;align-items:center;justify-content:center;padding:16px"><div style="background:#10153a;border:2px solid #ffd84a;border-radius:14px;max-width:520px;width:100%;padding:22px;color:#fff;font-size:17px;line-height:1.5">${html}<div class="acctBtns" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"></div></div></div>`);
  for(const[label,cls,fn]of buttons){const b=h(`<button class="btn ${cls||''}" style="font-size:17px;padding:9px 18px"></button>`);b.textContent=label;b.onclick=()=>{m.remove();fn&&fn()};m.querySelector('.acctBtns').appendChild(b)}
  document.body.appendChild(m);return m},
 acctConflict(s){
  this.acctModal(`<b style="font-size:22px">Two different saves</b><p>The cloud has progress that this computer doesn't (or the other way round). Which one do you want to keep?</p><p><b>Cloud:</b><br>${summary(s&&s.data&&s.data.profile)}</p><p><b>This computer:</b><br>${summary(this.profile)}</p><p style="opacity:.75;font-size:14px">The one you don't pick is replaced. Export a save file first if you want a backup.</p>`,
   [['Use the cloud save','',()=>this.acctApplyCloud(s)],['Keep this computer','sec',async()=>{this.acct.baseTs=s.ts;await this.acctPush(true);this.toast('Cloud save replaced with this computer')}],['Decide later','sec',null]])},
 async acctAuth(mode){
  const u=$('acU').value.trim(),p=$('acP').value,sv=$('acSrv')?$('acSrv').value.trim():'';
  this.acct.server=sv;this.acctSave();$('acMsg').textContent='';
  try{const r=await this.acctApi('POST',mode==='reg'?'/api/register':'/api/login',{user:u,pass:p});
   this.acct.token=r.token;this.acct.user=r.user;this.acct.baseTs=0;this.acct.dirty=false;this.acct.err='';this.acctSave();this.toast(mode==='reg'?'Account created':'Logged in');
   await this.acctPull();this.profPushCard&&this.profPushCard(true);this.friendsStart&&this.friendsStart();this.acctPaint()}
  catch(e){$('acMsg').textContent=e.message}},
 async acctLogout(){try{await this.acctApi('POST','/api/logout',{})}catch(e){}this.acct.token='';this.acct.user='';this.acct.baseTs=0;this.acct.dirty=false;this.acct.cardJson='';this.acctSave();this.fr=null;this.friendsStop&&this.friendsStop();this.acctPaint();this.toast('Logged out')},
 // ---- save files (no server needed)
 acctBundle(){return{game:'pixel-royale',v:1,saved:new Date().toISOString(),profile:this.profile}},
 acctExport(){const b=new Blob([JSON.stringify(this.acctBundle(),null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='pixel-royale-save.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},
 acctImportText(txt){
  let o;try{o=JSON.parse(txt.trim().startsWith('{')?txt:unb64(txt.trim()))}catch(e){this.toast('That is not a Pixel Royale save');return}
  const p=o&&o.game==='pixel-royale'&&o.profile;if(!p||typeof p!=='object'||!Array.isArray(p.ownedChars)){this.toast('That is not a Pixel Royale save');return}
  this.acctModal(`<b style="font-size:22px">Load this save?</b><p>${summary(p)}</p><p>It replaces the progress on this computer (${summary(this.profile)}).</p>`,
   [['Load it','',()=>{this.acctApplying=true;if(this.acct.token){this.acct.dirty=true;this.acctSave()}try{localStorage.setItem('brg_profile',JSON.stringify(p))}catch(e){}location.reload()}],['Cancel','sec',null]])},
 // ---- screen
 buildAccount(){$('account').innerHTML=`<div class="pg"><div class="pg-head"><h2>Profile</h2><div id="acBack"></div></div><div id="acBody"></div></div>`;$('acBack').appendChild(this.back())},
 enter_account(){if(!this.acct)this.acct=loadAcct();this.acctPaint();this.friendsPoll&&this.friendsPoll();if(!this.acct.token&&this.acctServer()&&!this.acctChecked){this.acctChecked=1;fetch(this.acctServer()+'/api/ping').then(r=>r.json()).then(j=>{this.acctOnline=!!j.pixelRoyale;this.acctPaint()}).catch(()=>{this.acctOnline=false;this.acctPaint()})}},
 acctPaint(){if(this.profPaint)this.profPaint()},
 acctPaintInto(el){
  const a=this.acct||{},inp='style="width:100%;margin:6px 0;box-sizing:border-box;background:rgba(3,6,30,.8);border:2px solid #34407f;border-radius:6px;color:#fff;padding:10px 12px;font-size:17px;font-family:inherit"';
  const when=a.last?new Date(a.last).toLocaleTimeString():'not yet';
  const cloud=a.token?`<h3>Signed in as <span id="acWho"></span></h3><p>${a.dirty?'Changes waiting to upload...':'Your progress is saved to the cloud.'} Last sync: ${when}.</p>${a.err?`<p style="color:#ff8a8a" id="acErr"></p>`:''}<button class="btn" id="acSync">Sync now</button> <button class="btn sec" id="acOut">Log out</button><p style="opacity:.75;font-size:14px;margin-top:10px">Log in with the same account on another computer to get your characters, skins and tokens. Graphics settings and key bindings stay on each computer.</p>`
   :`<h3>Log in or create an account</h3><p style="opacity:.85">Keep your tokens, characters and skins on any computer.</p><input type="text" id="acU" placeholder="Username (3-20 letters / numbers)" autocomplete="username" ${inp}><input type="password" id="acP" placeholder="Password (6+ characters)" autocomplete="current-password" ${inp}><details ${this.acctServer()?'':'open'} style="margin:8px 0"><summary style="cursor:pointer;opacity:.85">Server address ${this.acctServer()?(this.acctOnline===false?'(not reachable)':''):'(needed)'}</summary><input type="text" id="acSrv" placeholder="https://your-server.example.com" value="" ${inp}><div style="opacity:.7;font-size:13px">Leave empty when you opened the game from your Pixel Royale server. This one address holds your account and also matches you up for online games (if it is unreachable, online play falls back to the public matchmaking). See server/README.md.</div></details><button class="btn" id="acLog">Log in</button> <button class="btn sec" id="acReg">Create account</button><p id="acMsg" style="color:#ff8a8a;min-height:22px"></p>`;
  el.innerHTML=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:22px;align-items:start"><div>${cloud}</div><div><h3>Move your save without an account</h3><p style="opacity:.85">Works anywhere, no server needed.</p><button class="btn sec" id="acExp">Download save file</button> <button class="btn sec" id="acImp">Load save file</button><input type="file" id="acFile" accept=".json,application/json" style="display:none"><p style="margin-top:14px"><button class="btn sec" id="acCopy">Copy save code</button></p><textarea id="acCode" placeholder="Paste a save code here" rows="3" ${inp}></textarea><button class="btn sec" id="acPaste">Load pasted code</button></div></div>`;
  if(a.token){$('acWho').textContent=a.user;const e=$('acErr');if(e)e.textContent='Sync problem: '+a.err;$('acSync').onclick=async()=>{this.toast('Syncing...');await this.acctPull();if(a.dirty)await this.acctPush();this.acctPaint()};$('acOut').onclick=()=>this.acctLogout()}
  else{$('acSrv').value=a.server||'';$('acLog').onclick=()=>this.acctAuth('login');$('acReg').onclick=()=>this.acctAuth('reg');$('acP').onkeydown=e=>{if(e.key==='Enter')this.acctAuth('login');e.stopPropagation()};$('acU').onkeydown=e=>e.stopPropagation()}
  $('acExp').onclick=()=>this.acctExport();$('acImp').onclick=()=>$('acFile').click();
  $('acFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>this.acctImportText(String(r.result));r.readAsText(f)};
  $('acCopy').onclick=async()=>{const c=b64(JSON.stringify(this.acctBundle()));try{await navigator.clipboard.writeText(c);this.toast('Save code copied')}catch(e){$('acCode').value=c;$('acCode').select();this.toast('Copy the code from the box')}};
  $('acPaste').onclick=()=>{const v=$('acCode').value.trim();if(v)this.acctImportText(v)};$('acCode').onkeydown=e=>e.stopPropagation()}
};
