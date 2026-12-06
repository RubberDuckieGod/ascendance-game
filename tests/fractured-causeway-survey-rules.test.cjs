'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Encounters=require('../public/encounter-effects-v1070.js');
const Deck=require('../public/encounter-deck-rules-33624.js');
const {gameRuntime,occupy}=require('./ironspine-survey-fixture.cjs');

test('EN052 campaign reducer earns Survey Network with paid Q025 crews and the optional Q026 Survivor before the final Cache',()=>{
 const runtime=gameRuntime(),g=runtime.g;
 runtime.init('Q025',['Aldric']);
 occupy(runtime,'L095',0,-1);
 runtime.genericQuestAction('primary');
 occupy(runtime,'L097',0,-2);
 runtime.genericQuestAction('primary');
 assert.equal(g.actions,1);
 assert.equal(g.campaign.questStatus.Q025,'Completed');
 assert.equal(g.campaign.c34Quest.objectives['L095#0'].hp,0);
 assert.equal(g.campaign.c34Quest.objectives['L097#0'].hp,0);
 assert.deepEqual([...g.campaign.c3RescuedCrewSites],['L095','L097']);
 assert.equal(g.campaign.c3SurveyNetworkRestored,undefined);

 runtime.startCampaignQuest('Q026');
 occupy(runtime,'L099',0,-1);
 runtime.genericQuestAction('primary');
 assert.equal(g.campaign.c34Quest.flags.optional.survivor,true);
 assert.equal(g.campaign.c3Instability,2);
 assert.equal(g.actions,2);
 assert.equal(g.campaign.c3SurveyNetworkRestored,undefined);
 runtime.genericQuestAction('primary');
 assert.equal(g.actions,2);
 occupy(runtime,'L098',0,-2);
 runtime.genericQuestAction('primary');
 assert.equal(g.actions,1);
 assert.equal(g.campaign.questStatus.Q026,'Completed');
 assert.equal(g.campaign.c3SurveyNetworkRestored,true);
 assert.ok(g.partyQuestItems.includes('LT167'));

 const carried=JSON.parse(JSON.stringify(g));
 carried.campaign.questStatus.Q028='Available';
 runtime.g=carried;
 runtime.startCampaignQuest('Q028');
 occupy(runtime,'L103',0,-1);
 assert.equal(carried.campaign.activeEvent,'WE010');
 assert.equal(carried.campaign.c3SurveyNetworkRestored,true);
 const card=Deck.catalog(carried).find(row=>row.id==='EN052');
 const plan={card,hero:'Aldric',origin:{x:0,y:-1},severity:1,encounterSerial33621:1};
 const first=Encounters.resolve(carried,plan).game;
 assert.ok(first);
 assert.deepEqual(Encounters.hazardsAt(first,'0,-1'),[]);
 const resumed=JSON.parse(JSON.stringify(first));
 const next=Encounters.resolve(resumed,{...plan,encounterSerial33621:2}).game;
 assert.equal(Encounters.hazardsAt(next,'0,-1').length,1);
});

