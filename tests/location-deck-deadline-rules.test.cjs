'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const L=require('../public/location-quest-rules-33627.js'),Q=require('../public/quest-transition-rules-33626.js'),W=require('../public/world-event-chain-rules-33627.js');
const t=id=>({id});
test('pool repair excludes all in-play, reserved, skipped and discarded physical Location IDs and keeps the first legal copy in order',()=>{
 const g={tiles:{'0,0':t('L000'),'1,0':t('L010')},pool:['L010','L047','L001','L001','L003','L004','L017','L043'].map(t),explorationDiscard3304:[t('L003')]};
 const before=structuredClone(g.tiles),pending={Rowan:{kind:'explore',tile:t('L047'),skipped:[t('L004')]}};
 const out=L.repairLocationPool(g,{pendingByHero:pending,localPending:t('L017')});
 assert.deepEqual(g.pool.map(x=>x.id),['L001','L043']);assert.equal(out.removed.length,6);assert.deepEqual(g.tiles,before);assert.equal(L.repairLocationPool(g).changed,false);
});
test('duplicate identity is illegal at both the same coordinate and a new coordinate; a different card may use a free coordinate',()=>{
 const g={tiles:{'0,0':t('L000'),'1,0':t('L047')}};
 assert.match(L.placementIssue(g,t('L047'),'2,0'),/already in play/);assert.match(L.placementIssue(g,t('L047'),'1,0'),/already in play/);
 assert.match(L.placementIssue(g,t('L010'),'1,0'),/occupied/);assert.equal(L.placementIssue(g,t('L010'),'2,0'),'');
});
test('a new attempt may use the same physical Location IDs on a rebuilt board',()=>{
 const g={tiles:{'0,0':t('L000')},pool:[t('L047'),t('L010')]};assert.equal(L.repairLocationPool(g).changed,false);
 assert.equal(L.placementIssue(g,t('L047'),'1,0'),'');
});

function stalledCathedral(){
 const origin={id:'L183',terrain:'Ruins',revealed:true,visited:true,edges:{N:1,E:0,S:1,W:1},enemies:[{id:'E100',hp:14}]};
 const crypt={id:'L184',terrain:'Ruins',edges:{N:1,E:1,S:1,W:0},searchCount:0,visited:false,enemies:[]};
 const quest={id:'Q054',resolved:false,flags:{revealed:{L183:true}},objectives:{
  'L183#0':{loc:'L183',hp:0,max:2},'L183#1':{loc:'L183',hp:1,max:2},'L184#0':{loc:'L184',hp:1,max:2}}};
 const g={phase:'Hero Phase',partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},actions:1,lyra:{x:0,y:0,actions:2},
  campaign:{currentQuest:'Q054',activeEvent:'WE018',questStatus:{Q054:'Available'},c56Quest:quest},tiles:{'0,0':origin},pool:[t('L181'),crypt,t('L185'),t('L180')]};
 return {g,origin,crypt,quest};
}
test('Q054 room recovery places the exact saved Salt Crypt once while preserving actions, Bells, and pool order',()=>{
 const {g,origin,crypt,quest}=stalledCathedral(),context={pendingByHero:{}},before=structuredClone(g);
 const result=L.repairLocationPool(g,context);
 assert.deepEqual(result,{changed:true,removed:[]});
 assert.equal(g.tiles['0,-1'],crypt);assert.equal(g.tiles['0,0'],origin);assert.deepEqual(origin,before.tiles['0,0']);
 assert.equal(crypt.revealed,true);assert.equal(crypt.visited,false);assert.deepEqual(crypt.enemies,[]);
 assert.deepEqual(g.pool.map(card=>card.id),['L181','L185','L180']);
 assert.deepEqual(quest.flags.revealed,{L183:true,L184:true});
 assert.deepEqual(quest.objectives,before.campaign.c56Quest.objectives);
 assert.equal(g.actions,before.actions);assert.deepEqual(g.lyra,before.lyra);
 assert.deepEqual(L.repairLocationPool(g,context),{changed:false,removed:[]});
});
test('Q054 room recovery leaves reserved, already-explored, blocked, and out-of-scope saves alone',()=>{
 const blockedCases=[
  {context:{}},
  {context:{pendingByHero:{Lyra:{kind:'explore',tile:t('L185')}}}},
  {context:{pendingByHero:{},legacyPending:{pLoc:t('L184')}}},
  {context:{pendingByHero:{},legacyPending:{skipLoc:[t('L184')]}}},
  {alter:({g})=>{g.pendingExploreHero3257='Lyra'}},
  {alter:({g})=>{g.partyHeroes=['Aldric']}},
  {alter:({g})=>{g.campaign.downtime=true}},
  {alter:({g})=>{g.tiles['1,0']=t('L185');g.pool=g.pool.filter(card=>card.id!=='L185')}},
  {alter:({g})=>{g.pool=g.pool.filter(card=>card.id!=='L184')}},
  {alter:({origin})=>{origin.edges.N={open:true,fractured:true}}},
  {alter:({crypt})=>{crypt.edges.S={open:true,blocked:true}}},
  {alter:({quest})=>{quest.objectives['L184#0'].hp=0}},
 ];
 for(const {context={pendingByHero:{}},alter} of blockedCases){
  const fixture=stalledCathedral();alter?.(fixture);
  const before=structuredClone(fixture.g),result=L.repairLocationPool(fixture.g,context);
  // The unrelated pool de-duplication still applies to a live reserved card.
  if(context.pendingByHero?.Lyra)before.pool=before.pool.filter(card=>card.id!=='L185');
  assert.equal(result.changed,!!context.pendingByHero?.Lyra);
  assert.deepEqual(fixture.g,before);
 }
});

