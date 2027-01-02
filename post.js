// v69: the HDR post-processing pipeline.
// The world is drawn (with optional MSAA) into a half-float target, so the sun, lamps, fire and lightning can be brighter than white.
// From that: ambient occlusion, a bloom chain (13-tap downsample / tent upsample), the lens flare, sun shafts, motion blur, chromatic
// aberration and sharpening are all added in ONE composite pass, then tone mapping, colour grading, vignette and grain, then FXAA if chosen.
// If every effect is off, none of this runs and the original direct-to-screen path is used (so Low costs exactly what it did before).
import * as THREE from 'three';
import {SUN_VEC} from './sunvec.js';

const FS_V='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';

export function hdrSupported(r){
 try{const g=r.getContext(),e=r.extensions;return !!(e&&(e.has('EXT_color_buffer_float')||e.has('EXT_color_buffer_half_float')))&&r.capabilities.isWebGL2!==false}catch(err){return false}}

// ---------------------------------------------------------------- shaders
const BLOOM_PRE=`precision highp float;varying vec2 vUv;uniform sampler2D tSrc;uniform vec2 uTexel;uniform vec2 uThr;
vec3 pf(vec3 c){c=min(c,vec3(60.));float br=max(c.r,max(c.g,c.b));float knee=uThr.x*uThr.y+1e-4;float s=clamp(br-uThr.x+knee,0.,2.*knee);s=s*s/(4.*knee);float k=max(s,br-uThr.x)/max(br,1e-4);return c*k;}
vec3 T(vec2 o){return pf(texture2D(tSrc,vUv+o*uTexel).rgb);}
float kw(vec3 c){return 1./(1.+dot(c,vec3(.2126,.7152,.0722)));}
void main(){
 vec3 A=T(vec2(-2.,2.)),B=T(vec2(0.,2.)),C=T(vec2(2.,2.)),D=T(vec2(-2.,0.)),E=T(vec2(0.)),F=T(vec2(2.,0.)),G=T(vec2(-2.,-2.)),H=T(vec2(0.,-2.)),I=T(vec2(2.,-2.)),J=T(vec2(-1.,1.)),K=T(vec2(1.,1.)),L=T(vec2(-1.,-1.)),M=T(vec2(1.,-1.));
 vec3 g0=(A+B+D+E)*.25,g1=(B+C+E+F)*.25,g2=(D+E+G+H)*.25,g3=(E+F+H+I)*.25,g4=(J+K+L+M)*.25;
 float w0=kw(g0)*.125,w1=kw(g1)*.125,w2=kw(g2)*.125,w3=kw(g3)*.125,w4=kw(g4)*.5;
 gl_FragColor=vec4((g0*w0+g1*w1+g2*w2+g3*w3+g4*w4)/(w0+w1+w2+w3+w4),1.);}`;
const BLOOM_DOWN=`precision highp float;varying vec2 vUv;uniform sampler2D tSrc;uniform vec2 uTexel;
vec3 T(vec2 o){return texture2D(tSrc,vUv+o*uTexel).rgb;}
void main(){
 vec3 A=T(vec2(-2.,2.)),B=T(vec2(0.,2.)),C=T(vec2(2.,2.)),D=T(vec2(-2.,0.)),E=T(vec2(0.)),F=T(vec2(2.,0.)),G=T(vec2(-2.,-2.)),H=T(vec2(0.,-2.)),I=T(vec2(2.,-2.)),J=T(vec2(-1.,1.)),K=T(vec2(1.,1.)),L=T(vec2(-1.,-1.)),M=T(vec2(1.,-1.));
 gl_FragColor=vec4((A+C+G+I)*.03125+(B+D+F+H)*.0625+E*.125+(J+K+L+M)*.125,1.);}`;
const BLOOM_UP=`precision highp float;varying vec2 vUv;uniform sampler2D tSrc;uniform vec2 uTexel;uniform float uRad,uWeight;
vec3 T(vec2 o){return texture2D(tSrc,vUv+o*uTexel*uRad).rgb;}
void main(){
 vec3 c=T(vec2(-1.,1.))+T(vec2(1.,1.))+T(vec2(-1.,-1.))+T(vec2(1.,-1.))+2.*(T(vec2(0.,1.))+T(vec2(0.,-1.))+T(vec2(1.,0.))+T(vec2(-1.,0.)))+4.*T(vec2(0.));
 gl_FragColor=vec4(c*(1./16.)*uWeight,1.);}`;

const SUNVIS=`precision highp float;varying vec2 vUv;uniform sampler2D tDepth,tPrev;uniform vec2 uSunUV;uniform float uK,uOn,uAspect;
void main(){
 float acc=0.;
 for(int i=0;i<24;i++){float a=float(i)*2.39996;float r=sqrt((float(i)+.5)/24.)*.03;vec2 p=uSunUV+vec2(cos(a)/uAspect,sin(a))*r;
  float d=(p.x<0.||p.x>1.||p.y<0.||p.y>1.)?1.:texture2D(tDepth,p).r;acc+=(d>=.99999)?1.:0.;}
 float now=acc/24.*uOn;float prev=texture2D(tPrev,vec2(.5)).r;gl_FragColor=vec4(mix(prev,now,uK),0.,0.,1.);}`;

