import * as THREE from 'three';
import {WEAPONS,RARITY} from './data.js';
import {SKINS} from './season2.js';
import {GUNS} from './guns.js';
import zf from './zach_front.png';import zs from './zach_side.png';import zb from './zach_back.png';
import cf from './coolguy15_front.png';import cs from './coolguy15_side.png';import cb from './coolguy15_back.png';
import kf from './chill_guy_front.png';import ks from './chill_guy_side.png';import kb from './chill_guy_back.png';
import jf from './jay_front.png';import js from './jay_side.png';import jb from './jay_back.png';
import jyf from './jay_fungus_front.png';import jys from './jay_fungus_side.png';import jyb from './jay_fungus_back.png';
import zmf from './zach_mycelium_front.png';import zms from './zach_mycelium_side.png';import zmb from './zach_mycelium_back.png';
import df from './doran_front.png';import ds from './doran_side.png';import db from './doran_back.png';
import calf from './cal_front.png';import cals from './cal_side.png';import calb from './cal_back.png';
import zaf from './zach_ancient_front.png';import zas from './zach_ancient_side.png';import zab from './zach_ancient_back.png';
import fjf from './friday_jay_front.png';import fjs from './friday_jay_side.png';import fjb from './friday_jay_back.png';
import cgf from './coolguy15_coolgirl_front.png';import cgs from './coolguy15_coolgirl_side.png';import cgb from './coolguy15_coolgirl_back.png';
import nsf from './coolguy15_notsocool_front.png';import nss from './coolguy15_notsocool_side.png';import nsb from './coolguy15_notsocool_back.png';
import jmf from './jameson_front.png';import jms from './jameson_side.png';import jmb from './jameson_back.png';
import jsf from './jameson_son_front.png';import cdf from './coolguy15_doodle_front.png';import zmlf from './zach_melon_front.png';
import cpf from './cal_pirate_front.png';import cps from './cal_pirate_side.png';import cpb from './cal_pirate_back.png';
import ddf from './doran_diver_front.png';import dds from './doran_diver_side.png';import ddb from './doran_diver_back.png';
import msf from './mason_front.png';import mss from './mason_side.png';import msb from './mason_back.png';
import jbf5 from './jameson_bbq_front.png';import jbs5 from './jameson_bbq_side.png';import jbb5 from './jameson_bbq_back.png';
import mkf5 from './mason_streamer_front.png';import mks5 from './mason_streamer_side.png';import mkb5 from './mason_streamer_back.png';
import cif5 from './chillguy_inverted_front.png';import cis5 from './chillguy_inverted_side.png';import cib5 from './chillguy_inverted_back.png';
// every character needs front / side / back art: updateSprite() picks the view from the camera angle and mirrors the side view
export const IMG={zach:{front:zf,side:zs,back:zb},coolguy15:{front:cf,side:cs,back:cb},chillguy:{front:kf,side:ks,back:kb},jay:{front:jf,side:js,back:jb},
 jameson_bbq:{front:jbf5,side:jbs5,back:jbb5},
 mason_streamer:{front:mkf5,side:mks5,back:mkb5},
 chillguy_inverted:{front:cif5,side:cis5,back:cib5},
 jay_fungus:{front:jyf,side:jys,back:jyb},zach_mycelium:{front:zmf,side:zms,back:zmb},
 cal_pirate:{front:cpf,side:cps,back:cpb},doran_diver:{front:ddf,side:dds,back:ddb},
 zach_ancient:{front:zaf,side:zas,back:zab},friday_jay:{front:fjf,side:fjs,back:fjb},coolguy15_coolgirl:{front:cgf,side:cgs,back:cgb},coolguy15_notsocool:{front:nsf,side:nss,back:nsb},doran:{front:df,side:ds,back:db},mason:{front:msf,side:mss,back:msb},jameson:{front:jmf,side:jms,back:jmb},jameson_son:{front:jsf,side:jsf,back:jsf},coolguy15_doodle:{front:cdf,side:cdf,back:cdf},zach_melon:{front:zmlf,side:zmlf,back:zmlf},cal:{front:calf,side:cals,back:calb}};
// the art to draw for a character: the equipped skin when it belongs to that character, otherwise the character itself
export function artKey(ch,cos){if(cos&&cos.cwk&&IMG[cos.cwk])return cos.cwk;   // v123: a character somebody drew
 const s=cos&&cos.skin,d=s&&SKINS[s];return d&&d.char===ch&&IMG[s]?s:ch}
