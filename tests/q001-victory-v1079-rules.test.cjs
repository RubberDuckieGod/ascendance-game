'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const V=require('../server/q001-victory-v1079.js');
const make=()=>({round:3,phase:'Hero Phase',partyHeroes:['Garruk','Malachar'],heroRuntimeStates:{Garruk:{hp:8},Malachar:{hp:6}},campaign:{instanceId32537:'q001-test',currentQuest:'Q001',activeEvent:'WE001',day:1,questStatus:{Q001:'Available'},q001:{villagers:2,rescued:2,lost:0,fires:1,lookoutRevealed:true,captainSpawned:true,captainDefeated:false,resolved:false},history:[],downtime:false},tiles:{'0,0':{id:'L000',enemies:[]},'1,0':{id:'L006',enemies:[]}},gold:10,xp:{Garruk:0,Malachar:0},levels:{Garruk:1,Malachar:1},reputation:0,inventory:{Garruk:[],Malachar:[]},equipmentDecks:{Common:['EQ001']},partyQuestItems:[],adventureLog:[]});
const opts={now:'2026-11-30T00:00:00.000Z',random:()=>0,actor:'Garruk'};
test('committed captain defeat settles victory, rewards, and next day exactly once',()=>{
 const g=make(),original=structuredClone(g),r=V.settle(g,opts);
 assert.equal(r.error,undefined);assert.equal(r.changed,true);assert.ok(r.receipt);
 assert.deepEqual(g,original);
 const c=r.game.campaign;
 assert.equal(c.questStatus.Q001,'Completed');assert.equal(c.q001.resolved,true);assert.equal(c.q001.captainDefeated,true);assert.equal(c.lastQuestOutcome.outcome,'Completed');assert.equal(c.day,2);assert.equal(c.history.length,1);assert.equal(c.afterQuestExplore32920.active,true);assert.equal(c.downtime,false);
 assert.equal(r.game.gold,85);assert.equal(r.game.xp.Garruk,100);assert.equal(r.game.xp.Malachar,100);assert.equal(r.game.reputation,1);
 assert.equal(V.settle(r.game,opts).changed,false);
});
test('any living Captain blocks settlement, including canonical ID and legacy name',()=>{
 for(const en of [{enemyId:'E006',hp:1},{type:'Captain',hp:1},{name:'Goblin Captain',hp:1}]){
  const g=make();g.tiles['1,0'].enemies.push(en);assert.equal(V.settle(g,opts).changed,false);
 }
});
test('missing spawn, lookout, or map evidence cannot award a victory',()=>{
 for(const key of ['captainSpawned','lookoutRevealed']){
  const g=make();g.campaign.q001[key]=false;assert.equal(V.settle(g,opts).changed,false);
 }
 const g=make();delete g.tiles['1,0'];assert.equal(V.settle(g,opts).changed,false);
});
test('Captain death persists without premature completion when villagers are not rescued',()=>{
 const g=make();Object.assign(g.campaign.q001,{villagers:3,rescued:1});
 const r=V.settle(g,opts);assert.equal(r.changed,true);assert.equal(r.receipt,undefined);assert.equal(r.game.campaign.q001.captainDefeated,true);assert.equal(r.game.gold,10);
 Object.assign(r.game.campaign.q001,{villagers:2,rescued:2});
 const won=V.settle(r.game,opts);assert.ok(won.receipt);assert.equal(won.game.gold,85);
});
test('five fires or a defeated party cannot win',()=>{
 const fire=make();fire.campaign.q001.fires=5;assert.equal(V.ready(fire),false);
 const dead=make();dead.heroRuntimeStates.Garruk.hp=0;dead.heroRuntimeStates.Malachar.hp=0;assert.equal(V.ready(dead),false);
});
test('saving all villagers awards the extra fifteen gold',()=>{
 const g=make();Object.assign(g.campaign.q001,{villagers:0,rescued:4});const r=V.settle(g,opts);assert.ok(r.receipt);assert.equal(r.game.gold,100);
});
test('a Hero revived before victory is recorded in its current instance and a still-Downed Hero is omitted',()=>{
 const g=make();
 g.campaign.partyStash1061={campaignId:'q001-test',items:[],receipts:{},heroInstances:{Garruk:2},replacements:{}};
 g.campaign.heroFates={Garruk:{status:'Survived',quest:'Q001',day:1},Malachar:{status:'Downed',quest:'Q001',day:1}};
 g.heroRuntimeStates.Malachar.hp=0;
 const won=V.settle(g,opts);
 assert.deepEqual(won.receipt.heroInstances1061,{Garruk:2});
 assert.deepEqual(won.game.campaign.heroFates,g.campaign.heroFates);
 assert.equal(won.game.xp.Malachar,g.xp.Malachar);
});
test('day five completes into downtime without advancing beyond the event limit',()=>{
 const g=make();g.campaign.day=5;const r=V.settle(g,opts);assert.ok(r.receipt);assert.equal(r.game.campaign.day,5);assert.equal(r.game.campaign.downtime,true);assert.equal(r.game.campaign.afterQuestExplore32920.active,false);
});
test('late patches cannot undo committed completion, and explicit downtime remains possible',()=>{
 const r=V.settle(make(),opts);assert.ok(r.receipt);
 const stale=make();V.preserve(r.game,stale);assert.equal(stale.campaign.questStatus.Q001,'Completed');assert.equal(stale.campaign.day,2);assert.equal(stale.campaign.history.length,1);
 const dismissal=structuredClone(r.game);dismissal.campaign.downtime=true;dismissal.campaign.afterQuestExploreDismissed32920.Q001=true;
 V.preserve(r.game,dismissal);assert.equal(dismissal.campaign.downtime,true);assert.equal(dismissal.campaign.afterQuestExplore32920.active,false);assert.equal(dismissal.campaign.questStatus.Q001,'Completed');
});
