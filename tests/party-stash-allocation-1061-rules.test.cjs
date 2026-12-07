'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../public/party-stash-allocation-1061.js');
const S = require('../public/party-stash-rules-1061.js');
const D = require('../public/masterworks-downtime-rules-1061.js');
const M = require('../public/merchant-terrain-rules-33627.js');

const copy = (kind, id, qty = 1, metadata = {}) => ({key: `${kind}:${id}`, kind, id, qty, ...metadata});
const loot = (id, qty, metadata) => copy('loot', id, qty, metadata);
const gear = (id, metadata) => copy('equipment', id, 1, metadata);

function fixture(additional = []) {
 const game = {
  partyHeroes: ['Aldric', 'Lyra', 'Rowan'], hp: 9, actions: 2, gold: 55, round: 4,
  lyra: {hp: 0}, heroRuntimeStates: {Rowan: {hp: 7, actions: 1}},
  inventory: {Aldric: [loot('LT055', 9), loot('LT055', 10)], Lyra: [loot('LT055', 3), ...additional], Rowan: []},
  equipped: {Aldric: {Weapon: 'EQ003'}, Lyra: {Weapon: 'EQ037', Offhand: 'EQ037'}, Rowan: {}},
  partyQuestItems: ['LT118'], lootDeck: ['LT055'], equipmentDecks: {Common: ['EQ037']},
  campaign: {
   instanceId32537: 'STASH-TRANSFER', downtime: true, currentQuest: 'Q003', activeEvent: 'WE001', day: 4,
   history: [{event: 'WE001', quest: 'Q003', day: 3, outcome: 'Failed'}],
   lastQuestOutcome: {quest: 'Q003', day: 3, outcome: 'Failed'},
   heroFates: {Lyra: {status: 'Lost', deathReceiptId: 'lyra-freeze', quest: 'Q003', day: 3}},
  },
 };
 const recovered = S.recover(game, 'Lyra', {
  deathReceiptId: 'lyra-freeze', defeatResolved: true, definition: (kind, id) => M.definition(id, kind),
 });
 assert.equal(recovered.error, undefined);
 const token = D.token(game);
 const find = (id, hero = 'Aldric') => A.options(game, hero).find(row => row.itemId === id);
 const allocate = (row, quantity, hero = 'Aldric') => A.allocate(game, hero, {token, stashId: row.stashId, quantity});
 return {game, token, find, allocate};
}

test('partial allocation moves exact quantity, fills legal stacks, and leaves immutable death history and preparation alone', () => {
 const {game, token, find, allocate} = fixture();
 assert.ok(D.recordPreparation(game, 'Aldric', 'DT05', token, {sourceId: 'GS01'}).receipt);
 const original = structuredClone(game);
 const offer = find('LT055');
 assert.deepEqual([offer.quantity, offer.maxQuantity, offer.attached], [3, 3, false]);
 const result = allocate(offer, 2);
 assert.deepEqual(result, {stashId: offer.stashId, entryId: offer.entryId, itemId: 'LT055', kind: 'loot', quantity: 2, remaining: 1});
 assert.deepEqual(game.inventory.Aldric, [loot('LT055', 10), loot('LT055', 10), loot('LT055', 1)]);
 assert.deepEqual(game.campaign.partyStash1061.receipts, original.campaign.partyStash1061.receipts);
 assert.deepEqual(game.campaign[D.preparationKey], original.campaign[D.preparationKey]);
 assert.deepEqual(game.campaign.history, original.campaign.history);
 assert.deepEqual(game.campaign.heroFates, original.campaign.heroFates);
 assert.deepEqual(game.equipped, original.equipped);
 assert.deepEqual(game.lootDeck, original.lootDeck);
 assert.deepEqual(game.equipmentDecks, original.equipmentDecks);
 assert.deepEqual(game.partyQuestItems, original.partyQuestItems);
 assert.deepEqual([game.gold, game.actions, game.campaign.day], [original.gold, original.actions, original.campaign.day]);
 assert.deepEqual(game.inventory.Rowan, []);
 assert.equal(find('LT055').entryId, offer.entryId);
 assert.notEqual(find('LT055').stashId, offer.stashId);
});

test('a stale competing or replayed request cannot claim a partial stack after a reload', () => {
 const {game, token, find, allocate} = fixture();
 const first = find('LT055');
 const competing = find('LT055', 'Rowan');
 assert.equal(competing.stashId, first.stashId);
 assert.equal(allocate(first, 1).remaining, 2);
 const restored = JSON.parse(JSON.stringify(game));
 const before = structuredClone(restored);
 assert.match(A.allocate(restored, 'Rowan', {token, stashId: competing.stashId, quantity: 1}).error, /changed/);
 assert.match(A.allocate(restored, 'Aldric', {token, stashId: first.stashId, quantity: 1}).error, /changed/);
 assert.deepEqual(restored, before);
 const fresh = A.options(restored, 'Rowan').find(row => row.itemId === 'LT055');
 assert.equal(A.allocate(restored, 'Rowan', {token, stashId: fresh.stashId, quantity: 2}).remaining, 0);
 assert.deepEqual(restored.inventory.Rowan, [loot('LT055', 2)]);
 assert.equal(A.options(restored, 'Rowan').some(row => row.itemId === 'LT055'), false);
});

