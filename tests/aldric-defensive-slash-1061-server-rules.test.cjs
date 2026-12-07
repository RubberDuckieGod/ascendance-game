'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const W=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');
const Driving=require('../public/aldric-driving-assault-1061.js');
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

for(const scenario of ['an accepted Attack','a prevented Attack','Mira’s entry Reaction'])
test(`Authenticated Driving Assault stages the paid Move and resolves ${scenario}`,{timeout:22000},async t=>{
 const protectedHit=scenario==='a prevented Attack',countermeasure=scenario==='Mira’s entry Reaction';
 const peer=countermeasure?'Mira':'Lyra',reaction=require('../public/automatic-countermeasure-1061.js');
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-driving-assault-')),room='DRIVING-ROOM';
 const file=path.join(dir,room+'.json'),players=[];
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture();
 setup.heroHand=[{...card('physical-driving'),id:'H001-005',name:'Driving Assault',cost:2}];
 setup.tiles['0,0'].enemies=[];setup.tiles['1,0'].edges.E=1;
 if(!protectedHit)setup.tiles['1,0'].enemies[0].conditions=[];
 setup.tiles['2,0']={id:'L003',name:'Woodland Clearing',edges:{W:1},visited:true,enc:false,enemies:[]};
 setup.actions=setup.roomAuthority3300.actions.Aldric=2;
 const reactionCard={id:reaction.cardId,uid:'driving-entrant-reaction',name:'Automatic Countermeasure',cost:0,speed:'Reaction'};
 if(countermeasure){
  setup.partyHeroes=['Aldric','Mira'];setup.tiles['1,0'].enemies[0].hp=4;
  setup.heroRuntimeStates={Mira:{x:2,y:0,hp:9,maxHp:9,actions:0,conditions:[],hand:[reactionCard],deck:[],discard:[]}};
  setup.roomAuthority3300.actions={Aldric:2,Mira:0};
 }
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const a=await connect(port,room,'Aldric'),b=await connect(port,room,peer);players.push(a,b);
 const move=(socket,tileKey,id)=>socket.rpc('MECHANICS_COMMAND','DRIVING_ASSAULT_MOVE_1061',{id,cardUid:'physical-driving',tileKey});
 refused(await move(b,'1,0','other-hero-move'),'MECHANICS_COMMAND');
 refused(await move(a,'2,0','distant-move'),'MECHANICS_COMMAND');
 fs.mkdirSync(file+'.tmp');
 assert.match(refused(await move(a,'1,0','move-card'),'MECHANICS_COMMAND'),/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 const original=await a.game();assert.equal(original.actions,2);assert.equal(original.heroHand.length,1);
 accepted(await move(a,'1,0','move-card'),'MECHANICS_COMMAND');
 const arrived=await b.game(),enemy=arrived.tiles['1,0'].enemies[0];
 assert.equal(arrived.actions,0);assert.deepEqual(arrived.hero,{x:1,y:0});
 assert.equal(arrived.heroHand.length,0);assert.deepEqual(arrived.heroDiscard.map(card=>card.uid),['physical-driving']);
 assert.equal(Driving.current(arrived).stage,'attack');
 refused(await a.rpc('TURN_COMMAND','PASS'),'TURN_COMMAND');
 const closed=once(a.ws,'close');a.ws.terminate();await closed;
 const rejoin=await connect(port,room,'Aldric',a.token);players.push(rejoin);
 assert.equal(Driving.current(await rejoin.game()).id,'move-card');
 const event={enemyId:enemy.roomEnemyId3301,incoming:protectedHit?1:2,afterDamage:protectedHit?0:2,beforeState:enemy.enemyState1074||{},
  attack:{eventId:'driving-hit',attackerId:'Aldric',attackerKind:'hero',isAttack:true,melee:true,equipmentCard1061:'H001-005',drivingAssault1061:{moveId:'move-card'}}};
 const command={id:'driving-hit',sourceHash1074:W.C.source.sha256,changes:[],enemyEvents1074:[event]};
 const bogus={...command,id:'fake-hit',enemyEvents1074:[{...event,attack:{...event.attack,drivingAssault1061:{moveId:'not-authorized'}}}]};
 refused(await rejoin.rpc('COMBAT_COMMAND',null,bogus),'COMBAT_COMMAND');
 accepted(await rejoin.rpc('COMBAT_COMMAND',null,command),'COMBAT_COMMAND');
 const attacked=await b.game();assert.equal(attacked.tiles['1,0'].enemies[0].hp,protectedHit?6:countermeasure?2:4);
 assert.equal(attacked.actions,0);
 const choice=(socket,tileKey,id)=>socket.rpc('MECHANICS_COMMAND','DRIVING_ASSAULT_CHOICE_1061',{moveId:'move-card',tileKey,id});
 if(protectedHit){
  assert.equal(Driving.receipt(attacked).stage,'finished');
  refused(await choice(rejoin,'2,0'),'MECHANICS_COMMAND');
 }else{
  assert.equal(Driving.current(attacked).stage,'enemyMove');
  const active=(await rejoin.wait(rejoin.send('REQUEST_TURN_STATE',{}),packet=>packet.type==='TURN_STATE')).data;
  assert.equal(active.turnHero,'Aldric',JSON.stringify(active));
  refused(await choice(b,'2,0'),'MECHANICS_COMMAND');
  refused(await choice(rejoin,'3,0'),'MECHANICS_COMMAND');
  const result=accepted(await choice(rejoin,'2,0','enemy-entry'),'MECHANICS_COMMAND');
  const finish=await b.game();assert.equal(finish.tiles['2,0'].enemies[0].hp,countermeasure?2:4);assert.deepEqual(finish.hero,{x:1,y:0});
  assert.equal(Driving.receipt(finish).stage,'finished');
  if(countermeasure){
   assert.equal(result.countermeasurePending,true);
   const pending=reaction.pendingForced(finish);
   assert.equal(pending.enemyId,enemy.roomEnemyId3301);assert.equal(pending.cardUid,reactionCard.uid);
   assert.equal(pending.entryId,'enemy-entry');assert.equal(finish.roomAuthority3300.turnHero,'Aldric');
   assert.equal((await choice(rejoin,'2,0','enemy-entry')).data.duplicate,true);
   assert.match(refused(await rejoin.rpc('TURN_COMMAND','PASS'),'TURN_COMMAND'),/Mira must answer/);
   const answer=(socket)=>socket.rpc('MECHANICS_COMMAND',reaction.forcedChoice,{id:'driving-answer',entryId:pending.entryId,accept:true});
   refused(await answer(rejoin),'MECHANICS_COMMAND');
   const response=accepted(await answer(b),'MECHANICS_COMMAND');
   assert.equal(response.countermeasure.damage,2);assert.equal(response.countermeasure.hpAfter,0);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   assert.deepEqual(saved.tiles['2,0'].enemies,[]);assert.equal(saved.heroRuntimeStates.Mira.actions,0);
   assert.deepEqual(saved.heroRuntimeStates.Mira.discard,[reactionCard]);
  }
  refused(await choice(rejoin,'0,0'),'MECHANICS_COMMAND');
 }
});

test('Room Throwing Knife pays its single copy only against a visible open connected Enemy', {timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-paid-throwing-knife-')),room='THROWING-KNIFE';
 const file=path.join(dir,room+'.json'),players=[],uid='one-physical-throwing-knife';
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture(),id='H002-006',name='Throwing Knife';
 setup.lyraHand=[{id,name,uid,category:'Attack',speed:'Action',cost:1}];
 setup.activeHero='Lyra';setup.roomAuthority3300.turnHero='Lyra';setup.roomAuthority3300.started={Aldric:false,Lyra:true};
 setup.roomAuthority3300.startSeqByHero={Lyra:1};Object.assign(setup.lyra,{stealth:true,conditions:['Hidden','Stealth']});
 const target=setup.tiles['1,0'].enemies[0];Object.assign(target,{conditions:['Exposed'],activatedRound:1});
 setup.tiles['0,0'].edges.N=1;
 setup.tiles['1,0'].edges.E=1;
 setup.tiles['0,-1']={...setup.tiles['1,0'],name:'Sealed Grove',edges:{S:1},sealed:true,enemies:[{...target,name:'Sealed Raider'}]};
 setup.tiles['2,0']={...setup.tiles['1,0'],name:'Far Path',edges:{W:1},enemies:[{...target,name:'Far Raider'}]};
 setup.tiles['1,0'].enemies.push({...target,name:'Hidden Raider',conditions:['Hidden']});
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const owner=await connect(port,room,'Lyra'),peer=await connect(port,room,'Aldric');players.push(owner,peer);
 const game=await owner.game(),enemy=game.tiles['1,0'].enemies[0];
 const play=(socket,key,selected=enemy,cardUid=uid,ranged=true)=>socket.rpc('COMBAT_COMMAND',null,{
  id:key,sourceHash1074:W.C.source.sha256,changes:[],enemyEvents1074:[{enemyId:selected.roomEnemyId3301,incoming:3,afterDamage:3,
   beforeState:selected.enemyState1074||{},attack:{eventId:key,attackerId:'Lyra',attackerKind:'hero',isAttack:true,ranged,melee:!ranged,
    equipmentCard1061:id,throwingKnifeCard1061:{cardUid,selectedEnemyId:selected.roomEnemyId3301}}}],
 });
 const read=g=>({actions:g.lyra.actions,held:g.lyraHand.map(card=>card.uid),discard:g.lyraDiscard.map(card=>card.uid),
  concealed:S.isConcealed(g.lyra),hp:g.tiles['1,0'].enemies[0].hp,exposed:S.has(g.tiles['1,0'].enemies[0],'Exposed')});
 const before=read(game);
 refused(await play(peer,'wrong-owner'),'COMBAT_COMMAND');
 refused(await play(owner,'wrong-copy',enemy,'unknown-card'),'COMBAT_COMMAND');
 refused(await play(owner,'wrong-kind',enemy,uid,false),'COMBAT_COMMAND');
 for(const [key,index] of [['0,0',0],['2,0',0],['0,-1',0],['1,0',1]])
  refused(await play(owner,`illegal-${key}-${index}`,game.tiles[key].enemies[index]),'COMBAT_COMMAND');
 assert.deepEqual(read(await peer.game()),before);
 accepted(await play(owner,'valid-hit'),'COMBAT_COMMAND');
 const expected={actions:2,held:[],discard:[uid],concealed:false,hp:3,exposed:false};
 assert.deepEqual(read(await peer.game()),expected);
 assert.equal((await play(owner,'valid-hit')).data.duplicate,true);
 refused(await play(owner,'fresh-replay'),'COMBAT_COMMAND');
 const gone=once(peer.ws,'close');peer.ws.terminate();await gone;
 const returning=await connect(port,room,'Aldric',peer.token);players.push(returning);
 assert.deepEqual(read(await returning.game()),expected);
});

test('Room Hit and Run keeps the final-Action movement choice for the paid card owner after rejoin',{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-hit-and-run-')),room='HIT-AND-RUN';
 const file=path.join(dir,room+'.json'),players=[],id='H002-016',uid='physical-hit-and-run';
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture();setup.activeHero='Lyra';setup.roomAuthority3300.turnHero='Lyra';
 setup.roomAuthority3300.started={Aldric:false,Lyra:true};setup.roomAuthority3300.startSeqByHero={Lyra:1};
 setup.roomAuthority3300.actions.Lyra=1;Object.assign(setup.lyra,{actions:1,stealth:true,conditions:['Stealth','Hidden']});
 setup.lyraHand=[{id,uid,name:'Hit and Run',speed:'Action',category:'Movement',cost:1}];
 const origin=setup.tiles['0,0'];Object.assign(origin.enemies[0],{hp:1,armor:99,conditions:[],activatedRound:1});
 origin.enemies.push({...origin.enemies[0],name:'Other local Raider',hp:5});
 const dest=setup.tiles['1,0'];dest.edges.E=1;dest.enemies=[];
 setup.tiles['2,0']={...dest,edges:{W:1},name:'Beyond the first connection'};
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const owner=await connect(port,room,'Lyra'),peer=await connect(port,room,'Aldric');players.push(owner,peer);
 const before=await owner.game(),target=before.tiles['0,0'].enemies[0];
 const play=(socket,key,cardUid=uid)=>socket.rpc('COMBAT_COMMAND',null,{id:key,sourceHash1074:W.C.source.sha256,changes:[],
  enemyEvents1074:[{enemyId:target.roomEnemyId3301,incoming:1,afterDamage:1,beforeState:target.enemyState1074||{},
   attack:{eventId:key,attackerId:'Lyra',attackerKind:'hero',isAttack:true,melee:true,equipmentCard1061:id,
    hitAndRunCard1061:{cardUid,selectedEnemyId:target.roomEnemyId3301}}}]});
 refused(await play(peer,'unowned'),'COMBAT_COMMAND');refused(await play(owner,'unheld','bad-copy'),'COMBAT_COMMAND');
 accepted(await play(owner,'paid-attack'),'COMBAT_COMMAND');
 const waiting=await peer.game(),choice=waiting.healingPassiveChoices33627?.Lyra?.[0];
 assert.equal(choice?.type,'hitAndRunMove');assert.equal(waiting.lyra.stealth,true);assert.equal(S.has(waiting.lyra,'Hidden'),false);
 assert.equal(waiting.lyra.actions,0);assert.equal(waiting.lyra.x,0);
 assert.deepEqual(waiting.lyraDiscard.map(c=>c.uid),[uid]);assert.deepEqual(waiting.lyraHand,[]);
 assert.equal(waiting.tiles['0,0'].enemies.filter(enemy=>enemy.hp>0).length,1);
 const move=(socket,key,tileKey)=>socket.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{id:key,choiceId:choice.id,tileKey});
 refused(await move(peer,'peer-destination','1,0'),'MECHANICS_COMMAND');
 refused(await move(owner,'two-away','2,0'),'MECHANICS_COMMAND');
 refused(await owner.rpc('TURN_COMMAND','PASS',{heldActions:0}),'TURN_COMMAND');
 const closed=once(owner.ws,'close');owner.ws.terminate();await closed;
 const resumed=await connect(port,room,'Lyra',owner.token);players.push(resumed);
 assert.equal((await resumed.game()).healingPassiveChoices33627.Lyra[0].id,choice.id);
 assert.equal((await resumed.game()).roomAuthority3300.turnHero,'Lyra');
 const result=accepted(await move(resumed,'accepted-destination','1,0'),'MECHANICS_COMMAND');
 assert.equal(result.cost,0);
 const final=await peer.game();assert.equal(final.lyra.x,1);assert.equal(final.lyra.stealth,true);assert.equal(final.lyra.actions,0);
 assert.deepEqual(final.lyraDiscard.map(c=>c.uid),[uid]);assert.deepEqual(final.healingPassiveChoices33627.Lyra,[]);
 refused(await move(resumed,'fresh-second-move','2,0'),'MECHANICS_COMMAND');
});

