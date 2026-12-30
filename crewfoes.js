// v123 "Pixel Panic": everybody who is after you, drawn flat like the characters: thick shaky outlines, plain colours, a few frames for each thing they do.
// The pictures are in foes2d/ (made by tools/bake.mjs from tools/foes3d.js; only the finished sheets are in the game). All of them are my own designs, except
// Derere, who is the player's own drawing.
//  FOES   name, colour, icon, the lines on their card
//  makeFoe(k, mat) returns {root, h, update(dt, s), look(camX, camZ, yaw)}; s: {st, aux, mad}. mat makes the material (sharp in a match, plain in films)
//  portrait(name) a small canvas for the screen
import * as THREE from 'three';
import {clamp,lerp} from './data.js';
import META from './foes2d/meta.json';
import DBODY from './derere_body.png';
import DARM from './derere_arm.png';
import S_cuddle from './foes2d/cuddle.png';
import S_chomp from './foes2d/chomp.png';
import S_train from './foes2d/train.png';
import S_trains from './foes2d/trains.png';
import S_splat from './foes2d/splat.png';
import S_jab from './foes2d/jab.png';
import S_dan from './foes2d/dan.png';
import S_pat from './foes2d/pat.png';
import S_tony from './foes2d/tony.png';
import S_cgf from './coolguy15_coolgirl_front.png';
import S_cgs from './coolguy15_coolgirl_side.png';
import S_p_rat from './foes2d/p_rat.png';
import S_p_marm from './foes2d/p_marm.png';
import S_p_mash from './foes2d/p_mash.png';
import S_p_smug from './foes2d/p_smug.png';
import S_p_thumb from './foes2d/p_thumb.png';
import S_p_bomb from './foes2d/p_bomb.png';
import S_baby from './foes2d/baby.png';
import S_mini from './foes2d/mini.png';
import S_gold from './foes2d/gold.png';
import S_cereal from './foes2d/cereal.png';
import S_wob from './foes2d/wob.png';
import S_gran from './foes2d/gran.png';
import S_bob from './foes2d/bob.png';
import S_metoo from './foes2d/metoo.png';
import S_lamp from './foes2d/lamp.png';
import S_stan from './foes2d/stan.png';
import S_coach from './foes2d/coach.png';
import S_deal from './foes2d/deal.png';
import S_ball0 from './foes2d/ball0.png';
import S_ball1 from './foes2d/ball1.png';
import S_ball2 from './foes2d/ball2.png';
import S_pan from './foes2d/pan.png';
import S_bomb from './foes2d/bomb.png';
import S_slurp from './foes2d/slurp.png';
import S_snap from './foes2d/snap.png';
import S_tick from './foes2d/tick.png';
import S_goldie from './foes2d/goldie.png';
import S_sam from './foes2d/sam.png';
import S_larry from './foes2d/larry.png';
import S_bub from './foes2d/bub.png';
import S_kid from './foes2d/kid.png';
import S_yee from './foes2d/yee.png';
import S_word0 from './foes2d/word0.png';
import S_word1 from './foes2d/word1.png';
import S_word2 from './foes2d/word2.png';
import S_angry from './foes2d/angry.png';
import S_flip from './foes2d/flip.png';
const SRC={angry:S_angry,flip:S_flip,kid:S_kid,yee:S_yee,bob:S_bob,metoo:S_metoo,lamp:S_lamp,stan:S_stan,coach:S_coach,deal:S_deal,wob:S_wob,gran:S_gran,slurp:S_slurp,snap:S_snap,tick:S_tick,goldie:S_goldie,sam:S_sam,larry:S_larry,bub:S_bub,word0:S_word0,word1:S_word1,word2:S_word2,p_rat:S_p_rat,p_marm:S_p_marm,p_mash:S_p_mash,p_smug:S_p_smug,p_thumb:S_p_thumb,cuddle:S_cuddle,chomp:S_chomp,train:S_train,trains:S_trains,splat:S_splat,jab:S_jab,dan:S_dan,pat:S_pat,tony:S_tony,cgf:S_cgf,cgs:S_cgs,p_bomb:S_p_bomb,baby:S_baby,mini:S_mini,gold:S_gold,cereal:S_cereal,ball0:S_ball0,ball1:S_ball1,ball2:S_ball2,pan:S_pan,bomb:S_bomb,derere:DBODY,arm:DARM};
export const FOES=[
 {n:'Big Cuddle',c:'#ffb52e',g:'heart',d:'He only wants a hug. One hug costs you three hearts.',t:'Keep moving. He walks through walls and never stops.'},
 {n:'Chompers',c:'#ff5a6a',g:'tooth',d:'Wind-up teeth. They stay far away, then charge in a straight line.',t:'Step to the side when they start to rattle.'},
 {n:'The 8:15',c:'#7ad0ff',g:'horn',d:'A ghost train that does not need rails, or doors.',t:'When the horn sounds, get off the red line.'},
 {n:'Chef Splat',c:'#ffffff',g:'pan',d:'Throws three hot pans, one after the other, right where you stand.',t:'Keep walking, or taunt just before a pan lands.'},
 {n:'Jab',c:'#ff3d3d',g:'glove',d:'A boxing glove in a box. It winds up next to you and never misses.',t:'You cannot outrun this one. Taunt right as it swings.'},
 {n:'Disco Dan',c:'#e8a0ff',g:'disco',d:'It is showtime, and you are in the spotlight.',t:'You walk faster than the light. Do not stop.'},
 {n:'Pop-Up Pat',c:'#5affc0',g:'tv',d:'An old computer with a lot of special offers. They open wherever you are.',t:'Close the windows quickly, or you will not see the others.'},
 {n:'Tall Tony',c:'#ffb84a',g:'giraffe',d:'Somebody hid his cereal. He does not do mornings without cereal.',t:'Listen! The box sings when you are close. Find it in 30 seconds.'},
 {n:'Coolgirl',c:'#ffb8e6',g:'heart',d:'She has one question for you, and she can ask it at any moment.',t:'Say yes. Always say yes.'},
 {n:'Derere',c:'#ff4a5a',g:'eye',d:'He comes up on your screen and waves. Then everything starts to melt.',t:'Close your eyes until he goes away. Do not open them too early.'},
 {n:'Scoop',c:'#ffc98a',g:'cone',d:'A rat in an ice cream cone. He jumps, and he melts wherever he lands.',t:'Get off the red circle, and stay out of the puddles. They slow you down.'},
 {n:'Marmalade and Mash',c:'#ff9a3a',g:'cat',d:'Two cats. They do not hurt you. They put your pixels back, sometimes from the other side of the ship.',t:'Taunt when they pounce and they run away.'},
 {n:'Smug',c:'#ffe9d0',g:'cat',d:'He found a pixel, and now he is sitting on it. He knows exactly what he is doing.',t:'Taunt right next to him. Nothing else works.'},
 {n:'Thumbs',c:'#8dff9a',g:'cat',d:'A friend.',t:'Go and see him.'},
 {n:'Mister Slurp',c:'#a88aff',g:'wind',d:'A vacuum cleaner that never got enough. He pulls you in from across the room.',t:'Run sideways, not away. He turns slowly.'},
 {n:'Snap',c:'#7ad0ff',g:'eye',d:'He wants one picture of you. With flash.',t:'Turn your back when he says cheese, or you will see nothing but white.'},
 {n:'Tick-Tock',c:'#3ae0d0',g:'bolt',d:'He picks somebody, and when he rings they are back where they were four seconds ago.',t:'Nothing helps. But you can jump over the ring that follows.'},
 {n:'Captain Goldie',c:'#ff9a2a',g:'drop',d:'A goldfish with a hat. His bubbles follow you, and you float inside.',t:'Taunt to burst the bubble, or before it touches you.'},
 {n:'Surprise Sam',c:'#4ad2ff',g:'gift',d:'Looks like a present. Is not a present.',t:'If you did not put it there, do not walk past it.'},
 {n:'Loud Larry',c:'#ffd23d',g:'horn',d:'He shouts words at you. Real ones. They hurt.',t:'Step to the side. Words fly straight, even through walls.'}];
