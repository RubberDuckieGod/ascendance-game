// One optional Q004 fight. Its registered Owlbear can yield the stocked rewards.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./status-rules-33627.js'):root.ascStatusRules33627,
  ()=>node?require('./masterworks-downtime-rules-1061.js'):root.ascMasterworksDowntime1061,
  ()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascQ004OwlbearHunt1061=api;
})(globalThis,function(status,materials,enemyWorld){
 'use strict';
 const field='owlbearHunt1061',victoryField='owlbearHuntVictory1061';
 const enemyId='E028',featherId='LT089',talonId='LT090',tileId='L022';
 const clone=value=>JSON.parse(JSON.stringify(value));
 const instance=g=>String(g?.campaign?.instanceId32537||g?.campaign?.playerScaling32761?.current?.instance||'legacy');
 const scope=g=>JSON.stringify([instance(g),g?.campaign?.currentQuest,g?.campaign?.questAttempt||null,
  g?.questTransitionAuthority33626?.epoch??g?.partyResourceEpoch1058??0]);
 const record=g=>g?.[field]?.scope===scope(g)?g[field]:null;
 const victory=g=>g?.campaign?.[victoryField]?.instance===instance(g)?g.campaign[victoryField]:null;
 const revealed=tile=>tile?.id===tileId&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const uid=enemy=>enemy?.enemyUid1074||enemy?.roomEnemyId3301;
 const matches=(entry,enemy)=>entry&&uid(enemy)===entry.uid&&
  [enemy.enemyId,enemy.workbookId,enemy.id,enemy.type].includes(enemyId)&&!enemy.summoned1074&&!enemy.noXp1074&&!enemy.noLoot1074;
 const target=(g,enemy)=>matches(record(g),enemy);
 const alive=(g,entry)=>Object.values(g?.tiles||{}).some(tile=>(tile?.enemies||[]).some(enemy=>matches(entry,enemy)&&Number(enemy.hp)>0));
 const liveHero=(g,hero)=>g?.partyHeroes?.includes(hero)&&Number(status()?.body(g,hero)?.hp)>0;
 const ongoing=g=>{const c=g?.campaign;return c?.currentQuest==='Q004'&&!c.downtime&&!c.campaignEnded&&
  ((c.questStatus?.Q004??'Available')==='Available'||c.afterQuestExplore32920?.active&&c.afterQuestExplore32920.quest==='Q004')};

 function eligibility(g,hero,tileKey,{turnHero=g?.activeHero,pending=false}={}){
  if(!ongoing(g)||g.phase!=='Hero Phase')return 'The Owlbear Hunt is available during Q004.';
  const position=status()?.position(g,hero),tile=g.tiles?.[tileKey];
  if(!liveHero(g,hero)||hero!==turnHero||g.passedHeroes32521?.[hero])return 'Begin the Owlbear Hunt on your living Hero’s turn.';
  if(!position||tileKey!==`${position.x},${position.y}`||!revealed(tile)||!tile.visited)return 'Finish the First Visit to Hidden Grove before beginning the hunt.';
  if(record(g)||victory(g))return 'This Owlbear Hunt has already begun or been won.';
  if(pending)return 'Finish the current effect before beginning the Owlbear Hunt.';
  if((tile.enemies||[]).some(enemy=>Number(enemy.hp)>0))return 'Clear Hidden Grove before beginning the Owlbear Hunt.';
  return status().actionError(status().body(g,hero));
 }
 function start(g,hero,tileKey,{turnHero,pending,makeEnemy,commandId,enemyUid}={}){
  const error=eligibility(g,hero,tileKey,{turnHero,pending});if(error)return {error};
  const enemy=makeEnemy?.(enemyId);
  if(!enemy||Number(enemy.hp)!==18||!enemyUid||!commandId)return {error:'The authored Owlbear is unavailable.'};
  enemy.enemyUid1074=enemyUid;
  enemy.encounterToken=`Owlbear Hunt:${enemyUid}`;
  const entry={scope:scope(g),uid:enemyUid,tileKey,hero,commandId,stage:'hunting'};
  g[field]=entry;
  enemyWorld().placeEnemy1061(g,tileKey,enemy,{triggerCloseGuard:true});
  addLog(g,`${hero} begins the Owlbear Hunt at Hidden Grove.`);
  return {changed:true,enemyChanged1074:true,tileKey,enemyId,cost:0};
 }
 function addLog(g,message){const log=g.adventureLog??=[];log.unshift(message);log.length=Math.min(log.length,250)}
 function recordDefeat(g,enemy,hero){
  const entry=record(g);
  if(entry?.stage!=='hunting'||!matches(entry,enemy)||Number(enemy.hp)!==0)return false;
  entry.stage='defeated';entry.defeatedRound=Number(g.round||1);
  if(liveHero(g,hero))entry.defeatedBy=hero;
  return true;
 }

 function recoverLoot(g,rules,claimants,id,quantity){
  if(!quantity)return null;
  for(const hero of claimants){
   const plan=rules.planMaterial(g,hero,id,quantity);
   if(plan.error)continue;
   g.lootDeck=plan.lootDeck;
   (g.inventory??={})[hero]=plan.inventory;
   return {hero,itemId:id,quantity};
  }
  return null;
 }
 function settle(g){
  const entry=record(g);
  if(entry?.stage!=='defeated'||victory(g)||alive(g,entry))return null;
  const claimants=[...new Set([entry.defeatedBy,entry.hero,...(g.partyHeroes||[])])].filter(hero=>liveHero(g,hero));
  const rules=materials(),stock=rules?.lootStock(g)||[];
  const available=(id,limit)=>Math.min(limit,stock.reduce((total,item)=>total+rules.lootCopyCount(item,id),0));
  const featherCount=available(featherId,3);
  const feathers=recoverLoot(g,rules,claimants,featherId,featherCount);
  // Keep the existing pending Feather reward until a living Hero can take it.
  if(featherCount&&!feathers)return null;
  const talon=recoverLoot(g,rules,claimants,talonId,available(talonId,1));
  if(!feathers&&!talon)return null;
  const receipt={instance:instance(g),uid:entry.uid,tileKey:entry.tileKey,hero:feathers?.hero??talon.hero,
   round:entry.defeatedRound,itemId:featherId,quantity:feathers?.quantity??0,...(talon?{talon}:{})};
  g.campaign[victoryField]=receipt;
  entry.stage='won';
  if(feathers)addLog(g,`${feathers.hero} recovered ${feathers.quantity} Owlbear Feather${feathers.quantity===1?'':'s'} from the Hidden Grove hunt.`);
  if(talon)addLog(g,`${talon.hero} recovered 1 Owlbear Talon from the Hidden Grove hunt.`);
  return receipt;
 }

 function phaseProof(before,after){
  const prior=record(before),claim=after?.[field];
  if(prior?.stage!=='hunting'||claim?.stage!=='defeated'||claim.scope!==prior.scope||
     claim.uid!==prior.uid||claim.tileKey!==prior.tileKey||claim.hero!==prior.hero||claim.commandId!==prior.commandId||
     claim.defeatedRound!==Number(before.round||1)||!alive(before,prior)||alive(after,prior))return null;
  return {...prior,stage:'defeated',defeatedRound:claim.defeatedRound,
   ...(before.partyHeroes?.includes(claim.defeatedBy)?{defeatedBy:claim.defeatedBy}:{})};
 }
 function phaseError(before,after){
  const prior=record(before);
  return prior?.stage==='hunting'&&scope(before)===scope(after)&&!alive(after,prior)&&!phaseProof(before,after)?
   'The Owlbear Hunt needs the actual defeated Enemy before the round can settle.':null;
 }
 function preserve(before,after,{freshAttempt=false,phaseResult=false}={}){
  const sameCampaign=before&&instance(before)===instance(after),prior=sameCampaign?victory(before):null;
  if(prior)after.campaign[victoryField]=clone(prior);else if(after.campaign)delete after.campaign[victoryField];
  const sameAttempt=sameCampaign&&!freshAttempt&&scope(before)===scope(after);
  const entry=sameAttempt&&(phaseResult&&phaseProof(before,after)||record(before));
  if(entry)after[field]=clone(entry);else delete after[field];
 }
 function clearSeed(game){delete game[field];if(game.campaign)delete game.campaign[victoryField]}
 return {field,victoryField,record,victory,target,eligibility,start,recordDefeat,settle,phaseError,preserve,clearSeed};
});
