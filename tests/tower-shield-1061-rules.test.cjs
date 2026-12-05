'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/tower-shield-1061.js');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');
const state=()=>({campaign:{instanceId32537:'tower-shield',currentQuest:'Q003'},partyHeroes:['Aldric','Lyra'],
 phase:'Hero Phase',activeHero:'Aldric',round:1,hp:12,actions:3,hero:{x:0,y:0},lyra:{x:0,y:0,hp:9},
 equipped:{Aldric:{Shield:'EQ079'}},tiles:{'0,0':{id:'L001',edges:{E:1},enemies:[]},'1,0':{id:'L003',edges:{W:1},enemies:[]}}});

test('Bulky charges the first Move Action, even when granted, and resets on next activation',()=>{
 const g=state();S.heroStart(g,'Aldric');
 assert.equal(T.cost(g,'Aldric'),1);
 assert.equal(W.moveCost(g,'Aldric','1,0',{forced:true,moveAction:true}).cost,0);
 assert.equal(W.moveCost(g,'Aldric','1,0',{free:true}).cost,0,'Special Move is independent of the ordinary Move Action');
 assert.equal(W.moveCost(g,'Aldric','1,0',{free:true,moveAction:true}).cost,1);
 assert.equal(W.moveCost(g,'Aldric','1,0',{moveAction:true}).cost,1);
 assert.equal(T.record(g,'Aldric'),true);assert.equal(T.record(g,'Aldric'),false);
 assert.equal(T.cost(JSON.parse(JSON.stringify(g)),'Aldric'),0);
 const stale=structuredClone(g);delete stale[T.field];T.preserve(g,stale);
 assert.equal(T.cost(stale,'Aldric'),0);
 S.heroEnd(g,'Aldric');g.round++;S.heroStart(g,'Aldric');
 assert.equal(T.cost(g,'Aldric'),1);
});

test('Fortress rejects Knocked Down and actual Push, but permits Pull and unrelated conditions',()=>{
 const g=state();assert.deepEqual(S.application(g,'Knocked Down',{game:g,hero:'Aldric'}),{allowed:false,blockedBy:'Tower Shield — Fortress'});
 assert.equal(S.application(g,'Stunned',{game:g,hero:'Aldric'}).allowed,true);
 assert.equal(W.moveUnit(g,{type:'moveHero',targetId:'Aldric',toKey:'1,0',forced:true,ability:'BoarCharge'}),false);
 assert.deepEqual(S.position(g,'Aldric'),{x:0,y:0});
 assert.equal(W.moveUnit(g,{type:'moveHero',targetId:'Aldric',toKey:'1,0',forced:true,ability:'ReelIn'}),true);
 assert.deepEqual(S.position(g,'Aldric'),{x:1,y:0});
 assert.equal(T.cost(g,'Aldric'),1);
});

test('Tower Shield grants only living co-located allies the Cover source for a ranged attack',()=>{
 const g=state();
 assert.equal(T.cover(g,'Lyra',true),'Aldric');assert.equal(T.cover(g,'Lyra',false),null);assert.equal(T.cover(g,'Aldric',true),null);
 g.hero.x=1;assert.equal(T.cover(g,'Lyra',true),null);
 g.hero.x=0;g.hp=0;assert.equal(T.cover(g,'Lyra',true),null);
});

test('Tower Shield applies one Cover Armor before numeric and total Armor Ignore without stacking or bypassing Dirty Tricks',()=>{
 const g=state();g.partyHeroes.push('Seraphine');g.seraphine={x:0,y:0,hp:10};g.equipped.Seraphine={Shield:'EQ079'};
 const armor=(opts={})=>T.incomingArmor(g,'Lyra',{baseArmor:2,ranged:true,...opts});
 assert.deepEqual(armor(),{armor:3,coverSource:'Aldric'});
 assert.deepEqual(armor({ignoreArmor:1}),{armor:2,coverSource:'Aldric'});
 assert.deepEqual(armor({ignoreArmor:99}),{armor:0,coverSource:'Aldric'});
 assert.deepEqual(armor({defenseSuppressed:true}),{armor:2,coverSource:null});
 assert.deepEqual(armor({ranged:false}),{armor:2,coverSource:null});
 g.equipped.Seraphine.Shield=null;g.equipped.Lyra={Shield:'EQ079'};
 assert.deepEqual(T.incomingArmor(g,'Aldric',{baseArmor:3,ranged:true}),{armor:4,coverSource:'Lyra'});
 g.equipped.Lyra.Shield=null;
 assert.deepEqual(T.incomingArmor(g,'Aldric',{baseArmor:3,ranged:true}),{armor:3,coverSource:null});
 g.campaign.heroFates={Aldric:{status:'Lost'}};
 assert.deepEqual(armor(),{armor:2,coverSource:null});
 g.campaign.heroFates={};delete g.hero.x;
 assert.deepEqual(armor(),{armor:2,coverSource:null});
});

