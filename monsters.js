// v107 "Dead Air": the monsters. Original designs, modelled in code, no image files.
//  harold     Long Harold, a lighthouse keeper who drowned: five metres of wet oilskin with a mouth inside the hood. Only moves while nobody looks
//  hummer     blind, runs on four long arms, and has a horn of flesh for a head. It hunts whatever it hears
//  broadcast  a heap of old televisions that got up and walked on its own cables. It wants to be watched
//  neighbour  looks like a player, until it is close (drawn from the player's own picture, bent out of shape)
// Every model is a few merged meshes with vertex colours, plus the parts that move. makeMonster(kind) returns {root,update(dt,state)}.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {charTex,crispMat} from './shared.js';
import {MORE} from './monsters2.js';
import {MORE3} from './monsters3.js';
const TAU=Math.PI*2,R=Math.random,V=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=f=>f*f*(3-2*f),u=s(x-i),v=s(y-j),w=s(z-k),h=(a,b,c)=>hash(i+a,j+b,k+c);
 return lerp(lerp(lerp(h(0,0,0),h(1,0,0),u),lerp(h(0,1,0),h(1,1,0),u),v),lerp(lerp(h(0,0,1),h(1,0,1),u),lerp(h(0,1,1),h(1,1,1),u),v),w)};
const C=new THREE.Color();
// wet skin and wet cloth: they catch the torch. v122: worked out for every pixel. Pores, wrinkles, warts and veins on skin; threads, stains and creases on cloth;
// scratches and dirt on plastic and metal. paint() writes what each part is made of (0 skin, 1 cloth, 2 hard) into the attribute "mt"
export const SURF={lo:false};
const SF=`varying vec3 vO;varying float vMt;float wetK=1.,wetS=0.;
float h3(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float rdg(float n,float p){return pow(1.-abs(2.*n-1.),p);}
float surf(vec3 p,inout vec3 c){float w=length(fwidth(p));p+=sin(p.yzx*11.+sin(p.zxy*7.)*1.7)*.022;float k1=clamp(1.2-w*22.,0.,1.),k2=clamp(1.2-w*75.,0.,1.),a=n3(p*5.),H=0.;
 if(vMt<.5){float wr=k1>0.?rdg(n3(p*vec3(13.,31.,13.)+a*2.5),4.):0.,ve=rdg(n3(p*7.+a*1.6+7.)*.8+n3(p*17.)*.2,18.)*smoothstep(.35,.6,n3(p*3.3+1.)),wt=smoothstep(.74,.92,n3(p*27.));
  #ifndef WLO
  float po=k2>0.?n3(p*130.):.5;H-=po*.0011*k2;c*=1.+(po-.5)*.35*k2;float dr=smoothstep(.80,.92,n3(p*vec3(62.,40.,62.)));H+=dr*.002*k2;wetS=dr*k2;
  #endif
  H+=(wt*.005-wr*.0046+ve*.0030)*k1;c*=mix(1.,.45,wr*k1*.8);c=mix(c,vec3(.055,.020,.050),ve*.62);c=mix(c,c*vec3(1.16,.70,.66),smoothstep(.55,.85,a)*.7);c*=.72+.55*a;wetK=.55+1.5*smoothstep(.35,.75,n3(p*3.+4.));}
 else if(vMt<1.5){float b=n3(p*13.),fo=n3(p*vec3(9.,2.6,9.)+3.),cr=rdg(n3(p*vec3(12.,4.5,12.)+b*.8),3.),ck=rdg(n3(p*vec3(26.,17.,26.)+a*2.),9.),st=smoothstep(.42,.66,n3(p*vec3(2.7,1.7,2.7)+9.)*.62+b*.38),run=smoothstep(.56,.80,n3(p*vec3(26.,1.5,26.))*.8+b*.2);H+=(fo*.040-cr*.013-ck*.004)*k1;
  #ifndef WLO
  float th=k2>0.?n3(p*vec3(210.,60.,210.))+n3(p*vec3(60.,230.,60.)):1.;H+=(th-1.)*.0020*k2;c*=1.+(th-1.)*.7*k2;
  #endif
  c*=(.50+.70*fo)*(1.-.50*cr*k1)*(1.-.62*ck*k1);float lu=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(lu)*vec3(.62,.60,.46),st*.75);c=mix(c,c*.30,run*.8);c+=vec3(.020,.026,.010)*smoothstep(.60,.8,b)*st;wetK=.10+1.1*run+.35*st;}
 else{float b=n3(p*13.),sc=smoothstep(.80,.88,n3(p*vec3(3.,120.,3.)+a*5.))*smoothstep(.5,.7,n3(p*4.+5.))*k1,di=smoothstep(.34,.68,n3(p*3.1+2.)*.6+b*.4),dr=smoothstep(.60,.84,n3(p*vec3(22.,1.6,22.))),cp=smoothstep(.70,.76,n3(p*9.)*.7+b*.3);H-=sc*.0012+cp*.004*k1;c=mix(c,c*vec3(.24,.18,.13)+vec3(.012,.009,.005),di);c=mix(c,c*.32,dr*.85);c=mix(c,vec3(.10,.055,.030),cp);c=mix(c,vec3(.20,.19,.17),sc*.3);wetK=1.2-1.05*di;}
 return H;}
`;
const wetC=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float mt;varying vec3 vO;varying float vMt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vMt=mt;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+SF).replace('#include <color_fragment>','#include <color_fragment>\nfloat sH=surf(vO,diffuseColor.rgb);').replace('#include <specularmap_fragment>','#include <specularmap_fragment>\nspecularStrength*=wetK+wetS*2.;')
 .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1)*faceDirection;vec3 gr=sign(de)*(dFdx(sH)*r1+dFdy(sH)*r2);normal=normalize(abs(de)*normal-gr);}')
 .replace('#include <opaque_fragment>','{float rm=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=rm*(vec3(.006,.009,.014)+reflectedLight.directDiffuse*.55);}\n#include <opaque_fragment>')};
