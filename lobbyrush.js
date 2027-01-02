// The lobby of Boss Rush: backstage, just before the show. A red curtain stands open round a lit screen, and the shadows of the bosses move behind it.
// Every eight seconds the next boss steps up to the light: his shadow comes in, his poster turns over, the lights swing to it and the whole hall takes his colours.
// The dock, the sea and the island are not drawn here (in:1), so this lobby costs less than the others. The format is the one of lobbymodes.js.
// Boss names, colours and pictures come from rushboss.js and rushart.js, so a boss that is added there turns up here by himself.
import * as THREE from 'three';
import {put} from './cutset.js';
import {mergeModel} from './bake.js';
import {WEAPONS} from './data.js';
import {BD,WHO} from './rushboss.js';
import {ART,img} from './rushart.js';
import {runList,runOf} from './rushrun.js';
import {beams,motes,bulbs,confetti,mist,shader,NOISE,LOW,KT} from './lobbykit.js';
const R=Math.random,TAU=Math.PI*2,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),L=(c,e,k=1)=>new THREE.MeshLambertMaterial({color:c,emissive:e||'#000',emissiveIntensity:k}),B=(x,y,z)=>new THREE.BoxGeometry(x,y,z),C=(a,b,h,n=12)=>new THREE.CylinderGeometry(a,b,h,n),sm=t=>t*t*(3-2*t);
// the curtain is part of a circle round (CX,CZ). An angle of 0 is straight behind the stage, more is to the right
const CX=1,CZ=4,RAD=17,FLOOR=1.085,BEAT=60/90.5,STEP=8,DOOM=8;
// whose posters hang here: the bosses of the chosen run, as places in BD. The normal run shows the secret one as well
const LIST=r=>r==='cg17'?runList(r):[0,1,2,3,4,5,6,7,8],runNow=S=>{const A=S.game.app,pa=S.party&&S.party.on&&A.lobby;return runOf(pa?A.lobby.bzRun:(A.profile||{}).bzRun)};
const arc=(a,r,y)=>[CX+Math.sin(a)*r,y,CZ-Math.cos(a)*r];
// who casts a shadow: the picture, where his eyes are (they shine through the cloth), and what he holds [picture, x, y, height, turn], all in parts of the cell
const SH={bao:['bao',[[.33,.38],[.67,.365]],['chop',.9,.56,.5,.3]],ucg:['ucg',[[.28,.4],[.62,.4]],['egun',1.0,.66,.24,0]],fung:['fung0',[[.39,.57],[.61,.57]],0],zach:['ezach',[[.35,.3],[.53,.29]],['eknife',1.0,.5,.44,.35]],fella:['fella',[[.31,.26],[.6,.27]],['bat',.98,.5,.5,.1]],will:['will',[[.33,.22],[.6,.22]],0],jackson:['jackson',[[.57,.2],[.82,.2]],0],mason:['mason',[[.36,.26],[.63,.26]],['spat',1.02,.38,.5,.4]],darrel:['darrel',[[.2,.24],[.83,.26]],['popper',1.02,.5,.3,0]],doom:['doom0',[[.36,.29],[.6,.29]],['spear',.99,.52,1.02,.05]],cg17:['cg17',[[.39,.46],[.63,.46]],['cice',.98,.5,.3,.5]],cg17b:['cg17b',[[.61,.45],[.61,.45]],['spear',.97,.55,1.0,.08]],cg17c:['cg17c',[[.27,.42],[.54,.42]],['pan',1.0,.5,.5,.3]]},KEYS=Object.keys(SH);
const shadowOf=k=>SH[k]?k:'bao';
const INKF=(s,f='PixelPanic')=>`900 ${s}px ${f},"Arial Black",Impact,sans-serif`;
// runs once all the pictures are there
const pics=(names,fn)=>{let n=names.length;const go=()=>{if(--n<=0)fn()};for(const k of names){const i=img(k);if(i.complete&&i.naturalWidth)go();else{i.addEventListener('load',go,{once:true});i.addEventListener('error',go,{once:true})}}};
const canvasTex=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return[c,c.getContext('2d'),t]};

// ---- red: how dark the shadow is. green: his eyes. Five across, three down
function shadowAtlas(lo){const S=lo?128:256,[c,x,t]=canvasTex(S*5,S*3);x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);
 const s=document.createElement('canvas');s.width=s.height=S;const y=s.getContext('2d'),fit=(n,h)=>{const i=img(n);return[i,h*i.naturalWidth/Math.max(1,i.naturalHeight),h]};
 pics([...new Set(KEYS.flatMap(k=>[SH[k][0],SH[k][2]&&SH[k][2][0]].filter(Boolean)))],()=>{KEYS.forEach((k,n)=>{const[p,E,W]=SH[k],cx=(n%5)*S,cy=(n/5|0)*S;let[i,w,h]=fit(p,S*.86);if(w>S*.72){h*=S*.72/w;w=S*.72}if(!i.naturalWidth)return;const X=(S-w)/2,Y=S*.985-h;
   y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='source-over';y.clearRect(0,0,S,S);y.imageSmoothingEnabled=true;y.drawImage(i,X,Y,w,h);if(W){const[j,a,b]=fit(W[0],W[3]*h);y.save();y.translate(X+W[1]*w,Y+W[2]*h);y.rotate(W[4]);y.drawImage(j,-a/2,-b/2,a,b);y.restore()}
   y.globalCompositeOperation='source-in';y.fillStyle='#f00';y.fillRect(0,0,S,S);y.globalCompositeOperation='source-over';
   for(const[u,v]of E){const ex=X+u*w,ey=Y+v*h,s2=u<(E[0][0]+E[1][0])/2?1:-1;y.fillStyle='#ff0';y.beginPath();y.moveTo(ex-s2*S*.034,ey-S*.030);y.lineTo(ex+s2*S*.032,ey-S*.004);y.lineTo(ex+s2*S*.020,ey+S*.020);y.lineTo(ex-s2*S*.026,ey+S*.014);y.fill()}
   x.drawImage(s,cx,cy)});t.needsUpdate=true});return t}

