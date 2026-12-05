'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const map=require('../server/scout-tracking-map-explore-1061.js');

const hero='Aldric',itemKey='loot:LT076',claim='saved-owner';
const card=(id,name,terrain)=>({id,name,terrain,traits:[],edges:{N:1,E:1,S:1,W:1}});
function fixture(){
 const game={phase:'Hero Phase',round:3,hero:{x:0,y:0},hp:12,actions:1,conditions:[],
  partyHeroes:[hero,'Lyra'],lyra:{x:0,y:0,hp:8,actions:3},campaign:{instanceId32537:'map-quest',currentQuest:'Q003',day:1,questAttempt:2},
  tiles:{'0,0':{...card('L000','Stonebrook','Settlement'),can:['Forest'],revealed:true,enemies:[]}},
  inventory:{Aldric:[{key:itemKey,id:'LT076',kind:'loot',qty:1}],Lyra:[]},lootDiscard:[],
  pool:[card('L012','Cave Entrance','Cave'),card('L003','Woodland Clearing','Forest'),card('L005','Ancient Ruins','Forest')]};
 return {game,turn:{round:3,turnHero:hero,passed:{},actions:{Aldric:1,Lyra:3},startSeqByHero:{Aldric:7}}};
}

test('Scout Tracking Map authority spends one exact card before the two actual top Locations are shown',()=>{
 const {game,turn}=fixture();
 const before=structuredClone(game.pool);
 const offer=map.start(game,hero,turn,{itemKey,round:3,direction:'E'},claim);
 assert.equal(offer.error,undefined);
 assert.equal(offer.pending.kind,map.kind);
 assert.deepEqual(offer.pending[map.privateKey].options,[{id:'L012',name:'Cave Entrance'},{id:'L003',name:'Woodland Clearing'}]);
 assert.deepEqual(game.pool,before);
 assert.deepEqual(game.inventory.Aldric,[]);
 assert.deepEqual(game.lootDiscard,['LT076']);
 assert.match(map.start(game,hero,turn,{itemKey,round:3,direction:'E'},claim).error,/no longer in your Inventory/);
});

test('Scout Tracking Map authority refuses an occupied edge, attack-only Action, wrong round, and engaged Hero before spending',()=>{
 for(const alter of [
  (game)=>{game.tiles['1,0']=card('L001','Forest Path','Forest');},
  (game)=>{game.attackOnlyActions=1;},
  (game,turn)=>{turn.round=4;},
  (game)=>{game.tiles['0,0'].enemies=[{id:'E004',hp:1}];},
 ]){
  const {game,turn}=fixture();alter(game,turn);
  const before=structuredClone(game);
  assert.ok(map.start(game,hero,turn,{itemKey,round:3,direction:'E'},claim).error);
  assert.deepEqual(game,before);
 }
});

test('Scout Tracking Map ordering is scoped to the paid owner, origin and activation, and only swaps the two shown cards',()=>{
 const {game,turn}=fixture();
 const {pending}=map.start(game,hero,turn,{itemKey,round:3,direction:'E'},claim);
 const {token}=pending[map.privateKey],choice={token,reverse:true,round:3};
 const before=structuredClone(game);
 assert.ok(map.order(game,hero,turn,pending,choice,'other-owner').error);
 assert.ok(map.order(game,hero,turn,pending,{...choice,token:'other-token'},claim).error);
 assert.ok(map.order(game,hero,{...turn,startSeqByHero:{Aldric:8}},pending,choice,claim).error);
 assert.ok(map.order(game,hero,turn,pending,{...choice,reverse:'L005'},claim).error);
 const shifted=structuredClone(game);shifted.pool.reverse();
 const moved=structuredClone(game);moved.hero.x=1;
 assert.ok(map.order(shifted,hero,turn,pending,choice,claim).error);
 assert.ok(map.order(moved,hero,turn,pending,choice,claim).error);
 assert.deepEqual(game,before);

 const result=map.order(game,hero,turn,structuredClone(pending),choice,claim);
 assert.deepEqual(result,{validTileIds:['L003','L005'],direction:'E'});
 assert.deepEqual(game.pool.map(location=>location.id),['L003','L012','L005']);
 assert.deepEqual(game.lootDiscard,['LT076']);
});
