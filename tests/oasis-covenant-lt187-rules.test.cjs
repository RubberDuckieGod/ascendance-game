'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/enemy-world-v1074.js');
const Q=require('../public/quest-transition-rules-33626.js');

function fixture(id,solo=false){
 const event=id==='Q069'?'WE023':'WE022';
 const g={phase:'Hero Phase',round:3,activeHero:'Aldric',hp:12,actions:8,conditions:[],hero:{x:0,y:0},
  lyra:{hp:8,x:0,y:0,conditions:['Inspired']},partyHeroes:solo?['Aldric']:['Aldric','Lyra'],partyQuestItems:[],
  campaign:{currentQuest:id,activeEvent:event,day:2,questStatus:{[id]:'Available'},c6Sunfall:3},tiles:{}};
 const tile=(loc,enemies=[])=>({id:loc,revealed:true,enemies});
 if(id==='Q069'){
  g.campaign.c56Quest=Q.eclipseGateSetup(g).quest;
  g.tiles={'0,0':tile('L227',[{enemyId:'E123',hp:37,armor:4,max:37},{enemyId:'E119',hp:20}]),'1,0':tile('L229')};
 }else{
  const loc=id==='Q065'?'L220':'L223',max=id==='Q065'?1:2;
  const ids=[loc+'#0',loc+'#1',...(solo?[]:[id==='Q065'?'L220#2':'L224#0'])];
  g.campaign.c56Quest={id,resolved:false,flags:{},objectives:Object.fromEntries(ids.map(id=>[id,{loc:id.split('#')[0],max,hp:max}]))};
  g.tiles={'0,0':tile(loc),'1,0':tile(id==='Q065'?'L218':'L224',
   id==='Q065'?[{enemyId:'E116',hp:16},{enemyId:'E110',roomEnemyId3301:'spirit',hp:13}]:[])};
 }
 return g;
}
function pay(g,objectiveId){return W.resolveCovenantObjective(g,'Aldric',{tileKey:W.key(g.hero),objectiveId});}

for(const solo of [true,false])test('LT187 Q065 settles '+(solo?'two solo':'three party')+' paid Shrines and only cleanses a harmful Status',()=>{
 const g=fixture('Q065',solo),q=g.campaign.c56Quest;
 g.conditions=['Inspired','Weakened'];
 g.tiles['0,0'].enemies.push({enemyId:'E118',hp:16});
 assert.match(pay(g,'L220#0').error,/Clear this Location/);
 assert.equal(g.actions,8);
 g.tiles['0,0'].enemies=[];
 g.attackOnlyActions=8;
 assert.match(pay(g,'L220#0').error,/1 general Action/);
 g.attackOnlyActions=0;
 assert.equal(pay(g,'L220#0').removedStatus,'Weakened');
 assert.deepEqual(g.conditions,['Inspired']);
 assert.match(pay(g,'L220#0').error,/living Echo Shrine/);
 const second=pay(g,'L220#1');
 assert.equal(second.pacified,'spirit');
 assert.deepEqual(g.tiles['1,0'].enemies.map(W.enemyId),['E116']);
 assert.equal(second.completed,solo);
 if(!solo)assert.equal(pay(g,'L220#2').completed,true);
 assert.equal(W.q065Victory(g),true);
 assert.equal(g.campaign.c6Sunfall,3);
 assert.deepEqual(g.partyQuestItems,[]);
 const stale=fixture('Q065',solo);
 assert.match(W.covenantValidatePhase(stale,g),/paid Hero Actions/);
 W.preserve(g,stale);
 assert.deepEqual(stale.campaign.c56Quest.objectives,q.objectives);
});

test('LT187 Q066 physically removes one opening Mirror Ward with the Seal',()=>{
 for(const items of [[],[{id:'LT187',qty:0}],['LT187']]){
  const g=fixture('Q066');
  g.partyQuestItems=items;
  const held=items[0]==='LT187';
  assert.equal(W.q066WardAid(g),held);
  assert.equal(W.q066WardAid(g),false);
  assert.equal(W.q066WardRemoved(g),held);
  const wards=g.campaign.c56Quest.objectives;
  assert.deepEqual(Object.values(wards).map(ward=>ward.hp),held?[0,2,2]:[2,2,2]);
  assert.equal(wards['L223#0'].removedByLT187===true,held);
  assert.deepEqual(g.partyQuestItems,items);
 }
});