// ---- the posters, two rows of five. H.L: which bosses, H.draw() after another run is chosen. i: which poster. The secret one is only named once you have beaten him
const PW=256,PH=360;
function posterAtlas(lo,known,H){const k=lo?.5:1,cols=5,rows=2,[c,x,t]=canvasTex(PW*5*k,PH*rows*k);t.colorSpace=THREE.SRGBColorSpace;
 const draw=()=>{H.L.forEach((bi,i)=>{const b=BD[bi],sec=bi===DOOM&&!known;x.setTransform(k,0,0,k,(i%cols)*PW*k,(i/cols|0)*PH*k);x.save();x.beginPath();x.rect(0,0,PW,PH);x.clip();
   x.fillStyle=sec?'#16060c':b.c2;x.fillRect(0,0,PW,PH);x.globalAlpha=sec?.5:.9;x.fillStyle=sec?'#5a0a1a':b.c;for(let q=0;q<12;q++){const a=q/12*TAU,d=TAU/24;x.beginPath();x.moveTo(128,190);x.lineTo(128+Math.cos(a)*420,190+Math.sin(a)*420);x.lineTo(128+Math.cos(a+d)*420,190+Math.sin(a+d)*420);x.fill()}x.globalAlpha=1;
   const g=x.createRadialGradient(128,180,30,128,180,250);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(8,2,20,.72)');x.fillStyle=g;x.fillRect(0,0,PW,PH);
   x.globalAlpha=.16;x.fillStyle='#000';for(let p=0;p<20;p++)for(let q=0;q<9;q++){x.beginPath();x.arc(q*32+(p%2)*16,p*16,1+p*.24,0,TAU);x.fill()}x.globalAlpha=1;
   const L2=b.bs.map(q=>WHO[q[0]]).filter(Boolean),n=L2.length;L2.map((w,j)=>[w,j]).sort((a,c2)=>Math.abs(c2[1]-(n-1)/2)-Math.abs(a[1]-(n-1)/2)).forEach(([w,j])=>{const im=img(w[3]);if(!im.naturalWidth)return;let h=n>1?158:196,wd=h*im.naturalWidth/im.naturalHeight;if(wd>206){h*=206/wd;wd=206}const X=128-wd/2+(j-(n-1)/2)*(n>2?66:84),Y=272-h+(n>2&&j===1?8:0);x.imageSmoothingEnabled=h<im.naturalHeight;
     if(sec){x.save();x.shadowColor='#ff1c3a';x.shadowBlur=26*k;x.filter='brightness(0)';x.drawImage(im,X,Y,wd,h);x.restore();return}x.globalAlpha=.4;x.fillStyle='#000';x.beginPath();x.ellipse(X+wd/2,Y+h,wd*.42,9,0,0,TAU);x.fill();x.globalAlpha=1;x.drawImage(im,X,Y,wd,h)});
   if(sec){x.fillStyle='#ff1c3a';x.font=INKF(150);x.textAlign='center';x.fillText('?',128,222)}
   x.fillStyle='#0c0716';x.beginPath();x.moveTo(0,284);x.lineTo(PW,268);x.lineTo(PW,PH);x.lineTo(0,PH);x.fill();x.fillStyle=sec?'#ff1c3a':b.c;x.beginPath();x.moveTo(0,278);x.lineTo(PW,262);x.lineTo(PW,269);x.lineTo(0,285);x.fill();
   x.textAlign='center';const nm=(sec?'???':b.n).toUpperCase(),fit=(s,z,w)=>{let p=z;do x.font=INKF(p);while(x.measureText(s).width>w&&--p>12)};const W2=nm.split(' ');const two=nm.length>13&&W2.length>1;
   if(two){const h=Math.ceil(W2.length/2),a=W2.slice(0,h).join(' '),d=W2.slice(h).join(' ');x.fillStyle='#fff';fit(a.length>d.length?a:d,38,232);x.fillText(a,128,312);x.fillText(d,128,343)}else{x.fillStyle='#fff';fit(nm,56,232);x.fillText(nm,128,334)}
   x.save();x.translate(36,38);x.rotate(-.12);x.fillStyle='#0c0716';x.beginPath();x.arc(0,0,25,0,TAU);x.fill();x.fillStyle=sec?'#ff1c3a':b.c;x.font=INKF(34);x.fillText(sec?'?':String(i+1),0,12);x.restore();
   x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=7;x.strokeRect(3.5,3.5,PW-7,PH-7);x.restore()});t.needsUpdate=true};
 const go=H.draw=()=>pics([...new Set(H.L.flatMap(n=>BD[n].bs.map(q=>(WHO[q[0]]||[])[3])).filter(n=>ART[n]))],draw);go();try{document.fonts.load('900 40px PixelPanic').then(go)}catch(e){}return[t,cols,rows]}

