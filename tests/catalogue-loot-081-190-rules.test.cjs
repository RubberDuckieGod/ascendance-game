'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const rewards = require('../public/quest-rewards-rules-33622.js');

function attempt(quest, event) {
 const g = {
  round: 2, phase: 'Hero Phase', partyHeroes: ['Aldric'], hp: 12, hero: {x: 0, y: 0},
  gold: 0, reputation: 0, inventory: {Aldric: []}, partyQuestItems: [],
  lootDeck: ['LT031', 'LT034'], lootDiscard: [], equipmentDecks: {Common: ['EQ002']}, tiles: {},
  campaign: {currentQuest: quest, activeEvent: event, instanceId32537: 'loot-catalogue-quest', day: 1,
   history: [], questStatus: {[quest]: 'Available'}},
 };
 const proposed = structuredClone(g), c = proposed.campaign;
 c.questStatus[quest] = 'Completed';
 c.lastQuestOutcome = {quest, outcome: 'Completed', day: 1};
 c.history.push({...c.lastQuestOutcome, event});
 c.day = 2;
 return {g, proposed};
}

// These assertions start at the settlement boundary. Quest-specific victory
// conditions, acquisition on earlier objectives, and later item effects are separate.
for (const [quest, event, id] of [
 ['Q013', 'WE005', 'LT161'], ['Q015', 'WE005', 'LT162'], ['Q017', 'WE006', 'LT163'],
 ['Q026', 'WE009', 'LT167'], ['Q027', 'WE009', 'LT168'],
 ['Q029', 'WE010', 'LT169'], ['Q032', 'WE011', 'LT170'], ['Q033', 'WE011', 'LT171'],
 ['Q038', 'WE013', 'LT173'], ['Q039', 'WE013', 'LT174'], ['Q041', 'WE014', 'LT175'],
 ['Q044', 'WE015', 'LT176'], ['Q045', 'WE015', 'LT177'], ['Q050', 'WE017', 'LT179'], ['Q051', 'WE017', 'LT180'],
 ['Q062', 'WE021', 'LT185'], ['Q063', 'WE021', 'LT186'], ['Q065', 'WE022', 'LT187'],
 ['Q068', 'WE023', 'LT188'], ['Q069', 'WE023', 'LT189'],
]) test(`${id} ${quest} reward settlement records one party item without changing ordinary Loot stock`, () => {
 const {g, proposed} = attempt(quest, event);
 const result = rewards.awardTransition(g, proposed, {actor: 'Aldric'});
 assert.equal(result.changed, true, result.error);
 assert.equal(result.receipt.quest, quest);
 assert.equal(result.receipt.event, event);
 assert.deepEqual(result.receipt.questItems, [id]);
 assert.deepEqual(g.partyQuestItems, [id]);
 assert.deepEqual(g.lootDeck, ['LT031', 'LT034']);
 assert.deepEqual(g.lootDiscard, []);
 const settled = structuredClone(g);
 assert.equal(rewards.awardTransition(g, proposed, {actor: 'Aldric'}).duplicate, true);
 assert.deepEqual(g, settled);
});

test('LT190 rejects a claimed Q072 outcome without the verified Fallen Sun and Crown choice',()=>{
 const {g,proposed}=attempt('Q072','WE024'),before=structuredClone(g);
 const result=rewards.awardTransition(g,proposed,{actor:'Aldric'});
 assert.match(result.error,/Resolve the Fallen Crown choice after every Solar Crown Ward and the confirmed Fallen Sun defeat/);
 assert.deepEqual(g,before);
});

