'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../public/masterworks-downtime-rules-1061.js');
const events=require('../public/world-event-chain-rules-33627.js');
const firstVisit=require('../public/first-visit-rules-v1061.js');

function fixture(){
 return {
  gold:20,xp:{Aldric:2,Lyra:4},hp:12,lyra:{hp:8},partyHeroes:['Aldric','Lyra'],
  campaign:{downtime:true,currentQuest:'Q003',day:4,instanceId32537:'story',activeEvent:'WE001',
   lastQuestOutcome:{quest:'Q003',day:3,outcome:'Completed'},serviceAccess:{L018:true,L015:true}},
  questTransitionAuthority33626:{epoch:3},
  tiles:{'1,0':{id:'L018',enemies:[]},'0,1':{id:'L015',enemies:[]}},
  inventory:{Aldric:[{kind:'loot',id:'LT031',key:'loot:LT031',qty:1}],Lyra:[]},
  lootDeck:['LT031','LT049','LT031','LT050','LT050','LT055'],
 };
}

function choice(g,fields={}){
 return {token:rules.token(g),sourceId:'GS03',materialId:'LT031',quantity:2,...fields};
}

test('Gathering consumes only the selected real Common copies and one preparation receipt',()=>{
 const g=fixture(),before=structuredClone(g);
 const options=rules.gatherOptions(g,'Aldric');
 const ore=options.find(x=>x.sourceId==='GS03').materials[0];
 assert.deepEqual(ore,{id:'LT031',name:'Iron Ore',rarity:'Common',available:2,maxQuantity:2});
 assert.deepEqual(g,before,'preview leaves campaign and stock unchanged');
 const result=rules.gather(g,'Aldric',choice(g));
 assert.deepEqual(g.lootDeck,['LT049','LT050','LT050','LT055']);
 assert.equal(g.inventory.Aldric[0].qty,3);
 assert.equal(g.gold,before.gold);
 assert.equal(g.campaign.day,before.campaign.day);
 assert.deepEqual(g.xp,before.xp);
 assert.deepEqual(result.receipt,{hero:'Aldric',activity:'DT05',details:{sourceId:'GS03',materialId:'LT031',quantity:2}});
 assert.deepEqual(rules.state(g).receipts,[result.receipt]);
});

test('Gathering obeys Uncommon and stack limits without taking scarce or protected copies',()=>{
 const g=fixture();
 g.lootDeck=[{id:'LT050',qty:2},{id:'LT050',qty:1,scripted:true},{id:'LT050',qty:6,sealed:true}];
 const hide={sourceId:'GS04',materialId:'LT050',quantity:1};
 assert.deepEqual(rules.gatherOptions(g,'Aldric')[0].materials[0],{id:'LT050',name:'Thick Hide',rarity:'Uncommon',available:2,maxQuantity:1});
 const before=structuredClone(g);
 assert.match(rules.gather(g,'Aldric',choice(g,{...hide,quantity:2})).error,/quantity/);
 assert.deepEqual(g,before);
 assert.equal(rules.gather(g,'Aldric',choice(g,hide)).quantity,1);
 assert.deepEqual(g.lootDeck,[{id:'LT050',qty:1},{id:'LT050',qty:1,scripted:true},{id:'LT050',qty:6,sealed:true}]);

 const full=fixture();
 full.inventory.Aldric[0].qty=9;
 full.lootDiscard=['LT032','LT032'];
 assert.equal(rules.gatherOptions(full,'Aldric').find(x=>x.sourceId==='GS03').materials[0].maxQuantity,1);
 assert.match(rules.gather(full,'Aldric',choice(full)).error,/inventory limit/);
 assert.match(rules.gather(full,'Aldric',choice(full,{materialId:'LT032',quantity:1})).error,/available stock/);
 full.fixedLootDeck=true;
 assert.deepEqual(rules.gatherOptions(full,'Aldric'),[]);
});

test('Gathering requires explicit available service access and an exact listed material',()=>{
 const g=fixture();
 delete g.campaign.serviceAccess.L018;
 const denial=structuredClone(g);
 assert.match(rules.gather(g,'Aldric',choice(g)).error,/source is unavailable/);
 assert.deepEqual(g,denial);
 g.campaign.serviceAccess.L018=true;
 g.tiles['1,0'].damaged=true;
 assert.match(rules.gather(g,'Aldric',choice(g)).error,/source is unavailable/);
 const access={canGatherAt:(_game,hero,source)=>hero==='Aldric'&&source.locationId==='L018'};
 assert.deepEqual(rules.gatherOptions(g,'Aldric',access),[], 'explicit access does not re-open a damaged source');
 delete g.tiles['1,0'];
 assert.deepEqual(rules.gatherOptions(g,'Aldric',access).map(x=>x.sourceId),['GS03']);
 g.campaign.damagedSites=['L018'];
 assert.deepEqual(rules.gatherOptions(g,'Aldric',access),[]);
 delete g.campaign.damagedSites;
 assert.match(rules.gather(g,'Aldric',choice(g,{materialId:'LT055'}),access).error,/listed/);
 assert.match(rules.gather(g,'Aldric',choice(g,{sourceId:'toString'}),access).error,/source is unavailable/);
 g.campaign.heroFates={Aldric:{status:'Downed'}};
 assert.match(rules.gather(g,'Aldric',choice(g),access).error,/surviving/);
 assert.deepEqual(rules.state(g).receipts,[]);
});

