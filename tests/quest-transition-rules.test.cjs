'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const rules=require('../public/quest-transition-rules-33626.js');
const clone=v=>structuredClone(v);
function fixture(){
 const before={partyHeroes:['Rowan','Garruk'],round:10,phase:'Hero Phase',gold:75,reputation:3,xp:{Rowan:250,Garruk:175},levels:{Rowan:3,Garruk:2},inventory:{Rowan:[{id:'LT001',key:'loot:LT001',kind:'loot',qty:1}],Garruk:[]},equipped:{Rowan:{Weapon:'EQ999',Accessory:[]},Garruk:{Weapon:'EQ130',Armor:'EQ137',Accessory:['EQ140']}},partyQuestItems:['LT030'],lootDeck:['LT001'],lootDiscard:[],equipmentDecks:{Common:['EQ003']},heroKills3259:{Rowan:9,Garruk:8},heroRuntimeStates:{Rowan:{hp:0,actions:0,x:2,y:1,conditions:[]},Garruk:{hp:4,actions:0,x:1,y:0,conditions:[]}},campaign:{currentQuest:'Q001',activeEvent:'WE001',day:2,instanceId32537:'TEST-CAMPAIGN',downtime:true,questStatus:{Q001:'Completed',Q002:'Available'},history:[{quest:'Q001',outcome:'Completed'}],lastQuestOutcome:{quest:'Q001',outcome:'Completed'},heroFates:{Rowan:{status:'Lost'},Garruk:{status:'Active'}},q001:{resolved:true,captainDefeated:true}}};
 const next=clone(before);Object.assign(next,rules.canonicalResources(before,'Q002').values);next.round=1;next.tiles={'0,0':{id:'L000',name:'Stonebrook',enemies:[]}};next.pool=[{id:'L001'},{id:'L004'}];next.campaign.currentQuest='Q002';next.campaign.downtime=false;next.campaign.q002={resolved:false,wagons:[]};
 for(const [h,st]of Object.entries(next.heroRuntimeStates)){st.x=0;st.y=0;st.hp=rules.starting(h).maxHp;st.actions=3}
 return {before,state:{game:next,pending:{pEnc:{card:{id:'EN004'}}}},cmd:{id:'TEST-NEXT-QUEST',fromQuest:'Q001',quest:'Q002',baseRevision:10}};
}
test('Lost runtime Hero restarts at Level1 with authored gear/potion; survivor progression and resources stay canonical',()=>{
 const {before,state,cmd}=fixture(),original=clone(before),result=rules.validate(before,state,cmd);assert.equal(result.error,undefined);const g=result.state.game;
 assert.deepEqual(before,original);assert.equal(g.round,1);assert.deepEqual(Object.keys(g.tiles),['0,0']);assert.equal(g.heroRuntimeStates.Rowan.hp,9);assert.equal(g.heroRuntimeStates.Garruk.hp,12);assert.equal(g.heroRuntimeStates.Rowan.actions,0);assert.equal(g.heroRuntimeStates.Garruk.actions,0);
 assert.equal(g.levels.Rowan,1);assert.equal(g.xp.Rowan,0);assert.equal(g.levels.Garruk,2);assert.equal(g.xp.Garruk,175);assert.equal(g.gold,75);assert.equal(g.reputation,3);assert.deepEqual(g.inventory.Rowan,[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);assert.deepEqual(g.inventory.Garruk,[]);assert.equal(g.equipped.Rowan.Weapon,'EQ045');assert.equal(g.campaign.heroFates.Rowan.status,'Replacement');assert.equal(g.campaign.heroFates.Rowan.quest,'Q002');assert.equal(result.state.pending.pEnc,null);
});
test('authored full Health setup keeps survivor EQ097 maximum without inventing a new Potion',()=>{
 const {before,state,cmd}=fixture();before.equipped.Garruk.Accessory=['EQ097'];state.game.equipped.Garruk.Accessory=['EQ097'];state.game.heroRuntimeStates.Garruk.maxHp=999;
 const g=rules.validate(before,state,cmd).state.game;assert.equal(g.heroRuntimeStates.Garruk.hp,14);assert.equal(g.heroRuntimeStates.Garruk.maxHp,12);assert.deepEqual(g.inventory.Garruk,[]);
});
test('starting a Quest cannot mint Gold/Reputation/progression/items/gear or consume persistent decks',()=>{
 for(const change of [g=>g.gold++,g=>g.reputation++,g=>g.xp.Garruk++,g=>g.levels.Garruk++,g=>g.inventory.Garruk.push({key:'loot:LT002',id:'LT002',kind:'loot',qty:1}),g=>g.equipped.Garruk.Weapon='EQ001',g=>g.partyQuestItems.push('LT031'),g=>g.lootDeck.pop(),g=>g.equipmentDecks.Common.pop()]){const {before,state,cmd}=fixture();change(state.game);assert.match(rules.validate(before,state,cmd).error,/cannot change campaign/)}
});
test('campaign identity, quest availability, party, board and setup phase are validated before mutation',()=>{
 for(const change of [g=>g.campaign.instanceId32537='OTHER',g=>g.campaign.activeEvent='WE002',g=>g.campaign.day++,g=>g.partyHeroes.push('Aldric'),g=>g.round=10,g=>g.phase='Enemy Phase',g=>g.tiles['1,0']={id:'L004'},g=>g.tiles['0,0'].enemies.push({hp:1}),g=>g.pool.push({id:'L001'})]){const {before,state,cmd}=fixture();change(state.game);assert.ok(rules.validate(before,state,cmd).error)}
 const {before,state,cmd}=fixture();before.campaign.questStatus.Q002='Completed';assert.ok(rules.validate(before,state,cmd).error);before.campaign.questStatus.Q002='Available';cmd.fromQuest='Q003';assert.ok(rules.validate(before,state,cmd).error);
});
test('new Quest cannot forge completion history/reward receipts or change previous quest objectives',()=>{
 for(const field of ['history','questStatus','lastQuestOutcome','questRewardReceipts33622','questRewardEquipmentOwed33622','factionReputation3342']){const {before,state,cmd}=fixture();state.game.campaign[field]={forged:true};assert.ok(rules.validate(before,state,cmd).error)}
 const {before,state,cmd}=fixture();state.game.campaign.q001={resolved:false,captainDefeated:false};const result=rules.validate(before,state,cmd);assert.deepEqual(result.state.game.campaign.q001,before.campaign.q001);
});
test('all16 authored starting loadouts are independent values and HP cannot be client-inflated',()=>{
 const names=['Aldric','Lyra','Elara','Vaelis','Rowan','Seraphine','Thorne','Cassian','Kael','Mira','Malachar','Garruk','Veyra','Mordren','Lucien','Asha'];
 for(const hero of names){const spec=rules.starting(hero);assert.ok(spec.maxHp>0);spec.equipment.Accessory.push('FORGED');assert.ok(!rules.starting(hero).equipment.Accessory.includes('FORGED'));assert.equal(rules.maxHealth({equipped:{}},hero),spec.maxHp)}
});
test('prototype keys and excessive depth are refused with one canonical browser module',()=>{
 const {before,state,cmd}=fixture();state.game.bad=JSON.parse('{"__proto__":{"admin":true}}');assert.ok(rules.validate(before,state,cmd).error);delete state.game.bad;let nested=state.game;for(let i=0;i<65;i++)nested=nested.deep={};assert.match(rules.validate(before,state,cmd).error,/Unsafe/);assert.equal(fs.existsSync('quest-transition-rules-33626.js'),false);
});

test('new Quest clears scoped cooldown stamps and permits only authored completed World Event advances',()=>{
 const {before,state,cmd}=fixture();before.campaign.levelRuntime3360={quest:'Q001',hero:{Garruk:{round:{bloodrage:10},used:{old:true}}}};state.game.campaign.levelRuntime3360=clone(before.campaign.levelRuntime3360);const g=rules.validate(before,state,cmd).state.game;assert.deepEqual(g.campaign.levelRuntime3360,{quest:'Q002',hero:{},groupDamage:{},round:0,roundStart:{}});
 before.campaign.questStatus.Q002='Completed';const advanced=clone(before);advanced.campaign.activeEvent='WE002';advanced.campaign.currentQuest='Q004';advanced.campaign.day=1;const spec=id=>({type:id==='Q003'?'Optional':'Main'});assert.equal(rules.worldEventAdvance(before,advanced,spec),true);before.campaign.questStatus.Q002='Available';assert.equal(rules.worldEventAdvance(before,advanced,spec),false);
});

test('Aldric Battle Ready is derived after persistent level restoration and old harmful statuses are removed',()=>{
 const {before,state,cmd}=fixture();before.partyHeroes.push('Aldric');state.game.partyHeroes.push('Aldric');before.hp=2;before.xp.Aldric=100;before.levels.Aldric=2;before.inventory.Aldric=[];before.equipped.Aldric=rules.starting('Aldric').equipment;state.game.xp.Aldric=100;state.game.levels.Aldric=2;state.game.inventory.Aldric=[];state.game.equipped.Aldric=rules.starting('Aldric').equipment;state.game.hero={x:0,y:0};state.game.hp=14;state.game.conditions=['Poisoned'];const g=rules.validate(before,state,cmd).state.game;assert.deepEqual(g.conditions,['Guarded']);assert.equal(g.hp,14);assert.equal(g.actions,0);
});

test('browser empty faction-map normalization is allowed but nonzero faction changes are refused',()=>{
 const {before,state,cmd}=fixture();state.game.campaign.factionReputation3342={};assert.equal(rules.validate(before,state,cmd).error,undefined);state.game.campaign.factionReputation3342={stonebrook:1};assert.ok(rules.validate(before,state,cmd).error);
});

test('LT149 grants one canonical Ascendance Token, including repeated preparation, with its existing receipt',()=>{
 const {before,state,cmd}=fixture();before.inventory.Garruk=[{kind:'loot',id:'LT149',qty:2}];state.game.inventory.Garruk=clone(before.inventory.Garruk);before.campaign.usesAscendanceTokens=true;before.campaign.ascendanceTokens=7;state.game.campaign.ascendanceTokens=999;
 const first=rules.validate(before,state,cmd);assert.equal(first.error,undefined);assert.equal(first.state.game.campaign.ascendanceTokens,8);assert.equal(first.state.game.relicShardQuest33612['Q002:2:0'],true);
 const second=rules.validate(before,first.state,cmd);assert.equal(second.state.game.campaign.ascendanceTokens,8);
 before.relicShardQuest33612={'Q002:2:0':true};const used=rules.validate(before,state,cmd);assert.equal(used.state.game.campaign.ascendanceTokens,7);
});

test('LT149 requires retained party loot ownership and never grants both the card and Token alternatives',()=>{
 for(const source of ['none','Lost','zero','not-loot']){
  const {before,state,cmd}=fixture();before.campaign.usesAscendanceTokens=true;before.campaign.ascendanceTokens=7;
  if(source==='Lost')before.inventory.Rowan=[{kind:'loot',id:'LT149',qty:1}];
  if(source==='zero')before.inventory.Garruk=[{kind:'loot',id:'LT149',qty:0}];
  if(source==='not-loot')before.inventory.Garruk=[{kind:'equipment',id:'LT149',qty:1}];
  state.game.inventory=clone(rules.canonicalResources(before,cmd.quest).values.inventory);const out=rules.validate(before,state,cmd);assert.equal(out.error,undefined);assert.equal(out.state.game.campaign.ascendanceTokens,7,source);assert.equal(out.state.game.relicShardQuest33612,undefined,source);
 }
 const {before,state,cmd}=fixture();before.inventory.Garruk=[{kind:'loot',id:'LT149',qty:1}];state.game.inventory.Garruk=clone(before.inventory.Garruk);before.campaign.usesAscendanceTokens=false;before.campaign.ascendanceTokens=7;
 const actor=state.game.heroRuntimeStates.Garruk;
 actor.hand=Array.from({length:5},(_,i)=>({id:'H012-001',uid:`opening-${i}`}));
 const extra={id:'H012-002',uid:'actual-top'},next={id:'H012-003',uid:'actual-next'};
 actor.deck=[extra,next];actor.discard=[];
 const original=clone(state),result=rules.validate(before,state,cmd);assert.equal(result.error,undefined);
 const out=result.state.game;assert.equal(out.campaign.ascendanceTokens,7);
 assert.deepEqual(out.heroRuntimeStates.Garruk.hand,[...actor.hand,extra]);
 assert.deepEqual(out.heroRuntimeStates.Garruk.deck,[next]);
 assert.deepEqual(out.inventory.Garruk,before.inventory.Garruk);
 assert.equal(out.relicShardQuest33612['Q002:2:0'],true);
 assert.deepEqual(state,original);
 const oldBrowser=rules.validate(before,result.state,cmd);assert.equal(oldBrowser.error,undefined);
 assert.deepEqual(oldBrowser.state.game.heroRuntimeStates.Garruk,out.heroRuntimeStates.Garruk);
 actor.deck=[extra,extra];assert.match(rules.validate(before,state,cmd).error,/one exact Hero card/);
});


test('LT149 never grants its opening Token or draw for Optional and Final Quests',()=>{
 for(const quest of ['Q003','Q012','Q024','Q072'])for(const tokens of [false,true]){
  const {before,state}=fixture(),actor=state.game.heroRuntimeStates.Garruk;
  before.inventory.Garruk=[{id:'LT149',kind:'loot',qty:1}];before.campaign.usesAscendanceTokens=tokens;before.campaign.ascendanceTokens=7;
  actor.hand=Array.from({length:6},(_,i)=>({id:'H012-001',uid:`opening-${i}`}));actor.deck=[{id:'H012-002',uid:'top'}];
  const staleExtra=actor.hand[5],result=rules.applyShardSetup(before,state.game,quest);
  assert.deepEqual(result,{shardOwner:'Garruk',shardToken:false,shardDraw:0});
  assert.equal(state.game.campaign.ascendanceTokens,7);assert.equal(state.game.relicShardQuest33612,undefined);
  assert.equal(actor.hand.length,5);assert.equal(actor.deck[0],staleExtra);
 }
});

function regionalFixture(quest){
 const f=fixture(),previous='Q'+String(Number(quest.slice(1))-1).padStart(3,'0'),event='WE'+String(Math.floor((Number(quest.slice(1))-1)/3)+1).padStart(3,'0');
 f.before.campaign.currentQuest=previous;f.before.campaign.activeEvent=event;f.before.campaign.questStatus={[previous]:'Completed',[quest]:'Available'};f.state.game.campaign=clone(f.before.campaign);f.state.game.campaign.currentQuest=quest;f.state.game.campaign.downtime=false;f.cmd.fromQuest=previous;f.cmd.quest=quest;f.state.game.tiles['0,0'].id=rules.startingLocation(quest);return f;
}

function tempestQuestFixture(quest,count){
 const f=regionalFixture(quest),{before,state}=f,game=state.game;
 const heroes=['Rowan','Garruk','Mira','Asha'].slice(0,count);
 before.partyHeroes=heroes;game.partyHeroes=[...heroes];
 before.campaign.heroFates={};game.campaign.heroFates={};
 for(const h of heroes)game.heroRuntimeStates[h]={x:0,y:0,hp:rules.starting(h).maxHp};
 Object.assign(game,rules.canonicalResources(before,quest).values);
 return f;
}
test('Q056 reserves Beacon Vault, scales the Lighthouse guards, and always includes a Vault segment',()=>{
 const catalog=require('../server/encounter-core-enemies-v1070.js');
 for(const count of [1,2,3,4]){
  const {before,state,cmd}=tempestQuestFixture('Q056',count),game=state.game;
  const vault={id:'L188',name:'Beacon Vault',terrain:'Ruins',required:'Broken Lighthouse',
   edges:{N:1,E:1,S:1,W:0},visited:false,searchCount:0,enemies:[]};
  const plan=rules.beaconSetup(before,vault),enemyIds=['E093',...(count>=3?['E098']:[]),...(count>=4?['E103']:[])];
  game.campaign.c56Quest=plan.quest;
  game.pool=['L179','L186','L189'].map(id=>({id}));
  game.tiles={'0,0':{id:'L187',name:'Broken Lighthouse',terrain:'Coast',visited:true,
   enemies:enemyIds.map(enemyId=>({...clone(catalog[enemyId]),enemyId,conditions:[]}))}};
  const opened=rules.validate(before,state,cmd);
  assert.equal(opened.error,undefined);
  assert.deepEqual(opened.state.game.tiles['0,0'].enemies.map(enemy=>enemy.enemyId),enemyIds);
  assert.deepEqual(Object.keys(opened.state.game.campaign.c56Quest.objectives),['L187#0',...(count>1?['L187#1']:[]),'L188#0']);
  assert.equal(opened.state.game.campaign.c56Quest.flags.gated.L188.c56GateNeed,1);
  for(const change of [g=>g.tiles['0,0'].enemies.pop(),g=>g.pool.push(vault),g=>g.campaign.c56Quest.objectives['L188#0'].hp=0]){
   const altered=clone(state);change(altered.game);assert.match(rules.validate(before,altered,cmd).error,/Q056/);
  }
 }
});
test('Q057 keeps Trench enemies off the opening board and applies the earned Beacon Lens to one Anchor',()=>{
 for(const count of [1,2])for(const withLens of [false,true]){
  const {before,state,cmd}=tempestQuestFixture('Q057',count),game=state.game;
  if(withLens){before.partyQuestItems.push('LT182');game.partyQuestItems.push('LT182')}
  game.campaign.c56Quest=rules.chainsSetup(before).quest;
  game.pool=['L185','L186','L188','L190','L191'].map(id=>({id}));
  game.tiles={'0,0':{id:'L189',name:'Leviathan Chainworks',terrain:'Ruins',visited:true,enemies:[]}};
  const opened=rules.validate(before,state,cmd);
  assert.equal(opened.error,undefined);
  const anchors=opened.state.game.campaign.c56Quest.objectives;
  assert.deepEqual(Object.keys(anchors),['L189#0','L189#1','L190#0',...(count>1?['L190#1']:[])]);
  assert.deepEqual(Object.values(anchors).map(anchor=>anchor.hp),[withLens?1:2,2,2,...(count>1?[2]:[])]);
  assert.equal(anchors['L189#0'].headStartByLT182,withLens?true:undefined);
  const altered=clone(state);altered.game.campaign.c56Quest.objectives['L189#1'].hp=1;
  assert.match(rules.validate(before,altered,cmd).error,/earned Beacon Lens/);
 }
});

test('Q058 opens at Crisis 0 with four authored Sites and a free solo selection',()=>{
 for(const count of [1,4]){
  const {before,state,cmd}=tempestQuestFixture('Q058',count),game=state.game;
  game.campaign.c56Quest=rules.highTideSetup(before).quest;
  game.pool=['L163','L164','L165','L166','L167','L193'].map(id=>({id}));
  game.tiles={'0,0':{id:'L162',name:'Ashenport',terrain:'Urban',visited:true,enemies:[]}};
  const opened=rules.validate(before,state,cmd);
  assert.equal(opened.error,undefined);
  const quest=opened.state.game.campaign.c56Quest;
  assert.deepEqual(quest.counters,{crisis:0,savedSites:0});
  assert.deepEqual(Object.keys(quest.objectives),['L163#0','L164#0','L165#0','L166#0']);
  assert.deepEqual(quest.flags.q058ChosenSites,count===1?null:['L163','L164','L165','L166']);
  for(const change of [
   g=>g.campaign.c56Quest.objectives['L163#0'].hp=0,
   g=>g.campaign.c56Quest.counters.crisis=1,
   g=>g.pool.pop(),
  ]){
   const altered=clone(state);change(altered.game);
   assert.match(rules.validate(before,altered,cmd).error,/Q058/);
  }
 }
});

function shatteredDeepFixture(){
 const f=tempestQuestFixture('Q059',2),{before,state}=f,game=state.game;
 const fresh={visited:false,searchCount:0,enc:false,enemies:[]};
 const gate={...fresh,id:'L197',name:'Deepheart Gate',terrain:'Ruins',required:'Q059 gate condition',edges:{N:1,E:0,S:1,W:1}};
 const heart={...fresh,id:'L198',name:'Leviathan Heart',terrain:'Abyssal',required:'Deepheart Gate',edges:{N:1,E:1,S:0,W:1}};
 game.campaign.c56Quest=rules.shatteredDeepSetup(before,gate,heart).quest;
 game.pool=['L195','L196'].map(id=>({id}));
 game.tiles={'0,0':{id:'L194',name:'Shattered Deep Approach',terrain:'Sea',visited:true,enemies:[]}};
 return {...f,gate,heart};
}

test('Q059 reserves the Gate and Heart, applies only earned Chain Sigils, and gates Q060',()=>{
 for(const withSigil of [false,true]){
  const {before,state,cmd,gate,heart}=shatteredDeepFixture(),game=state.game;
  if(withSigil){
   before.inventory.Garruk.push({key:'loot:LT183',id:'LT183',kind:'loot',qty:1});
   game.inventory=clone(rules.canonicalResources(before,cmd.quest).values.inventory);
  }
  game.campaign.c56Quest=rules.shatteredDeepSetup(before,gate,heart).quest;
  const opened=rules.validate(before,state,cmd);
  assert.equal(opened.error,undefined);
  const quest=opened.state.game.campaign.c56Quest;
  assert.equal(quest.counters.descent,0);
  assert.equal(quest.flags.q059RouteNeed,withSigil?2:3);
  assert.equal(quest.flags.gated.L197.c56GateNeed,withSigil?2:3);
  assert.equal(quest.flags.gated.L198.c56GateNeed,1);
  for(const change of [
   g=>g.campaign.c56Quest.flags.gated.L198.required='Shattered Deep Approach',
   g=>g.campaign.c56Quest.flags.gated.L197.c56GateNeed=1,
   g=>g.pool.push(heart),
  ]){
   const altered=clone(state);change(altered.game);
   assert.match(rules.validate(before,altered,cmd).error,/Q059/);
  }
  assert.equal(rules.available(game,'Q060'),false);
  game.campaign.questStatus.Q059='Completed';
  assert.equal(rules.available(game,'Q060'),true);
 }
});
test('Q059 applies a failed WE019 opening penalty once and preserves its extra Chainwarden',()=>{
 for(const legacy of [false,true]){
  const {before,state,cmd}=shatteredDeepFixture(),game=state.game,c=before.campaign;
  c.c5Doomtide=5;
  if(legacy)c.effects=['WE019 penalty: add one Chainwarden Golem'];
  else before.worldEventAuthority33627={settlements:{[c.instanceId32537+'|WE019']:{required:false}}};
  assert.match(rules.validate(before,state,cmd).error,/Chainwarden Golem/);
  const enemy=require('../server/encounter-core-enemies-v1070.js').E103;
  game.tiles['0,0'].enemies.push({...clone(enemy),enemyId:'E103',conditions:[]});
  const opened=rules.validate(before,state,cmd);
  assert.equal(opened.error,undefined);
  assert.equal(opened.state.game.campaign.c5Doomtide,6);
  assert.equal(opened.state.game.campaign.c5ShatteredDeepChainwarden,true);
  assert.deepEqual(opened.state.game.tiles['0,0'].enemies.map(en=>en.enemyId),['E103']);
  c.c5Doomtide=6;c.c5ShatteredDeepChainwarden=true;
  assert.equal(rules.validate(before,state,cmd).state.game.campaign.c5Doomtide,6);
 }
});

function drownedTideFixture(count,prepare=()=>{}){
 const fixture=tempestQuestFixture('Q060',count),{before,state}=fixture,game=state.game;
 prepare(before);
 const setup=rules.drownedTideSetup(before);
 const enemies=require('../server/encounter-core-enemies-v1070.js');
 Object.assign(game,rules.canonicalResources(before,'Q060').values);
 game.campaign=clone(before.campaign);game.campaign.currentQuest='Q060';game.campaign.downtime=false;
 game.campaign.c56Quest=setup.quest;
 game.pool=['L197','L196'].map(id=>({id}));
 game.tiles={'0,0':{id:'L198',name:'Leviathan Heart',terrain:'Abyssal',visited:true,
  enemies:setup.enemyIds.map(enemyId=>({...clone(enemies[enemyId]),enemyId,conditions:[]}))}};
 return fixture;
}

test('Q060 accepts the authored finale from a completed Q059 for each party size and final Doomtide tier',()=>{
 const base=[['E105','E104'],['E105','E104','E103'],['E105','E104','E103','E104'],['E105','E104','E103','E104','E103']];
 for(const count of [1,2,3,4])for(const track of [0,2,3,5,6,7,8]){
  const {before,state,cmd}=drownedTideFixture(count,before=>{before.campaign.c5Doomtide=track});
  const accepted=rules.validate(before,state,cmd);
  assert.equal(accepted.error,undefined);
  const g=accepted.state.game,q=g.campaign.c56Quest;
  const ids=base[count-1];
  const expected=track<=2?ids.filter((_,index)=>index!==1):
   track===8?[...ids,'E103','E104']:track>=6?[...ids,'E104']:ids;
  assert.deepEqual(g.tiles['0,0'].enemies.map(e=>e.enemyId),expected);
  assert.equal(q.flags.q060PartySize,count);
  assert.equal(q.flags.effectiveFinalTrack,track);
  assert.deepEqual(Object.values(q.objectives).map(chain=>[chain.hp,chain.max]),count===1?[[2,2],[2,2]]:[[2,2],[2,2],[2,2]]);
 }
});

test('Q060 applies earned Ashenport and prior-route aids, uses finite stock, and refuses forged setup',()=>{
 const {before,state,cmd}=drownedTideFixture(3,before=>{
  before.lootDeck=['LT002','LT001','LT002'];
  before.partyQuestItems.push('LT182','LT183');
  Object.assign(before.campaign,{c5Doomtide:8,c5SavedSites:['L164','L165','L166'],c5SwiftDescent:true});
 });
 const opened=rules.validate(before,state,cmd);
 assert.equal(opened.error,undefined);
 const g=opened.state.game,q=g.campaign.c56Quest;
 assert.equal(g.campaign.c5Doomtide,8);
 assert.equal(q.flags.effectiveFinalTrack,7);
 assert.deepEqual(q.flags.q060Aids,{admiralty:false,freewake:true,beaconChapel:true,beaconLens:true,chainSigil:true,swiftDescent:true});
 assert.deepEqual(g.tiles['0,0'].enemies.map(e=>e.enemyId),['E105','E103','E104','E104']);
 assert.deepEqual(Object.values(q.objectives).map(chain=>chain.hp),[1,2,2]);
 assert.equal(q.objectives['L198#0'].headStartByLT183,true);
 assert.deepEqual(g.lootDeck,['LT001']);
 assert.deepEqual(g.partyHeroes.map(hero=>g.inventory[hero]?.find(r=>r.id==='LT002')?.qty||0),[1,1,0]);
 assert.ok(g.partyHeroes.every(hero=>g.heroRuntimeStates[hero].conditions.includes('Guarded')));
 for(const change of [
  g=>g.campaign.c56Quest.objectives['L198#0'].hp=0,
  g=>g.campaign.c56Quest.flags.q060Aids.admiralty=true,
  g=>g.campaign.c56Quest.flags.transformed=true,
  g=>g.tiles['0,0'].enemies.shift(),
  g=>g.pool.push({id:'L195'}),
  g=>g.inventory.Rowan[0].qty++,
 ]){
  const altered=clone(state);change(altered.game);
  assert.ok(rules.validate(before,altered,cmd).error);
 }
 const hall=drownedTideFixture(2,before=>{before.campaign.c5SavedSites=['L163'];before.campaign.c5Doomtide=5});
 const hallOpened=rules.validate(hall.before,hall.state,hall.cmd);
 assert.equal(hallOpened.error,undefined);
 assert.equal(hallOpened.state.game.campaign.c56Quest.flags.q060Aids.admiralty,true);
 assert.deepEqual(hallOpened.state.game.tiles['0,0'].enemies.map(e=>e.enemyId),['E105','E104','E103']);
});

for(const quest of ['Q010','Q011','Q012']){
 test(`${quest} total party defeat closes WE004 once without advancing, resetting or granting victory`,()=>{
  const {before}=fixture();
  Object.assign(before.campaign,{currentQuest:quest,activeEvent:'WE004',day:3,downtime:false,history:[],
   questStatus:{Q010:'Available',Q011:'Available',Q012:'Available'},heroFates:{},
   genericQuest:{id:quest,resolved:false,counters:{}}});
  delete before.campaign.lastQuestOutcome;
  before.tiles={'1,0':{id:'L020',enemies:[]}};before.pool=[{id:'L017'}];
  assert.equal(rules.finishGoblinUprisingDefeat(before),false);
  const defeated=clone(before);
  for(const hero of defeated.partyHeroes)defeated.heroRuntimeStates[hero].hp=0;
  assert.equal(rules.validateGoblinUprisingDefeat(before,defeated,{phaseResult:true,allowPendingDefeat:true}),null);
  assert.match(rules.validateGoblinUprisingDefeat(before,defeated,{phaseResult:true}),/after every party Hero/);
  assert.equal(rules.finishGoblinUprisingDefeat(defeated,{now:()=> '2026-12-06T01:00:00Z'}),true);
  const result=clone(defeated);
  assert.equal(rules.finishGoblinUprisingDefeat(defeated),false);
  assert.deepEqual(defeated,result);
  assert.equal(result.campaign.campaignEnded,true);
  assert.equal(result.campaign.questStatus[quest],'Failed');
  assert.equal(result.campaign.history.length,1);
  assert.deepEqual(result.campaign.lastQuestOutcome,{quest,outcome:'Failed',day:3,goblinUprisingDefeat1061:true});
  assert.equal(result.campaign.downtime,true);
  assert.equal(result.campaign.day,3);
  assert.equal(result.round,10);
  assert.deepEqual(result.tiles,before.tiles);
  assert.deepEqual(result.pool,before.pool);
  assert.deepEqual(result.xp,before.xp);
  assert.equal(result.gold,before.gold);
  assert.deepEqual(result.partyQuestItems,before.partyQuestItems);
  assert.deepEqual(result.campaign.effects??[],quest==='Q012'?['Stonebrook Falls']:[]);
  assert.equal(rules.available(result,'Q010'),false);
  assert.equal(rules.chapterContinuation(result,'Q025'),null);
  assert.equal(rules.validateGoblinUprisingDefeat(before,result,{phaseResult:true}),null);
  assert.match(rules.validateGoblinUprisingDefeat(before,result),/The room confirms/);
  const forged=clone(result);forged.heroRuntimeStates.Garruk.hp=1;
  assert.match(rules.validateGoblinUprisingDefeat(before,forged,{phaseResult:true}),/after every party Hero/);
  const stale=clone(before);
  rules.preserveGoblinUprisingDefeat(result,stale);
  assert.equal(stale.campaign.campaignEnded,true);
  assert.equal(stale.campaign.questStatus[quest],'Failed');
  assert.deepEqual(result.campaign.history,stale.campaign.history);
 });
}
test('a surviving Hero may still have an ordinary failed Q010 attempt',()=>{
 const {before}=fixture();
 Object.assign(before.campaign,{currentQuest:'Q010',activeEvent:'WE004',day:3,downtime:false,
  questStatus:{Q010:'Available'},history:[]});
 const ordinary=clone(before);
 ordinary.round=1;
 Object.assign(ordinary.campaign,{day:4,downtime:true,lastQuestOutcome:{quest:'Q010',outcome:'Failed',day:3}});
 assert.equal(rules.finishGoblinUprisingDefeat(ordinary),false);
 assert.equal(rules.validateGoblinUprisingDefeat(before,ordinary,{phaseResult:true}),null);
 assert.equal(ordinary.campaign.campaignEnded,undefined);
 assert.equal(rules.available(ordinary,'Q010'),true);
});

test('Q060 records a final defeat once without rebuilding the board or accepting a retreat',()=>{
 const {before,state,cmd}=drownedTideFixture(2,before=>{
  before.campaign.c5Doomtide=6;before.campaign.c5SavedSites=['L164','L166'];
  before.campaign.factionReputation3342={beaconOrder:2};
 });
 const opening=rules.validate(before,state,cmd).state.game;
 assert.equal(rules.finishDrownedTideDefeat(opening),false);
 const defeated=clone(opening);defeated.round=3;defeated.phase='Enemy Phase';
 for(const hero of defeated.partyHeroes)defeated.heroRuntimeStates[hero].hp=0;
 assert.equal(rules.finishDrownedTideDefeat(defeated,{now:()=> '2026-12-02T10:00:00Z'}),true);
 assert.equal(rules.finishDrownedTideDefeat(defeated),false);
 assert.equal(defeated.round,3);
 assert.equal(defeated.phase,'Hero Phase');
 assert.deepEqual(defeated.tiles,opening.tiles);
 assert.equal(defeated.campaign.day,opening.campaign.day);
 assert.equal(defeated.campaign.questStatus.Q060,'Failed');
 assert.equal(defeated.campaign.campaignEnded,true);
 assert.deepEqual(defeated.campaign.c5FinaleState,{finalDoomtide:6,savedSites:['L164','L166'],
  factionReputation:{beaconOrder:2},serikFate:null,leviathanOutcome:null});
 assert.deepEqual(defeated.campaign.lastQuestOutcome,{quest:'Q060',outcome:'Failed',day:opening.campaign.day,q060Defeat:true});
 assert.equal(defeated.campaign.history.length,opening.campaign.history.length+1);
 assert.equal(rules.validateDrownedTideOutcome(opening,defeated,{phaseResult:true}),null);
 assert.match(rules.validateDrownedTideOutcome(opening,defeated),/room confirms a final defeat/);
 for(const change of [
  g=>g.heroRuntimeStates.Rowan.hp=1,
  g=>g.campaign.history.push(g.campaign.history.at(-1)),
  g=>g.campaign.lastQuestOutcome.outcome='Retreated',
  g=>g.campaign.c5FinaleState.savedSites.push('L163'),
 ]){
  const forged=clone(defeated);change(forged);
  assert.match(rules.validateDrownedTideOutcome(opening,forged,{phaseResult:true}),/every party Hero is defeated/);
 }
 assert.deepEqual(defeated.xp,opening.xp);
 assert.deepEqual(defeated.partyQuestItems,opening.partyQuestItems);
});

function maelstromFixture(){
 const fixture=regionalFixture('Q055'),{before,state}=fixture,game=state.game;
 before.campaign.c5Doomtide=5;
 const chainworks={id:'L189',name:'Leviathan Chainworks',terrain:'Ruins',required:'Maelstrom Rim',
  edges:{N:1,E:0,S:1,W:1},visited:false,searchCount:0,enemies:[]};
 Object.assign(game,{tiles:{'0,0':{id:'L179',name:'Stormwatch Isle',terrain:'Coast',visited:true,enemies:[]}},
  pool:['L180','L185','L186','L187'].map(id=>({id}))});
 game.campaign.c56Quest=rules.maelstromSetup(before,chainworks).quest;
 return fixture;
}
test('Q055 opens at Stormwatch Isle at Storm 0 with the authored route pool and one gated Chainworks card',()=>{
 const {before,state,cmd}=maelstromFixture();
 const result=rules.validate(before,state,cmd);
 assert.equal(result.error,undefined);
 assert.equal(result.state.game.campaign.c5Doomtide,5);
 assert.deepEqual(result.state.game.campaign.c56Quest,state.game.campaign.c56Quest);
 for(const change of [
  g=>g.campaign.c56Quest.counters.storm=1,
  g=>g.campaign.c56Quest.flags.gated.L189.c56GateNeed=2,
  g=>g.campaign.c56Quest.flags.revealed.L186=true,
  g=>g.campaign.c56Quest.flags.gated.L189.required='Stormwatch Isle',
  g=>g.pool.push(g.campaign.c56Quest.flags.gated.L189),
  g=>g.tiles['0,0'].enemies.push({enemyId:'E104'}),
 ]){
  const altered=clone(state);change(altered.game);
  assert.match(rules.validate(before,altered,cmd).error,/Q055/);
 }
});
test('Q055 carries the prior WE018 Doomtide penalty once and opens with its extra Tempest Herald',()=>{
 const {before,state,cmd}=maelstromFixture(),game=state.game,c=before.campaign;
 before.worldEventAuthority33627={settlements:{[c.instanceId32537+'|WE018']:{required:false}}};
 const herald=require('../server/encounter-core-enemies-v1070.js').E104;
 assert.deepEqual(rules.maelstromSetup(before,game.campaign.c56Quest.flags.gated.L189).enemyIds,['E104']);
 assert.match(rules.validate(before,state,cmd).error,/Tempest Herald/);
 game.tiles['0,0'].enemies.push({...clone(herald),enemyId:'E104',conditions:[]});
 const accepted=rules.validate(before,state,cmd);
 assert.equal(accepted.error,undefined);
 assert.equal(accepted.state.game.campaign.c5Doomtide,6);
 assert.equal(accepted.state.game.campaign.c5MaelstromTempestHerald,true);
 assert.deepEqual(accepted.state.game.tiles['0,0'].enemies.map(e=>e.enemyId),['E104']);
 c.c5Doomtide=6;c.c5MaelstromTempestHerald=true;
 assert.equal(rules.validate(before,state,cmd).state.game.campaign.c5Doomtide,6);
});

test('Q020 binds its fixed Hollow Knight and Seal Locks to the authored opening',()=>{
 const canonical=require('../server/party-resource-enemies-v1058.js').E044;
 for(const count of [1,2]){
  const {before,state,cmd}=regionalFixture('Q020');
  if(count===1){before.partyHeroes.pop();state.game.partyHeroes.pop()}
  const locks=count===1?2:3,opening=state.game.tiles['0,0'];
  opening.enemies=[{...clone(canonical),roomEnemyId3301:'client-pick',enemyState1074:{phase:'fake'}}];
  state.game.campaign.genericQuest={id:'Q020',resolved:false,revealed:{},counters:{locks},flags:{setup:true}};
  const accepted=rules.validate(before,state,cmd);assert.equal(accepted.error,undefined);
  assert.deepEqual(accepted.state.game.campaign.genericQuest,state.game.campaign.genericQuest);
  const saved=accepted.state.game.tiles['0,0'].enemies[0];
  assert.equal(saved.enemyId,'E044');assert.equal(saved.hp,18);assert.equal(saved.armor,3);
  assert.equal(saved.roomEnemyId3301,undefined);assert.equal(saved.enemyState1074,undefined);
  for(const change of [
   game=>game.tiles['0,0'].enemies.pop(),
   game=>game.tiles['0,0'].enemies.push(clone(canonical)),
   game=>game.tiles['0,0'].enemies[0].enemyId='E041',
   game=>game.tiles['0,0'].enemies[0].hp=1,
   game=>game.tiles['0,0'].enemies[0].conditions=['Stunned'],
   game=>game.campaign.genericQuest.counters.locks=0,
  ]){
   const edited=clone(state);change(edited.game);
   assert.match(rules.validate(before,edited,cmd).error,/authored/);
  }
 }
});

function sanctumFixture(count,districts={},seal=null){
 const f=regionalFixture('Q024');
 const heroes=['Rowan','Garruk','Mira','Asha'].slice(0,count);
 f.before.partyHeroes=heroes;
 f.before.campaign.heroFates.Rowan={status:'Active'};
 f.before.heroRuntimeStates.Rowan.hp=5;
 f.before.campaign.c2SavedDistricts=districts;
 if(seal)f.before.partyQuestItems.push(seal);
 f.state.game.partyHeroes=[...heroes];
 for(const hero of heroes)f.state.game.heroRuntimeStates[hero]={x:0,y:0,hp:rules.starting(hero).maxHp};
 f.state.game.campaign.c2SavedDistricts=clone(districts);
 return f;
}
function prepareSanctum(f,ids,counters){
 const catalog=require('../server/encounter-core-enemies-v1070.js');
 Object.assign(f.state.game,rules.canonicalResources(f.before,'Q024').values);
 f.state.game.tiles['0,0'].enemies=ids.map(id=>({...catalog[id],hp:catalog[id].hp+Number(id!=='E049'),max:catalog[id].max+Number(id!=='E049')}));
 f.state.game.campaign.genericQuest={id:'Q024',resolved:false,revealed:{},counters:{...counters,haleStrain:1},flags:{setup:true,haleStrainRound:1,sovereignSurge:false}};
 return f;
}
test('Q024 accepts only the authored Veiled Sanctum setup for one to four Heroes',()=>{
 const rosters=[['E049','E045'],['E049','E046','E045'],['E049','E046','E045','E046'],['E049','E046','E045','E044']];
 for(const [index,ids] of rosters.entries()){
  const wards=index===0?2:3;
  const {before,state,cmd}=prepareSanctum(sanctumFixture(index+1),ids,{wards,wardHp:wards*2,wardHealth:Array(wards).fill(2)});
  const accepted=rules.validate(before,state,cmd);
  assert.equal(accepted.error,undefined);
  assert.deepEqual(accepted.state.game.campaign.genericQuest,state.game.campaign.genericQuest);
  assert.deepEqual(accepted.state.game.tiles['0,0'].enemies.map(e=>e.enemyId),ids);
  for(const edit of [
   g=>g.tiles['0,0'].enemies.push(g.tiles['0,0'].enemies[0]),
   g=>g.tiles['0,0'].enemies[1].hp--,
   g=>g.tiles['0,0'].enemies[0].conditions.push('Stunned'),
   g=>g.campaign.genericQuest.counters.wardHealth[0]--,
   g=>g.campaign.genericQuest.flags.sovereignSurge=true,
  ]){
   const modified=clone(state);edit(modified.game);
   assert.match(rules.validate(before,modified,cmd).error,/authored/);
  }
 }
});

test('Q024 settles prior campaign aid once, including retained legacy rewards and the WE007 penalty',()=>{
 const districts={'Grand Market':true,'Temple Square':true,"Scholar's Row":true};
 const f=sanctumFixture(3,districts,{id:'LT164'});
 const potion={key:'loot:LT002',kind:'loot',id:'LT002',qty:3};
 f.before.inventory.Rowan.push(potion);
 f.before.inventory.Mira=[];
 f.before.lootDeck=['LT001','LT002'];
 prepareSanctum(f,['E049','E046','E045','E046'],{wards:2,wardHp:2,wardHealth:[1,1]});
 const {before,state,cmd}=f;
 state.game.campaign.c2SavedDistricts['Watch Barracks']=true;
 state.game.tiles['0,0'].enemies[0].roomEnemyId3301='client-id';
 const accepted=rules.validate(before,state,cmd);
 assert.equal(accepted.error,undefined);
 const game=accepted.state.game;
 assert.deepEqual(game.campaign.c2SavedDistricts,districts);
 assert.deepEqual(game.inventory.Rowan,[before.inventory.Rowan[0],potion]);
 assert.deepEqual(game.inventory.Garruk,[{...potion,qty:1}]);
 assert.deepEqual(game.inventory.Mira,[]);
 assert.deepEqual(game.lootDeck,['LT001']);
 for(const hero of before.partyHeroes){
  assert.deepEqual(game.heroRuntimeStates[hero].conditions,['Guarded']);
 }
 assert.equal(game.tiles['0,0'].enemies[0].roomEnemyId3301,undefined);
 assert.deepEqual(rules.validate(before,accepted.state,cmd).state.game.inventory,game.inventory);
 const forged=clone(state);forged.game.inventory.Garruk[0].qty++;
 assert.match(rules.validate(before,forged,cmd).error,/inventory/);

 for(const legacy of [false,true]){
  const failed=sanctumFixture(1,{'Watch Barracks':true});
  if(legacy)failed.before.campaign.effects=['WE007 penalty: Q024 begins with 1 additional Crown Ward.'];
  else failed.before.worldEventAuthority33627={settlements:{'TEST-CAMPAIGN|WE007':{event:'WE007',required:false}}};
  prepareSanctum(failed,['E049'],{wards:3,wardHp:6,wardHealth:[2,2,2]});
  assert.equal(rules.validate(failed.before,failed.state,failed.cmd).error,undefined);
  Object.assign(failed.before.campaign.questStatus,{Q019:'Completed',Q020:'Completed',Q021:'Failed'});
  assert.equal(rules.veiledSanctumSetup(failed.before).quest.counters.wards,2);
 }
});

function mountainFixture(count,instability){
 const f=regionalFixture('Q036'),heroes=['Rowan','Garruk','Mira','Asha'].slice(0,count);
 f.before.partyHeroes=heroes;
 f.before.campaign.heroFates.Rowan={status:'Active'};
 f.before.campaign.c3Instability=instability;
 f.before.heroRuntimeStates.Rowan.hp=5;
 for(const hero of heroes)f.before.inventory[hero]=[];
 f.state.game.partyHeroes=[...heroes];
 for(const hero of heroes)f.state.game.heroRuntimeStates[hero]={x:0,y:0,hp:rules.starting(hero).maxHp};
 return f;
}
function prepareMountain(f,ids,wardHealth,bonus=false){
 const catalog=require('../server/encounter-core-enemies-v1070.js');
 Object.assign(f.state.game,rules.canonicalResources(f.before,'Q036').values);
 f.state.game.campaign.questStatus=clone(f.before.campaign.questStatus);
 f.state.game.tiles['0,0'].enemies=ids.map(id=>{
  const enemy=clone(catalog[id]);
  if(id==='E062'&&bonus){enemy.hp++;enemy.max++}
  return enemy;
 });
 const objectives=Object.fromEntries(wardHealth.map((hp,i)=>[`L124#${i}`,{loc:'L124',hp,max:2}]));
 f.state.game.campaign.c34Quest={id:'Q036',resolved:false,counters:{},flags:{optional:{},transformed:false,revealed:{L124:true},...(bonus?{highGroupApplied:true}:{})},objectives};
 return f;
}
test('Q036 validates party scaling and Instability, including Critical Construct Health and finite reinforcements',()=>{
 for(const [size,instability,ids,bonus] of [
  [1,4,['E067','E063'],false],
  [2,2,['E067','E062'],false],
  [3,5,['E067','E063','E062','E064'],false],
  [4,4,['E067','E063','E062','E062'],false],
  [4,6,['E067','E063','E062','E062','E064'],true],
  [2,7,['E067','E063','E062','E064'],true],
  [2,8,['E067','E063','E062','E062','E064'],false],
 ]){
  const {before,state,cmd}=prepareMountain(mountainFixture(size,instability),ids,size===1?[2,2]:[2,2,2],bonus);
  const accepted=rules.validate(before,state,cmd);
  assert.equal(accepted.error,undefined);
  assert.deepEqual(accepted.state.game.campaign.c34Quest,state.game.campaign.c34Quest);
  assert.deepEqual(accepted.state.game.tiles['0,0'].enemies.map(e=>e.enemyId),ids);
  for(const edit of [
   g=>g.tiles['0,0'].enemies.push(g.tiles['0,0'].enemies[0]),
   g=>g.tiles['0,0'].enemies[0].hp--,
   g=>g.campaign.c34Quest.objectives['L124#0'].hp=1,
   g=>g.campaign.c34Quest.flags.transformed=true,
  ]){
   const changed=clone(state);edit(changed.game);
   assert.match(rules.validate(before,changed,cmd).error,/authored/);
  }
 }
});

test('Q036 derives regulated Wards, earned finale aids and limited Clan Ward Potions from the prior campaign',()=>{
 const f=mountainFixture(2,8),{before,state,cmd}=f,c=before.campaign;
 c.c3SavedFacilities={L089:true,L093:true};
 // Retain only the earned Q035 snapshot to exercise a pre-change campaign.
 c.c34Quest={id:'Q035',resolved:true,counters:{descent:5}};
 c.c3HeartstoneHarmonized=true;
 c.questStatus.Q032='Completed';
 assert.deepEqual(rules.mountainHeartSetup(before).enemyIds,['E067','E062','E064']);
 before.worldEventAuthority33627={settlements:{'TEST-CAMPAIGN|WE011':{event:'WE011',all:true}}};
 before.partyQuestItems.push({id:'LT170'});
 before.lootDeck=['LT003','LT002','LT001'];
 prepareMountain(f,['E067','E064'],[1,2,2]);
 state.game.tiles['0,0'].enemies[0].roomEnemyId3301='client-choice';
 state.game.campaign.c3Instability=0;
 const accepted=rules.validate(before,state,cmd);
 assert.equal(accepted.error,undefined);
 const game=accepted.state.game;
 assert.equal(game.campaign.c3Instability,8);
 assert.equal(game.campaign.c3FastDescent,true);
 assert.equal(game.tiles['0,0'].enemies[0].roomEnemyId3301,undefined);
 assert.deepEqual(game.partyQuestItems,before.partyQuestItems);
 assert.deepEqual(game.lootDeck,['LT003','LT001']);
 assert.deepEqual(game.inventory,{Rowan:[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}],Garruk:[]});
 assert.deepEqual(rules.validate(before,accepted.state,cmd).state.game.inventory,game.inventory);
 const modified=clone(state);modified.game.inventory.Garruk.push({key:'loot:LT002',kind:'loot',id:'LT002',qty:1});
 assert.match(rules.validate(before,modified,cmd).error,/inventory/);
 const recovering=clone(before);
 delete recovering.campaign.c3SavedFacilities;
 recovering.campaign.c34Quest={id:'Q034',resolved:true,objectives:{'L093#0':{loc:'L093',hp:0,max:1}}};
 assert.equal(rules.mountainHeartSetup(recovering).clanWard,true);
 const next={campaign:clone(recovering.campaign)};
 rules.applySetupBenefits(recovering,next,'Q035');
 assert.deepEqual(next.campaign.c3SavedFacilities,{L093:true});
});

