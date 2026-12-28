// Water: the sea and the river.
//  - the sea is a shader, not a flat tint: a swell of directional waves (normals computed per pixel, so it stays sharp
//    up close and calm on the horizon), Fresnel reflection of the sky, sun glitter, shallows that turn turquoise and
//    show the sand through, and white foam where the waves break on the shore. Depth comes from a height map of the ground.
//  - the river is a ribbon that follows the river's centreline, with a flowing shader: streaks, a glint pattern and foam at the banks.
import * as THREE from 'three';

// one clock for every water material (scenery.update sets it)
export const TIME={value:0};
// the sun's direction, the same as the game's directional light (game.js: position 200,300,120)
import {SUN_VEC as SUN_DIR} from './sunvec.js';
// v66: the sea and rivers follow the weather: weather.js sets how bright the day is and tints the sky they reflect
export const WATER_LIGHT={value:1};
// v102: x = how rough the wind makes the sea (1 = a light breeze), y = how hard it rains on it
export const WATER_WX={value:new THREE.Vector2(1,0)};
export const WATER_SKY={top:new THREE.Color('#5a9ad4'),hor:new THREE.Color('#d4ecf9')};   // v66: the shared sun direction, it moves during a match

const SEA_VS=`
varying vec3 vWorld;
#include <fog_pars_vertex>
void main(){
 vec4 wp=modelMatrix*vec4(position,1.0);
 vWorld=wp.xyz;
 vec4 mvPosition=viewMatrix*wp;
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;

const SEA_FS=`
uniform float uTime;
uniform vec3 uSun;
uniform sampler2D uDepth;
uniform float uHalf;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uSkyTop;
uniform samplerCube uSkyCube;uniform float uCubeOn;
uniform vec3 uSkyHor;
uniform vec3 uFoam;
uniform float uLight;uniform float uLevel,uRise;uniform vec2 uWx;
varying vec3 vWorld;
float rh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 rain(vec2 p){vec2 g=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?1.3:2.1)+float(k)*7.3,c=floor(q),f=fract(q)-.5;float r=rh(c),tt=uTime*(1.+r*.5)+r*7.,a=fract(tt),st=floor(tt);vec2 e=f-(vec2(rh(c+st*1.7),rh(c+st*2.3+5.))*.5-.25);float d=length(e)+1e-4,w=d-a*.42;g+=e/d*sin(w*46.)*exp(-w*w*700.)*(1.-a);}return g;}
#include <fog_pars_fragment>

// slope (dh/dx, dh/dz) of the swell: six directional waves, shorter and weaker each step.
// the short waves fade with distance so they never shimmer on the horizon.
vec2 swell(vec2 p,float dist){
 vec2 g=vec2(0.0);
 float fadeHi=1.0-0.8*smoothstep(90.0,420.0,dist);
 for(int i=0;i<6;i++){
  float fi=float(i);
  float ang=fi*2.39996+0.4;
  vec2 d=vec2(cos(ang),sin(ang));
  float k=0.05*pow(1.75,fi);
  float s=0.11*pow(0.72,fi)*(i<3?1.0-0.9*smoothstep(260.0,900.0,dist):fadeHi);
  float ph=dot(d,p)*k+uTime*(0.6+0.22*fi)*sqrt(k)*2.4;
  g+=d*s*cos(ph);
 }
 return g;
}

