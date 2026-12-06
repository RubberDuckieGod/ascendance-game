'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const Brace=require('../room-brace-reaction-1061.js');
const W=require('../public/enemy-world-v1074.js');
const Attack=require('../public/enemy-hero-attack-v1074.js');

function fixture(){
 const enemy={id:'E001',roomEnemyId3301:'original-raider',name:'Goblin Raider',hp:10,max:10,conditions:[]};
 const game={round:2,phase:'Hero Phase',hero:{x:0,y:0},hp:11,actions:3,conditions:[],partyHeroes:['Aldric'],
  equipped:{Aldric:{Weapon:'EQ023'}},equippedInstances1061:{Aldric:{Weapon:{id:'EQ023',instanceId:'physical-maul'}}},
  heroHand:[{id:'H001-010',uid:'paid-brace',cost:2,speed:'Reaction'}],inventory:{Aldric:[]},
  campaign:{currentQuest:'Q003'},tiles:{
   '0,0':{id:'L003',revealed:true,edges:{E:true},enemies:[enemy]},
   '1,0':{id:'L001',revealed:true,edges:{W:true},enemies:[]}}};
 const played=Brace.play(game,'original-raider','paid-brace');
 const hit={heroHpBefore:11,heroHpAfter:8,heroKey:'0,0',enemyKey:'0,0'};
 const strike={enemyId:'original-raider',enemyHpBefore:10,enemyHpAfter:8,incoming:2,afterDamage:2,beforeState:{},
  heroConditions:[],enemyConditions:[],maulWeapon1061:'physical-maul',
  attack:{attackerId:'Aldric',isAttack:true,weaponAttack:true,ranged:false,damageType:'Physical',eventId:'brace-hit'}};
 return {game,played,hit,strike};
}

test('The exact paid Brace can offer Earthbreaker against its original attacker after surviving more than two damage',()=>{
 const {game,played,hit,strike}=fixture(),before=structuredClone(game);
 assert.equal(played.cardUid,'paid-brace');
 assert.match(Brace.counter(game,played,{...hit,heroHpAfter:9}).error,/more than two damage/);
 assert.match(Brace.counter(game,played,{...hit,enemyKey:'1,0'}).error,/Aldric’s Location/);
 assert.match(Brace.counter(game,played,{...hit,heroHpAfter:0}).error,/must survive/);
 const approved=Brace.counter(game,played,hit);
 const result=Brace.settle(game,approved,strike);
 assert.equal(approved.maulWeapon,'physical-maul');
 assert.equal(result.maulOffer.weapon,'physical-maul');
 assert.equal(result.maulOffer.hero,'Aldric');
 assert.equal(result.maulOffer.target,'original-raider');
 assert.deepEqual(result.maulOffer.moves.map(move=>move.tileKey),['1,0']);
 assert.equal(result.used,false);
 assert.match(Brace.settle(game,approved,{...strike,maulWeapon1061:'different-copy'}).error,/actual equipped Maul/);
 assert.match(Brace.settle(game,approved,{...strike,enemyId:'different-enemy'}).error,/original attacker/);
 assert.deepEqual(game,before);
 game.actions=2;game.attackOnlyActions=1;
 assert.match(Brace.play(game,'original-raider','paid-brace').error,/two saved general Actions/);
});

test('A legal Brace Maul hit yields one Heavy Impact only when the Enemy cannot Move',()=>{
 const {game,played,hit,strike}=fixture(),approved=Brace.counter(game,played,hit);
 game.tiles['0,0'].enemies[0].conditions=['Immovable'];
 const blocked={...strike,enemyConditions:['Immovable'],enemyHpAfter:7,afterDamage:3};
 const result=Brace.settle(game,approved,blocked);
 assert.equal(result.error,undefined);
 assert.equal(result.maulOffer,undefined);
 assert.match(Brace.settle(game,approved,{...blocked,enemyHpAfter:8,afterDamage:2}).error,/Enemy’s defenses/);
 const prevented={...strike,enemyConditions:['Protected'],enemyHpAfter:10,afterDamage:0,incoming:1};
 assert.equal(Brace.settle(game,approved,prevented).maulOffer,undefined);
});