for(const [id,name,claim,regains] of [
 ['H002-005','Shadow Ambush','shadowAmbushCard1061',false],
 ['H002-020','Death from the Shadows','deathFromShadowsCard1061',true],
])for(const scenario of ['Hidden only','Protected','lethal'])test(`Room ${name} settles its exact Stealth Attack and ${scenario} branch`,{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-lyra-stealth-strike-')),room='STEALTH-STRIKE';
 const file=path.join(dir,room+'.json'),players=[],uid='one-physical-stealth-card';
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture(),lethal=scenario==='lethal',protectedHit=scenario==='Protected',hiddenOnly=scenario==='Hidden only';
 setup.activeHero='Lyra';setup.roomAuthority3300.turnHero='Lyra';setup.roomAuthority3300.started={Aldric:false,Lyra:true};
 setup.roomAuthority3300.startSeqByHero={Lyra:1};setup.roomAuthority3300.actions.Lyra=2;
 Object.assign(setup.lyra,{actions:2,stealth:!hiddenOnly&&regains,conditions:hiddenOnly?['Hidden']:regains?[]:['Stealth']});
 setup.lyraHand=[{id,name,uid,speed:'Action',category:regains?'Signature':'Attack',cost:2}];
 setup.lyraDeck=[{id:'H002-001',name:'Quick Strike',uid:'expected-top-card'}];
 const enemy=setup.tiles['0,0'].enemies[0];
 Object.assign(enemy,{hp:lethal?1:5,armor:99,conditions:protectedHit?['Protected']:[],activatedRound:1});
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const owner=await connect(port,room,'Lyra'),peer=await connect(port,room,'Aldric');players.push(owner,peer);
 const initial=await owner.game(),target=initial.tiles['0,0'].enemies[0],remote=initial.tiles['1,0'].enemies[0];
 const read=g=>({actions:g.lyra.actions,stealth:!!g.lyra.stealth||S.has(g.lyra,'Stealth'),hidden:S.has(g.lyra,'Hidden'),
  held:g.lyraHand.map(card=>card.uid),discard:g.lyraDiscard.map(card=>card.uid),
  hp:g.tiles['0,0'].enemies[0]?.hp||0,choice:g.healingPassiveChoices33627?.Lyra?.[0]?.id||null});
 const start=read(initial);
 const play=(socket,key,actual=target,cardUid=uid)=>socket.rpc('COMBAT_COMMAND',null,{id:key,sourceHash1074:W.C.source.sha256,
  changes:[],enemyEvents1074:[{enemyId:actual.roomEnemyId3301,incoming:1,afterDamage:protectedHit?0:1,beforeState:actual.enemyState1074||{},
   attack:{eventId:key,attackerId:'Lyra',attackerKind:'hero',isAttack:true,melee:true,equipmentCard1061:id,
    [claim]:{cardUid,selectedEnemyId:actual.roomEnemyId3301}}}]});
 refused(await play(peer,'foreign-owner'),'COMBAT_COMMAND');
 refused(await play(owner,'missing-copy',target,'unknown-copy'),'COMBAT_COMMAND');
 refused(await play(owner,'remote-target',remote),'COMBAT_COMMAND');
 if(hiddenOnly){
  refused(await play(owner,'hidden-is-not-stealth'),'COMBAT_COMMAND');
  assert.deepEqual(read(await peer.game()),start);return;
 }
 accepted(await play(owner,'paid-stealth-attack'),'COMBAT_COMMAND');
 const after=read(await peer.game());
 assert.deepEqual(after,{actions:0,stealth:lethal&&regains,hidden:false,held:lethal?['expected-top-card']:[],
  discard:[uid],hp:lethal?0:5,choice:lethal?after.choice:null});
 assert.equal(!!after.choice,lethal);
 if(!lethal)return;
 const peerLeft=once(owner.ws,'close');owner.ws.terminate();await peerLeft;
 const resumed=await connect(port,room,'Lyra',owner.token);players.push(resumed);
 assert.deepEqual(read(await resumed.game()),after);
 const movement=accepted(await resumed.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{choiceId:after.choice,tileKey:'1,0'}),'MECHANICS_COMMAND');
 assert.equal(movement.cost,0);
 const final=await peer.game();assert.equal(final.lyra.x,1);assert.equal(final.lyra.actions,0);assert.equal(read(final).stealth,regains);
 assert.deepEqual(read(final).discard,[uid]);assert.equal(read(final).choice,null);
 refused(await resumed.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{choiceId:after.choice,tileKey:'1,0'}),'MECHANICS_COMMAND');
});

