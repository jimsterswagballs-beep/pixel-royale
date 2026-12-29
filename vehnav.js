// v106: route finding for bots at the wheel. A coarse 4 m grid, worked out only where a search touches it: one layer for cars (dry, not steep, room for the
// body, roads are cheap) and one for boats (deep enough for the hull, nothing in the way). The layers forget themselves when the flood moves.
import * as W from './world.js';
const C=4,OFF=520,N=260,ST=[new Uint8Array(N*N),new Uint8Array(N*N)],HC=new Float32Array(N*N),HB=new Float32Array(N*N),RC=new Float32Array(N*N),G=new Float32Array(N*N),PAR=new Int32Array(N*N),SEEN=new Uint32Array(N*N),DONE=new Uint32Array(N*N);
let stamp=0,lvl=-99,warm=0;const bad=new Map();let now=0;
const cell=v=>Math.floor((v+OFF)/C),mid=i=>i*C-OFF+C/2;
// the ground never changes, so it is measured once; only what floats is looked at again when the sea has moved two metres
export function vehTime(t,y){now=t;if(Math.abs(y-lvl)>2){lvl=y;ST[1].fill(0)}}
export function vehReset(){lvl=-99;warm=0;ST[0].fill(0);HB.fill(-999);bad.clear()}
// measure a few cells ahead of time each frame, so the first trips do not stall the game
export function vehWarm(n){for(let k=0;k<n&&warm<N*N;warm++){const x=mid(warm%N),z=mid(warm/N|0);if(x*x+z*z<W.ISL*W.ISL){look(0,warm%N,warm/N|0);k++}}}
export function vehBad(x,z,s=20){bad.set(cell(z)*N+cell(x),now+s)}
function look(b,ix,iz,any){if(ix<1||iz<1||ix>=N-1||iz>=N-1)return 2;const i=iz*N+ix,y=W.FLOOD.y;if(b===2)return look(0,ix,iz,1)===1||look(1,ix,iz)===1||HC[i]<y&&HC[i]>-900&&!W.blocked(mid(ix),y+.15,mid(iz),1.9,1,.2)?1:2;let s=ST[b][i];
 if(b){let h=HB[i];const x=mid(ix),z=mid(iz);if(h<-900)h=HB[i]=Math.max(W.H(x,z)+.25,W.H(x+1.5,z),W.H(x-1.5,z),W.H(x,z+1.5),W.H(x,z-1.5));if(h>y-.5)return 2;if(!s)ST[1][i]=s=W.blocked(x,y+.15,z,1.9,1,.2)?2:1}
 else{if(!s){const x=mid(ix),z=mid(iz),h=W.roadH(x,z);HC[i]=h;s=2;if(h>.4){const[a,c]=h>W.H(x,z)+.05?[0,0]:W.slope(x,z);if(Math.hypot(a,c)<.8&&!W.blocked(x,h+.2,z,1.75,1.3,.6)){s=1;const d=W.roadDist(x,z);RC[i]=d<4?1:d<9?1.35:1.9}}ST[0][i]=s}if(!any&&HC[i]<y-.3)return 2}
 if(s===1&&bad.size){const e=bad.get(i);if(e!==undefined){if(e>now)return 2;bad.delete(i)}}return s}
const HI=[],HF=[];
function push(i,f){let k=HI.length;HI.push(i);HF.push(f);while(k){const p=k-1>>1;if(HF[p]<=f)break;HI[k]=HI[p];HF[k]=HF[p];k=p}HI[k]=i;HF[k]=f}
function pop(){const t=HI[0],i=HI.pop(),f=HF.pop(),n=HI.length;if(n){let k=0;for(;;){let c=2*k+1;if(c>=n)break;if(c+1<n&&HF[c+1]<HF[c])c++;if(HF[c]>=f)break;HI[k]=HI[c];HF[k]=HF[c];k=c}HI[k]=i;HF[k]=f}return t}
function near(b,x,z,R){const cx=cell(x),cz=cell(z);if(look(b,cx,cz)===1)return cz*N+cx;for(let r=1;r<=R;r++){let q=-1,bd=1e9;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r||look(b,cx+i,cz+j)!==1)continue;const d=(mid(cx+i)-x)**2+(mid(cz+j)-z)**2;if(d<bd){bd=d;q=(cz+j)*N+cx+i}}if(q>=0)return q}return-1}
// points from here to there, or null. The end is the closest place the car (or boat) can reach; .left is how far that is from the target
export function vehPath(boat,x,z,tx,tz,max=2600){
 const b=+boat,s=near(b,x,z,b===2?4:3),g=near(b,tx,tz,8);if(s<0||g<0)return null;stamp++;HI.length=HF.length=0;const gx=g%N,gz=g/N|0,h=i=>{const a=Math.abs(i%N-gx),c=Math.abs((i/N|0)-gz);return a+c-.59*Math.min(a,c)};
 G[s]=0;PAR[s]=-1;SEEN[s]=stamp;push(s,h(s));let n=0,best=s,bh=h(s),ok=false;
 while(HI.length){const q=pop();if(DONE[q]===stamp)continue;DONE[q]=stamp;const hq=h(q);if(hq<bh){bh=hq;best=q}if(q===g){ok=true;break}if(++n>max)break;const cx=q%N,cz=q/N|0;
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(!i&&!j||look(b,cx+i,cz+j)!==1)continue;if(i&&j&&(look(b,cx+i,cz)!==1||look(b,cx,cz+j)!==1))continue;const k=q+j*N+i;if(DONE[k]===stamp)continue;const v=G[q]+(i&&j?1.414:1)*(b?1:RC[k]||1);if(SEEN[k]!==stamp||v<G[k]){SEEN[k]=stamp;G[k]=v;PAR[k]=q;push(k,v+h(k))}}}
 if(!ok&&bh>h(s)*.5)return null;const p=[];for(let i=best;i!==-1;i=PAR[i])p.push([mid(i%N),mid(i/N|0)]);p.reverse();p.left=Math.hypot(p[p.length-1][0]-tx,p[p.length-1][1]-tz);return p}
