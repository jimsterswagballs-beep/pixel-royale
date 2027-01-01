// "Boss Rush": what the newest attacks look like: lids and steam, cuts of light, bits of mirror, knives that look out of the glass. Only looks; where it hurts is decided in rushplan.js.
import {clamp,lerp} from './data.js';
const OY=500,R=Math.random,PI=Math.PI;
// lids in a slice: how far out, and how far to the side (1 is the edge of the slice)
const LIDS=[[4.2,0],[7.4,-.52],[7.4,.52],[11.2,-.74],[11.4,0],[11.2,.74]];
export const rushSolid={
 // the lids of a slice. k: how long it has been warning. u above 0: they have blown off
 bzLids(x,z,w,k,u,dt){const t=this.t,p=this.camera.position;for(let i=0;i<LIDS.length;i++){const[r,s]=LIDS[i],a=w+s*.92,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r,sc=.85+.1*(i%3);if(Math.hypot(p.x-X,p.z-Z)<4)continue;if(!u){const h=k*k,j=Math.sin(t*(24+i*3)+i)*.09*h;this.bzM('lid',X,.03+Math.abs(Math.sin(t*(15+i)+i*2))*.34*h,Z,i,sc*Math.min(1,k*8),undefined,undefined,j,Math.sin(t*21+i*4)*.11*h);if(R()<dt*(3+20*h))this.fx.puff(X+(R()-.5)*1.2,OY+.25,Z+(R()-.5)*1.2,(R()-.5)*1.5,1+2.6*h,(R()-.5)*1.5,'#fff6ea',.55,.8,1.5,.5,0,1)}
   else{const v=9+i%3*1.6,y=v*u-15*u*u;if(y<-.1)continue;this.bzM('lid',X+Math.sin(a)*u*3.4,Math.max(.05,y),Z+Math.cos(a)*u*3.4,i+u*5,sc,undefined,undefined,u*(7+i),u*(i%2?5:-5))}}},
 // the whole slice blows at once, out to its real edge
 bzSteam(ev){const c=this.bz,fx=this.fx;(c.V||(c.V=[])).push({k:'lids',t:c.T,d:.62,x:ev.x,z:ev.z,w:ev.w});for(let i=0;i<34;i++){const a=ev.w+(R()*2-1)*ev.hf*.96,l=Math.sqrt(R())*ev.r*.97;fx.puff(ev.x+Math.sin(a)*l,OY+.2,ev.z+Math.cos(a)*l,Math.sin(a)*1.5,4+R()*5,Math.cos(a)*1.5,i%4?'#fff8ee':'#ffe2b8',.5+R()*.28,1.1+R()*.7,1.8,.34,0,1.6)}},
 // the tips of the knives come out of the glass, at the very places where they will fly. k: how close it is
 bzPeek(w,k){if(k<.25)return;const A=this.bz.arena,a=w.l?w.w:Math.abs(w.x)>A.hx?(w.x>0?-PI/2:PI/2):w.z>0?PI:0,s=Math.sin(a),o=Math.cos(a),m=w.r>1?Math.max(1,Math.round(w.r*2/1.6)):1,q=-1.9+2.3*clamp((k-.25)/.5,0,1)+.05*Math.sin(this.t*30)*k-(k>.86?(k-.86)*6:0);for(let i=0;i<m;i++){const e=w.r>1?-w.r+(i+.5)*2*w.r/m:0;this.bzMdir('eknife',w.x+o*e+s*q,1.1,w.z-s*e+o*q,s,0,o,.85,PI/2+.5)}},
 bzSolidFx(dt){const c=this.bz,T=c.T,V=c.V;c.calm=this.bzCalm();if(!V)return;for(let i=V.length-1;i>=0;i--){const v=V[i],a=T-v.t,u=a/v.d;if(u>=1){V.splice(i,1);continue}
   if(v.k==='lids')this.bzLids(v.x,v.z,v.w,1,Math.max(.01,a),dt);
   // a cut from one end of the line to the other. It runs along, gets thin, and glass jumps off the floor
   else if(v.k==='sl'){const dx=v.x1-v.x0,dz=v.z1-v.z0,L=Math.hypot(dx,dz)||1,w=Math.atan2(dx,dz),g=clamp(u*5,0,1),th=Math.pow(1-u,1.6);this.bzM('slash',lerp(v.x0,v.x1,g*.5),.5,lerp(v.z0,v.z1,g*.5),w,1.05*th,1.2*th+.02,L*g);for(let k=0;k<4;k++){const q=(k+.5)/4;this.bzGl(lerp(v.x0,v.x1,q),.6,lerp(v.z0,v.z1,q),2.2*th+.3,'#f9e84c',.45*th)}
    for(let k=0;k<12;k++){const q=(k+.5)/12,h=(k*7919%13)/13,sd=(k%2?1:-1)*(.3+h*1.1),y=(4.5+h*4)*a-15*a*a;if(q>g||y<0)continue;this.bzM('shard',lerp(v.x0,v.x1,q)+Math.cos(w)*sd*(1+a*3),y+.1,lerp(v.z0,v.z1,q)-Math.sin(w)*sd*(1+a*3),k+a*9,.7+h*.7,undefined,undefined,a*12+k,a*8,k%3?'#d8ccff':'#fff2a0')}}}},
};
