// v129 "Pixel Panic": two of the player's own drawings.
//  foe 55 Random Kid  picks somebody, runs up and does an emote from the shop right in front of them, song included. A taunt next to him sends him away.
//  foe 56 Yee         jumps onto somebody's screen and lives there: walks along the bottom, climbs the sides, hangs from the top, sits on the panels, sleeps, falls off. More and more
//                     of them, until the round is over.
//  host: cwFoe4 · everybody: onCw4 (events 'kid' and 'yee'), cwKidTick, cwKidDraw, cwYeeTick
import * as THREE from 'three';
import {clamp,lerp} from './data.js';
import {IMG,charTex} from './shared.js';
import {EMOTE_BY} from './emote.js';
import * as M from './crewmap.js';
import KID from './foes2d/kid.png';
import YEE from './foes2d/yee.png';
const R=Math.random,TAU=Math.PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d),OY=M.OY;
export const KIDT=9,YEEMAX=8;
const KEY='rkid';IMG[KEY]={front:KID,side:KID,back:KID};
// everything you can buy, except the ones where somebody else takes his place
const NOT=['emote_forgot','emote_grand','emote_larp','bart'],SHOP=Object.values(EMOTE_BY).filter(e=>e.price&&!e.secret&&e.kind!=='video'&&!NOT.includes(e.id)).map(e=>e.id);
const CSS=`#cwYee{position:fixed;inset:0;z-index:33;pointer-events:none;overflow:hidden}#cwYee i{position:absolute;left:0;top:0;background-size:100% 100%;image-rendering:pixelated;will-change:transform}#cwYee b{position:absolute;left:0;top:0;padding:1px 9px 3px;background:#fff;color:#0c0e1c;border:3px solid #0c0e1c;font:700 clamp(14px,2.6vh,20px)/1.1 CWTape,Arial;opacity:0;white-space:nowrap}body.filming #cwYee{display:none}`;
const VW=['Behind you','In front of you','First person'];
export const crewKid={
 // ================================================================== G: behind you, in front of you, through your eyes. T is the emote key in this mode. Phones have a button for it
 cwKeys(dt){const I=this.input,mob=this.app.mobile;if(this.cwView===undefined)this.cwView=clamp(this.app.profile.cwView|0,0,2);if(mob){this.emoteInput(dt);this.cwViewBtn();return}
  if(I.pressed('emote')&&this.app.inputActive()&&!this.over&&!this.filming)this.cwViewNext();const p=I.pressed,d=I.down,m=a=>a==='emote'?'rotate':a;I.pressed=a=>p.call(I,m(a));I.down=a=>d.call(I,m(a));try{this.emoteInput(dt)}finally{I.pressed=p;I.down=d}},
 cwViewNext(){this.cwView=((this.cwView|0)+1)%3;const P=this.app.profile;P.cwView=this.cwView;try{this.app.saveProfile()}catch(e){}this.cwPop2(VW[this.cwView],'#ffffff');this.audio.play('ui',null,.6)},
 cwViewBtn(){let b=document.getElementById('cwVw');const on=!!this.cw&&!this.filming&&!this.over&&!(this.cw.draw)&&!this.cw.dl;if(!b){if(!on)return;b=document.createElement('button');b.id='cwVw';b.setAttribute('aria-label','Change the view');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="M2 7h11v10H2zM13 10l8-4v12l-8-4"/></svg>';b.style.cssText='position:fixed;z-index:34;right:max(10px,env(safe-area-inset-right));top:15.5%;width:42px;height:42px;padding:8px;border:3px solid #0c0e1c;border-radius:0;background:rgba(29,18,51,.8);color:#fff;touch-action:none';b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.cwViewNext()});document.body.appendChild(b)}b.style.display=on?'':'none'},
 // ================================================================== the host
 cwFoe4(f,e,P,l,dt,play,df){const c=this.cw,a=Math.atan2(f.x-P.x,f.z-P.z);
  if(f.k===55){if(f.st===1){f.vx=f.vz=0;const v=this.ents.get(f.vic);if(v){f.x=v.pos.x-Math.sin(v.yaw)*4;f.z=v.pos.z-Math.cos(v.yaw)*4}if(f.t>KIDT||!v||!this.cwUp(v)||!play&&f.t>1){f.st=0;f.t=0;f.cd=(6+R()*4)/df;f.nx=0}return}
   const q=f.cd<0?3:10;this.cwGo(f,P.x+Math.sin(a+.12)*q,P.z+Math.cos(a+.12)*q,f.cd<0?12:6,dt,3.5);this.cwFace(f,P.x,P.z,dt);
   if(play&&f.cd<0&&c.left>3){const v=l<7?e:f.t>7?this.cwSome(1)[0]:null;if(v&&SHOP.length){f.st=1;f.t=0;f.vic=v.id;f.nx=99;if(v.bot)v.cwBl=this.t+2.6;this.emit({k:'cw',a:'kid',i:v.id,n:R()*SHOP.length|0,s:1+(R()*1e9|0)})}}return}
  // Yee
  if(f.st===0){this.cwGo(f,P.x+Math.sin(a-.14)*6.5,P.z+Math.cos(a-.14)*6.5,6.5,dt,3);this.cwFace(f,P.x,P.z,dt);if(play&&f.cd<0){f.st=1;f.t=0}}
  else if(f.st===1){f.vx*=.85;f.vz*=.85;this.cwFace(f,P.x,P.z,dt,14);f.aux=clamp(f.t/.6,0,1);if(f.t>.7){f.st=2;f.t=0;f.aux=0;const L=this.cwSome(c.r>=6?2:1);if(this.cwFree(e)&&!e.bot&&!L.includes(e))L[0]=e;for(const v of L){if(v.bot)v.cwBl=this.t+1.6;this.emit({k:'cw',a:'yee',i:v.id})}}}
  else{f.vx=f.vz=0;f.aux=clamp(f.t/.55,0,1);if(f.t>1.3){f.st=0;f.t=0;f.aux=0;f.cd=(7+R()*4)/df;f.nx=0;const p=M.navP(Math.max(0,M.navNear(P.x+Math.sin(a+2)*9,P.z+Math.cos(a+2)*9)));f.x=p[0];f.z=p[1]}}},
 // ================================================================== what everybody hears
 onCw4(ev){if(this.onCw5(ev))return true;const c=this.cw,me=this.me,e=ev.i!==undefined?this.ents.get(ev.i):null,mine=e===me;
  if(ev.a==='kid'){if(e){this.cwKidGo(e,SHOP[(ev.n|0)%SHOP.length],ev.s);if(mine){this.cwSay('A random kid wants to show you something','#ff8a2a');this.cwZap({zo:.5})}else this.cwSay(e.name+' has an audience','#ff8a2a')}return true}
  if(ev.a==='yee'){if(mine){const n=this.cwYeeAdd();this.cwPop2(n===1?'Yee':'Yee '+n,'#9fe4f4');this.audio.play('squeak',null,.9);this.cwZap({ch:.4})}return true}
  // a taunt right next to him: he takes the hint
  if(ev.a==='ta'&&c.kids&&e)for(const[id,k]of c.kids){const v=this.ents.get(id);if(v&&this.t-k.t0>.9&&D(e.rpos.x,e.rpos.z,k.e.rpos.x,k.e.rpos.z)<5.2){this.cwKidBye(id);if(e===me)this.cwPop2('Rude','#ffd23d')}}
  if(ev.a==='st'&&(ev.s==='clear'||ev.s==='boss'))this.cwYeeGo();
  return false},
 // ================================================================== Random Kid: a real character of the game that belongs to nobody, so every emote works on him
 cwKidGo(v,id,seed){const c=this.cw;c.kids=c.kids||new Map();if(c.kids.has(v.id))this.cwKidBye(v.id);
  const V=()=>new THREE.Vector3(),e={id:900+v.id,name:'Random Kid',char:'coolguy15',cdef:v.cdef,cos:{cwk:KEY},bot:true,local:false,alive:true,hp:100,maxHp:100,sh:0,ts:0,kills:0,pos:V(),rpos:V(),vel:V(),yaw:0,pitch:0,grounded:true,drop:null,car:-1,seat:-1,hid:-1,cwV:-1,inv:[],wi:-1,cur:0,ammo:{},use:null,stun:0,slip:0,dance:0,dazed:0,eatT:0,auraT:0,buffT:0,hitT:0,shootT:0,landT:0,walkT:0,punch:0,cloakT:0,coldT:0,slowT:0,cookT:0,energyT:0,spicyT:0,panic:0,under:false,swim:false,crouch:false,sliding:false,sprinting:false,deadT:0,spawnT:0,anim:'',animT:0,animDur:0,flags:0,team:-9,kT:0,kid:1};
  for(const w of['front','side','back'])charTex(KEY,w);this.makeSprite(e);e.spr.name.position.y=2.6;const k={e,t0:this.t,v};c.kids.set(v.id,k);this.cwKidAt(k,1);const d=EMOTE_BY[id];this.applyEmote(e,id,seed);if(e.emote){e.emote.end=this.t+99;k.end=this.t+Math.max(5,Math.min(KIDT-.4,d.dur))}else k.end=this.t+5;
  const p=e.rpos;this.fx.burst(p.x,p.y+1,p.z,24,5,'#ff8a2a',.6,1);this.audio.play('popup',v===this.me?null:p,1)},
 // in front of the eyes of whoever he is after, as far as the walls allow
 cwKidAt(k,dt){const v=k.v,P=v.rpos,s=-Math.sin(v.yaw),o=-Math.cos(v.yaw);let r=this.cwView===2&&v===this.me?3.4:2.4;for(;r>1.2;r-=.4)if(M.clearLine(P.x,P.z,P.x+s*r,P.z+o*r))break;// a step to the side, or your own back would hide him
  const sd=this.cwView===2&&v===this.me?0:(k.sd||(k.sd=R()<.5?-1:1))*2.7,x0=P.x+s*r-o*sd,z0=P.z+o*r+s*sd,ok=M.clearLine(P.x,P.z,x0,z0),q=k.e,x=ok?x0:P.x+s*r,z=ok?z0:P.z+o*r,m=dt>=1?1:1-Math.exp(-7*dt);q.rpos.x=lerp(q.rpos.x,x,m);q.rpos.z=lerp(q.rpos.z,z,m);q.rpos.y=OY+.02;q.pos.copy(q.rpos);q.yaw=Math.atan2(-(P.x-q.rpos.x),-(P.z-q.rpos.z))},
 cwKidBye(id){const c=this.cw,k=c&&c.kids&&c.kids.get(id);if(!k)return;c.kids.delete(id);const e=k.e,p=e.rpos;try{this.clearEmote(e)}catch(x){}this.fx.burst(p.x,p.y+1,p.z,22,5,'#ffd0a0',.6,1);this.audio.play('popup',k.v===this.me?null:p,.7);if(e.spr){this.dynamic.remove(e.spr.group);e.spr.plane.geometry.dispose();e.spr.mat.dispose();e.spr.tex.dispose()}},
 cwKidTick(dt){const c=this.cw;if(!c.kids)return;for(const[id,k]of c.kids){if(this.t>k.end||!this.ents.get(id)||!this.cwUp(k.v)||c.st==='clear'||c.st==='boss'||this.over){this.cwKidBye(id);continue}this.cwKidAt(k,dt)}},
 cwKidDraw(dt,cam){const c=this.cw;if(c&&c.kids)for(const k of c.kids.values())try{this.updateSprite(k.e,dt,cam);const s=Math.min(1,(this.t-k.t0)*4);k.e.spr.group.scale.setScalar(1.75*(s+.3*Math.sin(s*3.14)))}catch(x){if(!k.bad){k.bad=1;console.error('kid',x)}k.end=0}},
 // ================================================================== Yee, on the glass
 cwYeeAdd(){const c=this.cw;let b=document.getElementById('cwYee');if(!b){if(!document.getElementById('cwYeeCss')){const s=document.createElement('style');s.id='cwYeeCss';s.textContent=CSS;document.head.appendChild(s)}b=document.createElement('div');b.id='cwYee';document.body.appendChild(b)}
  const L=c.yee||(c.yee=[]);if(L.length>=YEEMAX)return L.length;const el=document.createElement('i'),bb=document.createElement('b');el.style.backgroundImage=`url(${YEE})`;bb.textContent='yee';b.append(el,bb);
  L.push({el,bb,x:innerWidth*(.15+R()*.7),y:-60,vx:(R()-.5)*160,vy:0,s:'fall',t:0,n:9,d:R()<.5?1:-1,r:0,k:.85+R()*.4,say:1+R()*4,g:null});return L.length},
 // the round is over: they all jump off
 cwYeeGo(){const c=this.cw;for(const y of(c&&c.yee)||[])if(y.s!=='bye'){y.s='bye';y.t=0;y.vy=-420-R()*260;y.vx=(R()-.5)*320}},
 cwYeeOff(){document.getElementById('cwYee')?.remove();document.getElementById('cwVw')?.remove();if(this.cw)this.cw.yee=null},
 // z is half his width. In the picture he fills 85 of 100 dots across and his feet are at 76
 cwYeeTick(dt){const c=this.cw,L=c.yee;if(!L||!L.length)return;const W=innerWidth,H=innerHeight,S=clamp(H*.17,62,128);
  // things on the screen he can stand on, like windows
  if((c.yeeB=(c.yeeB||0)-dt)<0){c.yeeB=.4;c.yeeP=[];for(const q of document.querySelectorAll('#cwTop,#cwMe,#cwMap,#cwBoss,#cwFoes,.cwpop')){const r=q.getBoundingClientRect();if(r.width>40&&r.top>S*.5&&r.top<H-20)c.yeeP.push([r.left,r.right,r.top,q])}}
  const land=(y,py)=>{for(const p of c.yeeP)if(y.x>p[0]&&y.x<p[1]&&py<=p[2]+3&&y.y>=p[2])return p;return null};
  for(let i=L.length-1;i>=0;i--){const y=L[i],w=S*y.k,z=w*.42,v=(46+22*y.k)*(H/720+.45);y.t+=dt;let sx=1,sy=1,rot=0,bob=0;const go=(s,n)=>{y.s=s;y.t=0;y.n=n};
   const idle=()=>{const r=R();if(r<.44){y.d=R()<.5?1:-1;go('walk',2+R()*5)}else if(r<.60)go('sit',1.5+R()*3);else if(r<.70)go('sleep',4+R()*4);else if(r<.88){y.vy=-(330+R()*330)*(H/720+.35);y.vx=(R()-.5)*420;y.g=null;go('fall',9)}else go('spin',.9)};
   if(y.s==='fall'){const py=y.y;y.vy+=1500*(H/720+.2)*dt;y.x+=y.vx*dt;y.y+=y.vy*dt;rot=clamp(y.vx*.0016,-.5,.5);sy=1.1;sx=.93;if(y.x<z||y.x>W-z){y.x=clamp(y.x,z,W-z);if(R()<.55&&y.y>S&&y.y<H-S*.6){y.d=y.x<W/2?-1:1;go('climb',3+R()*5)}else y.vx*=-.6}const p=y.vy>0?land(y,py):null;if(p){y.y=p[2];y.g=p;y.vy=0;go('squash',.22)}else if(y.y>=H){y.y=H;y.g=null;y.vy=0;go('squash',.22)}}
   else if(y.s==='bye'){y.vy+=1500*dt;y.x+=y.vx*dt;y.y+=y.vy*dt;rot=y.t*6;if(y.y>H+S*2){y.el.remove();y.bb.remove();L.splice(i,1);continue}}
   else if(y.s==='climb'){const e=y.d<0?z*.55:W-z*.55;y.x=lerp(y.x,e,Math.min(1,dt*12));y.y-=v*.8*dt*(Math.sin(y.t*9)>-.3?1.3:0);rot=y.d<0?Math.PI/2:-Math.PI/2;bob=Math.abs(Math.sin(y.t*9))*3;if(y.y<S*.62){if(R()<.6){y.y=0;y.d=y.x<W/2?1:-1;go('hang',2+R()*5)}else{y.vx=-Math.sign(y.x-W/2)*90;y.vy=0;go('fall',9)}}else if(y.t>y.n){y.vx=(y.x<W/2?1:-1)*(60+R()*200);y.vy=-160;go('fall',9)}}
   else if(y.s==='hang'){y.x+=y.d*v*.75*dt;y.y=0;rot=Math.PI;bob=-Math.abs(Math.sin(y.t*8))*4;if(y.t>y.n||y.x<z||y.x>W-z){y.y=S*.4;y.vx=0;y.vy=0;go('fall',9)}}
   else{
    if(y.g){if(!y.g[3].isConnected||y.x<y.g[0]||y.x>y.g[1]){y.g=null;y.vx=y.s==='walk'?y.d*v:0;y.vy=0;go('fall',9)}else y.y=y.g[3].getBoundingClientRect?y.g[2]:y.y}else y.y=H;
    if(y.s==='walk'){y.x+=y.d*v*dt;bob=-Math.abs(Math.sin(y.t*10))*w*.07;rot=Math.sin(y.t*10)*.10;if(y.x<z||y.x>W-z){y.x=clamp(y.x,z,W-z);if(!y.g&&R()<.65){y.y-=S*.45;y.d=y.x<W/2?-1:1;go('climb',3+R()*5)}else y.d*=-1}else if(y.t>y.n)idle()}
    else if(y.s==='squash'){const k=1-y.t/y.n;sy=1-.42*k;sx=1+.35*k;if(y.t>y.n)idle()}
    else if(y.s==='spin'){rot=y.t/y.n*TAU;bob=-Math.sin(y.t/y.n*Math.PI)*S*.7;if(y.t>y.n)idle()}
    else if(y.s==='sleep'){sy=.8+.03*Math.sin(y.t*2.4);sx=1.1;if(y.t>y.n)idle()}
    else{sy=1+.03*Math.sin(y.t*5);rot=.05*Math.sin(y.t*1.7);if(y.t>y.n)idle()}}
   // ears flap a little: the whole drawing breathes in and out
   sx*=1+.025*Math.sin(this.t*9+i);
   y.el.style.width=y.el.style.height=w+'px';y.el.style.transformOrigin='50% 76%';y.el.style.transform=`translate(${(y.x-w/2).toFixed(1)}px,${(y.y-w*.76+bob).toFixed(1)}px) rotate(${rot.toFixed(3)}rad) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
   if((y.say-=dt)<0){y.say=5+R()*9;y.st=1.5;y.bb.textContent=y.s==='sleep'?'zzz':'yee'}y.st=(y.st||0)-dt;const on=y.st>0&&y.s!=='bye'&&y.s!=='climb'&&y.s!=='hang';y.bb.style.opacity=on?1:0;if(on)y.bb.style.transform=`translate(${clamp(y.x+w*.12,4,W-70).toFixed(0)}px,${Math.max(4,y.y-w*.82).toFixed(0)}px)`}}
};
