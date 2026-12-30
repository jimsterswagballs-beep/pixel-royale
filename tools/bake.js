// draws the foes of Pixel Panic as flat, hand-drawn looking pictures: node tools/bake.mjs. The game itself only ships the finished sheets (foes2d/*.png + foes2d.json)
import * as THREE from 'three';
import * as F from './foes3d.js';
import * as F2 from './items3d.js';
const L=n=>Array.from({length:n},(_,i)=>i),st=(st,n,dt=.09,x={})=>L(n).map(()=>[dt,{st,aux:.5,mad:0,...x}]),ax=(st,n)=>L(n).map(i=>[.05,{st,aux:n>1?i/(n-1):1,mad:0}]);
// name, maker, world size of the picture [w,h, bottom], pixels per metre, turn, clips
const J=[
 ['cuddle',()=>F.makeFoe(0),[5.4,4.9,-.25],26,.30,{a:st(0,8,.14),m:st(0,8,.095,{mad:1}),h:[...st(1,1,.4),...st(1,4,.12)]}],
 ['chomp',()=>F.makeFoe(1),[2.9,3.3,-.25],40,.42,{a:st(0,6,.06),b:st(1,4,.03),c:st(2,6,.03)}],
 ['train',()=>F.makeFoe(2),[3.4,4.6,-.1],34,0,{a:st(0,4,.1)}],
 ['trains',()=>F.makeFoe(2),[16.6,4.6,-.1,-4.6],26,Math.PI/2,{a:st(0,4,.1)}],
 ['splat',()=>F.makeFoe(3),[3.4,4.6,0],36,.30,{a:st(0,6,.16),b:ax(1,5)}],
 ['jab',()=>F.makeFoe(4),[4.6,3.8,-.1],38,.55,{a:st(0,6,.12),b:ax(1,5),c:st(2,3,.05)}],
 ['dan',()=>F.makeFoe(5),[3.9,4.3,-.1],34,.25,{a:st(0,8,.13),b:st(1,8,.09)}],
 ['pat',()=>F.makeFoe(6),[3.6,3.7,-.1],40,.40,{a:st(0,5,.3),b:st(1,4,.18)}],
 ['tony',()=>F.makeFoe(7),[3.9,5.6,-.1],32,.55,{a:st(0,8,.17),b:st(1,8,.06)}],
 ['carl',()=>F.makeFoe(8),[2.9,3.8,-.45],42,.25,{a:st(0,6,.14),b:st(1,5,.12),c:st(2,5,.09)}],
 ['scoop',()=>F.makeFoe(10),[2.6,4.6,-.1],40,.30,{a:st(0,6,.09),b:ax(1,3),c:st(2,1,.05,{aux:.0001}).concat(st(2,3,.08,{aux:.0002}))}],
 ['cats',()=>F.makeFoe(11),[5.2,3.6,-.2],36,.55,{a:st(0,8,.12),b:st(1,8,.052),c:st(2,8,.046)}],
 ['smug',()=>F.makeFoe(12),[3.3,4.1,-.55],40,.35,{a:st(0,6,.06),b:[...st(1,1,.6),...st(1,5,.35)]}],
 ['thumbs',()=>F.makeFoe(13),[3.6,4.3,-.55],40,.15,{a:st(0,8,.3)}],
 ['king',()=>F.makeKing(),[10.2,10.2,-.8],22,.0,{a:st(0,8,.15,{walk:1,y:0}),b:[...st(2,1,.5,{y:0}),...st(2,4,.12,{y:0})],c:[...st(3,1,.5,{y:0}),...st(3,3,.2,{y:0})],m:st(0,8,.085,{walk:1,mad:1,y:0}),n:[...st(2,1,.5,{y:0,mad:1}),...st(2,4,.09,{y:0,mad:1})]}],
 ...F2.ITEMS];
