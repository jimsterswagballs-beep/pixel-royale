// v101: the film stage. The big in-match scenes (the Starfall Katana duel) are filmed on their own set instead of over the match:
//  - a sky drawn in a shader: galaxy, nebula, stars, a moon, meteors, storm clouds, and a cut that can open across it
//  - a sea like a mirror: the set is really drawn a second time from below, and ripples bend the picture
//  - the picture is kept in high range, then finished with bloom, radial blur, colour fringes, speed lines, live ink frames and the split screen
// The shots themselves are in duelfilm.js and finalfilm.js. Everything is built once and reused; `lo` is the lighter version for slow devices.
import * as THREE from 'three';
import {dry} from './wetness.js';
import {FX} from './fx.js';
import {Actor} from './cutset.js';
import {artKey} from './shared.js';
import {hdrSupported} from './post.js';
import {makeWeaponModel} from './shared.js';
import {makeWave} from './wavefx.js';
export const TAU=6.28318,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},seg=(t,a,b)=>clamp((t-a)/(b-a),0,1),out=x=>1-Math.pow(1-clamp(x,0,1),3),inn=x=>Math.pow(clamp(x,0,1),3),V=(x,y,z)=>new THREE.Vector3(x,y,z),R=Math.random;
// keyframes [[t,v],...]; `kl` straight lines, `kf` eased
export const kf=(K,t)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<=K[i][0])return lerp(K[i-1][1],K[i][1],sm((t-K[i-1][0])/(K[i][0]-K[i-1][0]||1)));return K[K.length-1][1]};
const N2=`float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const SKYFN=`${N2}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*n3(p);p=p*2.07+vec3(3.1,1.7,5.3);a*=.52;}return s;}
uniform float uT,uStar,uNeb,uStorm,uFlash,uCrack,uMoonR,uGold;uniform vec3 uTop,uMid,uHor,uNa,uNb,uMoon,uMoonC,uCrackN;uniform vec4 uMa[5],uMb[5];
float stars(vec3 n,float k,float th){vec3 p=n*k,i=floor(p),f=fract(p)-.5;float h=h3(i);vec3 o=(vec3(h3(i+7.),h3(i+13.),h3(i+29.))-.5)*.6;float d=length(f-o);return step(th,h)*smoothstep(.16,.0,d)*(.55+.45*sin(uT*(2.+h*5.)+h*40.))*(.3+3.*pow(fract(h*91.7),4.));}
vec3 sky(vec3 n){
 float h=max(n.y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.24,h));c=mix(c,uTop,smoothstep(.16,.8,h));
 if(uNeb>.001){float b=dot(n,normalize(vec3(.42,.66,.36)))+(fb(n*2.3)-.5)*.35;float band=exp(-b*b*11.);float w=fb(n*3.4+vec3(uT*.012,0.,0.));float w2=fb(n*6.5+w*2.4);
  vec3 g=mix(uNa,uNb,smoothstep(.3,.72,w2+(n.x)*.18));float dust=smoothstep(.42,.75,fb(n*8.+9.));
  c+=uNeb*(g*band*(.1+1.5*w*w2)*(1.-dust*.72)+vec3(1.,.93,.86)*band*band*pow(w2,3.)*1.1)*smoothstep(-.02,.14,n.y);}
 if(uStar>.001)c+=uStar*(vec3(.8,.9,1.)*stars(n,95.,.965)*1.6+vec3(1.,.92,.8)*stars(n.zxy,190.,.94)*.7)*smoothstep(.0,.1,n.y);
 if(uMoonR>0.){float d=distance(n,uMoon),r=d/uMoonR;vec3 mc=uMoonC;if(r<1.){vec3 q=(n-uMoon)/uMoonR;float cr=fb(q*3.2+4.),c2=fb(q*8.);mc*=mix((.38+.6*smoothstep(.34,.6,cr))*(.66+.5*c2)*(1.05-.45*r*r),1.6,step(.05,uGold));c=mix(c,mc,1.-smoothstep(.975,1.,r));}
  c+=uMoonC*(.3*exp(-max(r-1.,0.)*5.)*step(1.,r)+.05*exp(-max(r-1.,0.)*1.1));}
 for(int i=0;i<5;i++){float k=uMb[i].w;if(k>.001){vec3 a=uMa[i].xyz,ba=uMb[i].xyz-a,pa=n-a;float t=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);float d=length(pa-ba*t);float w=uMa[i].w*(1.-t);c+=k*(1.-t)*(1.-t)*(vec3(1.)*exp(-d*d/(w*w*.12+1e-7))*3.+uNb*exp(-d/(w*1.9+1e-5))*.8);}}
 if(uStorm>.001){vec2 q=n.xz/(h+.1)*.55;float a=n2(q*1.7+vec2(uT*.09,uT*.05)),b2=n2(q*3.9-vec2(uT*.13,0.)+a*2.);float cl=a*.62+b2*.3+n2(q*9.+a)*.13;float k=smoothstep(.34,.78,cl)*smoothstep(.0,.1,h)*uStorm;
  vec3 cc=mix(uTop*.35,uMid*.9+uNa*.35,smoothstep(.85,.4,cl));cc+=uNb*pow(max(0.,1.-h*2.6),3.)*.55;cc+=uFlash*vec3(.9,.85,1.)*(.25+1.4*a*b2);c=mix(c,cc,k*.93);c+=uNb*smoothstep(.13,.0,h)*.5*uStorm;}
 if(uCrack>.0005){float d=abs(dot(n,uCrackN)+(n2(n.xy*7.)-.5)*.02);float w=uCrack;float in_=smoothstep(w,w*.82,d);vec3 v=mix(uNb,vec3(1.),.55)*(.5+fb(n*9.+uT*.4)*1.3);c=mix(c,v,in_);c+=(uNb*.5+.1)*exp(-max(d-w,0.)*34.)*min(1.,uCrack*30.);}
 if(uGold>.001){float s=max(dot(n,normalize(vec3(0.,.12,-1.))),0.);float ry=pow(max(0.,.5+.5*sin(atan(n.x,n.y+.02)*22.+uT*.3)),3.);c=mix(c,vec3(1.,.72,.36)*(.5+.9*pow(s,3.))+vec3(1.,.9,.6)*(pow(s,40.)*2.+ry*pow(s,2.)*.4)+vec3(.5,.35,.6)*h*.4,uGold);}
 return c;}
