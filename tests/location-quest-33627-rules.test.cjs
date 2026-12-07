'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/location-quest-rules-33627.js');
const relics=R.explorationRelics1061;

test('Q003 Beacon costs general Actions at the revealed Watchtower and awards its one Crystal even while contested',()=>{
 const g=game(),rowan=g.heroRuntimeStates.Rowan,tower=g.tiles['1,0'];
 tower.enemies=[{hp:1}];g.lootDeck=['LT031',{id:'LT126',quest:true,qty:1},'LT034'];
 rowan.actions=2;rowan.attackOnlyActions=1;
 assert.match(R.lightBeacon(g,'Rowan','too-few').error,/2 general Actions/);
 assert.equal(rowan.actions,2);assert.equal(R.beaconLit(g),false);assert.deepEqual(g.partyQuestItems,[]);
 rowan.attackOnlyActions=0;rowan.x=0;
 assert.match(R.lightBeacon(g,'Rowan','elsewhere').error,/Move to Fallen Watchtower/);
 rowan.x=1;tower.revealed=false;
 assert.match(R.lightBeacon(g,'Rowan','hidden').error,/not been revealed/);
 tower.revealed=true;
 const result=R.lightBeacon(g,'Rowan','paid-beacon');
 assert.equal(result.cost,2);assert.equal(result.item,'LT126');assert.equal(rowan.actions,0);
 assert.equal(tower.beaconLit,true);assert.equal(R.beaconVictory(g),false);
 assert.deepEqual(g.partyQuestItems,['LT126']);assert.deepEqual(g.lootDeck,['LT031','LT034']);
 assert.equal(g.campaign.q003BeaconCrystal1061.source,'deck');
 tower.enemies[0].hp=0;assert.equal(R.beaconVictory(g),true);
 assert.match(R.lightBeacon(g,'Aldric','second-light').error,/already lit/);assert.equal(g.actions,3);
 const stale=structuredClone(g);
 delete stale.campaign.q003BeaconCrystal1061;delete stale.campaign.q003.beaconReceipt1061;
 stale.campaign.q003.beaconLit=false;stale.tiles['1,0'].beaconLit=false;
 stale.partyQuestItems=[];stale.inventory.Rowan.push({id:'LT126',qty:1});
 R.preserve(g,stale);
 assert.equal(R.beaconLit(stale),true);assert.deepEqual(stale.partyQuestItems,['LT126']);
 assert.deepEqual(stale.inventory.Rowan,[]);assert.equal(R.beaconLightReceipt(stale).commandId,'paid-beacon');
 const retry=structuredClone(g);
 R.preserve(g,retry,{freshAttempt:true});assert.equal(R.beaconLit(retry),false);
 assert.equal(R.beaconLightReceipt(retry),null);
 assert.equal(R.lightBeacon(retry,'Aldric','new-attempt').item,null);
 assert.deepEqual(retry.partyQuestItems,['LT126']);
});

test('Q003 Beacon Instructions reduce the Action payment in the current Round; old Crystal custody and lit saves survive',()=>{
 const g=game(),rowan=g.heroRuntimeStates.Rowan;
 rowan.actions=1;assert.equal(R.grantBeaconInstructions(g),true);
 const next=structuredClone(g);next.round++;
 assert.match(R.lightBeacon(next,'Rowan','expired').error,/2 general Actions/);
 assert.equal(R.lightBeacon(g,'Rowan','discounted').cost,1);assert.equal(rowan.actions,0);
 assert.equal(g.campaign.q003BeaconCrystal1061.source,'reserved');
 const legacy=game();legacy.inventory.Aldric=[{id:'LT126',kind:'loot',qty:1}];
 assert.equal(R.lightBeacon(legacy,'Rowan','held').item,null);
 assert.equal(legacy.inventory.Aldric[0].id,'LT126');assert.deepEqual(legacy.partyQuestItems,[]);
 const lit=game();lit.tiles['1,0'].beaconLit=true;
 assert.equal(R.beaconVictory(lit),true);
 assert.match(R.lightBeacon(lit,'Rowan','legacy-lit').error,/already lit/);assert.deepEqual(lit.partyQuestItems,[]);
 assert.equal(lit.heroRuntimeStates.Rowan.actions,3);
 const protectedDeck=game();protectedDeck.lootDeck=[{id:'LT126',qty:1,scripted:true}];
 assert.equal(R.lightBeacon(protectedDeck,'Rowan','protected').item,null);
 assert.equal(protectedDeck.lootDeck[0].id,'LT126');
});

