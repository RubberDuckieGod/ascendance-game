'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const mechanics=require('../public/mechanics-rules-33621.js');
const firstVisit=require('../public/first-visit-rules-v1061.js');
const statuses=require('../public/status-rules-33627.js');
const world=require('../public/enemy-world-v1074.js');

function fixture(){
 return {
  round:1,phase:'Hero Phase',activeHero:'Aldric',partyHeroes:['Aldric','Lyra'],
  campaign:{currentQuest:'Q003',questStatus:{Q003:'Available'},instanceId32537:'board-loot'},
  hero:{x:0,y:0},hp:6,actions:2,conditions:[],heroHand:[],heroDeck:[],heroDiscard:[],
  lyra:{x:1,y:0,hp:8,actions:2,conditions:[]},
  inventory:{Aldric:[{id:'LT021',key:'caltrops',kind:'loot',qty:'2'},{id:'LT022',key:'trap',kind:'loot',qty:1}],Lyra:[]},
  tiles:{'0,0':{id:'L010',name:'Watchfire',edges:{E:true},enemies:[]},'1,0':{id:'L001',edges:{W:true},enemies:[]}},
  lootDiscard:[]
 };
}

test('Board loot validates ownership and places one chosen token with one discard',()=>{
 const game=fixture();
 const trap='PLACE_HUNTING_TRAP_1061',caltrops='PLACE_CALTROPS_1061';
 const original=structuredClone(game);
 assert.ok(mechanics.action(game,'Aldric',trap,{itemKey:'caltrops'}).error);
 assert.ok(mechanics.action(game,'Lyra',trap,{itemKey:'trap'}).error);
 assert.ok(mechanics.action(game,'Aldric',trap,{itemKey:'trap',turnHero:'Lyra'}).error);
 assert.deepEqual(game,original);
 assert.equal(mechanics.action(game,'Aldric',trap,{itemKey:'trap'}).cost,1);
 assert.equal(game.tiles['0,0'].traps,1);
 assert.equal(game.tiles['1,0'].traps,undefined);
 assert.equal(game.actions,1);
 assert.ok(mechanics.action(game,'Aldric',trap,{itemKey:'trap'}).error);
 game.freeConsumable32526=true;
 assert.equal(mechanics.action(game,'Aldric',caltrops,{itemKey:'caltrops'}).cost,0);
 assert.equal(game.freeConsumable32526,false);
 assert.equal(game.actions,1);
 assert.equal(game.inventory.Aldric[0].qty,1);
 assert.equal(game.tiles['0,0'].caltrops,1);
 assert.deepEqual(game.lootDiscard,['LT022','LT021']);
});

test('First Visit Caltrops uses the same placement without spending a reserved waiver',()=>{
 const game=fixture();
 game.actions=0;
 game.freeConsumable32526=true;
 const step=(action,extra)=>firstVisit.execute(game,'Aldric',{feature:'L010',action,...extra},{turnHero:'Aldric',requireActive:true});
 assert.equal(firstVisit.entry(game,'0,0','Aldric'),true);
 const menu=step('choose',{option:0,target:'Aldric'}).pending.options;
 assert.equal(menu.some(label=>label.includes('Hunting Trap')),false);
 const index=menu.findIndex(label=>label.includes('Caltrops'));
 assert.ok(index>=0);
 assert.equal(step('pick',{indices:[index]}).resolved,true);
 assert.equal(game.tiles['0,0'].caltrops,1);
 assert.equal(game.actions,0);
 assert.equal(game.freeConsumable32526,true);
 assert.deepEqual(game.lootDiscard,['LT021']);
});

test('Hunting Trap forced entry expires only its own Rooted source',()=>{
 for(const separatelyRooted of [false,true]){
  const game=fixture();
  const enemy={id:'E001',enemyId:'E001',name:'Raider',hp:8,max:8,conditions:separatelyRooted?['Rooted']:[]};
  game.tiles['1,0'].enemies.push(enemy);
  if(separatelyRooted)statuses.recordApplication(enemy,'Rooted',{round:1,duration:'Until removed.'});
  assert.equal(mechanics.action(game,'Aldric','PLACE_HUNTING_TRAP_1061',{itemKey:'trap'}).error,undefined);
  let entry;
  assert.equal(world.moveUnit(game,{type:'moveEnemy',targetUid:world.uid(game,enemy),toKey:'0,0',forced:true},{entryLoot:value=>{entry=value}}),true);
  assert.equal(entry.trap.applied,true);
  assert.equal(game.tiles['0,0'].traps,0);
  assert.equal(enemy.hp,8);
  assert.equal(statuses.has(enemy,'Rooted'),true);
  statuses.start(enemy,{round:1,token:'enemy-first-activation'});
  assert.equal(statuses.has(enemy,'Rooted'),true);
  world.activationEnd(game,enemy);
  statuses.end(enemy,{round:1,token:'enemy-first-activation'});
  assert.equal(statuses.has(enemy,'Rooted'),separatelyRooted);
  assert.equal(enemy.statusDurations33628?.Rooted?.sources?.some(source=>source.source==='LT022')??false,false);
 }
});

