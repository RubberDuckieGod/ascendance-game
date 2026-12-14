'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const Counter=require('../server/dragonfire-counter-1061.js');
const World=require('../public/enemy-world-v1074.js');

const cardId={Kael:'H009-018',Garruk:'H012-018',Lucien:'H015-005'};
const raider={workbookId:'E001',name:'Goblin Raider',roomEnemyId3301:'raider',hp:6,max:6,move:1,conditions:[]};
const tile=(edges,enemies=[])=>({id:'L001',name:'Forest Path',terrain:'Forest',revealed:true,edges,enemies});

function state(hero,withEmber=true){
 const {id,cost}=Counter.rule(hero),card={id,uid:id+'-0',speed:'Reaction',cost};
 return {phase:'Hero Phase',round:2,campaign:{instanceId32537:'counter-example',currentQuest:'Q004',questAttempt:1},
  partyHeroes:[hero],heroRuntimeStates:{[hero]:{x:0,y:0,hp:8,actions:Counter.rule(hero).cost,conditions:[],hand:[card],discard:[]}},
  equipped:{[hero]:{}},inventory:{[hero]:withEmber?[{id:'LT147',kind:'loot',qty:1}]:[]},
  tiles:{'0,0':tile({E:1},[structuredClone(raider)]),'1,0':tile({W:1})}};
}

function request(g,hero){
 return {hero,enemyId:'raider',cardUid:Counter.rule(hero).id+'-0',hitId:`${World.phaseToken(g)}:raider:1/1`,
  hit:{heroKey:'0,0',enemyKey:'0,0',heroHpBefore:8,heroHpAfter:['Garruk','Malachar'].includes(hero)?6:8,attackResolved:true}};
}

const strike=hero=>({enemyId:'raider',enemyHpBefore:6,enemyHpAfter:3,incoming:3,afterDamage:3,beforeState:{},heroConditions:[],enemyConditions:[],
 attack:{attackerId:hero,isAttack:true,ranged:false,weaponAttack:false,damageType:'Physical',eventId:'counter-1'}});

test('Blood for Blood requires actual surviving loss and Riposte requires a resolved zero-damage Attack',()=>{
 for(const hero of ['Garruk','Lucien']){
  const game=state(hero),choice=request(game,hero);
  assert.deepEqual(Counter.offer(game,choice),{hero,cardId:cardId[hero],cardUid:choice.cardUid,enemyId:'raider',
   enemyName:'Goblin Raider',hitId:choice.hitId,scope:World.phaseToken(game),hit:choice.hit});
  for(const changed of [{attackResolved:false},{heroHpAfter:hero==='Garruk'?8:6},{heroHpAfter:0},{heroHpBefore:100},
   {heroHpAfter:9},{heroKey:'1,0'}]){
   assert.ok(Counter.offer(game,{...choice,hit:{...choice.hit,...changed}}).error);
  }
  for(const hitId of [undefined,'not-an-activation',choice.hitId.replace(':1/1',':2/1'),choice.hitId.replace(':1/1',':1/5')]){
   assert.ok(Counter.offer(game,{...choice,hitId}).error);
  }
  const misplaced=structuredClone(game);
  misplaced.heroRuntimeStates[hero].x=1;
  assert.match(Counter.offer(misplaced,choice).error,/current revealed Location/);
  assert.ok(Counter.offer(game,{...choice,enemyId:'another'}).error);
  assert.ok(Counter.offer(game,{...choice,cardUid:'another'}).error);
  const unit=game.heroRuntimeStates[hero];
  unit.attackOnlyActions=1;
  assert.match(Counter.offer(game,choice).error,/saved general Action/);
  unit.attackOnlyActions=0;unit.conditions=['Stunned'];
  assert.match(Counter.offer(game,choice).error,/able to React/);
 }
});

test('A moved attacker must use its legal reciprocal entry to the Hero’s current Location',()=>{
 const game=state('Lucien'),choice=request(game,'Lucien');
 game.tiles['1,0'].enemies=game.tiles['0,0'].enemies.splice(0);
 assert.match(Counter.offer(game,choice).error,/legal entry/);
 choice.hit.enemyRoute=['1,0','0,0'];
 const approved=Counter.offer(game,choice);
 assert.deepEqual(approved.hit.enemyRoute,choice.hit.enemyRoute);
 assert.equal(Counter.settle(game,approved,strike('Lucien')).dragonfire.afterHp,2);
 game.tiles['0,0'].edges.E=0;
 assert.match(Counter.offer(game,choice).error,/legal entry/);
});

test('Each approved Basic Attack uses canonical base damage and a separate positive Ember receipt',()=>{
 for(const hero of ['Garruk','Lucien']){
  const game=state(hero),approved=Counter.offer(game,request(game,hero)),before=structuredClone(game);
  const result=Counter.settle(game,approved,strike(hero));
  assert.deepEqual(result,{hero,enemyId:'raider',baseHp:3,afterHp:2,damage:3,dragonfire:{hero,targetId:'raider',
   baseHp:3,afterHp:2,damage:1,receipt:{scope:'["counter-example","Q004",1,0]',round:2,enemyUid:'raider',eventId:'counter-1'}}});
  assert.deepEqual(game,before);
  game[World.dragonfireField]={[hero]:result.dragonfire.receipt};
  assert.deepEqual(Counter.settle(game,approved,strike(hero)),{hero,enemyId:'raider',baseHp:3,afterHp:3,damage:3});
  game.round++;
  assert.match(Counter.settle(game,approved,strike(hero)).error,/expired/);
 }
});

test('A Basic counter works without an Ember or Weapon and cannot substitute a forged hit',()=>{
 const hero='Garruk',game=state(hero,false),approved=Counter.offer(game,request(game,hero)),proof=strike(hero);
 assert.deepEqual(Counter.settle(game,approved,{...proof,heroConditions:['Disarmed']}),
  {hero,enemyId:'raider',baseHp:3,afterHp:3,damage:3});
 for(const change of [candidate=>{candidate.enemyId='another'},candidate=>{candidate.attack.isAttack=false},
  candidate=>{candidate.attack.attackerId='Lucien'},candidate=>{candidate.attack.ranged=true},
  candidate=>{candidate.attack.weaponAttack=true},candidate=>{candidate.attack.eventId=''},
  candidate=>{candidate.incoming=2},candidate=>{candidate.enemyHpBefore=7},candidate=>{candidate.heroConditions=['Stunned']}]){
  const invalid=structuredClone(proof);change(invalid);
  assert.ok(Counter.settle(game,approved,invalid).error);
 }
});