test('LT187 Q069 waives only the first paid Anchor spawn and keeps the physical Seal and opening Champion',()=>{
 for(const held of [true,false]){
  const g=fixture('Q069'),q=g.campaign.c56Quest;
  g.partyQuestItems=held?['LT187']:[{id:'LT187',qty:0}];
  g.campaign.c6OasisCovenant=true;
  g.conditions=['Inspired'];g.hp=12;
  assert.equal(W.enemyArmor(g,g.tiles['0,0'].enemies[0]),2);
  assert.equal(pay(g,'L227#0').afterHp,1);
  const first=pay(g,'L227#0');
  assert.equal(first.ordinal,1);
  assert.equal(W.enemyArmor(g,g.tiles['0,0'].enemies[0]),1);
  assert.equal(first.oasisCancelled===true,held);
  assert.equal(q.flags.oasisCancelUsed,held);
  assert.deepEqual(g.tiles['0,0'].enemies.map(W.enemyId),held?['E123','E119']:['E123','E119','E119']);
  assert.equal(pay(g,'L227#1').afterHp,1);
  assert.equal(pay(g,'L227#1').ordinal,2);
  assert.deepEqual(g.conditions,[]);
  assert.deepEqual(g.lyra.conditions,[]);
  g.hero.x=1;
  assert.equal(pay(g,'L229#0').afterHp,1);
  assert.equal(pay(g,'L229#0').spawnedEnemyId,'E119');
  assert.equal(pay(g,'L229#1').afterHp,1);
  assert.ok(pay(g,'L229#1').activationUid);
  assert.deepEqual(g.tiles['1,0'].enemies.map(W.enemyId),['E119']);
  assert.deepEqual(g.partyQuestItems,held?['LT187']:[{id:'LT187',qty:0}]);
  assert.equal(W.q069Victory(g),false);
  assert.equal(W.state(g).pending[0].ability,'Q069.AnchorBreak');
 }
});

test('Q069 authored opening preserves Prism damage, exact solo count and party reinforcements',()=>{
 for(const size of [1,2,3,4]){
  const g={partyHeroes:['Aldric','Lyra','Garruk','Rowan'].slice(0,size),partyQuestItems:['LT188','LT187'],campaign:{c6Sunfall:6}};
  const {quest,enemyIds,boostedIds}=Q.eclipseGateSetup(g);
  assert.equal(quest.objectives['L227#0'].hp,1);
  assert.equal(quest.flags.oasisCancelUsed,false);
  assert.equal(Object.keys(quest.objectives).length,size===1?3:4);
  assert.deepEqual(enemyIds,['E123','E122','E119',...(size>=3?['E119']:[]),...(size>=4?['E122']:[])]);
  assert.deepEqual(boostedIds,['E122','E119']);
 }
});

test('LT187 and LT188 retain independent Q069 outcomes without treating the Seal as recovery protection',()=>{
 const H=require('../public/healing-summons-rules-33627.js');
 for(const prism of [false,true]){
  const g=fixture('Q069');
  g.partyQuestItems=['LT187',...(prism?['LT188']:[])];
  g.campaign.c6Sunfall=6;
  Object.assign(g.tiles['0,0'],{terrain:'Solar'});
  g.hp=5;
  g.campaign.c56Quest=Q.eclipseGateSetup(g).quest;
  if(!prism)assert.equal(pay(g,'L227#0').afterHp,1);
  const first=pay(g,'L227#0');
  assert.equal(first.ordinal,1);
  assert.equal(first.oasisCancelled,true);
  assert.deepEqual(g.tiles['0,0'].enemies.map(W.enemyId),['E123','E119']);
  assert.equal(H.heal(g,'Aldric',2,{},'Aldric'),prism?2:1);
  assert.deepEqual(g.partyQuestItems,['LT187',...(prism?['LT188']:[])]);
 }
});

