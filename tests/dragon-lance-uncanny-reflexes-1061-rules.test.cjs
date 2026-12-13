'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const W=require('../public/enemy-world-v1074.js'),Uncanny=require('../server/uncanny-reflexes-1061.js');
const hero='Lyra',enemyId='original-uncanny-raider',cardUid='physical-uncanny-reflexes';
const card={id:'H002-010',uid:cardUid,name:'Uncanny Reflexes',speed:'Reaction',cost:1};
function ready({weapon='EQ033',heroConditions=[],enemyConditions=[],adjacent=false,hp=8}={}){
 const enemy={...structuredClone(W.C.get('E001')),enemyId:'E001',enemyUid1074:enemyId,roomEnemyId3301:enemyId,
  hp,max:hp,maxHp:hp,armor:1,range:Number(adjacent),conditions:enemyConditions,enemyState1074:{activationSerial:0}};
 const game={round:3,phase:'Hero Phase',partyHeroes:[hero],lyra:{x:0,y:0,hp:8,maxHp:8,actions:3,conditions:heroConditions},
  lyraHand:[card],lyraDeck:[],lyraDiscard:[],levels:{Lyra:1},equipped:{Lyra:{Weapon:weapon,Accessory:[]}},
  campaign:{currentQuest:'Q003',day:1,instanceId32537:'dragon-lance-uncanny'},tiles:{
   '0,0':{id:'L003',terrain:'Road',edges:{E:true},revealed:true,visited:true,enemies:adjacent?[]:[enemy]},
   '1,0':{id:'L004',terrain:'Road',edges:{W:true},revealed:true,visited:true,enemies:adjacent?[enemy]:[]}}};
 const activation=`${W.phaseToken(game)}:${enemyId}:1`,hitId=`${activation}/1`,enemyKey=adjacent?'1,0':'0,0';
 const witness={hitId,heroKey:'0,0',enemyKey};
 const declaration=Uncanny.dragonLanceDeclaration(game,enemyId,witness);
 const play={id:'accepted-original-choice',enemyId,actionsBefore:3,receipt:{cardUid,optionId:'counter'},
  ...(declaration?{dragonLanceUncanny1061:declaration}:{})};
 const strike={payment:{cardUid,discarded:true,before:3,after:2,attackOnly:0},enemyId,enemyKey,enemyHpBefore:hp,
  enemyHpAfter:Math.max(0,hp-8),incoming:8,afterDamage:Math.min(hp,8),enemyConditions,sourceEnemyId:enemyId,
  sourceKey:enemyKey,sourceConditions:enemyConditions,heroKey:'0,0',heroHp:6,heroConditions,beforeState:{activationToken:activation},
  attack:{eventId:'accepted-lance-counter',attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,weaponId:weapon,
   equipmentCard1061:'BASIC',ranged:false,damageType:'Physical'}};
 return {game,enemy,witness,play,strike,activation};
}

test('EQ033 paid Uncanny Reflexes proves a lethal Lance Basic in the original Enemy activation',()=>{
 const {game,play,strike,activation}=ready(),before=structuredClone(game);
 let projected;
 const result=Uncanny.settle(game,play,strike,{onDragonLanceUncanny1061:(state,proof)=>{projected={state,proof};}});
 assert.equal(result.error,undefined);
 assert.deepEqual(result.strike,{hero,cardUid,eventId:strike.attack.eventId,sourceEnemyId:enemyId,targetId:enemyId,beforeHp:8,afterHp:0,damage:8});
 assert.deepEqual(result.dragonLanceUncanny1061,{hero,enemyId,activationToken:activation,cardUid,attack:{...strike.attack,melee:true},
  hpBefore:8,hpAfter:0,primaryDamage:8,defeated:true,fromKey:'0,0'});
 assert.deepEqual(projected.proof,result.dragonLanceUncanny1061);
 assert.equal(projected.state.phase,'World Phase');assert.equal(projected.state.lyra.hp,6);assert.equal(projected.state.lyra.actions,2);
 assert.deepEqual(projected.state.lyraHand,[]);assert.deepEqual(projected.state.lyraDiscard,[card]);
 assert.equal(W.find(projected.state,enemyId,false),null);assert.deepEqual(game,before);
});

