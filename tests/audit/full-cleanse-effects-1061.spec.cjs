const {test, expect} = require('@playwright/test');

async function openGame(page, choice = '2') {
 page.on('dialog', dialog => {
  const answer = Array.isArray(choice) ? choice.shift() : choice;
  return dialog.type() === 'prompt' && answer != null ? dialog.accept(answer) : dialog.dismiss();
 });
 await page.goto('/', {waitUntil: 'domcontentloaded'});
 await page.waitForFunction(() => window.ascMechanics33621 && window.ascStatus33627?.ready()
  && window.ascEquipmentLootParity33612);
}

async function cleansePicker(page,id){
 const name=await page.evaluate(id=>lootById(id).name,id);
 return page.getByRole('dialog',{name,exact:true});
}
async function chooseCleanseHero(page,id,hero){
 const picker=await cleansePicker(page,id);
 const name=await page.evaluate(hero=>heroDisplayName(hero),hero);
 await picker.getByRole('button',{name,exact:true}).click();
}

test('LT004 can spend exactly one copy from a legacy numeric quantity', async ({page}) => {
 await openGame(page);
 const result = await page.evaluate(async () => {
  init('Q003', ['Rowan', 'Lyra']);
  lobbySetMultiplayerControls('local', 'LEGACY-CLEANSE', 'Rowan');
  lobbyClose();
  g.activeHero = 'Rowan';
  const actor = ascStatusRules33627.body(g, 'Rowan');
  actor.actions = 2;
  g.lyra.conditions = ['Bleeding'];
  g.inventory.Rowan = [{key:'loot:LT004',kind:'loot',id:'LT004',qty:'2'}];
  await useConsumable('Rowan', 'loot:LT004');
  return {actions:actor.actions, quantity:g.inventory.Rowan[0].qty, bleeding:heroHasCondition('Lyra','Bleeding'), discard:g.lootDiscard};
 });
 expect(result).toEqual({actions:1, quantity:1, bleeding:false, discard:['LT004']});
});

for (const [id, condition] of [
 ['LT004', 'Bleeding'], ['LT005', 'Poisoned'], ['LT006', 'Burning'], ['LT008', 'Stunned'], ['LT014', 'Poisoned'],
]) {
 test(`${id} preserves Master Engineer on refusal and cancellation, then spends it once`, async ({page}) => {
  await openGame(page);
  const resolution = page.evaluate(async ({id, condition}) => {
   init('Q003', ['Rowan', 'Lyra', 'Elara']);
   lobbySetMultiplayerControls('local', 'FULL-CLEANSE-WAIVER', 'Rowan');
   lobbyClose();
   g.activeHero = 'Rowan';
   const rules = ascStatusRules33627;
   const actor = rules.body(g, 'Rowan'), first = rules.body(g, 'Lyra'), second = rules.body(g, 'Elara');
   actor.actions = 2;
   actor.freeConsumable32526 = true;
   const key = 'loot:' + id;
   g.inventory.Rowan = [{key, kind: 'loot', id, qty: 2}];
   g.lootDiscard = ['LT015'];
   const read = () => ({actions: actor.actions, waiver: actor.freeConsumable32526, quantity: g.inventory.Rowan[0].qty,
    first: rules.has(first, condition), second: rules.has(second, condition), burning: rules.has(first, 'Burning'),
    discard: [...g.lootDiscard]});
   const before = read();
   await useConsumable('Rowan', key);
   const refused = read();
   first.conditions = id === 'LT014' ? [condition, 'Burning'] : [condition];
   if (id !== 'LT014') second.conditions = [condition];
   const afflicted = read();
   await useConsumable('Rowan', key);
   const cancelled = read();
   await useConsumable('Rowan', key);
   const used = read();
   return {before, refused, afflicted, cancelled, used};
  }, {id, condition});
  const picker=await cleansePicker(page,id);
  await picker.getByRole('button',{name:'Keep item',exact:true}).click();
  if(id==='LT014')await picker.getByRole('button',{name:condition,exact:true}).click();
  else await chooseCleanseHero(page,id,'Lyra');
  const result=await resolution;
  expect(result.before).toEqual({actions: 2, waiver: true, quantity: 2, first: false, second: false, burning: false, discard: ['LT015']});
  expect(result.refused).toEqual(result.before);
  expect(result.cancelled).toEqual(result.afflicted);
  expect(result.used).toEqual({...result.afflicted, first: false, waiver: false, quantity: 1,
   burning: id === 'LT014', discard: ['LT015', id]});
 });
}