test('Cartographer’s Journal pays the party ten Gold on the first actual reveal of each Scenario',()=>{
 const g=game();
 g.gold=0;g.inventory.Aldric=[{kind:'loot',id:'LT138',qty:1}];
 assert.equal(relics.record(g,'Rowan','1,0').gold,10,'the relic can be carried by a different Hero');
 g.tiles['2,0']={id:'L005'};
 assert.equal(relics.record(g,'Rowan','2,0').gold,0);
 const old=structuredClone(g),stale=structuredClone(g);delete stale[relics.field];stale.campaign.day=2;
 relics.preserve(old,stale);
 assert.equal(relics.record(stale,'Rowan','2,0').gold,0,'Day advance and compatibility snapshots do not reset the award');
 assert.equal(stale.gold,10);
 stale.campaign.questAttempt=2;stale.tiles={'0,0':{id:'L000'},'1,0':{id:'L017'}};
 assert.equal(relics.record(stale,'Rowan','1,0').gold,10);
 assert.equal(stale.gold,20);
 const acquiredLate=game();acquiredLate.gold=0;
 assert.equal(relics.record(acquiredLate,'Rowan','1,0').gold,0);
 acquiredLate.inventory.Rowan.push({kind:'loot',id:'LT138',qty:1});acquiredLate.tiles['2,0']={id:'L005'};
 assert.equal(relics.record(acquiredLate,'Rowan','2,0').gold,0,'acquiring it after the first reveal waits for next Scenario');
});

test('Tome of Forgotten Lore holds the actual top card for the holder’s own Explore, once per placement',()=>{
 const g=game();g.inventory.Rowan.push({kind:'loot',id:'LT145',qty:1});
 g.pool=[{id:'L001',name:'Forest Path'},{id:'L005',name:'Ancient Ruins'},{id:'L009',name:'Rocky Pass'}];
 assert.equal(relics.record(g,'Rowan','1,0').tome,false,'free Reveal is not Explore');
 assert.equal(relics.record(g,'Aldric','1,0',{ordinaryExplore:true}).tome,false,'party ownership is not enough for the Tome');
 assert.equal(relics.record(g,'Rowan','1,0',{ordinaryExplore:true}).tome,true);
 const offer=relics.offer(g,'Rowan');
 assert.deepEqual(offer.top,{id:'L001',name:'Forest Path'});
 assert.equal(relics.offer(g,'Aldric'),null);
 const saved=structuredClone(g),changed=structuredClone(g);changed.pool.reverse();
 assert.ok(relics.choose(changed,'Rowan',{id:offer.id,choice:'bottom'}).error);
 for(const choice of ['skip','top','bottom']){
  const next=structuredClone(saved);
  assert.ok(relics.choose(next,'Aldric',{id:offer.id,choice}).error);
  assert.equal(relics.choose(next,'Rowan',{id:offer.id,choice}).changed,true);
  assert.deepEqual(next.pool.map(tile=>tile.id),choice==='bottom'?['L005','L009','L001']:['L001','L005','L009']);
  assert.ok(relics.choose(next,'Rowan',{id:offer.id,choice}).error);
 }
});