const WET=()=>{const m=new THREE.MeshPhongMaterial({vertexColors:true,shininess:38,specular:'#3a4248',side:THREE.DoubleSide}),lo=SURF.lo;if(lo)m.defines={WLO:1};m.onBeforeCompile=wetC;m.customProgramCacheKey=()=>'wet'+(lo?1:0);return m};
const BLACK=()=>new THREE.MeshBasicMaterial({color:'#000',side:THREE.DoubleSide,fog:false});
// colour every vertex with f(x,y,z,n) -> [r,g,b] or a css colour, and make it ready to merge
function paint(g,f,mt=f&&f.mt||0){g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const p=g.attributes.position,a=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const c=typeof f==='function'?f(p.getX(i),p.getY(i),p.getZ(i)):f;if(Array.isArray(c)){a[i*3]=c[0];a[i*3+1]=c[1];a[i*3+2]=c[2]}else{C.set(c);a[i*3]=C.r;a[i*3+1]=C.g;a[i*3+2]=C.b}}
 g.setAttribute('color',new THREE.BufferAttribute(a,3));g.setAttribute('mt',new THREE.BufferAttribute(new Float32Array(p.count).fill(mt),1));return g}
const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz)));return g};
// a tube through points with its own thickness everywhere. bump(u,a) pushes the surface in and out
function tube(P,rad,o={}){const n=o.n||P.length*4,m=o.m||10,c=new THREE.CatmullRomCurve3(P),pos=[],idx=[],fr=c.computeFrenetFrames(n,false),q=V(0,0,0);
 for(let i=0;i<=n;i++){const u=i/n,p=c.getPointAt(u),r=typeof rad==='function'?rad(u):rad;for(let j=0;j<=m;j++){const a=j/m*TAU,k=r*(1+(o.bump?o.bump(u,a):0));q.copy(p).addScaledVector(fr.normals[i],Math.cos(a)*k).addScaledVector(fr.binormals[i],Math.sin(a)*k*(o.flat||1));pos.push(q.x,q.y,q.z)}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const mesh=(L,m)=>new THREE.Mesh(mergeGeometries(L,false),m);
const tooth=(r,h)=>new THREE.ConeGeometry(r,h,5);
// a bony hand: palm and long fingers with knuckles, pointing down -y. curl 0..1
function hand(col,len=1,curl=.3,nails='#1a1712'){const L=[paint(at(new THREE.SphereGeometry(.11,8,6),0,-.08,0,0,0,0,.95,1.25,.5),col)];
 for(let i=0;i<5;i++){const th=i===4,x=th?.1:(i-1.5)*.058,a=th?.9:(i-1.5)*.13,l=(th?.24:.40-Math.abs(i-1.5)*.03)*len,P=[V(x,-.13+(th?.08:0),0)];let ang=a,y=P[0].y,z=0,xx=x;for(let s=0;s<3;s++){const b=curl*(s+.6)*.6;xx+=Math.sin(ang)*l/3;y-=Math.cos(b)*l/3;z+=Math.sin(b)*l/3;P.push(V(xx,y,z))}
  L.push(paint(tube(P,u=>.021*(1-.45*u)*(1+.35*Math.pow(Math.abs(Math.cos(u*Math.PI*3)),6)),{n:12,m:6}),col));L.push(paint(at(tooth(.013,.09*len),xx,y-.03*len,z,Math.PI-curl),nails))}
 return L}
// two bones between a and b with the joint pushed towards pole. The meshes are built 1 m long down -y
const _d=V(0,0,0),_m=V(0,0,0),_q=new THREE.Quaternion(),DOWN=V(0,-1,0);
function bone(o,a,b){_d.subVectors(b,a);const l=_d.length()||.001;o.position.copy(a);o.quaternion.setFromUnitVectors(DOWN,_d.divideScalar(l));o.scale.set(1,l,1)}
function ik(up,lo,a,b,l1,l2,pole){const d=clamp(a.distanceTo(b),.05,(l1+l2)*.999),x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=_m.subVectors(b,a).normalize(),p=pole.clone().addScaledVector(n,-pole.dot(n)).normalize(),k=a.clone().addScaledVector(n,x).addScaledVector(p,h);bone(up,a,k);bone(lo,k,b);return k}

// ================================================================ Long Harold
function harold(){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);const wet=WET(),oil=(x,y,z)=>{const n=vn(x*3,y*2.2,z*3),d=vn(x*11,y*1.3,z*11);const k=.11+.20*n-.09*d,low=clamp(1-y/1.6,0,1);return[k*(.95-.35*low),k*(.74-.18*low),k*(.30+.12*low)]};oil.mt=1;
 // the coat: it hangs from the shoulders in heavy folds and drags on the floor
 const pr=[[1.02,0],[.93,.12],[.80,.6],[.68,1.3],[.58,2.1],[.54,2.8],[.60,3.35],[.66,3.7],[.52,3.98],[.26,4.14]].map(q=>new THREE.Vector2(...q)),cg=new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(44),64),p=cg.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),dn=clamp(1-y/3.6,0,1),f=1+(.10*Math.sin(a*9+vn(a*2,y*.6,1)*5)+.05*Math.sin(a*19+y*1.1))*dn+.05*(vn(x*4,y*4,z*4)-.5);let yy=y;if(y<.25)yy+=.16*(vn(a*5,1,2)-.3);p.setXYZ(i,x*f,yy,z*f*(y>2.6?.72:.72+.2*dn))}
 cg.computeVertexNormals();const coat=[paint(cg,oil)];
 // buttons, a torn collar, weed and rope hung on him
 for(let i=0;i<6;i++)coat.push(paint(at(new THREE.CylinderGeometry(.05,.05,.03,10),.05,3.5-i*.42,.50+i*.032,Math.PI/2),'#6a5a2a'));
 coat.push(paint(tube([V(-.55,3.72,.1),V(-.2,3.35,.5),V(.25,2.95,.52),V(.5,2.5,.3),V(.45,2.2,-.25),V(-.1,2.35,-.5),V(-.55,2.9,-.2),V(-.55,3.72,.1)],.045,{n:60,m:7,bump:(u,a)=>.25*Math.sin(u*260+a)}),'#4a4030'));
 {const org=(x,y,z)=>{const n=vn(x*34,y*34,z*34);return[.27+.16*n,.25+.15*n,.21+.13*n]},grow=(cx,cy,cz,nx,nz,n,sp)=>{for(let i=0;i<n;i++){const q=hash(i,cx*9,1)*TAU,l=Math.sqrt(hash(i,cy*7,2))*sp,rr=.022+.045*hash(i,3,cz*5),x=cx-nz*Math.cos(q)*l,z=cz+nx*Math.cos(q)*l,y=cy+Math.sin(q)*l,g=new THREE.CylinderGeometry(rr*.42,rr,rr*1.25,7,1,true);g.rotateX(Math.PI/2);g.rotateY(Math.atan2(nx,nz)+(hash(i,5,5)-.5)*.7);coat.push(paint(at(g,x,y,z),org));coat.push(paint(at(new THREE.SphereGeometry(rr*.40,5,4),x+nx*rr*.3,y,z+nz*rr*.3),'#050404'))}};grow(-.34,3.55,.42,-.45,.9,17,.30);grow(.52,1.5,.42,.7,.7,15,.34);grow(-.62,.9,.35,-.8,.55,13,.26);grow(.5,3.72,-.1,.95,.2,10,.2);
 // the hem has rotted into strips
 for(let i=0;i<22;i++){const a=i/22*TAU+hash(i,1,1)*.2,rr=.94,x=Math.cos(a)*rr,z=Math.sin(a)*rr*.9,l=.25+.55*hash(i,2,2);coat.push(paint(tube([V(x*.93,.55,z*.93),V(x*1.02,.25,z*1.02),V(x*1.10,.03,z*1.10),V(x*(1.12+l*.5),.012,z*(1.12+l*.5))],u=>.07*(1-u*.7),{n:9,m:5,flat:.22}),oil))}}
 for(let i=0;i<16;i++){const a=i*2.4,y0=2.2+R()*1.6,r0=.6,l=.5+R()*1.1,x=Math.cos(a)*r0,z=Math.sin(a)*r0*.8;coat.push(paint(tube([V(x,y0,z),V(x*1.12,y0-l*.4,z*1.12),V(x*1.06+.06*Math.sin(i),y0-l,z*1.1)],u=>.035*(1-u*.8),{n:10,m:4,flat:.25}),i%3?'#16281a':'#2c3a14'))}
 body.add(mesh(coat,wet));
 // head: a deep hood on a neck that is too long. Nothing in it but wet dark, two lights, and the mouth
 const head=new THREE.Group();head.position.set(0,4.02,.02);body.add(head);
 const hg=new THREE.SphereGeometry(.50,40,30),hp=hg.attributes.position,ix=[];for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);const pk=clamp((y-.1)/.4,0,1);z+=z<0?-pk*.12:pk*.30;y*=1.32;x*=.86-.1*pk;const n=1+.10*(vn(x*5,y*4,z*5)-.5)+.02*Math.sin(y*26);hp.setXYZ(i,x*n,y*n+.42,z*n)}
 for(let i=0;i<hg.index.count;i+=3){const t=[0,1,2].map(k=>hg.index.getX(i+k)),cx=t.reduce((s,q)=>s+hp.getX(q),0)/3,cy=t.reduce((s,q)=>s+hp.getY(q),0)/3-.40,cz=t.reduce((s,q)=>s+hp.getZ(q),0)/3;if(cz>.1&&(cx/.27)**2+(cy/.45)**2<1)continue;ix.push(...t)}hg.setIndex(ix);hg.computeVertexNormals();
 const hood=[paint(hg,oil),paint(tube([V(0,-.35,0),V(0,0,.02),V(0,.2,.02)],.2,{n:8,m:12}),'#0b0b0a')];
 {const P=[];for(let i=0;i<=26;i++){const a=i/26*TAU;P.push(V(Math.sin(a)*.335,.42+Math.cos(a)*.53,.36+.12*Math.max(0,Math.cos(a))-.05*Math.abs(Math.sin(a))))}hood.push(paint(tube(P,.045,{n:60,m:7,bump:(u,a)=>.3*Math.sin(u*90)*.4}),oil))}
 head.add(mesh(hood,wet));const dark=new THREE.Mesh(new THREE.SphereGeometry(.40,20,14),BLACK());dark.scale.set(.99,1.5,.80);dark.position.set(0,.43,-.02);head.add(dark);
 // the mouth opens sideways: two plates of gum, each with its rows of needles
 const jaws=[];for(const s of[-1,1]){const j=new THREE.Group(),L=[];j.position.set(0,.27,.29);const gum=[];for(let i=0;i<=8;i++){const u=i/8;gum.push(V(s*(.045+.085*Math.sin(u*Math.PI)),.27-u*.62,.05-.05*Math.cos(u*TAU)))}
  L.push(paint(tube(gum,u=>.036*(.5+Math.sin(u*Math.PI)),{n:22,m:7}),(x,y,z)=>{const n=vn(x*20,y*20,z*20);return[.26+.12*n,.035,.045]}));
  for(let r=0;r<2;r++)for(let i=0;i<13;i++){const u=(i+.5+r*.4)/13.6,x=s*(.035+.085*Math.sin(u*Math.PI)),y=.27-u*.62,h=(.10+.07*hash(i,r,s))*(.55+.6*Math.sin(u*Math.PI));L.push(paint(at(tooth(.012,h),x-s*h*.42,y,.085-r*.045,0,0,s*(Math.PI/2+.18*(hash(i,s,r)-.5))),i%4?'#cfc6a2':'#8f8352'))}
  const m=mesh(L,wet);j.add(m);head.add(j);jaws.push(j)}
 const throat=new THREE.Mesh(new THREE.SphereGeometry(.15,12,10),new THREE.MeshBasicMaterial({color:'#2a0306'}));throat.scale.set(.5,1.9,.4);throat.position.set(0,.24,.2);head.add(throat);
 const eyes=[];for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.021,8,8),new THREE.MeshBasicMaterial({color:'#e9f2d0',fog:false}));e.position.set(s*(s>0?.155:.13),s>0?.72:.67,.30);head.add(e);eyes.push(e)}
 // arms: sleeves that reach the floor, and hands that should not fit in them
 const arms=[];const sl=(r0,r1)=>paint(tube([V(0,0,0),V(.02,-.35,0),V(-.02,-.7,0),V(0,-1,0)],u=>lerp(r0,r1,u),{n:16,m:12,bump:(u,a)=>.16*(vn(Math.cos(a)*2+3,u*9,Math.sin(a)*2+3)-.5)+.07*Math.sin(a*4+u*5)+.05*Math.sin(u*31+Math.sin(a)*3)*u}),(x,y,z)=>oil(x+3,y+3,z),1),skin=(x,y,z)=>{const n=vn(x*30,y*30,z*30);return[.26+.12*n,.28+.12*n,.23+.09*n]};
 for(const s of[-1,1]){const up=new THREE.Mesh(sl(.20,.17),wet),lo=new THREE.Mesh(sl(.17,.25),wet),h=new THREE.Group();h.add(mesh([...hand(skin,1.9,s<0?.35:.85),paint(tube([V(0,.3,0),V(0,0,0)],.055,{n:4,m:7}),skin)],wet));body.add(up,lo,h);arms.push({s,up,lo,h,at:V(s*.56,3.68,0),to:V(s*.8,1.2,.25)})}
 // his lantern: sea glass, and something moving in it
 const lan=new THREE.Group();{const m='#2a2620',L=[paint(at(new THREE.CylinderGeometry(.16,.19,.07,8),0,-.62,0),m),paint(at(new THREE.ConeGeometry(.2,.16,8),0,-.16,0),m),paint(at(new THREE.TorusGeometry(.1,.014,5,14),0,-.02,0),m)];for(let i=0;i<4;i++){const a=i*1.571+.785;L.push(paint(at(new THREE.CylinderGeometry(.012,.012,.4,5),Math.cos(a)*.15,-.41,Math.sin(a)*.15),m))}lan.add(mesh(L,wet))}
 const flame=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),new THREE.MeshBasicMaterial({color:'#b6ffca',fog:false}));flame.position.y=-.42;const glow=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),new THREE.MeshBasicMaterial({color:'#4fd88a',transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}));glow.position.y=-.42;lan.add(flame,glow);arms[1].h.add(lan);lan.position.set(.02,-.62,.18);
 // how he can be found standing. Each time he moves he picks another one
 const POSE=[{l:[-.62,1.15,.3],r:[.75,1.55,.5],lean:0,tilt:.0,m:.12},{l:[-.5,2.7,1.5],r:[.7,1.7,.4],lean:.12,tilt:.55,m:.3},{l:[-.3,3.3,1.2],r:[.35,3.3,1.2],lean:.28,tilt:-.35,m:.7},{l:[-1.5,4.7,.3],r:[1.35,2.3,.7],lean:-.05,tilt:.95,m:.2},{l:[-.6,.5,1.1],r:[.7,2.6,1.3],lean:.55,tilt:-.7,m:.5},{l:[-1.3,2.6,1.5],r:[1.3,3.1,1.5],lean:.3,tilt:.1,m:1}];
 const st={p:-1,open:.1,w:0};
 return{root,h:4.9,light:V(.75,1.2,.6),lc:'#5cf09a',
  update(dt,s){st.w+=dt;const P=s.scare?POSE[5]:POSE[(s.pose|0)%POSE.length],k=s.scare?1:1;body.rotation.x=P.lean*(s.scare?.4:1);body.position.y=s.scare?0:-.0;
   for(const a of arms){const q=a.s<0?P.l:P.r;a.to.set(q[0],q[1],q[2]);ik(a.up,a.lo,a.at,a.to,1.45,1.5,V(a.s*1.1,-.5,-.8));a.h.position.copy(a.to);if(a.s>0){a.h.quaternion.copy(body.quaternion).invert();a.h.rotation.z+=Math.sin(st.w*.9)*.05}else a.h.quaternion.copy(a.lo.quaternion)}
   head.rotation.set((s.pitch||0)*k-P.lean*.7,(s.look||0),P.tilt+(s.scare?Math.sin(st.w*38)*.10:0));const want=s.scare?1.5:P.m*(s.near?1.3:.6);st.open=lerp(st.open,want,Math.min(1,dt*(s.scare?16:3)));jaws[0].rotation.y=st.open*.5;jaws[1].rotation.y=-st.open*.5;jaws[0].position.x=-st.open*.075;jaws[1].position.x=st.open*.075;throat.scale.x=.3+st.open*.5;
   const fl=.75+.25*Math.sin(st.w*9+Math.sin(st.w*23));flame.scale.setScalar(fl);glow.scale.setScalar(.9+fl*.3);const b=s.stun?.1:1;for(const e of eyes)e.visible=b>.5&&(Math.sin(st.w*.7+e.position.x*3)>-.97)}}}

