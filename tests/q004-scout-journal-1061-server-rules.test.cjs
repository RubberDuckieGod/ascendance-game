'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const W=require('../public/enemy-world-v1074.js');
const Q=require('../public/q004-scout-journal-1061.js');
const edges={N:1,E:1,S:1,W:1};
function fixture(){
 const forest=(id,name)=>({id,name,terrain:'Forest',can:['Village','Forest'],edges,searchLimit:1,enemies:[],enc:false});
 return {partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',round:1,phase:'Hero Phase',hero:{x:0,y:0},
  hp:14,maxHp:14,actions:3,lyra:{x:0,y:0,hp:8,maxHp:8,actions:3},
  heroDeck:[],heroHand:[],heroDiscard:[],lyraDeck:[],lyraHand:[],lyraDiscard:[],
  xp:{Aldric:0,Lyra:0},levels:{Aldric:1,Lyra:1},equipped:{Aldric:{Weapon:'EQ008',Accessory:[]},Lyra:{Accessory:[]}},
  gold:20,inventory:{Aldric:[],Lyra:[]},partyQuestItems:[],lootDeck:['LT031'],lootDiscard:[],equipmentDecks:{},encDeck:[],searchDeck:[],
  tiles:{'0,0':{id:'L000',name:'Stonebrook',terrain:'Village',can:['Forest'],edges,visited:true,enc:false,enemies:[]}},
  pool:[forest('L019','Goblin War Camp'),forest('L002','Deep Forest'),forest('L006','Village Lookout'),forest('L007','Forest Stream')],
  campaign:{instanceId32537:'authentic-q004-journal',currentQuest:'Q004',activeEvent:'WE002',day:1,history:[],questStatus:{Q004:'Available'}}};
}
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
 return {ws,token:credentials.data.token,send,wait,
  async rpc(type,op,params={}){
   const id=params.id??`${hero}-journal-${++sequence}`,from=send(type,{hero,round:1,op,...params,id});
   return wait(from,packet=>packet.data?.id===id&&/_(ACK|REJECTED)$/.test(packet.type));
  },
  async game(){return (await wait(send('REQUEST_STATE',{}),packet=>packet.type==='ROOM_STATE')).data.game}};
}
function accepted(reply,name){assert.equal(reply.type,name+'_ACK',reply.data?.reason);return reply.data.result}
function refused(reply,name){assert.equal(reply.type,name+'_REJECTED');return reply.data.reason}
const explore=(actor,op,params)=>actor.rpc('EXPLORATION_COMMAND',op,params);
const draw=(actor,id)=>explore(actor,'EXPLORE_DRAW',{validTileIds:[id]});
const place=(actor,id,x,y,op='EXPLORE_PLACE')=>explore(actor,op,{tileId:id,x,y,edges});
const turn=(actor,op,params)=>actor.rpc('TURN_COMMAND',op,params);

