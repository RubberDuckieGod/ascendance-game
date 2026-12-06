'use strict';

const {isDeepStrictEqual}=require('node:util');
const Battlefield=require('../public/battlefield-support-v1071.js');
const Status=require('../public/status-rules-33627.js');

const field='boneEndStatusOffer1071',hero='Mordren';

function ending(game,turn,victim,token){
 const unit=Status.body(game,victim);
 if(turn.turnHero!==victim||!turn.started?.[victim]||turn.passed?.[victim]||
    !Status.has(unit,'Burning')||!Battlefield.boneProtectionChoices(game,victim,1).length)return null;
 const trial=structuredClone(game);
 let opportunity;
 const probe=Battlefield.boneStatusReaction(trial,victim,({status,damage,choices})=>{
  const scope=[String(game.campaign?.instanceId32537||''),String(game.campaign?.currentQuest||''),String(game.campaign?.questAttempt||''),
   Number(game.round),Number(turn.activationSeq||0),Number(turn.startSeqByHero?.[victim]||0),token,Number(unit.hp),Number(Status.body(game,hero).actions)];
  opportunity={scope,victim,status,damage,choices};
 });
 Status.heroEnd(trial,victim,{token,beforeStatusDamage:probe.beforeStatusDamage});
 return opportunity||null;
}

function current(game,turn,token){
 const offer=game?.[field];
 if(!offer||!turn||!isDeepStrictEqual(offer.opportunity,ending(game,turn,offer.opportunity.victim,token)))return null;
 return offer;
}

function resolution(game,offer){
 const {opportunity:{victim,status:source,damage:incoming,choices},chosen}=offer;
 const selected=choices.find(choice=>choice.id===chosen);
 return Battlefield.boneStatusReaction(game,victim,({status,damage,choices:fresh})=>{
  if(!selected||status!==source||damage!==incoming)return null;
  return fresh.find(choice=>choice.cardUid===selected.cardUid&&choice.pieceId===selected.pieceId)?.id;
 });
}

function preserve(before,next,{freshAttempt=false}={}){
 if(!freshAttempt&&before[field])next[field]=structuredClone(before[field]);
 else delete next[field];
}

module.exports={field,hero,ending,current,resolution,preserve};
