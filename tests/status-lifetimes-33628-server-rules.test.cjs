'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const clone=x=>structuredClone(x);
const EquipmentInstances=require('../public/equipment-instances-1061.js');
function fixture({entry=false,prayer=false,passage=false,passive=false,focusTonic=false,stamina=false,tonicSupport=false,statuses=[],heartseed=false,hollowPressure=false,wardblade=false,wardbladeCombat=false}={}){
 const card=(id,uid)=>({id,uid,name:id==='H003-016'?'Shepherd the Faithful':'Prayer of Restoration',cost:1,category:id==='H003-016'?'Movement':'Support',speed:'Action'});
 const g={round:1,phase:'Hero Phase',activeHero:'Elara',partyHeroes:['Elara','Aldric'],hero:{x:0,y:0},hp:5,actions:0,conditions:[],inspired:false,heroDeck:[{id:'H001-001',uid:'aldric-entry-draw',name:'Audit draw'}],heroHand:[{id:'H001-002',uid:'aldric-initial',name:'Audit initial'}],heroDiscard:[],heroRuntimeStates:{Elara:{hp:5,maxHp:10,actions:3,x:0,y:0,conditions:[],deck:[1,2,3].map(n=>({id:'H003-001',uid:'elara-draw-'+n,name:'Audit draw '+n})),hand:prayer?[card('H003-013','prayer-1'),card('H003-013','prayer-2')]:[card('H003-016','shepherd')],discard:[]}},equipped:{Elara:{Weapon:null,Armor:null,Accessory:['EQ142']},Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]}},inventory:{Elara:[],Aldric:[]},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:100,reputation:0,xp:{Elara:500,Aldric:0},levels:{Elara:3,Aldric:1},heroKills3259:{Elara:0,Aldric:0},tiles:{'0,0':{id:'L001',name:'Origin',terrain:'Road',traits:['Outdoor'],edges:{E:true},visited:true,revealResolved:true,enc:false,enemies:[],searchLimit:1,searchCount:0},'1,0':{id:'L003',name:'Destination',terrain:'Road',traits:['Outdoor'],edges:{W:true},visited:!entry,revealResolved:true,enc:entry,enemies:[],searchLimit:1,searchCount:0}},pool:[],searchDeck:[],encDeck:[{id:'EN029',name:'Traveling Merchant',type:'Merchant',a:'Buy/sell Common Equipment',b:'Buy/sell Common or Uncommon Equipment',c:'Buy/sell up to Rare Equipment; one Item is free',d:'Buy/sell any non-Unique Equipment; one purchase costs 25 Gold less',reward:'Merchant access'}],encDiscard:[],campaign:{currentQuest:'Q002',activeEvent:'WE001',instanceId32537:'HEALING-SERVER-33627',day:1,downtime:false,questStatus:{Q002:'Available'},history:[],heroFates:{},q002:{resolved:false,wagons:[]}}};
 if(passage){g.partyHeroes.push('Asha');g.heroRuntimeStates.Asha={hp:10,maxHp:10,actions:0,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]};g.equipped.Asha={Accessory:[]};g.inventory.Asha=[];g.levels.Asha=5;g.asc329={totem:{'1,0':1}}}
 if(prayer){g.partyHeroes.push('Seraphine');g.seraphine={hp:11,maxHp:11,actions:0,x:0,y:0,conditions:[],oathboundRound:0};g.seraphineDeck=[];g.seraphineHand=[];g.seraphineDiscard=[];g.equipped.Seraphine={Accessory:[]};g.inventory.Seraphine=[];g.levels.Seraphine=1}
 if(passive){g.partyHeroes.push('Thorne');g.heroRuntimeStates.Thorne={hp:10,maxHp:10,actions:0,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]};g.equipped.Thorne={Accessory:[]};g.inventory.Thorne=[];g.levels.Thorne=7;g.tiles['0,0'].vineTerrain32526={owner:'Thorne'}}
 if(tonicSupport){g.partyHeroes.push('Asha');g.heroRuntimeStates.Asha={hp:10,maxHp:10,actions:0,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]};g.equipped.Asha={Accessory:[]};g.inventory.Asha=[];g.levels.Asha=9;g.asc329={totem:{'0,0':1}}}
 if(hollowPressure){
  Object.assign(g.campaign,{currentQuest:'Q045',activeEvent:'WE015',questStatus:{Q045:'Available'},c4Blight:7});
  Object.assign(g.tiles['0,0'],{id:'L153',terrain:'Grove',traits:['Verdant Reach']});
  if(heartseed)g.partyQuestItems=['LT176'];
 }
 g.heroRuntimeStates.Elara.conditions=statuses;g.inventory.Elara=[{kind:'loot',id:'LT150',qty:1},...(focusTonic?[{kind:'loot',id:'LT009',qty:2}]:[]),...(stamina?[{kind:'loot',id:'LT011',qty:2}]:[])];
 if(wardblade){
  g.heroRuntimeStates.Elara.hp=6;
  g.equipped.Elara.Weapon='EQ119';
  g.equipmentDecks.Legendary=[];
  const enemy=require('../public/enemy-world-v1074.js').C.get('E001');
  g.tiles['0,0'].enemies=[{...clone(enemy),enemyId:'E001',enemyUid1074:'eq119-room-goblin',hp:enemy.hp,max:enemy.hp,conditions:[]}];
  g.activeEncounter320={id:'EN001',name:'Goblin Ambush',token:'eq119-poisoned-turn-witness',severity:3,origin:{x:0,y:0,hero:'Elara'}};
  if(wardbladeCombat){
   Object.assign(g.campaign,{currentQuest:'Q040',activeEvent:'WE014',questStatus:{Q040:'Available'},c4Blight:2,
    history:[{quest:'Q036',event:'WE012',outcome:'Completed',day:1}]});
   Object.assign(g.tiles['0,0'],{id:'L140',name:'Rotting Road',terrain:'Forest',traits:['Verdant Reach','Road','Blighted']});
   const Catalog=require('../public/enemy-world-v1074.js').C;
   g.tiles['0,0'].enemies=['E075','E073'].map(id=>{const row=Catalog.get(id);return {...row,enemyId:id,
    enemyUid1074:'eq119-room-'+id,encounterToken:'eq119-verdant-thorned-ambush',hp:row.hp,max:row.hp,conditions:[]}});
   g.activeEncounter320={id:'EN063',name:'Thorned Ambush',token:'eq119-verdant-thorned-ambush',
    severity:5,origin:{x:0,y:0,hero:'Elara'}};
  }
 }
 return g;
}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function server(dir,p,{lowDice=false}={}){
 const args=['server.js'];
 if(lowDice){
  const preload=path.join(dir,'low-dice.cjs');
  const statusModule=path.resolve(__dirname,'../public/status-rules-33627.js');
  fs.writeFileSync(preload,`const rules=require(${JSON.stringify(statusModule)});
const apply=rules.hollowPressure;
rules.hollowPressure=(g,h,status,options)=>apply(g,h,status,{...options,random:()=>0});
`);
  args.unshift('--require',preload);
 }
 const child=spawn(process.execPath,args,{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const s of[child.stdout,child.stderr])s.on('data',d=>log=(log+d).slice(-9000));for(let n=0;n<150;n++){if(child.exitCode!==null)throw Error(log);try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return {child,log:()=>log}}catch(_){}await new Promise(r=>setTimeout(r,40))}child.kill();throw Error(log||'Isolated server did not start')}
