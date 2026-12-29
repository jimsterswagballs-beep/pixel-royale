// v114, shots redone in v115: Grandmaster and Fella Thing as short films. Only the player who dances sees them: the picture leaves the match and shows nothing but the scene,
// with its own camera and its own finish (black and white, grain, glow, colour fringes, blur, flashes). Everybody else sees the dance in the world as before.
import * as THREE from 'three';
import {FX} from './fx.js';
import {dry} from './wetness.js';
import {hdrSupported} from './post.js';
import {keyLabel,clamp,lerp} from './data.js';
import {GB,FB,F0,FCUT} from './emote7.js';
import {FILM8} from './emote8.js';
import {film9} from './emote9.js';
import {film10,filmSurf} from './emote10.js';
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
 const U={tA:{value:null},tB:{value:null},uT:{value:0},uAs:{value:1},uSat:{value:1},uCon:{value:1},uCA:{value:.2},uRad:{value:0},uC:{value:new THREE.Vector2(.5,.5)},uGrain:{value:.06},uVig:{value:1},uFl:{value:0},uFc:{value:new THREE.Color('#fff')},uBk:{value:0},uThr:{value:0},uInv:{value:0},uBar:{value:.09},uGlow:{value:.5},uChk:{value:0},uLn:{value:0},uTint:{value:new THREE.Color(1,1,1)},uZ:{value:1},uGl:{value:0},uTile:{value:0},uRed:{value:0},uGold:{value:0},uDir:{value:new THREE.Vector2()}};
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene();qs.add(quad);quad.frustumCulled=false;const mk=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false});
 const bl=mk({t:{value:null},d:{value:new THREE.Vector2()},b:{value:1}},'varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float b;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)*.09);vec3 s=min(texture2D(t,v+d*float(i)*1.4).rgb,vec3(4.));if(b>.5)s*=smoothstep(.45,1.,max(s.r,max(s.g,s.b)));c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}');
 const fin=mk(U,`varying vec2 v;uniform sampler2D tA,tB;uniform float uT,uAs,uSat,uCon,uCA,uRad,uGrain,uVig,uFl,uBk,uThr,uInv,uBar,uGlow,uChk,uLn,uZ,uGl,uTile,uRed,uGold;uniform vec2 uC,uDir;uniform vec3 uFc,uTint;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  void main(){vec2 p=(v-uC)/uZ+uC;if(uGl>.001){float b=floor(p.y*22.);p.x+=(h(vec2(b,floor(uT*24.)))-.5)*.12*uGl*step(.55,h(vec2(b+3.,floor(uT*24.)+7.)));}if(uTile>.001){vec2 g=floor(v*vec2(uAs,1.)*7.),f=vec2(h(g+floor(uT*7.)),h(g+floor(uT*7.)+9.))-.5;p+=f*.16*uTile*step(.52,h(g+3.+floor(uT*3.)));}vec2 d=p-uC;vec3 c=vec3(0.);float ca=(.0016+.012*uCA)*uCA;
   if(uRad>.004){float w=0.,j=h(gl_FragCoord.xy+uT);for(int i=0;i<12;i++){float k=(float(i)+j)/12.*uRad*.28;vec2 q=p-d*k;float g=1.-float(i)/16.;c+=g*vec3(texture2D(tA,q+d*ca*4.).r,texture2D(tA,q).g,texture2D(tA,q-d*ca*4.).b);w+=g;}c/=w;}
   else if(dot(uDir,uDir)>1e-6){float j=h(gl_FragCoord.xy+uT);for(int i=0;i<12;i++)c+=texture2D(tA,p+uDir*((float(i)+j)/12.-.5)).rgb;c/=12.;}
   else c=vec3(texture2D(tA,p+d*ca*4.).r,texture2D(tA,p).g,texture2D(tA,p-d*ca*4.).b);
   c+=texture2D(tB,p).rgb*uGlow;c=pow(clamp(c,0.,1.),vec3(.4545));
   if(uChk>.001){vec2 g=floor((v+vec2(uT*.02,-uT*.03))*vec2(uAs,1.)*5.);float k=mod(g.x+g.y,2.);c=mix(c,mix(c*.55,1.-(1.-c)*.62,k),uChk);}
   if(uLn>.001){vec2 q=(v-uC)*vec2(uAs,1.);float a=atan(q.y,q.x)/6.2832+.5;float s=h(vec2(floor(a*150.),floor(uT*14.)));c=mix(c,vec3(s>.86?0.:1.),uLn*step(.8,s)*smoothstep(.28,.75,length(q))*.75);}
   float l=dot(c,vec3(.3,.59,.11));float rd=smoothstep(.12,.35,c.r-max(c.g,c.b));float gd=smoothstep(.38,.58,c.r-c.b)*step(c.b,c.g);c=mix(vec3(l),c,max(uSat,max(uRed*rd,uGold*gd)));c=(c-.5)*uCon+.5;c*=uTint;float th=smoothstep(.40,.46,l);c=mix(c,vec3(th),uThr);c=mix(c,1.-c,uInv);
   c*=1.-uVig*.55*smoothstep(.45,1.15,length((v-.5)*vec2(min(uAs,1.5),1.)*1.25));c+=(h(gl_FragCoord.xy*.7+fract(uT)*91.)-.5)*uGrain*2.;c=mix(c,uFc,uFl);c*=1.-uBk;
   c*=smoothstep(uBar-.001,uBar+.001,v.y)*smoothstep(uBar-.001,uBar+.001,1.-v.y);gl_FragColor=vec4(c,1.);}`);
 const r=g.renderer,type=hdrSupported(r)?THREE.HalfFloatType:THREE.UnsignedByteType,rt=(s)=>new THREE.WebGLRenderTarget(16,16,{type,samples:s,depthBuffer:true}),lo=g.settings.quality==='Low';
 return S={sc,cam,fx,hemi,key,rim,floor,stars,U,quad,qs,qc:new THREE.OrthographicCamera(-1,1,1,-1,0,1),bl,fin,A:rt(lo?0:4),B:rt(0),C:rt(0),b2:new THREE.Vector2(),bg:new THREE.Color(),V:new THREE.Vector3(),L:new THREE.Vector3()};
}
// more of the train, so the picture is full of it from edge to edge
function longTrain(P){const c=P.car;P.ext=[];const add=o=>{P.ext.push(o);return o};for(const q of[-1,1]){add(P.bay(c,q*6));for(const m of[P.far,P.near,P.glass]){const o=new THREE.Mesh(m.geometry,m.material);o.position.copy(m.position);o.position.x=q*6;c.add(o);add(o)}}add(P.fl(19,12,4.2)).position.y=.058;const ce=new THREE.Mesh(new THREE.BoxGeometry(19,.1,12),P.lit[0]);ce.position.set(0,3.52,4.2);c.add(ce);add(ce)}
// ---------------------------------------------------------------- the shots. Each sets where the camera is (x,y,z), what it looks at, the lens, the tilt and the finish
function fella(C,t,P,s){
 const b=(t-F0)/FB,h=Math.pow(1-(((b%1)+1)%1),2.6),U=S.U;if(!P.ext)longTrain(P);P.fr.visible=P.dark.visible=P.plinth.visible=P.cut.visible=false;P.car.scale.setScalar(1);U.uGlow.value=.27;U.uCA.value=.14+.22*h;U.uSat.value=1.10;U.uCon.value=1.07;U.uGrain.value=.022;U.uVig.value=.95;C.bar=.075;C.fov=36;C.shk=.004;
 const j=FCUT.filter(q=>b>=q).length-1,k0=j<0?0:FCUT[j],k1=j<0?10:FCUT[j+1]||74,q=seg(b,k0,k1),n=b-k0,sw=sin(b*PI/2),e=out(n*.8);
 if(b<10){C.bg.setRGB(.10*Math.pow(seg(b,5.5,10),1.6),0,.002);U.uFc.value.set('#ff0c0c');U.uVig.value=1.2;U.uGlow.value=.75;
  if(b<2){const a=b/2;C.at(lerp(1.7,.55,sm(a)),lerp(1.2,1.35,a),lerp(1.9,2.7,out(a)),lerp(.7,.05,sm(a)),1.35,.1);C.fov=34;C.roll=.10*(1-a)}
  else if(b<4.6){const a=seg(b,2,4.6);C.at(lerp(.5,-.4,sm(a)),1.35,lerp(3.3,3.0,a),0,1.35,0);C.roll=-.04+.08*a}
  else if(b<7){const a=seg(b,4.6,7),w=lerp(-.5,.9,sm(a));C.at(sin(w)*4.6,.75,cos(w)*4.6,0,1.6,0);C.fov=40;C.roll=-w*.06}
  else{const a=seg(b,7,10);C.at(0,lerp(1.0,1.5,a),lerp(4.8,3.0,Math.pow(a,1.7)),0,lerp(1.6,1.75,a),0);C.roll=a*.10*sin(b*PI);U.uRad.value=.8*inn(seg(b,8.6,10));U.uCA.value=.3+.9*inn(a);C.shk=.004+.03*inn(a)}
  U.uFl.value=C.fl*inn(seg(b,9.5,10))}
 else if(b<66){C.fov*=1-.020*h;const L=FCUT;void L;
  switch(j){
   case 0:C.at(lerp(-.9,.8,sm(q)),1.5,lerp(5.5,5.0,q),lerp(-.15,.15,q),1.42,-.3);U.uFc.value.set('#ff0c0c');U.uFl.value=C.fl*after(n,0,.9);break;
   case 1:C.at(lerp(-2.4,-1.5,sm(q)),1.25,lerp(3.6,4.4,sm(q)),lerp(-1.0,-.1,sm(q)),1.25,-.3);C.roll=-.03;break;
   case 2:if(n<4){C.at(lerp(.9,1.5,n/4),1.15,3.9,lerp(.7,.95,n/4),1.28,-.1);C.roll=.04}else{const a=seg(n,4,8);C.at(lerp(-1.6,-.6,sm(a)),.62,lerp(4.6,5.0,a),0,1.4,-.2);U.uDir.value.set(.16*after(n,4,.5),0)}break;
   case 3:C.at(lerp(.6,-.6,sm(q)),1.75,lerp(5.2,4.6,q),0,1.3,-.2);C.shk=.004+.03*h*(Math.floor(b)%2);break;
   case 4:C.at(0,1.35,lerp(5.1,4.4,out(q)),0,1.38,-.1);C.roll=Math.floor(b)%2?.05:-.05;break;
   case 5:if(n<4)C.at(lerp(-.4,.4,n/4),.42,5.0,0,1.55,-.2);else{const a=seg(n,4,8);C.at(lerp(1.8,-.2,sm(a)),lerp(.6,1.3,a),lerp(4.4,5.6,a),0,1.6,-.3);U.uDir.value.set(-.14*after(n,4,.5),0)}C.fov=42*(1-.02*h);C.roll=.03*sw;break;
   case 6:C.at(lerp(-.35,.35,q),1.45,lerp(4.6,3.7,sm(q)),0,1.3,-.8);U.uSat.value=.9;break;
   case 7:C.at(lerp(-1.7,-1.1,q),1.45,lerp(3.3,3.0,q),-.55,1.32,.1);C.roll=.05;U.uFl.value=C.fl*.75*((Math.floor(b)-46)%2===1?after((b%1),.0,.35):0);break;
   case 8:{if(n<1.6)C.at(lerp(-.5,.4,n/1.6),1.25,5.3,0,1.2,0);else if(n<2.6)C.at(lerp(-.7,-.95,n-1.6),1.35,2.3,-1.25,1.25,.1);else if(n<4){C.at(lerp(.7,.95,seg(n,2.6,4)),1.35,2.3,1.25,1.25,0);C.roll=.03}
    else if(n<5){const a=n-4;C.at(.2,1.0,lerp(4.7,4.1,a),.2,1.1,0);C.fov=38;C.roll=-.05;C.shk=.004+.05*after(a,.1,.35);U.uThr.value=C.calm?0:(a>.08&&a<.2?1:0);U.uInv.value=C.calm?0:(a>.14&&a<.2?1:0);U.uCA.value=.8*after(a,.08,.6);U.uDir.value.set(.10*after(a,.05,.3),0)}
    else if(n<7){const a=(n-5)/2;C.at(lerp(1.0,-1.0,sm(a)),lerp(2.3,1.0,a),5.2,0,1.25,0);C.fov=40;C.roll=.06*sin(a*TAU)}
    else{const a=n-7;C.at(-.6,lerp(1.0,1.6,sm(a)),lerp(4.8,5.7,sm(a)),-.9,lerp(1.3,1.9,sm(a)),0);C.shk=.004+.06*after(a,.62,.25);U.uRad.value=.35*after(a,.62,.3)}break}
   case 9:C.at(lerp(-.8,.8,sm(q)),1.85,lerp(5.4,4.8,q),0,1.45,-.4);C.fov=40*(1-.02*h);break;
   default:C.at(lerp(-1.3,.3,sm(q)),1.35,lerp(4.4,5.0,q),lerp(-.6,0,q),1.4,-.2);C.roll=.025*sw}
  if(j>0)U.uBk.value=after(n,0,.18);if(k1-b<.2)U.uBk.value=1;if(j>0)U.uRad.value=Math.max(U.uRad.value,.22*(1-e))}
 else if(b<72){const m=b-66;C.bg.set('#020203');C.at(0,lerp(1.0,1.9,sm(seg(m,1.5,5))),lerp(4.3,7.4,sm(seg(m,1,5))),0,lerp(.95,1.7,sm(seg(m,1.5,5))),-.3);C.fov=36*(1-.018*h);U.uCA.value=.25*h;U.uBk.value=after(b,66,.18);U.uGlow.value=.28;U.uGrain.value=.015;U.uVig.value=.4;if(b>71.8)U.uBk.value=1}
 else{const m=b-72,red=m>.6;C.bg.set(red?'#e30808':'#020203');C.at(0,1.6,5.0,0,1.6,-1);U.uGlow.value=.12;U.uVig.value=red?.3:.6;U.uCA.value=red?.3*after(m,.6,.6):.1;U.uFc.value.set('#ff3a2a');U.uFl.value=C.fl*.7*after(m,.6,.3);C.shk=.04*after(m,.6,.5);U.uBk.value=sm(seg(b,73.2,73.9))}
}
function grand(C,t,P,s){
 const b=t/GB,h=Math.pow(1-b%1,2.6),U=S.U,hero=v=>{s.pivot.visible=v};P.disc.visible=P.ring.visible=P.floor.visible=false;U.uSat.value=0;U.uCon.value=1.22;U.uGrain.value=.06;U.uVig.value=1.3;U.uCA.value=.10;U.uGlow.value=.34;C.bar=.10;C.fov=34;C.bg.set('#040407');C.fog=1;C.floor=0;C.stars=0;C.shk=.004;
 if(t<1.22){C.bg.set('#101014');C.fog=0;P.room.position.z=-2.1;P.room.scale.setScalar(1.15);const st=t<.42?0:t<.80?1:2,a=t<.42?t/.42:t<.8?(t-.42)/.38:(t-.8)/.42;if(st===0)C.at(0,1.45,lerp(5.6,5.2,a),0,1.25,0);else if(st===1)C.at(-.1,1.42,lerp(4.0,3.7,a),0,1.28,0);else C.at(lerp(.28,.22,a),1.40,lerp(2.1,1.72,a),lerp(.1,.16,a),1.28,0);
  C.floor=st<2?1:0;U.uRad.value=.55*Math.max(after(t,.42,.14),after(t,.8,.14),after(t,0,.2),inn(seg(t,1.1,1.22)));U.uThr.value=C.calm?0:(t<.13?1:0);U.uInv.value=C.calm?0:(t<.06?1:0)}
 else if(t<2.45){const a=seg(t,1.22,2.45),z=t<1.72?lerp(2.75,2.35,out(seg(t,1.22,1.72))):lerp(1.75,.82,Math.pow(seg(t,1.72,2.4),1.2));hero(false);P.table.visible=P.room.visible=false;P.eyeM.uniforms.uAx.value=1.6;P.eye.scale.set(1.7*1.6,1.7,1);P.eye.position.set(0,1.75,0);const lk=P.eyeM.uniforms.uLook.value.x;C.at(lk*.6,1.75,z,lk*.9,1.75,0);C.fov=46;C.roll=lerp(.07,-.03,a);U.uRad.value=.6*Math.max(after(t,1.22,.16),after(t,1.72,.18));U.uGlow.value=.22;U.uCon.value=1.1;U.uBk.value=sm(seg(t,2.32,2.44))}
 else if(t<4.97){C.stars=1;U.uSat.value=1.05;U.uCon.value=1.05;U.uGrain.value=.035;U.uGlow.value=.40;
  if(t<3.5){hero(false);P.sh.g.visible=false;const a=seg(t,2.45,3.5);C.at(lerp(-.35,0,a),1.6,4.4,0,1.6,.6);U.uBk.value=1-sm(seg(t,2.45,2.65));U.uRad.value=.8*inn(seg(t,3.25,3.5));U.uFl.value=C.fl*inn(seg(t,3.38,3.5))}
  else{const q=seg(t,3.5,4.95);C.at(lerp(-.45,.35,sm(q)),1.25,lerp(5.4,4.9,q),0,1.27,.3);P.words.scale.set(1.75,1.4,1);P.words.position.z=-3;U.uFl.value=C.fl*after(t,3.5,.22);U.uRad.value=Math.max(.5*after(t,3.5,.3),1.0*inn(seg(t,4.68,4.95)));U.uLn.value=.6*inn(seg(t,4.7,4.95));U.uThr.value=C.calm?0:(t>4.86?1:0)}}
 else if(t<6.1){const a=seg(t,4.97,6.1);C.fog=0;C.bg.set('#2c2c33');C.at(lerp(.35,-.25,sm(a)),lerp(1.42,1.36,a),lerp(2.55,2.2,a),0,1.36,.1);C.fov=36;C.roll=lerp(.10,-.09,sm(a));U.uChk.value=.62*sm(seg(t,5.05,5.3))*(1-sm(seg(t,5.9,6.1)));U.uTile.value=C.calm?.2:.55*Math.max(after(t,4.97,.4),bump(t,5.42,.16),bump(t,5.86,.18));U.uDir.value.set(0,.34*Math.max(after(t,4.97,.28),inn(seg(t,5.95,6.1))));U.uCA.value=.45;U.uCon.value=1.15}
 else if(t<9.45){const f=t>7.15,q=seg(t,7.15,9.45);C.fog=0;C.bg.set('#d6d4cc');U.uRed.value=1;U.uCon.value=1.28;U.uVig.value=.75;U.uGlow.value=.12;P.clock.position.set(f?.35:.25,1.75,-3.2);P.clock.scale.multiplyScalar(2.6);P.ha.forEach((o,i)=>{o.position.set(P.clock.position.x,1.75,-3.1+i*.05);o.scale.setScalar(f?1.7:1.15)});P.hub.position.set(P.clock.position.x,1.75,-2.95);
  if(!f){const a=seg(t,6.1,7.15);C.at(lerp(.55,-.25,sm(a)),1.15,lerp(4.1,3.5,a),.02,1.25,0);C.roll=lerp(.07,-.13,sm(a));U.uDir.value.set(0,.3*after(t,6.1,.22));U.uThr.value=C.calm?0:(t>7.03?1:0);U.uBk.value=t>7.1?1:0}
  else{C.at(.45*sin(t*.9),lerp(2.25,1.65,q),lerp(4.5,5.1,q),0,1.95,0);C.roll=lerp(-.42,.42,sm(q));C.fov=40;U.uDir.value.set(.05*after(t,7.15,.5),.38*after(t,7.15,.42));U.uRad.value=.10;U.uBk.value=sm(seg(t,9.22,9.43));C.shk=.012;P.fly.forEach((m,i)=>{if(i%4===0&&m.visible){m.position.z=1.7;m.position.x*=.95;m.scale.multiplyScalar(1.25)}})}}
 else if(t<11.97){const q=sm(seg(t,10.45,11.0));C.fog=0;C.at(lerp(.15,1.25,q),lerp(1.15,1.45,q),lerp(4.4,7.6,q),lerp(.45,1.15,q),lerp(1.15,1.35,q),0);C.fov=36;U.uBk.value=1-sm(seg(t,9.47,9.75));U.uRad.value=.40*sin(seg(t,10.45,11.0)*PI);if(t>11.8)U.uBk.value=sm(seg(t,11.82,11.96));C.roll=lerp(.02,-.02,q)}
 else if(t<14.25){const a=seg(t,11.97,14.25);if(t<12.85)C.at(lerp(-.25,.1,a),1.25,lerp(5.2,4.8,a*2),0,.92,.2);else C.at(lerp(-.3,.35,a),1.5,lerp(7.0,6.3,a),0,1.35,-.1);U.uFl.value=C.fl*.5*after(t,11.97,.14);U.uRad.value=.35*after(t,12.85,.25);U.uBk.value=sm(seg(t,14.08,14.24));P.back.forEach(m=>{m.position.x*=1.45;m.scale.setScalar(.95)})}
 else if(t<15.6){hero(false);const a=seg(t,14.25,15.6);C.at(lerp(.4,0,sm(a)),1.80,lerp(6.0,5.3,sm(a)),0,1.80,.1);U.uBk.value=1-sm(seg(t,14.25,14.6));U.uSat.value=0;U.uTint.value.set('#ffffff');U.uSat.value=.0;C.gold=1}
 else{const a=seg(t,15.6,17.4),c=sm(seg(t,15.7,16.5));U.uSat.value=1.18*c;U.uCon.value=1.08;U.uGrain.value=.03;C.floor=1;C.at(lerp(.15,-.1,sm(a)),lerp(1.45,1.2,a),lerp(5.0,4.7,sm(a)),.05,lerp(1.75,1.58,sm(a)),0);C.fov=42;C.roll=lerp(-.05,.03,a);U.uCA.value=.15+.2*h;U.uBk.value=sm(seg(t,18.35,18.65))}
}
const RUN={gm:grand,fella,...FILM8,rich2:film9,jacks:film10,surf:filmSurf};
export const isFilm=d=>!!(d&&RUN[d.kind]);
export const emofilmMethods={
 emoFilm(dt){
  const me=this.me,em=me&&me.emote;if(!em||!RUN[em.d.kind]||!me.alive||!me.spr||this.over||this.replay||this.settings.emoFilm===false&&!this.shopFilm||em.noFilm){if(this.emoF)this.emoFilmEnd();return false}
  try{this.emoFrame(me,em,Math.min(dt||.016,.05))}catch(e){console.error(e);em.noFilm=true;this.emoFilmEnd();return false}return true},
 emoFrame(me,em,dt){
  const F=make(this),{sc,cam,U}=F,s=me.spr,r=this.renderer,p=me.rpos;p.copy(me.pos);if(!this.emoF)this.emoFilmStart(em);
  // the dance itself, facing one fixed way, with its sparks going into the film instead of the match
  const fx=this.fx,home=s.group.parent,eye=F.V.set(p.x-sin(me.yaw)*9,p.y+1.6,p.z-cos(me.yaw)*9);this.fx=F.fx;for(const m of[s.mat,s.nmat])m.uniforms.uUse.value=0;this.tpK=1;try{this.updateSprite(me,dt,eye)}finally{this.fx=fx}F.fx.update(dt);const P=em.P5;if(!P)return;
  const pv=s.pivot.visible,yaw=s.bb.rotation.y,cx=cos(yaw),sx=sin(yaw),t=this.t-(em.mt||em.t0),C=this.emoC||(this.emoC={bg:new THREE.Color(),at(...a){this.a=a}});
  Object.assign(C,{a:[0,1.4,5,0,1.3,0],fov:38,roll:0,shk:0,bar:.1,fog:0,floor:0,stars:0,calm:!!this.settings.reduceFlash,fl:this.settings.reduceFlash?.3:1});for(const k of['uRad','uFl','uBk','uThr','uInv','uChk','uLn','uGl','uTile','uRed','uGold'])U[k].value=0;U.uDir.value.set(0,0);U.uGrain.value=.05;U.uVig.value=1;U.uFc.value.set('#ffffff');U.uTint.value.setRGB(1,1,1);
  {const q=r.getDrawingBufferSize(F.b2);C.U=U;C.as=q.x/q.y;C.raw=C.near=C.far=0}RUN[em.d.kind](C,t,P,s,em);s.name.visible=s.wg.visible=s.aura.visible=false;s.shadow.visible=C.floor>0;
  const w=(x,y,z,o)=>o.set(p.x+x*cx+z*sx,p.y+y,p.z-x*sx+z*cx),b=r.getDrawingBufferSize(F.b2),as=b.x/b.y,k=C.shk*(C.calm?.3:1),[x,y,z,lx,ly,lz]=C.a,far=C.raw?1:as<1?(C.far||(C.near?1.3:1.75)):as<1.5?1.22:1;w(lx+(x-lx)*far+sin(this.t*31)*k,Math.max(.3,(y>ly?ly+(y-ly)*far:y)+sin(this.t*37+1)*k),lz+(z-lz)*far,cam.position);w(lx,ly,lz,F.L);cam.up.set(0,1,0);cam.fov=C.fov;cam.aspect=as;cam.lookAt(F.L);cam.rotateZ(C.roll);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  sc.background.copy(C.bg);sc.fog.color.copy(C.bg);if(C.gold)C.gold=0;sc.fog.near=C.fog?6:60;sc.fog.far=C.fog?19:140;F.floor.visible=C.floor>0;F.floor.position.set(p.x,p.y+.02,p.z);F.floor.rotation.z=yaw;F.stars.visible=C.stars>0;F.stars.material.uniforms.k.value=C.stars;F.stars.position.copy(cam.position);w(3,6,6,F.key.position);w(0,1,0,F.key.target.position);w(-4,4,-5,F.rim.position);w(0,1,0,F.rim.target.position);
  // draw: the scene, its glow, the finish
  const W=Math.max(16,b.x|0),H=Math.max(16,b.y|0);if(F.w!==W||F.h!==H){F.w=W;F.h=H;F.A.setSize(W,H);F.B.setSize(W>>2,H>>2);F.C.setSize(W>>2,H>>2)}
  U.uT.value=t;U.uAs.value=as;U.uBar.value=as<1&&!C.raw&&!C.near?.2:C.bar;const ac=r.autoClear,tm=r.toneMapping,sh=r.shadowMap.enabled;r.autoClear=true;r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=false;sc.add(s.group);
  try{r.setRenderTarget(F.A);dry(()=>r.render(sc,cam));const pass=(m,to)=>{F.quad.material=m;r.setRenderTarget(to);r.render(F.qs,F.qc)},q=F.bl.uniforms;q.t.value=F.A.texture;q.b.value=1;q.d.value.set(4/W,0);pass(F.bl,F.B);q.t.value=F.B.texture;q.b.value=0;q.d.value.set(0,4/H);pass(F.bl,F.C);U.tA.value=F.A.texture;U.tB.value=F.C.texture;pass(F.fin,null)}
  finally{r.setRenderTarget(null);r.autoClear=ac;r.toneMapping=tm;r.shadowMap.enabled=sh;if(home)home.add(s.group);s.pivot.visible=pv}
  this.audio.listener=this.audio.listener},
 emoFilmStart(em){
  this.emoF=em;this.filmOn(true);const el=document.createElement('div'),touch=this.app.mobile||this.shopFilm;el.id='emoHint';el.textContent=this.app.mobile?'Tap to stop':this.shopFilm?'Click to stop':`${keyLabel(this.input.binds.emote)} to stop`;el.style.cssText='position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:70;font:600 14px var(--ui,system-ui);color:#fff;opacity:.85;pointer-events:none;transition:opacity .8s';document.body.appendChild(el);setTimeout(()=>{el.style.opacity=0},3200);
  // keys and taps do not reach the match during a film, so stopping has its own listener
  const t0=performance.now(),stop=()=>{if(performance.now()-t0>500&&this.me&&this.me.emote)this.requestEmote(this.me,false)},kd=e=>{if(e.code===this.input.binds.emote||e.code==='Escape'){e.preventDefault();e.stopPropagation();stop()}},pd=()=>{if(touch)stop()};addEventListener('keydown',kd,true);addEventListener('pointerdown',pd,true);this.emoOff=()=>{removeEventListener('keydown',kd,true);removeEventListener('pointerdown',pd,true);el.remove()}},
 emoFilmEnd(){this.emoF=null;this.filmOn(false);this.tpK=0;if(this.emoOff){this.emoOff();this.emoOff=null}}
};
