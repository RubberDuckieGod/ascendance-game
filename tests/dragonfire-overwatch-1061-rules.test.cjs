'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const Overwatch=require('../server/dragonfire-overwatch-1061.js');
const World=require('../public/enemy-world-v1074.js');
const Attack=require('../public/enemy-hero-attack-v1074.js');

const card={id:'H005-017',uid:'H005-017-0',name:'Overwatch',category:'Attack',speed:'Reaction',cost:1};
const enemy={id:'E001',workbookId:'E001',name:'Goblin Raider',roomEnemyId3301:'raider',hp:6,max:6,move:1,conditions:[]};
const tile=(edges,enemies=[])=>({id:'L001',name:'Forest Path',terrain:'Forest',revealed:true,edges,enemies});

function state(){
 return {phase:'Hero Phase',round:2,campaign:{instanceId32537:'overwatch-example',currentQuest:'Q004',questAttempt:1},
  partyHeroes:['Rowan'],heroRuntimeStates:{Rowan:{x:0,y:0,hp:8,actions:1,conditions:[],hand:[{...card}],discard:[]}},
  equipped:{Rowan:{Weapon:'EQ045'}},inventory:{Rowan:[{id:'LT147',kind:'loot',qty:1}]},
  tiles:{'0,0':tile({E:1}),'1,0':tile({W:1,E:1}),'2,0':tile({W:1},[structuredClone(enemy)])}};
}

const request={enemyId:'raider',cardUid:card.uid,route:['2,0','1,0']};
const hit={enemyId:'raider',enemyHpBefore:6,enemyHpAfter:3,incoming:3,afterDamage:3,beforeState:{},heroConditions:[],
 attack:{attackerId:'Rowan',isAttack:true,weaponAttack:false,ranged:true,damageType:'Physical',eventId:'attack-1'}};

test('Overwatch verifies the held physical Reaction, saved Action, and legal visible entry without mutating the room',()=>{
 const game=state(),before=structuredClone(game);
 const approved=Overwatch.offer(game,request);
 assert.deepEqual(approved,{hero:'Rowan',enemyId:'raider',cardUid:card.uid,tileKey:'1,0',rowanKey:'0,0',weaponId:'EQ045',
  route:['2,0','1,0'],enemyName:'Goblin Raider',scope:World.phaseToken(game)});
 assert.deepEqual(game,before);

 for(const modify of [
  g=>{g.tiles['1,0'].edges.E=0},
  g=>{g.tiles['1,0'].revealed=false},
  g=>{g.tiles['2,0'].enemies[0].conditions=['Rooted']},
  g=>{g.tiles['2,0'].enemies[0].conditions=['Hidden']},
  g=>{g.heroRuntimeStates.Rowan.attackOnlyActions=1},
  g=>{g.heroRuntimeStates.Rowan.conditions=['Disarmed']},
  g=>{g.equipped.Rowan.Weapon='EQ003'},
  g=>{g.inventory.Rowan=[]},
  g=>{g.heroRuntimeStates.Rowan.hand=[{...card,uid:'another'}]},
  g=>{g.heroRuntimeStates.Rowan.hand.push({...card})},
 ]){
  const invalid=state();modify(invalid);
  assert.ok(Overwatch.offer(invalid,request).error,JSON.stringify(invalid));
 }
 assert.match(Overwatch.offer(game,{...request,route:['2,0','1,0','0,0']}).error,/entry route/);
});