for(const prior of ['no crew survived','one crew survived a failed Q025','older completed Q025 save'])test(`LT167 Q026 pays for the Survivor and Cache with ${prior}`,()=>{
 const runtime=gameRuntime(),g=runtime.g,legacy=prior==='older completed Q025 save';
 if(prior==='one crew survived a failed Q025'){
  runtime.init('Q025',['Aldric']);
  occupy(runtime,'L095',0,-1);
  runtime.genericQuestAction('primary');
  runtime.resolveQuestAttempt('Failed');
  assert.deepEqual([...g.campaign.c3RescuedCrewSites],['L095']);
  assert.equal(g.campaign.history.at(-1).outcome,'Failed');
  runtime.startCampaignQuest('Q026');
 }else{
  runtime.init('Q026',['Aldric']);
  g.campaign.questStatus.Q025=legacy?'Completed':'Failed';
  g.campaign.history.push({event:'WE009',quest:'Q025',day:1,outcome:g.campaign.questStatus.Q025});
 }
 const instability=g.campaign.c3Instability;
 occupy(runtime,'L099',0,-1);
 runtime.genericQuestAction('primary');
 assert.equal(g.actions,2);
 assert.equal(g.campaign.c3Instability,Math.max(0,instability-1));
 assert.equal(g.campaign.c34Quest.flags.optional.survivor,true);
 assert.equal(g.campaign.c3SurveyNetworkRestored,undefined);
 occupy(runtime,'L098',0,-2);
 runtime.genericQuestAction('primary');
 assert.equal(g.actions,1);
 assert.equal(g.campaign.c3SurveyNetworkRestored,prior==='no crew survived'?undefined:true);
 assert.deepEqual([...g.partyQuestItems],['LT167']);
 runtime.startCampaignQuest('Q027');
 assert.deepEqual(Object.values(g.campaign.c34Quest.objectives).map(({hp,max})=>[hp,max]),[[1,2],[2,2]]);
 assert.deepEqual([...g.partyQuestItems],['LT167']);
});

test('EN052 currently transfers one stocked Obsidian Chunk or Runestone Fragment and refuses no-stock Stone',()=>{
 for(const expected of ['LT040','LT063',null]){
  const runtime=gameRuntime(),g=runtime.g;
  runtime.g.campaign.questStatus.Q028='Available';
  runtime.startCampaignQuest('Q028');
  occupy(runtime,'L103',0,-1);
  g.inventory={Aldric:[]};
  g.lootDeck=['LT001',...(expected?[expected,'LT040'===expected?'LT063':'LT040',expected]:[])];
  const card=Deck.catalog(g).find(row=>row.id==='EN052');
  const out=Encounters.resolve(g,{card,hero:'Aldric',origin:{x:0,y:-1},severity:1,encounterSerial33621:1}).game;
  assert.ok(out);
  const [token]=Encounters.hazardsAt(out,'0,-1');
  assert.deepEqual(Encounters.hazardClearRewardOptions1070(out,token).map(option=>option.id),expected?['gold','stone']:['gold']);
  const stock=[...out.lootDeck],gold=out.gold;
  const result=Encounters.clearHazard(out,'Aldric',{tokenId:token.id,reward:'stone'});
  if(!expected){
   assert.match(result.error,/No Stone material remains/);
   assert.equal(out.actions,3);
   assert.deepEqual(out.inventory.Aldric,[]);
   assert.deepEqual(out.lootDeck,stock);
   assert.equal(Encounters.hazardsAt(out,'0,-1').length,1);
   assert.deepEqual(Encounters.clearHazard(out,'Aldric',{tokenId:token.id,reward:'gold'}).reward,{gold:20});
  }else{
   assert.deepEqual(result.reward,{item:expected});
   assert.equal(out.actions,2);
   assert.equal(out.gold,gold);
   assert.deepEqual(out.inventory.Aldric,[{key:'loot:'+expected,id:expected,kind:'loot',qty:1}]);
   assert.deepEqual(out.lootDeck,[stock[0],stock[2],expected]);
   assert.match(Encounters.clearHazard(out,'Aldric',{tokenId:token.id,reward:'stone'}).error,/current clearable hazard/);
   assert.equal(out.actions,2);
  }
 }
});

