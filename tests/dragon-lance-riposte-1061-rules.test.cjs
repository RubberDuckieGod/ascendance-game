'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const W=require('../public/enemy-world-v1074.js'),Riposte=require('../server/dragonfire-counter-1061.js');
const hero='Lucien',enemyId='riposte-raider',uid='paid-riposte-copy';
const card={id:'H015-005',uid,name:'Riposte',speed:'Reaction',cost:1};
const armor=game=>game.equipped?.Lucien?.Armor==='EQ093'?6:1;
const options={dragonLanceRiposteArmor:armor};
function fixture({hp=7,weapon='EQ033',armorId='EQ093',enemyConditions=[],disarmed=false}={}){
 const protectedState=['Protected',{name:'Barrier',remaining:2}];
 const heroConditions=disarmed?['Disarmed',...protectedState]:protectedState;
 const enemy={...structuredClone(W.C.get('E001')),enemyId:'E001',roomEnemyId3301:enemyId,enemyUid1074:enemyId,
  hp,max:hp,maxHp:hp,conditions:enemyConditions,enemyState1074:{activationSerial:0}};
 const game={round:3,phase:'Hero Phase',partyHeroes:[hero],levels:{Lucien:1},equipped:{Lucien:{Weapon:weapon,Armor:armorId,Accessory:[]}},
  heroRuntimeStates:{Lucien:{x:0,y:0,hp:9,maxHp:9,actions:3,attackOnlyActions:0,conditions:heroConditions,hand:[card],deck:[],discard:[]}},
  campaign:{currentQuest:'Q003',day:1,instanceId32537:'lance-riposte'},
  tiles:{'0,0':{id:'L003',edges:{E:true},terrain:'Road',revealed:true,visited:true,enemies:[enemy]},
   '1,0':{id:'L004',edges:{W:true},terrain:'Road',revealed:true,visited:true,enemies:[]}}};
 const activationToken=`${W.phaseToken(game)}:${enemyId}:1`,hitId=`${activationToken}/1`;
 const request={hero,enemyId,cardUid:uid,hitId,hit:{heroHpBefore:9,heroHpAfter:9,heroKey:'0,0',enemyKey:'0,0',attackResolved:true}};
 const play=Riposte.offer(game,request,options);
 assert.equal(play.error,undefined);
 const strike={enemyId,sourceEnemyId:enemyId,enemyHpBefore:hp,enemyHpAfter:Math.max(0,hp-7),incoming:7,afterDamage:Math.min(hp,7),
  beforeState:{activationToken},heroConditions:disarmed?['Disarmed',{name:'Barrier',remaining:2}]:[{name:'Barrier',remaining:2}],enemyConditions,
  payment:{cardUid:uid,before:3,after:2,attackOnly:0,discarded:true},attack:{attackerId:hero,attackerKind:'hero',isAttack:true,
   weaponAttack:true,weaponId:weapon,equipmentCard1061:'BASIC',ranged:false,damageType:'Physical',eventId:'paid-lance-riposte'}};
 return {game,enemy,request,play,strike,activationToken};
}

test('EQ033 paid Riposte verifies a real zero-loss source, exact physical discard and primary lethal Lance hit',()=>{
 const {game,play,strike,activationToken}=fixture(),original=structuredClone(game);
 assert.equal(play.dragonLanceRiposte1061.after.length,6);
 assert.deepEqual(play.dragonLanceRiposte1061.after.at(-1),[]);
 let projection;
 const result=Riposte.settle(game,play,strike,{...options,onDragonLanceRiposte1061:(state,proof)=>{projection={state,proof};}});
 assert.equal(result.error,undefined);
 assert.deepEqual(result.dragonLanceRiposte1061,{hero,enemyId,activationToken,cardUid:uid,
  attack:{...strike.attack,melee:true},hpBefore:7,hpAfter:0,primaryDamage:7,defeated:true,fromKey:'0,0'});
 assert.deepEqual(projection.proof,result.dragonLanceRiposte1061);
 assert.equal(projection.state.phase,'World Phase');
 const wearer=W.S.body(projection.state,hero);
 assert.deepEqual([wearer.hp,wearer.actions,wearer.hand,wearer.discard,wearer.conditions],[9,2,[],[card],[{name:'Barrier',remaining:2}]]);
 assert.equal(W.find(projection.state,enemyId,false),null);
 assert.deepEqual(game,original);
});

