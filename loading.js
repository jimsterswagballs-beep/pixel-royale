// v102: the first thing you see. The tide comes in as the island is built: the height of the water is the real progress, nothing here is a fake timer.
// Everything that moves is a CSS transform, so it keeps moving smoothly while the game is busy building.
import {IMG,artKey} from './shared.js';
const TIPS=['Rain stops at roofs. So does the sound of it.','Thunder comes late when the strike is far away. Count the seconds.','Tap your hero in the lobby.','Swim too far out and you will tire. Bring a boat.','Puddles stay behind after a storm. Cars slide on them.','The chest with the glow hums. Listen for it.','Crouch in the grass and bots see you later.','Sea fog hides you as well as it hides them.','A rainbow means the storm has just gone over.'];
const wait=ms=>new Promise(r=>setTimeout(r,ms)),frame=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r()}};requestAnimationFrame(()=>requestAnimationFrame(f));setTimeout(f,120)});
export class Loading{
 constructor(app){
  const e=this.e=document.getElementById('loading');this.w=e.querySelector('.ld-water');this.n=e.querySelector('.ld-n');this.s=e.querySelector('.ld-s');this.t0=performance.now();
  e.querySelector('.ld-tip').textContent=TIPS[Math.random()*TIPS.length|0];
  const P=app.profile,me=artKey(P.char,app.cos),L=[me,...['zach','jay','mason','cal_pirate'].filter(k=>k!==me&&IMG[k])].slice(0,3),box=e.querySelector('.ld-crew');
  L.forEach((k,i)=>{const d=document.createElement('div');d.className='ld-f f'+i;const im=document.createElement('img');im.alt='';im.src=IMG[k].front;const r=document.createElement('i');d.append(im,r);box.append(d)});e.classList.add('crew')}
 // k 0..1: how much is really done
 async set(k,txt){this.e.style.setProperty('--p',k);this.n.textContent=Math.round(k*100)+'%';if(txt)this.s.textContent=txt;await frame()}
 // full: the wave goes over the screen, and when it falls the lobby is there
 async done(){await this.set(1,'Ready');await wait(Math.max(160,900-(performance.now()-this.t0)));this.e.classList.add('over');await wait(620);this.e.classList.add('gone');await wait(760);this.e.remove()}
}
