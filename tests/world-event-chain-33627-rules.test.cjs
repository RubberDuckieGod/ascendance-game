'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const rules=require('../public/world-event-chain-rules-33627.js');
function fixture(){
 const g={partyHeroes:['Rowan','Lyra'],round:10,phase:'Hero Phase',gold:37,reputation:4,xp:{Rowan:200,Lyra:300},levels:{Rowan:2,Lyra:2},heroRuntimeStates:{Rowan:{hp:5,x:1,y:0}},lyra:{hp:0,x:0,y:0},inventory:{Rowan:[],Lyra:[]},partyQuestItems:[],tiles:{'0,0':{id:'L000'},'1,0':{id:'L006'}},pool:[{id:'L019'}],questTransitionAuthority33626:{epoch:3,commands:{previous:{quest:'Q003'}}},campaign:{instanceId32537:'UNIT-ISOLATED',activeEvent:'WE001',currentQuest:'Q003',day:4,downtime:true,questStatus:{Q001:'Completed',Q002:'Completed',Q003:'Completed'},effects:[],lastQuestOutcome:{quest:'Q003',outcome:'Completed',day:3},history:[{event:'WE001',quest:'Q003',outcome:'Completed',day:3}]}};
 return {g,cmd:{id:'ADVANCE-UNIT',baseRevision:7,fromEvent:'WE001',fromQuest:'Q003',questEpoch33626:3},options:{actor:'Rowan',isHost:true,revision:7}};
}
test('World Event canonical advance keeps Downtime and old board, awards living and Downed Hero WE001 XP once, and increments the Quest epoch',()=>{
 const {g,cmd,options}=fixture();
 g.campaign.heroFates={Lyra:{status:'Downed',quest:'Q003',day:3}};
 const untouched=structuredClone(g),out=rules.advance(g,cmd,options);
 assert.equal(out.error,undefined);assert.deepEqual(g,untouched);
 assert.deepEqual(out.game.tiles,g.tiles);assert.deepEqual(out.game.pool,g.pool);assert.equal(out.game.round,10);assert.deepEqual(out.game.campaign.history,g.campaign.history);assert.equal(out.game.campaign.currentQuest,'Q004');assert.equal(out.game.campaign.activeEvent,'WE002');assert.equal(out.game.campaign.day,1);assert.equal(out.game.campaign.downtime,true);assert.equal(out.game.gold,37);assert.equal(out.game.reputation,4);assert.equal(out.game.xp.Rowan,250);assert.equal(out.game.xp.Lyra,350);assert.deepEqual(out.receipt.settlement.xpByHero,{Rowan:50,Lyra:50});assert.equal(out.game.questTransitionAuthority33626.epoch,4);assert.deepEqual(out.game.questTransitionAuthority33626.commands,g.questTransitionAuthority33626.commands);
 assert.deepEqual(out.game.campaign.we001OpeningInspiration1061,{state:'pending'});
 assert.ok(out.game.campaign.effects.some(effect=>effect.startsWith('WE001: Inspired begins')));
 assert.ok(!out.game.campaign.effects.some(effect=>effect.includes('Party Morale')));
 assert.ok(out.game.campaign.effects.includes('WE001: remove one Goblin Scout from Q004.'));
 const repeat=rules.advance(out.game,cmd,{...options,revision:8});assert.equal(repeat.duplicate,true);assert.deepEqual(repeat.receipt,out.receipt);assert.equal(out.game.xp.Rowan,250);assert.equal(out.game.questTransitionAuthority33626.epoch,4);
});
test('World Event authorization rejects stale revision/event/Quest/epoch, foreign actor, forged host and unfinished Quest without mutating input',()=>{
 for(const change of [f=>f.options.isHost=false,f=>f.options.actor='Mira',f=>f.cmd.baseRevision=6,f=>f.cmd.fromEvent='WE002',f=>f.cmd.fromQuest='Q002',f=>f.cmd.questEpoch33626=2,f=>f.g.campaign.downtime=false,f=>f.g.campaign.campaignEnded=true,f=>f.cmd.id='__proto__',f=>f.options.resolving=true]){
  const f=fixture();change(f);const before=structuredClone(f.g);assert.ok(rules.advance(f.g,f.cmd,f.options).error);assert.deepEqual(f.g,before);
 }
 const f=fixture(),out=rules.advance(f.g,f.cmd,f.options);assert.ok(rules.advance(out.game,{...f.cmd,fromQuest:'Q001'},{...f.options,revision:8}).error);assert.ok(rules.advance(out.game,f.cmd,{...f.options,actor:'Lyra',revision:8}).error);
});
test('Q003 Optional completion never substitutes for Q001/Q002 Main requirements, and required-only completion grants no all-three bonus',()=>{
 const f=fixture();f.g.campaign.questStatus.Q002='Available';assert.match(rules.advance(f.g,f.cmd,f.options).error,/required Main Quests/);f.cmd.forced=true;assert.ok(rules.advance(f.g,f.cmd,f.options).error);
 f.g.campaign.questStatus.Q002='Completed';f.g.campaign.questStatus.Q003='Available';f.g.campaign.currentQuest='Q002';f.cmd.fromQuest='Q002';const out=rules.advance(f.g,f.cmd,f.options);assert.equal(out.error,undefined);assert.equal(out.game.xp.Rowan,200);assert.deepEqual(out.receipt.settlement.xpByHero,{});
});
test('forced day-limit advancement requires the actual final-day attempt history and applies the existing WE001 penalty once',()=>{
 const f=fixture();f.g.campaign.questStatus={Q001:'Available',Q002:'Available',Q003:'Available'};f.g.campaign.day=5;assert.ok(rules.advance(f.g,f.cmd,f.options).error);
 f.g.campaign.lastQuestOutcome={quest:'Q003',outcome:'Retreated',day:5};f.g.campaign.history.push({event:'WE001',quest:'Q003',outcome:'Retreated',day:5});const out=rules.advance(f.g,f.cmd,f.options);assert.equal(out.error,undefined);assert.equal(out.receipt.forced,true);assert.equal(out.game.campaign.questStatus.Q001,'Failed');assert.equal(out.game.campaign.questStatus.Q002,'Failed');assert.equal(out.game.campaign.questStatus.Q003,'Unavailable');assert.equal(out.game.reputation,3);assert.equal(out.game.xp.Rowan,200);assert.equal(out.game.campaign.currentQuest,'Q004');
});
for(const branch of ['Downed XP','Reputation floor','optional second completion'])test(`WE001 exact hosted and solo apply ${branch}`,()=>{
 const {g,cmd,options}=fixture(),c=g.campaign,event=rules.event('WE001');
 g.partyHeroes.push('Aldric');g.hp=0;g.xp.Aldric=300;g.levels.Aldric=2;
 c.heroFates={Lyra:{status:'Downed'},Aldric:{status:'Lost'}};
 if(branch!=='Downed XP'){
  c.day=5;
  g.reputation=branch==='Reputation floor'?-5:4;
  const finishedQ003=branch==='optional second completion';
  c.questStatus={Q001:'Completed',Q002:'Available',Q003:finishedQ003?'Completed':'Available'};
  c.currentQuest=cmd.fromQuest=finishedQ003?'Q002':'Q003';
  c.history=[{event:'WE001',quest:'Q001',outcome:'Completed',day:1}];
  if(finishedQ003)c.history.push({event:'WE001',quest:'Q003',outcome:'Completed',day:2});
  c.lastQuestOutcome={quest:c.currentQuest,outcome:'Retreated',day:5};
  c.history.push({event:'WE001',...c.lastQuestOutcome});
 }
 const out=rules.advance(g,cmd,options);
 assert.equal(out.error,undefined);
 const solo=structuredClone(g),source=fs.readFileSync('public/index.html','utf8');
 const implementation=source.slice(source.indexOf('function applyWorldEventResolution('),source.indexOf('function firstLivingPartyHero('));
 const runtime={g:solo,window:{ascWorldEventRules33627:rules},
  questStatus:quest=>solo.campaign.questStatus[quest],
  campaignCompletedCount:ev=>ev.quests.filter(row=>solo.campaign.questStatus[row.id]==='Completed').length,
  campaignRequiredComplete:ev=>ev.required.every(quest=>solo.campaign.questStatus[quest]==='Completed'),
  recordCampaignEffect:text=>solo.campaign.effects.push(text),log:()=>{},
  partyHeroes:()=>solo.partyHeroes,heroDefeated:hero=>hero!=='Rowan',heroLevel:hero=>solo.levels[hero],refreshHeroLevels:()=>{}};
 vm.runInNewContext(implementation,runtime,{filename:'public/index.html:WE001'});
 runtime.applyWorldEventResolution(event,branch!=='Downed XP');
 const expectedXP=branch==='Downed XP'?{Rowan:250,Lyra:350,Aldric:300}:g.xp;
 const expectedReputation=branch==='Reputation floor'?-5:4;
 for(const result of [out.game,solo]){
  assert.deepEqual(result.xp,expectedXP);
  assert.equal(result.reputation,expectedReputation);
  assert.equal(result.campaign.effects.includes('WE001 penalty: add one Goblin Raider to the first encounter of Q004.'),branch==='Reputation floor');
  if(branch==='optional second completion'){
   assert.equal(result.campaign.questStatus.Q003,'Completed');
   assert.equal(result.campaign.questStatus.Q002,'Failed');
   assert.equal(result.campaign.effects.length,0);
  }
 }
});
test('all 24 event groups retain authored explicit Main/Optional requirements and next-event identity',()=>{
 const source=fs.readFileSync('public/index.html','utf8'),start=source.indexOf('const WORLD_EVENTS='),end=source.indexOf('\nfunction ensureCampaign',start),events=vm.runInNewContext(source.slice(start,end)+';WORLD_EVENTS');
 for(const [file,prefix]of [['campaign2-3330.js','C2'],['campaign34-3340.js','C34'],['campaign56-3350.js','C56']])Object.assign(events,JSON.parse(fs.readFileSync('public/'+file,'utf8').match(new RegExp('const '+prefix+'_WORLD_EVENTS=(.*?);\\n'))[1]));
 assert.equal(Object.keys(events).length,24);for(const [id,row]of Object.entries(events)){const actual=rules.event(id);assert.deepEqual(actual.required,Array.from(row.required),id);assert.equal(actual.next,row.next,id);assert.equal(actual.dayLimit,row.dayLimit,id);assert.deepEqual(actual.quests,JSON.parse(JSON.stringify(row.quests.map(q=>({id:q.id,type:q.type})))),id)}
 assert.deepEqual(rules.event('WE006').required,['Q016','Q018']);assert.deepEqual(rules.event('WE009').required,['Q025','Q027']);
});
test('regional completionist rewards retain existing XP, track, faction and item hooks using canonical values',()=>{
 for(const [event,quest,xp,track]of [['WE005','Q015',50,null],['WE009','Q027',75,'c3Instability'],['WE014','Q042',125,'c4Blight'],['WE018','Q054',150,'c5Doomtide'],['WE023','Q069',200,'c6Sunfall']]){
  const f=fixture(),ev=rules.event(event);f.g.campaign.activeEvent=event;f.g.campaign.currentQuest=quest;f.g.campaign.questStatus=Object.fromEntries(ev.quests.map(q=>[q.id,'Completed']));if(track)f.g.campaign[track]=3;f.cmd.fromEvent=event;f.cmd.fromQuest=quest;
  const out=rules.advance(f.g,f.cmd,f.options);assert.equal(out.error,undefined);assert.equal(out.game.xp.Rowan,200+xp);assert.equal(out.game.xp.Lyra,300);if(track)assert.equal(out.game.campaign[track],2);if(event==='WE005')assert.ok(out.game.partyQuestItems.includes('LT162'));
 }
});

