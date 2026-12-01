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
const savedState=async dir=>JSON.parse(await fs.readFile(path.join(dir,room+'.json'),'utf8')).state;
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
  assert.deepEqual(begun.data.state.game.pool,[]);
  const actual=(await savedState(dir)).game,[i,j]=saved.indices,expected=[...saved.privateSetup.poolIds];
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

for(const [severity,choice,count] of [[2,null,2],[3,'inspect',3],[4,'supply',0]]){
 test(`Rootwarden Patrol severity ${severity} ${choice||'inspection'} settles once and keeps the Location order`,{timeout:15000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-rootwarden-'));
  const game=fixture();
  game.campaign.currentQuest='Q037';game.campaign.activeEvent='WE013';game.campaign.downtime=false;game.campaign.questStatus.Q037='Available';
  game.pool=[{id:'L126',name:'Great Bough'},{id:'L127',name:'Lantern Apothecary'},{id:'L129',name:'Spirit Court'},{id:'L132',name:'Briar Gate'}];
  const deck=require('../public/encounter-deck-rules-33624.js');
  game.encDeck=[{...deck.catalog(game).find(card=>card.id==='EN067'),fixedSeverity:severity}];
  const resource=require('../public/party-resources-v1058.js');
  let server,owner,peer;
  try{
   await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
   server=await launch(dir);owner=await connect(server.port,'Aldric');peer=await connect(server.port,'Lyra');
   async function request(player,type,data){
    const mark=player.send(type,{hero:'Aldric',round:4,questEpoch33626:epoch,...data});
    return player.wait(mark,packet=>packet.data?.id===data.id&&[type+'_ACK',type+'_REJECTED'].includes(packet.type));
   }
   const explore=(player,data)=>request(player,'EXPLORATION_COMMAND',data);
   const turn=await request(owner,'TURN_COMMAND',{id:'rootwarden-turn',op:'CLAIM_TURN'});
   assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
   const draw=await explore(owner,{id:'rootwarden-draw',op:'ENCOUNTER_DRAW',source:'Travel',origin:game.hero});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.result.pending.card.id,'EN067');assert.equal(draw.data.result.pending.severity,severity);
   const serial=draw.data.result.pending.encounterSerial33621;
   const resolve={id:'rootwarden-resolve',op:'ENCOUNTER_RESOLVE',encounterSerial33621:serial,
    ...(choice?{resourceChoice1058:{kind:choice,fingerprint:'client-value',cards:[{id:'L235'}]}}:{})};
   assert.equal((await explore(peer,resolve)).type,'EXPLORATION_COMMAND_REJECTED');
   assert.equal((await explore(owner,{...resolve,id:'rootwarden-stale',encounterSerial33621:serial+1})).type,'EXPLORATION_COMMAND_REJECTED');
   const result=await explore(owner,resolve);
   assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
   assert.deepEqual(result.data.result.inspectedLocations1061,count?game.pool.slice(0,count):undefined);
   const replay=await explore(owner,resolve);
   assert.equal(replay.data.duplicate,true);assert.equal(replay.data.result,undefined);
   const remote=(await peer.state()).data;
   assert.deepEqual(remote.game.pool,game.pool);
   assert.deepEqual(remote.game.encDiscard.map(card=>card.id),['EN067']);
   assert.equal(resource.balances(remote.game).supply,choice==='supply'?1:0);
   assert.ok(!JSON.stringify(remote.game.adventureLog||[]).includes('Lantern Apothecary'));
   assert.ok(!JSON.stringify(peer.packets).includes('inspectedLocations1061'));
   const debug=await (await fetch(`http://127.0.0.1:${server.port}/api/debug/events`)).json();
   assert.ok(debug.events.some(event=>event.id===resolve.id&&event.op==='ENCOUNTER_RESOLVE'));
   assert.ok(!JSON.stringify(debug.events.filter(event=>event.id===resolve.id)).includes('inspectedLocations1061'));
  }finally{
   owner?.socket.terminate();peer?.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
  }
 });
}

