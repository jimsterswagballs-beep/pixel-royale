// v110: the voice of "Dead Air". Speech made from nothing: text becomes sounds (a small dictionary, and spelling rules for names), sounds become a row of throat
// shapes, and a buzz or a breath is pushed through them. No recordings and no text-to-speech from the phone, so it is the same everywhere, and it can be whispered,
// slowed down, played backwards, broken, and put behind you.
import {WORDS} from './voicewords.js';
const SR=16000,R=Math.random,clamp=(x,a,b)=>x<a?a:x>b?b:x;
// name:[F1,F2,F3, seconds, buzz, breath, hiss, hiss frequency, hiss width, F1 end, F2 end]
const P={IY:[280,2250,2900,.13,1],IH:[400,1950,2550,.10,1],EH:[550,1800,2480,.12,1],AE:[680,1700,2410,.15,1],AA:[730,1100,2440,.16,1],AO:[580,860,2410,.16,1],UH:[450,1050,2240,.10,1],UW:[310,900,2240,.14,1],AH:[620,1200,2400,.11,1],AX:[500,1450,2450,.07,.9],ER:[480,1330,1640,.15,1],
 EY:[500,1900,2500,.16,1,0,0,0,0,310,2250],AY:[720,1150,2400,.19,1,0,0,0,0,350,2100],OY:[560,880,2400,.20,1,0,0,0,0,350,2000],AW:[720,1250,2400,.19,1,0,0,0,0,420,900],OW:[540,1000,2350,.17,1,0,0,0,0,380,800],
 L:[360,1050,2800,.07,.65],R:[330,1100,1500,.08,.7],W:[300,650,2200,.07,.65],Y:[270,2200,3000,.06,.65],M:[260,1000,2200,.08,.6],N:[260,1500,2500,.07,.6],NG:[260,2000,2600,.09,.6],
 S:[300,1700,2500,.11,0,0,.55,5600,.5],Z:[280,1700,2500,.09,.35,0,.32,5400,.5],SH:[300,1800,2500,.12,0,0,.62,2700,.4],ZH:[280,1800,2500,.09,.35,0,.35,2700,.4],F:[300,1100,2200,.10,0,0,.20,4600,1.4],V:[260,1100,2200,.06,.5,0,.09,4400,1.4],TH:[300,1400,2500,.10,0,0,.17,5400,1.4],DH:[270,1400,2500,.05,.5,0,.06,5000,1.4],HH:[500,1500,2500,.06,0,.55],
 P:[300,850,2200,.09,0,0,.35,900,1,,,'s'],T:[300,1750,2600,.085,0,0,.75,4300,.8,,,'s'],K:[300,1950,2400,.095,0,0,.6,1900,.6,,,'s'],B:[250,850,2200,.07,.22,0,.18,800,1,,,'s'],D:[250,1700,2600,.065,.22,0,.32,3700,.8,,,'s'],G:[250,1950,2400,.075,.22,0,.28,1800,.6,,,'s'],_:[500,1500,2500,.10,0]};
