'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const WebSocket=require('ws');

const compartment={id:'SD012',uid:'hidden-compartment-physical-1',name:'Hidden Compartment',elig:['Ruins','Fortress','Settlement'],
 text:'Draw 2 Loot cards. Keep 1 and discard 1. Discard this Search card.'};
const ineligible='LT071';
const physicalCopy={id:'LT002',qty:1,provenance:'ruins-supply'};
const sealedCopy={id:'LT002',qty:1,sealed:true};
const fullStock=[ineligible,'LT001',sealedCopy,physicalCopy];
const reservedStock=[ineligible,sealedCopy];

function game(gold=25,lootDeck=fullStock){
 return {partyHeroes:['Aldric','Rowan'],activeHero:'Aldric',phase:'Hero Phase',round:1,
  hp:12,maxHp:12,actions:3,hero:{x:0,y:0},heroDeck:[],heroHand:[],heroDiscard:[],
  heroRuntimeStates:{Rowan:{hp:9,maxHp:9,actions:3,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]}},
  heroKills3259:{Aldric:0,Rowan:0},inventory:{Aldric:[],Rowan:[]},
  equipped:{Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]},Rowan:{Weapon:'EQ045',Armor:'EQ082',Accessory:[]}},
  partyQuestItems:[],lootDeck,lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold,reputation:0,xp:{},levels:{},
  tiles:{'0,0':{id:'L005',name:'Ancient Ruins',terrain:'Ruins',traits:['Ruins'],edges:{N:true},revealed:true,revealResolved:true,visited:true,arrived:true,enemies:[],searchCount:0,searchLimit:2}},
  pool:[],searchDeck:[compartment],encDeck:[],encDiscard:[],
  campaign:{currentQuest:'Q003',activeEvent:'WE001',instanceId32537:'ISOLATED-COMPARTMENT-1061',day:1,questStatus:{Q003:'Available'},history:[],downtime:false}};
}

async function availablePort(){
 const probe=net.createServer().listen(0,'127.0.0.1');
 await once(probe,'listening');
 const port=probe.address().port,closed=once(probe,'close');
 probe.close();await closed;
 return port;
}

async function start(directory,port){
 const server=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>{output=(output+chunk).slice(-6000)});
 for(let poll=0;poll<150;poll++){
  if(server.exitCode!==null)throw Error(output);
  try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return server}catch{}
  await new Promise(resolve=>setTimeout(resolve,40));
 }
 server.kill();throw Error(output||'Isolated Hidden Compartment server did not start.');
}

async function stop(server){
 if(!server||server.exitCode!==null||server.signalCode!==null)return;
 const stopped=once(server,'exit');server.kill('SIGTERM');await stopped;
}

