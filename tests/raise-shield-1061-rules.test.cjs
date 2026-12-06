'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../room-brace-reaction-1061.js');
const W=require('../public/enemy-world-v1074.js');

const shield={id:'H001-007',uid:'physical-raise-shield',speed:'Reaction',cost:1};
function fixture(){
 const enemy={type:'E001',name:'Goblin Raider',hp:6,range:0,roomEnemyId3301:'raider',enemyUid1074:'raider-1',
  enemyState1074:{activationSerial:0},conditions:[]};
 const tile={id:'L000',edges:{E:1},revealed:true,visited:true};
 return {partyHeroes:['Aldric'],phase:'Hero Phase',round:1,hp:12,actions:1,hero:{x:0,y:0},heroHand:[{...shield}],heroDiscard:[],heroDeck:[],
  tiles:{'0,0':{...tile,enemies:[enemy]},'1,0':{...tile,id:'L001',edges:{W:1},enemies:[]}},
  campaign:{instanceId32537:'raise-shield',currentQuest:'Q001',day:1}};
}
function evidence(game){return {hitId:`${W.phaseToken(game)}:raider-1:1/1`,heroKey:'0,0',enemyKey:'0,0'}}

test('Raise Shield qualifies on its own with one saved general Action and one exact held card',()=>{
 const game=fixture(),source=evidence(game);
 for(const options of [{},{immediateEnemyId:'raider'}]){
  assert.deepEqual(R.raiseShield(game,'raider',shield.uid,source,options),{
   shieldUid:shield.uid,enemyId:'raider',enemyName:'Goblin Raider',hitId:source.hitId,
  });
 }
 assert.equal(game.actions,1);assert.deepEqual(game.heroHand,[shield]);assert.deepEqual(game.heroDiscard,[]);
});

test('Raise Shield refuses a stale or unrelated trigger, a different or duplicated card, and an unavailable Reaction',()=>{
 const game=fixture(),source=evidence(game);
 for(const bad of [{...source,hitId:`${W.phaseToken(game)}:raider-1:0/1`},{...source,heroKey:'1,0'},
  {...source,enemyKey:'1,0'},{...source,command:{}},undefined])assert.equal(R.raiseShield(game,'raider',shield.uid,bad),null);
 assert.equal(R.raiseShield(game,'raider',shield.uid,source,{immediateEnemyId:'other-enemy'}),null);
 assert.equal(R.raiseShield(game,'raider','another-card',source),null);
 for(const update of [{conditions:['Stunned']},{hp:0},{actions:0},{attackOnlyActions:1},{heroHand:[{...shield},{...shield}]},
  {heroHand:[{...shield,id:'H001-010'}]},{heroHand:[{...shield,cost:0}]},{heroHand:[{...shield,speed:'Action'}]}]){
  assert.equal(R.raiseShield({...game,...update},'raider',shield.uid,source),null);
 }
});

test('Raise Shield requires the accepted exact copy in discard after the Attack and rejects it in another zone',()=>{
 const game=fixture(),accepted=new Set([shield.uid]);
 assert.match(R.shieldDiscardError(game,accepted),/must discard/);
 const after={...game,heroHand:[],heroDiscard:[shield]};
 assert.equal(R.shieldDiscardError(after,accepted),null);
 assert.match(R.shieldDiscardError({...after,heroDeck:[shield]},accepted),/must discard/);
 assert.match(R.shieldDiscardError({...after,heroDiscard:[shield,shield]},accepted),/must discard/);
});

test('Raise Shield recognizes the Beastmaster’s actual commanded Attack and rejects a substitute order',()=>{
 const game=fixture(),commander={...W.C.byId.E007,enemyId:'E007',enemyUid1074:'beastmaster-1',roomEnemyId3301:'beastmaster',conditions:[]};
 const wolf={...W.C.byId.E020,enemyId:'E020',enemyUid1074:'wolf-1',roomEnemyId3301:'wolf',conditions:[]};
 game.tiles['0,0'].enemies=[commander,wolf];
 const hit={...evidence(game),hitId:`${W.phaseToken(game)}:beastmaster-1:1/1`,command:{
  ability:'E007.CrackTheWhip',sourceId:'beastmaster',sourceKey:'0,0',attackerFrom:'0,0',
 }};
 assert.ok(R.raiseShield(game,'wolf',shield.uid,hit));
 assert.ok(R.raiseShield(game,'wolf',shield.uid,hit,{immediateEnemyId:'beastmaster'}));
 assert.equal(R.raiseShield(game,'wolf',shield.uid,hit,{immediateEnemyId:'wolf'}),null);
 assert.equal(R.raiseShield(game,'wolf',shield.uid,{...hit,command:{...hit.command,ability:'E007.ReleaseTheBeasts'}}),null);
});