for(const hero of ['Lucien','Kael','Garruk'])for(const weapon of ['EQ133','EQ134'])test(
 `${weapon} applies its unused printed bonus to the legal ${Counter.rule(hero).name}`,()=>{
 const game=state(hero,false),choice=request(game,hero),proof=strike(hero);
 game.equipped[hero].Weapon=weapon;
 const approved=Counter.offer(game,choice);
 const quote={weapon,round:game.round,cardUid:choice.cardUid,minimum:0,withoutBonus:proof.incoming};
 assert.match(Counter.settle(game,approved,proof).error,/unused Round bonus/);
 const boosted={...proof,enemyHpAfter:2,afterDamage:4,attack:{...proof.attack,starterRiposte1061:quote}};
 const settled=Counter.settle(game,approved,boosted);
 assert.equal(settled.damage,4);
 assert.deepEqual(settled.starterRiposte1061,{hero,scope:World.scope(game),weapon,receipt:{round:2,eventId:proof.attack.eventId}});
 const wrongCard={...boosted,attack:{...boosted.attack,starterRiposte1061:{...quote,cardUid:'another-copy'}}};
 assert.match(Counter.settle(game,approved,wrongCard).error,/unused Round bonus/);
 const blocked=structuredClone(game);
 if(weapon==='EQ133')blocked.tiles['0,0'].enemies.push({...raider,roomEnemyId3301:'other-raider'});
 else{
  const ally=hero==='Kael'?'Lucien':'Kael';
  blocked.partyHeroes.push(ally);
  blocked.heroRuntimeStates[ally]={x:0,y:0,hp:9,conditions:[]};
 }
 assert.match(Counter.settle(blocked,approved,boosted).error,/unused Round bonus/);
 assert.equal(Counter.settle(blocked,approved,proof).damage,3);
 World.recordStarterAttackBonuses(game,hero,[weapon],proof.attack.eventId);
 const saved=JSON.parse(JSON.stringify(game));
 assert.match(Counter.settle(saved,approved,boosted).error,/unused Round bonus/);
 assert.equal(Counter.settle(saved,approved,proof).damage,3);
});

test('A counter Basic Attack with the equipped Hexwood Wand carries Shadow damage',()=>{
 const hero='Lucien',game=state(hero,false),proof=strike(hero);
 game.equipped[hero].Weapon='EQ123';
 const approved=Counter.offer(game,request(game,hero));
 proof.attack.weaponAttack=true;
 assert.match(Counter.settle(game,approved,proof).error,/approved Basic Attack/);
 proof.attack.damageType='Shadow';
 assert.equal(Counter.settle(game,approved,proof).damage,3);
});

for(const immediate of [false,true])test(`EQ058 paid Riposte replays an exact local Force shot in the ${immediate?'immediate':'normal'} Enemy job`,()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lucien',game=state(hero,false);
 const enemy=game.tiles['0,0'].enemies[0],barrier={name:'Barrier',remaining:2};
 Object.assign(enemy,{hp:24,max:24,armor:18,conditions:[barrier]});
 game.equipped[hero].Weapon='EQ058';
 const choice={...request(game,hero),immediate},approved=Counter.offer(game,choice);
 const incoming=A.resolve(structuredClone(game),hero,{key:'0,0'},{primaryWeaponOnly:true,enemy}).attackValue;
 const proof={...strike(hero),sourceEnemyId:'raider',enemyHpBefore:24,enemyHpAfter:24-incoming,incoming,afterDamage:incoming,enemyConditions:[barrier],
  payment:{cardUid:choice.cardUid,before:1,after:0,attackOnly:0,discarded:true},
  attack:{attackerId:hero,isAttack:true,ranged:false,weaponAttack:true,weaponId:'EQ058',damageType:'Force',eventId:'ballista-riposte',
   arcaneBallista1061:{copy:'EQ058',cardUid:choice.cardUid}}};
 const settled=Counter.settle(game,approved,proof);
 assert.equal(settled.error,undefined,settled.error);
 assert.equal(settled.arcaneBallistaCopy,'EQ058');
 assert.equal(settled.damage,incoming);
 for(const [change,message] of [
  [shot=>{shot.payment.after=1},/spend one saved general Action/],
  [shot=>{shot.attack.arcaneBallista1061.cardUid='wrong-card'},/exact ready Arcane Ballista/],
  [shot=>{shot.attack.arcaneBallista1061.copy='wrong-copy'},/exact ready Arcane Ballista/],
  [shot=>{shot.enemyId='unrelated-attacker'},/original Enemy or its legal Bodyguard/],
  [shot=>{shot.attack.damageType='Physical'},/approved Basic Attack/],
  [shot=>{shot.incoming++},/actual Arcane Ballista Attack value/],
 ]){
  const invalid=structuredClone(proof);change(invalid);
  assert.match(Counter.settle(game,approved,invalid).error,message);
 }
 game[A.arcaneBallistaField]={EQ058:true};
 assert.match(Counter.offer(game,choice).error,/Exhausted/);
 assert.match(Counter.settle(game,approved,proof).error,/Exhausted/);
});

