import {K,surfMat,packKind} from './surf.js';
import {deco,fillRoom,trimRoom} from './interior.js';
import * as THREE from 'three';
import {wetPatch} from './wetness.js';
import {mulberry32,clamp,lerp} from './data.js';
import {MATS} from './materials.js';
import {makeSeaMaterial,buildSeaDepth,makeRiverMesh} from './water.js';
import {CORRUPT,TIERS,THEMES} from './season2.js';
const hyp=(a,b)=>Math.sqrt(a*a+b*b);   // v107: Math.hypot is many times slower and leaves garbage behind
export const ISL=380,HALF=520,WATER=0;
export const FLOOD={y:0};   // v95: the water level now (flood.js moves it)
// v23: no cliff walls. Hills, dips, the lake and the road cuts shape the ground instead.
export const CLIFFS=[];
const TREE_HP=100;const rockHp=sc=>Math.round(130+50*sc);

// Districts (v28: spaced out by a relaxation pass so every district has room for its own ring road). Size tier comes from r: large 50+, medium 30-49, small under 30.
// Every district has a clear pad (flattened ground) and keeps off the lake and the sea.
export const POIS=[
 {n:'Downtown Dunk',x:-3,z:-13,r:58,type:'city'},
 {n:'Stack Street',x:-146,z:82,r:40,type:'apartments'},
 {n:'Salty Shores Hotel',x:166,z:112,r:34,type:'hotel'},
 {n:'Lonely Lodge',x:-137,z:-165,r:36,type:'cabins'},
 {n:'Retail Rodeo',x:165,z:-158,r:44,type:'mall'},
 {n:'Misty Mill',x:35,z:201,r:34,type:'town'},
 {n:'Radar Ridge',x:-229,z:-16,r:32,type:'base'},
 {n:'Frosty Fort',x:20,z:-263,r:36,type:'fort'},
 {n:"Mc Dongal's",x:-52,z:-198,r:27,type:'diner'},
 {n:'Sunny Sands',x:207,z:26,r:32,type:'resort'},
 {n:"Farmer's Folly",x:-120,z:-12,r:30,type:'farm'},
 {n:'Tomato Town',x:-200,z:-99,r:28,type:'suburb'},
 {n:'Dusty Depot',x:191,z:-59,r:26,type:'town'},
 {n:'Sandy Cove',x:248,z:155,r:34,type:'resort'},
 {n:'Pier Point',x:262,z:-109,r:30,type:'town'},
 {n:'Harbor Heights',x:-282,z:63,r:32,type:'warehouse'},
 {n:'Gas and Go',x:117,z:-251,r:28,type:'gas'},
 {n:'Sawmill Creek',x:-230,z:-188,r:30,type:'farm'},
 {n:'Sunset Cabins',x:106,z:266,r:34,type:'cabins'},
 {n:'Quarry Rock',x:-65,z:279,r:32,type:'warehouse'},
 {n:'Skyline Point',x:117,z:-15,r:30,type:'tower'},
 {n:'Pleasant Pickle',x:-218,z:147,r:28,type:'suburb'},
 {n:'Fuel Stop 9',x:-3,z:-138,r:22,type:'gas'},
 {n:'Brick Row',x:73,z:-102,r:30,type:'town'},
 {n:'Thunder Dome',x:-72,z:171,r:38,type:'stadium'},
 {n:'Lakeside Docks',x:-10,z:96,r:24,type:'lake'},
 {n:'Old Keep',x:-278,z:-121,r:24,type:'ruins'},
 {n:'Camp Pinecone',x:68,z:-183,r:22,type:'camp'},
];
// Season 2: the places the fungus has taken. fungusAt(x,z) is 0..1 (how overgrown that spot is) and fungusSite() is the site it measured.
export const SITES=POIS.filter(p=>CORRUPT[p.n]).map(p=>Object.assign({},p,CORRUPT[p.n],{theme:THEMES[CORRUPT[p.n].theme],T:TIERS[CORRUPT[p.n].tier]}));
let lastSite=null;
export function fungusSite(){return lastSite}
export function fungusAt(x,z){
 let best=0;lastSite=null;
 for(const s of SITES){const R=s.r*s.T.reach,dx=x-s.x,dz=z-s.z;if(dx>R||dx<-R||dz>R||dz<-R)continue;
  const d=hyp(dx,dz);if(d>=R)continue;const t=Math.min(1,Math.max(0,(R-d)/(R*.65))),k=t*t*(3-2*t)*s.T.power;
  if(k>best){best=k;lastSite=s}}
 return best}

// Season 2: is (x,z) inside a heavily or moderately corrupted place? (fungal chests only grow there). Returns the site or null.
export function podAt(x,z){for(const s of SITES){if(s.tier==='light')continue;const dx=x-s.x,dz=z-s.z,R=s.r*1.05;if(dx*dx+dz*dz<R*R)return s}return null}

// Lakes: a bowl that the sea plane fills. `bed` is the depth at the centre (below 0 is under water).
// `isle`: radius of a small island in the middle (with a chest). `rim`: how far out the ground slopes down to the water (in radii).
export const LAKES=[{n:'Lake Muffin',x:75,z:85,r:30,bed:-3.5,isle:5},{n:'Twin Pines Lake',x:-150,z:-66,r:21,bed:-3.2,rim:1.9},{n:'Lake Snowmelt',x:-112,z:-262,r:23,bed:-3.6,rim:2,isle:4.5},{n:'Mirror Lake',x:112,z:178,r:20,bed:-3,rim:1.9},{n:'Coral Lagoon',x:286,z:44,r:25,bed:-3,rim:1.8,isle:5},
 // v105: the inner sea. Wide places in the channels between the islands, each with a green island of its own (`ih`: how high it stands)
 {n:'Otter Isle',x:-68,z:66,r:31,bed:-3.6,rim:1.35,isle:10.5,ih:8},
 {n:'Moss Isle',x:-166,z:-233,r:28,bed:-3.6,rim:1.35,isle:9.5,ih:7},
 {n:'Heron Isle',x:142,z:46,r:27,bed:-3.6,rim:1.35,isle:9,ih:7},
 {n:'Drift Isle',x:-215,z:50,r:27,bed:-3.6,rim:1.35,isle:9,ih:6.5},
 {n:'Sandbar Isle',x:240,z:86,r:25,bed:-3.6,rim:1.35,isle:8.5,ih:6.5},
 {n:'Gull Isle',x:184,z:-233,r:26,bed:-3.6,rim:1.35,isle:9,ih:7},
 {n:'Fort Isle',x:13,z:-194,r:25,bed:-3.6,rim:1.35,isle:8.5,ih:7},
 {n:'Rodeo Isle',x:256,z:-192,r:31,bed:-3.6,rim:1.35,isle:11,ih:8}];

// Hills and ridges: [x, z, height, radius]. Negative height would be a dip.
export const TERRAIN=[
 [-72,-112,44,28],   // Mount Muffin
 [-150,190,26,34],   // Radio Hill
 [175,215,22,42],    // south-east ridge (windfarm)
 [-20,-290,20,40],   // north ridge behind the fort
 [290,-40,18,30],    // coastal headland
 [-250,-15,15,40],   // western hills under Radar Ridge
];

// v99: the broken coast. Small islands round the main one: [x, z, radius, height, kind]. `green` has grass and trees, `grey` is bare rock,
// `town` is the drowned village: a shelf just under the sea with houses standing in it. `foot`: a wooden bridge joins it to the main island.
export const ISLETS=[
 {x:-396,z:-214,r:28,h:8,k:'green',foot:1},{x:-428,z:30,r:31,h:9,k:'green',foot:1},{x:-392,z:236,r:20,h:5,k:'grey'},{x:-232,z:396,r:26,h:7,k:'green',foot:1},
 {x:152,z:408,r:29,h:8,k:'green',foot:1},{x:392,z:252,r:30,h:8,k:'green',foot:1},{x:446,z:-40,r:18,h:5,k:'grey'},{x:350,z:-318,r:40,h:1.4,k:'town',n:'Drowned Village'},
 {x:196,z:-398,r:20,h:5,k:'grey',foot:1},{x:-60,z:-424,r:28,h:8,k:'green',foot:1},{x:-288,z:-362,r:21,h:6,k:'grey'}];
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function hash(ix,iz){let h=Math.imul(ix,374761393)^Math.imul(iz,668265263);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967295}
function vnoise(x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);const a=hash(ix,iz),b=hash(ix+1,iz),c=hash(ix,iz+1),d=hash(ix+1,iz+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,z){return vnoise(x,z)*.5+vnoise(x*2.1+7,z*2.1+3)*.25+vnoise(x*4.3+1,z*4.3+9)*.125+vnoise(x*8.7,z*8.7)*.0625}

export function rawH(x,z){
 const r=hyp(x,z),ang=Math.atan2(z,x);
 const edge=ISL*(.8+.22*vnoise(Math.cos(ang)*1.7+10,Math.sin(ang)*1.7+10)+.08*vnoise(ang*4+50,3)+.1*(vnoise(x*.021+5,z*.021+8)-.5)+.05*(vnoise(x*.06+15,z*.06+2)-.5));
 const L=clamp((edge-r)/60,-1,1);
 let h;
 if(L>0){
  const s=sstep(0,1,L);
  h=s*(2+fbm(x*.009,z*.009)*11);           // gentle rolling ground, low at the coast
  for(const[cx,cz,A,R]of TERRAIN)h+=A*Math.exp(-((x-cx)**2+(z-cz)**2)/(2*R*R))*s;
  // east coast dunes: low, sandy ripples
  const dn=sstep(170,240,x)*s*(1-sstep(.6*ISL,.85*ISL,r));
  h+=dn*.9*Math.sin(x*.21+z*.09)*(.5+.5*Math.sin(z*.05));
 }else{   // a wide teal shelf with deeper holes in it, then the drop to the open sea
  const q=(r-edge)/118+(vnoise(x*.016+31,z*.016+12)-.5)*.75;h=-Math.min(1,-L*4.5)*2-12*sstep(.42,1.15,q);
  for(const I of ISLETS){const dx=x-I.x,dz=z-I.z,D=hyp(dx,dz);if(D>I.r*2.6)continue;const d=D/I.r+(vnoise(x*.07+I.r,z*.07)-.5)*.55*sstep(.2,.7,D/I.r);
   if(I.k==='town'){h=Math.max(h,lerp(-1.5,-14,sstep(1,1.9,d)));if(d<.45)h=Math.max(h,lerp(I.h,-1.5,sstep(.1,.42,d)));continue}
   h=Math.max(h,d<1?lerp(1.2,I.h,sstep(1,.35,d)):lerp(1.2,-2.4,sstep(1,1.35,d))-11*sstep(1.45,2.4,d))}}
 return h;
}
const poiY=POIS.map(p=>{let s=0,n=0;for(let a=0;a<6.283;a+=.785)for(let r=0;r<=p.r*.9;r+=p.r*.3){s+=rawH(p.x+Math.cos(a)*r,p.z+Math.sin(a)*r);n++}return clamp(s/n,3.4,28)});
// ---- rivers -----------------------------------------------------------------
// Two kinds. Running rivers come down from the hills in a ribbon of water; the water never climbs, so each point's surface is at most the ground level of
// every point upstream. Creeks (`level`) lie at sea level: the sea plane fills them, so they join the lakes to the coast and swell when the flood comes.
// `fords` are gravel shallows you can walk across, `foot` are places for a wooden footbridge (0..1 along the river).
export const RIVER={hw:4.6,depth:1.1,lip:.35,bank:2.6,fade:6.5,ribbon:6.3};
export const RIVERS=[
 Object.assign({n:'Radio River',pts:[[-156,172],[-170,190],[-188,204],[-204,222],[-222,236],[-240,246],[-252,258],[-266,276],[-278,288],[-292,302]],raw:1,seg:90},RIVER),
 {n:'Muffin River',pts:[[-56,-98],[-46,-90],[-33,-84],[-16,-84],[2,-88],[20,-84],[36,-70],[52,-56],[66,-44],[73,-28],[72,-8],[68,14],[70,36],[73,60]],hw:3.4,depth:.9,lip:.3,bank:2.2,fade:5.5,ribbon:4.9,seg:110,foot:[.34,.72]},
 {n:'Twin Pines Creek',pts:[[-160,-66],[-178,-62],[-196,-57],[-216,-60],[-240,-66],[-262,-63],[-288,-70],[-312,-84],[-338,-90],[-372,-94]],level:1,hw:4.6,depth:1.7,lip:.3,bank:3,fade:13,seg:90,fords:[.2,.62]},
 {n:'Snowmelt Creek',pts:[[-116,-276],[-122,-292],[-134,-308],[-138,-326],[-146,-346],[-152,-374]],level:1,hw:4.8,depth:1.7,lip:.3,bank:3,fade:13,seg:50,fords:[.42]},
 {n:'Mirror Creek',pts:[[88,100],[96,114],[108,126],[104,142],[110,160]],level:1,hw:4.2,depth:1.6,lip:.3,bank:3,fade:11,seg:40},
 {n:'Lagoon Mouth',pts:[[296,54],[312,66],[330,72],[350,86],[376,96]],level:1,hw:6,depth:1.8,lip:.3,bank:3,fade:11,seg:40,fords:[.35]},
 // v99: arms of the sea. They cut the island into pieces; `flare` is how much wider they get towards the open water.
 {n:'West Sound',pts:[[-160,-52],[-170,-34],[-173,-8],[-181,20],[-202,50],[-222,78],[-243,106],[-276,122],[-314,120],[-350,124],[-392,120]],level:1,hw:7,flare:13,depth:2.6,lip:.3,bank:3,fade:12,seg:120,sea:1},
 {n:'East Sound',pts:[[278,24],[262,2],[254,-22],[260,-44],[284,-58],[312,-66],[344,-72],[392,-80]],level:1,hw:7,flare:14,depth:2.6,lip:.3,bank:3,fade:12,seg:80,sea:1},
 {n:'Mirror Strait',pts:[[108,192],[92,209],[71,223],[55,247],[49,278],[52,306],[58,336],[66,388]],level:1,hw:5.5,flare:15,depth:2.4,lip:.3,bank:3,fade:11,seg:90,sea:1},
 {n:'Windmill Bay',pts:[[238,212],[262,222],[290,232],[320,242]],level:1,hw:12,flare:10,depth:2.6,lip:.3,bank:4,fade:14,seg:50,sea:1},
 {n:'Keep Inlet',pts:[[-290,-168],[-306,-178],[-328,-190],[-360,-204]],level:1,hw:9,flare:12,depth:2.4,lip:.3,bank:4,fade:12,seg:40,sea:1},
 {n:'Rodeo Bay',pts:[[238,-172],[256,-188],[280,-206],[306,-228],[332,-250]],level:1,hw:9,flare:14,depth:2.6,lip:.3,bank:4,fade:13,seg:40,sea:1},
 {n:'Fort Inlet',pts:[[74,-300],[74,-318],[76,-340],[78,-376]],level:1,hw:9,flare:12,depth:2.4,lip:.3,bank:4,fade:12,seg:30,sea:1},
 {n:'Quarry Bay',pts:[[-132,248],[-134,268],[-140,292],[-150,320],[-162,356]],level:1,hw:12,flare:14,depth:2.6,lip:.3,bank:4,fade:14,seg:40,sea:1},
 // v105: channels right through the middle, wide enough to sail. They turn the one big island into seven, and roads cross them on bridges
 {n:'Middle Channel',pts:[[56,100],[36,108],[16,127],[-4,136],[-24,134],[-43,120],[-53,100],[-68,80],[-88,60],[-108,41],[-128,32],[-148,26],[-168,29],[-188,44],[-208,64],[-224,80]],level:1,hw:6.5,depth:3,lip:.3,bank:3,fade:11,seg:144,sea:1},
 {n:'Lagoon Channel',pts:[[96,76],[116,61],[136,60],[156,60],[176,63],[196,73],[216,75],[236,69],[256,60],[272,44]],level:1,hw:6.5,depth:3,lip:.3,bank:3,fade:11,seg:90,sea:1},
 {n:'North Channel',pts:[[-100,-248],[-80,-240],[-60,-240],[-40,-239],[-20,-228],[0,-211],[20,-208],[40,-212],[60,-222],[80,-220],[100,-208],[120,-205],[140,-213],[160,-220],[180,-218],[200,-210],[220,-200],[240,-180],[244,-176]],level:1,hw:6.5,depth:3,lip:.3,bank:3,fade:11,seg:171,sea:1},
 {n:'Lodge Channel',pts:[[-152,-84],[-156,-104],[-168,-124],[-185,-144],[-188,-164],[-184,-184],[-172,-204],[-152,-219],[-132,-220],[-112,-220],[-92,-232],[-92,-232]],level:1,hw:6.5,depth:3,lip:.3,bank:3,fade:11,seg:108,sea:1},
 {n:'Depot Channel',pts:[[108,-207],[104,-190],[104,-170],[108,-150],[112,-140],[118,-120],[136,-101],[156,-96],[176,-99],[196,-103],[216,-92],[231,-72],[241,-52],[256,-36]],level:1,hw:6.5,depth:3,lip:.3,bank:3,fade:11,seg:126,sea:1}];
const RCELL=16,RGRID=new Map(),RSEG=[];
for(const R of RIVERS){
 R.path=new THREE.CatmullRomCurve3(R.pts.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal').getSpacedPoints(R.seg).map(p=>({x:p.x,z:p.z}));
 if(R.raw){const k=R.path.findIndex((p,i)=>i>8&&rawH(p.x,p.z)<-.25);if(k>0)R.path.length=k+1}   // it ends at the shore
 let pm=1e9;R.ws=R.path.map(p=>{if(R.level)return 0;pm=Math.min(pm,(R.raw?rawH:baseH)(p.x,p.z)-(R.raw?.6:.5));return Math.max(pm,-.25)});
 R.wid=R.path.map((p,i)=>(R.flare||0)*sstep(.35,1,i/(R.path.length-1)));R.reach=R.hw+R.bank+R.fade+1+(R.flare||0);R.fordAt=(R.fords||[]).map(t=>R.path[Math.round(t*(R.path.length-1))]);
 for(let i=0;i+1<R.path.length;i++){const a=R.path[i],b=R.path[i+1],id=RSEG.length;RSEG.push([R,i]);
  for(let u=Math.floor((Math.min(a.x,b.x)-R.reach)/RCELL);u<=Math.floor((Math.max(a.x,b.x)+R.reach)/RCELL);u++)for(let v=Math.floor((Math.min(a.z,b.z)-R.reach)/RCELL);v<=Math.floor((Math.max(a.z,b.z)+R.reach)/RCELL);v++){const k=(u+512)*1024+v+512;let l=RGRID.get(k);if(!l)RGRID.set(k,l=[]);l.push(id)}}}
// the nearest river: its distance from the centreline, the water level there and the river itself (null when far away)
export function riverAt(x,z){
 const l=RGRID.get((Math.floor(x/RCELL)+512)*1024+Math.floor(z/RCELL)+512);if(!l)return null;
 let best=1e9,ws=0,R0=null;
 for(const id of l){const[R,i]=RSEG[id],a=R.path[i],b=R.path[i+1],dx=b.x-a.x,dz=b.z-a.z,L2=dx*dx+dz*dz||1,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/L2,0,1),d=hyp(a.x+dx*t-x,a.z+dz*t-z)-R.wid[i];
  if(d<best){best=d;ws=R.ws[i]+(R.ws[i+1]-R.ws[i])*t;R0=R}}
 return R0&&best<R0.reach?{d:best,ws,R:R0}:null;
}
export function riverDist(x,z){const r=riverAt(x,z);return r?r.d-(r.R.hw-RIVER.hw):1e9}
// the channel: a flat bed below the water, banks that rise to a small lip, then the natural ground
function riverH(x,z,h){
 const r=riverAt(x,z);if(!r)return h;
 const{hw,depth,lip,bank,fade,raw,fordAt}=r.R,top=r.ws+lip;let bed=r.ws-depth;
 for(const f of fordAt){const d=hyp(x-f.x,z-f.z);if(d<8)bed=Math.max(bed,lerp(.34,bed,sstep(3,8,d)))}
 let v;if(r.d<=hw+bank)v=lerp(bed,Math.max(bed,top),sstep(hw,hw+bank,r.d));else v=lerp(h,top,1-sstep(hw+bank,hw+bank+fade,r.d));
 if(raw&&h<.6)v=lerp(Math.min(h,v),v,clamp(h/.6,0,1));   // no banks out in the sea
 if(!raw&&h<.4)return lerp(h,Math.min(h,v),sstep(-1.4,.4,h));   // out at sea there is no ditch to see
 return raw?v:Math.min(h,v);   // the newer ones only ever cut down, so they never build a dam across a lake
}
// ---- bridges: where a road or a footpath crosses a river. The deck follows the road; `deckAt` is its height (null off the bridge).
export const BRIDGES=[];
export function deckAt(x,z){let top=null;   // v120: where two bridges meet, the higher one counts
 for(const B of BRIDGES){if(x<B.x0||x>B.x1||z<B.z0||z>B.z1)continue;let bd=B.w,y=null;
  for(let i=0;i+1<B.p.length;i++){const a=B.p[i],b=B.p[i+1],dx=b.x-a.x,dz=b.z-a.z,L2=dx*dx+dz*dz||1,q=((x-a.x)*dx+(z-a.z)*dz)/L2;if(q<-.02||q>1.02)continue;const t=clamp(q,0,1),d=hyp(a.x+dx*t-x,a.z+dz*t-z);if(d<bd){bd=d;y=a.y+(b.y-a.y)*t}}
  if(y!==null&&(top===null||y>top))top=y}
 return top}