// ---- the sign over the stage
function signTex(){const[c,x,t]=canvasTex(1024,300);t.colorSpace=THREE.SRGBColorSpace;const draw=()=>{x.fillStyle='#14091f';x.fillRect(0,0,1024,300);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.font=INKF(228);const w=Math.min(900,x.measureText('BOSS RUSH').width);for(const[lw,s,b]of[[34,'rgba(255,60,90,.55)',40],[22,'#ff2f52',14],[10,'#7a0620',0]]){x.shadowColor='#ff2f52';x.shadowBlur=b;x.lineWidth=lw;x.strokeStyle=s;x.strokeText('BOSS RUSH',512,162,w)}x.shadowBlur=0;const g=x.createLinearGradient(0,60,0,250);g.addColorStop(0,'#fffbe0');g.addColorStop(.45,'#ffe14a');g.addColorStop(1,'#ff9a1e');x.fillStyle=g;x.fillText('BOSS RUSH',512,162,w);t.needsUpdate=true};draw();try{document.fonts.load('900 40px PixelPanic').then(draw)}catch(e){}return t}

// ---- what the back of the hall looks like at angle a and height y. The wall draws it, and the floor draws it again upside down
const WALL=`uniform sampler2D tS;uniform float uT,uBeat;uniform vec3 uKey,uKey2;uniform vec4 uA,uB,uP[3];
${NOISE}
vec2 fig(float a,float y,vec4 s,float b){vec2 p=vec2((a-s.x)*16.5/s.y+.5,(y-1.15)/(s.y*(1.+.035*uBeat)));if(p.x<.01||p.x>.99||p.y<.01||p.y>.99)return vec2(0.);vec2 o=vec2(mod(s.z,5.),2.-floor(s.z/5.)),k=vec2(.2,1./3.);
#ifdef SOFT
 float w=b*(.5+p.y*1.6);vec2 c=texture2D(tS,(o+p)*k).rg*2.;c+=texture2D(tS,(o+clamp(p+vec2(w,w*.4),.01,.99))*k).rg+texture2D(tS,(o+clamp(p-vec2(w,-w*.4),.01,.99))*k).rg+texture2D(tS,(o+clamp(p+vec2(w*.3,-w),.01,.99))*k).rg+texture2D(tS,(o+clamp(p+vec2(-w*.3,w),.01,.99))*k).rg;return c/6.;
#else
 return texture2D(tS,(o+p)*k).rg;
#endif
}
vec3 wall(float a,float y){
 float op=smoothstep(10.5,2.6,y),l=-.13-.10*op*op,r=1.02+.10*op*op,top=9.55-.75*abs(sin(a*6.5+.4));
 float in_=step(l,a)*step(a,r)*step(y,top);
 // cloth in folds
 float f=sin(a*64.+sin(a*19.)*1.5+sin(y*.33+a*8.+uT*.45)*.35),f2=sin(a*151.+y*.2);float s=.16+.84*pow(max(0.,.5+.5*f),1.7)*(.84+.16*f2);
 vec3 red=vec3(.44,.018,.045);vec3 c=red*s*(.20+.42*smoothstep(12.,1.,y));
 float e=min(abs(a-l),abs(a-r));c+=red*uKey*s*exp(-e*9.)*1.7;
 for(int i=0;i<3;i++){vec2 d=vec2((a-uP[i].x)*16.,y-uP[i].y)/uP[i].z;c+=(red*2.2+.05)*mix(uKey,vec3(1.,.9,.75),.35)*s*uP[i].w*exp(-dot(d,d)*1.4);}
 if(y>top){float q=sin(a*96.+sin(a*13.))*.5+.5;c=red*(.28+.8*q*q)*(.55+.8*smoothstep(11.5,9.,y));}
 float gold=smoothstep(.34,.30,abs(y-1.28))+smoothstep(.16,.12,abs(y-top-.12));c=mix(c,vec3(.95,.55,.10)*(.25+.75*abs(sin(a*190.)))*(.4+.6*s),clamp(gold,0.,1.)*(1.-in_));
 if(in_>.5){vec2 g=vec2((a-.44)*1.15,(y-3.6)*.105);float d=dot(g,g);vec3 w=mix(uKey2*.22,uKey*uKey*.62,exp(-d*3.4))+mix(uKey,vec3(1.,.9,.75),.5)*exp(-d*9.)*.42;
  w*=(.97+.03*sin(a*210.))*(.97+.03*sin(y*13.))*(1.-.16*smoothstep(.994,1.,cos(a*40.)))*(.94+.06*uBeat);
  float n=n2(vec2(a*7.-uT*.12,y*.5+uT*.1));w*=.72+.5*n;
  vec2 q=fig(a,y,uA,.010),p=fig(a,y,uB,.022);float k=max(q.x*uA.w,p.x*uB.w*.8);w*=1.-.965*k;w+=(q.y*uA.w*1.5+p.y*uB.w*.8)*mix(uKey,vec3(1.),.35);
  w*=smoothstep(top,top-1.1,y)*.6+.4;w*=.25+.75*smoothstep(0.,.11,min(a-l,r-a));c=w;}
 return c*smoothstep(13.,10.5,y);}`;
