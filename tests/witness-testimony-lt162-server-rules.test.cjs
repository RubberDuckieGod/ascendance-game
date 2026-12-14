'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const Quest=require('../public/quest-transition-rules-33626.js');
const Resources=require('../public/party-resources-v1058.js');
const campaignText=fs.readFileSync(path.join(__dirname,'../public/campaign2-3330.js'),'utf8');
const locations=JSON.parse(campaignText.match(/const C2_LOCATIONS=(.*?);\n/)[1]);
const tile=id=>({...structuredClone(locations.find(location=>location.id===id)),revealed:true,visited:true,enemies:[]});

async function openPort(){
 const socket=net.createServer().listen(0,'127.0.0.1');
 await once(socket,'listening');
 const port=socket.address().port;
 await new Promise(resolve=>socket.close(resolve));
 return port;
}
async function launch(port,dir){
 const processHandle=spawn(process.execPath,['server.js'],{
  cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [processHandle.stdout,processHandle.stderr])stream.on('data',text=>{output=(output+text).slice(-6000)});
 for(let n=0;n<150;n++){
  if(processHandle.exitCode!==null)throw Error(output);
  try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return processHandle}catch{}
  await new Promise(resolve=>setTimeout(resolve,35));
 }
 processHandle.kill();
 throw Error(output||'Room server did not start.');
}
async function stop(host){
 if(!host||host.exitCode!==null||host.signalCode!==null)return;
 const closed=once(host,'exit');host.kill('SIGTERM');await closed;
}
async function connect(port,room,hero,token){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),inbox=[];
 ws.on('message',message=>inbox.push(JSON.parse(String(message))));
 await once(ws,'open');
 function send(type,data){const from=inbox.length;ws.send(JSON.stringify({type,room,from:hero,data}));return from}
 async function wait(from,match){
  for(let n=0;n<500;n++){
   const packet=inbox.slice(from).find(match);if(packet)return packet;
   await new Promise(resolve=>setTimeout(resolve,10));
  }
  throw Error('No expected packet: '+JSON.stringify(inbox.slice(from).map(x=>[x.type,x.data?.reason])));
 }
 let sequence=0;
 const index=send('JOIN',token?{rejoinToken:token}:{});
 await wait(index,packet=>packet.type==='ROOM_STATE');
 const credentials=await wait(index,packet=>packet.type==='REJOIN_CREDENTIAL');
 const state=()=>wait(send('REQUEST_STATE',{}),packet=>packet.type==='ROOM_STATE');
 return {ws,token:credentials.data.token,send,wait,state,
  async rpc(type,op,params={}){
   const id=params.id??`${hero}-witness-${++sequence}`,from=send(type,{hero,round:1,op,...params,id});
   return wait(from,packet=>packet.data?.id===id&&/_(ACK|REJECTED)$/.test(packet.type));
  },
  async game(){return (await state()).data.game}};
}
function accepted(reply,name){assert.equal(reply.type,name+'_ACK',reply.data?.reason);return name==='PARTY_LORE'?reply.data:reply.data.result}
function refused(reply,name){assert.equal(reply.type,name+'_REJECTED'+(name==='GAME_PATCH'?'_3322':''));return reply.data.reason}
function escortSave(){
 const history=['Q013','Q014'].map((quest,index)=>({quest,event:'WE005',outcome:'Completed',day:index+1}));
 const game={
  partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',round:1,phase:'Hero Phase',hero:{x:0,y:0},hp:14,maxHp:14,actions:3,
  lyra:{x:0,y:0,hp:8,maxHp:8,actions:3},heroDeck:[],heroHand:[],heroDiscard:[],lyraDeck:[],lyraHand:[],lyraDiscard:[],
  xp:{Aldric:120,Lyra:120},levels:{Aldric:1,Lyra:1},equipped:{Aldric:{Weapon:'EQ008',Accessory:[]},Lyra:{Accessory:[]}},
  gold:20,inventory:{Aldric:[],Lyra:[]},partyQuestItems:['LT161'],lootDeck:['LT031'],lootDiscard:[],equipmentDecks:{},
  tiles:{'0,0':tile('L069'),'1,0':tile('L073'),'-1,0':tile('L070'),'0,-1':tile('L071'),'0,1':tile('L072')},
  pool:['L064','L065','L067','L074'].map(tile),encDeck:[],searchDeck:[],
  campaign:{instanceId32537:'witness-testimony-authenticated',currentQuest:'Q015',activeEvent:'WE005',day:3,history,
   lastQuestOutcome:history.at(-1),questStatus:{Q013:'Completed',Q014:'Completed',Q015:'Available'},downtime:false,
   genericQuest:{id:'Q015',counters:{evidence:0,harm:0},flags:{witnessCarrier:'Aldric',urbanEntered:3,firstHunters1058:true}}},
 };
 return {game,adventureStarted32723:true};
}
function finishedEscort(state){
 const next=structuredClone(state),c=next.game.campaign;
 c.questStatus.Q015='Completed';
 c.lastQuestOutcome={quest:'Q015',outcome:'Completed',day:3};
 c.history.push({...c.lastQuestOutcome,event:'WE005'});
 c.day=4;c.downtime=true;c.genericQuest.resolved=true;
 return next;
}
function newMasquerade(state){
 const next=structuredClone(state),g=next.game,c=g.campaign;
 Object.assign(g,Quest.canonicalResources(g,'Q016').values);
 Object.assign(g,{round:1,phase:'Hero Phase',hero:{x:0,y:0},actions:3,tiles:{'0,0':tile('L066')},
  pool:['L062','L064','L065','L067','L068','L072','L074','L075'].map(id=>({...tile(id),revealed:false,visited:false})),
  passedHeroes32521:{},encDeck:[],searchDeck:[]});
 g.lyra={...g.lyra,x:0,y:0,actions:3};
 c.currentQuest='Q016';c.downtime=false;
 // One valid shuffle of the printed three Cult and three Innocent Suspects.
 c.genericQuest={id:'Q016',counters:{evidence:0,suspicion:0},flags:{suspects:{
  L066:{type:'Innocent',revealed:false},L067:{type:'Innocent',revealed:false},L074:{type:'Innocent',revealed:false},
  L062:{type:'Cult',revealed:false},L068:{type:'Cult',revealed:false},L075:{type:'Cult',revealed:false},
 }}};
 return next;
}
const epoch=g=>g.questTransitionAuthority33626?.epoch||0;
const countTestimony=g=>g.partyQuestItems.filter(item=>(typeof item==='string'?item:item.id)==='LT162').length;
const readSuspicion=g=>g.campaign.genericQuest.counters.suspicion;
const action=(socket,op,g,params={})=>socket.rpc('TURN_COMMAND',op,{round:g.round,questEpoch33626:epoch(g),...params});
const move=(socket,hero,g,x,y)=>socket.rpc('HERO_COMMAND',null,{round:g.round,questEpoch33626:epoch(g),changes:[{hero,to:{x,y}}]});
const use=(socket,g,ability,id)=>socket.rpc('PARTY_LORE_COMMAND','COMMIT',{id,round:g.round,scope:Resources.scope(g),
 use:ability,questEpoch33626:epoch(g)});