function bloomFixture(size,blight){
 const f=regionalFixture('Q048');
 const heroes=['Rowan','Garruk','Mira','Asha'].slice(0,size);
 f.before.partyHeroes=heroes;
 f.before.campaign.heroFates.Rowan={status:'Active'};
 f.before.heroRuntimeStates.Rowan.hp=6;
 f.before.campaign.c4Blight=blight;
 for(const hero of heroes)f.before.inventory[hero]=[];
 f.state.game.partyHeroes=[...heroes];
 for(const hero of heroes)f.state.game.heroRuntimeStates[hero]={x:0,y:0,hp:rules.starting(hero).maxHp};
 return f;
}
function prepareBloom(f,ids,hp,boostedId){
 const catalog=require('../server/encounter-core-enemies-v1070.js');
 Object.assign(f.state.game,rules.canonicalResources(f.before,'Q048').values);
 f.state.game.campaign.questStatus=clone(f.before.campaign.questStatus);
 f.state.game.tiles['0,0'].enemies=ids.map(id=>{
  const enemy=clone(catalog[id]);
  if(id===boostedId){enemy.hp++;enemy.max++}
  return enemy;
 });
 const objectives=Object.fromEntries(hp.map((value,i)=>[`L161#${i}`,{loc:'L161',hp:value,max:2}]));
 f.state.game.campaign.c34Quest={id:'Q048',resolved:false,counters:{},flags:{optional:{},transformed:false,
  revealed:{L161:true},...(boostedId?{highGroupApplied:true}:{})},objectives};
 return f;
}
test('Q048 rebuilds the opening Bloom Roots and enemies for every party size and Blight tier',()=>{
 for(const [size,blight,ids,boosted] of [
  [1,4,['E086','E085']],
  [2,2,['E086','E080']],
  [3,5,['E086','E085','E080','E085']],
  [4,6,['E086','E085','E080','E082','E085'],'E085'],
  [2,7,['E086','E085','E080','E085'],'E085'],
  [2,8,['E086','E085','E080','E082','E085']],
 ]){
  const {before,state,cmd}=prepareBloom(bloomFixture(size,blight),ids,size===1?[2,2]:[2,2,2],boosted);
  const result=rules.validate(before,state,cmd);
  assert.equal(result.error,undefined);
  assert.deepEqual(result.state.game.campaign.c34Quest,state.game.campaign.c34Quest);
  assert.deepEqual(result.state.game.tiles['0,0'].enemies.map(e=>[e.enemyId,e.hp]),state.game.tiles['0,0'].enemies.map(e=>[e.enemyId,e.hp]));
  const forged=clone(state);forged.game.campaign.c34Quest.objectives['L161#0'].hp=0;
  assert.match(rules.validate(before,forged,cmd).error,/Bloom Roots/);
  forged.game.campaign.c34Quest.objectives['L161#0'].hp=2;
  forged.game.tiles['0,0'].enemies[0].hp=1;
  assert.match(rules.validate(before,forged,cmd).error,/authored Hollow Bloom enemies/);
 }
});

