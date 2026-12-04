'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const camp = '1,0';
const room = 'Q005SABOTAGE1061';
const token = 'CRAFT:CR168:Sabotage Charges';
const otherQuestItem = 'LT121';
const opening = ['E001', 'E001', 'E002'];
const firstWave = ['E002', 'E013'];
const secondWave = ['E010', 'E016', 'E001'];
const finalWave = ['E013', 'E002'];

const questTest = test.extend({
  server: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asc-q005-sabotage-'));
    const listener = net.createServer().listen(0, '127.0.0.1');
    await once(listener, 'listening');
    const { port } = listener.address();
    await new Promise(resolve => listener.close(resolve));

    const url = `http://127.0.0.1:${port}/`;
    const child = spawn(process.execPath, ['server.js'], {
      cwd: path.resolve(__dirname, '../..'),
      env: { ...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', data => { output = (output + data).slice(-15000); });
    }
    try {
      await expect.poll(async () => {
        if (child.exitCode !== null) throw Error(output);
        try { return (await fetch(`${url}health`)).ok; } catch { return false; }
      }, { timeout: 15000 }).toBe(true);
      await use({ dir, url });
    } finally {
      if (child.exitCode === null && child.signalCode === null) {
        const ended = once(child, 'exit');
        child.kill('SIGTERM');
        await ended;
      }
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
});

async function open(page, server, errors) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => {
    if (dialog.type() !== 'prompt') return dialog.dismiss();
    const chief = dialog.message().match(/^\s*(\d+)\.\s+Goblin War Chief\b/m);
    return dialog.accept(chief?.[1] || '1');
  });
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascQ005Supply1061 && window.ascRoomTurn33618 && window.ascMechanics33621);
}

async function seed(page, { online = false, charged = true } = {}) {
  return page.evaluate(({ online, charged, token, otherQuestItem, camp }) => {
    init('Q005', online ? ['Aldric', 'Lyra'] : ['Aldric']);
    g.campaign.instanceId32537 = 'q005-sabotage-browser-audit';
    if (!ascMasterworksDowntimeCapability1061.activateFresh(g)) throw Error('The fixture did not activate Masterworks.');
    const tile = structuredClone(LOCS.find(location => location.id === 'L019'));
    Object.assign(tile, { revealed: true, visited: true, revealResolved: true, enemies: [] });
    g.tiles[camp] = tile;
    Object.assign(g.hero, { x: 1, y: 0 });
    g.round = 10;
    g.phase = 'Hero Phase';
    g.activeHero = g.turnHero = 'Aldric';
    g.actions = 3;
    if (online) Object.assign(g.lyra, { x: 1, y: 0, actions: 0 });
    g.partyQuestItems = charged ? [otherQuestItem, token] : [otherQuestItem];
    const setup = ascQ005Supply1061.revealQ005Camp(g, camp, { makeEnemy: encounterEnemy320 });
    if (!setup.changed || setup.cratesRemaining !== 4) throw Error('Expected the actual War Camp reveal.');
    // Restore the position immediately after an earlier attack on the first crate, before any wave.
    g.campaign.genericQuest.counters.crates = 3;
    if (!online) {
      lobbySetMultiplayerControls('local', 'LOCAL-Q005-SABOTAGE', 'Aldric');
      lobbyClose();
      render();
    }
    const state = serializableGameState();
    state.adventureStarted32723 = state.game.adventureStarted32723 = true;
    if (online) {
      state.game.roomAuthority3300 = {
        version: '3.36.21', round: 10, phase: 'Hero Phase', turnHero: 'Aldric',
        started: { Aldric: true, Lyra: false }, actions: { Aldric: 3, Lyra: 0 },
        startSeqByHero: { Aldric: 1, Lyra: 0 }, passed: { Aldric: false, Lyra: false }, activationSeq: 1, seq: 4,
      };
      state.explorationAuthority3305 = { version: '3.30.7', seq: 6, pendingByHero: {} };
    }
    return state;
  }, { online, charged, token, otherQuestItem, camp });
}

function questState(game, camp) {
  return {
    actions: game.roomAuthority3300?.actions?.Aldric ?? game.actions,
    crates: game.campaign.genericQuest.counters.crates,
    questItems: [...game.partyQuestItems],
    enemies: game.tiles[camp].enemies.filter(enemy => enemy.hp > 0)
      .map(enemy => enemy.workbookId || enemy.enemyId || enemy.id || enemy.type).sort(),
    status: game.campaign.questStatus.Q005 || 'Available',
    resolved: game.campaign.genericQuest.resolved,
  };
}

const inspect = page => page.evaluate(([inspect, camp]) => (0, eval)(`(${inspect})`)(g, camp), [questState.toString(), camp]);

