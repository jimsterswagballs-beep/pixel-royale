// v131 "Pixel Panic": the pointer. It picks where to go next, draws a trail of chalk arrows on the floor that leads you there around the walls
// and around Big Cuddle, and hangs a marker over the pixel. Arrow, trail and marker have the colour of the pixel they lead to.
import * as THREE from 'three';
import {clamp,lerp} from './data.js';
import * as M from './crewmap.js';
import {COL} from './crewhud.js';
const D=(a,b,c,d)=>Math.hypot(a-c,b-d),OY=M.OY,Mx=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P0=new THREE.Vector3(),S0=new THREE.Vector3(),RED=new THREE.Color('#ff3a3a'),WHITE=new THREE.Color('#ffffff'),LITE=new THREE.Color(),ICE=new THREE.Color('#bfe8ff'),NT=12,NM=14;
// a small picture, drawn white with a black edge so that one colour can be laid over it
const pic=f=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.lineJoin=x.lineCap='round';f(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const poly=(x,L,w,shut)=>{x.beginPath();L.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));if(shut)x.closePath();x.lineWidth=w};
let TX=null;const tex=()=>TX||(TX=[pic(x=>{const L=[[32,90],[64,44],[96,88]];poly(x,L,62);x.strokeStyle='#15131f';x.stroke();poly(x,L,24);x.strokeStyle='#fff';x.stroke()}),pic(x=>{const L=[[48,18],[81,18],[81,56],[104,58],[64,104],[24,58],[48,56]];poly(x,L,34,1);x.strokeStyle='#15131f';x.stroke();x.fillStyle='#fff';x.fill()})]);
export const crewPoint={
 // ---- where to: the nearest group rather than the nearest crumb, not the ones a friend is about to take, and not back and forth
 cwNearPick(N,L,x,z){const F=N.F.d,cand=[];let lo=1e8;for(const p of L)if(p.on){const q=M.navNear(p.x,p.z),d=q<0?1e9:F[q];if(d<1e8){cand.push([d,p]);if(d<lo)lo=d}}
  let b=null,bs=1e9;for(const[d,p]of cand){if(d>lo+(p.pn>this.t?24:14))continue;let n=0;for(const o of cand)if(o[1]!==p&&D(o[1].x,o[1].z,p.x,p.z)<4.5&&++n>5)break;let s=d-n*.8-(p===N.g?4:0)-(p.pn>this.t?9:0);for(const e of this.list)if(e!==this.me&&this.cwUp(e)&&D(e.pos.x,e.pos.z,p.x,p.z)<Math.min(6,d*.6)){s+=7;break}if(s<bs){bs=s;b=p;N.n=n+1}}return b},
 // the way there, with the corners cut
 cwNearWay(N,x,z,b){const W=[[x,z]],P=N.F.path(b.x,b.z);if(P&&!M.clearLine(x,z,b.x,b.z)||P&&N.dg){let k=0,a=[x,z],g=0;while(k<P.length-1&&g++<14){let j=k+1;for(let i=k+2;i<P.length;i++){const q=M.navP(P[i]);if(i-k>(N.dg?5:26)||!M.clearLine(a[0],a[1],q[0],q[1]))break;j=i}k=j;a=M.navP(P[k]);W.push(a)}}W.push([b.x,b.z]);return W},
 cwNear(o,dt,set,iv){const c=this.cw,me=this.me,N=c.np||(c.np={t:0,F:new M.Field(),C:new Float32Array(M.NAVG.length),W:null,k:0,pop:0});
  if(c.K||iv||this.over||c.hn&&(c.hn.end||c.hn.t<2.3)||!this.cwUp(me)||me.cwV>=0||c.st!=='play'){set(o,'display','none');N.g=null;N.W=null;return}
  const wk=c.duck&&c.duck.w?c.duck:null;if(wk)wk.on=1;set(o,'c',wk?'w':'');const x=me.pos.x,z=me.pos.z;
  if(wk&&N.g!==wk||!wk&&N.g&&N.g===N.wk)N.t=0;N.wk=wk;
  if((N.t-=dt)<0||N.g&&!N.g.on){N.t=.2;
   // Big Cuddle takes three hearts, so the way goes around him while there is room
   N.C.fill(0);N.dg=0;for(const f of c.foes)if(f.k===0&&D(f.x,f.z,x,z)<26){N.dg=1;for(let a=-7;a<=7;a++)for(let b=-7;b<=7;b++){const q=M.navI(f.x+a,f.z+b),d=Math.hypot(a,b);if(q>=0&&d<7)N.C[q]+=(7-d)*1.6}}
   N.F.run(x,z,N.dg?N.C:null);const b=this.cwNearPick(N,wk?[wk]:c.px,x,z);if(b!==N.g){N.pop=1;N.g=b;N.ci=b&&!wk?c.px.indexOf(b)%7:-1}N.W=b?this.cwNearWay(N,x,z,b):null}
  if(!N.g){set(o,'display','none');return}
  // look a few steps along the trail, so that the arrow turns early and smoothly at corners
  const W=N.W;W[0][0]=x;W[0][1]=z;let l=0,ax=N.g.x,az=N.g.z,need=4.5;for(let i=1;i<W.length;i++){const s=D(W[i-1][0],W[i-1][1],W[i][0],W[i][1]);if(need>0&&need<=s){const u=need/s;ax=lerp(W[i-1][0],W[i][0],u);az=lerp(W[i-1][1],W[i][1],u)}need-=s;l+=s}N.l=l;
  const w=Math.atan2(ax-x,-(az-z))+me.yaw+(this.cwView===1?Math.PI:0),df=Math.atan2(Math.sin(w-(N.a||0)),Math.cos(w-(N.a||0)));N.a=(N.a||0)+df*(1-Math.exp(-11*dt));N.pop=Math.max(0,N.pop-dt*3.5);
  // right in front of you the marker is enough
  N.k=lerp(N.k,l<4&&Math.abs(df)<.9&&Math.cos(N.a)>.5?0:1,1-Math.exp(-9*dt));
  const r=Math.min(innerWidth,innerHeight)*.25,a=N.a,C=Math.cos(a),s=Math.sin(a);set(o,'display',N.k<.04?'none':'block');set(o,'opacity',N.k.toFixed(2));
  o.style.transform=`translate(${(s*r*1.2).toFixed(1)}px,${(-C*r*(C<0?.42:.3)).toFixed(1)}px)`;o.firstChild.style.transform=`rotate(${a.toFixed(3)}rad) scale(${(1+.05*Math.sin(this.t*6)+.3*N.pop).toFixed(3)})`;
  if(N.cl!==(wk?-2:N.ci)){N.cl=wk?-2:N.ci;o.style.setProperty('--np',wk?'#ff3a3a':'#'+COL[N.ci].getHexString())}
  set(o.querySelector('b'),'t',Math.max(1,Math.round(l))+' m');set(o.querySelector('u'),'t',wk?'Wobble':c.left<=5?(c.left===1?'last one':c.left+' left'):N.n>1?'×'+N.n:'')},
 // ---- on the floor and over the pixel
 cwPointVis(dt){const c=this.cw,N=c.np,T=tex();if(!c.ptT){const mk=(n,m)=>{const o=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial(Object.assign({alphaTest:.45,depthWrite:false,fog:false},m)),n);o.setColorAt(0,RED);o.frustumCulled=false;o.count=0;this.dynamic.add(o);return o};c.ptT=mk(NT,{map:T[0]});c.ptT.renderOrder=3;c.ptM=mk(NM,{map:T[1],transparent:true,depthTest:false});c.ptM.renderOrder=60}
  const A=c.ptT,B=c.ptM;let n=0,m=0;if(N&&N.g&&N.W&&c.st==='play'){const col=N.ci>=0?COL[N.ci]:RED,lite=LITE.copy(col).lerp(WHITE,N.ci>=0?.35:0),W=N.W,G=2,L=Math.min(N.l-1.1,NT*G);let i=1,at=0;const p=this.me.rpos||this.me.pos;W[0][0]=p.x;W[0][1]=p.z;
   for(let s=1.5+(this.t*1.4%1)*G;s<L&&n<NT;s+=G){let sl=D(W[i-1][0],W[i-1][1],W[i][0],W[i][1]);while(at+sl<s&&i<W.length-1){at+=sl;i++;sl=D(W[i-1][0],W[i-1][1],W[i][0],W[i][1])}if(sl<.01)continue;const u=clamp((s-at)/sl,0,1),dx=W[i][0]-W[i-1][0],dz=W[i][1]-W[i-1][1],k=clamp((s-1.5)/.9,0,1)*clamp((L-s)/1.6,0,1)*1.15;
    E.set(-Math.PI/2,Math.atan2(-dx,-dz),0,'YXZ');Q.setFromEuler(E);Mx.compose(P0.set(lerp(W[i-1][0],W[i][0],u),OY+.05,lerp(W[i-1][1],W[i][1],u)),Q,S0.set(Math.max(.001,k),Math.max(.001,k*1.75),1));A.setMatrixAt(n,Mx);A.setColorAt(n++,lite)}
   const cam=this.camera.position,mark=(x,z,cl,big)=>{const d=Math.hypot(x-cam.x,z-cam.z),k=clamp(d*.085,.95,4)*big;Mx.compose(P0.set(x,OY+1.55+k*.5+.16*Math.abs(Math.sin(this.t*4.2+x)),z),this.camera.quaternion,S0.setScalar(k));B.setMatrixAt(m,Mx);B.setColorAt(m++,cl)};
   mark(N.g.x,N.g.z,col,1+.5*N.pop);if(N.ci>=0&&c.left<=5)c.px.forEach((q,j)=>{if(q.on&&q!==N.g&&m<NM)mark(q.x,q.z,COL[j%7],.72)})}
  // what a ghost pointed at, for everybody to see
  if(c.st==='play'&&c.px.length){const cam=this.camera.position;for(const q of c.px)if(q.on&&q.pn>this.t&&m<NM){const k=clamp(Math.hypot(q.x-cam.x,q.z-cam.z)*.08,.9,3.4);Mx.compose(P0.set(q.x,OY+2.1+k*.5+.2*Math.sin(this.t*7+q.x),q.z),this.camera.quaternion,S0.setScalar(k));B.setMatrixAt(m,Mx);B.setColorAt(m++,ICE)}}
  A.count=n;B.count=m;for(const o of[A,B])if(o.count){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}},
};