test('ordinary Gathering sites require both completed First Visit and current Hero presence',()=>{
 const ordinary=[['GS01','L001','LT055'],['GS02','L002','LT041'],['GS03','L018','LT031'],['GS04','L015','LT049'],
  ['GS05','L056','LT055'],['GS06','L094','LT031'],['GS09','L211','LT031']];
 for(const [sourceId,id,materialId] of ordinary){
  const g=fixture();delete g.campaign.serviceAccess;
  g.hero={x:1,y:0};g.lyra.x=0;g.lyra.y=0;
  const site={id,revealed:true,enemies:[]};g.tiles={'1,0':site};g.lootDeck=[materialId];
  const gather=choice(g,{sourceId,materialId,quantity:1});
  assert.match(rules.gather(g,'Aldric',gather).error,/source is unavailable/,`${id} is revealed but unvisited`);
  site.visited=true;
  assert.deepEqual(rules.gatherOptions(g,'Lyra'),[],`${id} is unavailable off-site`);
  assert.deepEqual(rules.gatherOptions(g,'Aldric').map(option=>option.sourceId),[sourceId]);
  for(const block of [bad=>{bad.tiles['1,0'].unrevealed=true},bad=>{bad.tiles['1,0'].enemies=[{hp:1}]},
   bad=>{bad.campaign.serviceAccess={[id]:false}},bad=>{bad.campaign.damagedSites=[id]}]){
   const blocked=structuredClone(g);block(blocked);const before=structuredClone(blocked);
   assert.match(rules.gather(blocked,'Aldric',gather).error,/source is unavailable/);
   assert.deepEqual(blocked,before);
  }
  assert.equal(rules.gather(g,'Aldric',gather).quantity,1);
  assert.deepEqual(g.lootDeck,[]);
 }
 for(const [id,materialId] of [['L092','LT063'],['L127','LT055'],['L189','LT031']]){
  const g=fixture();delete g.campaign.serviceAccess;
  g.hero={x:0,y:0};g.tiles={'0,0':{id,revealed:true,visited:true,enemies:[]}};g.lootDeck=[materialId];
  assert.deepEqual(rules.gatherOptions(g,'Aldric'),[],`${id} still requires its existing facility or objective access`);
 }
});

test('the live Apothecary Introduction receipt grants GS08 access at a functioning on-board site',()=>{
 const g=fixture(),c=g.campaign;
 c.currentQuest='Q038';c.activeEvent='WE013';c.lastQuestOutcome={quest:'Q038',day:3,outcome:'Completed'};
 delete c.serviceAccess;
 g.hero={x:0,y:0};g.lyra.x=0;g.lyra.y=0;g.round=4;
 g.tiles={'0,0':{id:'L127',enemies:[],revealed:true},'1,0':{id:'L018',enemies:[],revealed:true}};
 g.lootDeck=['LT005','LT055','LT055','LT056','LT059','LT060','LT031'];
 const herbs=choice(g,{sourceId:'GS08',materialId:'LT055'}),gold=g.gold;
 assert.deepEqual(rules.gatherOptions(g,'Aldric'),[]);
 c.c4SavedSites=['L127'];
 assert.match(rules.gather(g,'Aldric',herbs).error,/source is unavailable/,'a saved-site list grants no independent access');
 assert.deepEqual(firstVisit.execute(g,'Aldric',{feature:'L127',action:'decline'}),{resolved:true,declined:true});
 assert.equal(firstVisit.campaignUsed(g,'L127'),true);
 assert.equal(g.gold,gold);
 const restored=structuredClone(g);
 assert.deepEqual(rules.gatherOptions(restored,'Aldric').map(source=>[source.sourceId,source.materials.map(({id,maxQuantity})=>[id,maxQuantity])]),[
  ['GS08',[['LT055',2],['LT056',1],['LT059',1],['LT060',1]]],
 ]);
 assert.equal(rules.gather(restored,'Aldric',herbs).quantity,2);
 assert.equal(restored.gold,gold);
 assert.deepEqual(restored.lootDeck,['LT005','LT056','LT059','LT060','LT031']);
 assert.deepEqual(restored.firstVisitCampaign1063,g.firstVisitCampaign1063);

 const vetoes=[
  bad=>{bad.campaign.c4SavedSites=['L130']}, bad=>{bad.campaign.serviceAccess={L127:false}},
  bad=>{bad.campaign.servicesSuspended=true}, bad=>{bad.campaign.damagedSites=['L127']},
  bad=>{bad.campaign.factionReputation3342={lanternApothecary:-3}}, bad=>{bad.tiles['0,0'].commercePermitted=false},
  bad=>{bad.tiles['0,0'].functional=false}, bad=>{bad.tiles['0,0'].enemies=[{hp:1}]},
  bad=>{bad.tiles['0,0'].revealed=false}, bad=>{delete bad.tiles['0,0']},
  bad=>{bad.firstVisitCampaign1063.instance='some-other-campaign'},
 ];
 for(const block of vetoes){
  const blocked=structuredClone(g);block(blocked);
  const before=structuredClone(blocked);
  assert.deepEqual(rules.gatherOptions(blocked,'Aldric'),[]);
  assert.match(rules.gather(blocked,'Aldric',herbs).error,/source is unavailable/);
  assert.deepEqual(blocked,before);
 }
});