// the height a wheel or a road stripe rests on; `from`: how high you are now (under a bridge you stay under it)
export function roadH(x,z,from=1e9){const h=H(x,z),d=deckAt(x,z);return d!==null&&d>h&&from>d-1.6?d:h}
// true where a railing would stand in the middle of another road
function crossing(x,z){for(const P of PATH.values())for(let i=1;i<P.pts.length;i++){const a=P.pts[i-1],b=P.pts[i];if(Math.min(a.x,b.x)-4>x||Math.max(a.x,b.x)+4<x||Math.min(a.z,b.z)-4>z||Math.max(a.z,b.z)+4<z)continue;const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);if(hyp(a.x+dx*t-x,a.z+dz*t-z)<3.55)return true}return false}
function addBridge(p,w,wood){
 const n=p.length,e0=q=>{const h=H(q.x,q.z);if(h<1.5&&!wood){const d=deckAt(q.x,q.z);return d===null?3.3:d-.04}return h},ya=e0(p[0]),yb=e0(p[n-1]);   // an end over water is where two roads meet on the bridge
let L=0;const s=[0];for(let i=1;i<n;i++){L+=hyp(p[i].x-p[i-1].x,p[i].z-p[i-1].z);s.push(L)}
 let up=wood?.9:.7;p.forEach((q,i)=>{const t=s[i]/L,k=Math.pow(Math.sin(t*Math.PI),.6);if(k>.35&&H(q.x,q.z)<-.9)up=Math.max(up,Math.min(L*.11,(3.3-lerp(ya,yb,t))/k))});   // v105: an arch high enough for a boat
 p=p.map((q,i)=>{const t=s[i]/L;return{x:q.x,z:q.z,y:Math.max(lerp(ya,yb,t)+Math.pow(Math.sin(t*Math.PI),.6)*up,i===0||i===n-1?-9:1.5)}});p[0].y=ya+.04;p[n-1].y=yb+.04;
 const B={p,w,wood,L,x0:1e9,x1:-1e9,z0:1e9,z1:-1e9};for(const q of p){B.x0=Math.min(B.x0,q.x-w);B.x1=Math.max(B.x1,q.x+w);B.z0=Math.min(B.z0,q.z-w);B.z1=Math.max(B.z1,q.z+w)}BRIDGES.push(B);
 // solid one-metre tiles under the deck, wherever it is clear of the ground
 const e=wood?.5:.5;for(let x=Math.floor(B.x0);x<B.x1;x+=e*2)for(let z=Math.floor(B.z0);z<B.z1;z+=e*2){const y=deckAt(x+e,z+e);if(y===null||y<H(x+e,z+e)+.12)continue;addBox(x,y-.45,z,x+e*2,y,z+e*2,'#888888',false).bridge=true}
 // what you see: slabs or planks, rails, posts and piers
 const step=wood?.55:2;let k=0;for(let d=0;d<L;d+=step,k++){let i=1;while(i<n-1&&s[i]<d+step/2)i++;const a=p[i-1],b=p[i],t=clamp((d+step/2-s[i-1])/((s[i]-s[i-1])||1),0,1),x=lerp(a.x,b.x,t),z=lerp(a.z,b.z,t),y=lerp(a.y,b.y,t),dx=(b.x-a.x),dz=(b.z-a.z),l=hyp(dx,dz)||1,ry=-Math.atan2(dz,dx),rz=Math.atan2(b.y-a.y,l),nx=-dz/l,nz=dx/l,O=(u,yy,sx,sy,sz,c,kk=0,zz=0)=>deco('b',x+nx*u,y+yy,z+nz*u,sx,sy,sz,c,{ry,rz:zz,k:kk});
  if(wood){O(0,-.06,step*.86,.1,w*2,k%2?'#a5764a':'#96693f',0,rz);for(const q of[-1,1]){O(q*(w-.1),.95,step+.05,.09,.1,'#7a5230',0,rz);if(k%4===0){O(q*(w-.1),.45,.13,1.15,.13,'#6a4527');if(k%8===0)O(q*(w-.25),-1.7,.22,3.4,.22,'#5a3a20')}else if(k%4===2)O(q*(w-.1),.5,.07,.85,.07,'#7a5230')}}
  else{O(0,-.24,step+.06,.44,w*2,'#9a9fa8',K.panel,rz);for(const q of[-1,1]){if(crossing(x+nx*q*(w-.14),z+nz*q*(w-.14)))continue;O(q*(w-.14),.3,step+.08,.66,.28,'#c9ccd2',K.block,rz);O(q*(w-.14),.66,step+.08,.1,.38,'#e4e6ea',0,rz);if(k%4===1){O(q*(w-.14),.95,.4,.6,.4,'#b4b8c0');deco('s',x+nx*q*(w-.14),y+1.42,z+nz*q*(w-.14),.42,.42,.42,'#ffe9a8')}}
   if(k%4===2){const g=H(x,z);if(y-g>1.6){const h=y-g+1;for(const q of[-.55,.55])deco('b',x+nx*q*w,y-.45-h/2,z+nz*q*w,1.1,h,1.3,'#a8adb6',{ry,k:K.block});O(0,-.62,1.3,.36,w*1.8,'#8d929c')}}}}
}
const landH=(x,z)=>beachH(x,z,baseH(x,z));
function buildBridges(){
 BRIDGES.length=0;
 const wet=(x,z)=>{const r=riverAt(x,z);return H(x,z)<1.3||r&&!r.R.raw&&r.d<r.R.hw+r.R.bank*.5},spans=[];
 for(const P of PATH.values()){const n=Math.ceil(P.len/1.5),pt=k=>{const L=P.len*k/n;let i=1;while(i<P.cum.length-1&&P.cum[i]<L)i++;const t=clamp((L-P.cum[i-1])/((P.cum[i]-P.cum[i-1])||1),0,1);return{x:lerp(P.pts[i-1].x,P.pts[i].x,t),z:lerp(P.pts[i-1].z,P.pts[i].z,t)}};
  for(let k=0;k<=n;k++){const c=pt(k);if(!wet(c.x,c.z))continue;let a=k,b=k;while(b<n&&wet(pt(b+1).x,pt(b+1).z))b++;
   const dry=q=>H(q.x,q.z)>Math.min(landH(q.x,q.z)-.3,7)&&H(q.x,q.z)>1.9;let g=0;while(a>0&&!dry(pt(a))&&g++<30)a--;g=0;while(b<n&&!dry(pt(b))&&g++<30)b++;
   if(b-a>=2){const l=[];for(let i=a;i<=b;i++)l.push(pt(i));spans.push(l)}k=b}}
 // the bridges that run from bank to bank come first, so the ones that end on another bridge know how high it is
 const loose=l=>(H(l[0].x,l[0].z)<1.5)+(H(l[l.length-1].x,l[l.length-1].z)<1.5);spans.sort((a,b)=>loose(a)-loose(b)||b.length-a.length);for(const l of spans)addBridge(l,4.1,false);
 for(const I of ISLETS)if(I.foot){   // plank bridges out to some of the small islands
  const l=hyp(I.x,I.z),ux=-I.x/l,uz=-I.z/l,h=d=>H(I.x+ux*d,I.z+uz*d);let a=0,b;while(a<I.r*1.5&&h(a+1)>1.7)a++;b=a+6;while(b<130&&h(b)<2)b++;if(b>=130)continue;const n=Math.ceil((b-a)/4),p=[];for(let k=0;k<=n;k++){const d=lerp(a,b,k/n);p.push({x:I.x+ux*d,z:I.z+uz*d})}addBridge(p,1.6,true)}
 for(const R of RIVERS)for(const t of R.foot||[]){const i=Math.round(t*(R.path.length-1)),c=R.path[i],a=R.path[Math.max(0,i-2)],b=R.path[Math.min(R.path.length-1,i+2)],l=hyp(b.x-a.x,b.z-a.z)||1,nx=-(b.z-a.z)/l,nz=(b.x-a.x)/l;
  const out=s=>{let d=R.hw+R.bank;while(d<18&&(H(c.x+nx*s*d,c.z+nz*s*d)<2||H(c.x+nx*s*d,c.z+nz*s*d)<landH(c.x+nx*s*d,c.z+nz*s*d)-.4))d+=.6;return d*s},d0=out(-1),d1=out(1),p=[];for(let k=0;k<=12;k++){const d=lerp(d0,d1,k/12);p.push({x:c.x+nx*d,z:c.z+nz*d})}addBridge(p,1.5,true)}
}
// the beach landmark: a flattened sandy cove on the north shore, the sea edge running into it
export const BEACH={x:0,z:352,r:22,h:1.05};
function beachH(x,z,h){const d=hyp(x-BEACH.x,z-BEACH.z);if(d>BEACH.r+12)return h;return lerp(h,BEACH.h,1-sstep(BEACH.r,BEACH.r+12,d))}
function baseH(x,z){
 let h=rawH(x,z);
 for(let i=0;i<POIS.length;i++){const p=POIS[i];const dx=x-p.x,dz=z-p.z;if(dx>p.r*1.75||dx<-p.r*1.75||dz>p.r*1.75||dz<-p.r*1.75)continue;
  const d=hyp(dx,dz);const w=sstep(p.r*1.7,p.r*.92,d);if(w>0)h=lerp(h,poiY[i],w);}
 for(const L of LAKES){const d=hyp(x-L.x,z-L.z);const w=sstep(L.r*(L.rim||1.7),L.r*.95,d);if(w>0){const t=Math.min(1,d/L.r);h=lerp(h,L.bed+(1.1-L.bed)*t*t,w);if(L.isle&&d<L.isle*2.2)h=Math.max(h,lerp(L.ih||2.1,-3.4,sstep(L.isle*(L.ih?.7:.55),L.isle*(L.ih?2:2.1),d)))}}
 return h;
}
export function H(x,z){return riverH(x,z,beachH(x,z,baseH(x,z)))}
export function slope(x,z){const e=1.2;return [(H(x+e,z)-H(x-e,z))/(2*e),(H(x,z+e)-H(x,z-e))/(2*e)]}
// v96: Shipwreck Bay on the east coast. Not one of the POIS (those take part in Rift Shifts), but it has a name, a deck you can stand on and good loot.
export const WRECK={n:'Shipwreck Bay',x:352,z:18,y:3,r:24,steps:[]};
function buildWreck(){
 const S=WRECK,y=S.y,solid=(a,b,c,d,e,f)=>addBox(a,b,c,d,e,f,'#7a4a26',false);
 solid(S.x-3.3,y-3,S.z-13.6,S.x+3.3,y+2.42,S.z+9.5);solid(S.x-2,y-3,S.z+9.5,S.x+2,y+2.42,S.z+13);solid(S.x-3.1,y+2.42,S.z-14.4,S.x+3.1,y+3.95,S.z-7.4);   // the deck, the bow and the raised stern
 for(const s of[-1,1])solid(s<0?S.x-4:S.x+3.4,y+1,S.z-13,s<0?S.x-3.4:S.x+4,y+3.1,S.z-2.4),solid(s<0?S.x-4:S.x+3.4,y+1,S.z+1.6,s<0?S.x-3.4:S.x+4,y+3.1,S.z+8);
 solid(S.x-1.2,y+2.42,S.z-7.4,S.x+1.2,y+3.2,S.z-6.4);
 const g=H(S.x-13,S.z-.4),n=11;for(let i=0;i<n;i++){const t=g+(y+2.42-g)*(i+1)/n,x=S.x-13+i*.87;const q=[x,t-.28,S.z-2,x+.9,t,S.z+1.2,0];S.steps.push(q);solid(...q);if(i%4===3)S.steps.push([x+.2,H(x,S.z)-.5,S.z-1.9,x+.5,t-.2,S.z-1.6,1],[x+.2,H(x,S.z)-.5,S.z+.8,x+.5,t-.2,S.z+1.1,1])}
 for(let i=0;i<24;i++){const x=S.x+2+i*1.2,z=S.z+27,q=[x,1.15,z-1.5,x+1.14,1.4,z+1.5,0];S.steps.push(q);solid(...q);if(i%5===2)S.steps.push([x+.4,-6,z-1.45,x+.75,1.9,z-1.1,1],[x+.4,-6,z+1.1,x+.75,1.9,z+1.45,1])}   // a jetty
 const door=[S.x-14.5,S.z-.4],L=(x,z,yy,chest,q)=>lootSpots.push({x,z,y:yy,door,inside:true,chest,q});
 L(S.x,S.z-10.5,y+4,true,2.4);L(S.x+1.8,S.z+6.5,y+2.5,true,2);L(S.x-1.5,S.z+3,y+2.5,false,1.8);L(S.x+1.5,S.z-3,y+2.5,false,1.8);L(S.x+28,S.z+27,1.5,true,1.8);
 lootSpots.push({x:S.x-15,z:S.z+9,y:0,inside:false,chest:true,q:2});
}
// what stands on the small islands: trees or bare rock, a chest on each, a cabin on the bigger green ones, and the drowned village
function isletPlaces(){
 const r=mulberry32(6262);
 for(const I of[...ISLETS,...LAKES.filter(L=>L.ih).map(L=>({x:L.x,z:L.z,r:L.isle*1.35,h:L.ih,k:'green',in:1}))]){
  if(I.k==='town'){[[-24,-8,9,8],[-13,19,9,8],[15,20,10,8],[25,-3,8,9],[11,-23,9,8],[-14,-25,8,8]].forEach(([dx,dz,w,d],i)=>buildings.push(makeBuilding(r,I.x+dx,I.z+dz,w,d,4.4,['e','n','n','w','s','s'][i],{style:'home',color:['#c9785a','#6f9fb8','#d8b46a','#8fae7a','#b88aa8','#c9c2b0'][i],q:1.8,props:2,chest:.9})));
   lootSpots.push({x:I.x,z:I.z,y:0,inside:false,chest:true,q:2.2,isle:true});standSign('DROWNED VILLAGE',I.x+3,I.z+4,.6,11,1.9,'#1f7fa8','#fff');continue}
  const cabin=I.k==='green'&&I.r>=22;if(cabin)buildings.push(makeBuilding(r,I.x,I.z,8,7,3.5,Math.abs(I.x)>Math.abs(I.z)?(I.x>0?'w':'e'):(I.z>0?'n':'s'),{style:'cabin',color:'#9a6a40',q:1.8,props:2,chest:.95}));
  const at=(a,d)=>[I.x+Math.cos(a)*d*I.r,I.z+Math.sin(a)*d*I.r],clear=(x,z,q)=>H(x,z)>1.9&&deckAt(x,z)===null&&!(cabin&&hyp(x-I.x,z-I.z)<8)&&circles.every(c=>hyp(c.x-x,c.z-z)>q);
  {const[x,z]=at(r()*6.283,cabin?.62:.15);lootSpots.push({x,z,y:0,inside:false,chest:true,q:2,isle:true})}
  for(let k=0;k<(I.in?9:I.k==='green'?18:4);k++){const[x,z]=at(r()*6.283,.2+r()*.65);if(!clear(x,z,3.4))continue;const h=H(x,z),sc=.7+r()*.6;const c={x,z,r:.55*sc,y0:h,y1:h+9*sc,tree:true,sc,kind:r()<.6?1:0,pk:'tree',mat:'tree',hp:TREE_HP,maxHp:TREE_HP,idx:treeList.length};treeList.push(c);insertCircle(c);circles.push(c)}
  for(let k=0;k<(I.k==='grey'?12:4);k++){const[x,z]=at(r()*6.283,.3+r()*.7);if(!clear(x,z,2.6)&&H(x,z)>1.9)continue;const h=H(x,z);if(h<-.8||deckAt(x,z)!==null)continue;const sc=.9+r()*1.9;const c={x,z,r:1.1*sc,y0:h-1,y1:h+1.3*sc,rock:true,sc,rot:r()*6,pk:'rock',mat:'rock',hp:rockHp(sc),maxHp:rockHp(sc),idx:rockList.length};rockList.push(c);insertCircle(c);circles.push(c)}
 }}
export function poiAt(x,z){for(const p of POIS)if(hyp(x-p.x,z-p.z)<p.r*1.1)return p;return null}
export const placeAt=(x,z)=>poiAt(x,z)||(hyp(x-WRECK.x,z-WRECK.z)<WRECK.r*1.2?WRECK:null);

// ---- road network (v28) ------------------------------------------------------------------------------------
// Roads are routed with A* over a 6 m height grid and end at a gate on the edge of each district (never in the
// middle of its buildings). Later roads prefer to follow earlier ones, so they merge into real junctions instead
// of running side by side. Each stretch between two junctions is smoothed into a curve. The network is built once,
// at the start of buildMap(), before any building is placed, so buildings and scenery are placed around the roads.
export const ROADS=[];            // [a,b,k]: node ids (see ROAD_NODES) and the index of the stretch
export const ROAD_NODES=[];       // {id,x,z,deg,gate}: gates (district edge) and junctions
const GS=6,GMIN=-ISL-40,GN=Math.ceil((2*ISL+80)/GS);
const GH=new Float32Array(GN*GN);
for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=GMIN+i*GS,z=GMIN+j*GS,r=riverAt(x,z);GH[j*GN+i]=r&&!r.R.raw?landH(x,z):H(x,z)}
const POI_EXT={stadium:12,fort:6,mall:4};
const keepOut=p=>p.r*1.06+(POI_EXT[p.type]||0);   // roads never enter this circle
export const ringR=p=>keepOut(p)+4.5;               // the ring road around a district
const RINGS=false;                                   // true: a full ring road around every district
function heapOps(){
 const hk=[],hv=[];
 const push=(k,v)=>{hk.push(k);hv.push(v);let i=hk.length-1;while(i>0){const p=(i-1)>>1;if(hk[p]<=hk[i])break;[hk[p],hk[i]]=[hk[i],hk[p]];[hv[p],hv[i]]=[hv[i],hv[p]];i=p}};
 const pop=()=>{const v=hv[0];const lk=hk.pop(),lv=hv.pop();if(hk.length){hk[0]=lk;hv[0]=lv;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hk.length&&hk[l]<hk[m])m=l;if(r<hk.length&&hk[r]<hk[m])m=r;if(m===i)break;[hk[m],hk[i]]=[hk[i],hk[m]];[hv[m],hv[i]]=[hv[i],hv[m]];i=m}}return v};
 return {push,pop,size:()=>hk.length};
}
const cellX=i=>GMIN+(i%GN)*GS,cellZ=i=>GMIN+Math.floor(i/GN)*GS;
const cellOfXZ=(x,z)=>Math.round((z-GMIN)/GS)*GN+Math.round((x-GMIN)/GS);
function roadGraph(){   // candidate links: a minimum spanning tree plus each district's two nearest neighbours, shortest first
 const n=POIS.length,E=new Map();
 const d=(a,b)=>hyp(POIS[a].x-POIS[b].x,POIS[a].z-POIS[b].z);
 const add=(a,b,mst)=>{if(a===b)return;const lo=Math.min(a,b),hi=Math.max(a,b);const k=lo*1000+hi;if(!E.has(k))E.set(k,{a:lo,b:hi,mst,len:d(lo,hi)})};
 const used=new Set([0]);
 while(used.size<n){let best=null,bd=1e9;for(const a of used)for(let b=0;b<n;b++){if(used.has(b))continue;const dd=d(a,b);if(dd<bd){bd=dd;best=[a,b]}}used.add(best[1]);add(best[0],best[1],true)}
 for(let a=0;a<n;a++){const near=[...Array(n).keys()].filter(b=>b!==a).sort((x,y)=>d(a,x)-d(a,y)).slice(0,2);for(const b of near)if(d(a,b)<170)add(a,b,false)}
 return [...E.values()].sort((p,q)=>(q.mst-p.mst)||(p.len-q.len));
}
function buildRoadNetwork(){
 ROADS.length=0;ROAD_NODES.length=0;PATH.clear();RD.fill(1e9);
 const N=GN*GN,BLK=new Uint8Array(N),PEN=new Float32Array(N),RC=new Uint8Array(N);   // RC: 1 road cell, 2 beside a road
 for(let c=0;c<N;c++){
  const x=cellX(c),z=cellZ(c),h=GH[c],i=c%GN,j=(c/GN)|0;
  if(h<1.9){BLK[c]=1;continue}
  if(i>0&&j>0&&i<GN-1&&j<GN-1){const s=Math.max(Math.abs(GH[c+1]-h),Math.abs(GH[c-1]-h),Math.abs(GH[c+GN]-h),Math.abs(GH[c-GN]-h))/GS;if(s>.4){BLK[c]=1;continue}}
  let blocked=false;
  for(const L of LAKES)if(hyp(x-L.x,z-L.z)<L.r*1.45+6){blocked=true;break}
  if(!blocked)for(const p of POIS){const d=hyp(x-p.x,z-p.z);if(d<keepOut(p)){blocked=true;break}if(d<keepOut(p)*1.3)PEN[c]=Math.max(PEN[c],(1.3-d/keepOut(p))*3)}
  if(blocked){BLK[c]=1;continue}
  if(h<3.4)PEN[c]+=1.2;if(h>32)PEN[c]+=2;{const r=riverAt(x,z);if(r&&!r.R.raw&&r.d<r.R.hw+r.R.bank+r.R.fade*.6)PEN[c]+=r.d<r.R.hw+r.R.bank?22:9}
 }
 void 0;
 const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],DK=[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
 const sweep=(dx,dy)=>{ // cells a move passes through besides its ends
  if(Math.abs(dx)===1&&Math.abs(dy)===1)return[[dx,0],[0,dy]];
  if(Math.abs(dx)===2)return[[dx/2,0],[dx/2,dy]];return[[0,dy/2],[dx,dy/2]]};
 function route(s,t){
  const g=new Float32Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1),done=new Uint8Array(N);const hp=heapOps();
  const tx=t%GN,ty=(t/GN)|0;
  const hh=i=>{const x=i%GN,y=(i/GN)|0;const dx=Math.abs(x-tx),dy=Math.abs(y-ty);return GS*(Math.max(dx,dy)+(Math.SQRT2-1)*Math.min(dx,dy))*.7};
  g[s]=0;hp.push(hh(s),s);
  while(hp.size()){const c=hp.pop();if(done[c])continue;done[c]=1;if(c===t)break;
   const cx=c%GN,cy=(c/GN)|0,hc=GH[c];
   for(const mv of D8.concat(DK)){const nx=cx+mv[0],ny=cy+mv[1];if(nx<0||ny<0||nx>=GN||ny>=GN)continue;const n=ny*GN+nx;if(done[n])continue;
    if(BLK[n]&&n!==t)continue;
    const sw=(mv[0]!==0&&mv[1]!==0)?sweep(mv[0],mv[1]):null;let okm=true;
    if(sw){let allRoad=true;for(const[ox,oy]of sw){const q=(cy+oy)*GN+cx+ox;if(BLK[q]){okm=false;break}if(RC[q]!==1)allRoad=false}
     if(okm&&RC[c]!==1&&RC[n]!==1){for(const[ox,oy]of sw)if(RC[(cy+oy)*GN+cx+ox]===1){okm=false;break}}   // never cut across another road's cell without joining it
     if(okm&&Math.abs(mv[0])===1&&Math.abs(mv[1])===1&&allRoad&&!(RC[c]===1&&RC[n]===1))okm=false}
    if(!okm)continue;
    const len=hyp(mv[0],mv[1])*GS,hn=GH[n],sl=Math.abs(hn-hc)/len;
    let cost=len*(1+36*Math.max(0,sl-.05))+PEN[n]*len*.5;
    cost*=RC[n]===1?.3:RC[n]===2?3:1;
    // a little extra for turning keeps the road from zig-zagging
    if(prev[c]>=0){const px=c%GN-prev[c]%GN,py=((c/GN)|0)-((prev[c]/GN)|0);const dot=(px*mv[0]+py*mv[1])/(hyp(px,py)*hyp(mv[0],mv[1]));if(dot<.9)cost+=GS*(dot<.5?1.2:.35)}
    const ng=g[c]+cost;if(ng<g[n]){g[n]=ng;prev[n]=c;hp.push(ng+hh(n),n)}}}
  if(s!==t&&prev[t]<0)return null;
  const out=[];for(let c=t;c!==-1;c=prev[c]){out.push(c);if(c===s)break}return out.reverse();
 }
 function markPath(P){
  for(let k=0;k<P.length;k++){const c=P[k];RC[c]=1;
   if(k>0){const a=P[k-1],ax=a%GN,ay=(a/GN)|0,cx=c%GN,cy=(c/GN)|0;const dx=cx-ax,dy=cy-ay;
    if(Math.abs(dx)+Math.abs(dy)>2||(Math.abs(dx)===2||Math.abs(dy)===2)){ // knight move: mark the cell nearest the line
     const mx=Math.abs(dx)===2?ax+dx/2:ax+(Math.abs(dx)?dx:0),my=Math.abs(dy)===2?ay+dy/2:ay+(Math.abs(dy)?dy:0);RC[my*GN+mx]=1}}}
  for(const c of P){const cx=c%GN,cy=(c/GN)|0;for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const q=(cy+oy)*GN+cx+ox;if(q>=0&&q<N&&RC[q]===0)RC[q]=2}}
 }
 // every district gets a ring road just outside its keep-out circle; links then join the rings, so the roads wrap around
 // the districts instead of running through them. Where a ring would cross water, a steep slope or another district it is left open.
 const owner=new Int16Array(N).fill(-1);
 for(let c=0;c<N;c++){if(!BLK[c])continue;const x=cellX(c),z=cellZ(c);for(let k=0;k<POIS.length;k++)if(hyp(x-POIS[k].x,z-POIS[k].z)<keepOut(POIS[k])){owner[c]=k;break}}
 // Links are routed from a gate on one district's edge to a gate on the next one. Where a district has two or more gates,
 // a short arc of road along its edge joins them, so a road that comes in on one side carries on round the district's edge
 // and leaves on the other side, like a bypass, instead of ending in a field.
 const ringSeq=POIS.map(()=>[]);const gateIdx=POIS.map(()=>[]);const paths=[];
 POIS.forEach((p,pi)=>{
  const R=ringR(p),steps=Math.max(24,Math.ceil(2*Math.PI*R/2.4));const seq=ringSeq[pi];
  for(let k=0;k<steps;k++){const a=k/steps*6.2832;const c=cellOfXZ(p.x+Math.cos(a)*R,p.z+Math.sin(a)*R);
   const ok=c>=0&&c<N&&(!BLK[c]||owner[c]===pi||(owner[c]<0&&GH[c]>=1.9));
   if(!ok){if(seq.length&&seq[seq.length-1]!==-1)seq.push(-1);continue}
   if(seq.length&&seq[seq.length-1]===c)continue;
   if(seq.length&&seq[seq.length-1]>=0){const q=seq[seq.length-1];if(Math.abs(q%GN-c%GN)>1||Math.abs(((q/GN)|0)-((c/GN)|0))>1)seq.push(-1)}
   seq.push(c);BLK[c]=0}
 });
 const gateAt=(pi,tx,tz)=>{ // index in the ring of the cell nearest to (tx,tz); reuses a gate that is already close
  const seq=ringSeq[pi];let best=-1,bd=1e9;
  for(let k=0;k<seq.length;k++){const c=seq[k];if(c<0)continue;const d=(cellX(c)-tx)**2+(cellZ(c)-tz)**2;if(d<bd){bd=d;best=k}}
  if(best<0)return -1;
  for(const g of gateIdx[pi]){const c1=seq[g],c2=seq[best];if(Math.hypot(cellX(c1)-cellX(c2),cellZ(c1)-cellZ(c2))<20)return g}
  gateIdx[pi].push(best);return best};
 for(const e of roadGraph()){
  const A=POIS[e.a],B=POIS[e.b];
  const gi=gateAt(e.a,B.x,B.z),gj=gateAt(e.b,A.x,A.z);if(gi<0||gj<0){if(globalThis.__dbg)console.log('no gate',A.n,B.n,gi,gj);continue}
  const s=ringSeq[e.a][gi],t=ringSeq[e.b][gj];if(s===t)continue;
  const P=route(s,t);if(!P||P.length<2){if(globalThis.__dbg)console.log('no route',A.n,B.n,e.mst);continue}
  if(!e.mst&&P.every(c=>RC[c]===1))continue;   // it would only follow roads that are already there
  markPath(P);paths.push(P);if(globalThis.__dbg)console.log('link',A.n,B.n,P.length);
 }
 POIS.forEach((p,pi)=>{
  const seq=ringSeq[pi],G=gateIdx[pi].slice();if(G.length<2)return;const n=seq.length;
  const ang=g=>Math.atan2(cellZ(seq[g])-p.z,cellX(seq[g])-p.x);
  G.sort((x,y)=>ang(x)-ang(y));
  const pairs=[];
  if(G.length===2)pairs.push([G[0],G[1]]);
  else{let gap=-1,gk=0;for(let k=0;k<G.length;k++){const a0=ang(G[k]),a1=ang(G[(k+1)%G.length])+(k===G.length-1?6.2832:0);if(a1-a0>gap){gap=a1-a0;gk=k}}
   for(let k=0;k<G.length;k++)if(k!==gk)pairs.push([G[k],G[(k+1)%G.length]])}
  for(const[g0,g1]of pairs){
   const walk=dir=>{const out=[seq[g0]];let k=g0;while(k!==g1){k=(k+dir+n)%n;if(seq[k]<0)return null;out.push(seq[k]);if(out.length>n)return null}return out};
   const f=walk(1),b=walk(-1);let arc=f&&b?(f.length<=b.length?f:b):(f||b);
   if(arc&&arc.length>1){markPath(arc);paths.push(arc)}}
 });
 // ---- cell graph -> junctions and stretches
 const adj=new Map();const link=(a,b)=>{if(a===b)return;if(!adj.has(a))adj.set(a,new Set());if(!adj.has(b))adj.set(b,new Set());adj.get(a).add(b);adj.get(b).add(a)};
 for(const P of paths)for(let k=1;k<P.length;k++)link(P[k-1],P[k]);
 const isNode=c=>adj.get(c).size!==2;
 const nodeId=new Map();const nodeOf=c=>{let id=nodeId.get(c);if(id===undefined){id=ROAD_NODES.length;nodeId.set(c,id);ROAD_NODES.push({id,x:cellX(c),z:cellZ(c),deg:adj.get(c).size,gate:false})}return id};
 const seen=new Set();const ek=(a,b)=>a<b?a*N+b:b*N+a;
 const chains=[];
 for(const [c0,nb] of adj){if(!isNode(c0))continue;
  for(const n0 of nb){if(seen.has(ek(c0,n0)))continue;
   const cells=[c0];let prevC=c0,cur=n0;seen.add(ek(c0,n0));
   while(true){cells.push(cur);if(isNode(cur))break;let nx=-1;for(const q of adj.get(cur))if(q!==prevC){nx=q;break}if(nx<0)break;seen.add(ek(cur,nx));prevC=cur;cur=nx}
   chains.push(cells)}}
 const resample=(pts,step)=>{const out=[pts[0]];let acc=0;for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i];let L=hyp(b.x-a.x,b.z-a.z);let t=0;while(L-t>=step-acc){t+=step-acc;acc=0;out.push({x:a.x+(b.x-a.x)*t/L,z:a.z+(b.z-a.z)*t/L})}acc+=L-t}
  const last=pts[pts.length-1],lo=out[out.length-1];if(hyp(last.x-lo.x,last.z-lo.z)>.5)out.push({x:last.x,z:last.z});else out[out.length-1]={x:last.x,z:last.z};return out};
 const smooth=(P,passes)=>{for(let k=0;k<passes;k++){const Q=P.map(p=>({...p}));for(let i=1;i<P.length-1;i++)Q[i]={x:(P[i-1].x+2*P[i].x+P[i+1].x)/4,z:(P[i-1].z+2*P[i].z+P[i+1].z)/4};P=Q}return P};
 chains.forEach((cells,k)=>{
  let pts=cells.map(c=>({x:cellX(c),z:cellZ(c)}));
  pts=resample(pts,GS*.8);pts=smooth(pts,12);pts=resample(pts,2.4);
  const a=nodeOf(cells[0]),b=nodeOf(cells[cells.length-1]);
  const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+hyp(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));
  const idx=ROADS.length;ROADS.push([a,b,idx]);PATH.set(idx,{pts,cum,len:cum[cum.length-1],a,b});
 });
 // distance field to the nearest road, 2 m cells, out to 24 m
 const mark=(x,z)=>{const ci=Math.round((x-RMIN)/RSTEP),cj=Math.round((z-RMIN)/RSTEP),R=12;
  for(let j=cj-R;j<=cj+R;j++)for(let i=ci-R;i<=ci+R;i++){if(i<0||j<0||i>=RN||j>=RN)continue;const cx=RMIN+i*RSTEP,cz=RMIN+j*RSTEP,d=hyp(cx-x,cz-z);const q=j*RN+i;if(d<RD[q])RD[q]=d}};
 for(const P of PATH.values())for(let i=1;i<P.pts.length;i++){const a=P.pts[i-1],b=P.pts[i];const n=Math.max(1,Math.ceil(hyp(b.x-a.x,b.z-a.z)));for(let k=0;k<=n;k++)mark(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n)}
}
const PATH=new Map();   // stretch index -> {pts, cum, len, a, b}
const RSTEP=2,RMIN=-ISL-40,RN=Math.ceil((2*ISL+80)/RSTEP);
const RD=new Float32Array(RN*RN).fill(1e9);
// point on stretch i of the network at t (0..1): arc length along the smoothed polyline, with the unit direction of travel
export function roadPointAt(i,t){
 const P=PATH.get(i);if(!P)return{x:0,z:0,dx:0,dz:1};
 const s=clamp(t,0,1)*P.len;let k=1;while(k<P.cum.length-1&&P.cum[k]<s)k++;
 const p0=P.pts[k-1],p1=P.pts[k],seg=(P.cum[k]-P.cum[k-1])||1;const f=clamp((s-P.cum[k-1])/seg,0,1);
 const dx=p1.x-p0.x,dz=p1.z-p0.z,l=hyp(dx,dz)||1;
 return{x:p0.x+dx*f,z:p0.z+dz*f,dx:dx/l,dz:dz/l};
}
export function roadPoint(a,b,t){for(const r of ROADS){if(r[0]===a&&r[1]===b)return roadPointAt(r[2],t);if(r[0]===b&&r[1]===a){const p=roadPointAt(r[2],1-t);return{x:p.x,z:p.z,dx:-p.dx,dz:-p.dz}}}return{x:0,z:0,dx:0,dz:1}}
export function roadDist(x,z){
 const fx=(x-RMIN)/RSTEP-.5,fz=(z-RMIN)/RSTEP-.5;
 if(fx<0||fz<0||fx>=RN-1||fz>=RN-1)return 1e9;
 const i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;
 const a=RD[j*RN+i],b=RD[j*RN+i+1],c=RD[(j+1)*RN+i],d=RD[(j+1)*RN+i+1];
 return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
// unit vector from (x, z) towards the nearest road (null if none within 26 m)
export function roadToward(x,z){
 const d0=roadDist(x,z);if(d0>26)return null;
 const gx=roadDist(x+2,z)-roadDist(x-2,z),gz=roadDist(x,z+2)-roadDist(x,z-2);const l=hyp(gx,gz);if(l<.01)return null;return[-gx/l,-gz/l,d0];
}
// the car park bays (x, z, yaw) that cars spawn in; filled by the district builders
export const parking=[];

export const boxes=[],circles=[],lootSpots=[],boxVis=[];
const CELL=16;let grid=new Map();let stamp=0;
const gk=(ix,iz)=>ix*8192+iz;
function gadd(ix,iz,o){const k=gk(ix,iz);let a=grid.get(k);if(!a){a=[];grid.set(k,a)}a.push(o)}
function insertBox(b){const x0=Math.floor(b.x0/CELL),x1=Math.floor(b.x1/CELL),z0=Math.floor(b.z0/CELL),z1=Math.floor(b.z1/CELL);for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++)gadd(i,j,b)}
function insertCircle(c){const x0=Math.floor((c.x-c.r)/CELL),x1=Math.floor((c.x+c.r)/CELL),z0=Math.floor((c.z-c.r)/CELL),z1=Math.floor((c.z+c.r)/CELL);for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++)gadd(i,j,c)}
// Boss Rush plays far above the island, in a closed room. While it does, only the few solids of that room are looked at, not the hundreds of houses and trees below it
let solo=null;export const soloOn=L=>{solo=L},soloOff=L=>{if(solo===L)solo=null};
export function query(x,z,r,out){out.length=0;if(solo){for(let i=0;i<solo.length;i++)if(!solo[i].gone)out.push(solo[i]);return out}stamp++;const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),z0=Math.floor((z-r)/CELL),z1=Math.floor((z+r)/CELL);
 for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const a=grid.get(gk(i,j));if(!a)continue;for(let k=0;k<a.length;k++){const o=a[k];if(o._q!==stamp){o._q=stamp;if(!o.gone)out.push(o)}}}return out}
