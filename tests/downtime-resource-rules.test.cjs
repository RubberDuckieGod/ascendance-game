const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const R=require('../public/downtime-resource-rules-33622.js');
const clone=x=>JSON.parse(JSON.stringify(x));
const equipment=id=>({key:'equipment:'+id,kind:'equipment',id,qty:1});
const loot=(id,qty=1)=>({key:'loot:'+id,kind:'loot',id,qty});
function setup(){
 const g={phase:'World Phase',gold:200,reputation:0,equipmentDecks:{Common:['EQ029','EQ143'],Uncommon:['EQ004']},partyHeroes:['Aldric','Lyra'],hero:{x:0,y:0},hp:12,lyra:{x:0,y:0,hp:8},campaign:{downtime:true,currentQuest:'Q001',day:2},tiles:{'0,0':{id:'L000',traits:['Settlement'],enemies:[]}},inventory:{Aldric:[],Lyra:[]},equipped:{Aldric:{Weapon:'EQ002',Shield:null,Offhand:null,Armor:null,Accessory:[]},Lyra:{Weapon:'EQ037',Offhand:'EQ037',Shield:null,Armor:'EQ082',Accessory:['EQ098']}}};
 const current={abilityCooldowns33621:{round:{},levelRound:{}},cards:{Aldric:{deck:[],hand:[],discard:[]},Lyra:{deck:[],hand:[],discard:[]}},inventory:clone(g.inventory),equipped:clone(g.equipped),gold:200,partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:clone(g.equipmentDecks),supplies:0,reputation:0,factionReputation:{},xp:{},levels:{},professions:null,crafting:null};
 return {g,current,next:clone(current)};
}
test('a canonical downtime purchase accepts its authored 40 Gold cost without a combat turn',()=>{
 const {g,current,next}=setup();next.inventory.Aldric.push(equipment('EQ029'));next.gold=160;
 assert.equal(R.validate(g,next,'Aldric',current),null);assert.equal(R.inspect(g,next,'Aldric',current).kind,'purchase');
 assert.deepEqual(R.inspect(g,next,'Aldric',current).stock,{id:'EQ029',rarity:'Common',index:0});
 next.gold=175;assert.match(R.validate(g,next,'Aldric',current),/legal shop/);
});
test('Stonebrook Downtime cannot price unstocked Equipment or sell above Common in WE001',()=>{
 const {g,current,next}=setup();
 g.campaign.activeEvent='WE001';
 next.inventory.Aldric=[equipment('EQ004')];next.gold=75;
 assert.match(R.validate(g,next,'Aldric',current),/legal shop/);
 next.inventory.Aldric=[equipment('EQ143')];next.gold=150;
 assert.equal(R.inspect(g,next,'Aldric',current).stock.id,'EQ143');
 g.equipmentDecks.Common=[];current.equipmentDecks=clone(g.equipmentDecks);next.equipmentDecks=clone(g.equipmentDecks);
 assert.match(R.validate(g,next,'Aldric',current),/legal shop/);
});

test('WE001 between-Quest Traveling Merchant restricts higher Equipment rarity and preserves in-adventure stock',()=>{
 const M=require('../public/merchant-terrain-rules-33627.js');
 const {g,current,next}=setup();
 Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001'});
 g.tiles['1,0']={id:'L047',terrain:'Road',enemies:[]};
 g.hero.x=1;
 M.encounterOffer(g,{card:{id:'EN029',name:'Traveling Merchant'},severity:3,hero:'Aldric',origin:{x:1,y:0}});
 assert.deepEqual(M.access(g,'Aldric').rarities,['Common','Uncommon']);
 assert.equal(g.activeMerchant.sourceCard,'EN029');
 const uncommon=M.definition('EQ004'),common=M.definition('EQ029');
 next.inventory.Aldric=[equipment('EQ004')];next.gold=75;
 assert.equal(R.buyPlan(g,'Aldric',uncommon),null);
 assert.match(R.validate(g,next,'Aldric',current),/legal shop/);
 assert.match(M.quote(g,'Aldric','EQ004').error,/Only Common Equipment/);
 assert.equal(R.buyPlan(g,'Aldric',common).price,40);
 assert.equal(M.quote(g,'Aldric','EQ029').price,40);
 next.inventory.Aldric=[equipment('EQ029')];next.gold=160;
 assert.deepEqual(R.inspect(g,next,'Aldric',current),{kind:'purchase',item:'equipment:EQ029',price:40,marks:[],travelMark:null});
 assert.deepEqual(g.equipmentDecks.Uncommon,['EQ004']);
 assert.equal(g.gold,200);
 g.campaign.downtime=false;g.phase='Hero Phase';
 assert.equal(M.quote(g,'Aldric','EQ004').price,125);
 g.campaign.downtime=true;g.campaign.activeEvent='WE002';
 assert.equal(R.buyPlan(g,'Aldric',uncommon).price,125);
 assert.equal(M.quote(g,'Aldric','EQ004').price,125);
});

