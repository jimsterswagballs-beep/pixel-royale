// "Dead Air": five more. Original designs, modelled in code like the others.
//  child      the Tall Child: stands in corners with its face to the wall. Its coat was let out three times, and it is buttoned up at the back, over its whole head. It comes backwards
//  crawler    a clothes rack that folds itself out over the ceiling. What you see first is the wallpaper it has pulled loose
//  caller     a tent that fell down in the grass, and a glove on a stick that waves at you
//  passenger  one headrest too many on the back seat
//  clinger    not in the world at all: it holds on to your screen
import * as THREE from 'three';
import {TAU,V,lerp,clamp,hash,vn,WET,BLACK,paint,at,tube,grid,mesh,tooth,hand,ik,tone,look,glow,keep,part,halo,blob,P3,foot,sm,ramp,to} from './monsters.js';
const R=Math.random,S=(r,a=16,b=12)=>new THREE.SphereGeometry(r,a,b),B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),limb=(r0,r1,col,n=14,m=8)=>paint(tube([V(0,0,0),V(.012,-.33,.008),V(-.012,-.66,0),V(0,-1,0)],u=>lerp(r0,r1,u)*(1+.3*Math.exp(-Math.pow((u-.05)*6,2))+.22*Math.exp(-Math.pow((u-.97)*9,2))),{n,m}),col);
const skinOf=(r,g,b,k=.10)=>(x,y,z)=>{const n=vn(x*7,y*7,z*7),v=Math.pow(1-Math.abs(vn(x*9+5,y*8,z*9)*2-1),8);return[r+k*n-.10*v,g+k*.8*n-.12*v,b+k*.8*n-.06*v]};
// a picture on a canvas from opts.art, or a plain colour when there is none
const pic=(a,n,c,...q)=>{let t=null;if(a&&a[n])try{t=new THREE.CanvasTexture(a[n](...q));t.colorSpace=THREE.SRGBColorSpace}catch(e){t=null}return new THREE.MeshBasicMaterial(t?{map:t,fog:false}:{color:c,fog:false})};

