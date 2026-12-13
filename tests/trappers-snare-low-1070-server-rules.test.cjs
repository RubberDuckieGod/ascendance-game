'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
function fixture(){return {partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',hp:14,maxHp:14,actions:0,hero:{x:0,y:0},heroDeck:[],heroHand:[],heroDiscard:[],conditions:[],lyra:{hp:8,maxHp:8,actions:0,x:0,y:0,conditions:[]},lyraDeck:[],lyraHand:[],lyraDiscard:[],round:1,phase:'Hero Phase',gold:37,reputation:0,inventory:{Aldric:[],Lyra:[]},equipped:{Aldric:{Weapon:'EQ003',Armor:'EQ086',Accessory:[]},Lyra:{Weapon:'EQ037',Armor:'EQ082',Accessory:[]}},lootDeck:['LT001'],lootDiscard:[],equipmentDecks:{Common:[]},partyQuestItems:[],xp:{Aldric:0,Lyra:0},levels:{Aldric:1,Lyra:1},tiles:{'0,0':{id:'L000',name:'Stonebrook',visited:true,enemies:[{id:'E001',type:'Raider',name:'Last Encounter Raider',hp:1,maxHp:4,armor:0,conditions:[],encounterToken:'COMPLETION-FINAL-ACTION'}]}},activeEncounter320:{token:'COMPLETION-FINAL-ACTION',id:'EN008',name:'Roadside Ambush',severity:7,reward:'15 Gold; Reputation as listed',origin:{x:0,y:0}},campaign:{instanceId32537:'ISOLATED-COMPLETION-33627',currentQuest:'Q002',activeEvent:'WE001',day:1,downtime:false,questStatus:{Q002:'Available'},heroFates:{},q002:{resolved:false,wagons:[]}}}}
async function freePort(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port))})})}
async function start(dir,port,{confirmListeningChild=false}={}){
 const source=process.env.ASCENDANCE_ENCOUNTER_COMPLETION_TEST_SERVER||path.resolve(__dirname,'../server.js'),child=spawn(process.execPath,[source],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const stream of[child.stdout,child.stderr])stream.on('data',s=>log=(log+s).slice(-10000));
 if(confirmListeningChild){
  // An unrelated fixture can answer /health before our child binds the port.
  const readyLine=`running on port ${port}; persistent saves ENABLED at ${dir}`;
  for(let attempt=0;attempt<200;attempt++){
   if(child.exitCode!==null)throw Error(log);
   if(log.includes(readyLine))return child;
   await new Promise(resolve=>setTimeout(resolve,25));
  }
  child.kill();throw Error(log||'The spawned fixture server did not own the listening port.');
 }
 for(let n=0;n<200;n++){if(child.exitCode!==null)throw Error(log);try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return child}catch(_){}await new Promise(r=>setTimeout(r,25))}child.kill();throw Error(log||'Local server startup deadline');
}
async function stop(child){if(child?.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}}
async function connect(port,room,hero){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');
 return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<300;n++){const m=messages.slice(at).find(predicate);if(m)return m;await new Promise(r=>setTimeout(r,10))}throw Error('Missing local reply: '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},async rpc(type,op,extra={}){const id=extra.id||`COMPLETION-${Date.now()}-${Math.random()}`,at=this.send(type,{id,op,hero,round:1,...extra});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},close(){ws.close()}};
}

const cards=require('../public/encounter-deck-rules-33624.js');
const E=require('../public/encounter-effects-v1070.js');
const status=require('../public/status-rules-33627.js');
const printedSearch=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8').match(/^const SEARCH=(.+);$/m)[1]);
const uid='physical-trappers-snare';
const searchUid='physical-broken-barricade',remainingSearch='remaining-goblin-trap';
const penalty='encounterNextActionPenalty1070';