for(const solo of [true,false])test(`LT188 restores ${solo?'two solo':'three party'} Dawn Prisms for one Sunfall reduction and one award`,()=>{
 const S=require('../public/status-rules-33627.js'),rewards=require('../public/quest-rewards-rules-33622.js');
 const g=fixture('Q069',solo),sites=['L204','L221',...(solo?[]:['L226'])];
 Object.assign(g.campaign,{currentQuest:'Q068',questStatus:{Q068:'Available'},history:[],instanceId32537:'dawn-prism'});
 g.roomAuthority3300={turnHero:'Aldric'};
 g.campaign.c56Quest={id:'Q068',resolved:false,flags:{},objectives:Object.fromEntries(sites.map(loc=>[loc+'#0',{loc,max:1,hp:1}]))};
 g.tiles=Object.fromEntries(sites.map((id,index)=>[`${index},0`,{id,revealed:true,enemies:[]} ]));
 g.tiles['1,0'].c56Mirage=true;
 const completion=()=>{
  const next=structuredClone(g);
  next.campaign.questStatus.Q068='Completed';
  next.campaign.lastQuestOutcome={quest:'Q068',outcome:'Completed',day:2};
  next.campaign.history.push({...next.campaign.lastQuestOutcome,event:'WE023'});
  next.campaign.day=3;
  return next;
 };
 assert.match(rewards.awardTransition(g,completion(),{actor:'Aldric'}).error,/Restore every placed Dawn Prism/);
 g.tiles['0,0'].enemies.push({enemyId:'E122',hp:1});
 assert.match(pay(g,'L204#0').error,/Clear this Location/);
 g.tiles['0,0'].enemies=[];
 assert.equal(pay(g,'L204#0').ordinal,1);
 assert.equal(S.has(g,'Inspired'),true);
 assert.equal(g.campaign.c6Sunfall,3);
 assert.match(pay(g,'L204#0').error,/living Dawn Prism/);
 assert.match(pay(g,'L221#0').error,/current revealed Location/);
 g.hero.x=1;assert.equal(pay(g,'L221#0').completed,solo);
 assert.equal(g.tiles['1,0'].c56Mirage,undefined);
 if(!solo){g.hero.x=2;assert.equal(pay(g,'L226#0').completed,true);}
 assert.equal(g.actions,8-sites.length);
 assert.equal(g.campaign.c6Sunfall,2);
 assert.equal(g.campaign.c6DawnBeaconRestored,true);
 assert.equal(W.q068Victory(g),true);
 const next=completion(),award=rewards.awardTransition(g,next,{actor:'Aldric'});
 assert.deepEqual(award.receipt.questItems,['LT188']);
 assert.equal(next.campaign.c6Sunfall,2);
 assert.deepEqual(g.partyQuestItems,['LT188']);
 assert.equal(rewards.awardTransition(g,next,{actor:'Aldric'}).duplicate,true);
 assert.deepEqual(Object.values(Q.eclipseGateSetup(g).quest.objectives).map(row=>row.hp),solo?[1,2,2]:[1,2,2,2]);
});

