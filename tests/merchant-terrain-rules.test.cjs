const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const R=require('../public/merchant-terrain-rules-33627.js');
const heroes=['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha'];
const clone=x=>JSON.parse(JSON.stringify(x));
test('solo Travel skips physical Warg Hunt and Bear Territory cards on unprinted Terrain and honors Beastmaster Hunt terrain',()=>{
 const vm=require('node:vm'),deckRules=require('../public/encounter-deck-rules-33624.js');
 const html=fs.readFileSync('public/index.html','utf8'),start=html.indexOf('function ambushSeverityLabel1061(');
 const browserDraw=html.slice(start,html.indexOf('\nfunction spawn(',start));
 const scenarios=[
  [{id:'L009',terrain:'Hills',type:'Pass'},['EN005','EN014'],'EN014'],
  [{id:'L047',terrain:'Road',type:'Caravan'},['EN014','EN005'],'EN005'],
  [{id:'L001',terrain:'Forest',type:'Trail'},['EN005','EN014'],'EN005'],
  [{id:'L026',terrain:'Cave',type:'Cavern'},['EN005','EN014'],'EN014'],
  [{terrain:'Cavern'},['EN005','EN014'],'EN014'],
  [{id:'L012',terrain:'Cave',type:'Cave Entrance'},['EN005','EN014'],null],
  [{id:'L083',terrain:'Crypt',traits:['Underground']},['EN014','EN005'],null],
  [{id:'L003',terrain:'Forest',type:'Clearing'},['EN025','EN019'],'EN025'],
  [{id:'L047',terrain:'Road',type:'Caravan'},['EN025','EN019'],'EN025'],
  [{id:'L017',terrain:'Ruins',type:'Watchtower'},['EN025','EN022'],'EN022'],
  [{id:'L023',terrain:'Fortress',type:'Prison'},['EN025'],null],
 ];
 for(const [tile,order,expected] of scenarios){
  const encDeck=order.map(id=>({...deckRules.catalog({}).find(card=>card.id===id),uid:id+'-physical'}));
  const messages=[],nodes=new Map();
  const scope={
   window:{ascMerchantTerrainRules33627:R,ascEncounterDeckRules33624:deckRules},
   g:{tiles:{'0,0':tile},encDeck,encDiscard:[]},pEnc:null,
   key:(x,y)=>`${x},${y}`,activePos:()=>({x:0,y:0,hero:'Aldric'}),log:message=>messages.push(message),render(){},
   encounterSeverityResolution:()=>({mode:'fixed',severity:2}),encResult:card=>card.a,mpMode:'solo',
   $:selector=>{if(!nodes.has(selector))nodes.set(selector,{classList:{remove(){}}});return nodes.get(selector)},
  };
  vm.runInNewContext(browserDraw+"\nstartEncounter('Travel')",scope);
  assert.equal(scope.pEnc?.card.uid??null,expected&&expected+'-physical',tile.id||tile.terrain);
  assert.deepEqual(scope.g.encDeck.map(card=>card.uid),order.filter(id=>id!==expected).map(id=>id+'-physical'));
  assert.deepEqual(scope.g.encDiscard,[]);
  if(!expected)assert.match(messages[0],/No eligible Travel Encounter/);
 }
});
test('Wolf Rider Sweep matches the printed Terrain and preserves Guarded Merchant eligibility',()=>{
 const deck=['EN023','EN011','EN017','EN030'].map(id=>({id}));
 for(const terrain of ['Road','Plains','Forest'])assert.equal(R.eligibleEncounterIndex(deck,{terrain}),0);
 assert.equal(R.eligibleEncounterIndex(deck,{terrain:'Settlement'}),1);
 const cave={terrain:'Cave',traits:['Outdoor','Forest']};
 assert.equal(R.eligibleEncounterIndex(deck,cave),3);
 assert.equal(R.eligibleEncounterIndex(deck.slice(0,3),cave),-1);
 assert.equal(R.eligibleEncounterIndex(deck,{terrain:'Ruins',type:'Settlement'}),1);
 assert.equal(R.eligibleEncounterIndex(deck.slice(0,2),{terrain:'Hills'}),-1);
 assert.deepEqual(deck.map(card=>card.id),['EN023','EN011','EN017','EN030']);
});
test('EN007 Burning Cart draws at Road and Settlement, keeping its copy when Forest selects another card',()=>{
 const cart={id:'EN007',uid:'burning-cart-physical'},next={id:'EN019',uid:'lost-child-physical'};
 const deck=[cart,next];
 for(const terrain of ['Road','Settlement'])assert.equal(R.eligibleEncounterIndex(deck,{terrain}),0);
 assert.equal(R.eligibleEncounterIndex(deck,{terrain:'Village',type:'Settlement',traits:['Safe Haven']}),0);
 const forest={id:'L001',terrain:'Forest',type:'Trail',traits:['Outdoor','Forest']};
 assert.equal(R.eligibleEncounterIndex(deck,forest),1);
 assert.equal(R.eligibleEncounterIndex([cart],forest),-1);
 assert.deepEqual(deck,[cart,next]);
});
test('Ironspine Encounters match their printed terrain independently and keep skipped cards in order',()=>{
 const deck=['EN046','EN049','EN059','EN030'].map(id=>({id}));
 for(const card of deck.slice(0,2)){
  for(const terrain of ['Mountain','Mine'])assert.equal(R.eligibleEncounterIndex([card],{terrain}),0);
  assert.equal(R.eligibleEncounterIndex([card],{terrain:'Ruins'}),-1);
 }
 for(const location of [{traits:['Forge']},{keywords:['Ruins']},{type:'Deep Road'}]){
  assert.equal(R.eligibleEncounterIndex(deck,location),2);
 }
 assert.equal(R.eligibleEncounterIndex(deck,{terrain:'Forest',traits:['Outdoor']}),3);
 assert.deepEqual(deck.map(card=>card.id),['EN046','EN049','EN059','EN030']);
});
for(const {id,tags,blocked,fallback} of [
 {id:'EN060',tags:['Heartstone','Worldforge','Ancient'],blocked:{id:'L095',terrain:'Mine'},fallback:'EN049'},
 {id:'EN075',tags:['Hollow','Root','Ancient Forest'],blocked:{id:'L149',terrain:'Spirit'},fallback:'EN074'},
])test(`${id} Travel uses its printed terrain and keeps an ineligible physical copy in order`,()=>{
 const omen={id,uid:id+'-physical'},other={id:fallback,uid:fallback+'-physical'},deck=[omen,other];
 for(const tag of tags)assert.equal(R.eligibleEncounterIndex(deck,{traits:[tag]},'First Visit'),0,tag);
 assert.equal(R.eligibleEncounterIndex(deck,blocked,'Travel'),1);
 assert.equal(R.eligibleEncounterIndex([omen],blocked,'First Visit'),-1);
 assert.deepEqual(deck,[omen,other]);
});
test('EN021 draws at River, Swamp or Road and leaves its physical copy at a generic Water Location',()=>{
 const crossing={id:'EN021',uid:'flooded-crossing-physical'},backup={id:'EN017',uid:'backup'};
 const deck=[crossing,backup];
 for(const location of [
  {id:'L004',terrain:'Forest',traits:['Outdoor','Water']},
  {id:'L027',terrain:'Cave',keywords:['River','Slippery']},
  {id:'L057',terrain:'River'},
  {id:'L047',terrain:'Road'},
  {terrain:'Swamp'},
 ])assert.equal(R.eligibleEncounterIndex(deck,location),0,location.id||location.terrain);
 for(const [location,fallbackId] of [
  [{id:'L016',terrain:'Forest',traits:['Outdoor','Water'],keywords:['Waterfall','Mist']},'EN017'],
  [{id:'L048',terrain:'Cave',keywords:['Waterfall','Secret']},'EN084'],
  [{id:'L038',terrain:'Marsh',traits:['Outdoor','Wetlands'],keywords:['Mud']},'EN030'],
  [{id:'L018',terrain:'Mine'},'EN049'],
 ]){
  const fallback={id:fallbackId,uid:fallbackId+'-physical'};
  const blockedDeck=[crossing,fallback];
  assert.equal(blockedDeck[R.eligibleEncounterIndex(blockedDeck,location)]?.uid,fallback.uid,location.id);
  assert.equal(R.eligibleEncounterIndex([crossing],location),-1,location.id);
  assert.deepEqual(blockedDeck,[crossing,fallback]);
 }
});
test('Verdant, Storm Coast and Sunscar resource caches each match only their printed terrain tags',()=>{
 const deck=['EN072','EN086','EN098','EN030'].map(id=>({id}));
 for(const terrain of ['Forest','Grove','River'])assert.equal(R.eligibleEncounterIndex(deck,{terrain}),0);
 for(const location of [{terrain:'Coast'},{terrain:'Sea',keywords:['Wreck']}]){
  assert.equal(R.eligibleEncounterIndex(deck,location),1);
 }
 for(const location of [{terrain:'Desert'},{terrain:'Urban',keywords:['Glass']}]){
  assert.equal(R.eligibleEncounterIndex(deck,location),2);
 }
 assert.equal(R.eligibleEncounterIndex(deck,{terrain:'Dock',traits:['Storm Coast']}),-1);
 assert.equal(R.eligibleEncounterIndex(deck,{terrain:'Urban',traits:['Glasswright']}),-1);
 assert.deepEqual(deck.map(card=>card.id),['EN072','EN086','EN098','EN030']);
});
test('Quiet Road and four regional hazards use their printed terrain without blocking the next legal card',()=>{
 const cases=[
  {id:'EN030',allowed:[{terrain:'Cave',traits:['Outdoor']}],blocked:{terrain:'Crypt',traits:['Underground']},fallbackId:'EN040'},
  {id:'EN061',allowed:[{terrain:'Forest'},{terrain:'Grove'},{keywords:['Fungal']}],blocked:{terrain:'Urban',traits:['Verdant Reach']},fallbackId:'EN032'},
  {id:'EN076',allowed:[{terrain:'Coast'},{terrain:'Sea'},{keywords:['Storm']}],blocked:{terrain:'Dock',traits:['Storm Coast']},fallbackId:'EN079'},
  {id:'EN091',allowed:[{terrain:'Desert'},{terrain:'Road'}],blocked:{terrain:'Ruins',traits:['Sunscar','Royal Tomb']},fallbackId:'EN017'},
  {id:'EN104',allowed:[{terrain:'Desert'},{keywords:['Solar']}],blocked:{terrain:'Urban',keywords:['Glass']},fallbackId:'EN098'},
 ];
 for(const {id,allowed,blocked,fallbackId} of cases){
  const tested={id,uid:id+'-physical'},fallback={id:fallbackId,uid:fallbackId+'-physical'};
  const deck=[tested,fallback];
  for(const tile of allowed)assert.equal(R.eligibleEncounterIndex(deck,tile),0,id);
  assert.equal(deck[R.eligibleEncounterIndex(deck,blocked)]?.uid,fallback.uid,id);
  assert.equal(R.eligibleEncounterIndex([tested],blocked),-1,id);
  assert.deepEqual(deck,[tested,fallback]);
 }
});
function fixture(h='Aldric'){
 const g={partyHeroes:[h],phase:'Hero Phase',round:4,gold:100,reputation:0,equipmentDecks:{Common:['EQ097']},hero:{x:0,y:0},hp:10,actions:3,lyra:{hp:8,actions:3,x:0,y:0},seraphine:{hp:11,actions:3,x:0,y:0},heroRuntimeStates:{},inventory:{[h]:[]},equipped:{[h]:{Accessory:['EQ098']}},campaign:{currentQuest:'Q002'},tiles:{'0,0':{id:'L001',traits:['Outdoor'],enemies:[]}}};
 for(const hero of heroes)g.heroRuntimeStates[hero]={hp:10,actions:3,x:0,y:0};
 return g;
}
const encounter=(id,severity)=>({hero:'Aldric',card:{id,name:id==='EN011'?'Merchant Under Guard':'Traveling Merchant'},severity,origin:{x:0,y:0}});
for(const h of heroes)test(`${h}: equipped Sure Footing is once per Round, survives same-Round extra turn and resets by Round`,()=>{
 const g=fixture(h);assert.equal(R.useCharm(g,h),true);assert.equal(R.body(g,h).travelersCharmRound,4);assert.equal(R.useCharm(g,h),false);R.body(g,h).actions=3;assert.equal(R.useCharm(g,h),false);g.round++;assert.equal(R.useCharm(g,h),true);g.equipped[h].Accessory=[];g.round++;assert.equal(R.useCharm(g,h),false);
});
test('EN011 permits a discounted purchase; resolving it does not award free Equipment',()=>{
 const g=fixture();R.encounterOffer(g,encounter('EN011',2));assert.deepEqual(g.inventory.Aldric,[]);assert.equal(R.quote(g,'Aldric','EQ097').price,55);const r=R.purchase(g,'Aldric','EQ097');assert.equal(r.purchased,true);assert.equal(g.gold,45);assert.deepEqual(g.inventory.Aldric,[{key:'equipment:EQ097',kind:'equipment',id:'EQ097',qty:1}]);assert.equal(g.activeMerchant.discountUsed,true);assert.equal(g.activeMerchant.closed,true);assert.ok(R.quote(g,'Aldric','EQ097').error);
});
test('EQ015 Merchant Caravan and CR011 retain a single shared physical Steel Battle Axe',()=>{
 const downtime=require('../public/downtime-rules-33622.js');
 const create=()=>{
  const g=fixture();
  g.partyHeroes.push('Lyra');
  g.inventory.Lyra=[];
  g.gold=300;
  g.equipmentDecks.Uncommon=['EQ014','EQ015','EQ016'];
  g.tiles['0,0']={id:'L047',name:'Merchant Caravan',traits:['Outdoor','Caravan'],enemies:[]};
  g.inventory.Aldric=[
   {id:'LT039',kind:'loot',key:'loot:LT039',qty:2},
   {id:'LT043',kind:'loot',key:'loot:LT043',qty:1},
  ];
  return g;
 };
 const prepareForge=g=>{
  Object.assign(g.campaign,{downtime:true,day:2,lastQuestOutcome:{quest:'Q002',day:1,outcome:'Completed'},
   professionMastery3280:{Blacksmithing:2}});
  g.tiles['0,0']={id:'L000',name:'Stonebrook',revealed:true,enemies:[],facilities:['Forge']};
  assert.equal(downtime.act(g,'Aldric','Craft').error,undefined);
 };
 const bought=create();
 assert.equal(R.quote(bought,'Lyra','EQ015').price,140);
 assert.equal(R.purchase(bought,'Lyra','EQ015').purchased,true);
 assert.equal(bought.gold,160);
 assert.deepEqual(bought.equipmentDecks.Uncommon,['EQ014','EQ016']);
 assert.deepEqual(bought.inventory.Lyra,[{id:'EQ015',kind:'equipment',key:'equipment:EQ015',qty:1}]);
 const revisited=clone(bought);
 assert.match(R.purchase(revisited,'Aldric','EQ015').error,/out of stock/);
 assert.deepEqual(revisited,bought);
 prepareForge(revisited);
 const before=clone(revisited);
 assert.match(downtime.craft(revisited,'Aldric','CR011').error,/party already has the only printed Steel Battle Axe/);
 assert.deepEqual(revisited,before);

 const crafted=create(),caravan=crafted.tiles['0,0'];
 prepareForge(crafted);
 assert.equal(downtime.craft(crafted,'Aldric','CR011').goldSpent,32);
 assert.deepEqual(crafted.equipmentDecks.Uncommon,['EQ014','EQ016']);
 assert.equal(crafted.inventory.Aldric.filter(row=>row.id==='EQ015').length,1);
 crafted.campaign.downtime=false;
 crafted.tiles['0,0']=caravan;
 assert.match(R.quote(crafted,'Lyra','EQ015').error,/out of stock/);

 const axe={id:'EQ015',kind:'equipment',key:'equipment:EQ015',qty:1};
 for(const [putAxe,reason] of [
  [g=>g.inventory.Lyra.push(axe),/party already has/],
  [g=>g.equipped.Lyra={Weapon:'EQ015'},/party already has/],
  [g=>g.campaign.partyStash1061={items:[{item:axe}]},/party already has/],
  [g=>g.equipmentDecks.Uncommon.push('EQ015'),/stock is inconsistent/],
 ]){
  const legacy=create();
  putAxe(legacy);
  const beforeBuy=clone(legacy);
  assert.match(R.purchase(legacy,'Aldric','EQ015').error,/out of stock/);
  assert.deepEqual(legacy,beforeBuy);
  prepareForge(legacy);
  const beforeCraft=clone(legacy);
  assert.match(downtime.craft(legacy,'Aldric','CR011').error,reason);
  assert.deepEqual(legacy,beforeCraft);
 }
});
test('an Encounter merchant discount takes precedence over ordinary Settlement and Caravan access',()=>{
 for(const id of ['L000','L047']){const g=fixture();g.tiles['0,0']={id,traits:['Settlement'],enemies:[]};R.encounterOffer(g,encounter('EN011',2));assert.equal(R.access(g,'Aldric').source,'Traveling Merchant');assert.equal(R.quote(g,'Aldric','EQ097').price,55)}
});
test('ordinary L047 requires Quest trading permission and transfers only physical stock',()=>{
 const g=fixture();
 const site=g.tiles['0,0']={id:'L047',name:'Merchant Caravan',traits:['Outdoor','Caravan'],enemies:[]};
 g.equipmentDecks={Common:['EQ097'],Uncommon:['EQ015']};
 g.lootDeck=['LT001',{id:'LT002',qty:1,sealed:true}];
 g.gold=300;
 assert.equal(R.access(g,'Aldric').name,'Merchant Caravan');
 for(const [target,key,value] of [
  [site,'enemies',[{hp:1}]],
  [site,'tradingPermitted',false],
  [g.campaign,'tradeDisabled',true],
  [g.campaign,'commercePermitted',false],
 ]){
  const prior=target[key];
  target[key]=value;
  const before=clone(g);
  assert.equal(R.access(g,'Aldric'),null);
  assert.ok(R.purchase(g,'Aldric','EQ015').error);
  assert.deepEqual(g,before);
  if(prior===undefined)delete target[key];else target[key]=prior;
 }
 assert.ok(R.quote(g,'Aldric','EQ004').error);
 assert.ok(R.quote(g,'Aldric','LT002','loot').error);
 assert.equal(R.purchase(g,'Aldric','EQ097').price,65);
 assert.equal(R.purchase(g,'Aldric','LT001','loot').price,20);
 assert.equal(g.gold,215);
 assert.deepEqual(g.equipmentDecks,{Common:[],Uncommon:['EQ015']});
 assert.deepEqual(g.lootDeck,[{id:'LT002',qty:1,sealed:true}]);
 assert.ok(R.quote(g,'Aldric','EQ097').error);
 assert.ok(R.quote(g,'Aldric','LT001','loot').error);
});
test('insufficient Gold, wrong Location and unknown items preserve every resource',()=>{
 const g=fixture();R.encounterOffer(g,encounter('EN011',2));g.gold=54;const before=clone(g);assert.match(R.purchase(g,'Aldric','EQ097').error,/55 Gold/);assert.deepEqual(g,before);g.hero.x=1;assert.ok(R.purchase(g,'Aldric','EQ097').error);g.hero.x=0;assert.ok(R.purchase(g,'Aldric','FAKE').error);assert.equal(g.activeMerchant.discountUsed,false);
});
test('guarded merchant benefits wait for every canonical guard enemy and activate once',()=>{
 const g=fixture(),enemies=[{roomEnemyId3301:'a',encounterToken:'guards',hp:1},{roomEnemyId3301:'b',encounterToken:'guards',hp:1},{roomEnemyId3301:'c',encounterToken:'guards',hp:1}];g.tiles['0,0'].enemies=enemies;assert.equal(R.encounterOffer(g,encounter('EN011',5),enemies).pending,true);assert.equal(g.activeMerchant,undefined);enemies[0].hp=0;enemies[1].hp=0;assert.equal(R.completeGuardedOffer(g),false);enemies[2].hp=0;assert.equal(R.completeGuardedOffer(g),true);assert.equal(g.activeMerchant.discount,20);assert.deepEqual(g.activeMerchant.rarities,['Common','Uncommon']);assert.equal(R.completeGuardedOffer(g),false);assert.equal(R.quote(g,'Aldric','EQ097').price,45);
});
test('invalid or missing guarded enemy group never opens merchant benefits',()=>{
 const g=fixture();assert.ok(R.encounterOffer(g,encounter('EN011',5),[{encounterToken:'guard',hp:1}]).error);assert.equal(g.pendingMerchant320,undefined);assert.equal(R.completeGuardedOffer(g),false);
});
const lostMerchant={hero:'Aldric',card:{id:'SD080'},tileKey:'0,0'};
for(const row of [{id:'EQ097',kind:'equipment',price:55},{id:'LT001',kind:'loot',price:10},{id:'LT096',kind:'loot',price:8}])test(
 `SD080 transfers the actual stocked ${row.id} at its one discounted purchase`,()=>{
  const g=fixture();g.lootDeck=['LT001','LT096','LT113'];g.equipmentDecks={Common:['EQ097']};
  assert.equal(R.searchOffer(g,lostMerchant).opened,true);
  assert.equal(R.quote(g,'Aldric',row.id,row.kind).price,row.price);
  assert.ok(R.quote(g,'Aldric','LT002','loot').error);
  assert.ok(R.quote(g,'Aldric','LT113','loot').error);
  assert.ok(R.quote(g,'Lyra',row.id,row.kind).error);
  assert.equal(R.purchase(g,'Aldric',row.id,row.kind).price,row.price);
  assert.equal(g.gold,100-row.price);
  assert.deepEqual(g.inventory.Aldric,[{key:`${row.kind}:${row.id}`,kind:row.kind,id:row.id,qty:1}]);
  assert.equal(g.lootDeck.includes(row.id),false);
  assert.equal(g.equipmentDecks.Common.includes(row.id),false);
  assert.equal(g.activeMerchant.closed,true);
  assert.ok(R.purchase(g,'Aldric',row.id,row.kind).error);
 });