async function stop(host){if(host?.child.exitCode===null&&host.child.signalCode===null){const ended=once(host.child,'exit');host.child.kill('SIGTERM');await ended}}
async function client(p,room,hero){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<350;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,10))}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},async rpc(type,op,args={}){const id=args.id||`HEAL-WS-${Date.now()}-${Math.random()}`,at=this.send(type,{hero,round:1,op,...args,id});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},async turn(){const at=this.send('REQUEST_TURN_STATE',{});return (await this.wait(at,m=>m.type==='TURN_STATE')).data},close(){ws.close()}}}
async function room(options={}){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-heal-server-33627-')),p=await port(),name='HEALING-LOCAL',clients=[];let host;try{host=await server(dir,p,options);const a=await client(p,name,'Elara');clients.push(a);let at=a.send('NEW_GAME_JOIN',{game:fixture(options)});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await client(p,name,'Aldric');clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(p=>p.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');if(options.claim!==false){const claimed=await a.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claimed.type,'TURN_COMMAND_ACK')}return {a,b,dir,name,host,p,close:async()=>{for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true})}}}catch(e){for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});throw e}}
const shepherd={cardId:'H003-016',cardUid:'shepherd',allyHero:'Aldric',healHero:'Aldric',tileKey:'1,0'};
const uids=rows=>(rows||[]).map(c=>c.uid);



