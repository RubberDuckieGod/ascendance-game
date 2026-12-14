'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const WebSocket=require('ws'),world=require('../public/enemy-world-v1074.js');
const root=path.resolve(__dirname,'..');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const clone=value=>structuredClone(value),round=3,hero='Aldric',peer='Lyra';
let active,port,storage;
const clients=[];

async function connect(room,role,token){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];
 ws.on('message',raw=>messages.push(JSON.parse(String(raw))));
 await once(ws,'open');
 clients.push(ws);
 const waitFor=async(at,predicate)=>{
  for(let n=0;n<400;n++){
   const found=messages.slice(at).find(predicate);
   if(found)return found;
   await pause(10);
  }
  throw Error('Expected room message: '+messages.slice(at).map(m=>m.type).join(', '));
 };
 const request=(type,data,predicate)=>{
  const at=messages.length;
  ws.send(JSON.stringify({room,from:role,type,data}));
  return waitFor(at,predicate);
 };
 await request('JOIN',token?{rejoinToken3321:token}:{},m=>m.type==='ROOM_STATE');
 const credential=(await waitFor(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 assert.ok(credential);
 const command=(type,op,id,data={})=>request(type,{hero:role,round,id,op,...data},m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type));
 return {ws,credential,command,
  state:async()=>(await request('REQUEST_STATE',{},m=>m.type==='ROOM_STATE')).data.game};
}
async function launch(){
 active=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:storage},stdio:['ignore','pipe','pipe']});
 let output='';for(const stream of [active.stderr,active.stdout])stream.on('data',buf=>output=(output+buf).slice(-12000));
 for(let n=0;n<150;n++){
  if(active.exitCode!==null)throw Error(output);
  try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return;}catch{}
  await pause(30);
 }
 throw Error('Rapid Fire test server did not start: '+output);
}
test.before(async()=>{
 storage=fs.mkdtempSync(path.join(os.tmpdir(),'eq055-atomic-'));
 port=await new Promise((resolve,reject)=>{
  const socket=net.createServer();socket.on('error',reject);socket.listen(0,'127.0.0.1',()=>{const value=socket.address().port;socket.close(()=>resolve(value));});
 });
 await launch();
});
test.after(async()=>{
 for(const c of clients)c.terminate();
 if(active?.exitCode===null){const done=once(active,'exit');active.kill('SIGTERM');await done;}
 if(storage)fs.rmSync(storage,{force:true,recursive:true});
});

