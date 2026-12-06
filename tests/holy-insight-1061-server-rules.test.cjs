'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const WebSocket=require('ws');
const Resources=require('../public/party-resources-v1058.js');
const Healing=require('../public/healing-summons-rules-33627.js');
const Lighting=require('../public/lighting-loot-rules-1061.js');

const holyInsight={id:'H003-018',uid:'holy-insight-physical-1',name:'Holy Insight',cost:1,speed:'Action',category:'Utility'};
const firstDraw={id:'H003-001',uid:'radiant-strike-deck-1',name:'Radiant Strike',speed:'Action',category:'Attack'};
const secondDraw={...firstDraw,uid:'radiant-strike-deck-2'};
const alreadyHeld={id:'H003-002',uid:'other-held-1',name:'Other held card',speed:'Action'};
const partyBalances={lore:4,evidence:1,supply:2};

function fixture({consecrated=false,suspect='Cult'}={}){
 const tile=(id,name,edge)=>({id,name,terrain:'Urban',traits:['Urban'],edges:{[edge]:true},
  revealed:true,revealResolved:true,visited:true,enc:false,enemies:[],searchCount:0,searchLimit:1});
 const g={partyHeroes:['Elara','Aldric'],activeHero:'Elara',phase:'Hero Phase',round:1,
  hp:9,maxHp:12,actions:0,hero:{x:0,y:0},conditions:[],heroDeck:[],heroHand:[],heroDiscard:[],
  heroRuntimeStates:{Elara:{hp:7,maxHp:10,actions:3,x:0,y:0,conditions:[],hand:[alreadyHeld,holyInsight],deck:[firstDraw,secondDraw],discard:[]}},
  heroKills3259:{Aldric:0,Elara:0},inventory:{Aldric:[],Elara:[]},
  equipped:{Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]},Elara:{Weapon:null,Armor:null,Accessory:[]}},
  partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:37,reputation:0,
  levels:{Elara:1,Aldric:1},xp:{Elara:0,Aldric:0},partyLore1058:partyBalances.lore,partyEvidence1058:partyBalances.evidence,
  partySupplies33615:partyBalances.supply,partyResourceEpoch1058:2,objectiveInsight:4,
  tiles:{'0,0':{...tile('L066','Gilded Ward','E'),tokens:[{id:'current-hidden',faceDown:true},{id:'already-open',faceDown:false}],
   searchTokens:[{id:'current-search',faceDown:true}],faceDownTokens:[{id:'current-named',faceDown:true}]},
  '1,0':{...tile('L067','Temple Square','W'),tokens:[{id:'adjacent-hidden',faceDown:true}]}},
  pool:[],searchDeck:[],encDeck:[],encDiscard:[],
  campaign:{currentQuest:'Q016',activeEvent:'WE006',instanceId32537:'ISOLATED-HOLY-INSIGHT-1061',day:1,downtime:false,
   questStatus:{Q016:'Available'},history:[],heroFates:{},genericQuest:{id:'Q016',counters:{evidence:partyBalances.evidence,suspicion:0},
    flags:{suspects:{L066:{type:suspect,revealed:false},L062:{type:suspect==='Cult'?'Innocent':'Cult',revealed:false},
     L067:{type:'Cult',revealed:false},L068:{type:'Innocent',revealed:false},L074:{type:'Innocent',revealed:false},L075:{type:'Cult',revealed:false}}}}},
  roomAuthority3300:{version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Elara',started:{Elara:true,Aldric:false},
   actions:{Elara:3,Aldric:0},startSeqByHero:{Elara:1,Aldric:0},activationSeq:1,seq:4}};
 g.heroRuntimeStates.Elara.statusActivation33627={start:Lighting.roomActivationToken(g,'Elara',g.roomAuthority3300)};
 if(consecrated)assert.equal(Healing.createConsecratedGround(g,'Elara','0,0','H003-004',{commandId:'prior-paid-consecrated-blow'}),true);
 return {game:g,adventureStarted32723:true,roomAuthority3300:{...g.roomAuthority3300}};
}

async function availablePort(){
 const probe=net.createServer().listen(0,'127.0.0.1');
 await once(probe,'listening');
 const port=probe.address().port,closed=once(probe,'close');
 probe.close();await closed;return port;
}

