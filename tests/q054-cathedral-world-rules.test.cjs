'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

function enemy(id,uid=id){
 const row=W.C.get(id);
 return {enemyId:id,name:row.name,hp:row.hp,max:row.hp,attack:row.attack,move:row.move,range:row.range,conditions:[],roomEnemyId3301:uid};
}
function bell(loc,hp=2){return {loc,max:2,hp,kind:'Choir Bell'};}
function fixture(heroes=['Aldric','Lyra','Rowan']){
 const boss=enemy('E100','canonical-E100');
 const g={phase:'Hero Phase',round:1,activeHero:'Aldric',hero:{x:0,y:0},hp:12,actions:3,conditions:[],heroHand:[],heroDiscard:[],
  lyra:{x:0,y:0,hp:8,actions:3,conditions:[]},lyraHand:[],lyraDiscard:[],heroRuntimeStates:{Rowan:{x:1,y:0,hp:9,actions:3,hand:[],discard:[]}},
  partyHeroes:heroes,partyQuestItems:[],campaign:{currentQuest:'Q054',activeEvent:'WE018',instanceId32537:'cathedral',day:2,questStatus:{Q054:'Available'},
   c56Quest:{id:'Q054',resolved:false,counters:{bellsDestroyed:0},flags:{},objectives:{'L183#0':bell('L183'),'L183#1':bell('L183'),...(heroes.length>1?{'L184#0':bell('L184')}: {})}}},
  tiles:{'0,0':{id:'L183',name:'Drowned Cathedral',revealed:true,edges:{E:true},enemies:[boss]},'1,0':{id:'L184',name:'Salt Crypt',revealed:true,edges:{W:true},enemies:[]}}
 };
 return {g,quest:g.campaign.c56Quest,boss};
}
const at=(bellId,tileKey='0,0')=>({tileKey,bellId});
const focus=(g,bellId,tileKey)=>W.resolveQ054Bell(g,'Aldric',at(bellId,tileKey));

test('Q054 spends one general Action on the selected Bell at the revealed Hero Location even with enemies present',()=>{
 const {g,quest}=fixture();
 g.tiles['0,0'].enemies.push(enemy('E098'));
 g.tiles['1,0'].faceDown=true;
 assert.match(focus(g,'L184#0').error,/revealed Choir Bell/);
 assert.match(W.resolveQ054Bell(g,'Lyra',at('L183#1')).error,/active living Hero/);
 g.attackOnlyActions=3;
 assert.match(focus(g,'L183#1').error,/general Action/);
 delete g.attackOnlyActions;
 g.conditions=['Stunned'];
 assert.match(focus(g,'L183#1').error,/stunned/i);
 g.conditions=[];
 const result=focus(g,'L183#1');
 assert.deepEqual(result,{cost:1,tileKey:'0,0',bellId:'L183#1',beforeHp:2,afterHp:1,damage:1,destroyed:false,ordinal:0,enemyChanged1074:true,patchChanged:true});
 assert.equal(g.actions,2);
 assert.deepEqual(Object.values(quest.objectives).map(row=>row.hp),[2,1,2]);
 assert.equal(quest.counters.bellsDestroyed,0);
});

test('Q054 migrates a real Bellbreaker removal and sends even backlash only to living Cathedral Heroes',()=>{
 const {g,quest}=fixture();
 delete quest.counters.bellsDestroyed;
 quest.objectives['L183#0']={loc:'L183',hp:0,max:2,label:'Objective'};
 quest.objectives['L183#1'].hp=1;
 quest.objectives['L184#0'].hp=1;
 g.partyQuestItems=['LT180','LT181'];
 g.lyraHand=[{uid:'first-card'},{uid:'held-choice'}];
 g.heroHand=[{uid:'aldric-card'}];
 const first=focus(g,'L183#1');
 assert.equal(first.ordinal,1);assert.equal(first.ghostFleetCancelled,true);assert.equal(first.spawnedEnemyId,undefined);
 assert.equal(quest.objectives['L183#0'].removedByLT180,true);
 assert.equal(quest.counters.bellsDestroyed,1);
 g.activeHero='Rowan';
 const second=W.resolveQ054Bell(g,'Rowan',at('L184#0','1,0'));
 assert.equal(second.ordinal,2);assert.deepEqual(second.affectedHeroes,['Aldric','Lyra']);
 assert.equal(W.state(g).q054.choiceResolver,'Rowan');
 assert.match(W.resolveQ054Bell(g,'Rowan',at('L184#0','1,0')).error,/backlash/);
 const saved=JSON.parse(JSON.stringify(g));
 const [aldric,lyra]=W.q054Pending(saved);
 assert.equal(W.q054ResolveChoice(saved,{...lyra,targetId:'Rowan'},'damage').resolved,undefined);
 assert.match(W.q054ResolveChoice(saved,lyra,'discard',{cardUid:'aldric-card',discardIndex:0}).error,/currently held/);
 assert.deepEqual(W.q054ResolveChoice(saved,lyra,'discard',{cardUid:'held-choice',discardIndex:0}),{resolved:true,hero:'Lyra',optionId:'discard',cardUid:'held-choice',damage:0});
 assert.deepEqual(saved.lyraHand,[{uid:'first-card'}]);assert.deepEqual(saved.lyraDiscard,[{uid:'held-choice'}]);
 assert.equal(W.q054ResolveChoice(saved,aldric,'damage').damage,1);assert.equal(saved.hp,11);assert.equal(W.q054Pending(saved).length,0);
 assert.match(W.q054ResolveChoice(saved,aldric,'damage').error,/no longer available/);assert.equal(saved.hp,11);
 assert.equal(saved.heroRuntimeStates.Rowan.hp,9);
});