function board(actions=3){
 const enemy=(id,index)=>{
  const printed=world.C.get(id);
  return {...clone(printed),enemyId:id,enemyUid1074:`rapid-auth-${index}`,name:printed.name,hp:printed.hp,max:printed.hp,conditions:[]};
 };
 return {round,phase:'Hero Phase',activeHero:hero,partyHeroes:[hero,peer],hp:12,maxHp:12,hero:{x:0,y:0},actions,conditions:[],
  heroDeck:[],heroHand:[],heroDiscard:[],lyra:{hp:8,maxHp:8,actions:1,x:0,y:0,conditions:[]},lyraDeck:[],lyraHand:[],lyraDiscard:[],
  equipped:{Aldric:{Weapon:'EQ055',Offhand:null,Shield:null,Armor:null,Accessory:[]},Lyra:{Accessory:[]}},
  inventory:{Aldric:[],Lyra:[]},equipmentDecks:{Rare:['EQ031']},partyQuestItems:[],levels:{Aldric:1,Lyra:1},xp:{Aldric:0,Lyra:0},gold:15,reputation:0,
  tiles:{'0,0':{id:'L101',name:'Deep Gate',terrain:'Deep Road',edges:{E:1},revealed:true,revealResolved:true,visited:true,enemies:[enemy('E057',1)]},
   '1,0':{id:'L102',name:'Deep Road Threshold',terrain:'Deep Road',edges:{W:1},revealed:true,revealResolved:true,visited:true,enemies:[enemy('E058',2)]}},
  pool:[],encDeck:[],encDiscard:[],searchDeck:[],lootDeck:[],lootDiscard:[],
  campaign:{instanceId32537:'eq055-rapid-canonical',currentQuest:'Q028',activeEvent:'WE010',day:3,downtime:false,
   questStatus:{Q027:'Completed',Q028:'Available'},history:[{event:'WE009',quest:'Q027',outcome:'Completed',day:2}],heroFates:{}},
  roomAuthority3300:{version:'3.36.21',round,phase:'Hero Phase',turnHero:hero,started:{Aldric:true,Lyra:true},
   actions:{Aldric:actions,Lyra:1},passed:{Aldric:false,Lyra:false},startSeqByHero:{Aldric:1,Lyra:1},activationSeq:1,seq:1}};
}
function summary(game){
 const magazine=game.mechanics33621?.heroes?.Aldric;
 return {round:game.round,turn:game.roomAuthority3300.turnHero,actions:game.actions,uses:magazine?.rapidUses||0,pending:magazine?.rapidPendingId||null,
  volley:magazine?.rapidVolley1061??null,weapon:game.equipped.Aldric.Weapon,stock:game.equipmentDecks.Rare,carried:game.inventory.Aldric,
  enemies:world.all(game).map(({en})=>({id:world.enemyId(en),uid:en.roomEnemyId3301,hp:en.hp}))};
}
for(const op of ['RAPID_FIRE','FINISH_RAPID','RELOAD'])test(`EQ055 ${op} preserves the earned crossbow and retries the same Action on failed room save`,async t=>{
 const room=`EQ055-ROLLBACK-${op}`,disk=path.join(storage,room+'.json');
 fs.writeFileSync(disk,JSON.stringify({room,state:{adventureStarted32723:true,game:board()}}));
 const owner=await connect(room,hero),guest=await connect(room,peer);
 const get=async client=>summary(await client.state());
 const saved=()=>summary(JSON.parse(fs.readFileSync(disk,'utf8')).state.game);
 const before=await get(owner);
 assert.deepEqual(before.enemies.map(({id,hp})=>[id,hp]),[['E057',12],['E058',10]]);
 assert.equal(before.weapon,'EQ055');assert.deepEqual(before.stock,['EQ031']);assert.deepEqual(before.carried,[]);
 let volley;
 if(op!=='RAPID_FIRE'){
  volley=await owner.command('MECHANICS_COMMAND','RAPID_FIRE','rapid-prior-start');
  assert.equal(volley.type,'MECHANICS_COMMAND_ACK',volley.data.reason);
  const turn=await get(owner);
  assert.deepEqual(turn,{...before,actions:2,uses:1,pending:'rapid-prior-start'});
  // Both native legacy damage-ledger actions are legal from this open, connected Q028 route.
  // Aldric 1 + crossbow 4 − Rapid Fire 1, then printed Armor 2 and 1.
  for(const [index,damage] of [2,3].entries()){
   const aimed=turn.enemies[index];
   const hit=await owner.command('COMBAT_COMMAND',null,'rapid-shot-'+index,{changes:[{enemyId:aimed.uid,hpDelta:-damage}]});
   assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
  }
  assert.deepEqual((await get(owner)).enemies.map(row=>row.hp),[10,7]);
  if(op==='RELOAD')assert.equal((await owner.command('MECHANICS_COMMAND','FINISH_RAPID','rapid-prior-finish')).type,'MECHANICS_COMMAND_ACK');
 }
 const pre=await get(guest),id='retryable-crossbow-'+op;
 assert.deepEqual(saved(),pre);
 fs.mkdirSync(disk+'.tmp');
 try{
  const denied=await owner.command('MECHANICS_COMMAND',op,id);
  const announced={actions:denied.data.turn?.actions?.[hero],pending:denied.data.turn?.pendingByHero?.[hero],result:denied.data.result};
  t.diagnostic(JSON.stringify({op,before:pre,reply:denied.type,reason:denied.data.reason,announced,peer:await get(guest),disk:saved()}));
  assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');
  assert.match(denied.data.reason,/could not be saved/i);
  assert.equal(announced.result,undefined);
  assert.deepEqual(await get(guest),pre);
  assert.deepEqual(saved(),pre);
 }finally{fs.rmdirSync(disk+'.tmp');}
 const result=await owner.command('MECHANICS_COMMAND',op,id);
 assert.equal(result.type,'MECHANICS_COMMAND_ACK',result.data.reason);
 const settled={...pre};
 if(op==='RAPID_FIRE')Object.assign(settled,{actions:2,uses:1,pending:id});
 if(op==='FINISH_RAPID')settled.pending=null;
 if(op==='RELOAD')Object.assign(settled,{actions:1,uses:0});
 assert.deepEqual(await get(guest),settled);
 assert.deepEqual(saved(),settled);
 const disconnected=once(guest.ws,'close');guest.ws.terminate();await disconnected;
 assert.deepEqual(await get(await connect(room,peer,guest.credential)),settled);
 t.diagnostic(JSON.stringify({op,settled,rejoined:true}));
});