test('EQ058 paid Riposte accepts only the canonical Bodyguard redirect and exhausts on ordinary prevention',()=>{
 const A=require('../public/enemy-hero-attack-v1074.js'),hero='Lucien',game=state(hero,false);
 const enemy=game.tiles['0,0'].enemies[0],barrier={name:'Barrier',remaining:2};
 Object.assign(enemy,{workbookId:'E010',hp:24,max:24,armor:18,conditions:[barrier]});
 game.tiles['0,0'].enemies.push({...enemy,roomEnemyId3301:'bodyguard',workbookId:'E018'});
 game.equipped[hero].Weapon='EQ058';
 const choice=request(game,hero),approved=Counter.offer(game,choice);
 const attack={attackerId:hero,isAttack:true,ranged:false,weaponAttack:true,weaponId:'EQ058',damageType:'Force',eventId:'ballista-riposte',
  arcaneBallista1061:{copy:'EQ058',cardUid:choice.cardUid}};
 const incoming=A.arcaneBallistaCounterValue(structuredClone(game),hero,'0,0',enemy,attack);
 const proof={...strike(hero),sourceEnemyId:'raider',enemyId:'bodyguard',enemyHpBefore:24,enemyHpAfter:24-incoming,incoming,
  afterDamage:incoming,enemyConditions:[barrier],payment:{cardUid:choice.cardUid,before:1,after:0,attackOnly:0,discarded:true},attack};
 assert.equal(Counter.settle(game,approved,proof).enemyId,'bodyguard');
 assert.match(Counter.settle(game,approved,{...proof,enemyId:'raider'}).error,/original Enemy or its legal Bodyguard/);
 game.tiles['0,0'].enemies.pop();enemy.workbookId='E031';
 const prevented=Counter.settle(game,Counter.offer(game,choice),{...proof,enemyId:'raider',enemyHpAfter:24,afterDamage:0});
 assert.equal(prevented.arcaneBallistaCopy,'EQ058');
 assert.equal(prevented.damage,0);
});

test('H015-005 Riposte preserves the separate loaded Heavy Crossbow path',()=>{
 const hero='Lucien',game=state(hero,false),choice=request(game,hero),proof=strike(hero);
 game.equipped[hero].Weapon='EQ054';
 const approved=Counter.offer(game,choice);
 proof.attack.weaponId='EQ054';
 const result=Counter.settle(game,approved,proof);
 assert.equal(result.heavyCrossbowCopy,'EQ054');
 assert.equal(result.damage,3);
});

test('EQ116 Channel applies once to damage from each authenticated post-damage Reaction card',()=>{
 for(const [hero,arcane,immediate] of [['Kael',false,false],['Garruk',true,false],['Lucien',true,true]]){
  const game=state(hero,false);
  game.equipped[hero].Weapon='EQ116';
  if(arcane)Object.assign(game.tiles['0,0'],{id:'L068',traits:['Urban','Academic','Arcane'],arcaneUntilRound:game.round});
  const offered=Counter.offer(game,{...request(game,hero),immediate}),bonus=arcane?2:1;
  const proof=strike(hero);
  proof.attack.channelAttack1061={round:2,cardUid:offered.cardUid,minimum:0,withoutBonus:3};
  proof.enemyHpAfter-=bonus;proof.afterDamage+=bonus;
  const before=structuredClone(game),settled=Counter.settle(game,offered,proof);
  const receipt={round:2,cardUid:offered.cardUid,eventId:proof.attack.eventId};
  assert.equal(settled.error,undefined);
  assert.equal(settled.afterHp,proof.enemyHpAfter);
  assert.deepEqual(settled.channelAttack1061,{hero,scope:World.scope(game),receipt});
  assert.deepEqual(game,before);
  assert.match(Counter.settle(game,offered,strike(hero)).error,/Channel requires/);
  const forged=structuredClone(proof);forged.attack.channelAttack1061.cardUid='other-copy';
  assert.match(Counter.settle(game,offered,forged).error,/Channel requires/);
  World.takeChannelAttack(game,hero,receipt,receipt.eventId);
  assert.match(Counter.settle(game,offered,proof).error,/Channel requires/);
  assert.equal(Counter.settle(game,offered,strike(hero)).afterHp,3);
 }
});

test('No Ember receipt is created if the base counter deals zero or already defeats its Enemy',()=>{
 const hero='Lucien',game=state(hero),approved=Counter.offer(game,request(game,hero)),proof=strike(hero);
 for(const damage of [0,6]){
  assert.deepEqual(Counter.settle(game,approved,{...proof,incoming:damage,afterDamage:damage,enemyHpAfter:6-damage}),
   {hero,enemyId:'raider',baseHp:6-damage,afterHp:6-damage,damage});
 }
 assert.equal(World.dragonfireAvailable(game,hero),true);
});

test('Lucien’s approved Riposte uses the original Enemy activation for Life Drain, even during a Hero turn',()=>{
 const hero='Lucien',game=state(hero,false),unit=game.heroRuntimeStates[hero];
 unit.maxHp=12;
 Object.assign(game,{activeHero:hero});
 game.equipped[hero].Weapon='EQ007';
 game.equippedInstances1061={[hero]:{Weapon:{id:'EQ007',instanceId:'lucien-vampiric-copy'}}};
 const offered=request(game,hero),turn=offered.hitId.split('/')[0],before=structuredClone(game);
 const original=strike(hero);
 const attack={...original,attack:{...original.attack,weaponAttack:true},vampiricWeapon1061:'lucien-vampiric-copy',
  beforeState:{activationToken:turn,activationSerial:1}};
 for(const immediate of [false,true]){
  const approved=Counter.offer(game,{...offered,immediate});
  const {vampiricCounter:proof}=Counter.settle(game,approved,attack);
  assert.deepEqual(proof,{hero,enemyId:'raider',weapon:'lucien-vampiric-copy',eventId:'counter-1',turn,
   heroHpBefore:8,heroHpAfter:9,enemyHpBefore:6,enemyHpAfter:3,effects:{lifeDrain:{turn,healed:1},blood:null}});
  assert.deepEqual(game,before);
  assert.match(Counter.settle(game,approved,{...attack,vampiricWeapon1061:'different-copy'}).error,/actual equipped Vampiric Longsword/);
  assert.match(Counter.settle(game,approved,{...attack,beforeState:{activationToken:'other-turn'}}).error,/original Enemy activation/);
  assert.match(Counter.settle(game,approved,attack,{vampiricUses:[proof]}).error,/distinct counterattack/);
  const secondAttack={...attack,attack:{...attack.attack,eventId:'counter-2'}};
  const once=Counter.settle(game,approved,secondAttack,{vampiricUses:[proof]}).vampiricCounter;
  assert.equal(once.heroHpAfter,8);
  assert.equal(once.effects?.lifeDrain??null,null);
  const blocked=Counter.settle(game,approved,{...attack,incoming:0,afterDamage:0,enemyHpAfter:6}).vampiricCounter;
  assert.equal(blocked.heroHpAfter,8);
  assert.equal(blocked.effects,null);
 }
 assert.equal(unit.actions,1);
});

