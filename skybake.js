// v69: the sky as a cube map. The procedural sky shader (about 13 noise lookups for every sky pixel, at full screen resolution) is drawn into a small
// half-float cube map, one face every 55 ms, and the screen then shows a single texture read. Clouds drift slowly, so nobody can tell,
// and the sun disc keeps values above 1.0 so bloom and the lens flare see it. The lightning flash is added at display time.
import * as THREE from 'three';
const HASH='float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}';
export class SkyBake{
 constructor(renderer,sky,size,hdr){
  this.r=renderer;this.sky=sky;this.live=sky.material;this.size=0;this.hdr=hdr;this.face=0;this.acc=0;this.last=performance.now();this.on=false;
  const u=Object.assign({},this.live.uniforms,{uFlash:{value:0}});
  this.bakeMat=new THREE.ShaderMaterial({uniforms:u,vertexShader:this.live.vertexShader,fragmentShader:this.live.fragmentShader,defines:Object.assign({},this.live.defines),side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false});
  this.scene=new THREE.Scene();this.mesh=new THREE.Mesh(sky.geometry,this.bakeMat);this.mesh.frustumCulled=false;this.scene.add(this.mesh);
  this.display=null;this.setSize(size)}
 setSize(size){
  if(size===this.size)return;this.size=size;{const n=size<=192?6:size<=256?9:12;if(this.bakeMat.defines.STEPS!==n){this.bakeMat.defines.STEPS=n;this.bakeMat.needsUpdate=true}}if(this.rt)this.rt.dispose();
  this.rt=new THREE.WebGLCubeRenderTarget(size,{type:this.hdr?THREE.HalfFloatType:THREE.UnsignedByteType,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  this.cc=new THREE.CubeCamera(.1,3000,this.rt);this.cc.coordinateSystem=this.r.coordinateSystem;this.cc.updateCoordinateSystem();this.cc.updateMatrixWorld(true);   // v102: without this all six sides looked the same way
  if(!this.display){
   const du=Object.assign({},this.live.uniforms,{tCube:{value:this.rt.texture}});
   this.display=new THREE.ShaderMaterial({uniforms:du,side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:this.live.vertexShader,
    fragmentShader:`varying vec3 vP;uniform samplerCube tCube;uniform float uFlash,uStars,uTime,uCosmic;uniform vec4 uFlashDir;${HASH}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec4 t=textureCube(tCube,vP);vec3 d=normalize(vP);float fd=max(dot(d,uFlashDir.xyz),0.);vec3 c=t.rgb+uFlash*(.05+t.a*(.10+.62*pow(fd,5.)+1.5*pow(fd,40.))*(.55+t.g))*vec3(.78,.84,1.);
 if(uCosmic>0.&&uStars>.05&&d.y>.02){
  // aurora: slow curtains of green and violet light with vertical rays
  vec2 p=d.xz/(d.y+.25);float tt=uTime*.05;
  float wave=sin(p.x*1.3+tt*2.+sin(p.y*.9+tt)*1.5)*.5+.5;
  float u=p.y*.8+sin(p.x*.5+tt)*.6;float curtain=exp(-pow((fract(u*.35+.2)-.5)*3.2,2.));
  float rays=vn(vec2(p.x*9.,tt*3.));float hf=smoothstep(.02,.18,d.y)*(1.-smoothstep(.45,.9,d.y));
  float a=curtain*(.35+.9*rays)*(.3+.7*wave)*hf;
  vec3 ac=mix(vec3(.1,1.,.5),vec3(.6,.25,1.),smoothstep(.15,.65,d.y+rays*.15));
  c+=ac*a*uStars*uCosmic*1.4*(1.-t.a*.8);
  // shooting stars
  for(int i=0;i<5;i++){float fi=float(i),per=7.+fi*3.1,x=(uTime+fi*13.)/per,ph=floor(x),lt=fract(x)*per,life=1.6;
   if(lt<life){float k=lt/life;vec3 s=normalize(vec3(hash(vec2(ph,fi))*2.-1.,.35+hash(vec2(ph,fi+9.))*.6,hash(vec2(fi,ph+4.))*2.-1.));
    vec3 v=normalize(cross(s,vec3(hash(vec2(ph+2.,fi))-.5,1.,hash(vec2(ph+5.,fi))-.5)));
    vec3 hd=normalize(s+v*k*.9),tl=normalize(s+v*max(k-.18,0.)*.9);vec3 e=hd-tl;float el=max(length(e),1e-4);
    float tt2=clamp(dot(d-tl,e/el)/el,0.,1.);float dist=length(d-normalize(tl+e*tt2));
    c+=vec3(1.,.92,.8)*smoothstep(.0035,0.,dist)*tt2*(1.-k)*3.5*uStars*uCosmic;}}
 }
 c+=(hash(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`})
  }else this.display.uniforms.tCube.value=this.rt.texture;
  this.dirty=true;if(this.on)this.bakeAll()}
 bakeFace(i){
  const r=this.r,cam=this.cc.children[i],cur=r.getRenderTarget(),af=r.getActiveCubeFace(),am=r.getActiveMipmapLevel(),ac=r.autoClear;
  r.autoClear=false;r.setRenderTarget(this.rt,i);r.render(this.scene,cam);r.setRenderTarget(cur,af,am);r.autoClear=ac}
 bakeAll(){for(let i=0;i<6;i++)this.bakeFace(i);this.dirty=false}
 enable(on){
  if(on===this.on)return;this.on=on;this.sky.material=on?this.display:this.live;if(on){this.bakeAll();this.last=performance.now()}}
 // HDR sun strength (1 = the old look, more when the post pipeline can use it)
 refresh(){if(this.on)this.bakeAll()}
 setHdr(k){this.live.uniforms.uHdr.value=k}
 // a filtered copy of the sky for metal and car paint (MeshStandardMaterial only); refreshed every few seconds
 updateEnv(scene,on){
  if(!on){if(scene.environment){scene.environment=null}return}
  const now=performance.now();if(scene.environment&&now-(this.envT||0)<45000)return;this.envT=now;
  if(!this.pm)this.pm=new THREE.PMREMGenerator(this.r);
  
  // v98: always filter into the same target. Making a new one every few seconds piled up memory until the tab died
  if(this.envRT&&this.envSize!==this.size){this.envRT.dispose();this.envRT=null}
  const rt=this.envRT=this.pm.fromCubemap(this.rt.texture,this.envRT||null);this.envSize=this.size;scene.environment=rt.texture;scene.environmentIntensity=.75}
 tick(){
  if(!this.on)return;const now=performance.now();this.acc+=now-this.last;this.last=now;
  if(this.acc>(this.slow?400:80)||this.dirty){this.acc=0;this.dirty=false;this.bakeFace(this.face);this.face=(this.face+1)%6}}
}
