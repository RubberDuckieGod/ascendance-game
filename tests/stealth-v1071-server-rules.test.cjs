'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const S=require('../public/status-rules-33627.js'),R=require('../public/party-resources-v1058.js');
const Blight=require('../public/blight-encounter-rules-33624.js'),EncounterDeck=require('../public/encounter-deck-rules-33624.js');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let proc,port,dir,serial=0,commandSerial=0;const clients=[];

function fixture({conditions=['Hidden','Stealth',{name:'Stealthed'},'SE011',{name:'SE102'},'Guarded'],legacy=true,hazard=false,blightSeverity=null,emptyHerbStock=false,bloomward=false,blightMove=false,physicalDiscard=false}={}){
 const g={round:1,phase:'Hero Phase',activeHero:'Lyra',partyHeroes:['Lyra','Aldric'],hero:{x:0,y:0},hp:12,maxHp:12,actions:0,conditions:[],heroDeck:[],heroHand:[],heroDiscard:[],
  lyra:{hp:8,maxHp:8,actions:0,x:0,y:0,conditions:structuredClone(conditions)},lyraDeck:[],lyraHand:[],lyraDiscard:[],
  equipped:{Lyra:{Accessory:[]},Aldric:{Accessory:[]}},inventory:{Lyra:[],Aldric:[]},levels:{Lyra:1,Aldric:1},xp:{Lyra:0,Aldric:0},gold:0,reputation:0,
  tiles:{'0,0':{id:'L001',name:'Origin',terrain:'Road',traits:[],edges:{E:1},visited:true,revealResolved:true,enc:false,enemies:[{id:'E001',name:'Goblin',hp:8,max:8,attack:1,armor:0,move:1,range:0}]},
   '1,0':{id:'L003',name:'Destination',terrain:'Road',traits:[],edges:{W:1},visited:true,revealResolved:true,enc:false,enemies:[]}},pool:[],searchDeck:[],encDeck:[],encDiscard:[],lootDeck:[],lootDiscard:[],
  campaign:{currentQuest:'Q002',activeEvent:'WE001',instanceId32537:'stealth-server',day:1,downtime:false,questStatus:{Q002:'Available'},history:[],heroFates:{},q002:{resolved:false,wagons:[]}}};
 if(legacy)g.lyra.stealth=true;
 if(conditions.length)g.lyra.statusDurations33628={Hidden:{duration:'Until you Attack.'},Stealth:{duration:'Until you Attack.'},Stealthed:{duration:'Until you Attack.'},SE011:{duration:'Until you Attack.'},SE102:{duration:'Until you Attack.'}};
 if(hazard)g.encounterHazards1070={flood:{scope:R.scope(g),receipt:'flood',source:'EN037',tokens:[{id:'flood:0',tileKey:'0,0',kind:'flood-exit'}]}};
 if(blightSeverity!==null){
  const quest=bloomward?'Q039':'Q037';
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:'WE013',c4Blight:2,questStatus:{[quest]:'Available'}});
  g.encDeck=[{...EncounterDeck.catalog(g).find(c=>c.id==='EN061'),fixedSeverity:blightSeverity}];
  const tile=bloomward?{id:'L138',name:'Moonherb Glade',terrain:'Grove',traits:['Verdant Reach','Herb','Spirit']}:
   {id:'L132',name:'Briar Gate',terrain:'Forest',traits:['Verdant Reach','Gate','Route','Rootwarden']};
  Object.assign(g.tiles['0,0'],tile);
  g.lootDeck=emptyHerbStock?['LT056','LT058']:['LT056','LT055','LT058'];
  if(emptyHerbStock)g.inventory.Lyra=[{key:'loot:LT055',kind:'loot',id:'LT055',qty:1}];
  if(bloomward)g.partyQuestItems=['LT173'];
  if(blightMove){g.lyra.x=1;Object.assign(g.tiles['0,0'],{revealed:true,visited:false,enc:true});}
  if(physicalDiscard){
   g.lyraHand=['blight-first-copy','blight-second-copy'].map(uid=>({id:'H002-001',uid,name:'Quick Strike',cost:1,speed:'Action'}));
   g.heroHand=[{id:'H001-001',uid:'blight-other-hero',name:'Shield Bash',cost:1,speed:'Action'}];
  }
  for(const tile of Object.values(g.tiles))tile.enemies=[];
 }
 return g;
}

