'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../public/search-traveling-tinker-1061.js');
const source=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const begin=source.indexOf('async function chooseTravelingTinker1061('),end=source.indexOf('async function prepareLocalTravelingTinker1061(',begin);
assert.ok(begin>=0&&end>begin);

const tile={id:'L001',terrain:'Forest',name:'Forest Path'};
function fixture(stock=['LT001','LT002'],gold=25){
 return {gold,lootDeck:stock,partyHeroes:['Rowan'],inventory:{Rowan:[]},heroRuntimeStates:{Rowan:{hp:5}},tiles:{'0,0':tile}};
}
function activeChooser(game){
 let current=true,hero='Rowan',answer,dialog;
 const global={g:game,controlledHero:()=>hero,AbortController,setInterval,clearInterval,
  ascTravelingTinker1061:R,lootById:id=>require('../public/encounter-effects-v1070.js').LOOT[id],
  ascGameChoice:{confirm:offer=>new Promise(resolve=>{dialog=offer;answer=resolve}),choose:offer=>new Promise(resolve=>{dialog=offer;answer=resolve})}};
 global.window=global;
 vm.createContext(global);vm.runInContext(source.slice(begin,end),global);
 return {choose:offer=>global.chooseTravelingTinker1061('Rowan',tile,'owned',()=>current,offer),dialog:()=>dialog,
  answer:value=>answer(value),invalidate:()=>{current=false},switchHero:()=>{hero='Aldric'}};
}

test('SD077 pays for two eligible physical copies, then gives the selected copy only and restores all other stock',()=>{
 const sealed={id:'LT002',qty:3,sealed:true},row={id:'LT002',qty:2,label:'source-row'},game=fixture(['LT071','LT001',sealed,row]);
 const rolls=[0,0];
 assert.equal(R.canTrade(game,'Rowan',tile),true);
 const offer=R.reserve(game,'Rowan',tile,'owned',()=>rolls.shift());
 assert.equal(game.gold,10);assert.deepEqual(game.inventory.Rowan,[]);
 assert.deepEqual(game.lootDeck,['LT071',sealed,{...row,qty:1}]);
 assert.deepEqual(offer.cards,[{id:'LT001',slot:0,index:1},{id:'LT002',slot:1,index:3}]);
 const loaded=JSON.parse(JSON.stringify({game,offer})),before=structuredClone(loaded.game);
 assert.match(R.settle(loaded.game,'Rowan',tile,loaded.offer,{token:'stale',slot:0}).error,/current/);
 assert.match(R.settle(loaded.game,'Rowan',tile,loaded.offer,{token:'owned',slot:2}).error,/two/);
 assert.deepEqual(loaded.game,before);
 assert.deepEqual(R.settle(loaded.game,'Rowan',tile,loaded.offer,{token:'owned',slot:1}),{
  itemId:'LT002',paid:15,drawn:['LT001','LT002'],returned:'LT001'});
 assert.deepEqual(loaded.game.inventory.Rowan,[{id:'LT002',key:'loot:LT002',kind:'loot',qty:1}]);
 assert.deepEqual(loaded.game.lootDeck,['LT071','LT001',sealed,{...row,qty:1}]);assert.equal(loaded.game.gold,10);
});

test('two copies from one stock row remain independently selectable and explicit release restores the exact row and Gold',()=>{
 const row={id:'LT001',qty:2,original:'potion-stock'},game=fixture(['LT071',row,'LT062']);
 const offer=R.reserve(game,'Rowan',tile,'owned',()=>0);
 assert.deepEqual(game.lootDeck,['LT071','LT062']);assert.equal(game.gold,10);
 assert.deepEqual(offer.cards.map(card=>[card.id,card.slot]),[['LT001',0],['LT001',1]]);
 const released=structuredClone(game);R.restore(released,offer);
 assert.deepEqual(released,fixture(['LT071',row,'LT062']));
 game.inventory.Rowan=[{key:'loot:LT001',id:'LT001',kind:'loot',qty:2}];
 assert.equal(R.settle(game,'Rowan',tile,offer,{token:'owned',slot:0}).itemId,'LT001');
 assert.deepEqual(game.lootDeck,['LT071',{...row,qty:1},'LT062']);
 assert.equal(game.inventory.Rowan[0].qty,3);
});

test('unaffordable or incomplete trade cannot spend Gold or move stock',()=>{
 for(const game of [fixture(['LT001','LT002'],14),fixture(['LT001','LT071']),fixture(['LT071','LT002',{id:'LT001',sealed:true}])]){
  const before=structuredClone(game);
  assert.equal(R.canTrade(game,'Rowan',tile),false);
  assert.ok(R.reserve(game,'Rowan',tile,'owned',()=>0).error);
  assert.deepEqual(game,before);
 }
 const game=fixture(),before=structuredClone(game);
 assert.ok(R.reserve(game,'Rowan',tile,'owned',total=>total).error);
 assert.deepEqual(game,before);
});

test('named buttons offer payment, then require one two-copy choice',async()=>{
 const game=fixture([{id:'LT002',qty:2}]),chooser=activeChooser(game),pay=chooser.choose();
 assert.equal(chooser.dialog().acceptLabel,'Pay 15 Gold');assert.equal(chooser.dialog().declineLabel,'Decline trade');
 assert.equal(game.gold,25);chooser.answer(true);
 assert.deepEqual(JSON.parse(JSON.stringify(await pay)),{mode:'pay',token:'owned'});
 const offer=R.reserve(game,'Rowan',tile,'owned',()=>0),keep=chooser.choose(offer);
 assert.equal(chooser.dialog().cancelLabel,null);
 assert.equal(chooser.dialog().options[0].label,'Healing Potion · Copy 1');
 assert.equal(chooser.dialog().options[1].label,'Healing Potion · Copy 2');
 chooser.answer(0);
 assert.deepEqual(JSON.parse(JSON.stringify(await keep)),{mode:'keep',token:'owned',slot:0});
});

for(const change of ['Search','Hero','Gold'])test(`the payment button stops when its ${change} changes`,async()=>{
 const game=fixture(),chooser=activeChooser(game),pay=chooser.choose();
 if(change==='Search')chooser.invalidate();
 if(change==='Hero')chooser.switchHero();
 if(change==='Gold')game.gold=14;
 chooser.answer(true);
 assert.equal(await pay,null);
 assert.deepEqual(game.lootDeck,['LT001','LT002']);
});