test('all timed events permit an attempt on the last day until that attempt resolves; cannot begin another after deadline',()=>{
 for(let i=1;i<=24;i++){const id='WE'+String(i).padStart(3,'0'),ev=W.event(id),q=ev.quests[0].id;
  if(!ev.dayLimit)continue;const c={activeEvent:id,currentQuest:q,day:ev.dayLimit,downtime:true,questStatus:{[q]:'Available'},history:[{event:id,quest:q,day:ev.dayLimit-1,outcome:'Failed'}]};
  const g={campaign:c};assert.equal(Q.deadlineSpent(g),false,id);assert.equal(Q.available(g,q),true,id);
  for(const outcome of ['Completed','Failed','Retreated']){c.history[1]={event:id,quest:q,day:ev.dayLimit,outcome};assert.equal(Q.deadlineSpent(g),true,id);assert.equal(Q.available(g,q),false,id)}
  c.history.pop();c.day++;assert.equal(Q.available(g,q),false,id);
 }
});
test('prior event final-day history does not expire the new event and untimed finales never expire',()=>{
 const history=[{event:'WE001',quest:'Q003',day:5,outcome:'Failed'}];
 assert.equal(Q.available({campaign:{activeEvent:'WE002',currentQuest:'Q004',day:1,history}},'Q004'),true);
 assert.equal(Q.available({campaign:{activeEvent:'WE004',currentQuest:'Q010',day:99,history}},'Q010'),true);
});
test('legacy Q002 repairs reserve drawn and skipped Locations, and solo legal check enforces unique IDs',()=>{
 const html=fs.readFileSync('public/index.html','utf8');
 for(const name of ['repairQ002Pool32564','repairQ002Required3267']){
  const at=html.indexOf('function '+name+'()'),body=html.slice(at,at+1100);assert.ok(at>=0);assert.ok(body.includes('pLoc'));assert.ok(body.includes('skipLoc'));assert.ok(body.includes('explorationDiscard3304'));
 }
 assert.ok(html.includes('Object.values(g.tiles||{}).some(placed=>placed?.id===t.id)'));
});

function oldQ063() {
 return {
  phase: 'Hero Phase', round: 3, actions: 2, hero: {x: 0, y: 0}, gold: 90,
  tiles: {'0,0': {id: 'L214', visited: true, enemies: []}},
  pool: [t('L210'), t('L211'), t('L215'), t('L216')],
  campaign: {
   currentQuest: 'Q063', activeEvent: 'WE021', day: 3, questStatus: {Q063: 'Available'},
   c56Quest: {id: 'Q063', resolved: false, flags: {revealed: {}}, objectives: {'L215#0': {hp: 1, max: 2}}},
  },
 };
}

