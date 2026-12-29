// Weather (v102): rebuilt from nothing.
//  - Time of day and weather are two separate things. A match has a clock (it starts anywhere from dawn to night), the sun and the moon really cross the sky,
//    and the light, the haze and the colour of everything follow from how high they stand.
//  - The weather is a chain that behaves like weather: fair turns to cloud, cloud to drizzle or rain, rain can build into a thunderstorm, a storm breaks up
//    and leaves wet ground, puddles and sometimes a rainbow. Sea fog likes the night and the early morning.
//  - Everything is a pure function of the match seed and the match time, so all players see the same sky with no messages. Showers come in pulses, the wind
//    gusts and turns, the ground gets wet slowly and dries slower.
//  - Rain stops at roofs (wetness.js), thunder arrives late when the strike was far away, and it sounds different indoors.
import * as THREE from 'three';
import * as W from './world.js';
import {mulberry32,clamp,lerp,Q_TABLE} from './data.js';
import {twisterPlan} from './twister.js';
import {SUN_VEC} from './sunvec.js';
import {WATER_LIGHT,WATER_SKY,WATER_WX} from './water.js';
import {WX,Cover} from './wetness.js';

export const WEATHER_NAMES={clear:'Clear',fair:'Partly cloudy',cloudy:'Overcast',drizzle:'Drizzle',rain:'Rain',storm:'Thunderstorm',fog:'Sea fog',hurricane:'Hurricane'};
export const WEATHER_NAME_NOW=k=>WEATHER_NAMES[k]||'';
export const TRANS=24;             // seconds for one kind of weather to turn into the next
const MATCH_SECS=1800;             // the schedule covers a long match
const FIRST_SECS=75;               // a match never starts in bad weather
const DAY_RATE=12/3600;            // game hours per real second: ten minutes of play are two hours of daylight
const STRIKE_MIN=5,STRIKE_MAX=9;   // seconds between dangerous lightning strikes in a thunderstorm
const BOLT_TOP=230;

const hex=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const mix3=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
const lum=c=>c[0]*.3+c[1]*.59+c[2]*.11;
function smooth(t){return t*t*(3-2*t)}
const ss=(a,b,x)=>smooth(clamp((x-a)/(b-a),0,1));
const n1=(x,s)=>{const i=Math.floor(x),f=x-i,h=k=>{const v=Math.sin(k*127.1+s*311.7)*43758.5453;return v-Math.floor(v)};return lerp(h(i),h(i+1),smooth(f))};   // smooth noise over time, 0..1

// what each kind of weather is made of. cu = heaps of cloud, ov = a closed grey layer, ci = thin high cloud, dark = how heavy the clouds look, rain, wind (m/s),
// gust, fog = how far you can see (m), wet, see = how far bots see, temp = degrees against the season's normal
const KIND={
 clear:   {cu:.24,ov:0,  ci:.35,dark:0,  rain:0,   wind:2.2, gust:.3, fog:900,wet:0,  see:1,   temp:1, coast:0,zap:0},
 fair:    {cu:.56,ov:0,  ci:.55,dark:.05,rain:0,   wind:3.4, gust:.4, fog:860,wet:0,  see:1,   temp:0, coast:0,zap:0},
 cloudy:  {cu:.72,ov:.62,ci:.3, dark:.22,rain:0,   wind:4.4, gust:.45,fog:680,wet:0,  see:.92, temp:-3,coast:0,zap:0},
 drizzle: {cu:.7, ov:.88,ci:0,  dark:.36,rain:.26, wind:4.2, gust:.4, fog:560,wet:.5, see:.78, temp:-5,coast:0,zap:0},
 rain:    {cu:.8, ov:.96,ci:0,  dark:.55,rain:.66, wind:6.5, gust:.5, fog:450,wet:.9, see:.66, temp:-6,coast:0,zap:.12},
 storm:   {cu:1,  ov:1,  ci:0,  dark:.86,rain:1,   wind:10,  gust:.75,fog:390,wet:1,  see:.58, temp:-8,coast:0,zap:1},
 fog:     {cu:.3, ov:.42,ci:.2, dark:.05,rain:0,   wind:1.1, gust:.2, fog:170,wet:.22,see:.42, temp:-4,coast:1,zap:0},
 hurricane:{cu:1, ov:1,  ci:0,  dark:1,  rain:1.25,wind:15,  gust:.8, fog:330,wet:1,  see:.4,  temp:-7,coast:0,zap:.6},
};
// what can follow what, and how likely
const NEXT={clear:[['fair',5],['cloudy',2],['fog',1.4]],fair:[['cloudy',4],['clear',2],['drizzle',1.4],['storm',1]],cloudy:[['drizzle',3],['rain',3],['fair',2],['storm',1.4]],
 drizzle:[['rain',4],['fair',2.4],['cloudy',2]],rain:[['storm',3.4],['fair',3],['drizzle',2]],storm:[['rain',3],['fair',4],['hurricane',1.5]],fog:[['clear',4],['fair',3],['cloudy',2]],hurricane:[['rain',5],['fair',2]]};
const START=[[9.5,3],[11.5,2.4],[14.5,2.6],[16.6,2.6],[6.3,1.4],[18.1,1.3],[21.5,1.2]];   // o'clock, weight
const pick=(r,L)=>{let t=0;for(const x of L)t+=x[1];let x=r()*t;for(const q of L){x-=q[1];if(x<=0)return q[0]}return L[0][0]};
export function weatherSchedule(seed){
 const r=mulberry32((seed|0)+777),hour0=pick(r,START)+(r()-.5)*.8;let k=pick(r,[['clear',4],['fair',4],['cloudy',1.4]]),t=FIRST_SECS;
 const segs=[{k,t0:0,t1:t}];
 while(t<MATCH_SECS){const h=(hour0+t*DAY_RATE)%24,foggy=h<8.5||h>20;k=pick(r,NEXT[k].map(([q,w])=>[q,q==='fog'?(foggy?w*3:w*.35):w]));const d=k==='hurricane'?80+r()*30:70+r()*80;segs.push({k,t0:t,t1:t+d});t+=d}
 return{segs,windA:r()*6.283,hour0,moon:r()};
}