test('Survey Network Restored is an independent WE009 all-three settlement benefit in solo and canonical advancement',()=>{
 const story=fs.readFileSync('public/campaign34-3340.js','utf8');
 for(const {all,legacyMark} of [{all:true},{all:true,legacyMark:true},{all:false}]){
  const {g,cmd,options}=fixture();
  const event=rules.event('WE009');
  Object.assign(g.campaign,{activeEvent:'WE009',currentQuest:'Q027',c3Instability:4,
   questStatus:{Q025:'Completed',Q026:all?'Completed':'Available',Q027:'Completed'}});
  if(legacyMark)g.campaign.c34EventReward_WE009=true;
  Object.assign(cmd,{fromEvent:'WE009',fromQuest:'Q027'});
  const solo=structuredClone(g),noOp=()=>{};
  const runtime={g:solo,LOCS:[],LOOT_CARDS:[],ENCS:[],ENEMY_WORKBOOK_320:{},QUEST_RUNTIME_DATA:{},WORLD_EVENTS:{},HERO_LEVEL_XP:[],
   document:{readyState:'complete',getElementById:()=>null,querySelector:()=>null,addEventListener:noOp},
   setTimeout:(callback,delay)=>{if(delay===0)callback()},questStatus:id=>solo.campaign.questStatus[id],
   applyWorldEventResolution:noOp,awardPartyXp:xp=>{solo.xp.Rowan+=xp},log:noOp};
  runtime.window=runtime;
  vm.runInNewContext(story,runtime,{filename:'campaign34-3340.js'});
  runtime.applyWorldEventResolution(event,false);
  assert.equal(solo.campaign.c3SurveyNetworkRestored,all?true:undefined);
  assert.equal(solo.xp.Rowan,200+(all&&!legacyMark?75:0));
  assert.equal(solo.campaign.c3Instability,all&&!legacyMark?3:4);
  const result=rules.advance(g,cmd,options);
  assert.ok(result.game,result.error);
  assert.equal(result.game.campaign.activeEvent,'WE010');
  assert.equal(result.game.campaign.c3SurveyNetworkRestored,all?true:undefined);
  assert.equal(result.game.xp.Rowan,solo.xp.Rowan);
  assert.equal(result.game.campaign.c3Instability,solo.campaign.c3Instability);
  assert.equal(rules.advance(result.game,cmd,{...options,revision:8}).duplicate,true);
 }
});

