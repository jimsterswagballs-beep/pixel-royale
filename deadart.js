// v9.0 Dead Air: the flat pictures. Everything here is drawn in code on a canvas, so there is nothing to download.
//  kept pictures   placeCard, sheetFront, sheetBack, nameTape (by name) · sheetShade, deskLogo, usherStage, clothStrip · wallMessage (by number)
//  television      programme(ctx,w,h,id,t,opts) draws one frame into a canvas you already have. It makes no canvas of its own
// Everybody gets the same picture: the noise comes from fixed seeds, never from Math.random. Names are only ever drawn as canvas text.
import {mulberry32} from './data.js';
const TAU=Math.PI*2,NIGHT='#0B0A0C',FELT='#3A3238',PAPER='#D8CFB4',WOOD='#5A3A22',RED='#6E1F22',LAMP='#FFD9A0',TV='#9FB8C8',INK='#2A2422';
const TYPE='"Courier New",Courier,"Liberation Mono",monospace',SANS='Arial,Helvetica,sans-serif';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
const make=(w,h,seed,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.lineCap=x.lineJoin='round';f(x,w,h,mulberry32(seed));return c};

// ------------------------------------------------------------------ names
// at most 24 letters as a reader counts them, and three dots when there were more (an accent or an emoji is one), without the invisible characters that turn text round
const HIDE=/[\p{Cc}\p{Co}\p{Cs}\u00ad\u061c\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/gu;
let SEG;const letters=s=>{if(SEG===undefined)try{SEG=new Intl.Segmenter(undefined,{granularity:'grapheme'})}catch(e){SEG=null}return SEG?Array.from(SEG.segment(s),q=>q.segment):s.match(/\P{M}\p{M}*/gu)||[]};
export const short=n=>{const s=String(n===undefined||n===null?'':n).slice(0,400).replace(/\s+/g,' ').replace(HIDE,'').trim().toUpperCase();
 const L=letters(s).map(g=>Array.from(g).slice(0,8).join(''));return(L.length>24?L.slice(0,23).join('').trim()+'…':L.join('').trim())||'PLAYER'};
// one line of text in the middle of x,y: as big as fits, and squeezed a little before it gets smaller
export const fit=(x,s,cx,cy,w,size,fam=TYPE,wt='bold')=>{x.font=`${wt} ${size}px ${fam}`;const m=x.measureText(s).width||1,k=Math.min(1,w/m),z=k<1?Math.min(size,size*k/.78):size,q=k<1?Math.min(1,w/(m*z/size)):1;
 x.save();x.font=`${wt} ${z}px ${fam}`;x.textAlign='center';x.textBaseline='middle';x.translate(cx,cy);x.scale(q,1);x.fillText(s,0,0);x.restore();return z};
// the same for a name. A long one goes on two lines, where a word ends, or in the middle when it is all one word. h: the height there is for it
const halves=s=>{const G=letters(s),m=G.length/2;let c=-1,b=0;G.forEach((g,i)=>{if(!i||i>G.length-2)return;const sp=g===' ',k=sp?i:/[-_.]/.test(g)?i+1:-1;if(k>0&&(c<0||Math.abs(k-m)<Math.abs(c-m))){c=k;b=sp?1:0}});if(c<0){if(G.length<=14||/[\u0590-\u08ff\u0900-\u0dff]/.test(s))return null;c=Math.ceil(m)}return[G.slice(0,c).join(''),G.slice(c+b).join('')]};
const fitName=(x,n,cx,cy,w,h,size,fam=TYPE)=>{const two=letters(n).length>12?halves(n):null;if(!two){fit(x,n,cx,cy,w,size,fam);return}const z=Math.min(size,h*.52);fit(x,two[0],cx,cy-h*.25,w,z,fam);fit(x,two[1],cx,cy+h*.25,w,z,fam)};
const KEEP=32,kept=()=>new Map(),named=(M,name,f)=>{const n=short(name);let c=M.get(n);if(c)M.delete(n);else{c=f(n);if(M.size>=KEEP)M.delete(M.keys().next().value)}M.set(n,c);return c};
const CARDS=kept(),FRONT=kept(),BACK=kept(),TAPES=kept(),ONE=new Map();
const once=(k,f)=>{let c=ONE.get(k);if(!c)ONE.set(k,c=f());return c};
export const artClear=()=>{for(const M of[CARDS,FRONT,BACK,TAPES])M.clear();SAID.clear()};

// ------------------------------------------------------------------ surfaces
// broad stains first, then a few fibres. Fine noise would be lost in the dark
const paper=(x,w,h,r,base=PAPER)=>{x.fillStyle=base;x.fillRect(0,0,w,h);for(let i=0;i<9;i++){const a=r()*w,b=r()*h,q=w*(.18+r()*.3),g=x.createRadialGradient(a,b,0,a,b,q);g.addColorStop(0,r()<.6?'rgba(140,112,66,.13)':'rgba(255,248,224,.20)');g.addColorStop(1,'rgba(140,112,66,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}
 for(let i=0;i<w*h/260;i++){x.fillStyle=r()<.5?'rgba(90,70,40,.10)':'rgba(255,250,232,.20)';x.fillRect(r()*w,r()*h,1+r()*3,1)}};
const ring=(x,cx,cy,q,r,a=.3)=>{x.save();x.translate(cx,cy);x.scale(1,.94);for(let i=0;i<46;i++){const k=i/46*TAU,l=.35+.65*Math.abs(Math.sin(k*.5+.6));x.strokeStyle=`rgba(112,72,34,${(a*l*(.6+.4*r())).toFixed(3)})`;x.lineWidth=1.1+l*q*.07;x.beginPath();x.arc(0,0,q+r()*.6,k,k+TAU/40);x.stroke()}x.restore()};
const wood=(x,w,h,r,base=WOOD)=>{x.fillStyle=base;x.fillRect(0,0,w,h);for(let i=0;i<h/3;i++){const y=r()*h,d=r()<.6,b=3+r()*7,p=r()*6;x.strokeStyle=d?'rgba(24,12,6,.28)':'rgba(190,120,66,.15)';x.lineWidth=.6+r()*2.2;x.beginPath();x.moveTo(0,y);for(let k=1;k<=8;k++)x.lineTo(w*k/8,y+Math.sin(k*.8+p)*b*.4);x.stroke()}};
const box=(x,a,b,w,h,q)=>{x.beginPath();x.moveTo(a+q,b);x.arcTo(a+w,b,a+w,b+h,q);x.arcTo(a+w,b+h,a,b+h,q);x.arcTo(a,b+h,a,b,q);x.arcTo(a,b,a+w,b,q);x.closePath()};
const poly=(x,...p)=>{x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.closePath();x.fill()};
// our own sign: a plate with a piece out of it, and a folded card standing on it that has nothing written on it
const mark=(x,cx,cy,q,a,b)=>{x.save();x.translate(cx,cy);x.lineCap='butt';x.strokeStyle=a;x.lineWidth=q*.17;x.beginPath();x.ellipse(0,0,q*1.28,q*.86,0,-.35,TAU-1.05);x.stroke();x.fillStyle=a;poly(x,-q*.62,q*.36,-q*.44,-q*.34,q*.44,-q*.34,q*.62,q*.36);x.fillStyle=b;x.fillRect(-q*.30,-q*.02,q*.60,q*.10);x.restore()};

// ------------------------------------------------------------------ the table
export const placeCard=name=>named(CARDS,name,n=>make(128,80,901,(x,w,h,r)=>{paper(x,w,h,r);
 // the fold runs along the top: a light edge, and the back half just showing over it
 x.fillStyle='#a89c7e';x.fillRect(0,0,w,5);x.fillStyle='#f1ead2';x.fillRect(0,5,w,2);const g=x.createLinearGradient(0,7,0,h);g.addColorStop(0,'rgba(255,250,230,.28)');g.addColorStop(.45,'rgba(255,250,230,0)');g.addColorStop(1,'rgba(70,50,26,.30)');x.fillStyle=g;x.fillRect(0,7,w,h-7);
 ring(x,105,67,17,r,.36);x.strokeStyle='rgba(74,58,40,.55)';x.lineWidth=1;x.strokeRect(6.5,12.5,w-13,h-19);
 x.fillStyle=INK;fitName(x,n,64,40,106,40,30);x.fillStyle='rgba(74,58,40,.6)';x.fillRect(34,60,60,1);
 x.fillStyle='rgba(60,44,24,.5)';x.fillRect(0,h-2,w,2);x.fillRect(w-1,6,1,h);x.fillStyle='#8a7d60';poly(x,w,h,w-9,h,w,h-8)}));

// ------------------------------------------------------------------ the Announcer's sheet
// rows of typing that look like words until you try to read them
const typing=(x,r,y0,y1,l,w,a)=>{for(let y=y0;y<y1;y+=11){let p=l+(r()<.2?14:0);const e=l+w*(r()<.24?.45+r()*.3:.9+r()*.1);while(p<e){const q=Math.min(e-p,6+r()*26);for(let k=0;k<q;k+=4.4){const u=r();x.fillStyle=`rgba(50,42,38,${(a*(.55+u*.45)).toFixed(3)})`;x.fillRect(p+k,y+(u<.22?-2:0),3.2,u>.84?6:4)}p+=q+6}}};
const sheet=(x,w,h,r)=>{paper(x,w,h,r,'#DED6BD');for(const y of[h/3,h*2/3]){x.fillStyle='rgba(80,62,36,.15)';x.fillRect(0,y,w,2);x.fillStyle='rgba(255,252,238,.38)';x.fillRect(0,y+2,w,2)}x.fillStyle='rgba(80,62,36,.20)';x.fillRect(0,0,2,h);x.fillRect(w-2,0,2,h);x.fillRect(0,h-3,w,3);x.fillStyle='rgba(255,252,238,.6)';x.fillRect(0,0,w,2)};
export const sheetFront=name=>named(FRONT,name,n=>make(256,340,911,(x,w,h,r)=>{sheet(x,w,h,r);mark(x,40,31,14,'rgba(74,58,44,.55)','#DED6BD');x.fillStyle='rgba(74,58,44,.45)';x.fillRect(70,24,160,1);x.fillRect(70,37,104,1);
 typing(x,r,62,128,26,204,.25);typing(x,r,206,306,26,204,.25);
 // the one clean place on the page
 x.fillStyle='rgba(255,251,234,.42)';x.fillRect(18,138,220,54);x.fillStyle=INK;fitName(x,n,128,166,206,50,46);x.strokeStyle='rgba(110,31,34,.8)';x.lineWidth=2;x.beginPath();x.moveTo(30,191);x.quadraticCurveTo(120,187,226,192);x.stroke();
 x.fillStyle='rgba(60,46,30,.6)';for(const y of[96,244]){x.beginPath();x.arc(10,y,4,0,TAU);x.fill()}ring(x,206,288,27,r,.20)}));
export const sheetBack=name=>named(BACK,name,n=>make(256,340,912,(x,w,h,r)=>{sheet(x,w,h,r);
 // the typing on the other side shines through, the wrong way round
 x.save();x.translate(w,0);x.scale(-1,1);typing(x,r,24,70,26,204,.07);typing(x,r,262,322,26,204,.07);x.restore();
 x.fillStyle='#241d1b';fitName(x,n,128,112,226,72,58);x.fillStyle=RED;x.fillRect(56,151,144,3);x.fillStyle='#241d1b';fit(x,'GOOD',128,188,200,60);fit(x,'NIGHT',128,234,220,60)}));
// torchlight coming through the paper. Two pale shades and nothing round the edge, to lay over the sheet. The head is too low, and not in the middle
export const sheetShade=()=>once('shade',()=>make(128,128,913,(x,w,h)=>{x.save();x.translate(64,62);const g=x.createRadialGradient(0,0,20,0,0,61);g.addColorStop(0,'rgba(255,217,160,.46)');g.addColorStop(.62,'rgba(255,217,160,.34)');g.addColorStop(1,'rgba(255,217,160,0)');x.fillStyle=g;x.fillRect(-64,-64,128,128);x.restore();
 const c='rgba(122,92,62,';for(const[q,a]of[[3.2,.20],[1.6,.26],[0,.42]]){x.fillStyle=c+a+')';x.beginPath();x.ellipse(43,80,17+q,22+q,.34,0,TAU);x.fill();x.beginPath();x.moveTo(18-q,120);x.bezierCurveTo(22-q,104-q,44,104-q,60,106-q);x.bezierCurveTo(84,108-q,98+q,110,102+q,120);x.closePath();x.fill()}
 // let the bottom fade as well
 x.globalCompositeOperation='destination-out';const f=x.createLinearGradient(0,98,0,122);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,'#000');x.fillStyle=f;x.fillRect(0,98,w,h-98)}));
// the front of the desk: lacquer, a chrome strip, the sign and the name of the programme
export const deskLogo=()=>once('desk',()=>make(256,128,921,(x,w,h,r)=>{wood(x,w,h,r,'#4a2e1b');const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,217,160,.26)');g.addColorStop(.3,'rgba(255,217,160,.04)');g.addColorStop(1,'rgba(11,10,12,.55)');x.fillStyle=g;x.fillRect(0,0,w,h);
 for(const[y,q]of[[10,5],[113,4]]){x.fillStyle='#24201e';x.fillRect(0,y-1,w,q+3);x.fillStyle='#8e9192';x.fillRect(0,y,w,q);x.fillStyle='#d5d5cc';x.fillRect(0,y+1,w,1)}
 x.fillStyle=NIGHT;box(x,32,24,192,80,5);x.fill();x.fillStyle=RED;box(x,35,27,186,74,3);x.fill();x.fillStyle='rgba(11,10,12,.20)';x.fillRect(35,66,186,35);
 mark(x,128,52,18,PAPER,RED);x.fillStyle=PAPER;fit(x,'THE LATE TABLE',128,86,166,22,SANS);
 // chips along the edge, and one screw that is gone
 for(let i=0;i<15;i++){const a=r()*w;x.fillStyle=i%3?'#a98658':'#241610';poly(x,a,0,a+3+r()*9,0,a+2+r()*4,2+r()*4)}for(const[a,b]of[[41,33],[215,33],[41,95]]){x.fillStyle='#b9b6a6';x.beginPath();x.arc(a,b,2,0,TAU);x.fill()}x.fillStyle=NIGHT;x.beginPath();x.arc(215,95,2,0,TAU);x.fill()}));

// ------------------------------------------------------------------ behind the Usher's curtain
export const usherStage=()=>once('stage',()=>make(128,128,931,(x,w,h)=>{x.fillStyle=NIGHT;x.fillRect(0,0,w,h);
 // back wall and floor of the little stage, lit from one side
 x.fillStyle='#b98a55';x.fillRect(26,20,76,44);const g=x.createRadialGradient(70,46,4,70,46,46);g.addColorStop(0,'#fff0cc');g.addColorStop(.45,'rgba(255,217,160,.75)');g.addColorStop(1,'rgba(110,60,30,0)');x.fillStyle=g;x.fillRect(26,20,76,44);x.fillStyle='#8a5a34';poly(x,26,56,102,56,112,70,16,70);x.fillStyle='rgba(255,217,160,.55)';x.beginPath();x.ellipse(70,62,25,5,0,0,TAU);x.fill();
 // one chair on it. Somebody was going to sit there
 x.fillStyle='#2c1b12';x.fillRect(64,37,2,24);x.fillRect(75,37,2,24);x.fillRect(64,38,13,3);x.fillRect(64,44,13,2);x.fillRect(63,50,15,3);
 const cur=(a,b)=>{for(let i=0;i<6;i++){x.fillStyle=i%2?'#4b1216':'#7a2428';const q=a+(b-a)*i/6,e=a+(b-a)*(i+1)/6;x.fillRect(q,12,e-q+.4,60)}};cur(8,31);cur(97,120);
 x.fillStyle='#5c181c';x.fillRect(6,8,116,10);for(let i=0;i<10;i++){x.beginPath();x.arc(12+i*11.6,18,6,0,Math.PI);x.fillStyle=i%2?'#7a2428':'#5c181c';x.fill()}x.fillStyle='#b08a4a';x.fillRect(6,8,116,1.5);x.fillStyle='#1c100c';x.fillRect(14,70,100,4);x.fillStyle=LAMP;for(let i=0;i<9;i++)x.fillRect(20+i*10.6,69,4,1.5);
 // rows of empty seats, larger towards you
 for(let k=0;k<4;k++){const q=[11,15,20,27][k],y=[78,87,99,114][k],n=[11,9,7,5][k];for(let i=0;i<n;i++){const a=64+(i-(n-1)/2)*q*1.03,l=1-Math.abs(a-70)/95;x.fillStyle='#1a090a';box(x,a-q*.46,y-q*.5,q*.92,q*1.5,q*.24);x.fill();x.fillStyle=`rgb(${62+l*52|0},${20+l*14|0},${20+l*12|0})`;box(x,a-q*.4,y-q*.42,q*.8,q*1.4,q*.2);x.fill();x.fillStyle=`rgba(255,217,160,${(.16+.34*l).toFixed(2)})`;x.fillRect(a-q*.26,y-q*.42,q*.52,1.2)}}
 // one of them has a card on it
 x.fillStyle=PAPER;poly(x,76,99,79,92,92,92,95,99);x.fillStyle=INK;x.fillRect(81,95,9,1.5);
 const v=x.createRadialGradient(64,62,40,64,62,92);v.addColorStop(0,'rgba(11,10,12,0)');v.addColorStop(1,'rgba(11,10,12,.9)');x.fillStyle=v;x.fillRect(0,0,w,h)}));
// woven school tape, sewn on with a few big stitches
export const nameTape=name=>named(TAPES,name,n=>make(256,48,941,(x,w,h,r)=>{w/=2;h/=2;x.scale(2,2);x.fillStyle='#cfc6ac';x.fillRect(0,0,w,h);x.fillStyle=RED;x.fillRect(0,2,w,1);x.fillRect(0,h-3,w,1);x.fillStyle='#64191c';fitName(x,n,64,12.2,110,18,18,SANS);
 // the weave goes over the letters too
 for(let y=0;y<h;y+=2){x.fillStyle='rgba(60,46,28,.13)';x.fillRect(0,y,w,1)}for(let i=0;i<w;i+=2){x.fillStyle=`rgba(255,250,232,${(.05+r()*.13).toFixed(3)})`;x.fillRect(i,0,1,h)}
 x.strokeStyle='#3a3238';x.lineWidth=1.6;for(const a of[4,123])for(const b of[5,12,19]){x.beginPath();x.moveTo(a-2,b-1.5);x.lineTo(a+2,b+1.5);x.stroke()}}));
// four cloths side by side, 64 wide: knit, car seat, damp wallpaper, felt. Each one repeats by itself
export const clothStrip=()=>once('cloth',()=>make(256,64,951,(x,w,h,r)=>{
 const tile=(k,f)=>{x.save();x.beginPath();x.rect(k*64,0,64,64);x.clip();x.translate(k*64,0);f();x.restore()},wrap=(a,b,q,f)=>{for(const i of[-64,0,64])for(const j of[-64,0,64])if(a+i>-q&&a+i<64+q&&b+j>-q&&b+j<64+q)f(a+i,b+j)};
 const stain=(n,c0,c1,a)=>{for(let i=0;i<n;i++){const p=r()*64,o=r()*64,q=10+r()*14,c=i%2?c0:c1;wrap(p,o,q,(X,Y)=>{const g=x.createRadialGradient(X,Y,0,X,Y,q);g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(X-q,Y-q,q*2,q*2)})}};
 tile(0,()=>{x.fillStyle='#2c262b';x.fillRect(0,0,64,64);for(let i=0;i<8;i++)for(let j=-1;j<9;j++){const a=i*8+4,b=j*8,l=(i*5+(j+8)%8*3)%7;x.strokeStyle=['#5d5158','#665a60','#574b52','#625459'][l%4];x.lineWidth=3;for(const s of[-1,1]){x.beginPath();x.moveTo(a+s*3,b);x.lineTo(a+s*.9,b+6.4);x.stroke()}}stain(6,'11,10,12','150,130,120',.20)});
 tile(1,()=>{x.fillStyle='#3d3f3a';x.fillRect(0,0,64,64);for(let y=0;y<64;y+=2){x.fillStyle=y%4?'rgba(11,10,12,.22)':'rgba(170,160,130,.12)';x.fillRect(0,y,64,1)}for(let i=0;i<4;i++){x.fillStyle='#26272a';x.fillRect(i*16,0,3,64);x.fillStyle=i%2?'#7d6a4e':'#6e2f2c';x.fillRect(i*16+8,0,2,64);for(let y=0;y<64;y+=4){x.fillStyle='rgba(20,20,20,.5)';x.fillRect(i*16+8,y,2,1)}}stain(6,'11,10,12','160,140,110',.18)});
 tile(2,()=>{x.fillStyle='#8f8768';x.fillRect(0,0,64,64);x.fillStyle='#857c5e';for(let i=0;i<4;i++)x.fillRect(i*16,0,8,64);for(const[a,b]of[[16,16],[48,48]])wrap(a,b,16,(X,Y)=>{x.strokeStyle='#5c5d48';x.lineWidth=1.6;x.beginPath();x.moveTo(X,Y+13);x.quadraticCurveTo(X+3,Y+4,X,Y-2);x.stroke();x.fillStyle='#5c5d48';for(const s of[-1,1]){x.beginPath();x.ellipse(X+s*5,Y+6,5,2.2,-s*.6,0,TAU);x.fill()}x.fillStyle='#7c4a40';for(let k=0;k<5;k++){const q=k/5*TAU-1.57;x.beginPath();x.arc(X+Math.cos(q)*4,Y-6+Math.sin(q)*4,3,0,TAU);x.fill()}x.fillStyle='#c4b68c';x.beginPath();x.arc(X,Y-6,2,0,TAU);x.fill()});stain(9,'56,42,22','40,44,30',.34)});
 tile(3,()=>{x.fillStyle=FELT;x.fillRect(0,0,64,64);stain(12,'11,10,12','128,108,112',.24);for(let i=0;i<150;i++){const a=r()*64,b=r()*64,k=r()*TAU,l=3+r()*5,c=r()<.5?'rgba(140,122,124,.24)':'rgba(11,10,12,.28)';wrap(a,b,9,(X,Y)=>{x.strokeStyle=c;x.lineWidth=.9;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+Math.cos(k)*l*.6,Y+Math.sin(k)*l*.6,X+Math.cos(k+.7)*l,Y+Math.sin(k+.7)*l);x.stroke()})}})}));