test.before(async()=>{
 dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-stealth-1071-'));
 port=await new Promise((resolve,reject)=>{const socket=net.createServer();socket.on('error',reject);socket.listen(0,'127.0.0.1',()=>{const p=socket.address().port;socket.close(()=>resolve(p))})});
 proc=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';
 for(const stream of [proc.stdout,proc.stderr])stream.on('data',data=>{log=(log+data).slice(-10000)});
 for(let n=0;n<150;n++){if(proc.exitCode!==null)throw Error(log);try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return}catch(_){}await pause(30)}
 throw Error('Isolated stealth server startup deadline: '+log);
});
test.after(async()=>{
 for(const c of clients)c.ws.terminate();
 if(proc?.exitCode===null){const ended=once(proc,'exit');proc.kill('SIGTERM');await ended}
 if(dir)fs.rmSync(dir,{recursive:true,force:true});
});

async function connect(room,hero){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');
 const client={ws,messages,room,hero,send(type,data){const at=messages.length;ws.send(JSON.stringify({room,from:hero,type,data}));return at},
  async wait(at,predicate){for(let n=0;n<350;n++){const found=messages.slice(at).find(predicate);if(found)return found;await pause(10)}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},
  async rpc(type,op,args={}){const id=args.id||`STEALTH-${++commandSerial}`,at=this.send(type,{hero,round:1,op,...args,id});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},
  async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},
  async turn(){const at=this.send('REQUEST_TURN_STATE',{});return (await this.wait(at,m=>m.type==='TURN_STATE')).data}};
 clients.push(client);return client;
}
async function room(options){
 const name='STEALTH'+(++serial),a=await connect(name,'Lyra');let at=a.send('NEW_GAME_JOIN',{game:fixture(options)});await a.wait(at,m=>m.type==='PARTY_LOBBY');
 const b=await connect(name,'Aldric');at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');
 a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(p=>p.ready));
 at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 return {a,b,name};
}
async function patch(client,state){const packet=await client.canonical(),at=client.send('GAME_PATCH_3322',{baseRevision:packet.revision,state});await client.wait(at,m=>m.type==='STATE');}
async function rejoin(client){const closed=once(client.ws,'close');client.ws.terminate();await closed;await pause(25);const next=await connect(client.room,client.hero),at=next.send('JOIN',{});await next.wait(at,m=>m.type==='ROOM_STATE');return next;}
function assertRevealed(g){assert.equal(S.isConcealed(g.lyra),false);assert.equal(g.lyra.stealth,false);assert.deepEqual(g.lyra.conditions,['Guarded']);for(const key of Object.keys(g.lyra.statusDurations33628||{}))assert.ok(!['Hidden','Stealth'].includes(S.name(key)),key+' receipt was retired');}

test('attack removal converges on two clients and reconnect; stale snapshots cannot restore conditions, flags or expiry receipts',{timeout:20000},async()=>{
 const {a,b}=await room(),old=structuredClone((await a.canonical()).data),conditions=old.game.lyra.conditions.filter(c=>['Hidden','Stealth'].includes(S.name(c)));
 const peerAt=b.messages.length,ack=await a.rpc('HERO_COMMAND','',{id:'REVEAL-ONCE',changes:[{hero:'Lyra',removeConditions:conditions,flags:{stealth:false}}]});
 assert.equal(ack.type,'HERO_COMMAND_ACK');assert.equal(ack.data.heroState.heroes.Lyra.flags.stealth,false);
 const peer=await b.wait(peerAt,m=>m.type==='HERO_STATE'&&m.data.heroes.Lyra.flags.stealth===false);assert.deepEqual(peer.data.heroes.Lyra.conditions,['Guarded']);
 assertRevealed((await a.canonical()).data.game);assertRevealed((await b.canonical()).data.game);
 await patch(a,old);assertRevealed((await a.canonical()).data.game);assertRevealed((await b.canonical()).data.game);
 const resumed=await rejoin(b);assertRevealed((await resumed.canonical()).data.game);
 const persisted=JSON.parse(fs.readFileSync(path.join(dir,a.room+'.json'),'utf8')).state.game;assertRevealed(persisted);
});

