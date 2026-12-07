'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const rules=require('../public/status-rules-33627.js');
test('canonical start/end timing applies persistent damage and recovery once per actual activation',()=>{
 const unit={hp:6,max:10,conditions:['Bleeding','Poisoned','Burning','Regenerating']};
 const first=rules.start(unit,{token:'round1'});assert.equal(unit.hp,5);assert.deepEqual(first.events,[{status:'Bleeding',kind:'damage',amount:1},{status:'Poisoned',kind:'damage',amount:1},{status:'Regenerating',kind:'heal',amount:1}]);
 assert.equal(rules.start(unit,{token:'round1'}).duplicate,true);assert.equal(unit.hp,5);
 rules.end(unit,{token:'round1'});assert.equal(unit.hp,4);rules.end(unit,{token:'round1'});assert.equal(unit.hp,4);
 rules.start(unit,{token:'extra-activation'});assert.equal(unit.hp,3);
 assert.deepEqual(unit.conditions,['Bleeding','Poisoned','Burning','Regenerating']);
});
test('Regenerating caps recovery and does not bypass prohibitions or revive 0-HP figures',()=>{
 const unit={hp:10,maxHp:10,conditions:['Regenerating']};rules.start(unit,{token:'full'});assert.equal(unit.hp,10);
 unit.hp=4;rules.start(unit,{token:'prohibited',noHeal:true});assert.equal(unit.hp,4);
 unit.hp=0;rules.start(unit,{token:'downed'});assert.equal(unit.hp,0);
});
test('fatal start damage stops recovery, reports defeat exactly once, and applies no Actions',()=>{
 const unit={hp:1,maxHp:10,conditions:[{name:'Bleeding'},{name:'Poisoned'},{name:'Regenerating'}]},deaths=[];
 const actual=rules.start(unit,{token:'fatal',onDefeat:(unit,status)=>deaths.push(status)});
 assert.equal(unit.hp,0);assert.equal(actual.actions,0);assert.deepEqual(deaths,['Bleeding']);
 rules.start(unit,{token:'fatal',onDefeat:()=>deaths.push('duplicate')});assert.deepEqual(deaths,['Bleeding']);
});
test('Stunned prevents Actions and Reactions, expires after an activation, and still receives start/end damage',()=>{
 const unit={hp:7,conditions:[{name:'Stunned'},'Poisoned','Burning','Slowed']};
 const start=rules.start(unit,{token:'stunned'});assert.equal(start.actions,0);assert.equal(unit.hp,6);assert.match(rules.actionError(unit),/Stunned/);
 const end=rules.end(unit,{token:'stunned'});assert.equal(unit.hp,5);assert.equal(end.stunned,false);assert.equal(rules.actionError(unit),null);assert.equal(end.actions,2);
});
test('Hero start uses each state layout, equipment Health cap and existing no-heal flags',()=>{
 const g={partyHeroes:['Aldric','Lyra','Seraphine','Rowan'],round:1,hp:13,conditions:['Regenerating'],lyra:{hp:7,maxHp:8,conditions:['Regenerating']},seraphine:{hp:7,maxHp:11,noHealUntilRound:1,conditions:['Regenerating']},heroRuntimeStates:{Rowan:{hp:8,maxHp:9,conditions:['Regenerating']}},equipped:{Aldric:{Armor:'EQ097'}},campaign:{currentQuest:'Q002'}};
 for(const h of g.partyHeroes)rules.heroStart(g,h,{token:h});
 assert.equal(g.hp,14);assert.equal(g.lyra.hp,8);assert.equal(g.seraphine.hp,7);assert.equal(g.heroRuntimeStates.Rowan.hp,9);
});
test('status defeats preserve the actual Downed-versus-Lost campaign distinction',()=>{
 const g={partyHeroes:['Rowan','Garruk'],round:2,heroRuntimeStates:{Rowan:{hp:1,x:0,y:0,conditions:['Bleeding']},Garruk:{hp:5,x:0,y:0,conditions:[]}},campaign:{currentQuest:'Q002',day:3}};
 rules.heroStart(g,'Rowan',{token:'with-companion'});assert.deepEqual(g.campaign.heroFates.Rowan,{status:'Downed',quest:'Q002',day:3});
 g.heroRuntimeStates.Rowan.hp=1;delete g.campaign.heroFates.Rowan;g.heroRuntimeStates.Garruk.x=1;
 rules.heroStart(g,'Rowan',{token:'alone'});assert.deepEqual(g.campaign.heroFates.Rowan,{status:'Lost',quest:'Q002',day:3});
});

