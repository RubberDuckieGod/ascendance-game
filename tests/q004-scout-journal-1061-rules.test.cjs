'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Q=require('../public/q004-scout-journal-1061.js');
const W=require('../public/enemy-world-v1074.js');
const D=require('../public/downtime-rules-33622.js');
const Rewards=require('../public/quest-rewards-rules-33622.js');
const Kit=require('../public/scout-kit-rules-1061.js');
const enemy=id=>({...W.C.byId[id],enemyId:id,conditions:[]});
const location=(id,terrain,fields={})=>({id,terrain,revealed:true,enemies:[],...fields});
const input=(id,qty=1)=>({id,qty,kind:'loot',key:'loot:'+id});
function game(party=['Aldric']){
 return {
  partyHeroes:party,activeHero:'Aldric',hero:{x:0,y:0},hp:12,actions:3,phase:'Hero Phase',round:1,
  equipped:{Aldric:{Accessory:[]}},inventory:{Aldric:[]},lootDeck:['LT031'],lootDiscard:[],partyQuestItems:[],
  gold:20,tiles:{'0,0':location('L000','Village',{name:'Stonebrook',visited:true})},
  pool:[location('L019','Forest'),location('L001','Road'),location('L045','Forest'),location('L007','Forest')],
  campaign:{activeEvent:'WE002',day:1,instanceId32537:'journal-rules',currentQuest:'Q004',questStatus:{Q004:'Available'},history:[],professionMastery3280:{Artificing:4}}
 };
}
function reveal(g,key,id,terrain,extra={}){
 g.tiles[key]=location(id,terrain);
 return Q.reveal(g,key,{makeEnemy:enemy,identifyEnemy:en=>W.uid(g,en),random:()=>0.999,...extra});
}
const ids=tile=>tile.enemies.map(en=>en.enemyId);
const proof=g=>g.campaign[Q.recordField];
const damage=(g,en,n=99)=>W.damageEnemy(g,en,n,{isAttack:true,attackerId:'Aldric',attackerKind:'hero'});

test('Q004 holds the one real War Camp until three distinct Forest reveals even while the Journal is already carried',()=>{
 const g=game(['Aldric','Lyra']);
 assert.ok(Q.prepare(g));assert.deepEqual(g.pool.map(x=>x.id),['L001','L045','L007']);
 g.partyQuestItems.push('LT121');
 reveal(g,'1,0','L002','Forest');
 assert.deepEqual(ids(g.tiles['1,0']),['E004','E004','E001']);
 assert.equal(g.tiles['1,0'].enemies.filter(en=>Q.isOpeningScout(g,en)).length,2);
 reveal(g,'2,0','L006','Forest');
 assert.deepEqual(ids(g.tiles['2,0']),['E002','E001']);
 g.tiles['1,1']=location('L002','Forest');
 g.tiles['0,1']=location('L005','Forest',{revealed:false});
 assert.equal(Q.available(g,'L019'),false);
 assert.equal(g.campaign.genericQuest.counters.trails,2);
 g.pool=g.pool.filter(tile=>tile.id!=='L007');
 assert.equal(Kit.protectedLocation(g,g.pool.find(tile=>tile.id==='L045')),true);
 g.pool.push(location('L034','Road'),location('L003','Road'));
 reveal(g,'3,0','L007','Forest');
 assert.deepEqual(ids(g.tiles['3,0']),['E013','E004']);
 assert.equal(Q.isOpeningScout(g,g.tiles['3,0'].enemies[1]),false);
 assert.equal(Q.available(g,'L019'),true);
 assert.equal(g.pool.findIndex(x=>x.id==='L019'),2);
 assert.equal(g.campaign.genericQuest.counters.trails,3);
 assert.equal(Q.reveal(g,'3,0',{makeEnemy:enemy}).changed,false);
 assert.equal(g.pool.filter(x=>x.id==='L019').length,1);
 assert.equal(g.campaign.genericQuest.flags[Q.campField],undefined);
});