// v68: like query(), but it returns the world as it was at the start of the match: destroyed things are included, player-built pieces and rift solids are not.
// The Time Rift layout of a zone (zone builder, chests) uses it so every machine, host or client, lays a zone out the same way at any time.
export function queryStatic(x,z,r,out){out.length=0;stamp++;const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),z0=Math.floor((z-r)/CELL),z1=Math.floor((z+r)/CELL);
 for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const a=grid.get(gk(i,j));if(!a)continue;for(let k=0;k<a.length;k++){const o=a[k];if(o._q!==stamp){o._q=stamp;if(!o.rift&&!o.piece)out.push(o)}}}return out}
// Destructible parts: every box added while `partMat` is set (building walls, roofs, props, boulders) gets hp.
// Thin ground slabs (floors, paving) are shorter than .2 m and are never destructible.
export const wparts=[];let partMat=null;
let partK=-1,CUR='';            // v97: the surface pattern of the boxes being made (-1 = choose by material), and the type of place being built
export const hooks={hide:null,restore:null};   // dress.js: details that sit on a wall go when the wall goes
const autoK=(m,h)=>h<.2?0:CUR==='fort'||CUR==='ruins'?K.block:m==='wood'?K.board:m==='metal'?K.rib:m==='stone'?K.panel:0;
const poiMat=t=>(t==='city'||t==='fort'||t==='diner'||t==='apartments'||t==='tower'||t==='hotel'||t==='mall'||t==='stadium'||t==='ruins')?'stone':(t==='base'||t==='warehouse')?'metal':'wood';
export let boxInst=null; // v69: {groups,where,all}: the visible static boxes split into map cells (so each cell can be culled), with the original index mapped to its cell
function addBox(x0,y0,z0,x1,y1,z1,color,vis=true){
 const b={x0,y0,z0,x1,y1,z1,c:color,circ:false,k:partK>=0?partK:autoK(partMat,y1-y0)};
 if(partMat&&y1-y0>=.2){b.pk='box';b.mat=partMat;b.hp=MATS[partMat].hp;b.maxHp=b.hp;b.wi=wparts.length;wparts.push(b)}
 boxes.push(b);insertBox(b);if(vis){b.vi=boxVis.length;boxVis.push(b)}return b}
const OPEN=[];   // v96: doors and windows of the building being made (dress.js frames them)
function wallX(x0,x1,z,y0,H_,openings,color,th=.4){ // wall along x at z (thickness th)
 openings=openings.slice().sort((a,b)=>a.s-b.s);let cur=x0;if(th===.4)for(const o of openings)OPEN.push({ax:'x',at:z,s:o.s,e:o.e,y0:y0+o.y0,y1:y0+o.y1,door:o.y0===0});
 for(const o of openings){if(o.s>cur)addBox(cur,y0,z-th/2,o.s,y0+H_,z+th/2,color);if(o.y0>0)addBox(o.s,y0,z-th/2,o.e,y0+o.y0,z+th/2,color);if(o.y1<H_)addBox(o.s,y0+o.y1,z-th/2,o.e,y0+H_,z+th/2,color);cur=o.e}
 if(cur<x1)addBox(cur,y0,z-th/2,x1,y0+H_,z+th/2,color)}
function wallZ(z0,z1,x,y0,H_,openings,color,th=.4){
 openings=openings.slice().sort((a,b)=>a.s-b.s);let cur=z0;if(th===.4)for(const o of openings)OPEN.push({ax:'z',at:x,s:o.s,e:o.e,y0:y0+o.y0,y1:y0+o.y1,door:o.y0===0});
 for(const o of openings){if(o.s>cur)addBox(x-th/2,y0,cur,x+th/2,y0+H_,o.s,color);if(o.y0>0)addBox(x-th/2,y0,o.s,x+th/2,y0+o.y0,o.e,color);if(o.y1<H_)addBox(x-th/2,y0+o.y1,o.s,x+th/2,y0+H_,o.e,color);cur=o.e}
 if(cur<z1)addBox(x-th/2,y0,cur,x+th/2,y0+H_,z1,color)}
const PAL={wall:['#e8d9b8','#d9c7a0','#cfd8dc','#e6b8a2','#b8c9a8','#d8c0d0','#c9b79c','#aebfd0'],roof:['#8a4b3a','#5b6b7a','#7a5b3a','#4f5f4f','#6a4a5a'],conc:['#9aa0a6','#8b9096','#a7adb3']};
// ---- collapsible buildings (v28): every house, block and tower is held up by support pillars. Break all of them and
// the whole building comes down. BLD[id] = {id, parts:[every box of the building], supports:[the pillars], ...}
export const BLD=[];
const SUP_HP={wood:110,stone:200,metal:300};
function addFixed(x0,y0,z0,x1,y1,z1,c){const pm=partMat;partMat=null;try{return addBox(x0,y0,z0,x1,y1,z1,c)}finally{partMat=pm}}
function registerBuilding(b,p0,x0,z0,x1,z1,y0,top,wallColor){
 // a plinth down to the lowest corner so a house on a slope never floats
 let mn=1e9;for(const[sx,sz]of[[x0,z0],[x1,z0],[x0,z1],[x1,z1],[(x0+x1)/2,(z0+z1)/2]])mn=Math.min(mn,H(sx,sz));
 if(y0-mn>.05){partK=K.block;addFixed(x0-.22,mn-.5,z0-.22,x1+.22,y0+.05,z1+.22,'#8d877c');partK=-1}
 const dark=partMat==='wood'?'#5a3d22':partMat==='metal'?'#4d5560':'#6c6f74';
 const pts=[[x0,z0],[x1,z0],[x0,z1],[x1,z1]];
 for(const f of[1/3,2/3]){if(x1-x0>16)pts.push([x0+(x1-x0)*f,z0],[x0+(x1-x0)*f,z1]);if(z1-z0>16)pts.push([x0,z0+(z1-z0)*f],[x1,z0+(z1-z0)*f])}
 b.supports=[];
 for(const[px,pz]of pts){const ps=b.kind?.5:.34;partK=b.kind?K.panel:K.grain;const q=addBox(px-ps,y0,pz-ps,px+ps,top-(b.roof?.35:0),pz+ps,b.post||dark);partK=-1;
  if(q.hp!==undefined){q.hp=q.maxHp=SUP_HP[q.mat]||150}q.sup=true;q.bid=BLD.length;b.supports.push(q)}
 b.id=BLD.length;b.parts=boxes.slice(p0);b.collapsed=false;b.supLeft=b.supports.length;b.top=top;
 b.x0=x0;b.x1=x1;b.z0=z0;b.z1=z1;b.open=OPEN.splice(0);
 for(const q of b.parts)q.bid=b.id;
 BLD.push(b);return b}
// v97: a building with rooms. `rng` is the map's own random stream (its calls are kept as they were, so the map layout did not move); `r` is the house's own.
const PAPER=['#f3e6cf','#dfe9e2','#e9dcea','#d9e6f0','#f2dcd2','#eee8d8'],BRICK=['#b5654a','#a85842','#c27a58','#9c6a58'];
const ROOMS={
 living:['sofa','tv','coffee','shelf','plant','lamp','chair','fire'],kitchen:['counter','stove','fridge','cabinet','dining','washer'],bed:['bed','night','robe','desk','dresser','plant'],bath:['tub','toilet','basin'],
 cabin:['fire','bed','chair','table','shelf','dresser'],store:['till','rack','rack','aisle','freezer','rack','bins','rack','plant'],diner:['booth','booth','till','booth','stove','fridge','arcade','counter','booth','boothm','boothm','boothm','boothm','plant','arcade','boothm'],
 warehouse:['palletm','pallet','pallet','palletm','pallet','lift','stack','crates','palletm','pallet','barrels','bench','stack','crates','barrelm','pallet','barrels'],base:['table','radio','lockers','bunk','desk','table','stack','bench','barrels','bunk','lockers','crates','barrelm','stack'],barrack:['bunk','bunk','lockers','bunk','desk'],
 barn:['tractor','hay','hay','stall','stall','hay','bench','barrels','hay','stall'],church:['altar','pew','pew','pew','pew','pew','pew']};
const LAMP={warehouse:'c',base:'c'};
function styleFor(r,w,d,opts){
 if(opts.style)return opts.style;const t=CUR;if(t==='farm')return w>15?'barn':'home';if(t==='cabins')return'cabin';if(t==='warehouse')return'warehouse';if(t==='base')return r()<.5?'base':'barrack';if(t==='fort')return w>12?'base':'barrack';if(t==='diner')return w>15?'diner':'store';if(t==='gas'||t==='city')return'store';if(t==='town')return r()<.3?'store':'home';return'home'}
// cut a room in two with a wall that has a wide doorway. ops: the doors and windows on its four sides, so the new wall never ends in one
function splitRoom(R,r,y,h,c,min=3.1,force){
 const W_=R.x1-R.x0,D_=R.z1-R.z0,alongZ=force||W_>=D_,len=alongZ?W_:D_,cross=alongZ?D_:W_;if(len<min*2+.2||cross<2.7)return null;
 const A=alongZ?R.x0:R.z0,sides=alongZ?['n','s']:['w','e'];
 for(let t=0;t<30;t++){const p=A+Math.max(min,Math.min(len-min,len*(.36+r()*.28)));
  if(R.ops.some(o=>sides.includes(o.dir)&&p>o.s-(o.door?.3:.2)&&p<o.e+(o.door?.3:.2)))continue;
  if(R.keep.some(k=>Math.abs((alongZ?k[0]:k[1])-p)<k[2]*.8))continue;
  const c0=alongZ?R.z0:R.x0,g=Math.min(c0+cross-2.05,Math.max(c0+.15,Math.floor(c0+.45+r()*(cross-2.8))-.05)),gap={s:g,e:g+1.9,y0:0,y1:2.45};partK=0;
  if(alongZ)wallZ(R.z0,R.z1,p,y,h,[gap],c,.16);else wallX(R.x0,R.x1,p,y,h,[gap],c,.16);partK=-1;
  const mk=(lo)=>{const q=alongZ?{x0:lo?R.x0:p+.08,x1:lo?p-.08:R.x1,z0:R.z0,z1:R.z1}:{x0:R.x0,x1:R.x1,z0:lo?R.z0:p+.08,z1:lo?p-.08:R.z1};q.y=R.y;q.h=R.h;const nd=alongZ?(lo?'e':'w'):(lo?'s':'n');
   q.ops=R.ops.filter(o=>o.dir!==nd&&(o.dir===(alongZ?(lo?'w':'e'):(lo?'n':'s'))||(sides.includes(o.dir)&&(lo?o.s<p:o.e>p)))).concat([{dir:nd,s:gap.s,e:gap.e,door:true}]);
   const m=[alongZ?p:(gap.s+gap.e)/2,alongZ?(gap.s+gap.e)/2:p,1.2];q.keep=R.keep.filter(k=>k[0]>q.x0-.5&&k[0]<q.x1+.5&&k[1]>q.z0-.5&&k[1]<q.z1+.5).concat([m]);return q};
  // a frame round the doorway
  for(const e of[gap.s,gap.e])deco('b',alongZ?p:e,y+1.22,alongZ?e:p,alongZ?.24:.1,2.45,alongZ?.1:.24,'#fbf7ee',{bid:BLD.length,near:true});deco('b',alongZ?p:(gap.s+gap.e)/2,y+2.5,alongZ?(gap.s+gap.e)/2:p,alongZ?.24:2.1,.12,alongZ?2.1:.24,'#fbf7ee',{bid:BLD.length,near:true});
  return[mk(true),mk(false)]}
 return null}
const furnApi=()=>({bid:BLD.length,solid:(a,b,c,d,e,f,m)=>{const pm=partMat;partMat=m;try{const q=addBox(a,b,c,d,e,f,m==='metal'?'#8e99a8':m==='stone'?'#d9d4c8':'#a06a3c',false);q.furn=true;return q}finally{partMat=pm}}});
const winList=ops=>ops.filter(o=>!o.door);
function furnish(R,kind,r,o){const api=furnApi(),list=o.list||ROOMS[kind];fillRoom(api,R,list,R.keep,winList(R.ops),r);trimRoom(api,Object.assign(R,{doors:R.ops.filter(q=>q.door)}),{floor:o.floor,fk:o.fk,rug:o.rug,art:o.art,lamp:o.lamp},winList(R.ops),r)}
// paint the inside of the outer walls (each strip belongs to its piece of wall, so it breaks with it)
function lineWalls(p0,wc,x0,z0,x1,z1,paper,pk,wain,wk){const B={bid:BLD.length,near:true};for(let i=p0;i<boxes.length;i++){const b=boxes[i];if(b.c!==wc||b.vi===undefined||b.furn)continue;const X=Math.abs(b.z1-b.z0-.4)<.01&&(Math.abs((b.z0+b.z1)/2-z0)<.01||Math.abs((b.z0+b.z1)/2-z1)<.01),Z=!X&&Math.abs(b.x1-b.x0-.4)<.01;if(!X&&!Z)continue;
 const n=X?((b.z0+b.z1)/2<(z0+z1)/2?1:-1):((b.x0+b.x1)/2<(x0+x1)/2?1:-1),a0=X?Math.max(b.x0,x0+.2):Math.max(b.z0,z0+.2),a1=X?Math.min(b.x1,x1-.2):Math.min(b.z1,z1-.2);if(a1-a0<.05)continue;const at=(X?(b.z0+b.z1)/2:(b.x0+b.x1)/2)+n*.215,m=(a0+a1)/2,put=(ya,yb,c,k,t)=>{if(yb-ya<.04)return;deco('b',X?m:at,(ya+yb)/2,X?at:m,X?a1-a0:t,yb-ya,X?t:a1-a0,c,{...B,k,own:b})};
 const base=Math.floor((b.y0-lineWalls.y+.1)/lineWalls.fh)*lineWalls.fh+lineWalls.y,wy=base+.95;if(wain){put(b.y0,Math.min(b.y1,wy),wain,wk,.05);put(Math.max(b.y0,wy),b.y1,paper,pk,.03)}else put(b.y0,b.y1,paper,pk,.03)}}
// a pitched roof you can walk up: fixed steps you do not see, under two tiled slopes
function pitchRoof(x0,z0,x1,z1,y,rise,o){
 const W_=x1-x0,D_=z1-z0,alongX=W_>=D_,S=(alongX?D_:W_)/2,ov=o.ov===undefined?.55:o.ov,cx=(x0+x1)/2,cz=(z0+z1)/2,L=(alongX?W_:D_)/2+ov,n=Math.ceil(rise/.5),bid=BLD.length;
 for(let k=0;k<n;k++){const q=(S+ov)*(1-(k+.55)/n),a=addFixedV(alongX?cx-L:cx-q,y+rise*k/n,alongX?cz-q:cz-L,alongX?cx+L:cx+q,y+rise*(k+1)/n,alongX?cz+q:cz+L);a.hid=true}
 const an=Math.atan2(rise,S+ov),len=hyp(rise,S+ov)+.1;
 for(const s of[-1,1]){const e={k:o.k===undefined?K.shingle:o.k,bid,ry:alongX?0:Math.PI/2};deco('b',alongX?cx:cx+s*(S+ov)/2,y+rise/2+.06,alongX?cz+s*(S+ov)/2:cz,L*2,.16,len,o.c,{...e,rx:s*an});
  deco('b',alongX?cx:cx+s*(S+ov),y-.02,alongX?cz+s*(S+ov):cz,alongX?L*2:.12,.24,alongX?.12:L*2,o.trim,{bid});                                  // gutters
  for(const t of[-1,1])deco('b',alongX?cx+t*L:cx+s*(S+ov)/2,y+rise/2-.04,alongX?cz+s*(S+ov)/2:cz+t*L,.1,.3,len,o.trim,{bid,ry:alongX?0:Math.PI/2,rx:s*an});  // edge boards
  deco('p',alongX?cx+s*(W_/2+.05):cx,y,alongX?cz:cz+s*(D_/2+.05),S*2+.1,rise*(S/(S+ov)),.26,o.wall,{k:o.wk,bid,ry:alongX?Math.PI/2:0});
  if(S>3.4)deco('c',alongX?cx+s*(W_/2+.17):cx,y+rise*.36,alongX?cz:cz+s*(D_/2+.17),.9,.1,.9,o.trim,{bid,rx:alongX?0:Math.PI/2,rz:alongX?Math.PI/2:0}),deco('c',alongX?cx+s*(W_/2+.2):cx,y+rise*.36,alongX?cz:cz+s*(D_/2+.2),.68,.1,.68,'#8fd0ea',{bid,k:K.glass,rx:alongX?0:Math.PI/2,rz:alongX?Math.PI/2:0})}
 deco('b',cx,y+rise+.1,cz,alongX?L*2+.1:.34,.14,alongX?.34:L*2+.1,o.ridge||o.trim,{bid})}