// ================================================================ the Tall Child
function child(o={}){
 const root=new THREE.Group(),turn=new THREE.Group(),body=new THREE.Group();root.add(turn);turn.add(body);const mat=look('matte'),C1=tone('#3c3c4a',1.4,.22,2.5),C2=tone('#554a4e',1.4,.22,2.5),C3=tone('#39463f',1.4,.22,2.5),knit=tone('#6a5648',1.4,.2,4),dark=tone('#0c0a0a',1.4,.2),th=tone('#a89c80',1.4,.1),band=(y,a,b)=>y<a?C3:y<b?C2:C1;
 // a school coat, with a strip of other cloth sewn on each time the child had grown. It fastens at the back (-z)
 body.add(part('child.coat',()=>{const pr=new THREE.SplineCurve([[.46,.98],[.41,1.18],[.35,1.42],[.27,1.70],[.215,1.92],[.20,2.04],[.13,2.13],[.085,2.17]].map(q=>new THREE.Vector2(...q))),rr=(y)=>{let a=0,b=1;for(let i=0;i<14;i++){const m=(a+b)/2;pr.getPoint(m).y<y?a=m:b=m}return pr.getPoint(a).x},f=(x,y,z)=>band(y,1.21,1.47)(x,y,z);f.mt=1.4;
  const L=[paint(grid(22,28,(u,v)=>{const q=pr.getPoint(u),a=v*TAU,y=q.y,st=(y<1.21?.016:0)+(y<1.47?.014:0),k=1+.11*Math.cos(a*7)*clamp((1.75-y)/.7,0,1);return[Math.cos(a)*(q.x+st)*k,y+(u===0?.02*Math.cos(a*7):0),Math.sin(a)*(q.x+st)*k*.80]}),f)];
  for(const y of[1.21,1.47]){const r=rr(y)+.022;for(let i=0;i<22;i++){const a=i/22*TAU,k=1+.11*Math.cos(a*7)*clamp((1.75-y)/.7,0,1);L.push(paint(at(B(.05,.010,.008),Math.cos(a)*r*k,y+.022,Math.sin(a)*r*k*.80,0,Math.PI/2-a,0),th))}}
  for(let i=0;i<7;i++){const y=1.10+i*.145,r=rr(y)+(y<1.47?.02:0);L.push(paint(at(new THREE.CylinderGeometry(.026,.026,.016,8),0,y,-(r+.10*clamp((1.75-y)/.7,0,1)*r*Math.cos(Math.PI*1.5*7))*.80-.022,Math.PI/2),'#8a7c62',2))}
  L.push(paint(grid(12,1,(u,v)=>{const y=1.02+u*1.10;return[(v-.5)*.075+.02,y,-rr(y)*.80-.022]}),C1),paint(at(new THREE.TorusGeometry(.115,.034,5,16),0,2.13,0,Math.PI/2,0,0,1,.95,1.5),C2),paint(at(B(.30,.055,.02),0,1.70,-.235,.12),C2));for(const s of[-1,1])L.push(paint(at(new THREE.CylinderGeometry(.022,.022,.014,8),s*.11,1.70,-.25,Math.PI/2+.12),'#8a7c62',2));return L},mat));
 // the head of a child of five, in a knitted hood that is closed at the front. There is nothing on it
 const HR=.205,HY=.25,pt=(a,b,k=1)=>{const s=Math.sin(b),y=Math.cos(b),r=HR*k*(1+.045*Math.cos(a*10)*s);return[Math.sin(a)*s*r*.96,y*HR*1.16*k+HY+(y>.6?(y-.6)*.05:0),Math.cos(a)*s*r]},head=new THREE.Group();head.position.y=2.17;body.add(head);const W0=.95;   // half the width of the opening at the back, as an angle
 head.add(part('child.hood',()=>{const A=(v)=>lerp(-Math.PI+W0,Math.PI-W0,v),cap=(k,c,n)=>paint(grid(n,24,(u,v)=>{const b=lerp(.02,2.66,u);return pt(lerp(A(v),(v-.5)*TAU,clamp(1-(b-.10)/.42,0,1)),b,k)}),c),L=[cap(1,knit,14),cap(.94,dark,8),paint(tube([V(0,-.06,0),V(0,.06,0)],u=>.095+.02*Math.cos(u*9),{n:4,m:12}),knit),paint(at(S(.042,8,6),.012,HY+HR*1.16+.045,0),knit)];for(let i=0;i<3;i++)L.push(paint(at(new THREE.TorusGeometry(.105+.004*i,.016,4,16),0,-.035+i*.032,0,Math.PI/2),knit));return L},mat));
 // two flaps at the back of the head, and the five big buttons that hold them together
 const flaps=[-1,1].map(s=>{const g=new THREE.Group(),h=pt(Math.PI-s*W0,1.5);g.position.set(h[0],0,h[2]);const q=(k,c)=>paint(grid(10,7,(u,v)=>{const b=lerp(.34,2.70,u),a=Math.PI-s*lerp(W0+.04,-.10,v),p=pt(a,b,k+(s>0?.012:0)+.01*v);return[p[0]-h[0],p[1],p[2]-h[2]]}),c);g.add(part('child.flap'+s,()=>[q(1.01,knit),q(.985,dark)],mat));head.add(g);return{g,s}});
 const bt=new THREE.InstancedMesh(keep('child.button',()=>{const L=[paint(at(new THREE.CylinderGeometry(.040,.044,.016,12),0,0,0,Math.PI/2),'#D8CFB4',2),paint(at(new THREE.TorusGeometry(.036,.007,4,12),0,0,.009),'#b9ad8c',2)];for(const x of[-1,1])for(const y of[-1,1])L.push(paint(at(new THREE.CircleGeometry(.0065,5),x*.012,y*.012,.0095),'#1a1412',2));return mesh(L,null).geometry}),look('matte:i'),5);bt.frustumCulled=false;head.add(bt);
 const BP=[2.62,2.14,1.66,1.20,.74].map(b=>{const p=pt(Math.PI,b,1.045);return{p:V(p[0]+.008,p[1],p[2]-.012),t:b-Math.PI/2,o:0,v:0}}),BO=new THREE.Object3D();BO.rotation.order='YXZ';
 // what is inside: a coat lining, a loop, and a name tape. Only for the scare
 const inn=new THREE.Group();inn.visible=false;head.add(inn);const lm=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}),c0=new THREE.Color('#6a5040'),c1=new THREE.Color('#9a8466');
 inn.add(new THREE.Mesh(keep('child.lining',()=>paint(grid(12,28,(u,v)=>{const a=lerp(-Math.PI+W0,Math.PI-W0,v);return pt(a,lerp(.05,2.7,u),.87)}),(x,y,z)=>{const k=Math.pow(.5+.5*Math.cos(Math.atan2(x,z)*14),3),w=(.25+.75*clamp((z+.16)/.34,0,1))*(.8+.3*vn(x*9,y*6,z*9));return[lerp(c0.r,c1.r,k)*w,lerp(c0.g,c1.g,k)*w,lerp(c0.b,c1.b,k)*w]})),lm));
 const tape=new THREE.Mesh(keep('child.tape',()=>{const g=new THREE.PlaneGeometry(.25,.047,6,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,2.6*p.getX(i)**2);g.rotateY(Math.PI);g.translate(0,HY+.035,.150);return g}),pic(o.art,'nameTape','#D8CFB4',o.name||'NAME'));inn.add(tape);
 const arms=[],legs=[],glv=tone('#7c6a54',1,.2,5),sock=(x,y,z)=>(Math.abs(y+.20)<.03||Math.abs(y+.29)<.03?C2:y>-.10?tone0:sk)(x,y,z),tone0=tone('#4a3f3c',1.4,.2,5),sk=tone('#8f8877',1,.2,5);sock.mt=1;
 for(const s of[-1,1]){const u=part('child.arm',()=>[limb(.062,.055,C1,8,8),paint(at(S(.078,8,6),0,-.01,0),C1)],mat),l=part('child.fore',()=>{const q=(x,y,z)=>band(-y,.30,.62)===C3?C1(x,y,z):band(-y,.30,.62)===C2?C2(x,y,z):C3(x,y,z);q.mt=1.4;return[paint(tube([V(0,0,0),V(0,-.40,0),V(0,-.80,0)],u=>.056+.010*u+(u>.37?.006:0)+(u>.77?.006:0),{n:8,m:8}),q),paint(tube([V(0,-.78,0),V(0,-.95,0)],.026,{n:1,m:6}),dark),...hand(glv,.70,.25,'',true).map(g=>at(g,0,-.93,0,0,s*.3,0,.92,1.5,.92))]},mat);body.add(u,l);arms.push({s,u,l,at:V(s*.185,2.0,0),to:V(0,0,0)});
  const a=part('child.thigh',()=>[limb(.066,.05,tone0,6,7)],mat),b=part('child.shin',()=>[limb(.052,.040,sock,9,7)],mat),f=part('child.shoe'+s,()=>{const L=[paint(at(S(.10,9,6),0,.045,.045,0,0,0,.60,.50,1.25),'#1a1413',2),paint(at(B(.11,.022,.24),0,.011,.045),'#0c0a0a',2)];
   if(s<0)for(const e of[-1,1])L.push(paint(tube([V(0,.085,.06),V(e*.05,.075,.08),V(e*.09,.012,.07),V(e*(.12+.05*(e>0)),.006,-.03)],.007,{n:6,m:3}),'#c9bfa4'));else for(const e of[-1,1])L.push(paint(at(new THREE.TorusGeometry(.022,.006,3,8),e*.022,.092,.06,Math.PI/2+.2),'#c9bfa4'));return L},mat);turn.add(a,b,f);legs.push({s,a,b,f,at:V(s*.105,1.10,0),to:V(0,0,0)})}
 root.add(blob(.55));
 const st={w:0,g:0,k:0,F:null,sh:3,sx:1,px:0},a=V(0,0,0);
 const shut=(dt,fn)=>{for(let i=0;i<5;i++){const q=BP[i],w=fn(i);q.v+=((w-q.o)*420-q.v*24)*Math.min(dt,.033);q.o=clamp(q.o+q.v*Math.min(dt,.033),-.15,1.35);BO.position.set(q.p.x+q.o*.075,q.p.y-q.o*.035,q.p.z-q.o*.03);BO.rotation.set(q.t,Math.PI-q.o*.9,q.o*.7);BO.updateMatrix();bt.setMatrixAt(i,BO.matrix)}bt.instanceMatrix.needsUpdate=true};
 return{root,h:2.7,light:null,update(dt,s){st.w+=dt;const sc=s.sc,full=!!(s.scare&&!s.soft),run=s.st===1||s.scare,sp=s.scare?0:s.speed||0,k=clamp(sp/5,0,1);
   // it never turns round. The game turns it to you; in here it is turned away again, so you only ever get its back
   const ry=root.rotation.y,tg=ry+Math.PI;if(s.scare)st.F=tg;else if(!run)st.F=ry;else if(st.F===null)st.F=tg;else{let d=(tg-st.F)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;st.F+=d*(1-Math.exp(-9*dt))}turn.rotation.y=st.F-ry;
   st.k=to(st.k,s.st===1?1:0,8,dt);const r=st.k,br=Math.sin(st.w*1.57)*(run?0:1);if((st.sh-=dt)<0){st.sh=8+R()*2;st.sx=-st.sx}st.px=to(st.px,run?0:st.sx,2.4,dt);
   const fq=lerp(1.1,3.6,clamp(sp/9,0,1)),du=lerp(.6,.32,k),A=Math.min(1.15,sp*du/fq);st.g=(st.g+(sp>.1?dt*fq:0))%1;
   body.position.set(st.px*.035,Math.abs(Math.sin(st.g*TAU))*.05*k,0);body.scale.set(1+.006*br,1,1+.030*br);body.rotation.set(lerp(.05,-.13,r*k),0,st.px*.025);
   // the head stays level while everything under it runs
   head.rotation.set(run?.13*r*k:.26,0,run?0:st.px*-.05);
   const n=s.scare?0:clamp(s.lit||0,0,5);shut(dt,i=>full?(sc>.05+i*.055?1:0):s.scare?(sc<.18+(4-i)*.12&&i<4?1:0):i<Math.floor(n+.01)?1:0);
   let op=0;for(const q of BP)op+=q.o;op=clamp(op/5,0,1.1)*.34;let gs=1;inn.visible=full&&sc>.45;head.scale.setScalar(1);head.position.set(0,2.17,0);
   if(full){const d=ramp(sc,0,.34),c=(ramp(sc,1.06,1.14)+ramp(sc,1.26,1.34)+ramp(sc,1.46,1.54))/3;head.scale.setScalar(1+1.15*d);head.position.set(0,2.45-.25*(1+1.15*d)-.03,-.10*d);head.rotation.set(0,0,0);op=lerp(op,2.35,ramp(sc,.50,.74));op=lerp(op,.12,c);gs=1+.75*c;lm.color.setScalar(.25+1.05*ramp(sc,.55,.8)*(1-.6*c));tape.material.color.setScalar(.2+.9*ramp(sc,.6,.85)*(1-.5*c))}
   for(const f of flaps){f.g.rotation.y=f.s*op;f.g.scale.set(gs,1+(gs-1)*.35,gs)}
   for(const l of legs){const F=foot(st.g+(l.s>0?.5:0),du,A,lerp(.06,.20,k));const z=(run?-1:1)*F.z;l.to.set(l.s*.10+(run?0:st.px*.01),.055+(sp>.1?F.y:0),sp>.1?z:0);a.copy(l.at);a.x+=body.position.x;a.y+=body.position.y;ik(l.a,l.b,a,l.to,.55,.55,P3(l.s*.12,0,lerp(1,-1,clamp(r*1.4,0,1))));l.f.position.set(l.to.x,l.to.y-.055,l.to.z);l.f.rotation.set(sp>.1&&F.up?-.5*k:0,l.s*.06,0)}
   // one finger is busy with the wall. When it comes, its arms hang after it, and they hang towards you
   const pk=!run&&st.w%1.7<.22?Math.sin(st.w%1.7/.22*Math.PI):0;for(const q of arms){if(run)q.to.set(q.s*lerp(.27,.34,r),lerp(.98,1.28,r)+.03*Math.sin(st.g*TAU+q.s),lerp(0,-.62,r*(s.scare?0:1)));else if(q.s>0)q.to.set(.23,1.78-.05*pk,.40+.02*pk);else q.to.set(-.27,.98,.03);ik(q.u,q.l,q.at,q.to,.56,.58,P3(q.s*.7,-.3,run?.5:-.5))}}}}

