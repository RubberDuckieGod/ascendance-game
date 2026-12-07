'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
const clone=x=>structuredClone(x);
function fixture({entry=false,prayer=false,passage=false,passive=false,wildGrowth=false}={}){
 const card=(id,uid)=>({id,uid,name:id==='H003-016'?'Shepherd the Faithful':'Prayer of Restoration',cost:1,category:id==='H003-016'?'Movement':'Support',speed:'Action'});
 const g={round:1,phase:'Hero Phase',activeHero:'Thorne',partyHeroes:['Thorne','Aldric'],hero:{x:0,y:0},hp:5,actions:0,conditions:[],inspired:false,heroDeck:[{id:'H001-001',uid:'aldric-entry-draw',name:'Audit draw'}],heroHand:[{id:'H001-002',uid:'aldric-initial',name:'Audit initial'}],heroDiscard:[],heroRuntimeStates:{Thorne:{hp:5,maxHp:10,actions:3,x:0,y:0,conditions:[],deck:[1,2,3].map(n=>({id:'H003-001',uid:'elara-draw-'+n,name:'Audit draw '+n})),hand:prayer?[card('H003-013','prayer-1'),card('H003-013','prayer-2')]:[card('H003-016','shepherd')],discard:[]}},equipped:{Thorne:{Weapon:null,Armor:null,Accessory:['EQ142']},Aldric:{Weapon:'EQ003',Armor:'EQ086',Shield:'EQ078',Accessory:[]}},inventory:{Thorne:[],Aldric:[]},partyQuestItems:[],lootDeck:[],lootDiscard:[],equipmentDecks:{Common:['EQ001']},gold:100,reputation:0,xp:{Thorne:500,Aldric:0},levels:{Thorne:3,Aldric:1},heroKills3259:{Thorne:0,Aldric:0},tiles:{'0,0':{id:'L001',name:'Origin',terrain:'Road',traits:['Outdoor'],edges:{E:true},visited:true,revealResolved:true,enc:false,enemies:[],searchLimit:1,searchCount:0},'1,0':{id:'L003',name:'Destination',terrain:'Road',traits:['Outdoor'],edges:{W:true},visited:!entry,revealResolved:true,enc:entry,enemies:[],searchLimit:1,searchCount:0}},pool:[],searchDeck:[],encDeck:[{id:'EN029',name:'Traveling Merchant',type:'Merchant',a:'Buy/sell Common Equipment',b:'Buy/sell Common or Uncommon Equipment',c:'Buy/sell up to Rare Equipment; one Item is free',d:'Buy/sell any non-Unique Equipment; one purchase costs 25 Gold less',reward:'Merchant access'}],encDiscard:[],campaign:{currentQuest:'Q002',activeEvent:'WE001',instanceId32537:'HEALING-SERVER-33627',day:1,downtime:false,questStatus:{Q002:'Available'},history:[],heroFates:{},q002:{resolved:false,wagons:[]}}};
 if(passage){g.partyHeroes.push('Asha');g.heroRuntimeStates.Asha={hp:10,maxHp:10,actions:0,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]};g.equipped.Asha={Accessory:[]};g.inventory.Asha=[];g.levels.Asha=5;g.asc329={totem:{'1,0':1}}}
 if(prayer){g.partyHeroes.push('Seraphine');g.seraphine={hp:11,maxHp:11,actions:0,x:0,y:0,conditions:[],oathboundRound:0};g.seraphineDeck=[];g.seraphineHand=[];g.seraphineDiscard=[];g.equipped.Seraphine={Accessory:[]};g.inventory.Seraphine=[];g.levels.Seraphine=1}
 if(passive){g.partyHeroes.push('Thorne');g.heroRuntimeStates.Thorne={hp:10,maxHp:10,actions:0,x:0,y:0,conditions:[],deck:[],hand:[],discard:[]};g.equipped.Thorne={Accessory:[]};g.inventory.Thorne=[];g.levels.Thorne=7;g.tiles['0,0'].vineTerrain32526={owner:'Thorne'}}
 g.conditions=wildGrowth?[]:['Bleeding','Burning'];
 if(wildGrowth){g.levels.Thorne=1;g.xp.Thorne=0;g.equipped.Thorne.Accessory=[];}
 g.heroRuntimeStates.Thorne.hand=[{id:wildGrowth?'H007-010':'H007-012',uid:wildGrowth?'growth-copy':'blessing',
  name:wildGrowth?'Wild Growth':"Nature's Blessing",cost:1,category:'Support',speed:'Action'}];return g;
}
async function port(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})}
async function server(dir,p){const child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(p),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const s of[child.stdout,child.stderr])s.on('data',d=>log=(log+d).slice(-9000));for(let n=0;n<150;n++){if(child.exitCode!==null)throw Error(log);try{if((await fetch(`http://127.0.0.1:${p}/health`)).ok)return {child,log:()=>log}}catch(_){}await new Promise(r=>setTimeout(r,40))}child.kill();throw Error(log||'Isolated server did not start')}
async function stop(host){if(host?.child.exitCode===null){const ended=once(host.child,'exit');host.child.kill('SIGTERM');await ended}}
async function client(p,room,hero){const ws=new WebSocket(`ws://127.0.0.1:${p}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<350;n++){const found=messages.slice(at).find(predicate);if(found)return found;await new Promise(r=>setTimeout(r,10))}throw Error('Missing reply; got '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},async rpc(type,op,args={}){const id=args.id||`HEAL-WS-${Date.now()}-${Math.random()}`,at=this.send(type,{hero,round:1,op,...args,id});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},async turn(){const at=this.send('REQUEST_TURN_STATE',{});return (await this.wait(at,m=>m.type==='TURN_STATE')).data},close(){ws.close()}}}
async function room(options={}){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-heal-server-33627-')),p=await port(),name='HEALING-LOCAL',clients=[];let host;try{host=await server(dir,p);const a=await client(p,name,'Thorne');clients.push(a);let at=a.send('NEW_GAME_JOIN',{game:fixture(options)});await a.wait(at,m=>m.type==='PARTY_LOBBY');const b=await client(p,name,'Aldric');clients.push(b);at=b.send('JOIN',{});await b.wait(at,m=>m.type==='PARTY_LOBBY');a.send('LOBBY_READY',{ready:true});b.send('LOBBY_READY',{ready:true});await a.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(p=>p.ready));at=a.send('START_ADVENTURE',{});await a.wait(at,m=>m.type==='ADVENTURE_START');const claimed=await a.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claimed.type,'TURN_COMMAND_ACK');return {a,b,dir,name,host,close:async()=>{for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true})}}}catch(e){for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});throw e}}
const shepherd={cardId:'H003-016',cardUid:'shepherd',allyHero:'Aldric',healHero:'Aldric',tileKey:'1,0'};
const uids=rows=>(rows||[]).map(c=>c.uid);



test("Nature's Blessing is atomic on the room server, preserves the unchosen Condition, and rejects replayed spending",{timeout:20000},async()=>{
 const r=await room();try{
  const args={cardId:'H007-012',cardUid:'blessing',targetHero:'Aldric',condition:'Bleeding'};
  const result=await r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',args);assert.equal(result.type,'MECHANICS_COMMAND_ACK');
  let g=(await r.a.canonical()).data.game;assert.equal(g.hp,6);assert.deepEqual(g.conditions,['Burning']);assert.equal(g.heroRuntimeStates.Thorne.actions,2);assert.equal(g.heroRuntimeStates.Thorne.discard.filter(c=>c.uid==='blessing').length,1);
  const at=r.a.send('MECHANICS_COMMAND',{id:result.data.id,hero:'Thorne',round:1,op:'PLAY_HEAL_SUMMON',...args});await r.a.wait(at,m=>m.type==='MECHANICS_COMMAND_ACK'&&m.data.id===result.data.id);
  g=(await r.b.canonical()).data.game;assert.equal(g.hp,6);assert.deepEqual(g.conditions,['Burning']);assert.equal(g.heroRuntimeStates.Thorne.actions,2);
 }finally{await r.close()}
});

test('H007-010 Wild Growth room saves one paid local grant until the recipient’s next turn ends',{timeout:20000},async()=>{
 const r=await room({wildGrowth:true}),file=path.join(r.dir,r.name+'.json'),source='H007-010:growth-copy';
 const view=g=>{
  const owner=g.heroRuntimeStates.Thorne;
  return {actions:owner.actions,hand:uids(owner.hand),discard:uids(owner.discard),recipientHp:g.hp,
   conditions:g.conditions,ownerConditions:owner.conditions,innateUsed:g.heroAbilityRuntime3362?.round?.['Thorne::Wild Growth'],
   grant:g.statusDurations33628?.Regenerating?.sources?.find(row=>row.source===source)};
 };
 const read=async(client=r.b)=>view((await client.canonical()).data.game);
 const saved=()=>view(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 try{
  const before=await read(),args={id:'paid-wild-growth-card',cardId:'H007-010',cardUid:'growth-copy',targetHero:'Aldric'};
  const play=changes=>r.a.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,...changes});
  assert.equal((await play({id:'incorrect-growth-target',targetHero:'Elara'})).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await r.b.rpc('MECHANICS_COMMAND','PLAY_HEAL_SUMMON',{...args,id:'growth-not-owner'})).type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await play();assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/);
  }finally{fs.rmdirSync(file+'.tmp');}
  assert.deepEqual(await read(),before);
  const played=await play();assert.equal(played.type,'MECHANICS_COMMAND_ACK',played.data.reason);
  assert.equal(played.data.result.regenerating,true);assert.equal(played.data.result.targetHero,'Aldric');
  const paid=await read();assert.match(paid.grant.duration,/end of your next turn/);
  assert.deepEqual(paid,{...before,actions:before.actions-1,hand:before.hand.filter(uid=>uid!=='growth-copy'),
   discard:[...before.discard,'growth-copy'],conditions:['Regenerating'],grant:paid.grant});
  assert.deepEqual(saved(),paid);
  const duplicate=await play();assert.equal(duplicate.data.duplicate,true);
  assert.deepEqual(await read(),paid);
  const ownerEnd=await r.a.rpc('TURN_COMMAND','PASS');assert.equal(ownerEnd.type,'TURN_COMMAND_ACK',ownerEnd.data.reason);
  const recipientStart=await r.b.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(recipientStart.type,'TURN_COMMAND_ACK',recipientStart.data.reason);
  const active=await read();assert.equal(active.recipientHp,paid.recipientHp+1);
  assert.deepEqual(active.conditions,['Regenerating']);assert.deepEqual(active.grant,paid.grant);
  const recipientEnd=await r.b.rpc('TURN_COMMAND','PASS');assert.equal(recipientEnd.type,'TURN_COMMAND_ACK',recipientEnd.data.reason);
  const expired=await read();assert.equal(expired.recipientHp,active.recipientHp);
  assert.deepEqual(expired.conditions,[]);assert.equal(expired.grant,undefined);
  assert.deepEqual(saved(),expired);
 }finally{await r.close()}
});