test('Stonebrook stock excludes roster-owned Equipment without counting unused starter slots',()=>{
 const {g}=setup(),id='EQ143',definition=R.equipmentDefinition(id);
 g.equipped.Lucien={Weapon:'EQ133',Armor:'EQ138',Shield:null,Offhand:null,Accessory:[id]};
 const quote=()=>R.buyPlan(g,'Aldric',definition,id);
 assert.equal(quote().price,50);
 g.partyHeroes.push('Lucien');
 assert.equal(quote(),null);
 g.partyHeroes.pop();
 g.awayHeroes32534={Lucien:{away:true}};
 assert.equal(quote(),null);
 delete g.awayHeroes32534;
 const marked={...equipment(id),instanceId:'Lucien-token',attachment:{id:'XR014'}};
 g.equippedInstances1061={Lucien:{'Accessory:0':marked}};
 assert.equal(quote(),null);
 delete g.equippedInstances1061;
 g.inventory.Lucien=[equipment(id)];
 assert.equal(quote(),null);
 delete g.inventory.Lucien;
 g.campaign.partyStash1061={items:[{item:equipment(id)}]};
 assert.equal(quote(),null);
});
test('positive Gold requires one owned sale at the authored merchant price',()=>{
 const {g,current,next}=setup();next.gold=225;assert.ok(R.validate(g,next,'Aldric',current));
 next.equipped.Aldric.Weapon=null;next.gold=220;assert.equal(R.validate(g,next,'Aldric',current),null);
 next.gold=240;assert.ok(R.validate(g,next,'Aldric',current));
});
test('LT113 Royal Seal cannot be sold for ordinary Gold but may transfer to another Hero',()=>{
 const {g,current,next}=setup();
 const seal=loot('LT113');
 current.inventory.Aldric=[seal];
 next.gold+=50;
 assert.equal(require('../public/merchant-terrain-rules-33627.js').canSell({id:'LT113',quest:false,value:100}),false);
 assert.equal(R.salePrice(g,{id:'LT113',quest:false,value:100}),null);
 assert.match(R.validate(g,next,'Aldric',current),/Royal Seal cannot be sold without an explicit rule/);
 assert.deepEqual(current.inventory.Aldric,[seal]);
 next.gold=current.gold;
 next.inventory.Lyra=[seal];
 assert.equal(R.inspect(g,next,'Aldric',current).kind,'trade');
});
test('carried material stacks lose precisely one item when sold',()=>{
 const {g,current,next}=setup();current.inventory.Aldric=[loot('LT031',3)];next.inventory.Aldric=[loot('LT031',2)];
 assert.deepEqual(R.inspect(g,next,'Aldric',current),{kind:'sale',item:'loot:LT031',price:0});
 next.gold+=4;assert.ok(R.validate(g,next,'Aldric',current));next.gold=current.gold;
 next.inventory.Aldric=[];assert.ok(R.validate(g,next,'Aldric',current));
});
test('ordinary sale client and authority use the same rounded prices at each permitted Reputation',()=>{
 const C=require('../public/merchant-terrain-rules-33627.js');
 for(const reputation of [-5,-2,0,3,6,9]){
  for(const [id,price] of [['LT069',10],['LT075',0],['LT077',5],['LT091',30],['LT092',25],['LT096',5],['LT097',20],['LT107',15],['LT099',30],['LT109',70],['LT114',30]]){
   const {g,current,next}=setup();g.reputation=reputation;current.inventory.Aldric=[loot(id)];next.gold+=price;
   assert.equal(C.salePrice(C.definition(id,'loot')),price);
   assert.deepEqual(R.inspect(g,next,'Aldric',current),{kind:'sale',item:'loot:'+id,price});
   next.gold+=1;assert.ok(R.validate(g,next,'Aldric',current));
  }
 }
});
test('equip, replacement and unequip preserve actor ownership and slot legality',()=>{
 const {g,current,next}=setup();current.inventory.Aldric=[equipment('EQ003')];next.inventory.Aldric=[equipment('EQ002')];next.equipped.Aldric.Weapon='EQ003';
 assert.equal(R.validate(g,next,'Aldric',current),null);
 next.equipped.Aldric.Armor='EQ003';next.equipped.Aldric.Weapon=null;assert.match(R.validate(g,next,'Aldric',current),/fit that slot/);
 next.equipped.Aldric.Armor=null;next.inventory.Aldric.push(equipment('EQ003'));assert.equal(R.validate(g,next,'Aldric',current),null);
});
test('unequipping tolerates a restored numeric-string Loot stack without changing quantities',()=>{
 const {g,current,next}=setup();
 current.inventory.Aldric=[loot('LT002','1')];
 next.inventory.Aldric=[loot('LT002','1'),equipment('EQ002')];next.equipped.Aldric.Weapon=null;
 assert.equal(R.inspect(g,next,'Aldric',current).kind,'equipment');
 for(const invalid of ['1.0','1e0','-1','0','4',true]){
  next.inventory.Aldric[0].qty=invalid;
  assert.match(R.validate(g,next,'Aldric',current),/inventory item|authored limit/);
 }
});
test('two-handed weapons cannot be equipped beside a Shield or Offhand',()=>{
 const {g,current,next}=setup();const source=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');const rows=JSON.parse(source.match(/const EQ3280=(\[[^\n]+\]);/)[1]);const two=rows.find(x=>/two-handed/i.test(x.hands)&&x.slot==='Weapon');
 current.inventory.Aldric=[equipment(two.id),equipment('EQ078')];next.inventory.Aldric=[equipment('EQ002')];next.equipped.Aldric.Weapon=two.id;next.equipped.Aldric.Shield='EQ078';
 assert.match(R.validate(g,next,'Aldric',current),/Two-Handed/);
 next.inventory.Aldric.push(equipment('EQ078'));next.equipped.Aldric.Shield=null;assert.equal(R.validate(g,next,'Aldric',current),null);
});
test('a Hero can give exactly one owned nonquest item to a living party recipient',()=>{
 const {g,current,next}=setup();current.inventory.Aldric=[loot('LT031',2)];next.inventory.Aldric=[loot('LT031')];next.inventory.Lyra=[loot('LT031')];
 assert.equal(R.validate(g,next,'Aldric',current),null);assert.equal(R.inspect(g,next,'Aldric',current).kind,'trade');
 assert.ok(R.validate(g,next,'Lyra',current));g.lyra.hp=0;assert.ok(R.validate(g,next,'Aldric',current));
});
test('The Owlbear Fletching Bundle may pass to a living ally during Downtime without creating or selling it',()=>{
 const {g,current,next}=setup();
 const bundle=loot('LT192');
 current.inventory.Aldric=[bundle];
 next.inventory.Lyra=[bundle];
 assert.deepEqual(R.inspect(g,next,'Aldric',current),{kind:'trade',target:'Lyra',item:'loot:LT192'});
 assert.ok(R.validate(g,next,'Lyra',current));
 next.inventory.Aldric=[bundle];
 assert.ok(R.validate(g,next,'Aldric',current));
 next.inventory.Aldric=[];
 next.inventory.Lyra=[];
 assert.ok(R.validate(g,next,'Aldric',current));
});
test('Gold, items and resources cannot be silently forged or modified for another Hero',()=>{
 const {g,current,next}=setup();next.inventory.Lyra=[equipment('EQ001')];next.gold=185;assert.ok(R.validate(g,next,'Aldric',current));
 next.inventory.Lyra=[];next.inventory.Aldric=[loot('LT031')];assert.ok(R.validate(g,next,'Aldric',current));
 next.inventory.Aldric=[];next.gold=200;next.reputation=1;assert.match(R.validate(g,next,'Aldric',current),/reputation/);
 next.reputation=0;next.cards.Aldric.hand=[{id:'FORGED'}];assert.match(R.validate(g,next,'Aldric',current),/cards/);
});
test('quest items cannot be sold or traded and unknown items cannot appear',()=>{
 const {g,current,next}=setup();current.inventory.Aldric=[loot('LT118')];next.inventory.Aldric=[];next.inventory.Lyra=[loot('LT118')];assert.ok(R.validate(g,next,'Aldric',current));
 next.inventory.Lyra=[];next.gold=1000;assert.ok(R.validate(g,next,'Aldric',current));
 next.inventory.Aldric=[loot('FAKE')];assert.match(R.validate(g,next,'Aldric',current),/Unknown items/);
});
test('downtime availability, ownership and canonical resources are required',()=>{
 const {g,current,next}=setup();g.campaign.downtime=false;assert.match(R.validate(g,next,'Aldric',current),/between Quest/);
 g.campaign.downtime=true;assert.match(R.validate(g,next,'Rowan',current),/current party/);assert.match(R.validate(g,next,'Aldric',null),/canonical/);
 assert.equal(R.validate(g,next,'Aldric',current),null);
});
test('Friendly purchase discount is committed once and repeat purchase has its full price',()=>{
 const {g,current,next}=setup();g.reputation=1;current.reputation=1;next.reputation=1;next.inventory.Aldric=[equipment('EQ029')];next.gold=165;
 assert.equal(R.validate(g,next,'Aldric',current),null);R.commit(g,next,'Aldric',current);
 assert.equal(g.campaign.repPerks3360.downtime['NONE:2:Q001:0'].generalFriendlyBuy,true);
 assert.ok(R.validate(g,next,'Aldric',current));next.gold=160;assert.equal(R.validate(g,next,'Aldric',current),null);
});
test('regional faction hostility blocks optional purchases and sales',()=>{
 const {g,current,next}=setup();g.campaign.currentQuest='Q050';g.campaign.factionReputation3342={freewake:-3};current.factionReputation={freewake:-3};next.factionReputation={freewake:-3};next.inventory.Aldric=[equipment('EQ002')];next.gold=160;
 assert.ok(R.validate(g,next,'Aldric',current));next.inventory.Aldric=[];next.equipped.Aldric.Weapon=null;next.gold=220;assert.ok(R.validate(g,next,'Aldric',current));
});
test('regional merchant discounts and travel purchase privileges follow canonical state',()=>{
 const {g,current,next}=setup();g.campaign.currentQuest='Q050';g.campaign.factionReputation3342={freewake:1};current.factionReputation={freewake:1};next.factionReputation={freewake:1};next.inventory.Aldric=[equipment('EQ029')];next.gold=165;
 assert.equal(R.validate(g,next,'Aldric',current),null);R.commit(g,next,'Aldric',current);assert.equal(g.campaign.repPerks3360.downtime['NONE:2:Q050:0'].freewakeFriendlyBuy,true);
 g.tiles['0,0']={id:'L010',traits:[],enemies:[]};g.activeMerchant={locationKey:'0,0',rarities:['Common'],freeItem:true};next.gold=200;
 assert.equal(R.validate(g,next,'Aldric',current),null);R.commit(g,next,'Aldric',current);assert.equal(g.activeMerchant.freeUsed,true);assert.ok(R.validate(g,next,'Aldric',current));
});
test('validation remains pure even for rejected partial transitions',()=>{
 const {g,current,next}=setup();const before=clone(g);next.gold=225;next.inventory.Aldric=[equipment('EQ001')];assert.ok(R.validate(g,next,'Aldric',current));assert.deepEqual(g,before);
});
test('Node and browser share the canonical public module without a root duplicate',()=>{
 assert.equal(fs.existsSync(path.join(__dirname,'../downtime-resource-rules-33622.js')),false,'No duplicate root module');
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 assert.match(html,/<script src="downtime-resource-rules-33622\.js"><\/script>/);
});

