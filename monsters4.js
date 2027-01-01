// "Dead Air", the last one: the Announcer. A news desk that walks on fourteen polished shoes, and a presenter who never puts his paper down.
// He is a piece of a studio, not a person: from behind he is a painted board with a strut. Original design, modelled in code.
// state: speed, st 1 (hunting: the red lamp), read 0..1 (he lowers the paper a little), torch 0..1 (light on his paper). opts: name, art {sheetFront,sheetBack,sheetShade,deskLogo}
import * as THREE from 'three';
import {TAU,V,lerp,clamp,paint,at,tube,grid,mesh,tone,look,glow,keep,part,halo,blob,foot,ramp,to} from './monsters.js';
const S=(r,a=16,b=12)=>new THREE.SphereGeometry(r,a,b),B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),N=14;
const tex=(a,n,...q)=>{if(!a||!a[n])return null;try{const t=new THREE.CanvasTexture(a[n](...q));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}catch(e){return null}};

function announcer(o={}){
 const root=new THREE.Group(),desk=new THREE.Group();root.add(desk);const mat=look('lacquer'),cloth=look('matte'),wood=tone('#5A3A22',2.4,.30,2.2),edge=tone('#2c1c12',2.4,.2,4),chrome=tone('#8d9094',2.4,.16,3),raw=tone('#8a7352',2.4,.22,3),batten=tone('#6f5a3e',2.4),suit=tone('#33363f',1.4,.18,3),shirt='#c9c2b0',tie='#6E1F22';
 // the desk: curved towards you, 3 m wide. F is the z of its front at x
 const F=x=>.50-.135*x*x,DW=1.5;
 desk.add(part('ann.desk',()=>{const L=[],face=(y0,y1,out,c,n=18)=>L.push(paint(grid(1,n,(u,v)=>{const x=(v-.5)*2*DW;return[x,lerp(y0,y1,u),F(x)+out]}),c));
  face(.34,.96,0,wood);face(.325,.385,.014,chrome);face(.86,.895,.016,chrome);
  // the top, with a lip, a chip out of its edge, and the ends
  L.push(paint(grid(3,18,(u,v)=>{const x=(v-.5)*2*(DW+.05);return[x,1.05,lerp(-.42,F(x)+.07,u)]}),wood),paint(grid(1,18,(u,v)=>{const x=(v-.5)*2*(DW+.05),c=Math.abs(x+.92)<.10?.03:0;return[x,lerp(.955+c,1.05,u),F(x)+.07-c]}),edge));
  for(const s of[-1,1]){L.push(paint(grid(2,3,(u,v)=>[s*DW,lerp(.34,.96,u),lerp(-.42,F(DW),v)]),wood),paint(at(B(.07,.10,.66),s*(DW+.02),1.0,-.11),edge))}
  // from behind: raw board and battens
  L.push(paint(at(B(2.96,.62,.02),0,.65,-.41),raw));for(const x of[-1.1,0,1.1])L.push(paint(at(B(.07,.60,.03),x,.65,-.43),batten));
  // a clock that stopped
  const cx=-1.02,cz=F(cx)+.012,ry=.266;L.push(paint(at(new THREE.CylinderGeometry(.135,.135,.03,16),cx,.63,cz,Math.PI/2,0,ry),chrome),paint(at(new THREE.CircleGeometry(.115,16),cx-.005,.63,cz+.02,0,-ry),'#b5ac92',2),paint(at(B(.012,.075,.006),cx-.022,.655,cz+.026,0,-ry,.5),'#14110e',2),paint(at(B(.010,.10,.006),cx+.028,.66,cz+.028,0,-ry,-.62),'#14110e',2));
  // the microphone, a pile of pages, and the lamp that shines on his paper
  L.push(paint(at(new THREE.CylinderGeometry(.07,.085,.025,10),-.78,1.065,.18),edge),paint(tube([V(-.78,1.07,.18),V(-.78,1.24,.18),V(-.70,1.36,.17)],.011,{n:6,m:5}),chrome),paint(at(new THREE.CylinderGeometry(.034,.034,.14,8),-.655,1.405,.165,.2,0,-.85),'#1a1a1c',2),paint(at(new THREE.TorusGeometry(.036,.006,4,10),-.675,1.385,.167,Math.PI/2,-.85),chrome));
  for(let i=0;i<4;i++)L.push(paint(at(B(.24,.010,.31),1.16+.01*i,1.056+i*.011,-.10,0,.1*i-.2,0),i%2?'#9f967d':'#b0a78c',2));
  L.push(paint(at(new THREE.CylinderGeometry(.085,.10,.03,10),.84,1.065,.24),edge),paint(tube([V(.84,1.07,.24),V(.98,1.34,.30),V(.94,1.66,.40),V(.80,1.78,.44)],.013,{n:8,m:5}),chrome),paint(at(new THREE.CylinderGeometry(.045,.115,.15,10,1,true),.735,1.735,.435,.35,0,-1.0),'#3c4a40',2));
  // the two lamps of the studio: their boxes
  for(const s of[-1,1])L.push(paint(at(B(.15,.085,.07),s*.10+1.08,.70,F(s*.10+1.08)+.02,0,.27),'#121214',2));return L},mat));
 const front=(w,h,x,y,out)=>{const g=grid(1,6,(u,v)=>{const X=x+(v-.5)*w;return[X,y+(u-.5)*h,F(X)+out]}),uv=[];for(let i=0;i<=1;i++)for(let j=0;j<=6;j++)uv.push(j/6,i);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g},lt=tex(o.art,'deskLogo'),logo=new THREE.Mesh(keep('ann.logo',()=>front(.88,.44,0,.625,.008)),new THREE.MeshLambertMaterial(lt?{map:lt,side:THREE.DoubleSide}:{color:'#4a2f1b',side:THREE.DoubleSide}));desk.add(logo);
 // the presenter: chest up, too broad in the shoulders, neat, and flat at the back
 desk.add(part('ann.man',()=>{const L=[],back=-.33,sh=u=>u<.5?lerp(.47,.50,u*2):lerp(.50,.115,Math.pow((u-.5)*2,1.7));
  L.push(paint(grid(12,12,(u,v)=>{const a=v*Math.PI,w=sh(u),y=1.02+u*.72;return[Math.cos(a)*w,y-(u>.5?.05*Math.cos(a)**2:0),back+Math.sin(a)*(.27-.12*u)]}),suit));
  const g=new THREE.Shape();g.moveTo(-.47,1.0);g.lineTo(-.505,1.38);g.quadraticCurveTo(-.45,1.62,-.13,1.72);g.lineTo(-.10,1.80);g.quadraticCurveTo(-.17,1.86,-.16,2.04);g.quadraticCurveTo(-.14,2.22,0,2.23);g.quadraticCurveTo(.14,2.22,.16,2.04);g.quadraticCurveTo(.17,1.86,.10,1.80);g.lineTo(.13,1.72);g.quadraticCurveTo(.45,1.62,.505,1.38);g.lineTo(.47,1.0);L.push(paint(at(new THREE.ExtrudeGeometry(g,{depth:.03,bevelEnabled:false,curveSegments:5}),0,0,back-.03),(x,y,z)=>z>back-.005?[.006,.005,.005]:raw(x,y,z),2));
  L.push(paint(at(B(.05,1.35,.035),0,1.50,back-.17,.20),batten),paint(at(B(.30,.05,.03),0,1.95,back-.045),batten),paint(at(B(.05,.04,.24),0,1.10,back-.16),batten));
  // shirt, collar, tie, lapels: everything a tailor can do
  const q=(P,c)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));g.computeVertexNormals();L.push(paint(g,c,1.4))},zz=-.055;q([[-.13,1.70,-.15],[.13,1.70,-.15],[0,1.14,zz+.01]],shirt);for(const s of[-1,1]){q([[s*.13,1.71,-.15],[s*.02,1.68,-.11],[s*.10,1.61,-.10]],'#ded6c2');q([[s*.13,1.69,-.14],[s*.255,1.50,-.09],[s*.01,1.12,zz+.02]],'#25272e');q([[s*.255,1.50,-.09],[s*.16,1.47,-.065],[s*.20,1.57,-.11]],'#25272e')}
  q([[-.035,1.66,-.105],[.035,1.66,-.105],[.025,1.60,-.095]],tie);q([[-.035,1.66,-.105],[.025,1.60,-.095],[-.025,1.60,-.095]],tie);q([[-.025,1.60,-.095],[.025,1.60,-.095],[.055,1.18,zz+.02]],tie);q([[-.025,1.60,-.095],[.055,1.18,zz+.02],[-.055,1.18,zz+.02]],tie);return L},cloth));
 // the sheet of paper, with the two grey gloves that hold it. Everything that moves about him is here
 const pap=new THREE.Group();pap.position.set(0,1.42,.14);desk.add(pap);const PW=.90,PH=1.20,PY=.42,zOf=(x,y)=>-.05*x*x+.018*Math.sin(y*2.2+x)+.03*Math.max(0,x*y-.55);
 // flip: the other side of it. It is printed upside down, so that it reads the right way when he tips the paper over
 const sheet=(flip,out)=>{const g=new THREE.PlaneGeometry(PW,PH,6,6);if(flip)g.rotateX(Math.PI);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,out+zOf(p.getX(i)/PW*2,p.getY(i)/PH*2));g.computeVertexNormals();g.translate(0,PY,0);return g};
 const col=(t,c)=>new THREE.MeshLambertMaterial(t?{map:t,emissive:'#D8CFB4',emissiveMap:t,emissiveIntensity:.05}:{color:c,emissive:c,emissiveIntensity:.05}),nm=o.name||'',fm=col(tex(o.art,'sheetFront',nm),'#D8CFB4'),bm=col(tex(o.art,'sheetBack',nm),'#cfc6aa');pap.add(new THREE.Mesh(keep('ann.sheet',()=>sheet(false,0)),fm),new THREE.Mesh(keep('ann.sheetb',()=>sheet(true,-.004)),bm));
 // light through the paper: the shadow of a head that is not where a head should be
 const sm=new THREE.MeshBasicMaterial({map:tex(o.art,'sheetShade')||shadeTex(),transparent:true,opacity:0,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),shade=new THREE.Mesh(keep('ann.shade',()=>sheet(false,.003)),sm);shade.visible=false;pap.add(shade);
 const gl=tone('#77746e',1.4,.14,5),arms=[-1,1].map(s=>{const g=new THREE.Group();g.add(part('ann.arm'+s,()=>{const L=[paint(tube([V(s*.52,-.20,-.36),V(s*.66,-.42,-.10),V(s*.60,-.16,.02),V(s*.515,.10,.012)],u=>.085-.030*u,{n:10,m:8}),suit),paint(at(new THREE.CylinderGeometry(.050,.050,.05,8),s*.512,.125,.012,0,0,s*.2),shirt,1.4)];
   L.push(paint(at(S(.058,8,6),s*.485,.20,.012,0,0,s*.25,.62,1.2,.55),gl));for(let i=0;i<4;i++)L.push(paint(tube([V(s*.475,.155+i*.034,.030),V(s*.425,.16+i*.036,.040),V(s*.375,.157+i*.036,.018)],.0165,{n:4,m:5}),gl));L.push(paint(tube([V(s*.48,.22,-.02),V(s*.44,.245,-.05),V(s*.39,.25,-.045)],.018,{n:3,m:5}),gl));return L},cloth));pap.add(g);return g});
 // green while he reads, red while he hunts. They do not blink
 const tally=i=>{const x=1.08+(i?.10:-.10),m=new THREE.Mesh(keep('ann.tally'+i,()=>at(B(.115,.05,.02),x,.70,F(x)+.058,0,.27)),OFF[i]);desk.add(m);return m},ON=[glow('#7fe0a0'),glow('#ff4a42')],OFF=[glow('#0a1a10'),glow('#1e0708')],gr=tally(0),rd=tally(1),bulb=new THREE.Mesh(keep('ann.bulb',()=>at(S(.055,8,6),.71,1.715,.44)),glow('#FFD9A0')),hl=halo('#a8741f');hl.position.set(.68,1.69,.46);desk.add(bulb,hl);
 // fourteen shoes in two draws: flat ones, and ones with a heel. Every pair is odd, and one belongs to a child. The socks go up into the dark
 const sock='#15141a',sole='#0b0908',shoe=h=>{const L=[paint(grid(8,8,(u,v)=>{const a=v*TAU,c=Math.cos(a),s=Math.sin(a),w=.050*Math.pow(Math.sin(Math.min(1,u*.93+.07)*Math.PI),.45)+(u>.55&&!h?.006:0),top=u<.42?.085:lerp(.085,.038,ramp(u,.42,.75)),y0=h*(1-ramp(u,.15,.62));return[c*w,y0+.022+(s>0?s*top*(h&&u>.34?.62:1):0),-.13+u*.33]}),'#ffffff',2.4),paint(at(B(.080,.016,.19),0,.010,.09),sole,2)];
  if(h)L.push(paint(at(new THREE.CylinderGeometry(.024,.014,h+.02,6),0,(h+.02)/2,-.105),sole,2));else L.push(paint(at(B(.078,.028,.085),0,.014,-.085),sole,2));L.push(paint(tube([V(0,h+.05,-.075),V(0,h+.20,-.085),V(0,.62,-.08)],u=>.040+.012*u,{n:5,m:7}),sock,1.4));return mesh(L,null).geometry},kinds=[0,0],SC=['#5a3222','#1f1c2a','#7a2428','#35353d','#8a6038','#17171c','#5e4436'],sh=[];
 for(let i=0;i<N;i++){const k=[0,1,0,0,1,0,1,0,0,1,0,1,0,0][i],x=(i-(N-1)/2)*.208+(i%2?-.022:.022),kid=i===8;sh.push({k,i:kinds[k]++,x,z:F(x)-.24-.14*(i%2),p:i/N,toe:0,s:kid?.62:[1,.9,1.08,.96][i%4],c:kid?'#b0342c':SC[i%7]})}
 const im=[0,1].map(k=>{const m=new THREE.InstancedMesh(keep('ann.shoe'+k,()=>shoe(k?.055:0)),look('lacquer:i'),kinds[k]);m.frustumCulled=false;root.add(m);return m}),C=new THREE.Color();for(const q of sh)im[q.k].setColorAt(q.i,C.set(q.c));
 root.add(blob(1.75,.85));
 const WH=new THREE.Color('#fff'),PA=new THREE.Color('#D8CFB4'),O=new THREE.Object3D(),st={w:0,ry:null,yw:0,ho:0,r0:0,tp:9,q:0,li:0},light=V(.15,1.75,.95),tap=(t)=>{const u=st.tp-t;return u>0&&u<.16?Math.sin(u/.16*Math.PI):0};
 return{root,h:2.3,light,lc:'#FFD9A0',
  // the next name he reads
  setName(n){for(const[m,k]of[[fm,'sheetFront'],[bm,'sheetBack']]){const t=tex(o.art,k,n);if(!t)continue;if(m.map)m.map.dispose();else{m.color.set('#fff');m.emissive.set('#D8CFB4')}m.map=m.emissiveMap=t;m.needsUpdate=true}},
  update(dt,s){st.w+=dt;const sc=s.sc,full=!!(s.scare&&!s.soft),sp=s.scare?0:s.speed||0,hunt=s.st===1,ry=root.rotation.y;
   let w=0;if(st.ry!==null&&dt>0){let d=ry-st.ry;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;w=clamp(d/dt,-3,3)}st.ry=ry;st.yw=to(st.yw,w,8,dt);
   // he notices: every shoe stops at once. Then all the toes turn
   const halt=hunt&&!s.scare&&s.n<.5,tn=hunt?ramp(s.n,.5,.9):1;for(const q of sh)q.toe=halt?q.toe-w*dt:q.toe*Math.exp(-dt*(hunt?9*tn:5));
   const mv=!halt&&(sp>.08||Math.abs(st.yw)>.12),quiet=!mv&&!halt&&!s.scare;st.li=to(st.li,mv?1:0,7,dt);
   // each shoe has its own road when he turns: the outer ones walk further. The wave runs from left to right
   const du=.62,fq=Math.max(1.1,sp*du/.52),t1=(st.w%1.5)/1.5*(N+2);if(mv)st.q=(st.q+dt*fq)%1;
   for(const q of sh){const A=clamp((sp-st.yw*q.x)*du/fq,-.62,.62),f=foot(st.q-q.p,du,A,.10),t=t1-q.p*N;let rx=f.up?-.25*f.y*10*st.li:0;if(quiet&&t>0&&t<1)rx-=.22*Math.sin(t*Math.PI);
    O.position.set(q.x,f.y*st.li,q.z+f.z*st.li);O.rotation.set(rx,clamp(q.toe,-.9,.9)+(q.i%3-1)*.05,0);O.scale.set(q.s,q.s>.8?q.s:1,q.s);O.updateMatrix();im[q.k].setMatrixAt(q.i,O.matrix)}for(const m of im)m.instanceMatrix.needsUpdate=true;
   // the desk stays level like a tray. Only his hands and the paper are alive
   const tor=clamp(s.torch||0,0,1),r=clamp(s.read||0,0,1);if(r>.85&&st.r0<=.85)st.tp=0;st.r0=r;st.tp+=dt;const tk=tap(.12)+tap(.40),tr=tor*(Math.sin(st.w*31)+Math.sin(st.w*23.7))*.013;
   pap.position.set(0,1.42-.08*r,.14);pap.rotation.set(-.07+Math.sin(st.w*1.257)*.017*(halt?0:1)+.03*r,tr*.6,tr);arms[1].position.set(-.02*tk,0,.035*tk);
   shade.visible=tor>.01;sm.opacity=.85*tor;const red=hunt||s.scare;gr.material=red?OFF[0]:ON[0];rd.material=red?ON[1]:OFF[1];hl.visible=bulb.visible=!s.stun;hl.scale.setScalar(.85);light.y=s.stun?-3:1.75;
   let a=0;if(full){a=ramp(sc,.50,.86);const b=ramp(sc,1.20,1.60);pap.position.set(0,lerp(1.42,2.04,a),lerp(.14,.34,a)+.22*b);pap.rotation.set(lerp(-.07,Math.PI-.02,a),0,0)}
   else if(s.scare){a=ramp(sc,.15,.85);pap.position.set(0,lerp(1.42,1.38,a),lerp(.14,.30,a));pap.rotation.set(lerp(-.07,1.42,a),0,0);a=0}
   // a torch on the sheet: the paper itself goes darker, or the shadow behind it would be lost in the light
   fm.color.copy(fm.map?WH:PA).multiplyScalar(1-.6*tor);fm.emissiveIntensity=bm.emissiveIntensity=.05+.40*a;arms[0].visible=arms[1].visible=a<.5}}}
// used when the shade picture is missing: lamp light, and a head that hangs too low and to one side
let ST=null;function shadeTex(){if(ST)return ST;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(30,24,4,32,32,46);g.addColorStop(0,'#ffe6b4');g.addColorStop(1,'#b88f54');x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle='rgba(58,40,22,.78)';x.beginPath();x.ellipse(21,42,8.5,11,.35,0,7);x.fill();x.beginPath();x.moveTo(8,64);x.quadraticCurveTo(12,53,22,53);x.quadraticCurveTo(36,55,39,64);x.fill();ST=new THREE.CanvasTexture(c);ST.colorSpace=THREE.SRGBColorSpace;return ST}
export const MORE4={announcer};
