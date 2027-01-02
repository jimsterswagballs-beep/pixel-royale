// v121: a party no longer has a room of its own. It stands on the dock in the main lobby: everybody who joins runs down from the beach to a place beside you,
// with their name over their head, and the menu keeps to the edges. The rest of the menus (shop, locker, quests) stay open to you while you are in a party.
//  PartyDock  the 3D half: the landing stage, the people on it, the camera that frames them between the panels
//  partyMethods  the app half: the panels, the name tags, the chat, what goes over the network
import * as THREE from 'three';
import {Actor,put} from './cutset.js';
import {artKey,IMG,makeWeaponModel} from './shared.js';
import {CHARS} from './data.js';
import {GM,MODES} from './teams.js';
const $=id=>document.getElementById(id),R=Math.random,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),E=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const TOP=1.10,STEP=1.45,GAP=2.35,ZF=8.1,ZB=5.75;
const ICO={crown:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 18h18l1.5-11-6 4.2L12 4 7.500 11.200 1.500 7z"/></svg>',tick:'<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M4 13l5 5L20 6"/></svg>',chat:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 4h18v13H10l-5 4v-4H3z"/></svg>',copy:'<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round" d="M8 8h12v12H8zM16 8V4H4v12h4"/></svg>'};
export class PartyDock{
 constructor(S){this.S=S;this.game=S.game;this.m=new Map();this.v={x:0,w:4,h:3,cx:.5,cy:.55};this.box=null;this.bt=0;this.tm=0;
  const g=this.g=new THREE.Group(),L=(c,e)=>new THREE.MeshLambertMaterial({color:c,emissive:e||'#000'}),WC=['#a9784c','#996a41','#b98a5a'],W=WC.map(c=>L(c)),d=L('#5f4128'),B=(x,y,z)=>new THREE.BoxGeometry(x,y,z),C=(a,b,h,n=10)=>new THREE.CylinderGeometry(a,b,h,n);S.g.add(g);
  // the landing stage at the end of the dock, with a step for the back row
  for(let i=0;i<24;i++)put(g,B(.60,.16,5.5+(i%3)*.07),W[(i*7)%3],-7.18+i*.625,1.02,6.95);for(const z of[4.5,6.9,9.3])put(g,B(15,.24,.22),d,0,.84,z);
  for(const x of[-7.1,-3.6,0,3.6,7.1])for(const z of[4.6,9.3])put(g,C(.17,.21,5),d,x,-1.5,z);
  for(let i=0;i<17;i++)put(g,B(.62,.14,1.75),W[(i*5+1)%3],-5.12+i*.64,TOP+STEP-.07,5.62);this.st=[];for(let i=0;i<4;i++)put(g,B(10.9,.27,.1),W[i%3],0,TOP+.22+i*.34,6.44);for(const x of[-5.45,-1.8,1.8,5.45]){put(g,B(.16,STEP-.1,.16),d,x,TOP+STEP/2-.05,6.36);put(g,B(.16,STEP-.1,.16),d,x,TOP+STEP/2-.05,4.9)}
  this.bulb=new THREE.MeshBasicMaterial({color:'#ffe2a0'});this.bulbs=[];
  for(const x of[-7.1,7.1])for(const z of[4.6,9.3]){put(g,C(.13,.15,1.3),d,x,1.6,z);put(g,C(.18,.18,.1),L('#efe6d2'),x,2.28,z)}
  // lights on a string over the back
  for(const x of[-6.4,6.4])put(g,C(.07,.09,5.4,8),d,x,TOP+2.7,4.55);
  for(let i=0;i<=22;i++){const u=i/22,x=-6.4+u*12.8,y=TOP+5.2-Math.sin(u*Math.PI)*.95;if(i<22){const u2=(i+1)/22,x2=-6.4+u2*12.8,y2=TOP+5.2-Math.sin(u2*Math.PI)*.95,w=put(g,B(Math.hypot(x2-x,y2-y)+.02,.03,.03),d,(x+x2)/2,(y+y2)/2,4.55);w.rotation.z=Math.atan2(y2-y,x2-x)}if(i%2){const b=put(g,new THREE.SphereGeometry(.095,8,6),new THREE.MeshBasicMaterial({color:'#ffe2a0'}),x,y-.14,4.55);this.bulbs.push(b)}}
  this.rings=[0,1].map(()=>{const r=put(g,new THREE.RingGeometry(.62,.74,28,1,0,6.283),new THREE.MeshBasicMaterial({color:'#ffd84a',transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide}),0,TOP+.02,ZF,-Math.PI/2);r.visible=false;return r});
  this.li=new THREE.PointLight('#ffcf8a',0,20,1.4);this.li.position.set(0,4.6,7.6);   // not in the scene: the lamp of the dock shines for it (lobbyscene.js)
  g.visible=false;
  // a mode can have a stage of another colour (wood: three colours, beam: the posts)
  this.paint=M=>{const w=M.wood||WC;W.forEach((m,i)=>m.color.set(w[i]));d.color.set(M.beam||'#5f4128')};this.paint(S.M||{})}
 // who stands where. You are always in front, near the middle; five or more people use the step as well
 places(n){const out=[],f=n>4?Math.ceil(n/2):n,b=n-f,row=(k,z,y)=>{const o=[];for(let i=0;i<k;i++)o.push([(i-(k-1)/2)*GAP,z,y]);return o.sort((a,c)=>Math.abs(a[0])-Math.abs(c[0])||a[0]-c[0])};const o=b&&f===b?GAP/4:0;out.push(...row(f,ZF,TOP).map(q=>[q[0]-o,q[1],q[2]]));if(b)out.push(...row(b,ZB,TOP+STEP).map(q=>[q[0]+o,q[1],q[2]]));return out}
 sync(){const A=this.game.app,L=A.lobby,me=A.pdMe(),P=[...L.players].sort((a,b)=>(b.pid===me)-(a.pid===me)),free=P.length<8?(P.length===1?2:1):0,spots=this.places(Math.min(8,P.length+free));this.spots=spots;this.n=P.length;const seen=new Set();
  P.forEach((p,i)=>{seen.add(p.pid);let q=this.m.get(p.pid);const key=artKey(CHARS.some(c=>c.id===p.char)?p.char:'coolguy15',p.cos||{}),s=spots[i];
   if(!q){q={pid:p.pid,x:s[0],z:s[1],y:s[2],st:'idle',t:0,ph:R()*9,hop:9};this.m.set(p.pid,q);if(p.pid!==me&&this.live){q.st='in';q.t=0;q.x=(R()-.5)*1.5;q.z=-9;q.y=TOP}}
   if(q.st==='out'){q.st='idle'}
   if(q.key!==key){const was=!!q.a;if(q.a)this.kill(q.a);q.key=key;q.a=new Actor(this.game.scene,key,1.28);if(was){q.a.kick(-5);this.puff(q)}
    // what a match starts with, in everybody's hand. Many people: only yours, to keep it light
    const M=this.S.M,h=M?(typeof M.hold==='function'?M.hold():M.hold):0;if(h>=0&&(p.pid===me||P.length<5))try{const w=makeWeaponModel(h,2);w.scale.setScalar(1.35);w.rotation.y=-Math.PI/2;q.arm=new THREE.Group();q.arm.position.set(.52,.72,.14);q.arm.add(w);q.a.p.add(q.arm)}catch(e){q.arm=null}else q.arm=null}
   if(p.ready&&!q.ready&&this.live){q.hop=0;this.spark(q,'#7dff8a')}q.ready=!!p.ready;q.p=p;q.tx=s[0];q.tz=s[1];q.ty=s[2]});
  for(const q of this.m.values())if(!seen.has(q.pid)&&q.st!=='out'){q.st='out';q.t=0;q.sx=q.x;q.sz=q.z;q.sy=q.y}
  this.free=spots.slice(P.length);this.live=true;this.gm=this.S.gm;this.rings.forEach((r,i)=>{const s=this.free[i];r.visible=!!s;if(s)r.position.set(s[0],s[2]+.02,s[1])})}
 kill(a){a.free()}
 puff(q){const h=this.S.at(q.x,q.y+.8,q.z);for(let i=0;i<14;i++)this.game.fx.puff(h.x+(R()-.5),h.y+R()*1.4,h.z+(R()-.5),(R()-.5)*3,1+R()*2,(R()-.5)*3,'#ffffff',.6,.6,1.4,.7,0,.9)}
 spark(q,c){const h=this.S.at(q.x,q.y+1.6,q.z);this.game.fx.burst(h.x,h.y,h.z,22,6,c,.8,7)}
 clear(){for(const q of this.m.values())if(q.a)this.kill(q.a);this.m.clear();this.live=false}
 show(v){this.on=v;this.g.visible=v;if(!v){this.li.intensity=0;for(const q of this.m.values())if(q.a){q.a.on=q.a.g.visible=q.a.sh.visible=false}const c=this.game.camera;if(c.view&&c.view.enabled){c.clearViewOffset();c.updateProjectionMatrix()}}}
 hop(pid){const q=this.m.get(pid);if(q&&q.hop>.6){q.hop=0;q.a&&q.a.kick(-6);return true}return false}
 // the part of the screen no panel covers, 0 to 1
 free2(){const w=innerWidth,h=innerHeight,k=(()=>{const r=$('ui')&&$('ui').getBoundingClientRect();return r&&r.width>10?w/r.width:1})(),rc=s=>{const e=document.querySelector(s);if(!e||!e.offsetWidth)return null;const r=e.getBoundingClientRect();return{l:r.left*k/w,r:r.right*k/w,t:r.top*k/h,b:r.bottom*k/h}},nav=rc('#nav.show'),code=rc('.pd-code'),chat=rc('.pd-chat'),go=rc('.pd-go');let l=.012,r=.988,t=nav?nav.b:.02,b=.985;if(this.game.app.screen!=='lobby')return{l,r,t,b};
  if(go){if(go.r-go.l>.6)b=Math.min(b,go.t);else r=Math.min(r,go.l-.008)}if(chat&&!chat.none){if(chat.r-chat.l>.6)b=Math.min(b,chat.t);else if(chat.b-chat.t>.2)l=Math.max(l,chat.r+.008)}if(code&&(code.r>l+.03||code.r-code.l>.6))t=Math.max(t,code.b);return{l,r,t,b}}
 frame(dt,lit,n){
  const S=this.S,g=this.game,c=g.camera,t=S.t;if((this.tm-=dt)<0||!this.box){this.tm=.4;this.box=this.free2()}
  const w=innerWidth,h=innerHeight,F=this.box,sw=Math.max(.15,F.r-F.l),sh=Math.max(.2,F.b-F.t),two=(this.spots||[]).some(s=>s[2]>TOP+.1),k=this.spots?Math.max(1,...[ZF,ZB].map(z=>this.spots.filter(s=>s[1]===z).length)):1;
  // how big the group is, tags included, and how many pixels a metre may have
  const gw=k*GAP+(two?1.1:.5),gh=(two?6.0:3.75)+.25,ppu=Math.min(sw*w/gw,sh*h/gh,h*.62/3.2),v=this.v,q=Math.min(1,dt*3.2),first=!this.set2;const to=(a,b)=>first?b:a+(b-a)*q;v.ppu=to(v.ppu||ppu,ppu);v.cx=to(v.cx,(F.l+F.r)/2);v.cy=to(v.cy,F.t+sh*.5);this.set2=1;
  const fov=36,D=h/(2*Math.tan(fov*Math.PI/360)*v.ppu),mid=TOP+(two?2.05:1.72),px=S.px,py=S.py,a=-.16+px*.05+Math.sin(t*.21)*.012,P=S.at(Math.sin(a)*D,mid+D*.075-py*.12+Math.sin(t*.33)*.04,ZF+Math.cos(a)*D),T=S.at(0,mid,ZF);
  c.position.copy(P);c.up.set(0,1,0);c.lookAt(T);c.fov=fov;c.setViewOffset(w,h,w/2-v.cx*w,h/2-v.cy*h,w,h);c.updateProjectionMatrix();c.updateMatrixWorld();
  for(const q of [...this.m.values()]){q.t+=dt;q.hop+=dt;const A=q.a;let y=0;A.off&&(A.on=true);A.sy=A.sx=1;A.rz=0;A.py=0;let vis=true,run=0;
   if(q.st==='in'){const u=clamp(q.t/1.7,0,1),z0=-9,e=1-Math.pow(1-u,1.7);q.z=z0+(q.tz-z0)*e;q.x=q.x+(q.tx*Math.max(0,(e-.55)/.45)+(1-Math.max(0,(e-.55)/.45))*.2-q.x)*Math.min(1,dt*8);q.y=TOP+(q.ty-TOP)*clamp((e-.8)/.15,0,1);run=1;if(R()<dt*20){const p=S.at(q.x,TOP+.1,q.z);g.fx.puff(p.x,p.y,p.z,0,.6,0,'#e8d8b8',.5,.3,.8,.35,0,1)}if(u>=1){q.st='idle';q.hop=0;q.x=q.tx;this.spark(q,'#ffd84a');g.audio.play('pick',null,.5)}}
   else if(q.st==='out'){const u=q.t/.9;if(u>=1){const p=S.at(q.x,0,q.z);for(let i=0;i<26;i++)g.fx.emit(p.x,.2,p.z,(R()-.5)*4,4+R()*5,(R()-.5)*4,'#dff6ff',1,12,.2,0,.1,1);g.fx.ring(p,2,'#dff4ff',.8);g.audio.play('splash',null,.5);this.kill(q.a);this.m.delete(q.pid);continue}q.x=q.sx+(q.sx>=0?1:-1)*u*1.2;q.z=q.sz+u*4.2;y=Math.sin(u*Math.PI*.8)*1.7-u*u*1.2;A.rz=u*2.4*(q.sx>=0?-1:1)}
   else{const dx=q.tx-q.x,dz=q.tz-q.z,d=Math.hypot(dx,dz);if(d>.04){const s=Math.min(d,Math.max(.6,d*4)*dt);q.x+=dx/d*s;q.z+=dz/d*s;if(d>.25)run=.7}q.y+=(q.ty-q.y)*Math.min(1,dt*7);if(q.hop<.62)y=Math.sin(q.hop/.62*Math.PI)*1.0;else if(q.hop<.62+dt*1.5)A.kick(5);
    // people who are ready cannot stand still
    if(q.ready&&q.hop>.7&&!run)y+=Math.abs(Math.sin(t*5.2+q.ph))*.16}
   const p=S.at(q.x,q.y+y,q.z);A.at(p.x,p.y,p.z);A.ground=q.st==='out'?null:p.y-y;if(run)A.run(t+q.ph,1,run);else if(q.st!=='out')A.idle(t+q.ph);A.view('front',q.st==='in'&&q.t<1?1:1);if(q.arm)q.arm.rotation.z=.22+.04*Math.sin(t*2.2+q.ph);A.step(dt,c,lit);void vis}
  this.bulbs.forEach((b,i)=>b.material.color.setHSL(.11+.02*Math.sin(t*2+i),1,(.62+.12*Math.sin(t*3.1+i*1.7))*(n>.2?1.1:1)));this.li.intensity=n*46;this.rings.forEach((r,i)=>{if(r.visible){r.material.opacity=.35+.25*Math.sin(t*3+i);r.scale.setScalar(1+.05*Math.sin(t*3+i))}});
  this.two=two;this.tags(c)}
 // the names over the heads. Per cent of the page, so interface scaling does not move them
 tags(c){const A=this.game.app,box=$('pdTags');if(!box||A.screen!=='lobby')return;const V=this._v||(this._v=new THREE.Vector3());
  const set=(el,x,y,z)=>{V.copy(this.S.at(x,y,z)).project(c);el.style.left=((V.x+1)*50).toFixed(2)+'%';el.style.top=((1-V.y)*50).toFixed(2)+'%';el.style.visibility=V.z<1?'visible':'hidden'};
  for(const el of box.children){if(el.dataset.f!==undefined){const s=this.free&&this.free[+el.dataset.f];if(s)set(el,s[0],s[2]+1.15,s[1]);continue}const q=this.m.get(el.dataset.p);if(!q||!q.a||q.st==='out'){el.style.visibility='hidden';continue}const P=q.a.g.position,l=this._l||(this._l=new THREE.Vector3());l.copy(P);this.S.g.worldToLocal(l);const low=this.two&&q.ty<TOP+.1;el.classList.toggle('low',!!low);set(el,l.x,low?q.y-.08:l.y+2.62,l.z)}const u=(this.v.ppu||60);box.style.setProperty('--ch',Math.round(u*2.7)+'px');box.style.setProperty('--tw',Math.round(clamp(u*2.25,84,170))+'px')}
}
const CSS=`
#lobby{display:none;position:absolute;inset:0;overflow:hidden;padding:0;pointer-events:none;background:linear-gradient(0deg,rgba(3,14,38,.62) 0,rgba(3,14,38,0) 36%)}#lobby.show{display:block}#lobby>*{pointer-events:auto}
#pdTags{position:absolute;inset:0;pointer-events:none!important;z-index:1}
.pd-t{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;max-width:var(--tw,150px)}#navTabs.inp [data-go=online]{display:none}
.pd-n{pointer-events:auto;display:flex;align-items:center;gap:6px;max-width:100%;min-height:32px;box-sizing:border-box;padding:5px 11px;border:0;border-radius:10px;background:rgba(6,18,52,.80);color:#fff;font:750 14px/1.2 var(--txt);cursor:pointer}.pd-n:hover{background:rgba(14,40,104,.95)}.pd-n span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pd-n svg{width:15px;height:15px;flex:none}.pd-t.host .pd-n svg{color:#ffd84a}.pd-t.rdy .pd-n{box-shadow:inset 0 0 0 2px #59e07a}.pd-t.rdy .pd-n svg{color:#59e07a}.pd-t.me .pd-n{background:#fff;color:#0a1640}.pd-t.me.host .pd-n svg{color:#c98a00}.pd-t.me.rdy .pd-n svg{color:#1a9a45}
.pd-say{position:relative;background:#fff;color:#10183a;border-radius:12px;padding:7px 11px;font:650 14px/1.3 var(--txt);max-width:190px;width:max-content;overflow-wrap:anywhere;text-align:center;animation:pdS .18s ease-out}.pd-say::after{content:'';position:absolute;left:50%;bottom:-6px;width:12px;height:12px;background:#fff;transform:translateX(-50%) rotate(45deg)}@keyframes pdS{from{opacity:0;transform:scale(.7)}}
.pd-t.low{transform:translate(-50%,0)}.pd-t.low .pd-say{position:absolute;bottom:calc(100% + var(--ch,120px))}
.pd-f{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;width:52px;height:52px;border-radius:50%;border:2.5px dashed rgba(255,255,255,.75);background:rgba(6,18,52,.55);color:#fff;font:700 28px/1 var(--txt);cursor:pointer;padding:0 0 3px}.pd-f:hover{background:rgba(14,40,104,.95)}
.pd-card{position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%);width:min(300px,88vw);box-sizing:border-box;background:rgba(9,17,52,.97);border-radius:16px;padding:16px;display:none;flex-direction:column;gap:8px;color:#fff;box-shadow:0 20px 60px rgba(0,0,0,.5)}.pd-card.on{display:flex}.pd-card h3{margin:0 0 2px!important;text-align:center}.pd-card p{margin:0 0 6px;text-align:center;color:#a9b9ea;font-size:14px}
.pd-shade{position:absolute;inset:0;z-index:3;display:none}.pd-shade.on{display:block}
.pd-code{position:absolute;z-index:2;left:28px;top:92px;width:326px;box-sizing:border-box;display:grid;grid-template-columns:1fr auto;gap:8px}
.pd-code #lbCode{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:54px;border:0;border-radius:12px;background:rgba(6,18,52,.80);color:#fff;padding:0 16px;font:650 14px var(--txt);cursor:pointer}.pd-code #lbCode b{font:850 25px/1 var(--txt);letter-spacing:3px;color:#ffd84a}.pd-code #lbCode svg{width:18px;height:18px;opacity:.8}.pd-code .lx-b{min-height:44px}
.pd-chat{position:absolute;z-index:2;left:28px;bottom:28px;width:326px;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;background:rgba(6,18,52,.72);border-radius:14px;padding:12px}.pd-chat .pl-clog{height:clamp(90px,calc(24*var(--vh)),210px);background:none;border:0;padding:0;border-radius:0;font-size:14px;overflow-y:auto}.pd-chat .pl-cq{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap}.pd-chat .pl-q{flex:none;min-height:34px;border:0;border-radius:9px;background:rgba(255,255,255,.12);color:#fff;font:650 13px var(--txt);padding:0 11px;cursor:pointer}.pd-chat .pl-cin{display:flex;gap:6px}.pd-chat .pl-cin input{flex:1;min-width:0;height:42px;box-sizing:border-box;font-size:16px!important}.pd-chat .pl-cin button{min-height:42px;border:0;border-radius:9px;background:#ffd21f;color:#1b1503;font:800 14px var(--txt);padding:0 14px;cursor:pointer}
.pd-cb{display:none!important;position:relative}.pd-cb svg{width:18px;height:18px}.pd-cb em{position:absolute;right:-5px;top:-6px;min-width:19px;height:19px;box-sizing:border-box;padding:0 5px;border-radius:10px;background:#ff3f55;font:800 12px/19px var(--txt);color:#fff}.pd-cb em:empty{display:none}
.pd-go{z-index:2}.pd-go .lx-play{font-size:clamp(28px,calc(5.4*var(--vh)),44px)!important}.pd-go .lx-play.on{background:#59e07a!important;box-shadow:0 6px 0 #1f8a3c!important}.pd-st{margin:0;color:#e6efff;font:650 14px/1.3 var(--txt);text-align:center;text-shadow:0 1px 6px rgba(0,10,40,.8);min-height:18px}
#lobby .lx-mode{display:grid;grid-template-columns:1fr auto;align-items:center;text-align:left;width:100%;gap:0 12px;padding:14px 18px;border-radius:12px;border:1.5px solid rgba(255,255,255,.34);background:rgba(4,20,52,.72);color:#fff;cursor:pointer}#lobby .lx-mode .k{display:none}#lobby .lx-mode b{font-size:20px;font-weight:800}#lobby .lx-mode small{font-size:14px;color:#ffd84a;font-weight:700;opacity:1}#lobby.guest .lx-mode small{visibility:hidden}
#lobby .lx-set *{min-width:0;box-sizing:border-box}.lx-b:disabled{cursor:default;opacity:.85}
.lx-fr{display:none;flex-direction:column;gap:10px;padding:16px;border-radius:14px;background:rgba(4,20,52,.95);box-shadow:inset 0 0 0 1.5px rgba(150,190,255,.25)}.lx-fr.on{display:flex}.lx-fr .r{display:flex;gap:8px}.lx-fr input{flex:1;min-width:0;height:46px;box-sizing:border-box;border:0;border-radius:10px;background:rgba(2,8,30,.8);box-shadow:inset 0 0 0 1.5px rgba(150,190,255,.25);color:#fff;font:800 20px var(--txt);letter-spacing:4px;text-transform:uppercase;text-align:center}.lx-fr button{min-height:46px}.lx-fr .err{min-height:0;margin:0;font-size:14px}.lx-fr .err:empty{display:none}
@media(max-height:640px){.pd-code{left:18px;top:74px;width:280px}.pd-chat{left:18px;bottom:18px;width:280px;padding:10px}.pd-chat .pl-clog{height:calc(100*var(--vh) - 380px);min-height:60px}#lobby .lx-mode{padding:9px 14px}}
@media(max-height:520px),(max-width:760px){.pd-code{left:12px;right:auto;top:60px;width:auto;display:flex}.pd-code #lbCode{min-height:42px;padding:0 12px}.pd-code #lbCode span{display:none}.pd-code #lbCode b{font-size:19px;letter-spacing:2px}.pd-code .lx-b{min-height:42px;padding:0 13px;font-size:14px}.pd-cb{display:flex!important}.pd-chat{display:none;left:12px;top:110px;bottom:12px;width:300px;z-index:3;background:rgba(6,18,52,.95)}#lobby.chat .pd-chat{display:flex}.pd-chat .pl-clog{flex:1;height:auto;min-height:40px}.pd-n{font-size:12.5px;padding:4px 8px;min-height:28px}.pd-f{width:46px;height:46px}}
@media(max-width:760px) and (min-aspect-ratio:1/1){.pd-chat{top:60px}}
@media(max-width:640px){.pd-code{right:12px;top:70px}.pd-code #lbCode{flex:1}.pd-chat{right:12px;width:auto;top:124px;bottom:auto;height:calc(46*var(--vh))}.pd-n{font-size:12px}#lobby{background:linear-gradient(0deg,rgba(3,14,38,.86) 0,rgba(3,14,38,.5) 34%,rgba(3,14,38,0) 56%)}}
@media(prefers-reduced-motion:reduce){.pd-say{animation:none}}`;
{const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s)}
export const partyMethods={
 pdMe(){const L=this.lobby;return L?(L.host?'host':(this.net&&this.net.myPeer||L.myPid)):''},
 pdMine(){const m=this.pdMe();return this.lobby&&this.lobby.players.find(p=>p.pid===m)},
 inParty(){return!!(this.lobbyActive&&this.lobby)},
 buildLobby(){
  const p=$('lobby'),B=(id,c,t)=>`<button class="${c}" id="${id}">${t}</button>`;
  p.innerHTML=`<div id="pdTags"></div><div class="pd-code"><button id="lbCode" aria-label="Copy the party code"><span>Party code</span><b></b>${ICO.copy}</button>${B('lbFriends','lx-b','Invite friends')}${B('lbInvite','lx-b','Share link')}<button class="lx-b pd-cb" id="lbChatB" aria-label="Chat">${ICO.chat}<em></em></button></div>
  <div class="pd-chat"><div class="pl-clog" id="lbLog"></div><div class="pl-cq" id="lbQuick"></div><div class="pl-cin"><input type="text" id="lbMsg" maxlength="120" placeholder="Say something" autocomplete="off"><button id="lbSend">Send</button></div></div>
  <div class="lx-go pd-go"><div class="lx-set" id="lbSet"><div class="sl-f"><div class="sl-lab"><span>Bots</span><b id="lbBotN">0</b></div><input type="range" id="lbBots" min="0" max="75" value="0"></div><div class="sl-f"><div class="sl-lab"><span>Bot difficulty</span></div><div class="sl-chips" id="lbDiff"></div></div></div>
   <div class="lx-two">${B('lbLeave','lx-b','Leave party')}${B('lbOpt','lx-b','')}</div><button class="lx-mode gm-open" id="lbGm"></button><p class="pd-st" id="lbInfo"></p><button class="lx-play" id="lbPlay">Play</button></div>
  <div class="pd-shade" id="pdShade"></div><div class="pd-card" id="pdCard"></div>`;
  const on=(id,f)=>{$(id).onclick=e=>{this.sfx('ui');f(e)}};
  on('lbLeave',()=>this.leaveLobby());on('lbCode',()=>{this.copy(this.lobby.code);this.toast('Party code copied')});on('lbFriends',()=>this.inviteFriends());on('lbInvite',()=>this.lobbyShare());on('lbGm',()=>{if(this.lobby.host)this.openGamemodes('party');else this.toast('The host picks the mode')});on('pdShade',()=>this.pdCard());
  on('lbOpt',()=>{if(!this.lobby.host)return;$('lbSet').classList.toggle('on');$('lbOpt').classList.toggle('on',$('lbSet').classList.contains('on'));this.pdMeasure()});on('lbChatB',()=>{p.classList.toggle('chat');this.pdUn=0;$('lbChatB').querySelector('em').textContent='';this.lobbyChatPaint(true)});
  $('lbBots').oninput=e=>{this.lobby.bots=+e.target.value;this.lobbyUpdate()};
  for(const d of['Easy','Normal','Hard']){const c=E('span','chip',d);c.onclick=()=>{this.sfx('ui');this.lobby.diff=d;this.lobbyUpdate()};$('lbDiff').appendChild(c)}
  $('lbPlay').onclick=()=>{const L=this.lobby;if(!L)return;if(L.host){this.hostStart();return}this.sfx('ui');this.pdReady()};
  const msg=$('lbMsg'),send=()=>{const t=msg.value.trim();if(t){this.lobbyChatSend(t);msg.value=''}};$('lbSend').onclick=send;msg.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')send()};msg.onkeyup=msg.onkeypress=e=>e.stopPropagation();
  for(const q of['Give me a sec',"Let's go!",'GG','Hi!']){const b=E('button','pl-q',q);b.onclick=()=>this.lobbyChatSend(q);$('lbQuick').appendChild(b)}
  addEventListener('resize',()=>this.pdMeasure());setInterval(()=>{if(this.inParty()&&!this.playing)this.pdSync()},1500)},
 pdMeasure(){const D=this.game.lobby3d&&this.game.lobby3d.party;if(D)D.tm=0},
 pdReady(v){const me=this.pdMine();if(!me||!this.net||this.lobby.host)return;me.ready=v===undefined?!me.ready:v;this.net.toHost({t:'ready',v:me.ready});this.lobbyUpdate()},
 // you changed your hero or your outfit somewhere in the menus: the others see it
 pdSync(){const L=this.lobby,me=this.pdMine();if(!L||!me||!this.net)return;const s=JSON.stringify([this.profile.char,this.cos]);if(this._pdS===s&&L===this._pdL)return;const first=this._pdL!==L;this._pdS=s;this._pdL=L;if(first&&JSON.stringify([me.char,me.cos])===s)return;me.char=this.profile.char;me.cos=this.cos;if(!L.host)this.net.toHost({t:'setchar',char:me.char,cos:me.cos});this.lobbyUpdate()},
 enter_lobby(){$('lbSet').classList.remove('on');$('lbOpt').classList.remove('on');$('lobby').classList.remove('chat');this.pdUn=0;this.pdCard();this.pdSync();this.lobbyUpdate();this.lobbyChatPaint(true)},
 lobbyCast(){const L=this.lobby;if(L&&L.host&&this.net&&!this.playing)this.net.broadcast({t:'lobby',ver:this.mapVer,players:L.players,bots:L.bots,diff:L.diff,mode:L.mode,gm:L.gm,run:L.bzRun,fill:L.fill})},
 // quiet: only the picture changed (a friend request, say), nothing to tell the others
 lobbyUpdate(quiet){
  const L=this.lobby;if(!L)return;if(!quiet)this.lobbyCast();if(this.playing)return;const S=this.game.lobby3d;if(S&&S.party)S.party.sync();if(this.screen!=='lobby')return;
  $('lobby').classList.toggle('guest',!L.host);$('lbCode').querySelector('b').textContent=L.code;$('lbBots').value=L.bots;$('lbBotN').textContent=L.bots;this.refreshChips($('lbDiff'),L.diff);
  this.gmSummary('lbGm',L.mode,L.gm);const o=$('lbOpt');o.textContent=L.bots?L.bots+(L.bots===1?' bot':' bots')+' · '+L.diff:'No bots';o.disabled=!L.host;
  const gs=L.players.filter(p=>p.pid!=='host'),rd=gs.filter(p=>p.ready).length,me=this.pdMine(),b=$('lbPlay');b.textContent=L.host?'Play':me&&me.ready?'Ready!':'Ready up';b.classList.toggle('on',!L.host&&!!(me&&me.ready));
  $('lbInfo').textContent=L.host?(!gs.length?'Share the code and your friends appear next to you':rd===gs.length?'Everyone is ready!':rd+' of '+gs.length+' ready'):me&&me.ready?'Waiting for the host to start':'Tell the host you are ready';
  this.noteRecent(L.players);this.pdTagPaint();if($('pdCard').classList.contains('on'))this.pdCard(this._pdC)},
 pdTagPaint(){const L=this.lobby,box=$('pdTags'),my=this.pdMe(),n=L.players.length,free=n<8?(n===1?2:1):0,sig=JSON.stringify([L.players.map(p=>[p.pid,p.name,p.ready,p.cos&&p.cos.nameColor]),free,my]);if(box._s===sig)return;box._s=sig;const say=new Map([...box.querySelectorAll('.pd-say')].map(e=>[e.parentNode.dataset.p,e]));box.innerHTML='';
  for(const p of L.players){const host=p.pid==='host',w=E('div','pd-t'+(p.pid===my?' me':'')+(host?' host':p.ready?' rdy':''));w.dataset.p=p.pid;w.style.visibility='hidden';if(say.has(p.pid))w.appendChild(say.get(p.pid));const b=E('button','pd-n'),s=E('span',null,p.name);if(p.pid!==my&&/^#[0-9a-f]{3,8}$/i.test(p.cos&&p.cos.nameColor||''))s.style.color=p.cos.nameColor;if(host||p.ready)b.innerHTML=host?ICO.crown:ICO.tick;b.appendChild(s);b.setAttribute('aria-label',p.name+(host?', host':p.ready?', ready':', not ready'));b.onclick=()=>{this.sfx('ui');this.pdCard(p.pid)};w.appendChild(b);box.appendChild(w)}
  for(let i=0;i<free;i++){const b=E('button','pd-f','+');b.dataset.f=i;b.setAttribute('aria-label','Invite a friend');b.style.visibility='hidden';b.onclick=()=>{this.sfx('ui');if(this.acct&&this.acct.token)this.socOpen('friends');else this.lobbyShare()};box.appendChild(b)}},
 // tap a name: who that is and what you can do. Nothing: closes it
 pdCard(pid){const c=$('pdCard'),L=this.lobby,p=L&&pid&&L.players.find(q=>q.pid===pid);c.classList.toggle('on',!!p);$('pdShade').classList.toggle('on',!!p);this._pdC=p?pid:null;if(!p)return;const me=pid===this.pdMe(),hero=CHARS.find(q=>q.id===p.char)||CHARS[0],B=(t,k,f,keep)=>{const b=E('button',k,t);b.onclick=()=>{this.sfx('ui');if(!keep)this.pdCard();f()};c.appendChild(b)};c.innerHTML='';c.appendChild(E('h3',null,p.name));c.appendChild(E('p',null,hero.name+' · '+(pid==='host'?'Host':p.ready?'Ready':'Not ready')));
  if(me){B('Change hero','btn play sm',()=>{this.lkTab='Outfit';this.go('locker')});B('Jump','btn sm sec',()=>this.pdHop())}
  else{const f=p.u?this.frButton(p.u,'btn sm sec','Add friend'):null;if(f)c.appendChild(f);if(p.u)B('See profile','btn sm sec',()=>this.viewProfile(p.u));else c.appendChild(E('p',null,'Playing without an account'));if(L.host)B('Remove from party','btn sm red',()=>this.lobbyKick(p.pid))}
  B('Close','btn sm sec',()=>{})},
 // a jump that everybody sees
 pdHop(){const n=performance.now();if(n-(this._hp||0)<700)return;this._hp=n;this.pdHopFrom(this.pdMe());if(!this.lobby.host&&this.net)this.net.toHost({t:'hop'})},
 pdHopFrom(pid){const D=this.game.lobby3d&&this.game.lobby3d.party;if(D&&D.hop(pid)&&this.screen==='lobby')this.audio.play('jump',null,.5);if(this.lobby&&this.lobby.host&&this.net)this.net.broadcast({t:'hopm',pid})},
 pdSay(pid,text){const w=[...$('pdTags').children].find(e=>e.dataset.p===pid);if(!w||this.screen!=='lobby')return;const o=w.querySelector('.pd-say');if(o)o.remove();const s=E('div','pd-say',text.length>70?text.slice(0,68)+'…':text);w.prepend(s);setTimeout(()=>s.remove(),4200+text.length*35)},
 pdChatNew(o){if(!o.sys&&o.pid)this.pdSay(o.pid,o.text);if(!o.sys&&o.pid!==this.pdMe()&&this.screen==='lobby'&&!$('lobby').classList.contains('chat')){this.pdUn=(this.pdUn||0)+1;$('lbChatB').querySelector('em').textContent=this.pdUn}if(o.sys&&this.screen!=='lobby'&&this.inParty()&&!this.playing&&/ joined| left|ready/i.test(o.text))this.toast(o.text)},
 leaveLobby(){this.lobbyActive=false;this.socClose();this.pdCard();this.lobbyChat=[];if(this.net&&this.net.close)this.net.close();this.net=null;this.lobby=null;this._pdL=null;$('pdTags')._s='';const S=this.game.lobby3d;if(S&&S.party)S.party.clear();this.go('title')},
 // ---- the button in the main lobby: start a party, or type a code, without going anywhere
 buildFr(){const d=$('lxFr');d.innerHTML='<button class="btn play sm" id="lxHost">Create a party</button><div class="r"><input type="text" id="lxCode" maxlength="5" placeholder="CODE" autocomplete="off" aria-label="Party code"><button class="btn sm sec" id="lxJoin">Join</button></div><button class="btn sm sec" id="lxOn">Friends online</button><div class="err" id="lxErr"></div>';const nm=()=>{$('onName').value=this.profile.name},stop=()=>{if(!this.busy)return;const n=this.net;this.net=null;try{n&&n.close()}catch(e){}this.onBusy(false)};$('lxHost').onclick=()=>{this.sfx('ui');nm();stop();this.hostLobby()};$('lxJoin').onclick=()=>{this.sfx('ui');nm();stop();this.joinLobby($('lxCode').value)};$('lxCode').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')$('lxJoin').onclick()};$('lxOn').onclick=()=>{this.sfx('ui');this.go('online')};
  $('lxFrB').onclick=()=>{this.sfx('ui');$('lxSet').classList.remove('on');$('lxOpt').classList.remove('on');const v=!d.classList.contains('on');d.classList.toggle('on',v);$('lxFrB').classList.toggle('on',v)}}
};
void IMG;void GM;void MODES;
