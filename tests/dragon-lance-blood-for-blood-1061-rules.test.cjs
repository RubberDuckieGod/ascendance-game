'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const W=require('../public/enemy-world-v1074.js'),R=require('../server/dragonfire-counter-1061.js');
const hero='Garruk',enemyId='blood-raider',card={id:'H012-018',uid:'blood-card',name:'Blood for Blood',speed:'Reaction',cost:1};
const options={dragonLanceRiposteArmor:()=>7};
function fixture(){
 const enemy={...structuredClone(W.C.get('E001')),enemyId:'E001',enemyUid1074:enemyId,roomEnemyId3301:enemyId,
  hp:8,max:8,maxHp:8,conditions:['Weakened'],enemyState1074:{activationSerial:0}};
 const game={round:3,phase:'Hero Phase',partyHeroes:[hero],levels:{Garruk:1},
  equipped:{Garruk:{Weapon:'EQ033',Armor:'EQ093',Accessory:['EQ102']}},
  heroRuntimeStates:{Garruk:{x:0,y:0,hp:12,maxHp:12,actions:2,conditions:[],hand:[card],deck:[],discard:[]}},
  campaign:{currentQuest:'Q003',day:1,instanceId32537:'garruk-blood-for-blood'},
  tiles:{'0,0':{id:'L003',edges:{E:true},terrain:'Road',visited:true,enemies:[enemy]},
   '1,0':{id:'L004',edges:{W:true},terrain:'Road',visited:true,enemies:[]}}};
 const activationToken=`${W.phaseToken(game)}:${enemyId}:1`;
 const request={hero,enemyId,cardUid:card.uid,hitId:activationToken+'/1',hit:{heroHpBefore:12,heroHpAfter:11,heroKey:'0,0',enemyKey:'0,0',attackResolved:true}};
 const strike={enemyId,sourceEnemyId:enemyId,enemyHpBefore:8,enemyHpAfter:0,incoming:8,afterDamage:8,
  beforeState:{activationToken},heroConditions:[],enemyConditions:['Weakened'],
  payment:{cardUid:card.uid,before:2,after:1,attackOnly:0,discarded:true},
  attack:{attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,equipmentCard1061:'BASIC',
   weaponId:'EQ033',ranged:false,damageType:'Physical',eventId:'garruk-lance-counter'}};
 return {game,request,strike,activationToken};
}
test('Garruk’s paid Blood for Blood with the Dragon Lance applies Bloodrage earned by the verified first loss',()=>{
 const {game,request,strike,activationToken}=fixture(),before=structuredClone(game);
 const approved=R.offer(game,request,options);
 assert.equal(approved.dragonLanceBloodForBlood1061.activationToken,activationToken);
 let projection;
 const result=R.settle(game,approved,strike,{...options,onDragonLanceRiposte1061:trial=>{projection=trial}});
 assert.ok(result.dragonLanceBloodForBlood1061,result.error);
 assert.deepEqual([result.dragonLanceBloodForBlood1061.primaryDamage,result.dragonLanceBloodForBlood1061.defeated],[8,true]);
 const unit=W.S.body(projection,hero);
 assert.deepEqual([unit.hp,unit.actions,unit.hand,unit.discard],[11,1,[],[card]]);
 assert.equal(projection.heroAbilityRuntime3362.round['Garruk::Bloodrage'],game.round);
 assert.equal(projection.heroAbilityRuntime3362.buffs['Garruk::Bloodrage'],undefined);
 assert.deepEqual(game,before);
});
test('The qualified Garruk Lance receipt needs a surviving positive hit, exact Action, and physical Lance damage',()=>{
 const {game,request,strike}=fixture(),approved=R.offer(game,request,options);
 assert.match(R.offer(game,{...request,hit:{...request.hit,heroHpAfter:12}},options).error,/actual damage/);
 assert.equal(R.offer(game,{...request,hit:{...request.hit,heroHpAfter:10}},options).dragonLanceBloodForBlood1061,undefined);
 for(const attempt of [
  {...strike,sourceEnemyId:'other-enemy'},
  {...strike,payment:{...strike.payment,after:2}},
  {...strike,incoming:6},
  {...strike,heroConditions:['Protected']},
 ])assert.ok(R.settle(game,approved,attempt,options).error);
 game.heroAbilityRuntime3362={round:{'Garruk::Bloodrage':game.round},buffs:{}};
 const replay=R.settle(game,approved,{...strike,incoming:6,afterDamage:6,enemyHpAfter:2},options);
 assert.equal(replay.error,undefined);
 assert.deepEqual([replay.afterHp,replay.dragonLanceBloodForBlood1061.defeated],[2,false]);
});

test('Rowan’s authenticated Overwatch weapon check accepts the existing local Daggers lane and rejects the Lance',()=>{
 const Overwatch=require('../server/dragonfire-overwatch-1061.js');
 const {game}=fixture(),ow={id:'H005-017',uid:'rowan-overwatch',name:'Overwatch',speed:'Reaction',cost:1};
 game.partyHeroes=['Rowan'];
 game.heroRuntimeStates={Rowan:{x:0,y:0,hp:10,maxHp:10,actions:2,conditions:[],hand:[ow],deck:[],discard:[]}};
 game.tiles['1,0'].enemies=game.tiles['0,0'].enemies.splice(0);
 game.equipped={Rowan:{Weapon:'EQ033',Armor:'EQ136',Accessory:[]}};
 const request={enemyId,cardUid:ow.uid,route:['1,0','0,0']};
 assert.match(Overwatch.offer(game,request).error,/ranged Weapon/);
 assert.equal(W.equipmentMeleeReachTarget(game,'Rowan','1,0'),true);
 game.equipped.Rowan.Weapon='EQ134';
 const allowed=Overwatch.offer(game,request);
 assert.equal(allowed.starterOverwatch1061,true);
 assert.equal(allowed.tileKey,'0,0');
});
