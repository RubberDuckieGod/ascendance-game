'use strict';

const {test}=require('node:test'),assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const T=require('../public/quest-transition-rules-33626.js');
const R=require('../public/quest-rewards-rules-33622.js');
const locations=require('../public/location-quest-rules-33627.js');
const roster=['Aldric','Lyra','Seraphine','Rowan'];
function game(size=1,track=4){
 const campaign={instanceId32537:'dawnbearer-rule-proof',day:4,currentQuest:'Q072',activeEvent:'WE024',
  c6Sunfall:track,c6SavedSites:['L203'],factionReputation3342:{concord:2},
  questStatus:{Q071:'Completed',Q072:'Available'},history:[{event:'WE024',quest:'Q071',day:3,outcome:'Completed'}]};
 campaign.lastQuestOutcome=structuredClone(campaign.history[0]);
 const g={partyHeroes:roster.slice(0,size),activeHero:'Aldric',round:5,phase:'Hero Phase',campaign,
  hero:{x:0,y:0},hp:12,actions:12,conditions:[],lyra:{x:0,y:0,hp:8,actions:3,conditions:[]},
  seraphine:{x:0,y:0,hp:9,actions:3,conditions:[]},heroRuntimeStates:{Rowan:{x:0,y:0,hp:9,actions:3,conditions:[]}},
  inventory:{},partyQuestItems:['LT189'],lootDeck:['LT002','LT190'],lootDiscard:[],equipmentDecks:{Mythic:['EQ076'],Legendary:['EQ027']},
  xp:Object.fromEntries(roster.map(h=>[h,30])),levels:{},gold:17,reputation:1,
  tiles:{'0,0':{id:'L235',name:'Zenith Throne',terrain:'Solar',edges:{E:1},revealed:true,visited:true,enc:false,enemies:[]},
   '1,0':{id:'L234',name:'Solar Approach',terrain:'Solar',edges:{W:1},revealed:true,visited:true,enemies:[]}}};
 const opening=T.fallenSunSetup(g);
 g.campaign.c56Quest=opening.quest;
 for(const id of opening.enemyIds)spawn(g,id);
 return g;
}
function spawn(g,enemyId,key='0,0'){
 const tile=g.tiles[key],first=tile.enemies.length;
 W.apply(g,{type:'spawn',enemyId,key,count:1,sourceId:'Q072',sourceUid:'authored-test-setup',ability:'Q072.Setup'});
 return tile.enemies[first];
}
const find=(g,id)=>W.all(g,true).find(row=>W.enemyId(row.en)===id)?.en;
const hit=(g,enemy,amount)=>W.damageEnemy(g,enemy,amount,{isAttack:true,attackerId:'Aldric',damageType:'Slashing'});
const ward=(g,index)=>W.q072DamageWard(g,'Aldric',{tileKey:'0,0',wardId:'L235#'+index});
function transform(g){
 assert.equal(W.q072RecoverOpening(g),true);
 const aurelian=find(g,'E124'),opening=W.uid(g,aurelian);
 assert.equal(hit(g,aurelian,90).damage,18);
 assert.equal(aurelian.hp,18);assert.equal(find(g,'E124'),undefined);
 const sun=find(g,'E125');assert.equal(sun.hp,48);assert.equal(W.uid(g,sun),'Q072:FallenSun:'+opening);
 return sun;
}

test('Q072 opening calculates party-size Ward count, saved Sunspire aids and effective Sunfall defenders',()=>{
 const variants=[
  [1,2,[],false,['E124'],[2,2]],
  [1,2,['L203'],false,['E124'],[1,2]],
  [2,6,['L202','L203','L204'],false,['E124','E122','E117'],[1,2,2]],
  [3,7,[],true,['E124','E117','E122','E122'],[2,2,2]],
  [4,8,[],false,['E124','E122','E117','E122','E117','E117','E122'],[2,2,2]],
 ];
 for(const [size,track,sites,swift,enemies,wards] of variants){
  const g=game(size,track);
  Object.assign(g.campaign,{c6SavedSites:sites,c6SwiftZenith:swift});
  const setup=T.fallenSunSetup(g);
  assert.deepEqual(setup.enemyIds,enemies);
  assert.deepEqual(Object.values(setup.quest.objectives).map(row=>row.hp),wards);
  assert.equal(setup.quest.flags.effectiveFinalTrack,track-Number(sites.includes('L202')));
  T.applyOpeningStatuses(g,g);
  assert.equal(g.conditions.includes('Inspired'),sites.includes('L204'));
 }
 for(const id of ['L233','L234','L235'])assert.equal(locations.suppressesFinaleEncounter(game(),{id}),true);
 assert.equal(locations.suppressesFinaleEncounter(game(),{id:'L232'}),false);
});