test('a new card-granted Stealth survives an old removal replay and stale revealed snapshots',{timeout:20000},async()=>{
 const {a,b}=await room(),before=(await a.canonical()).data.game;
 assert.equal((await a.rpc('HERO_COMMAND','',{id:'ATTACK-REVEAL',changes:[{hero:'Lyra',removeConditions:before.lyra.conditions.filter(c=>['Hidden','Stealth'].includes(S.name(c))),flags:{stealth:false}}]})).type,'HERO_COMMAND_ACK');
 const revealed=structuredClone((await a.canonical()).data);assertRevealed(revealed.game);
 const grant=await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',flags:{stealth:true}}]});assert.equal(grant.type,'HERO_COMMAND_ACK');assert.equal(grant.data.heroState.heroes.Lyra.flags.stealth,true);
 const replay=await a.rpc('HERO_COMMAND','',{id:'ATTACK-REVEAL',changes:[{hero:'Lyra',removeConditions:['Hidden','Stealth'],flags:{stealth:false}}]});assert.equal(replay.data.duplicate,true);
 await patch(a,revealed);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(S.isConcealed(g.lyra),true);assert.equal(g.lyra.stealth,true);assert.deepEqual(g.lyra.conditions,['Guarded']);}
 const resumed=await rejoin(b);assert.equal((await resumed.canonical()).data.game.lyra.stealth,true);
});

test('an attack that regains Stealth within one card resolution retains its unchanged true flag',{timeout:20000},async()=>{
 const {a,b}=await room(),old=structuredClone((await a.canonical()).data);
 // Hit and Run / Death from Shadows remove concealment, then set stealth=true.
 // The ledger sees removed Conditions but no boolean delta from its initial true.
 const ack=await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',removeConditions:old.game.lyra.conditions.filter(c=>['Hidden','Stealth'].includes(S.name(c)))}]});
 assert.equal(ack.type,'HERO_COMMAND_ACK');assert.equal(ack.data.heroState.heroes.Lyra.flags.stealth,true);
 await patch(a,old);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(S.isConcealed(g.lyra),true);assert.equal(g.lyra.stealth,true);assert.deepEqual(g.lyra.conditions,['Guarded']);assert.equal(g.lyra.statusDurations33628.Hidden,undefined);assert.equal(g.lyra.statusDurations33628.Stealth,undefined);}
});

test('canonical false overwrites stale legacy Stealth even when the save omitted its flag',{timeout:20000},async()=>{
 const {a,b}=await room({conditions:[],legacy:false});let at=a.send('REQUEST_HERO_STATE',{}),hero=await a.wait(at,m=>m.type==='HERO_STATE');assert.equal(hero.data.heroes.Lyra.flags.stealth,false);
 const stale=structuredClone((await a.canonical()).data);stale.game.lyra.stealth=true;await patch(a,stale);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(g.lyra.stealth,false);assert.equal(S.isConcealed(g.lyra),false);}
});

test('old-save ROOM_STATE and HERO_STATE agree on canonical legacy flags before any client projection',{timeout:20000},async()=>{
 const {a}=await room({conditions:[],legacy:false});
 // REQUEST_STATE can reload a pre-migration disk snapshot into an active room.
 const file=path.join(dir,a.room+'.json'),saved=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const hero of saved.state.game.partyHeroes)delete S.body(saved.state.game,hero).stealth;
 fs.writeFileSync(file,JSON.stringify(saved));
 const at=a.send('REQUEST_STATE',{}),state=await a.wait(at,m=>m.type==='ROOM_STATE'),projection=await a.wait(at,m=>m.type==='HERO_STATE');
 for(const hero of state.data.game.partyHeroes){
  const b=S.body(state.data.game,hero);
  assert.equal(Object.hasOwn(b,'stealth'),true,hero+' raw state must include its transmitted canonical default');
  assert.equal(b.stealth,false);
  assert.equal(projection.data.heroes[hero].flags.stealth,b.stealth);
 }
});