test('LT188 cancels one legal Q072 pressure reduction per round across healing entry points and fresh attempts',()=>{
 const H=require('../public/healing-summons-rules-33627.js'),S=require('../public/status-rules-33627.js');
 const forge=(quest='Q072',track=6,item=['LT188'])=>({phase:'Hero Phase',round:2,activeHero:'Aldric',hero:{x:0,y:0},hp:7,maxHp:12,actions:3,conditions:[],
  lyra:{x:0,y:0,hp:4,maxHp:8,actions:3,conditions:[]},partyHeroes:['Aldric','Lyra'],partyQuestItems:item,equipped:{},
  tiles:{'0,0':{id:'L235',terrain:'Solar',revealed:true,enemies:[]}},campaign:{currentQuest:quest,activeEvent:quest<'Q070'?'WE023':'WE024',
   c6Sunfall:track,instanceId32537:'dawn-restore',questAttempt:1,day:1}});
 const heal=(g,h='Aldric',amount=2)=>H.heal(g,h,amount,{},h);
 const g=forge();
 g.hp=S.maxHp(g,'Aldric');
 assert.equal(heal(g),0);
 g.hp=7;g.noHealUntilRound=g.round;
 assert.equal(heal(g),0);
 delete g.noHealUntilRound;
 assert.equal(g.campaign.eclipseRecovery1061,undefined);
 assert.equal(heal(g),2);
 assert.equal(g.campaign.eclipseRecovery1061.prism,true);
 const stale=forge();S.preserveEclipseRecovery(g,stale);
 assert.deepEqual(stale.campaign.eclipseRecovery1061,g.campaign.eclipseRecovery1061);
 assert.equal(heal(stale),2);
 stale.lyra.conditions=['Regenerating'];
 assert.equal(S.heroStart(stale,'Lyra',{token:'heal-lyra'}).events.find(e=>e.kind==='heal')?.amount,0);
 assert.equal(heal(stale,'Lyra'),2);
 stale.round++;
 assert.equal(heal(stale,'Lyra',1),1);
 assert.equal(stale.campaign.eclipseRecovery1061.round,3);
 const old=forge('Q069');assert.equal(heal(old),2);
 const finale=forge();S.preserveEclipseRecovery(old,finale);
 assert.equal(finale.campaign.eclipseRecovery1061,undefined);
 assert.equal(heal(finale),2);
 for(const [quest,track,amount] of [['Q072',5,2],['Q072',6,1],['Q072',7,1],['Q072',8,2],['Q071',7,2],['Q069',7,1]]){
  assert.equal(heal(forge(quest,track,[{id:'LT188',qty:0}])),amount,`${quest}, Sunfall ${track}`);
 }
 const ruins=forge();ruins.tiles['0,0'].terrain='Ruins';
 assert.equal(heal(ruins),2);assert.equal(ruins.campaign.eclipseRecovery1061,undefined);
});

test('LT188 Q068 gives the exact printed prerequisites a legal path from Temple through Observatory and Sunforge',()=>{
 const fs=require('node:fs'),path=require('node:path'),locations=require('../public/location-quest-rules-33627.js');
 const scout=require('../server/scout-kit-explore-1061.js');
 const printed=fs.readFileSync(path.join(__dirname,'../public/campaign56-3350.js'),'utf8').split('\n').find(line=>line.startsWith('const C56_LOCATIONS='));
 const cards=Object.fromEntries(JSON.parse(printed.slice('const C56_LOCATIONS='.length,-1)).map(card=>[card.id,card]));
 const g=fixture('Q069');
 g.campaign.currentQuest='Q068';
 g.campaign.c56Quest={id:'Q068',resolved:false,flags:{revealed:{L204:true}},
  objectives:Object.fromEntries(['L204','L221','L226'].map(id=>[id+'#0',{loc:id,hp:1,max:1}]))};
 g.tiles={'0,0':{...cards.L204,revealed:true}};
 g.pool=['L218','L221','L226','L227'].map(id=>cards[id]);
 assert.equal(locations.repairLocationPool(g,{pendingByHero:{Lyra:{kind:'explore',tile:cards.L225}}}).changed,false);
 assert.equal(locations.repairLocationPool(g).changed,true);
 assert.equal(locations.repairLocationPool(g).changed,false);
 assert.deepEqual(g.pool.map(row=>row.id),['L218','L221','L226','L227','L225']);
 assert.equal(cards.L225.required,'Palace of Noon or Observatory');
 assert.equal(cards.L226.required,'Sunforge');
 assert.equal(cards.L227.required,'Eclipse Stair');
 assert.deepEqual(g.pool.filter(tile=>scout.legalPlacements(g,'Aldric',tile).length).map(tile=>tile.id),['L221']);
 for(const id of ['L221','L225','L226']){
  const tile=g.pool.find(row=>row.id===id);
  const placement=scout.legalPlacements(g,'Aldric',tile)[0];
  assert.ok(placement,id);
  g.tiles[`${placement.x},${placement.y}`]={...tile,revealed:true,edges:placement.edges};
  Object.assign(g.hero,{x:placement.x,y:placement.y});
  g.pool=g.pool.filter(row=>row.id!==id);
 }
 assert.equal(locations.q068LocationAvailable(g,cards.L227),false);
 assert.deepEqual(scout.legalPlacements(g,'Aldric',cards.L227),[]);
 for(const prism of Object.values(g.campaign.c56Quest.objectives))prism.hp=0;
 assert.equal(locations.q068LocationAvailable(g,cards.L227),true);
 assert.ok(scout.legalPlacements(g,'Aldric',cards.L227).length);
});
