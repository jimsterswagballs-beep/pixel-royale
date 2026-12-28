// v97: surfaces. Every wall, floor, roof and piece of furniture is an instanced shape with one flat colour. This material draws a pattern on top of that
// colour in the shader (boards, bricks, logs, tiles, planks...), so the detail costs no geometry and no textures.
// The kind of surface travels inside the instance colour: red = red + 2 * kind.
import * as THREE from 'three';
import {wetPatch} from './wetness.js';
export const K={none:0,board:1,brick:2,rib:3,panel:4,shingle:5,plank:6,tile:7,paper:8,block:9,straw:10,grain:11,log:12,fabric:13,glass:14};
export const packKind=(col,k)=>{col.r=Math.min(1.99,col.r)+2*(k||0);return col};
// v98 (Ultra): the pattern also becomes relief: mortar, board edges and tile seams catch the light, and hard surfaces shine in the sun
export const HQ={value:0};
const PAT=`uniform float uHQ;
float sh2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ln(float x,float w,float fw){float d=abs(fract(x)-.5);return 1.-smoothstep(.5-w-fw,.5-w+fw*.3,d);}   // 1 between the lines, 0 on them
vec3 surf(vec3 c,int k,vec2 u){
 vec2 f=fwidth(u);float far=clamp(1.25-max(f.x,f.y)*5.,0.,1.);if(k==0||far<=0.)return c;float m=1.;
 if(k==1){float y=u.y/.3;m=(.86+.2*fract(y))*mix(.62,1.,ln(y,.04,f.y/.3));m*=.96+.08*sh2(vec2(floor(y),floor(u.x/2.7+sh2(vec2(floor(y),1.))*3.)));}
 else if(k==2){float y=u.y/.24,r=floor(y),x=u.x/.56+mod(r,2.)*.5;float g=ln(y,.07,f.y/.24)*ln(x,.035,f.x/.56);m=mix(1.18,.84+.26*sh2(vec2(floor(x),r)),g);}
 else if(k==3){float x=u.x/.34;m=.84+.3*abs(fract(x)*2.-1.);m*=mix(.7,1.,ln(u.y/2.4,.012,f.y/2.4));}
 else if(k==4){m=mix(.74,1.,ln(u.x/1.9,.012,f.x/1.9)*ln(u.y/1.7,.012,f.y/1.7));m*=.96+.07*sh2(floor(u*vec2(4.,5.)));}
 else if(k==5){float y=u.y/.42,r=floor(y),x=u.x/.5+mod(r,2.)*.5;m=(.78+.3*fract(y))*mix(.72,1.,ln(x,.05,f.x/.5))*(.9+.2*sh2(vec2(floor(x),r)));}
 else if(k==6){float x=u.y/.24,r=floor(x),y=u.x/2.2+sh2(vec2(r,3.))*2.;m=(.86+.24*sh2(vec2(r,floor(y))))*mix(.66,1.,ln(x,.04,f.y/.24)*ln(y,.006,f.x/2.2));}
 else if(k==7){vec2 q=u/.62;float a=mod(floor(q.x)+floor(q.y),2.);m=mix(.8,1.06,a)*mix(.8,1.,ln(q.x,.02,f.x/.62)*ln(q.y,.02,f.y/.62));}
 else if(k==8){float x=u.x/.46;m=mix(.93,1.04,step(.5,fract(x)));vec2 q=fract(u/vec2(.46,.5))-vec2(.25,.5);m+=.07*(1.-smoothstep(.05,.09,length(q)));}
 else if(k==9){float y=u.y/.62,r=floor(y),x=u.x/1.15+sh2(vec2(r,2.))*.8;m=mix(.68,.86+.24*sh2(vec2(floor(x),r)),ln(y,.05,f.y/.62)*ln(x,.03,f.x/1.15));}
 else if(k==10){m=.82+.32*sh2(vec2(floor(u.x*9.),floor(u.y*26.)));}
 else if(k==11){float s=sh2(vec2(floor(u.x*2.3),floor(u.y*17.)));m=.9+.16*s;}
 else if(k==12){float y=fract(u.y/.46)-.5;m=.62+.5*sqrt(max(0.,1.-y*y*3.9));m*=.95+.1*sh2(vec2(floor(u.y/.46),floor(u.x*3.)));}
 else if(k==13){m=.95+.1*sh2(floor(u*16.));}
 else if(k==14){float d=fract((u.x+u.y)*.45);m=1.+.45*smoothstep(.42,.45,d)*(1.-smoothstep(.55,.58,d));}
 return c*mix(1.,m,far);}`;