async function room(t,{gold,deck,site}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-compartment-1061-'));
 const roomCode='COMPARTMENT',file=path.join(dir,roomCode+'.json'),sockets=[];
 let server;
 t.after(async()=>{
  for(const socket of sockets)socket.close();
  await stop(server);fs.rmSync(dir,{recursive:true,force:true});
 });
 const port=await availablePort();
 const seed=game(gold,deck);
 if(site)Object.assign(seed.tiles['0,0'],site);
 fs.writeFileSync(file,JSON.stringify({state:{game:seed,adventureStarted32723:true}}));
 server=await start(dir,port);
 async function join(hero,credential){
  const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];
  sockets.push(socket);socket.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(socket,'open');
  function send(type,data){
   const at=messages.length;socket.send(JSON.stringify({type,room:roomCode,from:hero,data}));return at;
  }
  async function wait(at,match){
   for(let poll=0;poll<250;poll++){
    const result=messages.slice(at).find(match);
    if(result)return result;
    await new Promise(resolve=>setTimeout(resolve,10));
   }
   throw Error(`Missing ${hero} reply. Received ${messages.slice(at).map(row=>row.type).join(', ')}.`);
  }
  const at=send('JOIN',credential?{rejoinToken3321:credential}:{});
  await wait(at,reply=>reply.type==='ADVENTURE_RESUME');
  const token=(await wait(at,reply=>reply.type==='REJOIN_CREDENTIAL')).data.token;
  async function rpc(type,op,extra={}){
   const id=extra.id??`${hero}-${op}-${Date.now()}-${Math.random()}`;
   const at=send(type,{id,op,hero,round:1,...extra});
   return wait(at,reply=>reply.data?.id===id&&/_(ACK|REJECTED)$/.test(reply.type));
  }
  async function packet(type,expected){return (await wait(send(type,{}),reply=>reply.type===expected)).data;}
  return {token,rpc,send,wait,game:async()=> (await packet('REQUEST_STATE','ROOM_STATE')).game,
   exploration:()=>packet('REQUEST_EXPLORATION_STATE','EXPLORATION_STATE')};
 }
 const owner=await join('Aldric'),peer=await join('Rowan');
 assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 for(let action=0;action<2;action++)assert.equal((await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 return {owner,peer,join,file,read:()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game,
  async restart(){for(const socket of sockets)socket.close();await stop(server);server=await start(dir,port);}};
}

const search=(player,op,fields={})=>player.rpc('EXPLORATION_COMMAND',op,fields);
const draw=player=>search(player,'SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD012']});
const resolve=(player,mode,token,fields={})=>{
 const {slot,...command}=fields;
 return search(player,'SEARCH_RESOLVE',{...command,hiddenCompartmentChoice1061:{mode,token,...(slot===undefined?{}:{slot})}});
};
function ack(reply){
 assert.equal(reply.type,'EXPLORATION_COMMAND_ACK',reply.data.reason);
 return reply.data;
}
async function denySave(file,command){
 fs.mkdirSync(`${file}.tmp`);
 try{assert.match((await command()).data.reason,/could not be saved/i);}
 finally{fs.rmdirSync(`${file}.tmp`);}
}

function loot(id){return {key:`loot:${id}`,kind:'loot',id,qty:1};}
function assertResources(board,{gold=25,stock=fullStock,kept=null,discarded=[],searches=0,searchHeld=false}={}){
 assert.equal(board.gold,gold);
 assert.deepEqual(board.lootDeck,stock);
 assert.deepEqual(board.lootDiscard,discarded);
 assert.deepEqual(board.inventory.Aldric,kept?[loot(kept)]:[]);
 assert.deepEqual(board.inventory.Rowan,[]);
 assert.deepEqual(board.searchDeck,searchHeld||searches?[]:[compartment]);
 assert.deepEqual(board.partySearchDiscard1058||[],searches?[compartment]:[]);
 assert.equal(board.tiles['0,0'].searchCount,searches);
}

