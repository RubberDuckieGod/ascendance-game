'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events'),WebSocket=require('ws');
function fixture(){return {partyHeroes:['Aldric','Lyra'],activeHero:'Aldric',hp:14,maxHp:14,actions:0,hero:{x:0,y:0},heroDeck:[],heroHand:[],heroDiscard:[],conditions:[],lyra:{hp:8,maxHp:8,actions:0,x:0,y:0,conditions:[]},lyraDeck:[],lyraHand:[],lyraDiscard:[],round:1,phase:'Hero Phase',gold:37,reputation:0,inventory:{Aldric:[],Lyra:[]},equipped:{Aldric:{Weapon:'EQ003',Armor:'EQ086',Accessory:[]},Lyra:{Weapon:'EQ037',Armor:'EQ082',Accessory:[]}},lootDeck:['LT001'],lootDiscard:[],equipmentDecks:{Common:[]},partyQuestItems:[],xp:{Aldric:0,Lyra:0},levels:{Aldric:1,Lyra:1},tiles:{'0,0':{id:'L000',name:'Stonebrook',visited:true,enemies:[{id:'E001',type:'Raider',name:'Last Encounter Raider',hp:1,maxHp:4,armor:0,conditions:[],encounterToken:'COMPLETION-FINAL-ACTION'}]}},activeEncounter320:{token:'COMPLETION-FINAL-ACTION',id:'EN008',name:'Roadside Ambush',severity:7,reward:'15 Gold; Reputation as listed',origin:{x:0,y:0}},campaign:{instanceId32537:'ISOLATED-COMPLETION-33627',currentQuest:'Q002',activeEvent:'WE001',day:1,downtime:false,questStatus:{Q002:'Available'},heroFates:{},q002:{resolved:false,wagons:[]}}}}
async function freePort(){return new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port))})})}
async function start(dir,port,{confirmListeningChild=false}={}){
 const source=process.env.ASCENDANCE_ENCOUNTER_COMPLETION_TEST_SERVER||path.resolve(__dirname,'../server.js'),child=spawn(process.execPath,[source],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:String(port),ASCENDANCE_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});let log='';for(const stream of[child.stdout,child.stderr])stream.on('data',s=>log=(log+s).slice(-10000));
 if(confirmListeningChild){
  // An unrelated fixture can answer /health before our child binds the port.
  const readyLine=`running on port ${port}; persistent saves ENABLED at ${dir}`;
  for(let attempt=0;attempt<200;attempt++){
   if(child.exitCode!==null)throw Error(log);
   if(log.includes(readyLine))return child;
   await new Promise(resolve=>setTimeout(resolve,25));
  }
  child.kill();throw Error(log||'The spawned fixture server did not own the listening port.');
 }
 for(let n=0;n<200;n++){if(child.exitCode!==null)throw Error(log);try{if((await fetch(`http://127.0.0.1:${port}/health`)).ok)return child}catch(_){}await new Promise(r=>setTimeout(r,25))}child.kill();throw Error(log||'Local server startup deadline');
}
async function stop(child){if(child?.exitCode===null){const ended=once(child,'exit');child.kill('SIGTERM');await ended}}
async function connect(port,room,hero){
 const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`),messages=[];ws.on('message',raw=>messages.push(JSON.parse(String(raw))));await once(ws,'open');
 return {ws,messages,send(type,data){const at=messages.length;ws.send(JSON.stringify({type,room,from:hero,data}));return at},async wait(at,predicate){for(let n=0;n<300;n++){const m=messages.slice(at).find(predicate);if(m)return m;await new Promise(r=>setTimeout(r,10))}throw Error('Missing local reply: '+messages.slice(at).map(m=>m.type+':'+(m.data?.reason||'')).join(','))},async rpc(type,op,extra={}){const id=extra.id||`COMPLETION-${Date.now()}-${Math.random()}`,at=this.send(type,{id,op,hero,round:1,...extra});return this.wait(at,m=>m.data?.id===id&&/_(ACK|REJECTED)$/.test(m.type))},async canonical(){const at=this.send('REQUEST_STATE',{});return this.wait(at,m=>m.type==='ROOM_STATE')},close(){ws.close()}};
}

const regionalEncounterCards=require('../public/encounter-deck-rules-33624.js');
const regionalEncounterEffects=require('../public/encounter-effects-v1070.js');
const preparedAmbush=require('../public/search-prepared-ambush-1061.js');
const searchTravelGold=require('../public/search-travel-gold-1061.js');
const statusRules=require('../public/status-rules-33627.js');
const regionalEncounterSites={
 MINE:{id:'L095',name:'Outer Mine',terrain:'Mine',type:'Mine',traits:['Ironspine','Mine','Industrial']},
 MOUNTAIN:{id:'L094',name:'Stonegate Pass',terrain:'Mountain',type:'Pass',traits:['Ironspine','Mountain']},
 FORGE:{id:'L089',name:'High Forge',terrain:'Urban',type:'Forge District',traits:['Ironspine','Forge','Industrial']},
 DEEP_ROAD:{id:'L102',name:'Deep Road Threshold',terrain:'Ancient',type:'Deep Road',traits:['Ironspine','Deep Road']},
 RUINS:{id:'L104',name:'Abandoned Clan Hall',terrain:'Ancient',type:'Clan Hall',traits:['Ironspine','Clan','Deep Road'],keywords:['Ruins','Civilian History','Restricted']},
 FOREST:{id:'L001',name:'Forest Path',terrain:'Forest',type:'Trail',traits:['Outdoor','Forest']},
 VERDANT_FOREST:{id:'L136',name:'Rootway Crossing',terrain:'Forest',traits:['Verdant Reach','Rootway']},
 GROVE:{id:'L138',name:'Moonherb Glade',terrain:'Grove',traits:['Verdant Reach','Herb','Spirit']},
 RIVER:{id:'L135',name:'Whispering Stream',terrain:'River',traits:['Verdant Reach','Stream']},
 VERDANT_HUB:{id:'L125',name:'Eldergrove',terrain:'Urban',traits:['Verdant Reach','Hub','Living City']},
 COAST:{id:'L173',name:"Wreckers' Beach",terrain:'Coast',traits:['Storm Coast','Wreck']},
 WRECK:{id:'L182',name:'Wreckfield',terrain:'Sea',traits:['Storm Coast','Wreckfield'],keywords:['Wreck','Hazard']},
 DOCK:{id:'L168',name:'Stormgate Docks',terrain:'Dock',traits:['Storm Coast','Dock']},
 DESERT:{id:'L207',name:'Salt Dunes',terrain:'Desert',traits:['Sunscar','Dunes']},
 GLASS:{id:'L203',name:'Glasswright Enclave',terrain:'Urban',traits:['Sunspire','Glasswright'],keywords:['Crafting','Glass']},
 SUNSPIRE:{id:'L200',name:'Sunspire',terrain:'Urban',traits:['Sunscar','Hub']},
 STORM:{id:'L179',name:'Stormwatch Isle',terrain:'Coast',traits:['Storm Coast','Isle'],keywords:['Storm','Watch']},
 SOLAR:{id:'L210',name:'Fallen Obelisk',terrain:'Ruins',traits:['Sunscar','Obelisk'],keywords:['Ancient','Solar']},
};
const regionalEncounterRules={
 EN046:{site:'MINE',quest:'Q025',event:'WE009',track:'c3Instability',choiceKey:'scree',suite:'Ironspine'},
 EN049:{site:'MINE',quest:'Q025',event:'WE009',track:'c3Instability',choiceKey:'ore-reward',suite:'Ironspine'},
 EN059:{site:'FORGE',quest:'Q025',event:'WE009',track:'c3Instability',choiceKey:'forge-cache',suite:'Ironspine'},
 EN072:{site:'GROVE',quest:'Q039',event:'WE013',track:'c4Blight',choiceKey:'herb-cache',suite:'resource cache'},
 EN086:{site:'WRECK',quest:'Q053',event:'WE018',track:'c5Doomtide',choiceKey:'wreck-cache',suite:'resource cache'},
 EN098:{site:'DESERT',quest:'Q061',event:'WE021',track:'c6Sunfall',choiceKey:'wreck-cache',suite:'resource cache'},
};
const regionalEncounterMatrix={
 EN046:[
  {label:'calm 1–2 choice discards the owner’s card and awards one Ore',severity:1,pressure:2,choice:'0:scree-iron',discard:true,material:'LT037'},
  {label:'calm 1–2 damage alternative affects only the owner',severity:2,pressure:2,choice:'alternative',damage:[1,0],material:'LT037'},
  {label:'EQ108 Falling Scree opens a read-only Vanish choice after its 1–2 damage and before Ore',severity:2,pressure:2,
   choice:'alternative',damage:[1,0],material:'LT037',vanish:'0,1',saveFailure:true},
  {label:'EQ108 Falling Scree keeps the Critical Cave-In when the wearer stays after one hit',severity:1,pressure:7,
   choice:'alternative',damage:[1,0],material:'LT037',vanish:'stay',hazard:true},
  {label:'calm 3–4 damages only Heroes at the mine',severity:3,pressure:2,remote:true,damage:[1,0],material:'LT037'},
  {label:'calm 5–6 places one Cave-In and deals one damage',severity:5,pressure:2,damage:[1,1],hazard:true,material:'LT037'},
  {label:'calm 7+ places one Cave-In and deals two damage',severity:7,pressure:2,damage:[2,2],hazard:true,material:'LT037'},
  {label:'EQ137 Weathered protects only the equipped Hero from Falling Scree and saves the Round use',severity:7,pressure:2,
   damage:[1,2],hazard:true,material:'LT037',weathered:true,saveFailure:true},
  {label:'EQ137 Weathered respects a saved legacy use through the next Falling Scree in the same Round',severity:3,pressure:2,
   damage:[1,1],material:'LT037',weathered:true,weatheredSpent:true},
  {label:'Instability 3 shifts 1–2 to party damage',severity:2,pressure:3,damage:[1,1],material:'LT037'},
  {label:'Instability 5 shifts 3–4 to a Cave-In',severity:4,pressure:5,damage:[1,1],hazard:true,material:'LT037'},
  {label:'Instability 4 shifts 5–6 to two damage',severity:6,pressure:4,damage:[2,2],hazard:true,material:'LT037'},
  {label:'Critical Instability adds a single Cave-In to 1–2 without scaling damage',severity:1,pressure:7,choice:'alternative',damage:[1,0],hazard:true,stock:['LT001']},
  {label:'Critical 5–6 retains exactly one Cave-In without a band shift',site:'MOUNTAIN',severity:5,pressure:6,damage:[1,1],hazard:true,stock:['LT001']},
  {label:'Instability 5 caps the 7+ Mountain band',site:'MOUNTAIN',severity:8,pressure:5,damage:[2,2],hazard:true,material:'LT037'},
  {label:'Forest filters the printed Mine/Mountain draw',site:'FOREST',severity:3,forbidden:true},
 ],
 EN049:[
  {label:'1–2 draws exactly one Common Ore past other stock',severity:1,stock:['LT055','LT035','LT031'],material:'LT031'},
  {label:'Critical 1–2 extracts Common Ore and hits only its active Hero',severity:2,pressure:6,stock:['LT037','LT032'],material:'LT032',damage:[1,0]},
  {label:'Critical 1–2 with no Common Ore resolves without rockfall',severity:1,pressure:6,stock:['LT001','LT035']},
  {label:'3–4 draws Ore and gives ten Gold',severity:3,stock:['LT060','LT037'],material:'LT037',gold:10},
  {label:'Critical 3–4 Gold-only extraction still incurs rockfall',severity:4,pressure:7,stock:['LT060'],gold:10,damage:[1,0]},
  {label:'5–6 material branch takes the available Uncommon craft card',severity:5,stock:['LT001','LT067','LT060'],choice:'material',material:'LT060'},
  {label:'Critical 5–6 Gold choice gives 25 without touching stock',severity:6,pressure:6,stock:['LT035'],choice:'gold',gold:25,damage:[1,0]},
  {label:'7+ material branch takes the available Rare Aether Bloom',severity:7,stock:['LT037','LT067'],choice:'material',material:'LT067'},
  {label:'Critical 7+ Gold choice gives 40 without touching stock',severity:8,pressure:7,stock:['LT067'],choice:'gold',gold:40,damage:[1,0]},
  {label:'EQ108 takes the finite Uncommon reward before the hit and offers Vanish to the Mine Hero',severity:5,pressure:6,
   stock:['LT001','LT060','LT065'],choice:'material',material:'LT060',damage:[1,0],vanish:'0,1',rewardBeforeVanish:true,saveFailure:true},
  {label:'Mountain roll remains unmodified by Critical Instability',site:'MOUNTAIN',pressure:7,rolled:true},
  {label:'Forest filters the printed Mine/Mountain draw',site:'FOREST',severity:3,forbidden:true},
 ],
 EN059:[
  {label:'1–2 always gives 15 Gold',severity:1,stock:['LT031'],gold:15},
  {label:'Critical 1–2 extracts 15 Gold and one rockfall hit',severity:2,pressure:7,stock:['LT031'],gold:15,damage:[1,0]},
  {label:'3–4 takes a Common material',severity:3,site:'DEEP_ROAD',stock:['LT001','LT031','LT065'],choice:'material',material:'LT031'},
  {label:'Critical 3–4 gives 25 Gold and one rockfall hit',severity:4,pressure:6,stock:['LT031'],choice:'gold',gold:25,damage:[1,0]},
  {label:'5–6 takes an Uncommon material',severity:5,site:'RUINS',stock:['LT031','LT060'],choice:'material',material:'LT060'},
  {label:'5–6 gives 40 Gold and leaves material in stock',severity:6,stock:['LT060'],choice:'gold',gold:40},
  {label:'Critical 7+ takes a Rare material and hits only the active Hero',severity:7,pressure:7,stock:['LT037','LT065'],choice:'material',material:'LT065',damage:[1,0]},
  {label:'7+ gives 60 Gold and leaves material in stock',severity:8,stock:['LT065'],choice:'gold',gold:60},
  {label:'EQ108 takes the hit before the Rare reward and lets the High Forge Hero Stay',severity:7,pressure:7,
   stock:['LT037','LT065'],choice:'material',material:'LT065',damage:[1,0],vanish:'stay',saveFailure:true},
  {label:'Critical Instability roll adds no Severity',pressure:7,rolled:true},
  {label:'Forest filters the printed Forge/Ruins/Deep Road draw',site:'FOREST',severity:3,forbidden:true},
 ],
 EN072:[
  {label:'1–2 draws one stocked Common Herb after unrelated stock',severity:1,stock:['LT031','LT058','LT055','LT056'],material:'LT055'},
  {label:'Critical 3–4 at River takes one Herb and 15 Gold and hits the active Hero',site:'RIVER',severity:3,pressure:6,stock:['LT031','LT059'],material:'LT059',gold:15,damage:[1,0],saveFailure:true},
  {label:'First Cure Distilled prevents Critical damage at Forest without changing stock transfer or spending Vanish',site:'VERDANT_FOREST',severity:4,pressure:7,firstCure:true,stock:['LT058','LT059'],material:'LT058',gold:15,preventVanish:true},
  {label:'EQ108 moves the active Moonherb Glade Hero before the finite Herb reward after Critical Blight damage',severity:5,pressure:6,
   stock:['LT035','LT067','LT058'],choice:'material',material:'LT058',damage:[1,0],vanish:'0,1',destination:regionalEncounterSites.VERDANT_FOREST,saveFailure:true},
  {label:'5–6 offers one Uncommon Alchemy material',severity:5,stock:['LT035','LT067','LT058'],choice:'material',material:'LT058'},
  {label:'Critical 5–6 Gold choice pays 30 and deals one damage while the Cure is absent',severity:6,pressure:6,stock:['LT058'],choice:'gold',gold:30,damage:[1,0]},
  {label:'7+ offers a finite Rare-eligible Alchemy material',severity:7,stock:['LT062','LT065','LT067'],choice:'material',material:'LT065'},
  {label:'7+ Gold choice pays 50 without taking the Rare Herb',severity:8,stock:['LT067'],choice:'gold',gold:50},
  {label:'7+ without eligible material pays 50 without consuming other stock',severity:8,stock:['LT062','LT001'],gold:50},
  {label:'Critical Blight adds no Severity to a rolled Travel draw',pressure:7,rolled:true},
  {label:'Eldergrove filters the printed Forest, Grove and River draw',site:'VERDANT_HUB',severity:3,forbidden:true},
 ],
 EN086:[
  {label:'1–2 gives exactly 15 Gold',severity:1,stock:['LT031'],gold:15},
  {label:'Critical 3–4 at the Hero’s implicit Coast origin takes 25 Gold and one Common material and hits the active Hero',site:'COAST',quest:'Q050',event:'WE017',severity:3,pressure:6,stock:['LT001','LT037','LT031'],material:'LT031',gold:25,damage:[1,0],saveFailure:true,implicitOrigin:true},
  {label:'5–6 offers one finite Uncommon material',severity:5,stock:['LT001','LT065','LT039'],choice:'material',material:'LT039'},
  {label:'Critical Doomtide hits only the unguarded extractor who takes 40 Gold',severity:6,pressure:6,stock:['LT039'],choice:'gold',gold:40,damage:[1,0],peerGuarded:true},
  {label:'Guarded prevents Critical Wreck Cache damage and leaves Vanish available when extracting Rare material',severity:7,pressure:7,stock:['LT001','LT065'],choice:'material',material:'LT065',guarded:true,preventVanish:true},
  {label:'EQ108 moves the active Wreckers’ Beach Hero before the finite material reward after Critical Doomtide damage',
   site:'COAST',quest:'Q050',event:'WE017',severity:5,pressure:6,stock:['LT001','LT065','LT039'],choice:'material',material:'LT039',
   damage:[1,0],vanish:'0,1',destination:{id:'L169',name:'Breakwater',terrain:'Coast',traits:['Storm Coast']},saveFailure:true},
  {label:'7+ Gold choice pays 60 without moving the Rare material',severity:8,stock:['LT065'],choice:'gold',gold:60},
  {label:'Critical Doomtide adds no Severity to a rolled Travel draw',pressure:7,rolled:true},
  {label:'Stormgate Docks filters the printed Wreck and Coast draw',site:'DOCK',severity:3,forbidden:true},
 ],
 EN098:[
  {label:'1–2 gives exactly 15 Gold',severity:1,stock:['LT031'],gold:15},
  {label:'Critical 3–4 gives 25 Gold and one Common material and hits the active Hero',severity:3,pressure:6,stock:['LT001','LT039','LT038'],material:'LT038',gold:25,damage:[1,0],saveFailure:true},
  {label:'5–6 at a printed Glass site draws an Uncommon runic material past ordinary steel',site:'GLASS',quest:'Q070',event:'WE024',severity:5,stock:['LT039','LT069','LT063'],choice:'material',material:'LT069'},
  {label:'5–6 without eligible Glass or Rune stock pays 40 instead',severity:5,stock:['LT039','LT062'],gold:40},
  {label:'Critical Sunfall hits only the unguarded extractor who takes 40 Gold',severity:6,pressure:6,stock:['LT063'],choice:'gold',gold:40,damage:[1,0],peerGuarded:true},
  {label:'Guarded prevents Critical Glasswright Cache damage and leaves Vanish available when extracting a Rare material',severity:7,pressure:7,stock:['LT065','LT069'],choice:'material',material:'LT065',guarded:true,preventVanish:true},
  {label:'EQ108 lets the active Salt Dunes Hero Stay before the finite runic reward after Critical Sunfall damage',severity:6,pressure:6,
   stock:['LT039','LT069','LT063'],choice:'material',material:'LT069',damage:[1,0],vanish:'stay',
   destination:{id:'L208',name:'Scorched Road',terrain:'Desert',traits:['Sunscar','Road']},saveFailure:true},
  {label:'7+ Gold choice pays 60 without taking the Rare material',severity:8,stock:['LT065'],choice:'gold',gold:60},
  {label:'Critical Sunfall adds no Severity to a rolled Travel draw',pressure:7,rolled:true},
  {label:'Urban Sunspire filters the printed Glass and Desert draw',site:'SUNSPIRE',severity:3,forbidden:true},
 ],
};

for(const [id,scenarios] of Object.entries(regionalEncounterMatrix))test(`${id} current authenticated ${regionalEncounterRules[id].suite} branches, terrain and saved receipts`,{timeout:45000},async t=>{
 const rule=regionalEncounterRules[id];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-encounter-receipts-')),port=await freePort(),clients=[];
 const canonical=regionalEncounterCards.catalog({campaign:{currentQuest:rule.quest}}).find(card=>card.id===id);
 assert.ok(canonical,id);
 const settlers=[];
 let child;
 try{
  for(let index=0;index<scenarios.length;index++){
   const spec=scenarios[index],room=`REGION-${id}-${index}`,file=path.join(dir,room+'.json'),g=fixture();
   const tile=regionalEncounterSites[spec.site??rule.site],quest=spec.quest??rule.quest;
   const [currentKey,otherKey]=spec.vanish?['0,0','0,1']:spec.implicitOrigin?['1,0','0,0']:['0,0','1,0'];
   g.tiles={[currentKey]:{...tile,visited:true,revealed:true,edges:spec.vanish?{S:1}:{E:1},enemies:[]},
    [otherKey]:{...(spec.destination??regionalEncounterSites.MOUNTAIN),visited:true,revealed:true,edges:spec.vanish?{N:1}:{W:1},enemies:[]}};
   if(spec.implicitOrigin){g.hero.x=1;g.lyra.x=1;}
   Object.assign(g.campaign,{currentQuest:quest,activeEvent:spec.event??rule.event,questStatus:{[quest]:'Available'},[rule.track]:spec.pressure??2});
   if(spec.firstCure)g.campaign.c4FirstCureDistilled=true;
   if(spec.guarded)g.conditions=['Guarded'];
   if(spec.peerGuarded)g.lyra.conditions=['Guarded'];
   if(spec.weathered)g.equipped.Aldric.Armor='EQ137';
   if(spec.vanish||spec.preventVanish){
    g.equipped.Aldric.Accessory=['EQ108'];
    g.equippedInstances1061={Aldric:{'Accessory:0':{
     id:'EQ108',key:'equipment:EQ108',kind:'equipment',qty:1,instanceId:'vanish-'+id,
    }}};
   }
   if(spec.weatheredSpent)g.equipmentLoot33612={'eq137:round':g.round};
   g.heroHand=[{id:'H001-001',uid:'scree-iron',name:'Strike'}];
   g.encDeck=[{...canonical,...(spec.rolled?{}:{fixedSeverity:spec.severity}),...(spec.vanish?{uid:'vanish-card-'+id}:{})}];
   g.encDiscard=[];g.activeEncounter320=null;
   g.lootDeck=spec.stock??['LT001','LT037'];g.lootDiscard=[];g.actions=3;g.lyra.actions=3;
   if(spec.remote)g.lyra.x=1;
   fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  child=await start(dir,port);
  for(let index=0;index<scenarios.length;index++)await t.test(scenarios[index].label,async()=>{
   const spec=scenarios[index],room=`REGION-${id}-${index}`,file=path.join(dir,room+'.json');
   const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');clients.push(actor,peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const turn=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
   const drawCommand={id:'regional-draw',source:'Travel',origin:spec.implicitOrigin?{}:{x:0,y:0,hero:'Aldric'}};
   if(index===0||spec.implicitOrigin){
    const before=read();
    fs.mkdirSync(file+'.tmp');
    try{
     const rollback=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',drawCommand);
     assert.equal(rollback.type,'EXPLORATION_COMMAND_REJECTED');
     assert.match(rollback.data.reason,/could not be saved/i);
     assert.deepEqual(read(),before);
    }finally{fs.rmdirSync(file+'.tmp');}
   }
   const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',drawCommand);
   if(spec.forbidden){
    assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(draw.data.reason,/No eligible Travel Encounter/);
    assert.ok(read().encDeck.some(card=>card.id===id));
    return;
   }
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const pending=draw.data.result.pending;
   assert.equal(pending.card.id,id);
   if(spec.implicitOrigin)assert.deepEqual(pending.origin,{x:1,y:0,hero:'Aldric'});
   if(spec.rolled){
    assert.equal(pending.severityMode,'rolled');
    assert.equal(pending.severity,pending.baseRoll);
    assert.equal(pending.worldModifier,0);
    assert.equal(pending.regionalPressure1070??0,0);
    return;
   }
   assert.equal(pending.severity,spec.severity);
   const before=read();
   const reward=spec.choice?{[rule.choiceKey]:spec.choice}:{};
   const vanish=spec.vanish?{'cloak-vanish':spec.vanish}:{};
   const command={id:'regional-resolve',encounterSerial33621:pending.encounterSerial33621,
    encounterChoices1070:{...reward,...vanish}};
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
   if(spec.preventVanish){
    const denied=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...command,id:'prevented-vanish',
     encounterChoices1070:{...reward,'cloak-vanish':'stay'}});
    assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(denied.data.reason,/Vanish requires damage/);
    assert.deepEqual(read(),before);
   }
   if(spec.choice){
    const unchosen=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...command,id:'choice-required',encounterChoices1070:{}});
    assert.equal(unchosen.type,'EXPLORATION_COMMAND_REJECTED');
    assert.deepEqual(read(),before);
    if(spec.vanish){
     const scree=id==='EN046',inputFirst=scree||spec.rewardBeforeVanish;
     assert.match(unchosen.data.reason,scree?/choose a card to discard/i:inputFirst?/Choose the printed reward/:/Vanish.*connected Location/);
     const first=inputFirst?reward:vanish;
     const missing=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...command,id:'second-choice-required',encounterChoices1070:first});
     assert.equal(missing.type,'EXPLORATION_COMMAND_REJECTED');
     assert.match(missing.data.reason,inputFirst?/Vanish.*connected Location/:/Choose the printed reward/);
     assert.deepEqual(read(),before);
     if(scree){
      const probe={...command,id:'scree-vanish-probe',encounterChoices1070:reward,screeVanishProbe1071:true};
      assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',probe)).type,'EXPLORATION_COMMAND_REJECTED');
      const offered=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',probe);
      assert.equal(offered.type,'EXPLORATION_COMMAND_ACK',offered.data.reason);
      assert.equal(offered.data.result.changed,false);
      assert.deepEqual(offered.data.result.screeVanishChoice1071.options,[
       {value:'stay',label:'Stay here'},{value:'0,1',label:'Stonegate Pass'},
      ]);
      assert.deepEqual(read(),before);
      assert.deepEqual((await peer.canonical()).data.game,before);
     }
     const invalid=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...command,id:'wrong-vanish-destination',
      encounterChoices1070:{...reward,'cloak-vanish':'2,0'}});
     assert.equal(invalid.type,'EXPLORATION_COMMAND_REJECTED');
     assert.match(invalid.data.reason,/current connected revealed Location/);
     assert.deepEqual(read(),before);
    }
   }
   if(index===0||spec.saveFailure){
    fs.mkdirSync(file+'.tmp');
    try{
     const rollback=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
     assert.equal(rollback.type,'EXPLORATION_COMMAND_REJECTED');
     assert.match(rollback.data.reason,/could not be saved/i);
     assert.deepEqual(read(),before);
     assert.deepEqual((await peer.canonical()).data.game,before);
    }finally{fs.rmdirSync(file+'.tmp');}
   }
   const accepted=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
   assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
   const settled=read(),remaining=[...before.lootDeck];
   if(spec.material)remaining.splice(remaining.indexOf(spec.material),1);
   assert.equal(settled.gold,before.gold+(spec.gold??0));
   assert.equal(settled.hp,before.hp-(spec.damage?.[0]??0));
   assert.equal(settled.lyra.hp,before.lyra.hp-(spec.damage?.[1]??0));
   if(spec.weathered&&!spec.weatheredSpent)assert.equal(settled.armorDefense1061?.rounds.EQ137,before.round);
   if(spec.weatheredSpent)assert.equal(settled.equipmentLoot33612?.['eq137:round'],before.round);
   if(spec.guarded)assert.equal(statusRules.has(settled,'Guarded'),true);
   if(spec.peerGuarded)assert.equal(statusRules.has(settled.lyra,'Guarded'),true);
   if(spec.firstCure)assert.equal(settled.campaign.c4FirstCureDistilled,true);
   if(spec.preventVanish){
    assert.equal(settled.cloakVanish1061,undefined);
    assert.equal(statusRules.has(settled,'Hidden'),false);
    assert.equal(settled.equippedInstances1061.Aldric['Accessory:0'].instanceId,'vanish-'+id);
   }
   assert.equal(settled.actions,before.actions);
   if(spec.vanish){
    const moved=spec.vanish!=='stay';
    assert.deepEqual(settled.hero,{x:0,y:Number(moved)});
    assert.deepEqual(settled.lyra,before.lyra);
    assert.equal(statusRules.has(settled,'Hidden'),true);
    assert.equal(settled.cloakVanish1061.uses.Aldric.length,1);
    assert.equal(settled.equippedInstances1061.Aldric['Accessory:0'].instanceId,'vanish-'+id);
    assert.deepEqual(settled.encDiscard.map(card=>card.uid),['vanish-card-'+id]);
    assert.deepEqual(accepted.data.result.cloakVanishMove1061,moved?{hero:'Aldric',fromKey:'0,0',toKey:spec.vanish}:undefined);
    const logs=accepted.data.result.messages;
    const firstReward=logs.findIndex(row=>row.includes('gains')&&!row.includes('Hidden'));
    const hit=logs.findIndex(row=>row==='Aldric suffers 1 damage.');
    const hidden=logs.findIndex(row=>row.includes('gains Hidden.'));
    assert.ok(firstReward>=0&&hit>=0&&hidden>hit);
    assert.equal(firstReward<hit,Boolean(spec.rewardBeforeVanish));
    if(!spec.rewardBeforeVanish)assert.ok(firstReward>hidden);
   }
   assert.deepEqual(settled.lootDeck,remaining);
   assert.deepEqual(settled.inventory.Aldric,spec.material?[{key:'loot:'+spec.material,kind:'loot',id:spec.material,qty:1}]:[]);
   assert.deepEqual(settled.inventory.Lyra,[]);
   assert.equal(settled.heroDiscard.filter(card=>card.uid==='scree-iron').length,Number(!!spec.discard));
   assert.deepEqual(regionalEncounterEffects.hazardsAt(settled,'0,0').map(token=>token.kind),spec.hazard?['cave-in']:[]);
   assert.deepEqual(settled.encDiscard.map(card=>card.id),[id]);
   const remote=(await peer.canonical()).data.game;
   for(const key of ['gold','hp','hero','lyra','lootDeck','inventory','encDiscard','encounterHazards1070','armorDefense1061','cloakVanish1061']){
    assert.deepEqual(remote[key],settled[key]);
   }
   if(index===0||spec.saveFailure||spec.guarded||spec.firstCure){
    const token=spec.vanish?(await actor.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token:null;
    settlers.push({room,settled,token});
   }
  });
  for(const client of clients)client.close();
  await stop(child);
  child=await start(dir,port);
  for(const {room,settled,token} of settlers){
   const restored=await connect(port,room,'Aldric');clients.push(restored);
   await restored.wait(restored.send('JOIN',token?{rejoinToken3321:token}:{}),packet=>packet.type==='ROOM_STATE');
   const after=(await restored.canonical()).data.game;
   for(const key of ['gold','hp','hero','actions','conditions','lootDeck','inventory','encDiscard','encounterHazards1070','armorDefense1061','cloakVanish1061']){
    assert.deepEqual(after[key],settled[key]);
   }
   assert.equal(after.campaign.c4FirstCureDistilled,settled.campaign.c4FirstCureDistilled);
  }
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('WE004 skips an ordinary Travel or First Visit draw while the prior World Event still draws', {timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we004-travel-')),port=await freePort(),clients=[];
 let child;
 try{
  for(const [room,quest,event] of [['GATE','Q010','WE004'],['GATE-ENTRY','Q010','WE004'],['OUTDOOR','Q003','WE001']]){
   const g=fixture();
   Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
   g.hero.x=1;g.actions=3;g.lyra.actions=3;
   const destination=room==='GATE-ENTRY'?{id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Underground','Mine']}:
    regionalEncounterSites.FOREST;
   g.tiles={'0,0':{id:'L000',name:'Stonebrook',terrain:'Village',traits:['Settlement'],visited:true,revealed:true,edges:{E:1},enemies:[]},
    '1,0':{...destination,visited:false,revealed:true,enc:true,edges:{W:1},enemies:[]}};
   const deck=regionalEncounterCards.catalog(g);
   g.encDeck=[deck.find(card=>card.id==='EN030'),deck.find(card=>card.id==='EN003')];
   g.encDiscard=[deck.find(card=>card.id==='EN028')];g.activeEncounter320=null;
   fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  child=await start(dir,port);
  for(const room of ['GATE','GATE-ENTRY','OUTDOOR']){
   const file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');clients.push(actor,peer);
   for(const c of [actor,peer])await c.wait(c.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const turn=await actor.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
   const visit={id:'ordinary-visit',source:'First Visit',origin:{x:1,y:0,firstVisitTileKey:'1,0'}};
   const enter=()=>room==='GATE-ENTRY'?actor.rpc('EXPLORATION_COMMAND','FIRST_VISIT',{id:visit.id,tileKey:'1,0'}):
    actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',visit);
   if(room==='OUTDOOR'){
    const drawn=await enter();
    assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
    assert.equal(drawn.data.result.pending.card.id,'EN030');
    assert.equal(read().encDeck.length,1);
    continue;
   }
   const before=read();
   const travel=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{}});
   assert.equal(travel.type,'EXPLORATION_COMMAND_ACK',travel.data.reason);
   assert.equal(travel.data.result.skipped,true);
   assert.deepEqual(read(),before);
   const wrongSite=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:0,y:0}});
   assert.equal(wrongSite.type,'EXPLORATION_COMMAND_REJECTED');
   const remoteVisit=await actor.rpc('EXPLORATION_COMMAND','FIRST_VISIT',{tileKey:'0,0'});
   assert.equal(remoteVisit.type,'EXPLORATION_COMMAND_REJECTED');
   assert.deepEqual(read(),before);
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await enter();
    assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(failed.data.reason,/First Visit could not be saved/);
    assert.deepEqual(read(),before);
   }finally{fs.rmdirSync(file+'.tmp');}
   const saved=await enter();
   assert.equal(saved.type,'EXPLORATION_COMMAND_ACK',saved.data.reason);
   assert.equal(saved.data.result.skipped,true);
   assert.equal(saved.data.result.pending,undefined);
   const replay=await enter();
   assert.equal(replay.data.duplicate,true);
   const canonical=read(),other=(await peer.canonical()).data.game;
   for(const game of [canonical,other]){
    assert.equal(game.tiles['1,0'].visited,true);
    assert.equal(game.actions,before.actions);
    assert.deepEqual(game.encDeck,before.encDeck);
    assert.deepEqual(game.encDiscard,before.encDiscard);
    assert.equal(game.gold,before.gold);
    assert.deepEqual(game.lootDeck,before.lootDeck);
    if(room==='GATE-ENTRY')assert.equal(game.firstVisit1061?.entries?.L018,undefined);
   }
  }
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const printedSearchCards=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8').match(/^const SEARCH=(.+);$/m)[1]);
const lookoutSearchSite={id:'L006',name:'Goblin Lookout',terrain:'Forest',type:'Goblin Structure',traits:['Outdoor','Goblin Structure']};
const caveSearchSite={id:'L012',name:'Cave Entrance',terrain:'Cave',type:'Cave Entrance',traits:['Outdoor','Cave Entrance']};
const watchtowerSearchSite={id:'L017',name:'Fallen Watchtower',terrain:'Ruins',type:'Ruins',traits:['Outdoor','Ruins']};
const stonebrookSearchSite={id:'L000',name:'Stonebrook',terrain:'Village',type:'Settlement',traits:['Settlement','Safe Haven','Civilized']};
const caravanSearchSite={id:'L047',name:'Merchant Caravan',terrain:'Road',type:'Caravan',traits:['Outdoor','Caravan']};
const fortressSearchSite={id:'L020',name:'Goblin Fortress Gate',terrain:'Fortress',type:'Fortress',traits:['Outdoor','Fortress']};
const encampmentSearchSite={id:'L010',name:'Goblin Encampment',terrain:'Forest',type:'Goblin Camp',traits:['Outdoor','Goblin Camp']};
const suppressedTravelSearches=[
 {id:'SD014',site:caveSearchSite,gold:25,lootBeforeTravel:true,linkedEffects:true,
  control:{quest:'Q003',event:'WE001',site:watchtowerSearchSite,encounter:'EN030',modifier:0,fixed:1}},
 {id:'SD050',site:lookoutSearchSite,damageBeforeTravel:1,linkedEffects:true,
  control:{quest:'Q004',event:'WE002',encounter:'EN030',modifier:0,fixed:1}},
 {id:'SD057',gold:10},
 {id:'SD060',site:lookoutSearchSite,control:{quest:'Q004',event:'WE002',encounter:'EN030',modifier:1}},
 {id:'SD061'},
 {id:'SD062',encounter:'EN002',linkedEffects:true,lantern:true,
  control:{quest:'Q003',event:'WE001',encounter:'EN002',modifier:0,ambush:{modifier:0,bearer:'Lyra'}}},
 {id:'SD063',control:{quest:'Q003',event:'WE001',encounter:'EN030',modifier:1}},
 {id:'SD064',encounter:'EN012',linkedEffects:true,control:{quest:'Q003',event:'WE001',encounter:'EN012',modifier:0,fixed:1,gold:10}},
 {id:'SD065',encounter:'EN003',linkedEffects:true},
 {id:'SD066',site:lookoutSearchSite,control:{quest:'Q004',event:'WE002',encounter:'EN030',modifier:-1,fixed:1}},
 {id:'SD067',site:caveSearchSite,control:{quest:'Q009',event:'WE003',encounter:'EN012',modifier:0}},
 {id:'SD068',encounter:'EN004',linkedEffects:true,
  control:{quest:'Q003',event:'WE001',encounter:'EN004',modifier:0,fixed:1,guarded:true,beastRoster:['E020']}},
 {id:'SD069',site:lookoutSearchSite,encounter:'EN003',linkedEffects:true,goblinSignal:true},
 {id:'SD070',site:stonebrookSearchSite,encounter:'EN008',linkedEffects:true,
  control:{quest:'Q007',event:'WE003',site:caravanSearchSite,encounter:'EN030',modifier:0,fixed:1,gold:15}},
 {id:'SD071',linkedEffects:true,control:{quest:'Q003',event:'WE001',encounter:'EN030',modifier:1,fixed:2,heroCards:true}},
 {id:'SD072',site:fortressSearchSite,encounter:'EN003',linkedEffects:true,
  control:{quest:'Q008',event:'WE003',site:encampmentSearchSite,encounter:'EN003',modifier:2,setup:true}},
 {id:'SD073',site:lookoutSearchSite,encounter:'EN030',remainingEncounter:'EN004',linkedEffects:true},
 {id:'SD073',site:lookoutSearchSite,encounter:'EN004',remainingEncounter:'EN030',linkedEffects:true,startingBeast:true},
 {id:'SD074',encounter:'EN003'},
 {id:'SD075',ambush:true},
 {id:'SD090'},
];
const smugglerStashSearchCopy='sd014-physical-search';
function assertSmugglerStashDiscard(game){
 assert.deepEqual(game.searchDeck,[]);
 assert.deepEqual(game.partySearchDiscard1058.map(({id,uid})=>({id,uid})),[{id:'SD014',uid:smugglerStashSearchCopy}]);
}
function configureTravelSearch(g,expected,quest,event){
 Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
 g.actions=3;g.lyra.actions=3;g.gold=100;
 const site=expected.site??regionalEncounterSites.FOREST;
 g.tiles={'0,0':{...site,visited:true,revealed:true,searchLimit:1,searchCount:0,enemies:[]}};
 g.searchDeck=[printedSearchCards.find(card=>card.id===expected.id)];g.activeEncounter320=null;
 if(expected.id==='SD014')g.searchDeck=[{...g.searchDeck[0],uid:smugglerStashSearchCopy}];
 g.heroDeck=[{id:'H001-001',uid:'we004-search-aldric-card',name:'Aldric’s own card'}];
 g.lyraDeck=[{id:'H002-001',uid:'we004-search-lyra-card',name:'Lyra’s own card'}];
 if(expected.lantern)g.inventory.Lyra.push({key:'loot:LT137',kind:'loot',id:'LT137',qty:1});
 if(expected.lootBeforeTravel)g.lootDeck=['LT118','LT001'];
 if(expected.damageBeforeTravel)g.conditions=['Guarded'];
}
const conditionalQuestLoot=['LT116','LT117','LT124','LT125'];
for(const [quest,event,site] of [
 ['Q001','WE001',stonebrookSearchSite],
 ['Q001','WE001',lookoutSearchSite],
 ['Q013','WE005',{id:'L052',name:"King's Road",terrain:'Road',type:'Road',traits:['Outdoor','Road']}],
])test(`Paid Hidden Cache at ${site.name} preserves reserved LT116 LT117 LT124 LT125 stock`,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-conditional-quest-loot-')),port=await freePort(),players=[];
 const room='CONDITIONAL-QUEST-LOOT',file=path.join(dir,room+'.json'),game=fixture();
 const merchant=require('../public/merchant-terrain-rules-33627.js');
 let child;
 const join=async hero=>{
  const player=await connect(port,room,hero);players.push(player);
  await player.wait(player.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  return player;
 };
 try{
  configureTravelSearch(game,{id:'SD001',site},quest,event);
  game.searchDeck[0]={...game.searchDeck[0],uid:'ordinary-cache-copy'};
  game.lootDeck=[...conditionalQuestLoot,'LT002'];
  fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  child=await start(dir,port);
  const actor=await join('Aldric'),peer=await join('Lyra');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD001']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'SD001');
  assert.equal(draw.data.turn.actions.Aldric,2);
  const resolve={id:'paid-cache-keeps-quest-stock',canonicalHiddenCache1061:true};
  const awarded=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve);
  assert.equal(awarded.type,'EXPLORATION_COMMAND_ACK',awarded.data.reason);
  assert.deepEqual(awarded.data.result.hiddenCacheReward,{kind:'loot',itemId:'LT002'});
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',resolve)).data.duplicate,true);
  const check=state=>{
   assert.deepEqual(state.lootDeck,conditionalQuestLoot);
   assert.deepEqual(state.partyQuestItems,[]);
   assert.deepEqual(state.inventory,{Aldric:[{kind:'loot',id:'LT002',key:'loot:LT002',qty:1}],Lyra:[]});
   assert.equal(state.tiles['0,0'].searchCount,1);
   for(const id of conditionalQuestLoot){
    const definition=merchant.definition(id,'loot');
    assert.equal(definition.quest,true);
    assert.equal(merchant.salePrice(definition,id),null);
   }
  };
  check((await peer.canonical()).data.game);
  check(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
  actor.close();peer.close();
  await stop(child);child=await start(dir,port);
  const rejoined=await join('Aldric');
  check((await rejoined.canonical()).data.game);
 }finally{for(const player of players)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('SD005 hosted forced Blanketing Fog saves the phase movement and Reveal together', {timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-weathered-map-forced-')),port=await freePort(),g=fixture(),clients=[];
 const room='WEATHERED-MAP-FORCED',file=path.join(dir,room+'.json'),peek=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const W=require('../public/enemy-world-v1074.js'),C=require('../public/enemy-catalog-v1074.js');
 let child;
 const join=async hero=>{
  const client=await connect(port,room,hero);clients.push(client);
  await client.wait(client.send('JOIN',{}),event=>event.type==='ROOM_STATE');
  return client;
 };
 const armor=game=>W.heroEffects(game,'Lyra').filter(effect=>effect.stackingKey==='locationReveal:L043');
 try{
  Object.assign(g.campaign,{currentQuest:'Q005',activeEvent:'WE002',questStatus:{Q005:'Available'}});
  Object.assign(g,{round:3,actions:3,hero:{x:-2,y:0},lyra:{...g.lyra,actions:3},activeEncounter320:null});
  const chief={...C.get('E010'),enemyId:'E010',hp:20,max:20,conditions:[],roomEnemyId3301:'weathered-map-war-chief'};
  g.tiles={
   '-2,0':{id:'L000',name:'Stonebrook',visited:true,edges:{},enemies:[]},
   '0,0':{id:'L003',name:'Woodland Clearing',visited:true,edges:{E:true},enemies:[chief]},
   '1,0':{id:'L043',name:'Foggy Meadow',visited:false,edges:{W:true},enc:true,enemies:[],
    weatheredMapReveal1061:true,revealResolved:false},
  };
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);
  const host=await join('Aldric'),owner=await join('Lyra');
  const turn=async(client,op)=>{
   const settled=await client.rpc('TURN_COMMAND',op,{round:3});
   assert.equal(settled.type,'TURN_COMMAND_ACK',settled.data.reason);
  };
  await turn(host,'CLAIM_TURN');await turn(host,'PASS');await turn(owner,'CLAIM_TURN');
  const hostMark=host.messages.length,ownerMark=owner.messages.length;
  await turn(owner,'PASS');
  const job=(await Promise.race([host.wait(hostMark,event=>event.type==='ROUND_RESOLVE'),
   owner.wait(ownerMark,event=>event.type==='ROUND_RESOLVE')])).data;
  const worker=job.resolverRole==='Lyra'?owner:host;
  const state=structuredClone((await worker.canonical()).data);
  const game=state.game,held=game.tiles['1,0'];
  game.phase='World Phase';
  const target=W.normalHero(game,'Lyra'),warChief=game.tiles['0,0'].enemies[0];
  W.S.body(game,'Lyra').hp-=1;
  W.run(game,warChief,'afterDamage',[target,1],{attack:{melee:true,range:0}});
  assert.equal(W.key(W.S.position(game,'Lyra')),'1,0');
  assert.equal(held.revealResolved,true);assert.equal(held.firstReveal33627.hero,'Lyra');
  assert.equal(armor(game).length,1);
  Object.assign(game,{round:4,phase:'Hero Phase',passedHeroes32521:{}});
  const result={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
  const submit=()=>worker.wait(worker.send('ROUND_RESOLVE_RESULT',result),event=>/^ROUND_RESOLVE_(?:ACK|REJECTED)$/.test(event.type));
  const before=peek();
  fs.mkdirSync(file+'.tmp');
  try{
   const blocked=await submit();assert.equal(blocked.type,'ROUND_RESOLVE_REJECTED');
   assert.match(blocked.data.reason,/Weathered Map Reveal could not be saved/);
   assert.deepEqual(peek(),before);
   const live=(await owner.canonical()).data.game;
   assert.equal(W.key(W.S.position(live,'Lyra')),'0,0');assert.equal(armor(live).length,0);
   assert.equal(live.tiles['1,0'].weatheredMapReveal1061,true);
  }finally{fs.rmdirSync(file+'.tmp')}
  const received=await submit();assert.equal(received.type,'ROUND_RESOLVE_ACK',received.data.reason);
  assert.equal((await submit()).type,'ROUND_RESOLVE_REJECTED');
  owner.close();
  const restored=await join('Lyra');
  for(const saved of [peek().game,(await restored.canonical()).data.game]){
   assert.equal(W.key(W.S.position(saved,'Lyra')),'1,0');assert.equal(saved.lyra.hp,g.lyra.hp-1);
   assert.equal(saved.round,4);assert.equal(saved.tiles['1,0'].weatheredMapReveal1061,undefined);
   assert.equal(saved.tiles['1,0'].visited,false);
   assert.deepEqual(saved.tiles['1,0'].firstReveal33627,{location:'L043',hero:'Lyra',round:3,weatheredMap1061:true});
   assert.equal(armor(saved).length,1);assert.equal(armor(saved)[0].amount,1);
   assert.deepEqual(saved.encDeck,before.game.encDeck);
  }
  t.diagnostic(JSON.stringify({quest:'Q005',forcedSource:'E010.CrushingBlow',hero:'Lyra',position:['0,0','1,0'],
   armor:[0,1],revealRound:3,firstVisitUntouched:true,rollback:true,rejoined:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('SD005 hosted Q005 Crushing Blow confirms Fresh Tracks with its entrant before round rollover', {timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-fresh-tracks-')),port=await freePort(),game=fixture(),clients=[];
 const room='WEATHERED-FRESH-TRACKS',file=path.join(dir,room+'.json'),peek=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const W=require('../public/enemy-world-v1074.js'),R=require('../public/location-quest-rules-33627.js');
 const B=require('../server/weathered-fresh-tracks-phase-1061.js'),chiefId='fresh-tracks-war-chief',raiderId='fresh-tracks-raider';
 let child;
 const join=async(hero,token)=>{
  const client=await connect(port,room,hero);clients.push(client);
  const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
  await client.wait(at,event=>event.type==='ROOM_STATE');
  const credential=await client.wait(at,event=>event.type==='REJOIN_CREDENTIAL');
  return {client,token:credential.data.token};
 };
 try{
  Object.assign(game.campaign,{currentQuest:'Q005',activeEvent:'WE002',questStatus:{Q005:'Available'}});
  Object.assign(game,{round:3,actions:3,hero:{x:-2,y:0},lyra:{...game.lyra,actions:3},activeEncounter320:null});
  const enemy=(id,roomEnemyId3301)=>({...W.C.get(id),enemyId:id,hp:20,max:20,conditions:[],roomEnemyId3301});
  game.tiles={
   '-2,0':{id:'L000',name:'Stonebrook',visited:true,edges:{},enemies:[]},
   '0,0':{id:'L003',name:'Woodland Clearing',visited:true,edges:{E:true},enemies:[enemy('E010',chiefId)]},
   '1,0':{id:'L001',name:'Forest Path',visited:false,edges:{E:true,W:true},enc:true,enemies:[],
    weatheredMapReveal1061:true,revealResolved:false},
   '2,0':{id:'L006',name:'Goblin Lookout',visited:true,edges:{W:true},enemies:[enemy('E001',raiderId)]},
  };
  fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  child=await start(dir,port,{confirmListeningChild:true});
  const host=(await join('Aldric')).client,entrant=await join('Lyra');
  let owner=entrant.client;
  const turn=async(client,op)=>{
   const settled=await client.rpc('TURN_COMMAND',op,{round:3});
   assert.equal(settled.type,'TURN_COMMAND_ACK',settled.data.reason);
  };
  await turn(host,'CLAIM_TURN');await turn(host,'PASS');await turn(owner,'CLAIM_TURN');
  const jobMark=host.messages.length;
  await turn(owner,'PASS');
  const job=(await host.wait(jobMark,event=>event.type==='ROUND_RESOLVE')).data;
  assert.equal(job.resolverRole,'Aldric');
  const state=structuredClone((await host.canonical()).data),phase=state.game;
  phase.phase='World Phase';
  const chief=W.find(phase,chiefId,false).en,raider=W.find(phase,raiderId,false).en;
  W.activationStart(phase,chief);
  const hitId=chief.enemyState1074.activationToken+'/1',beforeHit=phase.lyra.hp;
  phase.lyra.hp--;
  W.run(phase,chief,'afterDamage',[W.normalHero(phase,'Lyra'),1],{attack:{melee:true,range:0}});
  assert.equal(W.key(W.S.position(phase,'Lyra')),'1,0');
  const request={hitId,hpBefore:beforeHit,hpAfter:phase.lyra.hp,from:'0,0',to:'1,0',
   targets:[{id:chiefId,tileKey:'0,0'},{id:raiderId,tileKey:'2,0'}]};
  const cmd={id:'fresh-tracks-phase',targetId:'Lyra',phaseTxnId:job.phaseTxnId,sourceUid:chiefId,
   sourceHash1074:W.C.source.sha256,phaseFreshTracks1061:request};
  const answerAt=owner.messages.length,requestAt=host.send('ENEMY_CHOICE_REQUEST1074',cmd);
  const offer=event=>event.type==='ENEMY_CHOICE_OFFER1074'&&event.data.id===cmd.id;
  const named=await owner.wait(answerAt,offer);
  assert.equal(named.data.ability,'L001.FreshTracks');assert.equal(named.data.fallback,false);
  assert.deepEqual(named.data.options.map(option=>option.id),[chiefId,raiderId]);
  assert.equal(host.messages.slice(requestAt).some(offer),false);
  const reply=(client,optionId)=>client.wait(client.send('ENEMY_CHOICE_RESPONSE1074',{id:cmd.id,optionId}),event=>
   event.data?.id===cmd.id&&/^ENEMY_CHOICE_(RESPONSE_ACK|REJECTED)1074$/.test(event.type));
  assert.equal((await reply(host,raiderId)).type,'ENEMY_CHOICE_REJECTED1074');
  assert.equal((await reply(owner,'decline')).type,'ENEMY_CHOICE_REJECTED1074');
  const exited=once(owner.ws,'close');owner.close();await exited;
  owner=(await join('Lyra',entrant.token)).client;
  assert.deepEqual((await owner.wait(0,offer)).data.options,named.data.options);
  assert.equal((await reply(owner,raiderId)).type,'ENEMY_CHOICE_RESPONSE_ACK1074');
  const settled=await host.wait(requestAt,event=>event.type==='ENEMY_CHOICE_RESULT1074'&&event.data.id===cmd.id);
  const receipt=settled.data.phaseFreshTracks1061;
  assert.equal(settled.data.answeredBy,'Lyra');assert.equal(receipt.enemyId,raiderId);
  assert.equal((await reply(owner,raiderId)).data.duplicate,true);
  assert.equal((await reply(owner,chiefId)).type,'ENEMY_CHOICE_REJECTED1074');
  const normalMove=W.context(phase,raider).enemy.move;
  assert.equal(R.applyPhaseFreshTracks(phase,'1,0','Lyra',receipt.enemyId).enemyId,raiderId);
  phase[B.field]={'1,0':receipt};
  W.activationEnd(phase,chief);W.activationStart(phase,raider);
  assert.equal(W.context(phase,raider).enemy.move,normalMove-1);
  W.activationEnd(phase,raider);
  Object.assign(phase,{round:4,phase:'Hero Phase',passedHeroes32521:{}});
  const result={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
  const submit=()=>host.wait(host.send('ROUND_RESOLVE_RESULT',result),event=>/^ROUND_RESOLVE_(?:ACK|REJECTED)$/.test(event.type));
  const before=peek();
  fs.mkdirSync(file+'.tmp');
  try{
   const blocked=await submit();assert.equal(blocked.type,'ROUND_RESOLVE_REJECTED');
   assert.match(blocked.data.reason,/Weathered Map Reveal could not be saved/);assert.deepEqual(peek(),before);
   const live=(await owner.canonical()).data.game;
   assert.equal(W.key(W.S.position(live,'Lyra')),'0,0');
   assert.equal(live.tiles['1,0'].weatheredMapReveal1061,true);
   assert.equal(W.find(live,raiderId,false).en.locationMovePenalty,undefined);
  }finally{fs.rmdirSync(file+'.tmp')}
  const received=await submit();assert.equal(received.type,'ROUND_RESOLVE_ACK',received.data.reason);
  assert.equal((await submit()).type,'ROUND_RESOLVE_REJECTED');
  for(const saved of [peek().game,(await owner.canonical()).data.game]){
   assert.equal(W.key(W.S.position(saved,'Lyra')),'1,0');assert.equal(saved.lyra.hp,beforeHit-1);
   assert.equal(saved.round,4);assert.equal(saved.tiles['1,0'].weatheredMapReveal1061,undefined);
   assert.equal(saved.tiles['1,0'].visited,false);
   assert.deepEqual(saved.tiles['1,0'].firstReveal33627,{location:'L001',hero:'Lyra',round:3,weatheredMap1061:true});
   const slowed=W.find(saved,raiderId,false).en;
   assert.equal(slowed.locationMovePenaltyRound,3);assert.equal(slowed.locationMovePenalty,1);
   assert.equal(W.context(saved,slowed).enemy.move,normalMove);assert.equal(saved[B.field],undefined);
  }
  t.diagnostic(JSON.stringify({quest:'Q005',forcedSource:'E010.CrushingBlow',round:3,actor:'Lyra',
   options:2,chosen:raiderId,remainingEnemyActivationMovement:[normalMove-1,normalMove],penaltyExpiresRound:4,
   firstVisitUntouched:true,ownerRejoin:true,replay:true,saveRollback:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const burningForgeSite={id:'L089',name:'High Forge',terrain:'Urban',type:'Forge District',traits:['Ironspine','Forge','Industrial']};
for(const scenario of [
 {site:encampmentSearchSite,quest:'Q004',event:'WE002',rollback:true},
 {site:fortressSearchSite,quest:'Q010',event:'WE004',prior:true},
 {site:burningForgeSite,quest:'Q025',event:'WE009'},
 {site:regionalEncounterSites.FOREST,quest:'Q003',event:'WE001',ineligible:true},
])test(`SD055 paid Burning Embers at ${scenario.site.name} follows the searching Hero’s normal Burning tick`,
 {timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-burning-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-BURNING',file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 let child;
 async function join(hero){
  const joined=await connect(port,room,hero);clients.push(joined);
  await joined.wait(joined.send('JOIN',{}),event=>event.type==='ROOM_STATE');
  return joined;
 }
 try{
  configureTravelSearch(g,{id:'SD055',site:scenario.site},scenario.quest,scenario.event);
  g.encDeck=[regionalEncounterCards.catalog(g).find(card=>card.id===(scenario.quest==='Q025'?'EN048':'EN030'))];
  if(scenario.prior){
   g.conditions=['Burning'];
   g.statusDurations33628={Burning:{source:'earlier-grant',round:1,duration:'Until removed.'}};
  }
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);
  const actor=await join('Aldric'),peer=await join('Lyra');
  const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD055']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(scenario.ineligible){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.turn.actions.Aldric,3);
   assert.equal(read().game.tiles['0,0'].searchCount,0);
   assert.equal(statusRules.has(read().game,'Burning'),false);
   assert.deepEqual(read().game.searchDeck.map(card=>card.id),['SD055']);
   return;
  }
  assert.equal(paid.data.result.pending.card.id,'SD055');assert.equal(paid.data.turn.actions.Aldric,2);
  const before=read(),command={id:'exact-burning-embers'};
  if(scenario.rollback){
   const wrongOwner=await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,hero:'Aldric'});
   assert.equal(wrongOwner.type,'EXPLORATION_COMMAND_REJECTED');assert.deepEqual(read(),before);
   fs.mkdirSync(file+'.tmp');
   try{
    const refused=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(refused.type,'EXPLORATION_COMMAND_REJECTED');assert.match(refused.data.reason,/could not be saved/i);
    assert.deepEqual(read(),before);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.conditionSearch1061,['Aldric']);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const check=game=>{
   assert.equal(game.actions,2);assert.equal(game.hp,before.game.hp);
   assert.equal(game.tiles['0,0'].searchCount,1);
   assert.equal(game.conditions.filter(c=>statusRules.name(c)==='Burning').length,1);
   assert.equal(statusRules.has(game.lyra,'Burning'),false);
   assert.deepEqual(game.partySearchDiscard1058.map(card=>card.id),['SD055']);
   assert.deepEqual(game.encDeck,before.game.encDeck);assert.deepEqual(game.encDiscard,before.game.encDiscard);
  };
  check(read().game);check((await peer.canonical()).data.game);
  if(scenario.prior){
   assert.ok(read().game.statusDurations33628.Burning.sources.some(row=>row.source==='earlier-grant'));
  }
  const pass=await actor.rpc('TURN_COMMAND','PASS');assert.equal(pass.type,'TURN_COMMAND_ACK',pass.data.reason);
  const settled=read().game;
  assert.equal(settled.hp,before.game.hp-1);assert.equal(statusRules.has(settled,'Burning'),true);
  assert.equal(settled.lyra.hp,before.game.lyra.hp);
  t.diagnostic(JSON.stringify({row:'SD055',quest:scenario.quest,location:scenario.site.id,recipient:'Aldric',
   health:[before.game.hp,settled.hp],burningRemains:true,noEncounter:true,physicalDiscard:true,rollback:!!scenario.rollback}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});
const stashLoot={key:'loot:LT001',kind:'loot',id:'LT001',qty:1};
function seedUnfinishedSearchReward(g,catalogue){
 const enemyId='older-search-scout';
 g.tiles['1,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:['Outdoor','Forest'],revealed:true,visited:true,
  enemies:[{type:'E004',name:'Goblin Scout',hp:1,maxHp:4,roomEnemyId3301:enemyId,enemyUid1074:enemyId}]};
 const waiting={source:'Search Card',hero:'Lyra',encounterSerial33621:17,severity:3,card:catalogue.find(card=>card.id==='EN003')};
 assert.equal(searchTravelGold.link(g,waiting,'SD090'),true);
 assert.deepEqual(searchTravelGold.bind(g,waiting,[{roomEnemyId:enemyId}]),{registered:true});
 assert.equal(g.gold,100);
}
for(const expected of suppressedTravelSearches)test(
 `${expected.id} WE004 paid Search suppresses its Travel draw and settles its independent effects${expected.startingBeast?' with a Beast on top':''}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we004-search-')),port=await freePort(),clients=[];
 const room='WE004-SEARCH',file=path.join(dir,room+'.json'),g=fixture();
 let child;
 try{
  configureTravelSearch(g,expected,'Q010','WE004');
  g.searchNextEncounterMod=2;
  const catalogue=regionalEncounterCards.catalog(g);
  g.encDeck=[expected.encounter??'EN030',expected.remainingEncounter??'EN028'].map(id=>catalogue.find(card=>card.id===id));
  g.encDiscard=[catalogue.find(card=>card.id==='EN004')];
  if(expected.linkedEffects)seedUnfinishedSearchReward(g,catalogue);
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);
  const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const socket of clients)await socket.wait(socket.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const draw=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[expected.id]});
  const cancelled=await draw();assert.equal(cancelled.data.result.pending.card.id,expected.id);
  const refunded=await actor.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL');
  assert.equal(refunded.type,'EXPLORATION_COMMAND_ACK',refunded.data.reason);
  assert.equal(refunded.data.turn.actions.Aldric,1);
  assert.equal(preparedAmbush.blocked((await peer.canonical()).data.game),false);
  const paid=await draw();assert.equal(paid.data.result.pending.card.id,expected.id);
  assert.equal(paid.data.turn.actions.Aldric,0);
  const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  const pending=read(),command={id:'settle-suppressed-search'};
  if(expected.goblinSignal){
   const token=paid.data.result.pending.goblinSignalSearchToken1061;
   assert.ok(token);
   assert.notEqual(token,cancelled.data.result.pending.goblinSignalSearchToken1061);
   for(const proof of [{},{goblinSignalSearchToken1061:cancelled.data.result.pending.goblinSignalSearchToken1061}]){
    const refused=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',proof);
    assert.equal(refused.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(refused.data.reason,/current Goblin Signal Flags Search/);
   }
   command.goblinSignalSearchToken1061=token;
  }
  assert.equal(pending.game.gold,100);assert.equal(pending.game.tiles['0,0'].searchCount,0);
  if(expected.linkedEffects)assert.equal(pending.game.searchTravelGold1061.entries['17'].status,'combat');
  if(expected.lantern){
   assert.equal(pending.game.lanternAmbush1061,undefined);
   assert.equal(pending.game.inventory.Lyra.find(item=>item.id==='LT137').qty,1);
  }
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  const settle=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await settle();
   assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
   assert.deepEqual(read(),pending);
   assert.equal((await peer.canonical()).data.game.gold,100);
  }finally{fs.rmdirSync(file+'.tmp');}
  const resolved=await settle();assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  if(resolved.data.result.pending)t.diagnostic(JSON.stringify({unexpectedEncounter:resolved.data.result.pending.card.id,
   severity:resolved.data.result.pending.severity,remainingStock:read().game.encDeck.map(card=>card.id)}));
  assert.deepEqual(resolved.data.result.suppressedTravelSearch,{cardId:expected.id,gold:expected.lootBeforeTravel?0:expected.gold??0});
  assert.equal(resolved.data.result.pending,undefined);
  assert.equal(resolved.data.result.preparedAmbush1061,expected.ambush);
  assert.equal(resolved.data.result.unnaturalSilenceDraws1061,undefined);
  assert.equal(resolved.data.result.scatteredBones1061,undefined);
  if(expected.lootBeforeTravel)assert.deepEqual(resolved.data.result.searchGoldReward,{cardId:'SD014',name:"Smuggler's Stash",gold:25,loot:['LT001']});
  if(expected.goblinSignal)assert.equal(resolved.data.result.goblinSignalSearch1061,undefined);
  if(expected.damageBeforeTravel)assert.deepEqual(resolved.data.result.searchStats1061,
   {name:'Goblin Trap',damage:[{hero:'Aldric',amount:1}],actions:0});
  assert.equal((await settle()).data.duplicate,true);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'new-request'})).type,'EXPLORATION_COMMAND_REJECTED');
  const check=state=>{
   assert.equal(state.game.gold,100+(expected.gold??0));
   for(const key of ['encDeck','encDiscard','lootDiscard','heroDeck','heroHand','lyraDeck','lyraHand','conditions','lanternAmbush1061']){
    assert.deepEqual(state.game[key],pending.game[key],key);
   }
   assert.deepEqual(state.game.lootDeck,expected.lootBeforeTravel?['LT118']:pending.game.lootDeck);
   assert.deepEqual(state.game.inventory,expected.lootBeforeTravel?{...pending.game.inventory,Aldric:[stashLoot]}:pending.game.inventory);
   if(expected.id==='SD014')assertSmugglerStashDiscard(state.game);
   assert.equal(state.game.hp,pending.game.hp-(expected.damageBeforeTravel??0));
   assert.equal(state.game.lyra.hp,pending.game.lyra.hp);
   assert.deepEqual(state.game.lyra.conditions,pending.game.lyra.conditions);
   assert.deepEqual(state.game.tiles['0,0'].enemies,[]);
   assert.equal(preparedAmbush.blocked(state.game),!!expected.ambush);
   assert.equal(state.game.searchNextEncounterMod,2);
   assert.equal(state.game.tiles['0,0'].searchCount,1);
   assert.equal(state.game.tiles['0,0'].searchLimit,1);
   assert.equal(state.game.actions,0);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
   assert.deepEqual(state.game.searchTravelGold1061,pending.game.searchTravelGold1061);
   if(expected.goblinSignal){
    assert.equal(state.game.campaign.goblinSignalMethods1061,pending.game.campaign.goblinSignalMethods1061);
    assert.deepEqual(state.game.goblinSignalBattles1061,pending.game.goblinSignalBattles1061);
   }
  };
  check(read());check((await peer.canonical()).data);
  for(const c of clients)c.close();
  await stop(child);child=await start(dir,port);
  const restored=await connect(port,room,'Aldric');clients.push(restored);
  await restored.wait(restored.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  const restoredState=(await restored.canonical()).data;
  check(restoredState);
  t.diagnostic(JSON.stringify({site:restoredState.game.tiles['0,0'].id,actionPayment:[1,0],searchCount:[0,1],
   retainedEncounterStock:restoredState.game.encDeck.map(card=>card.id),retainedEncounterDiscard:restoredState.game.encDiscard.map(card=>card.id),
   retainedModifier:restoredState.game.searchNextEncounterMod,gold:restoredState.game.gold,
   priorUnfinishedSearch:restoredState.game.searchTravelGold1061?.entries['17']?.status,
   lanternCarriedUntriggered:expected.lantern?true:undefined,
   hpBeforeAfter:expected.damageBeforeTravel?[pending.game.hp,restoredState.game.hp]:undefined,
   heldLoot:expected.lootBeforeTravel?restoredState.game.inventory.Aldric:undefined,
   searchDiscard:expected.id==='SD014'?restoredState.game.partySearchDiscard1058.map(card=>card.uid):undefined,
   retainedSignalUnlock:expected.goblinSignal?!!restoredState.game.campaign.goblinSignalMethods1061:undefined,
   trackedSignalBattles:expected.goblinSignal?Object.keys(restoredState.game.goblinSignalBattles1061??{}).length:undefined,
   preparedAmbush:preparedAmbush.blocked(restoredState.game),retainedHeroDecks:true,persistedAfterRestart:true}));
 }finally{for(const c of clients)c.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const id of ['SD050','SD062','SD068','SD069','SD072','SD073'])test(`${id} WE004 skips its card at the printed-ineligible Watchtower without spending an Action`,async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we004-search-terrain-')),port=await freePort(),g=fixture();
 const room='WE004-SEARCH-TERRAIN',file=path.join(dir,room+'.json');
 let child,actor;
 try{
  configureTravelSearch(g,{id,site:watchtowerSearchSite},'Q010','WE004');
  g.encDeck=[regionalEncounterCards.catalog(g).find(card=>card.id==='EN002')];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[id]});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.noEligible,true);
  assert.equal(draw.data.turn.actions.Aldric,3);
  const saved=(await actor.canonical()).data;
  assert.equal(saved.game.tiles['0,0'].searchCount,0);
  assert.equal(saved.explorationAuthority3305.pendingByHero.Aldric,undefined);
  assert.deepEqual(saved.game.searchDeck.map(card=>card.id),[id]);
  assert.deepEqual(saved.game.encDeck.map(card=>card.id),['EN002']);
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const recoveryWaterSearchSite={id:'L004',name:'River Crossing',terrain:'Forest',type:'Crossing',traits:['Outdoor','Water']};
const recoveryRiverSearchSite={id:'L057',name:'Crownland Ford',terrain:'River',type:'Ford',traits:['Outdoor','Crossing']};
const recoveryCabinSearchSite={id:'L036',name:"Hunter’s Lodge",terrain:'Forest',type:'Building',traits:['Outdoor','Structure'],keywords:['Shelter','Supplies']};
const recoverySearchCases=[
 {id:'SD024',site:watchtowerSearchSite,choice:'draw',seedHand:2,result:{drawn:1,hand:5,recovered:1}},
 {id:'SD024',site:stonebrookSearchSite,choice:'draw',seedHand:3,result:{drawn:1,hand:6,recovered:0}},
 {id:'SD024',site:watchtowerSearchSite,choice:'draw',seedHand:2,noDraw:true,result:{drawn:0,hand:4,recovered:0}},
 {id:'SD024',site:watchtowerSearchSite,choice:'draw',seedHand:2,recycle:true,result:{drawn:1,hand:5,recovered:1}},
 {id:'SD031',site:lookoutSearchSite,choice:'draw',result:{drawn:1}},
 {id:'SD031',site:watchtowerSearchSite,choice:'recover',result:{recovered:1},hp:13},
 {id:'SD031',site:lookoutSearchSite,choice:'decline',result:{}},
 {id:'SD031',site:recoveryCabinSearchSite,choice:'decline',result:{cabinLoot:{itemId:'LT002'}}},
 {id:'SD034',site:caveSearchSite,choice:'cure',result:{cured:true},statuses:['Bleeding','Poisoned'],restartPending:true},
 {id:'SD034',site:recoveryWaterSearchSite,choice:'recover',result:{recovered:2},statuses:['Bleeding','Poisoned']},
 {id:'SD034',site:recoveryRiverSearchSite,quest:'Q013',event:'WE005',choice:'recover',result:{recovered:1},hp:13},
];
for(const scenario of recoverySearchCases)test(
 `${scenario.id} paid Search ${scenario.choice} at ${scenario.site.name}${scenario.noDraw?' without Hero card stock':scenario.recycle?' from the reshuffled owner discard':''} is chooser-owned, transactional and saved`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-recovery-')),port=await freePort(),clients=[];
 const room='SEARCH-RECOVERY',file=path.join(dir,room+'.json'),g=fixture();
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function openRoom(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 }
 async function closeRoom(){actor.close();peer.close();await stop(child)}
 try{
  configureTravelSearch(g,scenario,scenario.quest??'Q003',scenario.event??'WE001');
  g.hp=scenario.hp??8;g.conditions=scenario.statuses??[];
  if(scenario.result.cabinLoot)g.lootDeck=['LT031','LT002'];
  g.heroDeck.push({id:'H001-002',uid:'recovery-opening-card',name:'Aldric’s second card'});
  const nextCard={id:'H001-003',uid:'recovery-draw-card',name:'Aldric’s Search draw'};
  if(scenario.recycle)g.heroDiscard.push(nextCard);
  else if(!scenario.noDraw)g.heroDeck.push(nextCard);
  for(let i=0;i<(scenario.seedHand||0);i++)g.heroHand.push({id:'H001-00'+(i+4),uid:'existing-recovery-card-'+i});
  g.encDeck=[regionalEncounterCards.catalog(g).find(card=>card.id==='EN002')];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await openRoom();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const draw=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[scenario.id]});
  const cancelled=await draw();
  assert.equal(cancelled.data.result.pending.card.id,scenario.id);
  const refunded=await actor.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL');
  assert.equal(refunded.type,'EXPLORATION_COMMAND_ACK',refunded.data.reason);
  assert.equal(refunded.data.turn.actions.Aldric,1);
  const paid=await draw();
  assert.equal(paid.data.result.pending.card.id,scenario.id);
  assert.equal(paid.data.turn.actions.Aldric,0);
  const token=paid.data.result.pending.searchRecoveryToken1061,oldToken=cancelled.data.result.pending.searchRecoveryToken1061;
  assert.ok(token&&oldToken);assert.notEqual(token,oldToken);
  const pending=read();
  assert.equal(pending.game.tiles['0,0'].searchCount,0);
  assert.deepEqual(pending.game.heroDeck.map(card=>card.uid),scenario.noDraw||scenario.recycle?[]:['recovery-draw-card']);
  assert.deepEqual(pending.game.conditions,scenario.statuses??[]);
  if(scenario.restartPending){
   await closeRoom();await openRoom();
   const restored=(await actor.canonical()).data.explorationAuthority3305.pendingByHero.Aldric;
   assert.equal(restored.card.id,scenario.id);
   assert.equal(restored.searchRecoveryToken1061,token);
  }
  const command={id:'settle-recovery-search',searchRecoveryToken1061:token,searchRecoveryChoice1061:scenario.choice};
  for(const [socket,options] of [
   [peer,{...command,id:'peer-cannot-choose'}],
   [actor,{searchRecoveryChoice1061:scenario.choice}],
   [actor,{...command,id:'previous-token',searchRecoveryToken1061:oldToken}],
   [actor,{...command,id:'wrong-choice',searchRecoveryChoice1061:scenario.id==='SD034'&&!scenario.statuses?'cure':'loot'}],
  ]){
   const denied=await socket.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',options);
   assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED',denied.data.reason);
  }
  const settle=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  const beforeFailure=read();
  fs.mkdirSync(file+'.tmp');
  try{
   const denied=await settle();
   assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');assert.match(denied.data.reason,/could not be saved/i);
   assert.deepEqual(read(),beforeFailure);
   const live=(await actor.canonical()).data;
   assert.deepEqual(live.game.heroDeck,beforeFailure.game.heroDeck);
   assert.deepEqual(live.game.conditions,beforeFailure.game.conditions);
   assert.equal(live.game.hp,beforeFailure.game.hp);
   assert.equal(live.explorationAuthority3305.pendingByHero.Aldric.searchRecoveryToken1061,token);
  }finally{fs.rmdirSync(file+'.tmp')}
  const resolved=await settle();
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  assert.deepEqual(resolved.data.result.searchRecovery1061,{cardId:scenario.id,choice:scenario.choice,...scenario.result});
  assert.equal((await settle()).data.duplicate,true);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'one-only'})).type,'EXPLORATION_COMMAND_REJECTED');
  const check=state=>{
   const after=state.game;
   assert.equal(after.hp,pending.game.hp+(scenario.result.recovered??0));
   assert.deepEqual(after.conditions,pending.game.conditions.filter(status=>!(scenario.result.cured&&status==='Poisoned')));
   assert.deepEqual(after.heroDeck,scenario.result.drawn?[]:pending.game.heroDeck);
   const drawn=pending.game.heroDeck[0]||pending.game.heroDiscard[0];
   assert.deepEqual(after.heroHand,scenario.result.drawn?[...pending.game.heroHand,drawn]:pending.game.heroHand);
   assert.deepEqual(after.heroDiscard,scenario.recycle?[]:pending.game.heroDiscard);
   for(const field of ['lyra','lyraDeck','lyraHand','lyraDiscard','encDeck','encDiscard','gold']){
    assert.deepEqual(after[field],pending.game[field],field);
   }
   const cabin=scenario.result.cabinLoot;
   assert.deepEqual(after.lootDeck,cabin?['LT031']:pending.game.lootDeck);
   assert.deepEqual(after.inventory,cabin?{...pending.game.inventory,Aldric:[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]}:pending.game.inventory);
   assert.equal(after.tiles['0,0'].wellStockedCabinUsed,cabin?true:undefined);
   assert.equal(after.tiles['0,0'].searchCount,1);
   assert.equal(after.actions,0);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  check(read());
  check((await peer.canonical()).data);
  await closeRoom();await openRoom();
  check((await actor.canonical()).data);
  const recovered=read();
  t.diagnostic(JSON.stringify({cardId:scenario.id,site:scenario.site.id,choice:scenario.choice,result:scenario.result,
   hp:[pending.game.hp,recovered.game.hp],conditions:[pending.game.conditions,recovered.game.conditions],
   hand:[pending.game.heroHand.length,recovered.game.heroHand.length],paidActions:[1,0],searches:1,restartPending:!!scenario.restartPending,
   rollback:true,duplicateProtected:true,persistedAcrossRestart:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const ineligible of [
 {id:'SD034',site:watchtowerSearchSite,label:'a non-Water, non-River and non-Cave'},
 {id:'SD035',site:caveSearchSite,label:'a non-Forest, non-Meadow and non-Marsh'},
 {id:'SD024',site:caveSearchSite,label:'a non-Battlefield, non-Ruins and non-Settlement'},
 {id:'SD015',site:{id:'L035',name:'Forgotten Forge',terrain:'Forge',traits:['Underground','Ancient Forge']},label:'an indoor non-Outdoor'},
 {id:'SD088',site:caveSearchSite,label:'a non-Plains, non-Road and non-Forest'},
 {id:'SD084',site:caveSearchSite,label:'a non-Road, non-Battlefield and non-Settlement'},
 {id:'SD083',site:caveSearchSite,label:'a non-Forest, non-Meadow and non-Settlement'},
])test(`${ineligible.id} rejects ${ineligible.label} paid Search without spending the Action`,async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-recovery-ineligible-')),port=await freePort(),g=fixture();
 const room='SEARCH-RECOVERY-TERRAIN',file=path.join(dir,room+'.json');
 let child,actor;
 try{
  configureTravelSearch(g,ineligible,'Q003','WE001');
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[ineligible.id]});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.noEligible,true);
  assert.equal(draw.data.turn.actions.Aldric,3);
  const canonical=(await actor.canonical()).data;
  assert.equal(canonical.game.tiles['0,0'].searchCount,0);
  assert.deepEqual(canonical.game.searchDeck.map(card=>card.id),[ineligible.id]);
  assert.equal(canonical.explorationAuthority3305.pendingByHero.Aldric,undefined);
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('SD024 at Old Battlefield uses the printed two-card choice and heals at five after the draw',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-memorial-battlefield-')),port=await freePort(),g=fixture();
 const room='SEARCH-MEMORIAL',file=path.join(dir,room+'.json');
 let child,actor;
 try{
  const site={id:'L039',name:'Old Battlefield',terrain:'Plains',type:'Battlefield',traits:['Outdoor','Battlefield'],keywords:['Ruins','Historic']};
  configureTravelSearch(g,{id:'SD024',site},'Q003','WE001');
  g.hp=8;g.heroHand=[{id:'H001-002',uid:'old-1'},{id:'H001-003',uid:'old-2'}];
  g.heroDeck.push({id:'H001-004',uid:'old-3'},{id:'H001-005',uid:'memorial-draw'});
  g.searchDeck.push(printedSearchCards.find(card=>card.id==='SD031'));
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD024','SD031']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.turn.actions.Aldric,2);
  const offer=paid.data.result.pending.scatteredDebris1061;
  assert.deepEqual(offer.cards.map(card=>card.id),['SD024','SD031']);
  const chosen=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{scatteredDebrisPick1061:{token:offer.token,index:0}});
  assert.equal(chosen.type,'EXPLORATION_COMMAND_ACK',chosen.data.reason);
  const pending=chosen.data.exploration.pendingByHero.Aldric;
  assert.equal(pending.card.id,'SD024');
  assert.ok(pending.searchRecoveryToken1061);
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{
   searchRecoveryToken1061:pending.searchRecoveryToken1061,searchRecoveryChoice1061:'draw'});
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.searchRecovery1061,{cardId:'SD024',choice:'draw',drawn:1,hand:5,recovered:1});
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state;
  assert.equal(saved.game.hp,9);
  assert.equal(saved.game.heroHand.at(-1).uid,'memorial-draw');
  assert.equal(saved.game.tiles['0,0'].searchCount,1);
  assert.deepEqual(saved.game.partySearchDiscard1058.map(card=>card.id),['SD031','SD024']);
  assert.deepEqual(saved.game.searchDeck,[]);
  assert.equal(saved.explorationAuthority3305.pendingByHero.Aldric,undefined);
  t.diagnostic(JSON.stringify({site:'L039',offered:['SD024','SD031'],chosen:'SD024',drawn:'memorial-draw',hand:5,
   recovered:1,actions:[3,2],searches:1,discard:['SD031','SD024']}));
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const actorChoice of ['recover','decline']){
 const peerChoice=actorChoice==='recover'?'decline':'recover';
 test(`SD015 paid Search honors the searching Hero’s ${actorChoice} and co-located Hero’s ${peerChoice}`,{timeout:20000},async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-rations-')),port=await freePort(),sockets=[];
  const room='SEARCH-RATIONS',file=path.join(dir,room+'.json'),g=fixture();
  let child,actor,peer,remoteHero;
  const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  async function open(){
   child=await start(dir,port);
   actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');remoteHero=await connect(port,room,'Seraphine');
   sockets.push(actor,peer,remoteHero);
   for(const socket of [actor,peer,remoteHero])await socket.wait(socket.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  }
  async function shutdown(){for(const c of [actor,peer,remoteHero])c.close();await stop(child)}
  try{
   configureTravelSearch(g,{id:'SD015',site:lookoutSearchSite},'Q003','WE001');
   g.partyHeroes.push('Seraphine');
   g.hp=8;g.lyra.hp=4;g.seraphine={hp:5,maxHp:11,actions:0,x:1,y:0,conditions:[]};
   g.tiles['1,0']={...lookoutSearchSite,revealed:true,visited:true,enemies:[]};
   fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
   await open();
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
   const drawn=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD015']});
   assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
   const token=drawn.data.result.pending.searchRecoveryToken1061;
   assert.equal(drawn.data.turn.actions.Aldric,0);
   const paid=read();
   const settle=extra=>actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{
    searchRecoveryToken1061:token,searchRecoveryChoice1061:'share',...extra});
   const offer=await settle({recover:['Aldric','Lyra','Seraphine']});
   assert.equal(offer.type,'EXPLORATION_COMMAND_ACK',offer.data.reason);
   assert.equal(offer.data.result.discardedRationsOffered1061,true);
   assert.deepEqual(offer.data.result.pending.discardedRations1061,{recipients:['Aldric','Lyra'],answers:{}});
   assert.equal(read().game.tiles['0,0'].searchCount,0);
   assert.equal((await settle()).type,'EXPLORATION_COMMAND_REJECTED');
   const reply=(socket,choice,extra={})=>socket.rpc('EXPLORATION_COMMAND','SEARCH_RATIONS_ANSWER_1061',{
    searchActor:'Aldric',searchRecoveryToken1061:token,choice,...extra});
   assert.equal((await reply(remoteHero,'recover')).type,'EXPLORATION_COMMAND_REJECTED');
   assert.equal((await reply(actor,'recover',{hero:'Lyra'})).type,'EXPLORATION_COMMAND_REJECTED');
   assert.equal((await reply(actor,'recover',{searchRecoveryToken1061:'old-choice'})).type,'EXPLORATION_COMMAND_REJECTED');
   const first=await reply(actor,actorChoice);
   assert.equal(first.type,'EXPLORATION_COMMAND_ACK',first.data.reason);
   assert.equal((await reply(actor,peerChoice)).type,'EXPLORATION_COMMAND_REJECTED');
   assert.equal(read().game.hp,paid.game.hp);
   await shutdown();await open();
   const pending=(await peer.canonical()).data.explorationAuthority3305.pendingByHero.Aldric;
   assert.deepEqual(pending.discardedRations1061,{recipients:['Aldric','Lyra'],answers:{Aldric:actorChoice}});
   assert.equal(pending.searchRecoveryToken1061,token);
   const other=()=>reply(peer,peerChoice,{id:'peer-answer'});
   const beforeAnswer=read();
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await other();
    assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/i);
    assert.deepEqual(read(),beforeAnswer);
    const current=(await peer.canonical()).data.explorationAuthority3305.pendingByHero.Aldric;
    assert.deepEqual(current.discardedRations1061.answers,{Aldric:actorChoice});
   }finally{fs.rmdirSync(file+'.tmp')}
   assert.equal((await other()).type,'EXPLORATION_COMMAND_ACK');
   assert.equal((await other()).data.duplicate,true);
   const ready=read();
   assert.equal(ready.game.hp,paid.game.hp);
   assert.equal(ready.game.lyra.hp,paid.game.lyra.hp);
   assert.equal(ready.game.seraphine.hp,paid.game.seraphine.hp);
   assert.equal(ready.game.tiles['0,0'].searchCount,0);
   const complete=()=>settle({id:'rations-final'});
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await complete();
    assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/i);
    assert.deepEqual(read(),ready);
    const canonical=(await peer.canonical()).data;
    assert.deepEqual(canonical.explorationAuthority3305.pendingByHero.Aldric.discardedRations1061.answers,
     {Aldric:actorChoice,Lyra:peerChoice});
    assert.equal(canonical.game.hp,paid.game.hp);
    assert.equal(canonical.game.lyra.hp,paid.game.lyra.hp);
   }finally{fs.rmdirSync(file+'.tmp')}
   const result=await complete();
   assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
   assert.deepEqual(result.data.result.searchRecovery1061,{cardId:'SD015',choice:'share',
    recovered:[{hero:actorChoice==='recover'?'Aldric':'Lyra',recovered:1}]});
   assert.equal((await complete()).data.duplicate,true);
   assert.equal((await settle()).type,'EXPLORATION_COMMAND_REJECTED');
   const inspect=state=>{
    assert.equal(state.game.hp,paid.game.hp+Number(actorChoice==='recover'));
    assert.equal(state.game.lyra.hp,paid.game.lyra.hp+Number(peerChoice==='recover'));
    assert.equal(state.game.seraphine.hp,paid.game.seraphine.hp);
    assert.equal(state.game.tiles['0,0'].searchCount,1);
    assert.equal(state.game.actions,0);assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
    for(const zone of ['heroHand','heroDeck','lyraHand','lyraDeck','lootDeck','inventory','gold'])assert.deepEqual(state.game[zone],paid.game[zone]);
   };
   inspect(read());inspect((await peer.canonical()).data);
   await shutdown();await open();inspect((await actor.canonical()).data);
   t.diagnostic(JSON.stringify({cardId:'SD015',site:'L006',choices:{Aldric:actorChoice,Lyra:peerChoice},outside:'Seraphine',
    health:[paid.game.hp,paid.game.lyra.hp,paid.game.seraphine.hp],settled:result.data.result.searchRecovery1061,paid:[1,0],
    retainedChoicesAcrossRestart:true,rollbackAndRetry:true,settledAcrossRestart:true}));
  }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
 });
}

const inspiredSearchRoad={id:'L052',name:"King’s Road",terrain:'Road',type:'Road',traits:['Outdoor','Road']};
const inspiredSearchPlains={id:'L040',name:'Stone Circle',terrain:'Plains',type:'Ancient Monument',traits:['Outdoor','Ancient Monument']};
const inspiredSearchAttacks=require('../public/enemy-hero-attack-v1074.js');
for(const scenario of [
 {site:lookoutSearchSite,item:'LT002',progressTurn:true},
 {site:inspiredSearchRoad},
 {site:inspiredSearchPlains,item:'LT002'},
])test(`SD088 paid Search at ${scenario.site.name} transfers only eligible Loot and gives the searching Hero timed Inspired`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-farmstead-')),port=await freePort(),clients=[];
 const room='SEARCH-FARMSTEAD',file=path.join(dir,room+'.json'),g=fixture();
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 async function disconnect(){actor.close();peer.close();await stop(child)}
 try{
  configureTravelSearch(g,{id:'SD088',site:scenario.site},'Q003','WE001');
  g.lootDeck=['LT031','LT117',...(scenario.item?[scenario.item]:[])];
  g.lootDiscard=['LT118'];g.encDeck=[];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD088']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.pending.card.id,'SD088');
  assert.equal(paid.data.turn.actions.Aldric,2);
  const token=paid.data.result.pending.searchRecoveryToken1061,before=read();
  const activation=before.game.statusActivation33627.start,baseAttack=inspiredSearchAttacks.attackValue(before.game,'Aldric');
  const command={id:'farmstead-resolve',searchRecoveryToken1061:token,searchRecoveryChoice1061:'Aldric'};
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'wrong',searchRecoveryChoice1061:'Lyra'})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'wrong-owner'})).type,'EXPLORATION_COMMAND_REJECTED');
  const resolve=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await resolve();
   assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
   assert.deepEqual(read(),before);
   assert.equal(statusRules.has((await peer.canonical()).data.game,'Inspired'),false);
  }finally{fs.rmdirSync(file+'.tmp')}
  const resolved=await resolve();
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  assert.deepEqual(resolved.data.result.searchRecovery1061,{cardId:'SD088',choice:'Aldric',recipient:'Aldric',inspired:true,loot:{itemId:scenario.item??null}});
  assert.equal((await resolve()).data.duplicate,true);
  const after=read();
  const assertStock=state=>{
   const game=state.game;
   assert.deepEqual(game.lootDeck,['LT031','LT117']);
   assert.deepEqual(game.lootDiscard,before.game.lootDiscard);
   const expected=scenario.item?[{key:'loot:'+scenario.item,kind:'loot',id:scenario.item,qty:1}]:[];
   assert.deepEqual(game.inventory,{Aldric:expected,Lyra:[]});
   assert.deepEqual(game.encDeck,[]);assert.deepEqual(game.encDiscard,[]);
   assert.equal(game.gold,before.game.gold);
   assert.equal(game.tiles['0,0'].searchCount,1);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  assertStock(after);
  assert.equal(after.game.actions,2);
  assert.deepEqual(after.game.statusDurations33628.Inspired.sources,[{source:'search:SD088',appliedToken:activation,round:1,duration:'Until the end of your next turn.'}]);
  assert.equal(inspiredSearchAttacks.attackValue(after.game,'Aldric'),baseAttack+1);
  assert.equal(statusRules.has(after.game.lyra,'Inspired'),false);
  if(scenario.progressTurn){
   await disconnect();await open();
   assert.equal(inspiredSearchAttacks.attackValue((await actor.canonical()).data.game,'Aldric'),baseAttack+1);
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal((await actor.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   assert.equal(statusRules.has((await peer.canonical()).data.game,'Inspired'),true);
   const other=await peer.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(other.type,'TURN_COMMAND_ACK',other.data.reason);
   assert.equal(statusRules.has((await peer.canonical()).data.game,'Inspired'),true);
   const marks=[actor.messages.length,peer.messages.length];
   assert.equal((await peer.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   const job=(await Promise.race([actor.wait(marks[0],m=>m.type==='ROUND_RESOLVE'),peer.wait(marks[1],m=>m.type==='ROUND_RESOLVE')])).data;
   const worker=job.resolverRole==='Lyra'?peer:actor,state=(await worker.canonical()).data;
   assert.equal(statusRules.has(state.game,'Inspired'),true);
   Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
   const round=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:1,state}),
    m=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(m.type));
   assert.equal(round.type,'ROUND_RESOLVE_ACK',round.data.reason);
   assert.equal(statusRules.has(read().game,'Inspired'),true);
   const next=await actor.rpc('TURN_COMMAND','CLAIM_TURN',{round:2});assert.equal(next.type,'TURN_COMMAND_ACK',next.data.reason);
   assert.equal(inspiredSearchAttacks.attackValue(read().game,'Aldric'),baseAttack+1);
   const pass=await actor.rpc('TURN_COMMAND','PASS',{round:2});assert.equal(pass.type,'TURN_COMMAND_ACK',pass.data.reason);
   const expired=read();
   assert.equal(inspiredSearchAttacks.attackValue(expired.game,'Aldric'),baseAttack);
   assert.equal(statusRules.has(expired.game,'Inspired'),false);
   assert.equal(expired.game.statusDurations33628.Inspired,undefined);
   assert.equal(expired.game.inspired,false);
   assertStock(expired);
  }
  t.diagnostic(JSON.stringify({site:scenario.site.id,stock:after.game.lootDeck,loot:resolved.data.result.searchRecovery1061.loot,
   recipient:'Aldric',applied:after.game.statusDurations33628.Inspired.sources[0],actions:[3,2],searches:1,rollback:true,
   ...(scenario.progressTurn?{afterOwnCurrentEnd:baseAttack+1,afterOtherTurn:baseAttack+1,nextStart:baseAttack+1,nextEnd:baseAttack,restored:true}:{})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const inspiredSearchBattlefield={id:'L039',name:'Old Battlefield',terrain:'Plains',type:'Battlefield',traits:['Outdoor','Battlefield'],keywords:['Ruins','Historic']};
for(const scenario of [
 {site:inspiredSearchRoad,recipient:'Aldric'},
 {site:stonebrookSearchSite,recipient:'Lyra',progressTurn:true},
 {site:inspiredSearchBattlefield,recipient:'Lyra',twoCards:true},
])test(`SD084 paid Search at ${scenario.site.name} gives only the chosen living Hero timed Inspired`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-old-soldier-')),port=await freePort(),clients=[];
 const room='SEARCH-OLD-SOLDIER',file=path.join(dir,room+'.json'),g=fixture();
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const c of [actor,peer])await c.wait(c.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 async function disconnect(){actor.close();peer.close();await stop(child)}
 try{
  configureTravelSearch(g,{id:'SD084',site:scenario.site},'Q003','WE001');
  g.lyra.x=1;g.tiles['1,0']={...lookoutSearchSite,edges:{W:1},visited:true,revealed:true,enemies:[]};
  g.tiles['0,0'].edges={E:1};
  g.partyHeroes.push('Seraphine');g.seraphine={hp:0,maxHp:11,actions:0,x:0,y:0,conditions:[]};
  if(scenario.twoCards)g.searchDeck.push(printedSearchCards.find(card=>card.id==='SD031'));
  g.lootDeck=['LT001','LT002'];g.lootDiscard=['LT118'];g.encDeck=[];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{
   tileKey:'0,0',eligibleCardIds:scenario.twoCards?['SD084','SD031']:['SD084']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.turn.actions.Aldric,2);
  let pending=paid.data.result.pending;
  if(scenario.twoCards){
   const offer=pending.scatteredDebris1061;
   assert.deepEqual(offer.cards.map(card=>card.id),['SD084','SD031']);
   const chosen=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{scatteredDebrisPick1061:{token:offer.token,index:0}});
   assert.equal(chosen.type,'EXPLORATION_COMMAND_ACK',chosen.data.reason);
   pending=chosen.data.exploration.pendingByHero.Aldric;
  }
  assert.equal(pending.card.id,'SD084');
  const token=pending.searchRecoveryToken1061,before=read();
  const chosenHero=scenario.recipient,baseAttack=inspiredSearchAttacks.attackValue(before.game,chosenHero);
  const resolve=(socket,choice,id='inspired-soldier')=>socket.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{
   id,searchRecoveryToken1061:token,searchRecoveryChoice1061:choice});
  assert.equal((await resolve(peer,chosenHero,'non-owner')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await resolve(actor,'Seraphine','defeated')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await resolve(actor,'Garruk','not-in-party')).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const declined=await resolve(actor,chosenHero);
   assert.equal(declined.type,'EXPLORATION_COMMAND_REJECTED');assert.match(declined.data.reason,/could not be saved/i);
   assert.deepEqual(read(),before);
   assert.equal(statusRules.has(statusRules.body((await peer.canonical()).data.game,chosenHero),'Inspired'),false);
  }finally{fs.rmdirSync(file+'.tmp')}
  const done=await resolve(actor,chosenHero);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.searchRecovery1061,{cardId:'SD084',choice:chosenHero,recipient:chosenHero,inspired:true});
  assert.equal((await resolve(actor,chosenHero)).data.duplicate,true);
  const saved=read(),game=saved.game,unit=statusRules.body(game,chosenHero);
  assert.equal(game.actions,2);
  assert.equal(game.tiles['0,0'].searchCount,1);
  assert.equal(game.tiles['1,0'].searchCount,undefined);
  assert.equal(saved.explorationAuthority3305.pendingByHero.Aldric,undefined);
  for(const field of ['lootDeck','lootDiscard','inventory','gold','encDeck','encDiscard','heroDeck','heroHand','lyraDeck','lyraHand'])
   assert.deepEqual(game[field],before.game[field],field);
  if(scenario.twoCards)assert.deepEqual(game.partySearchDiscard1058.map(card=>card.id),['SD031','SD084']);
  assert.deepEqual(game.partyHeroes.filter(hero=>statusRules.has(statusRules.body(game,hero),'Inspired')),[chosenHero]);
  assert.equal(inspiredSearchAttacks.attackValue(game,chosenHero),baseAttack+1);
  const duration=unit.statusDurations33628.Inspired.sources[0];
  assert.deepEqual(duration,{source:'search:SD084',appliedToken:chosenHero==='Aldric'?before.game.statusActivation33627.start:null,
   round:1,duration:'Until the end of your next turn.'});
  if(scenario.progressTurn){
   await disconnect();await open();
   assert.equal(inspiredSearchAttacks.attackValue((await peer.canonical()).data.game,'Lyra'),baseAttack+1);
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal((await actor.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   assert.equal(inspiredSearchAttacks.attackValue(read().game,'Lyra'),baseAttack+1);
   const other=await peer.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(other.type,'TURN_COMMAND_ACK',other.data.reason);
   assert.equal(inspiredSearchAttacks.attackValue(read().game,'Lyra'),baseAttack+1);
   const pass=await peer.rpc('TURN_COMMAND','PASS');assert.equal(pass.type,'TURN_COMMAND_ACK',pass.data.reason);
   const expired=read();
   assert.equal(expired.game.round,1);
   assert.equal(inspiredSearchAttacks.attackValue(expired.game,'Lyra'),baseAttack);
   assert.equal(statusRules.has(expired.game.lyra,'Inspired'),false);
   assert.equal(expired.game.lyra.statusDurations33628.Inspired,undefined);
  }
  t.diagnostic(JSON.stringify({site:scenario.site.id,searcher:'Aldric',recipient:chosenHero,recipientLocation:chosenHero==='Lyra'?'1,0':'0,0',
   declinedTargets:['Seraphine', 'Garruk'],attack:[baseAttack,baseAttack+1],duration,actions:[3,2],searches:1,
   ...(scenario.progressTurn?{expiredAtRecipientEnd:baseAttack,round:1,restored:true}:{})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const herbalistMeadow={id:'L043',name:'Foggy Meadow',terrain:'Meadow',type:'Wilderness',traits:['Outdoor','Meadow']};
for(const scenario of [
 {site:lookoutSearchSite,local:['Poisoned','Bleeding','Burning','Rooted','Inspired'],recipient:'Lyra',condition:'Burning'},
 {site:herbalistMeadow,local:['Rooted'],recipient:'Aldric',recovered:2},
 {site:stonebrookSearchSite,local:['Rooted'],recipient:'Lyra',recovered:1,nearCap:true},
 {site:lookoutSearchSite,local:['Cursed','Bleeding'],recipient:null,label:' with a blocked condition'},
 {id:'SD035',site:lookoutSearchSite,local:['Poisoned','Burning'],recipient:'Lyra',condition:'Poisoned',label:' with only Poisoned eligible'},
 {id:'SD035',site:herbalistMeadow,local:['Bleeding','Burning'],recipient:'Lyra',condition:'Bleeding',label:' with only Bleeding eligible'},
 {id:'SD035',site:lookoutSearchSite,local:['Poisoned','Bleeding','Burning'],recipient:'Lyra',condition:'Bleeding',label:' chooses Bleeding with both present'},
 {id:'SD035',site:herbalistMeadow,local:['Poisoned'],recipient:'Aldric',recovered:1,loneRecipient:true,label:' with only one local Hero'},
 {id:'SD035',site:lookoutSearchSite,local:['Cursed','Bleeding'],actorConditions:['Cursed','Poisoned'],
  recipient:null,label:' with both possible treatments blocked by Cursed'},
 {id:'SD035',site:{id:'L038',name:'Marsh Crossing',terrain:'Marsh',traits:['Outdoor','Wetlands']},
  local:['Bleeding'],recipient:'Lyra',condition:'Bleeding',label:' on the prepared printed Marsh tile'},
])test(`${scenario.id??'SD083'} paid Search at ${scenario.site.name}${scenario.label??''} settles only its eligible local choice`,{timeout:20000},async t=>{
 const cardId=scenario.id??'SD083';
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-herbalist-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-HERBALIST',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const c of [actor,peer])await c.wait(c.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:cardId,site:scenario.site},scenario.id==='SD035'?'Q004':'Q003',scenario.id==='SD035'?'WE002':'WE001');
  g.hp=8;g.lyra.hp=scenario.nearCap?7:4;
  g.lyra.conditions=[...scenario.local];
  if(scenario.loneRecipient)g.lyra.x=1;
  if(scenario.actorConditions)g.conditions=[...scenario.actorConditions];
  for(const name of scenario.local)statusRules.recordApplication(g.lyra,name,{round:1,source:'herbalist-test',duration:'Until removed.'});
  g.partyHeroes.push('Seraphine');
  g.seraphine={hp:6,maxHp:11,actions:0,x:1,y:0,conditions:['Poisoned']};
  g.tiles['1,0']={...lookoutSearchSite,visited:true,revealed:true,enemies:[]};
  g.lootDeck=['LT002'];g.encDeck=[];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[cardId]});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.pending.card.id,cardId);
  assert.equal(paid.data.turn.actions.Aldric,2);
  const token=paid.data.result.pending.searchRecoveryToken1061,before=read();
  const choice={recipient:scenario.recipient,condition:scenario.condition??null};
  if(typeof token!=='string'){
   const legacy=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{searchRecoveryChoice1061:choice});
   t.diagnostic(JSON.stringify({paid:paid.data.turn.actions.Aldric,settlement:legacy.type,choice,
    before:before.game.lyra.conditions,after:read().game.lyra.conditions,searches:read().game.tiles['0,0'].searchCount}));
   assert.fail('The paid treatment has no authenticated owner token.');
  }
  const settle=(socket,proposed,id)=>socket.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{
   id,searchRecoveryToken1061:token,searchRecoveryChoice1061:proposed});
  for(const [socket,proposed,id] of [
   [peer,choice,'non-owner'],
   [actor,{recipient:'Seraphine',condition:'Poisoned'},'outside'],
   [actor,{recipient:'Lyra',condition:'Rooted'},'different-condition'],
   ...(scenario.recovered?[]:[[actor,{recipient:scenario.id==='SD035'?'Lyra':'Aldric',condition:null},'premature-fallback']]),
   ...(scenario.id==='SD035'?[[actor,{recipient:'Lyra',condition:'Burning'},'unsupported-condition']]:[]),
   ...(!scenario.recipient?[[actor,{recipient:'Lyra',condition:'Bleeding'},'cursed']]:[]),
  ]){
   const declined=await settle(socket,proposed,id);
   assert.equal(declined.type,'EXPLORATION_COMMAND_REJECTED',declined.data.reason);
  }
  const apply=()=>settle(actor,choice,'resolve-herbalist');
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await apply();
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/i);
   assert.deepEqual(read(),before);
   assert.deepEqual((await peer.canonical()).data.game.lyra.conditions,scenario.local);
  }finally{fs.rmdirSync(file+'.tmp')}
  const done=await apply();assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  const expected={cardId,choice,...(scenario.recipient?{recipient:scenario.recipient}:{}),
   ...(scenario.condition?{removed:scenario.condition}:{}),...(scenario.recovered?{recovered:scenario.recovered}:{})};
  assert.deepEqual(done.data.result.searchRecovery1061,expected);
  assert.equal((await apply()).data.duplicate,true);
  const inspect=state=>{
   const game=state.game,amount=scenario.recovered??0;
   assert.equal(game.hp,before.game.hp+(scenario.recipient==='Aldric'?amount:0));
   assert.equal(game.lyra.hp,before.game.lyra.hp+(scenario.recipient==='Lyra'?amount:0));
   assert.deepEqual(game.lyra.conditions,scenario.local.filter(name=>name!==scenario.condition));
   assert.deepEqual(game.conditions,before.game.conditions);
   const durations={...before.game.lyra.statusDurations33628};delete durations[scenario.condition];
   assert.deepEqual(game.lyra.statusDurations33628,durations);
   assert.deepEqual(game.seraphine,before.game.seraphine);
   assert.deepEqual(game.lootDeck,before.game.lootDeck);
   assert.deepEqual(game.inventory,before.game.inventory);
   assert.equal(game.tiles['0,0'].searchCount,1);
   if(scenario.id==='SD035')assert.deepEqual(game.partySearchDiscard1058.map(card=>card.id),[cardId]);
   assert.equal(game.actions,2);assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  inspect(read());inspect((await peer.canonical()).data);
  actor.close();peer.close();await stop(child);await open();
  inspect((await actor.canonical()).data);
  t.diagnostic(JSON.stringify({site:scenario.site.id,recipient:scenario.recipient,removed:scenario.condition??null,recovered:scenario.recovered??0,
   retained:scenario.local.filter(name=>name!==scenario.condition),outsidePoisoned:true,paidActions:[3,2],searches:1,
   rollbackAndReplay:true,persistedAfterRestart:true}));
 }finally{for(const c of clients)c.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('SD100 paid Search recovers the whole living party before independently chosen eligible cleanses', {timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-hope-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-HOPE',file=path.join(dir,room+'.json');
 let child,actor,peer,third;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');third=await connect(port,room,'Seraphine');
  clients.push(actor,peer,third);
  for(const c of [actor,peer,third])await c.wait(c.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD100',site:caveSearchSite},'Q003','WE001');
  g.hp=8;g.conditions=['Scorched','Rooted','Weakened','Inspired'];
  Object.assign(g.lyra,{hp:4,x:1,conditions:['Diseased','Poisoned','Rooted','Crippled']});
  g.partyHeroes.push('Seraphine','Garruk');
  g.seraphine={hp:6,maxHp:11,actions:0,x:1,y:0,conditions:['Cursed','Disarmed','Infected']};
  g.heroRuntimeStates={Garruk:{hp:0,maxHp:12,x:0,y:0,actions:0,conditions:['Bleeding'],hand:[],deck:[],discard:[]}};
  g.campaign.heroFates.Garruk={status:'Downed',quest:'Q003',day:1};
  g.tiles['1,0']={...lookoutSearchSite,visited:true,revealed:true,enemies:[]};
  for(const hero of g.partyHeroes){
   const unit=statusRules.body(g,hero);
   for(const condition of unit.conditions)statusRules.recordApplication(unit,condition,{round:1,source:'hope-test',duration:'Until the end of your next turn.'});
  }
  g.lootDeck=['LT002'];g.encDeck=[];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD100']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.pending.card.id,'SD100');
  assert.equal(paid.data.turn.actions.Aldric,2);
  const token=paid.data.result.pending.searchRecoveryToken1061,before=read();
  const settle=id=>actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{
   id,searchRecoveryToken1061:token,searchRecoveryChoice1061:'hope'});
  const reply=(socket,choice,extra={})=>socket.rpc('EXPLORATION_COMMAND','SEARCH_HOPE_ANSWER_1061',{
   searchActor:'Aldric',searchRecoveryToken1061:token,choice,...extra});
  fs.mkdirSync(file+'.tmp');
  try{
   const failure=await settle('offer-hope');
   assert.equal(failure.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failure.data.reason,/could not be saved/i);
   assert.deepEqual(read(),before);
  }finally{fs.rmdirSync(file+'.tmp')}
  const offer=await settle('offer-hope');
  assert.equal(offer.type,'EXPLORATION_COMMAND_ACK',offer.data.reason);
  assert.equal(offer.data.result.hopeEnduresOffered1061,true);
  assert.deepEqual(offer.data.result.pending.hopeEndures1061,{options:{Aldric:['Rooted','Weakened'],Lyra:['Poisoned','Rooted'],Seraphine:[]},answers:{}});
  assert.equal(read().game.hp,8);
  assert.equal(read().game.lyra.hp,4);
  assert.deepEqual(read().game.conditions,before.game.conditions);
  for(const [socket,choice,extra] of [
   [actor,'Scorched',{}],[actor,'Inspired',{}],[actor,'Rooted',{hero:'Lyra'}],
   [peer,'Diseased',{}],[peer,'Crippled',{}],[peer,'Poisoned',{searchRecoveryToken1061:'old'}],
   [third,'Cursed',{}],[third,'Disarmed',{}],[third,'Infected',{}],
  ]){
   assert.equal((await reply(socket,choice,extra)).type,'EXPLORATION_COMMAND_REJECTED');
  }
  assert.equal((await reply(actor,'Rooted')).type,'EXPLORATION_COMMAND_ACK');
  assert.equal((await settle('not-unanimous')).type,'EXPLORATION_COMMAND_REJECTED');
  for(const c of [actor,peer,third])c.close();await stop(child);await open();
  const pending=(await peer.canonical()).data.explorationAuthority3305.pendingByHero.Aldric;
  assert.deepEqual(pending.hopeEndures1061.answers,{Aldric:'Rooted'});
  assert.equal(pending.searchRecoveryToken1061,token);
  const answer=()=>reply(peer,'Poisoned',{id:'lyra-answer'});
  const awaiting=read();
  fs.mkdirSync(file+'.tmp');
  try{
   const failure=await answer();
   assert.equal(failure.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failure.data.reason,/could not be saved/i);
   assert.deepEqual(read(),awaiting);
   assert.deepEqual((await actor.canonical()).data.explorationAuthority3305.pendingByHero.Aldric.hopeEndures1061.answers,{Aldric:'Rooted'});
  }finally{fs.rmdirSync(file+'.tmp')}
  assert.equal((await answer()).type,'EXPLORATION_COMMAND_ACK');
  assert.equal((await answer()).data.duplicate,true);
  const ready=read(),finish=()=>settle('apply-hope');
  assert.deepEqual([ready.game.hp,ready.game.lyra.hp,ready.game.seraphine.hp],[8,4,6]);
  fs.mkdirSync(file+'.tmp');
  try{
   const failure=await finish();
   assert.equal(failure.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failure.data.reason,/could not be saved/i);
   assert.deepEqual(read(),ready);
   assert.deepEqual((await peer.canonical()).data.game.conditions,before.game.conditions);
  }finally{fs.rmdirSync(file+'.tmp')}
  const done=await finish();
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.searchRecovery1061,{cardId:'SD100',choice:'hope',results:[
   {hero:'Aldric',recovered:1,removed:'Rooted'},{hero:'Lyra',recovered:1,removed:'Poisoned'},{hero:'Seraphine',recovered:2,removed:null},
  ]});
  assert.equal((await finish()).data.duplicate,true);
  const inspect=state=>{
   const game=state.game;
   assert.deepEqual([game.hp,game.lyra.hp,game.seraphine.hp,game.heroRuntimeStates.Garruk.hp],[9,5,8,0]);
   assert.deepEqual(game.conditions,['Weakened','Inspired']);
   assert.deepEqual(Object.keys(game.statusDurations33628).sort(),['Inspired','Weakened']);
   assert.deepEqual(game.lyra.conditions,['Diseased','Rooted','Crippled']);
   assert.deepEqual(Object.keys(game.lyra.statusDurations33628).sort(),['Crippled','Diseased','Rooted']);
   assert.deepEqual(game.seraphine.conditions,['Cursed','Disarmed','Infected']);
   assert.deepEqual(game.heroRuntimeStates.Garruk.conditions,['Bleeding']);
   assert.deepEqual(game.lootDeck,before.game.lootDeck);assert.deepEqual(game.inventory,before.game.inventory);
   assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].searchCount,1);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  inspect(read());inspect((await peer.canonical()).data);
  for(const c of [actor,peer,third])c.close();await stop(child);await open();inspect((await actor.canonical()).data);
  t.diagnostic(JSON.stringify({cardId:'SD100',site:'L012',relativePositions:{Aldric:'0,0',Lyra:'1,0',Seraphine:'1,0'},
   hpBeforeAfter:[[8,4,6,0],[9,5,8,0]],selected:{Aldric:'Rooted',Lyra:'Poisoned'},
   consumedByRecovery:'Scorched',preserved:['Cursed','Infected','Diseased','Crippled','Inspired'],
   paidActions:[3,2],searches:1,pendingRejoin:true,fullySettledRejoin:true,rollbackAndReplay:true}));
 }finally{for(const c of clients)c.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('SD100 at a Settlement settles immediate recovery and the single legal negative Condition for each Hero',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-hope-simple-')),port=await freePort(),g=fixture();
 const room='SEARCH-HOPE-SIMPLE',file=path.join(dir,room+'.json');
 let child,actor;
 try{
  configureTravelSearch(g,{id:'SD100',site:stonebrookSearchSite},'Q003','WE001');
  g.hp=13;g.conditions=['Silenced','Inspired'];g.lyra.hp=5;
  g.encDeck=[];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD100']});
  const token=paid.data.result.pending.searchRecoveryToken1061;
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{searchRecoveryToken1061:token,searchRecoveryChoice1061:'hope'});
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.searchRecovery1061,{cardId:'SD100',choice:'hope',results:[
   {hero:'Aldric',recovered:1,removed:'Silenced'},{hero:'Lyra',recovered:2,removed:null},
  ]});
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state;
  assert.equal(saved.game.hp,14);assert.equal(saved.game.lyra.hp,7);
  assert.deepEqual(saved.game.conditions,['Inspired']);
  assert.equal(saved.game.tiles['0,0'].searchCount,1);
  assert.equal(saved.explorationAuthority3305.pendingByHero.Aldric,undefined);
  t.diagnostic(JSON.stringify({site:'L000',capped:1,fullRecovery:2,removed:'Silenced',retained:'Inspired',unnecessaryChoiceOmitted:true}));
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('SD100 keeps the Wound cap and releases a chosen Restrained source without moving its Hero',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-hope-special-')),port=await freePort(),g=fixture();
 const room='SEARCH-HOPE-SPECIAL',file=path.join(dir,room+'.json');
 const world=require('../public/enemy-world-v1074.js'),snake='hope-restrained-snake';
 let child,actor;
 try{
  configureTravelSearch(g,{id:'SD100',site:fortressSearchSite},'Q010','WE004');
  g.campaign.wound1062={state:'active',heroes:['Aldric','Lyra']};
  g.hp=12;Object.assign(g.lyra,{hp:5,x:1});
  g.tiles['1,0']={...caveSearchSite,visited:true,revealed:true,enemies:[
   {id:'E027',type:'E027',enemyUid1074:snake,roomEnemyId3301:snake,name:'Giant Snake',hp:10,maxHp:10,conditions:[]},
  ]};
  assert.equal(world.apply(g,{type:'status',targetId:'Lyra',sourceUid:snake,sourceId:'E027',
   status:'Restrained',duration:'untilRemoved',ability:'Constrict'}),true);
  assert.equal(world.apply(g,{type:'tether',targetId:'Lyra',targetUid:snake,sourceUid:snake,sourceId:'E027',
   status:'Restrained',duration:'untilRemoved',ability:'Constrict'}),true);
  g.encDeck=[];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD100']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{
   searchRecoveryToken1061:paid.data.result.pending.searchRecoveryToken1061,searchRecoveryChoice1061:'hope'});
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.searchRecovery1061,{cardId:'SD100',choice:'hope',results:[
   {hero:'Aldric',recovered:1,removed:null},{hero:'Lyra',recovered:2,removed:'Restrained'},
  ]});
  const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.deepEqual(saved.campaign.wound1062,g.campaign.wound1062);
  assert.deepEqual([saved.hp,saved.lyra.hp],[13,7]);
  assert.equal(saved.lyra.x,1);assert.equal(statusRules.has(saved.lyra,'Restrained'),false);
  assert.equal(saved.tiles['1,0'].enemies[0].enemyState1074.constrictTargetId,undefined);
  assert.equal(saved.tiles['1,0'].enemies[0].hp,10);
  assert.equal(saved.enemyRules1074.effects.some(effect=>effect.type==='tether'||effect.status==='Restrained'),false);
  assert.equal(saved.actions,2);assert.equal(saved.tiles['0,0'].searchCount,1);
  t.diagnostic(JSON.stringify({site:'L020',woundedMaximum:[13,7],woundTokensRetained:true,sourceStatus:'Restrained',
   tetherReleased:true,recipientLocation:'1,0',sourceHealth:10,paidActions:[3,2],searches:1}));
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const refugeeSearchPlains={id:'L040',name:'Stone Circle',terrain:'Plains',traits:['Outdoor','Ancient Monument']};
for(const scenario of [
 {label:'Q001 ordinary attack on Stonebrook',quest:'Q001',event:'WE001',site:stonebrookSearchSite,local:true},
 {label:'active Q008 Wall siege before revealing an Engine',quest:'Q008',event:'WE003',site:stonebrookSearchSite,local:true,siege:true},
 {label:'Q008 after the siege is resolved',quest:'Q008',event:'WE003',site:inspiredSearchRoad,resolved:true},
 {label:'Stonebrook Falls campaign record',quest:'Q003',event:'WE001',site:refugeeSearchPlains,local:true,fallen:true},
 {label:'ordinary Plains',quest:'Q003',event:'WE001',site:refugeeSearchPlains},
 {label:'ineligible Cave',quest:'Q003',event:'WE001',site:caveSearchSite,ineligible:true},
])test(`SD087 paid Search distinguishes ${scenario.label}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-refugees-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-REFUGEES',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD087',site:scenario.site},scenario.quest,scenario.event);
  g.hp=13;Object.assign(g.lyra,{hp:4,x:scenario.local?0:1});
  g.partyHeroes.push('Seraphine','Garruk');
  g.seraphine={hp:6,maxHp:11,actions:0,x:1,y:0,conditions:[]};
  g.heroRuntimeStates={Garruk:{hp:0,maxHp:12,x:0,y:0,actions:0,conditions:[],hand:[],deck:[],discard:[]}};
  g.campaign.heroFates.Garruk={status:'Downed',quest:scenario.quest,day:1};
  g.tiles['1,0']={...lookoutSearchSite,visited:true,revealed:true,enemies:[]};
  g.campaign.genericQuest={id:scenario.quest,resolved:!!scenario.resolved,counters:{wall:scenario.resolved?0:6,engines:0}};
  g.campaign.effects=scenario.fallen?['Stonebrook Falls']:['A different campaign effect'];
  g.encDeck=regionalEncounterCards.catalog(g).filter(card=>card.id==='EN001');g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD087']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(scenario.ineligible){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.result.pending,undefined);
   const saved=read().game;
   assert.equal(saved.tiles['0,0'].searchCount,0);assert.equal(saved.gold,100);
   assert.deepEqual(saved.searchDeck.map(card=>card.id),['SD087']);assert.deepEqual([saved.hp,saved.lyra.hp],[13,4]);
   t.diagnostic(JSON.stringify({site:scenario.site.id,eligible:false,searches:0,gold:100,physicalCardRetained:true}));
   return;
  }
  assert.equal(paid.data.result.pending.card.id,'SD087');
  assert.equal(paid.data.turn.actions.Aldric,2);
  const before=read(),token=paid.data.result.pending.searchRecoveryToken1061;
  const command={id:'stonebrook-refugees-resolve',searchRecoveryToken1061:token,searchRecoveryChoice1061:'refugees'};
  if(scenario.siege){
   const wrongOwner=await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'wrong-refugees-owner'});
   assert.equal(wrongOwner.type,'EXPLORATION_COMMAND_REJECTED');
   const wrongToken=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{
    ...command,id:'wrong-refugees-token',searchRecoveryToken1061:'old-offer'});
   assert.equal(wrongToken.type,'EXPLORATION_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),before);assert.equal((await peer.canonical()).data.game.gold,100);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  const recovered=scenario.fallen?[]:[{hero:'Aldric',recovered:1},...(scenario.local?[{hero:'Lyra',recovered:1}]:[])];
  const reward=scenario.siege?{gold:20}:{fallen:!!scenario.fallen,recovered};
  assert.deepEqual(done.data.result.searchRecovery1061,{cardId:'SD087',choice:'refugees',...reward});
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const expectedHealth=scenario.siege||scenario.fallen?[13,4,6,0]:[14,scenario.local?5:4,6,0];
  const assertSettled=state=>{
   const {game}=state;
   assert.deepEqual(game.partyHeroes.map(hero=>statusRules.body(game,hero).hp),expectedHealth);
   assert.equal(game.gold,scenario.siege?120:100);
   assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(game.encDeck,before.game.encDeck);assert.deepEqual(game.encDiscard,before.game.encDiscard);
   assert.deepEqual(game.searchDeck,[]);
   assert.deepEqual(game.partySearchDiscard1058,[...(before.game.partySearchDiscard1058??[]),paid.data.result.pending.card]);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
   const ledger=game.goldLedger1067?.entries.filter(entry=>entry.cardId==='SD087')??[];
   assert.deepEqual(ledger.map(entry=>[entry.source,entry.delta,entry.balance]),scenario.siege?[['Search reward',20,120]]:[]);
  };
  assertSettled(read());assertSettled((await peer.canonical()).data);
  if(scenario.siege){
   actor.close();peer.close();await stop(child);await open();assertSettled((await peer.canonical()).data);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
   assertSettled(read());
  }
  t.diagnostic(JSON.stringify({site:scenario.site.id,quest:scenario.quest,event:scenario.event,reward,
   health:expectedHealth,actions:[3,2],searches:1,searchDiscard:['SD087'],unchangedEncounterDeck:true,duplicateIgnored:true,
   ...(scenario.siege?{wrongOwnerRejected:true,wrongTokenRejected:true,rollback:true,rejoined:true}: {})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const earlierTravelSearches=[...suppressedTravelSearches.filter(row=>row.control),
 {id:'SD064',control:{quest:'Q003',event:'WE001',encounter:'EN030',modifier:0,fixed:1,gold:0}},
 {id:'SD065',control:{quest:'Q003',event:'WE001',encounter:'EN030',modifier:0,fixed:1,gold:0}},
 {id:'SD068',control:{quest:'Q009',event:'WE003',site:caveSearchSite,encounter:'EN012',modifier:0,fixed:1,guarded:true}},
 {id:'SD068',control:{quest:'Q003',event:'WE001',encounter:'EN030',modifier:0,fixed:1,guarded:false}},
 {id:'SD062',control:{quest:'Q003',event:'WE001',encounter:'EN002',modifier:0,ambush:{modifier:1}}},
 {id:'SD062',lantern:true,control:{quest:'Q003',event:'WE001',encounter:'EN030',modifier:0}},
];
for(const expected of earlierTravelSearches)test(
 `${expected.id} paid Search still draws ${expected.control.encounter} at its printed Severity outside WE004${expected.lantern?' with Lantern':''}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-control-')),port=await freePort(),g=fixture();
 const room='SEARCH-CONTROL',file=path.join(dir,room+'.json');
 let child,actor;
 try{
  const {quest,event,site,encounter,modifier,fixed,gold,heroCards,ambush,setup,guarded,beastRoster}=expected.control;
  configureTravelSearch(g,{...expected,site:site??expected.site},quest,event);
  const catalogue=regionalEncounterCards.catalog(g);
  g.encDeck=[catalogue.find(card=>card.id===encounter),catalogue.find(card=>card.id==='EN028')];
  if(fixed)g.encDeck[0].fixedSeverity=fixed;
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[expected.id]});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,expected.id);
  assert.equal(draw.data.turn.actions.Aldric,2);
  const resolved=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const searchResult=resolved.data.result;
  if(expected.id==='SD062')assert.equal(searchResult.ambushSearch1061,true);
  else if(expected.id==='SD072')assert.equal(searchResult.goblinWarPartySearch1061,true);
  else assert.equal(searchResult.directTravelSearch,expected.id);
  const {pending}=resolved.data.result;
  assert.equal(pending.card.id,encounter);
  assert.equal(pending.origin.searchSeverityMod,expected.id==='SD062'?undefined:modifier);
  assert.deepEqual(pending.ambush1061,ambush);
  assert.equal(pending.severityMode,fixed?'fixed':'rolled');
  assert.equal(pending.severity,Math.max(1,(fixed??pending.baseRoll+Number(event==='WE001'))+modifier)+(ambush?.modifier??0));
  const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  const game=read();
  assert.equal(game.tiles['0,0'].searchCount,1);
  assert.deepEqual(game.encDeck.map(card=>card.id),['EN028']);
  assert.equal(game.gold,expected.lootBeforeTravel?125:100);
  if(expected.lootBeforeTravel){
   assertSmugglerStashDiscard(game);
   assert.deepEqual(searchResult.searchGoldReward.loot,['LT001']);
   assert.deepEqual(game.inventory.Aldric,[stashLoot]);
   assert.deepEqual(game.lootDeck,['LT118']);
  }
  if(expected.damageBeforeTravel){
   assert.equal(game.hp,g.hp-1);
   assert.equal(game.lyra.hp,g.lyra.hp);
   assert.equal(statusRules.has(game,'Guarded'),true);
   assert.deepEqual(searchResult.searchStats1061,{name:'Goblin Trap',damage:[{hero:'Aldric',amount:1}],actions:0});
  }
  if(expected.id==='SD062')assert.deepEqual(game.lanternAmbush1061?.locations,ambush?['0,0']:undefined);
  if(heroCards){
   assert.deepEqual(game.heroHand.map(card=>card.uid),['we004-search-aldric-card']);
   assert.deepEqual(game.lyraHand.map(card=>card.uid),['we004-search-lyra-card']);
   assert.deepEqual([game.heroDeck,game.lyraDeck],[[],[]]);
  }
  if(gold!==undefined){
   const settle=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
   assert.equal(settle.type,'EXPLORATION_COMMAND_ACK',settle.data.reason);
   assert.equal(read().gold,100+gold);
   assert.deepEqual(read().encDiscard.map(card=>card.id),[encounter]);
   const exhausted=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[expected.id]});
   assert.equal(exhausted.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(exhausted.data.reason,/limit/i);
   assert.equal(read().actions,2);
  }
  if(guarded!==undefined){
   assert.deepEqual(searchResult.scatteredBones1061,guarded?['Aldric','Lyra']:undefined);
   assert.equal(statusRules.has(game,'Guarded'),guarded);
   assert.equal(statusRules.has(game.lyra,'Guarded'),guarded);
   assert.deepEqual(game.tiles['0,0'].enemies,[]);
   const settled=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
   assert.deepEqual(read().tiles['0,0'].enemies.map(unit=>unit.workbookId),beastRoster??[]);
  }
  let enemies;
  if(setup){
   actor.close();await stop(child);child=await start(dir,port);actor=await connect(port,room,'Aldric');
   await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
   const saved=(await actor.canonical()).data.explorationAuthority3305.pendingByHero.Aldric;
   assert.deepEqual(saved,pending);
   assert.deepEqual(read().tiles['0,0'].enemies,[]);
   const settle=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
   assert.equal(settle.type,'EXPLORATION_COMMAND_ACK',settle.data.reason);
   enemies=read().tiles['0,0'].enemies.map(unit=>unit.workbookId||unit.enemyId||unit.type);
   const roster=pending.severity<=4?['E004','E004']:pending.severity<=6?['E004','E004','E001']:['E011','E004','E004'];
   assert.deepEqual(enemies,roster);
  }
  if(expected.id==='SD014'){
   const settled=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
   const afterTravel=read();
   assertSmugglerStashDiscard(afterTravel);
   assert.equal(afterTravel.gold,125);
   assert.deepEqual(afterTravel.inventory.Aldric,[stashLoot]);
   assert.deepEqual(afterTravel.encDiscard.map(card=>card.id),[encounter]);
  }
  if(expected.id==='SD065')assert.equal(read().searchTravelGold1061,undefined);
  t.diagnostic(JSON.stringify({quest,event,site:game.tiles['0,0'].id,encounter,baseRoll:pending.baseRoll,fixed,
   modifier,severity:pending.severity,actionPayment:[3,2],searchCount:1,goldBeforeResolve:game.gold,
   hpBeforeEncounter:expected.damageBeforeTravel?game.hp:undefined,lootBeforeEncounter:expected.lootBeforeTravel?game.inventory.Aldric:undefined,
   goldAfterResolve:gold===undefined?undefined:read().gold,heroCardsBeforeResolve:heroCards?[game.heroHand[0].uid,game.lyraHand[0].uid]:undefined,
   ambush,enemiesAfterRejoin:enemies,guardBeforeSetup:guarded,
   searchDiscard:expected.id==='SD014'?read().partySearchDiscard1058.map(card=>card.uid):undefined}));
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const id of ['SD014','SD050'])test(`${id} settles its pre-draw effect when no eligible Travel stock remains`,async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-predraw-stock-')),port=await freePort(),g=fixture();
 const room='PREDRAW-STOCK',file=path.join(dir,room+'.json'),expected=suppressedTravelSearches.find(row=>row.id===id);
 let child,actor;
 try{
  const {quest,event,site}=expected.control;
  configureTravelSearch(g,{...expected,site:site??expected.site},quest,event);
  g.encDeck=[regionalEncounterCards.catalog(g).find(card=>card.id==='EN015')];g.encDiscard=[];
  if(id==='SD014')g.lootDeck=['LT118'];
  else g.equipped.Aldric.Armor='EQ083';
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[id]});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,id);
  assert.equal(draw.data.turn.actions.Aldric,2);
  const result=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
  assert.equal(result.data.result.travelUnavailable,true);
  assert.equal(result.data.result.pending,undefined);
  const after=JSON.parse(fs.readFileSync(file,'utf8')).state;
  assert.equal(after.game.tiles['0,0'].searchCount,1);assert.equal(after.game.actions,2);
  assert.deepEqual(after.game.encDeck.map(card=>card.id),['EN015']);
  assert.deepEqual(after.game.encDiscard,[]);
  assert.equal(after.explorationAuthority3305.pendingByHero.Aldric,undefined);
  if(id==='SD014'){
   assertSmugglerStashDiscard(after.game);
   assert.equal(after.game.gold,125);
   assert.deepEqual(after.game.lootDeck,['LT118']);
   assert.deepEqual(after.game.inventory.Aldric,[]);
   assert.deepEqual(result.data.result.searchGoldReward.loot,[null]);
  }else{
   assert.equal(after.game.hp,g.hp);
   assert.equal(statusRules.armorDefenseReady1061(after.game,'Aldric','EQ083'),false);
   assert.equal(result.data.result.searchStats1061.damage[0].amount,0);
  }
  t.diagnostic(JSON.stringify({site:after.game.tiles['0,0'].id,gold:after.game.gold,health:after.game.hp,
   retainedTravel:after.game.encDeck[0].id,availableLoot:after.game.lootDeck,damage:result.data.result.searchStats1061?.damage[0].amount,
   searchDiscard:id==='SD014'?after.game.partySearchDiscard1058.map(card=>card.uid):undefined}));
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const scenario of [{quest:'Q004',event:'WE002'},{quest:'Q010',event:'WE004'}]){
 test(`SD050 ${scenario.quest} queues authenticated all-Hero Defeat ahead of its Travel follow-up`,async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-sd050-defeat-')),port=await freePort(),g=fixture();
  const room='TRAP-DEFEAT',file=path.join(dir,room+'.json');
  const expected=suppressedTravelSearches.find(row=>row.id==='SD050');
  let child,actor;
  try{
   configureTravelSearch(g,expected,scenario.quest,scenario.event);
   g.partyHeroes=['Aldric'];g.hp=1;g.actions=1;
   const cards=regionalEncounterCards.catalog(g);
   g.encDeck=[cards.find(card=>card.id==='EN030')];
   g.encDiscard=[cards.find(card=>card.id==='EN004')];
   g.searchNextEncounterMod=2;
   fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
   child=await start(dir,port);actor=await connect(port,room,'Aldric');
   await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
   const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD050']});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.result.pending.card.id,'SD050');
   assert.equal(draw.data.turn.actions.Aldric,0);
   const settled=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'LETHAL-TRAP'});
   fs.mkdirSync(file+'.tmp');
   try{
    const blocked=await settled();
    assert.equal(blocked.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(blocked.data.reason,/could not be saved/i);
    const retained=JSON.parse(fs.readFileSync(file,'utf8')).state;
    assert.equal(retained.game.hp,1);
    assert.equal(retained.game.goblinTrapQuestDefeat1061,undefined);
    assert.equal(retained.explorationAuthority3305.pendingByHero.Aldric.card.id,'SD050');
   }finally{fs.rmdirSync(file+'.tmp')}
   const result=await settled();
   assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
   const after=JSON.parse(fs.readFileSync(file,'utf8')).state;
   t.diagnostic(JSON.stringify({quest:scenario.quest,health:after.game.hp,heroFate:after.game.campaign.heroFates.Aldric,
    searchCount:after.game.tiles['0,0'].searchCount,pending:result.data.result.pending?.card?.id,
    encDeck:after.game.encDeck.map(card=>card.id),encDiscard:after.game.encDiscard.map(card=>card.id),
    outcome:after.game.campaign.lastQuestOutcome,round:after.game.round,phase:after.game.phase}));
   assert.equal(after.game.hp,0);
   assert.equal(after.game.campaign.heroFates.Aldric?.status,'Lost');
   assert.equal(after.game.tiles['0,0'].searchCount,1);
   assert.equal(result.data.result.pending,undefined);
   assert.equal(after.explorationAuthority3305.pendingByHero.Aldric,undefined);
   assert.deepEqual(after.game.encDeck.map(card=>card.id),['EN030']);
   assert.deepEqual(after.game.encDiscard.map(card=>card.id),['EN004']);
   assert.equal(after.game.searchNextEncounterMod,2);
   assert.deepEqual(after.game.goblinTrapQuestDefeat1061,{quest:scenario.quest,round:1});
   assert.deepEqual(result.data.result.goblinTrapQuestDefeat1061,after.game.goblinTrapQuestDefeat1061);
   const job=await actor.wait(0,message=>message.type==='ROUND_RESOLVE');
   assert.equal(job.data.reason,'goblin-trap-quest-defeat');
   const at=actor.send('ROUND_RESOLVE_RESULT',{token:job.data.token,phaseTxnId:job.data.phaseTxnId,
    beforeDigest:job.data.beforeDigest,fromRound:1,state:after});
   const bad=await actor.wait(at,message=>message.type==='ROUND_RESOLVE_REJECTED');
   assert.match(bad.data.reason,/before any further Travel draw/i);
   const credential=actor.messages.find(message=>message.type==='REJOIN_CREDENTIAL').data.rejoinToken;
   actor.close();await stop(child);
   child=await start(dir,port);actor=await connect(port,room,'Aldric');
   const rejoined=actor.send('JOIN',{rejoinToken:credential});
   const retry=await actor.wait(rejoined,message=>message.type==='ROUND_RESOLVE');
   assert.equal(retry.data.reason,'goblin-trap-quest-defeat');
   assert.notEqual(retry.data.token,job.data.token);
   const restarted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   assert.equal(restarted.hp,0);
   assert.deepEqual(restarted.goblinTrapQuestDefeat1061,after.game.goblinTrapQuestDefeat1061);
   assert.deepEqual(restarted.encDeck.map(card=>card.id),['EN030']);
   if(scenario.quest==='Q010'){
    const rules=require('../public/quest-transition-rules-33626.js');
    const state=JSON.parse(fs.readFileSync(file,'utf8')).state;
    const proposed=structuredClone(state);
    const legacy=proposed.game.campaign;
    legacy.lastQuestOutcome={quest:'Q010',outcome:'Failed',day:1};
    legacy.history=[{event:'WE004',...legacy.lastQuestOutcome}];legacy.downtime=true;
    const submit=(snapshot)=>{
     const at=actor.send('ROUND_RESOLVE_RESULT',{token:retry.data.token,phaseTxnId:retry.data.phaseTxnId,
      beforeDigest:retry.data.beforeDigest,fromRound:1,state:snapshot});
     return actor.wait(at,message=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(message.type));
    };
    const rejected=await submit(proposed);
    assert.equal(rejected.type,'ROUND_RESOLVE_REJECTED');
    assert.match(rejected.data.reason,/room confirms Goblin Uprising Defeat/);
    assert.equal(rules.finishGoblinUprisingDefeat(state.game),true);
    const settled=await submit(state);
    assert.equal(settled.type,'ROUND_RESOLVE_ACK',settled.data.reason);
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    assert.equal(saved.campaign.campaignEnded,true);
    assert.deepEqual(saved.campaign.lastQuestOutcome,{quest:'Q010',outcome:'Failed',day:1,goblinUprisingDefeat1061:true});
    assert.equal(saved.campaign.day,1);
    assert.equal(saved.campaign.history.length,1);
    assert.equal(saved.campaign.questStatus.Q010,'Failed');
    assert.equal(saved.campaign.effects?.includes('Stonebrook Falls')??false,false);
    assert.deepEqual(saved.encDeck.map(card=>card.id),['EN030']);
    assert.equal(saved.goblinTrapQuestDefeat1061,undefined);
    assert.equal((await submit(state)).type,'ROUND_RESOLVE_REJECTED');
    t.diagnostic(JSON.stringify({campaign:saved.campaign.lastQuestOutcome,campaignEnded:saved.campaign.campaignEnded,
     travel:saved.encDeck.map(card=>card.id),rewardStock:saved.lootDeck}));
   }
  }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
 });
}

const beastTerritoryEarlierCases=[
 {title:'uses an initial printed Beast directly',stock:['EN013','EN030','EN004'],expected:'EN013',remaining:['EN030','EN004']},
 {title:'bottoms initial printed Combat and draws the next printed Beast',stock:['EN025','EN004','EN030'],expected:'EN004',remaining:['EN030','EN025']},
 {title:'resolves a single non-Beast replacement normally',stock:['EN025','EN030','EN004'],expected:'EN030',
  expectedType:'Respite',remaining:['EN004','EN025'],rolled:true},
];
for(const scenario of beastTerritoryEarlierCases)test(`SD073 earlier paid Search ${scenario.title}`,async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-sd073-earlier-')),port=await freePort(),g=fixture();
 const room='BEAST-TERRITORY-EARLIER',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const stored=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function join(hero){
  const socket=await connect(port,room,hero);
  await socket.wait(socket.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  return socket;
 }
 try{
  configureTravelSearch(g,{id:'SD073',site:lookoutSearchSite},'Q004','WE002');
  const catalogue=regionalEncounterCards.catalog(g);
  g.encDeck=scenario.stock.map(id=>({...catalogue.find(card=>card.id===id),uid:`beast-territory-${id}`,
   ...(!scenario.rolled||id!==scenario.expected?{fixedSeverity:1}:{})}));
  g.encDiscard=[catalogue.find(card=>card.id==='EN012')];g.searchNextEncounterMod=2;
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await join('Aldric');peer=await join('Lyra');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const search=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD073']});
  assert.equal(search.data.result.pending.card.id,'SD073');
  assert.equal(search.data.turn.actions.Aldric,2);
  const reserved=stored(),resolve=()=>actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'resolve-beast-territory'});
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE')).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const refused=await resolve();
   assert.equal(refused.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(refused.data.reason,/could not be saved/i);
   assert.deepEqual(stored(),reserved);
   const afterRefusal=(await peer.canonical()).data;
   assert.deepEqual(afterRefusal.game.encDeck,reserved.game.encDeck);
   assert.equal(afterRefusal.explorationAuthority3305.pendingByHero.Aldric.card.id,'SD073');
  }finally{fs.rmdirSync(file+'.tmp')}
  const resolved=await resolve();
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  assert.equal(resolved.data.result.directTravelSearch,'SD073');
  const pending=resolved.data.result.pending,saved=stored();
  const check=state=>{
   assert.deepEqual(state.explorationAuthority3305.pendingByHero.Aldric,pending);
   assert.equal(state.explorationAuthority3305.pendingByHero.Lyra,undefined);
   assert.equal(state.game.searchNextEncounterMod,scenario.rolled?0:2);
   assert.equal(state.game.tiles['0,0'].searchCount,1);
   assert.equal(state.game.actions,2);
   assert.deepEqual(state.game.encDeck,scenario.remaining.map(id=>g.encDeck.find(card=>card.id===id)));
   assert.deepEqual(state.game.encDiscard,g.encDiscard);
   assert.deepEqual(state.game.lootDeck,g.lootDeck);
  };
  assert.equal(pending.card.id,scenario.expected);
  assert.equal(pending.card.type,scenario.expectedType??'Beast');
  assert.equal(pending.encounterSerial33621,1);
  assert.equal(pending.severityMode,scenario.rolled?'rolled':'fixed');
  if(scenario.rolled){
   assert.ok(Number.isInteger(pending.baseRoll)&&pending.baseRoll>=1&&pending.baseRoll<=6);
   assert.equal(pending.worldModifier,2);
   assert.equal(pending.severity,pending.baseRoll+2);
  }else{
   assert.equal(pending.severity,1);
   assert.equal(pending.baseRoll,null);
  }
  check(saved);check((await peer.canonical()).data);
  assert.equal((await resolve()).data.duplicate,true);
  actor.close();peer.close();await stop(child);
  child=await start(dir,port);actor=await join('Aldric');
  check((await actor.canonical()).data);
  t.diagnostic(JSON.stringify({quest:'Q004',event:'WE002',site:'L006',initialStock:scenario.stock,
   encounter:pending.card.id,type:pending.card.type,severity:pending.severity,serial:pending.encounterSerial33621,
   baseRoll:pending.baseRoll,remaining:saved.game.encDeck.map(card=>card.id),discard:saved.game.encDiscard.map(card=>card.id),
   modifier:saved.game.searchNextEncounterMod,searchCount:saved.game.tiles['0,0'].searchCount,actions:saved.game.actions,
   savedRollbackAndRetry:true,persistedAfterRestart:true}));
 }finally{actor?.close();peer?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const goblinCampfireCases=[
 {id:'EN003',label:'after the Scout Patrol choice',quest:'Q003',event:'WE001',site:regionalEncounterSites.FOREST,followUp:'EN028'},
 {id:'EN015',label:'after paying the Goblin toll',quest:'Q007',event:'WE003',site:caravanSearchSite},
 {id:'EN027',label:'does not pay for the separate mandatory Goblin child',quest:'Q007',event:'WE003',site:caravanSearchSite,followUp:'EN003'},
];
for(const scenario of goblinCampfireCases)test(`SD065 ${scenario.id} ${scenario.label}`,{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-campfire-search-')),port=await freePort(),g=fixture();
 const room='CAMPFIRE-SEARCH',file=path.join(dir,room+'.json');
 const W=require('../public/enemy-world-v1074.js'),scoutRules=require('../public/scout-patrol-1061.js');
 let child,actor,peer;
 const stored=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function join(hero){
  const socket=await connect(port,room,hero);
  await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  return socket;
 }
 async function defeat(enemy){
  const id=`campfire-attack-${enemy.roomEnemyId3301}`,enemyId=enemy.roomEnemyId3301;
  const paid=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const hit=await actor.rpc('COMBAT_COMMAND',null,{id,sourceHash1074:W.C.source.sha256,
   changes:[{enemyId,hpDelta:-enemy.hp,remove:true}],enemyEvents1074:[{enemyId,incoming:enemy.hp,afterDamage:enemy.hp,
    beforeState:enemy.enemyState1074||{},attack:{attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,
     melee:true,damageType:'Physical',eventId:id+'-hit'}}]});
  assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
 }
 async function resolveAfterRollback(command){
  const before=stored();
  fs.mkdirSync(file+'.tmp');
  try{
   const rollback=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
   assert.equal(rollback.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(rollback.data.reason,/could not be saved/i);
   assert.deepEqual(stored(),before);
   assert.equal((await peer.canonical()).data.game.gold,before.game.gold);
  }finally{fs.rmdirSync(file+'.tmp');}
  const answer=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(answer.type,'EXPLORATION_COMMAND_ACK',answer.data.reason);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
  return answer.data.result;
 }
 try{
  configureTravelSearch(g,{id:'SD065',site:scenario.site},scenario.quest,scenario.event);
  const cards=regionalEncounterCards.catalog(g);
  g.encDeck=[{...cards.find(card=>card.id===scenario.id),fixedSeverity:scenario.id==='EN027'?7:1}];
  if(scenario.followUp)g.encDeck.push(cards.find(card=>card.id===scenario.followUp));
  if(scenario.id==='EN027')g.equipmentDecks={Rare:['EQ024']};
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await join('Aldric');peer=await join('Lyra');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD065']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'SD065');assert.equal(draw.data.turn.actions.Aldric,2);
  const search=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(search.type,'EXPLORATION_COMMAND_ACK',search.data.reason);
  const pending=search.data.result.pending;
  assert.equal(pending.card.id,scenario.id);assert.equal(stored().game.gold,100);
  const serial=pending.encounterSerial33621;
  const root={id:'campfire-root',encounterSerial33621:serial};
  if(scenario.id==='EN015')root.encounterChoices1070={'pay-toll':'pay'};
  if(scenario.id==='EN027')root.encounterChoices1070={'wreck-equipment-hero':'Aldric'};
  const result=await resolveAfterRollback(root);
  if(scenario.id==='EN015'){
   assert.equal(result.tollPaid,5);
   const after=stored().game;
   assert.equal(after.gold,105);
   assert.deepEqual(after.tiles['0,0'].enemies,[]);
   assert.deepEqual(after.goldLedger1067.entries.slice(-2).map(row=>[row.cardId,row.delta,row.balance]),[['EN015',-5,95],['SD065',10,105]]);
   assert.equal(after.searchTravelGold1061.entries[serial].status,'awarded');
  }else if(scenario.id==='EN027'){
   const childPrompt=result.pending,through=stored().game;
   assert.equal(result.standaloneWagon,true);
   assert.equal(childPrompt.card.id,'EN003');assert.equal(childPrompt.severity,3);assert.equal(childPrompt.severityMode,'fixed');
   assert.deepEqual(through.encDiscard,[]);
   assert.equal(through.searchTravelGold1061.entries[serial].wagonWreck,true);
   assert.equal(through.searchTravelGold1061.entries[serial].searchId,null);
   assert.equal(through.inventory.Aldric.filter(row=>row.id==='EQ024').length,1);
   assert.deepEqual(through.equipmentDecks.Rare,[]);
   assert.equal(through.gold,100);
   actor.close();peer.close();await stop(child);child=await start(dir,port);actor=await join('Aldric');peer=await join('Lyra');
   assert.equal((await actor.canonical()).data.explorationAuthority3305.pendingByHero.Aldric.encounterSerial33621,childPrompt.encounterSerial33621);
   await resolveAfterRollback({id:'campfire-child',encounterSerial33621:childPrompt.encounterSerial33621});
   const enemies=stored().game.tiles['0,0'].enemies;
   assert.deepEqual(enemies.map(unit=>unit.workbookId),['E004','E004']);
   await defeat(enemies[0]);assert.equal(stored().game.gold,100);
   await defeat(enemies[1]);
   const after=stored().game;
   assert.equal(after.gold,110);
   assert.deepEqual(after.encDiscard.map(card=>card.id).sort(),['EN003','EN027']);
   assert.equal(after.searchTravelGold1061.entries[serial].status,'awarded');
   assert.ok(after.goldLedger1067.entries.every(row=>row.cardId!=='SD065'));
  }else{
   const setup=stored().game;
   assert.equal(setup.gold,100);assert.equal(setup.searchTravelGold1061.entries[serial].status,'combat');
   assert.deepEqual(setup.tiles['0,0'].enemies.map(unit=>unit.workbookId),['E004']);
   await defeat(setup.tiles['0,0'].enemies[0]);
   const afterDefeat=stored().game;
   assert.equal(afterDefeat.gold,110);
   assert.equal(afterDefeat.searchTravelGold1061.entries[serial].status,'combat');
   const offer=scoutRules.offer(afterDefeat,'Aldric');assert.ok(offer);
   const choice={id:'campfire-patrol-choice',receipt:offer.id,expected:offer.expected,choice:'keep'};
   const accepted=await actor.rpc('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',choice);
   assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',choice)).data.duplicate,true);
   assert.equal(stored().game.gold,120);
   assert.equal(stored().game.searchTravelGold1061.entries[serial].status,'awarded');
  }
  const final=stored().game;
  assert.equal(final.tiles['0,0'].searchCount,1);
  assert.equal((await peer.canonical()).data.game.gold,final.gold);
  t.diagnostic(JSON.stringify({root:scenario.id,quest:scenario.quest,event:scenario.event,site:scenario.site.id,
   finalGold:final.gold,discard:final.encDiscard.map(card=>card.id),rewards:final.goldLedger1067.entries.map(row=>[row.cardId,row.delta]),
   ...(scenario.id==='EN027'?{child:result.pending.card.id,fixedChild:result.pending.severity}:{}),
   ...(scenario.id==='EN015'?{paidToll:result.tollPaid}:{}),savedRollbackAndRetry:true}));
 }finally{actor?.close();peer?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('EN021 room preserves the physical card at Forest Waterfall and rolls separately at Underground River',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-flooded-crossing-terrain-')),port=await freePort(),clients=[];
 const sites=[
  {id:'L016',name:'Forest Waterfall',terrain:'Forest',traits:['Outdoor','Water'],keywords:['Waterfall','Mist']},
  {id:'L027',name:'Underground River',terrain:'Cave',traits:['Underground','Water'],keywords:['River','Slippery']},
 ];
 const card=regionalEncounterCards.catalog({}).find(row=>row.id==='EN021');
 for(const [i,tile] of sites.entries()){
  const g=fixture();
  g.tiles={'0,0':{...tile,visited:true,revealed:true,enemies:[]},
   '1,0':{...regionalEncounterSites.FOREST,visited:true,revealed:true,enemies:[]}};
  g.lyra.x=1;g.encDeck=[{...card,uid:'EN021-physical',fixedSeverity:3}];
  g.encDiscard=[];g.activeEncounter320=null;
  fs.writeFileSync(path.join(dir,`CROSSING-TERRAIN-${i}.json`),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 }
 let child;
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  for(const [i,tile] of sites.entries()){
   const room=`CROSSING-TERRAIN-${i}`,file=path.join(dir,room+'.json');
   const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');clients.push(actor,peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const turn=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
   const before=read();
   const drawn=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
   if(tile.id==='L016'){
    assert.equal(drawn.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(drawn.data.reason,/No eligible Travel Encounter/);
    assert.deepEqual(read(),before);
    assert.deepEqual((await peer.canonical()).data.game.encDeck.map(row=>row.uid),['EN021-physical']);
    continue;
   }
   assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
   const pending=drawn.data.result.pending;
   assert.equal(pending.card.uid,'EN021-physical');assert.equal(pending.severity,3);
   const settle={id:'resolve-flooded-crossing',encounterSerial33621:pending.encounterSerial33621};
   const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle);
   assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
   const rolls=resolved.data.result.messages.filter(line=>/ rolls /.test(line));
   assert.deepEqual(rolls.map(line=>line.match(/^(Aldric|Lyra) rolls [1-6]\.$/)?.[1]),['Aldric','Lyra']);
   const expectedDamage=rolls.map(line=>Number(line.endsWith(' 1.')));
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle)).data.duplicate,true);
   for(const g of [read(),(await peer.canonical()).data.game]){
    assert.deepEqual([before.hp-g.hp,before.lyra.hp-g.lyra.hp],expectedDamage);
    assert.deepEqual([g.actions,g.lyra.actions],[before.actions,before.lyra.actions]);
    assert.deepEqual(g.encDeck,[]);
    assert.deepEqual(g.encDiscard.map(row=>row.uid),['EN021-physical']);
   }
  }
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

const terrainReceiptCases=[
 {id:'EN030',quest:'Q003',event:'WE001',site:'FOREST',blocked:{id:'L079',name:'Forgotten Crypt',terrain:'Crypt',traits:['Underground','Crypt']},severity:7,heal:[2,2]},
 {id:'EN061',quest:'Q039',event:'WE013',site:'GROVE',blocked:regionalEncounterSites.VERDANT_HUB,severity:5},
 {id:'EN076',quest:'Q056',event:'WE019',site:'STORM',blocked:regionalEncounterSites.DOCK,severity:6,damage:[1,0],marker:'c56Gale'},
 {id:'EN076',quest:'Q050',event:'WE017',site:'COAST',severity:7,damage:[1,1],marker:'c56Gale'},
 {id:'EN091',quest:'Q062',event:'WE021',site:'DESERT',blocked:{id:'L215',name:'Tomb of Kings',terrain:'Ruins',traits:['Sunscar','Royal Tomb']},severity:7,damage:[1,0],marker:'c56Mirage'},
 {id:'EN104',quest:'Q063',event:'WE022',site:'SOLAR',blocked:regionalEncounterSites.GLASS,severity:7,damage:[1,1],marker:'c56Heat'},
];
for(const spec of terrainReceiptCases)test(`${spec.id} authenticated printed terrain and Severity ${spec.severity} receipt`,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-printed-terrain-')),port=await freePort(),clients=[];
 let child;
 try{
  const {id,quest,event,severity}=spec;
  const card=regionalEncounterCards.catalog({campaign:{currentQuest:quest}}).find(row=>row.id===id);
  assert.ok(card,id);
  const sites=[regionalEncounterSites[spec.site],...(spec.blocked?[spec.blocked]:[])];
  for(const [index,tile] of sites.entries()){
   const g=fixture();
   Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
   g.encDeck=[{...card,fixedSeverity:severity}];g.encDiscard=[];g.activeEncounter320=null;
   g.hp=8;g.lyra.hp=5;g.actions=3;g.lyra.actions=3;g.lyra.x=1;
   g.tiles={'0,0':{...tile,visited:true,revealed:true,edges:{E:1},enemies:[]},
    '1,0':{...regionalEncounterSites.FOREST,visited:true,revealed:true,edges:{W:1},enemies:[]}};
   fs.writeFileSync(path.join(dir,`TERRAIN-${index}.json`),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  child=await start(dir,port);
  for(const [index,tile] of sites.entries()){
   const room=`TERRAIN-${index}`,file=path.join(dir,room+'.json');
   const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');clients.push(actor,peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const turn=await actor.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
   const draw={id:'terrain-draw',source:'Travel',origin:{}};
   const before=read();
   if(index===0){
    fs.mkdirSync(file+'.tmp');
    try{
     const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',draw);
     assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED',tile.name);
     assert.match(failed.data.reason,/could not be saved/i);
     assert.deepEqual(read(),before);
    }finally{fs.rmdirSync(file+'.tmp');}
   }
   const drawn=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',draw);
   if(index>0){
    assert.equal(drawn.type,'EXPLORATION_COMMAND_REJECTED',tile.name);
    assert.match(drawn.data.reason,/No eligible Travel Encounter/);
    assert.deepEqual(read(),before);
    continue;
   }
   assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
   const pending=drawn.data.result.pending;
   assert.equal(pending.card.id,id);assert.equal(pending.severity,severity);
   assert.deepEqual(pending.origin,{x:0,y:0,hero:'Aldric'});
   assert.equal(read().encDeck.length,0);
   if(id==='EN061')continue;
   const settle={id:'terrain-settle',encounterSerial33621:pending.encounterSerial33621};
   const opened=read();
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle);
    assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(failed.data.reason,/could not be saved/i);
    assert.deepEqual(read(),opened);
   }finally{fs.rmdirSync(file+'.tmp');}
   const accepted=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle);
   assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle)).data.duplicate,true);
   const settled=read();
   assert.equal(settled.hp,before.hp+(spec.heal?.[0]??0)-(spec.damage?.[0]??0));
   assert.equal(settled.lyra.hp,before.lyra.hp+(spec.heal?.[1]??0)-(spec.damage?.[1]??0));
   assert.equal(settled.actions,before.actions);
   assert.deepEqual(settled.encDiscard.map(row=>row.id),[id]);
   if(spec.marker)assert.equal(settled.tiles['0,0'][spec.marker],true);
   if(id==='EN030')assert.equal(settled.searchNextEncounterMod,1);
   const shared=(await peer.canonical()).data.game;
   assert.equal(shared.hp,settled.hp);assert.equal(shared.lyra.hp,settled.lyra.hp);
   assert.deepEqual(shared.tiles['0,0'],settled.tiles['0,0']);
  }
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const printedTerrainDraws=[
 {id:'EN004',quest:'Q003',event:'WE001',eligible:[regionalEncounterSites.FOREST,
  {id:'L039',name:'Old Battlefield',terrain:'Plains',type:'Battlefield',traits:['Outdoor','Battlefield']}],blocked:caravanSearchSite},
 {id:'EN009',quest:'Q003',event:'WE001',eligible:[regionalEncounterSites.FOREST,
  {id:'L009',name:'Rocky Pass',terrain:'Hills',type:'Pass',traits:['Outdoor','Rocky']}],
  blocked:{id:'L039',name:'Old Battlefield',terrain:'Plains',type:'Battlefield',traits:['Outdoor','Battlefield']}},
 {id:'EN012',quest:'Q003',event:'WE001',eligible:[regionalEncounterSites.FOREST,
  {id:'L012',name:'Cave Entrance',terrain:'Cave',type:'Cave Entrance',traits:['Outdoor','Cave Entrance']}],
  blocked:{id:'L009',name:'Rocky Pass',terrain:'Hills',type:'Pass',traits:['Outdoor','Rocky']}},
 {id:'EN084',quest:'Q054',event:'WE018',eligible:[
  {id:'L181',name:'Ghost Anchorage',terrain:'Sea',type:'Ghost Anchorage',traits:['Storm Coast','Ghost Fleet']},
  {id:'L180',name:'Sea Caves',terrain:'Cave',type:'Sea Cave',traits:['Storm Coast','Sea Cave']}],
  blocked:regionalEncounterSites.COAST},
 {id:'EN094',quest:'Q061',event:'WE021',eligible:[
  {id:'L208',name:'Scorched Road',terrain:'Desert',type:'Road',traits:['Sunscar','Road']},
  {id:'L209',name:'Mirage Basin',terrain:'Desert',type:'Mirage Basin',traits:['Sunscar','Mirage']}],
  blocked:{id:'L206',name:'East Caravan Gate',terrain:'Urban',type:'Gate',traits:['Sunscar','Gate'],keywords:['Travel','Caravan']}},
 {id:'EN105',quest:'Q070',event:'WE024',eligible:[
  {id:'L226',name:'Eclipse Stair',terrain:'Ruins',type:'Eclipse Stair',traits:['Sunscar','Stair'],keywords:['Eclipse','Route']},
  {id:'L221',name:'Solar Observatory',terrain:'Ruins',type:'Observatory',traits:['Sunscar','Observatory'],keywords:['Solar','Arcane']}],
  blocked:{id:'L206',name:'East Caravan Gate',terrain:'Urban',type:'Gate',traits:['Sunscar','Gate']},
  finale:{id:'L234',name:'Fallen Sun Core',terrain:'Solar',type:'Final Core',traits:['Sunscar','Fallen Sun']}},
];
for(const {id,quest,event,eligible,blocked,finale} of printedTerrainDraws)test(`${id} authenticated ordinary Travel selects only printed terrain without moving an ineligible copy`,{timeout:20000},async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-printed-terrain-'));
 const port=await freePort(),sockets=[];
 const locations=[...eligible,blocked,...(finale?[finale]:[])];
 let server;
 try{
  const card=regionalEncounterCards.catalog({campaign:{currentQuest:quest}}).find(entry=>entry.id===id);
  assert.ok(card,id);
  for(const [index,tile] of locations.entries()){
   const game=fixture();
   Object.assign(game.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
   Object.assign(game,{actions:3,encDeck:[{...card,uid:id+'-terrain-copy',fixedSeverity:1}],encDiscard:[],activeEncounter320:null});
   game.lyra.actions=3;
   game.tiles={'0,0':{...tile,visited:true,revealed:true,edges:{},enemies:[]}};
   fs.writeFileSync(path.join(directory,`TERRAIN-${index}.json`),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  server=await start(directory,port,{confirmListeningChild:true});
  for(const [index,tile] of locations.entries()){
   const room=`TERRAIN-${index}`,file=path.join(directory,room+'.json');
   const readGame=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');
   sockets.push(actor,peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const claimed=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
   const before=readGame();
   const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'terrain-draw',source:'Travel',origin:{x:0,y:0}});
   if(index<eligible.length){
    assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
    assert.equal(draw.data.result.pending.card.id,id);
    assert.equal(draw.data.result.pending.card.uid,id+'-terrain-copy');
    assert.equal(draw.data.result.pending.severity,1);
    assert.deepEqual(readGame().encDeck,[]);
    assert.deepEqual(readGame().encDiscard,[]);
    assert.equal(readGame().actions,before.actions);
   }else{
    assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED',tile.name);
    assert.match(draw.data.reason,tile===finale?/finale Location/i:/No eligible Travel Encounter/i);
    assert.deepEqual(readGame(),before);
    assert.deepEqual((await peer.canonical()).data.game.encDeck,before.encDeck);
   }
  }
 }finally{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(directory,{recursive:true,force:true});}
});

const wardenPatrolOutcomes=[
 {name:'1–2 inspects the exact top two Location cards in order',severity:1,inspect:2},
 {name:'3–4 inspects the exact top three Location cards without a Gold payment',severity:3,inspect:3,choices:{warden:'inspect'}},
 {name:'3–4 may take exactly 20 Gold without inspecting',severity:4,gold:20,choices:{warden:'gold'}},
 {name:'5–6 removes only the selected Mirage',severity:5,removed:1,
  choices:{'warden-mirage':'marker','marker-Mirage':'1,0|c56Mirage'}},
 {name:'5–6 may take exactly 35 Gold while retaining both Mirages',severity:6,gold:35,choices:{'warden-mirage':'gold'}},
 {name:'7+ removes one Mirage and lets only the selected Hero choose their physical discard',severity:7,removed:2,cycle:true,
  choices:{'marker-Mirage':'2,0|c56Mirage','warden-hero':'Lyra'}},
 {name:'Hostile Wardens resolve without inspecting, rewards, or Hero-card movement',severity:7,hostile:true},
 {name:'failed 7+ writes retain the recipient’s private choice for rejoin, exact retry and replay',severity:7,removed:2,cycle:true,failedSave:true,
  choices:{'marker-Mirage':'2,0|c56Mirage','warden-hero':'Lyra'}},
];
test('EN094 authenticated Warden Patrol settles printed inspection, reward, cycling and faction outcomes',{timeout:30000},async t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-warden-outcomes-'));
 const port=await freePort(),sockets=[];
 let server;
 const locations=[['L207','Salt Dunes'],['L211','Ember Wells'],['L213','Glass Desert'],['L217','Sandstorm Pass']]
  .map(([id,name])=>({id,name,terrain:'Desert'}));
 const handCard={id:'H002-001',uid:'warden-held',name:'Quick Strike'};
 const deckCards=[{id:'H002-002',uid:'warden-draw-one',name:'Backstab'},
  {id:'H002-003',uid:'warden-draw-two',name:'Expose Weakness'},{id:'H002-004',uid:'warden-deck-tail',name:'Twin Blades'}];
 try{
  const quest='Q061',event='WE021',card=regionalEncounterCards.catalog({campaign:{currentQuest:quest}}).find(entry=>entry.id==='EN094');
  assert.ok(card,'EN094');
  for(const [index,spec] of wardenPatrolOutcomes.entries()){
   const game=fixture();
   Object.assign(game.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'},
    factionReputation3342:{duneWardens:spec.hostile?-3:0}});
   Object.assign(game,{actions:3,pool:locations,encDeck:[{...card,uid:'warden-physical-card',fixedSeverity:spec.severity}],
    encDiscard:[],activeEncounter320:null,lyraHand:[handCard],lyraDeck:deckCards});
   game.lyra.actions=3;
   game.tiles={'0,0':{id:'L208',name:'Scorched Road',terrain:'Desert',type:'Road',visited:true,revealed:true,edges:{E:1},enemies:[]},
    '1,0':{id:'L209',name:'Mirage Basin',terrain:'Desert',c56Mirage:true,visited:true,revealed:true,edges:{W:1,E:1},enemies:[]},
    '2,0':{id:'L214',name:'Whispering Dunes',terrain:'Desert',c56Mirage:true,visited:true,revealed:true,edges:{W:1},enemies:[]}};
   fs.writeFileSync(path.join(directory,`WARDEN-${index}.json`),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  server=await start(directory,port,{confirmListeningChild:true});
  for(const [index,spec] of wardenPatrolOutcomes.entries())await t.test(spec.name,async()=>{
   const room=`WARDEN-${index}`,file=path.join(directory,room+'.json');
   const readGame=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   let actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');sockets.push(actor,peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const claimed=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
   const drawCommand={id:'warden-draw',source:'Travel',origin:{x:0,y:0}};
   if(spec.failedSave){
    const undrawn=readGame();
    fs.mkdirSync(file+'.tmp');
    try{
     const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',drawCommand);
     assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED',failed.data.reason);
     assert.match(failed.data.reason,/could not be saved/i);
     assert.deepEqual(readGame(),undrawn);
     assert.deepEqual((await peer.canonical()).data.game,undrawn);
    }finally{fs.rmdirSync(file+'.tmp');}
   }
   const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',drawCommand);
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const pending=draw.data.result.pending;
   assert.equal(pending.card.uid,'warden-physical-card');
   const before=readGame();
   const settle={id:'warden-settle',encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:spec.choices||{}};
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle)).type,'EXPLORATION_COMMAND_REJECTED');
   if(spec.choices){
    const missing=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...settle,id:'warden-no-choice',encounterChoices1070:{}});
    assert.equal(missing.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(missing.data.reason,/Choose /);
    assert.deepEqual(readGame(),before);
   }
   if(spec.failedSave){
    fs.mkdirSync(file+'.tmp');
    try{
     const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle);
     assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED',failed.data.reason);
     assert.match(failed.data.reason,/could not be saved/i);
     assert.deepEqual(readGame(),before);
     assert.deepEqual((await peer.canonical()).data.game,before);
    }finally{fs.rmdirSync(file+'.tmp');}
   }
   if(spec.cycle){
    const forged=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...settle,id:'warden-actor-forged-discard',
     encounterChoices1070:{...spec.choices,'warden-discard':'1:warden-draw-one'}});
    assert.equal(forged.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(forged.data.reason,/Only the chosen Hero/);
    assert.deepEqual(readGame(),before);
   }
   let done=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle);
   assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle)).data.duplicate,true);
   if(spec.cycle){
    const key=regionalEncounterEffects.wardenPatrolPrivateKey;
    const offerFor=async socket=>{
     const at=socket.send('REQUEST_EXPLORATION_STATE',{});
     return (await socket.wait(at,packet=>packet.type==='EXPLORATION_STATE')).data.pendingByHero.Aldric?.wardenPatrol1061;
    };
    assert.equal(done.data.result.wardenPatrolWaiting1061,true);
    assert.equal(done.data.exploration.pendingByHero.Aldric.wardenPatrol1061[key],undefined);
    const owner=await offerFor(peer),pendingGame=readGame();
    assert.equal(owner.recipient,'Lyra');
    assert.deepEqual(owner[key].options.map(option=>option.value),['0:warden-held','1:warden-draw-one','2:warden-draw-two']);
    assert.equal((await offerFor(actor))[key],undefined);
    assert.deepEqual(pendingGame.lyraHand,before.lyraHand);
    assert.deepEqual(pendingGame.lyraDeck,before.lyraDeck);
    assert.deepEqual(pendingGame.encDiscard,before.encDiscard);
    assert.equal(pendingGame.tiles['2,0'].c56Mirage,true);
    const choose={id:'warden-recipient-discard',encounterSerial33621:pending.encounterSerial33621,
     wardenPatrolReply1061:{actor:'Aldric',token:owner[key].token,discard:'1:warden-draw-one'}};
    const other=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',choose);
    assert.equal(other.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(other.data.reason,/Only the chosen Hero/);
    const stale={...choose,id:'warden-invalid-discard',wardenPatrolReply1061:{...choose.wardenPatrolReply1061,discard:'2:warden-deck-tail'}};
    assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',stale)).type,'EXPLORATION_COMMAND_REJECTED');
    if(spec.failedSave){
     fs.mkdirSync(file+'.tmp');
     try{
      const failed=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',choose);
      assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED',failed.data.reason);
      assert.match(failed.data.reason,/could not be saved/i);
      assert.deepEqual(readGame(),pendingGame);
      assert.deepEqual((await offerFor(peer))[key],owner[key]);
     }finally{fs.rmdirSync(file+'.tmp');}
     for(const socket of [actor,peer])socket.close();
     await stop(server);
     server=await start(directory,port,{confirmListeningChild:true});
     actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');sockets.push(actor,peer);
     for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
     assert.deepEqual((await offerFor(peer))[key],owner[key]);
     assert.equal((await offerFor(actor))[key],undefined);
    }
    done=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',choose);
    assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
    assert.equal(await offerFor(peer),undefined);
    assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',choose)).data.duplicate,true);
    const conflict={...choose,wardenPatrolReply1061:{...choose.wardenPatrolReply1061,discard:'0:warden-held'}};
    assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',conflict)).type,'EXPLORATION_COMMAND_REJECTED');
   }
   const inspected=done.data.result.messages.filter(message=>message.startsWith('Top Locations:'));
   assert.deepEqual(inspected,spec.inspect?[`Top Locations: ${locations.slice(0,spec.inspect).map(tile=>tile.name).join(' / ')}`]:[]);
   if(spec.hostile)assert.ok(done.data.result.messages.some(message=>/Wardens are Hostile: no effect/.test(message)));
   for(const after of [readGame(),(await peer.canonical()).data.game]){
    assert.equal(after.gold,before.gold+(spec.gold||0));
    assert.deepEqual(after.pool,before.pool);
    assert.deepEqual(after.encDeck,[]);
    assert.deepEqual(after.encDiscard.map(entry=>entry.uid),['warden-physical-card']);
    assert.deepEqual([after.actions,after.lyra.actions,after.hp,after.lyra.hp],[before.actions,before.lyra.actions,before.hp,before.lyra.hp]);
    assert.deepEqual([1,2].map(key=>Boolean(after.tiles[key+',0'].c56Mirage)),[1,2].map(key=>key!==spec.removed));
    assert.deepEqual(after.heroHand,before.heroHand);
    assert.deepEqual(after.lyraHand.map(card=>card.uid),spec.cycle?['warden-held','warden-draw-two']:['warden-held']);
    assert.deepEqual(after.lyraDeck.map(card=>card.uid),spec.cycle?['warden-deck-tail']:deckCards.map(card=>card.uid));
    assert.deepEqual(after.lyraDiscard.map(card=>card.uid),spec.cycle?['warden-draw-one']:[]);
   }
  });
  const retryRoom=`WARDEN-${wardenPatrolOutcomes.length-1}`;
  const persisted=JSON.parse(fs.readFileSync(path.join(directory,retryRoom+'.json'),'utf8')).state.game;
  for(const socket of sockets)socket.close();
  await stop(server);
  server=await start(directory,port,{confirmListeningChild:true});
  const rejoined=await connect(port,retryRoom,'Aldric');sockets.push(rejoined);
  await rejoined.wait(rejoined.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  const restored=(await rejoined.canonical()).data.game;
  for(const field of ['pool','encDeck','encDiscard','lyraHand','lyraDeck','lyraDiscard','gold','actions','tiles']){
   assert.deepEqual(restored[field],persisted[field],field);
  }
 }finally{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(directory,{recursive:true,force:true});}
});

const crownWhispersSite={id:'L226',name:'Eclipse Stair',terrain:'Ruins',keywords:['Eclipse','Route']};
test('EN105 authentic World Event 024 leaves the physical Crown Whispers undrawn at all three finale Locations',{timeout:16000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-crown-whispers-finale-')),port=await freePort(),clients=[];
 const finaleLocations=[['L233','Crown Chamber','Ruins'],['L234','Fallen Sun Core','Solar'],['L235','Zenith Throne','Solar']];
 let host;
 try{
  const card=regionalEncounterCards.catalog({campaign:{currentQuest:'Q070'}}).find(row=>row.id==='EN105');
  assert.ok(card);
  for(const [id,name,terrain] of finaleLocations){
   const game=fixture();
   Object.assign(game.campaign,{currentQuest:'Q070',activeEvent:'WE024',questStatus:{Q070:'Available'}});
   Object.assign(game,{actions:3,activeEncounter320:null,encDeck:[{...card,uid:'crown-whispers-copy'}],encDiscard:[]});
   game.tiles={'0,0':{id,name,terrain,edges:{},enemies:[],visited:true,revealed:true}};
   fs.writeFileSync(path.join(dir,id+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  host=await start(dir,port,{confirmListeningChild:true});
  for(const [id] of finaleLocations){
   const actor=await connect(port,id,'Aldric');clients.push(actor);
   await actor.wait(actor.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const discarded=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
   assert.equal(discarded.type,'EXPLORATION_COMMAND_REJECTED',id);
   assert.match(discarded.data.reason,/finale Location has no random Travel Encounter/i);
   const game=(await actor.canonical()).data.game;
   assert.deepEqual(game.encDeck.map(row=>row.uid),['crown-whispers-copy']);
   assert.deepEqual(game.encDiscard,[]);
   assert.equal(game.actions,3);
  }
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

const privateOmenCases=[
 {id:'EN050',name:'Heartbeat in the Stone',quest:'Q027',event:'WE009',bands:[3],
  site:{id:'L095',name:'Outer Mine',terrain:'Mine',traits:['Ironspine','Mine','Industrial']}},
 {id:'EN105',name:'Crown Whispers',quest:'Q070',event:'WE024',site:crownWhispersSite,bands:[5]},
 {id:'EN060',name:'The Mountain Warns',quest:'Q030',event:'WE010',bands:[3,5],
  site:{id:'L107',name:'Forge-Shrine',terrain:'Ancient',traits:['Ironspine','Forge','Shrine']}},
 {id:'EN075',name:'The Bloom Speaks',quest:'Q043',event:'WE015',bands:[3,5],
  site:{id:'L148',name:'Walking Roots',terrain:'Ancient Forest',traits:['Verdant Reach','Roots','Hazard']}},
];
for(const {id,name,quest,event,site,bands} of privateOmenCases)for(const severity of bands)test(
 `${id} authentic Severity ${severity} keeps each Hero’s ${name} discard under its own authority`,{timeout:22000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-crown-whispers-owner-')),port=await freePort(),clients=[];
 const room='CROWN-WHISPERS',file=path.join(dir,room+'.json');
 let host;
 try{
  const game=fixture();
  Object.assign(game.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
  const card=regionalEncounterCards.catalog(game).find(row=>row.id===id);
  assert.ok(card);
  Object.assign(game,{actions:3,activeEncounter320:null,encDeck:[{...card,uid:'crown-whispers-copy',fixedSeverity:severity}],encDiscard:[],
   heroHand:[{id:'H001-001',uid:'crown-held-aldric',name:'Shield Bash'}],conditions:['Inspired']});
  game.lyraHand=[{id:'H002-001',uid:'crown-held-lyra',name:'Quick Strike'}];
  game.lyra.conditions=['Inspired'];
  game.partyHeroes.push('Seraphine');
  game.seraphine={x:0,y:0,hp:11,maxHp:11,actions:3,conditions:['Inspired']};
  game.seraphineHand=[{id:'H006-001',uid:'crown-held-seraphine',name:'Blessed Strike'}];
  game.seraphineDeck=[];game.seraphineDiscard=[];
  game.inventory.Seraphine=[];game.equipped.Seraphine={Accessory:[]};
  game.tiles={'0,0':{...site,edges:{},enemies:[],visited:true,revealed:true}};
  fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  host=await start(dir,port,{confirmListeningChild:true});
  let actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra'),third=await connect(port,room,'Seraphine');
  clients.push(actor,peer,third);
  for(const client of clients)await client.wait(client.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending,before=(await peer.canonical()).data.game;
  assert.equal(pending.card.uid,'crown-whispers-copy');
  const forged=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id:'crown-other-hero-discard',
   encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:{'omen-Aldric':'alternative','omen-Lyra':'0:crown-held-lyra'}});
  assert.equal(forged.type,'EXPLORATION_COMMAND_REJECTED',forged.data.reason);
  assert.equal(forged.data.reason,`Each Hero must make their own ${name} choice.`);
  const after=(await peer.canonical()).data.game;
  assert.deepEqual(after.heroHand,before.heroHand);
  assert.deepEqual(after.lyraHand,before.lyraHand);
  assert.deepEqual(after.encDiscard,before.encDiscard);
  const resolve={id:'crown-actor-chooses',encounterSerial33621:pending.encounterSerial33621,
   encounterChoices1070:{'omen-Aldric':'0:crown-held-aldric'}};
  const opened=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
  assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
  assert.equal(opened.data.result.crownWhispersWaiting1061,true);
  const choicesFor=async socket=>{
   const at=socket.send('REQUEST_EXPLORATION_STATE',{});
   return (await socket.wait(at,message=>message.type==='EXPLORATION_STATE')).data.pendingByHero.Aldric?.crownWhispers1061?.recipients;
  };
  const privateKey=regionalEncounterEffects.crownWhispersPrivateKey;
  const actorProjection=opened.data.exploration.pendingByHero.Aldric.crownWhispers1061;
  assert.ok(actorProjection.recipients.every(row=>row[privateKey]===undefined));
  assert.doesNotMatch(JSON.stringify(actorProjection),/crown-held-aldric|Shield Bash/);
  const lyraOffer=await choicesFor(peer),seraphineOffer=await choicesFor(third);
  assert.deepEqual(lyraOffer.find(row=>row.hero==='Lyra')[privateKey].options.map(option=>option.value),['0:crown-held-lyra','alternative']);
  assert.deepEqual(seraphineOffer.find(row=>row.hero==='Seraphine')[privateKey].options.map(option=>option.value),['0:crown-held-seraphine','alternative']);
  assert.equal(lyraOffer.find(row=>row.hero==='Seraphine')[privateKey],undefined);
  assert.equal(seraphineOffer.find(row=>row.hero==='Lyra')[privateKey],undefined);
  const reply=(id,token,discard)=>({id,encounterSerial33621:pending.encounterSerial33621,
   crownWhispersReply1061:{actor:'Aldric',token,discard}});
  const lyraAnswer=reply('crown-lyra-discards',lyraOffer.find(row=>row.hero==='Lyra')[privateKey].token,'0:crown-held-lyra');
  const seraphineAnswer=reply('crown-seraphine-loses-inspired',seraphineOffer.find(row=>row.hero==='Seraphine')[privateKey].token,'alternative');
  assert.equal((await third.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',lyraAnswer)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',seraphineAnswer)).type,'EXPLORATION_COMMAND_REJECTED');
  const partial=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',lyraAnswer);
  assert.equal(partial.type,'EXPLORATION_COMMAND_ACK',partial.data.reason);
  assert.equal(partial.data.result.crownWhispersWaiting1061,true);
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',lyraAnswer)).data.duplicate,true);
  const held=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  assert.deepEqual(held.lyraHand,before.lyraHand);
  assert.deepEqual(held.encDiscard,before.encDiscard);
  assert.deepEqual(held.conditions,before.conditions);
  fs.mkdirSync(file+'.tmp');
  try{
   const refused=await third.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',seraphineAnswer);
   assert.equal(refused.type,'EXPLORATION_COMMAND_REJECTED',refused.data.reason);
   assert.match(refused.data.reason,/could not be saved/i);
   assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).state.game,held);
  }finally{fs.rmdirSync(file+'.tmp');}
  for(const client of clients)client.close();
  await stop(host);
  host=await start(dir,port,{confirmListeningChild:true});
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');third=await connect(port,room,'Seraphine');
  clients.push(actor,peer,third);
  for(const client of [actor,peer,third])await client.wait(client.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
  const restoredOffers=await choicesFor(third);
  assert.equal(restoredOffers.find(row=>row.hero==='Lyra').done,true);
  assert.deepEqual(restoredOffers.find(row=>row.hero==='Seraphine')[privateKey],seraphineOffer.find(row=>row.hero==='Seraphine')[privateKey]);
  const accepted=await third.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',seraphineAnswer);
  assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
  assert.equal(await choicesFor(actor),undefined);
  assert.equal((await third.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',seraphineAnswer)).data.duplicate,true);
  const resources=require('../public/party-resources-v1058.js');
  for(const final of [(await actor.canonical()).data.game,(await peer.canonical()).data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
   assert.deepEqual(final.heroHand,[]);
   assert.deepEqual(final.heroDiscard.map(card=>card.uid),['crown-held-aldric']);
   assert.deepEqual(final.lyraHand,[]);
   assert.deepEqual(final.lyraDiscard.map(card=>card.uid),['crown-held-lyra']);
   assert.deepEqual(final.seraphineHand,before.seraphineHand);
   assert.equal(statusRules.has(final,'Inspired'),true);
   assert.equal(statusRules.has(final.lyra,'Inspired'),true);
   assert.equal(statusRules.has(final.seraphine,'Inspired'),severity===3||id==='EN060');
   assert.equal(final.seraphine.hp,id==='EN050'||id==='EN060'&&severity===5?10:11);
   assert.deepEqual(final.encDiscard.map(card=>card.uid),['crown-whispers-copy']);
   assert.equal(resources.balances(final).lore,resources.balances(before).lore+1);
   assert.equal(final.actions,before.actions);
  }
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

const healingSpringSpirit={id:'L142',name:'Broken Spirit Circle',terrain:'Spirit',traits:['Verdant Reach','Spirit Circle']};
function healingSpringGame(severity,{site=regionalEncounterSites.GROVE,blight=2,firstCure=false,poison=false}={}){
 const game=fixture();
 const spirit=site===healingSpringSpirit,quest=spirit?'Q041':'Q039';
 Object.assign(game.campaign,{currentQuest:quest,activeEvent:spirit?'WE014':'WE013',questStatus:{[quest]:'Available'},c4Blight:blight});
 if(firstCure){
  game.campaign.c4FirstCureDistilled=true;
  game.campaign.questStatus.Q038='Completed';
 }
 const card=regionalEncounterCards.catalog(game).find(row=>row.id==='EN064');
 assert.ok(card);
 Object.assign(game,{hp:7,actions:3,conditions:poison?['Poisoned','Weakened']:['Weakened'],activeEncounter320:null,
  encDeck:[{...card,uid:'healing-spring-copy',fixedSeverity:severity}],encDiscard:[]});
 game.lyra.hp=4;game.lyra.conditions=poison?['Poisoned','Guarded']:['Guarded'];
 game.partyHeroes.push('Rowan');
 game.heroRuntimeStates={Rowan:{x:1,y:0,hp:9,maxHp:10,actions:3,conditions:[],hand:[],deck:[],discard:[]}};
 game.inventory.Rowan=[];game.equipped.Rowan={Accessory:[]};
 const neighbor=spirit?{id:'L144',name:'Ashen Grove',terrain:'Grove'}:
  site===regionalEncounterSites.VERDANT_FOREST?regionalEncounterSites.GROVE:regionalEncounterSites.VERDANT_FOREST;
 game.tiles={
  '0,0':{...site,edges:{E:1},enemies:[],visited:true,revealed:true},
  '1,0':{...neighbor,edges:{W:1},enemies:[],visited:true,revealed:true},
 };
 return game;
}
const healingSpringHealth=g=>[g.hp,g.lyra.hp,g.heroRuntimeStates.Rowan.hp];
test('EN064 authenticated Healing Spring chooses distinct Heroes and applies printed Blight recovery across eligible terrain',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-healing-spring-bands-')),port=await freePort(),clients=[];
 const scenarios=[
  {id:'one',severity:1,site:regionalEncounterSites.RIVER,choices:{spring:'Lyra'},health:[7,6,9]},
  {id:'one-blighted',severity:2,blight:6,choices:{spring:'Aldric'},health:[8,4,9]},
  {id:'two',severity:3,site:healingSpringSpirit,choices:{'spring-0':'Aldric','spring-1':'Rowan'},health:[9,4,10]},
  {id:'two-cured',severity:4,blight:6,firstCure:true,choices:{'spring-0':'Lyra','spring-1':'Aldric'},health:[9,6,9]},
  {id:'all-blighted',severity:5,blight:6,poison:true,health:[7,5,10]},
  {id:'all-cured',severity:6,blight:7,firstCure:true,health:[9,6,10]},
  {id:'all-high',severity:7,health:[10,7,10]},
  {id:'ineligible',severity:2,site:regionalEncounterSites.VERDANT_FOREST},
 ];
 let host;
 try{
  for(const row of scenarios)fs.writeFileSync(path.join(dir,row.id.toUpperCase()+'.json'),
   JSON.stringify({state:{game:healingSpringGame(row.severity,row),adventureStarted32723:true}}));
  host=await start(dir,port,{confirmListeningChild:true});
  for(const row of scenarios){
   const actor=await connect(port,row.id,'Aldric');clients.push(actor);
   await actor.wait(actor.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const before=(await actor.canonical()).data.game;
   const drawAt=origin=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin});
   if(!row.health){
    assert.match((await drawAt({x:0,y:0})).data.reason,/No eligible Travel Encounter/);
    assert.match((await drawAt({x:1,y:0})).data.reason,/Enter the revealed River, Grove, or Spirit Location/);
    assert.deepEqual((await actor.canonical()).data.game.encDeck,before.encDeck);
    continue;
   }
   const draw=await drawAt({x:0,y:0});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const pending=draw.data.result.pending;
   assert.equal(pending.card.uid,'healing-spring-copy');
   assert.equal(pending.severity,row.severity);
   const finish={id:row.id+'-settle',encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:row.choices};
   if(row.id==='two'){
    const bad=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...finish,encounterChoices1070:{'spring-0':'Aldric','spring-1':'Aldric'}});
    assert.equal(bad.type,'EXPLORATION_COMMAND_REJECTED');assert.match(bad.data.reason,/Invalid or stale choice/);
    assert.deepEqual(healingSpringHealth((await actor.canonical()).data.game),healingSpringHealth(before));
   }
   const settled=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish);
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
   assert.equal(settled.data.result.healingSpringWaiting1061,undefined);
   const after=(await actor.canonical()).data.game;
   assert.deepEqual(healingSpringHealth(after),row.health,row.id);
   assert.deepEqual(after.encDiscard.map(card=>card.uid),['healing-spring-copy']);
   assert.deepEqual(after.conditions,before.conditions);
   assert.deepEqual(after.lyra.conditions,before.lyra.conditions);
   assert.equal(after.actions,before.actions);assert.equal(after.gold,before.gold);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish)).data.duplicate,true);
  }
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});
for(const firstCure of [false,true])test(`EN064 authenticated Healing Spring lets each Poisoned Hero answer at Blight 6 ${firstCure?'with':'without'} First Cure`,{timeout:22000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-healing-spring-owners-')),port=await freePort(),clients=[];
 const room='HEALING-SPRING',file=path.join(dir,room+'.json'),key=regionalEncounterEffects.healingSpringPrivateKey;
 let host,actor,peer,third;
 async function open(){
  host=await start(dir,port,{confirmListeningChild:true});
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');third=await connect(port,room,'Rowan');
  clients.push(actor,peer,third);
  for(const client of [actor,peer,third])await client.wait(client.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
 }
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const offers=async client=>{
  const at=client.send('REQUEST_EXPLORATION_STATE',{});
  return (await client.wait(at,message=>message.type==='EXPLORATION_STATE')).data.pendingByHero.Aldric?.healingSpring1061?.recipients;
 };
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:healingSpringGame(7,{blight:6,poison:true,firstCure}),adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const finish={encounterSerial33621:draw.data.result.pending.encounterSerial33621},before=read();
  assert.deepEqual(healingSpringHealth(before),[6,4,9],'Aldric took the ordinary Poisoned damage when his turn started.');
  const forged=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...finish,encounterChoices1070:{'spring-poison-Lyra':'yes'}});
  assert.equal(forged.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(forged.data.reason,/own Healing Spring choice/);
  const opened=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish);
  assert.equal(opened.data.result.healingSpringWaiting1061,true);
  const [seenActor,seenPeer,seenThird]=await Promise.all([actor,peer,third].map(offers));
  const aldric=seenActor.find(row=>row.hero==='Aldric')[key],lyra=seenPeer.find(row=>row.hero==='Lyra')[key];
  assert.deepEqual(aldric.options,[{value:'yes',label:'Remove Poisoned'},{value:'no',label:'Keep Poisoned'}]);
  assert.deepEqual(lyra.options,aldric.options);
  assert.equal(seenActor.find(row=>row.hero==='Lyra')[key],undefined);
  assert.equal(seenPeer.find(row=>row.hero==='Aldric')[key],undefined);
  assert.deepEqual(seenThird,[{hero:'Aldric',done:false},{hero:'Lyra',done:false}]);
  const reply=(id,token,discard)=>({id,...finish,healingSpringReply1061:{actor:'Aldric',token,discard}});
  const keep=reply('spring-keep-aldric',aldric.token,'no'),remove=reply('spring-remove-lyra',lyra.token,'yes');
  assert.equal((await third.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',remove)).type,'EXPLORATION_COMMAND_REJECTED');
  const partial=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',keep);
  assert.equal(partial.type,'EXPLORATION_COMMAND_ACK',partial.data.reason);
  assert.equal(partial.data.result.healingSpringWaiting1061,true);
  assert.deepEqual(healingSpringHealth(read()),healingSpringHealth(before));
  assert.deepEqual(read().conditions,before.conditions);assert.deepEqual(read().lyra.conditions,before.lyra.conditions);
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',remove);
   assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(rejected.data.reason,/could not be saved/);
   assert.deepEqual(healingSpringHealth(read()),healingSpringHealth(before));
   assert.equal((await offers(peer)).find(row=>row.hero==='Lyra').done,false);
  }finally{fs.rmdirSync(file+'.tmp');}
  for(const client of [actor,peer,third])client.close();
  await stop(host);await open();
  const returned=await offers(peer);
  assert.equal(returned.find(row=>row.hero==='Aldric').done,true);
  assert.deepEqual(returned.find(row=>row.hero==='Lyra')[key],lyra);
  const settled=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',remove);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',remove)).data.duplicate,true);
  for(const after of [read(),(await actor.canonical()).data.game,(await third.canonical()).data.game]){
   assert.deepEqual(healingSpringHealth(after),firstCure?[9,7,10]:[8,6,10]);
   assert.deepEqual(after.conditions,['Poisoned','Weakened']);assert.deepEqual(after.lyra.conditions,['Guarded']);
   assert.deepEqual(after.encDiscard.map(card=>card.uid),['healing-spring-copy']);
   assert.equal(after.actions,before.actions);assert.equal(after.gold,before.gold);
  }
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

const floodedPassageSewer={id:'L076',name:'Sewer Junction',terrain:'Underground',traits:['Underground','Sewer'],keywords:['Difficult Terrain','Dark']};
const floodedPassageRiver={id:'L004',name:'River Crossing',terrain:'Forest',traits:['Outdoor','Water'],keywords:['River','Difficult Terrain']};
function floodedPassageGame(site=floodedPassageSewer,fixedSeverity){
 const game=fixture();
 Object.assign(game.campaign,{currentQuest:'Q019',activeEvent:'WE007',questStatus:{Q019:'Available'}});
 const card=regionalEncounterCards.catalog(game).find(row=>row.id==='EN037');
 assert.ok(card);
 Object.assign(game,{hp:10,actions:3,activeEncounter320:null,encDeck:[{...card,uid:'flooded-passage-copy',fixedSeverity}],encDiscard:[]});
 game.tiles={
  '0,0':{...site,edges:{E:1},enemies:[],visited:true,revealed:true},
  '1,0':{id:'L078',name:'Smuggler Tunnel',terrain:'Underground',edges:{W:1},enemies:[],visited:true,revealed:true},
 };
 return game;
}
test('EN037 authenticated safe, paid departure and enemy bands use printed terrain and WE007 only on eligible rolls',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-flooded-passage-bands-')),port=await freePort(),clients=[];
 const scenarios=[
  {id:'SAFE',severity:2},{id:'PAID',severity:3},{id:'SPAWN',severity:7},
  {id:'UNDERGROUND-ROLL',modifier:1},{id:'RIVER-ROLL',site:floodedPassageRiver,modifier:0},
  {id:'INELIGIBLE',site:regionalEncounterSites.FOREST},
 ];
 let host;
 try{
  for(const {id,site,severity} of scenarios){
   const game=floodedPassageGame(site,severity);
   fs.writeFileSync(path.join(dir,id+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  host=await start(dir,port,{confirmListeningChild:true});
  for(const {id,severity,modifier} of scenarios){
   const actor=await connect(port,id,'Aldric');clients.push(actor);
   await actor.wait(actor.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const before=(await actor.canonical()).data.game;
   const drawAt=origin=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin,worldModifier:90,fixedSeverity:99});
   if(id==='INELIGIBLE'){
    assert.match((await drawAt({x:0,y:0})).data.reason,/No eligible Travel Encounter/);
    assert.match((await drawAt({x:1,y:0})).data.reason,/Enter the revealed Location/);
    assert.deepEqual((await actor.canonical()).data.game.encDeck,before.encDeck);
    continue;
   }
   const draw=await drawAt({x:0,y:0});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const pending=draw.data.result.pending;
   assert.equal(pending.card.uid,'flooded-passage-copy');
   if(!severity){
    assert.equal(pending.severityMode,'rolled');assert.equal(pending.fixedSeverity,null);
    assert.ok(pending.baseRoll>=1&&pending.baseRoll<=6);
    assert.equal(pending.worldModifier,modifier);assert.equal(pending.severity,pending.baseRoll+modifier);
    continue;
   }
   assert.deepEqual([pending.severityMode,pending.worldModifier,pending.severity],['fixed',0,severity]);
   const settled=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
   const after=(await actor.canonical()).data.game;
   assert.deepEqual(after.encDiscard.map(row=>row.uid),['flooded-passage-copy']);
   assert.deepEqual([after.hp,after.lyra.hp],[before.hp-Number(severity===7),before.lyra.hp-Number(severity===7)]);
   assert.deepEqual(after.tiles['0,0'].enemies.map(row=>row.workbookId),severity===7?['E039']:[]);
   assert.equal(after.gold,before.gold);assert.deepEqual(after.lootDeck,before.lootDeck);
   const surcharge=regionalEncounterEffects.tax(after,'0,0','1,0').cost;
   assert.equal(surcharge,Number(severity===3));
   if(severity===3){
    const command={id:'flooded-passage-paid-exit',tileKey:'1,0'};
    const moved=await actor.rpc('MECHANICS_COMMAND','MOVE_ENCOUNTER_HAZARD',command);
    assert.equal(moved.type,'MECHANICS_COMMAND_ACK',moved.data.reason);
    assert.equal(moved.data.result.cost,2);
    const paid=(await actor.canonical()).data.game;
    assert.equal(paid.actions,after.actions-2);assert.equal(paid.hero.x,1);
    assert.equal(regionalEncounterEffects.tax(paid,'0,0','1,0').cost,0);
    assert.equal((await actor.rpc('MECHANICS_COMMAND','MOVE_ENCOUNTER_HAZARD',command)).data.duplicate,true);
   }
  }
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EN037 authenticated Severity 5 keeps each Hero’s physical Loot choice private, atomic and durable',{timeout:22000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-flooded-passage-owners-')),port=await freePort(),clients=[];
 const room='FLOODED-PASSAGE',file=path.join(dir,room+'.json'),key=regionalEncounterEffects.floodedPassagePrivateKey;
 let host,actor,peer,third;
 async function open(){
  host=await start(dir,port,{confirmListeningChild:true});
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');third=await connect(port,room,'Seraphine');
  clients.push(actor,peer,third);
  for(const client of [actor,peer,third])await client.wait(client.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
 }
 const offers=async client=>{
  const at=client.send('REQUEST_EXPLORATION_STATE',{});
  return (await client.wait(at,message=>message.type==='EXPLORATION_STATE')).data.pendingByHero.Aldric?.floodedPassage1061?.recipients;
 };
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 try{
  const game=floodedPassageGame(floodedPassageSewer,5);
  game.partyHeroes.push('Seraphine');
  game.seraphine={x:0,y:0,hp:11,maxHp:11,actions:3,conditions:[]};
  game.seraphineHand=[];game.seraphineDeck=[];game.seraphineDiscard=[];
  game.equipped.Seraphine={Accessory:[]};
  game.inventory.Aldric=[{key:'loot:LT001',kind:'loot',id:'LT001',qty:2}];
  game.inventory.Lyra=[{key:'loot:LT031',kind:'loot',id:'LT031',qty:2},{key:'loot:LT157',kind:'loot',id:'LT157',qty:1}];
  game.inventory.Seraphine=[];game.lootDeck=['LT001','LT031'];
  game.partyQuestItems=['LT116'];
  fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const serial=draw.data.result.pending.encounterSerial33621,before=(await actor.canonical()).data.game;
  const finish={encounterSerial33621:serial};
  const forged=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...finish,encounterChoices1070:{'cross-Lyra':'item:LT031'}});
  assert.match(forged.data.reason,/each Hero must make their own/i);
  const opened=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish);
  assert.equal(opened.data.result.floodedPassageWaiting1061,true);
  const projected=await Promise.all([actor,peer,third].map(offers));
  const selected=['Aldric','Lyra','Seraphine'].map((hero,i)=>{
   const rows=projected[i],own=rows.find(row=>row.hero===hero);
   assert.equal(rows.length,3);assert.ok(rows.every(row=>row.hero===hero||row[key]===undefined));
   return own[key];
  });
  assert.deepEqual(selected.map(offer=>offer.options.map(option=>option.value)),
   [['item:LT001','damage'],['item:LT031','damage'],['damage']]);
  const reply=(id,token,discard)=>({id,...finish,floodedPassageReply1061:{actor:'Aldric',token,discard}});
  const discardPotion=reply('flooded-potion',selected[0].token,'item:LT001');
  const discardOre=reply('flooded-ore',selected[1].token,'item:LT031');
  const takeDamage=reply('flooded-damage',selected[2].token,'damage');
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',discardPotion)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',reply('wrong-copy',selected[1].token,'item:LT157'))).type,'EXPLORATION_COMMAND_REJECTED');
  for(const [client,answer] of [[actor,discardPotion],[peer,discardOre]]){
   const result=await client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',answer);
   assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
   assert.equal(result.data.result.floodedPassageWaiting1061,true);
   assert.equal((await client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',answer)).data.duplicate,true);
   const saved=read();
   assert.deepEqual(saved.inventory,before.inventory);
   assert.deepEqual(saved.lootDiscard,before.lootDiscard);
   assert.equal(saved.seraphine.hp,before.seraphine.hp);
  }
  fs.mkdirSync(file+'.tmp');
  try{
   const refused=await third.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',takeDamage);
   assert.equal(refused.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(refused.data.reason,/could not be saved/i);
   assert.deepEqual(read().inventory,before.inventory);
   assert.equal((await offers(third)).find(row=>row.hero==='Seraphine').done,false);
  }finally{fs.rmdirSync(file+'.tmp');}
  for(const client of clients)client.close();
  await stop(host);await open();
  const restored=await offers(third);
  assert.deepEqual(restored.map(row=>row.done),[true,true,false]);
  assert.deepEqual(restored.find(row=>row.hero==='Seraphine')[key],selected[2]);
  const resolved=await third.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',takeDamage);
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  assert.equal(await offers(actor),undefined);
  assert.equal((await third.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',takeDamage)).data.duplicate,true);
  for(const final of [read(),(await actor.canonical()).data.game,(await peer.canonical()).data.game]){
   assert.equal(final.inventory.Aldric[0].qty,1);assert.equal(final.inventory.Lyra.find(row=>row.id==='LT031').qty,1);
   assert.deepEqual(final.inventory.Lyra.find(row=>row.id==='LT157'),before.inventory.Lyra.find(row=>row.id==='LT157'));
   assert.deepEqual(final.lootDeck,before.lootDeck);assert.deepEqual(final.lootDiscard,['LT001','LT031']);
   assert.equal(final.hp,before.hp);assert.equal(final.lyra.hp,before.lyra.hp);
   assert.equal(final.seraphine.hp,before.seraphine.hp-1);assert.equal(final.actions,before.actions);
   assert.deepEqual(final.partyQuestItems,before.partyQuestItems);
   assert.deepEqual(final.encDiscard.map(row=>row.uid),['flooded-passage-copy']);
  }
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

const beaconSearchRuins={id:'L005',name:'Ancient Ruins',terrain:'Ruins',traits:['Outdoor','Ruins'],keywords:['Ancient','Cover']};
const beaconSearchOutpost={id:'L041',name:'Ranger Outpost',terrain:'Forest',traits:['Outdoor','Outpost']};
for(const scenario of [
 {site:beaconSearchRuins,quest:'Q003',event:'WE001',discount:true},
 {site:watchtowerSearchSite,quest:'Q005',event:'WE002',rejoin:true},
 {site:beaconSearchOutpost,quest:'Q005',event:'WE002'},
 {site:regionalEncounterSites.FOREST,quest:'Q003',event:'WE001',ineligible:true},
])test(`SD098 authenticated Beacon Instructions at ${scenario.site.name} ${scenario.discount?'expires next Round':scenario.ineligible?'cannot be chosen':'draws the owner’s Hero card'}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-beacon-instructions-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-BEACON-INSTRUCTIONS',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD098',site:scenario.site},scenario.quest,scenario.event);
  g.heroDeck.push({id:'H001-002',uid:'beacon-instructions-card-2',name:'Aldric’s second card'},
   {id:'H001-003',uid:'beacon-instructions-card-3',name:'Aldric’s third card'},
   {id:'H001-004',uid:'beacon-instructions-card-4',name:'Aldric’s fourth card'});
  g.encDeck=[];g.encDiscard=[];
  if(scenario.discount){
   g.campaign.q003={watchtowerRevealed:true,spawned:true,beaconLit:false,emptyRounds:0,resolved:false};
   g.tiles['1,0']={...watchtowerSearchSite,revealed:true,visited:true,enemies:[]};
  }
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const afterClaim=read().game;
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD098']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  if(scenario.ineligible){
   assert.equal(draw.data.result.noEligible,true);assert.equal(draw.data.result.pending,undefined);
   const saved=read().game;
   assert.equal(saved.tiles['0,0'].searchCount,0);assert.deepEqual(saved.heroHand,afterClaim.heroHand);
   assert.deepEqual(saved.heroDeck,afterClaim.heroDeck);
   assert.deepEqual(saved.searchDeck.map(card=>card.id),['SD098']);
   t.diagnostic(JSON.stringify({site:scenario.site.id,eligible:false,searches:0,cardRetained:true}));
   return;
  }
  assert.equal(draw.data.result.pending.card.id,'SD098');assert.equal(draw.data.turn.actions.Aldric,2);
  const before=read(),command={id:'beacon-instructions-paid-resolution'};
  assert.equal(before.game.heroDeck[0].uid,'beacon-instructions-card-3');
  if(scenario.rejoin){
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'beacon-instructions-wrong-owner'})).type,'EXPLORATION_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),before);assert.deepEqual((await peer.canonical()).data.game.heroHand,before.game.heroHand);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const settled=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal(settled.data.result.beaconInstructions1061,scenario.discount?true:undefined);
  assert.equal(settled.data.result.beaconInstructionsDraw1061,scenario.discount?undefined:1);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const assertState=state=>{
   const {game}=state;
   assert.equal(game.q003BeaconDiscountRound,scenario.discount?1:undefined);
   assert.deepEqual(game.heroHand,scenario.discount?before.game.heroHand:[...before.game.heroHand,before.game.heroDeck[0]]);
   assert.deepEqual(game.heroDeck,scenario.discount?before.game.heroDeck:before.game.heroDeck.slice(1));
   assert.deepEqual(game.lyraHand,before.game.lyraHand);assert.deepEqual(game.lyraDeck,before.game.lyraDeck);
   assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(game.searchDeck.map(card=>card.id),['SD098']);assert.equal(game.gold,100);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  assertState(read());assertState((await peer.canonical()).data);
  if(scenario.rejoin){
   actor.close();peer.close();await stop(child);await open();assertState((await peer.canonical()).data);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
   assertState(read());
  }
  if(scenario.discount){
   const locationRules=require('../public/location-quest-rules-33627.js');
   assert.equal(locationRules.beaconCost(read().game),1);
   assert.equal((await actor.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   assert.equal((await peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal(locationRules.beaconCost(read().game),1);
   const marks=[actor.messages.length,peer.messages.length];
   assert.equal((await peer.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   const job=(await Promise.race([actor.wait(marks[0],m=>m.type==='ROUND_RESOLVE'),peer.wait(marks[1],m=>m.type==='ROUND_RESOLVE')])).data;
   const worker=job.resolverRole==='Lyra'?peer:actor,state=(await worker.canonical()).data;
   Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
   const next=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
    beforeDigest:job.beforeDigest,fromRound:1,state}),m=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(m.type));
   assert.equal(next.type,'ROUND_RESOLVE_ACK',next.data.reason);
   const expired=read().game;
   assert.equal(expired.round,2);assert.equal(expired.q003BeaconDiscountRound,undefined);
   assert.equal(locationRules.beaconCost(expired),2);assert.deepEqual(expired.heroHand,before.game.heroHand);
  }
  t.diagnostic(JSON.stringify({site:scenario.site.id,quest:scenario.quest,actions:[3,2],searches:1,
   ...(scenario.discount?{costs:[2,1,1,2],sameRoundOtherHero:true,nextRound:2}: {drawn:[before.game.heroDeck[0].uid],peerHandUntouched:true}),
   ...(scenario.rejoin?{rollback:true,wrongOwnerRejected:true,rejoined:true}: {})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('actual room: a final-Action defeat closes its Encounter metadata without re-awarding resources or allowing stale resurrection',{timeout:25000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-completion-33627-')),port=await freePort(),room='COMPLETION-LOCAL',clients=[];let child;
 try{
  child=await start(dir,port);const actor=await connect(port,room,'Aldric');clients.push(actor);let at=actor.send('NEW_GAME_JOIN',{game:fixture()});await actor.wait(at,m=>m.type==='PARTY_LOBBY');const peer=await connect(port,room,'Lyra');clients.push(peer);at=peer.send('JOIN',{});await peer.wait(at,m=>m.type==='PARTY_LOBBY');actor.send('LOBBY_READY',{ready:true});peer.send('LOBBY_READY',{ready:true});await actor.wait(0,m=>m.type==='PARTY_LOBBY'&&m.data.players.length===2&&m.data.players.every(p=>p.ready));at=actor.send('START_ADVENTURE',{});await actor.wait(at,m=>m.type==='ADVENTURE_START');assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const before=await actor.canonical(),original=structuredClone(before.data.game.activeEncounter320),enemy=before.data.game.tiles['0,0'].enemies[0];
  at=actor.send('REQUEST_RESOURCE_STATE',{});const packet=(await actor.wait(at,m=>m.type==='RESOURCE_STATE')).data,resources=structuredClone(packet.resources);resources.gold=52;resources.reputation=2;
  const reward=await actor.rpc('RESOURCE_COMMAND',null,{baseSeq:packet.seq,resources,reason:'Encounter completion reward'});assert.equal(reward.type,'RESOURCE_COMMAND_ACK',reward.data.reason);
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true})).type,'TURN_COMMAND_ACK');const peerAt=peer.messages.length;
  const killed=await actor.rpc('COMBAT_COMMAND',null,{id:'LAST-ENCOUNTER-KILL',changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-1,remove:true}]});assert.equal(killed.type,'COMBAT_COMMAND_ACK',killed.data.reason);
  const settled=await actor.canonical(),g=settled.data.game;assert.equal(g.activeEncounter320,null,'the canonical last-Action snapshot must close the defeated Encounter');assert.equal(g.gold,52);assert.equal(g.reputation,2);assert.deepEqual(g.lootDeck,['LT001']);assert.equal(g.actions,0);assert.equal(g.roomAuthority3300.turnHero,null);assert.equal(g.tiles['0,0'].enemies.length,0);
  const broadcast=await peer.wait(peerAt,m=>m.type==='STATE'&&m.data.game?.activeEncounter320===null&&m.data.game?.gold===52);assert.equal(broadcast.data.game.reputation,2);
  const replay=await actor.rpc('COMBAT_COMMAND',null,{id:'LAST-ENCOUNTER-KILL',changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-1,remove:true}]});assert.equal(replay.data.duplicate,true);
  const current=await actor.canonical(),stale=structuredClone(current.data);stale.game.activeEncounter320=original;delete stale.game.encounterCompletionAuthority33627;at=actor.send('GAME_PATCH_3322',{baseRevision:current.revision,state:stale});await actor.wait(at,m=>m.type==='STATE'&&m.revision>current.revision);const protectedGame=(await peer.canonical()).data.game;assert.equal(protectedGame.activeEncounter320,null);assert.equal(protectedGame.gold,52);assert.equal(protectedGame.reputation,2);
  const saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;assert.equal(saved.activeEncounter320,null);assert.equal(saved.gold,52);assert.equal(saved.reputation,2);assert.ok(saved.encounterCompletionAuthority33627);
  for(const c of clients)c.close();await stop(child);child=await start(dir,port);const restored=await connect(port,room,'Aldric');clients.push(restored);at=restored.send('JOIN',{});await restored.wait(at,m=>m.type==='ROOM_STATE');const final=(await restored.canonical()).data.game;assert.equal(final.activeEncounter320,null);assert.equal(final.gold,52);assert.equal(final.reputation,2);assert.equal(final.tiles['0,0'].enemies.length,0);assert.deepEqual(final.encounterCompletionAuthority33627,saved.encounterCompletionAuthority33627);
 }finally{for(const c of clients)c.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const [material,title] of [
 ['LT087','actual room commits Warg Hunt and Spider Webs after their own battles and preserves finite rewards on restart'],
 ['LT085','actual room transfers a stocked Beast Heart only after Warg Hunt and keeps it through restart'],
])test(title,{timeout:25000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-beast-rewards-')),port=await freePort(),room='BEAST-ENCOUNTERS',clients=[];
 const cards=require('../public/encounter-deck-rules-33624.js').catalog({});
 const save=fixture();
 const actual=(id,level)=>({...cards.find(card=>card.id===id),fixedSeverity:level});
 save.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],edges:{N:1,E:1,S:1,W:1},enemies:[]};
 save.encDeck=[actual('EN005',3),actual('EN012',5)];
 save.encDiscard=[];save.activeEncounter320=null;save.actions=3;save.lyra.actions=3;
 save.lootDeck=[material,'LT084','LT084'];save.lootDiscard=[];save.inventory.Aldric=[];save.inventory.Lyra=[];
 fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 const join=async hero=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 try{
  child=await start(dir,port);
  const actor=await join('Aldric'),peer=await join('Lyra');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const game=async socket=>(await socket.canonical()).data.game;
  const encounter=async id=>{
   const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.result.pending.card.id,id);
   const serial=draw.data.result.pending.encounterSerial33621;
   const resolve=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:serial});
   assert.equal(resolve.type,'EXPLORATION_COMMAND_ACK',resolve.data.reason);
  };
  const kill=async enemy=>{
   const result=await actor.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]});
   assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
  };
  await encounter('EN005');
  let g=await game(peer),[warg]=g.tiles['0,0'].enemies;
  assert.equal(warg.workbookId,'E029');
  const [wargReward]=Object.values(g.beastEncounterRewards1061);
  const claim=(socket,choice)=>socket.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',{receipt:wargReward.id,choice});
  assert.equal((await claim(actor,'loot')).type,'MECHANICS_COMMAND_REJECTED');
  await kill(warg);
  assert.equal((await claim(peer,'gold')).type,'MECHANICS_COMMAND_REJECTED');
  const won=await claim(actor,'loot');
  assert.equal(won.type,'MECHANICS_COMMAND_ACK',won.data.reason);
  assert.deepEqual(won.data.result.beastReward.lootIds,[material]);
  assert.equal((await claim(actor,'gold')).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await game(peer)).gold,37);

  await encounter('EN012');
  g=await game(actor);
  assert.deepEqual(g.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E022','E022']);
  const webs=Object.values(g.beastEncounterRewards1061).find(receipt=>receipt.cardId==='EN012');
  const cleared=await actor.rpc('MECHANICS_COMMAND','CLEAR_BEAST_WEBS_1061',{receipt:webs.id});
  assert.equal(cleared.type,'MECHANICS_COMMAND_ACK',cleared.data.reason);
  assert.equal(cleared.data.result.cost,1);
  assert.ok(!(await game(peer)).conditions.includes('Rooted'));
  const [first,last]=g.tiles['0,0'].enemies;
  await kill(first);
  assert.deepEqual((await game(peer)).lootDeck,['LT084','LT084']);
  await kill(last);
  g=await game(peer);
  assert.deepEqual(g.lootDeck,[]);
  assert.equal(g.inventory.Aldric.find(row=>row.id==='LT084').qty,2);
  assert.equal(g.gold,37);

  for(const socket of clients)socket.close();
  await stop(child);child=await start(dir,port);
  const restored=await join('Aldric');g=await game(restored);
  assert.deepEqual(g.lootDeck,[]);
  assert.equal(g.inventory.Aldric.find(row=>row.id===material).qty,1);
  assert.equal(g.inventory.Aldric.find(row=>row.id==='LT084').qty,2);
  assert.equal(g.beastEncounterRewards1061[wargReward.id].stage,'resolved');
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const use of [true,false])test(`H006-018 hosted EN012 travel ${use?'settles the physical Stand Firm':'keeps the webs after decline'}`,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-webs-stand-firm-')),port=await freePort(),g=fixture(),clients=[];
 const room='SPIDER-WEBS-REACTION',file=path.join(dir,room+'.json'),hero='Seraphine';
 const web={...regionalEncounterCards.catalog(g).find(card=>card.id==='EN012'),fixedSeverity:5};
 const held={id:'H006-018',uid:'H006-018-1',name:'Stand Firm',speed:'Reaction',cost:0},other={...held,uid:'H006-018-0'};
 Object.assign(g,{partyHeroes:[hero,'Lyra'],activeHero:hero,seraphine:{x:0,y:0,hp:11,maxHp:11,actions:3,conditions:[]},
  seraphineHand:[held,other],seraphineDeck:[],seraphineDiscard:[],encDeck:[web],encDiscard:[],activeEncounter320:null});
 g.tiles={'0,0':{...regionalEncounterSites.FOREST,visited:true,revealed:true,enemies:[]}};
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const ack=(message,type)=>assert.equal(message.type,type,message.data.reason);
 async function join(){
  child=await start(dir,port,{confirmListeningChild:true});
  actor=await connect(port,room,hero);peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 }
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await join();ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero}});
  ack(draw,'EXPLORATION_COMMAND_ACK');const pending=draw.data.result.pending;
  assert.equal(pending.card.id,'EN012');assert.equal(pending.severity,5);
  const before=read(),stock=before.game.lootDeck;
  const choice={id:'webs-stand-firm-resolve',encounterSerial33621:pending.encounterSerial33621,
   encounterChoices1070:{'webs-stand-firm':use?held.uid:'decline'}};
  ack(await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',choice),'EXPLORATION_COMMAND_REJECTED');
  const noChoice=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
  ack(noChoice,'EXPLORATION_COMMAND_REJECTED');assert.match(noChoice.data.reason,/Play Stand Firm/);
  assert.deepEqual(read(),before);
  if(use){
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',choice);
    ack(failed,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/);
    assert.deepEqual(read(),before);
   }finally{fs.rmdirSync(file+'.tmp');}
  }
  ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',choice),'EXPLORATION_COMMAND_ACK');
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',choice)).data.duplicate,true);
  const assertGame=game=>{
   assert.deepEqual(game.seraphineHand,use?[other]:[held,other]);assert.deepEqual(game.seraphineDiscard,use?[held]:[]);
   assert.equal(game.seraphine.actions,before.game.seraphine.actions);
   assert.equal(statusRules.has(game.seraphine,'Rooted'),!use);assert.deepEqual(game.lyra.conditions,[]);
   assert.deepEqual(game.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E022','E022']);
   assert.deepEqual(game.lootDeck,stock);assert.deepEqual(game.encDiscard.map(card=>card.id),['EN012']);
  };
  assertGame(read().game);assertGame((await peer.canonical()).data.game);
  actor.close();peer.close();await stop(child);await join();assertGame((await peer.canonical()).data.game);
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

test('LT091 Spider Matriarch Fang transfers once after the bound EN012 E023 is defeated and survives room rejoin',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-spider-matriarch-fang-')),port=await freePort(),room='MATRIARCH-FANG-LOOT',clients=[];
 const save=fixture(),sealed={id:'LT091',qty:1,sealed:true},otherBossLoot=['LT030','LT037','LT062','LT066','LT103'];
 const printed=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN012');
 assert.ok(printed);
 save.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],edges:{N:1,E:1,S:1,W:1},enemies:[]};
 save.encDeck=[{...printed,fixedSeverity:7}];save.encDiscard=[];save.activeEncounter320=null;save.actions=3;save.lyra.actions=3;
 const stock=[...otherBossLoot,'LT091','LT083',sealed];
 save.lootDeck=stock;save.lootDiscard=[];
 fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 const join=async hero=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 const game=async socket=>(await socket.canonical()).data.game;
 try{
  child=await start(dir,port);
  const actor=await join('Aldric'),peer=await join('Lyra');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN012');
  assert.equal(draw.data.result.pending.severity,7);
  const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:draw.data.result.pending.encounterSerial33621});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const before=await game(peer),enemies=before.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(enemy=>enemy.workbookId),['E022','E022','E023']);
  const [receipt]=Object.values(before.beastEncounterRewards1061);
  assert.equal((await actor.rpc('MECHANICS_COMMAND','CLEAR_BEAST_WEBS_1061',{receipt:receipt.id})).data.result.cost,1);
  const defeat=async(socket,enemy)=>{
   const payment=await socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
   assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
   const lethal=await socket.rpc('COMBAT_COMMAND',null,{id:`WEB-DEFEAT-${enemy.roomEnemyId3301}`,
    changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]});
   assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
  };
  await defeat(actor,enemies[0]);await defeat(actor,enemies[1]);
  const bound=await game(peer);
  assert.deepEqual(bound.lootDeck,stock);
  assert.deepEqual(bound.inventory.Aldric,[]);
  assert.equal(bound.beastEncounterRewards1061[receipt.id].stage,'combat');
  const peerTurn=await peer.rpc('TURN_COMMAND','CLAIM_TURN');
  assert.equal(peerTurn.type,'TURN_COMMAND_ACK',peerTurn.data.reason);
  await defeat(peer,enemies[2]);
  const earned=await game(actor);
  assert.deepEqual(earned.lootDeck,[...otherBossLoot,sealed]);
  assert.deepEqual(earned.inventory.Aldric.map(({id,qty})=>[id,qty]).sort(),[['LT083',1],['LT091',1]]);
  assert.deepEqual(earned.inventory.Lyra,[]);
  assert.equal(earned.gold,37);
  assert.equal(earned.beastEncounterRewards1061[receipt.id].stage,'resolved');
  assert.equal((await peer.rpc('COMBAT_COMMAND',null,{id:`WEB-DEFEAT-${enemies[2].roomEnemyId3301}`,
   changes:[{enemyId:enemies[2].roomEnemyId3301,hpDelta:-enemies[2].hp,remove:true}]})).data.duplicate,true);
  for(const socket of clients)socket.close();
  await stop(child);child=await start(dir,port);
  const rejoined=await join('Aldric'),restored=await game(rejoined);
  for(const field of ['lootDeck','inventory','beastEncounterRewards1061','gold'])assert.deepEqual(restored[field],earned[field],field);
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('EN007 First Visit opens at Q001 Merchant Caravan and stays in stock at Q004 Forest Path',{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-burning-cart-terrain-')),port=await freePort(),sockets=[];
 const scenarios=[
  {quest:'Q001',event:'WE001',tile:{id:'L047',name:'Merchant Caravan',terrain:'Road',type:'Caravan',traits:['Outdoor','Caravan']},
   order:['EN007','EN019'],expected:'EN007'},
  {quest:'Q004',event:'WE002',tile:{id:'L001',name:'Forest Path',terrain:'Forest',type:'Trail',traits:['Outdoor','Forest']},
   order:['EN007','EN019'],expected:'EN019'},
  {quest:'Q004',event:'WE002',tile:{id:'L001',name:'Forest Path',terrain:'Forest',type:'Trail',traits:['Outdoor','Forest']},
   order:['EN007'],expected:null},
 ];
 let child;
 try{
  for(const [index,spec] of scenarios.entries()){
   const game=fixture();
   Object.assign(game.campaign,{currentQuest:spec.quest,activeEvent:spec.event,questStatus:{[spec.quest]:'Available'}});
   game.tiles={'0,0':{id:'L000',name:'Stonebrook',terrain:'Village',traits:['Settlement'],edges:{E:true},
    visited:true,revealed:true,enemies:[]},'1,0':{...spec.tile,edges:{W:true,N:spec.tile.id==='L047',E:true,S:true},
    enc:true,encounterLevel:1,visited:false,revealed:true,revealResolved:true,enemies:[]}};
   game.activeEncounter320=null;game.encDiscard=[];game.lootDeck=['LT075','LT077'];
   game.encDeck=spec.order.map(id=>({...regionalEncounterCards.catalog(game).find(card=>card.id===id),
    uid:`${id}-physical`,fixedSeverity:1}));
   fs.writeFileSync(path.join(dir,`CART-TERRAIN-${index}.json`),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  child=await start(dir,port,{confirmListeningChild:true});
  for(const [index,spec] of scenarios.entries())await t.test(`${spec.quest} ${spec.tile.name} ${spec.expected??'has no eligible Encounter'}`,async()=>{
   const room=`CART-TERRAIN-${index}`,file=path.join(dir,room+'.json');
   const [actor,peer]=await Promise.all([connect(port,room,'Aldric'),connect(port,room,'Lyra')]);
   sockets.push(actor,peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   const turn=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
   assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
   const moved=await actor.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:1,y:0}}]});
   assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
   const before=(await peer.canonical()).data.game;
   assert.deepEqual(before.hero,{x:1,y:0});
   assert.equal(before.actions,turn.data.turn.actions.Aldric-1);
   assert.equal(before.tiles['1,0'].visited,false);
   const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
    source:'First Visit',origin:{x:1,y:0,firstVisitTileKey:'1,0'},
   });
   if(spec.expected){
    assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
    const pending=draw.data.result.pending;
    assert.equal(pending.card.uid,`${spec.expected}-physical`);
    assert.equal(pending.severity,1);
    const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
     encounterSerial33621:pending.encounterSerial33621,
     ...(spec.expected==='EN007'?{encounterChoices1070:{'cart-extinguish':'pay'}}:{}),
    });
    assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
   }else{
    assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(draw.data.reason,/No eligible Travel Encounter/);
   }
   const exploration=await actor.wait(actor.send('REQUEST_EXPLORATION_STATE',{}),m=>m.type==='EXPLORATION_STATE');
   assert.deepEqual(exploration.data.pendingByHero,{});
   for(const game of [(await peer.canonical()).data.game,JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
    assert.deepEqual(game.encDeck.map(card=>card.uid),spec.order.filter(id=>id!==spec.expected).map(id=>`${id}-physical`));
    assert.deepEqual(game.encDiscard.map(card=>card.uid),spec.expected?[`${spec.expected}-physical`]:[]);
    assert.equal(game.gold,before.gold+(spec.expected==='EN007'?10:0));
    assert.equal(game.actions,before.actions-(spec.expected==='EN007'?1:0));
    assert.deepEqual(game.tiles['1,0'].enemies,[]);
    assert.deepEqual(game.lootDeck,before.lootDeck);
    assert.equal(game.tiles['1,0'].visited,Boolean(spec.expected));
   }
   if(!spec.expected){
    assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1})).type,'TURN_COMMAND_ACK');
    const left=await actor.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:0,y:0}}]});
    assert.equal(left.type,'HERO_COMMAND_ACK',left.data.reason);
    assert.deepEqual((await peer.canonical()).data.game.hero,{x:0,y:0});
   }
  });
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const {name,severity,roster,itemId} of [
 {name:'LT077 room clears both Burning Cart fires and earns one stocked Bowstring after its Goblin Archer falls',severity:7,roster:['E014','E002'],itemId:'LT077'},
 {name:'LT075 room clears the Burning Cart fire and earns one stocked Paint after its Goblin Raider falls',severity:3,roster:['E001'],itemId:'LT075'},
])test(name,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-burning-cart-loot-')),port=await freePort(),room='BURNING-CART-LOOT',clients=[];
 const effects=require('../public/encounter-effects-v1070.js'),save=fixture(),file=path.join(dir,room+'.json');
 const printed=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN007');
 assert.ok(printed);
 save.tiles['0,0']={id:'L047',name:'Merchant Caravan',terrain:'Road',traits:['Outdoor','Caravan'],visited:true,revealed:true,enemies:[]};
 save.encDeck=[{...printed,fixedSeverity:severity}];save.encDiscard=[];save.activeEncounter320=null;
 const otherId=itemId==='LT075'?'LT077':'LT075';
 save.lootDeck=['LT066',otherId,itemId];
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const game=async socket=>(await socket.canonical()).data.game;
 try{
  child=await start(dir,port);
  const {socket:actor,token}=await join('Aldric'),{socket:peer}=await join('Lyra');
  const turn=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
  assert.equal(turn.type,'TURN_COMMAND_ACK',turn.data.reason);
  const travel={source:'Travel',origin:{x:0,y:0,hero:'Aldric'}};
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',travel);
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN007');
  assert.equal(draw.data.result.pending.severity,severity);
  const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:draw.data.result.pending.encounterSerial33621});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const before=await game(peer),enemies=before.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(enemy=>enemy.workbookId),roster);
  const fires=effects.hazardsAt(before,'0,0');
  assert.equal(fires.length,roster.length);
  for(const {id:tokenId} of fires){
   const cleared=await actor.rpc('MECHANICS_COMMAND','CLEAR_ENCOUNTER_HAZARD',{tokenId});
   assert.equal(cleared.type,'MECHANICS_COMMAND_ACK',cleared.data.reason);
   assert.equal(cleared.data.result.cost,1);
  }
  assert.equal((await game(peer)).actions,before.actions-fires.length);
  const defeat=async(socket,enemy)=>{
   const payment=await socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
   assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
   const attack={id:`CART-DEFEAT-${enemy.roomEnemyId3301}`,changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]};
   const lethal=await socket.rpc('COMBAT_COMMAND',null,attack);
   assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
   return attack;
  };
  if(roster.length===2)await defeat(actor,enemies[0]);
  const waiting=await game(peer);
  assert.deepEqual(waiting.lootDeck,save.lootDeck);
  assert.deepEqual(waiting.inventory,save.inventory);
  assert.equal(waiting.gold,before.gold);
  const finisher=roster.length===2?peer:actor;
  if(finisher===peer){
   const peerTurn=await peer.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(peerTurn.type,'TURN_COMMAND_ACK',peerTurn.data.reason);
  }
  const finalAttack=await defeat(finisher,enemies.at(-1));
  const earned=await game(actor);
  assert.deepEqual(earned.lootDeck,['LT066',otherId]);
  assert.deepEqual(earned.inventory,{Aldric:[{id:itemId,key:`loot:${itemId}`,kind:'loot',qty:1}],Lyra:[]});
  assert.equal(earned.gold,before.gold+25);
  assert.equal(earned.activeEncounter320,null);
  assert.equal((await finisher.rpc('COMBAT_COMMAND',null,finalAttack)).data.duplicate,true);
  for(const socket of clients)socket.close();
  await stop(child);child=await start(dir,port);
  const {socket:rejoined}=await join('Aldric',token),restored=await game(rejoined),disk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  for(const settled of [restored,disk]){
   for(const field of ['lootDeck','inventory','printedHazardCombat1070','gold'])assert.deepEqual(settled[field],earned[field],field);
  }
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const prisonRouteCave={...caveSearchSite,can:['Forest','Hills','Mountain','Cave','Mine'],edges:{N:1,E:0,S:0,W:1}};
const prisonRouteMines={id:'L031',name:'Goblin Mines',terrain:'Mine',traits:['Underground','Goblin Mine'],
 can:['Mine','Cave','Underground','Goblin Stronghold'],edges:{N:1,E:1,S:1,W:0}};
const prisonRoutePens={id:'L023',name:'Prison Pens',terrain:'Fortress',type:'Prison',traits:['Indoor','Prison'],
 can:['Fortress','Goblin Stronghold'],edges:{N:1,E:1,S:0,W:1}};
const prisonRouteCrystal={id:'L026',name:'Crystal Cavern',terrain:'Cave',traits:['Underground','Crystal Cavern'],
 can:['Cave','Mine','Underground'],edges:{N:1,E:1,S:1,W:1}};
const prisonRouteGate={...fortressSearchSite,can:['Road','Goblin Stronghold','Fortress'],edges:{N:1,E:0,S:1,W:0}};
const prisonRouteVault={id:'L025',name:'Treasure Vault',terrain:'Fortress',traits:['Indoor','Vault'],
 can:['Fortress','Goblin Stronghold'],edges:{N:0,E:0,S:1,W:0}};
for(const scenario of [
 {site:prisonRouteCave,quest:'Q009',event:'WE003',pool:[prisonRoutePens,prisonRouteMines,prisonRouteCrystal],direction:'N',target:'L031',gain:true,rejoin:true},
 {site:prisonRouteMines,quest:'Q009',event:'WE003',pool:[prisonRoutePens],direction:'E',target:'L023',gain:true},
 {site:prisonRouteGate,quest:'Q011',event:'WE004',pool:[prisonRouteVault],direction:'N',target:'L025',gain:true},
 {site:prisonRouteCave,quest:'Q009',event:'WE003',pool:[prisonRouteCrystal],direction:'N',target:'L026'},
 {site:prisonRouteCave,quest:'Q009',event:'WE003',pool:[prisonRoutePens],direction:'N',unavailable:true},
 {site:lookoutSearchSite,quest:'Q009',event:'WE003',pool:[prisonRouteCrystal],ineligible:true},
])test(`SD096 paid Hidden Prison Route from ${scenario.site.name} to ${scenario.target??'no eligible Location'}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-hidden-prison-route-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-HIDDEN-PRISON-ROUTE',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD096',site:scenario.site},scenario.quest,scenario.event);
  g.pool=scenario.pool;g.encDeck=regionalEncounterCards.catalog(g).filter(card=>card.id==='EN001');g.encDiscard=[];
  g.campaign.questStatus.Q010='Completed';
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD096']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  if(scenario.ineligible){
   assert.equal(draw.data.result.noEligible,true);assert.equal(read().game.tiles['0,0'].searchCount,0);
   assert.deepEqual(read().game.pool.map(tile=>tile.id),scenario.pool.map(tile=>tile.id));
   return;
  }
  assert.equal(draw.data.result.pending.card.id,'SD096');assert.equal(draw.data.turn.actions.Aldric,0);
  const before=read(),command={id:'hidden-route-resolve',hiddenPrisonDirection1061:scenario.direction};
  const opened=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
  if(scenario.unavailable){
   assert.equal(opened.data.result.hiddenPrisonRoute1061,'unavailable');
   const {game}=read();assert.equal(game.actions,0);assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(Object.keys(game.tiles),['0,0']);assert.deepEqual(game.pool.map(tile=>tile.id),scenario.pool.map(tile=>tile.id));
   t.diagnostic(JSON.stringify({site:scenario.site.id,unavailable:true,actions:[1,0,0],mapUnchanged:true}));
   return;
  }
  assert.equal(opened.data.result.hiddenPrisonRoute1061,'place');
  assert.equal(opened.data.result.pending.tile.id,scenario.target);
  assert.equal(opened.data.turn.actions.Aldric,0);assert.deepEqual(Object.keys(read().game.tiles),['0,0']);
  const staged=read();
  assert.equal(staged.game.tiles['0,0'].searchCount,0);assert.deepEqual(staged.game.searchDeck,[]);
  assert.equal(staged.explorationAuthority3305.pendingByHero.Aldric.hiddenPrisonRouteSearch1061.card.id,'SD096');
  assert.deepEqual(staged.explorationAuthority3305.pendingByHero.Aldric.skipped.map(tile=>tile.id),scenario.rejoin?['L023']:[]);
  if(scenario.rejoin){
   actor.close();peer.close();await stop(child);await open();
   const restored=(await actor.canonical()).data;
   assert.equal(restored.explorationAuthority3305.pendingByHero.Aldric.tile.id,scenario.target);
   assert.equal(restored.explorationAuthority3305.pendingByHero.Aldric.hiddenPrisonRoute1061,scenario.direction);
   assert.equal(restored.explorationAuthority3305.pendingByHero.Aldric.hiddenPrisonRouteSearch1061.card.id,'SD096');
   assert.equal(restored.game.tiles['0,0'].searchCount,0);assert.deepEqual(restored.game.searchDeck,[]);
  }
  const rules=require('../server/scout-kit-explore-1061.js');
  const place=rules.legalPlacements(staged.game,'Aldric',opened.data.result.pending.tile,scenario.direction)[0];
  assert.ok(place);
  const finish={id:'hidden-route-place',tileId:scenario.target,...place};
  if(scenario.rejoin){
   const wrong=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{...finish,id:'hidden-route-wrong-edge',x:1,y:0});
   assert.equal(wrong.type,'EXPLORATION_COMMAND_REJECTED');
   const direct=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DIRECT_PLACE',{...finish,id:'hidden-route-skip-draw',tileId:'L026'});
   assert.equal(direct.type,'EXPLORATION_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',finish);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.equal((await peer.canonical()).data.game.actions,0);assert.deepEqual(Object.keys(read().game.tiles),['0,0']);
    assert.equal(read().game.tiles['0,0'].searchCount,0);assert.deepEqual(read().game.searchDeck,[]);
    assert.equal(read().explorationAuthority3305.pendingByHero.Aldric.hiddenPrisonRouteSearch1061.card.id,'SD096');
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',finish);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.equal(done.data.result.placed.tile.id,scenario.target);
  const actualGain=Number(!!scenario.gain);
  assert.deepEqual(done.data.result.searchStats1061,{name:'Hidden Prison Route',damage:[],actions:actualGain});
  assert.equal(done.data.turn.actions.Aldric,actualGain);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',finish)).data.duplicate,true);
  const tileKey=`${place.x},${place.y}`;
  const reveal=await actor.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey});
  assert.equal(reveal.type,'EXPLORATION_COMMAND_ACK',reveal.data.reason);
  const {game}=read();
  assert.equal(game.actions,actualGain);assert.equal(game.tiles[tileKey].revealResolved,true);
  assert.notEqual(game.tiles[tileKey].visited,true);assert.equal(game.tiles[tileKey].revealingHero33627,'Aldric');
  assert.deepEqual(game.hero,{x:0,y:0});assert.equal(game.tiles['0,0'].searchCount,1);
  assert.deepEqual(game.searchDeck.map(card=>card.id),['SD096']);
  assert.deepEqual(game.encDeck,before.game.encDeck);assert.deepEqual(game.encDiscard,before.game.encDiscard);
  assert.deepEqual(game.pool.map(tile=>tile.id).sort(),scenario.pool.filter(tile=>tile.id!==scenario.target).map(tile=>tile.id).sort());
  assert.equal(read().explorationAuthority3305.pendingByHero.Aldric,undefined);
  t.diagnostic(JSON.stringify({site:scenario.site.id,placed:scenario.target,rotation:place.edges,direction:scenario.direction,
   actions:[1,0,0,actualGain],searches:1,visited:false,originUnchanged:true,encounterDeckUnchanged:true,
   searchCount:[0,1],physicalSearchCard:['held','returned'],
   skipped:staged.explorationAuthority3305.pendingByHero.Aldric.skipped.map(tile=>tile.id),
   ...(scenario.rejoin?{restoredDraw:true,invalidEdgeRejected:true,alternateDirectPlacementRejected:true,rollback:true}:{})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Wolf Pack room awards the one physical Wolf Fang after both spawned Wolves and keeps the result across rejoin',{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-wolf-pack-')),port=await freePort(),room='WOLF-PACK-LOOT',sockets=[];
 const save=fixture();
 const printed=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN004');
 assert.ok(printed);
 save.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],edges:{N:1,E:1,S:1,W:1},enemies:[]};
 save.encDeck=[{...printed,fixedSeverity:3}];save.encDiscard=[];save.activeEncounter320=null;
 save.lootDeck=['LT041','LT001','LT080','LT084'];save.lootDiscard=[];save.inventory.Aldric=[];save.inventory.Lyra=[];
 fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const game=async socket=>(await socket.canonical()).data.game;
 try{
  child=await start(dir,port);
  const {socket:actor,token}=await join('Aldric'),{socket:peer}=await join('Lyra');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN004');
  const encounterSerial33621=draw.data.result.pending.encounterSerial33621;
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621})).type,'EXPLORATION_COMMAND_REJECTED');
  const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const before=await game(peer),enemies=before.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(enemy=>enemy.workbookId),['E020','E020']);
  const [receipt]=Object.values(before.beastEncounterRewards1061);
  assert.equal(receipt.stage,'combat');
  assert.deepEqual(before.lootDeck,['LT041','LT001','LT080','LT084']);
  const kill=(enemy,id)=>({id,changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]});
  const first=await actor.rpc('COMBAT_COMMAND',null,kill(enemies[0],'WOLF-ONE'));
  assert.equal(first.type,'COMBAT_COMMAND_ACK',first.data.reason);
  assert.deepEqual((await game(peer)).lootDeck,before.lootDeck);
  const action=kill(enemies[1],'WOLF-TWO'),last=await actor.rpc('COMBAT_COMMAND',null,action);
  assert.equal(last.type,'COMBAT_COMMAND_ACK',last.data.reason);
  const after=await game(peer),fang={id:'LT080',kind:'loot',key:'loot:LT080',qty:1};
  assert.deepEqual(after.lootDeck,['LT041','LT001','LT084']);
  assert.deepEqual(after.inventory.Aldric,[fang]);
  assert.deepEqual(after.inventory.Lyra,[]);
  assert.equal(after.gold,before.gold);
  assert.equal(after.activeEncounter320,null);
  assert.deepEqual(after.beastEncounterRewards1061[receipt.id].reward,{choice:'loot',gold:0,lootIds:['LT080']});
  assert.equal((await actor.rpc('COMBAT_COMMAND',null,action)).data.duplicate,true);
  for(const socket of sockets)socket.close();
  await stop(child);child=await start(dir,port);
  const {socket:restored}=await join('Aldric',token);
  assert.equal((await restored.rpc('COMBAT_COMMAND',null,action)).data.duplicate,true);
  const rejoined=await game(restored);
  assert.deepEqual(rejoined.lootDeck,['LT041','LT001','LT084']);
  assert.deepEqual(rejoined.inventory.Aldric,[fang]);
  assert.equal(rejoined.beastEncounterRewards1061[receipt.id].stage,'resolved');
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const {severity,roster,item,other,name} of [
 {severity:1,roster:['E020','E001'],item:'LT075',other:'LT078',name:'Raider War Paint'},
 {severity:3,roster:['E020','E007'],item:'LT078',other:'LT075',name:'LT078 Captain Crest'},
 {severity:7,roster:['E007','E029','E001','E001'],item:'LT082',other:'LT084',name:'LT082 Thick Beast Hide'},
])test(`Beastmaster Hunt room settles 35 Gold and ${name} once after its ${severity===7?'four':'two'} actual spawned defeats`,{timeout:20000},async()=>{
 const W=require('../public/enemy-world-v1074.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-beastmaster-')),port=await freePort(),room='BEASTMASTER-LOOT',sockets=[];
 const file=path.join(dir,room+'.json'),save=fixture();
 const printed=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN025');
 assert.ok(printed);
 save.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],edges:{N:1,E:1,S:1,W:1},enemies:[]};
 save.encDeck=[{...printed,fixedSeverity:severity}];save.encDiscard=[];save.activeEncounter320=null;
 const extraCopy=item==='LT082'?[item]:[];
 save.lootDeck=[other,item,...extraCopy];save.lootDiscard=[];save.inventory.Aldric=[];save.inventory.Lyra=[];
 if(severity===7){
  save.actions=4;
  save.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
   actions:{Aldric:4,Lyra:0},started:{Aldric:true,Lyra:false},passed:{},startSeqByHero:{Aldric:1,Lyra:0},activationSeq:1,seq:1};
 }
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const game=async socket=>(await socket.canonical()).data.game;
 try{
  child=await start(dir,port);
  const {socket:actor,token}=await join('Aldric'),{socket:peer}=await join('Lyra');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN025');
  assert.equal(draw.data.result.pending.severity,severity);
  const encounterSerial33621=draw.data.result.pending.encounterSerial33621;
  const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  const before=await game(peer),enemies=before.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(enemy=>enemy.workbookId).sort(),[...roster].sort());
  const [receipt]=Object.values(before.beastEncounterRewards1061),award={id:item,kind:'loot',key:`loot:${item}`,qty:1};
  assert.equal(receipt.tags.includes('Elite Goblin'),severity>=3);
  assert.equal(receipt.tags.includes('Large Beast'),severity===7);
  assert.equal(receipt.stage,'combat');assert.equal(before.gold,save.gold);assert.deepEqual(before.lootDeck,save.lootDeck);
  const paid=async()=>assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'})).type,'TURN_COMMAND_ACK');
  const kill=(enemy,id)=>({id,sourceHash1074:W.C.source.sha256,changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}],
   enemyEvents1074:[{enemyId:enemy.roomEnemyId3301,incoming:enemy.hp,afterDamage:enemy.hp,beforeState:enemy.enemyState1074||{},
    attack:{attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:id+'-hit'}}]});
  const matched=enemies.find(enemy=>enemy.workbookId===(severity===7?'E029':'E020'));
  const defeatOrder=[matched,...enemies.filter(enemy=>enemy!==matched)];
  let mid=before;
  for(const [index,target] of defeatOrder.slice(0,-1).entries()){
   await paid();
   const enemy=mid.tiles['0,0'].enemies.find(enemy=>enemy.roomEnemyId3301===target.roomEnemyId3301);
   const defeated=await actor.rpc('COMBAT_COMMAND',null,kill(enemy,`HUNT-DEFEAT-${index}`));
   assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
   mid=await game(peer);
   assert.equal(mid.gold,before.gold);
   assert.deepEqual(mid.lootDeck,before.lootDeck);
   assert.deepEqual(mid.inventory.Aldric,[]);
  }
  assert.equal(mid.tiles['0,0'].enemies.length,1);
  const [remaining]=mid.tiles['0,0'].enemies;
  await paid();
  const action=kill(remaining,'HUNT-GOBLIN');
  assert.equal((await peer.rpc('COMBAT_COMMAND',null,action)).type,'COMBAT_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  assert.match((await actor.rpc('COMBAT_COMMAND',null,action)).data.reason,/Encounter combat could not be saved/);
  fs.rmdirSync(file+'.tmp');
  const rolledBack=await game(actor);
  assert.equal(rolledBack.gold,before.gold);
  assert.deepEqual(rolledBack.lootDeck,before.lootDeck);
  const last=await actor.rpc('COMBAT_COMMAND',null,action);
  assert.equal(last.type,'COMBAT_COMMAND_ACK',last.data.reason);
  const after=await game(peer);
  assert.equal(after.gold,before.gold+35);assert.deepEqual(after.lootDeck,[other,...extraCopy]);
  assert.deepEqual(after.inventory.Aldric,[award]);assert.deepEqual(after.inventory.Lyra,[]);
  assert.equal(after.activeEncounter320,null);
  assert.deepEqual(after.beastEncounterRewards1061[receipt.id].reward,{choice:'loot',gold:35,lootIds:[item]});
  assert.ok(after.campaign.defeatedEnemyNames.includes(W.C.get(roster[1]).name));
  const gold=after.goldLedger1067.entries.at(-1);
  assert.equal(gold.delta,35);assert.equal(gold.source,'Encounter reward');assert.equal(gold.cardId,'EN025');
  assert.equal((await actor.rpc('COMBAT_COMMAND',null,action)).data.duplicate,true);
  for(const socket of sockets)socket.close();
  await stop(child);child=await start(dir,port);
  const {socket:restored}=await join('Aldric',token);
  assert.equal((await restored.rpc('COMBAT_COMMAND',null,action)).data.duplicate,true);
  const fresh=await game(restored);
  assert.equal(fresh.gold,after.gold);assert.deepEqual(fresh.lootDeck,after.lootDeck);
  assert.deepEqual(fresh.inventory.Aldric,[award]);assert.deepEqual(fresh.goldLedger1067,after.goldLedger1067);
  assert.deepEqual(fresh.beastEncounterRewards1061[receipt.id].reward,after.beastEncounterRewards1061[receipt.id].reward);
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('room Travel draws Warg Hunt and Bear Territory only on their printed Terrain and retains skipped copies, including Beastmaster Hunt',{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-beast-terrain-')),port=await freePort();
 const scenarios=[
  {tile:{id:'L009',name:'Rocky Pass',terrain:'Hills',type:'Pass'},order:['EN005','EN014'],expected:'EN014'},
  {tile:{id:'L047',name:'Merchant Caravan',terrain:'Road',type:'Caravan'},order:['EN014','EN005'],expected:'EN005'},
  {tile:{id:'L001',name:'Forest Path',terrain:'Forest',type:'Trail'},order:['EN005','EN014'],expected:'EN005'},
  {tile:{id:'L026',name:'Crystal Cavern',terrain:'Cave',type:'Cavern'},order:['EN005','EN014'],expected:'EN014'},
  {tile:{id:'L012',name:'Cave Entrance',terrain:'Cave',type:'Cave Entrance'},order:['EN005','EN014'],expected:null},
  {quest:'Q002',tile:{id:'L003',name:'Woodland Clearing',terrain:'Forest',type:'Clearing'},order:['EN025','EN019'],expected:'EN025'},
  {quest:'Q002',tile:{id:'L047',name:'Merchant Caravan',terrain:'Road',type:'Caravan'},order:['EN025','EN019'],expected:'EN025'},
  {quest:'Q003',tile:{id:'L017',name:'Fallen Watchtower',terrain:'Ruins',type:'Watchtower'},order:['EN025','EN022'],expected:'EN022'},
  {quest:'Q003',tile:{id:'L017',name:'Fallen Watchtower',terrain:'Ruins',type:'Watchtower'},order:['EN025'],expected:null},
 ];
 for(const [i,{tile,order,quest}] of scenarios.entries()){
  const state=fixture();
  if(quest)Object.assign(state.campaign,{currentQuest:quest,questStatus:{[quest]:'Available'}});
  state.tiles={'0,0':{...tile,enc:!!quest,visited:!quest,revealed:true,revealResolved:true,enemies:[]}};
  state.encDeck=order.map(id=>({...regionalEncounterCards.catalog(state).find(card=>card.id===id),uid:id+'-physical',fixedSeverity:2}));
  state.encDiscard=[];state.activeEncounter320=null;
  fs.writeFileSync(path.join(dir,`BEAST-TERRAIN-${i}.json`),JSON.stringify({state:{game:state,adventureStarted32723:true}}));
 }
 let child;
 try{
  child=await start(dir,port,{confirmListeningChild:true});
  for(const [i,{tile,order,expected,quest}] of scenarios.entries())await t.test(
   quest?`EN025 ${quest} ${tile.name} ${expected??'without an eligible Encounter'}`:tile.name,async()=>{
   const room=`BEAST-TERRAIN-${i}`,file=path.join(dir,room+'.json');
   const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');
   try{
    for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
    const claimed=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
    assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
    const before=read();
    const drawn=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
     source:quest?'First Visit':'Travel',origin:{x:0,y:0,hero:'Aldric',...(quest?{firstVisitTileKey:'0,0'}:{})},
    });
    if(expected){
     assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
     assert.equal(drawn.data.result.pending.card.uid,expected+'-physical');
    }else{
     assert.equal(drawn.type,'EXPLORATION_COMMAND_REJECTED');
     assert.match(drawn.data.reason,/No eligible Travel Encounter/);
     assert.deepEqual(read(),before);
    }
    const remaining=order.filter(id=>id!==expected).map(id=>id+'-physical');
    for(const state of [read(),(await peer.canonical()).data.game]){
     assert.deepEqual(state.encDeck.map(card=>card.uid),remaining);
     assert.deepEqual(state.encDiscard,[]);
    }
   }finally{actor.close();peer.close();}
  });
 }finally{await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

function earnedForgeActions(){
 const loot=(id,qty)=>({id,kind:'loot',key:`loot:${id}`,qty});
 const tile=(id,name,terrain,edges,{visited=true,traits=[],type=terrain,enc=false}={})=>({
  id,name,terrain,edges,visited,traits,type,enc,revealResolved:true,revealed:true,searchCount:0,searchLimit:1,enemies:[]});
 const ack=(packet,type)=>{
  assert.equal(packet.type,`${type}_ACK`,packet.data.reason);
  return packet.data;
 };
 const move=async(socket,hero,id,to)=>{
  ack(await socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{id:`${id}-pay`,delta:-1}),'TURN_COMMAND');
  ack(await socket.rpc('HERO_COMMAND',null,{id,changes:[{hero,to}]}),'HERO_COMMAND');
 };
 const search=async(socket,tileKey,id,expected,actions)=>{
  const started=ack(await socket.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey,eligibleCardIds:[id]}),'EXPLORATION_COMMAND');
  assert.equal(started.result.pending.card.id,id);
  assert.equal(started.turn.actions[started.result.pending.hero],actions);
  const result=ack(await socket.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{canonicalHiddenCache1061:id==='SD001'}),'EXPLORATION_COMMAND').result;
  if(id==='SD001')assert.deepEqual([result.hiddenCacheReward.itemId],expected);
  else assert.deepEqual(result.searchGoldReward.loot,expected);
 };
 const stage=(quest,event,day,tiles,extra)=>g=>{
  Object.assign(g,{hero:{x:0,y:0},tiles,activeHero:'Aldric',turnHero:'Aldric',passedHeroes32521:{},actions:3});
  Object.assign(g.lyra,{x:0,y:0,actions:3});
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,day,downtime:false,
   afterQuestExplore32920:{active:false}});
  g.campaign.questStatus[quest]='Available';
  extra?.(g);
 };
 return {loot,tile,ack,move,search,stage};
}

async function craftEarnedSkullcrusher({resume,read,file,t}){
 const recipes=require('../public/downtime-rules-33622.js');
 const {loot,tile,ack,move,search,stage}=earnedForgeActions();
 const webs=regionalEncounterCards.catalog({}).find(card=>card.id==='EN012');
 let {actor,peer}=await resume(stage('Q009','WE003',3,{
  '0,0':tile('L026','Crystal Cavern','Cave',{E:1}),
  '1,0':tile('L033','Lava Vent','Cave',{W:1},{visited:false,type:'Volcanic Cavern',traits:['Underground','Volcanic'],enc:true}),
 },g=>{g.campaign.questStatus.Q003='Completed';g.encDeck=[{...webs,fixedSeverity:1}]}));
 ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
 await move(actor,'Aldric','enter-lava-vent',{x:1,y:0});
 assert.deepEqual((await read(peer)).inventory.Aldric,[loot('LT088',1)],'Lava Vent entry');
 const visit=ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
  source:'First Visit',origin:{x:1,y:0,firstVisitTileKey:'1,0'}}),'EXPLORATION_COMMAND').result.pending;
 assert.equal(visit.card.id,'EN012');
 assert.equal(visit.severity,1);
 const encounterSerial33621=visit.encounterSerial33621;
 const vent=ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621}),'EXPLORATION_COMMAND');
 assert.equal(vent.result.firstVisitCache1061.stage,'ready');
 assert.deepEqual((await read(peer)).inventory.Aldric,[loot('LT088',1),loot('LT040',1)],'source-matched Spider Webs Loot');
 ack(await actor.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{
  feature:'L033',action:'choose',option:0,target:'Aldric'}),'MECHANICS_COMMAND');
 const deposit=ack(await actor.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{
  feature:'L033',action:'deposit',option:'obsidian',encounterSerial33621}),'MECHANICS_COMMAND').result.reward;
 assert.deepEqual(deposit,{name:'Obsidian Deposit',choice:'obsidian',itemIds:['LT040']});
 const obsidian=await read(peer);
 assert.deepEqual(obsidian.inventory.Aldric,[loot('LT088',1),loot('LT040',2)]);
 assert.deepEqual(obsidian.lootDeck,[...Array(6).fill('LT039'),'LT040']);

 ({actor,peer}=await resume(stage('Q011','WE004',6,{
  '0,0':tile('L020','Goblin Fortress Gate','Fortress',{E:1,W:1},{traits:['Outdoor','Fortress']}),
  '1,0':tile('L021','Goblin Throne Room','Fortress',{W:1}),
  '-1,0':tile('L025','Treasure Vault','Fortress',{E:1},{traits:['Indoor','Vault'],type:'Vault'}),
 },g=>{g.campaign.questStatus.Q009='Completed';g.searchDeck=[{id:'SD028'},{id:'SD001'},{id:'SD001'}];
  Object.assign(g.lyra,{x:-1,y:0});g.encDeck=[]})));
 ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
 await search(actor,'0,0','SD028',['LT039','LT039'],2);
 await move(actor,'Aldric','fortress-gate-to-throne-room',{x:1,y:0});
 await search(actor,'1,0','SD001',['LT039'],0);
 ack(await actor.rpc('TURN_COMMAND','PASS'),'TURN_COMMAND');
 ack(await peer.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
 await search(peer,'-1,0','SD001',['LT039'],2);
 const steel=await read(peer);
 assert.deepEqual(steel.inventory,{Aldric:[loot('LT088',1),loot('LT040',2),loot('LT039',3)],Lyra:[loot('LT039',1)]});
 assert.deepEqual(steel.lootDeck,['LT039','LT039','LT040']);
 assert.equal(steel.gold,obsidian.gold+25);

 ({actor,peer}=await resume(stage('Q025','WE009',10,{
  '0,0':tile('L089','High Forge','Urban',{},{type:'Forge District',traits:['Ironspine','Forge','Industrial']}),
 },g=>{
  const end={quest:'Q025',event:'WE009',day:9,outcome:'Completed'};
  Object.assign(g.campaign,{downtime:true,history:[end],lastQuestOutcome:end,afterQuestExploreDismissed32920:{Q025:true},
   serviceAccess:{L089:true},c3SavedFacilities:{L089:true},professionMastery3280:{Blacksmithing:7},factionReputation3342:{}});
  g.campaign.questStatus.Q011=g.campaign.questStatus.Q025='Completed';
 })));
 const forge=await read(peer),token=recipes.token(forge),inputs=[['LT039',4],['LT088',1],['LT040',2]];
 const craft={id:'forge-earned-skullcrusher',type:'CraftRecipe',recipeId:'CR039',token};
 const printed=recipes.recipe('CR039');
 assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId],
  ['Blacksmithing','IV','Master Forge',6,150,'EQ025']);
 assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),inputs);
 assert.equal(recipes.availableTool(forge,'Aldric','Master Forge')?.id,'L089');
 ack(await actor.rpc('DOWNTIME_COMMAND','ACTIVITY',{type:'Craft',token}),'DOWNTIME_COMMAND');
 assert.match((await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...craft,id:'skullcrusher-before-trade'})).data.reason,/Missing Steel Ingot: 3\/4/);
 const packet=await peer.wait(peer.send('REQUEST_RESOURCE_STATE',{}),row=>row.type==='RESOURCE_STATE');
 const {lore,evidence,partyResources1058,goldLedger1067,...resources}=structuredClone(packet.data.resources);
 assert.deepEqual(resources.inventory.Lyra.splice(0,1),[loot('LT039',1)]);
 resources.inventory.Aldric.find(item=>item.id==='LT039').qty++;
 ack(await peer.rpc('RESOURCE_COMMAND',null,{baseSeq:packet.data.seq,reason:'inventory-trade',resources}),'RESOURCE_COMMAND');
 const ready=await read(peer);
 for(const [mutate,error] of [
  [trial=>{trial.campaign.professionMastery3280.Blacksmithing=4},/Blacksmithing Tier IV/],
  [trial=>{trial.campaign.facilityChanges={L089:{disabled:['Master Forge']}}},/Requires Master Forge/],
  [trial=>{trial.equipmentDecks.Epic=[]},/one available card/],
  [trial=>{trial.gold=144},/Gold 144\/145/],
 ]){
  const trial=structuredClone(ready);mutate(trial);
  const before=structuredClone(trial);
  assert.match(recipes.craft(trial,'Aldric','CR039').error,error);
  assert.deepEqual(trial,before);
 }
 assert.match((await peer.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...craft,hero:'Aldric'})).data.reason,/own connected Hero/);
 fs.mkdirSync(file+'.tmp');
 try{
  assert.match((await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',craft)).data.reason,/could not be saved/);
  assert.deepEqual(await read(peer),ready);
 }finally{fs.rmdirSync(file+'.tmp');}
 const receipt=ack(await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',craft),'DOWNTIME_COMMAND').result;
 assert.equal(receipt.goldSpent,145);
 assert.equal(receipt.forgeDiscount,5);
 assert.deepEqual(receipt.materials.map(({id,qty})=>[id,qty]),inputs);
 const output={id:'EQ025',key:'equipment:EQ025',kind:'equipment',qty:1};
 const economy=state=>({inventory:state.inventory,deck:state.lootDeck,discard:state.lootDiscard,
  gold:state.gold,stock:state.equipmentDecks.Epic,actions:state.roomAuthority3300.actions});
 const expected={...economy(ready),inventory:{Aldric:[output],Lyra:[]},stock:[],gold:ready.gold-145,
  discard:[...ready.lootDiscard,...inputs.flatMap(([id,qty])=>Array(qty).fill(id))]};
 assert.deepEqual(economy(await read(peer)),expected);
 assert.deepEqual(economy(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
 ({actor,peer}=await resume());
 const replay=ack(await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',craft),'DOWNTIME_COMMAND');
 assert.equal(replay.duplicate,true);
 assert.deepEqual(replay.result,receipt);
 assert.deepEqual(economy(await read(peer)),expected);
 t.diagnostic('The same saved room earns a real Bear Territory Paw, the Q009 Lava Vent Spider Webs Loot and Obsidian Deposit, and four Q011 Fortress Steel Ingots. Travel, route clearance and mastery are staged checkpoints. All final ingredients are earned before the actual High Forge craft.');
 t.diagnostic(JSON.stringify({deposit,encounter:visit.card.id,inputs,receipt,expected,checkpoints:['Q003','Q009','Q011','Q025'],restarted:true}));
}

for(const [trophy,name,forge] of [['LT088','Cave Bear Paw'],['LT082','Thick Beast Hide'],['LT088','Cave Bear Paw',true]])test(forge?
 'CR039 room earns every material and saves one paid Skullcrusher at the Master Forge':
 `Bear Territory room draws one physical ${name} after both enemies and saves the owner’s choice exactly once`,{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-bear-territory-'));
 const port=await freePort(),room='BEAR-TERRITORY-LOOT',sockets=[];
 const file=path.join(dir,room+'.json'),save=fixture();
 const card=require('../public/encounter-deck-rules-33624.js').catalog({}).find(row=>row.id==='EN014');
 const baseBear=require('../server/encounter-core-enemies-v1070.js').E025;
 const W=require('../public/enemy-world-v1074.js');
 assert.equal(card.reward,'30 Gold or 1 Loot draw');
 save.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],edges:{N:1,E:1,S:1,W:1},enemies:[]};
 save.encDeck=[{...card,fixedSeverity:7}];save.encDiscard=[];save.activeEncounter320=null;
 const extraCopy=trophy==='LT082'?[trophy]:[];
 const preserved=forge?[...Array(6).fill('LT039'),...Array(3).fill('LT040')]:['LT084','LT001',...extraCopy];
 save.lootDeck=forge?[trophy,...preserved]:['LT084',trophy,'LT001',...extraCopy];save.lootDiscard=[];
 if(forge){
  save.gold=200;save.equipmentDecks={Epic:['EQ025']};
  Object.assign(save.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
  delete save.campaign.q002;
 }
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,m=>m.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const game=async socket=>(await socket.canonical()).data.game;
 let child;
 try{
  child=await start(dir,port);
  const {socket:actor,token}=await join('Aldric'),{socket:peer,token:peerToken}=await join('Lyra');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN014');
  const encounterSerial33621=draw.data.result.pending.encounterSerial33621;
  const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  let state=await game(peer);
  const enemies=state.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(enemy=>enemy.workbookId),['E025','E020']);
  assert.equal(enemies[0].hp,baseBear.hp);
  const [receipt]=Object.values(state.beastEncounterRewards1061);
  assert.equal(receipt.stage,'combat');
  assert.deepEqual(state.lootDeck,save.lootDeck);
  const claim=(socket,choice,id)=>socket.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',{receipt:receipt.id,choice,...(id?{id}:{})});
  const kill=async(enemy,id)=>{
   assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'})).type,'TURN_COMMAND_ACK');
   const enemyId=enemy.roomEnemyId3301;
   return actor.rpc('COMBAT_COMMAND',null,{id,sourceHash1074:W.C.source.sha256,changes:[{enemyId,hpDelta:-enemy.hp,remove:true}],
    enemyEvents1074:[{enemyId,incoming:enemy.hp,afterDamage:enemy.hp,beforeState:enemy.enemyState1074||{},
     attack:{attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:id+'-hit'}}]});
  };
  assert.equal((await claim(actor,'loot')).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await kill(enemies[0],'BEAR-KILL')).type,'COMBAT_COMMAND_ACK');
  assert.equal((await claim(actor,'gold')).type,'MECHANICS_COMMAND_REJECTED');
  assert.equal((await kill(enemies[1],'WOLF-KILL')).type,'COMBAT_COMMAND_ACK');
  state=await game(peer);
  assert.equal(state.beastEncounterRewards1061[receipt.id].stage,'ready');
  assert.equal(state.activeEncounter320,null);
  assert.deepEqual(state.lootDeck,save.lootDeck);
  assert.equal((await claim(peer,'loot')).type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await claim(actor,'loot','BEAR-CLAIM');
   assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(failed.data.reason,/could not be saved/i);
  }finally{fs.rmdirSync(file+'.tmp')}
  state=await game(peer);
  assert.equal(state.beastEncounterRewards1061[receipt.id].stage,'ready');
  assert.deepEqual(state.lootDeck,save.lootDeck);
  assert.deepEqual(state.inventory.Aldric,[]);
  const won=await claim(actor,'loot','BEAR-CLAIM');
  assert.equal(won.type,'MECHANICS_COMMAND_ACK',won.data.reason);
  assert.deepEqual(won.data.result.beastReward.lootIds,[trophy]);
  assert.equal((await claim(actor,'gold')).type,'MECHANICS_COMMAND_REJECTED');
  const verify=state=>{
   assert.equal(state.gold,save.gold);
   assert.deepEqual(state.lootDeck,preserved);
   assert.deepEqual(state.inventory.Aldric,[{id:trophy,kind:'loot',key:`loot:${trophy}`,qty:1}]);
   assert.deepEqual(state.inventory.Lyra,[]);
   assert.deepEqual(state.beastEncounterRewards1061[receipt.id].reward,{choice:'loot',gold:0,lootIds:[trophy]});
  };
  verify(await game(peer));
  if(forge){
   const resume=async configure=>{
    const snapshot=JSON.parse(fs.readFileSync(file,'utf8'));
    const before=structuredClone(snapshot.state.game);
    for(const socket of sockets)socket.close();
    await stop(child);
    if(configure){
     for(const key of ['roomAuthority3300','explorationAuthority3305','heroAuthority3303','phaseAuthority3311']){
      delete snapshot.state[key];delete snapshot.state.game[key];
     }
     configure(snapshot.state.game);
     fs.writeFileSync(file,JSON.stringify(snapshot));
    }
    child=await start(dir,port);
    const {socket:owner}=await join('Aldric',token),{socket:ally}=await join('Lyra',peerToken);
    const loaded=await game(ally);
    for(const key of ['inventory','lootDeck','lootDiscard','equipmentDecks','gold','beastEncounterRewards1061']){
     assert.deepEqual(loaded[key],before[key],key);
    }
    assert.equal(loaded.campaign.instanceId32537,save.campaign.instanceId32537);
    return {actor:owner,peer:ally};
   };
   await craftEarnedSkullcrusher({resume,read:game,file,t});
   return;
  }
  for(const socket of sockets)socket.close();
  await stop(child);child=await start(dir,port);
  const {socket:restored}=await join('Aldric',token);
  verify(await game(restored));
  const replay=await claim(restored,'loot','BEAR-CLAIM');
  assert.ok(replay.type==='MECHANICS_COMMAND_REJECTED'||replay.data.duplicate===true);
  verify(await game(restored));
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('CR093 room earns every material and saves one paid Fortress Plate at the Master Forge',{timeout:30000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-earned-fortress-plate-'));
 const port=await freePort(),room='EARNED-FORTRESS-PLATE',file=path.join(dir,room+'.json'),sockets=[];
 const recipes=require('../public/downtime-rules-33622.js'),world=require('../public/enemy-world-v1074.js');
 const {loot,tile,ack,move,search,stage}=earnedForgeActions();
 const hunt=regionalEncounterCards.catalog({}).find(card=>card.id==='EN005');
 const wargDeck=()=>[{...hunt,fixedSeverity:3}];
 const forest=()=>tile('L001','Forest Path','Forest',{E:1},{traits:['Outdoor','Forest'],type:'Trail'});
 const setup=fixture();
 Object.assign(setup,{gold:200,activeEncounter320:null,encDeck:wargDeck(),encDiscard:[],actions:3,tiles:{'0,0':forest()},
  equipmentDecks:{Epic:['EQ093']},lootDeck:[...Array(6).fill('LT039'),...Array(3).fill('LT100'),'LT050','LT050']});
 Object.assign(setup.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'},dwarvenSteelStock1061:3,steelIngotStock1061:6});
 delete setup.campaign.q002;
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 let child,actor,peer;
 const read=async()=>(await peer.canonical()).data.game;
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,row=>row.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,row=>row.type==='REJOIN_CREDENTIAL')).data.token};
 };
 try{
  child=await start(dir,port);
  const owner=await join('Aldric'),ally=await join('Lyra');actor=owner.socket;peer=ally.socket;
  const resume=async configure=>{
   const saved=JSON.parse(fs.readFileSync(file,'utf8'));
   const before=structuredClone(saved.state.game);
   for(const socket of sockets)socket.close();
   await stop(child);
   if(configure){
    for(const field of ['roomAuthority3300','explorationAuthority3305','heroAuthority3303','phaseAuthority3311']){
     delete saved.state[field];delete saved.state.game[field];
    }
    configure(saved.state.game);
    fs.writeFileSync(file,JSON.stringify(saved));
   }
   child=await start(dir,port);
   actor=(await join('Aldric',owner.token)).socket;peer=(await join('Lyra',ally.token)).socket;
   const loaded=await read();
   assert.equal(loaded.campaign.instanceId32537,setup.campaign.instanceId32537);
   for(const field of ['inventory','lootDeck','lootDiscard','equipmentDecks','gold','beastEncounterRewards1061']){
    assert.deepEqual(loaded[field],before[field],field);
   }
  };
  const claimTurn=async(socket=actor)=>ack(await socket.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
  const takeHide=async quantity=>{
   const before=await read(),prior=Object.keys(before.beastEncounterRewards1061||{});
   assert.equal(before.lootDeck.filter(id=>id==='LT050').length,3-quantity);
   await claimTurn();
   const visit=ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
    source:'Travel',origin:{x:0,y:0,hero:'Aldric'}}),'EXPLORATION_COMMAND').result.pending;
   assert.equal(visit.card.id,'EN005');
   ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
    encounterSerial33621:visit.encounterSerial33621}),'EXPLORATION_COMMAND');
   const encounter=await read(),[warg]=encounter.tiles['0,0'].enemies;
   assert.deepEqual(encounter.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E029']);
   const reward=Object.values(encounter.beastEncounterRewards1061).find(row=>!prior.includes(row.id));
   assert.equal(reward.cardId,'EN005');
   const claim={receipt:reward.id,choice:'loot'};
   assert.equal((await actor.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',claim)).type,'MECHANICS_COMMAND_REJECTED');
   ack(await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'}),'TURN_COMMAND');
   const enemyId=warg.roomEnemyId3301;
   ack(await actor.rpc('COMBAT_COMMAND',null,{id:`fortress-warg-defeat-${quantity}`,sourceHash1074:world.C.source.sha256,
    changes:[{enemyId,hpDelta:-warg.hp,remove:true}],enemyEvents1074:[{enemyId,incoming:warg.hp,afterDamage:warg.hp,
     beforeState:warg.enemyState1074||{},attack:{attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,
      melee:true,damageType:'Physical',eventId:`fortress-warg-hit-${quantity}`}}]}),'COMBAT_COMMAND');
   const result=ack(await actor.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',claim),'MECHANICS_COMMAND').result;
   assert.deepEqual(result.beastReward.lootIds,['LT050']);
   const earned=await read();
   assert.deepEqual(earned.inventory.Aldric,[loot('LT050',quantity)]);
   assert.equal(earned.lootDeck.filter(id=>id==='LT050').length,2-quantity);
  };
  await takeHide(1);
  await resume(stage('Q004','WE002',2,{'0,0':forest()},g=>{
   g.campaign.questStatus.Q003='Completed';g.encDeck=wargDeck();g.encDiscard=[];
  }));
  await takeHide(2);

  await resume(stage('Q009','WE003',5,{
   '0,0':tile('L018','Abandoned Mine','Mine',{E:1},{traits:['Underground','Mine']}),
   '1,0':tile('L031','Goblin Mines','Mine',{W:1},{type:'Goblin Mine',traits:['Underground','Goblin Mine']}),
  },g=>{g.campaign.questStatus.Q004='Completed';g.searchDeck=[{id:'SD001'},{id:'SD001'}];g.encDeck=[]}));
  await claimTurn();
  await search(actor,'0,0','SD001',['LT100'],2);
  await move(actor,'Aldric','fortress-mine-crossing',{x:1,y:0});
  await search(actor,'1,0','SD001',['LT100'],0);
  const bars=await read();
  assert.deepEqual(bars.inventory.Aldric,[loot('LT050',2),loot('LT100',2)]);
  assert.equal(bars.lootDeck.filter(id=>id==='LT100').length,1);

  const gate=edges=>tile('L020','Goblin Fortress Gate','Fortress',edges,{traits:['Outdoor','Fortress']});
  await resume(stage('Q010','WE004',6,{'0,0':gate({E:1})},g=>{
   g.campaign.questStatus.Q009='Completed';g.searchDeck=[{id:'SD028'}];
  }));
  await claimTurn();await search(actor,'0,0','SD028',['LT039','LT039'],2);
  assert.deepEqual((await read()).inventory.Aldric,[loot('LT050',2),loot('LT100',2),loot('LT039',2)]);
  await resume(stage('Q011','WE004',7,{
   '0,0':gate({E:1,W:1}),'1,0':tile('L021','Goblin Throne Room','Fortress',{W:1}),
   '-1,0':tile('L025','Treasure Vault','Fortress',{E:1},{traits:['Indoor','Vault'],type:'Vault'}),
  },g=>{
   g.campaign.questStatus.Q010='Completed';g.searchDeck=[{id:'SD028'},{id:'SD001'},{id:'SD001'}];
   Object.assign(g.lyra,{x:-1,y:0});
  }));
  await claimTurn();await search(actor,'0,0','SD028',['LT039','LT039'],2);
  await move(actor,'Aldric','fortress-plate-throne-crossing',{x:1,y:0});
  await search(actor,'1,0','SD001',['LT039'],0);
  ack(await actor.rpc('TURN_COMMAND','PASS'),'TURN_COMMAND');
  await claimTurn(peer);await search(peer,'-1,0','SD001',['LT039'],2);
  const earned=await read();
  assert.deepEqual(earned.inventory,{Aldric:[loot('LT050',2),loot('LT100',2),loot('LT039',5)],Lyra:[loot('LT039',1)]});
  assert.deepEqual(earned.lootDeck,['LT100']);
  assert.equal(earned.gold,250);

  await resume(stage('Q025','WE009',10,{
   '0,0':tile('L089','High Forge','Urban',{},{type:'Forge District',traits:['Ironspine','Forge','Industrial']}),
  },g=>{
   const complete={quest:'Q025',event:'WE009',day:9,outcome:'Completed'};
   Object.assign(g.campaign,{downtime:true,history:[complete],lastQuestOutcome:complete,afterQuestExploreDismissed32920:{Q025:true},
    serviceAccess:{L089:true},c3SavedFacilities:{L089:true},professionMastery3280:{Blacksmithing:7},factionReputation3342:{}});
   g.campaign.questStatus.Q011=g.campaign.questStatus.Q025='Completed';
  }));
  const forge=await read(),windowToken=recipes.token(forge);
  const command={id:'forge-earned-fortress-plate',type:'CraftRecipe',recipeId:'CR093',token:windowToken};
  const printed=recipes.recipe('CR093'),inputs=[['LT039',6],['LT100',2],['LT050',2]];
  assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId],
   ['Blacksmithing','IV','Master Forge',7,180,'EQ093']);
  assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),inputs);
  assert.equal(recipes.availableTool(forge,'Aldric','Master Forge')?.id,'L089');
  ack(await actor.rpc('DOWNTIME_COMMAND','ACTIVITY',{type:'Craft',token:windowToken}),'DOWNTIME_COMMAND');
  assert.match((await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...command,id:'fortress-plate-before-trade'})).data.reason,/Missing Steel Ingot: 5\/6/);
  const resources=await peer.wait(peer.send('REQUEST_RESOURCE_STATE',{}),row=>row.type==='RESOURCE_STATE');
  const {lore,evidence,partyResources1058,goldLedger1067,...trade}=structuredClone(resources.data.resources);
  assert.deepEqual(trade.inventory.Lyra.splice(0,1),[loot('LT039',1)]);
  trade.inventory.Aldric.find(item=>item.id==='LT039').qty++;
  ack(await peer.rpc('RESOURCE_COMMAND',null,{baseSeq:resources.data.seq,reason:'inventory-trade',resources:trade}),'RESOURCE_COMMAND');
  const ready=await read();
  for(const [mutate,error] of [
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing=4},/Blacksmithing Tier IV/],
   [trial=>{trial.campaign.facilityChanges={L089:{disabled:['Master Forge']}}},/Requires Master Forge/],
   [trial=>{trial.equipmentDecks.Epic=[]},/one available card/],
   [trial=>{trial.gold=174},/Gold 174\/175/],
  ]){
   const trial=structuredClone(ready);mutate(trial);
   const before=structuredClone(trial);
   assert.match(recipes.craft(trial,'Aldric','CR093').error,error);
   assert.deepEqual(trial,before);
  }
  assert.match((await peer.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',command)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),ready);
  }finally{fs.rmdirSync(file+'.tmp');}
  const receipt=ack(await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',command),'DOWNTIME_COMMAND').result;
  assert.equal(receipt.goldSpent,175);
  assert.equal(receipt.forgeDiscount,5);
  assert.deepEqual(receipt.materials.map(({id,qty})=>[id,qty]),inputs);
  const output={id:'EQ093',key:'equipment:EQ093',kind:'equipment',qty:1};
  const economy=g=>({inventory:g.inventory,deck:g.lootDeck,discard:g.lootDiscard,gold:g.gold,
   stock:g.equipmentDecks.Epic,actions:g.roomAuthority3300.actions});
  const expected={inventory:{Aldric:[output],Lyra:[]},deck:['LT100'],gold:75,stock:[],actions:ready.roomAuthority3300.actions,
   discard:inputs.flatMap(([id,qty])=>Array(qty).fill(id))};
  assert.deepEqual(economy(await read()),expected);
  assert.deepEqual(economy(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
  await resume();
  const replay=ack(await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',command),'DOWNTIME_COMMAND');
  assert.equal(replay.duplicate,true);
  assert.deepEqual(replay.result,receipt);
  assert.deepEqual(economy(await read()),expected);
  t.diagnostic('Same saved party earns two actual Warg Hides, two Q009 Rare Mine Bars and six Q010/Q011 Fortress Ingots. Travel, intervening victories, source decks and mastery are prepared checkpoints. All ten final inputs transfer from the printed finite Loot supply before the paid High Forge craft.');
  t.diagnostic(JSON.stringify({receipt,settled:expected,checkpoints:['Q003','Q004','Q009','Q010','Q011','Q025'],restarted:true}));
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('CR181 room earns the beast trophies and Cloth before mounting one paid Bear-Hide Padding',{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-earned-bear-padding-'));
 const port=await freePort(),room='EARNED-BEAR-PADDING',file=path.join(dir,room+'.json'),sockets=[];
 const recipes=require('../public/downtime-rules-33622.js'),world=require('../public/enemy-world-v1074.js');
 const equipment=require('../public/equipment-instances-1061.js');
 const {loot,tile,ack,move,search,stage}=earnedForgeActions();
 const encounterDeck=id=>[{...regionalEncounterCards.catalog({}).find(card=>card.id===id),fixedSeverity:3}];
 const forest=edges=>tile('L001','Forest Path','Forest',edges,{traits:['Outdoor','Forest'],type:'Trail'});
 const brook=edges=>tile('L000','Stonebrook','Village',edges,{traits:['Settlement','Safe Haven','Civilized'],type:'Settlement'});
 const approach=()=>({'0,0':brook({E:1}),'1,0':forest({W:1})});
 const inputs=[['LT082',1],['LT088',1],['LT053',1]],preparedDiscard=['LT082'];
 const setup=fixture();
 Object.assign(setup,{gold:35,activeEncounter320:null,actions:3,hero:{x:1,y:0},tiles:approach(),
  encDeck:encounterDeck('EN005'),encDiscard:[],lootDeck:['LT082','LT088','LT053','LT053'],lootDiscard:preparedDiscard});
 Object.assign(setup.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'}});
 delete setup.campaign.q002;
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 let child,actor,peer;
 const read=async()=>(await peer.canonical()).data.game;
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,row=>row.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,row=>row.type==='REJOIN_CREDENTIAL')).data.token};
 };
 try{
  child=await start(dir,port);
  const owner=await join('Aldric'),ally=await join('Lyra');actor=owner.socket;peer=ally.socket;
  const resume=async configure=>{
   const saved=JSON.parse(fs.readFileSync(file,'utf8')),before=structuredClone(saved.state.game);
   for(const socket of sockets)socket.close();
   await stop(child);
   if(configure){
    for(const field of ['roomAuthority3300','explorationAuthority3305','heroAuthority3303','phaseAuthority3311']){
     delete saved.state[field];delete saved.state.game[field];
    }
    configure(saved.state.game);
    fs.writeFileSync(file,JSON.stringify(saved));
   }
   child=await start(dir,port);
   actor=(await join('Aldric',owner.token)).socket;peer=(await join('Lyra',ally.token)).socket;
   const loaded=await read();
   assert.equal(loaded.campaign.instanceId32537,setup.campaign.instanceId32537);
   assert.deepEqual(loaded.campaign.defeatedEnemyNames,before.campaign.defeatedEnemyNames);
   for(const key of ['inventory','lootDeck','lootDiscard','equipped','gold','beastEncounterRewards1061']){
    assert.deepEqual(loaded[key],before[key],key);
   }
  };
  const earn=async(cardId,species,itemId)=>{
   const initial=await read(),known=Object.keys(initial.beastEncounterRewards1061||{});
   ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
   const visit=ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
    source:'Travel',origin:{x:1,y:0,hero:'Aldric'}}),'EXPLORATION_COMMAND').result.pending;
   assert.equal(visit.card.id,cardId);
   ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
    encounterSerial33621:visit.encounterSerial33621}),'EXPLORATION_COMMAND');
   const active=await read(),enemies=active.tiles['1,0'].enemies;
   assert.deepEqual(enemies.map(enemy=>enemy.workbookId),[species]);
   const [enemy]=enemies,reward=Object.values(active.beastEncounterRewards1061).find(row=>!known.includes(row.id));
   const claim={receipt:reward.id,choice:'loot'};
   assert.equal(reward.cardId,cardId);
   assert.equal((await actor.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',claim)).type,'MECHANICS_COMMAND_REJECTED');
   ack(await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'}),'TURN_COMMAND');
   const enemyId=enemy.roomEnemyId3301,id=`padding-${cardId}-defeat`;
   ack(await actor.rpc('COMBAT_COMMAND',null,{id,sourceHash1074:world.C.source.sha256,
    changes:[{enemyId,hpDelta:-enemy.hp,remove:true}],enemyEvents1074:[{enemyId,incoming:enemy.hp,afterDamage:enemy.hp,
     beforeState:enemy.enemyState1074||{},attack:{attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,
      melee:true,damageType:'Physical',eventId:`${id}-hit`}}]}),'COMBAT_COMMAND');
   const ready=await read();
   assert.equal(ready.beastEncounterRewards1061[reward.id].stage,'ready');
   assert.deepEqual(ready.beastEncounterRewards1061[reward.id].enemyIds,[enemyId]);
   assert.ok(!ready.tiles['1,0'].enemies.some(row=>row.roomEnemyId3301===enemyId&&row.hp>0));
   assert.equal((await peer.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',claim)).type,'MECHANICS_COMMAND_REJECTED');
   const won=ack(await actor.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',claim),'MECHANICS_COMMAND').result.beastReward;
   assert.deepEqual(won.lootIds,[itemId]);
   return {cardId,species,itemId,enemyId};
  };
  const warg=await earn('EN005','E029','LT082');
  assert.deepEqual((await read()).inventory.Aldric,[loot('LT082',1)]);
  assert.ok(!(await read()).campaign.defeatedEnemyNames.includes('Cave Bear'));
  await resume(stage('Q004','WE002',2,approach(),g=>{
   g.hero.x=1;g.campaign.questStatus.Q003='Completed';g.encDeck=encounterDeck('EN014');g.encDiscard=[];g.searchDeck=[{id:'SD001'}];
  }));
  const bear=await earn('EN014','E025','LT088');
  const trophies=await read();
  assert.ok(trophies.campaign.defeatedEnemyNames.includes('Cave Bear'));
  assert.deepEqual(trophies.inventory.Aldric,[loot('LT082',1),loot('LT088',1)]);
  await move(actor,'Aldric','padding-return-to-stonebrook',{x:0,y:0});
  await search(actor,'0,0','SD001',['LT053'],0);
  const gathered=await read();
  assert.equal(gathered.tiles['0,0'].searchCount,1);
  assert.deepEqual(gathered.inventory.Aldric,inputs.map(([id,qty])=>loot(id,qty)));
  assert.deepEqual(gathered.lootDeck,['LT053']);
  await resume(stage('Q004','WE002',3,{'0,0':brook({})},g=>{
   const finished={quest:'Q004',event:'WE002',day:2,outcome:'Completed'};
   Object.assign(g.campaign,{downtime:true,history:[finished],lastQuestOutcome:finished,
    afterQuestExploreDismissed32920:{Q004:true},serviceAccess:{L000:true},professionMastery3280:{Blacksmithing:4}});
   g.campaign.questStatus.Q004='Completed';
  }));
  const before=await read(),token=recipes.token(before),printed=recipes.recipe('CR181');
  assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId,printed.unlock],
   ['Leatherworking','III','Workbench',3,35,'Upgrade','Defeat a Cave Bear']);
  assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),inputs);
  assert.equal(recipes.availableTool(before,'Aldric','Workbench')?.id,'L000');
  ack(await actor.rpc('DOWNTIME_COMMAND','ACTIVITY',{type:'Craft',token}),'DOWNTIME_COMMAND');
  const ready=await read(),quote=recipes.craftState(ready,'Aldric','CR181');
  assert.equal(quote.error,undefined);
  assert.equal(quote.targets.length,1);
  const [target]=quote.targets;
  assert.equal(target.slot,'Armor');
  assert.equal(target.itemId,'EQ086');
  const craft={id:'mount-earned-bear-hide-padding',type:'CraftRecipe',recipeId:'CR181',token,targetReference:target.reference};
  for(const [mutate,error] of [
   [trial=>{trial.campaign.defeatedEnemyNames=['Warg']},/Defeat a Cave Bear/],
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing=2},/Blacksmithing Tier III/],
   [trial=>{trial.campaign.questStatus.Q004='Available'},/Requires Workbench/],
   [trial=>{trial.campaign.facilityChanges={L000:{disabled:['Workbench']}}},/Requires Workbench/],
   [trial=>{trial.gold=34},/Gold 34\/35/],
  ]){
   const trial=structuredClone(ready);mutate(trial);
   const unchanged=structuredClone(trial);
   assert.match(recipes.craft(trial,'Aldric','CR181',{targetReference:target.reference}).error,error);
   assert.deepEqual(trial,unchanged);
  }
  assert.match((await peer.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...craft,hero:'Aldric'})).data.reason,/own connected Hero/);
  assert.match((await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...craft,id:'padding-stale-copy',targetReference:'stale'})).data.reason,
   /selected Equipment changed/);
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',craft)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),ready);
  }finally{fs.rmdirSync(file+'.tmp');}
  const receipt=ack(await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',craft),'DOWNTIME_COMMAND').result;
  assert.equal(receipt.goldSpent,35);
  assert.deepEqual(receipt.materials.map(({id,qty})=>[id,qty]),inputs);
  const economy=g=>({inventory:g.inventory,deck:g.lootDeck,discard:g.lootDiscard,gold:g.gold,actions:g.roomAuthority3300.actions,
   armor:equipment.equippedAt(g,'Aldric','Armor')});
  const settled=economy(await read());
  assert.equal(settled.armor.id,'EQ086');
  assert.equal(settled.armor.instanceId,receipt.attachment.targetId);
  assert.deepEqual(settled.armor.attachment,{id:'CR181'});
  assert.deepEqual(settled,{...settled,inventory:{Aldric:[],Lyra:[]},deck:['LT053'],
   discard:[...preparedDiscard,...inputs.map(([id])=>id)],gold:0,actions:ready.roomAuthority3300.actions});
  assert.deepEqual(economy(JSON.parse(fs.readFileSync(file,'utf8')).state.game),settled);
  await resume();
  const replay=ack(await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',craft),'DOWNTIME_COMMAND');
  assert.equal(replay.duplicate,true);
  assert.deepEqual(replay.result,receipt);
  assert.deepEqual(economy(await read()),settled);
  t.diagnostic('The same saved room earns Thick Beast Hide from the Q003 Warg, Cave Bear Paw from the Q004 Cave Bear, and Wool Cloth from Stonebrook. The actual Cave Bear defeat unlocks Padding. Travel between quests, quest outcomes, mastery and equipped Armor are declared checkpoints. The other Hide is already in the prepared Loot discard.');
  t.diagnostic(JSON.stringify({warg,bear,cloth:{source:'SD001',location:'L000',itemId:'LT053'},receipt,settled,
   checkpoints:['Q003','Q004','Q004 Downtime'],restarted:true}));
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('CR110 room earns every material and saves one paid Dragon Lance at the Arcane Forge',{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-earned-dragon-lance-'));
 const port=await freePort(),room='EARNED-DRAGON-LANCE',file=path.join(dir,room+'.json'),sockets=[];
 const recipes=require('../public/downtime-rules-33622.js');
 const {loot,tile,ack,move,search,stage}=earnedForgeActions();
 const setup=fixture();
 const steel=Array(6).fill('LT039');
 Object.assign(setup,{gold:200,activeEncounter320:null,actions:3,searchDeck:[{id:'SD001'}],
  tiles:{'0,0':tile('L001','Forest Path','Forest',{E:1},{traits:['Outdoor','Forest'],type:'Trail'})},
  equipmentDecks:{Epic:['EQ033']},lootDeck:[...steel,'LT044','LT044','LT191','LT191']});
 Object.assign(setup.campaign,{currentQuest:'Q003',questStatus:{Q003:'Available'},steelIngotStock1061:6});
 delete setup.campaign.q002;
 fs.writeFileSync(file,JSON.stringify({state:{game:setup,adventureStarted32723:true}}));
 let child,actor,peer;
 const read=async()=>(await peer.canonical()).data.game;
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);sockets.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,row=>row.type==='ROOM_STATE');
  return {socket,token:(await socket.wait(at,row=>row.type==='REJOIN_CREDENTIAL')).data.token};
 };
 try{
  child=await start(dir,port);
  const owner=await join('Aldric'),ally=await join('Lyra');actor=owner.socket;peer=ally.socket;
  const resume=async configure=>{
   const saved=JSON.parse(fs.readFileSync(file,'utf8'));
   const before=structuredClone(saved.state.game);
   for(const socket of sockets)socket.close();
   await stop(child);
   if(configure){
    for(const field of ['roomAuthority3300','explorationAuthority3305','heroAuthority3303','phaseAuthority3311']){
     delete saved.state[field];delete saved.state.game[field];
    }
    configure(saved.state.game);
    fs.writeFileSync(file,JSON.stringify(saved));
   }
   child=await start(dir,port);
   actor=(await join('Aldric',owner.token)).socket;peer=(await join('Lyra',ally.token)).socket;
   const loaded=await read();
   assert.equal(loaded.campaign.instanceId32537,setup.campaign.instanceId32537);
   for(const field of ['inventory','lootDeck','lootDiscard','equipmentDecks','gold','firstVisitCaches1061']){
    assert.deepEqual(loaded[field],before[field],field);
   }
  };
  const claimTurn=async()=>ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
  await claimTurn();await search(actor,'0,0','SD001',['LT044'],2);
  assert.deepEqual((await read()).inventory.Aldric,[loot('LT044',1)]);
  await resume(stage('Q011','WE004',5,{
   '0,0':tile('L020','Goblin Fortress Gate','Fortress',{E:1},{traits:['Outdoor','Fortress']}),
   '1,0':tile('L021','Goblin Throne Room','Fortress',{W:1}),
  },g=>{g.campaign.questStatus.Q003='Completed';g.searchDeck=[{id:'SD028'},{id:'SD001'}]}));
  await claimTurn();await search(actor,'0,0','SD028',['LT039','LT039'],2);
  await move(actor,'Aldric','dragon-lance-throne-room',{x:1,y:0});
  await search(actor,'1,0','SD001',['LT039'],0);
  const early=await read();
  assert.deepEqual(early.inventory.Aldric,[loot('LT044',1),loot('LT039',3)]);
  assert.deepEqual(early.lootDeck,[...steel.slice(3),'LT044','LT191','LT191']);
  assert.equal(early.gold,225);

  const perch={...tile('L050',"Dragon's Perch",'Mountain',{N:1,E:0,S:1,W:1},
   {visited:false,type:'Mountain Peak',traits:['Outdoor','Mountain Peak'],enc:true}),can:['Mountain','Hills','Cliffside']};
  const q025={quest:'Q025',event:'WE009',day:6,outcome:'Completed',instance:setup.campaign.instanceId32537};
  await resume(stage('Q034','WE012',8,{
   '0,0':tile('L088','Ironhaven','Town',{E:1}),
   '1,0':{...tile('L094','Stonegate Pass','Mountain',{E:1,W:1}),can:['Mountain','Road','Mine']},
  },g=>{
   Object.assign(g.campaign.questStatus,{Q011:'Completed',Q025:'Completed'});
   g.campaign.questRewardReceipts33622={q025};
   g.campaign.history=[q025];
   g.hero={x:1,y:0};g.pool=[perch];
   const ore=regionalEncounterCards.catalog(g).find(card=>card.id==='EN049');
   g.encDeck=[{...ore,fixedSeverity:3}];g.encDiscard=[];
  }));
  await claimTurn();
  const explored=ack(await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{validTileIds:['L050']}),'EXPLORATION_COMMAND');
  assert.equal(explored.turn.actions.Aldric,2);
  const placement={tileId:'L050',x:2,y:0,edges:perch.edges};
  const wrongPlace=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{...placement,y:1});
  assert.match(wrongPlace.data.reason,/requires an open connection to Stonegate Pass/);
  const placed=ack(await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',placement),'EXPLORATION_COMMAND');
  assert.equal(placed.result.placed.tileKey,'2,0');
  await move(actor,'Aldric','dragon-lance-perch-entry',{x:2,y:0});
  const visit=ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
   source:'First Visit',origin:{x:2,y:0,firstVisitTileKey:'2,0'}}),'EXPLORATION_COMMAND').result.pending;
  assert.equal(visit.card.id,'EN049');
  const {encounterSerial33621}=visit;
  const claim={id:'dragon-lance-two-fragments',feature:'L050',action:'dragon-hoard',option:'dragon-scale',encounterSerial33621};
  assert.equal((await actor.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',claim)).type,'MECHANICS_COMMAND_REJECTED');
  const completed=ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621}),'EXPLORATION_COMMAND');
  assert.equal(completed.result.firstVisitCache1061.stage,'ready');
  assert.equal((await peer.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',claim)).type,'MECHANICS_COMMAND_REJECTED');
  const hoard=ack(await actor.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',claim),'MECHANICS_COMMAND').result.reward;
  assert.deepEqual(hoard,{name:'Ancient Dragon Hoard',choice:'dragon-scale',itemIds:['LT191','LT191']});
  assert.equal((await actor.rpc('MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',claim)).data.duplicate,true);
  const earned=await read();
  assert.deepEqual(earned.inventory.Aldric,[...early.inventory.Aldric,loot('LT191',2)]);
  assert.deepEqual(earned.lootDeck,[...steel.slice(3),'LT044']);
  assert.equal(earned.gold,235);

  await resume(stage('Q034','WE012',9,{
   '0,0':tile('L089','High Forge','Urban',{},{type:'Forge District',traits:['Ironspine','Forge','Industrial']}),
  },g=>{
   const end={quest:'Q034',event:'WE012',day:8,outcome:'Completed'};
   Object.assign(g.campaign,{downtime:true,history:[q025,end],lastQuestOutcome:end,afterQuestExploreDismissed32920:{Q034:true},
    serviceAccess:{L089:true},c3SavedFacilities:{L089:true},professionMastery3280:{Blacksmithing:7},factionReputation3342:{}});
   g.campaign.questStatus.Q034='Completed';
  }));
  const forge=await read(),windowToken=recipes.token(forge),inputs=[['LT039',3],['LT191',1],['LT044',1]];
  const command={id:'craft-earned-dragon-lance',type:'CraftRecipe',recipeId:'CR110',token:windowToken};
  const printed=recipes.recipe('CR110');
  assert.deepEqual([printed.profession,printed.tier,printed.tool,printed.actions,printed.gold,printed.resultId],
   ['Blacksmithing','IV','Arcane Forge',6,205,'EQ033']);
  assert.deepEqual(printed.materials.map(({id,qty})=>[id,qty]),inputs);
  assert.equal(recipes.availableTool(forge,'Aldric','Arcane Forge')?.id,'L089');
  ack(await actor.rpc('DOWNTIME_COMMAND','ACTIVITY',{type:'Craft',token:windowToken}),'DOWNTIME_COMMAND');
  const ready=await read();
  for(const [mutate,error] of [
   [trial=>{trial.campaign.professionMastery3280.Blacksmithing=4},/Blacksmithing Tier IV/],
   [trial=>{delete trial.campaign.questRewardReceipts33622},/Requires Arcane Forge/],
   [trial=>{trial.campaign.facilityChanges={L089:{disabled:['Arcane Forge']}}},/Requires Arcane Forge/],
   [trial=>{trial.equipmentDecks.Epic=[]},/one available card/],
   [trial=>{trial.gold=199},/Gold 199\/200/],
  ]){
   const trial=structuredClone(ready);mutate(trial);
   const before=structuredClone(trial);
   assert.match(recipes.craft(trial,'Aldric','CR110').error,error);
   assert.deepEqual(trial,before);
  }
  assert.match((await peer.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',{...command,hero:'Aldric'})).data.reason,/own connected Hero/);
  fs.mkdirSync(file+'.tmp');
  try{
   assert.match((await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',command)).data.reason,/could not be saved/);
   assert.deepEqual(await read(),ready);
  }finally{fs.rmdirSync(file+'.tmp');}
  const receipt=ack(await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',command),'DOWNTIME_COMMAND').result;
  assert.equal(receipt.goldSpent,200);
  assert.equal(receipt.forgeDiscount,5);
  assert.deepEqual(receipt.materials.map(({id,qty})=>[id,qty]),inputs);
  const output={id:'EQ033',key:'equipment:EQ033',kind:'equipment',qty:1};
  const economy=g=>({inventory:g.inventory,deck:g.lootDeck,discard:g.lootDiscard,gold:g.gold,
   stock:g.equipmentDecks.Epic,actions:g.roomAuthority3300.actions});
  const expected={inventory:{Aldric:[loot('LT191',1),output],Lyra:[]},deck:earned.lootDeck,gold:35,stock:[],actions:ready.roomAuthority3300.actions,
   discard:inputs.flatMap(([id,qty])=>Array(qty).fill(id))};
  assert.deepEqual(economy(await read()),expected);
  assert.deepEqual(economy(JSON.parse(fs.readFileSync(file,'utf8')).state.game),expected);
  await resume();
  const replay=ack(await actor.rpc('DOWNTIME_COMMAND','CRAFT_RECIPE',command),'DOWNTIME_COMMAND');
  assert.equal(replay.duplicate,true);
  assert.deepEqual(replay.result,receipt);
  assert.deepEqual(economy(await read()),expected);
  t.diagnostic('Same saved room earns the Q003 Yew, Q011 Steel and both Q034 Dragon Scale Fragments. Travel, intervening victories including the Q025 receipt, available decks and mastery are declared checkpoints. The final Arcane Forge spends one Fragment and retains the other.');
  t.diagnostic(JSON.stringify({hoard,receipt,settled:expected,checkpoints:['Q003','Q011','Q034','Q034 Downtime'],restarted:true}));
 }finally{for(const socket of sockets)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const severity of [2,5])test(`Shamanic Totem Severity ${severity} resolves one printed room outcome and persists it`,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-totem-')),port=await freePort(),room='SHAMANIC-TOTEM',clients=[];
 const card=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN018');
 const W=require('../public/enemy-world-v1074.js'),E=require('../public/encounter-effects-v1070.js');
 const save=fixture();
 save.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],edges:{N:1,E:1,S:1,W:1},enemies:[]};
 save.encDeck=[{...card,fixedSeverity:severity}];save.encDiscard=[];save.activeEncounter320=null;save.actions=3;save.lyra.actions=3;
 save.conditions=['Weakened','Burning'];save.lyra.conditions=['Weakened'];
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 const join=async hero=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 try{
  child=await start(dir,port);
  const owner=await join('Aldric'),peer=await join('Lyra');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending,encounterSerial33621=pending.encounterSerial33621;
  assert.equal(pending.card.id,'EN018');
  assert.equal(pending.severity,severity);
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621})).type,'EXPLORATION_COMMAND_REJECTED');
  const resolved=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id:'TOTEM-RESOLVE',encounterSerial33621});
  assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
  let actual=(await peer.canonical()).data.game;
  if(severity===2){
   assert.equal(actual.gold,47);
   assert.deepEqual(actual.tiles['0,0'].enemies,[]);
   assert.deepEqual(actual.conditions,save.conditions);
   assert.deepEqual(actual.lyra.conditions,save.lyra.conditions);
  }else{
   assert.equal(actual.gold,37);
   assert.deepEqual(actual.encDiscard,[]);
   assert.deepEqual(actual.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E005','E001','E001']);
   const totals=[...actual.tiles['0,0'].enemies];
   const [stamp]=E.shamanicTotemAttack(actual);
   assert.ok(stamp);
   const defeated=[];
   for(const enemy of totals){
    const paid=await owner.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
    assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
    const snapshot=structuredClone((await owner.canonical()).data.game);
    const target=W.find(snapshot,enemy.roomEnemyId3301).en;
    const beforeState=structuredClone(target.enemyState1074||{}),incoming=target.hp;
    const attack={eventId:'TOTEM-'+enemy.roomEnemyId3301,attackerId:'Aldric',isAttack:true,ranged:false,melee:true,damageType:'Physical'};
    const hit=W.damageEnemy(snapshot,target,incoming,attack);
    assert.equal(hit.defeated,true);
    const packet={id:attack.eventId,changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-hit.damage,remove:true}],
     sourceHash1074:W.C.source.sha256,enemyEvents1074:[{enemyId:enemy.roomEnemyId3301,beforeState,incoming,afterDamage:hit.damage,attack}]};
    const lethal=await owner.rpc('COMBAT_COMMAND',null,packet);
    assert.equal(lethal.type,'COMBAT_COMMAND_ACK',lethal.data.reason);
    assert.equal((await owner.rpc('COMBAT_COMMAND',null,packet)).data.duplicate,true);
    defeated.push(enemy.roomEnemyId3301);
    actual=(await peer.canonical()).data.game;
    assert.deepEqual(E.shamanicTotemAttack(actual),[]);
    assert.equal(actual.enemyRules1074.receipts.shamanicTotemAttack1070[stamp],1);
    if(defeated.length<3){
     assert.equal(actual.gold,37);
     assert.ok(actual.activeEncounter320);
     assert.deepEqual(actual.encDiscard,[]);
    }
   }
   assert.equal(actual.gold,62);
   assert.deepEqual(actual.conditions,['Burning']);
   assert.deepEqual(actual.lyra.conditions,[]);
   assert.equal(actual.activeEncounter320,null);
  }
  assert.deepEqual(actual.encDiscard.map(card=>card.id),['EN018']);
  assert.deepEqual(actual.lootDeck,save.lootDeck);
  assert.deepEqual(actual.inventory,save.inventory);
  assert.equal((await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id:'TOTEM-RESOLVE',encounterSerial33621})).data.duplicate,true);
  for(const socket of clients)socket.close();
  await stop(child);child=await start(dir,port);
  const rejoined=await join('Lyra'),restored=(await rejoined.canonical()).data.game;
  for(const field of ['gold','conditions','lyra','lootDeck','encDiscard','printedHazardCombat1070'])assert.deepEqual(restored[field],actual[field],field);
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const scenario of [
 {severity:2,hidden:false,enemies:['E013']},
 {severity:5,hidden:false,enemies:['E013','E004']},
 {severity:5,hidden:false,enemies:['E013','E004'],raiseShield:true},
 {severity:7,hidden:true,enemies:['E013','E013','E004']},
 {severity:7,hidden:true,extraHeroes:['Rowan'],enemies:['E013','E013','E004','E004']},
 {severity:7,hidden:true,extraHeroes:['Rowan','Elara'],enemies:['E013','E013','E004','E004','E004']},
])test(`Wolf Rider Sweep room commits Severity ${scenario.severity} with ${2+(scenario.extraHeroes?.length||0)} Heroes and awards its stocked 30 Gold once${scenario.raiseShield?' after authenticated Raise Shield payment':''}`,{timeout:25000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-wolf-rider-sweep-')),port=await freePort(),room='WOLF-RIDER-SWEEP',clients=[];
 const W=require('../public/enemy-world-v1074.js'),E=require('../public/encounter-effects-v1070.js'),S=require('../public/status-rules-33627.js');
 const card=require('../public/encounter-deck-rules-33624.js').catalog({}).find(card=>card.id==='EN023');
 const save=fixture();
 save.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor'],edges:{E:true},enemies:[]};
 save.tiles['1,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:['Outdoor'],edges:{W:true},enemies:[]};
 save.encDeck=[{...card,fixedSeverity:scenario.severity}];save.encDiscard=[];save.activeEncounter320=null;
 save.actions=3;Object.assign(save.lyra,{actions:3,x:1,conditions:scenario.hidden?['Hidden']:[]});
 if(scenario.severity===5)save.heroHand=[{id:'H001-007',name:'Raise Shield',speed:'Reaction',cost:1,uid:'sweep-raise-shield'}];
 const extraHeroes=scenario.extraHeroes||[];
 save.partyHeroes.push(...extraHeroes);
 save.heroRuntimeStates=Object.fromEntries(extraHeroes.map(hero=>[hero,{x:1,y:0,hp:8,maxHp:8,actions:3,conditions:[],hand:[],deck:[],discard:[]}]));
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 const join=async hero=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 const match=type=>event=>event.type===type;
 try{
  child=await start(dir,port);
  let owner=await join('Aldric'),peer=await join('Lyra');
  for(const hero of extraHeroes)await join(hero);
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const drawn=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
  const pending=drawn.data.result.pending,encounterSerial33621=pending.encounterSerial33621;
  assert.equal(pending.card.id,'EN023');assert.equal(pending.severity,scenario.severity);
  const request={id:'SWEEP-RESOLVE',encounterSerial33621};
  const resolvedAt=owner.messages.length;
  const committed=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',request);
  assert.equal(committed.type,'EXPLORATION_COMMAND_ACK',committed.data.reason);
  const opened=(await peer.canonical()).data.game;
  const group=opened.tiles['0,0'].enemies;
  assert.deepEqual(group.map(enemy=>enemy.workbookId),scenario.enemies);
  assert.equal(group[0].hp,10-Number(scenario.severity===2));
  assert.equal(group[0].max,10);
  assert.equal(opened.gold,37);assert.deepEqual(opened.encDiscard,[]);
  if(scenario.severity>=5&&!scenario.hidden){
   const notice=await owner.wait(resolvedAt,match('ENEMY_ACTIVATION_PENDING1074'));
   assert.equal(notice.data.enemyId,group[0].roomEnemyId3301);
   const blocked=await owner.rpc('TURN_COMMAND','PASS');
   assert.match(blocked.data.reason,/pending Enemy activation/);
   const wrong=await peer.wait(peer.send('ENEMY_ACTIVATION_REQUEST1074',{sourceHash1074:W.C.source.sha256}),match('ENEMY_ACTIVATION_REJECTED1074'));
   assert.match(wrong.data.reason,/active Hero/);

   // A restart before either activation preserves the exact queue and wakes its owner.
   for(const socket of clients)socket.close();
   await stop(child);child=await start(dir,port);
   owner=await join('Aldric');peer=await join('Lyra');
   await owner.wait(0,match('ENEMY_ACTIVATION_PENDING1074'));
   for(let i=0;i<group.length;i++){
    const job=(await owner.wait(owner.send('ENEMY_ACTIVATION_REQUEST1074',{sourceHash1074:W.C.source.sha256}),match('ENEMY_ACTIVATION_RESOLVE1074'))).data;
    assert.equal(job.enemyId,group[i].roomEnemyId3301);
    assert.equal(job.effect.sourceId,'EN023');
    const state=structuredClone(job.state),game=state.game,enemy=W.find(game,job.enemyId).en;
    if(i===0){
     const sourceUid=enemy.enemyUid1074||enemy.roomEnemyId3301;
     const choiceId='wolf-rider-raise-shield';
     const hitId=`${W.phaseToken(game)}:${sourceUid}:1/1`;
     const defense=(await owner.wait(owner.send('ENEMY_CHOICE_REQUEST1074',{id:choiceId,
      phaseTxnId:job.token,sourceHash1074:job.sourceHash1074,sourceUid:job.enemyId,braceStage:'play',
      shieldUid:'sweep-raise-shield',generalActions:3,damage:1,attack:{hitId,heroKey:'0,0',enemyKey:'0,0'}}),
     match('ENEMY_CHOICE_OFFER1074'))).data;
     assert.ok(defense.options.some(option=>option.id==='raise-shield'));
     const optionId=scenario.raiseShield?'raise-shield':'decline';
     const result=await owner.wait(owner.send('ENEMY_CHOICE_RESPONSE1074',{id:choiceId,optionId}),match('ENEMY_CHOICE_RESULT1074'));
     assert.equal(result.data.optionId,optionId);
     if(scenario.raiseShield){
      const physical=game.heroHand.find(card=>card.uid==='sweep-raise-shield');
      assert.equal(physical.cost,1);
      game.actions-=physical.cost;
      game.heroHand=game.heroHand.filter(card=>card!==physical);
      game.heroDiscard.push(physical);
     }
    }
    const serial=enemy.statusEnemySerial33627=Number(enemy.statusEnemySerial33627||0)+1;
    const turnToken=`wolf-rider-test:${job.enemyId}:${serial}`;
    S.start(enemy,{token:turnToken,round:game.round});
    W.activationStart(game,enemy);W.activationEnd(game,enemy);
    S.end(enemy,{token:turnToken,round:game.round});
    E.recordWolfRiderActivation(game,job.effect);
    const packet={token:job.token,beforeDigest:job.beforeDigest,enemyId:job.enemyId,sourceHash1074:job.sourceHash1074,
     wolfRiderActivationSerial:serial,state};
    const sendResult=body=>owner.wait(owner.send('ENEMY_ACTIVATION_RESULT1074',body),event=>/^ENEMY_ACTIVATION_(?:ACK|REJECTED)1074$/.test(event.type));
    if(i===0){
     assert.match((await sendResult({...packet,wolfRiderActivationSerial:0})).data.reason,/exactly the current Wolf Rider/);
     const missing=structuredClone(packet);
     missing.state.game.enemyRules1074.pending=[];
     assert.match((await sendResult(missing)).data.reason,/exactly the current Wolf Rider/);
     if(scenario.raiseShield){
      const unpaid=structuredClone(packet);
      unpaid.state.game.actions=3;
      assert.match((await sendResult(unpaid)).data.reason,/pay and discard the approved defensive Reaction/);
      const held=structuredClone(packet),[shield]=held.state.game.heroDiscard.splice(0,1);
      held.state.game.heroHand.push(shield);
      assert.match((await sendResult(held)).data.reason,/pay and discard the approved defensive Reaction/);
     }
     const blocker=file+'.tmp';fs.mkdirSync(blocker);
     try{
      assert.match((await sendResult(packet)).data.reason,/Wolf Rider Sweep could not be saved/);
      const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
      assert.equal(E.pendingWolfRiderSweep(saved).targetUid,job.enemyId);
     }finally{fs.rmdirSync(blocker)}
    }
    const ack=await sendResult(packet);
    assert.equal(ack.type,'ENEMY_ACTIVATION_ACK1074',ack.data.reason);
    const gameAfter=(await peer.canonical()).data.game;
    assert.equal(gameAfter.round,1);
    assert.equal(gameAfter.phase,'Hero Phase');
    assert.equal(gameAfter.actions,scenario.raiseShield?2:3);
    if(scenario.raiseShield)assert.equal(gameAfter.heroDiscard.filter(card=>card.uid==='sweep-raise-shield').length,1);
    assert.equal(E.wolfRiderActivated(gameAfter,W.find(gameAfter,job.enemyId).en),true);
    assert.equal(gameAfter.gold,37);
   }
  }else assert.equal(E.pendingWolfRiderSweep(opened),undefined);
  const ready=(await peer.canonical()).data.game;
  assert.equal(E.pendingWolfRiderSweep(ready),undefined);
  assert.deepEqual(ready.lyra.conditions,save.lyra.conditions);
  const replay=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',request);
  if(scenario.severity===5)assert.equal(replay.type,'EXPLORATION_COMMAND_REJECTED','the persisted result leaves no pending draw to replay');
  else assert.equal(replay.data.duplicate,true);
  assert.deepEqual((await peer.canonical()).data.game.encDiscard,[]);
  for(let i=0;i<group.length;i++){
   const enemy=group[i],killed=await owner.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]});
   assert.equal(killed.type,'COMBAT_COMMAND_ACK',killed.data.reason);
   const current=(await peer.canonical()).data.game;
   assert.equal(current.gold,i===group.length-1?67:37);
  }
  const ended=(await peer.canonical()).data.game;
  assert.equal(ended.activeEncounter320,null);
  assert.deepEqual(ended.encDiscard.map(card=>card.id),['EN023']);
  for(const socket of clients)socket.close();
  await stop(child);child=await start(dir,port);
  const rejoined=await join('Aldric'),restored=(await rejoined.canonical()).data.game;
  assert.equal(restored.gold,67);
  assert.deepEqual(restored.encDiscard.map(card=>card.id),['EN023']);
  assert.equal(E.pendingWolfRiderSweep(restored),undefined);
  if(scenario.raiseShield)assert.equal(restored.heroDiscard.filter(card=>card.uid==='sweep-raise-shield').length,1);
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const site of [
 {id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest']},
 {id:'L052',name:"King's Road",terrain:'Road',traits:['Outdoor','Road']},
 {id:'L040',name:'Stone Circle',terrain:'Plains',traits:['Outdoor','Ancient Monument']},
 {id:'L012',name:'Cave Entrance',terrain:'Cave',traits:['Outdoor','Cave Entrance'],other:'EN030'},
 {id:'L017',name:'Fallen Watchtower',terrain:'Ruins',traits:['Outdoor','Ruins'],other:'EN017'},
 {id:'L009',name:'Rocky Pass',terrain:'Hills',traits:['Outdoor','Rocky'],other:'EN030',recycle:true},
])test(`Wolf Rider Sweep room draw uses the printed ${site.terrain} eligibility and keeps skipped cards in order`,{timeout:15000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-en023-terrain-'));
 const port=await freePort(),room='SWEEP-TERRAIN',save=fixture();
 const catalogue=require('../public/encounter-deck-rules-33624.js').catalog(save);
 const card=id=>({...catalogue.find(row=>row.id===id),fixedSeverity:2});
 const sweep=card('EN023'),other=card(site.other||'EN017');
 save.actions=3;save.lyra.actions=3;
 const {id,name,terrain,traits}=site;
 save.tiles['0,0']={id,name,terrain,traits,enc:true,visited:false,revealed:true,enemies:[]};
 save.encDeck=site.recycle?[sweep,card('EN011')]:[sweep,other,card('EN008')];
 save.encDiscard=site.recycle?[other]:[];save.activeEncounter320=null;
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child,actor;
 try{
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const request=()=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:0,y:0,hero:'Aldric'}});
  if(site.recycle){
   const blocker=file+'.tmp';fs.mkdirSync(blocker);
   try{
    const rejected=await request();
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(rejected.data.reason,/could not be saved/);
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    assert.deepEqual(saved.encDeck.map(card=>card.id),['EN023','EN011']);
    assert.deepEqual(saved.encDiscard.map(card=>card.id),['EN030']);
   }finally{fs.rmdirSync(blocker);}
  }
  const draw=await request();
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,site.other||sweep.id);
  const game=(await actor.canonical()).data.game;
  const expected=site.recycle?['EN023','EN011']:[site.other?sweep.id:other.id,'EN008'];
  assert.deepEqual(game.encDeck.map(card=>card.id),expected);
  assert.deepEqual(game.encDiscard,[]);
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const severity of [1,3,5,7])test(`EN009 actual hosted Severity ${severity} settles its exact Gold, Loot and Equipment`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-goblin-camp-')),port=await freePort(),game=fixture(),clients=[];
 const room='ABANDONED-CAMP',file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001'});
 game.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],enc:true,
  revealed:true,visited:false,revealResolved:true,enemies:[]};
 const printed=regionalEncounterCards.catalog(game).find(card=>card.id==='EN009');
 game.encDeck=[{...printed,uid:'goblin-camp-physical',fixedSeverity:severity}];
 game.encDiscard=[];game.activeEncounter320=null;game.inventory.Aldric=[];game.inventory.Lyra=[];
 game.lootDeck=['LT017','LT073','LT006','LT001'];
 game.equipmentDecks={Rare:['EQ005'],'Mythic Artifact':['EQ076']};
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 let child,actor,peer;
 const open=async()=>{
  child=await start(dir,port);actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 };
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 await open();
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:0,y:0,hero:'Aldric'}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const pending=draw.data.result.pending;
 assert.equal(pending.card.uid,'goblin-camp-physical');assert.equal(pending.severity,severity);
 const command={id:'settle-goblin-camp',encounterSerial33621:pending.encounterSerial33621,
  ...(severity===7?{encounterChoices1070:{'goblin-camp-equipment:EQ005':'Lyra'}}:{})};
 const before=read();
 assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
 if(severity===7){
  const unchosen=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...command,id:'camp-recipient-required',encounterChoices1070:{}});
  assert.equal(unchosen.type,'EXPLORATION_COMMAND_REJECTED');assert.match(unchosen.data.reason,/Choose which Hero takes/);
  assert.deepEqual(read(),before);
 }
 const blocker=file+'.tmp';fs.mkdirSync(blocker);
 try{
  const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/i);
  assert.deepEqual(read(),before);
  assert.deepEqual((await peer.canonical()).data.game.lootDeck,before.game.lootDeck);
 }finally{fs.rmdirSync(blocker);}
 const settled=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
 assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
 const repeat=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
 assert.ok(repeat.type==='EXPLORATION_COMMAND_REJECTED'||repeat.data.duplicate);
 const verify=state=>{
  assert.equal(state.gold,before.game.gold+(severity===1?10:0));
  assert.deepEqual(state.lootDeck,severity===1?game.lootDeck:severity===5?['LT017','LT001']:['LT017','LT073','LT006']);
  assert.deepEqual(state.inventory.Aldric.map(item=>item.id),severity===1?[]:severity===5?['LT073','LT006']:['LT001']);
  assert.deepEqual(state.inventory.Lyra.map(item=>item.id),severity===7?['EQ005']:[]);
  assert.deepEqual(state.equipmentDecks,severity===7?{Rare:[],'Mythic Artifact':['EQ076']}:game.equipmentDecks);
  assert.deepEqual(state.encDiscard.map(card=>card.uid),['goblin-camp-physical']);
  assert.deepEqual(state.tiles['0,0'].enemies.map(enemy=>[enemy.enemyId??enemy.workbookId,enemy.encounterFirstAttack1070]),
   severity===7?[['E011',1]]:[]);
 };
 verify(read().game);
 actor.close();peer.close();await stop(child);await open();
 verify((await peer.canonical()).data.game);
});

for(const [quest,event,penalty,modifier] of [
 ['Q003','WE001',false,1],['Q004','WE002',false,0],['Q007','WE003',false,0],['Q007','WE003',true,1],
])test(`EN009 hosted rolled Severity derives ${event}${penalty?' with the settled WE002 penalty':''} from saved World Event`,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-camp-world-')),port=await freePort(),game=fixture();
 const room='GOBLIN-CAMP-WORLD',file=path.join(dir,room+'.json');
 Object.assign(game.campaign,{instanceId32537:'camp-world',currentQuest:quest,activeEvent:event});
 if(event==='WE003')game.worldEventAuthority33627={commands:{},settlements:{'camp-world|WE002':{event:'WE002',required:!penalty}}};
 game.tiles['0,0']={id:'L001',name:'Forest Path',terrain:'Forest',traits:['Outdoor','Forest'],revealed:true,visited:false,enc:true,enemies:[]};
 const printed=regionalEncounterCards.catalog().find(card=>card.id==='EN009');
 game.encDeck=[{...printed,uid:'camp-world-card'}];game.encDiscard=[];
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 let actor,child;
 try{
  child=await start(dir,port);actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
   source:'First Visit',origin:{x:0,y:0,hero:'Aldric'},worldModifier:47,
  });
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending;
  assert.equal(pending.card.uid,'camp-world-card');assert.equal(pending.severityMode,'rolled');
  assert.ok(pending.baseRoll>=1&&pending.baseRoll<=6);
  assert.equal(pending.worldModifier,modifier);assert.equal(pending.severity,pending.baseRoll+modifier);
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const {id,site} of [
 {id:'EN015',site:caravanSearchSite},{id:'EN023',site:regionalEncounterSites.FOREST},
])for(const [label,missed,worldModifier,fixed] of [
 ['inherits the saved missed WE002 penalty',true,1,null],
 ['does not inherit a cleared WE002 penalty',false,0,null],
 ['keeps explicit fixed Severity despite the saved penalty',true,0,5],
])test(`${id} Q007 ${site.name} First Visit ${label}`,{timeout:20000},async t=>{
 const sweep=id==='EN023';
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en015-siege-roll-')),port=await freePort(),g=fixture();
 const room=id+'-SIEGE-ROLL',file=path.join(dir,room+'.json'),uid=sweep?'forest-path-wolf-rider-sweep':'merchant-caravan-toll';
 const scope='q007-siege-roll',card=regionalEncounterCards.catalog({campaign:{currentQuest:'Q007'}}).find(entry=>entry.id===id);
 Object.assign(g.campaign,{instanceId32537:scope,currentQuest:'Q007',activeEvent:'WE003',questStatus:{Q007:'Available'}});
 g.worldEventAuthority33627={commands:{},settlements:{[scope+'|WE002']:{event:'WE002',required:!missed}}};
 g.activeEncounter320=null;
 const x=sweep?-1:0;
 g.tiles={[`${x},0`]:{...site,revealed:true,revealResolved:true,visited:false,enc:true,encounterLevel:1,edges:{E:1},enemies:[]}};
 if(sweep)g.tiles['0,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',type:'Clearing',traits:['Outdoor','Forest'],
  revealed:true,revealResolved:true,visited:true,enc:true,edges:{W:1},enemies:[]};
 g.encDeck=[{...card,uid,...(fixed===null?{}:{fixedSeverity:fixed})}];g.encDiscard=[];
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let actor,peer,child;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function join(hero,token){
  const socket=await connect(port,room,hero);
  await socket.wait(socket.send('JOIN',token?{rejoinToken3321:token}:{}),message=>message.type==='ROOM_STATE');
  return socket;
 }
 try{
  child=await start(dir,port,{confirmListeningChild:true});actor=await join('Aldric');peer=await join('Lyra');
  const credential=(await actor.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  if(sweep){
   const steps=read().game.actions;
   const pay=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move'});
   assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
   const sourceHash1074=require('../public/enemy-world-v1074.js').C.source.sha256;
   const entered=await actor.rpc('HERO_COMMAND','',{sourceHash1074,changes:[{hero:'Aldric',to:{x,y:0}}],enemyMoves1074:[
    {hero:'Aldric',fromKey:'0,0',toKey:`${x},0`,forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0},
   ]});
   assert.equal(entered.type,'HERO_COMMAND_ACK',entered.data.reason);
   const moved=(await peer.canonical()).data.game;
   assert.deepEqual(moved.hero,{x,y:0});assert.equal(moved.actions,steps-1);
  }
  const draw={id:id+'-first-visit',source:'First Visit',origin:{x,y:0},worldModifier:47};
  const before=read().game;
  fs.mkdirSync(file+'.tmp');
  try{
   const refused=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',draw);
   assert.equal(refused.type,'EXPLORATION_COMMAND_REJECTED');assert.match(refused.data.reason,/could not be saved/i);
   assert.deepEqual((await peer.canonical()).data.game.encDeck,before.encDeck);
   assert.deepEqual(read().game.encDeck,before.encDeck);
  }finally{fs.rmdirSync(file+'.tmp');}
  const accepted=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',draw);
  assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
  const pending=accepted.data.result.pending;
  assert.equal(pending.card.uid,uid);assert.equal(pending.source,'First Visit');
  assert.equal(pending.worldModifier,worldModifier);
  if(fixed!==null){
   assert.equal(pending.severityMode,'fixed');assert.equal(pending.baseRoll,null);assert.equal(pending.severity,fixed);
  }else{
   assert.equal(pending.severityMode,'rolled');assert.ok(pending.baseRoll>=1&&pending.baseRoll<=6);
   assert.equal(pending.severity,pending.baseRoll+worldModifier);
  }
  const repeat=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',draw);
  assert.equal(repeat.data.duplicate,true);
  assert.deepEqual(read().game.encDeck,[]);
  assert.deepEqual(read().game.encDiscard,[]);
  assert.equal(read().game.gold,before.gold);assert.equal(read().game.actions,before.actions);
  const disconnected=once(actor.ws,'close');actor.close();await disconnected;
  actor=await join('Aldric',credential);
  const resumed=(await actor.canonical()).data.explorationAuthority3305.pendingByHero.Aldric;
  assert.deepEqual(resumed,pending);
  t.diagnostic(JSON.stringify({quest:'Q007',event:'WE003',site:site.id,missed,fixed,uid,baseRoll:pending.baseRoll,
   worldModifier:pending.worldModifier,severity:pending.severity,rollback:true,rejoined:true,paidMove:sweep}));
 }finally{actor?.close();peer?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const [label,missed,quiet,fixed,worldModifier] of [
 ['uses the saved failed WE002 roll penalty',true,0,null,1],
 ['keeps the cleared WE002 roll unmodified',false,0,null,0],
 ['adds the saved penalty and independent Quiet Road increase once each',true,1,null,2],
 ['keeps fixed Severity and saves the unused Quiet Road increase',true,1,5,0],
])test(`SD065 EN015 paid Q007 Merchant Caravan Search ${label}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-sd065-en015-roll-')),port=await freePort(),g=fixture();
 const room='CAMPFIRE-SIEGE-TOLL',file=path.join(dir,room+'.json'),uid='campfire-toll-card';
 configureTravelSearch(g,{id:'SD065',site:caravanSearchSite},'Q007','WE003');
 if(fixed!==null){
  g.tiles['0,0'].edges={W:1};
  g.tiles['-1,0']={...regionalEncounterSites.FOREST,enc:true,encounterLevel:1,visited:false,revealed:true,
   revealResolved:true,edges:{E:1},enemies:[]};
 }
 const scope=g.campaign.instanceId32537;
 g.worldEventAuthority33627={commands:{},settlements:{[scope+'|WE002']:{event:'WE002',required:!missed}}};
 if(quiet)require('../public/scout-patrol-1061.js').addQuietRoadIncrease(g);
 const printed=regionalEncounterCards.catalog(g).find(card=>card.id==='EN015');
 const leftovers=regionalEncounterCards.catalog(g).find(card=>card.id==='EN030');
 g.encDeck=[{...printed,uid,...(fixed===null?{}:{fixedSeverity:fixed})},{...leftovers,uid:'following-road-copy'}];
 g.encDiscard=[];
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const ack=reply=>{assert.match(reply.type,/_ACK$/,reply.data.reason);return reply.data;};
 const rejoin=async(hero,token)=>{
  const client=await connect(port,room,hero);
  await client.wait(client.send('JOIN',token?{rejoinToken3321:token}:{}),message=>message.type==='ROOM_STATE');
  return client;
 };
 try{
  child=await start(dir,port,{confirmListeningChild:true});actor=await rejoin('Aldric');peer=await rejoin('Lyra');
  const {token}= (await actor.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data;
  ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'));
  const opening=read().game;
  const paid=ack(await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD065']}));
  assert.equal(paid.result.pending.card.id,'SD065');assert.equal(paid.turn.actions.Aldric,opening.actions-1);
  const search={id:'resolve-paid-campfire-toll',worldModifier:47};
  const before=read().game;
  fs.mkdirSync(file+'.tmp');
  try{
   const failure=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',search);
   assert.equal(failure.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failure.data.reason,/could not be saved/i);
   assert.deepEqual((await peer.canonical()).data.game.encDeck,before.encDeck);
   assert.deepEqual(read().game.encDeck,before.encDeck);
  }finally{fs.rmdirSync(file+'.tmp');}
  const result=ack(await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',search)).result;
  const pending=result.pending,serial=pending.encounterSerial33621;
  assert.equal(pending.card.uid,uid);assert.equal(pending.source,'Search Card');
  assert.equal(pending.searchTravelGold1061.searchId,'SD065');
  assert.equal(pending.worldModifier,worldModifier);
  if(fixed===null){
   assert.equal(pending.severityMode,'rolled');assert.ok(pending.baseRoll>=1&&pending.baseRoll<=6);
   assert.equal(pending.severity,pending.baseRoll+worldModifier);
  }else{
   assert.equal(pending.severityMode,'fixed');assert.equal(pending.baseRoll,null);assert.equal(pending.severity,fixed);
  }
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',search)).data.duplicate,true);
  const drawn=read().game;
  assert.equal(drawn.gold,opening.gold);assert.equal(drawn.actions,opening.actions-1);
  assert.equal(drawn.tiles['0,0'].searchCount,1);
  assert.deepEqual(drawn.encDeck.map(card=>card.uid),['following-road-copy']);
  assert.deepEqual(drawn.encDiscard,[]);
  assert.equal(Number(drawn.searchNextEncounterMod||0),fixed===null?0:quiet);
  const disconnected=once(actor.ws,'close');actor.close();await disconnected;
  actor=await rejoin('Aldric',token);
  const rejoined=(await actor.canonical()).data;
  assert.deepEqual(rejoined.explorationAuthority3305.pendingByHero.Aldric,pending);
  assert.equal(Number(rejoined.game.searchNextEncounterMod||0),fixed===null?0:quiet);
  ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'));
  const command={id:'resolve-campfire-toll-encounter',encounterSerial33621:serial,encounterChoices1070:{'pay-toll':'pay'}};
  const toll=pending.severity<=2?5:pending.severity<=4?10:pending.severity<=6?15:null;
  if(toll===null){
   const denied=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
   assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');assert.match(denied.data.reason,/accept no payment/i);
   assert.equal(read().game.gold,opening.gold);
   delete command.encounterChoices1070;command.id+='-mandatory-fight';
   ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command));
   const fighting=read().game;
   assert.equal(fighting.gold,opening.gold);assert.equal(fighting.searchTravelGold1061.entries[serial].status,'combat');
   assert.deepEqual(fighting.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E006','E003','E003']);
   assert.deepEqual(fighting.encDiscard,[]);
  }else{
   const settled=ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command));
   assert.equal(settled.result.tollPaid,toll);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
   const after=read().game;
   assert.equal(after.gold,opening.gold-toll+10);
   assert.deepEqual(after.goldLedger1067.entries.slice(-2).map(entry=>[entry.cardId,entry.delta]),[['EN015',-toll],['SD065',10]]);
   assert.equal(after.searchTravelGold1061.entries[serial].status,'awarded');
   assert.deepEqual(after.encDiscard.map(card=>card.uid),[uid]);
   assert.deepEqual(after.tiles['0,0'].enemies,[]);
   assert.equal((await peer.canonical()).data.game.gold,after.gold);
  }
  let nextRoll=null;
  if(fixed!==null){
   assert.equal(read().game.searchNextEncounterMod,quiet);
   ack(await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move'}));
   const sourceHash1074=require('../public/enemy-world-v1074.js').C.source.sha256;
   ack(await actor.rpc('HERO_COMMAND','',{sourceHash1074,changes:[{hero:'Aldric',to:{x:-1,y:0}}],enemyMoves1074:[
    {hero:'Aldric',fromKey:'0,0',toKey:'-1,0',forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0},
   ]}));
   const moved=(await peer.canonical()).data.game;
   assert.deepEqual(moved.hero,{x:-1,y:0});assert.equal(moved.actions,opening.actions-2);
   const following=ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:-1,y:0}})).result.pending;
   assert.equal(following.card.uid,'following-road-copy');assert.equal(following.severityMode,'rolled');
   assert.equal(following.worldModifier,2);assert.equal(following.severity,following.baseRoll+2);
   assert.equal(read().game.searchNextEncounterMod,0);
   nextRoll={site:'L001',baseRoll:following.baseRoll,modifier:following.worldModifier,severity:following.severity,quietConsumed:true};
  }
  t.diagnostic(JSON.stringify({quest:'Q007',event:'WE003',site:'L047',missed,quiet,fixed,paidSearch:1,baseRoll:pending.baseRoll,
   worldModifier:pending.worldModifier,severity:pending.severity,toll,rollback:true,rejoined:true,nextRoll}));
 }finally{actor?.close();peer?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

const goblinKingEvidenceStronghold={id:'L019',name:'Goblin War Camp',terrain:'Camp',traits:['Outdoor','Goblin Stronghold']};
for(const scenario of [
 {site:fortressSearchSite,quest:'Q010',event:'WE004',finale:true},
 {site:goblinKingEvidenceStronghold,quest:'Q005',event:'WE002'},
 {site:caveSearchSite,quest:'Q010',event:'WE004',ineligible:true},
])test(`SD099 paid Evidence of the Goblin King at ${scenario.site.name} in ${scenario.event}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-king-evidence-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-KING-EVIDENCE',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD099',site:scenario.site},scenario.quest,scenario.event);
  g.searchDeck[0]={...g.searchDeck[0],uid:'physical-SD099'};
  g.heroDeck.push(...[2,3,4].map(number=>({id:`H001-00${number}`,uid:`king-evidence-owner-${number}`,name:`Aldric card ${number}`})));
  g.lyra.x=1;g.tiles['1,0']={...stonebrookSearchSite,revealed:true,visited:true,enemies:[]};
  g.partyHeroes.push('Rowan');
  g.heroRuntimeStates={Rowan:{hp:0,maxHp:9,actions:0,x:0,y:0,conditions:[],hand:[],
   deck:[{id:'H005-001',uid:'king-evidence-rowan-card',name:'Rowan’s own card'}],discard:[]}};
  g.campaign.heroFates.Rowan={status:'Downed',quest:scenario.quest,day:1};
  g.lootDeck=['LT034','LT002','LT117'];g.lootDiscard=[];
  g.encDeck=regionalEncounterCards.catalog(g).filter(card=>card.id==='EN001');g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD099']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(scenario.ineligible){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.result.pending,undefined);
   const {game}=read();assert.equal(game.gold,100);assert.equal(game.tiles['0,0'].searchCount,0);
   assert.deepEqual(game.lootDeck,g.lootDeck);assert.deepEqual(game.searchDeck.map(card=>card.id),['SD099']);
   t.diagnostic(JSON.stringify({site:scenario.site.id,eligible:false,searches:0,gold:100,physicalLootUnchanged:true}));
   return;
  }
  assert.equal(paid.data.result.pending.card.id,'SD099');assert.equal(paid.data.turn.actions.Aldric,2);
  const before=read(),command={id:'evidence-goblin-king-resolve'};
  if(scenario.finale){
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'goblin-king-evidence-wrong-owner'})).type,'EXPLORATION_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),before);assert.equal((await peer.canonical()).data.game.gold,100);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  const {searchGoldReward}=done.data.result;
  const heroDraws=scenario.finale?g.partyHeroes.map(hero=>({hero,drawn:1})):undefined;
  assert.deepEqual(searchGoldReward,{cardId:'SD099',name:'Evidence of the Goblin King',gold:30,loot:['LT002'],
   ...(heroDraws?{heroDraws}:{})});
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const assertState=state=>{
   const {game}=state;
   assert.equal(game.gold,130);assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(game.lootDeck,['LT034','LT117']);assert.deepEqual(game.lootDiscard,[]);
   assert.deepEqual(game.inventory.Aldric,[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);
   assert.deepEqual(game.inventory.Lyra,[]);assert.deepEqual(game.encDeck,before.game.encDeck);
   assert.deepEqual(game.encDiscard,before.game.encDiscard);assert.deepEqual(game.searchDeck,[]);
   assert.deepEqual(game.partySearchDiscard1058.map(card=>[card.id,card.uid]),[['SD099','physical-SD099']]);
   const drawCount=Number(!!scenario.finale);
   for(const [hand,deck,oldHand,oldDeck] of [
    [game.heroHand,game.heroDeck,before.game.heroHand,before.game.heroDeck],
    [game.lyraHand,game.lyraDeck,before.game.lyraHand,before.game.lyraDeck],
    [game.heroRuntimeStates.Rowan.hand,game.heroRuntimeStates.Rowan.deck,before.game.heroRuntimeStates.Rowan.hand,before.game.heroRuntimeStates.Rowan.deck],
   ]){
    assert.deepEqual(hand,[...oldHand,...oldDeck.slice(0,drawCount)]);assert.deepEqual(deck,oldDeck.slice(drawCount));
   }
   assert.equal(game.heroRuntimeStates.Rowan.hp,0);assert.equal(game.lyra.x,1);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
   assert.deepEqual(game.goldLedger1067.entries.filter(entry=>entry.cardId==='SD099').map(entry=>entry.delta),[30]);
  };
  assertState(read());assertState((await peer.canonical()).data);
  if(scenario.finale){actor.close();peer.close();await stop(child);await open();assertState((await peer.canonical()).data)}
  t.diagnostic(JSON.stringify({site:scenario.site.id,quest:scenario.quest,event:scenario.event,actions:[3,2],searches:1,
   gold:[100,130],loot:['LT002'],reservedStock:['LT034','LT117'],heroDraws:heroDraws??[],offsiteLyra:true,downedRowan:true,
   ...(scenario.finale?{wrongOwnerRejected:true,rollback:true,rejoined:true}:{})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('Watchtower Patrol earns 25 Gold and the owner reorders only the next two physical Encounter cards across restart',{timeout:30000},async()=>{
 const deck=require('../public/encounter-deck-rules-33624.js'),scout=require('../public/scout-patrol-1061.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-watchtower-patrol-'));
 const port=await freePort(),room='WATCHTOWER-PATROL',save=fixture(),clients=[];
 const rows=deck.catalog(save),card=id=>rows.find(row=>row.id===id);
 save.tiles['0,0']={id:'L009',name:'Rocky Pass',terrain:'Hills',traits:['Outdoor','Rocky','Difficult Terrain'],
  edges:{E:true},revealed:true,enemies:[]};
 save.tiles['1,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:['Outdoor','Forest'],edges:{W:true},revealed:true,
  enemies:[{workbookId:'E002',name:'Unrelated Goblin Archer',hp:4,max:4,conditions:[]}]};
 const physical=['EN022','EN030','EN020','EN017'];
 save.encDeck=physical.map(id=>id==='EN022'?{...card(id),fixedSeverity:7}:card(id));
 save.encDiscard=[];save.activeEncounter320=null;save.actions=3;save.lyra.actions=3;
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 const join=async hero=>{
  const actor=await connect(port,room,hero);clients.push(actor);
  await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  return actor;
 };
 try{
  child=await start(dir,port);
  let owner=await join('Aldric'),peer=await join('Lyra');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN022');
  const resolve=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:draw.data.result.pending.encounterSerial33621});
  assert.equal(resolve.type,'EXPLORATION_COMMAND_ACK',resolve.data.reason);
  const opened=(await peer.canonical()).data.game,group=opened.tiles['0,0'].enemies;
  assert.deepEqual(group.map(enemy=>enemy.workbookId),['E006','E002','E002','E004']);
  assert.deepEqual(opened.encDiscard,[]);
  for(const [index,enemy] of group.entries()){
   const attack=await owner.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]});
   assert.equal(attack.type,'COMBAT_COMMAND_ACK',attack.data.reason);
   const game=(await peer.canonical()).data.game;
   assert.equal(game.gold,index<group.length-1?37:62);
   assert.equal(Boolean(scout.offer(game,'Aldric')),index===group.length-1);
   assert.equal(game.tiles['1,0'].enemies[0].hp,4);
  }
  for(const client of clients)client.close();
  await stop(child);child=await start(dir,port);
  owner=await join('Aldric');peer=await join('Lyra');
  const before=(await peer.canonical()).data.game,order=scout.offer(before,'Aldric');
  assert.equal(before.gold,62);assert.deepEqual(before.encDiscard,[]);
  assert.deepEqual(before.encDeck.map(row=>row.id),physical.slice(1));
  assert.deepEqual(order.cards,['Quiet Road','Forest Shrine']);
  assert.equal(scout.offer(before,'Lyra'),null);
  const cmd={receipt:order.id,expected:order.expected,choice:'swap'};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',cmd)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await owner.rpc('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',{...cmd,choice:'bottom'})).type,'EXPLORATION_COMMAND_REJECTED');
  const blocker=file+'.tmp';fs.mkdirSync(blocker);
  try{
   assert.match((await owner.rpc('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',cmd)).data.reason,/could not be saved/);
   const intact=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   assert.deepEqual(intact.encDeck.map(row=>row.id),physical.slice(1));
   assert.equal(intact.gold,62);assert.deepEqual(intact.encDiscard,[]);
  }finally{fs.rmdirSync(blocker);}
  assert.equal((await owner.rpc('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',cmd)).type,'EXPLORATION_COMMAND_ACK');
  const done=(await peer.canonical()).data.game;
  assert.deepEqual(done.encDeck.map(row=>row.id),['EN020','EN030','EN017']);
  assert.deepEqual(done.encDiscard.map(row=>row.id),['EN022']);
  assert.equal(done.gold,62);assert.equal(scout.watchtowerPending(done),false);
  assert.equal((await owner.rpc('EXPLORATION_COMMAND','SCOUT_PATROL_TOP_CARD_1061',cmd)).type,'EXPLORATION_COMMAND_REJECTED');
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const scenario of [
 {severity:2,choice:'pay',price:5,enemies:[]},
 {severity:4,choice:'fight',price:10,enemies:['E001','E001']},
 {severity:6,choice:'pay',price:15,enemies:[]},
 {severity:7,choice:null,price:0,enemies:['E006','E003','E003']},
])test(`Goblin Toll Collectors commits its Severity ${scenario.severity} Road result in the room`,{timeout:20000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-goblin-toll-'));
 const port=await freePort(),room='GOBLIN-TOLL',save=fixture(),clients=[];
 const catalogue=require('../public/encounter-deck-rules-33624.js').catalog(save);
 const card=catalogue.find(row=>row.id==='EN015');
 save.tiles['0,0']={id:'L052',name:"King's Road",terrain:'Road',traits:['Outdoor','Road'],edges:{E:true},revealed:true,enemies:[]};
 save.tiles['1,0']={id:'L003',name:'Woodland Clearing',terrain:'Forest',traits:['Outdoor','Forest'],edges:{W:true},revealed:true,
  enemies:[{workbookId:'E002',name:'Unrelated Goblin Archer',hp:4,max:4,conditions:[]}]};
 save.actions=3;save.lyra.actions=3;save.encDeck=[{...card,fixedSeverity:scenario.severity}];save.encDiscard=[];save.activeEncounter320=null;
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 const join=async hero=>{
  const actor=await connect(port,room,hero);clients.push(actor);
  await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  return actor;
 };
 try{
  child=await start(dir,port);
  const owner=await join('Aldric'),peer=await join('Lyra');
  assert.equal((await owner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN015');
  const command={id:'TOLL-DECISION',encounterSerial33621:draw.data.result.pending.encounterSerial33621,
   ...(scenario.choice?{encounterChoices1070:{'pay-toll':scenario.choice}}:{})};
  if(scenario.severity===7){
   const invalid=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...command,encounterChoices1070:{'pay-toll':'pay'}});
   assert.equal(invalid.type,'EXPLORATION_COMMAND_REJECTED');assert.match(invalid.data.reason,/accept no payment/);
  }
  if(scenario.severity===6){
   const blocker=file+'.tmp';fs.mkdirSync(blocker);
   try{
    const rejected=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/);
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    assert.equal(saved.gold,37);assert.deepEqual(saved.encDiscard,[]);assert.deepEqual(saved.tiles['0,0'].enemies,[]);
   }finally{fs.rmdirSync(blocker);}
  }
  const outcome=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(outcome.type,'EXPLORATION_COMMAND_ACK',outcome.data.reason);
  const opened=(await peer.canonical()).data.game,group=opened.tiles['0,0'].enemies;
  assert.deepEqual(group.map(enemy=>enemy.workbookId),scenario.enemies);
  assert.deepEqual(opened.encDiscard.map(row=>row.id),scenario.choice==='pay'?['EN015']:[]);
  assert.equal(opened.gold,scenario.choice==='pay'?37-scenario.price:37);
  if(scenario.choice==='pay')assert.equal(opened.goldLedger1067.entries.at(-1).cardId,'EN015');
  for(const [index,enemy] of group.entries()){
   const attack=await owner.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]});
   assert.equal(attack.type,'COMBAT_COMMAND_ACK',attack.data.reason);
   const game=(await peer.canonical()).data.game;
   assert.equal(game.gold,index<group.length-1?37:37+scenario.price);
   assert.equal(game.tiles['1,0'].enemies[0].hp,4);
  }
  const final=(await peer.canonical()).data.game;
  assert.deepEqual(final.encDiscard.map(row=>row.id),['EN015']);
  assert.equal(final.gold,37+(scenario.choice==='pay'?-scenario.price:scenario.price));
  assert.equal(final.scoutPatrol1061?.rollBonus||0,0);
  const replay=await owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(replay.data.duplicate,true);
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const scenario of [
 {severity:2,id:'L052',name:"King's Road",terrain:'Road',reward:null,gold:47},
 {severity:4,id:'L052',name:"King's Road",terrain:'Road',reward:'LT012',gold:37},
 {severity:6,id:'L040',name:'Stone Circle',terrain:'Plains',reward:'LT064',gold:57},
])test(`Supply Wagon Wreck at Severity ${scenario.severity} pays its exact physical ${scenario.terrain} reward`,{timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-en027-stock-'));
 const port=await freePort(),room='WRECK-STOCK',save=fixture();
 const catalogue=require('../public/encounter-deck-rules-33624.js').catalog(save);
 const {severity,id,name,terrain,reward,gold}=scenario;
 const full={kind:'loot',id:'LT021',key:'loot:LT021',qty:2};
 const sealed={id:'LT023',qty:1,sealed:true};
 save.tiles['0,0']={id,name,terrain,traits:['Outdoor'],visited:true,revealed:true,enemies:[]};
 save.inventory.Aldric=[full];save.lootDeck=['LT031','LT021',sealed,reward||'LT012'];
 save.encDeck=[{...catalogue.find(card=>card.id==='EN027'),fixedSeverity:severity}];
 save.activeEncounter320=null;
 let child,actor;
 t.after(async()=>{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})});
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 child=await start(dir,port);actor=await connect(port,room,'Aldric');
 await actor.wait(actor.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const pending=draw.data.result.pending;
 assert.equal(pending.card.id,'EN027');
 assert.equal(pending.severity,severity);
 const resolve=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 assert.equal(resolve.type,'EXPLORATION_COMMAND_ACK',resolve.data.reason);
 const persisted=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 assert.deepEqual(persisted.inventory.Aldric,reward?[full,{kind:'loot',id:reward,key:'loot:'+reward,qty:1}]:[full]);
 assert.deepEqual(persisted.lootDeck,reward?['LT031','LT021',sealed]:save.lootDeck);
 assert.deepEqual(persisted.encDiscard.map(card=>card.id),['EN027']);
 assert.equal(persisted.gold,gold);
});

test('Supply Wagon Wreck saves one Equipment and its fixed mandatory Encounter across a room restart',{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-en027-follow-'));
 const port=await freePort(),room='WRECK-FOLLOW',save=fixture(),clients=[];
 const catalogue=require('../public/encounter-deck-rules-33624.js').catalog(save);
 const card=(id,fixedSeverity)=>({...catalogue.find(row=>row.id===id),fixedSeverity});
 save.tiles={
  '0,0':{id:'L052',name:"King's Road",terrain:'Road',traits:['Outdoor','Road'],edges:{E:true},visited:true,revealed:true,enemies:[]},
  '1,0':{id:'L001',name:'Forest Path',terrain:'Forest',edges:{W:true},visited:true,revealed:true,enemies:[{id:'E001',name:'Goblin Raider',hp:4,maxHp:4,armor:0,conditions:[]}]},
 };
 save.encDeck=[card('EN027',7),card('EN023',6),card('EN028',2)];
 save.equipmentDecks.Common=['EQ001'];save.activeEncounter320=null;
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child,actor;
 const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',token?{rejoinToken3321:token}:{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 t.after(async()=>{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})});
 child=await start(dir,port);
 actor=await join('Aldric');const peer=await join('Lyra');
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const pending=draw.data.result.pending;
 assert.equal(pending.card.id,'EN027');
 const resolve=()=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:{'wreck-equipment-hero':'Lyra'},
 });
 const blocker=file+'.tmp';fs.mkdirSync(blocker);
 try{
  const failure=await resolve();
  assert.equal(failure.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(failure.data.reason,/could not be saved/);
  const unchanged=(await actor.canonical()).data;
  assert.deepEqual(unchanged.game.equipmentDecks.Common,['EQ001']);
  assert.deepEqual(unchanged.game.inventory.Lyra,[]);
  assert.deepEqual(unchanged.game.encDeck.map(card=>card.id),['EN023','EN028']);
  assert.equal(unchanged.explorationAuthority3305.pendingByHero.Aldric.card.id,'EN027');
 }finally{fs.rmdirSync(blocker)}
 const resolved=await resolve();
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 const next=resolved.data.result.pending;
 assert.equal(next.source,'Supply Wagon Wreck Follow-up');
 assert.equal(next.card.id,'EN023');
 assert.equal(next.card.fixedSeverity,6);
 assert.equal(next.severity,3);
 assert.equal(next.baseRoll,null);
 assert.equal(next.severityMode,'fixed');
 assert.deepEqual((await peer.canonical()).data.game.inventory.Lyra,[{kind:'equipment',id:'EQ001',key:'equipment:EQ001',qty:1}]);
 assert.deepEqual(saved().game.encDeck.map(card=>card.id),['EN028']);
 assert.deepEqual(saved().game.encDiscard,[]);
 assert.deepEqual(saved().game.equipmentDecks.Common,[]);
 assert.equal(saved().game.gold,37);
 assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}})).type,'EXPLORATION_COMMAND_REJECTED');
 const token=(await actor.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 for(const socket of clients)socket.close();
 await stop(child);child=await start(dir,port);
 actor=await join('Aldric',token);
 assert.equal(saved().explorationAuthority3305.pendingByHero.Aldric.encounterSerial33621,next.encounterSerial33621);
 const stale=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 assert.equal(stale.type,'EXPLORATION_COMMAND_REJECTED');
 const follow=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:next.encounterSerial33621});
 assert.equal(follow.type,'EXPLORATION_COMMAND_ACK',follow.data.reason);
 const before=saved().game;
 const rider=before.tiles['0,0'].enemies.find(enemy=>enemy.workbookId==='E013');
 assert.ok(rider?.roomEnemyId3301);
 assert.equal(before.tiles['0,0'].enemies.length,1);
 assert.equal(before.gold,37);
 assert.equal(before.encDiscard.some(card=>card.id==='EN027'),false);
 const cost=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
 assert.equal(cost.type,'TURN_COMMAND_ACK',cost.data.reason);
 const defeat=await actor.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:rider.roomEnemyId3301,hpDelta:-rider.hp,remove:true}]});
 assert.equal(defeat.type,'COMBAT_COMMAND_ACK',defeat.data.reason);
 const final=saved().game;
 assert.equal(final.gold,67);
 assert.equal(final.tiles['1,0'].enemies.length,1);
 assert.deepEqual(final.encDiscard.map(card=>card.id).sort(),['EN023','EN027']);
 assert.equal(final.inventory.Lyra.filter(item=>item.id==='EQ001').length,1);
 assert.equal(final.searchTravelGold1061.entries[String(pending.encounterSerial33621)].status,'awarded');
});

test('Supply Wagon Wreck remains pending if no eligible physical follow-up can be drawn',{timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-en027-empty-'));
 const port=await freePort(),room='WRECK-EMPTY',save=fixture();
 const catalogue=require('../public/encounter-deck-rules-33624.js').catalog(save);
 save.tiles['0,0']={id:'L040',name:'Stone Circle',terrain:'Plains',traits:['Outdoor'],visited:true,revealed:true,enemies:[]};
 save.encDeck=[{...catalogue.find(card=>card.id==='EN027'),fixedSeverity:7},catalogue.find(card=>card.id==='EN022')];
 save.equipmentDecks.Common=['EQ001'];save.encDiscard=[];save.activeEncounter320=null;
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child,actor;
 t.after(async()=>{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})});
 child=await start(dir,port);actor=await connect(port,room,'Aldric');
 await actor.wait(actor.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const pending=draw.data.result.pending;
 const attempt=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
  encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:{'wreck-equipment-hero':'Aldric'},
 });
 assert.equal(attempt.type,'EXPLORATION_COMMAND_REJECTED');
 assert.match(attempt.data.reason,/No eligible Encounter remains/);
 const current=(await actor.canonical()).data;
 assert.equal(current.explorationAuthority3305.pendingByHero.Aldric.encounterSerial33621,pending.encounterSerial33621);
 assert.deepEqual(current.game.encDeck.map(card=>card.id),['EN022']);
 assert.deepEqual(current.game.encDiscard,[]);
 assert.deepEqual(current.game.inventory.Aldric,[]);
 assert.deepEqual(current.game.equipmentDecks.Common,['EQ001']);
});

for(const scenario of [
 {severity:5,id:'L047',name:'Merchant Caravan',terrain:'Road',expected:['E020'],reputation:1},
 {severity:7,id:'L001',name:'Forest Path',terrain:'Forest',expected:['E021','E020'],reputation:2},
 {severity:7,id:'L000',name:'Stonebrook',terrain:'Village',traits:['Settlement'],expected:['E021','E020'],reputation:-1},
 {severity:5,id:'L001',name:'Forest Path',terrain:'Forest',expected:['E020'],reputation:-1,failedReset:true},
])test(`Lost Child room ${scenario.name} applies the exact ${scenario.failedReset?'failed reset':scenario.reputation<0?'retreat':'defeat'} Reputation once`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-room-en019-'));
 const port=await freePort(),room='LOST-CHILD-ROOM',save=fixture(),clients=[];
 const catalogue=require('../public/encounter-deck-rules-33624.js').catalog(save);
 const {severity,id,name,terrain,expected,reputation}=scenario;
 save.tiles={
  '0,0':{id,name,terrain,traits:scenario.traits||['Outdoor'],edges:{E:true},visited:true,revealed:true,enemies:[]},
  '1,0':{id:'L003',name:'Woodland Clearing',terrain:'Forest',edges:{W:true},visited:true,revealed:true,enemies:[{id:'E020',name:'Unrelated Wolf',hp:7,maxHp:7,armor:0,conditions:[]}]},
 };
 save.encDeck=[{...catalogue.find(card=>card.id==='EN019'),fixedSeverity:severity}];
 save.encDiscard=[];save.activeEncounter320=null;
 if(reputation<0){
  save.campaign.masterworksDowntime1061=true;
  save.campaign.masterworksDowntimeAuthority1061=save.campaign.instanceId32537;
 }
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game:save,adventureStarted32723:true}}));
 let child;
 t.after(async()=>{for(const c of clients)c.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})});
 child=await start(dir,port);
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',token?{rejoinToken3321:token}:{}),m=>m.type==='ROOM_STATE');
  return socket;
 };
 let actor=await join('Aldric');
 let peer=await join('Lyra');
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
 assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
 const pending=draw.data.result.pending;
 assert.equal(pending.card.id,'EN019');
 assert.equal(pending.severity,severity);
 const resolves=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:pending.encounterSerial33621});
 assert.equal(resolves.type,'EXPLORATION_COMMAND_ACK',resolves.data.reason);
 const startState=(await peer.canonical()).data.game;
 assert.equal(startState.reputation,0);
 assert.equal(startState.gold,37);
 assert.deepEqual(startState.encDiscard,[]);
 const wolves=startState.tiles['0,0'].enemies;
 assert.deepEqual(wolves.map(enemy=>enemy.workbookId),expected);
 assert.equal(new Set(wolves.map(enemy=>enemy.roomEnemyId3301)).size,expected.length);
 if(scenario.failedReset){
  const actorAt=actor.messages.length,peerAt=peer.messages.length;
  assert.equal((await actor.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await peer.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  const job=(await Promise.race([actor.wait(actorAt,m=>m.type==='ROUND_RESOLVE'),peer.wait(peerAt,m=>m.type==='ROUND_RESOLVE')])).data;
  const worker=job.resolverRole==='Lyra'?peer:actor;
  const reset=structuredClone((await worker.canonical()).data),game=reset.game;
  game.phase='Hero Phase';game.round=1;game.encDeck=structuredClone(save.encDeck);game.activeEncounter320=null;
  game.tiles['0,0'].enemies=[];
  game.campaign.downtime=true;game.campaign.day=2;game.campaign.questAttempt=2;
  game.campaign.lastQuestOutcome={quest:'Q002',outcome:'Failed',day:1};
  game.campaign.history=[{event:'WE001',...game.campaign.lastQuestOutcome}];
  const result={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state:reset};
  const submit=()=>worker.wait(worker.send('ROUND_RESOLVE_RESULT',result),m=>/^ROUND_RESOLVE_(?:ACK|REJECTED)$/.test(m.type));
  const blockedSave=file+'.tmp';fs.mkdirSync(blockedSave);
  try{
   const rejected=await submit();
   assert.equal(rejected.type,'ROUND_RESOLVE_REJECTED');
   assert.match(rejected.data.reason,/could not be saved/);
   assert.equal((await actor.canonical()).data.game.reputation,0);
  }finally{fs.rmdirSync(blockedSave)}
  const accepted=await submit();
  assert.equal(accepted.type,'ROUND_RESOLVE_ACK',accepted.data.reason);
  assert.equal((await submit()).type,'ROUND_RESOLVE_REJECTED');
 }else if(reputation<0){
  const retreat=async()=>{
   const state=await actor.canonical(),campaign=state.data.game.campaign;
   const cmd={id:'LEAVE-BEFORE-RESCUE',baseRevision:state.revision,campaignId:campaign.instanceId32537,
    event:campaign.activeEvent,quest:campaign.currentQuest,day:campaign.day,questEpoch33626:0};
   return actor.wait(actor.send('QUEST_RETREAT_1061',cmd),m=>m.type.startsWith('QUEST_RETREAT_1061_'));
  };
  const blockedSave=file+'.tmp';fs.mkdirSync(blockedSave);
  try{
   const rejected=await retreat();
   assert.equal(rejected.type,'QUEST_RETREAT_1061_REJECTED');
   assert.match(rejected.data.reason,/could not be saved/);
   assert.equal((await actor.canonical()).data.game.reputation,0);
  }finally{fs.rmdirSync(blockedSave)}
  const accepted=await retreat();
  assert.equal(accepted.type,'QUEST_RETREAT_1061_ACK',accepted.data.reason);
  assert.equal((await retreat()).type,'QUEST_RETREAT_1061_REJECTED');
 }else{
  for(const [i,wolf] of wolves.entries()){
   const cost=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
   assert.equal(cost.type,'TURN_COMMAND_ACK',cost.data.reason);
   const defeated=await actor.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:wolf.roomEnemyId3301,hpDelta:-wolf.hp,remove:true}]});
   assert.equal(defeated.type,'COMBAT_COMMAND_ACK',defeated.data.reason);
   const current=(await peer.canonical()).data.game;
   assert.equal(current.reputation,i+1===wolves.length?reputation:0);
   if(severity===7&&i===0){
    const crew=[actor,peer];
    const tokens=await Promise.all(crew.map(socket=>socket.wait(0,m=>m.type==='REJOIN_CREDENTIAL')));
    for(const socket of clients)socket.close();
    await stop(child);child=await start(dir,port);
    actor=await join('Aldric',tokens[0].data.token);peer=await join('Lyra',tokens[1].data.token);
    const resumed=(await peer.canonical()).data.game;
    assert.equal(resumed.reputation,0);
    assert.deepEqual(resumed.scoutPatrol1061.entries[pending.encounterSerial33621].defeatedIds,[wolf.roomEnemyId3301]);
    assert.deepEqual(resumed.tiles['0,0'].enemies.map(enemy=>enemy.workbookId),['E020']);
   }
  }
 }
 const ended=(await peer.canonical()).data.game;
 assert.equal(ended.reputation,reputation);
 assert.equal(ended.gold,37);
 assert.equal(ended.activeEncounter320,null);
 assert.equal(ended.tiles['1,0'].enemies.length,1);
 const row=ended.scoutPatrol1061?.entries[pending.encounterSerial33621];
 if(scenario.failedReset){
  assert.deepEqual(ended.encDeck.map(card=>card.id),['EN019']);
  assert.deepEqual(ended.encDiscard,[]);
  assert.equal(row,undefined);
 }else{
  assert.deepEqual(ended.encDiscard.map(card=>card.id),['EN019']);
  assert.equal(row.stage,reputation<0?'failed':'resolved');
  assert.equal(row.defeatedIds.length,reputation<0?0:expected.length);
 }
 const token=(await actor.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
 for(const c of clients)c.close();
 await stop(child);child=await start(dir,port);actor=await join('Aldric',token);
 const restored=(await actor.canonical()).data.game;
 assert.equal(restored.reputation,reputation);
 assert.deepEqual(restored.encDiscard.map(card=>card.id),ended.encDiscard.map(card=>card.id));
 assert.equal(restored.scoutPatrol1061?.entries[pending.encounterSerial33621]?.stage,row?.stage);
});

const supplyRouteMine={id:'L031',name:'Goblin Mines',terrain:'Mine',traits:['Underground','Goblin Mine']};
for(const scenario of [
 {site:inspiredSearchRoad,quest:'Q003',event:'WE001',rejoin:true},
 {site:encampmentSearchSite,quest:'Q004',event:'WE002'},
 {site:supplyRouteMine,quest:'Q009',event:'WE003'},
 {site:caveSearchSite,quest:'Q009',event:'WE003',ineligible:true},
])test(`SD093 paid Supply Route Search awards its independent supplies at ${scenario.site.name}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-supply-route-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-SUPPLY-ROUTE',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD093',site:scenario.site},scenario.quest,scenario.event);
  g.searchDeck[0]={...g.searchDeck[0],uid:'physical-SD093'};
  g.encDeck=regionalEncounterCards.catalog(g).filter(card=>card.id==='EN001');g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD093']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  if(scenario.ineligible){
   assert.equal(draw.data.result.noEligible,true);assert.equal(draw.data.result.pending,undefined);
   const saved=read().game;
   assert.equal(saved.gold,100);assert.equal(saved.tiles['0,0'].searchCount,0);
   assert.deepEqual(saved.searchDeck.map(card=>card.id),['SD093']);
   t.diagnostic(JSON.stringify({site:scenario.site.id,eligible:false,searches:0,gold:100,cardRetained:true}));
   return;
  }
  assert.equal(draw.data.result.pending.card.id,'SD093');assert.equal(draw.data.turn.actions.Aldric,2);
  const before=read(),command={id:'supply-route-gold-resolve'};
  if(scenario.rejoin){
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'supply-route-wrong-owner'})).type,'EXPLORATION_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),before);assert.equal((await peer.canonical()).data.game.gold,100);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const settled=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.deepEqual(settled.data.result.searchGoldReward,{cardId:'SD093',name:'Supply Route',gold:20,loot:[]});
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const assertState=state=>{
   const {game}=state;
   assert.equal(game.gold,120);assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(game.searchDeck,[]);assert.deepEqual(game.lootDeck,before.game.lootDeck);
   assert.deepEqual(game.partySearchDiscard1058.map(card=>[card.id,card.uid]),[['SD093','physical-SD093']]);
   assert.deepEqual(game.encDeck,before.game.encDeck);assert.deepEqual(game.encDiscard,before.game.encDiscard);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
   const ledger=game.goldLedger1067.entries.filter(entry=>entry.cardId==='SD093');
   assert.deepEqual(ledger.map(entry=>[entry.source,entry.cardId,entry.delta,entry.balance]),[['Search reward','SD093',20,120]]);
  };
  assertState(read());assertState((await peer.canonical()).data);
  if(scenario.rejoin){
   actor.close();peer.close();await stop(child);await open();assertState((await peer.canonical()).data);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
   assertState(read());
  }
  t.diagnostic(JSON.stringify({site:scenario.site.id,quest:scenario.quest,actions:[3,2],searches:1,gold:[100,120],
   ledger:'SD093 Search reward',physicalSearchDiscarded:true,unchangedLootAndEncounters:true,duplicateIgnored:true,
   ...(scenario.rejoin?{wrongOwnerRejected:true,rollback:true,rejoin:true}:{})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const rockyInspectionSite={id:'L009',name:'Rocky Pass',terrain:'Hills',type:'Pass',traits:['Outdoor','Rocky Chokepoint']};
for(const scenario of [
 {id:'SD025',quest:'Q003',event:'WE001',choice:{action:'skip'},gold:20},
 {id:'SD025',quest:'Q004',event:'WE002',site:encampmentSearchSite,choice:{action:'keep'},gold:20},
 {id:'SD025',quest:'Q010',event:'WE004',site:lookoutSearchSite,choice:{action:'bottom'},end:['EN030','EN003','EN004','EN001'],gold:20,rejoin:true},
 {id:'SD025',quest:'Q003',event:'WE001',empty:true,gold:20},
 {id:'SD025',quest:'Q010',event:'WE004',site:fortressSearchSite,ineligible:true},
 {id:'SD041',quest:'Q003',event:'WE001',choice:{action:'keep'},gold:0},
 {id:'SD041',quest:'Q007',event:'WE003',site:caravanSearchSite,choice:{action:'bottom'},end:['EN030','EN003','EN004','EN001'],gold:0,rejoin:true},
 {id:'SD041',quest:'Q010',event:'WE004',site:rockyInspectionSite,choice:{action:'bottom'},end:['EN030','EN003','EN004','EN001'],gold:0},
 {id:'SD041',quest:'Q009',event:'WE003',site:rockyInspectionSite,empty:true,gold:0},
 {id:'SD041',quest:'Q009',event:'WE003',site:caveSearchSite,ineligible:true},
 {id:'SD086',quest:'Q003',event:'WE001',choice:{action:'bottom'},end:['EN030','EN003','EN004','EN001'],rejoin:true},
 {id:'SD086',quest:'Q004',event:'WE002',choice:{action:'keep'}},
 {id:'SD086',quest:'Q008',event:'WE003'},
 {id:'SD086',quest:'Q010',event:'WE004'},
 {id:'SD086',quest:'Q003',event:'WE001',empty:true},
 {id:'SD086',quest:'Q009',event:'WE003',site:supplyRouteMine,ineligible:true},
 {id:'SD094',quest:'Q010',event:'WE004',site:fortressSearchSite,choice:{order:[2,0,1]},end:['EN003','EN001','EN030','EN004'],rejoin:true},
 {id:'SD094',quest:'Q004',event:'WE002',site:encampmentSearchSite,choice:{order:[1,0]},count:2,end:['EN030','EN001']},
 {id:'SD094',quest:'Q009',event:'WE003',site:caveSearchSite,ineligible:true},
])test(`${scenario.id} paid Encounter deck inspection at ${scenario.site?.name??'Forest Path'} in ${scenario.event}${scenario.empty?' with only discard stock':''}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-encounter-inspection-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-INSPECTION',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:scenario.id,site:scenario.site},scenario.quest,scenario.event);
  g.searchDeck[0]={...g.searchDeck[0],uid:'physical-inspection-search'};
  const catalog=regionalEncounterCards.catalog(g),ids=['EN001','EN030','EN003','EN004'];
  g.encDeck=scenario.empty?[]:ids.slice(0,scenario.count??ids.length).map(id=>catalog.find(card=>card.id===id));
  g.encDiscard=[catalog.find(card=>card.id==='EN006')];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[scenario.id]});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(scenario.ineligible){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.result.pending,undefined);
   const {game}=read();assert.equal(game.gold,100);assert.equal(game.tiles['0,0'].searchCount,0);
   assert.deepEqual(game.encDeck,g.encDeck);assert.deepEqual(game.encDiscard,g.encDiscard);
   t.diagnostic(JSON.stringify({site:scenario.site.id,allowed:false,gold:100,searches:0,physicalDecksUnchanged:true}));
   return;
  }
  assert.equal(paid.data.result.pending.card.id,scenario.id);assert.equal(paid.data.turn.actions.Aldric,2);
  const before=read(),limit=scenario.id==='SD094'?3:1;
  const offer=before.game.encDeck.slice(0,limit),inspect=scenario.choice?.action==='skip'?scenario.choice:
   scenario.choice&&{...scenario.choice,expected:JSON.stringify(offer)};
  const command={id:'inspection-search-resolve',...(inspect?{searchGoldInspection1061:inspect}:{})};
  if(scenario.rejoin){
   const wrong=await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'inspection-wrong-owner'});
   assert.equal(wrong.type,'EXPLORATION_COMMAND_REJECTED');
   const stale=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'inspection-stale',
    searchGoldInspection1061:{...inspect,expected:'[]'}});
   assert.equal(stale.type,'EXPLORATION_COMMAND_REJECTED');
   const wrongChoice=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'inspection-malformed',
    searchGoldInspection1061:{...inspect,...(limit===1?{action:'shuffle'}:{order:[0,0,0]})}});
   assert.equal(wrongChoice.type,'EXPLORATION_COMMAND_REJECTED');assert.deepEqual(read(),before);
   if(scenario.id==='SD041'){
    const skipped=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'required-inspection-skipped',
     searchGoldInspection1061:{action:'skip'}});
    assert.equal(skipped.type,'EXPLORATION_COMMAND_REJECTED');assert.deepEqual(read(),before);
   }
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),before);assert.deepEqual((await peer.canonical()).data.game.encDeck,before.game.encDeck);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  const gold=scenario.gold??10;
  assert.equal(done.data.result.searchGoldReward.gold,gold);assert.deepEqual(done.data.result.searchGoldReward.loot,[]);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const expected=(scenario.end??before.game.encDeck.map(card=>card.id)).map(id=>before.game.encDeck.find(card=>card.id===id));
  const assertState=state=>{
   const {game}=state;
   assert.equal(game.gold,100+gold);assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(game.encDeck,expected);assert.deepEqual(game.encDiscard,before.game.encDiscard);
   assert.deepEqual(game.searchDeck,[]);
   assert.deepEqual(game.partySearchDiscard1058.map(card=>[card.id,card.uid]),[[scenario.id,'physical-inspection-search']]);
   assert.deepEqual(game.lootDeck,before.game.lootDeck);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
   assert.deepEqual(game.goldLedger1067.entries.filter(entry=>entry.cardId===scenario.id).map(entry=>entry.delta),gold?[gold]:[]);
  };
  assertState(read());assertState((await peer.canonical()).data);
  if(scenario.rejoin){actor.close();peer.close();await stop(child);await open();assertState((await peer.canonical()).data)}
  t.diagnostic(JSON.stringify({site:scenario.site?.id??'L001',quest:scenario.quest,event:scenario.event,actions:[3,2],searches:1,
   gold:[100,100+gold],inspected:inspect?.expected?offer.map(card=>card.id):[],deck:expected.map(card=>card.id),
   encounterDiscardUnchanged:true,physicalSearchDiscarded:true,
   ...(scenario.rejoin?{wrongOwnerRejected:true,malformedOrderRejected:true,staleOfferRejected:true,rollback:true,rejoined:true}:{})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const scenario of [
 {id:'SD052',site:caveSearchSite,status:'Slowed',recipients:['Aldric','Lyra']},
 {id:'SD052',site:recoveryRiverSearchSite,status:'Slowed',recipients:['Aldric'],remote:true},
 {id:'SD052',site:caveSearchSite,status:'Slowed',recipients:['Aldric','Lyra'],prior:true},
 {id:'SD052',site:caveSearchSite,status:'Slowed',recipients:['Aldric','Lyra'],legacy:true},
 {id:'SD052',site:regionalEncounterSites.FOREST,status:'Slowed',ineligible:true},
])test(`SD052 paid Search Condition at ${scenario.site.name}${scenario.prior?' with an existing grant':scenario.legacy?' from a saved active turn':''}`,
 {timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-condition-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-CONDITION',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const ack=(command,type)=>assert.equal(command.type,type,command.data.reason);
 async function join(){
  child=await start(dir,port,{confirmListeningChild:true});
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,scenario,'Q009','WE003');
  if(scenario.remote){g.lyra.x=1;g.tiles['1,0']={...regionalEncounterSites.FOREST,revealed:true,visited:true,enemies:[]};}
  if(scenario.prior){g.lyra.conditions=['Slowed'];g.lyra.statusDurations33628={Slowed:{source:'earlier-effect',duration:'Until removed.',round:1}};}
  if(scenario.legacy){
   g.roomAuthority3300={version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Aldric',
    started:{Aldric:true,Lyra:false},actions:{Aldric:3,Lyra:0},startSeqByHero:{Aldric:1,Lyra:0},
    passed:{Aldric:false,Lyra:false},activationSeq:1,seq:4};
   g.statusActivation33627={start:'saved-short-start-token'};
  }
  g.encDeck=[regionalEncounterCards.catalog(g).find(card=>card.id==='EN001')];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await join();ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND_ACK');
  const drawn=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[scenario.id]});
  ack(drawn,'EXPLORATION_COMMAND_ACK');
  if(scenario.ineligible){
   assert.equal(drawn.data.result.noEligible,true);assert.equal(drawn.data.turn.actions.Aldric,3);
   assert.equal(read().game.tiles['0,0'].searchCount,0);return;
  }
  assert.equal(drawn.data.result.pending.card.id,scenario.id);assert.equal(drawn.data.turn.actions.Aldric,2);
  const command={id:'exact-search-condition'};
  ack(await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command),'EXPLORATION_COMMAND_REJECTED');
  const reserved=read();fs.mkdirSync(file+'.tmp');
  try{
   const failed=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
   ack(failed,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/i);
   assert.deepEqual(read(),reserved);
  }finally{fs.rmdirSync(file+'.tmp');}
  const resolved=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  ack(resolved,'EXPLORATION_COMMAND_ACK');
  assert.deepEqual(resolved.data.result.conditionSearch1061,scenario.recipients);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const settled=read().game;
  assert.equal(settled.tiles['0,0'].searchCount,1);assert.equal(settled.actions,2);
  assert.deepEqual(settled.partySearchDiscard1058.map(card=>card.id),[scenario.id]);
  assert.deepEqual(settled.encDeck.map(card=>card.id),['EN001']);
  for(const name of ['Aldric','Lyra']){
   const unit=statusRules.body(settled,name),affected=scenario.recipients.includes(name);
   assert.equal(statusRules.has(unit,scenario.status),affected);
   if(affected)assert.ok(unit.statusDurations33628[scenario.status].sources.some(source=>source.source===scenario.id));
  }
  actor.close();peer.close();await stop(child);await join();
  assert.equal(statusRules.has((await peer.canonical()).data.game,scenario.status),true);
  ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND_ACK');
  ack(await actor.rpc('TURN_COMMAND','PASS'),'TURN_COMMAND_ACK');
  assert.equal(statusRules.has(read().game,scenario.status),true);
  ack(await peer.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND_ACK');
  const from=[actor.messages.length,peer.messages.length];
  ack(await peer.rpc('TURN_COMMAND','PASS'),'TURN_COMMAND_ACK');
  assert.equal(statusRules.has(read().game.lyra,'Slowed'),!!scenario.prior);
  const job=(await Promise.race([actor.wait(from[0],message=>message.type==='ROUND_RESOLVE'),
   peer.wait(from[1],message=>message.type==='ROUND_RESOLVE')])).data;
  const worker=job.resolverRole==='Lyra'?peer:actor,state=(await worker.canonical()).data;
  Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
  const rolled=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
   beforeDigest:job.beforeDigest,fromRound:1,state}),message=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(message.type));
  ack(rolled,'ROUND_RESOLVE_ACK');
  ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN',{round:2}),'TURN_COMMAND_ACK');
  assert.equal(statusRules.has(read().game,'Slowed'),true);
  ack(await actor.rpc('TURN_COMMAND','PASS',{round:2}),'TURN_COMMAND_ACK');
  assert.equal(statusRules.has(read().game,'Slowed'),false);
  if(scenario.prior)assert.deepEqual(read().game.lyra.statusDurations33628.Slowed.sources.map(source=>source.source),['earlier-effect']);
  t.diagnostic(JSON.stringify({row:scenario.id,site:scenario.site.id,recipients:scenario.recipients,
   ownerExpiredAfterNextTurn:true,otherExpiredOnce:true,heldThroughRestart:true,rollback:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const scenario of [
 {label:'Stand Firm on the final Action',site:regionalEncounterSites.FOREST,accept:true,start:1},
 {label:'Stand Firm declined',site:inspiredSearchRoad},
 {label:'a separate persistent Rooted grant',site:lookoutSearchSite,prior:true},
 {label:'Ward',site:regionalEncounterSites.FOREST,protection:'Ward'},
 {label:'Unstoppable',site:regionalEncounterSites.FOREST,protection:'Unstoppable'},
 {label:'an ineligible River',site:recoveryRiverSearchSite,ineligible:true},
])test(`SD046 hosted Hidden Snare at ${scenario.site.name} with ${scenario.label}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-hidden-snare-')),port=await freePort(),g=fixture(),clients=[];
 const room='HIDDEN-SNARE',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const reply=(message,type)=>assert.equal(message.type,type,message.data.reason);
 async function join(){
  child=await start(dir,port,{confirmListeningChild:true});
  actor=await connect(port,room,'Seraphine');peer=await connect(port,room,'Aldric');clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD046',site:scenario.site},'Q004','WE002');
  const startActions=scenario.start??3,standFirm=uid=>({id:'H006-018',uid,name:'Stand Firm',speed:'Reaction',cost:0});
  const first=standFirm('H006-018-0'),second=standFirm('H006-018-1');
  Object.assign(g,{partyHeroes:['Seraphine','Aldric'],activeHero:'Seraphine',actions:0,
   seraphine:{hp:10,maxHp:10,actions:startActions,x:0,y:0,conditions:scenario.protection?[scenario.protection]:scenario.prior?['Rooted']:[]},
   seraphineHand:[first,second],seraphineDiscard:[],seraphineDeck:[{id:'H006-001',uid:'H006-001-0',name:'Blessed Strike',speed:'Action',cost:1}],
   roomAuthority3300:{version:'3.36.21',round:1,phase:'Hero Phase',turnHero:'Seraphine',started:{Seraphine:true,Aldric:false},
    actions:{Seraphine:startActions,Aldric:0},startSeqByHero:{Seraphine:1,Aldric:0},passed:{Seraphine:false,Aldric:false},activationSeq:1,seq:4}});
  if(scenario.prior)g.seraphine.statusDurations33628={Rooted:{source:'earlier-effect',duration:'Until removed.',round:1}};
  g.encDeck=[regionalEncounterCards.catalog(g).find(card=>card.id==='EN001')];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await join();reply(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND_ACK');
  const drawn=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD046']});
  reply(drawn,'EXPLORATION_COMMAND_ACK');
  if(scenario.ineligible){
   assert.equal(drawn.data.result.noEligible,true);assert.equal(drawn.data.turn.actions.Seraphine,startActions);
   assert.equal(read().game.tiles['0,0'].searchCount,0);assert.deepEqual(read().game.searchDeck.map(card=>card.id),['SD046']);
   return;
  }
  assert.equal(drawn.data.result.pending.card.id,'SD046');assert.equal(drawn.data.turn.actions.Seraphine,startActions-1);
  const command={id:'hidden-snare-resolve',...(scenario.accept?{standFirmCardUid1061:second.uid}:{})};
  const pending=read();
  if(scenario.accept||scenario.protection){
   reply(await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'snare-peer',standFirmCardUid1061:second.uid}),'EXPLORATION_COMMAND_REJECTED');
   const premature=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'snare-wrong-card',standFirmCardUid1061:scenario.protection?second.uid:'H006-001-0'});
   reply(premature,'EXPLORATION_COMMAND_REJECTED');assert.match(premature.data.reason,/Stand Firm/);
   assert.deepEqual(read(),pending);
  }
  if(scenario.accept){
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    reply(failed,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/);
    assert.deepEqual(read(),pending);
   }finally{fs.rmdirSync(file+'.tmp');}
  }
  const resolved=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  reply(resolved,'EXPLORATION_COMMAND_ACK');
  const rooted=!scenario.accept&&!scenario.protection;
  assert.deepEqual(resolved.data.result.conditionSearch1061,rooted?['Seraphine']:[]);
  assert.equal(!!resolved.data.result.standFirm1061,!!scenario.accept);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const assertSettlement=game=>{
   assert.equal(game.round,1);assert.equal(game.tiles['0,0'].searchCount,1);assert.equal(game.seraphine.actions,startActions-1);
   assert.deepEqual(game.partySearchDiscard1058.map(card=>card.id),['SD046']);assert.deepEqual(game.encDeck.map(card=>card.id),['EN001']);
   assert.deepEqual(game.conditions,[]);assert.deepEqual(game.seraphine.conditions,rooted?['Rooted']:[]);
   assert.deepEqual(game.seraphineHand,scenario.accept?[first]:[first,second]);assert.deepEqual(game.seraphineDiscard,scenario.accept?[second]:[]);
   if(rooted)assert.ok(game.seraphine.statusDurations33628.Rooted.sources.some(source=>source.source==='SD046'&&source.duration==='Until the end of your turn.'));
  };
  assertSettlement(read().game);assertSettlement((await peer.canonical()).data.game);
  actor.close();peer.close();await stop(child);await join();assertSettlement((await peer.canonical()).data.game);
  if(scenario.accept){
   const finished=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   reply(finished,'TURN_COMMAND_REJECTED');assert.match(finished.data.reason,/already completed their turn/);
  }
  else{
   reply(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND_ACK');
   reply(await actor.rpc('TURN_COMMAND','PASS'),'TURN_COMMAND_ACK');
  }
  const afterPass=read().game;
  assert.equal(afterPass.round,1);assert.deepEqual(afterPass.seraphine.conditions,scenario.prior?['Rooted']:[]);
  if(scenario.prior)assert.deepEqual(afterPass.seraphine.statusDurations33628.Rooted.sources.map(source=>source.source),['earlier-effect']);
  t.diagnostic(JSON.stringify({site:scenario.site.id,actions:[startActions,startActions-1],rooted,
   standFirmUid:scenario.accept?second.uid:null,protectionConsumed:scenario.protection||null,
   expiredOnSameTurn:rooted,autoPassedFinalAction:!!scenario.accept,preservedEarlierRooted:!!scenario.prior,
   heldThroughRestart:true,rollback:!!scenario.accept}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const scenario of [
 {label:'clears only its own grant after paying one Action',clear:true,prior:true},
 {label:'leaves the searching Hero Rooted after declining'},
 {label:'cannot clear the webs after using the final Action',start:1},
 {label:'accepts the free physical Stand Firm on the final Action',start:1,standFirm:true},
])test(`SD053 hosted Webbed Passage ${scenario.label}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-webbed-passage-')),port=await freePort(),g=fixture(),clients=[];
 const room='WEBBED-PASSAGE',file=path.join(dir,room+'.json'),hero=scenario.standFirm?'Seraphine':'Aldric';
 const otherHero='Lyra',startActions=scenario.start??3;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 let child,actor,peer;
 const ack=(message,type)=>assert.equal(message.type,type,message.data.reason);
 async function join(){
  child=await start(dir,port,{confirmListeningChild:true});
  actor=await connect(port,room,hero);peer=await connect(port,room,otherHero);clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),message=>message.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD053',site:caveSearchSite},'Q004','WE002');
  const card={id:'H006-018',uid:'H006-018-1',name:'Stand Firm',speed:'Reaction',cost:0};
  if(scenario.standFirm)Object.assign(g,{partyHeroes:[hero,otherHero],
   seraphine:{hp:11,maxHp:11,actions:startActions,x:0,y:0,conditions:[]},seraphineHand:[card],seraphineDeck:[],seraphineDiscard:[]});
  if(scenario.prior){g.conditions=['Rooted'];g.statusDurations33628={Rooted:{source:'earlier-effect',duration:'Until removed.',round:1}};}
  Object.assign(g,{activeHero:hero,roomAuthority3300:{version:'3.36.21',round:1,phase:'Hero Phase',turnHero:hero,
   started:{[hero]:true,Lyra:false},actions:{[hero]:startActions,Lyra:0},startSeqByHero:{[hero]:1,Lyra:0},
   passed:{[hero]:false,Lyra:false},activationSeq:1,seq:4}});
  g.encDeck=[regionalEncounterCards.catalog(g).find(row=>row.id==='EN001')];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await join();ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND_ACK');
  const drawn=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD053']});
  ack(drawn,'EXPLORATION_COMMAND_ACK');assert.equal(drawn.data.result.pending.card.id,'SD053');
  assert.equal(drawn.data.turn.actions[hero],startActions-1);
  const command={id:'resolve-webbed-passage',...(scenario.clear?{clearWebbedPassage1061:true}:{}),
   ...(scenario.standFirm?{standFirmCardUid1061:card.uid}:{})};
  const pending=read();
  ack(await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command),'EXPLORATION_COMMAND_REJECTED');
  if(startActions===1){
   const noAction=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'clear-unavailable',clearWebbedPassage1061:true});
   ack(noAction,'EXPLORATION_COMMAND_REJECTED');assert.match(noAction.data.reason,/1 available Action/);
  }
  if(scenario.clear){
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    ack(failed,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/);
    assert.deepEqual(read(),pending);
   }finally{fs.rmdirSync(file+'.tmp');}
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  ack(done,'EXPLORATION_COMMAND_ACK');assert.equal(!!done.data.result.webbedPassageCleared1061,!!scenario.clear);
  assert.equal(!!done.data.result.standFirm1061,!!scenario.standFirm);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const expected=game=>{
   const unit=statusRules.body(game,hero);
   assert.equal(unit.actions,startActions-1-Number(!!scenario.clear));assert.deepEqual(game.lyra.conditions,[]);
   assert.equal(statusRules.has(unit,'Rooted'),!scenario.standFirm);
   assert.equal(unit.statusDurations33628?.Rooted?.sources?.some(source=>source.source==='SD053')??false,!scenario.clear&&!scenario.standFirm);
   if(scenario.clear)assert.deepEqual(unit.statusDurations33628.Rooted.sources.map(source=>source.source),['earlier-effect']);
   if(scenario.standFirm){assert.deepEqual(game.seraphineHand,[]);assert.deepEqual(game.seraphineDiscard,[card]);}
   assert.equal(game.tiles['0,0'].searchCount,1);assert.deepEqual(game.partySearchDiscard1058.map(row=>row.id),['SD053']);
   assert.deepEqual(game.encDeck.map(row=>row.id),['EN001']);
  };
  expected(read().game);expected((await peer.canonical()).data.game);
  actor.close();peer.close();await stop(child);await join();expected((await peer.canonical()).data.game);
  if(startActions===3){
   ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND_ACK');
   ack(await actor.rpc('TURN_COMMAND','PASS'),'TURN_COMMAND_ACK');
   assert.equal(statusRules.has(read().game,'Rooted'),true);
  }
  t.diagnostic(JSON.stringify({hero,terrain:caveSearchSite.id,actions:[startActions,startActions-1-Number(!!scenario.clear)],
   clear:!!scenario.clear,standFirm:!!scenario.standFirm,preservesEarlierRooted:!!scenario.prior,retainedOnRestart:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

const prisonerMessagePens={id:'L023',name:'Prison Pens',terrain:'Fortress',type:'Prison',traits:['Outdoor','Prison']};
for(const scenario of [
 {site:encampmentSearchSite,quest:'Q006',event:'WE002',gain:true},
 {site:prisonerMessagePens,quest:'Q009',event:'WE003',gain:true,escort:true,rejoin:true},
 {site:prisonerMessagePens,quest:'Q009',event:'WE003',resolved:true},
 {site:encampmentSearchSite,quest:'Q002',event:'WE001'},
 {site:caveSearchSite,quest:'Q009',event:'WE003',ineligible:true},
])test(`SD091 paid Prisoner Message at ${scenario.site.name} in ${scenario.quest}${scenario.resolved?' after the attempt resolves':''}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-prisoner-message-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-PRISONER-MESSAGE',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD091',site:scenario.site},scenario.quest,scenario.event);
  g.campaign.genericQuest={id:scenario.quest,resolved:!!scenario.resolved,flags:scenario.escort?{rolandFreed:true}:{}};
  g.campaign.effects=['A rumor about captives in another Quest'];
  g.lootDeck=['LT034','LT002','LT117'];g.lootDiscard=[];
  g.encDeck=regionalEncounterCards.catalog(g).filter(card=>card.id==='EN001');g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD091']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(scenario.ineligible){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.result.pending,undefined);
   assert.equal(read().game.tiles['0,0'].searchCount,0);assert.deepEqual(read().game.lootDeck,g.lootDeck);
   assert.deepEqual(read().game.searchDeck.map(card=>card.id),['SD091']);
   t.diagnostic(JSON.stringify({site:scenario.site.id,eligible:false,searches:0,lootUnchanged:true}));
   return;
  }
  assert.equal(paid.data.result.pending.card.id,'SD091');assert.equal(paid.data.turn.actions.Aldric,0);
  const before=read(),command={id:'prisoner-message-resolve'};
  if(scenario.rejoin){
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{id:'prisoner-message-wrong-owner'})).type,'EXPLORATION_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),before);assert.equal((await peer.canonical()).data.game.actions,0);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.searchStats1061,scenario.gain?{name:'Prisoner Message',damage:[],actions:1}:undefined);
  assert.equal(done.data.result.prisonerMessageLoot1061?.itemId,scenario.gain?undefined:'LT002');
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const assertState=state=>{
   const {game}=state;
   assert.equal(game.gold,100);assert.equal(game.actions,Number(!!scenario.gain));
   assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(game.searchDeck.map(card=>card.id),['SD091']);assert.deepEqual(game.encDeck,before.game.encDeck);
   assert.deepEqual(game.encDiscard,before.game.encDiscard);assert.deepEqual(game.lootDiscard,before.game.lootDiscard);
   assert.deepEqual(game.lootDeck,scenario.gain?g.lootDeck:['LT034','LT117']);
   assert.deepEqual(game.inventory.Aldric,scenario.gain?[]:[{key:'loot:LT002',kind:'loot',id:'LT002',qty:1}]);
   assert.deepEqual(game.inventory.Lyra,[]);
   assert.equal(state.explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  assertState(read());assertState((await peer.canonical()).data);
  if(scenario.rejoin){
   actor.close();peer.close();await stop(child);await open();assertState((await peer.canonical()).data);
   const pass=await actor.rpc('TURN_COMMAND','PASS');assert.equal(pass.type,'TURN_COMMAND_ACK',pass.data.reason);
   assert.equal(pass.data.turn.actions.Aldric,1);
   assert.equal((await peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal((await peer.canonical()).data.game.actions,1);
   const marks=[actor.messages.length,peer.messages.length];
   assert.equal((await peer.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   const job=(await Promise.race([actor.wait(marks[0],m=>m.type==='ROUND_RESOLVE'),peer.wait(marks[1],m=>m.type==='ROUND_RESOLVE')])).data;
   const worker=job.resolverRole==='Lyra'?peer:actor,state=(await worker.canonical()).data;
   Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
   const next=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
    beforeDigest:job.beforeDigest,fromRound:1,state}),m=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(m.type));
   assert.equal(next.type,'ROUND_RESOLVE_ACK',next.data.reason);
   assert.equal(read().game.round,2);assert.equal(read().game.actions,0);
  }
  t.diagnostic(JSON.stringify({site:scenario.site.id,quest:scenario.quest,event:scenario.event,lastAction:[1,0,Number(!!scenario.gain)],
   searchLimitUsed:1,loot:scenario.gain?null:'LT002',staleCaptiveRumorPresent:true,
   ...(scenario.rejoin?{wrongOwnerRejected:true,rollback:true,rejoined:true,retainedThroughPass:1,followingRoundBeforeClaim:0,escort:true}:{})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const scenario of [
 {name:'swap the top two and retry after failed persistence',site:lookoutSearchSite,order:'swap',restart:true},
 {name:'keep the top two in their original order',site:lookoutSearchSite,order:'keep'},
 {name:'inspect the single available Search card',site:lookoutSearchSite,order:'keep',single:true},
 {name:'skip the card without the Outdoor Trait and refund the Action',
  site:{id:'L015',name:'Warg Den',terrain:'Cave',type:'Beast Lair',traits:['Underground','Beast Lair']},forbidden:true},
])test(`SD010 paid Traveler’s Journal can ${scenario.name}`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-journal-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-TRAVELERS-JOURNAL',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');
  clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD010',site:scenario.site},'Q003','WE001');
  g.searchDeck[0]={...g.searchDeck[0],uid:'journal-physical'};
  const cards=(scenario.forbidden?[]:scenario.single?['SD001']:['SD001','SD002','SD003']).map((id,index)=>
   ({...printedSearchCards.find(card=>card.id===id),uid:'journal-peek-'+index}));
  g.searchDeck.push(...cards);
  g.partySearchDiscard1058=[{...printedSearchCards.find(card=>card.id==='SD007'),uid:'journal-old-discard'}];
  g.encDeck=regionalEncounterCards.catalog(g).filter(card=>card.id==='EN020');
  g.pool=[{id:'L003',name:'Woodland Clearing',terrain:'Forest'}];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD010']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(scenario.forbidden){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.turn.actions.Aldric,3);
   assert.deepEqual(read().game.searchDeck.map(card=>card.uid),['journal-physical']);
   assert.equal(read().game.tiles['0,0'].searchCount,0);
   t.diagnostic(JSON.stringify({site:scenario.site.id,eligible:false,actions:[3,3],searches:0}));return;
  }
  assert.equal(paid.data.result.pending.card.uid,'journal-physical');
  assert.equal(paid.data.turn.actions.Aldric,2);
  const before=read(),expected=cards.slice(0,2).map(card=>card.uid);
  assert.equal(before.game.tiles['0,0'].searchCount,0);
  assert.deepEqual(before.game.searchDeck.map(card=>card.uid),cards.map(card=>card.uid));
  const command={id:'travelers-journal-choice',journalSearchChoice1061:{expected,order:scenario.order}};
  if(scenario.restart){
   const stale=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{journalSearchChoice1061:{expected:[...expected].reverse(),order:'swap'}});
   assert.equal(stale.type,'EXPLORATION_COMMAND_REJECTED');assert.match(stale.data.reason,/current top Search/);
   const wrongOwner=await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
   assert.equal(wrongOwner.type,'EXPLORATION_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),before);
    assert.deepEqual((await peer.canonical()).data.game.searchDeck,before.game.searchDeck);
   }finally{fs.rmdirSync(file+'.tmp')}
   actor.close();peer.close();await stop(child);await open();
   const resumed=(await actor.canonical()).data;
   assert.equal(resumed.game.actions,2);assert.equal(resumed.game.tiles['0,0'].searchCount,0);
   assert.equal(resumed.explorationAuthority3305.pendingByHero.Aldric.card.uid,'journal-physical');
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);assert.equal(done.data.result.journalSearch1061,true);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const afterOrder=(scenario.order==='swap'?[cards[1],cards[0],...cards.slice(2)]:cards).map(card=>card.uid);
  const assertState=({game,explorationAuthority3305})=>{
   assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(game.searchDeck.map(card=>card.uid),afterOrder);
   assert.deepEqual(game.partySearchDiscard1058.map(card=>card.uid),['journal-old-discard','journal-physical']);
   assert.deepEqual(game.pool,before.game.pool);assert.deepEqual(game.encDeck,before.game.encDeck);
   assert.equal(game.gold,before.game.gold);assert.deepEqual(game.lootDeck,before.game.lootDeck);
   assert.equal(explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  assertState(read());assertState((await peer.canonical()).data);
  if(scenario.restart){actor.close();peer.close();await stop(child);await open();assertState((await peer.canonical()).data)}
  t.diagnostic(JSON.stringify({site:scenario.site.id,inspected:expected,order:scenario.order,afterOrder,actions:[3,2,2],
   searchCount:[0,0,1],discard:['journal-old-discard','journal-physical'],unrelatedDecksUnchanged:true,
   ...(scenario.restart?{wrongOwnerRejected:true,invalidExpectedRejected:true,rollback:true,rejoinedBeforeAndAfter:true}:{})}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const watcherHills={id:'L009',name:'Rocky Pass',terrain:'Hills',type:'Mountain Pass',traits:['Outdoor','Rocky','Difficult Terrain']};
for(const scenario of [
 {id:'SD026',site:caveSearchSite,order:'discard',restart:true},
 {id:'SD026',site:caveSearchSite,order:'keep',cap:true},
 {id:'SD026',site:lookoutSearchSite,forbidden:true},
 {id:'SD037',site:watcherHills,order:[2,0,1],restart:true},
 {id:'SD037',site:watcherHills,order:[1,2,0]},
 {id:'SD037',site:caveSearchSite,forbidden:true},
])test(`${scenario.id} paid Search inspection at ${scenario.site.name} ${scenario.forbidden?'filters the printed terrain':JSON.stringify(scenario.order)}`,
 {timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-inspection-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-DECK-INSPECTION',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  const grotto=scenario.id==='SD026',initialHealth=scenario.cap?13:8;
  configureTravelSearch(g,scenario,'Q009','WE003');g.hp=initialHealth;
  const drawn={...g.searchDeck[0],uid:'inspection-resolution'};
  const zone=(scenario.forbidden?[]:['SD001','SD002','SD003','SD007']).map((id,i)=>
   ({...printedSearchCards.find(card=>card.id===id),uid:`inspection-top-${i}`}));
  g.searchDeck=[drawn,...zone];
  g.encDeck=regionalEncounterCards.catalog(g).filter(card=>card.id==='EN020');
  g.pool=[{id:'L003',name:'Woodland Clearing',terrain:'Forest'}];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:[scenario.id]});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(scenario.forbidden){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.turn.actions.Aldric,3);
   assert.equal(read().game.tiles['0,0'].searchCount,0);
   t.diagnostic(JSON.stringify({site:scenario.site.id,searchId:scenario.id,eligible:false,actions:[3,3]}));return;
  }
  assert.equal(paid.data.result.pending.card.uid,drawn.uid);assert.equal(paid.data.turn.actions.Aldric,2);
  const before=read();let token;
  const expected=zone.slice(0,grotto?1:3).map(card=>card.uid),finalHealth=grotto?Math.min(14,initialHealth+2):initialHealth;
  if(grotto){
   const early=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{searchDeckInspectionChoice1061:{expected,order:scenario.order}});
   assert.equal(early.type,'EXPLORATION_COMMAND_REJECTED');
   assert.deepEqual(read(),before);
   const opened=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{});
   assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
   const offer=opened.data.result.searchGrottoOffer1061;
   assert.equal(offer.recovered,finalHealth-initialHealth);token=offer.token;
   const held=read();assert.equal(held.game.hp,finalHealth);assert.equal(held.game.lyra.hp,before.game.lyra.hp);
   assert.deepEqual(held.game.searchDeck,before.game.searchDeck);
   assert.equal(held.game.tiles['0,0'].searchCount,0);
   assert.equal(held.explorationAuthority3305.pendingByHero.Aldric.grottoInspection1061.token,token);
   for(const op of ['SEARCH_RESOLVE','SEARCH_CANCEL']){
    const invalid=await actor.rpc('EXPLORATION_COMMAND',op,{});assert.equal(invalid.type,'EXPLORATION_COMMAND_REJECTED');
    assert.deepEqual(read(),held);
   }
   if(scenario.restart){actor.close();peer.close();await stop(child);await open();
    const persisted=(await actor.canonical()).data;
    assert.equal(persisted.game.hp,finalHealth);assert.equal(persisted.game.actions,2);
    assert.equal(persisted.explorationAuthority3305.pendingByHero.Aldric.grottoInspection1061.token,token);
   }
  }else{
   const invalid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{searchDeckInspectionChoice1061:{expected,order:[0,0,2]}});
   assert.equal(invalid.type,'EXPLORATION_COMMAND_REJECTED');assert.deepEqual(read(),before);
  }
  const finalChoice={expected,order:scenario.order,...(token?{token}:{})};
  const command={id:'search-inspection-final',searchDeckInspectionChoice1061:finalChoice};
  if(scenario.restart){
   const held=read();
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');assert.match(failed.data.reason,/could not be saved/i);
    assert.deepEqual(read(),held);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.equal(done.data.result.searchDeckInspection1061,true);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const discarded=grotto&&scenario.order==='discard';
  const after=(grotto?zone.slice(Number(discarded)):[...scenario.order.map(index=>zone[index]),zone[3]]).map(card=>card.uid);
  const assertState=({game,explorationAuthority3305})=>{
   assert.equal(game.hp,finalHealth);assert.equal(game.lyra.hp,before.game.lyra.hp);assert.equal(game.actions,2);
   assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(game.searchDeck.map(card=>card.uid),after);
   assert.deepEqual(game.partySearchDiscard1058.map(card=>card.uid),[...(discarded?[zone[0].uid]:[]),drawn.uid]);
   assert.deepEqual(game.pool,before.game.pool);assert.deepEqual(game.encDeck,before.game.encDeck);
   assert.equal(explorationAuthority3305.pendingByHero.Aldric,undefined);
  };
  assertState(read());assertState((await peer.canonical()).data);
  t.diagnostic(JSON.stringify({searchId:scenario.id,site:scenario.site.id,expected,order:scenario.order,after,
   health:[initialHealth,finalHealth,finalHealth],recoveredBeforeChoice:grotto,searchCount:[0,0,1],
   actionCost:1,physicalDiscard:discarded,rollback:!!scenario.restart}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
 });

test('SD010 authentic Ancient Ruins Reveal offers the first Outdoor Search card while the revealer remains offsite',{timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-journal-free-')),port=await freePort(),g=fixture(),clients=[];
 const room='JOURNAL-FREE-SEARCH',file=path.join(dir,room+'.json');
 const cards=['SD010','SD001','SD002','SD003'].map(id=>printedSearchCards.find(card=>card.id===id));
 configureTravelSearch(g,{id:'SD010',site:{id:'L003',name:'Woodland Clearing',terrain:'Forest',can:['Forest','Road','Meadow','Hills','Ruins'],
  traits:['Outdoor','Forest'],type:'Wilderness',edges:{N:1,E:1,S:1,W:1}}},'Q003','WE001');
 const edges={N:1,E:1,S:0,W:1};
 g.pool=[{id:'L005',name:'Ancient Ruins',terrain:'Ruins',can:['Forest','Hills','Road','Ruins'],traits:['Outdoor','Ruins'],
  type:'Ruins',edges,required:null,searchCount:0,searchLimit:1,enemies:[],
  reveal:'Forgotten Remains — The revealing Hero may immediately Search this Location without spending an Action.'}];
 g.searchDeck=cards;
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let child,actor,peer;
 const freeSearch={tileKey:'1,0',eligibleCardIds:cards.map(card=>card.id),free:true,source:'Forgotten Remains',consumeSearch:true};
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const explored=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:['L005']});
  assert.equal(explored.type,'EXPLORATION_COMMAND_ACK',explored.data.reason);assert.equal(explored.data.turn.actions.Aldric,2);
  const placed=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L005',x:1,y:0,edges});
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  assert.equal(placed.data.result.placed.tile.revealingHero33627,'Aldric');
  assert.equal(placed.data.result.placed.tile.revealResolved,false);
  const premature=await peer.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',freeSearch);
  assert.equal(premature.type,'EXPLORATION_COMMAND_REJECTED');
  const free=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',freeSearch);
  assert.equal(free.type,'EXPLORATION_COMMAND_ACK',free.data.reason);
  assert.equal(free.data.result.pending.card.id,'SD010');
  assert.equal(free.data.result.pending.tileKey,'1,0');assert.equal(free.data.result.pending.free,true);
  assert.equal(free.data.turn.actions.Aldric,2);
  const reveal=await actor.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'});
  assert.equal(reveal.type,'EXPLORATION_COMMAND_ACK',reveal.data.reason);
  assert.equal(read().game.tiles['1,0'].revealResolved,true);
  actor.close();peer.close();await stop(child);await open();
  assert.equal((await actor.canonical()).data.explorationAuthority3305.pendingByHero.Aldric.card.id,'SD010');
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{journalSearchChoice1061:{expected:['SD001','SD002'],order:'swap'}});
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);assert.equal(done.data.result.journalSearch1061,true);
  const {game}=read();
  assert.deepEqual(game.hero,{x:0,y:0});assert.equal(game.actions,2);
  assert.equal(game.tiles['1,0'].searchCount,1);assert.equal(game.tiles['0,0'].searchCount,0);
  assert.deepEqual(game.searchDeck.map(card=>card.id),['SD002','SD001','SD003']);
  assert.deepEqual(game.partySearchDiscard1058.map(card=>card.id),['SD010']);
  const repeated=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',freeSearch);
  assert.equal(repeated.type,'EXPLORATION_COMMAND_REJECTED');assert.match(repeated.data.reason,/Search limit/i);
  t.diagnostic(JSON.stringify({source:'Forgotten Remains',heroPosition:game.hero,target:'L005',actions:[3,2,2,2],
   searchCount:[0,1],inspected:['SD001','SD002'],order:game.searchDeck.map(card=>card.id),
   oldRevealReceiptCompleted:true,rejoinedDuringOffer:true,wrongHeroRejected:true,repeatedRejected:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const resumesLive of [true,false])for(const accepts of [true,false])test(`Last-Action Ancient Ruins Reveal preserves the owner’s ${accepts?'free Journal Search':'decline'} across ${resumesLive?'live rejoin':'restart'}`,{timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-journal-free-')),port=await freePort(),g=fixture(),clients=[];
 const room='JOURNAL-FREE-SEARCH',file=path.join(dir,room+'.json');
 const cards=['SD010','SD001','SD002','SD003'].map(id=>printedSearchCards.find(card=>card.id===id));
 configureTravelSearch(g,{id:'SD010',site:{id:'L003',name:'Woodland Clearing',terrain:'Forest',can:['Forest','Road','Meadow','Hills','Ruins'],
  traits:['Outdoor','Forest'],type:'Wilderness',edges:{N:1,E:1,S:1,W:1}}},'Q003','WE001');
 const edges={N:1,E:1,S:0,W:1};
 g.pool=[{id:'L005',name:'Ancient Ruins',terrain:'Ruins',can:['Forest','Hills','Road','Ruins'],traits:['Outdoor','Ruins'],
  type:'Ruins',edges,required:null,searchCount:0,searchLimit:1,enemies:[],
  reveal:'Forgotten Remains — The revealing Hero may immediately Search this Location without spending an Action.'}];
 g.searchDeck=cards;
 fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 let child,actor,peer;
 const freeSearch={tileKey:'1,0',eligibleCardIds:cards.map(card=>card.id),free:true,source:'Forgotten Remains',consumeSearch:true};
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port,{confirmListeningChild:true});
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-2})).type,'TURN_COMMAND_ACK');
  const explored=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:['L005']});
  assert.equal(explored.type,'EXPLORATION_COMMAND_ACK',explored.data.reason);assert.equal(explored.data.turn.actions.Aldric,0);
  const placed=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L005',x:1,y:0,edges});
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  await new Promise(resolve=>setTimeout(resolve,100));
  const live=read().game;
  assert.equal(live.roomAuthority3300.turnHero,'Aldric');
  assert.equal(live.roomAuthority3300.actions.Aldric,0);
  assert.equal(live.tiles['1,0'].revealResolved,false);
  if(resumesLive){
   const beforeClose=peer.messages.length;
   const closed=once(actor.ws,'close');actor.close();await closed;
   await peer.wait(beforeClose,message=>message.type==='PARTY_ROSTER'&&!message.data.heroes.includes('Aldric'));
   const persisted=read().game,observer=(await peer.canonical()).data.game;
   for(const snapshot of [persisted,observer]){
    assert.equal(snapshot.roomAuthority3300.turnHero,'Aldric');
    assert.equal(snapshot.roomAuthority3300.actions.Aldric,0);
    assert.equal(snapshot.tiles['1,0'].revealResolved,false);
   }
   actor=await connect(port,room,'Aldric');clients.push(actor);
   await actor.wait(actor.send('JOIN',{}),message=>message.type==='ROOM_STATE');
  }else{
   actor.close();peer.close();await stop(child);await open();
  }
  const resumed=(await actor.canonical()).data.game;
  assert.equal(resumed.roomAuthority3300.turnHero,'Aldric');
  assert.equal(resumed.tiles['1,0'].revealResolved,false);
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',freeSearch)).type,'EXPLORATION_COMMAND_REJECTED');
  if(accepts){
   const free=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',freeSearch);
   assert.equal(free.type,'EXPLORATION_COMMAND_ACK',free.data.reason);assert.equal(free.data.turn.actions.Aldric,0);
   assert.equal(free.data.result.pending.card.id,'SD010');
  }
  const reveal=await actor.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'});
  assert.equal(reveal.type,'EXPLORATION_COMMAND_ACK',reveal.data.reason);
  assert.equal(read().game.tiles['1,0'].revealResolved,true);
  if(accepts){
   await new Promise(resolve=>setTimeout(resolve,100));
   assert.equal(read().game.roomAuthority3300.turnHero,'Aldric');
   const settled=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{journalSearchChoice1061:{expected:['SD001','SD002'],order:'swap'}});
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);assert.equal(settled.data.result.journalSearch1061,true);
  }
  await actor.wait(0,message=>message.type==='TURN_STATE'&&message.data.reason==='hero-actions-spent'&&message.data.turnHero===null);
  const {game}=read();
  assert.equal(game.roomAuthority3300.turnHero,null);assert.equal(game.round,1);assert.equal(game.actions,0);
  assert.deepEqual(game.hero,{x:0,y:0});assert.equal(game.tiles['0,0'].searchCount,0);
  assert.equal(game.tiles['1,0'].searchCount,Number(accepts));
  assert.deepEqual(game.searchDeck.map(card=>card.id),accepts?['SD002','SD001','SD003']:['SD010','SD001','SD002','SD003']);
  assert.deepEqual((game.partySearchDiscard1058||[]).map(card=>card.id),accepts?['SD010']:[]);
  t.diagnostic(JSON.stringify({accepts,site:'L005',zeroAfterExplore:true,ownerHeldDuringUnresolvedReveal:true,
   liveRoomObservedSameOwner:resumesLive,resumedWithSameOwner:true,ownerReleasedAfterSettlement:true,searches:Number(accepts),moved:false,round:1}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const scenario of [
 {site:lookoutSearchSite,conditions:['Poisoned','Exposed','Diseased','Guarded'],choice:'Exposed',removed:true,result:'removes the chosen Exposed'},
 {site:lookoutSearchSite,conditions:['Poisoned','Exposed','Cursed'],choice:'no-treatment',result:'respects Cursed'},
 {site:lookoutSearchSite,conditions:['Diseased','Infected','Guarded'],choice:'no-treatment',result:'preserves conditions that need specific treatment'},
 {site:caveSearchSite,conditions:['Exposed'],forbidden:true,result:'rejects terrain'},
])test(`SD016 paid Makeshift Bedroll at ${scenario.site.name} ${scenario.result}`,
 {timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-bedroll-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-BEDROLL',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD016',site:scenario.site},'Q003','WE001');
  g.conditions=scenario.conditions;g.lyra.conditions=['Poisoned'];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD016']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(scenario.forbidden){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.turn.actions.Aldric,3);
   assert.equal(read().game.tiles['0,0'].searchCount,0);return;
  }
  const before=read(),token=paid.data.result.pending.searchRecoveryToken1061;
  assert.equal(paid.data.turn.actions.Aldric,2);assert.ok(token);
  const command={id:'bedroll-settle',searchRecoveryToken1061:token,searchRecoveryChoice1061:scenario.choice};
  const blocked=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'bedroll-diseased',searchRecoveryChoice1061:'Diseased'});
  assert.equal(blocked.type,'EXPLORATION_COMMAND_REJECTED');assert.deepEqual(read(),before);
  if(scenario.removed){
   const wrongOwner=await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
   assert.equal(wrongOwner.type,'EXPLORATION_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),before);
   }finally{fs.rmdirSync(file+'.tmp')}
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.searchRecovery1061,{cardId:'SD016',choice:scenario.choice,recipient:'Aldric',removed:scenario.removed?'Exposed':null});
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).data.duplicate,true);
  const original=statusRules.conditions(before.game).map(statusRules.name);
  const expected=scenario.removed?original.filter(status=>status!=='Exposed'):original;
  const assertState=({game})=>{
   assert.deepEqual(statusRules.conditions(game).map(statusRules.name),expected);
   assert.deepEqual(game.lyra.conditions,before.game.lyra.conditions);
   assert.equal(game.hp,before.game.hp);assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].searchCount,1);
   assert.deepEqual(game.searchDeck,[]);
   assert.deepEqual(game.partySearchDiscard1058.map(card=>card.id),['SD016']);
  };
  assertState(read());assertState((await peer.canonical()).data);
  if(scenario.removed){actor.close();peer.close();await stop(child);await open();assertState((await peer.canonical()).data)}
  t.diagnostic(JSON.stringify({card:'SD016',owner:'Aldric',site:scenario.site.id,choice:scenario.choice,before:original,after:expected,
   actions:[3,2,2],searches:1,peerUnchanged:true,rollbackAndRestart:!!scenario.removed}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
 });

for(const scenario of [{site:{id:'L005',name:'Ancient Ruins',terrain:'Ruins',traits:['Outdoor','Ruins']},progress:true},
 {site:inspiredSearchBattlefield,debris:true},{site:lookoutSearchSite,forbidden:true}])test(
 `SD039 paid Inspirational Relic at ${scenario.site.name} ${scenario.forbidden?'rejects terrain':'uses searching Hero’s next turn'}`,
 {timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-inspirational-relic-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-INSPIRATIONAL-RELIC',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:'SD039',site:scenario.site},'Q003','WE001');
  g.encDeck=[];g.encDiscard=[];
  if(scenario.debris)g.searchDeck.push(printedSearchCards.find(card=>card.id==='SD001'));
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD039','SD001']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(scenario.forbidden){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.turn.actions.Aldric,3);
   assert.equal(read().game.tiles['0,0'].searchCount,0);return;
  }
  assert.equal(paid.data.turn.actions.Aldric,2);
  let pending=paid.data.result.pending;
  if(scenario.debris){
   const debris=pending.scatteredDebris1061;
   assert.deepEqual(debris.cards.map(card=>card.id),['SD039','SD001']);
   const choose=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{scatteredDebrisPick1061:{token:debris.token,index:0}});
   assert.equal(choose.type,'EXPLORATION_COMMAND_ACK',choose.data.reason);
   pending=choose.data.result.pending;
   assert.equal(read().game.tiles['0,0'].searchCount,0);
  }
  assert.equal(pending.card.id,'SD039');assert.ok(pending.searchRecoveryToken1061);
  const before=read(),token=before.game.statusActivation33627.start,base=inspiredSearchAttacks.attackValue(before.game,'Aldric');
  const command={id:'inspirational-relic-resolve',searchRecoveryToken1061:pending.searchRecoveryToken1061,searchRecoveryChoice1061:'Aldric'};
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{...command,id:'wrong-beneficiary',searchRecoveryChoice1061:'Lyra'})).type,'EXPLORATION_COMMAND_REJECTED');
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.deepEqual(done.data.result.searchRecovery1061,{cardId:'SD039',choice:'Aldric',recipient:'Aldric',inspired:true});
  const granted=read().game;
  assert.equal(granted.tiles['0,0'].searchCount,1);assert.equal(granted.actions,2);assert.equal(statusRules.has(granted.lyra,'Inspired'),false);
  assert.deepEqual(granted.partySearchDiscard1058.map(card=>card.id).sort(),scenario.debris?['SD001','SD039']:['SD039']);
  assert.deepEqual(granted.statusDurations33628.Inspired.sources,[{source:'search:SD039',appliedToken:token,round:1,duration:'Until the end of your next turn.'}]);
  assert.equal(inspiredSearchAttacks.attackValue(granted,'Aldric'),base+1);
  if(scenario.progress){
   actor.close();peer.close();await stop(child);await open();
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   assert.equal((await actor.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   assert.equal(inspiredSearchAttacks.attackValue(read().game,'Aldric'),base+1);
   assert.equal((await peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const marks=[actor.messages.length,peer.messages.length];
   assert.equal((await peer.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
   const job=(await Promise.race([actor.wait(marks[0],m=>m.type==='ROUND_RESOLVE'),peer.wait(marks[1],m=>m.type==='ROUND_RESOLVE')])).data;
   const worker=job.resolverRole==='Lyra'?peer:actor,state=(await worker.canonical()).data;
   Object.assign(state.game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
   const rollover=await worker.wait(worker.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
    beforeDigest:job.beforeDigest,fromRound:1,state}),m=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(m.type));
   assert.equal(rollover.type,'ROUND_RESOLVE_ACK',rollover.data.reason);
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN',{round:2})).type,'TURN_COMMAND_ACK');
   assert.equal(inspiredSearchAttacks.attackValue(read().game,'Aldric'),base+1);
   assert.equal((await actor.rpc('TURN_COMMAND','PASS',{round:2})).type,'TURN_COMMAND_ACK');
   assert.equal(inspiredSearchAttacks.attackValue(read().game,'Aldric'),base);
   assert.equal(statusRules.has(read().game,'Inspired'),false);
  }
  t.diagnostic(JSON.stringify({card:'SD039',site:scenario.site.id,recipient:'Aldric',actions:[3,2,2],searches:1,
   bonus:1,discard:granted.partySearchDiscard1058.map(card=>card.id),duration:granted.statusDurations33628.Inspired.sources[0],
   afterNextTurn:scenario.progress?'expired':null,settledScatteredDebris:!!scenario.debris}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
 });

test('SD039 authentic Ancient Ruins Reveal gives the offsite searching Hero Inspired without another Action',{timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-relic-free-')),port=await freePort(),g=fixture();
 const room='FREE-SEARCH-RELIC',file=path.join(dir,room+'.json');let child,actor;
 const site={id:'L003',name:'Woodland Clearing',terrain:'Forest',can:['Forest','Road','Meadow','Hills','Ruins'],
  traits:['Outdoor','Forest'],type:'Wilderness',edges:{N:1,E:1,S:1,W:1}};
 const edges={N:1,E:1,S:0,W:1};
 try{
  configureTravelSearch(g,{id:'SD039',site},'Q003','WE001');
  g.pool=[{id:'L005',name:'Ancient Ruins',terrain:'Ruins',can:['Forest','Hills','Road','Ruins'],traits:['Outdoor','Ruins'],
   type:'Ruins',edges,required:null,searchCount:0,searchLimit:1,enemies:[]}];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);actor=await connect(port,room,'Aldric');
  await actor.wait(actor.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const explored=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:['L005']});
  assert.equal(explored.type,'EXPLORATION_COMMAND_ACK',explored.data.reason);assert.equal(explored.data.turn.actions.Aldric,2);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L005',x:1,y:0,edges})).type,'EXPLORATION_COMMAND_ACK');
  const free=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD039'],free:true,source:'Forgotten Remains',consumeSearch:true});
  assert.equal(free.type,'EXPLORATION_COMMAND_ACK',free.data.reason);assert.equal(free.data.result.pending.card.id,'SD039');
  assert.equal(free.data.turn.actions.Aldric,2);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'})).type,'EXPLORATION_COMMAND_ACK');
  const command={searchRecoveryToken1061:free.data.result.pending.searchRecoveryToken1061,searchRecoveryChoice1061:'Aldric'};
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  const {game}=JSON.parse(fs.readFileSync(file,'utf8')).state;
  assert.deepEqual(game.hero,{x:0,y:0});assert.equal(game.actions,2);
  assert.equal(game.tiles['0,0'].searchCount,0);assert.equal(game.tiles['1,0'].searchCount,1);
  assert.equal(statusRules.has(game,'Inspired'),true);assert.equal(statusRules.has(game.lyra,'Inspired'),false);
  assert.equal(game.statusDurations33628.Inspired.duration,'Until the end of your next turn.');
  t.diagnostic(JSON.stringify({row:'SD039',authoritativeSource:'Forgotten Remains',offsite:true,actions:[3,2,2,2],
   recipient:'Aldric',duration:game.statusDurations33628.Inspired.duration,searchesAtRuins:1}));
 }finally{actor?.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const [cardId,gold] of [['SD002',15],['SD013',35]])test(
 `${cardId} authentic Ancient Ruins Reveal awards Gold while the revealing Hero stays at the origin`,{timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-gold-free-ruins-')),port=await freePort(),g=fixture();
 const room='FREE-SEARCH-ANCIENT-RUINS',file=path.join(dir,room+'.json');
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const edges={N:1,E:1,S:0,W:1};
 const site={id:'L003',name:'Woodland Clearing',terrain:'Forest',can:['Forest','Road','Meadow','Hills','Ruins'],
  traits:['Outdoor','Forest'],type:'Wilderness',edges:{...edges}};
 const reveal={tileKey:'1,0',eligibleCardIds:[cardId],free:true,source:'Forgotten Remains',consumeSearch:true};
 const clients=[];
 let child,actor;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');clients.push(actor);
  await actor.wait(actor.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  configureTravelSearch(g,{id:cardId,site},'Q003','WE001');
  g.searchDeck[0]={...g.searchDeck[0],uid:'ancient-ruins-gold-copy'};
  g.pool=[{id:'L005',name:'Ancient Ruins',terrain:'Ruins',can:['Forest','Hills','Road','Ruins'],
   traits:['Outdoor','Ruins'],type:'Ruins',edges,required:null,searchCount:0,searchLimit:1,enemies:[]}];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const beforePlacement=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',reveal);
  assert.equal(beforePlacement.type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','EXPLORE_DRAW',{origin:{x:0,y:0},validTileIds:['L005']})).type,'EXPLORATION_COMMAND_ACK');
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L005',x:1,y:0,edges})).type,'EXPLORATION_COMMAND_ACK');
  for(const rejected of [{free:false},{source:'Search'},{consumeSearch:false}]){
   const offsite=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{...reveal,...rejected,forgottenRemainsGold1061:true});
   assert.equal(offsite.type,'EXPLORATION_COMMAND_ACK',offsite.data.reason);assert.equal(offsite.data.result.noEligible,true);
   assert.equal(offsite.data.turn.actions.Aldric,2);
  }
  const reserved=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',reveal);
  assert.equal(reserved.type,'EXPLORATION_COMMAND_ACK',reserved.data.reason);
  assert.equal(reserved.data.turn.actions.Aldric,2);
  assert.equal(reserved.data.result.pending.card.uid,'ancient-ruins-gold-copy');
  assert.equal(reserved.data.result.pending.forgottenRemainsGold1061,true);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'})).type,'EXPLORATION_COMMAND_ACK');
  actor.close();await stop(child);await open();
  assert.equal(read().explorationAuthority3305.pendingByHero.Aldric.forgottenRemainsGold1061,true);
  const settlement={id:`ancient-ruins-${cardId}`};
  const done=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',settlement);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);assert.equal(done.data.result.searchGoldReward.gold,gold);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',settlement)).data.duplicate,true);
  const {game,explorationAuthority3305}=read();
  assert.deepEqual(game.hero,{x:0,y:0});assert.equal(game.actions,2);assert.equal(game.gold,100+gold);
  assert.equal(game.tiles['0,0'].searchCount,0);assert.equal(game.tiles['1,0'].searchCount,1);
  assert.equal(game.tiles['1,0'].firstReveal33627.hero,'Aldric');
  assert.equal(explorationAuthority3305.pendingByHero.Aldric,undefined);
  t.diagnostic(JSON.stringify({item:cardId,authority:'Forgotten Remains',position:game.hero,actions:game.actions,
   gold,ruinsSearches:game.tiles['1,0'].searchCount,replay:true,restarted:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const scenario of [{decision:'leave'},{decision:'reveal'},{decision:'no route'},{decision:'forbidden terrain'}])test(
 `SD006 paid Forgotten Trail Marker ${scenario.decision}`,{timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-trail-marker-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-TRAIL-MARKER',file=path.join(dir,room+'.json');
 let child,actor,peer;
 const site={id:'L003',name:'Woodland Clearing',terrain:'Forest',can:['Forest','Road','Meadow','Hills','Ruins'],
  traits:['Outdoor','Forest'],type:'Wilderness',edges:{N:1,E:1,S:1,W:1}};
 const edges={N:1,E:1,S:0,W:1};
 const ruins={id:'L005',name:'Ancient Ruins',terrain:'Ruins',can:['Forest','Hills','Road','Ruins'],traits:['Outdoor','Ruins'],
  type:'Ruins',edges,searchCount:0,searchLimit:1,enemies:[],reveal:'Forgotten Remains — The revealing Hero may immediately Search this Location without spending an Action.'};
 const second={id:'L036',name:'Hunter’s Lodge',terrain:'Forest',traits:['Outdoor','Structure'],type:'Structure',edges:{N:1,E:1,S:1,W:0},searchLimit:1,enemies:[]};
 const portal={id:'L049',name:'Ancient Portal',terrain:'Ruins',traits:['Outdoor','Arcane'],type:'Arcane',edges:{N:1,E:1,S:0,W:1},searchLimit:1,enemies:[]};
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function open(){
  child=await start(dir,port);
  actor=await connect(port,room,'Aldric');peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer])await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
 }
 try{
  const forbidden=scenario.decision==='forbidden terrain',empty=scenario.decision==='no route';
  configureTravelSearch(g,{id:'SD006',site:forbidden?caveSearchSite:site},empty?'Q002':'Q003','WE001');
  g.pool=empty?[]:[ruins,second,portal];g.encDeck=[];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  await open();assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD006']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(forbidden){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.turn.actions.Aldric,3);
   assert.equal(read().game.tiles['0,0'].searchCount,0);return;
  }
  assert.equal(paid.data.result.pending.card.id,'SD006');assert.equal(paid.data.turn.actions.Aldric,2);
  const before=read();
  const inspected=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',empty?{}:{trailMarkerChoice1061:{direction:'E'}});
  assert.equal(inspected.type,'EXPLORATION_COMMAND_ACK',inspected.data.reason);
  if(empty){
   assert.equal(inspected.data.result.trailMarkerStage1061,'done');assert.equal(read().game.tiles['0,0'].searchCount,1);
   assert.deepEqual(read().game.pool,[]);assert.deepEqual(read().game.partySearchDiscard1058.map(card=>card.id),['SD006']);return;
  }
  assert.equal(inspected.data.result.trailMarkerStage1061,'inspect');
  const offer=inspected.data.result.pending.trailMarkerOffer1061;
  assert.equal(offer.direction,'E');assert.equal(offer.tile.id,'L005');assert.equal(offer.tile.name,'Ancient Ruins');
  assert.deepEqual(read().game.pool,before.game.pool);assert.deepEqual(read().game.tiles,before.game.tiles);
  const command={trailMarkerChoice1061:{token:offer.token,decision:scenario.decision}};
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','SEARCH_CANCEL')).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  if(scenario.decision==='leave'){
   actor.close();peer.close();await stop(child);await open();
   const rejoined=(await actor.canonical()).data.explorationAuthority3305.pendingByHero.Aldric;
   assert.equal(rejoined.trailMarkerOffer1061.token,offer.token);
  }
  const answer=await actor.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',command);
  assert.equal(answer.type,'EXPLORATION_COMMAND_ACK',answer.data.reason);
  if(scenario.decision==='leave'){
   assert.equal(answer.data.result.trailMarkerStage1061,'done');
   assert.deepEqual(read().game.pool,before.game.pool);
   assert.deepEqual(Object.keys(read().game.tiles),['0,0']);
  }else{
   assert.equal(answer.data.result.trailMarkerStage1061,'place');
   assert.equal(answer.data.result.pending.tile.id,'L005');
   const held=read();assert.equal(held.game.tiles['0,0'].searchCount,0);
   assert.equal(held.explorationAuthority3305.pendingByHero.Aldric.trailMarkerSearch1061.card.id,'SD006');
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','EXPLORE_REPLACE',{tileId:'L036'})).type,'EXPLORATION_COMMAND_REJECTED');
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:'L005',x:0,y:-1,edges})).type,'EXPLORATION_COMMAND_REJECTED');
   const place={id:'trail-marker-place',tileId:'L005',x:1,y:0,edges};
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',place);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),held);
   }finally{fs.rmdirSync(file+'.tmp')}
   const placed=await actor.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',place);
   assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
   assert.equal(read().game.tiles['1,0'].id,'L005');
   assert.equal(read().game.tiles['1,0'].revealResolved,false);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'})).type,'EXPLORATION_COMMAND_ACK');
   assert.equal(read().game.tiles['1,0'].revealResolved,true);
   assert.deepEqual(read().game.pool,held.game.pool);
  }
  const game=read().game;
  assert.equal(game.tiles['0,0'].searchCount,1);assert.equal(game.actions,2);assert.deepEqual(game.hero,{x:0,y:0});
  assert.deepEqual(game.partySearchDiscard1058.map(card=>card.id),['SD006']);
  assert.equal(statusRules.has(game,'Inspired'),false);
  t.diagnostic(JSON.stringify({decision:scenario.decision,origin:'L003',inspected:'L005',actions:[3,2,2],
   searches:[0,0,1],mapIds:Object.values(game.tiles).map(tile=>tile.id),physicalStack:game.pool.map(tile=>tile.id),
   leftInOrder:scenario.decision==='leave',placedAtSelectedEdge:scenario.decision==='reveal',heroStayed:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
 });

for(const locationId of ['L005','L043'])test(
 `SD005 paid Weathered Map holds ${locationId}’s printed Reveal until the actual entrant`,{timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-weathered-map-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-WEATHERED-MAP',file=path.join(dir,room+'.json');
 const site={id:'L003',name:'Woodland Clearing',terrain:'Forest',can:['Forest','Road','Meadow','Hills','Ruins'],
  traits:['Outdoor','Forest'],type:'Wilderness',edges:{N:1,E:1,S:1,W:1}};
 const edges={N:1,E:1,S:0,W:1};
 const optionalSearch=locationId==='L005';
 const location={id:locationId,edges,searchCount:0,searchLimit:1,enemies:[],...(optionalSearch?{
  name:'Ancient Ruins',terrain:'Ruins',type:'Ruins',can:['Forest','Hills','Road','Ruins'],traits:['Outdoor','Ruins'],
  reveal:'Forgotten Remains — The revealing Hero may immediately Search this Location without spending an Action.',
 }:{name:'Foggy Meadow',terrain:'Meadow',type:'Wilderness',can:['Forest','Meadow','Plains','Marsh','Goblin Camp'],
  traits:['Outdoor','Meadow','Fog','Low Visibility'],reveal:'Blanketing Fog — The revealing Hero gains +1 Armor until the start of their next turn.'})};
 const enemyWorld=require('../public/enemy-world-v1074.js');
 const revealArmor=(game,hero)=>enemyWorld.heroEffects(game,hero).filter(effect=>effect.stackingKey==='locationReveal:L043');
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 let child;
 try{
  configureTravelSearch(g,{id:'SD005',site},'Q003','WE001');
  g.pool=[location];if(optionalSearch)g.searchDeck.push(printedSearchCards.find(card=>card.id==='SD039'));
  g.encDeck=[];g.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);
  const mapOwner=await connect(port,room,'Aldric');
  let entrant=await connect(port,room,'Lyra');clients.push(mapOwner,entrant);
  for(const client of clients)await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  const credential=(await entrant.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  assert.ok(credential);
  assert.equal((await mapOwner.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await mapOwner.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD005']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  assert.equal(paid.data.result.pending.card.id,'SD005');assert.equal(paid.data.turn.actions.Aldric,2);
  const chosen=await mapOwner.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{weatheredMapDirection1061:'E'});
  assert.equal(chosen.type,'EXPLORATION_COMMAND_ACK',chosen.data.reason);
  const reserved=read();
  t.diagnostic(JSON.stringify({phase:'after selecting a legal Weathered Map edge',pending:chosen.data.result.pending,
   actions:reserved.game.actions,remainingLocations:reserved.game.pool.map(tile=>tile.id),board:Object.keys(reserved.game.tiles),
   searches:reserved.game.tiles['0,0'].searchCount,discard:reserved.game.partySearchDiscard1058?.map(card=>card.id)}));
  assert.equal(chosen.data.result.pending?.tile?.id,locationId,'Weathered Map must reserve the connected Location for its printed placement.');
  assert.equal(reserved.game.tiles['0,0'].searchCount,0);
  assert.deepEqual(reserved.game.partySearchDiscard1058??[],[]);
  const invalid=await mapOwner.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:locationId,x:0,y:-1,edges});
  assert.equal(invalid.type,'EXPLORATION_COMMAND_REJECTED');assert.deepEqual(read(),reserved);
  const placed=await mapOwner.rpc('EXPLORATION_COMMAND','EXPLORE_PLACE',{tileId:locationId,x:1,y:0,edges});
  assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
  const hold=read().game;
  assert.equal(hold.tiles['1,0'].weatheredMapReveal1061,true);assert.equal(hold.tiles['1,0'].revealResolved,false);
  assert.equal(hold.tiles['1,0'].revealingHero33627,undefined);assert.deepEqual(hold.hero,{x:0,y:0});
  assert.equal(hold.tiles['0,0'].searchCount,1);assert.deepEqual(hold.partySearchDiscard1058.map(card=>card.id),['SD005']);
  const premature=await mapOwner.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'});
  assert.equal(premature.type,'EXPLORATION_COMMAND_REJECTED');
  if(optionalSearch){
   const prematureSearch=await mapOwner.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD039'],free:true,source:'Forgotten Remains',consumeSearch:true});
   assert.equal(prematureSearch.type,'EXPLORATION_COMMAND_REJECTED');
  }else{
   assert.deepEqual(revealArmor(hold,'Aldric'),[]);assert.deepEqual(revealArmor(hold,'Lyra'),[]);
  }
  assert.equal((await mapOwner.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await entrant.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  assert.equal((await entrant.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move'})).type,'TURN_COMMAND_ACK');
  const moved=await entrant.rpc('HERO_COMMAND','',{sourceHash1074:enemyWorld.C.source.sha256,
   changes:[{hero:'Lyra',to:{x:1,y:0}}],enemyMoves1074:[{
   hero:'Lyra',fromKey:'0,0',toKey:'1,0',forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0}]});
  assert.equal(moved.type,'HERO_COMMAND_ACK',moved.data.reason);
  const entered=read().game;
  assert.equal(entered.tiles['1,0'].revealingHero33627,'Lyra');assert.equal(entered.tiles['1,0'].revealResolved,false);
  assert.equal((await entrant.rpc('EXPLORATION_COMMAND','FIRST_VISIT',{tileKey:'1,0'})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await entrant.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:1,y:0}})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal(read().game.tiles['1,0'].visited,undefined);
  const closed=once(entrant.ws,'close');entrant.close();await closed;
  entrant=await connect(port,room,'Lyra');clients.push(entrant);
  const rejoined=await entrant.wait(entrant.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
  assert.equal(rejoined.data.game.roomAuthority3300.turnHero,'Lyra');
  assert.equal(rejoined.data.game.tiles['1,0'].weatheredMapReveal1061,true);
  assert.deepEqual([entered.lyra.x,entered.lyra.y,entered.lyra.actions],[1,0,2]);
  const peerBefore=(await mapOwner.canonical()).data.game;
  assert.equal(peerBefore.tiles['1,0'].revealingHero33627,'Lyra');
  const wrong=await mapOwner.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'});
  assert.equal(wrong.type,'EXPLORATION_COMMAND_REJECTED');
  if(!optionalSearch){
   assert.deepEqual(revealArmor(read().game,'Lyra'),[]);
   const reveal=await entrant.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'});
   assert.equal(reveal.type,'EXPLORATION_COMMAND_ACK',reveal.data.reason);
   const saved=read().game;
   const armor=revealArmor(saved,'Lyra');assert.equal(armor.length,1);
   assert.equal(armor[0].stat,'armor');assert.equal(armor[0].amount,1);
   assert.deepEqual(revealArmor(saved,'Aldric'),[]);
   assert.equal(saved.tiles['1,0'].visited,true);
   const repeated=await entrant.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'});
   assert.equal(repeated.type,'EXPLORATION_COMMAND_ACK',repeated.data.reason);
   assert.equal(repeated.data.result.changed,false);assert.deepEqual(revealArmor(read().game,'Lyra'),armor);
   t.diagnostic(JSON.stringify({locationId,entrant:'Lyra',revealArmor:armor,originSearches:saved.tiles['0,0'].searchCount,visited:true}));
   return;
  }
  const free=await entrant.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD039'],free:true,source:'Forgotten Remains',consumeSearch:true});
  assert.equal(free.type,'EXPLORATION_COMMAND_ACK',free.data.reason);
  assert.equal(free.data.result.pending.card.id,'SD039');assert.equal(free.data.turn.actions.Lyra,2);
  const reveal=await entrant.rpc('EXPLORATION_COMMAND','REVEAL_RESOLVE',{tileKey:'1,0'});
  assert.equal(reveal.type,'EXPLORATION_COMMAND_ACK',reveal.data.reason);
  assert.equal(read().game.tiles['1,0'].visited,undefined);
  const token=free.data.result.pending.searchRecoveryToken1061;
  const done=await entrant.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{searchRecoveryToken1061:token,searchRecoveryChoice1061:'Lyra'});
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  const resolved=read().game;
  assert.equal(resolved.tiles['1,0'].weatheredMapReveal1061,undefined);
  assert.equal(resolved.tiles['1,0'].firstReveal33627.hero,'Lyra');
  assert.equal(resolved.tiles['1,0'].visited,true);
  assert.equal(resolved.tiles['1,0'].searchCount,1);
  assert.equal(statusRules.has(resolved.lyra,'Inspired'),true);assert.equal(statusRules.has(resolved,'Inspired'),false);
  assert.deepEqual(resolved.partySearchDiscard1058.map(card=>card.id),['SD005','SD039']);
  t.diagnostic(JSON.stringify({phase:'after legal placement and later actual Move',actions:[3,2,2],paidBy:'Aldric',enteredBy:'Lyra',
   beforeReveal:hold.tiles['1,0'],firstReveal:resolved.tiles['1,0'].firstReveal33627,discard:resolved.partySearchDiscard1058.map(card=>card.id)}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const mode of ['heal','cleanse','only eligible','forbidden terrain'])test(
 `SD020 paid Shrine Offering chooses one co-located Hero, ${mode}`,{timeout:15000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-search-shrine-offering-')),port=await freePort(),g=fixture(),clients=[];
 const room='SEARCH-SHRINE-OFFERING',file=path.join(dir,room+'.json');
 const ruins={id:'L005',name:'Ancient Ruins',terrain:'Ruins',type:'Ruins',traits:['Outdoor','Ruins'],edges:{N:1,E:1,S:0,W:1}};
 const forest={id:'L003',name:'Woodland Clearing',terrain:'Forest',type:'Wilderness',traits:['Outdoor','Forest'],edges:{N:1,E:1,S:1,W:1}};
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 let child;
 try{
  configureTravelSearch(g,{id:'SD020',site:mode==='forbidden terrain'?forest:ruins},'Q003','WE001');
  Object.assign(g.lyra,{hp:5,conditions:['Poisoned','Bleeding']});g.hp=10;g.conditions=['Diseased'];
  if(mode==='only eligible'){
   g.lyra.x=1;g.tiles['1,0']={...forest,visited:true,revealed:true,enemies:[]};g.conditions.push('Cursed','Rooted');
  }
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);
  const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of clients)await client.wait(client.send('JOIN',{}),m=>m.type==='ROOM_STATE');
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const paid=await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD020']});
  assert.equal(paid.type,'EXPLORATION_COMMAND_ACK',paid.data.reason);
  if(mode==='forbidden terrain'){
   assert.equal(paid.data.result.noEligible,true);assert.equal(paid.data.turn.actions.Aldric,3);
   assert.equal(read().game.tiles['0,0'].searchCount,0);assert.deepEqual(read().game.searchDeck.map(card=>card.id),['SD020']);return;
  }
  assert.equal(paid.data.result.pending.card.id,'SD020');assert.equal(paid.data.turn.actions.Aldric,2);
  const token=paid.data.result.pending.searchRecoveryToken1061;
  const send=(client,choice)=>client.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{searchRecoveryToken1061:token,searchRecoveryChoice1061:choice});
  assert.equal((await send(peer,{recipient:'Lyra',condition:null})).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await send(actor,{recipient:'Aldric',condition:'Diseased'})).type,'EXPLORATION_COMMAND_REJECTED');
  if(mode==='only eligible'){
   assert.equal((await send(actor,{recipient:'Lyra',condition:'Poisoned'})).type,'EXPLORATION_COMMAND_REJECTED');
   assert.equal((await send(actor,{recipient:'Aldric',condition:'Rooted'})).type,'EXPLORATION_COMMAND_REJECTED');
  }
  const choice={recipient:mode==='only eligible'?'Aldric':'Lyra',condition:mode==='cleanse'?'Poisoned':null};
  const held=read();assert.equal(held.game.tiles['0,0'].searchCount,0);
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await send(actor,choice);assert.match(rejected.data.reason,/could not be saved/i);assert.deepEqual(read(),held);
  }finally{fs.rmdirSync(file+'.tmp')}
  const done=await send(actor,choice);assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  const game=read().game;
  assert.equal(game.actions,2);assert.equal(game.tiles['0,0'].searchCount,1);
  assert.deepEqual(game.partySearchDiscard1058.map(card=>card.id),['SD020']);
  assert.equal(game.hp,mode==='only eligible'?11:10);
  assert.equal(game.lyra.hp,mode==='heal'?7:5);
  assert.equal(statusRules.has(game.lyra,'Poisoned'),mode!=='cleanse');
  assert.equal(statusRules.has(game.lyra,'Bleeding'),true);
  const credential=(await peer.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token;
  const closed=once(peer.ws,'close');peer.close();await closed;
  const restored=await connect(port,room,'Lyra');clients.push(restored);
  await restored.wait(restored.send('JOIN',{rejoinToken3321:credential}),m=>m.type==='ROOM_STATE');
  const snapshot=state=>({hp:state.hp,lyra:state.lyra,conditions:state.conditions,actions:state.actions,
   tile:state.tiles['0,0'],deck:state.searchDeck,discard:state.partySearchDiscard1058});
  assert.deepEqual(snapshot((await restored.canonical()).data.game),snapshot(game));
  assert.equal((await send(actor,choice)).type,'EXPLORATION_COMMAND_REJECTED');
  t.diagnostic(JSON.stringify({mode,paid:[3,2],health:[game.hp,game.lyra.hp],accepted:done.data.result.searchRecovery1061,
   poison:statusRules.has(game.lyra,'Poisoned'),bleeding:statusRules.has(game.lyra,'Bleeding'),rollback:true,rejoined:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

const causewayLocations={
 '0,0':{id:'L103',name:'Echoing Causeway',terrain:'Ancient',type:'Deep Road',traits:['Ironspine','Deep Road','Bridge'],edges:{N:1,S:1,W:1}},
 '0,-1':{id:'L104',name:'Abandoned Clan Hall',terrain:'Ancient',type:'Clan Hall',traits:['Ironspine','Clan','Deep Road'],edges:{S:1}},
 '0,1':{id:'L105',name:'Chasm Bridge',terrain:'Ancient',type:'Bridge',traits:['Ironspine','Bridge','Deep Road'],edges:{N:1}},
 '-1,0':{id:'L106',name:'Crystal Fault',terrain:'Cavern',type:'Crystal Cavern',traits:['Ironspine','Crystal','Fault'],edges:{E:1}},
};
test('EN052 hosted WE010 cancels exactly the first valid Fracture per Quest, atomically and through rejoin',{timeout:25000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-causeway-')),port=await freePort(),clients=[];
 let server;
 const load=(room)=>JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state;
 const seed=(room,{quest='Q028',restored=true,previous,position,high=false}={})=>{
  const game=fixture();
  Object.assign(game.campaign,{instanceId32537:'causeway-instance',currentQuest:quest,activeEvent:'WE010',
   questStatus:{[quest]:'Active'},c3Instability:2,c3SurveyNetworkRestored:restored});
  game.gold=100;
  game.tiles=Object.fromEntries(Object.entries(causewayLocations).map(([key,tile])=>[key,{...tile,visited:true,revealed:true,enemies:[]}]));
  if(position)Object.assign(game.hero,position);
  if(previous!==undefined)game.surveyFractureScope1061=previous;
  const card=regionalEncounterCards.catalog(game).find(card=>card.id==='EN052');
  assert.ok(card);
  game.encDeck=[{...card,uid:'printed-causeway',fixedSeverity:high?7:1}];game.encDiscard=[];
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
 };
 const join=async(room,hero,token)=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',token?{rejoinToken3321:token}:{}),packet=>packet.type==='ROOM_STATE');
  const credential=(await socket.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
  assert.ok(credential);
  return {socket,credential};
 };
 const draw=async(actor,id,origin)=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id,source:'Travel',origin});
 const resolve=async(actor,id,opened,choices)=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id,
  encounterSerial33621:opened.data.result.pending.encounterSerial33621,encounterChoices1070:choices});
 const field='surveyFractureScope1061',tokens=(game)=>Object.values(game.encounterHazards1070||{}).flatMap(row=>row.tokens);
 try{
  seed('CAUSEWAY');seed('CAUSEWAYHIGH',{high:true});seed('CAUSEWAYNO',{restored:false});
  seed('CAUSEWAYNEXT',{quest:'Q029',previous:'Q028:causeway-instance:0'});
  seed('CAUSEWAYBAD',{position:{x:-1,y:0}});
  server=await start(dir,port,{confirmListeningChild:true});
  const blocked=(await join('CAUSEWAYBAD','Aldric')).socket;
  assert.equal((await blocked.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const beforeBlocked=load('CAUSEWAYBAD');
  const realInvalid=await draw(blocked,'actual-cavern',{x:-1,y:0});
  assert.equal(realInvalid.type,'EXPLORATION_COMMAND_REJECTED');
  const spoof=await draw(blocked,'forged-causeway',{x:0,y:0});
  assert.equal(spoof.type,'EXPLORATION_COMMAND_REJECTED');
  assert.deepEqual(load('CAUSEWAYBAD'),beforeBlocked);
  assert.equal((await blocked.canonical()).data.game[field],undefined);

  const first=await join('CAUSEWAY','Aldric'),actor=first.socket,witness=(await join('CAUSEWAY','Lyra')).socket;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const opened=await draw(actor,'causeway-first',{x:0,y:0});
  assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
  assert.equal(opened.data.result.pending.card.uid,'printed-causeway');
  const reserved=load('CAUSEWAY');
  assert.equal(reserved.game[field],undefined);
  assert.deepEqual(tokens(reserved.game),[]);
  const file=path.join(dir,'CAUSEWAY.json');
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await resolve(actor,'settle-first',opened,{});
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
   assert.deepEqual(load('CAUSEWAY'),reserved);
   assert.equal((await witness.canonical()).data.game[field],undefined);
   assert.deepEqual(tokens((await witness.canonical()).data.game),[]);
  }finally{fs.rmdirSync(file+'.tmp');}
  const cancelled=await resolve(actor,'settle-first',opened,{});
  assert.equal(cancelled.type,'EXPLORATION_COMMAND_ACK',cancelled.data.reason);
  assert.equal((await resolve(actor,'settle-first',opened,{})).data.duplicate,true);
  const inQuest=load('CAUSEWAY').game;
  assert.match(inQuest[field],/^Q028:/);
  assert.deepEqual(inQuest.encDiscard.map(card=>card.uid),['printed-causeway']);
  assert.deepEqual(tokens(inQuest),[]);
  assert.equal(inQuest.gold,100);

  for(const client of clients)client.close();
  await stop(server);server=await start(dir,port,{confirmListeningChild:true});
  const rejoined=(await join('CAUSEWAY','Aldric',first.credential)).socket;
  const restoredGame=(await rejoined.canonical()).data.game;
  assert.equal(restoredGame[field],inQuest[field]);
  assert.deepEqual(tokens(restoredGame),[]);
  const next=await draw(rejoined,'causeway-next',{x:0,y:0});
  assert.equal(next.type,'EXPLORATION_COMMAND_ACK',next.data.reason);
  assert.equal(next.data.result.pending.card.uid,'printed-causeway');
  const accepted=await resolve(rejoined,'settle-next',next,{});
  assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
  assert.equal((await resolve(rejoined,'settle-next',next,{})).data.duplicate,true);
  const later=load('CAUSEWAY').game;
  assert.equal(later[field],inQuest[field]);
  assert.deepEqual(tokens(later).map(token=>[token.kind,token.tileKey]),[['fracture','0,0']]);
  assert.equal(later.gold,100);

  for(const [room,quest,high] of [['CAUSEWAYNO','Q028',false],['CAUSEWAYNEXT','Q029',false],['CAUSEWAYHIGH','Q028',true]]){
   const {socket}=await join(room,'Aldric');
   assert.equal((await socket.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const drawn=await draw(socket,room+'-draw',{x:0,y:0});
   assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
   if(high){
    const invalid=await resolve(socket,room+'-invalid',drawn,{'fracture-location-0':'-1,0','fracture-location-1':'0,1'});
    assert.equal(invalid.type,'EXPLORATION_COMMAND_REJECTED');
    assert.equal(load(room).game[field],undefined);
   }
   const settled=await resolve(socket,room+'-settle',drawn,high?{'fracture-location-0':'0,-1','fracture-location-1':'0,1'}:{});
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
   const game=load(room).game;
   assert.equal(game.gold,100);
   if(room==='CAUSEWAYNO'){
    assert.equal(game[field],undefined);
    assert.deepEqual(tokens(game).map(token=>token.tileKey),['0,0']);
   }else{
    assert.match(game[field],new RegExp('^'+quest+':'));
    assert.deepEqual(tokens(game).map(token=>token.tileKey),high?['0,1']:[]);
   }
  }
 }finally{for(const client of clients)client.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});}
});


test('EN052 hosted last Fracture transfers exactly one available Stone with paid clear, save rollback and replay',{timeout:22000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-fracture-stone-')),port=await freePort(),clients=[];
 let server;
 const cases=[['STONE-OBSIDIAN','LT040','LT063'],['STONE-RUNESTONE','LT063','LT040'],['STONE-EMPTY',null,null]];
 try{
  for(const [room,stone,other] of cases){
   const game=fixture();
   Object.assign(game.campaign,{currentQuest:'Q028',activeEvent:'WE010',questStatus:{Q028:'Active'},c3Instability:2});
   const card=regionalEncounterCards.catalog(game).find(card=>card.id==='EN052');
   game.encDeck=[{...card,uid:'one-fractured-causeway',fixedSeverity:1}];game.encDiscard=[];
   game.tiles={'0,0':{...causewayLocations['0,0'],revealed:true,visited:true,enemies:[]}};
   game.lootDeck=['LT001',...(stone?[stone,other,stone]:[])];
   fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  server=await start(dir,port,{confirmListeningChild:true});
  for(const [room,stone,other] of cases){
   const file=path.join(dir,room+'.json');
   const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
   const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');clients.push(actor,peer);
   for(const socket of [actor,peer])await socket.wait(socket.send('JOIN',{}),packet=>packet.type==='ROOM_STATE');
   assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const first=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'draw',source:'Travel',origin:{x:0,y:0}});
   assert.equal(first.type,'EXPLORATION_COMMAND_ACK',first.data.reason);
   const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id:'resolve',encounterSerial33621:first.data.result.pending.encounterSerial33621});
   assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
   const before=read(),[token]=regionalEncounterEffects.hazardsAt(before.game,'0,0');
   const clear=(reward,id='clear-fracture')=>actor.rpc('MECHANICS_COMMAND','CLEAR_ENCOUNTER_HAZARD',{id,reward,tokenId:token.id});
   if(!stone){
    const missing=await clear('stone','missing-stone');
    assert.match(missing.data.reason,/No Stone material remains/);
    assert.deepEqual(read(),before);
    const paid=await clear('gold');
    assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
    assert.deepEqual(paid.data.result.reward,{gold:20});
   }else{
    if(stone==='LT040'){
     fs.mkdirSync(file+'.tmp');
     try{
      const rejected=await clear('stone');
      assert.equal(rejected.type,'MECHANICS_COMMAND_REJECTED');
      assert.match(rejected.data.reason,/could not be saved/);
      assert.deepEqual(read(),before);
      const current=(await peer.canonical()).data.game;
      assert.deepEqual(current.lootDeck,before.game.lootDeck);
      assert.deepEqual(current.inventory,before.game.inventory);
      assert.equal(current.actions,before.game.actions);
      assert.deepEqual(regionalEncounterEffects.hazardsAt(current,'0,0'),[token]);
     }finally{fs.rmdirSync(file+'.tmp');}
    }
    const paid=await clear('stone');
    assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
    assert.deepEqual(paid.data.result.reward,{item:stone});
    assert.equal(paid.data.result.cost,1);
   }
   const after=read();
   if(stone){
    assert.deepEqual(after.game.lootDeck,['LT001',other,stone]);
    assert.equal(after.game.inventory.Aldric.find(item=>item.id===stone).qty,1);
    assert.deepEqual(after.game.inventory.Lyra,before.game.inventory.Lyra);
   }else assert.deepEqual(after.game.lootDeck,['LT001']);
   assert.equal(after.game.gold,before.game.gold+(stone?0:20));
   assert.equal(after.game.actions,before.game.actions-1);
   assert.deepEqual(regionalEncounterEffects.hazardsAt(after.game,'0,0'),[]);
   const replay=await clear(stone?'stone':'gold');
   assert.equal(replay.type,'MECHANICS_COMMAND_ACK',replay.data.reason);
   assert.equal(replay.data.duplicate,true);
   const used=await clear(stone?'stone':'gold','clear-fracture-new-id');
   assert.match(used.data.reason,/current clearable hazard/);
   assert.deepEqual(read(),after);
  }
 }finally{for(const client of clients)client.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});}
});

test('WE010 room begins actual Deep Road Quests, persists legal startup Fractures and shares first prevention with later EN052',{timeout:25000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we010-opening-')),port=await freePort(),clients=[];
 const transition=require('../public/quest-transition-rules-33626.js');
 const scouting=require('../server/scout-kit-explore-1061.js');
 const ironspine=JSON.parse(fs.readFileSync(require.resolve('../public/campaign34-3340.js'),'utf8').match(/^const C34_LOCATIONS=(.+);$/m)[1]);
 const location=id=>structuredClone(ironspine.find(tile=>tile.id===id));
 const [deepGate,threshold,causeway,clan,bridge,fault]=['L101','L102','L103','L104','L105','L106'].map(location);
 const cases=[
  {room:'WE010-THRESHOLD',quest:'Q028',instability:3,restored:true,start:deepGate,pool:[threshold,causeway,clan,bridge,fault,location('L107')],reveal:threshold},
  {room:'WE010-BRIDGE',quest:'Q030',instability:6,restored:false,start:bridge,pool:[clan,fault,location('L107'),location('L108'),location('L109')],reveal:clan},
 ];
 let host;
 const file=room=>path.join(dir,room+'.json');
 const read=room=>JSON.parse(fs.readFileSync(file(room),'utf8')).state;
 const record=room=>read(room).game.deepRoadFractures1061;
 const tokens=(game,key)=>regionalEncounterEffects.hazardsAt(game,key).map(token=>[token.kind,token.source]);
 const join=async(room,hero,credential)=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',credential?{rejoinToken3321:credential}:{}),m=>m.type==='ROOM_STATE');
  return {socket,credential:(await socket.wait(0,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 const startQuest=async(actor,cmd)=>actor.wait(actor.send('QUEST_TRANSITION_33626',cmd),m=>['QUEST_TRANSITION_ACK_33626','QUEST_TRANSITION_REJECTED_33626'].includes(m.type));
 try{
  for(const detail of cases){
   const g=fixture(),last={event:'WE009',quest:'Q027',outcome:'Completed',day:4};
   Object.assign(g.campaign,{activeEvent:'WE010',currentQuest:'Q028',day:1,downtime:true,instanceId32537:'fractures-start-authority',
    c3Instability:detail.instability,c3SurveyNetworkRestored:detail.restored,
    questStatus:{Q025:'Completed',Q028:'Available',Q029:'Available',Q030:'Available'},history:[last],lastQuestOutcome:last});
   g.questTransitionAuthority33626={version:'3.36.26',epoch:4,commands:{}};
   fs.writeFileSync(file(detail.room),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  }
  host=await start(dir,port,{confirmListeningChild:true});
  let rejoin;
  for(const detail of cases){
   const {room,quest}=detail;
   const {socket:actor,credential}=await join(room,'Aldric'),{socket:peer}=await join(room,'Lyra');
   const before=await actor.canonical(),state=structuredClone(before.data),g=state.game;
   Object.assign(g,transition.canonicalResources(before.data.game,quest).values,{round:1,phase:'Hero Phase',hero:{x:0,y:0},actions:0});
   Object.assign(g.campaign,{currentQuest:quest,downtime:false});
   Object.assign(g.lyra,{x:0,y:0,actions:0});
   const printedEncounter=regionalEncounterCards.catalog(g).find(card=>card.id==='EN052');
   g.encDeck=[{...printedEncounter,uid:'after-start-causeway',fixedSeverity:1}];g.encDiscard=[];
   g.tiles={'0,0':{...detail.start,revealed:true,visited:true,enemies:[]}};
   g.pool=detail.pool;
   g.deepRoadFractures1061={scope:`${quest}:fractures-start-authority:5`,remaining:0,locations:['L106']};
   g.surveyFractureScope1061=`${quest}:fractures-start-authority:5`;
   const command={id:'typed-deep-road-start',baseRevision:before.revision,fromQuest:'Q028',quest,state};
   const begun=await startQuest(actor,command);
   assert.equal(begun.type,'QUEST_TRANSITION_ACK_33626',begun.data.reason);
   assert.equal((await startQuest(actor,command)).data.duplicate,true);
   const action=(type,op,extra={})=>actor.rpc(type,op,{questEpoch33626:5,...extra});
   const opening=read(room).game;
   assert.deepEqual(record(room),{scope:`${quest}:fractures-start-authority:5`,remaining:1,locations:quest==='Q030'?['L105']:[]});
   assert.equal(opening.surveyFractureScope1061,undefined);
   assert.deepEqual(tokens(opening,'0,0'),quest==='Q030'?[['fracture','WE010']]:[]);
   assert.deepEqual(tokens((await peer.canonical()).data.game,'0,0'),tokens(opening,'0,0'));
   const claimed=await action('TURN_COMMAND','CLAIM_TURN');
   assert.equal(claimed.type,'TURN_COMMAND_ACK',claimed.data.reason);
   const snapshot=await actor.canonical();
   const route=scouting.legalPlacements(snapshot.data.game,'Aldric',detail.reveal)[0];
   assert.ok(route,`authored ${quest} → ${detail.reveal.name}`);
   const draw=await action('EXPLORATION_COMMAND','EXPLORE_DRAW',{id:'draw-real-deep-road',validTileIds:[detail.reveal.id]});
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   assert.equal(draw.data.result.pending.tile.id,detail.reveal.id);
   assert.equal(read(room).game.actions,snapshot.data.game.actions-1);
   assert.deepEqual(record(room),opening.deepRoadFractures1061);
   const place={id:'place-eligible-road',tileId:detail.reveal.id,x:route.x,y:route.y,edges:route.edges};
   const key=`${route.x},${route.y}`;
   const reserved=read(room);
   const invalid=await action('EXPLORATION_COMMAND','EXPLORE_PLACE',{...place,id:'invalid-route',x:99});
   assert.equal(invalid.type,'EXPLORATION_COMMAND_REJECTED');
   assert.deepEqual(read(room),reserved);
   fs.mkdirSync(file(room)+'.tmp');
   try{
    const failed=await action('EXPLORATION_COMMAND','EXPLORE_PLACE',place);
    assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(failed.data.reason,/could not be saved/);
    assert.deepEqual(read(room),reserved);
    assert.equal((await peer.canonical()).data.game.tiles[key],undefined);
   }finally{fs.rmdirSync(file(room)+'.tmp');}
   const placed=await action('EXPLORATION_COMMAND','EXPLORE_PLACE',place);
   assert.equal(placed.type,'EXPLORATION_COMMAND_ACK',placed.data.reason);
   assert.equal((await action('EXPLORATION_COMMAND','EXPLORE_PLACE',place)).data.duplicate,true);
   const board=read(room).game;
   assert.equal(record(room).remaining,0);
   assert.equal(record(room).locations.at(-1),detail.reveal.id);
   assert.equal(board.tiles[key].id,detail.reveal.id);
   if(quest==='Q028'){
    assert.deepEqual(tokens(board,key),[]);
    assert.match(board.surveyFractureScope1061,/^Q028:/);
    const drawn=await action('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'later-physical-encounter',source:'Travel',origin:{x:0,y:0}});
    assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
    assert.equal(drawn.data.result.pending.card.uid,'after-start-causeway');
    const settled=await action('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id:'later-fracture',encounterSerial33621:drawn.data.result.pending.encounterSerial33621});
    assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
    assert.deepEqual(tokens(read(room).game,'0,0'),[['fracture','EN052']]);
    rejoin={room,credential};
   }else{
    assert.deepEqual(tokens(board,key),[['fracture','WE010']]);
    assert.deepEqual(tokens(board,'0,0'),[['fracture','WE010']]);
    assert.equal(regionalEncounterEffects.tax(board,'0,0',key).cost,2);
    const [token]=regionalEncounterEffects.hazardsAt(board,'0,0');
    assert.deepEqual(regionalEncounterEffects.hazardClearRewardOptions1070(board,token),[]);
    const cleared=await action('MECHANICS_COMMAND','CLEAR_ENCOUNTER_HAZARD',{id:'clear-opening-bridge',tokenId:token.id});
    assert.equal(cleared.type,'MECHANICS_COMMAND_ACK',cleared.data.reason);
    assert.equal(cleared.data.result.cost,1);
    assert.equal(cleared.data.result.reward,null);
    assert.deepEqual(tokens(read(room).game,'0,0'),[]);
    assert.deepEqual(tokens(read(room).game,key),[['fracture','WE010']]);
   }
  }
  for(const c of clients)c.close();await stop(host);host=await start(dir,port,{confirmListeningChild:true});
  const {socket:actor}=await join(rejoin.room,'Aldric',rejoin.credential);
  const restored=(await actor.canonical()).data.game;
  assert.deepEqual(tokens(restored,'0,0'),[['fracture','EN052']]);
  assert.deepEqual(restored.deepRoadFractures1061.locations,['L102']);
  assert.equal(restored.deepRoadFractures1061.remaining,0);
 }finally{for(const c of clients)c.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EQ108 EN052 hosted causeway damage offers only the acting wearer a paid-surcharge Move or Stay, with atomic save and rejoin',{timeout:18000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-causeway-cloak-')),port=await freePort(),clients=[];
 const room='VANISHCAUSEWAY',file=path.join(dir,room+'.json');
 const load=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',token?{rejoinToken3321:token}:{}),packet=>packet.type==='ROOM_STATE');
  return {socket,credential:(await socket.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token};
 };
 let server;
 try{
  const game=fixture();
  delete game.activeEncounter320;
  Object.assign(game.campaign,{currentQuest:'Q028',activeEvent:'WE010',questStatus:{Q028:'Active'},c3Instability:2});
  game.equipped.Aldric.Accessory=['EQ108'];
  game.equippedInstances1061={Aldric:{'Accessory:0':{id:'EQ108',key:'equipment:EQ108',
   kind:'equipment',qty:1,instanceId:'causeway-worn-cloak'}}};
  game.tiles=Object.fromEntries(Object.entries(causewayLocations).map(([key,tile])=>[key,
   {...tile,visited:key!=='0,1',revealed:key!=='-1,0',enc:key==='0,1',enemies:[]}]));
  const card=regionalEncounterCards.catalog(game).find(card=>card.id==='EN052');
  game.encDeck=[{...card,uid:'vanish-fractured-causeway',fixedSeverity:3}];game.encDiscard=[];
  fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  server=await start(dir,port,{confirmListeningChild:true});
  const first=await join('Aldric'),actor=first.socket,peer=(await join('Lyra')).socket;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'cloak-draw',source:'Travel',origin:{x:0,y:0}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.uid,'vanish-fractured-causeway');
  const reserved=load(),key='cloak-vanish';
  const resolve=(socket,id,choices)=>socket.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id,
   encounterSerial33621:draw.data.result.pending.encounterSerial33621,encounterChoices1070:choices});
  assert.equal((await resolve(peer,'cloak-peer',{[key]:'0,1'})).type,'EXPLORATION_COMMAND_REJECTED');
  const missed=await resolve(actor,'cloak-missing',{});
  assert.equal(missed.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(missed.data.reason,/Vanish.*connected Location/);
  const wrong=await resolve(actor,'cloak-wrong',{[key]:'-1,0'});
  assert.equal(wrong.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(wrong.data.reason,/current connected revealed Location/);
  assert.deepEqual(load(),reserved);
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await resolve(actor,'cloak-settle',{[key]:'0,1'});
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
   assert.deepEqual(load(),reserved);
   const afterFailure=(await peer.canonical()).data.game;
   assert.equal(afterFailure.hp,reserved.game.hp);
   assert.equal(afterFailure.cloakVanish1061,undefined);
  }finally{fs.rmdirSync(file+'.tmp');}
  const moved=await resolve(actor,'cloak-settle',{[key]:'0,1'});
  assert.equal(moved.type,'EXPLORATION_COMMAND_ACK',moved.data.reason);
  assert.deepEqual(moved.data.result.cloakVanishMove1061,{hero:'Aldric',fromKey:'0,0',toKey:'0,1'});
  assert.equal((await resolve(actor,'cloak-settle',{[key]:'0,1'})).data.duplicate,true);
  const settled=load().game;
  assert.equal(settled.hp,reserved.game.hp-1);
  assert.ok(settled.conditions.includes('Hidden'));
  assert.equal(settled.actions,reserved.game.actions-1);
  assert.deepEqual(settled.hero,{x:0,y:1});
  assert.equal(settled.lyra.hp,reserved.game.lyra.hp);
  assert.equal(settled.healingEntries33627.Aldric.tileKey,'0,1');
  assert.deepEqual(settled.encDiscard.map(row=>row.uid),['vanish-fractured-causeway']);
  assert.deepEqual(regionalEncounterEffects.hazardsAt(settled,'0,0').map(token=>token.kind),['fracture']);
  assert.equal(settled.cloakVanish1061.uses.Aldric.length,1);
  assert.equal(settled.equippedInstances1061.Aldric['Accessory:0'].instanceId,'causeway-worn-cloak');
  for(const client of clients)client.close();
  await stop(server);server=await start(dir,port,{confirmListeningChild:true});
  const rejoined=(await join('Aldric',first.credential)).socket;
  const restored=(await rejoined.canonical()).data.game;
  assert.equal(restored.hp,settled.hp);
  assert.equal(restored.actions,settled.actions);
  assert.deepEqual(restored.hero,settled.hero);
  assert.deepEqual(restored.cloakVanish1061,settled.cloakVanish1061);
  assert.deepEqual(restored.healingEntries33627,settled.healingEntries33627);
  assert.deepEqual(restored.encDiscard.map(row=>row.uid),['vanish-fractured-causeway']);
  const firstVisit=await rejoined.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'cloak-first-visit',source:'First Visit',
   origin:{x:0,y:1,firstVisitTileKey:'0,1'}});
  assert.equal(firstVisit.type,'EXPLORATION_COMMAND_ACK',firstVisit.data.reason);
  assert.equal(firstVisit.data.result.pending.firstVisitTileKey,'0,1');
  assert.equal(load().game.healingEntries33627?.Aldric,undefined);
 }finally{for(const client of clients)client.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EN035 authentic rosters, campaign terrain, paid victory and durable reward',{timeout:45000},async t=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../public/campaign2-3330.js'),'utf8');
 const locations=JSON.parse(source.match(/^const C2_LOCATIONS=(.*);$/m)[1]);

 const W=require('../public/enemy-world-v1074.js');
 const R=require('../public/party-resources-v1058.js');
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
 const aldricAttack=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 function site(id,{firstVisit=false}={}){
  const location=locations.find(entry=>entry.id===id);
  assert.ok(location,`Missing authored Location ${id}.`);
  return {...structuredClone(location),enemies:[],visited:!firstVisit,revealed:true,revealResolved:true};
 }

 const rosters=[['E035'],['E035','E035'],['E037','E035','E035'],['E046','E037','E035','E035']];
 const scenarios=[
  {id:'MASKS-FIRST',quest:'Q016',event:'WE006',site:'L066',fixed:2,roster:['E035'],kill:true,evidence:1,suspicion:2},
  {id:'WITNESS',quest:'Q015',event:'WE005',site:'L069',fixed:4,roster:['E035','E035','E033'],kill:true,evidence:1,suspicion:0,rejoin:true},
  {id:'BELOW-FIXED',quest:'Q019',event:'WE007',site:'L082',fixed:6,roster:['E037','E035','E035']},
  {id:'MASKS-HIGH',quest:'Q016',event:'WE006',site:'L066',fixed:7,roster:['E046','E037','E035','E035']},
  {id:'MASKS-THREE-HEROES',quest:'Q016',event:'WE006',site:'L066',fixed:2,roster:['E035','E035'],extraHero:true},
  {id:'MASKS-TESTIMONY',quest:'Q016',event:'WE006',site:'L066',fixed:1,roster:['E035'],kill:true,evidence:1,suspicion:1,testimony:true},
  {id:'MASKS-FULL-EVIDENCE',quest:'Q016',event:'WE006',site:'L066',fixed:1,roster:['E035'],kill:true,evidence:0,suspicion:0,
   initialEvidence:Number.MAX_SAFE_INTEGER},
  {id:'GUILDHALL',quest:'Q017',event:'WE006',site:'L075',fixed:1,roster:['E035'],kill:true,evidence:0,suspicion:0},
  {id:'TOLLHOUSE-STRUCTURE',quest:'Q013',event:'WE005',site:'L054',fixed:1,roster:['E035']},
  {id:'BELOW-FIRST-VISIT',quest:'Q019',event:'WE007',site:'L081',modifier:1,firstVisit:true},
  {id:'BELOW-ROLLED',quest:'Q019',event:'WE007',site:'L081',modifier:1},
  {id:'SEWER-FORBIDDEN',quest:'Q019',event:'WE007',site:'L076',fixed:4,unavailable:true},
 ];

 function campaignRoom(scenario){
  const game=fixture();
  const {id,quest,event,fixed}=scenario;
  Object.assign(game.campaign,{currentQuest:quest,activeEvent:event,day:1,questStatus:{[quest]:'Available'},
   instanceId32537:id,genericQuest:{id:quest,counters:{suspicion:0},flags:{}}});
  if(quest==='Q015')game.campaign.genericQuest.flags.witnessCarrier='Aldric';
  const card=regionalEncounterCards.catalog(game).find(entry=>entry.id==='EN035');
  assert.ok(card);
  Object.assign(game,{actions:3,activeEncounter320:null,encDiscard:[],partyQuestItems:scenario.testimony?['LT162']:[],
   partyEvidence1058:scenario.initialEvidence??0,
   encDeck:[{...card,uid:`${id}-quiet-crown`,...(fixed?{fixedSeverity:fixed}:{})}],tiles:{'0,0':site(scenario.site,scenario)},pool:[]});
  if(scenario.kill){
   game.equipped.Aldric.Weapon='EQ008';
   game.inventory.Aldric.push({kind:'equipment',id:'EQ008',key:'equipment:EQ008',qty:1});
   game.inspired=true;
  }
  if(scenario.extraHero){
   game.partyHeroes.push('Elara');
   game.heroRuntimeStates={Elara:{x:0,y:0,hp:8,maxHp:10,actions:0,conditions:[],hand:[],discard:[]}};
  }
  return game;
 }

 async function join(sockets,port,room,hero,token){
  const connection=await connect(port,room,hero);
  sockets.push(connection);
  await connection.wait(connection.send('JOIN',token?{rejoinToken3321:token}:{}),message=>message.type==='ROOM_STATE');
  return connection;
 }

 const state=async socket=>(await socket.canonical()).data.game;
 const evidence=game=>R.balances(game).evidence;
 const suspicion=game=>game.campaign.genericQuest.counters.suspicion;
 const actionCount=game=>game.roomAuthority3300.actions.Aldric;
 const encounterRows=game=>Object.values(game.printedHazardCombat1070||{}).filter(row=>row.cardId==='EN035');

 async function paidDefeat(actor,opponent,context,id){
  const spend=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
  assert.equal(spend.type,'TURN_COMMAND_ACK',spend.data.reason);
  const snapshot=structuredClone(await state(actor));
  const target=W.find(snapshot,opponent.roomEnemyId3301).en;
  const weapon=equipment.find(row=>row.id===snapshot.equipped.Aldric.Weapon);
  assert.equal(weapon?.id,'EQ008');
  assert.equal(snapshot.inspired,true);
  assert.equal(W.dragonsteelLongsword(snapshot,'Aldric'),true);
  assert.equal(target.hp,W.C.get(W.enemyId(target)).hp);
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:id+'-hit'};
  const beforeState=structuredClone(target.enemyState1074||{});
  // The ordinary Dragonsteel Attack ignores 2 Armor. Aldric has the saved Inspired bonus.
  const incoming=Math.max(1,aldricAttack+weapon.attack+Number(snapshot.inspired)-Math.max(0,target.armor-2));
  const hit=W.damageEnemy(snapshot,target,incoming,attack);
  assert.equal(hit.defeated,true);
  const command={id,sourceHash1074:W.C.source.sha256,changes:[{enemyId:target.roomEnemyId3301,hpDelta:-hit.damage,remove:true}],
   enemyEvents1074:[{enemyId:target.roomEnemyId3301,incoming,afterDamage:hit.damage,beforeState,attack}]};
  const accepted=await actor.rpc('COMBAT_COMMAND',null,command);
  assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
  const settled=await state(context);
  assert.equal(settled.tiles['0,0'].enemies.some(row=>row.roomEnemyId3301===target.roomEnemyId3301),false);
  return {settled,command};
 }

 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-quiet-crown-cell-')),port=await freePort(),sockets=[];
 let child;
 try{
  for(const scenario of scenarios){
   const game=campaignRoom(scenario);
   fs.writeFileSync(path.join(dir,scenario.id+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  child=await start(dir,port,{confirmListeningChild:true});
  for(const scenario of scenarios)await t.test(scenario.id,async witness=>{
   const room=scenario.id;
   let actor=await join(sockets,port,room,'Aldric');
   const peer=await join(sockets,port,room,'Lyra');
   if(scenario.extraHero)await join(sockets,port,room,'Elara');
   const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   const before=await state(peer);
   const source=scenario.firstVisit?'First Visit':'Travel';
   if(scenario.firstVisit)assert.deepEqual([before.tiles['0,0'].enc,before.tiles['0,0'].visited],[true,false]);
   const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source,origin:{x:0,y:0,hero:'Aldric'}});
   if(scenario.unavailable){
    assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(draw.data.reason,/No eligible Travel Encounter/);
    assert.deepEqual((await state(peer)).encDeck,before.encDeck);
    witness.diagnostic(JSON.stringify({room,site:scenario.site,eligible:false}));
    return;
   }
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const pending=draw.data.result.pending;
   assert.equal(pending.card.id,'EN035');
   assert.equal(pending.card.uid,`${room}-quiet-crown`);
   if(!scenario.fixed){
    assert.equal(pending.severityMode,'rolled');
    assert.ok(pending.baseRoll>=1&&pending.baseRoll<=6);
    assert.equal(pending.worldModifier,scenario.modifier);
    assert.equal(pending.severity,pending.baseRoll+scenario.modifier);
    witness.diagnostic(JSON.stringify({room,site:scenario.site,rolled:pending.baseRoll,modifier:pending.worldModifier,severity:pending.severity}));
    if(!scenario.firstVisit)return;
   }else assert.deepEqual([pending.severityMode,pending.worldModifier,pending.severity],['fixed',0,scenario.fixed]);
   const resolve={id:room+'-resolve',encounterSerial33621:pending.encounterSerial33621};
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).type,'EXPLORATION_COMMAND_REJECTED');
   const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
   assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
   const opened=await state(peer),enemies=opened.tiles['0,0'].enemies;
   const band=Math.min(3,Math.floor((pending.severity-1)/2));
   const roster=scenario.roster??rosters[band];
   assert.deepEqual(enemies.map(W.enemyId),roster);
   assert.deepEqual(enemies.map(row=>row.hp),roster.map(id=>W.C.get(id).hp));
   if(scenario.firstVisit){
    assert.equal(opened.tiles['0,0'].visited,true);
    assert.equal(pending.firstVisitTileKey,'0,0');
   }
   assert.equal(new Set(enemies.map(row=>row.roomEnemyId3301)).size,enemies.length);
   assert.ok(enemies.every(row=>row.encounterToken&&row.encounterToken===opened.activeEncounter320?.token));
   assert.equal(opened.gold,before.gold);
   assert.equal(evidence(opened),evidence(before));
   assert.equal(suspicion(opened),suspicion(before));
   assert.deepEqual(opened.encDiscard,[]);
   assert.deepEqual(opened.encDeck,[]);
   const encounter=encounterRows(opened);
   assert.equal(encounter.length,1);
   assert.equal(encounter[0].stage,'combat');
   assert.equal(encounter[0].card.uid,pending.card.uid);
   assert.deepEqual(encounter[0].enemyIds,enemies.map(enemy=>enemy.roomEnemyId3301));
   if(!scenario.kill){
    witness.diagnostic(JSON.stringify({room,site:scenario.site,fixed:scenario.fixed,party:opened.partyHeroes,roster,source}));
    return;
   }

   let last;
   for(let count=0;count<enemies.length;count++){
    if(scenario.rejoin&&count===enemies.length-1){
     const token=(await actor.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
     const disconnected=once(actor.ws,'close');actor.close();await disconnected;
     actor=await join(sockets,port,room,'Aldric',token);
     const awaiting=await state(actor);
     assert.equal(awaiting.gold,before.gold);
     assert.equal(evidence(awaiting),evidence(before));
     assert.equal(actionCount(awaiting),3-count);
     assert.equal(awaiting.activeEncounter320?.id,'EN035');
     assert.deepEqual(awaiting.encDiscard,[]);
     assert.deepEqual(encounterRows(awaiting),encounter);
     if(awaiting.roomAuthority3300.turnHero!=='Aldric'){
      const reclaim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
      assert.equal(reclaim.type,'TURN_COMMAND_ACK',reclaim.data.reason);
     }
    }
    last=await paidDefeat(actor,enemies[count],peer,`${room}-attack-${count+1}`);
    if(count<enemies.length-1){
     assert.equal(last.settled.gold,before.gold);
     assert.equal(evidence(last.settled),evidence(before));
     assert.equal(last.settled.activeEncounter320?.id,'EN035');
     assert.deepEqual(last.settled.encDiscard,[]);
    }
   }
   const final=await state(actor),saved=JSON.parse(fs.readFileSync(path.join(dir,room+'.json'),'utf8')).state.game;
   for(const game of [final,saved]){
    assert.equal(game.activeEncounter320,null);
    assert.equal(game.gold,before.gold+25);
    assert.equal(evidence(game),evidence(before)+scenario.evidence);
    assert.equal(suspicion(game),suspicion(before)+scenario.suspicion);
    assert.equal(actionCount(game),3-enemies.length);
    assert.deepEqual(game.partyQuestItems,before.partyQuestItems);
    assert.deepEqual(game.encDiscard.map(card=>card.uid),[pending.card.uid]);
    assert.deepEqual(encounterRows(game).map(row=>[row.stage,row.card]),[['resolved',undefined]]);
    assert.deepEqual(game.goldLedger1067.entries.filter(entry=>entry.cardId==='EN035').map(entry=>entry.delta),[25]);
   }
   assert.equal((await actor.rpc('COMBAT_COMMAND',null,last.command)).data.duplicate,true);
   assert.equal((await state(peer)).gold,before.gold+25);
   assert.equal(evidence(await state(peer)),evidence(before)+scenario.evidence);
   witness.diagnostic(JSON.stringify({room,site:scenario.site,fixed:scenario.fixed,roster,
    gold:[before.gold,final.gold],evidence:[evidence(before),evidence(final)],suspicion:[suspicion(before),suspicion(final)],
    paidActions:3-actionCount(final),rejoinedBeforeVictory:!!scenario.rejoin}));
  });
 }finally{
  for(const socket of sockets)if(socket.ws.readyState===WebSocket.OPEN)socket.close();
  await stop(child);
  fs.rmSync(dir,{recursive:true,force:true});
 }
});

const boundSpiritSources=require('../public/party-resource-sources-v1058.js');
const boundSpiritExtras=require('../public/party-resource-extras-v1058.js');
const boundSpiritWorld=require('../public/enemy-world-v1074.js');
const boundSpiritResources=require('../public/party-resources-v1058.js');
const boundSpiritLocations=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/campaign34-3340.js'),'utf8')
 .match(/^const C34_LOCATIONS=(.*);$/m)[1]);
const boundSpiritIds=g=>g.tiles['0,0'].enemies.filter(e=>e.hp>0).map(e=>e.workbookId).sort();
const boundSpiritLore=g=>boundSpiritResources.balances(g).lore;
const boundSpiritRep=g=>g.campaign.factionReputation3342.spiritCourt;
function boundSpiritGame({room,quest='Q043',site='L147',severity,allied=false,faceDown=false,firstVisit=false,solo=false,
 actions=3,trackReputation=true,startingReputation=1}){
 const g=fixture();
 const location=id=>{const printed=boundSpiritLocations.find(entry=>entry.id===id);assert.ok(printed);return structuredClone(printed);};
 const event=quest==='Q039'?'WE013':quest==='Q041'?'WE014':'WE015';
 Object.assign(g.campaign,{instanceId32537:room,currentQuest:quest,activeEvent:event,c4Blight:2,
  c4FreeSpiritsAllied:allied,questStatus:{[quest]:'Available',...(allied?{Q044:'Completed'}:{})},
  factionReputation3342:trackReputation?{spiritCourt:startingReputation}:{elders:0}});
 const card=regionalEncounterCards.catalog(g).find(entry=>entry.id==='EN065');
 assert.ok(card);
 Object.assign(g,{encDeck:[{...card,uid:'bound-spirit-copy',fixedSeverity:severity}],encDiscard:[],activeEncounter320:null,
  actions,partyLore1058:0,inspired:true,tiles:{
   '0,0':{...location(site),enemies:[],visited:!firstVisit,revealed:!faceDown,faceDown,revealResolved:true},
   '1,0':{...location(site==='L147'?'L149':'L147'),enemies:[],visited:true,revealed:true},
  }});
 if(solo)g.partyHeroes=['Aldric'];
 g.equipped.Aldric.Weapon='EQ008';
 g.inventory.Aldric.push({id:'EQ008',kind:'equipment',key:'equipment:EQ008',qty:1});
 return g;
}
function boundSpiritEnemy(id){
 const definition=boundSpiritWorld.C.get(id);assert.ok(definition);
 return {type:id,workbookId:id,name:definition.name,hp:definition.hp,max:definition.hp,armor:definition.armor,
  traits:definition.traits,difficulty:definition.difficulty,conditions:[]};
}

test('EN065 solos use the exact Elite roster and settle both manual and allied deferred Pacify',()=>{
 for(const allied of [false,true]){
  const g=boundSpiritGame({room:`EN065-SOLO-${allied}`,severity:6,allied,solo:true,actions:0});
  const [card]=g.encDeck.splice(0);
  const p={card,hero:'Aldric',severity:6,encounterSerial33621:1,origin:{x:0,y:0}};
  assert.equal(boundSpiritExtras.resolveSpecial(g,p,{kind:'fight'},'Aldric',{makeEnemy:boundSpiritEnemy}).changed,true);
  assert.deepEqual(boundSpiritIds(g),['E081','E083']);
  assert.deepEqual(g.encDiscard,[]);
  const [dryad,rot]=g.tiles['0,0'].enemies;
  assert.deepEqual(boundSpiritSources.boundSpiritOptions(g,'Aldric'),[]);
  assert.match(boundSpiritExtras.pacify(g,'Aldric',dryad.roomEnemyId3301).error,/eligible Bound Dryad/);
  const hurt=boundSpiritWorld.damageEnemy(g,rot,rot.hp,{attackerKind:'hero',attackerId:'Aldric'});
  assert.equal(hurt.defeated,true);
  if(!allied){
   assert.deepEqual(boundSpiritSources.boundSpiritOptions(g,'Aldric').map(e=>e.roomEnemyId3301),[dryad.roomEnemyId3301]);
   assert.equal(boundSpiritExtras.pacify(g,'Aldric',dryad.roomEnemyId3301).changed,true);
  }
  assert.deepEqual(boundSpiritIds(g),[]);
  assert.equal(boundSpiritLore(g),1);
  assert.equal(boundSpiritRep(g),2);
  assert.equal(g.actions,0);
  assert.deepEqual(g.encDiscard.map(entry=>entry.uid),['bound-spirit-copy']);
 }
});

test('EN065 Free Spirits Allied spends one shared automatic Pacify per Quest and refreshes on a new Quest',()=>{
 const g=boundSpiritGame({room:'BOUND-SHARED-AUTO',severity:3,allied:true,solo:true});
 const draw=(serial,severity)=>{
  const card=g.encDeck.shift()||g.encDiscard.pop();assert.ok(card);
  const pending={card,hero:g.activeHero,severity,encounterSerial33621:serial,origin:{x:0,y:0}};
  assert.equal(boundSpiritExtras.resolveSpecial(g,pending,{kind:'fight'},g.activeHero,{makeEnemy:boundSpiritEnemy}).changed,true);
 };
 draw(1,3);
 assert.deepEqual(boundSpiritIds(g),[]);
 assert.equal(boundSpiritRep(g),2);
 assert.equal(boundSpiritSources.boundSpiritAllied(g),false);
 g.partyHeroes.push('Lyra');g.activeHero='Lyra';
 draw(2,3);
 assert.deepEqual(boundSpiritIds(g),['E081']);
 assert.equal(boundSpiritRep(g),2);
 const [dryad]=g.tiles['0,0'].enemies;
 boundSpiritWorld.damageEnemy(g,dryad,dryad.hp,{attackerId:'Lyra',attackerKind:'hero'});
 assert.equal(boundSpiritRep(g),1);
 assert.equal(boundSpiritSources.boundSpiritAllied(g),false);
 g.campaign.currentQuest='Q045';g.campaign.questStatus.Q045='Available';
 assert.equal(boundSpiritSources.boundSpiritAllied(g),true);
 draw(3,3);
 assert.deepEqual(boundSpiritIds(g),[]);
 assert.equal(boundSpiritRep(g),2);
 assert.equal(boundSpiritSources.boundSpiritAllied(g),false);
});

test('EN065 automatic Pacify leaves the EN080 Ghost Fleet marker independent',()=>{
 const g=boundSpiritGame({room:'BOUND-GHOST-INDEPENDENCE',severity:3,allied:true,solo:true});
 g.campaign.currentQuest='Q050';g.campaign.activeEvent='WE018';g.campaign.c5GhostFleetReleased=true;
 Object.assign(g.tiles['0,0'],{id:'L182',name:'Wreckfield',terrain:'Sea',traits:['Storm Coast','Wreck']});
 const store=boundSpiritSources.store(g);
 store.extra1058={boundSpiritAutoPacified1061:true};
 const card=regionalEncounterCards.catalog(g).find(entry=>entry.id==='EN080');assert.ok(card);
 const pending={card,hero:'Aldric',severity:3,encounterSerial33621:1,origin:{x:0,y:0}};
 const result=boundSpiritExtras.resolveSpecial(g,pending,{kind:'fight'},'Aldric',{makeEnemy:boundSpiritEnemy});
 assert.equal(result.changed,true);assert.deepEqual(boundSpiritIds(g),[]);
 assert.equal(store.extra1058.boundSpiritAutoPacified1061,true);
 assert.equal(store.extra1058.autoPacify1058,true);
});

test('EN065 settles tracked loss after exact pacifiable defeats and keeps other Spirits independent',()=>{
 const g=boundSpiritGame({room:'BOUND-EXACT-DEFEATS',severity:7,solo:true});
 const [card]=g.encDeck.splice(0),pending={card,hero:'Aldric',severity:7,encounterSerial33621:1,origin:{x:0,y:0}};
 assert.equal(boundSpiritExtras.resolveSpecial(g,pending,{kind:'fight'},'Aldric',{makeEnemy:boundSpiritEnemy}).changed,true);
 const [first,second,rot]=g.tiles['0,0'].enemies;
 assert.equal(boundSpiritSources.boundSpiritPacifyCost(g,'Aldric',first.roomEnemyId3301),1);
 const unrelated={...boundSpiritEnemy('E081'),roomEnemyId3301:'independent-E081'};
 g.tiles['0,0'].enemies.push(unrelated);
 const defeat=unit=>boundSpiritWorld.damageEnemy(g,unit,unit.hp,{attackerId:'Aldric',attackerKind:'hero'});
 defeat(unrelated);defeat(first);
 assert.equal(boundSpiritRep(g),1);
 defeat(second);
 assert.equal(boundSpiritRep(g),0);assert.equal(boundSpiritLore(g),0);
 assert.deepEqual(boundSpiritIds(g),['E083']);assert.deepEqual(g.encDiscard,[]);
 defeat(rot);
 assert.equal(boundSpiritRep(g),0);assert.equal(boundSpiritLore(g),1);
 assert.deepEqual(g.encDiscard.map(entry=>entry.uid),['bound-spirit-copy']);
 assert.equal(g.adventureLog.filter(line=>line.includes('loses 1 Spirit Court Reputation')).length,1);
});

test('EN065 authentic Verdant draws, named outcomes and durable deferred Pacify',{timeout:45000},async t=>{
 const scenarios=[
  {room:'BOUND-LORE',quest:'Q039',site:'L138',severity:1,roster:[],lore:1},
  {room:'BOUND-RELEASE',quest:'Q041',site:'L142',severity:3,choice:'pacify',roster:[],lore:1,rep:2},
  {room:'BOUND-FIRST-VISIT',quest:'Q041',site:'L142',firstVisit:true,severity:4,choice:'pacify',roster:[],lore:1,rep:2},
  {room:'BOUND-FIGHT',severity:4,choice:'fight',roster:['E081'],kill:'E081',earned:1,earnedRep:0},
  {room:'BOUND-TRACKED-ZERO',severity:4,choice:'fight',roster:['E081'],kill:'E081',earned:1,startingReputation:0,earnedRep:-1},
  {room:'BOUND-FLOOR',severity:4,choice:'fight',roster:['E081'],kill:'E081',earned:1,startingReputation:-5,earnedRep:-5},
  {room:'BOUND-UNTRACKED',severity:4,choice:'fight',roster:['E081'],kill:'E081',earned:1,trackReputation:false},
  {room:'BOUND-MANUAL',severity:5,choice:'fight',roster:['E081','E083'],kill:'E083',manual:true,actions:2},
  {room:'BOUND-ALLIED',quest:'Q045',site:'L151',severity:6,choice:'fight',allied:true,roster:['E081','E083'],kill:'E083',earned:1,earnedRep:2},
  {room:'BOUND-SAME-QUEST',quest:'Q045',site:'L151',severity:3,choice:'fight',allied:true,roster:[],lore:1,rep:2,secondManual:true},
  {room:'BOUND-HIGH-FIGHT',severity:7,choice:'fight',roster:['E081','E081','E083']},
  {room:'BOUND-HIGH-PAID',severity:7,choice:'fight',roster:['E081','E081','E083'],earlyPaid:true},
  {room:'BOUND-HIGH-PACIFY',severity:7,choice:'pacify',roster:['E081','E083'],rep:2},
  {room:'BOUND-HIGH-ALLIED',quest:'Q045',site:'L151',severity:7,choice:'fight',allied:true,roster:['E081','E083'],rep:2},
  {room:'BOUND-INELIGIBLE',quest:'Q039',site:'L136',severity:3,invalid:/No eligible Travel Encounter/},
  {room:'BOUND-HIDDEN',severity:3,faceDown:true,invalid:/Enter the revealed Spirit, Grove, or Ancient Forest/},
 ];
 const read=async c=>(await c.canonical()).data.game;
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
 const attackValue=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const weapon=equipment.find(card=>card.id==='EQ008');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-bound-spirit-')),port=await freePort();
 const clients=[];
 let host;
 async function join(room,hero,rejoinToken3321){
  const client=await connect(port,room,hero);clients.push(client);
  await client.wait(client.send('JOIN',rejoinToken3321?{rejoinToken3321}:{}),packet=>packet.type==='ROOM_STATE');
  return client;
 }
 async function defeat(actor,id,{strikes=2,finishes=true}={}){
  for(let strike=1;strike<=strikes;strike++){
   const spent=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
   assert.equal(spent.type,'TURN_COMMAND_ACK',spent.data.reason);
   const game=await read(actor),target=game.tiles['0,0'].enemies.find(e=>e.workbookId===id);
   const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,
    damageType:'Physical',eventId:`bound-spirit-paid-${id}-${strike}`};
   assert.equal(boundSpiritWorld.dragonsteelLongsword(game,'Aldric'),true);
   const incoming=Math.max(1,attackValue+weapon.attack+Number(game.inspired)-Math.max(0,target.armor-2));
   const beforeState=structuredClone(target.enemyState1074||{});
   const hit=boundSpiritWorld.damageEnemy(game,target,incoming,attack);
   assert.ok(hit.damage>0);
   const accepted=await actor.rpc('COMBAT_COMMAND',null,{sourceHash1074:boundSpiritWorld.C.source.sha256,
    changes:[{enemyId:target.roomEnemyId3301,hpDelta:-hit.damage,remove:hit.defeated===true}],
    enemyEvents1074:[{enemyId:target.roomEnemyId3301,incoming,afterDamage:hit.damage,beforeState,attack}]});
   assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
   if(hit.defeated){assert.equal(finishes,true);return;}
  }
  assert.equal(finishes,false,`Two paid strikes should defeat ${id}.`);
 }
 try{
  for(const row of scenarios)fs.writeFileSync(path.join(dir,row.room+'.json'),JSON.stringify({state:{game:boundSpiritGame(row),adventureStarted32723:true}}));
  host=await start(dir,port,{confirmListeningChild:true});
  for(const row of scenarios)await t.test(row.room,async sub=>{
   let actor=await join(row.room,'Aldric'),peer=await join(row.room,'Lyra');
   const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   const drawAt=origin=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:row.firstVisit?'First Visit':'Travel',origin});
   if(row.invalid){
    assert.match((await drawAt({x:0,y:0})).data.reason,row.invalid);
    assert.match((await drawAt({x:1,y:0})).data.reason,/Enter the revealed Spirit, Grove, or Ancient Forest/);
    assert.equal((await read(peer)).encDeck[0].uid,'bound-spirit-copy');return;
   }
   const draw=await drawAt({x:0,y:0});assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const p=draw.data.result.pending;
   assert.equal(p.card.id,'EN065');assert.equal(p.severity,row.severity);
   assert.equal(p.boundSpiritAutomatic1061,!!row.allied);
   const finish={id:row.room+'-resolve',encounterSerial33621:p.encounterSerial33621,
    resourceChoice1058:{kind:row.choice||'immediate'}};
   assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...finish,encounterSerial33621:0})).data.reason,/current Bound Spirit/);
   const ok=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish);
   assert.equal(ok.type,'EXPLORATION_COMMAND_ACK',ok.data.reason);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish)).data.duplicate,true);
   const opened=await read(peer);
   assert.deepEqual(boundSpiritIds(opened),row.roster);
   assert.equal(boundSpiritLore(opened),row.lore||0);
   assert.equal(boundSpiritRep(opened),row.trackReputation===false?undefined:row.rep??row.startingReputation??1);
   assert.deepEqual(opened.encDiscard.map(card=>card.uid),row.roster.length?[]:['bound-spirit-copy']);
   if(row.firstVisit){assert.equal(p.firstVisitTileKey,'0,0');assert.equal(opened.tiles['0,0'].visited,true);}
   if(row.roster.length){
    assert.equal(Object.values(opened.partyResourceSources1058.battles)[0].card.uid,'bound-spirit-copy');
    assert.match((await drawAt({x:0,y:0})).data.reason,/Encounter Deck is empty/);
   }
   const manual={id:row.room+'-pacify',use:'PACIFY_SPIRIT',scope:boundSpiritResources.scope(opened),
    enemyId:opened.tiles['0,0'].enemies.find(e=>e.workbookId==='E081')?.roomEnemyId3301};
   if(row.earlyPaid){
    const released=await actor.rpc('PARTY_LORE_COMMAND','COMMIT',manual);
    assert.equal(released.type,'PARTY_LORE_ACK',released.data.reason);
    assert.equal(released.data.actionsSpent,1);
    const after=await read(peer);
    assert.equal(after.actions,opened.actions-1);assert.equal(boundSpiritRep(after),2);
    assert.deepEqual(boundSpiritIds(after),['E081','E083']);
    assert.deepEqual(boundSpiritSources.boundSpiritOptions(after,'Aldric'),[]);
   }
   if(row.manual){
    assert.match((await actor.rpc('PARTY_LORE_COMMAND','COMMIT',manual)).data.reason,/eligible Bound Dryad/);
    assert.match((await peer.rpc('PARTY_LORE_COMMAND','COMMIT',manual)).data.reason,/active turn/);
   }
   if(row.kill){
    await defeat(actor,row.kill);
    const fought=await read(peer);
    assert.equal(boundSpiritLore(fought),row.earned||0);
    assert.equal(boundSpiritRep(fought),row.trackReputation===false?undefined:row.earnedRep??1);
    assert.deepEqual(boundSpiritIds(fought),row.manual?['E081']:[]);
    assert.deepEqual(fought.encDiscard.map(card=>card.uid),row.manual?[]:['bound-spirit-copy']);
   }
   if(row.manual){
    await defeat(actor,'E081',{strikes:1,finishes:false});
    const file=path.join(dir,row.room+'.json'),before=await read(peer);
    assert.equal(before.actions,0);
    fs.mkdirSync(file+'.tmp');
    try{
     assert.match((await actor.rpc('PARTY_LORE_COMMAND','COMMIT',manual)).data.reason,/could not be saved/);
     const after=await read(peer);
     assert.deepEqual(boundSpiritIds(after),['E081']);assert.equal(boundSpiritLore(after),0);
     assert.equal(boundSpiritRep(after),1);assert.equal(after.actions,before.actions);
    }finally{fs.rmdirSync(file+'.tmp');}
    const [actorToken,peerToken]=await Promise.all([actor,peer].map(async client=>
     (await client.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token));
    actor.close();peer.close();await stop(host);
    host=await start(dir,port,{confirmListeningChild:true});
    actor=await join(row.room,'Aldric',actorToken);peer=await join(row.room,'Lyra',peerToken);
    const restored=await read(actor);
    if(restored.roomAuthority3300.turnHero!=='Aldric')
     assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
    assert.deepEqual(boundSpiritIds(restored),['E081']);
    assert.deepEqual(restored.encDiscard,[]);
    assert.equal(Object.values(restored.partyResourceSources1058.battles)[0].card.uid,'bound-spirit-copy');
    const released=await actor.rpc('PARTY_LORE_COMMAND','COMMIT',manual);
    assert.equal(released.type,'PARTY_LORE_ACK',released.data.reason);
    assert.equal(released.data.actionsSpent,0);
    assert.equal((await actor.rpc('PARTY_LORE_COMMAND','COMMIT',manual)).data.duplicate,true);
    assert.match((await actor.rpc('PARTY_LORE_COMMAND','COMMIT',{...manual,enemyId:'unrelated-dryad'})).data.reason,/belongs to another request/);
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    for(const final of [await read(actor),await read(peer),saved]){
     assert.deepEqual(boundSpiritIds(final),[]);assert.equal(boundSpiritLore(final),1);assert.equal(boundSpiritRep(final),2);
     assert.equal(final.actions,before.actions);assert.equal(final.activeEncounter320,null);
     assert.deepEqual(final.encDiscard.map(card=>card.uid),['bound-spirit-copy']);
    }
   }
   if(row.secondManual){
    const repeated=await drawAt({x:0,y:0});assert.equal(repeated.type,'EXPLORATION_COMMAND_ACK',repeated.data.reason);
    const next=repeated.data.result.pending;
    assert.equal(next.card.uid,'bound-spirit-copy');assert.equal(next.boundSpiritAutomatic1061,false);
    const settle={id:row.room+'-next',encounterSerial33621:next.encounterSerial33621};
    assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',settle)).data.reason,/permitted Pacify/);
    assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...settle,resourceChoice1058:{kind:'fight'}})).type,'EXPLORATION_COMMAND_ACK');
    assert.deepEqual(boundSpiritIds(await read(peer)),['E081']);assert.equal(boundSpiritRep(await read(peer)),2);
   }
   sub.diagnostic(JSON.stringify({severity:row.severity,site:opened.tiles['0,0'].id,roster:row.roster,
    lore:boundSpiritLore(await read(peer)),reputation:boundSpiritRep(await read(peer))}));
  });
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

const roadblockWorld=require('../public/enemy-world-v1074.js');
const roadblockLocations=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/campaign34-3340.js'),'utf8')
 .match(/^const C34_LOCATIONS=(.*);$/m)[1]);
function roadblockGame(options){
 const {room,quest='Q025',event='WE009',site='L095',severity,alliance=false,firstVisit=false,faceDown=false,heroes=2}=options;
 const game=fixture();
 const location=id=>{const printed=roadblockLocations.find(tile=>tile.id===id);assert.ok(printed);return structuredClone(printed);};
 Object.assign(game.campaign,{instanceId32537:room,currentQuest:quest,activeEvent:event,c3Instability:2,
  c3EmberdeepAlliance:alliance,questStatus:{[quest]:'Available'}});
 const card=regionalEncounterCards.catalog(game).find(row=>row.id==='EN054');assert.ok(card);
 Object.assign(game,{encDeck:[{...card,uid:'compact-roadblock-copy',fixedSeverity:severity}],encDiscard:[],
  activeEncounter320:null,actions:3,inspired:true,lootDeck:options.stock||['LT001','LT041','LT117','LT031','LT031'],
  tiles:{'0,0':{...location(site),enemies:[],visited:!firstVisit,revealed:!faceDown,faceDown,revealResolved:true},
   '1,0':{...location(site==='L095'?'L102':'L095'),enemies:[],visited:true,revealed:true}}});
 game.equipped.Aldric.Weapon='EQ008';
 game.inventory.Aldric.push({key:'equipment:EQ008',kind:'equipment',id:'EQ008',qty:1});
 if(options.ironCap)game.inventory.Aldric.push({key:'loot:LT031',kind:'loot',id:'LT031',qty:10});
 if(heroes===1)game.partyHeroes=['Aldric'];
 if(heroes>2){
  game.heroRuntimeStates={};
  for(const hero of ['Rowan','Elara'].slice(0,heroes-2)){
   game.partyHeroes.push(hero);
   game.heroRuntimeStates[hero]={x:0,y:0,hp:8,maxHp:10,actions:0,conditions:[],hand:[],deck:[],discard:[]};
   game.inventory[hero]=[];game.equipped[hero]={};
  }
 }
 return game;
}
const roadblockBattle=game=>Object.values(game[regionalEncounterEffects.beastRewardKey]||{}).find(row=>row.cardId==='EN054');
const roadblockStockRules=require('../public/masterworks-downtime-rules-1061.js');
const roadblockStock=(game,id)=>roadblockStockRules.lootStock(game)
 .reduce((total,row)=>total+roadblockStockRules.lootCopyCount(row,id),0);

test('EN054 shared solo rules preserve Elite rosters, exact defeats and physical reward state',()=>{
 const resolve=(args,override={})=>{
  const game=roadblockGame({room:'ROADBLOCK-SOLO',...args}),[card]=game.encDeck.splice(0);
  return regionalEncounterEffects.resolve(game,{card,hero:'Aldric',origin:{x:0,y:0},severity:args.severity,
   encounterSerial33621:1,...override},{},{makeEnemy:id=>{const d=roadblockWorld.C.get(id);return {name:d.name,type:id,
    workbookId:id,hp:d.hp,max:d.hp,armor:d.armor,traits:d.traits,difficulty:d.difficulty,conditions:[]};}});
 };
 for(const [heroes,expected] of [[1,1],[2,2],[3,3],[4,4]]){
  const opened=resolve({severity:4,heroes}).game;
  assert.deepEqual(opened.tiles['0,0'].enemies.map(row=>row.workbookId),['E059',...Array(expected-1).fill('E057')]);
 }
 assert.match(resolve({severity:1,site:'L113'}).error,/revealed Deep Road, Mine, or Forge/);
 assert.match(resolve({severity:1},{origin:{x:1,y:0}}).error,/revealed Deep Road, Mine, or Forge/);
 const opened=resolve({severity:7,quest:'Q031',event:'WE011',site:'L111',alliance:true}).game;
 assert.deepEqual(opened.tiles['0,0'].enemies.map(row=>row.workbookId),['E064','E059','E059']);
 assert.deepEqual(opened.encDiscard,[]);
 assert.equal(roadblockBattle(opened).card.uid,'compact-roadblock-copy');
 for(const unit of opened.tiles['0,0'].enemies.slice(0,2))assert.equal(roadblockWorld.damageEnemy(opened,unit,unit.hp).defeated,true);
 assert.deepEqual(regionalEncounterEffects.settleBeastRewards(opened),[]);
 opened.tiles['0,0'].enemies.pop();
 regionalEncounterEffects.settleBeastRewards(opened);
 assert.equal(roadblockBattle(opened).stage,'resolved');
 assert.equal(roadblockBattle(opened).reward.gold,0);
 assert.deepEqual(regionalEncounterEffects.beastRewardOffers(opened,'Aldric'),[]);
 assert.deepEqual(opened.encDiscard.map(c=>c.uid),['compact-roadblock-copy']);
});

test('EN054 authored Ironspine draws and durable choice after actual paid victory',{timeout:60000},async t=>{
 const scenarios=[
  {room:'ROADBLOCK-MINE',severity:1,firstVisit:true,roster:['E059'],reward:'loot',ironCap:true,restart:true},
  {room:'ROADBLOCK-GOLD',severity:2,roster:['E059'],reward:'gold',stock:['LT001','LT041','LT117']},
  {room:'ROADBLOCK-DEEP',quest:'Q030',event:'WE010',site:'L104',severity:3,roster:['E059','E057']},
  {room:'ROADBLOCK-FOUNDRY',quest:'Q031',event:'WE011',site:'L111',severity:5,alliance:true,roster:['E064','E059']},
  {room:'ROADBLOCK-HIGH-BEFORE-ALLIANCE',quest:'Q030',event:'WE010',site:'L104',severity:7,roster:['E064','E059','E059']},
  {room:'ROADBLOCK-HIGH-AFTER-ALLIANCE',quest:'Q031',event:'WE011',site:'L111',severity:7,alliance:true,roster:['E064','E059','E059']},
  {room:'ROADBLOCK-UNPRINTED',quest:'Q032',event:'WE011',site:'L113',severity:1,invalid:/No eligible Travel Encounter/},
  {room:'ROADBLOCK-HIDDEN',severity:1,faceDown:true,invalid:/Enter the revealed Deep Road, Mine, or Forge/},
 ];
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
 const weapon=equipment.find(card=>card.id==='EQ008');
 const basic=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-compact-roadblock-')),port=await freePort(),clients=[];
 let host;
 const read=async client=>(await client.canonical()).data.game;
 async function join(room,hero,rejoinToken3321){
  const client=await connect(port,room,hero);clients.push(client);
  await client.wait(client.send('JOIN',rejoinToken3321?{rejoinToken3321}:{}),packet=>packet.type==='ROOM_STATE');
  return client;
 }
 async function hit(actor,id,strike){
  const spend=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
  assert.equal(spend.type,'TURN_COMMAND_ACK',spend.data.reason);
  const game=await read(actor),target=roadblockWorld.find(game,id).en;
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',
   eventId:`compact-roadblock-paid-${strike}`};
  assert.equal(roadblockWorld.dragonsteelLongsword(game,'Aldric'),true);
  const incoming=Math.max(1,basic+weapon.attack+Number(game.inspired)-Math.max(0,target.armor-2));
  const beforeState=structuredClone(target.enemyState1074||{}),damage=roadblockWorld.damageEnemy(game,target,incoming,attack);
  assert.ok(damage.damage>0);
  const command=await actor.rpc('COMBAT_COMMAND',null,{sourceHash1074:roadblockWorld.C.source.sha256,
   changes:[{enemyId:id,hpDelta:-damage.damage,remove:damage.defeated===true}],
   enemyEvents1074:[{enemyId:id,incoming,afterDamage:damage.damage,beforeState,attack}]});
  assert.equal(command.type,'COMBAT_COMMAND_ACK',command.data.reason);
  return damage.defeated;
 }
 try{
  for(const row of scenarios)fs.writeFileSync(path.join(dir,row.room+'.json'),JSON.stringify({state:{game:roadblockGame(row),adventureStarted32723:true}}));
  host=await start(dir,port,{confirmListeningChild:true});
  for(const row of scenarios)await t.test(row.room,async sub=>{
   let actor=await join(row.room,'Aldric'),peer=await join(row.room,'Lyra');
   const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   const initial=await read(peer),site=initial.tiles['0,0'].id;
   const drawAt=(origin,source=row.firstVisit?'First Visit':'Travel')=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source,origin});
   if(row.invalid){
    assert.match((await drawAt({x:0,y:0})).data.reason,row.invalid);
    assert.match((await drawAt({x:1,y:0})).data.reason,/Enter the revealed Deep Road, Mine, or Forge/);
    assert.deepEqual((await read(peer)).encDeck,initial.encDeck);return;
   }
   const draw=await drawAt({x:0,y:0});assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const p=draw.data.result.pending;
   assert.equal(p.card.uid,'compact-roadblock-copy');assert.equal(p.severity,row.severity);
   const finish={id:row.room+'-resolve',encounterSerial33621:p.encounterSerial33621};
   assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...finish,encounterSerial33621:0})).data.reason,/current Compact Roadblock/);
   assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...finish,spawnedEnemies:[{id:'E057'}]})).data.reason,/printed opponents/);
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish)).type,'EXPLORATION_COMMAND_REJECTED');
   const spawn=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish);assert.equal(spawn.type,'EXPLORATION_COMMAND_ACK',spawn.data.reason);
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish)).data.duplicate,true);
   const opened=await read(peer),battle=roadblockBattle(opened),roster=opened.tiles['0,0'].enemies;
   assert.deepEqual(roster.map(row=>row.workbookId),row.roster);
   assert.deepEqual(roster.map(row=>row.hp),row.roster.map(id=>roadblockWorld.C.get(id).hp));
   assert.deepEqual(roster.map(unit=>unit.roomEnemyId3301),battle.enemyIds);
   assert.equal(battle.stage,'combat');assert.equal(battle.card.uid,'compact-roadblock-copy');
   assert.deepEqual(opened.encDiscard,[]);assert.equal(opened.gold,initial.gold);
   assert.match((await drawAt({x:0,y:0},'Travel')).data.reason,/Encounter Deck is empty/);
   if(row.firstVisit){assert.equal(p.firstVisitTileKey,'0,0');assert.equal(opened.tiles['0,0'].visited,true);}
   const reward={receipt:battle.id,id:row.room+'-claim',choice:row.reward||'gold',...(row.reward==='loot'?{recipient:'Lyra'}:{})};
   const pay=(client,request)=>client.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',request);
   assert.match((await pay(actor,reward)).data.reason,/No Encounter reward is ready/);
   if(!row.reward){sub.diagnostic(JSON.stringify({site,severity:row.severity,roster:row.roster,alliance:!!row.alliance}));return;}
   assert.equal(await hit(actor,battle.enemyIds[0],1),false);
   assert.equal(await hit(actor,battle.enemyIds[0],2),false);
   assert.equal(roadblockBattle(await read(peer)).stage,'combat');
   assert.equal(await hit(actor,battle.enemyIds[0],3),true);
   let ready=await read(peer);
   assert.equal(roadblockBattle(ready).stage,'ready');assert.equal(roadblockBattle(ready).card.uid,'compact-roadblock-copy');
   assert.deepEqual(ready.encDiscard,[]);assert.equal(ready.gold,initial.gold);
   const [offer]=regionalEncounterEffects.beastRewardOffers(ready,'Aldric');
   assert.deepEqual(offer.recipients,row.reward==='loot'?['Lyra']:[]);
   assert.equal(offer.loot,row.reward==='loot');assert.equal(offer.gold,30);
   assert.match((await pay(peer,reward)).data.reason,/No Encounter reward is ready/);
   const invalidRecipient={...reward,choice:'loot',recipient:'Aldric'};
   assert.match((await pay(actor,invalidRecipient)).data.reason,/available source-matched Crafting Material/);
   const file=path.join(dir,row.room+'.json');
   if(row.restart){
    fs.mkdirSync(file+'.tmp');
    try{
     assert.match((await pay(actor,reward)).data.reason,/Compact Roadblock reward could not be saved/);
     const after=await read(peer);assert.deepEqual(roadblockBattle(after),roadblockBattle(ready));
     assert.deepEqual(after.lootDeck,ready.lootDeck);assert.deepEqual(after.inventory,ready.inventory);
    }finally{fs.rmdirSync(file+'.tmp');}
    const [actorToken,peerToken]=await Promise.all([actor,peer].map(async client=>
     (await client.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token));
    actor.close();peer.close();await stop(host);
    host=await start(dir,port,{confirmListeningChild:true});
    actor=await join(row.room,'Aldric',actorToken);peer=await join(row.room,'Lyra',peerToken);
    ready=await read(actor);assert.equal(roadblockBattle(ready).stage,'ready');
    assert.equal(roadblockBattle(ready).card.uid,'compact-roadblock-copy');
   }
   const awarded=await pay(actor,reward);
   assert.equal(awarded.type,'MECHANICS_COMMAND_ACK',awarded.data.reason);
   assert.equal((await pay(actor,reward)).data.duplicate,true);
   assert.match((await pay(actor,{...reward,choice:row.reward==='gold'?'loot':'gold'})).data.reason,/different Encounter reward choice/);
   assert.match((await pay(actor,{...reward,id:row.room+'-claim-new'})).data.reason,/No Encounter reward is ready/);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   for(const complete of [await read(actor),await read(peer),saved]){
    assert.equal(roadblockBattle(complete).stage,'resolved');
    assert.deepEqual(complete.encDiscard.map(card=>card.uid),['compact-roadblock-copy']);
    assert.equal(complete.actions,ready.actions);assert.equal(complete.reputation,initial.reputation);
    assert.equal(complete.gold,initial.gold+(row.reward==='gold'?30:0));
    if(row.reward==='gold')assert.deepEqual(complete.lootDeck,ready.lootDeck);
    else{
     assert.deepEqual(roadblockBattle(complete).reward,{choice:'loot',gold:0,lootIds:['LT031'],recipient:'Lyra'});
     assert.equal(roadblockStock(complete,'LT031'),roadblockStock(ready,'LT031')-1);
     assert.deepEqual(complete.inventory.Lyra,[{kind:'loot',id:'LT031',key:'loot:LT031',qty:1}]);
     for(const item of ['LT001','LT041','LT117'])assert.equal(roadblockStock(complete,item),roadblockStock(ready,item));
    }
   }
   sub.diagnostic(JSON.stringify({site,severity:row.severity,roster:row.roster,reward:roadblockBattle(saved).reward}));
  });
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EN016 authenticated Outdoor draw, next Goblin roster, saved receipt, and immediate victory',async t=>{
 const world=require('../public/enemy-world-v1074.js'),patrol=require('../public/scout-patrol-1061.js');
 const catalog=regionalEncounterCards.catalog({campaign:{currentQuest:'Q003'}});
 const stock=(id,band)=>({...catalog.find(card=>card.id===id),fixedSeverity:band});
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-war-drums-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 for(const band of [2,3,5,7]){
  const game=fixture();
  game.tiles={'0,0':{...regionalEncounterSites.FOREST,revealed:true,visited:true,edges:{E:1},enemies:[]}};
  Object.assign(game.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
  game.actions=game.lyra.actions=3;
  game.gold=100;game.encDeck=[stock('EN016',band),stock(band===5?'EN001':'EN003',1)];game.encDiscard=[];game.activeEncounter320=null;
  fs.writeFileSync(path.join(dir,'DRUMS-'+band+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
 }
 child=await start(dir,port,{confirmListeningChild:true});
 for(const band of [2,3,5,7])await t.test('printed severity '+band,async()=>{
  const room='DRUMS-'+band,file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  async function join(role,token){
   const client=await connect(port,room,role);clients.push(client);
   const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
   await client.wait(at,packet=>packet.type==='ROOM_STATE');
   const credential=await client.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
   return {client,token:credential.data.token};
  }
  const owner=await join('Aldric'),peer=(await join('Lyra')).client;
  let actor=owner.client;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const draw=label=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'draw-'+label,source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  const resolve=(socket,id,serial)=>socket.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id,encounterSerial33621:serial,encounterChoices1070:{}});
  const opening=await draw('war-drums');
  assert.equal(opening.type,'EXPLORATION_COMMAND_ACK',opening.data.reason);
  const p=opening.data.result.pending;
  assert.equal(p.card.id,'EN016');assert.equal(p.severity,band);
  assert.equal((await resolve(peer,'foreign',p.encounterSerial33621)).type,'EXPLORATION_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{assert.match((await resolve(actor,'drums-resolve',p.encounterSerial33621)).data.reason,/could not be saved/);}
  finally{fs.rmdirSync(file+'.tmp');}
  assert.equal(patrol.warDrumsArmed(read()),false);assert.equal(read().tiles['0,0'].enemies.length,0);
  const result=await resolve(actor,'drums-resolve',p.encounterSerial33621);
  assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
  assert.equal((await resolve(actor,'drums-resolve',p.encounterSerial33621)).data.duplicate,true);
  assert.equal(read().gold,100);
  if(band===2){assert.deepEqual(read().encDiscard.map(card=>card.id),['EN016']);return;}
  if(band<7){
   assert.equal(patrol.warDrumsArmed(read()),true);assert.deepEqual(read().encDiscard,[]);
   const exited=once(actor.ws,'close');actor.close();await exited;
   actor=(await join('Aldric',owner.token)).client;
   assert.equal(patrol.warDrumsArmed((await actor.canonical()).data.game),true);
   if((await actor.canonical()).data.game.roomAuthority3300.turnHero!=='Aldric')
    assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const following=await draw('goblins');assert.equal(following.type,'EXPLORATION_COMMAND_ACK',following.data.reason);
   assert.equal(following.data.result.pending.card.id,band===3?'EN003':'EN001');
   const receipt=following.data.result.pending.encounterSerial33621;
   const next=await resolve(actor,band===3?'scouts-resolve':'roadblock-resolve',receipt);
   assert.equal(next.type,'EXPLORATION_COMMAND_ACK',next.data.reason);
   const saved=(await peer.canonical()).data.game,enemies=saved.tiles['0,0'].enemies;
   assert.deepEqual(enemies.map(world.enemyId),band===3?['E004']:['E001','E008']);
   assert.deepEqual(enemies.map(enemy=>world.buffs(saved,world.uid(saved,enemy),'movement')),band===3?[1]:[0,0]);
   assert.equal(patrol.warDrumsArmed(saved),false);
   assert.equal(saved.scoutPatrol1061.warDrums.card.id,'EN016');
   assert.equal(saved.scoutPatrol1061.warDrums.enemyIds.length,enemies.length);
   assert.deepEqual(saved.encDiscard.map(card=>card.id),[]);
   if(band===5){
    const [roadblock]=regionalEncounterEffects.goblinRoadblockBattles(saved);
    assert.deepEqual(roadblock.enemyIds,enemies.map(enemy=>enemy.roomEnemyId3301));
    assert.deepEqual(roadblock.eliteEnemyIds,[enemies[1].roomEnemyId3301]);
    assert.equal(roadblock.card.id,'EN001');
   }
   assert.equal(read().gold,100);
   return;
  }
  const enemies=read().tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(world.enemyId),['E008','E001','E001']);
  for(const [index,enemy] of enemies.entries()){
   const attack=await actor.rpc('COMBAT_COMMAND',null,{id:'drums-defeat-'+index,changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]});
   assert.equal(attack.type,'COMBAT_COMMAND_ACK',attack.data.reason);
   assert.equal(read().gold,index===2?120:100);
  }
  assert.deepEqual(read().encDiscard.map(card=>card.id),['EN016']);
 });
});

test('EN016 authenticated WE002 applies the War Drummer Leader Health once at actual immediate and reinforcement entry',{timeout:60000},async t=>{
 const world=require('../public/enemy-world-v1074.js'),patrol=require('../public/scout-patrol-1061.js');
 const coreEnemies=require('../server/encounter-core-enemies-v1070.js');
 const cases=[
  {name:'WE001 immediate control',event:'WE001',quest:'Q003',severity:7,hp:7},
  {name:'WE002 immediate Leader',event:'WE002',quest:'Q004',severity:7,hp:8},
  {name:'WE002 next Goblin Encounter Leader',event:'WE002',quest:'Q004',severity:5,hp:8},
 ];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-war-drums-leader-')),port=await freePort(),clients=[];
 let child;
 const ack=(packet,type)=>assert.equal(packet.type,`${type}_ACK`,packet.data.reason);
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 for(const [i,row] of cases.entries()){
  const room='DRUMS-LEADER-'+i,game=fixture(),catalog=regionalEncounterCards.catalog({campaign:{currentQuest:row.quest}});
  const stock=(id,severity,uid)=>({...catalog.find(card=>card.id===id),fixedSeverity:severity,uid});
  game.tiles={
   '0,0':{...regionalEncounterSites.FOREST,revealed:true,visited:true,edges:{E:1},enemies:[]},
   '1,0':{id:'L002',name:'Dense Woods',terrain:'Forest',revealed:true,visited:true,edges:{W:1},
    enemies:[{...structuredClone(coreEnemies.E008),hp:4,roomEnemyId3301:'prior-drummer'}]},
  };
  Object.assign(game.campaign,{currentQuest:row.quest,activeEvent:row.event,questStatus:{[row.quest]:'Available'}});
  Object.assign(game,{actions:3,gold:100,encDeck:[stock('EN016',row.severity,'war-drums-physical-copy'),
   stock('EN003',1,'next-goblin-physical-copy')],encDiscard:[],activeEncounter320:null});
  game.lyra.actions=3;
  fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
 }
 child=await start(dir,port,{confirmListeningChild:true});
 for(const [i,row] of cases.entries())await t.test(row.name,async()=>{
  const room='DRUMS-LEADER-'+i,file=path.join(dir,room+'.json');
  async function join(role,token){
   const socket=await connect(port,room,role);clients.push(socket);
   const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
   await socket.wait(at,packet=>packet.type==='ROOM_STATE');
   return {socket,token:(await socket.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token};
  }
  const actor=(await join('Aldric')).socket,peer=await join('Lyra');
  ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
  const disk=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  const draw=async(id,severity)=>{
   const packet=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
   ack(packet,'EXPLORATION_COMMAND');assert.equal(packet.data.result.pending.card.id,id);
   assert.equal(packet.data.result.pending.severity,severity);
   return {id:'drums-leader-'+id,encounterSerial33621:packet.data.result.pending.encounterSerial33621};
  };
  const first=await draw('EN016',row.severity);
  const resolve=(socket,command)=>socket.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal((await resolve(peer.socket,first)).type,'EXPLORATION_COMMAND_REJECTED');
  if(row.hp===8&&row.severity===7){
   fs.mkdirSync(file+'.tmp');
   try{assert.match((await resolve(actor,first)).data.reason,/could not be saved/);}
   finally{fs.rmdirSync(file+'.tmp');}
   assert.deepEqual(disk().tiles['0,0'].enemies,[]);
  }
  ack(await resolve(actor,first),'EXPLORATION_COMMAND');
  assert.equal((await resolve(actor,first)).data.duplicate,true);
  if(row.severity===5){
   assert.equal(patrol.warDrumsArmed(disk()),true);assert.deepEqual(disk().tiles['0,0'].enemies,[]);
   const next=await draw('EN003',1);
   ack(await resolve(actor,next),'EXPLORATION_COMMAND');
   assert.equal((await resolve(actor,next)).data.duplicate,true);
  }
  function verify(game){
   const created=game.tiles['0,0'].enemies;
   const [drummer]=created.filter(enemy=>world.enemyId(enemy)==='E008');
   assert.deepEqual([drummer.hp,drummer.max],[row.hp,row.hp]);
   assert.deepEqual(game.tiles['1,0'].enemies.map(enemy=>[enemy.roomEnemyId3301,enemy.hp,enemy.max]),[['prior-drummer',4,7]]);
   for(const enemy of created.filter(enemy=>world.enemyId(enemy)!=='E008')){
    const hp=world.C.get(world.enemyId(enemy)).hp;
    assert.deepEqual([enemy.hp,enemy.max],[hp,hp]);
   }
   const tracked=row.severity===7?game[patrol.field].entries[String(first.encounterSerial33621)]:game[patrol.field].warDrums;
   assert.ok(tracked.enemyIds.includes(drummer.roomEnemyId3301));
   assert.equal(tracked.card.uid,'war-drums-physical-copy');
   assert.deepEqual(game.encDiscard,[]);assert.equal(game.gold,100);
  }
  for(const game of [disk(),(await actor.canonical()).data.game,(await peer.socket.canonical()).data.game])verify(game);
  const closed=once(peer.socket.ws,'close');peer.socket.close();await closed;
  verify((await (await join('Lyra',peer.token)).socket.canonical()).data.game);
 });
});

test('EN089 authentic Coast and Sea Travel proves every reward and Trusted Beacon’s one-band improvement',async t=>{
 const removeFlood={'marker-Gale or Flood':'0,-1|c56Flood'};
 const removeGale={'marker-Gale or Flood':'0,0|c56Gale'};
 const scenarios=[
  {label:'Friendly 1–2 inspects a single Encounter at Q052 Breakwater',band:1,standing:2,coast:true,inspect:true},
  {label:'3–4 draws exactly one physical Hero card',band:3,draw:true},
  {label:'5–6 removes one Gale and retains the Flood',band:5,choices:removeGale,removed:'gale'},
  {label:'7+ removes one Flood and heals the chosen Hero',band:7,choices:{...removeFlood,'horizon-heal':'Lyra'},removed:'flood',heal:2},
  {label:'Trusted 1–2 draws instead of inspecting',band:1,standing:3,draw:true},
  {label:'Trusted 3–4 removes one marker instead of drawing',band:3,standing:3,choices:removeFlood,removed:'flood'},
  {label:'Trusted 5–6 removes a marker and recovers two through a saved choice',band:5,standing:3,rejoin:true,
   choices:{...removeGale,'horizon-heal':'Lyra'},removed:'gale',heal:2},
  {label:'Exalted 7+ still removes only one marker and grants only two Health',band:7,standing:5,
   choices:{...removeGale,'horizon-heal':'Lyra'},removed:'gale',heal:2},
  {label:'Drowned Cathedral Ruins do not qualify based only on a Sea connection',band:1,forbidden:true},
 ];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-clear-horizon-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 const rim={id:'L186',name:'Maelstrom Rim',terrain:'Sea',type:'Storm Sea',traits:['Storm Coast','Maelstrom'],edges:{N:1,E:1,S:1,W:0}};
 const channel={id:'L185',name:'Undertow Channel',terrain:'Sea',type:'Sea Channel',traits:['Storm Coast','Current'],edges:{N:1,E:0,S:1,W:1}};
 const coast={id:'L169',name:'Breakwater',terrain:'Coast',type:'Breakwater',traits:['Storm Coast','Breakwater'],edges:{N:1,E:0,S:1,W:1}};
 const ruined={id:'L183',name:'Drowned Cathedral',terrain:'Ruins',type:'Boss Ruin',traits:['Storm Coast','Cathedral'],can:['Ruins','Sea','Sacred'],edges:{N:1,E:0,S:1,W:1}};
 const held={id:'H001-001',uid:'horizon-kept',name:'Shield Bash'};
 const startCards=[{...held,uid:'horizon-opening-shield'},{id:'H001-002',uid:'horizon-opening-sword',name:'Longsword Strike'}];
 const nextCard={id:'H001-003',uid:'horizon-drawn',name:'Defensive Slash'};
 for(const [index,scenario] of scenarios.entries()){
  const g=fixture(),quest=scenario.coast?'Q052':scenario.forbidden?'Q053':'Q057';
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:quest==='Q057'?'WE019':'WE018',questStatus:{[quest]:'Available'},c5Doomtide:2,
   factionReputation3342:{beaconOrder:scenario.standing??0}});
  const site=scenario.coast?coast:scenario.forbidden?ruined:rim;
  g.tiles={'0,0':{...site,visited:true,revealed:true,c56Gale:true,enemies:[]}};
  if(quest==='Q057')g.tiles['0,-1']={...channel,visited:true,revealed:true,c56Flood:true,enemies:[]};
  const catalog=regionalEncounterCards.catalog(g),byId=id=>catalog.find(card=>card.id===id);
  g.actions=g.lyra.actions=3;g.hp=8;g.lyra.hp=5;g.gold=100;g.heroHand=[held];g.heroDeck=[...startCards,nextCard];g.heroDiscard=[];
  g.encDeck=[{...byId('EN089'),fixedSeverity:scenario.band},...(scenario.forbidden?[]:[byId('EN077'),byId('EN078')])];g.encDiscard=[];
  g.activeEncounter320=null;
  fs.writeFileSync(path.join(dir,`HORIZON-${index}.json`),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 }
 child=await start(dir,port,{confirmListeningChild:true});
 for(const [index,scenario] of scenarios.entries())await t.test(scenario.label,async()=>{
  const room=`HORIZON-${index}`,file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  async function join(role,token){
   const client=await connect(port,room,role);clients.push(client);
   const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
   await client.wait(at,packet=>packet.type==='ROOM_STATE');
   const credential=await client.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
   return {client,token:credential.data.token};
  }
  const owner=await join('Aldric'),peer=(await join('Lyra')).client;
  let actor=owner.client;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const readyHand=[held,...startCards];
  assert.deepEqual(read().heroHand,readyHand);assert.deepEqual(read().heroDeck,[nextCard]);
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'clear-horizon-draw',source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  if(scenario.forbidden){
   assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED',draw.data.reason);
   assert.match(draw.data.reason,/No eligible Travel Encounter/);
   assert.deepEqual(read().encDeck.map(card=>card.id),['EN089']);
   return;
  }
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN089');assert.equal(draw.data.result.pending.severity,scenario.band);
  const command={id:'clear-horizon-resolve',encounterSerial33621:draw.data.result.pending.encounterSerial33621,encounterChoices1070:scenario.choices||{}};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  if(scenario.rejoin){
   const closed=once(actor.ws,'close');actor.close();await closed;
   actor=(await join('Aldric',owner.token)).client;
   const restored=(await actor.canonical()).data;
   assert.equal(restored.explorationAuthority3305.pendingByHero.Aldric.card.id,'EN089');
   if(restored.game.roomAuthority3300.turnHero!=='Aldric')
    assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   fs.mkdirSync(file+'.tmp');
   try{assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.reason,/could not be saved/);}
   finally{fs.rmdirSync(file+'.tmp');}
   assert.equal(read().lyra.hp,5);assert.equal(read().tiles['0,0'].c56Gale,true);
  }
  const result=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
  if(scenario.inspect)assert.match(result.data.result.messages.join(' '),/^Top Encounter: Drowned Boarding Party$/);
  const saved=(await peer.canonical()).data.game;
  assert.equal(saved.gold,100);assert.equal(saved.actions,3);
  assert.equal(saved.tiles['0,0'].c56Gale===true,scenario.removed!=='gale');
  if(!scenario.coast)assert.equal(saved.tiles['0,-1'].c56Flood===true,scenario.removed!=='flood');
  assert.equal(saved.hp,8);assert.equal(saved.lyra.hp,5+(scenario.heal||0));
  assert.deepEqual(saved.heroDeck,scenario.draw?[]:[nextCard]);
  assert.deepEqual(saved.heroHand,scenario.draw?[...readyHand,nextCard]:readyHand);
  assert.deepEqual(saved.encDeck.map(card=>card.id),['EN077','EN078']);
  assert.deepEqual(saved.encDiscard.map(card=>card.id),['EN089']);
 });
});

test('EN074 authentic Spirit Lanterns draw proves all four boon branches and the allied recovery',async t=>{
 const scenarios=[
  {label:'Guarded to one Hero',band:1,choices:{'boon-hero':'Lyra'},statuses:[[],['Guarded']],heal:0},
  {label:'Inspired to one Hero and heal the other',band:3,allied:true,
   choices:{'boon-hero':'Aldric','spirit-lanterns-recovery':'Lyra'},statuses:[['Inspired'],[]],heal:1},
  {label:'two chosen Statuses and decline healing',band:5,allied:true,
   choices:{'boon-0':'Lyra','boon-1':'Aldric','boon-status-Lyra':'Inspired','boon-status-Aldric':'Guarded','spirit-lanterns-recovery':'none'},
   statuses:[['Guarded'],['Inspired']],heal:0},
  {label:'each living Hero gets one Status and the named ally recovers',band:7,allied:true,rejoin:true,
   choices:{'boon-status-Aldric':'Inspired','boon-status-Lyra':'Guarded','spirit-lanterns-recovery':'Lyra'},
   statuses:[['Inspired'],['Guarded']],heal:1},
  {label:'Q045 Heartseed Hollow draws the printed Grove Encounter',band:3,allied:true,grove:true,
   choices:{'boon-hero':'Lyra','spirit-lanterns-recovery':'Lyra'},statuses:[[],['Inspired']],heal:1},
  {label:'Ancient Canopy refuses a nonmatching Spirit or Grove draw',band:1,forbidden:true},
 ];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-spirit-lanterns-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 const site={id:'L151',name:'Spirit Grave',terrain:'Spirit',type:'Spirit Grave',traits:['Verdant Reach','Spirit Grave'],
  revealed:true,visited:true,enemies:[],edges:{N:1,E:1,S:1,W:0}};
 const grove={...site,id:'L153',name:'Heartseed Hollow',terrain:'Grove',type:'Grove',traits:['Verdant Reach','Heartseed']};
 const canopy={...site,id:'L150',name:'Ancient Canopy',terrain:'Ancient Forest',type:'Canopy',traits:['Verdant Reach','Ancient Forest']};
 for(const [index,scenario] of scenarios.entries()){
  const game=fixture(),quest=scenario.allied?'Q045':'Q043';
  Object.assign(game.campaign,{currentQuest:quest,activeEvent:'WE015',questStatus:{[quest]:'Available'},c4Blight:2});
  if(scenario.allied){
   game.campaign.questStatus.Q044='Completed';game.campaign.c4FreeSpiritsAllied=true;game.partyQuestItems=['LT176'];
  }
  const printed=regionalEncounterCards.catalog(game).find(card=>card.id==='EN074');
  const origin=scenario.forbidden?canopy:scenario.grove?grove:site;
  game.tiles={'0,0':origin,'1,0':{...canopy,edges:{W:1}}};
  game.lyra.x=1;game.lyra.hp=5;game.lyra.maxHp=8;game.lyra.actions=3;
  game.hp=8;game.maxHp=14;game.actions=3;game.gold=100;
  game.encDeck=[{...printed,fixedSeverity:scenario.band}];game.encDiscard=[];game.activeEncounter320=null;
  fs.writeFileSync(path.join(dir,`LANTERNS-${index}.json`),JSON.stringify({state:{game,adventureStarted32723:true}}));
 }
 child=await start(dir,port,{confirmListeningChild:true});
 for(const [index,scenario] of scenarios.entries())await t.test(scenario.label,async()=>{
  const room=`LANTERNS-${index}`,file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  async function join(role,token){
   const client=await connect(port,room,role);clients.push(client);
   const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
   await client.wait(at,packet=>packet.type==='ROOM_STATE');
   const credential=await client.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
   return {client,token:credential.data.token};
  }
  const owner=await join('Aldric'),peer=(await join('Lyra')).client;
  let actor=owner.client;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const drawn=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'spirit-lanterns-draw',source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  if(scenario.forbidden){
   assert.equal(drawn.type,'EXPLORATION_COMMAND_REJECTED',drawn.data.reason);
   assert.match(drawn.data.reason,/No eligible Travel Encounter/);
   assert.deepEqual(read().encDeck.map(card=>card.id),['EN074']);
   return;
  }
  assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
  const pending=drawn.data.result.pending;
  assert.equal(pending.card.id,'EN074');assert.equal(pending.severity,scenario.band);
  const command={id:'spirit-lanterns-resolve',encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:scenario.choices};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  if(scenario.rejoin){
   const closed=once(actor.ws,'close');actor.close();await closed;
   actor=(await join('Aldric',owner.token)).client;
   const saved=(await actor.canonical()).data;
   assert.equal(saved.explorationAuthority3305.pendingByHero.Aldric.card.id,'EN074');
   if(saved.game.roomAuthority3300.turnHero!=='Aldric')assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const invalid=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{
    ...command,id:'spirit-lanterns-foreign-target',encounterChoices1070:{...scenario.choices,'spirit-lanterns-recovery':'Seraphine'},
   });
   assert.match(invalid.data.reason,/Invalid or stale choice/);
   fs.mkdirSync(file+'.tmp');
   try{assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.reason,/could not be saved/);}
   finally{fs.rmdirSync(file+'.tmp');}
   assert.equal(read().lyra.hp,5);assert.deepEqual(read().conditions,[]);assert.deepEqual(read().encDiscard,[]);
  }
  const done=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
  const settled=(await peer.canonical()).data.game;
  if(scenario.grove)assert.equal(settled.tiles['0,0'].id,'L153');
  assert.deepEqual([settled.conditions,settled.lyra.conditions].map(zone=>zone.map(statusRules.name)),scenario.statuses);
  assert.equal(settled.lyra.hp,5+scenario.heal);assert.equal(settled.hp,8);
  assert.deepEqual(settled.encDiscard.map(card=>card.id),['EN074']);
  assert.equal(settled.gold,100);assert.equal(settled.actions,3);
 });
});

test('EN079 authenticated Freewake Sloop proves each reward, Hostile refusal, physical custody and terrain',async t=>{
 const scenarios=[
  {label:'Distrusted still gains the printed 15 Gold',band:1,standing:-2,gold:15},
  {label:'Coast 3–4 chooses 25 Gold',band:3,coast:true,choices:{freewake:'gold'},gold:25},
  {label:'3–4 inspection reveals exactly two while retaining their order',band:3,choices:{freewake:'inspect'},notice:/Drowned Boarding Party \/ Reef Stalkers/},
  {label:'5–6 removes only the chosen Flood marker',band:5,choices:{'freewake-flood':'marker','marker-Flood':'1,0|c56Flood'},removed:true},
  {label:'5–6 Gold choice leaves both Flood markers intact',band:5,choices:{'freewake-flood':'gold'},gold:30},
  {label:'5–6 without a Flood marker awards 30 Gold',band:5,dry:true,gold:30},
  {label:'7+ removes one Flood and cycles the owner’s physical Hero cards',band:7,choices:{'marker-Flood':'1,0|c56Flood','freewake-discard':'3:draw-first'},
   removed:true,cycle:true,rejoin:true},
  {label:'Hostile 7+ cannot remove a Flood marker or cycle cards',band:7,standing:-3,notice:/Hostile. No effect/},
  {label:'Ashenport’s Urban Storm Coast label does not qualify',band:1,forbidden:true},
 ];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-freewake-sloop-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 const dock={id:'L168',name:'Stormgate Docks',terrain:'Dock',type:'Dock',traits:['Storm Coast','Dock'],edges:{N:1,E:1,S:1,W:0},revealed:true,visited:true,enemies:[]};
 const beach={id:'L173',name:"Wreckers' Beach",terrain:'Coast',type:'Beach',traits:['Storm Coast','Wreck'],edges:{N:1,E:0,S:1,W:1},revealed:true,visited:true,enemies:[]};
 const city={...dock,id:'L162',name:'Ashenport',terrain:'Urban',type:'Campaign Hub',traits:['Storm Coast','Hub','Port City'],edges:{N:1,E:1,S:1,W:1}};
 const held={id:'H001-001',uid:'held-shield',name:'Shield Bash'};
 const startCards=[{...held,uid:'turn-shield'},{id:'H001-002',uid:'turn-sword',name:'Longsword Strike'}];
 const stock=[{id:'H001-002',uid:'draw-first',name:'Longsword Strike'},{id:'H001-003',uid:'draw-second',name:'Defensive Slash'}];
 for(const [index,scenario] of scenarios.entries()){
  const g=fixture();
  Object.assign(g.campaign,{currentQuest:'Q050',activeEvent:'WE017',questStatus:{Q050:'Available'},c5Doomtide:2,
   factionReputation3342:{freewake:scenario.standing??0}});
  g.tiles=scenario.coast?{'0,0':{...beach},'-1,0':{...dock}}:{'0,0':{...(scenario.forbidden?city:dock)},'1,0':{...beach}};
  if(!scenario.dry)for(const site of Object.values(g.tiles))site.c56Flood=true;
  const catalog=regionalEncounterCards.catalog(g),byId=id=>catalog.find(card=>card.id===id);
  g.actions=g.lyra.actions=3;g.gold=100;g.heroHand=[held];g.heroDeck=[...startCards,...stock];g.heroDiscard=[];
  g.encDeck=[{...byId('EN079'),fixedSeverity:scenario.band},...(scenario.forbidden?[]:[byId('EN077'),byId('EN078')])];g.encDiscard=[];
  g.activeEncounter320=null;
  fs.writeFileSync(path.join(dir,`SLOOP-${index}.json`),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 }
 child=await start(dir,port,{confirmListeningChild:true});
 for(const [index,scenario] of scenarios.entries())await t.test(scenario.label,async()=>{
  const room=`SLOOP-${index}`,file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  async function join(role,token){
   const client=await connect(port,room,role);clients.push(client);
   const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
   await client.wait(at,packet=>packet.type==='ROOM_STATE');
   const credential=await client.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
   return {client,token:credential.data.token};
  }
  const owner=await join('Aldric'),peer=(await join('Lyra')).client;
  let actor=owner.client;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const readyHand=[held,...startCards];
  assert.deepEqual(read().heroHand,readyHand);assert.deepEqual(read().heroDeck,stock);
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'freewake-draw',source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  if(scenario.forbidden){
   assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED',draw.data.reason);
   assert.match(draw.data.reason,/No eligible Travel Encounter/);
   assert.deepEqual(read().encDeck.map(card=>card.id),['EN079']);
   assert.equal(read().gold,100);
   return;
  }
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.id,'EN079');assert.equal(draw.data.result.pending.severity,scenario.band);
  const command={id:'freewake-resolve',encounterSerial33621:draw.data.result.pending.encounterSerial33621,encounterChoices1070:scenario.choices||{}};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  if(scenario.rejoin){
   const closed=once(actor.ws,'close');actor.close();await closed;
   actor=(await join('Aldric',owner.token)).client;
   const restored=(await actor.canonical()).data;
   assert.equal(restored.explorationAuthority3305.pendingByHero.Aldric.card.id,'EN079');
   if(restored.game.roomAuthority3300.turnHero!=='Aldric')
    assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   fs.mkdirSync(file+'.tmp');
   try{assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.reason,/could not be saved/);}
   finally{fs.rmdirSync(file+'.tmp');}
   assert.deepEqual(read().heroHand,readyHand);assert.equal(read().tiles['1,0'].c56Flood,true);
  }
  const result=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
  if(scenario.notice)assert.match(result.data.result.messages.join(' '),scenario.notice);
  const saved=(await peer.canonical()).data.game;
  assert.equal(saved.gold,100+(scenario.gold||0));assert.equal(saved.actions,3);
  assert.equal(saved.tiles['0,0'].c56Flood===true,!scenario.dry);
  assert.equal(saved.tiles[scenario.coast?'-1,0':'1,0'].c56Flood===true,!scenario.dry&&!scenario.removed);
  assert.deepEqual(saved.heroDeck,scenario.cycle?[]:stock);
  assert.deepEqual(saved.heroHand,scenario.cycle?[...readyHand,stock[1]]:readyHand);
  assert.deepEqual(saved.heroDiscard,scenario.cycle?[stock[0]]:[]);
  assert.deepEqual(saved.encDeck.map(card=>card.id),['EN077','EN078']);
  assert.deepEqual(saved.encDiscard.map(card=>card.id),['EN079']);
  assert.equal(saved.tiles['0,0'].enemies.length,0);
 });
});

test('EN096 authenticated Oasis Echo preserves exact targets, Critical Sunfall, custody and recovery on reconnect',async t=>{
 const scenarios=[
  {label:'1–2 lets the drawer heal a remote Hero',band:1,choices:{oasis:'Lyra'},heal:[0,2]},
  {label:'3–4 heals two distinct Heroes with the Critical Sunfall reduction',band:3,sunfall:6,choices:{'oasis-0':'Lyra'},heal:[1,1]},
  {label:'5–6 cleanses only the co-located Hero and leaves Health unchanged',band:5,choices:{'oasis-cleanse-Aldric':'Bleeding'},cleanse:[true,false]},
  {label:'7+ cleanses and heals both separated Heroes, with persisted choice and retry',band:7,sunfall:7,
   choices:{'oasis-cleanse-Aldric':'Bleeding'},cleanse:[true,true],heal:[1,1],rejoin:true},
  {label:'Q065 completed restores the two-point recovery at Sunfall 6 on a later eligible route',band:1,sunfall:6,
   restored:true,priorEclipse:true,choices:{oasis:'Lyra'},heal:[0,2]},
  {label:'Q065 restoration does not waive separate WE023 first recovery pressure',band:1,sunfall:6,
   restored:true,choices:{oasis:'Lyra'},heal:[0,1],eclipse:true},
  {label:'ordinary Desert cannot take the physical Oasis/Spirit card',band:1,forbidden:true},
  {label:'an older saved physical card held before the terrain filter still settles',band:1,legacy:true,choices:{oasis:'Lyra'},heal:[0,2]},
  {label:'a remote Hero cannot claim an unoccupied eligible draw origin',band:3,offsite:true},
 ];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-oasis-echo-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 const moonwell={id:'L218',name:'Moonwell Ruins',terrain:'Ruins',type:'Spirit Ruin',traits:['Sunscar','Moonwell'],keywords:['Spirit','Cool'],edges:{N:1,E:1,S:1,W:0},revealed:true,visited:true,enemies:[]};
 const oasis={...moonwell,id:'L220',name:'Ashen Oasis',terrain:'Grove',type:'Oasis',traits:['Sunscar','Oasis'],keywords:['Spirit','Healing'],edges:{N:1,E:1,S:1,W:0}};
 const observatory={...moonwell,id:'L221',name:'Solar Observatory',terrain:'Ruins',type:'Observatory',traits:['Sunscar','Observatory'],keywords:['Solar','Arcane'],edges:{N:1,E:0,S:1,W:1}};
 const temple={...moonwell,id:'L204',name:'First Dawn Temple',terrain:'Sacred',type:'Temple',traits:['Sunspire','First Dawn'],keywords:['Sacred','Solar'],edges:{N:1,E:0,S:1,W:1}};
 const road={...moonwell,id:'L208',name:'Scorched Road',terrain:'Desert',type:'Road',traits:['Sunscar','Road'],keywords:['Desert','Road','Ruins']};
 for(const [index,scenario] of scenarios.entries()){
  const g=fixture();
  const onRoad=scenario.forbidden||scenario.legacy,quest=onRoad?'Q063':scenario.restored?'Q068':'Q065';
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:onRoad?'WE021':scenario.restored?'WE023':'WE022',
   questStatus:{[quest]:'Available',...(scenario.restored?{Q065:'Completed'}:{})},c6Sunfall:scenario.sunfall??2});
  if(scenario.restored){g.campaign.c6OasisCovenant=true;g.partyQuestItems=['LT187'];}
  if(scenario.priorEclipse)g.campaign.parity3360={round:{'sunHeal:1:Lyra':true}};
  g.tiles=onRoad?{'0,0':road}:scenario.offsite?{'0,0':observatory,'1,0':oasis}:
   {'0,0':scenario.restored?moonwell:oasis,'1,0':scenario.restored?temple:{...moonwell,edges:{N:1,E:0,S:1,W:1}}};
  g.hp=8;g.lyra.hp=4;g.lyra.x=1;g.actions=g.lyra.actions=3;
  g.conditions=['Bleeding','Weakened','Guarded'];g.lyra.conditions=['Poisoned','Inspired'];
  const card={...regionalEncounterCards.catalog(g).find(row=>row.id==='EN096'),fixedSeverity:scenario.band};
  g.encDeck=scenario.legacy?[]:[card];g.encDiscard=[];g.activeEncounter320=null;
  const state={game:g,adventureStarted32723:true};
  if(scenario.legacy){
   g.lyra.x=0;g.mechanics33621={heroes:{},encounterSerial:1};
   state.explorationAuthority3305={version:'3.30.7',seq:1,pendingByHero:{Aldric:{kind:'encounter',hero:'Aldric',
    encounterSerial33621:1,round:1,card,source:'Travel',origin:{x:0,y:0,hero:'Aldric'},severity:1,severityMode:'fixed'}}};
  }
  fs.writeFileSync(path.join(dir,`OASIS-${index}.json`),JSON.stringify({state}));
 }
 child=await start(dir,port,{confirmListeningChild:true});
 for(const [index,scenario] of scenarios.entries())await t.test(scenario.label,async()=>{
  const room=`OASIS-${index}`,file=path.join(dir,room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  async function join(role,token){
   const client=await connect(port,room,role);clients.push(client);
   const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
   await client.wait(at,packet=>packet.type==='ROOM_STATE');
   const credential=await client.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
   return {client,token:credential.data.token};
  }
  const owner=await join('Aldric'),peer=(await join('Lyra')).client;
  let actor=owner.client;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const before=read().game;
  const draw=scenario.legacy?null:await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'oasis-draw',source:'Travel',origin:{x:scenario.offsite?1:0,y:0,hero:'Aldric'}});
  if(scenario.forbidden||scenario.offsite){
   assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED',draw.data.reason);
   assert.match(draw.data.reason,scenario.forbidden?/No eligible Travel Encounter/:/Enter the revealed Oasis or Spirit/);
   assert.deepEqual(read().game,before);
   return;
  }
  if(draw)assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw?.data.result.pending||(await actor.canonical()).data.explorationAuthority3305.pendingByHero.Aldric;
  assert.equal(pending.card.id,'EN096');assert.equal(pending.severity,scenario.band);
  const command={id:'oasis-resolve',encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:scenario.choices||{}};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  if(scenario.rejoin){
   const closed=once(actor.ws,'close');actor.close();await closed;
   actor=(await join('Aldric',owner.token)).client;
   const restored=(await actor.canonical()).data;
   assert.equal(restored.explorationAuthority3305.pendingByHero.Aldric.card.id,'EN096');
   if(restored.game.roomAuthority3300.turnHero!=='Aldric')assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const unresolved=read().game;
   fs.mkdirSync(file+'.tmp');
   try{assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.reason,/could not be saved/);}
   finally{fs.rmdirSync(file+'.tmp');}
   assert.deepEqual(read().game,unresolved);
  }
  const settled=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
  if(scenario.eclipse)assert.match(settled.data.result.messages.join(' '),/Eclipse Pressure reduces/);
  const saved=(await peer.canonical()).data.game;
  const [localHeal,remoteHeal]=scenario.heal||[0,0],[localCleanse,remoteCleanse]=scenario.cleanse||[false,false];
  assert.equal(saved.hp,before.hp+localHeal);assert.equal(saved.lyra.hp,before.lyra.hp+remoteHeal);
  assert.deepEqual(saved.conditions,localCleanse?['Weakened','Guarded']:before.conditions);
  assert.deepEqual(saved.lyra.conditions,remoteCleanse?['Inspired']:before.lyra.conditions);
  assert.equal(saved.actions,before.actions);assert.equal(saved.gold,before.gold);
  assert.deepEqual(saved.encDeck,[]);assert.deepEqual(saved.encDiscard.map(card=>card.id),['EN096']);
  assert.deepEqual(read().game.encDiscard,saved.encDiscard);
 });
});

test('EN030 authenticated Quiet Road verifies all health, Rest, chosen Status and later rolled Severity',async t=>{
 const cases=[
  {name:'1–2 recovers one Health per living Hero',severity:1,hp:[8,4]},
  {name:'3–4 offers ordinary zero-Action Rest and saves its real healing, draw and ration spend',severity:3,
   rest:true,answers:{rest:'Lyra'},hp:[7,8],rejoin:true},
  {name:'3–4 can decline without healing, treating or spending rations',severity:4,answers:{rest:'decline'},hp:[7,3]},
  {name:'5–6 recovers one for everyone and removes only the selected Condition',severity:5,
   answers:{'cleanse-hero':'Lyra',cleanse:'Poisoned'},hp:[8,4],cleanse:true},
  {name:'7+ recovers two and preserves its +1 through a fixed draw until the next rolled Travel',severity:7,hp:[9,5],later:true},
  {name:'WE001 adds its own one to the ordinary rolled draw',rolled:true,modifier:1},
  {name:'WE002 adds no roll increase or Goblin when there are no Enemies to replace',rolled:true,quest:'Q004',event:'WE002',modifier:0},
  {name:'The WE003 missed-path penalty still adds its printed one to the Quiet Road roll',rolled:true,quest:'Q007',event:'WE003',modifier:1},
  {name:'WE004 still suppresses the ordinary Travel draw and keeps the card',severity:7,suppressed:true,quest:'Q010',event:'WE004'},
 ];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-quiet-road-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 const forest={...regionalEncounterSites.FOREST,visited:true,revealed:true,edges:{N:1},enemies:[]};
 const deeper={id:'L002',name:'Dense Woods',terrain:'Forest',traits:['Outdoor','Forest'],visited:true,revealed:true,edges:{S:1},enemies:[]};
 const caravan={id:'L047',name:'Merchant Caravan',terrain:'Road',traits:['Outdoor','Road'],visited:true,revealed:true,edges:{N:1},enemies:[]};
 const regroupedCard={id:'H002-001',uid:'quiet-road-regrouped-card',name:'Quick Stab'};
 const ration={key:'loot:LT012',kind:'loot',id:'LT012',qty:1};
 for(const [index,spec] of cases.entries()){
  const g=fixture(),quest=spec.quest||'Q003',event=spec.event||'WE001';
  Object.assign(g.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
  if(event==='WE003')g.worldEventAuthority33627={settlements:{[g.campaign.instanceId32537+'|WE002']:{event:'WE002',required:false}}};
  g.tiles={'0,0':event==='WE003'?caravan:forest,'0,-1':deeper};
  g.activeEncounter320=null;g.gold=37;g.hp=7;g.lyra.hp=3;g.lyra.y=-1;
  g.conditions=['Weakened'];g.lyra.conditions=['Regrouped','Poisoned','Shaken'];
  g.lyraDeck=[regroupedCard];g.inventory.Lyra=[ration];g.actions=3;g.lyra.actions=0;
  const cards=regionalEncounterCards.catalog(g),byId=id=>cards.find(card=>card.id===id);
  g.encDeck=[{...byId('EN030'),...(spec.rolled?{}:{fixedSeverity:spec.severity})}];
  if(spec.later)g.encDeck.push({...byId('EN028'),fixedSeverity:1},byId('EN020'));
  g.encDiscard=[];
  fs.writeFileSync(path.join(dir,`QUIET-${index}.json`),JSON.stringify({state:{game:g,adventureStarted32723:true}}));
 }
 child=await start(dir,port,{confirmListeningChild:true});
 for(const [index,spec] of cases.entries())await t.test(spec.name,async()=>{
  const room=`QUIET-${index}`,file=path.join(dir,room+'.json'),saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  async function join(role,token){
   const client=await connect(port,room,role);clients.push(client);
   const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
   await client.wait(at,message=>message.type==='ROOM_STATE');
   return {client,token:(await client.wait(at,message=>message.type==='REJOIN_CREDENTIAL')).data.token};
  }
  const owner=await join('Aldric'),peer=(await join('Lyra')).client;
  let actor=owner.client;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const before=saved().game;
  async function draw(id){return actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id,source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});}
  const first=await draw('quiet-road-draw');
  assert.equal(first.type,'EXPLORATION_COMMAND_ACK',first.data.reason);
  if(spec.suppressed){
   assert.equal(first.data.result.skipped,true);assert.deepEqual(saved().game,before);return;
  }
  const pending=first.data.result.pending;
  assert.equal(pending.card.id,'EN030');
  if(spec.rolled){
   assert.equal(pending.severityMode,'rolled');assert.equal(pending.worldModifier,spec.modifier);
   assert.equal(pending.severity,pending.baseRoll+spec.modifier);
   assert.deepEqual(saved().game.tiles['0,0'].enemies,[]);return;
  }
  assert.equal(pending.severity,spec.severity);
  const resolve={id:'quiet-road-resolve',encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:spec.answers||{}};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).type,'EXPLORATION_COMMAND_REJECTED');
  if(spec.rejoin){
   const closed=once(actor.ws,'close');actor.close();await closed;
   actor=(await join('Aldric',owner.token)).client;
   const snapshot=(await actor.canonical()).data;
   assert.equal(snapshot.explorationAuthority3305.pendingByHero.Aldric.card.id,'EN030');
   if(snapshot.game.roomAuthority3300.turnHero!=='Aldric')assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
   const held=saved();fs.mkdirSync(file+'.tmp');
   try{assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.reason,/could not be saved/);}
   finally{fs.rmdirSync(file+'.tmp');}
   assert.deepEqual(saved(),held);
  }
  const accepted=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
  assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
  const game=(await peer.canonical()).data.game;
  assert.deepEqual([game.hp,game.lyra.hp],spec.hp);assert.deepEqual([game.actions,game.lyra.actions],[before.actions,before.lyra.actions]);
  assert.deepEqual(game.conditions,before.conditions);
  assert.deepEqual(game.lyra.conditions,spec.rest?['Poisoned']:spec.cleanse?['Regrouped','Shaken']:before.lyra.conditions);
  assert.deepEqual(game.lyraHand,spec.rest?[regroupedCard]:before.lyraHand);
  assert.deepEqual(game.inventory.Lyra,spec.rest?[]:[ration]);
  assert.deepEqual(game.lootDiscard,spec.rest?['LT012']:before.lootDiscard);
  assert.deepEqual(game.encDiscard.map(card=>card.id),['EN030']);
  if(spec.rest)assert.equal(game.mechanics33621.heroes.Lyra.restTurn,'1:1');
  if(spec.later){
   assert.equal(game.searchNextEncounterMod,1);
   const fixed=await draw('quiet-road-fixed');assert.equal(fixed.type,'EXPLORATION_COMMAND_ACK',fixed.data.reason);
   const fixedCard=fixed.data.result.pending;
   assert.equal(fixedCard.card.id,'EN028');assert.equal(fixedCard.severity,1);
   assert.equal(saved().game.searchNextEncounterMod,1);
   const settled=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id:'quiet-road-fixed-resolve',encounterSerial33621:fixedCard.encounterSerial33621,encounterChoices1070:{}});
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
   const increase=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'quiet-road-rolled',source:'Travel',worldModifier:1,origin:{x:0,y:0,hero:'Aldric'}});
   assert.equal(increase.type,'EXPLORATION_COMMAND_ACK',increase.data.reason);
   assert.equal(increase.data.result.pending.card.id,'EN020');
   assert.equal(increase.data.result.pending.severity,increase.data.result.pending.baseRoll+2);
   assert.equal(saved().game.searchNextEncounterMod,0);
  }
 });
});

test('EN027 authentic saved WE004 Wagon Wreck grants once, closes and preserves previously drawn children',async t=>{
 const scenarios=[
  {name:'held parent saves the recipient’s one physical Equipment and then permits Pass',source:'Travel',rejoin:true},
  {name:'held Missing Patrol parent closes without its separate 25 Gold',source:'Search Card',search:true},
  {name:'held Abandoned Mine First Visit closes without paying its separate Miner’s Cache',source:'First Visit',cache:true},
  {name:'empty Equipment stock closes without manufacturing a physical copy',source:'Travel',empty:true},
  {name:'all saved follow-up source labels suppress a new unnamed draw',aliases:true},
  {name:'an older already-drawn Quiet Road still resolves the valid paid chain',child:true},
  {name:'an older already-drawn Wolf Rider Sweep still spawns and finishes its bound fight',child:true,combat:true},
 ];
 const travel=require('../public/search-travel-gold-1061.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-wagon-we004-recovery-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 for(const [index,spec] of scenarios.entries()){
  const g=fixture();
  Object.assign(g.campaign,{currentQuest:'Q010',activeEvent:'WE004',questStatus:{Q010:'Available'}});
  const mine={id:'L018',name:'Abandoned Mine',terrain:'Mine',traits:['Mine','Underground'],enc:true};
  const pass={id:'L009',name:'Rocky Pass',terrain:'Hills',traits:['Outdoor','Rocky']};
  g.tiles={'0,0':{...(spec.cache?mine:spec.combat?pass:regionalEncounterSites.FOREST),visited:!spec.cache,revealed:true,revealResolved:true,enemies:[]}};
  g.activeEncounter320=null;g.equipmentDecks={Common:spec.empty?[]:['EQ001']};g.gold=37;g.actions=3;
  const cards=regionalEncounterCards.catalog(g),wreck=cards.find(card=>card.id==='EN027'),quiet=cards.find(card=>card.id==='EN030');
  const origin={x:0,y:0,hero:'Aldric'};
  const parent={kind:'encounter',hero:'Aldric',round:1,card:wreck,source:spec.source||'Travel',origin,encounterSerial33621:1,
   severity:7,severityMode:'fixed',fixedSeverity:7,text:wreck.d,...(spec.cache?{firstVisitTileKey:'0,0'}:{})};
  if(spec.search)assert.equal(travel.link(g,parent,'SD090'),true);
  const childCard=spec.combat?cards.find(card=>card.id==='EN023'):quiet;
  const next=spec.child?{...parent,card:childCard,source:'Supply Wagon Wreck Follow-up',encounterSerial33621:2,severity:3,fixedSeverity:3,text:childCard.b}:parent;
  g.encDiscard=[];g.encDeck=spec.child?[]:[quiet];g.mechanics33621={heroes:{},encounterSerial:next.encounterSerial33621};
  if(spec.child){
   g.encDiscard=[wreck];g.equipmentDecks.Common=[];
   g.inventory.Aldric=[{kind:'equipment',id:'EQ001',key:'equipment:EQ001',qty:1}];
   // Rebuild the historical paid transaction under an event where the child was legal.
   g.campaign.activeEvent='WE001';
   assert.equal(travel.bind(g,parent,[],{standaloneWagon:true}).registered,true);
   assert.equal(travel.continueWith(g,1,next),true);
   g.campaign.activeEvent='WE004';
  }
  fs.writeFileSync(path.join(dir,`WAGON-WE004-${index}.json`),JSON.stringify({state:{game:g,adventureStarted32723:true,
   explorationAuthority3305:{version:'3.30.7',seq:1,pendingByHero:spec.aliases?{}:{Aldric:next}}}}));
 }
 child=await start(dir,port,{confirmListeningChild:true});
 for(const [index,spec] of scenarios.entries())await t.test(spec.name,async()=>{
  const room=`WAGON-WE004-${index}`,file=path.join(dir,room+'.json'),saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  async function join(role,token){
   const client=await connect(port,room,role);clients.push(client);
   const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
   await client.wait(at,message=>message.type==='ROOM_STATE');
   return {client,token:(await client.wait(at,message=>message.type==='REJOIN_CREDENTIAL')).data.token};
  }
  const owner=await join('Aldric'),peer=(await join('Lyra')).client;
  let actor=owner.client;
  assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  if(spec.rejoin){
   const closed=once(actor.ws,'close');actor.close();await closed;
   actor=(await join('Aldric',owner.token)).client;
   const snapshot=(await actor.canonical()).data;
   assert.equal(snapshot.explorationAuthority3305.pendingByHero.Aldric.card.id,'EN027');
   if(snapshot.game.roomAuthority3300.turnHero!=='Aldric')assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  }
  const view=state=>{const game=state.game;return {pending:state.explorationAuthority3305.pendingByHero.Aldric?.card?.id??null,
   deck:game.encDeck.map(card=>card.id),discard:game.encDiscard.map(card=>card.id),stock:game.equipmentDecks.Common,
   equip:[game.inventory.Aldric,game.inventory.Lyra],loot:game.lootDeck,gold:game.gold,actions:game.actions,
   reward:game.searchTravelGold1061??null,cache:game.firstVisitCaches1061?.entries?.L018??null};};
  const before=view(saved());
  if(spec.aliases){
   for(const source of ['Supply Wagon Wreck Follow-up','Search Card Follow-up','First Visit Follow-up','First Visit follow-up']){
    const result=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source,origin:{x:0,y:0,hero:'Aldric'},fixedSeverity:3});
    assert.equal(result.type,'EXPLORATION_COMMAND_REJECTED',JSON.stringify(result.data.result?.pending));
    assert.match(result.data.reason,/Goblin King prevents a new Supply Wagon Wreck/);
   }
   assert.deepEqual(view(saved()),before);
   return;
  }
  const cmd={id:'legacy-wagon-resolution',encounterSerial33621:spec.child?2:1,
   encounterChoices1070:spec.combat||spec.empty?{}:spec.child?{rest:'decline'}:{'wreck-equipment-hero':'Lyra'}};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd)).type,'EXPLORATION_COMMAND_REJECTED');
  if(spec.rejoin){
   assert.equal((await actor.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_REJECTED');
   fs.mkdirSync(file+'.tmp');
   try{assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd)).data.reason,/could not be saved/);}
   finally{fs.rmdirSync(file+'.tmp');}
   assert.deepEqual(view(saved()),before);assert.deepEqual(view((await actor.canonical()).data),before);
  }
  const result=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd);
  assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd)).data.duplicate,true);
  if(!spec.child)assert.equal(result.data.result.wagonFollowUpSuppressed1061,true);
  const after=view(saved());
  assert.deepEqual(view((await peer.canonical()).data),after);
  if(spec.combat){
   assert.equal(after.pending,null);assert.deepEqual(after.equip,before.equip);assert.equal(after.gold,37);
   assert.equal(after.reward.entries['1'].status,'combat');assert.ok(!after.discard.includes('EN027'));
   const rider=saved().game.tiles['0,0'].enemies.find(enemy=>enemy.workbookId==='E013');
   assert.ok(rider?.roomEnemyId3301);
   const attack=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true});
   assert.equal(attack.type,'TURN_COMMAND_ACK',attack.data.reason);
   const defeat=await actor.rpc('COMBAT_COMMAND',null,{changes:[{enemyId:rider.roomEnemyId3301,hpDelta:-rider.hp,remove:true}]});
   assert.equal(defeat.type,'COMBAT_COMMAND_ACK',defeat.data.reason);
   const finished=view(saved());
   assert.equal(finished.gold,67);assert.equal(finished.reward.entries['1'].status,'awarded');
   assert.deepEqual(finished.equip,before.equip);assert.deepEqual(finished.discard.sort(),['EN023','EN027']);
   assert.deepEqual(view((await peer.canonical()).data).discard.sort(),finished.discard);
   return;
  }
  if(spec.child){
   assert.deepEqual({...after,reward:null},{...before,reward:null,pending:null,discard:['EN030','EN027']});
   assert.equal(after.reward.entries['1'].status,'awarded');
   return;
  }
  assert.deepEqual(after,{...before,pending:null,stock:[],discard:['EN027'],equip:[[],spec.empty?[]:
   [{kind:'equipment',id:'EQ001',key:'equipment:EQ001',qty:1}]]});
  if(spec.cache)assert.equal(saved().game.tiles['0,0'].visited,true);
  if(spec.rejoin)assert.equal((await actor.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
 });
});

const sewerRoomBands=[
 {severity:1,roster:['E039'],loot:true},
 {severity:4,roster:['E039','E039']},
 {severity:6,roster:['E039','E039','E035']},
 {severity:7,roster:['E039','E039','E039','E036'],phase:true},
 {rolled:true},{blocked:true},
];
for(const fixtureCase of sewerRoomBands)test(`EN036 room ${fixtureCase.severity?`Severity ${fixtureCase.severity}`:fixtureCase.rolled?'WE007 rolled +1':'rejects ineligible terrain'} settles the authored Sewer Stalker route`,async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en036-')),port=await freePort();
 const name='EN036-'+(fixtureCase.severity||(fixtureCase.rolled?'ROLLED':'BLOCKED')),game=fixture();
 const locations=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/campaign2-3330.js'),'utf8').match(/^const C2_LOCATIONS=(.*);$/m)[1]);
 const location=id=>({...locations.find(tile=>tile.id===id),enemies:[],visited:true,revealed:true,revealResolved:true});
 Object.assign(game.campaign,{currentQuest:'Q019',activeEvent:'WE007',questStatus:{Q019:'Available'},instanceId32537:name});
 const card=regionalEncounterCards.catalog(game).find(card=>card.id==='EN036'),uid=name+'-physical';
 const here=location(fixtureCase.blocked?'L072':'L076');
 Object.assign(game,{actions:3,activeEncounter320:null,tiles:{'0,0':here,'2,0':location('L072')},
  encDeck:[{...card,uid,...(fixtureCase.severity?{fixedSeverity:fixtureCase.severity}:{})}],encDiscard:[]});
 game.lyra.x=2;
 if(fixtureCase.loot){
  game.equipped.Aldric.Weapon='EQ008';game.inspired=true;
  game.inventory.Aldric.push({kind:'equipment',id:'EQ008',key:'equipment:EQ008',qty:1});
 }
 if(fixtureCase.phase){game.conditions=['Hidden'];game.lyra.conditions=['Hidden'];}
 const file=path.join(dir,name+'.json'),sockets=[];
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const server=await start(dir,port,{confirmListeningChild:true});
 t.after(async()=>{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});});
 const join=async(hero,token)=>{
  const c=await connect(port,name,hero);sockets.push(c);
  await c.wait(c.send('JOIN',token?{rejoinToken3321:token}:{}),reply=>reply.type==='ROOM_STATE');return c;
 };
 const actor=await join('Aldric'),peer=await join('Lyra');
 const read=async (client=peer)=>(await client.canonical()).data.game;
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const drawn=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
 if(fixtureCase.blocked){
  assert.equal(drawn.type,'EXPLORATION_COMMAND_REJECTED');
  assert.deepEqual((await read()).encDeck.map(card=>card.uid),[uid]);
  return;
 }
 assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
 const pending=drawn.data.result.pending;
 assert.equal(pending.card.uid,uid);
 if(fixtureCase.rolled){
  assert.equal(pending.worldModifier,1);
  assert.equal(pending.severity,pending.baseRoll+1);
  return;
 }
 assert.equal(pending.severity,fixtureCase.severity);
 assert.equal(pending.worldModifier,0);
 const resolve={id:name+'-resolve',encounterSerial33621:pending.encounterSerial33621};
 const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
 assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
 assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
 const W=require('../public/enemy-world-v1074.js'),opened=await read(),record=g=>Object.values(g.printedHazardCombat1070)[0];
 assert.deepEqual(opened.tiles['0,0'].enemies.map(W.enemyId),fixtureCase.roster);
 assert.equal(record(opened).card.uid,uid);assert.deepEqual(opened.encDiscard,[]);
 if(fixtureCase.phase){
  assert.equal((await actor.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  assert.equal((await peer.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  const when=actor.messages.length;
  assert.equal((await peer.rpc('TURN_COMMAND','PASS')).type,'TURN_COMMAND_ACK');
  const job=(await actor.wait(when,m=>m.type==='ROUND_RESOLVE')).data;
  const payload=(await actor.canonical()).data;
  Object.assign(payload.game,{round:2,phase:'Hero Phase',passedHeroes32521:{}});
  const finish=()=>actor.wait(actor.send('ROUND_RESOLVE_RESULT',{token:job.token,phaseTxnId:job.phaseTxnId,
   beforeDigest:job.beforeDigest,fromRound:job.round,state:payload}),m=>/ROUND_RESOLVE_(ACK|REJECTED)/.test(m.type));
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await finish();assert.equal(failed.type,'ROUND_RESOLVE_REJECTED');
   assert.match(failed.data.reason,/could not be saved/);
   assert.equal(statusRules.has(statusRules.body(await read(),'Aldric'),'Poisoned'),false);
  }finally{fs.rmdirSync(file+'.tmp');}
  const committed=await finish();assert.equal(committed.type,'ROUND_RESOLVE_ACK',committed.data.reason);
  const after=await read(),onDisk=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  for(const witness of [after,onDisk]){
   assert.equal(statusRules.has(statusRules.body(witness,'Aldric'),'Poisoned'),true);
   assert.equal(statusRules.has(statusRules.body(witness,'Lyra'),'Poisoned'),false);
   assert.deepEqual(record(witness).poisonCheck,{round:1,poisoned:['Aldric']});
   assert.deepEqual(witness.encDiscard,[]);
  }
 }
 if(fixtureCase.loot){
  const targetId=opened.tiles['0,0'].enemies[0].roomEnemyId3301;
  for(let i=0;i<2;i++){
   const snapshot=await read(actor),target=W.find(snapshot,targetId,false).en;
   const cost=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
   assert.equal(cost.type,'TURN_COMMAND_ACK',cost.data.reason);
   const frame={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:name+'-attack-'+i};
   const beforeState=structuredClone(target.enemyState1074||{}),incoming=1+6+Number(snapshot.inspired)-Math.max(0,target.armor-2);
   const hit=W.damageEnemy(snapshot,target,incoming,frame),command={id:frame.eventId,sourceHash1074:W.C.source.sha256,
    changes:[{enemyId:targetId,hpDelta:-hit.damage,...(hit.defeated?{remove:true}:{})}],
    enemyEvents1074:[{enemyId:targetId,incoming,afterDamage:hit.damage,beforeState,attack:frame}]};
   const action=await actor.rpc('COMBAT_COMMAND',null,command);
   assert.equal(action.type,'COMBAT_COMMAND_ACK',action.data.reason);
   if(!hit.defeated)assert.deepEqual((await read()).lootDeck,['LT001']);
  }
  const ready=await read();
  assert.equal(record(ready).stage,'ready');assert.equal(record(ready).reservedLoot,'LT001');
  assert.deepEqual(ready.lootDeck,[]);assert.deepEqual(ready.encDiscard,[]);
  const claim={id:name+'-loot',receipt:record(ready).id,choice:'loot',recipient:'Lyra'};
  assert.equal((await peer.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',claim)).type,'MECHANICS_COMMAND_REJECTED');
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await actor.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',claim);
   assert.equal(failed.type,'MECHANICS_COMMAND_REJECTED');
   assert.match(failed.data.reason,/could not be saved/);
   assert.equal(record(await read()).reservedLoot,'LT001');
  }finally{fs.rmdirSync(file+'.tmp');}
  const paid=await actor.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',claim);
  assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
  assert.equal((await actor.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',claim)).data.duplicate,true);
  assert.equal((await actor.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',{...claim,recipient:'Aldric'})).type,'MECHANICS_COMMAND_REJECTED');
  const token=(await peer.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token,closed=once(peer.ws,'close');peer.close();await closed;
  const rejoined=await join('Lyra',token);
  for(const after of [await read(rejoined),await read(actor),JSON.parse(fs.readFileSync(file,'utf8')).state.game]){
   assert.equal(record(after).reward.itemId,'LT001');assert.equal(record(after).reward.hero,'Lyra');
   assert.equal(after.inventory.Lyra.filter(item=>item.id==='LT001').reduce((n,item)=>n+item.qty,0),1);
   assert.deepEqual(after.encDiscard.map(card=>card.uid),[uid]);
  }
 }
});

const crossbowsScenarios=[
 {severity:1,site:'L052',quest:'Q013',event:'WE005',roster:['E034'],victory:true},
 {severity:4,site:'L052',quest:'Q013',event:'WE005',roster:['E034','E034']},
 {severity:5,site:'L066',quest:'Q016',event:'WE006',roster:['E034','E034','E033'],retry:true},
 {severity:7,site:'L066',quest:'Q016',event:'WE006',roster:['E034','E034','E036']},
 {severity:2,site:'L069',quest:'Q014',event:'WE005',roster:['E034','E033'],curfew:true,retry:true,victory:true},
 {severity:5,site:'L056',quest:'Q013',event:'WE005',ineligible:true}
];
for(const row of crossbowsScenarios)test(`EN032 actual room ${row.site} Severity ${row.severity}${row.curfew?' obeys actual WE005 Curfew':row.ineligible?' is ineligible':' uses the exact physical roster and threshold'}`,async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en032-')),port=await freePort(),room='EN032-'+row.site+'-'+row.severity;
 const game=fixture();
 const locations=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/campaign2-3330.js'),'utf8').match(/^const C2_LOCATIONS=(.*);$/m)[1]);
 const here={...locations.find(entry=>entry.id===row.site),enemies:[],visited:true,revealed:true,revealResolved:true};
 Object.assign(game.campaign,{currentQuest:row.quest,activeEvent:row.event,day:1,questStatus:{[row.quest]:'Available'},instanceId32537:room,
  genericQuest:{id:row.quest,counters:{suspicion:0},flags:{}}});
 const catalog=regionalEncounterCards.catalog(game);
 const card=catalog.find(entry=>entry.id==='EN032');
 assert.ok(card);
 const previous=row.curfew?[{...catalog.find(entry=>entry.id==='EN033'),uid:'curfew-pass',fixedSeverity:1}]:[];
 const following=row.curfew?[{...catalog.find(entry=>entry.id==='EN035'),uid:'curfew-later-travel',fixedSeverity:1}]:[];
 Object.assign(game,{actions:3,activeEncounter320:null,tiles:{'0,0':here},pool:[],
  encDeck:[...previous,{...card,uid:room+'-physical',fixedSeverity:row.severity},...following],encDiscard:[]});
 if(row.victory){
  game.equipped.Aldric.Weapon='EQ008';
  game.inventory.Aldric.push({kind:'equipment',id:'EQ008',key:'equipment:EQ008',qty:1});
  game.inspired=true;
 }
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const server=await start(dir,port,{confirmListeningChild:true});
 const sockets=[];
 const join=async(hero,token)=>{
  const client=await connect(port,room,hero);sockets.push(client);
  await client.wait(client.send('JOIN',token?{rejoinToken3321:token}:{}),reply=>reply.type==='ROOM_STATE');
  return client;
 };
 t.after(async()=>{for(const socket of sockets)socket.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});});
 let actor=await join('Aldric');
 const peer=await join('Lyra');
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const state=async(client=peer)=>(await client.canonical()).data.game;
 const before=await state();
 const travel=()=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
 if(row.curfew){
  const passing=await travel();
  assert.equal(passing.type,'EXPLORATION_COMMAND_ACK',passing.data.reason);
  assert.equal(passing.data.result.pending.card.uid,'curfew-pass');
  const passed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:passing.data.result.pending.encounterSerial33621});
  assert.equal(passed.type,'EXPLORATION_COMMAND_ACK',passed.data.reason);
  const saved=await state();
  assert.equal(saved.valewatchCurfewWE005,undefined);
  assert.deepEqual(saved.tiles['0,0'].enemies,[]);
 }
 const drawn=await travel();
 if(row.ineligible){
  assert.equal(drawn.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(drawn.data.reason,/No eligible Travel Encounter/);
  assert.deepEqual((await state()).encDeck,before.encDeck);
  return;
 }
 assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
 const pending=drawn.data.result.pending;
 assert.equal(pending.card.uid,room+'-physical');
 assert.equal(pending.severity,row.severity);
 const resolve={id:room+'-resolve',encounterSerial33621:pending.encounterSerial33621};
 assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).type,'EXPLORATION_COMMAND_REJECTED');
 const spoof=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:resolve.encounterSerial33621,
  spawnedEnemies:[{tileKey:'0,0',enemy:{workbookId:'E034',hp:7}}]});
 assert.equal(spoof.type,'EXPLORATION_COMMAND_REJECTED');
 assert.match(spoof.data.reason,/printed opponents/);
 if(row.retry){
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(failed.data.reason,/could not be saved/);
   const rolledBack=await state();
   assert.deepEqual([rolledBack.hp,rolledBack.lyra.hp],[before.hp,before.lyra.hp]);
   assert.deepEqual(rolledBack.tiles['0,0'].enemies,[]);
   assert.equal(rolledBack.valewatchCurfewWE005,undefined);
  }finally{fs.rmdirSync(file+'.tmp');}
 }
 const accepted=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
 assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
 assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
 const W=require('../public/enemy-world-v1074.js');
 function verify(opened){
  const changes=[before.hp-opened.hp,before.lyra.hp-opened.lyra.hp].sort();
  assert.deepEqual(changes,[0,Number(row.severity>=5)]);
  assert.deepEqual(opened.tiles['0,0'].enemies.map(W.enemyId),row.roster);
  assert.equal(opened.gold,before.gold);
  assert.equal(opened.campaign.genericQuest.counters.suspicion,0);
  assert.equal(opened.activeEncounter320.id,'EN032');
  assert.deepEqual(opened.encDiscard.map(card=>card.uid),previous.map(card=>card.uid));
  assert.deepEqual(opened.encDeck.map(card=>card.uid),following.map(card=>card.uid));
  if(row.curfew)assert.ok(opened.valewatchCurfewWE005);
 }
 verify(await state());
 verify(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 if(row.severity>=5){
  const messages=accepted.data.result.messages;
  const harm=messages.findIndex(message=>/suffers 1 damage/.test(message));
  const firstSpawn=messages.findIndex(message=>/enters/.test(message));
  assert.ok(harm>=0&&firstSpawn>harm,JSON.stringify(messages));
 }
 if(row.retry){
  const token=(await actor.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
  const closed=once(actor.ws,'close');actor.close();await closed;
  actor=await join('Aldric',token);
  const rejoined=await state(actor);
  verify(rejoined);
  if(row.victory&&rejoined.roomAuthority3300.turnHero!=='Aldric'){
   const reclaimed=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(reclaimed.type,'TURN_COMMAND_ACK',reclaimed.data.reason);
  }
 }
 if(row.victory){
  for(const [index,id] of row.roster.entries()){
   const snapshot=await state(actor),target=snapshot.tiles['0,0'].enemies[0];
   assert.equal(W.enemyId(target),id);
   const paid=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
   assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
   const event={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:room+'-hit-'+index};
   const prior=structuredClone(target.enemyState1074||{}),incoming=1+6+Number(snapshot.inspired)-Math.max(0,target.armor-2);
   const hit=W.damageEnemy(snapshot,target,incoming,event);
   assert.equal(hit.defeated,true);
   const command={id:room+'-victory-'+index,sourceHash1074:W.C.source.sha256,
    changes:[{enemyId:target.roomEnemyId3301,hpDelta:-hit.damage,remove:true}],
    enemyEvents1074:[{enemyId:target.roomEnemyId3301,incoming,afterDamage:hit.damage,beforeState:prior,attack:event}]};
   const killed=await actor.rpc('COMBAT_COMMAND',null,command);
   assert.equal(killed.type,'COMBAT_COMMAND_ACK',killed.data.reason);
   assert.equal((await actor.rpc('COMBAT_COMMAND',null,command)).data.duplicate,true);
   if(index<row.roster.length-1)assert.equal((await state()).gold,before.gold);
  }
  const settled=await state();
  assert.equal(settled.gold,before.gold+20);
  assert.equal(settled.activeEncounter320,null);
  assert.deepEqual(settled.encDiscard.map(card=>card.uid),[...previous.map(card=>card.uid),pending.card.uid]);
  assert.deepEqual(settled.goldLedger1067.entries.filter(entry=>entry.cardId==='EN032').map(entry=>entry.delta),[20]);
  if(row.curfew){
   const next=await travel();
   assert.equal(next.type,'EXPLORATION_COMMAND_ACK',next.data.reason);
   assert.equal(next.data.result.pending.card.uid,'curfew-later-travel');
   const resolved=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:next.data.result.pending.encounterSerial33621});
   assert.equal(resolved.type,'EXPLORATION_COMMAND_ACK',resolved.data.reason);
   const later=await state();
   assert.deepEqual(later.tiles['0,0'].enemies.map(W.enemyId),['E035']);
   assert.equal(later.valewatchCurfewWE005,settled.valewatchCurfewWE005);
  }
 }
});

test('WE005 Curfew authoritatively appends one Cutthroat to a legacy Urban combat and retries a failed write',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-curfew-legacy-')),port=await freePort(),room='CURFEW-LEGACY';
 const game=fixture();
 const locations=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../public/campaign2-3330.js'),'utf8').match(/^const C2_LOCATIONS=(.*);$/m)[1]);
 const ward={...locations.find(site=>site.id==='L069'),enemies:[],visited:true,revealed:true,revealResolved:true};
 Object.assign(game.campaign,{currentQuest:'Q014',activeEvent:'WE005',day:1,questStatus:{Q014:'Available'},instanceId32537:room});
 const card=regionalEncounterCards.catalog(game).find(entry=>entry.id==='EN031');
 assert.ok(card);
 Object.assign(game,{actions:3,activeEncounter320:null,tiles:{'0,0':ward},pool:[],
  encDeck:[{...card,uid:'curfew-legacy-physical',fixedSeverity:2}],encDiscard:[]});
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const server=await start(dir,port,{confirmListeningChild:true}),actor=await connect(port,room,'Aldric');
 t.after(async()=>{actor.close();await stop(server);fs.rmSync(dir,{recursive:true,force:true});});
 await actor.wait(actor.send('JOIN',{}),reply=>reply.type==='ROOM_STATE');
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const drawn=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
 assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
 const pending=drawn.data.result.pending;
 assert.equal(pending.card.uid,'curfew-legacy-physical');
 const W=require('../public/enemy-world-v1074.js');
 const printed={...W.C.get('E033'),workbookId:'E033',encounterToken:'legacy-expected-combat'};
 const resolve={id:'settle-actual-legacy-curfew',encounterSerial33621:pending.encounterSerial33621,
  spawnedEnemies:[{tileKey:'0,0',clientSpawnId:'authored-first-en031-enemy',enemy:printed}]};
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(failed.data.reason,/Valewatch Curfew Encounter could not be saved/);
  const rolledBack=(await actor.canonical()).data.game;
  assert.equal(rolledBack.valewatchCurfewWE005,undefined);
  assert.deepEqual(rolledBack.tiles['0,0'].enemies,[]);
 }finally{fs.rmdirSync(file+'.tmp');}
 const accepted=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
 assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
 assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
 const after=(await actor.canonical()).data.game,enemies=after.tiles['0,0'].enemies;
 assert.deepEqual(enemies.map(W.enemyId),['E033','E033']);
 assert.equal(new Set(enemies.map(enemy=>enemy.roomEnemyId3301)).size,2);
 assert.ok(enemies.every(enemy=>enemy.encounterToken==='legacy-expected-combat'));
 assert.equal(after.activeEncounter320?.token,'legacy-expected-combat');
 assert.equal(after.valewatchCurfewWE005,JSON.parse(fs.readFileSync(file,'utf8')).state.game.valewatchCurfewWE005);
 assert.ok(after.valewatchCurfewWE005);
});

for(const entry of ['open','blocked','contested'])test(`EN032 WE006 uses only the authorized Crown Gate entry when ${entry}`,async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-we006-crown-gate-')),port=await freePort(),room='EN032-WE006-'+entry.toUpperCase();
 const game=fixture();
 const data=fs.readFileSync(path.resolve(__dirname,'../public/campaign2-3330.js'),'utf8');
 const locations=JSON.parse(data.match(/^const C2_LOCATIONS=(.*);$/m)[1]);
 const site=id=>({...locations.find(tile=>tile.id===id),enemies:[],visited:true,revealed:true,revealResolved:true});
 Object.assign(game.campaign,{currentQuest:'Q016',activeEvent:'WE006',day:1,questStatus:{Q016:'Available'},instanceId32537:room,
  genericQuest:{id:'Q016',counters:{suspicion:2},flags:{we006Evidence1058:true,suspects:{}}}});
 const catalog=regionalEncounterCards.catalog(game);
 const deck=['EN035','EN032'].map((id,index)=>({...catalog.find(card=>card.id===id),uid:room+'-'+id,fixedSeverity:index+1}));
 const gilded=site('L066'),gate=site('L064');
 if(entry==='blocked')gate.gateLocked=true;
 const tiles={'0,0':gilded,'0,-1':gate};
 if(entry==='contested')tiles['1,0']={...site('L075'),revealed:false,faceDown:true};
 Object.assign(game,{actions:3,partyQuestItems:[],partyEvidence1058:1,activeEncounter320:null,tiles,pool:[],encDeck:deck,encDiscard:[]});
 game.equipped.Aldric.Weapon='EQ008';
 game.inventory.Aldric.push({kind:'equipment',id:'EQ008',key:'equipment:EQ008',qty:1});
 game.inspired=true;
 const file=path.join(dir,room+'.json');
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const child=await start(dir,port,{confirmListeningChild:true}),clients=[];
 async function join(role,token){
  const client=await connect(port,room,role);clients.push(client);
  await client.wait(client.send('JOIN',token?{rejoinToken3321:token}:{}),message=>message.type==='ROOM_STATE');
  return client;
 }
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})});
 const actor=await join('Aldric');
 let partner=await join('Lyra');
 assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
 const gameState=async()=>(await partner.canonical()).data.game;
 const W=require('../public/enemy-world-v1074.js');
 async function travel(id){
  const drawn=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0,hero:'Aldric'}});
  assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
  const pending=drawn.data.result.pending;
  assert.equal(pending.card.uid,room+'-'+id);
  return {id:room+'-resolve-'+id,encounterSerial33621:pending.encounterSerial33621};
 }
 const settle=command=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
 async function defeat(id,step){
  const snapshot=await gameState(),unit=snapshot.tiles['0,0'].enemies[0];
  assert.equal(W.enemyId(unit),id);
  const paid=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
  assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
  const event={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:room+'-'+step};
  const prior=structuredClone(unit.enemyState1074||{}),incoming=1+6+Number(snapshot.inspired)-Math.max(0,unit.armor-2);
  const hit=W.damageEnemy(snapshot,unit,incoming,event);
  assert.equal(hit.defeated,true);
  const result=await actor.rpc('COMBAT_COMMAND',null,{sourceHash1074:W.C.source.sha256,
   changes:[{enemyId:unit.roomEnemyId3301,hpDelta:-hit.damage,remove:true}],
   enemyEvents1074:[{enemyId:unit.roomEnemyId3301,incoming,afterDamage:hit.damage,beforeState:prior,attack:event}]});
  assert.equal(result.type,'COMBAT_COMMAND_ACK',result.data.reason);
 }
 const prior=await settle(await travel('EN035'));
 assert.equal(prior.type,'EXPLORATION_COMMAND_ACK',prior.data.reason);
 const siteOpen=W.openRevealedConnection(await gameState(),'0,0','0,-1');
 assert.equal(siteOpen,entry!=='blocked');
 await defeat('E035','evidence');
 const queued=await gameState();
 assert.equal(queued.campaign.genericQuest.counters.suspicion,3);
 assert.equal(queued.partyResourceSources1058.extra1058.suspicionReinforcement,true);
 assert.equal(queued.campaign.genericQuest.flags.suspicion3Spawned,undefined);
 const next=await travel('EN032');
 if(entry==='open'){
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await settle(next);
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(failed.data.reason,/could not be saved/);
   const rolledBack=await gameState();
   assert.equal(rolledBack.partyResourceSources1058.extra1058.suspicionReinforcement,true);
   assert.deepEqual(rolledBack.tiles['0,0'].enemies,[]);
   assert.deepEqual(rolledBack.tiles['0,-1'].enemies,[]);
  }finally{fs.rmdirSync(file+'.tmp');}
 }
 const result=await settle(next);
 assert.equal(result.type,'EXPLORATION_COMMAND_ACK',result.data.reason);
 assert.equal((await settle(next)).data.duplicate,true);
 function verify(after){
  assert.deepEqual(after.tiles['0,0'].enemies.map(W.enemyId),['E034']);
  assert.deepEqual(after.tiles['0,-1'].enemies.map(W.enemyId),entry==='open'?['E036']:[]);
  assert.equal(after.partyResourceSources1058.extra1058.suspicionReinforcement,entry!=='open');
  assert.equal(after.campaign.genericQuest.flags.suspicion3Spawned,entry==='open'?true:undefined);
  assert.equal(after.campaign.genericQuest.counters.suspicion,3);
  if(entry==='open')assert.equal(after.tiles['0,-1'].enemies[0].encounterToken,undefined);
 }
 verify(await gameState());
 verify(JSON.parse(fs.readFileSync(file,'utf8')).state.game);
 if(entry==='open'){
  const token=(await partner.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
  const closed=once(partner.ws,'close');partner.close();await closed;
  partner=await join('Lyra',token);
  verify(await gameState());
  await defeat('E034','crossbows-victory');
  const final=await gameState();
  assert.deepEqual(final.tiles['0,-1'].enemies.map(W.enemyId),['E036']);
  assert.equal(final.gold,queued.gold+20);
  assert.ok(final.encDiscard.some(card=>card.uid===room+'-EN032'));
 }
});


test('SD005 hosted Foggy Meadow gives its actual entrant the Encounter, Arrival and one Lost Traveler roll',
 {timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-l043-lost-traveler-')),port=await freePort(),clients=[],g=fixture();
 const room='WEATHERED-FOGGY-TRAVELER',file=path.join(dir,room+'.json');
 const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const tileKey='1,0',hero='Lyra',openingGold=g.gold;
 const [quietRoad,nextEncounter]=['EN030','EN003'].map(id=>regionalEncounterCards.catalog({campaign:{currentQuest:'Q005'}}).find(card=>card.id===id));
 Object.assign(g.campaign,{currentQuest:'Q005',activeEvent:'WE002',questStatus:{Q005:'Available'}});
 Object.assign(g,{round:4,activeEncounter320:null,lyra:{...g.lyra,x:1,actions:0},
  lyraDeck:['top','mid','bottom'].map(uid=>({id:'H002-001',uid,name:'Quick Strike'})),
  lyraHand:[{id:'H002-002',uid:'place-on-bottom',name:'Backstab'}],encDeck:[{...quietRoad,fixedSeverity:2},nextEncounter],encDiscard:[],
  equipmentDecks:{Common:['EQ001']},lootDeck:['LT013','LT031']});
 g.tiles={
  '0,0':{id:'L003',name:'Woodland Clearing',terrain:'Forest',visited:true,edges:{E:true},enemies:[]},
  [tileKey]:{id:'L043',name:'Foggy Meadow',terrain:'Meadow',traits:['Outdoor','Meadow','Fog','Low Visibility'],visited:false,
   revealed:true,edges:{W:true},enc:true,encounterLevel:2,enemies:[],revealResolved:true,revealingHero33627:hero,revealedRound33627:3,
   firstReveal33627:{location:'L043',hero,round:3,weatheredMap1061:true}},
 };
 let child;
 const join=async(role,token)=>{
  const client=await connect(port,room,role);clients.push(client);
  await client.wait(client.send('JOIN',token?{rejoinToken3321:token}:{}),event=>event.type==='ROOM_STATE');
  return client;
 };
 const read=async client=>(await client.canonical()).data.game;
 const cmd=(client,type,op,args={})=>client.rpc(type,op,{round:4,...args});
 const accept=reply=>{assert.match(reply.type,/_ACK$/,reply.data.reason);return reply.data;};
 try{
  // Resume at the saved destination produced by the actual E010 forced-entry fixture.
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port);
  const mapOwner=await join('Aldric');let entrant=await join(hero);
  const {token}= (await entrant.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data;
  accept(await cmd(mapOwner,'TURN_COMMAND','CLAIM_TURN'));
  const drawArgs={source:'First Visit',origin:{x:1,y:0}};
  const wrong=await cmd(mapOwner,'EXPLORATION_COMMAND','ENCOUNTER_DRAW',drawArgs);
  assert.equal(wrong.type,'EXPLORATION_COMMAND_REJECTED');
  assert.deepEqual((await read(mapOwner)).encDeck.map(row=>row.id),['EN030','EN003']);
  accept(await cmd(mapOwner,'TURN_COMMAND','PASS'));
  accept(await cmd(entrant,'TURN_COMMAND','CLAIM_TURN'));
  const before=await read(entrant);
  const draw=accept(await cmd(entrant,'EXPLORATION_COMMAND','ENCOUNTER_DRAW',drawArgs));
  assert.equal(draw.result.pending.hero,hero);
  assert.equal(draw.result.pending.card.id,'EN030');
  const serial=draw.result.pending.encounterSerial33621;
  assert.equal(saved().firstVisit1061.entries.L043.stage,'waiting');
  assert.equal(saved().tiles[tileKey].visited,false);
  assert.equal((await cmd(entrant,'MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L043',action:'decline'})).type,
   'MECHANICS_COMMAND_REJECTED');
  const completed=accept(await cmd(entrant,'EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:serial}));
  const reward=completed.result.firstVisitCache1061;
  assert.equal(reward.hero,hero);assert.equal(reward.encounterSerial,serial);
  assert.ok(Number.isInteger(reward.roll)&&reward.roll>=1&&reward.roll<=6);
  assert.equal(saved().tiles[tileKey].visited,true);
  assert.equal(saved().firstVisit1061.entries.L043.stage,'ready');
  assert.equal(saved().lyra.actions,before.lyra.actions);
  const choose=accept(await cmd(entrant,'MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{
   feature:'L043',action:'choose',option:0,target:hero}));
  const pick=saved().firstVisit1061.entries.L043.pending.options.indexOf('Backstab');
  assert.ok(choose.result.pending&&pick>=0);
  const beforePick=saved();
  accept(await cmd(entrant,'MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',{feature:'L043',action:'pick',indices:[pick]}));
  assert.equal(saved().firstVisit1061.entries.L043.stage,'used');
  assert.equal(saved().lyraDeck.at(-1).uid,'place-on-bottom');
  assert.equal(saved().lyraHand.some(card=>card.uid===beforePick.lyraDeck[0].uid),true);
  assert.deepEqual(saved().heroHand,before.heroHand);
  let claimed=null;
  if(reward.roll>=5){
   const choice={id:'lost-traveler-once-gold',feature:'L043',action:'lost-traveler',option:'gold',encounterSerial33621:serial};
   assert.equal((await cmd(mapOwner,'MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice)).type,'MECHANICS_COMMAND_REJECTED');
   const beforeChoice=saved();fs.mkdirSync(file+'.tmp');
   try{
    const failed=await cmd(entrant,'MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice);
    assert.match(failed.data.reason,/Lost Traveler reward could not be saved/);
    assert.deepEqual(saved(),beforeChoice);
   }finally{fs.rmdirSync(file+'.tmp')}
   claimed=accept(await cmd(entrant,'MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice)).result.reward;
   assert.equal(claimed.gold,50);
   assert.equal(accept(await cmd(entrant,'MECHANICS_COMMAND','FIRST_VISIT_FEATURE_1061',choice)).duplicate,true);
  }
  assert.equal(saved().gold,openingGold+(claimed?.gold??0));
  const checkpoint=saved();
  const closed=once(entrant.ws,'close');entrant.close();await closed;
  entrant=await join(hero,token);
  const rejoined=await read(entrant);
  for(const actual of [checkpoint,rejoined,await read(mapOwner)]){
   assert.equal(actual.firstVisitCaches1061.entries.L043.roll,reward.roll);
   assert.equal(actual.firstVisitCaches1061.entries.L043.stage,'resolved');
   assert.equal(actual.firstVisit1061.entries.L043.stage,'used');
   assert.deepEqual(actual.encDeck.map(card=>card.id),['EN003']);
   assert.deepEqual(actual.encDiscard.map(card=>card.id),['EN030']);
   assert.equal(actual.lyra.actions,before.lyra.actions);
  }
  t.diagnostic(JSON.stringify({preservedReveal:checkpoint.tiles[tileKey].firstReveal33627,eligible:hero,roll:reward.roll,
   reward:checkpoint.firstVisitCaches1061.entries.L043.reward,arrival:checkpoint.firstVisit1061.entries.L043.stage,
   actionCost:0,paidFromTypedChoice:!!claimed,rejoined:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

for(const choice of ['recover','escort'])test(`SD078 hosted paid Frightened Refugee ${choice} branch preserves custody and reward`,{timeout:25000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-frightened-refugee-')),port=await freePort(),game=fixture(),clients=[];
 const room=`REFUGEE-${choice.toUpperCase()}`,file=path.join(dir,room+'.json');
 const gs=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const extras=require('../public/party-resource-extras-v1058.js'),refugee=require('../public/search-recovery-1061.js');
 const join=async(hero,token)=>{
  const client=await connect(port,room,hero);clients.push(client);
  const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
  await client.wait(at,packet=>packet.type==='ROOM_STATE');
  const credential=await client.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
  return {client,token:credential.data.token};
 };
 const ack=(packet,type)=>{assert.equal(packet.type,`${type}_ACK`,packet.data.reason);return packet.data;};
 let child;
 try{
  Object.assign(game.campaign,{currentQuest:'Q007',activeEvent:'WE003',questStatus:{Q007:'Available'}});
  const physical={id:'SD078',uid:'refugee-single-physical-card',name:'Frightened Refugee',elig:['Road','Settlement','Plains'],trigger:'Explore'};
  Object.assign(game,{hp:7,maxHp:14,actions:3,hero:{x:1,y:0},lyra:{...game.lyra,x:1,y:0,actions:3},
   searchDeck:[physical],partySearchDiscard1058:[],activeEncounter320:null});
  const tile=(id,name,terrain,edges,type=terrain)=>({id,name,terrain,type,edges,revealed:true,revealResolved:true,
   visited:true,searchCount:0,searchLimit:1,enemies:[]});
  game.tiles={'0,0':tile('L000','Stonebrook','Urban',{E:true},'Settlement'),
   '1,0':tile('L047','Merchant Caravan','Road',{W:true,E:true}),
   '2,0':tile('L002','Dense Woods','Forest',{W:true})};
  fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
  child=await start(dir,port,{confirmListeningChild:true});
  const initial=await join('Aldric'),peer=(await join('Lyra')).client;
  let actor=initial.client;
  ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
  const drawn=ack(await actor.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'1,0',eligibleCardIds:['SD078']}),'EXPLORATION_COMMAND');
  assert.equal(drawn.turn.actions.Aldric,2);
  const offer=drawn.result.pending,token=offer[refugee.tokenKey];
  assert.equal(offer.card.uid,physical.uid);assert.ok(token);
  assert.deepEqual(gs().searchDeck,[]);assert.deepEqual(gs().partySearchDiscard1058,[]);
  const resolve=(client,key=token)=>client.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE',{
   id:'refugee-resolve',searchRecoveryChoice1061:choice,[refugee.tokenKey]:key});
  assert.equal((await resolve(peer)).type,'EXPLORATION_COMMAND_REJECTED');
  assert.equal((await resolve(actor,'incorrect')).type,'EXPLORATION_COMMAND_REJECTED');
  let before=gs();
  fs.mkdirSync(file+'.tmp');
  try{
   const denied=await resolve(actor);
   assert.equal(denied.type,'EXPLORATION_COMMAND_REJECTED');assert.match(denied.data.reason,/could not be saved/);
   assert.deepEqual(gs(),before);
  }finally{fs.rmdirSync(file+'.tmp');}
  const result=ack(await resolve(actor),'EXPLORATION_COMMAND').result.searchRecovery1061;
  assert.equal(result.choice,choice);assert.equal(gs().gold,37);
  assert.deepEqual(gs().partySearchDiscard1058.map(card=>card.uid),[physical.uid]);
  assert.equal(gs().tiles['1,0'].searchCount,1);
  const replay=await resolve(actor);
  assert.equal(replay.type,'EXPLORATION_COMMAND_ACK',replay.data.reason);assert.equal(replay.data.duplicate,true);
  if(choice==='recover'){
   assert.equal(result.recovered,1);assert.equal(gs().hp,8);assert.equal(gs().lyra.hp,8);
   assert.deepEqual(extras.frightenedRefugeeEscorts(gs()),[]);
   return;
  }
  assert.equal(result.escort,true);assert.equal(gs().hp,7);
  assert.deepEqual(extras.frightenedRefugeeEscorts(gs()),['Aldric']);
  const exited=once(actor.ws,'close');actor.close();await exited;
  actor=(await join('Aldric',initial.token)).client;
  assert.deepEqual(extras.frightenedRefugeeEscorts((await actor.canonical()).data.game),['Aldric']);
  if((await actor.canonical()).data.game.roomAuthority3300.turnHero!=='Aldric')
   ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
  ack(await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{id:'refugee-pay-move',delta:-1}),'TURN_COMMAND');
  const arriving=()=>actor.rpc('HERO_COMMAND',null,{id:'refugee-move',changes:[{hero:'Aldric',to:{x:0,y:0}}]});
  before=gs();fs.mkdirSync(file+'.tmp');
  try{
   const denied=await arriving();
   assert.equal(denied.type,'HERO_COMMAND_REJECTED');assert.match(denied.data.reason,/Frightened Refugee escort could not be saved/);
   assert.deepEqual(gs(),before);
   const live=(await actor.canonical()).data.game;
   assert.equal(live.gold,37);assert.equal(live.hero.x,1);assert.deepEqual(extras.frightenedRefugeeEscorts(live),['Aldric']);
  }finally{fs.rmdirSync(file+'.tmp');}
  ack(await arriving(),'HERO_COMMAND');
  assert.equal((await arriving()).data.duplicate,true);
  for(const saved of [gs(),(await peer.canonical()).data.game]){
   assert.equal(saved.hero.x,0);assert.equal(saved.gold,47);assert.equal(saved.hp,7);
   assert.deepEqual(extras.frightenedRefugeeEscorts(saved),[]);
   assert.deepEqual(saved.partySearchDiscard1058.map(card=>card.uid),[physical.uid]);
   assert.deepEqual(saved.goldLedger1067.entries.filter(entry=>entry.cardId==='SD078').map(({hero,delta})=>[hero,delta]),[['Aldric',10]]);
  }
  t.diagnostic(JSON.stringify({source:'SD078',owner:'Aldric',physical:physical.uid,escortedTo:'L000',gold:[37,47],
   health:7,ownedRejoin:true,resolutionAndMoveRollback:true,replay:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

for(const choice of ['recover','decline'])test(
 `SD005 hosted Q005 paid Weathered Map gives the Crushing Blow entrant Quiet Respite to ${choice}`,{timeout:22000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-quiet-respite-')),port=await freePort(),g=fixture(),clients=[];
 const room='WEATHERED-QUIET-RESPITE',file=path.join(dir,room+'.json'),peek=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const W=require('../public/enemy-world-v1074.js'),R=require('../public/location-quest-rules-33627.js');
 const B=require('../server/weathered-quiet-respite-phase-1061.js'),chiefId='quiet-respite-war-chief';
 let child;
 const join=async(hero,token)=>{
  const client=await connect(port,room,hero);clients.push(client);
  const sent=client.send('JOIN',token?{rejoinToken3321:token}:{});
  await client.wait(sent,event=>event.type==='ROOM_STATE');
  return {client,token:(await client.wait(sent,event=>event.type==='REJOIN_CREDENTIAL')).data.token};
 };
 try{
  configureTravelSearch(g,{id:'SD005'},'Q005','WE002');
  Object.assign(g,{round:3,hp:6,lyra:{...g.lyra,hp:7},encDeck:[regionalEncounterCards.catalog(g).find(card=>card.id==='EN030')]});
  Object.assign(g.tiles['0,0'],{can:['Forest','Road','Meadow','Hills','River'],edges:{W:true,E:true,S:true}});
  g.tiles['0,1']={...lookoutSearchSite,visited:true,edges:{N:true},enemies:[]};
  g.tiles['1,0']={id:'L019',name:'Goblin War Camp',type:'Goblin Stronghold',terrain:'Camp',visited:true,edges:{W:true},
   enemies:[{...W.C.get('E010'),enemyId:'E010',conditions:[],roomEnemyId3301:chiefId}]};
  const clearing={id:'L003',name:'Woodland Clearing',terrain:'Forest',type:'Wilderness',traits:['Outdoor','Forest'],
   can:['Forest','Road','Meadow','Hills'],edges:{W:true,E:true,N:true,S:true},enc:true,encounterLevel:1,searchLimit:1,
   reveal:'Quiet Respite — Each Hero here may recover 1 Health.'};
  g.pool=[clearing];
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port,{confirmListeningChild:true});
  const host=(await join('Aldric')).client,entrant=await join('Lyra');
  let owner=entrant.client;
  const turn=async(client,op,extra={})=>{
   const response=await client.rpc('TURN_COMMAND',op,{round:3,...extra});
   assert.equal(response.type,'TURN_COMMAND_ACK',response.data.reason);
  };
  const explore=async(op,extra)=>{
   const response=await host.rpc('EXPLORATION_COMMAND',op,{round:3,...extra});
   assert.equal(response.type,'EXPLORATION_COMMAND_ACK',response.data.reason);
   return response.data;
  };
  await turn(host,'CLAIM_TURN');
  const draw=await explore('SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD005']});
  assert.equal(draw.result.pending.card.id,'SD005');
  assert.equal(draw.turn.actions.Aldric,2);
  const reserve=await explore('SEARCH_RESOLVE',{weatheredMapDirection1061:'W'});
  assert.equal(reserve.result.pending.tile.id,'L003');
  await explore('EXPLORE_PLACE',{tileId:'L003',x:-1,y:0,edges:clearing.edges});
  const held=peek().game;
  assert.equal(held.tiles['0,0'].searchCount,1);
  assert.equal(held.tiles['-1,0'].weatheredMapReveal1061,true);
  assert.equal(held.tiles['-1,0'].revealingHero33627,undefined);
  assert.deepEqual(held.partySearchDiscard1058.map(card=>card.id),['SD005']);
  assert.deepEqual([held.hp,held.lyra.hp],[6,7]);
  await turn(host,'ADJUST_ACTIONS',{delta:-1,reason:'move'});
  const departure=await host.rpc('HERO_COMMAND','',{round:3,sourceHash1074:W.C.source.sha256,
   changes:[{hero:'Aldric',to:{x:0,y:1}}],enemyMoves1074:[{
    hero:'Aldric',fromKey:'0,0',toKey:'0,1',forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0}]});
  assert.equal(departure.type,'HERO_COMMAND_ACK',departure.data.reason);
  await turn(host,'PASS');await turn(owner,'CLAIM_TURN');
  const jobMark=host.messages.length;
  await turn(owner,'PASS');
  const job=(await host.wait(jobMark,event=>event.type==='ROUND_RESOLVE')).data;
  assert.equal(job.resolverRole,'Aldric');
  const state=structuredClone((await host.canonical()).data),phase=state.game;
  phase.phase='World Phase';
  const chief=W.find(phase,chiefId,false).en;
  W.activationStart(phase,chief);
  assert.equal(W.moveUnit(phase,{type:'moveEnemy',targetUid:chiefId,toKey:'0,0'}),true);
  const hitId=chief.enemyState1074.activationToken+'/1',hpBefore=phase.lyra.hp;
  phase.lyra.hp--;
  W.run(phase,chief,'afterDamage',[W.normalHero(phase,'Lyra'),1],{attack:{melee:true,range:0}});
  assert.equal(W.key(W.S.position(phase,'Lyra')),'-1,0');
  const request={hitId,hpBefore,hpAfter:phase.lyra.hp,from:'0,0',to:'-1,0',route:['1,0','0,0']};
  const cmd={id:'quiet-respite-phase',targetId:'Lyra',phaseTxnId:job.phaseTxnId,sourceUid:chiefId,
   sourceHash1074:W.C.source.sha256,phaseQuietRespite1061:request};
  const ownerMark=owner.messages.length,requestMark=host.send('ENEMY_CHOICE_REQUEST1074',cmd);
  const offer=event=>event.type==='ENEMY_CHOICE_OFFER1074'&&event.data.id===cmd.id;
  const named=await owner.wait(ownerMark,offer);
  assert.equal(named.data.ability,'L003.QuietRespite');
  assert.deepEqual(named.data.options.map(option=>option.id),['recover','decline']);
  assert.equal(host.messages.slice(requestMark).some(offer),false);
  const reply=(client,optionId)=>client.wait(client.send('ENEMY_CHOICE_RESPONSE1074',{id:cmd.id,optionId}),event=>
   event.data?.id===cmd.id&&/^ENEMY_CHOICE_(RESPONSE_ACK|REJECTED)1074$/.test(event.type));
  assert.equal((await reply(host,choice)).type,'ENEMY_CHOICE_REJECTED1074');
  const exited=once(owner.ws,'close');owner.close();await exited;
  owner=(await join('Lyra',entrant.token)).client;
  assert.deepEqual((await owner.wait(0,offer)).data.options,named.data.options);
  assert.equal((await reply(owner,choice)).type,'ENEMY_CHOICE_RESPONSE_ACK1074');
  const settled=await host.wait(requestMark,event=>event.type==='ENEMY_CHOICE_RESULT1074'&&event.data.id===cmd.id);
  const receipt=settled.data.phaseQuietRespite1061;
  assert.equal(settled.data.answeredBy,'Lyra');
  assert.equal(receipt.choice,choice);
  assert.equal((await reply(owner,choice)).data.duplicate,true);
  assert.equal((await reply(owner,choice==='recover'?'decline':'recover')).type,'ENEMY_CHOICE_REJECTED1074');
  const recovered=Number(choice==='recover'),outcome=R.applyPhaseQuietRespite(phase,'-1,0','Lyra',choice);
  assert.deepEqual(outcome,{hpBefore:hpBefore-1,recovered});
  phase[B.field]={'-1,0':{...receipt,...outcome}};
  W.activationEnd(phase,chief);
  Object.assign(phase,{round:4,phase:'Hero Phase',passedHeroes32521:{}});
  const result={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
  const submit=()=>host.wait(host.send('ROUND_RESOLVE_RESULT',result),event=>/^ROUND_RESOLVE_(?:ACK|REJECTED)$/.test(event.type));
  const savedBefore=peek();
  fs.mkdirSync(file+'.tmp');
  try{
   const rejected=await submit();assert.equal(rejected.type,'ROUND_RESOLVE_REJECTED');
   assert.match(rejected.data.reason,/Weathered Map Reveal could not be saved/);
   assert.deepEqual(peek(),savedBefore);
  }finally{fs.rmdirSync(file+'.tmp')}
  const saved=await submit();assert.equal(saved.type,'ROUND_RESOLVE_ACK',saved.data.reason);
  assert.equal((await submit()).type,'ROUND_RESOLVE_REJECTED');
  for(const current of [peek().game,(await owner.canonical()).data.game]){
   assert.deepEqual([current.hp,current.lyra.hp],[6,hpBefore-1+recovered]);
   assert.equal(W.key(W.S.position(current,'Lyra')),'-1,0');
   assert.equal(current.round,4);assert.equal(current.tiles['-1,0'].weatheredMapReveal1061,undefined);
   assert.deepEqual(current.tiles['-1,0'].firstReveal33627,{location:'L003',hero:'Lyra',round:3,weatheredMap1061:true});
   assert.equal(current.tiles['-1,0'].visited??false,false);
   assert.deepEqual(current.encDeck.map(card=>card.id),['EN030']);assert.equal(current[B.field],undefined);
  }
  t.diagnostic(JSON.stringify({choice,paidMap:1,source:'E010.CrushingBlow',hero:'Lyra',entered:'-1,0',
   recovery:[hpBefore-1,hpBefore-1+recovered],round:3,rejoined:true,rollback:true,ownerOnly:true}));
 }finally{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true})}
});

test('EN001 authenticated ordinary Roadblock pays 20 Gold after the three printed Severity 7 defeats', {timeout:30000}, async t=>{
 const world=require('../public/enemy-world-v1074.js');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en001-roadblock-')),port=await freePort(),clients=[];
 const room='PRINTED-ROADBLOCK-7',file=path.join(dir,room+'.json'),uid='actual-roadblock-copy-7',game=fixture();
 game.campaign.currentQuest='Q003';
 game.campaign.activeEvent='WE001';
 game.campaign.questStatus={Q003:'Available'};
 game.gold=37;
 game.tiles={'0,0':{...regionalEncounterSites.FOREST,revealed:true,visited:true,edges:{},enemies:[]}};
 game.activeEncounter320=null;
 game.encDeck=[{...regionalEncounterCards.catalog(game).find(card=>card.id==='EN001'),uid,fixedSeverity:7}];
 game.encDiscard=[];
 game.equipped.Aldric={Weapon:'EQ008',Accessory:[]};
 game.equipped.Lyra={Weapon:'EQ009',Accessory:[]};
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});});
 child=await start(dir,port,{confirmListeningChild:true});
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  const at=socket.send('JOIN',token?{rejoinToken3321:token}:{});
  await socket.wait(at,packet=>packet.type==='ROOM_STATE');
  const credential=await socket.wait(at,packet=>packet.type==='REJOIN_CREDENTIAL');
  return {socket,token:credential.data.token};
 };
 const {socket:actor}=await join('Aldric'),lyra=await join('Lyra'),peer=lyra.socket;
 const disk=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const read=async socket=>(await socket.canonical()).data.game;
 const reference=g=>Object.values(g.beastEncounterRewards1061||{}).find(row=>row.cardId==='EN001');
 const assertAck=(msg,kind)=>assert.equal(msg.type,kind+'_ACK',msg.data.reason);

 assertAck(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
 const drawn=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
 assertAck(drawn,'EXPLORATION_COMMAND');
 const {pending}=drawn.data.result;
 assert.deepEqual([pending.card.uid,pending.severity,pending.baseRoll,pending.worldModifier],[uid,7,null,0]);
 const finish={id:'roadblock-open',encounterSerial33621:pending.encounterSerial33621};
 const before=disk();
 fs.mkdirSync(file+'.tmp');
 try{
  const rejected=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish);
  assert.match(rejected.data.reason,/could not be saved/i);
  assert.deepEqual(disk(),before);
  assert.equal(reference(await read(peer)),undefined);
 }finally{fs.rmdirSync(file+'.tmp')}
 assertAck(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish),'EXPLORATION_COMMAND');
 assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',finish)).data.duplicate,true);
 const opened=await read(peer),[captain,raider,lastRaider]=opened.tiles['0,0'].enemies;
 assert.deepEqual([captain,raider,lastRaider].map(world.enemyId),['E006','E001','E001']);
 const bound=reference(opened);
 assert.deepEqual(bound.enemyIds,[captain,raider,lastRaider].map(enemy=>enemy.roomEnemyId3301));
 assert.deepEqual(bound.eliteEnemyIds,[captain.roomEnemyId3301]);
 assert.equal(bound.card.uid,uid);
 assert.equal(opened.gold,37);
 assert.deepEqual(opened.encDiscard,[]);

 async function paidHit(socket,hero,targetId,sequence){
  assertAck(await socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'basic-attack-payment'}),'TURN_COMMAND');
  const current=await read(socket),enemy=world.find(current,targetId).en;
  const attack={attackerId:hero,attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',
   eventId:'roadblock-paid-'+sequence};
  const armor=Math.max(0,enemy.armor-(hero==='Aldric'?2:0));
  const incoming=(hero==='Aldric'?1+6:4+4+1)-armor;
  const beforeState=structuredClone(enemy.enemyState1074||{}),damage=world.damageEnemy(current,enemy,incoming,attack);
  assert.ok(damage.damage>0);
  return {id:attack.eventId,sourceHash1074:world.C.source.sha256,
   changes:[{enemyId:targetId,hpDelta:-damage.damage,remove:damage.defeated===true}],
   enemyEvents1074:[{enemyId:targetId,incoming,afterDamage:damage.damage,beforeState,attack}]};
 }
 for(const [index,target] of [captain,captain,raider].entries()){
  const paid=await paidHit(actor,'Aldric',target.roomEnemyId3301,index+1);
  assertAck(await actor.rpc('COMBAT_COMMAND',null,paid),'COMBAT_COMMAND');
  const waiting=await read(peer);
  assert.equal(waiting.gold,37);
  assert.deepEqual(waiting.encDiscard,[]);
  assert.equal(reference(waiting).card.uid,uid);
  assert.deepEqual(reference(waiting).defeatedIds,[captain,raider].slice(0,index).map(enemy=>enemy.roomEnemyId3301));
 }
 assert.equal((await read(actor)).actions,0);
 assertAck(await peer.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
 const finalHit=await paidHit(peer,'Lyra',lastRaider.roomEnemyId3301,4);
 const stillWaiting=disk();
 fs.mkdirSync(file+'.tmp');
 try{
  const rejected=await peer.rpc('COMBAT_COMMAND',null,finalHit);
  assert.match(rejected.data.reason,/Goblin Roadblock combat could not be saved/i);
  assert.deepEqual(disk(),stillWaiting);
  const recovered=await read(actor);
  assert.equal(recovered.gold,37);
  assert.deepEqual(reference(recovered).defeatedIds,[captain,raider].map(enemy=>enemy.roomEnemyId3301));
 }finally{fs.rmdirSync(file+'.tmp')}
 assertAck(await peer.rpc('COMBAT_COMMAND',null,finalHit),'COMBAT_COMMAND');
 assert.equal((await peer.rpc('COMBAT_COMMAND',null,finalHit)).data.duplicate,true);
 const completed=await read(actor);
 function verify(result){
  assert.equal(result.gold,57);
  assert.deepEqual(result.encDiscard.map(card=>card.uid),[uid]);
  assert.deepEqual(result.tiles['0,0'].enemies,[]);
  assert.equal(result.activeEncounter320,null);
  assert.deepEqual(reference(result).defeatedIds,bound.enemyIds);
  assert.deepEqual(reference(result).reward,{choice:'gold',gold:20,lootIds:[]});
  const [entry,...others]=result.goldLedger1067.entries.filter(row=>row.cardId==='EN001');
  assert.equal(others.length,0);
  assert.deepEqual([entry.delta,entry.source,entry.detail],[20,'Encounter reward','Goblin Roadblock']);
 }
 verify(completed);
 verify(disk());
 for(const client of clients)client.close();
 await stop(child);
 child=await start(dir,port,{confirmListeningChild:true});
 verify(await read((await join('Lyra',lyra.token)).socket));
});

test('EN030 Quiet Road from paid SD065 heals each Hero without earning the separate Goblin Gold',{timeout:16000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-quiet-road-smoke-')),port=await freePort(),peers=[];
 const room='EN030-CAMPFIRE-SMOKE',file=path.join(dir,room+'.json'),g=fixture();
 const quiet={...regionalEncounterCards.catalog(g).find(card=>card.id==='EN030'),uid:'quiet-road-smoke-physical',fixedSeverity:2};
 const search={id:'SD065',uid:'smoke-search-physical',name:'Goblin Campfire Smoke',elig:['Forest','Hills','Road']};
 Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
 Object.assign(g,{hp:10,maxHp:14,gold:37,actions:3,activeEncounter320:null,searchDeck:[search],encDeck:[quiet],encDiscard:[]});
 Object.assign(g.lyra,{hp:4,maxHp:8,actions:3});
 g.tiles={'0,0':{...regionalEncounterSites.FOREST,visited:true,revealed:true,searchCount:0,searchLimit:1,enemies:[]}};
 const disk=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const join=async(hero,token)=>{
  const player=await connect(port,room,hero);peers.push(player);
  const at=player.send('JOIN',token?{rejoinToken3321:token}:{});
  await player.wait(at,m=>m.type==='ROOM_STATE');
  return {player,token:(await player.wait(at,m=>m.type==='REJOIN_CREDENTIAL')).data.token};
 };
 let child;
 try{
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port,{confirmListeningChild:true});
  const {player:owner,token}=await join('Aldric'),{player:peer}=await join('Lyra');
  const claim=await owner.rpc('TURN_COMMAND','CLAIM_TURN');
  assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
  const draw=await owner.rpc('EXPLORATION_COMMAND','SEARCH_DRAW',{tileKey:'0,0',eligibleCardIds:['SD065']});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  assert.equal(draw.data.result.pending.card.uid,search.uid);
  assert.equal(draw.data.turn.actions.Aldric,claim.data.turn.actions.Aldric-1);
  const searched=await owner.rpc('EXPLORATION_COMMAND','SEARCH_RESOLVE');
  assert.equal(searched.type,'EXPLORATION_COMMAND_ACK',searched.data.reason);
  const held=searched.data.result.pending;
  assert.deepEqual([held.card.uid,held.source,held.severityMode,held.severity],[quiet.uid,'Search Card','fixed',2]);
  assert.deepEqual([disk().hp,disk().lyra.hp,disk().gold],[10,4,37]);
  const cmd={id:'settle-quiet-road-from-sd065',encounterSerial33621:held.encounterSerial33621};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd)).type,'EXPLORATION_COMMAND_REJECTED');
  const settle=()=>owner.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',cmd);
  const original=disk();fs.mkdirSync(file+'.tmp');
  try{
   const blocked=await settle();
   assert.match(blocked.data.reason,/could not be saved/);
   assert.deepEqual(disk(),original);
  }finally{fs.rmdirSync(file+'.tmp');}
  const done=await settle();
  assert.equal(done.type,'EXPLORATION_COMMAND_ACK',done.data.reason);
  assert.equal((await settle()).data.duplicate,true);
  const live=(await peer.canonical()).data.game;
  for(const player of peers)player.close();
  await stop(child);child=await start(dir,port,{confirmListeningChild:true});
  const {player:restored}=await join('Aldric',token);
  for(const state of [live,disk(),(await restored.canonical()).data.game]){
   assert.deepEqual([state.hp,state.lyra.hp,state.gold,state.actions],[11,5,37,2]);
   assert.deepEqual(state.encDiscard.map(c=>c.uid),[quiet.uid]);
   assert.deepEqual(state.lootDeck,g.lootDeck);
   assert.deepEqual(state.tiles['0,0'].enemies,[]);
   assert.equal(state.tiles['0,0'].searchCount,1);
   assert.equal((state.goldLedger1067?.entries||[]).some(row=>row.cardId==='SD065'),false);
  }
  t.diagnostic(JSON.stringify({search:search.id,location:'L001',physical:quiet.uid,severity:2,hp:[live.hp,live.lyra.hp],
   gold:live.gold,actions:live.actions,failedWriteRolledBack:true,replayed:true,rejoined:true}));
 }finally{for(const player of peers)player.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EN090 authenticated Sea Travel resolves the printed choices, held Lore and WE020 restrictions', {timeout:35000}, async t=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../public/campaign56-3350.js'),'utf8');
 const registry=source.split('\n').find(line=>line.startsWith('const C56_LOCATIONS='));
 const locations=Object.fromEntries(JSON.parse(registry.slice(registry.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
 const cases=[
  {label:'Q057 paid Maelstrom Rim Arrival earns low-band Lore',quest:'Q057',event:'WE019',location:'L186',severity:1,entry:true},
  {label:'Q057 Maelstrom Rim active Hero discards their own card',quest:'Q057',event:'WE019',location:'L186',severity:3,discard:true},
  {label:'Q057 Maelstrom Rim active Hero chooses no effect',quest:'Q057',event:'WE019',location:'L186',severity:4},
  {label:'Q057 Maelstrom Rim individual discard or loss resumes after rejoin',quest:'Q057',event:'WE019',location:'L186',severity:5,discard:true,lost:true},
  {label:'Q057 Maelstrom Rim both Heroes select physically distinct discards',quest:'Q057',event:'WE019',location:'L186',severity:6,discard:true,peerDiscard:true},
  {label:'Q057 Maelstrom Rim empty hands lose Inspired without an owner offer',quest:'Q057',event:'WE019',location:'L186',severity:6,emptyHands:true},
  {label:'Q057 Maelstrom Rim holds E104 victory Lore',quest:'Q057',event:'WE019',location:'L186',severity:7,battle:true},
  {label:'Q059 Abyssal Shelf remains a valid ordinary Sea test',quest:'Q059',event:'WE020',location:'L195',severity:1},
  {label:'Q051 Bell Cavern does not qualify via Sea connections',quest:'Q051',event:'WE017',location:'L175',severity:1,blocked:'terrain'},
  ...['L194','L196','L197','L198'].map(location=>({label:'Q059 WE020 suppresses '+location,quest:'Q059',event:'WE020',location,severity:1,blocked:'finale'})),
  ...['L196','L197','L198'].map(location=>({label:'Q060 WE020 suppresses '+location,quest:'Q060',event:'WE020',location,severity:1,blocked:'finale'})),
 ];
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en090-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(directory,{recursive:true,force:true});});
 const ownerCard={id:'H001-001',name:'Shield Bash',uid:'en090-aldric-shield'};
 const otherCard={id:'H002-001',name:'Quick Strike',uid:'en090-lyra-quick'};
 for(const [index,row] of cases.entries()){
  const game=fixture();
  Object.assign(game.campaign,{instanceId32537:'en090-scope',currentQuest:row.quest,activeEvent:row.event,questStatus:{[row.quest]:'Available'},c5Doomtide:2});
  const printed=regionalEncounterCards.catalog(game).find(card=>card.id==='EN090');
  assert.ok(printed);
  Object.assign(game,{actions:3,conditions:['Inspired','Guarded'],heroHand:[ownerCard],heroDeck:[],heroDiscard:[],activeEncounter320:null,
   tiles:{'0,0':{...locations[row.location],visited:true,revealed:true,enemies:[]}},partyLore1058:0,
   encDeck:[{...printed,uid:'en090-original',fixedSeverity:row.severity}],encDiscard:[]});
  game.lyra.actions=3;game.lyra.conditions=['Inspired','Guarded'];game.lyraHand=[otherCard];game.equipped.Aldric.Weapon='EQ008';
  if(row.emptyHands){game.heroHand=[];game.lyraHand=[];}
  if(row.entry)game.tiles={
   '0,0':{...locations.L185,visited:true,revealed:true,enemies:[]},
   '0,-1':{...locations.L186,visited:false,revealed:true,revealResolved:true,enemies:[]},
  };
  // A legal saved four-Action turn can pay for the real full-health Tempest Herald.
  if(row.battle){
   game.actions=4;game.lyra.actions=0;
   game.roomAuthority3300={version:'3.36.21',turnProtocol:'room-turn-owner-v2',round:1,phase:'Hero Phase',
    turnHero:'Aldric',started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},
    actions:{Aldric:4,Lyra:0},activationSeq:1};
  }

  fs.writeFileSync(path.join(directory,`EN090-${index}.json`),JSON.stringify({state:{game,adventureStarted32723:true}}));
 }
 child=await start(directory,port,{confirmListeningChild:true});
 for(const [index,row] of cases.entries())await t.test(row.label,async()=>{
  const room=`EN090-${index}`,file=path.join(directory,room+'.json');
  const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
  async function join(hero,token){
   const player=await connect(port,room,hero);clients.push(player);
   const start=player.send('JOIN',token?{rejoinToken3321:token}:{});
   await player.wait(start,message=>message.type==='ROOM_STATE');
   const credential=await player.wait(start,message=>message.type==='REJOIN_CREDENTIAL');
   return {player,token:credential.data.token};
  }
  const owner=await join('Aldric'),ally=await join('Lyra');
  const actor=owner.player;
  let peer=ally.player;
  if(!row.battle)assert.equal((await actor.rpc('TURN_COMMAND','CLAIM_TURN')).type,'TURN_COMMAND_ACK');
  if(row.entry){
   const pay=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move'});
   assert.equal(pay.type,'TURN_COMMAND_ACK',pay.data.reason);
   const entered=await actor.rpc('HERO_COMMAND',null,{changes:[{hero:'Aldric',to:{x:0,y:-1}}]});
   assert.equal(entered.type,'HERO_COMMAND_ACK',entered.data.reason);
   assert.deepEqual([read().game.hero.x,read().game.hero.y,read().game.actions],[0,-1,2]);
  }
  const before=read();
  const origin=row.entry?{x:0,y:-1,hero:'Aldric',firstVisitTileKey:'0,-1'}:{x:0,y:0,hero:'Aldric'};
  const opened=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'en090-draw',source:row.entry?'First Visit':'Travel',origin});
  if(row.blocked){
   assert.equal(opened.type,'EXPLORATION_COMMAND_REJECTED',opened.data.reason);
   assert.match(opened.data.reason,row.blocked==='terrain'?/No eligible Travel Encounter/:/no random Travel Encounter/);
   assert.deepEqual(read(),before);
   return;
  }
  assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
  const pending=opened.data.result.pending;
  assert.equal(pending.card.uid,'en090-original');
  assert.equal(pending.severity,row.severity);
  const choices=!row.emptyHands&&row.severity>=3&&row.severity<=6?{'omen-Aldric':row.discard?'0:'+ownerCard.uid:'alternative'}:{};
  const command={id:'en090-resolve',encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:choices};
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).type,'EXPLORATION_COMMAND_REJECTED');
  const privateKey=regionalEncounterEffects.crownWhispersPrivateKey;
  const partisan=row.lost||row.peerDiscard;
  if(partisan){
   const illegal=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...command,id:'en090-forge',
    encounterChoices1070:{...choices,'omen-Lyra':'0:'+otherCard.uid}});
   assert.equal(illegal.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(illegal.data.reason,/each Hero must make their own The Deep Looks Back choice/i);
  }
  const accepted=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
  if(partisan){
   assert.equal(accepted.data.result.crownWhispersWaiting1061,true);
   assert.equal(accepted.data.exploration.pendingByHero.Aldric.crownWhispers1061.recipients[0][privateKey],undefined);
   const closed=once(peer.ws,'close');peer.close();await closed;
   peer=(await join('Lyra',ally.token)).player;
   const pendingFor=async client=>{
    const at=client.send('REQUEST_EXPLORATION_STATE',{});
    return (await client.wait(at,message=>message.type==='EXPLORATION_STATE')).data.pendingByHero.Aldric;
   };
   const offer=(await pendingFor(peer)).crownWhispers1061.recipients[0][privateKey];
   assert.deepEqual(offer.options.map(option=>option.label),['Quick Strike','Lose Inspired']);
   assert.equal(offer.options[0].value,'0:'+otherCard.uid);
   const reply={id:'en090-lyra-answer',encounterSerial33621:pending.encounterSerial33621,
    crownWhispersReply1061:{actor:'Aldric',token:offer.token,discard:row.lost?'alternative':offer.options[0].value}};
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',reply)).type,'EXPLORATION_COMMAND_REJECTED');
   const held=read();
   assert.deepEqual(held.game.encDiscard,[]);
   assert.deepEqual(held.game.heroHand,[ownerCard]);
   assert.deepEqual(held.game.lyraHand,[otherCard]);
   fs.mkdirSync(file+'.tmp');
   try{
    const rejected=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',reply);
    assert.equal(rejected.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(rejected.data.reason,/could not be saved/i);
    assert.deepEqual(read(),held);
   }finally{fs.rmdirSync(file+'.tmp');}
   const settled=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',reply);
   assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',reply)).data.duplicate,true);
  }
  const peerState=(await peer.canonical()).data;
  const game=peerState.game;
  if(row.emptyHands){
   assert.equal(accepted.data.result.crownWhispersWaiting1061,undefined);
   assert.equal(peerState.explorationAuthority3305.pendingByHero.Aldric,undefined);
   assert.deepEqual([game.heroHand,game.lyraHand,game.heroDiscard,game.lyraDiscard],[[],[],[],[]]);
   assert.deepEqual([statusRules.has(game,'Inspired'),statusRules.has(game.lyra,'Inspired')],[false,false]);
   assert.equal(game.partyLore1058,1);
   assert.equal(game.actions,before.game.actions);
   assert.deepEqual(game.encDiscard.map(card=>card.uid),['en090-original']);
   assert.deepEqual(read().game.encDiscard,game.encDiscard);
   return;
  }
  assert.equal(game.actions,before.game.actions);
  assert.equal(game.hp,before.game.hp);
  assert.equal(game.lyra.hp,before.game.lyra.hp);
  assert.deepEqual(game.heroHand,row.discard?[]:[ownerCard]);
  assert.deepEqual(game.heroDiscard,row.discard?[ownerCard]:[]);
  assert.deepEqual(game.lyraHand,row.peerDiscard?[]:[otherCard]);
  assert.deepEqual(game.lyraDiscard,row.peerDiscard?[otherCard]:[]);
  assert.equal(statusRules.has(game,'Guarded'),!row.battle);
  assert.equal(statusRules.has(game.lyra,'Guarded'),!row.battle);
  assert.equal(statusRules.has(game,'Inspired'),true);
  assert.equal(statusRules.has(game.lyra,'Inspired'),!row.lost);
  assert.deepEqual(game.encDeck,[]);
  assert.deepEqual(game.encDiscard.map(card=>card.uid),row.battle?[]:['en090-original']);
  assert.equal(game.partyLore1058,row.battle?0:1);
  if(row.entry)assert.equal(game.tiles['0,-1'].visited,true);
  const enemies=game.tiles['0,0'].enemies;
  assert.deepEqual(enemies.map(enemy=>enemy.workbookId),row.battle?['E104']:[]);
  if(!row.battle)return;
  const uid=enemies[0].roomEnemyId3301;
  const world=require('../public/enemy-world-v1074.js');
  const html=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
  const equipment=JSON.parse(html.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
  const baseAttack=Number(html.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
  let damage=0;
  for(let hit=0;hit<4;hit++){
   const trial=structuredClone((await peer.canonical()).data.game);
   const enemy=world.find(trial,uid)?.en;
   if(!enemy||enemy.hp<=0)break;
   const payment=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
   assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
   const weapon=equipment.find(item=>item.id===trial.equipped.Aldric.Weapon);
   assert.equal(weapon.id,'EQ008');
   const incoming=baseAttack+weapon.attack-Math.max(0,enemy.armor-2);
   const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:'en090-attack-'+hit};
   const beforeState=structuredClone(enemy.enemyState1074||{});
   const outcome=world.damageEnemy(trial,enemy,incoming,attack);
   const committed=await actor.rpc('COMBAT_COMMAND',null,{id:'en090-hit-'+hit,sourceHash1074:world.C.source.sha256,
    changes:[{enemyId:uid,hpDelta:-outcome.damage,remove:outcome.defeated}],
    enemyEvents1074:[{enemyId:uid,incoming,afterDamage:outcome.damage,beforeState,attack}]});
   assert.equal(committed.type,'COMBAT_COMMAND_ACK',committed.data.reason);
   damage+=outcome.damage;
   const saved=read().game;
   assert.deepEqual(saved.encDiscard.map(card=>card.uid),outcome.defeated?['en090-original']:[]);
   assert.equal(saved.partyLore1058,outcome.defeated?1:0);
  }
  assert.equal(damage,enemies[0].hp);
  const saved=(await peer.canonical()).data.game;
  assert.deepEqual(saved.encDiscard.map(card=>card.uid),['en090-original']);
  assert.equal(saved.partyLore1058,1);
 });
});

for(const row of [
 {title:'paid Severity 5 hides the second owner’s options until rejoin',severity:5,peerDiscard:true,rollback:true},
 {title:'paid Severity 6 with Wayglass skips Aldric only and preserves Lyra’s named choice',severity:6,waive:'Aldric'},
 {title:'paid Severity 6 with Wayglass skips Lyra only and settles Aldric’s exact card',severity:6,waive:'Lyra'},
 {title:'paid Severity 5 applies the empty-handed Hero’s damage without a private prompt',severity:5,emptyPeer:true},
])test('EN101 authenticated Mirage City '+row.title,
 {timeout:30000},async t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en101-own-choice-')),port=await freePort(),clients=[];
 const room='EN101-MIRAGE-OWN-CHOICE',file=path.join(directory,room+'.json'),tileKey='0,-1';
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(directory,{recursive:true,force:true});});
 const source=fs.readFileSync(path.join(__dirname,'../public/campaign56-3350.js'),'utf8');
 const registry=source.split('\n').find(line=>line.startsWith('const C56_LOCATIONS='));
 const locations=Object.fromEntries(JSON.parse(registry.slice(registry.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
 const startTile=locations.L213,destination=locations.L214;
 assert.ok(startTile.edges.N&&destination.edges.S&&destination.enc);
 assert.ok(startTile.can.includes(destination.terrain)&&destination.can.includes(startTile.terrain));
 const game=fixture();
 Object.assign(game.campaign,{instanceId32537:'en101-q062-individual-cost',currentQuest:'Q062',activeEvent:'WE021',
  questStatus:{Q062:'Available'},c6Sunfall:2});
 const actorCard={id:'H001-001',name:'Shield Bash',uid:'mirage-aldric-owned-copy',cost:1,speed:'Action'};
 const peerCard={id:'H002-001',name:'Quick Strike',uid:'mirage-lyra-owned-copy',cost:1,speed:'Action'};
 const physical={...regionalEncounterCards.catalog(game).find(card=>card.id==='EN101'),uid:'mirage-owner-choice-copy',fixedSeverity:row.severity};
 Object.assign(game,{actions:3,heroHand:[actorCard],lyraHand:row.emptyPeer?[]:[peerCard],partyLore1058:0,
  partyQuestItems:row.waive?[{id:'LT185',qty:1}]:[],activeEncounter320:null,
  encDeck:[physical],encDiscard:[],tiles:{'0,0':{...startTile,revealed:true,revealResolved:true,visited:true,enemies:[]},
   [tileKey]:{...destination,revealed:true,revealResolved:true,visited:false,enemies:[]}}});
 game.roomAuthority3300={version:'3.36.21',turnProtocol:'room-turn-owner-v2',round:1,phase:'Hero Phase',
  turnHero:'Aldric',started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},actions:{Aldric:3,Lyra:0},activationSeq:1};
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const world=require('../public/enemy-world-v1074.js');
 const resources=require('../public/party-resources-v1058.js');
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 async function join(hero,token){
  const client=await connect(port,room,hero);clients.push(client);
  const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
  await client.wait(at,message=>message.type==='ROOM_STATE');
  const credential=await client.wait(at,message=>message.type==='REJOIN_CREDENTIAL');
  return {client,token:credential.data.token};
 }
 child=await start(directory,port,{confirmListeningChild:true});
 const owner=await join('Aldric'),actor=owner.client;
 let recipient=await join('Lyra'),peer=recipient.client;
 const paid=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const entered=await actor.rpc('HERO_COMMAND',null,{sourceHash1074:world.C.source.sha256,
  changes:[{hero:'Aldric',to:{x:0,y:-1}}],enemyMoves1074:[
   {hero:'Aldric',fromKey:'0,0',toKey:tileKey,forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0},
  ]});
 assert.equal(entered.type,'HERO_COMMAND_ACK',entered.data.reason);
 const opened=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'mirage-private-draw',source:'First Visit',
  origin:{x:0,y:-1,hero:'Aldric',firstVisitTileKey:tileKey}});
 assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
 const view=(await actor.canonical()).data;
 const pending=view.explorationAuthority3305.pendingByHero.Aldric;
 assert.deepEqual([pending.card.uid,pending.source,pending.severity,pending.severityMode],[physical.uid,'First Visit',row.severity,'fixed']);
 assert.deepEqual([view.game.hero,view.game.actions,view.game.encDeck,view.game.encDiscard],
  [{x:0,y:-1},2,[],[]]);
 assert.equal(resources.balances(view.game).lore,0);
 assert.equal(world.M.hasPartyQuestItem(view.game,'LT185'),!!row.waive);

 // The browser previews the resolver’s own cost and the existing party waiver prompts.
 // Another player’s hand choices must come only from their credentialed room offer.
 const preview=choices=>regionalEncounterEffects.resolve(view.game,pending,choices,{room:true});
 const choices={};
 if(row.waive){
  assert.equal(preview(choices).choice?.key,'mirage-ignore-Aldric');
  choices['mirage-ignore-Aldric']=row.waive==='Aldric'?'yes':'no';
  if(row.waive==='Lyra'){
   assert.equal(preview(choices).choice?.key,'mirage-ignore-Lyra');
   choices['mirage-ignore-Lyra']='yes';
  }
 }
 if(row.waive!=='Aldric'){
  const own=preview(choices).choice;
  assert.equal(own?.key,'memory-Aldric');
  choices['memory-Aldric']='0:'+actorCard.uid;
  assert.deepEqual(own.options.map(option=>option.value),[choices['memory-Aldric'],'alternative']);
 }
 const wait=preview(choices);
 assert.equal(wait.choice,undefined,'The resolver must never receive the other Hero’s hand offer.');
 assert.ok(wait.game||wait.crownWhispers);
 const command={id:'mirage-private-actor-only',encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:choices};
 const hasRecipient=row.waive!=='Lyra'&&!row.emptyPeer;
 const before=read();
 const proxy=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...command,id:'mirage-proxy-discard',
  encounterChoices1070:{...choices,'memory-Lyra':'0:'+peerCard.uid}});
 assert.equal(proxy.type,'EXPLORATION_COMMAND_REJECTED');
 assert.match(proxy.data.reason,/each Hero must make their own Mirage City choice/i);
 assert.deepEqual(read(),before);
 if(row.rollback){
  fs.mkdirSync(file+'.tmp');
  try{
   const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
   assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
   assert.match(failed.data.reason,/Mirage City could not be saved/i);
   assert.deepEqual(read(),before);
  }finally{fs.rmdirSync(file+'.tmp');}
 }
 const waiting=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
 assert.equal(waiting.type,'EXPLORATION_COMMAND_ACK',waiting.data.reason);
 if(hasRecipient){
  const key=regionalEncounterEffects.crownWhispersPrivateKey;
  assert.equal(waiting.data.result.crownWhispersWaiting1061,true);
  assert.deepEqual(waiting.data.exploration.pendingByHero.Aldric.crownWhispers1061.recipients,[{hero:'Lyra',done:false}]);
  const waitingState=read();
  assert.equal(waitingState.explorationAuthority3305.pendingByHero.Aldric.card.uid,physical.uid);
  assert.deepEqual([waitingState.game.heroHand,waitingState.game.lyraHand,waitingState.game.encDiscard,
   resources.balances(waitingState.game).lore],[[actorCard],[peerCard],[],0]);
  const closed=once(peer.ws,'close');peer.close();await closed;
  recipient=await join('Lyra',recipient.token);peer=recipient.client;
  const pendingFor=async client=>{
   const at=client.send('REQUEST_EXPLORATION_STATE',{});
   return (await client.wait(at,message=>message.type==='EXPLORATION_STATE')).data.pendingByHero.Aldric;
  };
  const recipientOnly=(await pendingFor(peer)).crownWhispers1061.recipients[0][key];
  assert.deepEqual(recipientOnly.options,[{value:'0:'+peerCard.uid,label:'Quick Strike'},
   {value:'alternative',label:'Suffer 1 damage'}]);
  assert.equal((await pendingFor(actor)).crownWhispers1061.recipients[0][key],undefined);
  assert.equal((await pendingFor(peer)).crownWhispers1061[key],undefined);
  const reply={id:'mirage-lyra-answer',encounterSerial33621:pending.encounterSerial33621,
   crownWhispersReply1061:{actor:'Aldric',token:recipientOnly.token,discard:recipientOnly.options[row.peerDiscard?0:1].value}};
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',reply)).type,'EXPLORATION_COMMAND_REJECTED');
  const held=read();
  if(row.rollback){
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',reply);
    assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(failed.data.reason,/Mirage City could not be saved/i);
    assert.deepEqual(read(),held);
   }finally{fs.rmdirSync(file+'.tmp');}
  }
  const settled=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',reply);
  assert.equal(settled.type,'EXPLORATION_COMMAND_ACK',settled.data.reason);
  assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',reply)).data.duplicate,true);
 }else{
  assert.equal(waiting.data.result.crownWhispersWaiting1061,undefined);
  assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
 }
 const settled=read(),gameAfter=settled.game;
 assert.equal(settled.explorationAuthority3305.pendingByHero.Aldric,undefined);
 assert.deepEqual(gameAfter.encDiscard.map(card=>card.uid),[physical.uid]);
 assert.equal(resources.balances(gameAfter).lore,1);
 assert.deepEqual([gameAfter.actions,gameAfter.hp,gameAfter.lyra.hp,gameAfter.partyQuestItems],
  [2,game.hp,row.peerDiscard||row.waive==='Lyra'?game.lyra.hp:game.lyra.hp-1,game.partyQuestItems]);
 assert.deepEqual([gameAfter.heroHand,gameAfter.heroDiscard],row.waive==='Aldric'?[[actorCard],[]]:[[],[actorCard]]);
 assert.deepEqual([gameAfter.lyraHand,gameAfter.lyraDiscard],row.emptyPeer?[[],[]]:
  row.peerDiscard?[[],[peerCard]]:[[peerCard],[]]);
 assert.equal(gameAfter.tiles[tileKey].visited,true);
 const closed=once(actor.ws,'close');actor.close();await closed;
 const resumed=(await join('Aldric',owner.token)).client;
 const reopened=(await resumed.canonical()).data;
 assert.equal(reopened.explorationAuthority3305.pendingByHero.Aldric,undefined);
 assert.deepEqual([reopened.game.heroHand,reopened.game.heroDiscard,reopened.game.lyraHand,reopened.game.lyraDiscard,
  reopened.game.encDiscard,resources.balances(reopened.game).lore],
  [gameAfter.heroHand,gameAfter.heroDiscard,gameAfter.lyraHand,gameAfter.lyraDiscard,gameAfter.encDiscard,1]);
});

test('EN101 authenticated Mirage City Severity 4 saves the exact draw and discard once, without Lore',
 {timeout:30000},async t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en101-middle-')),port=await freePort(),clients=[];
 const room='EN101-MIRAGE-MIDDLE',file=path.join(directory,room+'.json'),tileKey='0,-1';
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(directory,{recursive:true,force:true});});
 const source=fs.readFileSync(path.join(__dirname,'../public/campaign56-3350.js'),'utf8');
 const registry=source.split('\n').find(line=>line.startsWith('const C56_LOCATIONS='));
 const locations=Object.fromEntries(JSON.parse(registry.slice(registry.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
 const game=fixture();
 Object.assign(game.campaign,{instanceId32537:'en101-q062-middle',currentQuest:'Q062',activeEvent:'WE021',
  questStatus:{Q062:'Available'},c6Sunfall:2});
 const held={id:'H001-001',name:'Shield Bash',uid:'mirage-held',cost:1,speed:'Action'};
 const draw={id:'H001-002',name:'Longsword Strike',uid:'mirage-first',cost:1,speed:'Action'};
 const fromDiscard={id:'H001-003',name:'Defensive Slash',uid:'mirage-recycled',cost:1,speed:'Action'};
 const peerCard={id:'H002-001',name:'Quick Strike',uid:'mirage-peer',cost:1,speed:'Action'};
 const physical={...regionalEncounterCards.catalog(game).find(card=>card.id==='EN101'),uid:'mirage-middle',fixedSeverity:4};
 Object.assign(game,{actions:3,heroHand:[held],heroDeck:[draw],heroDiscard:[fromDiscard],lyraHand:[peerCard],
  partyLore1058:2,activeEncounter320:null,encDeck:[physical],encDiscard:[],
  tiles:{'0,0':{...locations.L213,revealed:true,revealResolved:true,visited:true,enemies:[]},
   [tileKey]:{...locations.L214,revealed:true,revealResolved:true,visited:false,enemies:[]}}});
 game.roomAuthority3300={version:'3.36.21',turnProtocol:'room-turn-owner-v2',round:1,phase:'Hero Phase',
  turnHero:'Aldric',started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},actions:{Aldric:3,Lyra:0},activationSeq:1};
 fs.writeFileSync(file,JSON.stringify({state:{game,adventureStarted32723:true}}));
 const world=require('../public/enemy-world-v1074.js');
 const resources=require('../public/party-resources-v1058.js');
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const project=({game,explorationAuthority3305})=>({
  actions:game.actions,position:game.hero,lore:resources.balances(game).lore,
  hand:game.heroHand,deck:game.heroDeck,discard:game.heroDiscard,peerHand:game.lyraHand,
  stock:game.encDeck,used:game.encDiscard,visited:game.tiles[tileKey].visited,
  pending:explorationAuthority3305.pendingByHero.Aldric?.card.uid,
 });
 async function join(hero,token){
  const client=await connect(port,room,hero);clients.push(client);
  const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
  await client.wait(at,message=>message.type==='ROOM_STATE');
  const credential=await client.wait(at,message=>message.type==='REJOIN_CREDENTIAL');
  return {client,token:credential.data.token};
 }
 child=await start(directory,port,{confirmListeningChild:true});
 const owner=await join('Aldric'),peer=(await join('Lyra')).client;
 let actor=owner.client;
 const paid=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move'});
 assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
 const entered=await actor.rpc('HERO_COMMAND',null,{sourceHash1074:world.C.source.sha256,
  changes:[{hero:'Aldric',to:{x:0,y:-1}}],enemyMoves1074:[
   {hero:'Aldric',fromKey:'0,0',toKey:tileKey,forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0},
  ]});
 assert.equal(entered.type,'HERO_COMMAND_ACK',entered.data.reason);
 const opened=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'mirage-middle-draw',source:'First Visit',
  origin:{x:0,y:-1,hero:'Aldric',firstVisitTileKey:tileKey}});
 assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
 const pending=opened.data.result.pending;
 assert.deepEqual([pending.card.uid,pending.source,pending.severity],[physical.uid,'First Visit',4]);
 const before=project(read());
 assert.deepEqual(before,{actions:2,position:{x:0,y:-1},lore:2,hand:[held],deck:[draw],
  discard:[fromDiscard],peerHand:[peerCard],stock:[],used:[],visited:false,pending:physical.uid});
 const command={id:'mirage-middle-selected',encounterSerial33621:pending.encounterSerial33621,
  encounterChoices1070:{'memory-discard':'2:'+fromDiscard.uid}};
 const foreign=await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
 assert.equal(foreign.type,'EXPLORATION_COMMAND_REJECTED');
 const stale=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...command,id:'mirage-middle-stale',
  encounterChoices1070:{'memory-discard':'2:'+peerCard.uid}});
 assert.equal(stale.type,'EXPLORATION_COMMAND_REJECTED');
 assert.match(stale.data.reason,/invalid or stale choice/i);
 assert.deepEqual(project(read()),before);
 fs.mkdirSync(file+'.tmp');
 try{
  const failed=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
  assert.equal(failed.type,'EXPLORATION_COMMAND_REJECTED');
  assert.match(failed.data.reason,/Mirage City could not be saved/i);
  assert.deepEqual(project(read()),before);
  assert.deepEqual(project((await peer.canonical()).data),before);
 }finally{fs.rmdirSync(file+'.tmp');}
 const closed=once(actor.ws,'close');actor.close();await closed;
 actor=(await join('Aldric',owner.token)).client;
 assert.deepEqual(project((await actor.canonical()).data),before);
 const accepted=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command);
 assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
 assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',command)).data.duplicate,true);
 const after={...before,hand:[held,draw],deck:[],discard:[fromDiscard],used:[physical],visited:true,pending:undefined};
 assert.deepEqual(project(read()),after);
 assert.deepEqual(project((await peer.canonical()).data),after);
 t.diagnostic(JSON.stringify({before,after,foreignRejected:true,staleRejected:true,failedWriteRetried:true,rejoined:true,replayed:true}));
});

test('EN101 authentic Q062 paid Whispering Dunes First Visit preserves the exact Mirage City until the bound defeat saves',
 {timeout:30000},async t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en101-held-')),port=await freePort(),clients=[];
 const room='EN101-MIRAGE-HELD',file=path.join(directory,room+'.json');
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(directory,{recursive:true,force:true});});
 const source=fs.readFileSync(path.join(__dirname,'../public/campaign56-3350.js'),'utf8');
 const registry=source.split('\n').find(line=>line.startsWith('const C56_LOCATIONS='));
 const locations=Object.fromEntries(JSON.parse(registry.slice(registry.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
 const startTile=locations.L213,destination=locations.L214,tileKey='0,-1';
 assert.ok(startTile.edges.N&&destination.edges.S&&destination.enc);
 assert.ok(startTile.can.includes(destination.terrain)&&destination.can.includes(startTile.terrain));
 const game=fixture();
 Object.assign(game.campaign,{instanceId32537:'en101-q062-physical',currentQuest:'Q062',activeEvent:'WE021',
  questStatus:{Q062:'Available'},c6Sunfall:2});
 const physical={...regionalEncounterCards.catalog(game).find(card=>card.id==='EN101'),uid:'paid-mirage-city-copy',fixedSeverity:7};
 const prior={...regionalEncounterCards.catalog(game).find(card=>card.id==='EN091'),uid:'earlier-encounter'};
 assert.equal(physical.name,'Mirage City');
 Object.assign(game,{actions:4,partyLore1058:0,activeEncounter320:null,encDeck:[physical],encDiscard:[prior],
  tiles:{'0,0':{...startTile,revealed:true,revealResolved:true,visited:true,enemies:[]},
   [tileKey]:{...destination,revealed:true,revealResolved:true,visited:false,enemies:[]}}});
 game.equipped.Aldric.Weapon='EQ008';
 game.roomAuthority3300={version:'3.36.21',turnProtocol:'room-turn-owner-v2',round:1,phase:'Hero Phase',
  turnHero:'Aldric',started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},actions:{Aldric:4,Lyra:0},activationSeq:1};
 const write=state=>fs.writeFileSync(file,JSON.stringify({state}));
 write({game,adventureStarted32723:true});
 const world=require('../public/enemy-world-v1074.js');
 const resources=require('../public/party-resources-v1058.js');
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 const weapon=JSON.parse(html.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]).find(item=>item.id==='EQ008');
 const baseAttack=Number(html.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state;
 const projection=({game,explorationAuthority3305})=>({actions:game.actions,position:game.hero,
  lore:resources.balances(game).lore,deck:game.encDeck,discard:game.encDiscard,enemies:game.tiles[tileKey].enemies,
  battles:game.partyResourceSources1058?.battles??{},pending:explorationAuthority3305?.pendingByHero.Aldric});
 async function join(hero,token){
  const client=await connect(port,room,hero);clients.push(client);
  const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
  await client.wait(at,message=>message.type==='ROOM_STATE');
  const credential=await client.wait(at,message=>message.type==='REJOIN_CREDENTIAL');
  return {client,token:credential.data.token};
 }
 async function reopen(owner,hero){
  const closed=once(owner.client.ws,'close');owner.client.close();await closed;
  return join(hero,owner.token);
 }
 child=await start(directory,port,{confirmListeningChild:true});
 let owner=await join('Aldric');
 const peer=await join('Lyra');
 const begin=await owner.client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,reason:'move'});
 assert.equal(begin.type,'TURN_COMMAND_ACK',begin.data.reason);
 const entered=await owner.client.rpc('HERO_COMMAND',null,{sourceHash1074:world.C.source.sha256,
  changes:[{hero:'Aldric',to:{x:0,y:-1}}],enemyMoves1074:[
   {hero:'Aldric',fromKey:'0,0',toKey:tileKey,forced:false,ordinaryPaid1061:true,surcharge:0,entryHpDelta:0},
  ]});
 assert.equal(entered.type,'HERO_COMMAND_ACK',entered.data.reason);
 assert.deepEqual(projection(read()).position,{x:0,y:-1});assert.equal(projection(read()).actions,3);
 const drawn=await owner.client.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'mirage-paid-draw',source:'First Visit',
  origin:{x:0,y:-1,hero:'Aldric',firstVisitTileKey:tileKey}});
 assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
 const pending=drawn.data.result.pending,serial=pending.encounterSerial33621;
 assert.equal(pending.card.uid,physical.uid);assert.equal(pending.severity,7);assert.equal(pending.severityMode,'fixed');
 const resolve={id:'mirage-hold-for-battle',encounterSerial33621:serial,encounterChoices1070:{}};
 assert.equal((await peer.client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).type,'EXPLORATION_COMMAND_REJECTED');
 const accepted=await owner.client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve);
 assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
 assert.equal((await owner.client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
 const held=projection(read()),uid=held.enemies[0].roomEnemyId3301;
 assert.equal(held.pending,undefined);assert.equal(held.lore,0);assert.deepEqual(held.deck,[]);
 assert.deepEqual(held.discard.map(card=>card.uid),[prior.uid]);
 assert.deepEqual(held.enemies.map(enemy=>[enemy.workbookId,enemy.hp]),[['E110',13]]);
 assert.equal(held.battles[serial].card.uid,physical.uid);assert.deepEqual(held.battles[serial].remaining,[uid]);
 owner=await reopen(owner,'Aldric');
 assert.deepEqual(projection((await owner.client.canonical()).data),held);
 const claim=await owner.client.rpc('TURN_COMMAND','CLAIM_TURN');
 assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
 assert.equal(projection(read()).actions,held.actions);
 const hitAmounts=[];
 let failedWriteRetried=false,finalCommand;
 for(let index=0;index<3;index++){
  const trial=structuredClone((await peer.client.canonical()).data.game),enemy=world.find(trial,uid)?.en;
  if(!enemy||enemy.hp<=0)break;
  const payment=await owner.client.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
  assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
  const incoming=baseAttack+weapon.attack-Math.max(0,enemy.armor-2);
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:'mirage-stalker-hit-'+index};
  const beforeState=structuredClone(enemy.enemyState1074||{}),outcome=world.damageEnemy(trial,enemy,incoming,attack);
  const command={id:'mirage-paid-hit-'+index,sourceHash1074:world.C.source.sha256,
   changes:[{enemyId:uid,hpDelta:-outcome.damage,remove:outcome.defeated}],
   enemyEvents1074:[{enemyId:uid,incoming,afterDamage:outcome.damage,beforeState,attack}]};
  if(outcome.defeated){
   const afterPayment=projection(read());
   fs.mkdirSync(file+'.tmp');
   try{
    const failed=await owner.client.rpc('COMBAT_COMMAND',null,command);
    assert.equal(failed.type,'COMBAT_COMMAND_REJECTED',failed.data.reason);
    assert.match(failed.data.reason,/could not be saved/i);
    assert.deepEqual(projection(read()),afterPayment);
    assert.deepEqual(projection((await peer.client.canonical()).data),afterPayment);
   }finally{fs.rmdirSync(file+'.tmp');}
   failedWriteRetried=true;finalCommand=command;
  }
  const committed=await owner.client.rpc('COMBAT_COMMAND',null,command);
  assert.equal(committed.type,'COMBAT_COMMAND_ACK',committed.data.reason);
  hitAmounts.push(outcome.damage);
  const observed=projection(read());
  assert.equal(observed.lore,outcome.defeated?1:0);
  assert.deepEqual(observed.discard.map(card=>card.uid),outcome.defeated?[prior.uid,physical.uid]:[prior.uid]);
 }
 assert.equal(hitAmounts.reduce((total,damage)=>total+damage,0),13);
 assert.ok(failedWriteRetried);
 const paid=projection(read());
 assert.equal(paid.lore,1);assert.equal(paid.enemies.length,0);assert.deepEqual(paid.battles,{});
 assert.deepEqual(paid.discard.map(card=>card.uid),[prior.uid,physical.uid]);
 assert.equal((await owner.client.rpc('COMBAT_COMMAND',null,finalCommand)).data.duplicate,true);
 assert.deepEqual(projection((await peer.client.canonical()).data),paid);
 owner=await reopen(owner,'Aldric');
 assert.deepEqual(projection((await owner.client.canonical()).data),paid);
 t.diagnostic(JSON.stringify({quest:'Q062',movement:['L213','L214'],severity:7,uid,cardUid:physical.uid,
  realHitAmounts:hitAmounts,battleHeld:true,lore:paid.lore,failedWriteRetried,rejoined:true,replayed:true}));
});

for(const boundPoisoned of [true,false])test(
 `EN101 authenticated Enemy-phase Poisoned defeat ${boundPoisoned?'settles the bound card and Lore':'keeps the held card when another E110 dies'}`,
 {timeout:22000},async t=>{
 const world=require('../public/enemy-world-v1074.js');
 const resources=require('../public/party-resources-v1058.js');
 const canonicalEnemies=require('../server/encounter-core-enemies-v1070.js');
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-en101-verified-phase-')),port=await freePort(),clients=[];
 const room='EN101-MIRAGE-PHASE',file=path.join(directory,room+'.json'),serial=1;
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(directory,{recursive:true,force:true});});
 const source=fs.readFileSync(path.join(__dirname,'../public/campaign56-3350.js'),'utf8');
 const registry=source.split('\n').find(line=>line.startsWith('const C56_LOCATIONS='));
 const locations=JSON.parse(registry.slice(registry.indexOf('=')+1,-1));
 const [location,glass]=['L214','L213'].map(id=>locations.find(tile=>tile.id===id));
 const g=fixture();
 Object.assign(g.campaign,{instanceId32537:'en101-phase-custody',currentQuest:'Q062',activeEvent:'WE021',
  questStatus:{Q062:'Available'},c6Sunfall:2});
 const [physical,previous]=['EN101','EN091'].map(id=>({
  ...regionalEncounterCards.catalog(g).find(card=>card.id===id),uid:'phase-physical-'+id,
 }));
 g.encDeck=[];g.encDiscard=[previous];g.partyLore1058=0;g.activeEncounter320=null;
 g.tiles={'0,0':{...location,revealed:true,revealResolved:true,visited:true,enemies:[]}};
 const encounter=regionalEncounterEffects.resolve(g,{kind:'encounter',card:physical,hero:'Aldric',source:'First Visit',
  severity:7,encounterSerial33621:serial,origin:{x:0,y:0}}, {},{room:true,makeEnemy:id=>structuredClone(canonicalEnemies[id])});
 assert.equal(encounter.error,undefined);
 const saved=encounter.game,boundId=encounter.result.spawned[0].roomEnemyId;
 const unrelatedId='phase-other-mirage-stalker';
 const bound=world.find(saved,boundId).en;
 assert.equal(bound.hp,13);
 bound.hp=1;
 if(boundPoisoned)bound.conditions=['Poisoned'];
 else{
  // The bystander is a distinct same-profile opponent in a visited nearby Location.
  assert.ok(location.edges.E&&glass.edges.W);
  saved.tiles['1,0']={...glass,revealed:true,visited:true,
   enemies:[{...structuredClone(canonicalEnemies.E110),hp:1,roomEnemyId3301:unrelatedId,conditions:['Poisoned']}]};
 }
 fs.writeFileSync(file,JSON.stringify({state:{game:saved,adventureStarted32723:true}}));
 const proj=game=>({round:game.round,lore:resources.balances(game).lore,deck:game.encDeck.map(card=>card.uid),
  discard:game.encDiscard.map(card=>card.uid),battle:game.partyResourceSources1058.battles[serial]??null,
  boundHp:world.find(game,boundId,false)?.en.hp??null,unrelatedHp:world.find(game,unrelatedId,false)?.en.hp??null});
 const peek=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 async function join(hero,token){
  const client=await connect(port,room,hero);clients.push(client);
  const at=client.send('JOIN',token?{rejoinToken3321:token}:{});
  await client.wait(at,message=>message.type==='ROOM_STATE');
  const credential=(await client.wait(at,message=>message.type==='REJOIN_CREDENTIAL')).data.token;
  return {client,credential};
 }
 child=await start(directory,port,{confirmListeningChild:true});
 const leader=await join('Aldric'),peer=await join('Lyra'),actor=leader.client,other=peer.client;
 assert.deepEqual(proj(peek()).discard,[previous.uid]);
 assert.equal(proj(peek()).battle.card.uid,physical.uid);
 const turn=async(client,op)=>{
  const result=await client.rpc('TURN_COMMAND',op,{round:1});assert.equal(result.type,'TURN_COMMAND_ACK',result.data.reason);
 };
 await turn(actor,'CLAIM_TURN');await turn(actor,'PASS');await turn(other,'CLAIM_TURN');
 const marks=[actor.messages.length,other.messages.length];
 await turn(other,'PASS');
 const job=(await Promise.race([actor.wait(marks[0],message=>message.type==='ROUND_RESOLVE'),
  other.wait(marks[1],message=>message.type==='ROUND_RESOLVE')])).data;
 const worker=job.resolverRole==='Aldric'?actor:other;
 const state=structuredClone((await worker.canonical()).data),next=state.game;
 next.phase='Enemy Phase';
 const tickId=boundPoisoned?boundId:unrelatedId;
 const defeated=world.find(next,tickId,false);
 const tick=statusRules.start(defeated.en,{token:'mirage-periodic:'+job.token,round:job.round,maxHp:13});
 assert.equal(tick.alive,false);
 assert.deepEqual(tick.events.filter(event=>event.kind==='damage'),[{status:'Poisoned',kind:'damage',amount:1}]);
 next.tiles[defeated.key].enemies=next.tiles[defeated.key].enemies.filter(enemy=>enemy!==defeated.en);
 Object.assign(next,{round:job.round+1,phase:'Hero Phase',passedHeroes32521:{}});
 const message={token:job.token,phaseTxnId:job.phaseTxnId,beforeDigest:job.beforeDigest,fromRound:job.round,state};
 const submit=()=>worker.wait(worker.send('ROUND_RESOLVE_RESULT',message),packet=>/^ROUND_RESOLVE_(ACK|REJECTED)$/.test(packet.type));
 const held=proj(peek());
 if(boundPoisoned){
  fs.mkdirSync(file+'.tmp');
  try{
   const failure=await submit();
   assert.equal(failure.type,'ROUND_RESOLVE_REJECTED');
   assert.match(failure.data.reason,/Mirage City.*could not be saved/i);
   assert.deepEqual(proj(peek()),held);
   assert.deepEqual(proj((await other.canonical()).data.game),held);
  }finally{fs.rmdirSync(file+'.tmp');}
 }
 const accepted=await submit();
 assert.equal(accepted.type,'ROUND_RESOLVE_ACK',accepted.data.reason);
 assert.equal((await submit()).type,'ROUND_RESOLVE_REJECTED');
 const settled=proj(peek());
 const expected={...held,round:2,lore:Number(boundPoisoned),discard:boundPoisoned?[previous.uid,physical.uid]:[previous.uid],
  battle:boundPoisoned?null:held.battle,boundHp:boundPoisoned?null:1,unrelatedHp:null};
 assert.deepEqual(settled,expected);
 assert.deepEqual(proj((await other.canonical()).data.game),expected);
 const closed=once(other.ws,'close');other.close();await closed;
 const reopened=await join('Lyra',peer.credential);
 assert.deepEqual(proj((await reopened.client.canonical()).data.game),expected);
 t.diagnostic(JSON.stringify({quest:'Q062',location:'L214',stage:'authenticated Enemy Phase',boundId,tickId,
  physicalUid:physical.uid,lore:settled.lore,held:!!settled.battle,rollback:boundPoisoned,replayed:true,rejoined:true}));
});

test('LT083 hosted Spider Nest settles the real First Visit Scout Patrol before its one Wrapped Remains roll',
 {timeout:20000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-l008-wrapped-remains-')),port=await freePort(),clients=[];
 const g=fixture(),room='SPIDER-NEST-WRAPPED-REMAINS',file=path.join(dir,room+'.json');
 const tileKey='1,0',item='LT083',untouched='LT031',openingGold=g.gold;
 const printed=regionalEncounterCards.catalog({campaign:{currentQuest:'Q003'}}).find(card=>card.id==='EN003');
 Object.assign(g.campaign,{currentQuest:'Q003',activeEvent:'WE001',questStatus:{Q003:'Available'}});
 Object.assign(g,{activeHero:'Lyra',activeEncounter320:null,lyra:{...g.lyra,x:1,actions:3},
  encDeck:[{...printed,fixedSeverity:2,uid:'spider-nest-patrol'}],encDiscard:[],lootDeck:[untouched,item]});
 g.tiles={
  '0,0':{id:'L002',name:'Dense Woods',terrain:'Forest',visited:true,edges:{E:1},enemies:[]},
  [tileKey]:{id:'L008',name:'Spider Nest',terrain:'Forest',type:'Beast Lair',traits:['Outdoor','Beast Lair'],
   revealed:true,revealResolved:true,visited:false,enc:true,encounterLevel:2,edges:{W:1},enemies:[]},
 };
 let child;
 const join=async(hero,token)=>{
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',token?{rejoinToken3321:token}:{}),event=>event.type==='ROOM_STATE');
  return socket;
 };
 const roomGame=async socket=>(await socket.canonical()).data.game;
 const saved=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
 const accepted=reply=>{assert.match(reply.type,/_ACK$/,reply.data.reason);return reply.data;};
 try{
  // Resume a legal revealed Nest with a living entrant and unclaimed First Visit.
  // The production Quest pools do not yet place this optional Location.
  fs.writeFileSync(file,JSON.stringify({state:{game:g,adventureStarted32723:true}}));
  child=await start(dir,port,{confirmListeningChild:true});
  let entrant=await join('Lyra');
  const peer=await join('Aldric');
  const {token}=(await entrant.wait(0,message=>message.type==='REJOIN_CREDENTIAL')).data;
  accepted(await entrant.rpc('TURN_COMMAND','CLAIM_TURN'));
  const before=await roomGame(peer);
  const draw=accepted(await entrant.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'First Visit',origin:{x:1,y:0}}));
  const serial=draw.result.pending.encounterSerial33621;
  assert.equal(draw.result.pending.card.id,'EN003');
  const settled=accepted(await entrant.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{encounterSerial33621:serial}));
  assert.equal(settled.result.firstVisitCache1061?.stage,'waiting');
  const blocked=await roomGame(peer);
  const [enemy]=blocked.tiles[tileKey].enemies;
  assert.equal(enemy.workbookId,'E004');
  assert.equal(blocked.firstVisitCaches1061.entries.L008.roll,undefined);
  assert.deepEqual(blocked.lootDeck,[untouched,item]);
  assert.equal(blocked.gold,openingGold);
  assert.equal(blocked.lyra.actions,before.lyra.actions);
  accepted(await entrant.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true}));
  const defeat={id:'spider-nest-wrapped-remains-defeat',
   changes:[{enemyId:enemy.roomEnemyId3301,hpDelta:-enemy.hp,remove:true}]};
  fs.mkdirSync(file+'.tmp');
  try{
   const failure=await entrant.rpc('COMBAT_COMMAND',null,defeat);
   assert.equal(failure.type,'COMBAT_COMMAND_REJECTED');
   assert.match(failure.data.reason,/Encounter combat could not be saved/);
   const rolledBack=await roomGame(peer);
   assert.equal(rolledBack.firstVisitCaches1061.entries.L008.stage,'waiting');
   assert.equal(rolledBack.firstVisitCaches1061.entries.L008.roll,undefined);
   assert.deepEqual(rolledBack.tiles[tileKey].enemies,[enemy]);
   assert.deepEqual(rolledBack.lootDeck,blocked.lootDeck);
   assert.equal(rolledBack.gold,openingGold);
   assert.equal(rolledBack.lyra.actions,before.lyra.actions-1);
  }finally{fs.rmdirSync(file+'.tmp');}
  const win=accepted(await entrant.rpc('COMBAT_COMMAND',null,defeat));
  const [siteReward]=win.firstVisitCaches1061;
  const {roll,reward}=siteReward;
  assert.ok(Number.isSafeInteger(roll)&&roll>=1&&roll<=6);
  assert.deepEqual(reward,{name:'Wrapped Remains',roll,choice:roll>=3?'loot':'none',itemIds:roll>=3?[item]:[],
   ...(roll===6?{gold:25}:{})});
  const verify=actual=>{
   assert.deepEqual(actual.firstVisitCaches1061.entries.L008,siteReward);
   assert.equal(siteReward.hero,'Lyra');
   assert.equal(siteReward.stage,'resolved');
   assert.deepEqual(actual.lootDeck,roll>=3?[untouched]:[untouched,item]);
   assert.deepEqual(actual.inventory.Aldric,[]);
   assert.deepEqual(actual.inventory.Lyra.map(({id,qty})=>[id,qty]),roll>=3?[[item,1]]:[]);
   assert.equal(actual.gold,openingGold+10+(roll===6?25:0));
   assert.equal(actual.lyra.actions,before.lyra.actions-1);
   assert.equal(actual.encDiscard.filter(card=>card.uid==='spider-nest-patrol').length,1);
  };
  verify(saved());verify(await roomGame(peer));
  assert.equal(accepted(await entrant.rpc('COMBAT_COMMAND',null,defeat)).duplicate,true);
  const disconnected=once(entrant.ws,'close');entrant.close();await disconnected;
  entrant=await join('Lyra',token);
  verify(await roomGame(entrant));
  await stop(child);child=await start(dir,port,{confirmListeningChild:true});
  entrant=await join('Lyra',token);
  verify(await roomGame(entrant));
  t.diagnostic(JSON.stringify({roll,reward,rejoined:true,restarted:true}));
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EN060 and EN075 authenticate finale Travel suppression and the actual spawned Enemy’s Lore',{timeout:35000},async t=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../public/campaign34-3340.js'),'utf8');
 const registry=source.split('\n').find(line=>line.startsWith('const C34_LOCATIONS='));
 const locations=Object.fromEntries(JSON.parse(registry.slice(registry.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
 const cases=[
  {id:'EN060',quest:'Q030',event:'WE010',location:'L107',enemyId:'E063',enemyHp:14,lost:'Inspired'},
  {id:'EN075',quest:'Q043',event:'WE015',location:'L148',enemyId:'E085',enemyHp:18,lost:'Guarded'},
  ...['L122','L123','L124'].map(location=>({id:'EN060',quest:location==='L124'?'Q036':'Q035',event:'WE012',location})),
  ...['L159','L160','L161'].map(location=>({id:'EN075',quest:location==='L161'?'Q048':'Q047',event:'WE016',location})),
 ];
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-omens-finale-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(directory,{recursive:true,force:true});});
 const resources=require('../public/party-resources-v1058.js');
 const world=require('../public/enemy-world-v1074.js');
 const html=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(html.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
 const baseAttack=Number(html.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const weapon=equipment.find(item=>item.id==='EQ008');
 for(const row of cases){
  const game=fixture(),room=`OMEN-${row.location}`;
  Object.assign(game.campaign,{currentQuest:row.quest,activeEvent:row.event,questStatus:{[row.quest]:'Available'},c3Instability:2,c4Blight:2});
  const card=regionalEncounterCards.catalog(game).find(card=>card.id===row.id);
  assert.ok(card);
  assert.ok(locations[row.location]);
  Object.assign(game,{actions:4,partyLore1058:0,conditions:['Guarded','Inspired'],activeEncounter320:null,
   encDeck:[{...card,uid:'held-omen',fixedSeverity:7}],encDiscard:[],
   tiles:{'0,0':{...locations[row.location],visited:true,revealed:true,enemies:[]}}});
  game.lyra.conditions=['Guarded','Inspired'];game.equipped.Aldric.Weapon=weapon.id;
  game.roomAuthority3300={version:'3.36.21',turnProtocol:'room-turn-owner-v2',round:1,phase:'Hero Phase',
   turnHero:'Aldric',started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},
   actions:{Aldric:4,Lyra:0},activationSeq:1};
  fs.writeFileSync(path.join(directory,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
 }
 child=await start(directory,port,{confirmListeningChild:true});
 for(const row of cases)await t.test(`${row.id} ${row.location} ${row.enemyId?'bound Lore':'suppression'}`,async()=>{
  const room=`OMEN-${row.location}`,file=path.join(directory,room+'.json');
  const read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  const actor=await connect(port,room,'Aldric'),peer=await connect(port,room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer]){
   const start=client.send('JOIN',{});
   await client.wait(start,packet=>packet.type==='ROOM_STATE');
   await client.wait(start,packet=>packet.type==='REJOIN_CREDENTIAL');
  }
  const encounterState=game=>({actions:game.actions,deck:game.encDeck,discard:game.encDiscard,
   active:game.activeEncounter320,lore:resources.balances(game).lore,occupants:game.tiles['0,0'].enemies});
  const before=encounterState(read());
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'auth-omen-draw',source:'Travel',origin:{x:0,y:0}});
  if(!row.enemyId){
   assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED',draw.data.reason);
   assert.match(draw.data.reason,/no random Travel Encounter/i);
   assert.deepEqual(encounterState(read()),before);
   return;
  }
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending;
  assert.equal(pending.card.uid,'held-omen');assert.equal(pending.severity,7);
  const accepted=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id:'auth-omen-resolve',encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:{}});
  assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
  const start=read(),target=start.tiles['0,0'].enemies[0],uid=target.roomEnemyId3301;
  assert.equal(target.workbookId,row.enemyId);assert.equal(target.hp,row.enemyHp);
  assert.equal(statusRules.has(start,row.lost),false);assert.equal(statusRules.has(start.lyra,row.lost),false);
  const preserved=row.lost==='Inspired'?'Guarded':'Inspired';
  assert.equal(statusRules.has(start,preserved),true);assert.equal(statusRules.has(start.lyra,preserved),true);
  assert.deepEqual(start.encDiscard.map(card=>card.uid),['held-omen']);
  assert.equal(resources.balances(start).lore,0);
  assert.deepEqual(Object.values(start.partyResourceSources1058.battles).flatMap(battle=>battle.remaining),[uid]);
  let damage=0;
  for(let hit=0;hit<4;hit++){
   const trial=structuredClone((await peer.canonical()).data.game),enemy=world.find(trial,uid)?.en;
   if(!enemy||enemy.hp<=0)break;
   const payment=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
   assert.equal(payment.type,'TURN_COMMAND_ACK',payment.data.reason);
   const incoming=baseAttack+weapon.attack-Math.max(0,enemy.armor-2);
   const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:`omen-hit-${hit}`};
   const beforeState=structuredClone(enemy.enemyState1074||{}),outcome=world.damageEnemy(trial,enemy,incoming,attack);
   const committed=await actor.rpc('COMBAT_COMMAND',null,{id:`auth-omen-hit-${hit}`,sourceHash1074:world.C.source.sha256,
    changes:[{enemyId:uid,hpDelta:-outcome.damage,remove:outcome.defeated}],
    enemyEvents1074:[{enemyId:uid,incoming,afterDamage:outcome.damage,beforeState,attack}]});
   assert.equal(committed.type,'COMBAT_COMMAND_ACK',committed.data.reason);
   damage+=outcome.damage;
   assert.equal(resources.balances(read()).lore,outcome.defeated?1:0);
  }
  assert.equal(damage,row.enemyHp);
  for(const settled of [read(),(await peer.canonical()).data.game]){
   assert.deepEqual(settled.encDiscard.map(card=>card.uid),['held-omen']);
   assert.equal(resources.balances(settled).lore,1);
   assert.equal(world.find(settled,uid),null);
  }
 });
});

test('EN050 authentic Heartbeat Travel binds Lore to the actual Runic Sentry',{timeout:25000},async t=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../public/campaign34-3340.js'),'utf8');
 const registry=source.split('\n').find(line=>line.startsWith('const C34_LOCATIONS='));
 const locations=Object.fromEntries(JSON.parse(registry.slice(registry.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
 const cases=[
  {room:'HEARTBEAT-NEAREST',severity:5,instability:5,destination:'1,1'},
  {room:'HEARTBEAT-FALLBACK',severity:6,instability:6,blocked:true,destination:'0,0'},
  {room:'HEARTBEAT-HIGH',severity:7,instability:8,destination:'0,0',clearsInspired:true},
 ];
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'asc-heartbeat-lore-')),port=await freePort(),clients=[];
 let child;
 t.after(async()=>{for(const client of clients)client.close();await stop(child);fs.rmSync(directory,{recursive:true,force:true});});
 const resources=require('../public/party-resources-v1058.js'),world=require('../public/enemy-world-v1074.js');
 const html=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(html.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
 const baseAttack=Number(html.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const weapon=equipment.find(item=>item.id==='EQ008');
 const tile=(id,edges,visible=true)=>({...locations[id],edges,revealed:visible,faceDown:!visible,visited:visible,enemies:[]});
 for(const row of cases){
  const game=fixture();
  Object.assign(game.campaign,{currentQuest:'Q027',activeEvent:'WE009',questStatus:{Q027:'Available'},c3Instability:row.instability});
  const card=regionalEncounterCards.catalog(game).find(card=>card.id==='EN050');
  assert.ok(card);
  Object.assign(game,{actions:4,partyLore1058:0,conditions:['Guarded','Inspired'],activeEncounter320:null,
   encDeck:[{...card,uid:'heartbeat-exact',fixedSeverity:row.severity}],encDiscard:[],tiles:{
    '0,0':tile('L095',{N:1,E:1}),
    '0,-1':tile('L098',{S:1},false),
    '1,0':tile('L099',{W:1,S:row.blocked?{blocked:true}:1}),
    '1,1':tile('L100',{N:1}),
   }});
  game.lyra.conditions=['Guarded','Inspired'];game.equipped.Aldric.Weapon=weapon.id;
  game.roomAuthority3300={version:'3.36.21',turnProtocol:'room-turn-owner-v2',round:1,phase:'Hero Phase',
   turnHero:'Aldric',started:{Aldric:true,Lyra:false},startSeqByHero:{Aldric:1,Lyra:0},actions:{Aldric:4,Lyra:0},activationSeq:1};
  fs.writeFileSync(path.join(directory,row.room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
 }
 child=await start(directory,port,{confirmListeningChild:true});
 for(const row of cases)await t.test(`Severity ${row.severity} ${row.destination==='0,0'?'local bound Lore':'nearest legal Forge'}`,async()=>{
  const file=path.join(directory,row.room+'.json'),read=()=>JSON.parse(fs.readFileSync(file,'utf8')).state.game;
  const actor=await connect(port,row.room,'Aldric'),peer=await connect(port,row.room,'Lyra');clients.push(actor,peer);
  for(const client of [actor,peer]){
   const start=client.send('JOIN',{});
   await client.wait(start,packet=>packet.type==='ROOM_STATE');
   await client.wait(start,packet=>packet.type==='REJOIN_CREDENTIAL');
  }
  const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{id:'heartbeat-draw',source:'Travel',origin:{x:0,y:0}});
  assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
  const pending=draw.data.result.pending;
  assert.equal(pending.card.uid,'heartbeat-exact');assert.equal(pending.severity,row.severity);
  const resolve=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{id:'heartbeat-resolve',encounterSerial33621:pending.encounterSerial33621,encounterChoices1070:{}});
  assert.equal(resolve.type,'EXPLORATION_COMMAND_ACK',resolve.data.reason);
  const opened=read(),enemies=Object.entries(opened.tiles).flatMap(([key,tile])=>tile.enemies.map(enemy=>({key,enemy})));
  assert.equal(enemies.length,1);assert.equal(enemies[0].key,row.destination);
  const {enemy}=enemies[0],uid=enemy.roomEnemyId3301,hp=row.instability>=6?18:17;
  assert.equal(enemy.workbookId,'E055');assert.deepEqual([enemy.hp,enemy.max],[hp,hp]);
  assert.equal(resources.balances(opened).lore,0);
  assert.deepEqual(opened.encDiscard.map(card=>card.uid),['heartbeat-exact']);
  assert.deepEqual(Object.values(opened.partyResourceSources1058.battles).flatMap(battle=>battle.remaining),[uid]);
  for(const hero of [opened,opened.lyra]){
   assert.equal(statusRules.has(hero,'Inspired'),!row.clearsInspired);
   assert.equal(statusRules.has(hero,'Guarded'),true);
  }
  if(row.destination!=='0,0')return;
  let damage=0;
  for(let hit=0;hit<4;hit++){
   const trial=structuredClone((await peer.canonical()).data.game),target=world.find(trial,uid)?.en;
   if(!target||target.hp<=0)break;
   const paid=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
   assert.equal(paid.type,'TURN_COMMAND_ACK',paid.data.reason);
   const incoming=baseAttack+weapon.attack-Math.max(0,target.armor-2);
   const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',eventId:`heartbeat-hit-${hit}`};
   const beforeState=structuredClone(target.enemyState1074||{}),result=world.damageEnemy(trial,target,incoming,attack);
   const hitCommand={id:`auth-heartbeat-hit-${hit}`,sourceHash1074:world.C.source.sha256,
    changes:[{enemyId:uid,hpDelta:-result.damage,remove:result.defeated}],
    enemyEvents1074:[{enemyId:uid,incoming,afterDamage:result.damage,beforeState,attack}]};
   const accepted=await actor.rpc('COMBAT_COMMAND',null,hitCommand);
   assert.equal(accepted.type,'COMBAT_COMMAND_ACK',accepted.data.reason);
   damage+=result.damage;
   assert.equal(resources.balances(read()).lore,result.defeated?1:0);
   if(result.defeated){
    const repeat=await actor.rpc('COMBAT_COMMAND',null,hitCommand);
    assert.equal(repeat.type,'COMBAT_COMMAND_ACK',repeat.data.reason);
    assert.equal(resources.balances(read()).lore,1);
   }
  }
  assert.equal(damage,hp);
  for(const settled of [read(),(await peer.canonical()).data.game]){
   assert.deepEqual(settled.encDiscard.map(card=>card.uid),['heartbeat-exact']);
   assert.equal(resources.balances(settled).lore,1);
   assert.equal(world.find(settled,uid),null);
  }
 });
});

test('EN047 authenticated Ironspine draw preserves its roster and one durable victory choice',{timeout:60000},async t=>{
 const rows=[
  {room:'NEST-MATERIAL',severity:1,firstVisit:true,instability:6,expected:[['E051',11]],reward:'loot',ironCap:true},
  {room:'NEST-GOLD',severity:2,instability:5,expected:[['E051',10]],reward:'gold',stock:['LT001','LT041','LT117']},
  {room:'NEST-CAVERN',severity:4,site:'L099',instability:5,expected:[['E051',10],['E051',10]]},
  {room:'NEST-BRUTE',severity:6,instability:6,expected:[['E052',19],['E051',10]]},
  {room:'NEST-HIGH',severity:7,instability:8,expected:[['E052',19],['E051',10],['E051',10]]},
  {room:'NEST-FORGE',severity:2,site:'L111',instability:6,invalid:/No eligible Travel Encounter/},
  {room:'NEST-HIDDEN',severity:2,instability:6,faceDown:true,invalid:/Enter the revealed Mine or Cavern/},
 ];
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
 const weapon=equipment.find(card=>card.id==='EQ008');
 const basic=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-deep-nest-')),port=await freePort(),clients=[];
 const read=async client=>(await client.canonical()).data.game;
 const battle=game=>Object.values(game[regionalEncounterEffects.beastRewardKey]||{}).find(row=>row.cardId==='EN047');
 let host;
 async function join(room,hero,rejoinToken3321){
  const client=await connect(port,room,hero);clients.push(client);
  await client.wait(client.send('JOIN',rejoinToken3321?{rejoinToken3321}:{}),packet=>packet.type==='ROOM_STATE');
  return client;
 }
 async function hit(actor,id,strike){
  const spend=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
  assert.equal(spend.type,'TURN_COMMAND_ACK',spend.data.reason);
  const game=await read(actor),target=roadblockWorld.find(game,id).en;
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',
   eventId:`deep-nest-paid-${strike}`};
  assert.equal(roadblockWorld.dragonsteelLongsword(game,'Aldric'),true);
  const incoming=Math.max(1,basic+weapon.attack+Number(game.inspired)-Math.max(0,target.armor-2));
  const beforeState=structuredClone(target.enemyState1074||{}),damage=roadblockWorld.damageEnemy(game,target,incoming,attack);
  const packet=await actor.rpc('COMBAT_COMMAND',null,{sourceHash1074:roadblockWorld.C.source.sha256,
   changes:[{enemyId:id,hpDelta:-damage.damage,remove:damage.defeated===true}],
   enemyEvents1074:[{enemyId:id,incoming,afterDamage:damage.damage,beforeState,attack}]});
  assert.equal(packet.type,'COMBAT_COMMAND_ACK',packet.data.reason);
  return damage.defeated;
 }
 try{
  for(const row of rows){
   const game=roadblockGame(row);
   game.campaign.c3Instability=row.instability;
   const card=regionalEncounterCards.catalog(game).find(copy=>copy.id==='EN047');
   assert.ok(card);
   game.encDeck=[{...card,uid:'deep-nest-physical',fixedSeverity:row.severity}];
   fs.writeFileSync(path.join(dir,row.room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  host=await start(dir,port,{confirmListeningChild:true});
  for(const row of rows)await t.test(row.room,async sub=>{
   let actor=await join(row.room,'Aldric'),peer=await join(row.room,'Lyra');
   const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');
   assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   const before=await read(peer);
   const drawAt=(origin={x:0,y:0})=>actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
    source:row.firstVisit?'First Visit':'Travel',origin,fixedSeverity:9,worldModifier:9,
   });
   const drawn=await drawAt();
   if(row.invalid){
    assert.equal(drawn.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(drawn.data.reason,row.invalid);
    const remote=await drawAt({x:1,y:0});
    assert.match(remote.data.reason,row.faceDown?/No eligible Travel Encounter/:/Enter the revealed Mine or Cavern/);
    assert.deepEqual((await read(peer)).encDeck,before.encDeck);
    return;
   }
   assert.equal(drawn.type,'EXPLORATION_COMMAND_ACK',drawn.data.reason);
   const p=drawn.data.result.pending;
   assert.equal(p.card.uid,'deep-nest-physical');
   assert.equal(p.severity,row.severity);
   if(row.firstVisit)assert.equal(p.firstVisitTileKey,'0,0');
   const finish={id:row.room+'-resolve',encounterSerial33621:p.encounterSerial33621};
   const finishAs=(client,delta={})=>client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...finish,...delta});
   assert.match((await finishAs(actor,{encounterSerial33621:0})).data.reason,/current Deep Nest/);
   assert.match((await finishAs(actor,{spawnedEnemies:[{id:'E052'}]})).data.reason,/printed opponents/);
   assert.equal((await finishAs(peer)).type,'EXPLORATION_COMMAND_REJECTED');
   const spawned=await finishAs(actor);
   assert.equal(spawned.type,'EXPLORATION_COMMAND_ACK',spawned.data.reason);
   assert.equal((await finishAs(actor)).data.duplicate,true);
   const opened=await read(peer),fight=battle(opened),roster=opened.tiles['0,0'].enemies;
   assert.deepEqual(roster.map(unit=>[unit.workbookId,unit.hp]),row.expected);
   assert.deepEqual(roster.map(unit=>unit.max),row.expected.map(([,hp])=>hp));
   assert.deepEqual(fight.enemyIds,roster.map(unit=>unit.roomEnemyId3301));
   assert.equal(fight.stage,'combat');
   assert.equal(fight.card.uid,'deep-nest-physical');
   assert.deepEqual(opened.encDiscard,[]);
   assert.equal(opened.gold,before.gold);
   assert.deepEqual(opened.lootDeck,before.lootDeck);
   const receipt={id:row.room+'-reward',receipt:fight.id,choice:row.reward||'gold',
    ...(row.reward==='loot'?{recipient:'Lyra'}:{})};
   const award=(client,request=receipt)=>client.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',request);
   assert.match((await award(actor)).data.reason,/No Encounter reward is ready/);
   if(!row.reward){
    sub.diagnostic(JSON.stringify({location:opened.tiles['0,0'].id,instability:row.instability,severity:row.severity,roster:row.expected}));
    return;
   }
   let defeated=false;
   for(let strike=1;strike<=3&&!defeated;strike++)defeated=await hit(actor,fight.enemyIds[0],strike);
   assert.equal(defeated,true);
   let ready=await read(peer);
   assert.equal(battle(ready).stage,'ready');
   assert.deepEqual(battle(ready).defeatedIds,fight.enemyIds);
   assert.equal(battle(ready).card.uid,'deep-nest-physical');
   assert.equal(ready.gold,before.gold);
   assert.deepEqual(ready.encDiscard,[]);
   const [offer]=regionalEncounterEffects.beastRewardOffers(ready,'Aldric');
   assert.equal(offer.gold,25);
   assert.deepEqual(offer.recipients,row.reward==='loot'?['Lyra']:[]);
   assert.match((await award(peer)).data.reason,/No Encounter reward is ready/);
   assert.match((await award(actor,{...receipt,choice:'loot',recipient:'Aldric'})).data.reason,/source-matched Crafting Material/);
   const save=path.join(dir,row.room+'.json');
   if(row.reward==='loot'){
    fs.mkdirSync(save+'.tmp');
    try{
     assert.match((await award(actor)).data.reason,/Deep Nest reward could not be saved/);
     const rollback=await read(peer);
     assert.deepEqual(battle(rollback),battle(ready));
     assert.deepEqual(rollback.lootDeck,ready.lootDeck);
     assert.deepEqual(rollback.inventory,ready.inventory);
    }finally{fs.rmdirSync(save+'.tmp');}
    const [actorToken,peerToken]=await Promise.all([actor,peer].map(async client=>
     (await client.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token));
    actor.close();peer.close();await stop(host);
    host=await start(dir,port,{confirmListeningChild:true});
    actor=await join(row.room,'Aldric',actorToken);peer=await join(row.room,'Lyra',peerToken);
    const restored=await read(peer);
    assert.deepEqual(battle(restored),battle(ready));
    ready=restored;
   }
   const claimed=await award(actor);
   assert.equal(claimed.type,'MECHANICS_COMMAND_ACK',claimed.data.reason);
   assert.equal((await award(actor)).data.duplicate,true);
   assert.match((await award(actor,{...receipt,choice:row.reward==='loot'?'gold':'loot'})).data.reason,/different Encounter reward choice/);
   const saved=JSON.parse(fs.readFileSync(save,'utf8')).state.game;
   for(const complete of [await read(actor),await read(peer),saved]){
    const loot=row.reward==='loot';
    assert.equal(battle(complete).stage,'resolved');
    assert.deepEqual(battle(complete).reward,{choice:row.reward,gold:loot?0:25,lootIds:loot?['LT031']:[],
     ...(loot?{recipient:'Lyra'}:{})});
    assert.equal(complete.gold,ready.gold+(loot?0:25));
    assert.deepEqual(complete.encDiscard.map(card=>card.uid),['deep-nest-physical']);
    assert.equal(complete.actions,ready.actions);
    if(loot){
     assert.deepEqual(complete.inventory.Lyra,[{key:'loot:LT031',kind:'loot',id:'LT031',qty:1}]);
     assert.equal(roadblockStock(complete,'LT031'),roadblockStock(ready,'LT031')-1);
     for(const id of ['LT001','LT041','LT117'])assert.equal(roadblockStock(complete,id),roadblockStock(ready,id));
    }else{
     assert.deepEqual(complete.lootDeck,ready.lootDeck);
     assert.deepEqual(complete.inventory,ready.inventory);
    }
   }
   sub.diagnostic(JSON.stringify({location:opened.tiles['0,0'].id,severity:row.severity,roster:row.expected,reward:battle(saved).reward}));
  });
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EN051 authentic Stalkers on the Road binds Fracture and both paid victory rewards',{timeout:60000},async t=>{
 const scenarios=[
  {room:'STALKERS-ANCIENT-LOOT',site:'L103',severity:1,fracture:true,roster:['E058'],reward:'loot',firstVisit:true},
  {room:'STALKERS-CAVERN-GOLD',site:'L106',severity:2,roster:['E058'],reward:'gold'},
  {room:'STALKERS-FRACTURE-DUO',site:'L104',severity:4,fracture:true,roster:['E058','E058']},
  {room:'STALKERS-MINER',site:'L103',severity:6,roster:['E058','E058','E057']},
  {room:'STALKERS-ELITE',site:'L104',severity:7,roster:['E058','E058','E059']},
  {room:'STALKERS-OFF-TERRAIN',site:'L095',severity:1,error:/No eligible Travel Encounter/},
 ];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-stalkers-road-')),port=await freePort(),clients=[];
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
 const weapon=equipment.find(card=>card.id==='EQ008');
 const basic=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const effects=regionalEncounterEffects,world=roadblockWorld;
 const read=async client=>(await client.canonical()).data.game;
 const battle=game=>Object.values(game[effects.beastRewardKey]||{}).find(row=>row.cardId==='EN051');
 const ack=(packet,type)=>assert.equal(packet.type,`${type}_ACK`,packet.data.reason);
 let child;
 async function join(room,hero,rejoinToken3321){
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',rejoinToken3321?{rejoinToken3321}:{}),packet=>packet.type==='ROOM_STATE');
  return socket;
 }
 async function hit(actor,room,enemyId,strike){
  ack(await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'}),'TURN_COMMAND');
  const current=await read(actor),target=world.find(current,enemyId).en;
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',
   eventId:`${room}-paid-${strike}`};
  const incoming=Math.max(1,basic+weapon.attack+Number(current.inspired)-Math.max(0,target.armor-2));
  const beforeState=structuredClone(target.enemyState1074||{}),damage=world.damageEnemy(current,target,incoming,attack);
  assert.ok(damage.damage>0);
  ack(await actor.rpc('COMBAT_COMMAND',null,{id:attack.eventId,sourceHash1074:world.C.source.sha256,
   changes:[{enemyId,hpDelta:-damage.damage,remove:damage.defeated===true}],
   enemyEvents1074:[{enemyId,incoming,afterDamage:damage.damage,beforeState,attack}]}),'COMBAT_COMMAND');
  return damage.defeated;
 }
 try{
  for(const row of scenarios){
   const game=roadblockGame({...row,quest:'Q028',event:'WE010',stock:['LT117','LT041','LT001','LT001']});
   const printed=regionalEncounterCards.catalog(game).find(card=>card.id==='EN051');
   game.encDeck=[{...printed,uid:'printed-stalkers-from-stock',fixedSeverity:row.severity}];
   game.campaign.c3Instability=row.fracture?3:2;
   effects.setupDeepRoadFractures(game);
   fs.writeFileSync(path.join(dir,row.room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  child=await start(dir,port,{confirmListeningChild:true});
  for(const row of scenarios)await t.test(row.room,async()=>{
   let actor=await join(row.room,'Aldric'),peer=await join(row.room,'Lyra');
   ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
   const initial=await read(peer),origin={x:0,y:0};
   const draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:row.firstVisit?'First Visit':'Travel',origin});
   if(row.error){
    assert.match(draw.data.reason,row.error);
    assert.deepEqual((await read(peer)).encDeck,initial.encDeck);
    return;
   }
   ack(draw,'EXPLORATION_COMMAND');
   const pending=draw.data.result.pending;
   assert.equal(pending.card.uid,'printed-stalkers-from-stock');
   assert.equal(pending.severity,row.severity);
   const resolve={id:row.room+'-resolve',encounterSerial33621:pending.encounterSerial33621};
   assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...resolve,encounterSerial33621:0})).data.reason,/current Stalkers on the Road/);
   assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...resolve,spawnedEnemies:[{id:'E058'}]})).data.reason,/printed opponents/);
   assert.equal((await peer.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).type,'EXPLORATION_COMMAND_REJECTED');
   ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve),'EXPLORATION_COMMAND');
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
   const opened=await read(peer),bound=battle(opened),roster=opened.tiles['0,0'].enemies;
   assert.deepEqual(roster.map(unit=>unit.workbookId),row.roster);
   assert.deepEqual(roster.map(unit=>unit.roomEnemyId3301),bound.enemyIds);
   assert.deepEqual(roster.map(unit=>!!unit.enemyState1074?.fracturedStalkerAttack1070),roster.map((unit,i)=>i===0&&!!row.fracture));
   assert.equal(bound.card.uid,pending.card.uid);
   assert.deepEqual(opened.encDiscard,[]);
   assert.equal(opened.gold,initial.gold);
   const claim={id:row.room+'-claim',receipt:bound.id,choice:row.reward||'gold',...(row.reward==='loot'?{recipient:'Lyra'}:{})};
   const pay=(socket,command)=>socket.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',command);
   assert.match((await pay(actor,claim)).data.reason,/No Encounter reward is ready/);
   if(!row.reward)return;
   let defeated=false;
   for(let strike=1;strike<=3&&!defeated;strike++)defeated=await hit(actor,row.room,bound.enemyIds[0],strike);
   assert.equal(defeated,true);
   const ready=await read(peer),file=path.join(dir,row.room+'.json');
   assert.equal(battle(ready).stage,'ready');
   assert.deepEqual(battle(ready).defeatedIds,bound.enemyIds);
   assert.deepEqual(ready.encDiscard,[]);
   const [offer]=effects.beastRewardOffers(ready,'Aldric');
   assert.equal(offer.gold,25);assert.equal(offer.loot,true);
   assert.deepEqual(offer.recipients,['Aldric','Lyra']);
   assert.match((await pay(peer,claim)).data.reason,/No Encounter reward is ready/);
   assert.match((await pay(actor,{...claim,choice:'loot',recipient:'Rowan'})).data.reason,/available source-matched Loot card/);
   if(row.reward==='loot'){
    const rollback=file+'.tmp';fs.mkdirSync(rollback);
    try{
     assert.match((await pay(actor,claim)).data.reason,/Stalkers on the Road reward could not be saved/);
     assert.deepEqual(battle(await read(peer)),battle(ready));
     assert.deepEqual((await read(peer)).inventory,ready.inventory);
    }finally{fs.rmdirSync(rollback);}
   }
   ack(await pay(actor,claim),'MECHANICS_COMMAND');
   assert.equal((await pay(actor,claim)).data.duplicate,true);
   assert.match((await pay(actor,{...claim,choice:row.reward==='gold'?'loot':'gold'})).data.reason,/different Encounter reward choice/);
   function verify(state){
    assert.equal(battle(state).stage,'resolved');
    assert.deepEqual(state.encDiscard.map(card=>card.uid),[pending.card.uid]);
    assert.equal(state.gold,initial.gold+(row.reward==='gold'?25:0));
    assert.deepEqual(state.lootDeck,row.reward==='loot'?['LT117','LT041','LT001']:initial.lootDeck);
    if(row.reward==='loot')assert.equal(state.inventory.Lyra.find(item=>item.id==='LT001')?.qty,1);
   }
   for(const game of [await read(actor),await read(peer),JSON.parse(fs.readFileSync(file,'utf8')).state.game])verify(game);
   const token=(await peer.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
   peer.close();peer=await join(row.room,'Lyra',token);
   verify(await read(peer));
  });
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});


test('EN055 authenticated Dormant Sentinel inspection, Critical Construct and bound Gold choice',{timeout:60000},async t=>{
 const rows=[
  {room:'SENTINEL-INSPECTION',severity:2,site:'L098',firstVisit:true,instability:6,roster:[],lore:1},
  {room:'SENTINEL-GOLD',severity:4,site:'L098',instability:6,roster:[['E055',18]],critical:true,gold:true},
  {room:'SENTINEL-FORGE',severity:6,site:'L100',instability:7,roster:[['E055',18],['E059',17]],critical:true},
  {room:'SENTINEL-DEEP-ROAD',severity:7,quest:'Q028',event:'WE010',site:'L102',instability:7,used:true,
   roster:[['E055',17],['E055',17]],critical:true},
  {room:'SENTINEL-TWO',severity:7,site:'L098',instability:7,roster:[['E055',18],['E055',17]],critical:true},
  {room:'SENTINEL-EIGHT',severity:3,site:'L098',instability:8,roster:[['E055',17]]},
  {room:'SENTINEL-MINE',severity:2,site:'L095',instability:6,invalid:/No eligible Travel Encounter/},
  {room:'SENTINEL-HIDDEN',severity:2,site:'L098',faceDown:true,instability:6,invalid:/Enter the revealed Ancient, Forge, or Deep Road/},
 ];
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]),weapon=equipment.find(card=>card.id==='EQ008');
 const basic=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-dormant-sentinel-')),port=await freePort(),clients=[];
 const read=async client=>(await client.canonical()).data.game;
 const battle=game=>Object.values(game[regionalEncounterEffects.beastRewardKey]||{}).find(row=>row.cardId==='EN055');
 let host;
 async function join(room,hero,rejoinToken3321){
  const client=await connect(port,room,hero);clients.push(client);
  await client.wait(client.send('JOIN',rejoinToken3321?{rejoinToken3321}:{}),packet=>packet.type==='ROOM_STATE');
  return client;
 }
 async function hit(actor,id,strike){
  const spend=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
  assert.equal(spend.type,'TURN_COMMAND_ACK',spend.data.reason);
  const game=await read(actor),target=roadblockWorld.find(game,id).en;
  assert.equal(roadblockWorld.dragonsteelLongsword(game,'Aldric'),true);
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,
   damageType:'Physical',eventId:`dormant-sentinel-paid-${strike}`};
  const incoming=Math.max(1,basic+weapon.attack+Number(game.inspired)-Math.max(0,target.armor-2));
  const beforeState=structuredClone(target.enemyState1074||{}),damage=roadblockWorld.damageEnemy(game,target,incoming,attack);
  const hit=await actor.rpc('COMBAT_COMMAND',null,{sourceHash1074:roadblockWorld.C.source.sha256,
   changes:[{enemyId:id,hpDelta:-damage.damage,remove:damage.defeated===true}],
   enemyEvents1074:[{enemyId:id,incoming,afterDamage:damage.damage,beforeState,attack}]});
  assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
  return damage.defeated;
 }
 try{
  for(const row of rows){
   const game=roadblockGame(row),card=regionalEncounterCards.catalog(game).find(card=>card.id==='EN055');
   assert.ok(card);
   game.encDeck=[{...card,uid:'dormant-sentinel-physical',fixedSeverity:row.severity}];
   Object.assign(game.campaign,{c3Instability:row.instability,c34Quest:{id:game.campaign.currentQuest,
    resolved:false,counters:{},flags:{highGroupApplied:!!row.used},objectives:{}}});
   fs.writeFileSync(path.join(dir,row.room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  host=await start(dir,port,{confirmListeningChild:true});
  for(const row of rows)await t.test(row.room,async sub=>{
   let actor=await join(row.room,'Aldric'),peer=await join(row.room,'Lyra');
   const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   const opening=await read(peer),draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
    source:row.firstVisit?'First Visit':'Travel',origin:{x:0,y:0},fixedSeverity:9,worldModifier:9,
   });
   if(row.invalid){
    assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED');
    assert.match(draw.data.reason,row.invalid);
    assert.deepEqual((await read(peer)).encDeck,opening.encDeck);
    return;
   }
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const p=draw.data.result.pending;
   assert.equal(p.card.uid,'dormant-sentinel-physical');
   assert.equal(p.severity,row.severity);
   if(row.firstVisit)assert.equal(p.firstVisitTileKey,'0,0');
   const resolve={id:row.room+'-resolve',encounterSerial33621:p.encounterSerial33621};
   const finish=(client,extra={})=>client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...resolve,...extra});
   assert.match((await finish(actor,{encounterSerial33621:0})).data.reason,/current Dormant Sentinel/);
   assert.match((await finish(actor,{spawnedEnemies:[{id:'E055'}]})).data.reason,/printed opponents/);
   assert.equal((await finish(peer)).type,'EXPLORATION_COMMAND_REJECTED');
   const accepted=await finish(actor);assert.equal(accepted.type,'EXPLORATION_COMMAND_ACK',accepted.data.reason);
   assert.equal((await finish(actor)).data.duplicate,true);
   const resolved=await read(peer),roster=resolved.tiles['0,0'].enemies;
   assert.deepEqual(roster.map(unit=>[unit.workbookId,unit.hp,unit.max]),row.roster.map(([id,hp])=>[id,hp,hp]));
   assert.equal(resolved.campaign.c34Quest.flags.highGroupApplied,!!row.critical);
   assert.equal(resolved.partyLore1058||0,row.lore||0);
   assert.equal(resolved.gold,opening.gold);
   assert.deepEqual(resolved.lootDeck,opening.lootDeck);
   const save=path.join(dir,row.room+'.json');
   if(row.lore){
    assert.equal(battle(resolved),undefined);
    assert.deepEqual(resolved.encDiscard.map(card=>card.uid),['dormant-sentinel-physical']);
    const saved=JSON.parse(fs.readFileSync(save,'utf8')).state.game;
    assert.equal(saved.partyLore1058,1);assert.equal(saved.campaign.c34Quest.flags.highGroupApplied,false);
    sub.diagnostic(JSON.stringify({site:row.site,severity:row.severity,lore:saved.partyLore1058}));return;
   }
   const active=battle(resolved);
   assert.deepEqual(resolved.encDiscard,[]);
   assert.equal(active.card.uid,'dormant-sentinel-physical');
   assert.deepEqual(active.enemyIds,roster.map(unit=>unit.roomEnemyId3301));
   const reward={id:row.room+'-Gold',receipt:active.id,choice:'gold'};
   const pay=(client,request=reward)=>client.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',request);
   assert.match((await pay(actor)).data.reason,/No Encounter reward is ready/);
   if(!row.gold){sub.diagnostic(JSON.stringify({site:row.site,severity:row.severity,roster:row.roster,used:!!row.used}));return;}
   let defeated=false;
   for(let i=1;i<=3&&!defeated;i++)defeated=await hit(actor,active.enemyIds[0],i);
   assert.equal(defeated,true);
   const ready=await read(peer);
   assert.equal(battle(ready).stage,'ready');
   assert.deepEqual(battle(ready).defeatedIds,active.enemyIds);
   assert.deepEqual(ready.encDiscard,[]);
   assert.equal(ready.gold,opening.gold);
   assert.match((await pay(peer)).data.reason,/No Encounter reward is ready/);
   assert.match((await pay(actor,{...reward,choice:'loot',recipient:'Aldric'})).data.reason,/No stocked Mechanical Part/);
   fs.mkdirSync(save+'.tmp');
   try{
    assert.match((await pay(actor)).data.reason,/Dormant Sentinel reward could not be saved/);
    const durable=await read(peer);
    assert.deepEqual(battle(durable),battle(ready));assert.equal(durable.gold,ready.gold);
   }finally{fs.rmdirSync(save+'.tmp');}
   const [actorToken,peerToken]=await Promise.all([actor,peer].map(async client=>
    (await client.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token));
   actor.close();peer.close();await stop(host);
   host=await start(dir,port,{confirmListeningChild:true});
   actor=await join(row.room,'Aldric',actorToken);peer=await join(row.room,'Lyra',peerToken);
   assert.deepEqual(battle(await read(peer)),battle(ready));
   const paid=await pay(actor);assert.equal(paid.type,'MECHANICS_COMMAND_ACK',paid.data.reason);
   assert.equal((await pay(actor)).data.duplicate,true);
   assert.match((await pay(actor,{...reward,choice:'loot'})).data.reason,/different Encounter reward choice/);
   const saved=JSON.parse(fs.readFileSync(save,'utf8')).state.game;
   for(const complete of [await read(actor),await read(peer),saved]){
    assert.equal(complete.gold,opening.gold+25);
    assert.deepEqual(battle(complete).reward,{choice:'gold',gold:25,lootIds:[]});
    assert.deepEqual(complete.encDiscard.map(card=>card.uid),['dormant-sentinel-physical']);
    assert.deepEqual(complete.lootDeck,opening.lootDeck);
    assert.deepEqual(complete.inventory,opening.inventory);
    assert.equal(complete.campaign.c34Quest.flags.highGroupApplied,true);
   }
   sub.diagnostic(JSON.stringify({site:row.site,severity:row.severity,roster:row.roster,gold:25,critical:true}));
  });
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EN062 authentic Rotfang Pack binds one high-Blight group and both paid victory rewards',{timeout:60000},async t=>{
 const scenarios=[
  {name:'Forest Gold',site:'L133',severity:1,blight:5,roster:['E070'],reward:'gold'},
  {name:'Ancient Forest Loot',site:'L147',quest:'Q043',event:'WE015',severity:2,blight:8,roster:['E070'],reward:'loot',firstVisit:true},
  {name:'Rotfang duo',site:'L133',severity:4,blight:6,roster:['E070','E070']},
  {name:'Mixed roster after earlier group',site:'L133',severity:6,blight:7,already:true,roster:['E070','E070','E069']},
  {name:'Elite pack',site:'L148',quest:'Q043',event:'WE015',severity:7,blight:7,roster:['E070','E070','E070','E071']},
  {name:'Unlisted Grove',site:'L134',severity:1,blight:6,invalid:true},
 ];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-rotfang-pack-')),port=await freePort(),clients=[];
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
 const weapon=equipment.find(item=>item.id==='EQ008'),basic=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const effects=regionalEncounterEffects,world=roadblockWorld;
 const read=async socket=>(await socket.canonical()).data.game;
 const receipt=game=>Object.values(game[effects.beastRewardKey]||{}).find(row=>row.cardId==='EN062');
 const ack=(packet,type)=>assert.equal(packet.type,`${type}_ACK`,packet.data.reason);
 let child;
 async function join(room,hero,rejoinToken3321){
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',rejoinToken3321?{rejoinToken3321}:{}),packet=>packet.type==='ROOM_STATE');
  return socket;
 }
 async function hit(socket,id,strike){
  ack(await socket.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'}),'TURN_COMMAND');
  const game=await read(socket),target=world.find(game,id).en;
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',
   eventId:`rotfang-paid-${strike}`};
  const incoming=Math.max(1,basic+weapon.attack+Number(game.inspired)-Math.max(0,target.armor-2));
  const beforeState=structuredClone(target.enemyState1074||{}),hit=world.damageEnemy(game,target,incoming,attack);
  ack(await socket.rpc('COMBAT_COMMAND',null,{id:attack.eventId,sourceHash1074:world.C.source.sha256,
   changes:[{enemyId:id,hpDelta:-hit.damage,remove:hit.defeated===true}],
   enemyEvents1074:[{enemyId:id,incoming,afterDamage:hit.damage,beforeState,attack}]}),'COMBAT_COMMAND');
  return hit.defeated;
 }
 try{
  for(const [i,row] of scenarios.entries()){
   const room=`ROTFANG-PACK-${i}`,quest=row.quest||'Q037',event=row.event||'WE013';
   const game=roadblockGame({...row,room,quest:'Q025',event:'WE009',stock:['LT117','LT031','LT001','LT001']});
   Object.assign(game.campaign,{currentQuest:quest,activeEvent:event,questStatus:{[quest]:'Available'}});
   const printed=regionalEncounterCards.catalog(game).find(card=>card.id==='EN062');
   game.encDeck=[{...printed,uid:'native-verdant-rotfang-stock',fixedSeverity:row.severity}];
   Object.assign(game.campaign,{c4Blight:row.blight,c34Quest:{id:quest,resolved:false,counters:{},objectives:{},
    flags:row.already?{highGroupApplied:true}:{}}});
   fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  child=await start(dir,port,{confirmListeningChild:true});
  for(const [i,row] of scenarios.entries())await t.test(row.name,async()=>{
   const room=`ROTFANG-PACK-${i}`,file=path.join(dir,room+'.json');
   const actor=await join(room,'Aldric');let peer=await join(room,'Lyra');
   ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
   const before=await read(peer),draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
    source:row.firstVisit?'First Visit':'Travel',origin:{x:0,y:0}});
   if(row.invalid){
    assert.match(draw.data.reason,/No eligible Travel Encounter/);
    assert.deepEqual((await read(peer)).encDeck,before.encDeck);return;
   }
   ack(draw,'EXPLORATION_COMMAND');
   const pending=draw.data.result.pending;
   assert.equal(pending.card.uid,'native-verdant-rotfang-stock');assert.equal(pending.severity,row.severity);
   const resolve={id:'rotfang-pack-open',encounterSerial33621:pending.encounterSerial33621};
   assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...resolve,spawnedEnemies:[{id:'E071'}]})).data.reason,/printed opponents/);
   ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve),'EXPLORATION_COMMAND');
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
   const combat=await read(peer),battle=receipt(combat),boost=row.blight>=6&&!row.already;
   assert.deepEqual(combat.tiles['0,0'].enemies.map(unit=>[unit.workbookId,unit.hp,unit.max]),row.roster.map(id=>{
    const hp=world.C.get(id).hp+Number(boost);return [id,hp,hp];
   }));
   assert.deepEqual(combat.tiles['0,0'].enemies.map(unit=>unit.roomEnemyId3301),battle.enemyIds);
   assert.equal(battle.card.uid,pending.card.uid);assert.deepEqual(combat.encDiscard,[]);
   assert.equal(!!combat.campaign.c34Quest.flags.highGroupApplied,row.blight>=6);
   const pay=(socket,command)=>socket.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',command);
   const claim={id:'rotfang-pack-claim',receipt:battle.id,choice:row.reward||'gold',...(row.reward==='loot'?{recipient:'Lyra'}:{})};
   assert.match((await pay(actor,claim)).data.reason,/No Encounter reward is ready/);
   if(!row.reward)return;
   let defeated=false;
   for(let strike=1;strike<=3&&!defeated;strike++)defeated=await hit(actor,battle.enemyIds[0],strike);
   assert.equal(defeated,true);
   const ready=await read(peer);
   assert.deepEqual(receipt(ready).defeatedIds,battle.enemyIds);
   assert.equal(receipt(ready).stage,'ready');assert.equal(ready.gold,before.gold);
   assert.match((await pay(peer,claim)).data.reason,/No Encounter reward is ready/);
   ack(await pay(actor,claim),'MECHANICS_COMMAND');
   assert.equal((await pay(actor,claim)).data.duplicate,true);
   assert.match((await pay(actor,{...claim,choice:row.reward==='gold'?'loot':'gold'})).data.reason,/different Encounter reward choice/);
   function verify(game){
    assert.equal(game.gold,before.gold+(row.reward==='gold'?25:0));
    assert.deepEqual(game.lootDeck,row.reward==='loot'?['LT117','LT031','LT001']:before.lootDeck);
    if(row.reward==='loot')assert.equal(game.inventory.Lyra.find(item=>item.id==='LT001')?.qty,1);
    assert.deepEqual(game.encDiscard.map(card=>card.uid),[pending.card.uid]);
    assert.equal(!!game.campaign.c34Quest.flags.highGroupApplied,row.blight>=6);
    assert.equal(receipt(game).stage,'resolved');
   }
   for(const game of [await read(actor),await read(peer),JSON.parse(fs.readFileSync(file,'utf8')).state.game])verify(game);
   const token=(await peer.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
   peer.close();peer=await join(room,'Lyra',token);verify(await read(peer));
  });
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});


test('EN066 authentic Fungal Bloom binds local recovery, the shared Blight group and paid victory Gold',{timeout:60000},async t=>{
 const scenarios=[
  {name:'Forest victory',site:'L137',severity:2,blight:5,roster:['E069'],reward:true},
  {name:'Two penalized recoveries in one Round',site:'L133',severity:1,blight:6,roster:['E069'],heal:3},
  {name:'Mycelial Horror stacks its separate Spore Field',site:'L137',severity:4,blight:7,roster:['E079'],heal:2},
  {name:'Earlier group uses the shared receipt',site:'L137',severity:6,blight:7,roster:['E079','E069'],spent:true},
  {name:'Severity 7 and Blight 8',site:'L133',severity:7,blight:8,roster:['E079','E079','E069']},
  {name:'Unlisted Grove',site:'L134',severity:1,blight:6,invalid:true},
 ];
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-fungal-bloom-')),port=await freePort(),clients=[];
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]);
 const weapon=equipment.find(item=>item.id==='EQ008'),basic=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const effects=regionalEncounterEffects,world=roadblockWorld,stock=['LT057','LT001','LT002'];
 const read=async socket=>(await socket.canonical()).data.game;
 const receipt=game=>Object.values(game[effects.beastRewardKey]||{}).find(row=>row.cardId==='EN066');
 const ack=(packet,type)=>assert.equal(packet.type,`${type}_ACK`,packet.data.reason);
 let child;
 async function join(room,hero,rejoinToken3321){
  const socket=await connect(port,room,hero);clients.push(socket);
  await socket.wait(socket.send('JOIN',rejoinToken3321?{rejoinToken3321}:{}),packet=>packet.type==='ROOM_STATE');
  return socket;
 }
 async function hit(actor,id,strike){
  ack(await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'}),'TURN_COMMAND');
  const game=await read(actor),target=world.find(game,id).en;
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',
   eventId:`fungal-paid-${strike}`};
  const damage=Math.max(1,basic+weapon.attack+Number(game.inspired)-Math.max(0,target.armor-2));
  const beforeState=structuredClone(target.enemyState1074||{}),result=world.damageEnemy(game,target,damage,attack);
  ack(await actor.rpc('COMBAT_COMMAND',null,{id:attack.eventId,sourceHash1074:world.C.source.sha256,
   changes:[{enemyId:id,hpDelta:-result.damage,remove:result.defeated===true}],
   enemyEvents1074:[{enemyId:id,incoming:damage,afterDamage:result.damage,beforeState,attack}]}),'COMBAT_COMMAND');
  return result.defeated;
 }
 try{
  for(const [i,row] of scenarios.entries()){
   const room='FUNGAL-BLOOM-'+i,quest='Q038';
   const game=roadblockGame({...row,room,quest:'Q025',event:'WE009',stock});
   Object.assign(game.campaign,{currentQuest:quest,activeEvent:'WE013',questStatus:{[quest]:'Available'},
    c4Blight:row.blight,c34Quest:{id:quest,resolved:false,counters:{},objectives:{},flags:row.spent?{highGroupApplied:true}:{}}});
   const printed=regionalEncounterCards.catalog(game).find(card=>card.id==='EN066');
   game.encDeck=[{...printed,uid:'fungal-bloom-one-physical-copy',fixedSeverity:row.severity}];
   if(row.reward){game.conditions=['Guarded'];game.lyra.conditions=['Guarded'];}
   if(row.heal){
    game.hp=3;
    game.inventory.Aldric.push({kind:'loot',id:'LT002',key:'loot:LT002',qty:2});
   }
   fs.writeFileSync(path.join(dir,room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  child=await start(dir,port,{confirmListeningChild:true});
  for(const [i,row] of scenarios.entries())await t.test(row.name,async()=>{
   const room='FUNGAL-BLOOM-'+i,file=path.join(dir,room+'.json');
   const actor=await join(room,'Aldric');let peer=await join(room,'Lyra');
   ack(await actor.rpc('TURN_COMMAND','CLAIM_TURN'),'TURN_COMMAND');
   const before=await read(peer),draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{source:'Travel',origin:{x:0,y:0}});
   if(row.invalid){
    assert.match(draw.data.reason,/No eligible Travel Encounter/);
    assert.deepEqual((await read(peer)).encDeck,before.encDeck);
    return;
   }
   ack(draw,'EXPLORATION_COMMAND');
   const pending=draw.data.result.pending;
   assert.equal(pending.card.uid,'fungal-bloom-one-physical-copy');assert.equal(pending.severity,row.severity);
   const resolve={id:'fungal-bloom-resolve',encounterSerial33621:pending.encounterSerial33621};
   assert.match((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...resolve,spawnedEnemies:[{id:'E071'}]})).data.reason,/printed opponents/);
   ack(await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve),'EXPLORATION_COMMAND');
   assert.equal((await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',resolve)).data.duplicate,true);
   const opened=await read(peer),battle=receipt(opened),boost=row.blight>=6&&!row.spent;
   assert.deepEqual(opened.tiles['0,0'].enemies.map(unit=>[unit.workbookId,unit.hp,unit.max]),row.roster.map(id=>{
    const hp=world.C.get(id).hp+Number(boost);return [id,hp,hp];
   }));
   assert.deepEqual(opened.tiles['0,0'].enemies.map(unit=>unit.roomEnemyId3301),battle.enemyIds);
   assert.equal(!!opened.campaign.c34Quest.flags.highGroupApplied,row.blight>=6);
   assert.equal(battle.card.uid,pending.card.uid);assert.deepEqual(opened.encDiscard,[]);
   const pay=(socket,command)=>socket.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',command);
   const claim={id:'fungal-bloom-claim',receipt:battle.id,choice:'gold'};
   assert.match((await pay(actor,claim)).data.reason,/No Encounter reward is ready/);
   if(row.heal){
    for(let use=1;use<=2;use++){
     const command={id:'fungal-potion-'+use,itemKey:'loot:LT002',targetHero:'Aldric'};
     const potion=await actor.rpc('MECHANICS_COMMAND','HEALING_POTION_1082',command);ack(potion,'MECHANICS_COMMAND');
     assert.equal(potion.data.result.heal,row.heal);assert.equal(potion.data.result.cost,1);
     assert.equal((await actor.rpc('MECHANICS_COMMAND','HEALING_POTION_1082',command)).data.duplicate,true);
     if(use===1){
      const token=(await peer.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
      peer.close();peer=await join(room,'Lyra',token);
      assert.deepEqual(receipt(await read(peer)),battle);
     }
    }
    const after=await read(peer),saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
    for(const game of [after,saved]){
     assert.equal(game.hp,before.hp+row.heal*2);assert.equal(game.actions,1);
     assert.deepEqual(game.lootDiscard.slice(-2),['LT002','LT002']);
     assert.deepEqual(game.lootDeck,before.lootDeck);assert.equal(game.gold,before.gold);
     assert.deepEqual(receipt(game),battle);
    }
   }
   if(!row.reward)return;
   let defeated=false;
   for(let strike=1;strike<=3&&!defeated;strike++)defeated=await hit(actor,battle.enemyIds[0],strike);
   assert.equal(defeated,true);
   const ready=await read(peer);
   assert.equal(receipt(ready).stage,'ready');assert.deepEqual(receipt(ready).defeatedIds,battle.enemyIds);
   assert.equal(ready.gold,before.gold);
   assert.match((await pay(peer,claim)).data.reason,/No Encounter reward is ready/);
   assert.match((await pay(actor,{...claim,choice:'loot',recipient:'Lyra'})).data.reason,/Fungal material/);
   ack(await pay(actor,claim),'MECHANICS_COMMAND');
   assert.equal((await pay(actor,claim)).data.duplicate,true);
   function verify(game){
    assert.equal(game.gold,before.gold+25);assert.deepEqual(game.lootDeck,before.lootDeck);
    assert.deepEqual(game.inventory.Lyra,before.inventory.Lyra);
    assert.deepEqual(game.encDiscard.map(card=>card.uid),[pending.card.uid]);
    assert.equal(receipt(game).stage,'resolved');
   }
   for(const game of [await read(actor),await read(peer),JSON.parse(fs.readFileSync(file,'utf8')).state.game])verify(game);
   const token=(await peer.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token;
   peer.close();peer=await join(room,'Lyra',token);verify(await read(peer));
  });
 }finally{for(const socket of clients)socket.close();await stop(child);fs.rmSync(dir,{recursive:true,force:true});}
});

test('EN057 authenticated Construct Wake binds first Critical roster and one stocked Loot draw',{timeout:60000},async t=>{
 const rows=[
  {room:'WAKE-WOUNDED',severity:2,instability:6,firstVisit:true,expected:[['E062',19,21]],critical:true,reward:true},
  {room:'WAKE-EMPTY',severity:1,instability:5,expected:[['E062',18,20]],reward:true,empty:true,stock:['LT031','LT168']},
  {room:'WAKE-ANCIENT',severity:4,instability:5,quest:'Q032',site:'L113',expected:[['E062',20,20]]},
  {room:'WAKE-DUO',severity:6,instability:7,site:'L115',expected:[['E062',21,21],['E063',14,14]],critical:true},
  {room:'WAKE-FIRST-GROUP',severity:7,instability:6,expected:[['E062',21,21],['E062',21,21],['E063',14,14]],critical:true,stale:true},
  {room:'WAKE-GROUP-SPENT',severity:7,instability:7,spent:true,expected:[['E062',20,20],['E062',20,20],['E063',14,14]],critical:true},
  {room:'WAKE-DISTINCT-EIGHT',severity:7,instability:8,expected:[['E062',20,20],['E062',20,20],['E063',14,14]]},
  {room:'WAKE-MINE',severity:1,instability:6,site:'L095',invalid:/No eligible Travel Encounter/},
  {room:'WAKE-HIDDEN',severity:1,instability:6,faceDown:true,invalid:/Enter the revealed Forge, Ancient, or Worldforge/},
 ];
 const index=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
 const equipment=JSON.parse(index.match(/^const EQUIPMENT_CARDS=(.*?);?$/m)[1]),weapon=equipment.find(card=>card.id==='EQ008');
 const basic=Number(index.match(/Aldric:\{baseAttack:(\d+),baseArmor:/)[1]);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asc-construct-wake-')),port=await freePort(),clients=[];
 const read=async client=>(await client.canonical()).data.game;
 const battle=game=>Object.values(game[regionalEncounterEffects.beastRewardKey]||{}).find(row=>row.cardId==='EN057');
 let host;
 async function join(room,hero,rejoinToken3321){
  const client=await connect(port,room,hero);clients.push(client);
  await client.wait(client.send('JOIN',rejoinToken3321?{rejoinToken3321}:{}),packet=>packet.type==='ROOM_STATE');
  return client;
 }
 async function hit(actor,id,strike){
  const spend=await actor.rpc('TURN_COMMAND','ADJUST_ACTIONS',{delta:-1,combatPending33621:true,reason:'attack'});
  assert.equal(spend.type,'TURN_COMMAND_ACK',spend.data.reason);
  const game=await read(actor),target=roadblockWorld.find(game,id).en;
  assert.equal(roadblockWorld.dragonsteelLongsword(game,'Aldric'),true);
  const dragonStrike=strike===1?roadblockWorld.dragonsteelEncounter(game,'Aldric',target):null;
  if(strike===1)assert.equal(typeof dragonStrike,'string');
  const attack={attackerId:'Aldric',attackerKind:'hero',isAttack:true,weaponAttack:true,melee:true,damageType:'Physical',
   eventId:`construct-wake-paid-${strike}`,...(dragonStrike?{dragonStrike1061:dragonStrike}:{})};
  const attackValue=basic+weapon.attack+Number(game.inspired);
  const incoming=Math.max(1,attackValue+(dragonStrike?3:-Math.max(0,target.armor-2)));
  const beforeState=structuredClone(target.enemyState1074||{}),damage=roadblockWorld.damageEnemy(game,target,incoming,attack);
  const hit=await actor.rpc('COMBAT_COMMAND',null,{sourceHash1074:roadblockWorld.C.source.sha256,
   changes:[{enemyId:id,hpDelta:-damage.damage,remove:damage.defeated===true}],
   enemyEvents1074:[{enemyId:id,incoming,afterDamage:damage.damage,beforeState,attack}]});
  assert.equal(hit.type,'COMBAT_COMMAND_ACK',hit.data.reason);
  return {defeated:damage.defeated===true,incoming,damage:damage.damage};
 }
 try{
  for(const row of rows){
   const game=roadblockGame({quest:'Q031',event:'WE011',site:'L111',stock:['LT031','LT168','LT039','LT039'],...row});
   const wake=regionalEncounterCards.catalog(game).find(card=>card.id==='EN057');
   assert.ok(wake);
   game.encDeck=[{...wake,uid:'construct-wake-physical',fixedSeverity:row.severity}];
   game.inventory.Aldric.push({key:'loot:LT039',kind:'loot',id:'LT039',qty:8});
   Object.assign(game.campaign,{c3Instability:row.instability,c34Quest:{id:game.campaign.currentQuest,
    resolved:false,counters:{},flags:{highGroupApplied:!!row.spent},objectives:{}}});
   fs.writeFileSync(path.join(dir,row.room+'.json'),JSON.stringify({state:{game,adventureStarted32723:true}}));
  }
  host=await start(dir,port,{confirmListeningChild:true});
  for(const row of rows)await t.test(row.room,async sub=>{
   let actor=await join(row.room,'Aldric'),peer=await join(row.room,'Lyra');
   const claim=await actor.rpc('TURN_COMMAND','CLAIM_TURN');assert.equal(claim.type,'TURN_COMMAND_ACK',claim.data.reason);
   const before=await read(peer),draw=await actor.rpc('EXPLORATION_COMMAND','ENCOUNTER_DRAW',{
    source:row.firstVisit?'First Visit':'Travel',origin:{x:0,y:0},fixedSeverity:9,worldModifier:9,
   });
   if(row.invalid){
    assert.equal(draw.type,'EXPLORATION_COMMAND_REJECTED');assert.match(draw.data.reason,row.invalid);
    assert.deepEqual((await read(peer)).encDeck,before.encDeck);return;
   }
   assert.equal(draw.type,'EXPLORATION_COMMAND_ACK',draw.data.reason);
   const pending=draw.data.result.pending;
   assert.equal(pending.card.uid,'construct-wake-physical');assert.equal(pending.severity,row.severity);
   if(row.firstVisit)assert.equal(pending.firstVisitTileKey,'0,0');
   const finish={id:row.room+'-resolve',encounterSerial33621:pending.encounterSerial33621};
   const solve=(client,extra={})=>client.rpc('EXPLORATION_COMMAND','ENCOUNTER_RESOLVE',{...finish,...extra});
   assert.match((await solve(actor,{encounterSerial33621:0})).data.reason,/current Construct Wake/);
   assert.match((await solve(actor,{spawnedEnemies:[{id:'E063'}]})).data.reason,/printed opponents/);
   assert.equal((await solve(peer)).type,'EXPLORATION_COMMAND_REJECTED');
   const opened=await solve(actor);assert.equal(opened.type,'EXPLORATION_COMMAND_ACK',opened.data.reason);
   assert.equal((await solve(actor)).data.duplicate,true);
   const state=await read(peer),enemies=state.tiles['0,0'].enemies,held=battle(state);
   assert.deepEqual(enemies.map(unit=>[unit.workbookId,unit.hp,unit.max]),row.expected);
   assert.deepEqual(held.enemyIds,enemies.map(unit=>unit.roomEnemyId3301));
   assert.equal(state.campaign.c34Quest.flags.highGroupApplied,!!row.critical);
   assert.equal(state.gold,before.gold);assert.deepEqual(state.lootDeck,before.lootDeck);assert.deepEqual(state.encDiscard,[]);
   const reward={id:row.room+'-reward',receipt:held.id,choice:'loot',recipient:'Lyra'};
   const award=(client,request=reward)=>client.rpc('MECHANICS_COMMAND','CLAIM_BEAST_ENCOUNTER_1061',request);
   assert.match((await award(actor)).data.reason,/No Encounter reward is ready/);
   if(row.stale){
    const current=await actor.canonical(),stale=structuredClone(current.data);
    stale.game.campaign.c34Quest.flags.highGroupApplied=false;
    const at=actor.send('GAME_PATCH_3322',{baseRevision:current.revision,state:stale});
    const updated=await actor.wait(at,packet=>packet.type==='STATE'&&packet.revision>current.revision||
     packet.type==='GAME_PATCH_REJECTED_3322');
    assert.equal(updated.type,'STATE',updated.data.reason);
    const canonical=await read(peer),file=path.join(dir,row.room+'.json');
    assert.equal(canonical.campaign.c34Quest.flags.highGroupApplied,true);
    assert.deepEqual(battle(canonical),held);
    assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).state.game.campaign.c34Quest.flags.highGroupApplied,true);
   }
   if(!row.reward){sub.diagnostic(JSON.stringify({site:state.tiles['0,0'].id,severity:row.severity,roster:row.expected,spent:!!row.spent}));return;}
   const [target]=held.enemyIds,hits=[];
   for(let i=1;i<=3;i++){
    hits.push(await hit(actor,target,i));
    if(hits.at(-1).defeated)break;
    assert.equal(battle(await read(peer)).stage,'combat');
   }
   assert.equal(hits[0].damage,hits[0].incoming-1);
   assert.equal(hits.at(-1).defeated,true);
   let ready=await read(peer);
   assert.deepEqual(battle(ready).defeatedIds,held.enemyIds);
   assert.equal(ready.gold,before.gold);assert.deepEqual(ready.lootDeck,before.lootDeck);
   const file=path.join(dir,row.room+'.json');
   if(row.empty){
    assert.equal(battle(ready).stage,'resolved');
    assert.deepEqual(battle(ready).reward,{choice:null,gold:0,lootIds:[]});
    assert.deepEqual(ready.encDiscard.map(card=>card.uid),['construct-wake-physical']);
    assert.deepEqual(ready.inventory,before.inventory);
    assert.deepEqual(regionalEncounterEffects.beastRewardOffers(ready,'Aldric'),[]);
    assert.match((await award(actor)).data.reason,/No Encounter reward is ready/);
    sub.diagnostic(JSON.stringify({site:state.tiles['0,0'].id,empty:true,hits,forfeited:true}));return;
   }
   assert.equal(battle(ready).stage,'ready');assert.deepEqual(ready.encDiscard,[]);
   const [offer]=regionalEncounterEffects.beastRewardOffers(ready,'Aldric');
   assert.deepEqual(offer.recipients,['Lyra']);assert.equal(offer.gold,undefined);
   assert.match((await award(peer)).data.reason,/No Encounter reward is ready/);
   assert.match((await award(actor,{...reward,choice:'gold'})).data.reason,/No stocked Mechanical Part/);
   assert.match((await award(actor,{...reward,recipient:'Aldric'})).data.reason,/source-matched Loot/);
   fs.mkdirSync(file+'.tmp');
   try{
    assert.match((await award(actor)).data.reason,/Construct Wake reward could not be saved/);
    const after=await read(peer);assert.deepEqual(battle(after),battle(ready));assert.deepEqual(after.lootDeck,ready.lootDeck);
   }finally{fs.rmdirSync(file+'.tmp');}
   const [actorToken,peerToken]=await Promise.all([actor,peer].map(async client=>
    (await client.wait(0,packet=>packet.type==='REJOIN_CREDENTIAL')).data.token));
   actor.close();peer.close();await stop(host);
   host=await start(dir,port,{confirmListeningChild:true});
   actor=await join(row.room,'Aldric',actorToken);peer=await join(row.room,'Lyra',peerToken);
   const restored=await read(peer);assert.deepEqual(battle(restored),battle(ready));ready=restored;
   const claimLoot=await award(actor);assert.equal(claimLoot.type,'MECHANICS_COMMAND_ACK',claimLoot.data.reason);
   assert.equal((await award(actor)).data.duplicate,true);
   assert.match((await award(actor,{...reward,recipient:'Aldric'})).data.reason,/different Encounter reward choice/);
   const saved=JSON.parse(fs.readFileSync(file,'utf8')).state.game;
   for(const complete of [await read(actor),await read(peer),saved]){
    assert.deepEqual(battle(complete).reward,{choice:'loot',gold:0,lootIds:['LT039'],recipient:'Lyra'});
    assert.equal(complete.gold,before.gold);assert.equal(complete.actions,ready.actions);
    assert.deepEqual(complete.encDiscard.map(card=>card.uid),['construct-wake-physical']);
    assert.equal(roadblockStock(complete,'LT039'),roadblockStock(ready,'LT039')-1);
    assert.equal(roadblockStock(complete,'LT031'),roadblockStock(ready,'LT031'));
    assert.equal(roadblockStock(complete,'LT168'),roadblockStock(ready,'LT168'));
    assert.deepEqual(complete.inventory.Lyra,[{id:'LT039',kind:'loot',key:'loot:LT039',qty:1}]);
   }
   sub.diagnostic(JSON.stringify({site:state.tiles['0,0'].id,severity:row.severity,roster:row.expected,hits,reward:battle(saved).reward}));
  });
 }finally{for(const client of clients)client.close();await stop(host);fs.rmSync(dir,{recursive:true,force:true});}
});
