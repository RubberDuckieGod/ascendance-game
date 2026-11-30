'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {setTimeout:delay}=require('node:timers/promises');
const WebSocket=require('ws');
const recon=require('../public/masterworks-recon-1061.js');
const prep=require('../public/masterworks-downtime-rules-1061.js');
const setup=require('../server/masterworks-recon-setup-1061.js');

const room='RECON-VERIFIED-SETUP';
const epoch=2;
const outcome={quest:'Q001',day:1,outcome:'Completed'};
function fixture(){
 return {
  partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',round:4,phase:'Hero Phase',
  hp:14,actions:0,hero:{x:0,y:0},lyra:{hp:10,maxHp:10,actions:0,x:1,y:0},
  heroDeck:[],heroHand:[],heroDiscard:[],lyraDeck:[],lyraHand:[],lyraDiscard:[],
  inventory:{Aldric:[],Lyra:[]},equipped:{Aldric:{Accessory:[]},Lyra:{Accessory:[]}},
  partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{},searchDeck:[],encDeck:[],pool:[],
  tiles:{'0,0':{id:'L000',name:'Stonebrook',enemies:[],edges:{E:true}}},
  gold:60,reputation:0,xp:{Aldric:0,Lyra:0},questTransitionAuthority33626:{epoch},
  campaign:{instanceId32537:'recon-test',activeEvent:'WE001',currentQuest:'Q001',day:2,downtime:true,
   questStatus:{Q001:'Completed',Q002:'Available',Q003:'Available'},history:[outcome],lastQuestOutcome:outcome,masterworksDowntime1061:true},
 };
}
async function launch(dir){
 const listener=net.createServer().listen(0,'127.0.0.1');
 await once(listener,'listening');
 const {port}=listener.address();
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','ignore','inherit']});
 const stop=async()=>{if(child.exitCode===null&&child.signalCode===null){const ended=once(child,'exit');child.kill();await ended}};
 for(let i=0;i<100;i++){
  if(child.exitCode!==null)break;
  try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return {port,stop}}catch(_){}
  await delay(30);
 }
 await stop();throw new Error('Room server did not start.');
}
async function connect(port,hero,token){
 const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`),packets=[];
 socket.on('message',raw=>packets.push(JSON.parse(String(raw))));
 await once(socket,'open');
 const send=(type,data={},from=hero)=>{const mark=packets.length;socket.send(JSON.stringify({room,type,from,data}));return mark};
 const wait=async(mark,accept)=>{
  for(let i=0;i<150;i++){const reply=packets.slice(mark).find(accept);if(reply)return reply;await delay(12)}
  throw new Error(`Missing room reply for ${hero}. Received ${packets.slice(mark).map(packet=>packet.type).join(', ')}.`);
 };
 const state=()=>wait(send('REQUEST_STATE'),packet=>packet.type==='ROOM_STATE');
 const command=(data,from)=>wait(send('RECONNAISSANCE_1061',{questEpoch33626:epoch,...data},from),packet=>packet.type.startsWith('RECONNAISSANCE_1061_')&&packet.data.id===data.id);
 const joined=await wait(send('JOIN',{rejoinToken3321:token}),packet=>['REJOIN_CREDENTIAL','JOIN_DENIED'].includes(packet.type));
 return {socket,packets,send,wait,state,command,joined,token:joined.data.token};
}

test('room Reconnaissance reserves authored Locations privately and applies one exact confirmed swap', {timeout:20000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-recon-'));
 const file=path.join(dir,room+'.json'),players=[];
 let server;
 try{
  await fs.writeFile(file,JSON.stringify({state:{game:fixture(),adventureStarted32723:true}}));
  server=await launch(dir);
  const aldric=await connect(server.port,'Aldric'),lyra=await connect(server.port,'Lyra');players.push(aldric,lyra);
  const initial=await aldric.state(),token=prep.token(initial.data.game);
  const inspect={id:'preview',op:'INSPECT',token,quest:'Q002'};
  const denied=await aldric.command({...inspect,id:'unsupported',quest:'Q001'});
  assert.equal(denied.type,'RECONNAISSANCE_1061_REJECTED');
  assert.deepEqual(prep.state((await aldric.state()).data.game).receipts,[]);
  const offer=await aldric.command({...inspect,pool:[{id:'L235'}],hero:'Lyra'},'Lyra');
  assert.equal(offer.type,'RECONNAISSANCE_1061_ACK',offer.data.reason);
  assert.equal(offer.data.result.tiles.length,2);
  assert.notEqual(offer.data.result.tiles[0].id,offer.data.result.tiles[1].id);
  const saved=JSON.parse(await fs.readFile(file,'utf8')).state.game.campaign[recon.key];
  assert.equal(saved.hero,'Aldric');
  assert.deepEqual(offer.data.result.tiles.map(tile=>tile.id),saved.indices.map(index=>saved.privateSetup.poolIds[index]));
  assert.ok(offer.data.result.tiles.every(({id})=>!['L010','L047','L013'].includes(id)));
  const remote=await lyra.state();
  assert.deepEqual(prep.state(remote.data.game).receipts,[{activity:'DT01',hero:'Aldric',details:{quest:'Q002'}}]);
  assert.deepEqual(remote.data.game.pool,[]);
  assert.ok(!JSON.stringify(remote).includes(recon.key));
  assert.ok(!JSON.stringify(lyra.packets).includes(saved.privateSetup.setupId));
  assert.ok(lyra.packets.every(packet=>packet.type!=='RECONNAISSANCE_1061_ACK'));
  assert.equal((await lyra.command({...inspect,id:'foreign',hero:'Aldric'},'Aldric')).type,'RECONNAISSANCE_1061_REJECTED');
  lyra.send('RECONNAISSANCE_1061_ACK',{id:'forged',result:{token,tiles:[{id:'L235'}]}},'SERVER');
  await lyra.state();await aldric.state();
  assert.ok(aldric.packets.every(packet=>packet.data?.id!=='forged'));

  const begin=async(player,id,mutate=()=>{})=>{
   const snapshot=await player.state();
   const game=setup.build(snapshot.data.game,'Q002',saved.privateSetup).setup;
   mutate(game);
   const mark=player.send('QUEST_TRANSITION_33626',{id,baseRevision:snapshot.revision,fromQuest:'Q001',quest:'Q002',state:{game}});
   return player.wait(mark,packet=>packet.data?.id===id&&/^QUEST_TRANSITION_(ACK|REJECTED)_33626$/.test(packet.type));
  };
  const unconfirmed=await begin(aldric,'unconfirmed');
  assert.equal(unconfirmed.type,'QUEST_TRANSITION_REJECTED_33626');
  assert.match(unconfirmed.data.reason,/Confirm the Reconnaissance/);
  await server.stop();
  server=await launch(dir);
  const impostor=await connect(server.port,'Aldric');players.push(impostor);
  assert.equal(impostor.joined.type,'JOIN_DENIED');
  const restored=await connect(server.port,'Aldric',aldric.token);players.push(restored);
  const restoredOffer=await restored.command({...inspect,id:'restore'});
  assert.deepEqual(restoredOffer.data.result,offer.data.result);
  const swap={id:'swap',op:'CHOOSE',token,order:'swap'};
  assert.equal((await restored.command(swap)).data.result.order,'swap');
  assert.equal((await restored.command(swap)).data.result.duplicate,true);
  assert.equal((await restored.command({...swap,id:'different-choice',order:'keep'})).type,'RECONNAISSANCE_1061_REJECTED');
  const foreignPool=await begin(restored,'foreign-pool',game=>{game.pool[0]={id:'L235'}});
  assert.equal(foreignPool.type,'QUEST_TRANSITION_REJECTED_33626');
  const begun=await begin(restored,'begin',game=>{
   game.pool.reverse();
   game.pool[0]={id:game.pool[0].id,name:'Client override'};
   game.tiles['0,0'].name='Client override';
  });
  assert.equal(begun.type,'QUEST_TRANSITION_ACK_33626',begun.data.reason);
  const actual=begun.data.state.game,[i,j]=saved.indices,expected=[...saved.privateSetup.poolIds];
  [expected[i],expected[j]]=[expected[j],expected[i]];
  assert.deepEqual(actual.pool.map(tile=>tile.id),expected);
  assert.ok(actual.pool.every(tile=>tile.name!=='Client override'));
  assert.equal(actual.tiles['0,0'].name,'Stonebrook');
  assert.equal(actual.campaign.downtime,false);
  assert.ok(!JSON.stringify(begun).includes(recon.key));
 }finally{
  for(const player of players)player.socket.terminate();
  await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

const scoutKit=require('../server/scout-kit-explore-1061.js');
const authored=require('../server/masterworks-recon-locations-1061.json');

test('Scout’s Kit pays for one authenticated Explore, preserves its private first-two choice, and discards the unchosen card', {timeout:25000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-scout-kit-'));
 const file=path.join(dir,room+'.json'),players=[];
 let server;
 try{
  const game=fixture();
  game.campaign.currentQuest='Q003';game.campaign.downtime=false;
  game.tiles={'0,0':structuredClone(authored.locations.L000)};
  game.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>structuredClone(authored.locations[id]));
  game.inventory.Aldric=[{kind:'loot',id:'LT027',key:'loot:LT027',qty:2}];
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await launch(dir);
  const aldric=await connect(server.port,'Aldric'),lyra=await connect(server.port,'Lyra');players.push(aldric,lyra);
  const turnAt=aldric.send('TURN_COMMAND',{id:'claim',op:'CLAIM_TURN',hero:'Aldric',round:4,questEpoch33626:epoch});
  const turn=await aldric.wait(turnAt,packet=>packet.type==='TURN_COMMAND_ACK'&&packet.data.id==='claim');
  assert.equal(turn.data.turn.actions.Aldric,3);
  const explore=async(player,data,from)=>{
   const mark=player.send('EXPLORATION_COMMAND',{hero:'Aldric',round:4,questEpoch33626:epoch,...data},from);
   return player.wait(mark,packet=>packet.data?.id===data.id&&/^EXPLORATION_COMMAND_(ACK|REJECTED)$/.test(packet.type));
  };
  const draw={id:'scout-draw',op:'EXPLORE_DRAW',scoutKitKey1061:'loot:LT027',validTileIds:['L043','L036'],origin:{x:5,y:9}};
  assert.equal((await explore(lyra,draw,'Aldric')).type,'EXPLORATION_COMMAND_REJECTED');
  const stale=await explore(aldric,{...draw,id:'bad-item',scoutKitKey1061:'loot:LT032'});
  assert.equal(stale.type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await aldric.state()).data.game.inventory.Aldric[0].qty,2);
  const offered=await explore(aldric,draw);
  assert.equal(offered.type,'EXPLORATION_COMMAND_ACK',offered.data.reason);
  const choice=offered.data.exploration.pendingByHero.Aldric[scoutKit.privateKey];
  assert.deepEqual(choice.options.map(tile=>tile.id),['L002','L001']);
  assert.deepEqual(Object.keys(choice),['token','options']);
  assert.equal(offered.data.turn.actions.Aldric,2);
  assert.ok(!JSON.stringify(lyra.packets).includes(choice.token));
  assert.ok(!JSON.stringify(await lyra.state()).includes(scoutKit.privateKey));
  const peerAt=lyra.send('REQUEST_EXPLORATION_STATE');
  const peer=await lyra.wait(peerAt,p=>p.type==='EXPLORATION_STATE');
  assert.equal(peer.data.pendingByHero.Aldric.kind,scoutKit.kind);
  assert.ok(!Object.hasOwn(peer.data.pendingByHero.Aldric,scoutKit.privateKey));
  assert.equal((await explore(aldric,draw)).data.duplicate,true);
  const occupied=await explore(aldric,{id:'direct-bypass',op:'EXPLORE_DIRECT_PLACE',tileId:'L043',x:1,y:0});
  assert.equal(occupied.type,'EXPLORATION_COMMAND_REJECTED');

  await server.stop();server=await launch(dir);
  const stranger=await connect(server.port,'Aldric');players.push(stranger);
  assert.equal(stranger.joined.type,'JOIN_DENIED');
  const owner=await connect(server.port,'Aldric',aldric.token);players.push(owner);
  const restoredAt=owner.send('REQUEST_EXPLORATION_STATE');
  const restored=await owner.wait(restoredAt,p=>p.type==='EXPLORATION_STATE');
  assert.deepEqual(restored.data.pendingByHero.Aldric[scoutKit.privateKey],choice);
  const pick={id:'scout-pick',op:'EXPLORE_SCOUT_PICK_1061',scoutToken1061:choice.token,tileId:'L001'};
  assert.equal((await explore(owner,{...pick,id:'wrong-pick',tileId:'L043'})).type,'EXPLORATION_COMMAND_REJECTED');
  const selected=await explore(owner,pick);
  assert.equal(selected.type,'EXPLORATION_COMMAND_ACK',selected.data.reason);
  assert.equal(selected.data.result.pending.tile.id,'L001');
  assert.equal(selected.data.turn.actions.Aldric,2);
  const prePlace=(await owner.state()).data.game;
  assert.deepEqual(prePlace.explorationDiscard3304.map(tile=>tile.id),['L002']);
  assert.deepEqual(prePlace.pool.map(tile=>tile.id),['L003','L017','L036','L043']);
  assert.deepEqual(prePlace.lootDiscard,['LT027']);
  assert.equal(prePlace.inventory.Aldric[0].qty,1);
  assert.equal((await explore(owner,{id:'replace-without-compass',op:'EXPLORE_REPLACE',tileId:'L003',discardOld:true})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await explore(owner,{id:'move-before-placement',op:'EXPLORE_DIRECT_PLACE',tileId:'L003',x:1,y:0})).type,'EXPLORATION_COMMAND_REJECTED');
  const placement=scoutKit.legalPlacements(prePlace,authored.locations.L001,{x:0,y:0})[0];
  const place={id:'scout-place',op:'EXPLORE_PLACE',tileId:'L001',...placement};
  assert.equal((await explore(owner,{...place,id:'illegal-place',x:8})).type,'EXPLORATION_COMMAND_REJECTED');
  const placed=await explore(owner,place);
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  assert.equal(placed.data.result.placed.tile.id,'L001');
  assert.equal(placed.data.turn.actions.Aldric,2);
  assert.deepEqual((await owner.state()).data.game.pool.map(tile=>tile.id).sort(),['L003','L005','L009','L017','L036','L043']);
 }finally{
  for(const player of players)player.socket.terminate();
  await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Scout’s Kit preserves its copy and Action when two safe draws are unavailable',()=>{
 const game=fixture(),turn={round:4,actions:{Aldric:1},startSeqByHero:{Aldric:1}};
 game.campaign.currentQuest='Q002';game.campaign.downtime=false;
 game.tiles={'0,0':structuredClone(authored.locations.L000)};
 game.inventory.Aldric=[{kind:'loot',id:'LT027',key:'loot:LT027',qty:1}];
 for(const ids of [['L013','L003'],['L001','L047','L003']]){
  game.pool=ids.map(id=>structuredClone(authored.locations[id]));
  const before=structuredClone(game);
  assert.ok(scoutKit.start(game,'Aldric',turn,{x:0,y:0},'loot:LT027','owner').error);
  assert.deepEqual(game,before);
  assert.equal(turn.actions.Aldric,1);
 }
});

test('Leaving with a selected Scout’s Kit Location releases the prompt and returns its held cards', {timeout:25000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-scout-leave-')),players=[];
 let server;
 try{
  const game=fixture(),ids=['L005','L002','L009','L001','L003','L017','L036','L043'];
  game.campaign.currentQuest='Q003';game.campaign.downtime=false;
  game.tiles={'0,0':structuredClone(authored.locations.L000)};
  game.pool=ids.map(id=>structuredClone(authored.locations[id]));
  game.inventory.Aldric=[{kind:'loot',id:'LT027',key:'loot:LT027',qty:1}];
  await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await launch(dir);
  const owner=await connect(server.port,'Aldric'),peer=await connect(server.port,'Lyra');players.push(owner,peer);
  async function send(type,data){
   const mark=owner.send(type,{hero:'Aldric',round:4,questEpoch33626:epoch,...data});
   const reply=await owner.wait(mark,packet=>packet.type===`${type}_ACK`&&packet.data.id===data.id);
   return reply.data;
  }
  await send('TURN_COMMAND',{id:'claim',op:'CLAIM_TURN'});
  const drawn=await send('EXPLORATION_COMMAND',{id:'draw',op:'EXPLORE_DRAW',scoutKitKey1061:'loot:LT027'});
  const {token}=drawn.exploration.pendingByHero.Aldric[scoutKit.privateKey];
  await send('EXPLORATION_COMMAND',{id:'pick',op:'EXPLORE_SCOUT_PICK_1061',scoutToken1061:token,tileId:'L001'});
  const leave=owner.send('LEAVE_GAME');
  await owner.wait(leave,packet=>packet.type==='LEFT_GAME');
  const state=(await peer.state()).data;
  assert.deepEqual(state.game.partyHeroes,['Lyra']);
  assert.deepEqual(state.game.pool.map(tile=>tile.id).sort(),ids.filter(id=>id!=='L002').sort());
  assert.deepEqual(state.game.explorationDiscard3304.map(tile=>tile.id),['L002']);
  assert.ok(!Object.hasOwn(state.explorationAuthority3305.pendingByHero,'Aldric'));
 }finally{
  for(const player of players)player.socket.terminate();
  await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});
