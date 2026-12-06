/* Workbook Search Deck recovery and Inspired effects. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(
  ()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627,
  ()=>node?require('./healing-summons-rules-33627.js'):root.ascHealingSummonsRules33627,
  ()=>node?require('./party-resources-v1058.js'):root.ascPartyResources1058,
  ()=>node?require('./party-resource-extras-v1058.js'):root.ascPartyResourceExtras1058,
  ()=>node?require('./location-quest-rules-33627.js'):root.ascLocationQuestRules33627
 );
 if(node)module.exports=api;else root.ascSearchRecovery1061=api;
})(globalThis,(statuses,healingSummons,resources,searchRules,locations)=>{
'use strict';
const cards={
 SD015:{elig:['Any Outdoor'],recovery:1},
 SD024:{elig:['Battlefield','Ruins','Settlement'],recovery:1},
 SD031:{elig:['Any'],recovery:1},
 SD034:{elig:['River','Water','Cave'],recovery:2},
 SD084:{elig:['Road','Battlefield','Settlement']},
 SD088:{elig:['Plains','Road','Forest']},
};
const tokenKey='searchRecoveryToken1061';
const rationsId='SD015',rationsOp='SEARCH_RATIONS_ANSWER_1061';
const handles=id=>Object.hasOwn(cards,id);
const eligible=(id,tile)=>!!tile&&handles(id)&&searchRules().eligible(cards[id],tile);
function choices(game,hero,id){
 if(id===rationsId)return ['share'];
 if(id==='SD024')return ['draw'];
 if(id==='SD031')return ['draw','recover','decline'];
 if(id==='SD088')return [hero];
 const S=statuses();
 if(id==='SD084')return (game.partyHeroes||[]).filter(recipient=>{
  const unit=S.body(game,recipient);
  return Number(unit?.hp)>0&&!S.offBoard(unit);
 });
 if(id!=='SD034')return [];
 return S.has(S.body(game,hero),'Poisoned')?['recover','cure']:['recover'];
}
function settle(game,hero,id,choice,{random,drawLoot}={}){
 const S=statuses(),unit=S.body(game,hero);
 if(!unit||Number(unit.hp)<=0||!choices(game,hero,id).includes(choice))return {error:'Choose an available benefit for the searching Hero.'};
 const result={cardId:id,choice};
 if(id==='SD084'||id==='SD088'){
  const loot=id==='SD088'?{loot:drawLoot()}:{};
  const inspired=locations().grantNextTurnInspired(game,choice,'search:'+id,{actor:hero,random});
  return {...result,...loot,recipient:choice,inspired};
 }
 if(choice==='draw'){
  result.drawn=healingSummons().draw(game,hero,1,{random});
  if(id!=='SD024')return result;
  result.hand=resources().zones(game,hero)?.hand?.length??0;
  if(!result.drawn||result.hand>5)return {...result,recovered:0};
 }
 if(choice==='cure')return {...result,cured:S.remove(unit,'Poisoned')};
 if(choice==='decline')return result;
 if(choice==='share')return {error:'Each participating Hero must choose their own share.'};
 return {...result,recovered:recover(game,hero,cards[id].recovery)};
}
function recover(game,hero,amount){
 const S=statuses(),unit=S.body(game,hero),hp=Number(unit.hp);
 const recovered=S.withRecovery(unit,()=>S.recoveryAmount(unit,amount,{
  game,hero,round:game.round,capacity:S.maxHp(game,hero)-hp
 }));
 if(recovered)unit.hp=hp+recovered;
 return recovered;
}
function rationsRecipients(game,tileKey){
 const S=statuses();
 return (game.partyHeroes||[]).filter(hero=>{
  const unit=S.body(game,hero),pos=S.position(game,hero);
  return !!pos&&tileKey===pos.x+','+pos.y&&Number(unit?.hp)>0&&!S.offBoard(unit);
 });
}
function rationsOutstanding(game,pending){
 const offer=pending?.discardedRations1061;
 if(!offer)return [];
 return rationsRecipients(game,pending.tileKey).filter(hero=>offer.recipients.includes(hero)&&!Object.hasOwn(offer.answers,hero));
}
function openRations(game,pending){
 pending.discardedRations1061={recipients:rationsRecipients(game,pending.tileKey),answers:{}};
}
function answerRations(game,pending,hero,token,choice){
 if(pending?.kind!=='search'||pending.card?.id!==rationsId||pending.round!==Number(game.round||1)||
    !pending[tokenKey]||pending[tokenKey]!==token||!['recover','decline'].includes(choice)||!rationsOutstanding(game,pending).includes(hero))return false;
 pending.discardedRations1061.answers[hero]=choice;
 return true;
}
function shareRations(game,tileKey,answers){
 const recovered=rationsRecipients(game,tileKey).filter(hero=>answers[hero]==='recover')
  .map(hero=>({hero,recovered:recover(game,hero,cards[rationsId].recovery)}));
 return {cardId:rationsId,choice:'share',recovered};
}
return {tokenKey,handles,eligible,choices,settle,rationsId,rationsOp,rationsRecipients,rationsOutstanding,openRations,answerRations,shareRations};
});