for(const [quest,marked,restricted] of [['Q002',true,true],['Q003',true,true],['Q003',false,false],['Q001',true,false]]){
 test(`${quest} ${marked?'marked':'unmarked'} room ${restricted?'requires a room-owned Location draw or choice':'retains legacy Location requests'}`,{timeout:12000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-location-command-'));
  const game=fixture(),order=['L001','L036','L043'];
  game.campaign.currentQuest=quest;game.campaign.downtime=false;game.campaign.masterworksDowntime1061=marked;
  game.tiles={'0,0':structuredClone(authored.locations.L000)};
  game.pool=order.map(id=>structuredClone(authored.locations[id]));
  let server,owner;
  try{
   await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
   server=await launch(dir);owner=await connect(server.port,'Aldric');
   async function request(type,data){
    const mark=owner.send(type,{hero:'Aldric',round:4,questEpoch33626:epoch,...data});
    return owner.wait(mark,packet=>packet.data?.id===data.id&&[type+'_ACK',type+'_REJECTED'].includes(packet.type));
   }
   const turn=await request('TURN_COMMAND',{id:'raw-turn',op:'CLAIM_TURN'});
   assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
   const explore=data=>request('EXPLORATION_COMMAND',data);
   const direct={id:'raw-place',op:'EXPLORE_DIRECT_PLACE',tileId:'L036',x:1,y:0,edges:{N:true,E:true,S:true,W:true},skippedIds:['L001']};
   const reordered=[...order].reverse();
   const reorder={id:'raw-reorder',op:'EXPLORE_REORDER_POOL',order:reordered};
   const ordered=await explore(reorder),placed=await explore(direct);
   if(restricted){
    assert.equal(ordered.type,'EXPLORATION_COMMAND_REJECTED',ordered.data.reason);
    assert.equal(placed.type,'EXPLORATION_COMMAND_REJECTED',placed.data.reason);
    assert.match(placed.data.reason,/room’s Location draw/);
    const state=(await owner.state()).data,unchanged=state.game;
    assert.deepEqual(unchanged.pool,[]);
    assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id),order);
    assert.deepEqual(Object.keys(unchanged.tiles),['0,0']);
    assert.equal(unchanged.actions,3);
    if(quest==='Q002'){
     const away=structuredClone(state);
     away.game.partyHeroes=['Aldric'];
     away.game.awayHeroes32534={Lyra:{away:true,questLeft:quest}};
     away.game.pool=[...game.pool].reverse();
     away.game.tiles['1,0']=structuredClone(authored.locations.L036);
     away.explorationAuthority3305??={seq:0,pendingByHero:{}};
     away.explorationAuthority3305.pendingByHero.Aldric={kind:'explore',hero:'Aldric',round:4,tile:authored.locations.L036};
     const marked=owner.send('SET_AWAY',{hero:'Lyra',questEpoch33626:epoch,state:away});
     await owner.wait(marked,packet=>packet.type==='SET_AWAY_NOTICE'&&packet.data.hero==='Lyra');
     const preserved=(await owner.state()).data;
     assert.deepEqual(preserved.game.partyHeroes,['Aldric']);
     assert.equal(preserved.game.awayHeroes32534.Lyra.away,true);
     assert.deepEqual(preserved.game.pool,[]);
     assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id),order);
     assert.deepEqual(Object.keys(preserved.game.tiles),['0,0']);
     assert.deepEqual(preserved.explorationAuthority3305.pendingByHero,{});
    }
    const draw=await explore({id:'authorized-draw',op:'EXPLORE_DRAW'});
    assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
    assert.equal(draw.data.result.pending.tile.id,'L001');
    assert.equal((await explore({...reorder,id:'authorized-draw'})).type,'EXPLORATION_COMMAND_REJECTED');
    const geometry=scoutKit.legalPlacements(game,authored.locations.L001,game.hero)[0];
    assert.equal((await explore({id:'authorized-place',op:'EXPLORE_PLACE',tileId:'L001',...geometry})).type,'EXPLORATION_COMMAND_ACK');
    const settled=(await owner.state()).data.game;
    assert.equal(settled.actions,2);
    assert.equal(settled.tiles[`${geometry.x},${geometry.y}`].id,'L001');
    assert.deepEqual(settled.pool,[]);
    assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id).sort(),['L036','L043']);
   }else{
    assert.equal(ordered.type,'EXPLORATION_COMMAND_ACK',ordered.data.reason);
    assert.deepEqual(ordered.data.exploration.pool.map(tile=>tile.id),reordered);
    assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
    assert.equal(placed.data.result.placed.tile.id,'L036');
   }
  }finally{
   owner?.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
  }
 });
}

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
  assert.deepEqual(prePlace.explorationDiscard3304,[]);
  assert.deepEqual(prePlace.pool,[]);
  const beforePlacement=(await savedState(dir)).game;
  assert.deepEqual(beforePlacement.explorationDiscard3304.map(tile=>tile.id),['L002']);
  assert.deepEqual(beforePlacement.pool.map(tile=>tile.id),['L003','L017','L036','L043']);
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
  assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id).sort(),['L003','L005','L009','L017','L036','L043']);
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
  assert.deepEqual(state.game.pool,[]);
  const savedAfterLeaving=(await savedState(dir)).game;
  assert.deepEqual(savedAfterLeaving.pool.map(tile=>tile.id).sort(),ids.filter(id=>id!=='L002').sort());
  assert.deepEqual(savedAfterLeaving.explorationDiscard3304.map(tile=>tile.id),['L002']);
  assert.ok(!Object.hasOwn(state.explorationAuthority3305.pendingByHero,'Aldric'));
 }finally{
  for(const player of players)player.socket.terminate();
  await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

const tome=require('../server/tome-explore-1061.js');
test('Tome of Forgotten Lore waits for a paid Reveal, keeps its private look through restart, and rotates once', {timeout:25000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-tome-')),players=[];
 let server;
 try{
  const game=fixture();game.campaign.currentQuest='Q003';game.campaign.downtime=false;
  game.tiles={'0,0':structuredClone(authored.locations.L000)};
  game.pool=['L036','L001','L002','L003','L043'].map(id=>structuredClone(authored.locations[id]));
  game.heroHand=[{id:'H001-017',uid:'assessment-tome',name:'Battlefield Assessment',cost:1,speed:'Action'}];
  game.inventory.Aldric=[{kind:'loot',id:'LT145',key:'loot:LT145',qty:1}];
  await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await launch(dir);
  const owner=await connect(server.port,'Aldric'),peer=await connect(server.port,'Lyra');players.push(owner,peer);
  async function send(player,type,data,from){
   const mark=player.send(type,{hero:'Aldric',round:4,questEpoch33626:epoch,...data},from);
   const reply=await player.wait(mark,packet=>[`${type}_ACK`,`${type}_REJECTED`].includes(packet.type)&&packet.data.id===data.id);
   return {ok:reply.type===`${type}_ACK`,...reply.data};
  }
  const explore=(player,data,from)=>send(player,'EXPLORATION_COMMAND',data,from);
  const choose=(player,id,token,choice,from)=>explore(player,{id,op:tome.prefix,tomeToken1061:token,choice},from);
  const peek=reply=>reply.exploration.tomeOffers1061?.find(row=>row.hero==='Aldric')?.[tome.privateKey];
  assert.ok((await send(owner,'TURN_COMMAND',{id:'claim',op:'CLAIM_TURN'})).ok);
  assert.equal((await choose(owner,'early','fake','inspect')).ok,false);

  // Battlefield Assessment's Reveal is a printed Hero-card effect and does not trigger the Tome.
  const assessment=await explore(owner,{id:'assessment',op:'EXPLORE_BATTLEFIELD_ASSESSMENT_1061',cardUid:'assessment-tome'});
  assert.ok(assessment.ok,assessment.reason);
  assert.equal(assessment.result.pending.tile.id,'L036');
  const assessmentPlace=scoutKit.legalPlacements(game,authored.locations.L036,game.hero)[0];
  const first=await explore(owner,{id:'place-assessment',op:'EXPLORE_PLACE',tileId:'L036',...assessmentPlace});
  assert.ok(first.ok,first.reason);assert.equal(peek(first),undefined);
  const assessmentReveal=await explore(owner,{id:'reveal-assessment',op:'REVEAL_RESOLVE',tileKey:`${assessmentPlace.x},${assessmentPlace.y}`});
  assert.ok(assessmentReveal.ok,assessmentReveal.reason);assert.equal(peek(assessmentReveal),undefined);

  const usePriorActions=await send(owner,'TURN_COMMAND',{id:'use-one',op:'ADJUST_ACTIONS',delta:-1});
  assert.equal(usePriorActions.turn.actions.Aldric,1);
  const draw=await explore(owner,{id:'paid',op:'EXPLORE_DRAW',origin:{x:0,y:0},validTileIds:['L001']});
  assert.ok(draw.ok);assert.equal(draw.turn.actions.Aldric,0);
  const drawn=draw.result.pending.tile.id;
  const place=scoutKit.legalPlacements((await owner.state()).data.game,authored.locations[drawn],{x:0,y:0})[0];
  const placed=await explore(owner,{id:'place',op:'EXPLORE_PLACE',tileId:drawn,...place});
  assert.ok(placed.ok,placed.reason);assert.equal(peek(placed),undefined);
  await delay(40);
  assert.equal((await owner.state()).data.game.roomAuthority3300.turnHero,'Aldric');
  const revealed=await explore(owner,{id:'reveal',op:'REVEAL_RESOLVE',tileKey:`${place.x},${place.y}`});
  assert.ok(revealed.ok,revealed.reason);
  const ready=peek(revealed);assert.ok(ready?.token);assert.equal(ready.card,null);
  assert.equal((await choose(peer,'spoof',ready.token,'inspect','Aldric')).ok,false);
  assert.equal((await choose(owner,'peek-after-order',ready.token,'bottom')).ok,false);
  assert.ok(!JSON.stringify(peer.packets).includes(ready.token));
  assert.ok(!JSON.stringify(await peer.state()).includes(tome.key));
  assert.deepEqual(revealed.exploration.pool,[]);
  const order=(await savedState(dir)).game.pool.map(tile=>tile.id);
  assert.ok(order.length>1);
  const inspected=await choose(owner,'inspect',ready.token,'inspect');
  assert.ok(inspected.ok);assert.equal(peek(inspected).card.id,order[0]);
  assert.deepEqual(inspected.exploration.pool,[]);
  assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id),order);
  assert.equal((await choose(owner,'repeat-inspect',ready.token,'inspect')).result.duplicate,true);
  assert.equal((await explore(owner,{id:'raw-reorder',op:'EXPLORE_REORDER_POOL',order:[...order].reverse()})).ok,false);

  await server.stop();server=await launch(dir);
  const restored=await connect(server.port,'Aldric',owner.token);players.push(restored);
  const exploreAt=restored.send('REQUEST_EXPLORATION_STATE');
  const before=await restored.wait(exploreAt,packet=>packet.type==='EXPLORATION_STATE');
  assert.deepEqual(peek({exploration:before.data}),peek(inspected));
  const bottom=await choose(restored,'bottom',ready.token,'bottom');
  assert.ok(bottom.ok,bottom.reason);
  const expected=[...order.slice(1),order[0]];
  assert.deepEqual(bottom.exploration.pool,[]);
  assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id),expected);
  assert.equal(peek(bottom),undefined);
  assert.equal(bottom.turn.actions.Aldric,0);
  assert.equal((await choose(restored,'repeat-bottom',ready.token,'bottom')).result.duplicate,true);
  assert.equal((await choose(restored,'changed-choice',ready.token,'keep')).ok,false);
  const final=(await restored.state()).data.game;
  assert.deepEqual(final.pool,[]);
  assert.equal(final.inventory.Aldric[0].qty,1);
  assert.ok(Object.values(final.tiles).some(tile=>tile.id===drawn));
 }finally{
  for(const p of players)p.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Tome Keep and Skip preserve the deck through Reveal and other pending effects',()=>{
 const game=fixture(),hero='Aldric',claim='owner';
 game.campaign.currentQuest='Q003';game.campaign.downtime=false;
 game.tiles['1,0']={...authored.locations.L001,revealingHero33627:hero,revealResolved:false};
 game.pool=['L002','L003','L043'].map(id=>structuredClone(authored.locations[id]));
 game.inventory.Aldric=[{kind:'loot',id:'LT145',key:'loot:LT145',qty:1}];
 const turn={round:4,turnHero:hero,actions:{Aldric:2},startSeqByHero:{Aldric:1},pendingByHero:{}};
 assert.ok(tome.note(game,hero,turn,'1,0',claim));
 assert.deepEqual(tome.offers(game,turn,{}),[]);
 game.tiles['1,0'].revealResolved=true;
 assert.deepEqual(tome.offers(game,turn,{Aldric:{kind:'search'}}),[]);
 turn.pendingByHero.Aldric=true;
 assert.deepEqual(tome.offers(game,turn,{}),[]);
 turn.pendingByHero.Aldric=false;
 const token=tome.offers(game,turn,{})[0][tome.privateKey].token;
 const choice=(selection,at=token)=>tome.apply(game,hero,turn,{},{tomeToken1061:at,choice:selection},claim);
 assert.ok(choice('inspect').changed);
 assert.ok(choice('keep').changed);
 assert.ok(choice('keep').duplicate);
 assert.deepEqual(game.pool.map(tile=>tile.id),['L002','L003','L043']);
 assert.ok(tome.note(game,hero,turn,'1,0',claim));
 const next=tome.offers(game,turn,{})[0][tome.privateKey].token;
 assert.notEqual(next,token);
 assert.ok(choice('inspect').error);
 assert.ok(choice('decline',next).changed);
 assert.deepEqual(game.pool.map(tile=>tile.id),['L002','L003','L043']);
 assert.equal(game.inventory.Aldric[0].qty,1);
 assert.equal(turn.actions.Aldric,2);
});

