// H004-019 — Arcane Ward, Ascendance Hero Deck Cards row 82.
(function(root,factory){
 const dependency=(file,name)=>()=>typeof module==='object'&&module.exports?require(file):root[name];
 const api=factory(dependency('./status-rules-33627.js','ascStatusRules33627'),
  dependency('./enemy-world-v1074.js','ascEnemyWorld1074'),dependency('./healing-summons-rules-33627.js','ascHealingSummonsRules33627'));
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ascArcaneWard1061=api;
})(globalThis,(status,world,healing)=>{
 'use strict';
 const field='arcaneWard3259',marker='arcaneWard32527',hero='Vaelis',cardId='H004-019',op='PLACE_ARCANE_WARD_1061';
 const visible=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const stateScope=g=>JSON.stringify([g?.campaign?.instanceId32537??null,g?.campaign?.activeEvent??null,
  g?.campaign?.currentQuest||g?.scenario||null,g?.questTransitionAuthority33626?.epoch??g?.campaign?.questAttempt??0]);
 const clone=value=>JSON.parse(JSON.stringify(value));
 function sameBoard(g,ward){
  const tile=g?.tiles?.[ward?.locationKey];
  return visible(tile)&&tile.id===ward.locationId;
 }
 function active(g){
  const ward=g?.[field];
  return typeof ward?.id==='string'&&!!ward.id&&ward.owner===hero&&ward.scope===stateScope(g)&&sameBoard(g,ward)&&
   Number.isSafeInteger(ward.triggers)&&ward.triggers>=0&&ward.triggers<3&&
   (ward.roundTriggered===null||Number.isSafeInteger(ward.roundTriggered)&&ward.roundTriggered>0&&ward.roundTriggered<=Number(g.round))?ward:null;
 }
 function sync(g,ward){
  if(!g)return;
  for(const tile of Object.values(g.tiles||{}))if(tile)delete tile[marker];
  if(!ward||ward.scope!==stateScope(g)||!sameBoard(g,ward)){delete g[field];return;}
  g[field]=clone(ward);
  g.tiles[ward.locationKey][marker]=clone(ward);
 }
 function restore(g){
  if(!g)return null;
  let ward=active(g);
  if(!ward&&!Object.hasOwn(g[field]||{},'id')&&g.partyHeroes?.includes(hero)&&!g.campaign?.downtime){
   const row=g[field];
   const entries=Object.entries(g.tiles||{}).filter(([,tile])=>visible(tile)&&tile[marker]);
   const locationKey=row?.locationKey??(entries.length===1?entries[0][0]:null);
   const tile=g.tiles?.[locationKey],legacy=row||tile?.[marker];
   const triggers=Number(legacy?.triggers);
   const last=Number(legacy?.roundTriggered||0);
   if(visible(tile)&&Number.isSafeInteger(triggers)&&triggers>=0&&triggers<3&&Number.isSafeInteger(last)&&last>=0&&last<=Number(g.round))
    ward={id:'legacy:'+locationKey,owner:hero,scope:stateScope(g),locationKey,locationId:tile.id,triggers,roundTriggered:last||null};
  }
  sync(g,ward);return active(g);
 }
 function preserve(before,next,{freshAttempt=false}={}){
  const ward=!freshAttempt&&active(before);
  sync(next,ward);
 }
 const locations=g=>Object.entries(g?.tiles||{}).filter(([,tile])=>visible(tile)).map(([key,tile])=>({key,name:tile.name||tile.id}));
 function writeLog(g,message,context){
  if(context.log)context.log(message);
  else {const history=g.adventureLog??=[];history.unshift(message);history.length=Math.min(history.length,250);}
 }
 function priceArcaneAction(g,body,{free,encounterToken,printedCost=2}={}){
  const archmage=status().wearWeapon(g,hero,'EQ067')&&body.archmageStaffRound32612!==g.round;
  if(free)return {cost:0,archmage};
  const base=Math.max(1,printedCost-Math.max(0,Number(body.nextCardDiscount)||0));
  if(archmage)return {cost:base-1,archmage};
  const enemies=world().all(g),encounter=g.activeEncounter320,weapon=g.equipped?.[hero]?.Weapon;
  const quest=g.campaign?.currentQuest||g.scenario;
  const token=encounterToken||
   (encounter?.token&&enemies.some(({en})=>en.encounterToken===encounter.token)?encounter.token:null)||
   (weapon==='EQ061'&&!encounter&&quest&&enemies.length?'QUEST:'+quest:null);
  if(token&&status().wearWeapon(g,hero,weapon)){
   const store=g.enemyRules1074;
   if(weapon==='EQ061'&&body.apprenticeStaffUsedEncounter32611!==token&&store?.runicApprenticeCasts1061?.[hero]?.encounter!==token)
    return {cost:base-1,staff:token};
   if(weapon==='EQ074'&&body.wandTimeEncounter32612!==token&&store?.runicWandCasts1061?.[hero]?.encounter!==token)
    return {cost:0,wand:token};
  }
  return {cost:base};
 }
 function actionCost(g){
  const body=status().body(g,hero);
  return body?priceArcaneAction(g,body).cost:2;
 }
 function place(g,actor,{tileKey,cardUid}={},context={}){
  const S=status(),body=S.body(g,hero),actions=Number(body?.actions||0);
  const ownTurn=context.turnHero??g?.roomAuthority3300?.turnHero??g?.activeHero;
  if(actor!==hero||!g?.partyHeroes?.includes(hero)||g.phase!=='Hero Phase'||g.campaign?.downtime||g.campaign?.campaignEnded||
     ownTurn!==hero||g.passedHeroes32521?.[hero]||!(Number(body?.hp)>0))return {error:'Place Arcane Ward during Vaelis’s living Hero turn.'};
  const statusError=S.actionError(body);
  if(statusError)return {error:statusError};
  if(context.pending||healing().hasPending(g,hero))return {error:'Resolve the current effect before placing Arcane Ward.'};
  const tile=g.tiles?.[tileKey];
  if(typeof tileKey!=='string'||!visible(tile))return {error:'Choose a revealed Location for Arcane Ward.'};
  const copies=Array.isArray(body.hand)&&typeof cardUid==='string'&&cardUid?(body.hand.filter(card=>card.uid===cardUid)):[];
  const card=copies.length===1?copies[0]:null;
  if(card?.id!==cardId||card.cost!==2||card.speed!=='Action')return {error:'Vaelis must hold the exact printed Arcane Ward card.'};
  const {cost,staff,wand,archmage}=priceArcaneAction(g,body,context);
  if(cost&&actions-Number(body.attackOnlyActions||0)<cost)return {error:`Arcane Ward requires ${cost} general Action${cost===1?'':'s'}.`};
  if(typeof context.commandId!=='string'||!context.commandId)return {error:'Arcane Ward requires a placement identifier.'};
  const replaced=!!active(g);
  const ward={id:context.commandId,owner:hero,scope:stateScope(g),locationKey:tileKey,locationId:tile.id,triggers:0,roundTriggered:null};
  body.actions=actions-cost;
  if(!context.free){body.nextCardDiscount=0;body.leylineDiscount32517=false;}
  if(staff)body.apprenticeStaffUsedEncounter32611=staff;
  if(wand)body.wandTimeEncounter32612=wand;
  if(archmage)body.archmageStaffRound32612=g.round;
  (body.discard??=[]).push(body.hand.splice(body.hand.indexOf(card),1)[0]);
  sync(g,ward);
  writeLog(g,`Arcane Ward: ${tile.name||tile.id} becomes Arcane. The first Enemy entering each Round suffers 2 damage.`,context);
  return {cost,ward:clone(ward),replaced};
 }
 function ready(g,fromKey,toKey,round=g.round){
  const ward=active(g);
  return !!ward&&fromKey!==toKey&&ward.locationKey===toKey&&Number(ward.roundTriggered||0)<round&&
   Number.isSafeInteger(round)&&round>0&&(round===g.round||round+1===g.round)&&!g.campaign?.downtime&&!g.campaign?.campaignEnded;
 }
 const damageEventId=(wardId,round,enemyId)=>`arcane-ward:${wardId}:${round}:${enemyId}`;
 function enter(g,enemy,fromKey,toKey,context={}){
  const round=context.entryRound??g.round;
  if(!ready(g,fromKey,toKey,round)||!(Number(enemy?.hp)>0)||!g.tiles[toKey].enemies?.includes(enemy))return null;
  const W=world(),ward=active(g),beforeHp=Number(enemy.hp);
  const enemyId=enemy.roomEnemyId3301||W.uid(g,enemy);
  const next={...ward,triggers:ward.triggers+1,roundTriggered:round};
  sync(g,next.triggers===3?null:next);
  const attack={attackerId:hero,attackerKind:'hero',isAttack:false,weaponAttack:false,sourceId:cardId,
   ...(context.sunderingBlow===true?{eventId:damageEventId(ward.id,round,enemyId)}:{})};
  const result=W.damageEnemy(g,enemy,2,attack,{...context,vampiricLongsword:false,deepWounds:false});
  const afterHp=Number(enemy.hp),killed=beforeHp>0&&afterHp===0,credited=killed&&!enemy._killOwner32521;
  let vampiricDefeat1061;
  if(credited){
   enemy._killOwner32521=enemy._heroKillCredited32519=hero;
   const kills=g.heroKills3259??={};kills[hero]=Number(kills[hero]||0)+1;
   // Arcane Ward awards defeat credit to Vaelis when its own damage defeats the Enemy.
   const proof=W.vampiricLongswordDefeatCredit(g,hero,context);
   if(proof)vampiricDefeat1061={wardId:ward.id,enemyId,hero,...proof};
  }
  if(killed){
   const current=W.find(g,enemy);
   if(current)current.t.enemies=current.t.enemies.filter(other=>other!==enemy);
  }
  writeLog(g,`Arcane Ward: ${enemy.name} enters ${g.tiles[toKey].name} and suffers ${result.damage} damage (${next.triggers}/3).`,context);
  if(next.triggers===3)writeLog(g,'Arcane Ward: third trigger resolved; token removed.',context);
  return {ward:next.triggers===3?null:clone(next),wardId:ward.id,hero,tileKey:toKey,round,
   enemyId,beforeHp,afterHp,damage:result.damage,credited,killed,...(vampiricDefeat1061?{vampiricDefeat1061}:{}),
   ...(result.sunderingBlow?{sunderingBlow:result.sunderingBlow}:{})};
 }
 // Q058 Crisis waves arrive at an unresolved Site after the Enemy Phase. Setup figures have no wave source.
 function q058CrisisArrivals(g){
  const W=world(),receipt=W.q058CrisisReceipt(g),wave=receipt?.wave;
  if(g.campaign?.currentQuest!=='Q058'||!wave||![2,4,6].includes(receipt.crisis))return null;
  const tile=g.tiles?.[wave.tileKey];
  if(!visible(tile)||tile.id!==wave.loc)return null;
  const enemies=(tile.enemies||[]).filter(enemy=>enemy.summonSource1074===`Q058:Crisis:${receipt.crisis}`);
  if(enemies.length!==wave.enemyIds.length||enemies.some((enemy,index)=>W.enemyId(enemy)!==wave.enemyIds[index]))return null;
  return {round:receipt.round,tileKey:wave.tileKey,enemies};
 }
 function enterQ058CrisisWave(g,context={}){
  const arrivals=q058CrisisArrivals(g);
  return arrivals?.enemies.length?enter(g,arrivals.enemies[0],null,arrivals.tileKey,{...context,entryRound:arrivals.round}):null;
 }
 return {field,hero,cardId,op,active,sync,restore,preserve,locations,actionCost,priceArcaneAction,place,ready,enter,q058CrisisArrivals,enterQ058CrisisWave,damageEventId};
});
