// v128: the paint box behind "Draw yourself". A drawing is a body (colour, outline, pattern) and a list of strokes on three layers: 0 front (over everything), 1 middle (painted on the body, inside
// its lines) and 2 back (behind the body). A stroke is [colour, bits, x,y, x,y, ...]. Nothing here is random: a stroke always paints the same way, so every machine shows the same character.
import {mulberry32} from './data.js';
const T='1962,49,234,67,213,106,180,64,11,55,162,58,50,40,144,49,89,28,132,40,110,25,123,34,128,22,114,28,146,19,105,28,155,19,99,25,164,19,93,22,173,19,84,22,182,19,78,22,188,16,75,19,197,13,75,16,203,13,69,16,206,16,63,16,212,13,63,16,212,13,63,13,218,13,57,13,221,13,57,13,221,13,57,13,224,10,54,13,227,13,51,13,227,13,51,13,227,13,48,13,233,13,45,13,233,13,45,13,233,13,42,13,239,10,42,13,239,10,42,13,239,10,39,13,242,10,39,13,242,10,36,16,242,10,36,13,245,10,36,13,245,10,36,10,248,10,36,10,248,10,36,10,248,10,36,10,248,10,33,13,248,10,33,13,248,10,33,13,248,10,33,10,248,13,33,10,248,13,33,10,248,13,33,10,248,10,36,13,245,10,36,13,242,13,39,10,242,13,39,10,242,13,39,10,242,10,42,10,239,13,42,13,236,13,42,13,236,13,42,13,236,10,48,13,230,13,48,13,230,13,48,16,224,16,51,13,224,13,54,16,218,16,57,16,215,13,60,19,209,16,63,16,206,16,69,16,203,16,72,19,194,16,78,19,188,16,84,19,179,22,87,22,170,22,93,25,158,25,102,25,146,25,111,28,134,28,120,31,122,25,132,34,107,25,144,37,89,28,156,40,65,37,162,10,3,40,26,61,165,13,9,109,171,13,18,82,6,13,171,13,30,43,30,16,174,10,99,16,177,10,99,16,177,10,99,13,180,13,93,13,183,13,93,13,183,13,93,13,186,10,93,10,189,10,1704'.split(',').map(Number);
export const BODY=['#ffffff','#ff5a5a','#ff9a3a','#ffd83a','#a8e83a','#3ac86a','#3ad8c8','#6ac8ff','#4a7aff','#9a6aff','#ff8ad0','#b0754a','#a8b0c4','#4a5478'];
// the first eight are the old pens and keep their places, because older drawings and the bots use them
export const PEN=['#101018','#ffffff','#ff3a3a','#ff9a2a','#ffd83a','#2ab84a','#2a7aff','#ff6ab8','#3a3f52','#6a7288','#a8b0c4','#dde3f0','#8a1020','#c81e3a','#ff7a7a','#ffb8d8','#ff3a9a','#c01a7a','#7a2ad8','#a86aff','#d8b8ff','#4a1a8a','#1a2a8a','#0a5ad8','#6ac8ff','#b8e8ff','#0a7a8a','#1ac8c0','#8affe8','#0a5a2a','#7ae05a','#c8ff8a','#6a8a1a','#fff2a0','#ffc400','#d85a00','#ffc08a','#4a2a14','#8a5228','#c89058','#f0d0a8','#e8a878'];
export const PENSHOW=[0,8,9,10,11,1,12,13,2,14,7,16,17,15, 21,18,19,20,22,23,6,24,25,26,27,28,29,5, 30,31,32,33,4,34,3,35,36,40,41,39,38,37];
export const BODYSHOW=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,...[0,8,9,11,12,13,2,14,15,16,18,20,21,22, 23,25,26,28,29,30,31,33,34,35,36,40,41,37].map(i=>1000+parseInt(PEN[i].slice(1),16))];
const hex=n=>'#'+(n-1000).toString(16).padStart(6,'0');
export const pcol=i=>i>=1000?hex(i):PEN[i],bcol=i=>i>=1000?hex(i):BODY[i];
const okc=(i,L)=>Number.isInteger(i)&&i>=0&&(i<L.length||i>=1000&&i<=1000+0xffffff);
// bits: 0-2 size, 3-7 brush, 8-9 layer, 10 mirrored, 11 smoothed, 12 filled
export const Z=[1.6,3,6.5,10,16,.9],ZSHOW=[5,0,1,2,3,4],SZ=[22,32,44,62,88,14];
// the body fills 0 to 100. TIGHT is just that square, WIDE leaves room around it for wings, tails and tall hats
export const TIGHT={x:0,y:0,s:100},WIDE={x:25,y:42,s:150};
const stSize=s=>(SZ[s[1]&7]||32)*(STAMPS[s[4]]&&STAMPS[s[4]][1]===2?1.6:1);
export const BR={pen:0,marker:1,pixel:2,spray:3,chalk:4,dots:5,dash:6,rainbow:7,glow:8,fur:9,brush:10,stars:11,inked:12,rub:13,stamp:14,zig:15,bubble:16,spikes:17,candy:18,fill:19};
export const BRSHOW=[['pen','Pen'],['brush','Brush'],['marker','Marker'],['pixel','Pixel'],['chalk','Chalk'],['spray','Spray'],['inked','Outlined'],['glow','Glow'],['rainbow','Rainbow'],['candy','Candy'],['dash','Stitches'],['dots','Dots'],['zig','Zigzag'],['spikes','Spikes'],['fur','Fur'],['stars','Stars'],['bubble','Bubbles'],['rub','Eraser']];
export const bits=(z,b,l,mir,sm,fil)=>z|b<<3|l<<8|(mir?1024:0)|(sm?2048:0)|(fil?4096:0),layerOf=s=>s[1]>>8&3;
export const LIM=13800,MAXS=400;
const cv=w=>{const c=document.createElement('canvas');c.width=c.height=w;return c};
let KIND=null;function kind(){if(KIND)return KIND;KIND=new Uint8Array(1e4);let i=0;for(const q of T){KIND.fill(q%3,i,i+(q/3|0));i+=q/3|0}return KIND}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),SM=new Map();
const small=(want,col)=>{const id=want+col;let c=SM.get(id);if(c)return c;if(SM.size>80)SM.clear();c=cv(100);const x=c.getContext('2d'),d=x.createImageData(100,100),k=kind(),q=rgb(col);for(let i=0;i<1e4;i++)if(want===3?k[i]:k[i]===want){d.data[i*4]=q[0];d.data[i*4+1]=q[1];d.data[i*4+2]=q[2];d.data[i*4+3]=255}x.putImageData(d,0,0);SM.set(id,c);return c};
const mix=(h,to,a)=>{const p=rgb(h),q=rgb(to);return`rgb(${p.map((v,i)=>Math.round(v+(q[i]-v)*a)).join()})`},hue=h=>{const[r,g,b]=rgb(h),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;return!d?0:60*(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4)};
export const dark=h=>{const[r,g,b]=rgb(h);return r*.3+g*.59+b*.11<105};
const TAU=Math.PI*2,star=(x,cx,cy,r,a)=>{x.beginPath();for(let i=0;i<10;i++){const t=a+i*TAU/10,q=i%2?r*.45:r;x.lineTo(cx+Math.sin(t)*q,cy-Math.cos(t)*q)}x.closePath();x.fill()};
// ================================================================== stickers: drawn for this game, in a box from -50 to 50. c your colour, d darker, l lighter, w white, k black, - no fill
const O=(x,y,r,q=r)=>`M${x-r} ${y}a${r} ${q} 0 1 0 ${2*r} 0a${r} ${q} 0 1 0 ${-2*r} 0z`,two=f=>f(-1)+f(1);
export const STAMPS=[
 ['Round eyes',0,[['w',two(s=>O(s*24,0,20))],['c',two(s=>O(s*24+3,2,11)),0],['k',two(s=>O(s*24+4,3,6)),0],['w',two(s=>O(s*24,-3,3.5)),0]]],
 ['Shiny eyes',0,[['k',two(s=>O(s*24,0,17,24)),0],['c',two(s=>O(s*24,7,12,14)),0],['w',two(s=>O(s*24-5,-9,6.5)+O(s*24+6,8,3.5)),0]]],
 ['Sleepy eyes',0,[['w',two(s=>O(s*24,2,19))],['k',two(s=>O(s*24,9,7)),0],['c',two(s=>`M${s*24-20} 4a20 20 0 0 1 40 0z`)]]],
 ['Angry eyes',0,[['w',`M-46 -14L-6 2a20 17 0 0 1 -40 2zM46 -14L6 2a20 17 0 0 0 40 2z`],['c',two(s=>O(s*22,6,7)),0],['-',`M-48 -24L-4 -4M48 -24L4 -4`,9]]],
 ['Happy eyes',0,[['-',two(s=>`M${s*25-16} 8q16 -30 32 0`),9]]],
 ['One big eye',0,[['w',O(0,0,38)],['c',O(4,2,21),0],['k',O(6,3,12),0],['w',O(-2,-6,6),0]]],
 ['Grin',0,[['w','M-42 -14q42 14 84 0q-6 36 -42 36t-42 -36z'],['-','M-37 4q37 13 74 0M-20 -9v26M0 -7v28M20 -9v26',3.5]]],
 ['Tongue out',0,[['k','M-34 -14h68q-4 34 -34 34t-34 -34z'],['c','M-14 6q14 -10 28 0v18q-2 14 -14 14t-14 -14z'],['-','M0 8v14',3]]],
 ['Fangs',0,[['k','M-36 -10q36 12 72 0q-8 26 -36 26t-36 -26z'],['w','M-24 -7l7 20l8 -17zM24 -7l-7 20l-8 -17z',3]]],
 ['Moustache',0,[['c','M0 -8q-14 -16 -28 -2q-8 8 -20 2q4 22 24 20q18 -2 24 -12q6 10 24 12q20 2 24 -20q-12 6 -20 -2q-14 -14 -28 2z']]],
 ['Beard',0,[['c','M-44 -34q8 22 24 18q20 -10 40 0q16 4 24 -18q8 48 -14 58l-6 -4l-8 16l-8 -8l-8 16l-8 -16l-8 8l-8 -16l-6 4q-22 -10 -14 -58z'],['k','M-13 -4q13 14 26 0z',0]]],
 ['Glasses',0,[['l',two(s=>O(s*24,0,19)),7,.35],['-','M-5 -3q5 -5 10 0M-43 -3l-7 -5M43 -3l7 -5',7]]],
 ['Shades',0,[['c','M-48 -14h96v6l-6 2q-2 24 -20 24t-19 -22h-6q-1 22 -19 22t-20 -24l-6 -2z'],['w','M-34 -4l8 0l-10 12zM12 -4l8 0l-10 12z',0,.8]]],
 ['Crown',0,[['c','M-40 30l-6 -56l24 22l22 -36l22 36l24 -22l-6 56z'],['d','M-40 30l-2 -14h84l-2 14z'],['w',O(-22,8,4)+O(0,4,6)+O(22,8,4),3]]],
 ['Top hat',0,[['c','M-26 24l-5 -66q31 -8 62 0l-5 66z'],['d','M-27 10h54l-1 14h-52z'],['c','M-48 24q48 14 96 0v10q-48 14 -96 0z']]],
 ['Cap',0,[['c','M-36 14q-2 -46 36 -46t36 46q-36 -10 -72 0z'],['d','M-36 14q36 -12 86 4q0 12 -14 10q-36 -8 -72 -4z'],['w',O(0,-33,4),4]]],
 ['Party hat',0,[['c','M-30 38L0 -36L30 38q-30 10 -60 0z'],['w',O(-10,20,5)+O(10,26,5)+O(2,0,5),0],['l',O(0,-38,9)]]],
 ['Beanie',0,[['c','M-38 18q0 -46 38 -46t38 46z'],['l','M-44 14h88v18h-88z'],['-','M-28 14v18M-12 14v18M4 14v18M20 14v18',3],['w',O(0,-34,10)]]],
 ['Bow',0,[['c','M0 0Q-20 -30 -44 -24Q-50 0 -44 24Q-20 30 0 0Q20 -30 44 -24Q50 0 44 24Q20 30 0 0z'],['d',O(0,0,10)]]],
 ['Halo',0,[['-',O(0,0,40,13),17],['=',O(0,0,40,13),9]]],
 ['Cat ears',0,[['c','M-46 34l4 -66l36 42zM46 34l-4 -66l-36 42z'],['l','M-38 14l2 -30l18 21zM38 14l-2 -30l-18 21z',0]]],
 ['Bunny ears',0,[['c',two(s=>`M${s*8} 44Q${s*4} -50 ${s*24} -48Q${s*44} -40 ${s*26} 44z`)],['l',two(s=>`M${s*14} 34Q${s*12} -34 ${s*23} -36Q${s*34} -30 ${s*21} 34z`),0]]],
 ['Horns',0,[['c',two(s=>`M${s*14} 30Q${s*46} 24 ${s*42} -36Q${s*26} -8 ${s*8} 4z`)],['-',two(s=>`M${s*24} 0l${s*8} 12M${s*32} -10l${s*7} 7`),3]]],
 ['Antennae',0,[['-','M-10 44Q-12 0 -30 -24M10 44Q12 0 30 -24',6],['c',two(s=>O(s*32,-32,12))]]],
 ['Spiky hair',0,[['c','M-46 34L-50 0L-34 8L-38 -30L-16 -4L-10 -46L8 -8L26 -40L26 0L46 -20L40 10L50 8L46 34Q0 6 -46 34z']]],
 ['Curly hair',0,[['c','M-44 34a13 13 0 0 1 -2 -24a14 14 0 0 1 8 -24a15 15 0 0 1 24 -14a16 16 0 0 1 28 0a15 15 0 0 1 24 14a14 14 0 0 1 8 24a13 13 0 0 1 -2 24q-44 -26 -88 0z'],['-','M-28 0q6 -10 12 0M-6 -14q6 -10 12 0M16 0q6 -10 12 0',3.5]]],
 ['Headphones',0,[['-','M-38 14Q-40 -38 0 -38T38 14',14],['=','M-38 14Q-40 -38 0 -38T38 14',6],['d',two(s=>O(s*38,18,11,18))]]],
 ['Bow tie',0,[['c','M0 0L-40 -20V20zM0 0L40 -20V20z'],['l','M-8 -9h16v18h-16z']]],
 ['Tie',0,[['c','M-10 -44h20l4 12l-8 8l12 50l-18 20l-18 -20l12 -50l-8 -8z'],['-','M-12 14l24 -14M-14 26l26 -15',4]]],
 ['Scarf',0,[['c','M14 4l22 40l-18 4l-14 -36z'],['c','M-46 -14q46 20 92 0q6 14 0 20q-46 20 -92 0q-6 -8 0 -20z'],['-','M-28 -4v14M-10 0v14M10 0v14M28 -4v14',3]]],
 ['Star',0,[['c','M0 -42L12 -13L43 -11L19 9L27 39L0 22L-27 39L-19 9L-43 -11L-12 -13z']]],
 ['Heart',0,[['c','M0 38C-60 -4 -36 -42 -14 -34Q-4 -30 0 -18Q4 -30 14 -34C36 -42 60 -4 0 38z'],['w','M-26 -16q4 -8 12 -7q-8 4 -9 11z',0]]],
 ['Lightning',0,[['c','M8 -46L-26 6H-4L-12 46L28 -10H4L18 -46z']]],
 ['Flower',0,[['c',[0,1,2,3,4].map(i=>O(Math.round(Math.sin(i*TAU/5)*22),Math.round(-Math.cos(i*TAU/5)*22),15)).join('')],['l',O(0,0,12)]]],
 ['Bat wings',2,[['c',two(s=>`M${s*4} 0L${s*26} -36L${s*50} -30Q${s*42} -8 ${s*48} 18Q${s*36} 6 ${s*30} 24Q${s*20} 8 ${s*12} 24z`)],['-',two(s=>`M${s*26} -36L${s*30} 22M${s*26} -36L${s*13} 20`),3]]],
 ['Feather wings',2,[['c',two(s=>`M${s*4} 10Q${s*6} -38 ${s*48} -40Q${s*52} -22 ${s*42} -16Q${s*46} -2 ${s*34} 2Q${s*34} 14 ${s*24} 14Q${s*20} 26 ${s*4} 24z`)],['-',two(s=>`M${s*42} -16Q${s*28} -20 ${s*22} -10M${s*34} 2Q${s*24} -2 ${s*18} 6`),3]]],
 ['Cape',2,[['c','M-22 -44h44Q48 0 46 42L30 34L16 46L0 36L-16 46L-30 34L-46 42Q-48 0 -22 -44z'],['-','M-12 -30Q-22 0 -20 32M12 -30Q22 0 20 32',3]]],
 ['Tail',2,[['-','M-40 34Q20 44 18 6T40 -26',18],['=','M-40 34Q20 44 18 6T40 -26',10],['l',O(40,-30,9)]]],
 ['Backpack',2,[['c','M-34 -26q0 -18 34 -18t34 18v62q0 8 -8 8h-52q-8 0 -8 -8z'],['d','M-24 8h48v26h-48z'],['-','M-10 8v8h20v-8',4]]],
 ['Jet pack',2,[['l',two(s=>`M${s*8} -30q${s*13} -20 ${s*26} 0v50h${s*-26}z`)],['c',two(s=>`M${s*10} 20h${s*22}l${s*4} 10h${s*-30}z`)],['#ff9a2a',two(s=>`M${s*12} 30h${s*18}l${s*-9} 20z`),3]]]];
