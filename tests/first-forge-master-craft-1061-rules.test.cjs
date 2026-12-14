'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const R=require('../public/first-forge-master-craft-1061.js');
const W=require('../public/enemy-world-v1074.js');
const attacks=require('../public/enemy-hero-attack-v1074.js');

function scenario(){
 return {campaign:{instanceId32537:'first-forge-audit',currentQuest:'Q025',questAttempt:1},
  questTransitionAuthority33626:{epoch:2},partyHeroes:['Aldric','Lyra'],phase:'Hero Phase',activeHero:'Lyra',round:1,
  hp:12,hero:{x:0,y:0},statusActivation33627:{start:'hero-a-1'},lyra:{hp:8,x:0,y:0},
  equipped:{Aldric:{Weapon:'EQ028'},Lyra:{Weapon:'EQ019'}},
  tiles:{'0,0':{enemies:[]}}};
}
function encounter(serial=5,id='EN019'){
 return {kind:'encounter',hero:'Lyra',encounterSerial33621:serial,card:{id}};
}
function enterCombat(game,pending,token='actual-encounter-token'){
 game.activeEncounter320={id:pending.card.id,token};
 game.tiles['0,0'].enemies.push({hp:8,encounterToken:token});
 return token;
}

test('the Encounter opening belongs to the equipped physical Relic wielder',()=>{
 const game=scenario(),pending=encounter();
 assert.deepEqual(R.options.map(({label})=>label),['+1 Attack','+1 Armor','Swift Craft']);
 assert.equal(R.begin(game,pending).hero,'Aldric');
 assert.equal(R.begin(game,pending),null);
 assert.equal(R.offer(game,'Lyra'),null);
 assert.ok(R.choose(game,'Lyra',pending,'attack').error);
 assert.ok(R.choose(game,'Aldric',encounter(6),'attack').error);
 assert.ok(R.choose(game,'Aldric',encounter(5,'EN022'),'attack').error);
 assert.equal(R.offer(game,'Aldric').serial,5);
 assert.ok(R.choose(game,'Aldric',pending,'raw-client-choice').error);
 assert.deepEqual(R.choose(game,'Aldric',pending,'armor'),{mode:'armor'});
 assert.deepEqual(R.choose(game,'Aldric',pending,'armor'),{duplicate:true,mode:'armor'});
 assert.ok(R.choose(game,'Aldric',pending,'attack').error);
 assert.equal(R.modifier(game,'Aldric','armor',pending),1);
 assert.equal(R.modifier(game,'Aldric','attack',pending),0);
});

test('a chosen mode expires with its actual combat, and a hazard cannot extend it',()=>{
 const game=scenario(),pending=encounter();
 const ordinary=attacks.attackValue(game,'Aldric');
 R.begin(game,pending);R.choose(game,'Aldric',pending,'attack');
 assert.equal(R.modifier(game,'Aldric','attack'),0);
 const token=enterCombat(game,pending);
 assert.equal(R.finish(game,pending,token),true);
 assert.equal(R.modifier(game,'Aldric','attack'),1);
 assert.equal(attacks.attackValue(game,'Aldric'),ordinary+1);
 assert.equal(R.modifier(game,'Lyra','attack'),0);
 const hazard=encounter(6,'EN052');
 R.begin(game,hazard);R.choose(game,'Aldric',hazard,'armor');
 assert.equal(R.modifier(game,'Aldric','armor',hazard),1);
 assert.equal(R.finish(game,hazard),true);
 assert.equal(R.modifier(game,'Aldric','armor'),0);
 assert.equal(R.modifier(game,'Aldric','attack'),1);
 game.tiles['0,0'].enemies[0].hp=0;
 assert.equal(R.modifier(game,'Aldric','attack'),0);
 assert.equal(attacks.attackValue(game,'Aldric'),ordinary);
});