test('Hasted supplies four canonical Actions and ends at the next affected activation end',{timeout:20000},async()=>{
 const r=await room({statuses:['Hasted']});try{assert.equal((await r.a.turn()).actions.Elara,4);await r.a.rpc('TURN_COMMAND','PASS');assert.equal((await r.a.canonical()).data.game.heroRuntimeStates.Elara.conditions.includes('Hasted'),false)}finally{await r.close()}
});
test('server-owned duration survives a stale snapshot and expires only after the distinct extra activation',{timeout:20000},async()=>{
 const r=await room();try{
  await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['Frozen']}]});let packet=await r.a.canonical(),state=structuredClone(packet.data);assert.ok(state.game.heroRuntimeStates.Elara.statusDurations33628.Frozen);delete state.game.heroRuntimeStates.Elara.statusDurations33628;
  let at=r.a.send('GAME_PATCH_3322',{baseRevision:packet.revision,state});await r.a.wait(at,m=>m.type==='STATE');assert.ok((await r.a.canonical()).data.game.heroRuntimeStates.Elara.statusDurations33628.Frozen);
  const extra=await r.a.rpc('MECHANICS_COMMAND','EXTRA_TURN',{args:{}});assert.equal(extra.type,'MECHANICS_COMMAND_ACK');assert.equal((await r.a.canonical()).data.game.heroRuntimeStates.Elara.conditions.includes('Frozen'),true);
  await r.a.rpc('TURN_COMMAND','PASS');assert.equal((await r.a.canonical()).data.game.heroRuntimeStates.Elara.conditions.includes('Frozen'),false);
 }finally{await r.close()}
});
test('EQ119 authenticated Poisoned loss keeps Last Ember until the wielder ends the actual same-Round Orb turn',{timeout:20000},async t=>{
 const r=await room({wardblade:true,claim:false,statuses:['Poisoned']}),resumed=[];
 const stages=[],usedKey='Elara:EQ119:LastEmber';
 const Mechanics=require('../public/mechanics-rules-33621.js');
 const summary=g=>({
  round:g.round,phase:g.phase,turn:g.roomAuthority3300?.turnHero??null,wearerSequence:g.roomAuthority3300?.startSeqByHero?.Elara??0,
  allyStarted:!!g.roomAuthority3300?.started?.Aldric, wearerPassed:!!g.passedHeroes32521?.Elara,
  hp:g.heroRuntimeStates.Elara.hp,maxHp:g.heroRuntimeStates.Elara.maxHp,conditions:g.heroRuntimeStates.Elara.conditions,
  start:g.heroRuntimeStates.Elara.statusActivation33627?.start??null,end:g.heroRuntimeStates.Elara.statusActivation33627?.end??null,
  weapon:g.equipped.Elara.Weapon,owned:EquipmentInstances.equipmentCount(g,'Elara','EQ119'),
  carried:g.inventory.Elara.filter(item=>item.id==='EQ119').map(item=>item.qty),
  reserve:g.equipmentDecks.Legendary.filter(id=>id==='EQ119').length,
  activeEncounter:Mechanics.encounter(g),charge:g.equipmentAutoHit33613?.lastEmber?.Elara??null,
  used:g.equipmentAutoHit33613?.encounterUsed?.[usedKey]??null,
 });
 const saved=()=>JSON.parse(fs.readFileSync(path.join(r.dir,r.name+'.json'),'utf8')).state.game;
 const inspect=async peer=>{
  const canonical=(await peer.canonical()).data.game,value=summary(canonical);
  assert.deepEqual(summary(saved()),value);
  return value;
 };
 const rejoin=async peer=>{
  const credential=(await peer.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const closed=once(peer.ws,'close');peer.close();await closed;
  const candidate=await client(r.p,r.name,'Elara');resumed.push(candidate);
  await candidate.wait(candidate.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
  return candidate;
 };
 let wearer=r.a;
 try{
  const before=await inspect(wearer);stages.push(before);
  assert.equal(before.round,1);assert.equal(before.turn,null);assert.equal(before.hp,6);assert.equal(before.maxHp,10);
  assert.deepEqual(before.conditions,['Poisoned']);assert.equal(before.weapon,'EQ119');assert.equal(before.owned,1);assert.deepEqual(before.carried,[]);
  assert.equal(before.reserve,0);assert.equal(before.charge,null);assert.equal(before.used,null);
  assert.equal((await wearer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const armed=await inspect(wearer);stages.push(armed);
  const charge={encounter:armed.activeEncounter,armedToken:armed.start};
  assert.equal(armed.round,1);assert.equal(armed.turn,'Elara');assert.equal(armed.hp,5);assert.ok(armed.start);
  assert.equal(armed.activeEncounter,before.activeEncounter);
  assert.deepEqual(armed.charge,charge);assert.equal(armed.used,charge.encounter);
  wearer=await rejoin(wearer);
  assert.deepEqual(await inspect(wearer),{...armed,turn:null});
  assert.equal((await wearer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.deepEqual(await inspect(wearer),armed);
  const extra=await wearer.rpc('MECHANICS_COMMAND','EXTRA_TURN',{args:{}});
  assert.equal(extra.type,'MECHANICS_COMMAND_ACK',extra.data.reason);
  assert.equal(extra.data.result.extraTurn,'LT150');
  const during=await inspect(wearer);stages.push(during);
  assert.equal(during.round,1);assert.equal(during.turn,'Elara');assert.equal(during.hp,4);
  assert.equal(during.wearerSequence,armed.wearerSequence+1);assert.notEqual(during.start,armed.start);
  assert.equal(during.end,armed.start);assert.deepEqual(during.charge,charge);assert.equal(during.used,armed.used);
  assert.equal((await wearer.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  const ended=await inspect(wearer);stages.push(ended);
  assert.deepEqual(ended,{...during,turn:null,end:during.start,wearerPassed:true,charge:null});
  assert.equal(ended.allyStarted,false);
  wearer=await rejoin(wearer);
  assert.deepEqual(await inspect(wearer),ended);
  assert.deepEqual(await inspect(r.b),ended);
  t.diagnostic(JSON.stringify({item:'EQ119',hero:'Elara',trigger:'Poisoned',source:'LT150',stages,restored:true}));
 }finally{for(const peer of resumed)peer.close();await r.close()}
});
test('Shocked blocks the next canonical additional Action and then permits later gains',{timeout:20000},async()=>{
 const r=await room();try{
  await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['Shocked']}]});const before=(await r.a.turn()).actions.Elara;
  await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1});assert.equal((await r.a.turn()).actions.Elara,before);assert.equal((await r.a.canonical()).data.game.heroRuntimeStates.Elara.conditions.includes('Shocked'),false);
  await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:1});assert.equal((await r.a.turn()).actions.Elara,before+1);
 }finally{await r.close()}
});