// the five from v127 have numbers from 50 up, because 20 to 49 are balls, bubbles and bombs
[{n:'Bouncy Bob',c:'#ff4a5a',g:'jump',d:'A rubber ball with a big mouth. Three jumps, and the last one shakes the floor.',t:'Get off the red circle, then jump over the ring.'},
 {n:'Me Too',c:'#8a7ab8',g:'person',d:'Your scribbled shadow. He walks exactly where you walked, two seconds later.',t:'Do not turn round, and never go back the way you came.'},
 {n:'Lamp Linda',c:'#ff8a2a',g:'bulb',d:'She switches on her beams and turns in circles.',t:'The beams are low. Jump over them, or get far away.'},
 {n:'Statue Stan',c:'#c8ccd8',g:'eye',d:'A statue. He never moves. Not while somebody is looking.',t:'Look at him. If you hear stone scraping, turn round.'},
 {n:'Coach Kev',c:'#3a7aff',g:'mic',d:'He shouts one word, and everybody on the ship has to do it.',t:'Jump, taunt or stand still. You have about one second.'},
 // v129: two of the player's own drawings, exactly as they were drawn
 {n:'Random Kid',c:'#ff8a2a',g:'dance',d:'Nobody knows him. He runs up to you and dances. Right in front of you.',t:'Taunt next to him, or wait until he is done.'},
 {n:'Yee',c:'#9fe4f4',g:'tv',d:'He climbs onto your screen and lives there. Then his friends come.',t:'You cannot get rid of him. He leaves when the round is over.'},
 // v132
 {n:'Flip Flop',c:'#7a8aff',g:'puzzle',d:'One half laughs, one half cries. He swaps two of you. Alone, he swaps you with a foe.',t:'Taunt next to him while he counts, and he forgets it.'},
 {n:'Angry Man',c:'#ff5a4a',g:'flame',d:'He counts your pixels. Whoever has the most this round has him behind them.',t:'He runs, then he needs a rest. Taunt just before he hits you.'}].forEach((q,i)=>{FOES[50+i]=q});
