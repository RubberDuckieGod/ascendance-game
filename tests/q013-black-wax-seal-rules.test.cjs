'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const resources=require('../public/party-resources-v1058.js');
const source=require('../public/party-resource-sources-v1058.js');
const enemies=require('../public/enemy-catalog-v1074.js');

function game(){
 const g={
  phase:'Hero Phase',round:1,activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],
  hp:12,hero:{x:0,y:0},actions:3,lyra:{x:1,y:0,hp:8,actions:3},
  tiles:{
   '0,0':{id:'L055',name:'Abandoned Coach House',revealed:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L054',name:'Broken Road',revealed:true,edges:{W:true},enemies:[]},
  },
  campaign:{instanceId32537:'black-wax',currentQuest:'Q013',activeEvent:'WE005',questStatus:{Q013:'Available'},
   genericQuest:{id:'Q013',counters:{survivorsFreed:0,survivorsLost:0},flags:{coachSetup:true}}},
 };
 resources.award(g,'evidence',2,'search','road-evidence');
 return g;
}

const prepareEnemy=enemyId=>({...enemies.get(enemyId),enemyId});
const rescue=(g,hero='Aldric',location='0,0')=>source.rescueCaravanSurvivor(g,hero,{tileKey:location},{makeEnemy:prepareEnemy});

test('Q013 legally frees two Survivors before placing the exact Veiled Agent',()=>{
 const g=game();
 assert.match(rescue(g,'Lyra','1,0').error,/active Hero/);
 assert.equal(g.actions,3);
 assert.equal(rescue(g).rescued,1);
 assert.equal(g.actions,2);
 assert.equal(g.tiles['1,0'].enemies.length,0);
 const second=rescue(g);
 assert.equal(second.rescued,2);
 assert.equal(second.spawn,'1,0');
 assert.equal(g.actions,1);
 const [agent]=g.tiles['1,0'].enemies;
 assert.equal(agent.enemyId,'E036');
 assert.equal(source.caravanAmbushVictory(g),false);
 assert.equal(source.recordCaravanAmbushDefeat(g,{...prepareEnemy('E036'),hp:0},3),false);
 assert.equal(source.recordCaravanAmbushDefeat(g,agent,3),false);
 agent.hp=0;
 assert.equal(source.recordCaravanAmbushDefeat(g,agent,3),true);
 assert.equal(source.caravanAmbushVictory(g),true);
 assert.equal(source.recordCaravanAmbushDefeat(g,agent,3),false);
 assert.equal(source.caravanAmbushVictory(JSON.parse(JSON.stringify(g))),true);
});

test('Q013 preserves Actions when an outgoing connection is closed or only Attack Actions remain',()=>{
 const g=game();
 g.attackOnlyActions=3;
 assert.match(rescue(g).error,/general Action/);
 assert.equal(g.actions,3);
 g.attackOnlyActions=0;
 assert.equal(rescue(g).rescued,1);
 g.tiles['1,0'].edges.W=false;
 const before=structuredClone(g);
 assert.match(rescue(g).error,/legal connected/);
 assert.deepEqual(g,before);
});

test('Q013 restores a unique live legacy Agent and keeps an existing Seal without accepting a new claimed copy',()=>{
 const g=game();
 g.campaign.genericQuest.counters.survivorsFreed=2;
 g.campaign.genericQuest.flags.survivorCarriers=['Aldric','Aldric'];
 assert.equal(source.recoverLegacyCaravanAmbush(g),false);
 const agent=prepareEnemy('E036');g.tiles['1,0'].enemies.push(agent);
 assert.equal(source.recoverLegacyCaravanAmbush(g),true);
 assert.equal(source.caravanAmbushVictory(g),false);
 assert.equal(source.recoverLegacyCaravanAmbush(g),false);
 let next={partyQuestItems:['LT161','LT162','LT161']};
 source.preserveCaravanSeal(g,next);
 assert.deepEqual(next.partyQuestItems,['LT162']);
 g.partyQuestItems=['LT161'];next={partyQuestItems:['LT162','LT161','LT161']};
 source.preserveCaravanSeal(g,next);
 assert.deepEqual(next.partyQuestItems,['LT161','LT162']);
});

test('Q013 preserves each lost Survivor after a resolved Enemy Phase',()=>{
 const g=game();
 assert.equal(rescue(g).rescued,1);
 const next=structuredClone(g);
 next.hp=0;next.tiles['0,0'].enemies.push(prepareEnemy('E033'));
 source.preserveCaravanProgress(g,next,{phaseResult:true});
 assert.equal(next.campaign.genericQuest.counters.survivorsLost,1);
 assert.equal(source.caravanEndPhase(next),false);
 assert.equal(next.campaign.genericQuest.counters.survivorsLost,1);
 const stale=structuredClone(g);
 source.preserveCaravanProgress(next,stale);
 assert.equal(stale.campaign.genericQuest.counters.survivorsLost,1);
});
