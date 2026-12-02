'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Mechanics=require('../public/mechanics-rules-33621.js');
const Status=require('../public/status-rules-33627.js');

function fixture(itemId,{targetKey='0,0',hp=2,actions=1,qty=1,conditions=[]}={}){
 const enemy={roomEnemyId3301:'captain',type:'Captain',name:'Goblin Captain',hp,max:10,conditions};
 const g={
  campaign:{currentQuest:'Q001'},round:2,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric'],
  hp:12,actions,hero:{x:0,y:0},inventory:{Aldric:[{key:'loot:'+itemId,kind:'loot',id:itemId,qty}]},
  tiles:{'0,0':{edges:{E:true},enemies:[]},'1,0':{edges:{W:true},enemies:[]}}
 };
 g.tiles[targetKey].enemies.push(enemy);
 return {g,enemy};
}
function use(g,itemId,args={}){
 return Mechanics.action(g,'Aldric','DAMAGE_CONSUMABLE_1089',{itemKey:'loot:'+itemId,enemyId:'captain',commandId:'item-use',...args});
}

test('lethal consumables spend their Action and item and record one defeat',()=>{
 for(const id of ['LT016','LT019','LT020']){
  const {g}=fixture(id);
  const result=use(g,id);
  assert.equal(result.killed,true);
  assert.equal(result.damage,2);
  assert.equal(result.cost,1);
  assert.equal(g.actions,0);
  assert.deepEqual(g.inventory.Aldric,[]);
  assert.deepEqual(g.lootDiscard,[id]);
  assert.deepEqual(g.tiles['0,0'].enemies,[]);
  assert.equal(g.heroKills3259.Aldric,1);
  const committed=structuredClone(g);
  assert.ok(use(g,id).error);
  assert.deepEqual(g,committed);
 }
});

test('Fire Flask applies Burning only if the surviving target can receive it',()=>{
 for(const conditions of [[],['Wet']]){
  const {g,enemy}=fixture('LT016',{targetKey:'1,0',hp:5,conditions});
  const allowed=!conditions.length;
  const result=use(g,'LT016');
  assert.equal(result.damage,2);
  assert.equal(enemy.hp,3);
  assert.equal(result.burning,allowed);
  assert.equal(Status.has(enemy,'Burning'),allowed);
 }
});

test('Fire Flask still applies Burning after a surviving Enemy moves in response',()=>{
 const {g,enemy}=fixture('LT016',{hp:5});
 enemy.type='E047';
 const result=use(g,'LT016');
 assert.equal(result.burning,true);
 assert.deepEqual(g.tiles['0,0'].enemies,[]);
 assert.deepEqual(g.tiles['1,0'].enemies,[enemy]);
 assert.equal(Status.has(enemy,'Burning'),true);
});

test('Heavy Throwing Axe deals its printed three damage in the Hero’s Location',()=>{
 const {g,enemy}=fixture('LT020',{hp:5});
 const result=use(g,'LT020');
 assert.equal(result.damage,3);
 assert.equal(enemy.hp,2);
 assert.equal(result.burning,false);
 assert.equal(g.actions,0);
 assert.deepEqual(g.inventory.Aldric,[]);
});

test('invalid range, ownership, turn, or Action balance preserves all state',()=>{
 const adjacentAxe=fixture('LT020',{targetKey:'1,0'}).g;
 const blockedKnife=fixture('LT019',{targetKey:'1,0'}).g;
 blockedKnife.tiles['0,0'].edges.E={blocked:true};
 const attackOnly=fixture('LT019').g;
 attackOnly.attackOnlyActions=1;
 const cases=[
  [adjacentAxe,'LT020',{}],
  [blockedKnife,'LT019',{}],
  [attackOnly,'LT019',{}],
  [fixture('LT001').g,'LT001',{}],
  [fixture('LT019').g,'LT019',{turnHero:'Lyra'}],
  [fixture('LT019').g,'LT019',{enemyId:'missing'}]
 ];
 for(const [g,id,args] of cases){
  const before=structuredClone(g);
  assert.ok(use(g,id,args).error);
  assert.deepEqual(g,before);
 }
});