const patch=(socket,base,state)=>socket.wait(socket.send('GAME_PATCH_3322',{baseRevision:base.revision,
 questEpoch33626:epoch(base.data.game),state}),m=>['STATE','STATE_REJECTED','GAME_PATCH_REJECTED_3322'].includes(m.type));

test('Authenticated Q015 escort earns one testimony that suppresses only the first paid Q016 Suspicion marker',
 {timeout:25000},async t=>{
  const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-witness-room-')),room='WITNESS-TESTIMONY';
  const clients=[];let host;
  t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:escortSave()}));
  host=await launch(port,dir);
  const alder=await connect(port,room,'Aldric'),lyra=await connect(port,room,'Lyra');clients.push(alder,lyra);
  const original=await alder.state();
  assert.equal(countTestimony(original.data.game),0);
  const forged=finishedEscort(original.data);forged.game.partyQuestItems.push('LT162');
  assert.match(refused(await patch(alder,original,forged),'GAME_PATCH'),/living Witness/i);
  assert.equal(countTestimony(await lyra.game()),0);

  accepted(await action(alder,'CLAIM_TURN',original.data.game),'TURN_COMMAND');
  const snapshot=await alder.wait(alder.send('REQUEST_RESOURCE_STATE',{}),m=>m.type==='RESOURCE_STATE');
  const resources=structuredClone(snapshot.data.resources);
  resources.partyQuestItems.push('LT162');
  const injection=await alder.rpc('RESOURCE_COMMAND',null,{baseSeq:snapshot.data.seq,resources});
  assert.equal(injection.type,'RESOURCE_COMMAND_ACK',injection.data.reason);
  assert.equal(countTestimony(injection.data.resource.resources),0);
  assert.equal(countTestimony(await lyra.game()),0);

  accepted(await action(alder,'ADJUST_ACTIONS',original.data.game,{delta:-1}),'TURN_COMMAND');
  accepted(await move(alder,'Aldric',original.data.game,1,0),'HERO_COMMAND');
  const waiting=await alder.state(),escorted=waiting.data.game;
  assert.deepEqual(escorted.hero,{x:1,y:0});assert.equal(escorted.actions,2);
  const roll=escorted.partyResourceSources1058.witness;
  assert.equal(roll.actor,'Aldric');assert.equal(roll.tileKey,'1,0');assert.equal(roll.resolved,false);
  assert.match(refused(await patch(alder,waiting,finishedEscort(waiting.data)),'GAME_PATCH'),/Hunters roll/i);
  assert.match(refused(await use(lyra,escorted,'WITNESS_KEEP','foreign-roll'),'PARTY_LORE'),/Witness roll/i);
  const kept=await use(alder,escorted,'WITNESS_KEEP','keep-authored-hunters-roll');
  assert.equal(accepted(kept,'PARTY_LORE').result,roll.result);
  const ready=await alder.state();assert.equal(ready.data.game.partyResourceSources1058.witness.resolved,true);
  const completed=await patch(alder,ready,finishedEscort(ready.data));
  assert.equal(completed.type,'STATE',completed.data?.reason);
  const earned=await lyra.game();
  assert.equal(earned.campaign.questStatus.Q015,'Completed');assert.equal(countTestimony(earned),1);
  assert.equal(earned.campaign.factionReputation3342.crownWatch,1);
  assert.equal(earned.gold,95);assert.deepEqual(earned.xp,{Aldric:200,Lyra:200});
  const receipt=Object.values(earned.campaign.questRewardReceipts33622).find(reward=>reward.quest==='Q015');
  assert.deepEqual(receipt.questItems,['LT162']);

  const advance=alder.send('WORLD_EVENT_ADVANCE_33627',{id:'advance-we006-with-earned-testimony',
   baseRevision:completed.revision,fromEvent:'WE005',fromQuest:'Q015',questEpoch33626:epoch(earned)});
  const advanced=await alder.wait(advance,m=>['WORLD_EVENT_ADVANCE_ACK_33627','WORLD_EVENT_ADVANCE_REJECTED_33627'].includes(m.type));
  assert.equal(advanced.type,'WORLD_EVENT_ADVANCE_ACK_33627',advanced.data.reason);
  assert.equal(advanced.data.state.game.campaign.activeEvent,'WE006');assert.equal(countTestimony(advanced.data.state.game),1);
  const begin=alder.send('QUEST_TRANSITION_33626',{id:'begin-masquerade-with-earned-testimony',baseRevision:advanced.revision,
   fromQuest:'Q016',quest:'Q016',questEpoch33626:epoch(advanced.data.state.game),state:newMasquerade(advanced.data.state)});
  const opened=await alder.wait(begin,m=>['QUEST_TRANSITION_ACK_33626','QUEST_TRANSITION_REJECTED_33626'].includes(m.type));
  assert.equal(opened.type,'QUEST_TRANSITION_ACK_33626',opened.data.reason);
  const market=opened.data.state.game;
  assert.equal(countTestimony(market),1);assert.equal(readSuspicion(market),0);
  assert.equal(market.campaign.genericQuest.flags.testimonyIgnored,undefined);

  accepted(await action(alder,'CLAIM_TURN',market),'TURN_COMMAND');
  const firstQuestion='paid-first-question';
  accepted(await use(alder,market,'QUESTION_SUSPECT',firstQuestion),'PARTY_LORE');
  const first=await lyra.game();
  assert.equal(first.actions,2);assert.equal(readSuspicion(first),0);
  assert.equal(first.campaign.genericQuest.flags.testimonyIgnored,true);
  assert.equal(first.campaign.genericQuest.flags.suspects.L066.revealed,true);assert.equal(countTestimony(first),1);
  assert.equal(accepted(await use(alder,first,'QUESTION_SUSPECT',firstQuestion),'PARTY_LORE').duplicate,true);
  assert.equal((await alder.game()).actions,2);

  const explore=(op,params)=>alder.rpc('EXPLORATION_COMMAND',op,{round:1,questEpoch33626:epoch(market),...params});
  accepted(await explore('EXPLORE_DRAW',{validTileIds:['L067']}),'EXPLORATION_COMMAND');
  accepted(await explore('EXPLORE_PLACE',{tileId:'L067',x:-1,y:0,edges:tile('L067').edges}),'EXPLORATION_COMMAND');
  accepted(await action(alder,'PASS',market),'TURN_COMMAND');
  accepted(await action(lyra,'CLAIM_TURN',market),'TURN_COMMAND');
  accepted(await action(lyra,'ADJUST_ACTIONS',market,{delta:-1}),'TURN_COMMAND');
  accepted(await move(lyra,'Lyra',market,-1,0),'HERO_COMMAND');
  accepted(await use(lyra,market,'QUESTION_SUSPECT','paid-second-question'),'PARTY_LORE');
  const second=await alder.game();
  assert.equal(second.lyra.actions,1);assert.equal(readSuspicion(second),1);assert.equal(countTestimony(second),1);
  assert.equal(second.campaign.genericQuest.flags.suspects.L067.revealed,true);

  const closed=clients.map(client=>once(client.ws,'close'));
  for(const client of clients)client.ws.terminate();
  await Promise.all(closed);await stop(host);host=await launch(port,dir);
  const rejoined=await connect(port,room,'Aldric',alder.token);clients.push(rejoined);
  const disk=await rejoined.state(),saved=disk.data.game;
  assert.equal(countTestimony(saved),1);assert.equal(readSuspicion(saved),1);
  assert.equal(saved.campaign.genericQuest.flags.testimonyIgnored,true);
  assert.deepEqual(Object.values(saved.campaign.questRewardReceipts33622).find(reward=>reward.quest==='Q015'),receipt);
  assert.equal(accepted(await use(rejoined,saved,'QUESTION_SUSPECT',firstQuestion),'PARTY_LORE').duplicate,true);
  const stale=structuredClone(disk.data);
  stale.game.partyQuestItems=stale.game.partyQuestItems.filter(item=>item!=='LT162');
  stale.game.campaign.genericQuest.flags.testimonyIgnored=false;
  stale.game.campaign.genericQuest.counters.suspicion=0;
  const restored=await patch(rejoined,disk,stale);
  assert.equal(restored.type,'STATE',restored.data?.reason);
  assert.equal(countTestimony(restored.data.game),1);assert.equal(readSuspicion(restored.data.game),1);
  assert.equal(restored.data.game.campaign.genericQuest.flags.testimonyIgnored,true);
 });

