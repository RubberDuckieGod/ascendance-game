'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');
const card=uid=>({id:'H001-003',name:'Defensive Slash',uid,category:'Attack',speed:'Action',cost:1});
function fixture(){
 const enemy=()=>({name:'Goblin Raider',enemyId:'E001',hp:6,maxHp:6,armor:2,conditions:['Protected']});
 return {partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',round:1,phase:'Hero Phase',hero:{x:0,y:0},armorBuff:2,
  hp:14,maxHp:14,actions:3,lyra:{x:0,y:0,hp:8,maxHp:8,actions:3},
  heroDeck:[],heroHand:[card('real-slash'),card('second-slash')],heroDiscard:[],lyraDeck:[],lyraHand:[],lyraDiscard:[],
  equipped:{Aldric:{Weapon:'EQ003',Accessory:[]},Lyra:{Accessory:[]}},inventory:{Aldric:[],Lyra:[]},
  partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{},encDeck:[],searchDeck:[],pool:[],
  tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:1},visited:true,enc:false,enemies:[enemy()]},
   '1,0':{id:'L001',name:'Forest Path',edges:{W:1},visited:true,enc:false,enemies:[enemy()]}},
  roomAuthority3300:{version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',seq:1,activationSeq:1,
   started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1},passed:{Aldric:false,Lyra:false},actions:{Aldric:3,Lyra:3}},
  campaign:{instanceId32537:'auth-slash',currentQuest:'Q003',activeEvent:'WE001',day:1,history:[],questStatus:{Q003:'Available'}}};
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