test('Barrier remainder survives canonical receipts and cannot be reset by an old compatibility snapshot',{timeout:20000},async()=>{
 const r=await room({statuses:['Barrier']});try{
  const old=structuredClone((await r.a.canonical()).data);
  const receipt=await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',removeConditions:['Barrier'],addConditions:[{name:'Barrier',remaining:1}]}]});assert.equal(receipt.type,'HERO_COMMAND_ACK');
  let packet=await r.a.canonical();assert.deepEqual(packet.data.game.heroRuntimeStates.Elara.conditions,[{name:'Barrier',remaining:1}]);
  const at=r.a.send('GAME_PATCH_3322',{baseRevision:packet.revision,state:old});await r.a.wait(at,m=>m.type==='STATE');
  packet=await r.a.canonical();assert.deepEqual(packet.data.game.heroRuntimeStates.Elara.conditions,[{name:'Barrier',remaining:1}]);
  await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',removeConditions:[{name:'Barrier',remaining:1}]}]});
  assert.deepEqual((await r.a.canonical()).data.game.heroRuntimeStates.Elara.conditions,[]);
 }finally{await r.close()}
});

test('Knocked Down requires canonical Stand before spending Actions and removes it for exactly one Action',{timeout:20000},async()=>{
 const r=await room({statuses:['Knocked Down']});try{
  const denied=await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1});assert.equal(denied.type,'TURN_COMMAND_REJECTED');assert.match(denied.data.reason,/Stand/);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','REST')).type,'MECHANICS_COMMAND_REJECTED');
  const stood=await r.a.rpc('MECHANICS_COMMAND','STAND');assert.equal(stood.type,'MECHANICS_COMMAND_ACK');assert.equal(stood.data.result.cost,1);assert.equal((await r.a.turn()).actions.Elara,2);assert.equal((await r.a.canonical()).data.game.heroRuntimeStates.Elara.conditions.includes('Knocked Down'),false);
 }finally{await r.close()}
});