// ------------------------------------------------------------------ on the walls
// all by the same hand, in chalk. What they say has to be true:
//  0 the Announcer never runs ("he" alone could be read as Long Harold or the Usher, who do)   1 you may look back at the Passenger once, not twice
//  2 light opens the Tall Child's buttons   3 of the Caller's two voices   4 nobody knows
export const WALL=['THE DESK DOES NOT HURRY','COUNT THE HEADRESTS ONCE','IT IS BUTTONED FOR A REASON','THE SECOND VOICE','WHO SET THIS PLACE?'];
const ROWS=[['THE DESK','DOES NOT HURRY'],['COUNT THE','HEADRESTS ONCE'],['IT IS BUTTONED','FOR A REASON'],['THE SECOND','VOICE'],['WHO SET','THIS PLACE?']];
// strokes on a field of 4 by 6. ~ is a bent line, the others have corners
const PEN={A:'0,6 2,0 4,6|.8,4 3.3,3.9',B:'0,0 .1,6|~0,0 3,-.1 3.5,1.5 2.6,2.8 0,3|~0,3 3.2,2.9 4,4.5 3.2,6 .1,6',C:'~4,1 2.4,-.2 .4,1.2 0,3 .4,4.9 2.4,6.2 4,5',D:'0,0 0,6|~0,0 2.8,.1 4,3 2.8,5.9 0,6',E:'0,0 0,6|0,0 3.6,-.1|0,3 2.8,2.9|0,6 3.7,5.9',F:'0,0 0,6|0,0 3.6,0|0,3 2.8,3',G:'~4,1 2.4,-.2 .4,1.2 0,3 .4,4.9 2.4,6.2 3.9,5.2|3.9,5.6 3.9,3.4 2.3,3.4',H:'0,0 0,6|4,0 4,6|0,3.1 4,2.9',I:'.2,0 .2,6',J:'~3,0 3,4 2.4,5.8 1,6 0,4.8',K:'0,0 0,6|3.8,0 0,3.4|1.2,2.6 4,6',L:'0,0 0,6 3.6,6',M:'0,6 .3,0 2,3.6 3.7,0 4,6',N:'0,6 0,0 3.9,6 4,0',O:'~2,0 .4,.8 0,3 .4,5.2 2,6 3.6,5.2 4,3 3.5,.7 1.8,.1',P:'0,0 0,6|~0,0 3.2,-.1 3.8,1.6 3,3.1 0,3.3',Q:'~2,0 .4,.8 0,3 .4,5.2 2,6 3.6,5.2 4,3 3.5,.7 1.8,.1|2.6,4.4 4.2,6.5',R:'0,0 0,6|~0,0 3.2,-.1 3.7,1.5 2.9,2.9 0,3.1|1.6,3.1 4,6',S:'~3.7,.9 2.2,-.1 .4,.8 .6,2.3 2.2,3 3.7,3.9 3.4,5.5 1.8,6.1 0,5.1',T:'-.1,0 4.1,-.1|2,0 2,6',U:'~0,0 .1,4 .8,5.8 2,6.1 3.2,5.8 3.9,4 4,0',V:'0,0 2,6 4,0',W:'0,0 1,6 2,2.2 3.1,6 4.2,0',X:'0,0 4,6|4,0 0,6',Y:'0,0 2,3|4,0 2,3 2,6',Z:'0,0 3.9,0 0,6 4,6','?':'~.2,1.4 .9,.1 2.5,-.1 3.5,1.2 2.9,2.5 1.9,3.2 1.9,4.4|1.9,5.7 1.9,6'};
const STROKES={};const strokes=c=>STROKES[c]||(STROKES[c]=(PEN[c]||'').split('|').filter(Boolean).map(s=>{const b=s[0]==='~',P=(b?s.slice(1):s).split(' ').map(q=>q.split(',').map(Number));if(!b)return P;
 const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],p=P[i],q=P[i+1],d=P[Math.min(P.length-1,i+2)];for(let k=0;k<6;k++){const t=k/6,f=j=>.5*(2*p[j]+(q[j]-a[j])*t+(2*a[j]-5*p[j]+4*q[j]-d[j])*t*t+(3*p[j]-a[j]-3*q[j]+d[j])*t*t*t);o.push([f(0),f(1)])}}o.push(P[P.length-1]);return o}));