test('an equipment claim consumes the selected physical entry without changing equipment or the other copy', () => {
 const {game, allocate} = fixture();
 const [first, second] = A.options(game, 'Aldric').filter(row => row.itemId === 'EQ037');
 assert.notEqual(first.entryId, second.entryId);
 assert.match(allocate(second, 2).error, /changed/);
 assert.equal(allocate(second, 1).entryId, second.entryId);
 assert.ok(game.inventory.Aldric.some(row => row.id === 'EQ037'));
 assert.deepEqual(game.equipped.Aldric, {Weapon: 'EQ003'});
 assert.equal(A.options(game, 'Aldric').find(row => row.itemId === 'EQ037').entryId, first.entryId);
 assert.equal(game.campaign.partyStash1061.items.some(row => row.id === second.entryId), false);
 assert.equal(Object.values(game.campaign.partyStash1061.receipts)[0].recovered.some(row => row.id === second.entryId), true);
});

test('a recovered legacy aggregate splits into printed-size Loot stacks without changing the receipt', () => {
 const {game, find, allocate} = fixture([loot('LT001', '7')]);
 game.inventory.Aldric.push(loot('LT001', 2));
 const legacy = find('LT001');
 assert.deepEqual([legacy.quantity, legacy.maxQuantity], [7, 7]);
 assert.equal(allocate(legacy, 5).remaining, 2);
 assert.deepEqual(game.inventory.Aldric.filter(row => row.id === 'LT001'), [loot('LT001', 3), loot('LT001', 3), loot('LT001', 1)]);
 assert.equal(find('LT001').quantity, 2);
 assert.match(allocate(legacy, 1).error, /changed/);
 const death = Object.values(game.campaign.partyStash1061.receipts)[0];
 assert.equal(death.recovered.find(row => row.id === legacy.entryId).item.qty, 7);
});

test('a Unique item can change owner only as the sole copy in party ownership', () => {
 const {game, find, allocate} = fixture([gear('EQ076')]);
 const unique = find('EQ076');
 assert.equal(unique.maxQuantity, 1);
 game.equipped.Rowan.Weapon = 'EQ076';
 const before = structuredClone(game);
 assert.equal(find('EQ076').maxQuantity, 0);
 assert.match(allocate(unique, 1).error, /Unique/);
 assert.deepEqual(game, before);
 delete game.equipped.Rowan.Weapon;
 assert.equal(allocate(unique, 1).remaining, 0);
 assert.ok(game.inventory.Aldric.some(row => row.id === 'EQ076'));
});

test('bound copies are retained and unsupported attachments, reserved and unknown copies cannot be allocated', () => {
 const {game, find, allocate} = fixture([gear('EQ098', {attachment: {id: 'XR020'}, instanceId: 'pair-of-boots'}),
  loot('LT031', 1, {bound: true}), loot('LT032', 1)]);
 game.partyQuestItems.push('LT032');
 const entry = game.campaign.partyStash1061.items[0];
 game.campaign.partyStash1061.items.push({id: `${entry.id}-legacy`, item: loot('LT999', 1), origin: {area: 'inventory'}});
 assert.equal(find('LT031'), undefined);
 assert.deepEqual(game.inventory.Lyra, [loot('LT031', 1, {bound: true})]);
 const before = structuredClone(game);
 assert.equal(find('EQ098').attached, true);
 for (const id of ['EQ098', 'LT032', 'LT999']) {
  const row = find(id);
  assert.equal(row.maxQuantity, 0, id);
  assert.ok(allocate(row, 1).error, id);
 }
 assert.deepEqual(game, before);
});

test('bag access, actor, quantity, and Downtime receipt are enforced without spending', () => {
 const {game, token, find} = fixture();
 const command = {token, stashId: find('LT055').stashId, quantity: 1};
 const before = structuredClone(game);
 for (const hero of ['Lyra', 'ForeignHero']) assert.match(A.allocate(game, hero, command).error, /surviving/);
 for (const quantity of [0, -1, '1', 0.25, 4]) assert.match(A.allocate(game, 'Aldric', {...command, quantity}).error, /changed/);
 assert.match(A.allocate(game, 'Aldric', {...command, token: 'past'}).error, /Downtime has changed/);
 assert.deepEqual(game, before);
 game.campaign.downtime = false;
 assert.equal(A.options(game, 'Aldric').find(row => row.itemId === 'LT055').maxQuantity, 0);
 assert.match(A.allocate(game, 'Aldric', command).error, /during Campaign Downtime/);
 assert.deepEqual(game, {...before, campaign: {...before.campaign, downtime: false}});
});