test('Rune Chapel explains its missing Stone-Singer service without granting it by proximity',()=>{
 const g=fixture();
 g.hero={x:0,y:0};
 g.tiles={'0,0':{id:'L092',revealed:true,visited:true,enemies:[]}};
 g.lootDeck=['LT063'];
 const attempt=choice(g,{sourceId:'GS07',materialId:'LT063',quantity:1}),before=structuredClone(g);
 const view=rules.gatheringAvailability(g,'Aldric');
 assert.equal(view.options.length,0);
 assert.match(view.notices[0],/Friendly Stone-Singer standing.*visiting Rune Chapel in Q034/);
 assert.match(rules.gather(g,'Aldric',attempt).error,/Stone-Singer/);
 assert.deepEqual(g,before);
 g.campaign.serviceAccess.L092=true;
 g.campaign.factionReputation3342={stoneSinger:-3};
 assert.match(rules.gather(g,'Aldric',attempt).error,/hostile Stone-Singer Circle/);
 assert.deepEqual(rules.state(g).receipts,[]);
 g.campaign.factionReputation3342.stoneSinger=0;
 assert.equal(rules.gather(g,'Aldric',attempt).receipt.details.sourceId,'GS07');
});

test('Actual Friendly Q034 visits unlock Rune Chapel Gathering across saves',()=>{
 const g=fixture();
 Object.assign(g.campaign,{currentQuest:'Q034',downtime:false,factionReputation3342:{stoneSinger:1}});
 g.hero={x:0,y:0};
 g.tiles={'0,0':{id:'L089',revealed:true,enemies:[]},'1,0':{id:'L092',revealed:true,enemies:[]}};
 g.lootDeck=['LT063','LT064'];
 assert.equal(rules.rememberRuneChapelVisit(g,'Aldric','1,0'),false);
 g.hero.x=1;
 for(const score of [0,-1,-3,undefined]){
  g.campaign.factionReputation3342.stoneSinger=score;
  assert.equal(rules.rememberRuneChapelVisit(g,'Aldric','1,0'),false);
 }
 g.campaign.factionReputation3342.stoneSinger=1;
 g.tiles['1,0'].faceDown=true;
 assert.equal(rules.rememberRuneChapelVisit(g,'Aldric','1,0'),false);
 delete g.tiles['1,0'].faceDown;
 assert.equal(rules.rememberRuneChapelVisit(g,'Aldric','1,0'),true);
 assert.equal(rules.rememberRuneChapelVisit(g,'Aldric','1,0'),false);
 assert.equal(g.campaign.serviceAccess.L092,undefined);
 g.campaign.downtime=true;
 g.campaign.lastQuestOutcome={quest:'Q034',day:4,outcome:'Completed'};
 const saved=JSON.parse(JSON.stringify(g));
 assert.deepEqual(rules.gatherOptions(saved,'Aldric')[0].materials.map(row=>row.id),['LT063','LT064']);
 const hostile=structuredClone(saved);
 hostile.campaign.factionReputation3342.stoneSinger=-3;
 assert.equal(rules.gatherOptions(hostile,'Aldric').length,0);
 for(const materialId of ['LT063','LT064']){
  const candidate=structuredClone(saved);
  const result=rules.gather(candidate,'Aldric',choice(candidate,{sourceId:'GS07',materialId,quantity:1}));
  assert.equal(result.receipt.details.materialId,materialId);
  assert.equal(candidate.lootDeck.includes(materialId),false);
  assert.equal(candidate.inventory.Aldric.find(item=>item.id===materialId).qty,1);
 }
});

