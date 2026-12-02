'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');

function fixture(size=2){
 const chainCount=size===1?2:3,chainIds=Array.from({length:chainCount},(_,i)=>'L198#'+i);
 return {
  phase:'Hero Phase',round:3,activeHero:'Aldric',hp:12,actions:3,conditions:[],hero:{x:0,y:0},
  lyra:{hp:7,actions:3,conditions:[],x:0,y:0},seraphine:{hp:9,actions:3,conditions:[],x:0,y:0},
  heroRuntimeStates:{Rowan:{hp:8,actions:3,conditions:[],x:0,y:0}},partyHeroes:['Aldric','Lyra','Seraphine','Rowan'].slice(0,size),
  campaign:{instanceId32537:'leviathan-proof',day:2,activeEvent:'WE020',currentQuest:'Q060',questStatus:{Q060:'Available'},
   c56Quest:{id:'Q060',resolved:false,counters:{},flags:{revealed:{L198:true},transformed:false,q060ChainCount:chainCount,q060PartySize:size},
    objectives:Object.fromEntries(chainIds.map(id=>[id,{loc:'L198',hp:2,max:2,kind:'Deep Chain',label:'Deep Chain'}]))}},
  tiles:{'0,0':{id:'L198',name:'Leviathan Heart',edges:{E:true},enemies:[]},'1,0':{id:'L197',name:'Deepheart Gate',edges:{W:true},enemies:[]}},
 };
}
function spawn(game,enemyId,key='0,0'){
 const tile=game.tiles[key],first=tile.enemies.length;
 W.apply(game,{type:'spawn',enemyId,key,count:1,sourceId:'Q060',sourceUid:'test-setup',ability:'Q060.Setup'});
 return tile.enemies[first];
}
function hit(game,enemy,damage){return W.damageEnemy(game,enemy,damage,{isAttack:true,attackerId:'Aldric',eventId:'printed-attack'});}
function chain(game,chainId){return W.resolveQ060DeepChain(game,'Aldric',{tileKey:W.key(game.hero),chainId});}
function allChainsGone(game){for(const row of Object.values(game.campaign.c56Quest.objectives))row.hp=0;}
function transform(game){
 const serik=spawn(game,'E105');assert.equal(W.q060BindOpening(game,'0,0'),true);hit(game,serik,40);
 return game.tiles['0,0'].enemies.find(en=>W.enemyId(en)==='E106');
}

test('Q060 binds only the actual revealed Admiral and always transforms at 16 without a kill',()=>{
 for(const beforeChains of [true,false]){
  const game=fixture(1),serik=spawn(game,'E105');
  if(!beforeChains)allChainsGone(game);
  game.tiles['0,0'].revealed=false;
  assert.equal(W.q060BindOpening(game,'0,0'),false);
  game.tiles['0,0'].revealed=true;
  assert.equal(W.q060BindOpening(game,'0,0'),true);
  const oldUid=W.uid(game,serik);
  assert.equal(W.q060BindOpening(game,'0,0'),false);
  const result=hit(game,serik,100);
  assert.equal(result.damage,16);assert.equal(result.defeated,false);assert.equal(serik.hp,16);
  assert.ok(!serik.enemyState1074.defeatProcessed);
  const [heart]=game.tiles['0,0'].enemies;
  assert.equal(W.enemyId(heart),'E106');assert.equal(heart.hp,44);assert.equal(heart.max,44);
  assert.deepEqual(game.campaign.c56Quest.flags.q060Transformation,{fromUid:oldUid,toUid:W.uid(game,heart),tileKey:'0,0',round:3,hp:16});
  assert.equal(W.q060VictoryEvidence(game),null);
 }
});

test('Q060 has one four-Hero E102 transition reinforcement, including when Serik was moved',()=>{
 const game=fixture(4),serik=spawn(game,'E105');
 W.q060BindOpening(game,'0,0');
 game.campaign.day=3;
 game.tiles['0,0'].enemies=[];game.tiles['1,0'].enemies=[serik];
 hit(game,serik,20);
 const [heart,spawned]=game.tiles['1,0'].enemies;
 assert.deepEqual([W.enemyId(heart),W.enemyId(spawned)],['E106','E102']);
 assert.equal(new Set([serik,heart,spawned].map(en=>W.uid(game,en))).size,3);
 assert.equal(W.q060IsBoss(game,heart),true);
 assert.equal(game.campaign.c56Quest.flags.q060Transformation.reinforcementUid,W.uid(game,spawned));
 assert.equal(hit(game,serik,20).damage,0);
 assert.equal(game.tiles['1,0'].enemies.length,2);
});

