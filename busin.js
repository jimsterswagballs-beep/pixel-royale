// v104: from the launch into the match without a cut to black. The bus flies into a bank of cloud (it closes over the whole screen while the match is set
// up), the match starts inside it, and the camera comes out of the cloud next to the bus, swings round it over the island and ends in its usual place.
// Jumping: the bus kicks you out, the camera stays at the bus for a blink and then falls after you. Everybody who jumps leaves a puff at the door.
import * as THREE from 'three';
const ss=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},R=Math.random,IN=3.6,OUT=.75;
export function cloudWipe(){let f=document.getElementById('boardFade');if(!f){f=document.createElement('div');f.id='boardFade';document.body.appendChild(f)}if(!f.childElementCount){let s='<u></u>';for(let i=0;i<22;i++){const a=i*2.4,r=8+(i%5)*12;s+=`<i style="--x:${(50+Math.cos(a)*r).toFixed(1)}%;--y:${(50+Math.sin(a)*r).toFixed(1)}%;--dx:${(Math.cos(a)*(60+r)).toFixed(0)}vw;--dy:${(Math.sin(a)*(60+r)).toFixed(0)}vh;--s:${(52+(i*17)%34)}vmax;--d:${(i%7)*.03}s"></i>`}f.innerHTML=s}return f}
export const busMethods={
 busIntroStart(){this.busIn=0;this.busOut=null;for(const e of this.list)e.busWas=true;this.audio.play('dlWhoosh',null,.8);this.audio.play('jet',null,.5)},
 // on every machine: who has just left the bus
 busWatch(dt){
  if(this.busIn!==null&&this.busIn!==undefined){this.busIn+=dt;if(this.busIn>=IN||!this.me||this.me.drop!=='bus')this.busIn=null}
  const b=this.bus;if(!b)return;this.busKick=Math.max(0,(this.busKick||0)-dt*3.2);
  for(const e of this.list){const on=e.drop==='bus';if(e.busWas&&!on&&e.alive){const P=b.pos,own=e===this.me;this.busKick=1;
    for(let i=0;i<(own?16:7);i++)this.fx.puff(P.x+(R()-.5)*2,P.y-1.4,P.z+(R()-.5)*2,(R()-.5)*7-b.dx*4,-2-R()*4,(R()-.5)*7-b.dz*4,'#ffffff',.7+R()*.4,.8,2.4,.75,0,1.4);
    if(own){this.busOut={t:0,p:this.camera.position.clone(),q:this.camera.quaternion.clone()};this.audio.play('launch',null,.7);this.audio.play('whoosh',null,1);this.view.shake=Math.min(1,this.view.shake+.6);this.camera.fov=Math.min(112,this.camera.fov+22)}else this.audio.play('jump',P,.5)}e.busWas=on}
  // the bus itself: bobbing, a kick for everybody who jumps, white smoke behind it
  const m=this.busMesh;if(m&&m.visible){const t=this.t,k=this.busKick;m.position.y+=Math.sin(t*1.7)*.5+Math.sin(k*9)*k*.8;m.rotation.z=Math.sin(t*1.1)*.045+Math.sin(k*12)*k*.09;m.rotation.x=Math.sin(t*1.7+1)*.025;const q=1+Math.sin(k*10)*k*.10;m.scale.set(1/Math.sqrt(q),q,1/Math.sqrt(q));
   this.rideTick(dt);if(R()<dt*26)this.fx.puff(b.pos.x-b.dx*6+(R()-.5),b.pos.y-.6,b.pos.z-b.dz*6+(R()-.5),-b.dx*9,(R()-.5)*.8,-b.dz*9,'#ffffff',1.5,.7,2.2,.5,0,.6)}},
 // the camera, after its usual place is known
 busCam(cam,dt){
  const o=this.busOut;if(o){o.t+=dt;const u=o.t/OUT;if(u>=1||this.replay)this.busOut=null;else{const k=ss(u),b=this.bus;o.p.x+=b.dx*b.speed*dt*(1-u);o.p.z+=b.dz*b.speed*dt*(1-u);const p=cam.position.clone(),q=cam.quaternion.clone();cam.position.lerpVectors(o.p,p,k);cam.quaternion.copy(o.q).slerp(q,k)}}
  if(this.busIn===null||this.busIn===undefined||!this.me||this.me.drop!=='bus')return;
  const t=this.busIn,b=this.bus,u=t/IN,L=(a,c,k)=>a+(c-a)*k,k=ss(u*1.12),g=L(.55,Math.PI,k),r=L(13,26,ss(u)),h=L(-4.5,10,ss(u*1.1)),c=Math.cos(g),s=Math.sin(g);   // g: 0 in front of the bus, half a turn behind it
  const P=new THREE.Vector3(b.pos.x+(b.dx*c-b.dz*s)*r,b.pos.y+h,b.pos.z+(b.dz*c+b.dx*s)*r),M=(this._bm||(this._bm=new THREE.Matrix4())).lookAt(P,new THREE.Vector3(b.pos.x+b.dx*L(3,14,k),b.pos.y+L(3.6,-3,k),b.pos.z+b.dz*L(3,14,k)),new THREE.Vector3(0,1,0)),Q=new THREE.Quaternion().setFromRotationMatrix(M);
  const w=ss((u-.72)/.28);cam.position.lerpVectors(P,cam.position.clone(),w);cam.quaternion.copy(Q).slerp(cam.quaternion.clone(),w);cam.fov=L(cam.fov+Math.max(0,1-t*1.2)*26-10*(1-w),cam.fov,w);cam.up.set(0,1,0);
  if(t<1.5&&R()<dt*70){const d=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);this.fx.puff(P.x+d.x*9+(R()-.5)*14,P.y+d.y*9+(R()-.5)*9,P.z+d.z*9+(R()-.5)*14,-b.dx*22,0,-b.dz*22,'#ffffff',.9,2.4,2.6,.6*(1-t/1.5),0,.2)}}
};
