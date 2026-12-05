'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

const sites=['L189#0','L189#1','L190#0','L190#1'];
function fixture(size=2){
 const objectiveIds=sites.slice(0,size===1?3:4);
 return {
  phase:'Hero Phase',round:6,activeHero:'Aldric',hp:12,actions:3,conditions:[],hero:{x:0,y:0},
  lyra:{hp:4,actions:3,conditions:[],x:0,y:0},seraphine:{hp:9,actions:3,conditions:[],x:1,y:0},
  heroRuntimeStates:{Rowan:{hp:8,actions:3,conditions:[],x:1,y:0}},partyHeroes:['Aldric','Lyra','Seraphine','Rowan'].slice(0,size),
  campaign:{instanceId32537:'chain-proof',day:1,activeEvent:'WE019',currentQuest:'Q057',questStatus:{Q057:'Available'},
   c56Quest:{id:'Q057',resolved:false,counters:{anchorsDestroyed:0},flags:{revealed:{L189:true},q057AnchorCount:objectiveIds.length},
    objectives:Object.fromEntries(objectiveIds.map(id=>[id,{loc:id.split('#')[0],max:2,hp:2,kind:'Chain Anchor'}]))}},
  tiles:{'0,0':{id:'L189',name:'Leviathan Chainworks',revealed:true,edges:{E:true},enemies:[]},
   '1,0':{id:'L190',name:'Kraken Trench',revealed:true,edges:{W:true},enemies:[]}},
 };
}
function boss(game){return W.find(game,game.campaign.c56Quest.flags.q057BossUid)?.en;}
function hit(game,anchorId){return W.resolveQ057Anchor(game,'Aldric',{tileKey:W.key(game.hero),anchorId});}
function endPhase(game){game.phase='Enemy Phase';W.phaseEnd(game);game.phase='Hero Phase';}
function allDestroyed(game){for(const row of Object.values(game.campaign.c56Quest.objectives))row.hp=0;}

for(const size of [1,2,3,4])test('Q057 reveals the exact Trench roster and armor once for '+size+' Hero(s)',()=>{
 const game=fixture(size),tile=game.tiles['1,0'];
 tile.revealed=false;
 assert.equal(W.q057RevealTrench(game,'1,0').changed,false);
 tile.revealed=true;
 assert.equal(W.q057RevealTrench(game,'0,0').changed,false);
 const out=W.q057RevealTrench(game,'1,0');
 assert.equal(out.changed,true);
 const expected=['E105','E103','E104',...(size>=3?['E102']:[]),...(size>=4?['E104']:[])];
 assert.deepEqual(out.enemyIds,expected);
 assert.deepEqual(tile.enemies.map(W.enemyId),expected);
 assert.equal(boss(game).armor,size===1?4:5);
 assert.equal(W.q057RevealTrench(game,'1,0').changed,false);
 assert.equal(tile.enemies.length,expected.length);
});

test('Q057 pays exact Anchors, cancels first spawn with LT181, resolves party damage and queues the fourth activation',()=>{
 const game=fixture(3);
 const quest=game.campaign.c56Quest;
 game.partyQuestItems=['LT181'];
 quest.objectives['L189#0'].hp=1;
 W.q057RevealTrench(game,'1,0');
 assert.equal(quest.flags.ghostCancelUsed,undefined);
 assert.match(hit(game,'L190#0').error,/current revealed Location/);
 game.attackOnlyActions=3;
 assert.match(hit(game,'L189#0').error,/1 general Action/);
 game.attackOnlyActions=0;
 const first=hit(game,'L189#0');
 assert.equal(first.ordinal,1);
 assert.equal(first.cost,1);
 assert.equal(first.ghostFleetCancelled,true);
 assert.equal(game.actions,2);
 assert.equal(boss(game).armor,4);
 assert.deepEqual(game.tiles['0,0'].enemies,[]);
 assert.match(hit(game,'L189#0').error,/living Chain Anchor/);
 assert.equal(hit(game,'L189#1').afterHp,1);
 game.lyra.hp=1;
 const second=hit(game,'L189#1');
 assert.equal(second.ordinal,2);
 assert.deepEqual(second.affectedHeroes,['Aldric','Lyra']);
 assert.equal(game.hp,11);
 assert.equal(game.lyra.hp,0);
 assert.equal(game.seraphine.hp,9);
 assert.equal(game.actions,0);
 game.hero.x=1;
 game.actions=4;
 assert.equal(hit(game,'L190#0').afterHp,1);
 assert.equal(hit(game,'L190#0').spawnedEnemyId,'E102');
 assert.equal(boss(game).armor,3);
 assert.equal(hit(game,'L190#1').afterHp,1);
 const fourth=hit(game,'L190#1');
 assert.equal(fourth.ordinal,4);
 assert.equal(fourth.activationUid,W.uid(game,boss(game)));
 assert.equal(quest.counters.anchorsDestroyed,4);
 const [activation]=W.state(game).pending;
 assert.equal(activation.ability,'Q057.AnchorBreak');
 assert.equal(activation.targetUid,fourth.activationUid);
 assert.equal(W.q057VictoryEvidence(game),null);
 assert.deepEqual(game.partyQuestItems,['LT181']);
});

