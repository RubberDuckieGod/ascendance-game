/* EQ108 Cloak of Vanishing — concealment and one optional connected Move. */
(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const load=(path,global)=>node?require(path):root[global];
 const W=()=>load('./enemy-world-v1074.js','ascEnemyWorld1074');
 const H=()=>load('./healing-summons-rules-33627.js','ascHealingSummonsRules33627');
 const Q=()=>load('./quick-strike-rules-1061.js','ascQuickStrike1061');
 const I=()=>load('./equipment-instances-1061.js','ascEquipmentInstances1061');
 const field='cloakVanish1061';
 const label='Cloak of Vanishing — Vanish';
 const equipment='EQ108';
 function copyId(game,hero){
  const accessories=game.equipped?.[hero]?.Accessory;
  const index=Array.isArray(accessories)?accessories.indexOf(equipment):-1;
  return index<0?null:I().equippedAt(game,hero,'Accessory',index)?.instanceId??equipment;
 }
 function encounter(game,enemy){
  const token=Object.hasOwn(enemy,'roomDivineResolveEncounter1061')?enemy.roomDivineResolveEncounter1061:enemy.encounterToken;
  return H().divineResolveEncounter(game,{encounterToken:token||game.activeEncounter320?.token});
 }
 function spent(game,hero,enemy){
  const c=game?.campaign,state=game?.[field],unit=W().S.body(game,hero);
  if(!enemy||!c)return false;
  const legacy=game.activeEncounter320?.token||`${c.currentQuest}:${c.day??0}:${c.questAttempt??c.attempt??0}`;
  return unit?.equipmentLoot33612?.['eq108:enc']===legacy||
   state?.scope===W().scope(game)&&state.uses?.[hero]?.includes(encounter(game,enemy));
 }
 function offer(game,hero,enemy,before,after){
  const S=W().S,unit=S.body(game,hero),copy=copyId(game,hero);
  if(!copy||!enemy||!H().alive(game,hero)||S.offBoard(unit)||game.campaign?.downtime||game.campaign?.campaignEnded||
    !Number.isInteger(before)||!Number.isInteger(after)||before<=after||after<=0||unit.hp!==after||spent(game,hero,enemy))return null;
  const scope=W().scope(game),enc=encounter(game,enemy),key=W().key(S.position(game,hero));
  if(!enc||!game.tiles?.[key])return null;
  return {hero,copy,scope,enc,key,round:game.round,after};
 }
 function begin(game,hero,enemy,before,after){
  const pending=offer(game,hero,enemy,before,after);
  if(!pending)return null;
  const S=W().S,unit=S.body(game,hero);
  if(game[field]?.scope!==pending.scope)game[field]={scope:pending.scope,uses:{}};
  (game[field].uses[hero]??=[]).push(pending.enc);
  if(!S.has(unit,'Hidden')){
   (unit.conditions??=[]).push('Hidden');
   S.recordApplication(unit,'Hidden',{round:game.round,source:'equipment:EQ108',sourceHero:hero});
  }
  return pending;
 }
 function moves(game,pending){
  const {hero,scope,enc,copy,key,round,after}=pending,S=W().S,unit=S.body(game,hero),state=game[field];
  if(pending.answered||state?.scope!==scope||W().scope(game)!==scope||!state.uses[hero]?.includes(enc)||
    game.round!==round||!H().alive(game,hero)||unit.hp!==after||W().key(S.position(game,hero))!==key||copyId(game,hero)!==copy)return [];
  return Q().connectedMoves(game,hero,key,{allowEngagementExceptions:true});
 }
 function options(game,pending){
  const offered=[{id:'stay',label:'Stay here',tileKey:null,choices:{}}];
  for(const move of moves(game,pending)){
   const entry=Q().entryOptions(game,pending.hero,move.tileKey);
   for(const fog of entry.fog?['Hidden','Armor']:[null])for(const wild of entry.wildGrowth?[false,true]:[false]){
    const suffix=[...(fog?[fog==='Hidden'?'Gain Hidden':'Gain 1 Armor']:[]),...(entry.wildGrowth?[wild?'Grant Regenerating':'Decline Wild Growth']:[])];
    const id=[move.tileKey,fog,...(entry.wildGrowth?[wild?'grow':'decline']:[])].filter(Boolean).join('|');
    offered.push({id,label:[move.name,...suffix].join(' · '),tileKey:move.tileKey,choices:{...(fog?{fog}:{}),...(wild?{wildGrowth:true}:{})}});
   }
  }
  return offered;
 }
 function decide(game,pending,tileKey,choices,context){
  const candidate=moves(game,pending).find(move=>move.tileKey===tileKey);
  if(!candidate)return {error:'Choose a current connected revealed Location for Vanish.'};
  const result=Q().performFreeMove(game,pending.hero,candidate,choices,context);
  if(!result.error)pending.answered=true;
  return result;
 }
 function poisonedEncounter(game,hero){
  const token=game.activeEncounter320?.token,S=W().S;
  if(typeof token!=='string'||!token||!copyId(game,hero)||!S.has(S.body(game,hero),'Poisoned'))return null;
  return Object.values(game.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>enemy.hp>0&&enemy.encounterToken===token))?token:null;
 }
 function blockedPoisonedVanish(game,hero,status,before,after,log){
  if(status!=='Poisoned')return null;
  const world=W(),S=world.S,unit=S.body(game,hero);
  if(!S.movementError(unit)&&!world.movementEnded(game,hero)&&!S.has(unit,'Suppressed'))return null;
  const token=poisonedEncounter(game,hero);
  const witness=token&&begin(game,hero,{encounterToken:token},before,after);
  if(witness)log?.(label+': '+hero+' gains Hidden after Poisoned damage.');
  return witness||null;
 }
 function preserve(before,next,{freshAttempt=false,phaseResult=false}={}){
  const old=before?.[field];
  if(!freshAttempt&&phaseResult)return;
  if(!freshAttempt&&old?.scope===W().scope(next))next[field]=JSON.parse(JSON.stringify(old));
  else delete next[field];
 }
 const api={field,label,copyId,encounter,spent,offer,begin,moves,options,decide,poisonedEncounter,blockedPoisonedVanish,preserve};
 if(node)module.exports=api;else root.ascCloakVanish1061=api;
})(globalThis);