test('EQ033 paid Uncanny Reflexes permits legal Reach but checks the actual declaring source and activation window',()=>{
 const {game,play,strike,witness}=ready({adjacent:true});
 assert.equal(Uncanny.settle(game,play,strike).dragonLanceUncanny1061.defeated,true);
 assert.equal(Uncanny.dragonLanceDeclaration(game,enemyId,{...witness,hitId:witness.hitId.replace(':1/1',':3/1')}),null);
 assert.equal(Uncanny.dragonLanceDeclaration(game,enemyId,witness,{immediateEnemyId:'other-enemy'}),null);
 assert.equal(Uncanny.dragonLanceDeclaration(game,enemyId,null),null);
 game.blockedConnections={'0,0>1,0':true};
 assert.match(Uncanny.settle(game,play,strike).error,/legal Dragon Lance Reach|original Enemy activation/);
});

test('EQ033 paid Uncanny Reflexes rejects a spoofed hit, weapon, source, quote, Health, saved Action or Conditions',()=>{
 const {game,play,strike}=ready();
 for(const change of [
  strike=>{strike.beforeState.activationToken='other-enemy-turn'},
  strike=>{strike.sourceEnemyId='other-enemy'},
  strike=>{strike.attack.weaponId='EQ007'},
  strike=>{strike.attack.equipmentRider1061=true},
  strike=>{strike.attack.ranged=true},
  strike=>{strike.payment.after++},
  strike=>{strike.payment.attackOnly++},
  strike=>{strike.incoming++},
  strike=>{strike.enemyHpBefore--;strike.afterDamage--},
  strike=>{strike.heroConditions=['Inspired']},
  strike=>{strike.enemyConditions=['Exposed']},
 ]){
  const forged=structuredClone(strike);change(forged);
  assert.ok(Uncanny.settle(game,play,forged).error,JSON.stringify(forged));
 }
 game.lyraHand=[];
 assert.match(Uncanny.settle(game,play,strike).error,/exact Reaction card/);
});

test('EQ033 paid Uncanny Reflexes distinguishes a Barrier surviving hit from a primary defeat',()=>{
 const {game,play,strike}=ready({enemyConditions:['Barrier']});
 strike.enemyHpAfter=2;strike.afterDamage=6;
 const result=Uncanny.settle(game,play,strike);
 assert.equal(result.error,undefined);
 assert.deepEqual([result.dragonLanceUncanny1061.hpAfter,result.dragonLanceUncanny1061.primaryDamage,
  result.dragonLanceUncanny1061.defeated],[2,6,false]);
 assert.match(Uncanny.settle(game,play,{...strike,enemyHpAfter:0,afterDamage:8}).error,/defenses/);
});

test('EQ033 Uncanny Reflexes retains a separate Dragonfire Ember kill without making Skewer eligible',()=>{
 const {game,play,strike}=ready({hp:9});
 game.inventory={Lyra:[{id:'LT147',kind:'loot',qty:1}]};
 const result=Uncanny.settle(game,play,strike,{allowDragonfire:true});
 assert.equal(result.error,undefined);
 assert.deepEqual([result.strike.afterHp,result.dragonLanceUncanny1061.primaryDamage,result.dragonLanceUncanny1061.defeated],[1,8,false]);
 assert.deepEqual([result.dragonfire.baseHp,result.dragonfire.damage,result.dragonfire.afterHp],[1,1,0]);
});

test('EQ033 paid Uncanny Reflexes leaves Stealth and ordinary or Disarmed counters outside the Lance proof',()=>{
 for(const fixture of [{weapon:'EQ001'},{heroConditions:['Disarmed']}]){
  const {game,play,strike}=ready(fixture);
  assert.equal(play.dragonLanceUncanny1061,undefined);
  const ordinary={...strike,incoming:1,afterDamage:1,enemyHpAfter:7,attack:{...strike.attack,weaponId:undefined,weaponAttack:false}};
  const result=Uncanny.settle(game,play,ordinary);
  assert.equal(result.error,undefined);assert.equal(result.strike.afterHp,7);assert.equal(result.dragonLanceUncanny1061,undefined);
  assert.ok(Uncanny.settle(game,play,{...strike,attack:{...strike.attack,weaponId:'EQ033'}}).error);
 }
 const {game,play,strike}=ready();
 assert.match(Uncanny.settle(game,{...play,receipt:{...play.receipt,optionId:'stealth'}},strike).error,/accepted counterattack/);
});