// ================================================================ The Hummer
function hummer(){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);const wet=WET();wet.shininess=60;const skin=(x,y,z)=>{const n=vn(x*5,y*5,z*5),v=Math.pow(1-Math.abs(vn(x*7+9,y*7,z*7)*2-1),7),b=clamp((y-.1)*1.2,0,1);return[lerp(.27,.15,b)+.10*n-.10*v,lerp(.225,.125,b)+.08*n-.13*v,lerp(.215,.13,b)+.07*n-.08*v]};
 // a starved trunk: ribs, and a spine that is trying to get out
 const sp=[V(0,-.18,-1.25),V(0,.02,-.8),V(0,.16,-.25),V(0,.10,.35),V(0,.02,.8)],rad=u=>.10+.30*Math.pow(Math.sin(Math.min(1,u*1.12+.05)*Math.PI*.82),.8)*(1-.35*Math.exp(-Math.pow((u-.33)*7,2))),L=[];
 L.push(paint(tube(sp,rad,{n:70,m:26,flat:.92,bump:(u,a)=>u>.42&&u<.93?.13*Math.pow(Math.abs(Math.sin(u*47)),3)*(.4+.6*Math.abs(Math.sin(a))):0}),skin));
 const cv=new THREE.CatmullRomCurve3(sp);for(let i=0;i<19;i++){const u=.04+i/19*.92,q=cv.getPointAt(u);L.push(paint(at(new THREE.ConeGeometry(.042,.13+.05*Math.sin(i),5),q.x,q.y+rad(u)*.96+.03,q.z,-.5),'#b9ab98'))}
 for(let i=0;i<34;i++){const u=.1+R()*.85,a=R()*TAU,q=cv.getPointAt(u),r=rad(u);L.push(paint(at(new THREE.SphereGeometry(.018+R()*.03,6,5),q.x+Math.cos(a)*r,q.y+Math.sin(a)*r*.92,q.z),R()<.5?'#5a2a30':'#7a4a48'))}
 body.add(mesh(L,wet));
 // neck and horn: wide as a wheel, ringed with teeth all the way down
 const neck=new THREE.Group();neck.position.set(0,.05,.78);body.add(neck);neck.add(mesh([paint(tube([V(0,0,-.05),V(0,.14,.25),V(0,.20,.55)],u=>.19-.05*u,{n:20,m:14,bump:(u,a)=>.10*Math.sin(u*44)+.06*Math.sin(a*6)}),skin)],wet));
 const horn=new THREE.Group();horn.position.set(0,.20,.5);neck.add(horn);const N=20,M=44,mk=(inn)=>{const pos=[],idx=[];for(let i=0;i<=N;i++){const u=i/N;for(let j=0;j<=M;j++){const a=j/M*TAU,r=(.11+.56*Math.pow(u,2.3))*(1+.10*Math.pow(u,2)*Math.sin(a*8)+.04*Math.sin(a*3))-(inn?.022:0);pos.push(Math.cos(a)*r,Math.sin(a)*r,u*.72-.10*Math.pow(u,5)*(1+.7*Math.sin(a*8)))}}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;inn?idx.push(a,b,a+1,b,b+1,a+1):idx.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g};
 const HL=[paint(mk(0),(x,y,z)=>skin(x+4,y,z)),paint(mk(1),(x,y,z)=>{const n=vn(x*14,y*14,z*9),d=clamp(z/.7,0,1);return[.03+.17*d*(.35+.8*n),.008+.045*d*n,.012+.04*d*n]})];
 for(let r=0;r<4;r++){const u=.93-r*.19,rr=.11+.56*Math.pow(u,2.3)-.02,n=[30,22,15,10][r];for(let j=0;j<n;j++){const a=j/n*TAU+r*.3,h=(.14-.022*r)*(.7+.6*hash(j,r,3));const g=tooth(.017,h);g.translate(0,h/2,0);g.rotateX(.42);g.rotateZ(Math.PI);g.translate(0,rr,u*.72-.05);g.rotateZ(a);HL.push(paint(g,j%5?'#d8ceb0':'#93855c'))}}
 horn.add(mesh(HL,wet));const hole=new THREE.Mesh(new THREE.CircleGeometry(.13,16),BLACK());hole.position.z=.05;horn.add(hole);
 // four arms where legs should be. The elbows stand higher than its back
 const seg=(r0,r1)=>paint(tube([V(0,0,0),V(.015,-.3,.01),V(-.015,-.65,0),V(0,-1,0)],u=>lerp(r0,r1,u)*(1+.35*Math.exp(-Math.pow((u-.22)*5,2))),{n:20,m:10,bump:(u,a)=>.09*Math.sin(a*3+u*7)}),(x,y,z)=>skin(x+7,y*2,z)),legs=[];
 for(const f of[1,-1])for(const s of[-1,1]){const up=new THREE.Mesh(seg(.105,.062),wet),lo=new THREE.Mesh(seg(.072,.045),wet),h=mesh(hand((x,y,z)=>skin(x*2,y,z+6),1.25,.15,'#2a1c16'),wet);root.add(up,lo,h);legs.push({s,f,up,lo,h,at:V(s*.27,.02,f>0?.55:-.85),foot:V(0,0,0),ph:(f>0)===(s>0)?0:.5})}
 const st={w:0,g:0,hum:0,tw:0},a=V(0,0,0),b=V(0,0,0);
 return{root,h:1.9,light:null,
  update(dt,s){st.w+=dt;const sp=s.speed||0,run=clamp(sp/9,0,1);st.g=(st.g+dt*(sp*.36))%1;const by=s.scare?1.0:.98-.10*run+Math.sin(st.g*TAU*2)*.06*run+Math.sin(st.w*1.3)*.02;body.position.y=by;body.rotation.z=Math.sin(st.g*TAU)*.07*run;body.rotation.x=(s.st===1?-.06:.10)-run*.05-(s.scare?.3:0);
   if((st.tw-=dt)<0){st.tw=.4+R()*2.4;st.tx=(R()-.5)*1.5;st.ty=(R()-.5)*.8}const hun=s.st===1||s.scare;neck.rotation.y=lerp(neck.rotation.y,hun?0:st.tx||0,Math.min(1,dt*(hun?6:9)));neck.rotation.x=lerp(neck.rotation.x,hun?.02:st.ty||0,Math.min(1,dt*7));neck.rotation.z=s.scare?Math.sin(st.w*41)*.16:Math.sin(st.w*2.1)*.06;
   const hm=1+(.05+.09*(hun?1:.3))*Math.sin(st.w*(hun?46:19));horn.scale.set(hm*(s.scare?1.25:1),hm*(s.scare?1.25:1),s.scare?1.2:1);
   for(const l of legs){const u=(st.g+l.ph)%1,sw=u<.42?u/.42:0,x=l.s*(.72-.1*run),z0=l.f>0?1.0:-1.05,st0=.62*run+.02;let z=u<.42?lerp(-st0,st0,sw):lerp(st0,-st0,(u-.42)/.58),y=u<.42?Math.sin(sw*Math.PI)*.42*run:0;if(s.scare&&l.f>0){z=.5;y=1.25+Math.sin(st.w*30+l.s)*.08}
    a.copy(l.at);a.applyEuler(body.rotation);a.y+=by;b.set(x,.16+y,z0+z);ik(l.up,l.lo,a,b,1.05,1.12,V(l.s*.75,1.6,l.f>0?-.1:-.35));l.h.position.copy(b);l.h.position.y+=.05;l.h.rotation.set(-1.45+(u<.42?-.7*run:0),l.s*-.25,0)}}}}