function addFixedV(x0,y0,z0,x1,y1,z1){const pm=partMat;partMat=null;try{return addBox(x0,y0,z0,x1,y1,z1,'#8a6a50',false)}finally{partMat=pm}}
function makeBuilding(rng,cx,cz,w,d,h,doorSide,opts={}){
 const p0=boxes.length,r=mulberry32((Math.round(cx*37)*7919+Math.round(cz*41)*104729+977)>>>0||5);
 const y0=H(cx,cz),wc0=opts.color||PAL.wall[Math.floor(rng()*PAL.wall.length)],rc=PAL.roof[Math.floor(rng()*PAL.roof.length)];
 const x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2,th=.4,style=styleFor(r,w,d,opts),home=style==='home';
 const two=home&&w>=8.6&&d>=7.8&&(h>6||(w*d>84&&r()<.5));if(home&&!two)h=Math.min(h,3.6);if(style==='store')h=Math.min(h,4.2);
 const F1=3.3;if(two)h=F1*2;
 const brick=home&&!opts.color&&r()<.38,wc=brick?BRICK[(r()*4)|0]:wc0,wk=brick?K.brick:style==='cabin'?K.log:style==='warehouse'||style==='base'||style==='barrack'?K.rib:style==='church'||style==='diner'?K.board:style==='store'?(r()<.5?K.brick:K.board):style==='barn'?K.board:r()<.8?K.board:0;
 const door=(len,c)=>({s:c-.95,e:c+.95,y0:0,y1:2.7});
 const win=(c)=>({s:c-.8,e:c+.8,y0:1,y1:2.3});
 const sides={n:[],s:[],e:[],w:[]};
 const dc={n:cx,s:cx,e:cz,w:cz};
 sides[doorSide].push(style==='barn'?{s:dc[doorSide]-1.7,e:dc[doorSide]+1.7,y0:0,y1:3.7}:door(0,dc[doorSide]));
 for(const k of ['n','s','e','w']){const len=(k==='n'||k==='s')?w:d;const c=dc[k];if(k!==doorSide){if(len>9&&rng()<.9){sides[k].push(win(c-len*(home?.31:.22)));sides[k].push(win(c+len*(home?.31:.22)))}else if(rng()<.6)sides[k].push(win(c))}else if(len>12){sides[k].push(win(c-len*.3));sides[k].push(win(c+len*.3))}}
 const walls=(S,y,hh)=>{partK=wk;wallX(x0,x1,z0,y,hh,S.n,wc,th);wallX(x0,x1,z1,y,hh,S.s,wc,th);wallZ(z0,z1,x0,y,hh,S.w,wc,th);wallZ(z0,z1,x1,y,hh,S.e,wc,th);partK=-1};
 walls(sides,y0,two?F1:h);let up=null;
 if(two){up={n:[],s:[],e:[],w:[]};for(const k of['n','s','e','w']){const len=k==='n'||k==='s'?w:d,c=dc[k];for(const o of len>9?[-len*.31,len*.31]:[0])up[k].push(win(c+o))}walls(up,y0+F1,F1)}
 const gable=home||style==='cabin'||style==='barn'||style==='church'||style==='warehouse',short=Math.min(w,d),rise=style==='church'?short*.62:style==='barn'?short*.36:style==='warehouse'?1.4:Math.max(1.7,Math.min(3.1,short*.3)),top=y0+h;
 partK=0;addBox(x0-.3,top,z0-.3,x1+.3,top+.35,z1+.3,gable?'#efe8d8':rc);
 addBox(x0,y0,z0,x1,y0+.08,z1,'#7b7468',true);partK=-1;
 if(gable)pitchRoof(x0,z0,x1,z1,top+.2,rise,{c:style==='warehouse'?'#8794a3':style==='barn'?'#6a4438':rc,k:style==='warehouse'?K.rib:K.shingle,trim:style==='warehouse'?'#5a6573':'#f4efe2',wall:wc,wk,ov:style==='cabin'?.75:.55});
 else{const e=[[cx,z0-.2,w+.8,.3],[cx,z1+.2,w+.8,.3],[x0-.2,cz,.3,d+.8],[x1+.2,cz,.3,d+.8]];deco('b',cx,top-.02,cz,w-.4,.03,d-.4,'#efe9dc',{bid:BLD.length,near:true});for(const[x,z,a,b]of e)deco('b',x,top+.55,z,a,.7,b,style==='base'||style==='barrack'?'#6b7684':wc,{k:wk,bid:BLD.length});for(const[x,z,a,b]of e)deco('b',x,top+.93,z,a+.1,.1,b+.12,'#e9e4d8',{bid:BLD.length})}
 // (the old loose boxes are gone, but their random numbers are still drawn)
 const np=Math.floor(rng()*3)+(opts.props||0);for(let i=0;i<np;i++){rng();rng();rng()}
 // ---- inside
 const ops=S=>Object.keys(S).flatMap(k=>S[k].map(o=>({dir:k,s:o.s,e:o.e,door:o.y0===0}))),I=.23,dx=doorSide==='w'?x0:doorSide==='e'?x1:cx,dz=doorSide==='n'?z0:doorSide==='s'?z1:cz;
 const G={x0:x0+I,x1:x1-I,z0:z0+I,z1:z1-I,y:y0+.08,h:(two?F1:h)-.1,ops:ops(sides),keep:[[dx,dz,style==='barn'?2.1:1.35]]};
 // the corner posts stand in the room
 const posts=q=>{q.placed=[];for(const x of[x0,x1])for(const z of[z0,z1])q.placed.push([x-.36,z-.36,x+.36,z+.36,1]);if(w>16)for(const f of[1/3,2/3])for(const z of[z0,z1])q.placed.push([x0+w*f-.36,z-.36,x0+w*f+.36,z+.36,1]);if(d>16)for(const f of[1/3,2/3])for(const x of[x0,x1])q.placed.push([x-.36,z0+d*f-.36,x+.36,z0+d*f+.36,1]);return q};
 const paper=PAPER[(r()*PAPER.length)|0],pw=home?'#f8f3e8':paper,wood=['#b98a55','#a87546','#c79a66','#8f6640'][(r()*4)|0],rug=['#c8553d','#3d7ea6','#4a9a6b','#8a6bbf'][(r()*4)|0];
 if(two){                                                          // stairs along the wall opposite the door side, then the upper floor round the stairwell
  const E=doorSide==='w',sx0=E?x1-1.62:x0+.24,sx1=sx0+1.38,zs=z0+1.35,run=.5,ris=(F1-.08)/8;
  partK=K.grain;for(let i=0;i<8;i++)addBox(sx0,y0+.08+i*ris-(i?.1:0),zs+i*run,sx1,y0+.08+(i+1)*ris,zs+(i+1)*run,'#a9744a');
  partK=K.plank;const fy=y0+F1,fl=(a,b,c,e)=>addBox(a,fy-.16,b,c,fy,e,wood);const hx0=E?sx0-.04:x0,hx1=E?x1:sx1+.04;
  if(E)fl(x0,z0,hx0,z1);else fl(hx1,z0,x1,z1);fl(hx0,z0,hx1,zs);fl(hx0,zs+8*run,hx1,z1);partK=-1;
  const rx=E?hx0-.05:hx1+.05;for(let i=0;i<=8;i++)deco('b',rx,fy+.45,zs+i*run,.07,.9,.07,'#fbf7ee',{bid:BLD.length,near:true});deco('b',rx,fy+.92,zs+4*run,.1,.07,8*run+.1,'#7a4a2a',{bid:BLD.length,near:true});
  G.placed=[];const sk=[[ (sx0+sx1)/2,zs-.5,.75],[(sx0+sx1)/2,zs+8*run+.6,.0]];G.keep.push(sk[0]);
  const U={x0:x0+I,x1:x1-I,z0:z0+I,z1:z1-I,y:fy,h:F1-.1,ops:ops(up),keep:[[(sx0+sx1)/2,zs+8*run+.65,1.0]]},stair=[sx0-.1,zs-.1,sx1+.1,zs+8*run+.05,1];
  // the ground floor keeps its stairs in the bigger half; the hall upstairs is the strip beside the stairwell
  const g=splitAvoid(G,stair,r,y0+.08,F1-.24,paper),u=splitAvoid(U,stair,r,fy,F1,paper);
  g.forEach((q,i)=>{posts(q);q.placed.push(stair);furnish(q,i===0?'living':'kitchen',r,i===0?{floor:wood,fk:K.plank,rug,art:1,list:g.length===1?['sofa','tv','coffee','fire','counter','stove','fridge','cabinet','dining','shelf','plant','chair','lamp']:null}:{floor:'#e8e4da',fk:K.tile,art:1})});
  let bi=0;u.forEach(q=>{posts(q);q.placed.push(stair);const small=(q.x1-q.x0)*(q.z1-q.z0)<13&&bi>0;furnish(q,small?'bath':'bed',r,small?{floor:'#bfe0e6',fk:K.tile}:{floor:wood,fk:K.plank,rug,art:1,list:u.length===1?['bed','night','robe','desk','sofa','shelf','plant','bed','dresser','chair']:null});bi++});
 }else if(home||(style==='cabin'&&w*d>66)){
  const rooms=[G],s1=splitRoom(G,r,y0+.08,h-.08,style==='cabin'?wood:paper);if(s1){rooms.length=0;rooms.push(...s1);rooms.sort((a,b)=>(b.x1-b.x0)*(b.z1-b.z0)-(a.x1-a.x0)*(a.z1-a.z0));if(home&&w*d>78){const s2=splitRoom(rooms[0].keep.some(k=>k[2]>1.3)?rooms[1]:rooms[0],r,y0+.08,h-.08,paper,2.5);if(s2){const i=rooms[0].keep.some(k=>k[2]>1.3)?1:0;rooms.splice(i,1,...s2)}}}
  const main=rooms.findIndex(q=>q.keep.some(k=>k[2]>1.3)),kinds=rooms.length===1?['cabin']:rooms.length===2?['living','bed']:['living','bed','kitchen'];let n=1;
  rooms.forEach((q,i)=>{posts(q);const k=style==='cabin'?(i===main?'cabin':'bed'):i===main?(rooms.length===2?'livk':'living'):kinds[n++];furnish(q,k==='livk'?'living':k,r,{floor:k==='kitchen'?'#e8e4da':wood,fk:k==='kitchen'?K.tile:K.plank,rug:k==='kitchen'?null:rug,art:1,list:k==='livk'?['sofa','counter','fridge','tv','stove','cabinet','coffee','plant']:k==='cabin'&&i===main&&rooms.length>1?['fire','table','chair','counter','shelf','plant']:null})});
 }else{posts(G);
  if(style==='church'){for(let i=0;i<4;i++)for(const q of[-1,1]){const z=doorSide==='s'?z0+5+i*2:z1-5-i*2,x=cx+q*2.75,api=furnApi();if(Math.abs(z-dz)<2.4)continue;const b=api.solid(x-1.45,G.y,z-.28,x+1.45,G.y+.9,z+.28,'wood'),o={bid:BLD.length,near:true,own:b,k:K.grain},f=doorSide==='s'?1:-1;deco('b',x,G.y+.45,z,3,.08,.5,'#a06a3c',o);deco('b',x,G.y+.72,z+f*.24,3,.5,.07,'#a06a3c',o);for(const e of[-1,1])deco('b',x+e*1.5,G.y+.45,z,.08,.9,.62,'#5a3a24',o);G.placed.push([x-1.5,z-.4,x+1.5,z+.4,1])}
   furnish(G,'church',r,{floor:'#8a5a3a',fk:K.plank,list:['altar']});deco('b',cx,G.y+.05,cz,1.5,.02,d-1,'#a8323a',{bid:BLD.length,near:true,k:K.fabric})}
  else{const big=w*d>200;furnish(G,style,r,{floor:style==='barn'?'#b8955a':style==='store'||style==='diner'?'#e9e5dc':style==='cabin'?wood:'#9aa1a9',fk:style==='barn'?K.straw:style==='store'||style==='diner'?K.tile:style==='cabin'?K.plank:K.panel,art:style==='store'||style==='diner'||style==='cabin',rug:style==='cabin'?rug:null,list:big?ROOMS[style].concat(ROOMS[style].slice(0,5)):null})}}
 lineWalls.y=y0;lineWalls.fh=two?F1:99;
 if(home)lineWalls(p0,wc,x0,z0,x1,z1,paper,K.paper,pw,K.board);else if(style==='store'||style==='diner'||style==='church')lineWalls(p0,wc,x0,z0,x1,z1,style==='church'?'#f4efe2':paper,0,style==='diner'?'#d8432f':'#d9d2c2',style==='diner'?K.tile:K.board);else if(style==='cabin')lineWalls(p0,wc,x0,z0,x1,z1,'#b98a5a',K.board);
 // door outside point
 const dd={n:[cx,z0-2.5],s:[cx,z1+2.5],w:[x0-2.5,cz],e:[x1+2.5,cz]}[doorSide];
 const spots=Math.max(1,Math.floor(w*d/55)+Math.floor(rng()*2));
 for(let i=0;i<spots;i++){lootSpots.push({x:lerp(x0+1.2,x1-1.2,rng()),z:lerp(z0+1.2,z1-1.2,rng()),y:y0+.1,door:dd,inside:true,chest:false,q:opts.q||1})}
 if(rng()<(opts.chest??.65)){const bx=lerp(x0+1.5,x1-1.5,rng());const bz=rng()<.5?z0+1.1:z1-1.1;lootSpots.push({x:bx,z:bz,y:y0+.1,door:dd,inside:true,chest:true,q:opts.q||1})}
 if(two){upstairs.push({x:cx+(r()-.5)*(w-4),z:cz+(r()-.5)*(d-3),y:y0+F1+.1,door:dd,inside:true,chest:r()<.45,q:opts.q||1},{x:cx+(r()-.5)*(w-4),z:cz+(r()-.5)*(d-3),y:y0+F1+.1,door:dd,inside:true,chest:false,q:opts.q||1})}
 return registerBuilding({x:cx,z:cz,w,d,y0,h,door:dd,style,roof:gable?rise:0,post:brick?'#e9e2d2':home?'#f4efe2':style==='cabin'?'#6a4526':style==='barn'?'#f4efe2':undefined},p0,x0,z0,x1,z1,y0,y0+h+.35);
}
const upstairs=[];
// split a floor that has a stairwell in it: the wall must miss the stairs
function splitAvoid(R,st,r,y,h,c){const k=[...R.keep];R.keep.push([(st[0]+st[2])/2,(st[1]+st[3])/2,(R.x1-R.x0>=R.z1-R.z0?st[2]-st[0]:st[3]-st[1])*.7+.3]);const s=splitRoom(R,r,y,h,c);const cl=q=>{q.keep=q.keep.filter(e=>k.includes(e)||Math.abs(e[2]-1.2)<.001);return q};if(!s)return[cl(R)];
 s.sort((a,b)=>{const f=q=>q.x0<(st[0]+st[2])/2&&q.x1>(st[0]+st[2])/2&&q.z0<(st[1]+st[3])/2&&q.z1>(st[1]+st[3])/2?0:1;return f(a)-f(b)});return s.map(cl)}
export const buildings=[];
// ---- building kit v2: multi-storey stacks with a stair core, and the rest of the new districts
function sideWins(c,len,skipDoor){const out=[];const n=Math.max(1,Math.floor((len-2.5)/3.2));for(let i=0;i<n;i++){const o=-((n-1)*3.2)/2+i*3.2;if(skipDoor&&Math.abs(o)<2.2)continue;out.push({s:c+o-.8,e:c+o+.8,y0:1,y1:2.4})}return out}
// A multi-storey block. Every floor has windows on all four sides; the ground floor has the door.
// A stair core sits in the corner next to the west wall: two flights go up through a hole in every floor,
// alternating columns and direction, so each floor can be climbed. Upper floors get loot and sometimes a chest.
function makeStack(rng,cx,cz,w,d,floors,doorSide,opts={}){
 const p0=boxes.length;
 const y0=H(cx,cz),FH=opts.fh||3.4,F=floors;
 const wc=opts.color||PAL.wall[Math.floor(rng()*PAL.wall.length)],rc=opts.roof||PAL.roof[Math.floor(rng()*PAL.roof.length)];
 const x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2,th=.4;
 const kd=opts.kind||'apartments',r=mulberry32((Math.round(cx*31)*7901+Math.round(cz*43)*104711+311)>>>0||7),SK=kd==='tower'||kd==='mall'?K.panel:kd==='hotel'?K.block:r()<.7?K.brick:K.panel,floorOps=[];
 const S=k=>y0+k*FH+.08;                                   // walking surface of floor k
 const RUN=4,hx0=x0+1,hx1=x0+4.2,hz0=z0+1,hz1=hz0+RUN;    // stair hole
 const dc={n:cx,s:cx,e:cz,w:cz};
 for(let k=0;k<F;k++){
  const sides={n:[],s:[],e:[],w:[]};
  for(const sd of['n','s','e','w']){const len=(sd==='n'||sd==='s')?w:d;const c=dc[sd];const door=k===0&&sd===doorSide;
   if(door)sides[sd].push({s:c-.95,e:c+.95,y0:0,y1:2.5});
   sides[sd].push(...sideWins(c,len,door))}
  partK=SK;wallX(x0,x1,z0,S(k),FH-.08,sides.n,wc,th);wallX(x0,x1,z1,S(k),FH-.08,sides.s,wc,th);
  wallZ(z0,z1,x0,S(k),FH-.08,sides.w,wc,th);wallZ(z0,z1,x1,S(k),FH-.08,sides.e,wc,th);partK=-1;(floorOps[k]=[]);for(const sd in sides)for(const o of sides[sd])floorOps[k].push({dir:sd,s:o.s,e:o.e,door:o.y0===0});
 }
 addBox(x0,y0,z0,x1,y0+.08,z1,'#7b7468',true);           // ground floor
 for(let k=1;k<F;k++){const yb=S(k)-.08,yt=S(k);          // upper floors: slabs around the stair hole
  addBox(x0,yb,z0,hx0,yt,z1,'#9a9184');addBox(hx1,yb,z0,x1,yt,z1,'#9a9184');
  addBox(hx0,yb,z0,hx1,yt,hz0,'#9a9184');addBox(hx0,yb,hz1,hx1,yt,z1,'#9a9184')}
 const rise=FH/8,run=RUN/8;                                // flights: 8 steps each, climbing the core
 for(let k=1;k<F;k++){const base=S(k-1);const odd=k%2===1;
  const cols=odd?[hx0+.05,hx0+1.55]:[hx0+1.65,hx1-.05];
  for(let i=0;i<8;i++){const top=base+(i+1)*rise;let za,zb;
   if(odd){za=hz0+i*run;zb=hz0+(i+1)*run}else{za=hz1-(i+1)*run;zb=hz1-i*run}
   addBox(cols[0],top-.5,za,cols[1],top,zb,'#b5ab9b')}}
 const top=y0+F*FH;addBox(x0-.3,top,z0-.3,x1+.3,top+.35,z1+.3,rc);
 const dd={n:[cx,z0-2.5],s:[cx,z1+2.5],w:[x0-2.5,cz],e:[x1+2.5,cz]}[doorSide];
 const q=opts.q||1;
 const spots=Math.max(2,Math.floor(w*d/45));
 for(let i=0;i<spots;i++)lootSpots.push({x:lerp(x0+1.2,x1-1.2,rng()),z:lerp(z0+1.2,z1-1.2,rng()),y:y0+.1,door:dd,inside:true,chest:false,q});
 if(rng()<(opts.chest??.6))lootSpots.push({x:lerp(hx1+1,x1-1.5,rng()),z:rng()<.5?z0+1.1:z1-1.1,y:y0+.1,door:dd,inside:true,chest:true,q});
 for(let k=1;k<F;k++){
  for(let i=0;i<(opts.upperLoot??1);i++)lootSpots.push({x:lerp(hx1+.9,x1-.9,rng()),z:lerp(z0+1,z1-1,rng()),y:S(k)+.1,door:dd,inside:true,chest:false,q});
  if(rng()<(opts.upperChest??.45))lootSpots.push({x:lerp(hx1+1,x1-1,rng()),z:rng()<.5?z0+1.1:z1-1.1,y:S(k)+.1,door:dd,inside:true,chest:true,q});
 }
 // v97: every floor is furnished. The strip beside the stairs stays clear.
 const BIG={tower:['office','office','office','shelf','office','plant','lockers','office','plant'],apartments:['sofa','tv','counter','fridge','coffee','stove','cabinet','dining','shelf','plant'],hotel:['bed','night','tv','bed','robe','chair','plant','desk'],mall:['aisle','aisle','aisle','bins','aisle','aisle','boothm','aisle','bins','boothm','aisle','aisle','boothm','aisle','boothm','bins','rack','rack','till','rack','rack','freezer','rack','arcade','arcade','booth','rack','plant','rack','rack','till','rack','freezer','rack']};
 for(let k=0;k<F;k++){const A={x0:hx1+.15,x1:x1-.23,z0:z0+.23,z1:z1-.23,y:S(k),h:FH-.16,ops:floorOps[k],keep:[]};
  for(let z=z0+.8;z<hz1+2;z+=1.1)A.keep.push([hx1+.5,z,.62]);if(k===0)A.keep.push([doorSide==='w'?x0:doorSide==='e'?x1:cx,doorSide==='n'?z0:doorSide==='s'?z1:cz,1.9]);
  const cp=[];for(const x of[x1])for(const z of[z0,z1])cp.push([x-.55,z-.55,x+.55,z+.55,1]);if(w>16)for(const f of[1/3,2/3])for(const z of[z0,z1])cp.push([x0+w*f-.55,z-.55,x0+w*f+.55,z+.55,1]);if(d>16)for(const f of[1/3,2/3])cp.push([x1-.55,z0+d*f-.55,x1+.55,z0+d*f+.55,1]);
  let rooms=[A];if((kd==='apartments'||kd==='hotel')&&k>0){const s=splitRoom(A,r,S(k),FH-.16,'#ece4d4',2.9,true);if(s)rooms=s}
  const col=kd==='tower'?['#6f86a6','#7a8f7a','#8a7a92'][k%3]:kd==='mall'?'#eee9de':kd==='hotel'?'#8a3f4a':['#b98a55','#a87546','#c79a66'][k%3],fk=kd==='mall'?K.tile:kd==='apartments'?K.plank:K.fabric;
  rooms.forEach((q,i)=>{q.placed=cp.slice();const list=k===0&&kd!=='mall'&&kd!=='apartments'?['reception','sofa','plant','chair','plant','sofa']:rooms.length>1&&i===1&&kd==='apartments'?ROOMS.bed:BIG[kd];furnish(q,kd,r,{floor:col,fk,list,art:kd!=='tower'})});
  if(k<F){const z=(hz1+1.2+z1)/2;deco('b',(x0+hx1)/2,S(k)+.02,z,hx1-x0-.5,.03,z1-hz1-1.4,col,{k:fk,bid:BLD.length,near:true})}}
 const b={x:cx,z:cz,w,d,y0,h:F*FH,door:dd,kind:opts.kind||'apartments',floors:F,top};
 registerBuilding(b,p0,x0,z0,x1,z1,y0,top+.35);buildings.push(b);return b;
}
function gasStation(rng,x,z){
 const yy=H(x,z);
 addBox(x-8,yy+4.6,z-6,x+8,yy+4.9,z+6,'#f5f5f5');
 for(const[px,pz]of[[-7,-5],[7,-5],[-7,5],[7,5]])addBox(px+x-.35,yy,z+pz-.35,px+x+.35,yy+4.6,z+pz+.35,'#8aa3b8');
 for(const pz of[-2,2])for(const px of[-2.5,2.5]){addBox(x+px-.5,yy,z+pz-.5,x+px+.5,yy+1.95,z+pz+.5,'#d33',false);const at=(a,b,c,d,e,f,g,k)=>deco(k||'b',x+px+a,yy+b,z+pz+c,d,e,f,g);at(0,.08,0,1.7,.16,2,'#c9ced6');at(0,1.02,0,.86,1.75,.72,'#e23b2e');at(0,1.45,.37,.62,.44,.02,'#1a2a3a');at(0,1.5,.385,.5,.14,.01,'#8cff6a');at(0,1.0,.37,.62,.3,.02,'#f4f6f8');at(0,1.97,0,.95,.16,.8,'#f4f6f8');for(const s of[-1,1]){at(s*.5,1.1,.05,.12,.4,.16,'#23272f');at(s*.52,.62,.12,.06,.75,.06,'#23272f','c')}}
 for(const s of[-1,1]){deco('b',x,yy+4.78,z+s*6.05,16.3,.75,.14,'#e23b2e');deco('b',x,yy+4.78,z+s*6.13,16.3,.18,.02,'#ffffff');deco('b',x+s*8.05,yy+4.78,z,.14,.75,12.2,'#e23b2e');for(const q of[-3,3])deco('b',x+s*3.6,yy+4.56,z+q,1.7,.06,.7,'#fff6d0')}
 deco('b',x,yy+.03,z,17,.06,13,'#7d838c',{k:K.panel});parkedCar(x+4.6,yy+.06,z-.1,0,'#2f86c8');{const pm=partMat;partMat='metal';addBox(x+3.7,yy,z-2.1,x+5.5,yy+1.5,z+1.9,'#2f86c8',false);partMat=pm}
 for(let i=0;i<3;i++)deco('c',x-7.6,yy+.3+i*.0,z+7+i*.75,.62,.6,.62,'#23272f');deco('b',x+7.4,yy+.9,z+6.9,1.1,1.8,.9,'#d8e4ee');deco('b',x+7.4,yy+1.1,z+7.37,.9,1.1,.02,'#9adcf4',{k:K.glass});
 buildings.push(makeBuilding(rng,x-14,z,10,8,3.6,'e',{color:'#f0e6d2',q:1.8,props:2,chest:.9}));
 standSign('FUEL & GO',x,z-10,0,12,2.4,'#e74c3c','#fff');
 lootSpots.push({x:x+4,z:z+8,y:yy+.2,inside:false,chest:false,q:1.4});
}
// rows of corn, a scarecrow and a post fence beside the barn (looks only)
function farmField(p,yy){const r=mulberry32(Math.round(p.x*5+p.z)>>>0||3);let n=0;for(let i=0;i<9;i++)for(let j=0;j<13;j++){const x=p.x-27+i*1.35,z=p.z-14+j*1.25;if(roadDist(x,z)<4.6||buildings.some(b=>Math.abs(x-b.x)<b.w/2+1.4&&Math.abs(z-b.z)<b.d/2+1.4)||hyp(x-p.x+14,z-p.z+10)<3)continue;const y=H(x,z);if(y<2.3)continue;n++;const h=1.3+r()*.7;deco('b',x,y+h/2,z,.08,h,.08,'#6aa83a');for(let k=0;k<3;k++)deco('b',x,y+h*(.35+k*.22),z,.95,.05,.13,k%2?'#7cbf45':'#5f9a35',{ry:k*1.1+r(),rz:.35});if(r()<.7)deco('c',x+.08,y+h*.68,z,.13,.36,.13,'#ffd23d')}
 if(n>20){const x=p.x-21,z=p.z-15.8,y=H(x,z);if(roadDist(x,z)>4){deco('b',x,y+1.1,z,.12,2.2,.12,'#7a4a2a');deco('b',x,y+1.55,z,1.9,.12,.12,'#7a4a2a');deco('b',x,y+1.35,z,.7,.8,.34,'#c8553d',{k:K.fabric});deco('s',x,y+2.05,z,.5,.5,.5,'#e8c87a');deco('c',x,y+2.27,z,.95,.06,.95,'#a87a3a');deco('c',x,y+2.42,z,.46,.3,.46,'#a87a3a')}}}
// a building site is free when it is dry, off the roads (with room for a door and a pavement) and clear of other buildings
function siteFree(x,z,w,d,margin){
 for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1],[0,-1],[0,1],[-1,0],[1,0]])if(roadDist(x+sx*(w/2+.3),z+sz*(d/2+.3))<5.5+margin*.25)return false;   // pavement and a door's worth of room
 for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1],[0,0]])if(H(x+sx*w/2,z+sz*d/2)<2.2)return false;
 for(const L of LAKES)if(hyp(x-L.x,z-L.z)<L.r*1.45+Math.max(w,d)/2)return false;
 for(const q of buildings)if(Math.abs(x-q.x)<(w+q.w)/2+margin&&Math.abs(z-q.z)<(d+q.d)/2+margin)return false;
 return true}