const AO_COMMON=`uniform sampler2D tDepth;uniform mat4 uProj;uniform float uNear,uFar;
float lz(float d){return uNear*uFar/(uFar-d*(uFar-uNear));}
vec3 vpos(vec2 uv,float d){float zn=d*2.-1.;float vz=-uProj[3][2]/(zn+uProj[2][2]);return vec3((uv*2.-1.)*vec2(-vz/uProj[0][0],-vz/uProj[1][1]),vz);}`;
const AO_MAIN=`precision highp float;varying vec2 vUv;uniform sampler2D tScene;uniform float uGIR,uSeed;uniform vec2 uTexel;uniform float uRadius,uBias,uPower;uniform vec3 uK[12];
${AO_COMMON}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float D(vec2 uv){return texture2D(tDepth,uv).r;}
void main(){
 float d=D(vUv);if(d>=.99999||d<.002){gl_FragColor=vec4(1.);return;}
 vec3 P=vpos(vUv,d);vec2 e=uTexel*1.5;
 float dr=D(vUv+vec2(e.x,0.)),dl=D(vUv-vec2(e.x,0.)),du=D(vUv+vec2(0.,e.y)),dd=D(vUv-vec2(0.,e.y));
 vec3 Pr=vpos(vUv+vec2(e.x,0.),dr),Pl=vpos(vUv-vec2(e.x,0.),dl),Pu=vpos(vUv+vec2(0.,e.y),du),Pd=vpos(vUv-vec2(0.,e.y),dd);
 vec3 dx=abs(Pr.z-P.z)<abs(Pl.z-P.z)?Pr-P:P-Pl;vec3 dy=abs(Pu.z-P.z)<abs(Pd.z-P.z)?Pu-P:P-Pd;
 vec3 N=normalize(cross(dx,dy));if(N.z<0.)N=-N;
 float a=ign(gl_FragCoord.xy)*6.2831853;vec3 rv=vec3(cos(a),sin(a),0.);vec3 t=normalize(rv-N*dot(rv,N));vec3 b=cross(N,t);
 float occ=0.;
 for(int i=0;i<12;i++){vec3 k=uK[i];vec3 sp=P+(t*k.x+b*k.y+N*k.z)*uRadius;vec4 o=uProj*vec4(sp,1.);vec2 suv=o.xy/o.w*.5+.5;
  float sd=D(suv);float sz=sd>=.99999?-1e4:vpos(suv,sd).z;
  float rc=smoothstep(0.,1.,uRadius/max(abs(P.z-sz),1e-3));occ+=(sz>=sp.z+uBias?1.:0.)*rc;}
 float ao=pow(clamp(1.-occ/12.,0.,1.),uPower);ao=mix(ao,1.,smoothstep(45.,110.,-P.z));
#ifdef GI
 // bounced light: what the surfaces around this point would throw back onto it
 vec3 gi=vec3(0.);float a2=ign(gl_FragCoord.yx+uSeed*5.3)*6.2831853;
 for(int i=0;i<10;i++){float fi=(float(i)+.5)/10.;float an=a2+float(i)*2.39996,cz=sqrt(1.-fi*.92),sz=sqrt(1.-cz*cz);float len=uGIR*(.25+.75*fract(fi*7.3+a2));
  vec3 sp=P+(t*cos(an)*sz+b*sin(an)*sz+N*cz)*len;vec4 o=uProj*vec4(sp,1.);if(o.w<=0.)continue;vec2 suv=o.xy/o.w*.5+.5;if(suv.x<0.||suv.x>1.||suv.y<0.||suv.y>1.)continue;
  float sd=D(suv);if(sd>=.99999)continue;vec3 q=vpos(suv,sd)-P;float l=length(q);if(l<.05||l>uGIR*2.2)continue;
  gi+=min(texture2D(tScene,suv).rgb,vec3(4.))*max(dot(N,q/l)-.05,0.)/(1.+l*l*.12);}
 gl_FragColor=vec4(gi*.32*(1.-smoothstep(50.,110.,-P.z)),ao);}
#else
 gl_FragColor=vec4(0.,0.,0.,ao);}
#endif`;
const AO_BLUR=`precision highp float;varying vec2 vUv;uniform sampler2D tAO;uniform vec2 uTexel;
${AO_COMMON}
void main(){
 float zc=lz(texture2D(tDepth,vUv).r);vec4 s=vec4(0.);float w=0.;
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 o=vec2(float(x),float(y))*uTexel;float z=lz(texture2D(tDepth,vUv+o).r);float k=exp(-abs(z-zc)/(.08*zc+.15));s+=texture2D(tAO,vUv+o)*k;w+=k;}
 gl_FragColor=s/max(w,1e-4);}`;

// v98 (Ultra): one pass that relights the finished picture: bounced light from nearby surfaces, small sharp shadows where things touch, and the
// island mirrored in the sea. Everything comes from the picture and its depth, so it costs the same however much is on the map.
const LIT=`precision highp float;varying vec2 vUv;uniform sampler2D tScene,tAO;uniform mat4 uInvVP,uVP;uniform vec3 uCamPos,uSunDir,uSunV,uHaze;uniform vec2 uTexel;
uniform float uGI,uContact,uSSR,uWaterY,uTime,uSeed,uSunK;
${AO_COMMON}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float D(vec2 uv){return texture2D(tDepth,uv).r;}
vec3 wpos(vec2 uv,float d){vec4 w=uInvVP*vec4(uv*2.-1.,d*2.-1.,1.);return w.xyz/w.w;}
vec2 swell(vec2 p){vec2 g=vec2(0.);for(int i=0;i<4;i++){float fi=float(i),a=fi*2.39996+.4,k=.17*pow(1.9,fi);vec2 d=vec2(cos(a),sin(a));g+=d*cos(dot(d,p)*k+uTime*(1.1+.5*fi))*.030*pow(.78,fi);}return g;}
void main(){
 float d=D(vUv);vec3 col=texture2D(tScene,vUv).rgb;gl_FragColor=vec4(col,1.);if(d<.002)return;
 float jit=ign(gl_FragCoord.xy+uSeed*5.3);
 if(d<.99999){
  vec3 P=vpos(vUv,d);
  if(uGI>0.&&-P.z<110.){vec3 g=texture2D(tAO,vUv).rgb;float m=max(col.r,max(col.g,col.b));col+=g*(col/(m+.12))*uGI;}
  if(uContact>0.&&uSunK>.02&&-P.z<45.){
   vec2 e=uTexel*1.5;vec3 r1=vpos(vUv+vec2(e.x,0.),D(vUv+vec2(e.x,0.))),l1=vpos(vUv-vec2(e.x,0.),D(vUv-vec2(e.x,0.))),u1=vpos(vUv+vec2(0.,e.y),D(vUv+vec2(0.,e.y))),d1=vpos(vUv-vec2(0.,e.y),D(vUv-vec2(0.,e.y)));
   vec3 dx=abs(r1.z-P.z)<abs(l1.z-P.z)?r1-P:P-l1,dy=abs(u1.z-P.z)<abs(d1.z-P.z)?u1-P:P-d1;vec3 N=normalize(cross(dx,dy));if(dot(N,P)>0.)N=-N;
   float ndl=dot(N,uSunV);
   if(ndl>.05){float len=.35+min(-P.z*.03,.6),occ=0.;vec3 o=P+N*(.012-P.z*.0016);
    for(int i=0;i<12;i++){float s=(float(i)+jit)/12.;vec3 q=o+uSunV*len*s*s;vec4 c=uProj*vec4(q,1.);vec2 su=c.xy/c.w*.5+.5;if(su.x<0.||su.x>1.||su.y<0.||su.y>1.)break;
     float sd=D(su);if(sd<.002)continue;float dz=vpos(su,sd).z-q.z;if(dz>.012-P.z*.0012&&dz<.35){occ=1.-s*.6;break;}}
    col*=1.-occ*uContact*uSunK*(1.-smoothstep(28.,45.,-P.z))*vec3(.52,.48,.40);}}
 }
 if(uSSR>0.&&uCamPos.y>uWaterY+.05){
  vec3 W=wpos(vUv,min(d,.99999)),rd=normalize(W-uCamPos);
  if(rd.y<-.0015){float tw=(uWaterY-uCamPos.y)/rd.y,ts=d>=.99999?1e6:length(W-uCamPos);
   if(tw<ts-.04&&tw<700.){vec3 Q=uCamPos+rd*tw;vec2 g=swell(Q.xz)*(1.-.75*smoothstep(30.,220.,tw));vec3 n=normalize(vec3(-g.x,1.,-g.y)),R=reflect(rd,n);R.y=max(R.y,.01);R=normalize(R);
    float F=.02+.98*pow(1.-clamp(dot(n,-rd),0.,1.),5.);float stp=.35+tw*.012,t=stp*jit,hit=0.;vec2 hu=vec2(0.);
    for(int i=0;i<30;i++){vec3 q=Q+R*t;vec4 c=uVP*vec4(q,1.);if(c.w<=0.)break;vec2 su=c.xy/c.w*.5+.5;if(su.x<0.||su.x>1.||su.y<0.||su.y>1.)break;
     float sd=D(su);if(sd<.99999&&sd>.002){float dz=c.w-lz(sd);if(dz>0.&&dz<stp*2.+.6){
       float lo=t-stp,hi=t;for(int j=0;j<4;j++){float md=(lo+hi)*.5;vec4 c2=uVP*vec4(Q+R*md,1.);vec2 s2=c2.xy/c2.w*.5+.5;if(c2.w-lz(D(s2))>0.){hi=md;su=s2;}else lo=md;}
       if(wpos(su,D(su)).y>uWaterY-.1){hit=1.;hu=su;}break;}}
     stp*=1.2;t+=stp;}
    if(hit>.5){vec2 ed=smoothstep(vec2(0.),vec2(.12),hu)*smoothstep(vec2(0.),vec2(.12),1.-hu);col=mix(col,min(texture2D(tScene,hu).rgb,vec3(6.)),clamp(F*1.5+.05,0.,.85)*ed.x*ed.y*uSSR);}}}}
 gl_FragColor=vec4(col,1.);}`;