function backdrop(u,soft){const n=72,g=new THREE.BufferGeometry(),p=[],q=[],I=[];for(let i=0;i<=n;i++){const a=-2.1+i/n*4.2;for(const y of[1,13.2]){const P=arc(a,RAD,y);p.push(...P);q.push(a,y)}if(i<n){const k=i*2;I.push(k,k+2,k+1,k+1,k+2,k+3)}}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aQ',new THREE.Float32BufferAttribute(q,2));g.setIndex(I);
 const m=new THREE.Mesh(g,shader(u,'attribute vec2 aQ;varying vec2 v;void main(){v=aQ;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',WALL+'varying vec2 v;void main(){gl_FragColor=vec4(wall(v.x,v.y),1.);#END}',{transparent:false,depthWrite:true,side:THREE.DoubleSide,defines:soft?{SOFT:1}:{}}));m.frustumCulled=false;return m}
// black boards, polished: you see the screen and the lights in them
function stageFloor(u){const g=new THREE.PlaneGeometry(90,90).rotateX(-Math.PI/2);g.translate(0,FLOOR,12);
 return new THREE.Mesh(g,shader(u,'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',WALL+`uniform vec3 uCam;uniform vec4 uF[4];varying vec3 v;void main(){vec2 o=v.xz-vec2(${CX.toFixed(1)},${CZ.toFixed(1)});
  float bx=v.x/.62,id=floor(bx),j=step(.5,h2(vec2(id,floor(v.z/3.1+h2(vec2(id,3.))*7.)))),ln=smoothstep(0.,.045,abs(fract(bx)-.5)*-1.+.5);vec3 c=mix(vec3(.018,.012,.030),vec3(.032,.021,.046),j);
  vec3 e=normalize(v-uCam);float fr=.10+.62*pow(1.-clamp(-e.y,0.,1.),3.);vec2 w=vec2(n2(v.xz*vec2(5.,.9)+id*3.)-.5,n2(v.xz*vec2(3.,1.3))-.5)*.035;vec2 d=normalize(e.xz+w);float b=dot(o,d),q=b*b-dot(o,o)+${(RAD*RAD).toFixed(1)};
  if(q>0.){float t=-b+sqrt(q);vec2 h=o+d*t;float y=1.1-e.y/max(.001,length(e.xz))*t*1.0;c+=wall(atan(h.x,-h.y),max(1.5,y))*fr*(.62+.3*j);}
  for(int i=0;i<4;i++){vec2 k=(v.xz-uF[i].xy)/uF[i].z;float r=dot(k,k);c+=mix(uKey,vec3(1.,.93,.8),.3)*uF[i].w*(exp(-r*3.2)*.16+smoothstep(1.06,.94,r)*.07);}
  c*=(.55+.45*ln)*smoothstep(34.,12.,length(o));gl_FragColor=vec4(c,1.);#END}`,{transparent:false,depthWrite:true}))}

// ---- things made of plain shapes. Every group becomes one or two pieces
const INK='#15101f',STEEL='#8d93a8';
function flightCase(w,h,d,c){const g=new THREE.Group(),b=L(c),s=L(STEEL),k=L('#d8dcea');put(g,B(w,h,d),b,0,h/2,0);for(const x of[-1,1])for(const z of[-1,1]){put(g,B(.07,h+.03,.07),s,x*w/2,h/2,z*d/2);for(const y of[0,h])put(g,B(.16,.16,.16),k,x*(w/2-.03),y,z*(d/2-.03))}for(const y of[.02,h*.72,h-.01])for(const z of[-1,1])put(g,B(w,.05,.04),s,0,y,z*d/2);for(const y of[.02,h*.72,h-.01])for(const x of[-1,1])put(g,B(.04,.05,d),s,x*w/2,y,0);for(const x of[-.25,.25])put(g,B(.14,.18,.05),k,x*w,h*.72,d/2+.02);return g}
function crown(){const g=new THREE.Group(),y=L('#ffcf3a','#7a4a00',.5);put(g,C(.36,.31,.2,10),y,0,.1,0);for(let i=0;i<5;i++){const a=i/5*TAU;put(g,new THREE.ConeGeometry(.13,.34,4),y,Math.sin(a)*.3,.33,Math.cos(a)*.3);put(g,new THREE.SphereGeometry(.06,8,6),L('#ff3d5a','#ff3d5a',.5),Math.sin(a)*.3,.52,Math.cos(a)*.3);put(g,new THREE.SphereGeometry(.045,6,5),L('#5ad0ff','#5ad0ff',.5),Math.sin(a+.6)*.35,.1,Math.cos(a+.6)*.35)}return g}
function stack(n){const g=new THREE.Group(),k=L('#17141f'),e=L('#2b2738'),r=L('#0b0910');for(let i=0;i<n;i++){const y=i*1.62;put(g,B(1.9,1.56,1.25),k,0,y+.78,0);put(g,B(1.74,1.4,.06),r,0,y+.78,.63);for(const x of[-.9,.9])put(g,B(.1,1.56,1.3),e,x,y+.78,0);put(g,B(1.9,.07,1.3),e,0,y+1.53,0)}return g}
const coneG=(()=>{let g;return()=>g||(g=new THREE.LatheGeometry([[0,.05],[.2,.08],[.24,0],[.52,.14],[.6,.17],[.68,.1],[.7,0]].map(q=>new THREE.Vector2(...q)),18).rotateX(Math.PI/2))})();
const flat=g=>{g.updateMatrixWorld(true);const m=mergeModel(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose()});return m};