test('Q051 authenticates the single Bellbreaker Key after the paid Locks and Morcant, and Q054 uses only held stock',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const transition=require('../public/quest-transition-rules-33626.js');
 const {g,proposed}=attempt('Q051','WE017');
 g.lootDeck=[];g.roomAuthority3300={turnHero:'Aldric'};
 g.campaign.c56Quest={id:'Q051',resolved:false,counters:{},flags:{revealed:{L176:true}},
  objectives:{'L176#0':{loc:'L176',hp:0,max:2},'L176#1':{loc:'L176',hp:1,max:2}}};
 const keeper={name:'Morcant Bell-Keeper',enemyId:'E097',hp:13,max:26,armor:3,conditions:[]};
 g.tiles={'0,0':{id:'L176',name:'Sunken Bell Tower',revealed:true,edges:{},enemies:[keeper]}};
 assert.match(rewards.awardTransition(g,proposed,{actor:'Aldric'}).error,/Bell Locks and defeat/);
 assert.equal(W.damageEnemy(g,keeper,40,{attackerId:'Aldric',isAttack:true}).defeated,false);
 assert.equal(keeper.hp,13);
 g.campaign.c56Quest.objectives['L176#1'].hp=0;
 assert.match(rewards.awardTransition(g,proposed,{actor:'Aldric'}).error,/Bell Locks and defeat/);
 assert.deepEqual(g.partyQuestItems,[]);
 assert.equal(W.damageEnemy(g,keeper,40,{attackerId:'Aldric',isAttack:true}).defeated,true);
 g.tiles['0,0'].enemies=[];
 const award=rewards.awardTransition(g,proposed,{actor:'Aldric'});
 assert.deepEqual(award.receipt.questItems,['LT180']);
 assert.equal(proposed.campaign.c5HarborBellsSilenced,true);
 assert.equal(rewards.awardTransition(g,proposed,{actor:'Aldric'}).duplicate,true);
 const arranged=(game)=>Object.values(transition.cathedralSetup(game).quest.objectives).map(bell=>[bell.hp,bell.removedByLT180===true]);
 assert.deepEqual(arranged(g),[[0,true],[2,false]]);
 assert.deepEqual(arranged({...g,partyHeroes:['Aldric','Lyra']}),[[0,true],[2,false],[2,false]]);
 assert.deepEqual(arranged({...g,partyQuestItems:[{id:'LT180',qty:0}]}),[[2,false],[2,false]]);
 assert.deepEqual(arranged({...g,partyQuestItems:[],campaign:proposed.campaign}),[[2,false],[2,false]]);
 assert.deepEqual(g.partyQuestItems,['LT180']);
});

test('Q063 authenticates one Crownshard after both the Seals and Cinder Seer, and later shard records remain separate',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const {g,proposed}=attempt('Q063','WE021');
 g.roomAuthority3300={turnHero:'Aldric'};
 g.campaign.c56Quest={id:'Q063',resolved:false,counters:{},flags:{revealed:{L215:true}},
  objectives:{'L215#0':{loc:'L215',hp:0,max:2},'L215#1':{loc:'L215',hp:1,max:2}}};
 const seer={name:'Cinder Seer',enemyId:'E115',hp:15,max:30,armor:3,conditions:[]};
 g.tiles={'0,0':{id:'L215',name:'Tomb of Kings',revealed:true,edges:{},enemies:[seer]}};
 assert.match(rewards.awardTransition(g,proposed,{actor:'Aldric'}).error,/Solar Seals and defeat/);
 assert.equal(W.damageEnemy(g,seer,30,{attackerId:'Aldric',isAttack:true}).defeated,false);
 assert.equal(seer.hp,15);
 g.campaign.c56Quest.objectives['L215#1'].hp=0;
 assert.match(rewards.awardTransition(g,proposed,{actor:'Aldric'}).error,/Solar Seals and defeat/);
 assert.deepEqual(g.partyQuestItems,[]);
 assert.equal(W.damageEnemy(g,seer,30,{attackerId:'Aldric',isAttack:true}).defeated,true);
 g.tiles['0,0'].enemies=[];
 const earned=rewards.awardTransition(g,proposed,{actor:'Aldric'});
 assert.deepEqual(earned.receipt.questItems,['LT186']);
 assert.equal(proposed.campaign.c6FirstCrownshard,true);
 assert.deepEqual(g.partyQuestItems,['LT186']);
 assert.equal(rewards.awardTransition(g,proposed,{actor:'Aldric'}).duplicate,true);
 g.campaign=structuredClone({...proposed.campaign,questRewardReceipts33622:g.campaign.questRewardReceipts33622});
 for(const [id,field] of [['Q064','c6SecondCrownshard'],['Q066','c6ThirdCrownshard']]){
  Object.assign(g.campaign,{currentQuest:id,activeEvent:'WE022'});
  g.campaign.questStatus[id]='Available';
  const later=structuredClone(g),c=later.campaign;
  c.lastQuestOutcome={quest:id,outcome:'Completed',day:c.day};c.questStatus[id]='Completed';
  c.history.push({...c.lastQuestOutcome,event:c.activeEvent});c.day++;
  const settled=rewards.awardTransition(g,later,{actor:'Aldric'});
  assert.deepEqual(settled.receipt.questItems,[]);
  assert.equal(c[field],true);
  assert.deepEqual(g.partyQuestItems,['LT186']);
  g.campaign=structuredClone({...c,questRewardReceipts33622:g.campaign.questRewardReceipts33622});
 }
 const saved=structuredClone(g);
 delete saved.campaign.c6FirstCrownshard;delete saved.campaign.c6ThirdCrownshard;
 rewards.preserve(g,saved);
 assert.equal(saved.campaign.c6FirstCrownshard,true);
 assert.equal(saved.campaign.c6SecondCrownshard,true);
 assert.equal(saved.campaign.c6ThirdCrownshard,true);
 const merchant=require('../public/merchant-terrain-rules-33627.js');
 assert.equal(merchant.salePrice(merchant.definition('LT186','loot'),'LT186'),null);
 const downtime=require('../public/downtime-resource-rules-33622.js');
 saved.campaign.downtime=true;
 assert.match(downtime.validate(saved,{partyQuestItems:[]},'Aldric',{partyQuestItems:['LT186']}),/cannot alter partyQuestItems/);
});