async function start(directory,port){
 const server=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:directory},stdio:['ignore','pipe','pipe']});
 let output='';
 for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>{output=(output+chunk).slice(-6000)});
 for(let poll=0;poll<150;poll++){
  if(server.exitCode!==null)throw Error(output);
  try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return server}catch{}
  await new Promise(resolve=>setTimeout(resolve,40));
 }
 server.kill();throw Error(output||'Isolated Holy Insight server did not start.');
}

async function stop(server){
 if(!server||server.exitCode!==null||server.signalCode!==null)return;
 const stopped=once(server,'exit');server.kill('SIGTERM');await stopped;
}

async function room(t,options){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-holy-insight-1061-'));
 const roomCode='HOLY-INSIGHT',file=path.join(dir,roomCode+'.json'),sockets=[];
 let server;
 t.after(async()=>{
  for(const socket of sockets)socket.close();
  await stop(server);fs.rmSync(dir,{recursive:true,force:true});
 });
 const port=await availablePort();
 fs.writeFileSync(file,JSON.stringify({state:fixture(options)}));
 server=await start(dir,port);
 async function join(hero,credential){
  const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];
  sockets.push(socket);socket.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(socket,'open');
  function send(type,data){
   const at=messages.length;socket.send(JSON.stringify({type,room:roomCode,from:hero,data}));return at;
  }
  async function wait(at,match){
   for(let poll=0;poll<250;poll++){
    const result=messages.slice(at).find(match);
    if(result)return result;
    await new Promise(resolve=>setTimeout(resolve,10));
   }
   throw Error(`Missing ${hero} reply. Received ${messages.slice(at).map(row=>row.type).join(', ')}.`);
  }
  const at=send('JOIN',credential?{rejoinToken3321:credential}:{});
  await wait(at,reply=>reply.type==='ADVENTURE_RESUME');
  const token=(await wait(at,reply=>reply.type==='REJOIN_CREDENTIAL')).data.token;
  async function play(fields){
   const id=fields.id??`${hero}-holy-insight-${Date.now()}-${Math.random()}`;
   const at=send('MECHANICS_COMMAND',{id,op:'PLAY_HEAL_SUMMON',hero,round:1,
    cardId:holyInsight.id,cardUid:holyInsight.uid,tileKey:'0,0',...fields});
   return wait(at,reply=>reply.data?.id===id&&/_(ACK|REJECTED)$/.test(reply.type));
  }
  async function game(){return (await wait(send('REQUEST_STATE',{}),reply=>reply.type==='ROOM_STATE')).data.game;}
  return {token,play,game};
 }
 const actor=await join('Elara'),peer=await join('Aldric');
 return {actor,peer,join,file,read:()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game,
  async restart(){for(const socket of sockets)socket.close();await stop(server);server=await start(dir,port);}};
}

function view(game){
 const unit=game.heroRuntimeStates.Elara,here=game.tiles['0,0'],near=game.tiles['1,0'];
 const progress=game.campaign.genericQuest;
 const uids=cards=>cards.map(card=>card.uid);
 const enemyIds=tile=>tile.enemies.map(enemy=>enemy.workbookId??enemy.enemyId??enemy.id??enemy.type);
 return {actions:unit.actions,hand:uids(unit.hand),deck:uids(unit.deck),discard:uids(unit.discard),
  actorHealth:unit.hp,peerHealth:game.hp,balances:Resources.balances(game),objectiveInsight:game.objectiveInsight,
  progress:structuredClone(progress),hereTokens:structuredClone([here.tokens,here.searchTokens,here.faceDownTokens]),
  nearTokens:structuredClone(near.tokens),hereEnemies:enemyIds(here),nearEnemies:enemyIds(near),gold:game.gold,
  activeQuest:game.campaign.currentQuest,questStatus:structuredClone(game.campaign.questStatus),history:structuredClone(game.campaign.history)};
}

function ack(reply){
 assert.equal(reply.type,'MECHANICS_COMMAND_ACK',reply.data.reason);
 return reply.data;
}

