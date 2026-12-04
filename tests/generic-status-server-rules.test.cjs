'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const clone=x=>structuredClone(x);
function fixture({entry=false,prayer=false,passage=false,passive=false,crown=false}={}){
 const card=(id,uid)=>({id,uid,name:id==='H003-016'?'Shepherd the Faithful':'Prayer of Restoration',cost:1,category:id==='H003-016'?'Movement':'Support',speed:'Action'});
 const g={round:1,phase:'Hero Phase',activeHero:'Elara',partyHeroes:['Elara','Aldric'],hero:{x:0,y:0},hp:5,actions:0,conditions:[],inspired:false,heroDeck:[{id:'H001-001',uid:'aldric-entry-draw',name:'Audit draw'}],heroHand:[{id:'H001-002',uid:'aldric-initial',name:'Audit initial'}],heroDiscard:[],heroRuntimeStates:{Elara:{hp:5,maxHp:10,actions:3,x:0,y:0,conditions:[],deck:[1,2,3].map(n=>({id:'H003-001',uid:'elara-draw-'+n,name:'Audit draw '+n})),hand:prayer?[card('H003-013','prayer-1'),card('H003-013','prayer-2')]:[card('H003-016','shepherd')],discard:[]}},equipped:{Elara:{Weapon:null,Armor:null,Accessory:['EQ142']},Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]}},inventory:{Elara:[],Aldric:[]},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:100,reputation:0,xp:{Elara:500,Aldric:0},levels:{Elara:3,Aldric:1},heroKills3259:{Elara:0,Aldric:0},tiles:{'0,0':{id:'L001',name:'Origin',terrain:'Road',traits:['Outdoor'],edges:{E:true},visited:true,revealResolved:true,enc:false,enemies:[],searchLimit:1,searchCount:0},'1,0':{id:'L003',name:'Destination',terrain:'Road',traits:['Outdoor'],edges:{W:true},visited:!entry,revealResolved:true,enc:entry,enemies:[],searchLimit:1,searchCount:0}},pool:[],searchDeck:[],encDeck:[{id:'EN029',name:'Traveling Merchant',type:'Merchant',a:'Buy/sell Common Equipment',b:'Buy/sell Common or Uncommon Equipment',c:'Buy/sell up to Rare Equipment; one Item is free',d:'Buy/sell any non-Unique Equipment; one purchase costs 25 Gold less',reward:'Merchant access'}],encDiscard:[],campaign:{currentQuest:'Q002',activeEvent:'WE001',instanceId32537:'HEALING-SERVER-33627',day:1,downtime:false,questStatus:{Q002:'Available'},history:[],heroFates:{},q002:{resolved:false,wagons:[]}}};
 if(passage){g.partyHeroes.push('Asha');g.heroRuntimeStates.Asha={hp:10,maxHp:10,actions:0,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]};g.equipped.Asha={Accessory:[]};g.inventory.Asha=[];g.levels.Asha=5;g.asc329={totem:{'1,0':1}}}
 if(prayer){g.partyHeroes.push('Seraphine');g.seraphine={hp:11,maxHp:11,actions:0,x:0,y:0,conditions:[],oathboundRound:0};g.seraphineDeck=[];g.seraphineHand=[];g.seraphineDiscard=[];g.equipped.Seraphine={Accessory:[]};g.inventory.Seraphine=[];g.levels.Seraphine=1}
 if(passive){g.partyHeroes.push('Thorne');g.heroRuntimeStates.Thorne={hp:10,maxHp:10,actions:0,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]};g.equipped.Thorne={Accessory:[]};g.inventory.Thorne=[];g.levels.Thorne=7;g.tiles['0,0'].vineTerrain32526={owner:'Thorne'}}
 if(crown){
  g.equipped.Elara.Accessory.push('EQ109');
  g.heroRuntimeStates.Elara.conditions=['SE007','Ward'];
  g.heroRuntimeStates.Elara.statusDurations33628={Weakened:{duration:'Until removed.',appliedToken:'prior'}};
 }
 return g;
}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function server(dir,p){const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const s of[child.stdout,child.stderr])s.on('data',d=>log=(log+d).slice(-9000));for(let n=0;n<150;n++){if(child.exitCode!==null)throw Error(log);try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return {child,log:()=>log}}catch(_){}await new Promise(r=>setTimeout(r,40))}child.kill();throw Error(log||'Isolated server did not start')}
async function stop(host){if(host?.child.exitCode===null){const ended=once(host.child,'exit');host.child.kill('SIGTERM');await ended}}
async function client(p,room,hero){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<350;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,10))}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},async rpc(type,op,args={}){const id=args.id||`HEAL-WS-${Date.now()}-${Math.random()}`,at=this.send(type,{hero,round:1,op,...args,id});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},async turn(){const at=this.send('REQUEST_TURN_STATE',{});return (await this.wait(at,m=>m.type==='TURN_STATE')).data},close(){ws.close()}}}
async function room(options={}){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-heal-server-33627-')),p=await port(),name='HEALING-LOCAL',clients=[];let host;try{host=await server(dir,p);const a=await client(p,name,'Elara');clients.push(a);let at=a.send('NEW_GAME_JOIN',{game:fixture(options)});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await client(p,name,'Aldric');clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(p=>p.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');const claimed=await a.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claimed.type,'TURN_COMMAND_ACK');return {a,b,dir,name,host,close:async()=>{for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true})}}}catch(e){for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});throw e}}
const shepherd={cardId:'H003-016',cardUid:'shepherd',allyHero:'Aldric',healHero:'Aldric',tileKey:'1,0'};
const uids=rows=>(rows||[]).map(c=>c.uid);


