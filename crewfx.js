// v124 "Pixel Panic" 6.5: what happens to the picture itself.
//  cwZap({..})   kicks: ch colours apart, zo rush from the middle, gl torn stripes, me melting, inv negative, li speed lines, sc old video tape, fl flash. They die down by themselves
//  cwPass        one pass over the finished picture; skipped when there is nothing to do, so it costs nothing on a slow phone most of the time
//  Derere        his picture on a small canvas that melts, your eyelids, the white of a camera flash, and things that are not there
import * as THREE from 'three';
import {clamp,lerp,keyLabel} from './data.js';
import {FOES,portrait,foeName} from './crewfoes.js';
import {EVS} from './crewsim.js';
import {glyph} from './glyph.js';
import {SHUT} from './crewmore.js';
import DB from './derere_body.png';
import DA from './derere_arm.png';
const R=Math.random,$=id=>document.getElementById(id),D=(a,b,c,d)=>Math.hypot(a-c,b-d);
const DEC={ch:2.6,zo:3.2,gl:1.8,me:.9,inv:4.5,li:1.6,sc:1.2,fl:3};
const FS=`uniform sampler2D t;uniform vec2 r;uniform float T,ch,zo,gl,me,inv,li,sc,sa,fl,mi,co;uniform vec4 ti;varying vec2 u;
float h(float n){return fract(sin(n*91.345)*47453.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
void main(){vec2 p=u;if(mi>.5)p.x=1.-p.x;
 if(me>.004){float c=floor(p.x*150.)/150.,d=ns(c*21.)*.6+ns(c*73.+4.)*.4;p.y+=me*(.10+.34*d*d)*(1.15-p.y)*(.65+.35*sin(T*.7+c*9.));p.x+=me*.022*sin(p.y*19.+T*2.3)+me*.012*sin(p.y*47.-T*3.1);}
 if(gl>.004){float k=floor(T*14.),y=floor(p.y*(9.+17.*h(k)))/20.;if(h2(vec2(y,k))<gl*.42)p.x+=(h2(vec2(k,y+2.))-.5)*.30*gl;vec2 q=floor(p*vec2(14.,8.));if(h2(q+k)<gl*.05)p+=(vec2(h2(q+k+1.),h2(q+k+2.))-.5)*.3*gl;}
 if(sc>.004){p.x+=sc*(.0022*sin(p.y*r.y*.8+T*60.)+.012*step(.985,ns(p.y*9.-T*5.))*sin(T*90.));}
 vec2 m=p-.5;float l=length(m*vec2(r.x/r.y,1.))/.9;vec3 c;float a=ch*.011*(.3+l);
 if(zo>.004){c=vec3(0.);float w=0.;for(int i=0;i<7;i++){float f=float(i)/6.,s=1.-zo*.105*f*l;vec2 q=.5+m*s;float g=1.-f*.55;c+=vec3(texture2D(t,q+vec2(a,0.)).r,texture2D(t,q).g,texture2D(t,q-vec2(a,0.)).b)*g;w+=g;}c/=w;}
 else if(ch>.004)c=vec3(texture2D(t,p+vec2(a,a*.4)).r,texture2D(t,p).g,texture2D(t,p-vec2(a,a*.4)).b);else c=texture2D(t,p).rgb;
 float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,1.+sa);
 if(co>.004){float q=floor(g*6.)/6.;vec3 z=vec3(sin(T*1.3+g*7.),sin(T*1.7+g*6.+2.),sin(T*1.1+g*8.+4.))*.5+.5;c=mix(c,z*(.35+q),co);}
 c=mix(c,1.-c,clamp(inv,0.,1.));
 if(li>.004){float an=atan(m.y,m.x*r.x/r.y),k=floor(T*17.),s=step(.80,ns(an*21.+k*7.31))*smoothstep(.62-.10*ns(an*33.+k),1.02,l+.10);c=mix(c,vec3(1.),s*li*.8);}
 if(sc>.004){c*=1.-sc*.20*step(.5,fract(gl_FragCoord.y/4.));c+=sc*.13*(h2(p*r+T)-.5);c+=sc*.10*smoothstep(.06,0.,abs(fract(p.y+T*.23)-.5));}
 float v=smoothstep(.45,1.12,l);c=mix(c,ti.rgb,ti.a*v);c+=fl;
 gl_FragColor=vec4(c,1.);}`;
