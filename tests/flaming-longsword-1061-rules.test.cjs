'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const World=require('../public/enemy-world-v1074.js');

const hero='Aldric';
const sword={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,damageType:'Physical'};
const spell={...sword,weaponAttack:false};
function enemy(id='E001',hp=20,token='travel-one'){
 return {enemyId:id,name:World.C.byId[id].name,hp,max:hp,conditions:[],encounterToken:token};
}
function game(...enemies){
 return {campaign:{instanceId32537:'eq006',currentQuest:'Q003',questAttempt:1},
  phase:'Hero Phase',activeHero:hero,round:2,partyHeroes:[hero],hero:{x:0,y:0},hp:10,actions:3,conditions:[],
  equipped:{[hero]:{Weapon:'EQ006'}},tiles:{'0,0':{revealed:true,enemies}}};
}
const burning=target=>target.conditions.includes('Burning');
const ledger=g=>g.enemyRules1074.receipts.flamingLongsword1061;

test('Blazing remains a separate Fire hit and its damage never counts toward Ignite',()=>{
 const a=enemy(),b=enemy(),c=enemy(),g=game(a,b,c);
 const first=World.damageEnemy(g,a,3,sword);
 assert.equal(first.primaryDamage,3);
 assert.equal(first.flamingLongsword.blazingDamage,1);
 assert.equal(first.damage,4);
 assert.equal(a.enemyState1074.fireSinceActivation,true);
 assert.equal(burning(a),false);
 assert.equal(World.damageEnemy(g,b,4,sword).damage,4);
 assert.equal(burning(b),true);
 assert.equal(World.damageEnemy(g,c,5,sword).damage,5);
 assert.equal(burning(c),false);
 assert.equal(g.actions,3);
});

test('Blazing refreshes for an actual additional activation within one Round and Ignite waits for another Encounter',()=>{
 const a=enemy(),b=enemy(),c=enemy('E001',20,'travel-two'),g=game(a,b,c);
 g.roomAuthority3300={turnHero:hero,startSeqByHero:{[hero]:1}};
 assert.equal(World.damageEnemy(g,a,4,sword).damage,5);
 const restored=structuredClone(g),[,next,other]=restored.tiles['0,0'].enemies;
 assert.equal(World.damageEnemy(restored,next,4,sword).damage,4);
 assert.equal(burning(next),false);
 restored.roomAuthority3300.startSeqByHero[hero]++;
 assert.equal(World.damageEnemy(restored,next,4,sword).damage,5);
 assert.equal(burning(next),false);
 assert.equal(World.damageEnemy(restored,other,4,sword).damage,4);
 assert.equal(burning(other),true);
 assert.equal(ledger(restored).ignite.EQ006.length,2);
});

test('Only attributed positive damage from an actual wielder can start Blazing, and spells never start Ignite',()=>{
 const a=enemy(),g=game(a);
 assert.equal(World.damageEnemy(g,a,1,{attackerKind:'environment'}).damage,1);
 assert.equal(World.damageEnemy(g,a,0,sword).damage,0);
 g.conditions=['Disarmed'];
 assert.equal(World.damageEnemy(g,a,4,sword).damage,4);
 assert.equal(g.enemyRules1074.receipts.flamingLongsword1061,undefined);
 g.conditions=[];
 assert.equal(World.damageEnemy(g,a,4,{...spell,isAttack:false}).damage,5);
 assert.equal(burning(a),false);
 assert.equal(World.damageEnemy(g,a,4,spell).damage,4);
 assert.equal(burning(a),false);
 assert.equal(World.damageEnemy(g,a,4,sword).damage,4);
 assert.equal(burning(a),true);
});

