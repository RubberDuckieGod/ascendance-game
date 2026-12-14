'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const W=require('../public/enemy-world-v1074.js'),S=require('../public/status-rules-33627.js'),C=W.C;
const pause=ms=>new Promise(r=>setTimeout(r,ms)),copy=structuredClone;
let processHandle,port,dir,commandSerial=0;const clients=[];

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
 processHandle=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';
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

async function fireRoom(name,health){
 const victim='Lyra',caster='Vaelis',round=2,site='1,0';
 const rule=require('../public/temporal-stasis-1061.js');
 const card={id:rule.cardId,uid:rule.cardId+'-0',name:'Temporal Stasis',cost:2,speed:'Reaction',category:'Protection'};
 const seed=fixture('E014',{setup(g,source){
  g.partyHeroes=[victim,caster];g.round=1;g.phase='Enemy Phase';
  g.lyra={hp:health,maxHp:8,actions:0,x:1,y:0,conditions:[]};
  g.lyraHand=[{id:'H002-003',uid:'H002-003-0',name:'Expose Weakness',cost:1,speed:'Action'}];
  g.lyraDeck=[{id:'H002-001',uid:'H002-001-0',name:'Quick Strike',cost:1,speed:'Action'},
   {id:'H002-004',uid:'H002-004-0',name:'Twin Blades',cost:2,speed:'Action'}];
  g.heroRuntimeStates={Vaelis:{hp:7,maxHp:7,actions:2,x:2,y:0,conditions:[],hand:[card],deck:[],discard:[]}};
  g.equipped.Vaelis={Accessory:[]};g.inventory.Vaelis=[];g.levels.Vaelis=1;g.xp.Vaelis=0;
  Object.assign(g.campaign,{currentQuest:'Q007',activeEvent:'WE003',questStatus:{Q007:'Available'}});
  Object.assign(g.tiles['0,0'],{id:'L047',name:'Merchant Caravan',terrain:'Road',revealed:true});
  Object.assign(g.tiles[site],{id:'L001',name:'Forest Path',terrain:'Forest',revealed:true});
  Object.assign(g.tiles['2,0'],{id:'L003',name:'Woodland Clearing',terrain:'Forest',revealed:true});
  const plan=W.A.actionPlan(W.context(g,source),{id:victim,key:site,hp:g.lyra.hp});
  assert.ok(plan.effects.some(effect=>effect.ability==='E014.FireBomb'&&effect.key===site&&effect.sourceUid===W.uid(g,source)));
  W.applyPlan(g,source,plan);
  g.round=round;g.phase='Hero Phase';
  g.roomAuthority3300={version:'3.36.21',phase:'Hero Phase',round,turnHero:null,actions:{[victim]:0,[caster]:2},
   passed:{},started:{[caster]:true},startSeqByHero:{[caster]:1},activationSeq:1,seq:1};
 }});
 const disk=path.join(dir,name+'.json');
 fs.writeFileSync(disk,JSON.stringify({room:name,state:{adventureStarted32723:true,game:seed}}));
 const join=async(hero,token)=>{
  const peer=await connect(name,hero);
  await peer.wait(peer.send('JOIN',token?{rejoinToken3321:token}:{}),m=>m.type==='ROOM_STATE');
  return peer;
 };
 const lyra=await join(victim),vaelis=await join(caster);
 const read=client=>client.canonical().then(reply=>reply.data.game);
 const state=()=>JSON.parse(fs.readFileSync(disk,'utf8')).state;
 const before=await read(vaelis),stasis=rule.option(before,victim),sourceUid=W.all(before)[0].en.roomEnemyId3301;
 assert.equal(stasis?.cardUid,card.uid);
 assert.equal(stasis?.cost,2);
 const claimId=name+'-claim';
 const claim=actor=>actor.send('TURN_COMMAND',{id:claimId,op:'CLAIM_TURN',hero:victim,round});
 const respond=(owner,offer,accept)=>owner.send('TEMPORAL_STASIS_HERO_CLAIM_ANSWER1061',
  {requestId:offer.requestId,commandId:claimId,accept});
 const pick=(peer,at=0)=>peer.wait(at,m=>m.type==='TEMPORAL_STASIS_HERO_CLAIM_OFFER1061').then(m=>m.data);
 const response=(peer,at,status)=>peer.wait(at,m=>m.type==='TEMPORAL_STASIS_HERO_CLAIM_'+status+'1061');
 const savedView=game=>({
  hp:game.lyra.hp,position:W.key(S.position(game,victim)),stasis:game.lyra[rule.field]??null,
  lyraCards:game.lyraHand.map(card=>card.uid),lyraDeck:game.lyraDeck.map(card=>card.uid),
  lyraActions:game.roomAuthority3300.actions[victim],casterActions:game.roomAuthority3300.actions[caster],
  casterHand:S.body(game,caster).hand.map(card=>card.uid),casterDiscard:S.body(game,caster).discard.map(card=>card.uid),
  passed:!!game.passedHeroes32521?.[victim],turn:game.roomAuthority3300.turnHero,started:!!game.roomAuthority3300.started[victim],
  round:game.round,receipt:W.find(game,sourceUid).en.heroDamageRecipients1061??null,
 });
 return {name,round,lyra,vaelis,join,claim,claimId,pick,respond,response,state,disk,read,before:savedView(before),savedView,card};
}
async function disconnect(peer){
 const done=once(peer.ws,'close');
 peer.ws.terminate();
 await done;
}
async function token(peer){return (await peer.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;}
async function restart(){
 const ended=once(processHandle,'exit');
 processHandle.kill('SIGTERM');
 await ended;
 await startServer();
}
const claimField='temporalStasisHeroClaim1061';

test('H004-011 hosted Claim persists the Vaelis choice through restart and retries both failed saves without paying',async t=>{
 const h=await fireRoom('STASIS-CLAIM-ACCEPT',2),{lyra,vaelis,round}=h;
 const lyraToken=await token(lyra),vaelisToken=await token(vaelis),offerStart=vaelis.messages.length;
 fs.mkdirSync(h.disk+'.tmp');
 try{
  const failed=await lyra.wait(h.claim(lyra),m=>m.type==='TURN_COMMAND_REJECTED'&&m.data?.id===h.claimId);
  assert.match(failed.data.reason,/choice could not be saved/i);
  assert.equal(h.state()[claimField],undefined);
  assert.deepEqual(h.savedView(h.state().game),h.before);
  assert.equal(vaelis.messages.slice(offerStart).some(m=>m.type==='TEMPORAL_STASIS_HERO_CLAIM_OFFER1061'),false);
 }finally{fs.rmdirSync(h.disk+'.tmp');}
 h.claim(lyra);
 const offer=await h.pick(vaelis,offerStart);
 assert.deepEqual(offer,{requestId:offer.requestId,commandId:h.claimId,target:'Lyra',cost:2});
 assert.equal(h.state()[claimField].requestId,offer.requestId);
 assert.deepEqual(h.savedView(h.state().game),h.before);
 assert.equal((await lyra.canonical()).data[claimField],undefined);
 assert.equal(lyra.messages.some(m=>m.type==='TEMPORAL_STASIS_HERO_CLAIM_OFFER1061'),false);
 const wrong=await h.response(lyra,h.respond(lyra,offer,true),'REJECTED');
 assert.match(wrong.data.reason,/Only Vaelis/);
 const blocked=await vaelis.rpc('TURN_COMMAND','CLAIM_TURN',{round,id:'not-the-held-claim'});
 assert.equal(blocked.type,'TURN_COMMAND_REJECTED');
 assert.match(blocked.data.reason,/Wait for Vaelis/);
 await disconnect(lyra);
 await disconnect(vaelis);
 await restart();
 const owner=await h.join('Vaelis',vaelisToken),claimant=await h.join('Lyra',lyraToken);
 assert.deepEqual(await h.pick(owner),offer);
 assert.deepEqual(h.savedView(await h.read(claimant)),h.before);

 fs.mkdirSync(h.disk+'.tmp');
 try{
  const failed=await h.response(owner,h.respond(owner,offer,true),'REJECTED');
  assert.match(failed.data.reason,/could not be saved/);
  assert.equal(h.state()[claimField].requestId,offer.requestId);
  assert.deepEqual(h.savedView(h.state().game),h.before);
  assert.deepEqual(h.savedView(await h.read(claimant)),h.before);
  assert.equal(claimant.messages.some(m=>m.type==='TURN_COMMAND_ACK'&&m.data?.id===h.claimId),false);
 }finally{fs.rmdirSync(h.disk+'.tmp');}
 const claimantAt=claimant.messages.length;
 const committed=await h.response(owner,h.respond(owner,offer,true),'ACK');
 assert.equal(committed.data.accepted,true);
 const ack=await claimant.wait(claimantAt,m=>m.type==='TURN_COMMAND_ACK'&&m.data?.id===h.claimId);
 assert.equal(ack.data.turn.turnHero,null);
 assert.equal(ack.data.turn.passed.Lyra,true);
 assert.equal(h.state()[claimField],undefined);
 const expected={...h.before,hp:1,position:'9999,9999',stasis:{
  ...h.state().game.lyra.temporalStasis33611,from:'1,0',draw:false,cardUid:h.card.uid},
  started:true,lyraActions:0,passed:true,casterActions:0,casterHand:[],casterDiscard:[h.card.uid],
  receipt:{round,heroes:['Lyra']}};
 assert.ok(expected.stasis.scope);
 for(const game of [await h.read(owner),await h.read(claimant),h.state().game])assert.deepEqual(h.savedView(game),expected);

 const duplicate=await h.response(owner,h.respond(owner,offer,true),'ACK');
 assert.equal(duplicate.data.duplicate,true);
 const duplicateClaim=await claimant.wait(h.claim(claimant),m=>m.type==='TURN_COMMAND_ACK'&&m.data?.id===h.claimId);
 assert.equal(duplicateClaim.data.duplicate,true);
 assert.deepEqual(h.savedView(h.state().game),expected);
 await disconnect(owner);
 const rejoined=await h.join('Vaelis',vaelisToken);
 assert.deepEqual(h.savedView(await h.read(rejoined)),expected);
 t.diagnostic(JSON.stringify({offer,before:h.before,after:expected,acceptedOnce:true,restart:true}));
});

for(const accept of [false,true])test(`H004-011 hosted Claim ${accept?'prevents all damage at 1 Health':'declines without spending'}`,async t=>{
 const h=await fireRoom(accept?'STASIS-CLAIM-FLOOR':'STASIS-CLAIM-DECLINE',accept?1:2);
 const at=h.claim(h.lyra),offer=await h.pick(h.vaelis);
 const reply=await h.response(h.vaelis,h.respond(h.vaelis,offer,accept),'ACK');
 assert.equal(reply.data.accepted,accept);
 const ack=await h.lyra.wait(at,m=>m.type==='TURN_COMMAND_ACK'&&m.data?.id===h.claimId);
 assert.equal(ack.data.turn.turnHero,null);
 assert.equal(ack.data.turn.passed.Lyra,true);
 const actual=h.savedView(h.state().game);
 assert.deepEqual(actual,{...h.before,hp:accept?1:0,position:accept?'9999,9999':'1,0',
  stasis:accept?{...actual.stasis,from:'1,0',draw:false,cardUid:h.card.uid}:null,
  started:true,lyraActions:0,passed:true,casterActions:accept?0:2,casterHand:accept?[]:[h.card.uid],
  casterDiscard:accept?[h.card.uid]:[],receipt:accept?null:{round:h.round,heroes:['Lyra']}});
 assert.deepEqual(h.savedView(await h.read(h.vaelis)),actual);
 assert.equal(h.state()[claimField],undefined);
 t.diagnostic(JSON.stringify({offer,before:h.before,after:actual}));
});

test('H004-011 hosted Claim releases an uncommitted offer on permanent Vaelis departure',async()=>{
 const h=await fireRoom('STASIS-CLAIM-OWNER-LEFT',2);
 h.claim(h.lyra);
 const offer=await h.pick(h.vaelis);
 assert.equal(h.state()[claimField].requestId,offer.requestId);
 const at=h.lyra.messages.length;
 h.vaelis.send('LEAVE_GAME',{});
 await h.lyra.wait(at,m=>m.type==='PLAYER_LEFT_GAME'&&m.data?.hero==='Vaelis');
 assert.equal(h.state()[claimField],undefined);
 assert.equal(h.state().game.lyra.hp,2);
 const ack=await h.lyra.wait(h.claim(h.lyra),m=>m.type==='TURN_COMMAND_ACK'&&m.data?.id===h.claimId);
 assert.equal(ack.data.turn.passed.Lyra,true);
 assert.equal(h.state().game.lyra.hp,0);
 assert.deepEqual(S.body(h.state().game,'Vaelis').hand.map(card=>card.uid),[h.card.uid]);
});