test('Master Engineer can waive the Action cost once, including for legacy saved quantities',()=>{
 const {g}=fixture('LT019',{hp:5,actions:0,qty:'2'});
 g.freeConsumable32526=true;
 const result=use(g,'LT019');
 assert.equal(result.free,true);
 assert.equal(result.cost,0);
 assert.equal(g.freeConsumable32526,false);
 assert.equal(g.inventory.Aldric[0].qty,1);
 assert.deepEqual(g.lootDiscard,['LT019']);
 const committed=structuredClone(g);
 assert.ok(use(g,'LT019').error);
 assert.deepEqual(g,committed);
});

test('LT018 costs a single Action and discard, applies Stunned without damage, and respects Ward',()=>{
 for(const defended of [false,true]){
  const {g,enemy}=fixture('LT018',{hp:5,qty:'2',conditions:defended?['Ward']:[]});
  g.lootDiscard=['LT002'];
  const result=use(g,'LT018');
  assert.equal(result.cost,1);
  assert.equal(result.stunned,!defended);
  assert.equal(result.damage,0);
  assert.equal(enemy.hp,5);
  assert.equal(g.actions,0);
  assert.equal(g.inventory.Aldric[0].qty,1);
  assert.deepEqual(g.lootDiscard,['LT002','LT018']);
  assert.deepEqual(enemy.conditions,defended?[]:['Stunned']);
  const committed=structuredClone(g);
  assert.ok(use(g,'LT018').error);
  assert.deepEqual(g,committed);
 }
});

test('LT018 refuses an adjacent Enemy without spending the item, Action or Master Engineer waiver',()=>{
 const {g}=fixture('LT018',{targetKey:'1,0',actions:0});
 g.freeConsumable32526=true;
 const before=structuredClone(g);
 assert.ok(use(g,'LT018').error);
 assert.deepEqual(g,before);
 g.hero.x=1;
 assert.equal(use(g,'LT018').cost,0);
 assert.equal(g.freeConsumable32526,false);
 assert.deepEqual(g.lootDiscard,['LT018']);
});

test('LT017 expires after the selected Enemy activation and preserves an independent Slowed grant',()=>{
 for(const mode of ['unaffected','permanent','legacy']){
  const {g,enemy}=fixture('LT017',{targetKey:'1,0',hp:5,qty:'2',conditions:mode==='unaffected'?[]:['Slowed']});
  if(mode==='legacy')enemy.slowedUntilActivation=true;
  if(mode==='permanent')Status.recordApplication(enemy,'Slowed',{duration:'Until removed.'});
  enemy.statusActivation33627={start:'previous'};
  assert.equal(use(g,'LT017').slowed,true);
  assert.equal(enemy.hp,5);
  assert.equal(g.inventory.Aldric[0].qty,1);
  assert.deepEqual(g.lootDiscard,['LT017']);
  assert.equal(enemy.slowedUntilActivation,undefined);
  Status.expireRound(g,g.round);
  assert.equal(Status.has(enemy,'Slowed'),true);
  assert.equal(Status.start(enemy,{token:'recipient',baseActions:3}).actions,2);
  Status.end(enemy,{token:'recipient'});
  assert.equal(Status.has(enemy,'Slowed'),mode==='permanent');
  const committed=structuredClone(g);
  assert.ok(use(g,'LT017').error);
  assert.deepEqual(g,committed);
 }
});

test('LT017 refuses blocked connections and pays only a real Master Engineer waiver',()=>{
 const {g,enemy}=fixture('LT017',{targetKey:'1,0',hp:5,actions:0});
 g.freeConsumable32526=true;g.tiles['0,0'].edges.E={blocked:true};
 const before=structuredClone(g);
 assert.ok(use(g,'LT017').error);
 assert.deepEqual(g,before);
 g.tiles['0,0'].edges.E=true;
 assert.equal(use(g,'LT017').cost,0);
 assert.equal(g.freeConsumable32526,false);
 assert.deepEqual(g.inventory.Aldric,[]);
 assert.deepEqual(g.lootDiscard,['LT017']);
 assert.equal(enemy.hp,5);
});