`;
const skyU=()=>({uT:{value:0},uStar:{value:1},uNeb:{value:1},uStorm:{value:0},uFlash:{value:0},uCrack:{value:0},uGold:{value:0},uMoonR:{value:.2},uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uNa:{value:new THREE.Color()},uNb:{value:new THREE.Color()},uMoon:{value:V(0,.3,-1).normalize()},uMoonC:{value:new THREE.Color()},uCrackN:{value:V(.3,1,0).normalize()},uMa:{value:Array.from({length:5},()=>new THREE.Vector4())},uMb:{value:Array.from({length:5},()=>new THREE.Vector4())}});
// the looks of the set. Colours: top, middle, horizon, nebula a and b, moon, deep water, light on people
export const LOOKS={
 gold:{t:'#3a2f86',m:'#ff7d62',h:'#ffd486',a:'#ff9a5a',b:'#ffe9b0',mo:'#fff2c0',d:'#0f5f86',lit:[1.08,1,.92],hemi:'#ffe6c8',sun:'#ffd090',star:.1,neb:0,storm:0,mir:.6},
 day:{t:'#2f86e0',m:'#7cc4ff',h:'#e4f5ff',a:'#ffffff',b:'#ffffff',mo:'#fffbe0',d:'#1a7fb0',lit:[1.05,1.03,1],hemi:'#eaf6ff',sun:'#fff2d8',star:0,neb:0,storm:0,mir:.6},
 space:{t:'#010108',m:'#05061c',h:'#1a1f55',a:'#6a2ad8',b:'#ff8ad0',mo:'#f2f0e6',d:'#02030c',lit:[1,1,1.06],hemi:'#c8d4ff',sun:'#ffffff',star:1,neb:.8,storm:0,mir:.5},
 star:{t:'#01020c',m:'#090d38',h:'#2a3f9c',a:'#5a2ad0',b:'#3fc8ff',mo:'#dfe9ff',d:'#050a2a',lit:[.86,.92,1.08],hemi:'#8fa8ff',sun:'#cfe0ff',star:1,neb:1,storm:0,mir:.9},
 calm:{t:'#7a86d8',m:'#ffb3a0',h:'#ffe6b0',a:'#ff9ad0',b:'#fff0c0',mo:'#fff3cf',d:'#4a9aa8',lit:[1.06,1,.95],hemi:'#fff0e0',sun:'#ffd8a0',star:.05,neb:.06,storm:0,mir:.78},
 red:{t:'#1a0308',m:'#5a0c12',h:'#ff5a22',a:'#ff3a1a',b:'#ff8a3a',mo:'#ff8a6a',d:'#1c0306',lit:[1.08,.9,.86],hemi:'#ff9a80',sun:'#ff9a5a',star:0,neb:0,storm:1,mir:.45},
 blue:{t:'#02041c',m:'#0c2070',h:'#3a8aff',a:'#2a5aff',b:'#6ad0ff',mo:'#bfe0ff',d:'#040a2c',lit:[.88,.95,1.1],hemi:'#9ac0ff',sun:'#9ad0ff',star:.4,neb:.3,storm:.8,mir:.5},
 green:{t:'#031006',m:'#0c3a18',h:'#8ae03a',a:'#3aff5a',b:'#c8ff6a',mo:'#d8ffb0',d:'#04180a',lit:[.93,1.06,.88],hemi:'#b0ff9a',sun:'#d0ff8a',star:0,neb:0,storm:1,mir:.45}};

// ---------------------------------------------------------------- the sword made for the camera
const LM=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c,side:THREE.DoubleSide},o));
// things of the set that the ink frames treat as background
export const back=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=0.;')};return m};
export function filmBlade(edge='#7fc4ff',deep='#1a2f9a',gold='#ffcf5a'){
 const g=new THREE.Group(),L=2.05,cur=x=>.13*x*x/L,prof=(w0,w1,off)=>{const s=new THREE.Shape(),n=18,top=[],bot=[];for(let i=0;i<=n;i++){const x=i/n*L,k=x>L-.24?(L-x)/.24:1;top.push([x,cur(x)+w0*(.35+.65*k)+off]);bot.push([x,cur(x)-w1*Math.pow(k,.6)+off+(1-k)*w0*.55])}s.moveTo(...top[0]);for(const p of top)s.lineTo(...p);for(const p of bot.reverse())s.lineTo(...p);return s};
 const ex=(s,d,m,z=0)=>{const e=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:1});e.translate(0,0,z-d/2);const q=new THREE.Mesh(e,m);g.add(q);return q};
 ex(prof(.052,.045,0),.022,LM('#e8f0ff',{emissive:deep,emissiveIntensity:.35}));const ed=new THREE.MeshBasicMaterial({color:edge});ex(prof(-.028,.052,0),.026,ed);
 const add=(geo,m,x,y=0,z=0,rx=0,ry=0,rz=0)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.rotation.set(rx,ry,rz);g.add(q);return q},GO=LM(gold,{emissive:gold,emissiveIntensity:.25});
 add(new THREE.CylinderGeometry(.15,.15,.035,8),GO,-.02,0,0,0,0,Math.PI/2);add(new THREE.TorusGeometry(.15,.018,6,16),GO,-.02,0,0,0,Math.PI/2);add(new THREE.BoxGeometry(.09,.1,.05),GO,.05,0,0);
 add(new THREE.CylinderGeometry(.043,.047,.56,8),LM(deep),-.32,-.01,0,0,0,Math.PI/2);for(let i=0;i<6;i++)for(const s of[-1,1])add(new THREE.BoxGeometry(.03,.115,.1),LM('#f2f4ff'),-.1-i*.085,-.01,0,0,0,s*.62);add(new THREE.CylinderGeometry(.052,.052,.05,8),GO,-.61,-.01,0,0,0,Math.PI/2);
 for(let i=0;i<4;i++)add(new THREE.BoxGeometry(.028,.16,.012),LM(i%2?edge:gold),-.64-Math.sin(i)*.02,-.1-i*.13,.01*i);
 g.userData={L,edge:ed,cur};return g}

// ---------------------------------------------------------------- a sweeping cut of light: a crescent whose bright head runs along it
const slG=new THREE.RingGeometry(.62,1,48,1,-1.35,2.7);{const p=slG.attributes.position,u=slG.attributes.uv;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getY(i),p.getX(i)),r=Math.hypot(p.getX(i),p.getY(i));u.setXY(i,(a+1.35)/2.7,(r-.62)/.38)}}
const slashMat=(a,b)=>new THREE.ShaderMaterial({uniforms:{uK:{value:0},uA:{value:new THREE.Color(a)},uB:{value:new THREE.Color(b)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uK;uniform vec3 uA,uB;varying vec2 v;${N2}void main(){float hd=uK*1.7,x=(hd-v.x);float tail=smoothstep(.95,0.,x)*step(0.,x);float thin=max(0.,sin(clamp(v.x,0.,1.)*3.1416));float e=smoothstep(1.-thin*1.02,1.,v.y)*smoothstep(1.02,.93,v.y);float st=.55+.45*n2(vec2(v.y*26.,v.x*3.+uK*4.));float a=tail*e*(1.-smoothstep(.62,1.,uK));vec3 c=mix(uA,uB,smoothstep(.7,1.,v.y))*(1.+2.6*exp(-x*9.));gl_FragColor=vec4(c*a*st*2.6,a);}`});