for (const [id, condition] of [
 ['LT004', 'Bleeding'], ['LT005', 'Poisoned'], ['LT006', 'Burning'], ['LT008', 'Stunned'],
]) {
 test(`${id} clears only the selected co-located Hero's printed Condition`, async ({page}) => {
  await openGame(page);
  const resolution = page.evaluate(async ({id, condition}) => {
   const heroes = ['Rowan', 'Lyra', 'Elara', 'Seraphine'];
   init('Q003', heroes);
   lobbySetMultiplayerControls('local', 'FULL-CLEANSE-TARGET', 'Rowan');
   lobbyClose();
   g.activeHero = 'Rowan';
   const rules = ascStatusRules33627;
   const [actor, first, selected, far] = heroes.map(hero => rules.body(g, hero));
   for (const body of [first, selected, far]) {
    body.hp = 4;
    body.conditions = [condition, 'Weakened'];
   }
   actor.hp = 4;
   actor.actions = 3;
   g.tiles['1,0'] = {...structuredClone(g.tiles['0,0']), id: 'L001', enemies: []};
   far.x = 1;
   const key = 'loot:' + id;
   g.inventory.Rowan = [{key, kind: 'loot', id, qty: 2}];
   const read = () => ({
    actions: actor.actions,
    quantity: g.inventory.Rowan[0].qty,
    discard: [...g.lootDiscard],
    heroes: [actor, first, selected, far].map(body => ({
     hp: body.hp, printed: rules.has(body, condition), other: rules.has(body, 'Weakened'),
    })),
   });
   const before = read();
   await useConsumable('Rowan', key);
   const after = read();
   first.x = 1;
   await useConsumable('Rowan', key);
   return {before, after, denied: read()};
  }, {id, condition});
  const picker=await cleansePicker(page,id),far=await page.evaluate(()=>heroDisplayName('Seraphine'));
  await expect(picker).toContainText('Choose a Hero at this Location.');
  await expect(picker.getByRole('button',{name:far,exact:true})).toHaveCount(0);
  await chooseCleanseHero(page,id,'Elara');
  const result=await resolution;
  const afflicted = {hp: 4, printed: true, other: true};
  const healthy = {hp: 4, printed: false, other: false};
  expect(result.before).toEqual({actions: 3, quantity: 2, discard: [], heroes: [healthy, afflicted, afflicted, afflicted]});
  expect(result.after).toEqual({actions: 2, quantity: 1,
   discard: [id], heroes: [healthy, afflicted, {...afflicted, printed: false}, afflicted]});
  expect(result.denied).toEqual(result.after);
 });
}

for (const condition of ['Poisoned', 'Burning']) {
 test(`LT014 removes the chosen ${condition} without clearing the other Condition`, async ({page}) => {
  await openGame(page);
  const resolution = page.evaluate(async condition => {
   init('Q003', ['Rowan', 'Lyra', 'Elara']);
   lobbySetMultiplayerControls('local', 'FULL-ANTITOXIN-CHOICE', 'Rowan');
   lobbyClose();
   g.activeHero = 'Rowan';
   const rules = ascStatusRules33627;
   const actor = rules.body(g, 'Rowan'), selected = rules.body(g, 'Lyra'), far = rules.body(g, 'Elara');
   const conditions = ['Poisoned', 'Burning', 'Weakened'];
   selected.conditions = [...conditions];
   far.conditions = [...conditions];
   actor.actions = 3;
   far.x = 1;
   g.tiles['1,0'] = {...structuredClone(g.tiles['0,0']), id: 'L001', enemies: []};
   const key = 'loot:LT014';
   g.inventory.Rowan = [{key, kind: 'loot', id: 'LT014', qty: 2}];
   const read = () => ({actions: actor.actions, quantity: g.inventory.Rowan[0].qty, discard: [...g.lootDiscard],
    selected: conditions.filter(name => rules.has(selected, name)),
    far: conditions.filter(name => rules.has(far, name)),
   });
   const before = read();
   await useConsumable('Rowan', key);
   const after = read();
   selected.x = 1;
   await useConsumable('Rowan', key);
   return {before, after, denied: read()};
  }, condition);
  const picker=await cleansePicker(page,'LT014');
  await expect(picker.getByRole('button',{name:'Poisoned',exact:true})).toBeVisible();
  await expect(picker.getByRole('button',{name:'Burning',exact:true})).toBeVisible();
  await picker.getByRole('button',{name:condition,exact:true}).click();
  const result=await resolution;
  expect(result.before).toEqual({actions: 3, quantity: 2, selected: ['Poisoned', 'Burning', 'Weakened'],
   far: ['Poisoned', 'Burning', 'Weakened'], discard: []});
  expect(result.after).toEqual({...result.before, actions: 2, quantity: 1,
   selected: result.before.selected.filter(name => name !== condition), discard: ['LT014']});
  expect(result.denied).toEqual(result.after);
 });
}