const CSS=`#cwBig b,#cwCombo b,#cwEye,#cwHal b,#cwCard b,#cwTop .n,#cwTop .r,#cwLook b,#cwEnd h2,#cwEnd .rk,#cwEv span,#cwBoss,#cwDraw h2,#cwAsk b{font-family:PixelPanic,var(--txt,Arial)!important;font-weight:900}#cwBig b{font-size:clamp(40px,10.5vh,90px)!important}#cwCombo b{font-size:60px!important}#cwCard b{font-size:42px!important}#cwTop .r{font-size:20px!important}#cwEv span{font-size:18px!important}#cwEv{position:absolute;left:50%;top:86px;transform:translateX(-50%);display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:70vw}#cwEv span{position:relative;display:flex;align-items:center;gap:7px;background:#1b2152;border:3px solid #0c0e1c;border-radius:13px;padding:4px 12px 8px 8px;font-weight:800;font-size:15px;color:var(--c);overflow:hidden;animation:cwm .25s cubic-bezier(.2,1.5,.5,1)}#cwEv .gi{width:22px;height:22px}#cwEv i{position:absolute;left:0;bottom:0;height:5px;background:var(--c)}#cwMsgs{top:138px!important}
#cwWho,#cwLidT,#cwLidB,#cwBlind,#cwHal{position:absolute;pointer-events:none}#cwWho{left:64%;bottom:0;height:94vh;aspect-ratio:1/2;transform:translate(-50%,105%);image-rendering:pixelated;display:none}#cwBlind{inset:0;background:#fff;opacity:0}#cwHal{inset:0;overflow:hidden}
#cwHal img{position:absolute;image-rendering:pixelated}#cwHal b{position:absolute;font-weight:900;font-size:clamp(20px,5vh,40px);color:#ff4a5a;-webkit-text-stroke:6px #0c0e1c;paint-order:stroke fill;white-space:nowrap}#cwHal section{position:absolute;background:#fff;color:#0c0e1c;border:4px solid #0c0e1c;border-radius:14px;font-weight:800;font-size:15px;padding:14px 18px;box-shadow:0 7px 0 rgba(8,9,24,.5)}#cwHal section small{display:block;font-weight:700;opacity:.7}
#cwLidT,#cwLidB{left:-8vw;right:-8vw;height:62vh;background:#0a0509}#cwLidT{top:-2px;transform:translateY(-104%);border-radius:0 0 50% 50%/0 0 20% 20%;box-shadow:0 5px 0 #3a1420}#cwLidB{bottom:-2px;transform:translateY(104%);border-radius:50% 50% 0 0/14% 14% 0 0;box-shadow:0 -5px 0 #3a1420}
#cwEye{position:absolute;left:39%;top:30%;transform:translateX(-50%);display:none;text-align:center;font-weight:900;font-size:clamp(26px,7vh,60px);line-height:1;color:#fff;-webkit-text-stroke:max(6px,1.2vh) #0c0e1c;paint-order:stroke fill;white-space:nowrap;animation:cwl .09s infinite alternate}#cwEye small{display:block;font-size:.42em;-webkit-text-stroke-width:5px;margin-top:8px;font-weight:800}#cwEye i{display:block;width:240px;max-width:60vw;height:16px;margin:12px auto 0;border:4px solid #0c0e1c;border-radius:10px;background:#10143a;overflow:hidden}#cwEye u{display:block;height:100%;width:0;background:#8dff9a}
body.crew.tp #cwEv{top:52px;gap:5px}body.crew.tp #cwEv span{font-size:11.5px;padding:2px 8px 6px 5px;border-width:2.5px;border-radius:10px}body.crew.tp #cwEv .gi{width:16px;height:16px}body.crew.tp #cwMsgs{top:88px!important}
body.crew.dereye .t-crouch{display:flex!important;width:92px!important;height:92px!important;background:#ff3a4a!important;border:4px solid #0c0e1c!important;border-radius:50%;animation:cwl .1s infinite alternate;z-index:9}body.crew .t-crouch .ti svg{display:none}body.crew .t-crouch .ti:after{content:'Close eyes'!important;font:900 14px/1.05 var(--txt,Arial)!important;color:#fff;text-align:center;display:block}`;
const BAD=['Behind you','He waves back','Wake up','Who is flying the ship','That is not your friend','Do you hear it','Wave back','You did not draw that face','There is no round ten','Smile'];
export const crewFx={
 cwZap(o,keep){const X=this.cw&&this.cw.X;if(!X)return;const rf=(this.app.settings||{}).reduceFlash;for(const k in o){const v=o[k]*(rf&&(k==='inv'||k==='fl')?0:rf&&k!=='li'?.4:1);X[k]=Math.max(X[k]||0,v)}void keep},
 cwFxOn(){if(!$('cwFxCss')){const s=document.createElement('style');s.id='cwFxCss';s.textContent=CSS;document.head.appendChild(s)}const q=$('cw');if(!q)return;const mk=(t,id,h='')=>{const e=document.createElement(t);e.id=id;e.innerHTML=h;return e},c=this.cw;
  const who=mk('canvas','cwWho');who.width=250;who.height=500;q.prepend(mk('div','cwHal'));q.prepend(who);q.append(mk('div','cwEv'),mk('div','cwBlind'),mk('div','cwLidT'),mk('div','cwLidB'),mk('div','cwEye','<span>Close your eyes</span><small></small><i><u></u></i>'));
  c.hu={who,ev:$('cwEv'),bl:$('cwBlind'),lt:$('cwLidT'),lb:$('cwLidB'),eye:$('cwEye'),hal:$('cwHal')};if(!this.cwDi)this.cwDi=[DB,DA].map(u=>{const i=new Image();i.src=u;return i})},
 cwFxOff(){document.body.classList.remove('dereye');this.cwRate(1,true);const q=this.cwQ;if(q&&q.tex){q.tex.dispose();q.tex=null}},
 // the song goes faster with every round, and gets tired when he is there
 cwRate(v,keep){const a=this.audio&&this.audio.musicEl;if(!a||Math.abs(a.playbackRate-v)<.012)return;try{a.preservesPitch=!!keep;a.playbackRate=clamp(v,.4,1.6)}catch(e){}},
 // ================================================================== once a frame: what the picture should look like
 cwFxTick(dt){const c=this.cw,me=this.me,t=this.t,X=c.X,U=c.hu,s=this.app.settings||{},rf=s.reduceFlash;if(!U)return;for(const k in DEC)if(X[k])X[k]=Math.max(0,X[k]-dt*DEC[k]*Math.max(.35,X[k]));
  const d=c.dr,out=d&&d.out!==undefined?clamp(1-(t-d.out)/1,0,1):1,q=d?clamp(d.k*1.12,0,1)*out:0;c.cor=lerp(c.cor||0,q,1-Math.exp(-6*dt));const k=c.cor<.004?0:c.cor,sp=Math.hypot(me.vel.x,me.vel.z),E=n=>this.cwEvOn(n),lo=me.hp<=30&&this.cwUp(me);
  let cud=99;for(const f of c.foes)if(f.k===0)cud=Math.min(cud,D(f.x,f.z,me.pos.x,me.pos.z));const fear=this.cwUp(me)&&!c.K?clamp(1-(cud-3)/6,0,1):0,W=c.S.U;const bass=c.K&&this.finaleBass&&this.finAn?Math.pow(clamp(this.finaleBass()/215,0,1),2.2):0;
  if(c.K&&bass>.55&&!((c.bz||0)>t)){c.bz=t+.24;this.cwZap({zo:.35*bass,ch:.4*bass})}
  const f=c.F||(c.F={});f.ch=(X.ch||0)+k*1.5+fear*.8+(E(12)?.5:0)+(E(15)?.15:0);f.zo=(X.zo||0)+(E(12)?.22:0)+fear*.12;f.gl=((X.gl||0)+Math.max(0,k-.15)*.75*(R()<.35?1:.25))*(rf?.3:1);f.me=(X.me||0)*.6+k*k*.95;f.inv=(X.inv||0)+(!rf&&k>.62&&R()<.05?1:0);f.li=clamp((X.li||0)+clamp((sp-13)/9,0,.8)+(E(12)?.25:0),0,1);f.sc=(X.sc||0)+(E(12)?.8:0)+k*.35;
  f.fl=X.fl||0;f.sa=(me.cwCb>=20?.18:0)-(lo?.35:0)-(me.knocked?.75:0)-(E(17)?.2:0);f.mi=E(16)?1:0;f.co=rf?0:clamp(k-.45,0,.55)*.55;
  const ti=f.ti||(f.ti=new THREE.Vector4());if(k>.02)ti.set(.35,0,.04,k*.85);else if(lo)ti.set(.85,.02,.1,.30+.16*Math.sin(t*7));else if(E(17))ti.set(.75,.93,1,.75);else if(E(13))ti.set(1,.3,.5,.30);else if(E(18))ti.set(.45,1,.6,.25);else if(me.cwCb>=30)ti.set(1,.45,.95,.28+.1*Math.sin(t*9));else ti.set(0,0,0,0);
  f.n=f.ch+f.zo+f.gl+f.me+f.inv+f.li+f.sc+f.fl+Math.abs(f.sa)+f.mi+f.co+ti.w;
  this.cwRate((c.K?1:1+.022*Math.max(0,c.r-1))*(E(12)?1.22:1)*(1-.42*k),k<.03);
  // ---- the things in front of it
  const st=(e,p,v)=>{if(e.style[p]!==v)e.style[p]=v};st(U.bl,'opacity',c.blind>0?clamp(c.blind/1.7,0,1).toFixed(2):'0');
  const l=c.lid||0,e=l*l*(3-2*l);st(U.lt,'transform',`translateY(${(-104+104*e).toFixed(1)}%)`);st(U.lb,'transform',`translateY(${(104-104*e).toFixed(1)}%)`);
  const up=d&&d.out===undefined;st(U.eye,'display',up&&t-d.t0>.5?'block':'none');if(up){const mob=document.body.classList.contains('mobile'),h=(l>.85?'Keep them closed':mob?'Hold the red button':'Hold '+keyLabel(this.app.input.binds.crouch));if(U.eye._h!==h){U.eye._h=h;U.eye.children[0].textContent=l>.85?'Do not peek':'Close your eyes';U.eye.children[1].textContent=h}U.eye.lastChild.firstChild.style.width=clamp(d.sh/SHUT,0,1)*100+'%'}
  st(U.who,'display',d?'block':'none');if(d)this.cwWho(U.who,d,k,t);
  // the screen itself comes loose
  const H=$('cw');if(H){const L=['cwTop','cwMap','cwCrew','cwFoes','cwMe'];if(k>.12){L.forEach((n,i)=>{const o=$(n);if(o)o.style.setProperty('rotate',(Math.sin(t*1.7+i*2)*k*7).toFixed(1)+'deg'),o.style.setProperty('translate','0 '+(k*k*(i===4?-18:26+i*16)).toFixed(0)+'px'),o.style.setProperty('scale',`1 ${(1+k*k*.55).toFixed(2)}`)});c.loose=1}else if(c.loose){c.loose=0;for(const n of L){const o=$(n);if(o)o.style.rotate=o.style.translate=o.style.scale=''}}}
  if(k>.2&&up&&(c.hlT=(c.hlT||0)-dt)<0){c.hlT=lerp(1.1,.28,k);this.cwGhost(U.hal,k)}
  // ---- which events are running
  if((c.evU=(c.evU||0)-dt)<0){c.evU=.12;const L=EVS.map((v,i)=>i).filter(i=>c.on[i]>t&&i!==11);const key=L.join();if(U.ev._k!==key){U.ev._k=key;U.ev.innerHTML=L.map(i=>`<span style="--c:${EVS[i][2]}">${glyph(EVS[i][1])}${EVS[i][0]}<i></i></span>`).join('')}L.forEach((i,n)=>{const o=U.ev.children[n];if(o)o.lastChild.style.width=clamp((c.on[i]-t)/EVS[i][4],0,1)*100+'%'})}
  void W},
 // his picture: cut into strips that run down
 cwWho(cv,d,k,t){const[B,A]=this.cwDi;if(!B.complete||!B.naturalWidth)return;const w=cv.width,h=cv.height,q=this.cwDc||(this.cwDc=document.createElement('canvas'));q.width=w;q.height=h;const x=q.getContext('2d'),X=cv.getContext('2d');x.imageSmoothingEnabled=X.imageSmoothingEnabled=false;x.drawImage(B,0,0,w,h);if(A.complete&&A.naturalWidth){x.save();x.translate(w*.133,h);x.rotate(-Math.sin(t*(4.4+k*5))*(.13+.07*k));x.drawImage(A,-w*.133,-h,w,h);x.restore()}
  X.clearRect(0,0,w,h);const n=5,m=clamp(k-.15,0,1);for(let i=0;i<w;i+=n){const a=.5+.5*Math.sin(i*.31+1)*Math.sin(i*.083+2),hd=h*.30,j=Math.sin(t*3+i*.05)*m*5;X.drawImage(q,i,0,n,hd,i+j,m*m*10*a,n,hd+m*m*(8+50*a));X.drawImage(q,i,hd,n,h-hd,i+j,hd+m*m*(14+58*a),n,(h-hd)*(1+m*m*a*.7))}
  if(k>.35&&!((this.app.settings||{}).reduceFlash)&&R()<k*.4){X.globalCompositeOperation='lighter';X.globalAlpha=.5;X.drawImage(cv,(R()-.5)*50,0);X.globalAlpha=1;X.globalCompositeOperation='source-over'}
  const u=d.out!==undefined?1-clamp((t-d.out)/.55,0,1):Math.min(1,(t-d.t0)/1.5),e=1-Math.pow(1-u,3),j=k*6;cv.style.transform=`translate(calc(-50% + ${((R()-.5)*j).toFixed(1)}px),${(105-e*(88+k*14)).toFixed(1)}%) scale(${(1+k*.42).toFixed(3)})`;cv.style.transformOrigin='50% 100%'},
 // things that are not there
 cwGhost(box,k){if(box.children.length>9)return;const r=R(),put=(o,l)=>{box.appendChild(o);setTimeout(()=>o.remove(),l)};let o;if(r<.42){const f=[0,1,3,5,7,14,16,18,19][R()*9|0],p=portrait(foeName(f),'a',0);if(!p.src)return;o=document.createElement('img');o.src=p.src;const z=22+R()*46*k;o.style.cssText=`height:${z}vh;left:${R()<.5?-6+R()*22:66+R()*24}%;top:${R()*60}%;transform:rotate(${(R()-.5)*60}deg) scaleY(${1+k*R()});opacity:${.55+R()*.4};filter:${R()<.5?'invert(1)':'hue-rotate('+(R()*360|0)+'deg)'}`;put(o,120+R()*420)}
  else if(r<.80){o=document.createElement('b');const L=this.list.filter(e=>e!==this.me);o.textContent=R()<.3&&L.length?L[R()*L.length|0].name+' was never here':BAD[R()*BAD.length|0];o.style.cssText=`left:${4+R()*58}%;top:${12+R()*70}%;transform:rotate(${(R()-.5)*26}deg)`;put(o,500+R()*700)}
  else{o=document.createElement('section');o.innerHTML=['The floor is not responding<small>Wait for the floor, or fall</small>','You have been drawn over<small>Undo is not available</small>','Pixels left: yes<small>Please keep collecting</small>','Your eyes are open<small>That is the problem</small>'][R()*4|0];o.style.cssText=`left:${5+R()*58}%;top:${15+R()*55}%;transform:rotate(${(R()-.5)*14}deg)`;put(o,900);this.audio.play('popup',null,.6)}},
 // ================================================================== one pass over the finished picture
 cwPass(){const c=this.cw,f=c&&c.F;if(!f||!(f.n>.02)||this.filming||(c.lid||0)>=1)return;const r=this.renderer,Q=this.cwQ||(this.cwQ={sz:new THREE.Vector2()});r.setRenderTarget(null);r.getDrawingBufferSize(Q.sz);const w=Q.sz.x|0,h=Q.sz.y|0;if(w<8||h<8)return;
  if(!Q.tex||Q.w!==w||Q.h!==h){if(Q.tex)Q.tex.dispose();Q.tex=new THREE.FramebufferTexture(w,h);Q.tex.minFilter=Q.tex.magFilter=THREE.LinearFilter;Q.tex.wrapS=Q.tex.wrapT=THREE.ClampToEdgeWrapping;Q.w=w;Q.h=h}
  if(!Q.m){const u={t:{value:null},r:{value:new THREE.Vector2()},ti:{value:new THREE.Vector4()}};for(const k of['T','ch','zo','gl','me','inv','li','sc','sa','fl','mi','co'])u[k]={value:0};Q.m=new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS});Q.s=new THREE.Scene();const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),Q.m);m.frustumCulled=false;Q.s.add(m);Q.c=new THREE.OrthographicCamera(-1,1,1,-1,0,1)}
  r.copyFramebufferToTexture(Q.tex);const u=Q.m.uniforms;u.t.value=Q.tex;u.r.value.set(w,h);u.T.value=this.t%600;for(const k of['ch','zo','gl','me','inv','li','sc','sa','fl','mi','co'])u[k].value=f[k]||0;u.ti.value.copy(f.ti);const ac=r.autoClear;r.autoClear=false;r.render(Q.s,Q.c);r.autoClear=ac},
 // the words that go with a long row
 cwRowWord(n){const c=this.cw;for(const[v,w,q]of[[75,'Pixel panic','#ff4a6a'],[60,'Unreal','#ff7af0'],[45,'Unstoppable','#ff8a2a'],[30,'Too fast','#ffe23d'],[20,'Fast','#5aff8a'],[10,'Nice','#7ad0ff']])if(n>=v&&(c.rw||0)<v){c.rw=v;this.cwPop2(w,q);this.cwZap({zo:.4,ch:.5,li:.6});this.audio.play('win',null,.35);break}if(n<8)c.rw=0}
};
void FOES;
