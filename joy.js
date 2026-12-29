// v119: bots that enjoy themselves. They emote after a win, when it is quiet, and sometimes at you from across a field; they join in when you emote near them.
// Host only: everything goes through startEmote, so all screens see the same.
import {EMOTE_BY,EMOTE_LIST} from './emote.js';
import {KINDS5} from './emote5.js';
const R=Math.random,rr=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0];
const SMALL=['dab','floss','emote_spin','emote_joy','emote_shake','emote_dance','emote_paddle','emote_shanty','emote_drum','streamer'].filter(id=>EMOTE_BY[id]);
const BIG=EMOTE_LIST.filter(d=>d.big&&!d.long).map(d=>d.id).concat('emote_forgot');
export const joyMethods={
 joyFree(e){const ai=e.ai,t=this.t;return e.alive&&!e.emote&&e.grounded&&!e.swim&&!e.use&&!e.drop&&!e.knocked&&!e.duel&&!e.stun&&!(e.eatT>0)&&!(e.car>=0)&&!e.carAnim&&!(e.hid>=0)&&!ai.healing&&t-ai.hitT>2.5},
 // big ones bring a whole stage with them, so there are never more than two of those at once
 joyStart(e,big,len,id){if(!id)id=big&&this.list.reduce((n,o)=>n+(o.emote&&o.emote.d.big?1:0),0)<2?pick(BIG):pick(SMALL);this.startEmote(e,id);if(e.emote)e.emote.end=Math.min(e.emote.end,this.t+len);return!!e.emote},
 // asked on every think
 joyThink(e,best,bd,low){
  const ai=e.ai,t=this.t;if(this.dr||this.over)return;
  if(ai.cp){const q=ai.cp,o=this.ents.get(q.who);if(!o||!o.emote||t>q.at+6){ai.cp=null;return}if(t>q.at&&this.joyFree(e)){ai.cp=null;if(this.joyStart(e,0,rr(6,10),q.id))ai.pal=q.who}return}   // in the middle of a jump: a moment later
  if(best&&bd<34)ai.joyAt=0;
  if(ai.joyAt&&t>ai.joyAt){ai.joyAt=0;if(this.joyFree(e)&&!this.foesNear(e,34)&&this.joyStart(e,R()<.6,rr(5,9)))for(const o of this.list)if(o.bot&&o!==e&&o.alive&&o.ai&&!o.ai.cp&&this.isAlly(e,o)&&o.pos.distanceToSquared(e.pos)<200&&R()<.6)o.ai.cp={who:e.id,id:e.emote.id,at:t+rr(.3,1.4)};return}
  // the cocky ones dance where you can see them, and sometimes pay for it
  if(ai.tauT===undefined)ai.tauT=t+rr(10,35);
  if(best&&ai.p.aggr>.55&&bd>26&&bd<75&&low>.6&&t>ai.tauT&&R()<.05&&this.joyFree(e)){ai.tauT=t+rr(22,50);ai.tau=t+rr(1.8,3.2);this.joyStart(e,0,ai.tau-t);return}
  if(ai.idleJ===undefined)ai.idleJ=t+rr(6,30);
  if(t>ai.idleJ&&!best){if(this.joyFree(e)&&!this.foesNear(e,30)&&this.inZoneAt(e.pos.x,e.pos.z,4)){ai.idleJ=t+rr(20,48);this.joyStart(e,R()<.25,rr(3,6))}else ai.idleJ=t+rr(3,8)}},
 // true while a bot keeps dancing although it sees somebody: a taunt, or it is dancing with you
 joyKeep(e){const ai=e.ai,t=this.t;if(t-ai.hitT<1)return false;if(ai.tau>t)return true;const p=ai.pal!==undefined&&this.ents.get(ai.pal);return!!(p&&p.alive&&p.emote&&(!ai.enemy||ai.enemy===p))},
 // a bot that is about to dance with you, or is dancing with you, does not shoot you. Eight seconds at most
 joyTruce(e,o){const q=e.ai.truce;return!!(q&&o&&q.who===o.id&&this.t<q.t&&(o.emote||this.t<q.t0+2))},
 // a player started an emote: who joins in
 joyCopy(e,id){
  if(this.dr||this.over)return;let n=0;const near=this.list.filter(o=>o.bot&&o.alive&&o.ai&&o.pos.distanceToSquared(e.pos)<324).sort((a,b)=>a.pos.distanceToSquared(e.pos)-b.pos.distanceToSquared(e.pos));
  for(const o of near){if(n>=5)break;const al=this.isAlly(e,o),ai=o.ai;if(!al&&(ai.fight&&ai.seen>0&&this.t-ai.hitT<5||o.pos.distanceToSquared(e.pos)>196))continue;if(R()>(al?.95:.10)||o.emote||o.knocked||o.swim||o.car>=0||o.drop)continue;const at=this.t+rr(.4,1.5)+n*.15;ai.cp={who:e.id,id:EMOTE_BY[id].long?pick(SMALL):id,at};if(!al&&!ai.truce||!al&&this.t>ai.truce.t+20)ai.truce={who:e.id,t0:this.t,t:this.t+8};n++}},
 joyWin(tm){if(this.role==='client')return;for(const o of this.list)if(o.bot&&o.alive&&o.team===tm&&!o.emote&&o.grounded&&!o.swim)this.joyStart(o,R()<.5,12)}
};
