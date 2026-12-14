const test=require('node:test');
const assert=require('node:assert/strict');
const F=require('../public/first-visit-rules-v1061.js');
const S=require('../public/status-rules-33627.js');
const R=require('../public/party-resources-v1058.js');
const M=require('../public/mechanics-rules-33621.js');
const fresh=(id='L001')=>({round:1,phase:'Hero Phase',campaign:{currentQuest:'Q001',instanceId32537:'test',questStatus:{Q001:'Active'}},partyResourceEpoch1058:1,partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:8,maxHp:12,actions:3,conditions:[],heroDeck:[{name:'Deck 1'},{name:'Deck 2'}],heroHand:[{name:'Hand 1'}],heroDiscard:[],lyra:{x:0,y:0,hp:6,maxHp:8,conditions:[],actions:3},lyraDeck:[{name:'Lyra card'}],lyraHand:[],lyraDiscard:[],tiles:{'0,0':{id,visited:false,enemies:[]}},gold:25,adventureLog:[]});
const run=(g,action,args={},actor='Aldric')=>F.execute(g,actor,{feature:g.tiles['0,0'].id,action,...args},{turnHero:actor,random:()=>0.5,requireActive:true});

test('Forgotten Shrine Ancient Offering uses finite Loot, a co-located Hero card draw, or Blessed through the recipient’s next turn',()=>{
 const g=fresh('L011'),tile=g.tiles['0,0'],offering=F.afterEncounterReward('L011');
 Object.assign(tile,{name:'Forgotten Shrine',terrain:'Ruins',type:'Sacred Ruins',traits:['Outdoor','Sacred Site']});
 g.lootDeck=['LT129','LT105'];g.inventory={Aldric:[],Lyra:[]};
 g.conditions=['Frightened'];g.lyra.statusActivation33627={start:'round-one-Lyra'};
 assert.equal(F.entry(g,'0,0','Aldric'),true);
 assert.equal(F.offers(g,'Aldric',{turnHero:'Aldric'})[0].title,'A Quiet Vow');
 assert.ok(run(g,'choose',{option:0,target:'Aldric'}).resolved);
 assert.equal(S.has(g,'Frightened'),false);
 assert.deepEqual(offering.options(g,tile,'Aldric').map(({id,available})=>[id,available]),
  [['loot',true],['hero-card',true],['blessed',true]]);
 const stock=structuredClone(g);
 assert.deepEqual(offering.award(stock,stock.tiles['0,0'],'Aldric','loot',{random:()=>0}).itemIds,['LT105']);
 assert.deepEqual(stock.lootDeck,['LT129']);
 assert.equal(stock.actions,3);
 const cards=structuredClone(g),site=cards.tiles['0,0'];
 cards.lyra.x=1;
 assert.match(offering.award(cards,site,'Aldric','hero-card',{recipient:'Lyra'}).error,/living Hero at Forgotten Shrine/);
 cards.lyra.x=0;cards.lyraDeck=[];
 assert.match(offering.award(cards,site,'Aldric','hero-card',{recipient:'Lyra'}).error,/no card to draw/);
 cards.lyraDiscard=[{uid:'reshuffled-card'}];
 assert.deepEqual(offering.award(cards,site,'Aldric','hero-card',{recipient:'Lyra'}).heroCard,{hero:'Lyra',count:1});
 assert.deepEqual(cards.lyraHand,[{uid:'reshuffled-card'}]);assert.deepEqual(cards.heroHand,g.heroHand);
 assert.deepEqual(cards.lootDeck,g.lootDeck);
 assert.deepEqual(offering.award(g,tile,'Aldric','blessed',{recipient:'Lyra'}).blessed,{hero:'Lyra'});
 assert.ok(S.has(g.lyra,'Blessed'));assert.equal(S.has(g,'Blessed'),false);
 S.heroEnd(g,'Lyra',{token:'round-one-Lyra'});
 assert.ok(S.has(g.lyra,'Blessed'));
 S.heroStart(g,'Lyra',{token:'round-two-Lyra'});assert.ok(S.has(g.lyra,'Blessed'));
 S.heroEnd(g,'Lyra',{token:'round-two-Lyra'});assert.equal(S.has(g.lyra,'Blessed'),false);
});

test('Forgotten Runes charges one general Action atomically and keeps all three printed Portal choices',()=>{
 const g=fresh('L049'),tile=g.tiles['0,0'];
 g.campaign.currentQuest='Q003';
 Object.assign(tile,{name:'Ancient Portal',terrain:'Ruins',traits:['Outdoor','Ancient Structure']});
 g.lootDeck=['LT156'];g.inventory={Aldric:[],Lyra:[]};g.equipmentDecks={Common:['EQ001']};
 const firstVisit=F.afterEncounterReward('L049');
 assert.deepEqual(F.gateOptions(g,'Aldric'),[],'the older plain gate button cannot bypass the reward');
 assert.deepEqual(firstVisit.options(g,tile,'Aldric').map(option=>[option.id,option.available]),[['equipment',true],['loot',true],['gold',true]]);
 const outside=structuredClone(g);outside.lyra.x=1;
 assert.ok(firstVisit.award(outside,outside.tiles['0,0'],'Aldric','loot',{recipient:'Lyra'}).error);
 assert.deepEqual(outside.lootDeck,['LT156']);assert.equal(outside.actions,g.actions);
 for(const choice of ['loot','equipment','gold']){
  const trial=structuredClone(g),t=trial.tiles['0,0'];
  const result=firstVisit.award(trial,t,'Aldric',choice,{random:()=>0,recipient:'Aldric'});
  assert.equal(result.error,undefined);
  assert.equal(result.cost,1);assert.equal(trial.actions,g.actions-1);assert.equal(t.gatewayActivated1063,true);
  assert.ok(firstVisit.award(trial,t,'Aldric','gold').error);
  if(choice==='loot'){
   assert.deepEqual(result.itemIds,['LT156']);assert.deepEqual(trial.lootDeck,[]);
   assert.equal(trial.hp,g.hp+2);assert.equal(trial.gold,g.gold);
  }else if(choice==='equipment'){assert.deepEqual(trial.equipmentDecks.Common,[]);assert.deepEqual(result.itemIds,['EQ001']);}
  else{assert.equal(trial.gold,g.gold+75);assert.deepEqual(trial.lootDeck,['LT156']);}
 }
 g.attackOnlyActions=g.actions;
 const before=structuredClone(g);assert.ok(firstVisit.award(g,tile,'Aldric','gold').error);assert.deepEqual(g,before);
});

