'use strict';

const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const test=require('node:test');

const root=path.resolve(__dirname,'..');
const WebSocket=require('ws');
const world=require('../public/enemy-world-v1074.js');
const exploration=require('../server/scout-kit-explore-1061.js');
const source=fs.readFileSync(path.join(root,'public/campaign34-3340.js'),'utf8');
const cards=JSON.parse(source.match(/^const C34_LOCATIONS=(.*);$/m)[1]);
const hero='Rowan',peerHero='Aldric',from='0,0',to='0,-1';
const approachOp='Q027_RELAY_APPROACH_1061';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function freePort(){
 const server=net.createServer();
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const {port}=server.address();
 server.close();
 await once(server,'close');
 return port;
}

async function start(dir,port){
 const child=spawn(process.execPath,[path.join(root,'server.js')],{
  cwd:root,env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe'],
 });
 let output='';
 for(const stream of [child.stdout,child.stderr])stream.on('data',data=>output=(output+data).slice(-12000));
 const ready=`running on port ${port}; persistent saves ENABLED at ${dir}`;
 for(let attempt=0;attempt<280;attempt++){
  if(child.exitCode!==null)throw Error(output);
  if(output.includes(ready))return child;
  await pause(25);
 }
 child.kill();
 throw Error(output||'Fixture server startup deadline.');
}

async function stop(child){
 if(child?.exitCode!==null)return;
 const closed=once(child,'exit');
 child.kill('SIGTERM');
 await closed;
}

async function open(port,room,role,token){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];
 ws.on('message',raw=>messages.push(JSON.parse(String(raw))));
 await once(ws,'open');
 let serial=0;
 function send(type,data){
  const at=messages.length;
  ws.send(JSON.stringify({type,room,from:role,data}));
  return at;
 }
 async function wait(at,select){
  for(let attempt=0;attempt<360;attempt++){
   const found=messages.slice(at).find(select);
   if(found)return found;
   await pause(10);
  }
  throw Error('Missing fixture reply: '+JSON.stringify(messages.slice(at).map(message=>[message.type,message.data?.reason])));
 }
 async function rpc(type,op,fields={}){
  const id=fields.id||`${room}-${role}-${++serial}`;
  return wait(send(type,{id,op,hero:role,round:1,...fields}),message=>
   message.data?.id===id&&/_(ACK|REJECTED)$/.test(message.type));
 }
 await wait(send('JOIN',token?{rejoinToken3321:token}:{}),message=>message.type==='ROOM_STATE');
 return {ws,rpc,canonical:async()=>(await wait(send('REQUEST_STATE',{}),message=>message.type==='ROOM_STATE')).data.game,
  credential:async()=>(await wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token};
}

function tile(id){
 const card=cards.find(row=>row.id===id);
 assert.ok(card,`Missing authored ${id}.`);
 return {...structuredClone(card),enemies:[],visited:false,revealed:true};
}

function fixture(start,partyQuestItems,room){
 return {partyHeroes:[hero,peerHero],activeHero:hero,phase:'Hero Phase',round:1,hp:14,actions:3,
  hero:{x:0,y:0},heroDeck:[],heroHand:[],heroDiscard:[],conditions:[],
  heroRuntimeStates:{[hero]:{hp:9,maxHp:9,actions:3,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]}},
  heroKills3259:{[hero]:0,[peerHero]:0},inventory:{[hero]:[],[peerHero]:[]},
  equipped:{[hero]:{Weapon:'EQ045',Armor:'EQ082',Accessory:[]},[peerHero]:{Weapon:'EQ003',Armor:'EQ086',Accessory:[]}},
  partyQuestItems,lootDeck:[],lootDiscard:[],equipmentDecks:{Common:[]},gold:0,reputation:0,xp:{},levels:{},
  tiles:{[from]:{...tile(start),visited:true,revealResolved:true}},pool:[tile('L100')],searchDeck:[],encDeck:[],encDiscard:[],
  campaign:{currentQuest:'Q027',activeEvent:'WE009',instanceId32537:room,day:3,downtime:false,
   questStatus:{Q027:'Available'},c34Quest:{id:'Q027',resolved:false,counters:{},flags:{revealed:{[start]:true}},objectives:{}},history:[]}};
}

function actions(game){return game.roomAuthority3300.actions[hero];}
function position(game){return world.key(world.S.position(game,hero));}
function receipt(game){
 const value=game.q027RelayApproach1061;
 if(value)return Object.fromEntries(['approach','vault','bypassed','cleared'].map(key=>[key,value[key]]));
}
function assertRecord(game,bypassed,cleared){
 assert.deepEqual(receipt(game),{approach:from,vault:to,bypassed,cleared});
 assert.equal(world.openRevealedConnection(game,from,to),cleared);
 assert.equal(world.openRevealedConnection(game,to,from),cleared);
}

async function joined(players,port,room,role,token){
 const connection=await open(port,room,role,token);
 players.push(connection);
 return connection;
}

const scenarios=[
 {room:'Q027-PAID-CLEAR',start:'L098',items:[],action:'clear'},
 {room:'Q027-ZERO-MAP',start:'L099',items:[{id:'LT167',qty:0}],action:'clear'},
 {room:'Q027-MAP-BYPASS',start:'L099',items:['LT167'],action:'bypass'},
];

