'use strict';

const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js'),D=require('../public/downtime-rules-33622.js');
const Replay=require('../server/steel-longsword-riposte-1061.js');
const field=W.steelLongswordRiposteField;

function fixture({enemyId='E001',slot='Weapon',etched=false,hitHp=20,join=false}={}){
 const card={id:'H015-005',uid:'genuine-unused-card',speed:'Reaction',cost:1};
 const g={partyHeroes:['Aldric','Lyra'],round:2,phase:'World Phase',hp:12,maxHp:12,hero:{x:0,y:0},
  heroHand:[card],heroDiscard:[],actions:0,conditions:[],lyra:{x:0,y:0,hp:8,actions:0,conditions:[]},
  equipped:{Aldric:{[slot]:'EQ004'},Lyra:{}},equippedInstances1061:{},inventory:{Aldric:[],Lyra:[]},
  campaign:{instanceId32537:'steel-counter-fixture',currentQuest:'Q013',questAttempt:1,day:1},
  tiles:{'0,0':{id:'L011',revealed:true,edges:{E:1},enemies:[]},'1,0':{id:'L012',revealed:true,edges:{W:1},enemies:[]}}};
 const enemy={...structuredClone(W.C.byId[enemyId]),enemyId,hp:hitHp,max:hitHp,conditions:[],
  roomEnemyId3301:'actual-room-attacker',enemyUid1074:'original-attacker'};
 const other={...structuredClone(enemy),roomEnemyId3301:'other-enemy',enemyUid1074:'other'};
 g.tiles[join?'1,0':'0,0'].enemies.push(enemy);
 g.tiles['0,0'].enemies.push(other);
 if(etched){
  const tile=g.tiles['0,0'],occupants=tile.enemies;tile.enemies=[];tile.facilities=['Enchanting Table'];
  g.equipped.Aldric={Weapon:'EQ004'};
  Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q013',day:1,outcome:'Completed'},professionMastery3280:{Enchanting:4}});
  g.phase='Hero Phase';g.gold=50;g.lootDiscard=[];g.inventory.Aldric=[{id:'LT069',kind:'loot',key:'loot:LT069',qty:2},{id:'LT064',kind:'loot',key:'loot:LT064',qty:1}];
  assert.equal(D.act(g,'Aldric','Craft').error,undefined);
  const quote=D.craftState(g,'Aldric','CR183');assert.equal(quote.error,undefined,quote.error);
  const target=quote.targets.find(row=>row.slot==='Weapon');
  const result=D.craft(g,'Aldric','CR183',{targetReference:target.reference,commandId:'riposte-exact-copy'});
  assert.equal(result.error,undefined,result.error);
  g.campaign.downtime=false;g.phase='World Phase';tile.enemies=occupants;
 }
 const token=W.phaseToken(g)+':'+enemy.enemyUid1074+':1';
 const hit={hitId:token+'/1',melee:true,heroHpBefore:12,heroHpAfter:12,enemyId:enemy.roomEnemyId3301,
  enemyKey:'0,0',enemyHpBefore:hitHp,beforeState:{activationToken:token,activationSerial:1},heroConditions:[],enemyConditions:[],
  ...(join?{route:['1,0','0,0']}:{})};
 return {g,enemy,other,hit,card};
}

test('Steel Longsword Riposte is a zero-cost melee Attack on the original blocked attacker once per Round',()=>{
 const {g,enemy,other,hit,card}=fixture();
 assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,{...hit,melee:false}),null);
 assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,{...hit,heroHpAfter:11}),null);
 assert.equal(g[field],undefined);
 g.conditions=['Disarmed'];assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,hit),null);
 g.conditions=['Stunned'];assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,hit),null);
 g.conditions=[];
 const result=W.steelLongswordRiposte(g,'Aldric',enemy,hit);
 assert.deepEqual(result.receipt.weapon,{id:'EQ004',slot:'Weapon',instanceId:null});
 assert.equal(result.receipt.enemyId,enemy.roomEnemyId3301);
 assert.equal(20-enemy.hp,result.receipt.damage);
 assert.equal(g.actions,0);assert.deepEqual(g.heroHand,[card]);assert.deepEqual(g.heroDiscard,[]);
 assert.equal(other.hp,20);
 assert.equal(W.steelLongswordRiposte(g,'Aldric',other,hit),null);
 const reload=structuredClone(g);delete reload[field];W.preserveSteelLongswordRiposte(g,reload);
 assert.deepEqual(reload[field],g[field]);
 assert.equal(W.steelLongswordRiposte(reload,'Aldric',reload.tiles['0,0'].enemies[1],hit),null);
 reload.round++;
 assert.ok(W.steelLongswordRiposte(reload,'Aldric',reload.tiles['0,0'].enemies[1],hit));
});