test('SD080 expires without an affordable physical copy and the owner can decline',()=>{
 const empty=fixture();empty.equipmentDecks={Common:[]};empty.lootDeck=[{id:'LT096',sealed:true},'LT113'];
 assert.equal(R.searchOffer(empty,lostMerchant).opened,false);assert.equal(empty.activeMerchant.expired,true);
 assert.ok(R.purchase(empty,'Aldric','LT001','loot').error);
 const full=fixture();full.equipmentDecks={Common:[]};full.lootDeck=['LT096'];full.inventory.Aldric=[{kind:'loot',id:'LT096',qty:R.definition('LT096','loot').stack}];
 assert.equal(R.searchOffer(full,lostMerchant).opened,false);
 const poor=fixture();poor.gold=7;poor.lootDeck=['LT096'];
 assert.equal(R.searchOffer(poor,lostMerchant).opened,false);
 poor.gold=8;assert.equal(R.searchOffer(poor,lostMerchant).opened,true);
 assert.equal(R.declineLostMerchant(poor,'Aldric').declined,true);assert.equal(poor.gold,8);assert.deepEqual(poor.lootDeck,['LT096']);
 assert.equal(R.searchOffer(poor,lostMerchant).opened,true);poor.round++;
 assert.ok(R.purchase(poor,'Aldric','LT096','loot').error);
});
test('SD080 applies the WE002 Equipment price before its discount and floors a legal Loot price at zero',()=>{
 const g=fixture();
 g.campaign.activeEvent='WE002';
 g.lootDeck=['LT004','LT096'];
 assert.equal(R.searchOffer(g,lostMerchant).opened,true);
 assert.equal(R.quote(g,'Aldric','EQ097').price,72);
 assert.equal(R.quote(g,'Aldric','LT096','loot').price,8);
 const equipment=clone(g);
 assert.equal(R.purchase(equipment,'Aldric','EQ097').price,72);
 assert.equal(equipment.gold,28);
 assert.deepEqual(equipment.equipmentDecks.Common,[]);
 assert.deepEqual(equipment.lootDeck,['LT004','LT096']);
 const loot=clone(g);
 loot.gold=0;loot.reputation=8;
 assert.equal(R.purchase(loot,'Aldric','LT004','loot').price,0);
 assert.equal(loot.gold,0);
 assert.deepEqual(loot.lootDeck,['LT096']);
 assert.deepEqual(loot.inventory.Aldric,[{key:'loot:LT004',kind:'loot',id:'LT004',qty:1}]);
 assert.deepEqual(loot.equipmentDecks.Common,['EQ097']);
});
test('Traveling Merchant Severity 7+ includes purchasable Legendary non-Unique stock',()=>{
 const g=fixture();R.encounterOffer(g,encounter('EN029',7));assert.ok(R.access(g,'Aldric').rarities.includes('Legendary'));assert.equal(g.activeMerchant.discount,25);
});
test('preserving canonical merchant flags prevents stale compatibility snapshots from replaying discounts',()=>{
 const g=fixture();R.encounterOffer(g,encounter('EN011',2));R.purchase(g,'Aldric','EQ097');const proposed={activeMerchant:{discount:999,discountUsed:false},pendingMerchant320:{fake:true}};R.preserveOffers(g,proposed);assert.deepEqual(proposed.activeMerchant,g.activeMerchant);assert.equal(proposed.pendingMerchant320,undefined);
});
test('merchant module metadata matches final authored Equipment and Loot IDs/prices',()=>{
 const html=fs.readFileSync('public/index.html','utf8'),eq=JSON.parse(html.match(/const EQ3280=(\[[^\n]+\]);/)[1]),loot=JSON.parse(html.match(/const LOOT_CARDS=(\[[^\n]+\]);/)[1]);for(const [kind,rows]of [['equipment',eq],['loot',loot]])for(const def of rows){const actual=R.definition(def.id,kind);assert.ok(actual,def.id);for(const field of ['name','value','rarity'])assert.equal(actual[field],def[field],`${def.id}.${field}`)}
 assert.equal(eq.find(e=>e.id==='EQ098').ability1,'Sure Footing — once per Round, ignore the additional Move Action required to leave Difficult Terrain.');assert.equal(eq.find(e=>e.id==='EQ097').ability1,'Vigor — increase Maximum Health by 2.');
});
test('canonical browser modules compile without duplicate root copies',()=>{const vm=require('node:vm');for(const name of ['merchant-terrain-rules-33627.js','merchant-terrain-runtime-33627.js']){const source=fs.readFileSync('public/'+name,'utf8');assert.equal(fs.existsSync(name),false);new vm.Script(source,{filename:name})}});