test('A lethal Lucien Riposte credits Blood Hunger once even if Dragonfire Ember finishes the Enemy',()=>{
 const hero='Lucien',game=state(hero),offered=request(game,hero);
 game.heroRuntimeStates[hero].maxHp=12;
 game.equipped[hero].Weapon='EQ007';
 const approved=Counter.offer(game,offered),base=strike(hero);
 const attack={...base,incoming:5,afterDamage:5,enemyHpAfter:1,vampiricWeapon1061:'EQ007',
  beforeState:{activationToken:offered.hitId.split('/')[0],activationSerial:1},attack:{...base.attack,weaponAttack:true}};
 const result=Counter.settle(game,approved,attack),proof=result.vampiricCounter;
 assert.equal(result.dragonfire.damage,1);
 assert.equal(result.afterHp,0);
 assert.equal(proof.enemyHpAfter,0);
 assert.equal(proof.heroHpAfter,9);
 assert.equal(proof.effects.lifeDrain.healed,1);
 assert.equal(proof.effects.blood.targetId,hero);
 assert.equal(proof.effects.blood.amount,1);
 assert.equal(proof.effects.blood.duration,'endNextHeroActivation');
 assert.equal(game.inventory.Lucien[0].qty,1);
});


test('Counter Strike needs the exact zero-cost physical card, actual prevention and the original attacker',()=>{
 const hero='Kael',game=state(hero),offer=request(game,hero),approved=Counter.offer(game,offer);
 assert.equal(approved.cardId,'H009-018');
 assert.equal(game.heroRuntimeStates.Kael.actions,0);
 assert.equal(Counter.settle(game,approved,strike(hero)).dragonfire.afterHp,2);
 for(const hit of [{attackResolved:false},{heroHpAfter:7},{enemyKey:'1,0'}]){
  assert.ok(Counter.offer(game,{...offer,hit:{...offer.hit,...hit}}).error);
 }
 const wrongCost=structuredClone(game);
 wrongCost.heroRuntimeStates.Kael.hand[0].cost=1;
 assert.match(Counter.offer(wrongCost,offer).error,/exact Counter Strike/);
 const attackOnly=structuredClone(game);
 Object.assign(attackOnly.heroRuntimeStates.Kael,{actions:1,attackOnlyActions:1});
 assert.equal(Counter.offer(attackOnly,offer).cardId,'H009-018');
});

test('An immediate Counter Strike replays phase-dependent Enemy defenses in Hero Phase',()=>{
 const hero='Kael',game=state(hero),enemy=game.tiles['0,0'].enemies[0];
 Object.assign(enemy,{workbookId:'E024',name:'Armored Boar'});
 const current=request(game,hero),normal=Counter.offer(game,current);
 const immediate=Counter.offer(game,{...current,immediate:true});
 assert.equal(immediate.immediate,true);
 assert.equal(Counter.settle(game,immediate,strike(hero)).dragonfire.afterHp,2);
 assert.match(Counter.settle(game,normal,strike(hero)).error,/Enemy’s defenses/);
 const worldDamage={...strike(hero),afterDamage:2,enemyHpAfter:4};
 assert.equal(Counter.settle(game,normal,worldDamage).dragonfire.afterHp,4);
});

test('Kael can use the same physical Maul for Earthbreaker on an approved zero-Action Counter Strike',()=>{
 const hero='Kael',game=state(hero,false);
 game.equipped.Kael.Weapon='EQ023';
 game.equippedInstances1061={Kael:{Weapon:{id:'EQ023',instanceId:'physical-maul'}}};
 const approved=Counter.offer(game,request(game,hero)),proof=strike(hero);
 const hit={...proof,maulWeapon1061:'physical-maul',attack:{...proof.attack,weaponAttack:true}};
 const before=structuredClone(game),result=Counter.settle(game,approved,hit);
 assert.equal(result.baseHp,3);
 assert.equal(result.afterHp,3);
 assert.deepEqual(result.maulOffer.moves,[{tileKey:'1,0',name:'Forest Path'}]);
 assert.equal(result.maulOffer.weapon,'physical-maul');
 assert.equal(result.maulOffer.hero,hero);
 assert.equal(game.heroRuntimeStates.Kael.actions,0);
 assert.deepEqual(game,before);
 assert.match(Counter.settle(game,approved,{...hit,maulWeapon1061:'unowned-maul'}).error,/actual equipped Maul/);
 const unarmed=structuredClone(game);unarmed.equipped.Kael.Weapon=null;
 assert.match(Counter.settle(unarmed,approved,hit).error,/Weapon/);
 assert.equal(Counter.settle(unarmed,approved,proof).maulOffer,undefined);
});

test('Kael’s approved Maul Counter Strike adds exactly one damage against a target with no Push and needs actual damage',()=>{
 const hero='Kael',game=state(hero,false);
 game.equipped.Kael.Weapon='EQ023';
 game.tiles['1,0'].sealed=true;
 const approved=Counter.offer(game,{...request(game,hero),immediate:true}),proof=strike(hero);
 const hit={...proof,maulWeapon1061:'EQ023',afterDamage:4,enemyHpAfter:2,attack:{...proof.attack,weaponAttack:true}};
 assert.deepEqual(Counter.settle(game,approved,hit),{hero,enemyId:'raider',baseHp:2,afterHp:2,damage:4});
 assert.match(Counter.settle(game,approved,{...hit,afterDamage:3,enemyHpAfter:3}).error,/defenses/);
 assert.deepEqual(Counter.settle(game,approved,{...hit,incoming:0,afterDamage:0,enemyHpAfter:6}),
  {hero,enemyId:'raider',baseHp:6,afterHp:6,damage:0});
});

