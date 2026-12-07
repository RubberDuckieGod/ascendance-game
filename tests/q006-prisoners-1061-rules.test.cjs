'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/q006-prisoners-1061.js');

function game(){
 return {partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',phase:'Hero Phase',
  hp:12,actions:3,hero:{x:1,y:0},lyra:{hp:8,actions:3,x:1,y:0},tiles:{
   '0,0':{id:'L000',revealed:true},'1,0':{id:'L023',revealed:true,enemies:[]},'2,0':{id:'L019',revealed:true},
  },campaign:{currentQuest:'Q006',questStatus:{Q006:'Available'},genericQuest:{id:'Q006',counters:{},flags:{}}}};
}
const makeEnemy=id=>({id,hp:4});
const free=(g,hero,options={})=>rules.release(g,hero,{makeEnemy,...options});
const view=g=>rules.snapshot(g);

test('Q006 frees the fixed six with printed waves and counts only the escort arriving at Stonebrook',()=>{
 const g=game();
 const initial=rules.reveal(g,'1,0',{makeEnemy});
 assert.deepEqual(initial,{changed:true,spawned:['E001','E001','E002','E006']});
 assert.deepEqual(rules.reveal(g,'1,0',{makeEnemy}),{changed:false});
 assert.deepEqual(view(g),{captive:6,rescued:0,executed:0,escorts:{},escorting:0,freed:0});
 assert.deepEqual(free(g,'Aldric'),{cost:1,hero:'Aldric',tileKey:'1,0',following:1,rescued:0,spawned:['E011']});
 assert.equal(g.actions,2);
 g.activeHero='Lyra';
 assert.deepEqual(free(g,'Lyra').spawned,[]);
 assert.deepEqual(free(g,'Lyra').spawned,['E002','E001']);
 assert.equal(g.lyra.actions,1);
 assert.deepEqual(view(g),{captive:3,rescued:0,executed:0,escorts:{Aldric:1,Lyra:2},escorting:3,freed:3});
 g.hero.x=2;
 assert.equal(rules.arrive(g,'Aldric','1,0','2,0'),0);
 assert.equal(rules.arrive(g,'Lyra','1,0','0,0'),0);
 g.hero.x=0;
 assert.equal(rules.arrive(g,'Aldric','2,0','0,0'),1);
 assert.equal(rules.arrive(g,'Aldric','2,0','0,0'),0);
 const restored=JSON.parse(JSON.stringify(g));
 assert.deepEqual(view(restored),{captive:3,rescued:1,executed:0,escorts:{Lyra:2},escorting:2,freed:3});
 restored.lyra.x=0;
 assert.equal(rules.arrive(restored,'Lyra','1,0','0,0'),2);
 assert.equal(view(restored).rescued,3);
 assert.equal(rules.rescueTarget,4);
 assert.deepEqual(restored.campaign.genericQuest.counters,{captive:3,freed:3,rescued:3,executed:0});
});

test('Q006 rejects foreign, off-turn, pending, attack-only and stale release attempts atomically',()=>{
 const original=game();rules.reveal(original,'1,0',{makeEnemy});
 for(const [alter,hero,options,reason] of [
  [g=>{},'Lyra',{},/own living Hero turn/],
  [g=>{g.hero.x=0;},'Aldric',{},/Prison Pens/],
  [g=>{},'Aldric',{passed:true},/own living Hero turn/],
  [g=>{},'Aldric',{pending:true},/current effect/],
  [g=>{g.attackOnlyActions=3;},'Aldric',{},/requires 1 Action/],
  [g=>{g.conditions=['Stunned'];},'Aldric',{},/Stunned/],
  [g=>{g.tiles['1,0'].revealed=false;},'Aldric',{},/Prison Pens/],
  [g=>{g.campaign.currentQuest='Q009';},'Aldric',{},/Prison Pens/],
  [g=>{},'Aldric',{makeEnemy:()=>null},/reinforcements/],
 ]){
  const g=structuredClone(original);alter(g);const before=structuredClone(g);
  assert.match(free(g,hero,options).error,reason);
  assert.deepEqual(g,before);
 }
});

test('Q006 locks the printed opening and first and third release waves to the 1–4 Hero quest roster',()=>{
 const rosters=['Aldric','Lyra','Rowan','Elara'];
 for(const [size,opening,waves] of [
  [1,['E001','E002','E006'],[[],['E011'],['E002','E001']]],
  [2,['E001','E001','E002','E006'],[['E011'],[],['E002','E001']]],
  [3,['E001','E001','E002','E006','E001'],[['E011'],[],['E002','E001']]],
  [4,['E001','E001','E002','E006','E001','E002'],[['E011'],[],['E002','E001','E001']]],
 ]){
  const g=game();
  g.campaign.playerScaling32761={current:{id:'Q006',heroes:rosters.slice(0,size)}};
  assert.deepEqual(rules.reveal(g,'1,0',{makeEnemy}).spawned,opening);
  assert.equal(g.tiles['1,0'].enemies.filter(enemy=>enemy.q006PrisonCaptain1061).length,1);
  assert.equal(view(g).captive,6);
  assert.equal(g.campaign.playerScaling32761.current.totalOpeningEnemies,opening.length);
  const resumed=JSON.parse(JSON.stringify(g));
  delete resumed.campaign.playerScaling32761;
  for(const expected of waves)assert.deepEqual(free(resumed,'Aldric').spawned,expected);
  assert.equal(view(resumed).captive,3);
 }
});

test('Q006 does not repeat a legacy solo alarm already sent on the first release',()=>{
 const g=game();g.partyHeroes=['Aldric'];
 Object.assign(g.campaign.genericQuest,{flags:{pens:true},counters:{captive:5,freed:1,rescued:1,executed:0}});
 assert.deepEqual(free(g,'Aldric').spawned,[]);
 assert.deepEqual(free(g,'Aldric').spawned,['E002','E001']);
 assert.equal(view(g).rescued,1);
});

test('Q006 preserves legacy credited rescues and executes only an actual remaining captive',()=>{
 const g=game();
 Object.assign(g.campaign.genericQuest,{flags:{pens:true},counters:{captive:2,freed:3,rescued:3,executed:1}});
 assert.deepEqual(view(g),{captive:2,rescued:3,executed:1,escorts:{},escorting:0,freed:3});
 assert.deepEqual(free(g,'Aldric').spawned,[]);
 assert.equal(view(g).rescued,3);
 assert.equal(rules.executeCaptive(g,()=>assert.fail('Occupied Pens do not roll.')),false);
 g.hero.x=0;g.lyra.x=0;
 assert.equal(rules.executeCaptive(g,()=>5),false);
 assert.equal(rules.executeCaptive(g,()=>6),true);
 assert.equal(rules.executeCaptive(g,()=>assert.fail('An empty Pens does not roll.')),false);
 assert.deepEqual(view(g),{captive:0,rescued:3,executed:2,escorts:{Aldric:1},escorting:1,freed:4});
 g.hp=0;
 assert.equal(rules.arrive(g,'Aldric','1,0','0,0'),0);
 g.hp=1;
 assert.equal(rules.arrive(g,'Aldric','1,0','0,0'),1);
 assert.equal(view(g).rescued,4);
});
