import {P2PFriends} from './p2pfriends.js';
// v79: Profile tab: your public card (picture, name, description, stats), friends list, party invites, plus the account / save panel.
// Friends, cards and invites live on the account server (server/server.mjs), so they need a logged-in account.
import {IMG,artKey} from './shared.js';
import {CHARS} from './data.js';
import {SKINS} from './season2.js';

const E=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
export const ago=t=>{const m=Math.max(0,(Date.now()-t)/6e4);return m<2?'just now':m<60?Math.floor(m)+' min ago':m<1440?Math.floor(m/60)+' h ago':m<43200?Math.floor(m/1440)+' days ago':'a while ago'};
const RKEY='brg_recent';export const recent=()=>{try{const a=JSON.parse(localStorage.getItem(RKEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const fmtT=s=>{s=Math.round(s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+m+'m':m+'m'};

// picture: custom upload, or the sprite of a character / skin
export function avatarEl(av,size,charFallback){
 const i=E('img','pf-av');i.alt='';i.style.cssText=`width:${size}px;height:${size}px;border-radius:${Math.round(size/5)}px;object-fit:cover;background:#0a0e24;border:2px solid #34407f;flex:none`;
 if(av&&av.k==='img'&&typeof av.v==='string'&&av.v.startsWith('data:image/'))i.src=av.v;
 else{const k=av&&av.k==='char'&&IMG[av.v]?av.v:(IMG[charFallback]?charFallback:'coolguy15');i.src=IMG[k].front;i.style.imageRendering='pixelated';i.style.objectFit='contain'}
 return i}

async function shrink(file){ // any photo -> 96x96 square, small enough to sync
 const bm=await createImageBitmap(file),c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),s=Math.min(bm.width,bm.height);
 x.drawImage(bm,(bm.width-s)/2,(bm.height-s)/2,s,s,0,0,128,128);
 for(const q of[.85,.7,.55,.4]){const u=c.toDataURL('image/webp',q);if(u.startsWith('data:image/webp')&&u.length<22000)return u}
 const u=c.toDataURL('image/png');if(u.length<22000)return u;throw new Error('That picture is too detailed. Try a simpler one.')}

export const BANNERS=['#2f5bff','#8a3fe4','#e0452b','#ff9a2e','#1fb56a','#14b4cc','#e0409a','#3a3f55'];
export function badgesOf(S){const o=[];const t=(c,i,l)=>{if(c)o.push([i,l])};
 t(S.wins>=1,'🏆','First win');t(S.wins>=10,'👑','10 wins');t(S.kills>=100,'🎯','100 kills');t(S.matches>=50,'🎖️','Veteran');t(S.top10>=10,'⭐','Top 10 regular');t(S.chars>=6,'🧩','Collector');return o}
const badgeRow=S=>{const r=E('div','pf-badges');for(const[i,l]of badgesOf(S)){const b=E('span','pf-badge',i+' '+l);r.appendChild(b)}return r};
const winRate=S=>S.matches?Math.round(100*S.wins/S.matches)+'%':'-';

// crop and zoom a picked image into a 128px square (drag to move, slider to zoom)
async function cropper(file,onUse){
 const bm=await createImageBitmap(file);const box=E('div','pf-crop');const cv=E('canvas');cv.width=cv.height=220;box.appendChild(cv);
 const z=E('input');z.type='range';z.min=1;z.max=4;z.step=.01;z.value=1;box.appendChild(z);
 const row=E('div','pf-bar');const ok=E('button','btn sm','Use this picture'),no=E('button','btn sm sec','Cancel');row.appendChild(ok);row.appendChild(no);box.appendChild(row);
 const base=Math.max(220/bm.width,220/bm.height);let ox=0,oy=0;
 const clamp=()=>{const k=base*+z.value,mx=Math.max(0,(bm.width*k-220)/2),my=Math.max(0,(bm.height*k-220)/2);ox=Math.max(-mx,Math.min(mx,ox));oy=Math.max(-my,Math.min(my,oy))};
 const draw=(c,size)=>{clamp();const x=c.getContext('2d'),k=base*+z.value*size/220;x.fillStyle='#0a0e24';x.fillRect(0,0,size,size);x.drawImage(bm,size/2+ox*size/220-bm.width*k/2,size/2+oy*size/220-bm.height*k/2,bm.width*k,bm.height*k)};
 let drag=null;cv.onpointerdown=e=>{drag=[e.clientX,e.clientY,ox,oy];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(drag){ox=drag[2]+e.clientX-drag[0];oy=drag[3]+e.clientY-drag[1];draw(cv,220)}};cv.onpointerup=()=>drag=null;
 z.oninput=()=>draw(cv,220);draw(cv,220);
 ok.onclick=()=>{const o=document.createElement('canvas');o.width=o.height=128;draw(o,128);let u='';for(const q of[.9,.75,.6,.45]){u=o.toDataURL('image/webp',q);if(u.startsWith('data:image/webp')&&u.length<22000)break}
  if(!u.startsWith('data:image/webp')||u.length>=22000){u=o.toDataURL('image/png');if(u.length>=22000){box.remove();onUse(null);return}}box.remove();onUse(u)};
 no.onclick=()=>{box.remove();onUse(undefined)};return box}

export const profileMethods={
 profCard(){const P=this.profile,S=this.historyStats?this.historyStats():{};
  return{name:P.name,desc:P.desc||'',title:P.title||'',banner:P.banner||'',avatar:P.avatar&&P.avatar.k==='img'?P.avatar:{k:'char',v:P.avatar&&P.avatar.k==='char'?P.avatar.v:artKey(P.char,this.cos)},char:P.char,
   stats:{matches:S.n||0,wins:S.wins||0,top10:S.top10||0,kills:S.kills||0,best:S.best||0,dmg:S.dmg||0,secs:S.secs||0,chars:(P.ownedChars||[]).length,items:(P.ownedEmotes||[]).length+(P.ownedChars||[]).length}}},
 async profPushCard(force){const a=this.acct;if(!a||!a.token)return;const c=this.profCard(),j=JSON.stringify(c);if(!force&&j===a.cardJson)return;
  try{await this.acctApi('PUT','/api/profile',{card:c});a.cardJson=j;this.acctSave()}catch(e){}},
 // ---------------- friends polling
 friendsStart(){this.friendsStop();if(!this.acct||!this.acct.token)return;if(this.acctLocal()||this.acctGun()){try{this.p2p=new P2PFriends(this,this.acct.user)}catch(e){return}}
  if(this.acctFire()){const F=this.fire();F.resume(this.acct.token.slice(3)).then(()=>{if(this.acctFire())F.listen()},()=>{clearTimeout(this.fireT);this.fireT=setTimeout(()=>{if(this.acctFire()&&!F.listening)this.friendsStart()},15000)})}
  this.friendsPoll();this.frTimer=setInterval(()=>this.friendsPoll(),5000);
  this.presTimer=setInterval(()=>this.presenceSend(),20000);this.presenceSend()},
 friendsStop(){clearInterval(this.frTimer);clearInterval(this.presTimer);if(this.p2p){this.p2p.stop();this.p2p=null}if(this._fire)this._fire.unlisten()},
 presenceSend(){if(!this.acct||!this.acct.token)return;const inLobby=this.lobbyActive&&this.lobby;
  this.acctApi('POST','/api/presence',{status:this.playing?'In match':inLobby?'In lobby':'In menu',room:inLobby&&!this.playing?this.lobby.code:''}).catch(()=>{})},
 async friendsPoll(){
  if(!this.acct||!this.acct.token)return;
  try{const r=await this.acctApi('GET','/api/friends');if(r.status!==200)return;const first=!this.fr;this.fr=r;this.achMax('friends',(r.friends||[]).length);
   const seen=this.frSeen=this.frSeen||new Set(first?r.incoming.map(x=>x.user):[]);
   for(const q of r.incoming)if(!seen.has(q.user)){seen.add(q.user);this.sfx('popup');this.toast(q.user+' sent you a friend request (Profile tab)')}
   this.lastInv=this.lastInv||0;const now=r.now||Date.now();
   for(const iv of r.invites)if(iv.ts>this.lastInv){this.lastInv=iv.ts;const age=(now-iv.ts)/1000;if(age<30)this.showInvite(iv,30-age)}
   this.updateFrDot();
   if(this.screen==='account')this.profPaintFriends()}catch(e){}},
 // red dot (with a count) on the Profile tab and the Friends sub-tab while friend requests are waiting
 updateFrDot(){const n=this.acct&&this.acct.token&&this.fr?this.fr.incoming.length:0;
  const b=document.querySelector('#navTabs button[data-go="account"]');if(b){let d=b.querySelector('.rdot');if(n&&!d){d=E('span','rdot');b.appendChild(d)}if(d){if(n)d.textContent=n>9?'9+':String(n);else d.remove()}}
  const t=document.querySelector('.pf-tab[data-k="friends"]');if(t){let d=t.querySelector('.rdot');if(n&&!d){d=E('span','rdot');t.appendChild(d)}if(d){if(n)d.textContent=n>9?'9+':String(n);else d.remove()}}},
 // a corner popup with a countdown bar; Join goes to the party, it closes itself when the time runs out. Several can stack.
 showInvite(iv,secs){
  secs=Math.max(5,secs||30);this.sfx('popup');
  let box=document.getElementById('invPop');if(!box){box=E('div');box.id='invPop';document.body.appendChild(box)}
  for(const o of box.querySelectorAll('.inv-card'))if(o.dataset.room===iv.room&&o.dataset.from===iv.from)o.remove();
  const c=E('div','inv-card');c.dataset.room=iv.room;c.dataset.from=iv.from;
  const top=E('div','inv-top');const fr=this.fr&&this.fr.friends.find(f=>f.user===iv.from);top.appendChild(avatarEl(fr&&fr.card&&fr.card.avatar,46,fr&&fr.card&&fr.card.char));
  const tx=E('div','inv-tx');tx.appendChild(E('b',null,iv.from));tx.appendChild(E('span',null,'invited you to a party'));top.appendChild(tx);c.appendChild(top);
  const bar=E('div','inv-bar');const fill=E('i');fill.style.animationDuration=secs+'s';bar.appendChild(fill);c.appendChild(bar);
  const row=E('div','inv-btns');const j=E('button','btn sm','Join'),n=E('button','btn sm sec','Decline');row.appendChild(j);row.appendChild(n);c.appendChild(row);
  let left=Math.ceil(secs);const lab=E('small',null,left+'s');top.appendChild(lab);
  const close=()=>{clearInterval(iv2);c.classList.add('out');setTimeout(()=>c.remove(),250)};
  const iv2=setInterval(()=>{left--;lab.textContent=left+'s';if(left<=0)close()},1000);
  j.onclick=()=>{if(this.playing){this.toast('Finish your match first');return}if(this.lobbyActive){this.toast('Leave your current party first');return}close();this.pendingJoin=iv.room;this.go('online')};
  n.onclick=close;box.appendChild(c)},
 // ---------------- screen
 profPaint(){
  const root=document.getElementById('acBody');if(!root||this.screen!=='account')return;
  if(this.profEditing&&root.querySelector('#pfName'))return;   // never repaint over a form being typed in
  const P=this.profile,card=this.profCard(),S=card.stats;root.innerHTML='';
  const top=E('div','pf-top');if(P.banner)top.style.background=`linear-gradient(135deg,${P.banner}cc,rgba(12,16,58,.92))`;top.appendChild(avatarEl(card.avatar,104,P.char));
  const info=E('div','pf-info');info.appendChild(E('div','pf-name',P.name));if(P.title)info.appendChild(E('div','pf-title',P.title));info.appendChild(E('div','pf-desc',P.desc||'No description yet.'));
  if(this.acct&&this.acct.token)info.appendChild(E('div','pf-acct','Account: '+this.acct.user));
  const stats=E('div','pf-stats');for(const[v,l]of[[S.matches,'Matches'],[S.wins,'Wins'],[S.top10,'Top 10'],[S.kills,'Kills'],[winRate(S),'Win rate'],[S.best?'#'+S.best:'-','Best place'],[fmtT(S.secs),'Time played'],[S.chars,'Characters']]){const c=E('div','pf-st');c.appendChild(E('b',null,String(v)));c.appendChild(E('span',null,l));stats.appendChild(c)}
  info.appendChild(stats);{const bg=badgeRow(S);if(bg.children.length)info.appendChild(bg)}top.appendChild(info);const eb=E('button','btn sec sm','Edit profile');eb.onclick=()=>this.profEdit();top.appendChild(eb);root.appendChild(top);
  const tabs=E('div','pf-tabs');for(const[k,l]of[['friends','Friends'],['account','Account & save']]){const b=E('button','pf-tab'+((this.profTab||'friends')===k?' on':''),l);b.dataset.k=k;b.onclick=()=>{this.profTab=k;this.profPaint()};tabs.appendChild(b)}
  root.appendChild(tabs);this.updateFrDot();const body=E('div','pf-body');body.id='pfBody';root.appendChild(body);
  if((this.profTab||'friends')==='friends')this.profPaintFriends();else this.acctPaintInto(body)},
 profEdit(){
  const P=this.profile;this.profEditing=true;const root=document.getElementById('acBody');root.innerHTML='';
  const f=E('div','pf-edit');f.appendChild(E('h3',null,'Edit profile'));
  f.appendChild(E('label',null,'Display name'));const n=E('input');n.type='text';n.id='pfName';n.maxLength=14;n.value=P.name;f.appendChild(n);
  f.appendChild(E('label',null,'Description (140 characters)'));const d=E('textarea');d.id='pfDesc';d.maxLength=140;d.rows=3;d.value=P.desc||'';f.appendChild(d);
  f.appendChild(E('label',null,'Title (shown under your name)'));const ti=E('input');ti.type='text';ti.id='pfTitle';ti.maxLength=24;ti.placeholder='e.g. Road to Victory Royale';ti.value=P.title||'';f.appendChild(ti);
  f.appendChild(E('label',null,'Banner colour'));let ban=P.banner||'';const sw=E('div','pf-sw');
  for(const c of['',...BANNERS]){const b=E('button','pf-swb'+(c===ban?' on':''));b.style.background=c||'linear-gradient(135deg,#1c2870,#0c103a)';b.onclick=()=>{ban=c;for(const x of sw.children)x.classList.remove('on');b.classList.add('on')};sw.appendChild(b)}f.appendChild(sw);
  f.appendChild(E('label',null,'Picture'));let av=P.avatar&&P.avatar.k?{...P.avatar}:{k:'char',v:artKey(P.char,this.cos)};
  const prev=E('div','pf-prev');const paintPrev=()=>{prev.innerHTML='';prev.appendChild(avatarEl(av,84,P.char))};paintPrev();f.appendChild(prev);
  const row=E('div','pf-avs');const ids=[];for(const c of P.ownedChars||[]){ids.push(c);for(const s of Object.values(SKINS))if(s.char===c&&(P.ownedSkins||[]).includes(s.id)&&IMG[s.id])ids.push(s.id)}
  for(const s of Object.values(SKINS))if(IMG[s.id]&&!ids.includes(s.id)&&((P.ownedSkins||P.skins||[]).includes&&(P.ownedSkins||P.skins||[]).includes(s.id)))ids.push(s.id);
  for(const id of [...new Set(ids)]){if(!IMG[id])continue;const b=E('button','pf-avb');b.appendChild(avatarEl({k:'char',v:id},48,id));b.onclick=()=>{av={k:'char',v:id};paintPrev()};row.appendChild(b)}
  f.appendChild(row);
  const up=E('button','btn sec sm','Upload a picture');const fi=E('input');fi.type='file';fi.accept='image/*';fi.style.display='none';up.onclick=()=>fi.click();
  const msg=E('div','pf-msg');
  const pick=async file=>{if(!file)return;if(!/^image\//.test(file.type)){msg.textContent='That is not a picture.';return}
   try{const box=await cropper(file,u=>{if(u)av={k:'img',v:u},paintPrev(),msg.textContent='';else if(u===null)msg.textContent='That picture is too detailed. Try a simpler one.'});up.after(box)}catch(e){msg.textContent='Could not read that picture.'}};
  fi.onchange=()=>{pick(fi.files[0]);fi.value=''};
  prev.ondragover=e=>{e.preventDefault()};prev.ondrop=e=>{e.preventDefault();pick(e.dataTransfer.files[0])};
  f.appendChild(up);f.appendChild(E('small','pf-dim',' or drop an image on the preview'));f.appendChild(fi);f.appendChild(msg);
  const bar=E('div','pf-bar');const ok=E('button','btn','Save'),no=E('button','btn sec','Cancel');
  ok.onclick=()=>{const nm=n.value.trim();if(!nm){msg.textContent='Name cannot be empty.';return}P.name=nm.slice(0,14);P.desc=d.value.trim().slice(0,140);if(P.desc)this.achAdd('profileSet');P.title=ti.value.trim().slice(0,24);P.banner=ban;P.avatar=av;this.profEditing=false;this.saveProfile();this.toast('Profile saved');this.profPaint()};
  no.onclick=()=>{this.profEditing=false;this.profPaint()};bar.appendChild(ok);bar.appendChild(no);f.appendChild(bar);root.appendChild(f);
  for(const e of[n,d,ti])e.onkeydown=ev=>ev.stopPropagation()},
 // v87: logged in with a device account (no server was reachable when it was made). Never ask to "create an account" again: say what is going on and offer to move it online.
 profFriendsLocal(body){
  body.innerHTML='';const u=String(this.acct.user||'').replace(/[<>&]/g,'');
  if(!this._upProbed){this._upProbed=true;this.acctProbe().then(()=>{const was=this.acctOnline;if(this.screen==='account'&&(this.profTab||'friends')==='friends')this.profPaint();return was}).finally(()=>setTimeout(()=>{this._upProbed=false},8000))}
  const on=this.acctOnline===true;
  const t=E('p');t.innerHTML='You are logged in as <b>'+u+'</b>, but this account is saved on this device only, so it can\u2019t have friends yet.'+(on?' An online Pixel Royale server <b>was found</b> at this address, so you can move this account online now (same username and password, your progress is kept).':' The Pixel Royale server could not be reached from this page. Friends and party invites need it.');body.appendChild(t);
  const msg=E('div','pf-msg');
  if(on){
   const pw=E('input');pw.type='password';pw.placeholder='Your password';pw.autocomplete='current-password';pw.style.cssText='width:100%;max-width:320px;box-sizing:border-box;margin:6px 0;background:rgba(3,6,30,.8);border:2px solid #34407f;border-radius:6px;color:#fff;padding:10px 12px;font-size:16px;font-family:inherit';pw.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')go.onclick()};
   const go=E('button','btn','Move my account online');go.onclick=async()=>{go.disabled=true;msg.style.color='#ff8a8a';msg.textContent='';try{await this.acctUpgrade(pw.value)}catch(e){msg.textContent=e.message;go.disabled=false}};
   body.appendChild(pw);body.appendChild(E('br'));body.appendChild(go)}
  else{const re=E('button','btn sec','Check again');re.onclick=async()=>{this._probe=null;re.disabled=true;await this.acctProbe();this.profPaint()};body.appendChild(re)}
  body.appendChild(msg)},
 profPaintFriends(){
  const body=document.getElementById('pfBody');if(!body||(this.profTab||'friends')!=='friends')return;
  if(!this.acct||!this.acct.token){body.innerHTML='';body.appendChild(E('p',null,'Log in or create an account to add friends and invite them to parties.'));const b=E('button','btn','Log in / create account');b.onclick=()=>{this.profTab='account';this.profPaint()};body.appendChild(b);return}
  const keepVal=document.getElementById('frAdd')?document.getElementById('frAdd').value:'';body.innerHTML='';
  const add=E('div','pf-addrow');const inp=E('input');inp.type='text';inp.id='frAdd';inp.placeholder='Add a friend by username';inp.maxLength=20;inp.value=keepVal;inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')go.onclick()};
  const go=E('button','btn sm','Send request');const msg=E('div','pf-msg');
  go.onclick=async()=>{const u=inp.value.trim();if(!u)return;try{const r=await this.acctApi('POST','/api/friends/request',{user:u});msg.style.color='#8aff9a';msg.textContent=r.state==='friends'?'You are now friends with '+u+'!':'Request sent to '+u+'.'+(this.acctLocal()?' It arrives when they have the game open.':'');inp.value='';this.friendsPoll()}catch(e){msg.style.color='#ff8a8a';msg.textContent=e.message}};
  add.appendChild(inp);add.appendChild(go);body.appendChild(add);body.appendChild(msg);
  if(!this.acctOnlineServer()){const nt=this.fr&&this.fr.net,n=E('p','pf-dim','Friends here connect directly (peer to peer). Requests, invites and the online dot reach a friend while they have the game open. Friend network: '+(nt?(nt.ready?'connected':nt.err?'cannot reach the matchmaking cloud ('+nt.err+'), retrying':'connecting...'):'starting...'));body.appendChild(n)}
  const fr=this.fr;if(!fr){body.appendChild(E('p',null,'Loading...'));return}
  if(fr.incoming.length){body.appendChild(E('h4',null,'Friend requests'));for(const q of fr.incoming){const r=E('div','pf-row');r.appendChild(avatarEl(q.card&&q.card.avatar,40,q.card&&q.card.char));r.appendChild(E('b','pf-rn',q.user));
   const a=E('button','btn sm','Accept'),d=E('button','btn sm sec','Decline');a.onclick=()=>this.frRespond(q.user,true);d.onclick=()=>this.frRespond(q.user,false);r.appendChild(a);r.appendChild(d);if(this.acctFire()){const b=E('button','btn sm sec','Block');b.onclick=()=>this.frBlock(q.user,true);r.appendChild(b)}body.appendChild(r)}}
  body.appendChild(E('h4',null,'Friends ('+fr.friends.length+')'));
  if(!fr.friends.length)body.appendChild(E('p','pf-dim','No friends yet. Send a request using their exact username.'));
  const inLobby=this.lobbyActive&&this.lobby&&!this.playing;
  for(const f of fr.friends){const r=E('div','pf-row');const av=avatarEl(f.card&&f.card.avatar,40,f.card&&f.card.char);r.appendChild(av);
   const nm=E('div','pf-rn');nm.appendChild(E('b',null,f.user));const st=E('small',null,f.online?(f.status||'Online'):f.seen?'Last online '+ago(f.seen):'Offline');st.style.color=f.online?'#8aff9a':'#8a94c8';nm.appendChild(st);r.appendChild(nm);
   const v=E('button','btn sm sec','Profile');v.onclick=()=>this.viewProfile(f.user);r.appendChild(v);
   if(f.online&&f.room&&!inLobby&&!this.playing){const j=E('button','btn sm','Join');j.onclick=()=>{this.pendingJoin=f.room;this.go('online')};r.appendChild(j)}
   if(f.online&&inLobby&&f.room!==this.lobby.code){const iv=E('button','btn sm','Invite');iv.onclick=async()=>{try{await this.acctApi('POST','/api/invite',{user:f.user,room:this.lobby.code});this.toast('Invited '+f.user)}catch(e){this.toast(e.message)}};r.appendChild(iv)}
   const rm=E('button','btn sm sec','Remove');rm.onclick=()=>this.acctModal('<b style="font-size:20px">Remove friend?</b><p>They will be removed from your friends list.</p>',[['Remove','red',async()=>{try{await this.acctApi('POST','/api/friends/remove',{user:f.user});this.friendsPoll()}catch(e){this.toast(e.message)}}],['Keep','sec',null]]);r.appendChild(rm);body.appendChild(r)}
  if(this.acctFire()){   // v94: people from your parties, and the block list
   const known=new Set([this.acct.user,...fr.friends.map(f=>f.user),...fr.outgoing,...fr.incoming.map(f=>f.user),...(fr.blocked||[])].map(x=>x.toLowerCase())),rc=recent().filter(r=>!known.has(r.u.toLowerCase())).slice(0,8);
   if(rc.length){body.appendChild(E('h4',null,'Recently played with'));for(const r of rc){const w=E('div','pf-row');w.appendChild(avatarEl({k:'char',v:r.c},36,r.c));const nm=E('div','pf-rn');nm.appendChild(E('b',null,r.u));nm.appendChild(E('small',null,ago(r.t)));w.appendChild(nm);
     const ad=E('button','btn sm','Add friend'),bl=E('button','btn sm sec','Block');ad.onclick=()=>this.frAdd(r.u);bl.onclick=()=>this.frBlock(r.u,true);w.appendChild(ad);w.appendChild(bl);body.appendChild(w)}}
   if((fr.blocked||[]).length){body.appendChild(E('h4',null,'Blocked players'));for(const u of fr.blocked){const w=E('div','pf-row');w.appendChild(E('b','pf-rn',u));const ub=E('button','btn sm sec','Unblock');ub.onclick=()=>this.frBlock(u,false);w.appendChild(ub);body.appendChild(w)}}}
  if(fr.outgoing.length){body.appendChild(E('h4',null,'Waiting for a reply'));body.appendChild(E('p','pf-dim',fr.outgoing.join(', ')))}},
 async frAdd(user){try{const r=await this.acctApi('POST','/api/friends/request',{user});this.toast(r.state==='friends'?'You are now friends with '+user:'Friend request sent to '+user);this.friendsPoll();return true}catch(e){this.toast(e.message);return false}},
 async frBlock(user,on){try{await this.acctApi('POST','/api/block',{user,on});this.toast(on?user+' is blocked: no more requests or invites from them':user+' is unblocked');this.friendsPoll()}catch(e){this.toast(e.message)}},
 // remember the accounts you were in a party with (kept on this device)
 noteRecent(players){const me=(this.acct&&this.acct.user||'').toLowerCase(),now=Date.now(),l=(players||[]).filter(q=>q.u&&/^[A-Za-z0-9_-]{3,20}$/.test(q.u)&&q.u.toLowerCase()!==me).map(q=>({u:q.u,c:/^[a-z0-9_]{2,40}$/.test(q.char)?q.char:'coolguy15',t:now}));
  if(!l.length)return;const ids=new Set(l.map(q=>q.u.toLowerCase()));try{localStorage.setItem(RKEY,JSON.stringify([...l,...recent().filter(q=>!ids.has(String(q.u).toLowerCase()))].slice(0,20)))}catch(e){}},
 async frRespond(user,accept){try{await this.acctApi('POST','/api/friends/respond',{user,accept});this.friendsPoll()}catch(e){this.toast(e.message)}},
 async viewProfile(user){
  try{const r=await this.acctApi('GET','/api/profile?user='+encodeURIComponent(user));const p=r.profile,c=p.card||{},S=c.stats||{};
   const m=this.acctModal('<div id="vpBox"></div>',[...(r.self?[]:r.friend?[]:[[r.pending?'Request sent':'Add friend','',async()=>{if(r.pending)return;try{await this.acctApi('POST','/api/friends/request',{user:p.user});this.toast('Request sent');this.friendsPoll()}catch(e){this.toast(e.message)}}]]),['Close','sec',null]]);
   const b=m.querySelector('#vpBox'),row=E('div');row.style.cssText='display:flex;gap:14px;align-items:center';if(c.banner){b.style.cssText='background:linear-gradient(135deg,'+c.banner+'66,transparent);padding:8px;border-radius:8px'}row.appendChild(avatarEl(c.avatar,84,c.char));
   const t=E('div');t.appendChild(E('div',null,p.user)).style.cssText='font:900 24px Arial;';t.appendChild(E('div',null,r.friend||r.self?(p.online?(p.status||'Online'):'Offline'):'')).style.opacity='.7';row.appendChild(t);b.appendChild(row);
   if(c.title){const tt=E('div','pf-title',c.title);b.appendChild(tt)}const d=E('p',null,c.desc||'No description.');d.style.cssText='margin:12px 0;opacity:.9';b.appendChild(d);
   const g=E('div','pf-stats');for(const[v,l]of[[S.matches||0,'Matches'],[S.wins||0,'Wins'],[S.top10||0,'Top 10'],[S.kills||0,'Kills'],[winRate(S),'Win rate'],[S.best?'#'+S.best:'-','Best place'],[fmtT(S.secs),'Time played']]){const q=E('div','pf-st');q.appendChild(E('b',null,String(v)));q.appendChild(E('span',null,l));g.appendChild(q)}b.appendChild(g);{const bg=badgeRow(S);if(bg.children.length)b.appendChild(bg)}}
  catch(e){this.toast(e.message)}},
 // "Invite friends" button in the party lobby
 inviteFriends(){
  if(!this.acct||!this.acct.token){this.toast('Log in on the Profile tab to invite friends');return}
  const L=this.lobby;if(!L)return;const fr=this.fr?this.fr.friends.filter(f=>f.online&&f.room!==L.code):[];
  const m=this.acctModal('<b style="font-size:22px">Invite friends</b><div id="ivList" style="margin-top:10px"></div>',[['Close','sec',null]]);const list=m.querySelector('#ivList');
  if(!fr.length)list.appendChild(E('p','pf-dim','None of your friends are online right now. You can also share the invite link.'));
  for(const f of fr){const r=E('div','pf-row');r.appendChild(avatarEl(f.card&&f.card.avatar,36,f.card&&f.card.char));r.appendChild(E('b','pf-rn',f.user));const b=E('button','btn sm','Invite');b.onclick=async()=>{b.disabled=true;try{await this.acctApi('POST','/api/invite',{user:f.user,room:L.code});b.textContent='Sent'}catch(e){b.textContent='Failed';this.toast(e.message)}};r.appendChild(b);list.appendChild(r)}}
};
