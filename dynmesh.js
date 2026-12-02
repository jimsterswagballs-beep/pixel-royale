// Season 3 (v59): models for the Dynasty enemies - Terracotta Warrior / Archer / General, the Rift Wraith and the Jade Dragon.
// Every builder returns the same kind of parts object the zombies use: P.root, P.bar, P.fill, plus the limbs the animation (dynasty.js dynVis) moves.
// Nothing here imports the game: it only needs three.js, so it can be checked on its own.
import * as THREE from 'three';

const _box=new THREE.BoxGeometry(1,1,1),_sph=new THREE.SphereGeometry(.5,10,8),_cyl=new THREE.CylinderGeometry(.5,.5,1,8),_cone=new THREE.ConeGeometry(.5,1,8);
const lam=(c,e,ei)=>new THREE.MeshLambertMaterial(e?{color:c,emissive:e,emissiveIntensity:ei||.5}:{color:c});
const bas=(c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:c},o||{}));
const M=(g,m,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);return o};

export const DYN_SC={tsword:1,tarcher:.97,tgen:1.5,wraith:1,dragon:1.3};
export const DYN_STONE='#9c8a7a',DYN_CLAY='#c0714f';

function healthBar(P,y){
 const bar=new THREE.Group();bar.position.y=y;
 bar.add(M(_box,bas('#000',{transparent:true,opacity:.6,depthTest:false}),0,0,0,1.1,.12,.01));
 const fill=M(_box,bas('#ffcf3a',{depthTest:false}),0,0,.01,1,.08,.01);bar.add(fill);bar.visible=false;bar.renderOrder=9;
 P.root.add(bar);P.bar=bar;P.fill=fill;
}