test('canonical Hero damage options stay scoped through legacy callbacks and nested losses',()=>{
 const lyra={hp:7},game={hp:8,lyra};
 const marked={type:'damage',ability:'E048.RitualPulse'};
 const result=rules.heroDamage(game,'Aldric',1,{preventDamage:false,enemyEffect1061:marked},amount=>{
  assert.equal(rules.currentHeroDamageOptions(game).preventDamage,false);
  assert.equal(rules.currentHeroDamageOptions(game).enemyEffect1061,marked);
  assert.equal(rules.currentHeroDamageOptions(lyra),null);
  rules.heroDamage(game,'Lyra',1,{damageSource1061:'nested'},nested=>{
   assert.equal(rules.currentHeroDamageOptions(lyra).damageSource1061,'nested');
   assert.equal(rules.currentHeroDamageOptions(game),null);
   return rules.damage(lyra,nested);
  });
  assert.equal(rules.currentHeroDamageOptions(game).preventDamage,false);
  return rules.damage(game,amount);
 });
 assert.equal(result,1);assert.equal(game.hp,7);assert.equal(lyra.hp,6);
 assert.equal(rules.currentHeroDamageOptions(game),null);
});

test('SD059 applies one ordinary hazard loss and expires recovery prohibition only on the affected Hero end',()=>{
 const game={partyHeroes:['Aldric','Rowan'],hp:5,hero:{x:0,y:0},conditions:['Protected'],round:3,phase:'Hero Phase',
  heroRuntimeStates:{Rowan:{hp:5,maxHp:9,x:0,y:0,conditions:[]}},campaign:{currentQuest:'Q003',day:1}};
 const rowan=game.heroRuntimeStates.Rowan;
 assert.deepEqual(rules.stingingSwarm1061(game,'Aldric'),{hero:'Aldric',damage:0,locked:true});
 assert.equal(game.hp,5);assert.equal(rules.has(game,'Protected'),false);
 const oldSave=structuredClone(game);
 rules.heroEnd(oldSave,'Rowan',{token:'other-activation'});
 assert.equal(oldSave.noHealUntilTurnEnd,true);
 assert.equal(rules.recoveryAmount(oldSave,2,{round:3}),0);
 rules.heroEnd(oldSave,'Aldric',{token:'affected-activation'});
 assert.equal(oldSave.noHealUntilTurnEnd,undefined);
 assert.equal(rules.recoveryAmount(oldSave,2,{round:3}),2);
 assert.equal(rules.recoveryAmount(rowan,2,{round:3}),2);
 game.hp=1;
 assert.deepEqual(rules.stingingSwarm1061(game,'Aldric'),{hero:'Aldric',damage:1,locked:false});
 assert.equal(game.noHealUntilTurnEnd,undefined);
 assert.equal(game.campaign.heroFates.Aldric.status,'Downed');
});