for(const hero of ['Garruk','Lucien']){
 const name=Counter.rule(hero).name;
 test(`${name} offers Earthbreaker only from the owned Maul and the eligible Enemy Attack`,()=>{
  const game=state(hero),copy=`${hero}-physical-maul`;
  game.equipped[hero].Weapon='EQ023';
  game.equippedInstances1061={[hero]:{Weapon:{id:'EQ023',instanceId:copy}}};
  const requestData=request(game,hero),approved=Counter.offer(game,requestData),base=strike(hero);
  const proof={...base,maulWeapon1061:copy,attack:{...base.attack,weaponAttack:true}};
  assert.equal(approved.cardId,cardId[hero]);
  assert.equal(game.heroRuntimeStates[hero].actions,1);
  assert.match(Counter.offer(game,{...requestData,hit:{...requestData.hit,heroHpAfter:hero==='Garruk'?8:6}}).error,/damage/);
  const result=Counter.settle(game,approved,proof);
  assert.equal(result.maulOffer.weapon,copy);
  assert.equal(result.maulOffer.hero,hero);
  assert.equal(result.maulOffer.target,'raider');
  assert.equal(result.dragonfire.damage,1);
  assert.equal(result.afterHp,2);
  assert.match(Counter.settle(game,approved,{...proof,maulWeapon1061:'other-copy'}).error,/actual equipped Maul/);
  assert.match(Counter.settle(game,approved,{...proof,enemyId:'other-attacker'}).error,/original Enemy/);
  assert.match(Counter.settle(game,approved,{...proof,enemyConditions:['Hidden']}).error,/legal Maul target/);
  const unarmed={...base,heroConditions:['Disarmed']};
  assert.equal(Counter.settle(game,approved,unarmed).maulOffer,undefined);
  assert.equal(Counter.settle(game,approved,unarmed).afterHp,2);
 });

 test(`${name} uses current Immovable for Heavy Impact and leaves prevented damage at zero`,()=>{
  const game=state(hero),base=strike(hero);
  game.equipped[hero].Weapon='EQ023';
  const approved=Counter.offer(game,{...request(game,hero),immediate:true});
  const immovable={...base,enemyConditions:['Immovable'],maulWeapon1061:'EQ023',enemyHpAfter:2,afterDamage:4,
   attack:{...base.attack,weaponAttack:true}};
  const blocked=Counter.settle(game,approved,immovable);
  assert.equal(blocked.maulOffer,undefined);
  assert.equal(blocked.damage,4);
  assert.equal(blocked.dragonfire.damage,1);
  assert.match(Counter.settle(game,approved,{...immovable,enemyHpAfter:3,afterDamage:3}).error,/defenses/);
  const prevented={...immovable,enemyConditions:['Protected'],incoming:1,enemyHpAfter:6,afterDamage:0};
  const stopped=Counter.settle(game,approved,prevented);
  assert.equal(stopped.maulOffer,undefined);
  assert.equal(stopped.dragonfire,undefined);
  assert.equal(stopped.damage,0);
 });
}

test('The three approved Basic counters can apply Deep Wounds with the equipped Axe in regular and immediate jobs',()=>{
 for(const hero of Object.keys(cardId))for(const immediate of [false,true]){
  const game=state(hero,false);
  game.equipped[hero].Weapon='EQ019';game.roomAuthority3300={};
  const approved=Counter.offer(game,{...request(game,hero),immediate});
  assert.deepEqual(Counter.settle(game,approved,strike(hero)).deepWounds,{enemyId:'raider',applied:true,wardSpent:false});
  const target=game.tiles['0,0'].enemies[0];
  target.conditions=['Ward'];
  const guarded={...strike(hero),enemyConditions:['Ward']};
  assert.deepEqual(Counter.settle(game,approved,guarded).deepWounds,{enemyId:'raider',applied:false,wardSpent:true});
  assert.match(Counter.settle(game,approved,{...guarded,deepWoundsRolls1061:{sanctified:5}}).error,/actual harmful-Condition rolls/);
  assert.equal(Counter.settle(game,approved,{...guarded,heroConditions:['Disarmed']}).deepWounds,undefined);
 }
});

test('An Axe wearer’s Dragonfire relic damage does not reapply Bleeding after Ward stops the Basic counter’s Deep Wounds',()=>{
 const hero='Garruk',game=state(hero),target=game.tiles['0,0'].enemies[0];
 game.equipped[hero].Weapon='EQ019';target.conditions=['Ward'];game.roomAuthority3300={};
 const result=Counter.settle(game,Counter.offer(game,request(game,hero)),{...strike(hero),enemyConditions:['Ward']});
 assert.deepEqual(result.deepWounds,{enemyId:'raider',applied:false,wardSpent:true});
 assert.equal(result.dragonfire.afterHp,2);
 assert.equal(target.hp,6);
 World.resolveDragonfire(game,target,hero,3,'separate-relic',{deepWounds:true});
 assert.equal(target.hp,5);
 assert.deepEqual(target.conditions,['Ward']);
});

test('Bloodletter Static Reprisal verifies actual loss, three connections and direct Lightning damage',()=>{
 const fixture=state('Kael',false),hero='Malachar',enemy=fixture.tiles['0,0'].enemies.pop();
 const card={id:'H011-018',uid:'physical-static-reprisal',cost:1,speed:'Reaction',name:'Static Reprisal'};
 fixture.partyHeroes=[hero];fixture.heroRuntimeStates={[hero]:{x:0,y:0,hp:8,actions:1,conditions:[],hand:[card],discard:[]}};
 fixture.equipped={[hero]:{Weapon:'EQ019'}};fixture.roomAuthority3300={};
 for(let x=1;x<=4;x++)fixture.tiles[x+',0']=tile({W:1,...(x<4?{E:1}:{})});
 fixture.tiles['3,0'].enemies.push(enemy);
 const choice={hero,cardUid:card.uid,enemyId:'raider',hitId:World.phaseToken(fixture)+':raider:1/1',
  hit:{heroKey:'0,0',enemyKey:'3,0',heroHpBefore:8,heroHpAfter:5,attackResolved:true}};
 const approved=Counter.offer(fixture,choice);
 assert.equal(approved.enemyId,'raider');
 const direct={...strike(hero),incoming:2,afterDamage:2,enemyHpAfter:4,
  attack:{...strike(hero).attack,isAttack:false,damageType:'Lightning',ranged:true}};
 const result=Counter.settle(fixture,approved,direct);
 assert.deepEqual(result,{hero,enemyId:'raider',baseHp:4,afterHp:4,damage:2,deepWounds:{enemyId:'raider',applied:true,wardSpent:false}});
 assert.equal(enemy.hp,6);
 assert.match(Counter.settle(fixture,approved,{...direct,incoming:3}).error,/exactly 2 Lightning damage/);
 assert.match(Counter.settle(fixture,approved,{...direct,attack:{...direct.attack,isAttack:true}}).error,/exactly 2 Lightning damage/);
 assert.match(Counter.offer(fixture,{...choice,hit:{...choice.hit,heroHpAfter:8}}).error,/actual damage/);
 fixture.tiles['4,0'].enemies=fixture.tiles['3,0'].enemies.splice(0);
 assert.match(Counter.offer(fixture,{...choice,hit:{...choice.hit,enemyKey:'4,0'}}).error,/within 3 connections/);
});

