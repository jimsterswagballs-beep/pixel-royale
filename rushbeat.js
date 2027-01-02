// "Boss Rush": fights that move with their song. Where the song is comes from the music itself, never from a clock of our own, so it also fits after a pause or a slow frame.
//  SONG: how fast a song is, when its first beat is, and how strong every single beat is (0 quiet to 9 a big hit, one digit each, measured from the sound).
//  BOP: the fights that use one. Another fight only needs an entry here: {song, on: when, fin: 0 to 1 how close to the end it is, k: how strong, least: how strong every beat is at the very end, however quiet the song gets, look: what the screen does (rushmood.js)}.
// Only looks. The camera moves along the line you aim on, turns round it and zooms. So what is under the crosshair stays under the crosshair, and aim and walking are never touched.
import {clamp,lerp} from './data.js';
const PI=Math.PI;
const song=(bpm,t0,lv)=>({P:60/bpm,t0,lv:Float32Array.from(lv.replace(/ /g,''),q=>Math.pow(q/9,1.35))});
export const SONG={
 // the Encore: struggle.mp3
 struggle:song(90,.03,'1112768665666576 5586966766857666 5433767785856776 8686767676758566 9776744333332100 011110000'),
 // Hateful Doom: hateful_doom.mp3
 doom:song(125,.06,'1111111111111124 6443544453633224 7664677586847655 7664588587847543 6764757667746544 7684867487646563 3235786876556567 7575556766577587 4766665678877567 5547888575686533 3366778669598788 8756877878588878 8768777767588998 9756577988589879 8755335554344635 4535543556245535 6525246665466747 8747655776468858 7747653221111101 1101111111011111 1101111')};
SONG.pizza=song(80,.06,'9191918191919118 6765657667767576 6665666666767665 7362737387778666 8667786659567863 4322211342111215 4121112441112212 3444411218899566 5656566675544366 645444646434800');
export const BOP={
 // his last stand: pan_fried_pizza.mp3. At the end it gets closer
 last:{song:SONG.pizza,k:1,least:.6,look:'oven',on:c=>c.bi===11&&c.ls&&c.st==='fight'&&!c.dth,fin:c=>c.t2>99.5?1:0},
 encore:{song:SONG.struggle,k:1,least:.6,look:'stage',on:c=>c.st==='enc'&&!c.encE,fin:c=>c.encF?1:0},
 doom:{song:SONG.doom,k:1,look:'eclipse',on:c=>c.bi===8&&c.st==='fight'&&!c.dth,fin:c=>c.bgp&&c.bgp.k==='lastsong'||c.t2>121||c.B[0]&&c.B[0].hp<c.B[0].max*.17?1:0}};
// Full, Low or Off. Until somebody picks one it is Full, and Low for those who want less flashing or less movement
export const bopOf=s=>{if(s.bop)return s.bop;let m=false;try{m=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}return s.reduceFlash||m?'Low':'Full'};
export const rushBeat={
 // c.bt: F the fight, t where the song is, n which beat, u 0 to 1 until the next one, p the pulse now (1 on a big hit), lv how strong this beat is, go 0 to 1 how much of it all is on, fin how close to the end, nw true in the frame of a new beat
 bzBeat(){const c=this.bz,B=c.bt||(c.bt={F:null,t:0,pn:0,n:-1,u:0,x:0,p:0,lv:0,go:0,fin:0,nw:false,bop:0});let F=null;for(const k in BOP)if(BOP[k].on(c)){F=BOP[k];break}
  const el=this.audio&&this.audio.musicEl,now=performance.now()/1000,d=clamp(now-B.pn,0,.1),on=!!(F&&el&&!el.paused&&!el.ended);B.pn=now;B.nw=false;if(F&&F!==B.F){B.F=F;B.fin=0;B.n=-1;B.t=-9}
  B.go=c.st==='cut'?0:clamp(B.go+(on?d*2.5:-d*4),0,1);if(!B.go||!B.F){B.p=B.bop=0;if(!on)B.F=B.go?B.F:null;return}
  B.fin=lerp(B.fin,F?clamp(F.fin(c),0,1):0,1-Math.exp(-1.6*d));
  // the player tells the time in steps. Between them we count on, and follow it softly. ctx: what is heard comes out a little later than what is played
  if(on){const cx=this.audio.ctx,m=el.currentTime-Math.min(.25,cx&&cx.outputLatency||0),g=B.t+d,e=m-g;B.t=Math.abs(e)>.07?m:g+e*.15}else B.t+=d;
  const S=B.F.song,x=(B.t-S.t0)/S.P,n=Math.floor(x),u=x-n,lo=(B.F.least||0)*B.fin,at=i=>i>=0&&i<S.lv.length?Math.max(lo,S.lv[i]):0,to=(1-u)*S.P,a=at(n),b=at(n+1);if(n!==B.n){B.nw=n>=0&&n===B.n+1;B.n=n}B.x=x;B.u=u;B.lv=a;
  // up in the last moment before the beat, highest right on it, and then it swings out
  B.p=Math.max(a*Math.exp(-u*S.P/.13),b*Math.pow(Math.max(0,1-to/.055),2))},
 // after everything else has placed the camera. Gives back how much it zooms
 bzBop(cam){const B=this.bz.bt,q=bopOf(this.app.settings||this.settings),m=q==='Full'?1:q==='Low'?.4:0;if(!B||!B.F||!B.go||!m||!this.bzFree())return 0;const k=m*B.go*B.F.k*(1+.5*B.fin),a=B.p*k;cam.translateZ(-.38*a);if(q==='Full')cam.rotateZ(.0105*k*Math.cos(B.x*PI)*(.3+.7*B.lv)*Math.min(1,B.lv*4));return-3.2*a},
};
