'use strict';

const {isDeepStrictEqual}=require('node:util');
const Battlefield=require('../public/battlefield-support-v1071.js');
const Status=require('../public/status-rules-33627.js');

const field='boneEndStatusOffer1071',hero='Mordren';
const startStatuses=['Bleeding','Poisoned','Burning'];

function choicesFrom(answers,options){
 const answer=answers.findLast(row=>row.status===options.status&&row.damage===options.damage);
 if(!answer)return undefined;
 const {selected}=answer;
 return selected?options.choices.find(choice=>choice.cardUid===selected.cardUid&&choice.pieceId===selected.pieceId)?.id:null;
}
function opportunity(game,turn,victim,token,side='end',answers=[]){
 const unit=Status.body(game,victim);
 if(!unit||turn.passed?.[victim])return null;
 if(side==='start'){
  if(victim===hero||turn.started?.[victim]||turn.turnHero||!startStatuses.some(status=>Status.has(unit,status)))return null;
 }else if(turn.turnHero!==victim||!turn.started?.[victim]||!Status.has(unit,'Burning'))return null;
 if(!Battlefield.boneProtectionChoices(game,victim,1).length)return null;
 const trial=structuredClone(game);
 let pending;
 const probe=Battlefield.boneStatusReaction(trial,victim,options=>{
  const prior=choicesFrom(answers,options);
  if(prior!==undefined)return prior;
  const scope=[String(game.campaign?.instanceId32537||''),String(game.campaign?.currentQuest||''),String(game.campaign?.questAttempt||''),
   Number(game.round),Number(turn.activationSeq||0),Number(turn.startSeqByHero?.[victim]||0),token,Number(unit.hp),Number(Status.body(game,hero).actions)];
  pending??={scope,...options};
  return null;
 });
 const opts={token,beforeStatusDamage:probe.beforeStatusDamage};
 if(side==='start')Status.heroStart(trial,victim,opts);
 else Status.heroEnd(trial,victim,opts);
 return pending||null;
}

function current(game,turn,token){
 const offer=game?.[field];
 if(!offer||!turn||!isDeepStrictEqual(offer.opportunity,opportunity(game,turn,offer.opportunity.victim,token,offer.side,offer.answers)))return null;
 return offer;
}

function approved(offer){
 const {opportunity:{status,damage,choices},chosen}=offer;
 const selected=choices.find(choice=>choice.id===chosen);
 return [...(offer.answers||[]),{status,damage,selected:selected||null}];
}
function resolution(game,offer){
 const {opportunity:{victim}}=offer,answers=approved(offer);
 return Battlefield.boneStatusReaction(game,victim,options=>choicesFrom(answers,options));
}

function preserve(before,next,{freshAttempt=false}={}){
 if(!freshAttempt&&before[field])next[field]=structuredClone(before[field]);
 else delete next[field];
}

module.exports={field,hero,opportunity,current,approved,resolution,preserve};