test('EQ055 rejects either named shot on failed save and resumes exactly that paid step after owner rejoin',async t=>{
 const room='EQ055-FAILED-PAID-SHOT',disk=path.join(storage,room+'.json');
 fs.writeFileSync(disk,JSON.stringify({room,state:{adventureStarted32723:true,game:board()}}));
 let owner=await connect(room,hero);
 const guest=await connect(room,peer),get=async client=>summary(await client.state());
 const saved=()=>summary(JSON.parse(fs.readFileSync(disk,'utf8')).state.game);
 const check=async expected=>{
  assert.deepEqual(await get(guest),expected);
  assert.deepEqual(saved(),expected);
 };
 const reconnect=async expected=>{
  const credential=owner.credential,closed=once(owner.ws,'close');
  owner.ws.terminate();await closed;
  owner=await connect(room,hero,credential);
  assert.deepEqual(await get(owner),expected);
  assert.equal((await guest.command('TURN_COMMAND','CLAIM_TURN','wait-for-rapid-fire-'+expected.volley.shots)).type,'TURN_COMMAND_REJECTED');
 };
 const before=await get(owner),miner=before.enemies[0].uid,stalker=before.enemies[1].uid;
 const id='rapid-shot-owner',firstId='rapid-shot-from-held',secondId='rapid-shot-second';
 const opened=await owner.command('MECHANICS_COMMAND','RAPID_FIRE',id,{rapidFirstTarget1061:miner});
 assert.equal(opened.type,'MECHANICS_COMMAND_ACK',opened.data.reason);
 assert.deepEqual(opened.data.result,{shots:2,cost:1});
 const held={...before,actions:2,uses:1,pending:id,volley:{id,firstTarget:miner,shots:0}};
 await check(held);
 const shot=(index,targetId,hpDelta)=>({reason:index?'rapid-fire-finished':'rapid-fire-first-shot',
  rapidFireShot1061:{id,index,targetId},changes:[{enemyId:targetId,hpDelta}]});
 const firstOptions=shot(0,miner,-2),secondOptions=shot(1,stalker,-3),failures=[];
 const rejectSave=async (commandId,options,expected)=>{
  fs.mkdirSync(disk+'.tmp');
  try{
   const denied=await owner.command('COMBAT_COMMAND',null,commandId,options);
   failures.push({index:options.rapidFireShot1061.index,reply:denied.type,reason:denied.data.reason,held:expected,disk:saved()});
   assert.equal(denied.type,'COMBAT_COMMAND_REJECTED');
   assert.match(denied.data.reason,/Rapid Fire shot could not be saved/);
   await check(expected);
  }finally{fs.rmdirSync(disk+'.tmp');}
  await reconnect(expected);
 };
 const wrong=await owner.command('COMBAT_COMMAND',null,'wrong-selected-first-target',shot(0,stalker,-3));
 assert.equal(wrong.type,'COMBAT_COMMAND_REJECTED');
 assert.match(wrong.data.reason,/current paid Rapid Fire target/);
 await check(held);
 await rejectSave(firstId,firstOptions,held);
 const first=await owner.command('COMBAT_COMMAND',null,firstId,firstOptions);
 assert.equal(first.type,'COMBAT_COMMAND_ACK',first.data.reason);
 const firstSettled={...held,volley:{...held.volley,shots:1},enemies:[{...held.enemies[0],hp:10},held.enemies[1]]};
 await check(firstSettled);
 assert.equal((await owner.command('COMBAT_COMMAND',null,firstId,firstOptions)).data.duplicate,true);
 await rejectSave(secondId,secondOptions,firstSettled);
 const previous=await owner.command('COMBAT_COMMAND',null,'reapply-committed-first-shot',firstOptions);
 assert.equal(previous.type,'COMBAT_COMMAND_REJECTED');
 await check(firstSettled);
 const next=await owner.command('COMBAT_COMMAND',null,secondId,secondOptions);
 assert.equal(next.type,'COMBAT_COMMAND_ACK',next.data.reason);
 const secondSettled={...firstSettled,enemies:[firstSettled.enemies[0],{...held.enemies[1],hp:7}],
  volley:{...firstSettled.volley,shots:2}};
 await check(secondSettled);
 assert.equal((await owner.command('MECHANICS_COMMAND','FINISH_RAPID','rapid-shot-finish')).type,'MECHANICS_COMMAND_ACK');
 const settled={...secondSettled,pending:null,volley:null};
 await check(settled);
 t.diagnostic(JSON.stringify({held,failures,firstSettled,secondSettled,settled,rejoins:2,protectedFirstTarget:true,protectedCommittedFirst:true}));
});

