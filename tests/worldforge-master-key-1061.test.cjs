'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const routes=require('../public/location-quest-rules-33627.js');
const world=require('../public/enemy-world-v1074.js');
const pursuit=require('../public/party-resource-extras-v1058.js');
const scout=require('../public/scout-kit-rules-1061.js');

function heartshaft(key=true){
 return {round:4,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra','Seraphine'],hp:10,actions:3,
  hero:{x:0,y:2},lyra:{x:0,y:2,hp:8,actions:2},seraphine:{x:0,y:1,hp:10,actions:2},partyQuestItems:key?[{id:'LT171',qty:1}]:[],
  campaign:{currentQuest:'Q035',activeEvent:'WE012',questStatus:{Q035:'Available'},version:'10.88',instanceId32537:'heartshaft-test',c34Quest:{id:'Q035',flags:{}}},
  pool:[{id:'L120'},{id:'L122'},{id:'L123'}],tiles:{
   '0,0':{id:'L116',name:'Heartshaft',edges:{S:1},visited:true,enemies:[]},
   '0,1':{id:'L117',name:'Broken Foundry',edges:{N:1,S:1},enemies:[]},
   '0,2':{id:'L118',name:'Ancient Lift',edges:{N:1,S:1},enemies:[]},
   '0,3':{id:'L119',name:'Heartstone Gallery',edges:{N:1,S:1},enemies:[]},
   '0,4':{id:'L121',name:'Core Approach',edges:{N:1,S:1},enemies:[]}
  }};
}

test('Worldforge Core opens at three revealed qualifying locations with the Key, and four without it',()=>{
 const g=heartshaft(false);
 assert.deepEqual(routes.q035RevealedRoute(g),['L116','L117','L118']);
 assert.equal(routes.q035RequiredConnection(g,'L122',0,5,{N:1}),false);
 assert.equal(scout.protectedLocation(g,{id:'L120'}),true);
 assert.equal(scout.protectedLocation(g,{id:'L122'}),true);
 g.partyQuestItems=[{id:'LT171',qty:0}];
 assert.equal(routes.q035LocationAvailable(g,'L122'),false);
 g.partyQuestItems=[{id:'LT171',qty:1}];
 assert.equal(routes.q035RequiredConnection(g,'L122',0,5,{N:1}),true);
 assert.equal(routes.q035RequiredConnection(g,'L122',0,5,{N:0}),false);
 assert.equal(routes.q035LocationAvailable(g,'L123'),false);
 g.partyQuestItems=[];
 g.tiles['1,2']={id:'L120',revealed:false};
 assert.equal(routes.q035LocationAvailable(g,'L122'),false);
 g.tiles['1,2'].revealed=true;
 assert.equal(routes.q035LocationAvailable(g,'L122'),true);
 g.tiles['0,5']={id:'L122',edges:{N:1,S:1},enemies:[]};
 assert.equal(routes.q035LocationAvailable(g,'L123'),false);
 Object.assign(g.hero,{x:0,y:5});world.heroMoved(g,'Aldric','0,4');
 Object.assign(g.hero,{x:0,y:4});
 assert.equal(routes.q035RequiredConnection(g,'L123',0,6,{N:1}),true);
 assert.equal(routes.q035RequiredConnection(g,'L123',0,2,{N:1}),false);
 const stale=structuredClone(g);stale.campaign.c34Quest.flags={};
 world.preserve(g,stale);
 assert.equal(routes.q035LocationAvailable(stale,'L123'),true);
});

test('Core Lift takes one general Action and moves only the selected living pair to one revealed destination',()=>{
 const g=heartshaft();
 assert.deepEqual(world.q035LiftOptions(g,'Aldric').destinations.map(x=>x.key),['0,0','0,4']);
 assert.deepEqual(world.q035LiftOptions(g,'Aldric').allies,['Lyra']);
 for(const [ally,toKey] of [['Seraphine','0,4'],['Lyra','0,3'],['Aldric','0,4']]){
  assert.ok(world.moveQ035Lift(g,'Aldric',{ally,toKey}).error);
 }
 g.tiles['0,3'].faceDown=true;
 assert.ok(world.moveQ035Lift(g,'Aldric',{ally:'Lyra',toKey:'0,4'}).error);
 g.tiles['0,3'].faceDown=false;
 g.attackOnlyActions=3;
 assert.ok(world.moveQ035Lift(g,'Aldric',{ally:'Lyra',toKey:'0,4'}).error);
 delete g.attackOnlyActions;
 assert.deepEqual([g.actions,g.hero.y,g.lyra.y,g.seraphine.y],[3,2,2,1]);
 const out=world.moveQ035Lift(g,'Aldric',{ally:'Lyra',toKey:'0,4'});
 assert.deepEqual([out.cost,g.actions,g.hero.y,g.lyra.y,g.seraphine.y,g.lyra.actions],[1,2,4,4,1,2]);
 assert.equal(pursuit.pursuitEntry(g,'Aldric',out.toKey,()=>3).source,'Q035_PURSUIT');
 assert.equal(pursuit.pursuitEntry(g,'Lyra',out.toKey,()=>6),null);
 assert.deepEqual(g.partyQuestItems,[{id:'LT171',qty:1}]);
 const saved=JSON.parse(JSON.stringify(g));
 saved.hero.y=saved.lyra.y=2;
 assert.match(world.moveQ035Lift(saved,'Aldric',{ally:'Lyra',toKey:'0,4'}).error,/already used/);
 const stale=structuredClone(saved);delete stale.enemyRules1074;
 world.preserve(saved,stale);
 assert.match(world.q035LiftOptions(stale,'Aldric').error,/already used/);
});
