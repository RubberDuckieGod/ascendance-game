/* Shared H012-014 damage-window rules. A trusted damage event supplies its source and a decision. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const S=node?require('./status-rules-33627.js'):root.ascStatusRules33627;
 const hero='Garruk',cardId='H012-014',field='tooAngryToFall1061';
 const reservedActions=new WeakMap();
 function scope(game){
  const c=game?.campaign;
  return c?.currentQuest?JSON.stringify([c.instanceId32537??'',c.activeEvent??'',c.currentQuest,
   c.day??0,c.questAttempt??c.attempt??null,game.questTransitionAuthority33626?.epoch??0]):null;
 }
 function priorUse(game){
  const current=scope(game),receipt=game?.[field];
  if(current===null)return null;
  if(receipt?.scope===current)return receipt;
  return game.asc329?.used?.[`${game.campaign.currentQuest}:${cardId}`]===true?{scope:current,legacy:true}:null;
 }
 function option(game){
  const unit=S.body(game,hero);
  if(!game?.partyHeroes?.includes(hero)||!scope(game)||game.campaign.downtime||game.campaign.campaignEnded||
     !unit||Number(unit.hp)<=0||Number(unit.actions||0)-Number(unit.attackOnlyActions||0)-(reservedActions.get(game)||0)<1||
     S.actionError(unit,{duringTurn:false})||priorUse(game))return null;
  return unit.hand?.find(card=>card.id===cardId&&typeof card.uid==='string'&&card.uid&&card.speed==='Reaction'&&card.cost===1)||null;
 }
 function decideAtLethalDamage(game,{sourceId,lossId,choose}={}){
  return ({unit,before,damage})=>{
   if(unit!==S.body(game,hero)||typeof sourceId!=='string'||!sourceId||typeof lossId!=='string'||!lossId||typeof choose!=='function')return false;
   const card=option(game),quest=scope(game);
   if(!card||choose({cardUid:card.uid,before,damage,sourceId,lossId})!==card.uid||scope(game)!==quest||option(game)!==card)return false;
   unit.actions--;
   unit.hand.splice(unit.hand.indexOf(card),1);
   (unit.discard??=[]).push(card);
   game[field]={scope:quest,hero,cardId,cardUid:card.uid,sourceId,lossId,before,damage,health:1,cost:1};
   return true;
  };
 }
 function withActionReserved(game,cost,apply){
  if(!(cost>0))return apply();
  const previous=reservedActions.get(game)||0;
  reservedActions.set(game,previous+cost);
  try{return apply()}finally{
   if(previous)reservedActions.set(game,previous);
   else reservedActions.delete(game);
  }
 }
 function soloChoice(game,sourceId,lossId){
  if(!option(game))return undefined;
  return decideAtLethalDamage(game,{sourceId,lossId:lossId||globalThis.crypto?.randomUUID?.()||String(Date.now()),choose:({cardUid})=>{
   if(!root.confirm(sourceId+' would reduce Garruk to 0 Health. Play Too Angry to Fall for 1 Action and remain at 1 Health?'))return null;
   return cardUid;
  }});
 }
 function preserve(before,next,{freshAttempt=false}={}){
  const receipt=!freshAttempt&&scope(before)===scope(next)?priorUse(before):null;
  const legacy=next?.asc329?.used,quest=next?.campaign?.currentQuest;
  if(legacy&&quest)delete legacy[`${quest}:${cardId}`];
  if(receipt)next[field]={...receipt};
  else delete next[field];
 }
 const api={field,scope,priorUse,option,decideAtLethalDamage,withActionReserved,soloChoice,preserve};
 if(node)module.exports=api;else root.ascTooAngryToFall1061=api;
})(globalThis);
