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
const Mechanics=require(root+'/public/mechanics-rules-33621.js');
const TooAngry=require(root+'/public/too-angry-to-fall-1061.js');
const offerType='TEMPORAL_STASIS_HERO_CLAIM_OFFER1061',answerType='TEMPORAL_STASIS_HERO_CLAIM_ANSWER1061';
const orb={kind:'loot',id:'LT150',key:'loot:LT150',qty:1};
const card={id:Stasis.cardId,uid:'orb-start-held-stasis',name:'Temporal Stasis',cost:2,speed:'Reaction',category:'Protection'};
const angry={id:'H012-014',uid:'orb-end-too-angry',name:'Too Angry to Fall',cost:1,speed:'Reaction'};
const cases=[
 {accept:true,title:'saves Lyra from lethal Fire Bomb after her owned Orb of Ages starts an extra turn'},
 {accept:false,title:'settles lethal extra-turn Fire Bomb when Vaelis declines to spend Temporal Stasis'},
 {accept:true,garruk:true,title:'follows Garruk’s own Too Angry to Fall at the old turn end without replaying either card'},
 {accept:false,garruk:true,garrukDeclines:true,title:'leaves the Orb unspent when Garruk declines his earlier Burning Reaction'},
 {accept:false,nonlethal:true,title:'finishes a nonlethal Fire Bomb start without offering Temporal Stasis'},
];

