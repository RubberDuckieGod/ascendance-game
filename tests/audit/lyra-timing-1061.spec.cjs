const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

async function open(page, choose = () => null) {
  const prompts = [];
  page.on('dialog', dialog => {
    prompts.push(dialog.message());
    const answer = dialog.type() === 'prompt' ? choose(dialog.message()) : null;
    return answer == null ? dialog.dismiss() : dialog.accept(answer);
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.ascEnemyRuntime1074?.ready());
  return prompts;
}

function seedLyra({ cardId, prevented, distant = false, openingHand = false, thickHide = false, ember = false, targetProtected = false, lateHeal = false, unprovenHeal = false, channel=false }) {
  const origin = g.tiles['0,0'];
  Object.assign(origin, { special: 'None.', ongoing: 'None.', traits: [], enemies: [],
    edges: { N: false, S: false, E: true, W: false }, visited: true, enc: false });
  const enemy = encounterEnemy320(thickHide ? 'E024' : 'E001');
  Object.assign(enemy, { name: 'Lyra timing attacker', attack: 0, range: distant ? 1 : 0, move: 0,
    hp: 20, max: 20, armor: targetProtected ? 99 : 0, conditions: targetProtected ? ['Protected'] : [] });
  if (distant) g.tiles['1,0'] = { ...structuredClone(origin), id: 'L001', name: 'Connected target',
    enemies: [enemy], edges: { N: false, S: false, E: false, W: true } };
  else origin.enemies.push(enemy);
  if(lateHeal){
    const healer=encounterEnemy320('E005');
    Object.assign(healer,{name:'Goblin Shaman',hp:12,max:12,move:0,attack:0,conditions:[]});
    if(unprovenHeal)origin.enemies.unshift(healer);
    else origin.enemies.push(healer);
  }
  const card = LYRA_CARDS.find(card => card.id === cardId);
  const source = LYRA_CARDS.filter(card => !['H002-009', 'H002-010'].includes(card.id));
  Object.assign(g.lyra, { x: 0, y: 0, hp: lateHeal ? 20 : 8, actions: 3, conditions: prevented ? ['Protected'] : [], stealth: false });
  g.lyraHand = [{ ...card, uid: 'reaction-card' }, { ...source[0], uid: 'original-hand' }];
  g.lyraDeck = [{ ...source[1], uid: 'draw-a' }, { ...source[2], uid: 'draw-b' }, { ...source[3], uid: 'left-in-deck' }];
  g.lyraDiscard = [];
  if (openingHand) {
    // Keep the room's opening draws from offering unrelated Reactions during this Attack.
    const fillers = source.slice(4).filter(card => card.speed !== 'Reaction');
    g.lyraHand.push(...fillers.slice(0, 3).map((card, index) => ({ ...card, uid: `opening-${index}` })));
    g.lyraDeck.unshift(...fillers.slice(3, 5).map((card, index) => ({ ...card, uid: `turn-draw-${index}` })));
  }
  g.equipped.Lyra = { Weapon: null, Armor: null, Shield: null, Offhand: null, Accessory: [] };
  if(channel){
    const weapon='EQ116',stock=g.equipmentDecks.Rare,index=stock.indexOf(weapon);
    if(index<0)throw Error('Missing the physical Arcane Channeling Staff.');
    stock.splice(index,1);g.equipped.Lyra.Weapon=weapon;
    if(channel==='arcane'){
      const tile=LOCS.find(location=>location.id==='L068');
      Object.assign(origin,{id:tile.id,name:tile.name,terrain:tile.terrain,traits:tile.traits});
    }
  }
  if (ember) {
    const index=g.lootDeck.indexOf('LT147');
    if(index<0)throw Error('Missing the physical Dragonfire Ember.');
    g.lootDeck.splice(index,1);
    addInventoryItem('Lyra','LT147','loot',1);
  }
  if (g.partyHeroes.includes('Aldric')) {
    g.tiles['1,0'] ??= { ...structuredClone(origin), id: 'L001', name: 'Aldric’s Location', enemies: [],
      edges: { N: false, S: false, E: false, W: true } };
    g.hero.x = 1;
    g.hero.y = 0;
  }
  if (openingHand && prevented) {
    Object.assign(g.equipped.Lyra, { Armor: 'EQ086', Shield: 'EQ078' });
    g.lyra.conditions.push('Guarded', 'Barrier');
  }
  render();
}

function lyraState() {
  const target = Object.values(g.tiles).flatMap(tile => tile.enemies || []).find(enemy => enemy.name === 'Lyra timing attacker');
  return { hp: g.lyra.hp, actions: g.lyra.actions, stealth: g.lyra.stealth, conditions: g.lyra.conditions,
    hand: g.lyraHand.map(card => card.uid), deck: g.lyraDeck.map(card => card.uid), discard: g.lyraDiscard.map(card => card.uid),
    enemyHp: target?.hp, enemyUid: target?.enemyUid1074, enemyConditions: target?.conditions, damageAtCounter: window.damageAtLyraCounter,
    ...(g.enemyRules1074?.receipts?.channelAttack1061?.Lyra?{channel:g.enemyRules1074.receipts.channelAttack1061.Lyra}:{}),
    ...(g.dragonfireEmber1061?.Lyra?{ember:g.dragonfireEmber1061.Lyra}:{}) };
}

async function soloAttack(page, fixture) {
  await page.evaluate(async ({ fixture, source }) => {
    init(fixture.channel==='arcane'?'Q014':'Q003', ['Lyra']);
    lobbyClose();
    g.round = 2;
    g.phase = 'Enemy Phase';
    (0, eval)(`(${source})`)(fixture);
    const enemy = g.tiles[fixture.distant ? '1,0' : '0,0'].enemies[0];
    const random = Math.random;
    const attack = window.lyraAttackEnemy;
    window.lyraAttackEnemy = function (enemy, label, ...args) {
      if (label === 'Uncanny Reflexes counterattack') window.damageAtLyraCounter = 8 - g.lyra.hp;
      return attack.call(this, enemy, label, ...args);
    };
    Math.random = () => 0;
    try { await ascEnemyRuntime1074.resolveAttack(enemy, { id: 'Lyra', name: 'Lyra', x: 0, y: 0 }, { attackBonus: -10 }); }
    finally { Math.random = random; window.lyraAttackEnemy = attack; }
  }, { fixture, source: seedLyra.toString() });
  return page.evaluate(lyraState);
}

for (const scenario of [
  { name: 'nonzero damage never offers Feint', prevented: false, option: 'expose', hand: ['reaction-card', 'original-hand'], discard: [], action: 3, hp: 7 },
  { name: 'zero damage may Expose the attacker', prevented: true, option: 'expose', hand: ['original-hand'], discard: ['reaction-card'], action: 2, hp: 8 },
  { name: 'draws both exact cards then discards the chosen new card', prevented: true, option: 'draw', hand: ['original-hand', 'draw-a'], discard: ['draw-b', 'reaction-card'], action: 2, hp: 8 },
  { name: 'canceling the discard preserves all card zones and the Action', prevented: true, option: 'draw', cancelDiscard: true, hand: ['reaction-card', 'original-hand'], discard: [], action: 3, hp: 8 },
]) test(`H002-009 Feint ${scenario.name}`, async ({ page }) => {
  const prompts = await open(page);
  const played=soloAttack(page,{cardId:'H002-009',prevented:scenario.prevented});
  const feint=page.getByRole('dialog',{name:'Feint',exact:true});
  if(scenario.prevented){
    const draw=scenario.option==='draw';
    await expect(feint).toBeVisible();
    await feint.getByRole('button',{name:draw?'Draw 2 cards, then discard 1':'The attacking Enemy gains Exposed',exact:true}).click();
    if(draw){
      await expect(feint).toContainText('Choose one card to discard.');
      expect(await page.evaluate(lyraState)).toMatchObject({actions:3,hand:['reaction-card','original-hand'],
        deck:['draw-a','draw-b','left-in-deck'],discard:[]});
      if(scenario.cancelDiscard)await feint.getByRole('button',{name:'Cancel Feint',exact:true}).click();
      else{
        const card=await page.evaluate(()=>g.lyraDeck.find(row=>row.uid==='draw-b'));
        const discard=feint.getByRole('button',{name:card.name,exact:true})
         .filter({has:page.getByText(card.id,{exact:true})});
        await expect(discard).toHaveAccessibleDescription(card.id);
        await discard.click();
      }
    }
  }
  const actual=await played;
  await expect(feint).toHaveCount(0);
  expect(actual).toMatchObject({ hp: scenario.hp, actions: scenario.action, hand: scenario.hand, discard: scenario.discard, conditions: [] });
  expect(actual.deck).toEqual(scenario.discard.includes('draw-b') ? ['left-in-deck'] : ['draw-a', 'draw-b', 'left-in-deck']);
  expect(actual.enemyConditions).toEqual(scenario.discard.length === 1 ? ['Exposed'] : []);
  expect(prompts.some(prompt=>prompt.includes('Feint'))).toBe(false);
});

function uncannyReflexesPicker(page){
  return page.getByRole('dialog',{name:'Uncanny Reflexes',exact:true});
}
async function chooseUncannyReflexes(page,option='counter'){
  const labels={counter:'After this Attack, make a basic Attack against the attacker if legal',stealth:'Gain Stealth',decline:'Decline Reaction'};
  await uncannyReflexesPicker(page).getByRole('button',{name:labels[option],exact:true}).click();
}
async function soloUncannyReflexes(page,fixture={},choice='counter'){
  const resolution=soloAttack(page,{cardId:'H002-010',...fixture});
  await expect(uncannyReflexesPicker(page)).toContainText('declares an Attack against Lyra.');
  expect(await page.evaluate(lyraState)).toMatchObject({hp:8,actions:3,hand:['reaction-card','original-hand'],discard:[]});
  await chooseUncannyReflexes(page,choice);
  return resolution;
}

for (const scenario of [
  { name: 'declares Stealth before damage', answer: 'stealth', stealth: true, counter: false },
  { name: 'makes the legal basic counterAttack after damage', answer: 'counter', stealth: false, counter: true },
  { name: 'does not hit an illegal counterAttack target', answer: 'counter', stealth: false, counter: false, distant: true },
  { name: 'canceling the declaration preserves the Action and card', answer: 'decline', stealth: false, counter: false },
]) test(`H002-010 Uncanny Reflexes ${scenario.name}`, async ({ page }) => {
  const prompts=await open(page);
  const actual=await soloUncannyReflexes(page,{distant:scenario.distant},scenario.answer);
  const accepted=scenario.answer!=='decline';
  expect(prompts.some(prompt=>prompt.includes('Uncanny Reflexes'))).toBe(false);
  expect(actual).toMatchObject({hp:7,stealth:scenario.stealth,actions:accepted?2:3,
    hand:accepted?['original-hand']:['reaction-card','original-hand'],discard:accepted?['reaction-card']:[]});
  if (scenario.counter) {
    expect(actual.enemyHp).toBeLessThan(20);
    expect(actual.damageAtCounter).toBe(1);
  } else expect(actual.enemyHp).toBe(20);
});

test('H002-010 solo LT147 adds one damage only after the counterattack', async ({page})=>{
  await open(page);
  const basic=await soloUncannyReflexes(page);
  const actual=await soloUncannyReflexes(page,{ember:true});
  expect(actual).toMatchObject({hp:7,actions:2,damageAtCounter:1,discard:['reaction-card'],
    enemyHp:basic.enemyHp-1,ember:{round:2,eventId:expect.any(String)}});
});

test('EQ116 Channel applies to Lyra’s actual solo Reaction at both Location types',async({page},info)=>{
  await open(page);
  const ordinary=await soloUncannyReflexes(page,{channel:'ordinary'});
  const arcane=await soloUncannyReflexes(page,{channel:'arcane'});
  expect(ordinary).toMatchObject({hp:7,actions:2,damageAtCounter:1,discard:['reaction-card'],
    channel:{round:2,cardUid:'reaction-card',eventId:expect.any(String)}});
  expect(arcane).toMatchObject({hp:7,actions:2,damageAtCounter:1,discard:['reaction-card'],
    enemyHp:ordinary.enemyHp-1,channel:{round:2,cardUid:'reaction-card',eventId:expect.any(String)}});
  await info.attach('channel-solo-reaction',{body:JSON.stringify({ordinary,arcane}),contentType:'application/json'});
});

for (const scenario of [
  { cardId: 'H002-009', name: 'Feint', prevented: true, stage: 'feint', finalStage: 'feint-discard' },
  { cardId: 'H002-009', name: 'Feint cancellation', prevented: true, stage: 'feint', finalStage: 'feint-discard', cancelDiscard: true },
  { cardId: 'H002-010', name: 'Uncanny Reflexes', prevented: false, stage: 'declare' },
  { cardId: 'H002-010', name: 'Uncanny Reflexes decline preserves the exact held card after rejoin', prevented: false, stage: 'declare', decline: true },
  { cardId: 'H002-010', name: 'Uncanny Reflexes replays Thick Hide', prevented: false, stage: 'declare', thickHide: true },
  { cardId: 'H002-010', name: 'Uncanny Reflexes with LT147 Dragonfire Ember', prevented: false, stage: 'declare', ember: true },
  { cardId: 'H002-010', name: 'LT147 commits the later Tribal Blessing heal', prevented: false, stage: 'declare', ember:true, lateHeal:true },
  { cardId: 'H002-010', name: 'EQ116 Channel commits the later Tribal Blessing heal', prevented: false, stage: 'declare', channel:'arcane', lateHeal:true },
  { cardId: 'H002-010', name: 'LT147 rejects unproven Health with Tribal Blessing present', prevented: false, stage: 'declare', ember:true, lateHeal:true, unprovenHeal:true },
  { cardId: 'H002-010', name: 'Uncanny Reflexes with LT147 after Thick Hide', prevented: false, stage: 'declare', ember: true, thickHide: true },
  { cardId: 'H002-010', name: 'Uncanny Reflexes does not use LT147 after a prevented counterattack', prevented: false, stage: 'declare', ember: true, targetProtected: true },
]) test(`${scenario.cardId} ${scenario.name} is chosen by Lyra while Aldric resolves the room Attack`, async ({ browser }, info) => {
  test.setTimeout(120000);
  const contexts = await Promise.all([browser.newContext(), browser.newContext()]);
  const [worker, owner] = await Promise.all(contexts.map(context => context.newPage()));
  const offers = [], strikes = [], submissions = [], results = [], recoveries = [], errors = [], wire = [];
  const record = (direction, recipient, { type, data }) => {
    if (!/^(ENEMY_CHOICE_|ROUND_RESOLVE)/.test(type)) return;
    wire.push({ direction, recipient, type, id: data?.id, stage: data?.lyraStage, option: data?.optionId,
      reason: data?.reason, error: data?.error, round: data?.round ?? data?.state?.game?.round,
      phase: data?.turn?.phase ?? data?.state?.game?.phase });
  };
  const room = `LYRA-${randomUUID()}`;
  try {
    for (const [page, recipient] of [[worker, 'Aldric'], [owner, 'Lyra']]) {
      page.on('websocket', socket => {
        socket.on('framereceived', ({ payload }) => {
          const message = JSON.parse(String(payload));
          record('received', recipient, message);
          if (message.type === 'ENEMY_CHOICE_OFFER1074' && message.data.lyraStage) offers.push({ recipient, ...message.data });
          if (message.type === 'ENEMY_CHOICE_RESULT1074' && message.data.strike) strikes.push({ recipient, ...message.data.strike, dragonfire: message.data.dragonfire,
            ...(message.data.channelAttack1061?{channel:message.data.channelAttack1061}:{}) });
          if(message.type==='ROUND_RESOLVE_REJECTED')errors.push(message.data.reason);
          if(message.type==='ENEMY_CHOICE_RESULT1074'&&message.data.recovery)recoveries.push(message.data.recovery);
        });
        socket.on('framesent', ({ payload }) => {
          const message=JSON.parse(String(payload));
          record('sent', recipient, message);
          if((scenario.thickHide||scenario.lateHeal)&&message.type==='ENEMY_CHOICE_REQUEST1074'&&message.data.lyraStage==='settle-counter')submissions.push(message.data.strike);
          if(scenario.lateHeal&&message.type==='ROUND_RESOLVE_RESULT')results.push(message.data.state.game);
        });
      });
    }
    await Promise.all([open(worker),open(owner)]);
    await worker.evaluate(({ room, scenario, source }) => {
      if(scenario.unprovenHeal){
        const send=WebSocket.prototype.send;
        WebSocket.prototype.send=function(text){
          const message=JSON.parse(text),game=message.data?.state?.game;
          const receipt=game?.dragonfireEmber1061?.Lyra;
          if(message.type!=='ROUND_RESOLVE_RESULT'||!receipt)return send.call(this,text);
          const target=Object.values(game.tiles).flatMap(tile=>tile.enemies).find(enemy=>
            enemy.enemyUid1074===receipt.enemyUid||enemy.roomEnemyId3301===receipt.enemyUid);
          target.hp+=1;
          return send.call(this,JSON.stringify(message));
        };
      }
      const previous = init;
      init = function () {
        const result = previous.apply(this, arguments);
        (0, eval)(`(${source})`)({ ...scenario, openingHand: true });
        return result;
      };
      init(scenario.channel==='arcane'?'Q014':'Q003', ['Aldric', 'Lyra']);
      lobbySetMultiplayerControls('remote', room, 'Aldric');
      mpFreshNewGame32529 = true;
      mpConnect();
    }, { room, scenario, source: seedLyra.toString() });
    await worker.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    await owner.evaluate(room => {
      lobbySetMultiplayerControls('remote', room, 'Lyra');
      mpConnect();
    }, room);
    await owner.waitForFunction(() => mpJoinReady && mpSocket?.readyState === WebSocket.OPEN);
    for (const page of [worker, owner]) await page.evaluate(() => mpSend('LOBBY_READY', { ready: true }));
    await expect.poll(() => worker.evaluate(() => ascendancePartyLobby32759().players.filter(player => player.ready).length)).toBe(2);
    await worker.evaluate(() => partyStart32716());
    for (const page of [worker, owner]) await page.waitForFunction(() => document.body.dataset.ascAdventureActive === '1');
    await owner.evaluate(() => ascRoomTurn33618.claim());
    await owner.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Lyra');
    await owner.evaluate(() => ascRoomTurn33618.end());
    await worker.evaluate(() => ascRoomTurn33618.claim());
    await worker.waitForFunction(() => ascRoomTurn33618.state()?.turnHero === 'Aldric');
    await worker.evaluate(() => ascRoomTurn33618.end());
    if(scenario.stage==='feint'){
      const feint=owner.getByRole('dialog',{name:'Feint',exact:true});
      await expect(worker.getByRole('dialog',{name:'Feint',exact:true})).toHaveCount(0);
      await feint.getByRole('button',{name:'Draw 2 cards, then discard 1',exact:true}).click();
      await expect(feint).toContainText('Choose one card to discard.');
      if(scenario.cancelDiscard)await feint.getByRole('button',{name:'Cancel Feint',exact:true}).click();
      else{
        const chosen=offers.find(offer=>offer.lyraStage==='feint-discard')?.hand.find(card=>card.uid==='draw-b');
        expect(chosen?.uid).toBe('draw-b');
        const discard=feint.getByRole('button',{name:chosen.name,exact:true})
         .filter({has:owner.getByText(chosen.id,{exact:true})});
        await expect(discard).toHaveAccessibleDescription(chosen.id);
        await discard.click();
      }
    }
    if(scenario.stage==='declare'){
      await expect(uncannyReflexesPicker(owner)).toContainText('declares an Attack against Lyra.');
      await expect(uncannyReflexesPicker(worker)).toHaveCount(0);
      const held=await worker.evaluate(lyraState);
      expect(held.hand).toContain('reaction-card');
      expect(held.discard).not.toContain('reaction-card');
      await chooseUncannyReflexes(owner,scenario.decline?'decline':'counter');
    }
    await expect.poll(() => offers.map(offer => offer.lyraStage), { timeout: 25000 }).toEqual(scenario.finalStage ? [scenario.stage, scenario.finalStage] : [scenario.stage]);
    for (const offer of offers) expect(offer).toMatchObject({ hero: 'Lyra', recipient: 'Lyra', responderRole: 'Lyra', resolverRole: 'Aldric' });
    if(scenario.unprovenHeal){
      await expect.poll(()=>errors.length,{timeout:15000}).toBeGreaterThan(0);
      expect(errors).toContain('The Dragonfire Ember target still has the unadjusted Health.');
      expect(recoveries).toEqual([]);
      const strike=strikes[0],target=Object.values(results[0].tiles).flatMap(tile=>tile.enemies)
        .find(enemy=>enemy.roomEnemyId3301===strike.targetId);
      expect(target.hp).toBe(strike.dragonfire.afterHp+1);
      await info.attach('unproven-health',{body:JSON.stringify({strike,errors,targetHp:target.hp}),contentType:'application/json'});
      return;
    }
    if(scenario.lateHeal){
      await expect.poll(()=>recoveries.length,{timeout:15000}).toBe(1);
      for(const page of [worker,owner])await page.waitForFunction(()=>g.round===2&&g.phase==='Hero Phase');
      expect(errors).toEqual([]);
      const strike=strikes[0],result=results[0];
      const target=Object.values(result.tiles).flatMap(tile=>tile.enemies).find(enemy=>enemy.roomEnemyId3301===strike.targetId);
      if(scenario.channel){
        expect(strike.channel).toMatchObject({hero:'Lyra',receipt:{round:1,cardUid:'reaction-card',eventId:strike.eventId}});
        expect(strike.damage).toBe(submissions[0].incoming+2);
        expect(recoveries[0]).toMatchObject({eventId:strike.eventId,targetId:strike.targetId,beforeHp:strike.afterHp,afterHp:strike.afterHp+1});
        expect(target.hp).toBe(recoveries[0].afterHp);
        for(const page of [worker,owner])expect(await page.evaluate(lyraState)).toMatchObject({enemyHp:target.hp,channel:strike.channel.receipt,discard:['reaction-card']});
        await info.attach('channel-with-late-heal',{body:JSON.stringify({strike,recoveries,targetHp:target.hp}),contentType:'application/json'});
        return;
      }
      expect(strike.dragonfire.damage).toBe(1);
      expect(recoveries[0]).toMatchObject({eventId:strike.eventId,targetId:strike.targetId,
        beforeHp:strike.dragonfire.afterHp,afterHp:strike.dragonfire.afterHp+1});
      expect(target.hp).toBe(recoveries[0].afterHp);
      expect(result.adventureLog.some(text=>String(text).includes('TribalBlessing'))).toBe(true);
      for(const page of [worker,owner])expect(await page.evaluate(lyraState)).toMatchObject({enemyHp:target.hp,ember:strike.dragonfire.receipt});
      await info.attach('late-heal',{body:JSON.stringify({strike,recoveries,targetHp:target.hp}),contentType:'application/json'});
      return;
    }
    for (const page of [worker, owner]) await page.waitForFunction(() => g.round === 2 && g.phase === 'Hero Phase');
    const committed = await worker.evaluate(lyraState);
    expect(await owner.evaluate(lyraState)).toEqual(committed);
    if(scenario.decline){
      expect(committed.hp).toBeLessThan(8);
      expect(committed.enemyHp).toBe(20);
      expect(committed.hand).toContain('reaction-card');
      expect(committed.discard).not.toContain('reaction-card');
      expect(strikes).toEqual([]);
      await owner.reload({waitUntil:'domcontentloaded'});
      await owner.waitForFunction(()=>window.ascEnemyRuntime1074?.ready());
      await owner.evaluate(code=>{
        lobbySetMultiplayerControls('remote',code,'Lyra');
        if(!mpConnected())mpConnect();
      },room);
      await owner.waitForFunction(()=>mpJoinReady&&mpConnected()&&document.body.dataset.ascAdventureActive==='1');
      await expect.poll(()=>owner.evaluate(lyraState)).toEqual(committed);
      await info.attach('declined-room-reaction',{body:JSON.stringify({offers,strikes,committed}),contentType:'application/json'});
      return;
    }
    if (scenario.cancelDiscard) {
      expect(committed).toMatchObject({ hp: 8, enemyHp: 20, deck: ['draw-a', 'draw-b', 'left-in-deck'], discard: [] });
      expect(committed.hand).toContain('reaction-card');
    } else {
      expect(committed.discard).toContain('reaction-card');
      expect(committed.hand).not.toContain('reaction-card');
    }
    if (scenario.prevented && !scenario.cancelDiscard) {
      expect(committed).toMatchObject({ hp: 8, enemyHp: 20, deck: ['left-in-deck'], discard: ['draw-b', 'reaction-card'] });
      expect(committed.hand).toContain('draw-a');
    } else if (!scenario.prevented) {
      if(scenario.targetProtected)expect(committed.enemyHp).toBe(20);
      else expect(committed.enemyHp).toBeLessThan(20);
      const usesEmber=scenario.ember&&!scenario.targetProtected;
      const emberDamage=Number(Boolean(usesEmber&&!scenario.thickHide));
      const basicAfter=committed.enemyHp+emberDamage;
      expect(strikes).toEqual([expect.objectContaining({recipient:'Aldric',hero:'Lyra',cardUid:'reaction-card',
        beforeHp:20,afterHp:basicAfter,damage:20-basicAfter})]);
      const strike=strikes[0];
      expect(strike.sourceEnemyId).toBe(strike.targetId);
      if(scenario.thickHide){
        expect(submissions).toHaveLength(1);
        expect(strike.damage).toBe(submissions[0].incoming-1);
      }
      if(usesEmber){
        expect(strike.dragonfire).toMatchObject({hero:'Lyra',targetId:strike.targetId,baseHp:basicAfter,
          afterHp:committed.enemyHp,damage:emberDamage,receipt:{round:1,eventId:strike.eventId,enemyUid:committed.enemyUid}});
        expect(committed.ember).toEqual(strike.dragonfire.receipt);
      }else{
        expect(strike.dragonfire).toBeUndefined();
        expect(committed.ember).toBeUndefined();
      }
    } else expect(strikes).toEqual([]);
    await info.attach('room-reaction', { body: JSON.stringify({ offers, strikes, submissions, committed }), contentType: 'application/json' });
  } catch (error) {
    await info.attach('room-reaction-wire', { body: JSON.stringify(wire.slice(-50)), contentType: 'application/json' });
    throw error;
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
});