// ================================================================ the Crawler: a folding clothes rack, out of its cupboard
function crawler(){
 // built the right way up, as it lands. On a ceiling the whole thing is turned over and the wallpaper hangs down
 const root=new THREE.Group(),flip=new THREE.Group(),body=new THREE.Group();root.add(flip);flip.add(body);const mat=look('damp'),wood=tone('#6b5236',2.4,.34,3),pale=tone('#8c7452',2.4,.25,4),brass=tone('#a8843a',2.4,.2,6),rag=tone('#2c2e2a',1.4,.3,3),pa=new THREE.Color('#8d9a80'),pb=new THREE.Color('#5f6f5c'),pd=new THREE.Color('#3a352a');
 const lath=(a,b,w,h,c)=>{const d=b.clone().sub(a),l=d.length(),g=new THREE.BoxGeometry(w,l,h),q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize());g.applyQuaternion(q);g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return paint(g,c)},pin=(x,y,z,r=.022)=>paint(at(new THREE.CylinderGeometry(r,r,.075,7),x,y,z),brass);
 body.add(part('cra.rack',()=>{const L=[],W=.34;for(let i=0;i<3;i++){const z=-.60+i*.40;L.push(lath(V(-W,.035,z),V(W,.035,z+.40),.045,.020,wood),lath(V(W,.010,z),V(-W,.010,z+.40),.045,.020,pale),pin(0,.022,z+.20))}for(let i=0;i<4;i++){const z=-.60+i*.40;L.push(paint(at(new THREE.CylinderGeometry(.016,.016,W*2.3,6),0,.022,z,0,0,Math.PI/2),pale));for(const s of[-1,1])L.push(pin(s*W,.022,z,.018))}
  // a wet cloth somebody left on it, and one peg
  L.push(paint(grid(8,10,(u,v)=>{const x=(v-.5)*.86,d=Math.max(0,Math.abs(x)-.33);return[x-Math.sign(x)*d*.7,.062-d*1.5+.012*Math.sin(u*11+x*9),lerp(-.34,.28,u)+.05*Math.sin(x*7)]}),rag),paint(at(B(.018,.085,.022),.20,.095,-.34,0,0,.2),pale),paint(at(B(.018,.085,.022),.222,.095,-.34,0,0,-.05),pale));return L},mat));
 // where a head would be: a piece of a front door, with the peephole still in it
 const head=new THREE.Group();head.position.set(0,.03,.62);body.add(head);head.add(part('cra.head',()=>[lath(V(0,0,-.06),V(0,.02,.10),.035,.03,wood),paint(at(B(.20,.24,.035),0,.03,.13),tone('#3f4a44',2.4,.25,5)),paint(at(B(.15,.07,.012),0,.095,.150),tone('#4b5750',2.4)),paint(at(new THREE.TorusGeometry(.040,.014,5,16),0,.0,.152),brass),paint(at(new THREE.CircleGeometry(.036,12),0,.0,.151),'#050505',2.4),paint(at(B(.16,.018,.02),0,-.125,.145),brass)],mat));
 const gl=new THREE.Mesh(keep('cra.glint',()=>at(new THREE.CircleGeometry(.0075,6),.010,.012,.157)),glow('#8f8a70'));head.add(gl);
 // wallpaper, torn off in strips. It always hangs down, so it is its own piece
 const wp=(x,y,z,n,l,k)=>{const s=Math.sin(x*70)>.2?1:0,f=vn(x*13,y*9,n*3)>.66?1:0,d=clamp((k-.45)*1.6,0,1)*.75,q=(a,b,c)=>lerp(lerp(a,b,clamp(s*.7+f*.8,0,1)),c,d);return[q(pa.r,pb.r,pd.r),q(pa.g,pb.g,pd.g),q(pa.b,pb.b,pd.b)]};
 const hr=new THREE.Group();root.add(hr);hr.add(part('cra.paper',()=>{const L=[];for(let i=0;i<14;i++){const a=hash(i,4,4)*TAU,r=.06+.36*hash(i,5,1),l=.62+.80*hash(i,1,8),w=.075+.06*hash(i,2,6),x0=Math.sin(a)*r,z0=Math.cos(a)*r*1.5,t=hash(i,7,7)*3,cu=(hash(i,8,3)-.3)*.30,g=grid(7,2,(u,v)=>{const o=(v-.5)*w*(1-.35*u*u),an=t+u*cu*3;return[x0+Math.cos(an)*o+.05*Math.sin(u*3+i),-u*l+(u>.85?(u-.85)*l*.6:0),z0+Math.sin(an)*o+cu*u*u*.5]});L.push(paint(g,(x,y,z)=>wp(x+i*.37,y,z,i,l,-y/l),1.4))}return L},mat));
 // for the scare: a whole wall of it, coming down like a blind. There is a hole in it
 const wall=part('cra.wall',()=>{const L=[];for(let i=0;i<5;i++){const x0=(i-2)*.50,g=grid(22,8,(u,v)=>[x0+(v-.5)*.53,-u*1.9-.10*hash(i,2,2)*u,.02*(i%2)+.035*Math.sin(u*7+i)+(v>.9||v<.1?.02:0)]),p=g.attributes.position,ix=[],inn=[];
   // the hole: points inside it are pushed out to a torn edge, and what had no point outside is left away
   for(let k=0;k<p.count;k++){const X=p.getX(k),Y=p.getY(k)+.86,an=Math.atan2(Y,X),q=.20*(1+.10*Math.sin(an*5+1)+.07*Math.sin(an*11)),d=Math.hypot(X,Y*.9);inn[k]=d<q;if(d<q){const f=d>.001?q/d:0;p.setXYZ(k,X*f,Y*f-.86,p.getZ(k)+.03*(1-d/q))}}
   for(let k=0;k<g.index.count;k+=3){if(inn[g.index.getX(k)]&&inn[g.index.getX(k+1)]&&inn[g.index.getX(k+2)])continue;ix.push(g.index.getX(k),g.index.getX(k+1),g.index.getX(k+2))}g.setIndex(ix);L.push(paint(g,(x,y,z)=>wp(x+1.3,y,z,i,1.9,.42+.3*vn(x*3,y*2,i)),1.4))}return L},mat);wall.visible=false;root.add(wall);
 // six long arms of lath, two pieces each, with a rubber foot
 const legs=[];for(let i=0;i<6;i++){const s=i%2?1:-1,z=[.40,.0,-.40][i>>1],u=part('cra.up',()=>[lath(V(-.014,0,0),V(-.014,-1,0),.016,.042,wood),lath(V(.014,0,0),V(.014,-1,0),.016,.042,pale),pin(0,-.99,0,.026)],mat),l=part('cra.lo',()=>[lath(V(0,.05,0),V(0,-.95,0),.018,.040,pale),paint(at(new THREE.CylinderGeometry(.020,.034,.09,7),0,-.96,0),'#141312',1.4)],mat);flip.add(u,l);legs.push({s,u,l,at:V(s*.30,.03,z),home:V(s*(1.02-.12*Math.abs(z)),0,z*2.5),ph:[0,.5,.66,.16,.33,.83][i]})}
 const st={w:0,g:0,f:null,sw:1,lk:0,fo:0,hz:0},a=V(0,0,0),b=V(0,0,0);
 return{root,h:1,light:null,update(dt,s){st.w+=dt;const sc=s.sc,full=!!(s.scare&&!s.soft),top=s.pose===1&&!s.scare,rush=s.st===1&&!s.scare,sp=s.scare?0:s.speed||0;if(st.f===null)st.f=top?1:0;st.f=to(st.f,top?1:0,12,dt);flip.rotation.z=st.f*Math.PI;
   // one limb at a time along the ceiling: it goes, then it waits. On the floor it runs
   const fq=top?.30:lerp(1,2.6,clamp(sp/8,0,1)),du=top?.84:.5,mv=sp>.15,A=top?.46:Math.min(.95,sp*du/fq);if(mv)st.g=(st.g+dt*fq)%1;
   // it folds up before it falls, and out again on the floor
   const fo=rush?ramp(s.n,0,.12)*(1-ramp(s.n,.26,.56)):0;st.fo=s.stun?to(st.fo,.7,8,dt):rush?fo:to(st.fo,0,6,dt);const k=st.fo,by=lerp(.44,.20,k)+(rush&&mv?.03*Math.sin(st.g*TAU*2):0);body.position.y=by;body.rotation.set(0,0,rush&&mv?Math.sin(st.g*TAU)*.05:0);body.scale.set(1,1,1-.42*k);
   // the paper swings. When it has seen you it does not
   const see=top&&(rush||s.look!==undefined&&mv);st.sw=to(st.sw,see||s.st===1?0:1,see?16:2,dt);st.lk=to(st.lk,clamp(s.look||0,-1,1)*(top?-1:1)*.9,mv||rush?6:1.5,dt);head.rotation.set(top?.55:-.12,st.lk,0);
   head.updateWorldMatrix(true,false);hr.position.set(0,top?-by:by,.05);hr.rotation.set(Math.sin(st.w*1.885)*.07*st.sw,0,Math.sin(st.w*1.885+1)*.06*st.sw);hr.scale.set(1,top?1:.30,1);hr.visible=!full;
   wall.visible=full&&sc>.16;if(full){const d=ramp(sc,.16,.34);wall.position.set(0,1.42,.72);wall.scale.set(1.05,Math.max(.02,d),1);head.rotation.set(-.05,0,0);body.position.set(0,.50,lerp(-.3,-.06,ramp(sc,.75,1.35)));head.scale.setScalar(1.25)}else{head.scale.setScalar(1);body.position.z=0;flip.position.set(0,0,0);if(s.scare){const q=ramp(sc,.35,1.05);flip.position.set(0,1.5*q,-.9*q);hr.position.y+=1.5*q;hr.position.z-=.9*q}}
   for(const l of legs){const F=foot(st.g+l.ph,du,A,top?.16:.22);a.copy(l.at);a.z*=body.scale.z;a.x*=1-.3*k;a.y+=by;a.z+=body.position.z;const w=1-.72*k;b.set(l.home.x*w,.05+(mv?F.y:0),l.home.z*(1-.55*k)+(mv?F.z:0)*(1-k));if(full&&l.home.z>.5)b.set(l.s*lerp(1.5,.75,ramp(sc,.2,.4)),1.15,.62);ik(l.u,l.l,a,b,.72,.78,P3(l.s*.5,1.5,l.home.z*.15))}}}}