test('Q003 restores one optional Ancient Portal and only connects it through an actual Ancient Ruins origin',()=>{
 const g=game();g.startingEquipmentInitialized=true;
 const ruins={id:'L005',name:'Ancient Ruins',terrain:'Ruins',edges:{E:1},revealed:true};
 g.tiles['1,0']=ruins;g.pool=[{id:'L017'}];
 assert.deepEqual(R.repairLocationPool(g),{changed:true,removed:[]});
 const portal=g.pool.at(-1),edges={N:1,E:1,S:1,W:1};
 assert.equal(portal.id,'L049');assert.equal(portal.encounterLevel,3);assert.deepEqual(portal.edges,edges);
 assert.equal(R.repairLocationPool(g).changed,false);
 assert.equal(R.q003PortalRequiredConnection(g,portal,2,0,edges,{x:1,y:0}),true);
 assert.equal(R.q003PortalRequiredConnection(g,portal,2,0,{...edges,W:0},{x:1,y:0}),false);
 assert.equal(R.q003PortalRequiredConnection(g,portal,2,0,edges,{x:0,y:0}),false);
 ruins.edges.E={open:true,blocked:true};
 assert.equal(R.q003PortalRequiredConnection(g,portal,2,0,edges,{x:1,y:0}),false);
 g.pool.pop();
 assert.equal(R.repairLocationPool(g,{legacyPending:{explorationPlacement1061:{tile:portal}}}).changed,false);
 assert.equal(R.repairLocationPool(g,{pendingByHero:{Aldric:{kind:'explore',tile:portal}}}).changed,false);
 g.explorationDiscard3304=[portal];assert.equal(R.repairLocationPool(g).changed,false);
 g.explorationDiscard3304=[];g.fixedExplorationDeck=true;assert.equal(R.repairLocationPool(g).changed,false);
});

test('Cave Entrance requires a reciprocal open underground edge when no future exit is vacant',()=>{
 const entrance={id:'L012',required:'One open connection must lead to a Cave, Mine, or Underground Location.'};
 const edges={N:1,E:0,S:0,W:1},origin={x:0,y:0};
 const cavern={id:'L026',terrain:'Cave',type:'Cavern',traits:['Underground'],edges:{E:1}};
 const g={tiles:{'0,0':cavern}};
 const allowed=(rotation=edges,from=origin)=>R.caveEntranceRequiredConnection(g,entrance,1,0,rotation,from);
 assert.equal(allowed(),true);
 assert.equal(allowed({...edges,W:0}),false);
 for(const changed of [{edges:{E:0}},{edges:{E:{open:true,blocked:true}}},{edges:{E:{open:true,fractured:true}}},{revealed:false},{faceDown:true},{unrevealed:true}]){
  g.tiles['0,0']={...cavern,...changed};
  assert.equal(allowed(),false,JSON.stringify(changed));
 }
 g.tiles['0,0']={...cavern,terrain:'Hills',type:'Pass',traits:[]};
 g.tiles['1,-1']={id:'L001',terrain:'Forest',edges:{S:1}};
 assert.equal(allowed(),false);
 g.tiles['1,-1']={id:'L018',terrain:'Mine',edges:{S:1}};
 assert.equal(allowed(),true,'a second neighbor can satisfy the required connection');
 assert.equal(allowed({...edges,N:0}),false);
 g.tiles['0,0'].edges={E:0};
 assert.equal(allowed(),false,'a valid second neighbor does not open the origin edge');
 g.tiles['0,0']={...cavern,terrain:'Ruins',type:'Crypt',traits:['Underground']};
 assert.equal(allowed(),true,'a structured Underground trait qualifies');
 assert.equal(R.caveEntranceRequiredConnection(g,{id:'L099'},1,0,edges,origin),null);
});

test('Cave Entrance reserves a vacant printed exit and accepts only a reciprocal underground connection there',()=>{
 const rocky={id:'L009',terrain:'Hills',edges:{E:1}};
 const entrance={id:'L012',terrain:'Cave',edges:{N:1,E:0,S:0,W:1}};
 const forest={id:'L001',terrain:'Forest',edges:{S:1}};
 const cave={id:'L026',terrain:'Cave',edges:{S:1}};
 const g={tiles:{'0,0':rocky}};
 assert.equal(R.caveEntranceRequiredConnection(g,entrance,1,0,entrance.edges,{x:0,y:0}),true);
 g.tiles['1,0']=entrance;
 assert.equal(R.caveEntranceReservationNear(g,{x:1,y:0}),true);
 assert.match(R.caveEntranceReservedIssue(g,forest,1,-1,forest.edges),/reserved/);
 assert.match(R.caveEntranceReservedIssue(g,cave,1,-1,{S:0}),/reserved/);
 assert.equal(R.caveEntranceReservedIssue(g,cave,1,-1,cave.edges),'');
 assert.equal(R.caveEntranceReservedIssue(g,forest,2,0,forest.edges),'','an authored closed edge is no reservation');
 g.tiles['0,0']={...rocky,terrain:'Mine'};
 assert.equal(R.caveEntranceReservationNear(g,{x:1,y:0}),false);
 assert.equal(R.caveEntranceReservedIssue(g,forest,1,-1,forest.edges),'','the qualifying existing edge already meets the condition');
});

