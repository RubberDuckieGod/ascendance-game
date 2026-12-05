'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const W=require('../public/enemy-world-v1074.js'),Rule=require('../public/automatic-countermeasure-1061.js');

function fixture(hp=2){
 const card={id:Rule.cardId,uid:'mira-counter-card',cost:0,speed:'Reaction',name:'Automatic Countermeasure'};
 const enemy={...structuredClone(W.C.get('E001')),enemyId:'E001',enemyUid1074:'entry-raider',hp,conditions:[],enemyState1074:{}};
 const actor={hp:4,maxHp:9,x:1,y:0,actions:0,hand:[card],discard:[],conditions:[]};
 const g={phase:'World Phase',round:1,activeHero:'Mira',partyHeroes:['Mira'],campaign:{currentQuest:'Q003'},
  heroRuntimeStates:{Mira:actor},equipped:{Mira:{Weapon:'EQ007'}},
  equippedInstances1061:{Mira:{Weapon:{id:'EQ007',instanceId:'mira-owned-sword'}}},
  tiles:{'0,0':{id:'L006',revealed:true,edges:{E:true},enemies:[enemy]},'1,0':{id:'L007',revealed:true,edges:{W:true},enemies:[]}}};
 W.activationStart(g,enemy);
 return {g,card,actor,enemy,turn:enemy.enemyState1074.activationToken,route:['0,0','1,0']};
}
const enter=({g,enemy})=>W.moveUnit(g,{type:'moveEnemy',targetUid:enemy.enemyUid1074,toKey:'1,0'});
test('Automatic Countermeasure needs an actual connected Enemy entry and the exact zero-Action card',()=>{
 const {g,card,actor,enemy,turn,route}=fixture();
 assert.equal(Rule.offer(g,enemy,route,turn),null);
 assert.equal(enter({g,enemy}),true);
 assert.equal(Rule.offer(g,enemy,['1,0','1,0'],turn),null);
 assert.equal(Rule.offer(g,enemy,route,turn,'other-card'),null);
 actor.x=0;assert.equal(Rule.offer(g,enemy,route,turn),null);actor.x=1;
 const result=Rule.play(g,enemy,route,turn,card.uid);
 assert.equal(actor.actions,0);assert.deepEqual(actor.discard,[card]);assert.deepEqual(actor.hand,[]);
 assert.equal(result.damage,2);assert.equal(result.credited,true);assert.equal(enemy._killOwner32521,'Mira');
 assert.equal(g.heroKills3259.Mira,1);assert.equal(actor.hp,5);
 assert.deepEqual(result.vampiric.effects.lifeDrain,{turn,healed:1});
 assert.equal(result.vampiric.weapon,'mira-owned-sword');assert.equal(W.buffs(g,'Mira','attack'),1);
 assert.equal(W.find(g,enemy),null);assert.equal(Rule.play(g,enemy,route,turn,card.uid),null);
});
test('A surviving Enemy cannot retrigger the same entry, and prevented damage gives no Vampiric effects',()=>{
 const setup=fixture(4),{g,enemy,actor,card,turn,route}=setup;
 actor.hand.push({...card,uid:'mira-second-card'});
 enter(setup);enemy.conditions=['Barrier'];
 const result=Rule.play(g,enemy,route,turn,card.uid);
 assert.equal(result.damage,0);assert.equal(result.credited,false);assert.equal(actor.hp,4);
 assert.equal(result.vampiric,undefined);assert.equal(W.state(g).receipts.lifeDrain1061,undefined);
 assert.equal(Rule.play(g,enemy,route,turn,'mira-second-card'),null);
 assert.equal(actor.hand[0].uid,'mira-second-card');assert.equal(enemy.hp,4);
});

test('Mira’s forced-entry Reaction follows the acting Hero’s turn and is optional for each actual entry',()=>{
 const setup=fixture(6),{g,card,actor,enemy}=setup;
 g.phase='Hero Phase';g.activeHero='Aldric';g.partyHeroes.push('Aldric');g.hero={x:0,y:0};g.hp=10;
 actor.hand.push({...card,uid:'mira-second-card'});
 const move=(toKey)=>W.moveUnit(g,{type:'moveEnemy',targetUid:enemy.enemyUid1074,toKey,forced:true});
 const entry={sourceHero:'Aldric',from:'0,0',to:'1,0'};
 assert.equal(Rule.recordForced(g,enemy,{...entry,entryId:'push-1'}),null);
 assert.equal(move('1,0'),true);
 const first=Rule.recordForced(g,enemy,{...entry,entryId:'push-1'});
 assert.equal(first.cardUid,card.uid);
 const submitted=structuredClone(g);
 Rule.preserveForced(null,submitted);
 assert.equal(Rule.pendingForced(submitted),null);
 Rule.preserveForced(g,submitted);
 assert.deepEqual(Rule.pendingForced(submitted),first);
 assert.equal(Rule.recordForced(g,enemy,{...entry,entryId:'push-2'}),null);
 assert.ok(Rule.resolveForced(g,'Aldric',{entryId:first.entryId,accept:true}).error);
 assert.equal(Rule.resolveForced(g,'Mira',{entryId:first.entryId,accept:true}).countermeasure.damage,2);
 assert.equal(actor.hp,5);assert.equal(actor.actions,0);assert.equal(enemy.hp,4);
 assert.equal(Rule.pendingForced(g),null);
 assert.equal(Rule.recordForced(g,enemy,{...entry,entryId:'push-1'}),null);
 assert.equal(move('0,0'),true);assert.equal(move('1,0'),true);
 const second=Rule.recordForced(g,enemy,{...entry,entryId:'push-2'});
 assert.equal(second.cardUid,'mira-second-card');
 const outcome=Rule.resolveForced(g,'Mira',{entryId:second.entryId,accept:true});
 assert.equal(outcome.countermeasure.damage,2);assert.equal(actor.hp,5);assert.equal(enemy.hp,2);
 assert.equal(Rule.pendingForced(g),null);

 assert.equal(move('0,0'),true);assert.equal(move('1,0'),true);
 actor.hand.push({...card,uid:'mira-third-card'});
 assert.ok(Rule.recordForced(g,enemy,{...entry,entryId:'push-3'}));
 assert.equal(Rule.resolveForced(g,'Mira',{entryId:'push-3',accept:false}).declined,true);
 assert.equal(actor.hand[0].uid,'mira-third-card');assert.equal(enemy.hp,2);
 assert.equal(Rule.pendingForced(g),null);
});

