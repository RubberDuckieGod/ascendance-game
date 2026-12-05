const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const R=require('../public/merchant-terrain-rules-33627.js');
const heroes=['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha'];
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(h='Aldric'){
 const g={partyHeroes:[h],phase:'Hero Phase',round:4,gold:100,reputation:0,hero:{x:0,y:0},hp:10,actions:3,lyra:{hp:8,actions:3,x:0,y:0},seraphine:{hp:11,actions:3,x:0,y:0},heroRuntimeStates:{},inventory:{[h]:[]},equipped:{[h]:{Accessory:['EQ098']}},campaign:{currentQuest:'Q002'},tiles:{'0,0':{id:'L001',traits:['Outdoor'],enemies:[]}}};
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
test('an Encounter merchant discount takes precedence over ordinary Settlement and Caravan access',()=>{
 for(const id of ['L000','L047']){const g=fixture();g.tiles['0,0']={id,traits:['Settlement'],enemies:[]};R.encounterOffer(g,encounter('EN011',2));assert.equal(R.access(g,'Aldric').source,'Traveling Merchant');assert.equal(R.quote(g,'Aldric','EQ097').price,55)}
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
 const full=fixture();full.lootDeck=['LT096'];full.inventory.Aldric=[{kind:'loot',id:'LT096',qty:R.definition('LT096','loot').stack}];
 assert.equal(R.searchOffer(full,lostMerchant).opened,false);
 const poor=fixture();poor.gold=7;poor.lootDeck=['LT096'];
 assert.equal(R.searchOffer(poor,lostMerchant).opened,false);
 poor.gold=8;assert.equal(R.searchOffer(poor,lostMerchant).opened,true);
 assert.equal(R.declineLostMerchant(poor,'Aldric').declined,true);assert.equal(poor.gold,8);assert.deepEqual(poor.lootDeck,['LT096']);
 assert.equal(R.searchOffer(poor,lostMerchant).opened,true);poor.round++;
 assert.ok(R.purchase(poor,'Aldric','LT096','loot').error);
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

test('Traveling Merchant free Item is a Consumable while Equipment remains paid',()=>{const g=fixture();R.encounterOffer(g,encounter('EN029',5));assert.equal(R.quote(g,'Aldric','EQ097').price,65);assert.equal(R.purchase(g,'Aldric','LT001','loot').price,0);assert.equal(g.gold,100);assert.equal(g.activeMerchant.freeUsed,true);assert.equal(R.quote(g,'Aldric','EQ097').price,65);assert.ok(R.quote(g,'Aldric','LT001','loot').error)});
test('a consumed one-purchase privilege falls back to an ordinary Settlement shop',()=>{const g=fixture();g.tiles['0,0'].traits=['Settlement'];R.encounterOffer(g,encounter('EN011',2));R.purchase(g,'Aldric','EQ097');assert.equal(g.activeMerchant.closed,true);assert.equal(R.access(g,'Aldric').source,'Settlement Shop');assert.equal(R.quote(g,'Aldric','EQ097').price,65)});
test('zero-Action attempted movement preserves the equipped Charm privilege',()=>{const vm=require('node:vm'),source=fs.readFileSync('public/merchant-terrain-runtime-33627.js','utf8'),at=source.indexOf('function spendDifficultMove('),end=source.indexOf('\nfunction install(',at),g=fixture(),context={R,g,isDifficult:()=>true};g.actions=0;vm.createContext(context);vm.runInContext(source.slice(at,end),context);assert.equal(context.spendDifficultMove('Aldric',g.tiles['0,0']),false);assert.equal(g.travelersCharmRound,undefined)});

test('merchant retry context survives unrelated resources but not changed price, offer, location, round or Encounter',()=>{
 const make=()=>{const g=fixture();g.campaign.instanceId32537='shop-1';g.mechanics33621={encounterSerial:5};R.encounterOffer(g,encounter('EN011',2));return g};
 const g=make(),key=R.purchaseContext(g,'Aldric','EQ097');assert.ok(key);g.gold=80;g.partyLore1058=1;assert.equal(R.purchaseContext(g,'Aldric','EQ097'),key);
 for(const edit of [g=>g.reputation=3,g=>g.activeMerchant.discountUsed=true,g=>g.activeMerchant.closed=true,g=>g.activeMerchant.sourceCard='EN029',g=>g.round++,g=>g.mechanics33621.encounterSerial++,g=>g.hero.x=1]){const t=make();edit(t);assert.notEqual(R.purchaseContext(t,'Aldric','EQ097'),key)}
});