test('An Ember defeat after the approved Brace Maul hit leaves no surviving target to Push',()=>{
 const {game,played,hit,strike}=fixture(),approved=Brace.counter(game,played,hit);
 game.inventory.Aldric.push({key:'loot:LT147',id:'LT147',kind:'loot',qty:1});
 const lethal=Brace.settle(game,approved,{...strike,enemyHpBefore:3,enemyHpAfter:1});
 assert.equal(lethal.dragonfire.damage,1);
 assert.equal(lethal.dragonfire.afterHp,0);
 assert.equal(lethal.maulOffer,undefined);
});

test('An Enemy Attack that disarms Aldric leaves an ordinary unarmed Brace counter available',()=>{
 const {game,played,hit,strike}=fixture(),approved=Brace.counter(game,played,hit);
 const {maulWeapon1061,...unarmed}=strike;
 unarmed.heroConditions=['Disarmed'];
 unarmed.attack={...strike.attack,weaponAttack:false};
 assert.deepEqual(Brace.settle(game,approved,unarmed),{used:false,heal:0,encounter:null});
 assert.match(Brace.settle(game,approved,{...unarmed,maulWeapon1061}).error,/actual equipped Maul/);
 assert.match(Brace.settle(game,approved,{...unarmed,attack:strike.attack}).error,/Disarmed Aldric/);
});

test('Heavy Crossbow Brace replays the actual ranged counter and unloads its copy even when prevented',()=>{
 for(const immediate of [false,true]){
  const {game,played,hit,strike}=fixture(),enemy=game.tiles['0,0'].enemies.pop();
  enemy.id='E002';
  game.tiles['1,0'].enemies.push(enemy);
  game.equipped.Aldric.Weapon='EQ054';
  game.equippedInstances1061.Aldric.Weapon={id:'EQ054',instanceId:'heavy-brace'};
  const copy=Attack.reloadableCrossbow(game,'Aldric','EQ054').copy;
  const activationToken=W.phaseToken(game)+':'+enemy.roomEnemyId3301+':1',hitId=activationToken+'/1';
  const source=immediate?Brace.immediatePlay(game,played,{hitId,heroKey:hit.heroKey,enemyKey:'1,0'}):played;
  const approval=Brace.counter(game,source,{...hit,enemyKey:'1,0',hitId,attackResolved:true});
  assert.equal(approval.error,undefined);
  const {maulWeapon1061,...ordinary}=strike;
  const attack={...strike.attack,weaponAttack:false,weaponId:'EQ054',ranged:true};
  const claimed={...ordinary,attack,beforeState:{activationToken}};
  const before=structuredClone(game);
  assert.equal(Brace.settle(game,approval,claimed).heavyCrossbowCopy,copy);
  assert.equal(Brace.settle(game,approval,{...claimed,enemyConditions:['Barrier'],enemyHpAfter:10,afterDamage:0}).heavyCrossbowCopy,copy);
  for(const weaponId of ['EQ053',undefined])
   assert.match(Brace.settle(game,approval,{...claimed,attack:{...attack,weaponId}}).error,/actual equipped Heavy Crossbow/);
  assert.match(Brace.settle(game,approval,{...claimed,enemyConditions:['Hidden']}).error,/legal target/);
  assert.deepEqual(game,before);
  game.tiles['1,0'].edges.W=false;
  assert.match(Brace.settle(game,approval,claimed).error,/Heavy Crossbow range/);
  game.tiles['1,0'].edges.W=true;
  game[Attack.explosiveCrossbowField]={[copy]:true};
  assert.match(Brace.counter(game,source,{...hit,enemyKey:'1,0',hitId,attackResolved:true}).error,/Reload the Heavy Crossbow/);
  assert.match(Brace.settle(game,approval,claimed).error,/Reload the Heavy Crossbow/);
 }
});