test('Legacy prepared Q004 saves repair the missing War Camp once and still require three Forest reveals',()=>{
 const recoveryTile=require('../server/masterworks-recon-locations-1061.json').locations.L019;
 const g=game();g.pool=g.pool.filter(tile=>tile.id!=='L019');
 g.campaign.playerScaling32761={current:{kind:'QUEST',id:'Q004'}};
 assert.equal(Q.prepare(g,{recoveryTile}),true);
 assert.deepEqual(g.campaign.genericQuest.flags[Q.campField],recoveryTile);
 assert.equal(Q.available(g,'L019'),false);
 assert.equal(Q.prepare(g,{recoveryTile}),false);
 for(const [i,id] of ['L002','L006','L007'].entries())reveal(g,`${i+1},0`,id,'Forest');
 assert.deepEqual(g.pool.filter(tile=>tile.id==='L019'),[recoveryTile]);
 const saved=structuredClone(g);
 assert.equal(Q.prepare(saved,{recoveryTile}),false);
 assert.deepEqual(saved,g);
});

test('War Camp recovery respects real held, board, pending, discarded and unprepared stock',()=>{
 const recoveryTile=require('../server/masterworks-recon-locations-1061.json').locations.L019;
 for(const [prepare,context] of [
  [g=>{g.tiles['1,0']={...recoveryTile}},{}],
  [g=>{g.explorationDiscard3304=[recoveryTile]},{}],
  [()=>{}, {pendingByHero:{Aldric:{tile:recoveryTile}}}],
  [()=>{}, {legacyPending:{explorationPlacement1061:{tile:recoveryTile}}}],
  [()=>{}, {legacyPending:{scoutKitPlacement1061:{tile:recoveryTile}}}],
  [()=>{}, {legacyPending:{skipLoc:[recoveryTile]}}],
  [g=>{delete g.campaign.playerScaling32761},{}],
 ]){
  const g=game();g.pool=g.pool.filter(tile=>tile.id!=='L019');
  g.campaign.playerScaling32761={current:{kind:'QUEST',id:'Q004'}};
  prepare(g);Q.prepare(g,{...context,recoveryTile});
  assert.equal(g.pool.some(tile=>tile.id==='L019'),false);
  assert.equal(g.campaign.genericQuest.flags[Q.campField],undefined);
 }
});

test('Only a real defeat of a Q004 opening Scout awards the physical Journal once, even across camp reveal and reload',()=>{
 const g=game();
 g.lootDeck.push('LT121');
 g.lootDiscard.push({id:'LT121',origin:'legacy'},'LT034');
 Q.prepare(g);
 reveal(g,'1,0','L002','Forest');
 const [first,second]=g.tiles['1,0'].enemies;
 assert.deepEqual(ids(g.tiles['1,0']),['E004','E004']);
 const unrelated=enemy('E004');g.tiles['0,0'].enemies.push(unrelated);
 assert.equal(damage(g,unrelated).defeated,true);
 assert.equal(proof(g),undefined);
 assert.equal(damage(g,first,1).defeated,false);
 assert.equal(proof(g),undefined);
 assert.equal(damage(g,first).defeated,true);
 assert.deepEqual(g.partyQuestItems,['LT121']);
 assert.deepEqual(g.lootDeck,['LT031']);
 assert.deepEqual(g.lootDiscard,['LT034']);
 assert.equal(proof(g).enemyUid,first.enemyUid1074);
 assert.equal(proof(g).sourceTileKey,'1,0');
 assert.equal(proof(g).actor,'Aldric');
 damage(g,second);
 reveal(g,'2,0','L006','Forest');
 reveal(g,'3,0','L007','Forest');
 g.pool=g.pool.filter(tile=>tile.id!=='L019');
 reveal(g,'4,0','L019','Forest');
 assert.deepEqual(ids(g.tiles['4,0']),['E010','E013','E001','E002']);
 const reloaded=structuredClone(g);
 assert.deepEqual(reloaded.partyQuestItems,['LT121']);
 assert.deepEqual(proof(reloaded),proof(g));
});

test('CR174 spends the three appropriate carried documents, preserving the Journal reward receipt through completion and replay',()=>{
 const g=game();
 reveal(g,'1,0','L002','Forest');
 damage(g,g.tiles['1,0'].enemies[0]);
 g.campaign.questStatus.Q004='Completed';
 g.campaign.downtime=true;
 g.partyQuestItems.push('LT122');
 g.inventory.Aldric.push(input('LT114'));
 assert.equal(D.act(g,'Aldric','Craft').error,undefined);
 const exact=structuredClone(proof(g));
 assert.equal(D.craft(g,'Aldric','CR174').resultName,'Goblin Intelligence Dossier');
 assert.equal(g.gold,0);assert.equal(g.actions,3);
 assert.deepEqual(g.partyQuestItems,[]);assert.deepEqual(g.lootDiscard,['LT114']);assert.deepEqual(proof(g),exact);
 assert.ok(D.craft(g,'Aldric','CR174').error);
 const resumed=structuredClone(g);
 resumed.partyQuestItems.push('LT121');
 delete resumed.campaign[Q.recordField];
 Q.preserve(g,resumed);
 assert.deepEqual(resumed.partyQuestItems,[]);assert.deepEqual(proof(resumed),exact);
});

