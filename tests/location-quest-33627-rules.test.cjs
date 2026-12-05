'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../public/location-quest-rules-33627.js');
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