for(const [hero,id,name,prefix,mode] of [
 ['Aldric','H001-015','Tactical Advance','hero','armor'],
 ['Lyra','H002-015','Shadowstep','lyra','stealth'],
])test(`Room ${name} stages the paid Move then saves its owner’s choice once across rejoin`,{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-paid-card-move-')),room='MOVE-CARD-ROOM';
 const file=path.join(dir,room+'.json'),players=[],peer=hero==='Aldric'?'Lyra':'Aldric';
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture(),uid='real-'+id;
 setup.activeHero=hero;setup.roomAuthority3300.turnHero=hero;
 setup.roomAuthority3300.started={[hero]:true,[peer]:false};setup.roomAuthority3300.startSeqByHero={[hero]:1};
 setup[prefix+'Hand']=[{id,name,uid,category:'Movement',speed:'Action',cost:1}];
 setup[prefix+'Deck']=[{id:hero==='Aldric'?'H001-001':'H002-001',uid:'deck-draw'}];
 setup.tiles['0,0'].enemies=[];setup.tiles['1,0'].enemies=[];
 setup.tiles['0,0'].edges.S=1;setup.tiles['0,1']={...setup.tiles['1,0'],id:'L004',edges:{N:1},revealed:false};
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const a=await connect(port,room,hero),b=await connect(port,room,peer);players.push(a,b);
 const play=(socket,command,args={})=>socket.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{id:command,cardId:id,cardUid:uid,tileKey:'1,0',...args});
 const choose=(socket,command,choiceId,extra={})=>socket.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{id:command,choiceId,mode,...extra});
 const read=g=>({x:S.position(g,hero).x,actions:S.body(g,hero).actions,hand:g[prefix+'Hand'].map(c=>c.uid),
  discard:g[prefix+'Discard'].map(c=>c.uid),choice:g.healingPassiveChoices33627?.[hero]?.[0]?.id||null,
  armor:S.tacticalAdvanceArmor1061(g,'Aldric'),stealth:S.has(g.lyra,'Stealth')});
 const initial=read(await a.game());assert.deepEqual(initial,{x:0,actions:3,hand:[uid],discard:[],choice:null,armor:0,stealth:false});
 refused(await play(b,'borrowed',{hero}),'MECHANICS_COMMAND');
 refused(await play(a,'hidden',{tileKey:'0,1'}),'MECHANICS_COMMAND');
 refused(await play(a,'fake',{cardUid:'other-copy'}),'MECHANICS_COMMAND');
 refused(await play(a,'malformed-card',{cardId:{toString:null}}),'MECHANICS_COMMAND');
 fs.mkdirSync(file+'.tmp');
 assert.match(refused(await play(a,'physical-move'),'MECHANICS_COMMAND'),/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 assert.deepEqual(read(await b.game()),initial);
 accepted(await play(a,'physical-move'),'MECHANICS_COMMAND');
 const pending=read(await b.game());
 assert.deepEqual(pending,{...initial,x:1,actions:2,hand:[],choice:pending.choice});
 assert.equal(typeof pending.choice,'string');assert.equal((await play(a,'physical-move')).data.duplicate,true);
 refused(await choose(b,'foreign-choice',pending.choice,{hero}),'MECHANICS_COMMAND');
 refused(await choose(a,'invalid-choice',pending.choice,{mode:'both'}),'MECHANICS_COMMAND');
 refused(await a.rpc('TURN_COMMAND','PASS',{heldActions:2}),'TURN_COMMAND');
 const disconnected=players.map(c=>once(c.ws,'close'));
 players.forEach(c=>c.ws.terminate());await Promise.all(disconnected);
 await stop(host);host=await launch(port,dir);
 const returning=await connect(port,room,hero,a.token);players.push(returning);
 const resumed=await returning.game();assert.deepEqual(read(resumed),pending);
 if(resumed.roomAuthority3300.turnHero!==hero)accepted(await returning.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
 assert.deepEqual(read(await returning.game()),pending);
 fs.mkdirSync(file+'.tmp');
 assert.match(refused(await choose(returning,'physical-choice',pending.choice),'MECHANICS_COMMAND'),/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 assert.deepEqual(read(await returning.game()),pending);
 accepted(await choose(returning,'physical-choice',pending.choice),'MECHANICS_COMMAND');
 const final={...pending,choice:null,discard:[uid],armor:Number(mode==='armor'),stealth:mode==='stealth'};
 assert.deepEqual(read(await returning.game()),final);
 assert.deepEqual(read(JSON.parse(fs.readFileSync(file,'utf8')).state.game),final);
 assert.equal((await choose(returning,'physical-choice',pending.choice)).data.duplicate,true);
 refused(await choose(returning,'new-replay',pending.choice),'MECHANICS_COMMAND');
 assert.deepEqual(read(await returning.game()),final);
});

test('Room Shield Escort pays one held card and moves only its named local ally across rollback and rejoin',{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-shield-escort-')),room='SHIELD-ESCORT-ROOM';
 const file=path.join(dir,room+'.json'),players=[],uid='physical-shield-escort';
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture(),known={id:'H001-016',name:'Shield Escort',uid,category:'Movement',speed:'Action',cost:1};
 setup.heroHand=[known];setup.partyHeroes.push('Rowan');
 setup.heroRuntimeStates={Rowan:{x:0,y:0,hp:9,maxHp:9,actions:0,hand:[],deck:[],discard:[],conditions:[]}};
 setup.tiles['0,0'].enemies=[];setup.tiles['1,0'].enemies=[];
 setup.tiles['0,0'].edges.S=1;setup.tiles['0,1']={...setup.tiles['1,0'],id:'L004',edges:{N:1},revealed:false};
 setup.roomAuthority3300.started.Rowan=false;setup.roomAuthority3300.actions.Rowan=0;
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const a=await connect(port,room,'Aldric'),b=await connect(port,room,'Lyra');players.push(a,b);
 const play=(client,id,extra={})=>client.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{
  id,cardId:known.id,cardUid:uid,allyHero:'Rowan',tileKey:'1,0',...extra});
 const view=g=>({positions:Object.fromEntries(g.partyHeroes.map(hero=>[hero,W.key(S.position(g,hero))])),
  actions:Object.fromEntries(g.partyHeroes.map(hero=>[hero,S.body(g,hero).actions])),
  bonus:Object.fromEntries(g.partyHeroes.map(hero=>[hero,S.shieldEscortArmor1061(g,hero)])),
  hand:g.heroHand.map(row=>row.uid),discard:g.heroDiscard.map(row=>row.uid)});
 const before=view(await a.game());
 refused(await play(b,'foreign-card',{hero:'Aldric'}),'MECHANICS_COMMAND');
 refused(await play(a,'fake-card',{cardUid:'forged'}),'MECHANICS_COMMAND');
 refused(await play(a,'self-escort',{allyHero:'Aldric'}),'MECHANICS_COMMAND');
 refused(await play(a,'unrevealed-destination',{tileKey:'0,1'}),'MECHANICS_COMMAND');
 fs.mkdirSync(file+'.tmp');
 try{assert.match(refused(await play(a,'paid-escort'),'MECHANICS_COMMAND'),/could not be saved/);}
 finally{fs.rmdirSync(file+'.tmp');}
 assert.deepEqual(view(await b.game()),before);
 const applied=accepted(await play(a,'paid-escort'),'MECHANICS_COMMAND');
 assert.deepEqual(applied.moved,['Aldric','Rowan']);assert.equal(applied.cost,1);
 const after={...before,positions:{...before.positions,Aldric:'1,0',Rowan:'1,0'},
  actions:{...before.actions,Aldric:before.actions.Aldric-1},bonus:{...before.bonus,Rowan:1},hand:[],discard:[uid]};
 assert.deepEqual(view(await b.game()),after);
 assert.equal((await play(a,'paid-escort')).data.duplicate,true);
 refused(await play(a,'another-command-same-card'),'MECHANICS_COMMAND');
 const disconnected=players.map(c=>once(c.ws,'close'));
 players.forEach(c=>c.ws.terminate());await Promise.all(disconnected);
 await stop(host);host=await launch(port,dir);
 const returning=await connect(port,room,'Aldric',a.token);players.push(returning);
 assert.deepEqual(view(await returning.game()),after);
 assert.deepEqual(view(JSON.parse(fs.readFileSync(file,'utf8')).state.game),after);
 t.diagnostic(JSON.stringify({card:known.id,before,after,rollback:true,replay:true,rejoined:true}));
});

