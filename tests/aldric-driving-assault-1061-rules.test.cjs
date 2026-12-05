'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const A=require('../public/aldric-driving-assault-1061.js');
const W=require('../public/enemy-world-v1074.js');
function setup(){
 const enemy={name:'Goblin Raider',enemyId:'E001',hp:6,conditions:[],roomEnemyId3301:'opponent'};
 return {round:1,phase:'Hero Phase',partyHeroes:['Aldric'],activeHero:'Aldric',hp:12,actions:2,hero:{x:0,y:0},
  campaign:{instanceId32537:'driving-assault',currentQuest:'Q003',day:1,questStatus:{Q003:'Available'}},
  heroHand:[{id:A.cardId,uid:'driving-card',speed:'Action',cost:2}],heroDiscard:[],
  tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:1},enemies:[]},'1,0':{id:'L001',name:'Forest Path',edges:{W:1,E:1},enemies:[enemy]},
   '2,0':{id:'L003',name:'Woodland Clearing',edges:{W:1,E:{blocked:true}},enemies:[]},
   '3,0':{id:'L007',name:'Abandoned Campsite',edges:{W:1},enemies:[]}}};
}
function move(g,tileKey='1,0'){
 return A.move(g,'Aldric',{cardUid:'driving-card',tileKey},{turnHero:'Aldric',commandId:'paid-card'});
}
test('Driving Assault moves before its exact Attack, then optionally moves only the damaged Enemy through a legal connection',()=>{
 const g=setup();
 assert.deepEqual(A.moves(g,'Aldric','driving-card',{turnHero:'Aldric'}).map(row=>row.key),['1,0']);
 assert.equal(move(g).cost,2);assert.deepEqual(g.hero,{x:1,y:0});
 assert.equal(g.actions,0);assert.deepEqual(g.heroHand,[]);assert.deepEqual(g.heroDiscard.map(card=>card.uid),['driving-card']);
 assert.ok(move(g).error);assert.equal(A.current(g).stage,'attack');
 const state=structuredClone(g);
 assert.ok(A.choose(state,'Aldric',{moveId:'paid-card',tileKey:null},{turnHero:'Aldric'}).error);
 assert.equal(A.attack(state,'Aldric',{id:'fake',enemyId:'opponent'},{turnHero:'Aldric'}),null);
 assert.ok(A.attack(state,'Aldric',{id:'paid-card',enemyId:'opponent'},{turnHero:'Aldric'}));
 const en=state.tiles['1,0'].enemies[0];
 const hit=W.damageEnemy(state,en,2,{attackerId:'Aldric',attackerKind:'hero',isAttack:true});
 assert.equal(A.finishAttack(state,'Aldric',{id:'paid-card',enemyId:'opponent',eventId:'only-strike',damage:hit.damage}).stage,'enemyMove');
 assert.deepEqual(A.destinations(state,'Aldric').map(row=>row.key).sort(),['0,0','2,0']);
 assert.ok(A.choose(state,'Aldric',{moveId:'paid-card',tileKey:'3,0'},{turnHero:'Aldric'}).error);
 const chosen=A.choose(state,'Aldric',{moveId:'paid-card',tileKey:'2,0'},{turnHero:'Aldric'});
 assert.equal(chosen.drivingAssault.stage,'finished');
 assert.equal(state.tiles['2,0'].enemies[0].hp,4);assert.equal(state.tiles['1,0'].enemies.length,0);
 assert.deepEqual(state.hero,{x:1,y:0});
 assert.ok(A.choose(state,'Aldric',{moveId:'paid-card',tileKey:'0,0'},{turnHero:'Aldric'}).error);
});
test('Driving Assault preserves an illegal declaration and offers no Enemy Move after no damage',()=>{
 for(const deny of [
  g=>{g.actions=1},g=>{g.conditions=['Rooted']},g=>{g.tiles['0,0'].edges.E={blocked:true}},
  g=>{g.tiles['1,0'].enemies[0].conditions=['Hidden']},
 ]){
  const g=setup();W.state(g);W.all(g);deny(g);const before=structuredClone(g);
  assert.ok(move(g).error);assert.deepEqual(g,before);
 }
 const g=setup();move(g);
 assert.equal(A.finishAttack(g,'Aldric',{id:'paid-card',enemyId:'opponent',eventId:'prevented',damage:0}).stage,'finished');
 assert.deepEqual(A.destinations(g,'Aldric'),[]);
});