function lookoutSave(){
 const g=fixture();
 Object.assign(g.campaign,{instanceId32537:'trappers-snare-proof',currentQuest:'Q004',activeEvent:'WE002',questStatus:{Q004:'Available'}});
 g.tiles={'0,0':{id:'L006',name:'Goblin Lookout',terrain:'Forest',type:'Goblin Structure',
  traits:['Outdoor','Forest','Goblin Structure'],visited:true,revealed:true,searchLimit:1,searchCount:0,enemies:[]}};
 g.actions=3;g.lyra.actions=3;g.activeEncounter320=null;g.encDeck=[];g.encDiscard=[];
 return g;
}
const snare=g=>({...cards.catalog(g).find(card=>card.id==='EN006'),uid});

test('EN006 low Severity queues a penalty only for its resolving Hero and restores normal Actions after one activation',()=>{
 for(const severity of [1,2]){
  const g=lookoutSave(),pending={card:snare(g),severity,hero:'Aldric',origin:{x:0,y:0,hero:'Aldric'},
   source:'Search Card',encounterSerial33621:9};
  const outcome=E.resolve(g,pending,{}, {room:false});
  assert.ok(outcome.game,outcome.error);
  const next=outcome.game;
  assert.equal(next.actions,3);
  assert.equal(next[penalty],1);
  assert.equal(next.lyra[penalty],undefined);
  assert.deepEqual(next.tiles['0,0'].enemies,[]);
  assert.deepEqual(next.conditions,[]);
  assert.deepEqual(next.encDiscard.map(card=>card.uid),[uid]);
  assert.equal(next.gold,37);
  assert.match(E.resolve(next,pending).error,/already resolved/);
  const peer=status.start(next.lyra,{token:'lyra',round:2});
  assert.equal(peer.actions,3);
  assert.equal(next[penalty],1);
  const result=status.start(next,{token:'aldric-next',round:2});
  assert.equal(result.actions,2);
  assert.equal(next[penalty],undefined);
  assert.equal(status.start(next,{token:'aldric-next',round:2}).actions,2);
  assert.equal(status.start(next,{token:'aldric-following',round:3}).actions,3);
 }
 for(const severity of [3,5,7])assert.equal(E.supports({card:{id:'EN006'},severity},lookoutSave()),false);
});