export const R=.42,HSTAND=1.8,HCROUCH=1.3,EYE=1.65,EYEC=1.1,EYES=.85,GRAV=23,JUMP=7.8,WALK=5.8,SPRINT=9.4,CROUCH=3;
export const texCache={};
export function charTex(ch,view){const k=ch+view;if(texCache[k])return texCache[k];const t=new THREE.TextureLoader().load(IMG[ch][view]);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;return texCache[k]=t}
const sc={};
// global weapon damage multiplier (lower = weapons deal less damage)
export const WEAPON_DMG_MUL=.55;
export function wstat(w,r){const k=w*10+r;if(sc[k])return sc[k];const d=WEAPONS[w],R_=RARITY[r];return sc[k]=Object.assign({},d,{dmg:d.dmg*R_.dm*WEAPON_DMG_MUL,rps:d.rps*(r===5?1.12:1),mag:Math.round(d.mag*R_.mm),splash:d.splash*(r>=4?1.1:1),mythic:r===5})}
const mats={};
export function mat(c,emi){const k=c+(emi||'');return mats[k]||(mats[k]=new THREE.MeshLambertMaterial(Object.assign({color:c},emi?{emissive:emi,emissiveIntensity:.5}:{})))}
const cone_=()=>new THREE.ConeGeometry(.5,1,8),bx=new THREE.BoxGeometry(1,1,1),cy=new THREE.CylinderGeometry(.5,.5,1,10),sp=new THREE.SphereGeometry(.5,10,8);
const T=(m,n)=>{m.name=n;return m};   // v94: a part the weapon animations move (gunanim.js)
function B(g,c,x,y,z,sx,sy,sz,rx=0,emi){const m=new THREE.Mesh(g,mat(c,emi));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.x=rx;return m}
export function makeWeaponModel(w,r){
 const d=WEAPONS[w],g=new THREE.Group(),col=d.col,rc=RARITY[r].c,dark='#202228';
 const t=d.t;
 if(GUNS[d.n])GUNS[d.n](g,col);
 else if(d.n==='Rot Maul'){g.add(B(bx,'#6a4a2a',0,0,-.3,.06,.06,.75));g.add(B(sp,'#9bd04a',0,0,-.72,.3,.26,.3,0,'#4a8a2a'));g.add(B(sp,'#ff7ab8',.1,.1,-.72,.12,.12,.12,0,'#ff7ab8'));g.add(B(sp,'#c58bff',-.1,-.08,-.8,.1,.1,.1,0,'#c58bff'))}
 else if(d.n==='Frying Pan'){g.add(B(cy,'#2b2b2b',0,0,-.4,.34,.04,.34,Math.PI/2));g.add(B(bx,'#8a5a2a',0,0,-.05,.06,.05,.5));}
 else if(d.n==='Fish Slapper'){g.add(B(bx,'#5ab0d0',0,0,-.35,.12,.2,.6));g.add(B(bx,'#3a80a0',0,0,-.7,.04,.3,.2));g.add(B(sp,'#fff',.07,.06,-.15,.06,.06,.06))}
 else if(d.n==='Pickaxe'){g.add(B(bx,'#8a6b3b',0,0,-.25,.05,.05,.7));g.add(B(bx,'#9aa0a6',0,0,-.6,.04,.04,.38));g.add(B(bx,'#9aa0a6',0,.02,-.6,.04,.28,.04))}
 else if(d.n==='Banana Blaster'){g.add(B(bx,'#ffe14a',0,0,-.25,.1,.12,.55));g.add(B(bx,'#ffe14a',0,.08,-.55,.1,.1,.3,-.4));g.add(B(bx,'#6a4a1a',0,-.1,-.05,.06,.18,.08))}
 else if(d.n==='Rubber Chicken Cannon'){g.add(B(cy,'#fff08a',0,0,-.35,.2,.7,.2,Math.PI/2));g.add(B(sp,'#ff5a3a',0,.15,-.7,.18,.18,.18));g.add(B(bx,'#ff9a2a',0,0,-.78,.06,.05,.12));g.add(B(bx,'#444',0,-.12,-.05,.06,.18,.08))}
 else if(d.n==='Confetti Cannon'){g.add(B(cy,'#ff6bd6',0,0,-.35,.2,.7,.2,Math.PI/2));g.add(B(cy,'#6bd6ff',0,0,-.75,.26,.12,.26,Math.PI/2));g.add(B(bx,'#444',0,-.12,-.05,.06,.18,.08))}
 else if(d.n==='Bouncy Ball Gun'){g.add(B(bx,'#3cd0ff',0,0,-.25,.1,.12,.5));g.add(B(sp,'#ff4a8a',0,.12,-.2,.16,.16,.16));g.add(B(cy,'#222',0,0,-.55,.06,.3,.06,Math.PI/2))}
 else if(d.n==='Disco Laser'){g.add(B(bx,'#ff3dff',0,0,-.25,.1,.12,.55));g.add(B(sp,'#ffffff',0,.1,-.5,.1,.1,.1,0,'#ff3dff'));g.add(B(cy,'#222',0,0,-.65,.05,.25,.05,Math.PI/2))}
 else if(d.n==='Potato Cannon'){g.add(B(cy,'#b08a55',0,0,-.35,.16,.7,.16,Math.PI/2));g.add(B(bx,'#555',0,-.12,-.05,.06,.18,.08))}
 // v59 Dynasty weapons
 else if(d.n==='Starfall Katana'){g.add(B(bx,'#7fb4ff',0,0,-.66,.03,.075,1.1,0,'#3a7cff'));g.add(B(bx,'#e6f2ff',0,.0,-.66,.012,.09,1.08,0,'#9bd0ff'));g.add(B(bx,'#2a3fa8',0,0,-.06,.2,.035,.2,0,'#1a2a9a'));g.add(B(bx,'#10143a',0,0,.12,.05,.055,.28));for(const z of[.04,.1,.16,.22])g.add(B(bx,'#6a8cff',0,0,z,.056,.06,.025,0,'#4a6cff'));g.add(B(sp,'#bfe0ff',0,0,.29,.08,.08,.08,0,'#7fb4ff'));for(let i=0;i<5;i++)g.add(B(sp,'#fff',((i*37)%9-4)*.012,.06+(i%2)*.02,-.2-i*.22,.03,.03,.03,0,'#bfe0ff'))}
 else if(t==='fg'){g.add(B(bx,col,0,0,-.3,.11,.13,.6));g.add(B(sp,'#7a3fd0',0,.1,-.2,.2,.16,.2,0,'#7a3fd0'));g.add(B(cy,'#e9dcc0',0,0,-.68,.07,.28,.07,Math.PI/2));g.add(B(sp,col,0,0,-.84,.14,.14,.14,0,col));g.add(B(bx,'#4a3a2a',0,-.12,-.03,.06,.2,.08))}
 else if(t==='ar'||t==='smg'){const L=t==='ar'?.7:.5;g.add(B(bx,col,0,0,-L/2+.1,.08,.1,L));g.add(B(bx,dark,0,0,-L-.1,.03,.03,.3));g.add(T(B(bx,dark,0,-.12,-L*.4,.05,.18,.07,.15),'mag'));g.add(B(bx,col,0,-.02,.3,.07,.12,.25));if(d.zoom>1)g.add(B(bx,dark,0,.09,-L*.4,.05,.05,.2));
  g.add(B(bx,dark,0,-.11,.06,.05,.15,.065,.3));g.add(B(bx,'#3a3d48',0,.012,-L+.06,.095,.075,t==='ar'?.24:.14));g.add(T(B(bx,'#aab2c0',.05,.02,-.02,.03,.03,.09),'bolt'));g.add(B(cy,'#3a3d48',0,0,-L-.24,.05,.08,.05,Math.PI/2));g.add(B(bx,dark,0,.062,-L/2+.1,.022,.03,L*.7))}
 else if(t==='sg'){g.add(B(bx,col,0,0,-.4,.09,.1,.75));g.add(T(B(bx,dark,0,.01,-.78,.05,.05,.3),'barrel'));g.add(B(bx,'#6b4a2a',0,-.02,.2,.08,.14,.35));if(d.mag===2)g.add(T(B(bx,dark,0,.05,-.45,.05,.05,.6),'barrel'));else g.add(T(B(bx,'#6b4a2a',0,-.065,-.62,.075,.06,.2),'pump'));g.add(B(bx,'#c9a23a',.047,.0,-.12,.006,.045,.14));g.add(B(sp,'#ffd23d',0,.045,-.92,.022,.022,.022))}
 else if(t==='sn'){g.add(B(bx,col,0,0,-.45,.07,.09,.95));g.add(B(bx,dark,0,0,-1,.03,.03,.4));g.add(B(cy,dark,0,.09,-.4,.07,.4,.07,Math.PI/2));g.add(B(bx,col,0,-.02,.25,.07,.13,.3));g.add(T(B(cy,'#c2c9d4',.06,.02,-.12,.03,.12,.03,0),'bolt'));g.add(T(B(bx,dark,0,-.09,-.3,.05,.1,.12),'mag'));for(const z of[-.61,-.19])g.add(B(cy,'#6fd0ff',0,.09,z,.06,.02,.06,Math.PI/2,'#2a90d0'));g.add(B(cy,'#3a3d48',0,0,-1.19,.05,.08,.05,Math.PI/2))}
 else if(t==='pi'){g.add(B(bx,col,0,-.012,-.18,.066,.07,.34));g.add(T(B(bx,'#3a3d48',0,.035,-.18,.072,.045,.37),'slide'));g.add(T(B(bx,dark,0,-.1,-.03,.06,.16,.08,.2),'mag'));g.add(B(bx,dark,0,-.06,-.13,.02,.05,.08));g.add(B(bx,'#ffd23d',0,.063,-.34,.012,.012,.02))}
 else if(t==='ex'){g.add(B(cy,col,0,0,-.4,.2,.9,.2,Math.PI/2));g.add(B(cy,dark,0,0,-.88,.26,.12,.26,Math.PI/2));g.add(B(bx,dark,0,-.14,-.1,.06,.2,.08));g.add(B(bx,'#888',0,.13,-.3,.04,.08,.2))}
 else g.add(B(bx,col,0,0,-.3,.1,.1,.6));
 if(r>=2){const gl=B(bx,rc,0,.07,-.2,.012,.012,.3,0,rc);g.add(gl)}
 return g}