// which wall a door should go in: the one facing the nearest road when there is one close by, else `fallback`
function faceRoad(x,z,fallback){const t=roadToward(x,z);if(!t||t[2]>24)return fallback;return Math.abs(t[0])>Math.abs(t[1])?(t[0]>0?'e':'w'):(t[1]>0?'s':'n')}
function genPOI(rng,p,idx){partMat=poiMat(p.type);CUR=p.type;try{genPOI_(rng,p,idx)}finally{partMat=null;CUR=''}}
function genPOI_(rng,p,idx){
 const S={city:21,suburb:26,town:24,cabins:28,warehouse:32,base:30,fort:40}[p.type]||24;
 const dirTo=(bx,bz)=>{const dx=p.x-bx,dz=p.z-bz;if(Math.abs(dx)>Math.abs(dz))return dx>0?'e':'w';return dz>0?'s':'n'};
 if(p.type==='fort'){
  const p0=boxes.length,R=24,wh=7,th=1.2,yy=H(p.x,p.z);
  const gap=[{s:p.x-3,e:p.x+3,y0:0,y1:4.5}];
  wallX(p.x-R,p.x+R,p.z-R,yy,wh,gap,PAL.conc[0],th);wallX(p.x-R,p.x+R,p.z+R,yy,wh,gap,PAL.conc[0],th);
  const gz=[{s:p.z-3,e:p.z+3,y0:0,y1:4.5}];wallZ(p.z-R,p.z+R,p.x-R,yy,wh,gz,PAL.conc[1],th);wallZ(p.z-R,p.z+R,p.x+R,yy,wh,gz,PAL.conc[1],th);
  for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])addBox(p.x+sx*R-4,yy,p.z+sz*R-4,p.x+sx*R+4,yy+11,p.z+sz*R+4,'#7e858c');battlements(p0,4,'#a7adb3');for(const s of[-1,1])for(const q of[-1,1]){deco('b',p.x+q*3.6,yy+5.6,p.z+s*24.7,1.1,2.6,.06,'#2f6fd0',{k:K.fabric});deco('b',p.x+q*3.6,yy+5.7,p.z+s*24.74,.5,.5,.06,'#ffd23d',{rz:.785})}
  buildings.push(makeBuilding(rng,p.x,p.z,16,14,5,'s',{color:'#cfd8dc',props:3,chest:1,q:1.6,}));
  buildings.push(makeBuilding(rng,p.x-15,p.z+15,8,8,3.6,'e',{q:1.2}));buildings.push(makeBuilding(rng,p.x+15,p.z-15,8,8,3.6,'w',{q:1.2}));
  return}

 const yy0=H(p.x,p.z);
 {const lot={city:[p.x+4,p.z+36,6],hotel:[p.x+8,p.z+20,4],mall:[p.x,p.z+31,7],resort:[p.x,p.z-24,4],diner:[p.x+26,p.z+18,4],gas:[p.x,p.z+14,4],town:[p.x,p.z-22,3],apartments:[p.x,p.z+26,4],tower:[p.x-6,p.z-24,4]}[p.type];if(lot)parkRow(lot[0],lot[1],lot[2])}
 if(p.type==='diner'){
  const yy=yy0;
  buildings.push(makeBuilding(rng,p.x,p.z,22,13,5,'s',{color:'#f0cf2e',q:2.4,props:4,chest:1}));
  SIGN("MC DONGAL'S",p.x,yy+6.4,p.z+6.75,0,14,2.8,'#d92b2b','#ffd23d');
  addBox(p.x-17,yy,p.z+8.5,p.x+17,yy+.06,p.z+23,'#4a4e55',true);
  for(let i=0;i<6;i++){if(i===3)continue;const cx=p.x-13+i*5.2;const col=['#d33','#37c','#3a5','#ec3','#a4c'][i%5];addBox(cx-.9,yy+.06,p.z+12,cx+.9,yy+1.55,p.z+16.2,col,false);parkedCar(cx,yy+.06,p.z+14.1,i%2?0:Math.PI,['#d8432f','#2f6fd0','#3aa85a','#f2c230','#a04ac8'][i%5]);if(0)addBox(cx-.75,yy+1.4,p.z+13,cx+.75,yy+2,p.z+15.2,'#bfe8ff')}
  addBox(p.x+11,yy+3.4,p.z-6,p.x+17,yy+3.7,p.z+7,'#c0392b');for(const[px,pz]of[[11.2,-5.8],[16.6,-5.8],[11.2,6.6],[16.6,6.6]])addBox(p.x+px-.2,yy,p.z+pz-.2,p.x+px+.2,yy+3.4,p.z+pz+.2,'#888');
  addBox(p.x-19.4,yy,p.z+8.6,p.x-18.6,yy+13,p.z+9.4,'#9aa0a6');landmarks.push({k:'burger',x:p.x-19,y:yy+15.2,z:p.z+9});
  for(let i=0;i<3;i++){const tx=p.x-8+i*5;addBox(tx-.7,yy,p.z-9.4,tx+.7,yy+.9,p.z-8.2,'#d33');addBox(tx-.5,yy+.9,p.z-9.2,tx+.5,yy+1.05,p.z-8.4,'#fff')}
  buildings.push(makeBuilding(rng,p.x-19,p.z-11,8,7,3.4,'e',{q:1.4}));
  for(let i=0;i<5;i++)lootSpots.push({x:p.x-14+i*7,z:p.z+19.5,y:yy+.2,inside:false,chest:false,q:1.6});
  return}
 if(p.type==='resort'){
  const yy=yy0;
  const pastel=['#ffb3c7','#b3e5ff','#fff0a8','#c7f0b0'];
  [[-19,-17,'e'],[19,-17,'w'],[-19,17,'e'],[19,17,'w']].forEach((q,i)=>buildings.push(makeBuilding(rng,p.x+q[0],p.z+q[1],10,9,3.8,q[2],{color:pastel[i],q:1.5,props:1,chest:.8})));
  addBox(p.x-6.5,yy,p.z-.7,p.x-5.5,yy+10.5,p.z+.7,'#d8dde2');addBox(p.x+5.5,yy,p.z-.7,p.x+6.5,yy+10.5,p.z+.7,'#d8dde2');addBox(p.x-6.5,yy,p.z-.9,p.x+6.5,yy+.5,p.z+.9,'#c0392b');
  landmarks.push({k:'wheel',x:p.x,y:yy+11,z:p.z});
  standSign('SUNNY SANDS',p.x,p.z+14,0,9,2.2,'#2bb6e0','#fff');
  for(let i=0;i<6;i++){const a=i/6*6.283;addBox(p.x+Math.cos(a)*11-.5,yy,p.z+Math.sin(a)*11-.5,p.x+Math.cos(a)*11+.5,yy+1,p.z+Math.sin(a)*11+.5,i%2?'#ffd23d':'#ff6b9a')}
  return}
 if(p.type==='farm'){
  const yy=yy0;
  buildings.push(makeBuilding(rng,p.x+2,p.z+4,18,12,6,'w',{color:'#b8382c',q:2.1,props:5,chest:1}));
  buildings.push(makeBuilding(rng,p.x-12,p.z+18,9,8,3.6,'n',{color:'#e8d9b8',q:1.3}));
  addCyl(p.x+16,p.z-8,2.6,yy,yy+11);landmarks.push({k:'silo',x:p.x+16,y:yy,z:p.z-8});addCyl(p.x+16,p.z-2,2.6,yy,yy+11);landmarks.push({k:'silo',x:p.x+16,y:yy,z:p.z-2});
  addCyl(p.x-14,p.z-10,1.9,yy,yy+13);landmarks.push({k:'windmill',x:p.x-14,y:yy,z:p.z-10});
  partK=K.straw;for(let i=0;i<6;i++)addBox(p.x-4+i*2.4,yy,p.z-16,p.x-2.6+i*2.4,yy+1.3,p.z-14.6,'#dcb94c');partK=-1;farmField(p,yy);
  standSign("FARMER'S FOLLY",p.x+2,p.z+16,0,10,2.2,'#7a4a2a','#ffe9b0');
  return}
 // ---- v2 districts
 if(p.type==='city'){
  const a=makeStack(rng,p.x-14,p.z-14,14,14,12,'s',{kind:'tower',fh:3.4,upperLoot:2,upperChest:.6,q:1.5});
  makeStack(rng,p.x+16,p.z+8,14,14,9,'w',{kind:'tower',fh:3.4,upperLoot:2,q:1.5});
  addBox(p.x-15,a.top,p.z-15,p.x-13,a.top+9,p.z-13,'#c9c0b0');addBox(p.x-14.5,a.top+9,p.z-14.5,p.x-13.5,a.top+12,p.z-13.5,'#7a3b2e');
  makeStack(rng,p.x-18,p.z+16,14,12,6,'n',{kind:'apartments',q:1.3,fh:3.2});
  makeStack(rng,p.x+20,p.z-22,14,12,6,'s',{kind:'apartments',q:1.3,fh:3.2});
  makeStack(rng,p.x-38,p.z-10,12,12,5,'e',{kind:'apartments',q:1.2,fh:3.2});
  makeStack(rng,p.x+40,p.z+18,12,12,5,'w',{kind:'apartments',q:1.2,fh:3.2});
  buildings.push(makeBuilding(rng,p.x-1,p.z+24,9,8,3.6,'n',{q:1.4,props:1,chest:.7}));
  buildings.push(makeBuilding(rng,p.x+6,p.z-38,10,8,3.6,'s',{color:'#ffd27a',q:1.4,props:2}));
  buildings.push(makeBuilding(rng,p.x+36,p.z-6,9,8,3.6,'w',{q:1.4,props:1}));
  standSign('DOWNTOWN DUNK',p.x,p.z-5,0,12,2.4,'#2c3e50','#fff');
  return}
 if(p.type==='apartments'){
  for(const[dx,dz,dir]of[[-15,-14,'e'],[15,-14,'w'],[-15,13,'e'],[15,13,'w']])makeStack(rng,p.x+dx,p.z+dz,14,11,4+Math.floor(rng()*3),dir,{kind:'apartments',q:1.3,fh:3.2,upperChest:.5});
  const yy=H(p.x,p.z);
  addBox(p.x-2.5,yy,p.z+1,p.x+2.5,yy+.3,p.z+3,'#ffd23d');addBox(p.x-2.5,yy+.3,p.z+2.8,p.x+2.5,yy+1.4,p.z+3,'#ff6b6b');  // slide and climbing frame
  addBox(p.x-6,yy,p.z-2,p.x-4.5,yy+2.4,p.z-.5,'#8aa3b8');addBox(p.x+4.5,yy,p.z-2,p.x+6,yy+2.4,p.z-.5,'#8aa3b8');addBox(p.x-6,yy+2.2,p.z-2,p.x+6,yy+2.5,p.z-.5,'#8aa3b8');   // swings
  standSign('STACK STREET',p.x,p.z-6,0,10,2.2,'#3498db','#fff');
  return}
 if(p.type==='tower'){
  const r=makeStack(rng,p.x,p.z,14,14,14,'s',{kind:'tower',fh:3.4,upperLoot:2,upperChest:.6,q:1.6});
  addBox(p.x-.9,r.top,p.z-.9,p.x+.9,r.top+7,p.z+.9,'#c9c0b0');
  const yy=H(p.x,p.z);
  for(const[bx,bz]of[[-10,-10],[10,-10]])addBox(p.x+bx-1.4,yy,p.z+bz+9,p.x+bx+1.4,yy+.6,p.z+bz+10,'#8b6b3e');   // plaza benches
  return}
 if(p.type==='hotel'){
  makeStack(rng,p.x-4,p.z,16,14,6,'w',{kind:'hotel',fh:3.5,color:'#f3e9d2',q:1.8,upperLoot:2,upperChest:.5});
  const yy=H(p.x,p.z);
  addBox(p.x+6,yy,p.z-5,p.x+13,yy+.12,p.z+5,'#4fc3f7');
  standSign('GRAND VISTA',p.x-4,p.z+10,0,12,2.4,'#7b3fbf','#fff');
  return}
 if(p.type==='mall'){
  makeStack(rng,p.x,p.z,40,22,2,'s',{kind:'mall',fh:4.6,color:'#e8e0d0',q:1.7,upperLoot:3,upperChest:.8,chest:.9});
  const yy=H(p.x,p.z);
  for(let i=0;i<7;i++){const bx=p.x-15+i*5;addBox(bx-.1,yy,p.z+15,bx+.1,yy+.05,p.z+24,'#f2f2f2')}   // car park bays
  standSign('RETAIL RODEO',p.x,p.z+27,0,16,2.6,'#e67e22','#fff');
  return}
 if(p.type==='gas'){gasStation(rng,p.x,p.z);return}
 if(p.type==='stadium'){stadium(rng,p);return}
 if(p.type==='ruins'){ruins(rng,p);return}
 if(p.type==='camp'){camp(rng,p);return}
 if(p.type==='lake'){lakeside(rng,p);return}
 if(p.type==='town')church(rng,p);
 const target={suburb:9,town:9,cabins:7,warehouse:5,base:6}[p.type]||7;
 let placed=0;
 for(let t=0;t<400&&placed<target;t++){
  const a=rng()*6.283,rad=Math.sqrt(rng())*p.r*.84;
  const bx=p.x+Math.cos(a)*rad,bz=p.z+Math.sin(a)*rad;
  let w,d,h,o={};
  if(p.type==='warehouse'){w=18+rng()*6;d=12+rng()*5;h=5.5;o={q:1.3,props:3}}
  else if(p.type==='base'){w=12+rng()*6;d=10+rng()*5;h=4.2;o={q:1.4,color:'#9aa6a0',props:2}}
  else if(p.type==='cabins'){w=8+rng()*3;d=7+rng()*3;h=3.4;o={q:1.1,color:'#9b7653'}}
  else if(p.type==='suburb'){w=9+rng()*3;d=8+rng()*3;h=3.5;o={q:1}}
  else {w=10+rng()*4;d=8+rng()*3;h=3.6+(rng()<.3?3:0);o={q:1.1}}
  if(!siteFree(bx,bz,w,d,5))continue;
  // a tower in the middle of a base keeps its own spot clear
  if(p.type==='base'&&hyp(bx-p.x,bz-p.z)<w/2+d/2+3)continue;
  buildings.push(makeBuilding(rng,bx,bz,w,d,h,faceRoad(bx,bz,dirTo(bx,bz)),o));placed++;
 }
 if(p.type==='base'){const yy=H(p.x,p.z);addBox(p.x-3,yy,p.z-3,p.x+3,yy+16,p.z+3,'#c0c4c8');addBox(p.x-6,yy+16,p.z-.5,p.x+6,yy+17,p.z+.5,'#e04a4a')}
}

// ---- v23 districts and landmarks
function parkRow(cx,cz,n){for(let i=0;i<n;i++)parking.push({x:cx+(i-(n-1)/2)*3.4,z:cz,yaw:0})}
function gateAngle(a){const m=a%(Math.PI/2);return m<.16||m>Math.PI/2-.16}   // four walkable gaps through the stands
// Thunder Dome: a stadium bowl with five tiers of stands, four gates, a pitch and floodlight masts
function stadium(rng,p){
 const rx=24,rz=18,Y=H(p.x,p.z);
 for(let k=0;k<5;k++){
  const ax=rx+3+k*2.4,az=rz+3+k*2.4,top=Y+(k+1)*.6;
  const n=Math.round(2*Math.PI*Math.sqrt((ax*ax+az*az)/2)/2.4);
  for(let i=0;i<n;i++){const a=i/n*6.283;if(gateAngle(a))continue;
   const x=p.x+Math.cos(a)*ax,z=p.z+Math.sin(a)*az;
   addBox(x-1.3,Y,z-1.3,x+1.3,top,z+1.3,k%2?'#4f5b6b':'#c9d1da');for(const s of[-.8,0,.8]){const ry=-a+Math.PI/2,cx=x+Math.cos(ry)*s,cz=z-Math.sin(ry)*s,cc=['#2f6fd0','#ffd23d','#d8432f','#ffffff','#2f6fd0'][k];deco('b',cx,top+.22,cz,.62,.1,.5,cc,{ry});deco('b',cx+Math.cos(a)*.27,top+.5,cz+Math.sin(a)*.27,.62,.55,.08,cc,{ry})}}
 }
 addBox(p.x-rx+2,Y,p.z-rz+2,p.x+rx-2,Y+.05,p.z+rz-2,'#3fa34d');     // the pitch
 addBox(p.x-.15,Y+.05,p.z-rz+2,p.x+.15,Y+.09,p.z+rz-2,'#ffffff');  // halfway line
 for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){                    // floodlight masts
  const mx=p.x+sx*(rx+14),mz=p.z+sz*(rz+12);
  addBox(mx-.5,Y,mz-.5,mx+.5,Y+22,mz+.5,'#8e96a0');addBox(mx-1.6,Y+22,mz-.5,mx+1.6,Y+23,mz+.5,'#fff6c8')}
 standSign('THUNDER DOME',p.x,p.z-rz-14,0,16,3,'#1d2b4a','#ffd23d');
 for(const a of[.8,2.4,4.0]){lootSpots.push({x:p.x+Math.cos(a)*(rx-4),z:p.z+Math.sin(a)*(rz-4),y:Y+.1,inside:false,chest:true,q:1.6})}
}
// Old Keep: a broken castle with holed walls, four towers, a half-fallen keep and rubble
function ruins(rng,p){
 const p0=boxes.length,R=20,Y=H(p.x,p.z),wc='#b3aa98',th=1.2;
 const holes=(len,n,c)=>{const o=[];for(let k=0;k<n;k++){const s=c-len/2+len*(.15+k*.3)+(rng()-.5)*3;o.push({s,e:s+2.5+rng()*2.5,y0:0,y1:9})}return o};
 wallX(p.x-R,p.x+R,p.z-R,Y,7,holes(2*R,3,p.x),wc,th);
 wallX(p.x-R,p.x+R,p.z+R,Y,4.5,holes(2*R,4,p.x),wc,th);
 wallZ(p.z-R,p.z+R,p.x-R,Y,6,holes(2*R,2,p.z),wc,th);
 wallZ(p.z-R,p.z+R,p.x+R,Y,5,[{s:p.z-3,e:p.z+3,y0:0,y1:9}],wc,th);   // the gate on the east side
 for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const tall=sx<0?11:7;
  addBox(p.x+sx*R-2.6,Y,p.z+sz*R-2.6,p.x+sx*R+2.6,Y+tall,p.z+sz*R+2.6,'#a39a86');
  addBox(p.x+sx*R-2.9,Y+tall,p.z+sz*R-2.9,p.x+sx*R+2.9,Y+tall+.5,p.z+sz*R+2.9,'#8f8778')}
 addBox(p.x-4,Y,p.z-4,p.x+4,Y+6,p.z+4,'#9a9284');                 // the keep
 addBox(p.x-4,Y+6,p.z-4,p.x-1,Y+10,p.z+4,'#9a9284');              // half-fallen top
 battlements(p0,4,'#b3aa98');
 for(let i=0;i<7;i++){const a=i*2.1+.5,d=8+rng()*8,s=.8+rng()*1.4;const x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;const y=H(x,z);
  addBox(x-s/2,y,z-s/2,x+s/2,y+s*.8,z+s/2,['#8e8778','#a39a86','#7b7467'][i%3])}
 lootSpots.push({x:p.x-R+4,z:p.z,y:Y+.1,inside:false,chest:true,q:1.8});
 lootSpots.push({x:p.x+4,z:p.z-R+5,y:Y+.1,inside:false,chest:true,q:1.8});
 lootSpots.push({x:p.x+R-5,z:p.z+R-5,y:Y+.1,inside:false,chest:true,q:1.8});
}
function tent(x,y,z,ry,col){const c=Math.cos(ry),s=Math.sin(ry),at=(sh,u,v,q,a,b,d,cl,o={})=>deco(sh,x+u*c+q*s,y+v,z-u*s+q*c,a,b,d,cl,{ry,...o});at('p',0,0,0,3.3,2.5,3.4,col,{k:K.fabric});at('p',0,.02,1.71,1.3,1.9,.05,'#2a2f3a');at('b',0,1.27,1.78,.07,2.55,.07,'#e8d8b0');at('b',0,1.27,-1.78,.07,2.55,.07,'#e8d8b0');at('b',0,2.52,0,.09,.09,3.9,'#f4efe2');for(const e of[-1,1])for(const f of[-1,1])at('b',e*1.9,.12,f*1.7,.08,.3,.08,'#7a4a2a',{rz:e*.4});at('b',0,.06,2.5,1.5,.05,1.2,'#8a6a4a',{k:K.fabric})}
function campfire(x,y,z){for(let k=0;k<10;k++){const a=k/10*6.283;deco('l',x+Math.cos(a)*1.35,y+.16,z+Math.sin(a)*1.35,.62,.5,.56,k%2?'#8b867c':'#77736b')}for(let k=0;k<5;k++){const a=k*1.257;deco('c',x+Math.cos(a)*.34,y+.42,z+Math.sin(a)*.34,.2,1.3,.2,'#6a4526',{ry:-a,rz:.75})}deco('o',x,y+.8,z,.8,1.3,.8,'#ff8a2a');deco('o',x+.12,y+.65,z+.1,.5,.95,.5,'#ffd23d');for(let k=0;k<3;k++){const a=k*2.1+.6;deco('c',x+Math.cos(a)*3.1,y+.24,z+Math.sin(a)*3.1,.5,2.2,.5,'#7a5230',{ry:-a+1.57,rz:1.5708,k:K.grain})}}
// a parked car (looks only; its solid box is made by the caller)
function parkedCar(x,y,z,ry,col){const c=Math.cos(ry),s=Math.sin(ry),at=(sh,u,v,q,a,b,d,cl,o={})=>deco(sh,x+u*c+q*s,y+v,z-u*s+q*c,a,b,d,cl,{ry,...o});at('b',0,.68,0,1.8,.56,4.1,col);at('b',0,.88,1.5,1.7,.2,1,col);at('b',0,1.18,-.2,1.5,.56,2,'#2b3a4a');at('b',0,1.5,-.25,1.46,.1,1.7,col);for(const e of[-1,1]){at('b',e*.74,1.2,-.25,.06,.5,.12,col);at('b',e*.58,.72,2.06,.4,.2,.06,'#fff6c8');at('b',e*.58,.72,-2.06,.4,.18,.06,'#c22a2a');at('b',e*.98,1.02,.75,.16,.14,.22,col);for(const f of[-1.3,1.3]){at('c',e*.82,.38,f,.76,.26,.76,'#1b1b1f',{rz:1.5708});at('c',e*.86,.38,f,.4,.26,.4,'#c9ced6',{rz:1.5708})}}for(const f of[2.08,-2.08])at('b',0,.45,f,1.84,.2,.12,'#2a2d33')}
// teeth along the top of castle walls made since box p0
function battlements(p0,minH,c){for(let i=p0;i<boxes.length;i++){const b=boxes[i],w=b.x1-b.x0,d=b.z1-b.z0;if(b.y1-b.y0<minH||b.furn||b.hid||b.sup)continue;const X=Math.abs(d-1.2)<.01,Z=Math.abs(w-1.2)<.01;const step=1.9;
  if(X||Z){const L=X?w:d,n=Math.max(1,Math.round(L/step));for(let k=0;k<n;k++)for(const e of[-1,1]){const a=(X?b.x0:b.z0)+(k+.5)*L/n;deco('b',X?a:b.x0+.6+e*.42,b.y1+.4,X?b.z0+.6+e*.42:a,X?1:.36,.8,X?.36:1,c,{k:K.block,own:b})}}
  else if(w>5&&w<8.5&&Math.abs(w-d)<.7&&b.y1-b.y0>.4){const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,n=3;for(const e of[-1,1])for(let k=0;k<n;k++){const a=(k-1)*w/n;deco('b',cx+a,b.y1+.45,cz+e*(d/2-.25),1.1,.9,.5,c,{k:K.block,own:b});deco('b',cx+e*(w/2-.25),b.y1+.45,cz+a,.5,.9,1.1,c,{k:K.block,own:b})}}}}