const RELIEF=`#include <normal_fragment_maps>
#ifdef USE_COLOR
 float vGl=0.;
 if(uHQ>.5&&vSk>.5){int kk=int(vSk+.5);
  vec2 dux=dFdx(vSu),duy=dFdy(vSu);float near=clamp(1.3-max(length(dux),length(duy))*22.,0.,1.);
  if(near>0.){float e=.014;
   float h0=surf(vec3(1.),kk,vSu).x,hu=surf(vec3(1.),kk,vSu+vec2(e,0.)).x,hv=surf(vec3(1.),kk,vSu+vec2(0.,e)).x;
   float amp=kk==2||kk==9?.030:kk==12?.05:kk==5?.036:kk==1||kk==3?.030:kk==8||kk==14?.004:.018;
   vec2 gr=clamp(vec2(hu-h0,hv-h0)/e*amp,-.85,.85)*near;
   vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),R1=cross(py,normal),R2=cross(normal,px);float det=dot(px,R1);
   vec3 sg=sign(det)*(dot(gr,dux)*R1+dot(gr,duy)*R2);
   if(abs(det)>1e-12)normal=normalize(abs(det)*normal-sg);}
  vGl=kk==7?.55:kk==14?1.:kk==3||kk==4?.4:kk==6||kk==11?.22:kk==5?.16:0.;}
#endif`;
export function surfMat(opts={}){
 const m=new THREE.MeshLambertMaterial(Object.assign({color:0xffffff},opts));
 m.onBeforeCompile=s=>{
  wetPatch(s);s.uniforms.uHQ=HQ;
  s.vertexShader='varying vec2 vSu;flat varying float vSk;varying float vSd;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
 {vec3 cx=instanceMatrix[0].xyz,cy=instanceMatrix[1].xyz,cz=instanceMatrix[2].xyz;vec3 q=position*vec3(length(cx),length(cy),length(cz));vec3 n=abs(normal);
  float un=step(.999,abs(normalize(cy).y));vec3 t=instanceMatrix[3].xyz*un;if(un>.5&&abs(cx.x)<abs(cx.z)){q.xz=q.zx;}q+=t;
  vSu=n.y>.6?q.xz:n.x>n.z?q.zy:q.xy;}
#else
 vSu=vec2(0.);
#endif
 vSk=0.;vSd=0.;
#ifdef USE_INSTANCING
 vSd=max(0.,-normalize(mat3(instanceMatrix)*(normal/max(vec3(1e-4),vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))))).y);
#endif
#ifdef USE_INSTANCING_COLOR
 vSk=floor(instanceColor.r*.5+.0005);
#endif`);
  s.fragmentShader='varying vec2 vSu;flat varying float vSk;varying float vSd;\n'+PAT+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#ifdef USE_COLOR
 vec3 vc=vColor.rgb;vc.r-=2.*vSk;diffuseColor.rgb*=surf(vc,int(vSk+.5),vSu);
#else
 #include <color_fragment>
#endif`).replace('#include <normal_fragment_maps>',RELIEF).replace('#include <opaque_fragment>',`
#if defined(USE_COLOR) && NUM_DIR_LIGHTS > 0
 if(uHQ>.5&&vGl>0.){vec3 V8=normalize(vViewPosition),L8=directionalLights[0].direction;float sp=pow(max(dot(normal,normalize(V8+L8)),0.),70.);
  // only where the sun really reaches: the lit part already has the shadow in it
  float lit=smoothstep(.12,.5,dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),.03));
  outgoingLight+=directionalLights[0].color*sp*vGl*lit*.5;}
#endif
`+'outgoingLight+=diffuseColor.rgb*vSd*.34;   // ceilings catch some light from the room\n#include <opaque_fragment>')};
 m.customProgramCacheKey=()=>'surf98';return m}