test('Q057 pays both hits and spawns the first Anchor reinforcement when the party has no Pennant',()=>{
 const game=fixture(2),quest=game.campaign.c56Quest;
 game.partyQuestItems=['LT182'];
 game.campaign.c5GhostFleetReleased=true;
 assert.equal(W.q057RevealTrench(game,'1,0').changed,true);
 assert.equal(hit(game,'L189#0').afterHp,1);
 const first=hit(game,'L189#0');
 assert.equal(first.ordinal,1);
 assert.equal(first.spawnedEnemyId,'E102');
 assert.equal(quest.flags.ghostCancelUsed,undefined);
 assert.equal(game.actions,1);
 assert.deepEqual(game.tiles['0,0'].enemies.map(W.enemyId),['E102']);
 assert.deepEqual(game.partyQuestItems,['LT182']);
});

test('Q057 requires a bound actual kill, and late Admiral defeat uses the exact Round 6 checkpoint',()=>{
 const game=fixture(1);
 W.q057RevealTrench(game,'1,0');
 let admiral=boss(game);
 W.damageEnemy(game,admiral,admiral.hp,{isAttack:true,attackerId:'Aldric',eventId:'real-damage'});
 assert.equal(W.q057VictoryEvidence(game),null);
 allDestroyed(game);
 assert.equal(W.q057VictoryEvidence(game).reductionEligible,true);
 const forged=fixture(1);
 W.q057RevealTrench(forged,'1,0');
 allDestroyed(forged);
 forged.tiles['1,0'].enemies=forged.tiles['1,0'].enemies.filter(en=>W.enemyId(en)!=='E105');
 assert.equal(W.q057VictoryEvidence(forged),null);
 for(const completedInTime of [true,false]){
  const late=fixture(1);
  W.q057RevealTrench(late,'1,0');
  if(completedInTime)allDestroyed(late);
  assert.equal(W.q057EndEnemyPhase(late),null);
  endPhase(late);
  assert.equal(late.campaign.c56Quest.flags.q057Round6.round,6);
  assert.equal(Object.values(late.campaign.c56Quest.flags.q057Round6.anchorHealth).every(hp=>hp===0),completedInTime);
  late.round=7;
  allDestroyed(late);
  admiral=boss(late);
  W.damageEnemy(late,admiral,admiral.hp,{isAttack:true,attackerId:'Aldric',eventId:'late-damage'});
  assert.equal(W.q057VictoryEvidence(late).reductionEligible,completedInTime);
 }
});

test('Q057 refuses forged Anchor health or phase checkpoints and preserves canonical health on snapshots',()=>{
 const game=fixture(2);
 const changed=structuredClone(game);
 changed.campaign.c56Quest.objectives['L189#0'].hp=0;
 endPhase(changed);
 assert.match(W.q057ValidatePhase(game,changed),/paid Chain Anchor/);
 W.preserve(game,changed);
 assert.equal(changed.campaign.c56Quest.objectives['L189#0'].hp,2);
 assert.equal(changed.campaign.c56Quest.flags.q057Round6,undefined);
 assert.match(W.q057ValidatePhase(game,changed),/must record/);
 // A fresh worker derives its Round 6 snapshot from the board, not from draft state.
 const phase=structuredClone(game);
 endPhase(phase);
 assert.equal(W.q057ValidatePhase(game,phase),null);
 const truncated=structuredClone(game);
 delete truncated.campaign.c56Quest.objectives['L190#1'];
 assert.equal(W.q057AnchorHealth(truncated),null);
});

test('Q057 legacy recovery adopts a living Admiral without changing Anchor HP or spawning copies',()=>{
 const game=fixture(2),quest=game.campaign.c56Quest;
 delete quest.flags.q057AnchorCount;
 quest.objectives['L189#0'].hp=1;
 quest.objectives['L189#0'].label='Objective';
 quest.flags.revealed.L190=true;
 const tile=game.tiles['1,0'];
 tile.enemies.push({enemyId:'E105',roomEnemyId3301:'older-admiral',hp:17,max:32,armor:99});
 assert.equal(W.q057RecoverTrench(game),true);
 assert.equal(quest.flags.q057BossUid,'older-admiral');
 assert.equal(quest.objectives['L189#0'].hp,1);
 assert.equal(quest.objectives['L189#0'].label,'Chain Anchor');
 assert.equal(tile.enemies[0].armor,5);
 assert.equal(W.q057RevealTrench(game,'1,0').changed,false);
 assert.equal(tile.enemies.length,1);
 const archived=fixture(2);
 archived.campaign.c56Quest.flags.revealed.L190=true;
 archived.tiles['1,0'].enemies.push({enemyId:'E105',roomEnemyId3301:'retained-dead-admiral',hp:0,max:32});
 allDestroyed(archived);
 assert.equal(W.q057RecoverTrench(archived),true);
 assert.deepEqual(W.q057VictoryEvidence(archived).defeatedBoss,{uid:'retained-dead-admiral',tileKey:'1,0',locationId:'L190',round:6,hp:0});
 assert.equal(archived.tiles['1,0'].enemies.length,1);
 const missing=fixture(2);
 missing.campaign.c56Quest.flags.revealed.L190=true;
 W.q057RecoverTrench(missing);
 allDestroyed(missing);
 assert.equal(W.q057VictoryEvidence(missing),null);
 assert.deepEqual(missing.tiles['1,0'].enemies,[]);
});