const compass=require('../server/compass-explore-1061.js');
test('Explorer’s Compass replaces a room-drawn Location with the server’s next legal card once per round', {timeout:25000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-compass-')),players=[];
 let server;
 try{
  const game=fixture();game.campaign.currentQuest='Q003';game.campaign.downtime=false;
  game.tiles={'0,0':structuredClone(authored.locations.L000)};
  game.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>structuredClone(authored.locations[id]));
  game.inventory.Aldric=[{kind:'loot',id:'LT136',key:'loot:LT136',qty:1}];
  await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await launch(dir);
  const owner=await connect(server.port,'Aldric'),peer=await connect(server.port,'Lyra');players.push(owner,peer);
  const request=async(player,type,data,from)=>{
   const mark=player.send(type,{hero:'Aldric',round:4,questEpoch33626:epoch,...data},from);
   const reply=await player.wait(mark,packet=>[`${type}_ACK`,`${type}_REJECTED`].includes(packet.type)&&packet.data.id===data.id);
   return {ok:reply.type===`${type}_ACK`,...reply.data};
  };
  const explore=(player,data,from)=>request(player,'EXPLORATION_COMMAND',data,from);
  assert.ok((await request(owner,'TURN_COMMAND',{id:'claim',op:'CLAIM_TURN'})).ok);
  assert.equal((await explore(owner,{id:'early',op:compass.operation,compassToken1061:'none'})).ok,false);
  const draw=await explore(owner,{id:'draw',op:'EXPLORE_DRAW',origin:{x:8,y:8},validTileIds:['L043'],preferredTileId:'L043'});
  assert.ok(draw.ok,draw.reason);
  assert.equal(draw.result.pending.tile.id,'L002');assert.equal(draw.turn.actions.Aldric,2);
  assert.equal(draw.result.pending.skipped,undefined);
  assert.deepEqual((await savedState(dir)).explorationAuthority3305.pendingByHero.Aldric.skipped.map(tile=>tile.id),['L005']);
  assert.equal(draw.result.pending[compass.privateKey],undefined);
  const choice=draw.exploration.pendingByHero.Aldric[compass.privateKey];
  assert.deepEqual(Object.keys(choice),['token']);
  const replace={op:compass.operation,compassToken1061:choice.token,tileId:'L043'};
  assert.equal((await explore(peer,{...replace,id:'wrong-player'},'Aldric')).ok,false);
  assert.equal((await explore(owner,{id:'legacy-replace',op:'EXPLORE_REPLACE',tileId:'L043',discardOld:true})).ok,false);
  assert.ok(!JSON.stringify(peer.packets).includes(choice.token));
  const debug=await fetch(`http://127.0.0.1:${server.port}/api/debug/events`);
  assert.ok(!(await debug.text()).includes(choice.token));

  await server.stop();server=await launch(dir);
  const stranger=await connect(server.port,'Aldric');players.push(stranger);
  assert.equal(stranger.joined.type,'JOIN_DENIED');
  const restored=await connect(server.port,'Aldric',owner.token);players.push(restored);
  const peekAt=restored.send('REQUEST_EXPLORATION_STATE');
  const peek=await restored.wait(peekAt,packet=>packet.type==='EXPLORATION_STATE');
  assert.deepEqual(peek.data.pendingByHero.Aldric[compass.privateKey],choice);
  const used=await explore(restored,{...replace,id:'replace'});
  assert.ok(used.ok,used.reason);assert.equal(used.turn.actions.Aldric,2);
  const next=used.exploration.pendingByHero.Aldric;
  assert.equal(next.tile.id,'L001');assert.equal(next.skipped,undefined);
  assert.deepEqual((await savedState(dir)).explorationAuthority3305.pendingByHero.Aldric.skipped.map(tile=>tile.id),['L005','L009']);
  assert.equal(next[compass.privateKey],undefined);
  assert.equal(used.exploration.explorationDiscard3304,undefined);
  assert.deepEqual((await savedState(dir)).game.explorationDiscard3304.map(tile=>tile.id),['L002']);
  assert.equal((await explore(restored,{...replace,id:'repeat'})).result.duplicate,true);
  const state=(await restored.state()).data.game;
  const place=scoutKit.legalPlacements(state,authored.locations.L001,{x:0,y:0})[0];
  assert.ok((await explore(restored,{id:'place',op:'EXPLORE_PLACE',tileId:'L001',...place})).ok);
  const after=(await restored.state()).data.game;
  assert.ok(Object.values(after.tiles).some(tile=>tile.id==='L001'));
  assert.equal(after.inventory.Aldric[0].qty,1);
  assert.deepEqual(after.explorationDiscard3304,[]);
  assert.deepEqual((await savedState(dir)).game.explorationDiscard3304.map(tile=>tile.id),['L002']);
  const again=await explore(restored,{id:'another-draw',op:'EXPLORE_DRAW'});
  assert.ok(again.ok,again.reason);assert.equal(again.turn.actions.Aldric,1);
  assert.equal(again.exploration.pendingByHero.Aldric[compass.privateKey],undefined);
  assert.equal((await explore(restored,{...replace,id:'expired'})).ok,false);
 }finally{
  for(const p of players)p.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Compass can follow Scout’s Kit but transfer cannot reuse the same Relic that round',()=>{
 const game=fixture(),origin={x:0,y:0},claim='scout-owner';
 game.campaign.currentQuest='Q003';game.campaign.downtime=false;
 game.tiles={'0,0':structuredClone(authored.locations.L000)};
 game.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>structuredClone(authored.locations[id]));
 const relic={kind:'loot',id:'LT136',key:'loot:LT136',qty:1};
 game.inventory.Aldric=[{kind:'loot',id:'LT027',key:'loot:LT027',qty:1},relic];
 const turn={round:4,actions:{Aldric:1},startSeqByHero:{Aldric:1,Lyra:1}};
 const {pending:scouting}=scoutKit.start(game,'Aldric',turn,origin,'loot:LT027',claim);
 const scoutToken1061=scouting[scoutKit.privateKey].token;
 const {pending}=scoutKit.choose(game,'Aldric',turn,scouting,{scoutToken1061,tileId:'L001'},claim);
 assert.ok(compass.offer(game,pending,'Aldric',turn,claim));
 const compassToken1061=pending[compass.privateKey].token;
 assert.ok(compass.replace(game,pending,'Aldric',turn,origin,{compassToken1061},claim).changed);
 assert.equal(pending.tile.id,'L003');
 assert.deepEqual(game.explorationDiscard3304.map(tile=>tile.id),['L002','L001']);
 game.inventory.Lyra=[game.inventory.Aldric.pop()];
 const borrowed={kind:'explore',hero:'Lyra',round:4,tile:authored.locations.L036,origin,skipped:[],verifiedExplore1061:true};
 game.pool=game.pool.filter(tile=>tile.id!=='L036');
 assert.equal(compass.offer(game,borrowed,'Lyra',turn,'receiver'),false);
 assert.ok(compass.offer(game,{...borrowed,round:5},'Lyra',{...turn,round:5},'receiver'));
});

