'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const Q=require('../public/quest-transition-rules-33626.js');

function fixture(id,solo=false){
 const event=id==='Q069'?'WE023':'WE022';
 const g={phase:'Hero Phase',round:3,activeHero:'Aldric',hp:12,actions:8,conditions:[],hero:{x:0,y:0},
  lyra:{hp:8,x:0,y:0,conditions:['Inspired']},partyHeroes:solo?['Aldric']:['Aldric','Lyra'],partyQuestItems:[],
  campaign:{currentQuest:id,activeEvent:event,day:2,questStatus:{[id]:'Available'},c6Sunfall:3},tiles:{}};
 const tile=(loc,enemies=[])=>({id:loc,revealed:true,enemies});
 if(id==='Q069'){
  g.campaign.c56Quest=Q.eclipseGateSetup(g).quest;
  g.tiles={'0,0':tile('L227',[{enemyId:'E123',hp:37,armor:4,max:37},{enemyId:'E119',hp:20}]),'1,0':tile('L229')};
 }else{
  const loc=id==='Q065'?'L220':'L223',max=id==='Q065'?1:2;
  const ids=[loc+'#0',loc+'#1',...(solo?[]:[id==='Q065'?'L220#2':'L224#0'])];
  g.campaign.c56Quest={id,resolved:false,flags:{},objectives:Object.fromEntries(ids.map(id=>[id,{loc:id.split('#')[0],max,hp:max}]))};
  g.tiles={'0,0':tile(loc),'1,0':tile(id==='Q065'?'L218':'L224',
   id==='Q065'?[{enemyId:'E116',hp:16},{enemyId:'E110',roomEnemyId3301:'spirit',hp:13}]:[])};
 }
 return g;
}
function pay(g,objectiveId){return W.resolveCovenantObjective(g,'Aldric',{tileKey:W.key(g.hero),objectiveId});}

for(const solo of [true,false])test('LT187 Q065 settles '+(solo?'two solo':'three party')+' paid Shrines and only cleanses a harmful Status',()=>{
 const g=fixture('Q065',solo),q=g.campaign.c56Quest;
 g.conditions=['Inspired','Weakened'];
 g.tiles['0,0'].enemies.push({enemyId:'E118',hp:16});
 assert.match(pay(g,'L220#0').error,/Clear this Location/);
 assert.equal(g.actions,8);
 g.tiles['0,0'].enemies=[];
 g.attackOnlyActions=8;
 assert.match(pay(g,'L220#0').error,/1 general Action/);
 g.attackOnlyActions=0;
 assert.equal(pay(g,'L220#0').removedStatus,'Weakened');
 assert.deepEqual(g.conditions,['Inspired']);
 assert.match(pay(g,'L220#0').error,/living Echo Shrine/);
 const second=pay(g,'L220#1');
 assert.equal(second.pacified,'spirit');
 assert.deepEqual(g.tiles['1,0'].enemies.map(W.enemyId),['E116']);
 assert.equal(second.completed,solo);
 if(!solo)assert.equal(pay(g,'L220#2').completed,true);
 assert.equal(W.q065Victory(g),true);
 assert.equal(g.campaign.c6Sunfall,3);
 assert.deepEqual(g.partyQuestItems,[]);
 const stale=fixture('Q065',solo);
 assert.match(W.covenantValidatePhase(stale,g),/paid Hero Actions/);
 W.preserve(g,stale);
 assert.deepEqual(stale.campaign.c56Quest.objectives,q.objectives);
});

test('LT187 Q066 physically removes one opening Mirror Ward with the Seal',()=>{
 for(const items of [[],[{id:'LT187',qty:0}],['LT187']]){
  const g=fixture('Q066');
  g.partyQuestItems=items;
  const held=items[0]==='LT187';
  assert.equal(W.q066WardAid(g),held);
  assert.equal(W.q066WardAid(g),false);
  assert.equal(W.q066WardRemoved(g),held);
  const wards=g.campaign.c56Quest.objectives;
  assert.deepEqual(Object.values(wards).map(ward=>ward.hp),held?[0,2,2]:[2,2,2]);
  assert.equal(wards['L223#0'].removedByLT187===true,held);
  assert.deepEqual(g.partyQuestItems,items);
 }
});

test('LT187 Q069 waives only the first paid Anchor spawn and keeps the physical Seal and opening Champion',()=>{
 for(const held of [true,false]){
  const g=fixture('Q069'),q=g.campaign.c56Quest;
  g.partyQuestItems=held?['LT187']:[{id:'LT187',qty:0}];
  g.campaign.c6OasisCovenant=true;
  g.conditions=['Inspired'];g.hp=12;
  assert.equal(W.enemyArmor(g,g.tiles['0,0'].enemies[0]),2);
  assert.equal(pay(g,'L227#0').afterHp,1);
  const first=pay(g,'L227#0');
  assert.equal(first.ordinal,1);
  assert.equal(W.enemyArmor(g,g.tiles['0,0'].enemies[0]),1);
  assert.equal(first.oasisCancelled===true,held);
  assert.equal(q.flags.oasisCancelUsed,held);
  assert.deepEqual(g.tiles['0,0'].enemies.map(W.enemyId),held?['E123','E119']:['E123','E119','E119']);
  assert.equal(pay(g,'L227#1').afterHp,1);
  assert.equal(pay(g,'L227#1').ordinal,2);
  assert.deepEqual(g.conditions,[]);
  assert.deepEqual(g.lyra.conditions,[]);
  g.hero.x=1;
  assert.equal(pay(g,'L229#0').afterHp,1);
  assert.equal(pay(g,'L229#0').spawnedEnemyId,'E119');
  assert.equal(pay(g,'L229#1').afterHp,1);
  assert.ok(pay(g,'L229#1').activationUid);
  assert.deepEqual(g.tiles['1,0'].enemies.map(W.enemyId),['E119']);
  assert.deepEqual(g.partyQuestItems,held?['LT187']:[{id:'LT187',qty:0}]);
  assert.equal(W.q069Victory(g),false);
  assert.equal(W.state(g).pending[0].ability,'Q069.AnchorBreak');
 }
});

test('Q069 authored opening preserves Prism damage, exact solo count and party reinforcements',()=>{
 for(const size of [1,2,3,4]){
  const g={partyHeroes:['Aldric','Lyra','Garruk','Rowan'].slice(0,size),partyQuestItems:['LT188','LT187'],campaign:{c6Sunfall:6}};
  const {quest,enemyIds,boostedIds}=Q.eclipseGateSetup(g);
  assert.equal(quest.objectives['L227#0'].hp,1);
  assert.equal(quest.flags.oasisCancelUsed,false);
  assert.equal(Object.keys(quest.objectives).length,size===1?3:4);
  assert.deepEqual(enemyIds,['E123','E122','E119',...(size>=3?['E119']:[]),...(size>=4?['E122']:[])]);
  assert.deepEqual(boostedIds,['E122','E119']);
 }
});