test('Brace after being disarmed cannot claim that the Heavy Crossbow fired',()=>{
 const {game,played,hit,strike}=fixture();
 game.equipped.Aldric.Weapon='EQ054';
 delete game.equippedInstances1061;
 const approval=Brace.counter(game,played,hit);
 const {maulWeapon1061,...ordinary}=strike;
 const unarmed={...ordinary,heroConditions:['Disarmed'],attack:{...strike.attack,weaponAttack:false}};
 assert.deepEqual(Brace.settle(game,approval,unarmed),{used:false,heal:0,encounter:null});
 assert.match(Brace.settle(game,approval,{...unarmed,attack:{...unarmed.attack,weaponId:'EQ054'}}).error,/actual equipped Heavy Crossbow/);
 game[Attack.explosiveCrossbowField]={EQ054:true};
 const armedBeforeHit=Brace.counter(game,played,{...hit,heroConditions:['Disarmed']});
 assert.equal(armedBeforeHit.error,undefined);
 assert.deepEqual(Brace.settle(game,armedBeforeHit,unarmed),{used:false,heal:0,encounter:null});
});

test('EQ058 Brace commits the ready equipped Ballista after more than two damage',()=>{
 const {game,played,hit,strike}=fixture(),enemy=game.tiles['0,0'].enemies[0],barrier={name:'Barrier',remaining:2};
 const copy='EQ058:copy:brace-ballista';
 game.equipped.Aldric.Weapon='EQ058';game.equippedInstances1061.Aldric.Weapon={id:'EQ058',instanceId:'brace-ballista'};
 Object.assign(enemy,{hp:30,max:30,armor:18,conditions:['Guarded',barrier]});
 const activationToken=W.phaseToken(game)+':'+enemy.roomEnemyId3301+':1';
 const resolved={...hit,hitId:activationToken+'/1',attackResolved:true,heroConditions:[]};
 assert.match(Brace.counter(game,played,{...resolved,heroHpAfter:9}).error,/more than two damage/);
 const approval=Brace.counter(game,played,resolved);
 const {maulWeapon1061,...ordinary}=strike;
 const attack={...strike.attack,weaponAttack:true,weaponId:'EQ058',damageType:'Force',
  arcaneBallista1061:{copy,cardUid:played.cardUid}};
 const incoming=Attack.arcaneBallistaCounterValue(structuredClone(game),'Aldric','0,0',enemy,attack);
 const claimed={...ordinary,sourceEnemyId:enemy.roomEnemyId3301,attack,enemyConditions:enemy.conditions,beforeState:{activationToken},
  enemyHpBefore:30,enemyHpAfter:30-incoming,incoming,afterDamage:incoming};
 const result=Brace.settle(game,approval,claimed);
 assert.equal(result.error,undefined,result.error);
 assert.equal(result.arcaneBallistaCopy,copy);
 assert.equal(result.afterHp,30-incoming);
 assert.match(Brace.settle(game,approval,{...claimed,incoming:incoming+1}).error,/actual Arcane Ballista Attack value/);
 enemy.id='E031';
 const prevented=Brace.settle(game,approval,{...claimed,enemyHpAfter:30,afterDamage:0});
 assert.equal(prevented.arcaneBallistaCopy,copy,prevented.error);
 assert.equal(prevented.afterHp,30);
 game[Attack.arcaneBallistaField]={[copy]:true};
 assert.equal(Brace.play(game,enemy.roomEnemyId3301,played.cardUid).error,undefined);
 assert.equal(Brace.counter(game,played,resolved).error,Attack.arcaneBallistaError);
});

