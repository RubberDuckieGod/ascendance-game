const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const rewards=require('../public/quest-rewards-rules-33622.js');
const enemyWorld=require('../public/enemy-world-v1074.js');
const q012Room=require('../server/q012-banner-1061.js');

function game(qid='Q001',heroes=['Aldric','Lyra']){
 const g={round:2,phase:'Hero Phase',partyHeroes:heroes,hp:12,lyra:{hp:8},seraphine:{hp:11},extraHeroes:{Rowan:{hp:9}},gold:0,reputation:0,xp:{},levels:{},inventory:{},partyQuestItems:[],equipmentDecks:{Common:['EQ002','EQ003','EQ014'],Rare:['EQ004'],Legendary:[]},tiles:{},campaign:{currentQuest:qid,activeEvent:'WE-TEST',instanceId32537:'CAMPAIGN-A',day:1,history:[],questStatus:{[qid]:'Available'}}};
 for(const hero of heroes){g.xp[hero]=0;g.levels[hero]=1;g.inventory[hero]=[]}
 return g;
}
function completed(g){
 const proposed=structuredClone(g),c=proposed.campaign,qid=c.currentQuest;
 c.lastQuestOutcome={quest:qid,outcome:'Completed',day:c.day};
 c.history.push({event:c.activeEvent,quest:qid,outcome:'Completed',day:c.day,at:'2026-10-24T00:00:00Z'});
 c.day++;c.questStatus[qid]='Completed';
 if(qid==='Q001')c.q001={resolved:true,captainDefeated:true,captainSpawned:true,rescued:2,fires:0};
 return proposed;
}
function unchangedError(g,proposed){const before=structuredClone(g);assert.ok(rewards.awardTransition(g,proposed).error);assert.deepEqual(g,before)}

test('Q001 canonical completion pays the authored Gold, surviving-Hero XP, Reputation and one canonical Common Equipment',()=>{
 const g=game(),proposed=completed(g);proposed.gold=999999;proposed.xp.Aldric=999999;proposed.inventory.Aldric=[{key:'equipment:EQ068',kind:'equipment',id:'EQ068',qty:99}];
 const result=rewards.awardTransition(g,proposed,{actor:'Aldric',turnHero:'Aldric'});
 assert.equal(result.changed,true);assert.equal(g.gold,75);assert.deepEqual(g.xp,{Aldric:100,Lyra:100});assert.equal(g.reputation,1);
 assert.deepEqual(g.inventory.Aldric,[{key:'equipment:EQ002',kind:'equipment',id:'EQ002',qty:1}]);assert.deepEqual(g.inventory.Lyra,[]);assert.deepEqual(g.equipmentDecks.Common,['EQ003','EQ014']);
 assert.equal(result.receipt.key,'CAMPAIGN-A|WE-TEST|Q001|1|Completed');assert.deepEqual(result.unavailableEquipment,[]);
});

test('Q001 scales only base Gold by party size and keeps the all-four-villager bonus fixed',()=>{
 for(const [heroes,gold]of [[['Aldric'],70],[['Aldric','Lyra'],90],[['Aldric','Lyra','Rowan'],110],[['Aldric','Lyra','Rowan','Seraphine'],130]]){
  const g=game('Q001',heroes),proposed=completed(g);proposed.campaign.q001.rescued=4;
  const result=rewards.awardTransition(g,proposed);assert.equal(g.gold,gold);assert.equal(result.receipt.equipment.length,1);
 }
});

test('Downed Heroes do not gain XP and the first surviving Hero receives party Equipment',()=>{
 const g=game();g.hp=0;const result=rewards.awardTransition(g,completed(g));
 assert.deepEqual(g.xp,{Aldric:0,Lyra:100});assert.equal(result.receipt.equipment[0].hero,'Lyra');assert.deepEqual(g.inventory.Aldric,[]);
 assert.deepEqual(result.receipt.heroInstances1061,{Lyra:1});
});

test('Q012 trophies use finite ordinary stock and fall back to an eligible survivor',()=>{
 const g=game('Q012');
 g.campaign.activeEvent='WE004';g.hp=0;
 g.craftedSpecials={};
 g.lootDeck=['LT031',{id:'LT094',qty:'1'},'LT160','LT034'];
 g.tiles['0,0']={id:'L021',enemies:[]};
 g.q012BannerAuthority1061={remaining:0,tileKey:'0,0'};
 g.q012GoblinKingDefeat1061={uid:'king',tileKey:'0,0',round:2};
 const proposed=completed(g),result=rewards.awardTransition(g,proposed,{actor:'Aldric'});
 assert.equal(result.changed,true);
 const items={LT094:{status:'awarded',hero:'Lyra'},LT160:{status:'awarded',hero:'Lyra'}};
 assert.deepEqual(result.receipt.q012Trophies1061.items,items);
 assert.deepEqual(g.lootDeck,['LT031','LT034']);
 assert.deepEqual(g.inventory.Lyra,[{key:'loot:LT094',kind:'loot',id:'LT094',qty:1},{key:'loot:LT160',kind:'loot',id:'LT160',qty:1}]);
 assert.deepEqual(g.partyQuestItems,['LT134','LT135']);
 assert.deepEqual(result.receipt.questItems,['LT134','LT135']);
 assert.deepEqual(result.receipt.q012HeroWrit1061,{quest:'Q012',event:'WE004',instance:'CAMPAIGN-A',day:1,
  source:'Q012-victory',itemId:'LT135',status:'awarded'});
 assert.equal(rewards.goblinTrophyVictory(g),null);
 rewards.preserve(g,proposed);
 proposed.campaign.q012Trophies1061=g.campaign.q012Trophies1061;
 assert.deepEqual(rewards.goblinTrophyVictory(proposed).items,items);
 proposed.campaign.instanceId32537='OTHER';
 assert.equal(rewards.goblinTrophyVictory(proposed),null);
});

test('Q012 historical trophy migration requires exact trusted victory, keeps prior ownership and does not replace spent copies',()=>{
 const g=completed(game('Q012'));
 g.campaign.activeEvent='WE004';
 g.lootDeck=['LT094','LT160'];
 assert.equal(rewards.historicalGoblinTrophies(g),null);
 g.campaign.ancientBanner1061={quest:'Q012',event:'WE004',instance:'CAMPAIGN-A',day:1,source:'prior-receipt'};
 g.inventory.Lyra.push({key:'loot:LT094',kind:'loot',id:'LT094',qty:1});
 g.craftedSpecials=[{recipeId:'CR190'}];
 const proof=rewards.historicalGoblinTrophies(g);
 assert.deepEqual(proof.items,{LT094:{status:'held',hero:'Lyra'},LT160:{status:'spent'}});
 assert.equal(proof.source,'prior-victory');
 assert.equal(rewards.historicalGoblinTrophies(g),null);
 assert.equal(rewards.settleGoblinTrophies(g,'Q012-victory',1),null);
 assert.deepEqual(g.inventory.Aldric,[]);
 assert.deepEqual(g.lootDeck,['LT094','LT160']);
 assert.deepEqual(rewards.goblinTrophyVictory(g),proof);
});

test('Q012 trophy proof survives missing or protected stock without minting physical prizes',()=>{
 const g=completed(game('Q012'));
 g.lootDeck=[{id:'LT094',sealed:true},'LT094',{id:'LT160',fixed:true}];
 const deck=structuredClone(g.lootDeck),proof=rewards.settleGoblinTrophies(g,'Q012-victory',1);
 assert.deepEqual(proof.items,{LT094:{status:'unavailable'},LT160:{status:'unavailable'}});
 assert.deepEqual(g.lootDeck,deck);
 assert.deepEqual(g.inventory,{Aldric:[],Lyra:[]});
 assert.deepEqual(rewards.goblinTrophyVictory(g),proof);
});

test('Q012 Writ reconciles only exact same-campaign legacy proof and never duplicates held or spent copies',()=>{
 const original=completed(game('Q012')),c=original.campaign;
 c.activeEvent='WE004';
 const proof={quest:'Q012',event:'WE004',instance:'CAMPAIGN-A',day:1,source:'Q012-victory'};
 const copy={key:'loot:LT135',kind:'loot',id:'LT135',qty:1};
 for(const configure of [()=>{},g=>{g.campaign.ancientBanner1061={...proof,instance:'OTHER'}},
  g=>{g.campaign.ancientBanner1061={...proof,source:'prior-victory'}}]){
  const g=structuredClone(original);configure(g);
  const before=structuredClone(g);assert.equal(rewards.historicalHeroWrit(g),null);assert.deepEqual(g,before);
 }
 for(const [configure,status] of [
  [g=>{g.lootDeck=['LT031','LT135','LT034']},'awarded'],
  [g=>{g.inventory.Lyra=[copy]},'held'],
  [g=>{g.partyQuestItems=['LT135']},'held'],
  [g=>{g.campaign.partyStash1061={items:[{item:copy}]}},'held'],
  [g=>{g.craftedSpecials=[{recipeId:'CR200'}]},'spent'],
  [g=>{g.lootDiscard=['LT135']},'spent'],
  [g=>{g.lootDeck=['LT135','LT135']},'unavailable'],
  [g=>{g.lootDeck=[{id:'LT135',sealed:true}]},'unavailable'],
 ]){
  const g=structuredClone(original);g.campaign.ancientBanner1061=proof;configure(g);
  const award=rewards.historicalHeroWrit(g);
  assert.deepEqual(award,{...proof,source:'prior-victory',itemId:'LT135',status});
  if(status==='awarded'){
   assert.deepEqual(g.lootDeck,['LT031','LT034']);
   assert.deepEqual(g.partyQuestItems,['LT135']);
   g.partyQuestItems=[];
   g.craftedSpecials=[{recipeId:'CR200'}];
  }
  const reloaded=JSON.parse(JSON.stringify(g)),before=structuredClone(reloaded);
  assert.equal(rewards.historicalHeroWrit(reloaded),null);
  assert.equal(rewards.settleHeroWrit(reloaded,'Q012-victory',1),null);
  assert.deepEqual(reloaded,before);
 }
});

test('Q012 room preservation rejects a proposed Writ or reward receipt and keeps authorized ownership',()=>{
 const g=game('Q012');g.campaign.activeEvent='WE004';
 const message=structuredClone(g);
 message.partyQuestItems=['LT135'];
 message.inventory.Lyra=[{key:'loot:LT135',kind:'loot',id:'LT135',qty:1}];
 message.campaign.q012HeroWrit1061={status:'awarded'};
 const seeded=structuredClone(message);
 q012Room.clearSeed(seeded);
 assert.deepEqual(seeded.partyQuestItems,[]);assert.deepEqual(seeded.inventory.Lyra,[]);
 assert.equal(seeded.campaign.q012HeroWrit1061,undefined);
 q012Room.preserve(g,message);
 assert.deepEqual(message.partyQuestItems,[]);assert.deepEqual(message.inventory.Lyra,[]);
 assert.equal(message.campaign.q012HeroWrit1061,undefined);
 const award=rewards.settleHeroWrit(g,'Q012-victory',1);
 q012Room.preserve(g,message);
 assert.deepEqual(message.partyQuestItems,['LT135']);
 assert.deepEqual(message.campaign.q012HeroWrit1061,award);
});

test('Receipt replays and save/load reconnects never duplicate payouts or canonical deck draws',()=>{
 const g=game(),proposed=completed(g);rewards.awardTransition(g,proposed);
 const before=structuredClone(g);assert.equal(rewards.awardTransition(g,proposed).duplicate,true);assert.deepEqual(g,before);
 const restored=JSON.parse(JSON.stringify(g));assert.equal(rewards.awardTransition(restored,proposed).duplicate,true);assert.deepEqual(restored,before);
});

test('Quest identity, instance, day, status, roster and attempt history must match without mutation on rejection',()=>{
 for(const configure of [p=>{p.campaign.currentQuest='Q002'},p=>{p.campaign.instanceId32537='OTHER'},p=>{p.campaign.lastQuestOutcome.day=2},p=>{p.campaign.questStatus.Q001='Available'},p=>{p.partyHeroes=['Aldric']},p=>{p.campaign.history=[]},p=>{p.campaign.history[0].event='OTHER'},p=>{p.campaign.history.push(structuredClone(p.campaign.history[0]))}]){
  const g=game(),proposed=completed(g);configure(proposed);unchangedError(g,proposed);
 }
 const g=game(),p=completed(g),before=structuredClone(g);assert.ok(rewards.awardTransition(g,p,{actor:'Lyra',turnHero:'Aldric'}).error);assert.deepEqual(g,before);
});