const COMPOSITE=`precision highp float;varying vec2 vUv;
uniform sampler2D tScene,tBloom,tDepth,tAO,tVis,tExp;uniform float uAutoExp;
uniform vec2 uTexel,uRes;uniform float uAspect,uTime;
uniform float uBloom,uFlare,uFlareHi,uShafts,uMB,uCA,uSharp,uAO,uVig,uGrain,uExposure,uTone,uFinal;
uniform vec2 uSunUV;uniform float uSunOn;uniform vec3 uSunCol;
uniform mat4 uInvVP,uPrevVP;uniform float uShutter;
uniform vec3 uGrade,uLift,uGain;
uniform vec2 uNovaUV;uniform float uNovaI,uNovaOn;uniform vec3 uNovaCol;
uniform vec3 uCamPos,uHazeCol,uSunDir;uniform float uAtmo;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 S(vec2 p){return texture2D(tScene,p).rgb;}
vec3 aces(vec3 x){x*=.85;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 softTone(vec3 x){vec3 k=vec3(.62);vec3 y=k+(1.-k)*(1.-exp(-(x-k)/(1.-k)));return mix(x,y,step(k,x));}
// v98: bright colours are pressed together by their strongest channel, so a white wall in the sun keeps its boards and a red roof stays red
vec3 filmic(vec3 x){float p=max(x.r,max(x.g,x.b));if(p<1e-4)return x;const float a=.38;float q=max(p-a,0.)/(1.-a);float o=p<a?p:a+(1.-a)*q/(q+1.);vec3 y=x*(o/p);return mix(y,vec3(o),.55*smoothstep(1.5,9.,p));}
vec3 toSRGB(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));}
vec3 tint(float t){return .5+.5*cos(6.2831853*(t+vec3(0.,.33,.67)));}
#ifndef FINAL_ONLY
vec3 sampleCA(vec2 p,vec2 cd){return (uCA>0.||uNovaI>.01)?vec3(S(p+cd).r,S(p).g,S(p-cd).b):S(p);}
vec3 flareTex(vec2 uv){
 vec3 acc=vec3(0.);vec2 gv=(vec2(.5)-uv)*.42;
 for(int i=0;i<4;i++){vec2 o=fract(uv+gv*float(i+1));float w=1.-length(vec2(.5)-o)/.7071;w=pow(max(w,0.),6.);
  vec3 c=vec3(texture2D(tBloom,o+gv*.012).r,texture2D(tBloom,o).g,texture2D(tBloom,o-gv*.012).b);acc+=max(c-vec3(1.6),0.)*w*tint(float(i)*.21+.1);}
 vec2 hv=normalize(gv+1e-5)*.42;float hw=pow(max(1.-length(vec2(.5)-fract(uv+hv))/.7071,0.),5.);
 vec3 hc=vec3(texture2D(tBloom,uv+hv*1.02).r,texture2D(tBloom,uv+hv).g,texture2D(tBloom,uv+hv*.98).b);acc+=max(hc-vec3(1.6),0.)*hw*1.6;
 return acc*.5;}
vec3 flareSun(vec2 uv){
 vec2 asp=vec2(uAspect,1.);float vis=texture2D(tVis,vec2(.5)).r;if(vis<.002)return vec3(0.);
 vec2 sp=uSunUV;vec2 d=(uv-sp)*asp;float r=length(d);
 float edge=smoothstep(1.9,.3,length((sp-.5)*asp));
 float glow=exp(-r*10.)*.8+exp(-r*3.4)*.28+exp(-r*1.2)*.07;
 float streak=exp(-abs(d.y)*70.)*exp(-abs(d.x)*3.2)*.4;
 vec3 f=uSunCol*(glow+streak);
 if(uFlareHi>.5){
  vec2 ax=vec2(.5)-sp;
  for(int i=0;i<6;i++){float t=i==0?.32:i==1?.62:i==2?1.12:i==3?1.55:i==4?-.35:2.1;float rad=i==0?.05:i==1?.09:i==2?.04:i==3?.13:i==4?.07:.2;
   vec2 gp=sp+ax*t;float dd=length((uv-gp)*asp)/rad;
   float ring=smoothstep(1.,.88,dd)*(.18+.82*smoothstep(.45,1.,dd));
   f+=tint(float(i)*.17+.05)*ring*(i==3?.16:.1)*(1.-float(i)*.05);}
  f+=uSunCol*exp(-abs(length((uv-.5)*asp)-.62)*18.)*.05*smoothstep(0.,.5,length((sp-.5)*asp));
 }
 return f*vis*edge;}
// the supernova's own lens flare: glow, a cross streak and ghost rings, hidden when the sky around it is blocked
vec3 flareNova(vec2 uv){
 vec2 asp=vec2(uAspect,1.);vec2 d=(uv-uNovaUV)*asp;float r=length(d);
 float vis=0.;for(int i=0;i<4;i++){vec2 q=uNovaUV+vec2(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.)*.012;vis+=(q.x<0.||q.x>1.||q.y<0.||q.y>1.)?1.:(texture2D(tDepth,q).r>=.99999?1.:0.);}vis*=.25;
 float edge=smoothstep(1.9,.3,length((uNovaUV-.5)*asp));
 float glow=exp(-r*12.)*1.2+exp(-r*3.5)*.4+exp(-r*1.1)*.08;
 float streak=exp(-abs(d.y)*55.)*exp(-abs(d.x)*2.2)*.7+exp(-abs(d.x)*55.)*exp(-abs(d.y)*2.2)*.5;
 vec3 f=uNovaCol*(glow+streak);
 vec2 ax=vec2(.5)-uNovaUV;
 for(int i=0;i<5;i++){float t=i==0?.4:i==1?.8:i==2?1.3:i==3?-.45:1.9;float rad=i==0?.06:i==1?.1:i==2?.045:i==3?.08:.17;
  float dd=length((uv-(uNovaUV+ax*t))*asp)/rad;f+=tint(float(i)*.19+.4)*smoothstep(1.,.85,dd)*(.2+.8*smoothstep(.45,1.,dd))*.16;}
 return f*uNovaI*vis*edge*2.2;}
vec3 shafts(vec2 uv){
 vec2 dir=uSunUV-uv;float dist=length(dir*vec2(uAspect,1.));float falloff=exp(-dist*1.7);if(falloff<.01)return vec3(0.);
 vec2 stp=dir/20.*.9;vec2 p=uv;float sky=0.,w=1.,n=0.;
 for(int i=0;i<20;i++){p+=stp;float d=(p.x<0.||p.x>1.||p.y<0.||p.y>1.)?1.:texture2D(tDepth,p).r;sky+=(d>=.99999?1.:0.)*w;n+=w;w*=.955;}
 return uSunCol*(sky/n)*falloff;}
#endif
void main(){
 vec2 uv=vUv;vec3 col;
#ifdef FINAL_ONLY
 col=S(uv);
#else
 float depth=texture2D(tDepth,uv).r;bool isVm=depth<.002;
 vec2 cd=(uv-.5)*(uCA+uNovaI*.9)*.010;
 vec2 vel=vec2(0.);
 if(uMB>0.&&!isVm){vec4 wp=uInvVP*vec4(uv*2.-1.,depth*2.-1.,1.);wp/=wp.w;vec4 pp=uPrevVP*wp;vec2 puv=pp.xy/pp.w*.5+.5;vel=(uv-puv)*uShutter;float l=length(vel);if(l>.035)vel*=.035/l;}
 if(dot(vel,vel)>1e-8){col=vec3(0.);for(int i=0;i<8;i++){float t=float(i)/7.-.5;col+=sampleCA(uv+vel*t,cd);}col/=8.;}
 else col=sampleCA(uv,cd);
 if(uSharp>0.){vec3 n=(S(uv+vec2(uTexel.x,0.))+S(uv-vec2(uTexel.x,0.))+S(uv+vec2(0.,uTexel.y))+S(uv-vec2(0.,uTexel.y)))*.25;col=max(col+(min(col,vec3(3.))-min(n,vec3(3.)))*uSharp,0.);}
 if(uAO>0.&&!isVm)col*=mix(1.,texture2D(tAO,uv).a,uAO);
 // atmospheric haze: thicker low down and far away, tinted by the sky, and glowing toward the sun (aerial perspective)
 if(uAtmo>0.&&!isVm&&depth<.99999){
  vec4 wp=uInvVP*vec4(uv*2.-1.,depth*2.-1.,1.);wp/=wp.w;vec3 rel=wp.xyz-uCamPos;float dist=length(rel);vec3 vd=rel/max(dist,1e-3);
  float hm=(uCamPos.y+wp.y)*.5;float f=1.-exp(-dist*uAtmo*.0014*exp(-max(hm-2.,0.)*.035));
  float sg=pow(max(dot(vd,uSunDir),0.),5.)*uSunOn;
  vec3 hz=uHazeCol*(1.+sg*1.6)+uSunCol*sg*.5;
  col=mix(col,hz,clamp(f,0.,.85));}
 if(uShafts>0.&&uSunOn>0.)col+=shafts(uv)*uShafts*texture2D(tVis,vec2(.5)).r;
 if(uBloom>0.)col+=texture2D(tBloom,uv).rgb*uBloom;
 if(uFlare>0.){vec3 f=flareSun(uv);if(uFlareHi>.5)f+=flareTex(uv)*uSunOn;col+=f*uFlare;}
 if(uNovaOn>.5&&uNovaI>.01)col+=flareNova(uv);
#endif
#ifdef FINAL_ONLY
 if(true){
#else
 if(uFinal>.5){
#endif
  col*=1.+uNovaI*.06;col+=uNovaCol*uNovaI*.012;
  col*=uExposure*(uAutoExp>.5?texture2D(tExp,vec2(.5)).r:1.);
  if(uTone>2.5)col=filmic(col);else if(uTone>1.5)col=aces(col);else if(uTone>.5)col=softTone(col);
  col=toSRGB(col);
  float lum=dot(col,vec3(.2126,.7152,.0722));
  col+=uLift*(1.-lum)*(1.-lum);col*=mix(vec3(1.),uGain,lum);
  col=(col-.5)*uGrade.y+.5;col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,uGrade.x);col*=uGrade.z;
  vec2 q=(uv-.5)*vec2(uAspect,1.);col*=1.-uVig*smoothstep(.28,.95,length(q));
  col+=(hash(uv*uRes+fract(uTime)*91.7)-.5)*uGrain*.1;
  col+=(hash(gl_FragCoord.xy)-.5)/255.;
  col=clamp(col,0.,1.);
 }
 gl_FragColor=vec4(col,1.);}`;