// ---------------------------------------------------------------- the ribbon a sword leaves behind
class Trail{
 constructor(sc,col){this.N=22;this.S=4;const n=(this.N-1)*this.S+1;this.n=n;this.h=[];const g=this.geo=new THREE.BufferGeometry();this.p=new Float32Array(n*6);this.a=new Float32Array(n*4);g.setAttribute('position',new THREE.BufferAttribute(this.p,3));g.setAttribute('k',new THREE.BufferAttribute(this.a,2));const ix=[];for(let i=0;i<n-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
  this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(col)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'attribute vec2 k;varying vec2 v;void main(){v=k;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec2 v;void main(){vec2 q=clamp(v,0.,1.);float a=q.x*q.x*q.y*q.y;gl_FragColor=vec4(mix(c,vec3(1.),q.y*q.y*q.y*q.y*q.y*q.y)*a*2.1,a);}'}));this.m.frustumCulled=false;sc.add(this.m)}
 clear(){this.h.length=0;this.m.visible=false}
 push(tip,base,on,dt){const h=this.h;for(const q of h)q.t+=dt;while(h.length&&(h[h.length-1].t>.2||h.length>=this.N))h.pop();if(on)h.unshift({a:tip.clone(),b:base.clone(),t:0});const m=h.length;this.m.visible=m>2;if(m<3)return;
  const cr=(p0,p1,p2,p3,u,k)=>.5*((2*p1[k])+(-p0[k]+p2[k])*u+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*u*u+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*u*u*u);let i=0;const P=j=>h[clamp(j,0,m-1)];
  for(let j=0;j<this.N-1;j++)for(let s=0;s<this.S;s++){const u=s/this.S,o=i*6,e=j>=m-1,q0=P(j-1),q1=P(j),q2=P(j+1),q3=P(j+2);for(let k=0;k<3;k++){const c='xyz'[k];this.p[o+k]=e?h[m-1].a[c]:cr(q0.a,q1.a,q2.a,q3.a,u,c);this.p[o+3+k]=e?h[m-1].a[c]:cr(q0.b,q1.b,q2.b,q3.b,u,c)}const f=e?0:1-(j+u)/(m-1);this.a[i*4]=this.a[i*4+2]=f;this.a[i*4+1]=1;this.a[i*4+3]=0;i++}
  {const o=i*6,q=h[m-1];for(let k=0;k<3;k++){this.p[o+k]=this.p[o+3+k]=q.a['xyz'[k]]}this.a[i*4]=this.a[i*4+2]=0}
  this.geo.attributes.position.needsUpdate=this.geo.attributes.k.needsUpdate=true}}

