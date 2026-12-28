import * as THREE from 'three';
import {WEAPONS,RARITY} from './data.js';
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
import {SKINS} from './season2.js';
import {GUNS} from './guns.js';
// every character needs front / side / back art: updateSprite() picks the view from the camera angle and mirrors the side view
export const IMG={zach:{front:zf,side:zs,back:zb},coolguy15:{front:cf,side:cs,back:cb},chillguy:{front:kf,side:ks,back:kb},jay:{front:jf,side:js,back:jb},
 jay_fungus:{front:jyf,side:jys,back:jyb},zach_mycelium:{front:zmf,side:zms,back:zmb},
 cal_pirate:{front:cpf,side:cps,back:cpb},doran_diver:{front:ddf,side:dds,back:ddb},
 zach_ancient:{front:zaf,side:zas,back:zab},friday_jay:{front:fjf,side:fjs,back:fjb},coolguy15_coolgirl:{front:cgf,side:cgs,back:cgb},coolguy15_notsocool:{front:nsf,side:nss,back:nsb},doran:{front:df,side:ds,back:db},jameson:{front:jmf,side:jms,back:jmb},jameson_son:{front:jsf,side:jsf,back:jsf},coolguy15_doodle:{front:cdf,side:cdf,back:cdf},zach_melon:{front:zmlf,side:zmlf,back:zmlf},cal:{front:calf,side:cals,back:calb}};