// ================================================================ The Broadcast
// all televisions on the island show the same few programmes: snow, an eye, a mouth, a card with words on it
export class Tele{
 constructor(){this.w=112;this.h=84;this.ch=['eye','mouth','snow','card'].map(k=>{const c=document.createElement('canvas');c.width=this.w;c.height=this.h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;const x=c.getContext('2d');x.fillStyle='#223';x.fillRect(0,0,c.width,c.height);return{k,c,x,t,m:new THREE.MeshBasicMaterial({map:t,fog:false})}});
  const n=this.nz=document.createElement('canvas');n.width=n.height=128;const d=n.getContext('2d'),im=d.createImageData(128,128);for(let i=0;i<im.data.length;i+=4){const v=Math.pow(R(),1.6)*255;im.data[i]=v*.86;im.data[i+1]=v*.95;im.data[i+2]=v;im.data[i+3]=255}d.putImageData(im,0,0);this.t=0;this.f=0;this.text='STAY';this.px=0;this.py=0;this.gx=0;this.gy=0;this.on=1}
 snow(x,a){x.globalAlpha=a;x.drawImage(this.nz,-(R()*16|0),-(R()*44|0));x.globalAlpha=1}
 // one picture is redrawn per call, so the cost is spread out
 update(dt,talk,ang){this.t+=dt;if((this.acc=(this.acc||0)+dt)<.045)return;this.acc=0;const o=this.ch[this.f++%4],x=o.x,w=this.w,h=this.h,t=this.t;
  if(o.k==='snow'){x.fillStyle='#8a98a4';x.fillRect(0,0,w,h);this.snow(x,1)}
  else if(o.k==='eye'){if(R()<.06){this.gx=(R()-.5)*26;this.gy=(R()-.5)*14}this.px+=(this.gx-this.px)*.5;this.py+=(this.gy-this.py)*.5;x.fillStyle='#0a0e12';x.fillRect(0,0,w,h);const bl=Math.sin(t*.9)>.985?.1:1,oh=(ang?36:29)*bl;x.save();x.beginPath();x.moveTo(6,42);x.quadraticCurveTo(56,42-oh*1.55,106,42);x.quadraticCurveTo(56,42+oh*1.4,6,42);x.clip();x.fillStyle='#d6dcd2';x.fillRect(0,0,w,h);x.strokeStyle='rgba(150,28,34,.75)';x.lineWidth=1;for(let i=0;i<16;i++){const a=i/16*TAU;x.beginPath();x.moveTo(56+Math.cos(a)*54,42+Math.sin(a)*38);x.lineTo(56+Math.cos(a+.1)*36,42+Math.sin(a+.16)*26);x.lineTo(56+Math.cos(a-.06)*25,42+Math.sin(a-.03)*20);x.stroke()}
   const X=56+this.px,Y=42+this.py;x.fillStyle='#6f7d86';x.beginPath();x.arc(X,Y,19,0,TAU);x.fill();x.strokeStyle='#39444c';for(let i=0;i<22;i++){const a=i/22*TAU;x.beginPath();x.moveTo(X+Math.cos(a)*8,Y+Math.sin(a)*8);x.lineTo(X+Math.cos(a)*18,Y+Math.sin(a)*18);x.stroke()}x.fillStyle='#000';x.beginPath();x.arc(X,Y,ang?4+R()*2:9+Math.sin(t*3)*2,0,TAU);x.fill();x.fillStyle='#fff';x.fillRect(X-9,Y-10,5,4);x.restore();this.snow(x,.16)}
  else if(o.k==='mouth'){const op=ang?1:clamp(.18+.5*Math.abs(Math.sin(t*7.3)*Math.sin(t*3.1))*(talk?1.6:.5),0,1);x.fillStyle='#4a3230';x.fillRect(0,0,w,h);this.snow(x,.12);const H=9+op*30;x.fillStyle='#7a3a3c';x.beginPath();x.ellipse(56,44,51,H+7,0,0,TAU);x.fill();x.save();x.beginPath();x.ellipse(56,44,46,H,0,0,TAU);x.clip();x.fillStyle='#0c0204';x.fillRect(0,0,w,h);for(const s of[-1,1])for(let i=0;i<13;i++){const X=8+i*7.6,l=11+3*hash(i,s,1),Y=s<0?44-H-1:44+H+1;x.fillStyle=i%5===2?'#8d8460':'#d9d1b2';x.fillRect(X,s<0?Y:Y-l,6.6,l);x.fillStyle='#6b2a2c';x.fillRect(X,s<0?Y:Y-3,6.6,3)}x.restore();this.snow(x,.14)}
  else{x.fillStyle='#0d1622';x.fillRect(0,0,w,h);x.fillStyle='#d8e4ea';x.textAlign='center';const L=String(this.text).split(' '),big=L.length<3;x.font=`bold ${big?26:17}px monospace`;const off=R()<.12?(R()-.5)*16:0;L.slice(0,4).forEach((q,i)=>x.fillText(q,56+off,(big?48:28)+i*19-(L.length-1)*(big?12:0)));this.snow(x,.2)}
  x.fillStyle='rgba(0,0,0,.28)';for(let y=0;y<h;y+=3)x.fillRect(0,y,w,1);const by=(t*38+this.f*3)%(h+30)-20;x.fillStyle='rgba(210,235,255,.10)';x.fillRect(0,by,w,14);const g=x.createRadialGradient(56,42,28,56,42,74);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.72)');x.fillStyle=g;x.fillRect(0,0,w,h);o.t.needsUpdate=true}
}
const CASE=[['#3c2a1c','#241810'],['#2b2d30','#17181a'],['#4a4438','#2a2620'],['#33231f','#1a1210']];
// one set: a deep tube case, a bezel, knobs, vents, and the bulging glass
function tvGeo(w,h,d,k){const[c,e]=CASE[k%4],L=[],B=(ww,hh,dd,x,y,z,col,rx=0)=>L.push(paint(at(new THREE.BoxGeometry(ww,hh,dd,1,1,1),x,y,z,rx),col,2)),gr=(x,y,z)=>{const n=vn(x*3,y*26,z*4);C.set(c);return[C.r*(.7+.6*n),C.g*(.7+.6*n),C.b*(.7+.6*n)]};gr.mt=2;
 L.push(paint(at(new THREE.BoxGeometry(w,h,d*.6,4,4,2),0,0,-d*.1),gr));L.push(paint(at(new THREE.CylinderGeometry(w*.36,w*.62,d*.4,4,1),0,0,-d*.56,-Math.PI/2,0,0).applyMatrix4(new THREE.Matrix4().makeScale(1,h/w,1)),e,2));
 const sw=w*.70,sh=h*.76,ox=-w*.09;for(const s of[-1,1]){B(sw+.10,.05,.08,ox,s*(sh/2+.02),d*.22,e);B(.05,sh+.08,.08,ox+s*(sw/2+.02),0,d*.22,e)}
 for(let i=0;i<2;i++)L.push(paint(at(new THREE.CylinderGeometry(w*.045,w*.05,.05,10),w*.375,h*(.26-i*.2),d*.22,Math.PI/2),'#6a6458',2));for(let i=0;i<5;i++)B(w*.13,.012,.02,w*.375,-h*(.08+i*.06),d*.205,'#0c0c0c');
 return{L,screen:()=>{const g=new THREE.PlaneGeometry(sw,sh,8,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/sw*2,v=p.getY(i)/sh*2;p.setZ(i,.06*(1-u*u*.6-v*v*.6))}g.translate(ox,0,d*.2);return g}}}
