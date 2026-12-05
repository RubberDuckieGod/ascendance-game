'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Orders=require('../public/captains-orders-1061.js');
const World=require('../public/enemy-world-v1074.js');
const Downtime=require('../public/downtime-rules-33622.js');

function fixture(){
 const game={round:1,phase:'Hero Phase',partyHeroes:['Aldric'],hero:{x:1,y:0},hp:12,actions:2,
  inventory:{Aldric:[]},equipped:{Aldric:{}},gold:35,lootDeck:['LT041','LT031'],lootDiscard:[],partyQuestItems:[],
  campaign:{currentQuest:'Q001',activeEvent:'WE001',instanceId32537:'lookout-proof',day:1,questStatus:{Q001:'Available'},
   q001:{lookoutRevealed:false,captainSpawned:false,captainDefeated:false,villagers:4,rescued:0,fires:1,resolved:false}},
  questTransitionAuthority33626:{epoch:3},
  tiles:{'0,0':{id:'L000',name:'Stonebrook',enemies:[]},'1,0':{id:'L006',name:'Goblin Lookout',enemies:[],revealed:true}}};
 const reveal=()=>Orders.reveal(game,'1,0',{enemyUid:'lookout-captain',makeEnemy:id=>({
  name:id==='E006'?'Goblin Captain':'Goblin Scout',hp:id==='E006'?10:4,maxHp:id==='E006'?10:4,conditions:[]})});
 return {game,reveal};
}

test('actual exact Lookout Captain defeat transfers one reserved Quest Item and leaves Q001 objectives alone',()=>{
 const {game,reveal}=fixture();
 assert.equal(reveal(),true);assert.equal(reveal(),false);
 const [captain,scout]=game.tiles['1,0'].enemies;
 assert.equal(captain.workbookId,'E006');assert.equal(scout.workbookId,'E004');
 const other={...captain,enemyUid1074:'road-captain',roomEnemyId3301:'road-captain',encounterToken:'EN001'};
 game.tiles['0,0'].enemies.push(other);
 const quest=structuredClone(game.campaign.q001);
 const hit=(enemy,value,eventId)=>World.damageEnemy(game,enemy,value,{isAttack:true,attackerId:'Aldric',eventId});
 assert.equal(hit(other,10,'unrelated-captain').defeated,true);
 assert.equal(Orders.settle(game),null);
 assert.equal(hit(captain,4,'genuine-nonlethal').defeated,false);
 assert.equal(Orders.settle(game),null);
 assert.equal(hit(captain,6,'genuine-lethal').defeated,true);
 assert.deepEqual(Orders.settle(game),{instance:'lookout-proof',quest:'Q001',location:'L006',itemId:'LT122',uid:'lookout-captain',
  round:1,hpBefore:6,hpAfter:0,actor:'Aldric',eventId:'genuine-lethal'});
 assert.deepEqual(game.campaign.q001,quest);
 assert.equal(game.actions,2);
 assert.deepEqual(game.partyQuestItems,['LT122']);
 assert.deepEqual(game.lootDeck,['LT041','LT031']);
 assert.equal(Orders.settle(JSON.parse(JSON.stringify(game))),null);
});

test('raw disappearance, legacy victory, incompatible attempts and forged stock or authority cannot pay',()=>{
 const {game,reveal}=fixture();reveal();
 const unauthenticated=structuredClone(game);
 unauthenticated.tiles['1,0'].enemies.shift();
 unauthenticated.campaign.q001.captainDefeated=true;
 unauthenticated.partyQuestItems=['LT122'];
 unauthenticated.campaign[Orders.receiptField]={instance:'lookout-proof',itemId:'LT122'};
 assert.equal(Orders.settle(unauthenticated),null);
 Orders.preserve(game,unauthenticated,{phaseResult:true});
 assert.equal(Orders.receipt(unauthenticated),null);
 assert.equal(Orders.record(unauthenticated).stage,'alive');
 assert.deepEqual(unauthenticated.partyQuestItems,[]);
 assert.equal(Orders.settle(unauthenticated),null);
 const old=structuredClone(unauthenticated);
 delete old[Orders.sourceField];old.campaign.questStatus.Q001='Completed';
 assert.equal(Orders.settle(old),null);
 const moved=structuredClone(game);
 World.damageEnemy(moved,moved.tiles['1,0'].enemies[0],10,{attackerId:'Aldric',eventId:'actual-phase-defeat'});
 Orders.preserve(game,moved,{phaseResult:true});
 assert.equal(Orders.settle(moved)?.actor,'Aldric');
 const retry=structuredClone(game);retry.questTransitionAuthority33626.epoch++;
 Orders.preserve(game,retry,{freshAttempt:true});assert.equal(Orders.record(retry),null);
});

test('existing physical Orders and a previously crafted Dossier prevent a second copy',()=>{
 for(const prepare of [
  g=>g.partyQuestItems.push('LT122'),g=>g.inventory.Aldric.push({id:'LT122',kind:'loot',qty:1}),
  g=>g.lootDiscard.push('LT122'),g=>g.campaign.partyStash1061={items:[{item:{id:'LT122'}}]},
  g=>g.lootDeck.push({id:'LT122',sealed:true}),g=>g.lootDeck.push('LT122','LT122'),
  g=>g.craftedSpecials=[{recipeId:'CR174'}],
 ]){
  const {game,reveal}=fixture();prepare(game);reveal();
  World.damageEnemy(game,game.tiles['1,0'].enemies[0],10,{attackerId:'Aldric'});
  const after=structuredClone(game);assert.equal(Orders.settle(game),null);assert.deepEqual(game,after);
 }
});

test('one existing available physical copy moves from legacy stock and stays spent after exact CR174 crafting',()=>{
 const {game,reveal}=fixture();game.lootDeck.splice(1,0,'LT122');reveal();
 World.damageEnemy(game,game.tiles['1,0'].enemies[0],10,{attackerId:'Aldric'});
 const earned=Orders.settle(game);
 assert.ok(earned);assert.deepEqual(game.lootDeck,['LT041','LT031']);
 game.campaign.downtime=true;game.campaign.day=2;game.campaign.questStatus.Q001='Completed';
 game.campaign.professionMastery3280={Artificing:4};game.hero.x=0;
 game.partyQuestItems.push('LT121');
 game.inventory.Aldric.push({id:'LT114',kind:'loot',key:'loot:LT114',qty:1});
 assert.equal(Downtime.act(game,'Aldric','Craft').error,undefined);
 const crafted=Downtime.craft(game,'Aldric','CR174');
 assert.equal(crafted.error,undefined);assert.equal(crafted.goldSpent,20);
 assert.deepEqual(game.partyQuestItems,[]);assert.deepEqual(game.inventory.Aldric,[]);
 assert.equal(game.actions,2);assert.deepEqual(Orders.receipt(game),earned);
 assert.equal(Orders.settle(game),null);
});