test('Q006 Prison Pens joins the War Camp through an open edge using a printed rotation',()=>{
 const camp={id:'L019',terrain:'Camp',edges:{E:1},revealed:true};
 const pens={id:'L023',terrain:'Fortress',edges:{N:1,E:1,S:0,W:1}};
 const origin={x:0,y:0},g={campaign:{currentQuest:'Q006',questStatus:{Q006:'Available'}},tiles:{'0,0':camp}};
 const placements=()=>require('../server/scout-kit-explore-1061.js').legalPlacements(g,'Aldric',pens,'E',origin);
 assert.equal(R.q006PrisonPensRoute(g,camp,pens),true);
 assert.equal(R.q006PrisonPensRoute(g,pens,camp),false);
 assert.equal(R.q006PrisonPensRoute(g,camp,{id:'L020'}),false);
 assert.ok(placements().some(({x,y,edges})=>x===1&&y===0&&edges.W===1));
 assert.equal(placements().some(({edges})=>!edges.W),false);
 camp.edges.E={open:true,blocked:true};
 assert.deepEqual(placements(),[]);
 camp.edges.E=1;
 camp.revealed=false;
 assert.deepEqual(placements(),[]);
 camp.revealed=true;
 g.tiles['1,0']={id:'L010'};
 assert.deepEqual(placements(),[]);
 delete g.tiles['1,0'];
 g.campaign.downtime=true;
 assert.deepEqual(placements(),[]);
 g.campaign.downtime=false;
 g.campaign.currentQuest='Q005';
 assert.deepEqual(placements(),[]);
});

test('the Q009 Rocky Pass exception only applies from Stonebrook on reciprocal authored open edges',()=>{
 const stonebrook={id:'L000',edges:{E:1},can:['Forest','Road','River','Meadow']};
 const pass={id:'L009',terrain:'Hills',edges:{N:0,E:1,S:0,W:1}};
 const g={campaign:{currentQuest:'Q009'},tiles:{'0,0':stonebrook}};
 const check=(edges=pass.edges)=>R.q009RouteRequiredConnection(g,pass,1,0,edges,{x:0,y:0});
 assert.equal(R.q009RouteLink(g,stonebrook,pass),true);
 assert.equal(check(),true);
 assert.equal(check({N:1,E:0,S:1,W:0}),false);
 stonebrook.edges.E={open:true,blocked:true};
 assert.equal(check(),false);
 assert.equal(R.q009RouteLink(g,stonebrook,{id:'L026'}),false);
 assert.equal(R.q009RouteLink(g,{id:'L001'},pass),false);
 assert.equal(R.q009RouteLink(g,pass,stonebrook),false);
 g.campaign.currentQuest='Q003';
 assert.equal(R.q009RouteLink(g,stonebrook,pass),false);
 assert.equal(check(),null);
});