test('LT139 adds one general Reputation on a qualifying Main Quest settlement and none on a non-Reputation quest', () => {
 for (const [owned, expected] of [[false, 1], [true, 2]]) {
  const {g, proposed} = attempt('Q001', 'WE001');
  proposed.campaign.q001 = {resolved: true, captainDefeated: true, rescued: 2, fires: 0};
  if (owned) g.inventory.Aldric.push({key: 'loot:LT139', kind: 'loot', id: 'LT139', qty: 1});
  const result = rewards.awardTransition(g, proposed, {actor: 'Aldric'});
  assert.equal(result.receipt?.reputation, expected, result.error);
  assert.equal(g.reputation, expected);
  assert.equal(rewards.awardTransition(g, proposed, {actor: 'Aldric'}).duplicate, true);
  assert.equal(g.reputation, expected);
 }
 const {g, proposed} = attempt('Q005', 'WE002');
 g.inventory.Aldric.push({key: 'loot:LT139', kind: 'loot', id: 'LT139', qty: 1});
 const result = rewards.awardTransition(g, proposed, {actor: 'Aldric'});
 assert.equal(result.receipt?.reputation, 0, result.error);
 assert.equal(g.reputation, 0);
});

test('LT139 grants at most one General Reputation for eligible Main Quest awards, including named factions',()=>{
 const crown={key:'loot:LT139',kind:'loot',id:'LT139',qty:1};
 for(const [quest,event,initial,expected,faction] of [
  ['Q018','WE006',0,1,{archiveSeven:1}],
  ['Q019','WE007',0,0,{}],
  ['Q020','WE007',0,0,{archiveSeven:1}],
  ['Q021','WE007',0,2,{}],
  ['Q021','WE007',5,6,{}],
 ]){
  const {g,proposed}=attempt(quest,event);g.reputation=initial;g.inventory.Aldric=[{...crown}];
  const result=rewards.awardTransition(g,proposed,{actor:'Aldric'});
  assert.equal(result.changed,true,result.error);
  assert.equal(g.reputation,expected,quest);
  assert.deepEqual(result.receipt.factionReputation,faction,quest);
  assert.equal(g.inventory.Aldric.filter(item=>item.id==='LT139').length,1);
  const settled=structuredClone(g);
  assert.equal(rewards.awardTransition(g,proposed,{actor:'Aldric'}).duplicate,true,quest);
  assert.deepEqual(g,settled,quest);
 }
 const unheld=attempt('Q021','WE007');unheld.g.lootDeck.push('LT139');
 assert.equal(rewards.awardTransition(unheld.g,unheld.proposed).receipt.reputation,1);
 assert.equal(rewards.forgottenKingCrownBonus(unheld.g,unheld.proposed,'Q021'),0);
});

