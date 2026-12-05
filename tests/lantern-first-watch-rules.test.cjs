'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/lighting-loot-rules-1061.js');

const ambush={id:'EN002',type:'Ambush'},ordinary={id:'EN010',type:'Story'};

function fixture(){
 return {round:1,hp:12,hero:{x:0,y:0},lyra:{hp:8,x:0,y:0},partyHeroes:['Aldric','Lyra'],
  inventory:{Aldric:[],Lyra:[{id:'LT137',kind:'loot',qty:1}]},
  tiles:{'0,0':{id:'L001',name:'Forest Path'},'1,0':{id:'L002',name:'Dense Woods'}},
  campaign:{instanceId32537:'lantern-ambush',currentQuest:'Q003',day:1},
 };
}

test('LT137 ignores only the first printed SD062 Ambush at its bearer’s Location per Round',()=>{
 const g=fixture(),stamp=(card=ambush)=>rules.searchAmbush(g,'SD062',card,'Aldric','0,0');
 assert.equal(rules.searchAmbush(g,'SD060',ambush,'Aldric','0,0'),null);
 assert.equal(stamp(ordinary),null);
 assert.equal(g.lanternAmbush1061,undefined);
 assert.deepEqual(stamp(),{modifier:0,bearer:'Lyra'});
 assert.deepEqual(stamp({id:'EN051',type:'Combat / Ambush'}),{modifier:1});
 const restored=structuredClone(g);delete restored.lanternAmbush1061;
 rules.preserve(g,restored);
 assert.deepEqual(rules.searchAmbush(restored,'SD062',ambush,'Aldric','0,0'),{modifier:1});
 g.hero.x=g.lyra.x=1;
 assert.deepEqual(rules.searchAmbush(g,'SD062',ambush,'Aldric','1,0'),{modifier:0,bearer:'Lyra'});
 g.round++;
 assert.deepEqual(rules.searchAmbush(g,'SD062',ambush,'Aldric','1,0'),{modifier:0,bearer:'Lyra'});
});

test('LT137 bearer must be co-located and living, and cannot cancel a later Ambush after arriving',()=>{
 const g=fixture();g.lyra.x=1;
 assert.deepEqual(rules.searchAmbush(g,'SD062',ambush,'Aldric','0,0'),{modifier:1});
 g.lyra.x=0;
 assert.deepEqual(rules.searchAmbush(g,'SD062',ambush,'Aldric','0,0'),{modifier:1});
 g.round++;g.lyra.hp=0;
 assert.deepEqual(rules.searchAmbush(g,'SD062',ambush,'Aldric','0,0'),{modifier:1});
});

test('LT137 continues to ignore Cave Entrance Dark only for Heroes sharing the bearer’s Location',()=>{
 const g=fixture(),from=g.tiles['0,0'],cave={id:'L012'};
 assert.equal(rules.attackRange(g,'Aldric',3,from,cave),3);
 g.lyra.x=1;
 assert.equal(rules.attackRange(g,'Aldric',3,from,cave),2);
 g.lyra.x=0;g.lyra.hp=0;
 assert.equal(rules.attackRange(g,'Aldric',3,from,cave),2);
});
