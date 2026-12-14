const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const rules=require('../public/encounter-deck-rules-33624.js');
const clone=x=>structuredClone(x),game=q=>({campaign:{currentQuest:q},encDeck:[],encDiscard:[],gold:47,hp:9,actions:2,tiles:{'0,0':{visited:false,enemies:[{type:'E111',hp:20}]}}});
function authored(name,file){const text=fs.readFileSync(path.join(__dirname,'../public',file),'utf8'),line=text.split('const '+name+'=',2)[1].split('\n',1)[0];return JSON.parse(line.slice(0,line.lastIndexOf(';')))}
const catalogs=[authored('ENCS','index.html'),authored('C2_ENCOUNTERS','campaign2-3330.js'),authored('C34_ENCOUNTERS','campaign34-3340.js'),authored('C56_ENCOUNTERS','campaign56-3350.js')].flat();

test('Regional shared catalog exactly preserves all 110 authored copies in the canonical public module',()=>{
 assert.deepEqual(rules.catalog({}),catalogs);assert.equal(catalogs.length,110);assert.equal(new Set(catalogs.map(c=>c.id)).size,105);
 assert.equal(fs.existsSync(require('node:path').join(__dirname,'../encounter-deck-rules-33624.js')),false,'No duplicate root module');
});
test('EN003 shows the approved Scout Tracking Map and refreshes existing physical copies in place',()=>{
 const reward='After defeating every Scout from this encounter, take the available Scout Tracking Map (LT076). Complete the encounter for 10 Gold and the option to keep or bottom the top Encounter card.';
 const workbook=authored('WORKBOOK_DATABASE','index.html');
 const printed=workbook['Encounter Deck'].find(row=>row['Card ID']==='EN003');
 assert.equal(printed.Reward,reward);
 const mapRule='After every Scout from Scout Patrol (EN003) is defeated, the initiating Hero can receive the stocked Map. Choose an open edge to Explore. Spend the Explore Action and discard this card to inspect the top two Location cards. Keep or reverse their order, then continue the normal Explore through that edge.';
 assert.equal(workbook['Loot Deck'].find(row=>row['Card ID']==='LT076').Effect,mapRule);
 assert.equal(authored('LOOT_CARDS','index.html').find(row=>row.id==='LT076').effect,mapRule);
 const copies=rules.catalog({}).filter(card=>card.id==='EN003');
 assert.deepEqual(copies.map(card=>card.reward),[reward,reward]);
 const oldReward='10 Gold; look at top Encounter card and may bottom it';
 const legacy={...copies[0],reward:oldReward};
 const g=game('Q003');
 g.encDeck=[{...legacy,uid:'next-patrol'},{id:'EN030',name:'Quiet Road'}];
 g.encDiscard=[{...legacy,uid:'spent-patrol'}];
 const pending={kind:'encounter',severity:5,card:{...legacy,uid:'held-patrol'}};
 const before=clone({played:g.encDiscard,stock:g.encDeck,draw:pending});
 assert.equal(rules.repair(g,{localPending:pending}).changed,true);
 for(const card of [before.played[0],before.stock[0],before.draw.card])card.reward=reward;
 assert.deepEqual({played:g.encDiscard,stock:g.encDeck,draw:pending},before);
 assert.equal(rules.repair(g,{localPending:pending}).changed,false);
});
test('EN101 approved middle band refreshes older deck, discard and held Encounter text in place',()=>{
 const current=rules.catalog(game('Q062')).find(card=>card.id==='EN101');
 const printed=authored('C56_WORKBOOK_ROWS','campaign56-3350.js')['Encounter Deck'].find(row=>row['Card ID']==='EN101');
 assert.equal(current.b,'Draw 2 cards and discard 1. Gain no Lore.');
 assert.equal(current.b,printed['Severity 3-4']);
 assert.equal(current.reward,printed.Reward);
 const legacy={...current,b:'Draw2 discard1',reward:'Lore'};
 const g=game('Q062');
 g.encDeck=[{...legacy,uid:'previous-deck-copy'}];
 g.encDiscard=[{...legacy,uid:'previous-discard-copy'}];
 const pending={kind:'encounter',severity:4,card:{...legacy,uid:'previous-held-copy'},text:legacy.b};
 assert.equal(rules.repair(g,{localPending:pending}).changed,true);
 assert.equal(pending.text,current.b);
 assert.deepEqual([g.encDeck[0],g.encDiscard[0],pending.card],['deck','discard','held'].map(zone=>({
  ...current,uid:'previous-'+zone+'-copy',
 })));
 assert.equal(rules.repair(g,{localPending:pending}).changed,false);
});
test('EN003 accepts every printed Outdoor Location and preserves Chapter I eligibility in legacy saves',()=>{
 const terrain=require('../public/merchant-terrain-rules-33627.js');
 const places=authored('WORKBOOK_DATABASE','index.html').Locations;
 const patrol=rules.catalog(game('Q009')).find(card=>card.id==='EN003');
 const web=rules.catalog(game('Q009')).find(card=>card.id==='EN012');
 for(const place of places){
  const id=place['Card ID'];
  if(Number(id.slice(1))>50)continue;
  const traits=String(place.Traits).split(';').map(term=>term.trim());
  const location={id,terrain:place.Terrain,type:place['Location Type']};
  const expected=traits.includes('Outdoor')?0:-1;
  for(const site of [location,{...location,traits}]){
   for(const source of ['Travel','First Visit','Search Card']){
    assert.equal(terrain.eligibleEncounterIndex([patrol],site,source),expected,`${id} ${source}`);
   }
  }
 }
 const cave={id:'L026',terrain:'Cave',type:'Cavern',traits:['Underground','Crystal Cavern']};
 const cards=[patrol,web];
 assert.equal(terrain.eligibleEncounterIndex(cards,cave,'First Visit'),1);
 assert.deepEqual(cards,[patrol,web]);
});
test('EN015 finds no Road location in any authored WE002 Quest, including optional routes',()=>{
 const terrain=require('../public/merchant-terrain-rules-33627.js');
 const published=authored('WORKBOOK_DATABASE','index.html');
 const locations=new Map(published.Locations.map(row=>[row['Card ID'],row]));
 const toll=rules.catalog(game('Q004')).find(card=>card.id==='EN015');
 assert.equal(toll.terrain,'Road');
 const expected={
  Q004:['L000','L001','L002','L003','L006','L007','L010','L019','L022','L043','L045'],
  Q005:['L000','L001','L003','L006','L007','L010','L017','L019','L036','L043'],
  Q006:['L000','L001','L003','L006','L010','L017','L019','L020','L023','L024','L043'],
 };
 for(const [quest,ids] of Object.entries(expected)){
  const row=published.Quests.find(record=>record['Card ID']===quest);
  assert.match(row['World Event'],/^WE002/);
  const printed=[...new Set((row['Starting Location']+' '+row['Shuffle / Include Locations']).match(/\bL\d{3}\b/g))].sort();
  assert.deepEqual(printed,ids);
  for(const id of printed){
   const location=locations.get(id);
   const site={id,terrain:location.Terrain,type:location['Location Type'],traits:location.Traits};
   assert.notEqual(site.terrain,'Road');
   for(const source of ['Travel','First Visit','Search Card']){
    assert.equal(terrain.eligibleEncounterIndex([toll],site,source),-1,`${quest} ${id} ${source}`);
   }
  }
 }
 const q007=published.Quests.find(row=>row['Card ID']==='Q007');
 assert.match(q007['Shuffle / Include Locations'],/\bL047\b/);
 assert.equal(locations.get('L047').Terrain,'Road');
 assert.equal(terrain.eligibleEncounterIndex([toll],{id:'L047',terrain:locations.get('L047').Terrain},'First Visit'),0);
});