test('Sunhammer’s Static Reprisal keeps its direct Lightning packet and claims only positive Radiant Impact',()=>{
 const fixture=state('Lucien',false),hero='Malachar',enemy=fixture.tiles['0,0'].enemies[0];
 const card={id:'H011-018',uid:'sunhammer-physical-reprisal',cost:1,speed:'Reaction'};
 fixture.partyHeroes=[hero];
 fixture.heroRuntimeStates={[hero]:{x:0,y:0,hp:8,actions:1,conditions:[],hand:[card],discard:[]}};
 fixture.equipped={[hero]:{Weapon:'EQ115'}};
 const command={hero,cardUid:card.uid,enemyId:'raider',hitId:World.phaseToken(fixture)+':raider:1/1',
  hit:{heroKey:'0,0',enemyKey:'0,0',heroHpBefore:8,heroHpAfter:6,attackResolved:true}};
 const approved=Counter.offer(fixture,command);
 assert.equal(approved.sunhammerReprisal1061,true);
 const bolt={...strike(hero),incoming:2,afterDamage:2,enemyHpAfter:4,enemyConditions:['Guarded'],
  attack:{...strike(hero).attack,isAttack:false,damageType:'Lightning'}};
 const impact={scope:World.scope(fixture),round:fixture.round,eventId:bolt.attack.eventId};
 assert.deepEqual(Counter.settle(fixture,approved,bolt),{hero,enemyId:'raider',baseHp:4,afterHp:4,damage:2,radiantImpact1061:impact});
 assert.equal(enemy.hp,6,'typed receipt settlement is a canonical replay and leaves the source checkpoint untouched');
 assert.equal(Counter.settle(fixture,approved,{...bolt,afterDamage:0,enemyHpAfter:6,enemyConditions:['Guarded','Arcane Shield']}).radiantImpact1061,undefined);
 fixture.tiles['0,0'].consecratedAuthority33627={owner:'Elara',cardId:'H003-004',active:true};
 assert.match(Counter.settle(fixture,approved,bolt).error,/actual defenses/);
 const consecrated={...bolt,afterDamage:3,enemyHpAfter:3};
 assert.deepEqual(Counter.settle(fixture,approved,consecrated).radiantImpact1061,impact);
 assert.match(Counter.settle(fixture,approved,{...consecrated,incoming:3}).error,/exactly 2 Lightning/);
 (World.state(fixture).receipts.radiantImpact1061??={})[hero]={round:fixture.round,eventId:'earlier-paid-hit'};
 assert.equal(Counter.settle(fixture,approved,consecrated).radiantImpact1061,undefined);
 fixture.heroRuntimeStates[hero].conditions=['Disarmed'];
 assert.equal(Counter.settle(fixture,approved,consecrated).damage,3);
 assert.equal(Counter.settle(fixture,approved,consecrated).radiantImpact1061,undefined);
});

test('Malachar’s paid Static Reprisal needs no equipped Weapon',()=>{
 const offers=[undefined,'EQ015'].map(weapon=>{
  const game=state('Malachar',false),choice=request(game,'Malachar');
  if(weapon)game.equipped.Malachar.Weapon=weapon;
  return Counter.offer(game,choice).enemyId;
 });
 assert.deepEqual(offers,['raider','raider']);
});


test('EQ015 paid Static Reprisal Sundering follows actual Lightning damage and owned gear',()=>{
 const hero='Malachar',game=state(hero,false),enemy=game.tiles['0,0'].enemies[0],unit=game.heroRuntimeStates[hero];
 game.roomAuthority3300={};game.equipped[hero].Weapon='EQ015';
 const choice=request(game,hero),approved=Counter.offer(game,choice);
 const bolt={...strike(hero),incoming:2,afterDamage:2,enemyHpAfter:4,
  attack:{...strike(hero).attack,isAttack:false,damageType:'Lightning',eventId:'paid-reprisal-bolt'}};
 const result=Counter.settle(game,approved,bolt),use=result.sunderingBlow;
 assert.deepEqual(use,{hero,enemyId:'raider',eventId:'paid-reprisal-bolt',applied:true,encounter:use.encounter});
 assert.equal(enemy.hp,6);
 assert.equal(game[World.steelBattleAxeField],undefined);
 assert.equal(Counter.settle(game,approved,bolt,{priorSteelDamage:[{sunderingBlow:{...use,hero:'Vaelis'}}]}).sunderingBlow,undefined);
 assert.equal(Counter.settle(game,approved,{...bolt,enemyHpAfter:6,afterDamage:0,enemyConditions:['Arcane Shield']}).sunderingBlow,undefined);
 assert.equal(Counter.settle(game,approved,{...bolt,heroConditions:['Disarmed']}).sunderingBlow,undefined);
 assert.match(Counter.settle(game,approved,{...bolt,enemyId:'other'}).error,/original attacker/);
 assert.match(Counter.offer(game,{...choice,hit:{...choice.hit,heroHpAfter:8}}).error,/actual damage/);
 assert.match(Counter.offer(game,{...choice,hit:{...choice.hit,heroHpAfter:0}}).error,/actual damage/);
 unit.attackOnlyActions=1;
 assert.match(Counter.offer(game,choice).error,/saved general Action/);
 unit.attackOnlyActions=0;
 unit.hand=[];
 assert.match(Counter.offer(game,choice).error,/exact Static Reprisal Reaction/);
 unit.hand=[{id:'H011-018',uid:choice.cardUid,cost:1,speed:'Reaction'}];
 enemy.hp=2;
 assert.deepEqual(Counter.settle(game,approved,{...bolt,enemyHpBefore:2,enemyHpAfter:0}).sunderingBlow,{...use,applied:false});
});