for(const duelist of [false,true])test(`LT147 ${duelist?'Riposte Master':'Steel Longsword Riposte'} settles one separate Ember hit on a surviving attacker`,()=>{
 const {g,enemy,other,hit}=fixture();
 const replay=duelist?W.duelistRapierRiposte:W.steelLongswordRiposte;
 if(duelist){
  g.equipped.Aldric.Weapon='EQ010';
  g.actions=2;
  Object.assign(hit,{attackResolved:true,heroActionsBefore:2,attackOnlyActions:0});
 }
 const baseline=Replay.verify(g,'Aldric',hit,{duelist});
 assert.ok(baseline.receipt,baseline.error);
 const copy={id:'LT147',kind:'loot',key:'loot:LT147',qty:1};
 g.inventory.Aldric=[copy];
 const approved=Replay.verify(g,'Aldric',hit,{duelist});
 assert.equal(approved.receipt.damage,baseline.receipt.damage);
 assert.equal(approved.receipt.hpAfter,baseline.receipt.hpAfter-1);
 assert.equal(approved.receipt.dragonfire.eventId,hit.hitId);
 assert.equal(approved.receipt.dragonfire.enemyUid,enemy.enemyUid1074);
 assert.equal(enemy.hp,20,'approval does not mutate the live target');
 const resolved=replay(g,'Aldric',enemy,hit);
 assert.deepEqual(resolved.receipt,approved.receipt);
 assert.equal(enemy.hp,approved.receipt.hpAfter);
 assert.equal(other.hp,20);
 assert.deepEqual(g[W.dragonfireField].Aldric,approved.receipt.dragonfire);
 assert.equal(g.actions,duelist?1:0);
 assert.equal(replay(g,'Aldric',enemy,hit),null);
 const saved=structuredClone(g);
 saved.inventory.Aldric=[];saved.inventory.Lyra=[copy];
 assert.equal(W.dragonfireAvailable(saved,'Lyra'),false);
 saved.round++;
 assert.equal(W.dragonfireAvailable(saved,'Lyra'),true);
});

test('Trophy Hunter pays on the ordinary solo Steel Longsword Riposte’s lethal Goblin hit',()=>{
 const {g,enemy,hit}=fixture({hitHp:1});
 g.gold=40;
 g.equipped.Aldric.Accessory=['EQ101'];
 const result=W.steelLongswordRiposte(g,'Aldric',enemy,hit);
 assert.equal(result.defeated,true);
 assert.equal(g.gold,45);
 assert.deepEqual(Object.values(g.trophyHunter1061.defeats),[{hero:'Aldric',enemyId:enemy.roomEnemyId3301}]);
 assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,hit),null);
 assert.equal(g.gold,45);
});

test('Steel Longsword Riposte replays the actual equipped CR183 Sword copy in the Weapon slot',()=>{
 const baseline=fixture(),mounted=fixture({etched:true});
 const raw=Replay.verify(baseline.g,'Aldric',baseline.hit);
 const boosted=Replay.verify(mounted.g,'Aldric',mounted.hit);
 assert.ok(!raw.error,raw.error);assert.ok(!boosted.error,boosted.error);
 assert.equal(raw.receipt.etched,false);assert.equal(boosted.receipt.etched,true);
 assert.deepEqual(boosted.receipt.weapon,{id:'EQ004',slot:'Weapon',instanceId:mounted.g.equippedInstances1061.Aldric.Weapon.instanceId});
 assert.equal(boosted.receipt.damage,raw.receipt.damage+1);
 assert.equal(mounted.enemy.hp,20);
});

