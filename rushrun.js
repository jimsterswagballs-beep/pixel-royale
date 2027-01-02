// "Boss Rush": the runs. A boss is known by his place in BD (that number also names his arena, his song and his scenes); a run is a list of those numbers, in the order you meet them.
export const RUNS={
 normal:{n:'Normal Run',s:'Eight bosses',L:[0,1,2,3,4,5,6,7]},
 cg17:{n:"Coolguy17's Rush",s:'He picks upgrades too',L:[0,1,9,3,10,5,11]}};
// how many fights of Coolguy17's Rush can be played: all of them
export const CG17_TO=7;
export const DOOM=8;
export const runOf=k=>Object.hasOwn(RUNS,k)?k:'normal';
// the fights of a run that can be played
export const runList=k=>{k=runOf(k);return k==='cg17'?RUNS.cg17.L.slice(0,CG17_TO):RUNS[k].L};
// which fight of the run this is, from 0. The secret boss does not count
export const runPos=(k,bi)=>{const i=RUNS[runOf(k)].L.indexOf(bi);return i<0?7:i};
// the boss after this one, or -1. After the secret boss the rush goes on with the last one
export const runNext=(k,bi)=>{if(bi===DOOM)return 7;const L=runList(k),i=L.indexOf(bi);return i<0||i+1>=L.length?-1:L[i+1]};
// each run has its own best results in the profile
export const bestKey=k=>runOf(k)==='cg17'?'bzBest2':'bzBest';
export const minKey=k=>runOf(k)==='cg17'?'bzMin2':'bzMin';
// the two buttons in the lobby, over the one with the mode. T: where the choice is kept (the profile or the party), can: only the host may change it
export function runRow(b,gm,T,can,pick){if(!b||!T)return;let r=b.previousElementSibling;if(!r||!r.classList.contains('rz-run')){if(gm!=='rush')return;r=document.createElement('div');r.className='rz-run';b.before(r)}
 const now=runOf(T.bzRun),on=gm==='rush';r.style.display=on?'grid':'none';if(!on)return;const s=now+(can?1:0);r._pick=pick;if(r._s===s)return;r._s=s;   // _pick: always the choice of the party you are in now
 r.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';r.innerHTML=Object.keys(RUNS).map(k=>`<button type="button" class="lx-b" data-run="${k}" aria-pressed="${k===now}"${can?'':' disabled'} style="flex-direction:column;gap:2px;padding:9px 6px;${k===now?'background:#fff;color:#0b1f46;border-color:#fff':can?'':'opacity:.55'}"><b style="font-size:14px;line-height:1.1;color:inherit">${RUNS[k].n}</b><small style="font-size:12px;opacity:.8;line-height:1.1">${RUNS[k].s}</small></button>`).join('');
 for(const e of r.children)e.onclick=()=>r._pick(e.dataset.run)}
