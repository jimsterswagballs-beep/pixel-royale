// Weather (v24): a full remake.
// Each match runs a schedule of weather periods drawn from the match seed, so every player sees the same
// sequence with no extra messages. Periods blend into each other over TRANS seconds: sky, clouds, sun, fog,
// wetness and wind all move together.
// v40: the wind is real. It pushes falling and gliding players (movement.js, windV) with gusts, bots see less far in bad weather
// (`see`, bots.js), and a forecast line on screen says what is coming next and how strong the wind is. Thunderstorms bring lightning. The host decides strikes and everyone sees them.
import * as THREE from 'three';
import * as W from './world.js';
import {mulberry32,clamp,lerp,Q_TABLE} from './data.js';
import {twisterPlan} from './twister.js';
import {SUN_VEC} from './sunvec.js';
import {WATER_LIGHT,WATER_SKY} from './water.js';

export const WEATHER_NAMES={clear:'Clear',cloudy:'Overcast',drizzle:'Drizzle',storm:'Thunderstorm',fog:'Coastal fog',night:'Night',sandstorm:'Sandstorm',hurricane:'Hurricane'};
export const WEATHER_NAME_NOW=k=>WEATHER_NAMES[k]||'';
export const TRANS=14;             // seconds to blend from one weather period into the next             // seconds to blend from one weather period into the next
const MATCH_SECS=1800;             // the schedule covers a long match
const FIRST_SECS=70;               // every match starts clear
const STRIKE_MIN=5,STRIKE_MAX=9;   // seconds between lightning strikes in a thunderstorm
const BOLT_TOP=190;                // height the lightning bolt starts from