// ---- light: how the sky looks for every height of the sun (degrees). Colours are what the screen shows.
const EL=[
 {e:-16,top:'#030716',mid:'#08112a',hz:'#142244',bot:'#0b1228',sun:0,  sc:'#9db4ff',hemi:.40,hs:'#5f7ccc',hg:'#18213a'},
 {e:-7, top:'#0b1740',mid:'#27376c',hz:'#6d5580',bot:'#1a2140',sun:0,  sc:'#ff9a6a',hemi:.60,hs:'#7f88c0',hg:'#2c3148'},
 {e:-1, top:'#1d3a7a',mid:'#6f73aa',hz:'#f28d5c',bot:'#7a6078',sun:.25,sc:'#ff7a3c',hemi:.84,hs:'#a79ac6',hg:'#4e4a50'},
 {e:5,  top:'#2a58ae',mid:'#8aa3d0',hz:'#ffbe85',bot:'#c9a894',sun:1.25,sc:'#ffa65c',hemi:1.08,hs:'#c2c4e0',hg:'#6a6552'},
 {e:14, top:'#2c69cc',mid:'#84b4ea',hz:'#f6dcbc',bot:'#cfd2cc',sun:1.8,sc:'#ffd29a',hemi:1.2,hs:'#d2e0f8',hg:'#74805a'},
 {e:30, top:'#2b70e0',mid:'#7dbaf6',hz:'#cbe4f6',bot:'#c2e0f1',sun:2.05,sc:'#ffeccb',hemi:1.3,hs:'#dcecff',hg:'#76865c'},
 {e:70, top:'#2467dc',mid:'#6fb2f4',hz:'#c0dff6',bot:'#bcdcf0',sun:2.15,sc:'#fff4e2',hemi:1.34,hs:'#e0eeff',hg:'#78885e'}].map(o=>{const q={};for(const k in o)q[k]=typeof o[k]==='string'?hex(o[k]):o[k];return q});
function lightAt(e){let i=0;while(i<EL.length-2&&e>EL[i+1].e)i++;const a=EL[i],b=EL[i+1],k=smooth(clamp((e-a.e)/(b.e-a.e),0,1)),o={};for(const q in a)o[q]=Array.isArray(a[q])?mix3(a[q],b[q],k):lerp(a[q],b[q],k);return o}
const GREY=[.80,.84,.88],SLATE=[.20,.235,.29];
const CLEAR_KEYS=Object.keys(KIND.clear);
// v120: a change of weather that nobody planned (the Kraken brings its own). Everything that was going to follow moves back behind it
export function weatherCut(S,t,k,tr,len){let i=0;while(i<S.segs.length-1&&t>=S.segs[i].t1)i++;const g=S.segs[i];g.t1=t;const L=S.segs.slice(i+1);let q=t+len;for(const s of L){const d=s.t1-s.t0;s.t0=q;s.t1=q=q+d}S.segs.splice(i+1,1e9,{k,t0:t,t1:L.length?t+len:1e9,tr},...L)}
export function weatherAt(S,t){              // the mix of the kinds around time t, with showers, gusts and a turning wind on top
 let i=0;while(i<S.segs.length-1&&t>=S.segs[i].t1)i++;const g=S.segs[i],a=KIND[i?S.segs[i-1].k:g.k],b=KIND[g.k],k=i?smooth(clamp((t-g.t0)/(g.tr||TRANS),0,1)):1,o={i,k:g.k,mix:k};
 for(const q of CLEAR_KEYS)o[q]=lerp(a[q],b[q],k);
 // cloud comes before the rain and leaves after it
 const kr=i?smooth(clamp((t-g.t0)/(g.tr||TRANS)*1.5-(b.rain>a.rain?.5:0),0,1)):1;o.rain=lerp(a.rain,b.rain,kr)*(.72+.5*n1(t*.09,3+S.windA));o.zap=lerp(a.zap,b.zap,kr);
 const gu=n1(t*.33,1.7+S.windA),gs=n1(t*1.25,9.1+S.windA);o.gustK=1+o.gust*((gu-.5)*1.5+(gs-.5)*.7);o.spd=o.wind*o.gustK;
 const wa=S.windA+(n1(t*.013,5.5)-.5)*2.2+(n1(t*.2,8.8)-.5)*.35;o.wx=Math.cos(wa);o.wz=Math.sin(wa);
 o.hour=(S.hour0+t*DAY_RATE)%24;
 // rain that has just gone over: wet ground for a while, and a rainbow if the sun is out
 let aft=0;if(i&&KIND[g.k].rain<.1&&KIND[S.segs[i-1].k].rain>.2){const q=t-g.t0;aft=ss(6,16,q)*(1-ss(48,70,q))}o.after=aft;return o}

// ---- the sky shader. It is drawn into a cube map a face at a time (skybake.js), so it can afford to walk through the clouds.
let noiseTex=null;
function cloudNoise(){if(noiseTex)return noiseTex;const N=256,d=new Uint8Array(N*N*4),r=mulberry32(90210),a=new Uint8Array(N*N);for(let i=0;i<N*N;i++)a[i]=r()*256;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;d[i]=a[y*N+x];d[i+1]=a[((y-17+N)&255)*N+((x-37+N)&255)];d[i+2]=a[((y*3+11)&255)*N+((x*5+7)&255)];d[i+3]=255}
 const t=noiseTex=new THREE.DataTexture(d,N,N,THREE.RGBAFormat,THREE.UnsignedByteType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t}
const SKY_V=`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SKY_F=`varying vec3 vP;
uniform vec3 uTop,uMid,uHz,uBot,uCloudCol,uCloudDk,uSunDir,uSunCol;uniform sampler2D tNz;
uniform float uSun,uCloud,uOv,uCi,uDark,uRain,uBow,uMoon,uPhase,uStars,uSand,uFlash,uTime,uWarm,uHdr,uCosmic,uGalaxy;
uniform vec2 uDrift,uDrift2;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+vec2(1.,1.));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
// value noise in three dimensions from one texture read
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 u=(i.xy+vec2(37.,17.)*i.z)+f.xy;vec2 r=texture2D(tNz,(u+.5)/256.).yx;return mix(r.x,r.y,f.z);}
float lo(vec3 p){return n3(p)*.56+n3(p*2.13+4.7)*.29+n3(p*4.31+9.1)*.15;}
// how much cloud there is at a point. y runs 0..1 from the flat base to the top
float dens(vec3 p,float y,bool fine){
 float cv=mix(uCloud,1.12,uOv);float b=lo(vec3(p.xz*.62,p.y*.42+uTime*.004));
 float big=n3(vec3(p.xz*.17,2.3));                                                    // whole fields of cloud and clear lanes between them
 float d=b*.78+big*.34-(1.06-cv*.72);
 d-=mix(.30,.05,uOv)*y*y+(1.-smoothstep(0.,.09,y))*.16;                              // flat below, heaped above
 if(fine)d-=(.5-n3(p*3.7+uTime*.01))*.16*(1.-uOv*.4)+(.5-n3(p*8.3))*.06;
 return clamp(d*7.,0.,1.);}
