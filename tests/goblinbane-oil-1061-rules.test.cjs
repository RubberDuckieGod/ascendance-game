'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crafting = require('../public/downtime-rules-33622.js');
const oil = require('../public/goblinbane-oil-1061.js');
const world = require('../public/enemy-world-v1074.js');

const loot = id => ({id, key:`loot:${id}`, kind:'loot', qty:1});
const enemy = id => ({...world.C.byId[id], workbookId:id, hp:8, maxHp:8, conditions:[]});

function arena() {
 const goblin = enemy('E001');
 const wolf = enemy('E020');
 return {goblin,wolf,game:{phase:'Hero Phase',hero:{x:0,y:0},hp:9,actions:3,partyHeroes:['Aldric'],activeHero:'Aldric',round:4,
  campaign:{currentQuest:'Q003',instanceId32537:'oil-test',day:2},
  equipped:{Aldric:{Weapon:'EQ003'}},inventory:{Aldric:[loot('LT193')]},lootDeck:[],lootDiscard:[],
  tiles:{'0,0':{id:'L001',revealed:true,edges:{},enemies:[goblin,wolf]}}}};
}

test('Goblinbane Oil waits for a qualifying Weapon Attack and removes one held copy', () => {
 const {game,goblin,wolf}=arena();
 const selection=oil.prepare(game,'Aldric',{itemKey:'loot:LT193',weaponId:'EQ003'},{commandId:'oil-1'});
 assert.equal(selection.cost,0);
 assert.equal(game.actions,3);
 assert.equal(oil.attack(game,'Aldric',{enemy:wolf,tileKey:'0,0',basic:true}),null);
 const spell={id:'H004-001',uid:'spell-1',category:'Attack',speed:'Action',traits:'Arcane; Spell'};
 assert.equal(oil.attack(game,'Aldric',{enemy:goblin,tileKey:'0,0',card:spell}),null);
 assert.deepEqual(game.inventory.Aldric,[loot('LT193')]);
 assert.deepEqual(oil.attack(game,'Aldric',{enemy:goblin,tileKey:'0,0',basic:true}),{id:'oil-1',weaponId:'EQ003'});
 assert.equal(oil.spend(game,'Aldric','not-the-choice'),false);
 assert.equal(oil.spend(game,'Aldric','oil-1'),true);
 assert.equal(oil.spend(game,'Aldric','oil-1'),false);
 assert.deepEqual(game.inventory.Aldric,[]);
 assert.deepEqual(game.lootDiscard,['LT193']);
});

test('Goblinbane Oil is crafted-only, preserves the recipe, and restores a saved solo craft once', () => {
 const recipe=crafting.recipe('CR176');
 assert.deepEqual([recipe.resultId,recipe.tool,recipe.tier,recipe.gold,recipe.actions],['LT193','Alchemy Kit','III',30,3]);
 assert.deepEqual(recipe.materials.map(({id,qty})=>[id,qty]),[['LT075',1],['LT056',1],['LT065',1]]);
 const {game}=arena();
 game.inventory.Aldric=[];
 const record={recipeId:'CR176',resultId:'Consumable',name:'Goblinbane Oil',owner:'Aldric',at:'2026-12-05T05:51:00Z'};
 game.craftedSpecials=[{...record},{...record}];
 assert.equal(oil.restoreLocalCrafts(game),1);
 assert.deepEqual(game.inventory.Aldric,[loot('LT193')]);
 assert.equal(oil.restoreLocalCrafts(JSON.parse(JSON.stringify(game))),0);
 assert.equal(oil.definition.copies,0);
 const submitted={inventory:{Aldric:[loot('LT193'),loot('LT193')]},lootDeck:['LT193'],lootDiscard:['LT193']};
 oil.preserveStock(game,submitted,'Aldric');
 assert.deepEqual(submitted.inventory.Aldric,[loot('LT193')]);
 assert.deepEqual(submitted.lootDeck,[]);
 assert.deepEqual(submitted.lootDiscard,[]);
});
