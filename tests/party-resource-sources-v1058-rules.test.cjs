'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),R=require('../public/party-resources-v1058.js'),S=require('../public/party-resource-sources-v1058.js');
const fresh=(id='Q015')=>({round:1,phase:'Hero Phase',partyHeroes:['Aldric'],hp:12,hero:{x:0,y:0},partyLore1058:5,partyEvidence1058:0,partySupplies33615:0,campaign:{currentQuest:id,instanceId32537:'fixture',activeEvent:id==='Q016'?'WE006':'WE005',genericQuest:{id,counters:{evidence:0,suspicion:0},flags:{witnessCarrier:'Aldric',suspects:{}}}},tiles:{'0,0':{id:'L069',terrain:'Urban',edges:{E:1},enemies:[]},'1,0':{id:'L070',terrain:'Urban',edges:{W:1,E:1},enemies:[]},'2,0':{id:'L071',terrain:'Urban',edges:{W:1},enemies:[]}},pool:[]});
test('Q015 Hunters is a legal connected entry, once per round, owned by the witness carrier',()=>{const g=fresh();assert.equal(S.witnessStart(g,'Lyra',{x:0,y:0},{x:1,y:0},()=>6),null);assert.equal(S.witnessStart(g,'Aldric',{x:0,y:0},{x:2,y:0},()=>6),null);const p=S.witnessStart(g,'Aldric',{x:0,y:0},{x:1,y:0},()=>2);assert.equal(p.result,2);assert.equal(S.witnessStart(g,'Aldric',{x:1,y:0},{x:2,y:0},()=>6),null);assert.equal(S.witnessResolve(g,'Aldric').spawned,1);assert.equal(Object.values(g.tiles).flatMap(t=>t.enemies)[0].workbookId,'E033');assert.ok(S.witnessResolve(g,'Aldric').error);});
test('Second Interpretation commits the reroll, keeps new result and awards Evidence once',()=>{const g=fresh();const p=S.witnessStart(g,'Aldric',{x:0,y:0},{x:1,y:0},()=>1);assert.equal(R.execute(g,{id:'reroll',use:'SECOND_INTERPRETATION'},{actor:'Aldric',pending:p,roll:()=>6}).spent,2);assert.equal(p.result,6);assert.equal(S.witnessResolve(g,'Aldric').granted,1);assert.equal(g.partyEvidence1058,1);assert.equal(g.campaign.genericQuest.counters.evidence,1);assert.ok(S.witnessResolve(g,'Aldric').error);assert.equal(g.partyLore1058,3);});
test('Q015 non-award and scaling; saved pending roll survives reload',()=>{const g=fresh();g.partyHeroes=['Aldric','Lyra','Seraphine'];g.lyra={hp:8,x:0,y:0};g.seraphine={hp:8,x:0,y:0};S.witnessStart(g,'Aldric',{x:0,y:0},{x:1,y:0},()=>4);const loaded=JSON.parse(JSON.stringify(g));assert.equal(S.witnessResolve(loaded,'Aldric').granted,0);loaded.round++;S.witnessStart(loaded,'Aldric',{x:1,y:0},{x:0,y:0},()=>1);assert.equal(S.witnessResolve(loaded,'Aldric').spawned,2);});
test('Q016 question awards only a Cult suspect, preserves persistent testimony, and rejects repeat',()=>{const g=fresh('Q016');g.campaign.genericQuest.flags.suspects.L069={type:'Cult',revealed:false};g.partyQuestItems=['LT162'];assert.equal(S.question(g,'Aldric').granted,1);assert.equal(S.suspectCount(g),1);assert.equal(g.campaign.genericQuest.counters.suspicion,0);assert.equal(g.campaign.genericQuest.flags.testimonyIgnored,true);assert.ok(S.question(g,'Aldric').error);assert.deepEqual(g.partyQuestItems,['LT162']);});
test('Q016 escalation exposes remaining Cult and defers enemies until their tile is revealed',()=>{const g=fresh('Q016'),q=g.campaign.genericQuest;q.counters.suspicion=4;q.flags.suspects={L069:{type:'Innocent'},L070:{type:'Cult'},L071:{type:'Cult'},L075:{type:'Cult'}};const r=S.question(g,'Aldric');assert.equal(r.granted,3);assert.equal(S.suspectCount(g),3);assert.equal(q.flags.suspects.L075.spawnPending1058,true);const t={id:'L075',enemies:[]};assert.equal(S.onRevealQuest(g,t),1);assert.equal(S.onRevealQuest(g,t),0);});
test('Q013 search receipts prevent duplicate gains across old and new saves',()=>{const g=fresh('Q013');assert.equal(S.search(g,{id:'L054'}).granted,1);assert.equal(S.search(g,{id:'L054'}).duplicate,true);g.partyResourceReceipts1058['search:Q013:fixture:L055']=true;assert.equal(S.search(g,{id:'L055'}).duplicate,true);assert.equal(g.partyEvidence1058,1);});
test('reveal awards enforce context, choices, caps, one receipt and combined resource exclusivity',()=>{const g=fresh('Q014');assert.equal(S.reveal(g,{id:'L084'},'knowledge').granted,1);assert.equal(g.partyEvidence1058,1);assert.equal(g.partyLore1058,5);assert.equal(S.reveal(g,{id:'L084'},'knowledge').granted,0);assert.equal(S.reveal(g,{id:'L097'},'gold').granted,0);assert.equal(S.reveal(g,{id:'L097'},'supply').granted,1);g.partySupplies33615=9;assert.equal(S.reveal(g,{id:'L058'}).granted,0);assert.equal(S.reveal(g,{id:'L069',enemies:[{hp:3}]},'evidence').granted,0);});
test('campaign cargo is not Party Supply; unconditional later Lore and Supply awards',()=>{const g=fresh('Q025');assert.equal(S.reveal(g,{id:'L047'}).granted,0);assert.equal(S.reveal(g,{id:'L092'}).granted,1);assert.equal(S.reveal(g,{id:'L106'},'supply').granted,2);assert.equal(g.partySupplies33615,1);});
test('encounter rewards are not awarded on spawn, missing enemies or unverified removal',()=>{const g=fresh('Q030'),p={card:{id:'EN050'},severity:5,encounterSerial33621:7};const e={workbookId:'E055',hp:5,roomEnemyId3301:'enemy-1'};g.tiles['0,0'].enemies=[e];assert.equal(S.encounter(g,p,[]).granted,0);assert.equal(S.encounter(g,p,[{roomEnemyId:'enemy-1'}]).registered,true);assert.equal(g.partyLore1058,5);assert.equal(S.combat(g,[{enemyId:'enemy-1',removed:true,hpBefore:5,hpAfter:5}]).granted,0);assert.equal(S.combat(g,[{enemyId:'enemy-1',removed:true,hpBefore:5,hpAfter:0}]).granted,1);assert.equal(S.combat(g,[{enemyId:'enemy-1',removed:true,hpBefore:5,hpAfter:0}]).granted,0);});
test('multi-enemy victory is awarded only after all assigned enemies are defeated',()=>{const g=fresh('Q014'),p={card:{id:'EN035'},severity:3,encounterSerial33621:1};g.tiles['0,0'].enemies=['one','two'].map(x=>({workbookId:'E035',hp:8,roomEnemyId3301:x}));assert.equal(S.encounter(g,p,[{roomEnemyId:'one'},{roomEnemyId:'two'}]).registered,true);assert.equal(S.combat(g,[{enemyId:'one',removed:true,hpBefore:2,hpAfter:0}]).granted,0);assert.equal(S.combat(g,[{enemyId:'two',removed:true,hpBefore:2,hpAfter:0}]).granted,1);assert.equal(g.partyEvidence1058,1);});
test('Q014 threshold counts canonical Evidence, selects a connected Urban site and spawns once',()=>{const g=fresh('Q014');g.partyEvidence1058=3;g.tiles['50,50']={terrain:'Urban',enemies:[]};assert.equal(S.exposeKiller(g),1);assert.equal(g.tiles['2,0'].enemies[0].workbookId,'E047');assert.equal(g.tiles['50,50'].enemies.length,0);assert.equal(S.exposeKiller(g),0);});
test('Q015 unlocks the barracks at three Urban reveals and first hunters spawn once',()=>{const g=fresh();const t=g.tiles['1,0'];assert.equal(S.onRevealQuest(g,t),2);assert.equal(S.onRevealQuest(g,t),0);g.tiles['3,0']={id:'L072',terrain:'Urban',enemies:[]};S.onRevealQuest(g,g.tiles['3,0']);assert.equal(g.pool[0].id,'L073');});
test('migration and preservation keep canonical Evidence and pending rolls; stale Quest data cannot reset suspect receipts',()=>{const g=fresh('Q016');g.campaign.genericQuest.counters.evidence=2;assert.equal(S.migrate(g),true);assert.equal(g.partyEvidence1058,2);const next=JSON.parse(JSON.stringify(g));next.campaign.genericQuest.counters.evidence=99;next.campaign.genericQuest.flags.suspects={forged:{type:'Cult'}};S.preserve(g,next);assert.equal(next.campaign.genericQuest.counters.evidence,2);assert.deepEqual(next.campaign.genericQuest.flags.suspects,{});assert.equal(S.migrate(next),false);});