// ================================================================ the Caller: a tent that fell down in the grass. Something is still holding it up a little
function caller(){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);const mat=look('damp'),can=tone('#46462f',1.4,.38,2),pan=tone('#57432c',1.4,.34,2.4),rope=tone('#8f8160',1.4,.15,6),glv=tone('#8C7A62',1.4,.2,5),dark=tone('#0d0b0a',1.4,.2),alu=tone('#777b7c',2.4,.2,4);
 // the cloth: poles under it at five places, hollow between them, a corner sticking up, and the door at the front
 const ribs=6,sk=(u,v)=>{const a=v*TAU,w=Math.abs(Math.cos(a*ribs/2)),r=u*(1.02+.10*Math.sin(a*3+1)+.05*Math.sin(a*7))*(1-.10*w*Math.sin(u*Math.PI)),x=Math.cos(a)*r*.98-.10*(1-u),z=Math.sin(a)*r*.80-.16*(1-u)-.02,fell=Math.exp(-(((x-.42)/.40)**2+((z-.12)/.46)**2))+.7*Math.exp(-(((x+.62)/.26)**2+((z-.20)/.3)**2)),y=.74*Math.pow(1-u,.78)*(1-.34*w*Math.sin(Math.PI*Math.pow(u,.7)))*(1-.62*clamp(fell,0,1))+.030*Math.abs(Math.sin(a*9))*u+.05*(vn(x*5,1,z*5)-.5)*Math.sin(u*Math.PI);return[x,Math.max(.012,y),z]};
 body.add(part('cal.tent',()=>{const f=(x,y,z)=>{const a=(Math.atan2(z+.06,x)/TAU+1)%1;return Math.floor(a*ribs+.5)%2?can(x,y,z):pan(x,y,z)};f.mt=1.4;const L=[paint(grid(12,36,(u,v)=>sk(u*.985+.015,v)),f)];
  // seams over the poles, the pole that came through, lines and pegs
  for(let i=0;i<ribs;i++){const v=(i+.5)/ribs,P=[];for(let j=0;j<=5;j++){const q=sk(.03+j/5*.95,v);P.push(V(q[0]*1.01,q[1]+.008,q[2]*1.01))}L.push(paint(tube(P,.013,{n:7,m:4}),rope));const e=sk(1,v);if(i%2)L.push(paint(tube([V(e[0],e[1]+.06,e[2]),V(e[0]*1.28,.05,e[2]*1.28)],.007,{n:2,m:3}),rope),paint(at(new THREE.CylinderGeometry(.012,.008,.16,5),e[0]*1.29,.05,e[2]*1.29,0,0,-e[0]*.5),alu))}
  L.push(paint(tube([V(-.11,.60,-.17),V(-.20,.90,-.24)],.014,{n:2,m:5}),alu),paint(at(S(.03,6,4),-.20,.90,-.24),alu));
  // the two halves of the door, tied open a little
  for(const s of[-1,1])L.push(paint(grid(6,3,(u,v)=>[s*(.02+.20*u*u+v*(.05+.13*u)),.36-.33*u+.02*Math.sin(v*6),.44+.34*u+.05*Math.sin(v*3.1)]),can));return L},mat));
 // the mouth, if it is one: the groundsheet, folded double and wet. It is shut until it comes for you
 const lip=new THREE.Group();lip.position.set(0,.10,.10);body.add(lip);lip.add(part('cal.fold',()=>{const q=(k,c,y0)=>paint(grid(5,18,(u,v)=>{const a=lerp(-.15,Math.PI+.15,v),r=lerp(.20,.70,u)*(1+.03*Math.sin(a*14)*u);return[Math.cos(a)*r*1.12,y0+k*(.02+.05*u*u+.012*Math.sin(a*14)*u),Math.sin(a)*r]}),c);return[q(-1,tone('#3b2a28',1,.3,4),0),q(-.6,dark,.015)]},look('oil')));
 // the throat: thin cloth, lit from inside while it calls. It fills before you hear anything
 const sm=new THREE.MeshBasicMaterial({vertexColors:true}),sack=new THREE.Mesh(keep('cal.sack',()=>{const g=grid(12,24,(u,v)=>{const a=v*TAU,b=u*Math.PI,r=1+.035*Math.cos(a*8)*Math.sin(b);return[Math.cos(a)*Math.sin(b)*.40*r,Math.cos(b)*.33,Math.sin(a)*Math.sin(b)*.36*r]});return paint(g,(x,y,z)=>{const a=Math.atan2(z,x),k=(.30+.70*Math.pow(Math.abs(Math.cos(a*4+.4)),.6))*(.35+.65*clamp(1-Math.hypot(x/.36,(y+.05)/.30)*.8,0,1))*(.75+.4*vn(x*9,y*9,z*9));return[.82*k,.36*k*(.7+.3*k),.13*k*k]})}),sm);body.add(sack);
 // the lure: a sleeve on a tent pole, with a glove on it. The wrist keeps still. Only the fingers wave
 const stalk=new THREE.Group();stalk.position.set(.02,.34,-.16);body.add(stalk);stalk.add(part('cal.sleeve',()=>[paint(tube([V(0,-.1,0),V(.02,.40,-.02),V(-.02,.95,.02)],.016,{n:5,m:5}),alu),paint(tube([V(.03,.30,-.02),V(.0,.52,.0),V(-.02,.80,.01),V(-.02,1.0,.02)],u=>.11-.045*u+.012*Math.cos(u*22),{n:10,m:9}),pan),paint(at(new THREE.TorusGeometry(.064,.014,4,10),-.02,1.0,.02,Math.PI/2),rope),paint(at(S(.075,8,6),-.02,1.085,.022,0,0,0,.92,1.1,.42),glv),paint(tube([V(.035,1.05,.02),V(.095,1.10,.03),V(.115,1.16,.03)],u=>.022-.006*u,{n:3,m:5}),glv)],mat));
 const fin=part('cal.fingers',()=>[0,1,2,3].map(i=>paint(tube([V((i-1.5)*.036,-.01,0),V((i-1.5)*.042,.075,.006),V((i-1.5)*.050,.145-.012*Math.abs(i-1.3),.002)],u=>.0195*(1-.28*u),{n:4,m:5}),glv)),mat);fin.position.set(-.02,1.155,.022);stalk.add(fin);
 // legs: more poles, with wet boots. They stay under the cloth until it gets up
 const legs=[];for(const f of[1,-1])for(const s of[-1,1]){const u=part('cal.up',()=>[limb(.075,.055,can,7,7)],mat),l=part('cal.lo',()=>[limb(.056,.038,can,7,7),paint(at(S(.085,8,6),0,-.97,.03,0,0,0,.85,.62,1.35),'#15130f',1.4)],mat);root.add(u,l);legs.push({s,f,u,l,at:V(s*.40,.16,f*.28)})}
 // for the scare: the other half of the tent, coming down
 const fall=part('cal.fall',()=>{const f=(x,y,z)=>Math.floor(x*1.7+10.5)%2?can(x+2,y,z):pan(x+2,y,z);f.mt=1.4;const L=[paint(grid(12,20,(u,v)=>{const x=(v-.5)*3.2,w=Math.abs(Math.cos(v*Math.PI*3));return[x*(1-.12*u),-u*2.3+.06*Math.sin(v*17)*u,.45*Math.sin(u*Math.PI*.55)*(1-.35*w)+.05*Math.sin(u*9+v*5)]}),f)];for(let i=0;i<4;i++){const v=(i+.5)/4+.0;L.push(paint(tube([V((v-.5)*3.2,0,.02),V((v-.5)*3.0,-1.1,.44),V((v-.5)*2.85,-2.25,.46)],.02,{n:6,m:4}),rope))}return L},mat);fall.visible=false;root.add(fall);
 root.add(blob(1.05,.95));
 const st={w:0,sg:0,k:0,h:0,wv:0},a=V(0,0,0),b=V(0,0,0);
 return{root,h:1.9,light:V(0,.35,1),lc:'#ff9a5a',lk:0,update(dt,s){st.w+=dt;const sc=s.sc,full=!!(s.scare&&!s.soft),rush=s.st===1&&!s.scare,sp=s.scare?0:s.speed||0;st.k=to(st.k,rush?1:0,8,dt);const k=st.k;
   // half a second to fill, and no flicker
   const sg=s.sing&&!rush&&!s.scare&&!s.stun?1:0;st.sg=clamp(st.sg+(sg?dt/.5:-dt/.7),0,1);const e=sm01(st.sg);this.lk=e;sack.scale.set(.55+.45*e,.30+.72*e,.35+.67*e*(1-k));sack.position.set(0,.16+.10*e,.44+.16*e);sack.visible=k<.6&&!s.scare;sm.color.setScalar(.03+.75*e);
   // three long hops, 0.45 s each
   if(k>.05)st.h=(st.h+dt*(sp>3?1/.45:0))%1;const air=st.h<.72?Math.sin(st.h/.72*Math.PI):0,gr=st.h>=.72?Math.sin((st.h-.72)/.28*Math.PI):0,run=sp>3?k:0,br=Math.sin(st.w*1.1)*(rush||s.scare?0:1);
   body.position.y=.34*k+(.62*air-.16*gr)*run;body.rotation.set((-.30*k+(st.h<.72?lerp(-.16,.22,st.h/.72):0)*run),0,0);body.scale.set(1+.10*gr*run,1+.025*br+(.10*air-.10*gr)*run,1+.08*air*run);
   lip.rotation.x=.02+.50*k;lip.scale.set(1,1+1.5*k,1);lip.visible=k>.04||s.scare;
   stalk.rotation.set(-.10-1.15*k,0,.05);st.wv=s.stun||rush?0:.5-.5*Math.cos(st.w*5.03);fin.rotation.x=.10+1.35*st.wv;
   body.position.z=0;fall.visible=full;stalk.visible=true;stalk.position.set(.02,.34,-.16);if(full){const d=ramp(sc,.12,.34),q=ramp(sc,.5,.9);fall.position.set(0,2.05-.25*q,lerp(-.5,.62,d)+.20*q);fall.rotation.x=lerp(-1.9,-.02,d)+.16*Math.sin(sc*9)*(1-q);body.position.y=.25;
    // and then the glove, in front of the cloth. It waves once, the way it always did
    const r=ramp(sc,.95,1.25);stalk.visible=r>0;stalk.position.set(.02,lerp(-1.5,-.35,r),1.5);stalk.rotation.set(-.04,0,0);fin.rotation.x=.06+1.35*ramp(sc,1.42,1.54)*(1-ramp(sc,1.62,1.74))}
   else if(s.scare){const q=ramp(sc,.25,1.0);body.scale.set(1+.12*q,1-.72*q,1+.12*q);stalk.rotation.x=-.1-1.3*q}
   const sink=!rush&&!s.scare;for(const l of legs){let z=l.f*.50,y=.06,x=l.s*.72;if(run>0){z+=l.f*.28*air-(st.h>=.72?lerp(-.25,.25,(st.h-.72)/.28):0);y+=.50*air}if(sink){x=l.s*.60;z=l.f*.40}a.copy(l.at);a.y+=body.position.y;b.set(x,y,z);ik(l.u,l.l,a,b,.46,.48,P3(l.s*(sink?1:.6),sink?.05:1.2,sink?l.f:0));l.u.visible=l.l.visible=k>.03&&!s.scare}}}}
