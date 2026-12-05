'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const compass=require('../public/scout-compass-1061.js');
const world=require('../public/enemy-world-v1074.js');
const firstVisit=require('../public/first-visit-rules-v1061.js');

const owner='Aldric';
function fixture(){
 const tile=(id,visited)=>({id,visited,enemies:[],edges:{N:1,E:1,S:1,W:1}});
 return {round:4,phase:'Hero Phase',hero:{x:0,y:0},hp:14,partyHeroes:[owner,'Lyra'],
  lyra:{x:0,y:0,hp:8},equipped:{Aldric:{Accessory:['EQ100']},Lyra:{Accessory:[]}},
  tiles:{'0,0':tile('L000',true),'1,0':tile('L001',false),'2,0':tile('L003',true),'3,3':tile('L004',true)},
  encDeck:[{id:'EN009',uid:'first'},{id:'EN030',uid:'second'},{id:'EN009',uid:'last'}],encDiscard:[],
  campaign:{instanceId32537:'compass-quest',currentQuest:'Q003',questAttempt:2}};
}
function enter(g,x,y=0){
 const from=`${g.hero.x},${g.hero.y}`;
 g.hero={x,y};
 return world.heroMoved(g,owner,from);
}
const uids=g=>g.encDeck.map(card=>card.uid);

test('Pathfinder waits for the current entry to finish First Visit, then moves only the inspected physical card',()=>{
 const g=fixture();
 assert.equal(compass.ready(g,owner),null);
 enter(g,1);
 const offer=compass.candidate(g,owner);
 assert.ok(offer);
 assert.equal(compass.ready(g,owner),null);
 const peek={offerId:offer.id,choice:'peek'};
 assert.ok(compass.resolve(g,owner,peek).error);
 g.tiles['1,0'].visited=true;
 assert.ok(compass.resolve(g,owner,peek,{blocked:true}).error);
 assert.ok(compass.resolve(g,'Lyra',peek).error);
 assert.deepEqual(compass.resolve(g,owner,peek,{claim:'wearer'}),{choice:'peek'});
 assert.deepEqual(compass.view(compass.ready(g,owner))[compass.privateKey].card,{id:'EN009',uid:'first'});
 assert.deepEqual(uids(g),['first','second','last']);
 assert.equal(compass.deckPending(g),owner);
 const bottom={...peek,choice:'bottom'};
 assert.ok(compass.resolve(g,owner,bottom,{claim:'other'}).error);
 assert.deepEqual(compass.resolve(g,owner,bottom,{claim:'wearer'}),{choice:'bottom'});
 assert.deepEqual(uids(g),['second','last','first']);
 assert.deepEqual(g.encDiscard,[]);
 enter(g,2);
 assert.equal(compass.ready(g,owner),null);
 assert.ok(compass.resolve(g,owner,bottom,{claim:'wearer'}).error);
});

test('Skipping preserves this round’s use and Leave commits it across a saved state; the next round refreshes',()=>{
 const g=fixture();
 g.tiles['1,0'].visited=true;
 enter(g,1);
 const offer=compass.ready(g,owner);
 assert.deepEqual(compass.resolve(g,owner,{offerId:offer.id,choice:'skip'}),{choice:'skip'});
 enter(g,0);
 const next=compass.ready(g,owner);
 assert.notEqual(next.id,offer.id);
 assert.deepEqual(compass.resolve(g,owner,{offerId:next.id,choice:'peek'}),{choice:'peek'});
 const stale=structuredClone(g);
 delete stale[compass.field];
 compass.preserve(g,stale);
 assert.equal(compass.deckPending(stale),owner);
 assert.deepEqual(compass.resolve(stale,owner,{offerId:next.id,choice:'leave'}),{choice:'leave'});
 assert.deepEqual(uids(stale),['first','second','last']);
 stale.campaign.day=2;
 enter(stale,1);
 assert.equal(compass.ready(stale,owner),null);
 stale.round++;
 enter(stale,0);
 assert.equal(compass.ready(stale,owner)?.stage,'offer');
});

test('No connected entry, no equipped copy, and no available top each prevent Pathfinder',()=>{
 const g=fixture();
 enter(g,3,3);
 assert.equal(compass.candidate(g,owner),null);
 g.hero={x:0,y:0};
 g.equipped.Aldric.Accessory=[];
 enter(g,1);
 assert.equal(compass.candidate(g,owner),null);
 g.equipped.Aldric.Accessory=['EQ100'];
 g.encDiscard=g.encDeck.splice(0);
 enter(g,2);
 assert.equal(compass.candidate(g,owner),null);
 assert.equal(g.encDiscard.length,3);
});

test('A preexisting Enemy prevents First Visit without spending the Pathfinder opportunity',()=>{
 const g=fixture();
 g.tiles['1,0'].enemies=[{workbookId:'E001',hp:2,conditions:[]}];
 enter(g,1);
 assert.ok(compass.ready(g,owner));
 assert.equal(g.tiles['1,0'].visited,false);
 assert.deepEqual(uids(g),['first','second','last']);
});

test('Initial setup offers only the named First Visit, whereas the actual nonconnected Portal Stabilizer creates a Pathfinder entry',()=>{
 const g=fixture();
 g.round=1;g.actions=3;g.activeHero=owner;g.campaign.currentQuest='Q035';g.campaign.questStatus={Q035:'Available'};
 g.tiles={'0,0':{id:'L116',name:'Heartshaft',visited:true,revealed:true,enemies:[]},
  '4,0':{id:'L119',name:'Heartstone Gallery',visited:false,revealed:false,enemies:[]}};
 g.partyQuestItems=[firstVisit.portalStabilizer];
 assert.equal(firstVisit.seed(g),true);
 assert.ok(firstVisit.offers(g,owner).some(offer=>offer.title==='Safety Harness'));
 assert.equal(compass.candidate(g,owner),null);
 const args={feature:'L049',action:'portal-stabilizer',destination:'4,0'};
 const options={turnHero:owner};
 assert.ok(firstVisit.execute(g,owner,{feature:'L116',action:'decline'},options).resolved);
 assert.ok(firstVisit.execute(g,owner,args,options).error);
 assert.equal(compass.candidate(g,owner),null);
 assert.deepEqual(g.partyQuestItems,[firstVisit.portalStabilizer]);
 g.tiles['4,0'].revealed=true;
 assert.equal(world.openRevealedConnection(g,'0,0','4,0'),false);
 assert.deepEqual(firstVisit.execute(g,owner,args,options).fvMove,{hero:owner,from:'0,0',to:'4,0'});
 assert.deepEqual(g.partyQuestItems,[]);
 assert.equal(g.actions,3);
 assert.deepEqual(g.hero,{x:4,y:0});
 assert.ok(compass.candidate(g,owner));
 assert.equal(compass.ready(g,owner),null);
 assert.ok(firstVisit.entry(g,'4,0',owner));
 g.tiles['4,0'].visited=true;
 assert.ok(firstVisit.arrivalPending(g,owner,'4,0'));
 assert.equal(compass.ready(g,owner),null);
 assert.ok(firstVisit.execute(g,owner,{feature:'L119',action:'decline'},options).resolved);
 const offer=compass.ready(g,owner);
 assert.ok(offer);
 assert.equal(g.actions,3);
 assert.deepEqual(compass.resolve(g,owner,{offerId:offer.id,choice:'peek'}),{choice:'peek'});
 assert.deepEqual(compass.resolve(g,owner,{offerId:offer.id,choice:'bottom'}),{choice:'bottom'});
 assert.deepEqual(uids(g),['second','last','first']);
});