for(const [commanderId,attackerId,ability,enemyKey] of [
 ['E007','E020','E007.CrackTheWhip','0,0'],['E115','E112','E115.BurningProphecy','2,0'],
])test(`Malachar’s paid Static Reprisal uses the actual ${attackerId} attacker in ${ability}`,()=>{
 const {commandedAttack}=require('../server/steel-longsword-riposte-1061.js'),hero='Malachar';
 const game=state(hero,false),unit=game.heroRuntimeStates[hero];
 game.roomAuthority3300={};game.equipped[hero].Weapon='EQ015';
 game.tiles['1,0'].edges.E=1;game.tiles['2,0']=tile({W:1});
 const actor=(id,uid)=>({...structuredClone(World.C.byId[id]),workbookId:id,enemyUid1074:uid,roomEnemyId3301:uid,conditions:[],enemyState1074:{}});
 const commander=actor(commanderId,'commander'),attacker=actor(attackerId,'actual-attacker');
 game.tiles['0,0'].enemies=[commander];game.tiles[enemyKey].enemies.push(attacker);
 const hitId=`${World.phaseToken(game)}:commander:1/1`;
 const hit={heroHpBefore:unit.hp,heroHpAfter:unit.hp-2,heroKey:'0,0',enemyKey,attackResolved:true,
  command:{sourceId:'commander',sourceKey:'0,0',attackerFrom:enemyKey,ability}};
 const offer={hero,enemyId:'actual-attacker',cardUid:unit.hand[0].uid,hitId,hit};
 const original={enemy:attacker,key:enemyKey,printed:World.C.byId[attackerId]};
 assert.ok(commandedAttack(game,structuredClone(game),original,hero,{...hit,hitId,enemyId:offer.enemyId},null));
 for(const immediate of [false,true]){
  const options={commandedAttack,immediateEnemyId:immediate?'commander':null};
  const approved=Counter.offer(game,{...offer,immediate},options);
  assert.equal(approved.enemyId,'actual-attacker',approved.error);
  const bolt={...strike(hero),enemyId:'actual-attacker',enemyHpBefore:attacker.hp,enemyHpAfter:attacker.hp-2,incoming:2,afterDamage:2,
   attack:{...strike(hero).attack,isAttack:false,damageType:'Lightning',eventId:'commanded-paid-reprisal'}};
  const result=Counter.settle(game,approved,bolt,options);
  assert.equal(result.damage,2,result.error);
  assert.equal(result.sunderingBlow?.enemyId,'actual-attacker');
  assert.equal(result.sunderingBlow?.applied,true);
  assert.match(Counter.settle(game,approved,{...bolt,enemyId:'commander'},options).error,/original attacker/);
  assert.match(Counter.offer(game,{...offer,immediate,hit:{...hit,command:{...hit.command,ability:'invalid-order'}}},options).error,/Enemy command/);
  if(immediate)assert.match(Counter.offer(game,{...offer,immediate},{...options,immediateEnemyId:'actual-attacker'}).error,/Enemy command/);
 }
});

test('E097 Drowning Toll only gives Static Reprisal to its actual surviving damaged Hero',()=>{
 const hero='Malachar',game=state(hero,false),unit=game.heroRuntimeStates[hero];
 game.roomAuthority3300={};game.campaign.currentQuest='Q051';
 game.partyHeroes.push('Aldric');game.hero={x:0,y:0};game.hp=12;game.maxHp=12;game.actions=1;game.conditions=[];
 game.equipped.Aldric={Weapon:'EQ005'};
 const boss={...structuredClone(World.C.byId.E097),workbookId:'E097',roomEnemyId3301:'bell-keeper',
  enemyUid1074:'bell-keeper',hp:20,conditions:[],enemyState1074:{}};
 game.tiles['0,0'].enemies=[boss];
 const Sword=require('../public/knights-longsword-1061.js');
 const preview=structuredClone(game),source=World.find(preview,'bell-keeper',false).en;
 const plan=World.activationStart(preview,source,{choices:{'E097.DrowningToll':hero},activationPlan:plan=>plan});
 const effect=plan.effects.find(candidate=>candidate.ability==='E097.DrowningToll');
 assert.equal(effect.targetId,hero);
 const choice={hero,enemyId:'bell-keeper',cardUid:unit.hand[0].uid,hitId:Sword.directHitId(effect),
  hit:{heroHpBefore:8,heroHpAfter:7,heroKey:'0,0',enemyKey:'0,0',directEffect:effect,effectResolved:true}};
 assert.equal(Counter.offer(game,choice).enemyId,'bell-keeper');
 const redirected=Sword.directOffer(game,'Aldric',effect);
 assert.equal(redirected?.hero,'Aldric');
 assert.match(Counter.offer(game,choice,{drowningRedirect:redirected}).error,/actually lost Health to Drowning Toll/);
 unit.conditions=[{name:'Barrier',remaining:1}];
 assert.match(Counter.offer(game,choice).error,/actually lost Health to Drowning Toll/);
 unit.conditions=['Inspired'];
 assert.match(Counter.offer(game,choice).error,/actually lost Health to Drowning Toll/);
});

test('Static Reprisal replays Lightning at the room-approved destination after Tidal Pull',()=>{
 const hero='Malachar',game=state(hero,false),approved=Counter.offer(game,request(game,hero));
 const original=game.tiles['0,0'].enemies[0];
 const bolt={...strike(hero),incoming:2,afterDamage:2,enemyHpAfter:4,
  attack:{...strike(hero).attack,isAttack:false,damageType:'Lightning',eventId:'moved-static-reprisal'}};
 let delivered;
 const result=Counter.settle(game,approved,bolt,{reprisalTileKey:'1,0',onLightning:(trial,enemy)=>{
  delivered=World.find(trial,enemy,false).key;
 }});
 assert.equal(result.damage,2,result.error);
 assert.equal(delivered,'1,0');
 assert.equal(World.find(game,original,false).key,'0,0');
});