const sm01=k=>k*k*(3-2*k);

// ================================================================ the Passenger: part of the back seat. There is one headrest too many
function passenger(){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);const mat=look('felt'),vel=tone('#4d4036',1.4,.22,3),rib=tone('#705c43',1.4,.18,4),pipe=tone('#a8977a',1.4,.1,6),steel=tone('#8d9094',2.4,.15,3),belt=tone('#26262a',1.4,.1);
 // a cushion: a soft box with seams. w,h,d: half sizes. fl: how many soft ribs are sewn into the front
 const pad=(w,h,d,fl,cx,cy,cz,rx=0)=>{const n=16,sq=(a,p)=>{const c=Math.cos(a),s=Math.sin(a);return[Math.sign(c)*Math.pow(Math.abs(c),p),Math.sign(s)*Math.pow(Math.abs(s),p)]},g=grid(9,n*2,(u,v)=>{const t=lerp(-1,1,u),e=Math.pow(Math.max(0,1-Math.pow(Math.abs(t),5)),.5),q=sq(v*TAU,.45),x=q[0]*w*(.90+.10*e),z=q[1]*d*(.25+.75*e);return[x,t*h*(1-.05*Math.abs(q[0])),z+(z>0?.018*Math.cos(x/w*fl*Math.PI)*e:0)]}),f=(x,y,z)=>z>d*.3&&Math.abs(x)<w*.72?rib(x,y,z):vel(x,y,z);f.mt=1.4;return at(paint(g,f),cx,cy,cz,rx)};
 body.add(part('pas.seat',()=>{const L=[pad(.315,.43,.095,5,0,.44,-.02,-.10),pad(.33,.27,.085,5,0,.045,.27,Math.PI/2-.06)];
  const ring=(w,h,z,y,r)=>{const P=[];for(let i=0;i<=20;i++){const a=i/20*TAU,c=Math.cos(a),s=Math.sin(a);P.push(V(Math.sign(c)*Math.pow(Math.abs(c),.45)*w,y+Math.sign(s)*Math.pow(Math.abs(s),.45)*h,z+(y+s*h-.44)*.10))}return paint(tube(P,r,{n:28,m:4}),pipe)};L.push(ring(.300,.405,.045,.44,.011));
  for(const s of[-1,1])L.push(paint(at(new THREE.CylinderGeometry(.013,.013,.30,6),s*.085,.93,-.065,-.03),steel));
  // the label nobody is allowed to cut off, and the buckle
  L.push(paint(at(B(.055,.10,.004),.325,.60,.03,0,Math.PI/2-.3,.1),'#c9c0a6',1.4),paint(at(B(.085,.11,.05),.27,.155,.20,-.4,0,-.5),'#17171a',2.4),paint(at(B(.05,.022,.012),.262,.185,.235,-.4,0,-.5),'#8a2a24',2.4));return L},mat));
 const head=new THREE.Group();head.position.set(0,1.0,-.06);body.add(head);head.add(part('pas.head',()=>{const P=[];for(let i=0;i<=18;i++){const a=i/18*TAU,c=Math.cos(a),s=Math.sin(a);P.push(V(Math.sign(c)*Math.pow(Math.abs(c),.5)*.178,.17+Math.sign(s)*Math.pow(Math.abs(s),.5)*.135,.050))}return[pad(.192,.15,.085,2,0,.17,0),paint(tube(P,.010,{n:24,m:4}),pipe)]},mat));
 // the belt is on. It goes tight and slack
 const bl=part('pas.belt',()=>[paint(grid(12,2,(u,v)=>{const x=lerp(-.25,.285,u),y=lerp(.87,.17,u),o=(v-.5)*.052;return[x+o*.78,y+o*.6,.06+.085*Math.sin(Math.PI*Math.min(1,u*1.05+.02))-.012*Math.abs(v-.5)]}),belt)],mat);body.add(bl);
 // the bolsters at the sides. They are its arms
 const arms=[];for(const s of[-1,1]){const q=(r0,r1,end)=>{const c=(x,y,z)=>vel(x,y*.5,z);c.mt=1.4;return[paint(at(new THREE.TorusGeometry(end?r1:r0,.008,3,12),0,end?-.97:-.05,0,Math.PI/2),pipe),paint(tube([V(0,.03,0),V(0,-.5,0),V(0,-1.02,0)],u=>lerp(r0,r1,u)*(1-.06*Math.abs(Math.cos(u*25))),{n:8,m:9}),c),paint(at(S(end?r1:r0,9,6),0,end?-1.02:.03,0,0,0,0,1,end?1.5:1.2,1),vel)]},u=part('pas.up',()=>q(.078,.070,0),mat),l=part('pas.lo',()=>q(.070,.062,1),mat);body.add(u,l);arms.push({s,u,l,at:V(s*.335,.74,.0),to:V(0,0,0)})}
 const st={w:0,k:0,tu:0,cl:0};
 return{root,h:1.5,light:null,update(dt,s){st.w+=dt;const sc=s.sc,full=!!(s.scare&&!s.soft),on=s.st===1&&!s.scare?1:0;st.k=to(st.k,on,6,dt);
   // after you have looked back once it has turned a little. (pose 1: the game sends it when you look away)
   st.tu=to(st.tu,s.pose>0&&!s.scare?.35:0,14,dt);const k=full?ramp(sc,.48,.95):st.k,br=Math.sin(st.w*1.257);
   body.rotation.x=.16*k;body.scale.set(1,1,1+.012*br);head.rotation.set(.10*k,st.tu,0);head.position.y=1.0+(full?.03*ramp(sc,.5,.7):0);
   // tight, slack. In a scare it clicks shut
   const ck=s.scare?(s.soft?ramp(sc,.38,.46):ramp(sc,.98,1.05)):0;bl.scale.z=s.scare?1.75-.80*ck:1.10+.13*br;
   for(const a of arms){const x=full?lerp(.66,-.16,ramp(sc,.56,1.0)):.335,w=full?ramp(sc,.1,.45):k;a.to.set(a.s*lerp(.275,x,w),lerp(.15,(full?.80:1.02)+.09*a.s*(full?1:0),w),lerp(.40,full?.44+.05*a.s:.66,w));ik(a.u,a.l,a.at,a.to,.50,.50,P3(a.s*(.2+1.4*w),-.7+.9*w,-.3+.3*w))}}}}

