'use strict';
const { test, expect } = require('@playwright/test');

const testimony = 'LT162';
const questionButton = page => page.locator('#questObjectiveStatus').getByRole('button', { name: 'Quest Interaction · 1 Action' });
const keepWitness = page => page.getByRole('button', { name: 'Keep Witness roll', exact: true });
const townTile = (page, key) => page.locator(`#board .tile[data-key="${key}"] .tname`);

async function open(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack || error.message));
  page.on('dialog', dialog => dialog.dismiss());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascPartyResourceCommand1058 && window.ascWorldEventChain33627?.ready() &&
    window.ascQuestTransition33626?.ready() && window.ascEnemyRuntime1074?.ready());
  return errors;
}

function prepareEscort() {
  init('Q015', ['Aldric']);
  lobbySetMultiplayerControls('local', 'WITNESS-TESTIMONY', 'Aldric');
  lobbyClose();
  if (g.tiles['0,0'].id !== 'L069') throw Error('Expected Q015 to open in the Low Ward.');
  // A legitimate late escort. The party has revealed the three Urban districts and unlocked L073.
  const placement = { '1,0': 'L073', '-1,0': 'L070', '0,-1': 'L071', '0,1': 'L072' };
  for (const [point, id] of Object.entries(placement)) {
    const card = LOCS.find(tile => tile.id === id);
    g.tiles[point] = { ...structuredClone(card), revealed: true, visited: id !== 'L073', revealResolved: true, enemies: [] };
  }
  g.pool = g.pool.filter(tile => !Object.values(placement).includes(tile.id));
  const watch = g.encDeck.findIndex(card => card.id === 'EN033');
  if (watch < 0) throw Error('Expected the printed Watch Checkpoint Encounter.');
  // Keep the full Travel deck and select one actual noncombat band for this fixture.
  g.encDeck.unshift({ ...g.encDeck.splice(watch, 1)[0], fixedSeverity: 1 });
  g.tiles['0,0'].enemies = [];
  Object.assign(g.campaign, {
    instanceId32537: 'testimony-one-continuous-campaign', day: 3,
    questStatus: { Q013: 'Completed', Q014: 'Completed', Q015: 'Available' },
    history: ['Q013', 'Q014'].map((quest, index) => ({ event: 'WE005', quest, day: index + 1, outcome: 'Completed' })),
  });
  Object.assign(g, { actions: 3, gold: 80, partyQuestItems: [] });
  Object.assign(g.campaign.genericQuest.flags, { witnessCarrier: 'Aldric', urbanEntered: 3, firstHunters1058: true });
  Math.random = () => 0.58;
  render();
}

function inspect() {
  const { campaign, partyQuestItems, hero } = g;
  const progress = campaign.genericQuest;
  return {
    quest: campaign.currentQuest, event: campaign.activeEvent, instance: campaign.instanceId32537,
    status: campaign.questStatus[campaign.currentQuest], history: campaign.history.map(({ quest, outcome }) => ({ quest, outcome })),
    position: [hero.x, hero.y], location: g.tiles[`${hero.x},${hero.y}`]?.id,
    actions: g.actions, phase: g.phase, round: g.round, downtime: campaign.downtime,
    trace: partyQuestItems.filter(item => (typeof item === 'string' ? item : item.id) === 'LT162'),
    witness: g.partyResourceSources1058?.witness, watchReputation: campaign.factionReputation3342?.crownWatch || 0,
    suspicion: progress?.counters?.suspicion || 0, ignored: progress?.flags?.testimonyIgnored === true,
    suspects: progress?.flags?.suspects,
  };
}

async function resolveWatch(page) {
  const encounter = page.locator('#resolveEnc');
  if (await encounter.isVisible()) await encounter.click();
}

async function declineFirstVisit(page) {
  const visit = page.locator('#firstVisitDialog1061[open]');
  const decline = visit.getByRole('button', { name: /^(Decline this feature|No eligible option — continue)$/ });
  if (await visit.isVisible()) await decline.click();
}