test('Q054 cancels only the first odd reinforcement and spends the last Action before resolving a real backlash',()=>{
 const {g,quest}=fixture();
 quest.flags.ghostFleetReleased=true;
 for(const row of Object.values(quest.objectives))row.hp=1;
 assert.equal(focus(g,'L183#1').ghostFleetCancelled,true);
 g.actions=1;g.heroHand=[{uid:'last-action-card'}];
 const second=focus(g,'L183#0');
 assert.equal(second.ordinal,2);assert.equal(g.actions,0);assert.equal(g.lyra.hp,7);
 const [pending]=W.q054Pending(g);assert.equal(pending.targetId,'Aldric');
 assert.equal(W.q054ResolveChoice(g,pending,'discard',{cardUid:'last-action-card'}).resolved,true);
 g.activeHero='Rowan';
 const third=W.resolveQ054Bell(g,'Rowan',at('L184#0','1,0'));
 assert.equal(third.ordinal,3);assert.equal(third.spawnedEnemyId,'E096');
 assert.deepEqual(g.tiles['1,0'].enemies.map(W.enemyId),['E096']);
 assert.equal(quest.counters.bellsDestroyed,3);
});

test('Q054 keeps the actual Sister at 14 Health behind an off-board Bell and proves the real defeat',()=>{
 const {g,quest,boss}=fixture();
 quest.objectives['L183#0'].hp=0;quest.objectives['L183#1'].hp=0;
 const crypt=g.tiles['1,0'];delete g.tiles['1,0'];
 assert.equal(W.damageEnemy(g,boss,99,{isAttack:true,attackerId:'Aldric'}).defeated,false);
 assert.equal(boss.hp,14);assert.equal(W.q054VictoryEvidence(g),null);
 g.tiles['1,0']=crypt;
 quest.objectives['L184#0'].hp=1;g.activeHero='Rowan';
 assert.equal(W.resolveQ054Bell(g,'Rowan',at('L184#0','1,0')).destroyed,true);
 const prior=structuredClone(g);
 assert.equal(W.damageEnemy(g,boss,14,{isAttack:true,attackerId:'Rowan'}).defeated,true);
 g.tiles['0,0'].enemies=[];
 const proof=W.q054VictoryEvidence(g);
 assert.deepEqual(proof,{bellHealth:{'L183#0':0,'L183#1':0,'L184#0':0},removedBellId:null,
  defeatedBoss:{uid:'canonical-E100',tileKey:'0,0',locationId:'L183',round:1,hp:0},round4:null,reductionEligible:true});
 assert.equal(W.q054VerifyPhaseVictory(prior,g,proof),true);
 assert.equal(W.q054VerifyPhaseVictory(prior,g,{...proof,defeatedBoss:{...proof.defeatedBoss,uid:'invented'}}),false);
 const stale=structuredClone(g);delete stale.campaign.c56Quest.flags.q054BossDefeated;
 stale.campaign.c56Quest.objectives['L184#0'].hp=1;
 W.preserve(g,stale);
 assert.deepEqual(W.q054VictoryEvidence(stale),proof);
 delete g.campaign.c56Quest.flags.q054BossDefeated;
 assert.equal(W.q054VictoryEvidence(g),null);
});

test('Q054 records the actual Round 4 snapshot once and rejects stale or fabricated objective progress',()=>{
 const {g,quest,boss}=fixture();
 g.round=4;g.phase='World Phase';
 quest.objectives['L183#0'].hp=0;quest.objectives['L183#1'].hp=0;
 const prior=structuredClone(g),record=W.q054EndEnemyPhase(g);
 assert.deepEqual(record,{round:4,remaining:1,bellHealth:{'L183#0':0,'L183#1':0,'L184#0':2}});
 assert.deepEqual(W.q054EndEnemyPhase(g),record);
 assert.equal(W.q054ValidatePhase(prior,g),null);
 const forged=structuredClone(g);forged.campaign.c56Quest.flags.q054Round4.remaining=0;
 assert.match(W.q054ValidatePhase(prior,forged),/actual surviving Choir Bells/);
 forged.campaign.c56Quest.objectives['L184#0'].hp=0;
 assert.match(W.q054ValidatePhase(prior,forged),/paid Choir Bell/);
 W.preserve(g,forged);
 assert.equal(forged.campaign.c56Quest.objectives['L184#0'].hp,2);
 assert.deepEqual(forged.campaign.c56Quest.flags.q054Round4,record);
 g.round=6;g.phase='Hero Phase';g.activeHero='Rowan';
 W.resolveQ054Bell(g,'Rowan',at('L184#0','1,0'));W.resolveQ054Bell(g,'Rowan',at('L184#0','1,0'));
 W.damageEnemy(g,boss,99,{isAttack:true,attackerId:'Rowan'});
 const proof=W.q054VictoryEvidence(g);
 assert.deepEqual(proof.round4,record);assert.equal(proof.reductionEligible,true);
 delete quest.flags.q054Round4;
 assert.equal(W.q054VictoryEvidence(g).reductionEligible,false);
});