test('EQ055 rejects a fourth volley with Actions left and restores three uses on a paid Reload',async t=>{
 const room='EQ055-MAGAZINE-CAPACITY',disk=path.join(storage,room+'.json');
 fs.writeFileSync(disk,JSON.stringify({room,state:{adventureStarted32723:true,game:board(5)}}));
 const owner=await connect(room,hero),guest=await connect(room,peer);
 const saved=()=>summary(JSON.parse(fs.readFileSync(disk,'utf8')).state.game);
 const before=summary(await owner.state()),[miner,stalker]=before.enemies.map(enemy=>enemy.uid);
 const checkpoints=[];
 const check=async expected=>{
  assert.deepEqual(summary(await guest.state()),expected);
  assert.deepEqual(saved(),expected);
 };
 for(let uses=1;uses<=3;uses++){
  const id=`capacity-volley-${uses}`;
  const opened=await owner.command('MECHANICS_COMMAND','RAPID_FIRE',id,{rapidFirstTarget1061:miner});
  assert.equal(opened.type,'MECHANICS_COMMAND_ACK',opened.data.reason);
  assert.deepEqual(opened.data.result,{shots:2,cost:1});
  for(const [index,targetId,hpDelta] of [[0,miner,-2],[1,stalker,-3]]){
   const result=await owner.command('COMBAT_COMMAND',null,`${id}-${index}`,{
    reason:index?'rapid-fire-finished':'rapid-fire-first-shot',rapidFireShot1061:{id,index,targetId},changes:[{enemyId:targetId,hpDelta}],
   });
   assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
  }
  const finished=await owner.command('MECHANICS_COMMAND','FINISH_RAPID',`${id}-finish`);
  assert.equal(finished.type,'MECHANICS_COMMAND_ACK',finished.data.reason);
  const expected={...before,actions:5-uses,uses,enemies:[{...before.enemies[0],hp:12-2*uses},{...before.enemies[1],hp:10-3*uses}]};
  await check(expected);
  checkpoints.push(expected);
 }
 const empty=checkpoints.at(-1),fourth='capacity-fourth';
 const exceeded=await owner.command('MECHANICS_COMMAND','RAPID_FIRE',fourth,{rapidFirstTarget1061:miner});
 assert.equal(exceeded.type,'MECHANICS_COMMAND_REJECTED');
 assert.equal(exceeded.data.reason,'Reload the magazine first.');
 await check(empty);
 const disconnected=once(owner.ws,'close');owner.ws.terminate();await disconnected;
 const rejoined=await connect(room,hero,owner.credential);
 assert.deepEqual(summary(await rejoined.state()),{...empty,turn:null});
 const resumed=await rejoined.command('TURN_COMMAND','CLAIM_TURN','capacity-reclaim');
 assert.equal(resumed.type,'TURN_COMMAND_ACK',resumed.data.reason);
 await check(empty);
 const paid=await rejoined.command('MECHANICS_COMMAND','RELOAD','capacity-reload');
 assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
 assert.deepEqual(paid.data.result,{cost:1});
 const reloaded={...empty,actions:1,uses:0};
 await check(reloaded);
 const reopened=await rejoined.command('MECHANICS_COMMAND','RAPID_FIRE',fourth,{rapidFirstTarget1061:miner});
 assert.equal(reopened.type,'MECHANICS_COMMAND_ACK',reopened.data.reason);
 const confirmed={...reloaded,actions:0,uses:1,pending:fourth,volley:{id:fourth,firstTarget:miner,shots:0}};
 await check(confirmed);
 t.diagnostic(JSON.stringify({before,checkpoints,reloaded,confirmed,exceeded:exceeded.data.reason}));
});