test('EN052 honors an older save with an earned WE009 all-three marker and no separate Survey flag',()=>{
 const Encounters=require('../public/encounter-effects-v1070.js');
 const Deck=require('../public/encounter-deck-rules-33624.js');
 const {g}=fixture();
 g.partyHeroes=['Aldric'];g.hp=12;g.hero={x:0,y:0};g.actions=3;g.phase='Hero Phase';
 Object.assign(g.campaign,{activeEvent:'WE010',currentQuest:'Q028',downtime:false,c34EventReward_WE009:true});
 g.tiles={'0,0':{id:'L103',name:'Echoing Causeway',terrain:'Ancient',traits:['Ironspine','Deep Road','Bridge'],revealed:true,enemies:[]}};
 const card=Deck.catalog(g).find(row=>row.id==='EN052');
 const pending={card,hero:'Aldric',origin:{x:0,y:0},severity:1,encounterSerial33621:1};
 const first=Encounters.resolve(g,pending).game;
 assert.ok(first);
 assert.deepEqual(Encounters.hazardsAt(first,'0,0'),[]);
 assert.match(first.surveyFractureScope1061,/^Q028:/);
 const next=Encounters.resolve(JSON.parse(JSON.stringify(first)),{...pending,encounterSerial33621:2}).game;
 assert.equal(Encounters.hazardsAt(next,'0,0').length,1);
});

