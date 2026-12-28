// v102: what the rain does to the world.
//  Cover    a small map around the camera of how high the topmost surface is, so rain stops at roofs, rooms stay dry and drops splash where they really land
//  WX       uniforms shared by every material: how wet the ground is, how full the puddles are, how hard it rains, and what the puddles mirror
//  wetPatch the shader part: wet things are darker, flat ground collects puddles that mirror the sky, and rain draws rings in them
// It hooks into every MeshLambertMaterial by itself; materials with their own onBeforeCompile call wetPatch(shader) as well.
import * as THREE from 'three';
import * as W from './world.js';

const N=64,CS=1.25,SPAN=N*CS;
const blank=new Float32Array(N*N).fill(-999);
const tex=new THREE.DataTexture(blank,N,N,THREE.RedFormat,THREE.FloatType);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.needsUpdate=true;
export const WX={
 k:{value:new THREE.Vector4(0,0,0,0)},          // wet, puddles, rain, quality (0 = only darker, 1 = puddles and reflections)
 c:{value:new THREE.Vector4(0,0,0,SPAN)},       // middle of the cover map, how far it is valid, its span
 cover:{value:tex},t:{value:0},
 top:{value:new THREE.Color('#5a9ad4')},hor:{value:new THREE.Color('#d4ecf9')},sun:{value:new THREE.Color(0,0,0)},sd:{value:new THREE.Vector3(0,1,0)},
 cube:{value:null},cubeOn:{value:0}};
export class Cover{
 constructor(){this.i=new Int32Array(N*N).fill(1e9);this.j=new Int32Array(N*N).fill(1e9);this.p=0;this.full=false}
 cell(i,j){const x=(i+.5)*CS,z=(j+.5)*CS,h=W.H(x,z),y0=h+95,r=W.rayWorld(x,y0,z,0,-1,0,97);return Math.max(r?y0-r.t:h,W.FLOOD.y)}
 // a few cells per frame: the ones that scrolled into view first, then slowly the old ones again (things get built and broken)
 update(cam,budget){const ci=Math.floor(cam.x/CS),cj=Math.floor(cam.z/CS),h=N/2;let n=0,miss=0;
  for(let k=0;k<N*N;k++){const a=k&(N-1),b=k>>6,i=ci-h+((a-(ci-h))%N+N)%N,j=cj-h+((b-(cj-h))%N+N)%N;if(this.i[k]===i&&this.j[k]===j)continue;if(n++<budget){this.i[k]=i;this.j[k]=j;blank[k]=this.cell(i,j)}else miss++}
  for(let q=0;q<6;q++){const k=this.p=(this.p+1)%(N*N);if(this.i[k]<1e8&&n<budget){const v=this.cell(this.i[k],this.j[k]);if(v!==blank[k]){blank[k]=v;n++}}}
  if(n)tex.needsUpdate=true;this.full=miss===0;WX.c.value.set((ci+.5)*CS,(cj+.5)*CS,(h-2)*CS,SPAN)}
 at(x,z){const i=Math.floor(x/CS),j=Math.floor(z/CS),k=(((j%N)+N)%N)*N+(((i%N)+N)%N);return this.i[k]===i&&this.j[k]===j?blank[k]:null}
 // 1 under the open sky, 0 well inside (a soft average of the cells around you)
 open(p){let s=0,n=0;for(const[a,b]of[[0,0],[2.2,0],[-2.2,0],[0,2.2],[0,-2.2]]){const v=this.at(p.x+a,p.z+b);if(v===null)continue;n++;if(v<p.y+.35)s++}return n?s/n:1}
}

