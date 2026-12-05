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

test('EQ118 Fade obeys the canonical Eclipse roll after Attack removes prior Hidden',()=>{
 for(const [die,accepted] of [[1,false],[2,false],[3,true],[6,true]]){
  const {game,first,remote}=fixture();
  const tile=game.tiles['0,0'];
  tile.id='L226';tile.enemies=[first];game.campaign.c6Sunfall=6;
  game.conditions=['Hidden','Blessed'];
  let rolls=0;
  const result=W.damageEnemy(game,first,3,{attackerId:'Aldric',isAttack:true},{random:()=>{rolls++;return (die-1)/6}});
  assert.equal(result.defeated,true);assert.equal(first.hp,0);assert.equal(remote.hp,1);
  assert.equal(rolls,1);assert.equal(tile.eclipseStatusRound1063,game.round);
  assert.equal(S.has(game,'Hidden'),accepted);assert.equal(S.has(game,'Blessed'),true);
  assert.equal(S.has(game.lyra,'Hidden'),false);
  assert.equal(W.damageEnemy(game,first,3,{attackerId:'Aldric',isAttack:true},{random:()=>{throw Error('A duplicate defeat cannot reroll Eclipse')}}).defeated,false);
 }
});

test('EQ118 room Eclipse prediction cannot roll or stamp the pending canonical Fade',()=>{
 const {game,first}=fixture();const tile=game.tiles['0,0'];
 tile.id='L226';tile.enemies=[first];game.campaign.c6Sunfall=6;
 let deferred=0;
 const result=W.damageEnemy(game,first,3,{attackerId:'Aldric',isAttack:true},{
  deferNightglassEclipse:wearer=>{assert.equal(wearer,game);deferred++},
  random:()=>{throw Error('Only authority may draw the Eclipse roll')},
 });
 assert.equal(result.defeated,true);assert.equal(deferred,1);
 assert.equal(S.has(game,'Hidden'),false);assert.equal(tile.eclipseStatusRound1063,undefined);
});
