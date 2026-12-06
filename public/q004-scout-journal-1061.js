(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ascQ004ScoutJournal1061=api;
})(globalThis,()=>{
 'use strict';
 const id='LT121',questId='Q004',campId='L019',trailNeed=3;
 const recordField='q004ScoutJournal1061',sourceField='q004OpeningScout1061',campField='q004HeldWarCamp1061';
 const campRecoveredField='q004RecoveredWarCamp1061';
 const chiefField='q004WarChief1061';
 const copy=value=>JSON.parse(JSON.stringify(value));
 const itemId=value=>typeof value==='string'?value:value?.id;
 const active=g=>g?.campaign?.currentQuest===questId&&!g.campaign.downtime&&!g.campaign.campaignEnded&&
  (g.campaign.questStatus?.[questId]||'Available')==='Available'&&
  (g.campaign.genericQuest?.id!==questId||!g.campaign.genericQuest.resolved);
 const campaignId=g=>g?.campaign?.instanceId32537||'';
 const attempt=g=>JSON.stringify([campaignId(g),g?.campaign?.questAttempt??0,g?.questTransitionAuthority33626?.epoch??0]);
 const revealed=tile=>!!tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
 const forest=tile=>revealed(tile)&&tile.id!==campId&&tile.id!=='L000'&&
  (tile.terrain==='Forest'||tile.traits?.includes('Forest'));
 const forests=g=>[...new Set(Object.values(g?.tiles||{}).filter(forest).map(tile=>tile.id).filter(Boolean))];
 const available=(g,tile,{legacyAccepted=false}={})=>!active(g)||itemId(tile)!==campId||legacyAccepted||forests(g).length>=trailNeed;
 const chiefId=enemy=>String(enemy?.enemyUid1074||enemy?.roomEnemyId3301||'');
 const isWarChief=enemy=>[enemy?.workbookId,enemy?.enemyId,enemy?.type].includes('E010')&&
  !enemy.encounterToken&&!enemy.summoned1074&&!enemy.noLoot1074;
 const chiefState=g=>g?.[chiefField]?.attempt===attempt(g)?g[chiefField]:null;
 const campAt=(g,tileKey)=>g?.tiles?.[tileKey]?.id===campId&&revealed(g.tiles[tileKey]);
 function boundChief(g,enemy){
  const chief=chiefState(g);
  return active(g)&&!!chief?.uid&&chief.uid===chiefId(enemy)&&isWarChief(enemy)&&campAt(g,chief.tileKey);
 }
 function chiefAlive(g,chief){
  return Object.values(g?.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>
   isWarChief(enemy)&&chiefId(enemy)===chief.uid&&Number(enemy.hp)>0));
 }
 function recoverChief(g,identifyEnemy){
  if(!active(g)||chiefState(g)||!g.campaign.genericQuest?.flags?.campSpawned)return false;
  const camp=Object.keys(g.tiles||{}).filter(tileKey=>campAt(g,tileKey));
  if(camp.length!==1)return false;
  const chiefs=Object.values(g.tiles).flatMap(tile=>(tile.enemies||[]).filter(enemy=>isWarChief(enemy)&&Number(enemy.hp)>0));
  if(chiefs.length!==1)return false;
  const uid=chiefId(chiefs[0])||identifyEnemy?.(chiefs[0]);
  if(!uid)return false;
  g[chiefField]={attempt:attempt(g),tileKey:camp[0],uid};
  return true;
 }
 function recordChiefDefeat(g,enemy,{hpBefore}={}){
  if(!boundChief(g,enemy)||!(Number(hpBefore)>0)||Number(enemy.hp)!==0)return false;
  const chief=chiefState(g);
  if(chief.defeat)return false;
  chief.defeat={round:Number(g.round||1),hpBefore:Number(hpBefore),hpAfter:0};
  return true;
 }
 function chiefVictory(g){
  const chief=chiefState(g);
  return active(g)&&!!chief?.defeat&&campAt(g,chief.tileKey)&&!chiefAlive(g,chief);
 }
 function chiefPhaseProof(before,after,confirmed){
  const prior=chiefState(before);
  if(!active(before)||!prior?.uid||!campAt(before,prior.tileKey)||!campAt(after,prior.tileKey)||
     attempt(before)!==attempt(after)||chiefAlive(after,prior))return null;
  if(prior.defeat)return chiefAlive(before,prior)?null:prior;
  if(confirmed?.uid!==prior.uid||!chiefAlive(before,prior)||
     !Number.isFinite(confirmed.hpBefore)||confirmed.hpBefore<=0)return null;
  return {...prior,defeat:{round:Number(before.round||1),hpBefore:confirmed.hpBefore,hpAfter:0}};
 }
 function chiefPhaseError(before,after,confirmed){
  const chief=chiefState(before);
  if(!active(before)||!chief||!chiefAlive(before,chief)||chiefAlive(after,chief)||chiefPhaseProof(before,after,confirmed))return null;
  return 'The Q004 War Chief must remain in play until his confirmed defeat.';
 }
 function state(g){
  const c=g.campaign;
  if(c.genericQuest?.id!==questId)c.genericQuest={id:questId,resolved:false,revealed:{},counters:{},flags:{}};
  const q=c.genericQuest;
  q.flags??={};q.counters??={};q.revealed??={};
  return q;
 }
 function recoverCamp(g,q,tile,{localPending,pendingByHero,legacyPending,skipped}={}){
  if(tile?.id!==campId||g.tiles?.['0,0']?.id!=='L000'||q.flags[campRecoveredField]||q.flags.campSpawned||q.revealed[campId])return null;
  const scale=g.campaign.playerScaling32761?.current,transition=g.questTransitionAuthority33626;
  const prepared=scale?.kind==='QUEST'&&scale.id===questId||q.flags.startingScouts3304||
   Object.values(transition?.commands||{}).some(command=>command.quest===questId&&command.epoch===transition.epoch);
  if(!prepared)return null;
  const cards=rows=>Array.isArray(rows)?rows:[];
  const outstanding=Object.values(pendingByHero||{}).flatMap(pending=>[pending?.tile,...cards(pending?.skipped)]);
  const previousPlacement=legacyPending?.explorationPlacement1061||legacyPending?.scoutKitPlacement1061;
  const unavailable=[localPending,legacyPending?.pLoc,previousPlacement?.tile,...outstanding,...cards(skipped),
   ...cards(legacyPending?.skipLoc),...cards(previousPlacement?.skipped),...cards(g.explorationDiscard3304)];
  if(unavailable.some(item=>itemId(item)===campId))return null;
  q.flags[campRecoveredField]=true;
  return q.flags[campField]=copy(tile);
 }
 function prepare(g,{localPending,pendingByHero,legacyPending,skipped,recoveryTile,random=Math.random}={}){
  if(!active(g)||!Array.isArray(g.pool))return false;
  const q=state(g),count=Math.min(trailNeed,forests(g).length),before=q.counters.trails;
  q.counters.trails=count;
  const index=g.pool.findIndex(tile=>tile?.id===campId);
  let held=q.flags[campField];
  if(Object.values(g.tiles||{}).some(tile=>tile?.id===campId)){
   if(held)delete q.flags[campField];
   if(index>=0)g.pool=g.pool.filter(tile=>tile?.id!==campId);
   return count!==before||!!held||index>=0;
  }
  const pending=localPending?.id===campId||Object.values(pendingByHero||{}).some(p=>p?.tile?.id===campId);
  if(pending){
   if(held)delete q.flags[campField];
   if(index>=0)g.pool=g.pool.filter(tile=>tile?.id!==campId);
   return count!==before||!!held||index>=0;
  }
  const recovered=index<0&&!held&&recoverCamp(g,q,recoveryTile,{localPending,pendingByHero,legacyPending,skipped});
  if(recovered)held=recovered;
  if(count<trailNeed){
   if(index<0)return count!==before||!!recovered;
   if(!held)q.flags[campField]=copy(g.pool[index]);
   g.pool=g.pool.filter(tile=>tile?.id!==campId);
   return true;
  }
  if(index>=0&&held){delete q.flags[campField];return true;}
  if(!held)return count!==before;
  const at=Math.floor(random()*(Math.min(2,g.pool.length)+1));
  g.pool.splice(at,0,copy(held));delete q.flags[campField];
  return true;
 }
 function openingCount(g){
  const effects=g.campaign.effects||[];
  return effects.some(line=>typeof line==='string'&&/remove one Goblin Scout from Q004/i.test(line))?1:2;
 }
 function reveal(g,tileKey,{makeEnemy,identifyEnemy,random=Math.random,pendingByHero,deferRelease=false,log=()=>{}}={}){
  const tile=g.tiles?.[tileKey];
  if(!active(g)||!revealed(tile)||tile.id==='L000'||typeof makeEnemy!=='function')return {changed:false};
  const q=state(g),already=q.flags.q004CanonicalReveals1061??={};
  if(already[tile.id])return {changed:!deferRelease&&prepare(g,{pendingByHero,random}),combatChanged:false};
  const knownLegacyReveal=q.revealed[tile.id]===true;
  const priorTrails=Math.min(trailNeed,forests(g).filter(id=>id!==tile.id).length);
  const size=(g.partyHeroes||[]).length||1;
  const made=[];
  const spawn=(enemyId,n,opening=false)=>{for(let i=0;i<n;i++){
   const enemy=makeEnemy(enemyId);if(!enemy)continue;
   if(opening){enemy.enemyId=enemyId;enemy[sourceField]={attempt:attempt(g),tileKey};}
   made.push(enemy);
  }};
  if(!q.flags.startingScouts3304){
   q.flags.startingScouts3304=true;
   spawn('E004',openingCount(g),true);
   if((g.campaign.effects||[]).some(line=>typeof line==='string'&&/WE001 penalty: add one Goblin Raider to the first encounter of Q004/i.test(line)))spawn('E001',1);
  }
  if(forest(tile)&&!knownLegacyReveal){
   const count=Math.min(trailNeed,forests(g).length);
   if(count>priorTrails){
    log(`Q004: Trail Marker ${count}/${trailNeed}.`);
    if(count===1&&size>1)spawn('E001',1);
    if(count===2){spawn('E002',1);spawn('E001',1);}
    if(count===3){spawn('E013',1);spawn('E004',1);}
   }
  }
  if(tile.id===campId&&!q.flags.campSpawned){
   q.flags.campSpawned=true;
   const chief=makeEnemy('E010');
   if(chief){
    chief.enemyId='E010';made.push(chief);
    const uid=chiefId(chief)||identifyEnemy?.(chief);
    if(uid)g[chiefField]={attempt:attempt(g),tileKey,uid};
   }
   spawn('E013',1);spawn('E001',size===1?1:size>=3?3:2);spawn('E002',size>=4?2:1);
  }
  already[tile.id]=true;q.revealed[tile.id]=true;
  if(made.length)(tile.enemies??=[]).push(...made);
  if(deferRelease)q.counters.trails=Math.min(trailNeed,forests(g).length);
  else prepare(g,{pendingByHero,random});
  return {changed:true,combatChanged:made.length>0};
 }
 function isOpeningScout(g,enemy){
  const source=enemy?.[sourceField];
  return active(g)&&enemy?.enemyId==='E004'&&source?.attempt===attempt(g)&&
   typeof source.tileKey==='string'&&!enemy.summoned1074&&!enemy.encounterToken;
 }
 function receive(g){
  const party=g.partyQuestItems??=[];
  const has=party.some(row=>itemId(row)===id)||Object.values(g.inventory||{}).some(rows=>Array.isArray(rows)&&rows.some(row=>itemId(row)===id&&Number(row.qty)>0));
  for(const field of ['lootDeck','lootDiscard']){
   if(Array.isArray(g[field]))g[field]=g[field].filter(row=>itemId(row)!==id);
  }
  if(!has)party.push(id);
  return !has;
 }
 function award(g,enemy,enemyUid,actor,{beforeHp,log}={}){
  if(!isOpeningScout(g,enemy)||!(Number(beforeHp)>0)||Number(enemy.hp)!==0||!enemyUid||g.campaign[recordField])return false;
  g.campaign[recordField]={attempt:attempt(g),enemyUid:String(enemyUid),sourceTileKey:enemy[sourceField].tileKey,
   round:Number(g.round||1),actor:(g.partyHeroes||[]).includes(actor)?actor:null};
  const added=receive(g);
  if(added)log?.("Q004: The first defeated opening Goblin Scout leaves the Scout’s Journal.");
  return added;
 }
 function constrain(g,next){
  for(const field of ['partyQuestItems','lootDeck','lootDiscard']){
   if(!Array.isArray(next[field])&&!Array.isArray(g?.[field]))continue;
   const actual=(g?.[field]||[]).filter(row=>itemId(row)===id);
   const rows=Array.isArray(next[field])?next[field]:[];
   next[field]=[...rows.filter(row=>itemId(row)!==id),...actual];
  }
  if(next.inventory)for(const hero of new Set([...Object.keys(g?.inventory||{}),...Object.keys(next.inventory)])){
   const actual=(g?.inventory?.[hero]||[]).filter(row=>itemId(row)===id);
   if(actual.length||Array.isArray(next.inventory[hero])){
    const rows=Array.isArray(next.inventory[hero])?next.inventory[hero]:[];
    next.inventory[hero]=[...rows.filter(row=>itemId(row)!==id),...actual];
   }
  }
 }
 function clearSeed(g){
  if(!g?.campaign)return;
  delete g.campaign[recordField];
  delete g[chiefField];
  constrain(null,g);
  for(const tile of Object.values(g.tiles||{}))for(const enemy of tile.enemies||[])delete enemy[sourceField];
 }
 function preserve(before,next,{phaseResult=false,freshAttempt=false,chiefDefeat}={}){
  if(!next.campaign)return;
  const same=campaignId(before)===campaignId(next),old=same?before.campaign?.[recordField]:null,proposed=next.campaign[recordField];
  const matching=phaseResult&&!old&&same&&proposed?.attempt===attempt(before)&&attempt(before)===attempt(next)&&active(before)&&
   proposed.round===Number(before.round||1)&&(proposed.actor===null||(before.partyHeroes||[]).includes(proposed.actor))&&
   Object.values(before.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>isOpeningScout(before,enemy)&&
    String(enemy.roomEnemyId3301||enemy.enemyUid1074)===proposed.enemyUid&&Number(enemy.hp)>0&&enemy[sourceField].tileKey===proposed.sourceTileKey))&&
   !Object.values(next.tiles||{}).some(tile=>(tile.enemies||[]).some(enemy=>String(enemy.roomEnemyId3301||enemy.enemyUid1074)===proposed.enemyUid&&Number(enemy.hp)>0));
  if(old)next.campaign[recordField]=copy(old);
  else if(!matching)delete next.campaign[recordField];
  constrain(before,next);
  if(matching)receive(next);
  const sameAttempt=before.campaign?.currentQuest===questId&&next.campaign.currentQuest===questId&&attempt(before)===attempt(next);
  const chief=!freshAttempt&&((phaseResult?chiefPhaseProof(before,next,chiefDefeat):null)||(sameAttempt?chiefState(before):null));
  if(chief)next[chiefField]=copy(chief);else delete next[chiefField];
  const original=sameAttempt?before.campaign.genericQuest:null;
  if(sameAttempt&&next.campaign.genericQuest?.id===questId){
   const q=next.campaign.genericQuest;
   q.flags??={};
   for(const key of [campField,campRecoveredField,'startingScouts3304','campSpawned','q004CanonicalReveals1061']){
    if(original?.flags?.[key]!==undefined)q.flags[key]=copy(original.flags[key]);else delete q.flags[key];
   }
   q.counters??={};q.counters.trails=Math.min(trailNeed,forests(before).length);
  }
  const scouts=new Map();
  if(sameAttempt)for(const tile of Object.values(before.tiles||{}))for(const enemy of tile.enemies||[]){
   if(enemy.roomEnemyId3301&&isOpeningScout(before,enemy))scouts.set(enemy.roomEnemyId3301,enemy[sourceField]);
  }
  for(const tile of Object.values(next.tiles||{}))for(const enemy of tile.enemies||[]){
   const source=scouts.get(enemy.roomEnemyId3301);
   if(source)enemy[sourceField]=copy(source);else delete enemy[sourceField];
  }
 }
 return {id,recordField,sourceField,campField,chiefField,trailNeed,active,forest,forests,available,prepare,reveal,
  isOpeningScout,award,constrain,clearSeed,preserve,recoverChief,boundChief,recordChiefDefeat,chiefVictory,chiefPhaseProof,chiefPhaseError};
});