test('Hero ledger applies immunity and consumes Ward without losing other condition additions',{timeout:20000},async()=>{
 const r=await room();try{
  await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['Ward']}]});
  await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['Burning','Inspired']}]});
  let g=(await r.a.canonical()).data.game;assert.equal(g.heroRuntimeStates.Elara.conditions.includes('Burning'),false);assert.equal(g.heroRuntimeStates.Elara.conditions.includes('Ward'),false);assert.equal(g.heroRuntimeStates.Elara.conditions.includes('Inspired'),true);
  await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['Burning']}]});g=(await r.a.canonical()).data.game;assert.equal(g.heroRuntimeStates.Elara.conditions.includes('Burning'),true);
  await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['Venomproof','Poisoned']}]});g=(await r.a.canonical()).data.game;assert.equal(g.heroRuntimeStates.Elara.conditions.includes('Venomproof'),true);assert.equal(g.heroRuntimeStates.Elara.conditions.includes('Poisoned'),false);
 }finally{await r.close()}
});

test('Hero ledger enforces Unbroken while preserving existing Weakened and independent Conditions',{timeout:20000},async()=>{
 const r=await room({crown:true});
 try{
  const S=require('../public/status-rules-33627.js');
  const before=(await r.a.canonical()).data.game.heroRuntimeStates.Elara;
  const addConditions=['Weakened',{name:'Weakened'},{id:'SE007'},'Inspired'];
  const result=await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions}]});
  assert.equal(result.type,'HERO_COMMAND_ACK',result.data.reason);
  for(const client of [r.a,r.b]){
   const unit=(await client.canonical()).data.game.heroRuntimeStates.Elara;
   assert.deepEqual(unit.conditions,['SE007','Ward','Inspired']);
   assert.deepEqual(unit.statusDurations33628.Weakened,before.statusDurations33628.Weakened);
  }
  const partial=await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',removeConditions:['SE007'],addConditions:[{name:'Weakened'}]}]});
  assert.equal(partial.type,'HERO_COMMAND_ACK',partial.data.reason);
  await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['SE007']}]});
  let unit=(await r.b.canonical()).data.game.heroRuntimeStates.Elara;
  assert.equal(S.has(unit,'Weakened'),false);assert.equal(S.has(unit,'Ward'),true);
  await r.a.rpc('HERO_COMMAND','',{changes:[{hero:'Elara',addConditions:['Vulnerable']}]});
  unit=(await r.b.canonical()).data.game.heroRuntimeStates.Elara;
  assert.deepEqual(unit.conditions,['Inspired']);
 }finally{await r.close()}
});