test('SD056 Rest retires only Cursed Trinket Weakened and can be paid at full Health',()=>{
 const extras=require('../public/party-resource-extras-v1058.js');
 const mechanics=require('../public/mechanics-rules-33621.js');
 const game={partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',round:3,phase:'Hero Phase',hp:12,maxHp:12,actions:3,
  hero:{x:0,y:0},conditions:['Weakened'],lyra:{hp:6,x:0,y:0,conditions:[]},
  equipped:{Aldric:{Armor:'EQ089'}},tiles:{'0,0':{id:'L005',terrain:'Ruins',enemies:[]}},
  campaign:{currentQuest:'Q003',day:1}};
 rules.recordApplication(game,'Weakened',{source:'ordinary-weakened',round:3,duration:'Until removed.'});
 assert.deepEqual(extras.applySearchCondition(game,'SD056','0,0',{actor:'Aldric',turnToken:()=> 'Aldric-search'}),['Aldric']);
 assert.deepEqual(game.conditions,['Weakened']);assert.deepEqual(game.lyra.conditions,[]);
 rules.heroEnd(game,'Aldric',{token:'Aldric-search'});
 rules.expireRound(game,3);
 assert.equal(rules.hasRestExpiry(game),true);
 assert.deepEqual(rules.blessedLinksRestOptions1061(game,'Aldric'),['Weakened']);
 rules.expire(game,'rest');
 assert.equal(rules.hasRestExpiry(game),false);
 assert.deepEqual(game.conditions,['Weakened']);
 assert.equal(game.statusDurations33628.Weakened.sources[0].source,'ordinary-weakened');
 rules.remove(game,'Weakened');
 assert.deepEqual(extras.applySearchCondition(game,'SD056','0,0',{actor:'Aldric'}),['Aldric']);
 assert.deepEqual(rules.blessedLinksRestOptions1061(game,'Aldric'),[]);
 const rest=mechanics.action(game,'Aldric','REST',{maxHp:12});
 assert.equal(rest.error,undefined,rest.error);
 assert.equal(rest.heal,0);assert.equal(rest.cost,2);
 assert.deepEqual(game.conditions,[]);assert.equal(game.statusDurations33628?.Weakened,undefined);
});

function shamanicGame(){
 return {partyHeroes:['Aldric','Rowan'],hp:8,hero:{x:0,y:0},conditions:[],round:3,phase:'Hero Phase',
  heroRuntimeStates:{Rowan:{hp:7,maxHp:9,x:1,y:0,conditions:[]}},
  tiles:{'0,0':{id:'L012',terrain:'Cave',edges:{E:true},enemies:[]},
   '1,0':{id:'L028',terrain:'Cave',edges:{W:true},enemies:[]}},
  campaign:{currentQuest:'Q009',day:1,questAttempt:1,questStatus:{Q009:'Available'}}};
}

test('SD092 prevents the next Mushroom Grove Poisoned at a different Hero’s Location, once for the whole party',()=>{
 const extras=require('../public/party-resource-extras-v1058.js');
 const world=require('../public/enemy-world-v1074.js');
 const game=shamanicGame(),rowan=rules.body(game,'Rowan');
 rules.grantShamanicMarkings(game);
 const [hazard]=extras.entry(game,'Rowan',{x:0,y:0},{x:1,y:0},()=>2);
 assert.equal(hazard.source,'L028_SPORES');assert.equal(hazard.result,2);
 const resolved=extras.finishRoll(game,'Rowan');
 assert.equal(resolved.heroChanged,true);assert.deepEqual(rowan.conditions,[]);
 assert.equal(rowan.statusDurations33628?.Poisoned,undefined);
 assert.equal(rules.shamanicMarkingsReceipt(game),null);
 assert.equal(world.apply(game,{type:'status',status:'Burning',targetId:'Aldric',sourceId:'SD055',ability:'Burning Embers'}),true);
 assert.deepEqual(game.conditions,['Burning']);assert.deepEqual(rowan.conditions,[]);
});