test('LT166 requires actual Q024 Sovereign defeat after the Crown Wards, and records one ordinary-stock-free marker',()=>{
 const W=require('../public/enemy-world-v1074.js'),{g,proposed}=attempt('Q024','WE008');
 g.activeHero='Aldric';g.actions=3;g.roomAuthority3300={turnHero:'Aldric'};g.lootDeck.push('LT166');
 g.equipped={...g.equipped,Aldric:{Weapon:'EQ019'}};
 const ward={wardHp:1,wards:1,wardHealth:[0,1]};
 const sovereign={...W.C.get('E050'),enemyId:'E050',enemyUid1074:'authored-sovereign',hp:15};
 const veilspawn={...W.C.get('E045'),enemyId:'E045',enemyUid1074:'real-veilspawn',hp:5};
 g.campaign.genericQuest={id:'Q024',resolved:false,counters:ward,flags:{setup:true,sovereignSurge:true}};
 g.tiles={'0,0':{id:'L087',revealed:true,enemies:[sovereign]},
  '1,0':{id:'L086',revealed:true,enemies:[veilspawn]}};
 assert.match(rewards.awardTransition(g,proposed).error,/actual Veiled Sovereign/);
 assert.equal(W.damageEnemy(g,sovereign,99,{attackerId:'Aldric',isAttack:true}).damage,0);
 assert.equal(sovereign.hp,15);
 assert.match(W.q024DamageWard(g,'Aldric',{tileKey:'1,0'}).error,/Veiled Sanctum/);
 const result=W.q024DamageWard(g,'Aldric',{tileKey:'0,0'});
 assert.equal(result.cost,1);
 assert.equal(g.actions,2);
 assert.deepEqual(ward,{wardHp:0,wards:0,wardHealth:[0,0]});
 assert.equal(veilspawn.hp,2);
 assert.equal(W.S.has(veilspawn,'Bleeding'),false);
 assert.match(W.q024DamageWard(g,'Aldric',{tileKey:'0,0'}).error,/no remaining/);
 assert.equal(rewards.recognizedWardens(g),false);
 const forged=structuredClone(g);forged.tiles['0,0'].enemies=[];
 assert.match(rewards.awardTransition(forged,proposed).error,/actual Veiled Sovereign/);
 assert.match(W.q024ValidatePhase(g,forged),/living Veiled Sovereign/);
 const sovereignProof=g.campaign.genericQuest.flags.q024Sovereign1061;
 const claimedDefeat=structuredClone(forged);
 claimedDefeat.campaign.genericQuest.flags.q024SovereignDefeat1061={...sovereignProof,round:g.round};
 assert.equal(W.q024SovereignVictory(claimedDefeat),true);
 assert.match(W.q024ValidatePhase(g,claimedDefeat),/actual Veiled Sovereign defeat/);
 assert.equal(W.q024ValidatePhase(g,claimedDefeat,{uid:sovereignProof.uid,hpBefore:sovereign.hp}),null);
 // The real, already bound stage remains the same figure if a legal effect moves it.
 g.tiles['0,0'].enemies=[];
 g.tiles['1,0'].enemies.push(sovereign);
 const defeat=W.damageEnemy(g,sovereign,99,{attackerId:'Aldric',isAttack:true});
 assert.equal(defeat.defeated,true);
 assert.equal(W.q024SovereignVictory(g),true);
 assert.match(rewards.awardTransition(g,proposed).error,/Destroy or Seal/);
 const accepted=rewards.finishVeiledCrown(g,'Seal',{id:'sealed-crown',actor:'Aldric'});
 assert.ok(accepted.game,accepted.error);
 const committed=accepted.game;
 assert.deepEqual(accepted.receipt.questItems,['LT166']);
 assert.deepEqual(accepted.receipt.q024Wardens1061,{quest:'Q024',event:'WE008',instance:'loot-catalogue-quest',day:1,source:'sovereign-victory'});
 assert.deepEqual(committed.partyQuestItems,['LT166']);
 assert.deepEqual(committed.lootDeck,['LT031','LT034']);
 assert.deepEqual(committed.lootDiscard,[]);
 assert.deepEqual(committed.inventory.Aldric,[]);
 assert.deepEqual(committed.xp,{Aldric:300});
 assert.equal(committed.reputation,3);
 assert.equal(rewards.recognizedWardens(committed),true);
 assert.equal(rewards.finishVeiledCrown(committed,'Seal',{id:'sealed-crown',actor:'Aldric'}).duplicate,true);
 const stale=structuredClone(committed);
 stale.partyQuestItems=[];delete stale.campaign.q024Wardens1061;
 rewards.preserve(committed,stale);
 assert.deepEqual(stale.partyQuestItems,['LT166']);
 assert.equal(rewards.recognizedWardens(stale),true);
 const stocked=structuredClone(g);
 stocked.lootDeck.push({id:'LT165',qty:1});
 const destroyed=rewards.finishVeiledCrown(stocked,'Destroy',{id:'destroyed-crown',actor:'Aldric'});
 assert.deepEqual(destroyed.receipt.q024CrownFragment1061,{item:'LT165',status:'awarded',hero:'Aldric'});
 assert.deepEqual(destroyed.game.lootDeck,['LT031','LT034']);
 assert.deepEqual(destroyed.game.inventory.Aldric,[{key:'loot:LT165',id:'LT165',kind:'loot',qty:1}]);
 assert.equal(destroyed.game.campaign.c2CrownOutcome,'Destroy');
 const staleFragment=structuredClone(destroyed.game);
 staleFragment.campaign.c2CrownOutcome='Seal';staleFragment.lootDeck.push('LT165');staleFragment.inventory.Aldric=[];
 rewards.preserve(destroyed.game,staleFragment);
 assert.equal(staleFragment.campaign.c2CrownOutcome,'Destroy');
 assert.deepEqual(staleFragment.lootDeck,destroyed.game.lootDeck);
 assert.deepEqual(staleFragment.inventory,destroyed.game.inventory);
 const transferred=structuredClone(destroyed.game);
 transferred.inventory.Lyra=transferred.inventory.Aldric.splice(0,1);
 rewards.constrainCrownFragment(destroyed.game,transferred,{allowCarriedChanges:true});
 assert.equal(transferred.inventory.Aldric.length,0);
 assert.deepEqual(transferred.inventory.Lyra,destroyed.game.inventory.Aldric);
 transferred.inventory.Lyra[0].qty=2;
 rewards.constrainCrownFragment(destroyed.game,transferred,{allowCarriedChanges:true});
 assert.deepEqual(transferred.inventory.Aldric,destroyed.game.inventory.Aldric);
 assert.equal(transferred.inventory.Lyra.length,0);
 const blocked=structuredClone(stocked);blocked.lootDeck.at(-1).sealed=true;
 const unavailable=rewards.finishVeiledCrown(blocked,'Destroy',{id:'unavailable-crown',actor:'Aldric'});
 assert.equal(unavailable.receipt.q024CrownFragment1061.status,'unavailable');
 assert.deepEqual(unavailable.game.inventory.Aldric,[]);
});