const expectedOpening = {
  actions: 3, crates: 3, questItems: [otherQuestItem, token],
  enemies: opening, status: 'Available', resolved: false,
};
const expectedCharge = {
  ...expectedOpening, actions: 2, crates: 1, questItems: [otherQuestItem],
  enemies: [...opening, ...firstWave, ...secondWave].sort(),
};
const expectedLastCrate = {
  ...expectedCharge, actions: 1, crates: 0, enemies: [...expectedCharge.enemies, ...finalWave].sort(),
};
const chargeButton = page => page.locator('#questObjectiveStatus [data-q005-sabotage-charge]');
const ordinaryButton = page => page.locator('#questObjectiveStatus [data-q005-crate]');

questTest('CR168 solo destroys two Q005 Supply Crates for one Action and crosses both War Camp waves', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  await seed(page);
  expect(await inspect(page)).toEqual(expectedOpening);
  await expect(chargeButton(page)).toHaveText('Use Sabotage Charges · 1 Action');
  await chargeButton(page).click();
  await expect.poll(() => inspect(page)).toEqual(expectedCharge);
  await expect(chargeButton(page)).toHaveCount(0);
  expect(await page.evaluate(() => q005DestroyCrates1061(true))).toBe(false);
  expect(await inspect(page)).toEqual(expectedCharge);

  await ordinaryButton(page).click();
  await expect.poll(() => inspect(page)).toEqual(expectedLastCrate);
  await expect(ordinaryButton(page)).toBeDisabled();

  // The Chief is one normal Basic Attack away from defeat. Other defenders remain alive.
  await page.evaluate(camp => {
    const chief = g.tiles[camp].enemies.find(enemy => enemy.workbookId === 'E010');
    chief.hp = 1;
    chief.armor = 0;
    render();
  }, camp);
  await expect(page.locator('#attack')).toBeEnabled();
  await page.locator('#attack').click();
  await expect.poll(() => page.evaluate(() => g.campaign.questStatus.Q005)).toBe('Completed');
  expect((await inspect(page)).enemies).toEqual(expectedLastCrate.enemies.filter(id => id !== 'E010'));
  expect(errors).toEqual([]);
});

questTest('Q005 ordinary Supply Crate action spends one Action and destroys exactly one crate', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  await seed(page, { charged: false });
  const before = { ...expectedOpening, questItems: [otherQuestItem] };
  expect(await inspect(page)).toEqual(before);
  await expect(chargeButton(page)).toHaveCount(0);
  await expect(ordinaryButton(page)).toHaveText('Destroy Supply Crate · 1 Action');
  await ordinaryButton(page).click();
  await expect.poll(() => inspect(page)).toEqual({
    ...before, actions: 2, crates: 2, enemies: [...opening, ...firstWave].sort(),
  });
  expect(errors).toEqual([]);
});

async function join(page, hero) {
  await page.evaluate(({ hero, room }) => {
    lobbySetMultiplayerControls('remote', room, hero);
    mpFreshNewGame32529 = false;
    mpConnect();
  }, { hero, room });
  await page.waitForFunction(() => mpJoinReady && mpConnected() && document.body.dataset.ascAdventureActive === '1');
}

function sendCrewCommand(page, command) {
  return page.evaluate(command => new Promise(resolve => {
    const receive = mpHandleMessage;
    mpHandleMessage = function (message) {
      if (message.data?.id === command.id && /^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(message.type)) {
        mpHandleMessage = receive;
        resolve(message);
      }
      return receive.apply(this, arguments);
    };
    mpSend('MECHANICS_COMMAND', command);
  }), command);
}

questTest('CR168 multiplayer shares one Q005 charge commit and preserves it after rejoin', async ({ browser, server }) => {
  const errors = [];
  const actorContext = await browser.newContext();
  const peerContext = await browser.newContext();
  try {
    let actor = await actorContext.newPage();
    const peer = await peerContext.newPage();
    const commands = [];
    actor.on('websocket', socket => socket.on('framesent', frame => {
      const message = JSON.parse(String(frame.payload));
      if (message.type === 'MECHANICS_COMMAND' && message.data.op === 'Q005_SUPPLY_CRATE_1061') commands.push(message.data);
    }));
    await Promise.all([open(actor, server, errors), open(peer, server, errors)]);
    const save = await seed(actor, { online: true });
    const roomFile = path.join(server.dir, `${room}.json`);
    fs.writeFileSync(roomFile, JSON.stringify({ room, state: save }));
    await join(actor, 'Aldric');
    await join(peer, 'Lyra');

    await expect.poll(() => inspect(actor)).toEqual(expectedOpening);
    await expect(chargeButton(peer)).toHaveCount(0);
    await expect(chargeButton(actor)).toBeEnabled();
    await chargeButton(actor).click();
    for (const client of [actor, peer]) await expect.poll(() => inspect(client)).toEqual(expectedCharge);
    await expect(chargeButton(actor)).toHaveCount(0);
    expect(commands).toHaveLength(1);
    const [command] = commands;
    expect(command).toMatchObject({ hero: 'Aldric', op: 'Q005_SUPPLY_CRATE_1061' });
    const persisted = () => questState(JSON.parse(fs.readFileSync(roomFile, 'utf8')).state.game, camp);
    await expect.poll(persisted).toEqual(expectedCharge);
    const replay = await sendCrewCommand(actor, command);
    expect(replay).toMatchObject({ type: 'MECHANICS_COMMAND_ACK', data: { duplicate: true } });
    const spent = await sendCrewCommand(actor, { ...command, id: command.id + '-already-used' });
    expect(spent).toMatchObject({ type: 'MECHANICS_COMMAND_REJECTED', data: { reason: 'The party has no crafted Sabotage Charges.' } });
    expect(persisted()).toEqual(expectedCharge);

    await ordinaryButton(actor).click();
    for (const client of [actor, peer]) await expect.poll(() => inspect(client)).toEqual(expectedLastCrate);
    await expect.poll(persisted).toEqual(expectedLastCrate);

    await actor.close();
    actor = await actorContext.newPage();
    await open(actor, server, errors);
    await join(actor, 'Aldric');
    await expect.poll(() => inspect(actor)).toEqual(expectedLastCrate);
    await expect(chargeButton(actor)).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    await Promise.all([actorContext.close(), peerContext.close()]);
  }
});