test('Traveling Merchant free Item is a Consumable while Equipment remains paid',()=>{const g=fixture();g.lootDeck=['LT001'];R.encounterOffer(g,encounter('EN029',5));assert.equal(R.quote(g,'Aldric','EQ097').price,65);assert.equal(R.purchase(g,'Aldric','LT001','loot').price,0);assert.equal(g.gold,100);assert.equal(g.activeMerchant.freeUsed,true);assert.equal(R.quote(g,'Aldric','EQ097').price,65);assert.ok(R.quote(g,'Aldric','LT001','loot').error)});
test('a consumed one-purchase privilege falls back to an ordinary Settlement shop',()=>{const g=fixture();g.tiles['0,0'].traits=['Settlement'];R.encounterOffer(g,encounter('EN011',2));R.purchase(g,'Aldric','EQ097');assert.equal(g.activeMerchant.closed,true);assert.equal(R.access(g,'Aldric').source,'Settlement Shop');assert.equal(R.quote(g,'Aldric','EQ097').price,65)});
test('zero-Action attempted movement preserves the equipped Charm privilege',()=>{const vm=require('node:vm'),source=fs.readFileSync('public/merchant-terrain-runtime-33627.js','utf8'),at=source.indexOf('function spendDifficultMove('),end=source.indexOf('\nfunction install(',at),g=fixture(),context={R,g,isDifficult:()=>true};g.actions=0;vm.createContext(context);vm.runInContext(source.slice(at,end),context);assert.equal(context.spendDifficultMove('Aldric',g.tiles['0,0']),false);assert.equal(g.travelersCharmRound,undefined)});

