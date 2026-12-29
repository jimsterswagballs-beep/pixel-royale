// v115: solid dancers. The drawings are used exactly as they are, with real sides built along the edge of the drawing so a fella has thickness: he can turn all the way round, twist, bend and
// throw a shadow. Also the glove hands, the light of the ball, outlines, and the shader pictures of the Grandmaster film (eye, Earth, endless clock).
import * as THREE from 'three';
import {charTex} from './shared.js';
import {clamp} from './data.js';
import {put,sph,cyl,box,LM,card} from './emote5.js';
const TAU=Math.PI*2,PI=Math.PI,END='\n#include <colorspace_fragment>\n}';
const VERT=(sh)=>`attribute float layer,wall;varying float vK;uniform float uB,uTw,uW,uLen;varying vec2 vU;varying float vZ;varying vec3 vP;varying float vLit;
void main(){vU=(uv-.5)*uW+.5;vec3 q=vec3(position.xy*uW,layer*${sh?'0.':'.17'});q.y+=.88;float h=clamp(q.y/1.8,0.,1.15);vZ=layer;vK=wall;vP=q;
 ${sh?'q=vec3(q.x+uB*h*h+q.y*uLen*.32,.0,q.y*uLen);':'q.x+=uB*h*h;q.y-=abs(uB)*h*h*.16;float a=uTw*(h-.35);q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;'}
 vec3 n=normalize(mat3(modelMatrix)*vec3(sin(uTw*(h-.35)),0.,cos(uTw*(h-.35))));vLit=.80+.20*max(0.,dot(n,normalize(vec3(viewMatrix[0][2],.0,viewMatrix[2][2]))));gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`;
// how: 0 the drawing, 1 one flat colour, 2 without colour. u is shared by everything that belongs to one fella, so shadow and outline bend with him
const FRAG=`varying float vK;uniform sampler2D map,back;uniform int how;uniform vec3 uC,uT,uLP,uLC;uniform float uA,uO;varying vec2 vU;varying float vZ,vLit;varying vec3 vP;
float al(vec2 p){return p.x<0.||p.y<0.||p.x>1.||p.y>1.?0.:texture2D(map,p).a;}
void main(){float a=al(vU);if(a<.5&&vK<.5)discard;vec3 c=texture2D(map,vU).rgb;if(vK>.5)c=c*.5+.012;else if(vZ<-.98){vec2 b=vec2(1.-vU.x,vU.y);vec4 k=texture2D(back,b);if(!gl_FrontFacing&&k.a>.5)c=k.rgb;}
 float l=dot(c,vec3(.3,.59,.11));if(how==1)c=uC;else{if(how==2)c=vec3(l)*uC;c*=vLit*uA*uT;
  float d=distance(vP,uLP),f=1./(.12+d*d*2.2);float e=1.-min(min(al(vU+vec2(.03,0.)),al(vU-vec2(.03,0.))),min(al(vU+vec2(0.,.03)),al(vU-vec2(0.,.03))));c+=c*uLC*f*1.1+uLC*vec3(1.,.55,.3)*step(.5,e)*f*.7;}
 gl_FragColor=vec4(c,uO);`+END;
