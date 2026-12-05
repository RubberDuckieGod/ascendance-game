'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const World=require('../public/enemy-world-v1074.js');
const Recovery=require('../server/dragonfire-recovery-1061.js');

function fixture(){
 const target={id:'E001',roomEnemyId3301:'raider',hp:20,max:20};
 const source={id:'E005',roomEnemyId3301:'shaman',hp:8,max:8,enemyState1074:{activationSerial:2}};
 const game={round:2,phase:'Hero Phase',campaign:{currentQuest:'Q003'},tiles:{
  '0,0':{id:'L003',enemies:[target,source]},'1,0':{id:'L001',enemies:[]}}};
 const activationToken=World.phaseToken(game)+':shaman:3';
 const proof={targetId:'raider',afterHp:15,receipt:{eventId:'ember-strike'}};
 const witness={eventId:'ember-strike',sourceId:'shaman',targetId:'raider',tileKey:'0,0',activationToken,
  ability:'E005.TribalBlessing',beforeHp:15,afterHp:16};
 return {game,source,target,proof,witness};
}

test('LT147 accepts only the single printed Tribal Blessing after the approved strike',()=>{
 const {game,proof,witness}=fixture(),prior=structuredClone(game);
 const receipt=Recovery.settle(game,proof,witness);
 assert.deepEqual(receipt,{eventId:'ember-strike',sourceId:'shaman',targetId:'raider',
  activationToken:witness.activationToken,beforeHp:15,afterHp:16});
 assert.deepEqual(game,prior);
 assert.match(Recovery.settle(game,proof,witness,[receipt]).error,/does not match/);
});

for(const [label,change] of [
 ['wrong Ember event',({witness})=>witness.eventId='other'],
 ['no approved strike',data=>data.proof=null],
 ['increased healing amount',({witness})=>witness.afterHp=17],
 ['pre-heal HP above the approved limit',({witness})=>{witness.beforeHp=16;witness.afterHp=17}],
 ['wrong recipient',({witness})=>witness.targetId='other'],
 ['earlier activation',({witness})=>witness.activationToken=witness.activationToken.replace(/:3$/,':2')],
 ['already activated healer',({source,witness})=>source.enemyState1074.receipts={activationStart:witness.activationToken}],
 ['healer in a different Location',({game,source})=>{game.tiles['0,0'].enemies.pop();game.tiles['1,0'].enemies.push(source)}],
 ['source earlier in the activation order',({game})=>game.tiles['0,0'].enemies.reverse()],
 ['different printed healer',({source})=>source.id='E003'],
 ['wrong ability',({witness})=>witness.ability='E005.OrdinaryHealing'],
 ['different weakest lawful target',({game})=>game.tiles['0,0'].enemies.push({id:'E004',roomEnemyId3301:'weakest',hp:2,max:9})],
 ['recovery beyond capacity',({target,proof,witness})=>{target.hp=20;proof.afterHp=20;witness.beforeHp=20;witness.afterHp=21}],
])test(`LT147 rejects ${label}`,()=>{
 const data=fixture();change(data);
 assert.match(Recovery.settle(data.game,data.proof,data.witness).error,/does not match/);
});

test('LT147 retains the strict final Health limit unless the phase contains the accepted healer activation',()=>{
 const {game,source,proof,witness}=fixture(),receipt=Recovery.settle(game,proof,witness);
 assert.equal(Recovery.healthLimit(game,proof),15);
 assert.equal(Recovery.healthLimit(game,proof,[receipt]),15);
 source.enemyState1074.receipts={activationStart:witness.activationToken};
 assert.equal(Recovery.healthLimit(game,proof,[receipt]),16);
 assert.equal(Recovery.healthLimit(game,{...proof,receipt:{eventId:'other'}},[receipt]),15);
 source.id='E003';
 assert.equal(Recovery.healthLimit(game,proof,[receipt]),15);
});
