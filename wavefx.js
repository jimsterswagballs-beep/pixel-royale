// v95: giant waves, used by the Final Five (a ring of tidal waves outside the storm) and by the season cutscene (one straight wall).
// The shape is a curling profile swept along a line or a circle, all in the vertex shader, so a wave costs one draw call.
import * as THREE from 'three';

const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const V=`uniform float uT,uH,uCurl,uRing,uLen;varying float vV,vS;varying vec3 vN2,vW;
${NOISE}
// v: 0 at the back foot, .55 at the crest, 1 at the lip that curls over the front. returns (forward, up)
vec2 prof(float v){
 if(v<.55){float k=v/.55;return vec2(-1.55*(1.-k)*(1.-k),k*k*(3.-2.*k));}
 float k=(v-.55)/.45,a=k*(1.2+uCurl*2.1);return vec2(sin(a)*.34*(.4+uCurl)+k*.12,1.-(1.-cos(a))*.3);}
vec3 at(float s,float v){
 float along=s*uLen,j=(n2(vec2(along*.045+uT*.25,1.))-.5)*.5+(n2(vec2(along*.17-uT*.6,7.))-.5)*.16;
 vec2 p=prof(v);float h=uH*(1.+j);p*=h;
 if(uRing>0.){float a=s*6.28318,r=uRing-p.x;return vec3(cos(a)*r,p.y,sin(a)*r);}
 return vec3(along,p.y,p.x+(n2(vec2(along*.03,uT*.2))-.5)*h*.5);}
void main(){float s=uv.x,v=uv.y;vec3 P=at(s,v),A=at(s+.004,v),B=at(s,min(1.,v+.02)),C=at(s,max(0.,v-.02));
 vec3 n=normalize(cross(A-P,B-C));vN2=normalize((modelMatrix*vec4(n,0.)).xyz);vV=v;vS=s*uLen;vec4 w=modelMatrix*vec4(P,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const F=`uniform float uT,uA,uGlow;uniform vec3 uDeep,uLight,uFog;uniform float uFogFar;varying float vV,vS;varying vec3 vN2,vW;
${NOISE}
void main(){vec3 n=vN2;vec3 vd=normalize(cameraPosition-vW);if(dot(n,vd)<0.)n=-n;
 float st=n2(vec2(vS*.55,vV*16.-uT*5.))*.6+n2(vec2(vS*1.3,vV*38.-uT*9.))*.4;                 // streaks being pulled up the face
 st=floor(st*5.)/5.;
 vec3 c=mix(uDeep,uLight,smoothstep(.1,.95,vV)*.75+st*.25);
 c+=uLight*smoothstep(.45,.8,vV)*.45*(1.-smoothstep(.9,1.,vV));                                // light through the thin top
 float foam=smoothstep(.74,.97,vV+(st-.5)*.3)+smoothstep(.13,.0,vV)*.8+step(.86,n2(vec2(vS*.8,vV*9.-uT*3.)))*.35;
 c=mix(c,vec3(.95,.99,1.),clamp(foam,0.,1.));
 c*=.62+.5*max(0.,dot(n,normalize(vec3(.4,.8,.3))));c+=uGlow*uLight*.6;
 float f=smoothstep(uFogFar*.35,uFogFar,length(cameraPosition-vW));
 gl_FragColor=vec4(mix(c,uFog,f*.75),uA);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
// o: {len, h, ring} ring = radius for a circle of waves (0 for a straight one, which runs along x and rolls towards +z)
export function makeWave(o={}){
 const seg=o.seg||160,row=22,g=new THREE.PlaneGeometry(1,1,seg,row);
 const u={uT:{value:0},uH:{value:o.h||30},uCurl:{value:o.curl===undefined?.7:o.curl},uRing:{value:o.ring||0},uLen:{value:o.len||400},uA:{value:1},uGlow:{value:0},uDeep:{value:new THREE.Color(o.deep||'#06365e')},uLight:{value:new THREE.Color(o.light||'#2fc0d8')},uFog:{value:new THREE.Color(o.fog||'#9ab4c4')},uFogFar:{value:o.fogFar||700}};
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:F,side:THREE.DoubleSide,transparent:!!o.fade}));
 g.attributes.uv.needsUpdate=true;if(!o.ring){const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setX(i,a.getX(i)-.5)}
 m.frustumCulled=false;m.userData.u=u;return m}
