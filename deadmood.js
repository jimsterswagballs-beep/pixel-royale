// v122 "Dead Air", the mood: what makes the dark feel as if it were full.
//  mist        low fog that only shows where a torch touches it, and dust that hangs in the beam
//  audience    people sit in front of the televisions in the towns. They look at the screen. Look away, and they look at you
//  the eye     something in the sky opens when the programme starts. When the lights go out for good it stays open
// All of it is made on your own machine. Nothing here can hurt anybody, and nothing here is sent.
import * as THREE from 'three';
import * as W from './world.js';
import {mulberry32,clamp,lerp} from './data.js';
import {WET,paint,at,tube,mesh,vn,V} from './monsters.js';
const R=Math.random,TAU=Math.PI*2,D=(a,b,c,d)=>Math.hypot(a-c,b-d);
const low=g=>(g.app.settings||{}).fear==='Low',Q=g=>(g.app.settings||{}).quality;
// how much torch light arrives at a point, for things that are not lit by the scene
const BEAM=`uniform vec3 uTp,uTd;uniform float uTi,uLit;float beam(vec3 p){vec3 q=p-uTp;float l=length(q)+.001,c=dot(q/l,uTd);return uTi*smoothstep(.86,.965,c)*pow(clamp(1.-l/30.,0.,1.),1.7);}`;
const mistMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{uT:{value:0},uTp:{value:V(0,0,0)},uTd:{value:V(0,0,-1)},uTi:{value:0},uLit:{value:0},uK:{value:0}},
 vertexShader:BEAM+`attribute vec4 aP;attribute float aS;varying vec2 vU;varying float vL,vA;void main(){vU=uv;vec3 c=aP.xyz,e=c-cameraPosition;float d=length(e.xz);vec3 rt=normalize(vec3(-e.z,0.,e.x));vec3 p=c+rt*position.x*aS+vec3(0.,position.y*aS*.34,0.);vA=aP.w*smoothstep(1.2,5.,d)*(1.-smoothstep(17.,25.,d));vL=beam(mix(c,p,.6))+uLit;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform float uT,uK;varying vec2 vU;varying float vL,vA;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 q=vU*2.-1.;float e=clamp(1.-dot(q,q),0.,1.),s=n(vU*vec2(4.,2.)+uT*.13)*.6+n(vU*vec2(9.,5.)-uT*.2)*.4;float a=e*e*smoothstep(.22,.85,s)*vA*uK;gl_FragColor=vec4(vec3(.60,.64,.68)*(.0035+vL*.55),a*(.16+min(vL,1.)*.6));}`});
const dustMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uC:{value:V(0,0,0)},uTp:{value:V(0,0,0)},uTd:{value:V(0,0,-1)},uTi:{value:0},uLit:{value:0},uPx:{value:1}},
 vertexShader:BEAM+`uniform float uT,uPx;uniform vec3 uC;varying float vL;void main(){vec3 b=vec3(13.,7.,13.),p=position*b+vec3(sin(uT*.21+position.y*9.)*.9,-uT*.10,cos(uT*.17+position.x*8.)*.9);p=mod(p-uC+b*.5,b)-b*.5+uC;vec4 m=viewMatrix*vec4(p,1.);vL=beam(p)*smoothstep(.35,1.2,-m.z);gl_PointSize=uPx*(.8+fract(position.x*91.)*1.4)/max(.4,-m.z);gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying float vL;void main(){vec2 q=gl_PointCoord*2.-1.;float a=clamp(1.-dot(q,q),0.,1.);gl_FragColor=vec4(vec3(1.,.95,.84)*a*vL*.62,1.);}`});