function worldrootFixture(){
 const game=fixture(),healing=require('../public/healing-summons-rules-33627.js');
 const enemy={...world.C.get('E001'),id:'E001',enemyId:'E001',name:'Raider',hp:8,max:8,conditions:[]};
 game.partyHeroes.push('Thorne');game.activeHero='Thorne';game.levels={Thorne:12};
 game.heroRuntimeStates={Thorne:{hp:9,actions:3,x:1,y:0,conditions:[]}};
 game.tiles['1,0'].edges.E=true;
 game.tiles['2,0']={id:'L005',name:'Ancient Ruins',edges:{W:true},enemies:[]};
 game.tiles['0,0'].enemies.push(enemy);game.hero.x=2;game.lyra.x=2;
 const placed=healing.placeWorldrootAwakening(game,'Thorne',{tileKey:'1,0',commandId:'setup-worldroot',turnHero:'Thorne'});
 assert.equal(placed.cost,1);
 game.heroRuntimeStates.Thorne.x=2;
 return {game,enemy,move(toKey,options={}){
  return world.moveUnit(game,{type:'moveEnemy',targetUid:world.uid(game,enemy),toKey,...options.move},options);
 }};
}

test('Worldroot Awakening Roots a voluntary entrant only through its current activation, leaving the marker for later entries',()=>{
 const {game,enemy,move}=worldrootFixture();
 const occupant={...structuredClone(enemy),enemyUid1074:'existing-on-marker'};
 game.tiles['1,0'].enemies.push(occupant);
 assert.equal(statuses.has(occupant,'Rooted'),false);
 let entry;
 game.phase='World Phase';
 const first={round:1,token:'worldroot-first-activation'};
 statuses.start(enemy,first);world.activationStart(game,enemy);
 assert.equal(move('1,0',{entryLoot:out=>{entry=out}}),true);
 assert.equal(entry.worldroot.applied,true);assert.equal(entry.stopMovement,true);
 assert.deepEqual(enemy.statusDurations33628.Rooted.sources,[{source:'Worldroot Awakening',appliedToken:first.token,
  round:1,duration:'Until the end of its activation.'}]);
 assert.equal(move('2,0'),false);
 assert.equal(statuses.has(occupant,'Rooted'),false);
 world.activationEnd(game,enemy);statuses.end(enemy,first);
 assert.equal(statuses.has(enemy,'Rooted'),false);
 assert.equal(game.tiles['1,0'].worldroot3362,true);
 assert.equal(move('0,0',{move:{forced:true}}),true);
 const next={round:2,token:'worldroot-second-activation'};
 game.round=2;statuses.start(enemy,next);world.activationStart(game,enemy);
 assert.equal(move('1,0'),true);
 assert.equal(enemy.statusDurations33628.Rooted.appliedToken,next.token);
 world.activationEnd(game,enemy);statuses.end(enemy,next);
 assert.equal(statuses.has(enemy,'Rooted'),false);
});

test('Worldroot Awakening keeps a forced entrant Rooted until its next actual activation ends and preserves a separate Rooted source',()=>{
 const {game,enemy,move}=worldrootFixture();
 const prior={round:1,token:'already-finished-activation'};
 statuses.start(enemy,prior);statuses.end(enemy,prior);
 enemy.conditions.push('Rooted');statuses.recordApplication(enemy,'Rooted',{source:'other-root',duration:'Until removed.'});
 assert.equal(move('1,0',{move:{forced:true,noReactions:true}}),true);
 const source=enemy.statusDurations33628.Rooted.sources.find(row=>row.source==='Worldroot Awakening');
 assert.equal(source.appliedToken,'');
 assert.equal(statuses.has(enemy,'Rooted'),true);
 const next={round:1,token:'actual-next-activation'};
 statuses.start(enemy,next);world.activationStart(game,enemy);
 assert.equal(move('2,0'),false);
 world.activationEnd(game,enemy);statuses.end(enemy,next);
 assert.equal(statuses.has(enemy,'Rooted'),true);
 assert.deepEqual(enemy.statusDurations33628.Rooted.sources.map(row=>row.source),['other-root']);
});

test('Worldroot Awakening respects Enemy status protection without consuming the board marker',()=>{
 const {game,enemy,move}=worldrootFixture();
 enemy.conditions.push('Sanctified');
 let entry;
 assert.equal(move('1,0',{worldrootRolls:{sanctified:6},entryLoot:out=>{entry=out}}),true);
 assert.deepEqual(entry.worldroot,{status:'Rooted',applied:false,rolls:{sanctified:6}});
 assert.equal(entry.stopMovement,false);
 assert.equal(statuses.has(enemy,'Rooted'),false);
 assert.equal(game.tiles['1,0'].worldroot3362,true);
 assert.equal(move('0,0'),true);
 assert.equal(move('1,0',{worldrootRolls:{sanctified:5}}),true);
 assert.equal(statuses.has(enemy,'Rooted'),true);
});