test('Separate Fire respects Enemy resistance, and Ignite respects harmful Condition protection',()=>{
 const immune=enemy('E061'),warded=enemy(),other=enemy(),g=game(immune,warded,other);
 assert.equal(World.damageEnemy(g,immune,3,sword).flamingLongsword.blazingDamage,0);
 assert.equal(immune.hp,17);
 assert.equal(immune.enemyState1074.fireSinceActivation??false,false);
 warded.conditions=['Ward'];
 assert.equal(World.damageEnemy(g,warded,4,sword).flamingLongsword.ignite,false);
 assert.deepEqual(warded.conditions,[]);
 World.damageEnemy(g,other,4,sword);
 assert.equal(burning(other),false);
});

test('An already lethal Attack uses Blazing for that turn and retains Ignite for a surviving target',()=>{
 const a=enemy('E001',2),b=enemy(),g=game(a,b);
 assert.equal(World.damageEnemy(g,a,4,sword).defeated,true);
 assert.equal(World.damageEnemy(g,b,4,sword).damage,4);
 assert.equal(burning(b),true);
});

test('Legacy exact current encounter and round receipts remain used upon upgrade',()=>{
 const a=enemy(),g=game(a);
 g.equipmentAutoHit33613={roundUsed:{'Aldric:EQ006:Blazing':2}};
 g.equipmentLoot33612={eq006IgniteEnc:a.encounterToken};
 const result=World.damageEnemy(g,a,4,sword);
 assert.equal(result.damage,4);
 assert.equal(burning(a),false);
 assert.equal(g.equipmentAutoHit33613.roundUsed['Aldric:EQ006:Blazing'],undefined);
 assert.equal(ledger(g).ignite.EQ006.length,1);
 g.heroAbilityRuntime3362={counters:{'turn:Aldric':2}};
 g.equipmentAutoHit33613.roundUsed['Aldric:EQ006:Blazing']=g.round;
 assert.equal(World.damageEnemy(g,a,4,sword).damage,5);
});

test('Authenticated Brace can Ignite a surviving Enemy without starting Hero-turn Fire',()=>{
 const brace=require('../room-brace-reaction-1061.js');
 const target=enemy('E001',9);
 target.roomEnemyId3301='raider';
 const g=game(target);
 g.heroHand=[{id:'H001-010',uid:'brace-one'}];
 const play=brace.play(g,'raider','brace-one');
 const counter=brace.counter(g,play,{heroHpBefore:10,heroHpAfter:6,heroKey:'0,0',enemyKey:'0,0'});
 const strike={enemyId:'raider',enemyHpBefore:9,enemyHpAfter:5,incoming:4,afterDamage:4,beforeState:{},
  heroConditions:[],enemyConditions:[],attack:sword};
 const approved=brace.settle(g,counter,strike);
 assert.equal(approved.flamingLongsword.ignite,true);
 assert.equal(approved.flamingLongsword.blazingDamage,undefined);
 assert.equal(target.hp,9);
 assert.equal(burning(target),false);
 assert.equal(brace.settle(g,counter,{...strike,enemyHpAfter:4,afterDamage:5}).error,
  'The counterattack damage no longer matches the Enemy’s defenses.');
 const prior=brace.settle(g,counter,strike,[],{flamingLongswordUses:[approved.flamingLongsword]});
 assert.equal(prior.flamingLongsword,undefined);
});

test('Lyra’s verified Uncanny Reflexes accepts the equipped Sword and rejects a falsely claimed use',()=>{
 const uncanny=require('../server/uncanny-reflexes-1061.js');
 const target=enemy('E001',9);
 target.roomEnemyId3301='raider';
 const g=game(target);
 g.partyHeroes.push('Lyra');
 g.lyra={x:0,y:0,hp:10,actions:1,conditions:[]};
 g.equipped.Lyra={Weapon:'EQ006'};
 g.lyraHand=[{id:'H002-010',uid:'uncanny-one',cost:1,speed:'Reaction'}];
 const play={id:'lyra-play',enemyId:'raider',actionsBefore:1,receipt:{optionId:'counter',cardUid:'uncanny-one'}};
 const strike={sourceEnemyId:'raider',sourceKey:'0,0',enemyKey:'0,0',heroKey:'0,0',heroHp:10,enemyId:'raider',enemyHpBefore:9,
  enemyHpAfter:5,incoming:4,afterDamage:4,beforeState:{},heroConditions:[],enemyConditions:[],sourceConditions:[],
  payment:{cardUid:'uncanny-one',discarded:true,before:1,after:0,attackOnly:0},
  attack:{...sword,attackerId:'Lyra',eventId:'uncanny-strike',ranged:false}};
 const verified=uncanny.settle(g,play,strike);
 assert.equal(verified.flamingLongsword?.ignite,true);
 assert.equal(verified.flamingLongsword?.blazingDamage,undefined);
 g.equipped.Lyra.Weapon='EQ003';
 assert.equal(uncanny.settle(g,play,strike).error,'The Basic Attack must use Lyra’s current weapon.');
});