test('Q015 requires a living carrier, a genuinely unlocked Watch Barracks, and no pending Hunter roll', () => {
 const g=fresh();
 const barracks={id:'L073',terrain:'Urban',edges:{W:1},revealed:true,enemies:[]};
 g.tiles['0,1']={id:'L072',terrain:'Urban',revealed:true,enemies:[]};
 g.tiles['3,0']=barracks;g.tiles['2,0'].edges.E=1;
 g.hero={x:2,y:0};
 assert.equal(S.witnessVictory(g),null);
 const roll=S.witnessStart(g,'Aldric',g.hero,{x:3,y:0},()=>4);
 assert.equal(roll.tileKey,'3,0');
 g.hero={x:3,y:0};
 assert.equal(S.witnessVictory(g),null);
 assert.equal(S.witnessResolve(g,'Aldric').result,4);
 assert.deepEqual(S.witnessVictory(g),{carrier:'Aldric',tileKey:'3,0',harm:0});
 g.tiles['0,1'].faceDown=true;
 assert.equal(S.witnessVictory(g),null);
 g.tiles['0,1'].faceDown=false;g.tiles['0,1'].id='L070';
 assert.equal(S.witnessVictory(g),null);
 g.tiles['0,1'].id='L072';g.hp=0;
 assert.equal(S.witnessVictory(g),null);
 g.hp=12;g.campaign.genericQuest.counters.harm=4;
 assert.equal(S.witnessVictory(g),null);
});

