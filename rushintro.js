// The opening film of Boss Rush. 26 seconds, played live, on the clock of the song that the character screen plays too (tokyo_encore, from its 12 quiet beats into the drop).
//  It plays when somebody picks Boss Rush for the first time, in the lobby, so no match ever waits for it (rushIntroMethods at the end). Again: Settings, Gameplay.
//  beat 0 one light in a dark arena · 4 Xiao Long Bao · 6 UnCoolguy16 · 8 Evil Fung · 10 Evil Zach · 12 Fella · 14 the Hover Trio · 16 Darrel's candles · 18.5 something red
//  20 the five walk out of the tunnel · 24 and stop in the gate · 28 every light slams on · 30 the title · 36 out
// A set of its own: the drawings are given thickness and lit by the shot, the hall is boxes in one draw call, and lights, smoke and sparks are two more. `lo` is the version for slow devices.
// From the rush files it only takes ART and TITLE (rushart.js).
import * as THREE from 'three';
import {ART,TITLE} from './rushart.js';
import {hdrSupported} from './post.js';
const R=Math.random,PI=Math.PI,TAU=PI*2,S=Math.sin,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},seg=(t,a,b)=>clamp((t-a)/(b-a),0,1),out=x=>1-Math.pow(1-clamp(x,0,1),3),inn=x=>Math.pow(clamp(x,0,1),3),V=(x,y,z)=>new THREE.Vector3(x,y,z);
// one beat of the song, where the film begins in it, and how long it is
const B=.6993,S0=53.147-28*B,LEN=37.4*B;
const cols=new Map(),C=c=>{let q=cols.get(c);if(!q)cols.set(c,q=new THREE.Color(c));return q};
const COL={bao:'#ffb640',ucg:'#ff3038',fung:'#35e0ff',ezach:'#ffe23a',fella:'#ff4a5c',will:'#7dffa0',jackson:'#ff8a2c',mason:'#5ab8ff',darrel:'#ff8a28'};
// how tall everybody is; the five you can play come with a picture from behind
const TALL={bao:5,ucg:4.7,fung0:5.8,fung1:5.8,ezach:5.4,fella:5.2,will:4.6,jackson:5,mason:4.8,darrel:5.4},HERO=['te0','za0','cg0','ja0','ad0'],HC=['#5affa0','#ffe04a','#5ad0ff','#ffa07a','#8ad8ff'];
const CSS=`#rzin{position:fixed;inset:0;z-index:99999;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:default}
body.rzin>*:not(#gl):not(#rzin){visibility:hidden!important}
#rzin .k{position:absolute;inset:0;background:#000;transition:opacity .35s}#rzin.go .k{opacity:0;pointer-events:none}
#rzin .k::after{content:'Loading';position:absolute;left:0;right:0;top:50%;text-align:center;font:800 14px var(--disp,Arial);letter-spacing:.2em;color:#9aa4c8;opacity:0;animation:rzinL .4s 1.2s forwards}#rzin.go .k::after,#rzin.done .k::after{display:none}@keyframes rzinL{to{opacity:1}}
#rzin button{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(calc(4.6vh - 21px),10px,env(safe-area-inset-bottom));min-width:88px;min-height:42px;padding:9px 20px;font:800 14px var(--disp,Arial);color:#fff;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.4);border-radius:8px;cursor:pointer;transition:transform .15s,background .15s}
#rzin button.hot{transform:scale(1.14);background:#c4202c}`;
const N2='float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';

// ---------------------------------------------------------------- a drawing with a round body: how far each dot is from the edge gives it a surface that light can fall on
const relief=(A,w,h,r)=>{const D=new Float32Array(w*h),I=1e4;for(let i=0;i<w*h;i++)D[i]=A[i*4+3]>110?I:0;const g=(x,y)=>x<0||y<0||x>=w||y>=h?0:D[y*w+x];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(D[i])D[i]=Math.min(D[i],g(x-1,y)+1,g(x,y-1)+1,g(x-1,y-1)+1.41,g(x+1,y-1)+1.41)}
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(D[i])D[i]=Math.min(D[i],g(x+1,y)+1,g(x,y+1)+1,g(x+1,y+1)+1.41,g(x-1,y+1)+1.41)}
 const H=new Float32Array(w*h),q=(x,y)=>H[clamp(y,0,h-1)*w+clamp(x,0,w-1)];for(let i=0;i<w*h;i++){const u=1-Math.min(1,D[i]/r);H[i]=Math.sqrt(Math.max(0,1-u*u))*r*.8}
 const O=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let a=0,b=0;for(const d of[1,2]){a+=(q(x-d,y)-q(x+d,y))/(4*d);b+=(q(x,y+d)-q(x,y-d))/(4*d)}const l=Math.hypot(a,b,1),o=((h-1-y)*w+x)*4;O[o]=127+a/l*127;O[o+1]=127+b/l*127;O[o+2]=127+127/l;O[o+3]=255}
 const t=new THREE.DataTexture(O,w,h);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