for(const hero of ['Kael','Garruk','Lucien'])test(`EQ015’s ${Counter.rule(hero).name} Basic credits the first actual damage`,()=>{
 const game=state(hero,false),choice=request(game,hero),target=game.tiles['0,0'].enemies[0];
 game.roomAuthority3300={};game.equipped[hero].Weapon='EQ015';
 const approved=Counter.offer(game,choice);
 const basic={...strike(hero),sourceEnemyId:'raider',attack:{...strike(hero).attack,weaponId:'EQ015',weaponAttack:true}};
 const result=Counter.settle(game,approved,basic);
 assert.equal(result.afterHp,3,result.error);
 const use=result.sunderingBlow;
 assert.deepEqual(use,{hero,enemyId:'raider',eventId:basic.attack.eventId,applied:true,encounter:use?.encounter});
 const blocked={...basic,incoming:2,enemyHpAfter:6,afterDamage:0,enemyConditions:[{name:'Barrier',remaining:2}]};
 assert.equal(Counter.settle(game,approved,blocked).damage,0);
 assert.equal(Counter.settle(game,approved,blocked).sunderingBlow,undefined);
 assert.equal(Counter.settle(game,approved,basic,{priorSteelDamage:[{sunderingBlow:{...use,hero:'Vaelis'}}]}).sunderingBlow,undefined);
 target.hp=3;
 const lethal={...basic,enemyHpBefore:3,enemyHpAfter:0};
 assert.deepEqual(Counter.settle(game,approved,lethal).sunderingBlow,{...use,applied:false});
 assert.equal(target.hp,3);
});

test('A paid Steel Battle Axe Basic sunders the actual Bodyguard and rejects the overwritten target',()=>{
 const hero='Lucien',game=state(hero,false);
 game.roomAuthority3300={};game.equipped[hero].Weapon='EQ015';
 const chief=game.tiles['0,0'].enemies[0];
 Object.assign(chief,structuredClone(World.C.byId.E006),{workbookId:'E006',hp:8,conditions:[]});
 game.tiles['0,0'].enemies.push({...structuredClone(World.C.byId.E018),workbookId:'E018',roomEnemyId3301:'physical-guard',hp:6,conditions:[]});
 const approved=Counter.offer(game,request(game,hero));
 const basic={...strike(hero),enemyId:'physical-guard',sourceEnemyId:'raider',
  attack:{...strike(hero).attack,weaponId:'EQ015',weaponAttack:true}};
 const result=Counter.settle(game,approved,basic);
 assert.equal(result.afterHp,3,result.error);
 assert.equal(result.sunderingBlow?.enemyId,'physical-guard');
 assert.match(Counter.settle(game,approved,{...basic,enemyId:'raider'}).error,/original Enemy or its legal Bodyguard/);
 assert.match(Counter.settle(game,approved,{...basic,sourceEnemyId:'physical-guard'}).error,/original attacker and current defenses/);
 assert.equal(chief.hp,8);
});

function playWallRun(){
 const hero='Kael',game=state(hero,false),H=require('../public/healing-summons-rules-33627.js');
 const card={id:'H009-016',uid:'paid-wall-run',cost:1,speed:'Action',name:'Wall Run'};
 const unit=World.S.body(game,hero);
 game.activeHero=hero;
 game.tiles['2,0']=tile({W:1},game.tiles['0,0'].enemies.splice(0));
 game.tiles['1,0'].edges.E=1;
 game.tiles['0,0'].traits=['Difficult Terrain'];
 unit.hand.unshift(card);
 unit.actions=3;
 const move=H.playCard(game,hero,{cardId:card.id,cardUid:card.uid,tileKey:'1,0'},{commandId:'wall-run-paid-move'});
 assert.equal(move.error,undefined,move.error);
 assert.deepEqual([move.cost,unit.actions,unit.x,unit.discard],[1,2,1,[card]]);
 assert.equal(H.completeEntry(game,hero,{tileKey:'1,0',entryId:move.entryReceipt.id}).completed,true);
 return {game,unit};
}

test('H009-016 direct Wall Run cannot boost the true zero-damage Counter Strike after Kael ends his turn',()=>{
 const hero='Kael',A=require('../public/enemy-hero-attack-v1074.js'),S=World.S,{game,unit}=playWallRun();
 assert.equal(A.preview(game,hero,{key:'1,0'}).attackValue,3);
 S.heroEnd(game,hero,{token:'wall-run-kael-end'});
 World.heroEnd(game,hero,{token:'wall-run-kael-end'});
 game.phase='World Phase';
 game.passedHeroes32521={[hero]:true};
 const phaseBefore=structuredClone(game),enemy=game.tiles['2,0'].enemies[0];
 World.activationStart(game,enemy);
 assert.equal(World.moveUnit(game,{type:'moveEnemy',targetUid:'raider',toKey:'1,0'}),true);
 unit.conditions=[{name:'Barrier',remaining:2}];
 assert.equal(S.heroDamage(game,hero,2,{damageType:'Physical',isAttack:true,meleeAttack:true,enemyRules1074:true}),0);
 const approved=Counter.offer(phaseBefore,{...request(phaseBefore,hero),hitId:enemy.enemyState1074.activationToken+'/1',
  hit:{heroKey:'1,0',enemyKey:'1,0',heroHpBefore:8,heroHpAfter:unit.hp,attackResolved:true,enemyRoute:['2,0','1,0']}});
 assert.equal(approved.error,undefined,approved.error);
 const attack=A.resolve(game,hero,{key:'1,0'}).attackValue;
 const result=Counter.settle(phaseBefore,approved,{...strike(hero),incoming:attack,afterDamage:attack,enemyHpAfter:6-attack,
  beforeState:enemy.enemyState1074,heroConditions:unit.conditions});
 assert.deepEqual([game.round,attack,result.damage,result.afterHp,unit.actions],[2,2,2,4,2]);
 assert.deepEqual(unit.discard.map(card=>card.uid),['paid-wall-run']);
});

test('H009-016 direct Wall Run adds one only to the next Attack and preserves independent pending bonuses',()=>{
 const hero='Kael',A=require('../public/enemy-hero-attack-v1074.js'),S=World.S,{game,unit}=playWallRun();
 unit.nextAttackBonus=2;
 const restored=JSON.parse(JSON.stringify(game)),target={key:'1,0'};
 assert.equal(A.preview(restored,hero,target).attackValue,5);
 assert.equal(A.resolve(restored,hero,target).attackValue,5);
 assert.equal(A.resolve(restored,hero,target).attackValue,2);
 unit.nextAttackBonus=2;
 S.heroEnd(game,hero,{token:'wall-run-kael-end'});
 World.heroEnd(game,hero,{token:'wall-run-kael-end'});
 game.passedHeroes32521={[hero]:true};
 game.phase='World Phase';
 assert.equal(unit.nextAttackBonus,2);
 assert.equal(A.resolve(game,hero,target).attackValue,4);
});