const wide=c=>c===' '?3:c==='I'?2:5.6;
const chalk=(x,P,r,q=3.6)=>{for(let i=1;i<P.length;i++){const[a,b]=P[i-1],[c,d]=P[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(l/.9));for(let k=0;k<n;k++){const u=k/n,X=a+(c-a)*u,Y=b+(d-b)*u;x.fillStyle=`rgba(216,207,180,${(.42+r()*.34).toFixed(2)})`;x.fillRect(X-q/2+r()*.8,Y-q/2+r()*.8,q,q);if(r()<.5){x.fillStyle='rgba(216,207,180,.30)';x.fillRect(X+(r()-.5)*q*2.6,Y+(r()-.5)*q*2.6,1.2,1.2)}}}};
const arc=(a,b,p,q,s=0,e=TAU)=>Array.from({length:15},(_,i)=>{const k=s+(e-s)*i/14;return[a+Math.cos(k)*p,b+Math.sin(k)*q]});
// a small drawing under each line, as if they could not stop
const DOODLE=[(x,r)=>{for(let i=0;i<7;i++){const a=47+i*25;chalk(x,[[a,104],[a+1,113],[a+15,113],[a+12,108],[a+5,106]],r,2.4)}},
 (x,r)=>{for(let i=0;i<4;i++){const a=62+i*44,o=i===3?4:0;chalk(x,[[a-9,97+o],[a+9,97+o],[a+10,107+o],[a-10,107+o],[a-9,97+o]],r,2.4);chalk(x,[[a-13,121],[a-11,112],[a+11,112],[a+13,121]],r,2.4)}},
 (x,r)=>{for(let i=0;i<5;i++){const a=68+i*30;chalk(x,arc(a,108,8,8),r,2.4);chalk(x,[[a-2,106],[a-2,107]],r,2);chalk(x,[[a+2,109],[a+2,110]],r,2)}},
 (x,r)=>{chalk(x,[[88,109],[94,109]],r,2.6);for(let i=1;i<4;i++)chalk(x,arc(146,109,i*9,i*6,-.8,.8),r,2.6);chalk(x,[[142,109],[147,109]],r,2.8)},
 (x,r)=>{chalk(x,arc(128,110,32,9),r,2.4);chalk(x,arc(128,110,18,4.6),r,2);chalk(x,[[82,99],[82,120]],r,2.4);chalk(x,[[174,99],[174,120]],r,2.4)}];