test('merchant retry context survives unrelated resources but not changed price, offer, location, round or Encounter',()=>{
 const make=()=>{const g=fixture();g.campaign.instanceId32537='shop-1';g.mechanics33621={encounterSerial:5};R.encounterOffer(g,encounter('EN011',2));return g};
 const g=make(),key=R.purchaseContext(g,'Aldric','EQ097');assert.ok(key);g.gold=80;g.partyLore1058=1;g.reputation=3;assert.equal(R.purchaseContext(g,'Aldric','EQ097'),key);
 for(const edit of [g=>g.campaign.activeEvent='WE002',g=>g.activeMerchant.discountUsed=true,g=>g.activeMerchant.closed=true,g=>g.activeMerchant.sourceCard='EN029',g=>g.round++,g=>g.mechanics33621.encounterSerial++,g=>g.hero.x=1]){const t=make();edit(t);assert.notEqual(R.purchaseContext(t,'Aldric','EQ097'),key)}
});

test('EN011 uses its fixed prices, physical rarity stock, and one shared paid purchase in the discount bands',()=>{
 const guards=(band)=>R.guardedRoster(band,2).map((type,index)=>({type,roomEnemyId3301:'guard-'+index,hp:1}));
 for(const sample of [
  {severity:1,band:0,discount:10,stock:['Common'],item:'EQ097',price:55},
  {severity:3,band:1,discount:0,stock:['Common','Uncommon','Rare','Epic','Legendary'],item:'EQ004',price:125},
  {severity:5,band:2,discount:20,stock:['Common','Uncommon'],item:'EQ004',price:105},
  {severity:7,band:3,discount:25,stock:['Common','Uncommon','Rare','Epic','Legendary'],item:'EQ005',price:310},
 ]){
  const g=fixture(),p={...encounter('EN011',sample.severity),encounterSerial33621:2};
  g.partyHeroes.push('Lyra');g.inventory.Lyra=[];g.gold=1000;g.reputation=5;
  g.equipmentDecks.Uncommon=['EQ004'];g.equipmentDecks.Rare=['EQ005'];g.equipmentDecks['Legendary Artifact']=['EQ012'];
  g.tiles['0,0'].enemies=guards(sample.band);
  const opened=R.encounterOffer(g,p,g.tiles['0,0'].enemies,true);
  assert.equal(opened.offer.discount,sample.discount);
  assert.deepEqual(opened.offer.rarities,sample.stock);
  if(sample.band){
   assert.equal(opened.pending,true);assert.ok(R.quote(g,'Aldric',sample.item).error);
   R.recordGuardDefeats(g,g.tiles['0,0'].enemies.map(enemy=>({enemyId:enemy.roomEnemyId3301,hpBefore:1,hpAfter:0})));
   g.tiles['0,0'].enemies=[];
   assert.equal(R.completeGuardedOffer(g),true);
  }else assert.equal(opened.opened,true);
  assert.equal(R.access(g,'Aldric').salesAllowed,sample.band===1);
  assert.equal(R.quote(g,'Lyra',sample.item).price,sample.price);
  if(sample.band===0)assert.match(R.quote(g,'Lyra','EQ004').error,/not available/);
  if(sample.band===2)assert.match(R.quote(g,'Lyra','EQ005').error,/not available/);
  assert.match(R.quote(g,'Lyra','EQ012').error,/not available/);
  assert.match(R.quote(g,'Lyra','EQ002').error,/stocked/);
  assert.match(R.quote(g,'Lyra','LT001','loot').error,/stocked Equipment/);
  const purchase=R.purchase(g,'Lyra',sample.item);
  assert.equal(purchase.price,sample.price);
  assert.equal(g.gold,1000-sample.price);
  assert.deepEqual(g.inventory.Aldric,[]);
  assert.deepEqual(g.inventory.Lyra.map(item=>item.id),[sample.item]);
  assert.equal(Object.values(g.equipmentDecks).flat().includes(sample.item),false);
  assert.ok(R.quote(g,'Aldric',sample.item).error);
  assert.equal(!!g.activeMerchant.closed,sample.band!==1);
  if(sample.band===1)assert.equal(R.purchase(g,'Aldric','EQ097').price,65);
 }
});