test('Countermeasure triggers each first-damage effect only after positive damage',()=>{
 for(const [weapon,field,rider] of [
  ['EQ015',W.steelBattleAxeField,'sunderingBlow'],['EQ022',W.steelWarhammerField,'concussiveStrike'],
 ]){
  const setup=fixture(5),{g,enemy,actor,card,route,turn}=setup;
  g.equipped.Mira.Weapon=weapon;
  g.roomAuthority3300={};
  enter(setup);
  const baseline=structuredClone(g);
  enemy.conditions=['Barrier'];
  const options={concussiveStrike:true,sunderingBlow:true};
  const blocked=Rule.play(g,enemy,route,turn,card.uid,options);
  assert.equal(blocked.damage,0);
  assert.equal(blocked[rider],undefined);
  assert.equal(g[field],undefined);

  const hit=W.find(baseline,enemy.enemyUid1074,false).en;
  const proof=Rule.play(baseline,hit,route,turn,card.uid,options);
  assert.equal(proof.damage,2);
  assert.equal(proof[rider].applied,true);
  const {encounter,...receipt}=proof[rider];
  assert.deepEqual(baseline[field].uses[encounter],receipt);
  assert.equal(W.enemyArmor(baseline,hit),weapon==='EQ015'?-1:0);
  assert.equal(W.S.has(hit,'Staggered'),weapon==='EQ022');
  assert.equal(hit.armor,enemy.armor);
  assert.equal(actor.actions,0);
  assert.equal('vampiric' in proof,false);
 }
});

test('Countermeasure replays the Warhammer resistance roll from the approved room proof',()=>{
 const setup=fixture(5),{g,enemy,card,turn,route}=setup;
 Object.assign(enemy,W.C.get('E109'),{enemyId:'E109',hp:5});
 g.equipped.Mira.Weapon='EQ022';
 g.roomAuthority3300={};
 enter(setup);
 const client=structuredClone(g),clientEnemy=W.find(client,enemy.enemyUid1074,false).en;
 const proof=Rule.play(g,enemy,route,turn,card.uid,{concussiveStrike:true,random:()=>0.99});
 assert.equal(proof.damage,2);
 assert.equal(proof.concussiveStrike.applied,false);
 assert.deepEqual(proof.concussiveRolls,{zeal:6});
 assert.equal(W.S.has(enemy,'Staggered'),false);
 assert.deepEqual(Rule.play(client,clientEnemy,route,turn,card.uid,{concussiveStrike:true,
  random:()=>0.01,concussiveRolls1061:proof.concussiveRolls}),proof);
 assert.deepEqual(client[W.steelWarhammerField],g[W.steelWarhammerField]);
});

test('Countermeasure authorizes Mira’s Bloodletter Axe on actual surviving damage and replays its protection roll',()=>{
 for(const guard of ['None','Ward','Zeal','Barrier']){
  const setup=fixture(6),{g,enemy,actor,card,turn,route}=setup;
  g.equipped.Mira.Weapon='EQ019';g.roomAuthority3300={};
  if(guard==='Zeal')Object.assign(enemy,W.C.get('E109'),{enemyId:'E109',hp:6});
  else if(guard!=='None')enemy.conditions=[guard];
  enter(setup);
  const client=structuredClone(g),remote=W.find(client,enemy.enemyUid1074,false).en;
  const proof=Rule.play(g,enemy,route,turn,card.uid,{deepWounds:true,random:()=>0.99});
  assert.equal(proof.damage,guard==='Barrier'?0:2);
  assert.equal(proof.deepWounds?.applied,guard==='Barrier'?undefined:guard==='None');
  assert.equal(proof.deepWounds?.wardSpent,guard==='Barrier'?undefined:guard==='Ward');
  assert.deepEqual(proof.deepWounds?.rolls,guard==='Barrier'?undefined:guard==='Zeal'?{zeal:6}:{});
  assert.deepEqual(Rule.play(client,remote,route,turn,card.uid,{deepWounds:true,random:()=>0.01,
   deepWoundsRolls1061:proof.deepWounds?.rolls}),proof);
  assert.equal(W.S.has(remote,'Bleeding'),guard==='None');
  assert.equal(W.S.has(remote,'Ward'),false);
  assert.equal(actor.actions,0);
 }
});