test('EQ058 Brace uses the real connected ranged attacker during an immediate activation',()=>{
 const {game,played,hit,strike}=fixture(),enemy=game.tiles['0,0'].enemies.pop();
 Object.assign(enemy,{id:'E002',armor:18});
 game.tiles['1,0'].enemies.push(enemy);
 game.equipped.Aldric.Weapon='EQ058';game.equippedInstances1061.Aldric.Weapon={id:'EQ058',instanceId:'ranged-brace'};
 const copy=Attack.arcaneBallistaCopy(game,'Aldric'),activationToken=W.phaseToken(game)+':'+enemy.roomEnemyId3301+':1';
 const resolved={...hit,enemyKey:'1,0',hitId:activationToken+'/1',attackResolved:true,heroConditions:[]};
 const source=Brace.immediatePlay(game,played,resolved),approved=Brace.counter(game,source,resolved);
 assert.equal(approved.arcaneBallistaCopy,copy);
 const attack={...strike.attack,ranged:true,weaponId:'EQ058',damageType:'Force',arcaneBallista1061:{copy,cardUid:played.cardUid}};
 const incoming=Attack.arcaneBallistaCounterValue(structuredClone(game),'Aldric','1,0',enemy,attack,1);
 const claim={...strike,sourceEnemyId:enemy.roomEnemyId3301,attack,beforeState:{activationToken},incoming,
  enemyHpAfter:10-incoming,afterDamage:incoming};
 const result=Brace.settle(game,approved,claim);
 assert.equal(result.arcaneBallistaCopy,copy,result.error);
 assert.equal(result.afterHp,10-incoming);
 game.tiles['1,0'].edges.W=false;
 assert.match(Brace.counter(game,source,resolved).error,/Ballista range/);
});

test('Immediate Brace binds the paid Maul counter to the original Enemy, activation and survived Attack',()=>{
 const {game,played,hit,strike}=fixture(),enemy=game.tiles['0,0'].enemies[0];
 const activationToken=W.phaseToken(game)+':'+enemy.roomEnemyId3301+':1';
 const source={heroKey:'0,0',enemyKey:'0,0',hitId:activationToken+'/1'};
 const accepted=Brace.immediatePlay(game,played,source);
 assert.equal(accepted.immediate.hitId,source.hitId);
 assert.match(Brace.immediatePlay(game,played,{...source,hitId:activationToken.replace('original-raider','wrong-enemy')+'/1'}).error,/original Enemy/);
 assert.match(Brace.immediatePlay(game,played,{...source,enemyKey:'1,0'}).error,/original Enemy/);
 assert.match(Brace.counter(game,accepted,{...hit,hitId:source.hitId,attackResolved:false}).error,/same resolved/);
 assert.match(Brace.counter(game,accepted,{...hit,hitId:source.hitId,attackResolved:true,heroHpAfter:9}).error,/more than two/);
 const approved=Brace.counter(game,accepted,{...hit,hitId:source.hitId,attackResolved:true});
 assert.match(Brace.settle(game,approved,strike).error,/current activation/);
 const result=Brace.settle(game,approved,{...strike,beforeState:{activationToken,activationSerial:1}});
 assert.equal(result.maulAfterHp,8);
 assert.equal(result.maulOffer.scope,JSON.stringify([W.scope(game),2,'Hero Phase']));
 assert.deepEqual(result.maulOffer.moves.map(move=>move.tileKey),['1,0']);
});