test('EN011 keeps the exact guard gate across movement and rejects an opponent who merely left play',()=>{
 const g=fixture(),p={...encounter('EN011',5),encounterSerial33621:2};
 g.tiles['0,0'].id='L047';
 const enemies=R.guardedRoster(2,2).map((type,index)=>({type,hp:1,roomEnemyId3301:'guard-'+index}));
 const [one,moving,last]=enemies;
 g.tiles['0,0'].enemies=enemies;
 assert.equal(R.encounterOffer(g,p,enemies,true).pending,true);
 assert.equal(R.access(g,'Aldric'),null);
 assert.equal(R.quote(g,'Aldric','EQ097').error,'This item is not available from this merchant.');
 R.recordGuardDefeats(g,[{enemyId:one.roomEnemyId3301,hpBefore:1,hpAfter:0}]);
 g.tiles['0,0'].enemies=[last];g.tiles['1,0']={enemies:[moving]};
 assert.equal(R.completeGuardedOffer(g),false);
 assert.equal(R.access(g,'Aldric'),null);
 R.recordGuardDefeats(g,[{enemyId:last.roomEnemyId3301,hpBefore:1,hpAfter:0}]);
 g.tiles['0,0'].enemies=[];g.tiles['1,0'].enemies=[];
 assert.equal(R.completeGuardedOffer(g),false);
 assert.equal(g.pendingMerchant320.failed,true);
 assert.equal(g.activeMerchant,undefined);
 assert.deepEqual(g.encDiscard.map(card=>card.id),['EN011']);
 assert.equal(R.access(g,'Aldric').name,'Merchant Caravan');
});