test('Master’s Craft armor enters the ordinary Enemy defense stats once',()=>{
 const game=scenario(),pending=encounter();
 game.baseArmor=2;
 const ordinary=W.normalHero(game,'Aldric').armor;
 R.begin(game,pending);R.choose(game,'Aldric',pending,'armor');R.finish(game,pending,enterCombat(game,pending));
 assert.equal(W.normalHero(game,'Aldric').armor,ordinary+1);
 assert.equal(W.normalHero(game,'Aldric',{heroStats:()=>({armor:ordinary+1})}).armor,ordinary+1);
 assert.equal(attacks.attackValue(game,'Aldric'),attacks.attackValue(scenario(),'Aldric'));
});

test('the actual solo Scout Patrol reducer commits the chosen mode with its spawn',()=>{
 const E=require('../public/encounter-effects-v1070.js'),game=scenario();
 const pending={...encounter(5,'EN003'),severity:3,origin:{x:0,y:0,hero:'Lyra'}};
 pending.card.name='Scout Patrol';
 game.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',enemies:[]};
 const env={room:false,makeEnemy:id=>({...W.C.get(id),enemyId:id,conditions:[]})};
 R.begin(game,pending);
 assert.match(E.resolve(game,pending,{},env).error,/must choose Master’s Craft/);
 R.choose(game,'Aldric',pending,'attack');
 const settled=E.resolve(game,pending,{},env);
 assert.equal(settled.error,undefined);
 assert.equal(settled.result.spawned.length,2);
 assert.equal(R.opening(settled.game,pending),null);
 assert.equal(settled.game[R.field].combat.token,settled.game.tiles['0,0'].enemies[0].encounterToken);
 assert.equal(R.modifier(settled.game,'Aldric','attack'),1);
 assert.equal(R.opening(game,pending).mode,'attack');
});

test('Swift Craft is bound to the live Encounter and the wielder’s own activation',()=>{
 const game=scenario(),pending=encounter();
 R.begin(game,pending);R.choose(game,'Aldric',pending,'swift');
 const token=enterCombat(game,pending);
 R.finish(game,pending,token);
 assert.equal(R.swiftTurn(game,'Aldric'),null);
 game.activeHero='Aldric';
 const use={token,activation:'hero-a-1'};
 assert.deepEqual(R.swiftTurn(game,'Aldric'),use);
 assert.equal(R.spendSwift(game,'Aldric',{...use,token:'some-other-Encounter'}),false);
 assert.equal(R.spendSwift(game,'Aldric',use),true);
 assert.equal(R.spendSwift(JSON.parse(JSON.stringify(game)),'Aldric',use),false);
 game.statusActivation33627={start:'hero-a-2'};
 assert.equal(R.swiftTurn(game,'Aldric').activation,'hero-a-2');
 game.conditions=['Disarmed'];
 assert.equal(R.swiftTurn(game,'Aldric'),null);
});

test('prior server state preserves only a saved choice in the same quest attempt',()=>{
 const game=scenario(),pending=encounter();
 R.begin(game,pending);R.choose(game,'Aldric',pending,'armor');
 const next=JSON.parse(JSON.stringify(game));
 next[R.field].openings[5].mode='swift';
 R.preserve(game,next);
 assert.equal(R.opening(next,pending).mode,'armor');
 next.questTransitionAuthority33626.epoch++;
 R.preserve(game,next);
 assert.equal(next[R.field],undefined);
 const legacy=scenario();
 legacy.equipped.Aldric.Weapon='EQ001';
 legacy.inventory={Aldric:[{id:'EQ028',qty:1,kind:'equipment'}]};
 assert.equal(R.begin(legacy,pending),null);
 legacy.equipped.Aldric.Weapon='EQ028';
 assert.equal(R.offer(legacy,'Aldric'),null);
});

