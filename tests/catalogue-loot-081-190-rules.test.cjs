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
 ['Q024', 'WE008', 'LT166'], ['Q026', 'WE009', 'LT167'], ['Q027', 'WE009', 'LT168'],
 ['Q029', 'WE010', 'LT169'], ['Q032', 'WE011', 'LT170'], ['Q033', 'WE011', 'LT171'],
 ['Q038', 'WE013', 'LT173'], ['Q039', 'WE013', 'LT174'], ['Q041', 'WE014', 'LT175'],
 ['Q044', 'WE015', 'LT176'], ['Q045', 'WE015', 'LT177'], ['Q050', 'WE017', 'LT179'],
 ['Q062', 'WE021', 'LT185'], ['Q063', 'WE021', 'LT186'], ['Q065', 'WE022', 'LT187'],
 ['Q068', 'WE023', 'LT188'], ['Q069', 'WE023', 'LT189'], ['Q072', 'WE024', 'LT190'],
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