test('Q048 uses prior site and quest records, one Heartseed damage, and finite Greater Healing Potions',()=>{
 const f=bloomFixture(2,8),{before,state,cmd}=f,c=before.campaign;
 c.c4SavedSites=['L127','L129','L130'];
 c.c4FreeSpiritsAllied=true;
 c.c34Quest={id:'Q047',resolved:true,counters:{pursuit:5}};
 before.partyQuestItems.push({id:'LT176'});
 before.lootDeck=['LT001','LT003','LT002'];
 prepareBloom(f,['E086','E080','E085'],[1,2,2],'E080');
 const result=rules.validate(before,state,cmd);
 assert.equal(result.error,undefined);
 const after=result.state.game;
 assert.equal(after.campaign.c4Blight,8);
 assert.equal(after.campaign.c4SwiftBriarPursuit,true);
 assert.deepEqual(after.inventory.Rowan,[{key:'loot:LT003',kind:'loot',id:'LT003',qty:1}]);
 assert.deepEqual(after.inventory.Garruk,[]);
 assert.deepEqual(after.lootDeck,['LT001','LT002']);
 for(const hero of before.partyHeroes)assert.deepEqual(after.heroRuntimeStates[hero].conditions,['Inspired']);
 assert.deepEqual(rules.validate(before,result.state,cmd).state.game.inventory,after.inventory);
 const legacy=clone(before);
 delete legacy.campaign.c4SavedSites;
 legacy.campaign.c34Quest={id:'Q046',resolved:true,objectives:{'L129#0':{loc:'L129',hp:0,max:1}}};
 const next={campaign:clone(legacy.campaign)};
 rules.applySetupBenefits(legacy,next,'Q047');
 assert.deepEqual(next.campaign.c4SavedSites,['L129']);
});