const TAA=`precision highp float;varying vec2 vUv;uniform sampler2D tCur,tHist,tDepth;uniform vec2 uTexel;uniform mat4 uInvVP,uPrevVP;uniform float uBlend;
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 itm(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),1e-3);}
vec3 C(vec2 o){return tm(min(texture2D(tCur,vUv+o*uTexel).rgb,vec3(60.)));}
void main(){
 vec3 c=C(vec2(0.));vec3 mn=c,mx=c;
 for(int i=0;i<8;i++){vec2 o=i==0?vec2(-1.,-1.):i==1?vec2(0.,-1.):i==2?vec2(1.,-1.):i==3?vec2(-1.,0.):i==4?vec2(1.,0.):i==5?vec2(-1.,1.):i==6?vec2(0.,1.):vec2(1.,1.);vec3 n=C(o);mn=min(mn,n);mx=max(mx,n);}
 float d=texture2D(tDepth,vUv).r;vec2 puv=vUv;float mv=0.;
 if(d>=.002){vec4 wp=uInvVP*vec4(vUv*2.-1.,d*2.-1.,1.);wp/=wp.w;vec4 pp=uPrevVP*wp;puv=pp.xy/pp.w*.5+.5;mv=length(vUv-puv);}
 vec3 h=tm(texture2D(tHist,puv).rgb);h=clamp(h,mn,mx);
 float b=uBlend+clamp(mv*40.,0.,.25);
 if(puv.x<0.||puv.x>1.||puv.y<0.||puv.y>1.)b=1.;
 gl_FragColor=vec4(itm(mix(h,c,clamp(b,0.,1.))),1.);}`;
