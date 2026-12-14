'use strict';

const {isDeepStrictEqual}=require('node:util');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');
const {attackWitness}=require('./dodge-roll-1061.js');

const hero='Kael';
const cardId='H009-017';
const generalActions=unit=>Number(unit?.actions||0)-Number(unit?.attackOnlyActions||0);
const matches=card=>card?.id===cardId&&card.speed==='Reaction'&&card.cost===1;

function offer(game,request,immediateEnemy,redirect,{spent=0,usedFocus=false}={}){
 const unit=S.body(game,hero),uid=request.cardUid;
 if(!Array.isArray(unit?.hand)||!(Number(unit.hp)>0)||S.actionError(unit,{duringTurn:false})||
    typeof uid!=='string'||!uid||uid.length>300)return null;
 const held=unit.hand.filter(card=>card.uid===uid);
 if(held.length!==1||!matches(held[0]))return null;
 const focus=immediateEnemy&&!usedFocus&&S.innerFocus1061(game,hero);
 const cost=focus?0:1;
 if(generalActions(unit)<spent+cost)return null;
 const witness=attackWitness(game,request,hero,immediateEnemy,redirect);
 if(!witness||W.B.attackKind(witness.context.enemy,witness.distance)!=='ranged')return null;
 return {enemyId:request.enemyId,hitId:request.hitId,cardUid:uid,cost,...(focus?{focus:structuredClone(focus)}:{})};
}

function error(before,next,plays,{immediate=false,otherCost=0}={}){
 if(!plays.length)return null;
 const from=S.body(before,hero),to=S.body(next,hero);
 const cardsInDiscard=to?.discard||[],cardsElsewhere=[...(to?.hand||[]),...(to?.deck||[])];
 const mayReshuffle=!immediate&&next.round>before.round&&(from.deck?.length||0)<=5;
 for(const {cardUid} of plays){
  const held=from.hand.find(card=>card.uid===cardUid&&matches(card));
  const copies=(mayReshuffle?[...cardsInDiscard,...cardsElsewhere]:cardsInDiscard).filter(card=>card.uid===cardUid);
  if(!held||copies.length!==1||!isDeepStrictEqual(copies[0],held)||!mayReshuffle&&cardsElsewhere.some(card=>card.uid===cardUid))
   return 'Kael must discard the approved physical Deflect.';
 }
 const cost=plays.reduce((total,play)=>total+play.cost,otherCost);
 if(immediate&&Number(to?.hp)>0&&generalActions(to)>generalActions(from)-cost)
  return 'Kael must spend the approved general Action payment for Deflect.';
 return null;
}

module.exports={hero,cardId,offer,error};