// Camp Pinecone: a clearing with tents, picnic tables and a stone fire ring
function camp(rng,p){
 const Y=H(p.x,p.z);
 for(let i=0;i<7;i++){const a=i/7*6.283+.4,d=9+rng()*4;const x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;const y=H(x,z);
  const col=['#e4572e','#f3a712','#2e86ab','#7a9e7e'][i%4];
  addBox(x-1.6,y,z-1.2,x+1.6,y+1.2,z+1.2,col,false);addBox(x-1.1,y+1.2,z-.9,x+1.1,y+2.2,z+.9,col,false);const ry=a+Math.PI/2+(i%3)*.12;tent(x,y-.05,z,ry,col)}
 campfire(p.x,Y,p.z);
 for(let k=0;k<8;k++){const a=k/8*6.283;addBox(p.x+Math.cos(a)*1.6-.4,Y,p.z+Math.sin(a)*1.6-.4,p.x+Math.cos(a)*1.6+.4,Y+.5,p.z+Math.sin(a)*1.6+.4,'#7b7468',false)}
 for(let i=0;i<2;i++){const tx=p.x-6+i*12;addBox(tx-1.2,Y,p.z+6,tx+1.2,Y+1.05,p.z+7.4,'#a0703e',false);deco('b',tx,Y+.92,p.z+6.7,2.6,.1,.95,'#c98a4a',{k:K.plank});for(const s of[-1,1]){deco('b',tx,Y+.5,p.z+6.7+s*.95,2.6,.09,.36,'#c98a4a',{k:K.plank});deco('b',tx+s*.9,Y+.45,p.z+6.7,.12,.95,.7,'#7a4a2a');deco('b',tx+s*.9,Y+.38,p.z+6.7,.1,.1,2.1,'#7a4a2a')}deco('c',tx+.5,Y+1.08,p.z+6.6,.3,.24,.3,'#d8432f');deco('b',tx-.4,Y+1.02,p.z+6.8,.5,.12,.34,'#4ab8ff')}
 lootSpots.push({x:p.x-6,z:p.z+8.5,y:Y+.1,inside:false,chest:true,q:1.3});
 lootSpots.push({x:p.x+7,z:p.z+6,y:Y+.1,inside:false,chest:true,q:1.3});
 for(let i=0;i<3;i++)lootSpots.push({x:p.x+(rng()-.5)*16,z:p.z+(rng()-.5)*16,y:0,inside:false,chest:false,q:1});
}
// Lakeside Docks: houses on the shore, a long pier into Lake Muffin, a boathouse and canoes
function lakeside(rng,p){
 const L=LAKES[0];let dx=L.x-p.x,dz=L.z-p.z;const l=hyp(dx,dz);dx/=l;dz/=l;
 const alongX=Math.abs(dx)>=Math.abs(dz);
 let t=p.r*.6,x=0,z=0;
 for(;t<l;t+=2){x=p.x+dx*t;z=p.z+dz*t;if(H(x,z)<.3)break}
 const shoreT=t;const end=shoreT+9;
 const deck=1.1;
 for(let u=p.r*.6;u<end;u+=2.6){
  const px=p.x+dx*u,pz=p.z+dz*u,ground=Math.max(H(px,pz),0);const top=Math.max(deck,ground+.4);
  if(alongX)addBox(px-1.3,top-.35,pz-1.4,px+1.3,top,pz+1.4,'#9b7653');
  else addBox(px-1.4,top-.35,pz-1.3,px+1.4,top,pz+1.3,'#9b7653');
  if(u%5.2<2.6)addBox(px-.3,-2,pz-.3,px+.3,top-.35,pz+.3,'#5b4530');   // pilings
 }
 const ex=p.x+dx*end,ez=p.z+dz*end;
 const bhx=p.x-dx*6+(-dz)*14,bhz=p.z-dz*6+dx*14;
 if(H(bhx,bhz)>1.2&&!POIS.some(q=>q!==p&&hyp(q.x-bhx,q.z-bhz)<q.r))
  buildings.push(makeBuilding(rng,bhx,bhz,10,8,3.6,dx>0?'w':'e',{color:'#c0392b',q:1.5,props:1,chest:.9}));
 for(let i=0;i<3;i++){const cx=p.x+(-dz)*(-6-i*2.6)+dx*(p.r*.2),cz=p.z+dx*(-6-i*2.6)+dz*(p.r*.2);const y=H(cx,cz);
  if(alongX)addBox(cx-1.5,y,cz-.45,cx+1.5,y+.5,cz+.45,['#ff8a3d','#2f7de1','#f2c230'][i]);
  else addBox(cx-.45,y,cz-1.5,cx+.45,y+.5,cz+1.5,['#ff8a3d','#2f7de1','#f2c230'][i])}
 lootSpots.push({x:p.x+dx*(shoreT-3)+(-dz)*3,z:p.z+dz*(shoreT-3)+dx*3,y:H(p.x,p.z)+.1,inside:false,chest:true,q:1.5});
 lootSpots.push({x:ex-dz*3,z:ez+dx*3,y:deck+.1,inside:false,chest:true,q:1.7});
 standSign('LAKE MUFFIN',p.x+dx*(p.r*.4)+(-dz)*-4,p.z+dz*(p.r*.4)+dx*-4,0,11,2.2,'#2a7fb8','#fff');
}
// the lakes: a chest on each island, a jetty, and a fishing cabin on the shore of the new ones
export const JETTIES=[];
function lakePlaces(){
 const r=mulberry32(9091);
 LAKES.forEach((L,i)=>{
  if(L.isle&&!L.ih)lootSpots.push({x:L.x+1.2,z:L.z,y:0,inside:false,chest:true,q:2.2,isle:true});
  if(!i)return;
  // the flattest dry bit of shore, away from creeks and roads
  let best=null;for(let k=0;k<144;k++){const a=k/48*6.283,c=Math.cos(a),n=Math.sin(a),d=L.r*(1.28+.3*((k/48)|0))+6,x=L.x+c*d,z=L.z+n*d,h=H(x,z);if(h<2.2||h>14||roadDist(x,z)<11||riverDist(x,z)<16||POIS.some(p=>hyp(x-p.x,z-p.z)<p.r+8))continue;let lo=1e9,hi=-1e9;for(let u=-5;u<=5;u+=2.5)for(let v=-4;v<=4;v+=2){const q=H(x+u,z+v);lo=Math.min(lo,q);hi=Math.max(hi,q)}if(!best||hi-lo<best.v)best={x,z,a,v:hi-lo}}
  if(best&&best.v<3.6){const c=Math.cos(best.a),n=Math.sin(best.a),side=Math.abs(c)>Math.abs(n)?(c>0?'w':'e'):(n>0?'n':'s');buildings.push(makeBuilding(r,best.x,best.z,10,8,3.6,side,{style:'cabin',color:'#9a6a40',q:1.7,props:2,chest:.95}))}
  const ja=best?best.a+.55:r()*6.283,al=Math.abs(Math.cos(ja))>Math.abs(Math.sin(ja)),dx=al?Math.sign(Math.cos(ja)):0,dz=al?0:Math.sign(Math.sin(ja)),ox=al?0:Math.cos(ja)*L.r*.35,oz=al?Math.sin(ja)*L.r*.35:0;   // a jetty from the shore towards the middle
  for(let u=L.r*1.08;u>L.r*.5;u-=1.6){const x=L.x+ox+dx*u,z=L.z+oz+dz*u,t=Math.max(.95,H(x,z)+.15);addBox(x-(al?.8:1.1),t-.22,z-(al?1.1:.8),x+(al?.8:1.1),t,z+(al?1.1:.8),'#9b7653');if(Math.round(u/1.6)%2)for(const q of[-1,1])addBox(x+(al?0:q)-.13,-3,z+(al?q:0)-.13,x+(al?0:q)+.13,t+.5,z+(al?q:0)+.13,'#5b4530')}
  JETTIES.push({x:L.x+ox+dx*L.r*.45,z:L.z+oz+dz*L.r*.45});
  const s=findSpot(L.x+Math.cos(ja-.9)*(L.r*1.25+9),L.z+Math.sin(ja-.9)*(L.r*1.25+9),14,2,14);if(s)standSign(L.n.toUpperCase(),s.x,s.z,Math.atan2(s.x-L.x,s.z-L.z),11,1.9,'#1f7fa8','#fff')})
}
// Church (in the town districts): a nave with a steeple
function church(rng,p){
 const x=p.x-12,z=p.z+10,Y=H(x,z);
 if(H(x,z)<2.4||roadDist(x,z)<6)return;
 buildings.push(makeBuilding(rng,x,z,10,16,5,'s',{style:'church',color:'#f1ece0',q:1.6,props:0,chest:.9}));
 addBox(x-1.7,Y,z-10.6,x+1.7,Y+11,z-8.3,'#f1ece0');{const g='#f4efe2',cz=z-9.45;for(const e of[4,7.6,11])deco('b',x,Y+e,cz,3.9,.3,2.8,g);for(const s of[-1,1]){deco('b',x+s*1.72,Y+9.3,cz,.06,1.9,1.1,'#2c3440');deco('b',x,Y+9.3,cz+s*1.17,1.5,1.9,.06,'#2c3440')}deco('q',x,Y+14.1,cz,3.7,6,2.9,'#5b6b7a',{k:K.shingle});deco('b',x,Y+18,cz,.14,2,.14,'#e0b23a');deco('b',x,Y+18.3,cz,1,.14,.14,'#e0b23a');deco('o',x,Y+9.2,cz,.9,1,.9,'#d9a93a')}
 standSign('CHAPEL',x,z-13.5,0,8,1.8,'#7b5a3a','#fff');
}
// nearest flat, dry, empty ground with height in [lo, hi] from (x0, z0)
function findSpot(x0,z0,maxR,lo,hi){
 for(let r=0;r<=maxR;r+=4){const n=Math.max(1,Math.round(r/2));for(let k=0;k<n;k++){const a=k/n*6.283;const x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r;const h=H(x,z);if(h<lo||h>hi)continue;
  const[gx,gz]=slope(x,z);if(hyp(gx,gz)>.45)continue;if(roadDist(x,z)<8)continue;if(POIS.some(p=>hyp(x-p.x,z-p.z)<p.r*1.1))continue;
  if(LAKES.some(L=>hyp(x-L.x,z-L.z)<L.r+8))continue;return{x,z,y:h}}}
 return null;
}
// highest ground within R of (x0, z0)
function findPeak(x0,z0,R){let best={x:x0,z:z0,y:-1e9};for(let x=x0-R;x<=x0+R;x+=3)for(let z=z0-R;z<=z0+R;z+=3){if(hyp(x-x0,z-z0)>R)continue;const h=H(x,z);if(h>best.y)best={x,z,y:h}}return best}
// a lattice radio tower on a hill
function latticeTower(x,z,y,h){
 for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])addBox(x+sx*1.6-.3,y,z+sz*1.6-.3,x+sx*1.6+.3,y+h,z+sz*1.6+.3,'#c9d1da');
 for(let yy=y+4;yy<y+h-2;yy+=5){addBox(x-1.6,yy,z-.12,x+1.6,yy+.25,z+.12,'#8e96a0');addBox(x-.12,yy,z-1.6,x+.12,yy+.25,z+1.6,'#8e96a0')}
 addBox(x-.1,y+h,z-.1,x+.1,y+h+9,z+.1,'#dfe5ea');addBox(x-.25,y+h+9,z-.25,x+.25,y+h+9.5,z+.25,'#ff3d3d');
}
// Pyramid: stepped sandstone pyramid near the dunes
function pyramid(x,z,y){
 for(let k=0;k<6;k++){const h=7*(1-k/6)+.8;addBox(x-h,y+k*1.2,z-h,x+h,y+(k+1)*1.2,z+h,k%2?'#e8c77c':'#dcb865')}
}
// Shipwreck on the beach: a broken hull and a mast
function shipwreck(x,z,y){
 for(let i=0;i<5;i++){const hx=x-4+i*1.9;addBox(hx-.9,y+(i===0||i===4?.2:0),z-2.4,hx+.9,y+1.6-(i===0||i===4?.6:0),z+2.4,'#7a4a2a')}
 addBox(x-.2,y+1.6,z-.2,x+.2,y+8,z+.2,'#5a3a22');addBox(x+.2,y+5,z-.1,x+3.6,y+7.8,z+.1,'#f4f1de');
}
// Arch: two pillars and a lintel on the beach
function arch(x,z,y){
 addBox(x-5,y,z-1.2,x-3,y+9,z+1.2,'#d8d2c4');addBox(x+3,y,z-1.2,x+5,y+9,z+1.2,'#d8d2c4');addBox(x-6,y+9,z-1.5,x+6,y+10.8,z+1.5,'#cfc7b6');
}
// Windfarm and water tower landmarks
function turbine(x,z,y){addCyl(x,z,1.1,y,y+26);landmarks.push({k:'turbine',x,y,z})}
function watertower(x,z,y){addCyl(x,z,3.4,y,y+17);landmarks.push({k:'tank',x,y,z,r:3.4,h:6})}

function buildLandmarks(rng){
 // lighthouse on the coast
 {let lx=0,lz=0;const a=1.9;for(let r=340;r>120;r-=3){const x=Math.cos(a)*r,z=Math.sin(a)*r;if(H(x,z)>3.4){lx=x;lz=z;break}}const yy=H(lx,lz);addCyl(lx,lz,2.6,yy,yy+24);landmarks.push({k:'lighthouse',x:lx,y:yy,z:lz});lootSpots.push({x:lx+3.5,z:lz,y:yy+.1,inside:false,chest:true,q:1.8})}
 // Mount Muffin summit flag
 {const s=findPeak(-72,-112,40);landmarks.push({k:'flag',x:s.x,y:s.y,z:s.z});standSign('MOUNT MUFFIN',s.x+3,s.z+3,0.6,8,1.8,'#6a5acd','#fff');lootSpots.push({x:s.x-2,z:s.z+1.5,y:s.y+.1,inside:false,chest:true,q:2.4});lootSpots.push({x:s.x+1,z:s.z-2,y:s.y+.1,inside:false,chest:false,q:2})}
 // Radio Hill: a lattice tower on the highest ground of the south-west hills
 {const s=findPeak(-150,190,40);latticeTower(s.x,s.z,s.y,30);lootSpots.push({x:s.x+4,z:s.z+4,y:s.y+.1,inside:false,chest:true,q:2})}
 // windfarm on the south-east ridge
 for(const[x0,z0]of[[160,205],[185,225],[150,235]]){const s=findSpot(x0,z0,40,2,34);if(s){turbine(s.x,s.z,s.y);lootSpots.push({x:s.x+3,z:s.z,y:s.y+.1,inside:false,chest:true,q:1.4})}}
 // water tower beside Dusty Depot
 {const s=findSpot(195,-45,20,2,20);if(s){watertower(s.x,s.z,s.y);lootSpots.push({x:s.x+4,z:s.z+3,y:s.y+.1,inside:false,chest:true,q:1.3})}}
 // shipwreck on the beach near Pier Point
 {const s=findSpot(300,-110,70,.9,2.6);if(s){shipwreck(s.x,s.z,s.y);lootSpots.push({x:s.x+1,z:s.z,y:s.y+.1,inside:false,chest:true,q:1.9})}}
 // arch on the beach near Sandy Cove
 {const s=findSpot(235,205,60,2,8);if(s){arch(s.x,s.z,s.y);lootSpots.push({x:s.x,z:s.z+3,y:s.y+.1,inside:false,chest:true,q:1.6})}}
 // sand pyramid in the dunes east of Sunny Sands
 {const s=findSpot(245,-30,50,2,8);if(s){pyramid(s.x,s.z,s.y);lootSpots.push({x:s.x+8,z:s.z+8,y:s.y+.1,inside:false,chest:true,q:1.7})}}
 // lake sign on the far shore
 {const s=findSpot(LAKES[0].x-34,LAKES[0].z-22,16,1.2,8);if(s)standSign('LAKE MUFFIN',s.x,s.z,0.3,10,2,'#2a7fb8','#fff')}
}

function crateTrim(x,y,z,s){const c='#5f4526',h=s/2;for(const a of[-1,1])for(const b of[-1,1]){deco('b',x+a*h,y+h,z+b*h,.14,s+.04,.14,c);deco('b',x+a*h,y+s,z,.14,.14,s,c,{});deco('b',x,y+s,z+b*h,s,.14,.14,c)}}
export function buildMap(){
 if(built)return;built=true;const rng=mulberry32(1337);
 buildRoadNetwork();buildBridges();
 POIS.forEach((p,i)=>genPOI(rng,p,i));lootSpots.push(...upstairs);
 // rubble piles around each district (not in forts)
 POIS.forEach(p=>{if(p.type==='fort')return; for(let i=0;i<10;i++){const a=rng()*6.283,r=p.r*(.25+rng()*.7);const cx=p.x+Math.cos(a)*r,cz=p.z+Math.sin(a)*r;if(buildings.some(b=>Math.abs(cx-b.x)<b.w/2+2.5&&Math.abs(cz-b.z)<b.d/2+2.5))continue;const y=H(cx,cz);const sz=1.1+rng()*.9;const col=['#b07d43','#93703f','#a08a6a','#7f8c99'][Math.floor(rng()*4)];crateTrim(cx,y,cz,sz);partMat='stone';partK=K.board;addBox(cx-sz/2,y,cz-sz/2,cx+sz/2,y+sz,cz+sz/2,col);if(rng()<.4)addBox(cx-sz/3,y+sz,cz-sz/3,cx+sz/3,y+sz*1.6,cz+sz/3,col);partMat=null;partK=-1}});
 buildLandmarks(rng);buildWreck();lakePlaces();isletPlaces();
 // trees: not in districts, not on roads, not on beaches or the lake shore
 for(let x=-ISL-20;x<ISL+20;x+=8)for(let z=-ISL-20;z<ISL+20;z+=8){
  const tx=x+(rng()-.5)*7,tz=z+(rng()-.5)*7;const h=H(tx,tz);if(h<2.6||h>34)continue;
  const f=fbm(tx*.03+40,tz*.03+40);if(f<.46&&rng()<.85)continue;if(f<.52&&rng()<.5)continue;
  if(roadDist(tx,tz)<5)continue;
  if(riverDist(tx,tz)<RIVER.ribbon+3)continue;
  let bad=false;for(const p of POIS)if(hyp(tx-p.x,tz-p.z)<p.r*(p.type==='cabins'?.55:1.12)){bad=true;break}if(bad)continue;
  if(LAKES.some(L=>hyp(tx-L.x,tz-L.z)<L.r+6))continue;if(hyp(tx-WRECK.x,tz-WRECK.z)<26)continue;
  const[gx,gz]=slope(tx,tz);if(hyp(gx,gz)>.7)continue;
  const sc=.8+rng()*.8;const c={x:tx,z:tz,r:.55*sc,y0:h,y1:h+9*sc,tree:true,sc,kind:rng()<.25?1:0,pk:'tree',mat:'tree',hp:TREE_HP,maxHp:TREE_HP,idx:treeList.length};treeList.push(c);insertCircle(c);circles.push(c)}
 // rocks
 for(let i=0;i<160;i++){const a=rng()*6.283,r=Math.sqrt(rng())*ISL*.9;const x=Math.cos(a)*r,z=Math.sin(a)*r;const h=H(x,z);if(h<2.4)continue;let bad=false;for(const p of POIS)if(hyp(x-p.x,z-p.z)<p.r*.9){bad=true;break}if(bad)continue;if(roadDist(x,z)<4)continue;if(riverDist(x,z)<RIVER.ribbon+3)continue;
  const sc=1+rng()*2.2;const c={x,z,r:1.1*sc,y0:h-1,y1:h+1.3*sc,rock:true,sc,rot:rng()*6,pk:'rock',mat:'rock',hp:rockHp(sc),maxHp:rockHp(sc),idx:rockList.length};rockList.push(c);insertCircle(c);circles.push(c)}
 // outdoor loot spots
 for(const p of POIS){const cnt=p.r>=50?16:p.r>=30?12:8;for(let i=0;i<cnt;i++){const a=rng()*6.283,r=Math.sqrt(rng())*p.r*.9;lootSpots.push({x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r,y:0,inside:false,chest:false,q:.7})}}
 for(let i=0;i<70;i++){const a=rng()*6.283,r=Math.sqrt(rng())*ISL*.85;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(H(x,z)<2.4)continue;lootSpots.push({x,z,y:0,inside:false,chest:false,q:.5})}
 for(const s of lootSpots)if(!s.inside)s.y=H(s.x,s.z)+.1;
 fixLootSpots();
}

export const landmarks=[];
function addCyl(x,z,r,y0,y1){const c={x,z,r,y0,y1};insertCircle(c);circles.push(c);return c}
const SIGN=(text,x,y,z,rot,w,h,bg,fg)=>landmarks.push({k:'sign',text,x,y,z,rot:rot||0,w,h,bg:bg||'#c0392b',fg:fg||'#fff'});
function standSign(text,x,z,rot,w,h,bg,fg){const pm=partMat;partMat=null;try{standSign_(text,x,z,rot,w,h,bg,fg)}finally{partMat=pm}}
function standSign_(text,x,z,rot,w,h,bg,fg){const y=H(x,z);const c=Math.cos(rot),sn=Math.sin(rot);for(const o of[-w/2+.4,w/2-.4]){addBox(x+c*o-.2,y,z-sn*o-.2,x+c*o+.2,y+h+1.6,z-sn*o+.2,'#6b5a45')}SIGN(text,x,y+1.6+h/2,z,rot,w,h,bg,fg)}
let built=false,treeList=[],rockList=[];
export const decorInst={tree:null,rock:null}; // v69: the same cell structure for trees and rocks, so felled trees/rocks can be hidden and restored

function spotBlocked(x,y,z,r){return blocked(x,y,z,r,1.2,.05)}
function nudgeSpot(s,r){ // find a nearby clear position, return true if found
 if(!spotBlocked(s.x,s.y,s.z,r))return true;
 for(let k=1;k<=14;k++){const rad=.6+k*.45;for(let j=0;j<8;j++){const a=j/8*6.283+k;const x=s.x+Math.cos(a)*rad,z=s.z+Math.sin(a)*rad;
  const y=s.inside?s.y:H(x,z)+.1;if(!s.inside&&H(x,z)<2.4)continue;
  if(s.inside&&!insideAnyBuilding(x,z))continue;
  if(!spotBlocked(x,y,z,r)){s.x=x;s.z=z;s.y=y;return true}}}
 return false}
function insideAnyBuilding(x,z){for(const b of buildings)if(Math.abs(x-b.x)<b.w/2-.9&&Math.abs(z-b.z)<b.d/2-.9)return true;return false}
function fixLootSpots(){
 const keep=[];
 for(const s of lootSpots){
  if(!s.inside){ // outdoor: not in water, not on steep cliffs, not inside walls/trees/rocks
   s.y=H(s.x,s.z)+.1;if(!s.isle&&(s.y<2.4||riverDist(s.x,s.z)<RIVER.ribbon+2))continue;
   const[gx,gz]=slope(s.x,s.z);if(hyp(gx,gz)>.9)continue}
  if(!nudgeSpot(s,s.chest?.75:.4))continue; // drop spots that are buried in a wall/prop and can't be moved
  keep.push(s)}
 lootSpots.length=0;for(const s of keep)lootSpots.push(s);
 const r2=mulberry32(4242);
 // inside buildings: one extra chest in most buildings that have none
 for(const b of buildings){
  if(lootSpots.some(s=>s.chest&&s.inside&&Math.abs(s.x-b.x)<b.w/2&&Math.abs(s.z-b.z)<b.d/2))continue;
  if(r2()<.55){const s={x:b.x+(r2()-.5)*(b.w-4),z:b.z+(r2()<.5?-1:1)*(b.d/2-1.1),y:b.y0+.1,door:b.door,inside:true,chest:true,q:1.3};if(nudgeSpot(s,.75))lootSpots.push(s)}}
 // outdoor chests in each district: two (three in the fort), kept apart
 for(const p of POIS){
  const n=p.type==='fort'?3:2;let made=0;
  for(let t=0;t<40&&made<n;t++){const a=r2()*6.283,r=p.r*(.3+r2()*.7);const s={x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r,y:0,inside:false,chest:true,q:1.4};
   s.y=H(s.x,s.z)+.1;if(s.y<2.6)continue;const[gx,gz]=slope(s.x,s.z);if(hyp(gx,gz)>.6)continue;
   if(!nudgeSpot(s,.75))continue;if(lootSpots.some(o=>o.chest&&hyp(o.x-s.x,o.z-s.z)<14))continue;lootSpots.push(s);made++}}
 // scenic chests replace the old random wilderness chests: on hilltops, along the lake and the coast, spread out
 const spread=lootSpots.filter(s=>s.chest).map(s=>[s.x,s.z]);
 let w=0;
 for(let t=0;t<900&&w<12;t++){
  const a=r2()*6.283,r=Math.sqrt(r2())*ISL*.82;const x=Math.cos(a)*r,z=Math.sin(a)*r;const h=H(x,z);
  const dl=LAKES.reduce((m,L)=>Math.min(m,hyp(x-L.x,z-L.z)-L.r),1e9);
  const hill=h>14,shore=h>.8&&h<2.4&&r>ISL*.7,lake=dl>-2&&dl<10&&h>.9&&h<3;
  if(!(hill||shore||lake))continue;
  const[gx,gz]=slope(x,z);if(hyp(gx,gz)>.6)continue;
  if(spread.some(([sx,sz])=>hyp(sx-x,sz-z)<50))continue;
  const s={x,z,y:h+.1,inside:false,chest:true,q:1};
  if(!nudgeSpot(s,.75))continue;
  lootSpots.push(s);spread.push([s.x,s.z]);w++}
}

// ---------------- rays
const _q=[];
export function rayBoxT(b,ox,oy,oz,dx,dy,dz,maxT){let t0=0,t1=maxT,a,c;   // v108: written out, because this runs a hundred thousand times a second and must not make garbage
 if(Math.abs(dx)<1e-9){if(!(ox>=b.x0&&ox<=b.x1))return Infinity}else{a=(b.x0-ox)/dx;c=(b.x1-ox)/dx;if(a>c){const t=a;a=c;c=t}if(a>t0)t0=a;if(c<t1)t1=c;if(!(t0<=t1))return Infinity}
 if(Math.abs(dy)<1e-9){if(!(oy>=b.y0&&oy<=b.y1))return Infinity}else{a=(b.y0-oy)/dy;c=(b.y1-oy)/dy;if(a>c){const t=a;a=c;c=t}if(a>t0)t0=a;if(c<t1)t1=c;if(!(t0<=t1))return Infinity}
 if(Math.abs(dz)<1e-9){if(!(oz>=b.z0&&oz<=b.z1))return Infinity}else{a=(b.z0-oz)/dz;c=(b.z1-oz)/dz;if(a>c){const t=a;a=c;c=t}if(a>t0)t0=a;if(c<t1)t1=c;if(!(t0<=t1))return Infinity}
 return t0}
// does this ray touch the box before maxT? The same test without a number to hand back
function hitsBox(b,ox,oy,oz,dx,dy,dz,maxT){return rayBoxT(b,ox,oy,oz,dx,dy,dz,maxT)<maxT}
export function rayCircleT(c,ox,oy,oz,dx,dy,dz,maxT){const fx=ox-c.x,fz=oz-c.z;const a=dx*dx+dz*dz;if(a<1e-9)return Infinity;const bb=2*(fx*dx+fz*dz),cc=fx*fx+fz*fz-c.r*c.r;const disc=bb*bb-4*a*cc;if(disc<0)return Infinity;const s=Math.sqrt(disc);let t=(-bb-s)/(2*a);if(t<0)t=(-bb+s)/(2*a);if(t<0||t>maxT)return Infinity;const y=oy+dy*t;if(y<c.y0||y>c.y1)return Infinity;return t}
// returns {t,kind} or null ; kind: 'box','tree','rock','ground'
export function rayWorld(ox,oy,oz,dx,dy,dz,maxT){
 let best=maxT,kind=null,bobj=null;const step=10;
 for(let t=0;t<=maxT+step;t+=step){const px=ox+dx*Math.min(t,maxT),pz=oz+dz*Math.min(t,maxT);query(px,pz,step*.8,_q);
  for(let i=0;i<_q.length;i++){const o=_q[i];const tt=o.circ===false?rayBoxT(o,ox,oy,oz,dx,dy,dz,best):rayCircleT(o,ox,oy,oz,dx,dy,dz,best);if(tt<best){best=tt;bobj=o;kind=o.circ===false?'box':(o.tree?'tree':'rock')}}}
 // terrain
 let prev=0;const st=best>80?2:1;
 for(let t=st;t<=best+st;t+=st){const tt=Math.min(t,best);const y=oy+dy*tt;const h=H(ox+dx*tt,oz+dz*tt);
  if(y<h){let a=prev,b=tt;for(let k=0;k<5;k++){const m=(a+b)/2;if(oy+dy*m<H(ox+dx*m,oz+dz*m))b=m;else a=m}if(b<best){best=b;kind='ground'}break}prev=tt;if(tt>=best)break}
 return kind?{t:best,kind,obj:bobj}:null;
}
// v108: can a see b? The same answer as rayWorld(...)===null, but it stops at the first thing in the way and visits each cell of the grid once
// v108: collision against the island as it was built and nothing else: no cars, no player walls, no reefs. Every machine gets the same answer, so
// things that are placed from the match seed stand in the same spot for everybody
const _s=[];
// called once, when the island has just been built: everything in the grid now belongs to the island
export function sealStatic(){for(const a of grid.values())for(const o of a)o.isl=1}
export function groundStatic(x,z,feet,r,step=.65){let g=H(x,z);queryStatic(x,z,r+1,_s);for(let i=0;i<_s.length;i++){const b=_s[i];if(b.circ!==false||!b.isl)continue;if(x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1&&b.y1<=feet+step&&b.y1>g)g=b.y1}return g}
export function blockedStatic(x,y,z,r,h,step=.65){queryStatic(x,z,r+1,_s);for(let i=0;i<_s.length;i++){const b=_s[i];if(!b.isl)continue;if(b.circ===false){if(x+r<=b.x0||x-r>=b.x1||z+r<=b.z0||z-r>=b.z1)continue;if(b.y1<=y+step||b.y0>=y+h)continue;return true}const dx=x-b.x,dz=z-b.z,q=r+b.r;if(dx*dx+dz*dz<q*q&&y<b.y1&&y+h>b.y0)return true}return false}
export function losClear(ax,ay,az,bx,by,bz){let dx=bx-ax,dy=by-ay,dz=bz-az;const d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d<.01)return true;dx/=d;dy/=d;dz/=d;const L=d-.3;stamp++;const st0=stamp,r=8;
 for(let t=0;t<=L+10;t+=10){const q=t<L?t:L,px=ax+dx*q,pz=az+dz*q,x0=Math.floor((px-r)/CELL),x1=Math.floor((px+r)/CELL),z0=Math.floor((pz-r)/CELL),z1=Math.floor((pz+r)/CELL);
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const a=grid.get(gk(i,j));if(!a)continue;for(let k=0;k<a.length;k++){const o=a[k];if(o._q===st0)continue;o._q=st0;if(o.gone)continue;if(o.circ===false?hitsBox(o,ax,ay,az,dx,dy,dz,L):rayCircleT(o,ax,ay,az,dx,dy,dz,L)<L)return false}}}
 const st=L>80?2:1;for(let t=st;t<=L+st;t+=st){const q=t<L?t:L;if(ay+dy*q<H(ax+dx*q,az+dz*q))return false;if(q>=L)break}return true}
