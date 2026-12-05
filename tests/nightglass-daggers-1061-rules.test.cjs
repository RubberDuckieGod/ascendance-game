'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../public/status-rules-33627.js');
const W = require('../public/enemy-world-v1074.js');

function fixture() {
 const enemy = roomId => ({...structuredClone(W.C.get('E001')), enemyId: 'E001', roomEnemyId3301: roomId, hp: 1, conditions: []});
 const first = enemy('first'), second = enemy('second'), remote = enemy('remote');
 const game = {
  round: 2, phase: 'Hero Phase', activeHero: 'Aldric', partyHeroes: ['Aldric','Lyra'],
  hero: {x: 0, y: 0}, hp: 10, actions: 3, conditions: [], lyra: {x: 0, y: 0, hp: 8, actions: 3, conditions: []},
  campaign: {currentQuest: 'Q003', day: 1}, equipped: {Aldric: {Weapon: 'EQ118'}, Lyra: {Weapon: 'EQ037'}},
  tiles: {'0,0': {id: 'L001', enemies: [first,second]}, '1,0': {id: 'L003', enemies: [remote]}},
 };
 return {game,first,second,remote};
}
const hit = (game, enemy, attackerId, extra = {}) => W.damageEnemy(game,enemy,3,{attackerId,isAttack:true,...extra});

test('EQ118 Fade requires a real isolated Enemy defeat even with a living allied Hero present', () => {
 const {game,first,second,remote} = fixture();
 assert.equal(hit(game,first,'Aldric').defeated,true);
 assert.equal(S.has(game,'Hidden'),false);
 assert.equal(hit(game,second,'Aldric').defeated,true);
 assert.equal(S.has(game,'Hidden'),true);
 assert.equal(S.has(game.lyra,'Hidden'),false);
 assert.equal(remote.hp,1);
 S.remove(game,'Hidden');
 assert.equal(hit(game,second,'Aldric').defeated,false);
 assert.equal(S.has(game,'Hidden'),false);
});

test('EQ118 only recognizes the active main Weapon and the credited Hero', () => {
 for(const scenario of ['offhand','carried','disarmed','different Hero','enemy source']) {
  const {game,first} = fixture();
  game.tiles['0,0'].enemies = [first];
  let attacker = 'Aldric';
  if(scenario==='offhand')game.equipped.Aldric = {Weapon:'EQ037',Offhand:'EQ118'};
  if(scenario==='carried'){
   game.equipped.Aldric = {Weapon:'EQ037'};
   game.inventory = {Aldric:[{kind:'equipment',id:'EQ118',qty:1}]};
  }
  if(scenario==='disarmed')game.conditions.push('Disarmed');
  if(scenario==='different Hero')attacker='Lyra';
  const attribution = scenario==='enemy source'?{attackerKind:'enemy'}:{};
  game.conditions.push('Hidden');
  S.heroStart(game,'Aldric',{token:'test'});
  S.remove(game,'Hidden');
  if(scenario==='offhand'||scenario==='carried'||scenario==='disarmed')assert.equal(S.takeOpeningCut(game,'Aldric'),0,scenario);
  assert.equal(hit(game,first,attacker,attribution).defeated,true,scenario);
  assert.equal(S.has(game,'Hidden'),false,scenario);
  assert.equal(S.has(game.lyra,'Hidden'),false,scenario);
 }
});