test('Q027 authentic Relay Vault reveal, approach clear and one Map bypass survive rejoin',{timeout:45000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-q027-relay-approach-')),port=await freePort(),players=[];
 let child;
 try{
  child=await start(dir,port);
  for(const {room,start,items,action} of scenarios){
   const initial=fixture(start,items,room),file=path.join(dir,room+'.json');
   const geometry=exploration.legalPlacements(initial,hero,initial.pool[0]).find(row=>row.x===0&&row.y===-1);
   assert.ok(geometry,`${start} has its authored connection to L100.`);
   fs.writeFileSync(file,JSON.stringify({state:{game:initial,adventureStarted32723:true}}));
   const owner=await joined(players,port,room,hero),peer=await joined(players,port,room,peerHero);
   const claim=await owner.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   assert.equal(actions(await peer.canonical()),3);

   const draw=await owner.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:['L100']});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.result.pending.tile.id,'L100');
   const placement={id:room+'-place',tileId:'L100',...geometry};
   const revealed=await owner.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',placement);
   assert.equal(revealed.type,'EXPLORATION_COMMAND_ACK',revealed.data.reason);
   assert.equal((await owner.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',placement)).data.duplicate,true);
   const blocked=await peer.canonical();
   assert.equal(blocked.tiles[to].id,'L100');
   assert.equal(blocked.tiles[from].id,start);
   assertRecord(blocked,false,false);
   assert.equal(actions(blocked),2);
   assert.deepEqual(blocked.partyQuestItems,items);

   const walk=(name,a,b)=>{
    const [x,y]=b.split(',').map(Number);
    return owner.rpc('HERO_COMMAND',null,{id:room+'-'+name,sourceHash1074:world.C.source.sha256,
     changes:[{hero,to:{x,y}}],enemyMoves1074:[{hero,fromKey:a,toKey:b,forced:false,surcharge:0,entryHpDelta:0,ordinaryPaid1061:true}]});
   };
   const ordinaryBlocked=await walk('before-clear',from,to);
   assert.equal(ordinaryBlocked.type,'HERO_COMMAND_REJECTED',ordinaryBlocked.data.reason);
   assert.match(ordinaryBlocked.data.reason,/relay|approach|blocked/i);
   assert.equal(actions(await peer.canonical()),2);
   const otherOwner=await peer.rpc('MECHANICS_COMMAND',approachOp,{action,from,to});
   assert.equal(otherOwner.type,'MECHANICS_COMMAND_REJECTED');
   const wrongEdge=await owner.rpc('MECHANICS_COMMAND',approachOp,{action,from,to:'0,-2'});
   assert.equal(wrongEdge.type,'MECHANICS_COMMAND_REJECTED');
   assert.equal(actions(await peer.canonical()),2);
   if(action==='clear'){
    const unavailableMap=await owner.rpc('MECHANICS_COMMAND',approachOp,{action:'bypass',from,to});
    assert.equal(unavailableMap.type,'MECHANICS_COMMAND_REJECTED');
    assert.equal(actions(await peer.canonical()),2);
   }

   const control={id:room+'-control',action,from,to};
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await owner.rpc('MECHANICS_COMMAND',approachOp,control);
    assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');
    assert.match(failed.data.reason,/could not be saved/);
    const unchanged=await peer.canonical();
    assertRecord(unchanged,false,false);
    assert.equal(actions(unchanged),2);
    assert.equal(position(unchanged),from);
   }finally{fs.rmdirSync(file+'.tmp');}
   const accepted=await owner.rpc('MECHANICS_COMMAND',approachOp,control);
   assert.equal(accepted.type,'MECHANICS_COMMAND_ACK',accepted.data.reason);
   const bypassed=action==='bypass';
   const applied=await peer.canonical();
   assertRecord(applied,bypassed,!bypassed);
   assert.equal(position(applied),bypassed?to:from);
   assert.equal(actions(applied),1);
   assert.deepEqual(applied.partyQuestItems,items);
   assert.equal((await owner.rpc('MECHANICS_COMMAND',approachOp,control)).data.duplicate,true);
   const second=await owner.rpc('MECHANICS_COMMAND',approachOp,{action,from:bypassed?to:from,to:bypassed?from:to});
   assert.equal(second.type,'MECHANICS_COMMAND_REJECTED');

   if(bypassed){
    const blockedReturn=await walk('blocked-return',to,from);
    assert.equal(blockedReturn.type,'HERO_COMMAND_REJECTED');
   }else{
    const crossed=await walk('after-clear',from,to);
    assert.equal(crossed.type,'HERO_COMMAND_ACK',crossed.data.reason);
    assert.equal(position(await peer.canonical()),to);
    const movePayment=await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'ordinary-paid-move'});
    assert.equal(movePayment.type,'TURN_COMMAND_ACK',movePayment.data.reason);
   }
   const token=await owner.credential(),closed=once(owner.ws,'close');
   owner.ws.close();await closed;
   const restored=await (await joined(players,port,room,hero,token)).canonical();
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   for(const game of [restored,saved]){
    assertRecord(game,bypassed,!bypassed);
    assert.equal(position(game),to);
    assert.deepEqual(game.partyQuestItems,items);
   }
   assert.equal(actions(restored),Number(bypassed));
   assert.equal(actions(saved),actions(restored));
   t.diagnostic(JSON.stringify({scenario:room,source:start,exploreActions:actions(blocked),control:action,
    controlActions:actions(applied),rejoinedActions:actions(restored),position:position(restored),
    route:receipt(restored),partyQuestItems:restored.partyQuestItems}));
  }
 }finally{
  for(const {ws} of players)if(ws.readyState===WebSocket.OPEN)ws.close();
  await stop(child);
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