test('Battlefield Assessment commits its exact Aldric card and normal Reveal from the room deck', {timeout:25000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-assessment-')),players=[];
 let server;
 try{
  const game=fixture(),card={id:'H001-017',uid:'assessment-copy',name:'Battlefield Assessment',cost:1,speed:'Action'};
  game.campaign.currentQuest='Q003';game.campaign.downtime=false;game.heroHand=[card];
  game.tiles={'0,0':structuredClone(authored.locations.L000)};
  game.tiles['0,0'].enemies=[{id:'E001',hp:4,max:4,type:'Raider',name:'Goblin Raider',conditions:[]}];
  game.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>structuredClone(authored.locations[id]));
  game.inventory.Aldric=['LT136','LT145'].map(id=>({kind:'loot',id,key:`loot:${id}`,qty:1}));
  await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await launch(dir);
  const owner=await connect(server.port,'Aldric'),peer=await connect(server.port,'Lyra');players.push(owner,peer);
  const request=async(player,type,data,from)=>{
   const mark=player.send(type,{hero:'Aldric',round:4,questEpoch33626:epoch,...data},from);
   const reply=await player.wait(mark,packet=>[`${type}_ACK`,`${type}_REJECTED`].includes(packet.type)&&packet.data.id===data.id);
   return {ok:reply.type===`${type}_ACK`,...reply.data};
  };
  const explore=(player,data,from)=>request(player,'EXPLORATION_COMMAND',data,from);
  assert.ok((await request(owner,'TURN_COMMAND',{id:'claim-assessment',op:'CLAIM_TURN'})).ok);
  assert.equal((await request(owner,'TURN_COMMAND',{id:'last-assessment',op:'ADJUST_ACTIONS',delta:-2})).turn.actions.Aldric,1);
  const play={id:'assessment',op:'EXPLORE_BATTLEFIELD_ASSESSMENT_1061',cardUid:card.uid,tileId:'L043',origin:{x:7,y:7},actionCost:0};
  assert.equal((await explore(peer,play,'Aldric')).ok,false);
  assert.equal((await explore(owner,{...play,id:'wrong-card',cardUid:'another-copy'})).ok,false);
  const before=(await owner.state()).data.game;
  assert.equal(before.actions,1);assert.deepEqual(before.heroHand,[card]);
  const selected=await explore(owner,play);
  assert.ok(selected.ok,selected.reason);assert.equal(selected.turn.actions.Aldric,0);
  assert.equal(selected.result.pending.tile.id,'L002');
  assert.equal(selected.result.pending.skipped,undefined);
  assert.deepEqual((await savedState(dir)).explorationAuthority3305.pendingByHero.Aldric.skipped.map(tile=>tile.id),['L005']);
  assert.equal(selected.exploration.pendingByHero.Aldric[compass.privateKey],undefined);
  assert.ok(!JSON.stringify(selected).includes('cardRevealClaim1061'));
  const after=(await owner.state()).data.game;
  assert.deepEqual(after.heroHand,[]);assert.deepEqual(after.heroDiscard,[card]);
  assert.deepEqual(after.hero,{x:0,y:0});

  await server.stop();server=await launch(dir);
  const unauthenticated=await connect(server.port,'Aldric');players.push(unauthenticated);
  assert.equal(unauthenticated.joined.type,'JOIN_DENIED');
  const restored=await connect(server.port,'Aldric',owner.token);players.push(restored);
  assert.equal((await explore(restored,play)).duplicate,true);
  const placement=scoutKit.legalPlacements(after,authored.locations.L002,{x:0,y:0})[0];
  assert.equal((await explore(restored,{id:'wrong-location',op:'EXPLORE_PLACE',tileId:'L043',...placement})).ok,false);
  const placed=await explore(restored,{id:'placed-assessment',op:'EXPLORE_PLACE',tileId:'L002',...placement});
  assert.ok(placed.ok,placed.reason);assert.equal(placed.turn.actions.Aldric,0);
  await delay(40);
  assert.equal((await restored.state()).data.game.roomAuthority3300.turnHero,'Aldric');
  const beforeReveal=restored.packets.length;
  const revealed=await explore(restored,{id:'reveal-assessment',op:'REVEAL_RESOLVE',tileKey:`${placement.x},${placement.y}`});
  assert.ok(revealed.ok,revealed.reason);
  assert.deepEqual(revealed.exploration.tomeOffers1061,[]);
  await restored.wait(beforeReveal,packet=>packet.type==='TURN_STATE'&&packet.data.passed?.Aldric===true);
  const final=(await restored.state()).data.game;
  assert.ok(Object.values(final.tiles).some(tile=>tile.id==='L002'&&tile.revealResolved));
  assert.equal(final.passedHeroes32521.Aldric,true);
  assert.deepEqual(final.heroDiscard,[card]);assert.deepEqual(final.hero,{x:0,y:0});
 }finally{
  for(const player of players)player.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Rowan Scout Ahead spends its exact held card on a private legal draw and one connected Reveal', {timeout:25000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-rowan-scout-')),players=[];
 let server;
 try{
  const game=fixture(),card={id:'H005-013',uid:'rowan-scout-copy',name:'Scout Ahead',cost:1,speed:'Action'};
  game.partyHeroes=['Rowan','Lyra'];game.activeHero='Rowan';
  game.heroRuntimeStates={Rowan:{hp:8,maxHp:8,x:0,y:0,actions:0,conditions:[],hand:[card],deck:[],discard:[]}};
  game.inventory.Rowan=[];game.equipped.Rowan={Accessory:[]};game.xp.Rowan=0;
  game.campaign.currentQuest='Q003';game.campaign.downtime=false;
  game.tiles={'0,0':structuredClone(authored.locations.L000)};
  game.pool=['L005','L002','L009','L001','L003','L017','L036','L043'].map(id=>structuredClone(authored.locations[id]));
  const file=path.join(dir,room+'.json');
  await fs.writeFile(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await launch(dir);
  const owner=await connect(server.port,'Rowan'),peer=await connect(server.port,'Lyra');players.push(owner,peer);
  const request=async(player,type,data,from)=>{
   const mark=player.send(type,{hero:'Rowan',round:4,questEpoch33626:epoch,...data},from);
   const reply=await player.wait(mark,packet=>[`${type}_ACK`,`${type}_REJECTED`].includes(packet.type)&&packet.data.id===data.id);
   return {ok:reply.type===`${type}_ACK`,...reply.data};
  };
  const explore=(player,data,from)=>request(player,'EXPLORATION_COMMAND',data,from);
  assert.ok((await request(owner,'TURN_COMMAND',{id:'claim-rowan',op:'CLAIM_TURN'})).ok);
  assert.equal((await request(owner,'TURN_COMMAND',{id:'last-rowan',op:'ADJUST_ACTIONS',delta:-2})).turn.actions.Rowan,1);
  const play={id:'rowan-scout',op:'EXPLORE_ROWAN_SCOUT_AHEAD_1061',cardUid:card.uid,tileId:'L043',origin:{x:7,y:7},actionCost:0};
  assert.equal((await explore(peer,play,'Rowan')).ok,false);
  assert.equal((await explore(owner,{...play,id:'wrong-rowan-card',cardUid:'wrong-copy'})).ok,false);
  assert.deepEqual((await owner.state()).data.game.heroRuntimeStates.Rowan.hand,[card]);
  const chosen=await explore(owner,play);
  assert.ok(chosen.ok,chosen.reason);
  assert.equal(chosen.turn.actions.Rowan,0);
  assert.equal(chosen.exploration.pendingByHero.Rowan.tile.id,'L002');
  assert.equal(chosen.exploration.pendingByHero.Rowan.skipped,undefined);
  assert.deepEqual((await savedState(dir)).explorationAuthority3305.pendingByHero.Rowan.skipped.map(tile=>tile.id),['L005']);
  assert.equal(chosen.exploration.pendingByHero.Rowan.cardRevealClaim1061,undefined);
  const peerProjection=await peer.state();
  assert.equal(peerProjection.data.explorationAuthority3305.pendingByHero.Rowan,undefined);
  assert.ok(peer.packets.filter(packet=>packet.type==='EXPLORATION_STATE').every(packet=>!packet.data.pendingByHero?.Rowan));
  assert.ok(!JSON.stringify(peer.packets).includes('cardRevealClaim1061'));
  assert.equal((await explore(owner,{...play,cardUid:'wrong-copy'})).ok,false);
  assert.equal((await explore(owner,play)).duplicate,true);

  await server.stop();server=await launch(dir);
  const unauth=await connect(server.port,'Rowan');players.push(unauth);
  assert.equal(unauth.joined.type,'JOIN_DENIED');
  const restored=await connect(server.port,'Rowan',owner.token);players.push(restored);
  const held=(await restored.state()).data;
  assert.deepEqual(held.game.heroRuntimeStates.Rowan.discard,[card]);
  const pending=held.explorationAuthority3305.pendingByHero.Rowan;
  assert.equal(pending.tile.id,'L002');
  const placement=scoutKit.legalPlacements(held.game,authored.locations.L002,{x:0,y:0})[0];
  const place={id:'rowan-place',op:'EXPLORE_PLACE',tileId:pending.tile.id,...placement};
  assert.equal((await explore(restored,{...place,id:'wrong-rowan-location',tileId:'L043'})).ok,false);
  const placed=await explore(restored,place);
  assert.ok(placed.ok,placed.reason);
  assert.equal(placed.turn.actions.Rowan,0);
  const tileKey=`${placement.x},${placement.y}`;
  const revealed=await explore(restored,{id:'rowan-reveal',op:'REVEAL_RESOLVE',tileKey});
  assert.ok(revealed.ok,revealed.reason);
  const offer=revealed.exploration.rowanTrailblazer.rowanTrailblazerOffer1061;
  assert.equal(offer.cards,null);
  const observer=await connect(server.port,'Lyra',peer.token);players.push(observer);
  const spy=observer.send('REQUEST_EXPLORATION_STATE');
  const seen=await observer.wait(spy,packet=>packet.type==='EXPLORATION_STATE');
  assert.equal(seen.data.rowanTrailblazer?.rowanTrailblazerOffer1061,undefined);
  const beforeOrder=(await savedState(dir)).game.pool.map(tile=>tile.id);
  const choice={op:'EXPLORE_ROWAN_TRAILBLAZER_1061',trailblazerToken1061:offer.token};
  const peerBeforeInspect=observer.packets.length;
  const inspected=await explore(restored,{...choice,id:'trail-inspect',choice:'inspect'});
  assert.ok(inspected.ok,inspected.reason);
  assert.deepEqual(inspected.exploration.rowanTrailblazer.rowanTrailblazerOffer1061.cards.map(tile=>tile.id),beforeOrder.slice(0,1));
  const peerAfterInspect=await observer.wait(peerBeforeInspect,packet=>packet.type==='EXPLORATION_STATE'&&packet.data.reason===choice.op.toLowerCase());
  assert.equal(peerAfterInspect.data.rowanTrailblazer?.rowanTrailblazerOffer1061,undefined);
  assert.ok(!JSON.stringify(peerAfterInspect).includes(offer.token));
  const ordered=await explore(restored,{...choice,id:'trail-bottom',choice:'bottom'});
  assert.ok(ordered.ok,ordered.reason);
  assert.deepEqual(ordered.exploration.pool,[]);
  assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id),[...beforeOrder.slice(1),beforeOrder[0]]);
  assert.equal((await explore(restored,{...choice,id:'trail-replay',choice:'bottom'})).result.duplicate,true);
  const final=(await restored.state()).data.game;
  assert.equal(final.tiles[tileKey].id,'L002');
  assert.equal(final.tiles[tileKey].revealResolved,true);
  assert.deepEqual(final.heroRuntimeStates.Rowan.discard,[card]);
  assert.equal(final.heroRuntimeStates.Rowan.actions,0);
  assert.deepEqual({x:final.heroRuntimeStates.Rowan.x,y:final.heroRuntimeStates.Rowan.y},{x:0,y:0});
 }finally{
  for(const player of players)player.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

const commanding=require('../server/commanding-view-1061.js');
test('Fallen Watchtower reveals one face-down choice privately, with the deck order and Tome preserved', {timeout:25000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-commanding-view-')),players=[];
 let server;
 try{
  const game=fixture();game.campaign.currentQuest='Q003';game.campaign.downtime=false;
  game.tiles={'0,0':structuredClone(authored.locations.L000),'1,0':structuredClone(authored.locations.L003)};
  game.hero={x:1,y:0};game.pool=['L017','L002','L001','L036','L043'].map(id=>structuredClone(authored.locations[id]));
  game.inventory.Aldric=[{kind:'loot',id:'LT145',key:'loot:LT145',qty:1}];
  await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await launch(dir);
  const owner=await connect(server.port,'Aldric'),peer=await connect(server.port,'Lyra');players.push(owner,peer);
  const request=async(player,type,data,from)=>{
   const mark=player.send(type,{hero:'Aldric',round:4,questEpoch33626:epoch,...data},from);
   const reply=await player.wait(mark,packet=>[`${type}_ACK`,`${type}_REJECTED`].includes(packet.type)&&packet.data.id===data.id);
   return {ok:reply.type===`${type}_ACK`,...reply.data};
  };
  const explore=(player,data,from)=>request(player,'EXPLORATION_COMMAND',data,from);
  const choose=(player,id,data,from)=>explore(player,{id,op:commanding.operation,...data},from);
  const offer=reply=>reply.exploration.commandingViewOffers1061?.find(row=>row.hero==='Aldric')?.[commanding.privateKey];
  assert.ok((await request(owner,'TURN_COMMAND',{id:'claim-view',op:'CLAIM_TURN'})).ok);
  assert.equal((await request(owner,'TURN_COMMAND',{id:'last-watchtower-action',op:'ADJUST_ACTIONS',delta:-2})).turn.actions.Aldric,1);
  assert.equal((await choose(owner,'early-view',{viewToken1061:'fake',choice:'inspect',slot:1})).ok,false);
  const draw=await explore(owner,{id:'draw-watchtower',op:'EXPLORE_DRAW'});
  assert.ok(draw.ok);assert.equal(draw.result.pending.tile.id,'L017');assert.equal(draw.turn.actions.Aldric,0);
  const placement=scoutKit.legalPlacements(game,authored.locations.L017,game.hero)[0];
  const placed=await explore(owner,{id:'place-watchtower',op:'EXPLORE_PLACE',tileId:'L017',...placement});
  assert.ok(placed.ok,placed.reason);assert.equal(offer(placed),undefined);
  await delay(40);
  assert.equal((await owner.state()).data.game.roomAuthority3300.turnHero,'Aldric');
  const revealed=await explore(owner,{id:'reveal-watchtower',op:'REVEAL_RESOLVE',tileKey:`${placement.x},${placement.y}`});
  assert.ok(revealed.ok,revealed.reason);
  assert.deepEqual(revealed.exploration.pool,[]);
  const deck=(await savedState(dir)).game.pool.map(tile=>tile.id),ready=offer(revealed);
  assert.deepEqual(Object.keys(ready),['token','count','card','stale']);
  assert.equal(ready.card,null);assert.equal(ready.count,deck.length);
  assert.deepEqual(revealed.exploration.tomeOffers1061,[]);
  const selection={viewToken1061:ready.token,choice:'inspect',slot:2};
  assert.equal((await choose(peer,'wrong-player',selection,'Aldric')).ok,false);
  assert.equal((await choose(owner,'invalid-slot',{...selection,slot:99})).ok,false);
  assert.ok(!JSON.stringify(peer.packets).includes(ready.token));
  assert.ok(!JSON.stringify(await peer.state()).includes(commanding.key));
  const seen=await choose(owner,'look',selection);
  assert.ok(seen.ok,seen.reason);assert.equal(offer(seen).card.id,deck[1]);
  assert.deepEqual(seen.exploration.pool,[]);
  assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id),deck);
  assert.equal((await choose(owner,'second-look',{...selection,slot:1})).ok,false);
  assert.equal((await choose(owner,'same-look',selection)).result.duplicate,true);

  await server.stop();server=await launch(dir);
  const wrong=await connect(server.port,'Aldric');players.push(wrong);
  assert.equal(wrong.joined.type,'JOIN_DENIED');
  const restored=await connect(server.port,'Aldric',owner.token);players.push(restored);
  const at=restored.send('REQUEST_EXPLORATION_STATE');
  const restoredState=await restored.wait(at,packet=>packet.type==='EXPLORATION_STATE');
  assert.deepEqual(offer({exploration:restoredState.data}),offer(seen));
  const closed=await choose(restored,'return-unrevealed',{viewToken1061:ready.token,choice:'close'});
  assert.ok(closed.ok,closed.reason);assert.equal(offer(closed),undefined);
  assert.deepEqual(closed.exploration.pool,[]);
  assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id),deck);
  assert.equal(closed.turn.actions.Aldric,0);
  assert.ok(closed.exploration.tomeOffers1061[0][tome.privateKey].token);
  assert.equal(closed.exploration.tiles[`${placement.x},${placement.y}`].id,'L017');
 }finally{
  for(const player of players)player.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

const lyraCards=require('../server/lyra-location-cards-1061.js');
const oldRangerSignal=require('../server/old-ranger-signal-1061.js');
test('Old Ranger Signal completes the paid Search and offers the first legal Location only to its owner', {timeout:25000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-old-ranger-')),players=[];
 let server;
 try{
  const game=fixture();game.campaign.currentQuest='Q002';game.campaign.downtime=false;
  game.hero={x:1,y:0};
  game.tiles={'0,0':structuredClone(authored.locations.L000),'1,0':structuredClone(authored.locations.L003)};
  game.pool=['L013','L010','L001','L007','L047'].map(id=>structuredClone(authored.locations[id]));
  game.searchDeck=[{id:'SD021',name:'Old Ranger Signal',elig:['Forest','Outpost','Hills']}];
  game.lootDeck=['LT123','LT001','LT001'];
  await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await launch(dir);
  const owner=await connect(server.port,'Aldric'),peer=await connect(server.port,'Lyra');players.push(owner,peer);
  const request=async(player,type,data,from)=>{
   const mark=player.send(type,{hero:'Aldric',round:4,questEpoch33626:epoch,...data},from);
   const reply=await player.wait(mark,packet=>[type+'_ACK',type+'_REJECTED'].includes(packet.type)&&packet.data.id===data.id);
   return {ok:reply.type===type+'_ACK',...reply.data};
  };
  const explore=(player,data,from)=>request(player,'EXPLORATION_COMMAND',data,from);
  const search={op:'SEARCH_DRAW',tileKey:'1,0',eligibleCardIds:['SD021']};
  const claim=await request(owner,'TURN_COMMAND',{id:'signal-claim',op:'CLAIM_TURN'});
  assert.ok(claim.ok,claim.reason);
  assert.equal((await request(owner,'TURN_COMMAND',{id:'signal-last-action',op:'ADJUST_ACTIONS',delta:-2})).turn.actions.Aldric,1);
  assert.equal((await explore(owner,{id:'signal-without-search',op:'SEARCH_RESOLVE'})).ok,false);
  assert.equal((await explore(owner,{...search,id:'signal-remote-tile',tileKey:'0,0'})).ok,false);
  const free=await explore(owner,{...search,id:'signal-unearned-free',free:true,consumeSearch:false});
  assert.equal(free.result.noEligible,true);assert.equal(free.turn.actions.Aldric,1);
  const cancelledDraw=await explore(owner,{...search,id:'signal-draw-cancelled'});
  assert.equal(cancelledDraw.result.pending.card.id,'SD021');
  const cancelled=await explore(owner,{id:'signal-cancel',op:'SEARCH_CANCEL'});
  assert.equal(cancelled.turn.actions.Aldric,1);assert.equal(cancelled.exploration.tiles['1,0'].searchCount,0);
  assert.deepEqual(cancelled.exploration.pool,[]);
  assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id),game.pool.map(tile=>tile.id));
  const draw=await explore(owner,{...search,id:'signal-draw',eligibleCardIds:[],consumeSearch:false});
  assert.equal(draw.result.pending.card.id,'SD021');assert.equal(draw.turn.actions.Aldric,0);

  const mark=peer.packets.length;
  const resolve={id:'signal-resolve',op:'SEARCH_RESOLVE',preferredTileId:'L001'};
  const signal=await explore(owner,resolve);
  assert.ok(signal.ok,signal.reason);assert.deepEqual(signal.result.oldRangerSignal1061,{placement:true});
  assert.equal(signal.exploration.tiles['1,0'].searchCount,1);
  assert.equal(signal.turn.actions.Aldric,0);
  const pending=signal.exploration.pendingByHero.Aldric;
  assert.equal(pending.tile.id,'L010');assert.equal(pending.skipped,undefined);
  assert.equal(pending.cardRevealClaim1061,undefined);
  const saved=JSON.parse(await fs.readFile(path.join(dir,room+'.json'),'utf8'));
  assert.deepEqual(saved.state.explorationAuthority3305.pendingByHero.Aldric.skipped.map(tile=>tile.id),['L013']);
  const redacted=await peer.wait(mark,packet=>packet.type==='EXPLORATION_STATE'&&packet.data.seq===signal.exploreSeq);
  assert.deepEqual(redacted.data.pendingByHero.Aldric,{kind:'explore',hero:'Aldric',round:4});
  assert.deepEqual((await peer.state()).data.explorationAuthority3305.pendingByHero.Aldric,redacted.data.pendingByHero.Aldric);
  assert.equal((await explore(owner,resolve)).duplicate,true);
  const placement=scoutKit.legalPlacements(game,authored.locations.L010,game.hero)[0];
  const place={op:'EXPLORE_PLACE',tileId:'L010',...placement};
  assert.equal((await explore(peer,{...place,id:'signal-foreign'},'Aldric')).ok,false);
  assert.equal((await explore(owner,{...place,id:'signal-direct',op:'EXPLORE_DIRECT_PLACE'})).ok,false);
  assert.equal((await explore(owner,{...place,id:'signal-wrong-tile',tileId:'L001'})).ok,false);
  assert.equal((await explore(owner,{...place,id:'signal-wrong-place',x:99})).ok,false);

  await server.stop();server=await launch(dir);
  const wrong=await connect(server.port,'Aldric');players.push(wrong);assert.equal(wrong.joined.type,'JOIN_DENIED');
  const restored=await connect(server.port,'Aldric',owner.token);players.push(restored);
  const resume=await restored.wait(restored.send('REQUEST_EXPLORATION_STATE'),packet=>packet.type==='EXPLORATION_STATE');
  assert.deepEqual(resume.data.pendingByHero.Aldric,pending);
  const claimed=await explore(restored,{...place,id:'signal-place'});
  assert.ok(claimed.ok,claimed.reason);assert.equal(claimed.result.placed.tile.id,'L010');
  assert.deepEqual(claimed.result.oldRangerReward1061,{loot:'LT001',scatteredSupplies:true});
  assert.deepEqual(claimed.resource.resources.lootDeck,['LT123']);
  assert.deepEqual(claimed.resource.resources.inventory.Aldric,[{kind:'loot',id:'LT001',key:'loot:LT001',qty:2}]);
  assert.deepEqual(claimed.exploration.pool,[]);
  assert.deepEqual((await savedState(dir)).game.pool.map(tile=>tile.id).sort(),['L001','L007','L013','L047']);
  assert.equal(claimed.turn.actions.Aldric,0);assert.equal(claimed.exploration.tomeOffers1061.length,0);
  assert.equal((await explore(restored,{...place,id:'signal-place'})).duplicate,true);
  assert.equal((await explore(restored,{...place,id:'signal-retry-place'})).ok,false);
  const placedKey=claimed.result.placed.tileKey;
  assert.ok((await explore(restored,{id:'signal-reveal',op:'REVEAL_RESOLVE',tileKey:placedKey})).ok);
  const after=(await restored.state()).data.game;
  assert.deepEqual(after.hero,game.hero);
  assert.equal(after.inventory.Aldric[0].qty,2);
  assert.equal(after.tiles[placedKey].revealResolved,true);
 }finally{
  for(const player of players)player.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Old Ranger Signal fails cleanly without a connection and uses the newly revealed Location for the Loot check',()=>{
 const game=fixture();game.tiles={'0,0':structuredClone(authored.locations.L010)};
 game.lootDeck=['LT123','LT001'];
 assert.equal(oldRangerSignal.reward(game,'Aldric',authored.locations.L001,()=>0),null);
 assert.deepEqual(game.lootDeck,['LT123','LT001']);
 game.pool=['L013','L017'].map(id=>structuredClone(authored.locations[id]));
 const before=game.pool.map(tile=>tile.id);
 let shuffles=0;
 assert.equal(oldRangerSignal.reserve(game,'Aldric',{round:4},game.hero,'claim',pool=>{shuffles++;return pool.slice().reverse()}),null);
 assert.equal(shuffles,1);assert.deepEqual(game.pool.map(tile=>tile.id),before.reverse());
 assert.deepEqual(oldRangerSignal.reward(game,'Aldric',authored.locations.L010,()=>0),{loot:null,scatteredSupplies:true});
 assert.deepEqual(game.lootDeck,['LT123']);assert.equal(game.inventory.Aldric[0].qty,1);
});