test('LT013 heals one Health and clears only the acting Hero’s Bleeding, including at maximum Health', async ({page}) => {
 await openGame(page);
 const result = await page.evaluate(async () => {
  init('Q003', ['Rowan', 'Lyra']);
  lobbySetMultiplayerControls('local', 'FULL-HERBAL-POULTICE', 'Rowan');
  lobbyClose();
  g.activeHero = 'Rowan';
  const rules = ascStatusRules33627;
  const actor = rules.body(g, 'Rowan'), ally = rules.body(g, 'Lyra');
  const maximum = heroMaxHp('Rowan');
  actor.hp = maximum - 2;
  actor.actions = 3;
  actor.conditions = ['Bleeding', 'Weakened'];
  ally.hp = 4;
  ally.conditions = ['Bleeding'];
  const key = 'loot:LT013';
  g.inventory.Rowan = [{key, kind: 'loot', id: 'LT013', qty: 3}];
  const read = () => ({hp: actor.hp, actorBleeding: rules.has(actor, 'Bleeding'),
   actorWeakened: rules.has(actor, 'Weakened'), allyHp: ally.hp, allyBleeding: rules.has(ally, 'Bleeding'),
   actions: actor.actions, quantity: g.inventory.Rowan[0]?.qty ?? 0, discard: [...g.lootDiscard]});
  const before = read();
  await useConsumable('Rowan', key);
  const recovered = read();
  actor.hp = maximum;
  actor.conditions = ['Bleeding', 'Weakened'];
  await useConsumable('Rowan', key);
  const capped = read();
  actor.freeConsumable32526 = true;
  actor.hp = maximum - 2;
  actor.conditions = ['Bleeding', 'Weakened'];
  await useConsumable('Rowan', key);
  return {maximum, before, recovered, capped, waived: actor.freeConsumable32526, afterWaiver: read()};
 });
 expect(result.before).toEqual({hp: result.maximum - 2, actorBleeding: true, actorWeakened: true,
  allyHp: 4, allyBleeding: true, actions: 3, quantity: 3, discard: []});
 expect(result.recovered).toEqual({...result.before, hp: result.maximum - 1, actorBleeding: false,
  actions: 2, quantity: 2, discard: ['LT013']});
 expect(result.capped).toEqual({...result.recovered, hp: result.maximum, actions: 1, quantity: 1, discard: ['LT013', 'LT013']});
 expect(result.waived).toBe(false);
 expect(result.afterWaiver).toEqual({...result.capped, hp: result.maximum - 1, quantity: 0, discard: ['LT013', 'LT013', 'LT013']});
});