void main(){
 vec2 p=vWorld.xz;
 vec3 V=normalize(cameraPosition-vWorld);
 float dist=length(cameraPosition-vWorld);

 vec2 g=swell(p,dist)*uWx.x;
 if(uWx.y>.02)g+=rain(p)*.5*min(uWx.y,1.)*(1.-smoothstep(18.,46.,dist))+(rh(floor(p*3.)+floor(uTime*9.))-.5)*.10*uWx.y*(1.-smoothstep(30.,120.,dist));
 vec3 n=normalize(vec3(-g.x,1.0,-g.y));

 // depth from the ground height map (encoded 0..1 over -20..40 m)
 float floorH=texture2D(uDepth,(p+uHalf)/(2.0*uHalf)).r*60.0-20.0;
 float depth=max(uLevel-floorH,0.0);
 float shallow=1.0-smoothstep(0.6,6.0,depth);
 vec3 body=mix(uDeep,uShallow,pow(shallow,1.6));
 float inland=smoothstep(.3,1.6,floorH)*step(.2,uLevel);

 // sky reflection (Fresnel) and sun glitter
 vec3 R=reflect(-V,n);
 vec3 sky=mix(uSkyHor,uSkyTop,smoothstep(0.0,0.5,R.y));
 if(uCubeOn>0.5){vec3 cs=textureCube(uSkyCube,vec3(R.x,max(R.y,0.015),R.z)).rgb;sky=pow(min(cs,vec3(12.0)),vec3(2.2));}
 float ndv=clamp(dot(n,V),0.0,1.0);
 float F=0.02+0.98*pow(1.0-ndv,5.0);
 vec3 col=mix(body,sky,clamp(F*1.25,0.0,0.9));
 vec3 Hv=normalize(uSun+V);
 float ndh=max(dot(n,Hv),0.0);
 col+=vec3(1.0,0.97,0.88)*(pow(ndh,380.0)*2.4+pow(ndh,40.0)*0.12);

 // shoreline foam: it breaks along the edge of the shallows and churns with the swell
 float wob=0.5+0.5*sin(p.x*0.7+uTime*1.1+sin(p.y*0.5+uTime*0.6)*2.0);
 float edge=1.0-smoothstep(0.0,1.8+inland*(.5+2.2*uRise),depth);
 float churn=0.5+0.5*sin(depth*9.0-uTime*2.2+wob*2.0);
 float foam=edge*smoothstep(0.35,0.95,0.6*wob+0.4*churn);
 // the line where the flood meets the ground: always white, and with waves running up behind it while it rises
 if(uLevel>.2){float rl=1.-smoothstep(.0,.22+.25*uRise,depth+(rh(floor(p*2.))-.5)*.10);float run=smoothstep(.72,1.,sin(depth*4.2+uTime*3.2+wob*2.6))*(1.-smoothstep(.4,4.6,depth))*uRise;foam=max(foam,max(rl*.95,run*.85));}
 col=mix(col,uFoam,clamp(foam*0.9,0.0,0.92));

 // white horses when it blows
 if(uWx.x>1.15){float cr=dot(g,vec2(.77,.64)),cn=rh(floor(p*.9))*.5+.5*rh(floor(p*2.3));foam=max(foam,smoothstep(.17,.34,cr)*smoothstep(.45,.8,cn)*(uWx.x-1.15)*.9*(1.-smoothstep(160.,420.,dist)));col=mix(col,uFoam,clamp(foam*.8,0.,.85));}
 col*=uLight;
 float alpha=mix(0.97,0.7,shallow);
 alpha=max(alpha,foam);
 gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`;

// v105: the rivers are drawn with the very same shader as the sea (colours, waves, reflections, foam), so all water looks like one body of water. What is
// different: the depth comes from the distance to the bank, the waves run downstream, and it turns white where it falls.
const RIV_VS=SEA_VS.replace('varying vec3 vWorld;','varying vec3 vWorld;varying vec2 vUv;').replace('void main(){','void main(){vUv=uv;');
const RIV_FS=SEA_FS.replace('varying vec3 vWorld;','varying vec3 vWorld;varying vec2 vUv;')
 .replace(' vec2 p=vWorld.xz;',' if(vWorld.y<uLevel+.02)discard;   // the sea has taken this part\n vec2 p=vWorld.xz;vec3 fn=normalize(cross(dFdx(vWorld),dFdy(vWorld)));float steep=clamp((1.-abs(fn.y))*3.2,0.,1.);')
 .replace(' vec2 g=swell(p,dist)*uWx.x;',' vec2 fl=vec2(vUv.x-uTime*mix(2.2,8.,steep),vUv.y*4.);vec2 g=swell(p,dist)*uWx.x+(vec2(rn(fl*vec2(.5,1.)),rn(fl*vec2(.5,1.)+9.))-.5)*.16;')
 .replace('void main(){','float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1.,0.)),f.x),mix(rh(i+vec2(0.,1.)),rh(i+vec2(1.,1.)),f.x),f.y);}\nvoid main(){')
 .replace(/ float floorH=[^\n]*\n float depth=[^\n]*\n/,' float a1=abs(vUv.y);float floorH=0.;float depth=(1.-a1*a1)*2.4;\n')
 .replace(' if(uLevel>.2){',' foam=max(foam,steep*smoothstep(.3,.7,rn(fl*vec2(.6,2.))));\n if(uLevel>99.){');

// the depth map: the ground height of every cell of the island (and the sea around it), read by the sea shader
export function buildSeaDepth(H,half,n){
 const data=new Uint16Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=-half+(i+.5)/n*2*half,z=-half+(j+.5)/n*2*half;
  data[j*n+i]=THREE.DataUtils.toHalfFloat(Math.min(1,Math.max(0,(H(x,z)+20)/60)));
 }
 const tex=new THREE.DataTexture(data,n,n,THREE.RedFormat,THREE.HalfFloatType);
 tex.magFilter=tex.minFilter=THREE.LinearFilter;
 tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
 tex.generateMipmaps=false;tex.needsUpdate=true;
 return tex;
}

export function makeSeaMaterial(depthTex,half){
 const uniforms=Object.assign({},THREE.UniformsLib.fog,{
  uSun:{value:SUN_DIR},uDepth:{value:depthTex},uHalf:{value:half},
  uDeep:{value:new THREE.Color('#0b4a72')},uShallow:{value:new THREE.Color('#5fd6c6')},
  uSkyTop:{value:WATER_SKY.top},uSkyHor:{value:WATER_SKY.hor},uLight:WATER_LIGHT,uWx:WATER_WX,uLevel:{value:0},uRise:{value:0},uFoam:{value:new THREE.Color('#f5fbff')},uSkyCube:{value:null},uCubeOn:{value:0}});
 uniforms.uTime=TIME;
 return new THREE.ShaderMaterial({uniforms,vertexShader:SEA_VS,fragmentShader:SEA_FS,transparent:true,fog:true,depthWrite:false});
}

// sea: the sea's material
// the river: a ribbon along the centreline at the water level, with the sides on the banks
export function makeRiverMesh(path,ws,halfW,sea){
 const n=path.length,pos=[],uvs=[],idx=[];let L=0;
 for(let i=0;i<n;i++){
  const a=path[Math.max(0,i-1)],b=path[Math.min(n-1,i+1)];
  let tx=b.x-a.x,tz=b.z-a.z;const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
  const nx=-tz,nz=tx;
  if(i>0)L+=Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z);
  const y=ws[i]+.04,p=path[i];
  pos.push(p.x+nx*halfW,y,p.z+nz*halfW, p.x-nx*halfW,y,p.z-nz*halfW);
  uvs.push(L,1, L,-1);
 }
 for(let i=0;i<n-1;i++){const a=i*2,b=a+1,c=a+2,d=a+3;idx.push(a,c,b, b,c,d)}
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geo.setIndex(idx);
 const mat=new THREE.ShaderMaterial({uniforms:sea.uniforms,vertexShader:RIV_VS,fragmentShader:RIV_FS,transparent:true,fog:true,depthWrite:false,side:THREE.DoubleSide});   // the same uniforms, so the same sky, light and level
 const m=new THREE.Mesh(geo,mat);m.renderOrder=2;return m;
}