// ---------------- movement collision
const _b=[];
export function groundAt(x,z,feet,r,step=.65){let g=H(x,z);query(x,z,r+1,_b);
 for(let i=0;i<_b.length;i++){const b=_b[i];if(b.circ!==false)continue;if(x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1&&b.y1<=feet+step&&b.y1>g)g=b.y1}return g}
export function ceilingAt(x,z,head,r){query(x,z,r+1,_b);let c=Infinity;for(let i=0;i<_b.length;i++){const b=_b[i];if(b.circ!==false)continue;if(x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1&&b.y0>=head-.3&&b.y0<c)c=b.y0}return c}
// does cylinder at (x,y,z) radius r height h collide horizontally?
// the surface a body at (x, y, z) stands on: terrain, or the top of a solid it is resting on (own buffer, safe inside blocked())
const _sb=[];
function supportUnder(x,z,y,r){let g=H(x,z);query(x,z,r+1,_sb);
 for(let i=0;i<_sb.length;i++){const b=_sb[i];if(b.circ!==false)continue;if(x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1&&b.y1<=y+.05&&b.y1>g)g=b.y1}return g}
// v28: a box is only a step to climb if its top is within `step` of the ground under the body, not of its feet. A body
// that is airborne (jumping, falling, stuck recovery) can no longer slide sideways through a window sill or a low wall.
export function blocked(x,y,z,r,h,step=.65){query(x,z,r+1,_b);let sup=null;
 for(let i=0;i<_b.length;i++){const b=_b[i];
  if(b.circ===false){if(x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1&&y+h>b.y0&&y<b.y1-.02){if(y<b.y1-step)return true;if(sup===null)sup=supportUnder(x,z,y,r);if(b.y1>sup+step)return true}}
  else{const dx=x-b.x,dz=z-b.z,rr=b.r+r;if(dx*dx+dz*dz<rr*rr&&y<b.y1&&y+h>b.y0)return true}}return false}
export function pushOutCircles(e,r,h){query(e.pos.x,e.pos.z,r+3,_b);for(let i=0;i<_b.length;i++){const b=_b[i];if(b.circ===false)continue;const dx=e.pos.x-b.x,dz=e.pos.z-b.z,rr=b.r+r,d2=dx*dx+dz*dz;if(d2<rr*rr&&e.pos.y<b.y1&&e.pos.y+h>b.y0){const d=Math.sqrt(d2)||.001;e.pos.x=b.x+dx/d*rr;e.pos.z=b.z+dz/d*rr}}}
// ---------------- meshes
// ---- roads: real road surfaces that follow the hills (asphalt, edge lines, a dashed centre line and kerbs)
function roadSamples(i,step){
 const P=PATH.get(i);const n=Math.max(2,Math.ceil(P.len/step));const out=[];
 for(let k=0;k<=n;k++){
  const t=k/n,p=roadPointAt(i,t),e=.006;
  const q1=roadPointAt(i,Math.max(0,t-e)),q2=roadPointAt(i,Math.min(1,t+e));
  let tx=q2.x-q1.x,tz=q2.z-q1.z;const l=hyp(tx,tz)||1;tx/=l;tz/=l;
  out.push({x:p.x,z:p.z,nx:-tz,nz:tx,s:t*P.len});
 }
 return out;
}
// how high the road is `o` metres from its middle: the ground, but never more than a gentle slope below the middle
const edgeH=(S,o,x,z)=>{if(S.y===undefined)S.y=roadH(S.x,S.z);const h=roadH(x,z);return h<S.y-1.2&&S.y<h+9?Math.max(h,S.y-.22*Math.abs(o)):Math.max(h,S.y-.35*Math.abs(o))};
function roadBank(arr,S){for(const q of[-1,1])for(let i=0;i<S.length-1;i++){const e=T=>{const x=T.x+T.nx*4*q,z=T.z+T.nz*4*q,y=edgeH(T,4,x,z),g=H(x,z),d=deckAt(x,z)!==null;return[x,y+.2,z,g,d?0:y-g]},a=e(S[i]),b=e(S[i+1]);if(a[4]<.12&&b[4]<.12||a[4]===0||b[4]===0||a[3]<.4)continue;const o=T=>{const k=Math.min(3,T[4]*1.1);return k},A2=[a[0]+S[i].nx*q*o(a),0,a[2]+S[i].nz*q*o(a)],B2=[b[0]+S[i+1].nx*q*o(b),0,b[2]+S[i+1].nz*q*o(b)];A2[1]=H(A2[0],A2[2])-.25;B2[1]=H(B2[0],B2[2])-.25;arr.push(a[0],a[1],a[2],...A2,...B2,a[0],a[1],a[2],...B2,b[0],b[1],b[2])}}
// a band across the road from offset lo to offset hi (metres to the side), on top of the ground
function roadBand(arr,S,lo,hi,lift,onlyIf){
 const put=(S,o)=>{const x=S.x+S.nx*o,z=S.z+S.nz*o;return[x,edgeH(S,o,x,z)+lift,z]};
 for(let i=0;i<S.length-1;i++){
  const A=S[i],B=S[i+1];if(onlyIf&&!(onlyIf(A)&&onlyIf(B)))continue;
  const v=[put(A,hi),put(A,lo),put(B,lo),put(B,hi)];
  if(v.some(q=>q[1]-lift<.6))continue;      // not on land (water or the very edge of the beach)
  for(const k of[0,1,2,0,2,3])arr.push(v[k][0],v[k][1],v[k][2]);
 }
}
// a round patch of road: fills the corners where roads meet and rounds off the end of a road at a district gate
function roadDisc(arr,x,z,r,lift){
 const y0=roadH(x,z),rim=a=>{let q=0;while(q+.35<=r&&Math.abs(roadH(x+Math.cos(a)*(q+.35),z+Math.sin(a)*(q+.35))-y0)<.5+q*.34)q+=.35;return q};
 const n=18,R=[0,.38,.7,1];for(let k=0;k<n;k++){const a0=k/n*6.2832,a1=(k+1)/n*6.2832,P=(a,q)=>{const k=rim(a)*q,px=x+Math.cos(a)*k,pz=z+Math.sin(a)*k;return[px,roadH(px,pz)+lift,pz]};
  for(let m=0;m<3;m++){const A=P(a0,R[m]),B=P(a0,R[m+1]),C=P(a1,R[m+1]),D=P(a1,R[m]);arr.push(...A,...B,...C);if(m)arr.push(...A,...C,...D)}}
}
function buildRoads(){
 const grp=new THREE.Group();
 const bands={asph:[],edge:[],dash:[],kerb:[],bank:[]};
 const juncs=ROAD_NODES.filter(n=>n.deg>=3),ends=ROAD_NODES;
 const nearJ=(x,z,r)=>{for(const j of juncs)if((x-j.x)**2+(z-j.z)**2<r*r)return true;return false};
 const nearN=(x,z,r)=>{for(const j of ends)if((x-j.x)**2+(z-j.z)**2<r*r)return true;return false};
 for(const[a,b,idx]of ROADS){
  const S=roadSamples(idx,1.2);
  roadBand(bands.asph,S,-3.4,3.4,.12);                              // the road surface
  roadBand(bands.edge,S,3.05,3.3,.14,A=>!nearJ(A.x,A.z,6.8));        // white edge lines (not across a junction)
  roadBand(bands.edge,S,-3.3,-3.05,.14,A=>!nearJ(A.x,A.z,6.8));
  roadBand(bands.dash,S,-.14,.14,.15,A=>A.s%7.2<3.6&&!nearN(A.x,A.z,6.5));   // dashed centre line
  roadBand(bands.kerb,S,3.4,4.0,.2,A=>!nearJ(A.x,A.z,6.4));           // kerbs on both sides
  roadBand(bands.kerb,S,-4.0,-3.4,.2,A=>!nearJ(A.x,A.z,6.4));roadBank(bands.bank,S);
 }
 for(const n of ROAD_NODES)roadDisc(bands.asph,n.x,n.z,n.deg>=3?5.6:3.5,.12);
 const mats={asph:'#4a4d54',edge:'#eef0f2',dash:'#f2c94c',kerb:'#c9bd9c',bank:'#7d7360'};
 for(const k in bands){
  if(!bands[k].length)continue;
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(bands[k],3));geo.computeVertexNormals();if(k!=='bank'){const a=geo.attributes.normal,q=geo.attributes.position.array;for(let i=0;i<a.count;i+=3){if(a.getY(i)<0)for(let k=0;k<3;k++){const o=i*3+3+k,t=q[o];q[o]=q[o+3];q[o+3]=t}for(let k=0;k<3;k++)a.setXYZ(i+k,0,1,0)}}   // one even surface, no facets

  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:mats[k],side:THREE.DoubleSide}));m.receiveShadow=true;grp.add(m);
 }
 return grp;
}


// ---------- v69: map-cell splitting. One giant InstancedMesh can never be frustum-culled (any one instance on screen draws all of them
// and the shadow pass draws them all again). Splitting by map cell lets the GPU skip every cell that is off screen. `lists` are meshes that
// share one instance order (a tree has a trunk and two crowns); `where[i]` is the original instance i's [cell, slot].
export function splitInstanced(lists,cell,scene,kindOf,listsOf){
 const first=lists[0],n=first.count,arr=first.instanceMatrix.array;
 const buckets=new Map();
 for(let i=0;i<n;i++){const k=Math.floor(arr[i*16+12]/cell)+','+Math.floor(arr[i*16+14]/cell)+(kindOf?','+kindOf(i):'');let b=buckets.get(k);if(!b)buckets.set(k,b=[]);b.push(i)}
 const groups=[],where=new Array(n),all=[];
 for(const idx of buckets.values()){
   const g={meshes:[]};
  for(const im of kindOf?listsOf(kindOf(idx[0])):lists){
   const m=new THREE.InstancedMesh(im.geometry,im.material,idx.length),dst=m.instanceMatrix.array,src=im.instanceMatrix.array;
   for(let j=0;j<idx.length;j++)dst.set(src.subarray(idx[j]*16,idx[j]*16+16),j*16);
   if(im.instanceColor){const cs=im.instanceColor.array,cd=new Float32Array(idx.length*3);for(let j=0;j<idx.length;j++){cd[j*3]=cs[idx[j]*3];cd[j*3+1]=cs[idx[j]*3+1];cd[j*3+2]=cs[idx[j]*3+2]}m.instanceColor=new THREE.InstancedBufferAttribute(cd,3)}
   m.castShadow=im.castShadow;m.receiveShadow=im.receiveShadow;m.renderOrder=im.renderOrder;
   m.instanceMatrix.needsUpdate=true;m.userData.orig=dst.slice();m.matrixAutoUpdate=false;m.updateMatrix();m.computeBoundingSphere();
   scene.add(m);g.meshes.push(m);all.push(m)}
  const gi=groups.length;groups.push(g);idx.forEach((src,j)=>{where[src]=[gi,j]})}
 for(const im of lists){if(im.parent)im.parent.remove(im);im.dispose&&im.dispose()}
 return {groups,where,all}}
function hideInst(st,i){if(!st)return;const w=st.where[i];if(!w)return;for(const m of st.groups[w[0]].meshes){m.instanceMatrix.array.fill(0,w[1]*16,w[1]*16+16);m.instanceMatrix.needsUpdate=true}}
function restoreInst(st){if(!st)return;for(const m of st.all){m.instanceMatrix.array.set(m.userData.orig);m.instanceMatrix.needsUpdate=true}}

// v69: the terrain in 8 x 8 tiles, each in three levels of detail. Tiles off screen are culled
// and far tiles draw a quarter of the triangles. A short skirt hangs from every tile edge so a detail change never opens a crack.
export const LODK={value:1};   // how far detail reaches: less on Low, more on Ultra
// v70: foliage sway. The vertex shader bends crowns and grass by their height above the base; `a` is 0 when the setting is off.
export const WIND={t:{value:0},a:{value:1},p:{value:new THREE.Vector3(0,-999,0)}};
// v71: the rendered ground (height and colour at every vertex), so the grass can sit exactly on the terrain surface and only grow on green ground
export let terrainGrid=null;
export function terrainHeight(x,z){const g=terrainGrid;if(!g)return 0;const f=(g.N)/(2*g.half),fx=(x+g.half)*f,fz=(z+g.half)*f;let ix=Math.floor(fx),iz=Math.floor(fz);if(ix<0||iz<0||ix>=g.N||iz>=g.N)return -50;const tx=fx-ix,tz=fz-iz,r=g.N+1,a=g.Y[iz*r+ix],b=g.Y[iz*r+ix+1],c=g.Y[(iz+1)*r+ix],d=g.Y[(iz+1)*r+ix+1];return (a*(1-tx)+b*tx)*(1-tz)+(c*(1-tx)+d*tx)*tz}
export function terrainColor(x,z,out){const g=terrainGrid;if(!g)return false;const f=g.N/(2*g.half),ix=Math.round((x+g.half)*f),iz=Math.round((z+g.half)*f);if(ix<0||iz<0||ix>g.N||iz>g.N)return false;const i=(iz*(g.N+1)+ix)*3;out[0]=g.col[i];out[1]=g.col[i+1];out[2]=g.col[i+2];return true}
function sway(mat,base,k){
 mat.onBeforeCompile=sh=>{wetPatch(sh);sh.uniforms.uWindT=WIND.t;sh.uniforms.uWindA=WIND.a;
  sh.vertexShader='uniform float uWindT;uniform float uWindA;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {float ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;float hh=max(position.y-${base.toFixed(2)},0.);float w=sin(uWindT*1.6+ph)+.5*sin(uWindT*3.1+ph*1.7);transformed.x+=w*hh*${k.toFixed(3)}*uWindA;transformed.z+=cos(uWindT*1.3+ph)*hh*${(k*.6).toFixed(3)}*uWindA;}`)};
 mat.customProgramCacheKey=()=>'sway'+base+'_'+k}
function splitTerrain(geo,N,size,g){
 const per=48,T=N/per,P=geo.attributes.position.array,C=geo.attributes.color.array,Nm=geo.attributes.normal.array,row=N+1;
 const mk=(step)=>{const idx=[],s=step,v=per+1,id=(i,j)=>j*v+i;
  for(let j=0;j<per;j+=s)for(let i=0;i<per;i+=s){const a=id(i,j),b=id(i+s,j),c=id(i,j+s),d=id(i+s,j+s);idx.push(a,c,b,b,c,d)}
  // skirts: 4 edges, vertices after the tile grid (v*v + k)
  const base=v*v;let k=0;const edge=(list)=>{for(let q=0;q<list.length-1;q++){const a=list[q],b=list[q+1],sa=base+k+q,sb=base+k+q+1;idx.push(a,sa,b,b,sa,sb,a,b,sa,b,sb,sa)}k+=list.length};
  const top=[],bot=[],lef=[],rig=[];for(let i=0;i<v;i++){top.push(id(i,0));bot.push(id(i,per));lef.push(id(0,i));rig.push(id(per,i))}
  edge(top);edge(bot);edge(lef);edge(rig);return idx};
 const idx0=mk(1),idx1=mk(2),idx2=mk(4);
 const mat=new THREE.MeshLambertMaterial({vertexColors:true}),tiles=[];
 for(let tz=0;tz<T;tz++)for(let tx=0;tx<T;tx++){
  const v=per+1,nv=v*v+4*v,pos=new Float32Array(nv*3),col=new Float32Array(nv*3),nor=new Float32Array(nv*3);
  for(let j=0;j<v;j++)for(let i=0;i<v;i++){const s=((tz*per+j)*row+(tx*per+i))*3,d=(j*v+i)*3;for(let q=0;q<3;q++){pos[d+q]=P[s+q];col[d+q]=C[s+q];nor[d+q]=Nm[s+q]}}
  let k=v*v;const sk=(srcI)=>{const s=srcI*3,d=k*3;pos[d]=pos[s];pos[d+1]=pos[s+1]-4;pos[d+2]=pos[s+2];col[d]=col[s];col[d+1]=col[s+1];col[d+2]=col[s+2];nor[d]=nor[s];nor[d+1]=nor[s+1];nor[d+2]=nor[s+2];k++};
  for(let i=0;i<v;i++)sk(i);for(let i=0;i<v;i++)sk(per*v+i);for(let i=0;i<v;i++)sk(i*v);for(let i=0;i<v;i++)sk(i*v+per);
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(pos,3));ge.setAttribute('color',new THREE.BufferAttribute(col,3));ge.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  const g0=ge,g1=new THREE.BufferGeometry(),g2=new THREE.BufferGeometry();for(const q of[g1,g2])for(const k of['position','color','normal'])q.setAttribute(k,ge.attributes[k]);g0.setIndex(new THREE.BufferAttribute(new Uint16Array(idx0),1));g1.setIndex(new THREE.BufferAttribute(new Uint16Array(idx1),1));g2.setIndex(new THREE.BufferAttribute(new Uint16Array(idx2),1));
  g0.computeBoundingSphere();g1.boundingSphere=g2.boundingSphere=g0.boundingSphere;
  const m0=new THREE.Mesh(g0,mat);m0.receiveShadow=true;m0.matrixAutoUpdate=false;m0.updateMatrix();g.add(m0);
  const cx=pos[((per>>1)*v+(per>>1))*3],cz=pos[((per>>1)*v+(per>>1))*3+2];
  tiles.push({m0,L:[g0,g1,g2],cx,cz,l:0})}
 // v120: one mesh a tile that swaps its shape (the lobby used to switch the hidden copy of a far tile back on, and most of the island was drawn twice)
 return {tiles,update(x,z){for(const t of tiles){const d=hyp(t.cx-x,t.cz-z)/LODK.value,h=t.l,l=d>(h>1?320:350)?2:d>(h>0?165:190)?1:0;if(l!==h){t.l=l;t.m0.geometry=t.L[l]}}}}}

// v97 tree and rock shapes. Pines are five ragged skirts of branches, broadleaf trees are a cluster of leafy clumps; both carry their own light and shade.
const NOPE=new THREE.Matrix4().makeScale(0,0,0);
function joined(parts){let n=0;for(const g of parts)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;for(const g of parts){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);C.set(g.attributes.color.array,o*3);o+=g.attributes.position.count}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));return g}
let treeLod=[];const TREE_LOD=105;
function treeShapes(lite){
 const shade=(g,f)=>{const a=g.attributes.position,c=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const k=f(a.getX(i),a.getY(i),a.getZ(i));c[i*3]=c[i*3+1]=c[i*3+2]=k}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};
 const pine=[];for(let k=0;k<5;k++){const R=2.05-k*.36,h=2.5-k*.16,y=2.1+k*1.42,n=lite?6:11,v=[];for(let i=0;i<n;i++){const a=i/n*6.283+k*.7,b=(i+1)/n*6.283+k*.7,m=(a+b)/2,r2=R*(.62+.07*((i*7+k)%3)),y1=y-.42-.1*((i*5+k*3)%3);const T=[0,y+h,0],A=[Math.cos(a)*R*.86,y+.12,Math.sin(a)*R*.86],B=[Math.cos(b)*R*.86,y+.12,Math.sin(b)*R*.86],M=[Math.cos(m)*(R+.18),y1,Math.sin(m)*(R+.18)],U=[0,y+.35,0];if(lite)v.push(...T,B[0]*1.1,y-.2,B[2]*1.1,A[0]*1.1,y-.2,A[2]*1.1);else v.push(...T,...M,...A,...T,...B,...M,...U,...A,...M,...U,...M,...B)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();pine.push(shade(g,(x,yy,z)=>{const q=(yy-y+.6)/(h+.6);return .72+.5*q+(k*.03)}))}
 const oak=[];for(const[x,y,z,r]of[[0,5.6,0,2.05],[1.45,4.7,.4,1.45],[-1.3,4.9,.7,1.5],[.2,4.6,-1.5,1.4],[-.5,6.9,-.3,1.35],[.9,6.4,.9,1.2]]){const g=new THREE.IcosahedronGeometry(lite?r*1.1:r,lite?0:1),a=g.attributes.position;for(let i=0;i<a.count;i++){const X=a.getX(i),Yy=a.getY(i),Z=a.getZ(i),k=1+.13*Math.sin(X*3.1+y)*Math.cos(Z*2.7+Yy*2);a.setXYZ(i,X*k+x,Yy*k*.88+y,Z*k+z)}g.computeVertexNormals();oak.push(shade(g,(X,Yy)=>.7+.42*clamp((Yy-3.4)/4.4,0,1)))}
 return[joined(pine),joined(oak)]}
// v120: one bush for the whole map: five round clumps, dark underneath and light on top, with no hard edges
export function bushShape(){const P=[];for(const[x,y,z,r]of[[0,.42,0,.62],[.52,.28,.16,.44],[-.48,.30,.20,.46],[.10,.26,-.50,.44],[-.16,.24,.52,.40]]){const g=new THREE.IcosahedronGeometry(r,P.length?0:1),a=g.attributes.position,c=new Float32Array(a.count*3),n=g.attributes.normal;for(let i=0;i<a.count;i++){const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),k=1+.10*Math.sin(X*13+z*9)*Math.cos(Z*11+Y*7),l=hyp(hyp(X,Y),Z)||1;a.setXYZ(i,X*k+x,Math.max(-.1,Y*k*.9+y),Z*k+z);n.setXYZ(i,X/l,Y/l,Z/l);const q=.78+.50*clamp((Y*k+y)/.95,0,1);c[i*3]=c[i*3+1]=c[i*3+2]=q}g.setAttribute('color',new THREE.BufferAttribute(c,3));P.push(g)}return joined(P)}
// a flower: a stem, five petals and a middle. The petals take the colour of the instance, the green is in the shape
export function flowerShape(){const v=[],n=[],c=[],tri=(a,b,d,k)=>{v.push(...a,...b,...d);for(let i=0;i<3;i++){n.push(0,1,0);c.push(...k)}},H0=.42;tri([-.018,0,0],[.018,0,0],[0,H0,0],[.55,1.25,.42]);tri([0,0,-.018],[0,0,.018],[0,H0,0],[.55,1.25,.42]);tri([0,.08,0],[.16,.17,.05],[.05,.14,.12],[.55,1.25,.42]);for(let i=0;i<5;i++){const a=i/5*6.283,p=(q,r,y)=>[Math.cos(a+q)*r,H0+y,Math.sin(a+q)*r];tri([0,H0,0],p(.52,.14,.07),p(-.52,.14,.07),[.9,.9,.9]);tri(p(-.52,.14,.07),p(.52,.14,.07),p(0,.21,.10),[1.12,1.12,1.12])}for(let i=0;i<5;i++){const a=i/5*6.283,b=(i+1)/5*6.283;tri([0,H0+.06,0],[Math.cos(b)*.05,H0+.035,Math.sin(b)*.05],[Math.cos(a)*.05,H0+.035,Math.sin(a)*.05],[1,.85,.3])}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g}
// leaves and petals are lit from above on both sides, or their undersides turn black
export function upLit(m){const f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{if(f)f(s,r);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))};const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>(k?k.call(m):'')+'up';return m}
function rockShape(){const g=new THREE.IcosahedronGeometry(1,1),a=g.attributes.position,c=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=.9+.2*Math.sin(x*5.3+z*2.1)*Math.cos(y*4.1-z*3)+(Math.abs(x)>.62?-.08:.05);a.setXYZ(i,x*k,Math.max(-.7,y*k*(y>0?1.05:.8)),z*k)}
 for(let i=0;i<a.count;i+=3){const top=(a.getY(i)+a.getY(i+1)+a.getY(i+2))/3,moss=top>.72,sh=.86+.2*(((i/3)*7)%5)/5;for(let j=0;j<3;j++){const o=(i+j)*3;c[o]=(moss?.3:.27)*sh;c[o+1]=(moss?.42:.265)*sh;c[o+2]=(moss?.16:.25)*sh}}g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return g}