export const wallMessage=i=>{i=((i|0)%WALL.length+WALL.length)%WALL.length;return once('wall'+i,()=>make(256,128,961+i,(x,w,h,r)=>{ROWS[i].forEach((s,j)=>{let u=0;for(const c of s)u+=wide(c);u-=1.6;const k=Math.min(4.4,230/u),v=5.3;let a=128-u*k/2+(r()-.5)*5,y=9+j*43,sl=(r()-.5)*.03;
 for(const c of s){const o=(r()-.5)*2.4,z=.95+r()*.1,t=(r()-.5)*.35;for(const P of strokes(c))chalk(x,P.map(([p,q])=>[a+(p+(3-q)*.07+t*(q/6-.5))*k*z,y+o+q*v*z+(a-128)*sl]),r,3.7);a+=wide(c)*k}});DOODLE[i](x,r);
 // the rough wall takes some of it off again
 x.globalCompositeOperation='destination-out';for(let n=0;n<900;n++){x.fillStyle=`rgba(0,0,0,${(.25+r()*.5).toFixed(2)})`;x.fillRect(r()*w,r()*h,1+r()*2.4,1)}}))};

// ------------------------------------------------------------------ television
// All of it is drawn on a field of 112 by 84 and stretched to w by h, so the same frame fits the sets in the match and a big picture in the film.
//  t is in seconds. The same t gives the same frame: hold t and the picture stands still.
//  opts: calm true = no bar rolling through it · name (chair) · card 0..1 how far the card has appeared · names [a,b,c] (cups)
//        back (clock) the second at which the hand goes back, once; without it, once a minute · sway 0..1, light 0..1 (bus)
export const PROGRAMMES=['clock','chair','cups','test','bus'];
const gr=mulberry32(971),GRAIN=Array.from({length:72},()=>[gr()*112|0,gr()*84|0,1+gr()*2|0,gr()<.5]);
// a name on a card: [the whole of it, and the two lines it is set in when it is long]. Worked out once, not in every frame. Joined writing is never cut
const SAID=new Map(),said=n=>{let L=SAID.get(n);if(L)return L;const s=short(n),two=letters(s).length>8?halves(s):null;L=two?[s,...two]:[s];if(SAID.size>=12)SAID.clear();SAID.set(n,L);return L};
const tube=(x,t,calm)=>{x.fillStyle='rgba(159,184,200,.10)';x.fillRect(0,0,112,84);const f=Math.floor(t*12)*13;for(let i=0;i<72;i++){const g=GRAIN[i];x.fillStyle=g[3]?'rgba(226,236,240,.13)':'rgba(8,10,14,.18)';x.fillRect((g[0]+f*(1+i%3))%112,(g[1]+f*(1+i%2)*5)%84,g[2],1)}
 x.fillStyle='rgba(6,8,12,.20)';for(let y=0;y<84;y+=3)x.fillRect(0,y,112,1);
 if(!calm){const y=((t*7)%130+130)%130-16;x.fillStyle='rgba(200,216,224,.07)';x.fillRect(0,y,112,11);x.fillStyle='rgba(8,10,14,.16)';x.fillRect(0,y+11,112,1);x.fillRect(0,y+4,112,1)}
 const g=x.createRadialGradient(56,42,34,56,42,76);g.addColorStop(0,'rgba(8,10,14,0)');g.addColorStop(1,'rgba(8,10,14,.72)');x.fillStyle=g;x.fillRect(0,0,112,84)};