test('Q001 requires objective evidence and refuses a Captain still alive in canonical combat state',()=>{
 for(const configure of [p=>{p.campaign.q001.rescued=1},p=>{p.campaign.q001.fires=5},p=>{delete p.campaign.q001.fires},p=>{p.campaign.q001.captainDefeated=false},p=>{p.campaign.q001.resolved=false}]){
  const g=game(),p=completed(g);configure(p);unchangedError(g,p);
 }
 const g=game();g.tiles['0,0']={enemies:[{enemyId:'E006',name:'Goblin Captain',hp:1}]};unchangedError(g,completed(g));
});

test('Failures and unrelated snapshots never create reward receipts',()=>{
 const g=game(),failed=completed(g);failed.campaign.lastQuestOutcome.outcome='Failed';const before=structuredClone(g);
 assert.equal(rewards.awardTransition(g,failed).ignored,true);assert.deepEqual(g,before);
 assert.equal(rewards.awardTransition(g,structuredClone(g)).ignored,true);assert.deepEqual(g,before);
});

test('A last-day completion may advance to the authored next World Event without losing the old Quest reward scope',()=>{
 const g=game();g.campaign.activeEvent='WE001';g.campaign.day=5;
 const p=completed(g);p.campaign.activeEvent='WE002';p.campaign.currentQuest='Q004';p.campaign.day=1;
 const result=rewards.awardTransition(g,p);
 assert.equal(result.changed,true);assert.equal(result.receipt.quest,'Q001');assert.equal(result.receipt.event,'WE001');assert.equal(result.receipt.day,5);assert.equal(g.gold,75);
});

test('Day-limit advancement rejects early, wrong-event, wrong-Quest, and wrong-day transitions atomically',()=>{
 for(const invalid of ['early','event','quest','day']){
  const g=game();g.campaign.activeEvent='WE001';g.campaign.day=invalid==='early'?4:5;
  const p=completed(g);p.campaign.activeEvent=invalid==='event'?'WE003':'WE002';p.campaign.currentQuest=invalid==='quest'?'Q005':'Q004';p.campaign.day=invalid==='day'?2:1;
  unchangedError(g,p);
 }
});

test('Canonical receipts and owed Equipment survive attempted stale-patch erasure and status reset',()=>{
 const g=game();g.equipmentDecks.Common=[];rewards.awardTransition(g,completed(g));
 const stale=completed(game());stale.campaign.questRewardReceipts33622={forged:{quest:'Q099'}};stale.campaign.questRewardEquipmentOwed33622=[];stale.campaign.questStatus.Q001='Available';
 rewards.preserve(g,stale);assert.deepEqual(stale.campaign.questRewardReceipts33622,g.campaign.questRewardReceipts33622);assert.deepEqual(stale.campaign.questRewardEquipmentOwed33622,g.campaign.questRewardEquipmentOwed33622);assert.equal(stale.campaign.questStatus.Q001,'Completed');
});

test('Empty Equipment decks create a durable owed reward while Gold/XP pay once',()=>{
 const g=game();g.equipmentDecks.Common=[];const proposed=completed(g),result=rewards.awardTransition(g,proposed);
 assert.equal(g.gold,75);assert.equal(result.receipt.equipment.length,0);assert.equal(result.unavailableEquipment.length,1);assert.equal(g.campaign.questRewardEquipmentOwed33622[0].rarity,'Common');
 const before=structuredClone(g);assert.equal(rewards.awardTransition(g,proposed).duplicate,true);assert.deepEqual(g,before);
});

test('Actual authored Q010/Q012 rewards exist despite their missing legacy payout branches',()=>{
 const g=game('Q010');g.equipmentDecks.Epic=[Object.keys(rewards.equipmentCatalog).find(id=>rewards.equipmentCatalog[id].rarity==='Epic')];
 rewards.awardTransition(g,completed(g));assert.equal(g.gold,200);assert.equal(g.xp.Aldric,225);assert.equal(g.levels.Aldric,2);assert.equal(g.inventory.Aldric.length,1);
 const final=game('Q012');final.equipmentDecks.Legendary=Object.keys(rewards.equipmentCatalog).filter(id=>rewards.equipmentCatalog[id].rarity==='Legendary').slice(0,2);
 const result=rewards.awardTransition(final,completed(final));assert.equal(final.gold,0);assert.equal(final.xp.Lyra,300);assert.equal(final.reputation,3);assert.equal(result.receipt.equipment.length,2);
});
function mountainHeart(){
 const g=game('Q036');
 Object.assign(g.campaign,{activeEvent:'WE012',c3Instability:7,c3SavedFacilities:{L089:true},c3HeartstoneHarmonized:true});
 g.campaign.c34Quest={id:'Q036',resolved:false,flags:{transformed:true,heartforgedDefeated:true},objectives:{}};
 for(let index=0;index<3;index++)g.campaign.c34Quest.objectives[`L124#${index}`]={loc:'L124',hp:0,max:2};
 g.tiles['0,0']={id:'L124',enemies:[]};
 g.equipmentDecks.Legendary=Object.keys(rewards.equipmentCatalog).filter(id=>rewards.equipmentCatalog[id].rarity==='Legendary').slice(0,1);
 return g;
}

test('each Mountain Heart decision records the same authored victory rewards once and survives replay',()=>{
 for(const choice of ['Seal','Harmonize','Shatter']){
  const g=mountainHeart();g.lootDeck=['LT038','LT155','LT040','LT159'];
  const initial=structuredClone(g),request={id:'heart-choice',actor:'Lyra',now:'2026-12-01T00:00:00Z'};
  const result=rewards.finishMountainHeart(g,choice,request);
  assert.equal(result.error,undefined);assert.deepEqual(g,initial);
  const settled=result.game,c=settled.campaign;
  assert.equal(c.c3MountainHeartChoice,choice);assert.equal(c.history.at(-1).mountainHeartChoice,choice);
  assert.equal(c.c3KharvekFate,'Defeated');assert.equal(c.c3HeartwardensUnlocked,true);
  assert.equal(c.c3CampaignVictory,true);assert.equal(c.campaignEnded,true);
  assert.deepEqual(c.c3SavedFacilities,initial.campaign.c3SavedFacilities);assert.equal(c.c3Instability,7);assert.equal(c.c3HeartstoneHarmonized,true);
  assert.equal(c.day,2);assert.deepEqual(settled.xp,{Aldric:350,Lyra:350});assert.equal(settled.reputation,3);
  assert.deepEqual(settled.partyQuestItems,['LT172']);assert.deepEqual(settled.equipmentDecks.Legendary,[]);
  assert.equal(settled.inventory.Aldric[0].id,g.equipmentDecks.Legendary[0]);
  assert.deepEqual(settled.inventory.Lyra,['LT155','LT159'].map(id=>({key:'loot:'+id,kind:'loot',id,qty:1})));
  assert.deepEqual(settled.lootDeck,['LT038','LT040']);
  assert.deepEqual(result.receipt.mountainHeartEmber1061,{itemId:'LT155',status:'awarded',hero:'Lyra'});
  assert.deepEqual(result.receipt.mountainHeartCrystal1061,{itemId:'LT159',status:'awarded',hero:'Lyra'});
  assert.equal(c.questRewardEquipmentOwed33622[0].hero,'Lyra');
  assert.equal(rewards.mountainHeartReady(settled),false);
  const restored=JSON.parse(JSON.stringify(settled)),beforeReplay=structuredClone(restored);
  assert.deepEqual(rewards.finishMountainHeart(restored,choice,request),{duplicate:true,receipt:result.receipt});
  assert.match(rewards.finishMountainHeart(restored,choice,{...request,id:'new'}).error,/already recorded/);
  assert.deepEqual(restored,beforeReplay);
 }
});

test('Q036 restores the Crystal once only for a saved canonical victory with real stock',()=>{
 const crystal={itemId:'LT159',status:'awarded',hero:'Lyra'};
 const g=mountainHeart();g.lootDeck=['LT155','LT159'];
 const completed=rewards.finishMountainHeart(g,'Seal',{id:'saved-choice',actor:'Lyra'});
 assert.deepEqual(completed.receipt.mountainHeartCrystal1061,crystal);
 const previous=structuredClone(completed.game);
 const receipt=previous.campaign.questRewardReceipts33622[completed.receipt.key];
 delete receipt.mountainHeartCrystal1061;
 previous.inventory.Lyra=previous.inventory.Lyra.filter(row=>row.id!=='LT159');
 previous.lootDeck.push('LT159');

 const stale=structuredClone(previous);
 stale.campaign.history=[];
 assert.deepEqual(rewards.restoreMountainHeartLoot(stale),[]);
 assert.deepEqual(stale.lootDeck,['LT159']);
 assert.deepEqual(rewards.restoreMountainHeartLoot(previous),[crystal]);
 assert.deepEqual(previous.lootDeck,[]);
 assert.deepEqual(rewards.restoreMountainHeartLoot(structuredClone(previous)),[]);
 assert.deepEqual(rewards.mountainHeartChoiceReceipt(previous).mountainHeartEmber1061,completed.receipt.mountainHeartEmber1061);
});

test('Mountain Heart Ember preserves physical stock and falls back from a Downed completing Hero',()=>{
 const ember={key:'loot:LT155',kind:'loot',id:'LT155',qty:1};
 const fallback=mountainHeart();fallback.lyra.hp=0;fallback.lootDeck=['LT155'];
 const downed=rewards.finishMountainHeart(fallback,'Seal',{id:'heart-choice',actor:'Lyra'});
 assert.deepEqual(downed.receipt.mountainHeartEmber1061,{itemId:'LT155',status:'awarded',hero:'Aldric'});
 assert.deepEqual(downed.game.inventory.Aldric.filter(item=>item.id==='LT155'),[ember]);

 for(const [configure,status] of [
  [g=>{g.lootDeck=[];},'unavailable'],
  [g=>{g.lootDeck.push('LT155');},'unavailable'],
  [g=>{g.fixedLootDeck=true;},'unavailable'],
  [g=>{g.sealedLootDeck=true;},'unavailable'],
  [g=>{g.scriptedLootDeck=true;},'unavailable'],
  [g=>{g.lootDeck=[{id:'LT155',qty:1,sealed:true}];},'unavailable'],
  [g=>{g.inventory.Aldric.push(ember);},'held'],
  [g=>{g.campaign.partyStash1061={items:[{id:'stashed-ember',item:ember}]};},'held'],
  [g=>{g.lootDiscard=['LT155'];},'spent'],
  [g=>{g.craftedSpecials=[{recipeId:'CR198'}];},'spent'],
 ]){
  const g=mountainHeart();g.lootDeck=['LT155'];configure(g);
  const before=structuredClone(g),result=rewards.finishMountainHeart(g,'Shatter',{id:'heart-choice',actor:'Lyra'});
  assert.equal(result.error,undefined);
  assert.deepEqual(g,before);
  assert.equal(result.receipt.mountainHeartEmber1061.status,status);
  assert.deepEqual(result.game.lootDeck,before.lootDeck);
  assert.deepEqual(result.game.inventory.Lyra,[]);
  assert.deepEqual(result.game.partyQuestItems,['LT172']);
  assert.equal(rewards.restoreMountainHeartEmber(result.game),null);
 }
});

test('A legacy Ember reward requires the matching canonical Mountain Heart receipt and restores it once',()=>{
 const g=mountainHeart(),victory=rewards.finishMountainHeart(g,'Harmonize',{id:'earlier-choice',actor:'Lyra'});
 const old=JSON.parse(JSON.stringify(victory.game)),key=victory.receipt.key;
 const oldReceipt=old.campaign.questRewardReceipts33622[key];
 delete oldReceipt.mountainHeartEmber1061;
 old.lootDeck=['LT155','LT040'];

 for(const change of [
  g=>{delete g.campaign.questRewardReceipts33622;},
  g=>{g.campaign.instanceId32537='different-campaign';},
  g=>{g.campaign.questRewardReceipts33622[key].event='WE011';},
  g=>{g.campaign.questRewardReceipts33622[key].source='compatibility-transition';},
  g=>{g.campaign.history[0].mountainHeartChoice='Seal';},
  g=>{g.campaign.c3MountainHeartChoice='Seal';},
 ]){
  const invalid=structuredClone(old);change(invalid);const before=structuredClone(invalid);
  assert.equal(rewards.restoreMountainHeartEmber(invalid),null);
  assert.deepEqual(invalid,before);
 }

 assert.deepEqual(rewards.restoreMountainHeartEmber(old),{itemId:'LT155',status:'awarded',hero:'Lyra'});
 assert.deepEqual(old.inventory.Lyra,[{key:'loot:LT155',kind:'loot',id:'LT155',qty:1}]);
 assert.deepEqual(old.lootDeck,['LT040']);
 const reloaded=JSON.parse(JSON.stringify(old)),afterRestore=structuredClone(reloaded);
 assert.equal(rewards.restoreMountainHeartEmber(reloaded),null);
 assert.deepEqual(reloaded,afterRestore);
 delete reloaded.campaign.questRewardReceipts33622[key].mountainHeartEmber1061;
 rewards.preserve(old,reloaded);
 assert.deepEqual(reloaded.campaign.questRewardReceipts33622[key].mountainHeartEmber1061,oldReceipt.mountainHeartEmber1061);
 reloaded.inventory.Lyra=[];
 reloaded.lootDiscard=['LT155'];
 const afterSpend=structuredClone(reloaded);
 assert.equal(rewards.restoreMountainHeartEmber(reloaded),null);
 assert.deepEqual(reloaded,afterSpend);
});