test('Paid SD066 draws and discards physical EN006, then the room charges exactly one Action on its owner’s next turn',{timeout:28000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-low-en006-')),port=await freePort(),room='TRAPPERS-SNARE-LOW',peers=[];
 const g=lookoutSave();
 g.searchDeck=[{...printedSearch.find(card=>card.id==='SD066'),uid:searchUid},
  {...printedSearch.find(card=>card.id==='SD050'),uid:remainingSearch}];
 g.partySearchDiscard1058=[];
 g.encDeck=[{...snare(g),fixedSeverity:2}];
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let child;
 const join=async hero=>{
  const player=await connect(port,room,hero);peers.push(player);
  await player.wait(player.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  return player;
 };
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const turn=async(player,op,round)=>{
  const reply=await player.rpc('TURN_COMMAND',op,{round});
  assert.equal(reply.type,'TURN_COMMAND_ACK',reply.data.reason);
  return reply.data.turn;
 };
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  let owner=await join('Aldric'),peer=await join('Lyra');
  await turn(owner,'CLAIM_TURN',1);
  const draw=await owner.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD066']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.uid,searchUid);
  assert.equal((await peer.canonical()).data.game.actions,2);
  const search=await owner.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{});
  assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
  const pending=search.data.result.pending||search.data.exploration.pendingByHero.Aldric;
  assert.equal(pending.card.uid,uid);
  assert.equal(pending.source,'Search Card');
  assert.equal(pending.severity,1);
  assert.equal(pending.fixedSeverity,2);
  const exact={id:'exact-trappers-snare',encounterSerial33621:pending.encounterSerial33621};
  const wrong=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',exact);
  assert.equal(wrong.type,'EXPLORATION_COMMAND_REJECTED');
  const spawned=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...exact,spawnedEnemies:[{tileKey:'0,0',enemy:{id:'E001'}}]});
  assert.equal(spawned.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(spawned.data.reason,/does not place an Enemy/);
  const before=read();
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',exact);
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(failed.data.reason,/could not be saved/);
   assert.deepEqual(read(),before);
  }finally{fs.rmdirSync(file+'.tmp')}
  const committed=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',exact);
  assert.equal(committed.type,'EXPLORATION_COMMAND_ACK',committed.data.reason);
  const armed=(await peer.canonical()).data.game;
  assert.equal(armed[penalty],1);
  assert.equal(armed.lyra[penalty],undefined);
  assert.equal(armed.actions,2);
  assert.equal(armed.gold,37);
  assert.deepEqual(armed.tiles['0,0'].enemies,[]);
  assert.deepEqual(armed.conditions,[]);
  assert.deepEqual(armed.searchDeck.map(card=>card.uid).sort(),[remainingSearch,searchUid].sort());
  assert.equal(armed.tiles['0,0'].searchCount,1);
  assert.deepEqual(armed.partySearchDiscard1058,[]);
  assert.deepEqual(armed.encDeck,[]);
  assert.deepEqual(armed.encDiscard.map(card=>card.uid),[uid]);
  const replay=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',exact);
  assert.ok(replay.type==='EXPLORATION_COMMAND_REJECTED'||replay.data.duplicate===true);
  assert.deepEqual(read().game.encDiscard.map(card=>card.uid),[uid]);
  assert.equal(read().game[penalty],1);
  for(const player of peers)player.close();
  await stop(child);
  child=await start(dir,port,{confirmListeningChild:true});
  owner=await join('Aldric');peer=await join('Lyra');
  assert.equal((await peer.canonical()).data.game[penalty],1);

  async function advance(round){
   const starts=[owner.messages.length,peer.messages.length];
   await turn(owner,'PASS',round);
   const lyraTurn=await turn(peer,'CLAIM_TURN',round);
   assert.equal(lyraTurn.actions.Lyra,3);
   await turn(peer,'PASS',round);
   const [{data:job},worker]=await Promise.any([owner,peer].map(async (player,i)=>[
    await player.wait(starts[i],packet=>packet.type==='ROUND_RESOLVE'),player,
   ]));
   const state=structuredClone((await worker.canonical()).data);
   Object.assign(state.game,{round:round+1,phase:'Hero Phase',passedHeroes32521:{}});
   const command={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:round,state};
   const outcome=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',command),packet=>/^ROUND_RESOLVE_(?:ACK|REJECTED)$/.test(packet.type));
   assert.equal(outcome.type,'ROUND_RESOLVE_ACK',outcome.data.reason);
  }

  await advance(1);
  assert.equal(read().game[penalty],1);
  const penalized=await turn(owner,'CLAIM_TURN',2);
  assert.equal(penalized.actions.Aldric,2);
  assert.equal(read().game[penalty],undefined);
  assert.equal((await turn(owner,'CLAIM_TURN',2)).actions.Aldric,2);
  await advance(2);
  assert.equal((await turn(owner,'CLAIM_TURN',3)).actions.Aldric,3);
  const final=(await peer.canonical()).data.game;
  assert.deepEqual(final.encDiscard.map(card=>card.uid),[uid]);
  assert.deepEqual(final.searchDeck.map(card=>card.uid).sort(),[remainingSearch,searchUid].sort());
  assert.equal(final.gold,37);
  t.diagnostic(JSON.stringify({source:'paid SD066',terrain:'Goblin Lookout Forest',severity:pending.severity,
   searchActionsPaid:1,owner:'Aldric',now:armed.actions,next:penalized.actions.Aldric,
   later:final.actions,otherHeroNextActions:3,rolledBack:true,rejoined:true,physical:uid}));
 }finally{for(const player of peers)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});