test('Adventure Stash access follows open authored merchant and Scenario-authorized city services',()=>{
 const {game,token:downtimeToken}=fixture();
 Object.assign(game,{phase:'Hero Phase',hero:{x:1,y:0},tiles:{
  '0,0':{id:'L000',name:'Stonebrook',revealed:true,enemies:[]},
  '1,0':{id:'L047',name:'Merchant Caravan',revealed:true,enemies:[]},
 }});
 Object.assign(game.campaign,{downtime:false,currentQuest:'Q002',serviceAccess:{}});
 Object.assign(game.heroRuntimeStates.Rowan,{x:0,y:0});
 assert.equal(A.accessError(game,'Aldric'),null);
 assert.match(A.accessError(game,'Rowan'),/open merchant or city service/);
 assert.equal(A.adventureService(game,'Aldric').name,'Merchant Caravan');
 const token=A.token(game,'Aldric');
 assert.notEqual(token,downtimeToken);
 const row=A.options(game,'Aldric').find(item=>item.itemId==='LT055');
 assert.match(A.allocate(game,'Aldric',{token:downtimeToken,stashId:row.stashId,quantity:1}).error,/service has changed/);
 const before=structuredClone(game);
 assert.equal(A.allocate(game,'Aldric',{token,stashId:row.stashId,quantity:1}).remaining,2);
 assert.deepEqual([game.gold,game.actions,game.campaign.day], [before.gold,before.actions,before.campaign.day]);
 assert.deepEqual(game.campaign.partyStash1061.receipts,before.campaign.partyStash1061.receipts);
 for(const modify of [
  state=>{state.tiles['1,0'].enemies=[{hp:1}];},
  state=>{state.tiles['1,0'].destroyed=true;},
  state=>{state.tiles['1,0'].revealed=false;},
  state=>{state.tiles['1,0'].tradingPermitted=false;},
  state=>{state.campaign.serviceAccess.L047=false;},
  state=>{state.campaign.tradeDisabled=true;},
  state=>{state.phase='World Phase';},
 ]){
  const closed=structuredClone(game);modify(closed);
  assert.equal(A.token(closed,'Aldric'),null);
  assert.match(A.accessError(closed,'Aldric'),/open merchant or city service/);
 }
 for(const id of ['L051','L088','L125','L162','L199','L065','L131','L167','L201','L006']){
  const city=structuredClone(game);
  city.tiles['1,0'].id=id;
  assert.equal(A.token(city,'Aldric'),null,id);
  city.campaign.serviceAccess[id]=true;
  if(id==='L006')assert.equal(A.token(city,'Aldric'),null,id);
  else assert.equal(A.accessError(city,'Aldric'),null,id);
 }
 for(const [id,quest] of [['L065','Q014'],['L131','Q046'],['L167','Q049'],['L167','Q058'],['L201','Q070']]){
  const market=structuredClone(game);
  market.tiles['1,0'].id=id;market.campaign.currentQuest=quest;
  assert.equal(A.accessError(market,'Aldric'),null,quest);
  market.campaign.serviceAccess[id]=false;
  assert.match(A.accessError(market,'Aldric'),/open merchant or city service/,quest);
 }
 const crisis=structuredClone(game);
 crisis.tiles['1,0'].id='L065';crisis.campaign.currentQuest='Q022';
 assert.match(A.accessError(crisis,'Aldric'),/open merchant or city service/);
 crisis.campaign.genericQuest={id:'Q022',flags:{saved:{L065:true}}};
 assert.equal(A.accessError(crisis,'Aldric'),null);
 const moved=structuredClone(game);
 moved.tiles['2,0']={...moved.tiles['1,0']};moved.hero.x=2;
 assert.notEqual(A.token(moved,'Aldric'),token);
 assert.match(A.allocate(moved,'Aldric',{token,stashId:row.stashId,quantity:1}).error,/service has changed/);
});

test('only an open full-trade Encounter offer provides Adventure Stash access in an ordinary Road',()=>{
 const {game}=fixture();
 Object.assign(game,{phase:'Hero Phase',hero:{x:1,y:0},tiles:{'1,0':{id:'L001',name:'Forest Path',revealed:true,enemies:[]}}});
 Object.assign(game.campaign,{downtime:false,currentQuest:'Q002'});
 for(const [sourceCard,severity,onePurchase,permitted] of [
  ['EN029',1,false,true],['EN029',7,false,true],['EN011',4,false,true],['EN011',6,true,false],
  ['EN038',3,false,true],['EN038',1,false,false],['SD080',1,true,false],
 ]){
  game.activeMerchant={sourceCard,severity,locationKey:'1,0',rarities:['Common'],onePurchase,closed:false};
  assert.equal(A.adventureService(game,'Aldric')?.source??null,permitted?sourceCard:null);
  game.activeMerchant.closed=true;
  assert.equal(A.token(game,'Aldric'),null);
 }
});