test('Steel Longsword Riposte replay authenticates source turn, resolved block, range and valid entry',()=>{
 const {g,hit}=fixture({join:true});
 const valid=Replay.verify(g,'Aldric',hit);assert.ok(valid.receipt,valid.error);
 for(const replace of [{route:undefined},{heroHpAfter:11},{hitId:hit.hitId.replace(':1/1',':2/1')},
  {enemyHpBefore:999},{beforeState:{}},{enemyId:'other-enemy'},{enemyKey:'1,0'}]){
  assert.ok(Replay.verify(g,'Aldric',{...hit,...replace}).error,JSON.stringify(replace));
 }
 const illegal=fixture({slot:'Offhand'});assert.ok(Replay.verify(illegal.g,'Aldric',illegal.hit).error);
 const ranged=fixture({enemyId:'E002'});
 assert.match(Replay.verify(ranged.g,'Aldric',ranged.hit).error,/current melee turn/);
 assert.equal(g[field],undefined);
});

test('Steel Longsword Riposte retains a trusted old per-Round marker and erases submitted uses on fresh starts',()=>{
 const {g,enemy,hit}=fixture();
 g.equipmentLoot33612={'eq004:round':2};
 const restored=structuredClone(g);
 delete restored.equipmentLoot33612;
 W.preserveSteelLongswordRiposte(g,restored);
 assert.equal(W.steelLongswordRiposte(restored,'Aldric',restored.tiles['0,0'].enemies[0],hit),null);
 W.preserveSteelLongswordRiposte(null,g,{freshAttempt:true});
 assert.equal(g.equipmentLoot33612['eq004:round'],undefined);
 assert.ok(W.steelLongswordRiposte(g,'Aldric',enemy,hit));
});

test('Immediate Riposte is limited to its exact activation and shares the ordinary round use',()=>{
 const {g,enemy,other,hit}=fixture({enemyId:'E032',etched:true});
 g.phase='Hero Phase';
 assert.equal(W.steelLongswordRiposte(g,'Aldric',enemy,hit),null);
 assert.match(Replay.verify(g,'Aldric',hit,{immediateEnemyId:other.roomEnemyId3301}).error,/current melee turn/);
 const wrongSerial=hit.hitId.replace(':1/1',':2/1');
 assert.match(Replay.verify(g,'Aldric',{...hit,hitId:wrongSerial},{immediateEnemyId:enemy.roomEnemyId3301}).error,/current melee turn/);

 const replay=Replay.verify(g,'Aldric',hit,{immediateEnemyId:enemy.roomEnemyId3301});
 assert.ok(replay.receipt,replay.error);
 const immediate=W.steelLongswordRiposte(g,'Aldric',enemy,hit,{immediate:true});
 assert.deepEqual(immediate.receipt,replay.receipt);
 assert.equal(immediate.receipt.etched,true);
 assert.equal(g.actions,0);
 g.phase='World Phase';
 assert.equal(W.steelLongswordRiposte(g,'Aldric',other,hit),null);
 g.round++;
 assert.ok(W.steelLongswordRiposte(g,'Aldric',other,hit));
});

function commandedFixture(commanderId,attackerId,{commanderKey='0,0',attackerKey='0,0',ability,etched=false}={}){
 const {g,enemy,other,hit}=fixture({enemyId:attackerId,etched});
 g.tiles['0,0'].enemies=g.tiles['0,0'].enemies.filter(row=>row!==other&&row!==enemy);
 g.tiles[attackerKey].enemies.push(enemy);
 const commander={...structuredClone(W.C.byId[commanderId]),enemyId:commanderId,enemyUid1074:'printed-commander',
  roomEnemyId3301:'room-commander',enemyState1074:{},conditions:[]};
 g.tiles[commanderKey].enemies.unshift(commander);
 const proof={...hit,hitId:W.phaseToken(g)+':printed-commander:1/1',beforeState:{},command:{
  ability,sourceId:commander.roomEnemyId3301,sourceKey:commanderKey,attackerFrom:attackerKey,
 }};
 return {g,enemy,commander,proof};
}