test('WE010 solo setup waits at Deep Gate, captures starting Instability and counts only eligible revealed Locations',()=>{
 for(const [pressure,quota] of [[2,0],[3,1],[5,1],[6,2],[7,2],[8,0]]){
  const rt=gameRuntime(),g=rt.g;
  g.campaign.c3Instability=pressure;
  rt.init('Q028',['Aldric']);
  assert.equal(g.tiles['0,0'].id,'L101');
  assert.deepEqual(g.deepRoadFractures1061.locations,[]);
  assert.equal(g.deepRoadFractures1061.remaining,quota);
  assert.deepEqual(Encounters.hazardsAt(g,'0,0'),[]);
  const crystal={...g.pool.find(tile=>tile.id==='L106'),revealed:true};
  g.tiles['1,0']=crystal;
  rt.genericQuestReveal(crystal,1,0);
  assert.equal(g.deepRoadFractures1061.remaining,quota);
  const threshold={...g.pool.find(tile=>tile.id==='L102'),revealed:false};
  g.tiles['0,-1']=threshold;
  rt.genericQuestReveal(threshold,0,-1);
  assert.equal(g.deepRoadFractures1061.remaining,quota);
  threshold.revealed=true;
  g.campaign.c3Instability=2;
  for(let i=0;i<2;i++)rt.genericQuestReveal(threshold,0,-1);
  assert.equal(g.deepRoadFractures1061.remaining,Math.max(0,quota-1));
  assert.equal(Encounters.hazardsAt(g,'0,-1').length,Number(quota>=1));
  const second={...g.pool.find(tile=>tile.id==='L103'),revealed:true};
  g.tiles['0,-2']=second;
  rt.genericQuestReveal(second,0,-2);
  assert.equal(g.deepRoadFractures1061.remaining,0);
  assert.equal(Encounters.hazardsAt(g,'0,-2').length,Number(quota===2));
 }
});

test('WE010 Solo opening Bridge and Clan Hall are immediately eligible, and an earlier EN052 uses the shared Survey allowance',()=>{
 for(const [quest,opening] of [['Q029','L104'],['Q030','L105']]){
  const rt=gameRuntime(),g=rt.g;
  g.campaign.c3Instability=6;
  rt.init(quest,['Aldric']);
  assert.equal(g.tiles['0,0'].id,opening);
  assert.deepEqual(g.deepRoadFractures1061.locations,[opening]);
  assert.equal(g.deepRoadFractures1061.remaining,1);
  assert.deepEqual(Encounters.hazardsAt(g,'0,0').map(token=>token.source),['WE010']);
 }
 const rt=gameRuntime(),g=rt.g;
 Object.assign(g.campaign,{c3SurveyNetworkRestored:true,c3Instability:3});
 rt.init('Q028',['Aldric']);
 const card=Deck.catalog(g).find(row=>row.id==='EN052');
 const first=Encounters.resolve(g,{card,hero:'Aldric',origin:{x:0,y:0},severity:1,encounterSerial33621:1}).game;
 assert.equal(first.deepRoadFractures1061.remaining,1);
 assert.deepEqual(Encounters.hazardsAt(first,'0,0'),[]);
 assert.ok(first.surveyFractureScope1061);
 const loaded=JSON.parse(JSON.stringify(first));
 const threshold={...loaded.pool.find(tile=>tile.id==='L102'),revealed:true};
 rt.g=loaded;loaded.tiles['0,-1']=threshold;
 rt.genericQuestReveal(threshold,0,-1);
 assert.deepEqual(Encounters.hazardsAt(loaded,'0,-1').map(token=>token.source),['WE010']);
 assert.equal(loaded.deepRoadFractures1061.remaining,0);
});