const HARD=[1,2,3,4,5,6,7,8,9,10,11,12,14,15,16,17,18,19,50,51,52,53,54,55,56,57,58];export const FOE_ORDER=HARD;
const TAU=Math.PI*2,R=Math.random;
const NAME=['cuddle','chomp','train','splat','jab','dan','pat','tony','coolgirl','derere','scoop','cats','smug','thumbs','slurp','snap','tick','goldie','sam','larry'];['bob','metoo','lamp','stan','coach','kid','yee','flip','angry'].forEach((n,i)=>{NAME[50+i]=n});
// the picture that stands for a foe on the screen
export const foeName=k=>({coolgirl:'cgf',scoop:'p_rat',cats:'p_marm',smug:'p_smug',thumbs:'p_thumb'})[NAME[k]]||NAME[k];
// ---------------------------------------------------------------- pictures: one image and one texture each, shared by everybody
const IM={},TX={};
const img=n=>{let i=IM[n];if(!i){i=IM[n]=new Image();i.src=SRC[n]}return i};
const texOf=n=>{let t=TX[n];if(!t){const i=img(n);t=TX[n]=new THREE.Texture(i);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;const go=()=>{t.needsUpdate=true};if(i.complete&&i.naturalWidth)go();else i.addEventListener('load',go)}return t};
export const foePics=()=>{for(const n in SRC)img(n)};
const plain=t=>new THREE.MeshBasicMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide,toneMapped:false});
const blob=(g,r)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(r,24),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.34,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.04;g.add(m);return m};
// one flat picture that can show any frame of its sheet, turned either way
class Pic{constructor(n,mk){this.m=META[n];const m=this.m,g=this.geo=new THREE.PlaneGeometry(m.W,m.H);this.mesh=new THREE.Mesh(g,(mk||plain)(texOf(n)));this.mat=this.mesh.material;if(mk)this.mesh.layers.set(1);this.mesh.position.set(m.x0||0,m.y0+m.H/2,0);this.f=-1;this.fl=1;this.show(0)}
 show(f,flip=this.fl){if(f===this.f&&flip===this.fl)return;this.f=f;this.fl=flip;const m=this.m,c=f%m.cols,r=Math.floor(f/m.cols),e=.02/m.cols,a=c/m.cols+e,b=(c+1)/m.cols-e,t=1-r/m.rows,d=1-(r+1)/m.rows,u=this.geo.attributes.uv,l=flip>0?a:b,q=flip>0?b:a;u.setXY(0,l,t);u.setXY(1,q,t);u.setXY(2,l,d);u.setXY(3,q,d);u.needsUpdate=true}
 // frame of a clip: by the clock, or by how far something has got (0..1)
 clip(k,t,fps){const c=this.m.cl[k]||this.m.cl.a;this.show(c[0]+Math.floor(t*fps)%c[1])}
 part(k,u){const c=this.m.cl[k];this.show(c[0]+Math.min(c[1]-1,Math.floor(clamp(u,0,1)*c[1])))}}
