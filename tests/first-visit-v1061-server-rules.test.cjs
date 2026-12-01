'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
function game(victory){return {partyHeroes:['Rowan','Aldric'],activeHero:'Rowan',phase:'Hero Phase',round:1,hp:14,actions:3,hero:{x:1,y:0},heroDeck:[],heroHand:[],heroDiscard:[],heroRuntimeStates:{Rowan:{hp:9,maxHp:9,actions:3,x:1,y:0,conditions:[],deck:[],hand:[],discard:[]}},heroKills3259:{Rowan:0,Aldric:0},inventory:{Rowan:[],Aldric:[]},equipped:{Rowan:{Weapon:'EQ045',Armor:'EQ082',Accessory:[]},Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]}},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:0,reputation:0,xp:{},levels:{},tiles:{'0,0':{id:'L000',name:'Stonebrook',edges:{E:true},enemies:[]},'1,0':{id:'L017',name:'Fallen Watchtower',edges:{W:true,E:true},visited:true,revealResolved:true,enemies:[{id:'E001',type:'Raider',name:'Goblin Raider',hp:1,maxHp:4,armor:0,conditions:[]}]}},pool:[{id:'L006',name:'Goblin Lookout',edges:{W:true},enemies:[],visited:false,searchCount:0,searchLimit:1,reveal:'Abandoned Supplies — Gain 10 Gold.'}],searchDeck:[],encDeck:[],encDiscard:[],campaign:{currentQuest:'Q003',activeEvent:'WE001',instanceId32537:'ISOLATED-LOCATION-33627',day:1,questStatus:{Q003:victory?'Completed':'Available'},q003:{watchtowerRevealed:true,spawned:true,beaconLit:!!victory,resolved:!!victory},afterQuestExplore32920:victory?{active:true,quest:'Q003'}:null,history:[],downtime:false}}}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function start(dir,p){const proc=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let out='';for(const s of [proc.stdout,proc.stderr])s.on('data',d=>{out=(out+d).slice(-6000)});for(let n=0;n<150;n++){if(proc.exitCode!==null)throw Error(out);try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return proc}catch(_){}await new Promise(r=>setTimeout(r,40))}proc.kill();throw Error(out||'Isolated server did not start')}
async function stop(proc){if(proc&&proc.exitCode===null){const done=once(proc,'exit');proc.kill('SIGTERM');await done}}
async function client(p,room,hero){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<250;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,10))}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type).join(','))},async rpc(type,op,extra={}){const id=extra.id||`${type}-${op}-${Date.now()}-${Math.random()}`,at=this.send(type,{id,op,hero,round:1,...extra});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},close(){ws.close()}}}

test('actual multiplayer: named Arrival waits, resolves once, persists and reconnects',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-firstvisit-1061-')),p=await port(),room='FIRSTVISIT-LOCAL',clients=[];let proc;
 try{
  proc=await start(dir,p);const a=await client(p,room,'Rowan');clients.push(a);
  const initial=game(false);initial.tiles['1,0']={id:'L001',name:'Forest Path',enc:false,visited:false,enemies:[],edges:{W:true}};initial.heroRuntimeStates.Rowan.hand=[{id:'H005-001',uid:'original',name:'Initial'}];initial.heroRuntimeStates.Rowan.deck=[{id:'H005-002',uid:'one',name:'One'},{id:'H005-003',uid:'two',name:'Two'},{id:'H005-004',uid:'three',name:'Three'}];
  let at=a.send('NEW_GAME_JOIN',{game:initial});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await client(p,room,'Aldric');clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(x=>x.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const entered=await a.rpc('EXPLORATION_COMMAND','FIRST_VISIT',{tileKey:'1,0'});assert.equal(entered.type,'EXPLORATION_COMMAND_ACK');assert.equal(entered.data.exploration.firstVisit1061.entries.L001.stage,'ready');
  const before=(await a.canonical()).data.game,hand=before.heroRuntimeStates.Rowan.hand.length;
  const wrong=await b.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L001',action:'choose',option:0,target:'Rowan'});assert.equal(wrong.type,'MECHANICS_COMMAND_REJECTED');
  const choose=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{id:'FV-CHOOSE',feature:'L001',action:'choose',option:0,target:'Rowan'});assert.equal(choose.type,'MECHANICS_COMMAND_ACK',JSON.stringify(choose.data));assert.equal(choose.data.result.pending.kind,'x');
  const picked=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{id:'FV-PICK',feature:'L001',action:'pick',indices:[0]});assert.equal(picked.type,'MECHANICS_COMMAND_ACK',JSON.stringify(picked.data));
  const g=(await b.canonical()).data.game;assert.equal(g.firstVisit1061.entries.L001.stage,'used');assert.equal(g.heroRuntimeStates.Rowan.hand.length,hand);
  const again=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{id:'FV-PICK',feature:'L001',action:'pick',indices:[0]});assert.equal(again.data.duplicate,true);
  const later=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L001',action:'choose',option:0,target:'Rowan'});assert.equal(later.type,'MECHANICS_COMMAND_REJECTED');
  const saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;assert.equal(saved.firstVisit1061.entries.L001.stage,'used');
  for(const c of clients)c.close();await new Promise(r=>setTimeout(r,30));await stop(proc);proc=await start(dir,p);const restored=await client(p,room,'Rowan');clients.push(restored);at=restored.send('JOIN',{});await restored.wait(at,m=>m.type==='ROOM_STATE');assert.equal((await restored.canonical()).data.game.firstVisit1061.entries.L001.stage,'used');
 }finally{for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true})}
});

