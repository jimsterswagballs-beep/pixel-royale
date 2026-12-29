// v104: what every melee weapon does. Three strikes in a row, then the heavy one (hold and let go). Each has its own movement, reach, width and effect.
//  a animation (ANIM) · arc width in radians · rng reach x · mul damage x · kb knockback x · wu windup s · cy recovery x · lu lunge · fx what it does to whoever is hit
//  multi [more hits, seconds between, damage x]
export const MOVES={
 'Pickaxe':{tip:'Hold attack: Crack. Extra damage to shields',c:'#e8dcc0',s:[{a:'chop',arc:1.1},{a:'chop2',arc:1.1},{a:'slam',arc:1.3,mul:1.4,fx:'crack',wu:.16}],h:{a:'slam',arc:1.4,mul:2,fx:'crack',kb:1.4}},
 'Frying Pan':{tip:'Hold attack: Home Run, sends them flying',c:'#ffd9a0',s:[{a:'slapR',arc:1.7,wu:.15},{a:'slapL',arc:1.7,wu:.15},{a:'bonk',arc:1,mul:1.5,fx:'daze',wu:.2,kb:.4}],h:{a:'homerun',arc:1.6,mul:1.9,fx:'launch',kb:1.7}},
 'Fish Slapper':{tip:'Keep hitting to slap faster. Hold attack: Tail Spin',c:'#9fe8ff',s:[{a:'slapR',arc:2.3,wu:.05,mul:.92},{a:'slapL',arc:2.3,wu:.05,mul:.92},{a:'slapR',arc:2.3,wu:.05,mul:1.1}],rush:.07,h:{a:'spin',arc:6.3,mul:1.5,kb:1.6}},
 'Trident':{tip:'Best at the very tip. Hold attack: Skewer, through everyone in line',c:'#ffd96a',s:[{a:'thrust',arc:.55,wu:.16,rng:1.1,fx:'tip',lu:3},{a:'thrust',arc:.55,wu:.12,rng:1.1,fx:'tip',lu:3},{a:'sweep',arc:3,wu:.2,mul:1.2,kb:1.5}],h:{a:'skewer',arc:.6,rng:1.45,mul:1.9,fx:'pierce',lu:11}},
 'Cutlass':{tip:'Parry, then strike for a riposte. Hold attack: Boarding Dash',c:'#e6f2ff',s:[{a:'cutR',arc:1.9,wu:.06},{a:'cutL',arc:1.9,wu:.05},{a:'cutX',arc:2.1,wu:.08,mul:.75,multi:[1,.11,.75]}],h:{a:'dash',arc:1.6,rng:1.2,mul:1.8,lu:15}},
 'Swordfish Rapier':{tip:'Best at the very tip. Hold attack: Five Stabs',c:'#bfe0ff',s:[{a:'stab',arc:.42,wu:.05,fx:'tip',lu:3},{a:'stab',arc:.42,wu:.05,fx:'tip',lu:3},{a:'lunge',arc:.42,wu:.09,rng:1.35,mul:1.55,fx:'tip',lu:9}],h:{a:'flurry',arc:.6,rng:1.15,mul:.5,kb:.2,multi:[4,.085,.5],lu:4}},
 'Crab Claws':{tip:'The third hit grabs. Hold attack: Double Snap',c:'#ff9a7a',s:[{a:'jabR',arc:1.2,wu:.05,kb:.3},{a:'jabL',arc:1.2,wu:.05,kb:.3},{a:'pinch',arc:1.2,wu:.1,fx:'hold',kb:0}],h:{a:'pinch',arc:1.8,mul:1.25,fx:'hold',kb:.1,multi:[1,.2,1]}},
 'Fishing Rod':{tip:'Hooks people and pulls them in. Hold attack: Long Cast',c:'#fff0c8',s:[{a:'cast',arc:.6,wu:.14},{a:'cast',arc:.6,wu:.14},{a:'whipR',arc:2,rng:.8,wu:.1,mul:1.25}],h:{a:'cast',arc:.4,rng:1.9,mul:1.4,kb:2.1,fx:'hook'}},
 'Starfall Katana':{tip:'A clean hit starts a duel',c:'#8fc4ff',s:[{a:'draw',arc:2.4,wu:.08},{a:'cutL',arc:2.2,wu:.08},{a:'cutDown',arc:1.5,wu:.1,mul:1.4,rng:1.2}],h:{a:'draw',arc:2.8,rng:1.25,mul:2,lu:8}},
 'Abysscaller':{tip:'A clean hit drags them into the deep. Hold attack: Reap all round',c:'#2ef2e0',s:[{a:'sweep',arc:2.7,wu:.13},{a:'cutL',arc:2.5,wu:.11},{a:'slam',arc:1.6,wu:.2,mul:1.45,rng:1.15}],h:{a:'spin',arc:6.3,rng:1.15,mul:1.5,kb:1.5,lu:6}},
 'Paddle':{tip:'Boats go faster while you hold it. Hold attack: Tidal Swat',c:'#ffb08a',s:[{a:'slapR',arc:2,wu:.12},{a:'slapL',arc:2,wu:.12},{a:'bonk',arc:1.1,mul:1.4,fx:'daze',wu:.2,kb:.6}],h:{a:'homerun',arc:1.9,mul:1.6,fx:'launch',kb:1.5}},
 'Anchor Hammer':{tip:'Slams shake the ground. Hold attack: Whirl',c:'#b8c4d8',s:[{a:'slam',arc:1.5,wu:.3},{a:'sweep',arc:2.6,wu:.28,mul:.9,kb:1.6},{a:'slam',arc:1.7,wu:.34,mul:1.4,kb:1.4}],h:{a:'spin',arc:6.3,mul:.72,kb:1.3,multi:[2,.26,.5],lu:4}}
};
const DEF={tip:'',c:'#ffffff',s:[{a:'cutR',arc:2.1},{a:'cutL',arc:2.1},{a:'chop',arc:1.2,mul:1.45,kb:1.6}],h:{a:'slam',arc:1.6,mul:2,kb:1.8}};
const D0={arc:2,rng:1,mul:1,kb:1,wu:.11,cy:1,lu:3,fx:'',multi:null};
const cache={};
export function movesOf(n){if(cache[n])return cache[n];const M=MOVES[n]||DEF;return cache[n]={tip:M.tip,c:M.c,rush:M.rush||0,s:M.s.map(q=>({...D0,...q})),h:{...D0,cy:1.7,lu:4.5,...M.h}}}
// ---- the movements. s: pulled back, e: where it ends, d: seconds of the strike, r: seconds back to rest. First person: rotation and place of the weapon.
//  w: what others see, the weapon in the hand of a body [turn from, turn to, tilt from, tilt to, roll from, roll to, push]; b: how the body leans; sp: turns of the whole swing
const P=(rx=0,ry=0,rz=0,px=0,py=0,pz=0)=>({rx,ry,rz,px,py,pz});
export const ANIM={
 chop:{d:.12,r:.2,s:P(-1.2,.1,.15,.04,.24,.1),e:P(.95,0,0,-.06,-.2,-.26),w:[0,0,1.5,-.9,0,0,.1],b:.14,k:'v'},
 chop2:{d:.12,r:.2,s:P(-1.1,-.3,-.35,.1,.24,.1),e:P(.9,.25,.25,-.12,-.18,-.24),w:[.4,-.3,1.5,-.9,0,0,.1],b:-.14,k:'v'},
 slam:{d:.15,r:.42,s:P(-1.75,0,.1,-.08,.36,.2),e:P(1.4,0,0,-.12,-.32,-.42),w:[0,0,2.2,-1.35,0,0,.2],b:.26,k:'g'},
 bonk:{d:.11,r:.3,s:P(-1.45,0,0,-.12,.34,.08),e:P(.65,0,0,-.14,.02,-.4),w:[0,0,1.9,-.5,0,0,.15],b:.16,k:'v'},
 slapR:{d:.12,r:.2,s:P(-.1,1.25,.9,.2,.06,.06),e:P(.05,-1.25,-.5,-.34,-.02,-.16),w:[-1.6,1.6,0,0,1.2,-.6,.1],b:.2,k:'h'},
 slapL:{d:.12,r:.2,s:P(-.1,-1.25,-.9,-.36,.06,.06),e:P(.05,1.25,.5,.16,-.02,-.16),w:[1.6,-1.6,0,0,-1.2,.6,.1],b:-.2,k:'H'},
 homerun:{d:.17,r:.45,s:P(-.35,1.9,.5,.34,-.12,.2),e:P(-.9,-1.9,-.9,-.4,.3,-.2),w:[-2.4,2.2,-.5,.9,1,-1,.2],b:.4,k:'h'},
 thrust:{d:.09,r:.28,s:P(.05,.12,0,.06,-.02,.34),e:P(-.02,-.02,0,-.14,.06,-.52),w:[0,0,.05,0,0,0,.8,-.3],b:.1,k:'t'},
 skewer:{d:.16,r:.45,s:P(.1,.25,.8,.1,-.06,.42),e:P(-.05,-.03,-.8,-.16,.08,-.78),w:[0,0,.1,0,0,3,1.2,-.4],b:.24,k:'t'},
 stab:{d:.06,r:.14,s:P(.06,.2,0,.05,0,.18),e:P(-.03,-.04,.2,-.14,.05,-.42),w:[0,0,.05,0,0,0,.6,-.2],b:.05,k:'t'},
 lunge:{d:.1,r:.3,s:P(.1,.3,-.3,.08,-.05,.36),e:P(-.05,-.05,.1,-.16,.08,-.7),w:[0,0,.1,0,0,0,1.1,-.4],b:.22,k:'t'},
 flurry:{d:.43,r:.3,rep:5,s:P(.05,.16,0,.04,0,.12),e:P(-.03,-.05,.15,-.15,.06,-.46),w:[0,0,.05,0,0,0,.6,-.2],b:.12,k:'t'},
 cutR:{d:.1,r:.18,s:P(-.55,.95,-.5,.16,.2,.06),e:P(.6,-.95,.4,-.36,-.18,-.16),w:[-1.2,1.3,1,-.7,.6,-.4,.1],b:.16,k:'d'},
 cutL:{d:.1,r:.18,s:P(-.55,-.95,.5,-.36,.2,.06),e:P(.6,.95,-.4,.14,-.18,-.16),w:[1.2,-1.3,1,-.7,-.6,.4,.1],b:-.16,k:'D'},
 cutX:{d:.22,r:.24,rep:2,s:P(-.6,.95,-.5,.16,.2,.06),e:P(.6,-.95,.4,-.36,-.18,-.16),w:[-1.2,1.3,1,-.7,.6,-.4,.1],b:.2,k:'d'},
 cutDown:{d:.11,r:.3,s:P(-1.5,0,0,-.18,.34,.12),e:P(1.05,0,0,-.18,-.24,-.34),w:[0,0,2,-1,0,0,.2],b:.2,k:'v'},
 dash:{d:.2,r:.35,s:P(0,1.7,1.35,.26,-.04,.1),e:P(0,-1.5,1.35,-.42,.02,-.26),w:[-1.9,1.9,0,0,1.5,1.5,.3],b:.34,k:'h'},
 draw:{d:.1,r:.36,s:P(.15,-1.9,1.4,-.5,-.14,.16),e:P(-.1,1.35,1.4,.24,.08,-.24),w:[2.1,-1.8,-.2,.2,1.4,1.4,.2],b:-.24,k:'H'},
 sweep:{d:.2,r:.32,s:P(0,1.7,1.2,.3,0,.12),e:P(0,-1.7,1.2,-.44,-.06,-.12),w:[-2.1,2.1,0,0,1.3,1.3,.2],b:.28,k:'h'},
 spin:{d:.42,r:.35,sp:1,s:P(0,1.5,1.3,.26,-.04,0),e:P(0,-4.6,1.3,-.2,-.04,-.1),w:[0,0,0,0,1.4,1.4,.2],b:0,k:'o'},
 cast:{d:.16,r:.4,s:P(-1.35,-.25,-.2,.04,.26,.22),e:P(.55,.05,0,-.1,-.02,-.3),w:[0,0,1.9,-.3,0,0,.2],b:.2,k:'c'},
 whipR:{d:.12,r:.24,s:P(-.3,1.3,.3,.2,.1,.1),e:P(.1,-1.4,-.2,-.3,0,-.16),w:[-1.7,1.7,.3,0,.4,-.2,.1],b:.22,k:'h'},
 jabR:{d:.07,r:.13,s:P(.1,.4,0,.12,0,.2),e:P(0,-.3,-.7,-.14,.08,-.46),w:[-.3,.2,0,0,0,-.8,.6,-.2],b:.12,k:'t'},
 jabL:{d:.07,r:.13,s:P(.1,-.4,0,-.4,0,.2),e:P(0,.3,.7,-.24,.08,-.46),w:[.3,-.2,0,0,0,.8,.6,-.2],b:-.12,k:'t'},
 pinch:{d:.12,r:.34,s:P(-.4,.9,.6,.14,.16,.16),e:P(.1,-.1,-1.3,-.18,.02,-.5),w:[-.8,0,.4,0,.6,-1.2,.7,-.2],b:.2,k:'x'}};
const L=(a,b,t)=>a+(b-a)*t,KS=['rx','ry','rz','px','py','pz'];
// place of the weapon t seconds into a strike (null when it is over). Repeated strikes go back and forth.
export function animAt(id,t){const A=ANIM[id]||ANIM.cutR;if(t>=A.d+A.r)return null;const o={A};let k,back=0;
 if(t<A.d){let u=t/A.d;if(A.rep){u=u*A.rep%1;u=u<.6?u/.6:1-(u-.6)/.4;k=u}else k=1-Math.pow(1-u,A.sp?1.4:3)}else{k=A.rep?0:1;const r=(t-A.d)/A.r;back=r*r*(3-2*r)}
 for(const q of KS){let v=L(A.s[q],A.e[q],k);if(A.sp&&q==='ry'&&back)v=L(v+6.2832,0,back);else v*=1-back;o[q]=v}
 o.k=k;o.on=1-back;return o}