function breakwaterFixture(size,doomtide){
 const f=regionalFixture('Q052'),heroes=['Rowan','Garruk','Mira','Asha'].slice(0,size);
 f.before.partyHeroes=heroes;
 f.before.campaign.heroFates.Rowan={status:'Active'};
 f.before.heroRuntimeStates.Rowan.hp=6;
 f.before.campaign.c5Doomtide=doomtide;
 f.state.game.partyHeroes=[...heroes];
 for(const hero of heroes)f.state.game.heroRuntimeStates[hero]={x:0,y:0,hp:rules.starting(hero).maxHp};
 return f;
}
function prepareBreakwater(f,{flood,boost,extraFlood=false,routeFlood=flood}){
 const {before,state}=f,game=state.game;
 Object.assign(game,rules.canonicalResources(before,'Q052').values);
 game.pool=['L170','L179','L178','L180','L168'].map(id=>({id}));
 const defs=require('../server/encounter-core-enemies-v1070.js');
 const wanted=['E090','E090','E093'];
 if(flood)game.tiles['0,0'].c56Flood=true;else delete game.tiles['0,0'].c56Flood;
 game.tiles['0,0'].enemies=wanted.map(id=>({...clone(defs[id]),hp:defs[id].hp+Number(boost),max:defs[id].max+Number(boost)}));
 const flags={optional:{},revealed:{L169:true},transformed:false,trackReduction:false,routeFloodCount:Number(routeFlood)};
 if(before.partyHeroes.length===1)flags.oneHeroObjectiveNeed=2;
 if(boost)flags.highGroupApplied=true;
 if(extraFlood)flags.stormgateFloodPending=true;
 const section={loc:'L169',hp:3,max:3,kind:'Breakwater Section',label:'Breakwater Section'};
 game.campaign.c56Quest={id:'Q052',resolved:false,counters:{hold:0},flags,objectives:{'L169#0':{...section},'L169#1':{...section}}};
 return f;
}
test('Q052 opens the Breakwater for one to four Heroes without reserving unrevealed Sections or premature Round 3 enemies',()=>{
 for(const [size,tide,flood,boost] of [[1,2,false,false],[2,3,true,false],[3,6,true,true],[4,7,true,true],[4,8,false,false]]){
  const {before,state,cmd}=prepareBreakwater(breakwaterFixture(size,tide),{flood,boost});
  const accepted=rules.validate(before,state,cmd);
  assert.equal(accepted.error,undefined);
  const game=accepted.state.game;
  assert.equal(game.campaign.c5Doomtide,tide);
  assert.deepEqual(game.campaign.c56Quest,state.game.campaign.c56Quest);
  assert.deepEqual(game.tiles['0,0'].enemies.map(e=>e.enemyId),['E090','E090','E093']);
  assert.equal(game.tiles['0,0'].c56Flood===true,flood);
  const earlyWave=clone(state);earlyWave.game.tiles['0,0'].enemies.push(clone(earlyWave.game.tiles['0,0'].enemies[0]));
  assert.match(rules.validate(before,earlyWave,cmd).error,/authored Breakwater opening/);
  const forged=clone(state);forged.game.campaign.c56Quest.objectives['L179#0']={loc:'L179',hp:3,max:3,kind:'Breakwater Section',label:'Breakwater Section'};
  assert.match(rules.validate(before,forged,cmd).error,/authored Breakwater Sections/);
  const disconnected=clone(state);disconnected.game.pool=disconnected.game.pool.filter(tile=>tile.id!=='L178');
  assert.match(rules.validate(before,disconnected,cmd).error,/including Reef Road/);
 }
});

