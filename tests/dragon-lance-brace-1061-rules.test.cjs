'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const World=require('../public/enemy-world-v1074.js'),Brace=require('../room-brace-reaction-1061.js');
const hero='Aldric',enemyId='phase-brace-raider',cardUid='physical-paid-brace';
const card={id:'H001-010',uid:cardUid,name:'Brace',speed:'Reaction',cost:2};
function fixture({hp=5,weapon='EQ033',heroConditions=[],enemyConditions=[],adjacent=false}={}){
 const enemy={...structuredClone(World.C.get('E001')),enemyId:'E001',enemyUid1074:enemyId,roomEnemyId3301:enemyId,
  hp,max:hp,maxHp:hp,attack:8,armor:1,range:Number(adjacent),conditions:enemyConditions,enemyState1074:{activationSerial:0}};
 const game={round:3,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero],hero:{x:0,y:0},hp:12,maxHp:14,
  actions:3,attackOnlyActions:0,conditions:heroConditions,levels:{Aldric:1},equipped:{Aldric:{Weapon:weapon,Accessory:[]}},
  heroHand:[card],heroDeck:[],heroDiscard:[],campaign:{currentQuest:'Q003',day:1,instanceId32537:'brace-lance-rules'},
  tiles:{'0,0':{id:'L003',terrain:'Road',edges:{E:true},revealed:true,visited:true,enemies:adjacent?[]:[enemy]},
   '1,0':{id:'L004',terrain:'Road',edges:{W:true},revealed:true,visited:true,enemies:adjacent?[enemy]:[]}}};
 const activation=`${World.phaseToken(game)}:${enemyId}:1`,hitId=`${activation}/1`,enemyKey=adjacent?'1,0':'0,0';
 const declaration=Brace.defenseAttack(game,enemyId,{hitId,heroKey:'0,0',enemyKey});
 assert.ok(declaration);
 const played={...Brace.play(game,enemyId,cardUid),defenseHitId:declaration.hitId};
 const witness={heroHpBefore:12,heroHpAfter:8,heroKey:'0,0',enemyKey,heroConditions,hitId,attackResolved:true};
 const counter=Brace.counter(game,played,witness);
 assert.equal(counter.error,undefined);
 const strike={enemyId,enemyHpBefore:hp,enemyHpAfter:Math.max(0,hp-5),afterDamage:Math.min(hp,5),incoming:5,
  beforeState:{activationToken:activation},heroConditions,enemyConditions,
  attack:{eventId:'actual-named-brace-attack',attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,
   weaponId:weapon,equipmentCard1061:'BASIC',ranged:false,damageType:'Physical'}};
 return {game,enemy,counter,activation,strike,witness,played};
}

test('EQ033 paid Brace recomputes primary lethal and returns the original Enemy activation with a detached Move projection',()=>{
 const {game,enemy,counter,activation,strike}=fixture();
 const before=structuredClone(game);
 let projection;
 const result=Brace.settle(game,counter,strike,[],{dragonLanceActions:1,onDragonLanceBrace1061:(state,proof)=>{projection={state,proof};}});
 assert.equal(result.error,undefined);
 assert.deepEqual(result.dragonLanceBrace1061,{hero,enemyId,activationToken:activation,cardUid,
  attack:{...strike.attack,melee:true},hpBefore:5,hpAfter:0,primaryDamage:5,defeated:true,fromKey:'0,0'});
 assert.deepEqual(projection.proof,result.dragonLanceBrace1061);
 assert.equal(projection.state.phase,'World Phase');assert.equal(projection.state.actions,1);assert.equal(projection.state.hp,8);
 assert.equal(World.find(projection.state,enemyId,false),null);
 assert.equal(enemy.hp,5);assert.deepEqual(game,before);
});

test('EQ033 paid Brace validates Reach across a connected revealed Location independently of ranged Attacks',()=>{
 const {game,counter,strike}=fixture({adjacent:true});
 const result=Brace.settle(game,counter,strike);
 assert.equal(result.error,undefined);
 assert.equal(result.dragonLanceBrace1061.defeated,true);
 game.blockedConnections={'0,0>1,0':true};
 assert.match(Brace.settle(game,counter,strike).error,/legal Dragon Lance Reach/);
});

test('EQ033 paid Brace rejects a different Enemy activation, damage, Armor inputs, Conditions or missing physical card',()=>{
 const {game,counter,strike,played,witness}=fixture();
 for(const change of [
  strike=>{strike.beforeState.activationToken='different-Enemy-activation'},
  strike=>{strike.attack.weaponId='EQ017'},
  strike=>{strike.attack.ranged=true},
  strike=>{strike.attack.equipmentRider1061=true},
  strike=>{strike.incoming++},
  strike=>{strike.enemyHpBefore=1;strike.afterDamage=1},
  strike=>{strike.enemyConditions=['Exposed']},
  strike=>{strike.heroConditions=['Inspired']},
 ]){
  const forged=structuredClone(strike);change(forged);
  assert.ok(Brace.settle(game,counter,forged).error,JSON.stringify(forged));
 }
 assert.match(Brace.counter(game,played,{...witness,hitId:witness.hitId.replace('/1','/2')}).error,/same resolved Attack/);
 game.conditions=['Weakened'];
 assert.match(Brace.settle(game,counter,strike).error,/approved original Enemy activation/);
 game.conditions=[];game.heroHand=[];
 assert.match(Brace.settle(game,counter,strike).error,/paid Basic Weapon Attack/);
});

test('EQ033 paid Brace cannot turn a surviving or protected primary hit into a Skewer defeat',()=>{
 const {game,counter,strike}=fixture({hp:8,enemyConditions:['Barrier']});
 strike.enemyHpAfter=5;strike.afterDamage=3;
 const result=Brace.settle(game,counter,strike);
 assert.equal(result.error,undefined);
 assert.deepEqual([result.dragonLanceBrace1061.hpAfter,result.dragonLanceBrace1061.primaryDamage,result.dragonLanceBrace1061.defeated],[5,3,false]);
 assert.match(Brace.settle(game,counter,{...strike,enemyHpAfter:0,afterDamage:8}).error,/defenses/);
});

test('EQ033 paid Brace preserves the ordinary and Disarmed Basic Attack fallback without a Skewer proof',()=>{
 for(const fixtureOptions of [{weapon:'EQ001'},{heroConditions:['Disarmed']}]){
  const {game,counter,strike}=fixture(fixtureOptions);
  const mundane=structuredClone(strike);
  mundane.attack.weaponAttack=false;delete mundane.attack.weaponId;
  assert.deepEqual(Brace.settle(game,counter,mundane),{used:false,heal:0,encounter:null});
  assert.ok(Brace.settle(game,counter,{...strike,attack:{...strike.attack,weaponId:'EQ033'}}).error);
 }
});
