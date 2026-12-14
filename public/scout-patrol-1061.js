/* Scoped Encounter rosters, bound defeats, and consequences. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074,
  ()=>node?require('./masterworks-downtime-rules-1061.js'):root.ascMasterworksDowntime1061,
  ()=>node?require('./encounter-deck-rules-33624.js'):root.ascEncounterDeckRules33624);
 if(node)module.exports=api;else root.ascScoutPatrol1061=api;
})(globalThis,(world,materials,encounterDeck)=>{
'use strict';

const field='scoutPatrol1061';
const encounterRules={
 EN003:{name:'Scout Patrol',gold:10,bands:[['E004'],['E004','E004'],['E004','E004','E001'],['E011','E004','E004']]},
 EN015:{name:'Goblin Toll Collectors',bands:[['E001'],['E001','E001'],['E006','E001'],['E006','E003','E003']],tolls:[5,10,15,0]},
 EN016:{name:'War Drums in the Distance',gold:20,bands:[[],[],[],['E008','E001','E001']]},
 EN019:{name:'Lost Child',bands:[[],[],['E020'],['E021','E020']]},
 EN022:{name:'Watchtower Patrol',gold:25,bands:[['E004'],['E002','E004'],['E006','E002'],['E006','E002','E002','E004']]},
 EN026:{name:"Chieftain's Scouts",gold:20,bands:[['E004'],['E004','E004'],['E011','E004'],['E018','E004','E004']]},
};
const handles=id=>Object.hasOwn(encounterRules,id);
const cardId=row=>row.cardId||row.card?.id||'EN003';
const scope=g=>JSON.stringify([g?.campaign?.instanceId32537||'',g?.campaign?.currentQuest||'',g?.campaign?.questAttempt||0,g?.questTransitionAuthority33626?.epoch||0]);
const stored=g=>g?.[field]?.scope===scope(g)?g[field]:null;
const rows=g=>Object.values(stored(g)?.entries||{});
const closed=g=>g.phase==='Defeat'||g.campaign?.downtime||g.campaign?.campaignEnded||g.campaign?.lastQuestOutcome?.quest===g.campaign?.currentQuest&&g.campaign?.lastQuestOutcome?.outcome==='Failed';
const state=g=>stored(g)||(g[field]={scope:scope(g),entries:{},rollBonus:0});
const serial=p=>String(p.encounterSerial33621);
const matchesEnemy=(enemy,id)=>enemy.roomEnemyId3301===id||enemy.enemyUid1074===id;
const demandedToll=band=>encounterRules.EN015.tolls[band];

function roster(band,partySize,id='EN003'){
 const enemies=encounterRules[id].bands[band].slice();
 if(id==='EN015'||id==='EN016'){
  const ordinary=id==='EN015'&&band===3?'E003':'E001';
  if(partySize===1&&enemies.length>1)enemies.splice(enemies.lastIndexOf(ordinary),1);
  else if(partySize>2)enemies.push(...Array(Math.min(2,partySize-2)).fill(ordinary));
  return enemies;
 }
 if(id==='EN019'){
  if(!enemies.length)return enemies;
  if(partySize===1&&enemies.length>1)enemies.pop();
  else if(partySize>2)enemies.push(...Array(Math.min(2,partySize-2)).fill('E020'));
  return enemies;
 }
 if(id==='EN022'){
  const ordinary=[...new Set(enemies.filter(enemy=>enemy==='E002'||enemy==='E004'))];
  if(ordinary.length!==1)return enemies;
  if(partySize===1&&enemies.length>1)enemies.splice(enemies.lastIndexOf(ordinary[0]),1);
  if(partySize>2)enemies.push(...Array(Math.min(2,partySize-2)).fill(ordinary[0]));
  return enemies;
 }
 if(partySize===1&&enemies.length>1)enemies.splice(enemies.lastIndexOf('E004'),1);
 else if(partySize>2)enemies.push(...Array(Math.min(2,partySize-2)).fill('E004'));
 return enemies;
}

function armWarDrums(g,p,band){
 const current=state(g);
 if(current.warDrums)return false;
 current.warDrums={card:structuredClone(p.card),serial:serial(p),effect:band===1?'movement':'reinforcement'};
 return true;
}
const warDrumsArmed=g=>!!stored(g)?.warDrums&&!stored(g).warDrums.enemyIds;
const goblin=id=>world().C.byId[id]?.type==='Goblin';
function applyWarbandLeaderHealth(g,enemy){
 if(g.campaign?.activeEvent!=='WE002'||!enemy)return;
 const W=world(),printed=W.C.get(W.enemyId(enemy));
 if(printed?.type!=='Goblin'||!String(printed.keywords||'').split(';').some(keyword=>keyword.trim()==='Leader'))return;
 enemy.max=Number(enemy.max??enemy.maxHp??printed.hp)+1;
 enemy.hp=Number(enemy.hp)+1;
 if(Object.hasOwn(enemy,'maxHp'))enemy.maxHp=enemy.max;
}
function warDrumsEncounter(g,p,spawned,spawnExtra){
 const severity=Number(p.severity??p.roll);
 const printed=String(p.card?.[severity<=2?'a':severity<=4?'b':severity<=6?'c':'d']||p.text||'').match(/\bE\d{3}\b/g)||[];
 const row=stored(g)?.warDrums;
 if(!warDrumsArmed(g)||!spawned.length||!encounterDeck().isGoblinTravelEncounter(p.card)||!printed.length||!printed.every(goblin))return null;
 const W=world(),byId=id=>W.all(g).find(({en})=>matchesEnemy(en,id))?.en;
 const enemies=spawned.map(({roomEnemyId})=>byId(roomEnemyId));
 if(!enemies.every(enemy=>enemy&&goblin(W.enemyId(enemy))))return null;
 if(row.effect==='reinforcement'){
  const present=new Set(spawned.map(({roomEnemyId})=>roomEnemyId));
  if(!spawnExtra(spawned[0].tileKey,enemies[0].encounterToken))return null;
  for(const {roomEnemyId} of spawned)if(!present.has(roomEnemyId))applyWarbandLeaderHealth(g,byId(roomEnemyId));
 }else for(const enemy of enemies){
  W.apply(g,{type:'buff',stat:'movement',amount:1,targetUid:W.uid(g,enemy),duration:'round',
   stackingKey:'EN016 War Drums',ability:encounterRules.EN016.name});
 }
 row.enemyIds=spawned.map(enemy=>enemy.roomEnemyId);
 return row.effect;
}
function settleWarDrums(g){
 const data=stored(g),row=data?.warDrums;
 if(!row?.enemyIds||world().all(g).some(({en})=>Number(en.hp)>0&&row.enemyIds.some(id=>matchesEnemy(en,id))))return null;
 (g.encDiscard??=[]).push(row.card);
 delete data.warDrums;
 return {cardId:'EN016',name:encounterRules.EN016.name};
}

function start(g,p,receipt,spawned,options={}){
 const active=state(g),id=serial(p);
 if(Object.hasOwn(active.entries,id))return;
 const map=world().all(g,true);
 const ids=spawned.map(row=>row.roomEnemyId);
 if(p.card.id==='EN016')for(const {en} of map){
  if(ids.some(id=>matchesEnemy(en,id)))applyWarbandLeaderHealth(g,en);
 }
 active.entries[id]={id,cardId:p.card.id,token:'ENC1070-'+receipt,hero:p.hero||p.origin?.hero,enemyIds:ids,
  scoutIds:['EN015','EN019','EN022'].includes(p.card.id)?[]:ids.filter(id=>map.some(({en})=>matchesEnemy(en,id)&&world().enemyId(en)==='E004')),
  defeatedIds:[],escapedIds:[],card:structuredClone(p.card),stage:'combat',
  ...(p.card.id==='EN015'?{gold:options.toll}: {}),
  ...(p.card.id==='EN019'?{rescueReputation:Number(p.severity??p.roll)>=7?2:1}:{})};
}

function recordDefeats(g,hits=[]){
 const defeated=new Set(hits.filter(hit=>Number(hit.hpBefore)>0&&hit.hpAfter!=null&&Number(hit.hpAfter)===0).map(hit=>hit.enemyId));
 if(!defeated.size)return;
 for(const row of rows(g))if(row.stage==='combat'){
  row.defeatedIds=[...new Set([...row.defeatedIds,...row.enemyIds.filter(id=>defeated.has(id))])];
 }
}
function owns(g,token){return rows(g).some(row=>row.token===token)}
function active(g){return rows(g).some(row=>row.stage==='combat')}
function blocksSearchReward(g,encounterSerial){
 const row=stored(g)?.entries[String(encounterSerial)];
 return !!row&&['combat','choice'].includes(row.stage);
}
function note(g,name,text){
 const log=g.adventureLog??=[];
 log.unshift(name+': '+text);
 if(log.length>1000)log.length=1000;
}
function discard(g,row){
 if(!row.card)return;
 (g.encDiscard??=[]).push(row.card);
 delete row.card;
}
function lostChildRescues(g){
 return rows(g).filter(row=>cardId(row)==='EN019'&&row.stage==='combat');
}
function lostChildResult(g,row,reputation,retainCard){
 g.reputation=Number(g.reputation||0)+reputation;
 const name=encounterRules.EN019.name;
 note(g,name,reputation>0?'The child is rescued. The party gains '+reputation+' Reputation.':'The child is not rescued. The party loses 1 Reputation.');
 if(retainCard){
  row.stage=reputation>0?'resolved':'failed';
  if(g.activeEncounter320?.token===row.token)g.activeEncounter320=null;
  discard(g,row);
 }
 return {cardId:'EN019',name,hero:row.hero,gold:0,reputation};
}
function failLostChildRescues(g,before=g){
 // A failed attempt can already be reset to a newly prepared deck.
 return lostChildRescues(before).map(row=>lostChildResult(g,row,-1,g===before));
}
function claimTrackingMap(g,row){
 if(row.trackingMapResolved1061||!row.scoutIds.length||row.escapedIds.length||
    !row.scoutIds.every(id=>row.defeatedIds.includes(id)))return null;
 row.trackingMapResolved1061=true;
 const item='LT076';
 if(!g.partyHeroes?.includes(row.hero))return null;
 const plan=materials()?.planMaterial(g,row.hero,item,1);
 if(!plan||plan.error)return null;
 g.lootDeck=plan.lootDeck;
 (g.inventory??={})[row.hero]=plan.inventory;
 const name=encounterRules.EN003.name;
 note(g,name,'The party recovers the Scout Tracking Map.');
 return {cardId:'EN003',name,hero:row.hero,gold:0,lootIds:[item]};
}
function settle(g){
 if(closed(g))return [];
 const drums=settleWarDrums(g),results=drums?[drums]:[];
 const open=rows(g).filter(row=>row.stage==='combat');
 if(!open.length)return results;
 const map=world().all(g,true).map(({en})=>en);
 for(const row of open){
  const id=cardId(row),rule=encounterRules[id];
  const found=id=>map.find(en=>matchesEnemy(en,id));
  const escaped=row.scoutIds.filter(id=>!found(id)&&!row.defeatedIds.includes(id)&&!row.escapedIds.includes(id));
  if(escaped.length&&!row.escapedIds.length){
   state(g).rollBonus++;
   note(g,rule.name,'A Scout leaves play without being defeated. The next rolled Travel Encounter gains +1 Severity.');
  }
  row.escapedIds.push(...escaped);
  if(id==='EN003'){
   const mapAward=claimTrackingMap(g,row);
   if(mapAward)results.push(mapAward);
  }
  if(row.enemyIds.some(id=>Number(found(id)?.hp)>0))continue;
  const allDefeated=row.enemyIds.every(id=>row.defeatedIds.includes(id));
  if(id==='EN019'){
   results.push(lostChildResult(g,row,allDefeated?row.rescueReputation:-1,true));
   continue;
  }
  if(g.activeEncounter320?.token===row.token)g.activeEncounter320=null;
  if(allDefeated){
   row.stage=['EN003','EN022'].includes(id)&&g.encDeck?.length?'choice':'resolved';
   const gold=id==='EN015'?row.gold:rule.gold;
   if(gold){g.gold=Number(g.gold||0)+gold;note(g,rule.name,'The party gains '+gold+' Gold.');}
   if(id==='EN026'&&cancelPendingIncreases(g))note(g,rule.name,'The pending +1 Travel Encounter modifiers are cancelled.');
   results.push({cardId:id,name:rule.name,hero:row.hero,gold});
  }else row.stage='failed';
  if(row.stage!=='choice')discard(g,row);
 }
 return results;
}
const fingerprint=card=>JSON.stringify(card);
function offer(g,hero){
 if(closed(g)||!g.encDeck?.length)return null;
 const row=rows(g).find(entry=>entry.stage==='choice'&&entry.hero===hero),top=g.encDeck[0];
 if(!row)return null;
 if(cardId(row)==='EN022'){
  const cards=g.encDeck.slice(0,2);
  return {id:row.id,cardId:'EN022',cards:cards.map(card=>card.name),expected:fingerprint(cards)};
 }
 return {id:row.id,top:top.name,expected:fingerprint(top)};
}
function choose(g,hero,{receipt,expected,choice}){
 const actual=offer(g,hero);
 const watchtower=actual?.cardId==='EN022';
 const options=watchtower?actual.cards.length===2?['keep','swap']:['keep']:['keep','bottom'];
 if(!actual||actual.id!==receipt||actual.expected!==expected||!options.includes(choice))
  return {error:watchtower?'Use your current Watchtower Patrol deck order.':'Use your current Scout Patrol top-card choice.'};
 if(choice==='bottom')g.encDeck.push(g.encDeck.shift());
 if(choice==='swap')[g.encDeck[0],g.encDeck[1]]=[g.encDeck[1],g.encDeck[0]];
 const row=stored(g).entries[receipt];
 row.stage='resolved';
 discard(g,row);
 if(watchtower)note(g,encounterRules.EN022.name,choice==='swap'?'The top two Encounter cards trade places.':'The inspected Encounter cards stay in order.');
 else note(g,encounterRules.EN003.name,choice==='bottom'?'The top Encounter goes to the bottom of the deck.':'The top Encounter stays in place.');
 return {changed:true,fullStateChanged:true,...(watchtower?{watchtowerOrder:true}:{})};
}
function watchtowerPending(g){return !!g&&!closed(g)&&rows(g).some(row=>cardId(row)==='EN022'&&row.stage==='choice');}
function rollBonus(g){return Number(stored(g)?.rollBonus||0)}
function takeRollBonus(g){
 const value=rollBonus(g);
 if(value)stored(g).rollBonus=0;
 return value;
}
function quietRoadIncreases(g,modifier){
 const quietRoad=stored(g)?.quietRoad;
 return quietRoad?.modifier===modifier?quietRoad.count:Math.max(modifier,0);
}
function addQuietRoadIncrease(g){
 const modifier=Number(g.searchNextEncounterMod||0);
 const count=quietRoadIncreases(g,modifier);
 g.searchNextEncounterMod=modifier+1;
 state(g).quietRoad={modifier:g.searchNextEncounterMod,count:count+1};
}
function forgetQuietRoadIncreases(g){
 const current=stored(g);
 if(current)delete current.quietRoad;
}
function cancelPendingIncreases(g){
 const modifier=Number(g.searchNextEncounterMod||0);
 const quietRoad=quietRoadIncreases(g,modifier);
 if(quietRoad>0)g.searchNextEncounterMod=modifier-quietRoad;
 forgetQuietRoadIncreases(g);
 return takeRollBonus(g)>0||quietRoad>0;
}
function preserve(before,next,fresh=false){
 const prior=stored(before);
 if(!fresh&&prior&&scope(before)===scope(next))next[field]=structuredClone(prior);
 else delete next[field];
}
return {field,handles,roster,demandedToll,start,recordDefeats,settle,failLostChildRescues,lostChildRescues,owns,active,blocksSearchReward,offer,choose,watchtowerPending,rollBonus,takeRollBonus,addQuietRoadIncrease,forgetQuietRoadIncreases,cancelPendingIncreases,preserve,armWarDrums,warDrumsArmed,warDrumsEncounter};
});