test('EQ108 EN052 solo Vanish follows actual surviving damage and charges only the Fracture surcharge',()=>{
 const runtime=gameRuntime(),game=runtime.g;
 game.campaign.c3Instability=2;
 runtime.init('Q028',['Aldric']);
 occupy(runtime,'L103',0,-1);
 const origin='0,-1',target='0,-2';
 const bridge=game.pool.find(tile=>tile.id==='L104');
 assert.ok(bridge);
 game.tiles[target]={...bridge,revealed:true,visited:false};
 const site=game.tiles[origin],next=game.tiles[target];
 assert.ok(site.edges.N&&next.edges.S);
 game.tiles['0,0']={...game.tiles['0,0'],faceDown:true};
 game.equipped={Aldric:{Accessory:['EQ108']}};
 const card=Deck.catalog(game).find(row=>row.id==='EN052');
 const plan={card,hero:'Aldric',origin:{x:0,y:-1},severity:3,encounterSerial33621:1};
 const before=structuredClone(game),cloakKey='cloak-vanish';
 const offered=Encounters.resolve(game,plan);
 assert.equal(offered.choice?.key,cloakKey,offered.error);
 assert.deepEqual(offered.choice.options.map(option=>[option.value,option.label]),[['stay','Stay here'],[target,'Abandoned Clan Hall']]);
 assert.deepEqual(structuredClone(game),before,'preview preserves damage, physical Encounter and one-use state');
 assert.match(Encounters.resolve(game,plan,{[cloakKey]:'0,0'}).error,/connected revealed Location/);
 const settled=Encounters.resolve(game,plan,{[cloakKey]:target});
 assert.ok(settled.game,settled.error);
 const after=settled.game,cloak=after.cloakVanish1061;
 assert.equal(after.hp,before.hp-1);
 assert.ok(after.conditions.includes('Hidden'));
 assert.equal(after.actions,before.actions-1);
 assert.deepEqual(after.hero,{x:0,y:-2});
 assert.deepEqual(settled.result.cloakVanishMove1061,{hero:'Aldric',fromKey:origin,toKey:target});
 assert.equal(after.healingEntries33627.Aldric.tileKey,target);
 assert.deepEqual(Encounters.hazardsAt(after,origin).map(token=>token.kind),['fracture']);
 assert.equal(cloak.uses.Aldric.length,1);
 assert.equal(after.encDiscard.filter(row=>row.id==='EN052').length,1);
 assert.match(Encounters.resolve(after,plan,{[cloakKey]:target}).error,/already resolved/);
 const stayed=Encounters.resolve(game,plan,{[cloakKey]:'stay'}).game;
 assert.equal(stayed.hp,before.hp-1);
 assert.ok(stayed.conditions.includes('Hidden'));
 assert.equal(stayed.actions,before.actions);
 assert.deepEqual(stayed.hero,before.hero);
 const blocked=structuredClone(game);
 blocked.conditions=['Rooted'];
 const rooted=Encounters.resolve(blocked,plan).game;
 assert.equal(rooted.hp,before.hp-1);
 assert.ok(rooted.conditions.includes('Hidden'));
 assert.deepEqual(rooted.hero,before.hero);
 assert.match(Encounters.resolve(blocked,plan,{[cloakKey]:target}).error,/connected revealed Location/);
 const guarded=structuredClone(game);
 guarded.heroHand=[{id:'H001-001',uid:'causeway-discard',name:'Shield Block'}];
 guarded.heroDiscard=[];
 const discardResult=Encounters.resolve(guarded,plan,{'fracture-discard':'0:causeway-discard'});
 assert.ok(discardResult.game,discardResult.error);
 const discarded=discardResult.game;
 assert.equal(discarded.hp,before.hp);
 assert.equal(discarded.cloakVanish1061,undefined);
 assert.deepEqual(discarded.heroDiscard.map(row=>row.uid),['causeway-discard']);
 const prevented=structuredClone(game);
 prevented.equipped.Aldric.Armor='EQ083';
 const preventedResult=Encounters.resolve(prevented,plan).game;
 assert.equal(preventedResult.hp,before.hp);
 assert.equal(preventedResult.cloakVanish1061,undefined);
 const unworn=structuredClone(game);
 unworn.equipped.Aldric.Accessory=[];
 const ordinary=Encounters.resolve(unworn,plan).game;
 assert.equal(ordinary.hp,before.hp-1);
 assert.equal(ordinary.cloakVanish1061,undefined);
 assert.match(Encounters.resolve(unworn,plan,{[cloakKey]:'stay'}).error,/wearing the Cloak/);
 const defeated=structuredClone(game);
 defeated.hp=1;
 const lethal=Encounters.resolve(defeated,plan).game;
 assert.equal(lethal.hp,0);
 assert.equal(lethal.cloakVanish1061,undefined);
 assert.ok(!lethal.conditions.includes('Hidden'));
});
