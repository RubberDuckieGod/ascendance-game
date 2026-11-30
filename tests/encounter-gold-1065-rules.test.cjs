'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../server/encounter-gold-1065.js');
function game(){return {round:1,gold:20,campaign:{currentQuest:'Q001',instanceId32537:'a'},tiles:{'0,0':{enemies:[{roomEnemyId3301:'x',workbookId:'E001',hp:2,encounterToken:'a'},{roomEnemyId3301:'y',workbookId:'E006',hp:4,encounterToken:'a'}]}}}}
function pending(id='EN001',serial=1,extra={}){return {hero:'Mira',card:{id,name:'Encounter',reward:'15 Gold'},encounterSerial33621:serial,severity:5,...extra}}
test('party combat Gold waits for every registered enemy and includes the Elite bonus exactly once',()=>{const g=game(),p=pending();assert.equal(G.register(g,p,[{roomEnemyId:'x'},{roomEnemyId:'y'}]).amount,20);assert.equal(g.gold,20);g.tiles['0,0'].enemies[0].hp=0;assert.equal(G.settle(g).granted,0);g.tiles['0,0'].enemies[1].hp=0;assert.equal(G.settle(g).granted,20);assert.equal(g.gold,40);assert.equal(G.settle(g).granted,0);const stale=game();G.preserve(g,stale);assert.equal(stale.encounterGold1065.entries['1'].awarded,true)});
test('plain direct Gold is committed once and conditional or choice effects are not auto-awarded',()=>{const g=game(),p=pending('EN059',2,{text:'Gain 15 Gold'});assert.equal(G.register(g,p,[]).granted,15);assert.equal(G.register(g,p,[]).duplicate,true);assert.equal(g.gold,35);assert.equal(G.amount(pending('EN006'),[{workbookId:'E001'}]),0);assert.equal(G.amount(pending('EN015'),[{workbookId:'E001'}]),15);assert.equal(G.amount(pending('EN005'),[{workbookId:'E001'}]),0)});

test('EN009: only the printed severity 1–2 branch awards exactly 10 Gold, never a second time',()=>{
 for(const severity of [1,2,3,4,5,6,7,8]){
  const g=game(),p=pending('EN009',3,{severity,text:severity<=2?'Gain 10 Gold':severity<=4?'Draw 1 Loot card':severity<=6?'Draw 1 Loot and 1 Item':'Draw 1 Loot and 1 Equipment; then spawn 1 E011'});
  const expected=severity<=2?10:0;
  assert.equal(G.amount(p,[]),expected);
  assert.equal(G.register(g,p,[]).granted||0,expected);assert.equal(g.gold,20+expected);
  G.register(g,p,[]);assert.equal(G.settle(g).granted,0);assert.equal(g.gold,20+expected);
 }
});

const Completion1090=require('../server/encounter-completion-rules-33627.js');
function complete1090(g,registered,id,severity){
 const p=pending(id,1,{severity});
 if(registered){
  const registeredResult=G.register(g,p,[{roomEnemyId:'x'},{roomEnemyId:'y'}]);assert.equal(registeredResult.registered,true);
 }else g.activeEncounter320={token:'a',id,name:'Restored Encounter',severity};
 const before=Completion1090.capture(g),active=g.activeEncounter320;
 g.tiles['0,0'].enemies.shift();
 const first=Completion1090.closeDefeated(g,before,{actor:'Mira',commandId:'first',applied:[{enemyId:'x',removed:true,hpBefore:2,hpAfter:0}]});
 assert.equal(first.closed,false);assert.deepEqual(G.settleClosed(g,active,first),{granted:0,reputation:0});assert.equal(G.settle(g).granted,0);
 const last=Completion1090.capture(g);g.tiles['0,0'].enemies=[];
 const closed=Completion1090.closeDefeated(g,last,{actor:'Mira',commandId:'last',applied:[{enemyId:'y',removed:true,hpBefore:4,hpAfter:0}]});
 assert.equal(closed.closed,true);
 const payout=G.settleClosed(g,active,closed),registeredGold=G.settle(g).granted;
 assert.equal(payout.reputation,severity>=7?2:1);
 assert.equal(payout.granted+registeredGold,id==='EN008'?15:0);
 assert.equal(g.gold,id==='EN008'?35:20);assert.equal(g.reputation,severity>=7?2:1);
 assert.deepEqual(G.settleClosed(g,active,closed),{granted:0,reputation:0});assert.equal(G.settle(g).granted,0);
 const stale=structuredClone(g);stale.activeEncounter320=active;delete stale.encounterCompletionAuthority33627;Completion1090.preserve(g,stale);
 assert.equal(stale.activeEncounter320,null);assert.deepEqual(stale.encounterCompletionAuthority33627,g.encounterCompletionAuthority33627);
}
test('EN008 and EN019 verified combat rewards settle once for both fresh registered encounters and restored legacy active encounters',()=>{
 for(const registered of [true,false])for(const id of ['EN008','EN019'])for(const severity of [5,7])complete1090(game(),registered,id,severity);
});
test('non-combat choices do not register or award combat Reputation',()=>{
 for(const id of ['EN008','EN019'])for(const severity of [1,2,3,4]){
  assert.equal(G.combatReputation(id,severity),0);
  assert.equal(G.register(game(),pending(id,1,{severity}),[]).registered,false);
 }
});

test('explicit legacy EN008 and EN019 completion claims defer only the printed currency until a verified kill',()=>{
 for(const registered of [true,false])for(const id of ['EN008','EN019'])for(const severity of [5,7]){
  const g=game();g.reputation=0;const p=pending(id,1,{severity});
  if(registered)G.register(g,p,[{roomEnemyId:'x'},{roomEnemyId:'y'}]);
  else g.activeEncounter320={token:'a',id,name:'Restored',severity};
  const reward={gold:g.gold+(id==='EN008'?15:0),reputation:severity>=7?2:1,inventory:{Mira:[{id:'other',qty:1}]}};
  const deferred=G.deferLegacyReward(g,reward,'Encounter completion reward');
  assert.equal(deferred.deferred,true);assert.equal(deferred.resources.gold,20);assert.equal(deferred.resources.reputation,0);assert.deepEqual(deferred.resources.inventory,reward.inventory);
  assert.equal(g.gold,20);assert.equal(g.reputation,0);
  assert.equal(G.deferLegacyReward(g,reward,'unrelated resource transaction'),null);
  assert.ok(G.deferLegacyReward(g,{...reward,gold:999},'Encounter completion reward').error);
  if(registered&&id==='EN008')assert.equal(G.deferLegacyReward(g,{...reward,gold:20},'Encounter completion reward').deferred,true);
 }
});