test('Witness Testimony remains a single nonspendable Party record and supports saved item objects', () => {
 const legacy={id:'LT162',qty:1,source:'Q015'};
 const g=fresh('Q016'),progress=g.campaign.genericQuest;
 g.partyQuestItems=[legacy,'LT121'];
 progress.flags.suspects={L069:{type:'Innocent'},L070:{type:'Innocent'}};
 assert.equal(S.question(g,'Aldric').suspicion,0);
 assert.equal(progress.flags.testimonyIgnored,true);
 const resumed=structuredClone(g);
 resumed.hero.x=1;
 assert.equal(S.question(resumed,'Aldric').suspicion,1);
 assert.deepEqual(resumed.partyQuestItems,[legacy,'LT121']);
 const forged={partyQuestItems:['LT162','LT162','LT121']};
 S.preserveTestimony({},forged);
 assert.deepEqual(forged.partyQuestItems,['LT121']);
 const stale={partyQuestItems:['LT121']};
 S.preserveTestimony(g,stale);
 assert.deepEqual(stale.partyQuestItems,[legacy,'LT121']);
});

test('L069 Back Alleys hides only the first actual Q015 reinforcement and clears only that source on leaving',()=>{
 const W=require('../public/enemy-world-v1074.js'),status=require('../public/status-rules-33627.js');
 const g=fresh(),ward=g.tiles['0,0'];
 g.tiles["1,0"].edges={W:1};
 const marked={name:'Hidden',sourceId:'L069'},otherHidden={name:'Hidden',sourceId:'elsewhere'};
 g.partyHeroes=['Aldric','Lyra','Seraphine'];
 g.lyra={hp:8,x:2,y:0};g.seraphine={hp:10,x:2,y:0};
 S.spawn(ward,'E033');
 const move=(from,to)=>{
  assert.equal(S.witnessStart(g,'Aldric',{x:from,y:0},{x:to,y:0},()=>1)?.result,1);
  g.hero={x:to,y:0};
  return S.witnessResolve(g,'Aldric');
 };
 assert.equal(move(0,1).spawned,2);
 assert.deepEqual(ward.enemies.map(enemy=>enemy.conditions),[[],[marked],[]]);
 assert.equal(status.isConcealed(ward.enemies[1]),true);
 ward.enemies[1].conditions.push(otherHidden);
 const departing=ward.enemies[1];
 assert.equal(W.moveUnit(g,{type:'moveEnemy',targetUid:W.uid(g,departing),toKey:'1,0'}),true);
 assert.deepEqual(departing.conditions,[otherHidden]);
 assert.equal(g.partyResourceSources1058.backAlleysHidden1061,true);
 const loaded=structuredClone(g);
 assert.equal(S.migrate(loaded),false);
 assert.equal(loaded.partyResourceSources1058.backAlleysHidden1061,true);
 g.round++;assert.equal(move(1,0).spawned,1);
 g.round++;assert.equal(move(0,1).spawned,1);
 assert.deepEqual(ward.enemies.map(enemy=>enemy.conditions),[[],[],[]]);
 assert.deepEqual(departing.conditions,[otherHidden]);
 const retry=fresh();retry.campaign.instanceId32537='new-quest';
 retry.tiles["1,0"].edges={W:1};
 assert.equal(S.witnessStart(retry,'Aldric',{x:0,y:0},{x:1,y:0},()=>1)?.result,1);
 assert.equal(S.witnessResolve(retry,'Aldric').spawned,1);
 assert.deepEqual(retry.tiles['0,0'].enemies[0].conditions,[marked]);
});

