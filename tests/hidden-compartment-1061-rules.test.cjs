'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {hiddenCompartment:R}=require('../public/search-traveling-tinker-1061.js');

const tile={id:'L005',name:'Ancient Ruins',terrain:'Ruins'};
const protectedStock={id:'LT002',qty:1,sealed:true};
function game(lootDeck){
 return {gold:0,lootDeck,lootDiscard:['LT013'],partyHeroes:['Rowan'],inventory:{Rowan:[]},
  heroRuntimeStates:{Rowan:{hp:5}},tiles:{'0,0':tile}};
}

test('Hidden Compartment saves two source-matched physical choices and discards the exact other copy',()=>{
 const physical={id:'LT002',qty:1,provenance:'hidden-panel'};
 const board=game(['LT071','LT001',protectedStock,physical]);
 const offer=R.reserve(board,'Rowan',tile,'owned',()=>0);
 assert.deepEqual(offer.cards.map(({id,slot})=>[id,slot]),[['LT001',0],['LT002',1]]);
 assert.deepEqual(board.lootDeck,['LT071',protectedStock]);assert.equal(board.gold,0);
 assert.deepEqual(board.inventory.Rowan,[]);assert.deepEqual(board.lootDiscard,['LT013']);
 const saved=JSON.parse(JSON.stringify({board,offer}));
 const before=structuredClone(saved.board);
 for(const choice of [{mode:'open',token:'owned'},{mode:'keep',token:'other',slot:0},{mode:'keep',token:'owned',slot:2}])
  assert.match(R.settle(saved.board,'Rowan',tile,saved.offer,choice).error,/current/);
 assert.deepEqual(saved.board,before);
 assert.deepEqual(R.settle(saved.board,'Rowan',tile,saved.offer,{mode:'keep',token:'owned',slot:0}),{
  itemId:'LT001',drawn:['LT001','LT002'],discarded:'LT002'});
 assert.deepEqual(saved.board.lootDeck,['LT071',protectedStock]);
 assert.deepEqual(saved.board.inventory.Rowan,[{key:'loot:LT001',id:'LT001',kind:'loot',qty:1}]);
 assert.deepEqual(saved.board.lootDiscard,['LT013',physical]);assert.equal(saved.board.gold,0);
});

test('Hidden Compartment can discard one physical copy drawn from a shared stock row, or restore both on release',()=>{
 const row={id:'LT002',qty:3,provenance:'ruins'},board=game(['LT071',row,protectedStock]);
 const offer=R.reserve(board,'Rowan',tile,'owned',()=>0);
 assert.deepEqual(offer.cards.map(({id,slot})=>[id,slot]),[['LT002',0],['LT002',1]]);
 const abandoned=structuredClone(board);R.restore(abandoned,offer);
 assert.deepEqual(abandoned,game(['LT071',row,protectedStock]));
 assert.equal(R.settle(board,'Rowan',tile,offer,{mode:'keep',token:'owned',slot:1}).discarded,'LT002');
 assert.deepEqual(board.lootDeck,['LT071',{...row,qty:1},protectedStock]);
 assert.deepEqual(board.lootDiscard,['LT013',{...row,qty:1}]);
 assert.equal(board.inventory.Rowan[0].qty,1);assert.equal(board.gold,0);
});

test('Hidden Compartment uses only available stock and never creates a substitute reward',()=>{
 for(const lone of [false,true]){
  const board=game(['LT071',protectedStock,...(lone?['LT001']:[])]);
  const offer=R.reserve(board,'Rowan',tile,'owned',()=>0);
  assert.deepEqual(R.settle(board,'Rowan',tile,offer,{mode:'open',token:'owned'}),{
   itemId:lone?'LT001':null,drawn:lone?['LT001']:[],discarded:null});
  assert.deepEqual(board.lootDeck,['LT071',protectedStock]);assert.deepEqual(board.lootDiscard,['LT013']);
  assert.equal(board.inventory.Rowan.length,Number(lone));assert.equal(board.gold,0);
 }
 const board=game(['LT001','LT002']),before=structuredClone(board);
 assert.ok(R.reserve(board,'Rowan',{terrain:'Forest'},'owned',()=>0).error);
 assert.deepEqual(board,before);
});