test('H003-018 commits 2 objective Insight, the one physical card cost and exactly one Consecrated draw to the authenticated room',async t=>{
 const r=await room(t,{consecrated:true}),initial=await r.actor.game(),before=view(initial);
 assert.equal(initial.roomAuthority3300.turnHero,'Elara');
 assert.equal(Healing.consecrated(initial,'0,0'),true);
 assert.equal(initial.tiles['0,0'].consecratedAuthority33627.id,'prior-paid-consecrated-blow');
 assert.deepEqual(before.balances,partyBalances);
 assert.deepEqual(before.hand,[alreadyHeld.uid,holyInsight.uid]);
 assert.deepEqual(before.deck,[firstDraw.uid,secondDraw.uid]);
 const choice={insightChoice:'insight',insightScope:Resources.scope(initial)};
 for(const invalid of [{tileKey:'1,0'},{insightScope:'stale-objective-scope'},{insightChoice:'evidence'},{cardUid:'other-copy'}]){
  const denied=await r.actor.play({...choice,...invalid});
  assert.equal(denied.type,'MECHANICS_COMMAND_REJECTED');
 }
 assert.equal((await r.peer.play(choice)).type,'MECHANICS_COMMAND_REJECTED');
 assert.equal((await r.peer.play({...choice,hero:'Elara'})).type,'MECHANICS_COMMAND_REJECTED');
 assert.deepEqual(view(await r.peer.game()),before);

 const command={...choice,id:'paid-holy-insight-once'};
 fs.mkdirSync(`${r.file}.tmp`);
 try{assert.match((await r.actor.play(command)).data.reason,/save/i);}
 finally{fs.rmdirSync(`${r.file}.tmp`);}
 assert.deepEqual(view(r.read()),before);assert.deepEqual(view(await r.peer.game()),before);
 const {result}=ack(await r.actor.play(command));
 assert.deepEqual(result.holyInsight,{choice:'insight',insight:2,total:before.objectiveInsight+2});
 assert.equal(result.cardUid,holyInsight.uid);assert.equal(result.cost,1);assert.equal(result.drawn,1);
 const after={...before,actions:before.actions-1,objectiveInsight:before.objectiveInsight+2,
  hand:[alreadyHeld.uid,firstDraw.uid],deck:[secondDraw.uid],discard:[holyInsight.uid]};
 assert.deepEqual(view(await r.actor.game()),after);assert.deepEqual(view(await r.peer.game()),after);assert.deepEqual(view(r.read()),after);
 assert.equal(ack(await r.actor.play(command)).duplicate,true);
 assert.deepEqual(view(await r.peer.game()),after);
 await r.restart();
 const owner=await r.join('Elara',r.actor.token);
 assert.deepEqual(view(await owner.game()),after);
});

for(const suspect of ['Cult','Innocent'])test(`H003-018 reveals its own Q016 ${suspect} Suspect and local face-down tokens for one Action`,async t=>{
 const r=await room(t,{suspect}),initial=await r.actor.game(),before=view(initial);
 assert.equal(Healing.consecrated(initial,'0,0'),false);
 assert.equal(before.progress.flags.suspects.L066.type,suspect);
 assert.equal(before.progress.flags.suspects.L066.revealed,false);
 const command={insightChoice:'reveal',insightScope:Resources.scope(initial),id:`holy-insight-reveal-${suspect}`};
 const {result}=ack(await r.actor.play(command));
 const isCult=suspect==='Cult';
 assert.equal(result.cardUid,holyInsight.uid);assert.equal(result.cost,1);assert.equal(result.drawn,0);
 assert.deepEqual(result.holyInsight.suspect,{spawned:Number(isCult),granted:Number(isCult),exposed:Number(isCult),suspicion:1});
 const progress=structuredClone(before.progress);
 progress.flags.suspects.L066.revealed=true;
 progress.counters.suspicion++;
 if(isCult){progress.counters.evidence++;progress.flags.we006Evidence1058=true;}
 const after={...before,actions:before.actions-1,hand:[alreadyHeld.uid],discard:[holyInsight.uid],progress,
  balances:{...before.balances,evidence:before.balances.evidence+Number(isCult)},hereEnemies:isCult?['E035']:[],
  hereTokens:before.hereTokens.map(tokens=>tokens.map(token=>({...token,faceDown:false})))};
 assert.deepEqual(view(await r.actor.game()),after);assert.deepEqual(view(await r.peer.game()),after);assert.deepEqual(view(r.read()),after);
 assert.equal(ack(await r.actor.play(command)).duplicate,true);
 assert.deepEqual(view(await r.peer.game()),after);
});