test('Q052 carries the WE017 defeat penalty once and retains an additional distinct Flood for the route',()=>{
 for(const legacy of [false,true]){
  const f=breakwaterFixture(2,5),c=f.before.campaign;
  if(legacy)c.effects=['WE017 penalty: record Stormgate Flooded.'];
  else f.before.worldEventAuthority33627={settlements:{'TEST-CAMPAIGN|WE017':{event:'WE017',required:false}}};
  prepareBreakwater(f,{flood:true,boost:true,extraFlood:true});
  const result=rules.validate(f.before,f.state,f.cmd);
  assert.equal(result.error,undefined);
  const game=result.state.game;
  assert.equal(game.campaign.c5Doomtide,6);
  assert.equal(game.campaign.c5StormgateFlooded,true);
  assert.equal(game.campaign.c56Quest.flags.stormgateFloodPending,true);
  assert.equal(rules.breakwaterSetup(game).doomtide,6);
 }
});

function cathedralFixture(size,doomtide,items=[]){
 const f=regionalFixture('Q054'),{before,state}=f,game=state.game;
 before.partyHeroes=['Rowan','Garruk','Mira','Asha'].slice(0,size);
 before.campaign.heroFates.Rowan={status:'Active'};
 before.heroRuntimeStates.Rowan.hp=6;
 before.campaign.c5Doomtide=doomtide;
 before.partyQuestItems=items;
 game.partyHeroes=[...before.partyHeroes];
 for(const hero of game.partyHeroes)game.heroRuntimeStates[hero]={x:0,y:0,hp:rules.starting(hero).maxHp};
 Object.assign(game,rules.canonicalResources(before,'Q054').values);
 const setup=rules.cathedralSetup(before),defs=require('../server/encounter-core-enemies-v1070.js');
 game.pool=['L185','L181','L180',...(setup.saltCrypt?[]:['L184']),'L182'].map(id=>({id}));
 if(setup.saltCrypt){
  game.tiles['0,0'].edges={N:true};
  game.tiles['0,-1']={id:'L184',terrain:'Ruins',revealed:true,visited:false,enemies:[],edges:{S:true}};
 }
 game.tiles['0,0'].enemies=setup.enemyIds.map(id=>{
  const enemy=clone(defs[id]),bonus=Number(setup.boostedIds.includes(id));
  return {...enemy,hp:enemy.hp+bonus,max:enemy.max+bonus};
 });
 game.campaign.c56Quest=setup.quest;
 return f;
}