test('updating an existing Shaken usage receipt does not spend Ward as though Shaken were newly applied',{timeout:20000},async()=>{
 const r=await room({statuses:['Shaken','Ward']});try{
  const out=await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',removeConditions:['Shaken'],addConditions:[{name:'Shaken',usedRound:1}]}]});
  assert.equal(out.type,'HERO_COMMAND_ACK');assert.deepEqual((await r.a.canonical()).data.game.heroRuntimeStates.Elara.conditions,['Ward',{name:'Shaken',usedRound:1}]);
 }finally{await r.close()}
});

test('Focus Tonic commits cost and expiry once; stale snapshots cannot erase or resurrect its timer',{timeout:20000},async()=>{
 const r=await room({focusTonic:true});try{
  const used=await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC',{id:'FOCUS-ONCE'});
  assert.equal(used.type,'MECHANICS_COMMAND_ACK');assert.equal((await r.a.turn()).actions.Elara,2);
  let packet=await r.a.canonical(),g=packet.data.game,b=g.heroRuntimeStates.Elara;
  assert.ok(b.conditions.includes('Inspired'));assert.equal(g.inventory.Elara.find(x=>x.id==='LT009').qty,1);
  assert.equal(b.statusDurations33628.Inspired.duration,'Until the end of your next turn.');
  const appliedToken=b.statusDurations33628.Inspired.appliedToken;
  await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC',{id:'FOCUS-ONCE'});
  assert.equal((await r.a.turn()).actions.Elara,2);assert.equal((await r.a.canonical()).data.game.inventory.Elara.find(x=>x.id==='LT009').qty,1);
  packet=await r.a.canonical();const stale=structuredClone(packet.data);delete stale.game.heroRuntimeStates.Elara.statusDurations33628;
  let at=r.a.send('GAME_PATCH_3322',{baseRevision:packet.revision,state:stale});await r.a.wait(at,m=>m.type==='STATE');
  assert.equal((await r.a.canonical()).data.game.heroRuntimeStates.Elara.statusDurations33628.Inspired.appliedToken,appliedToken);
  const extra=await r.a.rpc('MECHANICS_COMMAND','EXTRA_TURN');assert.equal(extra.type,'MECHANICS_COMMAND_ACK');
  packet=await r.a.canonical();assert.ok(packet.data.game.heroRuntimeStates.Elara.conditions.includes('Inspired'));
  const beforeExpiry=structuredClone(packet.data);
  await r.a.rpc('TURN_COMMAND','PASS');packet=await r.a.canonical();assert.equal(packet.data.game.heroRuntimeStates.Elara.conditions.includes('Inspired'),false);
  at=r.a.send('GAME_PATCH_3322',{baseRevision:packet.revision,state:beforeExpiry});await r.a.wait(at,m=>m.type==='STATE');
  packet=await r.a.canonical();assert.equal(packet.data.game.heroRuntimeStates.Elara.conditions.includes('Inspired'),false);
  assert.equal(packet.data.game.inventory.Elara.find(x=>x.id==='LT009').qty,1);
 }finally{await r.close()}
});
test('Focus Tonic never shortens permanent canonical Inspired',{timeout:20000},async()=>{
 const r=await room({focusTonic:true,statuses:['Inspired']});try{
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC')).type,'MECHANICS_COMMAND_ACK');
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','EXTRA_TURN')).type,'MECHANICS_COMMAND_ACK');
  await r.a.rpc('TURN_COMMAND','PASS');assert.ok((await r.a.canonical()).data.game.heroRuntimeStates.Elara.conditions.includes('Inspired'));
 }finally{await r.close()}
});

test('canonical Ward preserves itself for neutral Wet and Exhausted, then blocks harmful Exposed',{timeout:20000},async()=>{
 const r=await room({statuses:['Ward']});try{
  assert.equal((await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['Wet','Exhausted']}]})).type,'HERO_COMMAND_ACK');
  let b=(await r.a.canonical()).data.game.heroRuntimeStates.Elara;assert.deepEqual(b.conditions,['Ward','Wet','Exhausted']);
  assert.equal((await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['Exposed']}]})).type,'HERO_COMMAND_ACK');
  b=(await r.a.canonical()).data.game.heroRuntimeStates.Elara;assert.deepEqual(b.conditions,['Wet','Exhausted']);
 }finally{await r.close()}
});