questTest('CR169 Q010 skips one regular Gate Raider and leaves the Fortress threshold wave intact', async ({ page, server }) => {
  const errors = [];
  await open(page, server, errors);
  await page.waitForFunction(() => window.ascQ010MineCharge1061);
  await page.evaluate(() => {
    init('Q010', ['Aldric']);
    const addTile = (id, key) => {
      const tile = structuredClone(LOCS.find(location => location.id === id));
      Object.assign(tile, { revealed: true, visited: true, revealResolved: true, enemies: [] });
      g.tiles[key] = tile;
      return tile;
    };
    addTile('L031', '0,1');
    const gate = addTile('L020', '0,2');
    Object.assign(g.hero, { x: 0, y: 1 });
    g.round = 10;
    g.phase = 'Hero Phase';
    g.activeHero = g.turnHero = 'Aldric';
    g.actions = 3;
    g.partyQuestItems = ['LT121', ascQ010MineCharge1061.charge];
    q010Setup3231(gate);
    // Restore the point after the opening defenders and Ballistas were defeated.
    gate.enemies = [];
    g.campaign.genericQuest.counters.ballistas = [0, 0];
    g.campaign.genericQuest.counters.gateDefense = 2;
    g.campaign.genericQuest.counters.gateHp = 7;
    lobbySetMultiplayerControls('local', 'LOCAL-Q010-CHARGE', 'Aldric');
    lobbyClose();
    render();
  });
  const state = () => page.evaluate(() => ({
    round: g.round, phase: g.phase, actions: g.actions,
    questItems: g.partyQuestItems,
    armed: ascQ010MineCharge1061.armed(g),
    skippedRound: g.campaign.q010MineCharge1061?.skippedRound ?? null,
    gateHp: g.campaign.genericQuest.counters.gateHp,
    enemies: g.tiles['0,2'].enemies.filter(enemy => enemy.hp > 0).map(enemy => enemy.workbookId || enemy.type).sort(),
  }));
  const panel = page.locator('#questObjectiveStatus');
  const use = panel.locator('[data-q010-mine-charge]');
  const armed = panel.locator('[data-q010-mine-charge-armed]');
  const before = await state();
  expect(before).toMatchObject({ round: 10, actions: 3, gateHp: 7, armed: false, enemies: [] });
  await expect(use).toHaveText('Use Mine Collapse Charge · 1 Action');
  await use.click();
  expect(await state()).toEqual({ ...before, actions: 2, questItems: [otherQuestItem], armed: true });
  await expect(use).toHaveCount(0);
  await expect(armed).toContainText('The next Gate Raider reinforcement will be skipped.');

  await page.locator('#pass32521').click();
  await page.waitForFunction(() => g.round === 11 && g.phase === 'Hero Phase');
  expect(await state()).toMatchObject({ round: 11, armed: false, skippedRound: 10, gateHp: 7, enemies: [] });
  await expect(armed).toHaveCount(0);

  await page.locator('#pass32521').click();
  await page.waitForFunction(() => g.round === 12 && g.phase === 'Hero Phase');
  expect(await state()).toMatchObject({ round: 12, armed: false, skippedRound: 10, gateHp: 7, enemies: ['E001'] });
  await page.locator('.tile[data-key="0,2"] .tname').click();
  await page.waitForFunction(() => g.hero.x === 0 && g.hero.y === 2);
  await panel.getByRole('button', { name: 'Attack Objective · 1 Action' }).click();
  const breached = await state();
  expect(breached.gateHp).toBeLessThanOrEqual(6);
  expect(breached.enemies).toEqual(['E001', 'E015', 'E018', 'E018']);
  expect(breached.skippedRound).toBe(10);
  expect(errors).toEqual([]);
});