const SV=`attribute float aL;uniform float uBend;varying vec2 v;varying float vL,vD;void main(){v=uv;vL=aL;vec3 p=position;p.x+=uBend*p.y*p.y*.05;vec4 m=modelViewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
// key, two edge lights, light all round. uSil: only the edges are left. uFl: lit white by a blow
const SF=`uniform sampler2D uMap,uNm;uniform vec3 uKc,uKd,uA,uAd,uB,uBd,uAmb,uSide,uFl;uniform float uSil,uInk;varying vec2 v;varying float vL,vD;
void main(){vec4 c=texture2D(uMap,v);if(c.a<.45)discard;vec3 n=normalize(texture2D(uNm,v).xyz*2.-1.);float e=1.-n.z,t=step(.99,vL);vec3 a=mix(uSide,c.rgb,t);
 vec3 l=uAmb+uKc*max(dot(n,uKd),0.);float ra=smoothstep(.05,.75,dot(n,uAd))*smoothstep(.12,.7,e),rb=smoothstep(.05,.75,dot(n,uBd))*smoothstep(.12,.7,e);
 vec3 o=a*l*(1.-uSil)+(uA*ra+uB*rb)*(.16+.84*t);o+=uFl*(.25+a);gl_FragColor=vec4(o,1.);}`;
class Cut{
 constructor(F,src,h,o={}){const im=src,w0=im.naturalWidth||im.width,h0=im.naturalHeight||im.height,pd=o.pad===undefined?2:o.pad,w=w0+pd*2,H=h0+pd*2,cv=document.createElement('canvas');cv.width=w;cv.height=H;const x=cv.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;x.drawImage(im,pd,pd);if(o.fill){const D=x.getImageData(0,0,w,H),a=D.data,at=(X,Y)=>a[(Y*w+X)*4+3]>110;for(let y=3;y<H-3;y++)for(let X=3;X<w-3;X++)if(!at(X,y)&&(at(X-1,y)||at(X-2,y)||at(X-3,y))&&(at(X+1,y)||at(X+2,y)||at(X+3,y))&&(at(X,y-1)||at(X,y-2)||at(X,y-3))&&(at(X,y+1)||at(X,y+2)||at(X,y+3))){const i=(y*w+X)*4,j=i-4;a[i]=a[j];a[i+1]=a[j+1];a[i+2]=a[j+2];a[i+3]=255}x.putImageData(D,0,0)}
  const t=this.t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=!!o.soft;t.magFilter=o.soft||h0>150?THREE.LinearFilter:THREE.NearestFilter;t.minFilter=o.soft?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;
  this.n=relief(x.getImageData(0,0,w,H).data,w,H,H*(o.r||.13));const s=h/h0,W=this.w=w*s,y0=-pd*s,y1=(H-pd)*s,L=F.lo?6:16,d=o.d||h*.05,P=[],U=[],A=[],I=[];this.h=h;
  for(let i=0;i<L;i++){const k=i/(L-1),z=(k-.5)*2*d,b=i*4;P.push(-W/2,y0,z,W/2,y0,z,W/2,y1,z,-W/2,y1,z);U.push(0,0,1,0,1,1,0,1);A.push(k,k,k,k);I.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aL',new THREE.Float32BufferAttribute(A,1));g.setIndex(I);
  const c=()=>({value:new THREE.Color(0,0,0)}),v=()=>({value:V(0,0,1)});
  this.u={uMap:{value:t},uNm:{value:this.n},uKc:c(),uKd:v(),uA:c(),uAd:v(),uB:c(),uBd:v(),uAmb:c(),uSide:{value:new THREE.Color(o.side||'#0a0810')},uFl:c(),uSil:{value:0},uBend:{value:0},uInk:{value:0}};
  this.g=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,vertexShader:SV,fragmentShader:SF,side:THREE.DoubleSide}));this.g.frustumCulled=false;this.g.visible=false;this.g.rotation.order='YXZ';F.sc.add(this.g);F.cuts.push(this)}
 at(x,y,z,k=1){this.g.visible=true;this.g.position.set(x,y,z);this.g.rotation.set(0,0,0);this.g.scale.set(k,k,k);this.u.uBend.value=0;this.u.uFl.value.setRGB(0,0,0);return this}
 // s: 1 as drawn, less is flat and wide
 sq(s){this.g.scale.x*=1/Math.sqrt(s);this.g.scale.y*=s;return this}
 key(c,k,x,y,z){this.u.uKc.value.copy(C(c)).multiplyScalar(k);this.u.uKd.value.set(x,y,z).normalize();return this}
 rim(c,k,x,y,c2,k2=0,x2=0,y2=0){this.u.uA.value.copy(C(c)).multiplyScalar(k);this.u.uAd.value.set(x,y,.15).normalize();this.u.uB.value.copy(C(c2||c)).multiplyScalar(k2);this.u.uBd.value.set(x2,y2,.15).normalize();return this}
 amb(c,k,sil=0){this.u.uAmb.value.copy(C(c)).multiplyScalar(k);this.u.uSil.value=sil;return this}
 free(){this.g.geometry.dispose();this.g.material.dispose();this.t.dispose();this.n.dispose()}}

// ---------------------------------------------------------------- solid things, drawn in one call per shape. a: colour and how much it shines by itself
const HV='attribute vec4 aC;varying vec4 vC;varying vec3 vN,vW;void main(){vC=aC;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));gl_Position=projectionMatrix*viewMatrix*w;}';
const HF='uniform vec3 uK,uK2,uF;uniform vec4 uP;varying vec4 vC;varying vec3 vN,vW;void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);float d=length(cameraPosition-vW);vec3 l=uK*(.35+.65*max(n.y,0.)+.25*abs(n.x))+uK2*max(dot(n,normalize(vec3(-.5,.2,-.8))),0.);vec3 q=uP.xyz-vW;l+=vec3(1.)*uP.w*max(dot(n,normalize(q)),0.)/(1.+dot(q,q)*.05);vec3 h=reflect(-v,n);float s=pow(max(dot(h,normalize(vec3(.3,.9,.5))),0.),24.)*.9+pow(max(dot(h,normalize(vec3(-.7,.2,-.7))),0.),18.)*.6;vec3 c=vC.rgb*(l+vC.a)+(uK+uK2)*s*.5*(1.-min(vC.a,1.));gl_FragColor=vec4(mix(uF,c,exp(-d*d*.00022)),1.);}';
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P0=V(0,0,0),P1=V(1,1,1);
class Kit{
 constructor(F,g,n){this.n=0;this.cap=n;this.m=new THREE.InstancedMesh(g,F.hm,n);this.c=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);this.c.setUsage(THREE.DynamicDrawUsage);this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aC',this.c);this.m.frustumCulled=false;this.m.count=0;F.sc.add(this.m)}
 add(x,y,z,sx,sy,sz,c,e=0,rx=0,ry=0,rz=0){if(this.n>=this.cap)return;M.compose(P0.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),P1.set(sx,sy,sz));M.toArray(this.m.instanceMatrix.array,this.n*16);const q=C(c),a=this.c.array,i=this.n++*4;a[i]=q.r;a[i+1]=q.g;a[i+2]=q.b;a[i+3]=e}
 put(){const m=this.m;m.count=this.n;m.visible=this.n>0;if(this.n){m.instanceMatrix.needsUpdate=true;this.c.needsUpdate=true}this.n=0}
 free(){this.m.geometry.dispose();this.m.dispose()}}

// ---------------------------------------------------------------- light: everything here is added to the picture
const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);return g};
const ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide};
// shafts: from a to b, how wide at both ends. Always turned to the camera
const BV='attribute vec4 iA,iB;attribute vec3 iC;varying vec2 v;varying vec3 vC,vW;varying float vL;void main(){float k=position.y*.5+.5;vec3 ax=iB.xyz-iA.xyz,p=iA.xyz+ax*k,e=cameraPosition-p;vec3 s=cross(ax,e);s=s/max(length(s),1e-4);p+=s*position.x*mix(iA.w,iB.w,k);v=vec2(position.x,k);vC=iC;vW=p;vL=length(ax);vC*=smoothstep(.3,3.5,length(e));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
const BF=`uniform float uT;varying vec2 v;varying vec3 vC,vW;varying float vL;${N2}void main(){float y=clamp(v.y,0.,1.),a=exp(-v.x*v.x*3.6)*max(0.,1.-v.x*v.x);float f=pow(1.-y,1.35)*.85+.15*(1.-y);float n=.62+.55*n2(vW.xy*.55+vec2(uT*.25,-uT*.12)+vW.z*.3)+.25*n2(vW.xy*2.1-uT*.3);a*=f*n*(1.+2.2*exp(-y*vL*.9));gl_FragColor=vec4(vC*a,1.);}`;
// kinds: 0 soft, 1 long streak of a lens, 2 ring, 3 burst of rays, 4 smoke, 5 a small bright piece, 6 two slits
const GV='attribute vec4 iP,iC;attribute vec3 iS;varying vec2 v;varying vec4 vC;varying float vK;void main(){v=position.xy;vC=iC;vK=iS.z;vec4 m=viewMatrix*vec4(iP.xyz,1.);float c=cos(iS.y),s=sin(iS.y);vec2 q=position.xy*vec2(iP.w,iP.w*iS.x);m.xy+=vec2(q.x*c-q.y*s,q.x*s+q.y*c);if(iS.z>3.5&&iS.z<4.5)vC.rgb*=smoothstep(.5,5.,-m.z);gl_Position=projectionMatrix*m;}';
const GF=`uniform float uT;varying vec2 v;varying vec4 vC;varying float vK;${N2}void main(){float r=length(v),a;if(vK<.5)a=r<1.?exp(-r*r*5.5)*(1.-r)+.9*exp(-r*r*70.):0.;else if(vK<1.5)a=exp(-abs(v.y)*9.)*pow(max(0.,1.-abs(v.x)),2.6);else if(vK<2.5)a=smoothstep(.16,0.,abs(r-.82))*.8+.25*smoothstep(.86,.5,r)*r*r;else if(vK<3.5){float n=atan(v.y,v.x);a=pow(max(0.,1.-r),1.8)*(.35+1.6*pow(n2(vec2(n*5.+vC.a*9.,vC.a*7.)),3.)*2.)+exp(-r*r*16.);}else if(vK<4.5){float n=n2(v*1.7+vC.a*31.+uT*.16)*.6+n2(v*3.9-vC.a*17.-uT*.11)*.4;a=smoothstep(1.,.1,r)*smoothstep(.22,.85,n);}else if(vK<5.5)a=(1.-smoothstep(.55,1.,abs(v.x)))*(1.-smoothstep(.55,1.,abs(v.y)));else{float e=abs(v.x)-.55;a=smoothstep(.2,0.,abs(e))*smoothstep(1.,.2,abs(v.y)+e*.4);}gl_FragColor=vec4(vC.rgb*a,1.);}`;
class Batch{
 constructor(F,n,at,vs,fs){this.cap=n;this.n=0;this.at=at;const g=this.g=quad();this.A=at.map(([k,s])=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a});this.m=new THREE.Mesh(g,new THREE.ShaderMaterial(Object.assign({uniforms:{uT:F.uT},vertexShader:vs,fragmentShader:fs},ADD)));this.m.frustumCulled=false;this.m.renderOrder=5;F.sc.add(this.m)}
 put(){this.g.instanceCount=this.n;this.m.visible=this.n>0;if(this.n)for(const a of this.A){a.clearUpdateRanges();a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true}this.n=0}
 free(){this.g.dispose();this.m.material.dispose()}}

// ---------------------------------------------------------------- the picture is kept in high range and finished here: bloom, blur towards a point, colour fringes, a cut across it, red tearing, ink frames
const FSQ='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FIN=`uniform sampler2D t,b1,b2;uniform vec2 uRes,uC;uniform float uT,uInk,uSeed,uSplit,uRad,uCA,uWhite,uBars,uGl,uFade,uSat;uniform vec3 uTint;varying vec2 v;${N2}
vec3 tone(vec3 x){float m=max(x.r,max(x.g,x.b)),k=m<.68?m:.68+.32*(1.-exp(-(m-.68)/.5));vec3 c=x*(k/max(m,1e-4));return mix(c,vec3(k),smoothstep(1.6,7.,m)*.8);}
float lm(vec2 u){return dot(tone(texture2D(t,u).rgb*.62),vec3(.3,.59,.11));}
void main(){float as=uRes.x/uRes.y;vec2 uv=v,q=(v-.5)*vec2(as,1.);float sd=dot(q,vec2(.42,.907));
 if(uSplit>0.){float s=sign(sd);uv+=vec2(.907,-.42)*s*uSplit/vec2(as,1.);}
 float gr=0.;if(uGl>0.){float k=floor(uT*5.),y=floor(uv.y*(9.+17.*h2(vec2(k,3.)))),z=h2(vec2(y,k));gr=step(1.-uGl*.55,z);uv.x+=gr*(h2(vec2(y,k+7.))-.5)*.34*uGl;}
 vec2 cc=(uv-uC)*vec2(as,1.);float r=length(cc),an=atan(cc.y,cc.x);vec3 c;
 if(uRad>0.){c=vec3(0.);float w=0.;vec2 dv=(uC-uv)*uRad;float j=h2(gl_FragCoord.xy+uT*60.);for(int i=0;i<9;i++){float k=(float(i)+j)/9.,g=1.-k*.7;c+=textureLod(t,uv+dv*k,0.).rgb*g;w+=g;}c/=w;}
 else{vec2 o=(uv-.5)*(uCA*.012+gr*.05);c=vec3(texture2D(t,uv+o).r,texture2D(t,uv).g,texture2D(t,uv-o).b);}
 c+=texture2D(b1,uv).rgb*.5+texture2D(b2,uv).rgb*.62;if(uGl>0.)c=mix(c,vec3(dot(c,vec3(.5,.3,.2))*1.7+.05*gr,0.,.012*gr),min(1.,uGl*1.3)*.85);
 c=tone(c);float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,uSat);c=mix(c,c*c*(3.-2.*c),.35);c+=uTint*(1.-g)*.05;
 if(uInk>0.){float s=n2(vec2(an*9.+uSeed*9.,uSeed*3.)),s2=n2(vec2(an*31.+uSeed*5.,uSeed));vec2 e=vec2(1.6)/uRes*max(1.,uRes.y/620.);float g2=lm(v),l=step(.5,g2+.08*s2);l*=1.-step(.13,max(abs(lm(v+vec2(e.x,0.))-lm(v-vec2(e.x,0.))),abs(lm(v+vec2(0.,e.y))-lm(v-vec2(0.,e.y)))));float ray=step(.3+.6*s*s2+.14*s,r*.8)*step(.46,s2+.25*s);vec3 k=mix(vec3(.01,.004,.016),vec3(1.,.97,.92),l);k=mix(k,uTint*1.1+.02,ray*(1.-l));c=mix(c,k,uInk);}
 c*=1.-.5*smoothstep(.42,1.1,length(q)*(as>1.4?1.:1.25));c+=(h2(gl_FragCoord.xy+fract(uT)*97.)-.5)*.011*(.25+g);
 if(uSplit>0.)c=mix(c,vec3(1.,.97,.85),1.-smoothstep(uSplit*.1,uSplit*.16+.001,abs(sd)));
 c=mix(c,vec3(1.),clamp(uWhite,0.,1.));float bh=uBars*.085;c*=step(bh,v.y)*step(v.y,1.-bh)*uFade;gl_FragColor=vec4(max(c,0.),1.);
 #include <colorspace_fragment>
}`;
// the stage: dark, wet, with a ring of light round it. rt is the hall seen from below
const FF=`uniform sampler2D uRef;uniform mat4 uRM;uniform float uT,uHas,uRing;uniform vec3 uRc,uF;uniform vec4 uP[6];uniform vec3 uPc[6];uniform vec4 uW[2];uniform vec3 uWc[2];varying vec3 w;${N2}
void main(){vec2 p=w.xz;float r=length(p),D=length(cameraPosition-w);vec3 v=(cameraPosition-w)/D;float wet=n2(p*.35+3.)*.6+n2(p*1.3)*.4,gr=n2(p*vec2(7.,7.));vec3 c=vec3(.008,.009,.015)*(.7+.5*gr);
 float a=atan(p.y,p.x);vec2 tl=abs(fract(p*.25)-.5);float line=smoothstep(.492,.5,max(tl.x,tl.y))*step(r,15.);c*=1.-.6*line;
 vec3 l=vec3(0.);for(int i=0;i<6;i++){float d=length(p-uP[i].xy)/max(uP[i].z,.01);l+=uPc[i]*uP[i].w*(exp(-d*d*2.2)*.5+.5*smoothstep(1.05,.8,d)*step(d,1.1));}c+=l*(.15+.045*gr+.11*wet)*(1.-.5*line);
 float fr=.16+.84*pow(1.-max(v.y,0.),3.5);if(uHas>.5){vec4 q=uRM*vec4(w,1.);vec2 u=q.xy/q.w,n=(vec2(n2(p*3.1),n2(p*3.1+9.))-.5)*.022*(.4+wet);vec3 f=texture2D(uRef,u+n).rgb*.4+texture2D(uRef,u+n*.3+vec2(0.,.006)).rgb*.3+texture2D(uRef,u-n+vec2(0.,-.008)).rgb*.3;c+=min(f,vec3(3.))*fr*(.35+.5*wet);}
 c+=uRc*uRing*(smoothstep(.16,.05,abs(r-15.4))*2.4+exp(-abs(r-15.4)*1.3)*.16+smoothstep(.07,.02,abs(r-7.))*.5*step(.3,fract(a*3.8197)));
 for(int i=0;i<2;i++){float d=r<0.?0.:length(p-uW[i].xy);c+=uWc[i]*uW[i].w*(smoothstep(1.1,0.,abs(d-uW[i].z))+.25*smoothstep(uW[i].z,uW[i].z*.3,d)*step(d,uW[i].z));}
 gl_FragColor=vec4(mix(uF,c,exp(-D*D*.00022)),1.);}`;
// the crowd: round heads and arms, each with its own moment
const CV='attribute vec4 iP;uniform float uT,uHop;varying vec2 v;varying float vS,vU,vD;void main(){vS=iP.w;float b=uT*4.4924+iP.w*1.6;vU=step(.52,fract(iP.w*7.31))*uHop;float y=abs(sin(b))*(.06+.38*uHop)*(.5+fract(iP.w*3.7));v=vec2(position.x,position.y*.5+.5);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);r=normalize(vec3(r.x,0.,r.z));vec3 p=iP.xyz+r*position.x*.95+vec3(0.,v.y*2.7+y,0.);vec4 m=viewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}';
const CF='uniform vec3 uCa,uCb,uF;varying vec2 v;varying float vS,vU,vD;void main(){vec2 p=vec2(v.x*.95,v.y*2.7);float h=fract(vS*5.77),bw=.5+.16*h;vec2 q=abs(vec2(p.x,p.y-.5))-vec2(bw-.42,.3);float d=length(max(q,0.))-.42+min(max(q.x,q.y),0.);float s=p.x<0.?-1.:1.;d=min(d,length(p-vec2(0.,1.42))-.5);vec2 a=vec2(abs(p.x)-bw*.95,p.y-mix(.6,1.75,vU));float ar=length(vec2(a.x-a.y*.3*(vU*2.-1.),max(abs(a.y)-.4,0.)))-.11;d=min(d,ar);if(d>0.)discard;float e=smoothstep(-.3,-.02,d)*smoothstep(.75,1.8,p.y);vec3 k=mix(uCa,uCb,step(.5,fract(vS*2.3)));vec3 c=vec3(.005,.005,.009)*(.6+h)+k*(e*(.35+.8*h)+.1*(.3+h)*smoothstep(0.,1.6,p.y));gl_FragColor=vec4(mix(uF,c,exp(-vD*vD*.00022)),1.);}';

export class RushIntro{
 constructor(app,o={}){
  this.app=app;this.onEnd=o.onEnd;this.r=app.renderer;this.lo=app.settings.quality==='Low'||!!(app.deviceTier&&app.deviceTier()===0);let rm=false;try{rm=matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){}this.calm=!!app.settings.reduceFlash||rm;
  this.t=0;this.shot=-1;this.cuts=[];this.par=[];this.X={};this.shk=0;this.dom();this.prep().catch(e=>{console.error(e);this.finish()})}
 dom(){if(!document.getElementById('rzinCss')){const s=document.createElement('style');s.id='rzinCss';s.textContent=CSS;document.head.appendChild(s)}
  const d=this.el=document.createElement('div');d.id='rzin';d.innerHTML='<div class="k"></div><button type="button">Skip</button>';document.body.appendChild(d);document.body.classList.add('rzin');if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  // the button, Escape, Enter and Space skip at once; a click or tap anywhere else asks once more, so that a stray tap does not cost you the film
  const b=d.querySelector('button');b.onclick=e=>{e.stopPropagation();this.finish()};d.onpointerdown=e=>{if(e.target===b)return;const n=performance.now();if(n-(this.tap||-9e9)<1800&&n-this.tap>120){e.preventDefault();this.tapEnd=1;return}this.tap=n;b.textContent='Tap again to skip';b.classList.add('hot');clearTimeout(this.tapT);this.tapT=setTimeout(()=>{b.textContent='Skip';b.classList.remove('hot')},1800)};
  // on the way up, so that the click that belongs to this tap does not reach the lobby underneath
  d.onclick=e=>{e.stopPropagation();if(this.tapEnd)this.finish()};
  this.key=e=>{e.stopPropagation();if(['Escape','Enter','Space','NumpadEnter'].includes(e.code)){e.preventDefault();if(!e.repeat)this.finish()}else if(e.code==='Tab')e.preventDefault()};addEventListener('keydown',this.key,true);
  this.vis=()=>{const s=this.song;if(!s||this.done)return;if(document.hidden)s.pause();else if(this.ready)s.play().catch(()=>{})};document.addEventListener('visibilitychange',this.vis)}

 // ---------- everything is loaded, built and drawn once behind black before the first second counts
 // in small steps, so that Skip always answers on a slow phone
 async prep(){let at=performance.now();const air=()=>performance.now()-at<40?0:new Promise(r=>setTimeout(()=>{at=performance.now();r()},0));
  const names=['bao','ucg','fung0','fung1','ezach','fella','will','jackson','mason','darrel','egun','bat','eknife',...HERO,...HERO.map(n=>n+'b')],I={};
  await Promise.all([...names.map(n=>new Promise(r=>{const i=I[n]=new Image();i.onload=i.onerror=r;i.src=ART[n]})),Promise.race([document.fonts&&document.fonts.load?document.fonts.load('900 80px PixelPanic','BOSS RUSH').catch(()=>{}):0,new Promise(r=>setTimeout(r,1500))])]);if(this.done)return;
  const lo=this.lo,sc=this.sc=new THREE.Scene();sc.matrixWorldAutoUpdate=true;this.cam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,160);this.vc=new THREE.PerspectiveCamera();this.uT={value:0};const K=()=>new THREE.Color(0,0,0),F=this.fog=new THREE.Color('#020308');
  this.hm=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uK:{value:K()},uK2:{value:K()},uF:{value:F},uP:{value:new THREE.Vector4(0,0,0,0)}},vertexShader:HV,fragmentShader:HF});
  this.hall=new Kit(this,new THREE.BoxGeometry(1,1,1),520);this.box=new Kit(this,new THREE.BoxGeometry(1,1,1),90);{const N=60,P=[],top=i=>{const k=i%10/10;return .42+.78*Math.pow(Math.abs(k*2-1),1.25)},pt=(i,r,y)=>{const a=i*TAU/N;return[S(a)*r*(1+.1*y),y,Math.cos(a)*r*(1+.1*y)]},f=(a,b,c,d)=>P.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<N;i++){const a=top(i),b=top(i+1);f(pt(i,1,0),pt(i+1,1,0),pt(i+1,1,b),pt(i,1,a));f(pt(i+1,.88,0),pt(i,.88,0),pt(i,.88,a),pt(i+1,.88,b));f(pt(i,1,a),pt(i+1,1,b),pt(i+1,.88,b),pt(i,.88,a));for(const[y,r]of[[.02,1.05],[.3,1.05]]){f(pt(i,r,y),pt(i+1,r,y),pt(i+1,r,y+.09),pt(i,r,y+.09));f(pt(i,r,y+.09),pt(i+1,r,y+.09),pt(i+1,.98,y+.09),pt(i,.98,y+.09))}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();this.cr=new Kit(this,g,1)}
  this.ball=new Kit(this,new THREE.SphereGeometry(1,lo?12:20,lo?8:14),40);
  this.beams=new Batch(this,64,[['iA',4],['iB',4],['iC',3]],BV,BF);this.glows=new Batch(this,lo?420:1100,[['iP',4],['iC',4],['iS',3]],GV,GF);this.build();await air();if(this.done)return;
  for(const n of names){if(!I[n].naturalWidth)continue;const hero=HERO.some(h=>n.startsWith(h));this.X[n]=new Cut(this,I[n],hero?2.7:TALL[n]||{egun:1.7,bat:3.4,eknife:2.6}[n],{fill:n.endsWith('b')});await air();if(this.done)return}
  this.title();await air();if(this.done)return;
  const pool=Array.from({length:6},()=>new THREE.Vector4(0,0,1,0)),pc=Array.from({length:6},K);this.fu={uRef:{value:null},uRM:{value:new THREE.Matrix4()},uT:this.uT,uHas:{value:lo?0:1},uRing:{value:0},uRc:{value:K()},uF:{value:F},uP:{value:pool},uPc:{value:pc},uW:{value:[new THREE.Vector4(0,0,0,0),new THREE.Vector4(0,0,0,0)]},uWc:{value:[K(),K()]}};
  const fg=new THREE.PlaneGeometry(160,160);fg.rotateX(-PI/2);this.floor=new THREE.Mesh(fg,new THREE.ShaderMaterial({uniforms:this.fu,vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:FF}));this.floor.frustumCulled=false;sc.add(this.floor);
  {const n=lo?520:1500,g=quad(),a=new Float32Array(n*4);for(let i=0;i<n;i++){const row=Math.floor(Math.pow(R(),.8)*11),q=.36+R()*(TAU-.72)+PI/2,r=22+row*2.1+R()*.8;a[i*4]=Math.cos(q)*r;a[i*4+1]=1.9+row*1.25;a[i*4+2]=Math.sin(q)*r;a[i*4+3]=R()*90}g.setAttribute('iP',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;this.cu={uT:this.uT,uHop:{value:0},uCa:{value:K()},uCb:{value:K()},uF:{value:F}};this.crowd=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.cu,vertexShader:CV,fragmentShader:CF,side:THREE.DoubleSide}));this.crowd.frustumCulled=false;sc.add(this.crowd);this.cp=a;this.cn=n}
  this.post();this.ahead();
  // the song goes through a filter: first you hear it through the walls
  const A=this.app.audio;try{A.init();A.resume()}catch(e){}const au=this.song=new window.Audio();au.preload='auto';au.src=TITLE;const v=A.vol||{};
  try{if(A.ctx&&A.cutG&&location.protocol!=='file:'){this.src=A.ctx.createMediaElementSource(au);this.lp=A.ctx.createBiquadFilter();this.lp.type='lowpass';this.lp.Q.value=.8;this.lp.frequency.value=240;this.sg=A.ctx.createGain();this.sg.gain.value=0;this.src.connect(this.lp);this.lp.connect(this.sg);this.sg.connect(A.cutG)}else au.volume=clamp((v.master===undefined?.8:v.master)*(v.cut===undefined?.7:v.cut)*.6,0,1)}catch(e){this.lp=null}
  await new Promise(r=>{const go=()=>{clearTimeout(T);r()},T=setTimeout(r,2500);au.addEventListener('canplay',()=>{try{if(Math.abs(au.currentTime-S0)<.05)return go();au.addEventListener('seeked',go,{once:true});au.currentTime=S0}catch(e){go()}},{once:true});au.addEventListener('error',go,{once:true});au.load()});if(this.done)return;
  for(const t=performance.now();!this.app.gfxReady()&&performance.now()-t<2500;){await new Promise(r=>setTimeout(r,20));if(this.done)return}
  // one frame of every shot, so that nothing has to be compiled or sent to the graphics card later
  this.mute=1;for(let i=0;i<SHOTS.length;i++){this.tick((SHOTS[i].b+.9)*B,.016);await air();if(this.done)return}this.mute=0;this.par.length=0;this.shot=-1;this.t=0;this.shk=0;
  try{this.was=A.musicEl&&!A.musicEl.paused;if(A.musicEl)A.musicEl.pause()}catch(e){}if(!document.hidden)au.play().catch(()=>{});this.ready=true;this.el.classList.add('go')}
 // the hall: a round stage, steps up to the stands, a ring of steel under the roof, and the tunnel people come out of (towards +z)
 build(){const k=this.hall,st='#39405a',dk='#1c2033';for(let i=0;i<48;i++){const a=(i+.5)*TAU/48,x=Math.cos(a),z=Math.sin(a);if(z>.94)continue;k.add(x*19.6,.75,z*19.6,2.7,1.5,.5,dk,0,0,-a+PI/2);k.add(x*19.6,1.56,z*19.5,2.7,.1,.6,'#ff2a3a',.0,0,-a+PI/2)}
  for(let j=0;j<6;j++)for(let i=0;i<30;i++){const a=(i+.5)*TAU/30,r=22+j*4.2;if(Math.sin(a)>.9)continue;k.add(Math.cos(a)*r,.8+j*2.5,Math.sin(a)*r,r*.215,1,4.3,dk,0,0,-a+PI/2)}
  for(const[r,y]of[[13,15],[16,17.5]])for(let i=0;i<24;i++){const a=(i+.5)*TAU/24,x=Math.cos(a)*r,z=Math.sin(a)*r,l=r*.264;for(const d of[-.35,.35])k.add(x,y+d,z,l,.12,.12,st,0,0,-a+PI/2);k.add(x,y,z,.95,.1,.1,st,0,0,-a+PI/2,.8);k.add(x,y,z,.1,.8,.1,st)}
  for(let i=0;i<8;i++){const a=(i+.5)*TAU/8,x=Math.cos(a),z=Math.sin(a);k.add(x*17.6,8.6,z*17.6,.5,17.5,.5,st,0,0,-a);k.add(x*17.6,.5,z*17.6,1.3,1,1.3,st,0,0,-a)}
  for(let i=0;i<7;i++){const z=22+i*3;for(const s of[-1,1]){k.add(s*7.2,3.4,z,1,6.8,.9,st);k.add(s*7.9,3.4,z+1.5,.4,6.8,3,dk)}k.add(0,7,z,15.4,.9,.9,st);k.add(0,7.6,z+1.5,15.4,.3,3,dk)}k.add(0,8.3,21.7,17,1.7,1,dk);
  this.lamp=[];for(let i=0;i<12;i++){const a=(i+.5)*TAU/12,x=Math.cos(a)*13,z=Math.sin(a)*13;this.lamp.push([x,14.3,z]);k.add(x,14.75,z,.7,.5,.7,'#10131f',0,.4,-a)}
  k.put()}
 // the title is a drawing too, so it gets a body, edges and a place in the hall
 title(){const two=innerWidth/innerHeight<1,w=two?700:1180,h=two?520:290,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin='round';const T=two?[['BOSS',w/2,248],['RUSH',w/2,500]]:[['BOSS RUSH',w/2,248]],fs=two?268:272;x.font=`900 ${fs}px PixelPanic,Impact,sans-serif`;
  const fit=Math.min(1,(w-50)/Math.max(...T.map(q=>x.measureText(q[0]).width)));x.font=`900 ${fs*fit}px PixelPanic,Impact,sans-serif`;for(const[s,a,b]of T){x.lineWidth=34;x.strokeStyle='#16040a';x.strokeText(s,a,b);x.lineWidth=17;x.strokeStyle='#8f0f1e';x.strokeText(s,a,b);const g=x.createLinearGradient(0,b-fs*.74,0,b);g.addColorStop(0,'#fff6d8');g.addColorStop(.42,'#ffd24a');g.addColorStop(.52,'#ff8a1e');g.addColorStop(1,'#e0261e');x.fillStyle=g;x.fillText(s,a,b)}
  this.T=new Cut(this,cv,two?8.8:4.3,{soft:1,pad:4,r:two?.018:.033,d:.34,side:'#5a0712'});this.two=two}
 post(){const hdr=hdrSupported(this.r);this.type=hdr?THREE.HalfFloatType:THREE.UnsignedByteType;this.qs=new THREE.Scene();this.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.qs.add(this.q);const mk=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:FSQ,fragmentShader:f,depthTest:false,depthWrite:false});
  this.mB=mk({t:{value:null},px:{value:new THREE.Vector2()},th:{value:hdr?.85:.7}},'uniform sampler2D t;uniform vec2 px;uniform float th;varying vec2 v;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.)-.5,floor(float(i)*.5)-.5)*2.;c+=min(texture2D(t,v+o*px).rgb,vec3(9.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.9,l),1.);}');
  this.mG=mk({t:{value:null},d:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.196;c+=(texture2D(t,v+d*1.41).rgb+texture2D(t,v-d*1.41).rgb)*.297;c+=(texture2D(t,v+d*3.29).rgb+texture2D(t,v-d*3.29).rgb)*.0945;c+=(texture2D(t,v+d*5.2).rgb+texture2D(t,v-d*5.2).rgb)*.0104;gl_FragColor=vec4(c,1.);}');
  const P=this.P={t:{value:null},b1:{value:null},b2:{value:null},uRes:{value:new THREE.Vector2()},uC:{value:new THREE.Vector2(.5,.5)},uTint:{value:new THREE.Color(0,0,0)}};for(const k of['uT','uInk','uSeed','uSplit','uRad','uCA','uWhite','uBars','uGl','uFade','uSat'])P[k]={value:0};P.uFade.value=P.uSat.value=1;this.mC=mk(P,FIN)}
 size(){const b=this.r.getDrawingBufferSize(this._b||(this._b=new THREE.Vector2())),w=Math.max(16,b.x|0),h=Math.max(16,b.y|0);if(this.w===w&&this.h===h)return;this.w=w;this.h=h;this.freeRT();const mk=(w,h,o)=>new THREE.WebGLRenderTarget(Math.max(4,w|0),Math.max(4,h|0),Object.assign({type:this.type,format:THREE.RGBAFormat,depthBuffer:false},o));
  this.rt=mk(w,h,{depthBuffer:true,samples:this.lo?0:4});if(!this.lo)this.ref=mk(w*.5,h*.5,{depthBuffer:true});this.a1=mk(w/4,h/4);this.a2=mk(w/4,h/4);this.c1=mk(w/14,h/14);this.c2=mk(w/14,h/14);this.P.uRes.value.set(w,h);this.cam.aspect=w/h}
 freeRT(){for(const n of['rt','ref','a1','a2','c1','c2'])if(this[n]){this[n].dispose();this[n]=null}}
 // the graphics card builds its programs in the background, while the song is being loaded
 ahead(){const r=this.r,go=(s,c,to)=>{r.setRenderTarget(to);r.compile(s,c)};try{this.size();go(this.sc,this.cam,this.rt);for(const[m,to]of[[this.mB,this.a1],[this.mG,this.a2],[this.mC,null]]){this.q.material=m;go(this.qs,this.qc,to)}}catch(e){console.warn(e)}r.setRenderTarget(null)}
 pass(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.qs,this.qc)}

 // ---------- for the shots
 glow(x,y,z,s,c,k=1,ty=0,asp=1,rot=0,sd=.5){const b=this.glows;if(b.n>=b.cap)return;const i=b.n++,q=C(c),[p,o,e]=b.A.map(a=>a.array);p[i*4]=x;p[i*4+1]=y;p[i*4+2]=z;p[i*4+3]=s;o[i*4]=q.r*k;o[i*4+1]=q.g*k;o[i*4+2]=q.b*k;o[i*4+3]=sd;e[i*3]=asp;e[i*3+1]=rot;e[i*3+2]=ty}
 beam(x,y,z,X,Y,Z,r0,r1,c,k=1){const b=this.beams;if(b.n>=b.cap)return;const i=b.n++,q=C(c),[p,o,e]=b.A.map(a=>a.array);p[i*4]=x;p[i*4+1]=y;p[i*4+2]=z;p[i*4+3]=r0;o[i*4]=X;o[i*4+1]=Y;o[i*4+2]=Z;o[i*4+3]=r1;e[i*3]=q.r*k;e[i*3+1]=q.g*k;e[i*3+2]=q.b*k}
 pool(i,x,z,r,c,k){this.fu.uP.value[i].set(x,z,r,k);this.fu.uPc.value[i].copy(C(c))}
 wave(i,x,z,r,c,k){this.fu.uW.value[i].set(x,z,r,Math.max(0,k));this.fu.uWc.value[i].copy(C(c))}
 hallLight(c,k,c2,k2){this.hm.uniforms.uK.value.copy(C(c)).multiplyScalar(k);this.hm.uniforms.uK2.value.copy(C(c2||c)).multiplyScalar(k2||0)}
 fans(c,k,c2,hop){this.cu.uCa.value.copy(C(c)).multiplyScalar(k);this.cu.uCb.value.copy(C(c2||c)).multiplyScalar(k);this.cu.uHop.value=hop||0}
 // little lights held up in the stands
 phones(n,k,c='#cfe0ff'){const a=this.cp,t=this.t;for(let i=0;i<n;i++){const j=(i*37%this.cn)*4;this.glow(a[j]+.3*S(t*1.7+i),a[j+1]+2.7+.15*S(t*2.3+i*2),a[j+2],.34,c,k*(.5+.5*S(i*12.9+t*1.2)),0)}}
 smoke(x,y,z,s,c,k,sd,asp=.6){this.glow(x,y,z,s,c,k,4,asp,0,sd)}
 dust(n,x,y,z,w,h,c,k){const t=this.t;if(this.lo)n*=.45;for(let i=0;i<n;i++){const a=i*2.399,f=(i*.6180339)%1,g=(i*.7548776)%1;this.glow(x+S(a+t*.13+f*5)*w*Math.sqrt(f),y+((g*h+t*.16*(.5+f))%h),z+Math.cos(a*1.7+t*.11)*w*Math.sqrt(f),.035+.05*f,c,k*(.4+.6*S(t*1.6+i)),0)}}
 // sparks and paper, moved by hand. o: gravity, size, how long it lives, drag, paper
 spark(n,x,y,z,sp,c,o={}){if(this.mute)return;if(this.lo)n=Math.ceil(n*.4);const cap=this.lo?150:560;for(let i=0;i<n&&this.par.length<cap;i++){const a=R()*TAU,u=(o.up||0)+R()*2-1,q=sp*(.3+R()*.7),h=Math.sqrt(Math.max(0,1-u*u))||.3;this.par.push({x,y,z,a:Math.cos(a)*h*q+(o.vx||0),b:u*q+(o.vy||0),c:S(a)*h*q+(o.vz||0),t:0,l:(o.l||.9)*(.5+R()*.7),s:(o.s||.05)*(.6+R()*.8),g:o.g===undefined?12:o.g,d:o.d||1,k:Array.isArray(c)?c[R()*c.length|0]:c,p:o.p?R()*9+1:0,e:o.e||3})}}
 sparks(dt){const P=this.par;let j=0;for(let i=0;i<P.length;i++){const p=P[i];p.t+=dt;if(p.t>p.l)continue;const f=Math.exp(-p.d*dt);p.a*=f;p.b=p.b*f-p.g*dt;p.c*=f;p.x+=p.a*dt;p.y+=p.b*dt;p.z+=p.c*dt;if(p.y<.05){p.y=.05;p.b*=-.35;p.a*=.6;p.c*=.6}const k=1-p.t/p.l;if(p.p)this.glow(p.x,p.y,p.z,p.s,p.k,p.e*Math.min(1,k*4)*(.35+.65*Math.abs(S(p.t*p.p+p.p))),5,.25+.75*Math.abs(S(p.t*(p.p+3))),p.p+p.t*p.p*.6);else{const r=this.cam.matrixWorldInverse.elements,vx=r[0]*p.a+r[4]*p.b+r[8]*p.c,vy=r[1]*p.a+r[5]*p.b+r[9]*p.c,v=Math.hypot(vx,vy);this.glow(p.x,p.y,p.z,p.s*(1+v*.28),p.k,p.e*k,5,1/(1+v*.28),Math.atan2(vy,vx))}P[j++]=p}P.length=j}
 // the camera. On a tall screen it sees wider, so that the middle of the picture still fits
 look(px,py,pz,lx,ly,lz,f=45,roll=0){const c=this.cam,a=c.aspect,h=Math.tan(f*PI/360);c.position.set(px,py,pz);this.lk=[lx,ly,lz];c.fov=Math.min(96,2*Math.atan(Math.max(h,h*1.78*(this.fitK||.6)/a))*180/PI);this.roll=roll}
 dolly(u,p0,p1,l0,l1,f0=45,f1=f0,r0=0,r1=r0){this.look(lerp(p0[0],p1[0],u),lerp(p0[1],p1[1],u),lerp(p0[2],p1[2],u),lerp(l0[0],l1[0],u),lerp(l0[1],l1[1],u),lerp(l0[2],l1[2],u),lerp(f0,f1,u),lerp(r0,r1,u))}
 snd(n,g=1){if(!this.mute)try{this.app.audio.play(n,null,g)}catch(e){}}
 hit(k){if(!this.calm)this.shk=Math.max(this.shk,k)}
 // one frozen ink drawing at the moment of a blow
 ink(c,d=.085){if(this.calm)return;this.inkT=d;this.P.uSeed.value=1+R()*40;this.inkC=c}
 flash(k){this.wh=Math.max(this.wh||0,k*(this.calm?.3:1))}
 // where a point of the hall is on the screen (for the blur)
 aim(x,y,z){const p=P0.set(x,y,z).project(this.cam);this.P.uC.value.set(clamp(p.x*.5+.5,0,1),clamp(p.y*.5+.5,0,1))}
 on(x,fn){if(this.was0<x&&this.lt>=x)fn()}
 clear(){for(const c of this.cuts)c.g.visible=false;for(const w of this.fu.uP.value)w.w=0;for(const w of this.fu.uW.value)w.w=0;this.fu.uRing.value=0;const P=this.P;P.uSplit.value=P.uRad.value=P.uGl.value=0;P.uFade.value=1;P.uTint.value.setRGB(0,0,0);P.uC.value.set(.5,.5);this.hallLight('#8aa0d0',.02);this.fans('#6a80b0',.02);this.hm.uniforms.uP.value.w=0;this.fog.set('#020308');this.fitK=.6}
 crown(x,y,z,s,ry,c='#ffc63a',e=.25){this.cr.add(x,y,z,s,s,s,c,e,0,ry);for(let i=0;i<6;i++){const a=i*TAU/6+ry,b=a+TAU/12;this.ball.add(x+S(a)*s*1.12,y+1.27*s,z+Math.cos(a)*s*1.12,.1*s,.1*s,.1*s,'#fff2c0',.5+e);this.ball.add(x+S(b)*s*1.03,y+.21*s,z+Math.cos(b)*s*1.03,.085*s,.085*s,.05*s,i%2?'#38b0ff':'#ff2a3a',.5+e,0,b)}}

 // ---------- one frame
 frame(dt){if(!this.ready||this.done)return;const s=this.song;let t=this.t+dt;if(s&&!s.paused&&!s.ended&&s.readyState>2){const c=s.currentTime-S0,e=c-t;t=Math.abs(e)>.5&&c>0?c:t+e*.12;t=Math.max(t,this.t)}this.tick(t,dt);if(t>=LEN)this.finish()}
 tick(t,dt){
  const pt=this.t,b=t/B;this.t=t;this.uT.value=t;let i=0;while(i<SHOTS.length-1&&b>=SHOTS[i+1].b-1e-4)i++;const Sh=SHOTS[i],new_=i!==this.shot;this.lt=b-Sh.b;this.was0=new_?-1:pt/B-Sh.b;if(new_){this.shot=i;this.par.length=0;this.shk=0;this.inkT=0;this.wh=0;if(Sh.in)Sh.in.call(this)}
  this.size();this.clear();this.bt=b;this.P.uCA.value=.5;const L=((SHOTS[i+1]||{b:37.4}).b-Sh.b);this.look(0,3,12,0,2,0);
  Sh.run.call(this,this.lt,clamp(this.lt/L,0,1),dt,t);
  const c=this.cam,l=this.lk;this.shk=Math.max(0,this.shk-dt*2.6);const q=this.shk*this.shk*.16;c.position.x+=S(t*61)*q;c.position.y+=S(t*53+1)*q;c.up.set(0,1,0);c.lookAt(l[0]+S(t*47)*q,l[1]+S(t*39+2)*q,l[2]);if(this.roll)c.rotateZ(this.roll*(this.calm?.5:1));c.updateProjectionMatrix();c.updateMatrixWorld();
  this.sparks(dt);this.box.put();this.ball.put();this.cr.put();this.beams.put();this.glows.put();
  const P=this.P;this.inkT=Math.max(0,(this.inkT||0)-dt);P.uInk.value=this.inkT>0?1:0;if(this.inkT>0)P.uTint.value.copy(C(this.inkC));this.wh=Math.max(0,(this.wh||0)-dt*3.4);P.uWhite.value=this.wh*this.wh;P.uT.value=t;P.uBars.value=1-sm((b-36)/1.1);P.uSat.value=1.12;
  const mu=this.calm?.5:1;P.uRad.value*=mu;if(this.sg&&!this.mute){const X=this.app.audio.ctx.currentTime,[f,g]=MIX(b);this.lp.frequency.setTargetAtTime(f,X,.05);this.sg.gain.setTargetAtTime(g,X,.06)}
  this.draw()}
 draw(){const r=this.r,c=this.cam,au=r.autoClear,cc=r.getClearColor(this._cc||(this._cc=new THREE.Color())),ca=r.getClearAlpha(),sh=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.autoClear=true;r.setClearColor(this.fog,1);
  if(this.ref){const v=this.vc,p=c.position,l=this.lk;v.position.set(p.x,-p.y,p.z);v.up.set(0,-1,0);v.lookAt(l[0],-l[1],l[2]);v.fov=c.fov;v.aspect=c.aspect;v.near=c.near;v.far=c.far;v.updateProjectionMatrix();v.updateMatrixWorld();this.fu.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);this.floor.visible=false;r.setRenderTarget(this.ref);r.render(this.sc,v);this.floor.visible=true;this.fu.uRef.value=this.ref.texture}
  r.setRenderTarget(this.rt);r.render(this.sc,c);
  this.mB.uniforms.t.value=this.rt.texture;this.mB.uniforms.px.value.set(1/this.w,1/this.h);this.pass(this.mB,this.a1);const g=this.mG.uniforms,bl=(s,m,d,w,h)=>{g.t.value=s.texture;g.d.value.set(1/w,0);this.pass(this.mG,m);g.t.value=m.texture;g.d.value.set(0,1/h);this.pass(this.mG,d)};bl(this.a1,this.a2,this.a1,this.w/4,this.h/4);bl(this.a1,this.c2,this.c1,this.w/14,this.h/14);bl(this.c1,this.c2,this.c1,this.w/26,this.h/26);
  const P=this.P;P.t.value=this.rt.texture;P.b1.value=this.a1.texture;P.b2.value=this.c1.texture;this.pass(this.mC,null);r.setClearColor(cc,ca);r.autoClear=au;r.shadowMap.autoUpdate=sh}
 resize(){this.w=0}   // the sizes are taken again in the next frame

 // ---------- the end, however it comes: everything that was made is given back
 finish(now){
  if(this.done)return;this.done=true;this.ready=false;const A=this.app;removeEventListener('keydown',this.key,true);document.removeEventListener('visibilitychange',this.vis);clearTimeout(this.tapT);
  const s=this.song;if(s){const sg=this.sg,x=A.audio.ctx;const stop=()=>{s.pause();s.removeAttribute('src');try{s.load()}catch(e){}for(const n of[this.src,this.lp,this.sg])if(n)try{n.disconnect()}catch(e){}};if(sg&&x&&!now){try{sg.gain.cancelScheduledValues(x.currentTime);sg.gain.setTargetAtTime(0,x.currentTime,.1)}catch(e){}setTimeout(stop,480)}else stop()}
  this.freeRT();for(const c of this.cuts)c.free();for(const k of[this.hall,this.box,this.ball,this.cr,this.beams,this.glows])if(k)k.free();for(const m of[this.floor,this.crowd,this.q])if(m){m.geometry.dispose();if(m.material.dispose)m.material.dispose()}for(const m of[this.hm,this.mB,this.mG,this.mC])if(m)m.dispose();this.cuts=[];this.par=[];this.X={};this.sc=null;this.r.setRenderTarget(null);this.r.shadowMap.needsUpdate=true;
  if(A.cut===this)A.cut=null;const e=this.el;document.body.classList.remove('rzin');if(now)e.remove();else{e.classList.add('done');e.style.pointerEvents='none';e.querySelector('button').remove();e.style.transition='opacity .45s';e.querySelector('.k').style.cssText='opacity:1;transition:none';void e.offsetWidth;e.style.opacity=0;setTimeout(()=>e.remove(),470)}
  try{const m=A.audio.musicEl;if(m&&this.was)m.play().catch(()=>{})}catch(x){}if(this.onEnd)this.onEnd(!!now)}
}
// how open the filter is and how loud the song is, beat by beat
const MX=[[0,190,.5],[3.9,300,.62],[4,1100,.66],[10,2600,.68],[15.9,7000,.72],[16,1500,.6],[18.4,900,.5],[18.5,420,.45],[20,420,.6],[23.9,900,.7],[24,2400,.72],[27,5000,.6],[27.2,300,.2],[27.95,300,.2],[28,20000,.95],[36,20000,.9],[37.3,1500,0]];
const MIX=b=>{let i=1;while(i<MX.length-1&&b>MX[i][0])i++;const a=MX[i-1],c=MX[i],k=clamp((b-a[0])/(c[0]-a[0]),0,1);return[a[1]*Math.pow(c[1]/a[1],k),lerp(a[2],c[2],k)]};
// a push of the picture on each beat, and how far into the beat we are
const beat=b=>Math.exp(-(((b%1)+1)%1)*5);

// ---------------------------------------------------------------- the shots. t counts beats from the start of the shot, u runs from 0 to 1
const SHOTS=[
 // one light, and what everybody came for
 {b:0,run(t,u){const k=t<1?0:out((t-1)*1.6);this.P.uFade.value=sm(t/.8);this.on(0,()=>{this.snd('wave',.16)});this.on(1,()=>{this.snd('slam',.5);this.snd('click',1.4)});this.on(2.6,()=>this.snd('wave',.13));
  this.hallLight('#8fa4dc',.05+.16*k,'#5a70c0',.1);this.fans('#7a90c8',.03+.07*k,'#a070b0',.08);this.phones(this.lo?24:70,.55);this.pool(0,0,0,3.6,'#dfe8ff',3.6*k);this.beam(0,20,0,0,0,0,.35,3.9,'#cfdcff',.62*k);this.glow(0,15.6,0,2.4,'#dfe8ff',.8*k);this.dust(90,0,.4,0,3.1,13,'#dfe8ff',1.5*k);
  for(let i=0;i<5;i++)this.smoke(S(i*2.4)*9,1.2,Math.cos(i*2.4)*9,8,'#26304e',.16,i*.19,.35);this.hm.uniforms.uP.value.set(0,7,2,1.6*k);this.crown(0,1.1+.08*S(t*2),0,.72,t*.35,'#ffc63a',.1+.16*k);this.glow(0,1.6,0,2.6,'#ffb02a',.2*k);
  this.fitK=.42;this.dolly(sm(u),[3.5,17.2,13],[.6,4.6,10.4],[0,3,-2],[0,2,0],52,40,-.1,0)}},
 // the kitchen: lanterns come on towards us, two sticks as long as a bus
 {b:4,run(t,u,dt){const x=this.X.bao,c=COL.bao,k=t<1?0:1,h=Math.max(0,t-1);this.on(0,()=>this.snd('swell',.7));this.on(1,()=>{this.hit(1.1);this.snd('burn',.9);this.snd('dlBoom',.7);for(const s of[-1,1])this.spark(26,s*3.1,.2,-.4,9,['#ffe08a','#ff8a2a'],{up:.6});this.spark(20,0,.3,1,6,'#ffe8b0',{up:.4})});
  for(let i=0;i<8;i++)for(const s of[-1,1]){const o=clamp(t*9-(7-i)*.9,0,1),z=2.5-i*3.6,y=6.1+.16*S(this.t*2+i+s)+(k?.35*S(h*14+i)*Math.exp(-h*4):0);this.ball.add(s*3.9,y,z,.62,.74,.62,'#ff4a1c',.05+1.5*o,0,0,S(this.t*1.4+i)*.1);this.box.add(s*3.9,y+.78,z,.5,.14,.5,'#ffd070',.3*o);this.box.add(s*3.9,y+3,z,.04,4.4,.04,'#20140e',0);this.glow(s*3.9,y,z,2.6,'#ff7a24',.5*o)}
  this.hallLight('#ff9a40',.05);this.pool(0,0,-1,7,c,1.2+2.2*k);this.wave(0,0,0,h*11,c,1.4*(1-h*1.3));for(let i=0;i<9;i++)this.smoke(S(i*2.1)*3.4,.7+i*.3+h*1.3,-2.6+Math.cos(i*1.7)*2.2,3+h*2.5,k?'#ffb060':'#7a3c18',k?.34*(1-h*.5):.3,i*.13,.8);
  if(k)for(const s of[-1,1]){const d=inn((t-.9)*9);this.box.add(s*3.1+s*2.1,5.1,-.4-1,.34,11.5,.34,'#c8342a',.25,-.18,0,-s*.38);this.box.add(s*3.1+s*3.65,9,-.4-1.7,.4,2.4,.4,'#ffcf5a',.4,-.18,0,-s*.38);void d}
  x.at(0,k?Math.max(0,S(h*PI*2.4))*.5*Math.exp(-h*3):.1*S(t*40)*t*.3,0).sq(k?1-.3*Math.exp(-h*7)*Math.cos(h*17):1+.03*S(t*20)).key('#ffe2b0',1.5*k,.35,.6,.75).rim('#ff7a24',2.6,-.9,.5,c,2.6,.9,.55).amb('#ff9a50',.34*k,1-k);x.g.rotation.y=-.18;this.glow(0,3,-5,7,'#ff7a1c',.34+.3*k);
  this.P.uRad.value=k?.5*Math.exp(-h*6):0;this.dolly(t<1?sm(t)*.5:.5+.5*out(h),[3.4,.75,9.2],[1.5,1.25,7.4],[0,2.7,0],[.05,2.75,0],46,42,.07,-.03);if(k)this.aim(0,2.6,0);void dt}},
 // the alley: a fan as big as a house turns in front of a red light. He shoots first
 {b:6,run(t,u){const x=this.X.ucg,g=this.X.egun,k=t<1?0:1,h=Math.max(0,t-1),a=this.t*1.5;this.on(0,()=>this.snd('whoosh',.9));this.on(1,()=>{this.hit(1.3);this.ink('#ff1020');this.snd('sg',.9);this.snd('dlBoom',.5);this.spark(40,2.5,2.35,1.5,12,['#fff0c0','#ff6a3a'],{vz:6})});
  this.fog.set('#0a0103');this.glow(-.6,4.1,-9,11,'#ff1420',1.15);this.glow(-.6,4.1,-9.2,4.6,'#ff6048',1.1);for(let i=0;i<5;i++)this.box.add(-.6+S(a+i*TAU/5)*3.2,4.1+Math.cos(a+i*TAU/5)*3.2,-7,2.1,6.2,.2,'#060204',0,0,.25,-(a+i*TAU/5));this.ball.add(-.6,4.1,-6.8,.9,.9,.4,'#060204',0);for(let i=0;i<14;i++){const q=i*TAU/14;this.box.add(-.6+S(q)*6.7,4.1+Math.cos(q)*6.7,-7,3.1,.7,.9,'#0c0305',0,0,0,-q)}
  for(let i=0;i<5;i++){const q=a+(i+.5)*TAU/5;this.beam(-.6+S(q)*3,4.1+Math.cos(q)*3,-8,S(q)*7,2.6+Math.cos(q)*8,11,.5,2.6,'#ff2028',.34)}for(let i=0;i<6;i++)this.smoke(-5+i*2.2,.9,-3+S(i*3)*2,4,'#7a0a12',.34,i*.17,.4);this.pool(0,-.5,-2,8,'#ff2028',2.4);
  x.at(-.4,0,0).key('#ffd8c8',k*(1.35+2.2*Math.exp(-h*9)),.75,.2,.65).rim('#ff3038',3,-.85,.5,'#ff6a50',k?2.2:1.4,.85,.45).amb('#ff5048',.24*k,1-k);x.g.rotation.y=.22;x.g.rotation.z=k?.13*Math.exp(-h*5):0;x.u.uBend.value=k?-.5*Math.exp(-h*6):0;
  const up=out((t-.35)*3);g.at(1.35-(k?.7*Math.exp(-h*7):0),lerp(.8,2.05,up),.9).key('#ffe8d8',.5+1.4*k,.5,.5,.7).rim('#ff3038',2.4,-.4,.9,'#ff8a60',1.5,.9,.1).amb('#ff8a70',.2+.3*k);g.g.rotation.set(0,-.25,lerp(-1.1,.04,up)+(k?.5*Math.exp(-h*6):0));
  if(k&&h<.5){const q=Math.exp(-h*9);this.glow(3,2.45,1.5,3.6*(.7+q),'#ffb060',3.4*q,3,1,h*2,.37);this.glow(3,2.45,1.5,9,'#ff7040',2*q,1,.16);this.beam(3,2.4,1.4,9,3.1,12,.05,.3,'#fff0d0',7*q)}
  this.dolly(k?.55+.45*out(h):sm(t)*.55,[-5.4,.8,6.6],[-3.2,1.35,7.2],[-.4,2.9,0],[.5,2.55,0],48,44,-.12,.05);this.P.uRad.value=k?.45*Math.exp(-h*6):0;if(k)this.aim(3,2.4,1.5)}},
 // under water: he comes down on top of us
 {b:8,run(t,u){const k=t<1?0:1,h=Math.max(0,t-1),x=this.X[k?'fung1':'fung0'],j=clamp(t,0,1);this.on(0,()=>this.snd('bounce',.9));this.on(1,()=>{this.hit(1.5);this.snd('splash',1);this.snd('dlBoom',.9);this.spark(70,0,.3,.5,13,['#bff6ff','#35e0ff','#bd55ff'],{up:.7,s:.07,l:1.1})});this.fog.set('#02101c');
  for(let i=0;i<7;i++)this.beam(-12+i*4+S(this.t*.5+i)*1.2,17,-9,-7+i*2.6+S(this.t*.6+i*2)*2,0,-3+i%3,.7,2.2,i%2?'#35c8ff':'#8a50ff',.34);const n=this.lo?26:64;for(let i=0;i<n;i++){const f=(i*.618)%1,g=(i*.7548)%1,y=(g*11+this.t*(1.4+f*1.6))%11;this.glow((f-.5)*17+S(this.t*2+i)*.25,y,-6+((i*.569)%1)*11,.1+.26*f*f*2,i%3?'#8ff0ff':'#c890ff',.95,2)}
  this.pool(0,0,0,6,'#35e0ff',1+2.5*k);this.pool(1,-3,-3,6,'#a040ff',1.5);this.wave(0,0,.5,h*13,'#35e0ff',2.2*(1-h*1.1));this.wave(1,0,.5,Math.max(0,h-.18)*13,'#bd55ff',1.8*(1.1-h*1.2));for(let i=0;i<5;i++)this.smoke(-7+i*3.5,1,-7,6,'#0c5a80',.4,i*.21,.5);
  const y=k?Math.abs(S(h*5))*.9*Math.exp(-h*3.4):4.6*S(j*PI*.9)*(1-.35*j)+.3,z=k?0:lerp(-15,0,j);x.at(0,Math.max(0,y),z).sq(k?1-.46*Math.exp(-h*6.5)*Math.cos(h*15):1+.2*j*j).key('#d8fbff',k?1.15+1.6*Math.exp(-h*8):.35,.1,.75,.65).rim('#35e0ff',2.6,-.85,.5,'#c060ff',2.8,.9,.35).amb('#50a0ff',.22+.26*k,k?0:.55);x.g.rotation.x=k?0:-.5*(1-j);x.g.rotation.z=k?0:(1-j)*.5;this.glow(0,3,-4,8,'#1a90ff',.4);
  this.P.uRad.value=k?.4*Math.exp(-h*6):.12*j;this.dolly(k?out(h)*.5+.5:sm(t)*.5,[-1.2,.5,8.4],[-.6,1.0,9.2],[0,3.6,-4],[0,2.9,0],50,46,.06,-.02);if(k)this.aim(0,2.4,0)}},
 // the hall of mirrors: a cut goes through the glass, and through the picture
 {b:10,run(t,u){const x=this.X.ezach,kn=this.X.eknife,k=t<1?0:1,h=Math.max(0,t-1);this.on(0,()=>this.snd('dlDraw',.6));this.on(1,()=>{this.hit(1);this.ink('#ffcf20',.07);this.snd('dlCut',.9);this.snd('glass',.8);for(const q of[-1,1])this.spark(26,q*2.6,2.6+q*1.2,1.4,10,['#fff6c0','#ffffff','#ffd24a'],{g:5,l:1.2,s:.04,vx:q*5})});this.fog.set('#08060a');
  const n=this.lo?24:50;for(let i=0;i<n;i++){const f=(i*.618)%1,g=(i*.7548)%1,r=3.3+f*6,a=i*2.399,sp=k?h*9*(.4+f):0,X=S(a)*(r+sp*.5),Y=.7+g*6.4+(k?h*(g-.3)*5:0),Z=-2+Math.cos(a)*r*.6+(k?sp*.9:0),w=.25+.85*f;if(Z>6.5)continue;this.box.add(X,Y,Z,w,w*1.6,.03,'#8a90b8',.1,a+this.t*(k?3:.4)*(g-.3),i+this.t*(k?4:.35)*(f-.5),i*1.3)}
  this.hallLight('#ffe890',.35,'#ff5a50',1.1);this.beam(5,13,-3,0,0,0,.25,2.6,'#ffe450',.75);this.beam(-7,10,-7,0,1,0,.4,2.4,'#ff3048',.55);this.pool(0,0,0,4.4,'#ffe450',3);this.glow(0,3,-6,7,'#c0601a',.3);for(let i=0;i<5;i++)this.smoke(-6+i*3,.7,-4,4.5,'#5a3a16',.34,i*.23,.4);
  x.at(0,0,0).key('#fff2c0',.55+.75*k,.5,.6,.6).rim('#ffe23a',3,.8,.6,'#ff2a48',3,-.9,.35).amb('#ffb060',.12+.26*k,.45*(1-k));x.g.rotation.y=-.12;x.g.rotation.z=k?-.14*Math.exp(-h*3):.05*t;x.u.uBend.value=k?.5*Math.exp(-h*4):-.35*sm(t);
  const q=k?out(h*5):0;kn.at(lerp(2.6,-2.2,q),lerp(3.6,1.9,q),1.5).key('#ffffff',1.7,.2,.4,.9).rim('#ffe23a',2.6,.3,1,'#fff',1,-.5,.7).amb('#ffd0a0',.35);kn.g.rotation.z=lerp(-.55,1.9,q)-.2*sm(t)*(1-k);if(k&&h<.45)this.beam(5.5,5.3,2.2,-6.5,.4,2.4,.1+.25*Math.exp(-h*9),.02,'#fff4b0',9*Math.exp(-h*8));
  this.P.uSplit.value=k&&!this.calm?.055*Math.exp(-h*3.2)*seg(h,0,.05):0;this.P.uCA.value=.5+2.4*Math.exp(-h*4)*k;this.dolly(k?.6+.4*out(h):sm(t)*.6,[3.2,2.2,9.4],[-.9,2.3,7.4],[0,2.9,0],[0,2.75,0],44,42,-.05,.07)}},
 // the ball park at night: one swing, and the ball comes for the lens
 {b:12,run(t,u){const x=this.X.fella,bt=this.X.bat,k=t<1?0:1,h=Math.max(0,t-1);this.on(0,()=>this.snd('toss',.7));this.on(1,()=>{this.hit(1.5);this.ink('#ff2a44',.09);this.snd('clang',1);this.snd('dlBoom',.8);this.spark(50,1.2,2.5,1.9,13,['#ffffff','#ffdf8b','#ff465f'],{vz:7})});this.fog.set('#050712');
  for(const s of[-1,0,1]){const X=s*9.5,Y=9.4-Math.abs(s)*1.2,Z=-13;for(let i=0;i<4;i++)for(let j=0;j<3;j++){this.glow(X+(i-1.5)*1.25,Y+(j-1)*1.1,Z,1.15,'#fff2d8',1.5);this.box.add(X+(i-1.5)*1.25,Y+(j-1)*1.1,Z-.3,1,.9,.2,'#22283c',.1)}this.box.add(X,Y/2,Z-.5,.5,Y,.4,'#141a2c',.05);this.glow(X,Y,Z,9,'#ffdcb0',.34);this.glow(X,Y,Z+.2,13,'#ffe8c8',.5,1,.1);this.beam(X,Y,Z,s*4,0,4,1.7,4.8,'#ffe6c4',.34)}
  this.pool(0,0,-1,9,'#ffd8a0',1.8);this.fans('#ff6a78',.16,'#ffdf8b',k);this.dust(40,0,.4,2,7,7,'#ffe8c8',1.1);for(let i=0;i<5;i++)this.smoke(-7+i*3.5,.8,-7,5,'#6a5040',.24,i*.27,.4);this.box.add(0,.03,2.6,1.5,.06,1.5,'#f4f0e6',.15,0,PI/4);
  const w=k?out(h*7):0,wind=sm(t*1.4)*(1-k);x.at(0,0,0).sq(k?1+.1*Math.exp(-h*5):1-.07*wind).key('#fff0dc',k?1.25:.3,.1,.5,.8).rim('#ffe8c8',2.8,-.7,.75,'#ff465f',2.8,.9,.3).amb('#ffb0a0',.14+.2*k,.5*(1-k));x.g.rotation.y=lerp(.32,-.24,w)*(k?1:wind);x.u.uBend.value=k?.55*Math.exp(-h*3):-.5*wind;
  bt.at(lerp(1.9,1.3,w),lerp(2,2.25,w),1).key('#fff0dc',1.5,.2,.6,.7).rim('#ffe8c8',2,-.6,.8,'#ff465f',1.6,.9,.2).amb('#ffd0b0',.35);bt.g.rotation.set(k?.25:0,0,lerp(-.55-.35*wind,1.75,w));
  if(!k){const q=t;this.ball.add(lerp(-3.4,1.2,q),lerp(4.6,2.5,q),lerp(12,1.8,q),.3,.3,.3,'#fffaf0',.8,q*20,q*9);this.beam(lerp(-3.4,1.2,q),lerp(4.6,2.5,q),lerp(12,1.8,q),lerp(-3.4,1.2,q-.16),lerp(4.6,2.5,q-.16),lerp(12,1.8,q-.16),.25,.02,'#ffffff',1.4)}
  else{const q=Math.min(1,h*1.35),c=this.cam.position,e=q*q*.93;this.ball.add(lerp(1.2,c.x+.1,e),lerp(2.5,c.y+.02,e),lerp(1.8,c.z,e),.32,.32,.32,'#fffaf0',.75,h*24,h*15);this.glow(1.2,2.5,1.9,5*(1-h*.4),'#ffe0a0',3*Math.exp(-h*7),3,1,.4,.71)}
  this.P.uRad.value=k?.55*Math.exp(-h*4)+.25*h:0;this.look(lerp(-2.2,-1,sm(u)),1.3+.2*u,8.2-.5*u,0,2.75,0,46,.06-.1*u);if(k)this.aim(1.2,2.5,1.9)}},
 // three who do not touch the ground
 {b:14,run(t,u){const k=t<1?0:1,h=Math.max(0,t-1),L=[['will',-4.6,2.1],['mason',0,.9],['jackson',4.5,2.5]];this.on(0,()=>this.snd('warp5',.5));for(let i=0;i<3;i++)this.on(i/3,()=>this.snd('dlWhoosh',.45));this.on(1,()=>{this.hit(1);this.snd('dlBoom',.8);this.snd('swell',.8);for(const[n,x,y]of L)this.spark(22,x,y,0,9,[COL[n],'#ffffff'],{g:-3,l:1.1})});
  this.fog.set('#04060e');L.forEach(([n,X,Y],i)=>{const c=COL[n],o=out((t-i/3)*2.6),x=this.X[n],y=Y+.22*S(this.t*3+i*2)+(1-o)*13,z=k?1.5*out(h)*(i===1?1.5:1):0;this.beam(X*1.1,19,-2,X,0,0,.5,2,c,(.5+.4*k)*o);this.beam(X,y,-.2,X,0,-.1,.9,1.9,c,.9*o);this.pool(i,X,0,3.2,c,3*o);this.glow(X,y+2.4,-1.6,4.4,c,(.5+.35*k*Math.exp(-h*2))*o);this.glow(X,y+.05,.1,1.9,c,1.3*o,2,.2);
   x.at(X,y,z).sq(1+.35*(1-o)).key('#ffffff',k?.95+1.4*Math.exp(-h*8):.12,.1,.3,.9).rim(c,3.2,-.8,-.25,c,3.2,.8,-.2).amb(c,.12+.2*k,.75*(1-k));x.g.rotation.z=S(this.t*2.1+i)*.07+(1-o)*.5;x.g.rotation.y=-X*.05;if(!this.lo||i%2)for(let j=0;j<7;j++)this.glow(X+S(j*2.4+this.t)*1.2,((j*.9+this.t*3)%5)+.2,Math.cos(j*2.4)*1.1,.1,c,1.8)});
  this.wave(0,0,0,h*13,'#a0c8ff',1.3*(1-h));for(let i=0;i<5;i++)this.smoke(-8+i*4,.6,-4,5,'#1e2c50',.34,i*.31,.4);this.fitK=.86;this.P.uRad.value=k?.4*Math.exp(-h*5):0;const a=lerp(-.35,.28,sm(u));this.look(S(a)*11,.8+.5*u,Math.cos(a)*11,0,3.7,0,48,.1-.17*sm(u));if(k)this.aim(0,3.4,0)}},
 // quiet. Somebody has a birthday
 {b:16,run(t,u){const x=this.X.darrel,n=7,off=i=>1.75+i*.07;this.on(0,()=>this.snd('click',.7));this.on(.5,()=>this.snd('kid4',.3));this.on(1.75,()=>this.snd('whoosh',1));let lit=0;this.fog.set('#050203');
  for(let i=0;i<n;i++){const X=(i-3)*.62,Z=3.3-Math.abs(i-3)*.13,o=clamp((t-i*.05)*12,0,1)*(t>off(i)?0:1),f=.85+.15*S(this.t*17+i*4);lit+=o*f/n;this.box.add(X,.62,Z,.13,1.24,.13,['#ff7ab8','#7adfff','#ffe06a'][i%3],.06+.25*o);this.box.add(X,1.28,Z,.02,.1,.02,'#201008',0);if(o>0){this.glow(X,1.46,Z,.24,'#ffb040',2.6*f,0,1.7);this.glow(X,1.4,Z,.11,'#fff0b0',3*f,0,1.6);this.glow(X,1.5,Z,1.5,'#ff8a28',.28*f)}else if(t>off(i))this.smoke(X+.1*S(t*6+i),1.5+(t-off(i))*1.1,Z,.34+(t-off(i))*.5,'#8a7a80',.5*Math.max(0,1-(t-off(i))*1.1),i*.3,1.5)}
  const cl=1+.02*S(this.t*9);x.at(0,-.15,0,cl).key('#ff9a3c',1.35*lit,0,-.75,.66).rim('#ff8a28',1.3*lit,-.5,-.7,'#ff5a8a',.5,.85,.5).amb('#ff7a30',.07*lit,.15);x.g.rotation.z=.05*S(t*3);x.u.uBend.value=.12*S(t*3);this.pool(0,0,2,4,'#ff8a28',1.1*lit);this.glow(0,2.4,-3,6,'#a03a10',.16*lit);this.phones(this.lo?10:26,.16);
  this.dolly(sm(u),[.5,1.75,8.4],[.1,2.1,7.2],[0,2.35,0],[0,2.5,0],38,34,.02,-.02)}},
 // the crown again, and something that should not be in the picture
 {b:18.5,run(t,u){const g=this.calm?seg(t,.35,.8)*.5:(t>.38&&t<.62?.55:t>.9?.95:0),e=t>.9&&t<1.32?1:0;this.on(.38,()=>{this.snd('zapp',.6)});this.on(.9,()=>{this.snd('titan',.55);this.snd('zapp',.8)});this.on(1.3,()=>this.snd('heart',.8));const d=t>1.34?0:1,rd=sm((t-.35)*2);
  this.beam(0,20,0,0,0,0,.35,3.2,rd>.5?'#ff3040':'#cfdcff',.5*d);this.pool(0,0,0,3.3,rd>.5?'#ff2030':'#dfe8ff',2.6*d);this.hm.uniforms.uP.value.set(0,6,2,1.3*d);this.crown(0,1.1,0,.72,2+t*.2,'#ffc63a',.1*d);this.dust(40,0,.3,0,2.6,6,rd>.5?'#ff4050':'#dfe8ff',1.3*d);
  this.glow(0,3.9,-5.6,1.5,'#ff1020',2.6*e,6,1.35);this.glow(0,3.7,-5.8,3.6,'#ff0818',.4*e);this.P.uGl.value=g*d;this.P.uCA.value=.5+3*g;this.hallLight('#8fa4dc',.05*d);this.dolly(u,[.4,1.5,7.2],[.2,1.7,6.2],[0,2,0],[0,2.25,0],40,38,0,.03)}},
 // from behind, out of the tunnel
 {b:20,run(t,u){for(let i=0;i<4;i++)this.on(i,()=>{this.snd('cwstomp',.55)});this.on(.1,()=>this.snd('wave',.2));this.on(2.2,()=>this.snd('wave',.28));const z=35.4-u*5.6;this.fog.set('#03050e');this.hallLight('#7a98e8',.2,'#4a6ae0',.25);this.fans('#8aa0ff',.13,'#ff8a9a',.25);this.phones(this.lo?40:110,.9);
  for(let i=0;i<7;i++){const q=23.5+i*3,f=i===4&&S(this.t*5)>.86&&!this.calm?.45:1;for(const s of[-1,1]){this.box.add(s*6.62,3.6,q,.08,5.4,.16,'#6ab0ff',2.6*f);this.glow(s*6.4,3.6,q,1.5,'#3a80ff',.5*f,0,2.4);}}
  this.beam(0,20,0,0,0,0,.35,4.2,'#dfe8ff',1.1);this.pool(0,0,0,4,'#dfe8ff',4);this.pool(1,0,z-4,7,'#3a70ff',1.1);this.crown(0,1.1,0,.8,t*.4,'#ffc63a',.5);this.glow(0,2,0,4,'#ffc060',.5);for(let i=0;i<6;i++)this.smoke(-6+i*2.5,.5,z-5+S(i*3)*2,4.2,'#3a5aa8',.3,i*.19,.3);this.glow(0,4,14,10,'#4a68c0',.3);
  HERO.forEach((n,i)=>{const X=(i-2)*1.95,Z=z-(2-Math.abs(i-2))*1.0,p=(this.bt+(i%2)*.5)*PI,x=this.X[n+'b'];if(!x)return;x.at(X,Math.abs(S(p))*.2,Z).sq(1-.07*Math.pow(1-Math.abs(S(p)),3)).key('#5a80ff',.07,0,.4,.9).rim('#7ab4ff',2.5,-.85,.4,i%2?'#7ab4ff':'#a0c8ff',2.5,.85,.4).amb('#4060c0',.025,.72);x.g.rotation.z=.075*S(p*1+.6);x.g.rotation.y=PI*0});
  this.fitK=.72;this.dolly(sm(u)*.6+u*.4,[-1.2,.75,42.6],[0,1.9,38.2],[0,2.1,20],[0,2.5,10],50,44,.03,0)}},
 // from the front, black against the light of the gate. Then not even that
 {b:24,run(t,u){for(let i=0;i<3;i++)this.on(i,()=>this.snd('cwstomp',.6+i*.15));this.on(2.95,()=>this.snd('dlSheath',.35));this.on(3.15,()=>this.snd('heart',1));const off=t>3?1:0,k=off?Math.exp(-(t-3)*7)*.5:1,st=Math.min(t,3),z=23.2-out(st/3)*4.6;this.fog.set(off?'#010206':'#060a1a');
  this.glow(0,3.3,31,8.5,'#a8c8ff',1.3*k,0,.72);this.glow(0,3.3,30,5,'#ffffff',1.1*k,0,.6);this.box.add(0,3.3,34,13,6.6,.2,'#dfe9ff',2*k);for(let i=0;i<9;i++){const a=(i-4)*.2+.05*S(this.t*.7+i);this.beam((i-4)*1.3,4.6-(i%2)*1.5,29,(i-4)*3.9+a*5,3.6+(i%3)*2.2-(i%2)*3,8,.5,2.5,i%2?'#8ab4ff':'#dfe9ff',.36*k)}this.glow(0,3.5,28,20,'#8ab4ff',.75*k,1,.07);
  this.hallLight('#3a50a0',.12*k,'#a8c8ff',.55*k);this.pool(0,0,23,9,'#a8c8ff',4*k);for(let i=0;i<8;i++)this.smoke(-8+i*2.3,.6,19+S(i*2)*3,4.6,'#6a8ad0',.36*k,i*.17,.34);this.dust(50,0,.2,18,7,6,'#dfe9ff',1.5*k);
  HERO.forEach((n,i)=>{const X=(i-2)*1.9,Z=z-(2-Math.abs(i-2))*1.05,mv=st<2.95?1:0,p=(this.bt+(i%2)*.5)*PI,x=this.X[n];if(!x)return;x.at(X,mv?Math.abs(S(p))*.2:0,Z).sq(mv?1-.07*Math.pow(1-Math.abs(S(p)),3):1+.02*S(t*9+i)).key('#fff',0,0,0,1).rim('#cfe2ff',3.4*k+.14*off,-.75,.6,'#cfe2ff',3.4*k+.14*off,.75,.6).amb('#203060',.02*k,.94);x.g.rotation.z=mv?.075*S(p+.6):0});
  this.fitK=.8;this.dolly(out(u),[1.5,.55,9.6],[0,.95,11.2],[0,2.5,21],[0,2.15,19],37,31,-.04,0)}},
 // all of it at once
 {b:28,in(){},run(t,u){const b=this.bt,n=Math.min(4,1+Math.floor(t*2)),kick=beat(b);if(t<.02||this.was0<0)void 0;this.on(0,()=>{this.hit(1.7);this.flash(.5);this.snd('boom',.8);this.snd('slam',1);this.snd('wave',.5);for(const s of[-1,1])this.spark(60,s*11,.3,-4,15,['#fff0c0','#ffb040'],{up:1.2,g:14,l:1.3})});for(let i=1;i<4;i++)this.on(i*.5,()=>{this.hit(.6);this.snd('slam',.6);this.snd('click',1.5)});
  this.stage(b,n,kick,u*.5);this.dolly(out(t/2.2),[-3.6,1.1,15.6],[0,3.1,22.5],[1.5,3.4,-4],[0,4.3,-4],54,46,.09,0);this.P.uRad.value=.5*Math.exp(-t*5)}},
 {b:30,run(t,u,dt){const b=this.bt,kick=beat(b),x=this.T;this.on(0,()=>{this.hit(1.9);this.ink('#ff2030',.09);this.snd('dlFinal',.9);this.snd('boom',.7);this.snd('wave',.5);const w=this.two?3.6:8;for(let i=-4;i<=4;i++)this.spark(16,i*w/4,this.tY,-.4,11,['#fff6d0','#ffc040','#ff5030'],{up:.1,vz:5,l:1.2,s:.06})});
  for(const q of[0,2,4])this.on(q,()=>{for(const s of[-1,1])this.spark(this.lo?40:60,s*9,1,4,7,['#ff465f','#ffe23a','#35e0ff','#7dffa0','#bd55ff','#ffffff'],{p:1,vy:12,vx:-s*3,g:5,d:1.3,l:4.5,s:.13,e:1.5})});
  this.stage(b,4,kick,.5+u,.42);const P=this.two?[0,6.3,6.5]:[0,5.75,2.5];this.tY=P[1]+2;const s=1.06+.55*Math.exp(-t*9)+.022*kick*(t>.5),cw=this.cam.aspect,fit=this.two?clamp(cw/.56,.6,1.25):clamp(cw/1.5,.62,1);x.at(P[0],P[1]+.05*S(t*1.5)-(s-1.06)*(this.two?6:4.4)*fit,P[2],s*fit).key('#fff4e0',1.25+.4*kick,.15,.55,.8).rim('#ffe8b0',2.4,-.6,.8,'#ff3a50',1.6,.7,-.6).amb('#ffd0b0',.5);x.u.uFl.value.setScalar(7*Math.exp(-t*9));x.g.rotation.x=.06;x.g.rotation.y=.05*S(t*.7);
  this.glow(P[0],P[1]+2,P[2]-.9,9,'#ff3a28',.34+.16*kick);this.glow(P[0],P[1]+.3,P[2]+.6,12*fit,'#ffb060',.28+1.6*Math.exp(-t*5),1,.05);this.glow(0,P[1]+2,P[2]-1.4,15*fit,'#05060c',0);const sw=(t-1)%4;if(sw>0&&sw<.7)this.glow(lerp(-7,7,sw/.7)*fit*(this.two?.45:1),P[1]+2.1,P[2]+.7,2.2,'#fff6e0',1.1*S(sw/.7*PI),0,1.6);
  this.wave(0,0,0,t*12,'#ff6040',1.6*(1-t*.8));const a=-.1+.2*sm(u);this.look(S(a)*22.5+0,3+.35*u-.1*kick*(t>.5?1:0),Math.cos(a)*22.5-1.2*sm(u),0,4.35,-4,(46-1.2*kick*(t>.5?1:0))*(this.calm?1:1),.012*S(t*.8));this.P.uRad.value=.45*Math.exp(-t*5);if(t<1)this.aim(0,P[1]+2,0);this.P.uFade.value=1-sm((t-6)/1.2);this.P.uCA.value=.5+1.5*Math.exp(-t*4);void dt}}];

// ---------------------------------------------------------------- the last picture: you on this side, everybody else on that side
const ROW=[['bao',-9.6,-3.6,0],['fung1',-6.3,-5.8,0],['ucg',-3.5,-4.2,0],['darrel',0,-6.6,0],['ezach',3.4,-4.2,0],['fella',7.2,-4.8,0],['will',-12.4,-7.4,3],['mason',11,-7,2.6],['jackson',13.8,-5.6,3.4]],SWEEP=['#ff3048','#ffb640','#35e0ff','#bd55ff','#7dffa0','#ffe23a'];
RushIntro.prototype.stage=function(b,n,kick,u,dim=1){const on=i=>i<n?1:0,t=this.t,all=n/4,nar=clamp(this.cam.aspect/1.5,.55,1);this.fog.set('#070818');this.fitK=.66;this.hallLight('#a8b4e8',.2+.34*all,'#ff5a68',.5*all);this.fans('#ff8a78',.2+.5*all+.12*kick,'#8ab0ff',.35+.65*all);this.phones(this.lo?40:120,.9);this.fu.uRing.value=all*(1+.6*kick);this.fu.uRc.value.copy(C('#ff3040'));
 this.lamp.forEach(([x,y,z],i)=>{const k=on(i%4);if(!k)return;const c=SWEEP[i%6],a=t*.9+i*1.7,X=x*.25+S(a)*5.5,Z=z*.25+Math.cos(a*.8)*4.5;this.glow(x,y-.3,z,1.3,c,2.2+.8*kick);this.glow(x,y-.3,z,4.5,c,.35,1,.09);this.beam(x,y-.3,z,X,0,Z,.25,1.9,c,(.5+.2*kick)*dim)});
 // the big white ones behind them, and light that stands up out of the stage
 for(let i=0;i<4;i++){const s=i%2?1:-1,x=s*(5+(i>>1)*7);if(!on(i))continue;this.beam(x,12.5,-16,x*.25,1,10,.8,4.4,'#fff0e0',.38*dim);this.glow(x,12.5,-16,3.4,'#fff4e8',1.5);this.glow(x,12.5,-15.8,11,'#ffe0d0',.35,1,.06)}for(let i=0;i<10;i++){const a=(i+.5)*PI/10+PI,x=Math.cos(a)*16.6,z=S(a)*16.6;this.beam(x,.2,z,x*1.25,15,z*1.25,.35,1.3,i%2?'#ff3048':'#ff9a40',.5*all+.3*kick*all)}
 this.pool(0,0,-5,12,'#ffb0a0',2.2*all);this.pool(1,0,9,8,'#8ab0ff',1.5*all);this.pool(2,0,0,3.4,'#fff0d0',3.4);this.beam(0,17,0,0,0,0,.3,3.2,'#fff0d8',.5);this.crown(0,1.2+.12*S(t*2),0,.95,t*.7,'#ffc63a',.55);this.glow(0,1.9,0,3.2,'#ffc050',.5+.3*kick);
 for(let i=0;i<8;i++)this.smoke(-14+i*4,.8,-8+S(i*2.1)*2,6,i%2?'#a03040':'#50488a',.24*all,i*.13,.36);this.dust(70,0,.3,4,12,9,'#ffe0c8',1.3*all);
 ROW.forEach(([k,x,z,y],i)=>{const q=this.X[k],o=on([3,1,0,2,0,1,2,3,3][i]);if(!q)return;const c=k==='fung1'?COL.fung:COL[k],p=(b+i*.0)*PI,h=Math.abs(S(p));q.at(x*nar,y?y+.3*S(t*2.4+i):h*.32,z,k==='darrel'?1.4:1.12).sq(y?1:1-.09*Math.pow(1-h,3)).key('#fff0e4',.95*o,.2,.45,.85).rim(c,2.6*o+.25,-.8,.5,c,2.6*o+.25,.8,.5).amb('#ffc0b0',.26*o,o?0:.9);q.g.rotation.y=-x*.035;q.g.rotation.z=.045*S(p+i);if(y&&o){this.glow(x*nar,y+.1,z,1.8,c,1.1,2,.22);this.beam(x*nar,y,z,x*nar,0,z,.7,1.5,c,.6)}});
 HERO.forEach((n2,i)=>{const q=this.X[n2+'b'];if(!q)return;const p=b*PI,h=Math.abs(S(p+(i%2)*.0));q.at((i-2)*2.75*Math.max(.72,nar),h*.1,10.6-(2-Math.abs(i-2))*.8,.92).sq(1-.05*Math.pow(1-h,3)).key('#8aa8ff',.16,0,.3,.9).rim('#ffe2d0',2.5*all+.5,-.8,.55,HC[i],2.2*all+.4,.8,.5).amb('#5068b0',.1,.25);q.g.rotation.z=.03*S(p+i)});void u};

// ---------------------------------------------------------------- when it plays. Nobody else ever waits for it: it runs in the lobby, and a match that begins ends it at once
export const rushIntroMethods={
 // after the mode menu closes, and when Play is pressed alone with Boss Rush already picked. then: what comes after it. Says whether the film began
 rushIntroFirst(gm,then){if(gm!=='rush'||this.noIntro||this.profile.rzseen||this.cut||this.playing||this.inter||this.boarding||this.swT)return false;return this.playRushIntro(then)},
 playRushIntro(then){if(this.cut||this.playing||this.inter||this.boarding||this.swT)return false;const P=this.profile;
  const end=cut=>{if(!P.rzseen){P.rzseen=1;this.saveProfile()}if(then&&!cut)then()};
  try{this.cut=new RushIntro(this,{onEnd:end})}catch(e){console.error(e);this.cut=null;document.body.classList.remove('rzin');const d=document.getElementById('rzin');if(d)d.remove();return false}return true},
 rushIntroStop(){if(this.cut instanceof RushIntro)this.cut.finish(true)}
};