test('Q035 Portal Stabilizer saves six Actions of work and pays for one free trip between revealed portals',()=>{
 const g=fresh('L116');
 g.campaign={...g.campaign,currentQuest:'Q035',questStatus:{Q035:'Active'},professionMastery3280:{Enchanting:7}};
 g.gold=100;g.partyQuestItems=[];
 g.inventory={Aldric:[['LT063',2],['LT062',1],['LT069',2]].map(([id,qty])=>({kind:'loot',id,qty}))};
 Object.assign(g.tiles['0,0'],{name:'Heartshaft',revealed:true});
 g.tiles['4,0']={id:'L119',name:'Heartstone Gallery',revealed:false,enemies:[]};
 const use=(game,action,turnHero='Aldric')=>F.execute(game,'Aldric',
  {feature:'L049',action,destination:'4,0'},{turnHero});
 assert.ok(use(g,'portal-craft','Lyra').error);
 const first=use(g,'portal-craft');
 assert.deepEqual(first.portalCraft,{completed:false,spent:3,required:6,gold:0});
 assert.equal(g.actions,0);assert.equal(g.gold,100);assert.deepEqual(g.inventory.Aldric.map(item=>item.qty),[2,1,2]);
 const saved=structuredClone(g);saved.round++;saved.actions=3;
 const finished=use(saved,'portal-craft');
 assert.deepEqual(finished.portalCraft,{completed:true,spent:6,required:6,gold:90});
 assert.deepEqual(saved.inventory.Aldric,[]);assert.deepEqual(saved.partyQuestItems,[F.portalStabilizer]);
 assert.deepEqual(saved.lootDiscard,['LT063','LT063','LT062','LT069','LT069']);assert.equal(saved.gold,10);
 assert.ok(use(saved,'portal-stabilizer').error,'an unrevealed destination cannot spend the Stabilizer');
 assert.deepEqual(saved.partyQuestItems,[F.portalStabilizer]);
 saved.tiles['4,0'].revealed=true;
 const moved=use(saved,'portal-stabilizer');
 assert.deepEqual(moved.fvMove,{hero:'Aldric',from:'0,0',to:'4,0'});
 assert.equal(saved.tiles['0,0'].gatewayActivated1063,true);assert.deepEqual(saved.hero,{x:4,y:0});
 assert.equal(saved.actions,0);assert.deepEqual(saved.partyQuestItems,[]);
 assert.ok(use(saved,'portal-stabilizer').error);
 const stale={partyQuestItems:[F.portalStabilizer,'LT173']};F.preservePortalStabilizer(saved,stale);
 assert.deepEqual(stale.partyQuestItems,['LT173']);
 saved.actions=2;
 assert.ok(use(saved,'portal-activate').resolved);
 assert.equal(saved.tiles['4,0'].gatewayActivated1063,true);assert.equal(saved.actions,1);
 saved.hero={x:0,y:0};saved.actions=2;
 assert.deepEqual(use(saved,'portal-teleport').fvMove,{hero:'Aldric',from:'0,0',to:'4,0'});
 assert.equal(saved.actions,1);assert.deepEqual(saved.partyQuestItems,[]);
});
test('exact registry includes all 235 printed named features and labels unsupported entries',()=>{
 const a=F.audit();assert.equal(a.catalog,236);assert.equal(a.named,235);assert.equal(a.automated,235);assert.equal(a.referenceOnly.length,0);
 assert.equal(Object.values(F.catalog).filter(f=>f.timing==='arrival').length,142);
 assert.equal(Object.values(F.catalog).filter(f=>f.timing==='clear').length,93);
 assert.equal(Object.values(F.catalog).filter(f=>f.campaign).length,32);
});
test('arrival: enemies at original entry prevent consumption, qualifying arrival waits for encounter, then draws and discards exactly once',()=>{
 const g=fresh();g.tiles['0,0'].enemies=[{hp:2}];assert.equal(F.entry(g,'0,0','Aldric',{waiting:true}),false);
 g.tiles['0,0'].enemies=[];assert.equal(F.entry(g,'0,0','Aldric',{waiting:true}),true);
 assert.equal(F.offers(g,'Aldric').length,0);
 g.tiles['0,0'].enemies=[{hp:3}];assert.equal(F.finish(g,'0,0'),true);
 assert.equal(F.offers(g,'Aldric').length,1);
 assert.ok(run(g,'choose',{option:0,target:'Aldric'}).pending);
 assert.equal(g.heroHand.length,2);assert.equal(g.heroDeck.length,1);
 assert.ok(run(g,'pick',{indices:[1]}).resolved);
 assert.equal(g.heroHand.length,1);assert.equal(g.heroDiscard.length,1);
 assert.ok(run(g,'choose',{option:0,target:'Aldric'}).error);
 assert.equal(F.entry(g,'0,0','Aldric'),false);
});
test('Once Clear waits for clearance and does not open merely because enemies are defeated',()=>{
 const g=fresh('L003');g.tiles['0,0'].enemies=[{hp:2}];assert.equal(F.entry(g,'0,0','Aldric'),false);
 g.tiles['0,0'].enemies=[];assert.equal(F.offers(g,'Aldric').length,0);
 F.entry(g,'0,0','Aldric',{waiting:true});g.tiles['0,0'].enemies=[{hp:1}];F.finish(g,'0,0');assert.equal(F.offers(g,'Aldric').length,0);
 g.tiles['0,0'].enemies=[];assert.ok(F.offers(g,'Aldric')[0].options.some(x=>x.target==='Aldric'&&x.index===0));
 assert.ok(run(g,'choose',{option:0,target:'Aldric'}).resolved);assert.equal(g.hp,9);
 assert.equal(F.offers(g,'Lyra').length,0);
});
test('Forgotten Cache draws one eligible Loot card or uses the 25 Gold fallback, without rolling',()=>{
 for(const item of ['LT036',null]){
  const g=fresh('L005'),tile=g.tiles['0,0'];let draws=0;
  const reward=F.cacheReward(g,tile,'Lyra',{
   random:()=>assert.fail('Forgotten Cache does not roll'),
   drawLoot:(game,recipient,source)=>{assert.equal(game,g);assert.equal(recipient,'Lyra');assert.equal(source,tile);draws++;return item;}
  });
  assert.deepEqual(reward,{name:'Forgotten Cache',roll:null,lootId:item,gold:item?0:25});
  assert.equal(draws,1);assert.equal(g.gold,item?25:50);
 }
});
test('Miner’s Cache rolls once, with Loot only on 5–6 and 25 Gold even when its Loot runs out',()=>{
 for(const stock of ['LT036',null])for(const roll of [1,2,3,4,5,6]){
  const g=fresh('L018');let draws=0,rolls=0;
  const reward=F.cacheReward(g,g.tiles['0,0'],'Aldric',{
   random:()=>{rolls++;return (roll-0.5)/6;},drawLoot:()=>{draws++;return stock;}
  });
  assert.equal(reward.roll,roll);assert.equal(rolls,1);assert.equal(draws,roll>=5?1:0);
  assert.equal(reward.lootId,roll>=5?stock:null);assert.equal(g.gold,roll>=3?50:25);
 }
});
test('Loot the Camp waits for the cleared tile and transfers only available matched copies alongside 50 Gold',()=>{
 const g=fresh('L010'),tile=g.tiles['0,0'];
 Object.assign(tile,{name:'Goblin Encampment',terrain:'Forest',traits:['Outdoor','Goblin Camp']});
 const sealed={id:'LT073',qty:1,sealed:true},foreign='LT100',quest='LT119';
 g.lootDeck=[sealed,foreign,quest,'LT073','LT044'];
 g.inventory={Aldric:[]};
 const options={drawLoot:()=>assert.fail('The Goblin Encampment uses shared finite stock'),lootRandom:()=>0};
 tile.enemies=[{hp:1}];
 const blocked=structuredClone(g);
 assert.equal(F.cacheReward(g,tile,'Aldric',options),null);
 assert.deepEqual(g,blocked);
 tile.enemies=[];
 const before=structuredClone(g),rolls=[0,NaN];
 assert.equal(F.cacheReward(g,tile,'Aldric',{...options,lootRandom:()=>rolls.shift()}),null);
 assert.deepEqual(g,before);
 assert.deepEqual(F.cacheReward(g,tile,'Aldric',options),{name:'Loot the Camp',itemIds:['LT073','LT044'],gold:50});
 assert.equal(g.gold,before.gold+50);
 assert.deepEqual(g.lootDeck,[sealed,foreign,quest]);
 assert.deepEqual(g.inventory.Aldric.map(item=>item.id),['LT073','LT044']);

 const partial=fresh('L010'),partialTile=partial.tiles['0,0'];
 Object.assign(partialTile,tile);
 partial.lootDeck=[sealed,foreign,quest,'LT073'];
 assert.deepEqual(F.cacheReward(partial,partialTile,'Aldric',options),{name:'Loot the Camp',itemIds:['LT073'],gold:50});
 const empty=fresh('L010'),emptyTile=empty.tiles['0,0'];
 Object.assign(emptyTile,tile);
 empty.lootDeck=[sealed,'LT073'];
 empty.fixedLootDeck=true;
 assert.deepEqual(F.cacheReward(empty,emptyTile,'Aldric',options),{name:'Loot the Camp',itemIds:[],gold:50});
 assert.deepEqual(empty.lootDeck,[sealed,'LT073']);
});
test('receipt survives serialization; once per Quest; no retrofit for already visited legacy locations',()=>{
 const g=fresh();g.tiles['0,0'].visited=true;assert.equal(F.entry(g,'0,0','Aldric'),false);
 g.tiles['0,0'].visited=false;F.entry(g,'0,0','Aldric');run(g,'decline');
 const loaded=JSON.parse(JSON.stringify(g));assert.equal(F.entry(loaded,'0,0','Aldric'),false);
 const next=fresh();next.partyResourceEpoch1058=2;F.preserve(loaded,next);assert.ok(F.entry(next,'0,0','Aldric'));
});
test('reject another hero selecting arrival and out-of-range indices; no additional draw after retry',()=>{
 const g=fresh();F.entry(g,'0,0','Aldric');assert.ok(run(g,'choose',{option:0,target:'Lyra'},'Lyra').error);
 run(g,'choose',{option:0,target:'Aldric'});assert.ok(run(g,'pick',{indices:[20]}).error);assert.equal(g.heroHand.length,2);
 assert.ok(run(g,'pick',{indices:[0]}).resolved);assert.equal(g.heroHand.length,1);
});
test('Quest completion expires unresolved ordinary features',()=>{
 const g=fresh('L003');F.entry(g,'0,0','Aldric');g.campaign.questStatus.Q001='Completed';F.reconcile(g);
 assert.equal(F.rows(g).L003.stage,'expired');assert.equal(F.offers(g,'Aldric').length,0);
});
test('location-bound status source expires on departure',()=>{
 const g=fresh('L002');F.entry(g,'0,0','Aldric');assert.ok(run(g,'choose',{option:0,target:'Aldric'}).resolved);
 assert.ok(S.has(g,'Focused'));g.hero.x=1;F.reconcile(g);assert.equal(S.has(g,'Focused'),false);
});
test('paid Action reserve when not active, then execute on own turn only',()=>{
 const g=fresh('L060');F.entry(g,'0,0','Aldric');const args={feature:'L060',action:'choose',option:0,target:'Aldric'};
 assert.equal(F.execute(g,'Aldric',args,{turnHero:null,requireActive:true}).reserved,true);assert.equal(g.actions,3);assert.equal(g.gold,25);
 assert.ok(F.execute(g,'Aldric',{feature:'L060',action:'resume'},{turnHero:'Lyra',requireActive:true}).error);
 assert.ok(run(g,'resume').resolved);assert.equal(g.actions,2);assert.equal(g.gold,35);
});
test('room entry received before position update is not prematurely expired',()=>{
 const g=fresh();g.hero.x=1;assert.ok(F.entry(g,'0,0','Aldric',{roomEntry:true}));F.reconcile(g);assert.equal(F.rows(g).L001.stage,'ready');assert.equal(F.offers(g,'Aldric').length,0);g.hero.x=0;assert.equal(F.offers(g,'Aldric').length,1);
});