test('Room Defensive Slash atomically pays one held card and Action even at zero damage, rejects illegal and replayed receipts, and survives rejoin',{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-defensive-slash-')),room='SLASH-ROOM';
 const file=path.join(dir,room+'.json'),players=[];
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 fs.writeFileSync(file,JSON.stringify({state:{game:fixture(),adventureStarted32723:true}}));
 host=await launch(port,dir);
 const a=await connect(port,room,'Aldric'),b=await connect(port,room,'Lyra');players.push(a,b);
 const before=await a.game(),here=before.tiles['0,0'].enemies[0],adjacent=before.tiles['1,0'].enemies[0];
 const play=(socket,id,target,uid='real-slash',attackerId='Aldric')=>socket.rpc('COMBAT_COMMAND',null,{id,sourceHash1074:W.C.source.sha256,
  changes:[],enemyEvents1074:[{enemyId:target.roomEnemyId3301,incoming:1,afterDamage:0,beforeState:target.enemyState1074||{},
   attack:{eventId:id,attackerId,attackerKind:'hero',isAttack:true,melee:true,equipmentCard1061:'H001-003',defensiveSlash1061:{cardUid:uid}}}]});
 const check=async(point,amount,held,discard)=>{
  const g=await point.game(),en=g.tiles['0,0'].enemies[0];
  assert.equal(en.hp,6);
  assert.equal(S.has(en,'Protected'),amount===0);
  assert.equal(g.actions,3-amount);
  assert.equal(S.defensiveSlashArmor1061(g,'Aldric'),amount);
  assert.equal(g.armorBuff,2);
  assert.deepEqual(g.heroHand.map(c=>c.uid),held);assert.deepEqual(g.heroDiscard.map(c=>c.uid),discard);
 };
 refused(await play(b,'peer-attack',here),'COMBAT_COMMAND');
 refused(await play(a,'adjacent-attack',adjacent),'COMBAT_COMMAND');
 refused(await play(a,'missing-card',here,'fake-slash'),'COMBAT_COMMAND');
 await check(a,0,['real-slash','second-slash'],[]);
 fs.mkdirSync(file+'.tmp');
 const failed=await play(a,'physical-attack',here);
 assert.match(refused(failed,'COMBAT_COMMAND'),/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 await check(b,0,['real-slash','second-slash'],[]);
 accepted(await play(a,'physical-attack',here),'COMBAT_COMMAND');
 await check(b,1,['second-slash'],['real-slash']);
 const mirrored=await b.wait(0,packet=>packet.type==='COMBAT_STATE'&&packet.data.defensiveSlash1061?.attacks.length===1);
 assert.equal(mirrored.data.tiles['0,0'][0].hp,6);
 assert.equal(S.has(mirrored.data.tiles['0,0'][0],'Protected'),false);
 const snapshot=await b.wait(0,packet=>packet.type==='STATE'&&packet.data.game.defensiveSlash1061?.attacks.length===1);
 assert.equal(S.has(snapshot.data.game.tiles['0,0'].enemies[0],'Protected'),false);
 assert.deepEqual(snapshot.data.game.heroDiscard.map(c=>c.uid),['real-slash']);
 const replay=await play(a,'physical-attack',here);assert.equal(replay.data.duplicate,true);
 refused(await play(a,'new-replay',here),'COMBAT_COMMAND');
 await check(a,1,['second-slash'],['real-slash']);
 const bothClosed=players.map(c=>once(c.ws,'close'));
 players.forEach(c=>c.ws.terminate());await Promise.all(bothClosed);
 await stop(host);host=await launch(port,dir);
 const rejoin=await connect(port,room,'Aldric',a.token);players.push(rejoin);
 await check(rejoin,1,['second-slash'],['real-slash']);
});

test('Room Pommel Strike needs an exact paid local Attack and applies durable Stunned only after real damage',{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-pommel-strike-')),room='POMMEL-ROOM';
 const file=path.join(dir,room+'.json'),players=[];
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture();
 for(const c of setup.heroHand){c.id='H001-004';c.name='Pommel Strike';c.uid=c.uid.replace('slash','pommel')}
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const a=await connect(port,room,'Aldric'),b=await connect(port,room,'Lyra');players.push(a,b);
 const initial=await a.game(),target=initial.tiles['0,0'].enemies[0],adjacent=initial.tiles['1,0'].enemies[0];
 const play=(socket,id,enemy,{uid='real-pommel',incoming=1,afterDamage=0,changes=[]}={})=>
  socket.rpc('COMBAT_COMMAND',null,{id,sourceHash1074:W.C.source.sha256,changes,enemyEvents1074:[{
   enemyId:enemy.roomEnemyId3301,incoming,afterDamage,beforeState:enemy.enemyState1074||{},
   attack:{eventId:id,attackerId:'Aldric',attackerKind:'hero',isAttack:true,melee:true,equipmentCard1061:'H001-004',pommelStrike1061:{cardUid:uid}}}]});
 refused(await play(b,'peer-pommel',target),'COMBAT_COMMAND');
 refused(await play(a,'adjacent-pommel',adjacent),'COMBAT_COMMAND');
 refused(await play(a,'unheld-pommel',target,{uid:'not-held'}),'COMBAT_COMMAND');
 assert.match(refused(await play(a,'raw-stun',target,{changes:[{enemyId:target.roomEnemyId3301,addConditions:['Stunned']}]}),
  'COMBAT_COMMAND'),/must come from the verified Attack/);
 const still=await b.game();assert.equal(still.actions,3);assert.equal(still.heroDiscard.length,0);
 accepted(await play(a,'protected-pommel',target),'COMBAT_COMMAND');
 const prevented=await b.game(),first=prevented.tiles['0,0'].enemies[0];
 assert.equal(first.hp,6);assert.deepEqual(first.conditions,[]);
 assert.equal(prevented.actions,2);assert.deepEqual(prevented.heroDiscard.map(c=>c.uid),['real-pommel']);
 accepted(await play(a,'genuine-pommel',first,{uid:'second-pommel',incoming:2,afterDamage:2}),'COMBAT_COMMAND');
 const positive=await b.game(),stunned=positive.tiles['0,0'].enemies[0];
 assert.equal(stunned.hp,4);assert.equal(S.has(stunned,'Stunned'),true);
 assert.equal(stunned.statusDurations33628.Stunned.duration,'Until the end of its next activation.');
 assert.equal(positive.actions,1);assert.deepEqual(positive.heroDiscard.map(c=>c.uid),['real-pommel','second-pommel']);
 assert.equal(S.defensiveSlashArmor1061(positive,'Aldric'),0);assert.equal(positive.armorBuff,2);
 const duplicate=await play(a,'genuine-pommel',first,{uid:'second-pommel',incoming:2,afterDamage:2});
 assert.equal(duplicate.data.duplicate,true);assert.equal((await b.game()).tiles['0,0'].enemies[0].hp,4);
 const off=once(b.ws,'close');b.ws.terminate();await off;
 const peer=await connect(port,room,'Lyra',b.token);players.push(peer);
 assert.deepEqual((await peer.game()).tiles['0,0'].enemies[0].statusDurations33628.Stunned,stunned.statusDurations33628.Stunned);
});
