// Runs the built game in headless Chrome, with nothing to install. Used by the tests in this folder.
// The first argument of a test is the folder for screenshots. CHROME can hold the path of another Chrome or Edge. Build with PR_DEV=1 first.
import http from 'http';import fs from 'fs';import path from 'path';import os from 'os';import {spawn} from 'child_process';import {fileURLToPath} from 'url';
const dist=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','dist'),shots=process.argv[2]||'';export const startedAt=Date.now();
const chrome=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>fs.existsSync(p));
const wait=ms=>new Promise(r=>setTimeout(r,ms)),MIME={'.html':'text/html','.js':'text/javascript','.mp3':'audio/mpeg','.mp4':'video/mp4','.png':'image/png','.jpg':'image/jpeg'};
const srv=http.createServer((q,s)=>{const f=path.join(dist,path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^([/\\])+/,'')||'index.html');if(!f.startsWith(path.normalize(dist))||!fs.existsSync(f)||!fs.statSync(f).isFile()){s.writeHead(404);return s.end()}const type=MIME[path.extname(f)]||'application/octet-stream',n=fs.statSync(f).size,g=/^bytes=(\d+)-(\d*)$/.exec(q.headers.range||'');if(g&&+g[1]<n){const a=+g[1],b=Math.min(n-1,g[2]?+g[2]:n-1);s.writeHead(206,{'content-type':type,'accept-ranges':'bytes','content-range':`bytes ${a}-${b}/${n}`,'content-length':b-a+1});return fs.createReadStream(f,{start:a,end:b}).pipe(s)}s.writeHead(200,{'content-type':type,'accept-ranges':'bytes','content-length':n});fs.createReadStream(f).pipe(s)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/index.html';

// gm: the mode. ready: a check in the page that says the match has begun. fn gets {run,shot,wait}
export async function play(name,gm,profile,ready,fn){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pr-test-')),p=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--mute-audio','--autoplay-policy=no-user-gesture-required','--window-size=1000,600','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','about:blank'],{stdio:'ignore'});
 const errs=[];let ws;
 try{
  const pf=path.join(dir,'DevToolsActivePort');for(let i=0;i<100&&!fs.existsSync(pf);i++)await wait(100);await wait(200);const port=fs.readFileSync(pf,'utf8').split('\n')[0].trim();
  const t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(q=>q.type==='page');ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0;const P=new Map();ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){const q=P.get(d.id);P.delete(d.id);d.error?q[1](new Error(d.error.message)):q[0](d.result)}else if(d.method==='Runtime.exceptionThrown'&&!/pointer lock/.test(d.params.exceptionDetails.exception?.description||''))errs.push((d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text).slice(0,500))};
  const send=(method,params={})=>new Promise((r,j)=>{P.set(++id,[r,j]);ws.send(JSON.stringify({id,method,params}))});
  const run=async(f,...a)=>{const r=await send('Runtime.evaluate',{expression:`(${f})(...${JSON.stringify(a)})`,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  const shot=async n=>{if(!shots)return;const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(shots,n+'.png'),Buffer.from(r.data,'base64'))};
  await send('Runtime.enable');await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`{const q=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>q(function k(t){window.__busy?setTimeout(()=>q(k),30):f(t)})}try{localStorage.setItem('brg_settings',JSON.stringify({quality:'Low',gfxV:73}));localStorage.setItem('brg_platform','pc');localStorage.setItem('brg_profile',JSON.stringify({s2seen:99,gm:${JSON.stringify(gm)},mode:'solo',bots:19,fill:true}))}catch(e){}`});
  await send('Page.navigate',{url});for(let i=0;i<150;i++){await wait(200);if(await run(()=>typeof app!=='undefined'&&!!app.game&&!!document.getElementById('nav')&&!document.getElementById('loading')))break}await wait(1200);
  await run((gm,o)=>{app.noIntro=true;app.inputActive=()=>true;Object.assign(app.profile,{gm,mode:'solo'},o);app.startOffline()},gm,profile);for(let i=0;i<100;i++){await wait(200);if(await run(ready))break}
  const out=await fn({run,shot,wait});return{name,...out,errs}
 }catch(e){return{name,fail:[String(e.stack||e).slice(0,700)],errs}}
 finally{try{ws&&ws.close()}catch(e){}p.kill();await wait(700);try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch(e){}}
}
export function report(L){let bad=0;for(const r of L){const f=(r.fail&&r.fail.length)||r.errs.length;if(f)bad++;console.log((f?'FAIL ':'ok   ')+r.name+'  '+JSON.stringify(r.info||{}));for(const q of[...new Set([...(r.fail||[]),...r.errs])].slice(0,8))console.log('     '+q)}console.log(`${L.length-bad} of ${L.length} passed in ${Math.round((Date.now()-startedAt)/1000)} s`);srv.close();process.exit(bad?1:0)}