test('Chainworks Gathering requires an actual cleared visit after Q055 or Q057',()=>{
 for(const quest of ['Q055','Q057']){
  const g=fixture();
  Object.assign(g.campaign,{currentQuest:quest,questStatus:{[quest]:'Completed'},
   lastQuestOutcome:{quest,day:3,outcome:'Completed'}});
  if(quest==='Q057')g.campaign.c56Quest={id:quest,objectives:{'L189#0':{hp:0},'L190#0':{hp:0}}};
  g.hero={x:1,y:0};g.lyra.x=0;g.lyra.y=0;
  g.tiles={'1,0':{id:'L189',revealed:true,visited:true,enemies:[]}};
  g.lootDeck=['LT031','LT039'];
  const choose=choice(g,{sourceId:'GS10',materialId:'LT039',quantity:1});
  assert.equal(rules.gatherOptions(g,'Aldric')[0].sourceId,'GS10');
  assert.deepEqual(rules.gatherOptions(g,'Lyra'),[]);
  const denials=[bad=>{bad.tiles['1,0'].visited=false},bad=>{bad.campaign.lastQuestOutcome.outcome='Retreated'},
   bad=>{bad.campaign.questStatus[quest]='Available'},bad=>{bad.tiles['1,0'].enemies.push({hp:1})}];
  if(quest==='Q057')denials.push(bad=>{bad.campaign.c56Quest.objectives['L190#0'].hp=1;bad.campaign.serviceAccess.L189=true});
  for(const block of denials){
   const bad=structuredClone(g);block(bad);
   const before=structuredClone(bad);
   assert.match(rules.gather(bad,'Aldric',{...choose,token:rules.token(bad)}).error,/source is unavailable/);
   assert.deepEqual(bad,before);
  }
  assert.equal(rules.gather(g,'Aldric',choose).receipt.details.sourceId,'GS10');
  assert.deepEqual(g.lootDeck,['LT031']);
 }
});

test('Saved prep permits one per Hero and one of each activity per attempt',()=>{
 const g=fixture();
 const first=rules.gather(g,'Aldric',choice(g));
 assert.equal(first.quantity,2);
 const restored=JSON.parse(JSON.stringify(g));
 assert.match(rules.gather(restored,'Lyra',choice(restored)).error,/party already/);
 assert.match(rules.recordPreparation(restored,'Aldric','DT01',first.token).error,/Hero already/);
 assert.match(rules.recordPreparation(restored,'Lyra','DT12',first.token).error,/approved preparation/);
 assert.equal(rules.recordPreparation(restored,'Lyra','DT01',first.token).receipt.activity,'DT01');
 restored.campaign.questStatus={Q001:'Completed',Q002:'Completed',Q003:'Completed'};
 const next=events.advance(restored,{id:'advance-event',baseRevision:7,fromEvent:'WE001',fromQuest:'Q003',questEpoch33626:3},{actor:'Aldric',isHost:true,revision:7}).game;
 assert.equal(next.campaign.activeEvent,'WE002');
 assert.equal(rules.token(next),first.token);
 assert.match(rules.gather(next,'Lyra',choice(next)).error,/Hero already|party already/);
 next.campaign.lastQuestOutcome={quest:'Q004',day:1,outcome:'Completed'};
 next.campaign.history=[{event:'WE002',...next.campaign.lastQuestOutcome}];
 assert.match(rules.gather(next,'Lyra',choice(next,{token:first.token})).error,/has changed/);
 assert.deepEqual(rules.state(next).receipts,[]);
 assert.equal(rules.gather(next,'Lyra',choice(next,{sourceId:'GS04',materialId:'LT050',quantity:1})).quantity,1);
});

test('An ordinary material plan conserves exact copies and leaves state untouched until commit',()=>{
 const g=fixture();g.lootDeck=['LT038','LT039','LT001','LT163'];
 const before=structuredClone(g);
 assert.deepEqual(rules.planMaterial(g,'Lyra','LT038',1),{
  lootDeck:['LT039','LT001','LT163'],inventory:[{key:'loot:LT038',kind:'loot',id:'LT038',qty:1}],
 });
 assert.match(rules.planMaterial(g,'Lyra','LT038',2).error,/available stock/);
 assert.match(rules.planMaterial(g,'Lyra','LT001',1).error,/available stock/);
 assert.match(rules.planMaterial(g,'Lyra','LT163',1).error,/available stock/);
 assert.deepEqual(g,before);
});

test('Preparation requires an actual prior attempt and can restore a history-only save',()=>{
 const g=fixture(),last=g.campaign.lastQuestOutcome;
 delete g.campaign.lastQuestOutcome;
 assert.match(rules.gather(g,'Aldric',choice(g)).error,/Finish a Quest attempt/);
 g.campaign.history=[{event:'WE001',...last}];
 assert.equal(rules.gather(g,'Aldric',choice(g)).quantity,2);
});
