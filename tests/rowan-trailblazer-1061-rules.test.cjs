'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const trail=require('../server/rowan-trailblazer-1061.js');

function fixture(level){
 const g={phase:'Hero Phase',levels:{Rowan:level},heroRuntimeStates:{Rowan:{hp:8}},
  campaign:{instanceId32537:'campaign',currentQuest:'Q003',masterworksDowntime1061:true},pool:['L002','L003','L004','L009'].map(id=>({id,name:id})),
  tiles:{'1,0':{id:'L001',revealingHero33627:'Rowan',revealResolved:false}}};
 const turn={round:2,turnHero:'Rowan',actions:{Rowan:1},started:{Rowan:true},startSeqByHero:{Rowan:1}};
 assert.equal(trail.note(g,'Rowan',turn,'1,0','owner'),true);
 return {g,turn};
}

for(const {level,choice,slot,count,expected} of [
 {level:1,choice:'bottom',slot:undefined,count:1,expected:['L003','L004','L009','L002']},
 {level:3,choice:'top',slot:2,count:2,expected:['L003','L004','L009','L002']},
])test(`Rowan Level ${level} inspects ${count} at the end of the Reveal and orders the deck once per activation`,()=>{
 const {g,turn}=fixture(level),row=g[trail.key],token=row.token;
 const apply=(choice,slot,claim='owner')=>trail.apply(g,'Rowan',turn,{}, {trailblazerToken1061:token,choice,slot},claim);
 assert.equal(trail.offer(g,turn,{}),null);
 assert.equal(trail.holdsLastAction(g,'Rowan',turn,'owner'),true);
 assert.ok(apply('inspect').error);
 g.tiles['1,0'].revealResolved=true;
 assert.equal(trail.offer(g,turn,{}).rowanTrailblazerOffer1061.cards,null);
 assert.ok(apply('inspect',undefined,'other').error);
 assert.deepEqual(apply('inspect'),{changed:true});
 const before=['L002','L003','L004','L009'];
 assert.deepEqual(g.pool.map(card=>card.id),before);
 assert.deepEqual(trail.offer(g,turn,{}).rowanTrailblazerOffer1061.cards.map(card=>card.id),before.slice(0,count));
 assert.ok(apply('skip').error);
 assert.deepEqual(apply(choice,slot),{changed:true});
 assert.deepEqual(apply(choice,slot),{duplicate:true});
 assert.deepEqual(g.pool.map(card=>card.id),expected);
 assert.equal(trail.note(g,'Rowan',turn,'1,0','owner'),false);
 turn.startSeqByHero.Rowan++;
 assert.equal(trail.note(g,'Rowan',turn,'1,0','owner'),true);
});

test('Declining Trailblazer before inspecting permits a later Reveal in the same activation',()=>{
 const {g,turn}=fixture(1);
 g.tiles['1,0'].revealResolved=true;
 assert.deepEqual(trail.apply(g,'Rowan',turn,{}, {trailblazerToken1061:g[trail.key].token,choice:'skip'},'owner'),{changed:true});
 assert.equal(trail.note(g,'Rowan',turn,'1,0','owner'),true);
});