const FSQ='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Film{
 constructor(game){
  const app=this.app=game.app,S=app.settings;this.game=game;this.r=game.renderer;const lo=this.lo=S.quality==='Low'||S.quality!=='High'&&S.quality!=='Ultra'&&(!!app.mobile||!!(app.deviceTier&&app.deviceTier()===0));this.calm=!!S.reduceFlash;
  const sc=this.sc=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(50,1,.08,1400);sc.fog=new THREE.Fog('#000',4000,5000);sc.add(this.cam);
  this.hemi=new THREE.HemisphereLight('#fff','#445',1.5);this.key=new THREE.DirectionalLight('#fff',2.2);this.key.position.set(-6,14,-10);this.fill=new THREE.DirectionalLight('#fff',.9);this.fill.position.set(5,6,14);this.pt=new THREE.PointLight('#bfe0ff',0,26,1.4);sc.add(this.hemi,this.key,this.fill,this.pt);
  const def={OCT:lo?2:4},U=this.U=skyU();
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,20),new THREE.ShaderMaterial({defines:def,uniforms:U,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKYFN+'varying vec3 d;void main(){gl_FragColor=vec4(sky(normalize(d)),0.);}'}));this.sky.renderOrder=-20;this.sky.frustumCulled=false;sc.add(this.sky);
  const SU=this.SU=Object.assign({},U,{uRef:{value:null},uRM:{value:new THREE.Matrix4()},uHas:{value:lo?0:1},uAmp:{value:0},uMir:{value:.9},uDeep:{value:new THREE.Color()},uGl:{value:new THREE.Color('#9fd8ff')},uR:{value:Array.from({length:8},()=>new THREE.Vector4(0,0,99,0))}});
  const pg=new THREE.PlaneGeometry(760,760,lo?90:170,lo?90:170);pg.rotateX(-Math.PI/2);
  this.sea=new THREE.Mesh(pg,new THREE.ShaderMaterial({defines:{OCT:2},uniforms:SU,vertexShader:`uniform float uT,uAmp;varying vec3 vW;varying float vH;float wv(vec2 p){return sin(p.x*.09+uT*1.1)*.5+sin(p.y*.13-uT*1.4+p.x*.04)*.7+sin((p.x+p.y)*.23+uT*2.1)*.28+sin(p.x*.41-p.y*.33+uT*2.9)*.14;}
   void main(){vec4 w=modelMatrix*vec4(position,1.);vH=wv(w.xz);w.y+=vH*uAmp*smoothstep(8.,26.,length(w.xz));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:SKYFN+`uniform sampler2D uRef;uniform mat4 uRM;uniform float uHas,uAmp,uMir;uniform vec3 uDeep,uGl;uniform vec4 uR[8];varying vec3 vW;varying float vH;
   void main(){vec2 p=vW.xz;vec3 vd=cameraPosition-vW;float D=length(vd);vec3 v=vd/D;float near=exp(-D*.018);
    vec2 g=vec2(n2(p*1.1+vec2(uT*.5,uT*.2))-n2(p*1.1+vec2(.4,0.)+vec2(uT*.5,uT*.2)),n2(p*1.1+vec2(uT*.5,uT*.2))-n2(p*1.1+vec2(0.,.4)+vec2(uT*.5,uT*.2)))*(.05+.55*min(uAmp,1.))+vec2(n2(p*.2-uT*.1)-.5,n2(p*.2+7.+uT*.12)-.5)*.03;
    float cr=0.;for(int i=0;i<8;i++){vec4 q=uR[i];if(q.w<=0.||q.z>4.)continue;vec2 e=p-q.xy;float d=length(e)+1e-4,f=q.z*(4.5+q.w*2.),x=d-f;float w=exp(-x*x*.55)*q.w*exp(-q.z*1.15);float s=sin(x*3.6);g+=e/d*s*w*.34;cr+=w*max(0.,s);}
    vec3 n=normalize(vec3(g.x,1.,g.y));float fr=.1+.9*pow(1.-max(dot(n,v),0.),3.);vec3 rd=reflect(-v,n);rd.y=abs(rd.y)+.002;
    vec3 rf;if(uHas>.5){vec4 q=uRM*vec4(vW,1.);vec2 uv=q.xy/q.w+n.xz*(.05+.5*near)*.42;rf=texture2D(uRef,clamp(uv,.002,.998)).rgb;}else rf=mix(uHor,uMid,smoothstep(0.,.35,rd.y))+uNb*uNeb*.12;
    vec3 c=mix(uDeep*(.6+.5*vH*uAmp),rf,clamp(uMir*(.45+.55*fr),0.,1.));c+=uGl*cr*.55;
    c+=uGl*pow(max(dot(rd,uMoon),0.),260.)*.6*step(.001,uMoonR);if(uAmp>.05){float fo=smoothstep(.62,.8,n2(p*.5+vec2(uT*.3,-uT*.4))*.7+n2(p*1.7-uT*.5)*.3+vH*.07);c=mix(c,vec3(1.)*mix(uHor,vec3(1.),.45),fo*.6*exp(-D*.012));}
    c+=uFlash*.35*uNb;vec3 far=sky(normalize(vec3(-v.x,.003,-v.z)));c=mix(c,far,smoothstep(90.,340.,D));gl_FragColor=vec4(c,0.);}`}));this.sea.frustumCulled=false;sc.add(this.sea);
  this.fx=new FX(sc);this.fx.amb.visible=false;this.fx.density=lo?.45:1;
  this.actors={};this.slashes=[];this.rip=0;this.objs=[];this.bolts=[];this.held=new Map();
  this.beams=[];                                                      // light pillars
  this.wave=null;this.C={};this.buildPost();this.dom();this.reset('star')}
 // ---- post
 buildPost(){const hdr=hdrSupported(this.r);this.type=hdr?THREE.HalfFloatType:THREE.UnsignedByteType;this.qs=new THREE.Scene();this.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.qs.add(this.quad);
  const mk=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:FSQ,fragmentShader:f,depthTest:false,depthWrite:false});
  this.mB=mk({t:{value:null},px:{value:new THREE.Vector2()},th:{value:hdr?1.02:.78}},'uniform sampler2D t;uniform vec2 px;uniform float th;varying vec2 v;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.)-.5,floor(float(i)*.5)-.5)*2.;c+=min(texture2D(t,v+o*px).rgb,vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.7,l),1.);}');
  this.mG=mk({t:{value:null},d:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.196;c+=(texture2D(t,v+d*1.41).rgb+texture2D(t,v-d*1.41).rgb)*.297;c+=(texture2D(t,v+d*3.29).rgb+texture2D(t,v-d*3.29).rgb)*.0945;c+=(texture2D(t,v+d*5.2).rgb+texture2D(t,v-d*5.2).rgb)*.0104;gl_FragColor=vec4(c,1.);}');
  const P=this.P={t:{value:null},b1:{value:null},b2:{value:null},uRes:{value:new THREE.Vector2()},uC:{value:new THREE.Vector2(.5,.5)},uT:{value:0},uInk:{value:0},uInv:{value:0},uSeed:{value:0},uInkA:{value:new THREE.Color('#ff2f78')},uInkB:{value:new THREE.Color('#6a0f3a')},uSplit:{value:0},uAng:{value:-.32},uLine:{value:0},uBlack:{value:0},uRad:{value:0},uCA:{value:0},uWhite:{value:0},uFlashC:{value:new THREE.Color('#fff')},uLines:{value:0},uBars:{value:0},uSat:{value:1},uBloom:{value:1},uWarm:{value:0}};
  this.mC=mk(P,`uniform sampler2D t,b1,b2;uniform vec2 uRes,uC;uniform float uT,uInk,uInv,uSeed,uSplit,uAng,uLine,uBlack,uRad,uCA,uWhite,uLines,uBars,uSat,uBloom,uWarm;uniform vec3 uInkA,uInkB,uFlashC;varying vec2 v;${N2}
  vec3 tone(vec3 x){float m=max(x.r,max(x.g,x.b));float k=m<.72?m:.72+.28*(1.-exp(-(m-.72)/.42));vec3 c=x*(k/max(m,1e-4));return mix(c,vec3(k),smoothstep(1.4,5.,m)*.85);}
  float mk(vec2 u){return step(.45,texture2D(t,u).a);}
  void main(){float as=uRes.x/uRes.y;vec2 uv=v;vec2 q=(uv-.5)*vec2(as,1.);vec2 ld=vec2(cos(uAng),-sin(uAng)),ln=vec2(-ld.y,ld.x);float sd=dot(q,ln);
   if(uSplit>0.){float s=sign(sd);q-=ld*s*uSplit*.5+ln*s*uSplit*.22;uv=q/vec2(as,1.)+.5;}
   vec2 cc=(uv-uC)*vec2(as,1.);float r=length(cc),an=atan(cc.y,cc.x);vec3 c;
   if(uInk>.5){vec2 e=vec2(2.6)/uRes*max(1.,uRes.y/620.);float m=mk(uv);float o=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;o=max(o,mk(uv+vec2(cos(a),sin(a))*e*1.7));}
    float l=dot(texture2D(t,uv).rgb,vec3(.3,.59,.11));float s1=n2(vec2(an*7.+uSeed*9.1,uSeed*3.)),s2=n2(vec2(an*23.+uSeed*5.,uSeed*7.)),s3=h2(vec2(floor(an*38.),uSeed));
    float b=.16+s1*s1*.75+s2*.2+step(.86,s3)*.5;float spk=n2(uv*vec2(as,1.)*26.+uSeed*17.);
    vec3 K=uInv>.5?vec3(1.):vec3(.008,.004,.018),W=uInv>.5?vec3(.008,.004,.018):vec3(1.);c=mix(K,uInkB,step(r,b*1.35)*step(.35,spk+.2*s2));c=mix(c,uInkA,step(r,b*.86));c=mix(c,W,step(r,b*.36));c=mix(c,uInkA,step(.83,spk)*step(r,1.));c=mix(c,W,step(.985,n2(vec2(an*61.,uSeed*11.)))*step(.2,r));
    vec3 body=mix(K,W,step(.42,l));body=mix(body,mix(uInkA,W,.15),step(.13,l)*step(l,.42));c=mix(c,W,o*(1.-m));c=mix(c,body,m);
   }else{
    if(uRad>0.){c=vec3(0.);float w=0.;vec2 dv=(uC-uv)*uRad;float j=h2(gl_FragCoord.xy+uT*60.);for(int i=0;i<10;i++){float k=(float(i)+j)/10.,g=1.-k*.75;c+=texture2D(t,uv+dv*k).rgb*g;w+=g;}c/=w;}
    else if(uCA>0.){vec2 o=(uv-.5)*uCA*.02;c=vec3(texture2D(t,uv+o).r,texture2D(t,uv).g,texture2D(t,uv-o).b);}else c=texture2D(t,uv).rgb;
    c+=(texture2D(b1,uv).rgb*.6+texture2D(b2,uv).rgb*.75)*uBloom;
    if(uLines>0.){float k=n2(vec2(an*24.,floor(uT*18.)*3.7)),k2=n2(vec2(an*71.,floor(uT*18.)*1.3));float ln2=smoothstep(.62,.9,k*.6+k2*.45);c+=vec3(.85,.93,1.)*ln2*smoothstep(.2,.75,r)*uLines*1.3;}
    c=tone(c);float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,uSat*1.12);c*=1.-.42*smoothstep(.45,1.15,length(q)*(as>1.4?1.:1.2));c=mix(c,c*vec3(1.06,1.,.9)+vec3(.03,.012,0.),uWarm);
    c+=(h2(gl_FragCoord.xy+fract(uT)*97.)-.5)*.009;}
   if(uSplit>0.)c=mix(c,vec3(1.),1.-smoothstep(uSplit*.2,uSplit*.24,abs(sd)));
   c=mix(c,vec3(0.),uBlack);
   if(uLine>0.){float al=dot(q,ld),L=uLine*(as+.4)*.62,w=.0022+.014*max(0.,uLine-.85)*6.;float tp=max(0.,1.-abs(al)/L);float a=smoothstep(w*tp+.0008,w*tp*.4,abs(sd))*step(abs(al),L);c=mix(c,vec3(1.),a);c+=vec3(.35,.6,1.)*exp(-abs(sd)*46.)*tp*.7*uBlack;}
   c=mix(c,uFlashC,clamp(uWhite,0.,1.)*(1.-uInk));float bh=uBars*.095;c*=step(bh,v.y)*step(v.y,1.-bh);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`)}
 size(){const r=this.r,b=r.getDrawingBufferSize(this._b||(this._b=new THREE.Vector2())),k=this.lo?.75:1,w=Math.max(16,Math.round(b.x*k)),h=Math.max(16,Math.round(b.y*k));if(this.w===w&&this.h===h)return;this.w=w;this.h=h;for(const n of['rt','ref','a1','a2','c1','c2'])if(this[n])this[n].dispose();
  const mk=(w,h,o)=>new THREE.WebGLRenderTarget(Math.max(4,w|0),Math.max(4,h|0),Object.assign({type:this.type,format:THREE.RGBAFormat,depthBuffer:false},o));this.rt=mk(w,h,{depthBuffer:true,samples:this.lo?0:4});this.ref=mk(w*.6,h*.6,{depthBuffer:true});this.a1=mk(w/4,h/4);this.a2=mk(w/4,h/4);this.c1=mk(w/12,h/12);this.c2=mk(w/12,h/12);this.P.uRes.value.set(w,h);this.cam.aspect=w/h}
 pass(m,to){this.quad.material=m;this.r.setRenderTarget(to);this.r.render(this.qs,this.qc)}
 // ---- letters over the picture
 dom(){if(!document.getElementById('filmCss')){const s=document.createElement('style');s.id='filmCss';s.textContent=CSS;document.head.appendChild(s)}let d=document.getElementById('film');if(!d){d=document.createElement('div');d.id='film';document.body.appendChild(d)}this.el=d}
 say(html,cls=''){const e=document.createElement('div');e.className='fs '+cls;e.innerHTML=html;this.el.appendChild(e);return e}
 hush(){this.el.replaceChildren()}
 // ---- between shots
 look(a,b,k=0){const A=LOOKS[a],Bk=LOOKS[b||a],c=(t,p)=>t.set(A[p]).lerp((this._k||(this._k=new THREE.Color())).set(Bk[p]),k),n=p=>lerp(A[p],Bk[p],k),U=this.U;c(U.uTop.value,'t');c(U.uMid.value,'m');c(U.uHor.value,'h');c(U.uNa.value,'a');c(U.uNb.value,'b');c(U.uMoonC.value,'mo');c(this.SU.uDeep.value,'d');U.uStar.value=n('star');U.uNeb.value=n('neb');U.uStorm.value=n('storm');this.SU.uMir.value=n('mir');c(this.hemi.color,'hemi');this.hemi.groundColor.copy(this.hemi.color).multiplyScalar(.4);c(this.key.color,'sun');this.lit=A.lit.map((v,i)=>lerp(v,Bk.lit[i],k));this.SU.uGl.value.copy(U.uNb.value).lerp(this._k.set('#ffffff'),.5)}
 reset(look){const P=this.P,U=this.U;P.uInk.value=P.uInv.value=P.uSplit.value=P.uLine.value=P.uBlack.value=P.uRad.value=P.uLines.value=P.uWarm.value=0;P.uCA.value=.25;P.uC.value.set(.5,.5);P.uSat.value=1;P.uBloom.value=1;U.uCrack.value=U.uGold.value=0;U.uMoonR.value=0;U.uFlash.value=0;for(const m of U.uMb.value)m.w=0;this.SU.uAmp.value=0;this.inkT=0;this.white=0;this.shk=0;this.roll=0;this.sea.visible=true;this.sea.position.y=0;this.pt.intensity=0;this.mets=[];
  for(const k in this.actors)this.actors[k].off2();for(const o of this.objs)o.visible=false;for(const s of this.slashes)this.sc.remove(s.m);this.slashes.length=0;for(const b of this.beams)this.sc.remove(b.m);this.beams.length=0;for(const b of this.bolts)this.sc.remove(b.g);this.bolts.length=0;for(const q of this.SU.uR.value)q.w=0;this.fx.add.n=this.fx.smoke.n=0;if(this.wave)this.wave.visible=false;if(look)this.look(look)}
 // a new shot: the camera and small things start clean, the people stay who they are
 cut(){this.shk=0;this.roll=0;this.P.uRad.value=this.P.uLines.value=0;this.P.uC.value.set(.5,.5);for(const k in this.actors){const a=this.actors[k];if(a.tr)a.tr.clear()}}
 obj(name,make){let o=this.C[name];if(!o){o=this.C[name]=make();this.sc.add(o);this.objs.push(o)}o.visible=true;return o}
 // slot: 'a','b',0..4. The actor wears whatever that player wears.
 who(slot,e,size=1){const key=artKey(e.char,e.cos);let a=this.actors[slot];if(!a||a.key!==key){if(a){this.sc.remove(a.g,a.sh);a.m.dispose()}a=this.actors[slot]=new Actor(this.sc,key,size);a.arm=new THREE.Group();a.arm.position.set(.5,.72,.14);a.p.add(a.arm);a.off2=()=>{a.off();if(a.tr)a.tr.clear();a.glow=0;a.arm.visible=true;a.arm.rotation.z=0};a.shz=a.sh.material}
  a.g.scale.setScalar(size);a.size=size;a.e=e;return a}
 blade(a,edge,deep,make){const kd=make?make.name:'star';if(a.sw&&a.swK===kd)return a.sw;if(a.tr){this.sc.remove(a.tr.m);a.tr=null}a.swK=kd;a.wk=-1;const s=a.sw=make?make():filmBlade(edge,deep);a.arm.clear();a.arm.add(s);a.tr=new Trail(this.sc,edge);a.edge=edge;return s}
 // the weapon the player really holds
 weapon(a,e){let wi=e.wi;if(!(wi>=0)){const s=(e.inv||[]).find(q=>q&&q.k==='w'&&q.w>0);wi=s?s.w*10+s.r:0}const k=wi/10|0;if(a.wk===k&&!a.sw)return;a.wk=k;if(a.tr){this.sc.remove(a.tr.m);a.tr=null}a.sw=null;a.arm.clear();try{const m=makeWeaponModel(k,wi%10);m.scale.setScalar(1.35);m.rotation.y=-Math.PI/2;m.position.set(.1,-.02,.05);a.arm.add(m)}catch(err){}}
 // turn someone towards (dx,dz): the right picture for where the camera is
 face(a,dx,dz){const P=a.g.position,c=this.cam.position,cx=c.x-P.x,cz=c.z-P.z,l=Math.hypot(dx,dz)*Math.hypot(cx,cz)||1,dot=(dx*cx+dz*cz)/l,cr=dx*cz-dz*cx;if(dot>.82)a.view('front',cr>0?1:-1);else if(dot<-.82)a.view('back',cr>0?1:-1);else a.view('side',cr>0?1:-1)}
 shot(px,py,pz,lx,ly,lz,fov=50,roll=0){const c=this.cam;c.position.set(px,py,pz);this.lk=[lx,ly,lz];c.fov=fov*(c.aspect<1.35?1.22:1);this.roll=roll}
 // ---- effects
 snd(n,g=1){try{this.app.audio.play(n,null,g)}catch(e){}}
 ripple(x,z,k=1){const q=this.SU.uR.value[this.rip=(this.rip+1)%8];q.set(x,z,0,k)}
 ink(d=.14,inv=0){if(this.calm)d*=.5;this.inkT=d;this.P.uInk.value=1;this.P.uInv.value=this.calm?0:inv;this.P.uSeed.value=1+R()*50;this.inkN=0}
 flash(k=1,c='#ffffff'){this.white=Math.max(this.white,k*(this.calm?.35:1));this.P.uFlashC.value.set(c)}
 shake(k){this.shk=Math.max(this.shk,k*(this.calm?.4:1))}
 rad(k){this.radK=Math.max(this.radK||0,k)}
 meteor(ax,ay,bx,by,d=1,w=.012,k=1.4){const at=(x,y)=>V(x,y,-1).normalize();this.mets.push({a:at(ax,ay),b:at(bx,by),t:0,d,w,k})}
 slash(p,rz,s,a='#5aa8ff',b='#ffffff',life=.26,flip=1,tilt=0){const m=new THREE.Mesh(slG,slashMat(a,b));m.position.copy(p);m.userData={rz,tilt};m.scale.set(s,s*flip,s);this.sc.add(m);this.slashes.push({m,t:0,life})}
 beam(x,z,w,h,c,life){const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,24,1,true),new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)},k:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 v;varying vec3 n,e;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float k;varying vec2 v;varying vec3 n,e;void main(){float a=pow(abs(dot(n,e)),1.6)*pow(1.-v.y,1.3)*k;gl_FragColor=vec4((c*1.4+a)*a*1.5,0.);}'}));m.position.set(x,h/2,z);m.scale.set(w,h,w);this.sc.add(m);this.beams.push({m,t:0,life,w});return m}
 bolt(x,z,k=1,y0=0,h=70){this.U.uFlash.value=k*(this.calm?.25:1);this.snd('thunder',.8*k);const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:new THREE.Color(5,5.4,7),transparent:true,fog:false,side:THREE.DoubleSide});const go=(px,py,pz,to,w,dep)=>{let X=px,Y=py,Z=pz;while(Y>to){const s=2+R()*4,nx=X+(R()-.5)*s*1.1+(dep?0:(x-X)*.14),nz=Z+(R()-.5)*s*.8+(dep?0:(z-Z)*.14),ny=Math.max(to,Y-s),l=Math.hypot(nx-X,ny-Y,nz-Z),q=new THREE.Mesh(new THREE.CylinderGeometry(w,w,l,5),m);q.position.set((X+nx)/2,(Y+ny)/2,(Z+nz)/2);q.quaternion.setFromUnitVectors(V(0,1,0),V(nx-X,ny-Y,nz-Z).normalize());g.add(q);X=nx;Y=ny;Z=nz;if(!dep&&R()<.24)go(X,Y,Z,Y-8-R()*12,w*.45,1)}};go(x+(R()-.5)*16,y0+h,z,y0,.11+.05*k,0);this.sc.add(g);this.bolts.push({g,m,t:.3})}
 // sparks and spray where two blades meet
 hit(x,y,z,k=1,c='#9fd8ff'){const f=this.fx;f.burst(x,y,z,34*k,9*k,'#ffffff',.35,6);f.burst(x,y,z,46*k,13*k,c,.55,9);f.burst(x,y,z,16*k,6,'#ffd88a',.8,10);for(let i=0;i<10*k;i++){const a=R()*TAU,s=16+R()*22*k;f.emit(x,y,z,Math.cos(a)*s,Math.sin(a)*s,(R()-.5)*s,'#ffffff',.16+R()*.1,0,.2,-.6,2,1)}this.pt.position.set(x,y+.3,z+.8);this.ptK=60*k;this.pt.color.set(c)}
 spray(x,z,n,s,dx=0,c='#e8f6ff',w=.5){const f=this.fx,k=this.lo?.4:1;for(let i=0;i<n*k;i++){const a=R()*TAU,q=s*(.25+R()*.75);if(i%3)f.emit(x+(R()-.5)*w,.08,z+(R()-.5)*w,Math.cos(a)*q*.55+dx*q,q*(.7+R()*.9),Math.sin(a)*q*.55,c,.5+R()*.5,14,.07+R()*.09,-.1,.2,.9);else f.puff(x+(R()-.5)*w,.1,z+(R()-.5)*w,Math.cos(a)*q*.4+dx*q*.6,q*.6,Math.sin(a)*q*.4,c,.6+R()*.4,.3+R()*.5,1.8,.34,3,1.4)}}
 motes(n,box,y,c,v=[0,.4,0]){const p=this.cam.position,k=this.lo?.4:1;for(let i=0;i<n*k;i++)this.fx.emit(this.lk[0]+(R()-.5)*box,y+R()*box*.4,this.lk[2]+(R()-.5)*box,v[0]+(R()-.5)*.5,v[1]*(.4+R()),v[2]+(R()-.5)*.5,c,1.6+R(),0,.05+R()*.07,0,.1,.9)}
 waves(on,h,rad,look){if(!on){if(this.wave)this.wave.visible=false;return}if(!this.wave){this.wave=makeWave({ring:rad,h:1,len:rad*6.283,seg:this.lo?120:260,curl:.8,deep:'#200408',light:'#e0502a',fog:'#ff5a22',fogFar:700});this.sc.add(this.wave)}const w=this.wave,u=w.userData.u,L=LOOKS[look||'red'];w.visible=true;u.uDeep.value.set(L.d);u.uLight.value.set(L.h).multiplyScalar(.55);u.uFog.value.set(L.h);u.uFogFar.value=520;u.uH.value=h;u.uRing.value=rad;u.uLen.value=rad*6.283;u.uT.value=this.t}
 // ---- finish one frame: springs, trails, camera shake, then draw everything
 frame(t,dt){
  this.t=t;this.size();const P=this.P,U=this.U,c=this.cam,l=this.lk||[0,1,0];
  this.shk=Math.max(0,this.shk-dt*1.7);const q=this.shk*this.shk;c.up.set(0,1,0);c.position.x+=Math.sin(t*71)*q*.32;c.position.y+=Math.sin(t*83+1)*q*.32;c.lookAt(l[0]+Math.sin(t*53)*q*.4,l[1]+Math.cos(t*61)*q*.4,l[2]);if(this.roll)c.rotateZ(this.roll);c.updateProjectionMatrix();c.updateMatrixWorld();
  U.uT.value=P.uT.value=t;U.uFlash.value=Math.max(0,U.uFlash.value-dt*3.4);this.ptK=(this.ptK||0)*Math.exp(-dt*9);this.pt.intensity=this.ptK;
  this.white=Math.max(0,this.white-dt*(this.whiteV||3));P.uWhite.value=this.white;this.radK=(this.radK||0)*Math.exp(-dt*7);P.uRad.value=Math.max(this.radHold||0,this.radK>.012?this.radK:0);
  if(this.inkT>0){this.inkT-=dt;this.inkN=(this.inkN||0)+dt;if(this.inkN>.075&&!this.calm){this.inkN=0;P.uSeed.value=1+R()*50}if(this.inkT<=0)P.uInk.value=0}
  for(let i=0;i<5;i++){const m=this.mets[i],a=U.uMa.value[i],b=U.uMb.value[i];if(!m){b.w=0;continue}m.t+=dt;const u=m.t/m.d;if(u>=1){this.mets.splice(i,1);b.w=0;i--;if(this.mets.length<=i+1){for(let j=i+1;j<5;j++)U.uMb.value[j].w=0;break}continue}const h=m.a.clone().lerp(m.b,u).normalize(),k=m.a.clone().lerp(m.b,Math.max(0,u-.34)).normalize();a.set(h.x,h.y,h.z,m.w);b.set(k.x,k.y,k.z,m.k*Math.sin(Math.min(1,u*1.15)*3.14))}
  for(const r of this.SU.uR.value)r.z+=dt;
  const fl=U.uFlash.value*.5,lit=this.lit.map(v=>v+fl);for(const k in this.actors){const a=this.actors[k];if(!a.on)continue;a.step(dt,c,lit);const g=a.glow||0;a.m.glow.setRGB(g*.5,g*.75,g);if(a.solid){a.m.color.setRGB(0,0,0);a.m.glow.setRGB(a.solid.r,a.solid.g,a.solid.b)}if(a.noSh)a.sh.visible=false;a.shz.opacity*=.7;
   if(a.sw&&a.arm.visible){a.g.updateMatrixWorld(true);const L=a.sw.userData.L,T=a.sw.localToWorld(V(L,a.sw.userData.cur(L),0)),Bp=a.sw.localToWorld(V(L*.25,0,0));a.tipP=T;a.tr.push(T,Bp,a.trOn!==false,dt)}}
  for(let i=this.slashes.length-1;i>=0;i--){const s=this.slashes[i];s.t+=dt;const k=s.t/s.life;if(k>=1){this.sc.remove(s.m);s.m.material.dispose();this.slashes.splice(i,1);continue}s.m.material.uniforms.uK.value=k;s.m.quaternion.copy(c.quaternion);s.m.rotateZ(s.m.userData.rz);if(s.m.userData.tilt)s.m.rotateX(s.m.userData.tilt)}
  for(let i=this.beams.length-1;i>=0;i--){const b=this.beams[i];b.t+=dt;const k=b.t/b.life;if(k>=1){this.sc.remove(b.m);b.m.geometry.dispose();b.m.material.dispose();this.beams.splice(i,1);continue}b.m.material.uniforms.k.value=(1-k)*(1-k);const w=b.w*(.35+1.1*out(k*2.4));b.m.scale.x=b.m.scale.z=w}
  for(let i=this.bolts.length-1;i>=0;i--){const b=this.bolts[i];b.t-=dt;b.m.opacity=clamp(b.t/.2,0,1);if(b.t<=0){this.sc.remove(b.g);b.g.traverse(o=>o.geometry&&o.geometry.dispose());b.m.dispose();this.bolts.splice(i,1)}}
  this.fx.cam=c;if(dt>0)this.fx.update(dt);this.sky.position.copy(c.position);
  this.draw()}
draw(){return dry(()=>this.draw1())}
 draw1(){
  const r=this.r,c=this.cam,sm0=r.shadowMap.enabled,ac=r.autoClear,tm=r.toneMapping,cc=r.getClearColor(this._cc||(this._cc=new THREE.Color())).clone(),ca=r.getClearAlpha();r.shadowMap.enabled=false;r.autoClear=true;r.toneMapping=THREE.NoToneMapping;r.setClearColor(0,0);c.layers.enableAll();
  if(!this.lo&&this.sea.visible&&this.P.uBlack.value<.99){                      // the mirror: the same set seen from under the water
   const m=this.mc||(this.mc=new THREE.PerspectiveCamera()),p=c.position,f=V(0,0,-1).applyQuaternion(c.quaternion),up=V(0,1,0).applyQuaternion(c.quaternion);m.layers.enableAll();m.position.set(p.x,-p.y,p.z);m.up.set(up.x,-up.y,up.z);m.lookAt(p.x+f.x,-(p.y+f.y),p.z+f.z);m.projectionMatrix.copy(c.projectionMatrix);m.projectionMatrixInverse.copy(c.projectionMatrixInverse);m.updateMatrixWorld();
   this.SU.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
   this.sea.visible=false;const sh=[];for(const k in this.actors){const a=this.actors[k];sh.push([a.sh,a.sh.visible]);a.sh.visible=false}this.sky.position.copy(m.position);this.sky.position.y=0;r.clippingPlanes=this.cp||(this.cp=[new THREE.Plane(V(0,1,0),-.01)]);r.setRenderTarget(this.ref);r.render(this.sc,m);r.clippingPlanes=[];this.sky.position.copy(c.position);this.sea.visible=true;for(const[o,v]of sh)o.visible=v;this.SU.uRef.value=this.ref.texture}
  r.setRenderTarget(this.rt);r.render(this.sc,c);
  this.mB.uniforms.t.value=this.rt.texture;this.mB.uniforms.px.value.set(1/this.w,1/this.h);this.pass(this.mB,this.a1);const G=(s,d,x,y)=>{this.mG.uniforms.t.value=s.texture;this.mG.uniforms.d.value.set(x/s.width,y/s.height);this.pass(this.mG,d)};
  G(this.a1,this.a2,1.2,0);G(this.a2,this.a1,0,1.2);G(this.a1,this.c1,1.3,0);G(this.c1,this.c2,0,1.3);G(this.c2,this.c1,1.8,0);G(this.c1,this.c2,0,1.8);
  this.P.t.value=this.rt.texture;this.P.b1.value=this.a1.texture;this.P.b2.value=this.c2.texture;this.pass(this.mC,null);
  r.shadowMap.enabled=sm0;r.autoClear=ac;r.toneMapping=tm;r.setClearColor(cc,ca)}
 // draw everything once, small, so that nothing stutters the first time it is on screen
 warm(){try{this.shot(0,2,10,0,1,0,50);this.lit=[1,1,1];this.waves(1,20,200,'red');this.waves(0);this.frame(0,.016);this.r.setRenderTarget(null)}catch(e){console.warn(e)}}
}
const CSS=`#film{position:fixed;inset:0;z-index:18;pointer-events:none;overflow:hidden;color:#fff;font-family:var(--disp,Impact,sans-serif);display:none}#film.on{display:block}
body.filming #hud,body.filming #wxTag,body.filming #riftTag,body.filming #touch,body.filming #finTrack,body.filming #finCard,body.filming #finTint,body.filming #finBeat,body.filming #finBlue,body.filming #duelDim,body.filming #duelBarT,body.filming #duelBarB,body.filming #duelLines,body.filming #duelTitle,body.filming #flUnder,body.filming #flDrown,body.filming #toastG{opacity:0!important}
#film .fs{position:absolute}
#filmFx{position:fixed;inset:0;z-index:17;pointer-events:none;display:none;overflow:hidden}#filmFx.on{display:block}#filmFx i{position:absolute;inset:0;opacity:0}#filmFx .bk{background:#000}#filmFx .wh{background:#fff}#filmFx .b1,#filmFx .b2{opacity:1;background:#000;height:0;inset:0 0 auto 0;transition:height .25s cubic-bezier(.2,1,.3,1)}#filmFx .b2{inset:auto 0 0 0}
#filmFx .ln{inset:-20%;background:repeating-conic-gradient(from 3deg at 50% 50%,transparent 0 5.1deg,rgba(255,255,255,.75) 5.3deg 5.6deg,transparent 5.9deg 9.7deg,rgba(255,255,255,.5) 9.8deg 10deg,transparent 10.2deg 17deg);-webkit-mask:radial-gradient(closest-side,transparent 52%,#000 96%);mask:radial-gradient(closest-side,transparent 52%,#000 96%)}
#film .nm{bottom:12.5vh;font:italic 900 clamp(26px,8.4vh,86px)/.86 Impact,'Arial Black',sans-serif;text-transform:uppercase;letter-spacing:.01em;text-shadow:0 .05em 0 rgba(0,0,0,.55),0 0 .5em var(--c)}#film .nm small{display:block;font:800 clamp(11px,2.3vh,20px)/1.5 var(--ui,Arial);letter-spacing:.02em;text-transform:none;text-shadow:0 1px 4px #000;color:#fff;font-style:normal;margin-top:.35em}
#film .nm::after{content:'';display:block;height:.7vh;margin-top:1vh;background:linear-gradient(90deg,var(--c),transparent);transform-origin:0 0;animation:fBar .5s .1s cubic-bezier(.2,1,.3,1) backwards}
#film .nm.l{left:6vw;animation:fInL .34s cubic-bezier(.15,1.2,.3,1)}#film .nm.r{right:6vw;text-align:right;animation:fInR .34s cubic-bezier(.15,1.2,.3,1)}#film .nm.r::after{background:linear-gradient(270deg,var(--c),transparent);transform-origin:100% 0}
#film .nm em{display:inline-block;font:800 clamp(10px,2vh,17px)/1 var(--ui,Arial);background:var(--c);color:#0a0610;border-radius:.4em;padding:.35em .7em;margin:0 0 .5em;text-shadow:none;letter-spacing:0;text-transform:none}
@keyframes fInL{from{transform:translateX(-40vw) skewX(24deg);opacity:0}}@keyframes fInR{from{transform:translateX(40vw) skewX(-24deg);opacity:0}}@keyframes fBar{from{transform:scaleX(0)}}
#film .ti{left:0;right:0;text-align:center;top:var(--y,30vh);font:italic 900 clamp(56px,23vh,250px)/.86 Impact,'Arial Black',sans-serif;text-transform:uppercase}#film .ti b{display:inline-block;padding:0 .12em;background:linear-gradient(180deg,#fff 0 40%,var(--c2,#ffd0a0) 41% 50%,var(--c,#ff5a2a) 51%,var(--c3,#8a0f0a));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 .03em 0 #000) drop-shadow(0 .055em 0 rgba(0,0,0,.75)) drop-shadow(0 0 .16em var(--c));animation:fTi .5s cubic-bezier(.15,1.5,.3,1) backwards}
#film .ti small{display:block;font:800 clamp(13px,3.2vh,30px)/1.4 var(--ui,Arial);font-style:normal;text-transform:none;text-shadow:0 2px 8px #000;margin-top:.5em;animation:fUp .4s .25s backwards}
@keyframes fTi{0%{transform:scale(3.6);opacity:0}55%{transform:scale(.93);opacity:1}}@keyframes fUp{from{transform:translateY(3vh);opacity:0}}
#film .num{inset:0;display:grid;place-items:center;font:italic 900 78vh/1 Impact,'Arial Black',sans-serif;animation:fNum .5s cubic-bezier(.1,1.1,.3,1)}@keyframes fNum{0%{transform:scale(2.6) rotate(-7deg);opacity:0;filter:blur(14px)}45%{transform:scale(.96) rotate(1deg);opacity:1;filter:none}}
#film .out{animation:fOut .22s ease-in forwards!important}@keyframes fOut{to{opacity:0;transform:scale(1.06)}}`;