const PC=new Map(),p2=d=>{let p=PC.get(d);if(!p)PC.set(d,p=new Path2D(d));return p};
export function stampAt(x,id,col,cx,cy,size,rot,k=1){const S=STAMPS[id];if(!S)return;x.save();x.translate(cx*k,cy*k);x.rotate(rot*Math.PI/12);x.scale(size*k/100,size*k/100);x.lineCap=x.lineJoin='round';for(const[f,d,w=5.5,al=1]of S[2]){const p=p2(d),c=f==='c'||f==='='?col:f==='d'?mix(col,'#000000',.3):f==='l'?mix(col,'#ffffff',.45):f==='w'?'#ffffff':f==='k'?'#101018':f;x.globalAlpha=al;if(f==='='){x.strokeStyle=col;x.lineWidth=w;x.stroke(p)}else{if(f!=='-'){x.fillStyle=c;x.fill(p)}x.globalAlpha=1;if(w){x.strokeStyle='#101018';x.lineWidth=w;x.stroke(p)}}}x.restore()}
// ================================================================== brushes
let left=1e9;   // a drawing made to be slow runs out of dots
const walk=(P,step,f)=>{let d=0,nx=0,n=0;if(P.length<4){f(P[0],P[1],0,0,0);return}for(let i=2;i<P.length;i+=2){const x0=P[i-2],y0=P[i-1],dx=P[i]-x0,dy=P[i+1]-y0,L=Math.hypot(dx,dy);if(!L)continue;const a=Math.atan2(dy,dx);while(nx<=d+L){if(left--<0)return;const t=(nx-d)/L;f(x0+dx*t,y0+dy*t,a,n++,nx);nx+=step}d+=L}if(!n)f(P[0],P[1],0,0,0)};
const trace=(x,P,k,sm)=>{x.beginPath();x.moveTo(P[0]*k,P[1]*k);const n=P.length;if(n<4){x.lineTo(P[0]*k+.01,P[1]*k);return}if(sm&&n>4){for(let i=2;i<n-2;i+=2)x.quadraticCurveTo(P[i]*k,P[i+1]*k,(P[i]+P[i+2])/2*k,(P[i+1]+P[i+3])/2*k);x.lineTo(P[n-2]*k,P[n-1]*k)}else for(let i=2;i<n;i+=2)x.lineTo(P[i]*k,P[i+1]*k)};
function one(x,s,k){const v=s[1],b=v>>3&31,col=pcol(s[0]),P=s.slice(2),w=Z[v&7]||3;
 if(b===BR.stamp){stampAt(x,P[2],col,P[0],P[1],stSize(s),P[3]||0,k);return}
 // v129: a filled area is one closed line, holes and all
 if(b===BR.fill){x.save();x.fillStyle=col;x.beginPath();for(let i=0;i<P.length;i+=2)x.lineTo(P[i]*k,P[i+1]*k);x.closePath();x.fill('evenodd');x.restore();return}
 const sm=v&2048,go=()=>{trace(x,P,k,sm);x.stroke()},r=mulberry32((P[0]*7919+P[1]*104729+s[0]*31+b*7)>>>0),dot=(a,c,q)=>{x.beginPath();x.arc(a*k,c*k,q*k,0,TAU);x.fill()};r();
 x.save();x.lineCap=x.lineJoin='round';x.strokeStyle=x.fillStyle=col;x.lineWidth=w*k;if(b===BR.rub)x.globalCompositeOperation='destination-out';
 if(v&4096){trace(x,P,k,sm);x.closePath();x.fill()}
 if(b===BR.marker){x.globalAlpha=.5;x.lineCap='square';x.lineWidth=w*1.5*k;go()}
 else if(b===BR.pixel){const g=Math.max(1,Math.round(w)),h=new Set();walk(P,g*.4,(a,c)=>{const i=Math.floor(a/g),j=Math.floor(c/g),q=i*1000+j;if(!h.has(q)){h.add(q);x.fillRect(i*g*k,j*g*k,g*k,g*k)}})}
 else if(b===BR.spray)walk(P,Math.max(.8,w*.35),(a,c)=>{for(let i=0;i<7;i++){const t=r()*TAU,q=Math.sqrt(r())*w*1.3;dot(a+Math.cos(t)*q,c+Math.sin(t)*q,.32+r()*.3)}});
 else if(b===BR.chalk){x.globalAlpha=.8;const n=3+w*.9|0;walk(P,Math.max(.55,w*.12),(a,c)=>{for(let i=0;i<n;i++){const t=r()*TAU,q=Math.sqrt(r())*w*.62,z=(.3+r()*.55)*k;x.fillRect((a+Math.cos(t)*q)*k,(c+Math.sin(t)*q)*k,z,z)}})}
 else if(b===BR.dots)walk(P,w*1.7+.6,(a,c)=>dot(a,c,w*.55));
 else if(b===BR.dash){x.lineCap='butt';if(P.length<4)dot(P[0],P[1],w/2);else{x.setLineDash([(w*1.4+1)*k,(w+1)*k]);go()}}
 else if(b===BR.rainbow){const h=hue(col);walk(P,Math.max(.4,w*.16),(a,c,t,i,d)=>{x.fillStyle=`hsl(${(h+d*5)%360|0},95%,60%)`;dot(a,c,w/2)})}
 else if(b===BR.glow){x.shadowColor=col;x.shadowBlur=(w*1.6+2)*k;go();go();x.shadowBlur=0;x.strokeStyle=mix(col,'#ffffff',.75);x.lineWidth=w*.45*k;go()}
 else if(b===BR.fur){x.lineWidth=Math.max(.6,w*.12)*k;walk(P,Math.max(.4,w*.13),(a,c,t)=>{const u=t+(r()-.5)*4.4,q=w*(.55+r()*.6);x.strokeStyle=r()<.3?mix(col,'#000000',.28):r()<.3?mix(col,'#ffffff',.3):col;x.beginPath();x.moveTo(a*k,c*k);x.lineTo((a+Math.cos(u)*q)*k,(c+Math.sin(u)*q+q*.25)*k);x.stroke()})}
 else if(b===BR.brush){x.lineWidth=Math.max(.6,w*.22)*k;const q=w*.5;walk(P,Math.max(.3,w*.09),(a,c)=>{x.beginPath();x.moveTo((a-q*.8)*k,(c+q*.6)*k);x.lineTo((a+q*.8)*k,(c-q*.6)*k);x.stroke()})}
 else if(b===BR.stars)walk(P,w*1.9+1.4,(a,c)=>star(x,a*k,c*k,(w*.9+.7)*k,r()*1.2));
 else if(b===BR.inked){x.strokeStyle='#101018';x.lineWidth=(w+2.6)*k;go();x.strokeStyle=col;x.lineWidth=w*k;go()}
 else if(b===BR.zig){const q=w*.8+.8;x.lineWidth=Math.max(.9,w*.36)*k;x.beginPath();walk(P,q*.95,(a,c,t,i)=>{const g=i%2?q:-q,X=(a-Math.sin(t)*g)*k,Y=(c+Math.cos(t)*g)*k;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.lineTo(P[P.length-2]*k+.01,P[P.length-1]*k);x.stroke()}
 else if(b===BR.bubble){walk(P,w*1.1+.8,(a,c)=>{const q=w*(.35+r()*.5)+.4,X=a+(r()-.5)*w,Y=c+(r()-.5)*w;x.globalAlpha=.3;dot(X,Y,q);x.globalAlpha=1;x.lineWidth=Math.max(.5,w*.1)*k;x.beginPath();x.arc(X*k,Y*k,q*k,0,TAU);x.stroke();x.beginPath();x.arc(X*k,Y*k,q*.6*k,3.4,4.5);x.stroke()})}
 else if(b===BR.spikes){const q=w*.55+.5;walk(P,q*1.5,(a,c,t)=>{const C=Math.cos(t),S=Math.sin(t);x.beginPath();x.moveTo((a-C*q)*k,(c-S*q)*k);x.lineTo((a+S*q*2.6)*k,(c-C*q*2.6)*k);x.lineTo((a+C*q)*k,(c+S*q)*k);x.closePath();x.fill()});x.lineWidth=Math.max(.8,w*.25)*k;go()}
 else if(b===BR.candy){go();x.strokeStyle='#ffffff';x.lineCap='butt';x.lineWidth=w*.98*k;x.setLineDash([(w*.5+.5)*k,(w*.7+.7)*k]);x.lineDashOffset=-(w*.5)*k;if(P.length>3)go()}
 else go();x.restore()}
export function stroke(x,s,k){one(x,s,k);if(s[1]&1024){x.save();x.translate(99*k,0);x.scale(-1,1);one(x,s,k);x.restore()}}
// ================================================================== the body
export const PATS=['Plain','Spots','Stripes','Bars','Checks','Half','Belly','Fade','Camo','Stars','Zigzag','Dipped'];
const pat=(x,n,col,k)=>{x.save();x.scale(k,k);x.fillStyle=x.strokeStyle=col;const D=(a,b,r,q=r)=>{x.beginPath();x.ellipse(a,b,r,q,0,0,TAU);x.fill()};
 if(n===1)for(let j=0;j<9;j++)for(let i=0;i<8;i++)D(i*14+(j%2)*7,j*11+4,3.6);else if(n===2)for(let j=0;j<8;j++)x.fillRect(0,j*13+5,100,6);else if(n===3)for(let i=0;i<9;i++)x.fillRect(i*13,0,6,100);else if(n===4){for(let j=0;j<10;j++)for(let i=0;i<10;i++)if((i+j)%2)x.fillRect(i*10,j*10,10,10)}
 else if(n===5)x.fillRect(49.5,0,51,100);else if(n===6)D(49.5,62,27,25);else if(n===7){const g=x.createLinearGradient(0,14,0,88);g.addColorStop(0,col+'00');g.addColorStop(1,col);x.fillStyle=g;x.fillRect(0,0,100,100)}
 else if(n===8){const r=mulberry32(77);for(let i=0;i<17;i++){const a=r()*100,b=r()*92+4;D(a,b,5+r()*6,3+r()*4);D(a+5,b+3,4+r()*5,3+r()*3)}}else if(n===9)for(let j=0;j<6;j++)for(let i=0;i<6;i++)star(x,i*20+(j%2)*10,j*17+8,5.4,(i+j)%3*.3);
 else if(n===10){x.lineWidth=4.5;for(let j=0;j<8;j++){x.beginPath();for(let i=0;i<13;i++)x.lineTo(i*9-3,j*14+(i%2)*7);x.stroke()}}else if(n===11){x.beginPath();x.moveTo(0,100);x.lineTo(0,58);for(let i=0;i<6;i++)x.quadraticCurveTo(i*18+9,58+(i%2?-13:17),i*18+18,58);x.lineTo(108,100);x.fill()}x.restore()};
export function bodyTo(c,a,mid,W=TIGHT){const n=c.width,k=n/W.s,x=c.getContext('2d'),X=W.x*k,Y=W.y*k,m=100*k;x.globalCompositeOperation='source-over';x.clearRect(0,0,n,n);x.imageSmoothingEnabled=false;x.drawImage(small(2,bcol(a.c)),X,Y,m,m);x.globalCompositeOperation='source-atop';if(a.p){x.save();x.translate(X,Y);pat(x,a.p,pcol(a.q||0),k);x.restore()}if(mid)x.drawImage(mid,0,0,n,n);x.globalCompositeOperation='source-over';x.imageSmoothingEnabled=false;x.drawImage(small(1,a.o?pcol(a.o):'#0c0c12'),X,Y,m,m);return c}
export function layers(a,n,W=TIGHT){left=45000;const L=[null,null,null];for(const s of a.s){const l=layerOf(s)%3;if(!L[l]){if((s[1]>>3&31)===BR.rub)continue;L[l]=cv(n);L[l].getContext('2d').translate(W.x*n/W.s,W.y*n/W.s)}stroke(L[l].getContext('2d'),s,n/W.s)}left=1e9;return L}
// front: as drawn. Side: the face slides round and what is behind pokes out at the back. Back: the back layer comes to the front, and only what sticks out of the front layer still shows
export function views(a,L,n,W=TIGHT){const out={},B=bodyTo(cv(n),a,L[1],W),k=n/W.s,X=v=>(v+W.x)*k;for(const v of['front','side','back']){const c=out[v]=cv(n),x=c.getContext('2d'),d=(q,f)=>{if(q){x.save();if(f)f();x.drawImage(q,0,0,n,n);x.restore()}};
  if(v==='back'){if(L[0]){d(L[0]);x.globalCompositeOperation='destination-out';x.imageSmoothingEnabled=false;x.drawImage(small(3,'#000000'),W.x*k,W.y*k,100*k,100*k);x.globalCompositeOperation='source-over'}d(B);d(L[2])}
  else{const s=v==='side';d(L[2],()=>{if(s){x.translate(X(40),0);x.scale(.8,1);x.translate(-X(50),0)}});d(B);d(L[0],()=>{if(s){x.translate(X(62),0);x.scale(.72,1);x.translate(-X(50),0)}})}}return out}
const over=a=>a.s.some(s=>{const b=s[1]>>3&31,m=b===BR.stamp?stSize(s)*.55:Z[s[1]&7]*1.5+2;if(b===BR.rub)return false;for(let i=2;i<(b===BR.stamp?4:s.length);i+=2)if(s[i]-m<0||s[i]+m>100||s[i+1]-m<0||s[i+1]+m>100)return true;return false});
const cut=(c,x,y,w,n)=>{const o=cv(n);o.getContext('2d').drawImage(c,x,y,w,w,0,0,n,n);return o};
// the three views, the wide ones when something sticks out, and a small square picture that has everything in it
export function paintArt(a){if(!over(a)){const o=views(a,layers(a,300),300);return{...o,pic:o.front}}
 const w=views(a,layers(a,450,WIDE),450,WIDE),o={wide:w};for(const v in w)o[v]=cut(w[v],75,126,300,300);const d=w.front.getContext('2d').getImageData(0,0,450,450).data;let x0=75,x1=375,y0=126,y1=426;for(let y=0;y<450;y+=3)for(let x=0;x<450;x+=3)if(d[(y*450+x)*4+3]>60){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}const s=Math.min(450,Math.max(x1-x0,y1-y0)+4);o.pic=cut(w.front,Math.max(0,Math.min(450-s,(x0+x1-s)/2)),Math.max(0,Math.min(450-s,y1+4-s)),s,300);return o}
// ================================================================== small enough to send: one letter for a short step, five for a long one
const A=[];for(let i=35;i<127;i++)if(i!==92)A.push(String.fromCharCode(i));const AI={};A.forEach((c,i)=>AI[c]=i);
const num=(n,l)=>{let s='';while(l--){s=A[n%91]+s;n=Math.floor(n/91)}return s},rd=(s,i,l)=>{let n=0;while(l--){const q=AI[s[i++]];if(q===undefined)return-1;n=n*91+q}return n};
export const packS=s=>{let o=num(s[0],4)+num(s[1],2),X,Y;for(let i=2;i<s.length;i+=2){const x=Math.round(s[i]*10)+450,y=Math.round(s[i+1]*10)+450,dx=x-X+45,dy=y-Y+45;o+=i>2&&dx>=0&&dx<91&&dy>=0&&dy<91?A[dx]+A[dy]:(i>2?'!':'')+num(x,2)+num(y,2);X=x;Y=y}return o};
export const packArt=a=>({c:a.c,o:a.o||0,p:a.p||0,q:a.q||0,s:a.s.map(packS).join(' ')});
const unpack=t=>{if(t.length>LIM+400)return null;if(!t)return[];const S=[];for(const u of t.split(' ')){const s=[rd(u,0,4),rd(u,4,2)];let i=6,X=rd(u,6,2),Y=rd(u,8,2);if(X<0||Y<0||u.length<10)return null;i=10;s.push((X-450)/10,(Y-450)/10);while(i<u.length){if(u[i]==='!'){X=rd(u,i+1,2);Y=rd(u,i+3,2);if(X<0||Y<0)return null;i+=5}else{const a=AI[u[i]],b=AI[u[i+1]];if(a===undefined||b===undefined)return null;X+=a-45;Y+=b-45;i+=2}s.push((X-450)/10,(Y-450)/10)}S.push(s)}return S};
// only what the painter can draw comes through, whoever sent it. Takes the packed form, and the plain lists that older versions saved
export function cleanArt(m){if(!m||typeof m!=='object'||!okc(m.c,BODY))return null;const o=m.o||0,p=m.p||0,q=m.q||0;if(!okc(o,PEN)||!okc(q,PEN)||!Number.isInteger(p)||p<0||p>=PATS.length)return null;const R=typeof m.s==='string'?unpack(m.s):m.s;if(!Array.isArray(R)||R.length>MAXS)return null;let n=0;const S=[];
 for(const s of R){if(!Array.isArray(s)||s.length<4||s.length%2||!okc(s[0],PEN)||!Number.isInteger(s[1])||s[1]<0||s[1]>8191||(s[1]&7)>=Z.length||(s[1]>>3&31)>19||layerOf(s)>2)return null;n+=s.length;if(n>13000||s.some((v,i)=>i>1&&(!Number.isFinite(v)||v<-45||v>130)))return null;if((s[1]>>3&31)===BR.stamp&&(s.length!==6||!STAMPS[s[4]]||!Number.isInteger(s[5])||s[5]<0||s[5]>23))return null;S.push(s.slice())}
 return{c:m.c,o,p,q,s:S}}
// the outline of a filled area as points. G: a grid of n by n cells, 1 where it is filled; ox oy: where the grid starts, c: how big a cell is
export function outline(G,n,ox,oy,c){const w=n+1,nx=new Map(),add=(a,b)=>{const l=nx.get(a);if(l)l.push(b);else nx.set(a,[b])},at=(i,j)=>i>=0&&j>=0&&i<n&&j<n&&G[j*n+i];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(G[j*n+i]){const p=j*w+i;if(!at(i,j-1))add(p,p+1);if(!at(i+1,j))add(p+1,p+w+1);if(!at(i,j+1))add(p+w+1,p+w);if(!at(i-1,j))add(p+w,p)}
 const L=[];while(nx.size){const s=nx.keys().next().value,P=[];let q=s;do{P.push([q%w,q/w|0]);const l=nx.get(q);if(!l)break;const e=l.pop();if(!l.length)nx.delete(q);q=e}while(q!==s);if(P.length>=8)L.push(P)}
 // fewer points: halfway along every edge, then only the ones that matter
 const thin=(P,t)=>{const K=new Uint8Array(P.length);K[0]=K[P.length-1]=1;const S=[[0,P.length-1]];while(S.length){const[a,b]=S.pop();let m=0,k=-1;const dx=P[b][0]-P[a][0],dy=P[b][1]-P[a][1],l=Math.hypot(dx,dy);for(let i=a+1;i<b;i++){const d=l<.01?Math.hypot(P[i][0]-P[a][0],P[i][1]-P[a][1]):Math.abs((P[i][0]-P[a][0])*dy-(P[i][1]-P[a][1])*dx)/l;if(d>m){m=d;k=i}}if(m>t){K[k]=1;S.push([a,k],[k,b])}}return P.filter((_,i)=>K[i])};
 const out=[];L.sort((a,b)=>b.length-a.length);let F=null;for(const P of L.slice(0,40)){const M=P.map((p,i)=>{const e=P[(i+1)%P.length];return[(p[0]+e[0])/2,(p[1]+e[1])/2]});M.push(M[0]);const T=thin(M,.75);for(const p of T)out.push(p);if(F)out.push(F);else F=T[0]}
 const r=v=>Math.round(v*10)/10,R=[];for(const p of out)R.push(r(ox+p[0]*c),r(oy+p[1]*c));return R}
export const stampId=n=>STAMPS.findIndex(s=>s[0]===n);