const r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.outputColorSpace=THREE.LinearSRGBColorSpace;const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const noise=(x,y,s)=>{const h=(a,b)=>{const v=Math.sin(a*127.1+b*311.7+s*74.7)*43758.5453;return v-Math.floor(v)},i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v-.5};
export async function bake(only){const out={},meta={};for(const[name,mk,[W,H,y0,x0=0],ppm,turn,clips]of J){if(only&&!only.includes(name))continue;const m=mk(),w=Math.round(W*ppm),h=Math.round(H*ppm),SS=2,sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-W/2,W/2,H,0,.1,80);cam.position.set(x0,y0,40);sc.add(m.root);
  const rt=new THREE.WebGLRenderTarget(w*SS,h*SS,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),read=()=>{const b=new Uint8Array(w*h*SS*SS*4);r.readRenderTargetPixels(rt,0,0,w*SS,h*SS,b);return b};
  const conv=new Map();let id=1;const prep=()=>m.root.traverse(o=>{if(!o.isMesh||o.userData.bk)return;if(Array.isArray(o.material))o.material=o.material[4];const M=o.material,b={v:true};o.userData.bk=b;if(M.transparent&&!M.alphaTest&&(M.opacity<.7||M.blending===THREE.AdditiveBlending)&&!M.isShaderMaterial)b.v=false;if(M.isShaderMaterial&&M.blending===THREE.AdditiveBlending)b.v=false;let c=conv.get(M);if(!c){const col=M.isShaderMaterial?new THREE.Color(m.ghost?'#a8f0d8':'#ffffff'):M.color?M.color.clone():new THREE.Color('#fff');col.convertLinearToSRGB();if(M.map)M.map.colorSpace=THREE.NoColorSpace,M.map.needsUpdate=true;const k=id++;c={a:new THREE.MeshBasicMaterial({color:col,map:M.map||null,vertexColors:!!M.vertexColors,side:M.side===undefined?0:M.side,alphaTest:M.alphaTest||0}),i:new THREE.ShaderMaterial({side:M.side||0,uniforms:{k:{value:k/255}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k;void main(){float z=gl_FragCoord.z*255.;gl_FragColor=vec4(k,floor(z)/255.,fract(z),1.);}'})};conv.set(M,c)}b.c=c;o.visible=o.visible&&b.v});
  let all=[],cl={};for(const k in clips){cl[k]=[all.length,clips[k].length];for(const s of clips[k])all.push(s)}const cols=Math.min(all.length,Math.max(1,Math.floor(2040/w))),sh=cv(cols*w,Math.ceil(all.length/cols)*h),X=sh.getContext('2d');
  for(let f=0;f<all.length;f++){const[dt,s]=all[f];for(let q=0;q<3;q++)m.update(dt/3,s);m.root.rotation.y=turn;if(m.fix)m.fix();prep();m.root.updateMatrixWorld(true);const go=key=>{m.root.traverse(o=>{if(o.isMesh&&o.userData.bk){if(!o.userData.bk.v)o.visible=false;o.material=o.userData.bk.c[key]}});r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(sc,cam);return read()};const A=go('a'),I=go('i');
   const at=(x,y)=>((h*SS-1-y)*w*SS+x)*4,col=new Uint8ClampedArray(w*h*4),op=new Uint8Array(w*h),ed=new Uint8Array(w*h),sd=f*7.3;
   // a slightly shaky hand: every frame is traced again
   const P=new Int32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=Math.round((x+.5+noise(x*.055,y*.055,sd)*2.0)*SS),v=Math.round((y+.5+noise(x*.055+40,y*.055,sd)*2.0)*SS);P[y*w+x]=u<0||v<0||u>=w*SS||v>=h*SS?-1:at(u,v)}
   for(let i=0;i<w*h;i++){const p=P[i];if(p>=0&&A[p+3]>120){op[i]=1;for(let c=0;c<3;c++)col[i*4+c]=Math.min(255,Math.round(A[p+c]/20)*20)}}
   const dz=p=>I[p+1]+I[p+2]/255,ne=(a,b)=>{const p=P[a],q=P[b];if(!op[a]||!op[b])return false;const g=Math.abs(dz(p)-dz(q))/255*79.9;if(g>.42)return true;if(I[p]===I[q])return false;const d=Math.abs(A[p]-A[q])+Math.abs(A[p+1]-A[q+1])+Math.abs(A[p+2]-A[q+2]);return d>70};
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x+1<w&&ne(i,i+1))ed[i]=1;if(y+1<h&&ne(i,i+w))ed[i]=1}
   const im=X.createImageData(w,h),D=im.data,T=m.line||3.1,Ti=Math.ceil(T);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let k=ed[i];if(!k&&op[i]&&(x&&ed[i-1]||y&&ed[i-w])&&noise(x*.2,y*.2,3)>-.12)k=1;if(!op[i]){let n=0;for(let b=-Ti;b<=Ti&&!n;b++)for(let a=-Ti;a<=Ti;a++){if(a*a+b*b>T*T)continue;const u=x+a,v=y+b;if(u>=0&&v>=0&&u<w&&v<h&&op[v*w+u]){n=1;break}}if(n){D[i*4]=12;D[i*4+1]=12;D[i*4+2]=18;D[i*4+3]=255}continue}D[i*4]=k?12:col[i*4];D[i*4+1]=k?12:col[i*4+1];D[i*4+2]=k?18:col[i*4+2];D[i*4+3]=255}
   X.putImageData(im,(f%cols)*w,Math.floor(f/cols)*h)}
  out[name]=sh.toDataURL('image/png');meta[name]={w,h,W,H,y0,x0,cols,n:all.length,rows:Math.ceil(all.length/cols),cl};rt.dispose()}return{out,meta}}
window.bake=bake;window.bakeNames=J.map(j=>j[0]);