const V=new Set(['IY','IH','EH','AE','AA','AO','UH','UW','AH','AX','ER','EY','AY','OY','AW','OW']);
// spelling rules: longest match first. Good enough for names
const RU=[['tion','SH AX N'],['ough','AO'],['augh','AO'],['eigh','EY'],['tch','CH'],['igh','AY'],['ing$','IH NG'],['ck','K'],['ch','CH'],['sh','SH'],['th','TH'],['ph','F'],['wh','W'],['qu','K W'],['ng$','NG'],['kn','N'],['wr','R'],['ee','IY'],['ea','IY'],['oo','UW'],['ou','AW'],['ow','OW'],['oa','OW'],['oi','OY'],['oy','OY'],['ai','EY'],['ay','EY'],['ey$','IY'],['ie$','IY'],['ei','EY'],['au','AO'],['aw','AO'],['ew','UW'],['ar','AA R'],['or','AO R'],['er','ER'],['ir','ER'],['ur','ER'],['y$','IY'],['e$',''],['le$','AX L'],['x','K S'],['a','AE'],['b','B'],['c','K'],['d','D'],['e','EH'],['f','F'],['g','G'],['h','HH'],['i','IH'],['j','JH'],['k','K'],['l','L'],['m','M'],['n','N'],['o','AA'],['p','P'],['q','K'],['r','R'],['s','S'],['t','T'],['u','AH'],['v','V'],['w','W'],['y','Y'],['z','Z']];
const DIG=['ZERO','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN'];
function spell(w){let o='',i=0;w=w.replace(/(.)\1+/g,(m,c)=>'eo'.includes(c)?c+c:c);const mg=/^[^aeiouy]*([aeiou])[^aeiouy]e$/.exec(w);while(i<w.length){if(mg&&i===w.length-3&&'aeiou'.includes(w[i])){o+=' '+{a:'EY',e:'IY',i:'AY',o:'OW',u:'UW'}[w[i]];i++;continue}let hit=null;for(const[k,v]of RU){const e=k.endsWith('$'),s=e?k.slice(0,-1):k;if(w.startsWith(s,i)&&(!e||i+s.length===w.length&&i>0)){hit=[s,v];break}}if(!hit){i++;continue}o+=' '+hit[1];i+=hit[0].length}return o.trim()}
// "Hello Turbo99" -> [['HH','AX','L','OW1'],...] with '_' for a pause
export function phones(text){const out=[];for(let w of String(text).replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/(\d+)/g,(m,d)=>' '+(+d<=10?DIG[+d].toLowerCase():d.split('').map(q=>DIG[+q].toLowerCase()).join(' '))+' ').split(/\s+/)){const stop=/[.!?]$/.test(w),com=/,$/.test(w);w=w.replace(/[^a-z']/g,'');if(w){const d=WORDS[w]||WORDS[w.replace(/'/g,'')]||spell(w.replace(/'/g,''));for(const p of d.split(' '))if(p){if(p.startsWith('CH'))out.push('T','SH');else if(p.startsWith('JH'))out.push('D','ZH');else out.push(p)}}if(stop)out.push('_','_','_');else if(com)out.push('_')}return out}
const HOW={low:{f0:84,rate:1.22,fs:.93,br:.10,wob:.03},whisper:{f0:0,rate:1.15,fs:1.02,br:1},child:{f0:275,rate:1.12,fs:1.24,br:.16,wob:.10},man:{f0:112,rate:1.02,fs:1,br:.08,wob:.02},woman:{f0:205,rate:1.02,fs:1.14,br:.12,wob:.03},deep:{f0:56,rate:1.45,fs:.82,br:.18,wob:.05}};
// the sound of a sentence as numbers between -1 and 1, 16000 a second
export function synth(text,how='low',o={}){
 const H=Object.assign({},HOW[how]||HOW.low,o),L=phones(text).map(p=>{const s=/\d$/.test(p)?+p.slice(-1):-1,k=p.replace(/\d/,'');return{k:k==='AH'&&s===0?'AX':k,s}}).filter(q=>P[q.k]);if(!L.length)return new Float32Array(8);
 // every 5 ms: throat shape and how loud each source is
 const F=[],fr=.005,N=L.length;for(let i=0;i<N;i++){const q=L[i],p=P[q.k],nx=L[i+1]&&P[L[i+1].k],pv=L[i-1]&&P[L[i-1].k];let d=p[3]*H.rate*(q.s===1?1.18:q.s===0?.82:1);if(V.has(q.k)&&(!L[i+1]||L[i+1].k==='_'))d*=1.45;d*=.94+R()*.12;const n=Math.max(2,Math.round(d/fr));
  if(p[11]==='s'){const cl=Math.round(n*.58);for(let j=0;j<n;j++){const u=j-cl,b=u>=0;const v=q.k==='P'||q.k==='T'||q.k==='K';F.push([p[0],p[1],p[2],b&&!v?.35:p[4],b&&v?.40*clamp(1-u/(n-cl),0,1)+.1:0,b?p[6]*Math.exp(-u*(v?.38:.7)):0,p[7],p[8]])}continue}
  for(let j=0;j<n;j++){const u=j/n;let f1=p[0],f2=p[1];if(p[9]){const w=clamp((u-.25)/.6,0,1);f1+=(p[9]-f1)*w;f2+=(p[10]-f2)*w}const a=V.has(q.k)?(q.s===1?1.08:q.s===0?.72:.95):1,at=Math.min(1,(j+1)/3);F.push([f1,f2,p[2],p[4]*a,(p[5]||0),(p[6]||0)*at*Math.min(1,(n-j)/3),p[7]||4000,p[8]||1])}void nx;void pv}
 // the throat cannot jump: smooth the shapes over about 45 ms, and the loudness over 15
 const S=F.map(f=>f.slice()),sm=(k,w)=>{for(let i=0;i<F.length;i++){let s=0,c=0;for(let j=-w;j<=w;j++){const q=F[i+j];if(q){const g=w+1-Math.abs(j);s+=q[k]*g;c+=g}}S[i][k]=s/c}};sm(0,5);sm(1,6);sm(2,6);sm(3,2);sm(4,2);
 const fl=Math.round(fr*SR),T=S.length*fl,Y=new Float32Array(T+1600);
 const res=()=>({y1:0,y2:0,a:0,b:0,c:0}),set=(r,f,bw)=>{f=Math.min(f,SR*.47);const e=Math.exp(-Math.PI*bw/SR);r.c=-e*e;r.b=2*e*Math.cos(2*Math.PI*f/SR);r.a=1-r.b-r.c},run=(r,x)=>{const y=r.a*x+r.b*r.y1+r.c*r.y2;r.y2=r.y1;r.y1=y;return y};
 const c=[res(),res(),res(),res(),res()],hs=res(),hs2=res();let ph=0,gl=0,g2=0,drift=0,sh=1;const W=H.wob||0;let last=0,nz=0;
 for(let i=0;i<S.length;i++){const s=S[i],u=i/S.length;drift+=(R()-.5)*W-drift*.05;const st=s[3]>.9?1.07:1,f0=(H.f0||100)*(1.13-.28*u)*st*(1+drift);
  set(c[0],s[0]*H.fs,55+(H.br>.5?90:0));set(c[1],s[1]*H.fs,75);set(c[2],s[2]*H.fs,140);set(c[3],3500*H.fs,220);set(c[4],4600*H.fs,300);set(hs,s[6],s[6]*.12+s[7]*700);set(hs2,s[6]*1.18,s[7]*1100+300);
  for(let j=0;j<fl;j++){const n=R()*2-1;nz=nz*.55+n*.45;let x=0;if(H.f0){ph+=f0/SR;if(ph>=1){ph-=1;sh=1+(R()-.5)*(W*3)}const o1=ph<.42?Math.sin(ph/.42*Math.PI*.5)**2:ph<.6?Math.cos((ph-.42)/.18*Math.PI*.5):0;const dg=(o1-gl)*sh;gl=o1;g2=dg;x=g2*s[3]*9*(1-H.br*.35)+nz*s[3]*H.br*(ph<.6?.55:.2)}else x=nz*s[3]*.62;
   x+=nz*s[4]*.75;let y=x;for(let q=0;q<5;q++)y=run(c[q],y);const hh=n*s[5];y=y*1.5+(run(hs,hh)*2.1+run(hs2,hh)*1.1)*(H.f0?.55:.5);last=y;Y[i*fl+j]=y}}void last;
 let m=0;for(let i=0;i<T;i++)m=Math.max(m,Math.abs(Y[i]));m=m?.86/m:1;for(let i=0;i<T;i++)Y[i]=Math.tanh(Y[i]*m*1.35)*.84;return Y}
// what can be done to it afterwards
export function twist(Y,k){if(k==='back'){const o=Y.slice().reverse();return o}
 if(k==='glitch'){const o=[];let i=0;while(i<Y.length){const n=Math.min(Y.length-i,900+(R()*2600|0)),q=Y.subarray(i,i+n);const r=R();if(r<.16)for(let z=0;z<2+R()*4;z++)o.push(q.subarray(0,Math.min(n,420+(R()*500|0))));o.push(r>.93?q.slice().reverse():q);i+=n}const L=o.reduce((a,b)=>a+b.length,0),O=new Float32Array(L);let p=0;for(const q of o){O.set(q,p);p+=q.length}return O}
 if(k==='two'){const O=new Float32Array(Y.length+1500);for(let i=0;i<Y.length;i++)O[i]+=Y[i]*.7;for(let i=0;i<O.length;i++){const s=i*.94-700,j=s|0;if(j>=0&&j<Y.length-1)O[i]+=(Y[j]+(Y[j+1]-Y[j])*(s-j))*.55}return O}return Y}
// ---------------------------------------------------------------- playing it. A = the game's audio object
let IR=null;
export function sayIt(A,text,{how='low',fx='',at=null,gain=1,echo=.35,rate=1,PX}={}){const c=A.ctx;if(!c||!A.sfxG)return 0;try{
  const Y=twist(synth(text,how),fx),b=c.createBuffer(1,Y.length,SR);b.getChannelData(0).set(Y);const s=c.createBufferSource();s.buffer=b;s.playbackRate.value=rate;let d;if(at){d=A.spatialNode(at,gain*1.5,PX||{ref:9,max:70,lp:9000,lpD:18},A.voxG);if(!d)return 0}else{d=c.createGain();d.gain.value=gain;d.connect(A.voxG)}s.connect(d);
  if(echo>0){if(!IR){IR=c.createBuffer(2,c.sampleRate*1.7,c.sampleRate);for(let q=0;q<2;q++){const x=IR.getChannelData(q);for(let i=0;i<x.length;i++)x[i]=(R()*2-1)*Math.pow(1-i/x.length,3.2)}}const v=c.createConvolver(),g=c.createGain();v.buffer=IR;g.gain.value=echo;s.connect(v);v.connect(g);g.connect(d);setTimeout(()=>{try{g.disconnect();v.disconnect()}catch(e){}},Y.length/SR/rate*1000+2200)}
  s.start();return Y.length/SR/rate}catch(e){console.error(e);return 0}}