const EXPO=`precision highp float;varying vec2 vUv;uniform sampler2D tScene,tPrev;uniform float uK,uKey;
void main(){
 float acc=0.,wt=0.;
 for(int j=0;j<12;j++)for(int i=0;i<12;i++){vec2 q=(vec2(float(i),float(j))+.5)/12.;float w=1.-.6*length(q-.5);vec3 c=texture2D(tScene,q).rgb;float l=dot(min(c,vec3(8.)),vec3(.2126,.7152,.0722));acc+=log(l+.002)*w;wt+=w;}
 float L=exp(acc/wt);float target=clamp(uKey/L,.7,1.55);
 float prev=texture2D(tPrev,vec2(.5)).r;if(prev<.05)prev=1.;
 gl_FragColor=vec4(mix(prev,target,uK),0.,0.,1.);}`;
const COPY=`precision highp float;varying vec2 vUv;uniform sampler2D tSrc;void main(){gl_FragColor=texture2D(tSrc,vUv);}`;
const FXAA=`precision highp float;varying vec2 vUv;uniform sampler2D tSrc;uniform vec2 uTexel;
vec3 T(vec2 o){return texture2D(tSrc,vUv+o*uTexel).rgb;}
void main(){
 vec3 nw=T(vec2(-1.,-1.)),ne=T(vec2(1.,-1.)),sw=T(vec2(-1.,1.)),se=T(vec2(1.,1.)),m=T(vec2(0.));vec3 L=vec3(.299,.587,.114);
 float lnw=dot(nw,L),lne=dot(ne,L),lsw=dot(sw,L),lse=dot(se,L),lm=dot(m,L);
 float mn=min(lm,min(min(lnw,lne),min(lsw,lse))),mx=max(lm,max(max(lnw,lne),max(lsw,lse)));
 vec2 dir=vec2(-((lnw+lne)-(lsw+lse)),(lnw+lsw)-(lne+lse));
 float red=max((lnw+lne+lsw+lse)*.25*.125,1./128.);float rcp=1./(min(abs(dir.x),abs(dir.y))+red);
 dir=clamp(dir*rcp,vec2(-8.),vec2(8.))*uTexel;
 vec3 a=.5*(texture2D(tSrc,vUv+dir*(1./3.-.5)).rgb+texture2D(tSrc,vUv+dir*(2./3.-.5)).rgb);
 vec3 b=a*.5+.25*(texture2D(tSrc,vUv+dir*-.5).rgb+texture2D(tSrc,vUv+dir*.5).rgb);
 float lb=dot(b,L);gl_FragColor=vec4((lb<mn||lb>mx)?a:b,1.);}`;

// grading presets: [saturation, contrast, brightness, lift rgb (shadow tint), gain rgb (highlight tint)]
export const GRADES={
 Default:[1,1,1,[0,0,0],[1,1,1]],
 Vivid:[1.18,1.08,1.02,[0,0,0],[1.02,1.0,.98]],
 Cinematic:[1.04,1.12,.98,[-.012,.008,.03],[1.07,1.0,.9]],
 Warm:[1.08,1.04,1.02,[.01,0,-.012],[1.08,1.01,.88]],
 Cool:[1.02,1.05,1.0,[-.01,.005,.025],[.92,1.0,1.08]],
 Noir:[.12,1.22,.98,[0,0,0],[1,1,1.02]],
 Realistic:[.9,1.1,1.01,[-.006,.004,.012],[1.04,1,.95]]};

const cfgOf=s=>{
 const n=v=>Math.max(0,(+v||0)/100);
 const aa=String(s.aa||'Off'),samples=aa.includes('8x')?8:aa.includes('4x')?4:aa.includes('2x')?2:0;
 return {bloom:n(s.bloom),bloomRad:n(s.bloomRad),flare:s.flare==='Off'?0:s.flare==='High'?1:.8,flareHi:s.flare==='High'?1:0,flareInt:n(s.flareInt),shafts:n(s.shafts),
  tone:s.tone==='Filmic'?3:s.tone==='ACES'?2:s.tone==='Soft'?1:0,exposure:(+s.exposure||100)/100,ao:s.ao==='Off'?0:s.ao==='High'?2:1,aoInt:n(s.aoInt),mb:n(s.mblur),vig:n(s.vig),ca:n(s.ca),grain:n(s.grain),sharp:n(s.sharp),atmo:n(s.atmo),gi:s.ao==='Off'?0:n(s.bounce),contact:s.contact?1:0,ssr:s.ssr?1:0,
  fxaa:aa==='FXAA',taa:aa==='TAA',autoExp:!!s.autoExp,samples,grade:GRADES[s.grade]||GRADES.Default,vib:(+s.vib||132)/100,bright:(+s.bright||108)/100}};
export function postWanted(s){const c=cfgOf(s);return c.gi>0||c.contact>0||c.ssr>0||c.bloom>0||c.flare>0||c.shafts>0||c.ao>0||c.mb>0||c.vig>0||c.ca>0||c.grain>0||c.sharp>0||c.atmo>0||c.fxaa||c.taa||c.autoExp||c.samples>0||c.tone>0||s.grade!=='Default'&&!!s.grade}