// ---- Terracotta soldiers: clay figures that stand as statues until something wakes them (P.awake(true) turns the clay warm and lights the eyes)
function soldierMesh(ty){
 const root=new THREE.Group(),P={root};
 const gen=ty==='tgen',arch=ty==='tarcher';
 const skin=lam(DYN_STONE),armour=lam('#7e5f4a'),trim=lam(gen?'#d8a82a':'#a8843a'),cloth=lam(gen?'#8a1e18':'#5a4a3a');
 P.skin=skin;P.armour=armour;P.cloth=cloth;
 root.scale.setScalar(DYN_SC[ty]*.95);
 const body=new THREE.Group();body.position.y=.85;root.add(body);P.body=body;
 const tor=new THREE.Group();body.add(tor);P.tor=tor;
 const tw=gen?.82:.7,th=.8;
 const torso=M(_box,skin,0,th/2,0,tw,th,.42);tor.add(torso);P.torso=torso;
 tor.add(M(_box,armour,0,th*.62,0,tw+.08,th*.55,.5));                    // breastplate
 tor.add(M(_box,trim,0,th*.35,0,tw+.1,.07,.52));                         // belt
 tor.add(M(_box,cloth,0,.02,-.02,tw*.95,.34,.46));                       // tunic skirt
 for(const s of[-1,1])tor.add(M(_box,armour,s*(tw/2+.1),th-.04,0,.26,.14,.34));   // shoulder plates
 // v60: lamellar armour rows, hanging tassets, a rope belt and a stand-up collar
 for(let i=0;i<4;i++)tor.add(M(_box,i%2?armour:trim,0,th*.82-i*.13,-.02,tw+.14,.075,.5+(i%2)*.02));
 for(const s of[-1,1])tor.add(M(_box,armour,s*tw*.28,-.2,-.02,tw*.36,.34,.44));
 tor.add(M(_box,cloth,0,.12,-.27,.1,.5,.04));                              // a knotted sash hanging at the front
 tor.add(M(_box,trim,0,th+.02,-.04,tw*.56,.08,.46));                        // collar
 // legs
 P.legL=new THREE.Group();P.legR=new THREE.Group();
 for(const[s,lg]of[[-1,P.legL],[1,P.legR]]){lg.position.set(s*.18,.85,0);lg.add(M(_box,skin,0,-.4,0,.26,.8,.3));lg.add(M(_box,armour,0,-.72,-.02,.3,.18,.34));lg.add(M(_box,lam('#3a2a1e'),0,-.86,-.1,.32,.12,.46));root.add(lg)}
 // arms: pivot at the shoulder
 P.armL=new THREE.Group();P.armR=new THREE.Group();
 for(const[s,ar]of[[-1,P.armL],[1,P.armR]]){ar.position.set(s*(tw/2+.12),th-.06,0);ar.add(M(_box,skin,0,-.36,0,.2,.72,.2));ar.add(M(_box,armour,0,-.66,0,.23,.16,.23));tor.add(ar)}
 // head: a flat topknot (the general wears a crested helmet)
 const head=new THREE.Group();head.position.set(0,th+.02,0);tor.add(head);P.head=head;
 head.add(M(_box,skin,0,.24,0,.38,.4,.38));
 head.add(M(_box,skin,0,.2,-.2,.06,.12,.06));                            // nose
 head.add(M(_box,lam('#2a2018'),0,.12,-.2,.2,.04,.04));                           // moustache
 head.add(M(_box,lam('#2a2018'),0,.02,-.17,.12,.12,.06));                          // beard tuft
 for(const s of[-1,1])head.add(M(_box,skin,s*.2,.24,0,.04,.1,.1));                  // ears
 P.eyes=new THREE.Group();for(const s of[-1,1])P.eyes.add(M(_box,bas('#ffd23d'),s*.1,.3,-.195,.1,.06,.02));P.eyes.visible=false;head.add(P.eyes);
 if(gen){
  head.add(M(_box,armour,0,.46,0,.46,.16,.46));head.add(M(_box,trim,0,.4,0,.5,.05,.5));
  head.add(M(_box,lam('#c8322a'),0,.62,.02,.08,.3,.5));                 // red crest
 }else head.add(M(_cyl,cloth,0,.5,.03,.14,.14,.14));
 // weapons
 if(arch){ // a bow in the left hand and a quiver on the back
  const bow=new THREE.Mesh(new THREE.TorusGeometry(.5,.025,4,10,Math.PI),lam('#5a3a1a'));bow.position.set(0,-.62,-.12);bow.rotation.z=Math.PI/2;P.armL.add(bow);P.bow=bow;
  const str=M(_box,bas('#e8e0c0'),0,-.62,-.12,.01,1,.01);P.armL.add(str);
  tor.add(M(_cyl,lam('#5a3a1a'),.14,.5,.3,.16,.7,.16));P.quiver=tor.children[tor.children.length-1];P.quiver.rotation.z=.25;
 }else{
  // a straight sword (warrior) or a long halberd (general) held in the right hand
  const L=gen?2.6:.95;
  P.weapon=new THREE.Group();P.weapon.position.set(0,-.66,-.05);P.armR.add(P.weapon);
  if(gen){
   P.weapon.add(M(_box,lam('#6a4a2a'),0,.1,-.55,.07,.07,L));
   P.weapon.add(M(_box,lam('#c9d2d8'),0,.1,-L*.5-.7,.05,.3,.6));P.weapon.add(M(_box,lam('#c9d2d8'),0,.34,-L*.5-.55,.05,.14,.3));
   P.weapon.add(M(_box,trim,0,.1,-L*.5-.35,.1,.12,.12));
  }else{
   P.weapon.add(M(_box,lam('#c9a24a','#7a5a1a',.3),0,0,-.55,.05,.06,L));P.weapon.add(M(_box,trim,0,0,-.1,.22,.05,.07));
  }
  P.weapon.rotation.x=Math.PI/2*.9;
 }
 if(gen){ // a long red cape over the shoulders, and a feathered plume on the helmet
  tor.add(M(_box,lam('#8a1e18'),0,th*.2,.3,tw*.9,th*1.15,.05));tor.add(M(_box,trim,0,th-.02,.28,tw*.95,.06,.06));
  head.add(M(_cone,lam('#e8d8b0'),0,.82,.06,.1,.5,.1));
 }
 if(gen){ // a large shield on the left arm and a banner spike on the back
  const sh=M(_box,lam('#8a1e18'),0,-.45,-.16,.08,.8,.62);P.armL.add(sh);P.armL.add(M(_box,trim,0,-.45,-.2,.1,.18,.18));
  tor.add(M(_cyl,trim,0,.7,.32,.05,1.8,.05));tor.add(M(_box,lam('#c8322a'),.0,1.3,.32,.02,.5,.5));
 }
 P.awake=function(on){
  P.eyes.visible=!!on;
  skin.color.set(on?DYN_CLAY:DYN_STONE);skin.emissive.set(on?'#6a2a10':'#000000');skin.emissiveIntensity=on?.18:0;
  armour.color.set(on?'#9a4a2a':'#7e5f4a');
 };
 P.setFlash=on=>{skin.emissive.set(on?'#ffd060':'#6a2a10');skin.emissiveIntensity=on?1:.18};
 healthBar(P,gen?3.5:2.45);
 return P;
}