test('Authenticated Vampiric Brace replays immediate and ordinary damage and credits only the exact equipped sword',()=>{
 for(const immediate of [false,true]){
  const {game,hit,strike}=fixture(),before=game.tiles['0,0'].enemies[0];
  game.equipped.Aldric.Weapon='EQ007';game.equippedInstances1061.Aldric.Weapon={id:'EQ007',instanceId:'vampiric-sword'};
  const turn=W.phaseToken(game)+':'+before.roomEnemyId3301+':1',hitId=turn+'/1';
  const played=Brace.play(game,before.roomEnemyId3301,'paid-brace');
  const source=immediate?Brace.immediatePlay(game,played,{hitId,heroKey:'0,0',enemyKey:'0,0'}):played;
  const accepted=Brace.counter(game,source,{...hit,hitId,attackResolved:true});
  const {maulWeapon1061,...other}=strike;
  const claim={...other,beforeState:{activationToken:turn,activationSerial:1},enemyHpBefore:2,enemyHpAfter:0,
   vampiricWeapon1061:'vampiric-sword'};
  assert.match(Brace.settle(game,accepted,{...claim,vampiricWeapon1061:'another-copy'}).error,/actual equipped Vampiric Longsword/);
  assert.match(Brace.settle(game,accepted,{...claim,beforeState:{activationToken:turn.replace(':1',':3')}}).error,/activation/);
  const result=Brace.settle(game,accepted,claim).vampiricBrace;
  assert.equal(result.enemyHpAfter,0);
  assert.equal(result.heroHpBefore,8);
  assert.equal(result.heroHpAfter,9);
  assert.deepEqual(result.effects.lifeDrain,{turn,healed:1});
  assert.equal(result.effects.blood.sourceId,'EQ007');
  assert.equal(result.effects.blood.amount,1);
  assert.equal(result.effects.blood.duration,'endNextHeroActivation');
  assert.equal(game.hp,11);
  const alreadySettled=Brace.settle(game,accepted,claim,[],{vampiricUses:[result]}).vampiricBrace;
  assert.equal(alreadySettled.heroHpAfter,8);
  assert.equal(alreadySettled.effects.lifeDrain,null);
 }
});

test('EQ016 Brace replays only Aldric’s approved Greataxe and exact untyped Health loss',()=>{
 const {game,hit,strike:prior}=fixture();
 game.equipped.Aldric={Weapon:'EQ016',Shield:null};
 game.equippedInstances1061={};
 const enemy=game.tiles['0,0'].enemies[0];
 const activationToken=W.phaseToken(game)+':'+enemy.roomEnemyId3301+':1',recklessHitId=activationToken+'/1';
 const played=Brace.play(game,enemy.roomEnemyId3301,'paid-brace');
 assert.equal(played.cardUid,'paid-brace');
 const counter=Brace.counter(game,played,hit);
 const approved={...counter,recklessHitId,recklessAssault1061:true};
 assert.equal(Brace.canReckless(game,approved),true);
 assert.equal(Brace.canReckless(game,{...approved,heroHpAfter:1}),false);
 assert.equal(Brace.canReckless(game,{...approved,enemyKey:'1,0'}),false);
 assert.equal(Brace.canReckless(game,{...approved,recklessHitId:recklessHitId.replace('original','different')}),false);
 const {maulWeapon1061:unused,...strike}=prior;
 Object.assign(strike,{enemyHpAfter:6,afterDamage:4,beforeState:{activationToken},
  recklessAssault1061:{heroHpBefore:8,heroHpAfter:7}});
 strike.attack.weaponAttack=false;
 assert.deepEqual(Brace.settle(game,approved,strike).recklessBrace1061,
  {eventId:'brace-hit',enemyId:enemy.roomEnemyId3301,heroHpBefore:8,heroHpAfter:7,enemyHpAfter:6});
 assert.equal(game.hp,11);
 assert.equal(game.actions,3);
 assert.equal(enemy.hp,10);
 assert.match(Brace.settle(game,counter,strike).error,/owner’s approved/);
 assert.match(Brace.settle(game,approved,{...strike,beforeState:{}}).error,/current Enemy activation/);
 assert.match(Brace.settle(game,approved,{...strike,recklessAssault1061:{heroHpBefore:8,heroHpAfter:8}}).error,/exact Health payment/);
 assert.match(Brace.settle(game,approved,{...strike,heroConditions:['Disarmed']}).error,/able to attack/);
 assert.match(Brace.settle(game,approved,{...strike,enemyHpAfter:8,afterDamage:2}).error,/Enemy’s defenses/);
 const prevented={...strike,heroConditions:['Protected'],enemyHpAfter:8,afterDamage:2,
  recklessAssault1061:{heroHpBefore:8,heroHpAfter:8}};
 assert.equal(Brace.settle(game,approved,prevented).recklessBrace1061.heroHpAfter,8);
});