test('Swift Craft pays Difficult Terrain, rejects blocked routes and preserves normal Enemy entry Reactions',()=>{
 const game=scenario(),pending=encounter();
 const tile=(name,edges)=>({id:'L003',name,visited:true,revealed:true,traits:[],edges,enemies:[]});
 game.tiles={
  '0,0':{...tile('Difficult terrain',{E:true,N:true}),traits:['Difficult Terrain']},
  '1,0':tile('Guarded road',{W:true,E:true}),'2,0':tile('Escape road',{W:true}),
  '0,-1':{...tile('Sealed road',{S:true}),sealed:true},
 };
 R.begin(game,pending);R.choose(game,'Aldric',pending,'swift');const token=enterCombat(game,pending);
 game.tiles['0,0'].enemies=[];
 const def=W.C.get('E011');
 const enemy={...def,hp:9,max:9,enemyId:'E011',enemyUid1074:'swift-guard',encounterToken:token,conditions:[]};
 game.tiles['1,0'].enemies=[enemy];
 R.finish(game,pending,token);game.activeHero='Aldric';game.actions=1;game.attackOnlyActions=1;
 const claim=R.swiftTurn(game,'Aldric');
 assert.deepEqual(R.moves(game,'Aldric'),[]);
 game.attackOnlyActions=0;
 assert.deepEqual(R.moves(game,'Aldric').map(row=>[row.tileKey,row.cost]),[['1,0',1]]);
 assert.ok(R.move(game,'Aldric',{...claim,tileKey:'0,-1'}).error);
 assert.deepEqual(R.swiftTurn(game,'Aldric'),claim);
 const acted=R.move(game,'Aldric',{...claim,tileKey:'1,0'});
 assert.equal(acted.cost,1);
 assert.equal(game.actions,0);
 assert.deepEqual(game.hero,{x:1,y:0});
 assert.equal(W.find(game,'swift-guard',false).key,'2,0');
 assert.equal(R.swiftTurn(game,'Aldric'),null);
 assert.ok(R.move(game,'Aldric',{...claim,tileKey:'0,0'}).error);
});

for(const ownsDifficulty of [true,false])test(`SD058 Swift Craft clears shared Rubble and ${ownsDifficulty?'Weak Supports terrain':'preserves other Difficult Terrain'}`,()=>{
 const game=scenario(),pending=encounter(),mine={id:'L018',name:'Abandoned Mine',terrain:'Mine',visited:true,revealed:true,
  traits:['Underground','Mine','Difficult Terrain'],rubble1058:1,rubbleSearch:true,
  rubbleIntroducedDifficultTerrain1058:ownsDifficulty,edges:{E:true},enemies:[]};
 game.tiles={'0,0':mine,'1,0':{id:'L026',name:'Crystal Cavern',terrain:'Cave',traits:['Underground','Crystal Cavern'],
  visited:true,revealed:true,edges:{W:true},enemies:[]}};
 R.begin(game,pending);R.choose(game,'Aldric',pending,'swift');const token=enterCombat(game,pending);
 game.tiles['1,0'].enemies=mine.enemies.splice(0);
 R.finish(game,pending,token);game.activeHero='Aldric';
 const claim=R.swiftTurn(game,'Aldric'),cost=ownsDifficulty?1:2;
 game.actions=cost-1;
 assert.deepEqual(R.moves(game,'Aldric'),[]);
 assert.ok(R.move(game,'Aldric',{...claim,tileKey:'1,0'}).error);
 assert.deepEqual(R.swiftTurn(game,'Aldric'),claim);
 assert.equal(mine.rubbleSearch,true);
 game.actions=cost;
 assert.deepEqual(R.moves(game,'Aldric').map(row=>[row.tileKey,row.cost,row.moveActions]),[['1,0',cost,cost+1]]);
 assert.equal(R.move(game,'Aldric',{...claim,tileKey:'1,0'}).cost,cost);
 assert.deepEqual([game.hero.x,game.actions,W.S.moveActionsUsed(game,'Aldric')],[1,0,cost+1]);
 assert.deepEqual(mine.traits,ownsDifficulty?['Underground','Mine']:['Underground','Mine','Difficult Terrain']);
 for(const key of ['rubbleSearch','rubble1058','rubbleIntroducedDifficultTerrain1058'])assert.equal(mine[key],undefined);
 assert.ok(R.move(game,'Aldric',{...claim,tileKey:'0,0'}).error);
});