test('Confirmed Overwatch damage creates the canonical Ember receipt once and rejects substitutes',()=>{
 const game=state(),approved=Overwatch.offer(game,request),before=structuredClone(game);
 const result=Overwatch.settle(game,approved,hit);
 assert.deepEqual(result,{hero:'Rowan',targetId:'raider',baseHp:3,afterHp:2,damage:1,
  receipt:{scope:'["overwatch-example","Q004",1,0]',round:2,enemyUid:'raider',eventId:'attack-1'}});
 assert.deepEqual(game,before);

 for(const alter of [
  proof=>{proof.enemyId='different'},
  proof=>{proof.enemyHpBefore=7},
  proof=>{proof.incoming=2},
  proof=>{proof.afterDamage=2},
  proof=>{proof.attack.isAttack=false},
  proof=>{proof.attack.attackerId='Aldric'},
  proof=>{proof.attack.ranged=false},
  proof=>{proof.attack.eventId=''},
 ]){
  const forged=structuredClone(hit);alter(forged);
  assert.ok(Overwatch.settle(game,approved,forged).error);
 }
 const next=structuredClone(game);next.round++;
 assert.match(Overwatch.settle(next,approved,hit).error,/expired/);
 game[World.dragonfireField]={Rowan:result.receipt};
 assert.match(Overwatch.settle(game,approved,hit).error,/available Dragonfire Ember/);
});

test('The approved Overwatch uses Shadow damage when Rowan wields the Hexwood Wand',()=>{
 const game=state();game.equipped.Rowan.Weapon='EQ123';
 const approved=Overwatch.offer(game,request);
 assert.equal(approved.weaponId,'EQ123');
 assert.match(Overwatch.settle(game,approved,hit).error,/Overwatch Attack/);
 assert.equal(Overwatch.settle(game,approved,{...hit,attack:{...hit.attack,weaponAttack:true,damageType:'Shadow'}}).baseHp,3);
});

test('EQ116 Overwatch uses Channel on its exact Reaction when no Dragonfire Ember is carried',()=>{
 const game=state(),hero='Rowan';
 game.equipped[hero].Weapon='EQ116';game.inventory[hero]=[];
 Object.assign(game.tiles['0,0'],{id:'L068',name:'Scholar’s Row',terrain:'Urban',traits:['Urban','Academic','Arcane'],arcaneUntilRound:game.round});
 const approved=Overwatch.offer(game,request);
 assert.equal(approved.channelOverwatch1061,true);
 const proof=structuredClone(hit),receipt={round:2,cardUid:card.uid,eventId:proof.attack.eventId};
 proof.enemyHpAfter=1;proof.afterDamage=5;
 proof.attack.channelAttack1061={round:2,cardUid:card.uid,minimum:0,withoutBonus:3};
 const result=Overwatch.settle(game,approved,proof);
 assert.deepEqual(result,{targetId:'raider',baseHp:1,afterHp:1,channelAttack1061:{hero,scope:World.scope(game),receipt}});
 assert.match(Overwatch.settle(game,approved,hit).error,/Channel requires/);
 proof.attack.channelAttack1061.cardUid='another-copy';
 assert.match(Overwatch.settle(game,approved,proof).error,/Channel requires/);
 World.takeChannelAttack(game,hero,receipt,receipt.eventId);
 assert.deepEqual(Overwatch.settle(game,approved,hit),{targetId:'raider',baseHp:3,afterHp:3});
});

test('EQ136 alone routes Rowan’s paid Overwatch and preserves its one Open Channel receipt',()=>{
 const game=state(),hero='Rowan';
 game.equipped[hero].Armor='EQ136';game.inventory[hero]=[];
 const approved=Overwatch.offer(game,request);
 assert.equal(approved.robeOverwatch1061,true);
 const quote={round:game.round,cardUid:card.uid,minimum:0,withoutBonus:hit.incoming};
 const boosted={...hit,enemyHpAfter:2,afterDamage:4,attack:{...hit.attack,openChannelOverwatch1061:quote}};
 assert.match(Overwatch.settle(game,approved,hit).error,/exact Overwatch card/);
 assert.deepEqual(Overwatch.settle(game,approved,boosted),{targetId:'raider',baseHp:2,afterHp:2,
  openChannelOverwatch1061:{hero,scope:World.scope(game),weapon:'EQ136',receipt:{round:2,eventId:hit.attack.eventId}}});
 const wrong={...boosted,attack:{...boosted.attack,openChannelOverwatch1061:{...quote,cardUid:'another-copy'}}};
 assert.match(Overwatch.settle(game,approved,wrong).error,/exact Overwatch card/);
 World.recordStarterAttackBonuses(game,hero,['EQ136'],hit.attack.eventId);
 const saved=JSON.parse(JSON.stringify(game));
 assert.match(Overwatch.settle(saved,approved,boosted).error,/unused Robes bonus/);
 assert.deepEqual(Overwatch.settle(saved,approved,hit),{targetId:'raider',baseHp:3,afterHp:3});
});

