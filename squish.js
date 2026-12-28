// v94: jelly animation for every character. Each drawing is one soft body: a stretch spring, a bend spring and a roll spring, pushed by what the
// character does (steps, jumps, landings, shots, hits, stops). Volume is kept: squashed is wider, stretched is thinner. The bend and the bulge are done in
// the sprite's vertex shader (crispMat in shared.js), so heads lag behind feet. Looks only: hit boxes never change.
import {clamp,WEAPONS} from './data.js';
import {animAt} from './meleemoves.js';

// k = spring stiffness, c = damping, amp = how far it goes, hop = step height, wad = waddle, step = step speed, br = idle breathing
const DEF={k:230,c:13,amp:1,hop:.13,wad:.08,step:1.5,br:.022};
export const FEEL={
 coolguy15:{k:300,c:15,amp:.9,hop:.12,wad:.06},                         // a firm block: snappy, small wobbles
 zach:{k:130,c:7,amp:1.5,hop:.09,wad:.14,step:1.25,br:.04},             // a big belly: slow, heavy, keeps jiggling
 chillguy:{k:190,c:17,amp:.75,hop:.035,wad:.03,step:1.2,br:.03},        // glides, almost no bounce
 jay:{k:250,c:10,amp:1.1,hop:.17,wad:.1,step:1.65},                     // bouncy
 doran:{k:220,c:8,amp:1.25,hop:.15,wad:.13,step:1.6},                   // the nose has momentum
 cal:{k:280,c:14,amp:.95,hop:.1,wad:.1,step:1.35,br:.03},               // stomps
 mason:{k:140,c:7,amp:1.4,hop:.12,wad:.12,step:1.3},
 jameson:{k:200,c:9,amp:1.15,hop:.14,wad:.09,step:1.45}};
export const feelOf=c=>({...DEF,...(FEEL[c]||{})});

export function newSquish(){return{s:0,sv:0,b:0,bv:0,r:0,rv:0,py:null,vy:0,lat:0,gr:true,shoot:0,punch:0,anim:0,fl:0,dead:false,epy:0,epx:0,kick:0,swing:0,wt:0}}
// damped spring in small steps, so a slow frame cannot blow it up
function spring(q,p,v,target,k,c,dt){const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;for(let i=0;i<n;i++){q[v]+=((target-q[p])*k-q[v]*c)*h;q[p]+=q[v]*h}}