test('SD092 preserves its charge through unrelated effects and already prevented Conditions, then blocks Vile Hex Weakened',()=>{
 const world=require('../public/enemy-world-v1074.js');
 const game=shamanicGame(),rowan=rules.body(game,'Rowan');
 rules.grantShamanicMarkings(game);
 const grant=(hero,status)=>world.apply(game,{type:'status',targetId:hero,status,sourceId:'E017',ability:'E017.VileHex'});
 assert.equal(grant('Aldric','Vulnerable'),true);
 rowan.conditions.push('Ward','Fireproof','Venomproof');
 assert.equal(grant('Rowan','Burning'),false);
 assert.equal(grant('Rowan','Poisoned'),false);
 assert.equal(grant('Rowan','Weakened'),false);
 assert.deepEqual(rowan.conditions,['Fireproof','Venomproof']);assert.ok(rules.shamanicMarkingsReceipt(game));
 game.equipped={Aldric:{Accessory:['EQ109']}};
 assert.equal(grant('Aldric','Weakened'),false);assert.ok(rules.shamanicMarkingsReceipt(game));
 assert.equal(grant('Rowan','Weakened'),false);assert.equal(rules.shamanicMarkingsReceipt(game),null);
 assert.deepEqual(game.conditions,['Vulnerable']);assert.deepEqual(rowan.conditions,['Fireproof','Venomproof']);
});

test('SD092 scope persists in the same saved Round, rejects stale receipts, and expires unused at Round end',()=>{
 const game=shamanicGame();rules.grantShamanicMarkings(game);
 const saved=JSON.parse(JSON.stringify(game));
 assert.deepEqual(rules.shamanicMarkingsReceipt(saved),rules.shamanicMarkingsReceipt(game));
 const next=structuredClone(saved);next.campaign.questAttempt=2;
 rules.preserveShamanicMarkings(saved,next);assert.equal(next.shamanicMarkings1061,undefined);
 rules.expireRound(saved,3);assert.equal(rules.shamanicMarkingsReceipt(saved),null);
 saved.round++;
 assert.equal(rules.application(saved,'Poisoned',{game:saved,hero:'Aldric'}).allowed,true);
 const legacy=shamanicGame();legacy.searchConditionWardRound=3;
 assert.equal(rules.shamanicMarkingsReceipt(legacy),null);
 legacy.partySearchDiscard1058=[{id:'SD092'}];
 assert.equal(rules.application(legacy,'Burning',{game:legacy,hero:'Aldric'}).blockedBy,'Shamanic Markings');
 assert.equal(rules.shamanicMarkingsReceipt(legacy),null);
});

test('SD058 Rubble charges one connected departure, survives Forced Movement, and clears only on a paid Move',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const shortcut=require('../public/search-shortcut-rules-1061.js');
 const inspector=require('../public/battlefield-inspector-rules-1061.js');
 const game={partyHeroes:['Aldric','Rowan'],activeHero:'Aldric',hero:{x:0,y:0},hp:8,actions:3,conditions:[],phase:'Hero Phase',round:3,
  equipped:{Aldric:{Accessory:['EQ098']}},heroRuntimeStates:{Rowan:{x:0,y:0,hp:7,actions:3,conditions:[]}},
  tiles:{'0,0':{id:'L012',terrain:'Cave',edges:{S:1,W:1},rubbleSearch:true,enemies:[]},
   '-1,0':{id:'L026',terrain:'Cave',edges:{N:1,E:1,S:1,W:1},enemies:[]}},
  campaign:{currentQuest:'Q009',activeEvent:'WE003',day:1}};
 const origin=game.tiles['0,0'];
 assert.equal(inspector.location(game,'0,0').pieces.filter(piece=>piece.definition==='SD058').length,1);
 assert.equal(W.moveCost(game,'Aldric','-1,0',{moveAction:true,caveInMove:true}).cost,1);
 assert.equal(W.moveCost(game,'Aldric','-1,0',{free:true,arrowsMove:false}).cost,0);
 assert.equal(W.moveCost(game,'Aldric','-1,0',{forced:true,caveInMove:true}).cost,0);
 assert.equal(W.apply(game,{type:'moveHero',targetId:'Aldric',toKey:'-1,0',forced:true,ability:'Push'}),true);
 assert.equal(game.actions,3);assert.equal(origin.rubbleSearch,true);
 assert.equal(W.moveCost(game,'Aldric','0,0',{moveAction:true,caveInMove:true}).cost,0);
 game.activeHero='Rowan';shortcut.grant(game,'Rowan');
 assert.equal(shortcut.plan(game,'Rowan','-1,0').total,1);
 const quote=W.moveCost(game,'Rowan','-1,0',{free:true,moveAction:true,caveInMove:true});
 assert.equal(quote.cost,1);
 const rowan=game.heroRuntimeStates.Rowan;rowan.actions-=quote.cost;rowan.x=-1;
 W.heroMoved(game,'Rowan','0,0',{caveInDeparture:quote.caveInDeparture,moveGrant1061:'SD033'});
 assert.equal(rowan.actions,2);assert.equal(origin.rubbleSearch,undefined);
 assert.equal(inspector.location(game,'0,0').pieces.length,0);
 assert.equal(shortcut.available(game,'Rowan'),false);
});