test('Canonical saves preserve already carried copies and only adopt an exact same-attempt authoritative Scout defeat',()=>{
 const g=game();reveal(g,'1,0','L002','Forest');
 const en=g.tiles['1,0'].enemies[0];en.roomEnemyId3301='authentic-scout';
 const successor=structuredClone(g);damage(successor,successor.tiles['1,0'].enemies[0]);
 const forged=structuredClone(successor);forged.campaign[Q.recordField].round++;
 Q.preserve(g,forged,{phaseResult:true});
 assert.equal(proof(forged),undefined);assert.deepEqual(forged.partyQuestItems,[]);
 const activeAdvance=structuredClone(g);activeAdvance.partyQuestItems=['LT121'];activeAdvance.campaign[Q.recordField]=proof(successor);
 Q.preserve(g,activeAdvance,{phaseResult:true});
 assert.equal(proof(activeAdvance),undefined);assert.deepEqual(activeAdvance.partyQuestItems,[]);
 const untrusted=structuredClone(successor);
 Q.preserve(g,untrusted);
 assert.equal(proof(untrusted),undefined);assert.deepEqual(untrusted.partyQuestItems,[]);
 Q.preserve(g,successor,{phaseResult:true});
 assert.equal(proof(successor).enemyUid,en.roomEnemyId3301);assert.deepEqual(successor.partyQuestItems,['LT121']);
 const old=game();old.partyQuestItems=[{id:'LT121',origin:'legacy'}];reveal(old,'1,0','L002','Forest');
 damage(old,old.tiles['1,0'].enemies[0]);
 assert.deepEqual(old.partyQuestItems,[{id:'LT121',origin:'legacy'}]);
 assert.ok(proof(old));
});

test('An accepted legacy War Camp placement can be finished, without duplicate stock or new early access',()=>{
 const g=game();Q.prepare(g);
 const received={...g.campaign.genericQuest.flags[Q.campField]};
 assert.equal(Q.available(g,received),false);
 assert.equal(Q.available(g,received,{legacyAccepted:true}),true);
 assert.ok(Q.prepare(g,{pendingByHero:{Aldric:{kind:'explore',tile:received}}}));
 assert.deepEqual(g.pool.filter(tile=>tile.id==='L019'),[]);
 assert.equal(g.campaign.genericQuest.flags[Q.campField],undefined);
 assert.equal(Q.available(g,received),false);
});

test('Fresh room setup and compatibility inventory writes cannot manufacture the Journal or its opening Scout source',()=>{
 const source=game();reveal(source,'1,0','L002','Forest');
 damage(source,source.tiles['1,0'].enemies[0]);
 const packet=structuredClone(source);
 packet.inventory.Aldric.push(input('LT121'),input('LT031'));
 packet.partyQuestItems=[];
 packet.lootDeck.push('LT121');packet.lootDiscard.push('LT121');
 Q.preserve(source,packet);
 assert.deepEqual(packet.partyQuestItems,['LT121']);
 assert.deepEqual(packet.lootDeck,['LT031']);assert.deepEqual(packet.lootDiscard,[]);
 assert.deepEqual(packet.inventory.Aldric,[input('LT031')]);
 Q.clearSeed(packet);
 assert.equal(proof(packet),undefined);assert.deepEqual(packet.partyQuestItems,[]);
 assert.equal(packet.tiles['1,0'].enemies.some(enemy=>enemy[Q.sourceField]),false);
 const legacy=game();legacy.inventory.Aldric.push(input('LT121'));
 reveal(legacy,'1,0','L002','Forest');damage(legacy,legacy.tiles['1,0'].enemies[0]);
 assert.deepEqual(legacy.inventory.Aldric,[input('LT121')]);assert.deepEqual(legacy.partyQuestItems,[]);
 assert.ok(proof(legacy));
});