test('Zero damage and a lethal base Overwatch leave Dragonfire unused',()=>{
 const game=state(),approved=Overwatch.offer(game,request);
 assert.equal(Overwatch.settle(game,approved,{...hit,enemyHpAfter:6,incoming:0,afterDamage:0}),null);
 assert.equal(Overwatch.settle(game,approved,{...hit,enemyHpAfter:0,incoming:6,afterDamage:6}),null);
 assert.equal(World.dragonfireAvailable(game,'Rowan'),true);
});

test('A ranged Weapon can resolve Overwatch when the Enemy enters Rowan’s own Location',()=>{
 const game=state();game.heroRuntimeStates.Rowan.x=1;
 const approved=Overwatch.offer(game,request);
 assert.equal(Overwatch.settle(game,approved,{...hit,attack:{...hit.attack,ranged:false}}).damage,1);
 assert.ok(Overwatch.settle(game,approved,hit).error);
});

test('Overwatch uses Hunter’s Eye against the entering Wolf before the separate Ember damage',()=>{
 const game=state(),attacker=game.tiles['2,0'].enemies[0];
 Object.assign(attacker,{id:'E020',workbookId:'E020',name:'Wolf'});
 const approved=Overwatch.offer(game,request);
 assert.equal(approved.enemyName,'Wolf');
 assert.match(Overwatch.settle(game,approved,hit).error,/damage no longer matches/);
 const result=Overwatch.settle(game,approved,{...hit,enemyHpAfter:2,afterDamage:4});
 assert.equal(result.baseHp,2);
 assert.equal(result.afterHp,1);
 assert.equal(result.damage,1);
});

function heavyCrossbow(game,{ember=false}={}){
 game.equipped.Rowan.Weapon='EQ054';
 game.equippedInstances1061={Rowan:{Weapon:{id:'EQ054',instanceId:'rowan-overwatch-crossbow'}}};
 if(!ember)game.inventory.Rowan=[];
 return Attack.reloadableCrossbow(game,'Rowan','EQ054').copy;
}

test('An authenticated Heavy Crossbow Overwatch unloads the exact copy without a Dragonfire Ember',()=>{
 const game=state(),heavyCrossbowCopy=heavyCrossbow(game),before=structuredClone(game);
 const approved=Overwatch.offer(game,request);
 assert.equal(approved.heavyCrossbowCopy,heavyCrossbowCopy);
 assert.deepEqual(Overwatch.settle(game,approved,hit),{heavyCrossbowCopy,targetId:'raider',baseHp:3,afterHp:3});
 assert.deepEqual(game,before);

 const changed=structuredClone(game);
 changed.equippedInstances1061.Rowan.Weapon.instanceId='another-physical-crossbow';
 assert.match(Overwatch.settle(changed,approved,hit).error,/original Enemy entry and Rowan’s ranged Weapon/);
 game[Attack.explosiveCrossbowField]={[heavyCrossbowCopy]:true};
 assert.match(Overwatch.offer(game,request).error,/Reload the Heavy Crossbow/);
 assert.match(Overwatch.settle(game,approved,hit).error,/Reload the Heavy Crossbow/);
});

test('Forest Spirit defense can reduce Heavy Crossbow Overwatch to zero without keeping it loaded',()=>{
 const game=state(),heavyCrossbowCopy=heavyCrossbow(game,{ember:true});
 const target=game.tiles['2,0'].enemies[0];
 Object.assign(target,{id:'E031',workbookId:'E031',name:'Forest Spirit',hp:24,max:24});
 const approved=Overwatch.offer(game,request);
 const prevented={...hit,enemyHpBefore:24,enemyHpAfter:24,afterDamage:0,incoming:5};
 assert.deepEqual(Overwatch.settle(game,approved,prevented),{heavyCrossbowCopy,targetId:'raider',baseHp:24,afterHp:24});
 assert.match(Overwatch.settle(game,approved,{...prevented,enemyHpAfter:19,afterDamage:5}).error,/damage no longer matches/);
 assert.equal(World.dragonfireAvailable(game,'Rowan'),true);
});

