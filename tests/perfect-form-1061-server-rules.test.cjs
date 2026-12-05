'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {once}=require('node:events'),{spawn}=require('node:child_process'),WebSocket=require('ws');
const {C}=require('../public/enemy-world-v1074.js');
const S=require('../public/status-rules-33627.js');

const card=(id,uid,cost=2)=>({id,uid,cost,speed:'Action',category:id==='H009-020'?'Signature':'Attack'});
const enemy=(id,name)=>({id,roomEnemyId3301:name,enemyUid1074:name,hp:20,maxHp:20,armor:0,conditions:[]});
function fixture(){
 const g={round:1,phase:'Hero Phase',activeHero:'Kael',partyHeroes:['Kael','Aldric'],hero:{x:0,y:0},hp:10,actions:0,conditions:[],
  heroHand:[],heroDeck:[],heroDiscard:[],
  heroRuntimeStates:{Kael:{x:0,y:0,hp:8,actions:5,conditions:[],hand:[
   card('H009-020','physical-form',3),card('H009-006','physical-dragon'),card('H009-002','physical-palm',1)
  ],deck:[card('H009-005','known-draw')],discard:[]}},
  tiles:{'0,0':{id:'L001',name:'Origin',visited:true,enc:false,traits:[],edges:{E:true},enemies:[enemy('E001','main-target')]},
   '1,0':{id:'L002',name:'Adjacent',visited:true,enc:false,traits:[],edges:{W:true},enemies:[enemy('E002','other-target')]}},
  pool:[],encDeck:[],searchDeck:[],lootDeck:[],lootDiscard:[],equipmentDecks:{},partyQuestItems:[],gold:0,reputation:0,
  inventory:{Kael:[{id:'LT150',key:'loot:LT150',kind:'loot',qty:1}],Aldric:[]},equipped:{Kael:{Weapon:null,Accessory:[]},Aldric:{Accessory:[]}},
  levels:{Kael:1,Aldric:1},xp:{Kael:0,Aldric:0},
  campaign:{currentQuest:'Q003',activeEvent:'WE001',instanceId32537:'PERFECT-FORM-PROOF',day:1,downtime:false,questStatus:{Q003:'Available'},history:[],heroFates:{}},
  roomAuthority3300:{version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Kael',started:{Kael:true,Aldric:false},
   actions:{Kael:5,Aldric:0},startSeqByHero:{Kael:1,Aldric:0},activationSeq:1,seq:4}};
 const b=g.heroRuntimeStates.Kael;
 b.statusActivation33627={start:S.activationToken(g,'Kael')};
 return {game:g,adventureStarted32723:true,roomAuthority3300:{...g.roomAuthority3300}};
}
async function freePort(){
 const l=net.createServer().listen(0,'127.0.0.1');
 await once(l,'listening');const p=l.address().port;
 await new Promise(resolve=>l.close(resolve));return p;
}
async function startServer(dir,port){
 const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),
  env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','ignore','pipe']});
 let error='';child.stderr.on('data',chunk=>error=(error+chunk).slice(-4000));
 try{
  for(let i=0;i<250;i++){
   if(child.exitCode!==null)throw Error(error);
   try{if((await fetch('http://127.0.0.1:'+port+'/health')).ok)return child}catch{}
   await new Promise(resolve=>setTimeout(resolve,40));
  }
  throw Error(error||'Room server failed to start.');
 }catch(err){child.kill('SIGTERM');throw err}
}
async function connect(port,room,hero){
 const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws'),messages=[];
 ws.on('message',raw=>messages.push(JSON.parse(String(raw))));
 await once(ws,'open');
 function send(type,data){const at=messages.length;ws.send(JSON.stringify({room,from:hero,type,data}));return at}
 async function wait(at,predicate){
  for(let i=0;i<350;i++){
   const result=messages.slice(at).find(predicate);if(result)return result;
   await new Promise(resolve=>setTimeout(resolve,10));
  }
  throw Error('Missing room packet: '+messages.slice(at).map(message=>message.type+': '+(message.data?.reason||'')).join(', '));
 }
 await wait(send('JOIN',{}),m=>m.type==='ADVENTURE_RESUME');
 return {ws,send,wait,async rpc(type,data){
  return wait(send(type,{round:1,hero,...data}),m=>m.data?.id===data.id&&/_(ACK|REJECTED)$/.test(m.type));
 },async canonical(){return (await wait(send('REQUEST_STATE',{}),m=>m.type==='ROOM_STATE')).data.game}};
}
const view=g=>({actions:g.heroRuntimeStates.Kael.actions,hand:g.heroRuntimeStates.Kael.hand.map(c=>c.uid),
 deck:g.heroRuntimeStates.Kael.deck.map(c=>c.uid),discard:g.heroRuntimeStates.Kael.discard.map(c=>c.uid),
 hp:g.tiles['0,0'].enemies[0].hp});