test('Crack the Whip Riposte strikes the exact living Wolf and leaves its separate activation untouched',()=>{
 const {g,enemy,commander,proof}=commandedFixture('E007','E020',{ability:'E007.CrackTheWhip',etched:true});
 const result=Replay.verify(g,'Aldric',proof);
 assert.ok(result.receipt,result.error);
 assert.equal(result.receipt.etched,true);
 assert.deepEqual(result.receipt.command,{sourceId:commander.roomEnemyId3301,ability:'E007.CrackTheWhip'});
 assert.equal(result.receipt.enemyId,enemy.roomEnemyId3301);
 assert.equal(result.receipt.hpBefore,20);
 assert.ok(result.receipt.hpAfter<20);
 assert.equal(enemy.enemyState1074,undefined);
 assert.ok(Replay.verify(g,'Lyra',proof).error);
 for(const command of [
  {...proof.command,ability:'E007.ReleaseTheBeasts'},
  {...proof.command,sourceId:enemy.roomEnemyId3301},
  {...proof.command,sourceKey:'1,0'},
  {...proof.command,attackerFrom:'1,0'},
 ]){
  assert.match(Replay.verify(g,'Aldric',{...proof,command}).error,/actually grants this melee Attack/);
 }
 const meleeHumanoid=commandedFixture('E007','E001',{ability:'E007.CrackTheWhip'});
 assert.match(Replay.verify(meleeHumanoid.g,'Aldric',meleeHumanoid.proof).error,/actually grants this melee Attack/);
 const wrongPrior={activationSerial:1,activationToken:W.phaseToken(g)+':printed-commander:1'};
 assert.match(Replay.verify(g,'Aldric',{...proof,beforeState:wrongPrior}).error,/Health and activation checkpoint/);
});

test('The command replay covers the printed move-or-attack lane and excludes ranged or Move-only orders',()=>{
 const attacks=[
  ['E067','E036','CommandTheCore'],['E086','E078','VerdantCommand'],['E100','E088','DrownedHymn'],
  ['E105','E089','AdmiralsOrder'],['E115','E109','BurningProphecy'],['E120','E119','MirrorCommand'],['E124','E109','RoyalDecree'],
 ];
 for(const [source,attacker,ability] of attacks){
  const ordered=commandedFixture(source,attacker,{ability:source+'.'+ability});
  const result=Replay.verify(ordered.g,'Aldric',ordered.proof);
  assert.ok(result.receipt,source+' '+(result.error||'missing receipt'));
 }
 const moved=commandedFixture('E007','E020',{ability:'E007.CrackTheWhip',commanderKey:'1,0'});
 moved.proof.command.sourceKey='0,0';moved.proof.command.sourceRoute=['1,0','0,0'];
 const arrived=Replay.verify(moved.g,'Aldric',moved.proof);
 assert.ok(arrived.receipt,arrived.error);
 moved.proof.command.sourceRoute=['0,0','1,0'];
 assert.match(Replay.verify(moved.g,'Aldric',moved.proof).error,/actually grants this melee Attack/);
 const ranged=commandedFixture('E067','E041',{ability:'E067.CommandTheCore'});
 assert.match(Replay.verify(ranged.g,'Aldric',ranged.proof).error,/melee turn/);
 const move=commandedFixture('E056','E055',{ability:'E056.CommandTheForge',attackerKey:'1,0'});
 assert.match(Replay.verify(move.g,'Aldric',move.proof).error,/actually grants this melee Attack/);
 const royal=commandedFixture('E049','E037',{ability:'E049.RoyalCommand',attackerKey:'1,0'});
 royal.g.phase='Hero Phase';
 const accepted=Replay.verify(royal.g,'Aldric',royal.proof,{immediateEnemyId:royal.commander.roomEnemyId3301});
 assert.ok(accepted.receipt,accepted.error);
 assert.equal(W.find(royal.g,royal.enemy).key,'1,0');
 assert.match(Replay.verify(royal.g,'Aldric',royal.proof,{immediateEnemyId:royal.enemy.roomEnemyId3301}).error,/actually grants this melee Attack/);
 royal.g.tiles['1,0'].edges={};
 assert.match(Replay.verify(royal.g,'Aldric',royal.proof,{immediateEnemyId:royal.commander.roomEnemyId3301}).error,/actually grants this melee Attack/);
});