export function buildMeshes(scene,quality={}){
 const g=new THREE.Group();scene.add(g);
 const N=384,size=HALF*2;
 const geo=new THREE.PlaneGeometry(size,size,N,N);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position,col=new Float32Array(pos.count*3);const c=new THREE.Color(),C2=new THREE.Color(),C3=new THREE.Color();
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);const h=H(x,z);pos.setY(i,h);if(h>1.5){const rd=roadDist(x,z);if(rd<4.6&&deckAt(x,z)===null)pos.setY(i,h-.3*(1-sstep(2.2,4.6,rd)))}
  const[gx,gz]=slope(x,z);const sl=hyp(gx,gz);const n=fbm(x*.08,z*.08);
  if(h<-.2)c.set('#c9c08c').lerp(new THREE.Color('#4a9a8a'),clamp(-h/2.2,0,1)*(.45+.55*n)).lerp(new THREE.Color('#14304a'),clamp((-h-2)/9,0,1));
  else if(h<1.2)c.set('#e3d39a').lerp(new THREE.Color('#d6c283'),n);
  else if((hyp(x,z)>330&&ISLETS.some(I=>I.k==='grey'&&hyp(x-I.x,z-I.z)<I.r*1.4)))c.set('#8b8579').lerp(new THREE.Color('#6f6a60'),n);
  else{const pn=vnoise(x*.035+9,z*.035+4);c.set('#74c84c').lerp(new THREE.Color('#4ea23a'),n*1.3).lerp(new THREE.Color('#9ad45a'),clamp(.5-n,0,.5)).lerp(new THREE.Color('#3f8a42'),clamp((pn-.5)*2,0,.7)).lerp(new THREE.Color('#b8d860'),clamp((.35-pn)*2,0,.32));
   // v120: sand, grass, rock and snow run into each other instead of stopping at a saw-tooth line
   c.lerp(C2.set('#e3d39a').lerp(C3.set('#d6c283'),n),1-sstep(1.2,2.9,h)).lerp(C2.set('#8b8579').lerp(C3.set('#6f6a60'),n),Math.max(sstep(.58,.98,sl),sstep(21,28,h))).lerp(C2.set('#f2f5f7').lerp(C3.set('#cfd8de'),n*.5),sstep(31,36.5,h))}
  {const dk=deckAt(x,z);if(h>1.8&&h<34&&(dk===null||dk-h<.8)){const rd=roadDist(x,z);if(rd<4.2)c.lerp(new THREE.Color(rd<2.6?'#4b4e55':'#c4b89a'),clamp((4.2-rd)/1.2,0,1)*.95)}}
  for(const p of POIS){const d=hyp(x-p.x,z-p.z);if(d<ringR(p)-3&&h>1.8){const pv=/city|mall|warehouse|base|gas|fort|stadium|apartments|tower|diner|hotel/.test(p.type);c.lerp(new THREE.Color(pv?'#a8a79c':p.type==='farm'?'#a9a45a':'#7fbf57').offsetHSL(0,0,(n-.5)*.12),sstep(ringR(p)-3,p.r*.5,d)*(pv?.72:.6))}}
  {const fk=h>1.8&&h<34?fungusAt(x,z):0;if(fk>0){const th=lastSite.theme,gc=new THREE.Color(th.ground).lerp(new THREE.Color(th.glow[0]),clamp((n-.5)*1.6,0,.3)),rdm=clamp((roadDist(x,z)-2.6)/1.6,0,1);c.lerp(gc,fk*.85*rdm)}} // the fungus stains the ground but leaves the roads alone
  for(const nd of ROAD_NODES){if(!nd.gate)continue;const d=hyp(x-nd.x,z-nd.z);if(d<11&&h>1.8)c.lerp(new THREE.Color('#9a9a96'),sstep(11,5,d)*.8)}
  {const rv=riverAt(x,z);if(rv&&!rv.R.level&&rv.d<rv.R.hw+rv.R.bank+2)c.lerp(new THREE.Color('#5f5b4a'),.7)}
  {const bd=hyp(x-BEACH.x,z-BEACH.z);if(bd<BEACH.r)c.lerp(new THREE.Color('#f6eccb'),.5*(1-sstep(BEACH.r-6,BEACH.r,bd)))}
  col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
 {const W1=N+1,t=col.slice();for(let j=1;j<N;j++)for(let i=1;i<N;i++){const o=(j*W1+i)*3;for(let k=0;k<3;k++){const q=o+k;col[q]=t[q]*.36+(t[q-3]+t[q+3]+t[q-W1*3]+t[q+W1*3])*.11+(t[q-W1*3-3]+t[q-W1*3+3]+t[q+W1*3-3]+t[q+W1*3+3])*.05}}}
 geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
 {const Y=new Float32Array(pos.count);for(let i=0;i<pos.count;i++)Y[i]=pos.getY(i);terrainGrid={Y,col,N,half:HALF}}
 const tt=splitTerrain(geo,N,size,g);const terrain=tt.tiles[0].m0;geo.dispose();
 g.add(buildRoads());
 const water=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),makeSeaMaterial(buildSeaDepth(H,HALF,520),HALF));water.rotation.x=-Math.PI/2;water.position.y=WATER;water.renderOrder=0;g.add(water);
 for(const R of RIVERS){if(R.level)continue;let n=0;while(n<R.ws.length&&R.ws[n]>=.03)n++;g.add(makeRiverMesh(R.path.slice(0,n),R.ws.slice(0,n),R.ribbon,water.material))}   // the ribbon stops at the shoreline; the sea covers the rest
 // boxes
 const bg=new THREE.BoxGeometry(1,1,1),bm=surfMat();
 const im=new THREE.InstancedMesh(bg,bm,boxVis.length);const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),ps=new THREE.Vector3();
 boxVis.forEach((b,i)=>{ps.set((b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2);sc.set(b.x1-b.x0,b.y1-b.y0,b.z1-b.z0);m4.compose(ps,q,sc);im.setMatrixAt(i,m4);im.setColorAt(i,packKind(c.set(b.c),b.k))});
 im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;im.castShadow=im.receiveShadow=true;
 boxInst=splitInstanced([im],110,g);
 // trees
 const trunkG=new THREE.CylinderGeometry(.17,.4,4.4,8,3);trunkG.translate(0,2.2,0);{const a=trunkG.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i);if(y<.2){a.setX(i,a.getX(i)*1.45);a.setZ(i,a.getZ(i)*1.45)}}trunkG.computeVertexNormals()}const[pineG,oakG]=treeShapes();
 // v120: the trunk is part of the crown's mesh, so a group of trees is one draw instead of two. Its colour is stored below zero, which tells the shader not to tint it with the leaves
 const bark=(t,c)=>{const g=t.toNonIndexed();g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3),q=new THREE.Color(c);for(let i=0;i<n;i++){a[i*3]=-q.r;a[i*3+1]=-q.g;a[i*3+2]=-q.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g},pineT=joined([pineG,bark(trunkG,'#6b4a2b')]),oakT=joined([oakG,bark(trunkG,'#6b4a2b')]);
 const cm=new THREE.InstancedMesh(pineT,new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true}),treeList.length);
 const cm2=new THREE.InstancedMesh(oakT,new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true}),treeList.length);
 sway(cm.material,1.6,.014);sway(cm2.material,2.6,.02);for(const m of[cm.material,cm2.material]){const f=m.onBeforeCompile,k=m.customProgramCacheKey;m.onBeforeCompile=(sh,r)=>{f(sh,r);sh.vertexShader=sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_COLOR\n if(color.r<0.)vColor.rgb=-color.rgb;\n#endif')};m.customProgramCacheKey=()=>k()+'bark'}
 treeList.forEach((t,i)=>{ps.set(t.x,t.y0-.2,t.z);const oak=t.kind===1;q.setFromAxisAngle(sc.set(0,1,0),t.x*3+t.z);sc.set(t.sc,t.sc*(oak?.92:1),t.sc);m4.compose(ps,q,sc);cm.setMatrixAt(i,oak?NOPE:m4);cm2.setMatrixAt(i,oak?m4:NOPE);q.identity();const cc=fungusAt(t.x,t.z)>.2?c.set(lastSite.theme.caps[i%3]).offsetHSL(0,-.1,hash(i,9)*.1-.05):t.kind?c.set('#3d7a44').offsetHSL(0,0,hash(i,5)*.06):c.set('#4f9a3a').offsetHSL(0,0,hash(i,9)*.08);cm.setColorAt(i,cc);cm2.setColorAt(i,cc)});
 [cm,cm2].forEach(m=>{m.instanceMatrix.needsUpdate=true;m.castShadow=m.receiveShadow=true});cm.instanceColor.needsUpdate=true;cm2.instanceColor.needsUpdate=true;
 // v97: a square holds only pines or only oaks (no hidden second crown), and far squares use light copies of the shapes
 decorInst.tree=splitInstanced([cm,cm2],90,g,i=>treeList[i].kind===1?1:0,k=>k?[cm2]:[cm]);
 {const[pf,of]=treeShapes(true),tf=new THREE.CylinderGeometry(.17,.45,4.4,5,1,true).translate(0,2.2,0),tb=bark(tf,'#6b4a2b'),far=new Map([[pineT,joined([pf,tb])],[oakT,joined([of,tb])]]);
  treeLod=decorInst.tree.all.map(m=>{const s=m.boundingSphere;return{m,n:m.geometry,f:far.get(m.geometry),x:s.center.x,z:s.center.z}})}
 const rm=new THREE.InstancedMesh(rockShape(),new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,flatShading:true}),rockList.length);
 rockList.forEach((r,i)=>{ps.set(r.x,r.y0+r.sc*.4,r.z);q.setFromEuler(new THREE.Euler(0,r.rot*2,0));sc.set(r.r*1.05,r.sc*.8,r.r*1.05);m4.compose(ps,q,sc);rm.setMatrixAt(i,m4)});q.identity();rm.castShadow=rm.receiveShadow=true;
 decorInst.rock=splitInstanced([rm],160,g);
 const clouds=null;   // v102: the clouds are in the sky now (weather.js)
 return {group:g,water,terrain,updateLod:(x,z)=>{tt.update(x,z);for(const t of treeLod){const g=hyp(t.x-x,t.z-z)>TREE_LOD*LODK.value?t.f:t.n;if(t.m.geometry!==g)t.m.geometry=g}}};
}
export {treeList,rockList};
// v28 scenery: street lamps every ~42 m along each road (on the verge, never in the carriageway), and grass tufts in open ground
export function lampSpots(){
 const out=[];
 for(const [a,b,idx] of ROADS){const P=PATH.get(idx);if(!P)continue;
  for(let s=14;s<P.len-10;s+=42){const t=s/P.len;const p=roadPointAt(idx,t);const side=((idx*7)%2?1:-1);
   const x=p.x-p.dz*5.2*side,z=p.z+p.dx*5.2*side;
   if(H(x,z)<2.2||roadDist(x,z)>7)continue;
   if(buildings.some(q=>Math.abs(x-q.x)<q.w/2+1.5&&Math.abs(z-q.z)<q.d/2+1.5))continue;
   out.push({x,z,y:H(x,z)})}}
 return out}
export function addDecor(scene){
 const rng=mulberry32(77),pts=[];
 // v120: bushes stand together in thickets, with open grass between them, and none of them is pink
 const free=(x,z)=>{const h=H(x,z);return!(h<2.4||h>26||hyp(x-16,z-32)<44||roadDist(x,z)<5.5||hyp(...slope(x,z))>.6||POIS.some(p=>hyp(x-p.x,z-p.z)<p.r*.85))};
 for(let i=0;i<150&&pts.length<430;i++){const a=rng()*6.283,r=Math.sqrt(rng())*ISL*.92,X=Math.cos(a)*r,Z=Math.sin(a)*r,n=2+(rng()*4|0);if(!free(X,Z))continue;for(let k=0;k<n;k++){const q=rng()*6.283,d=k?1.1+rng()*2.1:0,x=X+Math.cos(q)*d,z=Z+Math.sin(q)*d;if(free(x,z))pts.push([x,H(x,z),z,(k?.5:.8)+rng()*.42,rng()])}}
 const g=bushShape(),m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true}),pts.length);
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),ps=new THREE.Vector3(),c=new THREE.Color();
 pts.forEach((p,i)=>{ps.set(p[0],p[1]-.06,p[2]);q.setFromAxisAngle(sc.set(0,1,0),p[4]*9);sc.set(p[3]*1.15,p[3],p[3]*1.15);m4.compose(ps,q,sc);m.setMatrixAt(i,m4);m.setColorAt(i,fungusAt(p[0],p[2])>.2?c.set(lastSite.theme.glow[i%2]).offsetHSL(0,-.1,(p[4]-.5)*.2):c.set(p[4]<.4?'#4a9a3c':p[4]<.75?'#3f8a3f':'#5aa844').offsetHSL(0,0,(p[4]-.5)*.05))});q.identity();m.receiveShadow=true;
 m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;scene.add(m);

 const anim=[];const mk=(g,c,x,y,z,sx,sy,sz,rx,ry,rz,em)=>{const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial(Object.assign({color:c,flatShading:true},em?{emissive:em,emissiveIntensity:.8}:{})));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx||0,ry||0,rz||0);return m};
 const BX=new THREE.BoxGeometry(1,1,1),CY=new THREE.CylinderGeometry(.5,.5,1,18),SP=new THREE.SphereGeometry(.5,16,12),TO=new THREE.TorusGeometry(1,.04,6,40);
 const signTex=(text,bg,fg)=>{const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,128);x.strokeStyle=fg;x.lineWidth=8;x.strokeRect(6,6,500,116);x.fillStyle=fg;x.font='900 64px Arial Black,Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';let fs=64;while(x.measureText(text).width>470&&fs>20){fs-=4;x.font='900 '+fs+'px Arial Black,Impact,sans-serif'}x.fillText(text,256,68);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
 const clockTex=()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#f5efe0';x.beginPath();x.arc(128,128,124,0,6.283);x.fill();x.strokeStyle='#222';x.lineWidth=8;x.stroke();x.fillStyle='#222';for(let i=0;i<12;i++){const a=i/12*6.283;x.fillRect(128+Math.sin(a)*100-4,128-Math.cos(a)*100-4,8,8)}x.lineWidth=10;x.lineCap='round';x.beginPath();x.moveTo(128,128);x.lineTo(128,60);x.stroke();x.beginPath();x.moveTo(128,128);x.lineTo(176,150);x.stroke();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
 for(const l of landmarks){
  const g=new THREE.Group();g.position.set(l.x,l.y,l.z);
  if(l.k==='sign'){const m=new THREE.Mesh(new THREE.PlaneGeometry(l.w,l.h),new THREE.MeshBasicMaterial({map:signTex(l.text,l.bg,l.fg),side:THREE.DoubleSide}));m.rotation.y=l.rot;m.position.set(l.x,l.y,l.z);scene.add(m);continue}
  if(l.k==='clock'){const tex=clockTex();for(const[ox,oz,ry]of[[0,3.25,0],[0,-3.25,Math.PI],[3.25,0,Math.PI/2],[-3.25,0,-Math.PI/2]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(l.h*1.6,l.h*1.6),new THREE.MeshBasicMaterial({map:tex,transparent:true}));m.position.set(ox,0,oz);m.rotation.y=ry;g.add(m)}scene.add(g);continue}
  if(l.k==='burger'){const bg=new THREE.Group();bg.add(mk(CY,'#e0a050',0,0,0,4.6,1,4.6));bg.add(mk(CY,'#5a3418',0,.85,0,4.8,.8,4.8));bg.add(mk(BX,'#ffd23d',0,1.35,0,4.9,.22,4.9));bg.add(mk(CY,'#58c04a',0,1.6,0,5.2,.4,5.2));bg.add(mk(CY,'#e03a2a',0,2,0,4.8,.35,4.8));bg.add(mk(SP,'#e8a04a',0,2.5,0,4.9,3.4,4.9));for(let i=0;i<7;i++){const a=i*.9;bg.add(mk(SP,'#fff3d0',Math.cos(a)*1.4,3.5+Math.sin(i*2)*.15,Math.sin(a)*1.4,.35,.2,.35))}g.add(bg);scene.add(g);anim.push(t=>{bg.rotation.y=t*.9;bg.position.y=Math.sin(t*1.6)*.25});continue}
  if(l.k==='wheel'){const w=new THREE.Group();w.add(mk(TO,'#ffffff',0,0,0,8,8,8,0,0,0));w.children[0].scale.set(8,8,8);const gl=[];for(let i=0;i<8;i++){const sp=mk(BX,'#e0e6ee',0,0,0,.15,16,.15,0,0,i/8*Math.PI);w.add(sp)}for(let i=0;i<12;i++){const a=i/12*6.283;const gd=new THREE.Group();gd.position.set(Math.cos(a)*8,Math.sin(a)*8,0);gd.add(mk(BX,['#ff4a8a','#ffd23d','#3dd0ff','#6aff8a'][i%4],0,-.8,0,1.6,1.1,1.4));w.add(gd);gl.push(gd)}g.add(w);scene.add(g);anim.push(t=>{w.rotation.z=t*.22;for(const d of gl)d.rotation.z=-w.rotation.z});continue}
  if(l.k==='windmill'){g.add(mk(CY,'#e8dcc0',0,6.5,0,3.4,13,3.4));g.children[0].scale.set(3.4,13,3.4);g.add(mk(SP,'#8a3a2a',0,13.2,0,3.2,2.4,3.2));const bl=new THREE.Group();bl.position.set(0,13,2);for(let i=0;i<4;i++){const b=mk(BX,'#f4f0e6',0,0,0,1.1,7.5,.15,0,0,i*Math.PI/2);b.position.set(-Math.sin(i*Math.PI/2)*3.9,Math.cos(i*Math.PI/2)*3.9,0);bl.add(b)}g.add(bl);scene.add(g);anim.push(t=>{bl.rotation.z=t*.7});continue}
  if(l.k==='silo'){g.add(mk(CY,'#d5dadf',0,5.5,0,5.2,11,5.2));g.add(mk(SP,'#c0392b',0,11,0,5.2,2.6,5.2));scene.add(g);continue}
  if(l.k==='lighthouse'){for(let i=0;i<4;i++){const r=4.8-i*.55;g.add(mk(CY,i%2?'#d93a3a':'#f6f6f6',0,i*5.5+2.75,0,r,5.5,r))}g.add(mk(CY,'#333',0,22.2,0,5,.5,5));g.add(mk(CY,'#fff7a0',0,23.4,0,2.2,2,2.2,0,0,0,'#ffe066'));g.add(mk(SP,'#d93a3a',0,25,0,3,2.4,3));const beam=new THREE.Mesh(new THREE.BoxGeometry(60,1.2,2.6),new THREE.MeshBasicMaterial({color:'#fff3a0',transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));beam.position.set(0,23.4,0);g.add(beam);scene.add(g);anim.push(t=>{beam.rotation.y=t*1.2});continue}
  if(l.k==='turbine'){g.add(mk(CY,'#f4f6f8',0,13,0,1.1,26,1.1));const hub=new THREE.Group();hub.position.set(0,26,.6);for(let i=0;i<3;i++){const th=i*2.094;const b=mk(BX,'#fbfdff',0,0,0,.6,12,.12,0,0,-th);b.position.set(Math.sin(th)*6,Math.cos(th)*6,0);hub.add(b)}g.add(hub);scene.add(g);anim.push(t=>{hub.rotation.z=t*.9});continue}
  if(l.k==='tank'){g.add(mk(CY,'#e9edf1',0,10+l.h/2,0,l.r*2,l.h,l.r*2));g.add(mk(SP,'#e9edf1',0,10+l.h,0,l.r*2,l.r*.9,l.r*2));for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])g.add(mk(BX,'#8e96a0',sx*l.r*.7,5,sz*l.r*.7,.5,10,.5));scene.add(g);continue}
  if(l.k==='flag'){g.add(mk(CY,'#cfcfcf',0,5,0,.25,10,.25));const cl=mk(BX,'#ff3d6a',1.4,9,0,2.8,1.8,.08);g.add(cl);scene.add(g);anim.push(t=>{cl.rotation.y=Math.sin(t*3)*.25;cl.scale.x=2.8+Math.sin(t*5)*.15});continue}
 }
  // ---- v28 scenery: street lamps, grass tufts and a flock of birds
  {const lamps=lampSpots();const pole=new THREE.CylinderGeometry(.09,.12,4.6,7),head=new THREE.BoxGeometry(.5,.22,.5);
   const pm=new THREE.InstancedMesh(pole,new THREE.MeshLambertMaterial({color:'#3f4650'}),Math.max(1,lamps.length));
   const hm=new THREE.InstancedMesh(head,new THREE.MeshLambertMaterial({color:'#fff3c0',emissive:'#ffcc66',emissiveIntensity:.9}),Math.max(1,lamps.length));
   lamps.forEach((l,i)=>{m4.compose(ps.set(l.x,l.y+2.3,l.z),q.identity(),sc.set(1,1,1));pm.setMatrixAt(i,m4);m4.compose(ps.set(l.x,l.y+4.7,l.z),q.identity(),sc.set(1,1,1));hm.setMatrixAt(i,m4)});
   pm.count=lamps.length;hm.count=lamps.length;pm.castShadow=true;scene.add(pm);scene.add(hm);}
  {const gp=[];const gr=mulberry32(91);
   for(let i=0;i<2400;i++){const a=gr()*6.283,r=Math.sqrt(gr())*ISL*.9;const x=Math.cos(a)*r,z=Math.sin(a)*r;const h=H(x,z);
    if(h<2.4||h>22||roadDist(x,z)<5||POIS.some(p=>hyp(x-p.x,z-p.z)<p.r*1.05))continue;
    if(LAKES.some(L=>hyp(x-L.x,z-L.z)<L.r+4))continue;gp.push([x,h,z,.35+gr()*.4])}
   const tuft=new THREE.BufferGeometry();{const v=[],n=[];for(let i=0;i<7;i++){const a=i*2.4,r=.05+.03*(i%3),h=.55+.09*((i*5)%4),x=Math.cos(a)*r,z=Math.sin(a)*r,px=-Math.sin(a)*.035,pz=Math.cos(a)*.035;v.push(x-px,0,z-pz,x+px,0,z+pz,x*4.2,h,z*4.2);n.push(0,1,0,0,1,0,0,1,0)}tuft.setAttribute('position',new THREE.Float32BufferAttribute(v,3));tuft.setAttribute('normal',new THREE.Float32BufferAttribute(n,3))}
   const gm=new THREE.InstancedMesh(tuft,new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),Math.max(1,gp.length));sway(gm.material,0,.35);upLit(gm.material);
   gp.forEach((g,i)=>{m4.compose(ps.set(g[0],g[1],g[2]),q.identity(),sc.set(g[3],g[3],g[3]));gm.setMatrixAt(i,m4);gm.setColorAt(i,fungusAt(g[0],g[2])>.2?c.set(lastSite.theme.caps[i%3]):c.set(['#5fae45','#6fbc4c','#4f9c3e'][i%3]))});
   gm.count=gp.length;gm.instanceColor.needsUpdate=true;gm.instanceMatrix.needsUpdate=true;scene.add(gm);}
  {const flock=[];const br=mulberry32(33);
   const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-1.2,.25,.2,0,0,.5,0,0,0,0,0,.5,1.2,.25,.2],3));bg.computeVertexNormals();
   const flockM=new THREE.InstancedMesh(bg,new THREE.MeshLambertMaterial({color:'#2a2a33',side:THREE.DoubleSide}),14);
   for(let i=0;i<14;i++)flock.push({cx:br()*600-300,cz:br()*600-300,r:60+br()*120,sp:.05+br()*.05,ph:br()*6.283,y:70+br()*40});
   scene.add(flockM);
   anim.push(t=>{for(let i=0;i<flock.length;i++){const f=flock[i];const a=f.ph+t*f.sp;const x=f.cx+Math.cos(a)*f.r,z=f.cz+Math.sin(a)*f.r;
    const yaw=-a+Math.PI/2;const flap=Math.sin(t*6+i)*.25;
    q.setFromEuler(new THREE.Euler(0,yaw,0));m4.compose(ps.set(x,f.y+Math.sin(t*.7+i)*2,z),q,sc.set(2.2,1+flap,2.2));flockM.setMatrixAt(i,m4)}flockM.instanceMatrix.needsUpdate=true})}
 return {update(t){for(const a of anim)a(t)}}
}

// ---------------- building support
// runtime solids (player-built pieces). Removed boxes keep a `gone` flag so grid cells that still list them skip them.
export function addSolid(b){b.circ=false;b.gone=false;boxes.push(b);insertBox(b);return b}
export function removeSolid(b){b.gone=true;const i=boxes.indexOf(b);if(i>=0)boxes.splice(i,1)}
// hide a destroyed static box's instance (zero matrix)
export function hideBox(b){if(hooks.hide)hooks.hide(b);if(!boxInst||b.vi===undefined)return;hideInst(boxInst,b.vi)}
// true if the axis-aligned box overlaps any solid (static boxes, cylinders, pieces)
export function overlapsSolid(x0,y0,z0,x1,y1,z1){
 const cx=(x0+x1)/2,cz=(z0+z1)/2,r=Math.max(x1-x0,z1-z0)/2+1;query(cx,cz,r,_b);
 for(let i=0;i<_b.length;i++){const b=_b[i];
  if(b.circ===false){if(x1>b.x0&&x0<b.x1&&z1>b.z0&&z0<b.z1&&y1>b.y0&&y0<b.y1)return true}
  else{const nx=Math.max(x0,Math.min(b.x,x1)),nz=Math.max(z0,Math.min(b.z,z1));if((nx-b.x)**2+(nz-b.z)**2<b.r*b.r&&y1>b.y0&&y0<b.y1)return true}}
 return false}
// hide a tree or rock: zero its instance matrices and drop its collider
export function removeDecor(kind,c){
 if(!c||c.gone)return;c.gone=true;const arr=kind==='tree'?treeList:rockList;const i=arr.indexOf(c);if(i<0)return;
 hideInst(decorInst[kind],i)}
// v120: flatten everything that grows or lies round a spot (the Kraken makes room for itself)
export function clearDecor(x,z,r){for(const[k,L]of[['tree',treeList],['rock',rockList]])for(const c of L)if(!c.gone&&hyp(c.x-x,c.z-z)<r+(c.r||0)){c.dead=true;removeDecor(k,c)}}
// put every felled tree and rock back (between matches)
export function restoreDecor(){
 if(hooks.restore)hooks.restore();
 for(const kind of['tree','rock'])restoreInst(decorInst[kind]);
 for(const c of[...treeList,...rockList]){c.gone=false;c.dead=false;c.hp=c.maxHp}
 for(const b of wparts){if(b.gone){b.gone=false;boxes.push(b)}b.dead=false;b.hp=b.maxHp}
 for(const bl of BLD){for(const q of bl.parts){if(q.gone){q.gone=false;boxes.push(q)}}bl.collapsed=false;bl.collapsing=false;bl.fallT=0;bl.hurtDone=false;bl.restT=undefined;bl.supLeft=bl.supports.length}
 restoreInst(boxInst)}
