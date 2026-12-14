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

for(const {accept,hp} of [{accept:true,hp:2},{accept:true,hp:1},{accept:false,hp:2}])test(
 `H004-011 Q007 ordinary paid hosted Move ${accept?'accepts':'declines'} lethal Fire Bomb at ${hp} Health`,async t=>{
 const name=`H004-011-PAID-LETHAL-FIRE-MOVE-${accept?'ACCEPT':'DECLINE'}-${hp}`,victim='Lyra',caster='Vaelis',round=2;
 const launch='0,0',site='1,0',casterSite='2,0',commandId='auth-lyra-lethal-fire-paid-move';
 const rule=require(root+'/public/temporal-stasis-1061.js');
 const card={id:rule.cardId,uid:'paid-move-stasis-physical-copy',name:'Temporal Stasis',cost:2,speed:'Reaction',category:'Protection'};
 const seed=fixture('E014',{setup(g,source){
  g.partyHeroes=[victim,caster];g.round=1;g.phase='Enemy Phase';
  g.lyra={hp,maxHp:8,actions:0,x:0,y:0,conditions:[]};
  g.heroRuntimeStates={Vaelis:{hp:7,maxHp:7,actions:2,x:2,y:0,conditions:[],hand:[card],deck:[],discard:[]}};
  g.equipped.Vaelis={Accessory:[]};g.inventory.Vaelis=[];g.levels.Vaelis=1;g.xp.Vaelis=0;
  Object.assign(g.campaign,{currentQuest:'Q007',activeEvent:'WE003',questStatus:{Q007:'Available'}});
  Object.assign(g.tiles[launch],{id:'L047',name:'Merchant Caravan',terrain:'Road',revealed:true,enemies:[]});
  Object.assign(g.tiles[site],{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true});
  Object.assign(g.tiles[casterSite],{id:'L003',name:'Woodland Clearing',terrain:'Forest',revealed:true,enemies:[source]});
  const plan=W.A.actionPlan(W.context(g,source),{id:victim,key:site,hp:g.lyra.hp});
  assert.ok(plan.effects.some(effect=>effect.ability==='E014.FireBomb'&&effect.key===site&&effect.sourceUid===W.uid(g,source)));
  W.applyPlan(g,source,plan);
  g.round=round;g.phase='Hero Phase';
  g.roomAuthority3300={version:'3.36.21',phase:'Hero Phase',round,turnHero:null,actions:{[victim]:0,[caster]:2},
   passed:{},started:{[caster]:true},startSeqByHero:{[caster]:1},activationSeq:1,seq:1};
 }});
 const disk=path.join(dir,name+'.json');
 fs.writeFileSync(disk,JSON.stringify({room:name,state:{adventureStarted32723:true,game:seed}}));
 const lyra=await connect(name,victim),vaelis=await connect(name,caster);
 for(const peer of [lyra,vaelis])await peer.wait(peer.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const canonical=async()=>(await vaelis.canonical()).data.game;
 const claimed=await lyra.rpc('TURN_COMMAND','CLAIM_TURN',{round});
 assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
 const before=await canonical(),source=before.tiles[casterSite].enemies[0];
 const fire=W.state(before).pieces.find(piece=>piece.ability==='E014.FireBomb');
 assert.equal(fire.key,site);
 assert.equal(fire.sourceUid,W.uid(before,source));
 assert.ok(source.roomEnemyId3301);
 assert.equal(W.openRevealedConnection(before,launch,site),true);
 assert.equal(W.openRevealedConnection(before,site,casterSite),true);
 assert.equal(W.key(S.position(before,victim)),launch);
 assert.equal(S.body(before,victim).hp,hp);
 assert.equal(S.body(before,victim).actions,3);
 assert.equal(rule.option(before,victim),null,'Vaelis cannot reach the original site before this Move.');
 const atDestination=copy(before);
 Object.assign(S.position(atDestination,victim),{x:1,y:0});
 assert.deepEqual(rule.option(atDestination,victim),{target:victim,cardUid:card.uid,origin:casterSite,from:site,cost:2,draw:false});
 W.heroMoved(atDestination,victim,launch);
 assert.equal(S.body(atDestination,victim).hp,0,'This persisted marker is genuinely lethal after its entry hooks.');
 const paid=await lyra.rpc('TURN_COMMAND','ADJUST_ACTIONS',{round,delta:-1,reason:'move'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const prepaid=await canonical();
 assert.equal(S.body(prepaid,victim).actions,2);
 assert.equal(W.key(S.position(prepaid,victim)),launch);
 assert.equal(S.body(prepaid,victim).hp,hp);
 const vaelisAt=vaelis.messages.length,lyraAt=lyra.send('HERO_COMMAND',{id:commandId,round,hero:victim,sourceHash1074:C.source.sha256,
  changes:[{hero:victim,to:{x:1,y:0},hpDelta:-hp}],
  enemyMoves1074:[{hero:victim,fromKey:launch,toKey:site,forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:-hp}]});
 const first=await Promise.race([
  vaelis.wait(vaelisAt,m=>/TEMPORAL_STASIS.*OFFER/.test(m.type)),
  lyra.wait(lyraAt,m=>m.data?.id===commandId&&['HERO_COMMAND_ACK','HERO_COMMAND_REJECTED'].includes(m.type)),
 ]);
 const game=await canonical(),stored=JSON.parse(fs.readFileSync(disk,'utf8')).state.game;
 const view=g=>({hero:W.key(S.position(g,victim)),hp:S.body(g,victim).hp,actions:S.body(g,victim).actions,
  turn:g.roomAuthority3300?.turnHero,vaelis:S.body(g,caster).actions,card:S.body(g,caster).hand.map(row=>row.uid),
  recipient:g.tiles[casterSite].enemies[0].heroDamageRecipients1061??null,fireStillPresent:W.state(g).pieces.some(piece=>piece.id===fire.id)});
 const observed={first:first.type,fire:fire.id,sourceUid:fire.sourceUid,sourceRoomId:source.roomEnemyId3301,
  routes:[launch,site,casterSite],paid:paid.type,before:view(prepaid),after:view(game),saved:view(stored),
  vaelisMessages:vaelis.messages.slice(vaelisAt).map(message=>message.type)};
 t.diagnostic(JSON.stringify(observed));
 assert.equal(S.body(stored,victim).hp,hp,'The paid Move cannot commit defeat before Vaelis answers the eligible Temporal Stasis offer.');
 assert.match(first.type,/TEMPORAL_STASIS.*OFFER/);
 assert.equal(view(stored).hero,launch);
 assert.equal(view(stored).actions,2);
 const ask=first.data,answer={requestId:ask.requestId,commandId,accept};
 const waitReply=(peer,at)=>peer.wait(at,m=>m.data?.id===ask.requestId&&
  /^TEMPORAL_STASIS_HERO_CLAIM_(ACK|REJECTED)1061$/.test(m.type));
 assert.equal(ask.target,victim);
 assert.equal(ask.cost,2);
 assert.equal(stored.turnAuthority3300?.turnHero??stored.roomAuthority3300.turnHero,victim);
 assert.equal((await waitReply(lyra,lyra.send('TEMPORAL_STASIS_HERO_CLAIM_ANSWER1061',answer))).type,
  'TEMPORAL_STASIS_HERO_CLAIM_REJECTED1061');
 const blocked=await lyra.rpc('TURN_COMMAND','PASS',{round});
 assert.equal(blocked.type,'TURN_COMMAND_REJECTED');
 assert.match(blocked.data.reason,/Wait for Vaelis/);
 const joinAgain=async peer=>{
  const {token}= (await peer.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data;
  const closed=once(peer.ws,'close');peer.ws.terminate();await closed;
  const resumed=await connect(name,peer.hero);
  await resumed.wait(resumed.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
  return resumed;
 };
 const resumedLyra=await joinAgain(lyra);
 const resumedVaelis=await joinAgain(vaelis);
 const resumedOffer=await resumedVaelis.wait(0,m=>m.type==='TEMPORAL_STASIS_HERO_CLAIM_OFFER1061');
 assert.deepEqual(resumedOffer.data,ask);
 assert.deepEqual(view((await resumedLyra.canonical()).data.game),view(stored));
 function readDisk(){return JSON.parse(fs.readFileSync(disk,'utf8')).state.game;}
 if(hp===2&&accept){
  fs.mkdirSync(disk+'.tmp');
  try{
   const failed=await waitReply(resumedVaelis,resumedVaelis.send('TEMPORAL_STASIS_HERO_CLAIM_ANSWER1061',answer));
   assert.equal(failed.data.retry,true);
   assert.deepEqual(view(readDisk()),view(stored));
   assert.deepEqual(view((await resumedLyra.canonical()).data.game),view(stored));
  }finally{fs.rmdirSync(disk+'.tmp')}
 }
 const movedAt=resumedLyra.messages.length;
 const done=await waitReply(resumedVaelis,resumedVaelis.send('TEMPORAL_STASIS_HERO_CLAIM_ANSWER1061',answer));
 assert.equal(done.type,'TEMPORAL_STASIS_HERO_CLAIM_ACK1061',done.data.reason);
 assert.equal(done.data.accepted,accept);
 await resumedLyra.wait(movedAt,m=>m.type==='HERO_COMMAND_ACK'&&m.data?.id===commandId);
 const saved=readDisk(),received=hp-Number(accept),receipt=received>0?{round,heroes:[victim]}:null;
 const after={hero:accept?'9999,9999':site,hp:Number(accept),actions:accept?0:2,turn:null,
  vaelis:accept?0:2,card:accept?[]:[card.uid],recipient:receipt,fireStillPresent:true};
 assert.deepEqual(view(saved),after);
 assert.deepEqual(view((await resumedLyra.canonical()).data.game),after);
 assert.deepEqual(view((await resumedVaelis.canonical()).data.game),after);
 assert.deepEqual(S.body(saved,caster).discard.map(row=>row.uid),accept?[card.uid]:[]);
 assert.equal(S.body(saved,victim)[rule.field]?.from,accept?site:undefined);
 assert.equal(S.body(saved,victim)[rule.field]?.draw,accept?false:undefined);
 if(accept){
  const future=copy(saved);
  assert.deepEqual(rule.returnAtStart(future,caster,'actual-following-vaelis-turn-token'),
   [{target:victim,from:site,draw:false}]);
  assert.equal(W.key(S.position(future,victim)),site);
  assert.equal(S.body(future,victim).hp,1);
  assert.equal(rule.returnAtStart(future,caster,'actual-following-vaelis-turn-token').length,0);
 }
 const repeated=await waitReply(resumedVaelis,resumedVaelis.send('TEMPORAL_STASIS_HERO_CLAIM_ANSWER1061',answer));
 assert.equal(repeated.data.duplicate,true);
 const again=await joinAgain(resumedLyra);
 assert.deepEqual(view((await again.canonical()).data.game),after);
 t.diagnostic(JSON.stringify({answer:accept,fire:fire.id,source:source.roomEnemyId3301,held:ask,after,
  returnSite:S.body(saved,victim)[rule.field]?.from??null,rejoin:true,rollback:hp===2&&accept}));
});