test('EN011 applies the existing whole-Gold price convention to WE002 before the printed flat discount',()=>{
 const g=fixture();
 g.campaign.activeEvent='WE002';g.equipmentDecks.Common=['EQ002'];g.reputation=5;
 const p={...encounter('EN011',1),encounterSerial33621:2};
 assert.equal(R.encounterOffer(g,p,[],true).opened,true);
 assert.equal(R.quote(g,'Aldric','EQ002').price,40);
});

test('EN011 earns the Caravan offer from its own guard but cannot waive the Location’s hostile-Enemy trading restriction',()=>{
 const g=fixture(),p={...encounter('EN011',3),encounterSerial33621:2};
 const guard={type:'E001',hp:1,roomEnemyId3301:'guard'},unrelated={type:'E004',hp:1,roomEnemyId3301:'other'};
 g.tiles['0,0'].id='L047';g.tiles['0,0'].enemies=[guard,unrelated];
 assert.equal(R.encounterOffer(g,p,[guard],true).pending,true);
 R.recordGuardDefeats(g,[{enemyId:'guard',hpBefore:1,hpAfter:0}]);
 g.tiles['0,0'].enemies=[unrelated];
 assert.equal(R.completeGuardedOffer(g),true);
 assert.equal(g.activeMerchant.sourceCard,'EN011');
 assert.ok(R.quote(g,'Aldric','EQ097').error);
 g.tiles['0,0'].enemies=[];
 assert.equal(R.quote(g,'Aldric','EQ097').price,65);
});