test('Q036 victory requires destroyed Wards, defeat evidence and the explicit decision',()=>{
 const request={id:'heart-choice',actor:'Aldric'};
 for(const change of [
  g=>g.campaign.c34Quest.objectives['L124#0'].hp=1,
  g=>delete g.campaign.c34Quest.objectives['L124#0'],
  g=>delete g.campaign.c34Quest.flags.heartforgedDefeated,
  g=>g.tiles['0,0'].enemies.push({enemyId:'E068',hp:1}),
  g=>g.campaign.questStatus.Q036='Completed',
  g=>g.campaign.c34Reward_Q036=true,
  g=>g.campaign.history.push({quest:'Q036',outcome:'Completed'}),
  g=>{g.hp=0;g.lyra.hp=0},
 ]){
  const g=mountainHeart();change(g);const original=structuredClone(g);
  assert.equal(rewards.mountainHeartReady(g),false);
  assert.ok(rewards.finishMountainHeart(g,'Seal',request).error);assert.deepEqual(g,original);
 }
 const g=mountainHeart();
 delete g.campaign.c34Quest.flags.heartforgedDefeated;
 g.tiles['0,0'].enemies=[{enemyId:'E068',hp:0}];
 assert.equal(rewards.mountainHeartReady(g),true);
 assert.match(rewards.awardTransition(g,completed(g)).error,/Mountain Heart choice/);
 assert.match(rewards.adoptPhaseResult(g,completed(g)).error,/Mountain Heart choice/);
 assert.ok(rewards.finishMountainHeart(g,'Other',request).error);
 const proposed=completed(g);
 proposed.campaign.c3MountainHeartChoice='Seal';proposed.campaign.c34Quest.flags.heartforgedDefeated=true;
 rewards.preserveMountainHeart(g,proposed);
 assert.equal(proposed.campaign.c3MountainHeartChoice,undefined);
 assert.equal(proposed.campaign.c34Quest.flags.heartforgedDefeated,undefined);
 assert.equal(proposed.campaign.questStatus.Q036,'Available');
});

function hollowBloom(heroes=['Aldric','Lyra']){
 const g=game('Q048',heroes);
 Object.assign(g.campaign,{activeEvent:'WE016',c4Blight:7,c4SavedSites:['L129','L130'],c4FreeSpiritsAllied:true});
 g.campaign.c34Quest={id:'Q048',resolved:false,flags:{transformed:true,hollowBloomDefeated:true},objectives:{}};
 for(let i=0;i<(heroes.length===1?2:3);i++)g.campaign.c34Quest.objectives[`L161#${i}`]={loc:'L161',hp:0,max:2};
 g.tiles['0,0']={id:'L161',enemies:[]};
 g.equipmentDecks.Legendary=['EQ012','EQ008'];
 return g;
}

test('Q048 outcomes settle one exact victory reward and preserve the World State',()=>{
 for(const choice of rewards.hollowBloomChoices){
  const g=hollowBloom(),before=structuredClone(g),options={id:'bloom-choice',actor:'Lyra',now:'2026-12-01T00:00:00Z'};
  assert.equal(rewards.hollowBloomReady(g),true);
  const {game:result,receipt,error}=rewards.finishHollowBloom(g,choice,options);
  assert.equal(error,undefined);
  assert.deepEqual(g,before);
  assert.equal(result.campaign.c4HollowBloomChoice,choice);
  assert.equal(result.campaign.c4MaelorFate,'Defeated');
  assert.equal(result.campaign.c4CampaignVictory,true);
  assert.equal(result.campaign.c4WardensUnlocked,true);
  assert.equal(result.campaign.campaignEnded,true);
  assert.equal(result.campaign.history.at(-1).hollowBloomChoice,choice);
  assert.deepEqual(result.campaign.c4FinaleState,{finalBlight:7,savedSites:['L129','L130'],
   spiritAnchorsRestored:false,freeSpiritsAllied:true,maelorFate:'Defeated',hollowBloomChoice:choice});
  assert.deepEqual(result.xp,{Aldric:550,Lyra:550});
  assert.equal(result.gold,g.gold);
  assert.equal(result.reputation,3);
  assert.deepEqual(result.partyQuestItems,['LT178']);
  assert.deepEqual(result.equipmentDecks.Legendary,['EQ012']);
  assert.deepEqual(receipt.equipment,[{hero:'Aldric',id:'EQ008',rarity:'Legendary'}]);
  assert.equal(receipt.pendingEquipment[0].hero,'Lyra');
  assert.equal(receipt.hollowBloomChoice,choice);
  const restored=JSON.parse(JSON.stringify(result));
  assert.deepEqual(rewards.finishHollowBloom(restored,choice,options),{duplicate:true,receipt});
  assert.match(rewards.finishHollowBloom(restored,choice,{...options,id:'other'}).error,/already recorded/);
 }
});

test('Q048 requires the Roots, confirmed defeat and explicit choice, and preserves completed older campaigns',()=>{
 const options={id:'bloom-choice',actor:'Aldric'};
 for(const change of [
  g=>g.campaign.c34Quest.objectives['L161#0'].hp=1,
  g=>delete g.campaign.c34Quest.objectives['L161#1'],
  g=>delete g.campaign.c34Quest.flags.hollowBloomDefeated,
  g=>g.campaign.c34Quest.flags.transformed=false,
  g=>g.tiles['0,0'].enemies.push({enemyId:'E087',hp:1}),
  g=>g.campaign.questStatus.Q048='Completed',
  g=>g.campaign.c34Reward_Q048=true,
  g=>g.campaign.history.push({quest:'Q048',outcome:'Completed'}),
  g=>{g.hp=0;g.lyra.hp=0},
 ]){
  const g=hollowBloom();change(g);const initial=structuredClone(g);
  assert.equal(rewards.hollowBloomReady(g),false);
  assert.ok(rewards.finishHollowBloom(g,'Seal',options).error);
  assert.deepEqual(g,initial);
 }
 const solo=hollowBloom(['Aldric']);
 delete solo.campaign.c34Quest.flags.hollowBloomDefeated;
 solo.tiles['0,0'].enemies=[{enemyId:'E087',hp:0}];
 assert.equal(rewards.hollowBloomReady(solo),true);
 assert.match(rewards.awardTransition(solo,completed(solo)).error,/Hollow Bloom choice/);
 assert.match(rewards.adoptPhaseResult(solo,completed(solo)).error,/Hollow Bloom choice/);
 assert.ok(rewards.finishHollowBloom(solo,'Harmonize',options).error);
 const incoming=completed(solo);
 incoming.campaign.c4HollowBloomChoice='Purge';
 incoming.campaign.c4FinaleState={hollowBloomChoice:'Purge'};
 incoming.campaign.c34Quest.flags.hollowBloomDefeated=true;
 rewards.preserveHollowBloom(solo,incoming);
 assert.equal(incoming.campaign.c4HollowBloomChoice,undefined);
 assert.equal(incoming.campaign.c4FinaleState,undefined);
 assert.equal(incoming.campaign.c34Quest.flags.hollowBloomDefeated,undefined);
 assert.equal(incoming.campaign.questStatus.Q048,'Available');
 const legacy=completed(solo);
 legacy.campaign.c4CampaignVictory=true;
 legacy.campaign.campaignEnded=true;
 rewards.preserveHollowBloom(legacy,incoming);
 assert.equal(incoming.campaign.questStatus.Q048,'Completed');
 assert.equal(incoming.campaign.campaignEnded,true);
 assert.equal(incoming.campaign.c4HollowBloomChoice,undefined);
});

test('Q060 requires a typed choice on authenticated Leviathan victory and preserves older terminal campaigns',()=>{
 const g=game('Q060'),opts={id:'leviathan-choice',actor:'Aldric'};
 Object.assign(g.campaign,{activeEvent:'WE020',c56Quest:{id:'Q060',resolved:false,flags:{},objectives:{}}});
 const proposed=completed(g),prior=structuredClone(g);
 assert.deepEqual(rewards.drownedTideChoices,['Bind','Banish','Bargain']);
 assert.equal(rewards.drownedTideReady(g),false);
 assert.match(rewards.finishDrownedTide(g,'Bind',opts).error,/Deep Chains/);
 assert.match(rewards.awardTransition(g,proposed).error,/Leviathan Heart choice/);
 assert.match(rewards.adoptPhaseResult(g,proposed).error,/Leviathan Heart choice/);
 assert.deepEqual(g,prior);

 proposed.campaign.c5LeviathanOutcome='Bargain';
 proposed.campaign.c5FinaleState={leviathanOutcome:'Bargain'};
 rewards.preserveDrownedTide(g,proposed);
 assert.equal(proposed.campaign.questStatus.Q060,'Available');
 assert.equal(proposed.campaign.c5LeviathanOutcome,undefined);
 assert.equal(proposed.campaign.c5FinaleState,undefined);
 const legacy=completed(g);
 Object.assign(legacy.campaign,{c5LeviathanOutcome:'Bind',c5CampaignVictory:true,c5StormwardensUnlocked:true,campaignEnded:true});
 rewards.preserveDrownedTide(legacy,proposed);
 assert.equal(proposed.campaign.questStatus.Q060,'Completed');
 assert.equal(proposed.campaign.c5LeviathanOutcome,'Bind');
 assert.equal(proposed.campaign.campaignEnded,true);
 assert.equal(proposed.campaign.c56Quest.resolved,true);
 assert.ok(rewards.finishDrownedTide(legacy,'Bind',opts).error);
});

function leviathanHeart(heroes=['Aldric','Lyra','Rowan'],{lethal=true}={}){
 const g=game('Q060',heroes);
 g.activeHero='Aldric';
 g.hero={x:0,y:0};
 g.gold=25;
 g.reputation=2;
 g.partyQuestItems=['LT182','LT183'];
 g.equipmentDecks.Legendary=['EQ012','EQ008','EQ027'];
 g.equipmentDecks.Mythic=['EQ076'];
 Object.assign(g.campaign,{activeEvent:'WE020',c5Doomtide:7,c5SavedSites:['L163','L164','L166'],
  factionReputation3342:{ashenportAdmiralty:2,tidewardens:3,beaconOrder:1}});
 const plan=require('../public/quest-transition-rules-33626.js').drownedTideSetup(g);
 g.campaign.c56Quest=plan.quest;
 const serik={...require('../server/encounter-core-enemies-v1070.js').E105,enemyId:'E105',conditions:[]};
 g.tiles={'0,0':{id:'L198',revealed:true,enemies:[serik]}};
 assert.equal(enemyWorld.q060BindOpening(g,'0,0'),true);
 assert.equal(rewards.drownedTideReady(g),false);
 const hitOptions={attackerKind:'status',damageType:'Fire'};
 assert.equal(enemyWorld.damageEnemy(g,serik,serik.hp,hitOptions).defeated,false);
 const transformation=g.campaign.c56Quest.flags.q060Transformation;
 const heart=enemyWorld.find(g,transformation.toUid).en;
 assert.equal(heart.enemyId,'E106');
 assert.equal(heart.hp,44);
 assert.equal(rewards.drownedTideReady(g),false);
 const chains=g.campaign.c56Quest.objectives;
 g.actions=Object.values(chains).reduce((sum,row)=>sum+row.hp,0);
 for(const [chainId,row] of Object.entries(chains)){
  for(let hp=row.hp;hp>0;hp--){
   const result=enemyWorld.resolveQ060DeepChain(g,'Aldric',{chainId,tileKey:'0,0'},{turnHero:'Aldric'});
   assert.equal(result.cost,1);
   assert.equal(result.afterHp,hp-1);
  }
 }
 assert.equal(g.actions,0);
 if(lethal){
  assert.equal(enemyWorld.damageEnemy(g,heart,heart.hp,hitOptions).defeated,true);
  g.tiles['0,0'].enemies=g.tiles['0,0'].enemies.filter(enemy=>enemy!==heart);
 }
 return g;
}