// eight poster boards: four to the right of you, four to the left (those only show with a party). [x,z]
const BOARDS=[[5.13,-1.75],[6.75,-.2],[8.0,1.5],[8.75,3.45],[-4.9,-2.3],[-6.8,-1.3],[-8.5,.2],[-9.9,2.1]],BW=1.74,BH=2.45,BY=1.42,LIFT=.95;   // LIFT: with a party the boards stand higher, clear of the buttons and the chat
const FACE=BOARDS.map(([x,z],i)=>i<4?Math.atan2(-4.2-x,13.5-z):Math.atan2(-2-x,19-z));
const on=(i,x,y,z)=>{const a=FACE[i];return[BOARDS[i][0]+Math.cos(a)*x+Math.sin(a)*z,y,BOARDS[i][1]-Math.sin(a)*x+Math.cos(a)*z]};

export const RUSHLOBBY={in:1,h:22.5,k:'fair',c:'#ff2f52',wood:['#33263f','#2a2036','#3a2c48'],beam:'#171020',hold:()=>Math.max(0,WEAPONS.findIndex(w=>w.n==='Starfall Katana')),
 make(g,q){
  const S=q.S,lo=LOW(S),P=S.game.app.profile||{};q.lo=lo;q.key=new THREE.Color(BD[0].c);q.key2=new THREE.Color(BD[0].c2);q.k1=q.key.clone();q.k2=q.key2.clone();q.lit=[1,1,1];q.v=new THREE.Vector3();
  const u=q.u={tS:{value:shadowAtlas(lo)},uBeat:{value:0},uKey:{value:q.key},uKey2:{value:q.key2},uA:{value:new THREE.Vector4(.62,8,0,0)},uB:{value:new THREE.Vector4(.1,6,1,0)},uP:{value:[0,1,2].map(()=>new THREE.Vector4(0,5,3,0))},uCam:{value:new THREE.Vector3()},uF:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,1.5,0))}};
  g.add(backdrop(u,!lo),stageFloor(u));
  // everything further away is dark
  const dome=new THREE.Mesh(new THREE.SphereGeometry(70,20,10),new THREE.MeshBasicMaterial({color:'#05030a',side:THREE.BackSide,fog:false}));dome.position.set(0,0,10);g.add(dome);
  // the bridge the lights hang from
  const T=new THREE.Group(),st=L('#4a4760'),TR=12.6,TY=8.2;for(const[dy,dr]of[[0,0],[.5,0],[.25,.42]])put(T,new THREE.TorusGeometry(TR+dr,.055,5,40,2.9).rotateX(-Math.PI/2),st,CX,TY+dy,CZ,0,.0,0);
  for(let i=0;i<34;i++){const a=-1.33+i/33*2.86,A=arc(a,TR,TY),D=arc(a+.044,TR,TY+.5),m=put(T,B(.045,.045,Math.hypot(.5,.55)),st,(A[0]+D[0])/2,TY+.25,(A[2]+D[2])/2);m.lookAt(i%2?A[0]:D[0],i%2?TY+.5:TY+.5,i%2?A[2]:D[2])}
  // the boards the posters hang on
  const BG=new THREE.Group(),bd=q.bd=new THREE.Group();g.add(bd);for(let i=0;i<8;i++){const f=new THREE.Group();put(f,B(BW+.34,BH+.34,.12),L('#241a33'),0,BY+BH/2-FLOOR,-.08);for(const s of[-1,1]){put(f,B(.1,BH+.55+LIFT,.1),L('#3b3050'),s*(BW/2+.2),(BH+.55-LIFT)/2,-.1);put(f,B(.12,.08,1.1),L('#3b3050'),s*(BW/2+.2),.04-LIFT,0)}f.position.set(BOARDS[i][0],FLOOR,BOARDS[i][1]);f.rotation.y=FACE[i];BG.add(f)}bd.add(flat(BG));
  g.add(flat(T));
  // heads of the moving lights
  q.nb=lo?5:8;q.head=new THREE.InstancedMesh(new THREE.CylinderGeometry(.16,.25,.5,8).rotateX(Math.PI/2),L('#2c2840'),q.nb);q.head.frustumCulled=false;g.add(q.head);q.hp=[];for(let i=0;i<q.nb;i++){const a=-.72+i/(q.nb-1)*1.95;q.hp.push(new THREE.Vector3(...arc(a,TR,TY-.42)))}q.aim=q.hp.map(p=>p.clone().setY(1.2));q.bm=beams(q.nb+1,.5);g.add(q.bm);q.o=new THREE.Object3D();
  // the posters, all in one piece. map: which boss hangs where
  q.run=runNow(S);q.L=LIST(q.run);const[pt,pc,pr]=posterAtlas(lo,!!P.bzDoom,q);q.pc=pc;q.pr=pr;const pg=q.pg=new THREE.BufferGeometry(),idx=[];for(let i=0;i<8;i++){const o=i*4;idx.push(o,o+1,o+2,o,o+2,o+3)}pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(96),3));pg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(64),2));pg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(96).fill(1),3));pg.setIndex(idx);const pm=new THREE.Mesh(pg,new THREE.MeshBasicMaterial({map:pt,vertexColors:true,side:THREE.DoubleSide,fog:false}));pm.frustumCulled=false;bd.add(pm);q.map=[0,1,2,3,4,5,6,7];q.turn=new Float32Array(8);q.to=[...q.map];q.hot=new Float32Array(8);for(let i=0;i<8;i++)board(q,i);
  // bulbs round every poster
  const bl=[],gold='#ffc35a';for(let i=0;i<8;i++){const w=BW/2+.12,h=BH/2+.12,n=lo?10:18,per=(w+h)*4;for(let j=0;j<n;j++){let d=j/n*per,x,y;if(d<2*w){x=-w+d;y=h}else if((d-=2*w)<2*h){x=w;y=h-d}else if((d-=2*h)<2*w){x=w-d;y=-h}else{x=-w;y=-h+(d-2*w)}const p=on(i,x,BY+BH/2+y,.04);bl.push([...p,gold,i,j/n*TAU*3])}}q.bl=bulbs(bl,.30);bd.add(q.bl);
  // the sign
  const s=q.sign=new THREE.Group();put(s,B(5.6,1.72,.2),L('#1c1229'),0,0,-.14);for(const x of[-2,2])put(s,B(.05,2.2,.05),L('#4a4760'),x,1.8,-.14);const f=flat(s);s.clear();s.add(f);const sf=new THREE.Mesh(new THREE.PlaneGeometry(5.3,1.55),q.sm=new THREE.MeshBasicMaterial({map:signTex(),fog:false}));s.add(sf);
  const sb=[];for(let i=0;i<20;i++)for(const y of[-1,1])sb.push([-2.66+i*.28,y*.79,.02,gold,0,(y>0?i:-i)*.7]);for(const x of[-1,1])for(let i=1;i<5;i++)sb.push([x*2.72,-.79+i*.316,.02,gold,0,i]);q.sb=bulbs(sb,.24);q.sb.userData.u.uOn.value=0;s.add(q.sb);g.add(s);
  // loudspeakers. The same stack stands in one place when you are alone and in two when you are with friends
  const sg=flat(stack(3));q.st=[sg,sg.clone()];g.add(...q.st);q.co=new THREE.InstancedMesh(coneG(),L('#a49cc0','#2a2440'),12);q.co.frustumCulled=false;g.add(q.co);q.led=bulbs(Array.from({length:12},(_,i)=>[0,0,0,i%2?'#ff3d6a':'#3ad8ff',0,i*.9]),.2);q.led.visible=false;g.add(q.led);
  // cases by your side, with the crown you are all after
  const c=new THREE.Group();let m=flightCase(1.35,.8,.95,'#2f3a6e');m.position.set(-1.72,0,1.75);m.rotation.y=.25;c.add(m);m=flightCase(.95,.55,.75,'#7a2440');m.position.set(-1.68,.8,1.72);m.rotation.y=-.12;c.add(m);m=flightCase(1.2,.9,.8,'#2b2f42');m.position.set(-2.9,0,.6);m.rotation.y=-.3;c.add(m);
  put(c,B(.66,.12,.5),L('#5a1030'),-1.68,1.41,1.72,0,-.12);for(let i=0;i<9;i++){const a=i*.5;put(c,new THREE.TorusGeometry(.5+.05*(i%3),.035,5,20),L('#0e0c14'),2.2+Math.sin(a)*.08,.04+i*.012,.55+Math.cos(a)*.08,Math.PI/2)}
  m=new THREE.Group();put(m,B(1.1,.5,.7),L('#1b1826'),0,.25,0,-.35);put(m,B(.95,.36,.05),L('#4b4560'),0,.36,.36,-.35);m.position.set(1.95,0,3.55);m.rotation.y=-2.6;c.add(m);c.position.y=FLOOR;q.cases=flat(c);g.add(q.cases);
  q.cr=flat(crown());g.add(q.cr);
  q.li=new THREE.PointLight('#ffd7a0',30,16,1.4);q.li.position.set(-1.2,5,6.5);g.add(q.li);
  g.add(confetti(lo?40:120,{at:[2,5.6,1],box:[24,9.4,18],v:.75,size:.14,cols:['#ffd23d','#ff3d5a','#ffffff','#ff9a2e','#9a6aff'],k:.85}));
  g.add(q.em=motes(lo?60:170,{at:[2,4.4,2],box:[26,8.5,20],vel:[.12,.42,0],wob:.5,size:.085,c:'#ffd27a',c2:'#ffffff',a:.85,tw:.7}));
  q.ms=lo?[]:[mist(34,2.6,'#ffffff',.20,1),mist(30,2.2,'#ffffff',.16,1)];q.ms.forEach((m,i)=>{m.position.set(2,FLOOR-.05,-6+i*7.6);g.add(m)});
  q.i=-1;q.n=0;q.sp=0;q.g=g},
 tick(t,dt,S,q){
  const u=q.u,pa=!!(S.party&&S.party.on),bt=t/BEAT,b=Math.pow(1-bt%1,2.2);u.uBeat.value+=(b-u.uBeat.value)*Math.min(1,dt*22);S.lampK=0;S.boat.visible=false;q.bd.position.y=pa?LIFT:0;
  // another run is chosen: its posters, and its first boss steps up
  {const r=runNow(S);if(r!==q.run){q.run=r;q.L=LIST(r);q.draw();q.i=-1;q.n=0;for(let i=0;i<8;i++){q.map[i]=q.to[i]=i%q.L.length;q.turn[i]=.5;q.hot[i]=.4}}}
  if((q.n-=dt)<0){q.n=STEP;step(q,pa,S)}
  const k=Math.min(1,dt*2.6);q.key.lerp(q.k1,k);q.key2.lerp(q.k2,k);for(let i=0;i<3;i++)q.lit[i]=.90+.10*[q.key.r,q.key.g,q.key.b][i]+.02*b;
  // the shadows. The one who steps up comes from close to the lamp, where he is huge, and the one before him walks off
  const T=STEP-q.n,e=sm(clamp(T/1.5,0,1)),A=u.uA.value,D=u.uB.value;A.z=q.sa;A.w=clamp(T/.8,0,1)*clamp((STEP-T)/.55,0,1);A.y=(pa?8.1:8.7)*(q.tall?1:.92)*(1+(1-e)*.75);A.x=(pa?.40:.73)+Math.sin(T*.62)*.055+(1-e)*.22;
  const w=T/STEP;D.z=q.sb;D.w=.9*clamp(w*7,0,1)*clamp((1-w)*7,0,1);D.y=5.2+Math.abs(Math.sin(T*3.1))*.16;D.x=-.12+w*(pa?1.0:.5);
  // the lights
  const on0=BOARDS[q.b],hit=clamp(1.5-Math.abs(T-1.9),0,1),f=u.uF.value,U=q.bm.userData,c=q.c||(q.c=new THREE.Color()),o=q.o;
  for(let i=0;i<q.nb;i++){const a=q.aim[i],h=q.hp[i],x=i-(q.nb-1)/2,two=i===2||i===q.nb-2;let X,Y,Z;
   if(two&&T>.4){X=on0[0];Y=BY+1+(pa?LIFT:0);Z=on0[1]}else if(i%2){X=h.x*.35+Math.sin(t*.43+i*1.9)*6.5;Z=4+Math.cos(t*.37+i*1.3)*5;Y=FLOOR}else{X=h.x*1.5+Math.sin(t*.5+i*2.1)*5;Y=5+Math.sin(t*.61+i)*4.2;Z=12+Math.cos(t*.3+i)*3}
   const s=Math.min(1,dt*(two?3:2.2));a.x+=(X-a.x)*s;a.y+=(Y-a.y)*s;a.z+=(Z-a.z)*s;o.position.copy(h);o.lookAt(S.g.position.x+a.x,a.y,S.g.position.z+a.z);o.scale.setScalar(1);o.updateMatrix();q.head.setMatrixAt(i,o.matrix);
   c.copy(i%3===1?q.key2:q.key).lerp(WHITE,i%3===2?.5:.12).multiplyScalar((two?.8:.5)+.2*b);U.set(i,[h.x,h.y,h.z],[a.x,a.y,a.z],c,.14,two?1.15:1.0+.18*Math.abs(x)*.2)}
  // one light is for you
  {const hx=pa?0:.1,hz=pa?7.6:2.5;c.set('#ffe9c4').multiplyScalar(.52);U.set(q.nb,[hx+(pa?-3:4.2),9.2,hz-5.5],[hx,FLOOR,hz],c,.16,pa?5.2:1.45);f[0].set(hx,hz,pa?5.4:1.75,1.5)}U.done();q.head.instanceMatrix.needsUpdate=true;
  let n=1;for(let i=1;i<q.nb&&n<4;i+=2){const a=q.aim[i],g=clamp(1-(a.y-FLOOR)*1.5,0,1);f[n++].set(a.x,a.z,1.25,g*1.1)}
  for(let i=0;i<3;i++){const a=-.42+i*.05,p=u.uP.value[i];p.set(i===0?-.55+Math.sin(t*.4)*.18:i===1?1.35+Math.sin(t*.33+2)*.12:-1.1+Math.sin(t*.29+4)*.2,4.6+Math.sin(t*.5+i*2)*1.8,3.1,.85);void a}
  // posters turn over and glow
  for(let i=0;i<8;i++){const w=i===q.b?1:.42;let d=0;if(Math.abs(q.hot[i]-w)>.004){q.hot[i]+=(w-q.hot[i])*Math.min(1,dt*4);d=1}if(q.turn[i]>0){const p=q.turn[i];q.turn[i]=Math.max(0,p-dt/.6);if(p>.5&&q.turn[i]<=.5)q.map[i]=q.to[i];d=1}if(d)board(q,i)}q.bl.userData.u.uOn.value=q.b;
  // loudspeakers jump with the beat
  const SP=pa?[[-9.6,4.6,.95],[11.4,4.4,-.95]]:[[-2.55,-2.5,.12],[11.6,2.6,-.95]];let ci=0;for(let i=0;i<2;i++){const[x,z,r]=SP[i],m=q.st[i];m.position.set(x,FLOOR,z);m.rotation.y=r;for(let j=0;j<3;j++)for(const s of[-1,1]){const s0=.58*(1+.10*u.uBeat.value*(j?1:1.3));o.position.set(x+Math.cos(r)*s*.44+Math.sin(r)*.68,FLOOR+.78+j*1.62,z-Math.sin(r)*s*.44+Math.cos(r)*.68);o.rotation.set(0,r,0);o.scale.set(s0,s0,s0*(1+u.uBeat.value*1.2));o.updateMatrix();q.co.setMatrixAt(ci++,o.matrix)}}q.co.instanceMatrix.needsUpdate=true;
  q.sign.position.set(pa?.6:1.95,(pa?9.35:6.95)+.02*Math.sin(t*.8),pa?-6:-5.4);q.sign.scale.setScalar(pa?1.35:1);q.sign.rotation.set(0,pa?-.12:-.36,Math.sin(t*.7)*.012);q.sm.color.setScalar(.86+.16*u.uBeat.value);
  q.cases.visible=!pa;q.cr.visible=!pa;q.cr.position.set(-1.68,FLOOR+1.5+.05*Math.sin(t*1.7),1.72);q.cr.rotation.set(.12,t*.7,0);
  q.li.color.copy(q.key).lerp(WHITE,.55);q.li.intensity=34+5*b;for(const m of q.ms)m.userData.u.uC.value.copy(q.key);q.em.userData.u.uC.value.copy(q.key);
  // two fountains of sparks beside his poster
  if(q.sp>0){q.sp-=dt;const fx=S.game.fx,n=Math.min(4,dt*90*fx.density+R());for(const s of[-1,1])for(let i=0;i<n;i++){const p=on(q.b,s*(BW/2+.5),FLOOR+.1,.35),w=S.at(...p);fx.emit(w.x,w.y,w.z,(R()-.5)*1.3,5+R()*3.2,(R()-.5)*1.3,R()<.6?'#ffe08a':BD[q.L[q.i]].c,.75+R()*.5,9,.13+R()*.1,-.5,.3)}}
  u.uCam.value.copy(S.game.camera.position);S.g.worldToLocal(u.uCam.value)},
 // no sun in here. A little light from everywhere, in the colours of the boss
 late(S,g,q){if(g.sun)g.sun.intensity=.0;if(g.hemi){g.hemi.intensity=.95;g.hemi.color.copy(q.key).lerp(WHITE,.6);g.hemi.groundColor.copy(q.key2).lerp(DARK,.55)}g.scene.fog.color.copy(DARK)}};