test('L033 multiplayer: rolled First Visit gates finite Obsidian stock through combat and reconnect', {timeout: 30000}, async () => {
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-lava-deposit-')),p=await port(),room='LAVA-DEPOSIT',clients=[];
 const feature='L033:obsidianDeposit',choice={feature,action:'choose',option:2,target:'Rowan'};
 const {catalog}=require('../public/encounter-deck-rules-33624.js');
 let proc;
 try {
  proc=await start(dir,p);
  const a=await client(p,room,'Rowan');clients.push(a);
  const initial=game(false);
  initial.hero.x=0;
  initial.tiles['1,0']={id:'L033',name:'Lava Vent',enc:true,encounterLevel:'4',visited:false,enemies:[],edges:{W:true}};
  initial.encDeck=[catalog(initial).find(card=>card.id==='EN001')];
  initial.lootDeck=['LT040','LT004'];
  let at=a.send('NEW_GAME_JOIN',{game:initial});await a.wait(at,m=>m.type==='PARTY_LOBBY');
  const b=await client(p,room,'Aldric');clients.push(b);
  at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');
  a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});
  await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(player=>player.ready));
  at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');
  assert.equal((await a.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',
   origin:{x:1,y:0,hero:'Rowan'},fixedSeverity:4,worldModifier:1});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending;
  assert.equal(pending.severityMode,'rolled');assert.equal(pending.fixedSeverity,null);
  assert.equal(pending.severity,pending.baseRoll+1);
  assert.equal((await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice)).type,'MECHANICS_COMMAND_REJECTED');
  const spawns=pending.text.split('+').flatMap(value=>{
   const [,count,id]=value.trim().match(/^(\d+) (E\d{3})$/);
   return Array.from({length:Number(count)},()=>({id,type:id,name:id,hp:1,maxHp:1,armor:0,conditions:[]}));
  }).map((enemy,index)=>({tileKey:'1,0',clientSpawnId:'lava-deposit-'+index,enemy}));
  const encounter=await a.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{spawnedEnemies:spawns});
  assert.equal(encounter.type,'EXPLORATION_COMMAND_ACK',encounter.data.reason);
  const firstVisit=()=>a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice);
  let state=(await a.canonical()).data.game;
  assert.equal(state.firstVisit1061.entries.L033.obsidianDeposit.stage,'combat');
  assert.equal((await firstVisit()).type,'MECHANICS_COMMAND_REJECTED');
  const fireproof=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L033',action:'choose',option:0,target:'Rowan'});
  assert.equal(fireproof.type,'MECHANICS_COMMAND_ACK',fireproof.data.reason);
  state=(await a.canonical()).data.game;
  assert.ok(state.heroRuntimeStates.Rowan.conditions.includes('Fireproof'));
  assert.equal(state.firstVisit1061.entries.L033.obsidianDeposit.stage,'combat');
  const enemies=state.tiles['1,0'].enemies.map(enemy=>enemy.roomEnemyId3301);
  const combat=await a.rpc('COMBAT_COMMAND','',{changes:enemies.map(enemyId=>({enemyId,hpDelta:-1,remove:true}))});
  assert.equal(combat.type,'COMBAT_COMMAND_ACK',combat.data.reason);
  state=(await b.canonical()).data.game;
  assert.equal(state.firstVisit1061.entries.L033.obsidianDeposit.stage,'ready');
  assert.equal((await b.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{...choice,target:'Aldric'})).type,'MECHANICS_COMMAND_REJECTED');
  const claimed=await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{id:'DEPOSIT-CLAIM',...choice});
  assert.equal(claimed.type,'MECHANICS_COMMAND_ACK',claimed.data.reason);
  assert.equal(claimed.data.result.obsidianDeposit.loot,'LT040');
  assert.equal((await a.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{id:'DEPOSIT-CLAIM',...choice})).data.duplicate,true);
  assert.equal((await firstVisit()).type,'MECHANICS_COMMAND_REJECTED');
  state=(await b.canonical()).data.game;
  assert.equal(state.lootDeck.includes('LT040'),false);
  assert.equal(state.inventory.Rowan.filter(row=>row.id==='LT040').reduce((qty,row)=>qty+row.qty,0),1);
  assert.equal(state.inventory.Aldric.some(row=>row.id==='LT040'),false);
  for(const c of clients)c.close();
  await stop(proc);proc=await start(dir,p);
  const restored=await client(p,room,'Rowan');clients.push(restored);
  at=restored.send('JOIN',{});await restored.wait(at,m=>m.type==='ROOM_STATE');
  const saved=(await restored.canonical()).data.game;
  assert.deepEqual(saved.firstVisit1061.entries.L033.obsidianDeposit,{stage:'used',hero:'Rowan',option:2,loot:'LT040'});
  assert.equal(saved.inventory.Rowan.filter(row=>row.id==='LT040').reduce((qty,row)=>qty+row.qty,0),1);
 } finally {
  for(const c of clients)c.close();await stop(proc);fs.rmSync(dir,{recursive:true,force:true});
 }
});