test('Q060 pays each surviving Hero once after the paid Deep Chains and confirmed E106 defeat for every ending',()=>{
 for(const choice of rewards.drownedTideChoices){
  const g=leviathanHeart();
  g.lyra.hp=0;
  const before=structuredClone(g),options={id:`ending-${choice}`,actor:'Aldric',now:'2026-12-02T10:00:00.000Z'};
  const proof=enemyWorld.q060VictoryEvidence(g);
  assert.equal(rewards.drownedTideReady(g),true);
  const {game:result,receipt,error}=rewards.finishDrownedTide(g,choice,options);
  assert.equal(error,undefined);
  assert.deepEqual(g,before);
  const c=result.campaign;
  assert.equal(c.c5LeviathanOutcome,choice);
  assert.equal(c.c5SerikFate,'Defeated');
  assert.equal(c.c5CampaignVictory,true);
  assert.equal(c.c5StormwardensUnlocked,true);
  assert.equal(c.campaignEnded,true);
  assert.equal(c.downtime,true);
  assert.equal(c.c56Quest.resolved,true);
  assert.equal(c.questStatus.Q060,'Completed');
  assert.equal(c.day,2);
  assert.deepEqual(c.lastQuestOutcome,{quest:'Q060',outcome:'Completed',day:1,q060Leviathan:proof});
  assert.deepEqual(c.history.map(row=>[row.event,row.quest,row.outcome,row.drownedTideChoice]),[['WE020','Q060','Completed',choice]]);
  assert.deepEqual(c.c5FinaleState,{finalDoomtide:7,savedSites:['L163','L164','L166'],factionReputation:g.campaign.factionReputation3342,
   serikFate:'Defeated',leviathanOutcome:choice});
  assert.deepEqual(result.xp,{Aldric:450,Lyra:0,Rowan:450});
  assert.equal(result.gold,25);
  assert.equal(result.reputation,5);
  assert.deepEqual(result.partyQuestItems,['LT182','LT183','LT184']);
  assert.deepEqual(result.equipmentDecks.Mythic,['EQ076']);
  assert.deepEqual(result.equipmentDecks.Legendary,['EQ012']);
  assert.deepEqual(receipt.equipment,[{hero:'Aldric',id:'EQ008',rarity:'Legendary'},{hero:'Rowan',id:'EQ027',rarity:'Legendary'}]);
  assert.deepEqual(receipt.pendingEquipment,[]);
  assert.deepEqual(receipt.q060Leviathan,proof);
  assert.equal(receipt.drownedTideChoice,choice);
  const rejoined=JSON.parse(JSON.stringify(result)),snapshot=structuredClone(rejoined);
  assert.deepEqual(rewards.finishDrownedTide(rejoined,choice,options),{duplicate:true,receipt});
  assert.match(rewards.finishDrownedTide(rejoined,rewards.drownedTideChoices.find(value=>value!==choice),options).error,/already recorded/);
  assert.match(rewards.finishDrownedTide(rejoined,choice,{...options,id:'new-ending'}).error,/already recorded/);
  assert.deepEqual(rejoined,snapshot);
  const stale=leviathanHeart();
  rewards.preserveDrownedTide(rejoined,stale);
  assert.deepEqual(stale.campaign.c5FinaleState,c.c5FinaleState);
  assert.equal(stale.campaign.c56Quest.resolved,true);
 }
});

test('Q060 rejects a missing Heart receipt and records exhausted eligible Equipment once',()=>{
 const active=leviathanHeart(['Aldric'],{lethal:false});
 const opts={id:'fallen-heart',actor:'Aldric'};
 assert.match(rewards.finishDrownedTide(active,'Bind',opts).error,/defeat the Leviathan Heart/);
 active.tiles['0,0'].enemies=[];
 assert.equal(rewards.drownedTideReady(active),false);
 const valid=leviathanHeart(['Aldric']);
 valid.equipmentDecks.Legendary=['EQ012'];
 const early=completed(valid);
 early.campaign.lastQuestOutcome.q060Leviathan={...enemyWorld.q060VictoryEvidence(valid),defeatedBoss:{uid:'different-heart'}};
 assert.match(rewards.awardTransition(valid,early,{drownedTideChoice:'Bind'}).error,/confirmed defeat/);
 assert.match(rewards.finishDrownedTide(valid,'Seal',opts).error,/Bind, Banish, or Bargain/);
 const {game:result,receipt}=rewards.finishDrownedTide(valid,'Bind',opts);
 assert.deepEqual(receipt.equipment,[]);
 assert.deepEqual(result.equipmentDecks.Legendary,['EQ012']);
 assert.deepEqual(result.equipmentDecks.Mythic,['EQ076']);
 assert.deepEqual(result.campaign.questRewardEquipmentOwed33622,receipt.pendingEquipment);
 assert.deepEqual(receipt.pendingEquipment,[{owed:true,hero:'Aldric',rarity:'Legendary',quest:'Q060',receipt:receipt.key,count:1}]);
 assert.deepEqual(rewards.finishDrownedTide(result,'Bind',opts),{duplicate:true,receipt});
});

test('Q060 preserves the authenticated defeat recap and terminal status through a stale reconnect',()=>{
 const before=leviathanHeart(['Aldric','Lyra'],{lethal:false}),after=structuredClone(before);
 after.hp=0;
 after.lyra.hp=0;
 const transitions=require('../public/quest-transition-rules-33626.js');
 assert.equal(transitions.finishDrownedTideDefeat(after),true);
 assert.equal(transitions.validateDrownedTideOutcome(before,after,{phaseResult:true}),null);
 const recap=structuredClone(after.campaign.c5FinaleState);
 rewards.preserveDrownedTide(before,after,{phaseResult:true});
 assert.deepEqual(after.campaign.c5FinaleState,recap);
 assert.equal(after.campaign.c5SerikFate,'Defeated');
 const stale=structuredClone(before);
 rewards.preserveDrownedTide(after,stale);
 assert.equal(stale.campaign.c5CampaignDefeat,true);
 assert.equal(stale.campaign.c5AshenportDrowned,true);
 assert.equal(stale.campaign.campaignEnded,true);
 assert.equal(stale.campaign.questStatus.Q060,'Failed');
 assert.equal(stale.campaign.c56Quest.resolved,true);
 assert.deepEqual(stale.campaign.lastQuestOutcome,after.campaign.lastQuestOutcome);
 assert.deepEqual(stale.campaign.c5FinaleState,recap);
 assert.deepEqual(rewards.receipts(stale),{});
});

test('General and named faction Reputation use authored values once, including conditional survivor rewards',()=>{
 const g=game('Q014');rewards.awardTransition(g,completed(g));assert.equal(g.reputation,1);
 const named=game('Q015');rewards.awardTransition(named,completed(named));assert.equal(named.campaign.factionReputation3342.crownWatch,1);assert.ok(named.partyQuestItems.includes('LT162'));
 for(const rescued of [false,true]){const conditional=game('Q026'),p=completed(conditional);p.campaign.c34Quest={flags:{optional:{survivor:rescued}}};rewards.awardTransition(conditional,p);assert.equal(conditional.campaign.factionReputation3342.deepdelver||0,Number(rescued))}
});

test('Campaign party Equipment counts follow authored scaling and AnyParty cannot inject a client choice',()=>{
 const g=game('Q013',['Aldric','Lyra','Rowan']),p=completed(g);p.inventory.Aldric=[{id:'EQ068',kind:'equipment',qty:1}];
 const result=rewards.awardTransition(g,p,{random:()=>0});assert.equal(result.receipt.equipment.length,2);assert.deepEqual(result.receipt.equipment.map(row=>row.hero),['Aldric','Lyra']);assert.deepEqual(result.receipt.equipment.map(row=>row.id),['EQ002','EQ003']);
});

test('Unknown canonical Equipment and failed random selection roll back the entire reward transaction',()=>{
 const g=game();g.equipmentDecks.Common=['EQ-UNKNOWN'];unchangedError(g,completed(g));
 const random=game('Q013'),before=structuredClone(random);assert.ok(rewards.awardTransition(random,completed(random),{random:()=>1}).error);assert.deepEqual(random,before);
});

test('Trusted phase results adopt a receipt without paying their already committed resources again',()=>{
 const before=game(),resolved=completed(before);resolved.gold=75;resolved.xp={Aldric:100,Lyra:100};resolved.reputation=1;
 const resources={gold:resolved.gold,xp:structuredClone(resolved.xp),inventory:structuredClone(resolved.inventory)};
 const result=rewards.adoptPhaseResult(before,resolved,{actor:'Aldric'});assert.equal(result.adopted,true);assert.equal(result.receipt.source,'phase-result');
 assert.equal(resolved.gold,resources.gold);assert.deepEqual(resolved.xp,resources.xp);assert.deepEqual(resolved.inventory,resources.inventory);
 const snapshot=structuredClone(resolved);assert.equal(rewards.awardTransition(resolved,completed(resolved)).duplicate,true);assert.deepEqual(resolved,snapshot);
});

function breakwater(heroes=['Aldric','Lyra']){
 const before=game('Q052',heroes);
 Object.assign(before,{round:6,tiles:{'0,0':{id:'L169',enemies:[{enemyId:'E090',hp:3}]}}});
 const c=before.campaign;
 c.activeEvent='WE018';
 c.c56Quest={id:'Q052',counters:{hold:5},objectives:{'L169#0':{loc:'L169',max:3,hp:3},'L169#1':{loc:'L169',max:3,hp:2}}};
 if(heroes.length>1){
  before.tiles['1,0']={id:'L179',enemies:[{enemyId:'E095',hp:5}]};
  c.c56Quest.objectives['L179#0']={loc:'L179',max:3,hp:3};
 }
 return before;
}
function endBreakwater(before){
 const resolved=completed(before),c=resolved.campaign;
 c.c56Quest.counters.hold=before.round;
 c.c56Quest.resolved=true;
 c.c5BreakwaterHolds=true;
 const sectionHealth=Object.fromEntries(Object.entries(c.c56Quest.objectives).map(([id,section])=>[id,section.hp]));
 const alive=Object.values(sectionHealth).filter(hp=>hp>0).length;
 c.lastQuestOutcome.q052Breakwater={round:before.round,hold:c.c56Quest.counters.hold,alive,
  destroyed:Object.keys(sectionHealth).length-alive,outcome:'Completed',sectionHealth};
 return resolved;
}

test('Q052 adopts exactly one phase reward when two revealed Sections survive with Enemies still on the board',()=>{
 for(const [heroes,gold] of [[['Aldric'],150],[['Aldric','Lyra'],200]]){
  const before=breakwater(heroes);
  if(heroes.length===2)before.campaign.c56Quest.objectives['L179#0'].hp=0;
  const resolved=endBreakwater(before);
  resolved.gold=gold;
  resolved.xp=Object.fromEntries(heroes.map(hero=>[hero,250]));
  resolved.campaign.factionReputation3342={ashenportAdmiralty:1};
  const resources=structuredClone({gold:resolved.gold,xp:resolved.xp,faction:resolved.campaign.factionReputation3342});
  const result=rewards.adoptPhaseResult(before,resolved,{actor:'Aldric'});
  assert.equal(result.adopted,true);
  assert.equal(result.receipt.source,'phase-result');
  assert.deepEqual(result.receipt.q052Breakwater,resolved.campaign.lastQuestOutcome.q052Breakwater);
  assert.equal(resolved.gold,resources.gold);
  assert.deepEqual(resolved.xp,resources.xp);
  assert.deepEqual(resolved.campaign.factionReputation3342,resources.faction);
  const restored=JSON.parse(JSON.stringify(resolved)),copy=structuredClone(restored);
  assert.deepEqual(rewards.adoptPhaseResult(restored,resolved,{actor:'Aldric'}),{duplicate:true,receipt:result.receipt});
  assert.deepEqual(restored,copy);
  const stale=structuredClone(before);
  rewards.preserve(restored,stale);
  assert.equal(stale.campaign.c5BreakwaterHolds,true);
  assert.equal(stale.campaign.questStatus.Q052,'Completed');
 }
});