const WHITE=new THREE.Color('#ffffff'),DARK=new THREE.Color('#0a0614');
// the corners, picture and brightness of one poster
function board(q,i){const w=BW/2*Math.max(.02,Math.abs(Math.cos(q.turn[i]*Math.PI))),p=q.pg.attributes.position,v=q.pg.attributes.uv,c=q.pg.attributes.color,k=q.map[i],x=k%q.pc,y=q.pr-1-(k/q.pc|0);[[-1,0],[1,0],[1,1],[-1,1]].forEach(([a,b],j)=>{p.setXYZ(i*4+j,...on(i,a*w,BY+b*BH,0));v.setXY(i*4+j,(x+(a+1)/2)/q.pc,(y+b)/q.pr);const h=q.hot[i];c.setXYZ(i*4+j,h,h,h)});p.needsUpdate=v.needsUpdate=c.needsUpdate=true}
function step(q,pa,S){const N=q.L.length;q.i=(q.i+1)%N;const B0=BD[q.L[q.i]],W=B0.bs.map(w=>shadowOf(w[0]));q.k1.set(B0.c);q.k2.set(B0.c2);q.sa=KEYS.indexOf(W[0]);q.tall=W[0]!=='will';const o=W[1]||shadowOf(BD[q.L[(q.i+3)%Math.min(8,N)]].bs[0][0]);q.sb=KEYS.indexOf(o);
 // alone you only see the four boards on the right, so the next boss always gets one of those
 const at=q.map.indexOf(q.i);q.b=at>=0&&(pa||at<4)?at:pa?q.i%8:(q.b===undefined?0:q.b+1)%4;if(q.map[q.b]!==q.i){const o=q.to.indexOf(q.i);if(o>=0&&o!==q.b){q.to[o]=q.to[q.b];q.turn[o]=1}q.to[q.b]=q.i;q.turn[q.b]=1}if(q.i||q.st0)q.sp=1.3;q.st0=1;void S;void KT}
