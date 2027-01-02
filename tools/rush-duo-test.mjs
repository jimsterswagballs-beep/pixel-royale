// Boss Rush with two or three bosses: one falls or is broken in the middle of an attack. He must stop, and the other must go on.
// usage: PR_DEV=1 PR_NOMIN=1 node build.mjs, then: node tools/rush-duo-test.mjs
import {play,report} from './play.mjs';
const CASES=[['link',0,'fell',1.5],['link',1,'fell',1.5],['toss',0,'fell',.9],['toss',1,'fell',.9],['ladle',0,'fell',.5],['ladle',0,'broken',.5],['toss',0,'broken',.9]];
const MORE=[['strips',0,'fell',1],['strips',1,'fell',.6],['allrails',0,'fell',3.2],['allrails',1,'fell',3.2],['allrails',0,'broken',11.5],['allrails',1,'broken',.5]],TRIO=[['project',0,'fell',4,6],['project',1,'broken',12.5,6],['huddle',0,'fell',1.5,6]];
const job=(name,L)=>play(name,'rush',{bots:3},()=>!!(app.game.bz&&app.game.running),async({run})=>{const fail=[],info={};
 await run(()=>{const g=app.game;window.T={step:async(s,f)=>{window.__busy=true;for(let i=0;i<s/.04;i++){for(const e of g.list){e.hp=e.maxHp;e.knocked=false;if(e.bz)e.bz.ls=0}if(f)f();g.update(.04);if(i%50===49)await new Promise(r=>setTimeout(r,0))}window.__busy=false}}});
 for(const[k,who,how,t,bi=3]of L){const r=await run(async(k,who,how,t,bi)=>{const g=app.game,c=g.bz;g.bzGo(bi,1);await T.step(4);if(c.st!=='fight'||c.B.length!==(bi===3?2:3))return{err:'no fight '+c.st};
   for(const q of c.B){q.ph=1;q.hp=q.max;q.cd=99}await T.step(.1);c.gen++;for(const q of c.B){q.mode=q.fn=q.jx=q.cq=null;q.opn=0;q.cd=99}const b=c.B[who],o=c.B[who?0:1];__D.attOf(k).call(g,c.B[0],g.bzTarget(c.B[0]),1);await T.step(t);const on=c.B.map(q=>q.mode);
   if(how==='fell'){b.hp=1;g.bzDmg(g.me,b,1e5,{y:2})}else g.bzBreak(b);const x=b.x,z=b.z;let moved=0;await T.step(3.4,()=>{moved=Math.max(moved,Math.hypot(b.x-x,b.z-z))});let acts=0,was=1;const m=o.mode;o.cd=Math.min(o.cd,.5);await T.step(6,()=>{if(o.cd>1||o.mode&&!was)acts=1;was=!!o.mode});
   // whatever he does now has to end as well: nobody may stay busy for ever
   let free=!o.mode,wait=0;while(!free&&wait<9){await T.step(.2,()=>{if(!o.mode||c.st!=='fight')free=true});wait+=.2}return{on,hp:b.hp,moved:+moved.toFixed(1),other:m,acts,free,y:o.y}},k,who,how,t,bi);
  info[k+'/'+who+'/'+how]=r;if(r.err)fail.push(r.err);else{if(r.moved>1)fail.push(k+' '+who+' '+how+': he went on, '+r.moved+' m');if(!r.acts)fail.push(k+' '+who+' '+how+': the other one stands still');if(!r.free)fail.push(k+' '+who+' '+how+': the other one stays busy for ever')}}return{fail,info}});
report(await Promise.all([job('two bosses',CASES),job('two bosses, new attacks',MORE),job('three bosses',TRIO)]));