test('resource snapshots exclude inactive Hero cooldown records without changing their save',()=>{
 const mechanics=require('../public/mechanics-rules-33621.js');
 const g={partyHeroes:['Aldric','Lyra'],campaign:{levelRuntime3360:{hero:{Aldric:{round:{shield:2}},Lyra:{round:{}},Rowan:{round:{snare:1}}}}}};
 const snapshot=mechanics.cooldownSnapshot(g);
 assert.deepEqual(snapshot.levelRound,{Aldric:{shield:2},Lyra:{}});
 assert.deepEqual(g.campaign.levelRuntime3360.hero.Rowan.round,{snare:1});
});

test('LT111 Night Market quotes the printed Value and transfers only one ordinary copy from Valewatch Downtime stock',()=>{
 const {g}=setup(),id=R.nightMarket.itemId,merchant=require('../public/merchant-terrain-rules-33627.js');
 const outcome={quest:'Q014',event:'WE005',day:1,outcome:'Completed'};
 const sealed={id,qty:1,sealed:true},untouched=['LT104',sealed,'LT031'];
 Object.assign(g.campaign,{currentQuest:'Q014',activeEvent:'WE005',factionReputation3342:{nightglass:5},
  history:[outcome],lastQuestOutcome:outcome,serviceAccess:{L051:true}});
 g.tiles['0,0']={id:'L051',name:'Valewatch',revealed:true,traits:['Settlement'],enemies:[]};
 g.lootDeck=[...untouched,id];
 assert.equal(merchant.quote(g,'Aldric',id,'loot').price,undefined);
 assert.equal(merchant.salePrice(merchant.definition(id,'loot')),35);
 const quote=R.nightMarketQuote(g,'Aldric');
 assert.deepEqual([quote.price,quote.name,quote.itemId],[75,'Dragon Incense',id]);
 const expectUnavailable=(change,reason)=>{
  const other=clone(g);change(other);
  assert.match(R.nightMarketQuote(other,'Aldric').error,reason);
  const unchanged=clone(other);
  assert.ok(R.buyNightMarket(other,'Aldric',{token:quote.token,quotedPrice:quote.price}).error);
  assert.deepEqual(other,unchanged);
 };
 expectUnavailable(state=>{state.campaign.downtime=false},/Downtime/);
 expectUnavailable(state=>{state.campaign.history=[];delete state.campaign.lastQuestOutcome},/Quest attempt/);
 expectUnavailable(state=>{state.campaign.factionReputation3342.nightglass=4},/Exalted/);
 expectUnavailable(state=>{state.tiles['0,0'].id='L065'},/Valewatch trading/);
 expectUnavailable(state=>{state.campaign.commercePermitted=false},/Valewatch trading/);
 expectUnavailable(state=>{state.tiles['0,0'].enemies=[{hp:1}]},/Valewatch trading/);
 expectUnavailable(state=>{state.lootDeck.pop()},/out of stock/);
 expectUnavailable(state=>{state.inventory.Aldric=[loot(id,3)]},/cannot carry/);
 g.reputation=1;
 const discounted=R.nightMarketQuote(g,'Aldric');
 assert.deepEqual([discounted.price,discounted.marks],[70,['generalFriendlyBuy']]);
 assert.match(R.buyNightMarket(g,'Aldric',{token:quote.token,quotedPrice:quote.price}).error,/offer changed/);
 const actions=g.actions;
 const receipt=R.buyNightMarket(g,'Aldric',{token:discounted.token,quotedPrice:70});
 assert.deepEqual(receipt,{itemId:id,name:'Dragon Incense',kind:'loot',price:70,quantity:1,purchased:true});
 assert.equal(g.gold,130);assert.equal(g.actions,actions);
 assert.deepEqual(g.inventory.Aldric,[loot(id)]);assert.deepEqual(g.inventory.Lyra,[]);
 assert.deepEqual(g.lootDeck,untouched);
 assert.equal(R.buyPlan(g,'Lyra',R.equipmentDefinition('EQ029'),'EQ029').price,40);
 const restored=clone(g);restored.lootDeck.push(id);restored.campaign.activeEvent='WE006';
 assert.match(R.nightMarketQuote(restored,'Lyra').error,/already used/);
 const next={quest:'Q015',event:'WE006',day:2,outcome:'Retreated'};
 restored.campaign.lastQuestOutcome=next;restored.campaign.history.push(next);
 assert.equal(R.nightMarketQuote(restored,'Lyra').price,70);
});