// frames per second and clips for every foe: [name, shadow, height, fn(pic, t, s)]
const DO={
 cuddle:[1.5,4,(p,t,s)=>s.st===1?p.part('h',clamp(s.aux||.6,0,1)):p.clip(s.mad?'m':'a',t,s.mad?13:9)],
 chomp:[.9,2.6,(p,t,s)=>p.clip(s.st===2?'c':s.st===1?'b':'a',t,s.st?18:11)],
 splat:[.8,3.6,(p,t,s,b)=>{if(s.st===1)p.part('b',s.aux||0);else p.clip('a',t,8);b.position.y=.12*Math.sin(t*2.4)}],
 jab:[.75,2.7,(p,t,s)=>s.st===2?p.clip('c',t,14):s.st===1?p.part('b',s.aux||0):p.clip('a',t,9)],
 dan:[.9,3.5,(p,t,s)=>p.clip(s.st?'b':'a',t,s.st?12:8)],
 pat:[.9,3,(p,t,s)=>p.clip(s.st?'b':'a',t,s.st?6:4)],
 tony:[1.3,4.9,(p,t,s)=>p.clip(s.st===1?'b':'a',t,s.st===1?14:7)],
 baby:[.9,2.8,(p,t,s)=>p.clip(s.st?'c':'a',t,s.st?15:7)],
 mini:[.5,1.8,(p,t)=>p.clip('a',t,16)],gold:[.5,1.5,(p,t)=>p.clip('a',t,16)],cereal:[.8,2.2,(p,t)=>p.clip('a',t,9)],wob:[.9,2.6,(p,t)=>p.clip('a',t,11)],pan:[0,1,(p,t)=>p.clip('a',t,16)],bomb:[0,1.5,(p,t)=>p.clip('a',t,12)],
 slurp:[1.3,3.6,(p,t,s)=>p.clip(s.st===2?'c':s.st===1?'b':'a',t,s.st?16:9)],
 snap:[.9,3.8,(p,t,s)=>s.st===2?p.clip('c',t,16):s.st===1?p.part('b',s.aux||0):p.clip('a',t,10)],
 tick:[.95,3.8,(p,t,s)=>p.clip(s.st?'b':'a',t,s.st?18:9)],
 goldie:[1.05,3.9,(p,t,s)=>p.clip(s.st?'b':'a',t,s.st?8:8)],
 sam:[1.1,3.2,(p,t,s)=>s.st===2?p.clip('c',t,13):s.st===1?p.part('b',s.aux||0):p.clip('a',t,3)],
 larry:[.9,3.9,(p,t,s)=>s.st===2?p.clip('c',t,16):s.st===1?p.part('b',s.aux||0):p.clip('a',t,9)],
 bob:[1.2,3.4,(p,t,s,b,sh)=>{if(s.st===2){const a=clamp(s.aux||0,0,1),j=Math.sin(a*Math.PI);p.clip('c',t,14);b.position.y=j*3.4;sh.scale.setScalar(1-.45*j)}else{p.clip(s.st===1?'b':'a',t,s.st?16:11);b.position.y=s.st?0:.22*Math.abs(Math.sin(t*7));sh.scale.setScalar(1)}}],
 metoo:[.9,3.8,(p,t,s)=>p.clip('a',t,s.st?15:8)],lamp:[.9,4.5,(p,t,s)=>p.clip(s.st?'b':'a',t,s.st?14:7)],stan:[1.1,4.6,(p,t,s)=>p.clip(s.st?'b':'a',t,16)],coach:[1,4.6,(p,t,s)=>p.clip(s.st?'b':'a',t,s.st?16:9)],
 bub:[.8,2.5,(p,t,s,b)=>{p.clip('a',t,7);b.position.y=.3+.18*Math.sin(t*3)}],word0:[0,2,(p,t,s,b)=>{p.clip('a',t,14);b.position.y=.7}],word1:[0,2,(p,t,s,b)=>{p.clip('a',t,14);b.position.y=.7}],word2:[0,2,(p,t,s,b)=>{p.clip('a',t,14);b.position.y=.7}],
 ball0:[1.3,2.7,(p,t)=>p.clip('a',t,9)],ball1:[1.3,2.7,(p,t)=>p.clip('a',t,9)],ball2:[1.3,2.7,(p,t)=>p.clip('a',t,9)]};