test('Duelist’s Rapier Riposte Master spends one saved general Action and survives persistence in the same Round',()=>{
 const {g,enemy,other,hit}=fixture();
 const field=W.duelistRapierRiposteField;
 g.equipped.Aldric.Weapon='EQ010';
 Object.assign(g,{actions:3,attackOnlyActions:2});
 Object.assign(hit,{heroHpAfter:11,attackResolved:true,heroActionsBefore:3,attackOnlyActions:2});
 const proof=Replay.verify(g,'Aldric',hit,{duelist:true});
 assert.ok(!proof.error,proof.error);
 assert.equal(proof.receipt.enemyId,enemy.roomEnemyId3301);
 assert.equal(proof.receipt.heroActionsBefore,3);
 assert.equal(proof.receipt.heroActionsAfter,2);
 assert.equal(proof.receipt.attackOnlyActions,2);
 assert.equal(enemy.hp,20);
 assert.equal(g.actions,3);
 assert.match(Replay.verify(g,'Aldric',{...hit,enemyId:other.roomEnemyId3301},{duelist:true}).error,/original attacker/);
 assert.match(Replay.verify(g,'Lyra',hit,{duelist:true}).error,/resolved melee/);
 assert.match(Replay.verify(g,'Aldric',{...hit,attackResolved:false},{duelist:true}).error,/resolved melee/);
 assert.match(Replay.verify(g,'Aldric',{...hit,heroActionsBefore:2},{duelist:true}).error,/saved general Action/);
 const ranged=fixture({enemyId:'E002'});
 ranged.g.equipped.Aldric.Weapon='EQ010';
 ranged.g.actions=3;
 assert.match(Replay.verify(ranged.g,'Aldric',{...ranged.hit,heroActionsBefore:3,attackOnlyActions:0,attackResolved:true},{duelist:true}).error,/melee turn/);
 g.hp=11;
 const resolved=W.duelistRapierRiposte(g,'Aldric',enemy,hit);
 assert.deepEqual(resolved,{receipt:proof.receipt,defeated:proof.receipt.hpAfter===0});
 assert.equal(g.actions,2);
 assert.equal(g.attackOnlyActions,2);
 assert.equal(other.hp,20);
 g.actions=3;
 assert.equal(W.duelistRapierRiposteReady(g,'Aldric',other),null);
 const saved=JSON.parse(JSON.stringify(g));
 assert.deepEqual(saved[field],g[field]);
 assert.equal(W.duelistRapierRiposteReady(saved,'Aldric',saved.tiles['0,0'].enemies[1]),null);
 saved.round++;
 assert.ok(W.duelistRapierRiposteReady(saved,'Aldric',saved.tiles['0,0'].enemies[1]));
});

for(const weapon of ['EQ004','EQ010'])test(`EQ143 ${weapon} Riposte spends Tempo only in the moved wearer’s immediate Hero turn`,()=>{
 const hero='Aldric',duelist=weapon==='EQ010';
 const play=({move=false,forced=false,immediate=true,actor=hero,used=false}={})=>{
  const {g,enemy,hit}=fixture({enemyId:'E074',join:true});
  g.equipped[hero]={Weapon:weapon,Accessory:['EQ143']};
  Object.assign(g,{phase:'Hero Phase',activeHero:hero,actions:2});
  g.hero.x=1;
  if(move)W.heroMoved(g,hero,'0,0',{forced});
  const prior={round:g.round,eventId:'earlier-tempo'};
  if(used)W.recordStarterAttackBonuses(g,hero,['EQ143'],prior.eventId);
  Object.assign(g,{activeHero:actor,phase:immediate?'Hero Phase':'World Phase'});
  delete hit.route;
  Object.assign(hit,{enemyKey:'1,0',attackResolved:true,heroActionsBefore:2,attackOnlyActions:0});
  const answer=Replay.verify(g,hero,hit,{duelist,immediateEnemyId:immediate?enemy.roomEnemyId3301:null});
  assert.ok(answer.receipt,answer.error);
  assert.equal(answer.receipt.heroActionsAfter,duelist?1:undefined);
  assert.equal(answer.receipt.enemyId,enemy.roomEnemyId3301);
  assert.equal(enemy.hp,20);
  return {answer,scope:W.scope(g),round:g.round,eventId:hit.hitId};
 };
 const {answer:ordinary}=play();
 const {answer,scope,round,eventId}=play({move:true});
 assert.equal(answer.receipt.damage,ordinary.receipt.damage+1);
 assert.deepEqual(answer.tempo,{scope,receipt:{round,eventId}});
 for(const options of [{},{move:true,forced:true},{move:true,actor:'Lyra'},{move:true,immediate:false},{move:true,used:true}]){
  const {answer}=play(options);
  assert.equal(answer.receipt.damage,ordinary.receipt.damage,JSON.stringify(options));
  assert.equal(answer.tempo,undefined);
 }
});
