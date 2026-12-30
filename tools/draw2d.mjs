// v124: the six new foes are drawn here, straight in 2D with one shaky black marker, at the size of the other sheets in foes2d (40 dots to a metre, no soft edges).
//  PW=<something that can require playwright> node tools/draw2d.mjs   writes foes2d/*.png and adds to foes2d/meta.json
import fs from 'fs';import{createRequire}from'module';const require=createRequire(process.env.PW||import.meta.url);const{chromium}=require('playwright');
const here=new URL('..',import.meta.url).pathname;
const page=ONLY=>{
 const S=3,K='#0c0e1c';let x,rn=1;const rnd=()=>{rn=(rn*16807)%2147483647;return rn/2147483647},J=(k=1)=>(rnd()-.5)*k;
 const path=(P,shut,j=1.1)=>{x.beginPath();const n=P.length;const Q=P.map(p=>[p[0]+J(j),p[1]+J(j)]);if(shut){x.moveTo((Q[n-1][0]+Q[0][0])/2,(Q[n-1][1]+Q[0][1])/2);for(let i=0;i<n;i++){const b=Q[(i+1)%n];x.quadraticCurveTo(Q[i][0],Q[i][1],(Q[i][0]+b[0])/2,(Q[i][1]+b[1])/2)}x.closePath()}else{x.moveTo(...Q[0]);for(let i=1;i<n-1;i++)x.quadraticCurveTo(Q[i][0],Q[i][1],(Q[i][0]+Q[i+1][0])/2,(Q[i][1]+Q[i+1][1])/2);x.lineTo(...Q[n-1])}};
 const ink=(f,w=5)=>{if(f){x.fillStyle=f;x.fill()}if(w){x.lineWidth=w;x.strokeStyle=K;x.stroke()}};
 const blob=(P,f,w)=>{path(P,1);ink(f,w)},ell=(a,b,r,q,f,w=5,rot=0)=>{const P=[];for(let i=0;i<12;i++){const t=i/12*Math.PI*2,c=Math.cos(t)*r*1.035,s=Math.sin(t)*q*1.035;P.push([a+c*Math.cos(rot)-s*Math.sin(rot),b+c*Math.sin(rot)+s*Math.cos(rot)])}path(P,1,.9);ink(f,w)};
 const poly=(P,f,w=5)=>{x.beginPath();P.forEach((p,i)=>{const q=[p[0]+J(1.2),p[1]+J(1.2)];i?x.lineTo(...q):x.moveTo(...q)});x.closePath();ink(f,w)};
 const line=(P,w=5,c=K)=>{path(P,0);x.lineWidth=w;x.strokeStyle=c;x.stroke()},tube=(P,w,c)=>{const s=rn;line(P,w+9);rn=s;line(P,w,c)};
 const eye=(a,b,r,lx=2,ly=0,p=.45,f='#fff')=>{ell(a,b,r,r*1.12,f,4);ell(a+lx,b+ly,r*p,r*p*1.1,K,0);ell(a+lx-r*.12,b+ly-r*.18,r*.14,r*.14,'#fff',0)};
 const legs=(cx,y,u,sp,c,shoe,len=20)=>{for(const s of[-1,1]){const p=u*6.283+(s>0?Math.PI:0),fx=cx+s*sp+Math.sin(p)*9,lift=Math.max(0,Math.cos(p))*9,fy=y+len-lift;tube([[cx+s*sp,y],[cx+s*sp+2,y+len*.5-lift*.5],[fx,fy]],6,c);blob([[fx-8,fy-5],[fx+5,fy-7],[fx+15,fy+1],[fx+14,fy+8],[fx-9,fy+8]],shoe,5)}};
 const teeth=(P,n,h,up)=>{for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,A=[P[0]+(P[2]-P[0])*a,P[1]+(P[3]-P[1])*a],B=[P[0]+(P[2]-P[0])*b,P[1]+(P[3]-P[1])*b];poly([A,B,[(A[0]+B[0])/2,(A[1]+B[1])/2+(up?-h:h)]],'#fff',3)}};
 const sh=(k)=>[J(k),J(k)];
 const D={
  // a vacuum cleaner that is always hungry
  slurp:{w:176,h:150,cl:{a:6,b:4,c:4},f(k,i,n){const u=i/n,m=k==='a'?Math.sin(u*6.283):0,q=k==='b'?sh(5):[0,0],c=k==='c'?1:0;x.translate(q[0],q[1]);
   line([[30,122],[14,118+m*4],[8,96],[17,80+m*5]],5);poly([[10,80+m*5],[25,78+m*5],[24,68+m*5],[11,70+m*5]],'#ffd23d',4);line([[14,69+m*5],[13,61+m*5]],4);line([[21,68+m*5],[21,60+m*5]],4);
   for(const a of[44,92]){ell(a,134,12,12,'#2a2f52',5);ell(a,134,4,4,'#c3cede',0)}
   const s=c?4*Math.sin(u*12.56):0;blob([[26,120],[24,88],[36,62-s],[66,54-s],[96,62-s],[110,90],[108,122],[66,131]],'#8a5aff',6);blob([[32,116],[34,112],[66,120],[102,112],[103,118],[66,126]],'#6a3ae0',0);line([[30,106],[66,114],[106,105]],4);
   eye(56,84,12,4,k==='c'?3:0);eye(84,83,12,4,k==='c'?3:0);line([[42,66-(k==='a'?0:-3)],[64,74]],6);line([[97,66-(k==='a'?0:-3)],[76,74]],6);
   const hx=c?148:144,hy=(c?104:92)+m*3;tube([[62,54-s],[66,24+m*2],[100,12],[132,30+m*2],[hx-4,hy-26]],13,'#ff8ad0');for(let j=0;j<4;j++){const t=j/3;line([[92+t*34,8+t*t*16],[92+t*30,22+t*t*13]],2.5)}
   if(c){blob([[hx-14,hy-28],[hx+8,hy-28],[hx+20,hy+18],[hx+8,hy+30],[hx-20,hy+30],[hx-28,hy+16]],'#ffd23d',6);ell(hx-3,hy+16,18,12,'#3a0f2a',5);teeth([hx-19,hy+9,hx+13,hy+9],4,9);teeth([hx-17,hy+25,hx+11,hy+25],4,8,1);for(let j=0;j<3;j++){const a=(u+j/3)%1;ell(hx-10+j*8,hy+44-a*18,3,3,['#ff4a6a','#3ad8ff','#5aff8a'][j],2.5)}}
   else{blob([[hx-12,hy-26],[hx+8,hy-26],[hx+20,hy+8],[hx+18,hy+18],[hx-24,hy+18],[hx-24,hy+8]],'#ffd23d',6);line([[hx-18,hy+8],[hx-2,hy+11],[hx+14,hy+8]],4)}}},
  // a camera that wants your picture, from very close
  snap:{w:140,h:156,cl:{a:6,b:4,c:2},f(k,i,n){const u=i/n,b=k==='a'?Math.abs(Math.sin(u*6.283))*4:0,q=k==='b'?sh(4):[0,0];x.translate(q[0],q[1]-b);legs(66,116+b*.5,k==='a'?u:.25,17,'#3a4470','#ff5a4a',24);
   tube([[26,86],[12,98],[20,110]],6,'#3a4470');ell(21,110,8,8,'#fff',5);
   const hot=k!=='a';poly([[48,40],[84,40],[90,18],[42,18]],hot?'#fffbe0':'#c3cede',6);for(const a of[54,66,78])line([[a,21],[a,37]],3,hot?'#ffd23d':'#8a94b0');if(k==='c'){for(let j=0;j<8;j++){const a=j/8*6.283+i*.4,r=i?26:20;poly([[66+Math.cos(a-.16)*13,28+Math.sin(a-.16)*13],[66+Math.cos(a)*r*1.35,28+Math.sin(a)*r],[66+Math.cos(a+.16)*13,28+Math.sin(a+.16)*13]],'#fff07a',4)}ell(66,28,16,14,'#fff',4)}
   poly([[22,48],[112,46],[116,112],[19,114]],'#4a5a9a',6);poly([[22,48],[112,46],[113,62],[21,64]],'#ff5a4a',5);ell(100,54,5,5,'#ffd23d',3.5);
   ell(66,86,29,29,'#1b2140',6);ell(66,86,21,21,'#7ad0ff',4);const p=k==='b'?6+i*1.5:k==='c'?4:9;ell(68,86,p,p,K,0);ell(60,77,5,5,'#fff',0);line([[42,60],[66,k==='a'?55:64],[90,60]],6);
   tube([[112,84],[126,k==='c'?70:92],[122,k==='c'?60:102]],6,'#3a4470');ell(122,k==='c'?58:103,8,8,'#fff',5)}},
  // an alarm clock that goes off when it feels like it
  tick:{w:140,h:156,cl:{a:6,b:4},f(k,i,n){const u=i/n,b=k==='a'?Math.abs(Math.sin(u*6.283))*4:0,q=k==='b'?sh(7):[0,0];x.translate(q[0],q[1]-b);legs(70,114+b*.5,k==='a'?u:.25,18,'#2a3a5a','#ffd23d',24);
   const hz=k==='b'?(i%2?-15:15):0;line([[70,34],[70+hz*.6,20]],6);ell(70+hz,15,7,7,'#c3cede',4);for(const s of[-1,1]){ell(70+s*29,32,19,14,'#ffb02a',6,s*.55);line([[70+s*20,44],[70+s*14,50]],6)}
   ell(70,78,44,43,'#25c4b8',6);ell(70,78,33,32,'#fffdf0',5);for(let j=0;j<12;j++){const a=j/12*6.283;line([[70+Math.sin(a)*29,78-Math.cos(a)*28],[70+Math.sin(a)*(j%3?26:23),78-Math.cos(a)*(j%3?25:22)]],3)}
   const w=k==='b';eye(58,70,8,w?0:1,0,w?.25:.5);eye(82,70,8,w?0:1,0,w?.25:.5);line([[48,60],[64,w?64:58]],4);line([[92,60],[76,w?64:58]],4);
   if(w)ell(70,95,9,7,'#8a1030',4);else line([[60,96],[70,92],[80,96]],4);const a=w?i*1.6:u*6.283;tube([[70,82],[70+Math.sin(a)*21,82-Math.cos(a)*21]],1,'#ff3d4d');tube([[70,82],[70+Math.sin(a*.5+2)*14,82-Math.cos(a*.5+2)*14]],1,'#ff3d4d');ell(70,82,4,4,K,0);
   tube([[27,84],[14,k==='b'?70:96]],6,'#2a3a5a');ell(13,k==='b'?68:98,8,8,'#fff',5);tube([[113,84],[127,k==='b'?70:96]],6,'#2a3a5a');ell(128,k==='b'?68:98,8,8,'#fff',5)}},
  // a goldfish with a rank and a grudge
  goldie:{w:150,h:160,cl:{a:6,b:4},f(k,i,n){const u=i/n,m=Math.sin(u*6.283),q=k==='b'?1:0;x.translate(0,Math.abs(m)*-3);legs(70,124,k==='a'?u:.25,18,'#b0703a','#4a3020',18);
   blob([[32,118],[108,118],[102,132],[38,132]],'#b0703a',6);ell(70,82,49,44,'rgba(190,240,255,1)',6);blob([[23,72+m*2],[46,66-m*2],[70,71+m*2],[94,66-m*2],[117,72+m*2],[114,104],[92,122],[48,122],[26,104]],'#4ac8f0',0);line([[24,71+m*2],[46,65-m*2],[70,70+m*2],[94,65-m*2],[116,71+m*2]],3);
   const fy=88+m*3;blob([[42,fy],[24,fy-14],[31,fy],[24,fy+15]],'#ff8a1a',4.5);blob([[38,fy],[52,fy-18],[78,fy-20],[97,fy-5],[97,fy+7],[78,fy+20],[52,fy+17]],'#ff9a2a',5);blob([[58,fy-17],[66,fy-27],[78,fy-19]],'#ff7a10',4);eye(79,fy-7,9,3,1);line([[69,fy-18],[88,fy-13]],5);if(q)ell(98,fy+5,6,7,'#6a1020',4);else line([[90,fy+8],[97,fy+5]],4);blob([[60,fy+5],[52,fy+13],[66,fy+13]],'#ff7a10',3.5);
   ell(38,98-i*3,3.5,3.5,'#e8fbff',2.5);ell(100,110-i*4,3,3,'#e8fbff',2.5);line([[34,58],[30,72],[31,84]],5,'#ffffff');
   ell(70,41,33,8,'#dff6ff',5);blob([[38,36],[34,16],[54,10],[70,14],[86,10],[106,16],[102,36],[70,42]],'#23305e',6);poly([[36,32],[104,32],[102,41],[38,41]],'#ffd23d',5);ell(70,22,7,7,'#ffd23d',4);
   tube([[118,86],[132,q?72:88]],6,'#b0703a');line([[133,q?74:90],[137,q?54:70]],5);ell(138,(q?44:60),9,10,q?'#bff4ff':'rgba(0,0,0,0)',5)}},
  // looks like a present. Is not a present
  sam:{w:140,h:172,cl:{a:6,b:2,c:4},f(k,i,n){const u=i/n,o=k==='a'?0:k==='b'?[10,26][i]:16+12*Math.abs(Math.sin(u*6.283)),hp=k==='c'?Math.abs(Math.sin(u*6.283))*10:0;x.translate(k==='a'&&i===3?2:0,32-hp);
   if(k==='c')legs(70,112+hp*.6,u,20,'#e8344a','#2a2f52',12);
   poly([[26,62],[114,62],[110,k==='c'?116:128],[30,k==='c'?116:128]],'#25c4ff',6);poly([[60,62],[80,62],[79,k==='c'?116:128],[61,k==='c'?116:128]],'#ff4a8a',5);
   if(o){blob([[28,64],[30,60-o],[70,52-o],[110,60-o],[112,64],[70,72]],'#3a0f2a',6);teeth([32,64,108,64],7,-12);teeth([32,60-o,108,60-o],7,11);eye(52,48-o*.55,11,2,2);eye(88,48-o*.55,11,2,2);if(k!=='b')blob([[62,64],[84,64],[90,78],[78,88],[66,80]],'#ff5a7a',5)}
   x.save();x.translate(70,58);x.rotate(o?-.10-.05*Math.sin(u*9):0);x.translate(-70,-58-o*1.15);poly([[20,44],[120,44],[118,64],[22,64]],'#4ad2ff',6);poly([[58,44],[82,44],[82,64],[58,64]],'#ff4a8a',5);blob([[70,44],[44,46],[34,24],[54,20]],'#ff4a8a',6);blob([[70,44],[96,46],[106,24],[86,20]],'#ff4a8a',6);ell(70,40,8,8,'#ff7ab0',5);if(k==='a'&&i===4){eye(48,58,6,1,0);eye(92,58,6,1,0)}x.restore()}},
  // he has one volume
  larry:{w:170,h:160,cl:{a:6,b:4,c:4},f(k,i,n){const u=i/n,b=k==='a'?Math.abs(Math.sin(u*6.283))*4:0,q=k==='b'?sh(3):[0,0],c=k==='c';x.translate(q[0],q[1]-b);legs(62,118+b*.5,k==='a'?u:.25,13,'#2a3050','#0f1226',24);
   poly([[40,88],[84,88],[88,122],[38,122]],'#3a4a8a',6);poly([[56,88],[70,88],[63,98]],'#fff',4);poly([[60,96],[67,96],[70,114],[63,120],[57,114]],'#ff4a4a',4);
   const s=k==='b'?1-.05*i:c?1.06+.05*(i%2):1;x.save();x.translate(56,60);x.rotate(k==='b'?-.12:c?.02:Math.sin(u*6.283)*.04);x.scale(s,s);poly([[-34,-14],[-14,-18],[-14,18],[-34,14]],'#c3cede',6);poly([[-14,-20],[60,-44],[60,46],[-14,22]],'#ffd23d',6);ell(62,1,15,46,'#ff8a2a',6);ell(64,1,9,c?38:30,'#5a0f1e',5);if(c){ell(64,16,6,12,'#ff5a7a',4)}
   eye(8,-10,10,3,1);eye(32,-14,11,3,1);line([[-4,-26],[17,c?-18:-22]],6);line([[22,-32],[45,c?-22:-27]],6);line([[-34,2],[-44,2]],5);x.restore();
   if(c)for(let j=0;j<3;j++){const a=(j-1)*.45,r=i%2?8:0;line([[140+r+(j===1?0:-4),60+a*44],[158+r*.6-(j===1?0:6),60+a*66]],5.5)}
   tube([[40,98],[24,c?86:108]],6,'#3a4a8a');ell(22,c?84:110,8,8,'#fff',5);tube([[84,98],[98,k==='a'?110:92]],6,'#3a4a8a');ell(100,k==='a'?112:90,8,8,'#fff',5)}},
  // Wobble: a pudding that somebody loves very much
  wob:{w:104,h:120,cl:{a:6},f(k,i,n){const u=i/n,s=Math.sin(u*6.283)*5;for(const a of[-1,1])blob([[52+a*20-9,104],[52+a*20+9,104],[52+a*20+11,113],[52+a*20-11,113]],'#1f9c8c',5);
   tube([[52,30+s],[50,20+s],[56,11+s]],4,'#5ad06a');blob([[56,13+s],[70,3+s],[80,10+s],[66,19+s]],'#7dff8a',4.5);
   blob([[52,26+s],[24-s*.5,40+s],[13-s,78],[16-s,102],[52,109],[88+s,102],[91+s,78],[80+s*.5,40+s]],'#4ae8d0',6);blob([[22-s,86],[52,96],[82+s,86],[84+s,101],[52,106],[20-s,101]],'#2ac4ae',0);line([[29,58+s],[33,46+s],[42,40+s]],6,'#d8fff8');
   eye(39,64+s*.6,10,1,1,.62);eye(67,64+s*.6,10,1,1,.62);line([[42,82+s*.4],[53,89+s*.4],[64,82+s*.4]],5);poly([[50,86+s*.4],[58,86+s*.4],[57,95+s*.4],[51,95+s*.4]],'#fff',3.5);ell(25,78,5,4,'#ff8ab8',0);ell(80,78,5,4,'#ff8ab8',0)}},
  // Granny Crumb. She has lost him again
  gran:{w:270,h:270,cl:{a:2,b:2,c:2},f(k,i){const m=k==='b',h=k==='c',q=m?sh(7):[0,i*2];x.translate(q[0],q[1]);
   blob([[36,270],[42,212],[78,186],[152,186],[188,212],[196,270]],'#ff5aa0',6);for(const[a,b]of[[62,232],[96,214],[132,240],[166,222],[92,256],[172,256]])ell(a,b,6,6,'#fff',0);blob([[84,192],[115,206],[146,192],[150,210],[115,222],[80,210]],'#fff',5);
   ell(115,34,30,25,'#e6e8f4',6);line([[98,30],[115,22],[133,31]],4);ell(115,58,68,40,'#e6e8f4',6);for(const s of[-1,1]){ell(115+s*66,92,21,27,'#e6e8f4',6);ell(115+s*66,92,9,12,null,4)}
   blob([[62,72],[115,56],[168,72],[176,122],[154,176],[115,194],[76,176],[54,122]],m?'#ff8a7a':'#ffd2b0',6);line([[70,78],[92,66],[115,72],[140,65],[161,79]],5);
   for(const s of[-1,1]){ell(115+s*27,112,25,25,'#dff6ff',6);const e=m?5:h?0:9;if(h)line([[115+s*27-11,114],[115+s*27,105],[115+s*27+11,114]],6);else{ell(115+s*27-(m?s*4:0),113,e,e*1.1,K,0)}line(h?[[115+s*12,82],[115+s*30,76],[115+s*47,83]]:[[115+s*8,m?96:88],[115+s*28,m?84:80],[115+s*50,m?74:76]],8)}line([[106,110],[115,106],[124,110]],5);
   line([[112,122],[104,140],[119,143]],5);
   if(h){blob([[84,152],[115,160],[146,152],[136,176],[115,182],[94,176]],'#8a1030',5);poly([[104,157],[125,157],[124,166],[105,166]],'#fff',3)}else if(i||m){ell(115,164,m?27:19,m?19:14,'#8a1030',5);poly([[102,151],[113,151],[112,161],[103,161]],'#fff',3)}else line([[92,164],[115,157],[138,165]],6);
   if(m)for(const s of[-1,1])for(let j=0;j<2;j++)blob([[115+s*(88+j*4),52-j*18],[115+s*(100+j*5),44-j*18],[115+s*(108+j*5),56-j*18],[115+s*(98+j*4),62-j*18]],'#fff',4);
   if(!h){tube([[186,232],[206,200],[208,i?150:164]],13,'#ffd2b0');x.save();x.translate(208,i?138:152);x.rotate(i?-.35:.15);poly([[-34,-11],[34,-11],[34,11],[-34,11]],'#d8944a',6);poly([[-48,-5],[-34,-5],[-34,5],[-48,5]],'#a86a2a',5);poly([[34,-5],[48,-5],[48,5],[34,5]],'#a86a2a',5);x.restore()}}},
  bub:{w:104,h:104,cl:{a:4},f(k,i){const r=42+(i%2)*2;ell(52,52,r,86-r,'rgba(170,240,255,1)',5);ell(52,52,r-8,78-r,'#c8f8ff',0);line([[24,48],[29,33],[40,25]],7,'#ffffff');ell(72,74,5,4,'#ffffff',0);ell(35,66,4,4,'#ffb8f0',0)}},
  word0:{w:150,h:80,cl:{a:3},f(){W('HEY','#ffd23d')}},word1:{w:150,h:80,cl:{a:3},f(){W('YOU','#ff5a7a')}},word2:{w:150,h:80,cl:{a:3},f(){W('RUN','#5affa8')}}};
 const LT={H:[[[0,0],[0,40]],[[24,0],[24,40]],[[0,20],[24,20]]],E:[[[22,0],[0,0],[0,40],[22,40]],[[0,20],[18,20]]],Y:[[[0,0],[12,19],[24,0]],[[12,19],[12,40]]],O:[[[12,0],[0,6],[0,34],[12,40],[24,34],[24,6],[12,0]]],U:[[[0,0],[0,34],[12,40],[24,34],[24,0]]],R:[[[0,40],[0,0],[18,1],[23,11],[17,20],[0,21]],[[11,21],[24,40]]],N:[[[0,40],[0,0],[24,40],[24,0]]]};
 const W=(t,c)=>{for(const[w,q]of[[24,K],[13,c]]){const s=rn;[...t].forEach((l,i)=>{x.save();x.translate(20+i*43,20+(i%2)*4);x.rotate((i-1)*.07);for(const P of LT[l]){x.beginPath();P.forEach((p,j)=>j?x.lineTo(p[0]+J(2),p[1]+J(2)):x.moveTo(p[0]+J(2),p[1]+J(2)));x.lineWidth=w;x.strokeStyle=q;x.stroke()}x.restore()});rn=w>20?s:rn}};
 const out={},meta={};for(const nm in D){if(ONLY.length&&!ONLY.includes(nm))continue;const d=D[nm],F=[];let at=0;const cl={};for(const k in d.cl){cl[k]=[at,d.cl[k]];at+=d.cl[k];for(let i=0;i<d.cl[k];i++)F.push([k,i,d.cl[k]])}const cols=Math.min(F.length,Math.floor(2000/d.w)),rows=Math.ceil(F.length/cols),o=document.createElement('canvas');o.width=cols*d.w;o.height=rows*d.h;const ox=o.getContext('2d');
  F.forEach((f,i)=>{const c=document.createElement('canvas');c.width=d.w*S;c.height=d.h*S;x=c.getContext('2d');x.scale(S,S);x.lineJoin=x.lineCap='round';rn=(i+1)*7919+nm.length*131;x.save();d.f(...f);x.restore();const a=x.getImageData(0,0,c.width,c.height).data,q=ox.createImageData(d.w,d.h);for(let y=0;y<d.h;y++)for(let b=0;b<d.w;b++){const p=((y*S+1)*c.width+b*S+1)*4,e=(y*d.w+b)*4;if(a[p+3]>127){q.data[e]=a[p];q.data[e+1]=a[p+1];q.data[e+2]=a[p+2];q.data[e+3]=255}}ox.putImageData(q,(i%cols)*d.w,Math.floor(i/cols)*d.h)});
  out[nm]=o.toDataURL();meta[nm]={w:d.w,h:d.h,W:d.w/40,H:d.h/40,y0:-.12,x0:0,cols,n:F.length,rows,cl}}return{out,meta}};
const br=await chromium.launch(),p=await br.newPage();p.on('pageerror',e=>console.log('ERR',e.message));const o=await p.evaluate(page,process.argv.slice(2));const mf=here+'foes2d/meta.json',meta=JSON.parse(fs.readFileSync(mf));for(const n in o.out){fs.writeFileSync(here+'foes2d/'+n+'.png',Buffer.from(o.out[n].split(',')[1],'base64'));meta[n]=o.meta[n]}fs.writeFileSync(mf,JSON.stringify(meta));await br.close();console.log(Object.keys(o.out).join(' '));