test('Q052 cannot settle a Hero snapshot, an early phase, or Sections outside the actual revealed board',()=>{
 const before=breakwater();
 const proposed=endBreakwater(before);
 assert.match(rewards.awardTransition(before,proposed,{actor:'Aldric'}).error,/Enemy Phase/);
 for(const configure of [
  (prior,p)=>{prior.round=5;p.round=5;p.campaign.lastQuestOutcome.q052Breakwater.round=5},
  (prior,p)=>{p.phase='World Phase'},
  (prior,p)=>{p.campaign.lastQuestOutcome.q052Breakwater.round=5},
  (prior,p)=>{p.campaign.lastQuestOutcome.q052Breakwater.hold=7},
  (prior,p)=>{p.campaign.lastQuestOutcome.q052Breakwater.sectionHealth['L169#0']=4},
  (prior,p)=>{p.campaign.lastQuestOutcome.q052Breakwater.sectionHealth['L169#1']=3},
  (prior,p)=>{
   const proof=p.campaign.lastQuestOutcome.q052Breakwater;
   proof.sectionHealth['L169#0']=0;
   p.campaign.c56Quest.objectives['L169#0'].hp=0;
   Object.assign(proof,{alive:2,destroyed:1});
   p.tiles['1,0'].faceDown=true;
   prior.tiles['1,0'].faceDown=true;
  },
  (prior,p)=>{p.campaign.lastQuestOutcome.q052Breakwater.sectionHealth['L169#0']=2},
  (prior,p)=>{p.campaign.c5BreakwaterHolds=false},
 ]){
  const prior=structuredClone(before),p=structuredClone(proposed);
  configure(prior,p);
  const snapshot=structuredClone(p);
  assert.match(rewards.adoptPhaseResult(prior,p,{actor:'Aldric'}).error,/Enemy Phase/);
  assert.deepEqual(p,snapshot);
 }
 const noVictory=breakwater(['Aldric']);
 noVictory.campaign.c56Quest.objectives['L169#0'].hp=0;
 assert.match(rewards.adoptPhaseResult(noVictory,endBreakwater(noVictory)).error,/Enemy Phase/);
 const unrelated=structuredClone(before);
 unrelated.campaign.c5BreakwaterHolds=true;
 rewards.preserve(before,unrelated);
 assert.equal(unrelated.campaign.c5BreakwaterHolds,undefined);
});

test('Q052 accepts a matching legacy phase and keeps original proof across day-limit World Event advancement',()=>{
 const before=breakwater();
 before.round=8;
 before.campaign.c56Quest.counters.hold=6;
 before.campaign.day=6;
 const resolved=endBreakwater(before);
 Object.assign(resolved.campaign,{day:1,currentQuest:'Q055',activeEvent:'WE019',c56Quest:{id:'Q055'}});
 const reward=rewards.adoptPhaseResult(before,resolved,{actor:'Lyra'});
 assert.equal(reward.adopted,true);
 assert.equal(reward.receipt.event,'WE018');
 assert.equal(reward.receipt.day,6);
 assert.equal(reward.receipt.q052Breakwater.round,8);
});

function cathedral(heroes=['Aldric','Lyra'],{round=4,keyed=false,remainingAfterFour=1,bossHealth=0}={}){
 const g=game('Q054',heroes);
 const c=g.campaign;
 g.round=round;
 g.equipmentDecks.Epic=['EQ006','EQ007'];
 g.partyQuestItems=keyed?['LT180']:[];
 const boss={enemyId:'E100',enemyUid1074:'cathedral-boss',hp:bossHealth,max:28};
 g.tiles={'0,0':{id:'L183',enemies:[boss]}};
 const bells={
  'L183#0':{loc:'L183',hp:0,max:2,kind:'Choir Bell',...(keyed?{removedByLT180:true}:{})},
  'L183#1':{loc:'L183',hp:0,max:2,kind:'Choir Bell'},
 };
 if(heroes.length>1){
  g.tiles['0,1']={id:'L184',enemies:[]};
  bells['L184#0']={loc:'L184',hp:0,max:2,kind:'Choir Bell'};
 }
 const flags={};
 if(bossHealth===0)flags.q054BossDefeated={uid:boss.enemyUid1074,tileKey:'0,0',locationId:'L183',round,hp:0};
 if(round>4){
  const bellHealth=Object.fromEntries(Object.keys(bells).map(id=>[id,0]));
  for(const [id] of Object.entries(bells).filter(([,bell])=>!bell.removedByLT180).slice(-remainingAfterFour)){
   if(remainingAfterFour)bellHealth[id]=1;
  }
  flags.q054Round4={round:4,remaining:remainingAfterFour,bellHealth};
 }
 Object.assign(c,{activeEvent:'WE018',c5Doomtide:4,c56Quest:{id:'Q054',resolved:false,flags,objectives:bells}});
 return g;
}
function completedCathedral(before,evidence=enemyWorld.q054VictoryEvidence(before)){
 const after=completed(before),c=after.campaign;
 c.c56Quest.resolved=true;
 c.c5DrownedChoirSilenced=true;
 c.lastQuestOutcome.q054Cathedral=structuredClone(evidence);
 if(evidence?.reductionEligible)c.c5Doomtide=Math.max(0,c.c5Doomtide-1);
 return after;
}

test('Q054 requires the canonical Bells and E100 proof and awards the original reward exactly once',()=>{
 for(const [heroes,gold,drawCount] of [
  [['Aldric'],190,1],[['Aldric','Lyra'],250,1],[['Aldric','Lyra','Rowan'],315,2],
  [['Aldric','Lyra','Rowan','Seraphine'],375,2],
 ]){
  const g=cathedral(heroes,{keyed:true}),proposed=completedCathedral(g);
  const result=rewards.awardTransition(g,proposed,{actor:'Aldric',turnHero:'Aldric'});
  assert.equal(result.changed,true);
  assert.equal(g.gold,gold);
  assert.deepEqual(g.xp,Object.fromEntries(heroes.map(id=>[id,300])));
  assert.equal(result.receipt.equipment.length,drawCount);
  assert.ok(result.receipt.equipment.every(item=>item.rarity==='Epic'));
  assert.deepEqual(g.partyQuestItems,['LT180']);
  assert.deepEqual(result.receipt.q054Cathedral,proposed.campaign.lastQuestOutcome.q054Cathedral);
  assert.equal(result.receipt.q054Cathedral.removedBellId,'L183#0');
  assert.equal(result.receipt.q054Cathedral.reductionEligible,true);
  assert.equal(proposed.campaign.c5Doomtide,3);
  rewards.preserve(g,proposed);
  const restored=JSON.parse(JSON.stringify(proposed));
  const snapshot=structuredClone(restored);
  assert.deepEqual(rewards.awardTransition(restored,proposed),{duplicate:true,receipt:result.receipt});
  assert.deepEqual(restored,snapshot);
  const stale=cathedral(heroes);
  rewards.preserve(restored,stale);
  assert.equal(stale.campaign.c5DrownedChoirSilenced,true);
  assert.equal(stale.campaign.questStatus.Q054,'Completed');
 }
});

test('Q054 rejects stale and forged Bell, boss and Round 4 completion evidence without payoff',()=>{
 for(const invalid of [
  (g)=>{g.campaign.c56Quest.objectives['L183#1'].hp=1},
  (g)=>{delete g.campaign.c56Quest.objectives['L184#0']},
  (g)=>{g.tiles['0,0'].enemies[0].hp=14},
  (g)=>{g.tiles['0,0'].enemies=[];delete g.campaign.c56Quest.flags.q054BossDefeated},
  (g)=>{g.hp=0;g.lyra.hp=0},
  (g,p)=>{p.campaign.lastQuestOutcome.q054Cathedral.reductionEligible=true},
  (g,p)=>{p.campaign.lastQuestOutcome.q054Cathedral.defeatedBoss.uid='different-boss'},
  (g,p)=>{p.campaign.c5DrownedChoirSilenced=false},
  (g,p)=>{p.campaign.c5Doomtide--},
 ]){
  const before=cathedral(undefined,{round:7,remainingAfterFour:2}),proposed=completedCathedral(before);
  assert.equal(proposed.campaign.lastQuestOutcome.q054Cathedral.reductionEligible,false);
  invalid(before,proposed);
  const saved=structuredClone(before);
  assert.match(rewards.awardTransition(before,proposed).error,/confirmed defeat/);
  assert.deepEqual(before,saved);
 }
});

test('Q054 late victory uses the recorded Round 4 checkpoint and caps Doomtide at zero',()=>{
 for(const [remaining,start,expected] of [[2,4,4],[1,4,3],[1,0,0]]){
  const before=cathedral(undefined,{round:7,remainingAfterFour:remaining});
  before.campaign.c5Doomtide=start;
  const after=completedCathedral(before),result=rewards.awardTransition(before,after);
  assert.equal(result.changed,true);
  assert.equal(result.receipt.q054Cathedral.round4.remaining,remaining);
  assert.equal(result.receipt.q054Cathedral.reductionEligible,remaining===1);
  assert.equal(after.campaign.c5Doomtide,expected);
 }
});

test('Q054 adopts an authenticated phase defeat once across a day-limit rollover',()=>{
 const before=cathedral(undefined,{round:5,remainingAfterFour:1,bossHealth:1});
 before.campaign.day=6;
 const worker=structuredClone(before);
 worker.phase='Enemy Phase';
 const boss=worker.tiles['0,0'].enemies[0];
 const hit=enemyWorld.damageEnemy(worker,boss,1,{attackerKind:'status',damageType:'Fire'});
 assert.equal(hit.defeated,true);
 worker.tiles['0,0'].enemies=[];
 worker.phase='Hero Phase';
 const after=completedCathedral(worker);
 assert.equal(after.campaign.lastQuestOutcome.q054Cathedral.reductionEligible,true);
 Object.assign(after.campaign,{day:1,currentQuest:'Q055',activeEvent:'WE019',c56Quest:{id:'Q055'}});
 after.gold=250;
 after.xp={Aldric:300,Lyra:300};
 after.equipmentDecks.Epic=['EQ007'];
 after.inventory.Aldric=[{id:'EQ006',kind:'equipment',key:'equipment:EQ006',qty:1}];
 const forged=structuredClone(after);
 forged.campaign.lastQuestOutcome.q054Cathedral.defeatedBoss.uid='other';
 assert.match(rewards.adoptPhaseResult(before,forged,{actor:'Lyra'}).error,/confirmed defeat/);
 assert.match(rewards.awardTransition(before,after,{actor:'Lyra'}).error,/confirmed defeat/);
 const result=rewards.adoptPhaseResult(before,after,{actor:'Lyra'});
 assert.equal(result.adopted,true);
 assert.equal(result.receipt.day,6);
 assert.equal(result.receipt.event,'WE018');
 assert.deepEqual(result.receipt.q054Cathedral.round4,{round:4,remaining:1,bellHealth:{'L183#0':0,'L183#1':0,'L184#0':1}});
 assert.equal(after.gold,250);
 assert.deepEqual(after.xp,{Aldric:300,Lyra:300});
 assert.deepEqual(after.equipmentDecks.Epic,['EQ007']);
 assert.deepEqual(after.inventory.Aldric,[{id:'EQ006',kind:'equipment',key:'equipment:EQ006',qty:1}]);
 const copy=structuredClone(after);
 assert.deepEqual(rewards.adoptPhaseResult(after,copy,{actor:'Lyra'}),{duplicate:true,receipt:result.receipt});
 assert.deepEqual(after,copy);
});

function maelstrom(heroes=['Aldric','Lyra'],{storm=5,revealStorm=Math.min(storm,3),liveGuard=false}={}){
 const g=game('Q055',heroes);
 g.hero={x:2,y:1};
 g.tiles={
  '0,0':{id:'L179',enemies:[]},'0,1':{id:'L180',enemies:[]},
  '1,0':{id:'L185',enemies:[]},'1,1':{id:'L186',enemies:[]},'2,1':{id:'L189',enemies:[]},
 };
 if(liveGuard)g.tiles['2,1'].enemies.push({enemyId:'E104',hp:1,enemyUid1074:'herald',roomEnemyId3301:'room-herald'});
 Object.assign(g.campaign,{activeEvent:'WE019',c5Doomtide:4,c56Quest:{id:'Q055',resolved:false,counters:{storm},flags:{
  q055RevealStorm:revealStorm,q055Guards:['herald','corsair'],q055DefeatedGuards:liveGuard?['corsair']:['corsair','herald'],
 }}});
 return g;
}
function completedMaelstrom(before,proof=rewards.q055VictoryEvidence(before)){
 const after=completed(before),c=after.campaign;
 c.c56Quest.resolved=true;
 c.c5MaelstromRouteCharted=true;
 c.lastQuestOutcome.q055Maelstrom=structuredClone(proof);
 if(proof?.reductionEligible)c.c5Doomtide=Math.max(0,c.c5Doomtide-1);
 return after;
}