test('A tracked Sword retains its Ignite receipt if a later save stores the same copy on a different Hero',()=>{
 const a=enemy(),b=enemy(),g=game(a,b);
 const copy={id:'EQ006',instanceId:'flaming-copy-1'};
 g.equippedInstances1061={[hero]:{Weapon:copy}};
 assert.equal(World.damageEnemy(g,a,4,sword).flamingLongsword.ignite,true);
 g.partyHeroes.push('Lyra');
 g.lyra={x:0,y:0,hp:7,conditions:[]};
 delete g.equipped[hero].Weapon;
 delete g.equippedInstances1061[hero].Weapon;
 g.equipped.Lyra={Weapon:'EQ006'};
 g.equippedInstances1061.Lyra={Weapon:copy};
 g.activeHero='Lyra';
 const result=World.damageEnemy(g,b,4,{...sword,attackerId:'Lyra'});
 assert.equal(result.damage,5);
 assert.equal(burning(b),false);
 assert.equal(ledger(g).ignite['copy:flaming-copy-1'].length,1);
});

test('Flaming Longsword and Dragonfire Ember get separate receipts without increasing the Ignite threshold',()=>{
 const a=enemy(),b=enemy(),g=game(a,b);
 g.inventory={[hero]:[{kind:'loot',id:'LT147',qty:1}]};
 const joint=World.damageEnemy(g,a,3,sword);
 assert.equal(joint.primaryDamage,3);
 assert.equal(joint.damage,5);
 assert.equal(joint.flamingLongsword.blazingDamage,1);
 assert.equal(joint.dragonfire.damage,1);
 assert.equal(g[World.dragonfireField][hero].round,g.round);
 assert.equal(burning(a),false);
 assert.equal(World.damageEnemy(g,b,4,sword).damage,4);
 assert.equal(burning(b),true);
});

test('Blazing applies when a paid Attack damages a hostile Totem without offering Ignite for the Object',()=>{
 const a=enemy(),g=game(a);
 const totem=()=>({id:'shaman-totem',name:'Tribal Totem',kind:'TribalTotem',key:'0,0',hp:5,armor:0,hostile:true,destructible:true});
 const t=totem(),log=[];
 World.state(g).pieces=[t];
 const args={kind:'attackPiece',id:t.id};
 assert.equal(World.interact(g,hero,args,{attackValue:()=>0}).damage,0);
 assert.equal(t.hp,5);
 assert.equal(g.enemyRules1074.receipts.flamingLongsword1061,undefined);
 const hit=World.interact(g,hero,args,{attackValue:()=>4,log:line=>log.push(line)});
 assert.deepEqual(hit,{cost:1,damage:5,defeated:true,pieceId:t.id});
 assert.equal(g.actions,1);
 assert.equal(World.interactionOptions(g,hero).length,0);
 assert.deepEqual(ledger(g).ignite,{});
 assert.deepEqual(log,['Flaming Longsword — Blazing Strike: Tribal Totem suffers 1 Fire Damage.']);
 assert.equal(World.damageEnemy(g,a,4,sword).damage,4);
 assert.equal(burning(a),true);
});