function attack(game,{id='paid-attack',cardId='H009-006',cardUid='physical-dragon',target='main-target',damage=3,turn}={}){
 const en=Object.values(game.tiles).flatMap(row=>row.enemies).find(en=>en.roomEnemyId3301===target);
 return {id,changes:[],sourceHash1074:C.source.sha256,
  weaponAttack33621:{perfectFormAttack1061:{cardId,cardUid,turn:turn??game.heroRuntimeStates.Kael.statusActivation33627.start}},
  enemyEvents1074:[{enemyId:target,incoming:damage,afterDamage:damage,beforeState:en.enemyState1074||{},
   attack:{attackerId:'Kael',eventId:id+'-attack',isAttack:true,melee:true,ranged:false,damageType:'Physical',
    perfectFormCard1061:{cardId,cardUid}}}]};
}
test('authenticated Perfect Form commits one exact paid Attack and draw, rejects invalid variants, and saves the count',{timeout:25000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-perfect-form-socket-')),port=await freePort(),room='FORM-SOCKET';
 const save=path.join(dir,room+'.json');
 fs.writeFileSync(save,JSON.stringify({room,state:fixture()}));
 let host,actor,peer;
 try{
  host=await startServer(dir,port);actor=await connect(port,room,'Kael');peer=await connect(port,room,'Aldric');
  const armed=await actor.rpc('MECHANICS_COMMAND',{id:'paid-form',op:'PLAY_HEAL_SUMMON',cardId:'H009-020',cardUid:'physical-form'});
  assert.equal(armed.type,'MECHANICS_COMMAND_ACK',armed.data.reason);
  const g=await actor.canonical(),unchanged=view(g);
  assert.deepEqual(unchanged,{actions:2,hand:['physical-dragon','physical-palm'],deck:['known-draw'],discard:['physical-form'],hp:20});
  for(const invalid of [
   attack(g,{id:'wrong-uid',cardUid:'physical-palm'}),
   attack(g,{id:'wrong-target',target:'other-target'}),
   attack(g,{id:'wrong-turn',turn:'not-this-activation'}),
   {...attack(g,{id:'missing-receipt'}),enemyEvents1074:[]}
  ]){
   const rejected=await actor.rpc('COMBAT_COMMAND',invalid);
   assert.equal(rejected.type,'COMBAT_COMMAND_REJECTED',invalid.id);
   assert.deepEqual(view(await peer.canonical()),unchanged);
  }
  const foreign=await peer.rpc('COMBAT_COMMAND',{...attack(g,{id:'foreign'}),hero:'Kael'});
  assert.equal(foreign.type,'COMBAT_COMMAND_REJECTED');
  const good=attack(g,{damage:0});
  fs.mkdirSync(save+'.tmp');
  assert.match((await actor.rpc('COMBAT_COMMAND',good)).data.reason,/could not be saved/);
  fs.rmdirSync(save+'.tmp');
  assert.deepEqual(view(await peer.canonical()),unchanged);
  const paid=await actor.rpc('COMBAT_COMMAND',good);
  assert.equal(paid.type,'COMBAT_COMMAND_ACK',paid.data.reason);
  assert.deepEqual(paid.data.perfectFormAttack1061,{cardId:'H009-006',cardUid:'physical-dragon',
   turn:g.heroRuntimeStates.Kael.statusActivation33627.start,cost:1,drawn:1});
  const expected={actions:1,hand:['physical-palm','known-draw'],deck:[],discard:['physical-form','physical-dragon'],hp:20};
  for(const actual of [await actor.canonical(),await peer.canonical(),JSON.parse(fs.readFileSync(save,'utf8')).state.game]){
   assert.deepEqual(view(actual),expected);
   assert.equal(actual.enemyRules1074.perfectFormAttacks1061.length,1);
  }
  assert.equal((await actor.rpc('COMBAT_COMMAND',good)).data.duplicate,true);
  const recycled=await actor.rpc('COMBAT_COMMAND',attack(await actor.canonical(),{id:'new-id-same-spent-card'}));
  assert.equal(recycled.type,'COMBAT_COMMAND_REJECTED');
  assert.deepEqual(view(await peer.canonical()),expected);
  const extra=await actor.rpc('MECHANICS_COMMAND',{id:'same-round-orb',op:'EXTRA_TURN'});
  assert.equal(extra.type,'MECHANICS_COMMAND_ACK',extra.data.reason);
  const refreshed=await actor.canonical();
  assert.equal(refreshed.round,g.round);
  assert.notEqual(refreshed.heroRuntimeStates.Kael.statusActivation33627.start,g.heroRuntimeStates.Kael.statusActivation33627.start);
  const late=await actor.rpc('COMBAT_COMMAND',attack(refreshed,{id:'expired-turn',cardId:'H009-002',cardUid:'physical-palm',turn:paid.data.perfectFormAttack1061.turn}));
  assert.equal(late.type,'COMBAT_COMMAND_REJECTED');
  assert.deepEqual(view(await peer.canonical()),view(refreshed));
 }finally{
  actor?.ws.terminate();peer?.ws.terminate();
  if(host?.exitCode===null&&host.signalCode===null){const ended=once(host,'exit');host.kill('SIGTERM');await ended}
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