for(const encounter of ['EN015','EN023'])test(`${encounter} solo rolls use saved WE003 pressure and fixed or unrelated Search paths keep their scope`,()=>{
 const vm=require('node:vm');
 const page=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const begin=page.indexOf('function normalizeFixedEncounterSeverity('),end=page.indexOf('function questStatus(',begin);
 assert.ok(begin>0&&end>begin);
 const g={campaign:{instanceId32537:'toll',activeEvent:'WE003',currentQuest:'Q007'},
  worldEventAuthority33627:{settlements:{'toll|WE002':{event:'WE002',required:false}}}};
 const math=Object.create(Math);math.random=()=>0.9;
 const roll=vm.runInNewContext(page.slice(begin,end)+'\nencounterSeverityResolution',{
  g,Math:math,window:{ascEncounterDeckRules33624:rules},worldEncounterSeverityModifier:()=>Number(g.campaign.activeEvent==='WE001'),
 });
 const card=rules.catalog(game('Q007')).find(row=>row.id===encounter);
 const fields=result=>[result.mode,result.baseRoll,result.modifier,result.severity];
 assert.deepEqual(fields(roll('First Visit',{},card)),['rolled',6,1,7]);
 assert.deepEqual(fields(roll('Travel',{fixedSeverity:5},card)),['fixed',null,0,5]);
 assert.deepEqual(fields(roll('Search Card',{},card)),['rolled',6,0,6]);
 g.worldEventAuthority33627.settlements['toll|WE002'].required=true;
 assert.deepEqual(fields(roll('Encounter',{},card)),['rolled',6,0,6]);
 g.campaign.activeEvent='WE001';
 assert.deepEqual(fields(roll('First Visit',{},card)),['rolled',6,1,7]);
});