test('EQ033 paid Riposte keeps Lucien’s local-only target and rejects a fabricated defender or Enemy activation',()=>{
 const {game,request}=fixture();
 assert.ok(Riposte.offer(game,{...request,hitId:request.hitId.replace(':1/1',':3/1')},options).error);
 assert.ok(Riposte.offer(game,{...request,hit:{...request.hit,enemyKey:'1,0'}},options).error);
 game.heroRuntimeStates.Lucien.conditions.push('Hidden');
 const fabricated=Riposte.offer(game,request,options);
 assert.equal(fabricated.dragonLanceRiposte1061,undefined);
});

test('EQ033 mixed-roll coverage keeps ordinary Riposte and refuses an uncertified Skewer source',()=>{
 const {game,play,strike}=fixture({armorId:null});
 assert.equal(play.dragonLanceRiposte1061,undefined);
 assert.match(Riposte.settle(game,play,strike,options).error,/approved original Enemy activation/);
 const ordinary={...strike,incoming:1,afterDamage:1,enemyHpAfter:6,attack:{...strike.attack,weaponId:undefined,weaponAttack:false}};
 assert.equal(Riposte.settle(game,play,ordinary,options).afterHp,6);
});

test('EQ033 paid Riposte rejects forged continuing protection, damage, original source, payment or physical card',()=>{
 const {game,play,strike}=fixture();
 for(const change of [
  strike=>{strike.beforeState.activationToken='wrong-turn'},
  strike=>{strike.sourceEnemyId='different-figure'},
  strike=>{strike.attack.weaponId='EQ007'},
  strike=>{strike.attack.equipmentRider1061=true},
  strike=>{strike.payment.after++},
  strike=>{strike.incoming++},
  strike=>{strike.heroConditions.push('Protected')},
  strike=>{strike.heroConditions[0].remaining=3},
  strike=>{strike.enemyConditions=['Exposed']},
 ]){
  const forged=structuredClone(strike);change(forged);
  assert.ok(Riposte.settle(game,play,forged,options).error,JSON.stringify(forged));
 }
 game.heroRuntimeStates.Lucien.hand=[];
 assert.match(Riposte.settle(game,play,strike,options).error,/exact Riposte/);
});

test('EQ033 Riposte verifies a primary Armor/Barrier survival and never credits a later Ember defeat to the Lance',()=>{
 const protectedHit=fixture({hp:7,enemyConditions:['Barrier']});
 const remaining=Riposte.settle(protectedHit.game,protectedHit.play,{...protectedHit.strike,enemyHpAfter:2,afterDamage:5},options);
 assert.equal(remaining.error,undefined);
 assert.deepEqual([remaining.baseHp,remaining.dragonLanceRiposte1061.primaryDamage,remaining.dragonLanceRiposte1061.defeated],[2,5,false]);
 const ember=fixture({hp:8});
 ember.game.inventory={Lucien:[{id:'LT147',kind:'loot',qty:1}]};
 const result=Riposte.settle(ember.game,ember.play,ember.strike,options);
 assert.equal(result.error,undefined);
 assert.deepEqual([result.baseHp,result.afterHp,result.dragonfire.damage,result.dragonLanceRiposte1061.defeated],[1,0,1,false]);
});

test('EQ033 disarmed and ordinary weapons continue through the ordinary paid Riposte branch',()=>{
 for(const configuration of [{disarmed:true},{weapon:'EQ001'}]){
  const {game,play,strike}=fixture(configuration);
  assert.equal(play.dragonLanceRiposte1061,undefined);
  const ordinary={...strike,incoming:1,afterDamage:1,enemyHpAfter:6,attack:{...strike.attack,weaponId:undefined,weaponAttack:false}};
  const result=Riposte.settle(game,play,ordinary,options);
  assert.equal(result.error,undefined);assert.equal(result.afterHp,6);assert.equal(result.dragonLanceRiposte1061,undefined);
 }
});