const tent=(x,a,b,w,h,n,rot=0)=>{x.save();x.translate(a,b);x.rotate(rot);x.fillStyle='rgba(11,10,12,.35)';poly(x,-w*.5,h*.5,w*.5,h*.5,w*.58,h*.62,-w*.42,h*.62);x.fillStyle='#9d9174';poly(x,-w*.47,-h*.5,w*.47,-h*.5,w*.49,-h*.38,-w*.49,-h*.38);x.fillStyle=PAPER;poly(x,-w*.49,-h*.40,w*.49,-h*.40,w*.53,h*.5,-w*.53,h*.5);x.fillStyle=INK;
 if(n){if(n.length>1){fit(x,n[1],0,-h*.13,w*.92,h*.38,SANS);fit(x,n[2],0,h*.26,w*.92,h*.38,SANS)}else fit(x,n[0],0,h*.07,w*.94,h*.5,SANS)}else{x.fillStyle='rgba(42,36,34,.5)';x.fillRect(-w*.28,h*.06,w*.56,Math.max(.8,h*.05))}x.restore()};
const cupAt=(x,a,b)=>{x.fillStyle='rgba(30,20,12,.30)';x.beginPath();x.ellipse(a+2,b+10,8,2.4,0,0,TAU);x.fill();cupOnly(x,a,b)};
const cupOnly=(x,a,b)=>{x.fillStyle='#b3a888';poly(x,a-8,b-10,a+8,b-10,a+5.6,b+10,a-5.6,b+10);x.fillStyle='#e6dec6';poly(x,a-8,b-10,a+2.5,b-10,a+1.6,b+10,a-5.6,b+10);x.fillStyle=RED;poly(x,a-7.2,b-3,a+7.2,b-3,a+6.9,b-.6,a-6.9,b-.6);x.fillStyle='#f0ead6';x.beginPath();x.ellipse(a,b-10,8.4,2.4,0,0,TAU);x.fill();x.fillStyle='#6a5c46';x.beginPath();x.ellipse(a,b-9.8,6.8,1.6,0,0,TAU);x.fill()};
const line=(x,a,b,c,d,w,s)=>{x.strokeStyle=s;x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()};
// s is the side the arm comes from. Sleeve, cuff, the back of the hand, and the fingers round whatever it holds
const arm=(x,s,hx,hy)=>{const sx=56+s*25,sy=-8;line(x,sx,sy,hx+s*4,hy-7,15,'#1c1a1f');line(x,hx+s*4+(sx-hx-s*4)*.10,hy-7+(sy-hy+7)*.10,hx+s*3.6,hy-5,11,PAPER);line(x,hx+s*3,hy-3,hx+s*1.5,hy+1,10,'#8b8d90')};
const GL='#a5a7a8',GD='#55575c';
const holding=(x,s,a,b)=>{arm(x,s,a+s*9,b);for(let i=0;i<4;i++){const y=b-4+i*3.2,e=a-s*(3.6-Math.abs(i-1.3)*.9);line(x,a+s*9.5,y-.6,e,y,4.1,GD);line(x,a+s*9.5,y-.6,e,y,2.8,GL)}};
const pointing=(x,s,a,b)=>{arm(x,s,a+s*6,b-12);line(x,a+s*5,b-12,a+s*.6,b,4.4,GD);line(x,a+s*5,b-12,a+s*.6,b,3,GL);for(let i=0;i<3;i++){const q=a+s*(5.5+i*2.6);line(x,q,b-11,q-s*1,b-6+i*.6,4,GD);line(x,q,b-11,q-s*1,b-6+i*.6,2.7,GL)}};
const SHOW={
 clock(x,t,o){x.fillStyle='#33231a';x.fillRect(0,0,112,84);for(let i=0;i<8;i++){x.fillStyle=i%2?'#3a281c':'#2c1e16';x.fillRect(i*14,0,13,84)}x.fillStyle='rgba(255,217,160,.10)';poly(x,20,0,92,0,112,84,0,84);
  x.fillStyle='rgba(8,6,6,.45)';box(x,25,8,66,66,12);x.fill();x.fillStyle='#7a5030';box(x,23,5,66,66,12);x.fill();x.fillStyle=WOOD;box(x,25,7.5,62,62,10);x.fill();x.fillStyle=PAPER;x.beginPath();x.arc(56,38,27.5,0,TAU);x.fill();x.strokeStyle='#b9ad8c';x.lineWidth=1.5;x.stroke();
  // twelve cups' worth of marks: blocks, not figures
  x.fillStyle=INK;for(let i=0;i<12;i++){x.save();x.translate(56,38);x.rotate(i/12*TAU);if(i%3)x.fillRect(-.9,-25,1.8,4);else x.fillRect(-2,-25,4,6);x.restore()}
  const n=Math.floor(t),b=o.back===undefined?(n>=23?Math.floor((n-23)/60)+1:0):(t>=o.back?1:0),s=(o.back===undefined?n:Math.floor(t))-2*b,m=-3+s/60,hand=(a,l,w,c,q=0)=>{const S=Math.sin(a),C=-Math.cos(a);line(x,56-S*q,38-C*q,56+S*l,38+C*l,w,c)};
  hand((2+(57+s/60)/60)/12*TAU,13,3.6,INK);hand(m/60*TAU,20,2.6,INK);hand(s/60*TAU,23,1.5,'#9a2a2c',7);x.fillStyle='#9a2a2c';x.beginPath();x.arc(56,38,2.4,0,TAU);x.fill();x.fillStyle=PAPER;x.fillRect(55.3,37.3,1.4,1.4);
  x.fillStyle='rgba(216,207,180,.92)';fit(x,'THE LATE TABLE',56,77.5,64,7.5,SANS)},
 chair(x,t,o){x.fillStyle='#1a1719';x.fillRect(0,0,112,84);x.fillStyle='#2a2325';x.fillRect(0,0,112,56);for(let i=0;i<10;i++){x.fillStyle=i%2?'#241e20':'#312829';x.fillRect(i*12-4,0,9,56)}x.fillStyle='#3b2b20';x.fillRect(0,56,112,28);x.fillStyle='rgba(255,217,160,.13)';x.beginPath();x.ellipse(56,74,54,17,0,0,TAU);x.fill();poly(x,42,0,70,0,104,70,8,70);
  // the chair: two posts, a rail, a padded back, a padded seat
  x.fillStyle='rgba(8,6,6,.5)';x.beginPath();x.ellipse(60,84,42,7,0,0,TAU);x.fill();const P='#5f3d24',L='#92633a';for(const s of[-1,1]){line(x,56+s*25,8,56+s*27,62,5,'#2a190f');line(x,56+s*25,8,56+s*27,62,3.4,P);line(x,56+s*24.5,8,56+s*26,40,1,L);line(x,56+s*34,64,56+s*35,92,6,'#2a190f');line(x,56+s*34,64,56+s*35,92,4,P)}
  x.fillStyle='#2a190f';box(x,29,6,54,8,3);x.fill();x.fillStyle=P;box(x,30,7,52,6,2.5);x.fill();x.fillStyle=L;x.fillRect(32,7.5,48,1.2);x.fillStyle='#4a1518';box(x,34,17,44,26,4);x.fill();x.fillStyle='#7c2a2c';box(x,35,17.5,42,23,4);x.fill();x.fillStyle='rgba(255,217,160,.16)';box(x,37,18.5,38,7,3);x.fill();x.fillStyle='#4a1518';for(const[a,b]of[[46,26],[66,26],[56,33]]){x.beginPath();x.arc(a,b,1.3,0,TAU);x.fill()}
  x.fillStyle='#4a1518';poly(x,29,49,83,49,94,66,18,66);x.fillStyle='#8a3232';poly(x,30,49,82,49,92,63,20,63);x.fillStyle='rgba(255,217,160,.20)';poly(x,34,50,78,50,82,55,30,55);x.fillStyle=P;x.fillRect(18,66,76,5);x.fillStyle=L;x.fillRect(18,66,76,1);
  if(o.name!==undefined&&o.name!==null){const a=o.card===undefined?1:clamp(o.card,0,1);if(a>0){x.globalAlpha*=a;tent(x,56,47,68,27,said(o.name));x.globalAlpha=1}}void t},
 cups(x,t,o){const T=Math.floor(t*12+1e-4)/12,c=((T%6)+6)%6,out=ease((c-5.4)/.55);
  x.fillStyle='#171518';x.fillRect(0,0,112,84);
  // whoever it is, the picture stops at the collar
  x.fillStyle='#26232a';poly(x,20,0,92,0,98,34,14,34);x.fillStyle='#c9c0a6';poly(x,49,0,63,0,56,20);x.fillStyle=RED;poly(x,54,0,58,0,59,16,56,20,53,16);x.fillStyle='#1c1a1f';poly(x,44,0,50,0,56,21,54,30);poly(x,68,0,62,0,56,21,58,30);
  x.fillStyle='#6d5c42';x.fillRect(0,28,112,56);x.fillStyle='#8f7d5c';poly(x,6,28,106,28,112,40,112,84,0,84,0,40);x.fillStyle='rgba(255,217,160,.20)';x.beginPath();x.ellipse(56,58,54,24,0,0,TAU);x.fill();x.fillStyle='rgba(50,34,18,.22)';x.fillRect(0,56.5,112,.8);
  const X=[19,51,83],Y=48,nm=o.names||[],fix=ease((c-2.0)/.25);
  for(let i=0;i<3;i++)tent(x,X[i],72,28,13,nm[i]?said(nm[i]):null,i===2?.17*(1-fix)*(1-out)+.17*out:0);
  // three cups, 0.6 s each: a quarter down, a moment, and away
  for(let i=0;i<3;i++){const u=c-i*.6,s=i===1?1:i===2?1:-1;if(u<0)continue;const dn=1-ease(u/.25),up=ease((u-.35)/.25);if(u>=.25){x.globalAlpha=1-out;cupAt(x,X[i],Y);x.globalAlpha=1}else cupOnly(x,X[i],Y-dn*50);if(u<.62)holding(x,s,X[i]+s*up*5,Y-dn*50-up*52)}
  // then the third card is put straight
  if(c>1.7&&c<2.7){const k=1-ease((c-1.75)/.25)+ease((c-2.4)/.25);for(const s of[-1,1])pointing(x,s,X[2]+s*(15+k*3),70+s*2*(1-fix)-k*62)}},
 test(x){x.fillStyle='#22262a';x.fillRect(0,0,112,84);const C=['#8C7A62','#6b7d80','#7a5b4a','#5c6650','#55606c','#7f7150','#6a4a4c','#4f6a66','#77684f','#5b5664','#876a4c','#5e6f5c'];
  for(let i=0;i<12;i++){const a=6+(i%4)*25.3,b=5+(i>>2)*20;x.fillStyle=C[i];x.fillRect(a,b,24.2,19);x.fillStyle='rgba(235,228,205,.10)';x.fillRect(a,b,24.2,2);x.fillStyle='#ece4cc';x.font=`bold 14px ${SANS}`;x.textAlign='center';x.textBaseline='middle';x.fillText(i===6?'13':String(i+1),a+12.1,b+10.3)}
  for(let i=0;i<9;i++){const v=22+i*25;x.fillStyle=`rgb(${v},${v*.98|0},${v*.92|0})`;x.fillRect(6+i*11.1,66,11.3,4)}x.fillStyle='#ece4cc';fit(x,'PLEASE STAY SEATED',56,76.5,92,7.5,SANS)},
 bus(x,t,o){const S=o.sway===undefined?1:clamp(o.sway,0,1),L=o.light===undefined?1:clamp(o.light,0,1),VX=56,VY=32,at=(a,b,z)=>[VX+a/z,VY+b/z],quad=(c,a,b,d)=>{x.fillStyle=c;poly(x,...a,...b,...d[0],...d[1])};
  x.fillStyle='#232a3c';x.fillRect(0,0,112,84);
  // the walls of the bus run away from you to the front
  const N=.55,F=3.4;quad('#b9b6a8',at(-60,-34,N),at(60,-34,N),[at(60,-34,F),at(-60,-34,F)]);quad('#3b3d44',at(-60,44,N),at(60,44,N),[at(60,44,F),at(-60,44,F)]);quad('#565a63',at(-13,44,N),at(13,44,N),[at(13,44,F),at(-13,44,F)]);
  for(const s of[-1,1]){quad('#2c477c',at(s*60,-34,N),at(s*60,44,N),[at(s*60,44,F),at(s*60,-34,F)]);quad('#101a2c',at(s*60,-22,N),at(s*60,4,N),[at(s*60,4,F),at(s*60,-22,F)]);for(let i=0;i<5;i++){const z=.72*Math.pow(1.42,i);quad('#a9adb2',at(s*60,-22,z),at(s*60,4,z),[at(s*60,4,z*1.06),at(s*60,-22,z*1.06)])}line(x,...at(s*22,-27,N),...at(s*22,-27,F),1.4,'#c79f36')}
  for(let i=0;i<4;i++){const z=.8*Math.pow(1.5,i);quad('#ffeccb',at(-9,-34,z),at(9,-34,z),[at(9,-34,z*1.2),at(-9,-34,z*1.2)])}
  // the front: the driver's window, and the old set that is on
  const[a0,b0]=at(-60,-34,F),[a1,b1]=at(60,44,F);x.fillStyle='#345289';x.fillRect(a0,b0,a1-a0,b1-b0);x.fillStyle='#0c1424';x.fillRect(a0+2,b0+3,a1-a0-4,10);x.fillStyle='#6a4a2c';x.fillRect(50,28,12,9);x.fillStyle=TV;x.fillRect(51.5,29.5,7,6);x.fillStyle=LAMP;x.fillRect(60,30,1,1.4);
  // four rows, the far ones first. On the left, the second seat from the back has nobody in it
  const H=['#5c4634','#3b2e2a','#77664c','#40434c','#6b4a38','#2f2b30','#7a6a58','#4b3a3c'];for(let r=3;r>=0;r--){const z=Math.pow(1.5,r);for(const s of[-1,1]){const k=r*2+(s>0?1:0),e=k===2,w=Math.sin(t*1.7+r*.35)*1.6*S,[a,b]=at(s*42,0,z),q=1/z;
   if(!e){const h=a+w*q,y=b+(-7+Math.abs(Math.sin(t*3.4+k))*-.8*S)*q;x.fillStyle=H[(k+5)%8];box(x,h-10*q,y+6*q,20*q,20*q,6*q);x.fill();x.fillStyle=H[k];x.beginPath();x.ellipse(h,y,6.6*q,7.8*q,w*.03,0,TAU);x.fill();x.fillStyle='rgba(255,236,203,.12)';x.beginPath();x.ellipse(h-1*q,y-4.4*q,4.4*q,2.6*q,0,0,TAU);x.fill();if(k%3===0){x.fillStyle=H[(k+3)%8];x.beginPath();x.ellipse(h,y-3*q,7.2*q,5.4*q,0,Math.PI,TAU);x.fill()}}
   x.fillStyle='#47161e';box(x,a-14*q,b+4*q,28*q,44*q,4*q);x.fill();x.fillStyle=e?'#9a3a44':'#84303a';box(x,a-12.6*q,b+5*q,25.2*q,41*q,3.4*q);x.fill();x.fillStyle='rgba(255,236,203,.22)';x.fillRect(a-11*q,b+6*q,22*q,1.6*q);x.fillStyle='#1a2036';x.fillRect(a-12*q,b+40*q,24*q,4*q);
   // its belt hangs over the back and moves a little after the others
   if(e){const g=a+9*q+Math.sin(t*1.7-.9)*1.4*q*S;line(x,a+9*q,b+4*q,g,b+21*q,2.6*q,'#d8d8d0');x.fillStyle='#c8503f';x.fillRect(g-2.6*q,b+20*q,5.2*q,5*q)}}}
  if(L<1){x.fillStyle=`rgba(8,10,16,${((1-L)*.94).toFixed(3)})`;x.fillRect(0,0,112,84)}}};
const NONE={};
export function programme(ctx,w,h,id,t,opts){const o=opts||NONE,x=ctx,f=SHOW[id]||SHOW.test;t=+t||0;x.save();x.globalAlpha=1;x.globalCompositeOperation='source-over';x.beginPath();x.rect(0,0,w,h);x.clip();x.scale(w/112,h/84);x.lineCap=x.lineJoin='round';f(x,t,o);tube(x,t,!!o.calm);x.restore()}
