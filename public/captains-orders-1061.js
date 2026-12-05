/* The Goblin Lookout has one named Quest Item, reserved with its actual Captain. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./masterworks-downtime-rules-1061.js'):root.ascMasterworksDowntime1061);
 if(node)module.exports=api;else root.ascCaptainsOrders1061=api;
})(globalThis,materials=>{
 'use strict';
 const itemId='LT122',sourceField='captainsOrdersSource1061',receiptField='captainsOrders1061';
 const id=item=>typeof item==='string'?item:item?.id;
 const copy=value=>JSON.parse(JSON.stringify(value));
 const instance=g=>String(g?.campaign?.instanceId32537||g?.campaign?.playerScaling32761?.current?.instance||'legacy');
 const scope=g=>JSON.stringify([instance(g),g?.campaign?.currentQuest,g?.campaign?.questAttempt??null,
  g?.questTransitionAuthority33626?.epoch??g?.partyResourceEpoch1058??0]);
 const record=g=>g?.[sourceField]?.scope===scope(g)?g[sourceField]:null;
 const receipt=g=>g?.campaign?.[receiptField]?.instance===instance(g)?g.campaign[receiptField]:null;
 const uid=enemy=>enemy?.enemyUid1074||enemy?.roomEnemyId3301;
 const printedCaptain=en=>[en?.workbookId,en?.enemyId,en?.cardId,en?.id].includes('E006')&&
  !en.encounterToken&&!en.summoned1074&&!en.noLoot1074;
 const target=(g,enemy)=>!!uid(enemy)&&record(g)?.uid===uid(enemy)&&printedCaptain(enemy);
 const onBoard=(g,entry)=>Object.values(g?.tiles||{}).flatMap(tile=>tile?.enemies||[]).find(enemy=>
  uid(enemy)===entry.uid&&printedCaptain(enemy)&&Number(enemy.hp)>0);
 const onLookout=(g,tileKey)=>{const t=g?.tiles?.[tileKey];return t?.id==='L006'&&t.revealed!==false&&!t.unrevealed&&!t.faceDown};
 function active(g){
  const c=g?.campaign;
  return c?.currentQuest==='Q001'&&c.activeEvent==='WE001'&&(c.questStatus?.Q001||'Available')==='Available'&&
   !c.downtime&&!c.campaignEnded&&c.q001&&!c.q001.resolved;
 }
 function outsideStock(g){
  const stash=g.campaign?.partyStash1061?.items;
  return [g.partyQuestItems,g.lootDiscard,...Object.values(g.inventory||{}),
   Array.isArray(stash)?stash.map(entry=>entry?.item):[]].some(rows=>Array.isArray(rows)&&rows.some(item=>id(item)===itemId));
 }
 function provision(g){
  if(receipt(g)||outsideStock(g)||g.craftedSpecials?.some(row=>row?.recipeId==='CR174'))return null;
  const deck=(g.lootDeck||[]).filter(item=>id(item)===itemId);
  if(!deck.length)return 'reserved';
  const stock=materials()?.lootStock(g)||[];
  return deck.length===1&&stock.reduce((n,item)=>n+materials().lootCopyCount(item,itemId),0)===1?'deck':null;
 }
 function reveal(g,tileKey,{makeEnemy,enemyUid}={}){
  if(!active(g)||!onLookout(g,tileKey)||g.campaign.q001.captainSpawned||record(g)||!enemyUid)return false;
  const captain=makeEnemy?.('E006'),scout=makeEnemy?.('E004');
  if(!(Number(captain?.hp)>0)||!(Number(scout?.hp)>0))return false;
  Object.assign(captain,{type:'Captain',workbookId:'E006',enemyUid1074:enemyUid,roomEnemyId3301:enemyUid});
  Object.assign(scout,{type:'Scout',workbookId:'E004'});
  const q=g.campaign.q001;
  (g.tiles[tileKey].enemies??=[]).push(captain,scout);
  q.lookoutRevealed=q.captainSpawned=true;
  g[sourceField]={scope:scope(g),uid:enemyUid,tileKey,stage:'alive',stock:provision(g)};
  return true;
 }
 function recordDefeat(g,enemy,{hpBefore,actor,eventId}={}){
  const source=record(g);
  if(!active(g)||source?.stage!=='alive'||!target(g,enemy)||!(Number(hpBefore)>0)||Number(enemy.hp)!==0)return false;
  source.stage='defeated';
  source.defeat={round:Number(g.round||1),hpBefore:Number(hpBefore),hpAfter:0,
   ...(g.partyHeroes?.includes(actor)?{actor}:{}),...(typeof eventId==='string'&&eventId?{eventId}:{})};
  return true;
 }
 function settle(g){
  const source=record(g),c=g?.campaign;
  if(source?.stage!=='defeated'||!source.stock||receipt(g)||!onLookout(g,source.tileKey)||onBoard(g,source)||outsideStock(g))return null;
  if(source.stock==='deck'){
   const rules=materials(),stock=rules?.lootStock(g)||[];
   if(stock.reduce((n,item)=>n+rules.lootCopyCount(item,itemId),0)!==1)return null;
   g.lootDeck=rules.takeLootCopies(stock,itemId,1);
  }else if(g.lootDeck?.some(item=>id(item)===itemId))return null;
  (g.partyQuestItems??=[]).push(itemId);
  const earned=c[receiptField]={instance:instance(g),quest:'Q001',location:'L006',itemId,uid:source.uid,...source.defeat};
  source.stage='awarded';delete source.stock;
  const log=g.adventureLog??=[];log.unshift('Q001 QUEST ITEM: the Lookout Captain is defeated — gain LT122 Captain’s Orders.');
  log.length=Math.min(1000,log.length);
  return earned;
 }
 function phaseProof(before,after){
  const prior=record(before),claim=record(after),defeat=claim?.defeat;
  if(prior?.stage!=='alive'||claim?.stage!=='defeated'||claim.scope!==prior.scope||claim.uid!==prior.uid||
     claim.tileKey!==prior.tileKey||!onLookout(after,prior.tileKey)||!onBoard(before,prior)||onBoard(after,prior)||
     defeat?.round!==Number(before.round||1)||!(Number(defeat.hpBefore)>0)||defeat.hpAfter!==0)return null;
  return {...prior,stage:'defeated',defeat:{round:defeat.round,hpBefore:defeat.hpBefore,hpAfter:0,
   ...(before.partyHeroes?.includes(defeat.actor)?{actor:defeat.actor}:{})}};
 }
 function constrain(before,next){
  const exact=(old,rows)=>{
   const prior=Array.isArray(old)?old:[],incoming=Array.isArray(rows)?rows:[];
   if(!prior.some(item=>id(item)===itemId)&&!incoming.some(item=>id(item)===itemId))return rows;
   const rest=incoming.filter(item=>id(item)!==itemId);
   for(const [index,item] of prior.entries())if(id(item)===itemId)rest.splice(index,0,copy(item));
   return rest;
  };
  for(const field of ['partyQuestItems','lootDeck','lootDiscard']){
   const result=exact(before[field],next[field]);if(result!==undefined)next[field]=result;
  }
  for(const hero of new Set([...Object.keys(before.inventory||{}),...Object.keys(next.inventory||{})])){
   const rows=exact(before.inventory?.[hero],next.inventory?.[hero]);if(rows!==undefined)(next.inventory??={})[hero]=rows;
  }
 }
 function preserve(before,after,{freshAttempt=false,phaseResult=false}={}){
  const sameCampaign=instance(before)===instance(after),earned=sameCampaign&&receipt(before);
  if(earned)after.campaign[receiptField]=copy(earned);else if(after.campaign)delete after.campaign[receiptField];
  const entry=sameCampaign&&!freshAttempt&&scope(before)===scope(after)&&(phaseResult&&phaseProof(before,after)||record(before));
  if(entry){
   after[sourceField]=copy(entry);
   if(after.campaign.q001){after.campaign.q001.lookoutRevealed=true;after.campaign.q001.captainSpawned=true}
  }else delete after[sourceField];
  if(sameCampaign)constrain(before,after);
 }
 function clearSeed(g){
  delete g[sourceField];if(g.campaign)delete g.campaign[receiptField];
  constrain({},g);
 }
 return {itemId,sourceField,receiptField,record,receipt,active,target,reveal,recordDefeat,settle,phaseProof,preserve,constrain,clearSeed};
});