test('A positive Heavy Crossbow Overwatch can unload its copy and spend a separate Dragonfire Ember',()=>{
 const game=state(),heavyCrossbowCopy=heavyCrossbow(game,{ember:true});
 const result=Overwatch.settle(game,Overwatch.offer(game,request),hit);
 assert.equal(result.heavyCrossbowCopy,heavyCrossbowCopy);
 assert.deepEqual([result.baseHp,result.afterHp,result.damage,result.receipt.eventId],[3,2,1,'attack-1']);
});

test('Overwatch still unloads the Heavy Crossbow if an earlier Attack has reserved the party Ember',()=>{
 const game=state(),heavyCrossbowCopy=heavyCrossbow(game,{ember:true});
 const result=Overwatch.settle(game,Overwatch.offer(game,request),hit,{allowDragonfire:false});
 assert.deepEqual(result,{heavyCrossbowCopy,targetId:'raider',baseHp:3,afterHp:3});
});

test('Arcane Ballista Overwatch uses the exact physical Force shot and preserves the target’s Barrier',()=>{
 const game=state();game.equipped.Rowan.Weapon='EQ058';game.inventory.Rowan=[];
 game.equippedInstances1061={Rowan:{Weapon:{id:'EQ058',instanceId:'rowan-overwatch-ballista'}}};
 const target=game.tiles['2,0'].enemies[0];Object.assign(target,{hp:12,max:12,armor:8,conditions:['Barrier']});
 const copy=Attack.arcaneBallistaCopy(game,'Rowan'),before=structuredClone(game),approved=Overwatch.offer(game,request);
 assert.equal(approved.arcaneBallistaCopy,copy);
 const attack={...hit.attack,weaponAttack:true,weaponId:'EQ058',damageType:'Force',arcaneBallista1061:{copy,cardUid:card.uid}};
 const strike={...hit,enemyHpBefore:12,enemyHpAfter:9,attack};
 assert.deepEqual(Overwatch.settle(game,approved,strike),{targetId:'raider',baseHp:9,afterHp:9,arcaneBallistaCopy:copy});
 assert.deepEqual(game,before);
 const invalid=structuredClone(strike);invalid.attack.arcaneBallista1061.cardUid='other-card';
 assert.match(Overwatch.settle(game,approved,invalid).error,/approved physical card/);
 invalid.attack.arcaneBallista1061.cardUid=card.uid;invalid.attack.arcaneBallista1061.copy='EQ058:copy:other';
 assert.match(Overwatch.settle(game,approved,invalid).error,/approved physical card/);
 game[Attack.arcaneBallistaField]={[copy]:true};
 assert.match(Overwatch.offer(game,request).error,/Exhausted/);
 assert.match(Overwatch.settle(game,approved,strike).error,/Exhausted/);
});

test('Arcane Ballista Overwatch requires an open revealed path at the printed third connection',()=>{
 const game=state();game.equipped.Rowan.Weapon='EQ058';game.inventory.Rowan=[];
 const target=game.tiles['2,0'].enemies.pop();
 game.tiles['2,0'].edges.E=1;game.tiles['3,0']=tile({W:1,E:1});game.tiles['4,0']=tile({W:1},[target]);
 const adjacent={...request,route:['4,0','3,0']};
 assert.equal(Overwatch.offer(game,adjacent).arcaneBallistaCopy,'EQ058');
 game.tiles['3,0'].edges.E=0;game.tiles['4,0'].edges.W=0;
 game.tiles['3,0'].edges.N=1;game.tiles['3,-1']=tile({S:1},[target]);game.tiles['4,0'].enemies=[];
 assert.match(Overwatch.offer(game,{...request,route:['3,-1','3,0','2,0']}).error,/entry route/);
 game.tiles['0,0'].edges.E={blocked:true};
 assert.match(Overwatch.offer(game,{...request,route:['3,-1','3,0']}).error,/Location Rowan can target/);
 game.tiles['0,0'].edges.E=1;game.heroRuntimeStates.Rowan.attackOnlyActions=1;
 assert.match(Overwatch.offer(game,{...request,route:['3,-1','3,0']}).error,/saved general Action/);
});