test('Q004 tracks one War Chief across Locations and pays only for that exact defeat',()=>{
 const g=game();
 for(const [i,id] of ['L002','L006','L007','L019'].entries())reveal(g,`${i+1},0`,id,'Forest');
 const [bound]=g.tiles['4,0'].enemies.splice(0,1);
 const source=structuredClone(g[Q.chiefField]);
 assert.equal(source.uid,bound.enemyUid1074);
 g.tiles['0,0'].enemies.push(bound);
 const falseChief={...enemy('E010'),encounterToken:'unrelated'};
 g.tiles['4,0'].enemies.push(falseChief);
 assert.equal(damage(g,falseChief).defeated,true);
 assert.equal(Q.chiefVictory(g),false);
 const outcome=state=>{
  const next=structuredClone(state),c=next.campaign;
  c.lastQuestOutcome={quest:'Q004',outcome:'Completed',day:1};
  c.questStatus.Q004='Completed';c.day=2;c.downtime=true;c.genericQuest.resolved=true;
  c.history.push({event:'WE002',...c.lastQuestOutcome});
  return next;
 };
 assert.match(Rewards.awardTransition(g,outcome(g)).error,/confirmed defeat/);
 const removed=outcome(g);
 removed.tiles['0,0'].enemies=[];
 assert.match(Q.chiefPhaseError(g,removed),/remain in play/);
 assert.match(Rewards.adoptPhaseResult(g,removed).error,/confirmed defeat/);
 const defeated=structuredClone(g);
 assert.equal(damage(defeated,defeated.tiles['0,0'].enemies[0]).defeated,true);
 assert.equal(Q.chiefVictory(defeated),true);
 const exact=outcome(defeated);
 const chiefDefeat={uid:source.uid,hpBefore:bound.hp};
 assert.match(Rewards.adoptPhaseResult(g,exact).error,/confirmed defeat/);
 assert.match(Rewards.adoptPhaseResult(g,exact,{q004ChiefDefeat:{...chiefDefeat,uid:'another-chief'}}).error,/confirmed defeat/);
 const optimistic=structuredClone(exact);
 Q.preserve(g,optimistic);
 assert.deepEqual(optimistic[Q.chiefField],source);
 assert.equal(Rewards.adoptPhaseResult(g,exact,{q004ChiefDefeat:chiefDefeat}).receipt.quest,'Q004');
 assert.equal(Rewards.awardTransition(defeated,outcome(defeated)).receipt.quest,'Q004');
 Q.preserve(g,exact,{phaseResult:true,chiefDefeat});
 assert.equal(exact[Q.chiefField].defeat.hpAfter,0);
 assert.equal(Rewards.awardTransition(exact,outcome(exact)).duplicate,true);
});

test('Old active Q004 saves rebind a single real moved Chief and completed saves stay completed',()=>{
 const g=game();
 reveal(g,'4,0','L019','Forest',{identifyEnemy:undefined});
 const [chief]=g.tiles['4,0'].enemies.filter(en=>en.enemyId==='E010');
 g.tiles['4,0'].enemies=g.tiles['4,0'].enemies.filter(en=>en!==chief);
 g.tiles['0,0'].enemies.push({...enemy('E010'),hp:0,encounterToken:'old-enemy'});
 assert.equal(Q.recoverChief(g,en=>W.uid(g,en)),false);
 assert.equal(Q.chiefVictory(g),false);
 g.tiles['0,0'].enemies.push(chief);
 assert.equal(Q.recoverChief(g,en=>W.uid(g,en)),true);
 assert.equal(Q.chiefVictory(g),false);
 assert.equal(Q.recoverChief(g,en=>W.uid(g,en)),false);
 assert.equal(damage(g,chief).defeated,true);
 assert.equal(Q.chiefVictory(g),true);
 const prior=structuredClone(g);
 delete prior[Q.chiefField];prior.campaign.questStatus.Q004='Completed';
 prior.campaign.lastQuestOutcome={quest:'Q004',outcome:'Completed',day:1};
 assert.equal(Q.recoverChief(prior,en=>W.uid(prior,en)),false);
 assert.equal(Rewards.awardTransition(prior,structuredClone(prior)).legacyCompleted,true);
 assert.equal(prior.campaign.questStatus.Q004,'Completed');
});
