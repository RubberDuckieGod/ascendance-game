const {test, expect} = require('@playwright/test');
const fs = require('node:fs/promises');
const {tmpdir} = require('node:os');
const path = require('node:path');
const net = require('node:net');
const {spawn} = require('node:child_process');
const {once} = require('node:events');

test.describe.configure({timeout: 90000});

let server;
test.beforeAll(async () => {
 const dir = await fs.mkdtemp(path.join(tmpdir(), 'asc-scorching-heat-'));
 const socket = net.createServer();
 socket.listen(0, '127.0.0.1');
 await once(socket, 'listening');
 const {port} = socket.address();
 await new Promise((resolve, reject) => socket.close(error => error ? reject(error) : resolve()));
 const child = spawn(process.execPath, ['server.js'], {
  cwd: path.resolve(__dirname, '../..'), env: {...process.env, PORT: String(port), ASCENDANCE_DATA_DIR: dir},
  stdio: ['ignore', 'pipe', 'pipe'],
 });
 let log = '';
 for (const stream of [child.stdout, child.stderr]) stream.on('data', data => {log = (log + data).slice(-20000);});
 const url = `http://127.0.0.1:${port}/`;
 server = {url, dir, async close() {
  if (child.exitCode === null && !child.signalCode) {
   const stopped = once(child, 'exit');
   child.kill('SIGTERM');
   await stopped;
  }
  await fs.rm(dir, {recursive: true, force: true});
 }};
 await expect.poll(async () => {
  if (child.exitCode !== null) throw Error(log);
  try {return (await fetch(url + 'health')).ok;} catch (_) {return false;}
 }, {timeout: 15000}).toBe(true);
});
test.afterAll(async () => {await server?.close();});

async function open(page) {
 page.on('dialog', dialog => dialog.dismiss());
 await page.goto(server.url, {waitUntil: 'domcontentloaded'});
 await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready() && window.ascPhaseSync33625?.ready() && window.ascStatus33627?.ready());
 await page.evaluate(() => {
  window.heatWire = {received: [], roundsSent: []};
  const receive = mpHandleMessage;
  mpHandleMessage = function (message) {
   heatWire.received.push(message);
   return receive.apply(this, arguments);
  };
  const send = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
   const message = JSON.parse(data);
   if (message.type === 'ROUND_RESOLVE_RESULT') heatWire.roundsSent.push(message);
   return send.apply(this, arguments);
  };
 });
}

async function seed(page, spec) {
 return page.evaluate(({heroes, enemies = [], bones = []}) => {
  const party = heroes.map(hero => hero.name);
  const actor = party[0];
  init('Q009', party);
  lobbySetMultiplayerControls('local', 'HEAT-AUDIT', actor);
  lobbyClose();
  const location = id => ({...structuredClone(LOCS.find(tile => tile.id === id)), x: id === 'L033' ? 0 : 2, y: 0,
   enemies: [], visited: true, firstVisitUsed: true, firstVisitTriggered: true, revealResolved: true, enc: false});
  g.tiles = {'0,0': location('L033'), '2,0': location('L001')};
  g.round = 3;
  g.activeHero = actor;
  g.phase = 'Hero Phase';
  for (const hero of heroes) {
   const body = ascStatusRules33627.body(g, hero.name);
   Object.assign(body, {hp: hero.hp, x: hero.outside ? 2 : 0, y: 0, conditions: hero.conditions || [], actions: 3});
   g.equipped[hero.name].Armor = null;
   g.xp[hero.name] = HERO_LEVEL_XP[(hero.level || 1) - 1];
   g.levels[hero.name] = heroLevel(hero.name);
   if (hero.level && g.levels[hero.name] !== hero.level) throw Error(`Fixture did not unlock ${hero.name} Level ${hero.level}.`);

  }
  for (const spec of enemies) {
   const enemy = encounterEnemy320('E001');
   Object.assign(enemy, {name: spec.name, hp: spec.hp, conditions: ['Stunned', ...(spec.conditions || [])]});
   g.tiles[spec.outside ? '2,0' : '0,0'].enemies.push(enemy);
  }
  for (const placed of bones) if (!ascBattlefieldSupport1071.place(g, placed)) throw Error(`Fixture could not place a Bone Servant at ${placed}.`);
  render();
  const save = serializableGameState();
  save.adventureStarted32723 = true;
  save.game.adventureStarted32723 = true;
  save.game.roomAuthority3300 = {version: '3.36.21', round: 3, phase: 'Hero Phase', turnHero: actor,
   started: {[actor]: true}, actions: {[actor]: 3}, startSeqByHero: {[actor]: 1}, activationSeq: 1, seq: 4};
  save.explorationAuthority3305 = {version: '3.30.7', seq: 1, pendingByHero: {}};
  return save;
 }, spec);
}

async function join(page, room, hero) {
 await page.evaluate(({room, hero}) => {
  lobbySetMultiplayerControls('remote', room, hero);
  mpFreshNewGame32529 = false;
  mpConnect();
 }, {room, hero});
 await page.waitForFunction(() => mpJoinReady && mpConnected() && document.body.dataset.ascAdventureActive === '1');
}

async function requestGame(page) {
 const before = await page.evaluate(() => {
  const at = heatWire.received.length;
  mpSend('REQUEST_STATE', {});
  return at;
 });
 await page.waitForFunction(at => heatWire.received.slice(at).some(message => message.type === 'ROOM_STATE'), before);
 return page.evaluate(at => heatWire.received.slice(at).find(message => message.type === 'ROOM_STATE').data.game, before);
}

