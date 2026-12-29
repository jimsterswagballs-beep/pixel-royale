// v114: Grandmaster and Fella Thing as short films. Only the player who dances sees them: the picture leaves the match and shows nothing but the scene,
// with its own camera and its own finish (black and white, grain, glow, colour fringes, blur, flashes). Everybody else sees the dance in the world as before.
import * as THREE from 'three';
import {FX} from './fx.js';
import {dry} from './wetness.js';
import {hdrSupported} from './post.js';
import {keyLabel,clamp,lerp} from './data.js';
import {GB,FB,F0} from './emote6.js';
const TAU=Math.PI*2,PI=Math.PI,sin=Math.sin,cos=Math.cos,R=Math.random,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},seg=(t,a,b)=>clamp((t-a)/(b-a),0,1),out=x=>1-Math.pow(1-clamp(x,0,1),3),inn=x=>Math.pow(clamp(x,0,1),3),bump=(t,a,w)=>Math.max(0,1-Math.abs(t-a)/w),after=(t,a,w)=>t<a?0:Math.max(0,1-(t-a)/w);
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
let S=null;
function make(g){
 if(S)return S;const sc=new THREE.Scene();sc.background=new THREE.Color('#050508');sc.fog=new THREE.Fog('#050508',9,26);
 const hemi=new THREE.HemisphereLight('#f4f6ff','#5a5a70',2.1);sc.add(hemi);const key=new THREE.DirectionalLight('#fff2dc',2.2);sc.add(key,key.target);const rim=new THREE.DirectionalLight('#a8c0ff',1.6);sc.add(rim,rim.target);
 const fx=new FX(sc);fx.amb.visible=false;const cam=new THREE.PerspectiveCamera(40,1,.05,120);cam.layers.enableAll();fx.cam=cam;
 // the chess floor that runs off into the dark, and the stars
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<4;i++){x.fillStyle=(i+(i>>1))%2?'#14151d':'#e6e6e1';x.fillRect((i%2)*64,(i>>1)*64,64,64)}const ct=new THREE.CanvasTexture(c);ct.colorSpace=THREE.SRGBColorSpace;ct.wrapS=ct.wrapT=THREE.RepeatWrapping;ct.repeat.set(40,40);ct.anisotropy=8;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(56,56),new THREE.MeshLambertMaterial({map:ct,emissive:'#1c1c24'}));floor.rotation.x=-PI/2;sc.add(floor);
 const n=700,p=new Float32Array(n*3),q=new Float32Array(n);for(let i=0;i<n;i++){const a=R()*TAU,u=R()*2-1,r=Math.sqrt(1-u*u);p[i*3]=cos(a)*r*48;p[i*3+1]=u*48;p[i*3+2]=sin(a)*r*48;q[i]=1+R()*3}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(p,3));sg.setAttribute('s',new THREE.BufferAttribute(q,1));
 const stars=new THREE.Points(sg,new THREE.ShaderMaterial({uniforms:{k:{value:1}},vertexShader:'attribute float s;varying float w;void main(){w=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s*1.5;}',fragmentShader:'varying float w;uniform float k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.),k*smoothstep(.5,.1,d)*(.35+.2*w));}',transparent:true,depthWrite:false}));stars.frustumCulled=false;sc.add(stars);
 const U={tA:{value:null},tB:{value:null},uT:{value:0},uAs:{value:1},uSat:{value:1},uCon:{value:1},uCA:{value:.2},uRad:{value:0},uC:{value:new THREE.Vector2(.5,.5)},uGrain:{value:.06},uVig:{value:1},uFl:{value:0},uFc:{value:new THREE.Color('#fff')},uBk:{value:0},uThr:{value:0},uInv:{value:0},uBar:{value:.09},uGlow:{value:.5},uChk:{value:0},uLn:{value:0},uTint:{value:new THREE.Color(1,1,1)},uZ:{value:1},uGl:{value:0}};
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene();qs.add(quad);quad.frustumCulled=false;const mk=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false});
 const bl=mk({t:{value:null},d:{value:new THREE.Vector2()},b:{value:1}},'varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float b;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)*.09);vec3 s=min(texture2D(t,v+d*float(i)*1.4).rgb,vec3(4.));if(b>.5)s*=smoothstep(.45,1.,max(s.r,max(s.g,s.b)));c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}');
 const fin=mk(U,`varying vec2 v;uniform sampler2D tA,tB;uniform float uT,uAs,uSat,uCon,uCA,uRad,uGrain,uVig,uFl,uBk,uThr,uInv,uBar,uGlow,uChk,uLn,uZ,uGl;uniform vec2 uC;uniform vec3 uFc,uTint;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  void main(){vec2 p=(v-uC)/uZ+uC;if(uGl>.001){float b=floor(p.y*22.);p.x+=(h(vec2(b,floor(uT*24.)))-.5)*.12*uGl*step(.55,h(vec2(b+3.,floor(uT*24.)+7.)));}vec2 d=p-uC;vec3 c=vec3(0.);float ca=(.0016+.012*uCA)*uCA;
   if(uRad>.004){float w=0.,j=h(gl_FragCoord.xy+uT);for(int i=0;i<12;i++){float k=(float(i)+j)/12.*uRad*.28;vec2 q=p-d*k;float g=1.-float(i)/16.;c+=g*vec3(texture2D(tA,q+d*ca*4.).r,texture2D(tA,q).g,texture2D(tA,q-d*ca*4.).b);w+=g;}c/=w;}
   else c=vec3(texture2D(tA,p+d*ca*4.).r,texture2D(tA,p).g,texture2D(tA,p-d*ca*4.).b);
   c+=texture2D(tB,p).rgb*uGlow;c=pow(clamp(c,0.,1.),vec3(.4545));
   if(uChk>.001){vec2 g=floor((v+vec2(uT*.02,-uT*.03))*vec2(uAs,1.)*5.);float k=mod(g.x+g.y,2.);c=mix(c,mix(c*.55,1.-(1.-c)*.62,k),uChk);}
   if(uLn>.001){vec2 q=(v-uC)*vec2(uAs,1.);float a=atan(q.y,q.x)/6.2832+.5;float s=h(vec2(floor(a*150.),floor(uT*14.)));c=mix(c,vec3(s>.86?0.:1.),uLn*step(.8,s)*smoothstep(.28,.75,length(q))*.75);}
   float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);c=(c-.5)*uCon+.5;c*=uTint;float th=smoothstep(.40,.46,l);c=mix(c,vec3(th),uThr);c=mix(c,1.-c,uInv);
   c*=1.-uVig*.55*smoothstep(.45,1.15,length((v-.5)*vec2(min(uAs,1.5),1.)*1.25));c+=(h(gl_FragCoord.xy*.7+fract(uT)*91.)-.5)*uGrain*2.;c=mix(c,uFc,uFl);c*=1.-uBk;
   c*=smoothstep(uBar-.001,uBar+.001,v.y)*smoothstep(uBar-.001,uBar+.001,1.-v.y);gl_FragColor=vec4(c,1.);}`);
 const r=g.renderer,type=hdrSupported(r)?THREE.HalfFloatType:THREE.UnsignedByteType,rt=(s)=>new THREE.WebGLRenderTarget(16,16,{type,samples:s,depthBuffer:true}),lo=g.settings.quality==='Low';
 return S={sc,cam,fx,hemi,key,rim,floor,stars,U,quad,qs,qc:new THREE.OrthographicCamera(-1,1,1,-1,0,1),bl,fin,A:rt(lo?0:4),B:rt(0),C:rt(0),b2:new THREE.Vector2(),bg:new THREE.Color(),V:new THREE.Vector3(),L:new THREE.Vector3()};
}
// more of the train, so the picture is full of it from edge to edge
function longTrain(P){const g=P.ext=new THREE.Group(),L=(c,e)=>new THREE.MeshLambertMaterial({color:c,emissive:e}),gy=L('#a29bab','#4a4552'),pu=L('#7a5cc0','#33225c'),dk=L('#5a4a46','#1c1512'),ce=L('#a59dab','#6a6470'),put=(x,y,z,m,px,py,pz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(x,y,z),m);o.position.set(px,py,pz);g.add(o);return o};P.ev=[];
 put(17,.1,12,dk,0,-.01,4.1);for(let i=0;i<11;i++)put(17,.02,.03,L('#221d22','#000'),0,.045,1.2+i*.33);put(17,.1,12,ce,0,3.5,4.1);for(const q of[-1,1]){const x=q*5.75;put(5.5,.78,.12,gy,x,.42,-1.75);put(5.5,.62,.12,gy,x,3.14,-1.75);for(const o of[-2.35,0,2.4])put(o?.8:.2,1.95,.12,gy,x+o,1.86,-1.75);put(5.5,.1,.2,pu,x,2.82,-1.68);put(5.5,.1,.2,pu,x,.82,-1.68);put(5.2,.2,.62,pu,x,.55,-1.36);put(5.2,.62,.14,pu,x,.95,-1.62);const m=new THREE.Mesh(new THREE.PlaneGeometry(5.2,1.95),new THREE.MeshBasicMaterial());m.position.set(x,1.86,-1.83);g.add(m);P.ev.push(m);put(.05,3.4,.05,L('#d8dce4','#44464e'),q*3.6,1.75,-.9)}
 P.car.add(g)}