test('only active Q009 can link Goblin Mines to Prison Pens through both printed open edges',()=>{
 const mine={id:'L031',terrain:'Mine',can:['Mine','Cave','Underground','Goblin Stronghold'],edges:{E:1}};
 const prison={id:'L023',terrain:'Fortress',type:'Prison',traits:['Indoor','Prison'],edges:{N:1,E:1,S:0,W:1}};
 const origin={x:0,y:0},g={campaign:{currentQuest:'Q009'},tiles:{'0,0':mine}};
 const check=(edges=prison.edges)=>R.q009RouteRequiredConnection(g,prison,1,0,edges,origin);
 assert.equal(R.q009RouteLink(g,mine,prison),true);
 assert.equal(check(),true);
 assert.equal(check({N:1,E:1,S:1,W:0}),false);
 mine.edges.E=0;
 assert.equal(check(),false);
 assert.equal(R.q009RouteLink(g,{id:'L018'},prison),false);
 assert.equal(R.q009RouteLink(g,mine,{id:'L020'}),false);
 assert.equal(R.q009RouteLink(g,prison,mine),false);
 g.campaign.currentQuest='Q006';
 assert.equal(check(),null);
});
function game(){return {partyHeroes:['Rowan','Aldric'],phase:'Hero Phase',round:2,hp:14,actions:3,hero:{x:1,y:0},heroRuntimeStates:{Rowan:{hp:9,actions:3,x:1,y:0}},partyQuestItems:[],lootDeck:[],lootDiscard:[],inventory:{Rowan:[]},equipmentDecks:{Common:['EQ001'],Rare:['EQ013']},campaign:{currentQuest:'Q003',instanceId32537:'LOCAL-TEST',questStatus:{Q003:'Available'},q003:{watchtowerRevealed:true}},tiles:{'0,0':{id:'L000',enemies:[]},'1,0':{id:'L017',enemies:[]}}}}
const defeated=()=>({id:'E001',roomEnemyId3301:'raider-one',type:'Raider',name:'Goblin Raider',hp:0});
const source=id=>({id,name:id==='EQ001'?'Rusted Shortsword':'War Hammer'});
test('an actual Raider defeat awards the usable unique key once, rather than only recording a log',()=>{const g=game(),en=defeated();assert.equal(R.awardRaiderKey(g,'Rowan',en,{beforeHp:4,removed:true}).awarded,true);assert.deepEqual(g.partyQuestItems,['LT118']);assert.equal(g.campaign.q003.vaultKeyReceipt33627.hero,'Rowan');assert.equal(R.awardRaiderKey(g,'Aldric',defeated(),{beforeHp:4,removed:true}).awarded,false);assert.deepEqual(g.partyQuestItems,['LT118'])});
test('living Raiders, other enemies and other Quests cannot award the Watchtower key',()=>{for(const tweak of [g=>{},g=>g.campaign.currentQuest='Q002']){const g=game();tweak(g);assert.equal(R.awardRaiderKey(g,'Rowan',{...defeated(),hp:2},{beforeHp:4}).awarded,false);assert.equal(R.awardRaiderKey(g,'Rowan',{type:'Scout',hp:0},{beforeHp:4}).awarded,false);assert.deepEqual(g.partyQuestItems,[])}});
test('phase and trap removal reconciliation awards a key using a canonical Raider identity',()=>{const before=game();before.tiles['1,0'].enemies=[{...defeated(),hp:2}];const after=structuredClone(before);after.tiles['1,0'].enemies=[];assert.equal(R.reconcileDefeats(before,after,'Rowan').awarded,true);assert.equal(after.partyQuestItems.includes('LT118'),true);assert.equal(R.reconcileDefeats(before,after,'Rowan').awarded,false)});
test('offline legacy kill closures still award the key after captured Raider removal',()=>{const g=game();g.tiles['1,0'].enemies=[{type:'Raider',name:'Goblin Raider',hp:2}];const tracked={campaign:structuredClone(g.campaign),tiles:{previous:{enemies:R.captureRaiders(g)}}};g.tiles['1,0'].enemies=[];assert.equal(R.reconcileDefeats(tracked,g,'Rowan').awarded,true);assert.deepEqual(g.partyQuestItems,['LT118'])});
test('Quest replacement and unidentified disappearance do not invent a Raider defeat',()=>{const before=game();before.tiles['1,0'].enemies=[{...defeated(),hp:2}];const after=structuredClone(before);after.tiles['1,0'].enemies=[];after.campaign.instanceId32537='OTHER';assert.equal(R.reconcileDefeats(before,after,'Rowan').awarded,false)});
test('opening is one transaction: 1 Action, returned key, exactly one real Equipment Card and persistent receipt',()=>{const g=game();R.awardRaiderKey(g,'Rowan',defeated());const out=R.openArmory(g,'Rowan',{random:()=>0,equipmentById:source});assert.equal(out.cost,1);assert.equal(g.heroRuntimeStates.Rowan.actions,2);assert.deepEqual(g.partyQuestItems,[]);assert.deepEqual(g.lootDeck,['LT118']);assert.deepEqual(g.equipmentDecks.Common,[]);assert.deepEqual(g.inventory.Rowan,[{key:'equipment:EQ001',kind:'equipment',id:'EQ001',qty:1}]);assert.equal(g.campaign.q003.armoryReward33627.name,'Rusted Shortsword');const before=structuredClone(g);assert.match(R.openArmory(g,'Rowan').error,/already open/);assert.deepEqual(g,before)});
test('Victory Exploration retains the authored armory option; Downtime and another Quest do not',()=>{const g=game();R.awardRaiderKey(g,'Rowan',defeated());g.campaign.questStatus.Q003='Completed';assert.equal(R.armoryEligibility(g,'Rowan').ok,false);g.campaign.afterQuestExplore32920={active:true,quest:'Q003'};assert.equal(R.armoryEligibility(g,'Rowan').ok,true);g.campaign.downtime=true;assert.equal(R.armoryEligibility(g,'Rowan').ok,false);delete g.campaign.downtime;g.campaign.currentQuest='Q004';assert.equal(R.armoryEligibility(g,'Rowan').ok,false)});
test('wrong Location, Downed, Passed, attack-only Action and empty Equipment prevent any partial consumption',()=>{for(const mutate of [g=>g.heroRuntimeStates.Rowan.x=0,g=>g.heroRuntimeStates.Rowan.hp=0,g=>g.passedHeroes32521={Rowan:true},g=>{g.heroRuntimeStates.Rowan.actions=1;g.heroRuntimeStates.Rowan.attackOnlyActions=1},g=>g.equipmentDecks={}]){const g=game();R.awardRaiderKey(g,'Rowan',defeated());mutate(g);const before=structuredClone(g);assert.ok(R.openArmory(g,'Rowan').error);assert.deepEqual(g,before)}});
test('an unrecognized Equipment ID preserves the key and Action',()=>{const g=game();R.awardRaiderKey(g,'Rowan',defeated());const before=structuredClone(g);assert.ok(R.openArmory(g,'Rowan',{equipmentById:()=>null}).error);assert.deepEqual(g,before)});
test('first-Reveal receipt remains resolved across stale same-Quest client and phase snapshots',()=>{const g=game();R.markReveal(g,'1,0','Rowan');const next=structuredClone(g);delete next.tiles['1,0'].revealResolved;delete next.tiles['1,0'].firstReveal33627;R.preserve(g,next);assert.equal(next.tiles['1,0'].revealResolved,true);assert.equal(next.tiles['1,0'].firstReveal33627.hero,'Rowan');const fresh=structuredClone(next);fresh.campaign.currentQuest='Q004';delete fresh.tiles['1,0'].revealResolved;R.preserve(g,fresh);assert.equal(fresh.tiles['1,0'].revealResolved,undefined)});
test('canonical acquisition and armory receipts cannot be erased by a stale compatibility patch',()=>{const g=game();R.awardRaiderKey(g,'Rowan',defeated());R.openArmory(g,'Rowan',{random:()=>0,equipmentById:source});const stale=structuredClone(g);stale.campaign.q003={};R.preserve(g,stale);assert.equal(stale.campaign.q003.vaultKeyClaimed3304,true);assert.equal(stale.campaign.q003.armoryOpened3304,true);assert.equal(stale.campaign.q003.armoryReward33627.item,'EQ001')});
test('a compatibility patch cannot forge the server armory flags or receipts',()=>{const g=game(),forged=structuredClone(g);forged.campaign.q003={vaultKeyClaimed3304:true,armoryOpened3304:true,armoryReward33627:{item:'EQ001'}};R.preserve(g,forged);assert.equal(forged.campaign.q003.vaultKeyClaimed3304,false);assert.equal(forged.campaign.q003.armoryOpened3304,false);assert.equal(forged.campaign.q003.armoryReward33627,undefined)});
test('ordinary resource updates cannot lose, consume, duplicate or forge the quest-only key',()=>{const g=game(),res={partyQuestItems:['LT118'],lootDeck:['LT118'],lootDiscard:['LT118']};R.constrainKeyResources(g,res);assert.deepEqual(res,{partyQuestItems:[],lootDeck:[],lootDiscard:[]});R.awardRaiderKey(g,'Rowan',defeated());R.constrainKeyResources(g,res);assert.deepEqual(res,{partyQuestItems:['LT118'],lootDeck:[],lootDiscard:[]});R.openArmory(g,'Rowan',{random:()=>0,equipmentById:source});R.constrainKeyResources(g,res);assert.deepEqual(res,{partyQuestItems:[],lootDeck:['LT118'],lootDiscard:[]})});