export function rarityGlow(r){return RARITY[r].c}
export const V=()=>new THREE.Vector3();
export function angDiff(a,b){let d=b-a;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d}
export function lerpAng(a,b,t){return a+angDiff(a,b)*t}
// ---------- crisp (non-pixelated) billboard material with manual depth test against the low-res world pass
export function crispMat(map){
 const u=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{tint:{value:new THREE.Vector3(1,1,1)},addc:{value:new THREE.Vector3(0,0,0)},opac:{value:1},uBend:{value:0},uBulge:{value:0},uDis:{value:0},uCut:{value:0},uPad:{value:0},uDisC:{value:new THREE.Vector3(1,1,1)},uRes:{value:new THREE.Vector2(1,1)},uUse:{value:0},uNear:{value:.08},uFar:{value:1600}}]);
 // v128: a drawn character can have a wider picture (wings, tall hats). The sprite grows around it, so the body stays exactly as big as before. mat.map stays the ordinary one
 let own=map;const wide=v=>{own=v;const w=v&&v.userData&&v.userData.wide;u.map.value=w||v;u.uPad.value=w?1:0};u.map={value:map};wide(map);u.tDepth={value:null};
 const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,side:THREE.DoubleSide,fog:true,
  vertexShader:`varying vec2 vUv;uniform float uBend;uniform float uBulge;uniform float uPad;
#include <fog_pars_vertex>
void main(){vUv=uv;vec3 jp=position;float vy=uv.y;if(uPad>.5){vy=uv.y*1.5-.08;jp.x*=1.5;jp.y+=(vy-uv.y)*2.1;}float vb=clamp(vy,0.,1.2);jp.x=jp.x*(1.0+uBulge*(1.0-2.0*vb))+uBend*vb*vb;   // v94: jelly bend and belly bulge (squish.js)
 vec4 mvPosition=modelViewMatrix*vec4(jp,1.0);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 tint;uniform float opac;uniform sampler2D tDepth;uniform vec2 uRes;uniform float uUse;uniform float uNear;uniform float uFar;uniform vec3 addc,uDisC;uniform float uDis,uCut;varying vec2 vUv;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
#include <fog_pars_fragment>
float lin(float d){return uNear*uFar/(uFar-d*(uFar-uNear));}
void main(){vec2 uv=vUv;float ed=0.;
 if(uCut>0.0001){ // v104: cut in two. Each half is looked up where it came from
  vec2 dir=normalize(vec2(1.,.62)),nr=vec2(-dir.y,dir.x);vec4 a=vec4(0.);
  for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec2 q=vUv-dir*s*uCut*.72-nr*s*uCut*.34+vec2(0.,s>0.?uCut*.3:0.);float sd=dot(q-vec2(.5,.47),nr);if(sd*s>=0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 t=texture2D(map,q);if(t.a>=0.4){uv=q;a=t;ed=max(ed,1.-smoothstep(0.,.022,abs(sd)));}}}
  if(a.a<0.4)discard;}
 vec4 c=texture2D(map,uv);if(c.a<0.4)discard;
 if(uDis>0.0001){float k=h2(floor(uv*30.)+3.)*.55+(1.-uv.y)*.45;k=1.-k;float d=uDis*1.12;if(k<d)discard;ed=max(ed,1.-smoothstep(0.,.2,k-d));}
 if(uUse>0.5){float wd=texture2D(tDepth,gl_FragCoord.xy/uRes).r;if(lin(gl_FragCoord.z)-0.8>lin(wd))discard;}
 gl_FragColor=vec4(mix(c.rgb*tint+addc,uDisC*1.5+.25,ed),c.a*opac);
#include <fog_fragment>
#include <colorspace_fragment>
}`});
 m.color={setRGB(r,g,b){u.tint.value.set(r,g,b)}};
 m.dissolve=(d,cut,col)=>{u.uDis.value=d;u.uCut.value=cut;if(col){const c=new THREE.Color(col);u.uDisC.value.set(c.r,c.g,c.b)}};
 m.jelly=(b,g)=>{u.uBend.value=b;u.uBulge.value=g};
 m.glow={setRGB(r,g,b){u.addc.value.set(r,g,b)}};   // additive colour: lets pure-black sprites (Chill Guy) flash and glow
 Object.defineProperty(m,'map',{get:()=>own,set:wide,configurable:true});
 Object.defineProperty(m,'opacity',{get:()=>u.opac.value,set:v=>{u.opac.value=v},configurable:true});
 return m}