test('LT166 reconciles trusted earlier Q024 history once and discards counterfeit stock from fresh snapshots',()=>{
 const {g,proposed}=attempt('Q024','WE008');
 g.lootDeck.push('LT166');
 g.inventory.Aldric=[{id:'LT166',kind:'loot',qty:1}];
 g.partyQuestItems=['LT166','LT166'];
 const untrusted=structuredClone(g);untrusted.campaign=structuredClone(proposed.campaign);
 rewards.preserveWardens(null,untrusted);
 assert.equal(rewards.restoreWardens(untrusted),false);
 assert.deepEqual(untrusted.lootDeck,['LT031','LT034']);
 assert.deepEqual(untrusted.partyQuestItems,[]);
 assert.deepEqual(untrusted.inventory.Aldric,[]);
 g.campaign=proposed.campaign;
 assert.equal(rewards.restoreWardens(g),true);
 assert.equal(rewards.recognizedWardens(g),true);
 assert.deepEqual(g.partyQuestItems,['LT166']);
 assert.deepEqual(g.inventory.Aldric,[]);
 assert.equal(g.campaign.q024Wardens1061.source,'prior-victory');
 const once=structuredClone(g);
 assert.equal(rewards.restoreWardens(g),true);
 assert.deepEqual(g,once);
});
