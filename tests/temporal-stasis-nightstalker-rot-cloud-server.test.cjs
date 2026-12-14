'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const root=process.env.ASC_AUDIT_PINNED_ROOT||path.resolve(__dirname,'..');
const WebSocket=require(require.resolve('ws',{paths:[root]}));
const W=require(root+'/public/enemy-world-v1074.js'),S=require(root+'/public/status-rules-33627.js'),C=W.C;
const pause=ms=>new Promise(r=>setTimeout(r,ms)),copy=x=>structuredClone(x);
let processHandle,port,dir,roomSerial=0,commandSerial=0,eventSerial=0;const clients=[];

function fixture(id='E015',extra={}){
 const row=C.get(id),en={...copy(row),enemyId:id,enemyUid1074:'fixture-'+id,name:row.name,hp:row.hp,max:row.hp,conditions:[],enemyState1074:{},...extra.enemy};
 const g={round:1,phase:'Hero Phase',activeHero:'Lyra',partyHeroes:['Lyra','Aldric'],hero:{x:0,y:0},hp:12,maxHp:12,actions:0,conditions:[],heroDeck:[],heroHand:[],heroDiscard:[],
  lyra:{hp:8,maxHp:8,actions:0,x:0,y:0,conditions:[]},lyraDeck:[],lyraHand:[],lyraDiscard:[],
  equipped:{Lyra:{Accessory:[]},Aldric:{Accessory:[]}},inventory:{Lyra:[],Aldric:[]},levels:{Lyra:1,Aldric:1},xp:{Lyra:0,Aldric:0},gold:0,reputation:0,
  tiles:{'0,0':{id:'L001',name:'Origin',terrain:'Road',traits:[],edges:{E:1},visited:true,revealResolved:true,enc:false,enemies:[en]},
   '1,0':{id:'L003',name:'Road',terrain:'Road',traits:[],edges:{W:1,E:1},visited:true,revealResolved:true,enc:false,enemies:[]},
   '2,0':{id:'L004',name:'Road',terrain:'Road',traits:[],edges:{W:1},visited:true,revealResolved:true,enc:false,enemies:[]}},pool:[],searchDeck:[],encDeck:[],encDiscard:[],lootDeck:[],lootDiscard:[],
  campaign:{currentQuest:'Q002',activeEvent:'WE001',instanceId32537:'enemy-server-1074',day:1,downtime:false,questStatus:{Q002:'Available'},history:[],heroFates:{},q002:{resolved:false,wagons:[]}}};
 W.state(g).sourceHash=C.source.sha256;extra.setup?.(g,en);return g;
}
async function startServer(){
 processHandle=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';
 for(const stream of [processHandle.stdout,processHandle.stderr])stream.on('data',data=>{log=(log+data).slice(-12000)});
 for(let n=0;n<150;n++){if(processHandle.exitCode!==null)throw Error(log);try{if(log.includes(`running on port ${port};`)&&log.includes(dir)&&(await fetch(`http://127.0.0.1:${port}/health`)).ok)return}catch(_){}await pause(30)}throw Error('Enemy test server startup deadline: '+log);
}
test.before(async()=>{dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-enemies-1074-'));port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});await startServer()});
test.after(async()=>{for(const c of clients)c.ws.terminate();if(processHandle?.exitCode===null){const end=once(processHandle,'exit');processHandle.kill('SIGTERM');await end}if(dir)fs.rmSync(dir,{recursive:true,force:true})});
async function connect(room,hero){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');
 const c={ws,room,hero,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({room,from:hero,type,data}));return at},async wait(at,p){for(let n=0;n<400;n++){const x=messages.slice(at).find(p);if(x)return x;await pause(10)}throw Error('Missing reply: '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},async rpc(type,op,args={}){const id=args.id||'ENEMY-CMD-'+(++commandSerial),at=this.send(type,{hero,round:1,sourceHash1074:C.source.sha256,op,...args,id});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')}};
 clients.push(c);return c;
}

const Stasis=require(root+'/public/temporal-stasis-1061.js');
const R=require(root+'/server/temporal-stasis-1061.js');
const Mechanics=require(root+'/public/mechanics-rules-33621.js');
const EncounterDeck=require(root+'/public/encounter-deck-rules-33624.js');
const saveRole='Vaelis',victim='Aldric',wielder='Lyra';

for(const accept of [true,false])test(`EQ044 Q038 earned Night’s Whisper waits for ${accept?'accepted':'declined'} Temporal Stasis on the defeated Blightling’s Rot Cloud`,async t=>{
 const name=`NIGHTSTALKER-FUNGAL-STASIS-${accept?'ACCEPT':'DECLINE'}`,round=3,location='0,0';
 const card={id:Stasis.cardId,uid:'night-cloud-held-stasis',name:'Temporal Stasis',cost:2,speed:'Reaction',category:'Protection'};
 const seed=fixture('E069',{setup(g){
  g.partyHeroes=[wielder,victim,saveRole];g.round=round;g.phase='Hero Phase';g.activeHero=wielder;
  g.hp=1;g.lyra={hp:8,maxHp:8,actions:3,x:0,y:0,conditions:[]};
  g.lyraDeck=[{id:'H002-001',uid:'night-cloud-lyra-draw-1',name:'Dagger Strike'},
   {id:'H002-004',uid:'night-cloud-lyra-draw-2',name:'Twin Blades'}];
  g.heroRuntimeStates={Vaelis:{hp:7,maxHp:7,actions:2,x:1,y:0,conditions:[],hand:[card],deck:[],discard:[]}};
  g.equipped.Lyra={Weapon:'EQ044',Accessory:[]};g.equipped.Vaelis={Accessory:[]};g.inventory.Vaelis=[];g.levels.Vaelis=1;g.xp.Vaelis=0;
  const outcome={quest:'Q036',event:'WE012',day:4,outcome:'Completed'};
  g.craftedSpecials=[{resultId:'EQ044',recipeId:'CR118',owner:wielder}];
  Object.assign(g.campaign,{currentQuest:'Q038',activeEvent:'WE013',questStatus:{Q036:'Completed',Q038:'Available'},
   history:[outcome],c3CampaignVictory:true,c3MountainHeartChoice:'Harmonize',c4Blight:2,
   c34Quest:{id:'Q038',resolved:false,counters:{},objectives:{},flags:{}}});
  const authored=EncounterDeck.catalog(g).find(row=>row.id==='EN066');
  g.encDeck=[{...authored,uid:'night-fungal-physical-en066',fixedSeverity:2}];
  Object.assign(g.tiles[location],{id:'L137',name:'Fungal Hollow',terrain:'Forest',revealed:true,enemies:[]});
  Object.assign(g.tiles['1,0'],{id:'L136',name:'Rootway Crossing',terrain:'Forest',revealed:true,enemies:[]});
  g.roomAuthority3300={version:'3.36.21',phase:'Hero Phase',round,turnHero:wielder,actions:{[victim]:0,[wielder]:3,[saveRole]:2},
   passed:{},started:{[wielder]:true,[saveRole]:true},startSeqByHero:{[wielder]:1,[saveRole]:1},activationSeq:1,seq:1};
 }});
 const disk=path.join(dir,name+'.json'),readDisk=()=>JSON.parse(fs.readFileSync(disk,'utf8')).state.game;
 fs.writeFileSync(disk,JSON.stringify({room:name,state:{adventureStarted32723:true,game:seed}}));
 let attacker=await connect(name,wielder),caster=await connect(name,saveRole);
 const ally=await connect(name,victim);
 for(const peer of [attacker,ally,caster])await peer.wait(peer.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const canonical=async()=>(await caster.canonical()).data.game;
 const draw=await attacker.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{round,source:'Travel',origin:{x:0,y:0}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const {pending}=draw.data.result;
 assert.equal(pending.card.id,'EN066');assert.equal(pending.severity,2);
 const open=await attacker.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{round,encounterSerial33621:pending.encounterSerial33621});
 assert.equal(open.type,'EXPLORATION_COMMAND_ACK',open.data.reason);
 const before=await canonical(),enemies=before.tiles[location].enemies;
 assert.deepEqual(enemies.map(en=>[W.enemyId(en),en.hp]),[['E069',9],['E069',9]]);
 const source=enemies[0],sourceId=source.roomEnemyId3301,useKey=`${wielder}:EQ044:${Mechanics.encounter(before)}`;
 assert.ok(Mechanics.equipped(before,wielder,'EQ044'));
 assert.equal(Stasis.option(before,victim)?.cardUid,card.uid);
 assert.equal(before.roomAuthority3300.actions.Lyra,3);
 const inspect=g=>({victimHealth:g.hp,position:W.key(S.position(g,victim)),stasis:g[Stasis.field]??null,attackerHealth:g.lyra.hp,
  attackerActions:g.lyra.actions,turn:g.roomAuthority3300.turnHero,start:g.roomAuthority3300.startSeqByHero.Lyra,
  used:!!g.extraTurns33621?.used?.[useKey],extra:g.extraTurns33621?.active?.Lyra??null,hand:g.lyraHand.map(row=>row.uid),
  deck:g.lyraDeck.map(row=>row.uid),ownerActions:S.body(g,saveRole).actions,ownerHand:S.body(g,saveRole).hand.map(row=>row.uid),
  ownerDiscard:S.body(g,saveRole).discard.map(row=>row.uid),enemies:W.all(g).map(({en})=>[W.enemyId(en),en.hp]),
  pending:W.state(g).pending.filter(R.isRotCloudChoice).map(row=>row.sourceUid)});
 async function strike(incoming,n,targetId=sourceId){
  const paid=await attacker.rpc('TURN_COMMAND','ADJUST_ACTIONS',{round,delta:-1,reason:'nights-whisper-basic-attack',combatPending33621:true});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const pre=await canonical(),target=W.find(pre,targetId).en;
  const attack={attackerId:wielder,attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,ranged:false,
   damageType:'Piercing',eventId:`night-rot-cloud-strike-${n}`};
  const projected=copy(pre),hit=W.damageEnemy(projected,W.find(projected,targetId).en,incoming,attack);
  const result=await attacker.rpc('COMBAT_COMMAND',null,{round,id:attack.eventId,weaponAttack33621:{enemyId:targetId},
   changes:[{enemyId:targetId,hpDelta:-hit.damage,remove:hit.defeated}],enemyEvents1074:[{
    enemyId:targetId,incoming,afterDamage:hit.damage,beforeState:target.enemyState1074||{},attack,
   }]});
  assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
  return result;
 }
 // Printed Lyra Attack 4, equipped dagger 5, first Invisible Death +2, E069 Armor 1.
 const defeated=await strike(10,1);
 assert.equal(defeated.data.applied.some(hit=>hit.enemyId===sourceId&&hit.hpBefore===9&&hit.hpAfter===0),true);
 const staged=await canonical(),held=inspect(staged),[choice]=W.state(staged).pending.filter(R.isRotCloudChoice);
 assert.equal(choice.sourceUid,W.uid(before,source));
 assert.equal(choice.rotCloudStasis1061.effect.targetId,victim);
 assert.equal(choice.rotCloudStasis1061.effect.amount,1);
 assert.deepEqual(held.enemies,[['E069',9]]);
 t.diagnostic(JSON.stringify({accept,sourceId,useKey,choice:choice.rotCloudStasis1061,before:inspect(before),held}));
 assert.equal(held.start,1,'Resolve the killing Attack’s named Enemy damage before taking an extra turn.');
 assert.equal(held.attackerActions,2);
 assert.equal(held.used,false);
 assert.equal(held.victimHealth,1);
 assert.deepEqual(held.hand,inspect(before).hand);
 assert.deepEqual(inspect(readDisk()),held);
 assert.deepEqual(readDisk().enemyRules1074.nightstalkerRotCloud1061,{hero:wielder,key:useKey,
  activation:staged.roomAuthority3300.activationSeq,round});
 const reconnect=async peer=>{
  const {token}=(await peer.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data;
  const closed=once(peer.ws,'close');peer.ws.terminate();await closed;
  const resumed=await connect(name,peer.hero);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
  return resumed;
 };
 const offer=async(peer,id)=>peer.wait(peer.send('ENEMY_CHOICE_REQUEST1074',{id,sourceUid:choice.sourceUid,targetId:saveRole,
  sourceHash1074:C.source.sha256,ability:Stasis.ability}),m=>m.data?.id===id&&/^ENEMY_CHOICE_(OFFER|REJECTED)1074$/.test(m.type));
 assert.equal((await offer(attacker,'night-cloud-wrong-owner')).type,'ENEMY_CHOICE_REJECTED1074');
 assert.equal((await attacker.rpc('TURN_COMMAND','PASS',{round})).type,'TURN_COMMAND_REJECTED');
 const choiceId='night-cloud-owner';
 const first=await offer(caster,choiceId);
 assert.equal(first.type,'ENEMY_CHOICE_OFFER1074');
 assert.equal(first.data.options[0].label,'Play Temporal Stasis (2 Actions)');
 attacker=await reconnect(attacker);
 caster=await reconnect(caster);
 assert.deepEqual(inspect(await canonical()),held);
 assert.equal((await offer(caster,choiceId)).type,'ENEMY_CHOICE_OFFER1074');
 const answer=async peer=>peer.wait(peer.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId:accept?'stasis':'decline'}),
  m=>m.data?.id===choiceId&&['ENEMY_CHOICE_RESPONSE_ACK1074','ENEMY_CHOICE_REJECTED1074'].includes(m.type));
 assert.equal((await answer(attacker)).type,'ENEMY_CHOICE_REJECTED1074');
 if(accept){
  fs.mkdirSync(disk+'.tmp');
  try{
   assert.match((await answer(caster)).data.reason,/Temporal Stasis could not be saved/);
   assert.deepEqual(inspect(await canonical()),held);
   assert.deepEqual(inspect(readDisk()),held);
  }finally{fs.rmdirSync(disk+'.tmp')}
 }
 assert.equal((await answer(caster)).type,'ENEMY_CHOICE_RESPONSE_ACK1074');
 assert.equal((await answer(caster)).data.duplicate,true);
 const after=await canonical(),settled=inspect(after);
 assert.deepEqual([settled.start,settled.turn,settled.attackerActions,settled.used,settled.extra],[2,wielder,3,true,'EQ044']);
 assert.deepEqual(settled.hand,inspect(before).deck);
 assert.deepEqual(settled.deck,[]);
 assert.deepEqual(settled.pending,[]);
 assert.equal(settled.victimHealth,accept?1:0);
 assert.equal(settled.position,accept?'9999,9999':location);
 if(accept)assert.deepEqual([settled.stasis.from,settled.stasis.cardUid],[location,card.uid]);
 else assert.equal(settled.stasis,null);
 assert.equal(settled.ownerActions,accept?0:2);
 assert.deepEqual(settled.ownerDiscard,accept?[card.uid]:[]);
 assert.deepEqual(settled.ownerHand,accept?[]:[card.uid]);
 assert.deepEqual(inspect(readDisk()),settled);
 assert.equal(after.enemyRules1074.nightstalkerRotCloud1061,undefined);
 // The same Encounter still has its second printed Blightling. No second use
 // is earned when Night’s Whisper defeats it after two more ordinary Actions.
 const other=after.tiles[location].enemies[0].roomEnemyId3301;
 await strike(8,2,other);
 assert.equal(W.find(await canonical(),other).en.hp,1);
 await strike(8,3,other);
 const later=inspect(await canonical());
 assert.deepEqual([later.start,later.attackerActions,later.used,later.extra,later.enemies.length],[2,1,true,'EQ044',0]);
 assert.deepEqual(later.hand,settled.hand);
 assert.deepEqual(inspect(readDisk()),later);
 attacker=await reconnect(attacker);
 const rejoined=inspect(await canonical());
 assert.deepEqual(rejoined,{...later,turn:null});
 assert.deepEqual(inspect(readDisk()),rejoined);
 t.diagnostic(JSON.stringify({accept,useKey,settled,later,rejoin:true,replay:true,rollback:accept}));
});