test('Traveling Merchant matches Road and Settlement, preserving the first skipped Encounter',()=>{
 const cards=[{id:'EN029'},{id:'EN030'}];
 assert.equal(R.eligibleEncounterIndex(cards,{terrain:'Road'}),0);
 assert.equal(R.eligibleEncounterIndex(cards,{terrain:'Village',traits:['Settlement']}),0);
 assert.equal(R.eligibleEncounterIndex(cards,{terrain:'Forest',traits:['Outdoor']}),1);
 assert.equal(R.eligibleEncounterIndex(cards,{terrain:'Ruins'}),-1);
 assert.deepEqual(cards.map(card=>card.id),['EN029','EN030']);
});

test('Traveling Merchant buys and sells only the printed Equipment rarities, and stocks a one-purchase discount',()=>{
 const rarities={Common:'EQ001',Uncommon:'EQ004',Rare:'EQ005',Epic:'EQ011',Legendary:'EQ008'};
 for(const [severity,allowed] of [[2,1],[4,2],[6,3],[7,5]]){
  const g=fixture();
  g.gold=2000;
  g.equipmentDecks=Object.fromEntries(Object.entries(rarities).map(([rarity,id])=>[rarity,[id]]));
  R.encounterOffer(g,encounter('EN029',severity));
  const expected=Object.keys(rarities).slice(0,allowed);
  assert.deepEqual(R.access(g,'Aldric').rarities,expected);
  for(const [rarity,id] of Object.entries(rarities)){
   const listed=R.definition(id);
   assert.equal(listed.rarity,rarity);
   const tradeable=expected.includes(rarity)&&rarity!=='Legendary'; // EQ008 is Priceless.
   assert.equal(!R.quote(g,'Aldric',id).error,tradeable);
   assert.equal(!!R.canSellAt(g,'Aldric',listed,'equipment'),tradeable);
  }
  assert.equal(R.canSellAt(g,'Aldric',R.definition('LT001','loot'),'loot'),false);
  assert.equal(R.canSellAt(g,'Aldric',R.definition('EQ012'),'equipment'),false);
  assert.ok(R.quote(g,'Aldric','EQ012').error);
 }
 const g=fixture();
 g.gold=300;g.equipmentDecks={Common:['EQ001','EQ097']};
 R.encounterOffer(g,encounter('EN029',7));
 assert.equal(R.purchase(g,'Aldric','EQ001').price,0);
 assert.equal(g.activeMerchant.discountUsed,true);
 assert.deepEqual(g.equipmentDecks.Common,['EQ097']);
 assert.equal(R.purchase(g,'Aldric','EQ097').price,65);
 assert.deepEqual(g.equipmentDecks.Common,[]);
 assert.ok(R.quote(g,'Aldric','EQ097').error);
 assert.equal(g.gold,235);
});

