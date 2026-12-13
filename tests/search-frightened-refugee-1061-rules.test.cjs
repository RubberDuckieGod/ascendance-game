'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../public/party-resource-extras-v1058.js');
const R=require('../public/search-recovery-1061.js');
const refugee=R.frightenedRefugeeId,road='1,0',stonebrook='0,0';
function fixture(){
 return {round:2,partyHeroes:['Aldric','Lyra'],hp:7,maxHp:14,hero:{x:1,y:0},lyra:{x:1,y:0,hp:5,maxHp:8},gold:37,
  campaign:{currentQuest:'Q007',instanceId32537:'refugee-rules',questStatus:{Q007:'Available'}},tiles:{
   '0,0':{id:'L000',name:'Stonebrook',revealed:true,terrain:'Urban',type:'Settlement',edges:{E:true},enemies:[]},
   '1,0':{id:'L047',name:'Merchant Caravan',revealed:true,terrain:'Road',edges:{W:true,E:true},enemies:[]},
   '2,0':{id:'L125',name:'Eldergrove',revealed:true,terrain:'Urban',type:'Hub',edges:{W:true},enemies:[]},
  }};
}
function move(game,hero,key){
 const position=hero==='Aldric'?game.hero:game.lyra,from={x:position.x,y:position.y};
 const [x,y]=key.split(',').map(Number);Object.assign(position,{x,y});
 return C.entry(game,hero,from,position,()=>1);
}
test('SD078 immediate recovery affects only the finding Hero, follows recovery limits, and creates no escort',()=>{
 const g=fixture();
 for(const terrain of ['Road','Settlement','Plains'])assert.equal(R.eligible(refugee,{terrain}),true);
 assert.equal(R.eligible(refugee,{terrain:'Forest'}),false);
 assert.deepEqual(R.choices(g,'Lyra',refugee,road),['escort','recover']);
 assert.equal(R.settle(g,'Lyra',refugee,'recover',{tileKey:road}).recovered,1);
 assert.deepEqual([g.hp,g.lyra.hp,g.gold],[7,6,37]);
 assert.deepEqual(C.frightenedRefugeeEscorts(g),[]);
 g.lyra.hp=8;
 assert.equal(R.settle(g,'Lyra',refugee,'recover',{tileKey:road}).recovered,0);
 assert.deepEqual(move(g,'Lyra',stonebrook),[]);assert.equal(g.gold,37);
});
test('SD078 only the actual escort’s later Stonebrook entry pays 10 Gold within this Scenario',()=>{
 const g=fixture();
 assert.equal(R.settle(g,'Lyra',refugee,'escort',{tileKey:road}).escort,true);
 assert.deepEqual([g.lyra.hp,g.gold],[5,37]);
 assert.deepEqual(move(g,'Aldric',stonebrook),[]);
 assert.deepEqual(move(g,'Lyra','2,0'),[]);assert.equal(g.gold,37);
 const saved=structuredClone(g);saved.round++;
 move(saved,'Lyra',road);
 assert.deepEqual(move(saved,'Lyra',stonebrook),[{source:'SD078',actor:'Lyra',gold:10}]);
 assert.deepEqual(C.frightenedRefugeeEscorts(saved),[]);assert.equal(saved.gold,47);
 move(saved,'Lyra',road);assert.deepEqual(move(saved,'Lyra',stonebrook),[]);assert.equal(saved.gold,47);
 const ended=structuredClone(g);ended.campaign.questStatus.Q007='Completed';
 move(ended,'Lyra',road);assert.deepEqual(move(ended,'Lyra',stonebrook),[]);assert.equal(ended.gold,37);
 const restarted=structuredClone(g);restarted.campaign.instanceId32537='other-quest-attempt';
 move(restarted,'Lyra',road);assert.deepEqual(move(restarted,'Lyra',stonebrook),[]);assert.equal(restarted.gold,37);
});
