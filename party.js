// v119: dance parties on the starter island. A floor lights up in front of the DJ booth, a mirror ball comes down, a song starts, and part of the crowd runs over to dance.
// Dance next to somebody and they join in.
import * as THREE from 'three';
import {EMOTE_BY} from './emote.js';
const R=Math.random,TAU=Math.PI*2,sm=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const SONGS=[['emote_jacks',.63158],['emote_rich',60/146.1],['emote_fella',.344858*2],['emote_tune',.55]],C=['#ff4f7b','#ffd23d','#3fd0ff','#7dff6a','#c58bff','#ff8a3d'].map(c=>new THREE.Color(c)),SPOT=[[6.6,6],[-11,-9]];
const note=ch=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.font='900 52px Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='rgba(8,20,60,.75)';x.strokeText(ch,32,34);x.fillStyle='#fff';x.fillText(ch,32,34);return new THREE.CanvasTexture(c)};
export const partyMethods={
 partyStart(){
  const In=this.crowd.filter(c=>c.in&&!(c.drop>0));this.pty={t:0,bt:.55,n:0,g:[]};const many=this.crowd.length>=22,spots=many?SPOT:SPOT.slice(0,1);
  spots.forEach(([X,Z],k)=>{const g=this.partySet(k),y=this.landH(X,Z);let top=y;for(const a of[-3,0,3])for(const b of[-3,0,3])top=Math.max(top,this.landH(X+a,Z+b));g.position.set(X,top+.05,Z);g.visible=true;this.pty.g.push(g);
   const free=In.filter(c=>!c.pt).sort((a,b)=>Math.hypot(a.x-X,a.z-Z)-Math.hypot(b.x-X,b.z-Z)).slice(0,Math.min(11,Math.ceil(In.length*(many?.35:.6))));free.forEach((c,i)=>this.partyJoin(c,k,i))});
  const app=this.input.app,A=app&&app.audio,[id,b]=SONGS[R()*SONGS.length|0],P=this.pty,o=(app&&app.settings||{}).emoOthers;P.bt=b;P.k=o==='Off'?0:o==='Quiet'?.35:1;
  if(A&&A.ctx&&P.k)A.playEmote(EMOTE_BY[id].audio,{local:true,pos:this.hero.position},.01).then(s=>{if(!s)return;if(this.pty!==P){s.stop();return}P.s=s;s.begin(0)});if(this.onParty)this.onParty()},
 partyJoin(c,k,i){const r=i<4?1.5:2.9,a=i<4?i*TAU/4+.4:(i-4)*TAU/7;c.pt={k,x:SPOT[k][0]+Math.cos(a)*r,z:SPOT[k][1]+Math.sin(a)*r,s:R()*5|0,on:0,ph:i%2};c.wait=0;c.join=null;if(c.em)this.emoStop(c)},
 partySet(k){const S=this.ptySet||(this.ptySet=[]);if(S[k])return S[k];const g=new THREE.Group(),n=7,m=new THREE.InstancedMesh(new THREE.BoxGeometry(1.02,.10,1.02),new THREE.MeshBasicMaterial({color:'#ffffff'}),n*n),M=new THREE.Matrix4();for(let i=0;i<n*n;i++){M.makeTranslation((i%n-3)*1.08,0,((i/n|0)-3)*1.08);m.setMatrixAt(i,M);m.setColorAt(i,C[i%6])}m.frustumCulled=false;g.add(m);
  const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(.62,2),new THREE.MeshLambertMaterial({color:'#e8f2ff',emissive:'#5a7ab0',flatShading:true}));g.add(ball);const rope=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,6,5),new THREE.MeshBasicMaterial({color:'#20283c'}));g.add(rope);
  const beams=[];for(let i=0;i<5;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(.05,.85,6.4,12,1,true),new THREE.MeshBasicMaterial({color:C[i],transparent:true,opacity:.20,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));c.geometry.translate(0,-3.2,0);g.add(c);beams.push(c)}
  const nt=this.ptyN||(this.ptyN=[note('\u266A'),note('\u266B')]),notes=[];for(let i=0;i<7;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:nt[i%2],color:C[i%6],transparent:true,depthWrite:false}));s.scale.setScalar(.7);g.add(s);notes.push(s)}
  g.userData={m,ball,rope,beams,notes};g.visible=false;this.scene.add(g);return S[k]=g},
 partyTick(dt){
  if(this.dep){if(this.pty)this.partyEnd();return}const P=this.pty,app=this.input.app;
  if(!P){if(!(app&&app.inter))return;let n=0;for(const c of this.crowd)if(c.in&&!(c.drop>0))n++;this.ptyW=(this.ptyW||0)+dt;if(n>=3&&this.ptyW>(this.crowd.length<8?6:5))this.partyStart();return}
  P.t+=dt;const b=P.t/P.bt,f=b%1,i0=Math.floor(b),up=sm(P.t/.8);let near=99;
  P.g.forEach((g,k)=>{const U=g.userData;near=Math.min(near,Math.hypot(this.hero.position.x-g.position.x,this.hero.position.z-g.position.z)+k*6);g.scale.setScalar(Math.max(.01,up));
   if(P.n!==i0||P.t<.1){const c=PC;for(let i=0;i<49;i++){const x=i%7,z=i/7|0,q=[x+z,Math.max(Math.abs(x-3),Math.abs(z-3)),x,z][(i0>>2)%4];c.copy(C[(q+i0)%6]).multiplyScalar((x+z+i0)%2?.95:.42);U.m.setColorAt(i,c)}U.m.instanceColor.needsUpdate=true}
   const y=5.2+3*(1-sm(P.t/1.4));U.ball.position.y=y;U.ball.rotation.y+=dt*1.1;U.rope.position.y=y+3;U.beams.forEach((m,i)=>{m.position.y=y;const a=P.t*.8+i*TAU/5;m.rotation.set(Math.cos(a)*.55,0,Math.sin(a)*.55);m.material.opacity=.05+.10*Math.pow(1-f,2)});
   U.notes.forEach((s,i)=>{const u=((P.t*.32+i/7)%1),a=i*2.4;s.position.set(Math.cos(a)*(2.6+Math.sin(P.t+i)*.4),1.2+u*3.4,Math.sin(a)*(2.6+Math.cos(P.t+i)*.4));s.material.opacity=Math.min(1,u*5)*(1-u)})});P.n=i0;
  if(P.s){{const q=this.emoOf('me'),w=q&&EMOTE_BY[q.id].audio?.06:1;P.duck=(P.duck===undefined?1:P.duck)+(w-(P.duck===undefined?1:P.duck))*Math.min(1,dt*4)}P.s.gain=.95*P.k*P.duck*Math.max(.14,1/(1+Math.pow(near/9,2)));this.emoEars();this.input.app.audio.tickEmotes()}},
 // one dancer of the party; true when it took care of him
 partyDancer(c,dt,cam){
  const q=c.pt,P=this.pty;if(!q||!P)return false;const dx=q.x-c.x,dz=q.z-c.z,d=Math.hypot(dx,dz),fl=P.g[q.k].position.y+.05;let y,sy=1,rz=0,py=.88,sx=1;
  if(d>.12&&!q.on){const st=Math.min(d,5.2*dt);c.x+=dx/d*st;c.z+=dz/d*st;const w=Math.abs(Math.sin(this.t*12+c.ph));py+=w*.16;sy=1+(w-.5)*.2;rz=Math.sin(this.t*12+c.ph)*.1;y=this.landH(c.x,c.z);if(d<4)y=Math.max(y,fl)}
  else{q.on=1;const b=P.t/P.bt+q.ph,f=b%1,s=Math.sin(b*Math.PI),h=Math.abs(s),n=Math.floor(b);y=fl;
   if(q.s===0){py+=h*.42;sy=1+.16*h-.16*Math.pow(1-f,4);rz=s*.10}else if(q.s===1){c.sw=(s*.32);rz=-s*.26;sy=1+.07*Math.cos(b*TAU)}else if(q.s===2){sx=Math.cos(sm(f)*Math.PI*(n%4===3?2:0))||.02;py+=.12*h;rz=(n%2?.16:-.16)*sm(f*3);sy=1-.12*Math.pow(1-f,3)}else if(q.s===3){sy=1-.24*Math.pow(1-f,2);rz=(n%4<2?.2:-.2)*sm(f*2);py+=.05}else{py+=n%4===3?Math.sin(f*Math.PI)*.95:h*.12;sx=n%4===3?Math.cos(f*TAU)||.02:1;rz=s*.14;sy=1+.08*h}}
  c.g.position.set(c.x+(q.s===1&&q.on?c.sw:0),y+c.h+c.drop,c.z);c.plane.scale.set(Math.pow(sy,-.72)*sx,sy,1);c.plane.position.y=py+(sy-1)*1.05;c.plane.rotation.z=rz;c.plane.rotation.y=Math.atan2(cam.x-c.x,cam.z-c.z);return true},
 partyEnd(){const P=this.pty;this.pty=null;this.ptyW=0;if(!P)return;if(P.s)P.s.stop();for(const g of P.g)g.visible=false;for(const c of this.crowd)c.pt=null}
};
const PC=new THREE.Color();