test('Room Create Opening commits one paid local Exposed and its Stealth draw across a failed write and rejoin',{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-create-opening-')),room='CREATE-OPENING-ROOM';
 const file=path.join(dir,room+'.json'),players=[],uid='real-create-opening';
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture(),known={id:'H002-013',uid,name:'Create Opening',category:'Support',speed:'Action',cost:1};
 setup.activeHero='Lyra';setup.roomAuthority3300.turnHero='Lyra';
 setup.roomAuthority3300.started={Lyra:true,Aldric:false};setup.roomAuthority3300.startSeqByHero={Lyra:1};
 setup.lyra.conditions=['Hidden','Stealth'];setup.lyraHand=[known];
 setup.lyraDeck=[{id:'H002-001',uid:'first-draw'},{id:'H002-002',uid:'second-draw'}];
 setup.tiles['0,0'].enemies.push({...setup.tiles['0,0'].enemies[0],name:'Second Raider'});
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const a=await connect(port,room,'Lyra'),b=await connect(port,room,'Aldric');players.push(a,b);
 const initial=await a.game(),chosen=initial.tiles['0,0'].enemies[1],remote=initial.tiles['1,0'].enemies[0];
 const play=(socket,command,args={})=>socket.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{
  id:command,enemyId:chosen.roomEnemyId3301,cardId:known.id,cardUid:uid,...args});
 const read=g=>({actions:g.lyra.actions,hand:g.lyraHand.map(c=>c.uid),discard:g.lyraDiscard.map(c=>c.uid),
  deck:g.lyraDeck.map(c=>c.uid),conceal:g.lyra.conditions.map(S.name).sort(),
  exposed:['0,0','1,0'].flatMap(key=>g.tiles[key].enemies.map(e=>S.has(e,'Exposed'))),
  hp:['0,0','1,0'].flatMap(key=>g.tiles[key].enemies.map(e=>e.hp))});
 refused(await play(b,'borrowed',{hero:'Lyra'}),'MECHANICS_COMMAND');
 refused(await play(a,'forged-copy',{cardUid:'different-copy'}),'MECHANICS_COMMAND');
 refused(await play(a,'outside-location',{enemyId:remote.roomEnemyId3301}),'MECHANICS_COMMAND');
 fs.mkdirSync(file+'.tmp');
 assert.match(refused(await play(a,'paid-opening'),'MECHANICS_COMMAND'),/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 assert.deepEqual(read(await b.game()),read(initial));
 const result=accepted(await play(a,'paid-opening'),'MECHANICS_COMMAND');
 assert.equal(result.drawn,1);assert.equal(result.exposed,true);assert.equal(result.cost,1);
 const final={...read(initial),actions:2,hand:['first-draw'],discard:[uid],deck:['second-draw'],exposed:[false,true,false]};
 assert.deepEqual(read(await b.game()),final);
 const disconnected=players.map(c=>once(c.ws,'close'));
 players.forEach(c=>c.ws.terminate());await Promise.all(disconnected);
 await stop(host);host=await launch(port,dir);
 const returning=await connect(port,room,'Lyra',a.token);players.push(returning);
 const resumed=await returning.game();assert.deepEqual(read(resumed),final);
 assert.deepEqual(read(JSON.parse(fs.readFileSync(file,'utf8')).state.game),final);
 if(resumed.roomAuthority3300.turnHero!=='Lyra')accepted(await returning.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
 assert.deepEqual(read(await returning.game()),final);
 assert.equal((await play(returning,'paid-opening')).data.duplicate,true);
 refused(await play(returning,'fresh-replay'),'MECHANICS_COMMAND');
 assert.deepEqual(read(await returning.game()),final);
});

test('Room Rally pays an exact card for two selected same-Location Heroes, saves Stunned removal and Inspired, and rejects replay',{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-paid-rally-')),room='PAID-RALLY-ROOM';
 const file=path.join(dir,room+'.json'),players=[];
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture(),id='H001-012',uid='first-physical-rally';
 const makeCard=uid=>({id,uid,name:'Rally',category:'Support',speed:'Action',cost:1});
 setup.heroHand=[makeCard(uid),makeCard('second-physical-rally')];setup.lyra.conditions=['Stunned'];
 S.recordApplication(setup.lyra,'Stunned',{source:'test-stun',round:1});
 setup.partyHeroes.push('Seraphine');
 setup.seraphine={x:1,y:0,hp:10,actions:0,conditions:[]};
 setup.equipped.Seraphine={Accessory:[]};setup.inventory.Seraphine=[];
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const owner=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');players.push(owner,peer);
 const use=(socket,key,args={})=>socket.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{
  id:key,cardId:id,cardUid:uid,targets:['Lyra','Aldric'],...args});
 const read=g=>({actions:g.actions,hand:g.heroHand.map(c=>c.uid),discard:g.heroDiscard.map(c=>c.uid),
  stun:S.has(g.lyra,'Stunned'),stunDate:g.lyra.statusDurations33628?.Stunned?.round||null,inspired:S.has(g,'Inspired'),
  empowered:S.has(g.lyra,'Inspired'),outside:S.has(g.seraphine,'Inspired')});
 const an=await owner.game(),before=read(an);
 refused(await use(peer,'borrow-rally',{hero:'Aldric'}),'MECHANICS_COMMAND');
 refused(await use(owner,'remote-rally',{targets:['Lyra','Seraphine']}),'MECHANICS_COMMAND');
 refused(await use(owner,'duplicate-target',{targets:['Lyra','Lyra']}),'MECHANICS_COMMAND');
 refused(await use(owner,'third-target',{targets:['Lyra','Aldric','Seraphine']}),'MECHANICS_COMMAND');
 fs.mkdirSync(file+'.tmp');
 assert.match(refused(await use(owner,'paid-rally'),'MECHANICS_COMMAND'),/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 assert.deepEqual(read(await peer.game()),before);
 const result=accepted(await use(owner,'paid-rally'),'MECHANICS_COMMAND');
 assert.deepEqual(result.effects,[{hero:'Lyra',removed:'Stunned'},{hero:'Aldric',inspired:true}]);
 const applied={...before,actions:2,hand:['second-physical-rally'],discard:[uid],stun:false,stunDate:null,inspired:true};
 assert.deepEqual(read(await peer.game()),applied);
 const disconnected=players.map(c=>once(c.ws,'close'));
 players.forEach(c=>c.ws.terminate());await Promise.all(disconnected);
 await stop(host);host=await launch(port,dir);
 const returning=await connect(port,room,'Aldric',owner.token);players.push(returning);
 const resumed=await returning.game();assert.deepEqual(read(resumed),applied);
 if(resumed.roomAuthority3300.turnHero!=='Aldric')accepted(await returning.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
 assert.deepEqual(read(await returning.game()),applied);
 assert.equal((await use(returning,'paid-rally')).data.duplicate,true);
 refused(await use(returning,'same-copy-again'),'MECHANICS_COMMAND');
 const second=accepted(await use(returning,'second-rally',{cardUid:'second-physical-rally',targets:['Lyra']}),'MECHANICS_COMMAND');
 assert.deepEqual(second.effects,[{hero:'Lyra',inspired:true}]);
 const done={...applied,actions:1,hand:[],discard:[uid,'second-physical-rally'],empowered:true};
 assert.deepEqual(read(await returning.game()),done);
 assert.deepEqual(read(JSON.parse(fs.readFileSync(file,'utf8')).state.game),done);
});

for(const [name,id,claim,initialHP,protectedHit,draw,exposed] of [
 ['Quick Strike','H002-001','quickStrikeCard1061',1,false,true,false],
 ['Quick Strike','H002-001','quickStrikeCard1061',1,true,false,false],
 ['Expose Weakness','H002-003','exposeWeaknessCard1061',5,false,false,true],
 ['Expose Weakness','H002-003','exposeWeaknessCard1061',5,true,false,false],
])test(`Room ${name} pays one exact Basic and ${protectedHit?'Protected prevents the high-Armor point':'high Armor leaves the Basic minimum'}`,{timeout:22000},async t=>{
 const port=await openPort(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-paid-lyra-basic-')),room='LYRA-BASIC-CARD';
 const file=path.join(dir,room+'.json'),players=[],uid='exact-lyra-basic';
 let host;
 t.after(async()=>{players.forEach(c=>c.ws.terminate());await stop(host);fs.rmSync(dir,{recursive:true,force:true})});
 const setup=fixture(),card={id,name,uid,category:'Attack',speed:'Action',cost:1};
 setup.activeHero='Lyra';setup.roomAuthority3300.turnHero='Lyra';setup.roomAuthority3300.started={Aldric:false,Lyra:true};
 setup.roomAuthority3300.startSeqByHero={Lyra:1};setup.lyraHand=[card];setup.lyraDeck=[{id:'H002-002',uid:'next-hero-card'}];
 Object.assign(setup.tiles['0,0'].enemies[0],{hp:initialHP,maxHp:initialHP,armor:99,conditions:protectedHit?['Protected']:[],activatedRound:1});
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 host=await launch(port,dir);
 const owner=await connect(port,room,'Lyra'),peer=await connect(port,room,'Aldric');players.push(owner,peer);
 const opening=await owner.game(),enemy=opening.tiles['0,0'].enemies[0],remote=opening.tiles['1,0'].enemies[0];
 const play=(socket,key,selected=enemy,cardUid=uid)=>socket.rpc('COMBAT_COMMAND',null,{
  id:key,sourceHash1074:W.C.source.sha256,changes:[],enemyEvents1074:[{enemyId:selected.roomEnemyId3301,incoming:1,
   afterDamage:protectedHit?0:1,beforeState:selected.enemyState1074||{},attack:{eventId:key,attackerId:'Lyra',attackerKind:'hero',
    isAttack:true,melee:true,equipmentCard1061:id,[claim]:{cardUid,selectedEnemyId:selected.roomEnemyId3301}}}],
 });
 const read=g=>({actions:g.lyra.actions,hand:g.lyraHand.map(card=>card.uid),discard:g.lyraDiscard.map(card=>card.uid),
  hp:g.tiles['0,0'].enemies[0]?.hp||0,remoteHP:g.tiles['1,0'].enemies[0]?.hp,
  exposed:S.has(g.tiles['0,0'].enemies[0],'Exposed'),protected:S.has(g.tiles['0,0'].enemies[0],'Protected')});
 const before=read(opening);
 refused(await play(peer,'wrong-owner'),'COMBAT_COMMAND');
 refused(await play(owner,'wrong-card',enemy,'unheld-uid'),'COMBAT_COMMAND');
 refused(await play(owner,'wrong-target',remote),'COMBAT_COMMAND');
 fs.mkdirSync(file+'.tmp');
 assert.match(refused(await play(owner,'confirmed-hit'),'COMBAT_COMMAND'),/could not be saved/);
 fs.rmdirSync(file+'.tmp');
 assert.deepEqual(read(await peer.game()),before);
 accepted(await play(owner,'confirmed-hit'),'COMBAT_COMMAND');
 const expected={...before,actions:2,discard:[uid],hand:draw?['next-hero-card']:[],hp:initialHP-Number(!protectedHit),protected:false,exposed};
 assert.deepEqual(read(await peer.game()),expected);
 const disconnected=once(peer.ws,'close');peer.ws.terminate();await disconnected;
 const joined=await connect(port,room,'Aldric',peer.token);players.push(joined);
 assert.deepEqual(read(await joined.game()),expected);
 assert.equal((await play(owner,'confirmed-hit')).data.duplicate,true);
 refused(await play(owner,'fresh-replay'),'COMBAT_COMMAND');
 assert.deepEqual(read(await owner.game()),expected);
 if(exposed){
  accepted(await owner.rpc('TURN_COMMAND','PASS',{heldActions:2}),'TURN_COMMAND');
  assert.equal(read(await joined.game()).exposed,true);
 }
});
