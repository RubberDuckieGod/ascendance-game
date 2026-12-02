'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

function fixture(size=2){
 return {
  phase:'Hero Phase',round:1,activeHero:'Aldric',hp:12,actions:3,conditions:[],hero:{x:3,y:0},
  lyra:{hp:7,actions:3,conditions:[],x:3,y:0},seraphine:{hp:9,actions:3,conditions:[],x:3,y:0},
  heroRuntimeStates:{Rowan:{hp:8,actions:3,conditions:[],x:3,y:0}},partyHeroes:['Aldric','Lyra','Seraphine','Rowan'].slice(0,size),
  campaign:{instanceId32537:'deepheart-proof',day:2,activeEvent:'WE020',currentQuest:'Q059',questStatus:{Q059:'Available'},
   c56Quest:{id:'Q059',resolved:false,counters:{descent:0},flags:{revealed:{L194:true},ghostCancelUsed:false},objectives:{}}},
  tiles:Object.fromEntries(['L194','L195','L196','L197'].map((id,x)=>[x+',0',{id,name:id,revealed:true,edges:{W:x>0,E:x<3},enemies:[]}])),
 };
}
function descent(game,value){game.campaign.c56Quest.counters.descent=value;}
function resolvePhase(game){game.phase='Enemy Phase';W.phaseEnd(game);const receipt=W.q059EndEnemyPhase(game);game.phase='Hero Phase';return receipt;}
function defeat(game,enemy){W.damageEnemy(game,enemy,enemy.hp,{isAttack:true,attackerId:'Aldric',eventId:'test-'+W.uid(game,enemy)});}

for(const size of [1,2,3,4])test('Q059 reveals exact initial defenders once for '+size+' Hero(s)',()=>{
 for(const pennant of [false,true]){
  const game=fixture(size);
  if(pennant)game.partyQuestItems=['LT181'];
  const tile=game.tiles['3,0'];
  tile.revealed=false;
  assert.equal(W.q059RevealDeepheart(game,'3,0').changed,false);
  tile.revealed=true;
  const out=W.q059RevealDeepheart(game,'3,0');
  const expected=[...(pennant?[]:['E104']),'E103',...(size>=3?['E102']:[]),...(size>=4?['E103']:[])];
  assert.equal(out.changed,true);
  assert.deepEqual(out.enemyIds,expected);
  assert.deepEqual(tile.enemies.map(W.enemyId),expected);
  assert.equal(out.ghostFleetCancelled,pennant);
  assert.equal(game.campaign.c56Quest.flags.ghostCancelUsed,pennant);
  assert.equal(W.q059RevealDeepheart(game,'3,0').changed,false);
  assert.equal(tile.enemies.length,expected.length);
 }
});

test('Q059 restores a solo Descent at 1, advances only on odd Enemy Phases, and pays a Crushed Move once',()=>{
 const game=fixture(1);
 descent(game,1);game.round=3;
 assert.equal(W.q059EndEnemyPhase(game).applied,false);
 const first=resolvePhase(game);
 assert.deepEqual(first,{applied:true,round:3,beforeDescent:1,descent:2,advanced:true,markedKey:'0,0',deepheartRevealed:true,failure:false});
 assert.equal(game.tiles['0,0'].c56Crushed,true);
 assert.equal(game.tiles['0,0'].enemyCrushed1074,true);
 const original=W.state(game).pieces[0];
 game.phase='Enemy Phase';
 assert.equal(W.q059EndEnemyPhase(game).applied,false);
 game.round=4;
 assert.equal(resolvePhase(game).advanced,false);
 game.round=5;
 assert.equal(resolvePhase(game).descent,3);
 game.round=7;
 assert.equal(resolvePhase(game).markedKey,'1,0');
 game.hero.x=0;
 const paid=W.moveCost(game,'Aldric','1,0');
 assert.equal(paid.cost,1);
 assert.equal(paid.markers.reasons[0].kind,'Crushed');
 assert.equal(W.moveCost(game,'Aldric','1,0',{forced:true}).cost,0);
 const option=W.interactionOptions(game,'Aldric').find(o=>o.kind==='removeTerrain'&&o.id===original.id);
 assert.equal(option.cost,1);
 assert.equal(W.interact(game,'Aldric',{kind:'removeTerrain',id:original.id},{turnHero:'Aldric'}).cost,1);
 assert.equal(game.actions,2);
 assert.equal(game.tiles['0,0'].c56Crushed,undefined);
});

test('Q059 Crushed Route is behind every living Hero and never selects an uncleared current or branch site',()=>{
 const game=fixture();
 game.lyra.x=1;
 game.tiles['0,0'].enemies.push({enemyId:'E098',hp:2});
 game.tiles['0,1']={id:'L196',revealed:true,edges:{N:true},enemies:[]};
 game.tiles['0,0'].edges.S=true;
 descent(game,1);
 assert.equal(resolvePhase(game).markedKey,null);
 const clear=fixture();
 clear.lyra.x=1;descent(clear,1);
 assert.equal(resolvePhase(clear).markedKey,'0,0');
 const disconnected=fixture();
 disconnected.tiles['1,0'].edges.E={fractured:true};descent(disconnected,1);
 assert.equal(resolvePhase(disconnected).markedKey,null);
});

