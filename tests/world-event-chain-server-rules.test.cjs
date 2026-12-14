'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
function fixture(){return {hp:14,hero:{x:0,y:0},actions:0,partyHeroes:['Rowan','Lyra'],activeHero:'Rowan',round:10,phase:'Hero Phase',gold:37,reputation:4,xp:{Rowan:200,Lyra:300},levels:{Rowan:2,Lyra:2},inventory:{Rowan:[],Lyra:[]},equipped:{Rowan:{Weapon:'EQ045',Armor:'EQ082',Accessory:['EQ100']},Lyra:{Weapon:'EQ037',Armor:'EQ082',Accessory:['EQ098']}},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:[]},heroRuntimeStates:{Rowan:{hp:5,maxHp:9,x:1,y:0,actions:0,conditions:[],deck:[],hand:[],discard:[]}},lyra:{hp:4,maxHp:8,x:0,y:0,actions:0,conditions:[]},lyraDeck:[],lyraHand:[],lyraDiscard:[],tiles:{'0,0':{id:'L000',name:'Stonebrook',enemies:[]},'1,0':{id:'L006',name:'Old Watchtower board',enemies:[]}},pool:[{id:'L001'}],encDeck:[],encDiscard:[],searchDeck:[],campaign:{instanceId32537:'ISOLATED-WORLD-EVENT',activeEvent:'WE001',currentQuest:'Q003',day:4,downtime:true,questStatus:{Q001:'Completed',Q002:'Completed',Q003:'Completed'},effects:[],heroFates:{},lastQuestOutcome:{quest:'Q003',outcome:'Completed',day:3},history:[{event:'WE001',quest:'Q001',outcome:'Completed',day:1},{event:'WE001',quest:'Q002',outcome:'Completed',day:2},{event:'WE001',quest:'Q003',outcome:'Completed',day:3}]}}}
async function freePort(){return new Promise((resolve,reject)=>{const listener=net.createServer();listener.on('error',reject);listener.listen(0,'127.0.0.1',()=>{const port=listener.address().port;listener.close(()=>resolve(port))})})}
async function server(dir,port){
 const cwd=path.resolve(__dirname,'..'),override=process.env.ASC_WORLD_EVENT_TEST_SERVER;
 const args=override?['-e',"const fs=require('fs'),Module=require('module');const target=process.cwd()+'/server.js';const entry=new Module(target);entry.filename=target;entry.paths=Module._nodeModulePaths(process.cwd());entry._compile(fs.readFileSync(process.env.ASC_WORLD_EVENT_TEST_SERVER,'utf8'),target);"]:['server.js'];
 const proc=spawn(process.execPath,args,{cwd,env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let logs='';for(const stream of[proc.stdout,proc.stderr])stream.on('data',chunk=>logs=(logs+chunk).slice(-5000));
 for(let i=0;i<150;i++){try{const response=await fetch(`http://127.0.0.1:${port}/health`);if(response.ok){const health=await response.json();assert.equal(health.worldEventEngine,'atomic-advance-33627');return proc}}catch(error){if(error.code==='ERR_ASSERTION'){proc.kill();throw error}}if(proc.exitCode!==null)throw Error(logs);await new Promise(resolve=>setTimeout(resolve,30))}proc.kill();throw Error('Isolated World Event server startup timed out: '+logs);
}
async function stop(proc){if(proc&&proc.exitCode===null){const ended=once(proc,'exit');proc.kill('SIGTERM');await ended}}
async function client(port,room,role){const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];socket.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(socket,'open');return {socket,messages,send(type,data){const at=messages.length;socket.send(JSON.stringify({room,from:role,type,data}));return at},async wait(at,predicate){for(let i=0;i<200;i++){const message=messages.slice(at).find(predicate);if(message)return message;await new Promise(resolve=>setTimeout(resolve,15))}throw Error('Missing isolated World Event reply: '+messages.slice(at).map(message=>message.type).join(','))},close(){socket.close()}}}

for(const branch of ['cult','suspicion'])test(`WE005 authenticated Q016 first scripted ${branch} combat adds one saved Acolyte`,{timeout:19000},async t=>{
 const R=require('../public/party-resources-v1058.js');
 const W=require('../public/world-event-chain-rules-33627.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we005-q016-')),port=await freePort(),room='CURFEW-Q016-'+branch.toUpperCase(),clients=[];
 const file=path.join(dir,room+'.json');
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const snapshot=socket=>socket.wait(socket.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
 const join=async(hero,credential)=>{
  const socket=await client(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',credential?{rejoinToken3321:credential}:{}),m=>m.type==='ROOM_STATE');
  return {socket,credential:(await socket.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const request=(socket,type,cmd)=>{
  const prefix=type==='TURN_COMMAND'?'TURN_COMMAND':'PARTY_LORE';
  return socket.wait(socket.send(type,cmd),m=>[prefix+'_ACK',prefix+'_REJECTED'].includes(m.type)&&m.data.id===cmd.id);
 };
 const turn=(socket,hero,op)=>request(socket,'TURN_COMMAND',{id:hero+'-'+op,hero,op,round:10,questEpoch33626:0});
 const view=game=>{
  const progress=game.campaign.genericQuest;
  return {actions:game.roomAuthority3300?.actions,suspicion:progress.counters.suspicion,evidence:game.partyEvidence1058||0,
   flags:progress.flags,roster:Object.fromEntries(Object.entries(game.tiles).map(([key,tile])=>
    [key,tile.enemies.map(enemy=>({id:enemy.workbookId,uid:enemy.roomEnemyId3301}))]))};
 };
 const cult=branch==='cult';
 let proc;
 try{
  const game=fixture(),event=W.event('WE005');
  game.reputation=3;
  game.tiles={
   '0,0':{id:'L062',name:'Noble Estate',terrain:'Urban',edges:{E:1},revealed:true,enemies:[]},
   '1,0':{id:'L066',name:'Gilded Ward',terrain:'Urban',edges:{W:1,E:1},revealed:true,enemies:[]},
   '2,0':{id:'L067',name:'Temple Square',terrain:'Urban',edges:{W:1},revealed:true,enemies:[]}
  };
  const matching=cult?'Cult':'Innocent',opposite=cult?'Innocent':'Cult';
  const suspects=Object.fromEntries(Object.entries({L066:matching,L062:matching,L067:'Cult',L068:opposite,L074:opposite,L075:'Innocent'})
   .map(([id,type])=>[id,{type,revealed:false}]));
  Object.assign(game.campaign,{activeEvent:'WE006',currentQuest:'Q016',day:1,downtime:false,
   effects:['WE005 penalty: '+event.penalty],questStatus:{Q013:'Completed',Q014:'Failed',Q015:'Unavailable',Q016:'Available'},
   genericQuest:{id:'Q016',counters:{evidence:0,suspicion:1},flags:{suspects}}});
  fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  proc=await server(dir,port);
  const rowan=await join('Rowan'),lyra=await join('Lyra');
  const first=await turn(rowan.socket,'Rowan','CLAIM_TURN');
  assert.equal(first.type,'TURN_COMMAND_ACK',first.data.reason);
  const initial=(await snapshot(rowan.socket)).data.game,initialView=view(initial);
  assert.equal(initialView.suspicion,1);
  const command=(hero,state,id)=>({id,hero,op:'COMMIT',use:'QUESTION_SUSPECT',round:state.round,scope:R.scope(state)});
  if(!cult){
   const innocent=await request(rowan.socket,'PARTY_LORE_COMMAND',command('Rowan',initial,'QUESTION-INNOCENT-FIRST'));
   assert.equal(innocent.type,'PARTY_LORE_ACK',innocent.data.reason);
   assert.equal(innocent.data.actionsSpent,1);
   assert.equal(innocent.data.suspicion,2);
   assert.equal(innocent.data.spawned,0);
   assert.equal(view(read()).flags.we005FirstScriptedCombat1058,undefined);
   const passed=await turn(rowan.socket,'Rowan','PASS');
   assert.equal(passed.type,'TURN_COMMAND_ACK',passed.data.reason);
   const claimed=await turn(lyra.socket,'Lyra','CLAIM_TURN');
   assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
  }
  const hero=cult?'Rowan':'Lyra',owner=cult?rowan:lyra,peer=cult?lyra:rowan;
  const state=(await snapshot(owner.socket)).data.game,before=view(state);
  const cmd=command(hero,state,'QUESTION-FIRST-SCRIPTED-COMBAT');
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await request(owner.socket,'PARTY_LORE_COMMAND',cmd);
   assert.equal(rejected.type,'PARTY_LORE_REJECTED');
   assert.match(rejected.data.reason,/Question Suspect could not be saved/);
   assert.deepEqual(view(read()),before);
   assert.deepEqual(view((await snapshot(peer.socket)).data.game),before);
   assert.equal(read().partyResourceCommands1058?.[cmd.id],undefined);
  }finally{fs.rmdirSync(file+'.tmp');}
  const accepted=await request(owner.socket,'PARTY_LORE_COMMAND',cmd);
  assert.equal(accepted.type,'PARTY_LORE_ACK',accepted.data.reason);
  assert.equal(accepted.data.actionsSpent,1);
  assert.equal(accepted.data.spawned,2);
  assert.equal(accepted.data.granted,cult?1:0);
  const settled=view(read());
  assert.equal(settled.actions[hero],before.actions[hero]-1);
  assert.equal(settled.suspicion,cult?2:3);
  assert.equal(settled.evidence,cult?1:0);
  assert.equal(settled.flags.we005FirstScriptedCombat1058,true);
  assert.equal(settled.flags.suspicion3Spawned,cult?undefined:true);
  const roster=Object.values(settled.roster).find(enemies=>enemies.length);
  assert.equal(Object.values(settled.roster).flat().length,2);
  assert.deepEqual(roster.map(enemy=>enemy.id),cult?['E035','E035']:['E036','E035']);
  assert.ok(roster.every(enemy=>enemy.uid));
  assert.notEqual(roster[0].uid,roster[1].uid);
  if(cult)assert.deepEqual(settled.roster['1,0'],roster);
  assert.deepEqual(view((await snapshot(peer.socket)).data.game),settled);
  for(const c of clients)c.close();await stop(proc);proc=await server(dir,port);
  const restored=await join(hero,owner.credential);
  assert.deepEqual(view((await snapshot(restored.socket)).data.game),settled);
  const duplicate=await request(restored.socket,'PARTY_LORE_COMMAND',cmd);
  assert.equal(duplicate.type,'PARTY_LORE_ACK',duplicate.data.reason);
  assert.equal(duplicate.data.duplicate,true);
  assert.deepEqual(view(read()),settled);
  t.diagnostic(JSON.stringify({branch,before,settled,roster,duplicate:true,failedSaveRetried:true}));
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('native server atomically confirms/persists World Event advance, rejects forged/stale work and preserves settlement through the separate Q004 setup',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-world-event-')),port=await freePort(),room='WORLD-EVENT-TEST',clients=[];let proc;
 try{
  proc=await server(dir,port);const a=await client(port,room,'Rowan');clients.push(a);let at=a.send('NEW_GAME_JOIN',{game:fixture()});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await client(port,room,'Lyra');clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(player=>player.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');
  at=a.send('REQUEST_STATE',{});const before=await a.wait(at,m=>m.type==='ROOM_STATE'),cmd={id:'ADVANCE-WE002',baseRevision:before.revision,fromEvent:'WE001',fromQuest:'Q003',questEpoch33626:0};
  at=b.send('WORLD_EVENT_ADVANCE_33627',cmd);assert.match((await b.wait(at,m=>m.type==='WORLD_EVENT_ADVANCE_REJECTED_33627')).data.reason,/host/);
  at=a.send('WORLD_EVENT_ADVANCE_33627',{...cmd,baseRevision:before.revision-1});assert.match((await a.wait(at,m=>m.type==='WORLD_EVENT_ADVANCE_REJECTED_33627')).data.reason,/room changed/i);
  at=a.send('WORLD_EVENT_ADVANCE_33627',{...cmd,fromQuest:'Q002'});assert.match((await a.wait(at,m=>m.type==='WORLD_EVENT_ADVANCE_REJECTED_33627')).data.reason,/World Event or Quest changed/);
  at=a.send('WORLD_EVENT_ADVANCE_33627',cmd);const ack=await a.wait(at,m=>m.type==='WORLD_EVENT_ADVANCE_ACK_33627');assert.equal(ack.data.duplicate,false);const advanced=ack.data.state.game;
  assert.equal(advanced.campaign.currentQuest,'Q004');assert.equal(advanced.campaign.activeEvent,'WE002');assert.equal(advanced.campaign.day,1);assert.equal(advanced.campaign.downtime,true);assert.equal(advanced.round,10);assert.deepEqual(advanced.tiles,before.data.game.tiles);assert.deepEqual(advanced.campaign.history,before.data.game.campaign.history);assert.equal(advanced.xp.Rowan,250);assert.equal(advanced.xp.Lyra,350);assert.equal(advanced.gold,37);assert.equal(advanced.reputation,4);assert.equal(advanced.questTransitionAuthority33626.epoch,1);assert.equal(advanced.worldEventAuthority33627.commands[cmd.id].epoch,1);await b.wait(0,m=>m.type==='WORLD_EVENT_ADVANCE_STATE_33627'&&m.data.id===cmd.id);
  at=a.send('WORLD_EVENT_ADVANCE_33627',cmd);const replay=await a.wait(at,m=>m.type==='WORLD_EVENT_ADVANCE_ACK_33627');assert.equal(replay.data.duplicate,true);assert.equal(replay.data.state.game.xp.Rowan,250);
  at=a.send('RESOURCE_COMMAND',{id:'OLD-WORLD-WRITE',hero:'Rowan',round:10,questEpoch33626:0,resources:{gold:999}});assert.match((await a.wait(at,m=>m.type==='RESOURCE_COMMAND_REJECTED')).data.reason,/Quest changed/);
  const stripped=structuredClone(replay.data.state);delete stripped.game.worldEventAuthority33627;at=a.send('GAME_PATCH_3322',{baseRevision:replay.revision,state:stripped,questEpoch33626:1});const kept=await a.wait(at,m=>m.type==='STATE');assert.equal(kept.data.game.worldEventAuthority33627.commands[cmd.id].epoch,1);
  const next=structuredClone(kept.data);next.game.round=1;next.game.phase='Hero Phase';next.game.tiles={'0,0':{id:'L000',name:'Stonebrook',enemies:[]}};next.game.pool=[{id:'L001'}];next.game.campaign.downtime=false;next.game.heroRuntimeStates.Rowan.x=0;next.game.heroRuntimeStates.Rowan.y=0;next.game.lyra.x=0;next.game.lyra.y=0;
  at=a.send('QUEST_TRANSITION_33626',{id:'SEPARATE-Q004',baseRevision:kept.revision,fromQuest:'Q004',quest:'Q004',state:next});const begun=await a.wait(at,m=>m.type==='QUEST_TRANSITION_ACK_33626'||m.type==='QUEST_TRANSITION_REJECTED_33626');assert.equal(begun.type,'QUEST_TRANSITION_ACK_33626',begun.data.reason);assert.equal(begun.data.state.game.round,1);assert.equal(begun.data.state.game.campaign.downtime,false);assert.equal(begun.data.state.game.xp.Rowan,250);assert.equal(begun.data.state.game.questTransitionAuthority33626.epoch,2);assert.equal(begun.data.state.game.worldEventAuthority33627.commands[cmd.id].epoch,1);
  const saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;assert.equal(saved.campaign.currentQuest,'Q004');assert.equal(saved.worldEventAuthority33627.commands[cmd.id].epoch,1);assert.equal(saved.xp.Rowan,250);
  for(const c of clients)c.close();await stop(proc);proc=await server(dir,port);const rejoined=await client(port,room,'Rowan');clients.push(rejoined);at=rejoined.send('JOIN',{});const restored=await rejoined.wait(at,m=>m.type==='ROOM_STATE');assert.equal(restored.data.game.xp.Rowan,250);assert.equal(restored.data.game.questTransitionAuthority33626.epoch,2);at=rejoined.send('WORLD_EVENT_ADVANCE_33627',cmd);const duplicate=await rejoined.wait(at,m=>m.type==='WORLD_EVENT_ADVANCE_ACK_33627');assert.equal(duplicate.data.duplicate,true);assert.equal(duplicate.data.state.game.round,1);assert.equal(duplicate.data.state.game.xp.Rowan,250);assert.equal(duplicate.data.state.game.questTransitionAuthority33626.epoch,2);
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});


const goblinRaidsSettlementCases = [
 {kind:'Downed earns XP while permanent death is excluded',completed:['Q001','Q002','Q003'],current:'Q003',expiry:false,
  reputation:4,penalty:false,expectedReputation:4,expectedXP:{Rowan:250,Lyra:525,Aldric:300}},
 {kind:'one completion applies the Raider at the Reputation floor',completed:['Q001'],current:'Q003',expiry:true,
  reputation:-5,penalty:true,expectedReputation:-5,expectedXP:{Rowan:200,Lyra:475,Aldric:300}},
 {kind:'two completions with a missing Main advance without a penalty',completed:['Q001','Q003'],current:'Q002',expiry:true,
  reputation:4,penalty:false,expectedReputation:4,expectedXP:{Rowan:200,Lyra:475,Aldric:300}},
];
for(const [index,branch] of goblinRaidsSettlementCases.entries())test(`WE001 authenticated settlement: ${branch.kind}`,{timeout:18000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we001-settle-')),port=await freePort();
 const room='WE001-SETTLE-'+index,file=path.join(dir,room+'.json'),clients=[];
 const game=fixture(),quests=['Q001','Q002','Q003'];
 Object.assign(game,{hp:0,partyHeroes:['Rowan','Lyra','Aldric'],reputation:branch.reputation,
  xp:{Rowan:200,Lyra:475,Aldric:300},levels:{Rowan:2,Lyra:2,Aldric:2}});
 game.lyra.hp=0;
 game.campaign.heroFates={Lyra:{status:'Downed',quest:branch.current,day:branch.expiry?5:3},
  Aldric:{status:'Lost',quest:branch.current,day:branch.expiry?5:3}};
 const history=branch.completed.map((quest,day)=>({event:'WE001',quest,outcome:'Completed',day:day+1}));
 if(branch.expiry)history.push({event:'WE001',quest:branch.current,outcome:'Retreated',day:5});
 Object.assign(game.campaign,{currentQuest:branch.current,day:branch.expiry?5:4,history,lastQuestOutcome:history.at(-1),
  questStatus:Object.fromEntries(quests.map(quest=>[quest,branch.completed.includes(quest)?'Completed':'Available']))});
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const view=g=>({event:g.campaign.activeEvent,quest:g.campaign.currentQuest,day:g.campaign.day,downtime:g.campaign.downtime,
  xp:g.xp,levels:g.levels,reputation:g.reputation,questStatus:g.campaign.questStatus,
  effects:g.campaign.effects,inspired:g.campaign.we001OpeningInspiration1061,
  hp:{Lyra:g.lyra.hp,Aldric:g.hp},fates:g.campaign.heroFates});
 const disk=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 const snapshot=socket=>socket.wait(socket.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
 const join=async(role,token)=>{
  const socket=await client(port,room,role);clients.push(socket);
  await socket.wait(socket.send('JOIN',token?{rejoinToken3321:token}:{}),m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const advance=(socket,command)=>socket.wait(socket.send('WORLD_EVENT_ADVANCE_33627',command),
  m=>['WORLD_EVENT_ADVANCE_ACK_33627','WORLD_EVENT_ADVANCE_REJECTED_33627'].includes(m.type));
 let proc;
 try{
  proc=await server(dir,port);
  const host=await join('Rowan'),peer=await join('Lyra');
  const prior=await snapshot(host.socket),before=view(prior.data.game);
  const command={id:'ADVANCE-'+index,baseRevision:prior.revision,fromEvent:'WE001',fromQuest:branch.current,questEpoch33626:0};
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await advance(host.socket,command);
   assert.equal(failed.type,'WORLD_EVENT_ADVANCE_REJECTED_33627');
   assert.match(failed.data.reason,/save/i);
   assert.deepEqual(view((await snapshot(peer.socket)).data.game),before);
   assert.deepEqual(disk(),before);
  }finally{fs.rmdirSync(file+'.tmp')}
  const receipt=await advance(host.socket,command);
  assert.equal(receipt.type,'WORLD_EVENT_ADVANCE_ACK_33627',receipt.data.reason);
  assert.equal(receipt.data.duplicate,false);
  const settled=view(receipt.data.state.game),reward=receipt.data.state.game.worldEventAuthority33627.commands[command.id];
  assert.equal(reward.forced,branch.expiry);
  assert.deepEqual(settled.xp,branch.expectedXP);
  assert.deepEqual(settled.levels,{Rowan:2,Lyra:branch.expiry?2:3,Aldric:2});
  assert.deepEqual(reward.settlement.xpByHero,branch.expiry?{}:{Rowan:50,Lyra:50});
  assert.equal(settled.reputation,branch.expectedReputation);
  assert.equal(settled.effects.filter(effect=>effect==='WE001 penalty: add one Goblin Raider to the first encounter of Q004.').length,branch.penalty?1:0);
  assert.equal(settled.effects.some(effect=>effect.startsWith('WE001 penalty:')),branch.penalty);
  assert.deepEqual(settled.inspired,branch.expiry?undefined:{state:'pending'});
  assert.deepEqual(settled.hp,before.hp);
  assert.deepEqual(settled.fates,before.fates);
  assert.equal(settled.event,'WE002');assert.equal(settled.quest,'Q004');assert.equal(settled.day,1);assert.equal(settled.downtime,true);
  if(branch.expiry)assert.equal(settled.questStatus.Q002,'Failed');
  if(branch.completed.includes('Q003'))assert.equal(settled.questStatus.Q003,'Completed');
  assert.deepEqual(view((await snapshot(peer.socket)).data.game),settled);
  assert.deepEqual(disk(),settled);
  for(const socket of clients)socket.close();await stop(proc);proc=await server(dir,port);
  const returned=await join('Rowan',host.token);
  assert.deepEqual(view((await snapshot(returned.socket)).data.game),settled);
  assert.equal((await advance(returned.socket,command)).data.duplicate,true);
  assert.deepEqual(disk(),settled);
  t.diagnostic(JSON.stringify({before,settled,reward:reward.settlement,failedSaveRolledBack:true,rejoined:true,replay:true}));
 }finally{for(const socket of clients)socket.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const quest of ['Q004','Q005','Q006'])test(
 'WE001 authenticated advance holds Inspired until setup and expires it independently at each Hero first End'+(quest==='Q004'?'':` when ${quest} opens first`),
 {timeout:24000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we001-inspired-')),port=await freePort(),room='WE001-OPENING-INSPIRED',clients=[];
 const file=path.join(dir,room+'.json');
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const join=async(hero,credential)=>{
  const socket=await client(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',credential?{rejoinToken3321:credential}:{}),m=>m.type==='ROOM_STATE');
  return {socket,credential:(await socket.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const snapshot=socket=>socket.wait(socket.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
 const request=(socket,type,cmd)=>{
  const prefix=type==='TURN_COMMAND'?type:type.slice(0,-6),suffix=type==='TURN_COMMAND'?'':'_33626';
  const expected=type==='WORLD_EVENT_ADVANCE_33627'?['WORLD_EVENT_ADVANCE_ACK_33627','WORLD_EVENT_ADVANCE_REJECTED_33627']:
   [prefix+'_ACK'+suffix,prefix+'_REJECTED'+suffix];
  return socket.wait(socket.send(type,cmd),m=>expected.includes(m.type)&&m.data.id===cmd.id);
 };
 const inspect=game=>{
  const status=unit=>({condition:unit.conditions.includes('Inspired'),
   sources:(unit.statusDurations33628?.Inspired?.sources||[]).map(({source,duration})=>({source,duration}))});
  return {quest:game.campaign.currentQuest,event:game.campaign.activeEvent,downtime:game.campaign.downtime,
   receipt:game.campaign.we001OpeningInspiration1061??null,xp:game.xp,gold:game.gold,
   rowan:status(game.heroRuntimeStates.Rowan),lyra:status(game.lyra)};
 };
 const none={condition:false,sources:[]};
 const inspired={condition:true,sources:[{source:'WE001',duration:'Until the end of your turn.'}]};
 let proc;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:fixture(),adventureStarted32723:true}}));
  proc=await server(dir,port);
  const {socket:host,credential}=await join('Rowan'),{socket:peer}=await join('Lyra');
  const initial=await snapshot(host);
  const advance={id:'ADVANCE-WE001-INSPIRED',baseRevision:initial.revision,fromEvent:'WE001',fromQuest:'Q003',questEpoch33626:0};
  const accepted=await request(host,'WORLD_EVENT_ADVANCE_33627',advance);
  assert.equal(accepted.type,'WORLD_EVENT_ADVANCE_ACK_33627',accepted.data.reason);
  const pending=inspect(accepted.data.state.game);
  assert.deepEqual(pending,{quest:'Q004',event:'WE002',downtime:true,receipt:{state:'pending'},xp:{Rowan:250,Lyra:350},
   gold:37,rowan:none,lyra:none});
  assert.deepEqual(inspect(read()),pending);
  assert.deepEqual(inspect((await snapshot(peer)).data.game),pending);
  const next=structuredClone(accepted.data.state),game=next.game;
  game.round=1;game.phase='Hero Phase';game.tiles={'0,0':{id:'L000',name:'Stonebrook',enemies:[]}};game.pool=[{id:'L001'}];
  Object.assign(game.campaign,{currentQuest:quest,downtime:false});
  game.heroRuntimeStates.Rowan.x=0;game.heroRuntimeStates.Rowan.y=0;game.lyra.x=0;game.lyra.y=0;
  const begin={id:`BEGIN-${quest}-INSPIRED`,baseRevision:accepted.revision,fromQuest:'Q004',quest,state:next};
  const begun=await request(host,'QUEST_TRANSITION_33626',begin);
  assert.equal(begun.type,'QUEST_TRANSITION_ACK_33626',begun.data.reason);
  const opened={...pending,quest,downtime:false,receipt:{state:'applied',quest,heroes:['Rowan','Lyra']},rowan:inspired,lyra:inspired};
  assert.deepEqual(inspect(begun.data.state.game),opened);
  assert.deepEqual(inspect(read()),opened);
  assert.deepEqual(inspect((await snapshot(peer)).data.game),opened);

  const turn=(socket,hero,op)=>request(socket,'TURN_COMMAND',{id:hero+'-'+op,hero,op,round:1,questEpoch33626:2});
  const firstStart=await turn(host,'Rowan','CLAIM_TURN');
  assert.equal(firstStart.type,'TURN_COMMAND_ACK',firstStart.data.reason);
  assert.deepEqual(inspect((await snapshot(host)).data.game),opened);
  const firstEnd=await turn(host,'Rowan','PASS');
  assert.equal(firstEnd.type,'TURN_COMMAND_ACK',firstEnd.data.reason);
  const firstEnded={...opened,rowan:none};
  assert.deepEqual(inspect(read()),firstEnded);
  assert.deepEqual(inspect((await snapshot(peer)).data.game),firstEnded);
  const replay=await request(host,'QUEST_TRANSITION_33626',begin);
  assert.equal(replay.type,'QUEST_TRANSITION_ACK_33626',replay.data.reason);
  assert.equal(replay.data.duplicate,true);
  assert.deepEqual(inspect(replay.data.state.game),firstEnded);

  const stale=structuredClone(begun.data.state);
  delete stale.game.campaign.we001OpeningInspiration1061;
  const at=host.send('GAME_PATCH_3322',{baseRevision:replay.revision,state:stale,questEpoch33626:2});
  await host.wait(at,m=>['STATE','GAME_PATCH_REJECTED_3322'].includes(m.type));
  assert.deepEqual(inspect((await snapshot(host)).data.game),firstEnded);

  const secondStart=await turn(peer,'Lyra','CLAIM_TURN');
  assert.equal(secondStart.type,'TURN_COMMAND_ACK',secondStart.data.reason);
  assert.deepEqual(inspect((await snapshot(host)).data.game),firstEnded);
  const secondEnd=await turn(peer,'Lyra','PASS');
  assert.equal(secondEnd.type,'TURN_COMMAND_ACK',secondEnd.data.reason);
  const ended={...firstEnded,lyra:none};
  assert.deepEqual(inspect(read()),ended);
  for(const c of clients)c.close();await stop(proc);proc=await server(dir,port);
  const {socket:restored}=await join('Rowan',credential);
  assert.deepEqual(inspect((await snapshot(restored)).data.game),ended);
  const repeated=await request(restored,'QUEST_TRANSITION_33626',begin);
  assert.equal(repeated.data.duplicate,true);
  assert.deepEqual(inspect(repeated.data.state.game),ended);
  t.diagnostic(JSON.stringify({pending,opened,firstEnded,ended,rejoined:true}));
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});


test('WE001 authenticated Downtime blocks a retained Traveling Merchant Uncommon purchase and pays one stocked Stonebrook Common purchase',{timeout:20000},async t=>{
 const M=require('../public/merchant-terrain-rules-33627.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we001-merchant-')),port=await freePort(),clients=[];
 const rooms={travel:'WE001-TRAVELING-STORE',settlement:'WE001-STONEBROOK-STORE'};
 const file=room=>path.join(dir,room+'.json');
 const read=room=>JSON.parse(fs.readFileSync(file(room),'utf8')).state.game;
 const join=async(room,hero,credential)=>{
  const socket=await client(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',credential?{rejoinToken3321:credential}:{}),m=>m.type==='ROOM_STATE');
  return {socket,credential:(await socket.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const resources=socket=>socket.wait(socket.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE');
 const purchase=async(socket,item,price)=>{
  const before=(await resources(socket)).data;
  const {lore,evidence,partyResources1058,goldLedger1067,firstKingCrown1061,...after}=structuredClone(before.resources);
  after.inventory.Rowan.push({key:'equipment:'+item,kind:'equipment',id:item,qty:1});
  after.gold-=price;
  const cmd={id:'BUY-'+item,hero:'Rowan',round:before.round,baseSeq:before.seq,questEpoch33626:0,resources:after,reason:'Shop purchase'};
  const reply=await socket.wait(socket.send('RESOURCE_COMMAND',cmd),m=>['RESOURCE_COMMAND_ACK','RESOURCE_COMMAND_REJECTED'].includes(m.type)&&m.data.id===cmd.id);
  return {cmd,reply};
 };
 const state=(game,inventoryKey='Rowan')=>({gold:game.gold,items:game.inventory[inventoryKey].map(item=>item.id),
  common:game.equipmentDecks.Common,uncommon:game.equipmentDecks.Uncommon});
 let proc;
 try{
  for(const [kind,room] of Object.entries(rooms)){
   const game=fixture();
   game.gold=200;game.reputation=0;
   game.equipmentDecks={Common:['EQ029'],Uncommon:['EQ004']};
   if(kind==='travel'){
    game.tiles['1,0']={id:'L047',terrain:'Road',name:'Merchant Caravan',revealed:true,enemies:[]};
    M.encounterOffer(game,{card:{id:'EN029',name:'Traveling Merchant'},hero:'Rowan',origin:{x:1,y:0},severity:3});
    assert.deepEqual(M.access(game,'Rowan').rarities,['Common','Uncommon']);
   }else game.heroRuntimeStates.Rowan.x=0;
   fs.writeFileSync(file(room),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  proc=await server(dir,port);
  const traveler=await join(rooms.travel,'Rowan'),travelerPeer=await join(rooms.travel,'Lyra');
  const active=read(rooms.travel).activeMerchant;
  const travelBefore=state(read(rooms.travel));
  const blocked=await purchase(traveler.socket,'EQ004',125);
  assert.equal(blocked.reply.type,'RESOURCE_COMMAND_REJECTED');
  assert.match(blocked.reply.data.reason,/legal shop/);
  assert.deepEqual(state(read(rooms.travel)),travelBefore);
  assert.deepEqual(read(rooms.travel).activeMerchant,active);
  assert.deepEqual(state((await resources(travelerPeer.socket)).data.resources),travelBefore);

  const town=await join(rooms.settlement,'Rowan'),townPeer=await join(rooms.settlement,'Lyra');
  const townBefore=state(read(rooms.settlement));
  const otherBlocked=await purchase(town.socket,'EQ004',125);
  assert.equal(otherBlocked.reply.type,'RESOURCE_COMMAND_REJECTED');
  assert.deepEqual(state(read(rooms.settlement)),townBefore);
  const accepted=await purchase(town.socket,'EQ029',40);
  assert.equal(accepted.reply.type,'RESOURCE_COMMAND_ACK',accepted.reply.data.reason);
  const settled={gold:160,items:['EQ029'],common:[],uncommon:['EQ004']};
  assert.deepEqual(state(read(rooms.settlement)),settled);
  assert.deepEqual(state((await resources(townPeer.socket)).data.resources),settled);
  for(const c of clients)c.close();await stop(proc);proc=await server(dir,port);
  const {socket:rejoined}=await join(rooms.settlement,'Rowan',town.credential);
  assert.deepEqual(state((await resources(rejoined)).data.resources),settled);
  t.diagnostic(JSON.stringify({travelBefore,travelAfter:state(read(rooms.travel)),active,retainedUncommonRejection:blocked.reply.data.reason,
   townBefore,settled,rejoined:true}));
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('WE009 hosted all-three settlement records Survey Network openly, saves once and does not grant it for the Main quests alone',{timeout:18000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we009-survey-')),port=await freePort(),clients=[];
 let proc;
 const cases=[['WE009-SURVEY-ALL',true],['WE009-SURVEY-MAIN',false]];
 const join=async(room,hero,credential)=>{
  const socket=await client(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',credential?{rejoinToken3321:credential}:{}),m=>m.type==='ROOM_STATE');
  return {socket,credential:(await socket.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const snapshot=socket=>socket.wait(socket.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
 const advance=(socket,cmd)=>socket.wait(socket.send('WORLD_EVENT_ADVANCE_33627',cmd),m=>['WORLD_EVENT_ADVANCE_ACK_33627','WORLD_EVENT_ADVANCE_REJECTED_33627'].includes(m.type));
 try{
  for(const [room,all] of cases){
   const game=fixture();
   const history=(all?['Q025','Q026','Q027']:['Q025','Q027']).map((quest,index)=>({event:'WE009',quest,outcome:'Completed',day:index+1}));
   Object.assign(game.campaign,{activeEvent:'WE009',currentQuest:'Q027',questStatus:{Q025:'Completed',Q026:all?'Completed':'Available',Q027:'Completed'},
    c3Instability:4,history,lastQuestOutcome:history.at(-1),downtime:true});
   fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  proc=await server(dir,port);
  let restore;
  for(const [room,all] of cases){
   const {socket:host,credential}=await join(room,'Rowan'),{socket:peer}=await join(room,'Lyra');
   const before=await snapshot(host);
   const cmd={id:'WE009-SAVE-SURVEY',baseRevision:before.revision,fromEvent:'WE009',fromQuest:'Q027',questEpoch33626:0};
   const file=path.join(dir,room+'.json');
   const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
   if(all){
    fs.mkdirSync(file+'.tmp');
    try{
     const rejected=await advance(host,cmd);
     assert.match(rejected.data.reason,/could not be saved/);
     assert.equal((await snapshot(peer)).data.game.campaign.c3SurveyNetworkRestored,undefined);
     assert.equal(read().game.campaign.activeEvent,'WE009');
    }finally{fs.rmdirSync(file+'.tmp');}
   }
   const accepted=await advance(host,cmd);
   assert.equal(accepted.type,'WORLD_EVENT_ADVANCE_ACK_33627',accepted.data.reason);
   assert.equal(accepted.data.receipt.settlement.all,all);
   assert.equal(read().game.campaign.c3SurveyNetworkRestored,all?true:undefined);
   assert.equal(read().game.campaign.activeEvent,'WE010');
   assert.equal(read().game.campaign.currentQuest,'Q028');
   assert.equal(read().game.campaign.c3Instability,all?3:4);
   assert.equal((await advance(host,cmd)).data.duplicate,true);
   assert.equal((await snapshot(peer)).data.game.campaign.c3SurveyNetworkRestored,all?true:undefined);
   if(all)restore={room,credential};
  }
  for(const c of clients)c.close();await stop(proc);proc=await server(dir,port);
  const {socket}=await join(restore.room,'Rowan',restore.credential);
  const saved=(await snapshot(socket)).data.game;
  assert.equal(saved.campaign.c3SurveyNetworkRestored,true);
  assert.equal(saved.campaign.activeEvent,'WE010');
  assert.equal(saved.campaign.c3Instability,3);
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('WE005 authenticated advances distinguish all three quests, Main quests alone, and the final-day penalty',{timeout:22000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we005-curfew-')),port=await freePort(),clients=[];
 const cases=[
  {branch:'ALL',day:4,attempts:[['Q013','Completed',1],['Q014','Completed',2],['Q015','Completed',3]]},
  {branch:'MAIN',day:3,attempts:[['Q013','Completed',1],['Q014','Completed',2]]},
  {branch:'DEADLINE',day:5,attempts:[['Q013','Completed',1],['Q014','Failed',5]]}
 ];
 const join=async(room,hero,credential)=>{
  const socket=await client(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',credential?{rejoinToken3321:credential}:{}),m=>m.type==='ROOM_STATE');
  return {socket,credential:(await socket.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const snapshot=socket=>socket.wait(socket.send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE');
 const advance=(socket,cmd)=>socket.wait(socket.send('WORLD_EVENT_ADVANCE_33627',cmd),m=>['WORLD_EVENT_ADVANCE_ACK_33627','WORLD_EVENT_ADVANCE_REJECTED_33627'].includes(m.type));
 const outcome=game=>({
  event:game.campaign.activeEvent,quest:game.campaign.currentQuest,day:game.campaign.day,downtime:game.campaign.downtime,
  xp:game.xp,general:game.reputation,crownWatch:game.campaign.factionReputation3342.crownWatch,
  witness:game.partyQuestItems,questStatus:game.campaign.questStatus,effects:game.campaign.effects
 });
 let proc;
 try{
  for(const scenario of cases){
   const game=fixture(),history=scenario.attempts.map(([quest,outcome,day])=>({event:'WE005',quest,outcome,day}));
   const last=history.at(-1);
   const questStatus={Q013:'Available',Q014:'Available',Q015:'Available'};
   for(const attempt of history)if(attempt.outcome==='Completed')questStatus[attempt.quest]='Completed';
   // Q015 already granted the physical Witness Testimony before the chapter settlement.
   if(scenario.branch==='ALL')game.partyQuestItems.push('LT162');
   Object.assign(game.campaign,{instanceId32537:'CURFEW-'+scenario.branch,activeEvent:'WE005',currentQuest:last.quest,
    day:scenario.day,history,lastQuestOutcome:{quest:last.quest,outcome:last.outcome,day:last.day},questStatus,
    factionReputation3342:{crownWatch:2}});
   scenario.room='WE005-CURFEW-'+scenario.branch;
   scenario.file=path.join(dir,scenario.room+'.json');
   fs.writeFileSync(scenario.file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  proc=await server(dir,port);
  for(const scenario of cases){
   const all=scenario.branch==='ALL',deadline=scenario.branch==='DEADLINE';
   const {socket:host,credential}=await join(scenario.room,'Rowan'),{socket:peer}=await join(scenario.room,'Lyra');
   scenario.credential=credential;
   const before=await snapshot(host),source=outcome(before.data.game);
   const cmd={id:'WE005-SETTLE-'+scenario.branch,baseRevision:before.revision,fromEvent:'WE005',fromQuest:source.quest,questEpoch33626:0};
   scenario.cmd=cmd;
   const read=()=>JSON.parse(fs.readFileSync(scenario.file,'utf8')).state.game;
   if(deadline){
    fs.mkdirSync(scenario.file+'.tmp');
    try{
     const rejected=await advance(host,cmd);
     assert.equal(rejected.type,'WORLD_EVENT_ADVANCE_REJECTED_33627');
     assert.match(rejected.data.reason,/could not be saved/);
     assert.deepEqual(outcome((await snapshot(peer)).data.game),source);
     assert.deepEqual(outcome(read()),source);
     assert.equal(read().worldEventAuthority33627?.commands?.[cmd.id],undefined);
    }finally{fs.rmdirSync(scenario.file+'.tmp');}
   }
   const accepted=await advance(host,cmd);
   assert.equal(accepted.type,'WORLD_EVENT_ADVANCE_ACK_33627',accepted.data.reason);
   assert.equal(accepted.data.duplicate,false);
   const receipt=accepted.data.receipt,advanced=accepted.data.state.game,actual=outcome(advanced);
   scenario.receipt=receipt;scenario.actual=actual;
   assert.equal(receipt.forced,deadline);
   assert.equal(receipt.settlement.all,all);
   assert.equal(receipt.settlement.required,!deadline);
   assert.deepEqual(receipt.settlement.xpByHero,all?{Rowan:50,Lyra:50}:{});
   assert.deepEqual([actual.event,actual.quest,actual.day,actual.downtime],['WE006','Q016',1,true]);
   assert.deepEqual(actual.xp,all?{Rowan:250,Lyra:350}:{Rowan:200,Lyra:300});
   assert.equal(actual.general,deadline?3:4);
   assert.equal(actual.crownWatch,all?3:2);
   assert.deepEqual(actual.witness,all?['LT162']:[]);
   assert.equal(actual.questStatus.Q013,'Completed');
   assert.equal(actual.questStatus.Q014,deadline?'Failed':'Completed');
   assert.equal(actual.questStatus.Q015,all?'Completed':deadline?'Unavailable':'Available');
   assert.equal(actual.questStatus.Q016,'Available');
   const label=all?'reward':deadline?'penalty':'result';
   assert.equal(actual.effects.length,1);
   assert.match(actual.effects[0],new RegExp('^WE005 '+label+':'));
   assert.equal(advanced.gold,37);
   assert.deepEqual(advanced.tiles,before.data.game.tiles);
   assert.deepEqual(advanced.campaign.history,before.data.game.campaign.history);
   assert.deepEqual(outcome(read()),actual);
   assert.deepEqual(read().worldEventAuthority33627.commands[cmd.id],receipt);
   assert.deepEqual(outcome((await snapshot(peer)).data.game),actual);
   const duplicate=await advance(host,cmd);
   assert.equal(duplicate.data.duplicate,true);
   assert.deepEqual(duplicate.data.receipt,receipt);
   assert.deepEqual(outcome(read()),actual);
  }
  for(const c of clients)c.close();await stop(proc);proc=await server(dir,port);
  for(const {room,credential,cmd,receipt,actual,branch} of cases){
   const {socket}=await join(room,'Rowan',credential);
   assert.deepEqual(outcome((await snapshot(socket)).data.game),actual);
   const replay=await advance(socket,cmd);
   assert.equal(replay.data.duplicate,true);
   assert.deepEqual(replay.data.receipt,receipt);
   assert.deepEqual(outcome(replay.data.state.game),actual);
   t.diagnostic(JSON.stringify({branch,receipt,outcome:actual,rejoined:true}));
  }
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});
