'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/masterworks-downtime-rules-1061.js');
const mechanics=require('../public/mechanics-rules-33621.js');

function fixture(){
 return {
  partyHeroes:['Aldric'],round:4,phase:'Hero Phase',activeHero:'Aldric',
  hero:{x:0,y:0},hp:3,maxHp:12,actions:2,gold:28,
  conditions:['Withered','SE001','Inspired'],inspired:true,
  statusDurations33628:{Poisoned:{duration:'Until removed.'}},
  noHealUntilTurnEnd:true,noHealUntilRound:4,noHealEnemyTurn33611:true,
  equipped:{Aldric:{Accessory:['EQ097']}},inventory:{Aldric:[]},
  campaign:{instanceId32537:'stonebrook',masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'stonebrook',
   downtime:true,day:2,currentQuest:'Q003',lastQuestOutcome:{quest:'Q003',day:1,outcome:'Completed'},
   wound1062:{state:'pending',heroes:[]}},
  tiles:{'0,0':{id:'L000',enemies:[],revealed:true},'1,0':{id:'L017',enemies:[],revealed:true}},
 };
}
const use=(game,service,hero='Aldric')=>rules.useVillageService(game,hero,{token:rules.token(game),service});

test('Stonebrook healing respects a current Condition and its separate free cleanse permits full Health',()=>{
 const game=fixture(),before=structuredClone(game);
 assert.equal(rules.villageServiceState(game,'Aldric').missingHealth,11);
 assert.deepEqual(use(game,'recover'),{service:'recover',healed:1,removedConditions:[]});
 assert.equal(game.hp,4);assert.deepEqual(game.conditions,before.conditions);
 assert.deepEqual(use(game,'cleanse'),{service:'cleanse',removedConditions:['Withered','Poisoned','Inspired']});
 assert.equal(game.hp,4);assert.deepEqual(game.conditions,[]);assert.deepEqual(game.statusDurations33628,{});assert.equal(game.inspired,false);
 assert.deepEqual(use(game,'recover'),{service:'recover',healed:10,removedConditions:[]});
 assert.equal(game.hp,14);
 assert.match(use(game,'recover').error,/already at full/);
 assert.match(use(game,'cleanse').error,/no Conditions/);
 assert.equal(game.actions,before.actions);assert.equal(game.gold,before.gold);
 assert.deepEqual(game.equipped,before.equipped);assert.deepEqual(game.inventory,before.inventory);
 assert.deepEqual(game.campaign,before.campaign);assert.deepEqual(rules.state(game).receipts,[]);
});

test('Village Services reject active, off-site, unavailable, zero-Health and confirmed dead Heroes without changes',()=>{
 for(const change of [
  game=>{game.campaign.downtime=false},game=>{game.hero.x=1},game=>{game.tiles['0,0'].damaged=true},
  game=>{game.tiles['0,0'].enemies=[{hp:1}]},game=>{game.campaign.serviceAccess={L000:false}},
  game=>{game.hp=0},game=>{game.campaign.heroFates={Aldric:{status:'Lost'}}},
  game=>{game.campaign.heroFates={Aldric:{status:'Dead'}}},
 ]){
  const game=fixture();change(game);const before=structuredClone(game);
  assert.ok(use(game,'recover').error);assert.ok(use(game,'cleanse').error);assert.deepEqual(game,before);
 }
 const game=fixture(),before=structuredClone(game);
 assert.match(rules.useVillageService(game,'Aldric',{token:'stale',service:'recover'}).error,/changed/);
 assert.match(mechanics.action(game,'Aldric','REST').error,/adventure Action/);
 assert.deepEqual(game,before);
 game.campaign.downtime=false;
 assert.equal(mechanics.action(game,'Aldric','REST').cost,2);
});
