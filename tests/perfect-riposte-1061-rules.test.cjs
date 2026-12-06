'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Attack=require('../public/enemy-hero-attack-v1074.js');
const Riposte=require('../public/perfect-riposte-1061.js');
const W=require('../public/enemy-world-v1074.js');

function arena(){
 const enemy={id:'E018',roomEnemyId3301:'original-attacker',name:'Goblin Bodyguard',hp:30,armor:3,conditions:[]};
 const game={phase:'World Phase',round:3,partyHeroes:['Lucien'],xp:{Lucien:10400},levels:{Lucien:14},
  campaign:{instanceId32537:'riposte-fixture',currentQuest:'Q004'},
  heroRuntimeStates:{Lucien:{hp:7,maxHp:9,x:0,y:0,actions:0,conditions:[],deck:[],hand:[],discard:[]}},
  equipped:{Lucien:{Weapon:'EQ054',Accessory:[]}},
  tiles:{'0,0':{id:'L001',revealed:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L007',revealed:true,edges:{W:true},enemies:[enemy]}}};
 return {game,enemy};
}
const hit=(heroHpBefore=9,heroHpAfter=7)=>({heroHpBefore,heroHpAfter});

test('Perfect Riposte uses the loaded Heavy Crossbow on the original legal attacker',()=>{
 const {game,enemy}=arena();
 const result=Riposte.resolve(game,'original-attacker',hit(),{eventId:'riposte-once'});
 assert.equal(result.weaponId,'EQ054');
 assert.equal(result.armor,1);
 assert.equal(result.beforeHp,30);
 assert.equal(enemy.hp,result.afterHp);
 assert.ok(result.damage>0);
 assert.equal(Attack.crossbowUnloaded(game,'Lucien'),true);
 assert.equal(game.heroRuntimeStates.Lucien.actions,0);
 assert.equal(Riposte.used(structuredClone(game)),true);
 assert.equal(Riposte.resolve(game,'original-attacker',hit(),{eventId:'repeat'}),null);
});

test('Perfect Riposte rejects excess incoming damage, a stale use, blocked range and unloaded Heavy Crossbow',()=>{
 const {game,enemy}=arena();
 assert.equal(Riposte.plan(game,'original-attacker',hit(9,6)),null);
 assert.equal(Riposte.plan(game,'original-attacker',hit(2,0)),null);
 assert.equal(Riposte.plan(game,'unrelated-attacker',hit(7,7)),null);
 game.tiles['0,0'].edges.E=false;
 assert.equal(Riposte.plan(game,'original-attacker',hit(7,7)),null);
 game.tiles['0,0'].edges.E=true;
 game[Attack.explosiveCrossbowField]={EQ054:true};
 assert.equal(Riposte.resolve(game,'original-attacker',hit(7,7),{eventId:'unloaded'}),null);
 assert.equal(enemy.hp,30);
 assert.equal(Riposte.used(game),false);
});

test('EQ015 Perfect Riposte is free, requires local Basic range, and sunders the legal Bodyguard',()=>{
 const {game,enemy:guard}=arena(),hero='Lucien';
 game.equipped[hero].Weapon='EQ015';
 game.roomAuthority3300={};
 const encounterToken='perfect-riposte-steel';guard.encounterToken=encounterToken;
 assert.equal(Riposte.plan(game,guard.roomEnemyId3301,hit()),null);
 game.tiles['1,0'].enemies=[];
 const leader={...W.C.get('E010'),roomEnemyId3301:'leader',hp:20,conditions:[],encounterToken};
 game.tiles['0,0'].enemies=[leader,guard];
 const priorArmor=W.enemyArmor(game,guard),leaderArmor=W.enemyArmor(game,leader);
 const result=Riposte.resolve(game,'leader',hit(7,7),{eventId:'eq015-actual-counter'});
 assert.equal(result.sourceEnemyId,'leader');
 assert.equal(result.enemyId,guard.roomEnemyId3301);
 assert.equal(result.weaponId,'EQ015');
 assert.equal(result.armor,guard.armor+priorArmor);
 assert.equal(leader.hp,20);
 assert.ok(result.damage>0);
 assert.equal(guard.hp,30-result.damage);
 assert.equal(W.enemyArmor(game,guard),priorArmor-1);
 assert.equal(W.enemyArmor(game,leader),leaderArmor);
 assert.equal(game.heroRuntimeStates[hero].actions,0);
 assert.equal(Riposte.resolve(game,'leader',hit(7,7),{eventId:'repeated'}),null);
 game.round++;
 const second=Riposte.resolve(game,'leader',hit(7,7),{eventId:'another-round'});
 assert.equal(second.armor,result.armor-1);
 assert.ok(second.damage>0);
 assert.equal(second.sunderingBlow,undefined);
});

for(const mode of ['prevented','lethal','disarmed'])test(`EQ015 Perfect Riposte reports ${mode} damage through the shared Basic`,()=>{
 const {game,enemy}=arena(),hero='Lucien';
 game.equipped[hero].Weapon='EQ015';game.roomAuthority3300={};
 game.tiles['1,0'].enemies=[];game.tiles['0,0'].enemies=[enemy];
 enemy.encounterToken='steel-perfect-riposte';
 if(mode==='prevented')Object.assign(enemy,W.C.get('E031'),{hp:30,conditions:[]});
 if(mode==='lethal')enemy.hp=1;
 if(mode==='disarmed')game.heroRuntimeStates[hero].conditions=['Disarmed'];
 const result=Riposte.resolve(game,enemy.roomEnemyId3301,hit(7,7),{eventId:`steel-${mode}`});
 assert.ok(result);
 if(mode==='lethal'){
  assert.equal(result.defeated,true);
  assert.equal(result.sunderingBlow.applied,false);
 }else{
  assert.equal(result.sunderingBlow,undefined);
  assert.equal(game[W.steelBattleAxeField],undefined);
  if(mode==='prevented')assert.equal(result.damage,0);
  else assert.equal(result.weaponId,undefined);
 }
});

test('EQ058 Perfect Riposte fires Lucien’s ready equipped copy against the qualifying original attacker',()=>{
 const {game,enemy}=arena(),copy='EQ058:copy:perfect-riposte-ballista';
 game.equipped.Lucien.Weapon='EQ058';
 game.equippedInstances1061={Lucien:{Weapon:{id:'EQ058',instanceId:'perfect-riposte-ballista'}}};
 game.tiles['1,0'].enemies=[];game.tiles['0,0'].enemies=[enemy];
 const barrier={name:'Barrier',remaining:2};
 Object.assign(enemy,{armor:18,conditions:[barrier]});
 const result=Riposte.resolve(game,'original-attacker',hit(),{eventId:'ballista-perfect-riposte'});
 assert.ok(result,'the qualifying, local Basic Attack should fire the equipped Arcane Ballista');
 assert.equal(result.weaponId,'EQ058');
 assert.equal(result.damageType,'Force');
 assert.equal(result.arcaneBallistaCopy,copy);
 assert.equal(result.armor,0);
 assert.ok(result.damage>2);
 assert.equal(enemy.hp,30-result.damage);
 assert.deepEqual(enemy.conditions,[barrier]);
 assert.deepEqual(game[Attack.arcaneBallistaField],{[copy]:true});
 assert.equal(game.heroRuntimeStates.Lucien.actions,0);
 assert.equal(Riposte.resolve(game,'original-attacker',hit(),{eventId:'repeat'}),null);
});

test('EQ058 Perfect Riposte respects open weapon range and spends the copy on a prevented hit',()=>{
 const {game,enemy}=arena();
 const barrier={name:'Barrier',remaining:2};
 game.equipped.Lucien.Weapon='EQ058';
 equipRelic(game);
 Object.assign(enemy,W.C.byId.E031,{id:'E031',enemyId:'E031',hp:30,armor:18,conditions:[barrier]});
 game.tiles['0,0'].edges.E=false;
 assert.equal(Riposte.resolve(game,'original-attacker',hit(7,7),{eventId:'blocked'}),null);
 assert.equal(Attack.arcaneBallistaExhausted(game,'Lucien'),false);
 game.tiles['0,0'].edges.E=true;
 game[Attack.arcaneBallistaField]={EQ058:true};
 assert.equal(Riposte.resolve(game,'original-attacker',hit(7,7),{eventId:'exhausted'}),null);
 assert.equal(Riposte.used(game),false);
 Attack.readyArcaneBallista(game,'Lucien');
 const result=Riposte.resolve(game,'original-attacker',hit(7,7),{eventId:'prevented'});
 assert.equal(result.armor,0);
 assert.equal(result.damage,0);
 assert.equal(result.damageType,'Force');
 assert.equal(enemy.hp,30);
 assert.deepEqual(enemy.conditions,[barrier]);
 assert.equal(Attack.arcaneBallistaExhausted(game,'Lucien'),true);
 assert.equal(Riposte.used(game),true);
 assert.equal(result.dragonfire,undefined);
 assert.equal(W.dragonfireAvailable(game,'Lucien'),true);
});

function equipRelic(game){
 game.inventory={Lucien:[{id:'LT147',kind:'loot',key:'loot:LT147',qty:1}]};
}

for(const weapon of ['EQ054','EQ058'])test(`LT147 adds one separate damage after Lucien’s successful ${weapon} Perfect Riposte`,()=>{
 const control=arena(),actual=arena();
 control.game.equipped.Lucien.Weapon=actual.game.equipped.Lucien.Weapon=weapon;
 equipRelic(actual.game);
 const primary=Riposte.resolve(control.game,'original-attacker',hit(),{eventId:'no-ember'});
 const result=Riposte.resolve(actual.game,'original-attacker',hit(),{eventId:'perfect-ember'});
 assert.equal(result.damage,primary.damage);
 assert.equal(actual.enemy.hp,control.enemy.hp-1);
 assert.equal(result.afterHp,actual.enemy.hp);
 assert.equal(result.dragonfire.eventId,'perfect-ember');
 assert.deepEqual(actual.game[W.dragonfireField].Lucien,result.dragonfire);
 assert.equal(W.dragonfireAvailable(actual.game,'Lucien'),false);
 assert.equal(actual.game.heroRuntimeStates.Lucien.actions,0);
 if(weapon==='EQ054')assert.equal(Attack.crossbowUnloaded(actual.game,'Lucien'),true);
 else assert.equal(Attack.arcaneBallistaExhausted(actual.game,'Lucien'),true);
});

test('LT147 Ballista Force leaves Barrier for the separate Ember and a primary lethal hit leaves the relic ready',()=>{
 const {game,enemy}=arena();
 game.equipped.Lucien.Weapon='EQ058';
 enemy.conditions=[{name:'Barrier',remaining:2}];
 equipRelic(game);
 const absorbed=Riposte.resolve(game,'original-attacker',hit(),{eventId:'separate-ember'});
 assert.equal(enemy.hp,30-absorbed.damage);
 assert.deepEqual(enemy.conditions,[{name:'Barrier',remaining:1}]);
 assert.equal(absorbed.dragonfire.eventId,'separate-ember');
 assert.equal(W.dragonfireAvailable(game,'Lucien'),false);
 const lethal=arena();
 lethal.enemy.hp=1;
 equipRelic(lethal.game);
 const result=Riposte.resolve(lethal.game,'original-attacker',hit(),{eventId:'primary-lethal'});
 assert.equal(result.defeated,true);
 assert.equal(result.dragonfire,undefined);
 assert.equal(W.dragonfireAvailable(lethal.game,'Lucien'),true);
});