for(const scenario of [
 {severity:1},{severity:3},{severity:5},{severity:7},
 {severity:2,projectSearchDiscard:true,label:' with an empty Search discard projected from the room'},
 {severity:2,physicalDiscard:true,label:' with the exact physical duplicate selected by its owner'},
 {severity:5,blightMove:true,label:' after a paid Move and failed save'},
 {severity:7,emptyHerbStock:true,label:' with exhausted physical stock'},
 {severity:7,bloomward:true,label:' with Bloomward prevention'},
])test('actual EN061 room command accepts a Hero snapshot projected onto an omitted-flag save at Severity '+scenario.severity+(scenario.label||''),{timeout:20000},async()=>{
 const {severity,emptyHerbStock,bloomward,blightMove,projectSearchDiscard,physicalDiscard}=scenario;
 const {a,b,name}=await room({conditions:[],legacy:false,blightSeverity:severity,emptyHerbStock,bloomward,blightMove,physicalDiscard});
 if(blightMove){
  assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
  const moved=await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',to:{x:0,y:0}}]});
  assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
 }
 const source=blightMove?'First Visit':'Travel';
 const draw=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source,origin:{x:0,y:0},fixedSeverity:severity});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const pending=draw.data.result.pending;assert.equal(pending.card.id,'EN061');
 const canonical=(await a.canonical()).data.game;
 let at=a.send('REQUEST_HERO_STATE',{});const heroes=(await a.wait(at,m=>m.type==='HERO_STATE')).data;
 at=a.send('REQUEST_RESOURCE_STATE',{});const resources=(await a.wait(at,m=>m.type==='RESOURCE_STATE')).data;
 at=a.send('REQUEST_EXPLORATION_STATE',{});const exploration=(await a.wait(at,m=>m.type==='EXPLORATION_STATE')).data;
 // The browser overlays HERO_STATE flags before staging an Encounter outcome.
 const game=structuredClone(canonical);
 for(const [hero,snapshot]of Object.entries(heroes.heroes))Object.assign(S.body(game,hero),snapshot.flags);
 if(projectSearchDiscard){
  assert.equal(Object.hasOwn(canonical,'partySearchDiscard1058'),false);
  assert.deepEqual(exploration.partySearchDiscard1058,[]);
  game.partySearchDiscard1058=structuredClone(exploration.partySearchDiscard1058);
 }
 const choice=physicalDiscard?{discardUid:'blight-second-copy'}:{};
 const wrongCopyGame=physicalDiscard?structuredClone(game):null;
 const effect=Blight.apply(game,pending,choice,{damage:(hero,n)=>{const target=S.body(game,hero),hp=target.hp;target.hp=Math.max(0,hp-n);return hp-target.hp}});
 assert.equal(effect.ok,true,effect.error);
 const command={id:'resolve-blight',encounterSerial33621:pending.encounterSerial33621,baseExploreSeq:exploration.seq,
  baseResourceSeq:resources.seq,baseHeroSeq:heroes.seq,blightChoice:choice,blightOutcome:{game}};
 if(physicalDiscard){
  const copies=canonical.lyraHand.filter(card=>card.id==='H002-001');
  assert.deepEqual(copies.map(card=>card.uid),['blight-first-copy','blight-second-copy']);
  assert.equal(effect.discarded.uid,'blight-second-copy');
  const wrongCopy=Blight.apply(wrongCopyGame,pending,{discardUid:'blight-first-copy'});
  assert.equal(wrongCopy.ok,true);
  for(const [player,update] of [[b,{hero:'Lyra'}],[a,{blightChoice:{discardUid:'blight-other-hero'}}],
   [a,{blightOutcome:{game:wrongCopyGame}}]]){
   const rejected=await player.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',
    {...command,...update,id:`reject-blight-${++commandSerial}`});
   assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');
   const current=(await a.canonical()).data.game;
   assert.deepEqual(current.lyraHand,canonical.lyraHand);
   assert.deepEqual(current.lyraDiscard,canonical.lyraDiscard);
   assert.deepEqual(current.heroHand,canonical.heroHand);
   assert.deepEqual(current.lootDeck,canonical.lootDeck);
  }
 }
 const resolve=()=>a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
 const file=path.join(dir,name+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 if(blightMove){
  const before=read();
  assert.equal(before.lyra.actions,2);
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await resolve();
   assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(rejected.data.reason,/could not be saved/);
   assert.deepEqual(read(),before);
   assert.deepEqual((await b.canonical()).data.game.lootDeck,['LT056','LT055','LT058']);
  }finally{fs.rmdirSync(file+'.tmp');}
 }
 const resolved=await resolve();
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 assert.equal(resolved.data.result.blight.herbId,emptyHerbStock?null:Blight.HERB_ID);
 assert.equal((await resolve()).data.duplicate,true);
 const check=committed=>{
  assert.equal(committed.encDiscard.filter(c=>c.id==='EN061').length,1);
  assert.equal(committed.inventory.Lyra.find(item=>item.id===Blight.HERB_ID)?.qty,1);
  assert.deepEqual(committed.lootDeck,['LT056','LT058']);
  assert.equal(committed.lyra.hp,canonical.lyra.hp-Number(!bloomward&&severity>=3));
  assert.equal(committed.hp,canonical.hp-Number(!bloomward&&severity>=5));
  assert.equal(committed.tiles['0,0'].blightPatches33624??0,Number(!bloomward&&severity>=5));
  assert.equal(committed.lyra.stealth,false);assert.equal(committed.stealth,false);
  if(projectSearchDiscard)assert.equal(Object.hasOwn(committed,'partySearchDiscard1058'),false);
  if(bloomward)assert.deepEqual(committed.partyQuestItems,['LT173']);
  if(physicalDiscard){
   assert.deepEqual(committed.lyraHand,canonical.lyraHand.filter(card=>card.uid!==choice.discardUid));
   assert.deepEqual(committed.lyraDiscard,[...canonical.lyraDiscard,canonical.lyraHand.find(card=>card.uid===choice.discardUid)]);
   assert.deepEqual(committed.heroHand,canonical.heroHand);
  }
 };
 for(const client of [a,b])check((await client.canonical()).data.game);
 check(read());
 if(blightMove||physicalDiscard)check((await (await rejoin(b)).canonical()).data.game);
});

