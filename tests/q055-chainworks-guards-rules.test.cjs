'use strict';

const test=require('node:test'),assert=require('node:assert/strict');
const world=require('../public/enemy-world-v1074.js');

function maelstrom(heroes=['Rowan','Mira']){
 return {round:3,phase:'Hero Phase',partyHeroes:heroes,
  heroRuntimeStates:Object.fromEntries(heroes.map(hero=>[hero,{x:0,y:-1,hp:10}])),
  campaign:{currentQuest:'Q055',activeEvent:'WE019',day:1,c56Quest:{id:'Q055',resolved:false,counters:{storm:4},flags:{revealed:{L189:true}}}},
  tiles:{'0,-1':{id:'L189',revealed:true,enemies:[]},'0,0':{id:'L186',revealed:true,enemies:[]}}};
}

test('Q055 reveals one authored Chainworks guard roster, with Stormray reinforcements for larger parties',()=>{
 const heroes=['Rowan','Mira','Garruk','Asha'];
 for(const size of [1,2,3,4]){
  const g=maelstrom(heroes.slice(0,size)),tile=g.tiles['0,-1'];
  const expected=['E104',...(size>=3?['E101']:[]),'E102',...(size>=4?['E101']:[])];
  assert.equal(world.q055RevealChainworks(g,'0,0').changed,false);
  tile.revealed=false;
  assert.equal(world.q055RevealChainworks(g,'0,-1').changed,false);
  tile.revealed=true;
  const result=world.q055RevealChainworks(g,'0,-1'),flags=g.campaign.c56Quest.flags;
  assert.equal(result.changed,true);
  assert.deepEqual(tile.enemies.map(world.enemyId),expected);
  assert.equal(new Set(result.guardIds).size,expected.length);
  assert.equal(flags.q055RevealStorm,4);
  assert.deepEqual(flags.q055DefeatedGuards,[]);
  assert.equal(world.q055RevealChainworks(g,'0,-1').changed,false);
  assert.equal(tile.enemies.length,expected.length);
 }
 const g=maelstrom();g.campaign.c56Quest.counters.storm=8;
 assert.equal(world.q055RevealChainworks(g,'0,-1').changed,false);
});

test('Q055 records an actual moved guard defeat and ignores an ordinary snapshot edit',()=>{
 const g=maelstrom(),result=world.q055RevealChainworks(g,'0,-1'),tile=g.tiles['0,-1'];
 const guard=tile.enemies.shift();g.tiles['0,0'].enemies.push(guard);
 guard.roomEnemyId3301='room-guard-id';
 assert.equal(world.q055IsGuard(g,guard),true);
 assert.equal(world.damageEnemy(g,guard,300).defeated,true);
 world.q055RecordGuardDefeat(g,guard);
 const flags=g.campaign.c56Quest.flags;
 assert.deepEqual(flags.q055DefeatedGuards,[result.guardIds[0]]);
 const proposed=structuredClone(g),proposedFlags=proposed.campaign.c56Quest.flags;
 proposedFlags.q055DefeatedGuards=[...proposedFlags.q055Guards];
 delete proposedFlags.q055RevealStorm;
 world.preserve(g,proposed);
 assert.deepEqual(proposedFlags.q055DefeatedGuards,[result.guardIds[0]]);
 assert.equal(proposedFlags.q055RevealStorm,4);
 const phase=structuredClone(g);phase.round++;
 assert.equal(world.q055ValidateGuardPhase(g,phase),null);
 phase.campaign.c56Quest.flags.q055DefeatedGuards.push(result.guardIds[1]);
 assert.match(world.q055ValidateGuardPhase(g,phase),/actual defeats/);
});

test('Q055 recovers an older intact Chainworks guard roster without respawning defeated or missing enemies',()=>{
 const g=maelstrom(),tile=g.tiles['0,-1'];
 assert.equal(world.q055RecoverChainworksGuards(g),false);
 tile.enemies=[{enemyId:'E104',enemyUid1074:'legacy-herald',hp:6},{enemyId:'E102',enemyUid1074:'legacy-kraken',hp:0}];
 assert.equal(world.q055RecoverChainworksGuards(g),true);
 assert.deepEqual(g.campaign.c56Quest.flags.q055Guards,['legacy-herald','legacy-kraken']);
 assert.deepEqual(g.campaign.c56Quest.flags.q055DefeatedGuards,['legacy-kraken']);
 assert.deepEqual(tile.enemies.map(enemy=>enemy.hp),[6,0]);
 assert.equal(world.q055RecoverChainworksGuards(g),false);
});