export function makeTV(tele,k=0,ch=2){const g=new THREE.Group(),T=tvGeo(.95,.74,.7,k),m=mesh([...T.L,...[-1,1].map(s=>paint(at(new THREE.CylinderGeometry(.008,.008,.6,4),s*.16,.62,-.05,0,0,-s*.5),'#777'))],new THREE.MeshLambertMaterial({vertexColors:true}));m.position.y=.37;const s=new THREE.Mesh(T.screen(),tele.ch[ch].m);s.position.y=.37;g.add(m,s);g.userData.scr=s;return g}
function broadcast(tele){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);const wet=WET();wet.shininess=30;const tv=[];
 // [x,y,z, yaw, roll, w, h, programme]
 const S=[[0,0,0,.05,.05,1.5,1.14,1],[-.86,.42,.02,.42,-.24,.92,.72,2],[.84,.50,-.05,-.5,.2,.98,.76,3],[-.36,1.12,.06,.16,.12,1.12,.86,0],[.50,1.24,.0,-.26,-.18,.86,.68,0],[.04,1.92,.10,.02,-.1,.98,.76,0],[-.1,-.72,-.12,.1,-.06,1.02,.6,2],[-.15,.6,-.75,3.0,.1,1.2,.9,2],[.2,1.3,-.6,3.3,-.2,.9,.7,0]];
 S.forEach(([x,y,z,ry,rz,w,h,c],i)=>{const g=new THREE.Group(),T=tvGeo(w,h,.8,i);g.position.set(x,y,z);g.rotation.set((i%3-1)*.06,ry,rz);g.add(mesh(T.L,wet));const s=new THREE.Mesh(T.screen(),tele.ch[c].m);g.add(s);body.add(g);tv.push({g,s,c,x,y,z,rz,ry})});
 // cables bind the sets together, and hang out of them like entrails
 const cb=[],pt=(a,r)=>V(Math.cos(a)*r,-.6+((a*.31)%2.6),Math.sin(a)*r*.6);for(let i=0;i<15;i++){const a=i*1.7,P=[];for(let j=0;j<6;j++)P.push(pt(a+j*.75,.72+.22*Math.sin(i*3+j*2)));cb.push(paint(tube(P,.022+.016*(i%3),{n:34,m:6}),['#0c0c0e','#1a1110','#2c0b0c'][i%3]))}
 for(let i=0;i<12;i++){const a=i*.9,x=Math.cos(a)*.62,z=Math.sin(a)*.45,y=-.55+(i%4)*.5,l=.5+R()*.7;cb.push(paint(tube([V(x,y,z),V(x*1.35,y-l*.35,z*1.35),V(x*1.2,y-l,z*1.25)],.017,{n:12,m:5}),i%4?'#101012':'#3a0d10'))}
 for(const s of[-1,1])cb.push(paint(at(new THREE.CylinderGeometry(.008,.016,1.25,5),.04+s*.36,2.82,.05,0,0,-s*.55),'#6f7072'));body.add(mesh(cb,wet));
 // six legs of twisted flex
 const legs=[],lg=(r0,r1)=>{const L=[];for(let k=0;k<3;k++)L.push(paint(tube(Array.from({length:7},(_,i)=>{const u=i/6,a=k*2.09+u*6,r=lerp(r0,r1,u)*.62;return V(Math.cos(a)*r,-u,Math.sin(a)*r)}),u=>lerp(r0,r1,u)*.62,{n:22,m:6}),['#0e0e10','#191316','#24090b'][k]));return mergeGeometries(L,false)};
 for(let i=0;i<6;i++){const s=i%2?1:-1,z=[.55,0,-.55][i>>1],up=new THREE.Mesh(lg(.10,.07),wet),lo=new THREE.Mesh(lg(.07,.035),wet),pl=mesh([paint(at(new THREE.CylinderGeometry(.06,.045,.16,7),0,.08,0),'#1a1a1c'),paint(at(new THREE.BoxGeometry(.018,.12,.035),-.03,-.02,0),'#c9b25c'),paint(at(new THREE.BoxGeometry(.018,.12,.035),.03,-.02,0),'#c9b25c')],wet);root.add(up,lo,pl);legs.push({s,up,lo,pl,at:V(s*.45,-.35,z*.75),home:V(s*(1.35-Math.abs(z)*.35),0,z*2.1),ph:((i>>1)+(s>0?1:0))%2*.5+i*.03})}
 const st={w:0,g:0,j:0},a=V(0,0,0),b=V(0,0,0);
 return{root,h:3.6,light:V(0,1.9,1.3),lc:'#9fc4ff',tv,
  update(dt,s){st.w+=dt;const sp=s.speed||0,k=clamp(sp/3,0,1);st.g=(st.g+dt*Math.max(sp*.42,s.scare?2:0))%1;const by=1.42+Math.sin(st.g*TAU*2)*.05*k+Math.sin(st.w*1.1)*.03;body.position.y=by;body.rotation.set((s.scare?.22:.05),Math.sin(st.w*.6)*.05,Math.sin(st.g*TAU)*.06*k+(s.scare?Math.sin(st.w*33)*.07:0));
   if((st.j-=dt)<0){st.j=.15+R()*(s.near?.7:2.2);const t=tv[R()*tv.length|0];t.jx=(R()-.5)*.34;if(R()<.35){t.s.material=tele.ch[R()*4|0].m}else t.s.material=tele.ch[s.near&&R()<.6?0:t.c].m}
   for(const t of tv){t.jx=(t.jx||0)*Math.exp(-6*dt);t.g.rotation.z=t.rz+t.jx;t.g.rotation.y=t.ry+t.jx*.6;if(s.stun&&R()<.4)t.s.visible=R()<.5;else t.s.visible=true}
   for(const l of legs){const u=(st.g+l.ph)%1,sw=u<.4,z=k*(sw?lerp(-.45,.45,u/.4):lerp(.45,-.45,(u-.4)/.6)),y=sw?Math.sin(u/.4*Math.PI)*.5*k:0;a.copy(l.at).applyEuler(body.rotation);a.y+=by;b.set(l.home.x,.1+y,l.home.z+z);if(s.scare&&l.home.z>.5){b.set(l.s*.7,2.2+Math.sin(st.w*24+l.s)*.12,1.5)}ik(l.up,l.lo,a,b,1.05,1.35,V(l.s*.8,1.7,l.home.z*.2));l.pl.position.copy(b)}}}}

