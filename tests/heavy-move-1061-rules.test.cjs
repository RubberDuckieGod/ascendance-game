'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../public/status-rules-33627.js');
const W=require('../public/enemy-world-v1074.js');
const terrain=require('../public/encounter-effects-v1070.js');
const extras=require('../public/party-resources-v1058.js');
const free=require('../public/search-shortcut-rules-1061.js');
function game(armor='EQ091'){
 return {round:3,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric'],hero:{x:0,y:0},actions:4,hp:12,conditions:[],
  statusActivation33627:{start:'activation-1',moveActions1061:0},equipped:{Aldric:{Armor:armor}},
  campaign:{currentQuest:'Q003',instanceId32537:'heavy-move',questAttempt:1},
  tiles:{'0,0':{id:'L001',revealed:true,visited:true,edges:{E:true},enemies:[]},'1,0':{id:'L005',revealed:true,visited:true,edges:{W:true},enemies:[]}}};
}
const moveError=(g,count=1)=>S.heavyMoveError(g,'Aldric',count);
const used=g=>S.moveActionsUsed(g,'Aldric');
for(const armor of ['EQ091','EQ092'])test(`${armor} limits ordinary Move Actions to two in the actual activation and renews in a same-Round extra turn`,()=>{
 const g=game(armor);
 assert.equal(moveError(g,2),null);
 assert.equal(S.recordMoveActions(g,'Aldric'),true);assert.equal(used(g),1);
 assert.match(moveError(g,2),/at most two/);
 assert.equal(S.recordMoveActions(g,'Aldric'),true);assert.equal(used(g),2);
 assert.match(moveError(g),/at most two/);
 const reloaded=JSON.parse(JSON.stringify(g));assert.match(moveError(reloaded),/at most two/);
 S.heroEnd(g,'Aldric',{token:'activation-1'});S.heroStart(g,'Aldric',{baseActions:3,token:'activation-2'});
 assert.equal(g.round,3);assert.equal(used(g),0);assert.equal(moveError(g,2),null);
});
test('Forced displacement and special relocation do not consume ordinary Move Actions',()=>{
 const g=game();g.hero.x=1;W.heroMoved(g,'Aldric','0,0',{forced:true});assert.equal(used(g),0);
 g.hero.x=0;W.heroMoved(g,'Aldric','1,0');assert.equal(used(g),0);
 assert.equal(g.statusActivation33627.voluntaryMove1061,true);
});
test('A typed Encounter-hazard departure counts Difficult Terrain preparation and crossing once each, excluding the additional hazard Action',()=>{
 const g=game('EQ092');g.tiles['0,0'].traits=['Difficult Terrain'];
 g.encounterHazards1070={flood:{scope:extras.scope(g),receipt:'flood',tokens:[{id:'exit',kind:'flood-exit',tileKey:'0,0'}]}};
 assert.equal(terrain.moveHazard(g,'Aldric',{tileKey:'1,0'}).prepared,true);
 assert.deepEqual([used(g),g.actions,g.hero.x,g.difficultPrepared],[1,3,0,true]);
 assert.equal(terrain.moveHazard(g,'Aldric',{tileKey:'1,0'}).cost,2);
 assert.deepEqual([used(g),g.actions,g.hero.x,g.difficultPrepared],[2,1,1,false]);
 assert.match(moveError(g),/at most two/);
});
test('A pathfinder-granted ordinary Move still needs a Heavy Armor use, unlike unrelated free displacement',()=>{
 const g=game();g.inventory={Aldric:[{kind:'loot',id:'LT140',qty:1}]};g.actions=0;
 assert.equal(free.pathfinderPlan(g,'Aldric','1,0').total,0);
 S.recordMoveActions(g,'Aldric',2);
 assert.equal(free.pathfinderPlan(g,'Aldric','1,0'),null);
 assert.equal(free.pathfinderCanMove(g,'Aldric'),false);
});