test('Traveling Merchant spends exactly one stocked Common Consumable with room in inventory',()=>{
 const g=fixture();
 const sealed={id:'LT001',qty:1,sealed:true};
 g.lootDeck=[{id:'LT001',qty:2},sealed,'LT003'];
 g.inventory.Aldric=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:3}];
 R.encounterOffer(g,encounter('EN029',5));
 assert.ok(R.purchase(g,'Aldric','LT001','loot').error);
 assert.ok(R.purchase(g,'Aldric','LT003','loot').error);
 assert.equal(g.activeMerchant.freeUsed,false);
 g.inventory.Aldric[0].qty=2;
 assert.equal(R.purchase(g,'Aldric','LT001','loot').price,0);
 assert.equal(g.inventory.Aldric[0].qty,3);
 assert.deepEqual(g.lootDeck,[{id:'LT001',qty:1},sealed,'LT003']);
 assert.equal(g.activeMerchant.freeUsed,true);
 assert.ok(R.purchase(g,'Aldric','LT001','loot').error);
 assert.equal(g.gold,100);
});

test('Traveling Merchant preserves spent privileges in saved offers with old stock entries',()=>{
 const paid=fixture();
 paid.equipmentDecks.Common=['EQ001','EQ097'];
 paid.inventory.Aldric=[{key:'equipment:EQ001',kind:'equipment',id:'EQ001',qty:1}];
 R.encounterOffer(paid,encounter('EN029',7));
 paid.activeMerchant.discountUsed=true;
 const restored=clone(paid);
 restored.activeMerchant.discountUsed=false;
 R.preserveOffers(paid,restored);
 assert.equal(restored.activeMerchant.discountUsed,true);
 assert.equal(R.quote(restored,'Aldric','EQ097').price,65);
 assert.ok(R.quote(restored,'Aldric','EQ001').error);
 assert.deepEqual(restored.equipmentDecks.Common,['EQ001','EQ097']);

 const gift=fixture();
 gift.lootDeck=['LT001'];
 R.encounterOffer(gift,encounter('EN029',6));
 gift.activeMerchant.freeUsed=true;
 const next=clone(gift);
 next.activeMerchant.freeUsed=false;
 R.preserveOffers(gift,next);
 assert.equal(next.activeMerchant.freeUsed,true);
 assert.ok(R.purchase(next,'Aldric','LT001','loot').error);
 assert.deepEqual(next.lootDeck,['LT001']);
 assert.deepEqual(next.inventory.Aldric,[]);
});
