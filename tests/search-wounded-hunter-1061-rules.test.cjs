'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const hunter=require('../public/search-wounded-hunter-1061.js');

test('Wounded Hunter cannot spend an Attack-only Action or an Action restricted by a Condition',()=>{
 const g={partyHeroes:['Aldric'],hp:8,actions:1,attackOnlyActions:1,conditions:[]};
 assert.equal(hunter.canHelp(g,'Aldric'),false);
 g.attackOnlyActions=0;
 assert.equal(hunter.canHelp(g,'Aldric'),true);
 g.conditions.push('Knocked Down');
 assert.equal(hunter.canHelp(g,'Aldric'),false);
});

test('Wounded Hunter leaves the exact top copy held until the owner keeps or bottoms it',()=>{
 const first={id:'EN030',uid:'first'},second={id:'EN030',uid:'second'};
 const g={gold:4,encDeck:[first,second],searchDeck:[{id:'SD001'}]};
 const p={card:{id:'SD076',uid:'hunter'}};
 const paid=hunter.resolve(g,p,{kind:'help'},{canHelp:true,token:'hunter-inspection'});
 assert.deepEqual(paid,{stage:'inspect',paid:true,gold:20,token:'hunter-inspection',card:first});
 assert.match(hunter.resolve(g,p,{kind:'help'},{canHelp:true,token:'next'}).error,/reserved top/);
 assert.equal(g.gold,24);
 assert.deepEqual(hunter.resolve(g,p,{kind:'bottom',token:paid.token}),{stage:'done',bottomed:true});
 assert.equal(g.encDeck[0],second);
 assert.equal(g.encDeck[1],first);
 const order=g.searchDeck;
 hunter.discard(g,p,[],()=>assert.fail('The untouched Search pile should keep its order'));
 assert.equal(g.searchDeck,order);
 assert.deepEqual(g.partySearchDiscard1058,[p.card]);
});