test('Q054 opens the Cathedral with the authored enemies, Bells, and Doomtide bonus for each party size',()=>{
 for(const [size,track,roster,health] of [
  [1,2,['E100','E096','E098'],[28,12,14]],
  [2,3,['E100','E096','E098'],[28,12,14]],
  [3,6,['E100','E096','E098','E094'],[28,13,15,14]],
  [4,7,['E100','E096','E098','E094','E098'],[28,13,15,14,15]],
  [4,8,['E100','E096','E098','E094','E098'],[28,12,14,13,14]]
 ]){
  const {before,state,cmd}=cathedralFixture(size,track);
  const result=rules.validate(before,state,cmd);
  assert.equal(result.error,undefined);
  const {campaign,tiles}=result.state.game;
  assert.equal(campaign.c5Doomtide,track);
  assert.deepEqual(tiles['0,0'].enemies.map(enemy=>enemy.enemyId),roster);
  assert.deepEqual(tiles['0,0'].enemies.map(enemy=>enemy.hp),health);
  assert.equal(tiles['0,0'].c56Flood,undefined);
  const ids=size===1?['L183#0','L183#1']:['L183#0','L183#1','L184#0'];
  assert.deepEqual(Object.keys(campaign.c56Quest.objectives),ids);
  assert.equal(tiles['0,-1']?.id,size===1?undefined:'L184');
  for(const id of ids){
   assert.deepEqual(campaign.c56Quest.objectives[id],{loc:id.split('#')[0],hp:2,max:2,kind:'Choir Bell',label:'Choir Bell'});
  }
  assert.deepEqual(campaign.c56Quest.counters,{bellsDestroyed:0});
 }
});

test('Q054 applies earned Bellbreaker and Ghost Fleet aids and rejects an altered room opening',()=>{
 const {before,state,cmd}=cathedralFixture(2,4,[{id:'LT180'},'LT181']);
 const accepted=rules.validate(before,state,cmd);
 assert.equal(accepted.error,undefined);
 const quest=accepted.state.game.campaign.c56Quest;
 assert.deepEqual(quest.objectives['L183#0'],{loc:'L183',hp:0,max:2,kind:'Choir Bell',label:'Choir Bell',removedByLT180:true});
 assert.equal(quest.objectives['L184#0'].hp,2);
 assert.equal(quest.flags.ghostFleetReleased,true);
 assert.equal(quest.flags.ghostCancelUsed,false);
 assert.deepEqual(accepted.state.game.partyQuestItems,before.partyQuestItems);

 const alteredBoss=clone(state);alteredBoss.game.tiles['0,0'].enemies[0].hp=14;
 assert.match(rules.validate(before,alteredBoss,cmd).error,/authored Drowned Cathedral enemies/);
 const hiddenCrypt=clone(state);hiddenCrypt.game.tiles['0,-1'].revealed=false;
 assert.match(rules.validate(before,hiddenCrypt,cmd).error,/Salt Crypt revealed/);
 const missingCave=clone(state);missingCave.game.pool=missingCave.game.pool.filter(tile=>tile.id!=='L180');
 assert.match(rules.validate(before,missingCave,cmd).error,/Cathedral Location Pool/);
 const alteredAid=clone(state);alteredAid.game.campaign.c56Quest.flags.ghostCancelUsed=true;
 assert.match(rules.validate(before,alteredAid,cmd).error,/authored Choir Bells/);
 const alteredBell=clone(state);alteredBell.game.campaign.c56Quest.objectives['L184#0'].hp=0;
 assert.match(rules.validate(before,alteredBell,cmd).error,/authored Choir Bells/);
 const legacy=cathedralFixture(2,2).before;
 legacy.campaign.c5GhostFleetReleased=true;
 assert.equal(rules.cathedralSetup(legacy).quest.flags.ghostFleetReleased,true);
});

test('Exalted opening blessings use canonical faction score, region and exact Quest gates',()=>{
 for(const [quest,faction,score,expected]of [['Q050','beaconOrder',5,'Guarded'],['Q050','beaconOrder',4,null],['Q044','beaconOrder',6,null],['Q068','firstDawn',5,'Inspired'],['Q065','firstDawn',6,null],['Q050','firstDawn',6,null]]){
  const {before,state,cmd}=regionalFixture(quest);before.campaign.factionReputation3342={[faction]:score};state.game.campaign.factionReputation3342=clone(before.campaign.factionReputation3342);state.game.heroRuntimeStates.Rowan.conditions=['Poisoned','Inspired'];
  if(quest==='Q065')state.game.campaign.c56Quest={id:quest,resolved:false,
   objectives:Object.fromEntries([0,1,2].map(i=>['L220#'+i,{loc:'L220',hp:1,max:1}]))};
  if(quest==='Q068'){
   state.game.campaign.c56Quest={id:quest,resolved:false,
    objectives:Object.fromEntries(['L204','L221','L226'].map(loc=>[loc+'#0',{loc,hp:1,max:1}]))};
   state.game.pool=['L218','L221','L225','L226','L227'].map(id=>({id}));
  }
  const out=rules.validate(before,state,cmd);assert.equal(out.error,undefined);assert.deepEqual(out.state.game.heroRuntimeStates.Rowan.conditions,expected?[expected]:[],`${quest} ${faction} ${score}`);assert.deepEqual(out.state.game.heroRuntimeStates.Garruk.conditions,[]);assert.equal(out.state.game.campaign.repPerks3360.quest[quest].startPerks3360,true);
  if(quest==='Q068'){
   const altered=clone(state);altered.game.campaign.c56Quest.objectives['L204#0'].hp=0;
   assert.match(rules.validate(before,altered,cmd).error,/Dawn Prism still unrestored/);
  }
 }
});

test('Spirit Court requires one allowed choice and consumed opening perks do not apply again',()=>{
 for(const choice of ['Guarded','Inspired']){
  const {before,state,cmd}=regionalFixture('Q044');before.campaign.factionReputation3342={spiritCourt:5};state.game.campaign.factionReputation3342={spiritCourt:5};state.game.questSetupChoices33626={spiritCourt:choice};const out=rules.validate(before,state,cmd);assert.equal(out.error,undefined);assert.deepEqual(out.state.game.heroRuntimeStates.Rowan.conditions,[choice]);assert.deepEqual(out.state.game.questSetupChoices33626,{spiritCourt:choice});
 }
 const {before,state,cmd}=regionalFixture('Q044');before.campaign.factionReputation3342={spiritCourt:5};state.game.campaign.factionReputation3342={spiritCourt:5};const untouched=clone(state.game);assert.match(rules.applySetupBenefits(before,state.game,cmd.quest).error,/Choose the Spirit Court/);assert.deepEqual(state.game,untouched);assert.match(rules.validate(before,state,cmd).error,/Choose the Spirit Court/);
 before.campaign.repPerks3360={quest:{Q044:{startPerks3360:true,otherUsed:true}},event:{WE015:{spent:true}},downtime:{prior:{used:true}}};state.game.campaign.repPerks3360={quest:{Q044:{startPerks3360:false}},event:{},downtime:{}};
 const out=rules.validate(before,state,cmd);assert.equal(out.error,undefined);assert.deepEqual(out.state.game.heroRuntimeStates.Rowan.conditions,[]);assert.deepEqual(out.state.game.campaign.repPerks3360,before.campaign.repPerks3360);assert.deepEqual(out.state.game.questSetupChoices33626,{});
});