// e: entity, s: its sprite, dt, C: {rx,rz (screen-right in the world), flip, view, t, over}
// returns {sx,sy,rz,py,bend,bulge} for this frame
export function squish(e,s,dt,C){
 const q=s.q||(s.q=newSquish()),F=s.feel||(s.feel=feelOf(e.char)),A=F.amp,P=e.rpos;dt=Math.min(dt,.05);
 // vertical speed from what is drawn: right for you, bots, remote players and replays alike
 if(q.py===null||Math.abs(P.y-q.py)>6)q.py=P.y;
 const rv=dt>0?(P.y-q.py)/dt:0;q.py=P.y;q.vy+=(rv-q.vy)*Math.min(1,dt*18);
 const sp=Math.hypot(e.vel.x,e.vel.z),run=Math.min(1,sp/7),lat=e.vel.x*C.rx+e.vel.z*C.rz,gr=!!e.grounded&&!e.drop;
 const acc=(lat-q.lat);q.lat=lat;
 // ---- pushes
 if(gr!==q.gr){
  if(gr){const hit=clamp(-Math.min(q.vy,0)/14,.25,1.5);q.sv-=7.5*hit*A;q.bv+=(Math.random()-.5)*2*hit}        // splat
  else if(q.vy>1.5||e.vel.y>2)q.sv+=6.5*A;                                                                     // spring off the ground
  q.gr=gr}
 q.bv-=clamp(acc,-9,9)*.16*A;                                                                                  // the head stays behind when you start, stop or turn
 if(e.shootT>q.shoot+.02){const w=e.wi>=0?WEAPONS[Math.floor(e.wi/10)]:null,h=w?(w.melee?1:clamp((w.rc||1)*.35,.25,2)):.5;q.kick=Math.min(1,q.kick+.35+h*.4);q.sv-=1.5*h*A;q.bv-=C.flip*1.1*h*A*(C.view==='side'?1:.35);if(w&&w.melee){q.swing=1;q.sv+=3*A;q.bv+=C.flip*4*A}}
 q.shoot=e.shootT;
 if(e.punch>q.punch+.3){q.sv-=3.4*A;q.bv+=(Math.random()<.5?-1:1)*(3+Math.random()*2.5)*A;q.rv+=(Math.random()-.5)*5}     // hit: wobble like jelly
 q.punch=e.punch;
 const fl=(e.auraT>0?1:0)|(e.buffT>0?2:0)|(e.eatT>0?4:0)|(e.coldT>0?8:0)|(e.cookT>0?16:0)|(e.use?32:0);
 if(fl&~q.fl){q.sv+=6*A}q.fl=fl;                                                                               // puffing up as an ability or an item starts
 if(e.animT>q.anim+.1){q.sv-=5*A;q.bv-=C.flip*3*A}q.anim=e.animT||0;                                           // wind-up of hero abilities
 // ---- where the body wants to be
 let S=0,B=clamp(lat*.014,-.13,.13)*A,R=0,py=0;
 if(gr&&!e.sliding&&!e.swim){
  e.walkT+=sp*dt*F.step;const st=Math.abs(Math.sin(e.walkT));
  py+=st*F.hop*run;S+=(st-.45)*.15*run*A;R+=Math.sin(e.walkT)*F.wad*run;
  if(run<.15){S+=Math.sin(C.t*2.1+e.id*1.7)*F.br;B+=Math.sin(C.t*.9+e.id)*.02*A}}
 else if(!gr&&!e.drop&&!e.swim)S+=clamp(q.vy/16,-.12,.26)*A;                                                   // long going up, still long coming down
 if(e.crouch&&!e.sliding)S-=.24;
 if(e.sliding){S-=.33;B-=clamp(lat*.03,-.32,.32);R+=(C.view==='side'?-.34*C.flip:0)}
 // v105: a stroke is a quick pull and a long glide (swP goes 0..1 pull, 1..2.2 glide). On the surface the body lies down when it moves and treads water when it
 // does not; below it swims like a dolphin; out of air it kicks and claws upwards
 let px=0,lie=0;{const w=e.swim?1:0;q.sw=(q.sw||0)+(w-(q.sw||0))*Math.min(1,dt*6);if(w){e.swP=(e.swP===undefined?0:e.swP)+dt*(e.swP<1?2.9:1.7)*(run>.15?1:.5);if(e.swP>=2.2){e.swP=0;e.swN=!e.swN}}else e.swP=0;
  if(q.sw>.02){const g=Math.min(1,e.swP||0),pull=Math.sin(Math.PI*g),go=Math.min(1,sp/2.5),p=e.panic||0,u=e.under?1:0,sd=C.view==='side',n=e.swN?1:-1;
   lie=sd?(-(u?1.32:1.12)*go*(1-p)-.16*(1-go))*C.flip*q.sw:0;
   S+=((.20*pull-.06)*go+(1-go)*Math.sin(C.t*3.1+e.id)*.05+u*go*Math.sin(C.t*6.5+e.id)*.07)*A*q.sw;B+=((sd?.10*pull*C.flip:.16*pull*n)*go+u*go*Math.sin(C.t*6.5+e.id+1)*.22*(sd?C.flip:1)+(1-go)*Math.sin(C.t*2.2+e.id)*.09)*A*q.sw;
   R+=((sd?.10*pull*C.flip:.20*pull*n)*go+(1-go)*Math.sin(C.t*1.9+e.id)*.10)*q.sw;py+=(.10*pull*go+(1-go)*Math.sin(C.t*2.4+e.id)*.08-.06-(sd?0:.32*go*(1-u)))*q.sw;
   if(p>.02){const k=C.t*15+e.id;S+=(Math.sin(k)*.16+.10)*p;R+=Math.sin(k*.63)*.42*p;B+=Math.sin(k*.8+1)*.32*p;py+=Math.abs(Math.sin(k*.5))*.16*p}}}
 if(e.drop==='free'){S+=(e.vel.y<-50?.24:.1)*A;B+=Math.sin(C.t*17+e.id)*.05;R+=(C.view==='side'?-.5*C.flip:Math.sin(C.t*2.4+e.id)*.12)}
 if(e.drop==='glide'){S+=.09*A;B+=Math.sin(C.t*2.3+e.id)*.1*A-clamp(lat*.012,-.15,.15);R+=Math.sin(C.t*2.3+e.id+.8)*.07}
 if(e.eatT>0||e.use){const k=Math.sin(C.t*13);S+=k*.07*A;B+=Math.sin(C.t*6.5)*.03}
 if(e.stun>0||e.dazed>0){R+=Math.sin(C.t*9)*.16;B+=Math.sin(C.t*9+1.2)*.16*A}
 if(e.dance>0){const k=C.t*9;py+=Math.abs(Math.sin(k))*.4;S+=Math.sin(k*2)*.17;B+=Math.sin(k)*.2;R+=Math.sin(k)*.2}
 if(e.cookT>0){const k=C.t*26;py+=Math.abs(Math.sin(k))*.1;S+=Math.sin(k)*.06;R+=Math.sin(C.t*13)*.1}
 if(e.knocked&&e.alive){S+=Math.sin(C.t*5+e.id)*.07*A-.05;B+=Math.sin(C.t*5)*.1*run}
 if(e.hp>0&&e.hp<e.maxHp*.25&&gr&&run<.3)S+=Math.sin(C.t*7)*.03;                                               // out of breath
 spring(q,'s','sv',S,F.k,F.c,dt);spring(q,'b','bv',B,F.k*.55,F.c*.62,dt);spring(q,'r','rv',R,F.k*1.3,F.c*1.5,dt);
 q.kick*=Math.exp(-11*dt);q.swing=Math.max(0,q.swing-dt*3.6);
 const lim=clamp(q.s,-.52,.6),sy=1+lim,sx=Math.pow(sy,-.72);
 q.lie=(q.lie||0)+(lie-(q.lie||0))*Math.min(1,dt*7);if(Math.abs(q.lie)>.01){const l=q.lie;px=Math.sin(l)*.88;py+=(.88-Math.cos(l)*.88)*(e.under?1:.95)}
 return{sx,sy,px,rz:q.r+q.lie,py,bend:clamp(q.b,-.55,.55),bulge:clamp(-lim*.55,-.25,.3)}}