// turn a flat thing to the camera, and flip it to the side it is going to
const turn=o=>(cx,cz,yaw)=>{const P=o.root.position,a=Math.atan2(cx-P.x,cz-P.z);o.root.rotation.y=a;if(yaw!==undefined){const d=Math.sin(yaw-a);if(Math.abs(d)>.18)o.pic.show(o.pic.f,d>0?1:-1)}};
export function item(n,mk){const D=DO[n],root=new THREE.Group(),b=new THREE.Group(),p=new Pic(n,mk),sh=D[0]?blob(root,D[0]):null;root.add(b);b.add(p.mesh);const o={root,h:D[1],pic:p,mat:p.mat,t:R()*3,update(dt,s={}){this.t+=dt;D[2](p,this.t,s,b,sh);b.scale.y=1+.018*Math.sin(this.t*7)}};o.look=turn(o);return o}
const derere=mk=>{const root=new THREE.Group();blob(root,1);const b=new THREE.Group();root.add(b);const q=(n,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,4.8),(mk||plain)(texOf(n)));if(mk)m.layers.set(1);m.position.z=z;return m},d=q('derere',0),a=new THREE.Group(),am=q('arm',0);b.position.y=2.4;b.add(d,a);a.position.set(-.88,-2.4,.03);am.position.set(.88,2.4,0);a.add(am);const o={root,h:4.8,mat:d.material,mats:[d.material,am.material],update(dt){const t=this.t=(this.t||0)+dt;a.rotation.z=Math.sin(t*4.4)*.13;b.rotation.z=Math.sin(t*.7)*.012}};o.look=(x,z)=>{root.rotation.y=Math.atan2(x-root.position.x,z-root.position.z)};return o};
// ---- cut out of the player's own pictures: they have one pose, so they hop, lean and squash like paper dolls
const paper=(names,sh,h,mk,f)=>{const root=new THREE.Group(),sd=[],P=names.map(([n,x,z])=>{const g=new THREE.Group(),p=new Pic(n,mk);g.add(p.mesh);g.position.set(x,0,z);root.add(g);const q=blob(root,sh);q.position.x=x;q.position.z=z;sd.push(q);p.g=g;return p});const o={root,h,pic:P[0],mat:P[0].mat,mats:P.map(p=>p.mat),t:R()*3,update(dt,s={}){this.t+=dt;f(P,this.t,s,sd,o,dt)}};o.look=(cx,cz,yaw)=>{const q=root.position,a=Math.atan2(cx-q.x,cz-q.z);root.rotation.y=a;if(yaw!==undefined){const d=Math.sin(yaw-a);if(Math.abs(d)>.2)for(const p of P)p.show(0,d>0?1:-1)}};return o};
const hop=(p,t,v,j,l)=>{const u=Math.abs(Math.sin(t*v));p.g.position.y=u*j;p.g.rotation.z=Math.sin(t*v)*l;p.g.scale.set(1+.07*(1-u),1-.08*(1-u)+.04*u,1)};
const scoop=mk=>paper([['p_rat',0,0]],.75,3.6,mk,(P,t,s,sh)=>{const p=P[0],a=clamp(s.aux||0,0,1);if(s.st===2){const j=Math.sin(a*Math.PI);p.g.position.y=j*2.2;p.g.rotation.z=(a-.5)*.7;p.g.scale.set(1-.12*j,1+.14*j,1);sh[0].scale.setScalar(1-.4*j)}else if(s.st===1){p.g.position.y=0;p.g.rotation.z=Math.sin(t*40)*.03*a;p.g.scale.set(1+.30*a,1-.34*a,1)}else hop(p,t,6,.32,.10)});
// the player's Coolgirl skin: from the side when she walks, from the front when she wants an answer
const coolgirl=mk=>paper([['cgs',0,0],['cgf',0,0]],.95,3,mk,(P,t,s,sh)=>{const w=s.st===0,a=P[0],b=P[1];a.g.visible=w;b.g.visible=!w;sh[1].visible=false;hop(a,t,7,.26,.08);if(s.st===2){b.g.position.y=0;b.g.rotation.z=Math.sin(t*38)*.07;b.g.scale.set(1.08,.94,1)}else hop(b,t,4,.22,.10)});
const cats=mk=>paper([['p_marm',-.85,.12],['p_mash',.95,-.1]],.85,3,mk,(P,t,s)=>{const r=s.st?1:0;hop(P[0],t,r?11:5,r?.55:.20,r?.16:.07);hop(P[1],t+.35,r?11:5,r?.55:.20,r?.16:.07)});
// v129: Random Kid is on his way, or gone (st 1: he is dancing for somebody, see crewkid.js). Yee hops, and crouches before he jumps onto a screen
const kid=mk=>paper([['kid',0,0]],.85,3,mk,(P,t,s,sh)=>{const v=s.st!==1;P[0].g.visible=sh[0].visible=v;hop(P[0],t,9,.42,.16)});
const yee=mk=>paper([['yee',0,0]],1,2.4,mk,(P,t,s,sh)=>{const p=P[0],a=clamp(s.aux||0,0,1);if(s.st===2){p.g.position.y=a*a*9;p.g.rotation.z=a*4;p.g.scale.setScalar(1-.5*a);sh[0].scale.setScalar(1-.8*a)}else if(s.st===1){p.g.position.y=0;p.g.rotation.z=Math.sin(t*36)*.03;p.g.scale.set(1+.22*a,1-.3*a,1)}else{sh[0].scale.setScalar(1);hop(p,t,8,.35,.10)}});
// v132: Flip Flop hops, then wobbles from his happy side to his sad side while he counts. Angry Man stamps, shakes, runs, and folds up when he is tired
const flip=mk=>paper([['flip',0,0]],1.05,3.6,mk,(P,t,s,sh)=>{const p=P[0],a=clamp(s.aux||0,0,1);if(s.st===1){p.g.position.y=.12*Math.abs(Math.sin(t*14));p.g.rotation.z=Math.sin(t*(9+13*a))*(.12+.2*a);p.g.scale.set(1+.10*Math.sin(t*20)*a,1-.10*Math.sin(t*20)*a,1)}else hop(p,t,6.5,.36,.13)});
const angry=mk=>paper([['angry',0,0]],1,3.8,mk,(P,t,s,sh)=>{const p=P[0],a=clamp(s.aux||0,0,1);p.g.position.x=0;if(s.st===1){p.g.position.y=0;p.g.position.x=(R()-.5)*.24*a;p.g.rotation.z=(R()-.5)*.12*a;p.g.scale.set(1+.22*a,1+.16*a,1)}else if(s.st===2){hop(p,t,17,.34,.2)}else if(s.st===3){p.g.position.y=0;p.g.rotation.z=.10*Math.sin(t*3);p.g.scale.set(1.08+.04*Math.sin(t*9),.80+.06*Math.sin(t*9),1)}else hop(p,t,8,.22,.09)});
const smug=mk=>paper([['p_smug',0,0]],1,3,mk,(P,t,s,sh,o,dt)=>{const p=P[0],k=o.k=lerp(o.k||0,s.st===1?1:0,Math.min(1,dt*9));hop(p,t,9*(1-k)+.0001,.45*(1-k),.14*(1-k));if(k>.5){p.g.rotation.z=.07*Math.sin(t*1.1);p.g.scale.set(1.04-.02*Math.sin(t*2.2),.95+.025*Math.sin(t*2.2),1)}});
const thumbs=mk=>paper([['p_thumb',0,0]],1.1,3.3,mk,(P,t)=>{const p=P[0],q=Math.pow(Math.max(0,Math.sin(t*3)),4);p.g.rotation.z=.05*Math.sin(t*1.5)-.10*q;p.g.scale.setScalar(1+.12*q)});
// the train is two flat pictures in a cross: a face at the front, and the whole length from the side
const train=mk=>{const root=new THREE.Group(),f=new Pic('train',mk),s=new Pic('trains',mk);f.mesh.position.z=2.5;s.mesh.rotation.y=-Math.PI/2;s.mesh.position.set(0,s.m.y0+s.m.H/2,s.m.x0);root.add(f.mesh,s.mesh);return{root,h:4,mat:f.mat,mats:[f.mat,s.mat],update(dt){this.t=(this.t||0)+dt;f.clip('a',this.t,10);s.clip('a',this.t,10);root.children[0].position.y=f.m.y0+f.m.H/2+.06*Math.sin(this.t*21)},look(){}}};
export function makeFoe(k,mk){return k===2?train(mk):k===8?coolgirl(mk):k===9?derere(mk):k===10?scoop(mk):k===11?cats(mk):k===12?smug(mk):k===13?thumbs(mk):k===55?kid(mk):k===56?yee(mk):k===57?flip(mk):k===58?angry(mk):item(NAME[k],mk)}
// ---------------------------------------------------------------- round ten: the player's picture of a bomb, with a face and a crown drawn on. It floats, and it dives nose first
const FACE=[];const bombFace=mad=>{let t=FACE[mad];if(t)return t;const c=document.createElement('canvas');c.width=230;c.height=300;const x=c.getContext('2d'),O='#0c0e1c';x.lineJoin=x.lineCap='round';x.strokeStyle=O;const E=(a,b,r,q,f,w=9)=>{x.beginPath();x.ellipse(a,b,r,q,0,0,7);x.fillStyle=f;x.fill();x.lineWidth=w;x.stroke()};
 // the crown
 x.beginPath();[[42,92],[30,22],[72,58],[104,8],[138,56],[182,20],[172,92]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fillStyle='#ffc62e';x.fill();x.lineWidth=10;x.stroke();for(const[a,f]of[[70,'#ff4a6a'],[107,'#3ad8ff'],[144,'#5aff8a']])E(a,76,7,7,f,5);
 for(const[a,r]of[[70,31],[148,31]]){E(a,158,r,r+3,mad?'#ffe0d0':'#fff');x.beginPath();x.arc(a+9,164,mad?9:13,0,7);x.fillStyle=mad?'#e01020':O;x.fill()}
 x.lineWidth=17;x.beginPath();x.moveTo(28,mad?102:114);x.lineTo(96,mad?150:138);x.moveTo(192,mad?102:114);x.lineTo(124,mad?150:138);x.stroke();
 x.beginPath();x.moveTo(44,226);x.quadraticCurveTo(110,mad?196:212,178,226);x.quadraticCurveTo(160,mad?292:268,110,mad?292:268);x.quadraticCurveTo(60,mad?292:268,44,226);x.closePath();x.fillStyle='#6a0f1e';x.fill();x.lineWidth=9;x.stroke();x.save();x.clip();x.fillStyle='#fff';for(let i=0;i<5;i++){x.beginPath();x.moveTo(48+i*26,206);x.lineTo(74+i*26,206);x.lineTo(61+i*26,240);x.fill();x.stroke()}x.restore();
 t=FACE[mad]=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;return t};
// the whole bomb with its face, as one picture for the films
const KP=[];export const kingPic=mad=>{const i=img('p_bomb'),m=META.p_bomb;if(KP[mad])return KP[mad];const c=document.createElement('canvas');c.width=c.height=2;if(!i.complete||!i.naturalWidth)return c;const k=46;c.width=(m.W+1)*k;c.height=(m.H+1)*k;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(i,0,0,m.w,m.h,.5*k,.5*k,m.W*k,m.H*k);x.drawImage(bombFace(mad).image,c.width/2+(2.35-1.25)*k,c.height/2-(.35+1.63)*k,2.5*k,3.26*k);return KP[mad]=c};
export function makeKing(mk){const root=new THREE.Group(),sh=blob(root,3.4),b=new THREE.Group(),q=new THREE.Group(),p=new Pic('p_bomb',mk),f=new THREE.Mesh(new THREE.PlaneGeometry(2.5,3.26),(mk||plain)(bombFace(0))),sp=new THREE.Object3D();root.add(b);b.add(q);q.add(p.mesh,f,sp);p.mesh.position.y=0;f.position.set(2.35,.35,.06);if(mk)f.layers.set(1);b.position.y=3.4;let fl=1,py=0,tl=0;
 const o={root,h:6.4,pic:p,mat:p.mat,mats:[p.mat,f.material],spark:sp,update(dt,s){const t=this.t=(this.t||0)+dt,m=s.mad?1:0,y=s.y||0;if(m!==this.m){this.m=m;f.material.map=bombFace(m)}const vy=dt>0?(y-py)/dt:0;py=y;const w=s.st===1?-1.35:y>.05?clamp(vy*.13,-1.4,.9):s.st===2?.55:s.st===3?-.35:0;tl=lerp(tl,w,Math.min(1,dt*9));b.position.y=3.3+y+(s.st===3?-.9:Math.sin(t*(m?5:2.6))*.28);q.rotation.z=(tl+Math.sin(t*(m?7:1.9))*(m?.06:.045))*fl;const j=m?.06:0;q.position.set((R()-.5)*j,(R()-.5)*j,0);q.scale.setScalar(1+(s.st===2?.05*Math.sin(t*26):0));sp.position.set(-4.4*fl,0,0);sh.scale.setScalar(clamp(1-y*.045,.3,1));
  this.hf=s.hit?.10:Math.max(0,(this.hf||0)-dt);const k=this.hf>0?2.4:1;for(const M of this.mats)M.color.setRGB(k,k,k)}};
 const flip=d=>{if(d===fl)return;fl=d;p.show(0,d);f.position.x=2.35*d};o.look=(cx,cz,yaw)=>{const P=root.position,a=Math.atan2(cx-P.x,cz-P.z);root.rotation.y=a;if(yaw!==undefined){const d=Math.sin(yaw-a);if(Math.abs(d)>.25)flip(d>0?1:-1)}};return o}
// ---------------------------------------------------------------- the coughing baby. He is on our side
export function makeBaby(mk){const o=item('baby',mk),u=o.update;o.update=function(dt,s){u.call(o,dt,s)};return o}
// ---------------------------------------------------------------- the same pictures on the screen: cut to size, first frame of a clip
const PO={};export function portrait(n,clip='a',f=0,done){if(META[n])f%=META[n].cl[clip][1];const key=n+clip+f;if(PO[key])return PO[key];const c=document.createElement('canvas');c.width=c.height=2;const i=img(n),go=()=>{const m=META[n],W=m?m.w:i.width,H=m?m.h:i.height,x=m?(m.cl[clip][0]+f)%m.cols*m.w:0,y=m?Math.floor((m.cl[clip][0]+f)/m.cols)*m.h:0,t=document.createElement('canvas');t.width=W;t.height=H;const q=t.getContext('2d');q.drawImage(i,x,y,W,H,0,0,W,H);if(n==='derere'){const a=img('arm');if(a.complete)q.drawImage(a,0,0)}const d=q.getImageData(0,0,W,H).data;let x0=W,x1=0,y0=H,y1=0;for(let b=0;b<H;b++)for(let a=0;a<W;a++)if(d[(b*W+a)*4+3]>60){if(a<x0)x0=a;if(a>x1)x1=a;if(b<y0)y0=b;if(b>y1)y1=b}c.width=Math.max(1,x1-x0+1);c.height=Math.max(1,y1-y0+1);c.getContext('2d').drawImage(t,-x0,-y0);c.src=c.toDataURL();if(done)done(c)};if(i.complete&&i.naturalWidth)go();else i.addEventListener('load',go);return PO[key]=c}
void TAU;