test('Q055 clears its real endpoint and pays once with exact party scaling, reputation and Storm-zero reduction',()=>{
 for(const [heroes,gold] of [[['Aldric'],190],[['Aldric','Lyra'],250],
  [['Aldric','Lyra','Rowan'],315],[['Aldric','Lyra','Rowan','Seraphine'],375]]){
  const g=maelstrom(heroes,{storm:0}),p=completedMaelstrom(g);
  const result=rewards.awardTransition(g,p,{actor:'Aldric',turnHero:'Aldric'});
  assert.equal(result.changed,true);
  assert.equal(g.gold,gold);
  assert.deepEqual(g.xp,Object.fromEntries(heroes.map(hero=>[hero,300])));
  assert.deepEqual(result.receipt.factionReputation,{tidewardens:1});
  assert.equal(g.campaign.factionReputation3342.tidewardens,1);
  assert.deepEqual(result.receipt.equipment,[]);
  assert.deepEqual(result.receipt.q055Maelstrom,{tileKey:'2,1',hero:'Aldric',storm:0,revealStorm:0,
   guards:['herald','corsair'],reductionEligible:true});
  assert.equal(p.campaign.c5Doomtide,3);
  rewards.preserve(g,p);
  const restored=JSON.parse(JSON.stringify(p)),snapshot=structuredClone(restored);
  assert.deepEqual(rewards.awardTransition(restored,p),{duplicate:true,receipt:result.receipt});
  assert.deepEqual(restored,snapshot);
  const stale=maelstrom(heroes);
  rewards.preserve(restored,stale);
  assert.equal(stale.campaign.c5MaelstromRouteCharted,true);
  assert.equal(stale.campaign.questStatus.Q055,'Completed');
 }
});

test('Q055 can clear a timely revealed Chainworks at Storm 8 without the fast bonus',()=>{
 const before=maelstrom(undefined,{storm:8,revealStorm:7}),after=completedMaelstrom(before);
 before.campaign.factionReputation3342={tidewardens:6};
 const reward=rewards.awardTransition(before,after);
 assert.equal(reward.changed,true);
 assert.equal(reward.receipt.q055Maelstrom.reductionEligible,false);
 assert.equal(before.campaign.factionReputation3342.tidewardens,6);
 assert.equal(after.campaign.c5Doomtide,4);
});

test('Q055 forbids completion by inventing a Reveal, a Hero, a guard defeat, or a Doomtide reduction',()=>{
 const g=maelstrom(),candidate=completedMaelstrom(g);
 for(const invalid of [
  before=>{before.hero={x:1,y:1}},
  before=>{before.hp=0},
  before=>{before.tiles['2,1'].revealed=false},
  before=>{delete before.tiles['0,1']},
  before=>{before.campaign.c56Quest.counters.storm=8;before.campaign.c56Quest.flags.q055RevealStorm=8},
  before=>{before.campaign.c56Quest.flags.q055DefeatedGuards=['corsair']},
  before=>{before.tiles['1,1'].enemies=[{enemyId:'E104',hp:1,enemyUid1074:'herald',roomEnemyId3301:'room-herald'}]},
  before=>{before.tiles['2,1'].enemies=[{enemyId:'E101',hp:1,roomEnemyId3301:'other'}]},
  (before,p)=>{p.campaign.lastQuestOutcome.q055Maelstrom.hero='Lyra'},
  (before,p)=>{p.campaign.c5Doomtide=4},
  (before,p)=>{p.campaign.c5MaelstromRouteCharted=false},
 ]){
  const before=structuredClone(g),p=structuredClone(candidate);
  invalid(before,p);
  const original=structuredClone(before);
  assert.match(rewards.awardTransition(before,p).error,/Leviathan Chainworks/);
  assert.deepEqual(before,original);
 }
});

test('Q055 authenticates phase clear proof and does not pay the worker reward a second time after event advance',()=>{
 const before=maelstrom(undefined,{storm:5,liveGuard:true});
 before.campaign.day=6;
 const clear=structuredClone(before);
 clear.campaign.c56Quest.counters.storm=6;
 clear.campaign.c56Quest.flags.q055DefeatedGuards.push('herald');
 clear.tiles['2,1'].enemies=[];
 const after=completedMaelstrom(clear);
 Object.assign(after.campaign,{day:1,currentQuest:'Q058',activeEvent:'WE020',c56Quest:{id:'Q058'},factionReputation3342:{tidewardens:1}});
 after.gold=250;
 after.xp={Aldric:300,Lyra:300};
 const forged=structuredClone(after);
 forged.campaign.lastQuestOutcome.q055Maelstrom.storm=4;
 assert.match(rewards.adoptPhaseResult(before,forged,{actor:'Lyra'}).error,/Leviathan Chainworks/);
 assert.match(rewards.awardTransition(before,after,{actor:'Lyra'}).error,/Leviathan Chainworks/);
 const result=rewards.adoptPhaseResult(before,after,{actor:'Lyra'});
 assert.equal(result.adopted,true);
 assert.equal(result.receipt.event,'WE019');
 assert.equal(result.receipt.day,6);
 assert.equal(result.receipt.q055Maelstrom.storm,6);
 assert.equal(result.receipt.q055Maelstrom.reductionEligible,false);
 assert.deepEqual(after.xp,{Aldric:300,Lyra:300});
 assert.equal(after.gold,250);
 assert.equal(after.campaign.factionReputation3342.tidewardens,1);
 const copy=structuredClone(after);
 assert.deepEqual(rewards.adoptPhaseResult(after,copy,{actor:'Lyra'}),{duplicate:true,receipt:result.receipt});
 assert.deepEqual(after,copy);
});

function beacon(heroes=['Aldric','Lyra'],{lastSegmentPending=false}={}){
 const g=game('Q056',heroes);
 g.activeHero='Aldric';
 g.actions=3;
 g.hero={x:0,y:0};
 g.tiles={'0,0':{id:'L187',enemies:[]},'0,-1':{id:'L188',enemies:[]}};
 const segments=enemyWorld.q056SegmentIds(g);
 const objectives=Object.fromEntries(segments.map(id=>[id,{loc:id.split('#')[0],max:1,hp:1,kind:'Lens Segment'}]));
 Object.assign(g.campaign,{activeEvent:'WE019',c5Doomtide:4,c56Quest:{id:'Q056',resolved:false,objectives,counters:{segmentsRestored:0}}});
 for(const segmentId of lastSegmentPending?segments.slice(0,-1):segments){
  const atVault=segmentId==='L188#0',tileKey=atVault?'0,-1':'0,0';
  g.hero={x:0,y:atVault?-1:0};
  const result=enemyWorld.resolveQ056Segment(g,'Aldric',{tileKey,segmentId},{turnHero:'Aldric'});
  assert.equal(result.error,undefined);
  assert.equal(result.cost,1);
 }
 return g;
}

function finishedStormCoast(before,proof){
 const after=completed(before),c=after.campaign,isBeacon=c.currentQuest==='Q056';
 c.c56Quest.resolved=true;
 c[isBeacon?'c5BeaconRestored':'c5OuterChainsBroken']=true;
 c.lastQuestOutcome[isBeacon?'q056Beacon':'q057LeviathanChains']=structuredClone(proof);
 if(isBeacon||proof?.reductionEligible)c.c5Doomtide=Math.max(0,c.c5Doomtide-1);
 return after;
}

test('Q056 pays the exact Beacon reward once after two solo or three party Lens Segment Actions',()=>{
 for(const [heroes,gold] of [[['Aldric'],130],[['Aldric','Lyra'],175],
  [['Aldric','Lyra','Rowan'],220],[['Aldric','Lyra','Rowan','Seraphine'],265]]){
  const before=beacon(heroes),proof=enemyWorld.q056VictoryEvidence(before);
  assert.deepEqual(proof,{vaultKey:'0,-1',segments:heroes.length===1?['L187#0','L188#0']:['L187#0','L187#1','L188#0']});
  const after=finishedStormCoast(before,proof);
  assert.equal(before.actions,3-proof.segments.length);
  assert.deepEqual(before.partyQuestItems,[]);
  assert.equal(before.campaign.c5Doomtide,4);
  const result=rewards.awardTransition(before,after,{actor:'Aldric',turnHero:'Aldric'});
  assert.equal(result.changed,true);
  assert.equal(before.gold,gold);
  assert.deepEqual(before.xp,Object.fromEntries(heroes.map(hero=>[hero,200])));
  assert.deepEqual(result.receipt.factionReputation,{beaconOrder:1});
  assert.equal(before.campaign.factionReputation3342.beaconOrder,1);
  assert.deepEqual(before.partyQuestItems,['LT182']);
  assert.deepEqual(result.receipt.equipment,[]);
  assert.deepEqual(result.receipt.q056Beacon,proof);
  assert.equal(after.campaign.c5Doomtide,3);
  rewards.preserve(before,after);
  const rejoined=JSON.parse(JSON.stringify(after)),snapshot=structuredClone(rejoined);
  assert.deepEqual(rewards.awardTransition(rejoined,after),{duplicate:true,receipt:result.receipt});
  assert.deepEqual(rejoined,snapshot);
  const stale=beacon(heroes,{lastSegmentPending:true});
  rewards.preserve(rejoined,stale);
  assert.equal(stale.campaign.c5BeaconRestored,true);
  assert.equal(stale.campaign.questStatus.Q056,'Completed');
 }
});

test('Q056 rejects early and forged settlements and keeps a legacy object Quest Item singular',()=>{
 const initial=beacon(),proof=enemyWorld.q056VictoryEvidence(initial),candidate=finishedStormCoast(initial,proof);
 unchangedError(beacon(undefined,{lastSegmentPending:true}),candidate);
 for(const invalid of [
  before=>{before.tiles['0,-1'].unrevealed=true},
  before=>{before.campaign.c56Quest.counters.segmentsRestored=2},
  (_before,after)=>{after.campaign.lastQuestOutcome.q056Beacon.segments[2]='L187#2'},
  (_before,after)=>{after.campaign.c5BeaconRestored=false},
  (_before,after)=>{after.campaign.c5Doomtide=2},
 ]){
  const before=structuredClone(initial),after=structuredClone(candidate);
  invalid(before,after);
  unchangedError(before,after);
 }
 const legacyItem={id:'LT182',obtained:'Beacon Lens'};
 initial.partyQuestItems=[legacyItem];
 initial.campaign.c5Doomtide=0;
 const capped=finishedStormCoast(initial,proof);
 assert.equal(rewards.awardTransition(initial,capped).changed,true);
 assert.equal(capped.campaign.c5Doomtide,0);
 assert.deepEqual(initial.partyQuestItems,[legacyItem]);
});

test('Q056 adopts a verified phase-worker settlement once with the already granted Beacon Lens',()=>{
 const before=beacon();
 before.campaign.day=6;
 const after=finishedStormCoast(before,enemyWorld.q056VictoryEvidence(before));
 Object.assign(after.campaign,{day:1,currentQuest:'Q058',activeEvent:'WE020',c56Quest:{id:'Q058'},factionReputation3342:{beaconOrder:1}});
 after.gold=175;
 after.xp={Aldric:200,Lyra:200};
 assert.match(rewards.adoptPhaseResult(before,structuredClone(after),{actor:'Lyra'}).error,/Lens Segment/);
 after.partyQuestItems=['LT182'];
 const incomplete=beacon(undefined,{lastSegmentPending:true});
 incomplete.campaign.day=6;
 assert.match(rewards.adoptPhaseResult(incomplete,structuredClone(after),{actor:'Lyra'}).error,/Lens Segment/);
 const result=rewards.adoptPhaseResult(before,after,{actor:'Lyra'});
 assert.equal(result.adopted,true);
 assert.equal(result.receipt.day,6);
 assert.deepEqual(result.receipt.q056Beacon,enemyWorld.q056VictoryEvidence(before));
 assert.equal(after.gold,175);
 assert.deepEqual(after.xp,{Aldric:200,Lyra:200});
 assert.deepEqual(after.partyQuestItems,['LT182']);
 const copy=structuredClone(after);
 assert.deepEqual(rewards.adoptPhaseResult(after,copy,{actor:'Lyra'}),{duplicate:true,receipt:result.receipt});
 assert.deepEqual(after,copy);
});

function leviathanChains(heroes=['Aldric','Lyra'],{pendingAnchor=false}={}){
 const g=game('Q057',heroes);
 g.equipmentDecks.Epic=['EQ006','EQ007'];
 g.partyQuestItems=['LT182'];
 g.tiles={'0,0':{id:'L189',enemies:[]},'0,1':{id:'L190',enemies:[]}};
 const ids=['L189#0','L189#1','L190#0',...(heroes.length>1?['L190#1']:[])];
 const objectives=Object.fromEntries(ids.map(id=>[id,{loc:id.split('#')[0],max:2,hp:0,kind:'Chain Anchor'}]));
 if(pendingAnchor)objectives[ids.at(-1)].hp=1;
 Object.assign(g.campaign,{activeEvent:'WE019',c5Doomtide:4,c56Quest:{id:'Q057',resolved:false,objectives,
  flags:{revealed:{L189:true}},counters:{anchorsDestroyed:ids.length-Number(pendingAnchor)}}});
 const revealed=enemyWorld.q057RevealTrench(g,'0,1');
 assert.equal(revealed.changed,true);
 assert.ok(revealed.bossUid);
 return g;
}

function defeatAdmiral(g){
 const trench=g.tiles['0,1'];
 const boss=trench.enemies.find(en=>en.enemyId==='E105');
 const hit=enemyWorld.damageEnemy(g,boss,Math.max(1,boss.hp),{attackerKind:'status',damageType:'Fire'});
 assert.equal(hit.defeated,true);
 trench.enemies=trench.enemies.filter(en=>en!==boss);
}