for(const {accept,garruk=false,garrukDeclines=false,nonlethal=false,title} of cases)test(`H004-011 hosted LT150 ${title}`,async t=>{
 const name=`H004-011-ORB-FIRE-${garrukDeclines?'GARRUK-DECLINES':garruk?'GARRUK':nonlethal?'NONLETHAL':accept?'ACCEPT':'DECLINE'}`,victim=garruk?'Garruk':'Lyra',caster='Vaelis',round=2;
 const origin='0,0',site='1,0',casterSite='2,0',command=`orb-extra-turn-fire-${victim}-${accept}`;
 const seed=fixture('E014',{setup(g,source){
  g.partyHeroes=[victim,caster];g.round=1;g.phase='Enemy Phase';
  g.lyra={hp:nonlethal?5:4,maxHp:8,actions:0,x:0,y:0,conditions:[]};
  g.heroRuntimeStates={Vaelis:{hp:7,maxHp:7,actions:2,x:2,y:0,conditions:[],hand:[card],deck:[],discard:[]}};
  if(garruk)g.heroRuntimeStates.Garruk={hp:3,maxHp:13,actions:0,x:0,y:0,conditions:['Burning'],hand:[angry],deck:[],discard:[]};
  g.equipped[caster]={Accessory:[]};g.inventory[caster]=[];g.levels[caster]=1;g.xp[caster]=0;
  g.equipped[victim]={Accessory:[]};g.inventory[victim]=[orb];g.levels[victim]=1;g.xp[victim]=0;
  Object.assign(g.campaign,{currentQuest:'Q007',activeEvent:'WE003',questStatus:{Q007:'Available'}});
  Object.assign(g.tiles[origin],{id:'L047',name:'Merchant Caravan',terrain:'Road',revealed:true,enemies:[]});
  Object.assign(g.tiles[site],{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true});
  Object.assign(g.tiles[casterSite],{id:'L003',name:'Woodland Clearing',terrain:'Forest',revealed:true,enemies:[source]});
  const plan=W.A.actionPlan(W.context(g,source),{id:victim,key:site,hp:S.body(g,victim).hp});
  assert.ok(plan.effects.some(effect=>effect.ability==='E014.FireBomb'&&effect.key===site&&effect.sourceUid===W.uid(g,source)));
  W.applyPlan(g,source,plan);
  g.round=round;g.phase='Hero Phase';
  g.roomAuthority3300={version:'3.36.21',phase:'Hero Phase',round,turnHero:null,actions:{[victim]:0,[caster]:2},
   passed:{},started:{[caster]:true},startSeqByHero:{[caster]:1},activationSeq:1,seq:1};
 }});
 const disk=path.join(dir,name+'.json');
 const readDisk=()=>JSON.parse(fs.readFileSync(disk,'utf8')).state;
 fs.writeFileSync(disk,JSON.stringify({room:name,state:{adventureStarted32723:true,game:seed}}));
 let actor=await connect(name,victim),vaelis=await connect(name,caster);
 for(const peer of [actor,vaelis])await peer.wait(peer.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 const canonical=async()=>(await vaelis.canonical()).data.game;
 const begin=()=>actor.send('MECHANICS_COMMAND',{op:'EXTRA_TURN',id:command,round,hero:victim});
 const result=m=>m.data?.id===command&&/^MECHANICS_COMMAND_(ACK|REJECTED)$/.test(m.type);
 const waitNotice=m=>m.type==='TEMPORAL_STASIS_ORB_WAIT1061'&&m.data?.commandId===command;
 const awake=m=>m.type===offerType&&m.data?.commandId===command;
 const view=g=>({round:g.round,at:W.key(S.position(g,victim)),hp:S.body(g,victim).hp,actions:S.body(g,victim).actions,
  active:g.roomAuthority3300.turnHero,start:g.roomAuthority3300.startSeqByHero[victim],
  used:g.extraTurns33621?.used?.[Mechanics.orbScenarioKey(g)]===true,extra:g.extraTurns33621?.active?.[victim]??null,
  ownerActions:S.body(g,caster).actions,ownerHand:S.body(g,caster).hand.map(row=>row.uid),
  ownerDiscard:S.body(g,caster).discard.map(row=>row.uid),orb:g.inventory[victim]});
 const rejoin=async(peer,token)=>{
  const closed=once(peer.ws,'close');peer.ws.terminate();await closed;
  const joined=await connect(name,peer.hero);
  await joined.wait(joined.send('JOIN',{rejoinToken3321:token}),m=>m.type==='ROOM_STATE');
  return joined;
 };
 const credential=async peer=>(await peer.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 const response=(peer,at,id)=>peer.wait(at,m=>m.data?.id===id&&/^TEMPORAL_STASIS_HERO_CLAIM_(ACK|REJECTED)1061$/.test(m.type));
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN',{round})).type,'TURN_COMMAND_ACK');
 assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{round,delta:-1,reason:'move'})).type,'TURN_COMMAND_ACK');
 const moved=await actor.rpc('HERO_COMMAND',null,{round,changes:[{hero:victim,to:{x:1,y:0},hpDelta:-2}],
  enemyMoves1074:[{hero:victim,fromKey:origin,toKey:site,forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:-2}]});
 assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
 const before=await canonical(),beforeView=view(before);
 assert.deepEqual(before.inventory[victim],[orb]);
 assert.equal(Mechanics.orbAvailable(before,victim),true);
 assert.equal(S.body(before,victim).hp,garruk?1:nonlethal?3:2);
 assert.equal(Stasis.option(before,victim)?.cardUid,card.uid);
 if(accept&&!garruk){
  fs.mkdirSync(disk+'.tmp');
  try{
   const rejected=await actor.wait(begin(),result);
   assert.equal(rejected.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(rejected.data.reason,/could not be saved/);
   assert.deepEqual(view(await canonical()),beforeView);
   assert.deepEqual(view(readDisk().game),beforeView);
  }finally{fs.rmdirSync(disk+'.tmp')}
 }
 const seen=vaelis.messages.length,start=begin();
 if(nonlethal){
  const ran=await actor.wait(start,result);
  assert.equal(ran.type,'MECHANICS_COMMAND_ACK');
  assert.deepEqual(ran.data.result,{extraTurn:'LT150',drawn:0});
  const after=view(await canonical());
  assert.deepEqual(after,{...beforeView,hp:1,actions:3,start:beforeView.start+1,used:true,extra:'LT150'});
  assert.deepEqual(view(readDisk().game),after);
  assert.ok(vaelis.messages.slice(seen).every(message=>!awake(message)));
  t.diagnostic(JSON.stringify({victim,nonlethal,before:beforeView,after}));
  return;
 }
 if(garruk){
  const oldTurn=await actor.wait(start,m=>m.type==='GARRUK_STATUS_OFFER1061'||result(m));
  if(oldTurn.type!=='GARRUK_STATUS_OFFER1061')t.diagnostic(JSON.stringify({unexpected:oldTurn,before:S.body(before,victim),
   turn:before.roomAuthority3300,after:S.body(await canonical(),victim),option:TooAngry.option(before)}));
  assert.equal(oldTurn.type,'GARRUK_STATUS_OFFER1061');
  assert.equal(oldTurn.data.source,'Burning');
  assert.equal(oldTurn.data.extraTurnSource,'LT150');
  const chose=actor.send('MECHANICS_COMMAND',{...oldTurn.data.command,garrukStatusChoice1061:{requestId:oldTurn.data.requestId,accept:!garrukDeclines}});
  if(garrukDeclines){
   const ended=await actor.wait(chose,result);
   assert.equal(ended.type,'MECHANICS_COMMAND_ACK');
   assert.deepEqual(ended.data.result,{extraTurn:null,ended:true,fatal:true});
   const after=await canonical();
   assert.deepEqual(view(after),{...beforeView,active:null,hp:0,actions:0});
   assert.deepEqual(S.body(after,victim).hand.map(row=>row.uid),[angry.uid]);
   assert.equal(TooAngry.priorUse(after),null);
   assert.equal(readDisk().temporalStasisHeroClaim1061,undefined);
   assert.ok(vaelis.messages.slice(seen).every(message=>!awake(message)));
   t.diagnostic(JSON.stringify({victim,garrukDeclines,before:beforeView,after:view(after)}));
   return;
  }
 }
 await actor.wait(start,waitNotice);
 const offer=(await vaelis.wait(seen,awake)).data;
 assert.equal(offer.target,victim);
 assert.equal(offer.cost,2);
 assert.deepEqual(view(await canonical()),beforeView);
 assert.deepEqual(view(readDisk().game),beforeView);
 const durable=readDisk().temporalStasisHeroClaim1061;
 assert.deepEqual([durable.kind,durable.commandId,durable.plan.beforeHealth,durable.plan.lethalDamage],['orb',command,garruk?1:2,2]);
 assert.equal(durable.plan.fire.sourceUid,'fixture-E014');
 assert.deepEqual((await actor.wait(begin(),waitNotice)).data,{commandId:command});
 const blocked=await actor.rpc('TURN_COMMAND','PASS',{round});
 assert.match(blocked.data.reason,/Wait for Vaelis/);
 const answer={requestId:offer.requestId,commandId:command,accept};
 const wrong=await response(actor,actor.send(answerType,answer),offer.requestId);
 assert.match(wrong.data.reason,/Only Vaelis/);
 actor=await rejoin(actor,await credential(actor));
 vaelis=await rejoin(vaelis,await credential(vaelis));
 await actor.wait(0,waitNotice);
 assert.deepEqual((await vaelis.wait(0,awake)).data,offer);
 assert.deepEqual(view(await canonical()),beforeView);
 if(garruk){
  const since=actor.messages.length;
  await actor.canonical();
  assert.ok(actor.messages.slice(since).every(m=>m.type!=='GARRUK_STATUS_OFFER1061'));
 }
 if(accept&&!garruk){
  fs.mkdirSync(disk+'.tmp');
  try{
   const failed=await response(vaelis,vaelis.send(answerType,answer),offer.requestId);
   assert.equal(failed.data.retry,true);
   assert.deepEqual(view(await canonical()),beforeView);
   assert.deepEqual(view(readDisk().game),beforeView);
  }finally{fs.rmdirSync(disk+'.tmp')}
 }
 const answeredAt=actor.messages.length;
 const approved=await response(vaelis,vaelis.send(answerType,answer),offer.requestId);
 assert.equal(approved.type,'TEMPORAL_STASIS_HERO_CLAIM_ACK1061');
 assert.equal(approved.data.accepted,accept);
 const settled=await actor.wait(answeredAt,result);
 assert.equal(settled.type,'MECHANICS_COMMAND_ACK');
 assert.deepEqual(settled.data.result,{extraTurn:'LT150',drawn:0});
 const after=await canonical(),afterView=view(after);
 assert.deepEqual(afterView,{round,at:accept?'9999,9999':site,hp:Number(accept),actions:0,active:null,
  start:beforeView.start+1,used:true,extra:'LT150',ownerActions:accept?0:2,ownerHand:accept?[]:[card.uid],
  ownerDiscard:accept?[card.uid]:[],orb:[orb]});
 assert.equal(S.body(after,victim)[Stasis.field]?.from,accept?site:undefined);
 assert.equal(Mechanics.orbAvailable(after,victim),false);
 if(garruk){
  const survivor=TooAngry.priorUse(after);
  assert.deepEqual([survivor.sourceId,survivor.cardUid,survivor.cost],['Burning',angry.uid,1]);
  assert.deepEqual(S.body(after,victim).discard.map(row=>row.uid),[angry.uid]);
 }
 assert.deepEqual(view(readDisk().game),afterView);
 actor=await rejoin(actor,await credential(actor));
 vaelis=await rejoin(vaelis,await credential(vaelis));
 const replay=await actor.wait(begin(),result);
 assert.equal(replay.type,'MECHANICS_COMMAND_ACK');
 assert.equal(replay.data.duplicate,true);
 assert.deepEqual(replay.data.result,settled.data.result);
 const replayAnswer=await response(vaelis,vaelis.send(answerType,answer),offer.requestId);
 assert.equal(replayAnswer.data.duplicate,true);
 assert.deepEqual(view(await canonical()),afterView);
 assert.deepEqual(view(readDisk().game),afterView);
 t.diagnostic(JSON.stringify({victim,accepted:accept,fire:durable.plan.fire,damage:durable.plan.lethalDamage,
  before:beforeView,after:afterView,rejoin:true,replay:true,saveRollback:accept&&!garruk,
  priorReaction:garruk?TooAngry.priorUse(after):null}));
});
