'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/search-travel-gold-1061.js');
const G=require('../server/encounter-gold-1065.js');

const ready=()=>({gold:30,phase:'Hero Phase',round:3,campaign:{instanceId32537:'run',currentQuest:'Q003',questAttempt:1},tiles:{'0,0':{enemies:[]}}});
const respite={id:'EN030',name:'Quiet Road',type:'Respite'};
const patrol={id:'EN003',name:'Scout Patrol',type:'Combat'};
function pending(game,searchId,serial,card=respite){
 const encounter={source:'Search Card',hero:'Garruk',encounterSerial33621:serial,card};
 assert.equal(R.link(game,encounter,searchId),true);
 return encounter;
}
const target=(roomEnemyId3301)=>({roomEnemyId3301,type:'E004',hp:4});
const spawn=(roomEnemyId)=>({roomEnemyId});
const defeat=(game,enemyId)=>{
 const enemy=game.tiles['0,0'].enemies.find(row=>row.roomEnemyId3301===enemyId);
 assert.ok(enemy);
 R.recordDefeats(game,[{enemyId,hpBefore:enemy.hp,hpAfter:0}]);
 game.tiles['0,0'].enemies=game.tiles['0,0'].enemies.filter(row=>row!==enemy);
};

test('SD064 uses the Encounter type, including Beast hybrids, as its Gold predicate',()=>{
 const g=ready();
 for(const [serial,card,amount] of [
  [1,{id:'EN012',name:'Spider Webs',type:'Beast / Hazard'},10],
  [2,{id:'EN069',name:'Hollow Stag Crossing',type:'Spirit Beast'},10],
  [3,{id:'EN025',name:'Beastmaster Hunt',type:'Combat'},0],
 ]){
  const encounter=pending(g,'SD064',serial,card),before=g.gold;
  assert.equal(R.bind(g,encounter).award?.amount||0,amount);
  assert.equal(g.gold-before,amount);
 }
 assert.equal(R.eligible('SD064',{terrain:'Cave'}),true);
 assert.equal(R.eligible('SD064',{terrain:'Road'}),false);
 assert.equal(R.eligible('SD090',{terrain:'Road'}),true);
 assert.equal(R.eligible('SD090',{terrain:'Cave'}),false);
});

test('SD090 pays only after all its own Enemies are defeated and keeps Encounter Gold separate',()=>{
 const g=ready();
 g.tiles['0,0'].enemies=['first','last','other'].map(target);
 const encounter=pending(g,'SD090',1,patrol),spawns=['first','last'].map(spawn);
 assert.equal(G.register(g,encounter,spawns).registered,true);
 assert.equal(R.bind(g,encounter,spawns).registered,true);
 defeat(g,'other');
 assert.equal(G.settle(g).granted,0);
 defeat(g,'first');
 assert.equal(G.settle(g).granted,0);
 assert.equal(g.gold,30);
 defeat(g,'last');
 const payout=G.settle(g);
 assert.equal(payout.granted,35);
 assert.deepEqual(payout.searchAwards.map(row=>[row.searchId,row.amount]),[['SD090',25]]);
 assert.equal(g.gold,65);
 assert.equal(G.settle(g).granted,0);
 assert.deepEqual(R.bind(g,encounter,spawns),{duplicate:true});
});

test('SD090 cannot pay for escape, unrelated plays, duplicates or another quest attempt',()=>{
 const g=ready(),encounter=pending(g,'SD090',1,patrol);
 const stale=structuredClone(g);
 stale[R.field]={scope:encounter[R.field].scope,entries:{'1':{status:'combat',enemyIds:[],amount:25}}};
 R.preserve(g,stale);
 assert.equal(stale[R.field],undefined);
 assert.deepEqual(R.bind(g,encounter,[spawn('absent')]),{});
 g.tiles['0,0'].enemies=[target('escape')];
 assert.equal(R.bind(g,encounter,[spawn('escape')]).registered,true);
 g.tiles['0,0'].enemies=[];
 assert.deepEqual(R.settle(g),[]);
 assert.equal(g.gold,30);
 g.campaign.downtime=true;
 assert.deepEqual(R.bind(g,pending(g,'SD090',2)),{});
 g.campaign.downtime=false;g.campaign.questAttempt=2;
 assert.deepEqual(R.bind(g,encounter),{});
 assert.equal(g.gold,30);
});

test('SD082 waits for its own Combat Enemies and consumes one eligible physical Loot copy',()=>{
 const game=ready();
 game.tiles['0,0']={id:'L001',terrain:'Forest',enemies:['first','last','unrelated'].map(target)};
 game.lootDeck=[{id:'LT002',qty:2}];
 game.inventory={Garruk:[],Lyra:[]};
 const encounter={source:'Search Card',hero:'Garruk',origin:{x:0,y:0,hero:'Garruk'},encounterSerial33621:1,card:patrol};
 assert.equal(R.link(game,encounter,'SD082'),true);
 assert.equal(R.bind(game,encounter,['first','last'].map(spawn)).award,undefined);
 assert.deepEqual(game.lootDeck,[{id:'LT002',qty:2}]);
 defeat(game,'unrelated');
 assert.deepEqual(R.settle(game),[]);
 defeat(game,'first');
 assert.deepEqual(R.settle(game),[]);
 const rejoined=structuredClone(game);
 defeat(rejoined,'last');
 const outcome=G.settle(rejoined);
 assert.equal(outcome.granted,0);
 assert.equal(outcome.searchAwards[0].loot.itemId,'LT002');
 assert.deepEqual(rejoined.lootDeck,[{id:'LT002',qty:1}]);
 assert.deepEqual(rejoined.inventory.Garruk,[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);
 assert.deepEqual(rejoined.inventory.Lyra,[]);
 assert.equal(rejoined.gold,30);
 assert.deepEqual(R.settle(rejoined),[]);
 assert.deepEqual(R.bind(rejoined,encounter),{duplicate:true});
});
