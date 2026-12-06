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

const tinker={id:'SD077',uid:'exact-traveling-tinker-search',name:'Traveling Tinker',elig:['Road','Settlement','Forest'],
 text:'You may pay 15 Gold to draw 2 Loot cards and keep 1.'};
const ineligible='LT071';
const returnCopy={id:'LT002',qty:1,provenance:'forest-supply'};
const sealedCopy={id:'LT002',qty:1,sealed:true};
const fullStock=[ineligible,'LT001',sealedCopy,returnCopy];
const reservedStock=[ineligible,sealedCopy];

function game(gold=25,lootDeck=fullStock){
 return {partyHeroes:['Aldric','Rowan'],activeHero:'Aldric',phase:'Hero Phase',round:1,
  hp:12,maxHp:12,actions:3,hero:{x:0,y:0},heroDeck:[],heroHand:[],heroDiscard:[],
  heroRuntimeStates:{Rowan:{hp:9,maxHp:9,actions:3,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]}},
  heroKills3259:{Aldric:0,Rowan:0},inventory:{Aldric:[],Rowan:[]},
  equipped:{Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]},Rowan:{Weapon:'EQ045',Armor:'EQ082',Accessory:[]}},
  partyQuestItems:[],lootDeck,lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold,reputation:0,xp:{},levels:{},
  tiles:{'0,0':{id:'L001',name:'Forest Path',terrain:'Forest',traits:['Forest'],edges:{N:true},revealed:true,visited:true,arrived:true,enemies:[],searchCount:0,searchLimit:2}},
  pool:[],searchDeck:[tinker],encDeck:[],encDiscard:[],
  campaign:{currentQuest:'Q003',activeEvent:'WE001',instanceId32537:'ISOLATED-TINKER-1061',day:1,questStatus:{Q003:'Available'},history:[],downtime:false}};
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
 server.kill();throw Error(output||'Isolated Traveling Tinker server did not start.');
}

async function stop(server){
 if(!server||server.exitCode!==null||server.signalCode!==null)return;
 const stopped=once(server,'exit');server.kill('SIGTERM');await stopped;
}

