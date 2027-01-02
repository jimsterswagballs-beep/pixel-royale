// v133 "Boss Rush": the cutscenes. Every boss has a way in and a way out, the Encore has a beginning and an end, and the secret boss has the scene of the old game.
// This file is the clock and the camera. The scenes are in rushopen.js and rushfall.js, what they are made with is in rushstage.js.
// They run on the clock c.cut.t on every machine. The host decides when they are over; anybody can skip.
import * as THREE from 'three';
import {lerp} from './data.js';
import {BD} from './rushboss.js';
import {OY,AC0,acNew,ez,seg,rushStage} from './rushstage.js';
import {OPEN} from './rushopen.js';
import {FALL} from './rushfall.js';
import {CGCUT} from './rushcgcut.js';
import {CGEND} from './rushcgend.js';
const Mx=new THREE.Matrix4(),P1=new THREE.Vector3(),L1=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
export const CUT=Object.assign({},OPEN,FALL,CGCUT,CGEND);
export const rushCut={
 bzCutStart(k){const c=this.bz,Q=CUT[k];this.bzCutEnd();c.st='cut';c.t=0;c.dth=0;c.cutS=0;c.dlg=null;c.cp=null;c.cut={k,t:0,len:Q.len,n:0,ev:[...Q.ev].sort((a,b)=>a[0]-b[0]),H:c.B.map((b,i)=>Q.at&&Q.at[i]||[b.x,b.z])};c.B.forEach((b,i)=>{b.ac=acNew();b.dn=null;[b.x,b.z]=c.cut.H[i]});c.sunK=0;if(this.me.emote)this.stopEmote(this.me);for(const n of['rzI','rzT','rzA']){const o=document.getElementById(n);if(o)o.classList.remove('on')}},
 // over, skipped, or the match is left (off). Everything goes back to its place, and who has lost stays down
 bzCutEnd(off){const c=this.bz,q=c.cut;c.dkK=0;c.strobe=0;if(!q)return;const Q=CUT[q.k],a=this.audio;c.cut=null;c.cp=null;c.cutS=0;if(q.tap){const p=q.tap;try{p.gain.setTargetAtTime(0,a.ctx.currentTime,.07);setTimeout(()=>p.disconnect(),600)}catch(e){}}
  c.B.forEach((b,i)=>{this.bzAcOff(b);[b.x,b.z]=q.H[i];b.yaw=0;b.fc=1;b.ac=null});if(Q.rest)Q.rest(c.B,c);for(const b of c.B){b.gx=b.x;b.gz=b.z;b.gy=b.y;b.gw=b.yaw;if(b.v){b.bx=b.x;b.bz=b.z;b.v.sq=b.v.sv=b.v.st=b.v.ln=0}}if(c.arena.lan)for(const[m]of c.arena.lan)m.userData.on=1;this.bzDuck(1);if(Q.end&&!off)Q.end(this,q,c)},
 bzAcOff(b){b.y=0;b.hide=b.sil=b.sp0=b.wsp=b.pnt=b.fall=b.dm=b.gun=b.aux=0;b.scl=1},
 // the camera is set first, because everything flat is turned towards it: otherwise the first picture after a cut would show it from the side
 bzCutTick(dt){const c=this.bz,q=c.cut;if(c.wrm){c.wrm=0;const L=new Set();for(const k of[c.bi,'d'+c.bi,...c.bi===3?['eo','ee']:c.bi===6?['sec']:c.bi===11?['ls','boom','tbc']:c.bi===5&&this.bzNxt()===11?['steal']:[]])for(const n of CUT[k]&&CUT[k].warm||[])L.add(n);this.bzWarm([...L]);this.bzMoodWarm(c.bi)}
  if(!q||c.st!=='cut')return;const Q=CUT[q.k],cam=this.camera,S=Q.sh.find(o=>q.t<o[1]),cutTo=S&&S!==q.sh;q.sh=S;this.bzCutPose(cam.position,cam.quaternion);c.B.forEach((b,i)=>{this.bzAcOff(b);Object.assign(b.ac,AC0);b.yaw=0;b.fc=1;[b.x,b.z]=q.H[i]});Q.step(this,q,c,q.t,dt);if(cutTo){q.la=0;this.bzCutPose(cam.position,cam.quaternion)}while(q.n<q.ev.length&&q.t>=q.ev[q.n][0]){q.ev[q.n++][1](this,q,c);if(c.cut!==q)return}this.bzBitsRun(dt)},
 // shots: from, to, where the camera is at both ends, what it looks at at both ends (or a function), how wide it sees. A new shot is a hard cut. The shake is smooth, and as strong as the setting says
 bzCutPose(pos,quat){const c=this.bz,q=c.cut;if(!q)return false;const S=CUT[q.k].sh,s=S.find(o=>q.t<o[1])||S[S.length-1],w=seg(q.t,s[0],s[1]),u=ez(w)*.7+w*.3,k=Math.min(1,this.view.shake**2)*.2*(this.settings.shake||0),t=this.t,at=(v,i,o)=>{const f=typeof v[i]==='function'?v[i](this,c,q.t):v[i],g=typeof v[i+1]==='function'||!v[i+1]?f:v[i+1];return o.set(lerp(f[0],g[0],u),OY+lerp(f[1],g[1],u),lerp(f[2],g[2],u))};
  at(s,2,P1);if(s[4]!==q.fl){q.fl=s[4];q.la=0}at(s,4,L1);if(typeof s[4]==='function'){if(!q.la)q.la=L1.clone();else q.la.lerp(L1,1-Math.exp(-11*Math.min(.05,Math.max(0,q.t-(q.lt||0)))));L1.copy(q.la)}q.lt=q.t;P1.x+=Math.sin(t*31)*k;P1.y+=Math.sin(t*37+1)*k;P1.z+=Math.sin(t*34+2)*k;L1.y+=Math.sin(t*29)*k*.6;pos.copy(P1);quat.setFromRotationMatrix(Mx.lookAt(P1,L1,UP));q.fov=s[6];return true},
 // the name of the boss, the way the old game showed it
 bzCard(){const c=this.bz;c.inT=c.T;this.bzTitle(BD[c.bi],c.bi)},
};
Object.assign(rushCut,rushStage);