const F=require('../public/first-visit-rules-v1061.js');
const visitEnv={turnHero:'Aldric',requireActive:true,random:()=>0.5};
function visitFixture(id,{actions=3,allyActions=3,difficult=false,roadSpent=false}={}){
 const g=state();g.round=3;g.actions=actions;g.lyra.x=1;g.lyra.actions=allyActions;
 Object.assign(g.tiles['0,0'],{id,name:id,terrain:'Road',can:['Road'],visited:false,revealed:true,
  traits:difficult?['Difficult Terrain']:[]});
 Object.assign(g.tiles['1,0'],{name:'Adjacent Road',terrain:'Road',can:['Road'],visited:true,revealed:true});
 if(roadSpent)g.tiles['0,0'].royalHighwayRound1063=g.round;
 if(id==='L219')g.equipped={Lyra:{Shield:'EQ079'}};
 S.heroStart(g,'Aldric');
 assert.equal(F.entry(g,'0,0','Aldric'),true);
 return g;
}
function chooseVisit(g,id){return F.execute(g,'Aldric',{feature:id,action:'choose',option:id==='L219'?1:0,target:'Aldric'},visitEnv)}
function finishVisit(g,id){return F.execute(g,'Aldric',{feature:id,action:'pick',indices:[0]},visitEnv)}

test('The Paved Shoulder applies Bulky after the Royal Highway waiver is used, and the unused waiver still counts the Move',()=>{
 for(const spent of [false,true]){
  const g=visitFixture('L052',{roadSpent:spent});
  assert.match(chooseVisit(g,'L052').pending.options[0],spent?/1 additional Action/:/^Move to Adjacent Road$/);
  assert.equal(finishVisit(g,'L052').fvMove.to,'1,0');
  assert.equal(g.actions,spent?2:3);
  assert.equal(S.moveActionsUsed(g,'Aldric'),1);assert.equal(T.cost(g,'Aldric'),0);
  assert.equal(g.tiles['0,0'].royalHighwayRound1063,g.round);
 }
});

test('Hard-Packed Ridge pays its Bulky and Difficult Terrain costs but Heavy counts the two Move Actions only',()=>{
 const g=visitFixture('L207',{difficult:true});g.equipped.Aldric.Armor='EQ091';
 assert.match(chooseVisit(g,'L207').pending.options[0],/2 additional Actions/);
 assert.equal(finishVisit(g,'L207').fvMove.to,'1,0');
 assert.equal(g.actions,1);assert.equal(S.moveActionsUsed(g,'Aldric'),2);
 assert.match(S.heavyMoveError(g,'Aldric'),/at most two/);
 const insufficient=visitFixture('L207',{difficult:true,actions:1});
 const noSpend=structuredClone(insufficient);assert.ok(chooseVisit(insufficient,'L207').error);assert.deepEqual(insufficient,noSpend);
});

test('Buried Step spends one Action from the initiator and the moved ally pays their first Bulky, once in that activation',()=>{
 const g=visitFixture('L219');
 assert.match(chooseVisit(g,'L219').pending.options[0],/Lyra moves here \(pays 1 extra Action\)/);
 assert.deepEqual(finishVisit(g,'L219').fvMove,{hero:'Lyra',from:'1,0',to:'0,0'});
 assert.equal(g.actions,2);assert.equal(g.lyra.actions,2);
 assert.equal(S.moveActionsUsed(g,'Aldric'),0);assert.equal(S.moveActionsUsed(g,'Lyra','Aldric'),1);
 assert.equal(T.cost(g,'Lyra','Aldric'),0);
 const stale=structuredClone(g);delete stale[T.field];T.preserve(g,stale);
 assert.equal(T.cost(stale,'Lyra','Aldric'),0);
 g.activeHero='Lyra';S.heroStart(g,'Lyra');assert.equal(T.cost(g,'Lyra'),1);
 const noAction=visitFixture('L219',{allyActions:0});
 assert.ok(chooseVisit(noAction,'L219').error);assert.equal(noAction.actions,3);
});