test('WE005 General Reputation loss requires a genuine expired day and respects the printed floor in both settlements',()=>{
 const {g,cmd,options}=fixture(),event=rules.event('WE005');
 const previous={event:'WE005',quest:'Q013',outcome:'Completed',day:1};
 const last={event:'WE005',quest:'Q014',outcome:'Failed',day:5};
 const scenario={activeEvent:'WE005',currentQuest:'Q014',day:5,questStatus:{Q013:'Completed',Q014:'Available',Q015:'Available'}};
 Object.assign(g.campaign,scenario,{history:[previous],lastQuestOutcome:last});
 Object.assign(cmd,{fromEvent:'WE005',fromQuest:'Q014'});
 assert.match(rules.advance(g,cmd,options).error,/required Main Quests/);
 g.campaign.history.push(last);
 g.campaign.day=4;
 assert.match(rules.advance(g,cmd,options).error,/required Main Quests/);
 g.campaign.day=5;
 const page=fs.readFileSync('public/index.html','utf8');
 const start=page.indexOf('function applyWorldEventResolution('),end=page.indexOf('\nfunction advanceWorldEvent(',start);
 assert.ok(start>=0&&end>start);
 const resolution=page.slice(start,end);
 for(const [before,after] of [[4,3],[-4,-5],[-5,-5]]){
  g.reputation=before;
  const advanced=rules.advance(g,cmd,options);
  assert.ok(advanced.game,advanced.error);
  assert.equal(advanced.receipt.forced,true);
  assert.equal(advanced.game.reputation,after);
  assert.equal(g.reputation,before);
  assert.deepEqual(rules.advance(advanced.game,cmd,{...options,revision:8}),{duplicate:true,receipt:advanced.receipt});
  const solo=structuredClone(g);
  const runtime={g:solo,campaignCompletedCount:()=>1,campaignRequiredComplete:()=>false,
   recordCampaignEffect:effect=>solo.campaign.effects.push(effect),questStatus:id=>solo.campaign.questStatus[id],log:()=>{}};
  vm.runInNewContext(resolution+';applyWorldEventResolution(event,true);',{...runtime,event});
  assert.equal(solo.reputation,after);
  assert.deepEqual(solo.campaign.effects,advanced.game.campaign.effects);
  assert.deepEqual(solo.campaign.questStatus, Object.fromEntries(Object.keys(scenario.questStatus).map(id=>[id,advanced.game.campaign.questStatus[id]])));
 }
});