test('normal paid movement keeps concealment and spends one Action in the canonical room',{timeout:20000},async()=>{
 const {a,b}=await room({conditions:['Hidden','Stealthed']}),old=structuredClone((await a.canonical()).data);
 assert.equal((await a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
 assert.equal((await a.rpc('HERO_COMMAND','',{changes:[{hero:'Lyra',to:{x:1,y:0}}]})).type,'HERO_COMMAND_ACK');
 assert.equal((await a.turn()).actions.Lyra,2);
 await patch(a,old);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(g.lyra.x,1);assert.equal(g.lyra.actions,2);assert.deepEqual(g.lyra.conditions,['Hidden','Stealthed']);assert.equal(g.lyra.stealth,true);}
});

test('canonical hazard movement lets concealed Lyra leave enemies and charges the base Action plus surcharge',{timeout:20000},async()=>{
 const {a,b}=await room({conditions:['Hidden'],hazard:true});
 const moved=await a.rpc('MECHANICS_COMMAND','MOVE_ENCOUNTER_HAZARD',{tileKey:'1,0'});assert.equal(moved.type,'MECHANICS_COMMAND_ACK',moved.data.reason);assert.equal(moved.data.result.cost,2);
 for(const c of [a,b]){const g=(await c.canonical()).data.game;assert.equal(g.lyra.x,1);assert.equal(g.lyra.actions,1);assert.equal(S.isConcealed(g.lyra),true);assert.deepEqual(g.lyra.conditions,['Hidden']);assert.equal(g.encounterHazards1070.flood.tokens.length,0);}
});