test('L069 Back Alleys authentic Witness resolution saves the exact Hidden Hunter once after a failed write',
 {timeout:20000},async t=>{
  const sources=require('../public/party-resource-sources-v1058.js');
  const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-l069-room-')),room='L069-WITNESS';
  const file=path.join(dir,room+'.json'),clients=[];let host;
  t.after(async()=>{clients.forEach(client=>client.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
  const checkpoint=escortSave(),g=checkpoint.game;
  g.tiles={'0,0':{...tile('L069'),edges:{E:1}},'1,0':{...tile('L070'),edges:{W:1}}};
  sources.spawn(g.tiles['0,0'],'E033');
  // Save the low-result branch of the standard paid Witness entry before acknowledging it.
  assert.equal(sources.witnessStart(g,'Aldric',g.hero,{x:1,y:0},()=>1)?.result,1);
  g.hero={x:1,y:0};g.actions=2;
  fs.writeFileSync(file,JSON.stringify({state:checkpoint}));
  host=await launch(port,dir);
  const alder=await connect(port,room,'Aldric'),lyra=await connect(port,room,'Lyra');clients.push(alder,lyra);
  const view=state=>({actions:state.actions,resolved:state.partyResourceSources1058.witness.resolved,
   used:state.partyResourceSources1058.backAlleysHidden1061,
   enemies:state.tiles['0,0'].enemies.map(enemy=>({id:enemy.workbookId,uid:enemy.roomEnemyId3301,conditions:enemy.conditions}))});
  const byAlder=state=>use(alder,state,'WITNESS_KEEP','keep-l069-hidden-hunter');
  const before=await alder.game(),waiting=view(before);
  assert.deepEqual(waiting.enemies.map(enemy=>enemy.conditions),[[]]);
  assert.equal(waiting.resolved,false);
  assert.match(refused(await use(lyra,before,'WITNESS_KEEP','foreign-l069-hunter'),'PARTY_LORE'),/Witness roll/i);
  fs.mkdirSync(file+'.tmp');
  assert.match(refused(await byAlder(before),'PARTY_LORE'),/could not be saved/i);
  assert.deepEqual(view(await lyra.game()),waiting);
  fs.rmdirSync(file+'.tmp');
  const kept=accepted(await byAlder(before),'PARTY_LORE');
  assert.deepEqual({result:kept.result,spawned:kept.spawned,actionsSpent:kept.actionsSpent},{result:1,spawned:1,actionsSpent:0});
  const settled=view(await lyra.game());
  assert.deepEqual(settled,{actions:waiting.actions,used:true,resolved:true,enemies:[waiting.enemies[0],
   {id:'E033',uid:settled.enemies[1]?.uid,conditions:[{name:'Hidden',sourceId:'L069'}]}]});
  assert.equal(typeof settled.enemies[1].uid,'string');
  assert.notEqual(settled.enemies[1].uid,settled.enemies[0].uid);
  assert.equal(accepted(await byAlder(await alder.game()),'PARTY_LORE').duplicate,true);
  assert.deepEqual(view(JSON.parse(fs.readFileSync(file,'utf8')).state.game),settled);
  lyra.ws.terminate();await once(lyra.ws,'close');
  const rejoined=await connect(port,room,'Lyra',lyra.token);clients.push(rejoined);
  assert.deepEqual(view(await rejoined.game()),settled);
 });