test('SD065 paid EN015 solo rolls apply saved WE003 pressure without displacing independent roll modifiers',()=>{
 const vm=require('node:vm');
 const page=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const printed=authored('WORKBOOK_DATABASE','index.html')['Search Deck'].find(row=>row['Card ID']==='SD065');
 assert.equal(printed.Effect,'Draw 1 Travel Encounter. If it contains Goblins, gain 10 Gold after resolving it.');
 const begin=page.indexOf('function normalizeFixedEncounterSeverity('),end=page.indexOf('function questStatus(',begin);
 const wrapper=page.indexOf('const _encounterSeverityResolution3255=encounterSeverityResolution;');
 const wrapperEnd=page.indexOf('\n};',wrapper)+3;
 assert.ok(begin>0&&end>begin&&wrapper>end&&wrapperEnd>wrapper);
 const penalty='WE002 penalty: Fewer than 2 quests completed: +1 Elite Goblin in first Q007 encounter; +1 Travel Encounter rolls during WE003; -1 Reputation.';
 const g={campaign:{instanceId32537:'campfire-toll',activeEvent:'WE003',currentQuest:'Q007',effects:[penalty]}};
 const math=Object.create(Math);math.random=()=>0.8;
 const roll=vm.runInNewContext(page.slice(begin,end)+page.slice(wrapper,wrapperEnd)+'\nencounterSeverityResolution',{
  g,Math:math,window:{ascEncounterDeckRules33624:rules},worldEncounterSeverityModifier:()=>Number(g.campaign.activeEvent==='WE001'),
 });
 const card=rules.catalog(game('Q007')).find(row=>row.id==='EN015'),search={searchTravelGoldCard1061:'SD065',searchSeverityMod:0};
 const fields=result=>[result.mode,result.baseRoll,result.modifier,result.severity];
 assert.deepEqual(fields(roll('Search Card',search,card)),['rolled',5,1,6]);
 g.searchNextEncounterMod=1;
 assert.deepEqual(fields(roll('Search Card',search,card)),['rolled',5,2,7]);
 assert.equal(g.searchNextEncounterMod,0);
 g.searchNextEncounterMod=1;
 assert.deepEqual(fields(roll('Search Card',search,{...card,fixedSeverity:5})),['fixed',null,0,5]);
 assert.equal(g.searchNextEncounterMod,1);
 g.campaign.effects=[];
 g.searchNextEncounterMod=0;
 assert.deepEqual(fields(roll('Search Card',search,card)),['rolled',5,0,5]);
 g.campaign.activeEvent='WE001';
 assert.deepEqual(fields(roll('Search Card',search,card)),['rolled',5,1,6]);
});

