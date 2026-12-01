'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

function enemy(id,uid=id){
 const definition=W.C.get(id);
 return {enemyId:id,name:definition.name,hp:definition.hp,max:definition.hp,attack:definition.attack,move:definition.move,range:definition.range,conditions:[],roomEnemyId3301:uid};
}
function section(loc,hp=3){return {loc,hp,max:3,kind:'Breakwater Section'};}
function fixture(crew=2){
 const g={phase:'Hero Phase',round:1,activeHero:'Aldric',hero:{x:1,y:0},hp:12,actions:3,conditions:[],
  lyra:{x:1,y:0,hp:8,actions:3,conditions:[]},seraphine:{x:1,y:0,hp:11},heroRuntimeStates:{Rowan:{x:1,y:0,hp:9}},
  partyHeroes:['Aldric','Lyra','Seraphine','Rowan'].slice(0,crew),
  campaign:{currentQuest:'Q052',instanceId32537:'breakwater',day:1,c5Doomtide:2,questStatus:{Q052:'Available'},
   c56Quest:{id:'Q052',resolved:false,flags:{},counters:{hold:0},objectives:{'L169#0':section('L169'),'L169#1':section('L169')}}},
  tiles:{'0,0':{id:'L169',name:'Breakwater',revealed:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L170',name:'Quay',revealed:true,edges:{W:true,E:true},enemies:[]},
   '2,0':{id:'L179',name:'Stormwatch Isle',revealed:false,edges:{W:true},enemies:[]}}
 };
 return {g,q:g.campaign.c56Quest};
}
function finishEnemyPhase(g,round){g.round=round;g.phase='World Phase';W.phaseStart(g);W.phaseEnd(g);return W.q052EndEnemyPhase(g);}

test('Q052 repairs one exact revealed Section for one usable Action and stale saves preserve its Health',()=>{
 const {g,q}=fixture();
 q.objectives['L169#0'].hp=0;
 g.hero={x:0,y:0};
 g.tiles['0,0'].enemies.push(enemy('E090'));
 const args={tileKey:'0,0',sectionId:'L169#0'},stale=structuredClone(g);
 assert.match(W.resolveQ052Repair(g,'Lyra',args).error,/active living Hero/);
 assert.match(W.resolveQ052Repair(g,'Aldric',{...args,sectionId:'L169#1'}).error,/full Health/);
 assert.match(W.resolveQ052Repair(g,'Aldric',{...args,sectionId:'L179#0'}).error,/revealed Breakwater Section/);
 assert.deepEqual(g,stale);
 g.attackOnlyActions=3;
 assert.match(W.resolveQ052Repair(g,'Aldric',args).error,/1 general Action/);
 delete g.attackOnlyActions;
 assert.deepEqual(W.resolveQ052Repair(g,'Aldric',args),{cost:1,sectionId:'L169#0',beforeHp:0,afterHp:1,patchChanged:true});
 assert.equal(g.actions,2);
 W.preserve(g,stale);
 assert.equal(stale.campaign.c56Quest.objectives['L169#0'].hp,1);
 assert.equal(stale.campaign.c56Quest.objectives['L169#1'].hp,3);
});

test('Q052 Section fallback honors ranged Hero priority, revealed routes, and one attack per activation',()=>{
 const {g,q}=fixture();
 g.phase='World Phase';
 const gunner=enemy('E093'),corsair=enemy('E090'),sentinel=enemy('E095');
 g.tiles['0,0'].enemies.push(gunner,sentinel);
 g.tiles['1,0'].enemies.push(corsair);
 assert.equal(W.q052SectionTarget(g,gunner),null,'a reachable Hero in gunner range has priority');
 g.conditions=['Hidden'];g.lyra.conditions=['Hidden'];
 g.tiles['0,0'].edges.E=false;
 assert.equal(W.q052SectionTarget(g,corsair),null,'a physically adjacent but blocked Section is unreachable');
 g.tiles['0,0'].edges.E=true;
 const planned=W.q052SectionTarget(g,corsair);
 assert.equal(planned.id,'L169#0');
 assert.deepEqual(W.B.movePlan(W.context(g,corsair),planned).path,['1,0','0,0']);
 g.tiles['1,0'].enemies=[];
 g.tiles['0,0'].enemies.push(corsair);
 assert.equal(W.q052AttackSection(g,corsair).damage,0,'Seawall Guard prevents the first Section damage');
 assert.equal(W.q052AttackSection(g,corsair).duplicate,true);
 assert.equal(W.q052AttackSection(g,gunner).damage,1);
 assert.equal(q.objectives['L169#0'].hp,2);
 assert.equal(q.objectives['L169#1'].hp,3);
 const resumed=structuredClone(g);
 assert.equal(W.q052AttackSection(resumed,W.find(resumed,'E093').en).duplicate,true);
});

test('Q052 phase receipts apply one Flood per ruined Section and stage the authored Round 3 wave',()=>{
 for(const crew of [1,2,3,4]){
  const {g,q}=fixture(crew);
  q.objectives['L169#0'].hp=0;
  assert.deepEqual(W.q052EndEnemyPhase(g),{advanced:false});
  const first=finishEnemyPhase(g,1);
  assert.deepEqual(first.receipt,{round:1,hold:1,alive:1,destroyed:1,outcome:null,sectionHealth:{'L169#0':0,'L169#1':3}});
  assert.equal(g.campaign.c5Doomtide,3);
  assert.equal(g.tiles['1,0'].c56Flood,true);
  assert.equal(W.q052EndEnemyPhase(g).advanced,false);
  const second=finishEnemyPhase(g,2);
  assert.equal(second.outcome,null);
  assert.equal(g.campaign.c5Doomtide,3);
  assert.equal(W.state(g).pieces.filter(piece=>piece.kind==='Flood').length,1);
  assert.deepEqual(g.tiles['0,0'].enemies.map(W.enemyId),crew<3?[]:crew===3?['E090']:['E090','E093']);
  assert.equal(W.q052EndEnemyPhase(g).advanced,false);
  assert.equal(g.tiles['0,0'].enemies.length,Math.max(0,crew-2));
 }
});

test('Q052 gains one real third Section on reveal and settles by Health through Round 6',()=>{
 const {g,q}=fixture();
 assert.equal(W.q052RevealSection(g),false);
 g.tiles['2,0'].revealed=true;
 assert.equal(W.q052RevealSection(g),true);
 assert.equal(q.objectives['L179#0'].hp,3);
 q.objectives['L179#0'].hp=0;
 assert.equal(W.q052RevealSection(g),false);
 q.flags.destroyedSections={'L179#2':true};
 g.tiles['0,0'].enemies.push(enemy('E090'));
 assert.equal(finishEnemyPhase(g,5).outcome,null);
 assert.equal(g.campaign.c5Doomtide,2,'legacy Island flood receipt is already spent');
 const final=finishEnemyPhase(g,6);
 assert.equal(final.outcome,'Completed','remaining Enemies do not add a clear-the-board condition');
 assert.deepEqual(W.q052PhaseOutcome(g),{round:6,hold:6,alive:2,destroyed:1,outcome:'Completed',sectionHealth:{'L169#0':3,'L169#1':3,'L179#0':0}});
 const collapse=fixture();
 collapse.q.objectives['L169#0'].hp=collapse.q.objectives['L169#1'].hp=0;
 assert.equal(finishEnemyPhase(collapse.g,2).outcome,'Failed');
});