const hex=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const toHex=c=>'#'+c.map(v=>Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0')).join('');

// the look of each weather period. Colours are sRGB values, as the sky shader expects.
const PROFILE={
 clear:{top:'#3377eb',mid:'#99ccf7',hz:'#b9dcf5',bot:'#bfe0f2',fog:'#b9dcf5',cloudCol:'#ffffff',fogFar:800,coast:0,sun:2,hemi:1.3,cloud:.15,stars:0,sand:0,wet:0,rain:0,wind:1,see:1,sunCol:'#ffeac4',hSky:'#dcecff',hGnd:'#76865c',shadow:1},
 cloudy:{top:'#5d7593',mid:'#9aaebf',hz:'#c3ccd3',bot:'#b5bec6',fog:'#c3ccd3',cloudCol:'#c8d0d8',fogFar:640,coast:0,sun:.9,hemi:1.15,cloud:.85,stars:0,sand:0,wet:0,rain:0,wind:1.6,see:0.9,sunCol:'#e8edf2',hSky:'#cdd8e4',hGnd:'#6d7a60',shadow:.5},
 drizzle:{top:'#4f6480',mid:'#8795a6',hz:'#aeb9c4',bot:'#9ea9b3',fog:'#aeb9c4',cloudCol:'#8a96a3',fogFar:560,coast:0,sun:.6,hemi:1,cloud:1,stars:0,sand:0,wet:.45,rain:.45,wind:2.2,see:0.75,sunCol:'#d9e1ea',hSky:'#bdc9d6',hGnd:'#65725f',shadow:.3},
 storm:{top:'#2a3340',mid:'#4a5563',hz:'#6b7785',bot:'#555f6b',fog:'#5d6876',cloudCol:'#4d5763',fogFar:420,coast:0,sun:.35,hemi:.85,cloud:1,stars:0,sand:0,wet:1,rain:1,wind:4.5,see:0.6,sunCol:'#b9c6d8',hSky:'#8d9db3',hGnd:'#4f5a52',shadow:.18},
 fog:{top:'#8e9ba6',mid:'#b7c0c8',hz:'#ccd3d9',bot:'#c0c8cf',fog:'#ccd3d9',cloudCol:'#dfe5ea',fogFar:520,coast:1,sun:.7,hemi:1.1,cloud:.4,stars:0,sand:0,wet:.1,rain:0,wind:.8,see:0.42,sunCol:'#f0efe8',hSky:'#d6dde3',hGnd:'#7a8570',shadow:.25},
 night:{top:'#050a1c',mid:'#0c1530',hz:'#15203f',bot:'#0a0f22',fog:'#101a36',cloudCol:'#1a2442',fogFar:620,coast:0,sun:.3,hemi:.55,cloud:.2,stars:1,sand:0,wet:0,rain:0,wind:.7,see:0.5,sunCol:'#8aa4ff',hSky:'#4a63a8',hGnd:'#1c2540',shadow:.7},
 sandstorm:{top:'#9a7f4c',mid:'#c4a46a',hz:'#d9bd85',bot:'#b8975e',fog:'#d2b57c',cloudCol:'#d9bd85',fogFar:230,coast:0,sun:.55,hemi:1,cloud:.3,stars:0,sand:1,wet:0,rain:0,wind:4,see:0.45,sunCol:'#ffd08a',hSky:'#e3c89a',hGnd:'#8c7448',shadow:.35},
 hurricane:{top:'#2c3440',mid:'#4a5462',hz:'#6e7887',bot:'#3a4350',fog:'#5a6470',cloudCol:'#3a4350',fogFar:380,coast:0,sun:.25,hemi:.8,cloud:1,stars:0,sand:0,wet:1,rain:1.3,wind:6,see:0.4,sunCol:'#a9b8cc',hSky:'#7f8fa5',hGnd:'#46514f',shadow:.12},
};
// the period look as blendable values (colours become [r,g,b] arrays)
function profileOf(k){const p=PROFILE[k],o={};for(const key in p)o[key]=typeof p[key]==='string'?hex(p[key]):p[key];return o}
function mixP(a,b,k){const o={};for(const key in a){const x=a[key],y=b[key];o[key]=Array.isArray(x)?x.map((v,i)=>v+(y[i]-v)*k):x+(y-x)*k}return o}
function smooth(t){return t*t*(3-2*t)}

// weather schedule: the first period is clear, then a random run of periods (never the same one twice in a row)
const POOL=[['clear',3],['cloudy',3],['drizzle',2],['storm',1.6],['fog',1.6],['night',1.2],['sandstorm',1],['hurricane',.6]];
export function weatherSchedule(seed){
 const r=mulberry32((seed|0)+777);
 const segs=[{k:'clear',t0:0,t1:FIRST_SECS}];
 let t=FIRST_SECS,prev='clear';
 while(t<MATCH_SECS){
  let tot=0;for(const[k,w]of POOL)if(k!==prev)tot+=w;
  let x=r()*tot,k='cloudy';
  for(const[kk,w]of POOL){if(kk===prev)continue;x-=w;if(x<=0){k=kk;break}}
  const d=70+r()*90;segs.push({k,t0:t,t1:t+d});t+=d;prev=k;
 }
 return{segs,windA:r()*6.283};
}

// the sky: gradient, sun glow, procedural drifting clouds, stars at night, sand haze and lightning flash
const SKY_V=`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SKY_F=`varying vec3 vP;
uniform vec3 uTop,uMid,uHz,uBot,uCloudCol,uSunDir,uSunCol;
uniform float uSun,uCloud,uStars,uSand,uFlash,uTime,uWind,uWarm,uHdr,uCosmic,uGalaxy;
uniform vec2 uWindDir;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+vec2(1.,1.));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
 vec3 d=normalize(vP);float h=d.y;
 vec3 c=h>0.?mix(mix(uHz,uMid,smoothstep(0.,.22,h)),uTop,pow(h,.65)):mix(uHz,uBot,min(1.,-h*3.));
 vec3 sd=normalize(uSunDir);float s=max(dot(d,sd),0.);
 // the sun (or the moon at night): a wide glow, a tight glow and the disc. The glow is stronger and warmer when the sun is low.
 vec3 gc=mix(uSunCol,vec3(1.,.58,.24),uWarm*.7);
 float sg=pow(s,8.)*.32+pow(s,56.)*.55;
 c=mix(c,gc,clamp(sg*uSun*.45*(1.+uWarm*.5),0.,.8));
 c+=gc*smoothstep(.9986,.9996,s)*uSun*.9*uHdr;
 // low sun: an orange glow along the horizon on the sun's side
 float hg=pow(max(dot(normalize(d.xz+vec2(1e-4)),normalize(sd.xz+vec2(1e-4))),0.),3.)*exp(-abs(h)*5.5);
 c+=vec3(1.,.5,.22)*hg*uWarm*.3*uSun;
 // stars: different sizes and brightness, twinkling
 if(h>0.){vec2 g=d.xz/(d.y+.2)*160.;vec2 gi=floor(g);float r1=hash(gi);float tw=.6+.4*sin(uTime*2.5+r1*60.);c+=vec3(step(.9955,r1)*tw*(.45+.55*hash(gi+3.1)))*smoothstep(.15,.8,h)*uStars;}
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
 float cov=0.;
 if(h>.01){
  vec2 cp=d.xz/(h+.12)*1.4+uWindDir*uTime*.02*uWind;
  float n=fbm(cp);
  float th=1.-uCloud*.8;
  cov=smoothstep(th,th+.3,n)*smoothstep(0.,.25,h);
  // light the clouds from the sun's side: the edge facing the sun is bright, the underside and thick middle are dark
  float n2=fbm(cp+sd.xz*.07);
  float lit=clamp((n-n2)*5.+.55,0.,1.);
  vec3 cc=mix(uCloudCol*.62,uCloudCol*1.12+uSunCol*uSun*.09,lit);
  cc=mix(cc,cc*.78,smoothstep(.55,1.,n)*uCloud);
  cc+=uSunCol*pow(s,10.)*.25*uSun*cov;
  c=mix(c,cc,cov*.94);
  // a high layer of thin streaky cloud
  vec2 cq=d.xz/(h+.25)*vec2(.55,1.9)+uWindDir*uTime*.012*uWind+7.3;
  float ci=smoothstep(.52,.95,fbm(cq))*smoothstep(.12,.5,h)*(1.-uCloud*.55)*(1.-uStars*.7);
  c=mix(c,mix(uCloudCol,vec3(1.),.4),ci*.3);
 }
 c=mix(c,uHz,uSand*.45*(1.-smoothstep(0.,.5,h)*.3));
 c+=uFlash*(.3+cov*.55)*vec3(.8,.85,1.);
 c+=(hash(gl_FragCoord.xy)-.5)/255.;
 gl_FragColor=vec4(c,cov);
}`;
export function makeWeatherSky(){
 const u={uTop:{value:new THREE.Vector3()},uMid:{value:new THREE.Vector3()},uHz:{value:new THREE.Vector3()},uBot:{value:new THREE.Vector3()},uCloudCol:{value:new THREE.Vector3()},
  uSunDir:{value:SUN_VEC},uSunCol:{value:new THREE.Vector3(1,.92,.77)},uWarm:{value:0},uSun:{value:2},uCloud:{value:.15},uStars:{value:0},uSand:{value:0},uFlash:{value:0},uTime:{value:0},uWind:{value:1},uHdr:{value:1},uCosmic:{value:0},uGalaxy:{value:0},uWindDir:{value:new THREE.Vector2(1,0)}};
 return new THREE.Mesh(new THREE.SphereGeometry(1200,20,12),new THREE.ShaderMaterial({uniforms:u,vertexShader:SKY_V,fragmentShader:SKY_F,side:THREE.BackSide,depthWrite:false,fog:false}));
}

// v66: the sun slowly sinks and swings round during a match (about 8 minutes to the end of the arc): longer shadows, warmer light.
const SUN_EL0=Math.atan2(300,Math.hypot(200,120)),SUN_AZ0=Math.atan2(120,200);
export function setSunTime(t){
 const k=smooth(clamp(t/480,0,1)),el=lerp(SUN_EL0,.5,k),az=lerp(SUN_AZ0,1.15,k);
 SUN_VEC.set(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az));return el}

const GAL_SUN=new THREE.Color(.35,.5,1),GAL_HEMI=new THREE.Color(.12,.2,.75),GAL_GND=new THREE.Color(.02,.04,.2),GAL_FOG=new THREE.Color('#0a1550');
export const weatherMethods={
 // at match start (everyone): the schedule, the wind and the starting clear sky
 weatherSetup(){
  const sch=weatherSchedule(this.seed||0);
  this.wxSegs=sch.segs;this.wxWind=[Math.cos(sch.windA),Math.sin(sch.windA)];this.wxWindPh=sch.windA;this.windV={x:0,z:0};this.wxTagT=0;this.wxSpd=0;
  this.wxIdx=-1;this.weather='clear';this.wx=profileOf('clear');this.wxFrom=this.wx;this.wxTo=this.wx;this.wxK=1;
  this.wxFlash=0;this.wxBolts=[];this.wxStrikeT=STRIKE_MIN;this.inStormTint=false;this.fogFar=800;
  // v49: the tornadoes and hurricane of this match, planned from the same seed and weather periods
  this.twisters=twisterPlan(this.seed||0,sch.segs);this.twisterReset();this.creepReset();this.zombieReset();
 },
 // v52: leaving a match. The storm look, lightning, rain and the forecast line go, and the clear sky comes back for the menu backdrop.
 weatherMenuReset(){
  const p=profileOf('clear');
  this.weather='clear';this.wx=p;this.wxFrom=p;this.wxTo=p;this.wxK=1;this.wxFlash=0;this.wxIdx=-1;this.inStormTint=false;this.windV={x:0,z:0};this.wxSpd=0;this.chaosFogT=0;
  if(this.wxBolts){for(const b of this.wxBolts){this.dynamic.remove(b.line);b.line.geometry.dispose();b.line.material.dispose()}this.wxBolts=[]}
  if(this.wxTagEl)this.wxTagEl.style.display='none';
  if(this.sky){const u=this.sky.material.uniforms;
   u.uTop.value.set(...p.top);u.uMid.value.set(...p.mid);u.uHz.value.set(...p.hz);u.uBot.value.set(...p.bot);u.uCloudCol.value.set(...p.cloudCol);
   u.uSun.value=p.sun;u.uCloud.value=p.cloud;u.uStars.value=0;u.uGalaxy.value=0;this.galK=0;u.uSand.value=0;u.uFlash.value=0;u.uWind.value=p.wind}
  WATER_LIGHT.value=1;WATER_SKY.top.set('#5a9ad4');WATER_SKY.hor.set('#d4ecf9');
  setSunTime(0);if(this.rainFx)this.rainFx.mesh.visible=false;if(this.sandFx)this.sandFx.mesh.visible=false;
  if(!this.wxSunCol){this.wxSunCol=new THREE.Color();this.wxHemiSky=new THREE.Color()}
  this.wxSunCol.setRGB(...p.sunCol,THREE.SRGBColorSpace);this.wxHemiSky.setRGB(...p.hSky,THREE.SRGBColorSpace);
  if(this.sun){this.sun.intensity=p.sun;this.sun.color.copy(this.wxSunCol);this.sun.shadow.intensity=1}if(this.hemi){this.hemi.intensity=p.hemi;this.hemi.color.copy(this.wxHemiSky);this.hemi.groundColor.setRGB(...p.hGnd,THREE.SRGBColorSpace)}
  // the fog goes back to what the quality and view distance settings say (the same numbers applySettings uses)
  const s=(this.app&&this.app.settings)||{},q=(Q_TABLE[s.quality]||Q_TABLE.High).fog,f=({Near:.55,Medium:.8,Far:1}[s.dist]||1);
  this.fogFar=q*f;this.scene.fog.far=this.fogFar;this.scene.fog.near=this.fogFar*.1;this.scene.fog.color.set('#b9dcf5');
 },
 wxSegAt(t){for(let i=0;i<this.wxSegs.length;i++)if(t<this.wxSegs[i].t1)return i;return this.wxSegs.length-1},
 // every frame, everyone: move to the scheduled period, blend the look, drop particles and bolts
 updateWeatherVis(dt){
  if(!this.wxSegs)return;
  const i=this.wxSegAt(this.t);
  if(i!==this.wxIdx){
   this.wxIdx=i;const k=this.wxSegs[i].k;
   this.wxFrom=this.wx;this.wxTo=profileOf(k);this.wxK=0;this.weather=k;
   if(i>0&&this.hud)this.hud.toast('Weather: '+WEATHER_NAMES[k],'#9be0ff');
  }
  this.wxK=Math.min(1,this.wxK+dt/TRANS);
  const p=this.wx=mixP(this.wxFrom,this.wxTo,smooth(this.wxK));
  this.wxFlash=Math.max(0,this.wxFlash-dt*2.8);
  // sky
  const u=this.sky.material.uniforms;
  u.uTop.value.set(...p.top);u.uMid.value.set(...p.mid);u.uHz.value.set(...p.hz);u.uBot.value.set(...p.bot);u.uCloudCol.value.set(...p.cloudCol);
  u.uSun.value=p.sun;u.uCloud.value=p.cloud;u.uStars.value=p.stars;u.uSand.value=p.sand;u.uFlash.value=this.wxFlash;
  u.uTime.value=this.t;u.uWind.value=p.wind;u.uWindDir.value.set(this.wxWind[0],this.wxWind[1]);
  // light and fog
  this.scene.background=null;
  // v66: the sun's height, its colour (warmer when low), the hemisphere light's sky and ground tint, and how dark shadows are in this weather
  const el=setSunTime(this.t),warm=clamp((.9-el)/.4,0,1)*(1-p.cloud*.6)*(1-p.stars)*clamp(p.sun/1.5,0,1);
  const sc=[lerp(p.sunCol[0],1,warm*.55),lerp(p.sunCol[1],.69,warm*.55),lerp(p.sunCol[2],.44,warm*.55)];
  if(!this.wxSunCol){this.wxSunCol=new THREE.Color();this.wxHemiSky=new THREE.Color()}
  this.wxSunCol.setRGB(sc[0],sc[1],sc[2],THREE.SRGBColorSpace);this.wxHemiSky.setRGB(...p.hSky,THREE.SRGBColorSpace);
  u.uSunCol.value.set(sc[0],sc[1],sc[2]);u.uWarm.value=warm;
  if(this.sun){this.sun.intensity=p.sun*Math.min(1.45,Math.pow(Math.sin(SUN_EL0)/Math.sin(el),.7));this.sun.color.copy(this.wxSunCol);this.sun.shadow.intensity=clamp(p.shadow,0,1)}
  {const x=clamp((p.hemi*.5+p.sun*.25)/1.15,0,1),w=clamp(p.cloud*.8+p.stars+p.sand,0,1);WATER_LIGHT.value=clamp(.12+.88*Math.pow(x,1.4),.18,1);
   WATER_SKY.top.setRGB(lerp(.353,p.mid[0],w),lerp(.604,p.mid[1],w),lerp(.831,p.mid[2],w),THREE.SRGBColorSpace);WATER_SKY.hor.setRGB(lerp(.831,p.hz[0],w),lerp(.925,p.hz[1],w),lerp(.976,p.hz[2],w),THREE.SRGBColorSpace)}
  if(this.hemi){this.hemi.intensity=p.hemi+this.wxFlash*1.5;this.hemi.color.copy(this.wxHemiSky);this.hemi.groundColor.setRGB(...p.hGnd,THREE.SRGBColorSpace)}
  const cam=this.camera.position;
  // coastal fog closes in near the water; everything else sees far. Quality and view distance settings still apply.
  let nearWater=false;
  if(p.coast>.05){nearWater=W.H(cam.x,cam.z)<2.5;for(let k=0;k<8&&!nearWater;k++){const a=k/8*6.283;if(W.H(cam.x+Math.cos(a)*45,cam.z+Math.sin(a)*45)<0)nearWater=true}}
  let far=p.fogFar*(1-p.coast*(nearWater?.5:0));
  const s=this.app&&this.app.settings||{};
  far*=({Low:350,Medium:550,High:800}[s.quality]||800)/800*({Near:.55,Medium:.8,Far:1}[s.dist]||1);
  if(this.state==='bus')far=Math.max(far,1000);
  // v48: outside the storm the air turns to a purple murk; a chaos fog bank shuts the view right in
  if(this.inStormTint)far=Math.min(far,300);
  if(this.chaosFogT>0)far=Math.min(far,70);
  this.fogFar=(this.fogFar||800)+(far-(this.fogFar||800))*Math.min(1,dt*2);
  this.scene.fog.far=this.fogFar;
  this.scene.fog.color.set(this.chaosFogT>0?'#dfe6ec':this.inStormTint?'#6a3aa6':toHex(p.fog));
  // wind: speed from the period, with slow gusts. Nothing blows while you are on the bus.
  const gust=1+.35*Math.sin(this.t*.7+this.wxWindPh)+.2*Math.sin(this.t*1.9+1.3);
  const spd=p.wind*2.2*gust*(this.state==='bus'?0:1);
  this.windV={x:this.wxWind[0]*spd,z:this.wxWind[1]*spd};this.wxSpd=spd;
  // v74 Steel Eclipse: in the final five the world turns deep blue under a galaxy (galK eases 0..1, see finale.js)
  const gk=this.galK||0;u.uGalaxy.value=gk;
  if(gk>0){
   const nv=(c,t)=>{c.value.set(lerp(c.value.x,t[0],gk),lerp(c.value.y,t[1],gk),lerp(c.value.z,t[2],gk))};
   nv(u.uTop,[.01,.015,.09]);nv(u.uMid,[.02,.04,.2]);nv(u.uHz,[.05,.1,.38]);nv(u.uBot,[.02,.04,.16]);
   u.uSun.value=lerp(u.uSun.value,.04,gk);u.uCloud.value*=1-gk*.85;u.uStars.value=Math.max(u.uStars.value,gk);
   if(this.sun){this.sun.intensity*=1-.7*gk;this.sun.color.lerp(GAL_SUN,gk)}
   if(this.hemi){this.hemi.intensity=lerp(this.hemi.intensity,.7,gk);this.hemi.color.lerp(GAL_HEMI,gk);this.hemi.groundColor.lerp(GAL_GND,gk)}
   this.scene.fog.color.lerp(GAL_FOG,gk);this.scene.fog.far*=1-.2*gk;
   WATER_LIGHT.value*=1-.5*gk;WATER_SKY.top.lerp(GAL_HEMI,gk);WATER_SKY.hor.lerp(GAL_FOG,gk)}
  {const q=this.finaleSky(u,lerp);if(q){WATER_LIGHT.value=lerp(WATER_LIGHT.value,.55+.4*q.pu,q.k);WATER_SKY.top.lerp(q.col,q.k*.8);WATER_SKY.hor.lerp(q.fog,q.k)}}   // v95: the Final Five sky
  this.updateWeatherTag(dt,i);
  this.updateTwisterVis(dt);
  // rain and sand, falling around the camera and driven by the wind
  const wx=this.wxWind[0],wz=this.wxWind[1];
  if(this.rainFx)this.rainFx.update(cam,dt,p.rain>.02?clamp(p.rain/1.05,0,1):0,wx*p.wind*1.6,-26,wz*p.wind*1.6);
  if(this.sandFx)this.sandFx.update(cam,dt,p.sand>.02?clamp(p.sand,0,1):0,wx*16,-1.2,wz*16);
  // splashes where the rain hits the ground around you
  if(p.rain>.02&&this.state!=='bus'){const n=Math.round(p.rain*5);for(let j=0;j<n;j++){const a=Math.random()*6.283,d=1+Math.random()*14,x=cam.x+Math.cos(a)*d,z=cam.z+Math.sin(a)*d,gy=W.H(x,z);
   if(gy>-.4)this.fx.emit(x,gy+.06,z,(Math.random()-.5)*1.4,2+Math.random()*2.2,(Math.random()-.5)*1.4,'#e3edff',.3,16,.1,0,0,.7)}}
  // lightning bolts fade out
  for(let j=this.wxBolts.length-1;j>=0;j--){const b=this.wxBolts[j];b.t-=dt;if(b.t<=0){this.dynamic.remove(b.line);b.line.geometry.dispose();b.line.material.dispose();this.wxBolts.splice(j,1)}else b.line.material.opacity=b.t/.35}
 },
 // the forecast line: the current weather, the wind, and what comes next with a countdown
 updateWeatherTag(dt,i){
  this.wxTagT-=dt;if(this.wxTagT>0)return;this.wxTagT=.25;
  if(!this.wxTagEl){this.wxTagEl=document.createElement('div');this.wxTagEl.id='wxTag';document.body.appendChild(this.wxTagEl)}
  const el=this.wxTagEl;
  if(!this.running||this.app.settings.wxLabel===false||this.over){el.style.display='none';return}
  el.style.display='block';
  const seg=this.wxSegs[i],nxt=this.wxSegs[i+1];
  const a=Math.atan2(this.windV.z,this.windV.x),arrows=['\u2192','\u2198','\u2193','\u2199','\u2190','\u2196','\u2191','\u2197'];
  const arrow=arrows[((Math.round(a/(Math.PI/4))%8)+8)%8];
  const spd=Math.round(this.wxSpd||0);
  const next=nxt?`Next: ${WEATHER_NAMES[nxt.k]} in ${Math.max(0,Math.ceil(seg.t1-this.t))}s`:'';
  const txt=`${WEATHER_NAME_NOW(this.weather)} \u00b7 Wind ${spd} m/s ${arrow}`+(next?` \u00b7 ${next}`:'');
  if(el.textContent!==txt)el.textContent=txt;
 },
 // host only: in a thunderstorm, a warning ring and then a bolt and blast on a spot near a player
 wxStrikes(dt){
  if(this.weather!=='storm'||this.t<12)return;
  this.wxStrikeT-=dt;if(this.wxStrikeT>0)return;
  this.wxStrikeT=STRIKE_MIN+Math.random()*(STRIKE_MAX-STRIKE_MIN);
  const p=this.spotNearPlayer();
  this.emit({k:'chaos',m:'',x:p.x,z:p.z,r:4,t:2.2});
  this.chaosQ.push({t:2.2,go:()=>{this.emit({k:'bolt',x:p.x,z:p.z});this.chaosBoom(p.x,p.z,4,55,-23)}});
 },
 // everyone: a lightning bolt from the sky, a flash and a thunderclap
 onBolt(ev){
  this.wxFlash=1;
  this.audio.play('thunder',new THREE.Vector3(ev.x,W.H(ev.x,ev.z),ev.z));
  const y0=W.H(ev.x,ev.z);const pts=[];const sx=ev.x+(Math.random()-.5)*14,sz=ev.z+(Math.random()-.5)*14;
  for(let i=0;i<=16;i++){const f=i/16,jit=i&&i<16?(1-f)*6:0;
   pts.push(new THREE.Vector3(lerp(sx,ev.x,f)+(Math.random()-.5)*jit,lerp(BOLT_TOP,y0,f),lerp(sz,ev.z,f)+(Math.random()-.5)*jit))}
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:'#eef5ff',transparent:true,opacity:1,fog:false}));
  this.dynamic.add(line);this.wxBolts.push({line,t:.35});
 },
};