for(const [statuses,before,after,remaining]of [[['Hasted'],4,4,['Hasted']],[['Shocked'],3,2,[]],[['Exhausted'],3,2,['Exhausted']],[['Shocked','Exhausted'],3,2,['Shocked','Exhausted']]])test('canonical Stamina Draught: '+statuses.join(' and ')+' commits gain, cost and consumption once',{timeout:20000},async()=>{
 const r=await room({stamina:true,statuses});try{
  assert.equal((await r.a.turn()).actions.Elara,before);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','STAMINA_DRAUGHT',{id:'STAMINA-ONCE'})).type,'MECHANICS_COMMAND_ACK');
  assert.equal((await r.a.turn()).actions.Elara,after);let packet=await r.a.canonical();
  assert.equal(packet.data.game.inventory.Elara.find(x=>x.id==='LT011').qty,1);
  assert.deepEqual(packet.data.game.heroRuntimeStates.Elara.conditions,remaining);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','STAMINA_DRAUGHT',{id:'STAMINA-ONCE'})).type,'MECHANICS_COMMAND_ACK');
  assert.equal((await r.a.turn()).actions.Elara,after);packet=await r.a.canonical();assert.equal(packet.data.game.inventory.Elara.find(x=>x.id==='LT011').qty,1);
 }finally{await r.close()}
});

test('canonical Focus Tonic refreshes its own grant in an extra turn and a stale snapshot cannot shorten it',{timeout:20000},async()=>{
 const r=await room({focusTonic:true});try{
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC')).type,'MECHANICS_COMMAND_ACK');
  const old=structuredClone((await r.a.canonical()).data);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','EXTRA_TURN')).type,'MECHANICS_COMMAND_ACK');
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC')).type,'MECHANICS_COMMAND_ACK');
  let packet=await r.a.canonical(),b=packet.data.game.heroRuntimeStates.Elara,token=b.statusActivation33627.start;
  assert.equal(b.statusDurations33628.Inspired.sources.find(s=>s.source==='LT009').appliedToken,token);
  const at=r.a.send('GAME_PATCH_3322',{baseRevision:packet.revision,state:old});await r.a.wait(at,m=>m.type==='STATE');
  b=(await r.a.canonical()).data.game.heroRuntimeStates.Elara;
  assert.equal(b.statusDurations33628.Inspired.sources.find(s=>s.source==='LT009').appliedToken,token);
  await r.a.rpc('TURN_COMMAND','PASS');assert.ok((await r.a.canonical()).data.game.heroRuntimeStates.Elara.conditions.includes('Inspired'));
  assert.equal((await r.a.canonical()).data.game.inventory.Elara.some(x=>x.id==='LT009'),false);
 }finally{await r.close()}
});

