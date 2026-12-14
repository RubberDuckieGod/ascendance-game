'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('../public/enemy-world-v1074.js');
const S = require('../public/status-rules-33627.js');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
function source(name, next) {
 const start = html.indexOf(`function ${name}(`);
 const end = html.indexOf(`function ${next}(`, start + 1);
 assert.ok(start >= 0 && end > start, `Missing Seraphine runtime section: ${name}`);
 return html.slice(start, end);
}

function fixture() {
 const enemy = { name: 'Enemy', hp: 15, armor: 3, conditions: [] };
 const game = {
  round: 3, phase: 'Hero Phase', partyHeroes: ['Seraphine', 'Lyra', 'Aldric'],
  seraphine: { hp: 7, maxHp: 10, x: 0, y: 0, actions: 3 },
  lyra: { hp: 8, x: 1, y: 0 }, hero: { x: 2, y: 0 }, hp: 12,
 };
 const browser = {
  g: game, window: { ascEnemyWorld1074: W }, ascStatusRules33627: S,
  legacyHandAttacks1061: { Seraphine: new Set(['Avenging Light', 'Smite Evil']) },
  controlledHero: () => 'Seraphine', heroDefeated: () => false, busy: () => false,
  heroPos: hero => S.position(game, hero), isPartyHero: hero => game.partyHeroes.includes(hero),
  seraphineBaseAttackValue: () => 2, legacyEquipmentAttackBonus: () => 0,
  effArmor: target => target.armor, heroHasCondition: () => false,
  clearHiddenOnAttack() {}, log() {}, render() {}, mpScheduleState() {},
  findE: () => null, q001AfterEnemyDefeat() {},
  discardSeraphineCard: card => { game.seraphineDiscard = [card.uid]; },
  healHeroBy: (hero, amount) => { game.seraphine.hp += amount; },
 };
 vm.createContext(browser);
 vm.runInContext([
  source('seraphineAttackEnemy', 'seraphineOathbound'),
  source('enemyDamagedHeroThisRound', 'chooseHarmfulHeroAtSeraphine'),
  source('finishSeraphineCard1061', 'renderSeraphineHand'),
  html.match(/^function markEnemyHeroDamage\([^\n]+/m)[0],
 ].join('\n'), browser);
 const noteHit = (hero, damage, target = enemy) => browser.markEnemyHeroDamage(target, hero, damage);
 const play = (name = 'Avenging Light', target = enemy) => {
  const smite = name === 'Smite Evil';
  browser.playSeraphineCard({ id: smite ? 'H006-003' : 'H006-019', uid: 'held-copy', name, speed: 'Action', cost: smite ? 1 : 2 },
   { targets: [target] });
 };
 return { enemy, game, noteHit, play, browser };
}

for (const { title, hits, enabled, rollover } of [
 { title: 'another Hero first and Seraphine last', hits: [['Lyra', 1], ['Seraphine', 1]], enabled: true },
 { title: 'Seraphine alone', hits: [['Seraphine', 1]], enabled: false },
 { title: 'a prevented hit on an ally', hits: [['Lyra', 0]], enabled: false },
 { title: 'damage from a previous Round', hits: [['Lyra', 1]], enabled: false, rollover: true },
]) test(`H006-019 Avenging Light Armor and recovery after ${title}`, () => {
 const { enemy, game, noteHit, play } = fixture();
 for (const [hero, damage] of hits) noteHit(hero, damage);
 if (rollover) game.round++;
 play();
 assert.deepEqual([15 - enemy.hp, game.seraphine.hp], enabled ? [5, 8] : [2, 7]);
 assert.equal(game.seraphine.actions, 1);
 assert.deepEqual(game.seraphineDiscard, ['held-copy']);
});

test('H006-019 Avenging Light uses only the target’s recorded damage and its saved recipients', () => {
 const { enemy, game, noteHit, play } = fixture();
 const other = structuredClone(enemy);
 noteHit('Lyra', 1, other);
 noteHit('Aldric', 1, other);
 noteHit('Seraphine', 1, other);
 const restored = JSON.parse(JSON.stringify(other));
 assert.deepEqual(new Set(restored.heroDamageRecipients1061.heroes), new Set(game.partyHeroes));
 assert.equal(W.avengingLightQualified1061(game, restored), true);
 play('Avenging Light', enemy);
 assert.deepEqual([enemy.hp, game.seraphine.hp], [13, 7]);
});

test('H006-019 Avenging Light older records prove only their recorded recipient', () => {
 const { enemy, game, noteHit } = fixture();
 enemy.damagedHeroRound = game.round;
 assert.equal(W.avengingLightQualified1061(game, enemy), false);
 enemy.lastDamagedHero = 'Seraphine';
 assert.equal(W.avengingLightQualified1061(game, enemy), false);
 enemy.lastDamagedHero = 'Lyra';
 assert.equal(W.avengingLightQualified1061(game, enemy), true);
 noteHit('Seraphine', 1);
 assert.equal(W.avengingLightQualified1061(game, enemy), true);
});

test('H006-003 Smite Evil keeps its any-Hero trigger after a self-only hit', () => {
 const { enemy, game, noteHit, play } = fixture();
 enemy.armor = 1;
 noteHit('Seraphine', 2);
 play('Smite Evil');
 assert.deepEqual([enemy.hp, game.seraphine.hp, game.seraphine.actions], [13, 7, 2]);
});

for(const hurtHero of ['leader','bodyguard']) test(`H006-003 Smite Evil uses the actual E018 redirect after damage by the ${hurtHero}`, () => {
 const { game, noteHit, play, browser } = fixture();
 game.tiles = {'0,0': {id:'L021',name:'Goblin Throne Room',enemies:[]}};
 game.campaign = {currentQuest:'Q012',activeEvent:'WE004',day:1};
 const tile = game.tiles['0,0'];
 for(const enemyId of ['E032','E018'])
  W.apply(game,{type:'spawn',enemyId,key:'0,0',count:1,sourceId:'Q012',sourceUid:'setup',ability:'Q012.Setup'});
 const [leader,bodyguard] = tile.enemies;
 const source = hurtHero==='leader'?leader:bodyguard;
 const beforeHero = game.lyra.hp;
 const loss = S.heroDamage(game,'Lyra',1);
 assert.equal(game.lyra.hp,beforeHero-1);
 noteHit('Lyra',loss,source);
 const hero='Seraphine',base=5;
 browser.seraphineBaseAttackValue = () => base;
 browser.effArmor = enemy => W.effectiveEnemyArmor(game,enemy);
 const attack = browser.seraphineAttackEnemy;
 browser.seraphineAttackEnemy = (chosen, ...args) => {
  assert.equal(chosen,leader);
  const quote = W.A.redirectTarget(W.context(game,chosen),{attackerId:hero,isAttack:true});
  assert.equal(quote.ability,'E018.ShieldTheChieftain');
  const actual = W.find(game,quote.redirectUid,false)?.en;
  assert.equal(actual,bodyguard);
  return attack(actual,...args);
 };
 const beforeLeader=leader.hp,beforeGuard=bodyguard.hp,armor=browser.effArmor(bodyguard);
 assert.ok(base-armor>0);
 play('Smite Evil',leader);
 assert.equal(leader.hp,beforeLeader);
 assert.equal(beforeGuard-bodyguard.hp,base-armor+Number(source===bodyguard));
 assert.deepEqual([game.seraphine.actions,game.seraphineDiscard],[2,['held-copy']]);
});

for(const {title,roundAdvance,damage} of [
 {title:'a real hit from a previous Round',roundAdvance:true,damage:2},
 {title:'a fully prevented hit this Round',roundAdvance:false,damage:0},
]) test(`H006-003 Smite Evil makes only its base Attack after ${title}`, () => {
 const { enemy, game, noteHit, play } = fixture();
 enemy.armor = 1;
 noteHit('Lyra', damage);
 if (roundAdvance) game.round++;
 play('Smite Evil');
 assert.deepEqual([enemy.hp, game.seraphine.hp, game.seraphine.actions], [14, 7, 2]);
 assert.deepEqual(game.seraphineDiscard, ['held-copy']);
});

test('H006-003 Smite Evil qualifies after the exact paid Q060 Heartshock from its Enemy this Round', () => {
 const { game, play, browser } = fixture();
 browser.seraphineBaseAttackValue = () => 5;
 game.round = 3;
 game.activeHero = 'Seraphine';
 game.hero.x = 0;
 game.lyra.x = 0;
 const chainId = 'L198#0';
 const objectives = Object.fromEntries([chainId, 'L198#1', 'L198#2'].map(id => [id, {loc:'L198',hp:2,max:2,kind:'Deep Chain',label:'Deep Chain'}]));
 game.campaign = { instanceId32537:'smite-heartshock-q060',day:2,currentQuest:'Q060',activeEvent:'WE020',questStatus:{Q060:'Available'},
  c56Quest:{id:'Q060',resolved:false,counters:{},flags:{revealed:{L198:true},transformed:false,q060ChainCount:3,q060PartySize:3},objectives} };
 game.tiles = {'0,0':{id:'L198',name:'Leviathan Heart',edges:{E:true},revealed:true,enemies:[]},
  '1,0':{id:'L197',name:'Deepheart Gate',edges:{W:true},revealed:true,enemies:[]}};
 W.apply(game,{type:'spawn',enemyId:'E105',key:'0,0',count:1,sourceId:'Q060',sourceUid:'setup',ability:'Q060.Setup'});
 const [serik] = game.tiles['0,0'].enemies;
 assert.equal(W.q060BindOpening(game,'0,0'),true);
 W.damageEnemy(game,serik,40,{isAttack:true,attackerId:'Aldric',eventId:'printed-attack'});
 const [heart] = game.tiles['0,0'].enemies;
 assert.equal(W.enemyId(heart),'E106');
 assert.equal(heart.hp,44);
 const partyHp = () => Object.fromEntries(W.party(game).map(hero => [hero, S.body(game,hero).hp]));
 const before = partyHp();
 const paid = W.resolveQ060DeepChain(game,'Seraphine',{tileKey:'0,0',chainId});
 assert.equal(paid.error,undefined);
 assert.deepEqual([paid.cost,paid.damage,paid.afterHp,game.seraphine.actions],[1,1,1,2]);
 assert.equal(paid.affectedHeroes.length,1);
 const [victim] = paid.affectedHeroes;
 const after = partyHp();
 assert.deepEqual(after,{...before,[victim]:before[victim]-1});
 assert.equal(heart.enemyState1074?.receipts?.Heartshock,'3');
 const armor = W.effectiveEnemyArmor(game,heart);
 const expected = [3, victim, 44-(5+1-armor)];
 play('Smite Evil',heart);
 assert.deepEqual([heart.heroDamageRecipients1061?.round??null,heart.heroDamageRecipients1061?.heroes[0]??null,heart.hp],expected);
 assert.equal(game.seraphine.actions,1);
 assert.deepEqual(game.seraphineDiscard,['held-copy']);
});

for(const {title,changes={},prevented=false} of [
 {title:'a mismatched Enemy source',changes:{sourceId:'E105',ability:'E105.Heartshock'}},
 {title:'a missing physical Enemy source',changes:{sourceUid:'unknown-sources-do-not-qualify'}},
 {title:'a hazard whose Enemy attribution is not established',changes:{hazard:true}},
 {title:'an entirely prevented direct Enemy effect',prevented:true},
]) test(`H006-003 Smite Evil records no source damage for ${title}`, () => {
 const { enemy, game, play } = fixture();
 enemy.enemyId = 'E106';
 enemy.armor = 1;
 game.tiles = {'0,0': {id:'L198',name:'Leviathan Heart',enemies:[enemy]}};
 if (prevented) game.lyra.conditions = ['Protected'];
 W.apply(game,{type:'damage',sourceId:'E106',sourceUid:W.uid(game,enemy),ability:'E106.Heartshock',
  amount:1,targetId:'Lyra',...changes});
 assert.equal(game.lyra.hp,prevented?8:7);
 assert.equal(enemy.heroDamageRecipients1061,undefined);
 play('Smite Evil');
 assert.equal(enemy.hp,14);
});