test('WE001 grants Inspired after the first WE002 Quest setup and expires only that source at each Hero turn end',()=>{
 const quests=require('../public/quest-transition-rules-33626.js'),S=require('../public/status-rules-33627.js');
 const {g,cmd,options}=fixture();
 const advanced=rules.advance(g,cmd,options);
 assert.ok(advanced.game,advanced.error);
 const before=advanced.game;
 assert.deepEqual(before.campaign.we001OpeningInspiration1061,{state:'pending'});
 assert.ok(!S.has(before.heroRuntimeStates.Rowan,'Inspired'));
 for(const id of ['Q004','Q005','Q006']){
  const opening=structuredClone(before),rowan=opening.heroRuntimeStates.Rowan,lyra=opening.lyra;
  Object.assign(opening.campaign,{currentQuest:id,downtime:false});
  opening.round=1;lyra.hp=8;
  // Solo setup can already have started the selected Hero before adding the reward.
  rowan.statusActivation33627={start:'rowan-first'};
  lyra.statusActivation33627={start:'lyra-first'};
  rowan.conditions=['Inspired'];
  S.recordApplication(rowan,'Inspired',{source:'existing-source',round:1,duration:'Until removed.'});
  quests.applyOpeningStatuses(before,opening);
  assert.deepEqual(opening.campaign.we001OpeningInspiration1061,{state:'applied',quest:id,heroes:['Rowan','Lyra']});
  assert.deepEqual(rowan.statusDurations33628.Inspired.sources.map(source=>source.source),['existing-source','WE001']);
  assert.deepEqual(lyra.statusDurations33628.Inspired.sources.map(source=>source.source),['WE001']);
  const saved=JSON.parse(JSON.stringify(opening));
  const a=saved.heroRuntimeStates.Rowan,b=saved.lyra;
  S.end(a,{token:'rowan-first',round:1});
  assert.ok(S.has(a,'Inspired'));
  assert.deepEqual(a.statusDurations33628.Inspired.sources.map(source=>source.source),['existing-source']);
  assert.ok(S.has(b,'Inspired'));
  S.end(b,{token:'lyra-first',round:1});
  assert.ok(!S.has(b,'Inspired'));
  quests.applyOpeningStatuses(before,saved);
  assert.ok(!S.has(b,'Inspired'));
  const later=structuredClone(saved),laterBefore=structuredClone(saved);
  laterBefore.campaign.downtime=true;
  laterBefore.campaign.history.push({event:'WE002',quest:id,outcome:'Completed',day:1});
  later.campaign.currentQuest=id==='Q005'?'Q006':'Q005';
  quests.applyOpeningStatuses(laterBefore,later);
  assert.ok(!S.has(later.lyra,'Inspired'));
  assert.deepEqual(later.campaign.we001OpeningInspiration1061,saved.campaign.we001OpeningInspiration1061);
 }
});

test('WE001 Inspired migrates only a recorded pre-opening legacy settlement and rejects stale room receipt rewrites',()=>{
 const quests=require('../public/quest-transition-rules-33626.js'),S=require('../public/status-rules-33627.js');
 const {g,cmd,options}=fixture(),advanced=rules.advance(g,cmd,options);
 const before=advanced.game,stale=structuredClone(before);
 delete stale.campaign.we001OpeningInspiration1061;
 rules.preserveWE001OpeningInspiration(before,stale);
 assert.deepEqual(stale.campaign.we001OpeningInspiration1061,{state:'pending'});
 const unearned=structuredClone(before);
 delete unearned.campaign.we001OpeningInspiration1061;
 unearned.campaign.questStatus.Q003='Available';
 const forged=structuredClone(before);
 rules.preserveWE001OpeningInspiration(unearned,forged);
 assert.equal(forged.campaign.we001OpeningInspiration1061,undefined);
 forged.campaign.downtime=false;
 quests.applyOpeningStatuses(unearned,forged);
 assert.ok(!S.has(forged.heroRuntimeStates.Rowan,'Inspired'));
 for(const alreadyStarted of [false,true]){
  const old=structuredClone(before);
  delete old.campaign.we001OpeningInspiration1061;
  old.campaign.effects=['WE001: +1 Party Morale.'];
  if(alreadyStarted)old.campaign.history.push({event:'WE002',quest:'Q006',outcome:'Failed',day:1});
  const opening=structuredClone(old);
  opening.campaign.downtime=false;
  quests.applyOpeningStatuses(old,opening);
  assert.equal(S.has(opening.heroRuntimeStates.Rowan,'Inspired'),!alreadyStarted);
  assert.ok(!S.has(opening.lyra,'Inspired')); // Lyra is still at zero Health in this setup control.
 }
 const phase=structuredClone(before);
 delete phase.campaign.we001OpeningInspiration1061;
 rules.preserveWE001OpeningInspiration(g,phase,{phaseResult:true});
 assert.deepEqual(phase.campaign.we001OpeningInspiration1061,{state:'pending'});
});