export class Post{
 constructor(renderer){
  this.r=renderer;this.enabled=false;this.cfg=cfgOf({});this.supported=hdrSupported(renderer);
  this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.scene=new THREE.Scene();
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  this.tri=new THREE.Mesh(geo,null);this.tri.frustumCulled=false;this.scene.add(this.tri);
  const M=(frag,u,o={},defs)=>new THREE.ShaderMaterial(Object.assign({uniforms:u,vertexShader:FS_V,fragmentShader:(defs?defs:'')+frag,depthTest:false,depthWrite:false},o));
  const V2=()=>({value:new THREE.Vector2(1,1)});
  this.mPre=M(BLOOM_PRE,{tSrc:{value:null},uTexel:V2(),uThr:{value:new THREE.Vector2(1,.5)}});
  this.mDown=M(BLOOM_DOWN,{tSrc:{value:null},uTexel:V2()});
  this.mUp=M(BLOOM_UP,{tSrc:{value:null},uTexel:V2(),uRad:{value:1},uWeight:{value:1}},{transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor});
  this.mVis=M(SUNVIS,{tDepth:{value:null},tPrev:{value:null},uSunUV:V2(),uK:{value:1},uOn:{value:0},uAspect:{value:1}});
  const kern=[];{let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
   for(let i=0;i<12;i++){const v=new THREE.Vector3(rnd()*2-1,rnd()*2-1,rnd()*.9+.1).normalize();const sc=.15+.85*Math.pow(i/12,2);kern.push(v.multiplyScalar(sc*(.4+.6*rnd())))}}
  const aoU={tDepth:{value:null},uProj:{value:new THREE.Matrix4()},uNear:{value:.08},uFar:{value:1600},uTexel:V2(),uRadius:{value:1.4},uBias:{value:.06},uPower:{value:1.6},uK:{value:kern},tScene:{value:null},uGIR:{value:4.5},uSeed:{value:0}};
  this.mAO=M(AO_MAIN,aoU);this.mAOG=M(AO_MAIN,aoU,{},'#define GI\n');
  this.mLit=M(LIT,{tScene:{value:null},tAO:{value:null},tDepth:{value:null},uProj:{value:new THREE.Matrix4()},uVP:{value:new THREE.Matrix4()},uInvVP:{value:new THREE.Matrix4()},uNear:{value:.08},uFar:{value:1600},uTexel:V2(),
   uCamPos:{value:new THREE.Vector3()},uSunDir:{value:new THREE.Vector3()},uSunV:{value:new THREE.Vector3()},uHaze:{value:new THREE.Vector3()},uGI:{value:0},uContact:{value:0},uSSR:{value:0},uWaterY:{value:0},uTime:{value:0},uSeed:{value:0},uSunK:{value:0}});
  this.mAOB=M(AO_BLUR,{tAO:{value:null},tDepth:{value:null},uProj:{value:new THREE.Matrix4()},uNear:{value:.08},uFar:{value:1600},uTexel:V2()});
  const cu=()=>({tScene:{value:null},tBloom:{value:null},tDepth:{value:null},tAO:{value:null},tVis:{value:null},tExp:{value:null},uAutoExp:{value:0},uTexel:V2(),uRes:V2(),uAspect:{value:1},uTime:{value:0},
   uBloom:{value:0},uFlare:{value:0},uFlareHi:{value:0},uShafts:{value:0},uMB:{value:0},uCA:{value:0},uSharp:{value:0},uAO:{value:0},uVig:{value:0},uGrain:{value:0},uExposure:{value:1},uTone:{value:0},uFinal:{value:1},
   uSunUV:V2(),uSunOn:{value:0},uSunCol:{value:new THREE.Vector3(1,.9,.7)},uInvVP:{value:new THREE.Matrix4()},uPrevVP:{value:new THREE.Matrix4()},uShutter:{value:.5},
   uGrade:{value:new THREE.Vector3(1,1,1)},uLift:{value:new THREE.Vector3()},uGain:{value:new THREE.Vector3(1,1,1)},uNovaUV:V2(),uNovaI:{value:0},uNovaOn:{value:0},uNovaCol:{value:new THREE.Vector3(.6,.8,1)},uCamPos:{value:new THREE.Vector3()},uHazeCol:{value:new THREE.Vector3(.6,.7,.9)},uSunDir:{value:new THREE.Vector3(0,1,0)},uAtmo:{value:0}});
  this.mComp=M(COMPOSITE,cu());this.mFinal=M(COMPOSITE,cu(),{},'#define FINAL_ONLY\n');
  this.mTaa=M(TAA,{tCur:{value:null},tHist:{value:null},tDepth:{value:null},uTexel:V2(),uInvVP:{value:new THREE.Matrix4()},uPrevVP:{value:new THREE.Matrix4()},uBlend:{value:.1}});
  this.mExp=M(EXPO,{tScene:{value:null},tPrev:{value:null},uK:{value:1},uKey:{value:.3}});
  this.frame=0;this.taaA=null;this.taaB=null;this.expA=null;this.expB=null;
  this.mCopy=M(COPY,{tSrc:{value:null}});this.mFxaa=M(FXAA,{tSrc:{value:null},uTexel:V2()});
  this.vp=new THREE.Matrix4();this.prevVP=new THREE.Matrix4();this.havePrev=false;this.tmp=new THREE.Vector4();this.t=0;this.lastT=performance.now();
  this.sceneRT=null;this.bl=[];this.aoRT=null;this.aoRT2=null;this.fullRT=null;this.ldrRT=null;this.visA=null;this.visB=null;this.key='';
 }
 configure(settings){this.cfg=cfgOf(settings);this.enabled=this.supported&&postWanted(settings)}
 mkRT(w,h,o={}){const rt=new THREE.WebGLRenderTarget(w,h,Object.assign({type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false},o));rt.texture.colorSpace=THREE.NoColorSpace;return rt}
 drop(){for(const k of['sceneRT','litRT','aoRT','aoRT2','fullRT','ldrRT','visA','visB','taaA','taaB','expA','expB'])if(this[k]){this[k].dispose();if(this[k].depthTexture)this[k].depthTexture.dispose();this[k]=null}for(const b of this.bl)b.dispose();this.bl=[];this.key=''}
 ensure(w,h,fw,fh,low){
  const cfg=this.cfg,r=this.r;let samples=low?0:Math.min(cfg.samples,r.capabilities.maxSamples||0);
  const key=[w,h,fw,fh,low,samples,cfg.fxaa,cfg.ao>0,cfg.taa,cfg.autoExp,cfg.gi>0,cfg.gi+cfg.contact+cfg.ssr>0].join('|');if(key===this.key)return;this.drop();this.key=key;
  const filt=low?THREE.NearestFilter:THREE.LinearFilter;
  const dt=new THREE.DepthTexture(w,h);dt.type=THREE.UnsignedIntType;
  this.sceneRT=this.mkRT(w,h,{minFilter:filt,magFilter:filt,depthBuffer:true,depthTexture:dt,samples});
  let bw=w,bh=h;for(let i=0;i<6;i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);this.bl.push(this.mkRT(bw,bh))}
  if(cfg.ao>0){const aw=Math.max(2,w>>1),ah=Math.max(2,h>>1);const ty={type:cfg.gi>0?THREE.HalfFloatType:THREE.UnsignedByteType};this.aoRT=this.mkRT(aw,ah,ty);this.aoRT2=this.mkRT(aw,ah,ty)}
  if(cfg.gi+cfg.contact+cfg.ssr>0)this.litRT=this.mkRT(w,h,{minFilter:filt,magFilter:filt});
  if(low)this.fullRT=this.mkRT(fw,fh,{depthBuffer:true});
  if(cfg.fxaa)this.ldrRT=this.mkRT(fw,fh,{type:THREE.UnsignedByteType});
  if(cfg.taa&&!low){this.taaA=this.mkRT(w,h);this.taaB=this.mkRT(w,h)}
  if(cfg.autoExp){this.expA=this.mkRT(1,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});this.expB=this.mkRT(1,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter})}
  this.visA=this.mkRT(1,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});this.visB=this.mkRT(1,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});this.havePrev=false}
 pass(mat,target,clear){const r=this.r;this.tri.material=mat;r.setRenderTarget(target);if(clear)r.clear();r.render(this.scene,this.cam)}
 setGrade(u,cfg,final){
  u.uExposure.value=cfg.exposure;u.uTone.value=cfg.tone;u.uVig.value=cfg.vig*.85;u.uGrain.value=cfg.grain;
  const g=cfg.grade;u.uGrade.value.set(g[0]*cfg.vib,g[1]*1.05,g[2]*cfg.bright);u.uLift.value.set(...g[3]);u.uGain.value.set(...g[4])}
 // game: the Game (scene, sky, sprites); cam: the camera; drawVm: a function that draws the first-person weapon (or null)
 render(game,cam,drawVm){
  const r=this.r,cfg=this.cfg,app=game.app,pf=app.pf||1,low=pf<.99,db=r.getDrawingBufferSize(this.v2||(this.v2=new THREE.Vector2()));
  const fw=db.x|0,fh=db.y|0,w=low?Math.max(8,Math.ceil(fw*pf)):fw,h=low?Math.max(8,Math.ceil(fh*pf)):fh;
  this.ensure(w,h,fw,fh,low);
  const now=performance.now(),dt=Math.min(.1,(now-this.lastT)/1000);this.lastT=now;this.t+=dt;
  const srt=this.sceneRT;
  game.setSpriteDepth(low,db,srt.depthTexture,cam);
  r.autoClear=true;
  if(low)cam.layers.set(0);else cam.layers.enableAll();
  const taa=cfg.taa&&!low,vc=game.vmCam;let jx=0,jy=0,pe8=cam.projectionMatrix.elements[8],pe9=cam.projectionMatrix.elements[9];
  if(taa){const hal=(i,b)=>{let f=1,x=0;while(i>0){f/=b;x+=f*(i%b);i=Math.floor(i/b)}return x};const k=(this.frame++%16)+1;jx=(hal(k,2)-.5)*2/w;jy=(hal(k,3)-.5)*2/h;
   cam.projectionMatrix.elements[8]+=jx;cam.projectionMatrix.elements[9]+=jy}
  r.setRenderTarget(srt);r.render(game.scene,cam);
  cam.layers.enableAll();
  if(taa){cam.projectionMatrix.elements[8]=pe8;cam.projectionMatrix.elements[9]=pe9}
  // camera matrices
  this.vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  r.autoClear=false;
  const sky=game.sky&&game.sky.material.uniforms;
  // ---- ambient occlusion (half resolution, depth only; drawn before the weapon so it never darkens around it)
  if(cfg.ao>0){
   const u=this.mAO.uniforms;u.tDepth.value=srt.depthTexture;u.uProj.value.copy(cam.projectionMatrix);u.uNear.value=cam.near;u.uFar.value=cam.far;u.uTexel.value.set(1/srt.width,1/srt.height);
   u.uRadius.value=cfg.ao===2?1.6:1.3;u.uPower.value=cfg.ao===2?1.7:1.4;u.tScene.value=srt.texture;u.uSeed.value=taa?this.frame%16:0;this.pass(cfg.gi>0?this.mAOG:this.mAO,this.aoRT,false);
   const b=this.mAOB.uniforms;b.tAO.value=this.aoRT.texture;b.tDepth.value=srt.depthTexture;b.uProj.value.copy(cam.projectionMatrix);b.uNear.value=cam.near;b.uFar.value=cam.far;b.uTexel.value.set(1/this.aoRT.width,1/this.aoRT.height);
   this.pass(this.mAOB,this.aoRT2,false)}
  // ---- where the sun is on screen, and how much of it can be seen (smoothed over time on the GPU, no read-back)
  let sunOn=0;const sunUV=this.sunUV||(this.sunUV=new THREE.Vector2()),sunCol=this.sunCol||(this.sunCol=new THREE.Vector3());
  if(sky){
   const t=this.tmp.set(cam.position.x+SUN_VEC.x*1000,cam.position.y+SUN_VEC.y*1000,cam.position.z+SUN_VEC.z*1000,1).applyMatrix4(this.vp);
   if(t.w>.01){sunUV.set(t.x/t.w*.5+.5,t.y/t.w*.5+.5);sunOn=Math.min(1,Math.max(0,sky.uSun.value/1.5))*(SUN_VEC.y>-.02?1:0)*(1-Math.min(1,sky.uStars.value*1.5));if(game.bz&&game.bz.arena&&game.bz.arena.noSun)sunOn=0}
   const warm=sky.uWarm.value*.7,sc=sky.uSunCol.value;sunCol.set(sc.x+(1-sc.x)*warm,sc.y+(.58-sc.y)*warm,sc.z+(.24-sc.z)*warm)}
  const novaUV=this.novaUV||(this.novaUV=new THREE.Vector2()),nv=game.cosmic&&game.cosmic.nova;let novaOn=0,novaI=0;
  if(nv&&nv.on){novaI=nv.i;const t=this.tmp.set(cam.position.x+nv.dir.x*1000,cam.position.y+nv.dir.y*1000,cam.position.z+nv.dir.z*1000,1).applyMatrix4(this.vp);if(t.w>.01){novaUV.set(t.x/t.w*.5+.5,t.y/t.w*.5+.5);novaOn=1}}
  const needVis=cfg.flare>0||cfg.shafts>0;let visTex=this.visA.texture;
  if(needVis){
   const u=this.mVis.uniforms;u.tDepth.value=srt.depthTexture;u.tPrev.value=this.visA.texture;u.uSunUV.value.copy(sunUV);u.uOn.value=sunOn;u.uAspect.value=fw/fh;u.uK.value=1-Math.exp(-dt*9);
   this.pass(this.mVis,this.visB,false);const tmp=this.visA;this.visA=this.visB;this.visB=tmp;visTex=this.visA.texture}
  // ---- the first-person weapon goes into the same target, with its depth squeezed to the very front so the effects can tell it apart
  const gl=r.getContext();
  if(drawVm&&!low){
   let ve8=0,ve9=0;if(taa&&vc){ve8=vc.projectionMatrix.elements[8];ve9=vc.projectionMatrix.elements[9];vc.projectionMatrix.elements[8]+=jx;vc.projectionMatrix.elements[9]+=jy}
   gl.depthRange(0,.001);r.setRenderTarget(srt);r.clearDepth();drawVm();gl.depthRange(0,1);
   if(taa&&vc){vc.projectionMatrix.elements[8]=ve8;vc.projectionMatrix.elements[9]=ve9}}
  // ---- temporal anti-aliasing: blend this (jittered) frame with the reprojected history, clamped to the local colour range
  let src=srt.texture;
  if(this.litRT){const u=this.mLit.uniforms;u.tScene.value=srt.texture;u.tAO.value=cfg.ao>0?this.aoRT2.texture:null;u.tDepth.value=srt.depthTexture;u.uProj.value.copy(cam.projectionMatrix);u.uVP.value.copy(this.vp);u.uInvVP.value.copy(this.vp).invert();
   u.uNear.value=cam.near;u.uFar.value=cam.far;u.uTexel.value.set(1/srt.width,1/srt.height);u.uCamPos.value.copy(cam.position);u.uSunV.value.copy(SUN_VEC).transformDirection(cam.matrixWorldInverse);
   u.uGI.value=cfg.gi*1.05;u.uContact.value=cfg.contact;u.uSSR.value=cfg.ssr;u.uTime.value=this.t;u.uSeed.value=taa?this.frame%16:0;u.uWaterY.value=game.world&&game.world.water?game.world.water.position.y:-999;
   u.uSunK.value=sky?Math.min(1,Math.max(0,sky.uSun.value/1.5))*(SUN_VEC.y>.03?1:0)*(1-Math.min(1,sky.uStars.value*1.5)):0;
   this.pass(this.mLit,this.litRT,false);src=this.litRT.texture}
  if(taa){
   const t=this.mTaa.uniforms;t.tCur.value=src;t.tHist.value=this.taaA.texture;t.tDepth.value=srt.depthTexture;t.uTexel.value.set(1/w,1/h);
   t.uInvVP.value.copy(this.vp).invert();t.uPrevVP.value.copy(this.prevVP);t.uBlend.value=this.havePrev?.1:1;
   this.pass(this.mTaa,this.taaB,false);const tt=this.taaA;this.taaA=this.taaB;this.taaB=tt;src=this.taaA.texture}
  // ---- auto exposure: the average brightness is measured on the GPU and the exposure eases toward it (no read-back)
  if(cfg.autoExp){const e=this.mExp.uniforms;e.tScene.value=src;e.tPrev.value=this.expA.texture;e.uK.value=1-Math.exp(-dt*1.4);this.pass(this.mExp,this.expB,false);const te=this.expA;this.expA=this.expB;this.expB=te}
  // ---- bloom
  let bloomTex=null;
  if(cfg.bloom>0||cfg.flare>0){
   const thr=this.mPre.uniforms;thr.tSrc.value=src;thr.uTexel.value.set(1/srt.width,1/srt.height);thr.uThr.value.set(cfg.tone===3?2.1:.95,.55);
   this.pass(this.mPre,this.bl[0],false);
   const L=this.bl.length;
   for(let i=1;i<L;i++){const d=this.mDown.uniforms;d.tSrc.value=this.bl[i-1].texture;d.uTexel.value.set(1/this.bl[i-1].width,1/this.bl[i-1].height);this.pass(this.mDown,this.bl[i],false)}
   const rad=.55+cfg.bloomRad*.9;
   for(let i=L-1;i>0;i--){const u=this.mUp.uniforms;u.tSrc.value=this.bl[i].texture;u.uTexel.value.set(1/this.bl[i].width,1/this.bl[i].height);u.uRad.value=1;u.uWeight.value=i===L-1?1:rad;this.pass(this.mUp,this.bl[i-1],false)}
   bloomTex=this.bl[0].texture}
  // ---- composite
  const toScreen=!low&&!cfg.fxaa,u=this.mComp.uniforms;
  u.tScene.value=src;u.tExp.value=cfg.autoExp?this.expA.texture:null;u.uAutoExp.value=cfg.autoExp&&!game.dr?1:0;u.tBloom.value=bloomTex;u.tDepth.value=srt.depthTexture;u.tAO.value=cfg.ao>0?this.aoRT2.texture:null;u.tVis.value=visTex;
  u.uTexel.value.set(1/srt.width,1/srt.height);u.uRes.value.set(fw,fh);u.uAspect.value=fw/fh;u.uTime.value=this.t;
  u.uBloom.value=cfg.bloom*.7;u.uFlare.value=cfg.flare*cfg.flareInt*1.15;u.uFlareHi.value=cfg.flareHi;u.uShafts.value=cfg.shafts*.3;u.uCA.value=cfg.ca+(game.caK||0);u.uSharp.value=cfg.sharp*.9;u.uAO.value=cfg.ao>0?Math.min(1,cfg.aoInt*1.1):0;
  u.uSunUV.value.copy(sunUV);u.uSunOn.value=sunOn;u.uSunCol.value.copy(sunCol);
  u.uNovaUV.value.copy(novaUV);u.uNovaOn.value=novaOn;u.uNovaI.value=novaI;if(nv)u.uNovaCol.value.copy(nv.col);
  u.uAtmo.value=cfg.atmo;u.uCamPos.value.copy(cam.position);u.uSunDir.value.copy(SUN_VEC);{const fc=game.scene.fog&&game.scene.fog.color;if(fc)u.uHazeCol.value.set(fc.r,fc.g,fc.b)}
  this.setGrade(u,cfg);
  u.uFinal.value=low?0:1;
  // motion blur: how far each pixel moved since the last frame
  u.uMB.value=0;
  if(cfg.atmo>0||(cfg.mb>0&&this.havePrev))u.uInvVP.value.copy(this.vp).invert();
  if(cfg.mb>0&&this.havePrev){u.uMB.value=1;u.uPrevVP.value.copy(this.prevVP);u.uShutter.value=Math.min(1.2,Math.max(.12,(1/110)/Math.max(dt,.004)))*cfg.mb*.9}
  this.prevVP.copy(this.vp);this.havePrev=true;
  const target=low?this.fullRT:(cfg.fxaa?this.ldrRT:null);
  this.pass(this.mComp,target,false);
  if(low){
   // pixel-effect mode: characters, name tags and the weapon are drawn sharp on top of the chunky world, then everything is graded together
   r.setRenderTarget(this.fullRT);r.autoClear=false;r.clearDepth();
   game.spritePass(cam);
   if(drawVm){r.clearDepth();drawVm()}
   const f=this.mFinal.uniforms;f.uNovaI.value=novaI;if(nv)f.uNovaCol.value.copy(nv.col);f.tScene.value=this.fullRT.texture;f.tExp.value=cfg.autoExp?this.expA.texture:null;f.uAutoExp.value=cfg.autoExp&&!game.dr?1:0;f.uTexel.value.set(1/fw,1/fh);f.uRes.value.set(fw,fh);f.uAspect.value=fw/fh;f.uTime.value=this.t;this.setGrade(f,cfg);
   this.pass(this.mFinal,cfg.fxaa?this.ldrRT:null,false)}
  if(cfg.fxaa){const x=this.mFxaa.uniforms;x.tSrc.value=this.ldrRT.texture;x.uTexel.value.set(1/fw,1/fh);this.pass(this.mFxaa,null,false)}
  r.setRenderTarget(null);r.autoClear=true}
}