test('Q054 allows only the connected passage to its standing Salt Crypt Bell past a lone live Sister Nerezza',()=>{
 const g={phase:'Hero Phase',campaign:{currentQuest:'Q054',activeEvent:'WE018',questStatus:{Q054:'Available'},
  c56Quest:{id:'Q054',resolved:false,objectives:{'L184#0':{loc:'L184',hp:1,max:2}}}},tiles:{
  '0,0':{id:'L183',edges:{N:true,W:true},enemies:[{workbookId:'E100',hp:14},{enemyId:'E096',hp:0}]},
  '0,-1':{id:'L184',edges:{S:true},enemies:[]},
  '-1,0':{id:'L180',edges:{E:true},enemies:[]},
 }};
 const original=structuredClone(g);
 assert.equal(R.q054SaltCryptPassage(g,'0,0','0,-1'),true);
 assert.deepEqual(g,original);
 assert.equal(R.q054SaltCryptPassage(g,'0,0','-1,0'),false);
 assert.equal(R.q054SaltCryptPassage(g,'0,-1','0,0'),false);
 for(const [reason,mutate]of [
  ['living guard',x=>{x.tiles['0,0'].enemies[1].hp=1}],
  ['ordinary Enemy only',x=>{x.tiles['0,0'].enemies=[{enemyId:'E096',hp:6}]}],
  ['summoned substitute',x=>{x.tiles['0,0'].enemies[0].summoned1074=true}],
  ['destroyed Bell',x=>{x.campaign.c56Quest.objectives['L184#0'].hp=0}],
  ['hidden crypt',x=>{x.tiles['0,-1'].revealed=false}],
  ['broken connection',x=>{x.tiles['0,-1'].edges.S={fractured:true}}],
  ['one-sided connection',x=>{delete x.tiles['0,-1'].edges.S}],
  ['completed Quest',x=>{x.campaign.questStatus.Q054='Completed'}],
  ['different Quest',x=>{x.campaign.currentQuest='Q053'}],
  ['Enemy Phase',x=>{x.phase='Enemy Phase'}],
 ]){
  const changed=structuredClone(g);
  mutate(changed);
  assert.equal(R.q054SaltCryptPassage(changed,'0,0','0,-1'),false,reason);
 }
});

