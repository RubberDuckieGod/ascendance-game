'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const world=require('../public/enemy-world-v1074.js');
const resources=require('../public/party-resource-extras-v1058.js');

function forge(regulator=true){
 return {round:4,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],actions:4,hp:10,
  hero:{x:0,y:0},lyra:{x:0,y:0,hp:10,actions:0},partyQuestItems:regulator?[{id:'LT170',qty:1}]:[],
  campaign:{currentQuest:'Q033',questStatus:{Q033:'Available'},instanceId32537:'native-forge-test',c34Quest:{id:'Q033',flags:{},
   objectives:Object.fromEntries(Array.from({length:4},(_,n)=>[`L115#${n}`,{loc:'L115',hp:1,max:1}]))}},
  tiles:{'0,0':{id:'L115',name:'Worldforge Antechamber',revealed:true,edges:{E:1,W:1},enemies:[]},
   '1,0':{id:'L110',name:'Molten Works',terrain:'Forge',revealed:true,edges:{W:1},enemies:[]},
   '-1,0':{id:'L111',name:'Smelter Walk',terrain:'Passage',revealed:true,edges:{E:1},enemies:[]}}};
}

test('LT170 prevents the first Q033 Forge Surge damage in the Round and survives reload while Nodes still resolve',()=>{
 const g=forge(),first=world.resolveQ033Node(g,'Aldric');
 assert.deepEqual([first.ordinal,first.prevented,first.spawned,g.actions,g.hp,g.lyra.hp],[1,true,null,3,10,10]);
 const second=world.resolveQ033Node(g,'Aldric');
 assert.deepEqual([second.ordinal,second.prevented,second.spawned,g.actions,g.hp,g.lyra.hp],[2,false,'1,0',2,10,10]);
 assert.deepEqual(g.tiles['1,0'].enemies.map(world.enemyId),['E061']);
 const saved=JSON.parse(JSON.stringify(g)),same=structuredClone(saved);
 same.campaign.c34Quest.flags={};same.campaign.c34Quest.objectives['L115#0'].hp=1;
 world.preserve(saved,same);
 const third=world.resolveQ033Node(same,'Aldric');
 assert.deepEqual([third.ordinal,third.prevented,same.actions,same.hp,same.lyra.hp],[3,false,1,9,9]);
 assert.deepEqual(same.partyQuestItems,[{id:'LT170',qty:1}]);
 const nextRound=JSON.parse(JSON.stringify(saved));nextRound.round++;
 const later=world.resolveQ033Node(nextRound,'Aldric');
 assert.deepEqual([later.ordinal,later.prevented,nextRound.hp,nextRound.lyra.hp],[3,true,10,10]);
});

test('Q033 charges only a living Hero at the Nodes and even Nodes use a revealed connected Forge',()=>{
 const g=forge(false),before=structuredClone(g);
 assert.ok(world.resolveQ033Node(g,'Lyra').error);
 assert.deepEqual(g,before);
 const first=world.resolveQ033Node(g,'Aldric');
 assert.deepEqual([first.prevented,g.hp,g.lyra.hp],[false,9,9]);
 g.tiles['1,0'].revealed=false;
 const second=world.resolveQ033Node(g,'Aldric');
 assert.equal(second.spawned,null);
 assert.deepEqual(g.tiles['1,0'].enemies,[]);
});

test('LT169 turns off the exact L108 Stone Echo penalty while Q033 retains the printed Node Armor modifier',()=>{
 const g=forge(),boss={enemyId:'E066',name:'Worldforge Colossus',hp:20,armor:3};
 const echo={enemyId:'E065',name:'Stone Echo',hp:7,armor:2};
 g.tiles['0,0'].enemies=[boss];
 assert.equal(world.enemyArmor(g,boss),1);
 for(const node of Object.values(g.campaign.c34Quest.objectives))node.hp=0;
 assert.equal(world.enemyArmor(g,boss),-2);
 g.campaign.currentQuest='Q029';g.tiles['0,0'].id='L108';g.tiles['0,0'].enemies=[echo];
 assert.equal(world.enemyArmor(g,echo),-1);
 g.partyQuestItems=[{id:'LT169',qty:1}];
 assert.equal(world.enemyArmor(g,echo),0);
 g.tiles['0,0'].id='L107';g.partyQuestItems=[];
 assert.equal(world.enemyArmor(g,echo),0);
});

test('LT169 preserves the first real Q035 Pursuit cancellation through an empty roll and a saved reconnect',()=>{
 const g=forge(false);
 g.campaign.currentQuest='Q035';g.partyQuestItems=[{id:'LT169',qty:1}];
 g.tiles={'0,0':{id:'L116',enemies:[]},'1,0':{id:'L117',enemies:[]},'2,0':{id:'L118',enemies:[]},'3,0':{id:'L119',enemies:[]}};
 const spawn=(tile,id)=>{tile.enemies.push({id});return 1;};
 const roll=(game,key,die)=>{resources.enqueue(game,'Aldric','Q035_PURSUIT',key,key,()=>die);return resources.finishRoll(game,'Aldric',{spawn});};
 assert.equal(roll(g,'1,0',3).spawned,0);
 assert.equal(resources.ext(g).pursuitSpawns,undefined);
 const saved=JSON.parse(JSON.stringify(g));
 assert.equal(roll(saved,'2,0',1).spawned,0);
 assert.equal(resources.ext(saved).pursuitSpawns,1);
 assert.equal(roll(saved,'3,0',5).spawned,1);
 assert.deepEqual(saved.tiles['3,0'].enemies,[{id:'E061'}]);
 assert.deepEqual(saved.partyQuestItems,[{id:'LT169',qty:1}]);
});

test('Acting on the third Q032 Tone awards one unique Regulator and reduces Instability once',()=>{
 const g=forge(false);
 Object.assign(g.campaign,{currentQuest:'Q032',c3Instability:5,c34Quest:{id:'Q032',flags:{},objectives:{
  'L113#0':{loc:'L113',hp:0,max:1},'L113#1':{loc:'L113',hp:0,max:1},'L113#2':{loc:'L113',hp:1,max:1}}}});
 g.tiles['0,0'].id='L113';
 assert.equal(resources.attune(g,'Aldric',()=>4).source,'Q032_TONE');
 assert.equal(resources.finishRoll(g,'Aldric').changed,true);
 assert.deepEqual(g.partyQuestItems,['LT170']);
 assert.equal(g.campaign.c3Instability,4);
 const saved=JSON.parse(JSON.stringify(g)),before=structuredClone(saved);
 assert.ok(resources.finishRoll(saved,'Aldric').error);
 assert.deepEqual(saved,before);
});