// ---------- battle bus
export function makeBusModel(){
 const g=new THREE.Group();const L=(c)=>mat(c);
 const box=(c,w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),L(c));m.position.set(x,y,z);g.add(m);return m};
 box('#2f7bff',4.2,2.6,11,0,0,0);                 // body
 box('#1c4fc0',4.3,.7,11.1,0,-1.2,0);             // lower trim
 box('#ffd23d',4.3,.35,11.1,0,.35,0);             // stripe
 box('#fff',4.0,.25,10.6,0,1.45,0);               // roof plate
 for(let i=0;i<5;i++){for(const sx of[-1,1])box('#bfe8ff',.12,.85,1.4,sx*2.14,.95,-4+i*2)}  // windows
 box('#bfe8ff',3.5,1.0,.15,0,.7,5.55);            // windscreen
 const nose=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.9,1.4,12),L('#2f7bff'));nose.rotation.x=Math.PI/2;nose.position.set(0,-.3,5.9);g.add(nose);
 for(const sx of[-1,1]){box('#fff7a0',.6,.5,.2,sx*1.3,-.6,6.65)}   // headlights
 box('#ff4a4a',.35,2.2,.2,0,.0,-5.55);box('#222',2.8,.5,.25,0,-.8,6.6); // door / grille
 // wings + tail
 box('#ffd23d',9,.18,2.2,0,-.4,0.5);box('#ffd23d',.2,2.2,1.8,0,1.9,-5.3);box('#1c4fc0',3.6,.18,1.3,0,-.1,-5.4);
 // balloon
 const bg=new THREE.SphereGeometry(5.4,24,16);const pos=bg.attributes.position,col=new Float32Array(pos.count*3);const cs=[new THREE.Color('#ffd23d'),new THREE.Color('#ff4a8a'),new THREE.Color('#3dd0ff'),new THREE.Color('#ffffff')];
 for(let i=0;i<pos.count;i++){const a=Math.atan2(pos.getZ(i),pos.getX(i));const k=Math.floor(((a+Math.PI)/(Math.PI*2))*12)%4;const c=cs[k];col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
 bg.setAttribute('color',new THREE.BufferAttribute(col,3));const bal=new THREE.Mesh(bg,new THREE.MeshLambertMaterial({vertexColors:true}));bal.position.y=10.4;bal.scale.set(1,1.15,1.35);g.add(bal);
 for(const[sx,sz]of[[1,1],[-1,1],[1,-1],[-1,-1]]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,8,5),L('#eee'));r.position.set(sx*1.7,5,sz*3.2);r.rotation.z=-sx*.18;r.rotation.x=sz*.28;g.add(r)}
 // propeller
 const prop=new THREE.Group();prop.position.set(0,-.3,-5.8);const bl=new THREE.Mesh(new THREE.BoxGeometry(3.6,.3,.08),L('#333'));prop.add(bl);const bl2=bl.clone();bl2.rotation.z=Math.PI/2;prop.add(bl2);g.add(prop);
 return {group:g,prop}}
