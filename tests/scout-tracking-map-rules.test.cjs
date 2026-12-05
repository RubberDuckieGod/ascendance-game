'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {held,topTwo,order,discard}=require('../public/scout-tracking-map-rules-1061.js');

const map={key:'loot:LT076',kind:'loot',id:'LT076',qty:1};
const fixture=()=>({
 pool:[{id:'L003',name:'Old Road',edges:{N:1}},{id:'L004',name:'River Ford'},{id:'L005',name:'Drowned Bridge'}],
 inventory:{Aldric:[{...map}],Lyra:[{id:'LT112',kind:'loot',key:'loot:LT112',qty:1}]},
 lootDiscard:['LT027'],actions:2
});

test('LT076 reads exactly the first two cards and reverses only their order',()=>{
 const g=fixture(),original=g.pool.slice();
 const offer=topTwo(g);
 assert.deepEqual(offer,[{id:'L003',name:'Old Road'},{id:'L004',name:'River Ford'}]);
 assert.equal(order(g,offer,false),true);
 assert.deepEqual(g.pool,original);
 assert.equal(order(g,offer,true),true);
 assert.deepEqual(g.pool,[original[1],original[0],original[2]]);
 assert.equal(g.pool[1],original[0]);
 assert.equal(g.actions,2);
 assert.deepEqual(g.lootDiscard,['LT027']);
});

test('LT076 requires an unchanged ordered offer rather than accepting stale or arbitrary cards',()=>{
 const g=fixture(),saved=topTwo(g);
 assert.equal(order(g,saved,'true'),false);
 assert.equal(order(g,['L003','L005'],true),false);
 assert.equal(order(g,['L003','L004'],true),true);
 assert.equal(order(g,saved,false),false);
 assert.deepEqual(g.pool.map(card=>card.id),['L004','L003','L005']);
 g.pool.length=1;
 assert.equal(topTwo(g),null);
 assert.equal(order(g,saved,true),false);
});

test('LT076 cannot expose a fixed, sealed, scripted or still-gated card or skip over it',()=>{
 for(const property of ['fixed','sealed','scripted','c56GateNeed']){
  const g=fixture();g.pool[0][property]=true;
  assert.equal(topTwo(g),null);
 }
 const g=fixture();
 g.campaign={c56Quest:{flags:{gated:{L004:g.pool[1]}}}};
 assert.equal(topTwo(g),null);
 delete g.campaign.c56Quest.flags.gated.L004;
 assert.equal(topTwo(g)[1].id,'L004');
});

test('LT076 consumes exactly the matching Hero’s held physical Map and enters Loot discard',()=>{
 const g=fixture();
 assert.equal(held(g,'Aldric',map.key),g.inventory.Aldric[0]);
 assert.equal(held(g,'Lyra',map.key),null);
 assert.equal(discard(g,'Lyra','loot:LT112'),false);
 assert.equal(discard(g,'Aldric','loot:LT121'),false);
 assert.equal(discard(g,'Aldric',map.key),true);
 assert.equal(discard(g,'Aldric',map.key),false);
 assert.deepEqual(g.inventory.Aldric,[]);
 assert.equal(g.inventory.Lyra.length,1);
 assert.deepEqual(g.lootDiscard,['LT027','LT076']);
 assert.equal(g.actions,2);
});

test('LT076 rejects zero or fabricated inventory and preserves valid state when discard is malformed',()=>{
 const g=fixture();
 g.inventory.Aldric.push({...map,key:'equipment:LT076',kind:'equipment'});
 g.inventory.Aldric[0].qty=0;
 assert.equal(discard(g,'Aldric',map.key),false);
 assert.equal(discard(g,'Aldric','equipment:LT076'),false);
 g.inventory.Aldric[0].qty=2;
 g.lootDiscard={invalid:true};
 assert.equal(discard(g,'Aldric',map.key),false);
 assert.equal(g.inventory.Aldric[0].qty,2);
 delete g.lootDiscard;
 assert.equal(discard(g,'Aldric',map.key),true);
 assert.equal(g.inventory.Aldric[0].qty,1);
 assert.deepEqual(g.lootDiscard,['LT076']);
});
