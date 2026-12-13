'use strict';

const firstVisit=require('../public/first-visit-rules-v1061.js');
const encounterEffects=require('../public/encounter-effects-v1070.js');

const ledger='firstVisitCaches1061';
const isCache=tile=>!!(firstVisit.cacheName(tile)||firstVisit.afterEncounterRewardName(tile));
const isRevealed=tile=>tile&&tile.revealed!==false&&!tile.unrevealed&&!tile.faceDown;
const entries=g=>g?.[ledger]?.entries||{};
const liveEnemies=g=>new Set(Object.values(g.tiles||{}).flatMap(tile=>(tile.enemies||[])
 .filter(enemy=>Number(enemy.hp)>0).map(enemy=>enemy.roomEnemyId3301)));

function identify(g,pending){
 if(pending?.kind!=='encounter')return null;
 if(pending.firstVisitCacheLocation1061){
  const record=entries(g)[pending.firstVisitCacheLocation1061];
  if(record?.stage==='waiting'&&record.followUpSerial===pending.encounterSerial33621&&
     (record.followUpHero||record.hero)===pending.hero){
   const tile=g?.tiles?.[record.tileKey];
   return tile?.id===record.locationId?tile:null;
  }
 }
 if(pending.source!=='First Visit')return null;
 const tile=g?.tiles?.[pending.firstVisitTileKey];
 return isCache(tile)?tile:null;
}

function award(g,record,options){
 const tile=g.tiles?.[record.tileKey];
 if(!isRevealed(tile)||tile.id!==record.locationId)return false;
 const choice=firstVisit.afterEncounterReward(tile.id);
 const reward=choice?null:firstVisit.cacheReward(g,tile,record.hero,options);
 const prepared=choice?firstVisit.settleEncounterReward(g,tile,record,options):reward;
 if(!prepared)return false;
 (g.encDiscard??=[]).push(...(record.heldCards||[]));
 delete record.heldCards;
 if(!choice){
  record.stage='resolved';
  record.reward=reward;
 }
 if(record.reward){
  const message=choice?choice.log(record.reward):firstVisit.cacheRewardLog(reward);
  if(message){
   const log=g.adventureLog??=[];
   log.unshift(message);
   log.length=Math.min(1000,log.length);
  }
 }
 return true;
}

function bind(g,pending,spawned,options,{followUpSerial,heldCard}={}){
 const tile=identify(g,pending);
 if(!tile)return null;
 const current=entries(g)[tile.id];
 if(current&&!pending.firstVisitCacheLocation1061)return null;
 const record=current||{locationId:tile.id,tileKey:pending.firstVisitTileKey,hero:pending.hero,
  encounterSerial:pending.encounterSerial33621,encounterId:pending.card.id,stage:'waiting',enemyIds:[]};
 record.enemyIds=[...new Set([...record.enemyIds,...(spawned||[]).map(enemy=>enemy.roomEnemyId).filter(Boolean)])];
 if(heldCard)(record.heldCards??=[]).push(heldCard);
 if(followUpSerial)record.followUpSerial=followUpSerial;
 else{delete record.followUpSerial;delete record.followUpHero;}
 const cache=g[ledger]??={entries:{}};
 cache.entries[tile.id]=record;
 if(!record.followUpSerial&&!encounterEffects.hazardBlocksFirstVisit(g,record)){
  const enemies=liveEnemies(g);
  if(!record.enemyIds.some(id=>enemies.has(id)))award(g,record,options);
 }
 return structuredClone(record);
}

function settle(g,options){
 const pending=Object.values(entries(g)).filter(record=>record.stage==='waiting'&&!record.followUpSerial);
 if(!pending.length)return [];
 const enemies=liveEnemies(g),resolved=[];
 for(const record of pending){
  if(record.enemyIds.some(id=>enemies.has(id))||encounterEffects.hazardBlocksFirstVisit(g,record))continue;
  if(award(g,record,options))resolved.push(structuredClone(record));
 }
 return resolved;
}

function chooseReward(g,hero,cmd,options){
 const choice=firstVisit.afterEncounterReward(cmd.feature);
 if(!choice||choice.action!==cmd.action)return {error:'Choose an eligible First Visit reward.'};
 const record=entries(g)[cmd.feature];
 if(record?.stage!=='ready'||record.hero!==hero||record.encounterSerial!==cmd.encounterSerial33621){
  return {error:`Resolve the ${firstVisit.catalog[cmd.feature].name} First Visit Encounter before choosing its unclaimed ${choice.label} reward.`};
 }
 const tile=g.tiles?.[record.tileKey];
 const reward=choice.award(g,tile,hero,cmd.option,{...options,recipient:cmd.target,record});
 if(reward.error)return reward;
 record.stage='resolved';
 record.reward=reward;
 const log=g.adventureLog??=[];
 const message=choice.log(reward);
 if(message)log.unshift(message);
 log.length=Math.min(1000,log.length);
 return {resolved:true,reward,patchChanged:true,...(reward.search?{search:reward.search}:{}),
  ...(reward.enemyChanged&&{enemyChanged1074:true})};
}

function preserve(before,next,freshAttempt=false){
 firstVisit.preserveOak(freshAttempt?null:before,next);
 if(!freshAttempt&&before?.[ledger])next[ledger]=structuredClone(before[ledger]);
 else delete next[ledger];
 delete next.firstVisitCacheSolo1061;
}

function clearSeed(state){
 preserve(null,state.game,true);
 const pending=state.explorationAuthority3305?.pendingByHero;
 if(!pending)return;
 for(const [hero,record] of Object.entries(pending))if(record?.firstVisitCacheLocation1061||identify(state.game,record))delete pending[hero];
}

function waiting(g){return Object.values(entries(g)).some(record=>record.stage==='waiting');}

module.exports={isCache,identify,entries,bind,settle,chooseReward,preserve,clearSeed,waiting};