test('Q072 uses authentic replacement, one durable threshold activation and paid Ward damage including Burning Halo',()=>{
 const g=game(4),sun=transform(g);
 assert.ok(find(g,'E121'));
 assert.equal(W.q072VictoryEvidence(g),null);
 assert.equal(hit(g,sun,90).damage,24);assert.equal(sun.hp,24);
 const pending=W.state(g).pending.find(effect=>effect.sourceId==='Q072');
 assert.equal(pending.targetUid,W.uid(g,sun));assert.match(ward(g,0).error,/immediate activation/);
 assert.equal(structuredClone(g).enemyRules1074.pending[0].id,pending.id);
 W.state(g).pending=[];
 sun.hp=30;hit(g,sun,8);assert.equal(sun.hp,24);assert.equal(W.state(g).pending.length,0);
 assert.match(W.q072DamageWard(g,'Lyra',{tileKey:'0,0',wardId:'L235#0'}).error,/active living Hero/);
 g.attackOnlyActions=g.actions;assert.match(ward(g,0).error,/general Action/);g.attackOnlyActions=0;
 const total=()=>g.hp+g.lyra.hp+g.seraphine.hp+g.heroRuntimeStates.Rowan.hp;
 const before=total();assert.equal(ward(g,0).damage,1);assert.equal(total(),before-1);
 ward(g,1);assert.equal(total(),before-1);
 const defender=find(g,'E117');defender.hp=1;
 spawn(g,'E001','1,0');
 ward(g,1);ward(g,2);
 const last=ward(g,2);assert.equal(last.lastWard,true);assert.equal(last.enemyDamage.find(row=>row.enemyCardId==='E117').removed,true);
 assert.equal(find(g,'E001').hp,W.C.byId.E001.hp);
 assert.equal(g.actions,7);
 assert.equal(W.q072VictoryEvidence(g),null);
 const withoutBoss=structuredClone(g);withoutBoss.tiles['0,0'].enemies=withoutBoss.tiles['0,0'].enemies.filter(e=>W.enemyId(e)!=='E125');
 assert.match(W.q072ValidatePhase(g,withoutBoss),/living Fallen Sun/);
 hit(g,sun,30);assert.deepEqual(W.q072VictoryEvidence(g).wards,[0,0,0]);
});

test('Q072 earns one protected Sigil, exact reward and durable ending, including a physical Mythic and one owed draw',()=>{
 const g=game(2),sun=transform(g);
 assert.match(R.finishFallenSun(g,'Bear',{id:'choice',actor:'Aldric'}).error,/Solar Crown Wards/);
 assert.equal(ward(g,0).cost,1);ward(g,1);ward(g,1);ward(g,2);ward(g,2);
 hit(g,sun,60);
 g.lyra.hp=0;
 const options={id:'choice',actor:'Aldric',now:'2026-12-05T15:00:00Z'};
 for(const choice of R.fallenSunChoices){
  const got=R.finishFallenSun(g,choice,options);
  assert.equal(got.error,undefined);
  const done=got.game,c=done.campaign;
  assert.equal(R.recognizedDawnbearers(done),true);assert.deepEqual(done.partyQuestItems,['LT189','LT190']);
  assert.deepEqual(done.lootDeck,['LT002']);assert.deepEqual(done.equipmentDecks.Legendary,['EQ027']);
  assert.deepEqual(got.receipt.xpByHero,{Aldric:550,Lyra:550});assert.equal(done.xp.Lyra,580);
  assert.equal(done.reputation,4);assert.equal(done.gold,17);
  assert.deepEqual(got.receipt.equipment,[{hero:'Aldric',id:'EQ076',rarity:'Mythic'}]);
  assert.equal(got.receipt.pendingEquipment[0].hero,'Lyra');
  assert.equal(c.c6InitialSagaCompleted,true);
  assert.deepEqual(c.c6FinaleState,{finalSunfall:4,savedSites:['L203'],factionReputation:{concord:2},aurelianFate:'Defeated',crownOutcome:choice});
  assert.equal(R.finishFallenSun(done,choice,options).duplicate,true);
  assert.match(R.finishFallenSun(done,choice,{...options,id:'another'}).error,/already recorded/);
  const loaded=structuredClone(done);loaded.partyQuestItems.push('LT190');assert.equal(R.restoreDawnbearers(loaded),true);
  assert.deepEqual(loaded.partyQuestItems,['LT189','LT190']);
 }
});

test('Q072 records only genuine final party defeat and preserves the Black Sun world state without a reward',()=>{
 const before=game(2),defeated=structuredClone(before);
 assert.equal(T.finishFallenSunDefeat(before),false);
 defeated.hp=defeated.lyra.hp=0;
 assert.equal(T.finishFallenSunDefeat(defeated,{now:()=> '2026-12-05T15:00:00Z'}),true);
 assert.equal(T.finishFallenSunDefeat(defeated),false);
 assert.equal(T.validateFallenSunOutcome(before,defeated,{phaseResult:true}),null);
 assert.match(T.validateFallenSunOutcome(before,defeated),/room confirms a final defeat/);
 assert.equal(W.q072ValidatePhase(before,defeated),null);
 const alive=structuredClone(defeated);alive.lyra.hp=1;
 assert.match(T.validateFallenSunOutcome(before,alive,{phaseResult:true}),/every party Hero is defeated/);
 assert.deepEqual(defeated.partyQuestItems,before.partyQuestItems);assert.deepEqual(defeated.xp,before.xp);
 assert.equal(defeated.campaign.c6BlackSunAscendant,true);
 const stale=structuredClone(before);R.preserveFallenSun(defeated,stale);
 assert.equal(stale.campaign.questStatus.Q072,'Failed');assert.deepEqual(stale.campaign.c6FinaleState,defeated.campaign.c6FinaleState);
 assert.equal(R.recognizedDawnbearers(stale),false);
});
