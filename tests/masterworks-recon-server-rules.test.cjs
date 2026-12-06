'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const net=require('node:net');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {createHash}=require('node:crypto');
const {setTimeout:delay}=require('node:timers/promises');
const WebSocket=require('ws');
const recon=require('../public/masterworks-recon-1061.js');
const prep=require('../public/masterworks-downtime-rules-1061.js');
const setup=require('../server/masterworks-recon-setup-1061.js');
const authored=require('../server/masterworks-recon-locations-1061.json');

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
   questStatus:{Q001:'Completed',Q002:'Available',Q003:'Available'},history:[outcome],lastQuestOutcome:outcome,masterworksDowntime1061:true,masterworksDowntimeAuthority1061:'recon-test'},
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

test('persisted Q002 and Q003 Reconnaissance setup signatures remain compatible',()=>{
 // Pin the actual pre-Portal pools: a mutable current catalogue cannot stand
 // in for an old saved reservation whose signature covers every card.
 const legacyPools={
  Q002:["L001","L003","L004","L007","L010","L013","L043","L047"],
  Q003:["L001","L002","L003","L005","L009","L017","L036","L043"],
 };
 const signatures={
  Q002:'842768d2057323400b87f92aaaed8ed37bd74c507c94eb6ff5b36f815a9ae2b6',
  Q003:'535c68ee89fc9aee597641c57af894090c4a6090380f00ff1d0a0ff250348481',
 };
 for(const [quest,signature] of Object.entries(signatures)){
  const game=fixture(),id='legacy-signature';
  game.campaign.instanceId32537=id;game.campaign.masterworksDowntimeAuthority1061=id;
  const token=prep.token(game),saved={setupId:'old-save',poolIds:legacyPools[quest]};
  const initial=setup.build(game,quest,saved);
  assert.equal(initial.error,undefined);
  assert.deepEqual(initial.setup.pool.map(tile=>tile.id),legacyPools[quest]);
  if(quest==='Q003'){
   assert.equal(setup.samePool(quest,legacyPools[quest]),false);
   assert.equal(initial.legacyPortal.id,'L049');
  }
  const offer=recon.inspect(game,'Aldric',{token,quest},initial);
  assert.equal(offer.error,undefined);
  assert.equal(createHash('sha256').update(game.campaign[recon.key].signature).digest('hex'),signature);
  assert.equal(recon.choose(game,'Aldric',{token,order:'keep'}).error,undefined);
  const restored=structuredClone(game),authority=setup.build(restored,quest,saved);
  assert.deepEqual(recon.consume(restored,authority.setup,authority),{consumed:true,quest});
 }
});

test('new Q003 Reconnaissance keeps one Portal but never previews it',()=>{
 const game=fixture(),quest='Q003',token=prep.token(game);
 const ids=['L049',...authored.poolIds.Q003.filter(id=>id!=='L049')];
 assert.equal(ids.length,9);
 assert.equal(setup.samePool(quest,ids),true);
 const authority=setup.build(game,quest,{setupId:'new-portal',poolIds:ids});
 assert.equal(authority.error,undefined);
 assert.equal(authority.legacyPortal,null);
 const offer=recon.inspect(game,'Aldric',{token,quest},authority);
 assert.equal(offer.error,undefined);
 assert.equal(offer.tiles.length,2);
 assert.ok(offer.tiles.every(tile=>tile.id!=='L049'));
 assert.equal(recon.choose(game,'Aldric',{token,order:'swap'}).error,undefined);
 const expected=ids.slice(),[i,j]=game.campaign[recon.key].indices;
 [expected[i],expected[j]]=[expected[j],expected[i]];
 assert.deepEqual(recon.consume(game,authority.setup,authority),{consumed:true,quest});
 assert.deepEqual(authority.setup.pool.map(tile=>tile.id),expected);
 assert.equal(authority.setup.pool.filter(tile=>tile.id==='L049').length,1);
});

test('Q001 Reconnaissance leaves a topmost Lookout fixed and opening Enemy instances intact',()=>{
 const game=fixture(),retry={quest:'Q001',day:1,outcome:'Failed'};
 Object.assign(game.campaign,{questStatus:{Q001:'Available'},history:[retry],lastQuestOutcome:retry});
 game.explorationDiscard3304=[authored.locations.L001];
 const token=prep.token(game),quest='Q001';
 const saved={setupId:'retry',poolIds:['L006',...authored.poolIds.Q001.filter(id=>id!=='L006')]};
 const authority=setup.build(game,quest,saved);
 assert.deepEqual(recon.inspect(game,'Aldric',{token,quest},authority).tiles.map(tile=>tile.id),['L001','L003']);
 assert.equal(recon.choose(game,'Aldric',{token,order:'swap'}).error,undefined);
 const next=authority.setup,enemies=[{type:'Raider',hp:6},{type:'Archer',hp:5}];
 next.tiles['0,0'].enemies=enemies;
 const stale=structuredClone(next);stale.tiles['0,0'].name='Unexpected board';
 assert.match(recon.consume(game,stale,authority).error,/reserved Quest setup/);
 assert.deepEqual(recon.consume(game,next,authority),{consumed:true,quest});
 assert.deepEqual(next.pool.slice(0,3).map(tile=>tile.id),['L006','L003','L001']);
 assert.equal(next.tiles['0,0'].enemies,enemies);
 assert.deepEqual(next.explorationDiscard3304,[]);
});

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
  const actual=(await savedState(dir)).game,[i,j]=saved.indices,expected=[...saved.privateSetup.poolIds];
  [expected[i],expected[j]]=[expected[j],expected[i]];
  assert.deepEqual(actual.pool.map(tile=>tile.id),expected);
  assert.deepEqual(begun.data.state.game.pool.map(tile=>tile.id),expected);
  assert.ok(actual.pool.every(tile=>tile.name!=='Client override'));
  assert.equal(actual.tiles['0,0'].name,'Stonebrook');
  assert.equal(actual.campaign.downtime,false);
  assert.ok(!JSON.stringify(begun).includes(recon.key));
 }finally{
  for(const player of players)player.socket.terminate();
  await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});

test('an older save retains its existing Location order and cannot reserve Reconnaissance without the capability',{timeout:15000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ascendance-recon-legacy-'));
 let server,player;
 try{
  const legacy=fixture();delete legacy.campaign.masterworksDowntimeAuthority1061;
  legacy.pool=[{id:'L004',name:'River Crossing'},{id:'L001',name:'Forest Path'}];
  await fs.writeFile(path.join(dir,room+'.json'),JSON.stringify({state:{game:legacy,adventureStarted32723:true}}));
  server=await launch(dir);player=await connect(server.port,'Aldric');
  const initial=await player.state();
  const denied=await player.command({id:'legacy-inspect',op:'INSPECT',quest:'Q002',token:prep.token(initial.data.game)});
  assert.equal(denied.type,'RECONNAISSANCE_1061_REJECTED');
  const final=(await player.state()).data.game;
  assert.deepEqual(final.pool,legacy.pool);
  assert.deepEqual(prep.state(final).receipts,[]);
  assert.equal(final.campaign[recon.key],undefined);
 }finally{
  player?.socket.terminate();await server?.stop();await fs.rm(dir,{recursive:true,force:true});
 }
});
