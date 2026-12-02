'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../public/mechanics-rules-33621.js'),S=require('../public/status-rules-33627.js');

function fixture(id,qty=1){
 return {round:2,phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:5,maxHp:12,actions:3,conditions:[],
  lyra:{x:0,y:0,hp:3,maxHp:8,actions:0,conditions:['Weakened','Poisoned']},
  campaign:{currentQuest:'Q003',heroFates:{}},tiles:{'0,0':{id:'L001',enemies:[]}},
  inventory:{Aldric:[{kind:'loot',id,key:'loot:'+id,qty}],Lyra:[]},lootDiscard:['LT004'],
  heroDeck:[{id:'H001-001',uid:'physical-top'},{id:'H001-002',uid:'next'}],heroHand:[{id:'H001-003',uid:'already-held'}],heroDiscard:[],
  lyraDeck:[{id:'H002-001',uid:'other-top'}],lyraHand:[],lyraDiscard:[]};
}
const use=(g,id,targetHero='Aldric')=>M.action(g,'Aldric',id==='LT011'?'STAMINA_DRAUGHT':'RECOVERY_CONSUMABLE',{itemKey:'loot:'+id,targetHero});

test('Restorative Tonic clears exact Weakened and heals only its eligible recipient, including a full Health cleanse',()=>{
 const g=fixture('LT007',2);
 S.recordApplication(g.lyra,'Weakened',{round:g.round});
 const first=use(g,'LT007','Lyra');
 assert.equal(first.cost,1);assert.equal(first.heal,1);assert.equal(first.targetHero,'Lyra');assert.equal(first.removedCondition,'Weakened');
 assert.equal(g.hp,5);assert.equal(g.lyra.hp,4);assert.deepEqual(g.lyra.conditions,['Poisoned']);
 assert.equal(g.lyra.statusDurations33628.Weakened,undefined);
 g.lyra.hp=8;g.lyra.conditions.push('Weakened');
 assert.equal(use(g,'LT007','Lyra').heal,0);assert.equal(g.lyra.hp,8);assert.deepEqual(g.lyra.conditions,['Poisoned']);
 assert.equal(g.actions,1);assert.deepEqual(g.inventory.Aldric,[]);assert.deepEqual(g.lootDiscard,['LT004','LT007','LT007']);
});

test('Guarding Draught remains until removed alongside another independent temporary grant',()=>{
 const g=fixture('LT010',2);
 g.conditions=['Guarded'];S.recordApplication(g,'Guarded',{round:g.round,duration:'Until the end of the Round.'});
 assert.equal(use(g,'LT010').guarded,true);assert.equal(g.actions,2);assert.equal(S.has(g,'Guarded'),true);
 S.expire(g,'end',{round:g.round,token:'next'});S.expireRound(g,g.round);
 assert.equal(S.has(g,'Guarded'),true);assert.deepEqual(g.statusDurations33628.Guarded.sources.map(row=>row.source),['LT010']);
 assert.equal(use(g,'LT010').guarded,true);assert.equal(g.conditions.filter(status=>S.name(status)==='Guarded').length,1);
 assert.deepEqual(g.lootDiscard,['LT004','LT010','LT010']);
 S.remove(g,'Guarded');assert.equal(S.has(g,'Guarded'),false);
});

test('Emergency Supplies heal 2, draw one physical top card to the acting Hero, and preserve state after use',()=>{
 const g=fixture('LT029');
 const result=use(g,'LT029');assert.equal(result.cost,1);assert.equal(result.heal,2);assert.equal(result.cardsDrawn,1);
 assert.equal(g.hp,7);assert.equal(g.lyra.hp,3);assert.equal(g.actions,2);
 assert.deepEqual(g.heroHand.map(card=>card.uid),['already-held','physical-top']);
 assert.deepEqual(g.heroDeck.map(card=>card.uid),['next']);assert.deepEqual(g.lyraDeck.map(card=>card.uid),['other-top']);
 assert.deepEqual(g.inventory.Aldric,[]);assert.deepEqual(g.lootDiscard,['LT004','LT029']);
 const after=structuredClone(g);assert.ok(use(g,'LT029').error);assert.deepEqual(g,after);
});

test('Recovery consumables reject unavailable or out-of-turn Actions and targets without mutating resources',()=>{
 for(const id of ['LT007','LT010','LT029'])for(const patch of [g=>g.actions=0,g=>g.attackOnlyActions=3,g=>g.conditions=['Stunned'],
  g=>g.conditions=['Knocked Down'],g=>g.campaign.downtime=true,g=>g.phase='World Phase',g=>g.passedHeroes32521={Aldric:true},
  g=>g.inventory.Aldric=[],g=>g.hp=0]){
  const g=fixture(id);patch(g);const before=structuredClone(g);
  assert.ok(use(g,id).error);assert.deepEqual(g,before);
 }
 for(const patch of [g=>g.lyra.x=1,g=>g.campaign.heroFates.Lyra={status:'Lost'},g=>{g.lyra.hp=8;g.lyra.conditions=[]}] ){
  const g=fixture('LT007');patch(g);g.freeConsumable32526=true;
  const before=structuredClone(g);assert.ok(use(g,'LT007','Lyra').error);assert.deepEqual(g,before);
 }
});

test('Stamina Draught discards the supplied physical copy and waives payment only when granted explicitly',()=>{
 const g=fixture('LT011');g.actions=0;g.freeConsumable32526=true;
 const before=structuredClone(g);
 assert.ok(M.action(g,'Aldric','STAMINA_DRAUGHT',{itemKey:'wrong'}).error);
 assert.deepEqual(g,before);
 assert.deepEqual(use(g,'LT011'),{cost:0,granted:1});
 assert.equal(g.actions,1);assert.equal(g.freeConsumable32526,false);
 assert.deepEqual(g.inventory.Aldric,[]);assert.deepEqual(g.lootDiscard,['LT004','LT011']);
});