test('Q059 fails at Descent 8 only if the actual Gate has not been revealed',()=>{
 const closed=fixture();
 delete closed.tiles['3,0'];closed.hero.x=closed.lyra.x=2;
 closed.campaign.c56Quest.flags.revealed.L197=true;
 descent(closed,7);closed.round=9;
 const prior=structuredClone(closed),ended=resolvePhase(closed);
 assert.equal(ended.failure,true);
 assert.match(W.q059ValidatePhase(prior,closed),/must fail/);
 closed.campaign.history=[{quest:'Q059',day:2,outcome:'Failed',q059Descent:W.q059DescentReceipt(closed)}];
 assert.equal(W.q059ValidatePhase(prior,closed),null);
 const timely=fixture();
 descent(timely,7);timely.round=9;
 W.q059RevealDeepheart(timely,'3,0');
 assert.equal(resolvePhase(timely).failure,false);
 assert.equal(timely.campaign.c56Quest.counters.descent,8);
 for(const en of timely.tiles['3,0'].enemies)defeat(timely,en);
 assert.equal(W.q059VictoryEvidence(timely).descent,8);
 assert.equal(W.q059VictoryEvidence(timely).swiftDescent,false);
});

test('Q059 exact moved guard kills release the Gate before arrival, and Swift Descent freezes on actual clearance',()=>{
 const game=fixture();
 game.hero.x=game.lyra.x=2;descent(game,4);
 const out=W.q059RevealDeepheart(game,'3,0');
 const [moved,stillHere]=game.tiles['3,0'].enemies;
 game.tiles['3,0'].enemies=[stillHere];game.tiles['2,0'].enemies=[moved];
 const stray={enemyId:'E001',hp:1,armor:0,conditions:[]};game.tiles['3,0'].enemies.push(stray);
 defeat(game,stillHere);defeat(game,moved);
 assert.equal(W.q059DeepheartClear(game),null);
 defeat(game,stray);
 const cleared=W.q059DeepheartClear(game);
 assert.deepEqual(cleared,{tileKey:'3,0',descent:4,round:1,guardIds:out.guardIds,swiftDescent:true});
 assert.equal(W.q059VictoryEvidence(game),null);
 descent(game,7);game.hero.x=3;
 assert.deepEqual(W.q059VictoryEvidence(game),cleared);
 assert.ok(!W.q059VictoryEvidence({...game,hp:0}));
});

test('Q059 phase and snapshots preserve exact guard receipts and reject absent forged deaths and Crushed coordinates',()=>{
 const game=fixture();descent(game,1);W.q059RevealDeepheart(game,'3,0');
 const after=structuredClone(game);resolvePhase(after);
 assert.equal(W.q059ValidatePhase(game,after),null);
 const piece=W.state(after).pieces.find(p=>p.kind==='Crushed');
 piece.key='1,0';
 assert.match(W.q059ValidatePhase(game,after),/Crushed Routes/);
 const stage=structuredClone(game);
 stage.tiles['3,0'].enemies.pop();
 const worker=structuredClone(stage);
 defeat(worker,worker.tiles['3,0'].enemies[0]);
 worker.campaign.c56Quest.flags.q059DefeatedGuards=game.campaign.c56Quest.flags.q059Deepheart.guardIds;
 worker.campaign.c56Quest.flags.q059GateClear={tileKey:'3,0',descent:1,round:1,swiftDescent:true,guardIds:game.campaign.c56Quest.flags.q059Deepheart.guardIds};
 assert.equal(W.q059VerifyPhaseVictory(stage,worker,W.q059DeepheartClear(worker)),false);
 const canonical=structuredClone(game);resolvePhase(canonical);
 const optimistic=structuredClone(canonical);
 optimistic.campaign.c56Quest.counters.descent=8;
 delete optimistic.tiles['0,0'].c56Crushed;
 W.preserve(canonical,optimistic);
 assert.equal(optimistic.campaign.c56Quest.counters.descent,2);
 assert.equal(optimistic.tiles['0,0'].c56Crushed,true);
});

test('Q059 legacy only adopts complete actual defender rows and converts the exact existing Crushed marker',()=>{
 const legacy=fixture(3),flags=legacy.campaign.c56Quest.flags;
 flags.revealed.L197=true;descent(legacy,4);
 const gate=legacy.tiles['3,0'];
 gate.enemies=[{enemyId:'E104',hp:0},{enemyId:'E103',hp:0}];
 assert.equal(W.q059RecoverDeepheart(legacy),false);
 assert.equal(W.q059DeepheartClear(legacy),null);
 gate.enemies.push({enemyId:'E104',hp:0});
 assert.equal(W.q059RecoverDeepheart(legacy),true);
 assert.equal(W.q059DeepheartClear(legacy).swiftDescent,true);
 assert.equal(gate.enemies.length,3);
 legacy.tiles['0,0'].c56Crushed=true;
 assert.equal(W.q059RecoverCrushed(legacy),true);
 assert.equal(W.q059RecoverCrushed(legacy),false);
 assert.equal(W.state(legacy).pieces.filter(p=>p.kind==='Crushed').length,1);
});