// a face pressed against the other side of the glass, and the fingers that keep it there
function clinger(){
 const root=new THREE.Group(),face=new THREE.Group();root.add(face);const wet=WET();wet.shininess=90;const sk=skinOf(.36,.315,.295,.13);
 const g=S(1,64,48),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(z>.55)z=.55+(z-.55)*.30;   // flat where it touches
  const br=Math.exp(-(((Math.abs(x)-.34)/.2)**2+((y-.24)/.17)**2))*.36,ck=Math.exp(-(((Math.abs(x)-.62)/.14)**2+((y+.12)/.3)**2))*.12,n=.05*(vn(x*5,y*5,z*5)-.5)+.02*(vn(x*17,y*17,z*17)-.5);z+=-br+ck*.4;p.setXYZ(i,x*(.86-.10*y)*(1+n)+(x>0?ck:-ck),y*1.22*(1+n),z*.62*(1+n))}g.computeVertexNormals();
 const L=[paint(g,(x,y,z)=>{const c=sk(x*1.6,y*1.6,z*1.6),d=Math.exp(-(((Math.abs(x)-.30)/.2)**2+((y-.28)/.2)**2)),m=Math.exp(-((x/.5)**2+((y+.5)/.2)**2));return[c[0]*(1-.75*d)+.05*m,c[1]*(1-.82*d)-.10*m,c[2]*(1-.80*d)-.09*m]})];
 for(let i=0;i<26;i++){const s=i%2?1:-1,a=hash(i,2,2)*2.2-1.1,P=[];let x=s*(.42+.1*hash(i,1,1)),y=.3+a*.5;for(let j=0;j<6;j++){P.push(V(x,y,.40-.35*x*x));x+=s*.055+(hash(i,j,1)-.5)*.08;y+=(hash(i,j,2)-.5)*.16}L.push(paint(tube(P,u=>.008*(1-u*.7),{n:14,m:4}),i%3?'#5a2430':'#2e2440'))}
 for(let i=0;i<64;i++){const u=i/63-.5,a=u*3.3;if(Math.abs(a)<.62&&hash(i,9,9)<.72)continue;const l=.9+1.1*hash(i,6,1);L.push(paint(tube([V(Math.sin(a)*.5,1.16,.05),V(Math.sin(a)*.82,.8,.34),V(Math.sin(a)*(.92+.1*Math.sin(i)),.8-l*.6,.42),V(Math.sin(a)*.95,.8-l,.40)],u=>.013*(1-u*.7),{n:12,m:4}),'#0a0808'))}
 face.add(mesh(L,wet));
 const eyes=[];for(const s of[-1,1]){const e=new THREE.Group();e.position.set(s*.30,.29,.20);face.add(e);const b=new THREE.Mesh(S(.19,26,18),new THREE.MeshPhongMaterial({color:'#b4b09c',shininess:140,specular:'#ffffff'}));b.scale.z=.7;e.add(b);const V2=[];for(let i=0;i<14;i++){const a=i/14*TAU;V2.push(paint(tube([V(Math.cos(a)*.175,Math.sin(a)*.175,.06),V(Math.cos(a+.15)*.12,Math.sin(a+.15)*.12,.115),V(Math.cos(a)*.07,Math.sin(a)*.07,.13)],.0028,{n:6,m:3}),'#8a1a22'))}e.add(mesh(V2,new THREE.MeshBasicMaterial({vertexColors:true})));const i=new THREE.Mesh(new THREE.CircleGeometry(.026,16),new THREE.MeshBasicMaterial({color:'#000'}));i.position.z=.142;e.add(i);eyes.push({e,i,s})}
 // a smile with too many ordinary teeth
 const mo=new THREE.Group();mo.position.set(0,-.40,.41);face.add(mo);const sh=new THREE.Shape();sh.moveTo(-.62,.20);sh.quadraticCurveTo(0,-.12,.62,.20);sh.quadraticCurveTo(.36,-.46,0,-.48);sh.quadraticCurveTo(-.36,-.46,-.62,.20);const mg=new THREE.Mesh(new THREE.ShapeGeometry(sh,24),BLACK());mg.position.z=.05;mo.add(mg);const T=[],yt=x=>.20-.32*(1-(x/.62)**2)*.5,yb=x=>.20-.68*Math.sqrt(Math.max(0,1-(x/.62)**2));for(let r=0;r<2;r++)for(let i=0;i<22;i++){const x=(i-10.5)*.054,t=yt(x),b=yb(x),h=clamp((t-b)*.46,.01,.17)*(.9+.15*hash(i,r,4)),w=.05;const q=new THREE.BoxGeometry(w,h,.05,2,2,1);T.push(paint(at(q,x,r?b+h/2:t-h/2,.075-.10*x*x,0,x*.5,(hash(i,r,1)-.5)*.12),(X,Y)=>{const k=Math.abs(Y-(r?b:t))<h*.34?.5:0;return[.62-k*.30,.57-k*.42,.42-k*.32]}))}mo.add(mesh(T,new THREE.MeshPhongMaterial({vertexColors:true,shininess:110,specular:'#888888'})));
 // eight fingers over the edges of the screen
 const fing=[];for(const s of[-1,1])for(let i=0;i<4;i++){const f=new THREE.Group(),P=[V(.62,0,-.32),V(.36,.02,.10),V(.10,.01,.15),V(-.18,0,.10)];f.add(mesh([paint(tube(P,u=>.056*(1-.30*u)*(1+.28*Math.pow(Math.abs(Math.cos(u*Math.PI*2.6)),7)),{n:26,m:10}),sk),paint(at(S(.045,10,8),-.17,0,.125,0,0,0,1.3,.75,.4),'#3a2a22')],wet));f.scale.x=s;root.add(f);fing.push({f,s,i,y:.62-i*.30+(i===0?-.03:0)})}
 const st={w:0};
 // grip 1: it has you. 0: it has let go. push: how you are moving, so it slides about
 return{root,face,h:2,light:null,update(dt,s){st.w+=dt;const g=s.grip===undefined?1:s.grip,A=s.asp||1.7,j=(1-g)*.6+.12;face.position.set((s.push||0)*.30+Math.sin(st.w*23)*.012*j,Math.sin(st.w*2.1)*.02+(g-1)*.35+(s.py||0)*.2,0);face.rotation.set(Math.sin(st.w*1.3)*.04,(s.push||0)*.35,Math.sin(st.w*1.7)*.05+(s.push||0)*-.25);face.scale.setScalar(1+.05*Math.sin(st.w*3.1)+(s.late||0)*.55);
   for(const e of eyes){e.i.position.x=Math.sin(st.w*3.3+e.s)*.012*(1+2*(1-g))+(s.push||0)*-.06;e.i.position.y=Math.cos(st.w*2.7)*.012;e.i.scale.setScalar(lerp(2.2,.8,clamp(s.late||0,0,1)));e.e.scale.setScalar(1+.12*(s.late||0)+.03*Math.sin(st.w*31))}mo.scale.set(1+.10*(s.late||0),lerp(.55,1.35,clamp((s.late||0)*1.2,0,1))*(1+.05*Math.sin(st.w*26)),1);
   for(const q of fing){const hold=clamp(g*8-(q.i+(q.s>0?0:4))*.8,0,1);q.f.position.set(q.s*(A*.98-.10+(1-hold)*.8+.02*Math.sin(st.w*7+q.i)),q.y+Math.sin(st.w*2+q.i)*.01+(s.push||0)*.04*q.s,.42);q.f.rotation.z=q.s*(.10*(q.i-1.5))+Math.sin(st.w*9+q.i)*.03*(1-g)}}}}

export const MORE={child,crawler,caller,passenger,clinger};