for (const [id, condition] of [['LT004', 'Bleeding'], ['LT013', 'Bleeding'], ['LT014', 'Burning'], ['LT030', 'Burning']]) {
 test(`${id} final-Action use persists Health, Condition and Inventory on both game clients`, async ({browser}) => {
  test.setTimeout(90000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const [actor, peer] = await Promise.all(contexts.map(context => context.newPage()));
  const code = `CLEANSE-${id}-${Date.now()}`;
  try {
   await Promise.all([openGame(actor), openGame(peer)]);
   await actor.evaluate(({code, id, condition}) => {
    const initialize = init;
    init = function() {
     const result = initialize.apply(this, arguments);
     g.tiles['0,0'].enemies = [];
     g.inventory.Aldric = [{key: 'loot:' + id, kind: 'loot', id, qty: id === 'LT030' ? 1 : 2}];
     g.hp = heroMaxHp('Aldric') - 4;
     g.lyra.hp = heroMaxHp('Lyra') - 2;
     (id === 'LT013' ? g : g.lyra).conditions = id === 'LT030' ? [condition, 'Bleeding', 'Guarded'] :
      id === 'LT014' ? [condition, 'Poisoned'] : [condition];
     return result;
    };
    init('Q003', ['Aldric', 'Lyra']);
    lobbySetMultiplayerControls('remote', code, 'Aldric');
    mpFreshNewGame32529 = true;
    mpConnect();
   }, {code, id, condition});
   await actor.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
   await peer.evaluate(code => {lobbySetMultiplayerControls('remote', code, 'Lyra');mpConnect();}, code);
   await peer.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
   for (const page of [actor, peer]) await page.evaluate(() => mpSend('LOBBY_READY', {ready: true}));
   await expect.poll(() => actor.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length))
    .toBe(2);
   await actor.evaluate(() => partyStart32716());
   for (const page of [actor, peer]) {
    await page.waitForFunction(() => document.body.dataset.ascAdventureActive === '1'
     && ascRoomTurn33618.state()?.phase === 'Hero Phase');
   }
   await actor.evaluate(() => ascRoomTurn33618.claim());
   await actor.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric');
   await actor.evaluate(() => mpSend('TURN_COMMAND', {id: 'spend-two-fixture-actions', op: 'ADJUST_ACTIONS',
    hero: 'Aldric', round: g.round, delta: -2}));
   const read = page => page.evaluate(({id, condition}) => ({
    actions: ascRoomTurn33618.state()?.actions.Aldric,
    quantity: countInventoryItem('Aldric', id),
    affected: ascStatusRules33627.has(id === 'LT013' ? g : g.lyra, condition),
    actorHp: g.hp,
    peerHp: g.lyra.hp,
    discard: [...g.lootDiscard],
    ...(id === 'LT014' ? {peerPoisoned:ascStatusRules33627.has(g.lyra,'Poisoned')} : {}),
    ...(id === 'LT030' ? {
     peerBleeding: ascStatusRules33627.has(g.lyra, 'Bleeding'), peerGuarded: ascStatusRules33627.has(g.lyra, 'Guarded')} : {}),
   }), {id, condition});
   await expect.poll(async () => (await read(actor)).actions).toBe(1);
   const before = await read(actor);
   expect(before).toMatchObject({actions: 1, quantity: id === 'LT030' ? 1 : 2, affected: true});
   await expect.poll(() => read(peer)).toEqual(before);
   if(id==='LT014'){
    await actor.locator('#inventoryBtn').click();
    await actor.locator('#invTabInventory').click();
    const item=actor.locator('#materialsList .invCard').filter({hasText:'Purifying Herbs'});
    await item.getByRole('button',{name:'Use',exact:true}).click();
    const picker=await cleansePicker(actor,id);
    await expect(picker.getByRole('button',{name:'Poisoned',exact:true})).toBeVisible();
    await expect(await cleansePicker(peer,id)).toHaveCount(0);
    expect(await read(actor)).toEqual(before);
    expect(await read(peer)).toEqual(before);
    await picker.getByRole('button',{name:condition,exact:true}).click();
   }else if(id==='LT030'){
    await actor.locator('#inventoryBtn').click();
    await actor.locator('#invTabInventory').click();
    const item=actor.locator('#materialsList .invCard').filter({hasText:'Phoenix Ash'});
    await item.getByRole('button',{name:'Use',exact:true}).click();
    const picker=actor.getByRole('dialog',{name:'Phoenix Ash',exact:true});
    await expect(picker.getByRole('button',{name:/^Lyra\b/})).toBeVisible();
    await expect(peer.getByRole('dialog',{name:'Phoenix Ash',exact:true})).toHaveCount(0);
    expect(await read(actor)).toEqual(before);
    expect(await read(peer)).toEqual(before);
    await picker.getByRole('button',{name:/^Lyra\b/}).click();
   }else await actor.evaluate(id => useConsumable('Aldric', 'loot:' + id), id);
   const after = {...before, actions: 0, quantity: before.quantity - 1, affected: false,
    actorHp: before.actorHp + Number(id === 'LT013'),
    discard: [...before.discard, id],
    ...(id === 'LT030' ? {peerHp: before.peerHp + 2, peerBleeding: false, peerGuarded: true} : {})};
   await expect.poll(() => read(peer)).toEqual(after);
   expect(await read(actor)).toEqual(after);
   await actor.evaluate(id => useConsumable('Aldric', 'loot:' + id), id);
   expect(await read(actor)).toEqual(after);
   expect(await read(peer)).toEqual(after);
  } finally {
   await Promise.race([
    Promise.allSettled(contexts.map(context => context.close())),
    new Promise(resolve => setTimeout(resolve, 1000)),
   ]);
  }
 });
}