test('Earned Witness Testimony prevents one WE006 Suspicion and survives reload', async ({ page }) => {
  test.setTimeout(80000);
  const errors = await open(page);
  const read = () => page.evaluate(inspect);
  await page.evaluate(prepareEscort);
  expect(await read()).toMatchObject({ quest: 'Q015', event: 'WE005', position: [0, 0], actions: 3, trace: [] });
  await townTile(page, '1,0').click();
  await expect.poll(read).toMatchObject({ position: [1, 0], actions: 2, trace: [], witness: { actor: 'Aldric', result: 4, resolved: false } });
  await resolveWatch(page);
  await keepWitness(page).click();
  await expect.poll(read).toMatchObject({ quest: 'Q015', status: 'Completed', trace: [testimony], watchReputation: 1,
    witness: { actor: 'Aldric', resolved: true } });
  await declineFirstVisit(page);
  await page.getByRole('button', { name: /Proceed to Downtime/ }).click();
  await page.locator('#questTransition').getByRole('button', { name: 'Advance to WE006', exact: true }).click();
  await expect.poll(read).toMatchObject({ event: 'WE006', trace: [testimony] });
  if ((await read()).downtime) {
    await page.locator('#questTransition').getByRole('button', { name: /^Begin Q016/ }).click();
    const briefing = page.locator('#questNarrativeBegin3341');
    if (await briefing.isVisible()) await briefing.click();
  }
  await expect.poll(read).toMatchObject({ quest: 'Q016', event: 'WE006', instance: 'testimony-one-continuous-campaign',
    downtime: false, trace: [testimony], suspicion: 0, ignored: false, position: [0, 0], location: 'L066', actions: 3 });
  await expect(page.locator('#firstVisitDialog1061[open]')).toBeVisible();
  await declineFirstVisit(page);

  await page.evaluate(() => {
    const suspects = g.campaign.genericQuest.flags.suspects;
    const safe = [];
    for (const location of ['L066', 'L067']) {
      const innocent = Object.keys(suspects).find(id => !safe.includes(id) && suspects[id].type === 'Innocent');
      if (!suspects[location] || !innocent) throw Error('Expected the two printed solo Innocent suspects.');
      [suspects[location].type, suspects[innocent].type] = [suspects[innocent].type, suspects[location].type];
      safe.push(location);
    }
    const temple = g.pool.findIndex(tile => tile.id === 'L067'), watch = g.encDeck.findIndex(card => card.id === 'EN033');
    if (temple < 0 || watch < 0) throw Error('Expected the authored Temple Square route and Watch Encounter.');
    g.pool.unshift(g.pool.splice(temple, 1)[0]);
    g.encDeck.unshift({ ...g.encDeck.splice(watch, 1)[0], fixedSeverity: 1 });
    render();
  });

  await questionButton(page).click();
  try {
    await expect.poll(read).toMatchObject({ actions: 2, suspicion: 0, ignored: true, trace: [testimony],
      suspects: { L066: { type: 'Innocent', revealed: true } } });
  } catch (error) {
    const diagnostic = await page.evaluate(() => ({ mode: mpMode, room: mpRoom, hero: controlledHero(),
      term: ascPartyResources1058.terminal(g), log: g.adventureLog.slice(0, 18),
      action: String(genericQuestAction).slice(0, 750) }));
    throw Error(JSON.stringify({ diagnostic, state: await read(), errors }), { cause: error });
  }
  const saved = await page.evaluate(() => buildSaveFile('Earned Witness Testimony after the ignored marker'));
  await open(page);
  await page.evaluate(file => { applyLoadedSave(file); lobbyClose(); }, saved);
  await expect.poll(read).toMatchObject({ quest: 'Q016', suspicion: 0, ignored: true, trace: [testimony], actions: 2 });
  await page.locator('#explore').click();
  await expect(page.locator('#locName')).toContainText('Temple Square');
  await page.locator('#placements').getByRole('button', { name: /^Place N ·/ }).first().click();
  await townTile(page, '0,-1').click();
  await expect.poll(read).toMatchObject({ position: [0, -1] });
  await resolveWatch(page);
  await expect(page.locator('#firstVisitDialog1061[open]')).toBeVisible();
  await declineFirstVisit(page);
  await expect.poll(async () => { const state = await read(); return state.phase === 'Hero Phase' && state.actions > 0; }).toBe(true);
  const beforeSecond = await read();
  await questionButton(page).click();
  await expect.poll(read).toMatchObject({ actions: beforeSecond.actions - 1, suspicion: 1, ignored: true, trace: [testimony],
    suspects: { L067: { type: 'Innocent', revealed: true } } });
  expect(errors).toEqual([]);
});