test('SD058 Surefooted waives one terrain surcharge during a turn and the completed Move still removes Rubble',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const game=shamanicGame();
 game.conditions=['Surefooted'];game.actions=3;
 game.tiles['0,0'].rubbleSearch=true;
 const first=W.moveCost(game,'Aldric','1,0',{moveAction:true,caveInMove:true});
 assert.equal(first.caveInDeparture.cost,0);
 game.actions-=1;game.hero.x=1;
 W.heroMoved(game,'Aldric','0,0',{caveInDeparture:first.caveInDeparture});
 assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].rubbleSearch,undefined);
 game.tiles['1,0'].rubbleSearch=true;
 assert.equal(W.moveCost(game,'Aldric','0,0',{moveAction:true,caveInMove:true}).caveInDeparture.cost,1);
 game.round++;
 assert.equal(W.moveCost(game,'Aldric','0,0',{moveAction:true,caveInMove:true}).caveInDeparture.cost,0);
});

test('SD058 already-placed Rubble prevents a second Weak Supports marker on a successful L018 roll',()=>{
 const extras=require('../public/party-resource-extras-v1058.js');
 const game=shamanicGame(),mine=game.tiles['0,0'];
 Object.assign(mine,{id:'L018',terrain:'Mine',traits:['Underground','Mine'],rubbleSearch:true});
 const pending=extras.attack(game,'Aldric','mine-heavy-attack',()=>6,true);
 assert.equal(pending.source,'L018_RUBBLE');
 assert.equal(extras.finishRoll(game,'Aldric').roll,6);
 assert.equal(mine.rubbleSearch,true);assert.equal(mine.rubble1058,undefined);
 assert.deepEqual(mine.traits,['Underground','Mine']);
});

function caveInSharedGame(){
 const game=shamanicGame(),mine=game.tiles['0,0'];
 Object.assign(game,{actions:2,activeHero:'Aldric'});
 Object.assign(mine,{id:'L018',terrain:'Mine',traits:['Underground','Mine'],edges:{N:true,E:true,W:true}});
 Object.assign(game.tiles['1,0'],{id:'L026',edges:{N:true,E:true,S:true,W:true}});
 return game;
}