test('Sanctified Vanguard setup derives only a new Seraphine Guarded trigger at canonical Level11, with one eligible ally and one round use',()=>{
 function vanguard(level=11){
  const f=regionalFixture('Q050');f.before.partyHeroes=['Seraphine','Garruk'];f.state.game.partyHeroes=[...f.before.partyHeroes];
  for(const g of [f.before,f.state.game]){g.seraphine={hp:11,maxHp:11,actions:0,x:0,y:0,conditions:[]};g.xp.Seraphine=level===11?6500:5700;g.levels.Seraphine=level;g.inventory.Seraphine=[];g.equipped.Seraphine=rules.starting('Seraphine').equipment;g.campaign.factionReputation3342={beaconOrder:5}}
  Object.assign(f.state.game,rules.canonicalResources(f.before,f.cmd.quest).values);return f;
 }
 const mark='Seraphine::Sanctified Vanguard';
 for(const level of [10,11]){const {before,state,cmd}=vanguard(level);state.game.heroAbilityRuntime3362={round:{[mark]:99}};const out=rules.validate(before,state,cmd);assert.equal(out.error,undefined);assert.deepEqual(out.state.game.seraphine.conditions,['Guarded']);assert.deepEqual(out.state.game.heroRuntimeStates.Garruk.conditions,level===11?['Guarded']:[]);assert.equal(out.state.game.heroAbilityRuntime3362.round[mark],level===11?1:undefined);if(level===11){assert.equal(out.state.game.questSetupChoices33626.sanctifiedVanguard,'Garruk');assert.deepEqual(rules.validate(before,out.state,cmd).state.game.heroRuntimeStates.Garruk.conditions,['Guarded'])}}
 const {before,state,cmd}=vanguard();before.partyHeroes.reverse();state.game.partyHeroes.reverse();const other=rules.validate(before,state,cmd).state.game;assert.deepEqual(other.heroRuntimeStates.Garruk.conditions,['Guarded']);assert.deepEqual(other.seraphine.conditions,[]);assert.equal(other.heroAbilityRuntime3362?.round?.[mark],undefined);
 for(const target of ['Seraphine','Outsider']){const f=vanguard();f.state.game.questSetupChoices33626={sanctifiedVanguard:target};assert.match(rules.validate(f.before,f.state,f.cmd).error,/Vanguard setup target/)}
 const low=vanguard(10);low.state.game.questSetupChoices33626={sanctifiedVanguard:'Garruk'};assert.ok(rules.validate(low.before,low.state,low.cmd).error);
 const lost=vanguard();lost.before.campaign.heroFates.Seraphine={status:'Lost'};Object.assign(lost.state.game,rules.canonicalResources(lost.before,lost.cmd.quest).values);const replacement=rules.validate(lost.before,lost.state,lost.cmd).state.game;assert.equal(replacement.levels.Seraphine,1);assert.deepEqual(replacement.heroRuntimeStates.Garruk.conditions,[]);
 const chosen=vanguard();chosen.before.partyHeroes.push('Rowan');chosen.state.game.partyHeroes.push('Rowan');Object.assign(chosen.state.game,rules.canonicalResources(chosen.before,chosen.cmd.quest).values);chosen.state.game.questSetupChoices33626={sanctifiedVanguard:'Rowan'};const selected=rules.validate(chosen.before,chosen.state,chosen.cmd);assert.equal(selected.error,undefined);assert.deepEqual(selected.state.game.heroRuntimeStates.Rowan.conditions,['Guarded']);assert.deepEqual(selected.state.game.heroRuntimeStates.Garruk.conditions,[]);
 chosen.state.game.questSetupChoices33626={};const declined=rules.validate(chosen.before,chosen.state,chosen.cmd).state.game;assert.equal(declined.heroAbilityRuntime3362?.round?.[mark],undefined);assert.deepEqual(declined.heroRuntimeStates.Rowan.conditions,[]);
 for(const choice of ['Guarded','Inspired']){const f=vanguard();f.cmd.quest='Q044';f.cmd.fromQuest='Q043';for(const g of [f.before,f.state.game]){g.campaign.activeEvent='WE015';g.campaign.currentQuest=g===f.before?'Q043':'Q044';g.campaign.questStatus={Q043:'Completed',Q044:'Available'};g.campaign.factionReputation3342={spiritCourt:5}}f.state.game.tiles['0,0'].id=rules.startingLocation('Q044');f.state.game.questSetupChoices33626={spiritCourt:choice};const out=rules.validate(f.before,f.state,f.cmd);assert.equal(out.error,undefined);assert.deepEqual(out.state.game.heroRuntimeStates.Garruk.conditions,choice==='Guarded'?['Guarded']:[])}
});

test('fresh regional Quest board identity matches the existing authored campaign start data',()=>{
 for(const [file,prefix]of [['campaign2-3330.js','C2'],['campaign34-3340.js','C34'],['campaign56-3350.js','C56']]){
  const source=fs.readFileSync('public/'+file,'utf8'),data=JSON.parse(source.match(new RegExp('const '+prefix+'_QUESTS=(.*?);\\n'))[1]);for(const [quest,spec]of Object.entries(data))assert.equal(rules.startingLocation(quest),spec.start,quest);
 }
 const f=regionalFixture('Q049');f.state.game.tiles['0,0'].id='L000';assert.match(rules.validate(f.before,f.state,f.cmd).error,/authored starting/);f.state.game.tiles['0,0'].id='L162';assert.equal(rules.validate(f.before,f.state,f.cmd).error,undefined);
});