test('Lyra’s Scout Ahead and Case the Area use exact room choices and no additional Explore Actions', {timeout:25000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-lyra-reveals-')),players=[];
 let server;
 try{
  const game=fixture();game.campaign.currentQuest='Q003';game.campaign.downtime=false;
  game.tiles={'0,0':structuredClone(authored.locations.L000)};Object.assign(game.lyra,{x:0,y:0,stealth:true});
  game.pool=['L005','L001','L002','L009','L003','L017','L036','L043'].map(id=>structuredClone(authored.locations[id]));
  game.lyraHand=[{id:'H002-012',uid:'scout',name:'Scout Ahead'},{id:'H002-019',uid:'case',name:'Case the Area'}];
  game.lyraDeck=Array.from({length:6},(_,i)=>({id:'H002-001',uid:`draw-${i+1}`,name:`Draw ${i+1}`}));
  game.encDeck=Array.from({length:4},(_,i)=>({id:`EN00${i+1}`,name:`Encounter ${i+1}`}));
  await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await launch(dir);
  const peer=await connect(server.port,'Aldric'),owner=await connect(server.port,'Lyra');players.push(peer,owner);
  const request=async(player,type,data,from)=>{
   const mark=player.send(type,{hero:'Lyra',round:4,questEpoch33626:epoch,...data},from);
   const reply=await player.wait(mark,packet=>[`${type}_ACK`,`${type}_REJECTED`].includes(packet.type)&&packet.data.id===data.id);
   return {ok:reply.type===`${type}_ACK`,...reply.data};
  };
  const explore=(player,data,from)=>request(player,'EXPLORATION_COMMAND',data,from);
  let actions=2;
  async function place(player,id){
   const at=player.send('REQUEST_EXPLORATION_STATE');
   const {data:projection}=await player.wait(at,p=>p.type==='EXPLORATION_STATE');
   const pending=projection.pendingByHero.Lyra,state=(await player.state()).data.game;
   const placement=scoutKit.legalPlacements(state,pending.tile,{x:0,y:0})[0];assert.ok(placement);
   const placed=await explore(player,{id:`place-${id}`,op:'EXPLORE_PLACE',tileId:pending.tile.id,...placement});
   assert.ok(placed.ok,placed.reason);assert.equal(placed.turn.actions.Lyra,actions);
   const revealed=await explore(player,{id:`reveal-${id}`,op:'REVEAL_RESOLVE',tileKey:`${placement.x},${placement.y}`});
   assert.ok(revealed.ok,revealed.reason);return {revealed,pending};
  }
  assert.ok((await request(owner,'TURN_COMMAND',{id:'claim-lyra',op:'CLAIM_TURN'})).ok);
  const scout={id:'play-scout',op:lyraCards.operation,cardUid:'scout',mode:'both',tileId:'L043'};
  assert.equal((await explore(peer,scout,'Lyra')).ok,false);
  const drawn=await explore(owner,scout);
  assert.ok(drawn.ok,drawn.reason);assert.equal(drawn.turn.actions.Lyra,actions);
  assert.equal(drawn.result.pending.tile.id,'L001');
  const selection=drawn.exploration.pendingByHero.Lyra[lyraCards.choiceKey];
  assert.equal(selection.kind,'discard');assert.ok(selection.options.some(card=>card.uid==='draw-3'));
  assert.ok(!selection.options.some(card=>card.uid==='scout'));
  assert.ok(!JSON.stringify(peer.packets).includes(selection.token));
  assert.ok(!JSON.stringify(drawn.result).includes(selection.token));
  assert.equal((await explore(owner,{id:'skip-scout-discard',op:'EXPLORE_PLACE',tileId:'L001',x:0,y:-1,edges:{S:true}})).ok,false);
  await server.stop();server=await launch(dir);
  const restored=await connect(server.port,'Lyra',owner.token);players.push(restored);
  const discard={op:lyraCards.chooseOperation,lyraToken1061:selection.token,discardUid:'draw-3'};
  assert.equal((await explore(restored,{...discard,id:'discard-other',discardUid:'scout'})).ok,false);
  const discarded=await explore(restored,{...discard,id:'discard-drawn'});assert.ok(discarded.ok,discarded.reason);
  assert.equal(discarded.turn.actions.Lyra,actions);
  assert.equal((await explore(restored,{...discard,id:'discard-drawn-replay'})).result.duplicate,true);
  await place(restored,'scout');
  assert.ok((await request(restored,'TURN_COMMAND',{id:'use-another-action',op:'ADJUST_ACTIONS',delta:-1})).ok);
  actions=0;
  const casePlay=await explore(restored,{id:'play-case',op:lyraCards.operation,cardUid:'case',mode:'both'});
  assert.ok(casePlay.ok,casePlay.reason);assert.equal(casePlay.turn.actions.Lyra,actions);
  const encounter=casePlay.exploration.pendingByHero.Lyra[lyraCards.choiceKey];
  assert.equal(encounter.kind,'encounter');assert.deepEqual(encounter.options.map(card=>card.id),['EN001','EN002','EN003']);
  const returnEncounters={op:lyraCards.chooseOperation,lyraToken1061:encounter.token,order:[2,0,1]};
  assert.equal((await explore(restored,{...returnEncounters,id:'duplicate-encounter-slot',order:[2,2,1]})).ok,false);
  const returned=await explore(restored,{...returnEncounters,id:'return-top-three'});
  assert.ok(returned.ok,returned.reason);assert.deepEqual(returned.exploration.encDeck.map(card=>card.id),['EN003','EN001','EN002','EN004']);
  const first=await place(restored,'case-first');
  const continuation=first.revealed.exploration.lyraCaseOffer1061[lyraCards.caseOfferKey];assert.ok(continuation?.token);
  const again=await explore(restored,{id:'case-second',op:lyraCards.continueOperation,choice:'reveal',lyraToken1061:continuation.token});
  assert.ok(again.ok,again.reason);assert.equal(again.turn.actions.Lyra,0);
  const replay=await explore(restored,{id:'case-second-replay',op:lyraCards.continueOperation,choice:'reveal',lyraToken1061:continuation.token});
  assert.equal(replay.result.duplicate,true);
  const second=await place(restored,'case-second');assert.equal(second.revealed.exploration.lyraCaseOffer1061,null);
  assert.notEqual(first.pending.tile.id,second.pending.tile.id);
  const final=(await restored.state()).data.game;
  assert.deepEqual(final.lyraDiscard.map(card=>card.uid),['scout','draw-3','case']);
  assert.deepEqual({x:final.lyra.x,y:final.lyra.y},{x:0,y:0});
  assert.equal(Object.keys(final.tiles).length,4);
 }finally{
  for(const player of players)player.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

test('Lyra’s marked card Reveal preserves Actions and hand when its source is invalid',()=>{
 const game=fixture(),turn={round:4,actions:{Lyra:1},startSeqByHero:{Lyra:1}};
 game.campaign.currentQuest='Q003';game.campaign.downtime=false;Object.assign(game.lyra,{x:0,y:0,stealth:false});
 game.tiles={'0,0':structuredClone(authored.locations.L000)};game.pool=[structuredClone(authored.locations.L001)];
 game.lyraHand=[{id:'H002-012',uid:'scout',name:'Scout Ahead'}];
 const before=structuredClone(game),origin={x:0,y:0},request={id:'test',cardUid:'scout',mode:'both'};
 assert.ok(lyraCards.start(game,'Lyra',turn,origin,request,'owner',cards=>cards).error);
 assert.ok(lyraCards.start(game,'Aldric',turn,origin,{...request,mode:'reveal'},'owner',cards=>cards).error);
 assert.deepEqual(game,before);assert.equal(turn.actions.Lyra,1);
 game.lyra.stealth=true;game.lyraDeck=[{id:'H002-001',uid:'draw-one',name:'Quick Strike'}];
 const zones=structuredClone({lyraHand:game.lyraHand,lyraDeck:game.lyraDeck,lyraDiscard:game.lyraDiscard});
 const {pending}=lyraCards.start(game,'Lyra',turn,origin,request,'owner',cards=>cards);
 assert.equal(game.lyraHand[0].uid,'draw-one');
 assert.equal(lyraCards.abandon(game,pending),true);
 assert.deepEqual({lyraHand:game.lyraHand,lyraDeck:game.lyraDeck,lyraDiscard:game.lyraDiscard},zones);
});
