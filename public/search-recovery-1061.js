/* Workbook Search Deck recovery and beneficial effects. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(
  ()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627,
  ()=>node?require('./healing-summons-rules-33627.js'):root.ascHealingSummonsRules33627,
  ()=>node?require('./party-resources-v1058.js'):root.ascPartyResources1058,
  ()=>node?require('./party-resource-extras-v1058.js'):root.ascPartyResourceExtras1058,
  ()=>node?require('./location-quest-rules-33627.js'):root.ascLocationQuestRules33627,
  ()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074
 );
 if(node)module.exports=api;else root.ascSearchRecovery1061=api;
})(globalThis,(statuses,healingSummons,resources,searchRules,locations,enemyWorld)=>{
'use strict';
const cards={
 SD015:{elig:['Any Outdoor'],recovery:1},
 SD016:{elig:['Forest','Campsite','Outpost']},
 SD020:{elig:['Sacred','Shrine','Ruins'],recovery:2},
 SD024:{elig:['Battlefield','Ruins','Settlement'],recovery:1},
 SD031:{elig:['Any'],recovery:1},
 SD034:{elig:['River','Water','Cave'],recovery:2},
 SD035:{elig:['Forest','Meadow','Marsh'],recovery:1},
 SD036:{elig:['Forest','Road','Campsite'],recovery:1},
 SD038:{elig:['Any Outdoor']},
 SD039:{elig:['Ruins','Shrine','Crypt']},
 SD040:{elig:['Forest','Ruins','Battlefield']},
 SD078:{elig:['Road','Settlement','Plains'],recovery:1},
 SD083:{elig:['Forest','Meadow','Settlement'],recovery:2},
 SD084:{elig:['Road','Battlefield','Settlement']},
 SD087:{elig:['Road','Settlement','Plains'],recovery:1},
 SD088:{elig:['Plains','Road','Forest']},
 SD100:{elig:['Any']},
};
const tokenKey='searchRecoveryToken1061';
const rationsId='SD015',rationsOp='SEARCH_RATIONS_ANSWER_1061',herbalistId='SD083',frightenedRefugeeId='SD078';
const shrineOfferingId='SD020',medicinalHerbsId='SD035',campsiteId='SD036';
const sharedRecovery=id=>id===rationsId||id===campsiteId;
const campsiteBlocksExplore=(game,tileKey)=>Number(game?.tiles?.[tileKey]?.noExploreRound)===Number(game?.round||1);
const herbConditions=['Poisoned','Bleeding'],herbalistConditions=[...herbConditions,'Burning'];
const offersRecipientTreatment=id=>id===herbalistId||id===shrineOfferingId||id===medicinalHerbsId;
const treatmentRecovery=id=>cards[id]?.recovery;
const handles=id=>Object.hasOwn(cards,id);
const eligible=(id,tile)=>!!tile&&handles(id)&&
 (id==='SD038'?tile.traits?.includes('Outdoor')===true:searchRules().eligible(cards[id],tile));
function choices(game,hero,id,tileKey){
 if(id===herbalistId)return herbalistChoices(game,tileKey);
 if(id===medicinalHerbsId)return medicinalHerbsChoices(game,tileKey);
 if(id===shrineOfferingId){
  const S=statuses();
  return searchRecipients(game,tileKey).flatMap(recipient=>[
   {recipient,condition:null},
   ...S.removableNegativeConditions(S.body(game,recipient)).map(condition=>({recipient,condition})),
  ]);
 }
 if(sharedRecovery(id))return ['share'];
 if(id==='SD100')return ['hope'];
 if(id==='SD087')return ['refugees'];
 if(id===frightenedRefugeeId)return ['escort','recover'];
 if(id==='SD024')return ['draw'];
 if(id==='SD038'||id==='SD040')return ['cover'];
 if(id==='SD031')return ['draw','recover','decline'];
 if(id==='SD039'||id==='SD088')return [hero];
 const S=statuses();
 if(id==='SD016'){
  const options=S.removableNegativeConditions(S.body(game,hero));
  return options.length?options:['no-treatment'];
 }
 if(id==='SD084')return (game.partyHeroes||[]).filter(recipient=>{
  const unit=S.body(game,recipient);
  return Number(unit?.hp)>0&&!S.offBoard(unit);
 });
 if(id!=='SD034')return [];
 return S.has(S.body(game,hero),'Poisoned')?['recover','cure']:['recover'];
}
function selectedChoice(game,hero,id,choice,tileKey){
 const available=choices(game,hero,id,tileKey);
 if(!offersRecipientTreatment(id))return available.includes(choice)?choice:null;
 return available.find(option=>option.recipient===choice?.recipient&&option.condition===choice.condition)??null;
}
function settle(game,hero,id,incoming,{random,drawLoot,tileKey}={}){
 const S=statuses(),unit=S.body(game,hero),choice=selectedChoice(game,hero,id,incoming,tileKey);
 if(!unit||Number(unit.hp)<=0||!choice)return {error:'Choose an available benefit for the searching Hero.'};
 const result={cardId:id,choice};
 if(id===frightenedRefugeeId){
  if(!eligible(id,game.tiles?.[tileKey]))return {error:'Resolve Frightened Refugee at an eligible Location.'};
  if(choice==='recover')return {...result,recovered:recover(game,hero,cards[id].recovery)};
  return searchRules().startFrightenedRefugeeEscort(game,hero)?{...result,escort:true}:
   {error:'The searching Hero cannot begin the escort in this Scenario.'};
 }
 if(offersRecipientTreatment(id)){
  const {recipient,condition}=choice;
  if(!recipient)return result;
  if(condition){
   const removed=S.remove(S.body(game,recipient),condition)?condition:null;
   if(removed==='Restrained'||removed==='Grappled')enemyWorld()?.reconcileTethers(game);
   return {...result,recipient,removed};
  }
  return {...result,recipient,recovered:recover(game,recipient,cards[id].recovery)};
 }
 if(id==='SD016'){
  const removed=choice!=='no-treatment'&&S.remove(unit,choice)?choice:null;
  if(removed==='Restrained'||removed==='Grappled')enemyWorld()?.reconcileTethers(game);
  return {...result,recipient:hero,removed};
 }
 if(id==='SD038'||id==='SD040'){
  if(!eligible(id,game.tiles?.[tileKey]))return {error:'Resolve the current Search at its eligible Search Location.'};
  const healing=healingSummons();
  if(S.has(unit,'Guarded'))return id==='SD040'?{...result,drawn:healing.draw(game,hero,1,{random})}:result;
  healing.grant(game,hero,'Guarded',{random});
  const guarded=S.has(unit,'Guarded');
  if(guarded)S.recordApplication(unit,'Guarded',{source:id,round:game.round});
  return {...result,guarded};
 }
 if(id==='SD039'||id==='SD084'||id==='SD088'){
  const loot=id==='SD088'?{loot:drawLoot()}:{};
  const inspired=locations().grantNextTurnInspired(game,choice,'search:'+id,{actor:hero,random});
  return {...result,...loot,recipient:choice,inspired};
 }
 if(id==='SD087'){
  const campaign=game.campaign,quest=campaign?.genericQuest;
  const activeSiege=campaign?.currentQuest==='Q008'&&!campaign.downtime&&!campaign.campaignEnded&&
   (campaign.questStatus?.Q008??'Available')==='Available'&&!(quest?.id==='Q008'&&quest.resolved);
  if(activeSiege){
   game.gold=Number(game.gold||0)+20;
   return {...result,gold:20};
  }
  const fallen=campaign?.effects?.includes('Stonebrook Falls')===true;
  const recovered=fallen?[]:searchRecipients(game,tileKey)
   .map(hero=>({hero,recovered:recover(game,hero,cards[id].recovery)}));
  return {...result,fallen,recovered};
 }
 if(choice==='draw'){
  result.drawn=healingSummons().draw(game,hero,1,{random});
  if(id!=='SD024')return result;
  result.hand=resources().zones(game,hero)?.hand?.length??0;
  if(!result.drawn||result.hand>5)return {...result,recovered:0};
 }
 if(choice==='cure')return {...result,cured:S.remove(unit,'Poisoned')};
 if(choice==='decline')return result;
 if(choice==='share')return {error:'Each participating Hero must choose their own recovery.'};
 if(choice==='hope')return {error:'Resolve Hope Endures for all affected Heroes.'};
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
function searchRecipients(game,tileKey){
 const S=statuses();
 return (game.partyHeroes||[]).filter(hero=>{
  const unit=S.body(game,hero),pos=S.position(game,hero);
  return !!pos&&tileKey===pos.x+','+pos.y&&Number(unit?.hp)>0&&!S.offBoard(unit);
 });
}
function medicinalHerbsChoices(game,tileKey){
 const S=statuses();
 const options=searchRecipients(game,tileKey).flatMap(recipient=>{
  const unit=S.body(game,recipient),conditions=herbConditions.filter(condition=>S.has(unit,condition));
  if(!conditions.length)return [{recipient,condition:null}];
  if(S.has(unit,'Cursed'))return [];
  return conditions.map(condition=>({recipient,condition}));
 });
 return options.length?options:[{recipient:null,condition:null}];
}
function herbalistChoices(game,tileKey){
 const S=statuses(),heroes=searchRecipients(game,tileKey);
 const afflicted=heroes.flatMap(recipient=>herbalistConditions
  .filter(condition=>S.has(S.body(game,recipient),condition)).map(condition=>({recipient,condition})));
 if(afflicted.length){
  const removable=afflicted.filter(({recipient})=>!S.has(S.body(game,recipient),'Cursed'));
  return removable.length?removable:[{recipient:null,condition:null}];
 }
 return heroes.length?heroes.map(recipient=>({recipient,condition:null})):[{recipient:null,condition:null}];
}
function rationsOutstanding(game,pending){
 const offer=pending?.discardedRations1061;
 if(!offer)return [];
 return searchRecipients(game,pending.tileKey).filter(hero=>offer.recipients.includes(hero)&&!Object.hasOwn(offer.answers,hero));
}
function openRations(game,pending){
 pending.discardedRations1061={recipients:searchRecipients(game,pending.tileKey),answers:{}};
}
function answerRations(game,pending,hero,token,choice){
 if(pending?.kind!=='search'||!sharedRecovery(pending.card?.id)||pending.round!==Number(game.round||1)||
    !pending[tokenKey]||pending[tokenKey]!==token||!['recover','decline'].includes(choice)||!rationsOutstanding(game,pending).includes(hero))return false;
 pending.discardedRations1061.answers[hero]=choice;
 return true;
}
function shareRations(game,tileKey,answers,id=rationsId){
 const recovered=searchRecipients(game,tileKey).filter(hero=>answers[hero]==='recover')
  .map(hero=>({hero,recovered:recover(game,hero,cards[id].recovery)}));
 if(id===campsiteId)game.tiles[tileKey].noExploreRound=Number(game.round||1);
 return {cardId:id,choice:'share',recovered};
}
return {tokenKey,frightenedRefugeeId,handles,eligible,offersRecipientTreatment,treatmentRecovery,choices,selectedChoice,settle,recover,rationsId,rationsOp,sharedRecovery,campsiteBlocksExplore,rationsRecipients:searchRecipients,rationsOutstanding,openRations,answerRations,shareRations};
});