test('SD012 holds the two physical Loot copies through save rollback and rejoin, then discards the unkept Loot and Search separately',async t=>{
 const r=await room(t),drawn=ack(await draw(r.owner));
 const pending=drawn.result.pending,token=pending.hiddenCompartmentToken1061;
 assert.equal(pending.card.uid,compartment.uid);assert.ok(token);
 assert.equal(drawn.turn.actions.Aldric,0);assert.equal(drawn.turn.turnHero,'Aldric');
 const before={searchHeld:true},reserved={...before,stock:reservedStock};
 assertResources(r.read(),before);
 assert.equal((await resolve(r.owner,'open','expired')).type,'EXPLORATION_COMMAND_REJECTED');
 const open=()=>resolve(r.owner,'open',token,{id:'compartment-open'});
 await denySave(r.file,open);
 assertResources(r.read(),before);assertResources(await r.peer.game(),before);
 const opened=ack(await open()),offer=opened.result.pending.hiddenCompartmentOffer1061;
 assert.equal(opened.result.hiddenCompartmentOffered1061,true);
 assert.equal(opened.turn.actions.Aldric,0);assert.equal(opened.turn.pendingByHero.Aldric,true);
 assert.equal(offer.token,token);
 assert.deepEqual(offer.cards.map(card=>card.id).sort(),['LT001','LT002']);
 assert.equal(new Set(offer.cards.map(card=>card.slot)).size,2);
 assertResources(r.read(),reserved);assertResources(await r.peer.game(),reserved);
 assert.equal(ack(await open()).duplicate,true);
 assert.equal((await resolve(r.owner,'open',token)).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await search(r.owner,'SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await resolve(r.peer,'keep',token,{slot:0})).type,'EXPLORATION_COMMAND_REJECTED');
 assert.match((await resolve(r.peer,'keep',token,{hero:'Aldric',slot:0})).data.reason,/own Hero/i);
 assertResources(r.read(),reserved);

 await r.restart();
 const owner=await r.join('Aldric',r.owner.token),peer=await r.join('Rowan',r.peer.token);
 assert.deepEqual((await owner.exploration()).pendingByHero.Aldric.hiddenCompartmentOffer1061,offer);
 const slot=offer.cards.find(card=>card.id==='LT001').slot;
 assert.equal((await resolve(owner,'keep',token,{slot:99})).type,'EXPLORATION_COMMAND_REJECTED');
 const keep=()=>resolve(owner,'keep',token,{slot,id:'compartment-keep'});
 await denySave(r.file,keep);
 assertResources(r.read(),reserved);assertResources(await peer.game(),reserved);
 const result=ack(await keep());
 assert.ok(result.result.hiddenCompartmentReward1061);
 assert.equal(result.exploration.pendingByHero.Aldric,undefined);
 assert.equal(result.turn.pendingByHero.Aldric,false);
 assert.equal(ack(await keep()).duplicate,true);
 const settled={stock:reservedStock,kept:'LT001',discarded:[physicalCopy],searches:1};
 assertResources(r.read(),settled);assertResources(await peer.game(),settled);
});

test('SD012 preserves the raw ordinary Loot string on discard when the other physical copy is kept',async t=>{
 const r=await room(t,{gold:0,site:{id:'L000',name:'Stonebrook',terrain:'Settlement',traits:['Settlement']}});
 const token=ack(await draw(r.owner)).result.pending.hiddenCompartmentToken1061;
 const offer=ack(await resolve(r.owner,'open',token)).result.pending.hiddenCompartmentOffer1061;
 const slot=offer.cards.find(card=>card.id==='LT002').slot;
 assert.ok(ack(await resolve(r.owner,'keep',token,{slot})).result.hiddenCompartmentReward1061);
 assertResources(await r.peer.game(),{gold:0,stock:reservedStock,kept:'LT002',discarded:['LT001'],searches:1});
});

for(const kept of ['LT001',null])test(`SD012 automatically resolves its last Action with ${kept?'one eligible physical Loot':'no eligible physical Loot'}`,async t=>{
 const deck=kept?[ineligible,kept,sealedCopy]:reservedStock;
 const r=await room(t,{deck});
 const token=ack(await draw(r.owner)).result.pending.hiddenCompartmentToken1061;
 const result=ack(await resolve(r.owner,'open',token));
 assert.ok(result.result.hiddenCompartmentReward1061);
 assert.equal(result.exploration.pendingByHero.Aldric,undefined);
 assert.equal(result.turn.actions.Aldric,0);
 const settled={stock:reservedStock,kept,searches:1};
 assertResources(r.read(),settled);assertResources(await r.peer.game(),settled);
});

test('SD012 releases both physical Loot copies when its owner explicitly leaves before keeping one',async t=>{
 const r=await room(t);
 const token=ack(await draw(r.owner)).result.pending.hiddenCompartmentToken1061;
 assert.equal(ack(await resolve(r.owner,'open',token)).result.hiddenCompartmentOffered1061,true);
 assertResources(r.read(),{stock:reservedStock,searchHeld:true});
 const left=r.owner.send('LEAVE_GAME',{});
 await r.owner.wait(left,reply=>reply.type==='LEFT_GAME');
 assertResources(r.read());assertResources(await r.peer.game());
 assert.equal((await r.peer.exploration()).pendingByHero.Aldric,undefined);
});