test('Arcane Ballista Overwatch retains the approved entry when a Bodyguard intercepts at that Location',()=>{
 const game=state();game.equipped.Rowan.Weapon='EQ058';game.inventory.Rowan=[];
 const leader=game.tiles['2,0'].enemies[0];Object.assign(leader,{id:'E006',workbookId:'E006',name:'Goblin leader'});
 const guard={...leader,id:'E018',workbookId:'E018',name:'Bodyguard',roomEnemyId3301:'bodyguard',hp:10,max:10,conditions:['Barrier']};
 game.tiles['1,0'].enemies.push(guard);
 const approved=Overwatch.offer(game,request);
 assert.equal(approved.enemyId,leader.roomEnemyId3301);
 const attack={...hit.attack,weaponAttack:true,weaponId:'EQ058',damageType:'Force',arcaneBallista1061:{copy:'EQ058',cardUid:card.uid}};
 const wrong={...hit,attack};
 assert.match(Overwatch.settle(game,approved,wrong).error,/original Enemy/);
 const intercepted={...hit,enemyId:guard.roomEnemyId3301,enemyHpBefore:10,enemyHpAfter:7,attack};
 assert.deepEqual(Overwatch.settle(game,approved,intercepted),{targetId:guard.roomEnemyId3301,baseHp:7,afterHp:7,arcaneBallistaCopy:'EQ058'});
});

test('EQ134 authenticates Opening Cut on the first same-Location Overwatch Attack and preserves its negative boundaries',()=>{
 const game=state(),hero='Rowan';
 game.equipped[hero].Weapon='EQ134';game.inventory[hero]=[];game.phase='World Phase';
 game.tiles['1,0'].enemies=game.tiles['2,0'].enemies.splice(0);
 const origin={...request,route:['1,0','0,0']};
 const answer=Overwatch.offer(game,origin);
 assert.equal(answer.starterOverwatch1061,true);
 assert.equal(answer.weaponId,'EQ134');
 game.tiles['2,0'].enemies=game.tiles['1,0'].enemies.splice(0);
 assert.match(Overwatch.offer(game,request).error,/only target an Enemy in Rowan’s Location/);
 game.tiles['1,0'].enemies=game.tiles['2,0'].enemies.splice(0);
 const proof={...hit,enemyHpAfter:2,afterDamage:4,attack:{...hit.attack,ranged:false,weaponAttack:true,
  starterRiposte1061:{weapon:'EQ134',round:game.round,cardUid:card.uid,minimum:0,withoutBonus:3}}};
 const accepted=Overwatch.settle(game,answer,proof);
 assert.deepEqual(accepted,{targetId:'raider',baseHp:2,afterHp:2,
  starterRiposte1061:{hero,scope:World.scope(game),weapon:'EQ134',receipt:{round:game.round,eventId:'attack-1'}}});
 const changed=structuredClone(proof);changed.attack.starterRiposte1061.cardUid='different-card';
 assert.match(Overwatch.settle(game,answer,changed).error,/exact starter weapon/);
 const plain={...hit,attack:{...hit.attack,ranged:false,weaponAttack:true}};
 assert.match(Overwatch.settle(game,answer,plain).error,/unused Round bonus/);
 const withAlly=structuredClone(game);
 withAlly.partyHeroes.push('Aldric');withAlly.hero={x:0,y:0};withAlly.hp=12;
 assert.match(Overwatch.settle(withAlly,answer,proof).error,/unused Round bonus/);
 assert.deepEqual(Overwatch.settle(withAlly,answer,plain),{targetId:'raider',baseHp:3,afterHp:3});
 World.recordStarterAttackBonuses(game,hero,['EQ134'],'prior-attack');
 assert.equal(Overwatch.offer(game,origin).starterOverwatch1061,true);
 assert.deepEqual(Overwatch.settle(game,answer,plain),{targetId:'raider',baseHp:3,afterHp:3});
 assert.match(Overwatch.settle(game,answer,proof).error,/unused Round bonus/);
});