test('LT123 named stock transfers to the Q002 party, returns once and stays outside ordinary resource changes',()=>{
 const caravan={id:'L047',revealed:true};
 const g={campaign:{currentQuest:'Q002',questStatus:{Q002:'Available'},q002:{manifestClaimed:false}},partyQuestItems:['LT119'],lootDeck:['LT002','LT123'],lootDiscard:['LT031']};
 assert.equal(R.q002ManifestAvailable(g,{id:'L047',revealed:false}),false);
 assert.equal(R.claimQ002Manifest(g,caravan),true);
 assert.equal(R.claimQ002Manifest(g,caravan),false);
 assert.deepEqual(g.partyQuestItems,['LT119','LT123']);assert.deepEqual(g.lootDeck,['LT002']);
 const stale={partyQuestItems:['LT119'],lootDeck:['LT002','LT123'],lootDiscard:['LT123','LT031']};
 R.constrainQ002ManifestResources(g,stale);
 assert.deepEqual(stale,{partyQuestItems:['LT119','LT123'],lootDeck:['LT002'],lootDiscard:['LT031']});
 const next=structuredClone(g);next.partyQuestItems=['LT119'];next.campaign.questStatus.Q002='Completed';
 R.finishQ002StrongboxVictory(next,g);
 assert.deepEqual(next.partyQuestItems,[]);assert.deepEqual(next.lootDeck,['LT002','LT123']);
 assert.equal(R.returnQ002Manifest(next),false);
 R.finishQ002StrongboxVictory(next,g);
 assert.deepEqual(next.lootDeck,['LT002','LT123']);
 const retry=structuredClone(g);
 R.preserveQ002Manifest(g,retry,{freshAttempt:true});
 assert.deepEqual(retry.partyQuestItems,['LT119']);assert.deepEqual(retry.lootDeck,['LT002','LT123']);
 assert.equal(retry.campaign.q002.manifestClaimed,false);
 assert.equal(R.claimQ002Manifest(retry,caravan),true);assert.deepEqual(retry.lootDeck,['LT002']);
});