test('Q060 a reentrant damage accessor cannot spawn a second Heart or reinforcement',()=>{
 const game=fixture(4),serik=spawn(game,'E105');
 W.q060BindOpening(game,'0,0');
 let hp=serik.hp,applying=false;
 Object.defineProperty(serik,'hp',{enumerable:true,get:()=>hp,set(value){
  if(applying){hp=value;return}
  applying=true;
  try{hit(game,serik,hp-value)}finally{applying=false}
 }});
 hit(game,serik,40);
 assert.deepEqual(game.tiles['0,0'].enemies.map(W.enemyId),['E106','E102']);
 assert.ok(W.q060IsBoss(game,game.tiles['0,0'].enemies[0]));
});

test('Q060 E106 honors the half floor and has exactly one authoritative live threshold activation',()=>{
 const game=fixture(2),heart=transform(game);
 assert.equal(hit(game,heart,45).damage,22);
 assert.equal(heart.hp,22);
 const [queued]=W.state(game).pending,receipt=game.campaign.c56Quest.flags.q060Surge;
 assert.deepEqual(receipt,{uid:W.uid(game,heart),tileKey:'0,0',round:3,hp:22,id:queued.id});
 assert.equal(queued.sourceId,'Q060');assert.equal(queued.ability,'Q060.HeartSurge');
 assert.equal(queued.targetUid,receipt.uid);
 assert.match(chain(game,'L198#0').error,/immediate activation/);
 W.state(game).pending=[];
 assert.equal(hit(game,heart,45).defeated,false);
 heart.hp=30;
 hit(game,heart,20);
 assert.deepEqual(W.state(game).pending,[]);
 assert.deepEqual(game.campaign.c56Quest.flags.q060Surge,receipt);
 assert.equal(W.q060VictoryEvidence(game),null);
});

test('Q060 exact paid Chains respect engagement, general Actions, Chain Guard, and one Heartshock per round',()=>{
 const game=fixture(2),heart=transform(game),guardian=spawn(game,'E103');
 assert.ok(heart.hp>0);
 game.attackOnlyActions=3;
 assert.match(chain(game,'L198#0').error,/1 general Action/);
 game.attackOnlyActions=0;
 assert.match(W.resolveQ060DeepChain(game,'Lyra',{tileKey:'0,0',chainId:'L198#0'}).error,/active living Hero/);
 assert.match(W.resolveQ060DeepChain(game,'Aldric',{tileKey:'1,0',chainId:'L198#0'}).error,/revealed Leviathan/);
 const blocked=chain(game,'L198#0');
 assert.equal(blocked.damage,0);assert.equal(blocked.cost,1);
 assert.equal(game.actions,2);assert.equal(guardian.enemyState1074.receipts.ChainGuard,'3');
 const paid=chain(game,'L198#0');
 assert.equal(paid.afterHp,1);assert.equal(paid.damage,1);
 assert.equal(paid.affectedHeroes.length,1);
 assert.equal(game.hp+game.lyra.hp,18);
 const again=chain(game,'L198#0');
 assert.equal(again.afterHp,0);assert.deepEqual(again.affectedHeroes,[]);
 assert.equal(game.actions,0);assert.equal(game.hp+game.lyra.hp,18);
});