async function endHero(page, hero) {
 if (await page.evaluate(hero => ascRoomTurn33618.state()?.turnHero !== hero, hero)) await page.evaluate(() => ascRoomTurn33618.claim());
 await page.waitForFunction(hero => ascRoomTurn33618.state()?.turnHero === hero, hero);
 await page.locator('#pass32521').click();
 await page.waitForFunction(hero => {
  const state = ascRoomTurn33618.state();
  return state?.passed?.[hero] || state?.round > 3;
 }, hero);
}

test('Lava Vent Scorching Heat affects only figures on the tile after real Enemy activations', async ({page}) => {
 await open(page);
 await seed(page, {
  heroes: [
   {name: 'Aldric', hp: 1},
   {name: 'Lyra', hp: 1},
   {name: 'Mordren', hp: 6, level: 2, conditions: ['Fireproof'], outside: true},
  ],
  enemies: [
   {name: 'Exposed Raider', hp: 4}, {name: 'Defeated Raider', hp: 1},
   {name: 'Protected Raider', hp: 4, conditions: ['Fireproof']},
   {name: 'Outside Raider', hp: 4, outside: true},
  ],
  bones: ['0,0', '2,0'],
 });
 await page.evaluate(() => {
  g.passedHeroes32521 = {Lyra:true,Mordren:true};
  g.passRound32748 = g.round;
  render();
 });
 expect(await page.evaluate(() => ({aldric:g.hp,lyra:g.lyra.hp}))).toEqual({aldric:1,lyra:1});
 await page.locator('#pass32521').click();
 await page.waitForFunction(() => g.round === 4 && g.phase === 'Hero Phase');
 const after = await page.evaluate(() => ({
  heroes: Object.fromEntries(['Aldric', 'Lyra', 'Mordren'].map(hero => [hero, heroCurrentHp(hero)])),
  enemies: Object.fromEntries(Object.values(g.tiles).flatMap(tile => tile.enemies).map(enemy => [enemy.name, enemy.hp])),
  bones: Object.fromEntries(ascBattlefieldSupport1071.pieces(g).map(piece => [piece.locationKey, piece.hp])),
  fates: g.campaign.heroFates,
 }));
 expect(after).toEqual({
  heroes: {Aldric: 0, Lyra: 0, Mordren: 6},
  enemies: {'Exposed Raider': 3, 'Protected Raider': 4, 'Outside Raider': 4},
  bones: {'0,0': 2, '2,0': 2},
  fates: {Aldric: {status:'Downed',quest:'Q009',day:1},Lyra: {status:'Downed',quest:'Q009',day:1}},
 });
});

test('Lava Vent Scorching Heat room damage and Fireproof survive a replayed Round result and rejoin', async ({browser}) => {
 const [aldricContext, lyraContext] = await Promise.all([browser.newContext(), browser.newContext()]);
 try {
  const [aldric, lyra] = await Promise.all([aldricContext.newPage(), lyraContext.newPage()]);
  await Promise.all([open(aldric), open(lyra)]);
  const room = `SCORCH${Date.now()}${Math.floor(Math.random() * 10000)}`;
  const save = await seed(aldric, {heroes: [{name: 'Aldric', hp: 6, conditions: ['Fireproof']}, {name: 'Lyra', hp: 7}]});
  await fs.writeFile(path.join(server.dir, `${room}.json`), JSON.stringify({room, state: save}));
  await join(aldric, room, 'Aldric');
  await join(lyra, room, 'Lyra');
  await endHero(aldric, 'Aldric');
  await endHero(lyra, 'Lyra');
  for (const page of [aldric, lyra]) await page.waitForFunction(() => g.round === 4 && g.phase === 'Hero Phase');
  const resolver = (await aldric.evaluate(() => heatWire.roundsSent.length)) ? aldric : lyra;
  await resolver.waitForFunction(() => heatWire.received.some(message => message.type === 'ROUND_RESOLVE_ACK' && message.data?.toRound === 4));
  const state = game => ({
   aldric: game.hp, lyra: game.lyra.hp, round: game.round,
   receipt: game.enemyRules1074?.receipts?.lavaVent1061,
  });
  const after = {aldric: 6, lyra: 6, round: 4, receipt: {round: 3, tiles: ['0,0'], heroes: ['Aldric','Lyra'], enemies: []}};
  expect(state(await requestGame(resolver))).toEqual(after);
  for (const page of [aldric, lyra]) await expect.poll(() => page.evaluate(() => ({aldric: heroCurrentHp('Aldric'), lyra: heroCurrentHp('Lyra')})), {timeout: 15000}).toEqual({aldric: 6, lyra: 6});
  const replayAfter = await resolver.evaluate(() => {
   const at = heatWire.received.length;
   mpSocket.send(JSON.stringify(heatWire.roundsSent[0]));
   return at;
  });
  await resolver.waitForFunction(at => heatWire.received.slice(at).some(message => message.type === 'ROUND_RESOLVE_REJECTED'), replayAfter);
  expect(state(await requestGame(resolver))).toEqual(after);

  await lyra.close();
  const fresh = await lyraContext.newPage();
  await open(fresh);
  await join(fresh, room, 'Lyra');
  expect(state(await requestGame(fresh))).toEqual(after);
 } finally {await Promise.all([aldricContext.close(), lyraContext.close()]);}
});
