// v73: supernovae (Ultra, "Full" space effects). A scheduled sky event: from a time and a seed alone, so every player in a match sees the same one in the same place.
// A white-blue flash with diffraction spikes, shock rings racing outward, then a glowing orange and cyan remnant that fades over about a minute. While it burns it also
// lights the whole world from its direction (a real directional light) and the post pipeline adds a lens flare, a colour-fringe pulse and a brighter picture.
import * as THREE from 'three';
const DUR=70;
const FS=`precision highp float;varying vec2 vUv;uniform float uTau;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=p*2.1+vec2(3.1,1.7);a*=.5;}return v;}
void main(){
 vec2 p=(vUv-.5)*2.;float r=length(p),tau=uTau;
 float rise=smoothstep(0.,1.2,tau),I=rise*(exp(-max(tau-1.2,0.)/8.)*.85+.15*exp(-tau/45.));
 vec3 cold=vec3(.62,.82,1.),warm=vec3(1.,.72,.42);vec3 hot=mix(cold,warm,smoothstep(2.,26.,tau));
 float glow=exp(-r*38.)*16.+exp(-r*9.)*3.2+exp(-r*3.2)*.45;
 float sp=exp(-abs(p.x)*70.)*exp(-abs(p.y)*4.5)+exp(-abs(p.y)*70.)*exp(-abs(p.x)*4.5);
 vec2 q=vec2(p.x+p.y,p.x-p.y)*.7071;float sp2=exp(-abs(q.x)*90.)*exp(-abs(q.y)*7.)+exp(-abs(q.y)*90.)*exp(-abs(q.x)*7.);
 vec3 col=hot*(glow+sp*7.+sp2*2.2)*I;
 float R1=.055*pow(tau+.001,.62);
 float fade=1.-smoothstep(38.,66.,tau);
 float ring=exp(-pow((r-R1)*20.,2.))*fade*2.4*(1.-smoothstep(0.,40.,tau)*.6);
 float ring2=exp(-pow((r-R1*.62)*30.,2.))*fade*1.4;
 col+=mix(vec3(.5,.8,1.),vec3(1.,.55,.25),smoothstep(0.,30.,tau))*(ring+ring2);
 // the remnant: a ragged glowing shell and a faint nebula inside it
 float ang=atan(p.y,p.x);float n=fbm(vec2(ang*2.2,r*7.)+tau*.04),n2=fbm(p*5.+tau*.02);
 float rs=R1*1.06*(1.+.16*(n-.5)),edge=abs(r-rs);
 float shell=exp(-edge*edge*(1400./(.04+R1)))*smoothstep(1.5,7.,tau)*fade;
 vec3 sc=mix(vec3(1.,.35,.1),vec3(.2,.7,1.),smoothstep(.35,.75,n2));
 col+=sc*(shell*(.8+1.6*n)+smoothstep(rs,0.,r)*n2*.28*smoothstep(2.,12.,tau)*fade);
 col*=1.-smoothstep(.82,1.,r);
 gl_FragColor=vec4(col,1.);}`;
const hash=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296};
export class Cosmic{
 constructor(scene){
  this.scene=scene;
  this.mat=new THREE.ShaderMaterial({uniforms:{uTau:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:FS,
   transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
  this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=3;this.mesh.visible=false;scene.add(this.mesh);
  this.light=new THREE.DirectionalLight('#9cc8ff',0);this.light.castShadow=false;scene.add(this.light);scene.add(this.light.target);
  this.nova={on:false,dir:new THREE.Vector3(0,1,0),i:0,col:new THREE.Vector3(.62,.82,1)};this.force=null;this.k=-1;this.dir=new THREE.Vector3()}
 // inMatch: seconds since the match began; otherwise the lobby backdrop shows one every minute
 update(cam,t,inMatch,enabled,mult=1){
  const n=this.nova;let tau=-1,k=0;
  if(enabled){
   if(this.force!==null){tau=this.force;k=7}
   else{const T0=inMatch?95:6,P=(inMatch?240:70)/mult;if(t>=T0){const x=(t-T0)/P;k=Math.floor(x);tau=(x-k)*P}}}
  if(tau<0||tau>DUR){n.on=false;n.i=0;this.mesh.visible=false;this.light.intensity=0;return}
  if(k!==this.k){this.k=k;const az=hash(k,11)*6.2832,el=(18+hash(k,23)*38)*Math.PI/180;this.dir.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el))}
  const rise=Math.min(1,Math.max(0,tau/1.2));const I=rise*rise*(3-2*rise)*(Math.exp(-Math.max(tau-1.2,0)/8)*.85+.15*Math.exp(-tau/45));
  this.mat.uniforms.uTau.value=tau;
  this.mesh.visible=true;this.mesh.position.copy(cam.position).addScaledVector(this.dir,900);this.mesh.quaternion.copy(cam.quaternion);this.mesh.scale.setScalar(520);
  const w=Math.min(1,Math.max(0,(tau-2)/24));
  n.on=true;n.dir.copy(this.dir);n.i=I;n.col.set(.62+.38*w,.82-.1*w,1-.58*w);
  this.light.color.setRGB(.55+.45*w,.74-.04*w,1-.6*w);this.light.intensity=I*1.1;
  this.light.position.copy(cam.position).addScaledVector(this.dir,100);this.light.target.position.copy(cam.position);this.light.target.updateMatrixWorld()}
 dispose(){this.scene.remove(this.mesh,this.light,this.light.target);this.mat.dispose();this.mesh.geometry.dispose()}
}
