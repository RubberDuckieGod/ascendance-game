'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const Ambush=require('../public/search-prepared-ambush-1061.js');
const World=require('../public/enemy-world-v1074.js');

function game(){
 return {
  round:3,
  phase:'Hero Phase',
  campaign:{instanceId32537:'ambush-audit',activeEvent:'WE001',currentQuest:'Q003',day:1,questAttempt:2,downtime:false},
  partyHeroes:['Aldric'],
  hero:{x:0,y:0},
  hp:12,
  tiles:{'0,0':{id:'L001',terrain:'Forest',enemies:[]}},
 };
}

test('Prepared Ambush counts the first actual defeat after starting the current lock',()=>{
 const current=game();
 assert.equal(Ambush.recordDefeats(current,[{enemyId:'earlier-enemy',hpBefore:1,hpAfter:0}]),false);
 assert.equal(Ambush.begin(current),true);
 current.round++;
 assert.equal(Ambush.blocked(current),true);
 assert.equal(Ambush.recordDefeats(current,[{enemyId:'earlier-enemy',hpBefore:0,hpAfter:0}]),false);
 assert.equal(Ambush.recordDefeats(current,[{enemyId:'escaped-enemy',hpBefore:1}]),false);
 const enemy={...World.C.get('E001'),enemyId:'E001',enemyUid1074:'ambush-raider',hp:2,conditions:[]};
 current.tiles['0,0'].enemies.push(enemy);
 const strike={attackerId:'Aldric',attackerKind:'hero',isAttack:true,damageType:'Physical'};
 assert.equal(World.damageEnemy(current,enemy,1,strike).defeated,false);
 assert.equal(Ambush.blocked(current),true);
 assert.equal(World.damageEnemy(current,enemy,1,strike).defeated,true);
 assert.equal(Ambush.blocked(current),false);
});

test('Prepared Ambush inherits the canonical lock only during the same active Quest attempt',()=>{
 const current=game();
 Ambush.begin(current);
 const stale=game();
 Ambush.preserve(current,stale);
 assert.equal(Ambush.blocked(stale),true);
 const refreshed=structuredClone(current);
 refreshed.campaign.questAttempt++;
 Ambush.preserve(current,refreshed);
 assert.equal(Ambush.blocked(refreshed),false);
 assert.equal(refreshed[Ambush.field],undefined);
 const completed=structuredClone(current);
 completed.campaign.downtime=true;
 Ambush.preserve(current,completed);
 assert.equal(Ambush.blocked(completed),false);
 const failed=structuredClone(current);
 failed.phase='Defeat';
 failed.campaign.downtime=true;
 Ambush.preserve(current,failed,true);
 assert.equal(Ambush.blocked(failed),false);
 assert.equal(failed[Ambush.field],undefined);
});