test('A room controls the real opening Scout and the one physical Journal, then unlocks War Camp after the third Forest',{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-lt121-room-')),room='JOURNAL-ROOM';
 const file=path.join(dir,room+'.json'),players=[];
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 fs.writeFileSync(file,JSON.stringify({state:{game:fixture(),adventureStarted32723:true}}));
 host=await launch(port,dir);
 const a=await connect(port,room,'Aldric'),b=await connect(port,room,'Lyra');players.push(a,b);
 accepted(await turn(a,'CLAIM_TURN'),'TURN_COMMAND');
 assert.equal((await a.game()).pool.some(tile=>tile.id==='L019'),false);
 refused(await draw(a,'L019'),'EXPLORATION_COMMAND');
 refused(await place(a,'L019',-1,0,'EXPLORE_DIRECT_PLACE'),'EXPLORATION_COMMAND');
 accepted(await draw(a,'L002'),'EXPLORATION_COMMAND');
 accepted(await place(a,'L002',1,0),'EXPLORATION_COMMAND');
 const early=await b.game(),scouts=early.tiles['1,0'].enemies.filter(en=>Q.isOpeningScout(early,en));
 assert.equal(scouts.length,2);assert.equal(early.campaign.genericQuest.counters.trails,1);
 const target=scouts[0],enemyId=target.roomEnemyId3301;
 assert.match(refused(await a.rpc('COMBAT_COMMAND',null,{changes:[{enemyId,hpDelta:-99,remove:true}]}),'COMBAT_COMMAND'),/damage needs its current rules receipt/);
 assert.deepEqual((await b.game()).partyQuestItems,[]);
 accepted(await turn(a,'ADJUST_ACTIONS',{delta:-1}),'TURN_COMMAND');
 accepted(await a.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:1,y:0}}]}),'HERO_COMMAND');
 accepted(await turn(a,'ADJUST_ACTIONS',{delta:-1,combatPending33621:true}),'TURN_COMMAND');
 const lethal={id:'genuine-opening-scout-defeat',sourceHash1074:W.C.source.sha256,
  changes:[{enemyId,hpDelta:-target.hp,remove:true}],enemyEvents1074:[{enemyId,incoming:target.hp,
   afterDamage:target.hp,beforeState:target.enemyState1074||{},
   attack:{eventId:'opening-scout-hit',attackerId:'Aldric',attackerKind:'hero',isAttack:true,melee:true}}]};
 accepted(await a.rpc('COMBAT_COMMAND',null,lethal),'COMBAT_COMMAND');
 assert.deepEqual((await b.game()).partyQuestItems,['LT121']);
 assert.equal((await a.game()).campaign[Q.recordField].enemyUid,enemyId);
 const replay=await a.rpc('COMBAT_COMMAND',null,lethal);
 assert.ok(replay.type==='COMBAT_COMMAND_REJECTED'||replay.data.duplicate);
 accepted(await turn(b,'CLAIM_TURN'),'TURN_COMMAND');
 accepted(await draw(b,'L006'),'EXPLORATION_COMMAND');
 accepted(await place(b,'L006',0,1),'EXPLORATION_COMMAND');
 const second=await b.game();
 assert.equal(second.campaign.genericQuest.counters.trails,2);
 assert.deepEqual(second.partyQuestItems,['LT121']);refused(await draw(b,'L019'),'EXPLORATION_COMMAND');
 accepted(await draw(b,'L007'),'EXPLORATION_COMMAND');
 accepted(await place(b,'L007',0,-1),'EXPLORATION_COMMAND');
 const third=await b.game();
 assert.equal(third.campaign.genericQuest.counters.trails,3);
 const order=third.pool.map(tile=>tile.id);
 assert.deepEqual(order.filter(id=>id==='L019'),['L019']);assert.ok(order.indexOf('L019')<3);
 accepted(await draw(b,'L019'),'EXPLORATION_COMMAND');
 accepted(await place(b,'L019',-1,0),'EXPLORATION_COMMAND');
 const atCamp=await a.game();
 assert.deepEqual(atCamp.tiles['-1,0'].enemies.map(en=>en.enemyId||en.workbookId),['E010','E013','E001','E001','E002']);
 assert.deepEqual(atCamp.partyQuestItems,['LT121']);assert.deepEqual(atCamp.lootDeck,['LT031']);
 const bothClosed=players.map(c=>once(c.ws,'close'));
 players.forEach(c=>c.ws.terminate());await Promise.all(bothClosed);
 await stop(host);host=await launch(port,dir);
 const rejoin=await connect(port,room,'Aldric',a.token);players.push(rejoin);
 const durable=await rejoin.game();
 assert.deepEqual(durable.partyQuestItems,['LT121']);
 assert.deepEqual(durable.campaign[Q.recordField],atCamp.campaign[Q.recordField]);
 assert.equal(durable.campaign.genericQuest.counters.trails,3);
});