test('next Quest seals campaign starting-item receipts even when the temporary builder or legacy save omitted them',()=>{
 const {before,state,cmd}=fixture();before.startingHealingPotionsInitialized=true;before.startingPotionRosterFix3233=true;delete state.game.startingHealingPotionsInitialized;delete state.game.startingPotionRosterFix3233;
 const r=rules.validate(before,state,cmd);assert.equal(r.error,undefined);const g=r.state.game;assert.equal(g.startingHealingPotionsInitialized,true);assert.equal(g.startingPotionRosterFix3233,true);assert.deepEqual(g.inventory.Garruk,[]);assert.deepEqual(g.inventory.Rowan,[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);
 const again=rules.validate(before,r.state,cmd);assert.equal(again.error,undefined);assert.deepEqual(again.state.game.inventory,g.inventory);
});
test('sealing progressed legacy saves preserves consumed potions and does not interfere with a pristine campaign grant',()=>{
 const fresh={round:1,campaign:{day:1,history:[],questStatus:{Q001:'Available'}},inventory:{Garruk:[]}};assert.equal(rules.sealStartingItems(fresh),false);assert.equal(fresh.startingHealingPotionsInitialized,undefined);
 for(const patch of [{round:2},{questTransitionAuthority33626:{epoch:1}},{campaign:{day:2}},{campaign:{day:1,downtime:true}},{campaign:{history:[{quest:'Q001'}]}},{campaign:{questStatus:{Q001:'Completed'}}}]){const g={...clone(fresh),...patch};const inv=clone(g.inventory);assert.equal(rules.sealStartingItems(g),true);assert.equal(g.startingHealingPotionsInitialized,true);assert.equal(g.startingPotionRosterFix3233,true);assert.deepEqual(g.inventory,inv);}
 const stale=clone(fresh);assert.equal(rules.sealStartingItems(stale,{...fresh,startingHealingPotionsInitialized:true,startingPotionRosterFix3233:true}),true);assert.deepEqual(stale.inventory,fresh.inventory);
});

test('only a same-instance settled Mountain Heart victory can continue to the authored Q037 opening',()=>{
 const {before}=fixture();
 const c=before.campaign,rewards=require('../public/quest-rewards-rules-33622.js');
 before.heroRuntimeStates.Rowan.hp=9;
 before.equipmentDecks.Legendary=['EQ008','EQ027'];
 before.lootDeck=['LT001','LT155','LT159'];
 Object.assign(c,{currentQuest:'Q036',activeEvent:'WE012',day:3,downtime:false,questStatus:{Q035:'Completed',Q036:'Available'},
  heroFates:{},c3Instability:4,c3SavedFacilities:{L089:true},professionMastery3280:{Blacksmithing:7},
  c34Quest:{id:'Q036',flags:{transformed:true,heartforgedDefeated:true},objectives:Object.fromEntries([0,1,2].map(i=>['L124#'+i,{loc:'L124',hp:0,max:2}]))}});
 before.tiles={'0,0':{id:'L124',enemies:[]}};
 const finished=rewards.finishMountainHeart(before,'Harmonize',{id:'EARNED-FINALE',actor:'Rowan'});
 assert.equal(finished.error,undefined);
 const old=finished.game,original=clone(old);
 assert.equal(rules.available(old,'Q037'),true);
 for(const quest of ['Q038','Q039','Q025','Q001'])assert.equal(rules.available(old,quest),false);
 for(const loseProof of [
  g=>delete g.campaign.questRewardReceipts33622,
  g=>g.campaign.instanceId32537='UNRELATED',
  g=>g.campaign.history=[],
  g=>g.campaign.questStatus.Q036='Failed',
  g=>g.campaign.downtime=false,
  g=>g.campaign.questStatus.Q037='Completed',
 ]){const bad=clone(old);loseProof(bad);assert.equal(rules.available(bad,'Q037'),false)}
 assert.equal(rules.available(before,'Q037'),false);
 const legacy=clone(old);delete legacy.campaign.campaignEnded;assert.equal(rules.available(legacy,'Q037'),true);
 const next=clone(old);Object.assign(next,rules.canonicalResources(old,'Q037').values);
 next.round=1;next.tiles={'0,0':{id:'L125',name:'Eldergrove',enemies:[]}};next.pool=['L126','L127','L129','L132','L133','L134','L135','L136'].map(id=>({id}));
 Object.assign(next.campaign,{currentQuest:'Q037',downtime:false,c34Quest:{id:'Q037',resolved:false,
  objectives:Object.fromEntries([0,1,2].map(i=>['L134#'+i,{loc:'L134',hp:2,max:2}]))}});
 rules.applyChapterContinuation(old,next,'Q037');
 for(const st of Object.values(next.heroRuntimeStates))Object.assign(st,{x:0,y:0,hp:5});
 const cmd={quest:'Q037',fromQuest:'Q036'},prepared=rules.validate(old,{game:next},cmd);
 assert.equal(prepared.error,undefined);
 const newGame=prepared.state.game,nextCampaign=newGame.campaign;
 assert.equal(newGame.round,1);assert.equal(newGame.phase,'Hero Phase');assert.equal(nextCampaign.downtime,false);
 assert.equal(nextCampaign.activeEvent,'WE013');assert.equal(nextCampaign.day,1);
 assert.equal(nextCampaign.c4Blight,2);assert.equal(nextCampaign.campaignEnded,false);
 for(const key of ['partyHeroes','gold','xp','levels','equipped','inventory','lootDeck','lootDiscard','equipmentDecks','partyQuestItems'])
  assert.deepEqual(newGame[key],old[key],key);
 for(const key of ['history','lastQuestOutcome','questRewardReceipts33622','c3MountainHeartChoice','c3CampaignVictory','c3HeartwardensUnlocked',
  'c3Instability','c3SavedFacilities','professionMastery3280','instanceId32537'])
  assert.deepEqual(nextCampaign[key],old.campaign[key],key);
 assert.deepEqual(old,original);
 for(const change of [g=>g.campaign.day++,g=>g.campaign.c4Blight=0,g=>g.campaign.campaignEnded=true,g=>g.gold++,g=>g.inventory.Rowan=[],g=>g.pool.pop(),g=>g.campaign.c34Quest.objectives['L134#1'].hp=0]){
  const invalid=clone(next);change(invalid);assert.ok(rules.validate(old,{game:invalid},cmd).error);
 }
});

test('only an earned same-campaign Goblin King victory can continue to the authored Q025 opening',()=>{
 const {before}=fixture(),c=before.campaign;
 const victory={quest:'Q012',event:'WE004',outcome:'Completed',day:3};
 Object.assign(c,{currentQuest:'Q012',activeEvent:'WE004',day:4,downtime:true,campaignEnded:true,
  questStatus:{Q012:'Completed'},history:[victory],lastQuestOutcome:victory,heroFates:{},
  q012Trophies1061:{quest:'Q012',event:'WE004',instance:c.instanceId32537,day:3,source:'Q012-victory',
   items:{LT094:{status:'awarded',hero:'Garruk'}}}});
 before.inventory.Garruk=[{key:'loot:LT094',id:'LT094',kind:'loot',qty:1}];
 before.partyQuestItems=['LT134','LT135'];
 before.equipped.Garruk={Weapon:'EQ057',Accessory:[]};
 before.explosiveCrossbow1061={EQ057:true};
 for(const quest of ['Q001','Q013','Q024','Q026','Q036','Q037'])assert.equal(rules.available(before,quest),false,quest);
 assert.equal(rules.available(before,'Q025'),true);
 for(const change of [g=>delete g.campaign.q012Trophies1061,g=>g.campaign.instanceId32537='DIFFERENT',
  g=>g.campaign.questStatus.Q012='Failed',g=>g.campaign.afterQuestExplore32920={active:true},g=>g.campaign.downtime=false]){
  const ineligible=clone(before);change(ineligible);assert.equal(rules.available(ineligible,'Q025'),false);
 }
 const next=clone(before);Object.assign(next,rules.canonicalResources(before,'Q025').values);
 next.round=1;next.tiles={'0,0':{id:'L088',name:'Ironhaven',enemies:[]}};
 const mineIds=['L095','L096','L097'];
 next.pool=['L089','L090','L091','L093','L094',...mineIds,'L098'].map(id=>({id}));
 Object.assign(next.campaign,{currentQuest:'Q025',downtime:false,c34Quest:{id:'Q025',resolved:false,
  counters:{collapse:0},flags:{optional:{},transformed:false,revealed:{L088:true}},
  objectives:Object.fromEntries(mineIds.map(loc=>[`${loc}#0`,{loc,hp:1,max:1}]))}});
 for(const st of Object.values(next.heroRuntimeStates))Object.assign(st,{x:0,y:0,hp:5});
 rules.applyChapterContinuation(before,next,'Q025');
 const command={fromQuest:'Q012',quest:'Q025'};
 const accepted=rules.validate(before,{game:next},command);
 assert.equal(accepted.error,undefined);
 const game=accepted.state.game;
 for(const field of ['partyHeroes','inventory','equipped','explosiveCrossbow1061','gold','levels','xp',
  'equipmentDecks','lootDeck','lootDiscard','partyQuestItems'])assert.deepEqual(game[field],before[field],field);
 assert.deepEqual(game.campaign.questStatus,{Q012:'Completed',Q025:'Available',Q026:'Available',Q027:'Available'});
 assert.equal(game.campaign.c3Instability,2);
 assert.equal(game.campaign.campaignEnded,false);
 assert.deepEqual(game.campaign.q012Trophies1061,before.campaign.q012Trophies1061);
 for(const change of [g=>g.pool.pop(),g=>g.campaign.c3Instability=0,g=>g.campaign.c34Quest.counters.collapse=1,
  g=>g.campaign.c34Quest.objectives['L095#0'].hp=0,g=>g.inventory.Garruk=[]]){
  const invalid=clone(next);change(invalid);assert.ok(rules.validate(before,{game:invalid},command).error);
 }
 const stale=clone(next);delete stale.explosiveCrossbow1061;
 assert.deepEqual(rules.validate(before,{game:stale},command).state.game.explosiveCrossbow1061,{EQ057:true});
});

test('Q041 uses one fewer solo Anchor and Q042 removes a Ward only for the exact held Thornsigil',()=>{
 for(const partySize of [1,2,3,4]){
  const expected=partySize===1?2:3;
  const anchors=tempestQuestFixture('Q041',partySize);
  const first=rules.validate(anchors.before,anchors.state,anchors.cmd);
  assert.equal(first.error,undefined);
  assert.equal(Object.keys(first.state.game.campaign.c34Quest.objectives).length,expected);
  assert.ok(Object.values(first.state.game.campaign.c34Quest.objectives).every(row=>row.loc==='L145'&&row.hp===1&&row.max===1));
  for(const [items,discount] of [[[],0],[['LT175'],1],[[{id:'LT175',qty:0}],0],[[{id:'LT175',qty:1}],1]]){
   const {before,state,cmd}=tempestQuestFixture('Q042',partySize);
   before.partyQuestItems=items;
   state.game.partyQuestItems=clone(items);
   state.game.campaign.c34Quest={id:'Q042',resolved:false,objectives:{forged:{loc:'L146',hp:0,max:2}},
    flags:{wardSurges:99}};
   const opened=rules.validate(before,state,cmd);
   assert.equal(opened.error,undefined);
   const next=opened.state.game,story=next.campaign.c34Quest;
   assert.deepEqual(next.partyQuestItems,items);
   assert.equal(Object.keys(story.objectives).length,expected-discount);
   assert.ok(Object.values(story.objectives).every(row=>row.loc==='L146'&&row.hp===2&&row.max===2));
   assert.deepEqual(story.flags,{optional:{},transformed:false,revealed:{L143:true}});
   assert.deepEqual(story.counters,{});
  }
 }
});

test('Q042 never removes the last Thorn Ward from the physical boss gate',()=>{
 const W=require('../public/enemy-world-v1074.js');
 const {before,state,cmd}=tempestQuestFixture('Q042',1);
 before.partyQuestItems=['LT175'];state.game.partyQuestItems=['LT175'];
 const opened=rules.validate(before,state,cmd);
 assert.equal(opened.error,undefined);
 const g=opened.state.game;
 g.tiles['0,0'].id='L146';
 const boss={...clone(W.C.get('E077')),enemyId:'E077',hp:23,max:23,conditions:[]};
 g.tiles['0,0'].enemies=[boss];
 assert.equal(Object.keys(g.campaign.c34Quest.objectives).length,1);
 assert.equal(W.damageEnemy(g,boss,20,{attackerId:'Rowan',isAttack:true}).damage,10);
 assert.equal(boss.hp,13);
 g.campaign.c34Quest.objectives['L146#0'].hp=0;
 assert.equal(W.damageEnemy(g,boss,20,{attackerId:'Rowan',isAttack:true}).defeated,true);
 assert.deepEqual(g.partyQuestItems,['LT175']);
});

test('Heartseed uses the printed solo and party Binding Totems and keeps the marked Feeding Root active',()=>{
 const W=require('../public/enemy-world-v1074.js');
 for(const count of [1,2,3,4]){
  const binding=tempestQuestFixture('Q044',count);
  const origin=rules.validate(binding.before,binding.state,binding.cmd).state.game;
  const totems=Object.values(origin.campaign.c34Quest.objectives);
  assert.equal(totems.length,count===1?2:3);assert.ok(totems.every(row=>row.loc==='L154'&&row.hp===2));
  for(const [items,marked] of [[[],false],[['LT176'],true],[[{id:'LT176',qty:0}],false]]){
   const cat=tempestQuestFixture('Q045',count);cat.before.partyQuestItems=items;cat.state.game.partyQuestItems=clone(items);
   const game=rules.validate(cat.before,cat.state,cat.cmd).state.game;
   const roots=Object.values(game.campaign.c34Quest.objectives);
   assert.equal(roots.length,count===1?3:4);
   assert.equal(roots.every(row=>row.loc==='L155'&&row.hp===1&&row.max===1),true);
   assert.equal(roots.filter(row=>row.heartseedDamage1061===1).length,Number(marked));
   const enemy={...clone(W.C.get('E084')),enemyId:'E084',hp:21,conditions:[]};
   game.tiles['0,0'].id='L155';game.tiles['0,0'].enemies=[enemy];
   const base=W.enemyArmor(game,enemy);
   game.campaign.c34Quest.objectives['L155#0'].hp=0;
   assert.equal(W.enemyArmor(game,enemy),base-1);
   assert.deepEqual(game.partyQuestItems,items);
  }
 }
});

test('Q048 reduces exactly one Bloom Root for a held Heartseed Ward or the distinct earned alliance',()=>{
 const source={partyHeroes:['Aldric','Lyra'],campaign:{c4Blight:4},partyQuestItems:[]};
 const roots=g=>Object.values(rules.hollowBloomSetup(g).quest.objectives).map(row=>row.hp);
 assert.deepEqual(roots(source),[2,2,2]);
 source.partyQuestItems=[{id:'LT176',qty:0}];assert.deepEqual(roots(source),[2,2,2]);
 source.partyQuestItems=[{id:'LT176',qty:1}];assert.deepEqual(roots(source),[1,2,2]);
 source.campaign.c4FreeSpiritsAllied=true;assert.deepEqual(roots(source),[1,2,2]);
 source.partyQuestItems=[];assert.deepEqual(roots(source),[1,2,2]);
});

test('Q026 uses the printed solo Cache count and only a physically held Map damages one Q027 Relay Anchor',()=>{
 const source={partyHeroes:['Aldric'],campaign:{c3SurveyNetworkRestored:true},partyQuestItems:[]};
 const objectives=quest=>Object.values(rules.ironspineSurveyObjectives(source,quest)).map(row=>[row.loc,row.hp,row.max]);
 assert.deepEqual(objectives('Q026'),[['L098',1,1]]);
 assert.deepEqual(objectives('Q027'),[['L100',2,2],['L100',2,2]]);
 source.partyQuestItems=[{id:'LT167',qty:0}];
 assert.deepEqual(objectives('Q027'),[['L100',2,2],['L100',2,2]]);
 source.partyQuestItems=['LT167'];
 assert.deepEqual(objectives('Q027'),[['L100',1,2],['L100',2,2]]);
 source.partyHeroes.push('Lyra');
 assert.deepEqual(objectives('Q026'),[['L098',1,1],['L098',1,1]]);
 assert.deepEqual(objectives('Q027'),[['L100',1,2],['L100',2,2],['L100',2,2]]);
 assert.deepEqual(source.partyQuestItems,['LT167']);
});

test('EN028 same-chapter Quest setup carries canonical earned skips and rejects stale replacements',()=>{
 const hotfix=require('../public/hotfix-rules-v1067.js');
 const {before,state,cmd}=fixture();
 hotfix.hiddenTrail(before,7,null);
 const first=rules.validate(before,state,cmd);
 assert.equal(first.error,undefined);
 assert.deepEqual(first.state.game.campaign.hiddenTrail1067,{chapter:'WE001'});
 assert.equal(hotfix.consumeHiddenTrail(before,'First Visit'),true);
 const next=rules.validate(before,first.state,cmd);
 assert.equal(next.error,undefined);
 assert.equal(next.state.game.campaign.hiddenTrail1067,undefined);
});

test('Spirit Court honors the named Hero and expires the blessing after only that Hero’s first turn',()=>{
 const status=require('../public/status-rules-33627.js');
 for(const blessing of ['Guarded','Inspired']){
  const {before,state,cmd}=regionalFixture('Q044');
  before.campaign.factionReputation3342={spiritCourt:5};
  state.game.campaign.factionReputation3342={spiritCourt:5};
  state.game.questSetupChoices33626={spiritCourt:blessing,spiritCourtHero:'Garruk'};
  const rejected=clone(state);rejected.game.questSetupChoices33626.spiritCourtHero='Elara';
  assert.match(rules.validate(before,rejected,cmd).error,/Hero in the party/);
  const result=rules.validate(before,state,cmd);
  assert.equal(result.error,undefined);
  const setup=result.state.game,{Rowan,Garruk}=setup.heroRuntimeStates;
  assert.deepEqual(setup.questSetupChoices33626,state.game.questSetupChoices33626);
  assert.deepEqual(Rowan.conditions,[]);
  assert.deepEqual(Garruk.conditions,[blessing]);
  const expiry=Garruk.statusDurations33628[blessing];
  assert.equal(expiry.source,'Spirit Court Exalted');
  assert.equal(expiry.duration,'Until the end of your next turn.');
  status.heroStart(setup,'Rowan',{token:'rowan-first'});
  status.heroEnd(setup,'Rowan',{token:'rowan-first'});
  status.heroStart(setup,'Garruk',{token:'garruk-first'});
  assert.equal(status.has(Garruk,blessing),true);
  status.heroEnd(setup,'Garruk',{token:'garruk-first'});
  assert.equal(status.has(Garruk,blessing),false);
  assert.equal(Garruk.statusDurations33628[blessing],undefined);
 }
});
