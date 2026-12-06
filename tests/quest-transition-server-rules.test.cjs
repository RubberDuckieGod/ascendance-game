'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const rules=require('../public/quest-transition-rules-33626.js');
const clone=x=>structuredClone(x);
const craftedArtifacts=[
 {recipeId:'CR187',resultId:'Campaign',name:'Restored Chieftain Crown',owner:'Garruk',at:'2026-12-04T12:00:00.000Z'},
 {recipeId:'CR190',resultId:'Campaign',name:'Mounted Ascendant Keystone',owner:'Rowan',at:'2026-12-04T12:01:00.000Z'},
 {recipeId:'CR194',resultId:'Legendary Treasure',name:'World Tree Reliquary',owner:'Rowan',at:'2026-12-05T16:00:00.000Z'},
];
const craftedRelic={recipeId:'CR200',resultId:'Campaign',name:'Goblin Uprising Commemorative Relic',owner:'Garruk',at:'2026-12-04T12:00:00.000Z'};
function game(){return {hp:14,actions:3,hero:{x:0,y:0},heroDeck:[],heroHand:[],heroDiscard:[],partyHeroes:['Rowan','Garruk'],activeHero:'Rowan',round:1,phase:'Hero Phase',gold:75,reputation:3,xp:{Rowan:250,Garruk:175},levels:{Rowan:3,Garruk:2},inventory:{Rowan:[],Garruk:[]},equipped:{Rowan:{Weapon:'EQ001',Armor:null,Accessory:[]},Garruk:{Weapon:'EQ130',Armor:'EQ137',Accessory:['EQ140']}},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:[]},heroKills3259:{Rowan:9,Garruk:8},heroRuntimeStates:{Rowan:{hp:0,maxHp:9,actions:0,x:1,y:0,conditions:[],deck:[],hand:[],discard:[]},Garruk:{hp:4,maxHp:12,actions:0,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]}},tiles:{'0,0':{id:'L000',name:'Stonebrook',enemies:[]},'1,0':{id:'L017',name:'Old board',enemies:[{name:'Old Enemy',type:'Raider',hp:5,attack:1,armor:0}]}},pool:[{id:'L001'}],encDeck:[],encDiscard:[],searchDeck:[],campaign:{currentQuest:'Q001',activeEvent:'WE001',day:2,instanceId32537:'ISOLATED-CAMPAIGN',downtime:true,questStatus:{Q001:'Completed',Q002:'Available'},history:[{quest:'Q001',outcome:'Completed'}],lastQuestOutcome:{quest:'Q001',outcome:'Completed'},heroFates:{Rowan:{status:'Lost'},Garruk:{status:'Active'}},q001:{resolved:true,captainDefeated:true}}}}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function start(dir,p){const proc=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const stream of[proc.stdout,proc.stderr])stream.on('data',d=>{log=(log+d).slice(-5000)});for(let n=0;n<100;n++){try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return proc}catch(_){}if(proc.exitCode!==null)throw Error(log);await new Promise(r=>setTimeout(r,50))}proc.kill();throw Error('Isolated server startup deadline')}
async function stop(proc){if(proc&&proc.exitCode===null){const end=once(proc,'exit');proc.kill('SIGTERM');await end}}
async function client(p,room,role){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({room,from:role,type,data}));return at},async wait(at,predicate){for(let n=0;n<150;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,20))}throw Error('No expected isolated server response: '+messages.slice(at).map(m=>m.type).join(','))},close(){ws.close()}}}
function candidate(state){const out=clone(state),g=out.game;Object.assign(g,rules.canonicalResources(g,'Q002').values);g.round=1;g.phase='Hero Phase';g.tiles={'0,0':{id:'L000',name:'Stonebrook',enemies:[]}};g.pool=[{id:'L001'},{id:'L004'}];g.campaign.currentQuest='Q002';g.campaign.downtime=false;g.campaign.q002={resolved:false,wagons:[]};for(const st of Object.values(g.heroRuntimeStates)){st.x=0;st.y=0;st.hp=12;st.actions=3}return out}
test('actual server commits/rebases/persists next Quest atomically and refuses forged, stale, replayed and foreign work',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-quest-atomic-')),p=await port(),room='ATOMIC-TEST',clients=[];let proc;
 try{
  proc=await start(dir,p);const a=await client(p,room,'Rowan');clients.push(a);const initial=game();initial.inventory.Garruk=[{kind:'loot',id:'LT149',qty:1}];initial.campaign.usesAscendanceTokens=true;initial.campaign.ascendanceTokens=7;initial.campaign.repPerks3360={quest:{Q001:{startPerks3360:true}},event:{},downtime:{}};initial.craftedSpecials=clone(craftedArtifacts);let at=a.send('NEW_GAME_JOIN',{game:initial});await a.wait(at,m=>m.type==='PARTY_LOBBY');
  const b=await client(p,room,'Garruk');clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await new Promise(r=>setTimeout(r,30));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');
  at=a.send('REQUEST_STATE',{});let current=await a.wait(at,m=>m.type==='ROOM_STATE');const before=clone(current.data),rev=current.revision;
  const cmd={id:'NEXT-Q002',baseRevision:rev,fromQuest:'Q001',quest:'Q002',state:candidate(before)};
  at=b.send('QUEST_TRANSITION_33626',cmd);assert.match((await b.wait(at,m=>m.type==='QUEST_TRANSITION_REJECTED_33626')).data.reason,/host/);
  at=a.send('QUEST_TRANSITION_33626',{...cmd,baseRevision:rev-1});assert.match((await a.wait(at,m=>m.type==='QUEST_TRANSITION_REJECTED_33626')).data.reason,/changed/);
  const forged=clone(cmd);forged.state.game.gold++;at=a.send('QUEST_TRANSITION_33626',forged);assert.match((await a.wait(at,m=>m.type==='QUEST_TRANSITION_REJECTED_33626')).data.reason,/gold/);
  at=a.send('QUEST_TRANSITION_33626',cmd);const ack=await a.wait(at,m=>m.type==='QUEST_TRANSITION_ACK_33626');assert.equal(ack.data.duplicate,false);assert.equal(ack.data.state.game.campaign.currentQuest,'Q002');assert.equal(ack.data.state.game.round,1);assert.deepEqual(Object.keys(ack.data.state.game.tiles),['0,0']);assert.equal(ack.data.state.game.heroRuntimeStates.Rowan.hp,9);assert.equal(ack.data.state.game.heroRuntimeStates.Garruk.hp,12);assert.equal(ack.data.state.game.levels.Rowan,1);assert.equal(ack.data.state.game.levels.Garruk,2);assert.equal(ack.data.state.game.gold,75);assert.equal(ack.data.state.game.reputation,3);assert.equal(ack.data.turn.actions.Rowan,0);assert.equal(ack.data.turn.actions.Garruk,0);assert.equal(ack.data.turn.started.Rowan,false);assert.deepEqual(ack.data.exploration.pendingByHero,{});
  assert.deepEqual(ack.data.state.game.craftedSpecials,craftedArtifacts);
  for(const key of ['heroState','resource','combat','phase','exploration'])assert.ok(ack.data[key].seq>Number(before.game[key==='heroState'?'heroAuthority3303':key==='resource'?'resourceAuthority3310':key==='phase'?'phaseAuthority3311':key==='exploration'?'explorationAuthority3305':'combatAuthority3301']?.seq||0));
  await b.wait(0,m=>m.type==='QUEST_TRANSITION_STATE_33626'&&m.data.id===cmd.id);
  assert.equal(ack.data.state.game.startingHealingPotionsInitialized,true);assert.equal(ack.data.state.game.startingPotionRosterFix3233,true);assert.deepEqual(ack.data.state.game.inventory.Garruk,before.game.inventory.Garruk);assert.deepEqual(ack.data.state.game.inventory.Rowan,[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);
  assert.equal(ack.data.state.game.campaign.ascendanceTokens,8);assert.equal(ack.data.state.game.relicShardQuest33612['Q002:2:0'],true);assert.equal(ack.data.state.game.campaign.repPerks3360.quest.Q002.startPerks3360,true);
  at=a.send('TURN_COMMAND',{id:'CLAIM-NEW',hero:'Rowan',op:'CLAIM_TURN',round:1,questEpoch33626:1});const turn=await a.wait(at,m=>m.type==='TURN_COMMAND_ACK');assert.equal(turn.data.turn.turnHero,'Rowan');assert.equal(turn.data.turn.actions.Rowan,3);
  at=a.send('HERO_COMMAND',{id:'OLD-HERO',hero:'Rowan',round:1,questEpoch33626:0,changes:[{hero:'Rowan',hpDelta:-1}]});assert.match((await a.wait(at,m=>m.type==='HERO_COMMAND_REJECTED')).data.reason,/Quest changed/);
  at=a.send('RESOURCE_COMMAND',{id:'OLD-RESOURCE',hero:'Rowan',round:1,baseSeq:0,questEpoch33626:0,resources:{gold:999}});assert.match((await a.wait(at,m=>m.type==='RESOURCE_COMMAND_REJECTED')).data.reason,/Quest changed/);
  at=a.send('QUEST_TRANSITION_33626',cmd);const duplicate=await a.wait(at,m=>m.type==='QUEST_TRANSITION_ACK_33626');assert.equal(duplicate.data.duplicate,true);assert.equal(duplicate.data.turn.turnHero,'Rowan');assert.equal(duplicate.data.state.game.heroRuntimeStates.Rowan.hp,9);assert.equal(duplicate.data.state.game.gold,75);
  const oldPatch=clone(duplicate.data.state);oldPatch.game.campaign.currentQuest='Q003';at=a.send('GAME_PATCH_3322',{baseRevision:duplicate.revision,state:oldPatch,questEpoch33626:1});assert.match((await a.wait(at,m=>m.type==='GAME_PATCH_REJECTED_3322')).data.reason,/atomic Quest transition/);
  const stripped=clone(duplicate.data.state);delete stripped.game.questTransitionAuthority33626;delete stripped.game.startingHealingPotionsInitialized;delete stripped.game.startingPotionRosterFix3233;delete stripped.game.relicShardQuest33612;delete stripped.game.campaign.repPerks3360;delete stripped.game.craftedSpecials;
  delete stripped.game.campaign.usesAscendanceTokens;
  delete stripped.game.campaign.ascendanceTokens;
  at=a.send('GAME_PATCH_3322',{baseRevision:duplicate.revision,state:stripped,questEpoch33626:1});const kept=await a.wait(at,m=>m.type==='STATE');assert.equal(kept.data.game.startingHealingPotionsInitialized,true);assert.equal(kept.data.game.startingPotionRosterFix3233,true);assert.deepEqual(kept.data.game.inventory.Garruk,before.game.inventory.Garruk);assert.equal(kept.data.game.questTransitionAuthority33626.epoch,1);assert.equal(kept.data.game.relicShardQuest33612['Q002:2:0'],true);assert.equal(kept.data.game.campaign.repPerks3360.quest.Q002.startPerks3360,true);
  assert.equal(kept.data.game.campaign.usesAscendanceTokens,true);
  assert.equal(kept.data.game.campaign.ascendanceTokens,8);
  assert.deepEqual(kept.data.game.craftedSpecials,craftedArtifacts);
  at=a.send('RESOURCE_COMMAND',{id:'OLD-AFTER-PATCH',hero:'Rowan',round:1,questEpoch33626:0,resources:{gold:999}});assert.match((await a.wait(at,m=>m.type==='RESOURCE_COMMAND_REJECTED')).data.reason,/Quest changed/);
  for(const type of ['LEAVE_PARTY','SET_AWAY']){at=a.send(type,{hero:'Garruk',state:before,questEpoch33626:0});assert.match((await a.wait(at,m=>m.type===type+'_REJECTED')).data.reason,/Quest changed/)}
  const newcomer=await client(p,room,'Aldric');clients.push(newcomer);at=newcomer.send('JOIN',{});await newcomer.wait(at,m=>m.type==='ROOM_STATE');at=newcomer.send('REQUEST_TURN_STATE',{});const freshTurn=await newcomer.wait(at,m=>m.type==='TURN_STATE');assert.equal(freshTurn.data.started.Aldric,false);assert.equal(freshTurn.data.actions.Aldric,0);
  const persisted=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state;assert.equal(persisted.game.questTransitionAuthority33626.epoch,1);assert.equal(persisted.game.questTransitionAuthority33626.commands[cmd.id].quest,'Q002');assert.equal(persisted.game.heroRuntimeStates.Rowan.hp,9);
  for(const c of clients)c.close();await new Promise(r=>setTimeout(r,30));await stop(proc);proc=await start(dir,p);const c=await client(p,room,'Rowan');clients.push(c);at=c.send('JOIN',{});const restored=await c.wait(at,m=>m.type==='ROOM_STATE');assert.equal(restored.data.game.campaign.currentQuest,'Q002');assert.equal(restored.data.game.round,1);assert.equal(restored.data.game.questTransitionAuthority33626.epoch,1);assert.equal(restored.data.game.heroRuntimeStates.Rowan.hp,9);assert.equal(restored.data.game.levels.Rowan,1);assert.ok(restored.data.game.roomAuthority3300.seq>=duplicate.data.turn.seq);assert.ok(restored.data.game.combatAuthority3301.seq>=ack.data.combat.seq);at=c.send('QUEST_TRANSITION_33626',cmd);const restartedDuplicate=await c.wait(at,m=>m.type==='QUEST_TRANSITION_ACK_33626');assert.equal(restartedDuplicate.data.duplicate,true);assert.equal(restartedDuplicate.data.state.game.questTransitionAuthority33626.epoch,1);assert.equal(restartedDuplicate.data.state.game.campaign.ascendanceTokens,8);assert.deepEqual(restartedDuplicate.data.state.game.partyHeroes,restored.data.game.partyHeroes);
  assert.deepEqual(restored.data.game.craftedSpecials,craftedArtifacts);
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('older active room saves retain only their canonical crafted Campaign records on compatibility patches',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-crafted-campaign-')),p=await port(),clients=[];let proc;
 const cases=[['LEGACY-CRAFTED',craftedArtifacts],['LEGACY-RELIC',[craftedRelic,craftedArtifacts[1]]],['LEGACY-UNCRAFTED',undefined]];
 try{
  for(const [room,records] of cases){
   const g=game();g.campaign.downtime=false;
   if(records)g.craftedSpecials=clone(records);
   fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  proc=await start(dir,p);
  for(const [room,records] of cases){
   const socket=await client(p,room,'Garruk');clients.push(socket);
   const initial=await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
   assert.deepEqual(initial.data.game.craftedSpecials,records);
   const forged=clone(initial.data);
   forged.game.craftedSpecials=[{...craftedArtifacts[0],owner:'Garruk',name:'Forged result'},{...craftedRelic,owner:'Rowan'},
    {...craftedArtifacts[2],owner:'Garruk'}];
   const reply=await socket.wait(socket.send('GAME_PATCH_3322',{baseRevision:initial.revision,state:forged}),m=>m.type==='STATE'||m.type==='GAME_PATCH_REJECTED_3322');
   assert.equal(reply.type,'STATE',reply.data.reason);
   assert.deepEqual(reply.data.game.craftedSpecials,records);
   const legacy={recipeId:'CR181',resultId:'Upgrade',name:'Bear-Hide Armor Padding',owner:'Garruk',at:'2026-12-04T12:02:00.000Z'};
   const withLegacy=clone(reply.data),expected=[legacy,...(records||[])];
   withLegacy.game.craftedSpecials=[...forged.game.craftedSpecials,legacy];
   const merged=await socket.wait(socket.send('GAME_PATCH_3322',{baseRevision:reply.revision,state:withLegacy}),m=>m.type==='STATE'||m.type==='GAME_PATCH_REJECTED_3322');
   assert.equal(merged.type,'STATE',merged.data.reason);
   assert.deepEqual(merged.data.game.craftedSpecials,expected);
   const saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;
   assert.deepEqual(saved.craftedSpecials,expected);
  }
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('marked-room Retreat settles only the authoritative attempt and refuses pending prompts and fabricated state',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-masterworks-retreat-')),p=await port(),clients=[];let proc;
 try{
  for(const room of ['RETREAT-READY','RETREAT-PENDING','RETREAT-DEADLINE']){
   const g=game();const c=g.campaign;c.masterworksDowntime1061=true;c.masterworksDowntimeAuthority1061=c.instanceId32537;c.downtime=false;c.day=room==='RETREAT-DEADLINE'?5:2;
   c.questStatus.Q001='Available';c.q001={resolved:false,rescued:1,captainDefeated:false};
   c.lastQuestOutcome={quest:'Q003',outcome:'Retreated',day:1};c.history=[{event:'WE001',...c.lastQuestOutcome}];
   c.heroFates.Rowan={status:'Lost',quest:'Q001',day:c.day};c.heroFates.Garruk={status:'Active'};
   if(room==='RETREAT-READY')g.inventory.Rowan=[{id:'LT001',kind:'loot',key:'loot:LT001',qty:'7'}];
   const state={game:g,adventureStarted32723:true,pending:{pLoc:null,pSearch:null,pEnc:null}};
   if(room==='RETREAT-PENDING')state.explorationAuthority3305={pendingByHero:{Garruk:{kind:'search',hero:'Garruk',tileKey:'0,0',card:{id:'SD001'}}}};
   fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state}));
  }
  proc=await start(dir,p);
  const join=async(room,hero)=>{
   const socket=await client(p,room,hero);clients.push(socket);
   const at=socket.send('JOIN',{});await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL');
   return socket;
  };
  const read=socket=>socket.wait(socket.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
  const sendRetreat=(socket,cmd)=>socket.wait(socket.send('QUEST_RETREAT_1061',cmd),m=>/^QUEST_RETREAT_1061_(?:ACK|REJECTED)$/.test(m.type));
  const identity=(packet,id)=>{
   const c=packet.data.game.campaign;
   return {id,baseRevision:packet.revision,campaignId:c.instanceId32537,event:c.activeEvent,quest:c.currentQuest,day:c.day,questEpoch33626:0};
  };
  const ready=await join('RETREAT-READY','Garruk'),defeated=await join('RETREAT-READY','Rowan');
  const before=await read(ready),cmd=identity(before,'normal-retreat');
  assert.equal(before.data.game.inventory.Rowan[0].qty,'7');
  assert.match((await sendRetreat(defeated,cmd)).data.reason,/living Hero/);
  assert.match((await sendRetreat(ready,{...cmd,baseRevision:cmd.baseRevision-1})).data.reason,/Quest changed/);
  assert.match((await sendRetreat(ready,{...cmd,day:1})).data.reason,/Quest changed/);
  for(const fields of [{history:[]},{heroFates:{Garruk:{status:'Lost'}}},{state:before.data}]){
   assert.match((await sendRetreat(ready,{...cmd,...fields})).data.reason,/only the current Quest identity/);
  }
  const fake=clone(before.data);fake.game.campaign.downtime=true;fake.game.campaign.history=[];
  fake.game.campaign.lastQuestOutcome={quest:'Q001',outcome:'Retreated',day:2};
  fake.game.campaign.heroFates.Garruk={status:'Lost',quest:'Q001',day:2};
  const patchReply=await ready.wait(ready.send('GAME_PATCH_3322',{baseRevision:before.revision,questEpoch33626:0,state:fake}),m=>m.type==='GAME_PATCH_REJECTED_3322');
  assert.match(patchReply.data.reason,/Finish your current Quest/);
  const accepted=await sendRetreat(ready,cmd);assert.equal(accepted.type,'QUEST_RETREAT_1061_ACK',accepted.data.reason);
  const peer=await defeated.wait(0,m=>m.type==='STATE'&&m.revision===accepted.revision);
  const next=peer.data.game,c=next.campaign;
  assert.deepEqual(c.history.slice(0,-1),before.data.game.campaign.history);
  const {at,heroes32548,kills32548,...row}=c.history.at(-1);
  assert.deepEqual(row,{event:'WE001',quest:'Q001',outcome:'Retreated',day:2});
  assert.ok(Number.isFinite(Date.parse(at)));assert.deepEqual(heroes32548,['Rowan','Garruk']);assert.deepEqual(kills32548,{Rowan:9,Garruk:8});
  assert.equal(c.day,3);assert.equal(c.downtime,true);assert.equal(c.q001.rescued,0);
  assert.equal(c.heroFates.Garruk.status,'Active');assert.equal(next.heroRuntimeStates.Garruk.hp,4);
  assert.deepEqual(c.partyStash1061.items.map(({item})=>[item.id,item.qty]),[['LT001',7],['EQ001',1]]);
  assert.deepEqual(next.xp,before.data.game.xp);assert.equal(next.gold,before.data.game.gold);
  assert.equal((await sendRetreat(ready,cmd)).type,'QUEST_RETREAT_1061_REJECTED');
  assert.deepEqual((await read(ready)).data.game.campaign.history,c.history);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'RETREAT-READY.json'),'utf8')).state.game.campaign.partyStash1061,c.partyStash1061);
  const blocked=await join('RETREAT-PENDING','Garruk'),blockedBefore=await read(blocked);
  const rejected=await sendRetreat(blocked,identity(blockedBefore,'pending-retreat'));
  assert.match(rejected.data.reason,/outstanding prompts/);
  assert.equal((await read(blocked)).data.game.campaign.downtime,false);
  const final=await join('RETREAT-DEADLINE','Garruk'),finalBefore=await read(final);
  const finalAck=await sendRetreat(final,identity(finalBefore,'final-day-retreat'));
  assert.equal(finalAck.type,'QUEST_RETREAT_1061_ACK',finalAck.data.reason);
  const closed=(await read(final)).data.game.campaign;
  assert.equal(closed.downtime,true);assert.equal(closed.activeEvent,'WE001');assert.equal(closed.day,5);
  assert.equal(rules.deadlineSpent({campaign:closed}),true);
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('marked victory aftermath closes only through the authorized terminal phase result',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-masterworks-after-defeat-')),p=await port(),room='AFTERMATH-CLOSE';let proc,actor;
 try{
  const g=game(),c=g.campaign;
  c.masterworksDowntime1061=true;c.masterworksDowntimeAuthority1061=c.instanceId32537;c.currentQuest='Q003';c.downtime=false;c.day=2;c.questStatus.Q003='Completed';
  c.lastQuestOutcome={quest:'Q003',outcome:'Completed',day:1};c.history=[{event:'WE001',...c.lastQuestOutcome}];
  c.afterQuestExplore32920={active:true,quest:'Q003'};c.afterQuestExploreDismissed32920={Q003:false};
  c.heroFates.Rowan={status:'Downed',quest:'Q003',day:1};c.heroFates.Garruk={status:'Active'};
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  proc=await start(dir,p);actor=await client(p,room,'Garruk');
  await actor.wait(actor.send('JOIN',{}),m=>m.type==='REJOIN_CREDENTIAL');
  const read=()=>actor.wait(actor.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
  const command={hero:'Garruk',round:1,questEpoch33626:0};
  await actor.wait(actor.send('TURN_COMMAND',{...command,id:'claim',op:'CLAIM_TURN'}),m=>m.type==='TURN_COMMAND_ACK');
  const job=(await actor.wait(actor.send('TURN_COMMAND',{...command,id:'pass',op:'PASS'}),m=>m.type==='ROUND_RESOLVE')).data;
  const before=await read(),state=clone(before.data),done=state.game,dc=done.campaign;
  done.phase='End Phase';done.heroRuntimeStates.Garruk.hp=0;
  dc.downtime=true;dc.afterQuestExplore32920.active=false;dc.afterQuestExploreDismissed32920.Q003=true;
  dc.heroFates.Garruk={status:'Lost',quest:'Q003',day:2};
  const sendResult=(result,extra)=>actor.wait(actor.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,
   fromRound:job.round,questEpoch33626:0,state:result,...extra}),m=>/^ROUND_RESOLVE_(?:ACK|REJECTED)$/.test(m.type));
  assert.match((await sendResult(state,{token:'stale'})).data.reason,/token/);
  const forged=clone(state);forged.game.campaign.history[0].outcome='Retreated';
  assert.match((await sendResult(forged)).data.reason,/middle of round/);
  const alive=clone(state);alive.game.heroRuntimeStates.Garruk.hp=1;
  assert.match((await sendResult(alive)).data.reason,/middle of round/);
  const accepted=await sendResult(state);assert.equal(accepted.type,'ROUND_RESOLVE_ACK',accepted.data.reason);
  const closed=(await read()).data.game;
  assert.equal(closed.phase,'Hero Phase');assert.equal(closed.campaign.downtime,true);
  assert.deepEqual(closed.campaign.history,before.data.game.campaign.history);
  assert.equal(closed.campaign.questStatus.Q003,'Completed');
  assert.equal(closed.campaign.heroFates.Rowan.status,'Downed');assert.equal(closed.equipped.Rowan.Weapon,'EQ001');
  const [receipt]=Object.values(closed.campaign.partyStash1061.receipts);
  assert.equal(receipt.hero,'Garruk');assert.equal(receipt.xp,175);
  assert.deepEqual(receipt.recovered.map(entry=>entry.item.id),['EQ130','EQ137','EQ140']);
 }finally{actor?.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('LT149 room commits the physical top Hero card without Tokens and persists replay', {timeout:20000}, async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-shard-room-')),p=await port(),room='SHARD-PHYSICAL',clients=[];
 const starting=game();
 starting.campaign.usesAscendanceTokens=false;starting.campaign.ascendanceTokens=7;
 starting.inventory.Garruk=[{id:'LT149',key:'loot:LT149',kind:'loot',qty:1}];
 starting.lootDeck=starting.lootDeck.filter(id=>id!=='LT149');
 fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:starting,adventureStarted32723:true}}));
 let proc;
 try{
  proc=await start(dir,p);
  for(const role of ['Rowan','Garruk']){
   const socket=await client(p,room,role);clients.push(socket);
   await socket.wait(socket.send('JOIN',{}),m=>m.type==='REJOIN_CREDENTIAL');
  }
  const [owner,peer]=clients;
  const initial=await owner.wait(owner.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
  const prepared=candidate(initial.data);
  const body=prepared.game.heroRuntimeStates.Garruk;
  const opening=Array.from({length:5},(_,i)=>({id:'H012-001',uid:`card-${i}`})),top={id:'H012-002',uid:'physical-top'},next={id:'H012-003',uid:'next'};
  body.hand=opening;body.deck=[top,next];body.discard=[];
  const cmd={id:'SHARD-NEXT-Q002',quest:'Q002',fromQuest:'Q001',baseRevision:initial.revision,state:prepared};
  const reply=await owner.wait(owner.send('QUEST_TRANSITION_33626',cmd),m=>/^QUEST_TRANSITION_(?:ACK|REJECTED)_33626$/.test(m.type));
  assert.equal(reply.type,'QUEST_TRANSITION_ACK_33626',reply.data.reason);
  const peerState=await peer.wait(0,m=>m.type==='QUEST_TRANSITION_STATE_33626'&&m.data.id===cmd.id);
  const replay=await owner.wait(owner.send('QUEST_TRANSITION_33626',cmd),m=>m.type==='QUEST_TRANSITION_ACK_33626');
  assert.equal(replay.data.duplicate,true);
  const saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;
  for(const actual of [reply.data.state.game,peerState.data.state.game,replay.data.state.game,saved]){
   assert.deepEqual(actual.heroRuntimeStates.Garruk.hand,[...opening,top]);
   assert.deepEqual(actual.heroRuntimeStates.Garruk.deck,[next]);
   assert.equal(actual.campaign.ascendanceTokens,7);
   assert.equal(actual.relicShardQuest33612['Q002:2:0'],true);
   assert.deepEqual(actual.inventory.Garruk,starting.inventory.Garruk);
  }
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Q036 continuation is host-owned, rolls back on save failure, and replays after restarting the room',{timeout:18000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q036-continue-room-')),p=await port(),room='ELDERGROVE-CONTINUE',clients=[];
 const file=path.join(dir,room+'.json');
 const prior=game();const c=prior.campaign;
 prior.heroRuntimeStates.Rowan.hp=9;prior.heroRuntimeStates.Garruk.hp=12;
 prior.equipped.Garruk.Weapon='EQ057';
 prior.explosiveCrossbow1061={EQ057:true};
 prior.equipmentDecks.Legendary=['EQ008','EQ027'];
 prior.lootDeck=['LT155','LT159','LT020'];prior.lootDiscard=['LT002'];
 prior.tiles={'0,0':{id:'L124',name:'Mountain Heart Chamber',revealed:true,visited:true,revealResolved:true,enemies:[]}};
 Object.assign(c,{currentQuest:'Q036',activeEvent:'WE012',day:3,downtime:false,questStatus:{Q035:'Completed',Q036:'Available'},
  heroFates:{},c3Instability:4,c3SavedFacilities:{L089:true},professionMastery3280:{Enchanting:7},
  c34Quest:{id:'Q036',flags:{transformed:true,heartforgedDefeated:true},objectives:Object.fromEntries([0,1,2].map(i=>['L124#'+i,{loc:'L124',hp:0,max:2}]))}});
 const settled=require('../public/quest-rewards-rules-33622.js').finishMountainHeart(prior,'Seal',{id:'EARNED-FINALE',actor:'Rowan'});
 assert.equal(settled.error,undefined);
 fs.writeFileSync(file,JSON.stringify({state:{game:settled.game,adventureStarted32723:true}}));
 const join=async(hero,token)=>{
  const socket=await client(p,room,hero);clients.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const read=socket=>socket.wait(socket.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
 const transition=(socket,cmd)=>socket.wait(socket.send('QUEST_TRANSITION_33626',cmd),m=>/^QUEST_TRANSITION_(?:ACK|REJECTED)_33626$/.test(m.type));
 let proc;
 try{
  proc=await start(dir,p);
  const {socket:host,token}=await join('Rowan'),{socket:peer}=await join('Garruk');
  const original=await read(host),old=original.data.game,state=clone(original.data),next=state.game;
  assert.equal(rules.available(old,'Q037'),true);
  assert.deepEqual(old.explosiveCrossbow1061,{EQ057:true});
  Object.assign(next,rules.canonicalResources(old,'Q037').values);
  next.round=1;next.phase='Hero Phase';next.tiles={'0,0':{id:'L125',name:'Eldergrove',enemies:[]}};
  next.pool=['L126','L127','L129','L132','L133','L134','L135','L136'].map(id=>({id}));
  Object.assign(next.campaign,{currentQuest:'Q037',downtime:false});
  next.campaign.c34Quest={id:'Q037',resolved:false,counters:{},flags:{},
   objectives:Object.fromEntries([0,1,2].map(i=>['L134#'+i,{loc:'L134',hp:2,max:2}]))};
  rules.applyChapterContinuation(old,next,'Q037');
  for(const st of Object.values(next.heroRuntimeStates))Object.assign(st,{x:0,y:0,hp:6});
  const cmd={id:'CONTINUE-TO-ELDERGROVE',baseRevision:original.revision,fromQuest:'Q036',quest:'Q037',state};
  assert.match((await transition(peer,cmd)).data.reason,/host/);
  assert.match((await transition(host,{...cmd,baseRevision:original.revision-1})).data.reason,/changed/);
  assert.match((await transition(host,{...cmd,quest:'Q038'})).data.reason,/not available/);
  const minted=clone(cmd);minted.state.game.lootDeck.push('LT155');
  assert.match((await transition(host,minted)).data.reason,/lootDeck/);
  fs.mkdirSync(file+'.tmp');
  assert.match((await transition(host,cmd)).data.reason,/could not be saved/);
  fs.rmdirSync(file+'.tmp');
  assert.equal((await read(host)).data.game.campaign.currentQuest,'Q036');
  const reply=await transition(host,cmd);
  assert.equal(reply.type,'QUEST_TRANSITION_ACK_33626',reply.data.reason);
  assert.equal(reply.data.duplicate,false);
  await peer.wait(0,m=>m.type==='QUEST_TRANSITION_STATE_33626'&&m.data.id===cmd.id);
  const now=(await read(peer)).data.game;
  assert.equal(now.campaign.currentQuest,'Q037');assert.equal(now.campaign.activeEvent,'WE013');
  assert.equal(now.campaign.day,1);assert.equal(now.campaign.c4Blight,2);assert.equal(now.campaign.campaignEnded,false);
  assert.equal(now.tiles['0,0'].id,'L125');
  for(const key of ['partyHeroes','gold','xp','levels','equipped','inventory','lootDeck','lootDiscard','equipmentDecks','partyQuestItems','explosiveCrossbow1061'])
   assert.deepEqual(now[key],old[key],key);
  for(const key of ['history','lastQuestOutcome','questRewardReceipts33622','c3MountainHeartChoice','c3Instability','c3SavedFacilities','professionMastery3280'])
   assert.deepEqual(now.campaign[key],old.campaign[key],key);
  assert.match((await transition(peer,cmd)).data.reason,/belongs to another request/);
  assert.equal((await transition(host,cmd)).data.duplicate,true);
  for(const socket of clients)socket.close();
  await stop(proc);proc=await start(dir,p);
  const {socket:rejoined}=await join('Rowan',token);
  assert.equal((await transition(rejoined,cmd)).data.duplicate,true);
  assert.equal((await read(rejoined)).data.game.campaign.currentQuest,'Q037');
  assert.deepEqual((await read(rejoined)).data.game.inventory,old.inventory);
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const severity of [2,4,6,7])test(`Forest Shrine Severity ${severity} resolves its own room branch once`,{timeout:25000},async()=>{
 const E=require('../public/encounter-effects-v1070.js'),S=require('../public/status-rules-33627.js');
 const card=require('../public/encounter-deck-rules-33624.js').catalog({}).find(row=>row.id==='EN020');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-forest-shrine-')),p=await port(),room='FOREST-SHRINE',clients=[];
 const g=game(),c=g.campaign;
 let proc;
 Object.assign(c,{currentQuest:'Q003',downtime:false,questStatus:{Q001:'Completed',Q002:'Available',Q003:'Available'},lastQuestOutcome:null,
  heroFates:{Rowan:{status:'Active'},Garruk:{status:'Active'}},masterworksDowntime1061:true,masterworksDowntimeAuthority1061:c.instanceId32537});
 Object.assign(g.heroRuntimeStates.Rowan,{hp:4,actions:3,x:0,conditions:['Weakened']});
 Object.assign(g.heroRuntimeStates.Garruk,{hp:5,actions:3,x:1,conditions:['Guarded','Burning']});
 g.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',edges:{E:true},enemies:[],revealed:true};
 g.tiles['1,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',edges:{W:true},enemies:[],revealed:true};
 g.encDeck=[{...card,fixedSeverity:severity}];g.lootDeck=['LT092'];
 fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 const join=async hero=>{
  const socket=await client(p,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 const read=socket=>socket.wait(socket.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
 const rpc=(socket,type,data)=>socket.wait(socket.send(type,data),m=>m.data?.id===data.id&&/_(?:ACK|REJECTED)(?:_33626)?$/.test(m.type));
 const common={hero:'Rowan',round:1};
 try{
  proc=await start(dir,p);
  const owner=await join('Rowan'),peer=await join('Garruk');
  assert.equal((await rpc(owner,'TURN_COMMAND',{...common,id:'SHRINE-TURN',op:'CLAIM_TURN'})).type,'TURN_COMMAND_ACK');
  const drawn=await rpc(owner,'EXPLORATION_COMMAND',{...common,id:'SHRINE-DRAW',op:'ENCOUNTER_DRAW',source:'Travel',origin:{x:0,y:0,hero:'Rowan'}});
  assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
  const pending=drawn.data.result.pending,encounterSerial33621=pending.encounterSerial33621;
  assert.equal(pending.card.id,'EN020');assert.equal(pending.severity,severity);assert.equal(pending.severityMode,'fixed');
  const resolve={...common,op:'ENCOUNTER_RESOLVE',id:'SHRINE-RESOLVE',encounterSerial33621};
  assert.equal((await rpc(peer,'EXPLORATION_COMMAND',{...resolve,hero:'Garruk'})).type,'EXPLORATION_COMMAND_REJECTED');
  if(severity===4){
   const unchosen=await rpc(owner,'EXPLORATION_COMMAND',{...resolve,id:'SHRINE-NO-CHOICE'});
   assert.match(unchosen.data.reason,/Choose one Hero/);
   const missing=await rpc(owner,'EXPLORATION_COMMAND',{...resolve,id:'SHRINE-WRONG-CONDITION',
    encounterChoices1070:{'cleanse-hero':'Garruk',cleanse:'Poisoned'}});
   assert.match(missing.data.reason,/Invalid or stale choice/);
   resolve.encounterChoices1070={'cleanse-hero':'Garruk',cleanse:'Guarded'};
  }
  if(severity===7){
   const blocker=path.join(dir,room+'.json.tmp');fs.mkdirSync(blocker);
   try{
    const failed=await rpc(owner,'EXPLORATION_COMMAND',resolve);
    assert.match(failed.data.reason,/Forest Shrine could not be saved/);
    const unchanged=(await read(peer)).data.game;
    assert.equal(unchanged.campaign.forestShrineInspired1070,undefined);
    assert.deepEqual(unchanged.encDiscard,[]);
    assert.equal(unchanged.heroRuntimeStates.Rowan.hp,4);
   }finally{fs.rmdirSync(blocker)}
  }
  const accepted=await rpc(owner,'EXPLORATION_COMMAND',resolve);
  assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
  const earned=(await read(peer)).data.game;
  const rowan=earned.heroRuntimeStates.Rowan,garruk=earned.heroRuntimeStates.Garruk;
  const recovery=severity===2?1:severity===4?0:2;
  assert.deepEqual([rowan.hp,garruk.hp],[4+recovery,5+recovery]);
  assert.deepEqual([...rowan.conditions].sort(),severity===7?['Inspired','Weakened']:['Weakened']);
  assert.deepEqual([...garruk.conditions].sort(),severity===4?['Burning']:severity===7?['Burning','Guarded','Inspired']:['Burning','Guarded']);
  assert.equal(rowan.actions,3);
  assert.equal(earned.gold,g.gold);assert.deepEqual(earned.lootDeck,g.lootDeck);
  assert.deepEqual(earned.encDiscard.map(row=>row.id),['EN020']);
  assert.equal((await rpc(owner,'EXPLORATION_COMMAND',resolve)).data.duplicate,true);
  if(severity!==7){assert.equal(earned.campaign.forestShrineInspired1070,undefined);return}

  const saved=await read(owner),stale=clone(saved.data);
  delete stale.game.campaign.forestShrineInspired1070;
  const update=await peer.wait(peer.send('GAME_PATCH_3322',{baseRevision:saved.revision,state:stale}),m=>m.type==='STATE'||m.type==='GAME_PATCH_REJECTED_3322');
  assert.equal(update.type,'STATE',update.data.reason);
  assert.deepEqual(update.data.game.campaign.forestShrineInspired1070,earned.campaign.forestShrineInspired1070);
  const retreat=await rpc(owner,'QUEST_RETREAT_1061',{id:'SHRINE-RETREAT',baseRevision:update.revision,campaignId:c.instanceId32537,
   event:'WE001',quest:'Q003',day:c.day,questEpoch33626:0});
  assert.equal(retreat.type,'QUEST_RETREAT_1061_ACK',retreat.data.reason);

  for(const socket of clients)socket.close();
  await stop(proc);proc=await start(dir,p);
  const resumed=await join('Rowan'),observer=await join('Garruk');
  const between=await read(resumed);
  assert.deepEqual(between.data.game.campaign.forestShrineInspired1070,earned.campaign.forestShrineInspired1070);
  const begin={id:'SHRINE-NEXT-QUEST',quest:'Q002',fromQuest:'Q003',baseRevision:between.revision,state:candidate(between.data)};
  const acceptedQuest=await rpc(resumed,'QUEST_TRANSITION_33626',begin);
  assert.equal(acceptedQuest.type,'QUEST_TRANSITION_ACK_33626',acceptedQuest.data.reason);
  const startGame=acceptedQuest.data.state.game;
  assert.equal(startGame.campaign.currentQuest,'Q002');
  assert.equal(startGame.campaign.forestShrineInspired1070,undefined);
  for(const hero of ['Rowan','Garruk']){
   const unit=S.body(startGame,hero);
   assert.deepEqual(unit.conditions,['Inspired']);
   assert.equal(unit.statusDurations33628.Inspired.sources[0].round,1);
  }
  assert.equal((await rpc(resumed,'QUEST_TRANSITION_33626',begin)).data.duplicate,true);
  const forTurn={round:1,questEpoch33626:1};
  const turn=(socket,id,hero,op)=>rpc(socket,'TURN_COMMAND',{...forTurn,id,hero,op});
  assert.equal((await turn(resumed,'SHRINE-NEW-ROWAN','Rowan','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await turn(resumed,'SHRINE-PASS-ROWAN','Rowan','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal(S.has(S.body((await read(observer)).data.game,'Rowan'),'Inspired'),true);
  assert.equal((await turn(observer,'SHRINE-NEW-GARRUK','Garruk','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const beforePass=resumed.messages.length;
  assert.equal((await turn(observer,'SHRINE-PASS-GARRUK','Garruk','PASS')).type,'TURN_COMMAND_ACK');
  const job=(await resumed.wait(beforePass,m=>m.type==='ROUND_RESOLVE')).data;
  const state=clone((await read(resumed)).data);
  Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
  const finish=resumed.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:1,questEpoch33626:1,state});
  const finished=await resumed.wait(finish,m=>/^ROUND_RESOLVE_(?:ACK|REJECTED)$/.test(m.type));
  assert.equal(finished.type,'ROUND_RESOLVE_ACK',finished.data.reason);
  const expired=(await read(observer)).data.game;
  assert.equal(expired.round,2);
  for(const hero of expired.partyHeroes)assert.equal(S.has(S.body(expired,hero),'Inspired'),false);
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Spirit Court room saves the host’s selected recipient and expires Guarded on that Hero’s first PASS',{timeout:20000},async()=>{
 const status=require('../public/status-rules-33627.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-spirit-court-opening-')),p=await port(),room='SPIRIT-COURT-OPENING',clients=[];
 const file=path.join(dir,room+'.json'),disk=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const prior=game();
 prior.heroRuntimeStates.Rowan.hp=9;
 Object.assign(prior.campaign,{currentQuest:'Q043',activeEvent:'WE015',questStatus:{Q043:'Completed',Q044:'Available'},
  history:[{quest:'Q043',event:'WE015',outcome:'Completed',day:1}],lastQuestOutcome:{quest:'Q043',event:'WE015',outcome:'Completed',day:1},
  heroFates:{},factionReputation3342:{spiritCourt:5}});
 fs.writeFileSync(file,JSON.stringify({state:{game:prior,adventureStarted32723:true}}));
 const join=async(hero,token)=>{
  const socket=await client(p,room,hero);clients.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const roomState=socket=>socket.wait(socket.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
 const transition=(socket,cmd)=>socket.wait(socket.send('QUEST_TRANSITION_33626',cmd),m=>/^QUEST_TRANSITION_(?:ACK|REJECTED)_33626$/.test(m.type));
 const turn=(socket,hero,op)=>socket.wait(socket.send('TURN_COMMAND',{id:`COURT-${hero}-${op}`,hero,op,round:1,questEpoch33626:1}),m=>/^TURN_COMMAND_(?:ACK|REJECTED)$/.test(m.type));
 let proc;
 try{
  proc=await start(dir,p);
  const {socket:host,token:hostToken}=await join('Rowan');
  const {socket:peer,token:peerToken}=await join('Garruk');
  const initial=await roomState(host),state=clone(initial.data),next=state.game;
  Object.assign(next,rules.canonicalResources(initial.data.game,'Q044').values);
  Object.assign(next,{round:1,phase:'Hero Phase',tiles:{'0,0':{id:'L151',name:'Spirit Grave',enemies:[]}},
   pool:[{id:'L150'},{id:'L152'}],questSetupChoices33626:{spiritCourt:'Guarded',spiritCourtHero:'Garruk'}});
  Object.assign(next.campaign,{currentQuest:'Q044',downtime:false,c34Quest:{id:'Q044',resolved:false,flags:{},counters:{},objectives:{}}});
  for(const body of Object.values(next.heroRuntimeStates))Object.assign(body,{x:0,y:0});
  const cmd={id:'COURT-OPENING',quest:'Q044',fromQuest:'Q043',baseRevision:initial.revision,state};
  assert.match((await transition(peer,cmd)).data.reason,/host/);
  const foreign=clone(cmd);foreign.id='COURT-FOREIGN-HERO';foreign.state.game.questSetupChoices33626.spiritCourtHero='Elara';
  assert.match((await transition(host,foreign)).data.reason,/Hero in the party/);
  assert.equal(disk().campaign.currentQuest,'Q043');
  const accepted=await transition(host,cmd);
  assert.equal(accepted.type,'QUEST_TRANSITION_ACK_33626',accepted.data.reason);
  assert.equal((await transition(host,cmd)).data.duplicate,true);
  const chosen=game=>{
   assert.equal(game.campaign.currentQuest,'Q044');
   assert.deepEqual(game.questSetupChoices33626,{spiritCourt:'Guarded',spiritCourtHero:'Garruk'});
   assert.equal(status.has(game.heroRuntimeStates.Rowan,'Guarded'),false);
   assert.equal(status.has(game.heroRuntimeStates.Garruk,'Guarded'),true);
   assert.equal(game.heroRuntimeStates.Garruk.statusDurations33628.Guarded.source,'Spirit Court Exalted');
  };
  chosen((await roomState(peer)).data.game);chosen(disk());
  for(const socket of clients)socket.close();
  await stop(proc);proc=await start(dir,p);
  const {socket:rejoinedHost}=await join('Rowan',hostToken),{socket:rejoinedPeer}=await join('Garruk',peerToken);
  chosen((await roomState(rejoinedPeer)).data.game);
  for(const [socket,hero,op] of [[rejoinedHost,'Rowan','CLAIM_TURN'],[rejoinedHost,'Rowan','PASS'],[rejoinedPeer,'Garruk','CLAIM_TURN']]){
   const reply=await turn(socket,hero,op);assert.equal(reply.type,'TURN_COMMAND_ACK',reply.data.reason);
   chosen((await roomState(rejoinedPeer)).data.game);
  }
  const pass=await turn(rejoinedPeer,'Garruk','PASS');assert.equal(pass.type,'TURN_COMMAND_ACK',pass.data.reason);
  for(const game of [(await roomState(rejoinedHost)).data.game,disk()]){
   assert.equal(status.has(game.heroRuntimeStates.Garruk,'Guarded'),false);
   assert.equal(game.heroRuntimeStates.Garruk.statusDurations33628.Guarded,undefined);
   assert.deepEqual(game.questSetupChoices33626,{spiritCourt:'Guarded',spiritCourtHero:'Garruk'});
  }
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});