// the art to draw for a character: the equipped skin when it belongs to that character, otherwise the character itself
export function artKey(ch,cos){const s=cos&&cos.skin,d=s&&SKINS[s];return d&&d.char===ch&&IMG[s]?s:ch}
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
 else if(d.n==='Twin Flintlock'){for(const x of[-.075,.075]){g.add(B(cy,'#4a4f58',x,.03,-.36,.042,.5,.042,Math.PI/2));for(const z of[-.18,-.34,-.5])g.add(B(cy,'#d8b04a',x,.03,z,.056,.03,.056,Math.PI/2));g.add(B(cy,'#d8b04a',x,.03,-.62,.066,.05,.066,Math.PI/2));g.add(B(bx,'#7a4a22',x,-.012,-.08,.06,.08,.3));g.add(B(bx,'#5a3416',x,-.11,.05,.058,.2,.075,.38));g.add(B(bx,'#e0bc50',x,0,-.12,.064,.045,.1));g.add(B(bx,'#2a2a2e',x,.07,-.04,.02,.075,.03,-.5));g.add(B(bx,'#2a2a2e',x,-.05,-.06,.014,.05,.08));g.add(B(sp,'#d8b04a',x,-.2,.08,.05,.05,.05));g.add(B(bx,'#c8322a',x,-.27,.08,.012,.12,.012))}}
 else if(d.n==='Jade Crossbow'){g.add(B(bx,'#5a3a1a',0,0,-.22,.075,.08,.85));g.add(B(bx,'#7a4a22',0,-.03,.2,.08,.12,.2));g.add(B(bx,'#2fb37a',0,.04,-.5,.74,.05,.07,0,'#0a5a3a'));for(const s of[-1,1]){g.add(B(bx,'#2fb37a',s*.4,.04,-.58,.2,.05,.07,0,'#0a5a3a').rotateY(s*-.5));g.add(B(sp,'#d8a82a',s*.5,.04,-.66,.05,.05,.05))}g.add(B(bx,'#e8e0c0',0,.04,-.4,.8,.012,.012));g.add(B(bx,'#d8a82a',0,.05,-.2,.035,.03,.5));g.add(B(bx,'#8a8a92',0,.07,-.5,.015,.015,.5));g.add(B(bx,'#e8e0c0',0,.085,-.62,.02,.02,.2));g.add(B(sp,'#3ad8a0',0,.065,-.1,.06,.06,.06,0,'#10a070'));g.add(B(bx,'#d8a82a',0,-.05,-.82,.14,.02,.02));g.add(B(bx,'#2a2a2e',0,-.09,-.02,.02,.07,.03));g.add(B(bx,'#c8322a',0,-.06,.26,.02,.2,.02))}
 else if(d.n==='Repeater Crossbow'){g.add(B(bx,'#5a3a1a',0,0,-.2,.075,.08,.62));g.add(B(bx,'#7a4a22',0,-.04,.14,.08,.1,.16));g.add(B(bx,'#6a8a3a',0,.02,-.46,.56,.04,.06));g.add(B(bx,'#e8e0c0',0,.02,-.4,.56,.012,.012));g.add(B(bx,'#3a3a2a',0,.12,-.18,.1,.16,.36));g.add(B(bx,'#8a6a2a',0,.21,-.18,.115,.02,.38));g.add(B(bx,'#d8a82a',.07,.1,-.05,.03,.03,.2));g.add(B(cy,'#d8a82a',.09,.09,.06,.07,.02,.07,Math.PI/2));g.add(B(bx,'#2a2a2e',0,-.09,.02,.02,.07,.03));g.add(B(bx,'#c8322a',-.07,.12,-.3,.02,.1,.02));for(const z of[-.28,-.1])g.add(B(bx,'#d8a82a',0,.12,z,.11,.02,.02))}
 else if(d.n==='Fire Lance'){g.add(B(cy,'#6a4a2a',0,0,-.3,.055,1.05,.055,Math.PI/2));for(const z of[.1,-.15,-.4])g.add(B(cy,'#c8322a',0,0,z,.075,.1,.075,Math.PI/2));g.add(B(cy,'#8a6a3a',0,0,-.78,.15,.42,.15,Math.PI/2));for(const z of[-.62,-.78,-.94])g.add(B(cy,'#d8a82a',0,0,z,.17,.04,.17,Math.PI/2));g.add(B(cy,'#2a2a2e',0,0,-1.02,.1,.08,.1,Math.PI/2));g.add(B(bx,'#c9d2d8',0,0,-1.2,.04,.07,.3));g.add(B(sp,'#ffb02a',0,0,-1.05,.2,.2,.2,0,'#ff6a1a'));g.add(B(sp,'#ffe08a',0,0,-1.06,.1,.1,.1,0,'#ffd23d'));g.add(B(bx,'#c8322a',.03,-.08,-.62,.03,.2,.03));g.add(B(bx,'#4a2a10',0,-.08,.05,.05,.14,.08))}
 else if(d.n==='Firework Launcher'){g.add(B(cy,'#6ab843',0,0,-.38,.2,.84,.2,Math.PI/2));for(const z of[-.12,-.34,-.56,-.76])g.add(B(cy,'#ff4a8a',0,0,z,.215,.07,.215,Math.PI/2));for(const z of[-.23,-.45,-.66])g.add(B(cy,'#ffd23d',0,0,z,.215,.04,.215,Math.PI/2));g.add(B(cy,'#3a2a14',0,0,-.84,.24,.06,.24,Math.PI/2));g.add(B(cy,'#ff3a3a',0,0,-.9,.1,.16,.1,Math.PI/2));g.add(B(cone_(),'#ff3a3a',0,0,-1.0,.1,.14,.1,-Math.PI/2));g.add(B(bx,'#2a2a2a',0,.12,-.1,.012,.012,.2));g.add(B(sp,'#ffd23d',0,.12,.02,.07,.07,.07,0,'#ffb02a'));g.add(B(bx,'#444',0,-.14,-.08,.06,.2,.08));g.add(B(bx,'#ff4a8a',.1,-.1,.12,.02,.2,.02))}
 else if(d.n==='Guandao'){g.add(B(cy,'#6a4a2a',0,0,-.4,.05,1.3,.05,Math.PI/2));for(const z of[.1,-.1,-.3,-.5,-.7])g.add(B(cy,'#8a1a1a',0,0,z,.056,.1,.056,Math.PI/2));g.add(B(cy,'#d8a82a',0,0,.28,.08,.07,.08,Math.PI/2));g.add(B(sp,'#d8a82a',0,0,.34,.1,.1,.1));g.add(B(cy,'#d8a82a',0,0,-.92,.1,.1,.1,Math.PI/2));g.add(B(bx,'#c8322a',0,-.1,-.92,.04,.3,.04));g.add(B(bx,'#c8322a',.04,-.12,-.92,.03,.24,.03));const bl=(y,z,sz,sy,rx)=>g.add(B(bx,'#d6dce2',0,y,z,.035,sy,sz,rx,'#6a7a8a'));bl(.12,-1.1,.5,.2,.2);bl(.2,-1.32,.34,.16,.55);bl(.1,-1.52,.18,.12,.9);for(const i of[0,1,2])g.add(B(bx,'#d8a82a',0,-.02+i*.0,-1.0-i*.0,.02,.02,.02));for(const z of[-1.0,-1.16,-1.32])g.add(B(bx,'#d8a82a',0,-.03,z,.04,.07,.05));g.add(B(bx,'#9aa0a6',0,.0,-1.08,.05,.07,.08))}
 else if(d.n==='Bamboo Blowgun'){g.add(B(cy,'#8ab843',0,0,-.45,.075,1.15,.075,Math.PI/2));for(const z of[-.12,-.34,-.56,-.78,-.98])g.add(B(cy,'#4a6a22',0,0,z,.1,.045,.1,Math.PI/2));g.add(B(cy,'#3a2a14',0,0,-1.04,.085,.05,.085,Math.PI/2));g.add(B(cy,'#e8dcb0',0,0,.15,.11,.07,.11,Math.PI/2));g.add(B(bx,'#c8322a',.0,-.06,-.9,.02,.12,.02));g.add(B(bx,'#c8322a',0,-.08,.02,.05,.1,.04));g.add(B(cy,'#6a4a2a',.09,-.07,-.18,.05,.2,.05,.2));for(const q of[-.012,0,.012])g.add(B(bx,'#e8efe0',.09+q*3,-.17,-.2,.01,.06,.01));g.add(B(bx,'#7ab843',-.07,-.04,-.3,.02,.02,.14))}
 else if(d.n==='Starfall Katana'){g.add(B(bx,'#7fb4ff',0,0,-.66,.03,.075,1.1,0,'#3a7cff'));g.add(B(bx,'#e6f2ff',0,.0,-.66,.012,.09,1.08,0,'#9bd0ff'));g.add(B(bx,'#2a3fa8',0,0,-.06,.2,.035,.2,0,'#1a2a9a'));g.add(B(bx,'#10143a',0,0,.12,.05,.055,.28));for(const z of[.04,.1,.16,.22])g.add(B(bx,'#6a8cff',0,0,z,.056,.06,.025,0,'#4a6cff'));g.add(B(sp,'#bfe0ff',0,0,.29,.08,.08,.08,0,'#7fb4ff'));for(let i=0;i<5;i++)g.add(B(sp,'#fff',((i*37)%9-4)*.012,.06+(i%2)*.02,-.2-i*.22,.03,.03,.03,0,'#bfe0ff'))}
 else if(d.n==='Jian'){g.add(B(bx,'#d6dce2',0,0,-.62,.035,.07,1.05,0,'#7a8a9a'));g.add(B(bx,'#9aa6b0',0,.0,-.62,.012,.085,1.0));g.add(B(bx,'#d6dce2',0,0,-1.18,.03,.06,.12,0,'#7a8a9a'));g.add(B(bx,'#d8a82a',0,0,-.07,.26,.04,.07));g.add(B(sp,'#d8a82a',.13,0,-.07,.07,.07,.07));g.add(B(sp,'#d8a82a',-.13,0,-.07,.07,.07,.07));g.add(B(bx,'#2a2a34',0,0,.1,.045,.05,.22));for(const z of[.03,.09,.15,.21])g.add(B(bx,'#c8322a',0,0,z,.05,.055,.03));g.add(B(sp,'#d8a82a',0,0,.24,.07,.07,.07));g.add(B(bx,'#c8322a',0,-.04,.27,.025,.18,.025));g.add(B(bx,'#e8c050',0,-.14,.28,.04,.06,.04))}
 else if(d.n==='Hot Dumpling Launcher'){for(let i=0;i<3;i++)g.add(B(cy,i%2?'#b98f46':'#c9a15a',0,-.04+i*.15,-.3,.36,.13,.36));for(const y of[-.04,.11,.26])for(const a of[0,1.57,3.14,4.71])g.add(B(bx,'#8a6a2a',Math.cos(a)*.18,y,-.3+Math.sin(a)*.18,.025,.14,.025));g.add(B(cy,'#a67c3d',0,.35,-.3,.39,.05,.39));g.add(B(sp,'#f6f0e0',0,.42,-.3,.22,.15,.22));for(const a of[0,1,2,3,4])g.add(B(bx,'#e6dcc4',Math.cos(a*1.25)*.08,.47,-.3+Math.sin(a*1.25)*.08,.02,.04,.05));g.add(B(cy,'#3a2a14',0,0,-.72,.15,.44,.15,Math.PI/2));g.add(B(cy,'#1a1a1a',0,0,-.95,.11,.04,.11,Math.PI/2));g.add(B(bx,'#c8322a',.19,.05,-.3,.03,.03,.1));g.add(B(bx,'#4a3a2a',0,-.18,-.05,.06,.2,.08));g.add(B(sp,'#ffffff',.1,.5,-.3,.07,.07,.07,0,'#ffffff'))}
 else if(d.n==='Chopstick Volley'){for(const s of[-1,1]){g.add(B(bx,'#c8322a',s*.045,0,-.55,.03,.03,1.1));g.add(B(bx,'#d8a82a',s*.045,0,-1.05,.036,.036,.07));g.add(B(bx,'#d8a82a',s*.045,0,-.2,.036,.036,.03))}g.add(B(bx,'#3a1a10',0,0,-.1,.14,.14,.4));g.add(B(bx,'#c8322a',0,.075,-.1,.1,.02,.3));g.add(B(sp,'#d8a82a',0,.09,-.2,.06,.04,.06));g.add(B(bx,'#2a2a2e',0,-.02,-.3,.02,.1,.1));g.add(B(bx,'#4a3a2a',0,-.15,0,.06,.2,.08,.15));g.add(B(bx,'#e8dcb0',0,.11,.04,.1,.05,.12));g.add(B(bx,'#d8a82a',.073,0,-.1,.01,.1,.25))}
 else if(d.n==='Twin Chopsticks'){for(const s of[-1,1]){g.add(B(bx,'#2a1a10',s*.055,s*.02,-.45,.028,.028,1.0));g.add(B(bx,'#1a1008',s*.055,s*.02,-.97,.02,.02,.14));g.add(B(bx,'#d8a82a',s*.055,s*.02,-.2,.036,.036,.07));g.add(B(bx,'#d8a82a',s*.055,s*.02,-.92,.034,.034,.05));g.add(B(bx,'#c8322a',s*.055,s*.02,.04,.04,.04,.07))}g.add(B(bx,'#c8322a',0,0,-.02,.16,.04,.04));g.add(B(sp,'#e8c050',0,0,-.02,.05,.05,.05))}
 else if(d.n==='Wok'){g.add(B(cy,'#1f2024',0,0,-.5,.6,.12,.6,Math.PI/2));g.add(B(cy,'#2c2e36',0,.01,-.5,.5,.1,.5,Math.PI/2));g.add(B(cy,'#3a3c44',0,0,-.52,.66,.03,.66,Math.PI/2));g.add(B(cy,'#6a6c74',0,.0,-.51,.2,.14,.2,Math.PI/2));g.add(B(bx,'#6a4a2a',0,0,.12,.055,.055,.62));for(const z of[-.1,.06])g.add(B(sp,'#c8c8d0',0,.03,z,.03,.03,.03));g.add(B(bx,'#2a2a2e',0,0,-.14,.1,.04,.07));g.add(B(bx,'#8a6a3a',0,-.08,-.5,.18,.02,.18).rotateX(.3))}
 else if(d.n==='Noodle Lasso'){for(let i=0;i<4;i++)g.add(B(cy,i%2?'#e6c86a':'#f1d98a',0,0,-.3-i*.07,.3-i*.03,.07,.3-i*.03,Math.PI/2));g.add(B(bx,'#8a4a2a',0,0,-.02,.055,.055,.4));g.add(B(bx,'#c8322a',0,0,-.2,.07,.07,.04));g.add(B(bx,'#f1d98a',.1,-.12,-.7,.03,.03,.5,.2));g.add(B(bx,'#f1d98a',.17,-.2,-1.0,.03,.03,.3,.5));g.add(B(sp,'#e6c86a',.2,-.22,-1.12,.12,.04,.12));g.add(B(sp,'#c8322a',-.1,-.04,-.7,.04,.04,.04))}
 else if(d.n==='Chili Oil Flamethrower'){g.add(B(cy,'#c8322a',0,-.1,-.15,.22,.52,.22));g.add(B(bx,'#f4efe0',0,-.08,-.04,.2,.18,.02));g.add(B(cy,'#2f7a3a',0,.19,-.15,.1,.07,.1));g.add(B(bx,'#5a3a1a',0,.12,-.15,.02,.12,.02));g.add(B(cy,'#2a2a2e',0,.03,-.55,.08,.55,.08,Math.PI/2));g.add(B(cy,'#d8a82a',0,.03,-.4,.1,.04,.1,Math.PI/2));g.add(B(cy,'#6a6c74',0,.03,-.8,.12,.06,.12,Math.PI/2));g.add(B(sp,'#ff7a2a',0,.03,-.9,.14,.14,.14,0,'#ff5a1a'));g.add(B(sp,'#ffd23d',0,.03,-.92,.07,.07,.07,0,'#ffb02a'));g.add(B(bx,'#2a2a2e',0,-.02,-.3,.04,.04,.3));g.add(B(bx,'#4a3a2a',0,-.17,.04,.06,.18,.08))}
 else if(d.n==='Abacus Gatling'){g.add(B(bx,'#6a4a2a',0,0,-.35,.2,.4,.78));g.add(B(bx,'#4a2a10',0,.0,-.35,.23,.04,.82));for(const z of[-.1,-.24,-.38,-.52]){g.add(B(cy,'#d8a82a',0,0,z,.03,.4,.03));for(const y of[-.1,.0,.1])g.add(B(sp,y>0?'#c8322a':'#f4efe0',0,y,z,.09,.06,.09))}for(const a of[0,1.05,2.1,3.14,4.2,5.25])g.add(B(cy,'#2a2a2e',Math.cos(a)*.045,Math.sin(a)*.045-.02,-.95,.04,.55,.04,Math.PI/2));g.add(B(cy,'#6a6c74',0,-.02,-.68,.17,.04,.17,Math.PI/2));g.add(B(cy,'#6a6c74',0,-.02,-1.2,.17,.04,.17,Math.PI/2));g.add(B(bx,'#d8a82a',.14,0,-.2,.2,.03,.03));g.add(B(sp,'#c8322a',.26,0,-.2,.06,.06,.06));g.add(B(bx,'#4a3a2a',0,-.25,-.05,.06,.18,.08))}
 else if(d.n==='Mahjong Tile Thrower'){g.add(B(bx,'#2f7a4a',0,0,-.3,.14,.16,.62));g.add(B(bx,'#1f5a34',0,-.09,-.3,.15,.03,.64));for(let i=0;i<4;i++)g.add(B(bx,'#f4efe0',0,.11+i*.0,-.18-i*.09,.1,.07,.07));g.add(B(bx,'#c8322a',0,.15,-.18,.04,.02,.04));g.add(B(bx,'#2f6ad8',0,.15,-.27,.04,.02,.04));g.add(B(bx,'#2a2a2e',0,0,-.66,.08,.06,.14));g.add(B(bx,'#d8a82a',0,.0,-.74,.1,.08,.02));g.add(B(bx,'#d8a82a',.075,0,-.3,.015,.1,.5));g.add(B(bx,'#4a3a2a',0,-.15,-.05,.06,.18,.08))}
 else if(d.n==='Sky Lantern Launcher'){g.add(B(cy,'#8a1a1a',0,0,-.4,.2,.82,.2,Math.PI/2));for(const z of[-.15,-.5])g.add(B(cy,'#d8a82a',0,0,z,.22,.04,.22,Math.PI/2));g.add(B(bx,'#ffb02a',0,0,-.92,.24,.3,.24,0,'#ff8a1a'));for(const a of[0,1.57,3.14,4.71])g.add(B(bx,'#8a4a1a',Math.cos(a)*.125,0,-.92+Math.sin(a)*.125,.015,.32,.015));g.add(B(bx,'#d8a82a',0,.16,-.92,.26,.03,.26));g.add(B(bx,'#d8a82a',0,-.16,-.92,.26,.03,.26));g.add(B(sp,'#ffe08a',0,0,-.92,.1,.1,.1,0,'#ffd23d'));g.add(B(bx,'#c8322a',0,-.26,-.92,.02,.18,.02));g.add(B(bx,'#4a3a2a',0,-.14,-.05,.06,.2,.08))}
 else if(d.n==='Gong Hammer'){g.add(B(cy,'#6a4a2a',0,0,-.45,.055,1.05,.055,Math.PI/2));for(const z of[-.1,-.3,-.5])g.add(B(cy,'#8a1a1a',0,0,z,.062,.07,.062,Math.PI/2));g.add(B(cy,'#d8a82a',0,0,-.95,.1,.08,.1,Math.PI/2));g.add(B(cy,'#d8a82a',0,0,-1.1,.5,.07,.5,Math.PI/2));g.add(B(cy,'#e8c050',0,0,-1.09,.38,.09,.38,Math.PI/2,'#7a5a10'));g.add(B(sp,'#b8861a',0,0,-1.12,.14,.14,.1,0,'#7a5a10'));g.add(B(cy,'#8a1a1a',0,0,-1.17,.1,.03,.1,Math.PI/2));g.add(B(bx,'#c8322a',0,-.1,.0,.04,.2,.04))}
 else if(d.n==='Firecracker Belt'){for(let i=-3;i<=3;i++)g.add(B(cy,i%2?'#d4342a':'#e8503a',i*.075,0,-.35,.08,.55,.08,Math.PI/2));for(const z of[-.15,-.55])g.add(B(bx,'#d8a82a',0,0,z,.58,.03,.03));g.add(B(bx,'#2a2a2a',0,0,-.7,.02,.02,.2));g.add(B(sp,'#ffd23d',0,0,-.82,.07,.07,.07,0,'#ffb02a'));g.add(B(bx,'#e8dcb0',0,0,-.04,.5,.035,.035));g.add(B(bx,'#4a3a2a',0,-.14,-.05,.06,.18,.08))}
 else if(d.n==='Fortune Cookie Launcher'){g.add(B(cy,'#5a3a1a',0,0,-.4,.18,.82,.18,Math.PI/2));for(const z of[-.15,-.55])g.add(B(cy,'#8a6a3a',0,0,z,.2,.04,.2,Math.PI/2));g.add(B(sp,'#e8b04a',0,0,-.88,.38,.18,.28));g.add(B(sp,'#d89a3a',.06,-.02,-.9,.2,.1,.2));g.add(B(bx,'#fffdf0',0,.02,-1.0,.08,.02,.14));g.add(B(bx,'#c8322a',0,-.03,-.08,.12,.12,.04));g.add(B(bx,'#4a3a2a',0,-.14,-.05,.06,.2,.08))}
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
 const u=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{tint:{value:new THREE.Vector3(1,1,1)},addc:{value:new THREE.Vector3(0,0,0)},opac:{value:1},uBend:{value:0},uBulge:{value:0},uRes:{value:new THREE.Vector2(1,1)},uUse:{value:0},uNear:{value:.08},uFar:{value:1600}}]);
 u.map={value:map};u.tDepth={value:null};
 const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,side:THREE.DoubleSide,fog:true,
  vertexShader:`varying vec2 vUv;uniform float uBend;uniform float uBulge;
#include <fog_pars_vertex>
void main(){vUv=uv;vec3 jp=position;jp.x=jp.x*(1.0+uBulge*(1.0-2.0*uv.y))+uBend*uv.y*uv.y;   // v94: jelly bend and belly bulge (squish.js)
 vec4 mvPosition=modelViewMatrix*vec4(jp,1.0);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 tint;uniform float opac;uniform sampler2D tDepth;uniform vec2 uRes;uniform float uUse;uniform float uNear;uniform float uFar;uniform vec3 addc;varying vec2 vUv;
#include <fog_pars_fragment>
float lin(float d){return uNear*uFar/(uFar-d*(uFar-uNear));}
void main(){vec4 c=texture2D(map,vUv);if(c.a<0.4)discard;
 if(uUse>0.5){float wd=texture2D(tDepth,gl_FragCoord.xy/uRes).r;if(lin(gl_FragCoord.z)-0.8>lin(wd))discard;}
 gl_FragColor=vec4(c.rgb*tint+addc,c.a*opac);
#include <fog_fragment>
#include <colorspace_fragment>
}`});
 m.color={setRGB(r,g,b){u.tint.value.set(r,g,b)}};
 m.jelly=(b,g)=>{u.uBend.value=b;u.uBulge.value=g};
 m.glow={setRGB(r,g,b){u.addc.value.set(r,g,b)}};   // additive colour: lets pure-black sprites (Chill Guy) flash and glow
 Object.defineProperty(m,'map',{get:()=>u.map.value,set:v=>{u.map.value=v},configurable:true});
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