test('new First Visit: Low Ward paid draw and no duplicate',()=>{const g=fresh('L069');F.entry(g,'0,0','Aldric');assert.ok(run(g,'choose',{option:1,target:'Aldric'}).resolved);assert.equal(g.gold,20);assert.equal(g.heroHand.length,2);assert.ok(run(g,'choose',{option:1,target:'Aldric'}).error)});
test('new First Visit: Hidden expires when leaving',()=>{const g=fresh('L172');F.entry(g,'0,0','Aldric');assert.ok(run(g,'choose',{option:0,target:'Aldric'}).resolved);assert.ok(S.has(g,'Hidden'));g.hero.x=1;F.reconcile(g);assert.equal(S.has(g,'Hidden'),false)});
test('new First Visit: lighthouse paid cleanse and bottom selection',()=>{const g=fresh('L187');g.conditions=['Blinded'];F.entry(g,'0,0','Aldric');assert.equal(run(g,'choose',{option:0,target:'Aldric'}).pending.kind,'J');assert.equal(g.gold,20);assert.equal(S.has(g,'Blinded'),false);assert.ok(run(g,'pick',{indices:[1]}).resolved);assert.equal(g.heroDeck[0].name,'Deck 2')});

test('L142 can keep or bottom the top exploration cards without resolving them',()=>{const g=fresh('L142');g.pool=[{name:'A'},{name:'B'},{name:'C'}];F.entry(g,'0,0','Aldric');assert.equal(run(g,'choose',{option:0,target:'Aldric'}).pending.kind,'T');assert.ok(run(g,'pick',{indices:[1]}).resolved);assert.deepEqual(g.pool.map(c=>c.name),['C','A','B'])});
test('WE003 wound marker caps Health without damage, survives JSON and cannot reapply',()=>{const g=fresh();g.campaign.activeEvent='WE003';g.campaign.questStatus={Q007:'Completed',Q008:'Failed',Q009:'Failed'};assert.ok(S.woundPending(g));const next=fresh();next.campaign={currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'},downtime:false};next.hp=12;next.lyra.hp=8;assert.ok(S.woundSetup(g,next,'Q010'));assert.equal(next.hp,11);assert.equal(next.lyra.hp,7);assert.equal(S.maxHp(next,'Aldric'),11);const restored=JSON.parse(JSON.stringify(next));assert.equal(S.maxHp(restored,'Aldric'),11);S.remove(restored,'Bleeding');assert.equal(S.maxHp(restored,'Aldric'),11);restored.campaign.questStatus.Q010='Completed';assert.ok(S.woundReconcile(restored));assert.equal(restored.hp,11);assert.equal(S.maxHp(restored,'Aldric'),12);const retry=fresh();retry.campaign={currentQuest:'Q010',questStatus:{Q010:'Available'}};assert.equal(S.woundSetup(restored,retry,'Q010'),false);assert.equal(S.woundActive(retry,'Aldric'),false)});
test('two completed WE003 quests do not queue wound',()=>{const g=fresh();g.campaign.activeEvent='WE003';g.campaign.questStatus={Q007:'Completed',Q009:'Completed'};assert.equal(S.woundPending(g),false)});

test('Wound token survives Rest and ordinary recovery cannot exceed cap',()=>{const before=fresh();before.campaign={currentQuest:'Q009',activeEvent:'WE003',questStatus:{Q007:'Completed'}};S.woundPending(before);const g=fresh();g.campaign={currentQuest:'Q010',questStatus:{Q010:'Available'}};g.hp=10;S.woundSetup(before,g,'Q010');const result=M.action(g,'Aldric','REST');assert.equal(result.heal,1);assert.equal(g.hp,11);assert.ok(S.woundActive(g,'Aldric'))});

test('L013 transfers one actual Common consumable across an open connection and respects stack limits',()=>{const g=fresh('L013');g.tiles['0,0'].edges={E:1};g.tiles['1,0']={id:'L003',edges:{W:1},enemies:[]};g.lyra.x=1;g.inventory={Aldric:[{kind:'loot',id:'LT004',key:'loot:LT004',qty:2}],Lyra:[]};F.entry(g,'0,0','Aldric');assert.equal(run(g,'choose',{option:0,target:'Aldric'}).pending.kind,'A');assert.ok(run(g,'pick',{indices:[0]}).resolved);assert.equal(g.inventory.Aldric[0].qty,1);assert.equal(g.inventory.Lyra[0].qty,1)});
test('L095 takes an exact Ore copy only from an eligible Loot deck',()=>{const g=fresh('L095');g.lootDeck=['LT004','LT031'];g.inventory={Aldric:[]};F.entry(g,'0,0','Aldric');assert.ok(run(g,'choose',{option:0,target:'Aldric'}).resolved);assert.deepEqual(g.lootDeck,['LT004']);assert.equal(g.inventory.Aldric[0].id,'LT031');assert.equal(g.actions,2)});
test('L209 name prediction does not reveal deck order and wrong prediction bottoms top',()=>{const g=fresh('L209');F.entry(g,'0,0','Aldric');const p=run(g,'choose',{option:0,target:'Aldric'}).pending;assert.equal(p.kind,'W');assert.ok(run(g,'pick',{indices:[p.options.indexOf('Deck 2')]}).resolved);assert.equal(g.heroDeck[0].name,'Deck 2');assert.ok(S.has(g,'Dazed'))});
test('L072 inspection unavailable when Search limit reached, without spending',()=>{const g=fresh('L072');g.searchDeck=[{name:'S1'},{name:'S2'}];g.tiles['0,0'].searchLimit=1;g.tiles['0,0'].searchCount=1;F.entry(g,'0,0','Aldric');assert.equal(F.offers(g,'Aldric')[0].options.length,0);assert.equal(g.actions,3)});

function campaignVisit(id,h='Aldric'){const g=fresh(id);g.campaign.downtime=true;g.campaign.currentQuest='Q013';g.campaign.questStatus={Q013:'Completed'};g.lootDeck=['LT004','LT012','LT005','LT006'];g.equipmentDecks={Common:['EQ081']};g.inventory={Aldric:[],Lyra:[]};F.entry(g,'0,0',h);return g}
test('campaign first visit receipt survives Quest transition and prevents duplicate treasury award',()=>{const g=campaignVisit('L051');assert.equal(run(g,'choose',{option:0,target:'Aldric'}).pending.kind,'k');assert.ok(run(g,'pick',{indices:[0]}).resolved);assert.equal(g.gold,35);assert.ok(F.campaignUsed(g,'L051'));const next=campaignVisit('L051');next.partyResourceEpoch1058=2;F.preserve(g,next);assert.equal(F.entry(next,'0,0','Aldric'),false)});
test('merchant offer transfers finite copies, refuses stack overflow and retains campaign opportunity',()=>{const g=campaignVisit('L067');g.inventory.Aldric=[{key:'loot:LT004',kind:'loot',id:'LT004',qty:4}];assert.ok(!F.offers(g,'Aldric').some(o=>o.options?.some(x=>x.target==='Aldric')));g.inventory.Aldric=[];const out=run(g,'choose',{option:0,target:'Aldric'});assert.equal(out.pending.kind,'k');assert.ok(run(g,'pick',{indices:[0]}).resolved);assert.equal(g.inventory.Aldric[0].id,'LT004');assert.ok(!g.lootDeck.includes('LT004'));assert.ok(F.campaignUsed(g,'L067'))});
test('next Quest boon is accepted once, then resolved at setup, not at acceptance',()=>{const g=campaignVisit('L126');g.campaign.currentQuest='Q037';assert.ok(run(g,'choose',{option:0,target:'Aldric'}).pending);assert.ok(run(g,'pick',{indices:[0]}).resolved);assert.equal(g.gold,20);assert.equal(g.heroHand.length,1);const next=fresh();next.campaign.currentQuest='Q038';next.partyResourceEpoch1058=2;F.setupDeferred(g,next,{random:()=>0});assert.equal(next.heroHand.length,2);assert.equal(next.firstVisitCampaign1063.deferred.L126.state,'consumed');const retry=fresh();retry.campaign.currentQuest='Q039';retry.partyResourceEpoch1058=3;F.setupDeferred(next,retry);assert.equal(retry.heroHand.length,1)});

test('L029 waits for the paid gate and grants Protected only afterwards',()=>{const g=fresh('L029');F.entry(g,'0,0','Aldric');assert.equal(F.offers(g,'Aldric').length,0);assert.equal(F.gateOptions(g,'Aldric',{turnHero:'Aldric',requireActive:true})[0].id,'L029');assert.ok(run(g,'gate').resolved);assert.equal(g.actions,2);assert.ok(run(g,'choose',{option:0,target:'Aldric'}).resolved);assert.ok(S.has(g,'Protected'))});
test('L049 requires activation before Hero deck inspection',()=>{const g=fresh('L049');F.entry(g,'0,0','Aldric');assert.equal(F.offers(g,'Aldric').length,0);assert.ok(run(g,'gate').resolved);assert.equal(run(g,'choose',{option:0,target:'Aldric'}).pending.kind,'I')});
test('L010 consumes real potion with no base Action and discards it',()=>{const g=fresh('L010');g.inventory={Aldric:[{key:'loot:LT001',kind:'loot',id:'LT001',qty:1}]};F.entry(g,'0,0','Aldric');assert.equal(run(g,'choose',{option:0,target:'Aldric'}).pending.kind,'i');assert.ok(run(g,'pick',{indices:[0]}).resolved);assert.equal(g.hp,10);assert.equal(g.actions,3);assert.deepEqual(g.lootDiscard,['LT001']);assert.equal(g.inventory.Aldric.length,0)});
test('L035 repairs one carried Common Broken Equipment without refreshing anything',()=>{const g=fresh('L035');g.inventory={Aldric:[{key:'equipment:EQ001',kind:'equipment',id:'EQ001',qty:1,broken:true}]};F.entry(g,'0,0','Aldric');assert.ok(run(g,'choose',{option:0,target:'Aldric'}).pending);assert.ok(run(g,'pick',{indices:[0]}).resolved);assert.equal(g.inventory.Aldric[0].broken,undefined);assert.equal(g.heroHand.length,0);assert.equal(g.heroDiscard.length,1)});
test('L052 moves only to a revealed Road using no base Action',()=>{const g=fresh('L052');g.tiles['0,0'].edges={E:1};g.tiles['1,0']={id:'L001',terrain:'Road',edges:{W:1},enemies:[]};F.entry(g,'0,0','Aldric');assert.ok(run(g,'choose',{option:0,target:'Aldric'}).pending);assert.equal(run(g,'pick',{indices:[0]}).fvMove.to,'1,0');assert.equal(g.hero.x,1);assert.equal(g.actions,3)});
test('L207 excludes unvisited destination',()=>{const g=fresh('L207');g.tiles['0,0'].edges={E:1};g.tiles['1,0']={id:'L003',terrain:'Road',edges:{W:1},enemies:[],visited:false};F.entry(g,'0,0','Aldric');assert.equal(F.offers(g,'Aldric')[0].options.length,0);g.tiles['1,0'].visited=true;assert.ok(F.offers(g,'Aldric')[0].options.some(o=>o.target==='Aldric'&&o.index===0));assert.ok(F.offers(g,'Aldric')[0].options.some(o=>o.target==='Lyra'&&o.index===0))});
test('L226 cannot spend explicitly Equipment-granted Status',()=>{const g=fresh('L226');g.conditions=['Focused','Inspired'];g.statusDurations33628={Focused:{sources:[{source:'equipment:EQ001'}]},Inspired:{sources:[{source:'Hero Card'}]}};F.entry(g,'0,0','Aldric');const r=run(g,'choose',{option:0,target:'Aldric'});assert.deepEqual(r.pending.options,['Remove Inspired; draw 1 Hero card']);assert.ok(run(g,'pick',{indices:[0]}).resolved);assert.ok(S.has(g,'Focused'));assert.ok(!S.has(g,'Inspired'))});

test('Ancient Dragon Hoard preserves its three original choices and keeps both fragments exclusive to the exact option',()=>{
 const R=require('../public/first-visit-rules-v1061.js'),hoard=R.afterEncounterReward('L050');
 function game(){
  return {campaign:{currentQuest:'Q034'},partyHeroes:['Rowan','Aldric'],activeHero:'Rowan',round:1,phase:'Hero Phase',
   tiles:{'1,0':{id:'L050',name:"Dragon's Perch",terrain:'Mountain',type:'Mountain Peak',traits:['Outdoor','Mountain Peak'],enemies:[]}},
   hero:{x:0,y:0},hp:10,heroRuntimeStates:{Rowan:{hp:9,maxHp:9,actions:2,x:1,y:0}},
   gold:0,inventory:{Rowan:[]},lootDeck:['LT001','LT002','LT191','LT191','LT153'],
   equipmentDecks:{Common:['EQ001'],Legendary:['EQ094'],'Legendary Artifact':['EQ020']}};
 }
 const take=(g,choice)=>hoard.award(g,g.tiles['1,0'],'Rowan',choice,{random:()=>0.9});
 const g=game();
 assert.deepEqual(hoard.options(g,g.tiles['1,0'],'Rowan').map(row=>[row.id,row.available]),[
  ['equipment',true],['loot',true],['gold',true],['dragon-scale',true],
 ]);
 assert.deepEqual(take(g,'dragon-scale'),{name:'Ancient Dragon Hoard',choice:'dragon-scale',itemIds:['LT191','LT191']});
 assert.deepEqual(g.inventory.Rowan,[{key:'loot:LT191',kind:'loot',id:'LT191',qty:2}]);
 assert.deepEqual(g.lootDeck,['LT001','LT002','LT153']);
 assert.equal(g.gold,0);
 assert.equal(g.heroRuntimeStates.Rowan.actions,2);
 assert.ok(take(g,'dragon-scale').error);

 const ordinary=game();
 assert.deepEqual(take(ordinary,'loot').itemIds.sort(),['LT001','LT002']);
 assert.deepEqual(ordinary.lootDeck,['LT191','LT191','LT153']);
 const equipment=game();
 assert.deepEqual(take(equipment,'equipment').itemIds,['EQ094']);
 assert.deepEqual(take(equipment,'equipment').itemIds,['EQ001']);
 assert.deepEqual(equipment.equipmentDecks['Legendary Artifact'],['EQ020']);
 const gold=game();
 assert.deepEqual(take(gold,'gold'),{name:'Ancient Dragon Hoard',choice:'gold',gold:100,itemIds:[]});
 assert.equal(gold.gold,100);
 assert.deepEqual(gold.lootDeck,game().lootDeck);
 const sealed=game();
 sealed.lootDeck=['LT191',{id:'LT191',qty:1,sealed:true}];
 const before=structuredClone(sealed);
 assert.ok(take(sealed,'dragon-scale').error);
 assert.deepEqual(sealed,before);
 sealed.tiles['1,0'].enemies.push({hp:1});
 assert.equal(hoard.options(sealed,sealed.tiles['1,0'],'Rowan').length,0);
});


test('Forgotten Relics keeps all six outcomes in their printed bands and draws only finite eligible stock',()=>{
 const battlefield=require('../public/first-visit-rules-v1061.js');
 const tile={id:'L039',name:'Old Battlefield',terrain:'Plains',type:'Battlefield',traits:['Outdoor','Battlefield'],enemies:[]};
 for(let roll=1;roll<=6;roll++){
  const sealed={id:'LT142',qty:1,sealed:true};
  const game={phase:'Hero Phase',partyHeroes:['Aldric'],hp:8,gold:10,inventory:{Aldric:[]},
   lootDeck:['LT041','LT142',sealed],equipmentDecks:{Rare:['EQ024'],'Legendary Artifact':['EQ001']}};
  const reward=battlefield.cacheReward(game,tile,'Aldric',{random:()=>(roll-1)/6,lootRandom:()=>0});
  const expected=roll<=2?{kind:'gold',gold:25,itemIds:[]}:
   roll<=4?{kind:'loot',itemIds:['LT142'],recipient:'Aldric'}:{kind:'equipment',itemIds:['EQ024'],recipient:'Aldric'};
  assert.deepEqual(reward,{name:'Forgotten Relics',roll,...expected});
  assert.match(battlefield.cacheRewardLog(reward),new RegExp('rolled '+roll));
  assert.equal(game.gold,roll<=2?35:10);
  assert.deepEqual(game.lootDeck,roll===3||roll===4?['LT041',sealed]:['LT041','LT142',sealed]);
  assert.deepEqual(game.equipmentDecks,{Rare:roll>=5?[]:['EQ024'],'Legendary Artifact':['EQ001']});
 }
 const empty={phase:'Hero Phase',partyHeroes:['Aldric'],hp:8,gold:10,inventory:{Aldric:[]},
  lootDeck:['LT041',{id:'LT142',qty:1,sealed:true}],equipmentDecks:{'Legendary Artifact':['EQ001']}};
 for(const [roll,kind] of [[3,'loot'],[5,'equipment']]){
  assert.deepEqual(battlefield.cacheReward(empty,tile,'Aldric',{random:()=>(roll-1)/6}),{name:'Forgotten Relics',roll,kind,itemIds:[]});
 }
 assert.equal(empty.gold,10);
 assert.deepEqual(empty.inventory.Aldric,[]);
 assert.equal(battlefield.cacheReward({...empty,phase:'Defeat'},tile,'Aldric',{random:()=>0}),null);
});

test('LT095 Q011 defeat transfers only a live ordinary High Shaman’s available shared Core',()=>{
 const W=require('../public/enemy-world-v1074.js'),id='LT095';
 const setup=()=>{
  const game=fresh('L021');
  Object.assign(game.campaign,{currentQuest:'Q011',activeEvent:'WE004'});
  game.lootDeck=['LT100',id];game.lootDiscard=[];game.inventory={Aldric:[],Lyra:[]};
  const boss={roomEnemyId3301:'test-shaman',workbookId:'E019',name:'Goblin High Shaman',hp:1,max:12,armor:1,conditions:[]};
  game.tiles['0,0'].enemies.push(boss);
  return {game,boss};
 };
 const strike=({game,boss},amount=1)=>W.damageEnemy(game,boss,amount,
  {attackerId:'Aldric',attackerKind:'hero',isAttack:true,eventId:'high-shaman',damageType:'Physical'});
 const ordinary=setup();
 assert.equal(strike(ordinary,0).defeated,false);
 assert.equal(ordinary.game.q011ShamanCore1061,undefined);
 assert.equal(strike(ordinary).defeated,true);
 assert.deepEqual(ordinary.game.inventory.Aldric,[{key:'loot:'+id,kind:'loot',id,qty:1}]);
 assert.deepEqual(ordinary.game.lootDeck,['LT100']);
 assert.equal(strike(ordinary).defeated,false);
 for(const scenario of ['Q012','ordinary Shaman','summoned','encounter','already held','discarded','sealed','duplicate','purified']){
  const fixture=setup(),{game,boss}=fixture;
  if(scenario==='Q012')game.campaign.currentQuest='Q012';
  if(scenario==='ordinary Shaman')Object.assign(boss,{name:'Goblin Shaman',workbookId:'E005'});
  if(scenario==='summoned')boss.summoned1074=true;
  if(scenario==='encounter')boss.encounterToken='independent-battle';
  if(scenario==='already held'){
   game.inventory.Lyra.push({key:'loot:'+id,kind:'loot',id,qty:1});
   game.lootDeck.pop();
  }
  if(scenario==='discarded'){game.lootDeck.pop();game.lootDiscard.push(id);}
  if(scenario==='sealed')game.lootDeck[1]={id,qty:1,sealed:true};
  if(scenario==='duplicate')game.lootDeck.push(id);
  if(scenario==='purified')game.campaign.q006RitualPurification1061={
   locationId:'L024',hero:'Lyra',tileKey:'1,0',round:2,action:'disrupt-ritual',corePurified:true,
  };
  const {lootDeck,lootDiscard,inventory}=structuredClone(game);
  assert.equal(strike(fixture).defeated,true,scenario);
  assert.equal(game.q011ShamanCore1061,undefined,scenario);
  assert.deepEqual({lootDeck:game.lootDeck,lootDiscard:game.lootDiscard,inventory:game.inventory},
   {lootDeck,lootDiscard,inventory},scenario);
 }
});

test('L024 Desecrated Altar offers each printed outcome after its Encounter and cleared Ritual Tokens',()=>{
 const firstVisit=require('../public/first-visit-rules-v1061.js');
 const cache=require('../server/first-visit-cache-1061.js');
 const recipe=require('../public/downtime-rules-33622.js');
 const pending={kind:'encounter',source:'First Visit',hero:'Aldric',firstVisitTileKey:'0,0',encounterSerial33621:2,card:{id:'EN030'}};
 const sealedFetish={id:'LT092',qty:1,sealed:true};
 const stock=['LT095','LT092','LT068',sealedFetish];
 const game={partyHeroes:['Aldric','Lyra'],phase:'Hero Phase',round:2,actions:2,hp:12,hero:{x:0,y:0},lyra:{x:1,y:0,hp:8,conditions:['Burning','Guarded']},
  campaign:{instanceId32537:'ritual-circle',activeEvent:'WE002',currentQuest:'Q006',professionMastery3280:{Blacksmithing:10,Enchanting:10}},
  lootDeck:stock,equipmentDecks:{Common:['EQ001']},inventory:{Aldric:[],Lyra:[]},
  tiles:{'0,0':{id:'L024',name:'Ritual Circle',terrain:'Ruins',revealed:true,visited:true,enemies:[],ritualTokens:1}}};
 const claim=(g,option,hero='Aldric',roll=0)=>cache.chooseReward(g,hero,{feature:'L024',action:'altar',option,encounterSerial33621:2},
  {random:()=>roll});
 assert.equal(recipe.gatherPool(game,'Blacksmithing').includes('LT095'),false);
 assert.equal(recipe.gatherPool(game,'Enchanting').includes('LT095'),false);
 assert.equal(recipe.gatherPool(game,'Enchanting').includes('LT092'),false);
 assert.match(claim(game,'loot').error,/Resolve the Ritual Circle First Visit Encounter/);
 cache.bind(game,pending,[],{random:()=>0});
 assert.match(claim(game,'loot').error,/Remove all Ritual Tokens/);
 assert.deepEqual(game.lootDeck,stock);
 game.tiles['0,0'].ritualTokens=0;
 assert.match(claim(game,'loot','Lyra').error,/unclaimed Desecrated Altar reward/);
 const equipment=structuredClone(game),cleansing=structuredClone(game),fetish=structuredClone(game),empty=structuredClone(game);
 assert.deepEqual(claim(game,'loot').reward.itemIds,['LT095']);
 assert.deepEqual(game.lootDeck,['LT092','LT068',sealedFetish]);assert.equal(game.inventory.Aldric[0].id,'LT095');
 assert.equal(game.actions,2);assert.ok(claim(game,'loot').error);
 assert.deepEqual(claim(fetish,'loot','Aldric',0.9).reward.itemIds,['LT092']);
 assert.deepEqual(fetish.lootDeck,['LT095','LT068',sealedFetish]);
 assert.deepEqual(fetish.inventory.Aldric,[{id:'LT092',kind:'loot',key:'loot:LT092',qty:1}]);
 empty.lootDeck=['LT068',sealedFetish];
 assert.match(claim(empty,'loot').error,/No source-matched Loot card remains/);
 assert.deepEqual(claim(equipment,'equipment').reward.itemIds,['EQ001']);
 assert.deepEqual(equipment.lootDeck,stock);
 assert.ok(claim(cleansing,'cleanse:Lyra:Guarded').error);
 assert.deepEqual(claim(cleansing,'cleanse:Lyra:Burning').reward.cleanse,{hero:'Lyra',condition:'Burning'});
 assert.deepEqual(cleansing.lyra.conditions,['Guarded']);
 assert.deepEqual(cleansing.lootDeck,stock);
});

test('L024 Dark Ritual counts living co-located Spellcasters once per round and respects Q006’s actual Raider supply',()=>{
 const game=fresh('L024'),tile=game.tiles['0,0'];
 game.campaign.currentQuest='Q006';tile.revealed=true;
 const other=game.tiles['1,0']={id:'L001',revealed:true,enemies:[{enemyId:'E019',hp:18}]};
 tile.enemies=[{enemyId:'E005',hp:5},{enemyId:'E017',hp:8},{enemyId:'E001',hp:6}];
 assert.deepEqual(F.ritualRoundEnd(game,1),[{tileKey:'0,0',tokens:1,spawned:false}]);
 assert.deepEqual(F.ritualRoundEnd(game,1),[]);
 assert.equal(F.ritualSearchBlocked(tile),true);
 assert.deepEqual(F.ritualRoundEnd(game,2),[{tileKey:'0,0',tokens:2,spawned:false}]);
 assert.deepEqual(F.ritualRoundEnd(game,3),[{tileKey:'0,0',tokens:0,spawned:true}]);
 assert.equal(tile.enemies.filter(enemy=>enemy.enemyId==='E001').length,2);
 assert.equal(F.ritualSearchBlocked(tile),false);
 assert.equal(F.ritualRoundEnd(game,4)[0].tokens,1);
 tile.enemies[0].hp=0;tile.enemies[1].hp=0;
 assert.deepEqual(F.ritualRoundEnd(game,5),[],'the living High Shaman is at another Location');
 tile.enemies[0].hp=5;tile.ritualTokens=2;
 other.enemies.push({enemyId:'E001',hp:6},{enemyId:'E001',hp:6});
 assert.deepEqual(F.ritualRoundEnd(game,6),[{tileKey:'0,0',tokens:0,spawned:false}]);
 other.enemies[1].hp=0;tile.ritualTokens=2;
 assert.deepEqual(F.ritualRoundEnd(game,7),[{tileKey:'0,0',tokens:0,spawned:true}]);
});

test('L024 pays exactly one general Action for Disrupt Ritual and one optional revealing-Hero token removal',()=>{
 const game=fresh('L024'),tile=game.tiles['0,0'];game.campaign.currentQuest='Q006';tile.revealed=true;tile.ritualTokens=2;
 assert.equal(F.ritualReveal(game,'0,0','Lyra'),true);
 assert.match(run(game,'unstable-magic',{tileKey:'0,0',remove:true}).error,/revealing Hero/);
 assert.deepEqual(run(game,'unstable-magic',{tileKey:'0,0',remove:true},'Lyra'),{resolved:true,ritualTokens:1});
 assert.match(run(game,'unstable-magic',{tileKey:'0,0',remove:true},'Lyra').error,/revealing Hero/);
 assert.equal(game.lyra.actions,3);
 game.attackOnlyActions=3;
 assert.match(run(game,'disrupt-ritual').error,/1 general Action/);
 assert.equal(tile.ritualTokens,1);
 assert.equal(game.actions,3);
 game.attackOnlyActions=0;tile.enemies=[{enemyId:'E005',hp:5}];
 assert.deepEqual(run(game,'disrupt-ritual'),{resolved:true,cost:1,ritualTokens:0});
 assert.equal(game.actions,2);
 assert.equal(F.ritualSearchBlocked(tile),false);
 assert.match(run(game,'disrupt-ritual').error,/with a Ritual Token/);
 const stale=structuredClone(game);stale.tiles['0,0'].ritualTokens=2;
 F.preserveRitualCircle(game,stale);
 assert.equal(F.ritualTokens(stale.tiles['0,0']),0,'a stale snapshot cannot restore spent tokens');
 stale.tiles['0,0'].ritualTokens=2;
 F.preserveRitualCircle(game,stale,{freshAttempt:true});
 assert.equal(Object.hasOwn(stale.tiles['0,0'],'ritualTokens'),false);
});


for(const action of ['disrupt-ritual','unstable-magic'])test(`CR156 unlocks immediately when ${action} clears the sole remaining Q006 Ritual Token`,()=>{
 const game=fresh('L024'),tile=game.tiles['0,0'];
 Object.assign(game.campaign,{currentQuest:'Q006',questStatus:{Q006:'Available'}});
 Object.assign(tile,{ritualTokens:1,revealed:true});
 if(action==='unstable-magic'){
  assert.equal(F.ritualReveal(game,'0,0','Lyra'),true);
  assert.match(run(game,action,{tileKey:'0,0',remove:true}).error,/revealing Hero/);
 }
 const hero=action==='unstable-magic'?'Lyra':'Aldric';
 const result=run(game,action,{tileKey:'0,0',remove:true},hero);
 assert.equal(result.ritualTokens,0);
 const receipt={locationId:'L024',tileKey:'0,0',hero,round:game.round,action};
 assert.deepEqual(F.q006RitualPurification(game),receipt);
 assert.equal(game.campaign.questStatus.Q006,'Available');
 assert.equal(game.actions,action==='disrupt-ritual'?2:3);
 assert.equal(game.lyra.actions,3);
 const next=structuredClone(game);
 next.campaign.currentQuest='Q010';
 delete next.campaign[F.q006PurificationField];
 next.tiles={'0,0':{id:'L000',enemies:[]}};
 F.preserveRitualCircle(game,next,{freshAttempt:true});
 assert.deepEqual(F.q006RitualPurification(next),receipt);
 next.campaign.instanceId32537='different-campaign';
 F.preserveRitualCircle(game,next,{freshAttempt:true});
 assert.equal(F.q006RitualPurification(next),null);
});

test('CR156 ignores an empty or partial Circle, other Quests, and automatic Dark Ritual token consumption',()=>{
 const game=fresh('L024'),tile=game.tiles['0,0'];
 Object.assign(game.campaign,{currentQuest:'Q006',questStatus:{Q006:'Available'}});
 Object.assign(tile,{ritualTokens:0,revealed:true});
 assert.match(run(game,'disrupt-ritual').error,/with a Ritual Token/);
 const forged=structuredClone(game);
 forged.campaign[F.q006PurificationField]={locationId:'L024',tileKey:'0,0',hero:'Aldric',round:1,action:'disrupt-ritual'};
 F.preserveRitualCircle(game,forged);
 assert.equal(F.q006RitualPurification(forged),null);
 tile.ritualTokens=2;
 assert.equal(run(game,'disrupt-ritual').ritualTokens,1);
 assert.equal(F.q006RitualPurification(game),null);
 tile.ritualTokens=2;
 tile.enemies=[{enemyId:'E005',hp:5}];
 assert.equal(F.ritualRoundEnd(game,game.round)[0].tokens,0);
 assert.equal(F.q006RitualPurification(game),null);
 game.campaign.currentQuest='Q011';
 tile.ritualTokens=1;
 assert.equal(run(game,'disrupt-ritual').ritualTokens,0);
 assert.equal(F.q006RitualPurification(game),null);
 game.campaign.currentQuest='Q006';
 tile.ritualTokens=1;
 assert.equal(F.ritualReveal(game,'0,0','Aldric'),true);
 assert.equal(run(game,'unstable-magic',{tileKey:'0,0',remove:false}).ritualTokens,1);
 assert.equal(F.q006RitualPurification(game),null);
});

function hostedEncounterDraw({deck,discard}){
 const fs=require('node:fs'),vm=require('node:vm');
 const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 const start=html.indexOf(' const encounterBefore=window.startEncounter;');
 const end=html.indexOf(' const resolveEncBefore=window.resolveEnc;',start);
 assert.ok(start>=0&&end>start);
 const events=[],scope={
  g:{tiles:{'1,0':{id:'L103',terrain:'Ancient',traits:['Deep Road']}},encDeck:deck,encDiscard:discard},
  pEnc:null,encounterDraw33026:null,mpRole:'Aldric',mpRoom:'FIRST-VISIT-ORDER',connected:true,
  startEncounter(source){events.push(`solo:${source}`)},
  remote:()=>scope.connected,controlledHero:()=>scope.mpRole,isPartyHero:hero=>['Aldric','Lyra'].includes(hero),
  clone:structuredClone,key:(x,y)=>`${x},${y}`,diag(){},render(){},log(){},
  queueMicrotask,sendCommand:(op,payload)=>{events.push({op,source:payload.source,origin:payload.origin});return Promise.resolve({})},
  ascMerchantTerrainRules33627:require('../public/merchant-terrain-rules-33627.js'),
  ascHeroLedger33621:{flush(reason){assert.equal(reason,'first-visit-entry');events.push('HERO_COMMAND')}},
  clearOwnedUiIfServerCleared(){},restorePendingUi(){},
 };
 scope.window=scope;
 vm.runInNewContext(html.slice(start,end),scope);
 return {scope,events};
}

for(const recycle of [false,true])test(`hosted First Visit sends the finished Hero Move before Fractured Causeway ${recycle?'from the discard':'from the deck'}`,async()=>{
 const causeway={id:'EN052'},spring={id:'EN064'};
 const {scope,events}=hostedEncounterDraw({deck:recycle?[spring]:[causeway],discard:recycle?[causeway]:[]});
 scope.startEncounter('First Visit',{x:1,y:0,hero:'Aldric'});
 assert.deepEqual(events,[]);
 assert.equal(scope.pEnc.roomWaiting3305,true);
 events.push('MOVE_WRAPPER_FINISHED');
 await Promise.resolve();
 assert.deepEqual(events,['MOVE_WRAPPER_FINISHED','HERO_COMMAND',{op:'ENCOUNTER_DRAW',source:'First Visit',
  origin:{x:1,y:0,hero:'Aldric',firstVisitTileKey:'1,0'}}]);
});

test('a queued First Visit discards a stale room request and leaves non-owner, Search, and solo ordering intact',async()=>{
 const {scope,events}=hostedEncounterDraw({deck:[{id:'EN056'}],discard:[]});
 scope.startEncounter('First Visit',{x:1,y:0,hero:'Lyra'});
 assert.deepEqual(events,[]);
 scope.startEncounter('First Visit',{x:1,y:0,hero:'Aldric'});
 scope.mpRoom='OTHER-ROOM';
 await Promise.resolve();
 assert.deepEqual(events,[]);
 assert.equal(scope.pEnc,null);
 scope.startEncounter('Search Card',{x:1,y:0,hero:'Aldric'});
 assert.deepEqual(events,[{op:'ENCOUNTER_DRAW',source:'Search Card',origin:{x:1,y:0,hero:'Aldric'}}]);
 scope.connected=false;
 scope.startEncounter('First Visit',{x:1,y:0,hero:'Aldric'});
 assert.equal(events.at(-1),'solo:First Visit');
});

test('L043 keeps the Lost Traveler roll and the owner’s optional Arrival separate through linked combat',()=>{
 const cache=require('../server/first-visit-cache-1061.js');
 const pending={kind:'encounter',source:'First Visit',hero:'Lyra',firstVisitTileKey:'0,0',encounterSerial33621:2,card:{id:'EN030'}};
 const claim=(game,option,hero='Lyra')=>cache.chooseReward(game,hero,{feature:'L043',action:'lost-traveler',option,encounterSerial33621:2},
  {random:()=>0});
 const make=()=>{
  const game=fresh('L043');
  Object.assign(game.campaign,{currentQuest:'Q005',questStatus:{Q005:'Available'}});
  Object.assign(game.tiles['0,0'],{name:'Foggy Meadow',terrain:'Meadow',type:'Wilderness',revealed:true,enc:true,
   traits:['Outdoor','Meadow','Fog','Low Visibility'],resources:['Herbs']});
  game.lyraHand=[{uid:'chosen-hand',name:'Held card'}];
  game.lyraDeck=[{uid:'new-top',name:'Next card'},{uid:'original-bottom',name:'Bottom card'}];
  game.lootDeck=['LT031','LT013'];
  game.equipmentDecks={Common:['EQ001'],'Legendary Artifact':['EQ012']};
  game.inventory={Aldric:[],Lyra:[]};
  return game;
 };
 for(const roll of [1,2,3,4,5,6]){
  const g=make(),tile=g.tiles['0,0'];let rollCount=0;
  const dice={random:()=>{rollCount++;return (roll-0.5)/6},lootRandom:()=>0};
  assert.equal(F.entry(g,'0,0','Lyra',{waiting:true}),true);
  assert.equal(F.offers(g,'Lyra',{turnHero:'Lyra'}).length,0);
  tile.enemies.push({hp:1,roomEnemyId3301:'spawned-by-visit'});
  const opened=cache.bind(g,pending,[{roomEnemyId:'spawned-by-visit'}],dice,{heldCard:{id:'EN030'}});
  assert.equal(opened.stage,'waiting');
  assert.equal(rollCount,0);
  assert.deepEqual(cache.settle(g,dice),[]);
  assert.match(claim(g,'gold').error,/Resolve the Foggy Meadow First Visit Encounter/);
  tile.visited=true;
  assert.equal(F.finish(g,'0,0'),true);
  assert.equal(F.offers(g,'Aldric',{turnHero:'Aldric'}).length,0);
  assert.equal(F.offers(g,'Lyra',{turnHero:'Lyra'})[0].title,'Find Your Bearings in the Mist');
  if(roll===1){
   assert.equal(run(g,'decline',{},'Lyra').declined,true);
   assert.deepEqual(g.lyraHand.map(card=>card.uid),['chosen-hand']);
  }else{
   assert.ok(run(g,'choose',{option:0,target:'Lyra'},'Lyra').pending);
   assert.match(run(g,'pick',{indices:[0]},'Aldric').error,/Another Hero/);
   assert.equal(run(g,'pick',{indices:[0]},'Lyra').resolved,true);
   assert.deepEqual(g.lyraHand.map(card=>card.uid),['new-top']);
   assert.deepEqual(g.lyraDeck.map(card=>card.uid),['original-bottom','chosen-hand']);
  }
  assert.equal(F.rows(g).L043.stage,'used');
  assert.equal(g.lyra.actions,3);
  assert.equal(cache.entries(g).L043.stage,'waiting');
  tile.enemies=[];
  const [record]=cache.settle(g,dice);
  assert.equal(record.roll,roll);
  assert.equal(rollCount,1);
  assert.deepEqual(g.encDiscard,[{id:'EN030'}]);
  assert.deepEqual(cache.settle(g,dice),[]);
  assert.equal(rollCount,1);
  if(roll<=2){
   assert.deepEqual(record.reward,{name:'Lost Traveler',roll,choice:'none',itemIds:[]});
   assert.deepEqual(g.lootDeck,['LT031','LT013']);
   assert.deepEqual(g.inventory.Lyra,[]);
  }else if(roll<=4){
   assert.deepEqual(record.reward,{name:'Lost Traveler',roll,choice:'loot',itemIds:['LT013']});
   assert.deepEqual(g.lootDeck,['LT031']);
   assert.deepEqual(g.inventory.Lyra.map(item=>item.id),['LT013']);
  }else{
   assert.equal(record.stage,'ready');
   assert.equal(record.reward,undefined);
   assert.match(claim(g,'gold','Aldric').error,/unclaimed Lost Traveler/);
   const restored=structuredClone(g);
   const empty=structuredClone(g);empty.equipmentDecks.Common=[];
   assert.match(claim(empty,'equipment').error,/No eligible Equipment/);
   if(roll===5){
    assert.deepEqual(claim(restored,'equipment').reward.itemIds,['EQ001']);
    assert.deepEqual(restored.equipmentDecks,{Common:[],'Legendary Artifact':['EQ012']});
    assert.deepEqual(restored.inventory.Lyra.map(item=>item.id),['EQ001']);
   }else{
    assert.equal(claim(restored,'gold').reward.gold,50);
    assert.equal(restored.gold,75);
    assert.deepEqual(restored.equipmentDecks,g.equipmentDecks);
   }
   assert.match(claim(restored,'gold').error,/unclaimed Lost Traveler/);
   assert.equal(restored.lyra.actions,3);
  }
 }
 const blocked=make();
 blocked.tiles['0,0'].enemies=[{hp:1}];
 assert.equal(F.entry(blocked,'0,0','Lyra',{waiting:true}),false);
 assert.equal(F.rows(blocked).L043,undefined);
});

test('L008 Wrapped Remains rolls once after its First Visit Encounter and transfers finite matching Loot',()=>{
 const cache=require('../server/first-visit-cache-1061.js');
 const pending={kind:'encounter',source:'First Visit',hero:'Lyra',firstVisitTileKey:'0,0',encounterSerial33621:8,card:{id:'EN003'}};
 const physical='LT083',unrelated='LT031';
 for(const roll of [1,2,3,4,5,6]){
  for(const available of [false,true]){
   const g=fresh('L008'),tile=g.tiles['0,0'];
   Object.assign(tile,{name:'Spider Nest',terrain:'Forest',type:'Beast Lair',traits:['Outdoor','Beast Lair'],revealed:true,enc:true});
   g.inventory={Aldric:[],Lyra:[]};
   g.lootDeck=available?[unrelated,physical]:[unrelated];
   let rolls=0,draws=0;
   const options={random:()=>{rolls++;return (roll-0.5)/6;},lootRandom:()=>{draws++;return 0;}};
   assert.equal(F.entry(g,'0,0','Lyra',{waiting:true}),true);
   assert.equal(F.offers(g,'Lyra',{turnHero:'Lyra'}).length,0);
   const enemy={hp:1,roomEnemyId3301:'nest-scout'};
   tile.enemies=[enemy];
   const opening=cache.bind(g,pending,[{roomEnemyId:'nest-scout'}],options,{heldCard:{id:'EN003'}});
   assert.equal(opening?.stage,'waiting');
   assert.deepEqual(cache.settle(g,options),[]);
   assert.equal(rolls,0);
   assert.equal(g.gold,25);
   tile.enemies=[];
   const [settled]=cache.settle(g,options);
   const winsLoot=roll>=3&&available;
   const gold=roll===6?25:0;
   const reward={name:'Wrapped Remains',roll,choice:roll>=3?'loot':'none',
    itemIds:winsLoot?[physical]:[],...(gold?{gold}:{})};
   assert.deepEqual(settled.reward,reward);
   assert.equal(settled.stage,'resolved');
   assert.equal(settled.roll,roll);
   assert.equal(settled.hero,'Lyra');
   assert.equal(g.gold,25+gold);
   assert.deepEqual(g.lootDeck,winsLoot?[unrelated]:available?[unrelated,physical]:[unrelated]);
   assert.deepEqual(g.inventory.Aldric,[]);
   assert.deepEqual(g.inventory.Lyra.map(({id,qty})=>[id,qty]),winsLoot?[[physical,1]]:[]);
   assert.deepEqual(g.encDiscard,[{id:'EN003'}]);
   assert.equal(g.lyra.actions,3);
   assert.equal(g.adventureLog.filter(row=>row.startsWith('Wrapped Remains')).length,1);
   assert.deepEqual(cache.settle(structuredClone(g),options),[]);
   assert.equal(rolls,1);
   assert.equal(draws,Number(winsLoot));
   tile.visited=true;
   assert.equal(F.finish(g,'0,0'),true);
   assert.equal(F.offers(g,'Lyra',{turnHero:'Lyra'})[0].title,'A Silk-Wrapped Mask');
  }
 }
});
