'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Encounters=require('../public/encounter-effects-v1070.js');
const Deck=require('../public/encounter-deck-rules-33624.js');
const Transition=require('../public/quest-transition-rules-33626.js');
const ironspineEnemies=require('../server/encounter-core-enemies-v1070.js');
const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
const campaign=fs.readFileSync(require.resolve('../public/campaign34-3340.js'),'utf8');
const sourceBetween=(from,to)=>{
 const start=html.indexOf('function '+from+'('),end=html.indexOf('function '+to+'(',start+1);
 assert.ok(start>=0&&end>start,from);return html.slice(start,end);
};
const noOp=()=>{};
function gameRuntime(){
 const context={LOCS:[],LOOT_CARDS:[],ENCS:[],ENEMY_WORKBOOK_320:{},QUEST_RUNTIME_DATA:{},WORLD_EVENTS:{},HERO_LEVEL_XP:[],
  document:{readyState:'complete',getElementById:()=>null,querySelector:()=>null,addEventListener:noOp},
  setTimeout:(callback,delay)=>{if(delay===0)callback()},
  encounterEnemy320:id=>structuredClone(ironspineEnemies[id]),
  g:{phase:'Hero Phase',round:1,hp:12,maxHp:12,hero:{x:0,y:0},actions:3,partyHeroes:['Aldric'],conditions:[],
   xp:{Aldric:2700},gold:100,partyQuestItems:[],campaign:{instanceId32537:'survey-route',day:1,history:[],c3Instability:3,questStatus:{}}},
  cloneCampaignValue:structuredClone,ascQuestTransitionRules33626:Transition,ascEncounterEffects1070:Encounters,
  ensureCampaign:noOp,resetQuestRuntime:noOp,resetLostHeroForNextQuest:noOp,genericQuestReveal:noOp,genericQuestAction:noOp,
  selected:null,pLoc:null,pSearch:null,pEnc:null,skipLoc:[],skipSearch:[],mpLastSent:'',render:noOp,log:noOp,mpScheduleState:noOp,advanceWorldEvent:()=>assert.fail('Unexpected forced World Event'),
  shuffle:rows=>rows,partyAllDefeated:()=>false,heroDefeated:()=>false,controlledHero:()=>'Aldric',heroDisplayName:hero=>hero,
  key:(x,y)=>`${x},${y}`,questResolutionEpoch3283:0,mpMode:'local'};
 context.init=()=>{context.g.hero={x:0,y:0};context.g.actions=3};
 context.questStatus=id=>context.g.campaign.questStatus[id];
 context.campaignEvent=()=>context.WORLD_EVENTS[context.g.campaign.activeEvent];
 context.heroPos=()=>context.g.hero;
 context.partyHeroes=()=>context.g.partyHeroes;
 context.awardPartyXp=xp=>{context.g.xp.Aldric+=xp};
 context.window=context;
 vm.createContext(context);
 vm.runInContext(sourceBetween('resolveQuestAttempt','placeExploreDrawPanel')+
  sourceBetween('campaignPersistentSnapshot','resetQuestRuntime')+sourceBetween('heroActionCount','q001SpendAction'),context);
 vm.runInContext(campaign,context,{filename:'campaign34-3340.js'});
 return context;
}
function occupy(runtime,location,x,y){
 const tile=runtime.g.pool.find(row=>row.id===location);
 assert.ok(tile,location);
 assert.equal(tile.enemies.length,0);
 runtime.g.tiles[`${x},${y}`]={...tile,revealed:true,visited:true};
 runtime.g.hero={x,y};
}

test('EN052 campaign reducer earns Survey Network with paid Q025 crews and the optional Q026 Survivor before the final Cache',()=>{
 const runtime=gameRuntime(),g=runtime.g;
 runtime.init('Q025',['Aldric']);
 occupy(runtime,'L096',0,-1);
 runtime.genericQuestAction('primary');
 occupy(runtime,'L097',0,-2);
 runtime.genericQuestAction('primary');
 assert.equal(g.actions,1);
 assert.equal(g.campaign.questStatus.Q025,'Completed');
 assert.equal(g.campaign.c34Quest.objectives['L096#0'].hp,0);
 assert.equal(g.campaign.c34Quest.objectives['L097#0'].hp,0);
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