// ================================================================ The Neighbour: a player's own picture, and what happens to it when it gets close
function neighbour(key){
 const root=new THREE.Group(),bb=new THREE.Group();root.add(bb);const mat=crispMat(charTex(key||'coolguy15','front')),pl=new THREE.Mesh(new THREE.PlaneGeometry(2.1,2.1,2,16),mat);pl.position.y=.88;pl.layers.set(1);bb.add(pl);
 const mo=new THREE.Group();mo.visible=false;bb.add(mo);const hole=new THREE.Mesh(new THREE.CircleGeometry(.2,20),BLACK());const T=[];for(let i=0;i<22;i++){const a=i/22*TAU,h=.09+.05*hash(i,1,1),g=tooth(.016,h);g.translate(0,-h/2,0);g.translate(0,.2,.02);g.rotateZ(a);T.push(paint(g,'#ddd4b8'))}const tm=mesh(T,new THREE.MeshBasicMaterial({vertexColors:true}));mo.add(hole,tm);hole.layers.set(1);tm.layers.set(1);
 const nm={cv:document.createElement('canvas')};nm.cv.width=256;nm.cv.height=40;nm.t=new THREE.CanvasTexture(nm.cv);nm.t.colorSpace=THREE.SRGBColorSpace;const np=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.44),crispMat(nm.t));np.position.y=2.5;np.layers.set(1);bb.add(np);const st={w:0,k:0,view:'front',key:key||'coolguy15'};
 return{root,h:2,light:null,mat,nmat:np.material,
  setName(t){const c=nm.cv.getContext('2d');c.clearRect(0,0,256,40);c.font='bold 24px Arial Black, Arial';c.textAlign='center';c.lineWidth=5;c.strokeStyle='rgba(0,0,0,.8)';c.strokeText(t,128,24);c.fillStyle='#fff';c.fillText(t,128,24);nm.t.needsUpdate=true},
  update(dt,s){st.w+=dt;const on=s.st===1||s.scare;st.k=lerp(st.k,on?1:0,Math.min(1,dt*(on?5:2)));const k=st.k,run=clamp((s.speed||0)/6,0,1);bb.rotation.y=(s.face||0)-root.rotation.y;pl.scale.set(1-.34*k,1+1.0*k,1);pl.position.y=.88*(1+1.0*k)+Math.abs(Math.sin(st.w*(9+6*k)))*.12*run*(1-k*.5);pl.rotation.z=Math.sin(st.w*9)*.07*run*(1-k)+Math.sin(st.w*47)*.05*k;mat.jelly(k*(.5*Math.sin(st.w*7)),-.3*k);
   mo.visible=k>.25;mo.position.set(Math.sin(st.w*47)*.05*k,.88*(1+k)+.95*k-.05,.06);const o=clamp((k-.25)*1.4,0,1)*(s.scare?1.7:1);mo.scale.set(o*.8,o*(1.15+.2*Math.sin(st.w*21)),1);np.visible=k<.3&&!s.scare}}}