test('Q057 awards the exact Sigil, Gold, XP and Epic Equipment after actual E105 defeat with every Anchor down',()=>{
 for(const [heroes,gold,drawCount] of [[['Aldric'],225,1],[['Aldric','Lyra'],300,1],
  [['Aldric','Lyra','Rowan'],375,2],[['Aldric','Lyra','Rowan','Seraphine'],450,2]]){
  const before=leviathanChains(heroes);
  assert.equal(enemyWorld.q057VictoryEvidence(before),null);
  defeatAdmiral(before);
  assert.ok(before.tiles['0,1'].enemies.some(en=>en.enemyId==='E104'&&en.hp>0));
  const proof=enemyWorld.q057VictoryEvidence(before),after=finishedStormCoast(before,proof);
  assert.equal(Object.keys(proof.anchorHealth).length,heroes.length===1?3:4);
  assert.equal(proof.reductionEligible,true);
  const result=rewards.awardTransition(before,after,{actor:'Aldric',turnHero:'Aldric'});
  assert.equal(result.changed,true);
  assert.equal(before.gold,gold);
  assert.deepEqual(before.xp,Object.fromEntries(heroes.map(hero=>[hero,350])));
  assert.deepEqual(result.receipt.q057LeviathanChains,proof);
  assert.deepEqual(result.receipt.equipment.map(item=>item.id),['EQ006','EQ007'].slice(0,drawCount));
  assert.deepEqual(before.equipmentDecks.Epic,['EQ006','EQ007'].slice(drawCount));
  assert.deepEqual(before.partyQuestItems,['LT182','LT183']);
  assert.equal(after.campaign.c5Doomtide,3);
  rewards.preserve(before,after);
  const rejoined=JSON.parse(JSON.stringify(after)),snapshot=structuredClone(rejoined);
  assert.deepEqual(rewards.awardTransition(rejoined,after),{duplicate:true,receipt:result.receipt});
  assert.deepEqual(rejoined,snapshot);
  const stale=leviathanChains(heroes);
  rewards.preserve(rejoined,stale);
  assert.equal(stale.campaign.c5OuterChainsBroken,true);
  assert.equal(stale.campaign.questStatus.Q057,'Completed');
 }
});

test('Q057 rejects a missing multiplayer Anchor, stale or forged Admiral proof, and incorrect Doomtide',()=>{
 const initial=leviathanChains(),absentBoss=structuredClone(initial);
 absentBoss.tiles['0,1'].enemies=absentBoss.tiles['0,1'].enemies.filter(en=>en.enemyId!=='E105');
 defeatAdmiral(initial);
 const candidate=finishedStormCoast(initial,enemyWorld.q057VictoryEvidence(initial));
 unchangedError(absentBoss,candidate);
 for(const invalid of [
  before=>{before.campaign.c56Quest.objectives['L190#1'].hp=1},
  (before,after)=>{
   delete before.campaign.c56Quest.objectives['L190#1'];
   delete after.campaign.lastQuestOutcome.q057LeviathanChains.anchorHealth['L190#1'];
  },
  before=>{delete before.campaign.c56Quest.flags.q057BossDefeated},
  (_before,after)=>{after.campaign.lastQuestOutcome.q057LeviathanChains.defeatedBoss.uid='other-admiral'},
  (_before,after)=>{after.campaign.c5Doomtide=4},
  (_before,after)=>{after.campaign.c5OuterChainsBroken=false},
 ]){
  const before=structuredClone(initial),after=structuredClone(candidate);
  invalid(before,after);
  unchangedError(before,after);
 }
});

test('Q057 bases the late Doomtide bonus on the actual Round 6 Anchors even when E105 falls later',()=>{
 for(const pendingAnchor of [false,true]){
  const before=leviathanChains(undefined,{pendingAnchor});
  before.round=6;
  before.phase='Enemy Phase';
  enemyWorld.phaseEnd(before);
  const checkpoint=enemyWorld.q057EndEnemyPhase(before);
  assert.equal(checkpoint.round,6);
  assert.equal(checkpoint.anchorHealth['L190#1'],Number(pendingAnchor));
  before.round=7;
  before.phase='Hero Phase';
  defeatAdmiral(before);
  if(pendingAnchor){
   assert.equal(enemyWorld.q057VictoryEvidence(before),null);
   before.hero={x:0,y:1};
   before.activeHero='Aldric';
   before.actions=1;
   assert.equal(enemyWorld.resolveQ057Anchor(before,'Aldric',{tileKey:'0,1',anchorId:'L190#1'},{turnHero:'Aldric'}).destroyed,true);
  }
  const proof=enemyWorld.q057VictoryEvidence(before),after=finishedStormCoast(before,proof);
  assert.equal(proof.defeatedBoss.round,7);
  assert.deepEqual(proof.round6,checkpoint);
  assert.equal(proof.reductionEligible,!pendingAnchor);
  assert.equal(rewards.awardTransition(before,after).changed,true);
  assert.equal(after.campaign.c5Doomtide,pendingAnchor?4:3);
 }
});

test('Q057 adopts authenticated E105 phase defeat across the WE019 day limit with no second payout',()=>{
 const before=leviathanChains();
 before.round=6;
 before.campaign.day=6;
 const worker=structuredClone(before);
 worker.phase='Enemy Phase';
 defeatAdmiral(worker);
 const after=finishedStormCoast(worker,enemyWorld.q057VictoryEvidence(worker));
 after.phase='Hero Phase';
 Object.assign(after.campaign,{day:1,currentQuest:'Q058',activeEvent:'WE020',c56Quest:{id:'Q058'}});
 after.gold=300;
 after.xp={Aldric:350,Lyra:350};
 after.equipmentDecks.Epic=['EQ007'];
 after.inventory.Aldric=[{id:'EQ006',kind:'equipment',key:'equipment:EQ006',qty:1}];
 after.partyQuestItems.push('LT183');
 const forged=structuredClone(after);
 forged.campaign.lastQuestOutcome.q057LeviathanChains.defeatedBoss.uid='other-admiral';
 assert.match(rewards.adoptPhaseResult(before,forged).error,/Admiral Serik Vane/);
 assert.match(rewards.awardTransition(before,after).error,/Admiral Serik Vane/);
 const result=rewards.adoptPhaseResult(before,after,{actor:'Aldric'});
 assert.equal(result.adopted,true);
 assert.equal(result.receipt.day,6);
 assert.deepEqual(result.receipt.q057LeviathanChains,after.campaign.lastQuestOutcome.q057LeviathanChains);
 assert.equal(after.gold,300);
 assert.deepEqual(after.xp,{Aldric:350,Lyra:350});
 assert.deepEqual(after.equipmentDecks.Epic,['EQ007']);
 assert.deepEqual(after.partyQuestItems,['LT182','LT183']);
 const copy=structuredClone(after);
 assert.deepEqual(rewards.adoptPhaseResult(after,copy),{duplicate:true,receipt:result.receipt});
 assert.deepEqual(after,copy);
});

function ashenport(heroes=['Aldric','Lyra'],{sitesPending=false}={}){
 const g=game('Q058',heroes);
 g.activeHero='Aldric';
 g.actions=3;
 g.tiles={'0,0':{id:'L162',enemies:[]},'1,0':{id:'L163',enemies:[]},'0,1':{id:'L164',enemies:[]},
  '-1,0':{id:'L165',enemies:[]},'0,-1':{id:'L166',enemies:[]}};
 const solo=heroes.length===1,targets=solo?['0,-1','1,0']:['0,-1','-1,0','0,1'];
 Object.assign(g.campaign,{activeEvent:'WE020',c5Doomtide:4,c56Quest:{id:'Q058',resolved:false,objectives:{},
  flags:{q058ChosenSites:solo?null:['L163','L164','L165','L166']},counters:{crisis:6,savedSites:0}}});
 enemyWorld.q058NormalizeSites(g);
 if(solo){
  const choice=enemyWorld.q058ChooseSites(g,'Aldric','L164',{turnHero:'Aldric'});
  assert.deepEqual(choice.chosenSites,['L163','L165','L166']);
  assert.equal(choice.cost,0);
 }
 for(const tileKey of sitesPending?targets.slice(0,-1):targets){
  const [x,y]=tileKey.split(',').map(Number);
  g.hero={x,y};
  const result=enemyWorld.resolveQ058Site(g,'Aldric',{tileKey,siteId:g.tiles[tileKey].id+'#0'},{turnHero:'Aldric'});
  assert.equal(result.error,undefined);
  assert.equal(result.cost,1);
 }
 return g;
}

function completedAshenport(before,proof=enemyWorld.q058VictoryEvidence(before)){
 const after=completed(before);
 after.campaign.c56Quest.resolved=true;
 after.campaign.lastQuestOutcome.q058Ashenport=structuredClone(proof);
 after.campaign.c5SavedSites=structuredClone(proof?.savedSites||[]);
 return after;
}

test('Q058 pays the exact defense rewards and carries only the selected Sites saved through paid Actions',()=>{
 for(const [heroes,gold] of [[['Aldric'],150],[['Aldric','Lyra'],200],
  [['Aldric','Lyra','Rowan'],250],[['Aldric','Lyra','Rowan','Seraphine'],300]]){
  const before=ashenport(heroes),after=completedAshenport(before),solo=heroes.length===1;
  const expected=solo?['L163','L166']:['L164','L165','L166'];
  assert.deepEqual(after.campaign.c5SavedSites,expected);
  assert.equal(before.actions,3-expected.length);
  const result=rewards.awardTransition(before,after,{actor:'Aldric',turnHero:'Aldric'});
  assert.equal(result.changed,true);
  assert.equal(before.gold,gold);
  assert.deepEqual(before.xp,Object.fromEntries(heroes.map(hero=>[hero,225])));
  assert.equal(before.reputation,1);
  assert.deepEqual(result.receipt.equipment,[]);
  assert.deepEqual(result.receipt.q058Ashenport.savedSites,expected);
  assert.equal(result.receipt.q058Ashenport.crisis,6);
  assert.equal(after.campaign.c5Doomtide,4);
  rewards.preserve(before,after);
  const rejoined=JSON.parse(JSON.stringify(after)),snapshot=structuredClone(rejoined);
  assert.deepEqual(rewards.awardTransition(rejoined,after),{duplicate:true,receipt:result.receipt});
  assert.deepEqual(rejoined,snapshot);
  const stale=ashenport(heroes,{sitesPending:true});
  stale.campaign.c5SavedSites=['L163','L164','L165','L166'];
  rewards.preserve(rejoined,stale);
  assert.deepEqual(stale.campaign.c5SavedSites,expected);
 }
});

test('Q058 rejects early, expired, hidden, and additional unearned Sites and preserves completed legacy aids',()=>{
 const initial=ashenport(),proposal=completedAshenport(initial);
 unchangedError(ashenport(undefined,{sitesPending:true}),proposal);
 for(const invalid of [
  before=>{before.campaign.c56Quest.counters.crisis=7},
  before=>{before.tiles['0,-1'].revealed=false},
  before=>{before.campaign.c56Quest.counters.savedSites=2},
  (_before,after)=>{after.campaign.c5SavedSites=['L163','L164','L165','L166']},
  (_before,after)=>{after.campaign.lastQuestOutcome.q058Ashenport.savedSites=['L163','L164','L165']},
 ]){
  const before=structuredClone(initial),after=structuredClone(proposal);
  invalid(before,after);
  unchangedError(before,after);
 }
 const old=ashenport();
 old.campaign.questStatus.Q058='Completed';
 old.campaign.c5SavedSites=['L163','L164','L165'];
 assert.deepEqual(rewards.awardTransition(old,proposal),{ignored:true,legacyCompleted:true});
 const next=game('Q059');
 next.campaign.activeEvent='WE020';
 rewards.preserve(old,next);
 assert.deepEqual(next.campaign.c5SavedSites,['L163','L164','L165']);
 assert.equal(next.campaign.questStatus.Q058,'Completed');
});

test('Q058 phase settlement adopts an already earned reward once and removes unrelated unearned finale aids',()=>{
 const before=ashenport(),after=completedAshenport(before);
 after.gold=200;
 after.xp={Aldric:225,Lyra:225};
 after.reputation=1;
 after.campaign.c5SwiftDescent=true;
 const incomplete=ashenport(undefined,{sitesPending:true});
 assert.match(rewards.adoptPhaseResult(incomplete,structuredClone(after)).error,/Ashenport Sites/);
 const result=rewards.adoptPhaseResult(before,after,{actor:'Lyra'});
 assert.equal(result.adopted,true);
 assert.deepEqual(result.receipt.q058Ashenport,enemyWorld.q058VictoryEvidence(before));
 assert.deepEqual(after.campaign.c5SavedSites,['L164','L165','L166']);
 assert.equal(after.campaign.c5SwiftDescent,undefined);
 assert.equal(after.gold,200);
 assert.deepEqual(after.xp,{Aldric:225,Lyra:225});
 assert.equal(after.reputation,1);
 const copy=structuredClone(after);
 assert.deepEqual(rewards.adoptPhaseResult(after,copy,{actor:'Lyra'}),{duplicate:true,receipt:result.receipt});
 assert.deepEqual(after,copy);
});