test('SD058 merges actual Weak Supports with one Rubble, preserves it through Force and clears the derived terrain through a paid Move',()=>{
 const world=require('../public/enemy-world-v1074.js'),extras=require('../public/party-resource-extras-v1058.js');
 const terrain=require('../public/merchant-terrain-rules-33627.js');
 const shortcut=require('../public/search-shortcut-rules-1061.js');
 const inspector=require('../public/battlefield-inspector-rules-1061.js');
 const game=caveInSharedGame(),mine=game.tiles['0,0'];
 assert.equal(extras.attack(game,'Aldric','mine-heavy-attack',()=>6,true).source,'L018_RUBBLE');
 assert.equal(extras.finishRoll(game,'Aldric').roll,6);
 assert.equal(mine.rubbleIntroducedDifficultTerrain1058,true);
 assert.equal(terrain.separateDifficultDeparture(mine),true);
 mine.rubbleSearch=true;
 assert.equal(terrain.separateDifficultDeparture(mine),false);
 assert.equal(inspector.location(game,'0,0').pieces.filter(piece=>piece.definition==='SD058').length,1);
 assert.equal(world.moveCost(game,'Aldric','1,0',{moveAction:true,caveInMove:true}).cost,1);
 const moved=structuredClone(game);
 assert.equal(world.apply(moved,{type:'moveHero',targetId:'Aldric',toKey:'1,0',forced:true,ability:'Push'}),true);
 assert.equal(moved.actions,2);assert.equal(moved.tiles['0,0'].rubbleSearch,true);assert.equal(moved.tiles['0,0'].rubble1058,true);
 shortcut.grant(game,'Aldric');
 assert.equal(shortcut.plan(game,'Aldric','1,0').total,1);
 const quote=world.moveCost(game,'Aldric','1,0',{free:true,moveAction:true,caveInMove:true});
 game.actions-=quote.cost;game.hero.x=1;
 world.heroMoved(game,'Aldric','0,0',{caveInDeparture:quote.caveInDeparture,moveGrant1061:'SD033'});
 assert.deepEqual(mine.traits,['Underground','Mine']);
 for(const field of ['rubbleSearch','rubble1058','rubbleIntroducedDifficultTerrain1058'])assert.equal(mine[field],undefined);
 assert.equal(game.actions,1);assert.equal(shortcut.available(game,'Aldric'),false);
});

test('SD058 shared Rubble respects preparation and each applicable waiver without consuming the wrong relief',()=>{
 const world=require('../public/enemy-world-v1074.js'),terrain=require('../public/merchant-terrain-rules-33627.js');
 function scenario({prepared=false,surefooted=false,independent=false}={}){
  const game=caveInSharedGame(),mine=game.tiles['0,0'];
  mine.traits.push('Difficult Terrain');
  Object.assign(mine,{rubble1058:1,rubbleSearch:true});
  if(independent)mine.rubbleIntroducedDifficultTerrain1058=false;
  game.difficultPrepared=prepared;
  game.equipped={Aldric:{Accessory:['EQ098']}};
  if(surefooted){
   game.conditions=['Surefooted'];
   game.statusActivation33627={surefootedTerrainMove1061:'already spent'};
  }
  const quote=world.moveCost(game,'Aldric','1,0',{moveAction:true,caveInMove:true});
  assert.equal(terrain.charmAvailable(game,'Aldric'),true);
  game.hero.x=1;
  world.heroMoved(game,'Aldric','0,0',{caveInDeparture:quote.caveInDeparture});
  assert.equal(mine.rubble1058,undefined);assert.equal(mine.rubbleSearch,undefined);
  assert.equal(mine.traits.includes('Difficult Terrain'),independent);
  return {game,depart:quote.caveInDeparture};
 }
 const prepared=scenario({prepared:true,surefooted:true});
 assert.equal(prepared.depart.waiver,'prepared');assert.equal(prepared.depart.cost,0);
 assert.equal(prepared.game.statusActivation33627.surefootedTerrainMove1061,'already spent');
 assert.equal(terrain.charmAvailable(prepared.game,'Aldric'),true);
 const surefooted=scenario({surefooted:true});
 assert.equal(surefooted.depart.waiver,'surefooted-difficulty');assert.equal(surefooted.depart.cost,0);
 assert.equal(surefooted.game.statusActivation33627.surefootedTerrainMove1061,'already spent');
 assert.equal(terrain.charmAvailable(surefooted.game,'Aldric'),true);
 const charm=scenario();
 assert.equal(charm.depart.waiver,'travelers-charm');assert.equal(charm.depart.cost,0);
 assert.equal(terrain.charmAvailable(charm.game,'Aldric'),false);
 const independent=scenario({independent:true});
 assert.equal(independent.depart.cost,1);assert.equal(independent.depart.waiver,undefined);
});