export {TAU,V,lerp,clamp,hash,vn,WET,BLACK,paint,at,tube,mesh,tooth,hand,ik};
export const KINDS=['harold','hummer','broadcast','neighbour','child','crawler','caller','neighbour','passenger','usher','clinger'];
export function makeMonster(kind,o={}){const m=kind==='harold'?harold():kind==='hummer'?hummer():kind==='broadcast'?broadcast(o.tele):MORE[kind]?MORE[kind](o):MORE3[kind]?MORE3[kind](o):neighbour(o.key);m.kind=kind;return kind==='clinger'||kind==='neighbour'?m:nerves(m)}
// v122: nothing alive moves like this. They stop in the middle of a step for a moment and make up for it, and now and then a cramp goes through all of it.
// While one stands still at the edge of the light it is only worked out a few times a second, which is cheaper and looks worse in the right way
function nerves(m){const up=m.update;let hold=0,acc=0,next=1+R()*3,fit=0,ft=3+R()*6;m.update=(dt,s)=>{acc+=dt;if(s.scare){up(acc,s);acc=0;return}next-=dt;ft-=dt;if(next<0){next=.5+R()*(s.near?2.2:4.5);hold=.06+R()*(s.st===1?.05:.17)}if(ft<0){ft=4+R()*(s.near?5:11);fit=.22+R()*.3}if(hold>0){hold-=dt;return}if(!(s.speed>.2)&&!s.near&&acc<.075)return;const d=Math.min(.3,acc);acc=0;if(fit>0&&!s.stun){fit-=d;up(d,Object.assign({},s,{look:(s.look||0)+(R()-.5)*1.1,pitch:(s.pitch||0)+(R()-.5)*.5}));m.root.traverse(o=>{if(o.isGroup&&o!==m.root&&R()<.30)o.rotation.z+=(R()-.5)*.10})}else up(d,s)};return m}
