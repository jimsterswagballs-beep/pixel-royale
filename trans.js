// v119: how one screen turns into the next. Tabs slide the way you are going, a wave rolls over the picture between the lobby, the island and a match,
// and cutscenes come up out of black instead of just being there.
const ORDER=['shop','title','pass','online','locker','history','quests','achievements','updates','credits','account','settings','lobby'];
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const wave=(c,w)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='40' viewBox='0 0 ${w} 40' preserveAspectRatio='none'><path fill='${c}' d='M0 40V20Q${w/8} 0 ${w/4} 20T${w/2} 20T${w*3/4} 20T${w} 20V40Z'/></svg>`)}")`;
{const L=[['#5fd8ff',520,0],['#1f8fe0',680,.055],['#0a2a66',840,.11]],s=document.createElement('style');s.textContent=`#sw{position:fixed;inset:0;z-index:96;overflow:hidden;visibility:hidden;pointer-events:none}#sw.on{visibility:visible;pointer-events:auto}#sw i{position:absolute;left:-4%;right:-4%;top:0;height:112vh;transform:translate3d(0,118vh,0)}#sw i::before,#sw i::after{content:'';position:absolute;left:0;right:0;height:40px;background-repeat:repeat-x}#sw i::before{bottom:calc(100% - 1px)}#sw i::after{top:calc(100% - 1px);transform:scaleY(-1)}
${L.map(([c,w],k)=>`#sw i:nth-child(${k+1}){background:${c}}#sw i:nth-child(${k+1})::before,#sw i:nth-child(${k+1})::after{background-image:${wave(c,w)};background-size:${w}px 40px}`).join('')}
${L.map(([,,d],k)=>`#sw.in i:nth-child(${k+1}){transition:transform .40s ${d}s cubic-bezier(.45,.05,.3,1);transform:translate3d(0,-6vh,0)}#sw.out i:nth-child(${k+1}){transition:transform .46s ${(.11-d).toFixed(3)}s cubic-bezier(.6,0,.6,1);transform:translate3d(0,-128vh,0)}`).join('')}#sw.cut i{transition:none!important;transform:translate3d(0,-6vh,0)}
#dip{position:fixed;inset:0;z-index:13;background:#000;opacity:0;pointer-events:none}#dip.top{z-index:97}
#ui>.screen.tr-in{animation:trI .24s cubic-bezier(.2,.75,.3,1)}#ui>.screen.tr-out{display:flex!important;pointer-events:none!important;animation:trO .15s ease-in forwards}@keyframes trI{from{opacity:0;transform:translate3d(calc(var(--td)*44px),0,0)}}@keyframes trO{to{opacity:0;transform:translate3d(calc(var(--td)*-30px),0,0)}}
#ui .nav-tabs button.on::after{display:none!important}#navTabs{position:relative}#navBar{position:absolute;left:0;bottom:0;height:3px;width:100px;border-radius:2px;background:#ffd84a;transform-origin:0 50%;pointer-events:none;transition:transform .26s cubic-bezier(.3,.9,.3,1)}#navBar.now{transition:none}
@media(prefers-reduced-motion:reduce){#ui>.screen.tr-in,#ui>.screen.tr-out{animation:none}#ui>.screen.tr-out{display:none!important}#navBar{transition:none}}`;document.head.appendChild(s)}
export const transMethods={
 // ---- tabs. Called by go() with the screen that was showing
 tabAnim(old,el,from,to){
  for(const e of document.querySelectorAll('#ui>.tr-out,#ui>.tr-in'))e.classList.remove('tr-out','tr-in');
  if(!old||!el||old===el||this.swT||calm()||(this.settings&&this.settings.lite))return;const d=ORDER.indexOf(to)>=ORDER.indexOf(from)?1:-1;
  for(const e of[old,el])e.style.setProperty('--td',d);old.classList.add('tr-out');el.classList.add('tr-in');clearTimeout(this.trT);this.trT=setTimeout(()=>{old.classList.remove('tr-out');el.classList.remove('tr-in')},260)},
 navBar(name){const t=document.getElementById('navTabs');if(!t)return;let b=document.getElementById('navBar');const first=!b||!b.dataset.on;if(!b){b=document.createElement('div');b.id='navBar';t.appendChild(b)}const o=t.querySelector('button.on');if(!o||!o.offsetWidth){b.style.opacity=0;return}
  b.classList.toggle('now',first);b.dataset.on=1;b.style.opacity=1;b.style.transform=`translateX(${o.offsetLeft+6}px) scaleX(${Math.max(.05,(o.offsetWidth-12)/100)})`;const l=o.offsetLeft,r=l+o.offsetWidth;if(l<t.scrollLeft+10||r>t.scrollLeft+t.clientWidth-10)t.scrollTo({left:Math.max(0,l-(t.clientWidth-o.offsetWidth)/2),behavior:first||calm()?'auto':'smooth'});void name},
 // ---- the wave. fn runs while the picture is covered
 sweep(fn){
  if(this.swT)return false;let d=document.getElementById('sw');if(!d){d=document.createElement('div');d.id='sw';d.innerHTML='<i></i><i></i><i></i>';document.body.appendChild(d)}
  if(calm()){this.swT=1;try{fn()}finally{this.swT=0}this.dip(.3,1);return true}
  d.className='';void d.offsetWidth;d.className='on in';this.sfx('dlWhoosh');this.swT=setTimeout(()=>{try{fn()}catch(e){console.error(e)}finally{this.swOut(d)}},530);return true},
 // covered at once, then the wave rolls away (when there is no time to wait)
 sweepCut(){if(this.swT||calm())return;let d=document.getElementById('sw');if(!d){d=document.createElement('div');d.id='sw';d.innerHTML='<i></i><i></i><i></i>';document.body.appendChild(d)}d.className='on cut';void d.offsetWidth;this.swT=1;this.swOut(d)},
 // let the new picture draw twice before it is shown
 swOut(d){const go=()=>{d.className='on in out';setTimeout(()=>{d.className='';this.swT=0},640)};let done=0;const f=()=>{if(!done){done=1;go()}};requestAnimationFrame(()=>requestAnimationFrame(f));setTimeout(f,700)},
 // ---- out of black
 dip(secs=.36,top=0){let d=document.getElementById('dip');if(!d){d=document.createElement('div');d.id='dip';document.body.appendChild(d)}d.className=top?'top':'';d.style.transition='none';d.style.opacity=1;void d.offsetWidth;d.style.transition=`opacity ${secs}s ease-out`;d.style.opacity=0}
};