test('Q063 saves recover the exact authored Road once, behind the existing pool order', () => {
 const content = fs.readFileSync('public/campaign56-3350.js', 'utf8');
 const readCatalog = name => {
  const prefix = `const ${name}=`;
  return JSON.parse(content.split('\n').find(line => line.startsWith(prefix)).slice(prefix.length, -1));
 };
 const printed = readCatalog('C56_QUESTS').Q063;
 const road = readCatalog('C56_LOCATIONS').find(location => location.id === 'L208');
 const mirror = readCatalog('C56_WORKBOOK_ROWS').Quests.find(row => row['Card ID'] === 'Q063');
 assert.deepEqual(printed.pool, ['L208', 'L210', 'L211', 'L214', 'L215', 'L216']);
 assert.deepEqual(mirror['Shuffle / Include Locations'].split(','), printed.pool);
 assert.equal(printed.start, 'L214');
 const g = oldQ063();
 const before = structuredClone(g);
 assert.deepEqual(L.repairLocationPool(g), {changed: true, removed: []});
 assert.deepEqual(g, {...before, pool: [...before.pool, {...road, searchCount: 0, visited: false, enemies: []}]});
 assert.deepEqual(L.repairLocationPool(g), {changed: false, removed: []});
});

test('Q063 does not reissue the Road from any draw, discard, revealed board, or other quest', () => {
 const road = t('L208');
 for (const [mutate, context = {}] of [
  [g => {g.pool.push(road);}],
  [g => {g.tiles['0,-1'] = road;}],
  [g => {g.explorationDiscard3304 = [road];}],
  [g => {g.campaign.c56Quest.flags.revealed.L208 = true;}],
  [g => {g.campaign.currentQuest = 'Q062';}],
  [g => {g.campaign.downtime = true;}],
  [g => {g.campaign.questStatus.Q063 = 'Completed';}],
  [() => {}, {localPending: road}],
  [() => {}, {skipped: [road]}],
  [() => {}, {legacyPending: {pLoc: road}}],
  [() => {}, {legacyPending: {skipLoc: [road]}}],
  [() => {}, {pendingByHero: {Aldric: {kind: 'explore', tile: road}}}],
  [() => {}, {pendingByHero: {Aldric: {kind: 'explore', skipped: [road]}}}],
  [() => {}, {roomClient: true}],
 ]) {
  const g = oldQ063();
  mutate(g);
  const before = structuredClone(g);
  assert.deepEqual(L.repairLocationPool(g, context), {changed: false, removed: []});
  assert.deepEqual(g, before);
 }
 const victory = oldQ063();
 victory.campaign.questStatus.Q063 = 'Completed';
 victory.campaign.afterQuestExplore32920 = {active: true, quest: 'Q063'};
 victory.campaign.c56Quest.resolved = true;
 assert.equal(L.repairLocationPool(victory).changed, true);
});

test('Q063 requires a revealed, open Scorched Road connection only for Ember Wells', () => {
 const g = oldQ063();
 const wells = {id: 'L211', edges: {W: 1}};
 assert.equal(L.q063LocationAvailable(g, wells), false);
 assert.match(L.q063RoutePlacementIssue(g, wells, 1, -1, wells.edges), /open connection/);
 assert.equal(L.q063LocationAvailable(g, t('L215')), true);
 assert.equal(L.q063RoutePlacementIssue(g, t('L215'), 1, 0, {W: 1}), '');
 g.tiles['0,-1'] = {id: 'L208', revealed: false, edges: {E: 1}};
 assert.equal(L.q063LocationAvailable(g, wells), false);
 g.tiles['0,-1'].revealed = true;
 assert.equal(L.q063LocationAvailable(g, wells), true);
 assert.match(L.q063RoutePlacementIssue(g, wells, 1, 0, wells.edges), /open connection/);
 assert.equal(L.q063RoutePlacementIssue(g, wells, 1, -1, wells.edges), '');
 g.tiles['0,-1'].edges.E = {open: true, blocked: true};
 assert.match(L.q063RoutePlacementIssue(g, wells, 1, -1, wells.edges), /open connection/);
});
