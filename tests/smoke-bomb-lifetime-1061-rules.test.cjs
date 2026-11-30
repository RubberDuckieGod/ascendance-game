'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const status = require('../public/status-rules-33627.js');
const mechanics = require('../public/mechanics-rules-33621.js');
const moves = require('../public/healing-summons-rules-33627.js');
const firstVisit = require('../public/first-visit-rules-v1061.js');

const row = qty => ({id:'LT015', kind:'loot', key:'loot:LT015', qty});
const use = game => mechanics.action(game, 'Aldric', 'SMOKE_BOMB_1061', {itemKey:'loot:LT015'});
const turn = 'smoke:Q003:2:0:3:Aldric:1';

function fixture(){
 const game = {partyHeroes:['Aldric','Lyra'], phase:'Hero Phase', round:3, activeHero:'Aldric', hp:12, actions:3,
  hero:{x:0,y:0}, lyra:{x:0,y:0,hp:8,actions:3}, inventory:{Aldric:[row(2)]}, lootDiscard:['LT002'],
  campaign:{currentQuest:'Q003',instanceId32537:'smoke',day:2}, tiles:{'0,0':{id:'L000',name:'Stonebrook',enemies:[{hp:8}]},
   '1,0':{id:'L001',enemies:[{hp:5}]}},
 };
 status.heroStart(game,'Aldric',{token:turn});
 return game;
}

test('LT015 applies only to the selected Location during the exact current turn',()=>{
 const game=fixture(), tile=game.tiles['0,0'];
 assert.match(moves.moveError(game,'Aldric'),/Engaged/);
 assert.equal(use(game).cost,1);
 assert.deepEqual(tile.smokeBombTurn1061,{hero:'Aldric',token:turn,round:3,scope:'["smoke","Q003",2,null,0,3]'});
 assert.equal(game.actions,2);
 assert.deepEqual(game.lootDiscard,['LT002','LT015']);
 assert.deepEqual(game.inventory.Aldric,[row(1)]);
 assert.equal(moves.moveError(game,'Aldric'),null);
 assert.equal(moves.moveError(game,'Lyra'),null,'an allied Hero can voluntarily move when another effect permits movement during this turn');
 game.lyra.x=1;
 assert.match(moves.moveError(game,'Lyra'),/Engaged/);
 game.lyra.x=0;
 game.lyra.conditions=['Rooted'];
 assert.match(moves.moveError(game,'Lyra'),/Rooted/);
 game.lyra.conditions=[];
 status.heroEnd(game,'Aldric',{token:turn});
 assert.equal(tile.smokeBombTurn1061,undefined);
 assert.equal(game.actions,2,'ending the turn preserves the Actions held for Reactions');
 game.activeHero='Lyra';status.heroStart(game,'Lyra',{token:'next-hero'});
 assert.match(moves.moveError(game,'Lyra'),/Engaged/);
});

test('room scope and snapshots preserve only active authority, and legacy Round markers grant no movement',()=>{
 const game=fixture();
 game.roomAuthority3300={turnHero:'Aldric',round:3,started:{Aldric:true}};
 const tile=game.tiles['0,0'];tile.smokeBombRound=game.round;
 assert.equal(status.smokeAllowsMove(game,tile),false);
 assert.equal(use(game).cost,1);
 const restored=JSON.parse(JSON.stringify(game));
 assert.equal(status.smokeAllowsMove(restored,restored.tiles['0,0']),true);
 const patch=structuredClone(game);delete patch.tiles['0,0'].smokeBombTurn1061;
 patch.tiles['1,0'].smokeBombTurn1061=structuredClone(tile.smokeBombTurn1061);
 status.preserveSmoke(game,patch);
 assert.deepEqual(patch.tiles['0,0'].smokeBombTurn1061,tile.smokeBombTurn1061);
 assert.equal(patch.tiles['1,0'].smokeBombTurn1061,undefined);
 for(const reset of [g=>{g.campaign.day++},g=>{g.campaign.questAttempt=2},g=>{g.questTransitionAuthority33626={epoch:1}}]){
  const later=structuredClone(game);reset(later);
  assert.equal(status.smokeAllowsMove(later,later.tiles['0,0']),false);
  status.preserveSmoke(game,later);
  assert.equal(later.tiles['0,0'].smokeBombTurn1061,undefined);
 }
 game.roomAuthority3300.turnHero=null;
 assert.equal(status.smokeAllowsMove(game,tile),false);
 status.preserveSmoke(game,patch);
 assert.deepEqual(patch.tiles['0,0'].smokeBombTurn1061,tile.smokeBombTurn1061);
 game.roomAuthority3300.turnHero='Lyra';
 status.preserveSmoke(game,patch);
 assert.equal(patch.tiles['0,0'].smokeBombTurn1061,undefined);
 game.roomAuthority3300.turnHero='Aldric';
 game.roomAuthority3300.resolving=true;
 assert.equal(status.smokeAllowsMove(game,tile),false);
 status.preserveSmoke(game,patch);
 assert.equal(patch.tiles['0,0'].smokeBombTurn1061,undefined);
});

test('invalid use preserves both inventory and Actions, and a free use consumes its once-use waiver',()=>{
 for(const modify of [g=>{g.actions=0},g=>{g.activeHero='Lyra'},g=>{g.campaign.downtime=true},g=>{g.passedHeroes32521={Aldric:true}},g=>{g.inventory.Aldric=[]}]){
  const game=fixture();modify(game);const before=structuredClone(game);
  assert.ok(use(game).error);
  assert.deepEqual(game,before);
 }
 const free=fixture();free.freeConsumable32526=true;free.inventory.Aldric[0].qty='2';
 assert.equal(use(free).cost,0);
 assert.equal(free.actions,3);
 assert.equal(free.freeConsumable32526,false);
 assert.deepEqual(free.inventory.Aldric,[row(1)]);
});

test('the printed L010 free consumable uses the same turn scope and spends no base Action',()=>{
 const game=fixture(),tile=game.tiles['0,0'];
 tile.id='L010';tile.enemies=[];
 const run=(action,fields)=>firstVisit.execute(game,'Aldric',{feature:'L010',action,...fields});
 assert.equal(firstVisit.entry(game,'0,0','Aldric'),true);
 assert.equal(run('choose',{option:0,target:'Aldric'}).pending.kind,'i');
 assert.equal(run('pick',{indices:[0]}).resolved,true);
 assert.equal(status.smokeAllowsMove(game,tile),true);
 assert.equal(game.actions,3);
 assert.deepEqual(game.inventory.Aldric,[row(1)]);
 assert.deepEqual(game.lootDiscard,['LT002','LT015']);
 status.heroEnd(game,'Aldric',{token:turn});
 assert.equal(status.smokeAllowsMove(game,tile),false);
});