// an emote's own path (emoteAnim) also drives the jelly: fast up is a stretch, landing is a splat, sideways makes the head lag
export function emoteSquish(s,EA,dt){const q=s.q;if(!q||!dt)return;const vy=(EA.py-q.epy)/dt,vx=(EA.px-q.epx)/dt;q.epy=EA.py;q.epx=EA.px;q.sv+=clamp(vy,-9,9)*5.5*dt*(s.feel?s.feel.amp:1);if(EA.py<.03&&vy<-1.5)q.sv-=2.2;q.bv-=clamp(vx,-8,8)*7*dt}

// the weapon other people see you holding: kick, melee swing, reload dip
export function heldWeapon(e,s,dt){
 const q=s.q,m=s.wModel;if(!q||!m)return;const w=WEAPONS[Math.floor(e.wi/10)]||{};
 const sw=q.swing>0?Math.sin((1-q.swing)*Math.PI):0,rl=e.reload>0&&e.reloadDur?Math.sin(clamp(1-e.reload/e.reloadDur,0,1)*Math.PI):0,run=Math.min(1,Math.hypot(e.vel.x,e.vel.z)/8);
 m.position.set(.36-sw*.5,Math.sin(e.walkT*2)*.025*run-rl*.12,-.12+q.kick*.16-sw*.3);
 m.rotation.set((w.melee?0:q.kick*.3)+rl*.55-sw*.5+(e.sprinting?.22:0),(w.melee?1.5*sw:0)+(e.sprinting?.35:0),rl*.5-sw*.7+Math.sin(e.walkT)*.05*run)
 // v104: every strike has its own movement (meleemoves.js)
 const M=e.mAnim;if(M&&w.melee){M.t+=dt;const p=animAt(M.a,M.t);if(!p){e.mAnim=null;return}const A=p.A,W=A.w,k=p.k,o=p.on,L=(a,b)=>(a+(b-a)*k)*o;m.position.set(.3-.25*o,.02,-.12-L(-(W[7]||0)*-1,W[6]));m.rotation.set(L(W[2],W[3]),L(W[0],W[1])+(A.sp?-k*6.2832*o:0),L(W[4],W[5]));q.r+=A.b*o*(k<.5?-.03:.05);if(A.sp)q.bv+=Math.sin(k*6.28)*1.5}}
