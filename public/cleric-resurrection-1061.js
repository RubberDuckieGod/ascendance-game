/* Restore the current fallen Hero through a paid, named Cleric service. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const load=(path,global)=>node?require(path):root[global];
 const Status=()=>load('./status-rules-33627.js','ascStatusRules33627');
 const Stash=()=>load('./party-stash-rules-1061.js','ascPartyStash1061');
 const Transition=()=>load('./quest-transition-rules-33626.js','ascQuestTransitionRules33626');
 const Visit=()=>load('./first-visit-rules-v1061.js','ascFirstVisit1061');
 const Merchant=()=>load('./merchant-terrain-rules-33627.js','ascMerchantTerrainRules33627');
 const Heroes=()=>load('./hero-reference-33628.js','ascHeroStats33628');
 const op='CLERIC_RESURRECTION_1061',type='ClericResurrection',field='clericResurrection1061';
 const services=Object.freeze({downtime:'downtime',temple:'L067'});
 const templeQuests=new Set(['Q014','Q015','Q016','Q022']);
 const goldPerLevel=50;
 const clone=value=>JSON.parse(JSON.stringify(value));
 const key=value=>JSON.stringify(value);
 const body=(game,hero)=>Status().body(game,hero);
 const party=game=>Array.isArray(game?.partyHeroes)?game.partyHeroes:[];
 const living=(game,hero)=>Number(body(game,hero)?.hp)>0&&!Status().offBoard(body(game,hero));
 const invalid='Choose a current Cleric resurrection offer for this party.';

 function service(game,actor,serviceId){
  const campaign=game?.campaign,seat=body(game,actor);
  if(!campaign?.instanceId32537||campaign.campaignEnded||!party(game).includes(actor)||!seat)return null;
  if(serviceId===services.downtime){
   if(campaign.downtime!==true||campaign.afterQuestExplore32920?.active||
      !living(game,actor)&&party(game).some(hero=>living(game,hero)))return null;
   return {serviceId,serviceName:'Downtime Cleric',locationKey:null,attempt:Transition().closedAttempt(game)};
  }
  const quest=campaign.currentQuest,aftermath=campaign.afterQuestExplore32920;
  const completedQ022=quest==='Q022'&&campaign.questStatus?.Q022==='Completed'&&aftermath?.active===true&&aftermath.quest===quest;
  if(serviceId!==services.temple||campaign.downtime||!living(game,actor)||game.phase!=='Hero Phase'||!templeQuests.has(quest)||
     !completedQ022&&(aftermath?.active||!Transition().available(game,quest)))return null;
  if(quest==='Q022'&&!(campaign.genericQuest?.id===quest&&campaign.genericQuest.flags?.saved?.L067===true||
     completedQ022&&campaign.c2SavedDistricts?.['Temple Square']===true))return null;
  const turn=game.roomAuthority3300;
  if(turn?turn.turnHero!==actor||turn.resolving:game.activeHero!==actor)return null;
  const position=Status().position(game,actor),locationKey=`${position?.x},${position?.y}`,tile=game.tiles?.[locationKey];
  if(tile?.id!==serviceId||tile.revealed===false||tile.unrevealed||tile.faceDown||
     campaign.tradeDisabled===true||campaign.commercePermitted===false||tile.tradingPermitted===false||
     tile.tradeDisabled===true||tile.commercePermitted===false||!Visit().serviceAvailable(game,{id:serviceId,key:locationKey,hero:actor})||
     Visit().blocking(game,actor))return null;
  const prior=campaign.lastQuestOutcome;
  const completionDay=completedQ022&&prior?.quest===quest&&prior.outcome==='Completed'&&prior.day===campaign.day-1?prior.day:null;
  return {serviceId,serviceName:'Temple Square Cleric',locationKey,position:{x:position.x,y:position.y},completionDay};
 }

 function pendingReceipt(game,hero,fate,instance,ledger,visit){
  const campaign=game.campaign;
  if(visit.serviceId===services.downtime){
   if(!visit.attempt)return null;
   const {row,ordinal}=visit.attempt;
   const afterVictory=row.outcome==='Completed'&&campaign.currentQuest===row.quest&&campaign.activeEvent===row.event&&campaign.day===row.day+1;
   if(fate.quest!==row.quest||fate.day!==row.day&&!(afterVictory&&fate.day===campaign.day))return null;
   return key([row.event,row.quest,row.day,ordinal]);
  }
  if(fate.quest!==campaign.currentQuest||fate.day!==campaign.day&&fate.day!==visit.completionDay)return null;
  const ordinal=1+Object.values(ledger.receipts).filter(row=>row.hero===hero&&row.heroInstance===instance).length;
  return `cleric-active:${key([campaign.activeEvent,campaign.currentQuest,campaign.day,
   game.questTransitionAuthority33626?.epoch??0,hero,instance,ordinal])}`;
 }

 function candidates(game,actor,{serviceId}={}){
  const visit=service(game,actor,serviceId),ledger=Stash().snapshot(game);
  if(!visit||!ledger)return [];
  const campaign=game.campaign,turn=game.roomAuthority3300;
  const restored=campaign[field]?.campaignId===ledger.campaignId?campaign[field].receipts:{};
  const last=campaign.lastQuestOutcome;
  const timing=serviceId===services.downtime?[last?.quest,last?.event,last?.day,last?.outcome,visit.attempt?.ordinal??null]:
   [game.round,turn?.activationSeq??Status().activationToken(game,actor)];
  const scope=[ledger.campaignId,campaign.activeEvent,campaign.currentQuest,campaign.day,
   game.questTransitionAuthority33626?.epoch??0,timing];
  return party(game).flatMap(hero=>{
   const fate=campaign.heroFates?.[hero],unit=body(game,hero),instance=ledger.heroInstances[hero]??1;
   if(fate?.status!=='Lost'||unit?.hp!==0||Status().offBoard(unit)||!Number.isSafeInteger(instance)||instance<1)return [];
   const settled=Transition().currentDeathReceipt(ledger,hero,fate);
   if(fate.deathReceiptId!=null&&!settled)return [];
   const deathReceiptId=settled?.deathReceiptId??pendingReceipt(game,hero,fate,instance,ledger,visit);
   if(!deathReceiptId)return [];
   const deathReceiptKey=key([ledger.campaignId,hero,instance,deathReceiptId]);
   if(restored?.[deathReceiptKey]||ledger.replacements[deathReceiptKey]||!settled&&ledger.receipts[deathReceiptKey])return [];
   const level=game.levels?.[hero],xp=game.xp?.[hero];
   if(!Number.isSafeInteger(level)||!Object.hasOwn(Heroes()?.table?.[hero]??{},level)||!Number.isSafeInteger(xp)||xp<0||
      settled?.level!=null&&settled.level!==level||settled?.xp!=null&&settled.xp!==xp)return [];
   const price=goldPerLevel*level;
   const id=key([scope,actor,serviceId,visit.locationKey,deathReceiptKey,level,xp]);
   const row={id,hero,serviceId,serviceName:visit.serviceName,locationKey:visit.locationKey,level,xp,price,
    affordable:Number.isSafeInteger(game.gold)&&game.gold>=price};
   return [{row,settled,deathReceiptId,deathReceiptKey,position:visit.position}];
  });
 }

 function offers(game,actor,choice){return candidates(game,actor,choice).map(entry=>entry.row)}

 function resurrect(game,actor,{serviceId,offerId}={}, {commandId}={}){
  if(typeof commandId!=='string'||!commandId||commandId.length>200||typeof offerId!=='string')return {error:invalid};
  const old=game?.campaign?.[field];
  const prior=old?.campaignId===game?.campaign?.instanceId32537&&
   Object.values(old?.receipts??{}).find(receipt=>receipt.commandId===commandId);
  if(prior)return prior.actor===actor&&prior.offerId===offerId&&prior.result.serviceId===serviceId?
   {...clone(prior.result),duplicate:true}:{error:'That command already belongs to another resurrection.'};
  const selected=candidates(game,actor,{serviceId}).find(entry=>entry.row.id===offerId);
  if(!selected)return {error:invalid};
  const {row,settled,deathReceiptId,deathReceiptKey,position}=selected,{hero,level,xp,price}=row;
  if(!row.affordable)return {error:`Cleric resurrection costs ${price} Party Gold.`};
  const trial=clone(game),campaign=trial.campaign,target=body(trial,hero);
  if(!settled){
   const recovery=Stash().recover(trial,hero,{deathReceiptId,defeatResolved:true,definition:(kind,id)=>Merchant().definition(id,kind)});
   if(recovery.error||recovery.duplicate||recovery.receipt?.key!==deathReceiptKey)return {error:recovery.error||invalid};
  }
  const health=Status().maxHp(trial,hero);
  if(!Number.isSafeInteger(health)||health<=0)return {error:'The Hero’s maximum Health is unavailable.'};
  target.hp=health;
  target.actions=0;
  if(Object.hasOwn(target,'attackOnlyActions'))target.attackOnlyActions=0;
  if(position)Object.assign(Status().position(trial,hero),position);
  campaign.heroFates[hero]={status:'Active',quest:campaign.currentQuest,day:campaign.day};
  trial.gold-=price;
  const result={hero,serviceId,locationKey:row.locationKey,goldSpent:price,level,xp,health,deathReceiptKey};
  const scope=campaign.instanceId32537;
  if(campaign[field]?.campaignId!==scope)campaign[field]={campaignId:scope,receipts:{}};
  campaign[field].receipts[deathReceiptKey]={commandId,actor,offerId,result};
  const log=(trial.adventureLog??=[]);
  log.unshift(`${row.serviceName} restores ${hero} for ${price} Party Gold.`);
  Object.assign(game,trial);
  if(!Object.hasOwn(trial,'equippedInstances1061'))delete game.equippedInstances1061;
  return clone(result);
 }

 function preserve(before,next,{freshCampaign=false}={}){
  if(!next?.campaign)return;
  const prior=before?.campaign?.[field];
  if(!freshCampaign&&prior?.campaignId&&prior.campaignId===next.campaign.instanceId32537)next.campaign[field]=clone(prior);
  else delete next.campaign[field];
 }

 function hasReceipt(game){
  const campaign=game?.campaign,record=campaign?.[field];
  if(!record?.campaignId||record.campaignId!==campaign.instanceId32537)return false;
  const ledger=Stash().snapshot(game);
  return Object.entries(record.receipts??{}).some(([deathKey,receipt])=>{
   const death=ledger?.receipts?.[deathKey];
   return death?.key===deathKey&&typeof receipt?.commandId==='string'&&receipt.result?.deathReceiptKey===deathKey&&
    receipt.result.hero===death.hero;
  });
 }

 const api={op,type,field,services,goldPerLevel,offers,resurrect,preserve,hasReceipt};
 if(node)module.exports=api;else root.ascClericResurrection1061=api;
})(globalThis);