// ------------------------------------------------------------------ somebody watching television. One shape, drawn up to 24 times
let WG=null;export function watcher(){if(WG)return WG;const cloth=(x,y,z)=>{const n=vn(x*5,y*4,z*5),q=clamp(1-y*.8,0,1);return[.10+.09*n-.03*q,.095+.08*n-.03*q,.10+.08*n-.02*q]},pale=(x,y,z)=>{const n=vn(x*14,y*14,z*14);return[.40+.12*n,.385+.11*n,.35+.10*n]};cloth.mt=1;
 const g=new THREE.LatheGeometry(new THREE.SplineCurve([[.58,0],[.52,.10],[.40,.42],[.30,.82],[.31,1.02],[.20,1.17],[.08,1.23]].map(q=>new THREE.Vector2(...q))).getPoints(16),22),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),k=1+.09*Math.sin(a*6+y*2)*clamp(1-y,0,1)+.06*(vn(x*5,y*5,z*5)-.5);p.setXYZ(i,x*k,y,z*k*.86+y*y*.10)}g.computeVertexNormals();
 const L=[paint(g,cloth)];
 // a cloth over the head, open at the front, and a face as smooth as an egg with a line where the mouth was sewn
 const hg=new THREE.SphereGeometry(.205,18,14),hp=hg.attributes.position;for(let i=0;i<hp.count;i++){const x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);hp.setXYZ(i,x*.90,y*1.20,z-.045)}hg.computeVertexNormals();L.push(paint(at(hg,0,1.40,.13,.22),cloth));L.push(paint(at(new THREE.SphereGeometry(.165,18,14),0,1.375,.215,.22,0,0,.88,1.22,.80),pale));
 for(const s of[-1,1])L.push(paint(at(new THREE.SphereGeometry(.036,10,8),s*.062,1.415,.330,.1,0,0,1,1.25,.45),'#050404'));L.push(paint(tube([V(-.055,1.285,.328),V(0,1.277,.342),V(.055,1.285,.328)],.0065,{n:8,m:4}),'#1a0c0c'));for(let i=0;i<5;i++)L.push(paint(at(new THREE.CylinderGeometry(.0035,.0035,.034,4),-.042+i*.021,1.281,.340,0,0,.35),'#120808'));
 // hands folded in the lap
 for(const s of[-1,1]){L.push(paint(tube([V(s*.27,1.02,.08),V(s*.36,.76,.22),V(s*.08,.60,.44)],.062,{n:12,m:8,bump:(u,a)=>.12*Math.sin(u*30+a)}),cloth));L.push(paint(at(new THREE.SphereGeometry(.06,8,6),s*.04,.585,.47,0,0,0,1.1,.6,1),pale))}
 const m=mesh(L,WET());WG={g:m.geometry,m:m.material};WG.m.shininess=14;return WG}
const eyeMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{uT:{value:0},uO:{value:0},uL:{value:new THREE.Vector2()},uR:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uT,uO,uR;uniform vec2 uL;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1)*.3+n(p*4.3)*.15;}
 void main(){vec2 p=u;p+=(vec2(fb(p*3.+uT*.05),fb(p*3.+9.-uT*.05))-.5)*.10;float x=clamp(1.-p.x*p.x*1.15,0.,1.),up=.62*pow(x,.75)*uO,lo=.44*pow(x,.9)*uO;float in_=smoothstep(0.,.05,up-p.y)*smoothstep(0.,.05,p.y+lo)*step(.02,x)*step(.01,uO);
  vec2 q=p-uL;float r=length(q),a=atan(q.y,q.x);float ve=pow(1.-abs(2.*fb(vec2(a*2.4,length(p)*3.+a))-1.),9.)*smoothstep(.22,.8,length(p));float sk=fb(p*7.)*.6+fb(p*19.)*.4;vec3 sc=mix(vec3(.13,.120,.095),vec3(.20,.020,.018),clamp(ve*1.3+smoothstep(.45,.95,length(p))*.55,0.,1.))*(1.12-.85*length(p))*(.6+.7*sk);
  float fi=.45+.55*n(vec2(a*16.,r*7.-uT*.1));vec3 ir=mix(vec3(.26,.15,.030),vec3(.12,.020,.010),clamp(smoothstep(.10,.27,r)+uR*.6,0.,1.))*fi*1.3;float pu=.085+.02*sin(uT*1.3)-.03*uR;vec3 c=mix(ir,sc,smoothstep(.27,.295,r));c*=1.-.8*(1.-smoothstep(.25,.30,abs(r-.28)*6.+.25));c*=smoothstep(pu,pu+.02,r);c+=vec3(.30)*smoothstep(.035,.015,length(q-vec2(-.07,.08)));
  float sh=smoothstep(0.,.30,up-p.y);c*=.25+.75*sh;float halo=exp(-pow(length(u*vec2(.85,1.25)),2.)*3.2)*.10*uO;c=c*in_*.62+vec3(.10,.022,.012)*halo*(1.-in_);float al=clamp(in_*.96+halo*2.,0.,1.)*smoothstep(1.,.8,max(abs(u.x),abs(u.y)));gl_FragColor=vec4(c,al);}`});
export const moodMethods={
 moSetup(){const d=this.dr,q=Q(this),mob=!!this.app.mobile,n=q==='Low'?0:mob||q==='Medium'?9:16,m=d.mo={eye:null,sets:[],aT:1,eO:0,eW:0,eN:0,st:0,sting:-99};
  if(n){const g=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);m.P=new Float32Array(n*4);const s=new Float32Array(n);for(let i=0;i<n;i++){s[i]=6.5+R()*5;m.P[i*4+1]=-999}g.setAttribute('aP',m.a=new THREE.InstancedBufferAttribute(m.P,4));g.setAttribute('aS',new THREE.InstancedBufferAttribute(s,1));g.instanceCount=n;m.fog=new THREE.Mesh(g,mistMat());m.fog.frustumCulled=false;m.fog.renderOrder=6;m.fog.visible=false;d.g.add(m.fog)}
  if(q!=='Low'){const c=mob?70:150,a=new Float32Array(c*3);for(let i=0;i<c*3;i++)a[i]=R();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));m.dust=new THREE.Points(g,dustMat());m.dust.frustumCulled=false;m.dust.renderOrder=7;m.dust.visible=false;d.g.add(m.dust)}
  // who sits where: the same for everybody, because the televisions are
  const r=mulberry32(this.seed+4411);if(!low(this))for(const t of d.tvs){if(r()>.62)continue;const k=3+(r()*5|0),L=[];for(let i=0;i<k*3&&L.length<k;i++){const a=t.ry+(r()-.5)*1.7,l=2.3+r()*3.2,x=t.x+Math.sin(a)*l,z=t.z+Math.cos(a)*l,y=W.groundStatic(x,z,t.y+.8,.3,.6);if(Math.abs(y-t.y)>.8||W.blockedStatic(x,y+.15,z,.38,1.3,.3)||L.some(o=>D(o.x,o.z,x,z)<.95))continue;L.push({x,y,z,yaw:Math.atan2(t.x-x,t.z-z),y0:Math.atan2(t.x-x,t.z-z),s:.88+r()*.22,l:0})}if(L.length>1)m.sets.push({t,L,on:false,gone:false})}
  if(m.sets.length){const w=watcher();m.im=new THREE.InstancedMesh(w.g,w.m,24);m.im.count=0;m.im.frustumCulled=false;m.im.visible=false;d.g.add(m.im)}
  if(!low(this)){m.eye=new THREE.Mesh(new THREE.PlaneGeometry(104,70),eyeMat());m.eye.renderOrder=-5;m.eye.frustumCulled=false;m.eye.visible=false;d.g.add(m.eye)}},
 // the watchers' shape is shared: it must survive the clean-up of the match
 moClear(d){const m=d.mo;if(!m)return;if(m.im){d.g.remove(m.im);m.im.dispose()}d.mo=null},
 // a monster got you: the film, and then the card that says who you were
 drCaught(ty){const d=this.dr,me=this.me;if(!d||this.over||!me.char||this.noIntro)return;const o=d.mon.find(q=>q.ty===ty),h=this.hud;h.pendingElim&&(h.pendingElim.at=performance.now()+1e8);setTimeout(()=>{const back=()=>{if(h.pendingElim)h.pendingElim.at=performance.now()};if(this.dr!==d||this.over||this.vicShow||!this.running){back();return}if(d.scare)this.drScareEnd();if(!this.filmPlay('dd_caught',[me],[],back,{ty,key:o&&o.key||''}))back()},low(this)?1300:1500)},
 moEye(s,big){const m=this.dr&&this.dr.mo;if(!m||!m.eye)return;if(m.eW<=0)this.dr.snd.play&&this.audio.ctx&&this.dr.snd.at('sky',{x:this.me.pos.x,y:this.me.pos.y+9,z:this.me.pos.z-6},big?1.5:1.1);m.eW=s;m.big=big?1:0;const a=Math.atan2(this.storm.cx-this.me.pos.x,this.storm.cz-this.me.pos.z);m.ea=big?a:this.me.yaw+Math.PI+(R()-.5)*.9},
 moTick(dt,nd,hunted){const d=this.dr,m=d&&d.mo;if(!m)return;const me=this.me,cam=this.camera,c=cam.position,on=d.k>.8&&!this.over,T=d.tl;m.t=(m.t||0)+dt;
  // a chord out of nowhere, the first moment something steps into your light
  if(on&&me.alive&&nd<24&&hunted&&this.t-m.sting>34&&!d.scare&&!d.meet){for(const q of d.mon){if(q.gone>0||q.tgt!==me.id)continue;const dx=q.x-c.x,dz=q.z-c.z,l=Math.hypot(dx,dz)||1;if(l<24&&(-Math.sin(me.yaw)*dx-Math.cos(me.yaw)*dz)/l>.80&&W.losClear(c.x,c.y,c.z,q.x,q.y+1.4,q.z)){m.sting=this.t;d.snd.at('sting',me.pos,.62);d.fear=Math.min(1,d.fear+.3);break}}}
  const ti=T?T.intensity/23:0,lit=(d.safe?.35:0)+(d.bolt>0?.9:0);
  if(m.fog){const f=m.fog;f.visible=on&&!d.inH;if(f.visible){const P=m.P,n=P.length/4;for(let i=0;i<n;i++){const o=i*4;let x=P[o],z=P[o+2];x+=dt*.34;z+=dt*.17;const l=D(x,z,c.x,c.z);if(l>25||P[o+1]<-900){const a=P[o+1]<-900?R()*TAU:cam.rotation.y+Math.PI+(R()-.5)*3.6,q=P[o+1]<-900?4+R()*20:15+R()*9;x=c.x+Math.sin(a)*q;z=c.z+Math.cos(a)*q;P[o+3]=0}P[o]=x;P[o+2]=z;P[o+1]=Math.max(W.H(x,z),W.FLOOD.y)+.55;P[o+3]=Math.min(1,P[o+3]+dt*.4)}m.a.needsUpdate=true;const u=f.material.uniforms;u.uT.value=m.t;u.uK.value=.85*d.k;u.uTp.value.copy(T.position);u.uTd.value.copy(d.dir||u.uTd.value);u.uTi.value=ti;u.uLit.value=lit*.4}}
  if(m.dust){const f=m.dust;f.visible=on&&ti>.05;if(f.visible){const u=f.material.uniforms;u.uT.value=m.t;u.uC.value.copy(c);u.uTp.value.copy(T.position);u.uTd.value.copy(d.dir||u.uTd.value);u.uTi.value=ti;u.uPx.value=this.renderer.domElement.height*.020}}
  // ---- the audience
  if(m.im){const fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw);if((m.aT-=dt)<0){m.aT=.12;let n=0;const M=m.M||(m.M=new THREE.Matrix4()),q0=m.q||(m.q=new THREE.Quaternion()),U=V(0,1,0),p0=V(0,0,0),s0=V(1,1,1);
    for(const s of m.sets){if(s.gone||!on){continue}const q=D(s.t.x,s.t.z,c.x,c.z);if(q>46){s.on=false;continue}
     for(const w of s.L){if(n>=24)break;const dx=w.x-c.x,dz=w.z-c.z,l=Math.hypot(dx,dz)||1,see=(fx*dx+fz*dz)/l>.55,far=D(w.x,w.z,me.pos.x,me.pos.z);
      if(!see&&l<30&&me.alive){w.l+=.12;if(w.l>1.1+w.s){w.turn=1;w.yaw=Math.atan2(-dx,-dz)+(w.s-1)*.5;if(d.ins>.35&&far>3.4&&R()<.05){const X=w.x-dx/l*.8,Z=w.z-dz/l*.8;if(!W.blocked(X,w.y+.2,Z,.35,1.3,.3)&&Math.abs(W.H(X,Z)-W.H(w.x,w.z))<.4){w.x=X;w.z=Z}}}}
      else if(see){w.l=0;if(w.turn&&!w.saw&&l<13){w.saw=1;if(!s.told){s.told=1;d.snd.at('whisper',{x:w.x,y:w.y+1.2,z:w.z},1.5);d.ins=Math.min(1,d.ins+.03)}}}
      if(far<1.5&&me.alive){s.gone=true;d.flick=.7;d.snd.at('gasp',{x:w.x,y:w.y+1.2,z:w.z},1.1);d.ins=Math.min(1,d.ins+.05);if(!low(this))setTimeout(()=>{if(this.dr===d)this.mdSay('We were watching that.',{how:'whisper',gain:1.4})},700);break}
      const sw=d.airT>0?Math.sin(m.t*2.1+w.x)*.09:0;q0.setFromAxisAngle(U,w.yaw);if(sw)q0.multiply(m.qz||(m.qz=new THREE.Quaternion())).multiply(m.qs?m.qs.setFromAxisAngle(V(0,0,1),sw):(m.qs=new THREE.Quaternion()));M.compose(p0.set(w.x,w.y,w.z),q0,s0.setScalar(w.s));m.im.setMatrixAt(n++,M)}}
    m.im.count=n;m.im.visible=n>0;m.im.instanceMatrix.needsUpdate=true}}
  // ---- the eye
  if(m.eye){if(d.out&&!m.told){m.told=1;setTimeout(()=>{if(this.dr===d&&!this.over)this.moEye(1e9,true)},2600)}m.eW=Math.max(0,m.eW-dt);const e=m.eye,w=m.eW>0&&!this.over?1:0;m.eO+=(w-m.eO)*(1-Math.exp(-dt*(w?.9:2.4)));m.bl=(m.bl===undefined?5:m.bl)-dt;if(m.bl<-.16)m.bl=3+R()*8;e.visible=m.eO>.02&&on&&!d.inH&&!this.filming;if(e.visible){const el=.62,r=62;e.position.set(c.x+Math.sin(m.ea)*Math.cos(el)*r,c.y+Math.sin(el)*r-4,c.z+Math.cos(m.ea)*Math.cos(el)*r);e.lookAt(c);const u=e.material.uniforms;u.uT.value=m.t;u.uO.value=m.eO*(m.bl<0?.08:1);u.uR.value=lerp(u.uR.value,d.fear>.6||m.big?1:0,dt);
    // it follows whoever runs
    const v=me.vel,s=Math.cos(m.ea)*v.x-Math.sin(m.ea)*v.z,L=u.uL.value;m.lx=lerp(m.lx||0,clamp(-s*.035,-.26,.26)+Math.sin(m.t*.5)*.05,dt*2.5);L.set(m.lx,-.10+Math.sin(m.t*.37)*.03)}}}
};
