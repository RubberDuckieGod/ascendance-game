// Present the authoritative Skewer choice to the Hero who made the Lance Attack.
(function (root) {
  'use strict';

  const gameNow = () => root.__ascGetGame?.();
  const roomNow = () => typeof mpMode !== 'undefined' && mpMode === 'remote' && typeof mpRoom !== 'undefined' ? mpRoom : null;
  const ready = () => typeof mpJoinReady !== 'undefined' && mpJoinReady && root.mpConnected?.();
  const heroNow = room => room && typeof mpRole !== 'undefined' ? mpRole : root.controlledHero?.();
  let prompting = null;

  function currentOffer() {
    const game = gameNow(), rules = root.ascDragonLanceSkewer1061, room = roomNow();
    const hero = heroNow(room);
    if (!game || !rules || !hero || (room || game.roomAuthority3300) && (!room || !ready() || !root.mpCanControl?.(hero))) return null;
    const offer = rules.pending(game, hero);
    return offer ? { game, rules, scope: root.ascEnemyWorld1074.scope(game), room, hero, offer } : null;
  }

  function busy(hero) {
    const game = gameNow(), rules = root.ascDragonLanceSkewer1061, room = roomNow();
    hero ??= heroNow(room);
    if (!game || !rules || !hero) return false;
    return Boolean(rules.pending(game, hero) || prompting?.hero === hero && prompting.room === room &&
      (room ? prompting.scope === root.ascEnemyWorld1074.scope(game) : prompting.game === game));
  }

  function render() {
    if (prompting || !root.ascGameChoice) return;
    const opening = currentOffer();
    if (!opening) return;
    prompting = opening;
    queueMicrotask(() => resolve(opening));
  }

  async function resolve(opening) {
    const { game, hero, rules, room, scope, offer } = opening;
    const controller = new AbortController(), { signal } = controller;
    const current = () => {
      if (signal.aborted) return null;
      const now = currentOffer();
      return now && now.rules === rules && now.hero === hero && now.room === room && now.scope === scope &&
        now.offer.id === offer.id && now.offer.from === offer.from && (room || now.game === game) ? now : null;
    };
    const timer = setInterval(() => { if (!current()) controller.abort(); }, 100);
    let result;
    try {
      const start = current();
      if (!start) return;
      const destinations = start.offer.destinations;
      const tileKey = await chooseDestination(destinations, signal);
      const live = current();
      if (!live) return;
      const selected = destinations.find(move => move.tileKey === tileKey);
      if (tileKey && !selected) return;
      const entryChoices = selected ? await chooseEntry(live.game, hero, selected.tileKey, signal) : null;
      const final = current();
      if (!final) return;
      const chosen = entryChoices ? selected : null;
      if (chosen && !final.offer.destinations.some(move => move.tileKey === chosen.tileKey && move.cost === chosen.cost)) {
        root.log?.('The Skewer Move changed. Choose an available Location.');
        return;
      }
      const request = { offerId: offer.id, tileKey: chosen?.tileKey ?? null };
      if (chosen) request.entryChoices = { [hero]: entryChoices };
      result = room ? await root.ascMechanics33621.command(rules.op, request, hero) : await settleSolo(final.game, rules, hero, request);
      if (result?.error && !room) root.log?.(result.error);
    } catch (error) {
      root.log?.(error.message);
    } finally {
      clearInterval(timer);
      controller.abort();
      if (prompting === opening) prompting = null;
      if (result && !result.error && !room && gameNow() === game) root.ascMechanics33621?.localPendingExtra?.(hero);
      root.render?.();
      if (result && !result.error && !room && gameNow() === game) root.mpScheduleState?.();
    }
  }

  async function chooseDestination(destinations, signal) {
    const moves = destinations.map(move => ({
      id: move.tileKey,
      label: move.name,
      description: move.cost ? `${move.cost} additional Action${move.cost === 1 ? '' : 's'}` : '0 Actions',
    }));
    if (!moves.length) {
      await root.ascGameChoice.choose({ title: 'Dragon Lance — Skewer', message: 'No connected Location is currently legal.',
        options: [{ id: 'decline', label: 'Decline free Move' }], cancelLabel: null, signal });
      return null;
    }
    return root.ascGameChoice.choose({ title: 'Dragon Lance — Skewer', message: 'Choose a connected Location for the free Move.',
      options: moves, cancelLabel: 'Decline free Move', signal });
  }

  async function chooseEntry(game, hero, tileKey, signal) {
    const { fog, wildGrowth } = root.ascQuickStrike1061.entryOptions(game, hero, tileKey);
    const choices = {};
    if (fog) {
      choices.fog = await root.ascGameChoice.choose({ title: 'Foggy Meadow', message: 'Choose your Hidden Movement benefit.',
        options: [{ id: 'Hidden', label: 'Gain Hidden' }, { id: 'Armor', label: 'Gain +1 Armor' }],
        cancelLabel: 'Decline free Move', signal });
      if (!choices.fog) return null;
    }
    if (wildGrowth) choices.wildGrowth = await root.ascGameChoice.confirm({ title: 'Wild Growth',
      message: `Give ${root.heroDisplayName(hero)} Regenerating?`, acceptLabel: 'Grant Regenerating',
      declineLabel: 'Skip Regenerating', signal });
    return choices;
  }

  async function settleSolo(game, rules, hero, request) {
    const trial = structuredClone(game), messages = [];
    const result = rules.answer(trial, hero, request, { commandId: root.crypto.randomUUID(),
      log: message => messages.push(message), random: Math.random });
    if (result.error) return result;
    for (const field of Object.keys(game)) if (!Object.hasOwn(trial, field)) delete game[field];
    Object.assign(game, trial);
    for (const message of messages) root.log?.(message);
    await processSoloEntry(game, hero, result);
    return result;
  }

  async function processSoloEntry(game, hero, result, skewerActivationToken) {
    for (const entry of result.enemyEntries1074 || []) {
      const [x, y] = entry.fromKey.split(',').map(Number), [tx, ty] = entry.toKey.split(',').map(Number);
      root.ascPartyResourceEntry1058?.(entry.hero, { x, y }, { x: tx, y: ty });
    }
    if (result.entryReceipt) {
      const healing = root.ascHealingSummons33627;
      await healing?.resolvePassives(hero);
      if (gameNow() === game) await healing?.processEntry(result.entryReceipt, { skewerActivationToken });
    }
  }

  async function chooseEnemyActivation(game, hero, activationToken, isLive) {
    const rules = root.ascDragonLanceSkewer1061;
    const turn = rules.enemyTurn(game, activationToken), offer = rules.pending(game, hero, turn);
    if (!offer || !isLive()) return;
    const controller = new AbortController(), { signal } = controller;
    const current = () => !signal.aborted && isLive() && rules.pending(game, hero, rules.enemyTurn(game, activationToken))?.id === offer.id;
    const timer = setInterval(() => { if (!current()) controller.abort(); }, 100);
    try {
      const tileKey = await chooseDestination(offer.destinations, signal);
      if (!current()) return;
      const entryChoices = tileKey ? await chooseEntry(game, hero, tileKey, signal) : null;
      if (!current()) return;
      const request = { offerId: offer.id, tileKey: entryChoices ? tileKey : null };
      if (entryChoices) request.entryChoices = { [hero]: entryChoices };
      // The Enemy resolver still holds references to the live figures and tiles.
      const result = rules.answer(game, hero, request, { activationToken, commandId: offer.id, log: root.log, random: Math.random });
      if (result.error) {
        root.log?.(result.error);
        rules.answer(game, hero, { offerId: offer.id, tileKey: null }, { activationToken });
        return;
      }
      await processSoloEntry(game, hero, result, activationToken);
      if (gameNow() === game) root.render?.();
      return result;
    } finally {
      clearInterval(timer);
      controller.abort();
    }
  }

  function applyEnemyActivation(game, hero, hit, accepted) {
    const rules = root.ascDragonLanceSkewer1061;
    const { activationToken, attackId, enemyId, tileKey, entryChoices } = accepted;
    if (activationToken !== hit.activationToken || attackId !== hit.attack.eventId || enemyId !== hit.enemyId)
      throw Error('The approved Skewer choice does not match this counterattack.');
    const offer = rules.offer(game, hit.attack, hit.result, { attackId, enemyId, hpBefore: hit.hpBefore, activationToken });
    if (!offer) throw Error('The approved Skewer choice is no longer available.');
    const result = rules.answer(game, hero, { offerId: offer.id, tileKey, entryChoices }, { activationToken, commandId: attackId, log: root.log });
    if (result.error) throw Error(result.error);
    return result;
  }

  root.ascDragonLanceSkewerRuntime1061 = { render, busy, chooseEnemyActivation, applyEnemyActivation };
})(window);