function q016CurfewFixture(penalized){
 const g=fresh('Q016'),progress=g.campaign.genericQuest;
 Object.entries(g.tiles).forEach(([key,tile],i)=>{
  tile.id=['L066','L062','L067'][i];tile.revealed=true;
 });
 progress.counters.suspicion=penalized?1:0;
 g.campaign.effects=penalized?['WE005 penalty: begin WE006 with Suspicion 1 and add E035 to the first scripted combat.']:[];
 return g;
}
const q016Roster=tile=>tile.enemies.map(enemy=>enemy.workbookId);

test('WE005 adds one Q016 Acolyte to the first scripted Cult combat and leaves ordinary spawns and later Cults alone',()=>{
 for(const penalized of [true,false]){
  const g=q016CurfewFixture(penalized),flags=g.campaign.genericQuest.flags;
  flags.suspects={L066:{type:'Cult'},L062:{type:'Cult'}};
  S.spawn(g.tiles['2,0'],'E035');
  const ordinary=g.tiles['2,0'].enemies[0];
  assert.equal(S.question(g,'Aldric').spawned,penalized?2:1);
  assert.deepEqual(q016Roster(g.tiles['0,0']),penalized?['E035','E035']:['E035']);
  assert.equal(g.tiles['2,0'].enemies[0],ordinary);
  assert.equal(flags.we005FirstScriptedCombat1058,penalized?true:undefined);
  const restored=JSON.parse(JSON.stringify(g));
  assert.ok(S.question(restored,'Aldric').error);
  restored.hero.x=1;
  assert.equal(S.question(restored,'Aldric').spawned,1);
  assert.deepEqual(q016Roster(restored.tiles['1,0']),['E035']);
 }
});

test('WE005 joins the first Q016 Suspicion-three Agent combat before any Cult and preserves its receipt against stale state',()=>{
 const g=q016CurfewFixture(true),flags=g.campaign.genericQuest.flags;
 flags.suspects={L066:{type:'Innocent'},L062:{type:'Innocent'},L067:{type:'Cult'}};
 assert.deepEqual(S.question(g,'Aldric'),{spawned:0,granted:0,exposed:0,suspicion:2});
 assert.equal(flags.we005FirstScriptedCombat1058,undefined);
 const before=structuredClone(g);
 before.campaign.genericQuest.flags.we005FirstScriptedCombat1058=true;
 S.preserve(g,before);
 assert.equal(before.campaign.genericQuest.flags.we005FirstScriptedCombat1058,undefined);
 before.hero.x=1;
 const escalation=S.question(before,'Aldric');
 assert.deepEqual(escalation,{spawned:2,granted:0,exposed:0,suspicion:3});
 const target=Object.values(before.tiles).find(tile=>tile.enemies.some(enemy=>enemy.workbookId==='E036'));
 assert.deepEqual(q016Roster(target),['E036','E035']);
 const after=structuredClone(before);
 delete after.campaign.genericQuest.flags.we005FirstScriptedCombat1058;
 S.preserve(before,after);
 assert.equal(after.campaign.genericQuest.flags.we005FirstScriptedCombat1058,true);
 after.hero.x=2;
 const cult=S.question(after,'Aldric');
 assert.deepEqual(cult,{spawned:1,granted:1,exposed:1,suspicion:4});
 assert.equal(Object.values(after.tiles).flatMap(q016Roster).filter(id=>id==='E035').length,2);
});

test('WE005 never adds a second Q016 reinforcement in a legacy mid-Quest save and waits for actual delayed placement',()=>{
 for(const flags of [
  {suspects:{L066:{type:'Cult',revealed:true},L062:{type:'Cult'}}},
  {suspects:{L062:{type:'Cult'}},suspicion3Spawned:true}
 ]){
  const g=q016CurfewFixture(true);
  g.campaign.genericQuest.flags=flags;
  g.hero.x=1;
  assert.equal(S.question(g,'Aldric').spawned,1);
  assert.deepEqual(q016Roster(g.tiles['1,0']),['E035']);
 }
 const g=q016CurfewFixture(true),flags=g.campaign.genericQuest.flags;
 flags.suspects={L075:{type:'Cult',revealed:true,spawnPending1058:true},L067:{type:'Cult'}};
 const deferred={id:'L075',terrain:'Urban',enemies:[]};
 assert.equal(S.onRevealQuest(g,g.tiles['0,0']),0);
 assert.equal(S.onRevealQuest(g,deferred),2);
 assert.deepEqual(q016Roster(deferred),['E035','E035']);
 assert.equal(S.onRevealQuest(g,deferred),0);
 g.hero.x=2;
 assert.equal(S.question(g,'Aldric').spawned,1);
});