// ---------------------------------------------------------------- the shots. Each sets where the camera is (x,y,z), what it looks at, the lens, the tilt and the finish
function fella(C,t,P,s){
 const b=(t-F0)/FB,h=Math.pow(1-(((b%1)+1)%1),2.6),U=S.U;if(!P.ext)longTrain(P);P.ext.visible=true;P.fr.visible=P.back.visible=P.cut.visible=false;P.car.children[0].visible=true;U.uGlow.value=.38;U.uCA.value=.18+.35*h;U.uSat.value=1.12;U.uCon.value=1.06;C.bar=.085;C.fov=38;C.floor=0;C.stars=0;
 const v=P.view.find(m=>m.visible);if(v)for(const m of P.ev)if(m.material.map!==v.material.map){m.material.map=v.material.map;m.material.needsUpdate=true}
 const cut0=[10,14,18,26,30,34,42,46,50,58,62,66],j=cut0.filter(q=>b>=q).length-1,k0=j<0?0:cut0[j],k1=j<0?10:cut0[j+1]||74,q=seg(b,k0,k1),e=out((b-k0)*.9),n=b-k0,sw=sin(b*PI/2);
 if(b<10){C.bg.setRGB(.012+.09*seg(b,6,10)*(.4+.6*h),0,.004);C.fog=0;
  if(b<2.6){const a=b/2.6;C.at(lerp(-1.6,-.5,sm(a)),lerp(.7,1.15,a),lerp(3.4,2.3,out(a)),0,1.15,0);C.fov=36;C.roll=.16*(1-a)}
  else if(b<5){const a=lerp(-.75,.75,sm(seg(b,2.6,5)));C.at(sin(a)*3.6,.55,cos(a)*3.6,0,1.15,0);C.roll=-a*.12}
  else if(b<7.6){const a=seg(b,5,7.6);C.at(.2,lerp(2.9,2.1,a),lerp(4.4,3.3,a),0,1.35,0);C.fov=38}
  else{const a=inn(seg(b,7.6,10));C.at(0,1.2,lerp(4.6,1.75,a),0,1.25,0);C.roll=a*.25*sin(b*PI);U.uRad.value=.9*a;U.uLn.value=.5*a;U.uCA.value=.4+.8*a}
  U.uFc.value.set('#ff1010');U.uFl.value=C.fl*Math.max(after(t,F0+.02,.16)*.8,inn(seg(b,9.4,10)));U.uVig.value=1.3}
 else if(b<66){C.fog=0;C.bg.set('#857e8e');U.uGrain.value=.03;const z=1-.028*h;C.fov*=z;C.shk=.004;
  switch(j){
   case 0:C.at(lerp(-1.5,1.3,sm(q)),1.35,5.1,lerp(-.35,.3,q),1.35,0);U.uFc.value.set('#ff1010');U.uFl.value=C.fl*after(b,10,1.1);break;
   case 1:C.at(lerp(.5,.15,q),.5,lerp(4.7,3.7,q),0,1.25,0);C.roll=.07;break;
   case 2:if(n<4){C.at(lerp(-2.6,-2,q),1.5,3.9,-.1,1.2,-.1);C.roll=-.05}else{C.at(lerp(1.2,2.7,seg(n,4,8)),1.3,4.1,.15,1.2,-.1);C.roll=.06;U.uRad.value=.5*after(n,4,.6)}break;
   case 3:C.at(0,1.9,lerp(5.4,4.2,sm(q)),0,1.25,0);C.roll=.03*sin(b);break;
   case 4:C.at(lerp(-.9,-.3,q),.95,4.0,.2,1.25,0);C.roll=-.1+.05*sw;break;
   case 5:{const u=.5+.5*Math.abs(sin(b*PI/2));C.at(sw*.35,.35,lerp(4.1,3.5,q),0,1.05+.3*u,0);C.fov=46*z;C.roll=sw*.05;break}
   case 6:C.at(1.6,1.2,lerp(4.6,3.9,q),-.1,1.25,0);C.roll=.13;break;
   case 7:C.at(lerp(-1.4,-1,q),1.35,lerp(3.8,3.2,q),-.7,1.2,0);C.fov=36*z;C.roll=-.06;break;
   case 8:{const c=n%2,hit=after(c,1,.45)*(n<6?1:0);if(n<2)C.at(-2.9,1.1,3.6,.1,1.15,0);else if(n<4)C.at(2.5,1.0,3.3,-.2,1.2,0);else if(n<6)C.at(-.2,.4,4.0,-.05,1.25,0);else{C.at(0,.6,4.6,.5,1.7,0);U.uRad.value=.35*sin(seg(n,6,7.6)*PI);U.uLn.value=.3*sin(seg(n,6,7.6)*PI)}
    C.fov=lerp(40,33,seg(c,.5,1));C.roll=(n<2||n>=4?-.1:.1);C.shk=.004+.07*hit;U.uThr.value=C.calm?0:(c>1&&c<1.13&&n<6?1:0);U.uInv.value=C.calm?0:(c>1.06&&c<1.13&&n<6?1:0);U.uCA.value+=hit;U.uRad.value=Math.max(U.uRad.value,.5*hit);break}
   case 9:C.at(lerp(1.4,-1.1,sm(q)),1.4,4.5,0,1.25,0);break;
   default:C.at(sin(q*PI*2)*1.2,1.0+.5*q,lerp(4.4,3.6,q),0,1.25,0);C.roll=sin(q*PI*2)*.16}
  if(j>0){U.uBk.value=Math.max(after(b,k0,.16),0);U.uRad.value=Math.max(U.uRad.value,.45*(1-e))}if(k1-b<.16)U.uBk.value=1}
 else if(b<72){const m=b-66;C.bg.set('#060608');const f=Math.floor(m);C.at(0,lerp(1.2,1.75,sm(m/5)),lerp(3.4,6.3,clamp((f+out((m%1)*2.2))/6,0,1)),0,lerp(1.1,1.4,sm(m/5)),0);C.roll=(f%2?-.05:.05);U.uCA.value=.5*h;U.uBk.value=after(b,66,.16);U.uGlow.value=.55;C.fov=40*(1-.03*h);if(m>5.6)U.uRad.value=seg(m,5.6,6)*.9}
 else{const m=b-72;C.bg.set('#e30b0b');C.at(0,1.7,lerp(7.4,5.3,out(m*.8)),0,1.72,-1);C.roll=.12*(1-out(m));C.shk=.05*after(m,0,.8);U.uThr.value=0;U.uGlow.value=.2;U.uVig.value=.5;U.uFc.value.set('#ffffff');U.uFl.value=C.fl*after(m,0,.35);U.uCA.value=.7*after(m,0,1);U.uBk.value=sm(seg(b,73.1,73.9))}
}
function grand(C,t,P,s,em){
 const b=t/GB,h=Math.pow(1-b%1,2.6),U=S.U;P.disc.visible=P.edge.visible=P.floor.visible=false;P.L.length;U.uSat.value=0;U.uCon.value=1.2;U.uGrain.value=.075;U.uVig.value=1.35;U.uCA.value=.12;U.uGlow.value=.34;C.bar=.115;C.fov=36;C.bg.set('#050508');C.fog=1;C.floor=1;C.stars=.0;C.shk=.005;
 if(t<1.05){const a=t/1.05;if(t<.62)C.at(lerp(.35,.15,a),1.35,lerp(5.4,4.1,out(a*1.6)),0,1.05,0);else C.at(.25,1.3,2.35-.35*seg(t,.62,1.05),0,1.18,0);U.uRad.value=.5*after(t,.62,.18);U.uThr.value=C.calm?0:(t<.1?1:0);U.uFl.value=C.fl*after(t,0,.1)*.6}
 else if(t<2.45){const a=seg(t,1.05,2.45);C.floor=0;P.eye.position.set(0,2.72,.9);P.table.visible=false;for(const q of P.lid)for(const o of q.children)o.visible=false;C.at(.12*sin(t*2),2.72,lerp(3.9,1.62,inn(seg(t,1.2,2.4))*.8+a*.2),0,2.72,.9);C.fov=34;C.roll=lerp(.12,-.05,a);U.uRad.value=.8*inn(seg(t,1.95,2.4));U.uBk.value=sm(seg(t,2.28,2.43));s.pivot.visible=false}
 else if(t<4.95){C.floor=0;C.stars=1;U.uSat.value=1.1;U.uCon.value=1.05;P.earth.scale.multiplyScalar(1.15);U.uBk.value=1-sm(seg(t,2.45,2.62));const a=seg(t,2.45,3.5);
  if(t<3.5){{const o=P.earth.position;C.at(o.x*.55+.2,1.5+(o.y-1.35)*.5,lerp(3.0,3.9,a),o.x*.8,o.y,.9)};s.pivot.visible=false}
  else{const q=seg(t,3.5,4.95);C.at(lerp(-.6,.5,sm(q)),1.35,lerp(4.7,4.1,q),0,1.42,.3);P.words.scale.set(1.9,1.5,1);P.words.position.z=-3;U.uRad.value=Math.max(.55*after(t,3.5,.22),inn(seg(t,4.72,4.95)));U.uLn.value=.55*inn(seg(t,4.7,4.95));U.uFl.value=C.fl*inn(seg(t,4.82,4.95))}}
 else if(t<6.1){const a=seg(t,4.95,6.1);C.floor=0;C.at(lerp(-.5,.45,a),1.4,lerp(3.0,2.6,a),0,1.45,0);C.fov=38;C.roll=lerp(-.16,.1,a);C.shk=.02;U.uChk.value=.75*sm(seg(t,4.95,5.2))*(1-sm(seg(t,5.85,6.1)));U.uFl.value=C.fl*after(t,4.95,.2);U.uRad.value=Math.max(.7*after(t,4.95,.3),.8*inn(seg(t,5.85,6.1)));U.uCA.value=.5;U.uGl.value=C.calm?0:.7*bump(t,5.45,.12)}
 else if(t<9.45){const f=t>7.15,q=seg(t,7.15,9.45);C.floor=0;C.fog=0;C.bg.set('#c9c7c0');P.clock.scale.multiplyScalar(1.9);P.clock.position.set(0,1.75,-3.4);U.uCon.value=1.3;U.uVig.value=.8;
  if(!f){const a=seg(t,6.1,7.15);C.at(lerp(.9,.35,a),.75,lerp(3.9,3.3,a),0,1.3,0);C.roll=lerp(.1,-.08,a);U.uRad.value=.5*after(t,6.1,.25);if(!C.calm&&t>7.02)U.uThr.value=1}
  else{C.at(.5*sin(t*1.1),lerp(2.6,1.5,q),lerp(4.3,5.0,q),0,1.95,0);C.roll=lerp(-.5,.65,sm(q));C.fov=40;U.uRad.value=Math.max(.8*after(t,7.15,.35),.10,.9*inn(seg(t,9.15,9.45)));U.uLn.value=.4*after(t,7.15,.6);U.uBk.value=sm(seg(t,9.25,9.44));if(!C.calm&&t<7.24)U.uInv.value=1}}
 else if(t<11.95){const q=sm(seg(t,10.25,10.95));C.stars=.5;C.at(lerp(-1.9,.25,q),lerp(1.75,1.55,q),lerp(2.3,6.0,q),lerp(-1.2,.2,q),lerp(1.65,1.75,q),0);C.fov=38;C.roll=lerp(.06,0,q);U.uBk.value=1-sm(seg(t,9.45,9.7));U.uRad.value=.45*sin(seg(t,10.25,10.95)*PI);if(t>11.1){const a=seg(t,11.1,11.95);C.at(lerp(.4,.65,a),2.9,lerp(3.4,2.9,a),1.0,3.0,-.3);C.roll=-.08;U.uRad.value=.4*after(t,11.1,.2)}}
 else if(t<14.25){const a=seg(t,11.95,14.25);C.at(lerp(-.35,.3,a),1.15,lerp(4.7,3.7,sm(a)),0,1.25,-.1);if(t>12.7){C.at(lerp(-.3,.3,a),1.45,lerp(6.2,5.4,a),0,1.6,-.2)}U.uFl.value=C.fl*.7*after(t,11.95,.16);U.uRad.value=.4*after(t,12.7,.2);U.uBk.value=sm(seg(t,14.05,14.24))}
 else if(t<15.6){const a=seg(t,14.25,15.6);C.floor=0;C.at(lerp(.55,0,sm(a)),1.75,lerp(4.6,3.5,sm(a)),0,1.75,.2);C.roll=.03;U.uBk.value=1-sm(seg(t,14.25,14.6));U.uFl.value=C.fl*inn(seg(t,15.4,15.6))}
 else{const a=seg(t,15.6,17.6),col=sm(seg(t,15.6,16.3));U.uSat.value=1.2*col;U.uCon.value=1.08;U.uGrain.value=.05;U.uFl.value=C.fl*after(t,15.6,.45);C.stars=.6;C.at(lerp(.2,-.15,sm(a)),lerp(.8,1.0,a),lerp(4.4,4.0,sm(a)),.12,1.3,0);C.fov=46;C.roll=lerp(-.06,.04,a);U.uCA.value=.25+.3*h;U.uRad.value=.5*after(t,15.6,.35);
  P.fall.position.set(2.35,.06,-.7);C.shk=.005+.05*after(t,18.05,.25);U.uBk.value=sm(seg(t,18.35,18.65))}
}
const RUN={gm:grand,fella};
export const emofilmMethods={
 emoFilm(dt){
  const me=this.me,em=me&&me.emote;if(!em||!RUN[em.d.kind]||!me.alive||!me.spr||this.over||this.replay||this.settings.emoFilm===false||em.noFilm){if(this.emoF)this.emoFilmEnd();return false}
  try{this.emoFrame(me,em,Math.min(dt||.016,.05))}catch(e){console.error(e);em.noFilm=true;this.emoFilmEnd();return false}return true},
 emoFrame(me,em,dt){
  const F=make(this),{sc,cam,U}=F,s=me.spr,r=this.renderer,p=me.rpos;p.copy(me.pos);if(!this.emoF)this.emoFilmStart(em);
  // the dance itself, facing one fixed way, with its sparks going into the film instead of the match
  const fx=this.fx,home=s.group.parent,eye=F.V.set(p.x-sin(me.yaw)*9,p.y+1.6,p.z-cos(me.yaw)*9);this.fx=F.fx;for(const m of[s.mat,s.nmat])m.uniforms.uUse.value=0;this.tpK=1;try{this.updateSprite(me,dt,eye)}finally{this.fx=fx}F.fx.update(dt);const P=em.P5;if(!P)return;
  const pv=s.pivot.visible,yaw=s.bb.rotation.y,cx=cos(yaw),sx=sin(yaw),t=this.t-(em.mt||em.t0),C=this.emoC||(this.emoC={bg:new THREE.Color(),at(...a){this.a=a}});
  Object.assign(C,{a:[0,1.4,5,0,1.3,0],fov:38,roll:0,shk:0,bar:.1,fog:0,floor:0,stars:0,calm:!!this.settings.reduceFlash,fl:this.settings.reduceFlash?.3:1});for(const k of['uRad','uFl','uBk','uThr','uInv','uChk','uLn','uGl'])U[k].value=0;U.uGrain.value=.05;U.uVig.value=1;U.uFc.value.set('#ffffff');U.uTint.value.setRGB(1,1,1);
  RUN[em.d.kind](C,t,P,s,em);s.name.visible=s.wg.visible=s.aura.visible=false;s.shadow.visible=C.floor>0;
  const w=(x,y,z,o)=>o.set(p.x+x*cx+z*sx,p.y+y,p.z-x*sx+z*cx),b=r.getDrawingBufferSize(F.b2),as=b.x/b.y,k=C.shk*(C.calm?.3:1),[x,y,z,lx,ly,lz]=C.a,far=as<1?1.75:as<1.5?1.22:1;w(lx+(x-lx)*far+sin(this.t*31)*k,Math.max(.3,(y>ly?ly+(y-ly)*far:y)+sin(this.t*37+1)*k),lz+(z-lz)*far,cam.position);w(lx,ly,lz,F.L);cam.up.set(0,1,0);cam.fov=C.fov;cam.aspect=as;cam.lookAt(F.L);cam.rotateZ(C.roll);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  sc.background.copy(C.bg);sc.fog.color.copy(C.bg);sc.fog.near=C.fog?6:60;sc.fog.far=C.fog?19:140;F.floor.visible=C.floor>0;F.floor.position.set(p.x,p.y+.02,p.z);F.floor.rotation.z=yaw;F.stars.visible=C.stars>0;F.stars.material.uniforms.k.value=C.stars;F.stars.position.copy(cam.position);w(3,6,6,F.key.position);w(0,1,0,F.key.target.position);w(-4,4,-5,F.rim.position);w(0,1,0,F.rim.target.position);
  // draw: the scene, its glow, the finish
  const W=Math.max(16,b.x|0),H=Math.max(16,b.y|0);if(F.w!==W||F.h!==H){F.w=W;F.h=H;F.A.setSize(W,H);F.B.setSize(W>>2,H>>2);F.C.setSize(W>>2,H>>2)}
  U.uT.value=t;U.uAs.value=as;U.uBar.value=as<1?.2:C.bar;const ac=r.autoClear,tm=r.toneMapping,sh=r.shadowMap.enabled;r.autoClear=true;r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=false;sc.add(s.group);
  try{r.setRenderTarget(F.A);dry(()=>r.render(sc,cam));const pass=(m,to)=>{F.quad.material=m;r.setRenderTarget(to);r.render(F.qs,F.qc)},q=F.bl.uniforms;q.t.value=F.A.texture;q.b.value=1;q.d.value.set(4/W,0);pass(F.bl,F.B);q.t.value=F.B.texture;q.b.value=0;q.d.value.set(0,4/H);pass(F.bl,F.C);U.tA.value=F.A.texture;U.tB.value=F.C.texture;pass(F.fin,null)}
  finally{r.setRenderTarget(null);r.autoClear=ac;r.toneMapping=tm;r.shadowMap.enabled=sh;if(home)home.add(s.group);s.pivot.visible=pv}
  this.audio.listener=this.audio.listener},
 emoFilmStart(em){
  this.emoF=em;this.filmOn(true);const el=document.createElement('div'),touch=this.app.mobile;el.id='emoHint';el.textContent=touch?'Tap to stop':`${keyLabel(this.input.binds.emote)} to stop`;el.style.cssText='position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:70;font:600 14px var(--ui,system-ui);color:#fff;opacity:.85;pointer-events:none;transition:opacity .8s';document.body.appendChild(el);setTimeout(()=>{el.style.opacity=0},3200);
  // keys and taps do not reach the match during a film, so stopping has its own listener
  const t0=performance.now(),stop=()=>{if(performance.now()-t0>500&&this.me&&this.me.emote)this.requestEmote(this.me,false)},kd=e=>{if(e.code===this.input.binds.emote||e.code==='Escape'){e.preventDefault();e.stopPropagation();stop()}},pd=()=>{if(touch)stop()};addEventListener('keydown',kd,true);addEventListener('pointerdown',pd,true);this.emoOff=()=>{removeEventListener('keydown',kd,true);removeEventListener('pointerdown',pd,true);el.remove()}},
 emoFilmEnd(){this.emoF=null;this.filmOn(false);this.tpK=0;if(this.emoOff){this.emoOff();this.emoOff=null}}
};
