'use strict';

const { createHash } = require('node:crypto');
const Status = require('../public/status-rules-33627.js');
const TooAngry = require('../public/too-angry-to-fall-1061.js');

const field = 'garrukStatusOffer1061';
const hero = 'Garruk';

function possible(game, side) {
 const unit = Status.body(game, hero);
 const sources = side === 'start' ? ['Bleeding', 'Poisoned'] : ['Burning'];
 return Number(unit?.hp) > 0 && Number(unit.hp) <= sources.length &&
  sources.some(status => Status.has(unit, status)) &&
  !TooAngry.priorUse(game) && Status.actionError(unit, { duringTurn: false }) === null;
}

function fingerprint(game, turn, heroSeq, resourceSeq) {
 const unit = Status.body(game, hero);
 return createHash('sha256').update(JSON.stringify([
  TooAngry.scope(game), turn.round, turn.activationSeq, turn.seq, turn.turnHero,
  turn.started?.[hero], turn.passed?.[hero], turn.startSeqByHero?.[hero],
  turn.actions?.[hero], heroSeq, resourceSeq, unit?.hp, unit?.actions,
  unit?.attackOnlyActions, unit?.conditions, unit?.statusActivation33627,
  unit?.hand?.map(card => card.uid), game.equipped?.[hero],
 ])).digest('hex');
}

function resolution(game, side, token, select) {
 let spent = 0;
 function beforeStatusDefeat(status, loss, startActions) {
  const unit = Status.body(game, hero);
  if (loss.unit !== unit) return false;
  const saved = unit.actions;
  if (side === 'start') unit.actions = startActions - spent;
  try {
   const sourceId = status;
   const lossId = token + ':' + side + ':' + status;
   const accept = TooAngry.decideAtLethalDamage(game, {
    sourceId, lossId, choose: option => select({ ...option, side, token }),
   })(loss);
   if (accept) spent++;
   return accept;
  } finally {
   if (side === 'start') unit.actions = saved;
  }
 }
 return { beforeStatusDefeat, spent: () => spent };
}

function sameHit(offer, hit) {
 return ['cardUid', 'before', 'damage', 'sourceId', 'lossId', 'side', 'token'].every(key => offer[key] === hit[key]);
}

function preserve(before, next, { freshAttempt = false } = {}) {
 if (!freshAttempt && TooAngry.scope(before) === TooAngry.scope(next) && before[field]) next[field] = { ...before[field] };
 else delete next[field];
}

module.exports = { field, hero, possible, fingerprint, resolution, sameHit, preserve };
