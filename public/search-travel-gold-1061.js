/* Saved Search Encounter rewards and the mandatory Supply Wagon Wreck follow-up. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./encounter-effects-v1070.js'):root.ascEncounterEffects1070);
 if(node)module.exports=api;else root.ascSearchTravelGold1061=api;
})(globalThis,encounterRules=>{
'use strict';
const field='searchTravelGold1061';
const cards={
 SD064:{name:'Predator Signs',gold:10,beast:true,terrain:['forest','cave','hills']},
 SD065:{name:'Goblin Campfire Smoke',gold:10,goblins:true,terrain:['forest','hills','road']},
 SD070:{name:'Ransacked Wagon',gold:15,terrain:['road','settlement']},
 SD082:{name:'Goblin Deserter',loot:true,terrain:['forest','road','goblin camp']},
 SD090:{name:'Missing Patrol',gold:25,terrain:['forest','road','outpost']},
};
const enemyWorld=()=>typeof module==='object'&&module.exports?require('./enemy-world-v1074.js'):globalThis.ascEnemyWorld1074;
const searchLoot=()=>typeof module==='object'&&module.exports?require('./search-pack-cache-1061.js'):globalThis.ascSearchPackCache1061;
const lootIndex=count=>typeof module==='object'&&module.exports?require('node:crypto').randomInt(count):Math.floor(Math.random()*count);
const own=(object,key)=>Object.prototype.hasOwnProperty.call(object||{},key);
const handles=id=>own(cards,id);
function eligible(id,tile){
 if(!handles(id)||!tile)return false;
 const tags=[tile.terrain,tile.type,tile.traits,tile.keywords,tile.poi].flat().filter(Boolean)
  .flatMap(value=>String(value).toLowerCase().split(';').map(word=>word.trim()==='cavern'?'cave':word.trim()));
 return cards[id].terrain.some(terrain=>tags.includes(terrain));
}
const scope=g=>JSON.stringify([g?.campaign?.instanceId32537||'',g?.campaign?.currentQuest||'',g?.campaign?.questAttempt||0,g?.questTransitionAuthority33626?.epoch||0]);
const encounterDeck=()=>typeof module==='object'&&module.exports?require('./encounter-deck-rules-33624.js'):globalThis.ascEncounterDeckRules33624;
const serial=p=>{const n=Number(p?.encounterSerial33621);return Number.isSafeInteger(n)&&n>0?String(n):null};
const ledger=g=>g?.[field]?.scope===scope(g)&&g[field].entries?g[field]:null;
const livingIds=g=>new Set(Object.values(g.tiles||{}).flatMap(tile=>(tile.enemies||[])
 .filter(enemy=>Number(enemy.hp)>0).flatMap(enemy=>[enemy.roomEnemyId3301,enemy.enemyUid1074].filter(Boolean).map(String))));
function unavailable(g){
 const campaign=g.campaign||{},outcome=campaign.lastQuestOutcome;
 return g.phase==='Defeat'||campaign.downtime===true||campaign.campaignEnded===true||
  outcome?.quest===campaign.currentQuest&&['Failed','Abandoned','Retreated'].includes(outcome.outcome);
}
function link(g,p,searchId){
 const id=serial(p);if(!handles(searchId)||!id||p.source!=='Search Card')return false;
 if(cards[searchId].loot&&!eligible(searchId,g.tiles?.[`${p.origin?.x},${p.origin?.y}`]))return false;
 // The empty Wagon Wreck has no Goblin participant. Its separate Encounter still resolves.
 if(searchId==='SD065'&&p.card?.id==='EN027')return false;
 p[field]={scope:scope(g),searchId,serial:id};return true;
}
function linked(g,p){
 const link=p?.[field];
 if(link?.scope!==scope(g)||!handles(link.searchId)&&link.wagonWreck!==true)return null;
 if(p.source==='Search Card'&&link.serial===serial(p))return link;
 const row=ledger(g)?.entries[link.serial];
 return row?.status==='combat'&&row.activeSerial===serial(p)&&row.awaitingCard&&row.searchId===link.searchId&&
  (row.wagonWreck===true)===(link.wagonWreck===true)?link:null;
}
function wagonFollowUp(p){return p?.card?.id==='EN027'&&Number(p.severity??p.roll)>=7}
const suppressWagonFollowUp=g=>encounterDeck().suppressesOrdinaryTravel(g,'Travel');
const wagonDrawSources=new Set(['Supply Wagon Wreck Follow-up','Search Card Follow-up','First Visit Follow-up','First Visit follow-up']);
const suppressedWagonDraw=(g,source)=>wagonDrawSources.has(source)&&suppressWagonFollowUp(g);
function wagonFirstVisitCache(g,p){
 if(!wagonFollowUp(p)||p.source!=='First Visit')return false;
 const firstVisit=typeof module==='object'&&module.exports?require('./first-visit-rules-v1061.js'):globalThis.ascFirstVisit1061;
 const tile=g.tiles?.[p.firstVisitTileKey||`${p.origin?.x},${p.origin?.y}`];
 return !!(firstVisit?.cacheName(tile)||firstVisit?.afterEncounterRewardName(tile));
}
function continueWith(g,parentSerial,next){
 const active=String(parentSerial),nextSerial=serial(next);
 const row=Object.values(ledger(g)?.entries||{}).find(entry=>entry.status==='combat'&&entry.activeSerial===active&&!entry.awaitingCard);
 if(!row||!nextSerial)return false;
 row.activeSerial=nextSerial;
 row.awaitingCard=true;
 row.needsWagonFollowUp=false;
 next[field]={scope:scope(g),searchId:row.searchId,serial:row.serial,...(row.wagonWreck?{wagonWreck:true}:{})};
 return true;
}
function award(g,row){
 row.status='awarded';row.awardedRound=Number(g.round||1);
 if(row.heldCards?.length)(g.encDiscard??=[]).push(...row.heldCards);
 delete row.heldCards;
 if(row.wagonWreck)return {...row,enemyIds:row.enemyIds.slice()};
 const rule=cards[row.searchId];
 if(rule.loot){
  row.loot=searchLoot().drawLoot(g,row.hero,g.tiles?.[row.tileKey],lootIndex);
  const item=encounterRules().LOOT[row.loot.itemId];
  (g.adventureLog??=[]).unshift(item?`Goblin Deserter: ${row.hero} gains ${item.name} after ${row.encounterName}.`:
   'Goblin Deserter: no eligible Loot remains.');
 }else{
  g.gold=Number(g.gold||0)+row.amount;
  (g.adventureLog??=[]).unshift(`${rule.name}: +${row.amount} Gold after ${row.encounterName}.`);
 }
 if(g.adventureLog.length>1000)g.adventureLog.length=1000;
 return {...row,enemyIds:row.enemyIds.slice()};
}
function bind(g,p,spawned=[],{standaloneWagon=false,tollPaid=0}={}){
 if(wagonFollowUp(p)&&suppressWagonFollowUp(g)){
  const source=linked(g,p),existing=source&&ledger(g)?.entries[source.serial];
  if(existing?.status==='combat'&&existing.activeSerial===serial(p)){
   existing.status='suppressed';existing.awaitingCard=false;existing.needsWagonFollowUp=false;
   if(existing.heldCards?.length)(g.encDiscard??=[]).push(...existing.heldCards);
   delete existing.heldCards;
   return {registered:true,suppressed:true};
  }
  return {};
 }
 const source=linked(g,p)||(standaloneWagon&&wagonFollowUp(p)?{searchId:null,serial:serial(p),wagonWreck:true}:null);
 if(!source||unavailable(g))return {};
 const rule=cards[source.searchId],storage=ledger(g)||{scope:scope(g),entries:{}};
 const existing=storage.entries[source.serial];
 if(existing&&!existing.awaitingCard)return {duplicate:true};
 if(!existing&&rule?.beast&&!encounterDeck().isBeastEncounter(p.card))return {};
 const ids=[...new Set(spawned.map(entry=>String(entry?.roomEnemyId||'')).filter(Boolean))],live=livingIds(g);
 if(ids.some(id=>!live.has(id)))return {};
 if(!existing&&rule?.goblins&&!(p.card.id==='EN015'&&tollPaid>0)){
  const world=enemyWorld();
  if(!ids.some(id=>world.C.byId[world.enemyId(world.find(g,id)?.en)]?.type==='Goblin'))return {};
 }
 const row=existing||{searchId:source.searchId,serial:source.serial,hero:p.hero||p.origin?.hero,
  encounterId:p.card.id,encounterName:p.card.name,amount:rule?.gold||0,enemyIds:[],defeatedIds:[],status:'combat',
  ...(rule?.loot?{tileKey:`${p.origin.x},${p.origin.y}`} :{}),
  ...(source.wagonWreck?{wagonWreck:true}:{})};
 row.activeSerial=serial(p);
 row.awaitingCard=false;
 row.needsWagonFollowUp=wagonFollowUp(p);
 if(row.needsWagonFollowUp&&g.encDiscard?.at(-1)?.id===p.card.id)(row.heldCards??=[]).push(g.encDiscard.pop());
 row.enemyIds=[...new Set([...row.enemyIds,...ids])];
 storage.entries[source.serial]=row;
 g[field]=storage;
 return awardable(g,row,live)?{registered:true,award:award(g,row)}:{registered:true};
}
function recordDefeats(g,changes){
 const defeated=new Set((changes||[]).filter(hit=>Number(hit.hpBefore)>0&&hit.hpAfter!=null&&Number(hit.hpAfter)===0).map(hit=>String(hit.enemyId)));
 if(!defeated.size)return;
 for(const row of Object.values(ledger(g)?.entries||{})){
  if(row.status==='combat')row.defeatedIds=[...new Set([...row.defeatedIds,...row.enemyIds.filter(id=>defeated.has(id))])];
 }
}
function awardable(g,row,live){
 return row.status==='combat'&&!row.awaitingCard&&!row.needsWagonFollowUp&&
  !encounterRules()?.blocksSearchReward(g,row.activeSerial)&&
  row.enemyIds.every(id=>row.defeatedIds.includes(id)&&!live.has(id));
}
function settle(g){
 const storage=ledger(g);if(!storage||unavailable(g))return [];
 const live=livingIds(g),out=[];
 for(const row of Object.values(storage.entries)){
  if(awardable(g,row,live))out.push(award(g,row));
 }
 return out;
}
function goldContext(awards){
 const hoard=awards?.find(award=>award.loot?.dragonlordsHoard1061);
 if(hoard)return {source:'Loot acquisition',hero:hoard.hero,cardId:'LT153',detail:'Dragonlord’s Hoard'};
 const row=awards?.find(award=>award.amount>0);
 return row?{source:'Search reward',hero:row.hero,cardId:row.searchId,detail:row.encounterName}:null;
}
function active(g){return Object.values(ledger(g)?.entries||{}).some(row=>row.status==='combat')}
function preserve(before,next,fresh=false){
 const prior=ledger(before);
 if(prior&&!fresh&&scope(before)===scope(next))next[field]=JSON.parse(JSON.stringify(prior));else delete next[field];
}
function clearSeed(state){
 delete state.game[field];
 const pending=state.explorationAuthority3305?.pendingByHero||{};
 for(const [hero,entry] of Object.entries(pending))if(entry?.[field])delete pending[hero];
}
return {field,handles,eligible,link,linked,bind,wagonFollowUp,suppressWagonFollowUp,suppressedWagonDraw,wagonFirstVisitCache,continueWith,recordDefeats,settle,goldContext,active,preserve,clearSeed};
});