test('Q060 last paid Chain damages only non-Boss Drowned or Sea enemies and a true E106 kill completes proof',()=>{
 const game=fixture(1),heart=transform(game),serikDupe=spawn(game,'E105','1,0'),herald=spawn(game,'E104'),kraken=spawn(game,'E102','1,0'),unrelated=spawn(game,'E001');
 kraken.hp=2;
 game.campaign.c56Quest.objectives['L198#0'].hp=0;
 game.campaign.c56Quest.objectives['L198#1'].hp=1;
 const last=chain(game,'L198#1');
 assert.equal(last.lastChain,true);
 assert.equal(last.damage,1);assert.equal(game.actions,2);
 assert.deepEqual(last.enemyDamage.map(row=>[row.enemyCardId,row.damage,row.removed]),[['E104',3,false],['E102',2,true]]);
 assert.equal(herald.hp,16);assert.equal(kraken.hp,0);assert.equal(unrelated.hp,W.C.byId.E001.hp);
 assert.equal(heart.hp,44);assert.equal(serikDupe.hp,32);
 assert.match(chain(game,'L198#1').error,/standing Deep Chain/);
 game.tiles['1,0'].enemies=[];
 const heartUid=W.uid(game,heart);
 assert.equal(hit(game,heart,60).defeated,true);
 const proof=W.q060VictoryEvidence(game);
 assert.deepEqual(proof.chainHealth,{'L198#0':0,'L198#1':0});
 assert.deepEqual(proof.defeatedBoss,{uid:heartUid,tileKey:'0,0',locationId:'L198',round:3,hp:0});
 assert.equal(proof.surge,null);assert.equal(W.state(game).pending.length,0);
});

test('Q060 defense proof forbids an absent boss, altered objective snapshots, and premature victory',()=>{
 const game=fixture(1),heart=transform(game);allChainsGone(game);
 Object.assign(game.campaign.c56Quest.flags,{effectiveFinalTrack:3,q060Aids:{beaconLens:true},finalSetupApplied:true});
 const altered=structuredClone(game);altered.campaign.c56Quest.objectives['L198#0'].hp=2;
 Object.assign(altered.campaign.c56Quest.flags,{effectiveFinalTrack:8,q060Aids:{beaconLens:false},finalSetupApplied:false});
 assert.match(W.q060ValidatePhase(game,altered),/paid Deep Chain/);
 W.preserve(game,altered);
 assert.deepEqual(W.q060ChainHealth(altered),W.q060ChainHealth(game));
 assert.equal(altered.campaign.c56Quest.flags.effectiveFinalTrack,3);
 assert.deepEqual(altered.campaign.c56Quest.flags.q060Aids,{beaconLens:true});
 assert.equal(altered.campaign.c56Quest.flags.finalSetupApplied,true);
 const missing=structuredClone(game);missing.tiles['0,0'].enemies=[];
 assert.equal(W.q060VictoryEvidence(missing),null);
 assert.match(W.q060ValidatePhase(game,missing),/preserve the bound/);
 const after=structuredClone(game),bound=after.tiles['0,0'].enemies[0];
 hit(after,bound,100);
 assert.equal(W.q060ValidatePhase(game,after),null);
 const proof=W.q060VictoryEvidence(after);
 assert.equal(W.q060VerifyPhaseVictory(game,after,proof),true);
 proof.defeatedBoss.uid='another-heart';
 assert.equal(W.q060VerifyPhaseVictory(game,after,proof),false);
 assert.ok(heart.hp>0);
});

test('Q060 legacy only restores an actual living boss and a genuine all-Hero terminal wipe is permitted',()=>{
 const game=fixture(1),flags=game.campaign.c56Quest.flags;
 flags.transformed=true;flags.phase2Immediate=true;
 assert.equal(W.q060RecoverOpening(game),false);
 const heart=spawn(game,'E106','1,0');heart.hp=18;
 assert.equal(W.q060RecoverOpening(game),true);
 assert.equal(flags.q060LegacySurgeUsed,true);
 assert.equal(flags.q060Transformation.toUid,W.uid(game,heart));
 hit(game,heart,5);assert.equal(heart.hp,18);
 assert.equal(W.state(game).pending.length,0);
 const after=structuredClone(game);
 after.hp=0;after.campaign.campaignEnded=true;after.campaign.downtime=true;
 after.campaign.questStatus.Q060='Failed';
 after.campaign.history=[{quest:'Q060',day:2,outcome:'Failed',q060Defeat:true}];
 assert.equal(W.q060ValidatePhase(game,after),null);
 after.hp=1;
 assert.match(W.q060ValidatePhase(game,after),/genuine defeat/);
});
