/* EN003 Scout Patrol roster, combat result, and optional top-card choice. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(()=>node?require('./enemy-world-v1074.js'):root.ascEnemyWorld1074);
 if(node)module.exports=api;else root.ascScoutPatrol1061=api;
})(globalThis,world=>{
'use strict';

const field='scoutPatrol1061';
const printed=[['E004'],['E004','E004'],['E004','E004','E001'],['E011','E004','E004']];
const scope=g=>JSON.stringify([g?.campaign?.instanceId32537||'',g?.campaign?.currentQuest||'',g?.campaign?.questAttempt||0,g?.questTransitionAuthority33626?.epoch||0]);
const stored=g=>g?.[field]?.scope===scope(g)?g[field]:null;
const rows=g=>Object.values(stored(g)?.entries||{});
const closed=g=>g.phase==='Defeat'||g.campaign?.downtime||g.campaign?.campaignEnded||g.campaign?.lastQuestOutcome?.quest===g.campaign?.currentQuest&&g.campaign?.lastQuestOutcome?.outcome==='Failed';
const state=g=>stored(g)||(g[field]={scope:scope(g),entries:{},rollBonus:0});
const serial=p=>String(p.encounterSerial33621);
const matchesEnemy=(enemy,id)=>enemy.roomEnemyId3301===id||enemy.enemyUid1074===id;

function roster(band,partySize){
 const enemies=printed[band].slice();
 if(partySize===1&&enemies.length>1)enemies.splice(enemies.lastIndexOf('E004'),1);
 else if(partySize>2)enemies.push(...Array(Math.min(2,partySize-2)).fill('E004'));
 return enemies;
}

function start(g,p,receipt,spawned){
 const active=state(g),id=serial(p);
 if(Object.hasOwn(active.entries,id))return;
 const map=world().all(g,true);
 const ids=spawned.map(row=>row.roomEnemyId);
 active.entries[id]={id,token:'ENC1070-'+receipt,hero:p.hero||p.origin?.hero,enemyIds:ids,
  scoutIds:ids.filter(id=>map.some(({en})=>matchesEnemy(en,id)&&world().enemyId(en)==='E004')),
  defeatedIds:[],escapedIds:[],card:structuredClone(p.card),stage:'combat'};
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
function note(g,text){
 const log=g.adventureLog??=[];
 log.unshift('Scout Patrol: '+text);
 if(log.length>1000)log.length=1000;
}
function discard(g,row){
 if(!row.card)return;
 (g.encDiscard??=[]).push(row.card);
 delete row.card;
}
function settle(g){
 if(closed(g))return [];
 const open=rows(g).filter(row=>row.stage==='combat');
 if(!open.length)return [];
 const map=world().all(g,true).map(({en})=>en),results=[];
 for(const row of open){
  const found=id=>map.find(en=>matchesEnemy(en,id));
  const escaped=row.scoutIds.filter(id=>!found(id)&&!row.defeatedIds.includes(id)&&!row.escapedIds.includes(id));
  if(escaped.length&&!row.escapedIds.length){
   state(g).rollBonus++;
   note(g,'A Scout leaves play without being defeated. The next rolled Travel Encounter gains +1 Severity.');
  }
  row.escapedIds.push(...escaped);
  if(row.enemyIds.some(id=>Number(found(id)?.hp)>0))continue;
  if(g.activeEncounter320?.token===row.token)g.activeEncounter320=null;
  if(row.enemyIds.every(id=>row.defeatedIds.includes(id))){
   row.stage=g.encDeck?.length?'choice':'resolved';
   g.gold=Number(g.gold||0)+10;
   note(g,'The party gains 10 Gold.');
   results.push({cardId:'EN003',name:'Scout Patrol',hero:row.hero,gold:10});
  }else row.stage='failed';
  if(row.stage!=='choice')discard(g,row);
 }
 return results;
}
const fingerprint=card=>JSON.stringify(card);
function offer(g,hero){
 if(closed(g)||!g.encDeck?.length)return null;
 const row=rows(g).find(entry=>entry.stage==='choice'&&entry.hero===hero),top=g.encDeck[0];
 return row?{id:row.id,top:top.name,expected:fingerprint(top)}:null;
}
function choose(g,hero,{receipt,expected,choice}){
 const actual=offer(g,hero);
 if(!actual||actual.id!==receipt||actual.expected!==expected||!['keep','bottom'].includes(choice))return {error:'Use your current Scout Patrol top-card choice.'};
 if(choice==='bottom')g.encDeck.push(g.encDeck.shift());
 const row=stored(g).entries[receipt];
 row.stage='resolved';
 discard(g,row);
 note(g,choice==='bottom'?'The top Encounter goes to the bottom of the deck.':'The top Encounter stays in place.');
 return {changed:true,fullStateChanged:true};
}
function rollBonus(g){return Number(stored(g)?.rollBonus||0)}
function takeRollBonus(g){
 const value=rollBonus(g);
 if(value)stored(g).rollBonus=0;
 return value;
}
function preserve(before,next,fresh=false){
 const prior=stored(before);
 if(!fresh&&prior&&scope(before)===scope(next))next[field]=structuredClone(prior);
 else delete next[field];
}
return {field,roster,start,recordDefeats,settle,owns,active,blocksSearchReward,offer,choose,rollBonus,takeRollBonus,preserve};
});