test('H001-010 Brace requires the physical two-Action Reaction and a hit strictly above two Damage for the free Attack',()=>{
 const {game,hit}=fixture(),{heroHand:[card]}=game;
 game.equipped.Aldric={Weapon:null,Shield:null};
 assert.equal(Brace.play(game,'original-raider',card.uid).cardUid,card.uid);
 for(const held of [{...card,cost:1},{...card,speed:'Action'},{...card,id:'H001-007'}]){
  assert.match(Brace.play({...game,heroHand:[held]},'original-raider',card.uid).error,/exact Brace card/);
 }
 assert.match(Brace.play({...game,heroHand:[card,{...card}]},'original-raider',card.uid).error,/exact Brace card/);
 const paid=Brace.play(game,'original-raider',card.uid);
 for(const damage of [0,1,2])assert.match(Brace.counter(game,paid,{...hit,heroHpAfter:hit.heroHpBefore-damage}).error,/more than two damage/);
 assert.equal(Brace.counter(game,paid,hit).heroHpAfter,8);
 assert.match(Brace.counter(game,{...paid,enemyId:'substitute'},hit).error,/original Enemy/);
 assert.match(Brace.counter(game,paid,{...hit,heroHpAfter:0}).error,/must survive/);
});

for(const weapon of ['EQ133','EQ134'])test(`${weapon} authenticates the bonus on Aldric’s approved Brace Basic`,()=>{
 const {game,played,hit,strike}=fixture(),hero='Aldric';
 game.equipped[hero].Weapon=weapon;
 delete game.equippedInstances1061;
 const approval=Brace.counter(game,played,hit);
 assert.equal(approval.starterCounterWeapon1061,true);
 assert.match(Brace.counter(game,played,{...hit,heroHpAfter:9}).error,/more than two damage/);
 assert.match(Brace.counter(game,played,{...hit,enemyKey:'1,0'}).error,/Aldric’s Location/);
 const {maulWeapon1061,...basic}=strike;
 const quote={weapon,round:game.round,cardUid:played.cardUid,minimum:1,withoutBonus:2};
 const boosted={...basic,enemyHpAfter:7,afterDamage:3,attack:{...basic.attack,starterRiposte1061:quote}};
 assert.deepEqual(Brace.settle(game,approval,boosted).starterRiposte1061,
  {hero,scope:W.scope(game),weapon,receipt:{round:2,eventId:'brace-hit'}});
 assert.equal(Brace.settle(game,approval,boosted).afterHp,7);
 assert.match(Brace.settle(game,approval,basic).error,/exact starter weapon/);
 assert.match(Brace.settle(game,approval,{...boosted,attack:{...boosted.attack,weaponAttack:false}}).error,/actual equipped starter weapon/);
 const blocked=structuredClone(game);
 if(weapon==='EQ133')blocked.tiles['0,0'].enemies.push({...game.tiles['0,0'].enemies[0],roomEnemyId3301:'another-raider'});
 else{
  blocked.partyHeroes.push('Lyra');
  blocked.lyra={x:0,y:0,hp:8,conditions:[]};
 }
 assert.match(Brace.settle(blocked,approval,boosted).error,/exact starter weapon/);
 assert.equal(Brace.settle(blocked,approval,basic).afterHp,8);
 W.recordStarterAttackBonuses(game,hero,[weapon],'previous');
 assert.match(Brace.settle(game,approval,boosted).error,/unused Round/);
 assert.equal(Brace.settle(game,approval,basic).starterRiposte1061,undefined);
});