async function room(t,{gold,deck,site}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-tinker-1061-'));
 const roomCode='TINKER',file=path.join(dir,roomCode+'.json'),sockets=[];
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
const draw=player=>search(player,'SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD077']});
const resolve=(player,mode,token,fields={})=>{
 const {slot,...command}=fields;
 return search(player,'SEARCH_RESOLVE',{...command,travelingTinkerChoice1061:{mode,token,...(slot===undefined?{}:{slot})}});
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
function assertResources(board,{gold,stock,inventory,searchCount}){
 assert.equal(board.gold,gold);
 assert.deepEqual(board.lootDeck,stock);
 assert.deepEqual(board.lootDiscard,[]);
 assert.deepEqual(board.inventory.Aldric,inventory);
 assert.deepEqual(board.inventory.Rowan,[]);
 assert.equal(board.tiles['0,0'].searchCount,searchCount);
 if(searchCount){
  assert.deepEqual(board.searchDeck,[]);
  assert.deepEqual(board.partySearchDiscard1058,[tinker]);
 }
}

test('SD077 holds two source-matched Loot copies through save rollback and rejoin, then the owner keeps one',async t=>{
 const r=await room(t);
 const drawn=ack(await draw(r.owner));
 const pending=drawn.result.pending,token=pending.travelingTinkerToken1061;
 assert.equal(pending.card.id,'SD077');assert.ok(token);
 assert.equal(drawn.turn.actions.Aldric,0);assert.equal(drawn.turn.turnHero,'Aldric');
 const before={gold:25,stock:fullStock,inventory:[],searchCount:0};
 const reserved={...before,gold:10,stock:reservedStock};
 assertResources(r.read(),before);
 assert.equal((await resolve(r.owner,'pay','expired')).type,'EXPLORATION_COMMAND_REJECTED');
 const pay=()=>resolve(r.owner,'pay',token,{id:'tinker-pay'});
 await denySave(r.file,pay);
 assertResources(r.read(),before);assertResources(await r.peer.game(),before);

 const opened=ack(await pay()),offer=opened.result.pending.travelingTinkerOffer1061;
 assert.equal(opened.result.travelingTinkerOffered1061,true);
 assert.equal(opened.turn.actions.Aldric,0);assert.equal(opened.turn.pendingByHero.Aldric,true);
 assert.equal(offer.token,token);
 assert.deepEqual(offer.cards.map(card=>card.id).sort(),['LT001','LT002']);
 assert.equal(new Set(offer.cards.map(card=>card.slot)).size,2);
 assert.deepEqual(offer.groups.find(group=>group.itemId==='LT002').row,returnCopy);
 assertResources(r.read(),reserved);assertResources(await r.peer.game(),reserved);
 assert.equal(ack(await pay()).duplicate,true);
 assert.equal((await resolve(r.owner,'pay',token)).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await search(r.owner,'SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_REJECTED');
 assert.equal((await search(r.peer,'SEARCH_RESOLVE',{travelingTinkerChoice1061:{mode:'keep',token,slot:0}})).type,'EXPLORATION_COMMAND_REJECTED');
 assert.match((await resolve(r.peer,'keep',token,{hero:'Aldric',slot:0})).data.reason,/own Hero/i);
 assertResources(r.read(),reserved);

 await r.restart();
 const owner=await r.join('Aldric',r.owner.token),peer=await r.join('Rowan',r.peer.token);
 assert.deepEqual((await owner.exploration()).pendingByHero.Aldric.travelingTinkerOffer1061,offer);
 const slot=offer.cards.find(card=>card.id==='LT001').slot;
 assert.equal((await resolve(owner,'keep',token,{slot:99})).type,'EXPLORATION_COMMAND_REJECTED');
 const keep=()=>resolve(owner,'keep',token,{slot,id:'tinker-keep'});
 await denySave(r.file,keep);
 assertResources(r.read(),reserved);assertResources(await peer.game(),reserved);
 const result=ack(await keep());
 assert.deepEqual(result.result.travelingTinkerReward1061,{itemId:'LT001',paid:15,drawn:offer.cards.map(card=>card.id),returned:'LT002'});
 assert.equal(result.exploration.pendingByHero.Aldric,undefined);
 assert.equal(result.turn.pendingByHero.Aldric,false);
 assert.equal(ack(await keep()).duplicate,true);
 const settled={gold:10,stock:[ineligible,sealedCopy,returnCopy],inventory:[{key:'loot:LT001',id:'LT001',kind:'loot',qty:1}],searchCount:1};
 assertResources(r.read(),settled);assertResources(await peer.game(),settled);
 assert.deepEqual(r.read().goldLedger1067.entries.map(entry=>entry.cardId).filter(id=>id==='SD077'),['SD077']);
});

test('SD077 decline and unavailable stock leave the full treasury and Loot stock intact',async t=>{
 const deck=[ineligible,'LT001',sealedCopy];
 const r=await room(t,{gold:25,deck}),pending=ack(await draw(r.owner)).result.pending;
 assert.match((await resolve(r.owner,'pay',pending.travelingTinkerToken1061)).data.reason,/two eligible physical Loot cards/i);
 assertResources(r.read(),{gold:25,stock:deck,inventory:[],searchCount:0});
 const result=ack(await resolve(r.owner,'decline',pending.travelingTinkerToken1061));
 assert.deepEqual(result.result.travelingTinkerReward1061,{paid:0,itemId:null});
 assertResources(await r.peer.game(),{gold:25,stock:deck,inventory:[],searchCount:1});
});

test('SD077 releases both held Loot copies and refunds the trade when the owner explicitly leaves',async t=>{
 const r=await room(t),pending=ack(await draw(r.owner)).result.pending;
 ack(await resolve(r.owner,'pay',pending.travelingTinkerToken1061));
 assertResources(r.read(),{gold:10,stock:reservedStock,inventory:[],searchCount:0});
 const left=r.owner.send('LEAVE_GAME',{});
 await r.owner.wait(left,reply=>reply.type==='LEFT_GAME');
 assertResources(await r.peer.game(),{gold:25,stock:fullStock,inventory:[],searchCount:0});
 assert.deepEqual(r.read().searchDeck,[tinker]);
 assert.equal((await r.peer.exploration()).pendingByHero.Aldric,undefined);
});

test('SD077 preserves the separate one-time Item at Hunter’s Lodge when the trade is declined',async t=>{
 const r=await room(t,{deck:['LT071','LT001'],site:{id:'L036',name:"Hunter's Lodge"}});
 const pending=ack(await draw(r.owner)).result.pending;
 const result=ack(await resolve(r.owner,'decline',pending.travelingTinkerToken1061));
 assert.deepEqual(result.result.travelingTinkerReward1061,{paid:0,itemId:null,cabinLoot:{kind:'loot',itemId:'LT001'}});
 const inventory=[{key:'loot:LT001',id:'LT001',kind:'loot',qty:1}];
 assertResources(r.read(),{gold:25,stock:['LT071'],inventory,searchCount:1});
 assert.equal(r.read().tiles['0,0'].wellStockedCabinUsed,true);
 assertResources(await r.peer.game(),{gold:25,stock:['LT071'],inventory,searchCount:1});
});