function shatteredDeep(heroes=['Aldric','Lyra'],{revealDescent=3}={}){
 const g=game('Q059',heroes);
 g.round=5;
 g.hero={x:3,y:0};
 g.equipmentDecks.Epic=['EQ006','EQ007'];
 g.tiles={'0,0':{id:'L194',enemies:[]},'1,0':{id:'L195',enemies:[]},
  '2,0':{id:'L196',enemies:[]},'3,0':{id:'L197',enemies:[]}};
 Object.assign(g.campaign,{activeEvent:'WE020',c5Doomtide:4,c56Quest:{id:'Q059',resolved:false,
  flags:{revealed:{L194:true,L195:true,L196:true}},counters:{descent:revealDescent}}});
 const revealed=enemyWorld.q059RevealDeepheart(g,'3,0');
 assert.equal(revealed.changed,true);
 assert.deepEqual(revealed.enemyIds,['E104','E103',...(heroes.length>=3?['E102']:[]),...(heroes.length>=4?['E103']:[])]);
 return g;
}

function defeatDeepheartGuard(g,id){
 const entry=enemyWorld.find(g,id);
 assert.ok(entry.en.hp>0);
 const result=enemyWorld.damageEnemy(g,entry.en,entry.en.hp,{attackerKind:'status',damageType:'Fire'});
 assert.equal(result.defeated,true);
 entry.t.enemies=entry.t.enemies.filter(enemy=>enemy!==entry.en);
}

function completedShatteredDeep(before,proof=enemyWorld.q059VictoryEvidence(before)){
 const after=completed(before),c=after.campaign;
 c.c56Quest.resolved=true;
 c.lastQuestOutcome.q059ShatteredDeep=structuredClone(proof);
 if(proof?.swiftDescent)c.c5SwiftDescent=true;
 return after;
}

test('Q059 pays the scaled rewards once and records Swift Descent only from the actual Deepheart clear',()=>{
 for(const [heroes,gold,draws] of [[['Aldric'],225,1],[['Aldric','Lyra'],300,1],
  [['Aldric','Lyra','Rowan'],375,2],[['Aldric','Lyra','Rowan','Seraphine'],450,2]]){
  const before=shatteredDeep(heroes);
  const guardIds=before.campaign.c56Quest.flags.q059Deepheart.guardIds;
  const moved=enemyWorld.find(before,guardIds.at(-1));
  moved.t.enemies=moved.t.enemies.filter(enemy=>enemy!==moved.en);
  before.tiles['2,0'].enemies.push(moved.en);
  before.campaign.c56Quest.counters.descent=5;
  guardIds.slice(0,-1).forEach(id=>defeatDeepheartGuard(before,id));
  assert.deepEqual(before.tiles['3,0'].enemies,[]);
  assert.equal(enemyWorld.q059VictoryEvidence(before),null);
  defeatDeepheartGuard(before,guardIds.at(-1));
  before.campaign.c56Quest.counters.descent=6;
  const proof=enemyWorld.q059VictoryEvidence(before),after=completedShatteredDeep(before,proof);
  assert.deepEqual(proof,{tileKey:'3,0',descent:5,round:5,guardIds,swiftDescent:true});
  const result=rewards.awardTransition(before,after,{actor:'Aldric',turnHero:'Aldric'});
  assert.equal(result.changed,true);
  assert.equal(before.gold,gold);
  assert.deepEqual(before.xp,Object.fromEntries(heroes.map(hero=>[hero,350])));
  assert.deepEqual(result.receipt.equipment.map(item=>item.id),['EQ006','EQ007'].slice(0,draws));
  assert.deepEqual(before.equipmentDecks.Epic,['EQ006','EQ007'].slice(draws));
  assert.equal(after.campaign.c5Doomtide,4);
  assert.deepEqual(result.receipt.q059ShatteredDeep,proof);
  rewards.preserve(before,after);
  const rejoined=JSON.parse(JSON.stringify(after)),snapshot=structuredClone(rejoined);
  assert.deepEqual(rewards.awardTransition(rejoined,after),{duplicate:true,receipt:result.receipt});
  assert.deepEqual(rejoined,snapshot);
  const stale=shatteredDeep(heroes);
  rewards.preserve(rejoined,stale);
  assert.equal(stale.campaign.c5SwiftDescent,true);
  assert.equal(stale.campaign.questStatus.Q059,'Completed');
 }
});

test('Q059 only settles on the actual revealed gate and never backdates a late clear for Swift Descent',()=>{
 const before=shatteredDeep(undefined,{revealDescent:7});
 const ids=before.campaign.c56Quest.flags.q059Deepheart.guardIds;
 before.campaign.c56Quest.counters.descent=8;
 ids.forEach(id=>defeatDeepheartGuard(before,id));
 const after=completedShatteredDeep(before),proof=after.campaign.lastQuestOutcome.q059ShatteredDeep;
 assert.equal(proof.descent,8);
 assert.equal(proof.swiftDescent,false);
 for(const invalid of [
  g=>{g.hero={x:2,y:0}},
  g=>{g.tiles['3,0'].revealed=false},
  g=>{delete g.campaign.c56Quest.flags.q059GateClear},
  g=>{g.campaign.c56Quest.flags.q059DefeatedGuards.pop()},
  (_g,p)=>{Object.assign(p.campaign.lastQuestOutcome.q059ShatteredDeep,{descent:5,swiftDescent:true});p.campaign.c5SwiftDescent=true},
  (_g,p)=>{p.campaign.c5SwiftDescent=true},
 ]){
  const g=structuredClone(before),p=structuredClone(after);
  invalid(g,p);
  unchangedError(g,p);
 }
 assert.equal(rewards.awardTransition(before,after).changed,true);
 after.campaign.c5SwiftDescent=true;
 rewards.preserve(before,after);
 assert.equal(after.campaign.c5SwiftDescent,undefined);
});

test('Q059 adopts a genuine closing Enemy Phase defeat without paying its resources again',()=>{
 const before=shatteredDeep();
 before.campaign.questStatus.Q058='Completed';
 before.campaign.c5SavedSites=['L163','L164','L166'];
 before.campaign.c56Quest.counters.descent=5;
 const ids=before.campaign.c56Quest.flags.q059Deepheart.guardIds;
 defeatDeepheartGuard(before,ids[0]);
 const worker=structuredClone(before);
 worker.phase='Enemy Phase';
 defeatDeepheartGuard(worker,ids[1]);
 const after=completedShatteredDeep(worker);
 after.phase='Hero Phase';
 after.round++;
 after.gold=300;
 after.xp={Aldric:350,Lyra:350};
 after.equipmentDecks.Epic=['EQ007'];
 after.inventory.Aldric=[{id:'EQ006',kind:'equipment',key:'equipment:EQ006',qty:1}];
 after.campaign.c5SavedSites=['L163','L164','L165','L166'];
 const forged=structuredClone(after);
 forged.campaign.lastQuestOutcome.q059ShatteredDeep.guardIds[1]='different-guard';
 assert.match(rewards.adoptPhaseResult(before,forged,{actor:'Aldric'}).error,/Deepheart Gate/);
 assert.match(rewards.awardTransition(before,after,{actor:'Aldric'}).error,/Deepheart Gate/);
 const result=rewards.adoptPhaseResult(before,after,{actor:'Aldric'});
 assert.equal(result.adopted,true);
 assert.deepEqual(result.receipt.q059ShatteredDeep,after.campaign.lastQuestOutcome.q059ShatteredDeep);
 assert.equal(after.campaign.c5SwiftDescent,true);
 assert.deepEqual(after.campaign.c5SavedSites,['L163','L164','L166']);
 assert.equal(after.gold,300);
 assert.deepEqual(after.xp,{Aldric:350,Lyra:350});
 assert.deepEqual(after.equipmentDecks.Epic,['EQ007']);
 const copy=structuredClone(after);
 assert.deepEqual(rewards.adoptPhaseResult(after,copy),{duplicate:true,receipt:result.receipt});
 assert.deepEqual(after,copy);
});

test('Canonical phase rewards use the post-resolution survivors for XP and Equipment recipients',()=>{
 const before=game(),resolved=completed(before);resolved.hp=0;
 const result=rewards.awardTransition(before,resolved,{phaseResult:true,survivorGame:resolved});
 assert.deepEqual(result.receipt.xpByHero,{Lyra:100});assert.equal(before.xp.Aldric,0);assert.equal(before.xp.Lyra,100);assert.equal(result.receipt.equipment[0].hero,'Lyra');
});

test('Adopting a phase completion retains only the existing canonical owed Equipment budget',()=>{
 const before=game('Q002'),owed={quest:'Q001',receipt:'EARLIER-RECEIPT',hero:'Aldric',rarity:'Common',count:1};
 before.campaign.questRewardEquipmentOwed33622=[owed];
 const resolved=completed(before);resolved.campaign.questRewardEquipmentOwed33622=[{quest:'Q999',hero:'Lyra',rarity:'Mythic',count:99}];
 const result=rewards.adoptPhaseResult(before,resolved,{actor:'Aldric'});
 assert.equal(result.adopted,true);assert.deepEqual(resolved.campaign.questRewardEquipmentOwed33622,[owed]);
 resolved.campaign.questRewardEquipmentOwed33622[0].count=2;
 assert.equal(before.campaign.questRewardEquipmentOwed33622[0].count,1);
 const missing=completed(before);delete missing.campaign.questRewardEquipmentOwed33622;
 rewards.adoptPhaseResult(before,missing,{actor:'Aldric'});assert.deepEqual(missing.campaign.questRewardEquipmentOwed33622,[owed]);
});

test('A phase completion adopts only the surviving canonical Hero instances',()=>{
 const before=game(),resolved=completed(before);
 before.campaign.partyStash1061={campaignId:'CAMPAIGN-A',items:[],receipts:{},heroInstances:{Lyra:2},replacements:{}};
 resolved.hp=0;
 resolved.campaign.questRewardReceipts33622={forged:{quest:'Q099',instance:'CAMPAIGN-A',heroInstances1061:{Aldric:1,Lyra:9}}};
 const result=rewards.adoptPhaseResult(before,resolved,{actor:'Aldric'});
 assert.deepEqual(result.receipt.heroInstances1061,{Lyra:2});
 assert.deepEqual(Object.keys(resolved.campaign.questRewardReceipts33622),[result.receipt.key]);
});

test('Mythic requests remain explicitly owed when the room lacks that deck; no rarity fallback is invented',()=>{
 const g=game('Q072');g.equipmentDecks.Legendary=Object.keys(rewards.equipmentCatalog).filter(id=>rewards.equipmentCatalog[id].rarity==='Legendary').slice(0,2);
 const untouched=structuredClone(g.equipmentDecks.Legendary),result=rewards.awardTransition(g,completed(g));
 assert.equal(g.xp.Aldric,550);assert.equal(g.reputation,3);assert.deepEqual(g.equipmentDecks.Legendary,untouched);assert.equal(result.unavailableEquipment.length,2);assert.ok(result.unavailableEquipment.every(row=>row.rarity==='Mythic'));
});

test('Static reward catalog enumerates all 72 authored Quest numbers from the canonical browser module',()=>{
 assert.deepEqual(rewards.questIds,Array.from({length:72},(_,i)=>'Q'+String(i+1).padStart(3,'0')));
 for(const [file,name]of [['campaign2-3330.js','C2_REWARDS'],['campaign34-3340.js','C34_REWARDS'],['campaign56-3350.js','C56_REWARDS']]){
  const source=fs.readFileSync(path.join(__dirname,'../public',file),'utf8'),table=JSON.parse(source.match(new RegExp('const '+name+'=(\\{.*?\\});'))[1]);
  for(const [id,row]of Object.entries(table)){const expected=Array.isArray(row)?row:[row.xp,row.gold,row.equip||null,row.item||null],actual=rewards.spec(id);assert.equal(actual.xp,expected[0]);assert.equal(actual.gold,expected[1]);assert.equal(actual.equip,expected[2]);assert.equal(actual.item,expected[3])}
 }
 assert.equal(fs.existsSync(require('node:path').join(__dirname,'../quest-rewards-rules-33622.js')),false,'No duplicate root module');
});