test('canonical Focus Tonic resolves Asha status-grant healing once and holds its passive choice across replay',{timeout:20000},async()=>{
 const r=await room({focusTonic:true,tonicSupport:true,statuses:['Burning']});try{
  assert.equal((await r.a.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const before=(await r.a.canonical()).data.game.heroRuntimeStates.Elara.hp;
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC',{id:'FOCUS-ASHA-ONCE'})).type,'MECHANICS_COMMAND_ACK');
  let packet=await r.a.canonical(),g=packet.data.game,q=g.healingPassiveChoices33627.Elara[0];
  assert.equal(g.heroRuntimeStates.Elara.hp,before+2);assert.equal(q.label,'Spirit Conclave');assert.equal((await r.a.turn()).pendingByHero.Elara,true);assert.equal((await r.a.turn()).actions.Elara,0);assert.equal((await r.a.turn()).turnHero,'Elara');
  assert.equal((await r.a.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC',{id:'FOCUS-ASHA-ONCE'})).type,'MECHANICS_COMMAND_ACK');
  g=(await r.a.canonical()).data.game;assert.equal(g.heroRuntimeStates.Elara.hp,before+2);assert.equal(g.healingPassiveChoices33627.Elara.length,1);
  assert.equal((await r.a.rpc('MECHANICS_COMMAND','RESOLVE_HEAL_PASSIVE',{choiceId:q.id,accept:false})).type,'MECHANICS_COMMAND_ACK');
  assert.equal((await r.a.turn()).pendingByHero.Elara,false);
  assert.equal((await r.a.canonical()).data.game.healingPassiveChoices33627.Elara.length,0);
  assert.equal((await r.a.canonical()).data.game.heroRuntimeStates.Elara.hp,before+1);
 }finally{await r.close()}
});

test('WE015 actual paid Focus Tonic is rolled once by the room and Heartseed prevents the low roll without spending itself',{timeout:30000},async()=>{
 for(const heartseed of [false,true]){
  const r=await room({focusTonic:true,heartseed,hollowPressure:true,lowDice:true});let restart,rejoined;
  try{
   const tonicCount=g=>g.inventory.Elara.find(row=>row.id==='LT009')?.qty||0;
   const before=(await r.a.canonical()).data.game;
   const save=path.join(r.dir,r.name+'.json'),original=fs.readFileSync(save);
   fs.unlinkSync(save);fs.mkdirSync(save);
   try{
    const failed=await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC',{id:'FOCUS-PRESSURE'});
    assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED',failed.data.reason);
    assert.match(failed.data.reason,/Hollow Pressure could not be saved/);
    const unchanged=(await r.b.canonical()).data.game;
    assert.equal(unchanged.hollowPressure1061,undefined);
    assert.equal(tonicCount(unchanged),2);
    assert.equal(unchanged.heroRuntimeStates.Elara.actions,before.heroRuntimeStates.Elara.actions);
   }finally{fs.rmdirSync(save);fs.writeFileSync(save,original)}
   const used=await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC',{id:'FOCUS-PRESSURE'});
   assert.equal(used.type,'MECHANICS_COMMAND_ACK',used.data.reason);
   assert.equal(used.data.result.inspired,heartseed);
   const receipt=used.data.result.hollowPressure;
   assert.deepEqual([receipt.roll,receipt.hero,receipt.status,receipt.ward,receipt.lost],[1,'Elara','Inspired',heartseed,!heartseed]);
   const after=(await r.b.canonical()).data.game;
   assert.equal(tonicCount(after),1);
   assert.equal(after.heroRuntimeStates.Elara.actions,before.heroRuntimeStates.Elara.actions-1);
   assert.equal(after.heroRuntimeStates.Elara.conditions.includes('Inspired'),heartseed);
   assert.deepEqual(after.partyQuestItems,heartseed?['LT176']:[]);
   assert.deepEqual(after.hollowPressure1061,receipt);
   assert.equal((await r.a.rpc('MECHANICS_COMMAND','FOCUS_TONIC',{id:'FOCUS-PRESSURE'})).data.duplicate,true);

   const guarded=await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Aldric',addConditions:['Guarded']}]});
   assert.equal(guarded.type,'HERO_COMMAND_ACK',guarded.data.reason);
   const thePeer=(await r.b.canonical()).data.game;
   assert.equal(thePeer.conditions.includes('Guarded'),true);
   assert.deepEqual(thePeer.hollowPressure1061,receipt);
   r.a.ws.terminate();r.b.ws.terminate();
   await stop(r.host);restart=await server(r.dir,r.p,{lowDice:true});
   rejoined=await client(r.p,r.name,'Elara');
   const joined=await rejoined.wait(rejoined.send('JOIN',{}),m=>m.type==='ROOM_STATE');
   assert.deepEqual(joined.data.game.hollowPressure1061,receipt);
   assert.deepEqual(joined.data.game.partyQuestItems,heartseed?['LT176']:[]);
   assert.equal(tonicCount(joined.data.game),1);
  }finally{rejoined?.close();await stop(restart);await r.close()}
 }
});

test('EQ119 authenticated Ashen Wardblade Basic pays once and settles one Cinder Armor and the real Last Ember', {timeout:20000},async t=>{
 const r=await room({wardblade:true,wardbladeCombat:true,claim:false,statuses:['Poisoned']});
 const W=require('../public/enemy-world-v1074.js');
 const hero='Elara',usedKey=hero+':EQ119:LastEmber',peers=[];
 const read=async(peer=r.a)=>(await peer.canonical()).data.game;
 const file=path.join(r.dir,r.name+'.json');
 const disk=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const warrior=g=>W.all(g).find(({en})=>W.enemyId(en)==='E075')?.en;
 const summary=g=>({round:g.round,actions:g.roomAuthority3300.actions[hero],hp:g.heroRuntimeStates[hero].hp,
  enemyId:warrior(g)?.roomEnemyId3301,enemyHp:warrior(g)?.hp,armor:warrior(g)?.armor,
  charge:g.equipmentAutoHit33613?.lastEmber?.[hero]??null,used:g.equipmentAutoHit33613?.encounterUsed?.[usedKey]??null,
  weapon:g.equipped[hero].Weapon,owned:EquipmentInstances.equipmentCount(g,hero,'EQ119'),
  carried:g.inventory[hero].filter(row=>row.id==='EQ119').map(row=>row.qty),
  stock:g.equipmentDecks.Legendary.filter(id=>id==='EQ119').length});
 let owner=r.a;
 const claim=async()=>{const response=await owner.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(response.type,'TURN_COMMAND_ACK',response.data.reason)};
 const make=async stage=>{
  const game=await read(owner),target=warrior(game);
  return {sourceHash1074:W.C.source.sha256,id:'EQ119-PAID-'+stage,changes:[],weaponAttack33621:{wardbladeBasic1061:{
   targetId:target.roomEnemyId3301,hp:target.hp,activation:W.S.activationToken(game,hero),actions:game.roomAuthority3300.actions[hero]}}};
 };
 const submit=(command,peer=owner)=>peer.rpc('COMBAT_COMMAND','',command);
 const rejoin=async()=>{
  const credential=(await owner.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const closed=once(owner.ws,'close');owner.close();await closed;
  owner=await client(r.p,r.name,hero);peers.push(owner);
  await owner.wait(owner.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
 };
 try{
  const before=summary(await read(owner));assert.deepEqual(before,{round:1,actions:0,hp:6,
   enemyId:before.enemyId,enemyHp:17,armor:3,charge:null,used:null,weapon:'EQ119',owned:1,carried:[],stock:0});
  await claim();
  const armed=summary(await read(owner));assert.equal(armed.hp,5);assert.ok(armed.charge);
  const firstCommand=await make(1);
  const foreign=await submit({...firstCommand,id:'FOREIGN-EQ119'},r.b);
  assert.equal(foreign.type,'COMBAT_COMMAND_REJECTED');
  const forged=clone(firstCommand);
  forged.id='EQ119-FORGED-ATTACK';
  forged.weaponAttack33621.wardbladeBasic1061.lastEmber=3;
  assert.equal((await submit(forged)).type,'COMBAT_COMMAND_REJECTED');
  assert.deepEqual(summary(disk()),armed);
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await submit(firstCommand);assert.equal(failed.type,'COMBAT_COMMAND_REJECTED',failed.data.reason);
   assert.match(failed.data.reason,/Ashen Wardblade Attack could not be saved/);
   assert.deepEqual(summary(await read(r.b)),armed);
   assert.deepEqual(summary(disk()),armed);
  }finally{fs.rmdirSync(file+'.tmp')}
  const accepted=await submit(firstCommand);
  assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
  assert.deepEqual(accepted.data.wardbladeBasic1061,{lastEmber:3,armor:3,remainingArmor:2,
   incoming:9,enemyId:armed.enemyId,damage:8,hpBefore:17,hpAfter:9});
  const first=summary(await read(r.b)),firstExpected={...armed,enemyHp:9,actions:2,charge:null};
  assert.deepEqual(first,firstExpected);
  assert.deepEqual(summary(disk()),firstExpected);
  assert.equal((await submit(firstCommand)).data.duplicate,true);
  assert.equal((await submit({...firstCommand,id:'EQ119-STALE-NEW-ID'})).type,'COMBAT_COMMAND_REJECTED');
  const canonicalPacket=await r.b.canonical(),staleState=clone(canonicalPacket.data);
  staleState.game.equipmentAutoHit33613.lastEmber[hero]=clone(armed.charge);
  const compatibilityAt=r.b.send('GAME_PATCH_3322',{baseRevision:canonicalPacket.revision,state:staleState});
  const compatibility=await r.b.wait(compatibilityAt,m=>m.type==='STATE'||m.type==='GAME_PATCH_REJECTED_3322');
  assert.deepEqual(summary(await read(r.b)),firstExpected,compatibility.type);

  await rejoin();await claim();
  const restored=summary(await read(owner));assert.deepEqual(restored,firstExpected);
  const secondCommand=await make(2),secondReply=await submit(secondCommand);
  assert.equal(secondReply.type,'COMBAT_COMMAND_ACK',secondReply.data.reason);
  assert.deepEqual(secondReply.data.wardbladeBasic1061,{lastEmber:0,armor:3,remainingArmor:2,
   incoming:6,enemyId:armed.enemyId,damage:6,hpBefore:9,hpAfter:3});
  const second=summary(await read(r.b)),secondExpected={...firstExpected,enemyHp:3,actions:1};
  assert.deepEqual(second,secondExpected);
  assert.deepEqual(summary(disk()),secondExpected);
  t.diagnostic(JSON.stringify({item:'EQ119',before,armed,first,restored,second,firstReceipt:accepted.data.wardbladeBasic1061,
   secondReceipt:secondReply.data.wardbladeBasic1061,failedSaveRetained:true,staleRejected:true,duplicate:true}));
 }catch(error){t.diagnostic(r.host.log());throw error}
 finally{for(const peer of peers)peer.close();await r.close()}
});