test('SD065 hosted Encounter handoff clears only the owned resolved Search panel',()=>{
 const vm=require('node:vm');
 const page=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const beginning=page.indexOf('function clearOwnedUiIfServerCleared(){');
 const end=page.indexOf('function restorePendingUi(){',beginning);
 assert.ok(beginning>0&&end>beginning);
 const source=page.slice(beginning,end)+'\nclearOwnedUiIfServerCleared()';
 const search={card:{id:'SD065'},hero:'Garruk',roomAuthority3305:true};
 const pending={kind:'encounter',source:'Search Card',card:{id:'EN015'},hero:'Garruk',
  searchTravelGold1061:{searchId:'SD065'}};
 const rows=[
  {label:'owned linked EN015',cleared:true},
  {label:'other locally displayed owner',search:{hero:'Lyra'}},
  {label:'local-only Search',search:{roomAuthority3305:false}},
  {label:'unrelated Search copy',search:{card:{id:'SD064'}}},
  {label:'different linked Encounter',pending:{card:{id:'EN023'}}},
  {label:'different authority source',pending:{source:'First Visit'}},
  {label:'different linked Search',pending:{searchTravelGold1061:{searchId:'SD064'}}},
  {label:'no linked Search receipt',pending:{searchTravelGold1061:null}},
  {label:'owned Search still awaiting resolution',pending:{kind:'search'}},
 ];
 for(const row of rows){
  const actualSearch={...search,...row.search},actualPending={...pending,...row.pending};
  const encView=actualPending.kind==='encounter'?{roomHero3300:'Garruk'}:null;
  const skipped=[{id:'SD060'}],hidden=[];
  const sandbox={
   ownPending:()=>actualPending,
   pSearch:actualSearch,pLoc:null,pEnc:encView,skipSearch:skipped,mpRole:'Garruk',
   window:{},hideScoutKitOffer1061:()=>{},cardKey:card=>card?.id,remote:()=>true,
   $:selector=>({classList:{add:className=>hidden.push([selector,className])}}),
  };
  vm.runInNewContext(source,sandbox);
  assert.equal(sandbox.pSearch,row.cleared?null:actualSearch,row.label);
  assert.equal(sandbox.skipSearch.length,row.cleared?0:1,row.label);
  assert.deepEqual(hidden,row.cleared?[['#searchDraw','hidden']]:[],row.label);
  assert.equal(sandbox.pEnc,encView,row.label);
 }
});

for(let n=1;n<=6;n++)test(`Campaign ${n}: every Quest uses its authored regional Encounter range`,()=>{
 const [lo,hi]=rules.ranges[n-1];
 for(let q=(n-1)*12+1;q<=n*12;q++){
  const g=game('Q'+String(q).padStart(3,'0'));g.encDeck=clone(catalogs);
  const result=rules.repair(g,{random:()=>0});assert.equal(result.campaign,n);
  assert.equal(g.encDeck.length,n===1?35:15);assert.ok(g.encDeck.every(c=>Number(c.id.slice(2))>=lo&&Number(c.id.slice(2))<=hi));
  assert.equal(g.gold,47);assert.equal(g.hp,9);assert.equal(g.actions,2);assert.equal(g.tiles['0,0'].enemies[0].hp,20);
 }
});
test('WE004 suppresses ordinary Travel and First Visit without replacing explicit sources',()=>{
 const g=game('Q010');
 g.campaign.activeEvent='WE004';
 for(const source of ['First Visit','Travel',undefined])assert.equal(rules.suppressesOrdinaryTravel(g,source),true);
 for(const source of ['Scripted Quest','Search Card','First Visit Follow-up'])assert.equal(rules.suppressesOrdinaryTravel(g,source),false);
 g.campaign.activeEvent='WE001';
 assert.equal(rules.suppressesOrdinaryTravel(g,'First Visit'),false);
});
test('WE004 retains only the independent printed reward of each supported Search',()=>{
 const g=game('Q010');
 g.campaign.activeEvent='WE004';
 assert.deepEqual(rules.suppressedSearchTravel(g,'SD057'),{cardId:'SD057',gold:10});
 const withoutGold=['SD014','SD050','SD060','SD061','SD062','SD063','SD064','SD065','SD066','SD067','SD068','SD069','SD070','SD071','SD072','SD073','SD074','SD075','SD082','SD090'];
 for(const cardId of withoutGold)assert.deepEqual(rules.suppressedSearchTravel(g,cardId),{cardId,gold:0});
 assert.equal(rules.suppressedSearchTravel(g,'SD099'),null);
 g.campaign.activeEvent='WE001';
 for(const cardId of ['SD057',...withoutGold])assert.equal(rules.suppressedSearchTravel(g,cardId),null);
});
test('Beast Territory moves one eligible physical non-Beast to the bottom and never filters a replacement',()=>{
 const merchant=require('../public/merchant-terrain-rules-33627.js');
 const stock=rules.catalog(game('Q004'));
 const held=(id,uid)=>({...stock.find(card=>card.id===id),uid});
 const searchSite={terrain:'Forest',traits:['Outdoor']};
 const eligible=deck=>merchant.eligibleEncounterIndex(deck,searchSite);
 const beast=held('EN013','printed-beast');
 const combat=held('EN025','printed-combat');
 const roadOnly=held('EN015','different-terrain');
 const respite=held('EN030','printed-respite');
 const deck=[roadOnly,combat,respite,beast];
 const index=rules.beastTerritoryDrawIndex(deck,eligible(deck),eligible);
 assert.deepEqual(deck,[roadOnly,respite,beast,combat]);
 assert.equal(deck[index],respite);
 assert.equal(rules.isBeastEncounter(beast),true);
 assert.equal(rules.isBeastEncounter(combat),false);
 const one=[roadOnly,combat];
 assert.equal(rules.beastTerritoryDrawIndex(one,eligible(one),eligible),1);
 assert.equal(one[1],combat);
 const initialBeast=[beast,respite];
 assert.equal(rules.beastTerritoryDrawIndex(initialBeast,eligible(initialBeast),eligible),0);
 assert.deepEqual(initialBeast,[beast,respite]);
});