void main(){
 vec3 d=normalize(vP);float h=d.y;
 vec3 sd=normalize(uSunDir);float mu=dot(d,sd),s=max(mu,0.);
 // clear air: deep overhead, pale low down, and brighter all round the sun
 vec3 c=h>0.?mix(mix(uHz,uMid,smoothstep(0.,.24,h)),uTop,pow(h,.62)):mix(uHz,uBot,min(1.,-h*3.));
 float side=dot(normalize(d.xz+vec2(1e-4)),normalize(sd.xz+vec2(1e-4)))*.5+.5,low=exp(-abs(h)*5.);
 c=mix(c,mix(uHz,uMid,.55)*.86,low*(1.-side)*uWarm*.65);                             // the far side of a sunset is blue and dull
 c+=vec3(1.,.42,.14)*low*pow(side,3.)*uWarm*.34*min(1.,uSun+.35);
 c+=vec3(.55,.18,.30)*exp(-pow((h-.16)*8.,2.))*pow(side,2.)*uWarm*.16;               // the pink band above it
 float open=1.-uOv*.93;vec3 gc=mix(uSunCol,vec3(1.,.55,.2),uWarm*.6);
 c=mix(c,gc,clamp((pow(s,6.)*.16+pow(s,40.)*.34+pow(s,240.)*.4)*min(uSun,2.)*.5*open,0.,.85));
 if(uMoon<.5)c+=gc*smoothstep(.99885,.9995,mu)*min(uSun,1.2)*1.5*uHdr*open*smoothstep(-.03,.01,h);
 else{ // the moon: a lit ball with seas on it and a soft ring of light
  vec3 mu3=normalize(cross(sd,vec3(0.,1.,.01))),mv=cross(mu3,sd);vec2 q=vec2(dot(d,mu3),dot(d,mv))/.040;float r=length(q);
  if(mu>0.&&r<1.){float z=sqrt(1.-r*r);vec3 nn=vec3(q,z);float li=smoothstep(-.06,.18,dot(nn,normalize(vec3(cos(uPhase),.25,sin(uPhase)))));float mr=smoothstep(.35,.72,n3(nn*2.6+7.))*.34+n3(nn*9.)*.12;c=mix(c,vec3(.97,.97,.90)*(1.05-mr)*li+c*.4,smoothstep(1.,.95,r)*open);}
  c+=vec3(.55,.66,1.)*(exp(-max(r-1.,0.)*.42)*.16+pow(s,24.)*.10)*step(1.,r)*open;}
 // stars come out one by one
 if(h>0.&&uStars>0.){vec2 g=d.xz/(d.y+.2)*160.;vec2 gi=floor(g);float r1=hash(gi);vec2 o=fract(g)-.5;float tw=.6+.4*sin(uTime*2.5+r1*60.);float b=hash(gi+3.1);
  c+=mix(vec3(.75,.85,1.),vec3(1.,.86,.7),hash(gi+8.))*step(.9945,r1)*smoothstep(.45,.1,length(o))*tw*(.35+.9*b*b)*smoothstep(.02,.5,h)*smoothstep(1.-b*.8-.2,1.05-b*.4,uStars+.02)*open;}
 // v73 (Ultra): the Milky Way, a second much denser layer of coloured stars
 if(uCosmic>0.&&uStars>.02&&h>-.05){
  vec3 gn=normalize(vec3(.42,.78,.46));float gb=dot(d,gn);float band=exp(-gb*gb*14.);
  vec2 gq=vec2(atan(d.z,d.x)*2.2,gb*9.);float dust=fbm(gq*1.7+3.1),lane=fbm(gq*4.+9.);
  float core=band*(.35+.9*smoothstep(.35,.8,dust))*(1.-.55*smoothstep(.5,.75,lane*dust*1.8));
  vec3 mw=mix(vec3(.55,.62,.95),vec3(1.,.8,.6),smoothstep(.4,.9,fbm(gq*2.5+1.)))*core*.55;
  vec2 g2=d.xz/(d.y+.2)*420.;vec2 gi2=floor(g2);float r2=hash(gi2+7.7);
  float st2=step(.985,r2)*(.25+.75*hash(gi2+1.3))*(.7+.3*sin(uTime*3.+r2*80.));
  vec3 sc=mix(vec3(.7,.8,1.),vec3(1.,.8,.55),hash(gi2+9.1));
  c+=(mw+sc*st2*.8)*smoothstep(0.,.35,h+.08)*uStars*uCosmic;}
 // v74 (Steel Eclipse final five): a whole galaxy overhead: nebula clouds, a spiral galaxy, dense stars
 if(uGalaxy>0.&&h>-.08){
  float n1=fbm(d.xz*2.3+d.y*1.7),n2=fbm(d.zy*2.7+d.x*1.3+4.),n3=fbm(d.xy*3.4+d.z*2.1+9.);
  vec3 neb=mix(vec3(.10,.16,.95),vec3(.85,.14,.75),smoothstep(.35,.75,n2))*smoothstep(.32,.8,n1)*1.15;
  neb+=vec3(.05,.7,.95)*smoothstep(.5,.85,n3)*.55;
  vec3 g0=normalize(vec3(-.45,.6,.66)),gu=normalize(cross(g0,vec3(0.,1.,0.))),gv=cross(g0,gu);
  float gd=dot(d,g0);vec2 gl=vec2(dot(d,gu),dot(d,gv))*vec2(1.,1.9);float gr=length(gl);
  float ang=atan(gl.y,gl.x)+gr*7.;float arms=pow(.5+.5*cos(2.*ang),2.5);
  float disc=(arms*exp(-gr*4.2)*.9+exp(-gr*16.)*2.2)*smoothstep(0.,.25,gd);
  vec3 gal=mix(vec3(.55,.7,1.),vec3(1.,.82,.6),exp(-gr*12.))*disc;
  vec2 g3=d.xz/(abs(d.y)+.25)*300.;vec2 gi3=floor(g3);float r3=hash(gi3+3.3);
  float st3=step(.975,r3)*(.35+.65*hash(gi3+1.7))*(.65+.35*sin(uTime*3.2+r3*90.));
  vec3 sc3=mix(vec3(.65,.8,1.),vec3(1.,.85,.6),hash(gi3+5.5));
  c=mix(c,c*.25,uGalaxy*.8)+(neb*.75+gal*1.3+sc3*st3*1.1)*smoothstep(-.02,.3,h)*uGalaxy;}
 // a rainbow stands opposite the sun, 42 degrees round its shadow point, with a faint second one outside
 if(uBow>0.){float a=degrees(acos(clamp(-mu,-1.,1.)));float x=(a-40.2)/2.6,y=(54.-a)/3.6;vec3 rb=clamp(vec3(1.-abs(x-.86)*2.6,1.-abs(x-.52)*2.8,1.-abs(x-.16)*2.8),0.,1.),r2=clamp(vec3(1.-abs(y-.86)*2.6,1.-abs(y-.52)*2.8,1.-abs(y-.16)*2.8),0.,1.);
  c+=(rb*.30+r2*.09+vec3(.035)*step(a,40.6))*uBow*smoothstep(-.02,.06,h);}
 float cov=0.;
 if(h>.012){
  // thin ice cloud, very high, combed out by the wind
  vec2 q=d.xz/(h+.16);vec2 w=q*vec2(1.,1.)+uDrift2;float st=n3(vec3(w.x*.9+w.y*.5,w.y*3.1-w.x*.8,1.))*.6+n3(vec3(w.x*2.1+w.y,w.y*7.-w.x*1.9,5.))*.4;
  float ci=smoothstep(.52,.95,st*(.55+.8*n3(vec3(w*.33,8.))))*uCi*smoothstep(.04,.32,h)*(1.-uOv);
  c=mix(c,mix(uCloudCol,uSunCol,.35+.4*uWarm)*(.9+.35*pow(s,4.)),ci*.62);
  // the clouds: walk from the base to the top, and at every step ask how much cloud lies towards the sun
  float th=mix(.62,1.05,uDark);vec3 p0=d/h;float far=1./h;
  if(far<46.){float T=1.;vec3 L=vec3(0.);float ph=.55+.75*pow(s,5.)+.9*pow(s,28.);vec3 amb0=uCloudDk,amb1=uCloudCol;float jit=hash(floor(vP.xy*.37)+floor(vP.zx*.41));
   for(int i=0;i<STEPS;i++){float y=(float(i)+.38+.24*jit)/float(STEPS);vec3 p=p0*(1.+y*th)*1.55;p.xz+=uDrift;p.y=y*th*1.55;float e=dens(p,y,true);if(e<=.004)continue;
    float a=1.-exp(-e*(6.5/float(STEPS))*mix(1.,1.7,uDark)*1.9);
    vec3 ld=vec3(sd.x,max(sd.y,.12),sd.z);float sh=dens(p+ld*.16,min(1.,y+ld.y*.17),false)*.62+dens(p+ld*.42,min(1.,y+ld.y*.44),false)*.55+uOv*(1.-y)*1.25;
    float li=exp(-sh*2.1)*(1.-.35*exp(-e*3.));
    vec3 cc=mix(amb0,amb1,smoothstep(0.,.85,y)*.75+.25*(1.-e))+uSunCol*li*ph*min(uSun,2.1)*.40*(1.-uDark*.65);
    L+=T*a*cc;T*=1.-a;if(T<.03)break;}
   cov=(1.-T)*smoothstep(.012,.05,h);vec3 cl=L/max(1.-T,1e-3);
   if(uOv>.05){vec3 q=vec3(p0.xz*.55+uDrift,1.);float bl=lo(q+vec3(0.,0.,uTime*.006)),b2=n3(vec3(q.xy*2.7,4.+uTime*.01));cl*=mix(1.,mix(1.28,.40,smoothstep(.32,.66,bl)*(.6+.4*b2)),uOv*(.45+.55*uDark));}   // the lumpy underside of a closed sky
   cl=mix(uHz,cl,exp(-max(far-3.,0.)*mix(.055,.10,uOv)));                             // far cloud sinks into the haze
   c=mix(c,cl,cov);}
 }
 // curtains of rain hanging under the cloud far away
 if(uRain>.01&&h>-.02&&h<.34){float a=atan(d.z,d.x);float k=n3(vec3(a*5.+uDrift.x*.8,1.5,uTime*.02))*n3(vec3(a*17.+h*3.,3.,uTime*.05));c=mix(c,mix(uCloudDk,uHz,.45),smoothstep(.16,.42,k)*smoothstep(.34,.10,h)*smoothstep(-.02,.03,h)*min(1.,uRain)*.55);}
 c=mix(c,uHz,uSand*(1.-smoothstep(0.,.5,h)*.5));
 c+=uFlash*(.3+cov*.55)*vec3(.8,.85,1.);
 c+=(hash(gl_FragCoord.xy)-.5)/255.;
 gl_FragColor=vec4(c,cov);
}`;
const V3=()=>({value:new THREE.Vector3()}),F=v=>({value:v});
export function makeWeatherSky(){
 const u={uTop:V3(),uMid:V3(),uHz:V3(),uBot:V3(),uCloudCol:V3(),uCloudDk:V3(),tNz:{value:cloudNoise()},uFlashDir:{value:new THREE.Vector4(0,1,0,0)},
  uSunDir:{value:SUN_VEC},uSunCol:{value:new THREE.Vector3(1,.92,.77)},uWarm:F(0),uSun:F(2),uCloud:F(.3),uOv:F(0),uCi:F(.4),uDark:F(0),uRain:F(0),uBow:F(0),uMoon:F(0),uPhase:F(.9),uStars:F(0),uSand:F(0),uFlash:F(0),uTime:F(0),uHdr:F(1),uCosmic:F(0),uGalaxy:F(0),uDrift:{value:new THREE.Vector2()},uDrift2:{value:new THREE.Vector2()}};
 return new THREE.Mesh(new THREE.SphereGeometry(1200,32,20),new THREE.ShaderMaterial({defines:{STEPS:12},uniforms:u,vertexShader:SKY_V,fragmentShader:SKY_F,side:THREE.BackSide,depthWrite:false,fog:false}));
}

// where the sun is at this hour (it rises in the east at six), or the moon when it is well below the horizon
export function sunElevation(h){return Math.asin(Math.sin((h-6)/12*Math.PI)*.93)*57.2958}
export function setClock(h){const e=sunElevation(h),night=e<-5.2;let el=e,az=(h-12)/12*Math.PI*.92+.55;
 if(night){const n=((h-18+24)%24)/12;el=14+Math.sin(clamp(n,0,1)*Math.PI)*38;az=(n-.5)*2.4+.9}
 const a=el/57.2958;SUN_VEC.set(Math.cos(a)*Math.sin(az),Math.sin(a),Math.cos(a)*Math.cos(az));return{e,night,el}}

const GAL_SUN=new THREE.Color(.35,.5,1),GAL_HEMI=new THREE.Color(.12,.2,.75),GAL_GND=new THREE.Color(.02,.04,.2),GAL_FOG=new THREE.Color('#0a1550');
const SR=THREE.SRGBColorSpace;
// small line icons for the forecast
const P=(d,x='')=>`<path d="${d}" ${x}/>`,CL='M7 18.5h10.2a3.8 3.8 0 0 0 .5-7.57A5.6 5.6 0 0 0 6.9 9.6 4.5 4.5 0 0 0 7 18.5Z';
const sunI='<circle cx="12" cy="12" r="4.2" fill="#ffd45a" stroke="none"/>'+P('M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M18.7 5.3l-1.9 1.9M7.2 16.8l-1.9 1.9','stroke="#ffd45a"'),moonI=P('M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1Z','fill="#dfe8ff" stroke="none"');
const wet=n=>[[8.5,20,.9],[12.2,21,1],[15.9,20,.9]].slice(0,n).map(([x,y])=>P(`M${x} ${y-.6}l-1 2.7`,'stroke="#6fc3ff"')).join(''),up=s=>`<g transform="translate(0,-3.2)">${s}</g>`,cl=f=>P(CL,`fill="${f}" stroke="none"`);
export function weatherIcon(k,night){const o={clear:night?moonI:sunI,fair:`<g transform="translate(5.5,-3.4) scale(.78)">${night?moonI:sunI}</g>`+cl('#eef4fb'),cloudy:`<g transform="translate(3.4,-3) scale(.86)">${cl('#9fb0c3')}</g>`+cl('#dbe4ee'),drizzle:up(cl('#c3cfdc'))+wet(2),rain:up(cl('#a9b8c8'))+wet(3),storm:up(cl('#8494a8'))+P('M12.8 14.2l-3 4.2h2.6l-1 4 3.9-5.2h-2.7l1.4-3Z','fill="#ffd45a" stroke="none"'),fog:up(cl('#d5dde5'))+P('M5 18.4h14M7.5 21.4h9','stroke="#d5dde5"'),hurricane:P('M12 8.2a3.8 3.8 0 1 1-3.8 3.8M12 8.2c4-.6 6.4-2 7.4-4.7M12 15.8c-4 .6-6.4 2-7.4 4.7M8.2 12a3.8 3.8 0 0 0 3.8 3.8','stroke="#9fd8ff" stroke-width="2.4"')}[k]||'';return`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${o}</svg>`}

export const weatherMethods={
 // at match start (everyone)
 weatherSetup(){
  const S=this.wxS=weatherSchedule(this.seed||0);this.wxSegs=S.segs;this.windV={x:0,z:0};this.wxTagT=0;this.wxSpd=0;this.wxIdx=-1;this.weather=S.segs[0].k;
  this.wxWet=0;this.wxPud=0;this.wxFlash=0;this.wxBolts=[];this.wxStrikeT=STRIKE_MIN;this.wxZapT=4;this.wxFl=[];this.wxThun=[];this.inStormTint=false;this.fogFar=800;this.wxDr=[S.moon*90,S.windA*20,0,0];this.wxOpen=1;
  this.wx=weatherAt(S,0);if(!this.cover)this.cover=new Cover();
  // the tornadoes and hurricane of this match, planned from the same seed and weather periods
  this.twisters=twisterPlan(this.seed||0,S.segs);this.twisterReset();this.creepReset();this.zombieReset();
  this.weatherLight(this.wx,0);if(this.skyBake)this.skyBake.refresh();
 },
 // leaving a match: a fair sky at the hour it really is where you are, for the lobby
 weatherMenuReset(){
  this.weather='clear';this.wxFlash=0;this.wxIdx=-1;this.inStormTint=false;this.windV={x:0,z:0};this.wxSpd=0;this.chaosFogT=0;this.wxFl=[];this.wxThun=[];this.wxWet=this.wxPud=0;
  if(this.wxBolts)for(const b of this.wxBolts)this.wxDrop(b);this.wxBolts=[];
  if(this.wxTagEl)this.wxTagEl.style.display='none';for(const k of['rainFx','sheetFx','splashFx','leafFx'])if(this[k])this[k].mesh.visible=false;
  if(this.audio.setWeather)this.audio.setWeather(0,0,1);WX.k.value.set(0,0,0,0);W.WIND.g=.8;
  if(this.sky)this.menuSky();
  // the fog goes back to what the quality and view distance settings say (the same numbers applySettings uses)
  const s=(this.app&&this.app.settings)||{},q=(Q_TABLE[s.quality]||Q_TABLE.High).fog,f=({Near:.55,Medium:.8,Far:1}[s.dist]||1);
  this.fogFar=q*f;this.scene.fog.far=this.fogFar;this.scene.fog.near=this.fogFar*.1;
 },
 // the lobby sky: your own clock, but never so dark that the island disappears
 menuSky(h){const LM=this.lobby3d&&this.lobby3d.M,LK=(LM&&LM.k)||'fair';if(h===undefined&&LM&&LM.h!==undefined)h=LM.h;if(h===undefined){const d=new Date();h=d.getHours()+d.getMinutes()/60}
  if(!this.wxDr)this.wxDr=[12,40,0,0];const S={segs:[{k:LK,t0:0,t1:1e9}],windA:1.1,hour0:h,moon:.6},p=weatherAt(S,0);if(LK==='fair')p.cu=.42;p.rain=0;this.wxS=S;this.wx=p;this.weatherLight(p,0);if(this.skyBake)this.skyBake.refresh()},
 wxSegAt(t){for(let i=0;i<this.wxSegs.length;i++)if(t<this.wxSegs[i].t1)return i;return this.wxSegs.length-1},
 // sky, sun, light, haze and water for one moment. p is what weatherAt returned
 weatherLight(p,dt){
  const c=setClock(p.hour),L=lightAt(c.e),u=this.sky.material.uniforms,ov=p.ov,dk=p.dark,day=clamp(lum(L.hz)*1.12,.12,1);this.night=c.e<-3;this.sunEl=c.e;
  // a closed sky loses its colour and most of its sun; a heavy one goes slate
  const grey=mix3(GREY,SLATE,dk).map(v=>v*lerp(.24,1,ss(-9,12,c.e))),g2=k=>grey.map((v,i)=>v*k*(i===2?1.03:1)),warm=clamp((17-c.e)/15,0,1)*ss(-9,-1,c.e)*(1-ov*.85);
  const top=mix3(L.top,g2(.70),ov*.94),mid=mix3(L.mid,g2(.88),ov*.94),hz=mix3(L.hz,g2(1.0),ov*.9),bot=mix3(L.bot,g2(.9),ov*.9);
  let sun=L.sun*(1-ov*.74)*(1-dk*.45),sc=L.sc,moon=0;
  if(c.night){moon=1;const k=ss(-5.2,-11,c.e);sun=.42*k*(1-ov*.7);sc=[.62,.71,1]}
  const hemi=L.hemi*(1-dk*.46)*(1-ov*.08);
  u.uTop.value.set(...top);u.uMid.value.set(...mid);u.uHz.value.set(...hz);u.uBot.value.set(...bot);
  const lit=mix3([1,1,1],L.hs,.55),cb=clamp(day*1.02,.16,1);u.uCloudCol.value.set(...mix3(lit.map(v=>v*cb*.80),mix3(grey,[1,1,1].map(v=>v*day),.25),ov*.75));u.uCloudDk.value.set(...mix3(mix3(L.mid,L.hs,.5).map(v=>v*cb*.62),grey.map(v=>v*lerp(.72,.50,dk)),clamp(ov*.8+dk*.4,0,1)));
  u.uSun.value=(c.night?.35*sun/.42:sun)*(1-ov*.97);u.uCloud.value=p.cu;u.uOv.value=ov;u.uCi.value=p.ci;u.uDark.value=dk;u.uRain.value=clamp(p.rain*1.3,0,1);u.uMoon.value=moon;u.uPhase.value=.5+((this.wxS&&this.wxS.moon)||.5)*2;u.uStars.value=ss(-4,-12,c.e)*(1-ov);u.uSand.value=p.coast*.55+clamp(p.rain-.5,0,1)*.3;
  u.uBow.value=c.e>1&&c.e<42?p.after*(1-ov*.6)*.95:0;u.uWarm.value=warm;u.uSunCol.value.set(...sc);
  const D=this.wxDr,w=dt*(.010+.0032*p.spd);D[0]-=p.wx*w;D[1]-=p.wz*w;D[2]-=p.wx*w*.35;D[3]-=p.wz*w*.35;u.uDrift.value.set(D[0]%256,D[1]%256);u.uDrift2.value.set(D[2]%256,D[3]%256);
  this.scene.background=null;
  if(!this.wxSunCol){this.wxSunCol=new THREE.Color();this.wxHemiSky=new THREE.Color()}
  const hs=mix3(L.hs,grey.map(v=>Math.min(1,v*1.12)),ov*.7),hg=mix3(L.hg,grey.map(v=>v*.5),ov*.55);this.wxSunCol.setRGB(...sc,SR);this.wxHemiSky.setRGB(...hs,SR);
  if(this.sun){this.sun.intensity=sun*(c.night?1.5:1);this.sun.color.copy(this.wxSunCol);this.sun.shadow.intensity=clamp((1-ov*.86)*lerp(.55,1,ss(0,14,c.night?20:c.e)),0,1)}
  if(this.hemi){this.hemi.intensity=hemi;this.hemi.color.copy(this.wxHemiSky);this.hemi.groundColor.setRGB(...hg,SR)}
  WATER_LIGHT.value=clamp(.10+.92*Math.pow(clamp((hemi*.55+sun*.24)/1.2,0,1),1.5),.14,1.05)*(c.night?.62:1);WATER_SKY.top.setRGB(...mix3(mid,top,.35),SR);WATER_SKY.hor.setRGB(...hz,SR);
  WX.top.value.copy(WATER_SKY.top);WX.hor.value.copy(WATER_SKY.hor);WX.sun.value.copy(this.wxSunCol).multiplyScalar(sun*(1-ov)*.8);WX.sd.value.copy(SUN_VEC);
  // haze takes the colour of the sky low down, a little towards the light
  const fg=mix3(hz,mid,.22+.2*warm);this.scene.fog.color.setRGB(...fg);this.wxFog=fg;return{L,c,sun,hemi}},
 // every frame, everyone
 updateWeatherVis(dt){
  if(!this.wxS)return;const t=this.t,S=this.wxS,p=this.wx=weatherAt(S,t),cam=this.camera.position,set=(this.app&&this.app.settings)||{},bus=this.state==='bus';
  if(p.i!==this.wxIdx){this.wxIdx=p.i;this.weather=p.k;const bad={storm:'A thunderstorm is building',hurricane:'Hurricane warning',fog:'Sea fog is rolling in'}[p.k];if(p.i>0&&bad&&this.hud)this.hud.toast(bad,'#cfe4ff')}
  const lt=this.weatherLight(p,dt),u=this.sky.material.uniforms;u.uTime.value=t;
  // the ground: rain soaks it, sun and wind dry it, puddles take longer both ways
  const dryK=(.012+.02*(1-p.ov)*(this.night?.4:1)+.0012*p.spd)*dt;this.wxWet=clamp(this.wxWet+(p.rain>.03?p.rain*.075*dt:p.coast*.02*dt-dryK),0,p.rain>.03?1:p.coast>.3?Math.max(.3,this.wxWet):1);
  this.wxPud=clamp(this.wxPud+(p.rain>.12?(p.rain-.05)*.034*dt:-.0085*dt*(1.4-p.ov)),0,1);p.wet=this.wxWet;
  // wind
  const spd=bus?0:p.spd;this.windV={x:p.wx*spd,z:p.wz*spd};this.wxWind=[p.wx,p.wz];this.wxSpd=spd;W.WIND.g=clamp(.35+p.spd*.17,.4,2.6);WATER_WX.value.x=clamp(.62+p.wind*.075*p.gustK,.6,2.1);WATER_WX.value.y=p.rain;
  // what is over your head
  const low=cam.y-W.H(cam.x,cam.z)<70&&!bus;if(low&&(p.rain>.01||this.wxWet>.02||p.spd>7))this.cover.update(cam,this.cover.full?90:420);
  const open=low&&p.rain>.01?this.cover.open(cam):1;this.wxOpen+=(open-this.wxOpen)*Math.min(1,dt*3.5);
  const q=set.quality||'High';WX.k.value.set(this.wxWet,this.wxPud,clamp(p.rain*1.2,0,1),q==='Low'?0:1);WX.t.value=t%600;WX.cube.value=this.skyBake&&this.skyBake.on&&(q==='High'||q==='Ultra')?this.skyBake.rt.texture:null;WX.cubeOn.value=WX.cube.value?1:0;
  // rain and leaves
  const pk={Low:.45,Medium:.7}[set.particles]||1,r=bus?0:p.rain,wx=this.windV.x,wz=this.windV.z,b=clamp(lt.hemi*.62,.3,1);
  for(const f of[this.rainFx,this.sheetFx,this.splashFx])if(f)f.u.uCol.value.set(.80*b+.05,.87*b+.05,.98*b+.06);if(this.rainFx)this.rainFx.u.uCol2.value.set(.95*b,.97*b,1.02*b);
  if(this.rainFx){this.rainFx.u.uLen.value=lerp(.45,1.35,clamp(r,0,1));this.rainFx.update(cam,dt,r>.02?clamp(.10+r*.9,0,1)*pk:0,wx*1.15,-lerp(11,24,clamp(r*1.4,0,1)),wz*1.15)}
  if(this.sheetFx)this.sheetFx.update(cam,dt,r>.35&&q!=='Low'?clamp((r-.3)*1.35,0,1)*pk:0,wx,wz);
  if(this.splashFx)this.splashFx.update(cam,dt,r>.02&&low&&q!=='Low'?clamp(.12+r*.88,0,1)*pk:0);
  if(this.leafFx)this.leafFx.update(cam,dt,p.spd>5.5&&!bus?clamp((p.spd-5)/11,0,1)*pk:0,wx*1.25,-.9,wz*1.25);
  // fog. Sea fog lies on the coast and in the low ground, and drifts in banks
  let far=p.fog;if(p.coast>.02){const h=W.H(cam.x,cam.z),lowg=1-ss(3,15,Math.max(h,cam.y-3));far*=1-p.coast*(.2+.44*lowg+.12*(n1(t*.06+cam.x*.004,2.2)-.5)*2);if(low&&Math.random()<dt*9*p.coast*lowg*pk){const a=Math.random()*6.283,d=10+Math.random()*30,x=cam.x+Math.cos(a)*d,z=cam.z+Math.sin(a)*d,y=Math.max(W.H(x,z),W.FLOOD.y);this.fx.puff(x,y+.7+Math.random()*1.6,z,wx*.6,.05,wz*.6,this.night?'#4c5a7c':'#e9eef2',6,5+Math.random()*4,.5,.13,0,.3)}}
  far*=lerp(1,.88,this.night?1:0)*({Low:350,Medium:550,High:800}[q]||800)/800*({Near:.55,Medium:.8,Far:1}[set.dist]||1);if(bus)far=Math.max(far,1000);
  // outside the storm circle the air turns to a purple murk; a chaos fog bank shuts the view right in
  if(this.inStormTint)far=Math.min(far,300);if(this.chaosFogT>0)far=Math.min(far,70);
  this.fogFar+=(far-this.fogFar)*Math.min(1,dt*2);this.scene.fog.far=this.fogFar;this.scene.fog.near=this.fgNear0=Math.min(80,this.fogFar*lerp(.12,.015,p.coast));if(this.chaosFogT>0)this.scene.fog.color.set('#dfe6ec');else if(this.inStormTint&&!this.dr)this.scene.fog.color.set('#6a3aa6');
  this.wxLightning(p,dt,cam);
  u.uFlash.value=this.wxFlash;if(this.hemi)this.hemi.intensity+=this.wxFlash*1.6;
  // the galaxy sky (galK) is only ever switched on by a game mode
  const gk=this.galK||0;u.uGalaxy.value=gk;
  if(gk>0){const nv=(c,t)=>{c.value.set(lerp(c.value.x,t[0],gk),lerp(c.value.y,t[1],gk),lerp(c.value.z,t[2],gk))};nv(u.uTop,[.01,.015,.09]);nv(u.uMid,[.02,.04,.2]);nv(u.uHz,[.05,.1,.38]);nv(u.uBot,[.02,.04,.16]);u.uSun.value=lerp(u.uSun.value,.04,gk);u.uCloud.value*=1-gk*.85;u.uOv.value*=1-gk;u.uStars.value=Math.max(u.uStars.value,gk);
   if(this.sun){this.sun.intensity*=1-.7*gk;this.sun.color.lerp(GAL_SUN,gk)}if(this.hemi){this.hemi.intensity=lerp(this.hemi.intensity,.7,gk);this.hemi.color.lerp(GAL_HEMI,gk);this.hemi.groundColor.lerp(GAL_GND,gk)}this.scene.fog.color.lerp(GAL_FOG,gk);WATER_LIGHT.value*=1-.5*gk;WATER_SKY.top.lerp(GAL_HEMI,gk);WATER_SKY.hor.lerp(GAL_FOG,gk)}
  if(this.dr)this.drLight(dt,u);
  this.updateWeatherTag(dt,p);this.updateTwisterVis(dt);
  if(this.audio.setWeather&&(this.wxAu=(this.wxAu||0)-dt)<=0){this.wxAu=.12;const on=this.over?0:1;this.audio.setWeather(on*clamp(r,0,1.2),on*(bus?0:clamp((p.spd-2)/13,0,1.1)),this.wxOpen)}
 },
 // ---- lightning. A stroke is not one flash: it flickers two to four times. Most of it stays inside the clouds.
 flashAt(x,y,z,k){const n=2+(Math.random()*3|0);let t=0;for(let i=0;i<n;i++){this.wxFl.push({t,k:k*(i?.45+Math.random()*.55:1),d:.05+Math.random()*.09});t+=.05+Math.random()*.11}const u=this.sky.material.uniforms,l=Math.hypot(x,y,z)||1;u.uFlashDir.value.set(x/l,y/l,z/l,1)},
 thunder(dist,k=1){this.wxThun.push({t:Math.min(9,dist/340),dist,k})},      // sound needs three seconds for a kilometre
 wxLightning(p,dt,cam){
  this.wxFlash=Math.max(0,this.wxFlash-dt*7);for(let i=this.wxFl.length-1;i>=0;i--){const f=this.wxFl[i];f.t-=dt;if(f.t<=0){this.wxFlash=Math.max(this.wxFlash,f.k*(this.app.settings.reduceFlash?.2:1));f.d-=dt;if(f.d<=0)this.wxFl.splice(i,1)}}
  for(let i=this.wxThun.length-1;i>=0;i--){const q=this.wxThun[i];q.t-=dt;if(q.t<=0){this.wxThun.splice(i,1);if(this.audio.thunder)this.audio.thunder(q.dist,q.k*(this.wxOpen*.4+.6))}}
  if(p.zap>.05&&this.state!=='bus'&&!this.over&&(this.wxZapT-=dt)<=0){this.wxZapT=(3+Math.random()*9)/Math.max(.25,p.zap);const a=Math.random()*6.283,d=500+Math.random()*1900,x=Math.cos(a)*d,z=Math.sin(a)*d;this.flashAt(x,240,z,.32+.4*(1-d/2600));this.thunder(d,.8);if(Math.random()<.45&&d<1500)this.boltMesh(cam.x+x*.5,cam.z+z*.5,W.FLOOD.y,1.8,.7)}
  for(let j=this.wxBolts.length-1;j>=0;j--){const b=this.wxBolts[j];b.t-=dt;if(b.t<=0){this.wxDrop(b);this.wxBolts.splice(j,1)}else{const k=b.t/b.T,fl=k>.75?1:(Math.sin(b.t*95)>-.2?1:.25);b.m.color.setScalar(3.2*fl*Math.min(1,k*2));b.m.opacity=Math.min(1,k*2.2)*fl;b.g.opacity=b.m.opacity*.22}}
 },
 wxDrop(b){this.dynamic.remove(b.o);b.geo.dispose();b.geo2.dispose();b.m.dispose();b.g.dispose()},
 // a crooked channel with branches that die out; a thin white core inside a wide faint glow, both turned to the camera
 boltMesh(x,z,y0,w=1,T=.6){
  const seg=[],R=Math.random,go=(px,py,pz,to,tx,tz,wd,dep)=>{let X=px,Y=py,Z=pz;const n=Math.max(4,Math.ceil((py-to)/7));for(let i=1;i<=n;i++){const f=i/n,j=dep?4.2:5.5*(1-f*f),nx=lerp(px,tx,f)+(R()-.5)*j*2,nz=lerp(pz,tz,f)+(R()-.5)*j*2,ny=lerp(py,to,f)+(i<n?(R()-.5)*3:0);seg.push([X,Y,Z,nx,ny,nz,wd*(dep?1-f*.8:1)]);X=nx;Y=ny;Z=nz;if(dep<2&&i<n-1&&R()<(dep?.12:.2)){const a=R()*6.283,l=14+R()*34;go(X,Y,Z,Math.max(to+4,Y-l),X+Math.cos(a)*l*.8,Z+Math.sin(a)*l*.8,wd*.42,dep+1)}}};
  go(x+(R()-.5)*50,BOLT_TOP,z+(R()-.5)*50,y0,x,z,.16*w,0);const c=this.camera.position,mk=mul=>{const P=new Float32Array(seg.length*18);seg.forEach((s,i)=>{const dx=s[3]-s[0],dy=s[4]-s[1],dz=s[5]-s[2],vx=c.x-s[0],vy=c.y-s[1],vz=c.z-s[2];let sx=dy*vz-dz*vy,sy=dz*vx-dx*vz,sz=dx*vy-dy*vx;const l=Math.hypot(sx,sy,sz)||1,W2=s[6]*mul*(1+Math.hypot(vx,vz)*.012);sx*=W2/l;sy*=W2/l;sz*=W2/l;P.set([s[0]-sx,s[1]-sy,s[2]-sz,s[0]+sx,s[1]+sy,s[2]+sz,s[3]-sx,s[4]-sy,s[5]-sz,s[0]+sx,s[1]+sy,s[2]+sz,s[3]+sx,s[4]+sy,s[5]+sz,s[3]-sx,s[4]-sy,s[5]-sz],i*18)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));return g};
  const m=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,fog:false,side:THREE.DoubleSide,depthWrite:false}),g=new THREE.MeshBasicMaterial({color:'#8fb4ff',transparent:true,opacity:.2,fog:false,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}),geo=mk(1),geo2=mk(7),o=new THREE.Group();o.add(new THREE.Mesh(geo2,g),new THREE.Mesh(geo,m));o.children.forEach(q=>q.frustumCulled=false);this.dynamic.add(o);this.wxBolts.push({o,geo,geo2,m,g,t:T,T})},
 // the forecast: what it is now, wind and temperature, and what comes next
 updateWeatherTag(dt,p){
  this.wxTagT-=dt;if(this.wxTagT>0)return;this.wxTagT=.25;
  if(!this.wxTagEl){this.wxTagEl=document.createElement('div');this.wxTagEl.id='wxTag';document.body.appendChild(this.wxTagEl)}
  const el=this.wxTagEl;if(!this.running||this.app.settings.wxLabel===false||this.over){el.style.display='none';return}
  el.style.display='flex';
  const nx=this.wxSegs[p.i+1],a=Math.round(Math.atan2(this.windV.z,this.windV.x)*57.3),h=Math.floor(p.hour),m=Math.floor((p.hour%1)*6)*10,T=Math.round(25+p.temp-7*(1-ss(-8,38,this.sunEl)));
  const key=[p.k,this.night,Math.round(this.wxSpd),Math.round(a/15),h,m,T,nx&&Math.max(0,Math.ceil((nx.t0-this.t)/5))].join();if(key===this.wxTagK)return;this.wxTagK=key;const s=nx?Math.max(0,Math.ceil((nx.t0-this.t)/5)*5):0;
  el.innerHTML=`<span class="wi">${weatherIcon(p.k,this.night)}</span><span class="wt"><b>${WEATHER_NAMES[p.k]}</b><small>${h}:${String(m).padStart(2,'0')} · ${T}° · <i style="transform:rotate(${a}deg)">➝</i> ${Math.round(this.wxSpd)} m/s</small></span>`+(nx?`<span class="wn"><span class="wi">${weatherIcon(nx.k,this.night)}</span><small>${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}</small></span>`:'');
 },
 // host only: in a thunderstorm, a warning ring and then a bolt and blast on a spot near a player
 wxStrikes(dt){
  if(!this.wx||this.wx.zap<.7||this.t<12)return;
  this.wxStrikeT-=dt;if(this.wxStrikeT>0)return;
  this.wxStrikeT=STRIKE_MIN+Math.random()*(STRIKE_MAX-STRIKE_MIN);
  const p=this.spotNearPlayer();
  this.emit({k:'chaos',m:'',x:p.x,z:p.z,r:4,t:2.2});
  this.chaosQ.push({t:2.2,go:()=>{this.emit({k:'bolt',x:p.x,z:p.z});this.chaosBoom(p.x,p.z,4,55,-23)}});
 },
 // everyone: a real strike
 onBolt(ev){
  const c=this.camera.position,y=Math.max(W.H(ev.x,ev.z),W.FLOOD.y),d=Math.hypot(ev.x-c.x,ev.z-c.z);if(!this.wxFl){this.wxFl=[];this.wxThun=[]}this.boltMesh(ev.x,ev.z,y,1.5,.62);this.flashAt(ev.x-c.x,120,ev.z-c.z,clamp(1.15-d/900,.4,1.1));this.thunder(d,1);
  const v=new THREE.Vector3(ev.x,y+.2,ev.z);this.fx.burst(v.x,v.y,v.z,40,13,'#dfeaff',.5,14);this.fx.burst(v.x,v.y,v.z,18,6,'#ffd88a',.9,12);this.fx.ring(v,5,'#cfe0ff',.45);for(let i=0;i<9;i++)this.fx.puff(ev.x+(Math.random()-.5)*2,y+.4,ev.z+(Math.random()-.5)*2,(Math.random()-.5)*2,1+Math.random()*2,(Math.random()-.5)*2,'#6d7078',2.4,1,1.6,.4,0,.8);
 },
};