const LINE=`uniform sampler2D map;uniform vec3 uC;uniform float uR,uO;varying vec2 vU;varying float vZ,vLit;varying vec3 vP;
float al(vec2 p){return p.x<0.||p.y<0.||p.x>1.||p.y>1.?0.:step(.5,texture2D(map,p).a);}
void main(){float a=al(vU);for(int i=0;i<12;i++){float q=float(i)*.5236;a=max(a,al(vU+uR*vec2(cos(q),sin(q))));}if(a<.5)discard;gl_FragColor=vec4(uC,uO);`+END;
const SHADE=`uniform sampler2D map;uniform float uO;varying vec2 vU;varying float vZ,vLit;varying vec3 vP;void main(){if(vU.x<0.||vU.x>1.||vU.y<0.||vU.y>1.||texture2D(map,vU).a<.5)discard;gl_FragColor=vec4(0.,0.,0.,uO*(1.-.75*clamp(vP.y/1.8,0.,1.)));}`;
const slab=(n,w=1)=>{const g=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(2.1,2.1,1,10);g.index=p.index;g.setAttribute('position',p.attributes.position);g.setAttribute('uv',p.attributes.uv);const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=n===1?1:1-2*i/(n-1);g.setAttribute('layer',new THREE.InstancedBufferAttribute(a,1));g.instanceCount=n;void w;return g};
// the whole body of a drawing: front, back, and a wall along every edge pixel. Made once per picture, when the picture has loaded
const SOLID=new Map();
function solid(k,v,tex){const id=k+v,o=SOLID.get(id);if(o)return o;const im=tex.image;if(!im||!im.width||im.complete===false)return null;const N=100,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;x.drawImage(im,0,0,N,N);const D=x.getImageData(0,0,N,N).data,A=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&D[(j*N+i)*4+3]>127;
 const P=[],U=[],L=[],W=[],I=[],X=i=>(i/N-.5)*2.1,Y=j=>(.5-j/N)*2.1,pl=new THREE.PlaneGeometry(2.1,2.1,1,20),pp=pl.attributes.position,pu=pl.attributes.uv;
 for(const s of[1,-1]){const b=P.length/3;for(let i=0;i<pp.count;i++){P.push(pp.getX(i),pp.getY(i),0);U.push(pu.getX(i),pu.getY(i));L.push(s);W.push(0)}for(let i=0;i<pl.index.count;i++)I.push(b+pl.index.getX(i))}
 const wall=(x0,y0,x1,y1,u0,v0,u1,v1)=>{const b=P.length/3;for(const s of[1,-1]){P.push(X(x0),Y(y0),0,X(x1),Y(y1),0);U.push(u0/N,1-v0/N,u1/N,1-v1/N);L.push(s,s);W.push(1,1)}I.push(b,b+1,b+2,b+1,b+3,b+2)};
 for(let i=0;i<N;i++)for(const q of[-1,1]){let s=-1;for(let j=0;j<=N;j++){const e=j<N&&A(i,j)&&!A(i+q,j);if(s>=0&&(!e||j%5===0)){const g=q<0?i:i+1;wall(g,s,g,j,i+.5,s+.5,i+.5,j-.5);s=-1}if(e&&s<0)s=j}}
 for(let j=0;j<N;j++)for(const q of[-1,1]){let s=-1;for(let i=0;i<=N;i++){const e=i<N&&A(i,j)&&!A(i,j+q);if(s>=0&&!e){const g=q<0?j:j+1;wall(s,g,i,g,s+.5,j+.5,i-.5,j+.5);s=-1}if(e&&s<0)s=i}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('layer',new THREE.Float32BufferAttribute(L,1));g.setAttribute('wall',new THREE.Float32BufferAttribute(W,1));g.setIndex(I);SOLID.set(id,g);return g}
// key: a character or skin id, or null for a picture that is set later with view()
export function fella(p,key,{n=13,how=0,color='#ffffff',shadow=true,line=0,lineC='#ffffff'}={}){
 const g=new THREE.Group(),b={uB:{value:0},uTw:{value:0},uLen:{value:.9},map:{value:null},back:{value:null},uC:{value:new THREE.Color(color)},uT:{value:new THREE.Color('#ffffff')},uLP:{value:new THREE.Vector3(0,9,0)},uLC:{value:new THREE.Color('#000000')},uA:{value:1},uO:{value:1}};
 const mk=(geo,f,u,o)=>{const m=new THREE.Mesh(geo,new THREE.ShaderMaterial(Object.assign({uniforms:Object.assign({},b,u),vertexShader:VERT(o&&o.sh),fragmentShader:f,side:THREE.DoubleSide},o&&o.m)));m.frustumCulled=false;g.add(m);return m};
 const body=mk(slab(Math.min(n,2)),FRAG,{uW:{value:1},how:{value:how}}),F={g,b,body,how:body.material.uniforms.how,shO:null,lineU:null};
 if(shadow){const u={uW:{value:1},uO:{value:.42}};F.sh=mk(slab(1),SHADE,u,{sh:1,m:{transparent:true,depthWrite:false}});F.sh.renderOrder=1;F.sh.position.y=.075;F.shO=u.uO}
 if(line){const u={uW:{value:1.16},uC:{value:new THREE.Color(lineC)},uR:{value:line},uO:{value:1}};F.ln=mk(slab(1),LINE,u);F.ln.position.z=-.36;F.lineU=u}
 F.view=(k,v='front')=>{if(F.k===k&&F.v===v)return;F.k=k;F.v=v;F.full=n<2;b.map.value=charTex(k,v);b.back.value=v==='front'?charTex(k,'back'):b.map.value};
 // o: x y z, ry rx rz turns, b bend, tw twist, sx sy squash, s size
 F.fill=()=>{if(F.full||!F.k)return;const g2=solid(F.k,F.v,b.map.value);if(g2){body.geometry.dispose();body.geometry=g2;F.full=true}};
 F.pose=(o,mir=1)=>{F.fill();const s=o.s===undefined?1:o.s;g.position.set(o.x||0,o.y||0,o.z||0);g.rotation.set(o.rx||0,o.ry||0,o.rz||0);g.scale.set(Math.max(.001,s*(o.sx||1))*mir,Math.max(.001,s*(o.sy||1)),Math.max(.001,s));b.uB.value=o.b||0;b.uTw.value=o.tw||0;if(F.sh){F.sh.position.y=.075/Math.max(.05,s*(o.sy||1))-(o.y||0)/Math.max(.05,s*(o.sy||1));F.shO.value=.42*clamp(1-(o.y||0)*.35,0,1)}};
 if(key)F.view(key);if(p)p.add(g);return F}
// ---------------------------------------------------------------- white gloves. Fingers point up, the palm looks at +z. Each finger has two joints
export const HANDS={open:[.12,.05,.08,.18,.5,.16],spread:[-.1,-.16,-.1,.0,.95,.34],point:[.02,1.7,1.8,1.9,-.2,.02],hold:[.75,.7,.75,.85,.35,.12],fist:[1.75,1.8,1.85,1.9,-.5,.02],chest:[.25,.22,.26,.34,.1,.05]};
export function hand(p,side=1,col='#f6f7ff'){
 const g=new THREE.Group(),w=LM(col,{emissive:'#5e6478',emissiveIntensity:.5}),dk=LM('#1b1d27'),F=[];put(g,sph(.2,18,14),w,0,.02,0).scale.set(1,1.06,.55);put(g,cyl(.135,.17,.13,18),w,0,-.23,0);const cf=put(g,new THREE.TorusGeometry(.16,.035,8,20),w,0,-.29,0,PI/2);void cf;put(g,cyl(.15,.17,.24,18),dk,0,-.42,0);
 for(let i=0;i<4;i++){const l=[.13,.155,.145,.115][i],a=new THREE.Group();a.position.set(side*(-.135+i*.09),.15-(i===3?.03:0),0);put(a,new THREE.CapsuleGeometry(.047,l,5,11),w,0,l*.5,0);const b=new THREE.Group();b.position.y=l+.02;put(b,new THREE.CapsuleGeometry(.043,l*.8,5,11),w,0,l*.42,0);a.add(b);g.add(a);F.push([a,b,i])}
 const t=new THREE.Group();t.position.set(-side*.17,-.02,.04);put(t,new THREE.CapsuleGeometry(.052,.14,5,11),w,0,.09,0);const t2=new THREE.Group();t2.position.y=.18;put(t2,new THREE.CapsuleGeometry(.047,.09,5,11),w,0,.05,0);t.add(t2);g.add(t);for(let i=-1;i<2;i++)put(g,box(.012,.1,.012),dk,i*.07,.02,-.115);
 const c=[0,0,0,0,0,0];g.userData.pose=(to,k=1)=>{for(let i=0;i<6;i++)c[i]+=(to[i]-c[i])*k;for(const[a,b,i]of F){a.rotation.set(c[i]*.8,0,-side*(i-1.5)*c[5]);b.rotation.x=c[i]*.95}t.rotation.set(.35,0,side*c[4]);t2.rotation.z=-side*.2};g.userData.pose(HANDS.open);p.add(g);return g}
// ---------------------------------------------------------------- shader pictures
const NO=`float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+3.1;a*=.5;}return s;}`;
const sm=(u,v,f,o)=>new THREE.ShaderMaterial(Object.assign({uniforms:u,vertexShader:v,fragmentShader:NO+f+END},o));
const V0='varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// a real-looking eye with lids, lashes, wet reflections and a "!!" in the pupil. uOpen 0 shut .. 1 wide, uPup size of the pupil
export function eyeMat(){const u={uT:{value:0},uOpen:{value:1},uPup:{value:.3},uLook:{value:new THREE.Vector2()},uMark:{value:0},uAx:{value:1}};return sm(u,V0,`varying vec2 v;uniform float uT,uOpen,uPup,uMark,uAx;uniform vec2 uLook;
 void main(){vec2 p=v*vec2(uAx,1.)*1.5;float x2=p.x*p.x;float up=(.80-.42*x2)*uOpen-.03+.05*p.x,lo=-(.56-.30*x2)*uOpen-.03;vec3 sk=vec3(.20+.16*fb(p*3.+2.)+.10*p.y);sk*=.75+.5*smoothstep(1.7,.2,length(p-vec2(-.3,.2)));
  sk*=1.-.55*exp(-pow((p.y-up-.17-.05*uOpen)*13.,2.));sk*=1.-.35*smoothstep(.22,.0,lo-p.y);float gl=abs(length(p*vec2(.82,.95)-vec2(.05,-.12))-1.18);
  vec2 q=p-uLook;float r=length(q),a=atan(q.y,q.x);vec3 e=vec3(.80-.30*dot(p,p)*.55);{float vn=abs(fb(p*vec2(3.,9.)+5.)-.5);e-=.13*smoothstep(.035,.0,vn)*smoothstep(.62,1.15,r);}
  float R=.58;if(r<R){float f=fb(vec2(a*13.,r*5.-uPup*3.)),g=pow(ns(vec2(a*42.,r*3.)),1.5);float col=.10+.42*f*smoothstep(uPup*.9,uPup+.16,r)+.38*g*smoothstep(R,uPup,r);col*=smoothstep(R,R-.12,r)*.85+.15;col*=smoothstep(uPup-.015,uPup+.03,r);e=vec3(col);}
  float m=0.;for(int i=0;i<2;i++){vec2 b=q-vec2(i==0?-.055:.055,.03);m=max(m,step(abs(b.x),.028)*step(abs(b.y),.10));m=max(m,step(abs(b.x),.028)*step(abs(b.y+.17),.03));}e=mix(e,vec3(.55),m*uMark*step(r,uPup));
  vec2 w=(q-vec2(.24,.22))*vec2(1.,1.2);w.x+=w.y*.12;float win=step(max(abs(w.x),abs(w.y)),.13)*step(.018,abs(w.x))*step(.018,abs(w.y-.02));e+=win*.95;e+=.35*smoothstep(.09,.0,length(q-vec2(-.25,-.2)));e*=.35+.65*smoothstep(.0,.30,up-p.y);
  float in_=smoothstep(0.,.012,up-p.y)*smoothstep(0.,.012,p.y-lo);vec3 c=mix(sk,e,in_);c*=1.-.92*smoothstep(.05,.0,abs(p.y-up))*step(abs(p.x),1.32);
  float la=0.;for(int i=0;i<26;i++){float t=float(i)/25.*2.4-1.2;float ub=(.80-.42*t*t)*uOpen-.03+.05*t;vec2 o=vec2(t,ub),d=normalize(vec2(t*.75,1.));float l=.20+.08*h1(vec2(float(i),3.));vec2 z=p-o;float s=dot(z,d);z.x-=t*.12*s*s*9.;la=max(la,step(0.,s)*step(s,l)*smoothstep(.022*(1.-s/l),.0,abs(z.x*d.y-z.y*d.x)-.004));}c*=1.-.9*la;
  c=mix(c,vec3(.75),smoothstep(.035,.02,gl)*.55);c=pow(max(c,0.),vec3(1.7))*1.15;gl_FragColor=vec4(c,1.);`)}
export function earthMat(){const u={uT:{value:0},uL:{value:new THREE.Vector3(-.5,.45,.75).normalize()}};return sm(u,'varying vec3 n,p;void main(){p=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',`varying vec3 n,p;uniform float uT;uniform vec3 uL;
 float f3(vec3 q){return (fb(q.xy*1.7+q.z)+fb(q.yz*1.9+q.x*.7)+fb(q.zx*1.6-q.y))/3.;}void main(){vec3 q=normalize(p);float h=f3(q*2.1+1.3)+.10*f3(q*7.);float land=smoothstep(.515,.535,h);vec3 sea=mix(vec3(.008,.05,.24),vec3(.02,.20,.46),smoothstep(.40,.52,h));vec3 l=mix(vec3(.05,.20,.05),vec3(.36,.24,.10),smoothstep(.53,.62,h+.12*(1.-abs(q.y))));vec3 c=mix(sea,l,land);c=mix(c,vec3(.85,.9,.95),smoothstep(.76,.84,abs(q.y)+.1*h));
 float cl=smoothstep(.50,.66,f3(q*3.1+vec3(uT*.05,2.,uT*.03)));vec3 N=normalize(n);float d=dot(N,uL);c+=pow(max(0.,dot(reflect(-uL,N),vec3(0.,0.,1.))),18.)*(1.-land)*.5;c=mix(c,vec3(.95),cl*.88);c*=.03+1.35*smoothstep(-.12,.85,d);c+=vec3(.9,.55,.15)*land*step(.62,h1(floor(q.xy*60.)))*smoothstep(.05,-.2,d)*.35*(1.-cl);float rim=pow(1.-abs(N.z),2.6);c+=vec3(.15,.42,1.)*rim*smoothstep(-.3,.6,d)*1.3;gl_FragColor=vec4(c,1.);`)}
// a clock that winds inwards for ever. uZ zooms into it, uR turns it
let spT=null;
export function spiralMat(){const t=spT||(spT=card(2048,256,(x,w,h)=>{x.fillStyle='#e9e7e0';x.fillRect(0,0,w,h);x.fillStyle='#0c0c11';x.fillRect(0,h*.80,w,h*.2);x.fillRect(0,0,w,h*.035);x.fillRect(0,h*.655,w,h*.022);x.fillStyle='#d9d6cc';x.fillRect(0,h*.86,w,h*.02);x.fillStyle='#0c0c11';for(let i=0;i<60;i++)x.fillRect(i*w/60-(i%5?2:5),h*.675,i%5?4:10,h*.125);x.textAlign='center';x.textBaseline='middle';x.font='900 150px Georgia,serif';['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'].forEach((s,i)=>{for(const o of[0,1]){x.save();x.translate((i/12+o)*w,h*.345);x.scale(.62,1);x.fillText(s,0,4);x.restore()}})}));t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
 const u={map:{value:t},uT:{value:0},uZ:{value:0},uR:{value:0},uIn:{value:0}};const m=sm(u,V0,`varying vec2 v;uniform sampler2D map;uniform float uT,uZ,uR,uIn;void main(){vec2 p=v;float r=length(p)+1e-5,a=atan(p.x,p.y)/6.28318;float f=log(r)/log(1.95)-a+uZ;float k=fract(f);vec2 q=vec2(a+uR,1.-k);vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i)-1.5,mod(float(i),2.)-.5)*vec2(.0006,.004);c+=texture2D(map,vec2(q.x+o.x,clamp(q.y+o.y,.004,.996))).rgb;}c*=.25;c*=.62+.38*smoothstep(.0,.55,r);c*=1.-.28*smoothstep(.12,.0,k);c=mix(c,vec3(.02),smoothstep(.10,.02,r));c=mix(c,1.-c,uIn);gl_FragColor=vec4(c,1.);`,{side:THREE.DoubleSide});m.userData.tex=t;return m}
// playing cards: the only red in a black and white film
export const cardFace=(s,n)=>card(128,180,x=>{const red=s==='♥'||s==='♦';x.fillStyle='#fbfaf5';x.fillRect(0,0,128,180);x.strokeStyle='#1a1a20';x.lineWidth=5;x.strokeRect(3,3,122,174);x.fillStyle=red?'#e0101c':'#101014';x.textAlign='center';x.textBaseline='middle';x.font='900 34px Georgia,serif';for(const f of[0,1]){x.save();x.translate(64,90);x.rotate(f*PI);x.fillText(n,-42,-66);x.font='30px serif';x.fillText(s+'\uFE0E',-42,-36);x.font='900 34px Georgia,serif';x.restore()}x.font='92px serif';x.fillText(s+'\uFE0E',64,96)});
export {TAU,PI};