test('EQ134 melee Overwatch also prices an independently ready pair of Channeler’s Robes',()=>{
 const game=state(),hero='Rowan';
 game.equipped[hero]={Weapon:'EQ134',Armor:'EQ136'};
 game.inventory[hero]=[];game.phase='World Phase';
 game.tiles['1,0'].enemies=game.tiles['2,0'].enemies.splice(0);
 const answer=Overwatch.offer(game,{...request,route:['1,0','0,0']});
 const proof={...hit,enemyHpAfter:1,afterDamage:5,attack:{...hit.attack,ranged:false,weaponAttack:true,
  starterRiposte1061:{weapon:'EQ134',round:game.round,cardUid:card.uid,minimum:0,withoutBonus:3},
  openChannelOverwatch1061:{round:game.round,cardUid:card.uid,minimum:0,withoutBonus:4}}};
 const accepted=Overwatch.settle(game,answer,proof);
 assert.equal(accepted.afterHp,1);
 assert.equal(accepted.starterRiposte1061.weapon,'EQ134');
 assert.equal(accepted.openChannelOverwatch1061.weapon,'EQ136');
 assert.deepEqual(accepted.starterRiposte1061.receipt,accepted.openChannelOverwatch1061.receipt);
});

for(const [branch,foilReady,otherEnemy] of [['sole entrant',true,false],['second living Enemy',true,true],['spent Foil',false,false]])
test(`EQ133 and EQ136 Overwatch price independent bonuses for the ${branch}`,()=>{
 const game=state(),hero='Rowan';
 Object.assign(game,{phase:'World Phase',inventory:{[hero]:[]}});
 game.equipped[hero]={Weapon:'EQ133',Armor:'EQ136'};
 const distant=structuredClone(game);
 assert.ok(Overwatch.offer(distant,request).error);
 game.tiles['1,0'].enemies=game.tiles['2,0'].enemies.splice(0);
 const origin={...request,route:['1,0','0,0']};
 if(otherEnemy)game.tiles['0,0'].enemies.push({...enemy,roomEnemyId3301:'second-raider'});
 if(!foilReady)World.recordStarterAttackBonuses(game,hero,['EQ133'],'earlier-attack');
 const answer=Overwatch.offer(game,origin);
 assert.equal(answer.weaponId,'EQ133');
 assert.equal(answer.starterOverwatch1061,true);
 assert.equal(answer.robeOverwatch1061,true);
 const singleCombat=foilReady&&!otherEnemy;
 const quote={round:game.round,cardUid:card.uid,minimum:0,withoutBonus:hit.incoming};
 const proof={...hit,enemyHpAfter:6-(4+Number(singleCombat)),afterDamage:4+Number(singleCombat),
  attack:{...hit.attack,ranged:false,weaponAttack:true,
   ...(singleCombat?{starterRiposte1061:{...quote,weapon:'EQ133'}}:{}),
   openChannelOverwatch1061:{...quote,withoutBonus:hit.incoming+Number(singleCombat)},
  }};
 const accepted=Overwatch.settle(game,answer,proof);
 assert.equal(accepted.afterHp,proof.enemyHpAfter);
 const receipt={round:game.round,eventId:hit.attack.eventId};
 assert.deepEqual(accepted.openChannelOverwatch1061,{hero,scope:World.scope(game),weapon:'EQ136',receipt});
 assert.deepEqual(accepted.starterRiposte1061,singleCombat?{hero,scope:World.scope(game),weapon:'EQ133',receipt}:undefined);
 const wrongStarter={...proof,attack:{...proof.attack,starterRiposte1061:{...quote,weapon:'EQ134'}}};
 assert.match(Overwatch.settle(game,answer,wrongStarter).error,/exact starter weapon/);
 const hidden=structuredClone(game);hidden.tiles['1,0'].enemies[0].conditions=['Hidden'];
 assert.match(Overwatch.offer(hidden,origin).error,/visible living Enemy/);
});