test('Abandoned Goblin Camp, Spider Webs, Undertow, Warden Patrol, and Crown Whispers conserve ineligible physical cards',()=>{
 const merchant=require('../public/merchant-terrain-rules-33627.js');
 const cases=[
  ['EN009','Forest; Hills','Plains'],['EN012','Forest; Cave; Cavern','Village'],['EN084','Sea; Cave','Coast'],
  ['EN094','Desert; Road','Urban'],['EN105','Eclipse; Solar','Ruins'],
 ];
 for(const [id,allowed,blocked] of cases){
  const card={...catalogs.find(entry=>entry.id===id),uid:id+'-reveal-copy'};
  for(const terrain of allowed.split('; '))assert.equal(merchant.eligibleEncounterIndex([card],{terrain}),0,id+' '+terrain);
  const fallback={id:'EN003',uid:'eligible-following-copy'},deck=[card,fallback];
  const outdoorLocation={terrain:blocked,traits:['Outdoor']};
  assert.equal(merchant.eligibleEncounterIndex([card],outdoorLocation),-1);
  assert.equal(merchant.eligibleEncounterIndex(deck,outdoorLocation),1);
  assert.deepEqual(deck,[card,fallback]);
 }
});

test('Regional repair preserves legal deck/discard order, duplicate copies, and is idempotent',()=>{
 const g=game('Q001');g.encDeck=[{id:'EN003',uid:'a'},{id:'EN097'},{id:'EN003',uid:'b'},{id:'EN002'}];g.encDiscard=[{id:'EN061'},{id:'EN001'}];
 const first=rules.repair(g);assert.deepEqual(g.encDeck.map(c=>c.uid||c.id),['a','b','EN002']);assert.deepEqual(g.encDiscard,[{id:'EN001'}]);
 const snapshot=clone(g);assert.equal(first.changed,true);assert.equal(rules.repair(g).changed,false);assert.deepEqual(g,snapshot);
});
test('EN065 repair refreshes saved Bound Spirit text without changing card custody or battle state',()=>{
 const approved=rules.catalog(game('Q043')).find(card=>card.id==='EN065');
 const old={...approved,uid:'saved-bound-spirit',c:'1 E081 + 1 E083; may Pacify E081 after E083 defeated',
  failure:'Defeating every pacifiable Spirit may cost 1 Spirit Court Reputation if tracked.',
  scaling:'Free Spirits Allied makes first Pacify automatic.'};
 const updated={...approved,uid:old.uid};
 for(const zone of ['encDeck','encDiscard','pending','battle']){
  const g=game('Q043'),card=clone(old),options={};
  const next=rules.catalog(g).find(card=>card.id==='EN066');
  g.encDeck=[next];
  if(zone==='pending')options.localPending={card,kind:'encounter',severity:5,text:old.c};
  else if(zone==='battle'){
   g.activeEncounter320={id:'EN065',failure:old.failure,token:'saved-encounter'};
   g.partyResourceSources1058={battles:{saved:{card,remaining:['saved-dryad'],pacified:0}}};
  }else g[zone].unshift(card);
  assert.equal(rules.repair(g,options).changed,true);
  assert.deepEqual(card,updated);
  assert.equal(g.encDeck.at(-1),next);
  assert.equal(g.actions,2);
  assert.equal(rules.repair(g,options).changed,false);
  if(zone==='pending')assert.equal(options.localPending.text,updated.c);
  if(zone==='battle'){
   assert.deepEqual(g.activeEncounter320,{id:'EN065',failure:updated.failure,token:'saved-encounter'});
   assert.deepEqual(g.partyResourceSources1058.battles.saved,{card,remaining:['saved-dryad'],pacified:0});
  }
 }
});
test('EN008 refreshes exact legacy wording and preserves each saved card and encounter phase',()=>{
 const g=game('Q007');
 const approved=rules.catalog(g).find(card=>card.id==='EN008');
 assert.equal(approved.c,'Choose whether to accept the escort. If accepted, defeat all listed Enemies (1 E001 + 1 E004) to gain +1 Reputation.');
 assert.equal(approved.d,'Choose whether to accept the escort. If accepted, defeat all listed Enemies (1 E006 + 2 E001) to gain +2 Reputation.');
 assert.equal(approved.failure,'Severity 5–6 and 7+: Retreating before the escort is complete after accepting it costs the party 1 Reputation once per Encounter. Declining the escort has no penalty.');
 const legacy={
  ...approved,a:'Gain 1 Item',
  c:'Escort them through 1 E001 + 1 E004 to gain +1 Reputation',
  d:'Escort them through 1 E006 + 2 E001 to gain +2 Reputation',
  failure:'If the Heroes accept the escort and fail to complete it, lose 1 Reputation.',
 };
 g.encDeck=[{...legacy,uid:'deck-card'}];
 g.encDiscard=[{...legacy,uid:'discard-card',c:'Custom encounter wording'}];
 g.activeEncounter320={...legacy,uid:'active-card',phase:'combat'};
 const p5={kind:'encounter',card:{...legacy,uid:'lower-card'},severity:5,text:legacy.c,phase:'choose'};
 const p7={kind:'encounter',card:{...legacy,uid:'upper-card'},severity:7,text:legacy.d,phase:'choose'};
 const options={pendingByHero:{Rowan:p5},localPending:p7};
 assert.equal(rules.repair(g,options).changed,true);
 assert.deepEqual(g.encDeck,[{...approved,uid:'deck-card'}]);
 assert.deepEqual(g.encDiscard,[{...approved,uid:'discard-card',c:'Custom encounter wording'}]);
 assert.deepEqual(g.activeEncounter320,{...approved,uid:'active-card',phase:'combat'});
 assert.deepEqual(p5,{kind:'encounter',card:{...approved,uid:'lower-card'},severity:5,text:approved.c,phase:'choose'});
 assert.deepEqual(p7,{kind:'encounter',card:{...approved,uid:'upper-card'},severity:7,text:approved.d,phase:'choose'});
 assert.equal(g.actions,2);
 assert.equal(g.gold,47);
 assert.equal(rules.repair(g,options).changed,false);
});
test('A clean legitimately exhausted deck remains empty',()=>{
 const g=game('Q001');assert.equal(rules.repair(g).changed,false);assert.deepEqual(g.encDeck,[]);assert.deepEqual(g.encDiscard,[]);
});
test('An all-foreign legacy deck reconstructs only the current region',()=>{
 const g=game('Q001');g.encDeck=[{id:'EN097'}];g.encDiscard=[{id:'EN061'}];
 rules.repair(g,{random:()=>0});assert.equal(g.encDeck.length,35);assert.ok(g.encDeck.every(c=>rules.cardCampaign(c)===1));assert.deepEqual(g.encDiscard,[]);
});
test('Foreign pending Encounter is visibly replaced without new Severity, Action, reward, or First Visit',()=>{
 const g=game('Q001');g.encDeck=[{id:'EN002',a:'low',b:'mid',c:'high',d:'top'},{id:'EN003'}];
 const p={kind:'encounter',hero:'Rowan',card:{id:'EN097'},severity:2,baseRoll:null,fixedSeverity:2,severityMode:'fixed',origin:{x:0,y:0},firstVisitTileKey:'0,0',round:13};
 const pending={Rowan:p},before=clone({...g,encDeck:null});
 const result=rules.repair(g,{pendingByHero:pending});
 assert.equal(p.card.id,'EN002');assert.equal(p.text,'low');assert.equal(p.severity,2);assert.equal(p.baseRoll,null);assert.equal(p.firstVisitTileKey,'0,0');assert.equal(p.round,13);
 assert.deepEqual(result.replaced,[{hero:'Rowan',previous:'EN097',replacement:'EN002'}]);assert.equal(g.gold,before.gold);assert.equal(g.actions,before.actions);assert.deepEqual(g.tiles,before.tiles);assert.deepEqual(g.encDeck,[{id:'EN003'}]);
});
test('Snapshot alias of one pending Encounter consumes exactly one replacement',()=>{
 const g=game('Q001');g.encDeck=[{id:'EN001',a:'one'},{id:'EN002',a:'two'}];
 const p={kind:'encounter',hero:'Rowan',card:{id:'EN097'},severity:1,origin:{x:0,y:0}},local=clone(p);
 const result=rules.repair(g,{pendingByHero:{Rowan:p},localPending:local});assert.equal(result.replaced.length,1);assert.equal(local.card.id,p.card.id);assert.deepEqual(g.encDeck.map(c=>c.id),['EN002']);
});
test('All-foreign reconstruction reserves one held card without removing its other authored copies',()=>{
 const g=game('Q001');g.encDeck=[{id:'EN097'}];const duplicated=rules.catalog(g).find((c,i,a)=>a.filter(x=>x.id===c.id).length>1);
 const p={kind:'encounter',card:duplicated,severity:1};rules.repair(g,{pendingByHero:{Rowan:p},random:()=>0});
 assert.equal(g.encDeck.length,34);assert.equal(g.encDeck.filter(c=>c.id===duplicated.id).length,rules.catalog(g).filter(c=>c.id===duplicated.id).length-1);assert.equal(p.card.id,duplicated.id);
});
test('A foreign pending Encounter can refill the existing legal discard once',()=>{
 const g=game('Q001');g.encDiscard=[{id:'EN003',a:'three'}];const p={card:{id:'EN097'},severity:1};
 rules.repair(g,{localPending:p,random:()=>0});assert.equal(p.card.id,'EN003');assert.deepEqual(g.encDeck,[]);assert.deepEqual(g.encDiscard,[]);assert.equal(rules.repair(g,{localPending:p}).changed,false);
});
test('Regional repair retains non-authored extension cards and does not guess unknown campaigns',()=>{
 const g=game('Q001');g.encDeck=[{id:'EN-AUDIT'},{id:'EN999'}];assert.equal(rules.repair(g).changed,false);assert.equal(g.encDeck.length,2);
 g.campaign={currentQuest:'CUSTOM'};g.encDeck=clone(catalogs);assert.equal(rules.repair(g).changed,false);assert.equal(g.encDeck.length,110);
});
test('World Event fallback and explicit Quest campaign take precedence over stale event',()=>{
 assert.equal(rules.campaign({campaign:{activeEvent:'WE024'}}),6);assert.equal(rules.campaign({campaign:{currentQuest:'Q001',activeEvent:'WE024'}}),1);
});
test('Case the Area validates the current top cards and reorders exactly those physical copies',()=>{
 const first={id:'EN001',uid:'first-copy'},second={id:'EN001',uid:'second-copy'},third={id:'EN004'},tail={id:'EN005'};
 const deck=[first,second,third,tail],top=rules.caseAreaTop(deck);
 assert.deepEqual(rules.caseAreaOrder(deck,top,[2,1,0]),[third,second,first,tail]);
 for(const order of [[0,0,2],[0,1,3],[2,1,'0'],[2,0]])assert.equal(rules.caseAreaOrder(deck,top,order),null);
 assert.equal(rules.caseAreaOrder([second,first,third,tail],top,[0,1,2]),null);
 assert.deepEqual(rules.caseAreaOrder([first],rules.caseAreaTop([first]),[0]),[first]);
 assert.equal(rules.caseAreaOrder([],[],[]),null);
 assert.deepEqual(deck,[first,second,third,tail]);
});