// ---- Rift Wraith: a hooded, glowing cloak with a trailing tail of mist. It hovers, so the whole model is translucent and unlit.
function wraithMesh(){
 const root=new THREE.Group(),P={root};
 const cloak=bas('#7ff0ff',{transparent:true,opacity:.5,depthWrite:false}),core=bas('#d8ffff',{transparent:true,opacity:.8,depthWrite:false}),dark=bas('#10404a',{transparent:true,opacity:.7,depthWrite:false});
 P.mats=[cloak,core,dark];P.opac=[.5,.8,.7];
 const body=new THREE.Group();body.position.y=1.3;root.add(body);P.body=body;
 const robe=M(_cone,cloak,0,0,0,1.5,2.2,1.5);robe.rotation.x=Math.PI;body.add(robe);P.robe=robe;
 const head=new THREE.Group();head.position.set(0,1.2,0);body.add(head);P.head=head;
 head.add(M(_sph,core,0,0,0,.55,.6,.55));head.add(M(_cone,dark,0,.45,.05,.62,.7,.62));                  // pale face under a pointed hood
 for(const s of[-1,1])head.add(M(_sph,bas('#ff4a8a'),s*.12,.04,-.24,.1,.14,.06));
 P.armL=new THREE.Group();P.armR=new THREE.Group();
 for(const[s,a]of[[-1,P.armL],[1,P.armR]]){a.position.set(s*.62,.55,0);a.add(M(_cone,cloak,0,-.4,0,.28,.9,.28));a.add(M(_sph,core,0,-.9,0,.2,.2,.2));body.add(a)}
 P.tail=[];for(let i=0;i<6;i++){const t=M(_sph,cloak,0,-1.1-i*.28,0,.45-i*.055,.45-i*.055,.45-i*.055);body.add(t);P.tail.push(t)}
 healthBar(P,3.4);
 return P;
}

// ---- Jade Dragon: a long serpent. The head leads (towards -z), the body trails behind it as a chain of scaled spheres that the animation undulates.
const SEG=16;
function dragonMesh(){
 const root=new THREE.Group(),P={root};
 const jade=lam('#2fb37a','#0a5a3a',.4),jade2=lam('#1f8f60','#073a28',.3),gold=lam('#e8b83a','#6a4a08',.4),red=lam('#d8322a','#7a1008',.4);
 P.skin=jade;
 // the head
 const head=new THREE.Group();head.position.set(0,0,-3.4);root.add(head);P.head=head;
 head.add(M(_box,jade,0,0,-.2,1.7,1.5,2.3));                               // skull
 head.add(M(_box,jade2,0,-.25,-1.7,1.35,.7,1.5));                          // snout
 const jaw=new THREE.Group();jaw.position.set(0,-.62,-.9);head.add(jaw);jaw.add(M(_box,jade2,0,-.12,-.5,1.25,.3,1.9));P.jaw=jaw;
 for(const s of[-1,1]){
  head.add(M(_sph,bas('#ffd23d'),s*.65,.35,-.85,.34,.34,.3));              // glowing eyes
  const hn=M(_cone,gold,s*.55,.95,.5,.32,1.5,.32);hn.rotation.x=.9;hn.rotation.z=-s*.25;head.add(hn);    // antler horns, swept back
  const wh=M(_cyl,gold,s*.5,-.35,-2.5,.05,2.4,.05);wh.rotation.x=Math.PI/2;wh.rotation.z=s*.7;head.add(wh); // whiskers
  head.add(M(_cone,jade,s*.55,-.55,-2.35,.14,.4,.14));                      // fangs
 }
 for(let i=0;i<4;i++)head.add(M(_cone,red,0,.8-i*.05,.1+i*.62,.24,.6,.24));  // mane spikes running back along the neck
 P.pearl=M(_sph,bas('#d8ffee'),0,-.8,-2.6,.55,.55,.55);head.add(P.pearl);   // the pearl it chases
 P.glow=M(_sph,bas('#7affc0',{transparent:true,opacity:0}),0,-.35,-2.3,1,1,1);head.add(P.glow);   // flares up during the breath
 // the body
 P.seg=[];
 for(let i=0;i<SEG;i++){
  const k=1-i/SEG*.75,s=new THREE.Group();
  s.add(M(_sph,i%2?jade:jade2,0,0,0,2.1*k,1.9*k,3.3*k));
  s.add(M(_sph,gold,0,-.55*k,-.2,1.5*k,.9*k,1.5*k));                       // gold belly
  s.add(M(_cone,i%3===0?red:gold,0,1.05*k,0,.4*k,.9*k,.4*k));              // back spine
  root.add(s);P.seg.push(s)}
 // v60: four clawed legs on two of the body segments, and cloud-white whiskers along the jaw
 for(const si of[3,9])for(const s of[-1,1]){const k=1-si/SEG*.75,lg=new THREE.Group();lg.position.set(s*1.05*k,-.7*k,0);
  const up=M(_cyl,jade2,0,-.45,0,.38*k,1.1,.38*k);up.rotation.z=s*.5;lg.add(up);
  const cw=M(_box,gold,s*.35,-1.05,0,.6*k,.18,.5*k);lg.add(cw);for(let c=-1;c<=1;c++)lg.add(M(_cone,gold,s*.6,-1.08,c*.18,.1,.34,.1));
  P.seg[si].add(lg)}
 // a tail tuft
 const tuft=M(_cone,red,0,0,0,.9,3,.9);tuft.rotation.x=-Math.PI/2;root.add(tuft);P.tuft=tuft;
 healthBar(P,4.4);
 return P;
}
export const DYN_SEG=SEG;

export function makeDynMesh(ty){
 if(ty==='wraith')return wraithMesh();
 if(ty==='dragon')return dragonMesh();
 return soldierMesh(ty);
}
