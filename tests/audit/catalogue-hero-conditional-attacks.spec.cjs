const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

async function open(page, answer = '1') {
  const prompts = [];
  page.on('dialog', async dialog => {
    prompts.push(dialog.message());
    if (dialog.type() === 'prompt' && answer !== null) await dialog.accept(answer);
    else await dialog.dismiss();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascHeroCardParity33611 && window.ascHealingSummons33627);
  return prompts;
}

async function playAgainst(page, setup) {
  return page.evaluate(async ({ hero, cardId, distance, originTraits = [], destinationTraits = [], enemyTraits = [] }) => {
    init('Q003', [hero]);
    lobbyClose();
    g.activeHero = hero;
    g.round = 2;
    g.phase = 'Hero Phase';
    g.levels[hero] = 1;
    g.xp[hero] = 0;
    g.equipped[hero] = { Weapon: null, Armor: null, Shield: null, Offhand: null, Accessory: [] };
    const body = runtimeHeroState(hero);
    const card = HERO_RUNTIME_CARDS[hero].find(candidate => candidate.id === cardId);
    Object.assign(body, { x: 0, y: 0, actions: 3, conditions: [], discard: [], hand: [{ ...card, uid: 'catalogue-played' }] });
    const tiles = {};
    for (let x = 0; x <= distance; x++) {
      tiles[`${x},0`] = {
        ...structuredClone(g.tiles['0,0']), name: `Test Location ${x}`,
        traits: x === 0 ? originTraits : x === distance ? destinationTraits : [],
        special: 'None.', ongoing: 'None.', enemies: [], edges: { N: false, S: false, E: true, W: true },
      };
      delete tiles[`${x},0`].arcaneUntilRound;
      delete tiles[`${x},0`].arcaneSources32521;
    }
    g.tiles = tiles;
    g.arcaneWard3259 = null;
    const target = { id: 'E001', name: 'Test target', hp: 30, max: 30, armor: 0, attack: 0, conditions: [], traits: enemyTraits };
    tiles[`${distance},0`].enemies.push(target);
    const base = extraAttack(hero);
    render();
    await playExtraCard(body.hand[0]);
    return {
      base, damage: 30 - target.hp, actions: body.actions,
      hand: body.hand.map(entry => entry.uid), discard: body.discard.map(entry => entry.uid),
    };
  }, setup);
}

for (const { distance, arcane, bonus } of [
  { distance: 0, arcane: false, bonus: 0 },
  { distance: 1, arcane: true, bonus: 1 },
]) {
  test(`H004-001 Arcane Bolt attacks at ${distance} connections for the exact ${arcane ? 'Arcane bonus' : 'ordinary damage'}`, async ({ page }) => {
    await open(page);
    const result = await playAgainst(page, {
      hero: 'Vaelis', cardId: 'H004-001', distance, originTraits: arcane ? ['Arcane'] : [],
    });
    expect(result.base).toBeGreaterThan(0);
    expect(result).toEqual({ base: result.base, damage: result.base + bonus, actions: 2, hand: [], discard: ['catalogue-played'] });
  });
}

test('H004-001 Arcane Bolt cannot spend the card or Action with a target two connections away', async ({ page }) => {
  await open(page);
  const result = await playAgainst(page, { hero: 'Vaelis', cardId: 'H004-001', distance: 2, originTraits: ['Arcane'] });
  expect(result).toEqual({ base: result.base, damage: 0, actions: 3, hand: ['catalogue-played'], discard: [] });
});

test("H004-001 Arcane Bolt does not gain a bonus from the target's Arcane Location", async ({ page }) => {
  await open(page);
  const result = await playAgainst(page, {
    hero: 'Vaelis', cardId: 'H004-001', distance: 1, destinationTraits: ['Arcane'],
  });
  expect(result).toEqual({ base: result.base, damage: result.base, actions: 2, hand: [], discard: ['catalogue-played'] });
});

for (const { enemyTraits, bonus } of [
  { enemyTraits: [], bonus: 0 },
  { enemyTraits: ['Undead'], bonus: 1 },
  { enemyTraits: ['Cursed'], bonus: 1 },
  { enemyTraits: ['Undead', 'Cursed'], bonus: 1 },
]) {
  test(`H003-001 Radiant Strike deals the printed damage against ${enemyTraits.join(' and ') || 'an ordinary Enemy'}`, async ({ page }) => {
    await open(page);
    const result = await playAgainst(page, { hero: 'Elara', cardId: 'H003-001', distance: 0, enemyTraits });
    expect(result.base).toBeGreaterThan(0);
    expect(result).toEqual({ base: result.base, damage: result.base + bonus, actions: 2, hand: [], discard: ['catalogue-played'] });
  });
}

test('H003-001 Radiant Strike cannot spend against an Undead target in a connected Location', async ({ page }) => {
  await open(page);
  const result = await playAgainst(page, { hero: 'Elara', cardId: 'H003-001', distance: 1, enemyTraits: ['Undead'] });
  expect(result).toEqual({ base: result.base, damage: 0, actions: 3, hand: ['catalogue-played'], discard: [] });
});

function prepareHuntersShot({ markedIndex, distance = 0, protectedTarget = false, omitFirst = false, openingHand = false }) {
  const origin = g.tiles['0,0'];
  Object.assign(origin, { special: 'None.', traits: [], ongoing: 'None.', enemies: [],
    edges: { N: false, S: false, E: true, W: true }, visited: true, enc: false });
  for (let x = 1; x <= distance; x++) {
    g.tiles[`${x},0`] = { ...structuredClone(origin), id: `L00${x}`, name: `Hunter path ${x}` };
  }
  const body = runtimeHeroState('Rowan');
  const card = HERO_RUNTIME_CARDS.Rowan.find(card => card.id === 'H005-001');
  const draw = HERO_RUNTIME_CARDS.Rowan.find(card => card.id === 'H005-002');
  Object.assign(body, { actions: 3, x: 0, y: 0, conditions: [], discard: [],
    hand: [{ ...card, uid: 'tested-shot' }], deck: [{ ...draw, uid: 'expected-draw' }] });
  if (openingHand) {
    const otherCards = HERO_RUNTIME_CARDS.Rowan.filter(candidate => candidate.id !== card.id).slice(0, 4);
    body.hand.push(...otherCards.map((candidate, index) => ({ ...candidate, uid: `room-opening-${index + 1}` })));
    // The room draws two cards when Rowan claims the turn.
    body.deck.unshift({ ...draw, uid: 'room-turn-draw-1' }, { ...otherCards[1], uid: 'room-turn-draw-2' });
  }
  g.equipped.Rowan = { Weapon: null, Armor: null, Shield: null, Offhand: null, Accessory: [] };
  for (const [index, name] of ['First Enemy', 'Selected Enemy'].entries()) {
    if (!index && omitFirst) continue;
    const enemy = encounterEnemy320('E001');
    Object.assign(enemy, { name, hp: 20, max: 20, armor: index && protectedTarget ? extraAttack('Rowan') - 1 : 0,
      conditions: index === markedIndex ? ['Marked'] : [] });
    if (index && protectedTarget) enemy.conditions.push('Protected');
    (index ? g.tiles[`${distance},0`] : origin).enemies.push(enemy);
  }
  render();
}

function readHuntersShot() {
  const body = runtimeHeroState('Rowan');
  const enemies = Object.values(g.tiles).flatMap(tile => tile.enemies || []);
  return { hp: ['First Enemy', 'Selected Enemy'].map(name => enemies.find(enemy => enemy.name === name)?.hp),
    targetProtected: Boolean(enemies.find(enemy => enemy.name === 'Selected Enemy')?.conditions?.includes('Protected')),
    actions: body.actions, hand: body.hand.map(card => card.uid), discard: body.discard.map(card => card.uid) };
}

const inspectHuntersShot = page => page.evaluate(readHuntersShot);
const playHuntersShot = page => page.evaluate(async () => {
  const selected = runtimeHeroState('Rowan').hand.find(card => card.uid === 'tested-shot');
  if (selected) await playExtraCard(selected);
});

for (const setup of [
  { markedIndex: 0, distance: 3 },
  { markedIndex: 1, distance: 3 },
  { markedIndex: 1, distance: 3, protectedTarget: true },
]) {
  test(`H005-001 Hunter's Shot draws only for the selected Enemy (Marked index ${setup.markedIndex}${setup.protectedTarget ? ', Protected' : ''})`, async ({ page }) => {
    const prompts = await open(page, '2');
    await page.evaluate(({ setup, source }) => {
      init('Q003', ['Rowan']);
      lobbyClose();
      g.round = 2;
      (0, eval)(`(${source})`)(setup);
    }, { setup, source: prepareHuntersShot.toString() });
    await playHuntersShot(page);
    const actual = await inspectHuntersShot(page);
    expect(prompts.join('\n')).toContain('Selected Enemy');
    expect(actual.hp[0]).toBe(20);
    if (setup.protectedTarget) expect(actual.hp[1]).toBe(20);
    else expect(actual.hp[1]).toBeLessThan(20);
    expect(actual.targetProtected).toBe(false);
    expect(actual.actions).toBe(2);
    expect(actual.hand).toEqual(setup.markedIndex ? ['expected-draw'] : []);
    expect(actual.discard).toEqual(['tested-shot']);
  });
}

for (const scenario of [
  { name: 'an Enemy four connections away', distance: 4, omitFirst: true, answer: '2' },
  { name: 'a canceled choice', distance: 3, omitFirst: false, answer: null },
]) {
  test(`H005-001 Hunter's Shot preserves card zones and Actions after ${scenario.name}`, async ({ page }) => {
    await open(page, scenario.answer);
    await page.evaluate(({ setup, source }) => {
      init('Q003', ['Rowan']);
      lobbyClose();
      g.round = 2;
      (0, eval)(`(${source})`)(setup);
    }, { setup: { ...scenario, markedIndex: 1 }, source: prepareHuntersShot.toString() });
    const before = await inspectHuntersShot(page);
    await playHuntersShot(page);
    expect(await inspectHuntersShot(page)).toEqual(before);
    expect(before).toMatchObject({ actions: 3, hand: ['tested-shot'], discard: [] });
  });
}

test("H005-001 Hunter's Shot shares the exact selected-target draw across two room clients", async ({ browser }) => {
  test.setTimeout(90000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const [actor, peer] = await Promise.all(contexts.map(context => context.newPage()));
  const room = `HUNTERSHOT${randomUUID()}`;
  try {
    const [prompts] = await Promise.all([open(actor, '2'), open(peer)]);
    await actor.evaluate(({ room, source }) => {
      const prior = init;
      init = function () {
        const result = prior.apply(this, arguments);
        (0, eval)(`(${source})`)({ markedIndex: 1, openingHand: true });
        return result;
      };
      init('Q003', ['Rowan']);
      lobbySetMultiplayerControls('remote', room, 'Rowan');
      mpFreshNewGame32529 = true;
      mpConnect();
    }, { room, source: prepareHuntersShot.toString() });
    await actor.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    await peer.evaluate(room => {
      lobbySetMultiplayerControls('remote', room, 'Aldric');
      mpConnect();
    }, room);
    await peer.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    for (const page of [actor, peer]) await page.evaluate(() => mpSend('LOBBY_READY', { ready: true }));
    await expect.poll(() => actor.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length)).toBe(2);
    await actor.evaluate(() => partyStart32716());
    await actor.waitForFunction(() => document.body.dataset.ascAdventureActive === '1');
    await actor.evaluate(() => ascRoomTurn33618.claim());
    await actor.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Rowan');
    const before = await inspectHuntersShot(actor);
    const opening = ['room-opening-1', 'room-opening-2', 'room-opening-3', 'room-opening-4', 'room-turn-draw-1', 'room-turn-draw-2'];
    expect(before).toEqual({ hp: [20, 20], targetProtected: false, actions: 3, hand: ['tested-shot', ...opening], discard: [] });
    await playHuntersShot(actor);
    for (const page of [actor, peer]) {
      await expect.poll(() => inspectHuntersShot(page)).toMatchObject({
        actions: 2, hand: [...opening, 'expected-draw'], discard: ['tested-shot'],
      });
      const actual = await inspectHuntersShot(page);
      expect(actual.hp[0]).toBe(20);
      expect(actual.hp[1]).toBeLessThan(20);
    }
    expect(prompts.join('\n')).toContain('Selected Enemy');
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
});

function prepareIronMace() {
  const hero = 'Elara';
  if (g.equipped[hero].Weapon !== 'EQ021') throw Error('Missing Elara’s authored starting Iron Mace.');
  g.equipped[hero] = { Weapon: 'EQ021', Armor: null, Shield: null, Offhand: null, Accessory: [] };
  const unit = runtimeHeroState(hero);
  const cards = [...unit.hand, ...unit.deck, ...unit.discard];
  const strikes = cards.filter(card => card.id === 'H003-001');
  if (strikes.length !== 2) throw Error('Expected both physical Radiant Strikes.');
  const others = cards.filter(card => card.id !== 'H003-001');
  Object.assign(unit, { x: 0, y: 0, actions: 3, conditions: [], hand: [...strikes, ...others.slice(0, 3)], deck: others.slice(3), discard: [] });
  const tile = g.tiles['0,0'];
  Object.assign(tile, { traits: [], special: 'None.', ongoing: 'None.', visited: true, enc: false,
    enemies: [Object.assign(encounterEnemy320('E001'), { name: 'Mace armored target', armor: 2, hp: 30, max: 30 }),
      Object.assign(encounterEnemy320('E002'), { name: 'Mace unarmored target', armor: 0, hp: 30, max: 30 })] });
  render();
}
function maceOutcome(game = g) {
  const unit = game.heroRuntimeStates.Elara;
  return { weapon: game.equipped.Elara.Weapon, actions: unit.actions,
    hp: game.tiles['0,0'].enemies.map(enemy => enemy.hp),
    played: unit.discard.filter(card => card.id === 'H003-001').map(card => card.uid) };
}
async function joinMace(page, code, hero) {
  await page.evaluate(({code,hero})=>{lobbySetMultiplayerControls('remote',code,hero);mpConnect()},{code,hero});
  await page.waitForFunction(()=>mpJoinReady&&mpSocket?.readyState===WebSocket.OPEN&&ascendancePartyLobby32759().players.some(player=>player.hero===mpRole));
}

for (const online of [false, true]) for (const paidCard of [false, true]) {
  test(`EQ021 Iron Mace ${paidCard ? 'Radiant Strike' : 'Basic Attack'} ignores one Armor only against an armored Enemy in ${online ? 'two clients' : 'solo'}`, async ({ browser }, info) => {
    test.setTimeout(90000);
    const contexts = await Promise.all(Array.from({length:online?2:1},()=>browser.newContext()));
    const [actor, peer] = await Promise.all(contexts.map(context=>context.newPage()));
    const commands = [], replies = [], errors = [];
    let target = 'Mace armored target';
    try {
      for(const page of [actor,peer].filter(Boolean)){
        page.on('pageerror',error=>errors.push(error.message));
        await open(page);
      }
      actor.removeAllListeners('dialog');
      actor.on('dialog',dialog=>{
        const line=dialog.message().split('\n').find(line=>line.includes(target));
        return dialog.type()==='prompt'&&line?dialog.accept(line.match(/^\s*(\d+)/)?.[1]||'1'):dialog.dismiss();
      });
      if(peer){
        actor.on('websocket',socket=>{
          socket.on('framesent',({payload})=>{const p=JSON.parse(String(payload));if(p.type==='COMBAT_COMMAND')commands.push(p.data)});
          socket.on('framereceived',({payload})=>{const p=JSON.parse(String(payload));if(p.type==='COMBAT_COMMAND_ACK')replies.push(p.data)});
        });
        const code=`IRONMACE${randomUUID()}`;
        await actor.evaluate(({code,source})=>{
          const initGame=init;
          init=function(){const result=initGame.apply(this,arguments);(0,eval)(`(${source})`)();return result};
          init('Q003',['Elara']);lobbySetMultiplayerControls('remote',code,'Elara');mpFreshNewGame32529=true;mpConnect();
        },{code,source:prepareIronMace.toString()});
        await actor.waitForFunction(()=>mpJoinReady&&mpConnected());
        await joinMace(peer,code,'Aldric');
        for(const page of [actor,peer])await page.evaluate(()=>mpSend('LOBBY_READY',{ready:true}));
        await expect.poll(()=>actor.evaluate(()=>ascendancePartyLobby32759().players.filter(player=>player.ready).length)).toBe(2);
        await actor.evaluate(()=>partyStart32716());
        for(const page of [actor,peer])await page.waitForFunction(()=>document.body.dataset.ascAdventureActive==='1'&&ascRoomTurn33618.state()?.phase==='Hero Phase');
        await actor.evaluate(()=>ascRoomTurn33618.claim());
        await actor.waitForFunction(()=>ascRoomTurn33618.state()?.turnHero==='Elara');
      }else{
        await actor.evaluate(source=>{
          init('Q003',['Elara']);lobbySetMultiplayerControls('local','IRON-MACE','Elara');lobbyClose();
          (0,eval)(`(${source})`)();
        },prepareIronMace.toString());
      }
      const base=await actor.evaluate(()=>heroAttackValueFor('Elara'));
      expect(base).toBeGreaterThan(1);
      const read=page=>page.evaluate(maceOutcome);
      const same=async expected=>{
        for(const page of [actor,peer].filter(Boolean))await expect.poll(()=>read(page)).toEqual(expected);
      };
      const strikeIds=await actor.evaluate(()=>runtimeHeroState('Elara').hand.filter(card=>card.id==='H003-001').map(card=>card.uid));
      expect(strikeIds).toHaveLength(2);
      await same({weapon:'EQ021',actions:3,hp:[30,30],played:[]});
      const attack=()=>paidCard?
        actor.locator('#runtimeHeroHand').getByRole('button',{name:/^Radiant Strike/}).first().click():actor.locator('#attack').click();
      await attack();
      await same({weapon:'EQ021',actions:2,hp:[31-base,30],played:paidCard?[strikeIds[0]]:[]});
      target='Mace unarmored target';
      await attack();
      const final={weapon:'EQ021',actions:1,hp:[31-base,30-base],played:paidCard?strikeIds:[]};
      await same(final);
      if(peer){
        const committed=commands.filter(command=>replies.some(reply=>reply.id===command.id&&reply.applied?.length));
        expect(committed).toHaveLength(2);
        await actor.evaluate(command=>mpSend('COMBAT_COMMAND',command),committed[1]);
        await expect.poll(()=>replies.some(reply=>reply.id===committed[1].id&&reply.duplicate)).toBe(true);
        await same(final);
      }
      expect(errors).toEqual([]);
      await info.attach('iron-mace-signed-damage',{body:JSON.stringify({base,armoredDamage:base-1,unarmoredDamage:base,final,commands,replies}),contentType:'application/json'});
    } finally { await Promise.all(contexts.map(context=>context.close())); }
  });
}