export const FLW={value:new THREE.Vector2(0,0)};   // v105: x = is there a flood, y = its level
const HEAD=`uniform vec2 uFlW;uniform vec4 uWxK,uWxC;uniform sampler2D tWxCov;uniform float uWxT;uniform vec3 uWxTop,uWxHor,uWxSun,uWxSd;uniform samplerCube tWxCube;uniform float uWxCube;
float wxh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float wxn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wxh(i),wxh(i+vec2(1.,0.)),f.x),mix(wxh(i+vec2(0.,1.)),wxh(i+vec2(1.,1.)),f.x),f.y);}
// rings from drops: the slope they add to still water
vec2 wxr(vec2 p,float t){vec2 g=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?1.9:2.7)+float(k)*7.3,c=floor(q);vec2 f=fract(q)-.5;float r=wxh(c),a=fract(t*(1.1+r*.6)+r*7.),st=floor(t*(1.1+r*.6)+r*7.);vec2 o=vec2(wxh(c+st*1.7),wxh(c+st*2.3+5.))*.5-.25;vec2 e=f-o;float d=length(e)+1e-4,w=d-a*.42;g+=e/d*sin(w*52.)*exp(-w*w*900.)*(1.-a);}return g;}
`;
const NORM=`#include <normal_fragment_maps>
 float wxW=0.,wxP=0.;
 if(uFlW.x>.5){mat3 fV=mat3(viewMatrix);vec3 fP=cameraPosition-vViewPosition*fV;float fd=fP.y-uFlW.y;if(fd<1.5&&fd>-14.){float fb=1.-smoothstep(.15,1.05,fd+(wxn(fP.xz*.9)-.5)*.8);diffuseColor.rgb*=1.-.42*fb;
  if(fd<0.){float ca=1.-abs(wxn(fP.xz*.75+uWxT*.35)*2.-1.),cb=1.-abs(wxn(fP.xz*1.1-uWxT*.28+7.)*2.-1.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.95,1.05),.7)+vec3(.55,.8,.75)*pow(ca*cb,5.)*.5*smoothstep(-9.,-.4,fd);}}}
 if(uWxK.x>.004){mat3 wV=mat3(viewMatrix);vec3 wP=cameraPosition-vViewPosition*wV,wN=normal*wV;
  vec2 wq=wP.xz+(vec2(wxn(wP.xz*1.7),wxn(wP.xz*1.7+9.))-.5)*1.5,wr=abs(wP.xz-uWxC.xy);
  float ins=step(max(wr.x,wr.y),uWxC.z);float open=mix(1.,step(texture2D(tWxCov,wq/uWxC.w).r,wP.y+.75),ins);
  float up=clamp(wN.y,0.,1.);wxW=uWxK.x*open*(.45+.55*up);
  if(uWxK.w>.5&&up>.93&&uWxK.y>.01){float dn=wxn(wP.xz*.23)*.62+wxn(wP.xz*.81+3.)*.28+wxn(wP.xz*2.9)*.1;wxP=smoothstep(0.,.07,uWxK.y*.62-dn+.03)*smoothstep(.93,.985,up)*open;
   if(wxP>0.){vec2 g=uWxK.z>.02?wxr(wP.xz,uWxT)*uWxK.z*clamp(1.3-length(vViewPosition)*.045,0.,1.):vec2(0.);vec3 n2=normalize(vec3(-g.x*.6,1.,-g.y*.6));normal=normalize(mix(normal,wV*n2,wxP));}}
  float g8=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(g8),diffuseColor.rgb,1.12)*.56,wxW*.85);diffuseColor.rgb*=1.-wxP*.35;}
`;
const OUT=`
 if(wxW>0.&&uWxK.w>.5){mat3 wV=mat3(viewMatrix);vec3 v8=normalize(vViewPosition),r8=reflect(-v8,normal)*wV;r8.y=abs(r8.y)+.01;float F=.025+.975*pow(1.-clamp(dot(normal,v8),0.,1.),5.);
  vec3 sk=mix(uWxHor,uWxTop,smoothstep(0.,.55,r8.y));if(uWxCube>.5&&wxP>.02)sk=pow(min(textureCube(tWxCube,r8).rgb,vec3(3.)),vec3(2.2));
  float m=clamp(F*(wxP*1.35+wxW*.16)+wxP*.07,0.,.88);outgoingLight=mix(outgoingLight,sk,m);
  float sp=max(dot(normalize(r8),uWxSd),0.);outgoingLight+=uWxSun*(pow(sp,220.)*3.*wxP+pow(sp,26.)*.10*wxW);}
#include <opaque_fragment>`;
export function wetPatch(s,noPuddles){
 if(s.fragmentShader.indexOf('uWxK')>=0||s.fragmentShader.indexOf('#include <normal_fragment_maps>')<0)return s;
 const u=s.uniforms;u.uFlW=FLW;u.uWxK=WX.k;u.uWxC=WX.c;u.tWxCov=WX.cover;u.uWxT=WX.t;u.uWxTop=WX.top;u.uWxHor=WX.hor;u.uWxSun=WX.sun;u.uWxSd=WX.sd;u.tWxCube=WX.cube;u.uWxCube=WX.cubeOn;
 // straight behind the common helpers, so everything it uses is known
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <normal_fragment_maps>',noPuddles?NORM.replace('up>.93&&','up>9.&&'):NORM).replace('#include <opaque_fragment>',OUT);return s}
const LP=THREE.MeshLambertMaterial.prototype,OWN=function(s){wetPatch(s)};LP.onBeforeCompile=OWN;LP.customProgramCacheKey=function(){return this.onBeforeCompile===OWN?'wet102':this.onBeforeCompile.toString()};
// draw something that is not out in the weather (the weapon in your hands, a film set)
export function dry(fn){const v=WX.k.value,x=v.x;v.x=0;try{return fn()}finally{v.x=x}}
